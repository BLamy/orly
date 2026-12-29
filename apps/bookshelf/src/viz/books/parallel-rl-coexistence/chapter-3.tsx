// The Geometry of Coexistence, chapter 3: sixteen answers fan out from one prompt, their shared direction is
// subtracted, and what drives the RL update is the small residual cloud left behind.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Arrow,
  Badge,
  CastDefs,
  DIM,
  GAME,
  GOLD,
  Glow,
  INK,
  Label,
  MATH,
  Pearl,
  RL,
  SCIENCE,
  SFT,
  SOFT,
  WHITE,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'parallel-rl-coexistence-3';
const GOOD = '#34d399';
const BAD = SFT;

// ── the group: sixteen answers to one prompt (a sketch, not data) ───────────
const N = 16;
const O1 = { x: 300, y: 420 };
const O2 = { x: 640, y: 320 };
const MEAN = { x: 430, y: -215 };
const SIGMA = 30;
const ZOOM = 2.2;
const rand = mulberry32(316);
const gauss = gaussian(rand);
const RAW = Array.from({ length: N }, () => ({ x: gauss() * SIGMA * 1.15, y: gauss() * SIGMA }));
const mx = RAW.reduce((a, p) => a + p.x, 0) / N;
const my = RAW.reduce((a, p) => a + p.y, 0) / N;
// residuals: each answer's score minus the group mean, so they add up to zero
const RES = RAW.map((p) => ({ x: p.x - mx, y: p.y - my }));
// 6 of 16 answers judged good; GRPO advantages (reward − mean) ÷ std add to zero
const GOOD_SET = new Set([1, 4, 6, 9, 12, 14]);
const pGood = GOOD_SET.size / N;
const std = Math.sqrt(pGood * (1 - pGood));
const A_GOOD = (1 - pGood) / std;
const A_BAD = (0 - pGood) / std;
// more points of each task's cloud, for the t-SNE picture
const EXTRA = Array.from({ length: 44 }, () => ({ x: gauss() * 62, y: gauss() * 52 }));
const SCI = Array.from({ length: 56 }, () => ({ x: gauss() * 60, y: gauss() * 50 }));
const GAME_PTS = Array.from({ length: 48 }, () => ({ x: gauss() * 58, y: gauss() * 48 }));
const M_CENTRE = { x: 470, y: 300 };
const S_CENTRE = { x: 820, y: 300 };

