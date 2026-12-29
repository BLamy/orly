// The Work Ledger, chapter 3: four workers race down their lanes to a collector gate; their reports are woven, stamped,
// into the coordinator's long evidence tape, which takes a live message, is swept by the cheap compaction tier, meets a
// soft deadline, gives up a partial result, and ends pulled tight into a braid of three labelled strands.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD,
  CastDefs,
  Coordinator,
  CRIMSON_LIT,
  CrossMark,
  DIM,
  Envelope,
  GUARD,
  INK,
  OK,
  PAPER,
  PART,
  ROLES,
  SLATE,
  SLATE_LIT,
  Tag,
  Txt,
  clamp,
  lerp,
  mixHex,
  smooth,
} from './cast';
import type { Stamp } from './cast';

const voice = voiceTrack(recording);
const P = 'apodex-work-ledger-3';

// ---------------------------------------------------------------------------
// The race: four lanes, one runner each, at its own steady pace.
// ---------------------------------------------------------------------------
const LANE_Y = [182, 260, 338, 416];
const LANE_X0 = 222;
const FINISH = 500;
const RUN = [
  { p0: 0.5, v: 0.25 }, // researcher: done at 2.0 s
  { p0: 0.3, v: 0.7 / 17.35 }, // code-reader: first finisher of the wait
  { p0: 0.2, v: 0.8 / 17.75 }, // verifier: just behind it
  { p0: 0.1, v: 0.0105 }, // publisher: still running at the end
];
const doneAt = (k: number) => (1 - RUN[k].p0) / RUN[k].v;
const runP = (k: number, t: number) => clamp(RUN[k].p0 + RUN[k].v * t);
const GATE_X = 548;
const CLOCK = { x: 548, y: 482, r: 28 };

// ---------------------------------------------------------------------------
// The evidence tape: segments laid left to right, oldest first.
// ---------------------------------------------------------------------------
const TAPE_Y = 324;
const TAPE_H = 56;
const TAPE_X0 = 590;
const SEG_GAP = 5;
type SegKind = 'msg' | 'tool' | 'rep' | 'user';
interface Seg {
  kind: SegKind;
  at: number;
  w: number;
  rep?: number; // which report
  old?: boolean; // blanked by tier 1
}
const SEGS: Seg[] = [];
const seg = (kind: SegKind, at: number, extra: Partial<Seg> = {}) =>
  SEGS.push({ kind, at, w: kind === 'msg' ? 10 : kind === 'tool' ? 46 : kind === 'rep' ? 72 : 34, ...extra });
seg('msg', 0, { old: true });
seg('tool', 0, { old: true });
seg('msg', 0, { old: true });
seg('tool', 0, { old: true });
seg('msg', 0);
const DRAIN1 = voice.on(1, 'drains') - 0.05;
const DRAIN2 = voice.on(3, 'drains') - 0.05;
seg('rep', DRAIN1 + 0.5, { rep: 0 });
seg('msg', DRAIN1 + 0.7);
seg('rep', DRAIN2 + 0.5, { rep: 1 });
seg('msg', DRAIN2 + 0.6);
seg('rep', DRAIN2 + 0.7, { rep: 2 });
const USER_IN = voice.on(5, 'enter history') - 0.05;
seg('user', USER_IN + 0.5);
const FILL = voice.on(6, 'As context');
seg('tool', FILL + 0.1, { old: true });
seg('msg', FILL + 0.5);
seg('tool', FILL + 0.9);
seg('msg', FILL + 1.2);
// x of every segment, once
const SEG_X: number[] = [];
{
  let x = TAPE_X0;
  for (const g of SEGS) {
    SEG_X.push(x);
    x += g.w + SEG_GAP;
  }
}
const repX = (r: number) => {
  const i = SEGS.findIndex((g) => g.rep === r);
  return SEG_X[i] + SEGS[i].w / 2;
};
const REP_STAMP: Stamp[] = ['COMPLETE', 'PARTIAL', 'FAILED'];
const REP_ROLE = [0, 1, 2]; // researcher, code-reader, verifier
const ENV_Y = 250;
const SOFT_X = 1196;
const HARD_X = 1228;
const COORD = { x: 1150, y: 462 };

