// The Work Ledger, chapter 4: a tall wall between /workspace and /outputs gets a hole cut in the exact shape of the
// manifest; a gold lease key picks one publisher, refuses a second, bounces an undeclared file, checks candidates against
// a baseline, moves under conditions, and lets the declared file through into final collection, stamped DELIVERED beside
// an empty box that asks whether it is CORRECT.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BAD,
  CODE_READER,
  CastDefs,
  CheckMark,
  CrossMark,
  DIM,
  GOLD,
  GUARD,
  GuardRing,
  INK,
  INK_DARK,
  INK_SOFT,
  Key,
  MONO,
  MiniBoard,
  OK,
  PAPER,
  PAPER_SHADE,
  PART,
  PUBLISHER,
  RESEARCHER,
  SessionCard,
  Tag,
  Txt,
  UI,
  VERIFIER,
  clamp,
  filePath,
  lerp,
  mixHex,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'apodex-work-ledger-4';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const WALL = { cx: 640, w: 110, top: 80, bot: 540 };
const HOLE = { cx: 640, cy: 300, w: 72, h: 92, notch: 14 }; // report.md's silhouette
const holeD = (cx: number, cy: number) => filePath(cx - HOLE.w / 2, cy - HOLE.h / 2, HOLE.w, HOLE.h, HOLE.notch);
const A = { x: 90, y: 100, w: 250, h: 64 };
const B = { x: 90, y: 220, w: 250, h: 64 };
const CLASP_A = { x: 470, y: A.y + A.h / 2 };
const CLASP_B = { x: 470, y: B.y + B.h / 2 };
const BOX = { x: 970, y: 336, w: 240, h: 140 };
const SIGN = { x: 640, y: 54 };
const CANDS = [
  { name: 'draft-a.md', x: 140, w: 58, h: 70, notch: 0 },
  { name: 'draft-b.md', x: 290, w: 64, h: 66, notch: 8 },
  { name: 'notes.txt', x: 440, w: 56, h: 74, notch: 0 },
];
const CAND_Y = 428;
const CHECKS = [
  { name: 'baseline', x: 780 },
  { name: 'empty', x: 900 },
  { name: 'stale', x: 1020 },
  { name: 'new', x: 1140 },
];
const CHECK_Y = 178;

