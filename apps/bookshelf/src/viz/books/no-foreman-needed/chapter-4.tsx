// No Foreman Needed, chapter 4: a team half the size of the fixed one beats it; a solver team grows from one dot to
// 147, retires most of itself and keeps its work; where the result stops; and back to the strip, whole.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  BAND_Y,
  CREAM,
  DIMDOT,
  FONT,
  FilmStrip,
  Flag,
  INK,
  Label,
  NestGlow,
  Note,
  PIC_GAP,
  QUIET,
  RUST,
  SND_GAP,
  Shade,
  Worker,
  clamp,
  lerp,
  mix,
  radialTree,
  span,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const R = (t: number, at: number, dur: number, e: (u: number) => number = ease.move) => e(clamp((t - at) / dur));
const SH = 'no-foreman-needed-4-shade';

const T = {
  fivePrograms: voice.on(0, 'five programs'),
  smat: voice.on(0, 'SMAT'),
  half: voice.on(0, 'about half'),
  biggest: voice.on(0, 'biggest'),
  fixedSize: voice.on(0, 'fixed-size'),
  every: voice.on(0, 'every one'),
  nine: voice.on(1, 'nine'),
  money: voice.on(1, 'forty-three'),
  harder: voice.on(2, 'harder'),
  smt: voice.on(2, 'SMT'),
  satisf: voice.on(2, 'satisfiability modulo theories'),
  conditions: voice.on(2, 'logic conditions'),
  decides: voice.on(2, 'It decides'),
  hold: voice.on(2, 'all hold at once'),
  oneAgent: voice.on(3, 'one agent'),
  empty: voice.on(3, 'empty repository'),
  eighteen: voice.on(3, 'eighteen'),
  n147: voice.after(3, 'forty-seven'),
  hundred: voice.on(3, 'a hundred'),
  retired: voice.on(4, 'retired'),
  their: voice.on(4, 'Their pull requests'),
  pr: voice.on(4, 'pull requests'),
  n47pct: voice.on(4, 'forty-seven percent'),
  counting: voice.on(4, 'counting comments'),
  hardware: voice.on(5, 'hardware'),
  own: voice.on(5, 'own machine'),
  sameIn: voice.on(5, 'same inputs'),
  five: voice.on(5, 'all five tracks'),
  tracks: voice.on(5, 'tracks'),
  categories: voice.on(5, "the contest's categories"),
  published: voice.on(6, 'published scores'),
  butOne: voice.on(6, 'but one'),
  twelve: voice.on(6, 'twelve hundred'),
  ten: voice.on(6, 'ten seconds'),
  there: voice.on(6, 'There'),
  learned: voice.on(7, 'already learned'),
  model: voice.on(7, 'the model'),
  recruit: voice.on(7, 'recruit'),
  finish: voice.on(7, 'just finish'),
  answer: voice.at(8),
  whoever: voice.on(8, 'the worker who saw the gap'),
  called: voice.on(8, 'hired two'),
  picture: voice.on(8, 'picture'),
  sound: voice.on(8, 'sound'),
  orch: voice.on(8, 'orchestrator teams'),
  rule: voice.on(8, 'whoever sees the gap decides'),
  fix: voice.on(8, 'fixes the board'),
  last: voice.on(8, 'board'),
};

// ── line 0: SMAT's team beside the fixed-size team of 32
const SMAT_C = { x: 370, y: 285 };
const SMALL = radialTree(17, 3, { r: 105, sx: 1.35, turn: 0.3 });
const GRID_C = { x: 960, y: 285 };
const GRID = Array.from({ length: 32 }, (_, i) => ({ x: GRID_C.x + ((i % 8) - 3.5) * 44, y: GRID_C.y + (Math.floor(i / 8) - 1.5) * 46 }));

// ── line 2: what an SMT solver decides, on made-up conditions (an example, not an input from the paper)
const CONDS = ['x > 3', 'x < 9', 'x even', 'x < 2'];
const COND_X = 540;
const COND_Y = (k: number) => 152 + k * 96;
const COND_W = 290;
const COND_H = 82;
const CLASH = [0, 3]; // x > 3 and x < 2 can't both hold
const OK_GREEN = '#8fd694'; // a condition x = 4 satisfies
// from "It decides" on, x tries a value about every beat, and the cards it fails turn red
const TRY_STEP = (T.hold - T.decides) / 3;
const TRIES = [
  { v: 2, at: T.decides, fails: [0] },
  { v: 3, at: T.decides + TRY_STEP, fails: [0, 2] },
  { v: 5, at: T.decides + 2 * TRY_STEP, fails: [2] },
];

// ── lines 3 to 7: the solver team of 147
const BIG_C = { x: 540, y: 292 };
const BIG = radialTree(147, 41, { r: 205, sx: 1.62, turn: 0.15, depth: 4 });
const birthBig = (i: number) => (i === 0 ? 0 : T.eighteen + Math.pow(i / 146, 0.8) * (T.n147 - T.eighteen));
// 93 retire in the first hour, mostly the earlier ones
const RETIRED = (() => {
  const r = mulberry32(12);
  const order = BIG.map((_, i) => ({ i, k: r() * 1.4 - i / 147 })).filter((o) => o.i !== 0);
  order.sort((a, b) => b.k - a.k);
  const set = new Set(order.slice(0, 92).map((o) => o.i));
  set.add(0);
  return set;
})();
const retireRank = (() => {
  const m = new Map<number, number>();
  [...RETIRED].forEach((i, k) => m.set(i, k));
  return m;
})();
// a few of the retired send a block of their work into the solver
const SENDERS = [...RETIRED].filter((i) => i > 30).slice(0, 12);
const BIG_LINKS = BIG.map((n, i) => (n.parent >= 0 ? { a: n.parent, b: i } : null)).filter((l): l is { a: number; b: number } => !!l);
// the dot that will hesitate in line 7: an outer one still working
const HESITANT = (() => {
  let best = 1;
  BIG.forEach((n, i) => {
    if (RETIRED.has(i)) return;
    if (n.x > 60 && n.x < 260 && n.y < -60 && n.y > -200 && n.x > BIG[best].x) best = i;
  });
  return best;
})();

// ── the bar of the final solver's code, and the five contest tracks
const BAR = { x: 1050, y0: 400, h: 240, w: 74 };
// lines 5 and 6: five columns, one per contest track. Line 5: local runs inside one frame (the authors' machine).
// Line 6: the frame goes; SMAT's local score above its dot, the published winning score with its ring.
const RAIL_X = (k: number) => 670 + k * 122;
const RAIL = { top: 206, bot: 296 };
const FRAME = { x0: 540, x1: 1236, y0: 150, y1: 340 };
const LOCAL = { smat: 206, win: 296 };
const INCR = 4; // Incremental
const TRACKS = [['Single', 'Query'], ['Unsat', 'Core'], ['Model', 'Validation'], ['Parallel'], ['Incremental']];
// Table 11: SMAT's local score at 10 s and the contest's published winning score at 1,200 s, per track (one decimal);
// the tracks' scales differ, so the numbers are written, not plotted
const SCORE_SMAT = [48.9, 50.5, 36.6, 3.4, 17.2];
const SCORE_WIN = [40.4, 26.3, 28.3, 0.6, 40.4];
const POSE5 = { x: 290, y: 300, s: 0.6 };

