// The Shared Map, chapter 3: the rabbit sentence and the wrong answers around it. A tray holds the three training
// choices the authors tested; leaving each one out costs 3.4, 0.8 and 0.5 points. Same-kind near-misses crowd in,
// unrelated ones fly off, Stage 2 trims the data, and the fixed 9B teacher's table of scores is copied by the students.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CHOICES,
  Cloud,
  Example,
  GOLD,
  GREY,
  Globe,
  GlobeDefs,
  GlobeDot,
  Label,
  MUTE,
  PhotoCard,
  RIGHT,
  RecipeCard,
  TEAL,
  TROUBLE,
  TXT,
  bump,
  clamp,
  lerp,
  lerpP,
  mix,
  offset,
  onGlobe,
  ringPath,
  stag,
  view,
} from './cast';
import type { P, Pic, View } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'shared-map-3';
const RATE = 0.25;

const CEN: P = [-12, 10]; // the rabbit sentence
const RING: P[] = Array.from({ length: 12 }, (_, i) => {
  const b = (i / 12) * 2 * Math.PI + 0.25;
  return offset(CEN, 30 * Math.cos(b), 30 * Math.sin(b));
});
// the three ring cards that get faces, and where they sit around the sentence (stage offsets)
const FACE_I = [5, 2, 0];
const FACE_AT: P[] = [
  [-205, -50],
  [0, -165],
  [205, -50],
];
const NEAR: Pic[] = ['hare', 'lawn', 'cartoon'];
const NEAR_NAME = ['hare', 'lawn', 'cartoon rabbit'];
const EASY: Pic[] = ['chart', 'receipt', 'streets'];
const EASY_NAME = ['bar chart', 'receipt', 'street map'];
const FLING = 0.26;

// the tray of training choices: beside the centred map first, then beside the bars
const TRAY_A = { x: 1105, y: [282, 348, 414] };
const TRAY_B = { x: 662, y: [215, 315, 415] };
// the cost of leaving each one out: positive bars from zero, to scale
const COST = [
  { v: 3.4, label: '3.4', size: 72 },
  { v: 0.8, label: '0.8', size: 48 },
  { v: 0.5, label: '0.5', size: 48 },
];
const AXIS_X = 808;
const BAR_PX = 90; // per point
const BAR_H = 46;

// Stage 2: mismatched pairs that fall off, and harder wrong answers that slide in close
const MISMATCH: P[][] = [
  [offset(CEN, -40, 22), offset(CEN, -30, 30)],
  [offset(CEN, 34, -30), offset(CEN, 44, -22)],
  [offset(CEN, 30, 34), offset(CEN, 20, 40)],
];
const HARD: { from: P; to: P }[] = Array.from({ length: 6 }, (_, i) => {
  const b = (i / 6) * 2 * Math.PI + 0.6;
  return { from: offset(CEN, 34 * Math.cos(b), 34 * Math.sin(b)), to: offset(CEN, 9 * Math.cos(b), 9 * Math.sin(b)) };
});