// the end: the wall steps left, the box comes to the middle, an empty box joins it
const END = { wall: 180, box: { x: 410, y: 300, w: 320, h: 170 }, q: { x: 830, y: 300, w: 320, h: 170 } };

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

  // line 0
  const wallIn = tl.channel('wallIn', 0);
  tl.tween(wallIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const cands = tl.channel('cands', 0);
  tl.tween(cands, 1, { at: voice.on(0, 'candidate') - 0.1, dur: 1.0, ease: ease.linear });
  const wsTitle = tl.channel('wsTitle', 0);
  tl.tween(wsTitle, 1, { at: voice.on(0, 'workspace') - 0.05, dur: 0.5, ease: ease.enter });
  const outSide = tl.channel('outSide', 0);
  tl.tween(outSide, 1, { at: voice.on(0, 'declaring') - 0.05, dur: 0.7, ease: ease.move });
  const candNames = tl.channel('candNames', 1);
  tl.tween(candNames, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.on(0, 'candidate') + 0.3, dur: 0.5, ease: ease.enter });

  // line 1: the manifest, the hole, the key
  const pubA = tl.channel('pubA', 0);
  tl.tween(pubA, 1, { at: voice.on(1, 'publishing') - 0.1, dur: 0.7, ease: ease.move });
  const slip = tl.channel('slip', 0); // 0 hidden, 1 held by A, 2 on the wall as its sign
  tl.tween(slip, 1, { at: voice.on(1, 'names exact') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(slip, 2, { at: voice.on(1, 'manifest') - 0.1, dur: 1.0, ease: ease.move });
  const manLbl = tl.channel('manLbl', 0);
  tl.tween(manLbl, 1, { at: voice.on(1, 'output paths'), dur: 0.5, ease: ease.enter });
  tl.tween(manLbl, 0, { at: voice.on(1, 'manifest') + 0.1, dur: 0.4, ease: ease.move });
  const cutH = tl.channel('cutH', 0);
  tl.tween(cutH, 1, { at: voice.on(1, 'manifest') + 0.1, dur: 1.2, ease: ease.draw });
  const key = tl.channel('key', 0); // 0 none, 1 at the sign, 2 in A's clasp, 3 waiting at the gate, 4 in B's clasp
  tl.tween(key, 1, { at: voice.on(1, 'grant') - 0.15, dur: 0.6, ease: ease.pop });
  const permLbl = tl.channel('permLbl', 0);
  tl.tween(permLbl, 1, { at: voice.on(1, 'grant'), dur: 0.5, ease: ease.enter });
  tl.tween(permLbl, 0, { at: voice.on(2, 'commit'), dur: 0.5, ease: ease.move });

  // line 2: the lease
  tl.tween(key, 2, { at: voice.on(2, 'lease') - 0.1, dur: 1.0, ease: ease.move });
  const clasp = tl.channel('clasp', 0);
  tl.tween(clasp, 1, { at: voice.on(2, 'run-scoped'), dur: 0.5, ease: ease.enter });
  const leaseLbl = tl.channel('leaseLbl', 0);
  tl.tween(leaseLbl, 1, { at: voice.on(2, 'lease') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(leaseLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  const others = tl.channel('others', 0);
  tl.tween(others, 1, { at: voice.on(2, 'at most one') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(others, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // line 3: a second publisher is refused
  const pubB = tl.channel('pubB', 0);
  tl.tween(pubB, 1, { at: voice.on(3, 'second publisher') - 0.1, dur: 1.0, ease: ease.move });
  const bLunge = tl.channel('bLunge', 0);
  tl.tween(bLunge, 1, { at: voice.on(3, 'assigned'), dur: 1.4, ease: ease.move });
  tl.tween(bLunge, 0, { at: voice.on(3, 'refuses') + 0.1, dur: 0.5, ease: ease.move });
  const bar = tl.channel('bar', 0);
  tl.tween(bar, 1, { at: voice.on(3, 'lock') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(bar, 0, { at: voice.at(4) + 0.8, dur: 0.5, ease: ease.move });
  const refused = tl.channel('refused', 0);
  tl.tween(refused, 1, { at: voice.on(3, 'refuses') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(refused, 0, { at: voice.at(4) + 0.8, dur: 0.5, ease: ease.move });
  const because = tl.channel('because', 0);
  tl.tween(because, 1, { at: voice.on(3, 'while the first'), dur: 0.5, ease: ease.enter });
  tl.tween(because, 0, { at: voice.at(4) + 0.8, dur: 0.5, ease: ease.move });

  // line 4: an undeclared file bounces; the shared scratch shelf
  const other = tl.channel('other', 0); // 0 at A, 1 at the wall, 2 back
  tl.tween(other, 1, { at: voice.on(4, 'write only') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(other, 2, { at: voice.on(4, 'bounces') - 0.1, dur: 0.7, ease: ease.enter });
  const otherOut = tl.channel('otherOut', 0);
  tl.tween(otherOut, 1, { at: voice.at(5) + 1.0, dur: 0.6, ease: ease.move });
  const undecl = tl.channel('undecl', 0);
  tl.tween(undecl, 1, { at: voice.on(4, 'undeclared'), dur: 0.5, ease: ease.enter });
  tl.tween(undecl, 0, { at: voice.at(5) + 1.0, dur: 0.5, ease: ease.move });
  const aperture = tl.channel('aperture', 0);
  tl.tween(aperture, 1, { at: voice.on(4, 'aperture') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(aperture, 0, { at: voice.at(5) + 1.6, dur: 0.5, ease: ease.move });
  const shelf = tl.channel('shelf', 0);
  tl.tween(shelf, 1, { at: voice.on(4, 'declared paths'), dur: 0.7, ease: ease.enter });
  const shelfNote = tl.channel('shelfNote', 0);
  tl.tween(shelfNote, 1, { at: voice.on(4, 'declared paths'), dur: 0.7, ease: ease.enter });
  tl.tween(shelfNote, 0, { at: voice.on(5, 'every'), dur: 0.5, ease: ease.move });

  // line 5: termination, baseline, empty / stale / new
  const baseline = tl.channel('baseline', 0);
  tl.tween(baseline, 1, { at: voice.on(5, 'compared') - 0.05, dur: 0.6, ease: ease.enter });
  const baseLbl = tl.channel('baseLbl', 0);
  tl.tween(baseLbl, 1, { at: voice.on(5, 'baseline') - 0.05, dur: 0.5, ease: ease.enter });
  const c1 = tl.channel('c1', 0);
  tl.tween(c1, 1, { at: voice.on(5, 'empty') - 0.1, dur: 0.5, ease: ease.pop });
  const c2 = tl.channel('c2', 0);
  tl.tween(c2, 1, { at: voice.on(5, 'stale') - 0.1, dur: 0.5, ease: ease.pop });
  const c3 = tl.channel('c3', 0);
  tl.tween(c3, 1, { at: voice.on(5, 'impersonate') - 0.1, dur: 0.5, ease: ease.pop });
  const checksOut = tl.channel('checksOut', 0);
  tl.tween(checksOut, 1, { at: voice.on(6, 'controlled') - 0.3, dur: 0.6, ease: ease.move });

  // line 6: the lease moves only under conditions
  const busyA = tl.channel('busyA', 0);
  tl.tween(busyA, 1, { at: voice.on(6, 'lease') , dur: 0.4, ease: ease.enter });
  tl.tween(key, 3, { at: voice.on(6, 'lease') + 0.1, dur: 0.8, ease: ease.move });
  const gate = tl.channel('gate', 0); // 0 none, 1 closed, 2 open
  tl.tween(gate, 1, { at: voice.on(6, 'lease') + 0.1, dur: 0.5, ease: ease.enter });
  const rule = tl.channel('rule', 0);
  tl.tween(rule, 1, { at: voice.on(6, 'controlled') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rule, 2, { at: voice.on(6, 'capped') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(rule, 3, { at: voice.on(6, 'gone') - 0.05, dur: 0.4, ease: ease.enter });
  const capA = tl.channel('capA', 0);
  tl.tween(capA, 1, { at: voice.on(6, 'capped') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(busyA, 0, { at: voice.on(6, 'capped') + 0.1, dur: 0.4, ease: ease.move });
  const goneA = tl.channel('goneA', 0);
  tl.tween(goneA, 1, { at: voice.on(6, 'gone') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gate, 2, { at: voice.on(6, 'gone') + 0.05, dur: 0.4, ease: ease.move });
  tl.tween(key, 4, { at: voice.after(6, 'gone') - 0.1, dur: 0.9, ease: ease.move });
  const bLit = tl.channel('bLit', 0);
  tl.tween(bLit, 1, { at: voice.after(6, 'gone') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(rule, 4, { at: voice.at(7) + 1.4, dur: 0.5, ease: ease.move });
  tl.tween(gate, 3, { at: voice.at(7) + 1.0, dur: 0.5, ease: ease.move });

  // line 7: the declared file goes through the stencil into collection
  const rep = tl.channel('rep', 0); // 0 hidden, 1 by B, 2 at the hole, 3 through, 4 in the box
  tl.tween(rep, 1, { at: voice.on(7, 'authorized') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(rep, 2, { at: voice.on(7, 'fits') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(rep, 3, { at: voice.on(7, 'through') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(rep, 4, { at: voice.on(7, 'final collection') - 0.3, dur: 0.8, ease: ease.move });
  const stencilLbl = tl.channel('stencilLbl', 0);
  tl.tween(stencilLbl, 1, { at: voice.on(7, 'stencil') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stencilLbl, 0, { at: voice.at(8) + 0.8, dur: 0.5, ease: ease.move });
  const collected = tl.channel('collected', 0);
  tl.tween(collected, 1, { at: voice.on(7, 'collection'), dur: 0.5, ease: ease.pop });

  // line 8: trace it back
  const leftOut = tl.channel('leftOut', 0);
  tl.tween(leftOut, 1, { at: voice.at(8) - 0.2, dur: 0.7, ease: ease.move });
  const bd1 = tl.channel('bd1', 0);
  tl.tween(bd1, 1, { at: voice.on(8, 'the board') - 0.05, dur: 0.6, ease: ease.enter });
  const bd2 = tl.channel('bd2', 0);
  tl.tween(bd2, 1, { at: voice.on(8, 'the guard') - 0.05, dur: 0.6, ease: ease.enter });
  const bd3 = tl.channel('bd3', 0);
  tl.tween(bd3, 1, { at: voice.on(8, 'fan-in') - 0.05, dur: 0.6, ease: ease.enter });
  const badgesOut = tl.channel('badgesOut', 0);
  tl.tween(badgesOut, 1, { at: voice.at(9) - 0.1, dur: 0.5, ease: ease.move });

  // line 9: the end layout; three tags
  const end = tl.channel('end', 0);
  tl.tween(end, 1, { at: voice.at(9) - 0.1, dur: 1.2, ease: ease.move });
  const tg1 = tl.channel('tg1', 0);
  tl.tween(tg1, 1, { at: voice.on(9, 'explicit') - 0.05, dur: 0.45, ease: ease.pop });
  const tg2 = tl.channel('tg2', 0);
  tl.tween(tg2, 1, { at: voice.on(9, 'scoped') - 0.05, dur: 0.45, ease: ease.pop });
  const tg3 = tl.channel('tg3', 0);
  tl.tween(tg3, 1, { at: voice.on(9, 'checkable') - 0.05, dur: 0.45, ease: ease.pop });
  const surfaced = tl.channel('surfaced', 0);
  tl.tween(surfaced, 1, { at: voice.after(9, 'checkable') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(surfaced, 0, { at: voice.on(10, 'prove'), dur: 0.5, ease: ease.move });

  // line 10: delivered, not proven correct
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(10, 'contract') - 0.05, dur: 0.5, ease: ease.pop });
  const qbox = tl.channel('qbox', 0);
  tl.tween(qbox, 1, { at: voice.on(10, 'does not prove') - 0.05, dur: 0.7, ease: ease.enter });
  const trace = tl.channel('trace', 0);
  tl.tween(trace, 1, { at: voice.on(10, 'proves which') - 0.05, dur: 1.6, ease: ease.draw });
  const howLbl = tl.channel('howLbl', 0);
  tl.tween(howLbl, 1, { at: voice.on(10, 'how the runtime') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, clock, wallIn, cands, candNames, wsTitle, outSide, example, pubA, slip, manLbl, cutH, key, permLbl, clasp, leaseLbl,
    others, pubB, bLunge, bar, refused, because, other, otherOut, undecl, aperture, shelf, baseline, baseLbl, c1, c2, c3,
    checksOut, shelfNote, busyA, gate, rule, capA, goneA, bLit, rep, stencilLbl, collected, leftOut, bd1, bd2, bd3, badgesOut, end,
    tg1, tg2, tg3, surfaced, stamp, qbox, trace, howLbl,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------
function FileCard({
  x,
  y,
  w,
  h,
  notch = 0,
  name,
  opacity = 1,
  lines = 3,
  ghost = false,
  faded = 0,
  nameSize = 20,
  rim,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  notch?: number;
  name?: string;
  opacity?: number;
  lines?: number;
  ghost?: boolean;
  faded?: number;
  nameSize?: number;
  rim?: string;
}) {
  if (opacity <= 0.01) return null;
  const d = filePath(x - w / 2, y - h / 2, w, h, notch);
  return (
    <g opacity={Math.min(1, opacity)}>
      {!ghost && <path d={d} fill="#000" opacity={0.35} transform="translate(3 6)" />}
      <path d={d} fill={ghost ? 'none' : mixHex(PAPER, '#9b9587', faded)} stroke={ghost ? INK : rim ?? PAPER_SHADE} strokeWidth={ghost ? 2 : rim ? 3 : 1.5} strokeDasharray={ghost ? '6 5' : undefined} />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={x - w / 2 + 9} y={y - h / 2 + 16 + i * 13} width={(w - 22) * [0.9, 0.7, 0.8, 0.6][i % 4]} height={5} rx={2.5} fill={ghost ? INK : INK_SOFT} opacity={ghost ? 0.4 : 0.55 * (1 - faded * 0.6)} />
      ))}
      {name && (
        <Txt x={x} y={y + h / 2 + 28} size={nameSize} mono color={INK}>
          {name}
        </Txt>
      )}
    </g>
  );
}

function Wall({ s, x, sign }: { s: SceneState; x: number; sign: number }) {
  const inn = s.get(scene.wallIn);
  const cut = s.get(scene.cutH);
  const t = s.get(scene.clock);
  const x0 = x - WALL.w / 2;
  const hx = x;
  const outer = `M${x0},${WALL.top} L${x0 + WALL.w},${WALL.top} L${x0 + WALL.w},${WALL.bot} L${x0},${WALL.bot} Z`;
  const hole = holeD(hx, HOLE.cy);
  const open = clamp(cut * 1.6 - 0.6);
  const L = 2 * (HOLE.w + HOLE.h) + 2 * HOLE.notch;
  return (
    <g opacity={inn}>
      <defs>
        <linearGradient id={`${P}-wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a4458" />
          <stop offset="0.45" stopColor="#262e3d" />
          <stop offset="1" stopColor="#161b25" />
        </linearGradient>
      </defs>
      <path d={open > 0 ? `${outer} ${hole}` : outer} fillRule="evenodd" fill={`url(#${P}-wall)`} />
      {/* bricks: real marks on the face */}
      {Array.from({ length: 15 }, (_, r) => (
        <line key={r} x1={x0 + 6} x2={x0 + WALL.w - 6} y1={WALL.top + 30 * (r + 1)} y2={WALL.top + 30 * (r + 1)} stroke="#4a5568" strokeOpacity={0.35} strokeWidth={1.5} />
      ))}
      {Array.from({ length: 15 }, (_, r) => (
        <line key={r} x1={x0 + (r % 2 ? 38 : 72)} x2={x0 + (r % 2 ? 38 : 72)} y1={WALL.top + 30 * r + 2} y2={WALL.top + 30 * (r + 1) - 2} stroke="#4a5568" strokeOpacity={0.3} strokeWidth={1.5} />
      ))}
      <rect x={x0} y={WALL.top} width={4} height={WALL.bot - WALL.top} fill="#7c8aa5" opacity={0.6} />
      {/* the stencil: drawn as the manifest is read, then cut through */}
      {cut > 0.01 && (
        <g>
          {open > 0 && <path d={hole} fill="#05070c" opacity={0.6 * open} />}
          <path d={hole} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray={`${L * clamp(cut * 1.3)} ${L}`} opacity={0.6 + 0.4 * Math.sin(t * 2) ** 2} />
        </g>
      )}
      {/* the sign above the wall: the manifest */}
      {sign > 0.01 && (
        <g opacity={sign}>
          <rect x={x - 130} y={SIGN.y - 22} width={260} height={44} rx={8} fill={PAPER} stroke={GOLD} strokeWidth={2} />
          <text x={x} y={SIGN.y + 8} fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={INK_DARK}>
            /outputs/report.md
          </text>
        </g>
      )}
    </g>
  );
}

function Box({ x, y, w, h, opacity = 1, dashed = false, children }: { x: number; y: number; w: number; h: number; opacity?: number; dashed?: boolean; children?: ReactNode }) {
  if (opacity <= 0.01) return null;
  const depth = 26;
  return (
    <g opacity={opacity}>
      {!dashed && <path d={`M${x},${y} L${x + depth},${y - depth} L${x + w + depth},${y - depth} L${x + w},${y} Z`} fill="#2b3446" opacity={0.8} />}
      {!dashed && <path d={`M${x + w},${y} L${x + w + depth},${y - depth} L${x + w + depth},${y + h - depth} L${x + w},${y + h} Z`} fill="#1b2130" />}
      {children}
      <rect x={x} y={y + h * 0.42} width={w} height={h * 0.58} rx={6} fill={dashed ? 'none' : '#334058'} stroke={dashed ? DIM : '#8ea0bf'} strokeWidth={dashed ? 2.5 : 2} strokeDasharray={dashed ? '8 7' : undefined} />
      {dashed && <path d={`M${x},${y + h * 0.42} L${x},${y} M${x + w},${y + h * 0.42} L${x + w},${y}`} stroke={DIM} strokeWidth={2.5} strokeDasharray="8 7" />}
      {!dashed && <rect x={x} y={y + h * 0.42} width={w} height={8} rx={4} fill="#ffffff" opacity={0.12} />}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const end = smooth(s.get(scene.end));
  const leftOut = smooth(s.get(scene.leftOut));
  const wallX = lerp(WALL.cx, END.wall, end);
  const slip = s.get(scene.slip);
  const signOn = clamp(slip - 1.6) * 2.5;
  const box = {
    x: lerp(BOX.x, END.box.x, end),
    y: lerp(BOX.y, END.box.y, end),
    w: lerp(BOX.w, END.box.w, end),
    h: lerp(BOX.h, END.box.h, end),
  };
  const outSide = s.get(scene.outSide);
  const leftOp = 1 - leftOut;

  // where the report.md file is
  const repV = s.get(scene.rep);
  const fileIn = { x: box.x + box.w / 2, y: box.y + box.h * 0.36 };
  const repPos = (() => {
    const by = { x: B.x + B.w + 42, y: B.y + B.h / 2 + 4 };
    const atHole = { x: WALL.cx - WALL.w / 2 - HOLE.w / 2 - 6, y: HOLE.cy };
    const past = { x: WALL.cx + WALL.w / 2 + HOLE.w / 2 + 10, y: HOLE.cy };
    if (repV <= 1) return by;
    if (repV <= 2) {
      const u = smooth(repV - 1);
      return { x: lerp(by.x, atHole.x, u), y: lerp(by.y, atHole.y, u) - Math.sin(u * Math.PI) * 30 };
    }
    if (repV <= 3) {
      const u = repV - 2;
      return { x: lerp(atHole.x, past.x, u), y: HOLE.cy };
    }
    const u = smooth(repV - 3);
    return { x: lerp(past.x, fileIn.x, u), y: lerp(HOLE.cy, fileIn.y, u) - Math.sin(u * Math.PI) * 60 };
  })();
  const repFinal = repV >= 3.999;
  const repDrawPos = repFinal ? fileIn : repPos;
  const repOp = clamp(repV * 2);
  const crossing = repV > 2 && repV < 3;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      {/* /outputs side */}
      <g opacity={outSide}>
        <Txt x={lerp(BOX.x + BOX.w / 2, END.box.x + END.box.w / 2, end)} y={lerp(BOX.y - 40, END.box.y - 136, end)} size={30} mono color={INK} opacity={(1 - end) * (1 - clamp(s.get(scene.collected)))}>
          /outputs
        </Txt>
        <Box x={box.x} y={box.y} w={box.w} h={box.h}>
          {repFinal && repOp > 0 && <FileCard x={fileIn.x} y={fileIn.y} w={HOLE.w} h={HOLE.h} notch={HOLE.notch} rim={OK} />}
        </Box>
        <Txt x={box.x + box.w / 2} y={box.y + box.h * 0.78} size={24} color={INK} halo={false}>
          final collection
        </Txt>
      </g>
      <Collected s={s} box={box} fileIn={fileIn} />

      {/* the file going through: under the wall, so only the hole shows it */}
      {crossing && <FileCard x={repDrawPos.x} y={repDrawPos.y} w={HOLE.w} h={HOLE.h} notch={HOLE.notch} lines={4} />}
      <Wall s={s} x={wallX} sign={signOn} />
      {!crossing && !repFinal && repOp > 0.01 && (
        <FileCard x={repDrawPos.x} y={repDrawPos.y} w={HOLE.w} h={HOLE.h} notch={HOLE.notch} lines={4} name={repV < 1.5 ? 'report.md' : undefined} opacity={repOp} />
      )}

      <g opacity={leftOp}>
        <LeftSide s={s} />
      </g>
      <RightNotes s={s} />
      <Badges s={s} fileIn={fileIn} />
      <EndPieces s={s} box={box} fileIn={fileIn} wallX={wallX} />
      <Tag x={A.x + 214} y={CAND_Y - 70} text="made-up file names" anchor="start" opacity={s.get(scene.example) * (1 - end) * (1 - leftOut)} />
      <Tag x={WALL.cx + WALL.w / 2 + 24} y={512} text="made-up file name" anchor="start" opacity={leftOut * (1 - end)} />
      <Tag x={END.box.x} y={END.box.y + END.box.h + 34} text="made-up file name" anchor="start" opacity={end} />
    </Camera>
  );
}

function Collected({ s, box, fileIn }: { s: SceneState; box: { x: number; y: number; w: number; h: number }; fileIn: { x: number; y: number } }) {
  const c = s.get(scene.collected);
  if (c <= 0.01) return null;
  void box;
  return (
    <g opacity={clamp(c)}>
      <Txt x={fileIn.x} y={fileIn.y - HOLE.h / 2 - 18} size={24} color={OK} mono>
        report.md
      </Txt>
    </g>
  );
}

function LeftSide({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cands = s.get(scene.cands);
  const candNames = s.get(scene.candNames);
  const wsTitle = s.get(scene.wsTitle);
  const pubA = s.get(scene.pubA);
  const slip = s.get(scene.slip);
  const manLbl = s.get(scene.manLbl);
  const key = s.get(scene.key);
  const permLbl = s.get(scene.permLbl);
  const clasp = s.get(scene.clasp);
  const leaseLbl = s.get(scene.leaseLbl);
  const others = s.get(scene.others);
  const pubB = s.get(scene.pubB);
  const bLunge = s.get(scene.bLunge);
  const bar = s.get(scene.bar);
  const refused = s.get(scene.refused);
  const because = s.get(scene.because);
  const other = s.get(scene.other);
  const otherOut = s.get(scene.otherOut);
  const undecl = s.get(scene.undecl);
  const busyA = s.get(scene.busyA);
  const gate = s.get(scene.gate);
  const capA = s.get(scene.capA);
  const goneA = s.get(scene.goneA);
  const bLit = s.get(scene.bLit);

  // the slip: held by A, then flying up to the wall as its sign
  const slipU = smooth(clamp(slip - 1));
  const slipHeld = { x: A.x + 160, y: A.y + A.h + 36 };
  const slipX = lerp(slipHeld.x, SIGN.x, slipU);
  const slipY = lerp(slipHeld.y, SIGN.y, slipU) - Math.sin(slipU * Math.PI) * 40;

  // the key
  const keyAt = (() => {
    const pts = [
      { x: SIGN.x + 160, y: SIGN.y + 2 },
      { x: SIGN.x + 160, y: SIGN.y + 2 },
      { x: CLASP_A.x, y: CLASP_A.y },
      { x: CLASP_A.x, y: (CLASP_A.y + CLASP_B.y) / 2 - 12 },
      { x: CLASP_B.x, y: CLASP_B.y },
    ];
    const i = Math.min(3, Math.floor(key));
    const u = smooth(key - i);
    const a = pts[i];
    const b = pts[Math.min(4, i + 1)];
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - (i === 1 ? Math.sin(u * Math.PI) * 50 : 0) };
  })();
  const keyOp = clamp(key * 2);
  const holder = key < 3.5 ? 'A' : 'B';

  // B arrives from below-left, lunges for the clasp, is stopped by the bar
  const bx = lerp(-300, B.x, smooth(pubB)) + bLunge * 70;
  const barX = B.x + B.w + 70 + 6;

  // the undeclared file
  const oA = { x: A.x + A.w + 50, y: A.y + A.h / 2 };
  const oWall = { x: WALL.cx - WALL.w / 2 - 50, y: HOLE.cy - 70 };
  const oBack = { x: 470, y: 232 };
  const oPos = other <= 1 ? { x: lerp(oA.x, oWall.x, smooth(other)), y: lerp(oA.y, oWall.y, smooth(other)) } : { x: lerp(oWall.x, oBack.x, smooth(other - 1)), y: lerp(oWall.y, oBack.y, smooth(other - 1)) - Math.sin(smooth(other - 1) * Math.PI) * 30 };
  const hit = other > 0.95 && other < 1.6 ? 1 - Math.abs(other - 1.1) * 2 : 0;

  return (
    <g>
      {/* /workspace candidates */}
      <Txt x={A.x} y={CAND_Y - 62} size={30} mono anchor="start" color={INK} opacity={wsTitle}>
        /workspace
      </Txt>
      {CANDS.map((c, i) => (
        <g key={c.name}>
          <FileCard x={c.x} y={CAND_Y + Math.sin(t * 0.8 + i * 2) * 3} w={c.w} h={c.h} notch={c.notch} opacity={clamp(cands * 3 - i)} />
          <Txt x={c.x} y={CAND_Y + c.h / 2 + 28} size={20} mono color={INK} opacity={clamp(cands * 3 - i) * candNames}>
            {c.name}
          </Txt>
        </g>
      ))}

      {/* the other sessions, dimmed behind the lease holder */}
      {others > 0.01 &&
        [RESEARCHER, CODE_READER, VERIFIER].map((r, k) => (
          <SessionCard key={r.name} x={A.x + 18 + (2 - k) * 16} y={A.y + 12 + (2 - k) * 9} w={A.w} h={A.h} role={r} lit={0} opacity={others * 0.5} name=" " />
        ))}
      {/* publisher A */}
      {pubA > 0.01 && (
        <g transform={`translate(${(1 - smooth(pubA)) * -320} 0)`}>
          <SessionCard x={A.x} y={A.y} w={A.w} h={A.h} role={PUBLISHER} name={pubB > 0.01 ? 'publisher A' : 'publisher'} lit={holder === 'A' ? 0.9 : 0.2} grey={capA * 0.85} opacity={pubA * (1 - 0.5 * goneA)} nameSize={26} />
          {goneA > 0.01 && <rect x={A.x - 30} y={A.y - 8} width={A.w + 38} height={A.h + 16} rx={22} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" opacity={goneA} />}
          {busyA > 0.01 && (
            <g opacity={busyA}>
              <circle cx={A.x + A.w - 26} cy={A.y + A.h / 2} r={12} fill="none" stroke={PUBLISHER.lit} strokeWidth={3} strokeDasharray="20 56" transform={`rotate(${t * 240} ${A.x + A.w - 26} ${A.y + A.h / 2})`} />
            </g>
          )}
        </g>
      )}

      {/* the manifest slip held by A */}
      {slip > 0.01 && slip < 1.95 && (
        <g opacity={clamp(slip * 2) * (1 - smooth((slip - 1.75) * 5))}>
          <rect x={slipX - 130} y={slipY - 22} width={260} height={44} rx={8} fill={PAPER} stroke={GOLD} strokeWidth={2} transform={`scale(1)`} />
          <text x={slipX} y={slipY + 8} fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={INK_DARK}>
            /outputs/report.md
          </text>
        </g>
      )}
      <Txt x={A.x} y={slipHeld.y + 56} size={24} anchor="start" color={INK} opacity={manLbl}>
        manifest = the exact paths it may deliver
      </Txt>
      <Txt x={SIGN.x} y={SIGN.y + 60} size={24} color={GOLD} opacity={permLbl}>
        the list is the permission
      </Txt>

      {/* the lease clasp */}
      {clasp > 0.01 && (
        <g opacity={clasp}>
          {[holder === 'A' || key < 3 ? CLASP_A : CLASP_B].map((c) => (
            <g key="c">
              <rect x={c.x - 46} y={c.y - 24} width={92} height={48} rx={12} fill="none" stroke={GOLD} strokeWidth={3} />
              <Txt x={c.x} y={c.y - 34} size={22} weight={800} color={GOLD} spacing={1}>
                LEASE
              </Txt>
            </g>
          ))}
        </g>
      )}
      <Key p={P} x={keyAt.x} y={keyAt.y} s={1.05} opacity={keyOp} />
      {leaseLbl > 0.01 && (
        <g opacity={leaseLbl}>
          <Txt x={A.x} y={64} size={24} anchor="start" color={GOLD}>
            lease = the one key to publish
          </Txt>
          <Txt x={A.x} y={94} size={22} anchor="start" color={DIM} opacity={others}>
            one holder at a time
          </Txt>
        </g>
      )}

      {/* the gate on the key's path */}
      {gate > 0.01 && gate < 2.99 && (
        <g opacity={clamp(gate) * (1 - clamp(gate - 2))}>
          {(() => {
            const g = clamp(gate - 1);
            const y = (CLASP_A.y + CLASP_B.y) / 2 + 22;
            return (
              <g>
                <rect x={CLASP_A.x - 60} y={y - 5} width={14} height={10} rx={3} fill={DIM} />
                <rect x={CLASP_A.x - 46} y={y - 5} width={92 * (1 - g)} height={10} rx={5} fill={g > 0.5 ? OK : BAD} />
              </g>
            );
          })()}
        </g>
      )}

      {/* publisher B */}
      {pubB > 0.01 && (
        <g>
          <SessionCard x={bx} y={B.y} w={B.w} h={B.h} role={PUBLISHER} name="publisher B" lit={bLit} grey={1 - bLit} opacity={smooth(pubB)} nameSize={26} />
          {refused > 0.01 && (
            <g transform={`translate(${barX + 74} ${B.y + B.h / 2}) rotate(-8) scale(${lerp(1.5, 1, clamp(refused))})`} opacity={clamp(refused)}>
              <rect x={-74} y={-20} width={148} height={40} rx={6} fill="#1a0f14" fillOpacity={0.85} stroke={BAD} strokeWidth={3} />
              <text x={0} y={9} fontSize={24} fontWeight={800} textAnchor="middle" fill={BAD} fontFamily={UI} letterSpacing={1}>
                REFUSED
              </text>
            </g>
          )}
        </g>
      )}
      {bar > 0.01 && <rect x={barX} y={B.y - 18 - (1 - clamp(bar)) * 60} width={12} height={B.h + 36} rx={5} fill={BAD} opacity={clamp(bar)} />}
      {because > 0.01 && (
        <Txt x={B.x} y={B.y + B.h + 34} size={24} anchor="start" color={INK} opacity={because}>
          because publisher A can still take work
        </Txt>
      )}

      {/* the undeclared file */}
      {other > 0.01 && otherOut < 0.99 && (
        <g opacity={clamp(other * 3) * (1 - otherOut)}>
          <FileCard x={oPos.x} y={oPos.y} w={96} h={74} notch={0} lines={3} rim={other > 1 ? BAD : undefined} />
          <Txt x={oPos.x} y={oPos.y + 64} size={20} mono color={other > 1 ? BAD : INK}>
            other.md
          </Txt>
          {other > 1.05 && <CrossMark x={oPos.x + 52} y={oPos.y - 42} s={28} width={5} />}
        </g>
      )}
      {hit > 0.01 && <circle cx={WALL.cx - WALL.w / 2} cy={oWall.y} r={30 + 20 * (1 - hit)} fill="none" stroke={BAD} strokeWidth={4} opacity={hit} />}
      <Txt x={oBack.x - 10} y={oBack.y - 52} size={24} color={BAD} opacity={undecl * (1 - otherOut)}>
        undeclared file
      </Txt>
      {/* A's status in line 6 */}
      <Txt x={A.x} y={A.y + A.h + 36} size={24} anchor="start" color={DIM} opacity={capA}>
        {goneA > 0.5 ? '5 of 5 tasks: full, or gone' : '5 of 5 tasks: full'}
      </Txt>
    </g>
  );
}

function RightNotes({ s }: { s: SceneState }) {
  const aperture = s.get(scene.aperture);
  const shelf = s.get(scene.shelf);
  const shelfNote = s.get(scene.shelfNote);
  const baseline = s.get(scene.baseline);
  const baseLbl = s.get(scene.baseLbl);
  const cs = [s.get(scene.c1), s.get(scene.c2), s.get(scene.c3)];
  const out = smooth(s.get(scene.checksOut));
  const rule = s.get(scene.rule);
  const stencil = s.get(scene.stencilLbl);
  const end = smooth(s.get(scene.end));
  const leftOut = smooth(s.get(scene.leftOut));
  const t = s.get(scene.clock);
  const rx = WALL.cx + WALL.w / 2 + 24;
  return (
    <g>
      {aperture > 0.01 && (
        <Txt x={rx} y={HOLE.cy - 64} size={24} anchor="start" color={GOLD} opacity={aperture}>
          aperture =
          <tspan x={rx} dy={30}>
            the opening the manifest cuts
          </tspan>
        </Txt>
      )}
      {stencil > 0.01 && (
        <Txt x={rx} y={HOLE.cy - 72} size={24} anchor="start" color={GOLD} opacity={stencil}>
          stencil = the manifest's shape
        </Txt>
      )}
      {/* the shared scratch shelf: writable by all, never collected */}
      {shelf > 0.01 && (
        <g opacity={shelf * (1 - leftOut)}>
          <rect x={724} y={464} width={190} height={8} rx={3} fill="#8ea0bf" />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={738 + k * 56} y={426 + Math.sin(t + k) * 1.5} width={36} height={36} rx={3} fill={[PART, '#82acf2', '#72d68e'][k]} opacity={0.85} transform={`rotate(${[-6, 4, -2][k]} ${756 + k * 56} 444)`} />
          ))}
          <Txt x={724} y={384} size={22} anchor="start" mono color={INK}>
            /outputs/scratch
          </Txt>
          <Txt x={724} y={410} size={20} anchor="start" color={DIM} opacity={shelfNote}>
            shared, never collected
          </Txt>
        </g>
      )}
      {/* baseline and the three candidates held up to it */}
      {baseline > 0.01 && out < 0.99 && (
        <g opacity={baseline * (1 - out)}>
          <FileCard x={CHECKS[0].x} y={CHECK_Y} w={HOLE.w} h={HOLE.h} notch={HOLE.notch} ghost lines={3} />
          <Txt x={CHECKS[0].x} y={CHECK_Y + 76} size={22} color={INK}>
            baseline
          </Txt>
          <Txt x={CHECKS[0].x - 50} y={CHECK_Y - 70} size={22} anchor="start" color={DIM} opacity={baseLbl}>
            baseline: taken when the lease was granted
          </Txt>
          {[1, 2, 3].map((k) => {
            const c = cs[k - 1];
            if (c <= 0.01) return null;
            const ok = k === 3;
            return (
              <g key={k} opacity={clamp(c * 1.5)} transform={`translate(0 ${(1 - clamp(c)) * 20})`}>
                <FileCard x={CHECKS[k].x} y={CHECK_Y} w={HOLE.w} h={HOLE.h} notch={HOLE.notch} lines={k === 1 ? 0 : 3} faded={k === 2 ? 1 : 0} rim={ok ? OK : BAD} />
                {k === 1 && (
                  <Txt x={CHECKS[k].x} y={CHECK_Y + 6} size={20} color={INK_DARK} halo={false}>
                    0 B
                  </Txt>
                )}
                <Txt x={CHECKS[k].x - 6} y={CHECK_Y + 76} size={22} color={ok ? OK : BAD}>
                  {CHECKS[k].name}
                </Txt>
                {ok ? <CheckMark x={CHECKS[k].x + 34} y={CHECK_Y + 68} s={18} /> : <CrossMark x={CHECKS[k].x + 34} y={CHECK_Y + 68} s={20} width={4} />}
              </g>
            );
          })}
        </g>
      )}
      {/* line 6: when the lease may move */}
      {rule > 0.01 && rule < 3.99 && (
        <g opacity={clamp(rule) * (1 - clamp(rule - 3))}>
          <Txt x={rx + 10} y={150} size={28} anchor="start" color={GOLD}>
            the lease can move when:
          </Txt>
          <Txt x={rx + 10} y={190} size={24} anchor="start" color={INK} opacity={0.35 + 0.65 * clamp(rule - 1)}>
            the old publisher is full or gone
          </Txt>
          <Txt x={rx + 10} y={224} size={24} anchor="start" color={INK} opacity={0.35 + 0.65 * clamp(rule - 2)}>
            and has no publishing work left
          </Txt>
        </g>
      )}
    </g>
  );
}

function Badges({ s, fileIn }: { s: SceneState; fileIn: { x: number; y: number } }) {
  const bs = [s.get(scene.bd1), s.get(scene.bd2), s.get(scene.bd3)];
  const out = smooth(s.get(scene.badgesOut));
  const t = s.get(scene.clock);
  if (bs[0] <= 0.01 || out >= 0.99) return null;
  const rows = [
    { y: 150, name: 'board', rest: 'remembers the item' },
    { y: 280, name: 'guard', rest: 'bounds it, if attached' },
    { y: 410, name: 'fan-in', rest: 'keeps its evidence labeled' },
  ];
  return (
    <g opacity={1 - out}>
      {rows.map((r, k) => {
        const u = bs[k];
        if (u <= 0.01) return null;
        const ix = 110;
        return (
          <g key={r.name} opacity={clamp(u * 1.4)}>
            <path d={`M${ix + 50},${r.y} C${ix + 300},${r.y} ${fileIn.x - 260},${fileIn.y} ${fileIn.x - 50},${fileIn.y}`} fill="none" stroke={INK} strokeOpacity={0.3} strokeWidth={2} strokeDasharray={`${1200 * clamp(u)} 1200`} />
            {k === 0 && <MiniBoard p={P} x={ix - 34} y={r.y - 30} w={68} h={60} rows={4} done={[0, 1, 2, 3]} />}
            {k === 1 && <GuardRing x={ix} y={r.y} r={30} turn={t * 12} plug={0} />}
            {k === 2 &&
              [0, 1, 2].map((j) => {
                const pts: string[] = [];
                for (let x = -36; x <= 36; x += 4) pts.push(`${ix + x},${r.y + 12 * Math.sin(((x + t * 20) / 30) * Math.PI + (j * 2 * Math.PI) / 3)}`);
                return <path key={j} d={`M${pts.join('L')}`} fill="none" stroke={[OK, PART, BAD][j]} strokeWidth={5} strokeLinecap="round" />;
              })}
            <Txt x={ix + 56} y={r.y - 4} size={30} anchor="start" weight={800} color={k === 1 ? GUARD : INK}>
              {r.name}
            </Txt>
            <Txt x={ix + 56} y={r.y + 28} size={24} anchor="start" color={DIM}>
              {r.rest}
            </Txt>
          </g>
        );
      })}
    </g>
  );
}

function EndPieces({ s, box, fileIn, wallX }: { s: SceneState; box: { x: number; y: number; w: number; h: number }; fileIn: { x: number; y: number }; wallX: number }) {
  const end = smooth(s.get(scene.end));
  if (end <= 0.01) return null;
  const tg = [s.get(scene.tg1), s.get(scene.tg2), s.get(scene.tg3)];
  const surfaced = s.get(scene.surfaced);
  const stamp = s.get(scene.stamp);
  const qbox = s.get(scene.qbox);
  const trace = s.get(scene.trace);
  const how = s.get(scene.howLbl);
  const tags = [
    { text: 'EXPLICIT', icon: 'list' },
    { text: 'SCOPED', icon: 'key' },
    { text: 'CHECKABLE', icon: 'ghost' },
  ];
  const tagY = 150;
  const tagX = (k: number) => box.x + box.w / 2 - 215 + k * 215;
  // the trace runs from the stamp through the three tags' icons
  const stampPt = { x: fileIn.x, y: fileIn.y + 6 };
  const pts = [stampPt, ...tags.map((_, k) => ({ x: tagX(k) - 64, y: tagY + 4 }))];
  let path = `M${pts[0].x},${pts[0].y}`;
  for (let k = 1; k < pts.length; k++) path += ` L${pts[k].x},${pts[k].y}`;
  void wallX;
  return (
    <g opacity={end}>
      {/* the trace back along manifest, lease and baseline */}
      {trace > 0.01 && <path d={path} fill="none" stroke={OK} strokeWidth={3} strokeDasharray={`${1400 * trace} 1400`} opacity={0.85} />}
      {tags.map((tag, k) => {
        const u = tg[k];
        if (u <= 0.01) return null;
        const x = tagX(k);
        return (
          <g key={tag.text} opacity={clamp(u * 1.5)} transform={`translate(${x} ${tagY}) scale(${0.8 + 0.2 * clamp(u)})`}>
            <line x1={0} y1={22} x2={(fileIn.x - x) * 0.6} y2={fileIn.y - tagY - HOLE.h / 2 - 34} stroke={OK} strokeOpacity={0.35} strokeWidth={2} />
            <rect x={-100} y={-24} width={200} height={48} rx={24} fill="#0f2a22" stroke={OK} strokeWidth={2.5} />
            {tag.icon === 'list' && (
              <g>
                {[0, 1, 2].map((j) => (
                  <rect key={j} x={-74} y={-11 + j * 8} width={22} height={4} rx={2} fill={OK} />
                ))}
              </g>
            )}
            {tag.icon === 'key' && <Key p={P} x={-66} y={0} s={0.5} />}
            {tag.icon === 'ghost' && <path d={filePath(-72, -13, 20, 26, 4)} fill="none" stroke={OK} strokeWidth={2} strokeDasharray="4 3" />}
            <Txt x={16} y={9} size={24} weight={800} color={OK} spacing={1} halo={false}>
              {tag.text}
            </Txt>
          </g>
        );
      })}
      <Txt x={box.x + box.w / 2} y={box.y + box.h + 76} size={22} color={DIM} opacity={surfaced}>
        an incomplete delivery is surfaced, not hidden
      </Txt>
      {/* the stamp */}
      {stamp > 0.01 && (
        <g transform={`translate(${fileIn.x} ${fileIn.y + 6}) rotate(-10) scale(${lerp(1.8, 1, clamp(stamp))})`} opacity={clamp(stamp * 1.5)}>
          <rect x={-92} y={-22} width={184} height={44} rx={6} fill="#0b1a14" fillOpacity={0.9} stroke={OK} strokeWidth={3.5} />
          <text x={0} y={9} fontSize={26} fontWeight={800} textAnchor="middle" fill={OK} fontFamily={UI} letterSpacing={1.5}>
            DELIVERED ✓
          </text>
        </g>
      )}
      <Txt x={box.x + box.w / 2} y={box.y + box.h + 76} size={24} color={INK} opacity={how}>
        shows what was delivered and how it got in
      </Txt>
      {/* the box nobody fills */}
      {qbox > 0.01 && (
        <g opacity={qbox}>
          <Box x={END.q.x} y={END.q.y} w={END.q.w} h={END.q.h} dashed />
          <Txt x={END.q.x + END.q.w / 2} y={END.q.y + 40} size={40} weight={800} color={DIM}>
            CORRECT?
          </Txt>
          <Txt x={END.q.x + END.q.w / 2} y={END.q.y + END.q.h * 0.72} size={24} color={DIM}>
            not proven here
          </Txt>
        </g>
      )}
    </g>
  );
}

void [INK_SOFT, PAPER_SHADE];
export const vizScene = (): Scene => scene;