// temperature dial
const DIAL = { x: 1010, y: 290, r: 120 };
const tAngle = (T: number) => Math.PI + ((T - 0.4) / 0.4) * Math.PI;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const card = c('card');
  const fan = c('fan');
  const modelLbl = c('modelLbl');
  const wide = c('wide', 1);
  const scoreKey = c('scoreKey');
  const meanGrow = c('meanGrow');
  const meanLbl = c('meanLbl');
  const rule = c('rule');
  const sub = c('sub');
  const advG = c('advG');
  const advB = c('advB');
  const zeroLbl = c('zeroLbl');
  const legendOut = c('legendOut');
  const countOut = c('countOut');
  const cancel = c('cancel');
  const gone = c('gone');
  const zoom = c('zoom');
  const resLbl = c('resLbl');
  const interf = c('interf');
  const sftSide = c('sftSide');
  const rlSide = c('rlSide');
  const mGlow = c('mGlow');
  const vGlow = c('vGlow');
  const formOut = c('formOut');
  const sftBar = c('sftBar');
  const rlBar = c('rlBar');
  const ratio = c('ratio');
  const barsOut = c('barsOut');
  const dots = c('dots');
  const sci = c('sci');
  const apart = c('apart');
  const tsneLbl = c('tsneLbl');
  const gapLbl = c('gapLbl');
  const bound = c('bound');
  const game = c('game');
  const clash = c('clash');
  const out7 = c('out7');
  const centre = c('centre');
  const dialIn = c('dialIn');
  const temp = c('temp', 0.6);
  const alone = c('alone');
  const merged = c('merged');
  const star = c('star');

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — one prompt, sixteen answers
  tl.tween(card, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(0, 'group-relative'), dur: voice.after(0, 'sixteen') - voice.on(0, 'group-relative'), ease: ease.linear });
  tl.tween(modelLbl, 1, { at: voice.on(0, 'current model'), dur: 0.5, ease: ease.enter });

  // 1 — score vectors share a broad direction; the group average
  tl.tween(scoreKey, 1, { at: voice.on(1, 'score vector'), dur: 0.5, ease: ease.enter });
  tl.tween(wide, 0, { at: voice.on(1, 'share') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(meanGrow, 1, { at: voice.on(1, 'Average') - 0.05, dur: 1.3, ease: ease.draw });
  tl.tween(meanLbl, 1, { at: voice.on(1, 'common arrow') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(scoreKey, 0, { at: voice.end(1) + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(modelLbl, 0, { at: voice.end(1) + 0.6, dur: 0.5, ease: ease.enter });

  // 2 — subtract what the group shares; reward better, suppress worse
  tl.tween(rule, 1, { at: voice.on(2, 'normalization') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(countOut, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(zoom, 1, { at: voice.on(2, 'subtracts') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(sub, 1, { at: voice.on(2, 'subtracts') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(advG, 1, { at: voice.on(2, 'rewards') - 0.05, dur: 0.8, ease: ease.pop });
  tl.tween(advB, 1, { at: voice.on(2, 'suppresses') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(zeroLbl, 1, { at: voice.after(2, 'worse') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 — the shared direction cancels; the small residual cloud
  tl.tween(cancel, 1, { at: voice.on(3, 'cancels') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(meanLbl, 0, { at: voice.on(3, 'cancels') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(gone, 1, { at: voice.on(3, 'cancels') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(gone, 0, { at: voice.on(3, 'What drives'), dur: 0.5, ease: ease.enter });
  tl.tween(legendOut, 1, { at: voice.on(3, 'What drives'), dur: 0.5, ease: ease.enter });
  tl.tween(rule, 0, { at: voice.on(3, 'What drives'), dur: 0.5, ease: ease.enter });
  tl.tween(resLbl, 1, { at: voice.on(3, 'residuals') - 0.1, dur: 0.5, ease: ease.enter });

  // 4 — norm-limited versus variance-limited
  tl.tween(interf, 1, { at: voice.on(4, 'interference') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(resLbl, 0, { at: voice.on(4, 'interference') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(sftSide, 1, { at: voice.on(4, 'supervision') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(mGlow, 1, { at: voice.on(4, 'absolute') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(rlSide, 1, { at: voice.on(4, 'reinforcement') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(vGlow, 1, { at: voice.on(4, 'residual variance') - 0.05, dur: 0.5, ease: ease.pop });

  // 5 — about 7.1 against about one hundredth
  tl.tween(formOut, 1, { at: voice.on(5, 'seven') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(interf, 0, { at: voice.on(5, 'seven') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sftBar, 1, { at: voice.on(5, 'seven') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(rlBar, 1, { at: voice.on(5, 'one hundredth') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ratio, 1, { at: voice.on(5, 'reinforcement residual') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(barsOut, 1, { at: voice.end(5) + 1.0, dur: 0.6, ease: ease.enter });

  // 6 — another task's cloud separates from this one
  tl.tween(dots, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(sci, 1, { at: voice.on(6, 'another task') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(apart, 1, { at: voice.on(6, 'separate') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(tsneLbl, 1, { at: voice.on(6, 'separate'), dur: 0.5, ease: ease.enter });
  tl.tween(gapLbl, 1, { at: voice.on(6, 'reducing') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 — a bound, not a promise: a poorly matched task lands on top
  tl.tween(tsneLbl, 0, { at: voice.on(7, 'bound') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(bound, 1, { at: voice.on(7, 'bound') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(gapLbl, 0, { at: voice.on(7, 'appendix'), dur: 0.5, ease: ease.enter });
  tl.tween(game, 1, { at: voice.on(7, 'appendix') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(clash, 1, { at: voice.on(7, 'interfere') - 0.05, dur: 0.6, ease: ease.pop });

  // 8 — sampling temperature
  tl.tween(out7, 1, { at: voice.at(8) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(centre, 1, { at: voice.at(8) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(dialIn, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(temp, 0.8, { at: voice.on(8, 'hotter') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(alone, 1, { at: voice.on(8, 'helps') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(merged, 1, { at: voice.on(8, 'collide') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(temp, 0.65, { at: voice.on(8, 'middle') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(star, 1, { at: voice.on(8, 'best merge') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(alone, 0, { at: voice.on(8, 'middle'), dur: 0.5, ease: ease.enter });
  tl.tween(merged, 0, { at: voice.on(8, 'middle'), dur: 0.5, ease: ease.enter });

  return {
    tl, countOut, life, card, fan, modelLbl, wide, scoreKey, meanGrow, meanLbl, rule, sub, advG, advB, zeroLbl, legendOut, cancel,
    gone, zoom, resLbl, interf, sftSide, rlSide, mGlow, vGlow, formOut, sftBar, rlBar, ratio, barsOut, dots, sci, apart,
    tsneLbl, gapLbl, bound, game, clash, out7, centre, dialIn, temp, alone, merged, star,
  };
}
const scene = buildScene();

function UpDown({ x, y, up, color }: { x: number; y: number; up: boolean; color: string }) {
  const d = up ? -1 : 1;
  return (
    <path
      d={`M${x},${y - 16 * d} L${x},${y + 16 * d} M${x - 11},${y + 5 * d} L${x},${y + 17 * d} L${x + 11},${y + 5 * d}`}
      stroke={color}
      strokeWidth={5}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const fan = g(scene.fan);
  const wide = g(scene.wide);
  const sub = smooth(g(scene.sub));
  const advG = g(scene.advG);
  const advB = smooth(g(scene.advB));
  const zoom = smooth(g(scene.zoom));
  const dots = smooth(g(scene.dots));
  const O = { x: lerp(O1.x, O2.x, zoom), y: lerp(O1.y, O2.y, zoom) };
  const sc = lerp(1, ZOOM, zoom);
  const spreadMul = lerp(1, 2.0, smooth(wide));

  // the tip of each answer's arrow, relative to the prompt
  const tips = RES.map((r, k) => {
    const good = GOOD_SET.has(k);
    const w = good ? lerp(1, A_GOOD, advG) : lerp(1, A_BAD, advB);
    const sway = 0.04 * Math.sin(life * 0.9 + k);
    const rx = (r.x * Math.cos(sway) - r.y * Math.sin(sway)) * spreadMul * w * sc;
    const ry = (r.x * Math.sin(sway) + r.y * Math.cos(sway)) * spreadMul * w * sc;
    return { x: MEAN.x * (1 - sub) + rx, y: MEAN.y * (1 - sub) + ry, good };
  });
  const rms = Math.sqrt(tips.reduce((a, p) => a + p.x * p.x + p.y * p.y, 0) / N);

  // clouds (line 6 on)
  const apart = smooth(g(scene.apart));
  const centreU = smooth(g(scene.centre));
  const T = g(scene.temp);
  const heat = lerp(1, 1.75, clamp01((T - 0.6) / 0.2)) * (T < 0.6 ? lerp(0.8, 1, (T - 0.4) / 0.2) : 1);
  const mC = {
    x: lerp(lerp(O2.x, M_CENTRE.x, apart), 520, centreU),
    y: lerp(lerp(O2.y, M_CENTRE.y, apart), 300, centreU),
  };
  const sciU = smooth(g(scene.sci));
  const sC = { x: lerp(O2.x + 60, S_CENTRE.x, apart), y: lerp(O2.y + 260, O2.y + 20, sciU) * (1 - apart) + S_CENTRE.y * apart };
  const gameU = smooth(g(scene.game));
  // it comes in from below left: the paper's game task overlaps Math and Code, never Science
  const gC = { x: lerp(110, M_CENTRE.x + 30, gameU), y: lerp(470, M_CENTRE.y + 10, gameU) };
  const out7 = g(scene.out7);
  const clash = g(scene.clash);

  const arrowsOp = 1 - dots;
  const fanCount = Math.round(fan * N);

  return (
    <g>
      <CastDefs uid={UID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* ── the bouquet ─────────────────────────────────────────────── */}
      {arrowsOp > 0 && (
        <g opacity={arrowsOp}>
          {tips.map((p, k) => {
            const u = stag(fan, k, N, 2);
            if (u <= 0) return null;
            const col = p.good ? GOOD : BAD;
            return <Arrow key={k} x1={O.x} y1={O.y} x2={O.x + p.x * smooth(u)} y2={O.y + p.y * smooth(u)} color={col} width={lerp(4.5, 5.5, zoom)} opacity={0.92} glow={false} />;
          })}
          {/* the group average */}
          {g(scene.meanGrow) > 0 && g(scene.cancel) < 1 && (
            <Arrow
              x1={O.x}
              y1={O.y}
              x2={O.x + MEAN.x * smooth(g(scene.meanGrow)) * (1 - smooth(g(scene.cancel)))}
              y2={O.y + MEAN.y * smooth(g(scene.meanGrow)) * (1 - smooth(g(scene.cancel)))}
              color={GOLD}
              width={15}
            />
          )}
          {/* + and − on the weighted answers */}
          {tips.map((p, k) => {
            const u = p.good ? advG : advB;
            if (u <= 0.05 || g(scene.legendOut) >= 1) return null;
            const len = Math.hypot(p.x, p.y);
            if (len < 1) return null;
            const ex = O.x + p.x + (p.x / len) * 16;
            const ey = O.y + p.y + (p.y / len) * 16;
            return (
              <path
                key={k}
                d={p.good ? `M${ex - 7},${ey} L${ex + 7},${ey} M${ex},${ey - 7} L${ex},${ey + 7}` : `M${ex - 7},${ey} L${ex + 7},${ey}`}
                stroke={p.good ? GOOD : BAD}
                strokeWidth={4}
                strokeLinecap="round"
                opacity={clamp01(u * 2) * (1 - g(scene.legendOut))}
              />
            );
          })}
        </g>
      )}

      {/* the prompt card */}
      {g(scene.card) > 0 && (
        <g opacity={g(scene.card) * (1 - zoom)}>
          <Glow x={O1.x} y={O1.y} r={90} color={WHITE} opacity={0.5 + 0.2 * Math.sin(life * 2)} />
          <rect x={O1.x - 66} y={O1.y - 46} width={132} height={92} rx={12} fill="#1b2335" stroke={SOFT} strokeWidth={3} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={O1.x - 46} y={O1.y - 24 + k * 19} width={k === 2 ? 50 : 92} height={8} rx={4} fill={SOFT} opacity={0.55} />
          ))}
          <Label x={O1.x} y={O1.y + 86} size={26} color={WHITE} weight={700}>
            one prompt (an example)
          </Label>
        </g>
      )}
      {zoom > 0 && dots < 1 && <Pearl x={O.x} y={O.y} r={8} uid={UID} opacity={zoom * (1 - dots)} />}

      {/* counter */}
      {fan > 0 && g(scene.countOut) < 1 && (
        <g opacity={1 - g(scene.countOut)}>
          <Label x={930} y={420} size={72} color={WHITE} weight={800} anchor="end" family={mono}>
            {String(fanCount)}
          </Label>
          <Label x={944} y={404} size={28} color={WHITE} weight={700} anchor="start">
            answers
          </Label>
          <Label x={944} y={436} size={22} color={SOFT} weight={500} anchor="start" opacity={g(scene.modelLbl)}>
            from the current model
          </Label>
        </g>
      )}
      {fan > 0 && (
        <Label x={1225} y={560} size={22} color={DIM} weight={500} anchor="end" opacity={clamp01(fan * 2)}>
          a sketch, not data
        </Label>
      )}
      {g(scene.scoreKey) > 0 && (
        <g opacity={g(scene.scoreKey)}>
          <Label x={930} y={190} size={30} color={WHITE} weight={700} anchor="start">
            score vector
          </Label>
          <Label x={930} y={226} size={24} color={SOFT} weight={500} anchor="start">
            makes its answer likelier
          </Label>
        </g>
      )}
      {g(scene.meanLbl) > 0 && (
        <g transform={`translate(${O.x + MEAN.x * 0.62 + 14},${O.y + MEAN.y * 0.62 + 30}) rotate(${(Math.atan2(MEAN.y, MEAN.x) * 180) / Math.PI})`}>
          <Label x={0} y={0} size={30} color={GOLD} weight={800} opacity={g(scene.meanLbl)}>
            mean score
          </Label>
        </g>
      )}
      {g(scene.gone) > 0 && (
        <Label x={O2.x + MEAN.x * 0.55} y={O2.y + MEAN.y * 0.55 - 20} size={30} color={GOLD} weight={700} opacity={g(scene.gone)}>
          shared direction: gone
        </Label>
      )}

      {/* the advantage rule and its legend */}
      {g(scene.rule) > 0 && (
        <Label x={640} y={84} size={30} color={WHITE} weight={600} opacity={g(scene.rule)}>
          advantage = (reward − mean reward) ÷ spread
        </Label>
      )}
      {(advG > 0 || advB > 0) && g(scene.legendOut) < 1 && (
        <g opacity={1 - g(scene.legendOut)}>
          {advG > 0 && (
            <Label x={90} y={300} size={30} color={GOOD} weight={800} anchor="start" opacity={clamp01(advG * 2)}>
              + better answers
            </Label>
          )}
          {advB > 0 && (
            <Label x={90} y={350} size={30} color={BAD} weight={800} anchor="start" opacity={clamp01(advB * 2)}>
              − worse answers
            </Label>
          )}
          {g(scene.zeroLbl) > 0 && (
            <Label x={90} y={404} size={26} color={SOFT} weight={500} anchor="start" opacity={g(scene.zeroLbl)}>
              all advantages add to zero
            </Label>
          )}
        </g>
      )}
      {g(scene.resLbl) > 0 && (
        <g opacity={g(scene.resLbl)}>
          <Label x={O2.x} y={O2.y - 210} size={32} color={WHITE} weight={700}>
            residuals: what is left over
          </Label>
        </g>
      )}

      {/* ── the bound: norm-limited against variance-limited ──────────── */}
      {g(scene.interf) > 0 && (
        <Label x={640} y={84} size={28} color={SOFT} weight={600} opacity={g(scene.interf)}>
          interference = one task disturbing another
        </Label>
      )}
      {(() => {
        const so = g(scene.sftSide);
        const ro = g(scene.rlSide);
        const fo = g(scene.formOut);
        const bar = smooth(g(scene.sftBar));
        const mg = g(scene.mGlow);
        const vg = g(scene.vGlow);
        const bo = g(scene.barsOut);
        if (so <= 0 || bo >= 1) return null;
        // the M arrow becomes the SFT bar
        const x1 = lerp(110, 240, bar);
        const y1 = lerp(350, 470, bar);
        const x2 = lerp(390, 240, bar);
        const y2 = lerp(350, 140, bar);
        const w = lerp(12, 64, bar);
        return (
          <g opacity={1 - bo}>
            <g opacity={so}>
              {bar < 0.5 ? (
                <Arrow x1={x1} y1={y1} x2={x2} y2={y2} color={SFT} width={w} glow />
              ) : (
                <g>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={SFT} strokeWidth={w} />
                  <line x1={x1 - w / 2 + 8} y1={y1} x2={x2 - w / 2 + 8} y2={y2} stroke="#ffffff" strokeWidth={6} opacity={0.25} />
                  <line x1={170} y1={470} x2={310} y2={470} stroke={DIM} strokeWidth={2} />
                </g>
              )}
              {mg > 0 && bar < 1 && <Glow x={(x1 + x2) / 2} y={(y1 + y2) / 2} r={140} color={SFT} opacity={mg * (1 - bar)} />}
              <Label x={250} y={318} size={40} color={SFT} weight={800} family="Georgia, serif" opacity={1 - bar}>
                M
              </Label>
              <g opacity={1 - fo}>
                <Badge x={250} y={150} kind="SFT" />
                <Label x={250} y={222} size={30} color={WHITE} weight={700}>
                  interference ≤ M₁ × M₂
                </Label>
                <Label x={250} y={410} size={24} color={SOFT} weight={500}>
                  M = size of each task’s score
                </Label>
              </g>
              {bar > 0 && (
                <g opacity={bar}>
                  <Label x={300} y={176} size={26} color={SFT} weight={700} anchor="start">
                    SFT score norm
                  </Label>
                  <Label x={300} y={236} size={56} color={SFT} weight={800} anchor="start" family={mono}>
                    ≈ 7.1
                  </Label>
                </g>
              )}
            </g>
            {ro > 0 && (
              <g opacity={ro}>
                <g opacity={1 - fo}>
                  <Badge x={1040} y={150} kind="RL" />
                  <Label x={1040} y={222} size={30} color={WHITE} weight={700}>
                    interference ≤ V₁ × V₂
                  </Label>
                  <Label x={1040} y={410} size={24} color={SOFT} weight={500}>
                    V = spread inside the group
                  </Label>
                  {/* V: the spread of the cloud */}
                  <circle cx={O2.x} cy={O2.y} r={rms} fill={RL} opacity={0.05 + 0.1 * vg} />
                  <circle cx={O2.x} cy={O2.y} r={rms} fill="none" stroke={RL} strokeWidth={2.5 + 2 * vg} strokeDasharray="6 6" />
                  <Label x={O2.x + rms + 12} y={O2.y + 14} size={40} color={RL} weight={800} family="Georgia, serif" anchor="start">
                    V
                  </Label>
                </g>
              </g>
            )}
            {g(scene.rlBar) > 0 && (
              <g opacity={g(scene.rlBar)}>
                <line x1={1040} y1={470} x2={1040} y2={470 - (330 * 0.01) / 7.1} stroke={RL} strokeWidth={64} />
                <line x1={970} y1={470} x2={1110} y2={470} stroke={DIM} strokeWidth={2} />
                <circle cx={1040} cy={468} r={30} fill="none" stroke={RL} strokeWidth={3} />
                <line x1={1062} y1={490} x2={1082} y2={510} stroke={RL} strokeWidth={6} strokeLinecap="round" />
                <Label x={1040} y={350} size={26} color={RL} weight={700}>
                  RL residual norm
                </Label>
                <Label x={1040} y={410} size={56} color={RL} weight={800} family={mono}>
                  ≈ 10⁻²
                </Label>
              </g>
            )}
            {g(scene.ratio) > 0 && (
              <g opacity={g(scene.ratio)}>
                <Label x={640} y={90} size={40} color={INK} weight={800} family={mono}>
                  7.1 ÷ 10⁻² ≈ 700×
                </Label>
                <Label x={640} y={556} size={24} color={SOFT} weight={500}>
                  score norm, not chapter 2’s update norm
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* ── clouds: Math, Science, and a poorly matched game task ────── */}
      {dots > 0 && (
        <g>
          {/* Science */}
          {sciU > 0 && out7 < 1 && (
            <g opacity={sciU * (1 - out7)}>
              <circle cx={sC.x} cy={sC.y} r={110} fill={SCIENCE} opacity={0.06} />
              {SCI.map((p, k) => (
                <circle key={k} cx={sC.x + p.x + 2 * Math.sin(life + k)} cy={sC.y + p.y + 2 * Math.cos(life * 0.8 + k)} r={6} fill={SCIENCE} opacity={0.85} />
              ))}
              <Label x={sC.x} y={sC.y - 122} size={32} color={SCIENCE} weight={800} opacity={apart}>
                Science
              </Label>
            </g>
          )}
          {/* game task */}
          {gameU > 0 && out7 < 1 && (
            <g opacity={clamp01(gameU * 2) * (1 - out7)}>
              {GAME_PTS.map((p, k) => (
                <circle key={k} cx={gC.x + p.x + 2 * Math.sin(life * 1.1 + k)} cy={gC.y + p.y} r={6} fill={GAME} opacity={0.85} />
              ))}
              <Label x={gC.x - 15} y={gC.y + 184} size={28} color={GAME} weight={700}>
                game task (SynLogic)
              </Label>
            </g>
          )}
          {/* Math */}
          <g>
            <circle cx={mC.x} cy={mC.y} r={110 * heat} fill={MATH} opacity={0.06 * dots} />
            {[...tips.map((p) => ({ x: p.x, y: p.y })), ...EXTRA].map((p, k) => {
              const isTip = k < N;
              const op = isTip ? 1 : dots;
              const wob = 2 * Math.sin(life * 0.9 + k * 1.3);
              const x = mC.x + (p.x * (isTip ? lerp(1, 0.75, dots) : 1) + wob) * heat;
              const y = mC.y + (p.y * (isTip ? lerp(1, 0.75, dots) : 1) + wob * 0.6) * heat;
              const near = gameU > 0.9 && clash > 0 && out7 < 1 ? 1 : 0;
              const col = mix(isTip ? (tips[k].good ? GOOD : BAD) : MATH, MATH, dots);
              return <circle key={k} cx={x} cy={y} r={6} fill={near && k % 3 === 0 ? mix(MATH, SFT, clash * (1 - out7)) : col} opacity={op * 0.92} />;
            })}
            <Label x={mC.x} y={mC.y - 124 * heat} size={32} color={MATH} weight={800} opacity={dots}>
              Math
            </Label>
          </g>
          {clash > 0 && out7 < 1 && (
            <g opacity={clash * (1 - out7)}>
              <circle cx={M_CENTRE.x + 15} cy={M_CENTRE.y + 5} r={lerp(60, 120, bump(clash))} fill={SFT} opacity={0.12} />
              <Label x={M_CENTRE.x + 15} y={M_CENTRE.y + 156} size={30} color={SFT} weight={800}>
                still interfere
              </Label>
            </g>
          )}
        </g>
      )}
      {g(scene.tsneLbl) > 0 && (
        <Label x={640} y={84} size={28} color={SOFT} weight={600} opacity={g(scene.tsneLbl)}>
          t-SNE: a 2D picture of the scores
        </Label>
      )}
      {g(scene.gapLbl) > 0 && (
        <g opacity={g(scene.gapLbl)}>
          <path d="M600,300 L690,300 M600,300 l12,-10 m-12,10 l12,10 M690,300 l-12,-10 m12,10 l-12,10" stroke={WHITE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Label x={645} y={470} size={28} color={WHITE} weight={700}>
            low overlap
          </Label>
        </g>
      )}
      {g(scene.bound) > 0 && out7 < 1 && (
        <g opacity={g(scene.bound) * (1 - out7)} transform={`translate(640,92) scale(${lerp(1.3, 1, g(scene.bound))})`}>
          <rect x={-230} y={-34} width={460} height={56} rx={10} fill={WARN_BG} stroke="#fbbf24" strokeWidth={3} />
          <text x={0} y={6} textAnchor="middle" fontSize={32} fontWeight={800} fill="#fbbf24" fontFamily="ui-sans-serif, system-ui">
            a bound, not a promise
          </text>
        </g>
      )}

      {/* ── sampling temperature ─────────────────────────────────────── */}
      {g(scene.dialIn) > 0 && (
        <g opacity={g(scene.dialIn)}>
          <Label x={DIAL.x} y={DIAL.y + 86} size={26} color={WHITE} weight={700}>
            sampling temperature
          </Label>
          <path d={`M${DIAL.x - DIAL.r},${DIAL.y} A${DIAL.r},${DIAL.r} 0 0 1 ${DIAL.x + DIAL.r},${DIAL.y}`} fill="none" stroke={DIM} strokeWidth={14} strokeLinecap="round" opacity={0.3} />
          <path
            d={`M${DIAL.x - DIAL.r},${DIAL.y} A${DIAL.r},${DIAL.r} 0 0 1 ${DIAL.x + Math.cos(tAngle(T)) * DIAL.r},${DIAL.y + Math.sin(tAngle(T)) * DIAL.r}`}
            fill="none"
            stroke={mix(MATH, SFT, clamp01((T - 0.6) / 0.2))}
            strokeWidth={14}
            strokeLinecap="round"
          />
          {[0.4, 0.8].map((v) => {
            const a = tAngle(v);
            return (
              <g key={v}>
                <line x1={DIAL.x + Math.cos(a) * (DIAL.r + 14)} y1={DIAL.y + Math.sin(a) * (DIAL.r + 14)} x2={DIAL.x + Math.cos(a) * (DIAL.r + 26)} y2={DIAL.y + Math.sin(a) * (DIAL.r + 26)} stroke={SOFT} strokeWidth={3} />
                <Label x={DIAL.x + Math.cos(a) * (DIAL.r + 50)} y={DIAL.y + Math.sin(a) * (DIAL.r + 50) + 8} size={24} color={SOFT} weight={600} family={mono}>
                  {v.toFixed(1)}
                </Label>
              </g>
            );
          })}
          <line x1={DIAL.x} y1={DIAL.y} x2={DIAL.x + Math.cos(tAngle(T)) * (DIAL.r - 22)} y2={DIAL.y + Math.sin(tAngle(T)) * (DIAL.r - 22)} stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
          <circle cx={DIAL.x} cy={DIAL.y} r={10} fill={WHITE} />
          <Label x={DIAL.x} y={DIAL.y + 46} size={40} color={WHITE} weight={800} family={mono}>
            {T.toFixed(2)}
          </Label>
          {g(scene.alone) > 0 && (
            <g opacity={g(scene.alone)}>
              <UpDown x={880} y={430} up color={RL} />
              <Label x={906} y={440} size={28} color={RL} weight={700} anchor="start">
                one task alone
              </Label>
            </g>
          )}
          {g(scene.merged) > 0 && (
            <g opacity={g(scene.merged)}>
              <UpDown x={880} y={482} up={false} color={SFT} />
              <Label x={906} y={492} size={28} color={SFT} weight={700} anchor="start">
                merged
              </Label>
            </g>
          )}
          {g(scene.star) > 0 && (
            <g opacity={g(scene.star)}>
              {(() => {
                const a = tAngle(0.65);
                const sx = DIAL.x + Math.cos(a) * (DIAL.r + 34);
                const sy = DIAL.y + Math.sin(a) * (DIAL.r + 34);
                const pts = Array.from({ length: 10 }, (_, k) => {
                  const r = k % 2 === 0 ? 20 : 8;
                  const aa = -Math.PI / 2 + (k * Math.PI) / 5;
                  return `${sx + Math.cos(aa) * r * g(scene.star)},${sy + Math.sin(aa) * r * g(scene.star)}`;
                });
                return <polygon points={pts.join(' ')} fill={GOLD} />;
              })()}
              <Label x={DIAL.x + Math.cos(tAngle(0.65)) * (DIAL.r + 34)} y={DIAL.y + Math.sin(tAngle(0.65)) * (DIAL.r + 34) - 34} size={28} color={GOLD} weight={800}>
                best merge
              </Label>
            </g>
          )}
          <Label x={DIAL.x} y={530} size={22} color={DIM} weight={500}>
            a LoRA run on part of the data
          </Label>
        </g>
      )}
    </g>
  );
}
const WARN_BG = '#2a1f06';
export const vizScene = () => scene;
