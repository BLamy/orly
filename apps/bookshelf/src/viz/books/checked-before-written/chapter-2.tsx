// Checked Before Written, chapter 2: a ledger on a lectern holds the job; a pen writes the next small job, orange hands
// do it on a slate that is wiped after, and a cyan lens looks at the real files before any row may turn yellow.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  CYAN,
  Chalkboard,
  DIM,
  Eye,
  FONT,
  GREY,
  Glow,
  Hands,
  INK,
  JobSlip,
  LEDGER,
  Label,
  Lamp,
  Ledger,
  Lens,
  ORANGE,
  PAPER,
  Pen,
  ROSE,
  Stamp,
  TXT,
  YELLOW,
  clamp,
  lerp,
  mix,
  scribble,
  span,
  stag,
} from './cast';
import type { RowLook } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'checked-before-written-2';

// the ledger's place on the stage
const LX = 640;
const LY = 118;
const LS = 1;
const rowY = (i: number) => LY + LEDGER.rowY(i) * LS;
const BOX_X = LX + LEDGER.boxX * LS;
// the cast's places
const BOARD = { x: 175, y: 300, s: 0.9 };
const LENS_HOME = { x: 1130, y: 330 };
const PEN_HOME = { x: 820, y: 172 };
/** the 'our reading' tag, just beside the ledger's lower right corner */
const READING_X = 1020;
const SLIP_PARK = { x: 266, y: 128 };
const DESK = { x: 1000, y: 452 };
const FILES = { x: 1160, y: 452 };
const TOGGLE = { x: 1093, y: 440 };
/** the original goal, on its own card beside the record */
const GOAL = { x: 985, y: 130 };
/** the checker's reports, a thin stack beside the record */
const REPORTS = { x: 992, y: 250 };
/** the computer the manager can't touch, far top-left, behind glass */
const MONITOR = { x: 130, y: 96 };
/** what the worker is handed, clipped along the top edge of its slate; the checker report clips on at its side */
const C_GOAL = { x: 92, y: 196, w: 64 };
const C_REC = { x: 172, y: 196, w: 84 };
const C_JOB = { x: 268, y: 196, w: 98 };
const C_REP = { x: 298, y: 272 };
/** the job slip, open and big enough to read, while line 2 says what it holds */
const SLIP_OPEN = { x: 640, y: 332 };
/** line 1 looks closely at the first four rows */
const L1_CAM = { x: 470, y: 246, k: 1.8 };
const l1Screen = (i: number) => (rowY(i) - L1_CAM.y) * L1_CAM.k + 360;
const JOB_ROW = 2;
const ROSE_ROW = 4;
const NEXT_ROW = 5;
const LOCK_ROW = 6;
type XY = { x: number; y: number };

const REPORT_INK = [scribble(-32, -10, 64, 61, 2), scribble(-32, 4, 50, 62, 2), scribble(-32, 18, 58, 63, 2)];
const GOAL_INK = [scribble(-32, 4, 64, 71, 1.8), scribble(-32, 14, 48, 72, 1.8)];
const SCROLL_INK = Array.from({ length: 14 }, (_, i) => scribble(-60, -150 + i * 22, 90 + ((i * 37) % 60), 80 + i, 2));
const STATES = ['complete', 'incomplete', 'blocked'];

/** the worker's short report */
function Report({ x, y, a = 1, s = 1 }: { x: number; y: number; a?: number; s?: number }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      <rect x={-44} y={-30} width={88} height={60} rx={4} fill="#fbf3de" stroke={ORANGE} strokeWidth={2} />
      {REPORT_INK.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.65} />
      ))}
    </g>
  );
}

/** the original goal, a small card */
function GoalCard({ x, y, a = 1, s = 1, glow = 0 }: { x: number; y: number; a?: number; s?: number; glow?: number }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      {glow > 0.01 && <rect x={-52} y={-30} width={104} height={60} rx={8} fill={YELLOW} opacity={0.35 * glow} />}
      <rect x={-45} y={-23} width={90} height={46} rx={4} fill="#fbf3de" stroke="#b9a57c" strokeWidth={1.5} />
      <text x={-34} y={-1} fontFamily={FONT} fontSize={22} fontWeight={800} fill={INK}>
        goal
      </text>
      {GOAL_INK.map((d, i) => (
        <path key={i} d={d} transform="translate(0,2)" fill="none" stroke={INK} strokeWidth={1.4} opacity={0.5} />
      ))}
    </g>
  );
}

/** the checker's reports: a thin stack of cyan-edged cards */
function ReportStack({ x, y, a = 1, glow = 0 }: { x: number; y: number; a?: number; glow?: number }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={a}>
      {glow > 0.01 && <rect x={-50} y={-34} width={100} height={68} rx={8} fill={CYAN} opacity={0.3 * glow} />}
      {[2, 1, 0].map((k) => (
        <g key={k} transform={`translate(${k * 4},${-k * 5})`}>
          <rect x={-38} y={-22} width={76} height={44} rx={4} fill={k === 0 ? '#f3f7f6' : '#d6dedd'} stroke={CYAN} strokeWidth={1.6} />
          {k === 0 && <path d="M-28,-8 h44 M-28,2 h34 M-28,12 h40" stroke="#2a5560" strokeWidth={2} opacity={0.5} />}
        </g>
      ))}
    </g>
  );
}

/** a small card clipped to the slate, tagged with one word */
function MiniCard({ x, y, word, edge, a = 1, w = 68 }: { x: number; y: number; word: string; edge: string; a?: number; w?: number }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={a}>
      <rect x={-w / 2} y={-21} width={w} height={42} rx={4} fill="#fbf3de" stroke={edge} strokeWidth={edge === YELLOW ? 3.5 : 2} />
      <text y={7} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={800} fill={INK}>
        {word}
      </text>
    </g>
  );
}

/** a thin card with a cyan edge: one checker report, so it never looks like the job slip */
function CheckerReportCard({ x, y, a = 1 }: { x: number; y: number; a?: number }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={a}>
      <rect x={-46} y={-31} width={92} height={62} rx={4} fill="#eef5f4" stroke={CYAN} strokeWidth={2} />
      <rect x={-46} y={-31} width={9} height={62} rx={3} fill={CYAN} />
      <text x={5} y={-5} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={800} fill="#1d4650">
        checker
      </text>
      <text x={5} y={20} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={800} fill="#1d4650">
        report
      </text>
    </g>
  );
}

