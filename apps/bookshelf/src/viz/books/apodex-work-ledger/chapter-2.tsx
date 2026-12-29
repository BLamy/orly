// The Work Ledger, chapter 2: the board folds into a column of work items that fan out through a dashed spawn-guard
// ring, with its free-slot counter and token jar, into four specialist sessions; a busy session queues, a failed worker
// hands its slot back, a full session turns work away, and the ring is finally taken away to show what still holds.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAD,
  CODE_READER,
  CastDefs,
  CheckMark,
  Coordinator,
  CRIMSON_LIT,
  CrossMark,
  DIM,
  GOLD,
  GUARD,
  GuardRing,
  INK,
  ItemTab,
  MONO,
  OK,
  PAPER,
  PUBLISHER,
  PaperCard,
  RESEARCHER,
  ROLES,
  SLATE,
  SLATE_LIT,
  SessionCard,
  Tag,
  Txt,
  VERIFIER,
  clamp,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'apodex-work-ledger-2';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const N = 8;
const IDS = Array.from({ length: N }, (_, i) => `t${i + 1}`);
const COL = (i: number) => ({ x: 150, y: 196 + i * 44 });
const RC = { x: 620, y: 336, r: 170 };
const SLOT = (k: number) => ({ x: RC.x - 76 + k * 76, y: RC.y });
const WAIT = (j: number) => ({ x: 380, y: 256 + j * 44 });
const CARD = { x: 980, w: 246, h: 64 };
const CY = (k: number) => 186 + k * 92;
const DOCK = (k: number) => ({ x: 912, y: CY(k) });
const TRAY = (k: number) => ({ x: 838, y: CY(k) });
const JAR = { x: RC.x, y: RC.y + 80, w: 84, h: 56 };
// where chapter 1 left the board: rows at y 222 + 60 i, 410 wide at x 60
const ROW_FROM = (i: number) => ({ x: 265, y: 222 + i * 60 });

