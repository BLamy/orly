// Same Model, New Shell, chapter 3: runs drawn as strings of turn-beads. The evolved agent writes down what done looks
// like, reloads, and checks before it stops; on Terminal-Bench every added skill is a check; it spends extra turns only
// where the first try fell short; 36 tasks got better and 9 got worse; and a door to tasks it never saw.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BEAD,
  Bead,
  Crab,
  DIM,
  Defs,
  Example,
  FONT,
  GOLD,
  GOOD,
  ICE,
  INK,
  Label,
  MONO,
  Patient,
  ReloadArrow,
  ShellCards,
  Stamp,
  Tile,
  BASE_KINDS,
  bump,
  clamp,
  lerp,
  smooth,
  span,
} from './cast';
import type { BeadIcon, CardState } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'same-model-new-shell-3';
const OLD_BEAD = '#93a3b5';

const kinds = (n: number): CardState[] => Array.from({ length: n }, (_, i) => ({ kind: i >= 5 ? 'check' : BASE_KINDS[i], p: 1 }));

// a strip of beads
interface BeadSpec {
  icon: BeadIcon;
  p: number;
  glow?: number;
  tint?: string;
}
function Strip({ x0, y, beads, sp, r, o = 1, color = BEAD, thread = 1, t = 0 }: { x0: number; y: number; beads: BeadSpec[]; sp: number; r: number; o?: number; color?: string; thread?: number; t?: number }) {
  if (o <= 0.01) return null;
  let last = 0;
  beads.forEach((b, i) => {
    if (b.p > 0.01) last = i;
  });
  const x1 = x0 + last * sp;
  return (
    <g opacity={o}>
      <line x1={x0 - sp * 0.5} y1={y} x2={lerp(x0 - sp * 0.5, x1 + sp * 0.5, thread)} y2={y} stroke={color} strokeWidth={Math.max(1.5, r * 0.16)} opacity={0.45} strokeLinecap="round" />
      {beads.map((b, i) => {
        // a soft pulse runs along the strip, step to step
        const ph = ((t * 0.5 - i * 0.18) % 1 + 1) % 1;
        const lift = Math.exp(-Math.pow((ph - 0.5) * 7, 2));
        return <Bead key={i} id={ID} x={x0 + i * sp} y={y - lift * r * 0.18} r={r} icon={b.icon} p={b.p} glow={Math.max(b.glow ?? 0, lift * 0.35)} tint={b.tint ?? (color === BEAD ? undefined : color)} />;
      })}
    </g>
  );
}