// the teacher (behind, bigger, fixed) and the students (in front)
const VS = { x: 420, y: 405, r: 160 };
const VT = { x: 860, y: 330, r: 240 };
// the teacher's table of scores: rows are sentences, columns are photos (an example: the true photo, a hare, a lawn,
// a cartoon rabbit). Bright = close.
const GRID_COLS: Pic[] = ['rabbit', 'hare', 'lawn', 'cartoon'];
const GRID = [
  [0.95, 0.7, 0.12, 0.42],
  [0.3, 0.9, 0.2, 0.15],
  [0.1, 0.25, 0.92, 0.2],
  [0.4, 0.18, 0.1, 0.88],
];
const CELL = 46;
const GRID_X = VT.x - 2 * CELL + 14; // left edge of the cells
const GRID_Y = VT.y - 2 * CELL + 30; // top edge
// the students' ring of wrong answers, and how close the teacher says each one is
const SRING: { at: P; near: number }[] = Array.from({ length: 9 }, (_, i) => {
  const b = (i / 9) * 2 * Math.PI + 0.9;
  return { at: [Math.cos(b), Math.sin(b)] as P, near: [0.7, 0.2, 0.45, 0.1, 0.6, 0.3, 0.15, 0.5, 0.25][i] };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const spin = tl.channel('spin', 0);
  const tspin = tl.channel('tspin', 0);
  const g = tl.channel('g', { x: 450, y: 330, r: 245 });
  const names = tl.channel('names', 0);
  const ringIn = tl.channel('ringIn', 0);
  const tray = tl.channel('tray', 0);
  const trayMove = tl.channel('trayMove', 0);
  const outLbl = tl.channel('outLbl', 0);
  const demo = tl.channel('demo', 0);
  const dial = tl.channel('dial', 0);
  const dialDrop = tl.channel('dialDrop', 0);
  const smallLbl = tl.channel('smallLbl', 0);
  const first = tl.channel('first', 0);
  const cards = tl.channel('cards', 0);
  const bound = tl.channel('bound', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const same = tl.channel('same', 0);
  const faces = [0, 1, 2].map((i) => tl.channel(`face${i}`, 0));
  const crowd = tl.channel('crowd', 0);
  const shove = tl.channel('shove', 0);
  const flip = tl.channel('flip', 0);
  const mixLbl = tl.channel('mixLbl', 0);
  const easyLbl = tl.channel('easyLbl', 0);
  const fling = tl.channel('fling', 0);
  const ringOut = tl.channel('ringOut', 0);
  const pulled = [0, 1, 2].map((i) => tl.channel(`pulled${i}`, 0));
  const bars = [0, 1, 2].map((i) => tl.channel(`bar${i}`, 0));
  const barsIn = tl.channel('barsIn', 0);
  const avg = tl.channel('avg', 0);
  const ghosts = tl.channel('ghosts', 0);
  const most = tl.channel('most', 0);
  const note = tl.channel('note', 0);
  const glow1 = tl.channel('glow1', 0);
  const glow2 = tl.channel('glow2', 0);
  const noteOff = tl.channel('noteOff', 0);
  const dupe = tl.channel('dupe', 0);
  const dupeShove = tl.channel('dupeShove', 0);
  const dupeSafe = tl.channel('dupeSafe', 0);
  const dupeOut = tl.channel('dupeOut', 0);
  const st2 = tl.channel('st2', 0);
  const cloud = tl.channel('cloud', 0);
  const keep = tl.channel('keep', 1);
  const mis = tl.channel('mis', 0);
  const fall = tl.channel('fall', 0);
  const hard = tl.channel('hard', 0);
  const hardNote = tl.channel('hardNote', 0);
  const st2Out = tl.channel('st2Out', 0);
  const barsOut = tl.channel('barsOut', 0);
  const stage = tl.channel('stage', 0);
  const allLbl = tl.channel('allLbl', 0);
  const rightLbl = tl.channel('rightLbl', 0);
  const hare = tl.channel('hare', 0);
  const lawn = tl.channel('lawn', 0);
  const equal = tl.channel('equal', 0);
  const teacher = tl.channel('teacher', 0);
  const apart = tl.channel('apart', 0);
  const nearNote = tl.channel('nearNote', 0);
  const key = tl.channel('key', 0);
  const fixed = tl.channel('fixed', 0);
  const grid = tl.channel('grid', 0);
  const studLbl = tl.channel('studLbl', 0);
  const threads = tl.channel('threads', 0);
  const copy = tl.channel('copy', 0);
  const word = tl.channel('word', 0);

  tl.tween(spin, RATE * D, { at: 0, dur: D, ease: ease.linear });
  // the teacher turns until it is held fixed
  const fixAt = voice.on(9, 'held fixed');
  tl.tween(tspin, RATE * fixAt, { at: 0, dur: fixAt, ease: ease.linear });

  // 0 · leave one piece of the training out, in a small model
  tl.tween(g, { x: 640, y: 345, r: 245 }, { at: 0, dur: 1.3, ease: ease.move });
  tl.tween(names, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ringIn, 1, { at: 0, dur: 1.2, ease: ease.linear });
  tl.tween(tray, 1, { at: 0.3, dur: 1.0, ease: ease.linear });
  tl.tween(dial, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(outLbl, 1, { at: voice.on(0, 'left out'), dur: 0.5, ease: ease.enter });
  tl.tween(demo, 1, { at: voice.on(0, 'left out'), dur: 0.9, ease: ease.move });
  tl.tween(dialDrop, 1, { at: voice.on(0, 'one piece'), dur: 0.9, ease: ease.move });
  tl.tween(smallLbl, 1, { at: voice.on(0, 'small model'), dur: 0.5, ease: ease.enter });

  // 1 · one task per batch: the first card comes back and glows; every wrong answer is a photo too
  tl.tween(outLbl, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(dial, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(smallLbl, 0, { at: voice.at(1) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(demo, 0, { at: voice.at(1), dur: 0.8, ease: ease.move });
  tl.tween(first, 1, { at: voice.on(1, 'one task per batch'), dur: 0.5, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.on(1, 'one task per batch'), dur: 1.0, ease: ease.move });
  tl.tween(oneLbl, 1, { at: voice.on(1, 'one task per batch'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 0, { at: voice.on(1, 'one task per batch'), dur: 0.5, ease: ease.enter });
  tl.tween(bound, 1, { at: voice.on(1, 'single collection'), dur: 1.2, ease: ease.draw });
  tl.tween(same, 1, { at: voice.on(1, 'same kind'), dur: 1.2, ease: ease.linear });

  // 2 · a hare, a lawn, a cartoon rabbit
  tl.tween(oneLbl, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  ['hare', 'lawn', 'cartoon rabbit'].forEach((w, i) =>
    tl.tween(faces[i], 1, { at: voice.on(2, w) - 0.05, dur: 0.6, ease: ease.move }),
  );
  tl.tween(crowd, 1, { at: voice.on(2, 'all photos'), dur: 1.0, ease: ease.move });
  tl.tween(shove, 1, { at: voice.on(2, 'teach more') - 0.1, dur: 0.9, ease: ease.linear });

  // 3 · a mixed batch: easy no's, swapped in on "a bar chart"
  tl.tween(bound, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(mixLbl, 1, { at: voice.on(3, 'Mix tasks'), dur: 0.5, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(3, 'bar chart') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(fling, 1, { at: voice.on(3, 'easy no'), dur: 1.1, ease: ease.move });
  tl.tween(easyLbl, 1, { at: voice.on(3, 'easy no'), dur: 0.5, ease: ease.enter });

  // 4 · mixing tasks: 3.4 points lost, averaged over 78 datasets
  tl.tween(mixLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(easyLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(first, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(ringOut, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(g, { x: 300, y: 345, r: 205 }, { at: voice.at(4), dur: 1.3, ease: ease.move });
  tl.tween(trayMove, 1, { at: voice.at(4), dur: 1.3, ease: ease.move });
  tl.tween(barsIn, 1, { at: voice.on(4, 'mixed'), dur: 0.6, ease: ease.enter });
  tl.tween(pulled[0], 1, { at: voice.on(4, 'mixed'), dur: 0.8, ease: ease.move });
  tl.tween(avg, 1, { at: voice.on(4, '78 datasets'), dur: 0.5, ease: ease.enter });
  tl.tween(bars[0], 1, { at: voice.on(4, '3.4'), dur: 0.8, ease: ease.move });
  tl.tween(ghosts, 1, { at: voice.on(4, 'biggest drop'), dur: 0.6, ease: ease.enter });
  tl.tween(most, 1, { at: voice.on(4, 'biggest drop'), dur: 1.3, ease: ease.linear });

  // 5 · dropping the task instruction: 0.8; the note flies off
  tl.tween(pulled[1], 1, { at: voice.on(5, 'Dropping'), dur: 0.8, ease: ease.move });
  tl.tween(bars[1], 1, { at: voice.on(5, 'Dropping'), dur: 0.8, ease: ease.move });
  tl.tween(glow1, 1, { at: voice.on(5, 'task instruction'), dur: 0.5, ease: ease.enter });
  tl.tween(note, 1, { at: voice.on(5, 'a note'), dur: 0.5, ease: ease.enter });
  tl.tween(noteOff, 1, { at: voice.on(5, 'cost') + 0.1, dur: 0.9, ease: ease.move });

  // 6 · dropping the duplicate filter: 0.5; near-copies are left out
  tl.tween(pulled[2], 1, { at: voice.on(6, 'Dropping'), dur: 0.8, ease: ease.move });
  tl.tween(glow1, 0, { at: voice.on(6, 'duplicate filter'), dur: 0.5, ease: ease.enter });
  tl.tween(glow2, 1, { at: voice.on(6, 'duplicate filter'), dur: 0.5, ease: ease.enter });
  tl.tween(glow2, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bars[2], 1, { at: voice.on(6, 'half a point'), dur: 0.7, ease: ease.move });
  tl.tween(dupe, 1, { at: voice.on(6, 'two rabbit photos'), dur: 0.8, ease: ease.move });
  tl.tween(dupeShove, 1, { at: voice.on(6, 'wrong answer'), dur: 0.8, ease: ease.move });
  tl.tween(dupeSafe, 1, { at: voice.on(6, 'left out'), dur: 0.6, ease: ease.move });

  // 7 · Stage 2: a tenth the size, filtered, harder wrong answers
  tl.tween(dupeOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(st2, 1, { at: voice.on(7, 'second stage'), dur: 0.5, ease: ease.enter });
  tl.tween(cloud, 1, { at: voice.on(7, 'second stage'), dur: 1.2, ease: ease.linear });
  tl.tween(keep, 0.1, { at: voice.on(7, 'a tenth'), dur: 1.0, ease: ease.move });
  tl.tween(mis, 1, { at: voice.on(7, 'mismatched'), dur: 0.5, ease: ease.enter });
  tl.tween(fall, 1, { at: voice.on(7, 'filtered out'), dur: 1.0, ease: ease.move });
  tl.tween(hard, 1, { at: voice.on(7, 'harder wrong answers'), dur: 1.0, ease: ease.move });
  tl.tween(hardNote, 1, { at: voice.on(7, 'harder wrong answers') + 0.2, dur: 0.5, ease: ease.enter });

  // 8 · all or nothing, versus how close
  tl.tween(barsOut, 1, { at: voice.end(7) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(st2Out, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(g, VS, { at: voice.at(8), dur: 1.3, ease: ease.move });
  tl.tween(stage, 1, { at: voice.at(8), dur: 1.3, ease: ease.move });
  tl.tween(allLbl, 1, { at: voice.on(8, 'all or nothing'), dur: 0.5, ease: ease.enter });
  tl.tween(rightLbl, 1, { at: voice.on(8, 'true photo'), dur: 0.5, ease: ease.enter });
  tl.tween(hare, 1, { at: voice.on(8, 'hare'), dur: 0.6, ease: ease.move });
  tl.tween(lawn, 1, { at: voice.on(8, 'lawn'), dur: 0.6, ease: ease.move });
  tl.tween(equal, 1, { at: voice.on(8, 'is wrong'), dur: 0.6, ease: ease.enter });
  tl.tween(teacher, 1, { at: voice.on(8, 'bigger model'), dur: 0.8, ease: ease.enter });
  tl.tween(apart, 1, { at: voice.on(8, 'scores how close each one is'), dur: 0.9, ease: ease.move });
  tl.tween(nearNote, 1, { at: voice.on(8, 'scores how close each one is') + 0.3, dur: 0.5, ease: ease.enter });

  // 9 · the biggest model, held fixed, scores every sentence against every photo; the students match its scores
  tl.tween(allLbl, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(rightLbl, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(equal, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(fixed, 1, { at: fixAt, dur: 0.5, ease: ease.enter });
  tl.tween(grid, 1, { at: voice.on(9, 'every sentence'), dur: 1.6, ease: ease.linear });
  tl.tween(studLbl, 1, { at: voice.on(9, 'two smaller'), dur: 0.5, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(9, 'learn'), dur: 0.8, ease: ease.draw });
  tl.tween(nearNote, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(copy, 1, { at: voice.on(9, 'match its scores'), dur: 1.0, ease: ease.move });
  tl.tween(key, 1, { at: voice.on(9, 'match its scores'), dur: 0.6, ease: ease.enter });
  tl.tween(word, 1, { at: voice.on(9, 'distillation'), dur: 0.5, ease: ease.enter });

  return {
    tl, spin, tspin, g, names, ringIn, tray, trayMove, outLbl, demo, dial, dialDrop, smallLbl, first, cards, bound,
    oneLbl, same, faces, crowd, shove, flip, mixLbl, easyLbl, fling, ringOut, pulled, bars, barsIn, avg, ghosts, most, note,
    glow1, glow2, noteOff, dupe, dupeShove, dupeSafe, dupeOut, st2, cloud, keep, mis, fall, hard, hardNote, st2Out, barsOut, stage, allLbl,
    rightLbl, hare, lawn, equal, teacher, apart, nearNote, key, fixed, grid, studLbl, threads, copy, word,
  };
}
const scene = buildScene();

/** the rabbit sentence and its photo, at a stage point */
function Pair({ id, x, y, k = 1, o = 1, glow = 1 }: { id: string; x: number; y: number; k?: number; o?: number; glow?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={11 * k * 3.2} fill={GOLD} opacity={0.1 * glow} />
      <circle cx={x} cy={y} r={11 * k * 1.9} fill={GOLD} opacity={0.22 * glow} />
      <circle cx={x} cy={y} r={11 * k} fill={GOLD} />
      <circle cx={x - 3.3 * k} cy={y - 3.5 * k} r={4 * k} fill="#fff" opacity={0.45} />
      <PhotoCard id={`${id}-true`} x={x + 40 * k} y={y} s={0.4 * k} />
    </g>
  );
}

/** a score dial: a needle on a half-circle, no numbers */
function Dial({ x, y, o, drop }: { x: number; y: number; o: number; drop: number }) {
  if (o <= 0.002) return null;
  const r = 62;
  const a = Math.PI * (1 - lerp(0.78, 0.6, drop)); // needle angle, from the left end
  const arc = `M${x - r},${y} A${r},${r} 0 0 1 ${x + r},${y}`;
  return (
    <g opacity={o}>
      <path d={arc} fill="none" stroke="#2c3e44" strokeWidth={14} strokeLinecap="round" />
      <path d={arc} fill="none" stroke={TEAL} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={`${lerp(0.78, 0.6, drop)} 1`} opacity={0.85} />
      <line x1={x} y1={y} x2={x + Math.cos(a) * (r - 6)} y2={y - Math.sin(a) * (r - 6)} stroke={TXT} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={7} fill={TXT} />
      <Label x={x} y={y + 34} size={26} weight={600}>
        score
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const spin = s.get(S.spin);
  const g = s.get(S.g);
  const v: View = view(g.x, g.y, g.r, spin);
  const cr = onGlobe(v, CEN[0], CEN[1]);
  const kk = g.r / 245;

  // in lines 8–9 the sentence sits a little below the centre of the students' sphere
  const stage = s.get(S.stage);
  const c = { x: lerp(cr.x, v.cx - 20, stage), y: lerp(cr.y, v.cy + 22, stage), a: Math.max(cr.a, stage) };

  const ringIn = s.get(S.ringIn);
  const cards = s.get(S.cards);
  const crowd = s.get(S.crowd);
  const shove = s.get(S.shove);
  const flip = s.get(S.flip);
  const fling = s.get(S.fling);
  const ringOut = s.get(S.ringOut);
  const same = s.get(S.same);
  const barsIn = s.get(S.barsIn) * (1 - s.get(S.barsOut));
  const dupe = s.get(S.dupe);
  const dupeShove = s.get(S.dupeShove);
  const dupeSafe = s.get(S.dupeSafe);
  const dupeOut = s.get(S.dupeOut);
  const st2Out = s.get(S.st2Out);
  const pairGlow = 1 - fling * (1 - ringOut) * 0.7;

  // the tray
  const tm = s.get(S.trayMove);
  const trayX = lerp(TRAY_A.x, TRAY_B.x, tm);
  const trayY = (i: number) => lerp(TRAY_A.y[i], TRAY_B.y[i], tm);
  const trayO = s.get(S.tray) * (1 - s.get(S.barsOut));

  // the teacher and the students
  const teacher = s.get(S.teacher);
  const vt: View = view(VT.x, VT.y, VT.r, s.get(S.tspin));
  const ct = { x: VT.x - 30, y: VT.y + 30 };
  const apart = s.get(S.apart);
  const grid = s.get(S.grid);
  const copy = s.get(S.copy);
  const threads = s.get(S.threads);
  // hare and lawn on the students' sphere: pushed equally, then placed by the teacher's scores
  const sHare: P = lerpP([-92, -70], [-50, -40], copy);
  const sLawn: P = lerpP([92, -70], [112, -104], copy);
  // on the teacher: the hare sits near, the lawn far off
  const tHare: P = lerpP([-100, -80], [-62, -52], apart);
  const tLawn: P = lerpP([100, -80], [150, -120], apart);
  const onT = 1 - clamp(grid * 2.5); // the teacher's own picture gives way to its table

  return (
    <g>
      <GlobeDefs id={ID} />
      {/* the teacher, behind */}
      {teacher > 0.001 && <Globe id={ID} v={vt} ghost o={teacher} />}
      <Globe id={ID} v={v} />
      <Cloud v={v} fill={s.get(S.cloud)} keep={s.get(S.keep)} o={1 - st2Out} />

      {/* the ring of wrong answers */}
      {ringOut < 1 &&
        RING.map((r, i) => {
          const sp = onGlobe(v, r[0], r[1]);
          const appear = stag(ringIn, i, RING.length, 0.4);
          const face = FACE_I.indexOf(i);
          const fu = face >= 0 ? s.get(S.faces[face]) : 0;
          const out = 1 + fling * 0.45;
          let x = c.x + (sp.x - c.x) * out;
          let y = c.y + (sp.y - c.y) * out;
          let sc = lerp(0.001, 0.4, cards) * kk;
          if (face >= 0 && fu > 0) {
            const tgt = FACE_AT[face];
            const far = 1.25 - 0.25 * crowd;
            const kick = bump(clamp(shove * 1.6 - face * 0.25)) * 0.12;
            const fx = c.x + tgt[0] * (far + kick) * (1 + fling * FLING);
            const fy = c.y + tgt[1] * (far + kick) * (1 + fling * FLING);
            x = lerp(x, fx, fu);
            y = lerp(y, fy, fu);
            sc = lerp(sc, 0.72 * (1 - fling * 0.45), fu);
          }
          const o = appear * sp.a * (1 - ringOut) * (1 - fling * 0.55) * (face >= 0 ? 1 : 1 - clamp(flip * 2));
          const pulse = bump(clamp(same * 1.5 - (i % 4) * 0.12));
          const flipK = Math.abs(Math.cos(flip * Math.PI));
          const pic: Pic = face >= 0 ? (flip < 0.5 ? (fu > 0.5 ? NEAR[face] : 'rabbit') : EASY[face]) : flip < 0.5 ? 'rabbit' : EASY[i % 3];
          return (
            <g key={i}>
              {cards < 1 && <GlobeDot v={v} at={r} r={9} color={GREY} o={o * (1 - cards)} glow={0.6} />}
              {cards > 0 && (
                <PhotoCard id={`${ID}-r${i}`} x={x} y={y} s={sc * (1 + pulse * 0.15)} pic={pic} grey={face >= 0 ? 1 - fu * 0.75 : 1} o={o} flip={flipK} />
              )}
              {face >= 0 && fu > 0.01 && (
                <Label x={x} y={y - sc * 62 - 22} size={28} color="#dfe6e8" o={fu * o * (1 - Math.min(1, flip * 2.2))}>
                  {NEAR_NAME[face]}
                </Label>
              )}
              {face >= 0 && flip > 0.5 && (
                <Label x={x} y={y - sc * 62 - 22} size={28} color="#dfe6e8" o={o * clamp(flip * 2 - 1) * (1 - ringOut)}>
                  {EASY_NAME[face]}
                </Label>
              )}
            </g>
          );
        })}
      {/* shoves outward on "teach more" */}
      {shove > 0 && shove < 1 &&
        FACE_AT.map((f, i) => {
          const u = bump(clamp(shove * 1.6 - i * 0.25));
          const n = Math.hypot(f[0], f[1]);
          const ux = f[0] / n;
          const uy = f[1] / n;
          return (
            <line key={i} x1={c.x + ux * 34} y1={c.y + uy * 34} x2={c.x + ux * (34 + 60 * u)} y2={c.y + uy * (34 + 60 * u)} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.8 * u} />
          );
        })}
      <path d={ringPath(v, CEN, 42)} fill="none" stroke={TXT} strokeWidth={2.5} pathLength={1} strokeDasharray={`${s.get(S.bound)} 1`} opacity={0.6} />

      {/* the rabbit sentence and its photo */}
      <Pair id={`${ID}-s`} x={c.x} y={c.y} k={kk * 1.2} o={c.a} glow={pairGlow} />
      <Label x={c.x - 6} y={c.y + 46 * kk} anchor="end" size={26} color={GOLD} o={s.get(S.names)}>
        rabbit sentence
      </Label>
      <Label x={c.x + 66 * kk} y={c.y + 46 * kk} anchor="start" size={26} color={TEAL} o={s.get(S.names)}>
        its photo
      </Label>
      {/* labels over the picture */}
      <Label x={v.cx} y={v.cy - v.r - 34} size={30} weight={700} o={s.get(S.smallLbl)}>
        small model: 2B
      </Label>
      <Label x={c.x} y={c.y - v.r - 34 + (c.y - v.cy)} size={32} weight={700} o={s.get(S.oneLbl)}>
        one batch = one task
      </Label>
      <Example x={c.x - 215} y={c.y + 36} o={s.get(S.faces[2]) * (1 - flip)} />
      <Label x={c.x} y={c.y + 150} size={32} weight={700} o={s.get(S.mixLbl)}>
        mixed batch: may teach less
      </Label>
      <Example x={c.x} y={c.y + 192} o={clamp(flip * 2 - 1) * (1 - ringOut)} />
      <Label x={c.x} y={c.y - 142} size={24} weight={700} color="#dfe6e8" o={s.get(S.easyLbl)}>
        easy no = obviously wrong
      </Label>
      <Dial x={200} y={360} o={s.get(S.dial)} drop={s.get(S.dialDrop)} />

      {/* the tray of training choices; each is pulled out in turn */}
      {trayO > 0.001 && (
        <g opacity={trayO}>
          <Label x={trayX} y={trayY(0) - 62} size={26} weight={600} o={s.get(S.outLbl)}>
            leave one piece out
          </Label>
          {CHOICES.map((txt, i) => {
            const out = i === 0 ? Math.max(s.get(S.demo), s.get(S.pulled[0])) : s.get(S.pulled[i]);
            const glow = s.get([S.first, S.glow1, S.glow2][i]);
            return (
              <RecipeCard key={i} x={trayX} y={trayY(i)} text={txt} o={stag(s.get(S.tray), i, 3, 0.5)} glow={glow} out={out} dx={-26} />
            );
          })}
        </g>
      )}

      {/* the cost of leaving each one out: one axis, positive bars, to scale */}
      {barsIn > 0.001 && (
        <g opacity={barsIn}>
          <Label x={AXIS_X + 160} y={TRAY_B.y[0] - 62} size={26} weight={600} color="#c7d3d6">
            points lost
          </Label>
          <line x1={AXIS_X} x2={AXIS_X} y1={TRAY_B.y[0] - 38} y2={TRAY_B.y[2] + 44} stroke="#dfe6e8" strokeWidth={2} opacity={0.7} />
          {[0, 1, 2, 3].map((t) => (
            <g key={t}>
              <line x1={AXIS_X + t * BAR_PX} x2={AXIS_X + t * BAR_PX} y1={TRAY_B.y[2] + 44} y2={TRAY_B.y[2] + 52} stroke="#dfe6e8" strokeWidth={2} opacity={0.7} />
              <Label x={AXIS_X + t * BAR_PX} y={TRAY_B.y[2] + 70} size={22} weight={500} color={MUTE}>
                {t}
              </Label>
            </g>
          ))}
          <line x1={AXIS_X} x2={AXIS_X + 3.6 * BAR_PX} y1={TRAY_B.y[2] + 44} y2={TRAY_B.y[2] + 44} stroke="#dfe6e8" strokeWidth={2} opacity={0.5} />
          {COST.map((b, i) => {
            const u = s.get(S.bars[i]);
            const y = TRAY_B.y[i];
            const w = b.v * BAR_PX * u;
            const hi = i === 0 ? bump(s.get(S.most)) : 0;
            const ghost = i > 0 ? s.get(S.ghosts) * (1 - clamp(u * 3)) : 0;
            return (
              <g key={i}>
                {ghost > 0.01 && (
                  <rect x={AXIS_X} y={y - BAR_H / 2} width={b.v * BAR_PX} height={BAR_H} rx={4} fill={TROUBLE} fillOpacity={0.12} stroke={TROUBLE} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="5 5" opacity={ghost} />
                )}
                {u > 0.001 && <rect x={AXIS_X} y={y - BAR_H / 2} width={w} height={BAR_H} rx={4} fill={TROUBLE} opacity={i === 0 ? 0.95 : 0.75} />}
                {hi > 0 && <rect x={AXIS_X - 4} y={y - BAR_H / 2 - 5} width={w + 9} height={BAR_H + 10} rx={6} fill="none" stroke="#ffd9cf" strokeWidth={3} opacity={hi} />}
                <Label x={AXIS_X + Math.max(w, ghost * b.v * BAR_PX) + 16} y={y + 2} anchor="start" size={b.size} weight={800} color={i === 0 ? '#ffd2c6' : TXT} o={clamp(u * 2 - 0.6)}>
                  {b.label}
                </Label>
              </g>
            );
          })}
          <Label x={AXIS_X + 8} y={TRAY_B.y[0] + 44} anchor="start" size={21} weight={500} color={MUTE} o={s.get(S.avg)}>
            average of 78 datasets (score points)
          </Label>
        </g>
      )}

      {/* the task note that flies off */}
      {s.get(S.note) > 0.001 && s.get(S.noteOff) < 1 && (() => {
        const off = s.get(S.noteOff);
        const x = c.x - 10 + off * 160;
        const y = c.y - 64 - off * 120;
        return (
          <g opacity={s.get(S.note) * (1 - off)} transform={`rotate(${-6 + off * 30} ${x} ${y})`}>
            <rect x={x - 80} y={y - 22} width={160} height={44} rx={8} fill="#f4ecd2" />
            <path d={`M${x - 8},${y + 22} L${x},${y + 38} L${x + 8},${y + 22} Z`} fill="#f4ecd2" />
            <text x={x} y={y + 1} fontSize={24} fontWeight={700} fill="#4a3c12" textAnchor="middle" dominantBaseline="middle" fontFamily="sans-serif">
              instruction
            </text>
          </g>
        );
      })()}

      {/* the near-copy: a second rabbit photo */}
      {dupe > 0.001 && dupeOut < 1 && (() => {
        const base: P = [c.x + 40 * kk, c.y + 58 * kk];
        const pushed: P = [c.x + 40 * kk, c.y + 150 * kk];
        const p = lerpP(lerpP([c.x + 40 * kk, c.y - 140], base, dupe), pushed, dupeShove * (1 - dupeSafe));
        const sp = dupeShove * (1 - dupeSafe);
        return (
          <g opacity={1 - dupeOut}>
            {sp > 0.02 && (
              <line x1={c.x + 40 * kk} y1={c.y + 24 * kk} x2={p[0]} y2={p[1] - 26} stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" opacity={0.95 * sp} />
            )}
            <PhotoCard id={`${ID}-dupe`} x={p[0]} y={p[1]} s={0.4 * kk} o={dupe} />
            {dupeSafe > 0.01 && <circle cx={p[0]} cy={p[1] - 29 * kk} r={lerp(90, 60, dupeSafe) * kk} fill="none" stroke={TXT} strokeWidth={2.5} strokeDasharray="6 6" opacity={dupeSafe} />}
            <Label x={p[0] + 34} y={p[1]} anchor="start" size={26} color={TEAL} o={dupe * (1 - clamp(dupeSafe * 3))}>
              near-copy
            </Label>
            <Label x={p[0] + 62} y={p[1] - 20} anchor="start" size={28} weight={700} o={clamp(dupeSafe * 2 - 1)}>
              left out
            </Label>
          </g>
        );
      })()}

      {/* Stage 2 */}
      <Label x={v.cx} y={v.cy - v.r - 40} size={32} weight={700} o={s.get(S.st2) * (1 - st2Out)}>
        Stage 2: a tenth the size
      </Label>
      {s.get(S.mis) > 0.001 &&
        MISMATCH.map((m, i) => {
          const a = onGlobe(v, m[0][0], m[0][1]);
          const b = onGlobe(v, m[1][0], m[1][1]);
          const f = s.get(S.fall);
          const dy = f * f * 260;
          const o = s.get(S.mis) * (1 - f) * Math.min(a.a, b.a);
          const mx = (a.x + b.x) / 2 + 8;
          const my = (a.y + b.y) / 2 - 10;
          return (
            <g key={i} opacity={o} transform={`translate(0,${dy})`}>
              <path d={`M${a.x},${a.y} L${mx},${my} L${mx - 6},${my + 12} L${b.x},${b.y}`} fill="none" stroke={TROUBLE} strokeWidth={3} />
              <circle cx={a.x} cy={a.y} r={7} fill={GOLD} />
              <circle cx={b.x} cy={b.y} r={7} fill={TEAL} />
            </g>
          );
        })}
      {s.get(S.mis) > 0.001 && (() => {
        const p = onGlobe(v, MISMATCH[1][1][0], MISMATCH[1][1][1]);
        return (
          <Label x={p.x + 18} y={p.y + 30} anchor="start" size={24} color="#ffc9bd" o={s.get(S.mis) * (1 - s.get(S.fall))}>
            mismatched
          </Label>
        );
      })()}
      {s.get(S.hard) > 0.001 &&
        HARD.map((h, i) => {
          const u = s.get(S.hard);
          const at: P = [lerp(h.from[0], h.to[0], u), lerp(h.from[1], h.to[1], u)];
          return <GlobeDot key={i} v={v} at={at} r={7} color={GREY} o={clamp(u * 3) * (1 - st2Out)} glow={0.6} />;
        })}
      {s.get(S.hard) > 0.001 && (
        <Label x={c.x} y={c.y + 96 * kk} size={26} color="#dfe6e8" o={clamp(s.get(S.hard) * 2 - 1) * (1 - st2Out)}>
          harder wrong answers
        </Label>
      )}
      <Label x={c.x} y={c.y + 96 * kk + 32} size={22} weight={500} color={MUTE} o={s.get(S.hardNote) * (1 - st2Out)}>
        hard negatives: not tested alone
      </Label>

      {/* 8–9 · the students' sphere: the true photo is right, every other photo is wrong */}
      {stage > 0.001 && (
        <g>
          {/* the students' ring of wrong answers, shaded by the teacher's scores once they are copied */}
          {SRING.map((r, i) => {
            const rr = lerp(118, lerp(118, 70, r.near) + 30, copy);
            const x = c.x + r.at[0] * rr;
            const y = c.y + r.at[1] * rr * 0.8;
            const near = lerp(0.35, r.near, copy);
            return <circle key={i} cx={x} cy={y} r={7} fill={mix(GREY, '#f6d9a0', near * copy)} opacity={stage * (0.25 + 0.75 * near)} />;
          })}
          <Label x={c.x + 66} y={c.y + 30} anchor="start" size={24} weight={700} color={RIGHT} o={s.get(S.rightLbl)}>
            right
          </Label>
          {[0, 1].map((i) => {
            const p = i === 0 ? sHare : sLawn;
            const u = s.get(i === 0 ? S.hare : S.lawn);
            if (u <= 0.002) return null;
            const grey = i === 0 ? lerp(1, 0.2, copy) : 1;
            return (
              <g key={i} opacity={u}>
                {i === 0 && copy > 0.01 && <circle cx={c.x + p[0]} cy={c.y + p[1]} r={44} fill="#f6d9a0" opacity={0.16 * copy} />}
                <PhotoCard id={`${ID}-s${i}`} x={c.x + p[0]} y={c.y + p[1]} s={0.42} pic={i === 0 ? 'hare' : 'lawn'} grey={grey} o={i === 1 ? lerp(1, 0.6, copy) : 1} />
                <Label x={c.x + p[0]} y={c.y + p[1] - 46} size={24} color="#dfe6e8" o={1 - copy}>
                  {i === 0 ? 'hare' : 'lawn'}
                </Label>
              </g>
            );
          })}
          {/* equal pushes */}
          {[sHare, sLawn].map((p, i) => {
            const n = Math.hypot(p[0], p[1]);
            const ux = p[0] / n;
            const uy = p[1] / n;
            const e = s.get(S.equal);
            return <line key={i} x1={c.x + ux * 22} y1={c.y + uy * 22} x2={c.x + ux * (22 + 50 * e)} y2={c.y + uy * (22 + 50 * e)} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.85 * e} />;
          })}
          <Label x={c.x} y={c.y - 128} size={26} weight={700} color="#dfe6e8" o={s.get(S.equal)}>
            wrong
          </Label>
          <Label x={v.cx} y={v.cy - v.r - 36} size={32} weight={700} o={s.get(S.allLbl)}>
            all or nothing
          </Label>
          <Label x={v.cx} y={v.cy - v.r - 36} size={30} weight={700} color={TEAL} o={s.get(S.studLbl)}>
            students: 2B, 4B
          </Label>
        </g>
      )}

      {/* the teacher's picture, then its table of scores */}
      {teacher > 0.001 && (
        <g opacity={teacher}>
          <Label x={VT.x - 92} y={VT.y - VT.r - 34} anchor="start" size={32} weight={700}>
            teacher: 9B
            {s.get(S.fixed) > 0.002 && <tspan opacity={s.get(S.fixed)}>, held fixed</tspan>}
          </Label>
          <Label x={ct.x} y={ct.y + 84} size={24} weight={600} color="#e8d9b8" o={s.get(S.nearNote) * onT}>
            keeps hare nearer than lawn
          </Label>
          {s.get(S.key) > 0.002 && (
            <g opacity={s.get(S.key)}>
              <rect x={GRID_X + 4 * CELL + 22} y={GRID_Y + CELL - 13} width={26} height={26} rx={5} fill="#f6d9a0" />
              <Label x={GRID_X + 4 * CELL + 58} y={GRID_Y + CELL} anchor="start" size={22} weight={600} color="#e8d9b8">
                warm = closer
              </Label>
              <rect x={GRID_X + 4 * CELL + 22} y={GRID_Y + 2 * CELL - 13} width={26} height={26} rx={5} fill="#2c3b40" stroke="#6b7b80" strokeWidth={1.5} />
              <Label x={GRID_X + 4 * CELL + 58} y={GRID_Y + 2 * CELL} anchor="start" size={22} weight={600} color={MUTE}>
                cool = farther
              </Label>
            </g>
          )}
          {onT > 0.001 && (
            <g opacity={onT}>
              <Pair id={`${ID}-t`} x={ct.x} y={ct.y} k={0.95} o={0.9} />
              <g opacity={apart}>
                <PhotoCard id={`${ID}-th`} x={ct.x + tHare[0]} y={ct.y + tHare[1]} s={0.42} pic="hare" grey={0.15} />
                <PhotoCard id={`${ID}-tl`} x={ct.x + tLawn[0]} y={ct.y + tLawn[1]} s={0.42} pic="lawn" grey={0.85} o={0.8} />
                <Label x={ct.x + tHare[0] - 34} y={ct.y + tHare[1]} anchor="end" size={30} weight={800} color="#f6d9a0">
                  0.8
                </Label>
                <Label x={ct.x + tLawn[0] + 34} y={ct.y + tLawn[1]} anchor="start" size={30} weight={800} color="#b9c4c8">
                  0.2
                </Label>
              </g>
            </g>
          )}
          {grid > 0.001 && (
            <g>
              {GRID_COLS.map((pic, j) => (
                <PhotoCard key={j} id={`${ID}-gc${j}`} x={GRID_X + j * CELL + CELL / 2} y={GRID_Y - 28} s={0.3} pic={pic} grey={j === 0 ? 0 : 0.35} o={clamp(grid * 3 - j * 0.3)} />
              ))}
              {GRID.map((row, i) => (
                <g key={i}>
                  <circle cx={GRID_X - 24} cy={GRID_Y + i * CELL + CELL / 2} r={9} fill={GOLD} opacity={clamp(grid * 3 - i * 0.3)} />
                  {row.map((val, j) => {
                    const u = stag(grid, i * 4 + j, 16, 0.25);
                    return (
                      <rect key={j} x={GRID_X + j * CELL + 3} y={GRID_Y + i * CELL + 3} width={CELL - 6} height={CELL - 6} rx={5} fill={mix('#1d2a2e', '#f6d9a0', val)} stroke={i === 0 ? '#ffffff' : 'none'} strokeOpacity={0.5 * copy} strokeWidth={2} opacity={u} />
                    );
                  })}
                </g>
              ))}
              <Label x={GRID_X + 2 * CELL} y={GRID_Y + 4 * CELL + 30} size={24} weight={600} color="#e8d9b8" o={clamp(grid * 2 - 1)}>
                the teacher's scores
              </Label>
            </g>
          )}
          <Example x={VT.x + VT.r - 10} y={VT.y + VT.r - 22} anchor="end" o={Math.max(apart * onT, clamp(grid * 2 - 1))} />
        </g>
      )}
      {/* threads from the teacher's row for the rabbit sentence to the students' hare and lawn */}
      {threads > 0.01 &&
        [sHare, sLawn].map((b, i) => {
          const x1 = GRID_X + (i === 0 ? 1 : 2) * CELL + CELL / 2;
          const y1 = GRID_Y + 4;
          const x2 = c.x + b[0];
          const y2 = c.y + b[1] - 26;
          const mx = (x1 + x2) / 2;
          const my = Math.min(y1, y2) - 90 - i * 30;
          return (
            <path key={i} d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" stroke={i === 0 ? '#f6d9a0' : '#b4bfc3'} strokeWidth={i === 0 ? 3 : 2} pathLength={1} strokeDasharray={`${threads} 1`} opacity={i === 0 ? 0.9 : 0.7} />
          );
        })}
      <Label x={VS.x} y={VS.y - VS.r - 84} size={42} weight={800} color={TEAL} o={s.get(S.word)}>
        distillation
      </Label>
    </g>
  );
}

export const vizScene = () => scene;

