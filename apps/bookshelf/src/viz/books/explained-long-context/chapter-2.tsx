// Long Context, chapter 2: the slowest clock hand of an example head, its green trained arc, a 256-token
// document that pushes it into red, and the two fixes (squeeze positions, retune the base) with their cost.
import { MathLabel, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  DANGER,
  DANGER_LIT,
  DIM,
  Dial,
  HAND_PALE,
  Hand,
  Label,
  Q,
  Q_LIT,
  RIGHT,
  RIGHT_LIT,
  SOFT,
  TILE_LIT,
  arcPath,
  clamp01,
  clockX,
  clockY,
  lerp,
  mix,
  mono,
  smooth,
  wedgePath,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-long-context-2';
const TAU = Math.PI * 2;

// ── real RoPE arithmetic: a 16-number head, 8 hands, base 100 ──────────────
const N = 8;
const rates = (base: number) => Array.from({ length: N }, (_, j) => Math.pow(base, -j / N));
const R100 = rates(100); // 1, 0.56, 0.32, 0.18, 0.1, 0.056, 0.032, 0.0178
const SLOW = R100[N - 1]; // 0.01778
const SEEN = SLOW * 64; // 1.14 rad: all the slow hand ever swept in training
const AT256 = SLOW * 256; // 4.55 rad
const BASE_NTK = 100 * Math.pow(4, 16 / 14); // 487.6, "about 490"
const RNTK = rates(BASE_NTK);
const score = (gap: number, r: number[]) => r.reduce((a, t) => a + Math.cos(t * gap), 0) / N;
const C_RAW = score(0, R100) - score(1, R100); // 0.0858
const C_PI = score(0, R100) - score(0.25, R100); // 0.0057
const C_NTK = score(0, RNTK) - score(1, RNTK); // 0.0741

// ── layout ─────────────────────────────────────────────────────────────────
const BIG = { x: 420, y: 300, r: 195 };
const SMALL = { x: 215, y: 250, r: 130 };
const CENTER = { x: 640, y: 290, r: 200 };
const rowDial = (i: number) => ({ x: 112 + i * 151, y: 300, r: 58 });
const FASTD = { x: 1000, y: 262, r: 112 };

// bars, drawn to scale from a zero baseline
const BASE_Y = 470;
const BAR_PX = 280 / C_RAW;
const BARS = [
  { x: 640, v: C_RAW, text: '0.09', name: 'raw', fill: 'blue' },
  { x: 860, v: C_PI, text: '0.006', name: 'squeezed ÷ 4', fill: 'orange' },
  { x: 1080, v: C_NTK, text: '0.07', name: "'NTK-aware'", fill: 'green' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const rowIn = tl.channel('rowIn', 0);
  const rowPos = tl.channel('rowPos', 0);
  const trained = tl.channel('trained', 0);
  const swell = tl.channel('swell', 0);
  const ang = tl.channel('ang', 0);
  const seen = tl.channel('seen', 0);
  const seenTxt = tl.channel('seenTxt', 0);
  const posN = tl.channel('posN', 64);
  const posOn = tl.channel('posOn', 0);
  const sum = tl.channel('sum', 0);
  const never = tl.channel('never', 0);
  const fastIn = tl.channel('fastIn', 0);
  const fastPos = tl.channel('fastPos', 0);
  const fast40 = tl.channel('fast40', 0);
  const fast10 = tl.channel('fast10', 0);
  const noTurn = tl.channel('noTurn', 0);
  const pi = tl.channel('pi', 0);
  const div = tl.channel('div', 0);
  const familiar = tl.channel('familiar', 0);
  const toSmall = tl.channel('toSmall', 0);
  const bars = tl.channel('bars', 0);
  const ratio = tl.channel('ratio', 0);
  const blur = tl.channel('blur', 0);
  const ntk = tl.channel('ntk', 0);
  const baseTxt = tl.channel('baseTxt', 0);
  const barsOut = tl.channel('barsOut', 0);
  const strip = tl.channel('strip', 0);
  const worse = tl.channel('worse', 0);
  const tune = tl.channel('tune', 0);
  const close = tl.channel('close', 0);
  const tags = tl.channel('tags', 0);
  const names = tl.channel('names', 0);
  const contrast = tl.channel('contrast', 0);
  const oldTxt = tl.channel('oldTxt', 0);
  const reach = tl.channel('reach', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: eight hands turn through 64 training tokens; the slowest swells; its small arc
  tl.tween(rowIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(trained, 1, { at: voice.on(0, 'sixty'), dur: 0.5, ease: ease.enter });
  tl.tween(rowPos, 64, { at: voice.on(0, 'trained'), dur: 3.2, ease: ease.move });
  tl.tween(swell, 1, { at: voice.on(0, 'slowest'), dur: 1.4, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(0, 'slowest') + 0.4, dur: 0.6, ease: ease.enter });
  tl.set(ang, SEEN, 0);
  tl.tween(ang, 0, { at: voice.on(0, 'measures'), dur: 0.9, ease: ease.move });
  tl.tween(ang, SEEN, { at: voice.on(0, 'swept'), dur: 1.0, ease: ease.move });
  tl.tween(seen, 1, { at: voice.on(0, 'swept'), dur: 1.0, ease: ease.move });
  tl.tween(seenTxt, 1, { at: voice.on(0, 'small'), dur: 0.5, ease: ease.enter });

  // line 1: a 256-token document; the slow hand swings to 4.55 rad, never seen
  const s1 = voice.on(1, 'two');
  const d1 = voice.on(1, 'half') - s1;
  tl.tween(posOn, 1, { at: s1, dur: 0.5, ease: ease.enter });
  tl.tween(posN, 256, { at: s1, dur: d1, ease: ease.move });
  tl.tween(ang, AT256, { at: s1, dur: d1, ease: ease.move });
  tl.tween(sum, 1, { at: voice.on(1, 'about') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(never, 1, { at: voice.on(1, 'never') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: the fastest hand wraps 40 times (10 in training); the slow one never completes a turn
  tl.tween(fastIn, 1, { at: voice.on(2, 'fastest'), dur: 0.7, ease: ease.enter });
  tl.tween(fastPos, 256, { at: voice.on(2, 'wrapped'), dur: voice.after(2, 'times') - voice.on(2, 'wrapped'), ease: ease.move });
  tl.tween(fast40, 1, { at: voice.on(2, 'forty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fast10, 1, { at: voice.on(2, 'ten') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(noTurn, 1, { at: voice.on(2, 'never') - 0.1, dur: 0.8, ease: ease.draw });

  // line 3: position interpolation, every position divided by four
  tl.tween(fastIn, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(noTurn, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(pi, 1, { at: voice.on(3, 'position') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(div, 1, { at: voice.on(3, 'divide') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(sum, 0, { at: voice.on(3, 'slow'), dur: 0.4, ease: ease.move });
  tl.tween(ang, SEEN, { at: voice.on(3, 'slow'), dur: voice.on(3, 'back') + 0.2 - voice.on(3, 'slow'), ease: ease.move });
  tl.tween(never, 0, { at: voice.on(3, 'slow'), dur: 0.6, ease: ease.move });
  tl.tween(familiar, 1, { at: voice.on(3, 'trained') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: squeezing costs contrast between neighbors, drawn to scale
  const s4 = voice.on(4, 'contrast') - 0.1;
  tl.tween(pi, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(div, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(familiar, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(posOn, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(seenTxt, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(names, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(toSmall, 1, { at: s4, dur: 1.2, ease: ease.move });
  tl.tween(contrast, 1, { at: voice.on(4, 'contrast') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bars, 1, { at: voice.on(4, 'zero') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bars, 2, { at: voice.on(4, 'zero#3') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ratio, 1, { at: voice.on(4, 'fifteen') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(blur, 1, { at: voice.on(4, 'Adjacent') - 0.1, dur: 1.0, ease: ease.move });

  // line 5: a new base: the slow hand comes back into range; contrast survives
  const s5 = voice.at(5);
  tl.tween(blur, 2, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(ratio, 0, { at: voice.on(5, 'change'), dur: 0.5, ease: ease.move });
  tl.tween(ang, AT256, { at: s5 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(toSmall, 0.55, { at: s5 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(baseTxt, 1, { at: voice.on(5, 'base') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ntk, 1, { at: voice.on(5, 'four') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ang, SEEN, { at: voice.on(5, 'slows'), dur: 1.3, ease: ease.move });
  tl.tween(bars, 3, { at: voice.on(5, 'zero') - 0.1, dur: 0.8, ease: ease.move });

  // line 6: the old 2048 tokens, a little worse; a short finetune brings it back
  const s6 = voice.at(6);
  tl.tween(barsOut, 1, { at: s6, dur: 0.6, ease: ease.move });
  tl.tween(baseTxt, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(strip, 1, { at: voice.on(6, 'Stretched'), dur: 0.8, ease: ease.move });
  tl.tween(worse, 1, { at: voice.on(6, 'old') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(oldTxt, 1, { at: voice.on(6, 'old') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tune, 1, { at: voice.on(6, 'very'), dur: 1.4, ease: ease.move });

  // line 7: closing image
  const s7 = voice.at(7);
  tl.tween(strip, 0, { at: s7, dur: 0.6, ease: ease.move });
  tl.tween(close, 1, { at: s7 + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(ang, SEEN * 0.62, { at: s7 + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(7, 'squeezing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tags, 2, { at: voice.on(7, 'retuning') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(reach, 1, { at: voice.on(7, 'precision') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, rowIn, rowPos, trained, swell, ang, seen, seenTxt, posN, posOn, sum, never, fastIn, fastPos, fast40, fast10,
    noTurn, names, contrast, oldTxt, pi, div, familiar, toSmall, bars, ratio, blur, ntk, baseTxt, barsOut, strip, worse, tune, close, tags, reach,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const rowIn = s.get(scene.rowIn);
  const rowPos = s.get(scene.rowPos);
  const trained = s.get(scene.trained);
  const swell = s.get(scene.swell);
  const ang = s.get(scene.ang);
  const seen = s.get(scene.seen);
  const seenTxt = s.get(scene.seenTxt);
  const posN = s.get(scene.posN);
  const posOn = s.get(scene.posOn);
  const sum = s.get(scene.sum);
  const never = s.get(scene.never);
  const fastIn = s.get(scene.fastIn);
  const fastPos = s.get(scene.fastPos);
  const fast40 = s.get(scene.fast40);
  const fast10 = s.get(scene.fast10);
  const noTurn = s.get(scene.noTurn);
  const pi = s.get(scene.pi);
  const div = s.get(scene.div);
  const familiar = s.get(scene.familiar);
  const toSmall = s.get(scene.toSmall);
  const bars = s.get(scene.bars);
  const ratio = s.get(scene.ratio);
  const blur = s.get(scene.blur);
  const ntk = s.get(scene.ntk);
  const baseTxt = s.get(scene.baseTxt);
  const barsOut = s.get(scene.barsOut);
  const strip = s.get(scene.strip);
  const worse = s.get(scene.worse);
  const tune = s.get(scene.tune);
  const close = s.get(scene.close);
  const tags = s.get(scene.tags);
  const reach = s.get(scene.reach);
  const names = s.get(scene.names);
  const contrast = s.get(scene.contrast);
  const oldTxt = s.get(scene.oldTxt);
  const T = life * voice.duration;

  // where the big dial sits
  const sw = smooth(swell);
  const from = rowDial(N - 1);
  const ts = smooth(toSmall);
  const cl = smooth(close);
  let d = { x: lerp(from.x, BIG.x, sw), y: lerp(from.y, BIG.y, sw), r: lerp(from.r, BIG.r, sw) };
  d = { x: lerp(d.x, SMALL.x, ts), y: lerp(d.y, SMALL.y, ts), r: lerp(d.r, SMALL.r, ts) };
  d = { x: lerp(d.x, CENTER.x, cl), y: lerp(d.y, CENTER.y, cl), r: lerp(d.r, CENTER.r, cl) };
  const out = clamp01((ang - SEEN) / 0.12);
  const handCol = mix(HAND_PALE, DANGER_LIT, out);
  const redGlow = out * (0.6 + 0.25 * Math.sin(T * 2.4));

  // the row of eight (line 0)
  const rowOp = rowIn * (1 - sw);
  const row =
    rowOp > 0.001
      ? R100.slice(0, N - 1).map((rate, i) => {
          const p = rowDial(i);
          const a = rowPos * rate;
          const shrink = 1 - 0.4 * sw;
          return (
            <Dial key={i} id={ID} cx={p.x - 40 * sw} cy={p.y} r={p.r * shrink} opacity={rowOp} glow={0.35} ticks={4}>
              <path d={arcPath(p.x - 40 * sw, p.y, p.r * shrink * 0.9, 0, Math.min(a, TAU))} fill="none" stroke={RIGHT} strokeWidth={6} strokeLinecap="round" opacity={trained * 0.85} />
              <Hand cx={p.x - 40 * sw} cy={p.y} r={p.r * shrink * 0.8} a={a} color={HAND_PALE} width={4} />
            </Dial>
          );
        })
      : null;
  const slowRowA = sw < 0.001 ? rowPos * SLOW : ang;
  const bigA = slowRowA;

  // the numbers of lines 1-3
  const shownPos = Math.round(posN);
  const divU = smooth(div);
  const fastOn = fastIn > 0.001;

  // bars
  const barOp = (1 - barsOut) * Math.max(contrast, clamp01(bars * 2));
  const barH = (i: number) => BARS[i].v * BAR_PX * smooth(clamp01(bars - i));

  return (
    <g>
      <CastDefs id={ID} />

      {row}
      {rowOp > 0.001 && <Label x={640} y={170} text="trained on 64 tokens" size={34} color={RIGHT_LIT} opacity={trained * rowOp} />}
      {rowOp > 0.001 && <Label x={640} y={440} text="8 hands of an example head, fast to slow" size={26} color={DIM} weight={500} opacity={rowOp} />}

      {/* the big slow dial */}
      <Dial id={ID} cx={d.x} cy={d.y} r={d.r} glow={0.55 + 0.1 * Math.sin(T * 0.8)}>
        {redGlow > 0.01 && <circle cx={d.x} cy={d.y} r={d.r * 1.25} fill={`url(#${ID}-redglow)`} opacity={redGlow} />}
        {/* trained arc: green */}
        <path d={wedgePath(d.x, d.y, d.r * 0.9, 0, Math.max(SEEN * (sw < 1 ? Math.min(1, trained) : 1), 0.0001))} fill={RIGHT} opacity={0.26 * (sw > 0.001 ? 1 : 0)} />
        <path d={arcPath(d.x, d.y, d.r * 0.9, 0, SEEN)} fill="none" stroke={RIGHT} strokeWidth={Math.max(3, d.r * 0.04)} strokeLinecap="round" opacity={sw > 0.001 ? 0.95 : trained} />
        {seen > 0.001 && seen < 0.999 && (
          <path d={wedgePath(d.x, d.y, d.r * 0.9, 0, bigA)} fill={RIGHT_LIT} opacity={0.25 * Math.sin(Math.PI * seen)} />
        )}
        {/* never seen: red */}
        {ang > SEEN + 0.005 && (
          <>
            <path d={wedgePath(d.x, d.y, d.r * 0.9, SEEN, ang)} fill={DANGER} opacity={0.3} />
            <path d={arcPath(d.x, d.y, d.r * 0.9, SEEN, ang)} fill="none" stroke={DANGER_LIT} strokeWidth={Math.max(3, d.r * 0.04)} strokeLinecap="round" />
          </>
        )}
        {noTurn > 0.001 && (
          <path
            d={arcPath(d.x, d.y, d.r * 1.08, AT256, AT256 + (TAU - AT256) * smooth(noTurn))}
            fill="none"
            stroke={SOFT}
            strokeWidth={3}
            strokeDasharray="10 9"
            strokeLinecap="round"
          />
        )}
        <Hand cx={d.x} cy={d.y} r={d.r * 0.8} a={bigA} color={handCol} width={Math.max(4, d.r * 0.05)} />
      </Dial>

      {/* names around the big dial */}
      <Label x={60} y={92} text="slowest hand" size={30} color={HAND_PALE} anchor="start" opacity={names} />
      <Label x={60} y={124} text="example head: 8 hands" size={22} color={DIM} anchor="start" weight={500} opacity={names} />
      {seenTxt > 0.001 && (
        <g opacity={seenTxt}>
          <Label x={clockX(d.x, d.r + 24, SEEN / 2)} y={clockY(d.y, d.r + 24, SEEN / 2) - 6} text="seen in training" size={28} color={RIGHT_LIT} anchor="start" />
          <Label x={clockX(d.x, d.r + 24, SEEN / 2) + 10} y={clockY(d.y, d.r + 24, SEEN / 2) + 26} text="1.14 radians" size={28} color={RIGHT_LIT} anchor="start" family={mono} />
        </g>
      )}
      <Label x={d.x} y={d.y + d.r * 0.3} text="never seen in training" size={28} color={DANGER_LIT} opacity={never} />
      <Label x={d.x} y={d.y + d.r * 0.3 + 46} text="4.55 radians" size={36} color={DANGER_LIT} family={mono} weight={700} opacity={never * fastIn} />
      {noTurn > 0.001 && (
        <g opacity={noTurn}>
          <Label x={d.x - 96} y={d.y - 92} text="never" size={26} color={SOFT} />
          <Label x={d.x - 96} y={d.y - 62} text="completes" size={26} color={SOFT} />
          <Label x={d.x - 96} y={d.y - 32} text="a turn" size={26} color={SOFT} />
        </g>
      )}

      {/* right column: position counter and sums */}
      {posOn > 0.001 && (
        <g opacity={posOn * (1 - fastIn)}>
          <Label x={1000} y={160} text={pi > 0.001 ? 'position interpolation' : 'position'} size={30} color={pi > 0.001 ? Q_LIT : SOFT} />
          <Label x={1000} y={268} text={divU > 0.5 ? '64' : String(shownPos)} size={112} color={divU > 0.5 ? RIGHT_LIT : SOFT} family={mono} weight={700} opacity={divU > 0.001 && divU < 0.999 ? Math.abs(divU - 0.5) * 2 : 1} />
          <Label x={1000} y={316} text={div > 0.001 ? '256 ÷ 4 = 64' : 'tokens (an example)'} size={28} color={div > 0.001 ? Q_LIT : DIM} family={div > 0.001 ? mono : undefined} weight={div > 0.001 ? 700 : 500} />
          <Label x={1000} y={402} text="0.0178 × 256 =" size={30} color={SOFT} family={mono} opacity={sum} />
          <Label x={1000} y={468} text="4.55 radians" size={56} color={DANGER_LIT} family={mono} weight={700} opacity={sum} />
          <Label x={1000} y={402} text="0.0178 × 64 =" size={30} color={SOFT} family={mono} opacity={familiar} />
          <Label x={1000} y={468} text="1.14: familiar" size={52} color={RIGHT_LIT} family={mono} weight={700} opacity={familiar} />
        </g>
      )}
      {fastOn && (
        <g opacity={fastIn}>
          <Label x={1000} y={92} text="256 tokens" size={30} color={SOFT} family={mono} />
          <Dial id={ID} cx={FASTD.x} cy={FASTD.y} r={FASTD.r * (0.6 + 0.4 * smooth(fastIn))} glow={0.4}>
            <circle cx={FASTD.x} cy={FASTD.y} r={FASTD.r * 0.9} fill="none" stroke={RIGHT} strokeWidth={6} opacity={0.9 * fast10} />
            {fastPos > 2 && fastPos < 254 && <circle cx={FASTD.x} cy={FASTD.y} r={FASTD.r * 0.55} fill={HAND_PALE} opacity={0.12} />}
            <Hand cx={FASTD.x} cy={FASTD.y} r={FASTD.r * 0.8} a={fastPos} color={HAND_PALE} width={5} />
          </Dial>
          <Label x={1000} y={408} text="fastest hand" size={28} color={HAND_PALE} />
          <Label x={1000} y={448} text={`256 ÷ 6.28 = ${fast40 > 0.5 ? 40 : Math.floor(fastPos / TAU)} turns`} size={28} color={SOFT} family={mono} opacity={clamp01(fast40 + (fastPos > 1 ? 1 : 0))} />
          <Label x={1000} y={486} text="in training: 64 ÷ 6.28 = 10 turns" size={24} color={RIGHT_LIT} family={mono} opacity={fast10} />
        </g>
      )}

      {/* bars: neighbor contrast */}
      {barOp > 0.001 && (
        <g opacity={barOp}>
          <Label x={860} y={84} text="neighbor contrast, this 8-hand head" size={28} color={SOFT} />
          <line x1={540} y1={BASE_Y} x2={1180} y2={BASE_Y} stroke={DIM} strokeOpacity={0.5} strokeWidth={2} opacity={clamp01(bars * 3)} />
          {BARS.map((b, i) => {
            const u = clamp01(bars - i);
            if (u <= 0.001) return null;
            const h = barH(i);
            return (
              <g key={b.name} opacity={clamp01(u * 2)}>
                <rect x={b.x - 62} y={BASE_Y - h} width={124} height={Math.max(h, 1)} rx={6} fill={`url(#${ID}-${b.fill})`} />
                <Label x={b.x} y={BASE_Y - h - 14} text={b.text} size={52} color={i === 0 ? HAND_PALE : i === 1 ? Q_LIT : RIGHT_LIT} family={mono} weight={700} />
                <Label x={b.x} y={BASE_Y - h - 72} text={b.name} size={26} color={DIM} />
              </g>
            );
          })}
          {ratio > 0.001 && (
            <g opacity={ratio}>
              <path d={`M752,${BASE_Y - barH(0)}V${BASE_Y - barH(1) - 4}`} stroke={SOFT} strokeWidth={3} markerEnd="" />
              <path d={`M742,${BASE_Y - barH(1) - 16}l10,12l10,-12`} fill="none" stroke={SOFT} strokeWidth={3} />
              <Label x={762} y={300} text="≈15× weaker" size={30} color={SOFT} anchor="start" />
              <Label x={762} y={336} text="0.09 ÷ 0.006" size={24} color={DIM} anchor="start" family={mono} />
            </g>
          )}
          {contrast > 0.001 && blur < 1.999 && (
            <g opacity={blur < 1 ? contrast : 2 - blur}>
              {(() => {
                const m = smooth(Math.min(1, blur));
                const sep = lerp(46, 0, m);
                return (
                  <>
                    <ellipse cx={860} cy={250} rx={20 + 26 * m} ry={18} fill={Q} opacity={0.25 * m} />
                    <circle cx={860 - sep} cy={250} r={14} fill={Q_LIT} opacity={1 - 0.5 * m} />
                    <circle cx={860 + sep} cy={250} r={14} fill={Q_LIT} opacity={1 - 0.5 * m} />
                    <Label x={860} y={210} text="a token and its neighbor" size={26} color={Q_LIT} opacity={clamp01(1 - m * 3)} />
                    <Label x={860} y={210} text="neighbors blur" size={26} color={Q_LIT} opacity={clamp01(m * 3 - 2)} />
                  </>
                );
              })()}
            </g>
          )}
        </g>
      )}

      {/* the base change, written on the small dial */}
      {baseTxt > 0.001 && (
        <g opacity={baseTxt}>
          <Label x={d.x} y={d.y + d.r * 0.55} text={ntk > 0.5 ? 'base ≈ 490' : 'base 100'} size={34} color={ntk > 0.5 ? RIGHT_LIT : SOFT} family={mono} weight={700} opacity={ntk > 0.001 && ntk < 0.999 ? Math.abs(ntk - 0.5) * 2 : 1} />
          <MathLabel tex="100 \times 4^{16/14} \approx 490" x={d.x} y={d.y - d.r - 34} fontSize={28} color={SOFT} opacity={ntk} />
        </g>
      )}

      {/* the old 2048 tokens */}
      {strip > 0.001 && (
        <g opacity={strip}>
          <Label x={900} y={120} text="stretched Llama models" size={28} color={SOFT} />
          {/* a level: benchmark quality */}
          {(() => {
            const drop = 22 * smooth(worse) * (1 - smooth(tune));
            const y = 220 + drop;
            const w = lerp(330, 610, smooth(tune));
            return (
              <>
                <line x1={590} y1={220} x2={1220} y2={220} stroke={DIM} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="6 8" />
                <line x1={590} y1={y} x2={920} y2={y} stroke={worse > 0.001 ? mix(HAND_PALE, DANGER_LIT, smooth(worse) * (1 - smooth(tune))) : HAND_PALE} strokeWidth={5} strokeLinecap="round" />
                <Label x={600} y={y + 40} text="a little worse" size={26} color={DANGER_LIT} anchor="start" opacity={smooth(worse) * (1 - smooth(tune))} />
                <Label x={600} y={y + 40} text="back up" size={26} color={RIGHT_LIT} anchor="start" opacity={smooth(tune)} />
                {/* the token strip */}
                {Array.from({ length: 24 }, (_, i) => {
                  const x = 590 + i * 26;
                  const inOld = x < 590 + 330;
                  const op = inOld ? 1 : clamp01((590 + w - x) / 26);
                  if (op <= 0.001) return null;
                  return <rect key={i} x={x} y={330} width={22} height={60} rx={4} fill={inOld ? `url(#${ID}-tile)` : `url(#${ID}-green)`} opacity={op} stroke={TILE_LIT} strokeOpacity={0.4} />;
                })}
                <g opacity={oldTxt}>
                  <path d={`M590,410v10H918v-10`} fill="none" stroke={SOFT} strokeWidth={2.5} />
                  <Label x={754} y={452} text="the old 2048 tokens" size={28} color={SOFT} />
                </g>
                <Label x={590} y={198} text="standard benchmarks" size={24} color={DIM} anchor="start" weight={500} />
                <Label x={1070} y={452} text="longer data" size={28} color={RIGHT_LIT} opacity={smooth(tune)} />
                <Label x={1070} y={310} text="very short finetune" size={26} color={RIGHT_LIT} opacity={smooth(tune)} />
              </>
            );
          })()}
        </g>
      )}

      {/* closing tags */}
      {tags > 0.001 && (
        <g>
          <Label x={d.x - d.r - 30} y={d.y + 8} text="squeeze positions" size={30} color={Q_LIT} anchor="end" opacity={clamp01(tags)} />
          <Label x={d.x + d.r + 30} y={d.y + 8} text="retune the speeds" size={30} color={RIGHT_LIT} anchor="start" opacity={clamp01(tags - 1)} />
        </g>
      )}
      <Label x={640} y={64} text="trade precision for reach" size={34} color={SOFT} opacity={reach} />
      {/* keep the stage alive: a slow glint along the rim */}
      <circle cx={clockX(d.x, d.r, T * 0.21)} cy={clockY(d.y, d.r, T * 0.21)} r={Math.max(2, d.r * 0.025)} fill={HAND_PALE} opacity={0.5 * sw} />
    </g>
  );
}
export const vizScene = () => scene;
