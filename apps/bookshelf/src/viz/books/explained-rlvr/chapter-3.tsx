// Verifiable Rewards, chapter 3: a group of eight on a reward ruler; each one is measured against the group, no critic.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  Candidate,
  DIM,
  HONEST,
  INK,
  JUDGE_LIT,
  PASS,
  POLICY,
  PolicyBlock,
  PolicyTubes,
  SOFT,
  Strike,
  TestSlab,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  piAt,
  smooth,
  stag,
  train,
  tubeX,
  valAt,
} from './cast';
import type { TubeLayout } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rlvr-3';

// ── the runs ──────────────────────────────────────────────────────────────
// where chapter 2 ended
const CH2 = train({ pVerif: HONEST, batch: 16, lr: 0.12, steps: 400, seed: 21, group: false });
const CH2_PI = CH2[400].pi;
// group-relative: groups of 8, 300 steps
const STEPS = 300;
const RUN = train({ pVerif: HONEST, batch: 8, lr: 0.35, steps: STEPS, seed: 33, group: true });
const SHOW = RUN[5]; // the group drawn at step 5: rewards 0 0 0 0 1 0 0 0
const PASSER = SHOW.rs.indexOf(1);
const START = RUN[0].truth; // 0.315
const FINAL = RUN[STEPS].truth; // 0.846
const FINAL_BEST = RUN[STEPS].pi[11]; // 0.99
const LAST = RUN[STEPS];
const LAST_MEAN = LAST.rs.reduce((a, b) => a + b, 0) / 8;

// ── layout ────────────────────────────────────────────────────────────────
const TX = (k: number) => 262 + k * 92;
const TS = 52;
const AXX = 180;
const ry = (r: number) => 430 - r * 240;
const ROW_Y = 300;
const L0: TubeLayout = { x0: 112, dx: 58, w: 40, base: 440, h: 310 };
const BLOCK = { x: 400, y: 290, w: 220, h: 280 };
const CRITIC = { x: 860, y: 290, w: 220, h: 280 };
const SLAB1 = { x: 1140, y: 140, w: 96, h: 140 };
const gx = (k: number) => 922 + (k % 4) * 32;
const gy = (k: number) => 106 + Math.floor(k / 4) * 34;
const CX0 = 870;
const CX1 = 1200;
const cxs = (step: number) => CX0 + (step / STEPS) * (CX1 - CX0);
const cyv = (v: number) => 470 - v * 180;
const BLOCK7 = { x: 250, y: 345, w: 200, h: 240 };
const CRITIC7 = { x: 520, y: 345, w: 200, h: 240 };