type Pt = { x: number; y: number };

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

  const pos: ChannelRef<Pt>[] = IDS.map((_, i) => tl.channel<Pt>(`pos${i}`, COL(i)));
  const go = (i: number, to: Pt, at: number, dur = 0.8, e = ease.move) => tl.tween(pos[i], to, { at, dur, ease: e });
  /** a hop over something: up to a waypoint, then down to the target */
  const hop = (i: number, via: Pt, to: Pt, at: number, dur = 1.1) => {
    go(i, via, at, dur * 0.5, ease.enter);
    go(i, to, at + dur * 0.5, dur * 0.5, ease.move);
  };

  // line 0: the board folds into a column; four items leave together
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: 0.2, dur: 1.3, ease: ease.move });
  const extra = tl.channel('extra', 0);
  tl.tween(extra, 1, { at: 1.1, dur: 0.9, ease: ease.linear });
  const colLabel = tl.channel('colLabel', 0);
  tl.tween(colLabel, 1, { at: 1.4, dur: 0.5, ease: ease.enter });
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(0, 'independent'), dur: 0.4, ease: ease.enter });
  tl.tween(pick, 0, { at: voice.at(1) + 0.6, dur: 0.5, ease: ease.move });
  for (let i = 0; i < 4; i++) go(i, { x: 400, y: COL(i).y }, voice.on(0, 'leave') - 0.1 + i * 0.03, 1.0);
  for (let i = 0; i < 4; i++) go(i, COL(i), voice.at(1), 0.9);

  // line 1: four persistent sessions, each with a tray for serial work
  const coordName = tl.channel('coordName', 1);
  tl.tween(coordName, 0, { at: voice.end(1), dur: 0.6, ease: ease.move });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(1, 'registers'), dur: 1.6, ease: ease.linear });
  const sessLabel = tl.channel('sessLabel', 0);
  tl.tween(sessLabel, 1, { at: voice.on(1, 'specialist'), dur: 0.5, ease: ease.enter });
  tl.tween(sessLabel, 0, { at: voice.on(2, 'checks'), dur: 0.5, ease: ease.move });
  const trays = tl.channel('trays', 0);
  tl.tween(trays, 1, { at: voice.on(1, 'serial stream') - 0.05, dur: 0.6, ease: ease.enter });
  const oneAtATime = tl.channel('oneAtATime', 0);
  tl.tween(oneAtATime, 1, { at: voice.on(1, 'serial stream'), dur: 0.5, ease: ease.enter });
  tl.tween(oneAtATime, 0, { at: voice.on(2, 'checks'), dur: 0.5, ease: ease.move });

  // line 2: the spawn guard
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(2, 'spawn guard') - 0.05, dur: 1.0, ease: ease.draw });
  const ringLabel = tl.channel('ringLabel', 0);
  tl.tween(ringLabel, 1, { at: voice.on(2, 'spawn guard'), dur: 0.5, ease: ease.enter });
  const attached = tl.channel('attached', 0);
  tl.tween(attached, 1, { at: voice.on(2, 'attached') - 0.05, dur: 0.5, ease: ease.pop });
  go(0, { x: RC.x - RC.r + 58, y: RC.y - 62 }, voice.on(2, 'checks') - 0.1, 0.9);
  const depth = tl.channel('depth', 0);
  tl.tween(depth, 1, { at: voice.on(2, 'nesting depth') - 0.05, dur: 0.5, ease: ease.pop });
  const depthNote = tl.channel('depthNote', 0);
  tl.tween(depthNote, 1, { at: voice.on(2, 'depth') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(depthNote, 0, { at: voice.on(3, 'semaphore'), dur: 0.5, ease: ease.move });
  const jar = tl.channel('jar', 0);
  tl.tween(jar, 1, { at: voice.on(2, 'reserves') - 0.05, dur: 0.5, ease: ease.enter });
  const level = tl.channel('level', 1);
  const tok: ChannelRef<number>[] = IDS.map((_, i) => tl.channel(`tok${i}`, 0)); // 0 none, 1 held
  const reserve = (i: number, at: number) => {
    tl.tween(tok[i], 1, { at, dur: 0.6, ease: ease.move });
  };
  reserve(0, voice.on(2, 'token budget') - 0.1);
  tl.tween(level, 0.82, { at: voice.on(2, 'token budget') - 0.1, dur: 0.6, ease: ease.move });

  // line 3: the semaphore and its three slots; extra work waits
  tl.tween(depth, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  const slots = tl.channel('slots', 0);
  tl.tween(slots, 1, { at: voice.on(3, 'semaphore') - 0.05, dur: 0.7, ease: ease.pop });
  const semLabel = tl.channel('semLabel', 0);
  tl.tween(semLabel, 1, { at: voice.on(3, 'semaphore'), dur: 0.5, ease: ease.enter });
  tl.tween(semLabel, 0, { at: voice.on(4, 'defaults'), dur: 0.5, ease: ease.move });
  const busy = tl.channel('busy', 0);
  const admit = [voice.on(3, 'only'), voice.on(3, 'many'), voice.on(3, 'run at')];
  admit.forEach((at, k) => {
    if (k > 0) go(k, { x: RC.x - RC.r - 10, y: RC.y }, at - 0.35, 0.5, ease.enter);
    go(k, SLOT(k), at + (k > 0 ? 0.15 : 0), k > 0 ? 0.5 : 0.6);
    tl.tween(busy, k + 1, { at: at + 0.4, dur: 0.25, ease: ease.enter });
  });
  reserve(1, admit[1] + 0.2);
  reserve(2, admit[2] + 0.2);
  tl.tween(level, 0.64, { at: admit[1] + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(level, 0.46, { at: admit[2] + 0.2, dur: 0.5, ease: ease.move });
  const qAt = voice.on(3, 'Extra work queues') - 0.05;
  for (let j = 0; j < 5; j++) go(3 + j, WAIT(j), qAt + j * 0.12, 0.8);
  tl.tween(colLabel, 0, { at: qAt, dur: 0.5, ease: ease.move });
  const waitLabel = tl.channel('waitLabel', 0);
  tl.tween(waitLabel, 1, { at: voice.on(3, 'queues'), dur: 0.5, ease: ease.enter });
  tl.tween(waitLabel, 0, { at: voice.on(4, 'Admitted'), dur: 0.5, ease: ease.move });

  // line 4: three admitted items run, one per specialist
  const runAt = voice.on(4, 'run together') - 0.1;
  for (let k = 0; k < 3; k++) go(k, DOCK(k), runAt + k * 0.12, 1.0);
  const lit: ChannelRef<number>[] = ROLES.map((_, k) => tl.channel(`lit${k}`, 0));
  for (let k = 0; k < 3; k++) tl.tween(lit[k], 1, { at: runAt + 0.9 + k * 0.12, dur: 0.4, ease: ease.enter });
  const busyLabel = tl.channel('busyLabel', 0);
  tl.tween(busyLabel, 1, { at: voice.on(4, 'parallel limit'), dur: 0.5, ease: ease.enter });
  const defLabel = tl.channel('defLabel', 0);
  tl.tween(defLabel, 1, { at: voice.on(4, 'defaults to three') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(defLabel, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: voice.on(4, 'its own'), dur: 1.2, ease: ease.linear });

  // line 5: t5 for the researcher waits behind t1
  hop(4, { x: 760, y: 96 }, TRAY(0), voice.on(5, 'already busy') - 0.4, 1.4);
  const fifo = tl.channel('fifo', 0);
  tl.tween(fifo, 1, { at: voice.on(5, 'first in') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fifo, 0, { at: voice.at(6) + 1.0, dur: 0.5, ease: ease.move });
  for (let j = 1; j < 5; j++) if (j !== 1) go(3 + j, WAIT(j - 1), voice.on(5, 'already busy') + 0.4 + j * 0.06, 0.6);
  // the line closes up: t4 t6 t7 t8 (t5 left it)

  // line 6: code-reader fails, hands back its slot and tokens; t4 steps in
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: voice.on(6, 'failed') - 0.05, dur: 0.4, ease: ease.pop });
  const back = tl.channel('back', 0); // the reservation travelling back into the ring
  tl.tween(back, 1, { at: voice.on(6, 'returns'), dur: 1.0, ease: ease.move });
  tl.tween(busy, 2, { at: voice.on(6, 'returns') + 0.9, dur: 0.25, ease: ease.enter });
  tl.tween(level, 0.64, { at: voice.on(6, 'returns') + 0.9, dur: 0.5, ease: ease.move });
  tl.tween(tok[1], 0, { at: voice.on(6, 'returns'), dur: 0.2, ease: ease.move });
  tl.tween(lit[1], 0, { at: voice.on(6, 'returns') + 0.4, dur: 0.6, ease: ease.move });
  const t2out = tl.channel('t2out', 0);
  tl.tween(t2out, 1, { at: voice.on(6, 'returns') + 0.2, dur: 0.6, ease: ease.move });
  const finallyTag = tl.channel('finallyTag', 0);
  tl.tween(finallyTag, 1, { at: voice.on(6, 'finally') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(finallyTag, 0, { at: voice.at(7) + 0.6, dur: 0.5, ease: ease.move });
  const stepIn = voice.on(6, 'one exception') - 0.05;
  go(3, { x: RC.x - RC.r - 10, y: RC.y }, stepIn, 0.45, ease.enter);
  go(3, SLOT(1), stepIn + 0.45, 0.5);
  tl.tween(busy, 3, { at: stepIn + 0.8, dur: 0.25, ease: ease.enter });
  reserve(3, stepIn + 0.7);
  tl.tween(level, 0.46, { at: stepIn + 0.7, dur: 0.5, ease: ease.move });
  for (let j = 2; j < 5; j++) go(3 + j, WAIT(j - 2), stepIn + 0.4 + j * 0.06, 0.6);
  tl.tween(fail, 0, { at: voice.at(7) + 0.4, dur: 0.6, ease: ease.move });

  // line 7: the researcher reaches five tasks and stops taking new ones
  const pips = tl.channel('pips', 0);
  const pipAt = [voice.on(7, 'Persistent'), voice.on(7, 'stop'), voice.on(7, 'new assignments'), voice.on(7, 'after'), voice.on(7, 'five') - 0.05];
  pipAt.forEach((at, k) => tl.tween(pips, k + 1, { at, dur: 0.25, ease: ease.enter }));
  const full = tl.channel('full', 0);
  tl.tween(full, 1, { at: voice.after(7, 'tasks') - 0.1, dur: 0.5, ease: ease.pop });
  const stale = tl.channel('stale', 0);
  tl.tween(stale, 1, { at: voice.on(7, 'stale history') - 0.05, dur: 0.6, ease: ease.enter });
  // t6 heads for the researcher and is turned back to the line
  const t6 = 5;
  go(t6, { x: 790, y: 120 }, voice.on(7, 'dominate') - 0.4, 0.8, ease.move);
  go(t6, WAIT(0), voice.on(7, 'fresh') + 0.25, 0.8, ease.move);
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: voice.on(7, 'fresh') - 0.05, dur: 0.3, ease: ease.pop });
  tl.tween(bounce, 0, { at: voice.after(7, 'work') + 0.5, dur: 0.4, ease: ease.move });

  // line 8: work flows; then with a guard, and without one
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.at(8), dur: 2.2, ease: ease.linear });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(8, 'With a guard') - 0.1, dur: 1.2, ease: ease.move });
  const chipsL = tl.channel('chipsL', 0);
  tl.tween(chipsL, 1, { at: voice.on(8, 'depth') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(chipsL, 2, { at: voice.on(8, 'tokens') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(chipsL, 3, { at: voice.on(8, 'parallelism') - 0.05, dur: 0.35, ease: ease.enter });
  const without = tl.channel('without', 0);
  tl.tween(without, 1, { at: voice.on(8, 'Without one') - 0.05, dur: 0.5, ease: ease.enter });
  const erase = tl.channel('erase', 0);
  tl.tween(erase, 1, { at: voice.on(8, 'Without one') + 0.2, dur: 1.0, ease: ease.move });
  const chipsR = tl.channel('chipsR', 0);
  tl.tween(chipsR, 1, { at: voice.on(8, 'depth#2') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(chipsR, 2, { at: voice.on(8, 'five-task cap') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(chipsR, 3, { at: voice.on(8, 'turn limit') - 0.05, dur: 0.35, ease: ease.enter });
  const noShared = tl.channel('noShared', 0);
  tl.tween(noShared, 1, { at: voice.on(8, 'only') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, clock, coordName, pos, fold, extra, colLabel, pick, cards, sessLabel, trays, oneAtATime, ring, ringLabel, attached, depth,
    depthNote, jar, level, tok, slots, semLabel, busy, waitLabel, lit, busyLabel, defLabel, own, fifo, fail, back, t2out,
    finallyTag, pips, full, stale, bounce, flow, split, chipsL, without, erase, chipsR, noShared,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
function TokenBar({ x, y, w = 44, opacity = 1 }: { x: number; y: number; w?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 5} width={w} height={10} rx={5} fill={GOLD} />
      <rect x={x - w / 2} y={y - 5} width={w} height={4} rx={2} fill="#fff4c4" opacity={0.6} />
    </g>
  );
}

function Fan({ s, op, cardOp }: { s: SceneState; op: number; cardOp: number }) {
  if (op <= 0.01 && cardOp <= 0.01) return null;
  const t = s.get(scene.clock);
  const fold = smooth(s.get(scene.fold));
  const extra = s.get(scene.extra);
  const cards = s.get(scene.cards);
  const trays = s.get(scene.trays);
  const ring = s.get(scene.ring);
  const slots = s.get(scene.slots);
  const jar = s.get(scene.jar);
  const level = s.get(scene.level);
  const busy = s.get(scene.busy);
  const depth = s.get(scene.depth);
  const pick = s.get(scene.pick);
  const fail = s.get(scene.fail);
  const back = s.get(scene.back);
  const t2out = s.get(scene.t2out);
  const pips = s.get(scene.pips);
  const full = s.get(scene.full);
  const stale = s.get(scene.stale);
  const bounce = s.get(scene.bounce);
  const flow = s.get(scene.flow);
  const own = s.get(scene.own);
  const ringOn = ring > 0.01;

  // the lanes of the fan: column → ring → each session
  const lanes: string[] = [];
  if (cards > 0.01) {
    for (let k = 0; k < 4; k++) {
      const a = ringOn ? { x: RC.x + RC.r - 6, y: RC.y } : { x: 460, y: RC.y };
      lanes.push(`M${a.x},${a.y} C${a.x + 60},${a.y} ${TRAY(k).x - 70},${CY(k)} ${TRAY(k).x - 34},${CY(k)}`);
    }
  }
  const dashOff = -t * 30 - flow * 300;

  return (
    <g>
    <g opacity={op}>
      {/* where chapter 1 left the board, folding into the column */}
      {fold < 0.99 && <PaperCard p={P} x={lerp(60, 110, fold)} y={lerp(112, 170, fold)} w={lerp(410, 80, fold)} h={lerp(388, 330, fold)} opacity={1 - fold} />}

      {/* lanes */}
      {lanes.map((d, k) => (
        <g key={k} opacity={stag(cards, k)}>
          <path d={d} fill="none" stroke={ROLES[k].color} strokeOpacity={0.35} strokeWidth={3} />
          <path d={d} fill="none" stroke={ROLES[k].lit} strokeOpacity={0.55 + 0.45 * flow * (1 - flow) * 4} strokeWidth={3} strokeDasharray="6 22" strokeDashoffset={dashOff} />
        </g>
      ))}
      {ringOn && (
        <path d={`M200,${RC.y} L${RC.x - RC.r},${RC.y}`} fill="none" stroke={GUARD} strokeOpacity={0.4} strokeWidth={3} strokeDasharray="6 22" strokeDashoffset={dashOff} opacity={ring} />
      )}

      {/* the spawn guard ring with its slot counter and token jar */}
      <GuardRing x={RC.x} y={RC.y} r={RC.r} turn={t * 12} draw={ring} opacity={ring > 0 ? 1 : 0} plug={s.get(scene.attached)} />
      {slots > 0.01 &&
        [0, 1, 2].map((k) => {
          const p = SLOT(k);
          const on = clamp(busy - k);
          return (
            <g key={k} opacity={clamp(slots * 1.3)} transform={`translate(${p.x} ${p.y}) scale(${0.6 + 0.4 * slots})`}>
              <rect x={-38} y={-26} width={76} height={52} rx={14} fill={GUARD} opacity={0.1 + 0.25 * on} />
              <rect x={-38} y={-26} width={76} height={52} rx={14} fill="none" stroke={GUARD} strokeWidth={2.5} strokeOpacity={0.5 + 0.5 * on} />
            </g>
          );
        })}
      {slots > 0.01 && (
        <Txt x={RC.x} y={RC.y - 82} size={34} weight={800} color={GUARD} opacity={slots}>
          {`${Math.round(busy)} of 3 busy`}
        </Txt>
      )}
      {depth > 0.01 && (
        <g opacity={clamp(depth)}>
          <Txt x={RC.x + 10} y={RC.y - 80} size={32} weight={800} color={INK}>
            depth 1
          </Txt>
          <CheckMark x={RC.x + 92} y={RC.y - 92} s={24} />
        </g>
      )}
      {jar > 0.01 && (
        <g opacity={jar}>
          <rect x={JAR.x - JAR.w / 2} y={JAR.y - JAR.h / 2} width={JAR.w} height={JAR.h} rx={10} fill="none" stroke={GOLD} strokeWidth={2.5} />
          <rect x={JAR.x - JAR.w / 2 + 5} y={JAR.y + JAR.h / 2 - 5 - (JAR.h - 10) * level} width={JAR.w - 10} height={(JAR.h - 10) * level} rx={6} fill={GOLD} opacity={0.8} />
          {Array.from({ length: Math.round(level * 6) }, (_, k) => (
            <line key={k} x1={JAR.x - JAR.w / 2 + 9} x2={JAR.x + JAR.w / 2 - 9} y1={JAR.y + JAR.h / 2 - 9 - k * 7.5} y2={JAR.y + JAR.h / 2 - 9 - k * 7.5} stroke="#fff4c4" strokeOpacity={0.5} strokeWidth={1.5} />
          ))}
          <Txt x={JAR.x} y={JAR.y + JAR.h / 2 + 30} size={22} color={GOLD}>
            token budget
          </Txt>
        </g>
      )}

    </g>
    <g opacity={cardOp}>
      {/* session cards with their trays */}
      {ROLES.map((role, k) => {
        const u = clamp(cards * 5 - k);
        if (u <= 0) return null;
        const e = smooth(u);
        const x = lerp(1300, CARD.x, e);
        const y = CY(k) - CARD.h / 2;
        const isCR = k === 1;
        const isR = k === 0;
        const l = s.get(scene.lit[k]);
        const red = isCR ? fail : 0;
        const pulse = own > 0 && own < 1 && k < 3 ? Math.sin(clamp(own * 3 - k) * Math.PI) : 0;
        return (
          <g key={role.name}>
            {/* tray: one task at a time, the next one waits in front */}
            {trays > 0.01 && (
              <g opacity={trays * e}>
                <rect x={TRAY(k).x - 36} y={CY(k) - 24} width={146} height={48} rx={12} fill="none" stroke={role.color} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="5 5" />
                <line x1={TRAY(k).x + 37} x2={TRAY(k).x + 37} y1={CY(k) - 16} y2={CY(k) + 16} stroke={role.color} strokeOpacity={0.5} strokeWidth={2} />
              </g>
            )}
            <SessionCard x={x} y={y} w={CARD.w} h={CARD.h} role={role} lit={0.15 + 0.85 * Math.max(l, pulse) * (isR ? 1 - 0.7 * full : 1)} opacity={e} grey={isR ? full * 0.6 : 0} />
            {red > 0.01 && (
              <g opacity={red}>
                <rect x={x} y={y} width={CARD.w} height={CARD.h} rx={CARD.h * 0.28} fill="none" stroke={BAD} strokeWidth={4} />
                <CrossMark x={x + CARD.w - 30} y={CY(k)} s={26} width={5} />
              </g>
            )}
            {isR && pips > 0.01 && (
              <g>
                {[0, 1, 2, 3, 4].map((j) => {
                  const on = clamp(pips - j);
                  return <circle key={j} cx={x + 150 + j * 18} cy={y + CARD.h + 14} r={6} fill={on > 0.5 ? '#e6edf6' : 'none'} stroke={DIM} strokeWidth={1.8} opacity={clamp(pips * 2)} />;
                })}
              </g>
            )}
          </g>
        );
      })}

    </g>
    <g opacity={op}>
      {/* the researcher is full: a bar across its tray, and its stale history */}
      {full > 0.01 && (
        <g opacity={clamp(full)}>
          <rect x={TRAY(0).x - 44} y={CY(0) - 34 + (1 - full) * -30} width={10} height={68} rx={4} fill={BAD} />
          <rect x={TRAY(0).x - 44} y={CY(0) - 34 + (1 - full) * -30} width={10} height={68} rx={4} fill="#fff" opacity={0.2} />
        </g>
      )}
      {stale > 0.01 && (
        <g opacity={stale * 0.9}>
          {[0, 1, 2, 3].map((j) => (
            <rect key={j} x={CARD.x + 6} y={92 + j * 11} width={[90, 70, 100, 60][j]} height={7} rx={3.5} fill={SLATE} opacity={0.5} />
          ))}
        </g>
      )}

      {/* the reservation coming back from the failed worker */}
      {back > 0 && back < 1 && (() => {
        const e = smooth(back);
        const from = DOCK(1);
        const x = lerp(from.x, SLOT(1).x, e);
        const y = lerp(from.y, SLOT(1).y, e) - Math.sin(e * Math.PI) * 60;
        const jx = lerp(from.x, JAR.x, e);
        const jy = lerp(from.y + 26, JAR.y, e) + Math.sin(e * Math.PI) * 30;
        return (
          <g>
            <circle cx={x} cy={y} r={14} fill={GUARD} opacity={0.8} />
            <TokenBar x={jx} y={jy} />
          </g>
        );
      })()}

      {/* the work items */}
      {IDS.map((id, i) => {
        const p = s.get(scene.pos[i]);
        let x = p.x;
        let y = p.y;
        let w = 64;
        let h = 38;
        let op = 1;
        if (i < 5 && fold < 1) {
          const f = ROW_FROM(i);
          x = lerp(f.x, p.x, fold);
          y = lerp(f.y, p.y, fold);
          w = lerp(370, 64, fold);
          h = lerp(48, 38, fold);
        }
        if (i >= 5) op = clamp(extra * 3 - (i - 5));
        if (i === 1) op *= 1 - t2out;
        if (op <= 0.01) return null;
        const ring = i < 4 && pick > 0.01 ? CRIMSON_LIT : i === 1 && fail > 0.3 ? BAD : undefined;
        const tk = s.get(scene.tok[i]);
        const shake = i === 5 ? Math.sin(bounce * Math.PI * 3) * 8 * bounce : 0;
        return (
          <g key={id} opacity={op}>
            <ItemTab x={x + shake} y={y} id={id} w={w} h={h} ring={ring} />
            {tk > 0.01 && <TokenBar x={lerp(JAR.x, x, smooth(tk))} y={lerp(JAR.y, y + 26, smooth(tk))} w={40} opacity={clamp(tk * 3)} />}
          </g>
        );
      })}
    </g>
    </g>
  );
}

const stag = (p: number, k: number) => clamp(p * 5 - k);

function Labels({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const colLabel = s.get(scene.colLabel);
  const sessLabel = s.get(scene.sessLabel);
  const one = s.get(scene.oneAtATime);
  const ringLabel = s.get(scene.ringLabel);
  const attached = s.get(scene.attached);
  const depthNote = s.get(scene.depthNote);
  const semLabel = s.get(scene.semLabel);
  const waitLabel = s.get(scene.waitLabel);
  const defLabel = s.get(scene.defLabel);
  const fifo = s.get(scene.fifo);
  const fail = s.get(scene.fail);
  const finallyTag = s.get(scene.finallyTag);
  const pips = s.get(scene.pips);
  const full = s.get(scene.full);
  const stale = s.get(scene.stale);
  const fold = s.get(scene.fold);
  return (
    <g opacity={op}>
      <Txt x={150} y={162} size={26} color={INK} opacity={colLabel}>
        t1 … t8
      </Txt>
      <Tag x={150} y={540} text="an example" opacity={smooth(fold)} />
      <Txt x={1236} y={88} size={24} anchor="end" color={INK} opacity={sessLabel}>
        session = a specialist with memory
      </Txt>
      <Txt x={1236} y={118} size={22} anchor="end" color={DIM} opacity={one}>
        one task at a time
      </Txt>
      {ringLabel > 0.01 && (
        <g opacity={ringLabel}>
          <Txt x={RC.x + 34} y={RC.y - RC.r - 30} size={28} anchor="start" color={GUARD}>
            spawn guard
            <tspan x={RC.x - 34} textAnchor="end" fontSize={24} fill={DIM} fillOpacity={attached}>
              optional: if attached
            </tspan>
          </Txt>
        </g>
      )}
      <Txt x={RC.x - RC.r - 24} y={RC.y - 112} size={22} anchor="end" color={DIM} opacity={depthNote}>
        depth = agents
        <tspan x={RC.x - RC.r - 24} dy={28}>
          starting agents
        </tspan>
      </Txt>
      <Txt x={RC.x} y={RC.y + RC.r + 44} size={24} color={GUARD} opacity={semLabel}>
        semaphore = a counter of free slots
      </Txt>
      <Txt x={WAIT(0).x} y={WAIT(0).y - 36} size={24} color={INK} opacity={waitLabel}>
        waiting
      </Txt>
      <Tag x={RC.x} y={RC.y + RC.r + 38} text="default limit: 3" color={GUARD} size={24} opacity={defLabel} />
      {fifo > 0.01 && (
        <g opacity={fifo}>
          <path d={`M${TRAY(0).x + 2},${CY(0) - 34} C${TRAY(0).x + 20},${CY(0) - 60} ${DOCK(0).x - 20},${CY(0) - 60} ${DOCK(0).x - 4},${CY(0) - 36}`} fill="none" stroke={INK} strokeWidth={2.5} />
          <path d={`M${DOCK(0).x - 12},${CY(0) - 44} L${DOCK(0).x - 4},${CY(0) - 34} L${DOCK(0).x + 4},${CY(0) - 46}`} fill="none" stroke={INK} strokeWidth={2.5} />
          <Txt x={TRAY(0).x + 40} y={CY(0) - 74} size={24} color={INK}>
            FIFO = first in, first out
          </Txt>
        </g>
      )}
      {fail > 0.01 && (
        <Txt x={CARD.x + CARD.w - 2} y={CY(1) - 40} size={24} anchor="end" color={BAD} opacity={fail}>
          worker failed
        </Txt>
      )}
      {finallyTag > 0.01 && (
        <g opacity={finallyTag}>
          <rect x={RC.x - 190} y={RC.y + RC.r + 20} width={124} height={38} rx={8} fill="#141a26" stroke={GUARD} strokeWidth={1.5} />
          <text x={RC.x - 178} y={RC.y + RC.r + 46} fontSize={24} fontFamily={MONO} fontWeight={700} fill={GUARD}>
            finally:
          </text>
          <Txt x={RC.x - 50} y={RC.y + RC.r + 47} size={24} anchor="start" color={INK}>
            release the slot
          </Txt>
        </g>
      )}
      {pips > 0.01 && (
        <Txt x={CARD.x + CARD.w} y={CY(0) - 46} size={24} anchor="end" color={INK} opacity={clamp(pips)}>
          {`${Math.round(pips)} of 5 tasks`}
        </Txt>
      )}
      {full > 0.01 && (
        <Txt x={TRAY(0).x + 30} y={CY(0) - 46} size={24} anchor="middle" color={BAD} opacity={clamp(full)}>
          full
        </Txt>
      )}
      {stale > 0.01 && (
        <Txt x={CARD.x + 6} y={84} size={22} anchor="start" color={SLATE_LIT} opacity={stale}>
          stale history
        </Txt>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// The split at the end: with a guard, without one.
// ---------------------------------------------------------------------------
const LEFT = { x: 320, y: 262 };
const RIGHT = { x: 960, y: 262 };
const CHIP_Y = (k: number) => 418 + k * 46;
const CHIPS_L = ['depth', 'tokens', 'parallel slots'];
const CHIPS_R = ['depth', '5-task cap', 'turn limit'];
function Split({ s }: { s: SceneState }) {
  const u = smooth(s.get(scene.split));
  if (u <= 0.01) return null;
  const t = s.get(scene.clock);
  const cl = s.get(scene.chipsL);
  const without = s.get(scene.without);
  const erase = smooth(s.get(scene.erase));
  const cr = s.get(scene.chipsR);
  const no = s.get(scene.noShared);
  const rx = lerp(RC.x, LEFT.x, u);
  const ry = lerp(RC.y, LEFT.y, u);
  const rr = lerp(RC.r, 90, u);
  return (
    <g>
      <line x1={640} x2={640} y1={90} y2={90 + 430 * u} stroke={INK} strokeOpacity={0.2} strokeWidth={2} />
      <Txt x={LEFT.x} y={94} size={32} weight={800} spacing={2} color={GUARD} opacity={u}>
        WITH A GUARD
      </Txt>
      <GuardRing x={rx} y={ry} r={rr} turn={t * 12} solid={1} plug={1} />
      {/* its counter and jar, small, inside */}
      <g opacity={u}>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={rx - 66 + k * 46} y={ry - 30} width={40} height={30} rx={8} fill={GUARD} opacity={0.35} />
        ))}
        <rect x={rx - 28} y={ry + 14} width={56} height={34} rx={7} fill={GOLD} opacity={0.75} />
      </g>
      {CHIPS_L.map((c, k) => (
        <LimitChip key={c} x={LEFT.x} y={CHIP_Y(k)} text={c} on={clamp(cl - k)} color={GUARD} />
      ))}
      {without > 0.01 && (
        <g opacity={without}>
          <Txt x={RIGHT.x} y={94} size={32} weight={800} spacing={2} color={INK}>
            WITHOUT ONE
          </Txt>
          {/* the ring, rubbed out */}
          <circle cx={RIGHT.x} cy={RIGHT.y} r={90} fill="none" stroke={GUARD} strokeWidth={5} strokeDasharray="18 12" opacity={1 - erase} />
          <circle cx={RIGHT.x} cy={RIGHT.y} r={90} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="3 9" opacity={0.6 * erase} />
          <g opacity={0.55}>
            {[0, 1, 2].map((k) => (
              <rect key={k} x={RIGHT.x - 66 + k * 46} y={RIGHT.y - 30} width={40} height={30} rx={8} fill="none" stroke={GUARD} strokeWidth={2} />
            ))}
            <rect x={RIGHT.x - 28} y={RIGHT.y + 14} width={56} height={34} rx={7} fill="none" stroke={GOLD} strokeWidth={2} />
          </g>
          <line x1={RIGHT.x - 80} y1={RIGHT.y - 46} x2={RIGHT.x + 80} y2={RIGHT.y + 62} stroke={BAD} strokeWidth={5} strokeLinecap="round" opacity={erase} />
          <Txt x={RIGHT.x} y={RIGHT.y + 124} size={24} color={BAD} opacity={no}>
            no shared token or slot limit
          </Txt>
        </g>
      )}
      {CHIPS_R.map((c, k) => (
        <LimitChip key={c} x={RIGHT.x} y={CHIP_Y(k)} text={c} on={clamp(cr - k)} color={OK} />
      ))}
    </g>
  );
}

function LimitChip({ x, y, text, on, color }: { x: number; y: number; text: string; on: number; color: string }) {
  if (on <= 0.01) return null;
  const w = 250;
  return (
    <g opacity={clamp(on * 1.5)} transform={`translate(${x} ${y}) scale(${0.8 + 0.2 * on})`}>
      <rect x={-w / 2} y={-21} width={w} height={42} rx={21} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={2.5} />
      <CheckMark x={-w / 2 + 28} y={0} s={18} color={color} width={3.5} />
      <Txt x={10} y={9} size={26} color={INK} halo={false}>
        {text}
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const split = smooth(s.get(scene.split));
  const fanOp = 1 - split;
  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      <g opacity={fanOp}>
        <Coordinator p={P} x={150} y={96} size={70} lit={0.2 + 0.2 * Math.sin(t * 1.2) ** 2} />
        <Txt x={200} y={104} size={26} anchor="start" color={CRIMSON_LIT} opacity={s.get(scene.coordName)}>
          coordinator
        </Txt>
      </g>
      <Fan s={s} op={fanOp} cardOp={1 - s.get(scene.without)} />
      <Labels s={s} op={fanOp} />
      <Split s={s} />
    </Camera>
  );
}

// keep the cast colours referenced for the reader of this file
void [RESEARCHER, CODE_READER, VERIFIER, PUBLISHER, PAPER];

export const vizScene = (): Scene => scene;
