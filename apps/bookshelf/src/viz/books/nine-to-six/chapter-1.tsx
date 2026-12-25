// Nine to Six, chapter 1: one clock face from nine to six fills with work, is graded record by record, and fails on one miss.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  Clock,
  GOOD,
  Handbook,
  INK,
  LAMP,
  Lamp,
  MISS,
  MONO,
  Nib,
  PAPER,
  RingBar,
  SERIF,
  Slip,
  Stamp,
  T,
  Tick,
  bump,
  clamp,
  dayDeg,
  lerp,
  mix,
  polar,
  smooth,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;

// ── layout ───────────────────────────────────────────────────────────────────
const CX = 640;
const CY = 296;
const R = 236;
const ID = 'nine-to-six-1';

// the crowd of small message slips that lands across the face
const rand = mulberry32(907);
const CROWD = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * 360 + (rand() - 0.5) * 16;
  const rr = 100 + rand() * 78;
  const [x, y] = polar(CX, CY, rr, a);
  return { x, y, rot: (rand() - 0.5) * 40, ph: rand() * 6.28 };
});
// the project splits into pieces for other people: the paper's own job titles
const PIECES = [
  { name: 'Sales Manager', x: 506, y: 390, w: 166, rot: -8 },
  { name: 'Accountant', x: 571, y: 452, w: 136, rot: -3 },
  { name: 'IT Specialist', x: 713, y: 452, w: 144, rot: 4 },
  { name: 'Finance Manager', x: 770, y: 390, w: 186, rot: 7 },
];
// where every slip comes to rest when it slides off the dial: a pile below the clock
const PILE_N = CROWD.length + 2 + PIECES.length;
const pileAt = (k: number): { x: number; y: number; rot: number } => {
  const r2 = mulberry32(300 + k);
  const col = k % 8;
  const layer = Math.floor(k / 8);
  return { x: CX - 150 + col * 43 + (r2() - 0.5) * 14, y: CY + R + 46 - layer * 9 + (r2() - 0.5) * 4, rot: (r2() - 0.5) * 26 };
};
// steps along the arc
const STEP_H = [10, 11.4, 12.8, 14.2, 15.6, 17];
const STEPS = STEP_H.map((h) => polar(CX, CY, R - 10, dayDeg(h)));
// fifteen colleagues in a ring, inside the numerals
const RING = Array.from({ length: 15 }, (_, i) => polar(CX, CY, 140, (i * 360) / 15 + 12));
// records on the face, each with its check lamp
const ROWS = Array.from({ length: 9 }, (_, i) => {
  const y = CY - 152 + i * 38;
  const hw = Math.sqrt(190 * 190 - (y - CY) * (y - CY));
  return { y, x0: CX - hw + 6, x1: CX + hw - 34, lx: CX + hw - 14 };
});
const VERDICT = [1, 1, 1, 0, 1, 1, 1, 1, 1]; // 1 = yes; row 3 is the one that comes back no
const CELL_ROW = 2; // a cell with the right value
const MSG_ROW = 4; // a message posted in a channel
const LATE_ROW = 6; // the one with a deadline stamp
const FORBID_ROW = 1; // the forbidden move
const TAG_X = CX + R + 34; // the checks' names sit just outside the bezel

