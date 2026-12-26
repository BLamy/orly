// Agent CODEOWNERS, chapter 4: one example pull request, end to end. Its rows are routed to two agent lanes, which
// find a blocking problem and a warning, fold into one sticky comment, fail the check, rerun after the fix, and pass.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  AMBER_HI,
  AgentBadge,
  CastDefs,
  CheckPill,
  Chip,
  Code,
  DIM,
  Example,
  GREEN,
  GREY,
  Halo,
  INK,
  NIGHT,
  Padlock,
  RED,
  RobotIcon,
  Spinner,
  T,
  TEAL,
  TEAL_HI,
  Tick,
  Wire,
  agentBadgeWidth,
  checkPillWidth,
  clamp,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'agent-codeowners-4';

// ───────────── data (example names, from the plan) ─────────────
const FILES = ['prisma/migrations/…/migration.sql', 'package.json', 'pnpm-lock.yaml', 'src/components/EventStatus.tsx'];
const AGENTS = ['@claude/db-review', '@codex/package-json-review'];

// ───────────── layout ─────────────
const CARD = { x: 60, y: 160, w: 520, h: 280 };
const rowY = (i: number) => 245 + i * 55;
const PILL_FS = 26;
const PILL_W = checkPillWidth(PILL_FS);
const PILL = { x: 1220 - PILL_W, y: 92 };
const LANE = { x: 630, w: 570, h: 76 };
const LANE_Y = [250, 338];
const BUBBLE = { x: 612, y: 160, w: 602, h: 232 };
const RED_CARD = { x: 620, y: 128, w: 590, h: 156 };
const AMB_CARD = { x: 620, y: 296, w: 590, h: 136 };
const STRIP = { x: 60, y: 36, w: 820, h: 88 };

