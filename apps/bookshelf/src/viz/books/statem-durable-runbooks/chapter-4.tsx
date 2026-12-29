// The Runbook Remembers, chapter 4: one results chart. Scores on a 75–100% axis for the same model, the frozen
// transfer, the provider boundary and the adapted run; then zero-based bars of point changes; then the run retraced
// and two bars comparing a model upgrade with a harness change.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER_LIT,
  CastDefs,
  Cross,
  DIM,
  Funnel,
  GREEN_LIT,
  Gate,
  Label,
  LedgerCard,
  Padlock,
  PHASES,
  Pointer,
  RED_LIT,
  SOFT,
  Station,
  Tick,
  Token,
  bump,
  clamp01,
  hash,
  lerp,
  rectAt,
  smooth,
  textWidth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'statem-durable-runbooks-4';

// ── the score axis: 75% to 100% ────────────────────────────────────────────
const X0 = 300;
const X1 = 880;
const xv = (v: number) => X0 + ((v - 75) / 25) * (X1 - X0);
const TICKS = [75, 80, 85, 90, 95, 100];
const TICK_LABEL: Record<number, string> = { 80: '80', 90: '90', 100: '100%' };
const AXIS_Y = 505;
const ROW = { gpt: 150, sol: 250, luna: 350, ds: 458 };
const WALL_Y = 403;
const NAME_X = 60;
const SIDE_X = 912;

// ── point changes on held-out task families (first frozen profiles) ────────
const ZERO_Y = 380;
const PX_PT = 20; // px per point
const FAMILIES = [
  { a: 'Budget', b: 'approval', d: 12.21, x: 250, word: 'Budget' },
  { a: 'Machine', b: 'operating', d: 9.21, x: 440, word: 'machine' },
  { a: 'Refactor', b: 'Bench', d: -2.78, x: 630, word: 'mismatched' },
  { a: 'WooCommerce', b: 'Stock', d: -3.7, x: 820, word: 'profiles' },
  { a: 'held-out', b: 'average', d: 0.55, x: 1070, word: 'regress' },
];
const fmtD = (d: number) => `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}`;