type Place = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);

  // the slow life: rim light and the hand creeping on
  const sheen = tl.channel('sheen', -30);
  tl.tween(sheen, 330 + 360, { at: 0, dur: D, ease: ease.linear });
  const creep = tl.channel('creep', 0);
  tl.tween(creep, 0.4, { at: voice.end(0), dur: D - voice.end(0), ease: ease.linear });
  const drift = tl.channel('drift', 0);
  tl.tween(drift, D * 0.9, { at: 0, dur: D, ease: ease.linear });
  // where the clock stands: home, then aside for one task against a day, then below the name
  const place = tl.channel<Place>('place', { x: CX, y: CY, k: 1 });

  // ── line 0: 09:07, an envelope lands
  const clockIn = tl.channel('clockIn', 0);
  tl.tween(clockIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 7 / 60, { at: voice.on(0, 'nine') - 0.1, dur: 0.5, ease: ease.pop });
  const readout = tl.channel('readout', 0);
  tl.tween(readout, 1, { at: voice.on(0, 'nine'), dur: 0.4, ease: ease.enter });
  tl.tween(readout, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const env = tl.channel('env', 0);
  tl.tween(env, 1, { at: voice.on(0, 'emails'), dur: 0.6, ease: ease.move });
  const envGlow = tl.channel('envGlow', 0);
  tl.tween(envGlow, 1, { at: voice.on(0, 'emails') + 0.5, dur: 0.5, ease: ease.enter });
  const envPulse = tl.channel('envPulse', 0);
  tl.tween(envPulse, 1, { at: voice.on(0, 'Nobody'), dur: 1.6, ease: ease.linear });

  // ── line 1: the handbook in its folder, the right rule, every step
  const envOpen = tl.channel('envOpen', 0);
  tl.tween(envOpen, 1, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(env, 0, { at: voice.on(1, 'handbook') + 0.1, dur: 0.5, ease: ease.enter });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(1, 'handbook'), dur: 0.9, ease: ease.move });
  const tab = tl.channel('tab', 0);
  tl.tween(tab, 1, { at: voice.on(1, 'folder'), dur: 0.5, ease: ease.enter });
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(1, 'Finding') - 0.1, dur: 0.6, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(1, 'right rule'), dur: 0.9, ease: ease.move });
  tl.tween(fan, 0, { at: voice.on(1, 'right rule') + 0.4, dur: 0.6, ease: ease.move });
  const which = tl.channel('which', 0);
  tl.tween(which, 1, { at: voice.on(1, 'right rule'), dur: 0.5, ease: ease.enter });
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(1, 'every step'), dur: 1.0, ease: ease.linear });
  // all of it clears for the crowd
  tl.tween(book, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(which, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  const stepsOut = tl.channel('stepsOut', 0);
  tl.tween(stepsOut, 1, { at: voice.at(2) + 0.2, dur: 0.5, ease: ease.enter });

  // ── line 2: message, bill, project → pieces with job titles; a crowd
  const msg = tl.channel('msg', 0);
  tl.tween(msg, 1, { at: voice.on(2, 'message'), dur: 0.6, ease: ease.move });
  const bill = tl.channel('bill', 0);
  tl.tween(bill, 1, { at: voice.on(2, 'bill'), dur: 0.6, ease: ease.move });
  const proj = tl.channel('proj', 0);
  tl.tween(proj, 1, { at: voice.on(2, 'project'), dur: 0.6, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'other people'), dur: 0.9, ease: ease.move });
  const crowd = tl.channel('crowd', 0);
  tl.tween(crowd, 1, { at: voice.on(2, 'more arrives'), dur: voice.end(2) - voice.on(2, 'more arrives'), ease: ease.linear });

  // ── line 3: every slip slides off into a pile; the empty dial asks; the agent alone; the lights go out
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(3, 'question'), dur: 1.1, ease: ease.move });
  const quest = tl.channel('quest', 0);
  tl.tween(quest, 1, { at: voice.on(3, 'question') + 0.45, dur: 0.8, ease: ease.move });
  const nib = tl.channel('nib', 0);
  tl.tween(quest, 0, { at: voice.on(3, 'agent'), dur: 0.5, ease: ease.move });
  tl.tween(nib, 1, { at: voice.on(3, 'agent'), dur: 0.6, ease: ease.pop });
  const numerals = tl.channel('numerals', 1);
  tl.tween(numerals, 0, { at: voice.on(3, 'question') - 0.1, dur: 0.4, ease: ease.enter });
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(3, 'nobody watching'), dur: 0.8, ease: ease.move });
  const whole = tl.channel('whole', 0);
  tl.tween(whole, 1, { at: voice.on(3, 'whole day'), dur: 0.5, ease: ease.enter });
  const nobody = tl.channel('nobody', 0);
  tl.tween(nobody, 1, { at: voice.on(3, 'nobody watching'), dur: 0.5, ease: ease.enter });

  // ── line 4: one clear task on the left; the crowded day rises back on the right
  tl.tween(whole, 0, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(nobody, 0, { at: voice.at(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(nib, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(place, { x: 905, y: 300, k: 0.78 }, { at: voice.at(4), dur: 1.1, ease: ease.move });
  const one = tl.channel('one', 0);
  tl.tween(one, 1, { at: voice.on(4, 'one clear task'), dur: 0.6, ease: ease.move });
  const oneTick = tl.channel('oneTick', 0);
  tl.tween(oneTick, 1, { at: voice.on(4, 'mark'), dur: 0.6, ease: ease.draw });
  tl.tween(pile, 0, { at: voice.on(4, 'A day') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(dark, 0, { at: voice.on(4, 'A day'), dur: 0.9, ease: ease.move });
  const dayLab = tl.channel('dayLab', 0);
  tl.tween(dayLab, 1, { at: voice.on(4, 'A day') + 0.2, dur: 0.5, ease: ease.enter });

  // ── line 5: the benchmark: the clock comes back under its name, the face clears, fifteen lamps, the whole arc
  tl.tween(one, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(dayLab, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(place, { x: CX, y: 342, k: 0.84 }, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(numerals, 1, { at: voice.at(5) + 0.8, dur: 0.6, ease: ease.enter });
  const clear = tl.channel('clear', 0);
  tl.tween(clear, 1, { at: voice.on(5, 'This one'), dur: 1.0, ease: ease.move });

  const org = tl.channel('org', 0);
  tl.tween(org, 1, { at: voice.on(5, 'ORGWorld'), dur: 0.6, ease: ease.enter });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(5, 'fifteen'), dur: 1.3, ease: ease.linear });
  const fifteen = tl.channel('fifteen', 0);
  tl.tween(fifteen, 1, { at: voice.on(5, 'fifteen'), dur: 0.5, ease: ease.enter });
  const dayGlow = tl.channel('dayGlow', 0);
  tl.tween(dayGlow, 1, { at: voice.on(5, 'nine-hour'), dur: 1.0, ease: ease.draw });

  // ── line 6: at six the records are read, row by row; the report is pushed aside
  tl.tween(place, { x: CX, y: CY, k: 1 }, { at: voice.at(6) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(numerals, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  const six = tl.channel('six', 0);
  tl.tween(six, 1, { at: voice.on(6, 'six') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(dayGlow, 0, { at: voice.on(6, 'six'), dur: 0.8, ease: ease.enter });
  tl.tween(org, 0, { at: voice.at(6) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(fifteen, 0, { at: voice.on(6, 'grader'), dur: 0.5, ease: ease.enter });
  tl.tween(ring, 0, { at: voice.on(6, 'grader'), dur: 0.6, ease: ease.enter });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(6, 'opens'), dur: 1.0, ease: ease.linear });
  const agent = tl.channel('agent', 0);
  tl.tween(agent, 1, { at: voice.on(6, 'opens'), dur: 0.6, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(6, 'item by item'), dur: 1.6, ease: ease.linear });
  const push = tl.channel('push', 0);
  tl.tween(push, 1, { at: voice.on(6, 'ignores'), dur: 1.0, ease: ease.move });
  const recs = tl.channel('recs', 0);
  tl.tween(recs, 1, { at: voice.on(6, 'ignores'), dur: 0.5, ease: ease.enter });
  tl.tween(six, 0.35, { at: voice.on(6, 'item'), dur: 0.8, ease: ease.enter });

  // ── line 7: every record gets a yes or a no; three kinds of check, each named
  tl.tween(recs, 0, { at: voice.at(7) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(agent, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  const lamps = tl.channel('lamps', 0);
  tl.tween(lamps, 1, { at: voice.on(7, 'check'), dur: 0.5, ease: ease.enter });
  const checkLab = tl.channel('checkLab', 0);
  tl.tween(checkLab, 1, { at: voice.on(7, 'check'), dur: 0.5, ease: ease.enter });
  const verdict = tl.channel('verdict', 0);
  tl.tween(verdict, 1, { at: voice.on(7, 'yes-or-no'), dur: 1.0, ease: ease.linear });
  const yesno = tl.channel('yesno', 0);
  tl.tween(yesno, 1, { at: voice.on(7, 'yes-or-no'), dur: 0.5, ease: ease.enter });
  const cell = tl.channel('cell', 0);
  tl.tween(cell, 1, { at: voice.on(7, 'cell'), dur: 0.5, ease: ease.enter });
  const cellOk = tl.channel('cellOk', 0);
  tl.tween(cellOk, 1, { at: voice.on(7, 'right value'), dur: 0.4, ease: ease.enter });
  const post = tl.channel('post', 0);
  tl.tween(post, 1, { at: voice.on(7, 'message'), dur: 0.6, ease: ease.move });
  const postOk = tl.channel('postOk', 0);
  tl.tween(postOk, 1, { at: voice.on(7, 'posted'), dur: 0.4, ease: ease.enter });
  const stampT = tl.channel('stampT', 0); // a deadline marker riding the rim
  tl.tween(stampT, 1, { at: voice.on(7, 'and it all'), dur: 0.5, ease: ease.enter });
  const stampH = tl.channel('stampH', 16.6);
  tl.tween(stampH, 18.5, { at: voice.on(7, 'before its deadline') - 0.1, dur: 1.0, ease: ease.move });
  const timeLab = tl.channel('timeLab', 0);
  tl.tween(timeLab, 1, { at: voice.on(7, 'and it all'), dur: 0.5, ease: ease.enter });

  // ── line 8: a forbidden move, a missed item, the stamp
  tl.tween(yesno, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(checkLab, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  for (const c of [cell, post, timeLab]) tl.tween(c, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(stampT, 0, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  const forbid = tl.channel('forbid', 0);
  tl.tween(forbid, 1, { at: voice.on(8, 'forbidden'), dur: 0.5, ease: ease.pop });
  const missPulse = tl.channel('missPulse', 0);
  tl.tween(missPulse, 1, { at: voice.on(8, 'missed item'), dur: 0.8, ease: ease.linear });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(8, 'whole day fails') - 0.05, dur: 0.45, ease: ease.enter });

  // ── line 9: the clock dims; two medians, to scale around the face
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.at(9), dur: 0.8, ease: ease.move });
  tl.tween(stamp, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(rows, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  tl.tween(lamps, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  tl.tween(six, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  const median = tl.channel('median', 0);
  tl.tween(median, 1, { at: voice.on(9, 'median'), dur: 0.5, ease: ease.enter });
  const checks = tl.channel('checks', 0);
  tl.tween(checks, 0.849, { at: voice.on(9, '84.9'), dur: 1.5, ease: ease.move });
  const n849 = tl.channel('n849', 0);
  tl.tween(n849, 1, { at: voice.on(9, '84.9'), dur: 0.5, ease: ease.enter });
  const days = tl.channel('days', 0);
  tl.tween(days, 0.098, { at: voice.on(9, '9.8'), dur: 0.7, ease: ease.move });
  const daysLab = tl.channel('daysLab', 0);
  tl.tween(daysLab, 1, { at: voice.on(9, 'days finished'), dur: 0.5, ease: ease.enter });
  const n98 = tl.channel('n98', 0);
  tl.tween(n98, 1, { at: voice.on(9, '9.8'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    place,
    ch: {
      sheen, creep, drift, clockIn, tick, readout, env, envGlow, envPulse, envOpen, book, tab, fan, lift, which, steps,
      stepsOut, msg, bill, proj, split, crowd, pile, quest, nib, dark, whole, nobody, one, oneTick, dayLab, clear,
      numerals, org, ring, fifteen, dayGlow, six, rows, agent, sweep, push, recs, lamps, checkLab, verdict, yesno, cell,
      cellOk, post, postOk, stampT, stampH, timeLab, forbid, missPulse, stamp, dim, median, checks, n849, days, daysLab, n98,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };

function sample(s: SceneState): Vals {
  const out = {} as Vals;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) out[k] = s.get(scene.ch[k]) as number;
  return out;
}

/** a slip dropping in by p: from above, larger, to rest */
function drop(p: number) {
  const e = smooth(p);
  return { dy: (1 - e) * -70, k: lerp(1.35, 1, e), o: clamp(p * 2.2) };
}

/** a slip's place: on the face, sliding off into the pile, flying out when the face clears */
function slipPos(x: number, y: number, rot: number, k: number, v: Vals) {
  const pk = pileAt(k);
  const pe = smooth(clamp(v.pile * 1.25 - (k / PILE_N) * 0.25));
  const out = smooth(v.clear);
  return {
    x: lerp(x, pk.x, pe) + (x - CX) * out * 0.9,
    y: lerp(y, pk.y, pe) + (y - CY) * out * 0.9,
    rot: lerp(rot, pk.rot, pe),
    k: lerp(1, 0.62, pe),
    /** labels are read on the face, not in the pile */
    labelO: 1 - clamp(pe * 2.5),
  };
}

/** a check's name, just outside the bezel, with a faint lead to its lamp */
function CheckTag({ y, lx, text, color, o }: { y: number; lx: number; text: string; color: string; o: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={clamp(o)}>
      <line x1={lx + 16} y1={y} x2={TAG_X - 10} y2={y} stroke={color} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="3 5" />
      <T x={TAG_X} y={y + 9} size={26} anchor="start" color={color} weight={650}>
        {text}
      </T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const P = s.get(scene.place);
  const hours = 9 + v.tick + v.creep;
  const slipsO = 1 - v.clear;
  const darkSlips = lerp(1, 0.4, v.dark);
  const bob = (i: number, ph: number) => Math.sin(v.drift * 0.9 + ph + i) * 2.2 * (1 - v.pile);
  const placeT = `translate(${P.x},${P.y}) scale(${P.k}) translate(${-CX},${-CY})`;
  // small labels on the face are read when the clock is full size, not when it stands aside
  const bigO = clamp((P.k - 0.79) / 0.04);
  const smallO = clamp((P.k - 0.72) / 0.06);

  return (
    <g>
      <g transform={placeT}>
        <Clock
          id={ID}
          cx={CX}
          cy={CY}
          r={R}
          hours={hours}
          o={v.clockIn}
          dark={Math.max(v.dark, v.dim * 0.85)}
          sheen={v.sheen}
          dayGlow={v.dayGlow}
          sixGlow={v.six}
          numerals={v.numerals}
          hand={1 - v.dim}
        >
          {/* steps along the arc */}
          {v.steps > 0.001 &&
            STEPS.map(([x, y], i) => {
              const p = stag(v.steps, i, STEPS.length, 2);
              const o = p * (1 - v.stepsOut);
              if (o <= 0.002) return null;
              return (
                <rect
                  key={i}
                  x={x - 13}
                  y={y - 13}
                  width={26}
                  height={26}
                  rx={4}
                  fill="#15120e"
                  stroke={PAPER}
                  strokeWidth={2.4}
                  opacity={o}
                  transform={`rotate(${dayDeg(STEP_H[i])}, ${x}, ${y})`}
                />
              );
            })}

          {/* records being graded */}
          {v.rows > 0.001 &&
            ROWS.map((r, i) => {
              const p = stag(v.rows, i, ROWS.length, 2);
              if (p <= 0.001) return null;
              const sweepY = lerp(CY - 175, CY + 175, v.sweep);
              const lit = v.sweep > 0 && v.sweep < 1 ? Math.max(0, 1 - Math.abs(sweepY - r.y) / 34) : 0;
              const read = v.sweep >= 1 || sweepY > r.y ? 1 : 0;
              const hi = (i === CELL_ROW ? v.cell : 0) + (i === MSG_ROW ? v.post : 0) + (i === LATE_ROW ? v.timeLab : 0);
              const x1 = lerp(r.x0, r.x1, smooth(p));
              const w = 4 + lit * 2 + hi * 2;
              return (
                <g key={i}>
                  <line x1={r.x0} y1={r.y} x2={x1} y2={r.y} stroke={CREAM} strokeOpacity={0.3 + 0.2 * read + 0.5 * lit + 0.45 * hi} strokeWidth={w} strokeLinecap="round" />
                  <line x1={r.x0} y1={r.y} x2={r.x0 + (r.x1 - r.x0) * 0.28 * smooth(p)} y2={r.y} stroke={CREAM} strokeOpacity={0.55 + 0.4 * lit} strokeWidth={w} strokeLinecap="round" />
                </g>
              );
            })}
          {v.sweep > 0.001 && v.sweep < 0.999 && (
            <g clipPath={`url(#${ID}-clip)`}>
              <defs>
                <clipPath id={`${ID}-clip`}>
                  <circle cx={CX} cy={CY} r={R - 24} />
                </clipPath>
              </defs>
              <rect x={CX - 240} y={lerp(CY - 175, CY + 175, v.sweep) - 26} width={480} height={52} fill={AMBER} opacity={0.13} />
              <line x1={CX - 240} y1={lerp(CY - 175, CY + 175, v.sweep)} x2={CX + 240} y2={lerp(CY - 175, CY + 175, v.sweep)} stroke="#fff1cf" strokeOpacity={0.75} strokeWidth={2.5} />
            </g>
          )}
          {/* a spreadsheet cell holding a value */}
          {v.cell > 0.001 &&
            (() => {
              const r = ROWS[CELL_ROW];
              const x = r.lx - 64;
              return (
                <g opacity={v.cell} transform={`translate(${x},${r.y}) scale(${lerp(1.3, 1, smooth(v.cell))})`}>
                  <rect x={-26} y={-15} width={52} height={30} rx={3} fill="#15120e" stroke={mix(CREAM, GOOD, v.cellOk)} strokeWidth={2.2} />
                  <rect x={-16} y={-4} width={32 * v.cellOk + 6} height={8} rx={2} fill={mix(CREAM, GOOD, v.cellOk)} opacity={0.9} />
                </g>
              );
            })()}
          {/* a message slip landing in its channel */}
          {v.post > 0.001 &&
            (() => {
              const r = ROWS[MSG_ROW];
              return <Slip x={r.lx - 62} y={r.y - 4 + (1 - smooth(v.post)) * -40} w={50} h={32} rot={-6} o={clamp(v.post * 2)} lines={2} glow={v.postOk * 0.6} glowColor={GOOD} />;
            })()}
          {/* check lamps */}
          {v.lamps > 0.001 &&
            ROWS.map((r, i) => {
              let p = stag(v.verdict, i, ROWS.length, 1.5);
              let color = VERDICT[i] ? GOOD : MISS;
              if (i === CELL_ROW) p = v.cellOk;
              if (i === MSG_ROW) p = v.postOk;
              if (i === LATE_ROW) {
                p = v.stampT > 0 ? v.stampT : 0;
                color = v.stampH > 18 ? MISS : GOOD;
                if (v.forbid > 0) p = 1;
              }
              let level = p;
              if (i === FORBID_ROW && v.forbid > 0) {
                color = mix(GOOD, MISS, v.forbid);
                level = 1;
              }
              if (v.forbid > 0 && (i === CELL_ROW || i === MSG_ROW)) level = 1;
              const flare = i === FORBID_ROW ? bump(v.forbid, 0, 1) : 0;
              const miss3 = i === 3 ? bump(v.missPulse, 0, 1) : 0;
              return (
                <g key={i}>
                  {(flare > 0.01 || miss3 > 0.01) && <circle cx={r.lx} cy={r.y} r={28} fill={MISS} opacity={0.3 * Math.max(flare, miss3)} />}
                  <Lamp x={r.lx} y={r.y} s={11} level={level} color={color} o={v.lamps} stem={false} />
                </g>
              );
            })}
          {/* the deadline marker on the rim, tied to its record */}
          {v.stampT > 0.001 &&
            (() => {
              const [mx, my] = polar(CX, CY, R - 10, dayDeg(Math.min(v.stampH, 18)) + Math.max(0, v.stampH - 18) * 30);
              const late = v.stampH > 18;
              const c = late ? MISS : PAPER;
              const r = ROWS[LATE_ROW];
              return (
                <g opacity={v.stampT}>
                  <line x1={r.lx} y1={r.y} x2={mx} y2={my} stroke={c} strokeOpacity={0.55} strokeWidth={1.6} strokeDasharray="4 5" />
                  <circle cx={mx} cy={my} r={20} fill="#15120e" stroke={c} strokeWidth={3.5} />
                  <line x1={mx} y1={my} x2={mx} y2={my - 12} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
                  <line x1={mx} y1={my} x2={mx + 8} y2={my + 4} stroke={c} strokeWidth={2.4} strokeLinecap="round" />
                </g>
              );
            })()}

          {/* fifteen colleagues */}
          {v.ring > 0.001 &&
            RING.map(([x, y], i) => {
              const p = stag(v.ring, i, 15, 2);
              return <Lamp key={i} x={x} y={y} s={15} level={p} color={LAMP} stem={false} o={clamp(p * 3)} />;
            })}
          <T x={CX} y={CY + 56} size={30} color={LAMP} o={v.fifteen} weight={650}>
            15 colleagues
          </T>

          {/* the crowd: messages */}
          {slipsO > 0.002 &&
            CROWD.map((c, i) => {
              const p = stag(v.crowd, i, CROWD.length, 2.5);
              if (p <= 0.001) return null;
              const d = drop(p);
              const q = slipPos(c.x, c.y + d.dy + bob(i, c.ph), c.rot, i, v);
              return <Slip key={i} x={q.x} y={q.y} w={56} h={38} rot={q.rot} scale={d.k * q.k} o={d.o * slipsO * darkSlips} lines={2} />;
            })}
          {/* message, bill */}
          {[
            { p: v.msg, x: 525, y: 205, rot: -9, label: 'message', w: 150 },
            { p: v.bill, x: 770, y: 212, rot: 7, label: 'bill', w: 120 },
          ].map((m, i) => {
            if (m.p <= 0.001 || slipsO <= 0.002) return null;
            const d = drop(m.p);
            const q = slipPos(m.x, m.y + d.dy, m.rot, CROWD.length + i, v);
            return <Slip key={i} x={q.x} y={q.y} w={m.w} h={62} rot={q.rot} scale={d.k * q.k} o={d.o * slipsO * darkSlips} label={m.label} labelSize={26} labelO={q.labelO * smallO} lines={2} />;
          })}
          {/* the project, and its pieces for other people */}
          {v.proj > 0.001 &&
            slipsO > 0.002 &&
            (() => {
              const d = drop(v.proj);
              const sp = smooth(v.split);
              return (
                <g>
                  <Slip x={CX} y={400 + d.dy} w={190} h={70} scale={d.k} o={d.o * slipsO * (1 - sp)} label="project" labelSize={28} />
                  {sp > 0.001 &&
                    PIECES.map((pc, i) => {
                      const q = slipPos(lerp(CX, pc.x, sp), lerp(400, pc.y, sp), pc.rot * sp, CROWD.length + 2 + i, v);
                      return (
                        <Slip
                          key={i}
                          x={q.x}
                          y={q.y}
                          w={pc.w}
                          h={44}
                          rot={q.rot}
                          scale={q.k}
                          o={slipsO * clamp(sp * 2) * darkSlips}
                          tone={mix(PAPER, '#bfe3dc', sp)}
                          label={pc.name}
                          labelSize={22}
                          labelO={q.labelO * bigO}
                          lines={2}
                        />
                      );
                    })}
                </g>
              );
            })()}
        </Clock>
      </g>

      {/* ORGWorld, in the margin above the dial */}
      <T x={CX} y={100} size={56} color={INK} o={v.org} weight={700} spacing={1}>
        ORGWorld
      </T>

      {/* 09:07 */}
      <T x={CX} y={CY + 108} size={64} color={AMBER} o={v.readout} font={MONO} weight={600}>
        09:07
      </T>

      {/* the envelope */}
      {v.env > 0.001 &&
        (() => {
          const d = drop(v.env);
          const glow = v.envGlow * (0.75 + 0.25 * Math.cos(v.envPulse * Math.PI * 4));
          const flap = 1 - 2 * smooth(v.envOpen);
          return (
            <Slip x={CX} y={200 + d.dy} w={150} h={100} scale={d.k} o={d.o * clamp(v.env * 3)} glow={glow} lines={0}>
              <path d={`M-75,-50 L0,${-50 + 52 * flap} L75,-50`} fill={flap < 0 ? '#e2d6b8' : 'none'} stroke="#8a7a5a" strokeWidth={2} />
            </Slip>
          );
        })()}

      {/* the handbook, its pages, the right rule */}
      <Handbook id={`${ID}-book`} x={CX - 14} y={lerp(330, 238, smooth(v.book))} w={140} h={180} d={34} scale={lerp(0.3, 1, smooth(v.book))} o={clamp(v.book * 2)} fan={v.fan} edges={22} tab={v.tab} />
      {v.lift > 0.001 && (
        <g transform={`translate(${lerp(CX - 10, CX + 120, smooth(v.lift))},${lerp(238, 200, smooth(v.lift))}) rotate(${lerp(0, 8, v.lift)}) scale(${lerp(1, 0.9, v.lift)})`} opacity={clamp(v.lift * 2) * clamp(v.book * 2)}>
          <rect x={-74} y={-96} width={148} height={192} rx={10} fill={AMBER} opacity={0.18} />
          <rect x={-62} y={-84} width={124} height={168} rx={3} fill={PAPER} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={-46} y={-60 + i * 22} width={i === 2 ? 92 : 70 - (i % 3) * 10} height={6} rx={2} fill={i === 2 ? AMBER : '#2a241b'} opacity={i === 2 ? 0.95 : 0.3} />
          ))}
        </g>
      )}
      <T x={CX} y={CY + 108} size={34} color={INK} o={v.which} weight={650}>
        Which rule applies?
      </T>

      {/* the question in the empty dial, then the agent alone */}
      {v.quest > 0.001 && (
        <g opacity={clamp(v.quest * 1.6)} transform={`translate(${CX},${lerp(300, 236, smooth(v.quest))}) scale(${lerp(0.6, 1, smooth(v.quest))})`}>
          <circle cx={0} cy={-40} r={110} fill={AMBER} opacity={0.08} />
          <text x={0} y={34} fontSize={200} fill={AMBER} textAnchor="middle" fontFamily={SERIF} fontWeight={700}>
            ?
          </text>
        </g>
      )}
      <Nib id={`${ID}-nib`} x={CX} y={196} s={lerp(20, 40, v.nib)} o={clamp(v.nib * 1.5)} glow={1} />
      <T x={CX} y={CY + 54} size={44} color={INK} o={v.whole} weight={700}>
        A whole day.
      </T>
      <T x={CX} y={CY + 110} size={44} color={INK} o={v.nobody} weight={700}>
        Nobody watching.
      </T>

      {/* one clear task, against a day */}
      {v.one > 0.001 && (
        <g opacity={v.one}>
          <Slip x={300} y={286} w={290} h={176} scale={lerp(0.8, 1, smooth(v.one))} label="One task" labelSize={42} lines={0} glow={v.oneTick * 0.6} glowColor={GOOD} />
          <Tick x={300 + 96} y={326} s={46} p={v.oneTick} w={8} />
        </g>
      )}
      <T x={905} y={300 - (R + 12) * 0.78 - 18} size={36} color={INK} o={v.dayLab} weight={700}>
        A day
      </T>

      {/* the agent and its report, set aside */}
      {v.agent > 0.001 && (
        <g opacity={v.agent}>
          <Nib id={`${ID}-nib2`} x={lerp(1010, 1040, smooth(v.push))} y={218} s={32} rot={lerp(10, 24, smooth(v.push))} />
          <Slip
            x={lerp(1010, 1170, smooth(v.push))}
            y={lerp(332, 380, smooth(v.push))}
            w={130}
            h={160}
            rot={lerp(-4, 22, smooth(v.push))}
            o={1 - smooth(v.push)}
            lines={6}
            tone={PAPER}
          />
          <T x={1010} y={448} size={26} color={CREAM} o={1 - smooth(v.push)} weight={600}>
            its report
          </T>
        </g>
      )}
      <T x={205} y={300} size={32} color={INK} o={v.recs} weight={650}>
        Records,
      </T>
      <T x={205} y={342} size={32} color={INK} o={v.recs * 0.75} weight={500}>
        not reports
      </T>

      {/* a check, its yes and no, and three kinds of it */}
      <T x={225} y={312} size={44} color={INK} o={v.checkLab} weight={700}>
        check
      </T>
      <T x={TAG_X - 30} y={ROWS[0].y + 9} size={26} anchor="start" color={GOOD} o={v.yesno} weight={700}>
        yes <tspan fill={CREAM} fontWeight={500}>or</tspan> <tspan fill={MISS}>no</tspan>
      </T>
      <CheckTag y={ROWS[CELL_ROW].y} lx={ROWS[CELL_ROW].lx} text="cell" color={GOOD} o={v.cell * v.cellOk} />
      <CheckTag y={ROWS[MSG_ROW].y} lx={ROWS[MSG_ROW].lx} text="message" color={GOOD} o={v.post * v.postOk} />
      <CheckTag y={ROWS[LATE_ROW].y} lx={ROWS[LATE_ROW].lx} text="time" color={v.stampH > 18 ? MISS : CREAM} o={v.timeLab} />

      {/* the stamp across the face */}
      <Stamp x={CX} y={CY + 4} w={620} h={124} text="One miss fails the day" size={46} p={v.stamp} rot={-9} />

      {/* the two medians, to scale around the face */}
      <RingBar cx={CX} cy={CY} r={R - 30} share={v.checks} color={GOOD} w={20} o={v.dim} />
      <RingBar cx={CX} cy={CY} r={R - 64} share={v.days} color={AMBER} w={20} o={v.dim} />
      <T x={CX} y={CY - 22} size={88} color={GOOD} o={v.n849} weight={700}>
        84.9%
      </T>
      <T x={CX} y={CY + 20} size={28} color={CREAM} o={v.n849} weight={600}>
        checks passed
      </T>
      <T x={CX} y={CY + 94} size={58} color={AMBER} o={v.n98} weight={700}>
        9.8%
      </T>
      <T x={CX} y={CY + 128} size={26} color={CREAM} o={v.daysLab} weight={600}>
        days finished
      </T>
      <T x={CX} y={CY + R + 52} size={24} color={CREAM} o={v.median * 0.85} weight={500}>
        median of 18 models
      </T>
    </g>
  );
}

export const vizScene = () => scene;