// ── line 8: back to the strip, SMAT's
const TEAM = [-380, 0, 300, 390];
// the strip comes back large in the middle, and moves to the left half when the orchestrator comparison arrives
const STRIP_BIG = { x: 640, y: 340, s: 0.85 };
const STRIP = { x: 335, y: 330, s: 0.58 };
const RULE = 'The bet: whoever sees the gap decides';
// Table 9's averages, drawn to scale from a zero baseline
const PANEL = { base: 420, k: 3.3, w: 64 };
const ORCH = { cx: 720, v: 55.84 };
const SMATC = { cx: 850, v: 67.78 };
const colTop = (v: number) => PANEL.base - v * PANEL.k;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // the five programs, SMAT's team on its word, the fixed-size team on its word
  const slots = tl.channel('slots', 0);
  tl.tween(slots, 1, { at: T.fivePrograms, dur: 0.5, ease: ease.enter });
  const teams = tl.channel('teams', 0);
  tl.tween(teams, 1, { at: T.smat - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(teams, 0, { at: T.harder, dur: 0.8, ease: ease.enter });
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: T.biggest - 0.1, dur: 0.7, ease: ease.enter });
  const gridLbl = tl.channel('gridLbl', 0);
  tl.tween(gridLbl, 1, { at: T.fixedSize - 0.1, dur: 0.4, ease: ease.enter });
  const half = tl.channel('half', 0);
  tl.tween(half, 1, { at: T.half, dur: 0.5, ease: ease.enter });
  tl.tween(half, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  const checks = tl.channel('checks', 0);
  tl.tween(checks, 1, { at: T.every, dur: 0.9, ease: ease.linear });
  const checksOut = tl.channel('checksOut', 1);
  tl.tween(checksOut, 0, { at: voice.on(1, 'tests') - 0.4, dur: 0.4, ease: ease.enter });
  const nine = tl.channel('nine', 0);
  tl.tween(nine, 1, { at: T.nine, dur: 0.6, ease: ease.pop });
  const cost = tl.channel('cost', 0);
  tl.tween(cost, 1, { at: voice.on(1, 'tests'), dur: 0.7, ease: ease.move });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: T.money, dur: 0.9, ease: ease.move });
  const l1Out = tl.channel('l1Out', 1);
  tl.tween(l1Out, 0, { at: T.harder, dur: 0.6, ease: ease.enter });

  // line 2: three made-up conditions arrive with the harder test; a check runs down them; a fourth conflicts
  const conds = tl.channel('conds', 0);
  tl.tween(conds, 1, { at: T.harder, dur: 1.4, ease: ease.linear });
  const smtName = tl.channel('smtName', 0);
  tl.tween(smtName, 1, { at: T.smt - 0.1, dur: 0.5, ease: ease.enter });
  const smtLong = tl.channel('smtLong', 0);
  tl.tween(smtLong, 1, { at: T.satisf - 0.05, dur: 0.5, ease: ease.enter });
  const condsGlow = tl.channel('condsGlow', 0);
  // the cards light as the narrator says what the solver decides, full on "logic conditions"
  tl.tween(condsGlow, 1, { at: voice.on(2, 'decides'), dur: T.conditions + 0.3 - voice.on(2, 'decides'), ease: ease.linear });
  // x = 4 and its three checks hold for about two seconds before the fourth card joins
  const check = tl.channel('check', 0);
  tl.tween(check, 1, { at: T.hold, dur: 0.6, ease: ease.linear });
  const fourth = tl.channel('fourth', 0);
  tl.tween(fourth, 1, { at: T.hold + 2.2, dur: 0.5, ease: ease.pop });
  const conflict = tl.channel('conflict', 0);
  tl.tween(conflict, 1, { at: T.hold + 2.55, dur: 0.4, ease: ease.enter });
  // the clash stays readable a moment, so the one agent arrives with the empty repository
  const knotOut = tl.channel('knotOut', 0);
  tl.tween(knotOut, 1, { at: T.empty - 0.1, dur: 0.6, ease: ease.move });

  const oneLbl = tl.channel('oneLbl', 0);
  tl.tween(oneLbl, 1, { at: T.empty + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(oneLbl, 0, { at: T.eighteen, dur: 0.5, ease: ease.enter });
  const repo = tl.channel('repo', 0);
  tl.tween(repo, 1, { at: T.empty - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(repo, 0, { at: T.eighteen, dur: 0.6, ease: ease.enter });
  const counter = tl.channel('counter', 0);
  tl.tween(counter, 1, { at: T.eighteen - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(counter, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  const mins = tl.channel('mins', 0);
  tl.tween(mins, 1, { at: T.eighteen, dur: 0.5, ease: ease.enter });

  const retire = tl.channel('retire', 0);
  tl.tween(retire, 1, { at: T.retired, dur: 2.6, ease: ease.linear });
  const bar = tl.channel('bar', 0);
  tl.tween(bar, 1, { at: T.their - 0.2, dur: 0.6, ease: ease.enter });
  const send = tl.channel('send', 0);
  tl.tween(send, 1, { at: T.their, dur: T.n47pct + 0.25 - T.their, ease: ease.linear });
  const barLbl = tl.channel('barLbl', 0);
  tl.tween(barLbl, 1, { at: T.n47pct, dur: 0.5, ease: ease.enter });
  const prNote = tl.channel('prNote', 0);
  tl.tween(prNote, 1, { at: T.pr - 0.05, dur: 0.4, ease: ease.enter });
  const barNote = tl.channel('barNote', 0);
  tl.tween(barNote, 1, { at: T.counting - 0.05, dur: 0.4, ease: ease.enter });
  // the bar and its words stay a beat past the line, so the caption is up for more than three seconds
  const l4Out = tl.channel('l4Out', 1);
  tl.tween(l4Out, 0, { at: voice.at(5) + 0.7, dur: 0.5, ease: ease.enter });

  const pose = tl.channel('pose', { x: BIG_C.x, y: BIG_C.y, s: 1 });
  tl.tween(pose, POSE5, { at: voice.at(5), dur: 2.0, ease: ease.move });
  // the five tracks come up empty as the narrator names what couldn't be matched
  const rails = tl.channel('rails', 0);
  tl.tween(rails, 1, { at: T.hardware, dur: 1.4, ease: ease.linear });
  const frames = tl.channel('frames', 0);
  tl.tween(frames, 1, { at: T.own - 0.05, dur: 0.9, ease: ease.draw });
  const dots = tl.channel('dots', 0);
  tl.tween(dots, 1, { at: T.sameIn, dur: 0.8, ease: ease.linear });
  const wins = tl.channel('wins', 0);
  tl.tween(wins, 1, { at: T.five, dur: 1.0, ease: ease.linear });
  const winsLbl = tl.channel('winsLbl', 0);
  tl.tween(winsLbl, 1, { at: voice.on(5, 'five tracks'), dur: 0.5, ease: ease.enter });
  tl.tween(winsLbl, 0, { at: T.published - 0.3, dur: 0.4, ease: ease.enter });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: T.tracks - 0.05, dur: 0.9, ease: ease.linear });
  const trackNote = tl.channel('trackNote', 0);
  tl.tween(trackNote, 1, { at: T.categories - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(trackNote, 0, { at: T.there, dur: 0.5, ease: ease.enter });
  // on "published scores" the frame, its heading and the local winners' dots go; the published rings take their place
  const localOut = tl.channel('localOut', 0);
  tl.tween(localOut, 1, { at: T.published - 0.05, dur: 0.6, ease: ease.enter });
  const head6 = tl.channel('head6', 0);
  tl.tween(head6, 1, { at: T.published + 0.4, dur: 0.5, ease: ease.enter });
  const rings = tl.channel('rings', 0);
  tl.tween(rings, 1, { at: T.published - 0.05, dur: 0.9, ease: ease.linear });
  // Incremental: the published ring rises above SMAT's dot
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: T.butOne - 0.05, dur: 0.8, ease: ease.move });
  const scores = tl.channel('scores', 0);
  tl.tween(scores, 1, { at: T.published + 0.1, dur: 0.9, ease: ease.linear });
  const ahead = tl.channel('ahead', 0);
  tl.tween(ahead, 1, { at: T.butOne - 0.05, dur: 0.5, ease: ease.enter });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: T.twelve - 0.05, dur: 0.5, ease: ease.enter });
  const clock10 = tl.channel('clock10', 0);
  tl.tween(clock10, 1, { at: T.ten - 0.05, dur: 0.5, ease: ease.enter });
  const l6Out = tl.channel('l6Out', 1);
  tl.tween(l6Out, 0, { at: voice.at(7), dur: 0.6, ease: ease.enter });

  // line 7: in on one member deciding
  const h = BIG[HESITANT];
  tl.tween(cam, { x: POSE5.x + h.x * POSE5.s - 10, y: POSE5.y + h.y * POSE5.s + 6, k: 2.2 }, { at: voice.at(7), dur: 2.2, ease: ease.move });
  const ghostBud = tl.channel('ghostBud', 0);
  tl.tween(ghostBud, 1, { at: T.recruit, dur: 0.6, ease: ease.enter });
  const ghostBlock = tl.channel('ghostBlock', 0);
  tl.tween(ghostBlock, 1, { at: T.finish, dur: 0.6, ease: ease.enter });
  const modelNote = tl.channel('modelNote', 0);
  tl.tween(modelNote, 1, { at: T.model - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(modelNote, 0, { at: T.answer, dur: 0.5, ease: ease.enter });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: T.recruit, dur: 0.5, ease: ease.enter });
  const treeOut = tl.channel('treeOut', 0);
  tl.tween(treeOut, 1, { at: T.answer, dur: 0.8, ease: ease.enter });
  tl.tween(ask, 0, { at: T.answer, dur: 0.5, ease: ease.enter });
  tl.set(cam, CAMERA_HOME, T.answer + 0.8);

  // line 8: the strip again
  const stripPose = tl.channel('stripPose', STRIP_BIG);
  tl.tween(stripPose, STRIP, { at: T.orch - 0.05, dur: 0.9, ease: ease.move });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: T.answer + 0.4, dur: 0.9, ease: ease.enter });
  const spot = tl.channel('spot', 0);
  tl.tween(spot, 1, { at: T.whoever, dur: 0.6, ease: ease.pop });
  const stripLbl = tl.channel('stripLbl', 0);
  tl.tween(stripLbl, 1, { at: T.answer + 0.7, dur: 0.5, ease: ease.enter });
  // the closing words type in on their phrase; a stale note beside the strip is fixed on its phrase
  const rule = tl.channel('rule', 0);
  tl.tween(rule, 1, { at: T.rule - 0.05, dur: 1.1, ease: ease.linear });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: T.answer + 0.9, dur: 0.5, ease: ease.enter });
  const noteFix = tl.channel('noteFix', 0);
  tl.tween(noteFix, 1, { at: T.fix - 0.05, dur: 0.5, ease: ease.enter });
  const bud = tl.channel('bud', 0);
  tl.tween(bud, 1, { at: T.called, dur: 0.6, ease: ease.pop });
  const go = tl.channel('go', 0);
  tl.tween(go, 1, { at: T.called + 0.6, dur: 0.9, ease: ease.move });
  const fillP = tl.channel('fillP', 0);
  tl.tween(fillP, 1, { at: T.picture, dur: 0.6, ease: ease.enter });
  const fillS = tl.channel('fillS', 0);
  tl.tween(fillS, 1, { at: T.sound, dur: 0.6, ease: ease.enter });
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: T.sound, dur: 0.6, ease: ease.enter });
  // the orchestrator comparison, on its words
  const panel = tl.channel('panel', 0);
  tl.tween(panel, 1, { at: T.orch - 0.05, dur: 0.9, ease: ease.move });
  const lead = tl.channel('lead', 0);
  tl.tween(lead, 1, { at: T.orch + 0.75, dur: 0.6, ease: ease.move });
  const costNote = tl.channel('costNote', 0);
  tl.tween(costNote, 1, { at: T.orch + 1.25, dur: 0.4, ease: ease.enter });
  const paper = tl.channel('paper', 0);
  tl.tween(paper, 1, { at: T.last, dur: 0.4, ease: ease.enter });

  return {
    tl, life, cam, slots, teams, grid, gridLbl, half, checks, checksOut, nine, cost, cut, l1Out, conds, smtName, condsGlow,
    check, fourth, conflict, smtLong, barNote, knotOut, oneLbl, repo, counter, mins, retire, bar, send, barLbl, l4Out, pose, rails, frames,
    dots, wins, winsLbl, rings, scores, ahead, clock, clock10, l6Out, ghostBud, ghostBlock, ask, treeOut, strip, stripLbl, spot, rule,
    bud, go, fillP, fillS, glow, note, noteFix, prNote, names, trackNote, localOut, head6, swap, modelNote, panel, lead,
    costNote, paper, stripPose,
  };
}
const scene = buildScene();