// The braid at the end
const BRAID = { x0: 90, x1: 1200, y: 320, amp: 30, period: 230 };
const BRAID_START = [260, 470, 500]; // where each strand begins: the moment its report came back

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
  const ctxName = tl.channel('ctxName', 0);
  tl.tween(ctxName, 1, { at: voice.on(0, 'fan-in'), dur: 0.5, ease: ease.enter });
  tl.tween(ctxName, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  const fanIn = tl.channel('fanIn', 0);
  tl.tween(fanIn, 1, { at: voice.on(0, 'fan-in'), dur: 0.5, ease: ease.enter });
  tl.tween(fanIn, 0, { at: voice.at(1) + 1.0, dur: 0.5, ease: ease.move });
  const race = tl.channel('race', 0);
  tl.tween(race, 1, { at: voice.on(0, 'race'), dur: 0.5, ease: ease.enter });
  tl.tween(race, 0, { at: voice.at(1) + 1.0, dur: 0.5, ease: ease.move });
  const diff = tl.channel('diff', 0);
  tl.tween(diff, 1, { at: voice.on(0, 'different times'), dur: 0.4, ease: ease.enter });
  tl.tween(diff, 0, { at: voice.on(0, 'race'), dur: 0.6, ease: ease.move });

  // the steps of the collector, one label slot
  const step = tl.channel('step', 0);
  tl.tween(step, 1, { at: voice.on(1, 'collector'), dur: 0.5, ease: ease.enter });
  tl.tween(step, 2, { at: voice.on(2, 'bus waits') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(step, 3, { at: voice.on(3, 'wakes') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(step, 4, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // line 1: drain what is ready
  const drain1 = tl.channel('drain1', 0);
  tl.tween(drain1, 1, { at: DRAIN1, dur: 0.9, ease: ease.move });
  const noWait = tl.channel('noWait', 0);
  tl.tween(noWait, 1, { at: voice.on(1, 'already ready'), dur: 0.5, ease: ease.enter });
  tl.tween(noWait, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.move });
  const clockIn = tl.channel('clockIn', 0);
  tl.tween(clockIn, 1, { at: voice.on(1, 'without paying') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: wait for the first completion
  const wait = tl.channel('wait', 0); // the clock hand, in turns
  const w1 = voice.on(2, 'bus waits') - 0.05;
  const w1end = doneAt(1);
  tl.tween(wait, (w1end - w1) / 4, { at: w1, dur: w1end - w1, ease: ease.linear });
  const firstLbl = tl.channel('firstLbl', 0);
  tl.tween(firstLbl, 1, { at: voice.on(2, 'first completion'), dur: 0.5, ease: ease.enter });
  tl.tween(firstLbl, 0, { at: voice.at(3) + 1.5, dur: 0.5, ease: ease.move });

  // line 3: the coordinator wakes; two reports enter together
  const wake = tl.channel('wake', 0);
  tl.tween(wake, 1, { at: voice.on(3, 'wakes') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(wake, 0.2, { at: voice.end(3) + 0.3, dur: 0.8, ease: ease.move });
  const drain2 = tl.channel('drain2', 0);
  tl.tween(drain2, 1, { at: DRAIN2, dur: 0.9, ease: ease.move });
  const plus = tl.channel('plus', 0);
  tl.tween(plus, 1, { at: voice.on(3, 'companions'), dur: 0.5, ease: ease.enter });
  tl.tween(plus, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // line 4: stamped, kept
  const stamp2 = tl.channel('stamp2', 0);
  tl.tween(stamp2, 1, { at: voice.on(4, 'Incomplete') - 0.05, dur: 0.45, ease: ease.pop });
  const stamp3 = tl.channel('stamp3', 0);
  tl.tween(stamp3, 1, { at: voice.on(4, 'failed') - 0.05, dur: 0.45, ease: ease.pop });
  const outOfTime = tl.channel('outOfTime', 0);
  tl.tween(outOfTime, 1, { at: voice.on(4, 'Incomplete') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(outOfTime, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  const bin = tl.channel('bin', 0);
  tl.tween(bin, 1, { at: voice.on(4, 'not discarded'), dur: 0.5, ease: ease.pop });
  tl.tween(bin, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  const partialEv = tl.channel('partialEv', 0);
  tl.tween(partialEv, 1, { at: voice.on(4, 'partial evidence'), dur: 0.5, ease: ease.enter });
  tl.tween(partialEv, 0, { at: voice.at(5) + 1.2, dur: 0.5, ease: ease.move });

  // line 5: a live follow-up cuts the wait
  const w2 = voice.at(5) - 0.4;
  const cut = voice.on(5, 'interrupt') - 0.05;
  tl.tween(wait, (w1end - w1) / 4 + (cut - w2) / 4, { at: w2, dur: cut - w2, ease: ease.linear });
  const user = tl.channel('user', 0); // 0 above, 1 hovering, 2 on the tape
  tl.tween(user, 1, { at: voice.on(5, 'live follow-up') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(user, 2, { at: USER_IN, dur: 0.8, ease: ease.move });
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: cut, dur: 0.2, ease: ease.enter });
  tl.tween(flash, 0, { at: cut + 0.3, dur: 0.6, ease: ease.move });
  const cutLbl = tl.channel('cutLbl', 0);
  tl.tween(cutLbl, 1, { at: cut, dur: 0.4, ease: ease.enter });
  tl.tween(cutLbl, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const keep = tl.channel('keep', 0);
  tl.tween(keep, 1, { at: voice.on(5, 'workers keep') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(keep, 0, { at: voice.at(6) + 1.2, dur: 0.5, ease: ease.move });

  // line 6: tier 1 sweeps, the reports are shielded
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(6, 'cheap compaction'), dur: 2.0, ease: ease.linear });
  const tier1 = tl.channel('tier1', 0);
  tl.tween(tier1, 1, { at: voice.on(6, 'tier') - 0.05, dur: 0.5, ease: ease.enter });
  const shield = tl.channel('shield', 0);
  tl.tween(shield, 1, { at: voice.on(6, 'preserves') - 0.05, dur: 0.6, ease: ease.pop });
  const protectLbl = tl.channel('protectLbl', 0);
  tl.tween(protectLbl, 1, { at: voice.on(6, 'protected'), dur: 0.5, ease: ease.enter });
  const tier2 = tl.channel('tier2', 0);
  tl.tween(tier2, 1, { at: voice.after(6, 'reports') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tier1, 0, { at: voice.at(7) + 1.3, dur: 0.5, ease: ease.move });
  tl.tween(protectLbl, 0, { at: voice.at(7) + 1.3, dur: 0.5, ease: ease.move });
  tl.tween(tier2, 0, { at: voice.at(7) + 1.3, dur: 0.5, ease: ease.move });

  // line 7: the soft deadline
  const soft = tl.channel('soft', 0);
  tl.tween(soft, 1, { at: voice.on(7, 'soft deadline') - 0.15, dur: 1.0, ease: ease.move });
  const w3 = voice.at(7) - 0.6;
  tl.tween(wait, (w1end - w1) / 4 + (cut - w2) / 4 + (D - w3) / 4, { at: w3, dur: D - w3, ease: ease.linear });
  const budget = tl.channel('budget', 0.8); // the arc of the longest wait, in turns
  tl.tween(budget, 0.16, { at: voice.on(7, 'waits shrink') - 0.05, dur: 1.4, ease: ease.move });
  const shrinkLbl = tl.channel('shrinkLbl', 0);
  tl.tween(shrinkLbl, 1, { at: voice.on(7, 'shrink'), dur: 0.5, ease: ease.enter });
  tl.tween(shrinkLbl, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: voice.on(7, 'asked to consolidate') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(note, 0, { at: voice.at(8) + 0.2, dur: 0.4, ease: ease.move });

  // line 8: a bounded final pass recovers a partial result; hard cancellation stays a last resort
  const finalPass = tl.channel('finalPass', 0);
  tl.tween(finalPass, 1, { at: voice.on(8, 'bounded') - 0.05, dur: 0.6, ease: ease.enter });
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(8, 'recovers') - 0.1, dur: 1.3, ease: ease.move });
  const hard = tl.channel('hard', 0);
  tl.tween(hard, 1, { at: voice.on(8, 'hard cancellation') - 0.1, dur: 0.7, ease: ease.enter });

  // line 9: the braid
  const braid = tl.channel('braid', 0);
  tl.tween(braid, 1, { at: voice.at(9) - 0.1, dur: 1.0, ease: ease.move });
  const draw = tl.channel('draw', 0);
  tl.tween(draw, 1, { at: voice.on(9, 'braided') - 0.05, dur: 1.4, ease: ease.draw });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(9, 'braided'), dur: 0.6, ease: ease.enter });
  const w1Lbl = tl.channel('w1Lbl', 0);
  tl.tween(w1Lbl, 1, { at: voice.on(9, 'returns early') - 0.05, dur: 0.5, ease: ease.enter });
  const w2Lbl = tl.channel('w2Lbl', 0);
  tl.tween(w2Lbl, 1, { at: voice.on(9, 'stays labeled') - 0.05, dur: 0.5, ease: ease.enter });
  const w3Lbl = tl.channel('w3Lbl', 0);
  tl.tween(w3Lbl, 1, { at: voice.on(9, 'survives') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, clock, ctxName, fanIn, race, diff, step, drain1, noWait, clockIn, wait, firstLbl, wake, drain2, plus, stamp2, stamp3,
    outOfTime, bin, partialEv, user, flash, cutLbl, keep, sweep, tier1, shield, protectLbl, tier2, soft, budget, shrinkLbl,
    note, finalPass, pull, hard, braid, draw, title, w1Lbl, w2Lbl, w3Lbl,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
const STEPS = ['', "1 · take what's ready", '2 · wait for the first one, not all', '3 · the first report wakes the coordinator', ''];

function Lanes({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const t = s.get(scene.clock);
  const diff = s.get(scene.diff);
  const keep = s.get(scene.keep);
  return (
    <g opacity={op}>
      {/* the collector gate: a funnel from the lanes into the tape */}
      <path
        d={`M${FINISH + 14},${LANE_Y[0] - 34} L${GATE_X + 20},${TAPE_Y - TAPE_H / 2 - 30} L${TAPE_X0 - 6},${TAPE_Y - TAPE_H / 2} L${TAPE_X0 - 6},${TAPE_Y + TAPE_H / 2} L${GATE_X + 20},${TAPE_Y + TAPE_H / 2 + 30} L${FINISH + 14},${LANE_Y[3] + 34} Z`}
        fill={SLATE}
        fillOpacity={0.12}
        stroke={SLATE_LIT}
        strokeOpacity={0.5}
        strokeWidth={2}
      />
      <line x1={FINISH} x2={FINISH} y1={LANE_Y[0] - 34} y2={LANE_Y[3] + 34} stroke={INK} strokeOpacity={0.45} strokeWidth={2.5} strokeDasharray="6 6" />
      {ROLES.map((role, k) => {
        const y = LANE_Y[k];
        const p = runP(k, t);
        const x = lerp(LANE_X0, FINISH, p);
        const running = p < 1;
        const isPub = k === 3;
        return (
          <g key={role.name}>
            <Txt x={LANE_X0 - 18} y={y + 8} size={24} anchor="end" color={role.lit}>
              {role.name}
            </Txt>
            <line x1={LANE_X0} x2={FINISH} y1={y} y2={y} stroke={role.color} strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
            <line x1={LANE_X0} x2={x} y1={y} y2={y} stroke={role.lit} strokeOpacity={0.8} strokeWidth={4} strokeLinecap="round" />
            {running && (
              <g>
                <circle cx={x} cy={y} r={22 + (isPub ? 6 * keep : 0)} fill={role.lit} opacity={0.18} />
                <circle cx={x} cy={y} r={11} fill={role.lit} />
                <circle cx={x - 3} cy={y - 3} r={4} fill="#fff" opacity={0.5} />
              </g>
            )}
            {diff > 0.01 && !running && <circle cx={FINISH} cy={y} r={28} fill="none" stroke={role.lit} strokeWidth={3} opacity={diff} />}
          </g>
        );
      })}
      {/* the collector's clock */}
      <Clock s={s} />
      <Txt x={GATE_X + 8} y={LANE_Y[0] - 50} size={24} color={DIM} opacity={1}>
        collector
      </Txt>
    </g>
  );
}

function Clock({ s }: { s: SceneState }) {
  const inn = s.get(scene.clockIn);
  if (inn <= 0.01) return null;
  const w = s.get(scene.wait);
  const budget = s.get(scene.budget);
  const flash = s.get(scene.flash);
  const { x, y, r } = CLOCK;
  const a = w * Math.PI * 2 - Math.PI / 2;
  const b0 = -Math.PI / 2;
  const b1 = b0 + budget * Math.PI * 2;
  const big = budget > 0.5 ? 1 : 0;
  return (
    <g opacity={inn}>
      <circle cx={x} cy={y} r={r + 10} fill={BAD} opacity={0.35 * flash} />
      <circle cx={x} cy={y} r={r} fill="#111827" stroke={INK} strokeOpacity={0.7} strokeWidth={2.5} />
      <path d={`M${x + (r + 6) * Math.cos(b0)},${y + (r + 6) * Math.sin(b0)} A${r + 6},${r + 6} 0 ${big} 1 ${x + (r + 6) * Math.cos(b1)},${y + (r + 6) * Math.sin(b1)}`} fill="none" stroke={GUARD} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
      <line x1={x} y1={y} x2={x + (r - 6) * Math.cos(a)} y2={y + (r - 6) * Math.sin(a)} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3.5} fill={INK} />
    </g>
  );
}

function Tape({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const t = s.get(scene.clock);
  const sweep = s.get(scene.sweep);
  const shield = s.get(scene.shield);
  const stamps = [1, s.get(scene.stamp2), s.get(scene.stamp3)];
  const sweepX = lerp(TAPE_X0 - 20, SEG_X[SEG_X.length - 1] + 60, sweep);
  return (
    <g opacity={op}>
      {/* the tape's bed */}
      <rect x={TAPE_X0 - 8} y={TAPE_Y - TAPE_H / 2 - 8} width={SOFT_X - TAPE_X0 - 2} height={TAPE_H + 16} rx={12} fill={SLATE} fillOpacity={0.08} stroke={SLATE} strokeOpacity={0.3} strokeWidth={1.5} />
      {SEGS.map((g, i) => {
        const app = smooth((t - g.at) / 0.4);
        if (app <= 0) return null;
        const x = SEG_X[i];
        const y = TAPE_Y - TAPE_H / 2;
        if (g.kind === 'msg') return <rect key={i} x={x} y={y + 8} width={g.w} height={TAPE_H - 16} rx={4} fill={SLATE} opacity={app} />;
        if (g.kind === 'user') return <rect key={i} x={x} y={y + 2} width={g.w} height={TAPE_H - 4} rx={6} fill="#c7d2fe" opacity={app} />;
        if (g.kind === 'tool') {
          const blank = g.old ? clamp((sweepX - x) / 30) : 0;
          return (
            <g key={i} opacity={app}>
              <rect x={x} y={y + 2} width={g.w} height={TAPE_H - 4} rx={6} fill={`url(#${P}-hatch)`} opacity={1 - blank} />
              <rect x={x} y={y + 2} width={g.w} height={TAPE_H - 4} rx={6} fill="none" stroke={SLATE_LIT} strokeOpacity={0.4 + 0.3 * (1 - blank)} strokeWidth={1.5} strokeDasharray={blank > 0.5 ? '4 4' : undefined} />
            </g>
          );
        }
        const r = g.rep ?? 0;
        const st = stamps[r];
        const col = mixHex(SLATE_LIT, stampHex(REP_STAMP[r]), st);
        return (
          <g key={i} opacity={app}>
            <rect x={x} y={y} width={g.w} height={TAPE_H} rx={8} fill={col} opacity={0.9} />
            <rect x={x} y={y} width={g.w} height={TAPE_H * 0.4} rx={8} fill="#fff" opacity={0.18} />
            {shield > 0.01 && <Shield x={x + g.w / 2} y={TAPE_Y + 4} s={0.9 * (0.7 + 0.3 * shield)} opacity={clamp(shield)} />}
            {st > 0.01 && <StampTag x={x + g.w / 2} y={ENV_Y - (r === 1 ? 40 : 0)} text={REP_STAMP[r]} u={r === 0 ? app : st} />}
          </g>
        );
      })}
      {/* tier-1 sweep */}
      {sweep > 0 && sweep < 1 && (
        <g>
          <rect x={sweepX - 6} y={TAPE_Y - TAPE_H / 2 - 22} width={12} height={TAPE_H + 44} rx={6} fill={GUARD} opacity={0.75} />
          <rect x={sweepX - 30} y={TAPE_Y - TAPE_H / 2 - 22} width={30} height={TAPE_H + 44} fill={GUARD} opacity={0.12} />
        </g>
      )}
    </g>
  );
}
function StampTag({ x, y, text, u }: { x: number; y: number; text: Stamp; u: number }) {
  if (u <= 0.01) return null;
  const c = stampHex(text);
  const w = text.length * 13 + 22;
  const k = lerp(1.5, 1, clamp(u));
  return (
    <g opacity={clamp(u * 1.6)}>
      <line x1={x} x2={x} y1={y + 14} y2={TAPE_Y - TAPE_H / 2} stroke={c} strokeWidth={2} strokeOpacity={0.7} />
      <g transform={`translate(${x} ${y}) rotate(-5) scale(${k})`}>
        <rect x={-w / 2} y={-16} width={w} height={32} rx={6} fill="#0b1220" stroke={c} strokeWidth={2.5} />
        <text x={0} y={7} fontSize={20} fontWeight={800} textAnchor="middle" fill={c} letterSpacing={0.5} fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">
          {text}
        </text>
      </g>
    </g>
  );
}
const stampHex = (s: Stamp) => (s === 'COMPLETE' ? OK : s === 'PARTIAL' ? PART : BAD);

function Shield({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0,-17 L14,-11 L14,1 C14,10 7,15 0,19 C-7,15 -14,10 -14,1 L-14,-11 Z" fill="#0b1220" fillOpacity={0.55} stroke="#ffffff" strokeWidth={2.5} />
      <path d="M-6,1 L-1,6 L7,-5" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Envelopes: a runner that finishes becomes an envelope at the finish line, then the collector moves it to the tape. */
function Envelopes({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const t = s.get(scene.clock);
  const drains = [s.get(scene.drain1), s.get(scene.drain2), s.get(scene.drain2)];
  const stamps = [1, s.get(scene.stamp2), s.get(scene.stamp3)];
  return (
    <g opacity={op}>
      {[0, 1, 2].map((r) => {
        const k = REP_ROLE[r];
        const arrived = clamp((t - doneAt(k)) / 0.3);
        if (arrived <= 0) return null;
        const d = smooth(drains[r]);
        const x0 = FINISH + 36;
        const y0 = LANE_Y[k];
        const x1 = repX(r);
        const y1 = ENV_Y;
        const x = lerp(x0, x1, d);
        const y = lerp(y0, TAPE_Y, d) - Math.sin(d * Math.PI) * 70;
        void y1;
        void stamps;
        if (d >= 0.999) return null;
        return <Envelope key={r} x={x} y={y} w={lerp(72, 56, d)} tint={ROLES[k].lit} opacity={arrived * (1 - smooth(d * 3 - 2))} />;
      })}
    </g>
  );
}

function Labels({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const fanIn = s.get(scene.fanIn);
  const race = s.get(scene.race);
  const step = s.get(scene.step);
  const noWait = s.get(scene.noWait);
  const firstLbl = s.get(scene.firstLbl);
  const plus = s.get(scene.plus);
  const outOfTime = s.get(scene.outOfTime);
  const bin = s.get(scene.bin);
  const partialEv = s.get(scene.partialEv);
  const cutLbl = s.get(scene.cutLbl);
  const keep = s.get(scene.keep);
  const tier1 = s.get(scene.tier1);
  const protectLbl = s.get(scene.protectLbl);
  const tier2 = s.get(scene.tier2);
  const shrinkLbl = s.get(scene.shrinkLbl);
  const k = Math.round(step);
  const stepOp = 1 - Math.abs(step - k) * 2;
  const stepText = STEPS[k] ?? '';
  return (
    <g opacity={op}>
      <Txt x={64} y={92} size={28} anchor="start" color={INK} opacity={fanIn}>
        fan-in = gathering the reports
      </Txt>
      <Txt x={FINISH} y={LANE_Y[3] + 70} size={26} color={INK} opacity={race}>
        a race, not a batch
      </Txt>
      <Tag x={64} y={480} text="four workers: an example" anchor="start" opacity={1} />
      <Txt x={TAPE_X0 + 4} y={TAPE_Y + 64} size={24} anchor="start" color={SLATE_LIT} opacity={s.get(scene.ctxName)}>
        the coordinator's context
      </Txt>
      {stepText && stepOp > 0.01 && (
        <Txt x={900} y={140} size={28} color={INK} opacity={clamp(stepOp)}>
          {stepText}
        </Txt>
      )}
      <Txt x={CLOCK.x + 46} y={CLOCK.y + 8} size={24} anchor="start" color={OK} opacity={noWait}>
        no waiting
      </Txt>
      <Txt x={CLOCK.x + 46} y={CLOCK.y + 8} size={22} anchor="start" color={GUARD} opacity={firstLbl} mono>
        FIRST_COMPLETED
      </Txt>
      <Txt x={900} y={174} size={24} color={DIM} opacity={plus}>
        plus anything that finished meanwhile
      </Txt>
      {/* stamps' notes */}
      <Txt x={repX(1)} y={TAPE_Y + 96} size={22} color={PART} opacity={outOfTime}>
        ran out of time
      </Txt>
      {bin > 0.01 && (
        <g opacity={bin} transform={`translate(${TAPE_X0 + 24} ${TAPE_Y + 60})`}>
          <path d="M-14,-12 L14,-12 L11,16 L-11,16 Z" fill="none" stroke={DIM} strokeWidth={2.5} />
          <line x1={-18} x2={18} y1={-16} y2={-16} stroke={DIM} strokeWidth={2.5} />
          <CrossMark x={0} y={2} s={40} width={4} />
          <Txt x={30} y={8} size={22} anchor="start" color={DIM}>
            none thrown away
          </Txt>
        </g>
      )}
      <Txt x={repX(1)} y={TAPE_Y + 134} size={26} color={INK} opacity={partialEv}>
        partial evidence, not a final answer
      </Txt>
      <Txt x={CLOCK.x + 46} y={CLOCK.y + 8} size={24} anchor="start" color={BAD} opacity={cutLbl}>
        wait cut short
      </Txt>
      <Txt x={LANE_X0 + 130} y={LANE_Y[3] - 24} size={22} color={ROLES[3].lit} opacity={keep}>
        the workers keep running
      </Txt>
      <Txt x={880} y={TAPE_Y + 74} size={26} color={GUARD} opacity={tier1}>
        Tier 1: blank old tool results
      </Txt>
      <Txt x={880} y={TAPE_Y + 108} size={26} color={INK} opacity={protectLbl}>
        reports stay: protected
      </Txt>
      <Txt x={880} y={TAPE_Y + 142} size={22} color={DIM} opacity={tier2}>
        Tier 2, only if needed: summarize the middle
      </Txt>
      <Txt x={CLOCK.x + 46} y={CLOCK.y + 8} size={24} anchor="start" color={GUARD} opacity={shrinkLbl}>
        waits shrink to the time left
      </Txt>
    </g>
  );
}

function Deadline({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const soft = s.get(scene.soft);
  const hard = s.get(scene.hard);
  const x = lerp(1320, SOFT_X, smooth(soft));
  return (
    <g opacity={op}>
      {soft > 0.01 && (
        <g>
          <line x1={x} x2={x} y1={TAPE_Y - 96} y2={TAPE_Y + 60} stroke={BAD} strokeWidth={4} />
          <Txt x={x - 10} y={TAPE_Y - 104} size={24} anchor="end" color={BAD}>
            soft deadline
          </Txt>
        </g>
      )}
      {hard > 0.01 && (
        <g opacity={hard}>
          <line x1={HARD_X} x2={HARD_X} y1={TAPE_Y - 178} y2={TAPE_Y + 60} stroke={DIM} strokeWidth={3} strokeDasharray="7 6" />
          {/* a greyed blade: untouched */}
          <path d={`M${HARD_X - 18},${TAPE_Y - 178} L${HARD_X + 8},${TAPE_Y - 178} L${HARD_X + 8},${TAPE_Y - 156} L${HARD_X - 18},${TAPE_Y - 146} Z`} fill={DIM} opacity={0.6} />
          <Txt x={HARD_X - 28} y={TAPE_Y - 158} size={22} anchor="end" color={DIM}>
            hard timeout: last resort
          </Txt>
        </g>
      )}
    </g>
  );
}

function Coord({ s, op }: { s: SceneState; op: number }) {
  if (op <= 0.01) return null;
  const t = s.get(scene.clock);
  const wake = s.get(scene.wake);
  const note = s.get(scene.note);
  const finalPass = s.get(scene.finalPass);
  const pull = s.get(scene.pull);
  return (
    <g opacity={op}>
      <Coordinator p={P} x={COORD.x} y={COORD.y} size={74} lit={wake + 0.15 * Math.sin(t * 1.4) ** 2} dark={0} />
      <Txt x={COORD.x} y={COORD.y - 56} size={24} color={CRIMSON_LIT}>
        coordinator
      </Txt>
      {wake > 0.3 && wake < 0.99 && (
        <Txt x={COORD.x - 60} y={COORD.y + 8} size={24} anchor="end" color={CRIMSON_LIT} opacity={clamp((wake - 0.2) * 2)}>
          awake
        </Txt>
      )}
      {note > 0.01 && (
        <g opacity={clamp(note * 1.5)} transform={`translate(${lerp(40, 0, smooth(note))} 0)`}>
          <rect x={COORD.x - 466} y={COORD.y - 96} width={370} height={52} rx={14} fill="#1b2232" stroke={CRIMSON_LIT} strokeWidth={2} />
          <path d={`M${COORD.x - 140},${COORD.y - 44} L${COORD.x - 66},${COORD.y - 28} L${COORD.x - 116},${COORD.y - 44}`} fill="#1b2232" stroke={CRIMSON_LIT} strokeWidth={2} />
          <Txt x={COORD.x - 281} y={COORD.y - 61} size={24} color={INK} halo={false}>
            “consolidate what you found”
          </Txt>
        </g>
      )}
      {finalPass > 0.01 && (
        <g opacity={finalPass}>
          {/* the result card the final pass fills */}
          <rect x={COORD.x - 440} y={COORD.y - 40} width={300} height={80} rx={14} fill={PAPER} opacity={0.12 + 0.88 * smooth(pull)} />
          <rect x={COORD.x - 440} y={COORD.y - 40} width={300} height={80} rx={14} fill="none" stroke={PART} strokeWidth={2.5} strokeDasharray={pull < 0.9 ? '6 5' : undefined} />
          {[0, 1].map((j) => (
            <rect key={j} x={COORD.x - 424} y={COORD.y - 24 + j * 20} width={[150, 110][j] * smooth(pull)} height={10} rx={5} fill={j === 0 ? '#2f9d63' : PART} opacity={0.9} />
          ))}
          <text x={COORD.x - 290} y={COORD.y + 30} fontSize={24} fontWeight={800} fontFamily="inherit" textAnchor="middle" fill="#2a221d" opacity={smooth(pull * 1.5 - 0.5)}>
            partial result
          </text>
          <Txt x={COORD.x - 290} y={COORD.y - 56} size={24} color={INK}>
            final pass: no tools, bounded
          </Txt>
        </g>
      )}
      {/* useful parts flying from the strands into the card */}
      {pull > 0 && pull < 1 &&
        [0, 1].map((r) => {
          const u = smooth(clamp(pull * 1.4 - r * 0.25));
          if (u <= 0 || u >= 1) return null;
          const x = lerp(repX(r), COORD.x - 330 + r * 60, u);
          const y = lerp(TAPE_Y, COORD.y - 10, u) - Math.sin(u * Math.PI) * 30;
          return <rect key={r} x={x - 14} y={y - 6} width={28} height={12} rx={6} fill={stampHex(REP_STAMP[r])} />;
        })}
    </g>
  );
}

function Braid({ s }: { s: SceneState }) {
  const u = smooth(s.get(scene.braid));
  if (u <= 0.01) return null;
  const t = s.get(scene.clock);
  const d = s.get(scene.draw);
  const title = s.get(scene.title);
  const lbl = [s.get(scene.w1Lbl), s.get(scene.w2Lbl), s.get(scene.w3Lbl)];
  const xEnd = lerp(BRAID.x0, BRAID.x1, d);
  const drift = t * 18;
  const strand = (r: number) => {
    const x0 = lerp(repX(r), BRAID_START[r], u);
    const pts: string[] = [];
    const ph = (r * 2 * Math.PI) / 3;
    for (let x = x0; x <= Math.max(x0, xEnd); x += 8) {
      const y = BRAID.y + BRAID.amp * Math.sin(((x + drift) / BRAID.period) * 2 * Math.PI + ph);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.length > 1 ? `M${pts.join('L')}` : '';
  };
  const words = ['returned early', 'stays labeled', 'survives a long run'];
  return (
    <g opacity={u}>
      <Txt x={640} y={104} size={36} weight={800} color={INK} opacity={title}>
        a braided evidence tape
      </Txt>
      {[0, 1, 2].map((r) => {
        const path = strand(r);
        const c = stampHex(REP_STAMP[r]);
        const x0 = lerp(repX(r), BRAID_START[r], u);
        const y0 = BRAID.y + BRAID.amp * Math.sin(((x0 + drift) / BRAID.period) * 2 * Math.PI + (r * 2 * Math.PI) / 3);
        return (
          <g key={r}>
            {path && <path d={path} fill="none" stroke={c} strokeWidth={14} strokeOpacity={0.18} strokeLinecap="round" />}
            {path && <path d={path} fill="none" stroke={c} strokeWidth={7} strokeLinecap="round" />}
            <circle cx={x0} cy={y0} r={9} fill={c} />
            {/* each strand keeps its stamp where it came back */}
            <g opacity={clamp(d * 3)}>
              <rect x={x0 - 60} y={BRAID.y - 96 - (r === 2 ? 0 : 0) + (r === 1 ? -48 : 0)} width={120} height={32} rx={6} fill="#0b1220" stroke={c} strokeWidth={2.5} transform={`rotate(-6 ${x0} ${BRAID.y - 80})`} />
              <Txt x={x0} y={BRAID.y - 73 + (r === 1 ? -48 : 0)} size={20} weight={800} color={c} halo={false}>
                {REP_STAMP[r]}
              </Txt>
              <line x1={x0} x2={x0} y1={BRAID.y - 64 + (r === 1 ? -48 : 0)} y2={y0 - 10} stroke={c} strokeWidth={2} strokeOpacity={0.7} />
            </g>
          </g>
        );
      })}
      {d > 0.98 && <Shield x={BRAID.x1 + 6} y={BRAID.y} s={1.4} opacity={clamp((d - 0.98) * 50)} />}
      {words.map((w, k) => (
        <Txt key={w} x={[300, 640, 980][k]} y={446} size={30} color={INK} opacity={lbl[k]}>
          {w}
        </Txt>
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const b = smooth(s.get(scene.braid));
  const op = 1 - b;
  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      <Lanes s={s} op={op} />
      <Tape s={s} op={op} />
      <Deadline s={s} op={op} />
      <Envelopes s={s} op={op} />
      <UserMsg s={s} op={op} />
      <Coord s={s} op={op} />
      <Labels s={s} op={op} />
      <Braid s={s} />
    </Camera>
  );
}

function UserMsg({ s, op }: { s: SceneState; op: number }) {
  const u = s.get(scene.user);
  if (u <= 0.01 || u >= 1.99 || op <= 0.01) return null;
  const i = SEGS.findIndex((g) => g.kind === 'user');
  const a = smooth(clamp(u));
  const b = smooth(clamp(u - 1));
  const x = lerp(lerp(SEG_X[i] + 17, SEG_X[i] + 17, a), SEG_X[i] + 17, b);
  const y = lerp(lerp(-40, 150, a), TAPE_Y, b);
  const w = lerp(150, 34, b);
  const h = lerp(34, TAPE_H - 4, b);
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill="#c7d2fe" />
      <Txt x={x} y={y - h / 2 - 12} size={24} color="#c7d2fe" opacity={1 - b}>
        new user message
      </Txt>
    </g>
  );
}

export const vizScene = (): Scene => scene;