/** the evolved or original agent, small, facing along its strip */
function Owner({ x, y, s, cards, o, life }: { x: number; y: number; s: number; cards: number; o: number; life: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x} 0) scale(-1 1) translate(${-x} 0)`}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ShellCards id={ID} cards={kinds(cards)} />
      </g>
      <Crab id={ID} x={x} y={y} s={s} frost={1} life={life} />
    </g>
  );
}

function Terminal({ x, y, o, s = 1 }: { x: number; y: number; o: number; s?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <rect x={-46} y={-34} width={92} height={68} rx={10} fill="#141a14" stroke="#4e6b52" strokeWidth={2} />
      <text x={-30} y={6} fontSize={26} fontFamily={MONO} fontWeight={700} fill={GOOD} dominantBaseline="middle">
        {'>_'}
      </text>
    </g>
  );
}

function Checklist({ x, y, o, ticks, draw }: { x: number; y: number; o: number; ticks: [number, number]; draw: number }) {
  if (o <= 0.01) return null;
  const items = ['tag on screen', 'tag saved'];
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <rect x={-120} y={-56} width={240} height={112} rx={14} fill="#fbf6e8" stroke="#d8cdb0" strokeWidth={2} />
      {items.map((t, i) => {
        const u = clamp(draw * 2 - i);
        return (
          <g key={t} opacity={u}>
            <rect x={-100} y={-34 + i * 46} width={26} height={26} rx={6} fill={ticks[i] > 0.5 ? GOOD : 'none'} stroke={ticks[i] > 0.5 ? GOOD : '#8a7f68'} strokeWidth={2.5} />
            {ticks[i] > 0.01 && (
              <path d={`M ${-94} ${-21 + i * 46} l 6 7 l 11 -13`} stroke="#0e2417" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={ticks[i]} />
            )}
            <text x={-62} y={-20 + i * 46} fontSize={22} fontFamily={FONT} fontWeight={600} fill="#3b3426" dominantBaseline="middle">
              {t}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Dial({ x, y, u, o }: { x: number; y: number; u: number; o: number }) {
  if (o <= 0.01) return null;
  const a = Math.PI * (1 - lerp(0.15, 0.92, u));
  const R = 44;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <path d={`M ${-R} 0 A ${R} ${R} 0 0 1 ${R} 0`} fill="none" stroke="#3a342e" strokeWidth={10} strokeLinecap="round" />
      <path d={`M ${-R} 0 A ${R} ${R} 0 0 1 ${R * Math.cos(a)} ${-R * Math.sin(a)}`} fill="none" stroke={GOLD} strokeWidth={10} strokeLinecap="round" />
      <line x1={0} y1={0} x2={(R - 10) * Math.cos(a)} y2={-(R - 10) * Math.sin(a)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle r={6} fill={INK} />
    </g>
  );
}

// ── the three piles: 88 tasks measured both ways ──
const IMPROVED = 36;
const WORSE = 9;
const LEVEL = 88 - IMPROVED - WORSE;
const SQ = 26;
const SQP = 30;
const PILE_X = [300, 640, 980];
const PILE_BASE = 452;
// each task's group and place in its pile
const PILES: { g: number; k: number }[] = (() => {
  const out: { g: number; k: number }[] = [];
  // spread the groups through the 88 so the sort visibly moves them
  let a = 0;
  let b = 0;
  let c = 0;
  for (let i = 0; i < 88; i++) {
    const m = (i * 37) % 88;
    if (m < IMPROVED) out.push({ g: 0, k: a++ });
    else if (m < IMPROVED + WORSE) out.push({ g: 2, k: c++ });
    else out.push({ g: 1, k: b++ });
  }
  return out;
})();
const pileXY = (g: number, k: number): [number, number] => [PILE_X[g] + ((k % 6) - 2.5) * SQP, PILE_BASE - Math.floor(k / 6) * SQP];
const gridXY88 = (i: number): [number, number] => [640 + ((i % 11) - 5) * 38, 160 + Math.floor(i / 11) * 38];
// the Terminal-Bench skills the evolved harness added
const SKILLS = 7;
// line 7: bars from a zero baseline, percent of the cluster's tasks solved
const BAR_X0 = 470;
const BAR_K = 5.2;
const RUN_X = 470;
const RUN_Y = 452;
// line 8: the tasks the search used, and the ones held back
const USED = { x: 124, y: 196 };
const HELD = { x: 812, y: 230 };
const UP = 66;
const UNSOLVED = new Set([4, 13, 21, 26]);
const FROST: [number, number, number][] = Array.from({ length: 34 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 9871.3;
  const b = Math.sin(i * 17.3) * 4517.9;
  return [(a - Math.floor(a)) * 330, (b - Math.floor(b)) * 272, 1.2 + (i % 4) * 0.7];
});

// the stack of 69 pairs: rows under the long pair
const STACK_N = 69;
const STACK_Y0 = 250;
const STACK_PITCH = 3.3;
const TURN = 40; // px per turn in the turn-count view
const TX0 = 200;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — two strips for the tag job; the evolved rule; reload; the chip stays
  const oldS = tl.channel('oldS', 0);
  const newS = tl.channel('newS', 0);
  const rules = tl.channel('rules', 0);
  const chk = tl.channel('chk', 0);
  const rel = tl.channel('rel', 0);
  const sweep = tl.channel('sweep', 0);
  const stuck = tl.channel('stuck', 0);
  const newDone = tl.channel('newDone', 0);
  tl.tween(oldS, 1, { at: 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(newS, 1, { at: voice.on(0, 'evolved'), dur: 1.0, ease: ease.linear });
  tl.tween(rules, 1, { at: voice.on(0, 'finish'), dur: 0.6, ease: ease.enter });
  tl.tween(chk, 1, { at: voice.on(0, 'check'), dur: 0.5, ease: ease.pop });
  tl.tween(rel, 1, { at: voice.on(0, 'reload'), dur: 0.5, ease: ease.pop });
  tl.tween(sweep, 1, { at: voice.on(0, 'confirm'), dur: 1.1, ease: ease.move });
  tl.tween(stuck, 1, { at: voice.on(0, 'stuck'), dur: 0.5, ease: ease.enter });
  tl.tween(newDone, 1, { at: voice.on(0, 'stop'), dur: 0.45, ease: ease.enter });

  // line 1 — the old strip leaves; the evolved one rises; a checklist is written first, then checked at the end
  const focus1 = tl.channel('focus1', 0);
  const listBead = tl.channel('listBead', 0);
  const listDraw = tl.channel('listDraw', 0);
  const contractL = tl.channel('contractL', 0);
  const listMove = tl.channel('listMove', 0);
  const tick1 = tl.channel('tick1', 0);
  const tick2 = tl.channel('tick2', 0);
  tl.tween(focus1, 1, { at: voice.at(1) - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(stuck, 0, { at: voice.at(1), dur: 0.6, ease: ease.linear });
  tl.tween(listBead, 1, { at: voice.on(1, 'writes'), dur: 0.8, ease: ease.move });
  tl.tween(listDraw, 1, { at: voice.on(1, 'writes'), dur: 1.4, ease: ease.draw });
  tl.tween(contractL, 1, { at: voice.on(1, 'acceptance'), dur: 0.5, ease: ease.enter });
  tl.tween(listMove, 1, { at: voice.on(1, 'checks') - 0.5, dur: 1.0, ease: ease.move });
  tl.tween(tick1, 1, { at: voice.on(1, 'page'), dur: 0.35, ease: ease.pop });
  tl.tween(tick2, 1, { at: voice.on(1, 'saved'), dur: 0.35, ease: ease.pop });

  // line 2 — Terminal-Bench: the same pair on a command-line task; the evolved strip carries seven extra checks
  const tb = tl.channel('tb', 0);
  const extra = tl.channel('extra', 0);
  const pulse = tl.channel('pulse', 0);
  const tbDone = tl.channel('tbDone', 0);
  const l2 = voice.at(2);
  tl.tween(tb, 1, { at: l2 - 0.5, dur: 1.2, ease: ease.move });
  tl.tween(extra, 1, { at: voice.on(2, 'seven'), dur: 1.4, ease: ease.linear });
  tl.tween(pulse, 1, { at: voice.on(2, 'check'), dur: 1.0, ease: ease.linear });
  tl.tween(tbDone, 1, { at: voice.on(2, 'done') - 0.1, dur: 0.45, ease: ease.enter });

  // line 3 — the original makes way for a plain harness; its effort dial turns past the evolved one's; 78.0 and 83.2
  const plain = tl.channel('plain', 0);
  const dial = tl.channel('dial', 0);
  const effort = tl.channel('effort', 0);
  const score1 = tl.channel('score1', 0);
  const score2 = tl.channel('score2', 0);
  const gap = tl.channel('gap', 0);
  tl.tween(plain, 1, { at: voice.on(3, 'plain'), dur: 0.8, ease: ease.move });
  tl.tween(dial, 1, { at: voice.on(3, 'effort'), dur: 0.6, ease: ease.enter });
  tl.tween(effort, 1, { at: voice.on(3, 'turned'), dur: 1.2, ease: ease.move });
  tl.tween(score1, 1, { at: voice.on(3, 'scored'), dur: 0.6, ease: ease.enter });
  tl.tween(score2, 1, { at: voice.on(3, 'scored') + 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(3, 'five'), dur: 0.6, ease: ease.enter });

  // line 4 — six tasks turn gold above one strip pair; the evolved strip doubles
  const turns = tl.channel('turns', 0);
  const doubled = tl.channel('doubled', 0);
  const six = tl.channel('six', 0);
  const sixLit = tl.channel('sixLit', 0);
  const twiceL = tl.channel('twiceL', 0);
  const l4 = voice.at(4);
  const build = tl.channel('build', 0);
  tl.tween(turns, 1, { at: l4 - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(build, 1, { at: l4 + 0.2, dur: voice.on(4, 'pays') - l4, ease: ease.linear });
  tl.tween(six, 1, { at: voice.on(4, 'six'), dur: 0.6, ease: ease.enter });
  tl.tween(sixLit, 1, { at: voice.on(4, 'newly'), dur: 0.9, ease: ease.linear });
  tl.tween(doubled, 1, { at: voice.on(4, 'twice'), dur: 1.4, ease: ease.linear });
  tl.tween(twiceL, 1, { at: voice.on(4, 'twice'), dur: 0.5, ease: ease.enter });

  // line 5 — the pair slides up over a stack of many equal thin pairs; the extra beads glow where it fell short
  const stack = tl.channel('stack', 0);
  const rows = tl.channel('rows', 0);
  const solvedL = tl.channel('solvedL', 0);
  const short = tl.channel('short', 0);
  tl.tween(six, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(twiceL, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(stack, 1, { at: voice.at(5) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(rows, 1, { at: voice.at(5) + 0.3, dur: 1.6, ease: ease.linear });
  tl.tween(solvedL, 1, { at: voice.on(5, 'both'), dur: 0.5, ease: ease.enter });
  tl.tween(short, 1, { at: voice.on(5, 'fell'), dur: 0.5, ease: ease.enter });

  // line 6 — everything collapses into 88 tasks, which sort into three piles
  const collapse = tl.channel('collapse', 0);
  const better = tl.channel('better', 0);
  const worse = tl.channel('worse', 0);
  const level = tl.channel('level', 0);
  tl.tween(collapse, 1, { at: voice.on(6, 'Across') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(better, 1, { at: voice.on(6, '36'), dur: 1.0, ease: ease.move });
  tl.tween(worse, 1, { at: voice.on(6, '9'), dur: 0.9, ease: ease.move });
  tl.tween(level, 1, { at: voice.on(6, 'rest') - 0.1, dur: 0.8, ease: ease.move });

  // line 7 — the clusters, drawn to scale: two grow a lot, one barely; then a run's installs and checks
  const setup = tl.channel('setup', 0);
  const mlGrow = tl.channel('mlGrow', 0);
  const dbGrow = tl.channel('dbGrow', 0);
  const saGrow = tl.channel('saGrow', 0);
  const mlL = tl.channel('mlL', 0);
  const dbL = tl.channel('dbL', 0);
  const runStrip = tl.channel('runStrip', 0);
  const inst = tl.channel('inst', 0);
  const chks = tl.channel('chks', 0);
  tl.tween(setup, 1, { at: voice.at(7) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(mlGrow, 1, { at: voice.on(7, 'machine'), dur: 1.3, ease: ease.move });
  tl.tween(mlL, 1, { at: voice.on(7, '15'), dur: 0.5, ease: ease.enter });
  tl.tween(dbGrow, 1, { at: voice.on(7, 'database'), dur: 1.3, ease: ease.move });
  tl.tween(dbL, 1, { at: voice.on(7, '14'), dur: 0.5, ease: ease.enter });
  tl.tween(saGrow, 1, { at: voice.after(7, '14') + 0.2, dur: 0.9, ease: ease.move });
  tl.tween(runStrip, 1, { at: voice.on(7, 'Their'), dur: 0.8, ease: ease.linear });
  tl.tween(inst, 1, { at: voice.on(7, 'installs'), dur: 0.5, ease: ease.enter });
  tl.tween(chks, 1, { at: voice.on(7, 'checking'), dur: 0.5, ease: ease.enter });

  // line 8 — the tasks the search used, lit; a second block held back behind frosted glass, and it stays shut
  const door = tl.channel('door', 0);
  const usedL = tl.channel('usedL', 0);
  const held = tl.channel('held', 0);
  const heldL = tl.channel('heldL', 0);
  const shut = tl.channel('shut', 0);
  tl.tween(door, 1, { at: voice.at(8) - 0.2, dur: 1.2, ease: ease.move });
  const wave = tl.channel('wave', 0);
  tl.tween(usedL, 1, { at: voice.on(8, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(wave, 1, { at: voice.on(8, 'search'), dur: 1.6, ease: ease.linear });
  tl.tween(held, 1, { at: voice.on(8, 'harder'), dur: 1.0, ease: ease.move });
  tl.tween(heldL, 1, { at: voice.on(8, 'tasks#2'), dur: 0.5, ease: ease.enter });
  tl.tween(shut, 1, { at: voice.on(8, 'never'), dur: 0.8, ease: ease.linear });

  return {
    tl, life, oldS, newS, rules, chk, rel, sweep, stuck, newDone,
    focus1, listBead, listDraw, contractL, listMove, tick1, tick2,
    tb, extra, pulse, tbDone, plain, dial, effort, score1, score2, gap,
    turns, build, doubled, six, sixLit, twiceL, stack, rows, solvedL, short,
    collapse, better, worse, level, setup, mlGrow, dbGrow, saGrow, mlL, dbL, runStrip, inst, chks,
    door, usedL, wave, held, heldL, shut,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const L = s.get(scene.life) * voice.duration;
  const tb = s.get(scene.tb);
  const turns = s.get(scene.turns);
  const collapse = s.get(scene.collapse);
  const setup = s.get(scene.setup);
  const door = s.get(scene.door);
  const focus1 = s.get(scene.focus1);
  const f1 = smooth(focus1);
  const tbu = smooth(tb);

  // ── phase A: the tag job (lines 0–1) ──
  const phaseA = 1 - span(tb, 0, 0.5);
  const oldY = 200;
  const newY0 = 410;
  const newY = lerp(newY0, 250, f1);
  const SP = 124;
  const BX = 340;
  const listB = smooth(s.get(scene.listBead));
  const oldBeads: BeadSpec[] = [
    { icon: 'act', p: clamp(s.get(scene.oldS) * 2) },
    { icon: 'shot', p: clamp(s.get(scene.oldS) * 2 - 0.6) },
  ];
  const oldCardX = BX + SP * 1 + 150;
  const newShift = listB * SP;
  const newBeads: BeadSpec[] = [
    { icon: 'act', p: clamp(s.get(scene.newS) * 2) },
    { icon: 'check', p: s.get(scene.chk), tint: GOOD },
    { icon: 'reload', p: s.get(scene.rel) },
  ];
  const newCardX = BX + newShift + SP * 2 + 150;
  const sweepU = s.get(scene.sweep);
  const stuck = s.get(scene.stuck);
  const listMove = smooth(s.get(scene.listMove));
  const listX = lerp(BX, newCardX - 30, listMove);
  const listY = newY + 170;

  // ── phase B: Terminal-Bench (lines 2–3) ──
  const phaseB = span(tb, 0.4, 1) * (1 - span(turns, 0, 0.5));
  const tOrigY = 250;
  const tEvoY = 430;
  const extra = s.get(scene.extra);
  const pulse = s.get(scene.pulse);
  const plainU = smooth(s.get(scene.plain));
  const effort = smooth(s.get(scene.effort));
  const dialO = s.get(scene.dial);
  const TSP = 50;
  const TBX = 320;
  const TR = 24;
  const origBeads: BeadSpec[] = [0, 1, 2].map(() => ({ icon: 'act', p: 1 }));
  const plainBeads: BeadSpec[] = [0, 1, 2].map(() => ({ icon: 'think', p: 1, glow: effort * 0.7 }));
  const evoBeads: BeadSpec[] = [
    ...[0, 1, 2].map(() => ({ icon: 'act' as BeadIcon, p: 1 })),
    ...Array.from({ length: SKILLS }, (_, k) => ({ icon: 'check' as BeadIcon, p: clamp(extra * (SKILLS + 1) - k), tint: GOOD, glow: bump(clamp(pulse * (SKILLS + 2) - k)) })),
  ];
  const DIAL_X = 948;

  // ── phase C: turns (lines 4–5) ──
  const phaseC = span(turns, 0.4, 1) * (1 - span(collapse, 0.3, 0.7));
  const doubled = s.get(scene.doubled);
  const stackU = smooth(s.get(scene.stack));
  const rowsU = s.get(scene.rows);
  const short = s.get(scene.short);
  const sixO = s.get(scene.six);
  const sixLit = s.get(scene.sixLit);
  const cOrigY = lerp(250, 172, stackU);
  const cEvoY = lerp(380, 206, stackU);
  const cR = lerp(18, 8, stackU);
  const build = s.get(scene.build);
  const evoTurnBeads: BeadSpec[] = Array.from({ length: 22 }, (_, i) => ({
    icon: i < 11 ? 'act' : i % 2 ? 'check' : 'reload',
    p: i < 11 ? clamp(build * 12 - i) : clamp(doubled * 11 - (i - 11)),
    tint: i >= 11 && i % 2 ? GOOD : undefined,
    glow: i >= 11 ? short * (0.6 + 0.4 * Math.sin(L * 3 + i)) : 0,
  }));
  const origTurnBeads: BeadSpec[] = Array.from({ length: 11 }, (_, i) => ({ icon: 'act', p: clamp(build * 12 - i) }));

  // ── phase D: the 88 tasks and their piles (line 6) ──
  const better = smooth(s.get(scene.better));
  const worse = smooth(s.get(scene.worse));
  const level = smooth(s.get(scene.level));
  const phaseD = span(collapse, 0.3, 0.8) * (1 - span(setup, 0, 0.6));
  const squares: ReactElement[] = [];
  if (phaseD > 0.01) {
    for (let i = 0; i < 88; i++) {
      const { g, k } = PILES[i];
      const [gx, gy] = gridXY88(i);
      const u = g === 0 ? better : g === 2 ? worse : level;
      const [px, py] = pileXY(g, k);
      // fly on an arc
      const x = lerp(gx, px, u);
      const y = lerp(gy, py, u) - Math.sin(Math.PI * u) * 60;
      const color = u > 0.5 ? (g === 0 ? GOOD : g === 2 ? BAD : '#6d6760') : '#8a8279';
      const sz = lerp(30, SQ, u);
      squares.push(<rect key={i} x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} rx={5} fill={color} opacity={0.95} />);
    }
  }
  const topOf = (n: number) => PILE_BASE - Math.ceil(n / 6) * SQP - 10;

  // ── phase E: the clusters, to scale (line 7) ──
  const phaseE = span(setup, 0.3, 1) * (1 - span(door, 0, 0.5));
  const inst = s.get(scene.inst);
  const chks = s.get(scene.chks);
  const runStrip = s.get(scene.runStrip);
  const clusters = [
    { y: 150, label: 'machine learning + science', from: 60.1, to: 74.9, g: smooth(s.get(scene.mlGrow)), tag: 'about +15', l: s.get(scene.mlL), quiet: false },
    { y: 238, label: 'databases', from: 83.9, to: 97.8, g: smooth(s.get(scene.dbGrow)), tag: 'about +14', l: s.get(scene.dbL), quiet: false },
    { y: 326, label: 'system administration', from: 92, to: 98, g: smooth(s.get(scene.saGrow)), tag: 'barely moved', l: smooth(s.get(scene.saGrow)), quiet: true },
  ];

  // ── phase F: the tasks the search used, and the ones held back (line 8) ──
  const phaseF = span(door, 0.3, 1);
  const heldU = smooth(s.get(scene.held));
  const shut = s.get(scene.shut);
  const wave = s.get(scene.wave);

  const ownerS = 0.62;

  return (
    <g>
      <Defs id={ID} />

      {/* ── A: the tag job ── */}
      {phaseA > 0.01 && (
        <g opacity={phaseA}>
          <g opacity={1 - f1}>
            <Owner x={185} y={oldY + 12} s={ownerS} cards={5} o={s.get(scene.oldS)} life={L} />
            <Strip x0={BX} y={oldY} beads={oldBeads} sp={SP} r={34} color={OLD_BEAD} t={L} />
            <Patient id={ID} x={oldCardX} y={oldY} s={0.4} o={s.get(scene.oldS)} chip={1} />
            <Stamp x={oldCardX + 150} y={oldY} kind="DONE" p={clamp(s.get(scene.oldS) * 2 - 1)} size={30} rot={-8} />
            <Label x={BX - 40} y={oldY - 100} text="old: screenshot, stop" size={28} anchor="start" color={DIM} o={s.get(scene.rules)} />
          </g>
          <Owner x={185} y={newY + 12} s={ownerS} cards={7} o={s.get(scene.newS)} life={L} />
          <Strip x0={BX + newShift} y={newY} beads={newBeads} sp={SP} r={34} t={L} />
          {listB > 0.01 && <Bead id={ID} x={BX} y={newY} r={34} icon="list" p={listB} tint={'#fbf6e8'} />}
          <Patient id={ID} x={newCardX} y={newY} s={0.4} o={s.get(scene.newS)} chip={1} chipGlow={stuck} />
          {sweepU > 0.01 && sweepU < 0.99 && (
            <g>
              <rect x={newCardX - 60} y={newY - 76 + sweepU * 140} width={120} height={12} fill="#ffffff" opacity={0.6 * bump(sweepU)} />
              <ReloadArrow x={newCardX} y={newY - 18} r={32} w={6} rot={sweepU * 360} o={bump(sweepU)} />
            </g>
          )}
          <Label x={newCardX} y={newY + 104} text="stuck" size={28} color={GOOD} o={stuck} />
          <Stamp x={newCardX + 150} y={newY} kind="DONE" p={s.get(scene.newDone)} size={30} rot={-8} />
          <Label x={BX - 40} y={newY - 100} text="new: reload, confirm, stop" size={28} anchor="start" color={INK} o={s.get(scene.rules) * (1 - f1)} />
          <Label x={BX - 40} y={newY - 100} text="evolved" size={28} anchor="start" color={INK} o={f1} />
          <Checklist x={listX} y={listY} o={s.get(scene.listDraw) > 0.01 ? 1 : 0} draw={s.get(scene.listDraw)} ticks={[s.get(scene.tick1), s.get(scene.tick2)]} />
          <Label x={listX + 140} y={listY - 20} text="acceptance contract" size={28} anchor="start" color={GOLD} o={s.get(scene.contractL) * (1 - listMove)} />
          <Example x={listX + 140} y={listY + 16} anchor="start" o={s.get(scene.contractL) * (1 - listMove)} text="made-up wording" />
          {listMove > 0.01 && <Label x={listX} y={listY + 76} text="acceptance contract" size={22} color={GOLD} o={listMove} />}
        </g>
      )}

      {/* ── B: Terminal-Bench, then the plain harness with its effort turned higher ── */}
      {phaseB > 0.01 && (
        <g opacity={phaseB}>
          <Label x={640} y={64} text="Terminal-Bench" size={32} weight={700} o={1} />
          <Example x={640} y={100} o={1} text="a sketch, not a run" />
          <Owner x={185} y={tOrigY + 12} s={ownerS} cards={5} o={1 - plainU} life={L} />
          <Owner x={185} y={tOrigY + 12} s={ownerS} cards={3} o={plainU} life={L} />
          <Strip x0={TBX} y={tOrigY} beads={origBeads} sp={TSP} r={TR} color={OLD_BEAD} t={L} o={1 - plainU} />
          <Strip x0={TBX} y={tOrigY} beads={plainBeads} sp={TSP} r={lerp(TR, TR + 6, effort)} color="#c9b89a" t={L} o={plainU} />
          <Stamp x={TBX + 2 * TSP + 76} y={tOrigY} kind="DONE" p={1} size={24} rot={-8} />
          <Strip x0={TBX} y={tEvoY} beads={evoBeads} sp={TSP} r={TR} t={L} />
          <Stamp x={TBX + (2 + SKILLS) * TSP + 80} y={tEvoY} kind="DONE" p={s.get(scene.tbDone)} size={24} rot={-8} />
          <Label x={TBX - 40} y={tOrigY - 62} text="original" size={28} anchor="start" color={DIM} o={1 - plainU} />
          <Label x={TBX - 40} y={tOrigY - 62} text={effort > 0.4 ? 'plain harness: higher effort' : 'plain harness'} size={28} anchor="start" color="#e3d3b4" o={plainU} />
          <Label x={TBX - 40} y={tEvoY - 62} text={dialO > 0.5 ? 'evolved: high effort' : 'evolved'} size={28} anchor="start" />
          <Label x={TBX + 6 * TSP} y={tEvoY + 52} text={`${SKILLS} added skills`} size={28} color={GOOD} o={span(extra, 0.3, 0.8)} />
          <Dial x={DIAL_X} y={tOrigY + 14} u={lerp(0.6, 0.95, effort)} o={dialO} />
          <Dial x={DIAL_X} y={tEvoY + 14} u={0.6} o={dialO} />
          <Label x={DIAL_X} y={tOrigY - 92} text="effort" size={28} color={GOLD} o={dialO} />
          <Label x={DIAL_X} y={tOrigY - 62} text="how long it thinks" size={22} color={DIM} o={dialO} />
          <Label x={1236} y={tOrigY + 2} text="78.0%" size={60} weight={800} color={DIM} anchor="end" o={s.get(scene.score1)} />
          <Label x={1236} y={tEvoY + 2} text="83.2%" size={60} weight={800} color={INK} anchor="end" o={s.get(scene.score2)} />
          <Label x={1154} y={(tOrigY + tEvoY) / 2 + 4} text="about 5 points" size={26} color={GOLD} o={s.get(scene.gap)} />
        </g>
      )}

      {/* ── C: turns on the six newly solved tasks, then the many already solved ── */}
      {phaseC > 0.01 && (
        <g opacity={phaseC}>
          {sixO > 0.01 &&
            Array.from({ length: 6 }, (_, i) => (
              <Tile key={i} id={ID} x={640 + (i - 2.5) * 62} y={128} size={48} lit={clamp(sixLit * 7 - i)} glow={bump(clamp(sixLit * 7 - i)) * 0.8} o={sixO} />
            ))}
          <Label x={640} y={70} text="6 newly solved tasks" size={30} color={GOLD} o={sixO} />
          <Owner x={118} y={cOrigY + 10} s={0.5} cards={5} o={1 - stackU} life={L} />
          <Owner x={118} y={cEvoY + 10} s={0.5} cards={7} o={1 - stackU} life={L} />
          <Label x={TX0 - cR} y={cOrigY - 44} text="original" size={28} anchor="start" color={DIM} o={1 - stackU} />
          <Label x={TX0 - cR} y={cEvoY - 44} text="evolved" size={28} anchor="start" o={1 - stackU} />
          <Label x={TX0 - 30} y={cOrigY} text="original" size={20} anchor="end" color={DIM} o={stackU} />
          <Label x={TX0 - 30} y={cEvoY} text="evolved" size={20} anchor="end" o={stackU} />
          <Strip x0={TX0} y={cOrigY} beads={origTurnBeads} sp={TURN} r={cR} color={OLD_BEAD} t={L} />
          <Strip x0={TX0} y={cEvoY} beads={evoTurnBeads} sp={TURN} r={cR} t={L} />
          <Label x={TX0 + 16 * TURN} y={cEvoY + 52} text="about twice the turns" size={28} color={GOLD} o={s.get(scene.twiceL)} />
          {/* the tasks both already solved: many near-equal thin pairs */}
          {rowsU > 0.01 &&
            Array.from({ length: STACK_N }, (_, i) => {
              const u = clamp(rowsU * 2 - i / STACK_N);
              if (u <= 0.01) return null;
              const y = STACK_Y0 + i * STACK_PITCH;
              return (
                <g key={i} opacity={u}>
                  <line x1={TX0} y1={y} x2={TX0 + 12 * TURN * u} y2={y} stroke={OLD_BEAD} strokeWidth={1.1} opacity={0.7} />
                  <line x1={TX0} y1={y + 1.5} x2={TX0 + 12.5 * TURN * u} y2={y + 1.5} stroke={BEAD} strokeWidth={1.1} opacity={0.85} />
                </g>
              );
            })}
          <Label x={TX0 + 13 * TURN + 40} y={STACK_Y0 + 100} text="tasks both" size={30} anchor="start" o={s.get(scene.solvedL)} />
          <Label x={TX0 + 13 * TURN + 40} y={STACK_Y0 + 138} text="already solved" size={30} anchor="start" o={s.get(scene.solvedL)} />
          <Label x={TX0 + 16.5 * TURN} y={cEvoY + 30} text="where it fell short" size={22} color={GOLD} o={short} />
        </g>
      )}

      {/* ── D: 88 tasks sort into three piles ── */}
      {phaseD > 0.01 && (
        <g opacity={phaseD}>
          {squares}
          <Label x={PILE_X[0]} y={topOf(IMPROVED) - 80} text="36" size={84} weight={800} color={GOOD} o={better} />
          <Label x={PILE_X[0]} y={topOf(IMPROVED) - 14} text="better" size={28} color={GOOD} o={better} />
          <Label x={PILE_X[2]} y={topOf(WORSE) - 80} text="9" size={84} weight={800} color={BAD} o={worse} />
          <Label x={PILE_X[2]} y={topOf(WORSE) - 14} text="worse" size={28} color={BAD} o={worse} />
          <Label x={PILE_X[1]} y={PILE_BASE + 46} text="level" size={28} color={DIM} o={level} />
          <Label x={640} y={78} text="88 tasks measured both ways" size={30} o={1} />
        </g>
      )}

      {/* ── E: the clusters, to scale, and what their runs spend time on ── */}
      {phaseE > 0.01 && (
        <g opacity={phaseE}>
          {clusters.map((c, k) => {
            const u = clamp(setup * 2.2 - k * 0.4);
            const v = lerp(c.from, c.to, c.g);
            const h = 40;
            return (
              <g key={k} opacity={u * (c.quiet ? 0.75 : 1)}>
                <Label x={BAR_X0 - 24} y={c.y} text={c.label} size={26} anchor="end" color={c.quiet ? DIM : INK} />
                <rect x={BAR_X0} y={c.y - h / 2} width={c.from * BAR_K} height={h} rx={6} fill={OLD_BEAD} opacity={0.55} />
                {c.g > 0.01 && <rect x={BAR_X0 + c.from * BAR_K - 2} y={c.y - h / 2} width={(v - c.from) * BAR_K + 2} height={h} rx={6} fill={c.quiet ? '#7fae92' : GOOD} />}
                {c.g > 0.01 && c.g < 0.99 && !c.quiet && <circle cx={BAR_X0 + v * BAR_K} cy={c.y} r={26} fill={`url(#${ID}-okglow)`} />}
                <Label x={BAR_X0 + v * BAR_K + 18} y={c.y} text={c.tag} size={c.quiet ? 24 : 30} weight={c.quiet ? 600 : 800} anchor="start" color={c.quiet ? DIM : GOOD} o={c.l} />
              </g>
            );
          })}
          <line x1={BAR_X0} y1={110} x2={BAR_X0} y2={366} stroke={DIM} strokeWidth={2} opacity={0.6 * clamp(setup * 2)} />
          <Label x={BAR_X0 + 30 * BAR_K} y={150} text="original" size={22} color="#e8edf3" o={clamp(setup * 2)} />
          {/* one run of such a task: installs and checks, around one act */}
          {runStrip > 0.01 && (
            <g opacity={runStrip}>
              <Strip
                x0={RUN_X}
                y={RUN_Y}
                beads={[
                  { icon: 'install', p: clamp(runStrip * 6), tint: GOLD, glow: inst * 0.8 },
                  { icon: 'install', p: clamp(runStrip * 6 - 1), tint: GOLD, glow: inst * 0.8 },
                  { icon: 'act', p: clamp(runStrip * 6 - 2) },
                  { icon: 'check', p: clamp(runStrip * 6 - 3), tint: GOOD, glow: chks * 0.8 },
                  { icon: 'check', p: clamp(runStrip * 6 - 4), tint: GOOD, glow: chks * 0.8 },
                ]}
                sp={92}
                r={26}
                t={L}
              />
              <Label x={RUN_X + 46} y={RUN_Y - 52} text="install" size={26} color={GOLD} />
              <Label x={RUN_X + 2 * 92} y={RUN_Y - 52} text="act" size={26} color={BEAD} />
              <Label x={RUN_X + 3.5 * 92} y={RUN_Y - 52} text="check" size={26} color={GOOD} />
            </g>
          )}
        </g>
      )}

      {/* ── F: the tasks the search used, and a block held back behind frosted glass ── */}
      {phaseF > 0.01 && (
        <g opacity={phaseF}>
          {Array.from({ length: 30 }, (_, i) => {
            const [x, y] = [USED.x + (i % 6) * UP, USED.y + Math.floor(i / 6) * UP];
            const d = ((i % 6) + Math.floor(i / 6)) / 9;
            const u = clamp(phaseF * 2.4 - d);
            const lit = UNSOLVED.has(i) ? 0 : 1;
            return <Tile key={i} id={ID} x={x} y={y} size={54} lit={lit} o={u} glow={lit * bump(clamp(wave * 1.6 - d * 0.6)) * 0.9} />;
          })}
          <Label x={USED.x + 2.5 * UP} y={USED.y - 64} text="tasks the search used" size={30} o={s.get(scene.usedL)} />
          <Owner x={640} y={452} s={0.5} cards={7} o={1} life={L} />
          {heldU > 0.01 && (
            <g opacity={heldU} transform={`translate(${(1 - heldU) * 60} 0)`}>
              {Array.from({ length: 20 }, (_, i) => (
                <Tile key={i} id={ID} x={HELD.x + (i % 5) * UP} y={HELD.y + Math.floor(i / 5) * UP} size={54} lit={0} o={0.8} />
              ))}
              {/* the frosted glass in front of them */}
              <rect x={HELD.x - 56} y={HELD.y - 56} width={4 * UP + 112} height={3 * UP + 112} rx={18} fill={ICE} opacity={0.2 + 0.08 * bump(shut)} />
              <rect x={HELD.x - 56} y={HELD.y - 56} width={4 * UP + 112} height={3 * UP + 112} rx={18} fill="none" stroke={ICE} strokeWidth={2.5} opacity={0.7} />
              {FROST.map(([fx, fy, fr], i) => (
                <circle key={i} cx={HELD.x - 56 + fx * 1.15} cy={HELD.y - 56 + fy * 1.13} r={fr} fill="#ffffff" opacity={0.28} />
              ))}
              {[0, 1, 2].map((k) => (
                <line key={k} x1={HELD.x - 20 + k * 100} y1={HELD.y + 230} x2={HELD.x + 70 + k * 100} y2={HELD.y - 36} stroke="#ffffff" strokeWidth={12} opacity={0.08} strokeLinecap="round" />
              ))}
              <Label x={HELD.x + 2 * UP} y={HELD.y - 92} text="held back, never seen" size={30} color={ICE} o={s.get(scene.heldL)} />
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
