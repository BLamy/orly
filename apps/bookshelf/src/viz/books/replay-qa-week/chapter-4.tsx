// A Week With Replay QA, chapter 4: one pull request page fills from the top: a preview copy at its own
// address, the agent walking it on tape, the results comment, and the check beside the merge button.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  Agent,
  Chip,
  DIM,
  EDGE,
  Eye,
  FieldDefs,
  FilmIcon,
  INK,
  MINT,
  MONO,
  Moon,
  RED,
  Ripple,
  SHEET,
  SHEET_TOP,
  Tape,
  Txt,
  UI,
  clamp,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'replay-qa-week-4';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const PAGE = { x: 60, y: 52, w: 920, h: 450 };
const WIN = { x: 92, y: 226, w: 430, h: 176 };
const WIN_BIG = { x: 92, y: 226, w: 860, h: 176 };
const TAPE = { x: 92, y: 414, w: 430, h: 62, n: 7 };
const COL = { x: 552, w: 400 };
const COMMENT = { y: 226, h: 132 };
const TOGGLE_Y = 388;
const CHECK_Y = 446;
const MERGE = { x: 822, y: 424, w: 130, h: 46 };
const SIDE = { x: 1010, y: 140, w: 220, h: 150 };

/** the preview's dots: 12 across, 4 down */
const PCOLS = 12;
const PROWS = 4;
const pdot = (i: number, j: number) => ({ x: WIN.x + 34 + i * 33, y: WIN.y + 62 + j * 32 });
const PATH: [number, number][] = [
  [0, 1], [1, 1], [2, 0], [3, 0], [4, 1], [5, 2], [6, 2], [7, 1], [8, 1], [9, 2], [10, 3], [11, 2],
];
const BREAK_AT = 7;