function Check({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${0.6 + 0.4 * u})`} opacity={u}>
      <circle r={22} fill={AMBER} opacity={0.18} />
      <circle r={22} fill="none" stroke={AMBER} strokeWidth={2} />
      <path d="M-10,1 L-3,9 L11,-8" fill="none" stroke={AMBER} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A clock whose filled wedge is the time allowed per script, on one scale: the full face is 1,200 seconds. */
function ClockIcon({ x, y, o, secs, label, color, left = false }: { x: number; y: number; o: number; secs: number; label: string; color: string; left?: boolean }) {
  if (o <= 0.01) return null;
  const r = 18;
  const f = Math.min(0.9999, (secs / 1200) * o);
  const a = f * Math.PI * 2;
  const wedge = `M0,0 L0,${-r} A${r},${r} 0 ${f > 0.5 ? 1 : 0} 1 ${(Math.sin(a) * r).toFixed(2)},${(-Math.cos(a) * r).toFixed(2)} Z`;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <circle r={r} fill="#1a140c" stroke={color} strokeWidth={2.5} />
      <path d={wedge} fill={color} opacity={0.85} />
      <line x1={0} y1={0} x2={Math.sin(a) * r} y2={-Math.cos(a) * r} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <Label x={left ? -r - 14 : r + 14} y={1} text={label} size={26} weight={700} color={color} anchor={left ? 'end' : 'start'} />
    </g>
  );
}

/** a short name on a dark pill */
function Tag({ x, y, text, o }: { x: number; y: number; text: string; o: number }) {
  if (o <= 0.01) return null;
  const w = text.length * 13 + 30;
  return (
    <g opacity={clamp(o)}>
      <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={18} fill="#1d150b" stroke={QUIET} strokeWidth={1} />
      <Label x={x} y={y + 1} text={text} size={24} color={CREAM} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const camS = s.get(scene.cam);
  const teams = s.get(scene.teams);
  const l1Out = s.get(scene.l1Out);

  // ── the big tree's state at this moment
  const pose = s.get(scene.pose);
  const retire = s.get(scene.retire);
  const treeOut = s.get(scene.treeOut);
  const knotOut = s.get(scene.knotOut);
  const bigOn = knotOut > 0.01 && treeOut < 0.99;
  const at = (i: number) => {
    const n = BIG[i];
    const p = n.parent >= 0 ? BIG[n.parent] : n;
    const b = i === 0 ? 1 : R(life, birthBig(i), 0.5, ease.enter);
    return { x: pose.x + lerp(p.x, n.x, b) * pose.s, y: pose.y + lerp(p.y, n.y, b) * pose.s, b };
  };
  const pts = bigOn ? BIG.map((_, i) => at(i)) : [];
  const litOf = (i: number) => {
    if (!RETIRED.has(i)) return 1;
    const k = retireRank.get(i) ?? 0;
    return 1 - clamp((retire * (RETIRED.size + 8) - k) / 8);
  };
  const born = bigOn ? Math.min(147, Math.round(pts.reduce((n, p) => n + (p.b > 0.5 ? 1 : 0), 0))) : 1;

  // the strip of line 8
  const strip = s.get(scene.strip);
  const SP = s.get(scene.stripPose);
  const bud = s.get(scene.bud);
  const go = s.get(scene.go);
  const fillP = s.get(scene.fillP);
  const fillS = s.get(scene.fillS);
  const spotU = s.get(scene.spot);

  // line 1: cost bars, from zero
  const cost = s.get(scene.cost) * l1Out;
  const cut = s.get(scene.cut);
  const BX = 470;
  const FULLW = 400;
  const smatW = FULLW * (1 - 0.432 * cut);

  // the conditions of line 2
  const condsU = s.get(scene.conds);
  const knot = (condsU > 0 ? 1 : 0) * (1 - knotOut) * Math.min(1, condsU * 4);
  const condsGlow = s.get(scene.condsGlow);
  const check = s.get(scene.check);
  const fourth = s.get(scene.fourth);
  const conflict = s.get(scene.conflict);
  // which value x is trying now, and how far it has come in
  let tryK = -1;
  TRIES.forEach((t, k) => {
    if (life >= t.at) tryK = k;
  });
  const tryOn = tryK >= 0 ? 1 : 0;
  const tryU = tryK >= 0 ? R(life, TRIES[tryK].at, 0.15, ease.enter) : 0;

  const l6Out = s.get(scene.l6Out);
  const rails = s.get(scene.rails) * (l6Out > 0.01 ? 1 : 0);
  const frames = s.get(scene.frames);
  const wins = s.get(scene.wins);
  const rings = s.get(scene.rings);
  const ahead = s.get(scene.ahead);
  const localOut = s.get(scene.localOut);
  const swap = s.get(scene.swap);

  return (
    <g>
      <Shade id={SH} />
      {/* ── line 0 and 1: SMAT's team beside a fixed-size team twice its size */}
      {teams > 0.01 && (
        <g opacity={teams}>
          <NestGlow id="no-foreman-needed-4-nestA" x={SMAT_C.x} y={SMAT_C.y} r={150 * (0.5 + 0.5 * teams)} />
          {SMALL.map((n, i) =>
            n.parent >= 0 ? (
              <line key={i} x1={SMAT_C.x + SMALL[n.parent].x * teams} y1={SMAT_C.y + SMALL[n.parent].y * teams} x2={SMAT_C.x + n.x * teams} y2={SMAT_C.y + n.y * teams} stroke={AMBER} strokeWidth={2} opacity={0.5} />
            ) : null,
          )}
          {SMALL.map((n, i) => (
            <Worker key={i} x={SMAT_C.x + n.x * teams} y={SMAT_C.y + n.y * teams} r={10} lit={[0, 5, 9].includes(i) ? 0 : 1} wait={i === 12 ? 1 : 0} phase={life + i} shade={SH} />
          ))}
          {s.get(scene.grid) > 0.01 &&
            GRID.map((g, i) => (
              <Worker key={i} x={g.x} y={g.y + Math.sin(life * 1.4 + i * 0.7) * 1.5} r={10} phase={life} shade={SH} color="#d9cfbd" opacity={clamp(s.get(scene.grid) * 3 - (i % 8) * 0.25)} />
            ))}
          <Label x={SMAT_C.x} y={118} text="SMAT" size={36} weight={800} color={AMBER} />
          <Label x={GRID_C.x} y={158} text="fixed-size team" size={34} weight={700} color={QUIET} opacity={s.get(scene.gridLbl)} />
        </g>
      )}
      {/* the five programs: empty slots, then a check on each */}
      {s.get(scene.slots) * s.get(scene.checksOut) > 0.01 && (
        <g opacity={s.get(scene.slots) * s.get(scene.checksOut)}>
          <Label x={SMAT_C.x - 150} y={471} text="5 programs" size={28} color={QUIET} anchor="end" />
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} cx={SMAT_C.x - 120 + k * 60} cy={470} r={22} fill="none" stroke={QUIET} strokeWidth={1.6} strokeDasharray="3 4" />
          ))}
        </g>
      )}
      <Label x={640} y={262} text="about half" size={32} weight={700} opacity={s.get(scene.half)} />
      <Label x={640} y={298} text="the members" size={32} weight={700} opacity={s.get(scene.half)} />
      {s.get(scene.checks) > 0.01 &&
        [0, 1, 2, 3, 4].map((k) => <Check key={k} x={SMAT_C.x - 120 + k * 60} y={470} u={clamp(s.get(scene.checks) * 5.5 - k) * s.get(scene.checksOut)} />)}
      {s.get(scene.nine) * l1Out > 0.01 && (
        <g opacity={s.get(scene.nine) * l1Out}>
          <Label x={612} y={112} text="+9" size={104} weight={800} color={AMBER} anchor="end" />
          <Label x={628} y={124} text="points" size={34} weight={700} anchor="start" />
        </g>
      )}
      {cost > 0.01 && (
        <g opacity={cost}>
          <Label x={BX - 16} y={438} text="fixed-size team" size={26} color={QUIET} anchor="end" />
          <Label x={BX - 16} y={478} text="SMAT" size={26} color={AMBER} anchor="end" weight={700} />
          <rect x={BX} y={426} width={FULLW * cost} height={24} rx={4} fill="#d9cfbd" opacity={0.8} />
          <rect x={BX} y={466} width={smatW * cost} height={24} rx={4} fill={AMBER} />
          {cut > 0.01 && (
            <rect x={BX + smatW} y={466} width={FULLW - smatW} height={24} rx={4} fill="none" stroke={AMBER} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.35 * span(cut, 0.4, 1)} />
          )}
          <Label x={BX + FULLW + 18} y={478} text="43% less money" size={28} weight={700} anchor="start" opacity={span(cut, 0.5, 1)} />
          <Label x={BX + FULLW + 18} y={438} text="cost" size={26} color={QUIET} anchor="start" />
        </g>
      )}

      {/* ── line 2: an SMT solver decides whether conditions can all hold at once: three that can, then one that breaks them */}
      {knot > 0.01 && (
        <g opacity={knot}>
          <Label x={640} y={52} text="SMT solver" size={44} weight={800} opacity={s.get(scene.smtName)} />
          <Label x={640} y={92} text="satisfiability modulo theories" size={28} weight={600} color="#d9cfbd" opacity={s.get(scene.smtLong)} />
          <Tag x={COND_X - COND_W / 2 - 100} y={COND_Y(0)} text="an example" o={span(condsU, 0, 0.3)} />
          {CONDS.map((c, k) => {
            const u = k < 3 ? clamp(condsU * 3.4 - k * 1.1) : fourth;
            if (u <= 0.01) return null;
            const y = COND_Y(k);
            const dx = (1 - u) * (k < 3 ? -40 : 120);
            const clash = CLASH.includes(k) ? conflict : 0;
            const lit = mix('#8a7d68', AMBER, condsGlow);
            const stroke = mix(CLASH.includes(k) ? lit : mix(lit, '#8a7d68', conflict), RUST, clash);
            const ck = k < 3 ? clamp(check * 3.3 - k) : 0;
            const failU = tryOn > 0 && TRIES[tryK].fails.includes(k) ? tryU * (1 - span(check, 0, 0.3)) : 0;
            return (
              <g key={k} opacity={Math.min(1, u * 1.5)} transform={`translate(${dx},0)`}>
                <rect x={COND_X - COND_W / 2} y={y - COND_H / 2} width={COND_W} height={COND_H} rx={12} fill={mix('#1d150b', '#3a1408', Math.max(clash, failU))} stroke={failU > 0.01 ? mix(stroke, RUST, failU) : stroke} strokeWidth={2.5 + failU} />
                {failU > 0.01 && (
                  <g transform={`translate(${COND_X + COND_W / 2 + 36},${y})`} opacity={failU}>
                    <line x1={-10} y1={-10} x2={10} y2={10} stroke={RUST} strokeWidth={5} strokeLinecap="round" />
                    <line x1={10} y1={-10} x2={-10} y2={10} stroke={RUST} strokeWidth={5} strokeLinecap="round" />
                  </g>
                )}
                <text x={COND_X} y={y + 2} fill={INK} fontFamily={colors.font.mono} fontSize={46} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
                  {c}
                </text>
                {ck > 0.01 && (
                  <g transform={`translate(${COND_X + COND_W / 2 + 36},${y})`} opacity={ck * (1 - conflict)}>
                    <path d="M-11,1 L-3,10 L12,-9" fill="none" stroke={OK_GREEN} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
                {k === 3 && u > 0.6 && (
                  <g transform={`translate(${COND_X + COND_W / 2 + 36},${y})`} opacity={span(u, 0.6, 1)}>
                    <line x1={-10} y1={-10} x2={10} y2={10} stroke={RUST} strokeWidth={5} strokeLinecap="round" />
                    <line x1={10} y1={-10} x2={-10} y2={10} stroke={RUST} strokeWidth={5} strokeLinecap="round" />
                  </g>
                )}
              </g>
            );
          })}
          {/* the value being tried: x = 4 fits the first three; with x < 2 added, nothing fits */}
          <Label x={930} y={COND_Y(1) + 10} text="x = ?" size={80} weight={800} color={QUIET} opacity={span(condsU, 0.5, 1) * (1 - span(check, 0, 0.3)) * (1 - tryOn)} />
          {tryOn > 0 && (
            <Label x={930} y={COND_Y(1) + 10} text={`x = ${TRIES[tryK].v}`} size={80} weight={800} color={INK} opacity={tryU * (1 - span(check, 0, 0.3))} />
          )}
          {check > 0.01 && (
            <g>
              <Label x={930} y={COND_Y(1) + 10} text="x = 4" size={80} weight={800} color={AMBER} opacity={span(check, 0, 0.3) * (1 - conflict)} />
              <Label x={930} y={COND_Y(1) + 10} text="x = ?" size={80} weight={800} color={RUST} opacity={conflict} />
              <Label x={930} y={COND_Y(2) + 24} text="all hold" size={34} weight={700} color={AMBER} opacity={span(check, 0.8, 1) * (1 - conflict)} />
              <Label x={930} y={COND_Y(2) + 24} text="conflict" size={34} weight={700} color={RUST} opacity={conflict} />
            </g>
          )}
        </g>
      )}

      {/* ── line 3: the empty repository */}
      {s.get(scene.repo) > 0.01 && (
        <g opacity={s.get(scene.repo)}>
          <rect x={BIG_C.x - 190} y={BIG_C.y - 120} width={380} height={240} rx={14} fill="none" stroke={QUIET} strokeWidth={2.5} strokeDasharray="8 8" />
          <Label x={BIG_C.x} y={BIG_C.y - 146} text="empty repository" size={30} color={QUIET} />
        </g>
      )}
      <Label x={BIG_C.x + 34} y={BIG_C.y + 2} text="1 agent" size={30} weight={700} anchor="start" opacity={s.get(scene.oneLbl)} />

      {/* the one agent, before the team grows */}
      {bigOn && born < 3 &&
        [0, 0.5].map((off) => {
          const u = (life * 0.6 + off) % 1;
          return <circle key={off} cx={BIG_C.x} cy={BIG_C.y} r={14 + u * 80} fill="none" stroke={AMBER} strokeWidth={2} opacity={(1 - u) * 0.55 * knotOut} />;
        })}
      <Camera {...camS}>
        {bigOn && (
          <g opacity={(1 - treeOut) * Math.min(1, knotOut * 1.5)}>
            <NestGlow id="no-foreman-needed-4-nestB" x={pose.x} y={pose.y} r={(40 + 230 * clamp(born / 147)) * pose.s} />
            <path
              d={BIG_LINKS.filter((l) => pts[l.b].b > 0.01)
                .map((l) => `M${pts[l.a].x.toFixed(1)},${pts[l.a].y.toFixed(1)}L${pts[l.b].x.toFixed(1)},${pts[l.b].y.toFixed(1)}`)
                .join('')}
              stroke={AMBER}
              strokeWidth={1.4}
              opacity={0.35}
              fill="none"
            />
            {pts.map((p, i) => {
              if (p.b <= 0.01) return null;
              const lit = litOf(i);
              const rr = (i === 0 ? lerp(14, 9, clamp(born / 20)) : 5.5) * Math.min(1, p.b * 1.3) * (0.6 + 0.4 * pose.s) * (i === HESITANT ? 1 + 0.25 * span(camS.k, 1, 2.6) : 1);
              const col = mix(DIMDOT, AMBER, lit);
              const leaving = lit > 0.02 && lit < 0.98 ? 1 - lit : 0;
              return (
                <g key={i}>
                  {lit > 0.5 && <circle cx={p.x} cy={p.y} r={rr * 2.4} fill={AMBER} opacity={0.12 * lit} />}
                  {leaving > 0 && <circle cx={p.x} cy={p.y} r={rr * (1.6 + 2.2 * leaving)} fill="none" stroke={QUIET} strokeWidth={1.4} opacity={0.8 * (1 - leaving)} />}
                  <circle cx={p.x} cy={p.y} r={rr} fill={col} />
                </g>
              );
            })}
            {/* line 7: recruit, or finish it alone? */}
            {(() => {
              const hp = pts[HESITANT];
              if (!hp) return null;
              const sway = Math.sin(life * 2.2) * 3 * s.get(scene.ghostBlock);
              const gb = s.get(scene.ghostBud);
              const gk = s.get(scene.ghostBlock);
              return (
                <g>
                  {gb > 0.01 && (
                    <g opacity={gb * (0.55 + 0.45 * Math.max(0, Math.sin(life * 2.2)))}>
                      <line x1={hp.x} y1={hp.y} x2={hp.x + 38} y2={hp.y - 30} stroke={AMBER} strokeWidth={1.6} strokeDasharray="3 3" />
                      <circle cx={hp.x + 44} cy={hp.y - 35} r={9} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="3 2.5" />
                    </g>
                  )}
                  {gk > 0.01 && (
                    <rect x={hp.x - 58} y={hp.y + 12} width={18} height={18} rx={3} fill="none" stroke={CREAM} strokeWidth={2} strokeDasharray="3 2.5" opacity={gk * (0.55 + 0.45 * Math.max(0, -Math.sin(life * 2.2)))} />
                  )}
                  {gb > 0.01 && <circle cx={hp.x + sway} cy={hp.y} r={10} fill="none" stroke={AMBER} strokeWidth={1.5} opacity={gb} />}
                  {/* the key: what each dashed shape stands for */}
                  <Label x={hp.x + 58} y={hp.y - 35} text="recruit" size={13} weight={700} color={AMBER} anchor="start" opacity={gb} />
                  <Label x={hp.x - 64} y={hp.y + 21} text="finish" size={13} weight={700} color={CREAM} anchor="end" opacity={gk} />
                  {gk > 0.01 && <line x1={hp.x - 8} y1={hp.y + 6} x2={hp.x - 38} y2={hp.y + 20} stroke={CREAM} strokeWidth={1.4} strokeDasharray="3 3" opacity={gk * 0.8} />}
                </g>
              );
            })()}
          </g>
        )}
      </Camera>
      <Label x={1080} y={176} text="1 agent → 147" size={30} color={QUIET} opacity={s.get(scene.counter)} />
      <Label x={1080} y={300} text={String(born)} size={124} weight={800} color={AMBER} opacity={s.get(scene.counter)} />
      <Label x={1080} y={392} text="18 min" size={36} weight={700} opacity={s.get(scene.mins) * s.get(scene.counter)} />

      {/* ── line 4: retired, but their work stays in the solver */}
      {s.get(scene.bar) * s.get(scene.l4Out) > 0.01 && (
        <g opacity={s.get(scene.bar) * s.get(scene.l4Out)}>
          <rect x={BAR.x - BAR.w / 2} y={BAR.y0 - BAR.h} width={BAR.w} height={BAR.h} rx={6} fill="#1a140c" stroke={QUIET} strokeWidth={2} />
          <rect x={BAR.x - BAR.w / 2 + 4} y={BAR.y0 - 4 - (BAR.h - 8) * 0.471 * span(s.get(scene.send), 0.25, 1)} width={BAR.w - 8} height={(BAR.h - 8) * 0.471 * span(s.get(scene.send), 0.25, 1)} rx={3} fill={AMBER} opacity={0.85} />
          {Array.from({ length: 9 }, (_, k) => (
            <line key={k} x1={BAR.x - BAR.w / 2 + 4} x2={BAR.x + BAR.w / 2 - 4} y1={BAR.y0 - 4 - ((BAR.h - 8) / 20) * (k + 1)} y2={BAR.y0 - 4 - ((BAR.h - 8) / 20) * (k + 1)} stroke="#1a140c" strokeWidth={2} opacity={span(s.get(scene.send), 0.25 + k * 0.08, 0.3 + k * 0.08)} />
          ))}
          {SENDERS.map((i, k) => {
            const u = clamp(s.get(scene.send) * 1.6 - k * 0.06);
            if (u <= 0 || u >= 1 || !pts[i]) return null;
            const tx = BAR.x;
            const ty = BAR.y0 - 20 - k * 8;
            const e = ease.move(u);
            return <rect key={k} x={lerp(pts[i].x, tx, e) - 5} y={lerp(pts[i].y, ty, e) - 5} width={10} height={10} rx={2} fill={AMBER} />;
          })}
          <Label x={1250} y={100} text="retired: 47% of the solver's lines" size={28} weight={700} anchor="end" opacity={s.get(scene.barLbl)} />
          <Label x={1250} y={134} text="counting comments and blank lines" size={22} color={QUIET} anchor="end" opacity={s.get(scene.barNote)} />
          <Label x={1040} y={434} text="pull request:" size={26} weight={700} opacity={s.get(scene.prNote)} />
          <Label x={1040} y={466} text="a finished change to the code" size={24} color={QUIET} opacity={s.get(scene.prNote)} />
        </g>
      )}

      {/* ── lines 5 and 6: five contest tracks, rank order only. Line 5: local runs inside the authors' machine. Line 6:
          the published winning scores beside SMAT's local ones, ten numbers, Incremental the one exception */}
      {rails > 0.01 && (
        <g opacity={l6Out}>
          {frames * (1 - localOut) > 0.01 && (
            <g opacity={frames * (1 - localOut)}>
              <rect x={FRAME.x0} y={FRAME.y0} width={FRAME.x1 - FRAME.x0} height={FRAME.y1 - FRAME.y0} rx={16} fill="#ffffff" fillOpacity={0.025} stroke={INK} strokeWidth={2} strokeOpacity={0.55} />
              <Label x={(RAIL_X(0) + RAIL_X(4)) / 2} y={FRAME.y0 - 26} text="authors' machine, not the contest's" size={28} weight={700} />
            </g>
          )}
          {s.get(scene.head6) > 0.01 && (
            <text x={(RAIL_X(0) + RAIL_X(4)) / 2} y={FRAME.y0 - 26} fontFamily={FONT} fontSize={26} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={s.get(scene.head6)}>
              <tspan fill="#d9cfbd">published winner scores</tspan>
              <tspan fill={INK}> vs </tspan>
              <tspan fill={AMBER}>SMAT, local run</tspan>
            </text>
          )}
          {[0, 1, 2, 3, 4].map((k) => {
            const x = RAIL_X(k);
            const ru = clamp(rails * 5.5 - k);
            const du = clamp(s.get(scene.dots) * 5.5 - k);
            const w = clamp(wins * 5.5 - k);
            const mid = (LOCAL.smat + LOCAL.win) / 2;
            const isIncr = k === INCR;
            const red = isIncr ? ahead : 0;
            const sw = isIncr ? swap : 0;
            // SMAT's dot on top and the published ring below, except Incremental after "but one"
            const smatY = lerp(lerp(mid, LOCAL.smat, w), LOCAL.win, sw);
            const winY = lerp(mid, LOCAL.win, w);
            const ringY = lerp(LOCAL.win, LOCAL.smat, sw);
            const ringU = clamp(rings * 5.5 - k);
            const sc = clamp(s.get(scene.scores) * 5.5 - k);
            const nm = clamp(s.get(scene.names) * 5.5 - k);
            const railC = mix('#b9b0a0', RUST, red);
            const winC = mix('#d9cfbd', RUST, red);
            // a score sits outside its mark: above when the mark is on top, below when it is underneath
            const smatTxtY = lerp(smatY - 32, smatY + 32, sw);
            const ringTxtY = lerp(ringY + 32, ringY - 32, sw);
            return (
              <g key={k}>
                <line x1={x} x2={x} y1={RAIL.top} y2={lerp(RAIL.top, RAIL.bot, ru)} stroke={railC} strokeWidth={2 + red} opacity={0.55 + 0.4 * red} />
                {du > 0.01 && (
                  <g opacity={du}>
                    {localOut < 0.99 && <circle cx={x - (1 - w) * 10} cy={winY} r={10 * (1 - localOut)} fill="#d9cfbd" />}
                    <circle cx={x + (1 - w) * 10} cy={smatY} r={11} fill={AMBER} />
                  </g>
                )}
                {ringU > 0.01 && <circle cx={x} cy={ringY} r={13} fill="none" stroke={winC} strokeWidth={3} opacity={ringU} />}
                <Label x={x} y={smatTxtY} text={SCORE_SMAT[k].toFixed(1)} size={24} weight={800} color={AMBER} opacity={sc} />
                <Label x={x} y={ringTxtY} text={SCORE_WIN[k].toFixed(1)} size={24} weight={800} color={winC} opacity={sc} />
                {nm > 0.01 && (
                  <text x={x} y={TRACKS[k].length > 1 ? 364 : 376} fontFamily={FONT} fontSize={20} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fill={isIncr ? mix(INK, RUST, red) : INK} opacity={nm}>
                    {TRACKS[k].map((t, j) => (
                      <tspan key={j} x={x} dy={j === 0 ? 0 : 24}>
                        {t}
                      </tspan>
                    ))}
                  </text>
                )}
              </g>
            );
          })}
          <Label x={RAIL_X(0) - 32} y={LOCAL.smat} text="SMAT" size={26} color={AMBER} anchor="end" weight={700} opacity={s.get(scene.dots) * (1 - localOut)} />
          <Label x={RAIL_X(0) - 32} y={LOCAL.win} text="winner" size={26} color="#d9cfbd" anchor="end" weight={700} opacity={s.get(scene.dots) * (1 - localOut)} />
          <Label x={(RAIL_X(0) + RAIL_X(4)) / 2} y={432} text="5 of 5 local runs" size={30} weight={700} color={AMBER} opacity={s.get(scene.winsLbl)} />
          <Label x={(RAIL_X(0) + RAIL_X(4)) / 2} y={474} text="track score: weighted sum over divisions" size={22} color={QUIET} opacity={s.get(scene.trackNote)} />
          {/* the two time limits, together under the Incremental column, below every number */}
          <ClockIcon x={RAIL_X(INCR) + 24} y={432} o={s.get(scene.clock)} secs={1200} label="contest 1,200 s" color="#d9cfbd" left />
          <ClockIcon x={RAIL_X(INCR) + 24} y={476} o={s.get(scene.clock10)} secs={10} label="authors' machine 10 s" color={AMBER} left />
        </g>
      )}

      {s.get(scene.modelNote) > 0.01 && (
        <g opacity={s.get(scene.modelNote)}>
          <rect x={640 - 300} y={104 - 24} width={600} height={48} rx={24} fill="#0d0a06" opacity={0.8} />
          <text x={640} y={105} fontFamily={FONT} fontSize={30} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
            <tspan fill={INK}>the model: </tspan>
            <tspan fill="#d9cfbd" fontWeight={600}>the AI each member runs on</tspan>
          </text>
        </g>
      )}
      <Label x={640} y={172} text="recruit, or just finish?" size={44} weight={700} opacity={s.get(scene.ask)} />

      {/* ── line 8: the strip, whole */}
      {strip > 0.01 && (
        <FilmStrip
          id="no-foreman-needed-4-strip"
          x={SP.x}
          y={SP.y}
          s={SP.s}
          opacity={strip}
          built={1}
          gapOpen={[1, 1]}
          gapFill={[fillP, fillS]}
          glow={s.get(scene.glow)}
          phase={life}
        >
          {TEAM.map((x, k) => (
            <Worker key={k} x={x + (k === 1 ? 0 : Math.sin(life * 1.1 + k * 2.3) * 8)} y={BAND_Y} r={k === 1 ? 11 + 3 * spotU : 11} glow={k === 1 ? spotU * 0.8 : 0} phase={life} shade={SH} />
          ))}
          {spotU > 0.01 && go < 0.5 && (
            <g opacity={1 - span(go, 0, 0.5)}>
              <Flag x={-8} y={BAND_Y - 18} up={spotU} s={1.5} />
              <Flag x={8} y={BAND_Y - 18} up={spotU} s={1.5} />
            </g>
          )}
          {[
            { from: { x: 44, y: BAND_Y - 42 }, to: { x: PIC_GAP.cx, y: BAND_Y } },
            { from: { x: -44, y: BAND_Y - 42 }, to: { x: SND_GAP.cx, y: BAND_Y } },
          ].map((r, k) => {
            if (bud <= 0.01) return null;
            const bx = lerp(0, r.from.x, bud);
            const by = lerp(BAND_Y, r.from.y, bud);
            const f = k === 0 ? fillP : fillS;
            return <Worker key={k} x={lerp(bx, r.to.x, go)} y={lerp(by, r.to.y, go)} r={13 * Math.min(1, bud)} glow={f * 0.6} phase={life} shade={SH} />;
          })}
          {/* the film runs: a soft light passing along the strip once it is whole */}
          {s.get(scene.glow) > 0.5 && (
            <rect x={-450 + (((life - T.sound) * 0.5) % 1) * 900 - 40} y={-120} width={80} height={240} fill="#fff3d0" opacity={0.08 * s.get(scene.glow)} />
          )}
        </FilmStrip>
      )}
      <Label x={SP.x - 450 * SP.s + 4} y={SP.y - 120 * SP.s - 28} text="SMAT" size={34} weight={800} color={AMBER} anchor="start" opacity={s.get(scene.stripLbl) * strip} />
      {s.get(scene.note) > 0.01 && (
        <Note x={SP.x + 450 * SP.s - 60} y={SP.y - 120 * SP.s - 46} w={96} h={64} rot={-4} stale={1 - s.get(scene.noteFix)} glow={s.get(scene.noteFix) * (1 - s.get(scene.noteFix)) * 4} opacity={s.get(scene.note) * strip} />
      )}
      {/* the orchestrator team against SMAT, Table 9's averages, to scale */}
      {s.get(scene.panel) > 0.01 && (() => {
        const g = s.get(scene.panel);
        const ld = s.get(scene.lead);
        const oTop = colTop(ORCH.v * g);
        const sTop = colTop(SMATC.v * g);
        const BRX = SMATC.cx + PANEL.w / 2 + 22;
        return (
          <g>
            {ld > 0.01 && <line x1={ORCH.cx} y1={colTop(ORCH.v)} x2={lerp(ORCH.cx, BRX + 6, ld)} y2={colTop(ORCH.v)} stroke="#d9cfbd" strokeWidth={1.6} strokeDasharray="4 5" opacity={0.8} />}
            <rect x={ORCH.cx - PANEL.w / 2} y={oTop} width={PANEL.w} height={PANEL.base - oTop} rx={4} fill="#d9cfbd" opacity={0.85} />
            <rect x={SMATC.cx - PANEL.w / 2} y={sTop} width={PANEL.w} height={PANEL.base - sTop} rx={4} fill={AMBER} />
            <line x1={ORCH.cx - PANEL.w / 2 - 16} x2={SMATC.cx + PANEL.w / 2 + 16} y1={PANEL.base} y2={PANEL.base} stroke={QUIET} strokeWidth={2} opacity={g} />
            <Label x={ORCH.cx} y={oTop - 22} text="55.84" size={28} weight={800} color="#d9cfbd" opacity={span(g, 0.5, 1)} />
            <Label x={SMATC.cx} y={sTop - 22} text="67.78" size={28} weight={800} color={AMBER} opacity={span(g, 0.5, 1)} />
            <Label x={(ORCH.cx + SMATC.cx) / 2} y={PANEL.base + 82} text="mean pass rate, five programs (%)" size={22} color={QUIET} opacity={g} />
            <Label x={ORCH.cx} y={PANEL.base + 24} text="orchestrator" size={22} weight={700} color="#d9cfbd" opacity={g} />
            <Label x={ORCH.cx} y={PANEL.base + 50} text="team, 24 h" size={22} color="#d9cfbd" opacity={g} />
            <Label x={SMATC.cx} y={PANEL.base + 24} text="SMAT," size={22} weight={700} color={AMBER} opacity={g} />
            <Label x={SMATC.cx} y={PANEL.base + 50} text="75 min" size={22} color={AMBER} opacity={g} />
            {ld > 0.01 && (
              <g opacity={Math.min(1, ld * 2)}>
                <path d={`M${BRX - 8},${colTop(SMATC.v)} H${BRX} V${lerp(colTop(SMATC.v), colTop(ORCH.v), ld)} M${BRX - 8},${colTop(ORCH.v)} H${BRX}`} stroke={INK} strokeWidth={3} fill="none" />
                <Label x={BRX + 20} y={colTop(SMATC.v) + 2} text="SMAT leads orchestrator" size={24} weight={700} anchor="start" opacity={span(ld, 0.4, 1)} />
                <Label x={BRX + 20} y={colTop(SMATC.v) + 32} text="team by 11.94 points" size={24} weight={700} anchor="start" opacity={span(ld, 0.4, 1)} />
              </g>
            )}
            <Label x={BRX + 20} y={colTop(SMATC.v) + 70} text="at 44.1% lower total cost" size={22} color={QUIET} anchor="start" opacity={s.get(scene.costNote)} />
          </g>
        );
      })()}
      <Label x={640} y={548} text="paper: arXiv 2612.34628" size={22} color={QUIET} opacity={s.get(scene.paper)} />
      {s.get(scene.rule) > 0.01 && (
        // typed in place: the unwritten letters hold their room, so the line never shifts as it fills
        <text x={640} y={96} fontFamily={FONT} fontSize={44} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
          <tspan fill={AMBER}>{RULE.slice(0, Math.round(RULE.length * s.get(scene.rule)))}</tspan>
          <tspan fill={AMBER} fillOpacity={0}>{RULE.slice(Math.round(RULE.length * s.get(scene.rule)))}</tspan>
        </text>
      )}
    </g>
  );
}
export const vizScene = () => scene;