// ── the last comparison: both from a zero baseline, to scale ───────────────
const BASE_X = 380;
const PX_BIG = 68; // px per point
const HARNESS = 9.0; // 92.1 − 83.1
const MODEL = 1.8; // 84.9 − 83.1

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);

  const chip = tl.channel('chip', 0);
  const clampP = tl.channel('clamp', 0);
  const prof = tl.channel('prof', 0);
  const place = tl.channel('place', 0); // chip → row, axis in
  const gptDot = tl.channel('gptDot', 0);
  const gptRef = tl.channel('gptRef', 0);
  const gptLabels = tl.channel('gptLabels', 1);

  const lock = tl.channel('lock', 0);
  const solRow = tl.channel('solRow', 0);
  const solRef = tl.channel('solRef', 0);
  const solRefL = tl.channel('solRefL', 1);
  const solDot = tl.channel('solDot', 0);
  const lunaRow = tl.channel('lunaRow', 0);
  const lunaRef = tl.channel('lunaRef', 0);
  const lunaMove = tl.channel('lunaMove', 0);
  const lunaLabels = tl.channel('lunaLabels', 1);

  const rawTag = tl.channel('rawTag', 0);
  const solV = tl.channel('solV', 95.28);
  const tick94 = tl.channel('tick94', 0);
  const tick93 = tl.channel('tick93', 0);
  const solLabels = tl.channel('solLabels', 1);

  const wall = tl.channel('wall', 0);
  const dsRow = tl.channel('dsRow', 0);
  const lockDown = tl.channel('lockDown', 0);
  const dsRef = tl.channel('dsRef', 0);
  const dsV = tl.channel('dsV', 82.7);
  const drop = tl.channel('drop', 0);
  const dsLabels = tl.channel('dsLabels', 1);

  const unpack = tl.channel('unpack', 0);
  const kept = tl.channel('kept', 0); // 0..3
  const swap = tl.channel('swap', 0);
  const swapIn = tl.channel('swapIn', 0);
  const adapted = tl.channel('adapted', 0);
  const tilesOut = tl.channel('tilesOut', 0);

  const band1 = tl.channel('band1', 0);
  const band2 = tl.channel('band2', 0);
  const filter = tl.channel('filter', 0);

  const flip = tl.channel('flip', 0); // scores → point changes
  const bars = tl.channel('bars', 0); // 0..5 families
  const deltaTitle = tl.channel('deltaTitle', 0);
  const fails = tl.channel('fails', 0);
  const stamps = tl.channel('stamps', 0); // 0..3

  const away = tl.channel('away', 0);
  const icons = tl.channel('icons', 0); // 0..4
  const path = tl.channel('path', 0);
  const iconsOut = tl.channel('iconsOut', 0);

  const harness = tl.channel('harness', 0);
  const model = tl.channel('model', 0);
  const universal = tl.channel('universal', 0);
  const strike = tl.channel('strike', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0 — hold the model fixed; 92.1 with the developed profile; 83.1 published, not rerun
  tl.tween(chip, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(clampP, 1, { at: voice.on(0, 'fixed') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(clampP, 1.0001, { at: voice.on(0, 'fixed') + 0.4, dur: 3.5, ease: ease.linear });
  tl.tween(prof, 1, { at: voice.on(0, 'developed') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(place, 1, { at: voice.on(0, 'model#2'), dur: 1.4, ease: ease.move });
  tl.tween(gptDot, 1, { at: voice.on(0, 'ninety-two') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(gptRef, 1, { at: voice.on(0, 'eighty-three') - 0.1, dur: 0.6, ease: ease.enter });

  // line 1 — freeze; Sol 95.28 raw; Luna 76.7 → 85.4
  tl.tween(lock, 1, { at: voice.on(1, 'Freeze') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(solRow, 1, { at: voice.on(1, 'next') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(solRef, 1, { at: voice.on(1, 'Sol') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(solDot, 1, { at: voice.on(1, 'ninety-five') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(lunaRow, 1, { at: voice.on(1, 'Luna') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lunaRef, 1, { at: voice.on(1, 'seventy-six') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lunaMove, 1, { at: voice.on(1, 'to#2') - 0.05, dur: 1.0, ease: ease.move });

  // line 2 — raw, then the flagged runs scored as zero
  tl.tween(gptLabels, 0, { at: voice.at(2) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(rawTag, 1, { at: voice.on(2, 'raw') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(solRefL, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(solV, 94.38, { at: voice.on(2, 'zero') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(tick94, 1, { at: voice.on(2, 'ninety-four') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(solV, 93.26, { at: voice.on(2, 'nine') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(tick93, 1, { at: voice.on(2, 'ninety-three') - 0.05, dur: 0.5, ease: ease.enter });

  // line 3 — the provider boundary; 82.7 → 82.0
  tl.tween(lunaLabels, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(rawTag, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(wall, 1, { at: voice.on(3, 'Cross') - 0.05, dur: 1.2, ease: ease.pop });
  tl.tween(dsRow, 1, { at: voice.on(3, 'exact') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lockDown, 1, { at: voice.on(3, 'frozen') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(dsRef, 1, { at: voice.on(3, 'eighty-two') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dsV, 82.0, { at: voice.on(3, 'down') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(drop, 1, { at: voice.on(3, 'zero') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4 — keep the runtime, structure, method; adapt the practices; 88.09
  tl.tween(solLabels, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(unpack, 1, { at: voice.on(4, 'Keep') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(kept, 1, { at: voice.on(4, 'runtime') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(kept, 2, { at: voice.on(4, 'runbook') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(kept, 3, { at: voice.on(4, 'failure-analysis') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(swapIn, 1, { at: voice.on(4, 'concrete') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(swap, 1, { at: voice.on(4, 'practices') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(adapted, 1, { at: voice.on(4, 'practices'), dur: 0.6, ease: ease.move });
  tl.tween(dsV, 88.09, { at: voice.on(4, 'reaches') - 0.1, dur: 1.0, ease: ease.move });

  // line 5 — transfer is a hierarchy
  tl.tween(dsLabels, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(tilesOut, 1, { at: voice.at(5) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(band1, 1, { at: voice.on(5, 'Exact') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(band2, 1, { at: voice.on(5, 'structure') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(filter, 1, { at: voice.on(5, 'model-specific') - 0.05, dur: 0.7, ease: ease.enter });

  // line 6 — task families: the axis flips to change in points
  tl.tween(flip, 1, { at: voice.on(6, 'Task') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(deltaTitle, 1, { at: voice.on(6, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(bars, 1, { at: voice.on(6, 'Budget') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(bars, 2, { at: voice.on(6, 'machine') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(bars, 3, { at: voice.on(6, 'mismatched') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(bars, 4, { at: voice.on(6, 'profiles') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(bars, 5, { at: voice.on(6, 'families') - 0.25, dur: 0.6, ease: ease.move });

  // line 7 — keep, revise, remove
  tl.tween(fails, 1, { at: voice.on(7, 'harness'), dur: 3.4, ease: ease.linear });
  tl.tween(stamps, 1, { at: voice.on(7, 'preserve') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(stamps, 2, { at: voice.on(7, 'revise') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(stamps, 3, { at: voice.on(7, 'remove') - 0.05, dur: 0.4, ease: ease.pop });

  // line 8 — retrace the run
  tl.tween(away, 1, { at: voice.on(8, 'retrace'), dur: 1.0, ease: ease.move });
  tl.tween(path, 1, { at: voice.on(8, 'retrace') + 0.4, dur: 1.4, ease: ease.draw });
  tl.tween(icons, 1, { at: voice.on(8, 'durable') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(icons, 2, { at: voice.on(8, 'checked') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(icons, 3, { at: voice.on(8, 'ledger') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(icons, 4, { at: voice.on(8, 'selected') - 0.1, dur: 0.6, ease: ease.enter });

  // line 9 — harness scaling beside model scaling; not one runbook for everything
  tl.tween(iconsOut, 1, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(harness, 1, { at: voice.on(9, 'Harness'), dur: 1.2, ease: ease.move });
  tl.tween(model, 1, { at: voice.on(9, 'model'), dur: 0.9, ease: ease.move });
  tl.tween(universal, 1, { at: voice.on(9, 'does') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(9, 'universal') - 0.1, dur: 0.5, ease: ease.draw });

  return {
    tl, cam, life, solRefL, chip, clampP, prof, place, gptDot, gptRef, gptLabels, lock, solRow, solRef, solDot, lunaRow, lunaRef,
    lunaMove, lunaLabels, rawTag, solV, tick94, tick93, solLabels, wall, dsRow, lockDown, dsRef, dsV, drop, dsLabels,
    unpack, kept, swap, swapIn, adapted, tilesOut, band1, band2, filter, flip, bars, deltaTitle, fails, stamps, away, path, icons,
    iconsOut, harness, model, universal, strike,
  };
}
const scene = buildScene();

/** a small runbook: the profile */
function Profile({ x, y, k = 1, opacity = 1 }: { x: number; y: number; k?: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      {[0, 1, 2, 3].map((i) => (
        <Station key={i} r={rectAt(x + (i - 1.5) * 30 * k, y, 24 * k, 22 * k)} uid={UID} />
      ))}
    </g>
  );
}

function Dot({ x, y, p, color = GREEN_LIT }: { x: number; y: number; p: number; color?: string }) {
  if (p <= 0.004) return null;
  return (
    <g opacity={clamp01(p * 2)}>
      <circle cx={x} cy={y} r={30 * p} fill={`url(#${UID}-greenGlow)`} />
      <circle cx={x} cy={y} r={13 * Math.min(1.15, p)} fill={color} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
    </g>
  );
}
function Ring({ x, y, p, color = SOFT }: { x: number; y: number; p: number; color?: string }) {
  if (p <= 0.004) return null;
  return <circle cx={x} cy={y} r={11} fill="#0d1118" stroke={color} strokeWidth={3} opacity={p} />;
}

const TILES = ['runtime', 'runbook structure', 'failure analysis', 'concrete practices'];

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const place = smooth(s.get(scene.place));
  const flip = s.get(scene.flip);
  const away = s.get(scene.away);
  const chart = 1 - smooth(flip); // score chart visible
  const rowsK = 1 - smooth(flip); // rows squash into the zero line
  const ry = (y: number) => lerp(ZERO_Y, y, rowsK);

  const gptDot = s.get(scene.gptDot);
  const gptRef = s.get(scene.gptRef);
  const gptL = s.get(scene.gptLabels);
  const solRow = s.get(scene.solRow);
  const solRef = s.get(scene.solRef);
  const solDot = s.get(scene.solDot);
  const solV = s.get(scene.solV);
  const solL = s.get(scene.solLabels);
  const tick94 = s.get(scene.tick94);
  const tick93 = s.get(scene.tick93);
  const lunaRow = s.get(scene.lunaRow);
  const lunaRef = s.get(scene.lunaRef);
  const lunaMove = s.get(scene.lunaMove);
  const lunaL = s.get(scene.lunaLabels);
  const lunaV = lerp(76.7, 85.4, lunaMove);
  const wall = s.get(scene.wall);
  const dsRow = s.get(scene.dsRow);
  const dsRef = s.get(scene.dsRef);
  const dsV = s.get(scene.dsV);
  const dsL = s.get(scene.dsLabels);
  const drop = s.get(scene.drop);
  const band1 = s.get(scene.band1);
  const band2 = s.get(scene.band2);
  const filter = s.get(scene.filter);

  // the opening chip: centre → names column
  const chipX = lerp(520, NAME_X, place);
  const chipY = lerp(300, ROW.gpt, place);
  const chipSize = lerp(62, 30, place);
  const clampP = s.get(scene.clampP);
  const prof = s.get(scene.prof);
  const lock = s.get(scene.lock);
  const lockDown = smooth(s.get(scene.lockDown));
  const unpack = s.get(scene.unpack);
  const profX = lerp(880, SIDE_X + 60, place);
  const profY = lerp(lerp(300, ROW.gpt, place), ROW.ds, lockDown);
  const profOp = prof * (1 - clamp01(unpack * 1.5)) * chart;

  const bars = s.get(scene.bars);
  const deltaOn = smooth(flip) * (1 - away);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />

      {/* ── the score chart ─────────────────────────────────────────── */}
      {chart > 0.004 && (
        <g opacity={chart}>
          {/* hierarchy bands, behind everything */}
          {band1 > 0 && <rect x={40} y={ROW.gpt - 52} width={SIDE_X - 60 + (1 - band1) * 0} height={WALL_Y - ROW.gpt + 40} rx={20} fill={GREEN_LIT} fillOpacity={0.07 * band1} stroke={GREEN_LIT} strokeOpacity={0.35 * band1} strokeWidth={2} />}
          {band2 > 0 && <rect x={40} y={WALL_Y + 14} width={SIDE_X - 60} height={ROW.ds - WALL_Y + 22} rx={20} fill="#7fb0ff" fillOpacity={0.07 * band2} stroke="#7fb0ff" strokeOpacity={0.4 * band2} strokeWidth={2} />}

          {/* the axis, arriving with the first dot */}
          {place > 0.02 &&
            TICKS.map((v) => {
              const p = clamp01(place * 1.3 - 0.3);
              return (
                <g key={v} opacity={p}>
                  <line x1={xv(v)} x2={xv(v)} y1={lerp(AXIS_Y, ROW.gpt - 46, p)} y2={AXIS_Y} stroke="#ffffff" strokeOpacity={0.09} strokeWidth={1.5} />
                  {TICK_LABEL[v] && <Label x={xv(v)} y={AXIS_Y + 32} text={TICK_LABEL[v]} size={22} color={DIM} />}
                </g>
              );
            })}
          {place > 0.02 && <line x1={X0 - 10} x2={lerp(X0, X1 + 10, clamp01(place * 1.3 - 0.3))} y1={AXIS_Y} y2={AXIS_Y} stroke={DIM} strokeWidth={2} />}

          {/* the provider wall */}
          {wall > 0.004 && (
            <g>
              <line x1={40} x2={40 + (SIDE_X - 60) * Math.min(1, wall)} y1={WALL_Y - (1 - Math.min(1, wall)) * 160} y2={WALL_Y} stroke="#c9d3e3" strokeWidth={4} />
              <Label x={X1 - 6} y={WALL_Y - 12} text="provider boundary" size={24} weight={700} color="#c9d3e3" anchor="end" opacity={clamp01(wall * 2 - 1)} />
            </g>
          )}

          {/* GPT-5.5 */}
          <g transform={`translate(0, ${ry(ROW.gpt) - ROW.gpt})`}>
            {gptRef > 0 && <line x1={xv(83.1)} x2={xv(92.1)} y1={ROW.gpt} y2={ROW.gpt} stroke={GREEN_LIT} strokeOpacity={0.35 * gptRef} strokeWidth={4} />}
            <Ring x={xv(83.1)} y={ROW.gpt} p={gptRef} />
            <Dot x={xv(92.1)} y={ROW.gpt} p={gptDot} />
            <g opacity={gptL}>
              <Label x={xv(92.1)} y={ROW.gpt - 26} text="92.1" size={34} weight={800} color={GREEN_LIT} opacity={clamp01(gptDot * 2)} />
              <line x1={xv(92.1) + 18} x2={SIDE_X - 4} y1={ROW.gpt} y2={ROW.gpt} stroke={GREEN_LIT} strokeOpacity={0.35 * clamp01(gptDot * 2) * (1 - lockDown)} strokeWidth={2} strokeDasharray="3 7" />
              <Label x={xv(83.1)} y={ROW.gpt - 26} text="83.1" size={30} weight={700} color={SOFT} opacity={gptRef} />
              <Label x={xv(83.1) - 22} y={ROW.gpt + 8} text="published, not rerun" size={22} color={DIM} anchor="end" opacity={gptRef} />
            </g>
          </g>

          {/* GPT-5.6 Sol */}
          {solRow > 0.004 && (
            <g opacity={solRow} transform={`translate(0, ${ry(ROW.sol) - ROW.sol})`}>
              <Label x={NAME_X} y={ROW.sol + 10} text="GPT-5.6 Sol" size={28} weight={700} color="#ffffff" anchor="start" />
              {solRef > 0 && <line x1={xv(84.9)} x2={xv(solV)} y1={ROW.sol} y2={ROW.sol} stroke={GREEN_LIT} strokeOpacity={0.35 * solDot} strokeWidth={4} />}
              <Ring x={xv(84.9)} y={ROW.sol} p={solRef} />
              {/* the raw score stays as a tick once the dot slides back */}
              {solV < 95.27 && <line x1={xv(95.28)} x2={xv(95.28)} y1={ROW.sol - 16} y2={ROW.sol + 16} stroke={GREEN_LIT} strokeWidth={3} />}
              {tick94 > 0 && solV < 94.37 && <line x1={xv(94.38)} x2={xv(94.38)} y1={ROW.sol - 16} y2={ROW.sol + 16} stroke={GREEN_LIT} strokeOpacity={0.8} strokeWidth={3} />}
              <Dot x={xv(solV)} y={ROW.sol} p={solDot} />
              <g opacity={solL}>
                <Label x={xv(84.9)} y={ROW.sol - 26} text="84.9" size={28} weight={700} color={SOFT} opacity={solRef * s.get(scene.solRefL)} />
                <Label x={xv(84.9) - 22} y={ROW.sol + 8} text="reference" size={22} color={DIM} anchor="end" opacity={solRef * s.get(scene.solRefL)} />
                <Label x={xv(95.28)} y={ROW.sol - 26} text="95.28" size={32} weight={800} color={GREEN_LIT} opacity={clamp01(solDot * 2)} />
                <Label x={xv(95.28) + 22} y={ROW.sol + 8} text="424/445" size={22} color={GREEN_LIT} anchor="start" opacity={clamp01(solDot * 2) * (1 - tick94)} />
                <Label x={xv(94.38)} y={ROW.sol + 46} text="94.38" size={28} weight={800} color={GREEN_LIT} opacity={tick94} />
                <Label x={xv(94.38)} y={ROW.sol + 72} text="4 flagged as zero" size={20} color={SOFT} opacity={tick94} />
                <Label x={xv(93.26) - 14} y={ROW.sol - 26} text="93.26" size={28} weight={800} color={GREEN_LIT} anchor="end" opacity={tick93} />
                <Label x={xv(93.26) - 14} y={ROW.sol - 56} text="all 9 flagged as zero" size={20} color={SOFT} anchor="end" opacity={tick93} />
              </g>
            </g>
          )}

          {/* GPT-5.6 Luna */}
          {lunaRow > 0.004 && (
            <g opacity={lunaRow} transform={`translate(0, ${ry(ROW.luna) - ROW.luna})`}>
              <Label x={NAME_X} y={ROW.luna + 10} text="GPT-5.6 Luna" size={28} weight={700} color="#ffffff" anchor="start" />
              {lunaMove > 0 && <line x1={xv(76.7)} x2={xv(lunaV)} y1={ROW.luna} y2={ROW.luna} stroke={GREEN_LIT} strokeOpacity={0.45} strokeWidth={4} />}
              <Ring x={xv(76.7)} y={ROW.luna} p={lunaRef} />
              <Dot x={xv(lunaV)} y={ROW.luna} p={lunaMove > 0 ? 1 : 0} />
              <g opacity={lunaL}>
                <Label x={xv(76.7)} y={ROW.luna - 26} text="76.7" size={28} weight={700} color={SOFT} opacity={lunaRef} />
                <Label x={xv(85.4)} y={ROW.luna - 26} text="85.4" size={32} weight={800} color={GREEN_LIT} opacity={clamp01((lunaMove - 0.6) * 2.5)} />
              </g>
            </g>
          )}

          {/* DeepSeek-V4 Flash */}
          {dsRow > 0.004 && (
            <g opacity={dsRow} transform={`translate(0, ${ry(ROW.ds) - ROW.ds})`}>
              <Label x={NAME_X} y={ROW.ds + 10} text="DeepSeek-V4 Flash" size={26} weight={700} color="#ffffff" anchor="start" />
              <Ring x={xv(82.7)} y={ROW.ds} p={dsRef} />
              {dsV > 82.71 && <line x1={xv(82.7)} x2={xv(dsV)} y1={ROW.ds} y2={ROW.ds} stroke={GREEN_LIT} strokeOpacity={0.45} strokeWidth={4} />}
              <Dot x={xv(dsV)} y={ROW.ds} p={dsRef} color={dsV < 82.69 ? RED_LIT : GREEN_LIT} />
              {dsV < 82.65 && dsV > 81.9 && drop > 0 && <path d={`M${xv(82.7) - 2},${ROW.ds + 26} L${xv(82.0) + 4},${ROW.ds + 26}`} stroke={RED_LIT} strokeWidth={3} markerEnd="" />}
              <g opacity={dsL}>
                <Label x={xv(82.7) + 10} y={ROW.ds - 26} text="82.7" size={28} weight={700} color={SOFT} anchor="start" opacity={dsRef * (1 - clamp01((dsV - 83) * 2))} />
                <Label x={xv(82.0) - 10} y={ROW.ds - 26} text="82.0" size={28} weight={800} color={RED_LIT} anchor="end" opacity={drop * (1 - clamp01((dsV - 83) * 2))} />
                <Label x={xv(82.0) - 30} y={ROW.ds + 10} text="−0.7" size={28} weight={800} color={RED_LIT} anchor="end" opacity={drop * (1 - clamp01((dsV - 83) * 2))} />
                <Label x={xv(88.09)} y={ROW.ds - 26} text="88.09" size={32} weight={800} color={GREEN_LIT} opacity={clamp01((dsV - 87.6) * 2)} />
                <Label x={xv(88.09) + 24} y={ROW.ds + 8} text="392/445 · standard timeouts" size={21} color={GREEN_LIT} anchor="start" opacity={clamp01((dsV - 87.6) * 2)} />
              </g>
            </g>
          )}

          {/* right column: the profile, its lock, its pieces */}
          <Label x={SIDE_X + 130} y={ROW.gpt + 8 + (ROW.ds - ROW.gpt) * lockDown} text={lockDown > 0.5 ? 'frozen profile' : 'profile frozen'} size={24} color={SOFT} anchor="start" opacity={clamp01(lock) * (1 - clamp01(unpack * 2))} />
          <Padlock x={SIDE_X + 60} y={profY - 22 + (1 - clamp01(lock)) * -20} size={28} shut={clamp01(lock)} opacity={clamp01(lock) * (1 - clamp01(unpack * 2))} color={SOFT} />
          <Label x={SIDE_X} y={ROW.sol + 8} text="raw · not a final result" size={22} color={AMBER_LIT} anchor="start" opacity={s.get(scene.rawTag)} />
          {unpack > 0.004 &&
            TILES.map((name, i) => {
              const tOut = s.get(scene.tilesOut);
              const shown = i < 3 ? clamp01(s.get(scene.kept) - i) : clamp01(s.get(scene.swapIn));
              const p = Math.min(clamp01(unpack * 2), shown) * (1 - tOut);
              if (p <= 0.004) return null;
              const y0 = lerp(ROW.ds, 186 + i * 52, p);
              const isPractice = i === 3;
              const sw = isPractice ? s.get(scene.swap) : 0;
              const k = clamp01(s.get(scene.kept) - i);
              const w = 300;
              return (
                <g key={name} opacity={p * (1 - sw)} transform={`translate(${sw * 60}, 0)`}>
                  <rect x={SIDE_X + 6} y={y0 - 20} width={w} height={42} rx={10} fill="#1a2029" stroke={isPractice ? DIM : GREEN_LIT} strokeOpacity={0.6} strokeWidth={1.5} />
                  <Label x={SIDE_X + 26} y={y0 + 8} text={name} size={23} weight={650} color="#ffffff" anchor="start" />
                  {!isPractice && <Tick x={SIDE_X + w - 20} y={y0} size={22} p={k} width={4.5} />}
                </g>
              );
            })}
          {(() => {
            const a = s.get(scene.adapted) * (1 - s.get(scene.tilesOut));
            if (a <= 0.004) return null;
            const y0 = 186 + 3 * 52;
            return (
              <g opacity={a} transform={`translate(${(1 - a) * -40}, 0)`}>
                <rect x={SIDE_X + 6} y={y0 - 20} width={300} height={42} rx={10} fill="#16302c" stroke="#8fd3d0" strokeWidth={2} />
                <Label x={SIDE_X + 26} y={y0 + 8} text="adapted practices" size={23} weight={700} color="#bff0ec" anchor="start" />
              </g>
            );
          })()}
          <Label x={SIDE_X + 6} y={160} text="kept:" size={22} color={GREEN_LIT} anchor="start" opacity={clamp01(s.get(scene.kept)) * (1 - s.get(scene.tilesOut))} />

          {/* hierarchy labels */}
          <g opacity={band1}>
            <Label x={SIDE_X} y={196} text="nearby models:" size={24} color={GREEN_LIT} anchor="start" />
            <Label x={SIDE_X} y={228} text="exact controls" size={26} weight={700} color={GREEN_LIT} anchor="start" />
          </g>
          <g opacity={filter}>
            <Funnel x={SIDE_X + 30} y={WALL_Y - 40} w={56} h={56} />
            <Label x={SIDE_X + 70} y={WALL_Y - 52} text="model-specific rules:" size={21} color="#bff0ec" anchor="start" />
            <Label x={SIDE_X + 70} y={WALL_Y - 24} text="through a filter" size={23} weight={700} color="#bff0ec" anchor="start" />
          </g>
          <g opacity={band2}>
            <Label x={SIDE_X} y={ROW.ds - 2} text="farther: structure" size={24} weight={700} color="#a9c8ff" anchor="start" />
            <Label x={SIDE_X} y={ROW.ds + 26} text="+ how it was developed" size={21} color="#a9c8ff" anchor="start" />
          </g>
        </g>
      )}

      {/* the opening: one model, held fixed, given a profile */}
      {s.get(scene.chip) > 0.004 && (
        <g opacity={s.get(scene.chip) * chart}>
          {place < 0.999 && (
            <g opacity={1 - place}>
              <rect x={520 - 150} y={300 - 80} width={300} height={160} rx={22} fill="#1b2230" stroke="#9fb0c8" strokeWidth={2.5} />
              <rect x={520 - 138} y={300 - 68} width={276} height={136} rx={16} fill="none" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2} />
              {Array.from({ length: 6 }, (_, k) => (
                <g key={k} stroke="#9fb0c8" strokeWidth={5} strokeLinecap="round">
                  <line x1={520 - 115 + k * 46} x2={520 - 115 + k * 46} y1={300 - 80} y2={300 - 104} />
                  <line x1={520 - 115 + k * 46} x2={520 - 115 + k * 46} y1={300 + 80} y2={300 + 104} />
                </g>
              ))}
            </g>
          )}
          <Label x={chipX} y={chipY + chipSize * 0.35} text="GPT-5.5" size={chipSize} weight={800} color="#ffffff" anchor={place > 0.5 ? 'start' : 'middle'} />
          {clampP > 0 && place < 0.999 && (
            <g opacity={1 - place} stroke={SOFT} strokeWidth={6} fill="none" strokeLinecap="round">
              <path d={`M${520 - 172 + (1 - clampP) * -50},${196} h-24 v208 h24`} />
              <path d={`M${520 + 172 + (1 - clampP) * 50},${196} h24 v208 h-24`} />
            </g>
          )}
          <Label x={520} y={460} text="same model" size={30} color={SOFT} opacity={clamp01(clampP) * (1 - place)} />
        </g>
      )}
      <Profile x={profX} y={profY} k={lerp(2.2, 1, place)} opacity={profOp} />
      <Label x={lerp(880, SIDE_X + 130, place)} y={lerp(372, ROW.gpt + 8, place)} text="developed profile" size={lerp(28, 22, place)} color={GREEN_LIT} anchor={place > 0.5 ? 'start' : 'middle'} opacity={prof * (1 - clamp01(lock * 2)) * chart} />

      {/* ── point changes on task families ───────────────────────────── */}
      {deltaOn > 0.004 && (
        <g opacity={deltaOn} transform={`translate(0, ${away * -30})`}>
          <line x1={140} x2={lerp(640, 1180, smooth(flip))} y1={ZERO_Y} y2={ZERO_Y} stroke={DIM} strokeWidth={2.5} />
          <Label x={1210} y={100} text="first frozen profiles: change in points" size={26} color={SOFT} anchor="end" opacity={s.get(scene.deltaTitle)} />
          {FAMILIES.map((f, i) => {
            const p = smooth(clamp01(bars - i));
            if (p <= 0.004) return null;
            const h = Math.abs(f.d) * PX_PT * p;
            const up = f.d > 0;
            const col = i === 4 ? '#a8c7a8' : up ? GREEN_LIT : RED_LIT;
            const w = i === 4 ? 90 : 116;
            const y = up ? ZERO_Y - h : ZERO_Y;
            return (
              <g key={f.a}>
                <rect x={f.x - w / 2} y={y} width={w} height={Math.max(1, h)} rx={6} fill={col} fillOpacity={0.9} />
                <rect x={f.x - w / 2} y={y} width={w} height={Math.max(1, h)} rx={6} fill="none" stroke="#ffffff" strokeOpacity={0.25} />
                <Label x={f.x} y={up ? y - 14 : y + h + 36} text={fmtD(f.d)} size={i === 4 ? 30 : 36} weight={800} color={col} opacity={p} />
                <text x={f.x} y={up ? ZERO_Y + 36 : ZERO_Y - 48} fontSize={24} fontWeight={700} fontFamily={ui} fill="#ffffff" fillOpacity={p} textAnchor="middle">
                  <tspan x={f.x}>{f.a}</tspan>
                  <tspan x={f.x} dy={28}>{f.b}</tspan>
                </text>
                {i === 4 && <Label x={f.x} y={ZERO_Y + 96} text="84.67 → 85.22" size={22} color={SOFT} opacity={p} />}
              </g>
            );
          })}
          {/* failures drifting past, not kept */}
          {(() => {
            const f = s.get(scene.fails);
            if (f <= 0 || f >= 1) return null;
            return Array.from({ length: 12 }, (_, k) => {
              const u = clamp01(f * 1.5 - (k / 12) * 0.5);
              if (u <= 0 || u >= 1) return null;
              const x = 120 + hash(k * 7.1) * 1040;
              const y = 60 + u * 140 + hash(k) * 40;
              return <Cross key={k} x={x} y={y} size={16} width={3.5} color="#d48a7d" opacity={bump(u) * 0.7} />;
            });
          })()}
          {[
            { text: 'keep the boundary', x: 345, y: 268, tilt: -6, color: GREEN_LIT },
            { text: 'revise', x: 630, y: 262, tilt: 5, color: AMBER_LIT },
            { text: 'remove', x: 820, y: 262, tilt: -5, color: RED_LIT },
          ].map((st, i) => {
            const p = clamp01(s.get(scene.stamps) - i);
            if (p <= 0.004) return null;
            const w = textWidth(st.text, 30, 800) + 36;
            return (
              <g key={st.text} opacity={Math.min(1, p)} transform={`translate(${st.x}, ${st.y}) rotate(${st.tilt}) scale(${lerp(1.6, 1, Math.min(1, p))})`}>
                <rect x={-w / 2} y={-28} width={w} height={56} rx={10} fill="#0e1218" fillOpacity={0.9} stroke={st.color} strokeWidth={3.5} />
                <Label x={0} y={10} text={st.text} size={30} weight={800} color={st.color} />
              </g>
            );
          })}
        </g>
      )}

      {/* ── the run, retraced ────────────────────────────────────────── */}
      {(() => {
        const n = s.get(scene.icons);
        const out = s.get(scene.iconsOut);
        if ((n <= 0.004 && s.get(scene.path) <= 0.004) || out >= 1) return null;
        const xs = [200, 490, 790, 1080];
        const y = 270;
        const pathP = s.get(scene.path);
        return (
          <g opacity={1 - out} transform={`translate(0, ${out * -20})`}>
            <line x1={xs[0] - 120} x2={lerp(xs[0] - 120, xs[3] + 120, pathP)} y1={y} y2={y} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={3} strokeDasharray="4 10" />
            {n > 0.004 && (() => {
              const f = clamp01(n / 4) * 4;
              let x = lerp(xs[0] - 120, xs[0], Math.min(1, f));
              if (f > 1) {
                const i = Math.min(2, Math.floor(f - 1));
                x = lerp(xs[i], xs[i + 1], clamp01(f - 1 - i));
              }
              return <circle cx={x} cy={y - 96} r={7} fill={AMBER_LIT} opacity={0.9} />;
            })()}
            {[0, 1, 2, 3].map((i) => {
              const p = clamp01(n - i);
              const ghost = clamp01(pathP * 4 - i * 0.8);
              if (p <= 0.004 && ghost <= 0.004) return null;
              const x = xs[i];
              const k = lerp(1.05, 1.25, smooth(p));
              const lab = ['durable phase', 'checked gate', 'ledger', 'selected practices'][i];
              return (
                <g key={i} opacity={Math.max(ghost * 0.28, clamp01(p * 1.5))}>
                  <g transform={`translate(${x}, ${y}) scale(${k}) translate(${-x}, ${-y})`}>
                    {i === 0 && (
                      <g>
                        <Station r={rectAt(x, y, 160, 110)} uid={UID} name={p > 0.01 ? PHASES[1] : undefined} nameOpacity={p} fontSize={30} />
                        <Pointer r={rectAt(x, y, 160, 110)} uid={UID} pad={10} label="" pulse={0.5 + 0.5 * Math.sin(t * 2)} />
                      </g>
                    )}
                    {i === 1 && (
                      <g>
                        <Gate x={x + 40} y={y - 80} h={160} uid={UID} w={22} />
                        <Token x={x - 70} y={y} scale={0.8} opacity={p} />
                      </g>
                    )}
                    {i === 2 && <LedgerCard r={rectAt(x, y, 170, 160)} uid={UID} title={p > 0.01 ? 'run' : ''} rows={3} rowH={30} headH={44} titleSize={24} />}
                    {i === 3 && <Funnel x={x} y={y} w={140} h={140} />}
                  </g>
                  <Label x={x} y={y + 150} opacity={p} text={lab} size={32} weight={700} color={i === 0 ? AMBER_LIT : i === 1 ? '#ffb3a1' : i === 2 ? '#a9c8ff' : '#bff0ec'} />
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* ── model scaling beside harness scaling ─────────────────────── */}
      {(() => {
        const h = s.get(scene.harness);
        const m = s.get(scene.model);
        if (h <= 0.004 && m <= 0.004) return null;
        const rows = [
          { name: 'harness change', sub: 'StateM, same model', d: HARNESS, txt: '+9.0', from: '83.1 → 92.1', y: 226, p: h, col: GREEN_LIT },
          { name: 'model upgrade', sub: 'GPT-5.5 → 5.6 Sol', d: MODEL, txt: '+1.8', from: '83.1 → 84.9', y: 360, p: m, col: SOFT },
        ];
        return (
          <g>
            <line x1={BASE_X} x2={BASE_X} y1={160} y2={426} stroke={DIM} strokeWidth={2.5} opacity={clamp01(h * 2)} />
            <Label x={BASE_X} y={144} text="0" size={22} color={DIM} opacity={clamp01(h * 2)} />
            {rows.map((r) => {
              if (r.p <= 0.004) return null;
              const w = r.d * PX_BIG * smooth(r.p);
              return (
                <g key={r.name} opacity={clamp01(r.p * 3)}>
                  <Label x={BASE_X - 22} y={r.y + 4} text={r.name} size={32} weight={800} color="#ffffff" anchor="end" />
                  <Label x={BASE_X - 22} y={r.y + 36} text={r.sub} size={22} color={DIM} anchor="end" />
                  <rect x={BASE_X} y={r.y - 36} width={Math.max(2, w)} height={72} rx={8} fill={r.col} fillOpacity={r.col === SOFT ? 0.7 : 0.92} />
                  {r.p >= 1 && r.col !== SOFT && (() => {
                    const u = (t * 0.18 + (r.col === SOFT ? 0.5 : 0)) % 1;
                    const sx = BASE_X + u * (w + 120) - 60;
                    const x0 = Math.max(BASE_X, sx - 40);
                    const x1 = Math.min(BASE_X + w, sx + 40);
                    return x1 > x0 ? <rect x={x0} y={r.y - 36} width={x1 - x0} height={72} fill="#ffffff" opacity={0.22 * bump((sx - BASE_X + 60) / (w + 120))} /> : null;
                  })()}
                  {r.p >= 1 && r.col !== SOFT && <circle cx={BASE_X + w + 96} cy={r.y} r={70} fill={`url(#${UID}-greenGlow)`} opacity={0.45 + 0.3 * Math.sin(t * 1.6)} />}
                  <Label x={BASE_X + w + 20} y={r.y + 26} text={r.txt} size={78} weight={800} color={r.col} anchor="start" opacity={clamp01(r.p * 2 - 0.6)} />
                  <Label x={BASE_X + 16} y={r.y + 66} text={r.from} size={22} color={DIM} anchor="start" opacity={clamp01(r.p * 2 - 0.6)} />
                </g>
              );
            })}
            {(() => {
              const u = s.get(scene.universal);
              if (u <= 0.004) return null;
              const st = s.get(scene.strike);
              return (
                <g opacity={u}>
                  {[0, 1, 2, 3].map((i) => (
                    <Station key={i} r={rectAt(470 + i * 115, 482, 96, 46)} uid={UID} name={PHASES[i]} fontSize={18} nameOpacity={0} />
                  ))}
                  <line x1={400} y1={512} x2={lerp(400, 880, st)} y2={452} stroke={RED_LIT} strokeWidth={7} strokeLinecap="round" />
                  <Label x={980} y={490} text="not one runbook" size={32} weight={800} color="#ffffff" anchor="start" opacity={u} />
                  <Label x={980} y={526} text="for everything" size={32} weight={800} color="#ffffff" anchor="start" opacity={u} />
                </g>
              );
            })()}
          </g>
        );
      })()}
    </Camera>
  );
}
export const vizScene = () => scene;