function curvePath(upto: number): string {
  const n = Math.max(0, Math.min(STEPS, upto));
  let d = '';
  for (let t = 0; t <= n; t += 2) d += `${t ? ' L' : 'M'}${cxs(t).toFixed(1)},${cyv(RUN[t].truth).toFixed(1)}`;
  d += ` L${cxs(n).toFixed(1)},${cyv(valAt(RUN, n, 'truth')).toFixed(1)}`;
  return d;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, voice.duration * 0.8, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the critic, deleted
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: 0, dur: 0.4, ease: ease.enter });
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(0, 'policy') - 0.2, dur: 1.2, ease: ease.move });
  const polL = tl.channel('polL', 0);
  tl.tween(polL, 1, { at: voice.on(0, 'policy') + 0.6, dur: 0.5, ease: ease.enter });
  const critic = tl.channel('critic', 0);
  tl.tween(critic, 1, { at: voice.on(0, 'second'), dur: 0.8, ease: ease.enter });
  const criticL = tl.channel('criticL', 0);
  tl.tween(criticL, 1, { at: voice.on(0, 'critic'), dur: 0.5, ease: ease.enter });
  const guess = tl.channel('guess', 0);
  tl.tween(guess, 1, { at: voice.on(0, 'judge'), dur: 2.4, ease: ease.linear });
  const grpo = tl.channel('grpo', 0);
  tl.tween(grpo, 1, { at: voice.on(0, 'Group'), dur: 0.8, ease: ease.enter });
  const strike = tl.channel('strike', 0);
  tl.tween(strike, 1, { at: voice.on(0, 'deletes'), dur: 0.5, ease: ease.enter });
  const crumble = tl.channel('crumble', 0);
  tl.tween(crumble, 1, { at: voice.on(0, 'critic#2'), dur: 1.4, ease: ease.linear });
  const rise = tl.channel('rise', 0);
  tl.tween(rise, 1, { at: voice.on(0, 'compare') - 0.1, dur: 1.0, ease: ease.move });

  // line 1: one prompt, a group of eight, all checked
  const away = tl.channel('away', 0);
  tl.tween(away, 1, { at: voice.at(1) - 0.2, dur: 1.0, ease: ease.move });
  const prompt = tl.channel('prompt', 0);
  tl.tween(prompt, 1, { at: voice.on(1, 'prompt'), dur: 0.6, ease: ease.enter });
  const toRow = tl.channel('toRow', 0);
  tl.tween(toRow, 1, { at: voice.on(1, 'whole') - 0.1, dur: 1.2, ease: ease.move });
  const eightL = tl.channel('eightL', 0);
  tl.tween(eightL, 1, { at: voice.on(1, 'eight'), dur: 0.5, ease: ease.enter });
  const stepL = tl.channel('stepL', 0);
  tl.tween(stepL, 1, { at: voice.on(1, 'step'), dur: 0.5, ease: ease.enter });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(1, 'verifier') - 0.2, dur: 1.6, ease: ease.linear });
  const park = tl.channel('park', 0);
  tl.tween(park, 1, { at: voice.end(1) + 0.1, dur: 0.9, ease: ease.move });

  // line 2: one passes, seven fail; mean and spread
  const up1 = tl.channel('up1', 0);
  tl.tween(up1, 1, { at: voice.on(2, 'One') - 0.05, dur: 0.8, ease: ease.move });
  const down7 = tl.channel('down7', 0);
  tl.tween(down7, 1, { at: voice.on(2, 'Seven') - 0.05, dur: 0.8, ease: ease.move });
  const ruler = tl.channel('ruler', 0);
  tl.tween(ruler, 1, { at: voice.on(2, 'measuring') - 0.1, dur: 0.6, ease: ease.enter });
  const meanU = tl.channel('meanU', 0);
  tl.tween(meanU, 1, { at: voice.on(2, 'mean') - 0.1, dur: 0.9, ease: ease.draw });
  const sdU = tl.channel('sdU', 0);
  tl.tween(sdU, 1, { at: voice.on(2, 'standard') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(prompt, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(eightL, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // line 3: advantages
  const formula = tl.channel('formula', 0);
  tl.tween(formula, 1, { at: voice.on(3, 'reward') - 0.1, dur: 0.7, ease: ease.enter });
  const advUp = tl.channel('advUp', 0);
  tl.tween(advUp, 1, { at: voice.on(3, 'lone') - 0.1, dur: 1.1, ease: ease.draw });
  const advUpL = tl.channel('advUpL', 0);
  tl.tween(advUpL, 1, { at: voice.on(3, 'plus') - 0.1, dur: 0.5, ease: ease.enter });
  const advDn = tl.channel('advDn', 0);
  tl.tween(advDn, 1, { at: voice.on(3, 'Every') - 0.1, dur: 0.8, ease: ease.draw });
  const advDnL = tl.channel('advDnL', 0);
  tl.tween(advDnL, 1, { at: voice.on(3, 'minus#2') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: all fail, then mixed again
  const allFail = tl.channel('allFail', 0);
  tl.tween(allFail, 1, { at: voice.on(4, 'everyone'), dur: 1.0, ease: ease.move });
  const zeroL = tl.channel('zeroL', 0);
  tl.tween(zeroL, 1, { at: voice.on(4, 'nobody') - 0.1, dur: 0.5, ease: ease.enter });
  const noPush = tl.channel('noPush', 0);
  tl.tween(noPush, 1, { at: voice.on(4, 'nothing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(allFail, 0, { at: voice.on(4, 'only') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(zeroL, 0, { at: voice.on(4, 'only') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(noPush, 0, { at: voice.on(4, 'only') - 0.1, dur: 0.4, ease: ease.move });
  const liveL = tl.channel('liveL', 0);
  tl.tween(liveL, 1, { at: voice.on(4, 'disagrees') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5: plug it in, train
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(5, 'Plug'), dur: 1.8, ease: ease.move });
  const counter = tl.channel('counter', 0);
  tl.tween(counter, 1, { at: voice.on(5, 'three') - 0.1, dur: 0.5, ease: ease.enter });
  const setupL = tl.channel('setupL', 0);
  tl.tween(setupL, 1, { at: voice.on(5, 'groups') - 0.1, dur: 0.5, ease: ease.enter });
  const step = tl.channel('step', 0);
  const tTrain = voice.on(5, 'every');
  const tStop = voice.on(6, 'eighty') - 0.2;
  tl.tween(step, STEPS, { at: tTrain, dur: tStop - tTrain, ease: ease.linear });
  const noCritic = tl.channel('noCritic', 0);
  tl.tween(noCritic, 1, { at: voice.on(5, 'No') - 0.1, dur: 0.6, ease: ease.enter });

  // line 6: 31.5% to 84.6%
  const fromL = tl.channel('fromL', 0);
  tl.tween(fromL, 1, { at: voice.on(6, 'thirty') - 0.1, dur: 0.5, ease: ease.enter });
  const done = tl.channel('done', 0);
  tl.tween(done, 1, { at: voice.on(6, 'eighty'), dur: 0.7, ease: ease.pop });
  const drNote = tl.channel('drNote', 0);
  tl.tween(drNote, 1, { at: voice.after(6, 'six') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(setupL, 0, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.move });

  // line 7: the published recipe; the critic it no longer trains
  const recipe = tl.channel('recipe', 0);
  tl.tween(recipe, 1, { at: voice.on(7, 'published') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(drNote, 0, { at: voice.on(7, 'published') - 0.2, dur: 0.4, ease: ease.move });
  const fold7 = tl.channel('fold7', 0);
  tl.tween(fold7, 1, { at: voice.on(7, 'published') - 0.5, dur: 1.0, ease: ease.move });
  const twin = tl.channel('twin', 0);
  tl.tween(twin, 1, { at: voice.on(7, 'big') - 0.3, dur: 0.8, ease: ease.move });
  const stats = tl.channel('stats', 0);
  tl.tween(stats, 1, { at: voice.on(7, 'group') - 0.1, dur: 0.6, ease: ease.enter });
  const price = tl.channel('price', 0);
  tl.tween(price, 1, { at: voice.on(7, 'price') - 0.1, dur: 0.8, ease: ease.enter });

  // line 8: fold into one card, drop it in, crack the verifier
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(8, 'One') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(recipe, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(price, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(twin, 0, { at: voice.end(7) + 0.2, dur: 0.6, ease: ease.move });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(8, 'whole') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(fold7, 0, { at: voice.on(8, 'whole') + 0.4, dur: 1.0, ease: ease.move });
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: voice.on(8, 'verifier') - 0.1, dur: 1.2, ease: ease.draw });
  const attack = tl.channel('attack', 0);
  tl.tween(attack, 1, { at: voice.on(8, 'attack') - 0.4, dur: 1.0, ease: ease.move });

  return {
    tl, drift, open, fold, polL, critic, criticL, guess, grpo, strike, crumble, rise,
    away, prompt, toRow, eightL, stepL, sweep, park, up1, down7, ruler, meanU, sdU,
    formula, advUp, advUpL, advDn, advDnL, allFail, zeroL, noPush, liveL,
    pour, counter, setupL, step, noCritic, fromL, done, drNote, recipe, fold7, twin, stats, price,
    card, drop, crack, attack,
  };
}
const scene = buildScene();

// pieces of the critic as it crumbles
const SHARDS = Array.from({ length: 14 }, (_, k) => ({
  x: ((k * 37) % 100) / 100,
  y: ((k * 53) % 100) / 100,
  dx: (((k * 29) % 13) - 6) * 6,
  rot: ((k * 71) % 90) - 45,
}));

export function Render({ s }: { s: SceneState }) {
  function g<T>(c: ChannelRef<T>): T {
    return s.get(c);
  }
  const drift = g(scene.drift);
  const fold = g(scene.fold);
  const away = g(scene.away);
  const pour = g(scene.pour);
  const step = g(scene.step);
  const fold7 = g(scene.fold7);
  const drop = g(scene.drop);

  // ── the policy: chapter 2's tubes fold into a block; later the tubes return for training ──
  const tubesEarly = 1 - fold;
  const tubesLate = clamp01(pour * 1.4 - 0.4);
  const piLate = step > 0 ? piAt(RUN, step) : HONEST.map(() => 1 / 12);
  const fx = smooth(fold7);
  const tubeL: TubeLayout = {
    ...L0,
    x0: lerp(L0.x0, BLOCK7.x - BLOCK7.w / 2 + 10, fx),
    dx: lerp(L0.dx, (BLOCK7.w - 20) / 11, fx),
  };

  // ── the group: where each of the eight tiles is ──
  const rise = g(scene.rise);
  const toRow = g(scene.toRow);
  const up1 = g(scene.up1);
  const down7 = g(scene.down7);
  const allFail = g(scene.allFail);
  const groupOut = clamp01(pour * 1.6);
  const r5 = (1 - allFail) * smooth(up1);
  const tileY = (k: number) => {
    const neutral = ROW_Y;
    if (k === PASSER) return lerp(neutral, ry(1), smooth(up1)) * (1 - allFail) + ry(0) * allFail;
    return lerp(neutral, ry(0), smooth(down7));
  };
  const mean = (r5 * 1 + 0) / 8;
  const sd = Math.sqrt(mean * (1 - mean));
  const disc = allFail > 0.5 ? 0 : 1; // which group the labels describe
  const ruler = g(scene.ruler) * (1 - groupOut);
  const meanU = g(scene.meanU) * (1 - groupOut);
  const sdU = g(scene.sdU) * (1 - groupOut);
  const advUp = g(scene.advUp) * (1 - groupOut);
  const advDn = g(scene.advDn) * (1 - groupOut);
  const liveFactor = 1 - allFail;
  const sweep = g(scene.sweep);
  const park = g(scene.park);
  const slabPos = {
    x: lerp(lerp(TX(0) - 70, TX(7) + 70, sweep), SLAB1.x, park),
    y: lerp(ROW_Y - 105, SLAB1.y, park),
    w: lerp(64, SLAB1.w, park),
    h: lerp(92, SLAB1.h, park),
  };
  const slabO = clamp01(sweep * 6);
  const slabMarks = [0, 1, 2, 3].map((i) => {
    if (step > 0 && step < STEPS) return RUN[Math.floor(step)].rs[i * 2] ? 1 : -1;
    if (park < 1 && sweep > 0) return ((Math.floor(sweep * 8) === PASSER ? 1 : -1) * clamp01(((sweep * 8) % 1) * 3 - i * 0.4));
    return i < 3 ? 1 : 1;
  });

  const crumble = g(scene.crumble);
  const strike = g(scene.strike);
  const critic = g(scene.critic) * (1 - away);
  const chart = clamp01(g(scene.counter) * 1.5);
  const head = Math.min(STEPS, step);
  const headV = valAt(RUN, head, 'truth');
  const batch = step > 0 ? RUN[Math.min(STEPS, Math.floor(step))] : SHOW;
  const card = g(scene.card);
  const gridO = chart * (1 - clamp01(card * 1.2)) ;
  const bestTop = L0.base - piLate[11] * L0.h;
  const crack = g(scene.crack);
  const attack = g(scene.attack);

  return (
    <g>
      {/* line 0: chapter 2's trained tubes fold into the policy block; a critic beside it is deleted */}
      <PolicyTubes id={`${ID}-tubes0`} L={{ ...L0, x0: lerp(L0.x0, BLOCK.x - BLOCK.w / 2 + 10, smooth(fold)), dx: lerp(L0.dx, (BLOCK.w - 20) / 11, smooth(fold)) }} pi={CH2_PI} opacity={g(scene.open) * tubesEarly} wobble={drift} />
      {fold < 0.3 && (
        <Txt x={tubeX(L0, 11)} y={L0.base - CH2_PI[11] * L0.h - 14} size={30} weight={800} anchor="middle" opacity={g(scene.open) * (1 - fold * 4)}>
          83%
        </Txt>
      )}
      <PolicyBlock id={`${ID}-block`} x={BLOCK.x} y={lerp(BLOCK.y, BLOCK.y + 200, away)} w={BLOCK.w} h={BLOCK.h} opacity={clamp01(fold * 2 - 0.6) * (1 - away)} wobble={drift} glow={0.4} />
      <Txt x={BLOCK.x} y={BLOCK.y + BLOCK.h / 2 + 44} size={32} anchor="middle" opacity={g(scene.polL) * (1 - away)}>
        policy
      </Txt>
      {critic > 0.01 && (
        <g opacity={critic}>
          {crumble < 0.05 ? (
            <PolicyBlock id={`${ID}-critic`} x={CRITIC.x} y={CRITIC.y} w={CRITIC.w} h={CRITIC.h} dashed />
          ) : (
            SHARDS.map((sh, k) => {
              const u = clamp01(crumble * 1.3 - sh.y * 0.3);
              const x = CRITIC.x - CRITIC.w / 2 + sh.x * CRITIC.w + sh.dx * u;
              const y = CRITIC.y - CRITIC.h / 2 + sh.y * CRITIC.h + u * u * 260;
              return <rect key={k} x={x - 22} y={y - 16} width={44} height={32} rx={4} fill="none" stroke="#dbeafe" strokeOpacity={0.6 * (1 - u)} strokeWidth={2} strokeDasharray="8 6" transform={`rotate(${sh.rot * u} ${x} ${y})`} />;
            })
          )}
          {crumble < 0.05 && g(scene.guess) > 0.01 && g(scene.guess) < 0.99 && (
            <Txt x={CRITIC.x} y={CRITIC.y + 24} size={84} weight={800} color={DIM} anchor="middle" opacity={bump(g(scene.guess))}>
              ?
            </Txt>
          )}
          <Strike x1={CRITIC.x - CRITIC.w / 2 - 10} y1={CRITIC.y + CRITIC.h / 2 + 10} x2={CRITIC.x + CRITIC.w / 2 + 10} y2={CRITIC.y - CRITIC.h / 2 - 10} u={strike * (1 - crumble)} width={8} />
          <g opacity={g(scene.criticL) * (1 - crumble)}>
            <Txt x={CRITIC.x} y={CRITIC.y + CRITIC.h / 2 + 44} size={32} anchor="middle" color={SOFT}>
              critic
            </Txt>
            <Txt x={CRITIC.x} y={CRITIC.y + CRITIC.h / 2 + 76} size={24} anchor="middle" color={DIM} weight={500}>
              a 2nd network guessing the score
            </Txt>
          </g>
        </g>
      )}
      {g(scene.grpo) > 0.01 && (
        <g opacity={g(scene.grpo) * (1 - away)}>
          <Txt x={640} y={96} size={64} weight={800} color={INK} anchor="middle">
            GRPO
          </Txt>
          <Txt x={640} y={130} size={24} color={SOFT} anchor="middle" weight={500}>
            group relative policy optimization
          </Txt>
        </g>
      )}
      {rise > 0.01 && toRow < 0.01 && (
        <g>
          {Array.from({ length: 8 }, (_, k) => {
            const u = stag(rise, k, 8, 4);
            const x = CRITIC.x - 90 + (k % 4) * 60;
            const y = CRITIC.y - 30 + Math.floor(k / 4) * 70 + (1 - u) * 80;
            return <Candidate key={k} x={x} y={y} s={44} opacity={u} />;
          })}
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1={CRITIC.x - 90 + k * 60} y1={CRITIC.y - 4} x2={CRITIC.x - 90 + k * 60} y2={CRITIC.y + 14} stroke={SOFT} strokeWidth={2} opacity={clamp01(rise * 2 - 1)} />
          ))}
          <path d={`M${CRITIC.x - 90},${CRITIC.y - 58} Q ${CRITIC.x},${CRITIC.y - 96} ${CRITIC.x + 90},${CRITIC.y - 58}`} fill="none" stroke={SOFT} strokeWidth={2} opacity={clamp01(rise * 2 - 1)} />
          <Txt x={CRITIC.x} y={CRITIC.y + 110} size={26} anchor="middle" opacity={clamp01(rise * 2 - 1)}>
            compare attempts to each other
          </Txt>
        </g>
      )}

      {/* lines 1 to 4: the group on its reward ruler */}
      {g(scene.prompt) > 0.01 && (
        <g opacity={g(scene.prompt)}>
          <rect x={TX(0) - 30} y={70} width={TX(7) - TX(0) + 60} height={52} rx={12} fill="#0f1b2d" stroke={SOFT} strokeWidth={2} />
          <Txt x={TX(0) - 10} y={105} size={26} color={INK}>
            one prompt
          </Txt>
          {Array.from({ length: 8 }, (_, k) => (
            <line key={k} x1={TX(k)} y1={122} x2={TX(k)} y2={tileY(k) - TS / 2 - 6} stroke={SOFT} strokeOpacity={0.25 * clamp01(toRow * 2)} strokeWidth={1.5} />
          ))}
          <Txt x={TX(7) + 26} y={105} size={24} color={SOFT} anchor="end" weight={500} opacity={g(scene.eightL)}>
            → a group of 8
          </Txt>
        </g>
      )}
      {g(scene.stepL) > 0.01 && (
        <Txt x={TX(0) - 30} y={56} size={22} color={DIM} weight={500} opacity={g(scene.stepL) * (1 - groupOut) * (1 - g(scene.formula))}>
          drawn at step 5 of the toy training run
        </Txt>
      )}
      {ruler > 0.01 && (
        <g opacity={ruler}>
          <line x1={AXX} y1={ry(0) + 20} x2={AXX} y2={ry(1) - 24} stroke={SOFT} strokeWidth={3} />
          {Array.from({ length: 11 }, (_, k) => (
            <line key={k} x1={AXX - (k % 5 === 0 ? 14 : 7)} x2={AXX} y1={ry(k / 10)} y2={ry(k / 10)} stroke={SOFT} strokeWidth={2} />
          ))}
          <Txt x={AXX - 4} y={ry(1) - 36} size={24} anchor="middle" color={SOFT} weight={500}>
            reward
          </Txt>
          <Txt x={AXX - 22} y={ry(1) + 8} size={22} anchor="end" color={SOFT}>
            <tspan fill={PASS}>1</tspan>
            <tspan x={AXX - 22} y={ry(0) + 8} fill={BAD}>0</tspan>
          </Txt>
        </g>
      )}
      {meanU > 0.01 && (
        <g opacity={meanU}>
          <line x1={AXX} x2={lerp(AXX, TX(7) + 40, meanU)} y1={ry(mean)} y2={ry(mean)} stroke={JUDGE_LIT} strokeWidth={3} strokeDasharray="10 7" />
          <Txt x={TX(7) + 52} y={ry(mean) + 9} size={26} color={JUDGE_LIT} opacity={clamp01(meanU * 2 - 1)}>
            {disc ? 'mean = 1 ÷ 8 = 0.125' : 'mean = 0'}
          </Txt>
        </g>
      )}
      {sdU > 0.01 && (
        <g opacity={sdU}>
          <path d={`M${TX(7) + 40},${ry(mean)} l10,0 L${TX(7) + 50},${ry(mean + sd * sdU)} l-10,0`} fill="none" stroke={INK} strokeWidth={3} />
          <Txt x={TX(7) + 64} y={ry(mean + 0.331 * 0.5) - 26} size={28} color={INK} opacity={clamp01(sdU * 2 - 1)}>
            {disc ? 'spread = 0.33' : 'spread = 0'}
          </Txt>
          {disc > 0 && (
            <Txt x={TX(7) + 64} y={ry(mean + 0.331 * 0.5) + 2} size={20} color={SOFT} weight={500} opacity={clamp01(sdU * 2 - 1)}>
              = √(0.125 × 0.875)
            </Txt>
          )}
          <Txt x={TX(7) + 64} y={ry(mean + 0.331 * 0.5) - 58} size={20} color={DIM} weight={500} opacity={clamp01(sdU * 2 - 1) * (1 - g(scene.formula))}>
            how much they disagree
          </Txt>
        </g>
      )}
      {/* advantages: the passer's distance to the mean, counted in spreads */}
      {advUp > 0.01 && liveFactor > 0.01 && (() => {
        const x = TX(PASSER) - 44;
        const y0 = ry(mean);
        const y1 = lerp(y0, ry(1), advUp * liveFactor);
        const ticks = [1, 2].filter((m) => ry(mean + m * 0.331) > y1);
        return (
          <g>
            <line x1={x} y1={y0} x2={x} y2={y1 + 10} stroke={PASS} strokeWidth={7} strokeLinecap="round" />
            <path d={`M${x},${y1} l-11,16 l22,0 z`} fill={PASS} />
            {ticks.map((m) => (
              <line key={m} x1={x - 14} x2={x + 14} y1={ry(mean + m * 0.331)} y2={ry(mean + m * 0.331)} stroke={INK} strokeWidth={3} />
            ))}
          </g>
        );
      })()}
      {g(scene.advUpL) > 0.01 && (
        <g opacity={g(scene.advUpL) * (1 - groupOut) * liveFactor}>
          <Txt x={TX(PASSER) + 40} y={ry(0.62)} size={64} weight={800} color={PASS}>
            +2.65
          </Txt>
          <Txt x={TX(PASSER) + 44} y={ry(0.62) + 30} size={22} color={SOFT} weight={500}>
            (1 − 0.125) ÷ 0.33
          </Txt>
        </g>
      )}
      {advDn > 0.01 && liveFactor > 0.01 &&
        SHOW.rs.map((r, k) => {
          if (r) return null;
          const x = TX(k) - 38;
          const y0 = ry(mean);
          const y1 = lerp(y0, ry(0), advDn * liveFactor);
          return (
            <g key={k}>
              <line x1={x} y1={y0} x2={x} y2={y1 - 6} stroke={BAD} strokeWidth={6} strokeLinecap="round" />
              <path d={`M${x},${y1 + 6} l-9,-12 l18,0 z`} fill={BAD} />
            </g>
          );
        })}
      {g(scene.advDnL) > 0.01 && (
        <g opacity={g(scene.advDnL) * (1 - groupOut) * liveFactor}>
          <Txt x={TX(0) - 30} y={ry(0.42)} size={44} weight={800} color={BAD}>
            −0.38 each
          </Txt>
          <Txt x={TX(0) - 28} y={ry(0.42) + 28} size={22} color={SOFT} weight={500}>
            (0 − 0.125) ÷ 0.33
          </Txt>
        </g>
      )}
      {g(scene.formula) > 0.01 && (
        <Txt x={640} y={96} size={32} anchor="middle" color={INK} opacity={g(scene.formula) * (1 - groupOut) * (1 - g(scene.zeroL)) * (1 - g(scene.liveL))}>
          advantage = (reward − mean) ÷ spread
        </Txt>
      )}
      {g(scene.zeroL) > 0.01 && (
        <Txt x={640} y={96} size={32} anchor="middle" color={INK} opacity={g(scene.zeroL)}>
          all 8 fail: every advantage = 0
        </Txt>
      )}
      {g(scene.noPush) > 0.01 && (
        <Txt x={TX(3) + 50} y={ry(0) - 96} size={30} anchor="middle" color={DIM} opacity={g(scene.noPush)}>
          0.00 · no push
          <tspan x={TX(3) + 50} dy={34} fontSize={22} fontWeight={500}>
            spread 0: this run counts it as 0
          </tspan>
        </Txt>
      )}
      {g(scene.liveL) > 0.01 && (
        <Txt x={640} y={96} size={32} anchor="middle" color={INK} opacity={g(scene.liveL) * (1 - groupOut)}>
          mixed group: the arrows come back
        </Txt>
      )}
      {toRow > 0.01 && groupOut < 0.99 &&
        SHOW.rs.map((r, k) => {
          const fromX = CRITIC.x - 90 + (k % 4) * 60;
          const fromY = CRITIC.y - 30 + Math.floor(k / 4) * 70;
          const e = smooth(stag(toRow, k, 8, 3));
          let x = lerp(fromX, TX(k), e);
          let y = lerp(fromY, tileY(k), e);
          let sz = lerp(44, TS, e);
          // pour: the group flows down into the tubes
          if (pour > 0) {
            const pu = smooth(stag(pour, k, 8, 3));
            x = lerp(x, tubeX(L0, SHOW.acts[k]), pu);
            y = lerp(y, L0.base - 20, pu);
            sz = lerp(sz, 10, pu);
          }
          const stamped = sweep > 0 && (sweep * 8 > k + 0.5 || park > 0);
          const isPass = k === PASSER && allFail < 0.5;
          const ring = stamped ? (isPass ? 1 : -1) : 0;
          return (
            <g key={k}>
              <Candidate x={x} y={y} s={sz} ring={ring} color={isPass && up1 > 0.5 ? mix('#6fa8dc', '#34d399', 0.3) : undefined} opacity={1 - clamp01(pour * 1.5 - 0.5)} />
              {up1 > 0.01 && pour < 0.1 && (
                <circle cx={x + sz / 2 + 6} cy={y - sz / 2 - 6} r={14} fill={isPass ? '#065f46' : '#7f1d1d'} stroke={isPass ? PASS : BAD} strokeWidth={2} opacity={k === PASSER ? up1 : down7} />
              )}
            </g>
          );
        })}

      {up1 > 0.01 && pour < 0.1 && (
        <g>
          {SHOW.rs.map((_, k) => {
            const isPass = k === PASSER && allFail < 0.5;
            const o = k === PASSER ? up1 : down7;
            return (
              <Txt key={k} x={TX(k) + TS / 2 + 6} y={tileY(k) - TS / 2 - 6 + 7} size={20} weight={800} anchor="middle" opacity={o}>
                {isPass ? '1' : '0'}
              </Txt>
            );
          })}
        </g>
      )}

      {/* lines 5 to 8: training with groups of eight */}
      <PolicyTubes
        id={`${ID}-tubes1`}
        L={tubeL}
        pi={piLate}
        opacity={tubesLate * (1 - clamp01(fold7 * 3 - 1.4))}
        wobble={drift}
        color={(i) => (i === 11 && step > 0 ? '#2a86d6' : POLICY)}
      />
      {fold7 > 0.01 && (
        <PolicyBlock id={`${ID}-block7`} x={BLOCK7.x} y={BLOCK7.y} w={BLOCK7.w} h={BLOCK7.h} opacity={clamp01(fold7 * 3 - 1.4)} wobble={drift} glow={0.3} />
      )}
      {tubesLate > 0.01 && fold7 < 0.5 && (
        <Txt x={tubeX(L0, 0)} y={L0.base + 34} size={22} color={SOFT} anchor="middle" opacity={tubesLate * (1 - fold7 * 2)}>
          {HONEST.map((p, i) => (
            <tspan key={i} x={tubeX(L0, i)} fill={i === 11 ? PASS : SOFT}>{`${Math.round(p * 100)}%`}</tspan>
          ))}
        </Txt>
      )}
      {tubesLate > 0.01 && (
        <g opacity={tubesLate}>
          <Txt x={80} y={70} size={24} color={SOFT} weight={500}>
            a toy: made-up numbers
          </Txt>
          <Txt x={80} y={102} size={24} color="#8fc4f2" opacity={1 - fold7}>
            liquid = chance it is picked
          </Txt>
        </g>
      )}
      {g(scene.done) > 0.01 && fold7 < 0.5 && (
        <Txt x={tubeX(L0, 11)} y={bestTop - 14} size={34} weight={800} anchor="middle" opacity={g(scene.done) * (1 - fold7 * 2)}>
          {`${Math.round(FINAL_BEST * 100)}%`}
        </Txt>
      )}
      <TestSlab id={`${ID}-slab`} x={slabPos.x} y={slabPos.y} w={slabPos.w} h={slabPos.h} marks={slabMarks} opacity={slabO} glow={bump(sweep) * 0.6} />
      {crack > 0.01 && (
        <path
          d={`M${SLAB1.x + 10},${SLAB1.y - SLAB1.h / 2} L${SLAB1.x - 4},${SLAB1.y - 20} L${SLAB1.x + 14},${SLAB1.y + 8} L${SLAB1.x - 8},${SLAB1.y + 40} L${SLAB1.x + 6},${SLAB1.y + SLAB1.h / 2}`}
          fill="none"
          stroke="#f8fafc"
          strokeWidth={2.5}
          pathLength={1}
          strokeDasharray={`${crack} 1`}
        />
      )}
      {attack > 0.01 && (
        <g opacity={clamp01(attack * 2)}>
          <circle cx={lerp(1260, SLAB1.x + SLAB1.w / 2 + 22, smooth(attack))} cy={SLAB1.y + 30} r={16} fill={BAD} opacity={0.25} />
          <circle cx={lerp(1260, SLAB1.x + SLAB1.w / 2 + 22, smooth(attack))} cy={SLAB1.y + 30} r={9} fill={BAD} />
        </g>
      )}
      {g(scene.counter) > 0.01 && (
        <Txt x={870} y={58} size={26} color={INK} opacity={g(scene.counter)}>
          {step >= STEPS ? `${STEPS} steps` : `step ${Math.round(head)} of ${STEPS}`}
        </Txt>
      )}
      {g(scene.noCritic) > 0.01 && (
        <g opacity={g(scene.noCritic)}>
          <rect x={590} y={34} width={34} height={44} rx={6} fill="none" stroke="#dbeafe" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="6 4" />
          <Strike x1={584} y1={84} x2={630} y2={28} u={1} width={4} />
          <Txt x={638} y={66} size={22} color={SOFT} weight={500}>
            no critic
          </Txt>
        </g>
      )}
      {gridO > 0.01 &&
        batch.rs.map((r, k) => (
          <Candidate key={k} x={gx(k)} y={gy(k)} s={26} ring={step > 0 ? (r ? 1 : -1) : 0} opacity={gridO * stag(clamp01(g(scene.counter) * 1.2), k, 8, 3)} />
        ))}
      {g(scene.setupL) > 0.01 && (
        <Txt x={590} y={114} size={22} color={SOFT} weight={500} opacity={g(scene.setupL)}>
          groups of 8 · same start
        </Txt>
      )}
      {chart > 0.01 && (
        <g opacity={chart}>
          <line x1={CX0} y1={cyv(0)} x2={CX1} y2={cyv(0)} stroke={DIM} strokeWidth={2} />
          <line x1={CX0} y1={cyv(0.85)} x2={CX1} y2={cyv(0.85)} stroke={DIM} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="5 6" />
          <path d={curvePath(head)} fill="none" stroke={PASS} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={cxs(head)} cy={cyv(headV)} r={7} fill={PASS} />
          <Txt x={1012} y={262} size={24} color={SOFT} anchor="end" weight={500}>
            pass rate
          </Txt>
          <Txt x={CX1} y={268} size={56} weight={800} color={PASS} anchor="end">
            {`${(headV * 100).toFixed(1)}%`}
          </Txt>
          {g(scene.fromL) > 0.01 && (
            <Txt x={CX0 + 14} y={cyv(START) + 34} size={26} color={PASS} opacity={g(scene.fromL) * 0.8}>
              {`${(START * 100).toFixed(1)}%`}
            </Txt>
          )}
          {g(scene.done) > 0.01 && <circle cx={cxs(STEPS)} cy={cyv(FINAL)} r={8 + 10 * g(scene.done)} fill="none" stroke={PASS} strokeWidth={2.5} opacity={g(scene.done)} />}
          {g(scene.drNote) > 0.01 && (
            <Txt x={CX0} y={cyv(0) + 30} size={20} color={DIM} weight={500} opacity={g(scene.drNote)}>
              a later paper drops ÷ spread
              <tspan x={CX0} dy={26}>(not run here)</tspan>
            </Txt>
          )}
        </g>
      )}

      {/* line 7: the recipe, and a critic as big as the policy that no one trains */}
      {g(scene.recipe) > 0.01 && (
        <Txt x={(BLOCK7.x + CRITIC7.x) / 2} y={150} size={32} anchor="middle" color={INK} opacity={g(scene.recipe)}>
          DeepSeekMath · DeepSeek-R1
        </Txt>
      )}
      {g(scene.twin) > 0.01 && (
        <g opacity={g(scene.twin)}>
          <PolicyBlock id={`${ID}-critic7`} x={lerp(BLOCK7.x, CRITIC7.x, smooth(g(scene.twin)))} y={CRITIC7.y} w={CRITIC7.w} h={CRITIC7.h} dashed />
          <Strike x1={CRITIC7.x - CRITIC7.w / 2} y1={CRITIC7.y + CRITIC7.h / 2} x2={CRITIC7.x + CRITIC7.w / 2} y2={CRITIC7.y - CRITIC7.h / 2} u={clamp01(g(scene.twin) * 2 - 1)} width={6} />
          <Txt x={BLOCK7.x} y={BLOCK7.y + BLOCK7.h / 2 + 40} size={26} anchor="middle">
            policy
          </Txt>
          <Txt x={CRITIC7.x} y={CRITIC7.y + CRITIC7.h / 2 + 40} size={26} anchor="middle" color={SOFT}>
            critic: same size, dropped
          </Txt>
        </g>
      )}
      {g(scene.stats) > 0.01 && (
        <g opacity={g(scene.stats) * (1 - card)}>
          <Txt x={gx(0) - 16} y={gy(4) + 46} size={22} color={JUDGE_LIT}>
            {`step 300: ${LAST.rs.reduce((a, b) => a + b, 0)} of 8`}
          </Txt>
          <Txt x={gx(0) - 16} y={gy(4) + 70} size={22} color={JUDGE_LIT}>
            {`mean ${LAST_MEAN.toFixed(3)}`}
          </Txt>
        </g>
      )}
      {g(scene.price) > 0.01 && (
        <g opacity={g(scene.price)}>
          {batch.rs.map((_, k) => (
            <rect key={k} x={gx(k) - 19} y={gy(k) - 19} width={38} height={38} rx={9} fill="none" stroke={JUDGE_LIT} strokeWidth={2} opacity={stag(g(scene.price), k, 8, 3)} />
          ))}
          <Txt x={(BLOCK7.x + CRITIC7.x) / 2} y={192} size={24} anchor="middle" color={JUDGE_LIT}>
            the price: a whole group per prompt, all checked
          </Txt>
        </g>
      )}
      {card > 0.01 && drop < 0.99 && (() => {
        const e = smooth(card);
        const cx = lerp(gx(1.5), 980, e);
        const cy = lerp(gy(0) + 17, 150, e);
        const dx = lerp(cx, tubeX(L0, 11), smooth(drop));
        const dy = lerp(cy, bestTop + 10, smooth(drop));
        const w = lerp(140, 150, e) * (1 - 0.7 * smooth(drop));
        return (
          <g opacity={1 - clamp01(drop * 1.6 - 0.6)}>
            <rect x={dx - w / 2} y={dy - 34 * (1 - 0.7 * smooth(drop))} width={w} height={68 * (1 - 0.7 * smooth(drop))} rx={12} fill="#10233a" stroke={JUDGE_LIT} strokeWidth={2.5} opacity={e} />
            {drop < 0.3 &&
              Array.from({ length: 8 }, (_, k) => <Candidate key={k} x={dx - 56 + k * 16} y={dy - 8} s={12} ring={LAST.rs[k] ? 1 : -1} opacity={e} />)}
            {drop < 0.3 && (
              <Txt x={dx} y={dy + 24} size={20} anchor="middle" color={JUDGE_LIT} opacity={e}>
                ÷ spread
              </Txt>
            )}
          </g>
        );
      })()}
      {crack > 0.01 && (
        <g opacity={crack}>
          <Txt x={1060} y={250 - 130} size={24} anchor="end" color={SOFT} weight={500}>
            next:
          </Txt>
          <Txt x={1060} y={278 - 130} size={24} anchor="end" color={BAD}>
            attack the verifier
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