type Rect = { x: number; y: number; w: number; h: number };
const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const laneRect = (i: number): Rect => ({ x: LANE.x, y: LANE_Y[i] - LANE.h / 2, w: LANE.w, h: LANE.h });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const card = tl.channel('card', 0);
  const rows = tl.channel('rows', 0);
  const pill = tl.channel('pill', 0);
  const strip = tl.channel('strip', 0);
  const rowA = tl.channel('rowA', 0);
  const badgeA = tl.channel('badgeA', 0);
  const depsHi = tl.channel('depsHi', 0);
  const rowB = tl.channel('rowB', 0);
  const badgeB = tl.channel('badgeB', 0);
  const ownRow = tl.channel('ownRow', 0);
  const noAgent = tl.channel('noAgent', 0);
  const lanes = tl.channel('lanes', 0);
  const parallel = tl.channel('parallel', 0);
  const wires = tl.channel('wires', 0);
  const fence = tl.channel('fence', 0);
  const run = tl.channel('run', 0); // the check is running
  const runA = tl.channel('runA', 0);
  const runB = tl.channel('runB', 0);
  const expA = tl.channel('expA', 0);
  const blockChip = tl.channel('blockChip', 0);
  const snippet = tl.channel('snippet', 0);
  const noDefault = tl.channel('noDefault', 0);
  const table = tl.channel('table', 0);
  const expB = tl.channel('expB', 0);
  const unused = tl.channel('unused', 0);
  const passes = tl.channel('passes', 0);
  const bubble = tl.channel('bubble', 0);
  const count = tl.channel('count', 0);
  const inPlace = tl.channel('inPlace', 0);
  const fail = tl.channel('fail', 0);
  const because = tl.channel('because', 0);
  const steps = tl.channel('steps', 0); // 0..3
  const stepsOpen = tl.channel('stepsOpen', 0);
  const commit = tl.channel('commit', 0);
  const cancel = tl.channel('cancel', 0);
  const restart = tl.channel('restart', 0);
  const cleanA = tl.channel('cleanA', 0);
  const resolved = tl.channel('resolved', 0);
  const againB = tl.channel('againB', 0);
  const stays = tl.channel('stays', 0);
  const pass = tl.channel('pass', 0);
  const recap = tl.channel('recap', 0); // 0..4

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — four changed files and one waiting check.
  tl.tween(card, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pill, 1, { at: voice.on(0, 'four') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rows, 1, { at: voice.on(0, 'new migration') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 2, { at: voice.on(0, 'dependency') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 3, { at: voice.on(0, 'lockfile') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 4, { at: voice.on(0, 'interface') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — CODEOWNERS turns it into a plan.
  tl.tween(strip, 1, { at: voice.on(1, 'ownership') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(rowA, 1, { at: voice.on(1, 'migration goes') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(badgeA, 1, { at: voice.on(1, 'database review') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(depsHi, 1, { at: voice.on(1, 'dependency files') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rowB, 1, { at: voice.on(1, 'reach') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(badgeB, 1, { at: voice.on(1, 'package file reviewer') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(ownRow, 1, { at: voice.on(1, 'row of their own') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(noAgent, 1, { at: voice.on(1, 'their own') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(depsHi, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.move });

  // 2 — each agent runs once, in parallel, on its own files only.
  const t2 = voice.at(2);
  tl.tween(strip, 0, { at: t2 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ownRow, 0, { at: t2 - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(lanes, 1, { at: voice.on(2, 'runs once') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(run, 1, { at: voice.on(2, 'runs once'), dur: 0.4, ease: ease.enter });
  tl.tween(runA, 1, { at: voice.on(2, 'runs once'), dur: 0.4, ease: ease.enter });
  tl.tween(runB, 1, { at: voice.on(2, 'runs once'), dur: 0.4, ease: ease.enter });
  tl.tween(parallel, 1, { at: voice.on(2, 'in parallel') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wires, 1, { at: voice.on(2, 'only its own') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(fence, 1, { at: voice.on(2, 'never') - 0.1, dur: 0.8, ease: ease.draw });

  // 3 — a blocking problem in the migration.
  const t3 = voice.at(3);
  tl.tween(fence, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(parallel, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(noAgent, 0, { at: t3, dur: 0.5, ease: ease.move });
  tl.tween(runA, 0, { at: voice.on(3, 'finds') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(expA, 1, { at: voice.on(3, 'finds') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(blockChip, 1, { at: voice.on(3, 'blocking') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(snippet, 1, { at: voice.on(3, 'new not null') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noDefault, 1, { at: voice.on(3, 'no default') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(table, 1, { at: voice.on(3, 'break') - 0.1, dur: 0.6, ease: ease.enter });

  // 4 — a warning that passes.
  tl.tween(runB, 0, { at: voice.on(4, 'finds') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(expB, 1, { at: voice.on(4, 'finds') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(unused, 1, { at: voice.on(4, 'unused') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(passes, 1, { at: voice.on(4, 'it passes') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(run, 0, { at: voice.end(4), dur: 0.3, ease: ease.move });

  // 5 — both fold into one sticky comment, updated in place.
  const tFold = voice.on(5, 'collapse') - 0.1;
  tl.tween(wires, 0, { at: tFold, dur: 0.5, ease: ease.move });
  tl.tween(expA, 0, { at: tFold, dur: 1.0, ease: ease.move });
  tl.tween(expB, 0, { at: tFold, dur: 1.0, ease: ease.move });
  tl.tween(bubble, 1, { at: tFold + 0.4, dur: 0.9, ease: ease.move });
  tl.tween(count, 1, { at: voice.on(5, 'sticky') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(inPlace, 1, { at: voice.on(5, 'updated') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — the one required check fails, only because of the blocking finding.
  tl.tween(inPlace, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(6, 'fails') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(because, 1, { at: voice.on(6, 'because') - 0.1, dur: 0.8, ease: ease.draw });

  // 7 — the safe three-step fix.
  tl.tween(count, 0, { at: voice.at(7) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(stepsOpen, 1, { at: voice.at(7) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(steps, 1, { at: voice.on(7, 'add the column') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(steps, 2, { at: voice.on(7, 'backfill') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(steps, 3, { at: voice.on(7, 'constrain') - 0.1, dur: 0.6, ease: ease.enter });

  // 8 — a new commit cancels the stale run; both agents start over.
  const t8 = voice.at(8);
  tl.tween(stepsOpen, 0, { at: t8 - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(commit, 1, { at: voice.on(8, 'new commit') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(cancel, 1, { at: voice.on(8, 'cancels') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(because, 0, { at: voice.on(8, 'cancels') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(restart, 1, { at: voice.on(8, 'starts both') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(run, 1, { at: voice.on(8, 'starts both') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(runA, 1, { at: voice.on(8, 'starts both') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(runB, 1, { at: voice.on(8, 'starts both') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(wires, 1, { at: voice.on(8, 'starts both'), dur: 0.8, ease: ease.draw });

  // 9 — database review finds nothing; the old finding is resolved.
  tl.tween(runA, 0, { at: voice.on(9, 'finds nothing') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(cleanA, 1, { at: voice.on(9, 'finds nothing') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(resolved, 1, { at: voice.on(9, 'resolved') - 0.1, dur: 0.7, ease: ease.move });

  // 10 — the warning stays; the check turns green.
  tl.tween(runB, 0, { at: voice.on(10, 'still warns') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(againB, 1, { at: voice.on(10, 'still warns') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(stays, 1, { at: voice.on(10, 'same dependency') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wires, 0, { at: voice.on(10, 'nothing left') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(run, 0, { at: voice.on(10, 'turns green') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(pass, 1, { at: voice.on(10, 'turns green') - 0.1, dur: 0.6, ease: ease.enter });

  // 11 — the recap.
  tl.tween(stays, 0, { at: voice.at(11) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(recap, 1, { at: voice.on(11, 'one blocking') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(recap, 2, { at: voice.on(11, 'one fix') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(recap, 3, { at: voice.on(11, 'one rerun') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(recap, 4, { at: voice.on(11, 'one green') - 0.1, dur: 0.4, ease: ease.pop });

  return {
    tl, cam, life, card, rows, pill, strip, rowA, badgeA, depsHi, rowB, badgeB, ownRow, noAgent, lanes, parallel, wires,
    fence, run, runA, runB, expA, blockChip, snippet, noDefault, table, expB, unused, passes, bubble, count, inPlace,
    fail, because, steps, stepsOpen, commit, cancel, restart, cleanA, resolved, againB, stays, pass, recap,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = (c: (typeof scene)['card']) => s.get(c);
  const t = g(scene.life) * voice.duration;
  const card = g(scene.card);
  const rows = g(scene.rows);
  const pill = g(scene.pill);
  const strip = smooth(g(scene.strip));
  const rowA = g(scene.rowA);
  const badgeA = smooth(g(scene.badgeA));
  const depsHi = g(scene.depsHi);
  const rowB = g(scene.rowB);
  const badgeB = smooth(g(scene.badgeB));
  const ownRow = g(scene.ownRow);
  const noAgent = g(scene.noAgent);
  const lanes = smooth(g(scene.lanes));
  const parallel = g(scene.parallel);
  const wires = g(scene.wires);
  const fence = g(scene.fence);
  const run = g(scene.run);
  const runA = g(scene.runA);
  const runB = g(scene.runB);
  const expA = smooth(g(scene.expA));
  const blockChip = g(scene.blockChip);
  const snippet = g(scene.snippet);
  const noDefault = g(scene.noDefault);
  const table = g(scene.table);
  const expB = smooth(g(scene.expB));
  const unused = g(scene.unused);
  const passes = g(scene.passes);
  const bubble = g(scene.bubble);
  const count = g(scene.count);
  const inPlace = g(scene.inPlace);
  const fail = g(scene.fail);
  const because = g(scene.because);
  const steps = g(scene.steps);
  const stepsOpen = smooth(g(scene.stepsOpen));
  const commit = g(scene.commit);
  const cancel = g(scene.cancel);
  const restart = g(scene.restart);
  const cleanA = g(scene.cleanA);
  const resolved = g(scene.resolved);
  const againB = g(scene.againB);
  const stays = g(scene.stays);
  const pass = g(scene.pass);
  const recap = g(scene.recap);

  const spin = t * 400;
  const breathe = Math.sin(t * 1.3);
  const crumple = Math.sin(clamp(cancel) * Math.PI); // dips while the old run is thrown away
  const failNow = fail * (1 - clamp(cancel * 1.5));
  const recapO = clamp(recap * 3);

  // lane geometry
  const ra = lerpRect(laneRect(0), RED_CARD, expA);
  const rb = lerpRect(laneRect(1), AMB_CARD, expB);
  const laneO = lanes;
  // badges travel from the strip to the lane heads
  const badgeAx = lerp(STRIP.x + 520, LANE.x + 38, badgeA);
  const badgeAy = lerp(STRIP.y + 26, LANE_Y[0], badgeA);
  const badgeBx = lerp(STRIP.x + 560, LANE.x + 38, badgeB);
  const badgeBy = lerp(STRIP.y + 64, LANE_Y[1], badgeB);
  const stale = clamp(cancel) * (1 - restart * 0);

  // the card's rows give way to the fix while it is open
  const otherRowsO = 1 - stepsOpen;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* ───────── the pull request card ───────── */}
      {card > 0.01 && (
        <g opacity={card} transform={`translate(0, ${(1 - card) * 30})`}>
          <Halo id={ID} tone="amber" x={CARD.x + CARD.w / 2} y={CARD.y + CARD.h / 2} rx={CARD.w * 0.75} ry={CARD.h * 0.8} o={0.5 + 0.15 * breathe} />
          <rect x={CARD.x + 6} y={CARD.y + 8} width={CARD.w} height={CARD.h} rx={18} fill="#000" opacity={0.35} />
          <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={18} fill={`url(#${ID}-amber)`} stroke={AMBER} strokeWidth={3} />
          <Chip x={CARD.x + 24} y={CARD.y + 34} text="pull request" color={AMBER_HI} fill="#5a3b12" size={22} />
          {commit > 0.01 && (
            <g transform={`translate(0, ${(1 - Math.min(1, commit)) * -50})`}>
              <Chip x={CARD.x + CARD.w - 20} y={CARD.y + 34} text="new commit" color={INK} fill="#2a3442" size={22} anchor="end" o={clamp(commit * 2) * (1 - recapO)} />
            </g>
          )}
          {FILES.map((f, i) => {
            const u = clamp(rows - i);
            if (u <= 0.01) return null;
            const y = rowY(i);
            const hi = i === 0 ? rowA * (1 - lanes) : i === 1 || i === 2 ? depsHi : 0;
            const o = i === 0 ? u : u * otherRowsO;
            if (o <= 0.01) return null;
            return (
              <g key={f} opacity={o} transform={`translate(${(1 - u) * -24}, 0)`}>
                {hi > 0.01 && <rect x={CARD.x + 14} y={y - 22} width={CARD.w - 28} height={44} rx={10} fill={TEAL} opacity={0.18 * hi} />}
                <line x1={CARD.x + 20} x2={CARD.x + CARD.w - 20} y1={y + 27} y2={y + 27} stroke={AMBER} strokeOpacity={0.15} />
                <Code x={CARD.x + 26} y={y} size={23} runs={[{ text: f, color: i === 3 ? mix(INK, DIM, noAgent * 0.4) : INK }]} />
              </g>
            );
          })}
          {/* the fix, written into the migration row */}
          {stepsOpen > 0.01 && (
            <g opacity={stepsOpen}>
              {['1  add the column, nullable', '2  backfill the existing rows', '3  then NOT NULL'].map((st, k) => (
                <g key={k} opacity={clamp(steps - k)} transform={`translate(${(1 - clamp(steps - k)) * 20}, 0)`}>
                  <T x={CARD.x + 30} y={rowY(1) + k * 48} size={25} weight={750} color={k === 2 ? GREEN : INK}>
                    {st}
                  </T>
                </g>
              ))}
              {/* the table: existing rows, and the new column */}
              <g opacity={clamp(steps * 2)}>
                {[0, 1, 2].map((k) => {
                  const y = rowY(1) - 16 + k * 40;
                  const filled = clamp((steps - 1.6) * 2.5 - k * 0.3);
                  return (
                    <g key={k}>
                      <rect x={CARD.x + CARD.w - 112} y={y} width={44} height={32} rx={4} fill={GREY} opacity={0.35} />
                      <rect x={CARD.x + CARD.w - 64} y={y} width={44} height={32} rx={4} fill={mix('#3a1a1e', '#16403d', filled)} stroke={mix(RED, TEAL, filled)} strokeWidth={2} />
                      {filled < 0.5 ? (
                        <line x1={CARD.x + CARD.w - 52} x2={CARD.x + CARD.w - 32} y1={y + 16} y2={y + 16} stroke={RED} strokeWidth={3} />
                      ) : (
                        <rect x={CARD.x + CARD.w - 56} y={y + 9} width={28} height={14} rx={3} fill={TEAL_HI} opacity={filled} />
                      )}
                    </g>
                  );
                })}
                <g opacity={clamp(steps - 2)}>
                  <Padlock x={CARD.x + CARD.w - 42} y={rowY(1) + 118} s={28} shut={clamp((steps - 2) * 1.5)} color={GREEN} />
                </g>
              </g>
            </g>
          )}
        </g>
      )}
      <Example x={CARD.x} y={CARD.y + CARD.h + 30} text="an example pull request" o={card * (1 - recapO)} />
      <Example x={CARD.x} y={CARD.y + CARD.h + 30} text="an example run" o={recapO} />
      <T x={CARD.x + CARD.w + 24} y={rowY(3)} size={22} color={DIM} o={noAgent}>
        no agent: human review only
      </T>

      {/* ───────── CODEOWNERS, as a strip across the top ───────── */}
      {strip > 0.01 && (
        <g opacity={strip} transform={`translate(0, ${(1 - strip) * -40})`}>
          <rect x={STRIP.x} y={STRIP.y} width={STRIP.w} height={STRIP.h} rx={14} fill={`url(#${ID}-page)`} stroke={TEAL} strokeWidth={2} />
          <rect x={STRIP.x} y={STRIP.y + 8} width={6} height={STRIP.h - 16} rx={3} fill={TEAL} />
          {rowA > 0.01 && <rect x={STRIP.x + 12} y={STRIP.y + 10} width={STRIP.w - 24} height={32} rx={8} fill={TEAL} opacity={0.15 * rowA} />}
          <Code x={STRIP.x + 20} y={STRIP.y + 26} size={20} runs={[{ text: '**/*.sql ', color: INK }, { text: '@our-org/database ', color: '#b4cbff' }, { text: '# agents:@claude/db-review', color: TEAL_HI }]} />
          <g opacity={rowB} transform={`translate(${(1 - rowB) * 30}, 0)`}>
            <rect x={STRIP.x + 12} y={STRIP.y + 48} width={STRIP.w - 24} height={32} rx={8} fill={TEAL} opacity={0.15} />
            <Code x={STRIP.x + 20} y={STRIP.y + 64} size={20} runs={[{ text: '/package.json /pnpm-lock.yaml ', color: INK }, { text: '# agents:@codex/package-json-review', color: TEAL_HI }]} />
          </g>
        </g>
      )}
      <Chip x={STRIP.x + STRIP.w} y={STRIP.y + STRIP.h + 20} text="a row of its own" color={TEAL_HI} fill="#0f3a38" size={20} anchor="end" o={ownRow * strip} />

      {/* ───────── wires from rows to lanes, and the fences around each lane's input ───────── */}
      {wires > 0.01 && (
        <g>
          <Wire a={[CARD.x + CARD.w + 4, rowY(0)]} b={[LANE.x - 4, LANE_Y[0]]} u={wires} color={TEAL} w={4} />
          <Wire a={[CARD.x + CARD.w + 4, rowY(1)]} b={[LANE.x - 4, LANE_Y[1] - 8]} u={wires} color={TEAL} w={4} o={otherRowsO} />
          <Wire a={[CARD.x + CARD.w + 4, rowY(2)]} b={[LANE.x - 4, LANE_Y[1] + 8]} u={wires} color={TEAL} w={4} o={otherRowsO} />
        </g>
      )}
      {fence > 0.01 && (
        <g opacity={clamp(fence * 2)}>
          <rect x={CARD.x + 10} y={rowY(0) - 25} width={CARD.w - 20} height={50} rx={12} fill="none" stroke={TEAL_HI} strokeWidth={3} strokeDasharray="10 8" strokeDashoffset={-t * 20} />
          <rect x={CARD.x + 10} y={rowY(1) - 25} width={CARD.w - 20} height={105} rx={12} fill="none" stroke={TEAL_HI} strokeWidth={3} strokeDasharray="10 8" strokeDashoffset={-t * 20} />
          <T x={CARD.x} y={CARD.y - 22} size={24} weight={700} color={TEAL_HI}>
            its own files only
          </T>
        </g>
      )}
      <T x={LANE.x} y={180} size={25} weight={700} color={TEAL_HI} o={parallel}>
        runs once, in parallel
      </T>

      {/* ───────── the sticky comment frame ───────── */}
      {bubble > 0.01 && (
        <g opacity={clamp(bubble * 1.5)}>
          <path
            d={`M${BUBBLE.x + 14},${BUBBLE.y} H${BUBBLE.x + BUBBLE.w - 14} Q${BUBBLE.x + BUBBLE.w},${BUBBLE.y} ${BUBBLE.x + BUBBLE.w},${BUBBLE.y + 14} V${BUBBLE.y + BUBBLE.h - 14} Q${BUBBLE.x + BUBBLE.w},${BUBBLE.y + BUBBLE.h} ${BUBBLE.x + BUBBLE.w - 14},${BUBBLE.y + BUBBLE.h} H${BUBBLE.x + 14} Q${BUBBLE.x},${BUBBLE.y + BUBBLE.h} ${BUBBLE.x},${BUBBLE.y + BUBBLE.h - 14} V${rowY(0) + 16} L${BUBBLE.x - 26},${rowY(0)} L${BUBBLE.x},${rowY(0) - 16} V${BUBBLE.y + 14} Q${BUBBLE.x},${BUBBLE.y} ${BUBBLE.x + 14},${BUBBLE.y} Z`}
            fill="#141a24"
            stroke={INK}
            strokeOpacity={0.55}
            strokeWidth={2.5}
            strokeDasharray={2400}
            strokeDashoffset={2400 * (1 - clamp(bubble))}
          />
          <T x={BUBBLE.x + 22} y={BUBBLE.y + 26} size={24} weight={750} color={INK}>
            one sticky comment
          </T>
          <T x={BUBBLE.x + BUBBLE.w - 70} y={BUBBLE.y + 26} size={22} anchor="end" color={DIM} o={count * (1 - cleanA)}>
            1 blocking, 1 warning
          </T>
          {inPlace > 0.01 && (
            <g opacity={inPlace}>
              <g transform={`translate(${BUBBLE.x + BUBBLE.w - 24}, ${BUBBLE.y + BUBBLE.h + 26}) rotate(${t * 120})`}>
                <path d="M0,-14 A14,14 0 1 1 -13,5" fill="none" stroke={TEAL_HI} strokeWidth={3.5} />
                <path d="M-19,1 L-13,7 L-7,0" fill="none" stroke={TEAL_HI} strokeWidth={3.5} />
              </g>
              <T x={BUBBLE.x + BUBBLE.w - 50} y={BUBBLE.y + BUBBLE.h + 27} size={23} anchor="end" weight={650} color={TEAL_HI}>
                updated in place
              </T>
            </g>
          )}
        </g>
      )}

      {/* ───────── the two agent lanes ───────── */}
      {[0, 1].map((i) => {
        const r = i === 0 ? ra : rb;
        const e = i === 0 ? expA : expB;
        const running = i === 0 ? runA : runB;
        const badgeX = i === 0 ? badgeAx : badgeBx;
        const badgeY = i === 0 ? badgeAy : badgeBy;
        const badgeU = i === 0 ? badgeA : badgeB;
        if (badgeU <= 0.01) return null;
        const frameO = laneO;
        const headY = lerp(LANE_Y[i] - 17, r.y + 22, e);
        const tone = i === 0 ? RED : AMBER;
        const found = i === 0 ? blockChip : unused;
        const borderTone = mix(TEAL, tone, clamp(found * e * 2 + (i === 0 ? because * (1 - cancel) : 0)));
        const resultO = (1 - e) * clamp(found * 2) * (i === 0 ? 1 : 1);
        const staleO = 1 - 0.55 * stale * (i === 0 ? 1 - cleanA : 1 - againB);
        return (
          <g key={i}>
            {frameO > 0.01 && (
              <g opacity={frameO}>
                {e > 0.01 && <Halo id={ID} tone={i === 0 ? 'red' : 'amber'} x={r.x + r.w / 2} y={r.y + r.h / 2} rx={r.w * 0.6} ry={r.h * 0.8} o={e * 0.7} />}
                <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={14} fill={i === 0 ? mix('#112222', '#2a1216', e) : mix('#112222', '#2a2010', e)} stroke={borderTone} strokeWidth={2.5 + (i === 0 ? 2 * because * (1 - cancel) : 0)} />
                {/* running: spinner and a moving bar */}
                <Spinner x={r.x + r.w - 30} y={lerp(LANE_Y[i] - 14, r.y + 22, e)} r={12} angle={spin + i * 90} color={TEAL_HI} o={running} />
                {running > 0.01 && (
                  <g opacity={running}>
                    <rect x={LANE.x + 18} y={LANE_Y[i] + 20} width={LANE.w - 36} height={5} rx={2.5} fill={TEAL} opacity={0.2} />
                    <rect x={LANE.x + 18 + ((t * 160 + i * 90) % (LANE.w - 116))} y={LANE_Y[i] + 20} width={80} height={5} rx={2.5} fill={TEAL_HI} opacity={0.9} />
                  </g>
                )}
              </g>
            )}
            {/* the agent's name: a badge that becomes the lane's head */}
            {frameO < 0.99 ? (
              <AgentBadge id={ID} x={badgeX} y={badgeY} name={AGENTS[i]} size={21} o={clamp(badgeU * 2)} />
            ) : (
              <g>
                <rect x={LANE.x + 14} y={headY - 15} width={30} height={30} rx={6} fill={TEAL} />
                <RobotIcon x={LANE.x + 29} y={headY + 2} s={22} color={NIGHT} eye={TEAL} />
                <Code x={LANE.x + 54} y={headY} size={21} runs={[{ text: AGENTS[i], color: TEAL_HI }]} />
              </g>
            )}
            {frameO < 0.99 && i === 1 && badgeU > 0.5 && (
              <g opacity={clamp(badgeU * 2 - 1) * (1 - frameO)}>
                <path d={`M${CARD.x + CARD.w + 8},${rowY(1)} H${CARD.x + CARD.w + 22} V${rowY(2)} H${CARD.x + CARD.w + 8}`} fill="none" stroke={TEAL} strokeWidth={3} />
                <line x1={CARD.x + CARD.w + 22} x2={LANE.x + 6} y1={LANE_Y[1]} y2={LANE_Y[1]} stroke={TEAL} strokeWidth={3} />
              </g>
            )}
            {frameO < 0.99 && i === 0 && badgeU > 0.5 && (
              <line x1={CARD.x + CARD.w + 8} x2={LANE.x + 6} y1={rowY(0)} y2={LANE_Y[0]} stroke={TEAL} strokeWidth={3} opacity={clamp(badgeU * 2 - 1) * (1 - frameO)} />
            )}

            {/* folded result line */}
            {resultO > 0.01 && i === 0 && (
              <g opacity={resultO}>
                <g opacity={staleO * (1 - resolved)} transform={`translate(${resolved * 40}, 0)`}>
                  <Chip x={LANE.x + 16} y={LANE_Y[0] + 18} text="blocking" color={RED} size={20} />
                  <Code x={LANE.x + 150} y={LANE_Y[0] + 18} size={20} runs={[{ text: 'NOT NULL, no default', color: INK }]} />
                  {resolved > 0.01 && <line x1={LANE.x + 12} x2={LANE.x + 12 + 400 * Math.min(1, resolved * 2)} y1={LANE_Y[0] + 18} y2={LANE_Y[0] + 18} stroke={INK} strokeWidth={2.5} />}
                </g>
                {resolved > 0.01 && (
                  <g opacity={resolved}>
                    <T x={LANE.x + 18} y={LANE_Y[0] + 19} size={22} weight={650} color={GREEN}>
                      resolved since the previous push
                    </T>
                  </g>
                )}
              </g>
            )}
            {resultO > 0.01 && i === 1 && (
              <g opacity={resultO * staleO}>
                <Chip x={LANE.x + 16} y={LANE_Y[1] + 18} text="warning" color={AMBER} size={20} />
                <T x={LANE.x + 140} y={LANE_Y[1] + 19} size={22} weight={600} color={INK}>
                  unused new dependency
                </T>
                <Chip x={LANE.x + LANE.w - 16} y={LANE_Y[1] - 16} text="passes" color={GREEN} size={20} anchor="end" o={1 - clamp(cancel * 2)} />
              </g>
            )}
            {i === 0 && cleanA > 0.01 && (
              <g opacity={cleanA}>
                <Chip x={LANE.x + LANE.w - 16} y={LANE_Y[0] - 16} text="nothing blocking" color={GREEN} size={20} anchor="end" />
              </g>
            )}

            {/* opened finding cards */}
            {i === 0 && e > 0.3 && (
              <g opacity={clamp((e - 0.3) / 0.6)}>
                <Chip x={r.x + r.w - 20} y={r.y + 22} text="blocking" color={RED} fill="#4a1a20" size={22} anchor="end" o={blockChip} />
                <Code x={r.x + 22} y={r.y + 66} size={26} runs={[{ text: 'organization_id UUID NOT NULL', color: '#ffd1d1' }]} o={snippet} />
                <T x={r.x + 22} y={r.y + 112} size={26} weight={800} color={RED} o={noDefault}>
                  no default
                </T>
                {table > 0.01 && (
                  <g opacity={table}>
                    {[0, 1, 2].map((k) => {
                      const y = r.y + 52 + k * 30;
                      const flash = 0.55 + 0.45 * Math.sin(t * 6 + k);
                      return (
                        <g key={k}>
                          <rect x={r.x + r.w - 110} y={y} width={40} height={24} rx={4} fill={GREY} opacity={0.35} />
                          <rect x={r.x + r.w - 64} y={y} width={40} height={24} rx={4} fill="#3a1a1e" stroke={RED} strokeWidth={2} opacity={flash} />
                          <line x1={r.x + r.w - 54} x2={r.x + r.w - 34} y1={y + 12} y2={y + 12} stroke={RED} strokeWidth={3} />
                        </g>
                      );
                    })}
                    <T x={r.x + r.w - 124} y={r.y + 112} size={21} anchor="end" color={'#ffd1d1'}>
                      existing rows: empty
                    </T>
                  </g>
                )}
              </g>
            )}
            {i === 1 && e > 0.3 && (
              <g opacity={clamp((e - 0.3) / 0.6)}>
                <Chip x={r.x + r.w - 20} y={r.y + 22} text="warning" color={AMBER} fill="#4a3412" size={22} anchor="end" o={unused} />
                <T x={r.x + 22} y={r.y + 72} size={30} weight={750} color={AMBER_HI} o={unused}>
                  unused new dependency
                </T>
                <Chip x={r.x + r.w - 20} y={r.y + 104} text="passes" color={GREEN} size={22} anchor="end" o={passes} />
              </g>
            )}
          </g>
        );
      })}

      {/* ───────── the one required check ───────── */}
      {pill > 0.01 && (
        <g transform={`translate(${PILL.x + PILL_W / 2}, ${PILL.y}) scale(${(0.8 + 0.2 * Math.min(1, pill)) * (1 - 0.12 * crumple)}) rotate(${crumple * -4}) translate(${-PILL.x - PILL_W / 2}, ${-PILL.y})`}>
          <CheckPill id={ID} x={PILL.x} y={PILL.y} size={PILL_FS} run={run} fail={failNow} pass={pass} spin={spin} o={clamp(pill * 2)} />
        </g>
      )}
      {because > 0.01 && (
        <g opacity={clamp(because * 2)}>
          <Wire a={[PILL.x + PILL_W - 50, PILL.y + 30]} b={[PILL.x + PILL_W - 50, LANE_Y[0] - LANE.h / 2 - 2]} u={because} color={RED} w={4} />
        </g>
      )}
      <T x={PILL.x + PILL_W / 2 - 40} y={PILL.y + 48} size={24} anchor="middle" weight={750} color={RED} o={failNow}>
        failed
      </T>
      <T x={PILL.x + PILL_W / 2 - 20} y={PILL.y + 48} size={22} anchor="middle" weight={650} color={DIM} o={clamp(cancel * 2) * (1 - restart * 0) * (1 - pass)}>
        old run cancelled
      </T>
      <T x={PILL.x + PILL_W / 2 - 40} y={PILL.y + 48} size={24} anchor="middle" weight={750} color={GREEN} o={pass * (1 - clamp(recap - 3))}>
        passed
      </T>
      <T x={BUBBLE.x + 22} y={BUBBLE.y + BUBBLE.h + 27} size={23} weight={700} color={RED} o={because}>
        because of the blocking one
      </T>
      <T x={BUBBLE.x + 22} y={BUBBLE.y + BUBBLE.h + 27} size={23} weight={700} color={TEAL_HI} o={restart * (1 - cleanA)}>
        both agents start over
      </T>
      <T x={BUBBLE.x + 22} y={BUBBLE.y + BUBBLE.h + 27} size={23} weight={700} color={AMBER_HI} o={stays}>
        warning stays, nothing blocking
      </T>

      {/* ───────── the recap ───────── */}
      {recapO > 0.01 &&
        ['1 blocking finding', '1 fix', '1 rerun', '1 green check'].map((w, k) => {
          const u = clamp(recap - k);
          const xs = [60, 358, 472, 614];
          return (
            <g key={w} opacity={u} transform={`translate(${xs[k]}, 92) scale(${0.85 + 0.15 * Math.min(1, u)})`}>
              <Chip x={0} y={0} text={w} color={k === 0 ? RED : k === 3 ? GREEN : INK} fill={k === 0 ? '#3a1a1e' : k === 3 ? '#123222' : '#222a36'} size={25} textColor={INK} />
            </g>
          );
        })}
      {void stag}
      {void Tick}
    </Camera>
  );
}
export const vizScene = () => scene;