/** the checker's report: complete, incomplete or blocked, one of them lit */
function StateCard({ x, y, s = 1, a = 1, lit, grey = 0 }: { x: number; y: number; s?: number; a?: number; lit: number[]; grey?: number }) {
  if (a <= 0.001) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={a}>
      <rect x={-70} y={-56} width={140} height={112} rx={6} fill="#f3f7f6" stroke={mix(CYAN, '#7d8288', grey)} strokeWidth={2.5} />
      {STATES.map((w, i) => {
        const l = lit[i] * (1 - grey);
        return (
          <g key={w}>
            {l > 0.01 && <rect x={-62} y={-50 + i * 34} width={124} height={30} rx={5} fill={i === 0 ? YELLOW : i === 1 ? '#e6c9a0' : '#c9c2b4'} opacity={l} />}
            <text y={-28 + i * 34} textAnchor="middle" fontFamily={FONT} fontSize={21} fontWeight={l > 0.5 ? 800 : 600} fill={mix('#6b7477', INK, Math.max(l, 0.35))}>
              {w}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const scrollUp = tl.channel('scrollUp', 0);
  const scrollOff = tl.channel('scrollOff', 0);
  const ledger = tl.channel('ledger', 0);
  const rowInk = tl.channel('rowInk', 0);
  const recordLbl = tl.channel('recordLbl', 0);
  // line 1: one row shows the four marks
  const r0done = tl.channel('r0done', 0);
  const r0lock = tl.channel('r0lock', 0);
  const r0rose = tl.channel('r0rose', 0);
  const r0clock = tl.channel('r0clock', 0);
  const word = tl.channel('word', 0);
  const wordA = tl.channel('wordA', 0);
  const thread = tl.channel('thread', 0);
  // the roles
  const penA = tl.channel('penA', 0);
  const pen = tl.channel<XY>('pen', PEN_HOME);
  const boardGhost = tl.channel('boardGhost', 0);
  const boardSolid = tl.channel('boardSolid', 0);
  const lensGhost = tl.channel('lensGhost', 0);
  const lensSolid = tl.channel('lensSolid', 0);
  const lens = tl.channel<XY>('lens', LENS_HOME);
  const roleLbl = tl.channel('roleLbl', 0);
  const jobLit = tl.channel('jobLit', 0);
  const goal = tl.channel('goal', 0);
  const goalGlow = tl.channel('goalGlow', 0);
  const slip = tl.channel('slip', 0);
  const slipPark = tl.channel('slipPark', 0);
  const slipA = tl.channel('slipA', 0);
  const slipLbl = tl.channel('slipLbl', 0);
  // line 3: no hands; the three things the manager works from
  const screen = tl.channel('screen', 0);
  const reach = tl.channel('reach', 0);
  const reports = tl.channel('reports', 0);
  const reportsLbl = tl.channel('reportsLbl', 0);
  const reportsGlow = tl.channel('reportsGlow', 0);
  const ledgerTouch = tl.channel('ledgerTouch', 0);
  // line 4: what the worker gets
  const hands = tl.channel('hands', 0);
  const busy = tl.channel('busy', 0);
  const chalk = tl.channel('chalk', 0);
  const cGoal = tl.channel('cGoal', 0);
  const cRecord = tl.channel('cRecord', 0);
  const cJob = tl.channel('cJob', 0);
  const cReport = tl.channel('cReport', 0);
  const cardsOff = tl.channel('cardsOff', 0);
  const stack = tl.channel('stack', 0);
  const crossed = tl.channel('crossed', 0);
  const scrib = tl.channel('scrib', 0);
  const wipe = tl.channel('wipe', 0);
  const report = tl.channel('report', 0);
  const reportGo = tl.channel('reportGo', 0);
  const reportLbl = tl.channel('reportLbl', 0);
  const held = tl.channel('held', 0);
  const nudge = tl.channel('nudge', 0);
  const claimLbl = tl.channel('claimLbl', 0);
  // line 7: the checker looks and reports
  const desk = tl.channel('desk', 0);
  const testGlow = tl.channel('testGlow', 0);
  const card = tl.channel('card', 0);
  const lit0 = tl.channel('lit0', 0);
  const lit1 = tl.channel('lit1', 0);
  const lit2 = tl.channel('lit2', 0);
  const cardGrey = tl.channel('cardGrey', 0);
  // line 8
  const touch = tl.channel('touch', 0);
  const grab = tl.channel('grab', 0);
  const fileRose = tl.channel('fileRose', 0);
  const toggleRose = tl.channel('toggleRose', 0);
  const violation = tl.channel('violation', 0);
  const lensGrey = tl.channel('lensGrey', 0);
  // line 9
  const jobDone = tl.channel('jobDone', 0);
  const roseRow = tl.channel('roseRow', 0);
  const lockRow = tl.channel('lockRow', 0);
  const rowLbls = tl.channel('rowLbls', 0);
  const seenLbl = tl.channel('seenLbl', 0);
  const nextLit = tl.channel('nextLit', 0);
  const slip2 = tl.channel('slip2', 0);
  const jobOff = tl.channel('jobOff', 0);
  // line 10
  const penGlow = tl.channel('penGlow', 0);
  const boardGlow = tl.channel('boardGlow', 0);
  const lensGlow = tl.channel('lensGlow', 0);
  const loopDraw = tl.channel('loopDraw', 0);
  const loopA = tl.channel('loopA', 0);
  const loopLbl = tl.channel('loopLbl', 0);
  const auditTag = tl.channel('auditTag', 0);
  /** 'only as good as the checks' is the book's reading, not the paper's words: a small tag says so */
  const ourReading = tl.channel('ourReading', 0);
  const nextDone = tl.channel('nextDone', 0);
  const r0final = tl.channel('r0final', 0);
  const carry = tl.channel('carry', 0);
  const eyes = tl.channel('eyes', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the scroll rolls up and slides off; the ledger rises onto its lectern
  tl.tween(scrollUp, 1, { at: 0.1, dur: 1.4, ease: ease.move });
  tl.tween(scrollOff, 1, { at: voice.on(0, 'out') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(ledger, 1, { at: voice.on(0, 'separate') - 0.1, dur: 1.1, ease: ease.move });
  // the label rides up with the ledger, in chapter one's yellow for the notes: the record is that notebook, moved out
  tl.tween(recordLbl, 1, { at: voice.on(0, 'separate record'), dur: 0.6, ease: ease.enter });
  tl.tween(rowInk, 1, { at: voice.on(0, 'holds'), dur: 2.6, ease: ease.linear });

  // 1 — close in on four rows; each takes its look on its word, with the word beside it, and keeps it (so every look,
  //     pending too, is lit well over a second); on "points" the words go, row 0 stays done, a thread to the evidence
  tl.tween(recordLbl, 0, { at: voice.at(1) - 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(cam, L1_CAM, { at: voice.at(1) - 0.5, dur: 1.2, ease: ease.move });
  tl.tween(wordA, 1, { at: voice.on(1, 'done') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(r0done, 1, { at: voice.on(1, 'done') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(word, 1, { at: voice.on(1, 'done') - 0.05, dur: 0.25, ease: ease.enter });
  // pending: a small open clock on row 1's grey box
  tl.tween(r0clock, 1, { at: voice.on(1, 'pending') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(word, 2, { at: voice.on(1, 'pending') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(r0lock, 1, { at: voice.on(1, 'blocked') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(word, 3, { at: voice.on(1, 'blocked') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(r0rose, 1, { at: voice.on(1, 'untrusted') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(word, 4, { at: voice.on(1, 'untrusted') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(wordA, 0, { at: voice.on(1, 'points'), dur: 0.4, ease: ease.enter });
  tl.tween(r0clock, 0, { at: voice.on(1, 'points'), dur: 0.4, ease: ease.enter });
  tl.tween(r0lock, 0, { at: voice.on(1, 'points'), dur: 0.4, ease: ease.enter });
  tl.tween(r0rose, 0, { at: voice.on(1, 'points'), dur: 0.4, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(1, 'evidence') - 0.1, dur: 1.0, ease: ease.draw });

  // 2 — back out; manager, worker, checker; the manager reads the record and the goal, writes one small job and a test
  const l2 = voice.at(2) - 0.4;
  tl.tween(cam, CAMERA_HOME, { at: l2, dur: 1.3, ease: ease.move });
  tl.tween(thread, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(r0done, 0, { at: l2 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(penA, 1, { at: voice.on(2, 'manager') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(roleLbl, 1, { at: voice.on(2, 'manager'), dur: 0.5, ease: ease.enter });
  tl.tween(boardGhost, 1, { at: voice.on(2, 'worker') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(roleLbl, 2, { at: voice.on(2, 'worker'), dur: 0.4, ease: ease.enter });
  tl.tween(lensGhost, 1, { at: voice.on(2, 'checker') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(roleLbl, 3, { at: voice.on(2, 'checker'), dur: 0.4, ease: ease.enter });
  tl.tween(pen, { x: 760, y: rowY(0) - 6 }, { at: voice.on(2, 'reads') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(pen, { x: 760, y: rowY(2) - 6 }, { at: voice.on(2, 'reads') + 0.4, dur: 0.4, ease: ease.linear });
  tl.tween(goal, 1, { at: voice.on(2, 'original') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pen, { x: GOAL.x + 26, y: GOAL.y + 10 }, { at: voice.on(2, 'original'), dur: 0.5, ease: ease.move });
  tl.tween(goalGlow, 1, { at: voice.on(2, 'goal'), dur: 0.3, ease: ease.enter });
  tl.tween(goalGlow, 0, { at: voice.on(2, 'goal') + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(pen, { x: 640, y: rowY(JOB_ROW) - 8 }, { at: voice.on(2, 'writes') - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(jobLit, 1, { at: voice.on(2, 'writes'), dur: 0.4, ease: ease.enter });
  // on "one small job" the slip comes out of its row and opens, big enough to read: goal, test, limits, read first
  tl.tween(slipA, 1, { at: voice.on(2, 'one small') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(slip, 1, { at: voice.on(2, 'one small'), dur: 1.0, ease: ease.move });
  tl.tween(pen, PEN_HOME, { at: voice.on(2, 'small'), dur: 0.8, ease: ease.move });
  tl.tween(slipLbl, 1, { at: voice.on(2, 'test') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(jobLit, 0, { at: voice.end(2), dur: 0.6, ease: ease.enter });
  // then it folds small and parks at the top left
  tl.tween(slipLbl, 0, { at: voice.end(2) + 0.25, dur: 0.4, ease: ease.enter });
  tl.tween(slipPark, 1, { at: voice.end(2) + 0.3, dur: 0.8, ease: ease.move });

  // 3 — the manager has no hands: a dark screen behind glass, top-left, out of reach; it touches only the goal, the
  //     record and the checker's reports
  tl.tween(screen, 1, { at: voice.on(3, "can't") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(reach, 1, { at: voice.on(3, 'touch') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(reach, 0, { at: voice.on(3, 'only') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(reports, 1, { at: voice.on(3, 'from') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pen, { x: GOAL.x + 26, y: GOAL.y + 10 }, { at: voice.on(3, 'goal') - 0.45, dur: 0.5, ease: ease.move });
  tl.tween(goalGlow, 1, { at: voice.on(3, 'goal'), dur: 0.3, ease: ease.enter });
  tl.tween(goalGlow, 0, { at: voice.on(3, 'record') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pen, { x: 760, y: rowY(3) - 6 }, { at: voice.on(3, 'record') - 0.45, dur: 0.5, ease: ease.move });
  tl.tween(ledgerTouch, 1, { at: voice.on(3, 'record'), dur: 0.3, ease: ease.enter });
  tl.tween(ledgerTouch, 0, { at: voice.on(3, "checker's") - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pen, { x: REPORTS.x - 6, y: REPORTS.y - 10 }, { at: voice.on(3, "checker's") - 0.45, dur: 0.5, ease: ease.move });
  tl.tween(reportsGlow, 1, { at: voice.on(3, "checker's"), dur: 0.3, ease: ease.enter });
  tl.tween(reportsLbl, 1, { at: voice.on(3, 'reports'), dur: 0.4, ease: ease.enter });
  tl.tween(reportsGlow, 0, { at: voice.end(3), dur: 0.5, ease: ease.enter });
  tl.tween(pen, PEN_HOME, { at: voice.end(3) + 0.1, dur: 0.8, ease: ease.move });

  // 4 — the worker on a clean slate; it is handed the goal, a page of the record, the job and one checker report; the
  //     old slates are crossed out
  tl.tween(screen, 0, { at: voice.at(4) - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(boardSolid, 1, { at: voice.on(4, 'worker') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(hands, 1, { at: voice.on(4, 'worker'), dur: 0.6, ease: ease.enter });
  tl.tween(chalk, 1, { at: voice.on(4, 'does'), dur: 0.4, ease: ease.enter });
  tl.tween(boardGlow, 0.6, { at: voice.on(4, 'clean') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(boardGlow, 0, { at: voice.on(4, 'clean') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(cGoal, 1, { at: voice.on(4, 'goal') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(cRecord, 1, { at: voice.on(4, 'record') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(cJob, 1, { at: voice.on(4, 'job#2') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(cReport, 1, { at: voice.on(4, 'checker') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(reportsLbl, 0, { at: voice.after(4, 'cites') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(stack, 1, { at: voice.on(4, 'never') - 0.25, dur: 0.5, ease: ease.enter });
  tl.tween(crossed, 1, { at: voice.on(4, 'raw') - 0.05, dur: 0.6, ease: ease.draw });

  // 5 — it works; its history is wiped, with what it was handed; only a short report goes to the checker
  tl.tween(stack, 0, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(goal, 0, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(busy, 9, { at: voice.at(5) - 0.4, dur: 3.2, ease: ease.linear });
  tl.tween(scrib, 1, { at: voice.at(5) - 0.4, dur: 2.6, ease: ease.linear });
  tl.tween(wipe, 1, { at: voice.on(5, 'thrown') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(cardsOff, 1, { at: voice.on(5, 'thrown') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(chalk, 0, { at: voice.on(5, 'thrown'), dur: 0.4, ease: ease.enter });
  tl.tween(report, 1, { at: voice.on(5, 'short') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(reportGo, 1, { at: voice.on(5, 'goes') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(reportLbl, 1, { at: voice.on(5, 'goes') + 1.0, dur: 0.5, ease: ease.enter });

  // 6 — a claim, not a fact: held out to the record, a gap of air, the row unchanged
  tl.tween(reportLbl, 0, { at: voice.on(6, 'claim') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(held, 1, { at: voice.on(6, 'claim') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(claimLbl, 1, { at: voice.on(6, 'claim'), dur: 0.5, ease: ease.enter });
  tl.tween(jobLit, 0.6, { at: voice.on(6, 'record'), dur: 0.3, ease: ease.enter });
  tl.tween(nudge, 1, { at: voice.on(6, "doesn't") - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(nudge, 0, { at: voice.on(6, "doesn't") + 0.3, dur: 0.5, ease: ease.pop });
  tl.tween(jobLit, 0, { at: voice.end(6) + 1.0, dur: 0.5, ease: ease.enter });

  // 7 — the checker looks at the real files and screens, compares them with the manager's test, and reports
  tl.tween(claimLbl, 0, { at: voice.at(7) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(held, 2, { at: voice.at(7) - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(lensSolid, 1, { at: voice.on(7, 'checker') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(desk, 1, { at: voice.on(7, 'looks') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lens, FILES, { at: voice.on(7, 'files') - 0.35, dur: 0.7, ease: ease.move });
  tl.tween(lens, DESK, { at: voice.on(7, 'screens') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(lens, { x: C_JOB.x + 40, y: C_JOB.y + 34 }, { at: voice.on(7, "manager's") - 0.5, dur: 0.8, ease: ease.move });
  tl.tween(testGlow, 1, { at: voice.on(7, 'test') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(testGlow, 0, { at: voice.on(7, 'reports') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lens, LENS_HOME, { at: voice.on(7, 'test') + 0.3, dur: 0.75, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(7, 'reports') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(lit0, 1, { at: voice.on(7, 'complete') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(lit0, 0, { at: voice.on(7, 'incomplete') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(lit1, 1, { at: voice.on(7, 'incomplete') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(lit1, 0, { at: voice.on(7, 'blocked') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(lit2, 1, { at: voice.on(7, 'blocked') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(lit2, 0, { at: voice.end(7) + 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(lit0, 1, { at: voice.end(7) + 0.2, dur: 0.3, ease: ease.enter });

  // 8 — it may look but must not change anything the task depends on; a change is a violation; nothing can be marked done
  tl.tween(touch, 1, { at: voice.on(8, 'look') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lens, DESK, { at: voice.on(8, 'look') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(lens, FILES, { at: voice.on(8, 'change') - 0.5, dur: 0.8, ease: ease.move });
  tl.tween(grab, 1, { at: voice.on(8, 'change') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(fileRose, 1, { at: voice.on(8, 'change') + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(grab, 0, { at: voice.on(8, 'depends') + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(toggleRose, 1, { at: voice.on(8, 'violation') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(violation, 1, { at: voice.on(8, 'violation') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(lensGrey, 1, { at: voice.on(8, "can't") - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cardGrey, 1, { at: voice.on(8, "can't") - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lens, LENS_HOME, { at: voice.on(8, "can't") - 0.1, dur: 0.8, ease: ease.move });

  // 9 — only what the checker confirmed is marked done, with an eye; what it couldn't confirm stays, rose or locked;
  //     the pen picks the next job
  const l9 = voice.at(9) - 0.5;
  tl.tween(touch, 0, { at: l9, dur: 0.4, ease: ease.enter });
  tl.tween(violation, 0, { at: l9, dur: 0.5, ease: ease.enter });
  tl.tween(fileRose, 0, { at: l9, dur: 0.5, ease: ease.enter });
  tl.tween(toggleRose, 0, { at: l9, dur: 0.5, ease: ease.enter });
  tl.tween(desk, 0, { at: l9 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lensGrey, 0, { at: l9, dur: 0.5, ease: ease.enter });
  tl.tween(cardGrey, 0, { at: voice.on(9, 'checker') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: 600, y: rowY(JOB_ROW) }, { at: voice.on(9, 'checker') - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(jobDone, 1, { at: voice.on(9, 'marked') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(seenLbl, 1, { at: voice.on(9, 'done') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lens, { x: 600, y: rowY(ROSE_ROW) + 18 }, { at: voice.on(9, 'in') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(roseRow, 1, { at: voice.on(9, 'record') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lockRow, 1, { at: voice.on(9, 'record') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(rowLbls, 1, { at: voice.on(9, 'record') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lens, LENS_HOME, { at: voice.on(9, 'Then') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pen, { x: 640, y: rowY(NEXT_ROW) - 8 }, { at: voice.on(9, 'manager') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(jobOff, 1, { at: voice.on(9, 'manager'), dur: 0.6, ease: ease.enter });
  tl.tween(nextLit, 1, { at: voice.on(9, 'picks'), dur: 0.4, ease: ease.enter });
  tl.tween(slip2, 1, { at: voice.on(9, 'next') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(pen, PEN_HOME, { at: voice.on(9, 'job') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(nextLit, 0, { at: voice.end(9) + 0.3, dur: 0.5, ease: ease.enter });

  // 10 — manage, execute, audit; only the record and the reports carry over; each eye lights in turn
  tl.tween(seenLbl, 0, { at: voice.at(10) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(rowLbls, 0, { at: voice.at(10) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(loopLbl, 1, { at: voice.at(10), dur: 0.4, ease: ease.enter });
  tl.tween(loopA, 1, { at: voice.on(10, 'manage') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(loopDraw, 1, { at: voice.on(10, 'manage') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(penGlow, 1, { at: voice.on(10, 'manage') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(penGlow, 0, { at: voice.on(10, 'execute') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(boardGlow, 1, { at: voice.on(10, 'execute') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(busy, 12, { at: voice.on(10, 'execute') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(boardGlow, 0, { at: voice.on(10, 'audit') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lensGlow, 1, { at: voice.on(10, 'audit') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(auditTag, 1, { at: voice.on(10, 'audit') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(slip2, 2, { at: voice.on(10, 'audit') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nextDone, 1, { at: voice.on(10, 'audit') + 0.2, dur: 0.6, ease: ease.pop });
  tl.tween(lensGlow, 0, { at: voice.on(10, 'Only') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(r0final, 1, { at: voice.on(10, 'record'), dur: 0.6, ease: ease.pop });
  tl.tween(loopA, 0, { at: voice.on(10, 'carry') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(loopLbl, 0, { at: voice.on(10, 'carry') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(auditTag, 0, { at: voice.on(10, 'carry') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(carry, 1, { at: voice.on(10, 'carry') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(ourReading, 1, { at: voice.on(10, 'only as good') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(eyes, 1, { at: voice.on(10, 'checks') - 0.05, dur: 0.75, ease: ease.linear });

  return {
    tl, cam, life, scrollUp, scrollOff, ledger, rowInk, recordLbl, r0done, r0lock, r0rose, r0clock, word, wordA, thread, penA, pen,
    boardGhost, boardSolid, lensGhost, lensSolid, lens, roleLbl, jobLit, goal, goalGlow, slip, slipPark, slipA, slipLbl, screen, reach,
    reports, reportsLbl, reportsGlow, ledgerTouch, hands, busy, chalk, cGoal, cRecord, cJob, cReport, cardsOff, stack,
    crossed, scrib, wipe, report, reportGo, reportLbl, held, nudge, claimLbl, desk, testGlow, card, lit0, lit1, lit2,
    cardGrey, touch, grab, fileRose, toggleRose, violation, lensGrey, jobDone, roseRow, lockRow, rowLbls, seenLbl, nextLit,
    slip2, jobOff, penGlow, boardGlow, lensGlow, loopDraw, loopA, loopLbl, auditTag, ourReading, nextDone, r0final, carry, eyes,
  };
}
const scene = buildScene();

/** the loop: an orbit around the record through the pen, the slate and the lens */
const loopAt = (t: number): [number, number] => {
  const th = -1.08 - 2 * Math.PI * t;
  return [640 + 530 * Math.cos(th), 300 + 228 * Math.sin(th)];
};
const LOOP = Array.from({ length: 96 }, (_, i) => loopAt(i / 96));

/** the pen's reach toward the computer: dots that stop short of the glass */
const REACH = Array.from({ length: 34 }, (_, i) => {
  const t = i / 33;
  const a = { x: PEN_HOME.x - 6, y: PEN_HOME.y - 8 };
  const c = { x: 520, y: 30 };
  const b = { x: MONITOR.x + 92, y: MONITOR.y + 4 };
  return [(1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * c.y + t * t * b.y];
});

/** the four looks, one on each of the first four rows */
const WORDS = [
  { t: 'done', c: YELLOW },
  { t: 'pending', c: '#d6cdbb' },
  { t: 'blocked', c: GREY },
  { t: 'untrusted', c: ROSE },
];
const LOOK_ROW = [0, 1, 2, 3];

/** the report's way from the slate, over the record, to the checker */
function reportAt(go: number, held: number): XY {
  const a = { x: 330, y: 300 };
  const c = { x: 660, y: 70 };
  const b = { x: 1010, y: 410 };
  const u = clamp(go);
  const x = (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * c.x + u * u * b.x;
  const y = (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * c.y + u * u * b.y;
  const h1 = clamp(held);
  const h2 = clamp(held - 1);
  return { x: x - 32 * h1 + 110 * h2, y: y - 80 * h2 };
}

const fly = (from: XY, to: XY, u: number): XY => {
  const e = clamp(u);
  return { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) - Math.sin(Math.PI * e) * 60 };
};
const EYE_ROWS = [0, JOB_ROW, NEXT_ROW];
const CARRY_A = `M${REPORTS.x},${REPORTS.y - 58} C${REPORTS.x - 20},${60} ${800},${70} ${760},${rowY(3) - 10}`;
const CARRY_B = `M${760},${rowY(3) - 10} C${780},${rowY(1)} ${800},${PEN_HOME.y + 30} ${PEN_HOME.x - 4},${PEN_HOME.y - 4}`;

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const ledgerA = s.get(scene.ledger);
  const pen = s.get(scene.pen);
  const lens = s.get(scene.lens);
  const roleLbl = s.get(scene.roleLbl);
  const jobLit = s.get(scene.jobLit);
  const slip = s.get(scene.slip);
  const slip2 = s.get(scene.slip2);
  const nextLit = s.get(scene.nextLit);
  const word = s.get(scene.word);
  const wordA = s.get(scene.wordA);
  const busy = s.get(scene.busy) + life * 6;
  const wipe = s.get(scene.wipe);
  const boardSolid = s.get(scene.boardSolid);
  const boardGhost = s.get(scene.boardGhost);
  const lensSolid = s.get(scene.lensSolid);
  const lensGhost = s.get(scene.lensGhost);
  const loopLbl = s.get(scene.loopLbl);
  const desk = s.get(scene.desk);
  const fileRose = s.get(scene.fileRose);
  const toggleRose = s.get(scene.toggleRose);
  const grab = s.get(scene.grab);
  const screen = s.get(scene.screen);
  const seenLbl = s.get(scene.seenLbl);
  const touch = s.get(scene.touch);

  const rows: RowLook[] = Array.from({ length: LEDGER.rows }, (_, i) => ({
    ink: stag(s.get(scene.rowInk), i, LEDGER.rows, 0.35),
  }));
  rows[0].done = Math.max(s.get(scene.r0done), s.get(scene.r0final));
  rows[LOOK_ROW[2]].lock = s.get(scene.r0lock);
  rows[LOOK_ROW[3]].rose = s.get(scene.r0rose);
  rows[0].eye = s.get(scene.r0final);
  rows[JOB_ROW].lit = jobLit;
  rows[JOB_ROW].done = s.get(scene.jobDone);
  rows[JOB_ROW].eye = s.get(scene.jobDone);
  rows[ROSE_ROW].rose = s.get(scene.roseRow);
  rows[LOCK_ROW].lock = s.get(scene.lockRow);
  rows[NEXT_ROW].lit = nextLit;
  rows[NEXT_ROW].done = s.get(scene.nextDone);
  rows[NEXT_ROW].eye = s.get(scene.nextDone);

  // the ledger rises onto the lectern
  const rise = (1 - ledgerA) * 70;

  // the job slip: out of its row to the park, then down to the slate's edge as the worker's "job" card
  const cJob = s.get(scene.cJob);
  const jobOff = s.get(scene.jobOff);
  const slipFrom = { x: 560, y: rowY(JOB_ROW) };
  const slipPark = s.get(scene.slipPark);
  const opened = { x: lerp(slipFrom.x, SLIP_OPEN.x, slip), y: lerp(slipFrom.y, SLIP_OPEN.y, slip) };
  const parked = { x: lerp(opened.x, SLIP_PARK.x, slipPark), y: lerp(opened.y, SLIP_PARK.y, slipPark) };
  const jobAt = fly(parked, { x: C_JOB.x, y: C_JOB.y }, cJob);
  const slipS = lerp(lerp(lerp(0.2, 1, slip), 0.24, slipPark), 0.16, clamp(cJob));
  const slipAlpha = s.get(scene.slipA) * (1 - span(cJob, 0.6, 0.9));
  const jobCardA = span(cJob, 0.6, 0.9) * (1 - jobOff);
  const slip2From = { x: 560, y: rowY(NEXT_ROW) };
  const slip2At = fly(slip2From, { x: C_JOB.x, y: C_JOB.y }, slip2);
  const slip2Fade = 1 - clamp(slip2 - 1);

  // what the worker is handed
  const cardsOff = s.get(scene.cardsOff);
  const cGoal = s.get(scene.cGoal);
  const cRecord = s.get(scene.cRecord);
  const cReport = s.get(scene.cReport);
  const goalAt = fly(GOAL, C_GOAL, cGoal);
  const recAt = fly({ x: 520, y: 250 }, C_REC, cRecord);
  const repAt = fly(REPORTS, C_REP, cReport);

  const rp = reportAt(s.get(scene.reportGo), s.get(scene.held));
  const nudge = s.get(scene.nudge);
  const reportA = s.get(scene.report) * (1 - clamp(s.get(scene.held) - 1.4) / 0.6);

  // the scroll from before, rolling up
  const up = s.get(scene.scrollUp);
  const off = s.get(scene.scrollOff);
  const scrollLen = 300 * (1 - up);

  const loopDraw = s.get(scene.loopDraw);
  const loopA = s.get(scene.loopA);
  const atHome = 1 - span(Math.hypot(lens.x - LENS_HOME.x, lens.y - LENS_HOME.y), 30, 120);

  // the checker's report card drops from the lens onto the stack of reports
  const card = s.get(scene.card);
  const cardAt = { x: lerp(LENS_HOME.x, REPORTS.x, card), y: lerp(LENS_HOME.y + 20, REPORTS.y, card) };
  const reach = s.get(scene.reach);
  const carry = s.get(scene.carry);
  const eyes = s.get(scene.eyes);

  return (
    <g>
      <Lamp id={ID} x={640} y={290} r={640} />
      <Camera {...s.get(scene.cam)}>
        {/* the scroll from chapter one leaves */}
        {off < 1 && (
          <g transform={`translate(${640 - 900 * off},${120})`} opacity={1 - off}>
            <rect x={-150} y={0} width={300} height={scrollLen} fill={PAPER} />
            {SCROLL_INK.map((d, i) => {
              const yy = 160 + (-150 + i * 22);
              if (yy > scrollLen - 6) return null;
              return (
                <g key={i}>
                  <path d={d} transform="translate(30,160)" fill="none" stroke={INK} strokeWidth={1.5} opacity={0.6} />
                  {i > 4 && <Stamp x={-112} y={yy} s={0.45} />}
                </g>
              );
            })}
            <rect x={-170} y={-8} width={340} height={16} rx={8} fill="#5e3a20" />
            <rect x={-158} y={scrollLen - 12} width={316} height={26} rx={13} fill="#e8d8b0" />
          </g>
        )}

        {/* the record */}
        <Ledger id={`${ID}-led`} x={LX} y={LY + rise} s={LS} rows={rows} opacity={ledgerA} glow={s.get(scene.ledgerTouch) * 0.7} />

        {s.get(scene.thread) > 0.01 && (
          <g>
            <path
              d={`M${BOX_X - 10},${rowY(0) + 4} C${BOX_X - 40},${rowY(0) + 20} ${BOX_X - 70},${rowY(0) + 30} ${BOX_X - 86},${rowY(0) + 44}`}
              fill="none"
              stroke="#b0573f"
              strokeWidth={1.3}
              strokeDasharray={120}
              strokeDashoffset={120 * (1 - s.get(scene.thread))}
            />
            <g opacity={span(s.get(scene.thread), 0.6, 1)} transform={`translate(${BOX_X - 104},${rowY(0) + 62}) rotate(-6)`}>
              <rect x={-24} y={-20} width={48} height={40} fill="#fbf6ea" stroke="#8f8676" strokeWidth={0.8} />
              <rect x={-19} y={-15} width={38} height={24} fill="#2c4a58" />
              <path d="M-15,4 L-6,-4 L2,1 L14,-10" fill="none" stroke={CYAN} strokeWidth={1.4} />
              <circle cx={0} cy={-20} r={2.6} fill="#b0573f" />
              <text y={32} textAnchor="middle" fontFamily={FONT} fontSize={12} fontWeight={700} fill={TXT}>
                evidence
              </text>
            </g>
          </g>
        )}
        {/* the pending mark: a small open clock on the row's grey box */}
        {s.get(scene.r0clock) > 0.01 && (
          <g transform={`translate(${BOX_X},${rowY(LOOK_ROW[1])})`} opacity={s.get(scene.r0clock)}>
            <circle r={8.5} fill="#fbf6ea" stroke="#4a4236" strokeWidth={1.8} strokeDasharray="44 9.4" transform="rotate(-62)" />
            <path d="M0,-5 V0 L3.8,2.6" fill="none" stroke="#4a4236" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </Camera>

      {/* line 1: the word for the mark */}
      {wordA > 0.01 &&
        WORDS.map((w, i) => (
          <Label key={w.t} x={474} y={l1Screen(LOOK_ROW[i]) + 14} size={40} anchor="end" color={w.c} a={clamp(word - i) * wordA} weight={800}>
            {w.t}
          </Label>
        ))}

      {/* the label for the record */}
      <Label x={LX} y={LY - 30 + rise} size={34} weight={700} color={YELLOW} a={s.get(scene.recordLbl)}>
        the notebook, moved out: <tspan fontWeight={800}>the record</tspan>
      </Label>

      {/* rows the checker could not confirm stay in the ledger, named */}
      {s.get(scene.rowLbls) > 0.01 && (
        <g opacity={s.get(scene.rowLbls)}>
          {[
            { i: ROSE_ROW, t: 'untrusted', c: '#9a2f44' },
            { i: LOCK_ROW, t: 'blocked', c: '#5c5346' },
          ].map((r) => (
            <g key={r.t}>
              <rect x={LX + 120} y={rowY(r.i) - 15} width={140} height={28} rx={4} fill={PAPER} />
              <text x={LX + 252} y={rowY(r.i) + 8} textAnchor="end" fontFamily={FONT} fontSize={22} fontWeight={800} fill={r.c}>
                {r.t}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* the original goal */}
      <GoalCard x={GOAL.x} y={GOAL.y} a={s.get(scene.goal)} glow={s.get(scene.goalGlow)} />
      {/* the checker's reports */}
      <ReportStack x={REPORTS.x} y={REPORTS.y} a={s.get(scene.reports)} glow={s.get(scene.reportsGlow)} />
      <Label x={REPORTS.x} y={REPORTS.y + 56} size={24} color={CYAN} a={s.get(scene.reportsLbl)}>
        reports
      </Label>

      {/* the computer the manager can't touch: top-left, behind glass */}
      {screen > 0.01 && (
        <g opacity={screen}>
          <rect x={MONITOR.x - 55} y={MONITOR.y - 36} width={110} height={72} rx={6} fill="#0d1114" stroke="#4a5258" strokeWidth={3} />
          <rect x={MONITOR.x - 11} y={MONITOR.y + 36} width={22} height={12} fill="#3a4045" />
          <rect x={MONITOR.x - 67} y={MONITOR.y - 48} width={134} height={104} rx={4} fill="#a9d8e6" fillOpacity={0.12} stroke="#cfe9f0" strokeWidth={1.5} strokeOpacity={0.7} />
          <path d={`M${MONITOR.x - 55},${MONITOR.y + 46} L${MONITOR.x - 9},${MONITOR.y - 42} M${MONITOR.x - 33},${MONITOR.y + 50} L${MONITOR.x + 13},${MONITOR.y - 38}`} stroke="#e6f6fa" strokeWidth={2} opacity={0.35} />
          <Label x={MONITOR.x} y={MONITOR.y + 92} size={28} color={DIM}>
            no hands
          </Label>
        </g>
      )}
      {reach > 0.01 &&
        REACH.map(([x, y], i) => (i / REACH.length < reach ? <circle key={i} cx={x} cy={y} r={2.6} fill={YELLOW} opacity={0.75 * screen} /> : null))}

      {/* the worker: old slates, crossed out; the slate; the hands */}
      {s.get(scene.stack) > 0.01 && (
        <g opacity={s.get(scene.stack)}>
          {[2, 1, 0].map((k) => (
            <g key={k} opacity={0.6}>
              <Chalkboard id={`${ID}-old${k}`} x={118 + 12 * k} y={100 - 10 * k} s={0.42} scribbles={1} />
            </g>
          ))}
          {s.get(scene.crossed) > 0.01 && (
            <g stroke={ROSE} strokeWidth={6} strokeLinecap="round" fill="none">
              <path d="M62,46 L204,150" strokeDasharray={180} strokeDashoffset={180 * (1 - s.get(scene.crossed))} />
              <path d="M204,46 L62,150" strokeDasharray={180} strokeDashoffset={180 * (1 - span(s.get(scene.crossed), 0.3, 1))} />
            </g>
          )}
        </g>
      )}
      <Chalkboard
        id={`${ID}-board`}
        x={BOARD.x}
        y={BOARD.y}
        s={BOARD.s}
        opacity={Math.max(boardGhost, boardSolid)}
        ghost={1 - boardSolid}
        scribbles={s.get(scene.scrib)}
        wipe={wipe}
        glow={s.get(scene.boardGlow)}
      />
      <Hands x={BOARD.x} y={BOARD.y + 92} s={0.78} busy={busy} opacity={s.get(scene.hands)} chalk={s.get(scene.chalk)} />

      {/* what the worker is handed: the goal, a page of the record, the job, one checker report */}
      <MiniCard x={goalAt.x} y={goalAt.y} word="goal" edge="#b9a57c" w={C_GOAL.w} a={span(cGoal, 0, 0.15) * (1 - cardsOff)} />
      <MiniCard x={recAt.x} y={recAt.y} word="record" edge="#8f7a52" w={C_REC.w} a={span(cRecord, 0, 0.15) * (1 - cardsOff)} />
      <CheckerReportCard x={repAt.x} y={repAt.y} a={span(cReport, 0, 0.15) * (1 - cardsOff)} />
      {s.get(scene.testGlow) > 0.01 && (
        <rect x={C_JOB.x - C_JOB.w / 2 - 9} y={C_JOB.y - 30} width={C_JOB.w + 18} height={60} rx={8} fill={YELLOW} opacity={0.45 * s.get(scene.testGlow)} />
      )}
      <MiniCard x={jobAt.x} y={jobAt.y} word="job slip" edge={YELLOW} w={C_JOB.w} a={jobCardA} />
      <MiniCard x={slip2At.x} y={slip2At.y} word="job slip" edge={YELLOW} w={C_JOB.w} a={span(slip2, 0.6, 0.9) * slip2Fade} />

      {/* the job slips */}
      <JobSlip x={jobAt.x} y={jobAt.y} s={slipS} a={slipAlpha} labels={span(slipS, 0.75, 0.95)} />
      <Label x={SLIP_OPEN.x} y={SLIP_OPEN.y + 186} size={30} color={YELLOW} a={s.get(scene.slipLbl)}>
        the job slip: goal · test · limits
      </Label>
      <JobSlip x={slip2At.x} y={slip2At.y} s={lerp(0.24, 0.16, clamp(slip2))} a={span(slip2, 0, 0.15) * (1 - span(slip2, 0.6, 0.9))} labels={0} />

      <Pen id={`${ID}-pen`} x={pen.x} y={pen.y} angle={40} s={0.66} opacity={s.get(scene.penA)} glow={s.get(scene.penGlow)} />

      {/* the checker's desk: a screen, a settings toggle and files */}
      {desk > 0.01 && (
        <g opacity={desk}>
          <rect x={DESK.x - 62} y={DESK.y - 42} width={124} height={84} rx={6} fill="#1b2a33" stroke="#7d97a3" strokeWidth={2} />
          <rect x={DESK.x - 54} y={DESK.y - 34} width={108} height={14} rx={2} fill="#33505e" />
          <path d={`M${DESK.x - 48},${DESK.y + 26} L${DESK.x - 24},${DESK.y + 4} L${DESK.x},${DESK.y + 14} L${DESK.x + 40},${DESK.y - 12}`} fill="none" stroke="#9ec9d6" strokeWidth={2.5} />
          <g transform={`translate(${TOGGLE.x},${TOGGLE.y})`}>
            {toggleRose > 0.01 && <rect x={-28} y={-20} width={56} height={40} rx={20} fill={ROSE} opacity={0.35 * toggleRose} />}
            <rect x={-20} y={-11} width={40} height={22} rx={11} fill={mix('#3f8f6f', ROSE, toggleRose)} stroke="#cfd8d6" strokeWidth={1.5} />
            <circle cx={lerp(9, -9, toggleRose)} cy={0} r={8} fill="#f4f1ea" />
          </g>
          {[2, 1, 0].map((k) => (
            <g key={k} transform={`translate(${FILES.x + k * 6 + (k === 0 ? grab * 10 : 0)},${FILES.y - k * 6 + (k === 0 ? -grab * 6 : 0)}) rotate(${k === 0 ? grab * 8 : 0})`}>
              <path d="M-26,-36 h36 l16,16 v56 h-52 Z" fill={k === 0 ? mix('#efe6d2', ROSE, fileRose) : '#d9cfb9'} stroke="#8f8676" strokeWidth={1.2} />
              {k === 0 && <path d="M-18,-10 h34 M-18,2 h28 M-18,14 h32" stroke={INK} strokeWidth={2} opacity={0.4} />}
            </g>
          ))}
        </g>
      )}
      {/* a hand that touches a file */}
      {grab > 0.01 && (
        <g transform={`translate(${FILES.x + 40 + 120 * (1 - grab)},${FILES.y - 70 - 80 * (1 - grab)}) rotate(205)`} opacity={0.85 * span(grab, 0, 0.3)}>
          <path d="M-16,-30 h32 v40 q0,22 -16,22 q-16,0 -16,-22 Z M-14,-30 v-34 a5,5 0 0 1 10,0 v28 M-2,-36 v-40 a5,5 0 0 1 10,0 v40 M10,-34 v-32 a5,5 0 0 1 10,0 v34" fill="#1c1410" stroke="#5b4a3c" strokeWidth={2} />
        </g>
      )}
      {/* the worker's report: a claim */}
      <Report x={rp.x - nudge * 18} y={rp.y} a={reportA} s={lerp(0.8, 1, s.get(scene.report))} />
      {s.get(scene.claimLbl) > 0.01 && (
        <g opacity={s.get(scene.claimLbl)}>
          <path d={`M${rp.x - 50},${rp.y - 36} v72`} stroke={TXT} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.6} />
        </g>
      )}
      <Label x={rp.x} y={rp.y + 70} size={28} color={ORANGE} a={s.get(scene.reportLbl)}>
        report
      </Label>
      <Label x={rp.x + 66} y={rp.y + 76} size={30} a={s.get(scene.claimLbl)}>
        claim ≠ fact
      </Label>

      {/* the checker's report: complete, incomplete or blocked */}
      <StateCard x={cardAt.x} y={cardAt.y} s={lerp(0.7, 1, card)} a={span(card, 0.35, 0.6)} lit={[s.get(scene.lit0), s.get(scene.lit1), s.get(scene.lit2)]} grey={s.get(scene.cardGrey)} />

      {/* the checker */}
      <Lens
        id={`${ID}-lens`}
        x={lens.x}
        y={lens.y}
        r={64}
        opacity={Math.max(lensGhost, lensSolid)}
        ghost={1 - lensSolid}
        grey={s.get(scene.lensGrey)}
        glow={s.get(scene.lensGlow)}
      />

      {s.get(scene.violation) > 0.01 && (
        <g transform={`translate(${1080},${DESK.y - 4}) rotate(-10) scale(${1.4 - 0.4 * s.get(scene.violation)})`} opacity={clamp(s.get(scene.violation) * 1.5)}>
          <rect x={-104} y={-26} width={208} height={52} rx={6} fill="#2a0c14" fillOpacity={0.88} stroke={ROSE} strokeWidth={4} />
          <text y={11} textAnchor="middle" fontFamily={FONT} fontSize={32} fontWeight={900} letterSpacing={2} fill={ROSE}>
            VIOLATION
          </text>
        </g>
      )}

      {/* role labels */}
      <Label x={PEN_HOME.x + 104} y={PEN_HOME.y - 104} size={30} anchor="start" color={YELLOW} a={clamp(roleLbl) * (1 - screen) * (1 - loopLbl)}>
        manager
      </Label>
      <Label x={BOARD.x} y={BOARD.y + 172} size={30} color={ORANGE} a={clamp(roleLbl - 1) * (1 - loopLbl)}>
        worker
      </Label>
      <Label x={LENS_HOME.x} y={LENS_HOME.y - 104} size={30} color={CYAN} a={clamp(roleLbl - 2) * (1 - loopLbl) * (1 - touch) * atHome * (1 - seenLbl)}>
        checker
      </Label>
      <Label x={1090} y={150} size={30} color={TXT} a={touch}>
        look, don&rsquo;t touch
      </Label>
      <Label x={1088} y={130} size={30} color={TXT} a={seenLbl}>
        only what was seen
      </Label>
      <Eye x={966} y={166} s={1.3} a={seenLbl} />
      <Label x={988} y={174} size={22} color={CYAN} anchor="start" a={seenLbl}>
        = seen by the checker
      </Label>

      {/* the loop */}
      {loopDraw > 0.01 &&
        loopA > 0.01 &&
        LOOP.map(([x, y], i) => (i / LOOP.length < loopDraw ? <circle key={i} cx={x} cy={y} r={2.6} fill={TXT} opacity={0.4 * loopA} /> : null))}
      {loopDraw > 0.01 && loopA > 0.01 && (() => {
        const u = (s.t - voice.on(10, 'manage')) / 5;
        const [x, y] = loopAt(u < 1 ? Math.min(u, loopDraw) : u % 1);
        return <Glow x={x} y={y} r={26} color={YELLOW} a={3 * loopA} />;
      })()}
      <Label x={PEN_HOME.x + 104} y={PEN_HOME.y - 104} size={32} anchor="start" color={YELLOW} a={loopLbl * span(s.t, voice.on(10, 'manage') - 0.1, voice.on(10, 'manage') + 0.3)}>
        manage
      </Label>
      <Label x={BOARD.x} y={BOARD.y + 172} size={32} color={ORANGE} a={loopLbl * span(s.t, voice.on(10, 'execute') - 0.1, voice.on(10, 'execute') + 0.3)}>
        execute
      </Label>
      <Label x={LENS_HOME.x} y={LENS_HOME.y - 104} size={32} color={CYAN} a={loopLbl * span(s.t, voice.on(10, 'audit') - 0.1, voice.on(10, 'audit') + 0.3)}>
        audit
      </Label>

      <Label x={1236} y={458} size={24} anchor="end" color={CYAN} a={s.get(scene.auditTag)}>
        audit = the checker&rsquo;s turn
      </Label>

      {/* 'only as good as the checks': our reading, not a finding of the paper */}
      {s.get(scene.ourReading) > 0.001 && (
        <g opacity={s.get(scene.ourReading)}>
          <rect x={READING_X - 80} y={436} width={160} height={38} rx={19} fill="#16120d" stroke={DIM} strokeWidth={1.8} />
          <Label x={READING_X} y={462} size={23} color={DIM} italic>
            our reading
          </Label>
        </g>
      )}

      {/* what carries over: the checker's report into the record, the record to the pen */}
      {carry > 0.01 && (
        <g fill="none" strokeLinecap="round">
          <path d={CARRY_A} stroke={CYAN} strokeWidth={3.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - span(carry, 0, 0.6)} opacity={0.9} />
          <path d={CARRY_B} stroke={YELLOW} strokeWidth={3.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - span(carry, 0.5, 1)} opacity={0.95} />
          <circle cx={760} cy={rowY(3) - 10} r={6} fill={TXT} opacity={span(carry, 0.5, 0.7)} />
        </g>
      )}
      {/* each seen row's eye lights in turn */}
      {eyes > 0.001 &&
        EYE_ROWS.map((r, k) => {
          const u = stag(eyes, k, EYE_ROWS.length, 0.5);
          const p = Math.sin(Math.PI * u);
          return p > 0.01 ? (
            <g key={r}>
              <Glow x={LX + LEDGER.eyeX} y={rowY(r)} r={44} color={CYAN} a={2.4 * p} />
              <circle cx={LX + LEDGER.eyeX} cy={rowY(r)} r={14 + 10 * p} fill="none" stroke={CYAN} strokeWidth={2.5} opacity={p} />
            </g>
          ) : null;
        })}
    </g>
  );
}
export const vizScene = () => scene;
