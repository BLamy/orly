// The Geometry of Coexistence, chapter 1: four score bars sink under multi-stage SFT and rise under multi-stage RL,
// then the checkpoint that ran the stages opens into its weights.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Badge,
  CastDefs,
  DIM,
  Glow,
  INK,
  Label,
  Pearl,
  RL,
  SFT,
  SOFT,
  TASKS,
  WHITE,
  WeightGrid,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  textWidth,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'parallel-rl-coexistence-1';

// Table 1, accuracy %, columns Math, Science, Logic, Code.
const BASE = [83.1, 34.9, 31.0, 15.0];
const AFTER_SFT = [78.2, 31.1, 9.0, 14.3];
const AFTER_RL = [86.6, 49.3, 43.0, 17.3];

// ── bar geometry ─────────────────────────────────────────────────────────
const X0 = 250;
const X100 = 990;
const xOf = (v: number) => X0 + ((X100 - X0) * v) / 100;
const rowY = (i: number, sq: number) => lerp(222 + 76 * i, 150 + 50 * i, sq);
const barH = (sq: number) => lerp(42, 30, sq);

// ── the stage track along the top ─────────────────────────────────────────
const TRACK_Y = 100;
const START_X = 150;
const END_X = 1072;
// Appendix A.2 order: Math, Science, Code, Logic.
const ORDER = [0, 1, 3, 2];
const STOP_X = [384, 556, 728, 900];
const runX = (r: number) => lerp(START_X, END_X, r);
const stopAt = (k: number) => (STOP_X[k] - START_X) / (END_X - START_X);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const dotIn = tl.channel('dotIn', 0);
  const modelName = tl.channel('modelName', 0);
  const seeds = tl.channel('seeds', 0);
  const grow = TASKS.map((_, i) => tl.channel(`grow${i}`, 0));
  const vals = tl.channel<number[]>('vals', BASE.slice());
  const startLbl = tl.channel('startLbl', 0);
  const axis = tl.channel('axis', 0);
  const track = tl.channel('track', 0);
  const run = tl.channel('run', 0);
  const trackLbl = tl.channel('trackLbl', 0);
  const pillText = tl.channel('pillText', 0);
  const axisLbl = tl.channel('axisLbl', 0);
  const badge = tl.channel('badge', 0);
  const toRL = tl.channel('toRL', 0);
  const focus = tl.channel('focus', 0);
  const callA = tl.channel('callA', 0);
  const callB = tl.channel('callB', 0);
  const stamp = tl.channel('stamp', 0);
  const wipe = tl.channel('wipe', 0);
  const overLbl = tl.channel('overLbl', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const stair = tl.channel('stair', 0);
  const squeeze = tl.channel('squeeze', 0);
  const avgRL = tl.channel('avgRL', 0);
  const avgSFT = tl.channel('avgSFT', 0);
  const split = tl.channel('split', 0);
  const barsOut = tl.channel('barsOut', 0);
  const big = tl.channel('big', 0);
  const qMark = tl.channel('qMark', 0);
  const open = tl.channel('open', 0);
  const steps = [0, 1, 2].map((i) => tl.channel(`step${i}`, 0));
  const ripple = tl.channel('ripple', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — one model, four abilities
  tl.tween(dotIn, 1, { at: 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(modelName, 1, { at: voice.on(0, 'one model'), dur: 0.5, ease: ease.enter });
  tl.tween(seeds, 1, { at: voice.on(0, 'four'), dur: 1.0, ease: ease.move });
  ['math', 'science', 'logic', 'code'].forEach((w, i) => {
    tl.tween(grow[i], 1, { at: voice.on(0, w) - 0.05, dur: 0.75, ease: ease.move });
  });
  tl.tween(axis, 1, { at: voice.on(0, 'math') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(startLbl, 1, { at: voice.on(0, 'math') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(startLbl, 0, { at: voice.at(1) + 1.2, dur: 0.5, ease: ease.enter });
  tl.tween(modelName, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });

  // 1 — the checkpoint runs the stages one after another
  tl.tween(track, 1, { at: voice.at(1), dur: 0.8, ease: ease.enter });
  tl.tween(pillText, 1, { at: voice.at(1), dur: 0.8, ease: ease.enter });
  tl.tween(pillText, 0, { at: voice.at(2) + 1.2, dur: 0.6, ease: ease.enter });
  tl.tween(axisLbl, 1, { at: voice.on(0, 'math') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(axisLbl, 0, { at: voice.at(2) + 1.2, dur: 0.6, ease: ease.enter });
  tl.tween(run, 1, { at: voice.on(1, 'sends'), dur: voice.end(1) - voice.on(1, 'sends') + 0.1, ease: ease.move });
  tl.tween(trackLbl, 1, { at: voice.on(1, 'one task after another'), dur: 0.5, ease: ease.enter });
  tl.tween(trackLbl, 0, { at: voice.at(2) + 1.2, dur: 0.5, ease: ease.enter });

  // 2 — supervision: the profile sinks; Logic 31.0 → 9.0
  tl.tween(badge, 1, { at: voice.on(2, 'supervised'), dur: 0.5, ease: ease.pop });
  tl.tween(vals, AFTER_SFT, { at: voice.on(2, 'sinks') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(focus, 1, { at: voice.on(2, 'Logic'), dur: 0.8, ease: ease.move });
  tl.tween(callA, 1, { at: voice.on(2, 'thirty-one') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(callB, 1, { at: voice.on(2, 'nine') - 0.05, dur: 0.45, ease: ease.enter });

  // 3 — conflict: new learning overwrites old
  tl.tween(stamp, 1, { at: voice.on(3, 'conflict') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(wipe, 1, { at: voice.on(3, 'overwrite') - 0.05, dur: 2.0, ease: ease.linear });
  tl.tween(overLbl, 1, { at: voice.on(3, 'overwrite') - 0.05, dur: 0.5, ease: ease.enter });
  const out3 = voice.end(3) + 0.15;
  for (const ch of [callA, callB, stamp, overLbl]) tl.tween(ch, 0, { at: out3, dur: 0.5, ease: ease.enter });
  tl.tween(focus, 0, { at: out3, dur: 0.8, ease: ease.move });

  // 4 — reset, and the same four stages with RL
  tl.tween(vals, BASE, { at: voice.on(4, 'Reset'), dur: 1.0, ease: ease.move });
  tl.tween(run, 0, { at: voice.on(4, 'Reset'), dur: 1.0, ease: ease.move });
  tl.tween(run, 1, { at: voice.on(4, 'run'), dur: voice.end(4) - voice.on(4, 'run'), ease: ease.move });
  tl.tween(sameLbl, 1, { at: voice.on(4, 'same four stages'), dur: 0.5, ease: ease.enter });
  tl.tween(pillText, 1, { at: voice.on(4, 'run') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pillText, 0, { at: voice.at(5) + 1.5, dur: 0.6, ease: ease.enter });
  tl.tween(toRL, 1, { at: voice.on(4, 'reinforcement') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(sameLbl, 0, { at: voice.at(5) + 1.5, dur: 0.5, ease: ease.enter });

  // 5 — every bar passes its tick; the stages accumulate
  tl.tween(vals, AFTER_RL, { at: voice.on(5, 'finishes') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(stair, 1, { at: voice.on(5, 'accumulate') - 0.05, dur: 1.0, ease: ease.move });

  // 6 — the two averages
  tl.tween(track, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(squeeze, 1, { at: voice.at(6), dur: 1.2, ease: ease.move });
  tl.tween(avgRL, 1, { at: voice.on(6, 'gains') - 0.05, dur: 0.55, ease: ease.pop });
  tl.tween(avgSFT, 1, { at: voice.on(6, 'loses') - 0.05, dur: 0.55, ease: ease.pop });

  // 7 — the split, and what is inside the weights
  tl.tween(split, 1, { at: voice.on(7, 'split') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(barsOut, 1, { at: voice.on(7, 'split') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(big, 1, { at: voice.on(7, 'What changes'), dur: 0.9, ease: ease.move });
  tl.tween(qMark, 1, { at: voice.on(7, 'What changes') + 0.2, dur: 0.5, ease: ease.pop });
  tl.tween(open, 1, { at: voice.on(7, 'inside') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(qMark, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.enter });

  // 8 — collision, geometry, parallel merge
  ['collision', 'geometry', 'parallel merge'].forEach((w, i) => {
    tl.tween(steps[i], 1, { at: voice.on(8, w) - 0.05, dur: 0.5, ease: ease.enter });
  });
  tl.tween(ripple, 1, { at: voice.on(8, 'collision') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(ripple, 2, { at: voice.on(8, 'geometry') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(ripple, 3, { at: voice.on(8, 'parallel merge') - 0.05, dur: 1.2, ease: ease.linear });

  return {
    tl, cam, life, pillText, axisLbl, dotIn, modelName, seeds, grow, vals, startLbl, axis, track, run, trackLbl, badge, toRL, focus,
    callA, callB, stamp, wipe, overLbl, sameLbl, stair, squeeze, avgRL, avgSFT, split, barsOut, big, qMark, open,
    steps, ripple,
  };
}
const scene = buildScene();

const fmt = (v: number) => v.toFixed(1);

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const vals = g(scene.vals);
  const sq = g(scene.squeeze);
  const focus = g(scene.focus);
  const barsOut = g(scene.barsOut);
  const barsOp = 1 - barsOut;
  const run = g(scene.run);
  const track = g(scene.track);
  const stair = g(scene.stair);
  const toRL = g(scene.toRL);
  const big = g(scene.big);
  const open = g(scene.open);
  const split = g(scene.split);
  const h = barH(sq);

  // the checkpoint: which stages has it passed, and where is it
  const passed = STOP_X.map((_, k) => run >= stopAt(k) - 0.004);
  const lastK = passed.lastIndexOf(true);
  const dotColor = lastK >= 0 ? TASKS[ORDER[lastK]].color : WHITE;
  const trackX = runX(run);
  const trackY = TRACK_Y - stair * 34 * clamp01(run);
  const centre = { x: 640, y: 250 };
  const dotX = lerp(trackX, centre.x, smooth(big));
  const dotY = lerp(trackY, centre.y, smooth(big));
  const dotR = lerp(12 + 1.2 * Math.sin(life * 2.4), 58, smooth(big)) * (1 - smooth(open) * 0.9);
  const dotCol = big > 0 ? mix(dotColor, WHITE, smooth(big)) : dotColor;

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        {TASKS.map((t, i) => (
          <linearGradient key={i} id={`${UID}-bar${i}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={mix(t.color, '#0b1020', 0.55)} />
            <stop offset="100%" stopColor={t.color} />
          </linearGradient>
        ))}
        <pattern id={`${UID}-hatch`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill={SFT} opacity={0.16} />
          <line x1="0" y1="0" x2="0" y2="12" stroke={SFT} strokeWidth="4" opacity={0.6} />
        </pattern>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* ── the score axis ─────────────────────────────────────────── */}
      {barsOp > 0 && g(scene.axis) > 0 && (
        <g opacity={g(scene.axis) * barsOp}>
          <line x1={X0} y1={rowY(0, sq) - h / 2 - 16} x2={X0} y2={rowY(3, sq) + h / 2 + 16} stroke={DIM} strokeWidth={2} opacity={0.6} />
          <line
            x1={X100}
            y1={rowY(0, sq) - h / 2 - 16}
            x2={X100}
            y2={rowY(3, sq) + h / 2 + 16}
            stroke={DIM}
            strokeWidth={1.5}
            strokeDasharray="4 7"
            opacity={0.5}
          />
          <Label x={X100} y={rowY(3, sq) + h / 2 + 44} size={22} color={DIM} weight={500} opacity={1 - sq}>
            100%
          </Label>
          <Label x={(X0 + X100) / 2} y={rowY(3, sq) + h / 2 + 44} size={22} color={DIM} weight={500} opacity={g(scene.axisLbl)}>
            score = % of questions solved
          </Label>
        </g>
      )}

      {/* ── the four bars ──────────────────────────────────────────── */}
      {barsOp > 0 &&
        TASKS.map((t, i) => {
          const gr = g(scene.grow[i]);
          const seedU = clamp01(g(scene.seeds) * 1.6 - i * 0.2);
          if (seedU <= 0) return null;
          const y = rowY(i, sq);
          const v = vals[i] * smooth(gr);
          const xEnd = xOf(v);
          const xBase = xOf(BASE[i]);
          const op = barsOp * (focus > 0 && i !== 2 ? 1 - 0.62 * focus : 1);
          const nameSize = lerp(32, 26, sq);
          const numSize = lerp(40, 30, sq);
          const diff = vals[i] - BASE[i];
          const was = gr >= 1 ? clamp01((diff - 0.3) / 1.2) : 0;
          // the seed falls from the model dot to the start of its bar
          const sx = lerp(START_X, X0, smooth(seedU));
          const sy = lerp(TRACK_Y, y, smooth(seedU));
          const shine = 0.5 + 0.5 * Math.sin(life * 0.9 - i * 0.7);
          return (
            <g key={t.key} opacity={op}>
              {gr <= 0 && <circle cx={sx} cy={sy} r={h / 2.6} fill={t.color} opacity={0.9} />}
              {gr > 0 && (
                <>
                  <Label x={X0 - 22} y={y + nameSize * 0.36} size={nameSize} color={t.color} weight={800} anchor="end" opacity={clamp01(gr * 2)}>
                    {t.name}
                  </Label>
                  {/* lost ground: base tick back to the bar end */}
                  {diff < -0.2 && gr >= 1 && (
                    <rect x={xEnd} y={y - h / 2} width={xBase - xEnd} height={h} rx={6} fill={`url(#${UID}-hatch)`} stroke={SFT} strokeWidth={1.5} strokeDasharray="5 4" />
                  )}
                  <rect x={X0} y={y - h / 2} width={Math.max(h, xEnd - X0)} height={h} rx={h / 2} fill={`url(#${UID}-bar${i})`} />
                  <rect x={X0} y={y - h / 2} width={Math.max(h, xEnd - X0)} height={h} rx={h / 2} fill={`url(#${UID}-sheen)`} />
                  <Glow x={xEnd - h / 2} y={y} r={h * (1.1 + 0.25 * shine)} color={t.color} />
                  {/* the starting score tick */}
                  {gr >= 0.98 && (
                    <g>
                      <line x1={xBase} y1={y - h / 2 - 9} x2={xBase} y2={y + h / 2 + 9} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
                      <line x1={xBase} y1={y - h / 2 - 9} x2={xBase} y2={y + h / 2 + 9} stroke="#0b1020" strokeWidth={1} opacity={0.4} />
                    </g>
                  )}
                  <Label x={X100 + 26} y={y + numSize * 0.36} size={numSize} color={INK} weight={800} anchor="start" opacity={clamp01(gr * 2)} family={mono}>
                    {fmt(v)}
                  </Label>
                  {was > 0 && (
                    <Label
                      x={X100 + 26 + textWidth(fmt(v), numSize, 800) * 1.08 + 14}
                      y={y + numSize * 0.36}
                      size={lerp(22, 20, sq)}
                      color={DIM}
                      weight={500}
                      anchor="start"
                      opacity={was}
                    >
                      {`was ${fmt(BASE[i])}`}
                    </Label>
                  )}
                </>
              )}
            </g>
          );
        })}

      {/* "starting score" beside the first tick */}
      {g(scene.startLbl) > 0 && (
        <g opacity={g(scene.startLbl)}>
          <Label x={xOf(BASE[0])} y={rowY(0, 0) - 40} size={24} color={WHITE} weight={600}>
            starting score
          </Label>
          <line x1={xOf(BASE[0])} y1={rowY(0, 0) - 34} x2={xOf(BASE[0])} y2={rowY(0, 0) - 28} stroke={WHITE} strokeWidth={2} />
        </g>
      )}

      {/* ── Logic: 31.0 → 9.0, conflict ─────────────────────────────── */}
      {(() => {
        const y = rowY(2, 0);
        const xb = xOf(BASE[2]);
        const xe = xOf(AFTER_SFT[2]);
        const a = g(scene.callA);
        const b = g(scene.callB);
        const st = g(scene.stamp);
        const wp = g(scene.wipe);
        const ol = g(scene.overLbl);
        return (
          <g>
            {a > 0 && (
              <Label x={xb + 34} y={y + 22} size={60} color={WHITE} weight={800} anchor="start" opacity={a} family={mono}>
                31.0
              </Label>
            )}
            {b > 0 && (
              <Label x={xb + 34 + 160} y={y + 22} size={60} color={SFT} weight={800} anchor="start" opacity={b} family={mono}>
                → 9.0
              </Label>
            )}
            {wp > 0 && wp < 1 && ol > 0 && (
              // new learning brushing over what Logic had
              <g opacity={ol * Math.min(1, bump(wp) * 2)}>
                {(() => {
                  const x = lerp(xb, xe, smooth(wp));
                  return (
                    <g>
                      <rect x={x} y={y - 21} width={xb - x} height={42} rx={6} fill={SFT} opacity={0.35} />
                      {TASKS.map((t, k) => (
                        <rect key={k} x={x - 7} y={y - 30 + k * 15} width={14} height={15} rx={4} fill={t.color} />
                      ))}
                      <Glow x={x} y={y} r={46} color={WHITE} />
                    </g>
                  );
                })()}
              </g>
            )}
            {st > 0 && (
              <g transform={`translate(${(xb + xe) / 2},${y - 44}) rotate(-6) scale(${lerp(1.5, 1, st)})`} opacity={clamp01(st * 1.5)}>
                <rect x={-86} y={-27} width={172} height={54} rx={9} fill="#1a0b12" fillOpacity={0.88} stroke={SFT} strokeWidth={3.5} />
                <text y={13} textAnchor="middle" fontSize={37} fontWeight={900} fill={SFT} fontFamily="ui-sans-serif, system-ui" letterSpacing={2}>
                  conflict
                </text>
              </g>
            )}
            {ol > 0 && (
              <Label x={xb + 34} y={y + 84} size={30} color={SOFT} weight={600} anchor="start" opacity={ol}>
                new learning overwrites old
              </Label>
            )}
          </g>
        );
      })()}

      {/* ── the stage track ─────────────────────────────────────────── */}
      {track > 0 && (
        <g opacity={track}>
          <line x1={START_X} y1={TRACK_Y} x2={END_X} y2={TRACK_Y} stroke={DIM} strokeWidth={3} opacity={0.35 * (1 - stair)} strokeLinecap="round" />
          {STOP_X.map((x, k) => {
            const t = TASKS[ORDER[k]];
            const lit = passed[k] ? 1 : 0;
            const y = TRACK_Y - stair * 8 * (k + 1);
            const w = lerp(40, textWidth(t.name, 22, 700) + 30, g(scene.pillText));
            return (
              <g key={k}>
                <rect x={x - w / 2} y={y - 20} width={w} height={40} rx={20} fill={t.color} opacity={0.1 + 0.25 * lit + 0.25 * stair} />
                <rect x={x - w / 2} y={y - 20} width={w} height={40} rx={20} fill="none" stroke={t.color} strokeWidth={lit ? 3 : 1.5} opacity={0.5 + 0.5 * lit} />
                <Label x={x} y={y + 8} size={22} weight={700} color={lit ? WHITE : t.color} halo={false} opacity={g(scene.pillText)}>
                  {t.name}
                </Label>
              </g>
            );
          })}
          {g(scene.trackLbl) > 0 && (
            <Label x={(START_X + END_X) / 2} y={TRACK_Y + 56} size={24} color={SOFT} weight={500} opacity={g(scene.trackLbl)}>
              each stage starts from the last result
            </Label>
          )}
          {g(scene.sameLbl) > 0 && (
            <Label x={(START_X + END_X) / 2} y={TRACK_Y + 56} size={24} color={SOFT} weight={500} opacity={g(scene.sameLbl)}>
              same base · same four stages · same order
            </Label>
          )}
        </g>
      )}

      {/* SFT turning into RL, at the end of the track */}
      {g(scene.badge) > 0 && track > 0 && (
        <g opacity={track}>
          <Badge x={1170} y={TRACK_Y} kind="SFT" opacity={g(scene.badge) * (1 - toRL)} scale={lerp(1, 0.6, toRL)} />
          <Badge x={1170} y={TRACK_Y} kind="RL" opacity={toRL} scale={lerp(0.6, 1, toRL)} />
        </g>
      )}

      {/* ── the two averages ────────────────────────────────────────── */}
      {(() => {
        const r = g(scene.avgRL);
        const f = g(scene.avgSFT);
        const yN = lerp(458, 290, smooth(split));
        const yName = lerp(372, 210, smooth(split));
        const xl = lerp(400, 190, smooth(split));
        const xr = lerp(880, 1090, smooth(split));
        const vs = r * (1 - smooth(split));
        return (
          <g>
            {f > 0 && (
              <g opacity={f}>
                <Label x={xl} y={yName} size={28} color={SFT} weight={700}>
                  multi-stage SFT
                </Label>
                <Label x={xl} y={yN} size={lerp(100, 76, smooth(split))} color={SFT} weight={800} family={mono}>
                  −23.1%
                </Label>
              </g>
            )}
            {r > 0 && (
              <g opacity={r}>
                <Label x={xr} y={yName} size={28} color={RL} weight={700}>
                  multi-stage RL
                </Label>
                <Label x={xr} y={yN} size={lerp(100, 76, smooth(split))} color={RL} weight={800} family={mono}>
                  +24.9%
                </Label>
              </g>
            )}
            {vs > 0 && (
              <Label x={640} y={512} size={24} color={DIM} weight={500} opacity={vs}>
                average change vs the base model
              </Label>
            )}
          </g>
        );
      })()}

      {/* ── the checkpoint ──────────────────────────────────────────── */}
      {g(scene.dotIn) > 0 && dotR > 0.5 && (
        <Pearl x={dotX} y={dotY} r={dotR * g(scene.dotIn)} color={dotCol} uid={UID} opacity={1 - smooth(open) * 0.999} />
      )}
      {g(scene.modelName) > 0 && (
        <g opacity={g(scene.modelName)}>
          <Label x={START_X + 30} y={TRACK_Y + 9} size={26} color={WHITE} weight={700} anchor="start">
            one model
          </Label>
          <Label x={START_X + 30 + 150} y={TRACK_Y + 9} size={22} color={DIM} weight={500} anchor="start" family={mono}>
            DeepSeek-R1-Distill-Qwen-1.5B
          </Label>
        </g>
      )}
      {track > 0 && run <= 0.001 && big <= 0 && (
        <Label x={START_X} y={TRACK_Y + 50} size={22} color={WHITE} weight={600} opacity={track * (1 - g(scene.modelName))}>
          checkpoint
        </Label>
      )}
      {g(scene.qMark) > 0 && (
        <Label
          x={lerp(centre.x + 96, centre.x + 196, smooth(open))}
          y={centre.y + 34}
          size={96 * (1 + 0.06 * Math.sin(life * 5))}
          color={SOFT}
          weight={800}
          anchor="start"
          opacity={g(scene.qMark)}
        >
          ?
        </Label>
      )}

      {/* ── inside: the weights ─────────────────────────────────────── */}
      {open > 0 && (
        <g>
          <WeightGrid
            x={centre.x}
            y={centre.y}
            size={250}
            scale={lerp(0.2, 1, smooth(open))}
            opacity={clamp01(open * 2)}
            life={life}
            paint={(i) => {
              const r = g(scene.ripple);
              if (r <= 0) return null;
              const k = Math.floor(r - 1e-6);
              const u = r - k;
              const diag = ((i % 10) + Math.floor(i / 10)) / 18;
              const wave = bump((u * 1.25 - diag) * 4);
              const col = k === 0 ? SFT : k === 1 ? WHITE : RL;
              return wave > 0.01 ? { color: col, u: wave * 0.6 } : null;
            }}
          />
          <Label x={centre.x} y={centre.y + 168} size={30} color={WHITE} weight={700} opacity={smooth(open)}>
            the weights
          </Label>
        </g>
      )}

      {/* ── collision → geometry → parallel merge ───────────────────── */}
      {(() => {
        const words = ['collision', 'geometry', 'parallel merge'];
        const cols = [SFT, WHITE, RL];
        const xs = [370, 640, 930];
        const y = 482;
        return words.map((w, i) => {
          const u = g(scene.steps[i]);
          if (u <= 0) return null;
          return (
            <g key={w} opacity={u}>
              {i > 0 && (
                <path
                  d={`M${(xs[i] + xs[i - 1]) / 2 + (i === 2 ? 22 : 4) - 14},${y - 11} l24,0 m-9,-9 l9,9 l-9,9`}
                  stroke={DIM}
                  strokeWidth={3.5}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <Label x={xs[i]} y={y + lerp(10, 0, u)} size={34} color={cols[i]} weight={800}>
                {w}
              </Label>
            </g>
          );
        });
      })()}
    </Camera>
  );
}
export const vizScene = () => scene;