/** the side window's dots (the version people use, then staging) */
const sdot = (i: number, j: number) => ({ x: SIDE.x + 26 + i * 34, y: SIDE.y + 58 + j * 30 });
const SPATH: [number, number][] = [[0, 0], [1, 1], [2, 1], [3, 0], [4, 1], [5, 2], [4, 2], [3, 2]];

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: a pull request: a proposed change, waiting for a thumbs up
  const page = tl.channel('page', 0);
  const prLabel = tl.channel('prLabel', 0);
  const diff = tl.channel('diff', 0);
  const thumb = tl.channel('thumb', 0);
  tl.tween(page, 1, { at: 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(prLabel, 1, { at: voice.on(0, 'pull') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(diff, 1, { at: voice.on(0, 'proposed') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(thumb, 1, { at: voice.on(0, 'waiting'), dur: 0.6, ease: ease.pop });

  // line 1: Replay QA watches; a new version of your app
  const badge = tl.channel('badge', 0);
  const flash = tl.channel('flash', 0);
  const version = tl.channel('version', 0);
  tl.tween(badge, 1, { at: voice.on(1, 'Replay') , dur: 0.6, ease: ease.pop });
  tl.tween(flash, 1, { at: voice.on(1, 'moment'), dur: 1.0, ease: ease.linear });
  tl.tween(version, 1, { at: voice.on(1, 'brand'), dur: 0.5, ease: ease.pop });
  const watchL = tl.channel('watchL', 0);
  tl.tween(watchL, 1, { at: voice.on(1, 'watches'), dur: 0.5, ease: ease.enter });
  for (const ch of [thumb, prLabel, version, watchL]) tl.tween(ch, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });

  // line 2: the host makes a preview at its own address; Replay QA tests it
  const shrinkDiff = tl.channel('shrinkDiff', 0);
  const win = tl.channel('win', 0);
  const hostL = tl.channel('hostL', 0);
  const addr = tl.channel('addr', 0);
  const addrL = tl.channel('addrL', 0);
  const tests = tl.channel('tests', 0);
  tl.tween(shrinkDiff, 1, { at: voice.on(2, 'hosting'), dur: 0.9, ease: ease.move });
  tl.tween(hostL, 1, { at: voice.on(2, 'hosting'), dur: 0.5, ease: ease.enter });
  tl.tween(win, 1, { at: voice.on(2, 'makes'), dur: 1.0, ease: ease.move });
  tl.tween(addr, 1, { at: voice.on(2, 'own'), dur: 0.8, ease: ease.linear });
  tl.tween(addrL, 1, { at: voice.on(2, 'own'), dur: 0.5, ease: ease.enter });
  tl.tween(tests, 1, { at: voice.on(2, 'Replay'), dur: 1.0, ease: ease.draw });
  for (const ch of [hostL, addrL, tests]) tl.tween(ch, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.linear });

  // line 3: the agent walks the preview; real browser, real clicks, a movie
  const agentA = tl.channel('agentA', 0);
  const pw = tl.channel('pw', 0);
  const snap = tl.channel('snap', 0);
  const clicks = tl.channel('clicks', 0);
  const tape = tl.channel('tape', 0);
  const play = tl.channel('play', 0);
  tl.tween(agentA, 1, { at: voice.on(3, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(pw, 3, { at: voice.on(3, 'walks'), dur: voice.on(3, 'real') - voice.on(3, 'walks'), ease: ease.linear });
  tl.tween(snap, 1, { at: voice.on(3, 'real') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(pw, 7, { at: voice.on(3, 'real#2'), dur: 1.4, ease: ease.linear });
  tl.tween(clicks, 1, { at: voice.on(3, 'real#2'), dur: 0.3, ease: ease.enter });
  tl.tween(clicks, 0, { at: voice.on(3, 'movie'), dur: 0.4, ease: ease.linear });
  tl.tween(tape, 1, { at: voice.on(3, 'movie') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(play, 1, { at: voice.on(3, 'movie') + 0.6, dur: D - voice.on(3, 'movie') - 1.6, ease: ease.linear });
  tl.tween(pw, PATH.length - 1, { at: voice.on(3, 'movie') + 0.5, dur: 9, ease: ease.linear });

  // line 4: the results comment: what it walked, what it found, the tape
  const comment = tl.channel('comment', 0);
  const walked = tl.channel('walked', 0);
  const found = tl.channel('found', 0);
  const film = tl.channel('film', 0);
  const narrow = tl.channel('narrow', 0);
  tl.tween(narrow, 1, { at: voice.on(4, 'results') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(comment, 1, { at: voice.on(4, 'results') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(walked, 1, { at: voice.on(4, 'what') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(found, 1, { at: voice.on(4, 'what#2') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(film, 1, { at: voice.on(4, 'tape') - 0.05, dur: 0.5, ease: ease.pop });

  // line 5: a check next to the merge button. The walk found a bug, so it fails; green would mean a
  // clean walk (with require approval on); as a required check, merging waits, and here it stays locked.
  const check = tl.channel('check', 0);
  const fail = tl.channel('fail', 0);
  const toggle = tl.channel('toggle', 0);
  const offNote = tl.channel('offNote', 0);
  const greenNote = tl.channel('greenNote', 0);
  const reqNote = tl.channel('reqNote', 0);
  const lock = tl.channel('lock', 0);
  const unlock = tl.channel('unlock', 0);
  tl.tween(check, 1, { at: voice.on(5, 'check') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fail, 1, { at: voice.on(5, 'fail') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(greenNote, 1, { at: voice.on(5, 'Green'), dur: 0.5, ease: ease.enter });
  // the setting arrives when it is named, off, and flips on as the voice says it is on
  tl.tween(offNote, 1, { at: voice.on(5, 'require') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(toggle, 1, { at: voice.on(5, 'on'), dur: 0.4, ease: ease.move });
  tl.tween(greenNote, 0, { at: voice.on(5, 'required') - 0.3, dur: 0.3, ease: ease.linear });
  tl.tween(reqNote, 1, { at: voice.on(5, 'required'), dur: 0.5, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(5, 'merging'), dur: 0.5, ease: ease.pop });

  // line 6: a bad change gets caught on its preview, before the version people use
  const bad = tl.channel('bad', 0);
  const caught = tl.channel('caught', 0);
  const openPulse = tl.channel('openPulse', 0);
  const tapeRed = tl.channel('tapeRed', 0);
  const live = tl.channel('live', 0);
  const setting = tl.channel('setting', 0);
  tl.tween(bad, 1, { at: voice.on(6, 'bad'), dur: 0.6, ease: ease.enter });
  tl.tween(caught, 1, { at: voice.on(6, 'caught'), dur: 0.5, ease: ease.enter });
  tl.tween(openPulse, 1, { at: voice.on(6, 'proposal') - 0.3, dur: 0.8, ease: ease.linear });
  tl.tween(tapeRed, 1, { at: voice.on(6, 'own'), dur: 0.6, ease: ease.enter });
  tl.tween(live, 1, { at: voice.on(6, 'before'), dur: 0.7, ease: ease.enter });
  tl.tween(setting, 1, { at: voice.on(6, 'version') , dur: 0.5, ease: ease.enter });
  const after6 = voice.end(6) + 0.2;
  tl.tween(caught, 0, { at: after6, dur: 0.5, ease: ease.linear });
  tl.tween(reqNote, 0, { at: voice.on(6, 'version') - 0.3, dur: 0.4, ease: ease.linear });
  for (const ch of [live, setting]) tl.tween(ch, 0, { at: after6, dur: 0.6, ease: ease.linear });

  // line 7: staging, on a schedule, while nobody is watching
  const staging = tl.channel('staging', 0);
  const cal = tl.channel('cal', 0);
  const night = tl.channel('night', 0);
  const sw = tl.channel('sw', 0);
  tl.tween(staging, 1, { at: voice.on(7, 'staging') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(cal, 1, { at: voice.on(7, 'schedule'), dur: 0.5, ease: ease.pop });
  tl.tween(night, 1, { at: voice.on(7, 'while'), dur: 0.8, ease: ease.move });
  tl.tween(sw, SPATH.length - 1, { at: voice.on(7, 'nobody'), dur: D - voice.on(7, 'nobody') - 1.2, ease: ease.linear });

  // line 8: the change can pass on its preview; results posted; staging on its own schedule
  const pass = tl.channel('pass', 0);
  const posted = tl.channel('posted', 0);
  const own = tl.channel('own', 0);
  const fixP = tl.channel('fixP', 0);
  tl.tween(fixP, 1, { at: voice.on(8, 'Thursday'), dur: 0.6, ease: ease.enter });
  tl.tween(bad, 0, { at: voice.on(8, 'Thursday') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(tapeRed, 0, { at: voice.on(8, 'Thursday') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(fixP, 0, { at: voice.on(8, 'Staging') - 0.3, dur: 0.4, ease: ease.linear });
  const stagingDef = tl.channel('stagingDef', 0);
  tl.tween(stagingDef, 1, { at: voice.on(7, 'staging') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(stagingDef, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(pass, 1, { at: voice.on(8, 'pass') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(unlock, 1, { at: voice.on(8, 'pass') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(posted, 1, { at: voice.on(8, 'results'), dur: 0.7, ease: ease.enter });
  tl.tween(own, 1, { at: voice.on(8, 'Staging'), dur: 0.6, ease: ease.pop });

  // line 9: Friday, ship
  const friday = tl.channel('friday', 0);
  const ship = tl.channel('ship', 0);
  tl.tween(friday, 1, { at: voice.on(9, 'Friday') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(ship, 1, { at: voice.on(9, 'ship'), dur: 0.6, ease: ease.pop });
  tl.tween(cal, 0, { at: voice.at(9), dur: 0.5, ease: ease.linear });
  tl.tween(own, 0, { at: voice.at(9), dur: 0.5, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 350, k: 1.03 }, { at: voice.at(8), dur: 6, ease: ease.move });

  return { tl, cam, life, watchL, narrow, page, prLabel, diff, thumb, badge, flash, version, shrinkDiff, win, hostL, addr, addrL, tests, agentA, pw, snap, clicks, tape, play, comment, walked, found, film, check, fail, toggle, offNote, greenNote, reqNote, lock, unlock, fixP, stagingDef, bad, caught, openPulse, tapeRed, live, setting, staging, cal, night, sw, pass, posted, own, friday, ship };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Thumb({ x, y, s, filled = false, opacity = 1 }: { x: number; y: number; s: number; filled?: boolean; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path
        d="M-22 -2 L-10 -2 L-10 26 L-22 26 Z M-6 -2 L4 -22 Q8 -30 14 -26 Q18 -22 16 -14 L13 -4 L26 -4 Q34 -4 32 4 L28 22 Q26 28 20 28 L-6 28 Z"
        fill={filled ? MINT : 'none'}
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </g>
  );
}

function Lock({ x, y, open, opacity = 1, color = INK }: { x: number; y: number; open: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <path d={`M-9 -4 L-9 -12 Q-9 -22 0 -22 Q9 -22 9 -12 L9 ${-4 - open * 8}`} fill="none" stroke={color} strokeWidth={3.5} transform={`translate(${open * 8},${-open * 4})`} />
      <rect x={-13} y={-5} width={26} height={20} rx={4} fill={color} />
    </g>
  );
}

/** a mini app window: chrome with an address, and a few rows of dots */
function MiniWindow({ x, y, w, h, opacity, children, rim = EDGE }: { x: number; y: number; w: number; h: number; opacity: number; children?: ReactNode; rim?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#0c111c" stroke={rim} strokeWidth={2} />
      <rect x={x} y={y} width={w} height={30} rx={12} fill="#1b2335" />
      <rect x={x} y={y + 18} width={w} height={12} fill="#1b2335" />
      <circle cx={x + 16} cy={y + 15} r={4.5} fill="#64748b" />
      <circle cx={x + 31} cy={y + 15} r={4.5} fill="#64748b" />
      {children}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const nw = smooth(s.get(scene.narrow));
  const W = { x: WIN.x, y: WIN.y, w: lerp(WIN_BIG.w, WIN.w, nw), h: WIN.h };
  const TP = { ...TAPE, w: W.w, n: Math.round(lerp(13, 7, nw)) };
  const pd = (i: number, j: number) => ({ x: W.x + 34 + (i * (W.w - 68)) / (PCOLS - 1), y: W.y + 62 + j * 32 });
  const page = s.get(scene.page);
  const win = smooth(s.get(scene.win));
  const shrink = smooth(s.get(scene.shrinkDiff));
  const diff = s.get(scene.diff);
  const pw = s.get(scene.pw);
  const agentA = s.get(scene.agentA);
  const toggle = s.get(scene.toggle);
  const fail = s.get(scene.fail);
  const pass = s.get(scene.pass);
  const posted = s.get(scene.posted);
  const bad = s.get(scene.bad);
  const live = s.get(scene.live);
  const staging = s.get(scene.staging);
  const night = s.get(scene.night);
  const ship = s.get(scene.ship);
  const blink = Math.floor(t * 2.5) % 2 ? 1 : 0.35;

  // the agent in the preview
  const hop = Math.floor(pw) + smooth(pw % 1);
  const a = Math.min(PATH.length - 1, Math.floor(hop));
  const b = Math.min(PATH.length - 1, a + 1);
  const pa = pd(...PATH[a]);
  const pb = pd(...PATH[b]);
  const ag = { x: lerp(pa.x, pb.x, hop - a), y: lerp(pa.y, pb.y, hop - a) };
  const walkedUpTo = agentA > 0.5 ? pw : -1;

  // the staging agent
  const sh = Math.floor(s.get(scene.sw)) + smooth(s.get(scene.sw) % 1);
  const sa = Math.min(SPATH.length - 1, Math.floor(sh));
  const sb = Math.min(SPATH.length - 1, sa + 1);
  const spa = sdot(...SPATH[sa]);
  const spb = sdot(...SPATH[sb]);
  const sag = { x: lerp(spa.x, spb.x, sh - sa), y: lerp(spa.y, spb.y, sh - sa) };

  // the check's state: waiting (grey) → failed (a bug found) → passed (after the fix)
  const ok = pass;
  const chipText = pass > 0.5 ? 'passed' : fail > 0.5 ? 'failed' : 'Replay QA';
  const chipColor = pass > 0.5 ? MINT : fail > 0.5 ? RED : '#94a3b8';
  const locked = s.get(scene.lock) > 0.5 && s.get(scene.unlock) < 0.5;
  const flash = s.get(scene.flash);

  return (
    <g>
      <FieldDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-sheet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SHEET_TOP} />
          <stop offset="1" stopColor={SHEET} />
        </linearGradient>
        <linearGradient id={`${ID}-flash`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={MINT} stopOpacity="0" />
          <stop offset="0.5" stopColor={MINT} stopOpacity="0.22" />
          <stop offset="1" stopColor={MINT} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${ID}-page`}>
          <rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={22} />
        </clipPath>
      </defs>
      <Camera {...s.get(scene.cam)}>
        {/* the page */}
        <g opacity={page} transform={`translate(0,${(1 - page) * 30})`}>
          <rect x={PAGE.x} y={PAGE.y + 10} width={PAGE.w} height={PAGE.h} rx={22} fill="#000" opacity={0.3} />
          <rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={22} fill={`url(#${ID}-sheet)`} stroke={ship > 0.5 ? MINT : EDGE} strokeWidth={2} />
          {flash > 0 && flash < 1 && (
            <g clipPath={`url(#${ID}-page)`}>
              <rect x={PAGE.x - 300 + (PAGE.w + 300) * flash} y={PAGE.y} width={300} height={PAGE.h} fill={`url(#${ID}-flash)`} />
            </g>
          )}
          <text x={PAGE.x + 32} y={PAGE.y + 96} fontSize={36} fontWeight={800} fontFamily={UI} fill={INK}>
            Add gift cards to checkout
          </text>
          <line x1={PAGE.x + 24} y1={PAGE.y + 160} x2={PAGE.x + PAGE.w - 24} y2={PAGE.y + 160} stroke={EDGE} strokeWidth={1.5} />
        </g>
        <Txt x={PAGE.x + 32} y={PAGE.y + 46} size={24} anchor="start" color={DIM} weight={600} opacity={s.get(scene.prLabel)}>
          a pull request
        </Txt>
        <Chip x={PAGE.x + 220} y={PAGE.y + 38} text="Open" color={INK} size={22} anchor="start" opacity={page} scale={1 + 0.15 * Math.sin(Math.PI * s.get(scene.openPulse))} />
        <Txt x={PAGE.x + 32} y={PAGE.y + 138} size={24} anchor="start" color={DIM} weight={500} opacity={page}>
          an example
        </Txt>
        <Chip x={PAGE.x + 190} y={PAGE.y + 130} text="a new version of your app" color={MINT} size={22} anchor="start" opacity={clamp(s.get(scene.version) * 2)} scale={s.get(scene.version)} />

        {/* the proposed change: a diff, big at first, then a chip by the title */}
        {diff > 0.01 && (() => {
          const x = lerp(WIN.x, PAGE.x + PAGE.w - 132, shrink);
          const y = lerp(WIN.y + 20, PAGE.y + 116, shrink);
          const k = lerp(1, 0.32, shrink);
          return (
            <g opacity={diff}>
              <g transform={`translate(${x},${y}) scale(${k})`}>
                <rect x={0} y={0} width={320} height={150} rx={12} fill="#0c111c" stroke={EDGE} strokeWidth={2 / k} />
                {[0, 1, 2, 3, 4].map((i) => (
                  <g key={i}>
                    <rect x={16} y={18 + i * 25} width={22} height={14} rx={3} fill={i === 1 || i === 3 ? RED : MINT} opacity={0.85} />
                    <rect x={48} y={20 + i * 25} width={[200, 150, 230, 120, 180][i]} height={10} rx={5} fill={i === 1 || i === 3 ? RED : MINT} opacity={0.35} />
                  </g>
                ))}
              </g>
              <Txt x={WIN.x + 160} y={WIN.y + 206} size={30} opacity={1 - clamp(shrink * 3)}>
                a proposed change
              </Txt>
            </g>
          );
        })()}
        <Thumb x={COL.x + 200} y={WIN.y + 80} s={2.2} opacity={s.get(scene.thumb)} />
        <Txt x={COL.x + 200} y={WIN.y + 186} size={30} opacity={s.get(scene.thumb)}>
          waiting for a thumbs up
        </Txt>

        {/* Replay QA, watching */}
        {s.get(scene.badge) > 0.01 && (
          <g opacity={clamp(s.get(scene.badge) * 2)} transform={`translate(${PAGE.x + PAGE.w - 40},${PAGE.y + 56}) scale(${s.get(scene.badge)})`}>
            <Eye x={-206} y={-8} w={54} open={0.9} />
            <text x={0} y={2} fontSize={28} fontWeight={800} fontFamily={UI} textAnchor="end" fill={MINT}>
              Replay QA
            </text>
            <text x={0} y={34} fontSize={22} fontWeight={500} fontFamily={UI} textAnchor="end" fill={INK} opacity={s.get(scene.watchL)}>
              is watching
            </text>
          </g>
        )}

        {/* the preview window */}
        <MiniWindow x={W.x} y={W.y} w={W.w} h={W.h * lerp(0.2, 1, win)} opacity={clamp(win * 2)} rim={s.get(scene.snap) > 0 && s.get(scene.snap) < 1 ? AMBER : EDGE}>
          {win > 0.6 && (
            <g opacity={clamp((win - 0.6) * 2.5)}>
              <rect x={W.x + 46} y={W.y + 7} width={W.w - 60} height={16} rx={8} fill="#0b1220" />
              <text x={W.x + 58} y={W.y + 21} fontSize={20} fontFamily={MONO} fill={INK}>
                {'pr-42.preview.example.com'.slice(0, Math.round(25 * s.get(scene.addr)))}
              </text>
              {Array.from({ length: PCOLS * PROWS }, (_, k) => {
                const i = k % PCOLS;
                const j = Math.floor(k / PCOLS);
                const p = pd(i, j);
                const n = PATH.findIndex(([pi, pj]) => pi === i && pj === j);
                const lit = n >= 0 && n <= walkedUpTo + 0.2;
                const red = n === BREAK_AT && bad > 0.01;
                if (red) {
                  return (
                    <g key={k}>
                      <circle cx={p.x} cy={p.y} r={14} fill={RED} opacity={0.25 * bad} />
                      <circle cx={p.x} cy={p.y} r={7} fill={RED} />
                    </g>
                  );
                }
                return lit ? (
                  <circle key={k} cx={p.x} cy={p.y} r={14} fill={`url(#${ID}-lit)`} />
                ) : (
                  <circle key={k} cx={p.x} cy={p.y} r={5} fill={`url(#${ID}-dim)`} />
                );
              })}
            </g>
          )}
        </MiniWindow>
        <Txt x={W.x + W.w / 2} y={W.y + W.h + 38} size={26} opacity={s.get(scene.hostL)}>
          made by your hosting service
        </Txt>
        <Txt x={W.x + W.w / 2} y={W.y + W.h + 74} size={24} color={DIM} weight={500} opacity={s.get(scene.addrL)}>
          its own address (an example)
        </Txt>
        {s.get(scene.tests) > 0.01 && (
          <g opacity={s.get(scene.tests)}>
            <path
              d={`M${PAGE.x + PAGE.w - 246} ${PAGE.y + 80} L${PAGE.x + PAGE.w - 246} ${W.y - 8}`}
              fill="none"
              stroke={MINT}
              strokeWidth={4}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${s.get(scene.tests)} 1`}
            />
            {s.get(scene.tests) > 0.95 && (
              <path d={`M${PAGE.x + PAGE.w - 258} ${W.y - 22} L${PAGE.x + PAGE.w - 246} ${W.y - 8} L${PAGE.x + PAGE.w - 234} ${W.y - 22}`} fill="none" stroke={MINT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            )}
            <Txt x={PAGE.x + PAGE.w - 266} y={W.y - 24} size={28} color={MINT} anchor="end">
              tests the preview
            </Txt>
          </g>
        )}
        {/* the agent inside the preview */}
        {agentA > 0.01 && (
          <g>
            <Ripple x={pd(...PATH[a]).x} y={pd(...PATH[a]).y} u={s.get(scene.clicks) > 0.5 ? pw % 1 : 0} r={30} />
            <Agent id={ID} x={lerp(W.x - 20, ag.x, clamp(agentA * 1.5))} y={ag.y} opacity={agentA} scale={0.7} pulse={t * 0.8} label={1} />
          </g>
        )}
        <Txt x={TAPE.x + TP.w / 2} y={PAGE.y + PAGE.h + 40} size={28} color={RED} opacity={s.get(scene.caught)}>
          caught on its preview
        </Txt>
        <Txt x={TAPE.x + TP.w / 2} y={PAGE.y + PAGE.h + 40} size={28} color={MINT} opacity={s.get(scene.fixP)}>
          a new push: the fix
        </Txt>
        {s.get(scene.fixP) > 0.01 && s.get(scene.fixP) < 0.99 && (
          <Ripple x={pd(...PATH[BREAK_AT]).x} y={pd(...PATH[BREAK_AT]).y} u={s.get(scene.fixP)} r={36} color={MINT} />
        )}

        {/* the preview's tape */}
        <Tape
          id={`${ID}-tape`}
          {...TP}
          reveal={s.get(scene.tape)}
          playhead={0.04 + 0.92 * s.get(scene.play)}
          playOpacity={clamp(s.get(scene.tape) * 2 - 1)}
          redFrom={5}
          redP={s.get(scene.tapeRed)}
          breakFrame={5}
          breakP={s.get(scene.tapeRed)}
          glow={s.get(scene.tapeRed) * 0.6 + (ship > 0.5 ? 0.4 : 0)}
        />
        {s.get(scene.tape) > 0.3 && s.get(scene.comment) < 0.99 && (
          <g opacity={(1 - s.get(scene.comment)) * clamp(s.get(scene.tape) * 2 - 0.6)}>
            <circle cx={TP.x + TP.w + 26} cy={TP.y + 31} r={9} fill={RED} opacity={blink} />
            <Txt x={TP.x + TP.w + 44} y={TP.y + 40} size={26} anchor="start" color={INK}>
              recorded
            </Txt>
          </g>
        )}

        {/* the results comment */}
        {s.get(scene.comment) > 0.01 && (
          <g opacity={s.get(scene.comment)} transform={`translate(${(1 - s.get(scene.comment)) * 40},0)`}>
            <rect x={COL.x} y={COMMENT.y} width={COL.w} height={COMMENT.h} rx={14} fill="#0c111c" stroke={posted > 0.01 && posted < 1 ? MINT : EDGE} strokeWidth={2} />
            <Eye x={COL.x + 34} y={COMMENT.y + 28} w={36} open={0.9} />
            <text x={COL.x + 64} y={COMMENT.y + 36} fontSize={24} fontWeight={800} fontFamily={UI} fill={MINT}>
              comment
            </text>
            <text x={COL.x + 180} y={COMMENT.y + 36} fontSize={22} fontWeight={500} fontFamily={UI} fill={DIM}>
              an example
            </text>
            <FilmIcon x={COL.x + COL.w - 34} y={COMMENT.y + 28} s={s.get(scene.film)} opacity={s.get(scene.film)} />
            <text x={COL.x + 22} y={COMMENT.y + 78} fontSize={26} fontWeight={600} fontFamily={UI} fill={INK} opacity={s.get(scene.walked)}>
              walked: checkout, search
            </text>
            <g opacity={s.get(scene.found) * (1 - pass)}>
              <circle cx={COL.x + 32} cy={COMMENT.y + 108} r={8} fill={RED} />
              <text x={COL.x + 50} y={COMMENT.y + 117} fontSize={26} fontWeight={600} fontFamily={UI} fill={INK}>
                found: 1 bug
              </text>
            </g>
            <g opacity={pass}>
              <circle cx={COL.x + 32} cy={COMMENT.y + 108} r={8} fill={MINT} />
              <text x={COL.x + 50} y={COMMENT.y + 117} fontSize={26} fontWeight={600} fontFamily={UI} fill={MINT}>
                after a fix: passed
              </text>
            </g>
          </g>
        )}

        {/* the check row: toggle, check, merge */}
        {s.get(scene.check) > 0.01 && (
          <g opacity={s.get(scene.check)}>
            <g opacity={s.get(scene.offNote)}>
              <rect x={COL.x} y={TOGGLE_Y - 16} width={44} height={24} rx={12} fill={toggle > 0.5 ? MINT : '#334155'} />
              <circle cx={COL.x + 12 + 20 * smooth(toggle)} cy={TOGGLE_Y - 4} r={9} fill="#e6edf6" />
              <text x={COL.x + 56} y={TOGGLE_Y + 4} fontSize={24} fontWeight={600} fontFamily={UI} fill={INK}>
                require approval
              </text>
              <text x={COL.x + 262} y={TOGGLE_Y + 4} fontSize={24} fontWeight={700} fontFamily={UI} fill={toggle > 0.5 ? MINT : DIM}>
                {toggle > 0.5 ? 'on' : 'off'}
              </text>
            </g>
            <Chip x={COL.x} y={CHECK_Y} text={`check: ${chipText}`} color={chipColor} size={24} anchor="start" filled={ok > 0.5} />
            <rect x={MERGE.x} y={MERGE.y} width={MERGE.w} height={MERGE.h} rx={10} fill={ship > 0.5 ? MINT : locked ? '#334155' : '#1f6f54'} />
            <text x={MERGE.x + MERGE.w / 2 + (s.get(scene.lock) > 0.01 && ship < 0.5 ? 18 : 0)} y={MERGE.y + 31} fontSize={24} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={ship > 0.5 ? '#0b1020' : locked ? DIM : INK}>
              Merge
            </text>
            <Lock x={MERGE.x + 22} y={MERGE.y + 24} open={s.get(scene.unlock)} opacity={s.get(scene.lock) * (1 - ship)} />
          </g>
        )}
        <Txt x={COL.x} y={CHECK_Y + 52} size={22} anchor="start" color={MINT} weight={500} opacity={s.get(scene.greenNote)}>
          green = a clean walk
        </Txt>
        <Txt x={COL.x} y={CHECK_Y + 52} size={22} anchor="start" color={INK} weight={500} opacity={s.get(scene.reqNote)}>
          required check: merge waits for green
        </Txt>

        {/* the side column: the version people use, then staging */}
        <MiniWindow x={SIDE.x} y={SIDE.y} w={SIDE.w} h={SIDE.h} opacity={live}>
          {Array.from({ length: 18 }, (_, k) => {
            const p = sdot(k % 6, Math.floor(k / 6));
            return <circle key={k} cx={p.x} cy={p.y} r={5} fill={`url(#${ID}-dim)`} />;
          })}
        </MiniWindow>
        {live > 0.01 && (
          <g opacity={live}>
            <text x={SIDE.x + SIDE.w / 2} y={SIDE.y - 46} fontSize={26} fontWeight={700} fontFamily={UI} textAnchor="middle" fill={INK}>
              <tspan x={SIDE.x + SIDE.w / 2}>the version</tspan>
              <tspan x={SIDE.x + SIDE.w / 2} dy={32}>
                people use
              </tspan>
            </text>
            <Lock x={PAGE.x + PAGE.w + 15} y={SIDE.y + 80} open={0} color={INK} />
          </g>
        )}
        {s.get(scene.setting) > 0.01 && (
          <g opacity={s.get(scene.setting)}>
            <text x={SIDE.x + SIDE.w / 2} y={SIDE.y + SIDE.h + 40} fontSize={24} fontWeight={600} fontFamily={UI} textAnchor="middle" fill={INK}>
              <tspan x={SIDE.x + SIDE.w / 2}>blocking the merge</tspan>
              <tspan x={SIDE.x + SIDE.w / 2} dy={30}>
                is a setting
              </tspan>
            </text>
          </g>
        )}

        {/* staging */}
        {night > 0.01 && <rect x={SIDE.x - 10} y={SIDE.y - 80} width={SIDE.w + 20} height={SIDE.h + 90} rx={18} fill="#02040c" opacity={0.5 * night} />}
        <MiniWindow x={SIDE.x} y={SIDE.y} w={SIDE.w} h={SIDE.h} opacity={staging}>
          {Array.from({ length: 18 }, (_, k) => {
            const i = k % 6;
            const j = Math.floor(k / 6);
            const p = sdot(i, j);
            const n = SPATH.findIndex(([pi, pj]) => pi === i && pj === j);
            const lit = n >= 0 && night > 0.5 && n <= s.get(scene.sw) + 0.2;
            return lit ? <circle key={k} cx={p.x} cy={p.y} r={13} fill={`url(#${ID}-lit)`} /> : <circle key={k} cx={p.x} cy={p.y} r={5} fill={`url(#${ID}-dim)`} />;
          })}
        </MiniWindow>
        {staging > 0.01 && (
          <g opacity={staging}>
            <Txt x={SIDE.x + 14} y={SIDE.y - 18} size={30} anchor="start">
              staging
            </Txt>
            <Txt x={SIDE.x + 14} y={SIDE.y - 58} size={22} anchor="start" color={DIM} weight={500} opacity={s.get(scene.stagingDef)}>
              a test copy
            </Txt>
            <Moon x={SIDE.x + SIDE.w - 26} y={lerp(SIDE.y - 10, SIDE.y - 34, night)} r={16} opacity={night} />
            {night > 0.5 && <Agent id={ID} x={sag.x} y={sag.y} scale={0.5} opacity={clamp((night - 0.5) * 2)} pulse={t} label={0} />}
            <Chip x={SIDE.x + SIDE.w / 2} y={SIDE.y + SIDE.h + 34} text="daily or weekly" color={INK} size={24} opacity={clamp(s.get(scene.cal) * 2)} scale={0.85 + 0.15 * s.get(scene.cal)} />
            <Txt x={SIDE.x + SIDE.w / 2} y={SIDE.y + SIDE.h + 84} size={24} color={INK} weight={600} opacity={s.get(scene.own)}>
              its own schedule
            </Txt>
          </g>
        )}

        {/* Friday */}
        {s.get(scene.friday) > 0.01 && (
          <g transform={`translate(${SIDE.x + SIDE.w / 2},${SIDE.y + SIDE.h + 160}) scale(${s.get(scene.friday)})`} opacity={clamp(s.get(scene.friday) * 2)}>
            <rect x={-90} y={-38} width={180} height={76} rx={14} fill={SHEET} stroke={ship > 0.5 ? MINT : INK} strokeWidth={2.5} />
            <rect x={-90} y={-38} width={180} height={22} rx={10} fill={ship > 0.5 ? MINT : '#475569'} />
            <text y={26} fontSize={30} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={INK}>
              Friday: ship
            </text>
          </g>
        )}
        {ship > 0.01 && (
          <g transform={`translate(${W.x + W.w / 2},${W.y + 100}) rotate(-8) scale(${lerp(1.5, 1, clamp(ship))})`} opacity={clamp(ship * 2)}>
            <rect x={-110} y={-36} width={220} height={72} rx={12} fill="#0b1020" fillOpacity={0.85} stroke={MINT} strokeWidth={4} />
            <text y={14} fontSize={38} fontWeight={900} fontFamily={UI} textAnchor="middle" fill={MINT} letterSpacing={2}>
              SHIPPED
            </text>
          </g>
        )}
      </Camera>
    </g>
  );
}

export const vizScene = () => scene;
