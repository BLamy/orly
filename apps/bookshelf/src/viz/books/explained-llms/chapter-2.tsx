// Language Models, chapter 2: a tiny counting model guesses each next letter of a sentence; its odds bars rise under a
// walking gold marker, every guess is paid for in bits, and the bits pile up into a meter against a blind guess.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BigNum,
  CastDefs,
  Chip,
  DIM,
  Dust,
  GOLD_LIT,
  GREEN,
  GREY,
  MONO,
  Marker,
  PAPER,
  RED,
  Spotlight,
  Txt,
  WHITE,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-llms-2';

// ---------------------------------------------------------------------------
// The real counting model: letter pairs counted in a small made-up text, one added to every count.
// 28 symbols, so a blind guess costs log2 28 = 4.81 bits a character; on the test sentence the model pays 2.28.
// ---------------------------------------------------------------------------
const CORPUS = (
  'the quick brown fox jumps over the lazy dog. ' +
  'the dog sleeps while the fox runs. ' +
  'a quick fox is a clever fox. ' +
  'the lazy dog and the quick fox are friends. ' +
  'over the river and through the woods the fox runs quickly. ' +
  'the quick quick fox jumps. the dog runs. the fox runs. '
).repeat(3);
const VOCAB: string[] = Array.from(new Set(CORPUS.split(''))).sort(); // " .abc…z"
const V = VOCAB.length; // 28
const idx = new Map(VOCAB.map((ch, i) => [ch, i]));
const PROBS: number[][] = (() => {
  const counts = Array.from({ length: V }, () => new Array<number>(V).fill(1));
  for (let i = 0; i < CORPUS.length - 1; i++) counts[idx.get(CORPUS[i]) ?? 0][idx.get(CORPUS[i + 1]) ?? 0]++;
  return counts.map((row) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return row.map((x) => x / sum);
  });
})();
const TEST = 'the quick brown fox runs. ';
const NT = TEST.length; // 26 characters, 25 guesses
const STEPS = Array.from({ length: NT - 1 }, (_, i) => {
  const p = PROBS[idx.get(TEST[i]) ?? 0][idx.get(TEST[i + 1]) ?? 0];
  return { ctx: idx.get(TEST[i]) ?? 0, next: idx.get(TEST[i + 1]) ?? 0, p, bits: -Math.log2(p) };
});
const CUM = STEPS.reduce<number[]>((acc, s) => [...acc, acc[acc.length - 1] + s.bits], [0]); // CUM[k] = bits of the first k guesses
const TOTAL = CUM[CUM.length - 1]; // 56.9
const BLIND_TOTAL = 120; // 25 × 4.8

const show = (ch: string): string => (ch === ' ' ? '_' : ch);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const TAPE_Y = 140;
const CW = 40;
const PITCH = 45;
const TX0 = 640 - (NT * PITCH - 5) / 2; // left edge of the tape
const tapeX = (i: number, k = 1): number => TX0 + (CW / 2 + i * PITCH) * k;
const CHH = 62;

const BASE = 480; // the bars' floor
const BX0 = 74;
const BPITCH = 29.4;
const BW = 21;
const PX = 470; // pixels for p = 1
const barX = (j: number): number => BX0 + j * BPITCH; // left edge of bar j

// the meter: two columns from one floor, 120 bits = 240 px
const MET = { xg: 572, xr: 694, w: 82, base: BASE, per: 1.8 };
const metY = (bits: number): number => MET.base - bits * MET.per;

// where chapter 1 left its 13 tokens (its last camera), so this one can start from them
const OLD_ROWS = [
  ['the_', 'c', 'at_sat_on_the_', 'm', 'at_', 'a', 'n', 'd'],
  ['_the_', 'b', 'at_sat_on_the_', 'c', 'at'],
];
const OLD = (() => {
  const out: { x0: number; x1: number; cy: number; s: string }[] = [];
  const k = 1.22;
  const sx = (wx: number) => 640 + (wx - 680) * k;
  const sy = (wy: number) => 360 + (wy - 262) * k;
  OLD_ROWS.forEach((row, r) => {
    const widths = row.map((s) => s.length * 20 + 20);
    const total = widths.reduce((a, b) => a + b, 0) + 5 * (row.length - 1);
    let x = 640 - total / 2;
    row.forEach((s, i) => {
      out.push({ x0: sx(x), x1: sx(x + widths[i]), cy: sy(r === 0 ? 186 : 292), s });
      x += widths[i] + 5;
    });
  });
  const last = out[out.length - 1];
  out.push({ x0: last.x1 + 13 * k, x1: last.x1 + (13 + 64) * k, cy: last.cy, s: '?' });
  return out;
})();

// more text after the sentence, for the tape that keeps going
const MORE = 'the lazy dog sleeps while the quick fox runs over the river';

// the four kinds of regularity, a sketch
const LADDER = ['spelling', 'grammar', 'facts', 'reasoning'];

// ---------------------------------------------------------------------------
// The timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const c = (name: string, v = 0) => tl.channel<number>(name, v);

  const life = c('life');
  const lift = c('lift');
  const valU = c('valU');
  const morph = c('morph');
  const tagCharU = c('tagCharU');
  const nextU = c('nextU');
  const eqWordsU = c('eqWordsU');
  const barsU = c('barsU');
  const cur = c('cur'); // which letter the marker sits on (fractional while it moves)
  const reveal = c('reveal');
  const seesU = c('seesU');
  const madeU = c('madeU');
  const eLabelU = c('eLabelU');
  const formulaU = c('formulaU');
  const glossU = c('glossU');
  const coinU = c('coinU');
  const bigU = c('bigU');
  const bigMode = c('bigMode');
  const bigGold = c('bigGold');
  const thinU = c('thinU');
  const bLabelU = c('bLabelU');
  const shrink = c('shrink');
  const meterU = c('meterU');
  const walk = c('walk', -1);
  const blindU = c('blindU');
  const logU = c('logU');
  const blindNumU = c('blindNumU');
  const nearU = c('nearU');
  const pulseB = c('pulseB');
  const ladder = c('ladder');
  const climb = c('climb');
  const ladderOut = c('ladderOut');
  const ruleU = c('ruleU');
  const grow = c('grow');
  const optU = c('optU');
  const argU = c('argU');
  const arrowU = c('arrowU');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · the objective
  tl.tween(morph, 1, { at: voice.on(0, 'given'), dur: 1.5, ease: ease.move });
  tl.tween(tagCharU, 1, { at: voice.on(0, 'given') + 1.2, dur: 0.5, ease: ease.enter });
  tl.tween(nextU, 1, { at: voice.on(0, 'predict'), dur: 0.6, ease: ease.pop });

  // 1 · predict = compress
  tl.tween(eqWordsU, 1, { at: voice.on(1, 'predicting'), dur: 1.3, ease: ease.move });

  // 2 · the counting model after h
  const t2 = voice.at(2);
  tl.tween(eqWordsU, 2, { at: t2 + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lift, 1, { at: t2 + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(tagCharU, 0, { at: t2 + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(madeU, 1, { at: voice.on(2, 'counts'), dur: 0.5, ease: ease.enter });
  tl.tween(barsU, 1, { at: voice.on(2, 'counts'), dur: 1.0, ease: ease.move });
  tl.tween(seesU, 1, { at: voice.on(2, 'follows'), dur: 0.5, ease: ease.enter });
  tl.tween(cur, 1, { at: voice.on(2, 'after'), dur: 0.7, ease: ease.move });
  tl.tween(eLabelU, 1, { at: voice.on(2, 'e,'), dur: 0.5, ease: ease.enter });
  tl.tween(reveal, 1, { at: voice.on(2, 'here'), dur: 0.5, ease: ease.enter });

  // 3 · bits
  tl.tween(formulaU, 1, { at: voice.on(3, 'bits'), dur: 0.5, ease: ease.enter });
  tl.tween(glossU, 1, { at: voice.on(3, 'minus'), dur: 0.5, ease: ease.enter });
  tl.tween(coinU, 1, { at: voice.on(3, 'about even'), dur: 0.6, ease: ease.enter });
  tl.set(bigMode, 1, 0);
  tl.tween(bigU, 1, { at: voice.on(3, 'about one'), dur: 0.5, ease: ease.enter });

  // 4 · a hard spot
  const t4 = voice.at(4);
  tl.tween(seesU, 0, { at: voice.on(3, 'bits') - 0.3, dur: 0.4, ease: ease.move });
  for (const ch of [eLabelU, coinU, bigU]) tl.tween(ch, 0, { at: voice.on(4, 'after') - 0.45, dur: 0.4, ease: ease.move });
  tl.tween(reveal, 0, { at: voice.on(4, 'after') - 0.05, dur: 0.2, ease: ease.move });
  tl.tween(cur, 9, { at: voice.on(4, 'after'), dur: 0.9, ease: ease.move });
  tl.tween(reveal, 1, { at: voice.on(4, 'brown'), dur: 0.5, ease: ease.enter });
  tl.tween(bLabelU, 1, { at: voice.on(4, 'brown'), dur: 0.5, ease: ease.enter });
  tl.tween(thinU, 1, { at: voice.on(4, 'spreads'), dur: 0.5, ease: ease.enter });
  tl.set(bigMode, 2, voice.on(4, 'low') - 0.05);
  tl.tween(bigU, 1, { at: voice.on(4, 'low'), dur: 0.5, ease: ease.enter });
  tl.tween(bigGold, 1, { at: voice.on(4, 'over five'), dur: 0.6, ease: ease.pop });

  // 5 · add it all up, against a blind guess
  const t5 = voice.at(5);
  for (const ch of [bLabelU, thinU, bigU, formulaU, glossU]) tl.tween(ch, 0, { at: t5, dur: 0.5, ease: ease.move });
  tl.tween(bigGold, 0, { at: t5 + 0.5, dur: 0.1 });
  tl.tween(shrink, 1, { at: t5 + 0.1, dur: 1.1, ease: ease.move });
  tl.tween(cur, 0, { at: t5 + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(meterU, 1, { at: voice.on(5, 'add'), dur: 0.4, ease: ease.enter });
  tl.set(walk, 0, voice.on(5, 'add') - 0.01);
  tl.tween(walk, NT - 1, { at: voice.on(5, 'add'), dur: 4.2, ease: ease.linear });
  tl.tween(blindU, 1, { at: voice.on(5, 'guesses'), dur: 1.0, ease: ease.move });
  tl.tween(logU, 1, { at: voice.on(5, 'twenty'), dur: 0.5, ease: ease.enter });
  tl.set(bigMode, 3, voice.on(5, 'almost') - 0.05);
  tl.tween(bigU, 1, { at: voice.on(5, 'almost'), dur: 0.5, ease: ease.enter });

  // 6 · 2.3 against almost 5
  tl.tween(nearU, 1, { at: voice.on(6, 'close'), dur: 0.5, ease: ease.enter });
  tl.set(valU, 1, 0);
  tl.tween(bigU, 0, { at: voice.on(6, 'counting') - 0.35, dur: 0.3, ease: ease.move });
  tl.tween(logU, 0, { at: voice.on(6, 'counting') - 0.35, dur: 0.3, ease: ease.move });
  tl.set(valU, 0, voice.on(6, 'counting') - 0.05);
  tl.set(bigMode, 4, voice.on(6, 'counting') - 0.05);
  tl.tween(bigU, 1, { at: voice.on(6, 'counting'), dur: 0.4, ease: ease.enter });
  tl.tween(valU, 1, { at: voice.on(6, 'two point'), dur: 0.4, ease: ease.enter });
  tl.tween(blindNumU, 1, { at: voice.on(6, 'two point') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(pulseB, 1, { at: voice.on(6, 'blind'), dur: 0.35, ease: ease.enter });
  tl.tween(pulseB, 0, { at: voice.on(6, 'blind') + 0.5, dur: 0.7, ease: ease.move });

  // 7 · scale the intuition
  const t7 = voice.at(7);
  tl.tween(barsU, 0, { at: t7, dur: 0.6, ease: ease.move });
  tl.tween(nearU, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(ladder, 1, { at: voice.on(7, 'learn'), dur: 0.6, ease: ease.enter });
  tl.tween(ladder, 2, { at: voice.on(7, 'grammar'), dur: 0.6, ease: ease.enter });
  tl.tween(ladder, 3, { at: voice.on(7, 'facts'), dur: 0.6, ease: ease.enter });
  tl.tween(ladder, 4, { at: voice.on(7, 'reasoning'), dur: 0.6, ease: ease.enter });
  tl.tween(climb, 1, { at: voice.on(7, 'regularity'), dur: 2.6, ease: ease.move });
  tl.tween(ruleU, 1, { at: voice.on(7, 'model the world'), dur: 0.7, ease: ease.enter });

  // 8 · not a toy task
  const t8 = voice.at(8);
  tl.tween(ladderOut, 1, { at: t8 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ruleU, 0, { at: t8 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(grow, 1, { at: voice.on(8, 'toy'), dur: 1.8, ease: ease.move });
  tl.tween(optU, 1, { at: voice.on(8, 'compression'), dur: 0.7, ease: ease.enter });
  tl.tween(argU, 1, { at: voice.on(8, 'understanding'), dur: 0.6, ease: ease.enter });

  // 9 · next: spend more
  tl.tween(optU, 0, { at: voice.at(9) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(argU, 0, { at: voice.at(9) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(arrowU, 1, { at: voice.on(9, 'how much'), dur: 1.2, ease: ease.move });

  return {
    tl,
    life,
    lift,
    valU,
    morph,
    tagCharU,
    nextU,
    eqWordsU,
    barsU,
    cur,
    reveal,
    seesU,
    madeU,
    eLabelU,
    formulaU,
    glossU,
    coinU,
    bigU,
    bigMode,
    bigGold,
    thinU,
    bLabelU,
    shrink,
    meterU,
    walk,
    blindU,
    logU,
    blindNumU,
    nearU,
    pulseB,
    ladder,
    climb,
    ladderOut,
    ruleU,
    grow,
    optU,
    argU,
    arrowU,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (ch: ChannelRef<number>): number => s.get(ch);
  const life = g(scene.life);
  const morph = g(scene.morph);
  const walk = g(scene.walk);
  const walking = walk >= 0;
  const curRaw = walking ? Math.min(walk, NT - 2) : g(scene.cur);
  const k0 = Math.min(NT - 2, Math.floor(curRaw + 1e-6));
  const kf = curRaw - k0;
  const kNear = Math.min(NT - 2, Math.round(curRaw));
  const grow = g(scene.grow);
  const tk = lerp(1, 0.62, smooth(grow)); // the tape shrinks to make room for more text
  const reveal = walking ? 1 : g(scene.reveal);
  const nextU = g(scene.nextU);

  // the odds for the letter under the marker, sliding from one letter's odds to the next
  const kB = Math.min(NT - 2, k0 + 1);
  const mix = smooth(clamp(kf * 1.6 - 0.3));
  const dist = PROBS[STEPS[k0].ctx].map((p, j) => lerp(p, PROBS[STEPS[kB].ctx][j], mix));
  const trueJ = STEPS[kNear].next;
  const barsU = g(scene.barsU);
  const shrink = smooth(g(scene.shrink));
  const bk = lerp(1, 0.5, shrink);

  // the meter
  const meterU = g(scene.meterU);
  const wDone = walking ? walk : 0;
  const wk = Math.min(NT - 1, Math.floor(wDone));
  const bitsSoFar = wk >= NT - 1 ? TOTAL : CUM[wk] + (wDone - wk) * STEPS[Math.min(NT - 2, wk)].bits;
  const blindU = g(scene.blindU);

  const markX = lerp(tapeX(k0, tk), tapeX(k0 + 1, tk), kf);
  const tapeY = lerp(300, TAPE_Y, smooth(g(scene.lift)));
  const bob = (i: number) => Math.sin(life * 1.1 + i * 0.5) * 2;

  // big readout
  const bigMode = Math.round(g(scene.bigMode));
  const bigU = g(scene.bigU);
  const bigGold = g(scene.bigGold);
  let eq = '';
  let val = '';
  let unit = '';
  let head = '';
  let headColor = WHITE;
  if (bigMode === 1) [eq, val, unit] = ['−log₂ 0.507 =', '0.98', 'bits'];
  else if (bigMode === 2) [eq, val, unit] = ['−log₂ 0.02 =', '5.6', 'bits'];
  else if (bigMode === 3) [eq, val, unit, head, headColor] = ['', '4.8', 'bits / char', 'blind guess', RED];
  else if (bigMode === 4) [eq, val, unit, head, headColor] = ['', '2.3', 'bits / char', 'counting model', GREEN];

  const ladder = g(scene.ladder);
  const ladderOut = g(scene.ladderOut);
  const climb = g(scene.climb);

  // L1: the two words that come together
  const eqW = g(scene.eqWordsU);
  const eqIn = smooth(clamp(eqW));
  const eqOut = clamp(eqW - 1);

  const coinU = g(scene.coinU);
  const eLabelU = g(scene.eLabelU);
  const bLabelU = g(scene.bLabelU);
  const eJ = idx.get('e') ?? 0;
  const bJ = idx.get('b') ?? 0;
  const barTop = (j: number) => BASE - dist[j] * PX * bk * barsU;
  const barMid = (j: number) => BX0 + (barX(j) - BX0) * bk + (BW * bk) / 2;

  const arrowU = g(scene.arrowU);

  return (
    <g>
      <CastDefs id={ID} />
      <Spotlight id={ID} cx={640} cy={300} rx={700} ry={360} />
      <Dust t={life} />

      {/* ——— tags along the top ——— */}
      <Txt x={TX0} y={tapeY - 56} size={26} anchor="start" color={PAPER} opacity={g(scene.tagCharU)}>
        here each token is one character
      </Txt>
      <Txt x={TX0} y={84} size={26} anchor="start" color={GOLD_LIT} opacity={g(scene.seesU)}>
        it only sees the letter before
      </Txt>
      <Txt x={TX0} y={84} size={24} anchor="start" color={DIM} opacity={g(scene.nearU)}>
        near its training text: an easy test
      </Txt>
      <Txt x={1222} y={84} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.madeU)}>
        a made-up mini text: fox and dog sentences
      </Txt>

      {/* ——— chapter 1's tokens, breaking up into letters ——— */}
      {morph < 0.999 &&
        OLD.map((o, j) => (
          <g key={j} opacity={1 - clamp(morph * 2.2)}>
            <Chip id={ID} x0={o.x0} x1={o.x1} cy={o.cy} h={85} fused={o.s.length > 1 && o.s !== '?'} dashed={o.s === '?'} rim={o.s === '?' ? undefined : GOLD_LIT} rimW={2.4} />
          </g>
        ))}
      {morph < 0.5 && (
        <text fontFamily={MONO} fontSize={39} fontWeight={600} textAnchor="middle" fill={PAPER} opacity={1 - clamp(morph * 2.2)}>
          {OLD.map((o, j) => (
            <tspan key={j} x={(o.x0 + o.x1) / 2} y={o.cy + 13} fill={o.s === '?' ? GOLD_LIT : PAPER}>
              {o.s}
            </tspan>
          ))}
        </text>
      )}

      {/* ——— the tape ——— */}
      {(() => {
        const items: { x: number; y: number; w: number; h: number; op: number; i: number }[] = [];
        for (let i = 0; i < NT; i++) {
          const u = stag(morph, i, NT, 6);
          const src = OLD[Math.min(OLD.length - 1, Math.floor((i * OLD.length) / NT))];
          const sx = lerp(src.x0, src.x1, ((i * OLD.length) / NT) % 1);
          const x = lerp(sx, tapeX(i, tk), smooth(u));
          const y = lerp(src.cy, tapeY + bob(i), smooth(u)) - Math.sin(u * Math.PI) * 30;
          items.push({ x, y, w: CW * tk, h: lerp(85, CHH * tk, u), op: clamp(u * 3), i });
        }
        const moreN = MORE.length;
        return (
          <g>
            {items.map((it) =>
              it.op > 0.01 ? <Chip key={it.i} id={ID} x0={it.x - it.w / 2} x1={it.x + it.w / 2} cy={it.y} h={it.h} rx={10 * tk} opacity={it.op} rim={it.i === k0 + 1 && nextU > 0 ? mixHex('#5d6475', GOLD_LIT, nextU) : undefined} /> : null,
            )}
            {/* the text that keeps going */}
            {grow > 0.01 &&
              Array.from({ length: moreN }, (_, m) => {
                const x = tapeX(NT + m, tk);
                if (x > 1228) return null;
                return <Chip key={`m${m}`} id={ID} x0={x - (CW * tk) / 2} x1={x + (CW * tk) / 2} cy={tapeY + bob(NT + m)} h={CHH * tk} rx={6} opacity={stag(grow, m, 30, 6) * 0.8 * clamp((1236 - x) / 140)} />;
              })}
            {morph > 0.01 && <text fontFamily={MONO} fontSize={32 * tk} fontWeight={600} textAnchor="middle">
              {items.map((it) => {
                const seen = it.i <= k0 + (walking ? 1 : 0) || (it.i === k0 + 1 && reveal > 0);
                const isNext = it.i === k0 + 1;
                const op = it.op * (it.i <= k0 ? 1 : isNext ? lerp(0.32, 1, reveal) : 0.32);
                const fill = isNext && reveal > 0 && !walking ? mixHex('#f2efe6', GOLD_LIT, reveal) : seen ? PAPER : DIM;
                return (
                  <tspan key={it.i} x={it.x} y={it.y + 11 * tk} fill={fill} fillOpacity={op}>
                    {show(TEST[it.i])}
                  </tspan>
                );
              })}
              {grow > 0.01 &&
                MORE.split('').map((ch, m) => {
                  const x = tapeX(NT + m, tk);
                  if (x > 1228) return null;
                  return (
                    <tspan key={`m${m}`} x={x} y={tapeY + bob(NT + m) + 11 * tk} fill={DIM} fillOpacity={stag(grow, m, 30, 6) * 0.6 * clamp((1236 - x) / 140)}>
                      {show(ch)}
                    </tspan>
                  );
                })}
            </text>}
            {/* the gold marker on the letter the model is looking at */}
            {morph > 0.6 && <Marker x0={markX - (CW * tk) / 2} x1={markX + (CW * tk) / 2} cy={tapeY + bob(k0)} h={CHH * tk} pad={5} opacity={clamp(morph * 3 - 2)} />}
            {/* the next letter, still a question */}
            {nextU > 0.01 && (
              <g>
                <rect
                  x={tapeX(k0 + 1, tk) - (CW * tk) / 2 - 4 + (kf > 0 ? (tapeX(k0 + 2, tk) - tapeX(k0 + 1, tk)) * kf : 0)}
                  y={tapeY - (CHH * tk) / 2 - 4}
                  width={CW * tk + 8}
                  height={CHH * tk + 8}
                  rx={12}
                  fill="none"
                  stroke={GOLD_LIT}
                  strokeWidth={2.5}
                  strokeDasharray="7 5"
                  opacity={nextU * (walking && walk >= NT - 1.01 ? 0 : 1)}
                />
                <Txt x={lerp(tapeX(k0 + 1, tk), tapeX(k0 + 2, tk), kf)} y={tapeY + (CHH * tk) / 2 + 40} size={34} weight={800} color={GOLD_LIT} opacity={nextU * (1 - reveal) * (1 - grow)}>
                  ?
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* ——— L1: predict well = compress well ——— */}
      {eqW > 0.01 && eqOut < 0.99 && (
        <g opacity={1 - eqOut}>
          <Txt x={lerp(180, 470, eqIn)} y={450} size={54} anchor="end" color={GOLD_LIT} weight={700} opacity={clamp(eqIn * 2)}>
            predict well
          </Txt>
          <Txt x={640} y={448} size={58} color={PAPER} weight={700} opacity={clamp(eqIn * 2 - 1)}>
            =
          </Txt>
          <Txt x={lerp(1100, 810, eqIn)} y={450} size={54} anchor="start" color={GOLD_LIT} weight={700} opacity={clamp(eqIn * 2)}>
            compress well
          </Txt>
        </g>
      )}

      {/* ——— the odds bars ——— */}
      {barsU > 0.01 && (
        <g opacity={clamp(barsU * 1.5)}>
          {VOCAB.map((ch, j) => {
            const h = Math.max(1.5, dist[j] * PX * bk * barsU);
            const x = BX0 + (barX(j) - BX0) * bk;
            const isTrue = j === trueJ && barsU > 0.5;
            return (
              <g key={j}>
                <rect x={x} y={BASE - h} width={BW * bk} height={h} rx={3} fill={`url(#${ID}-${isTrue ? 'gold' : 'blue'})`} />
                {isTrue && <rect x={x - 3} y={BASE - h - 3} width={BW * bk + 6} height={h + 3} rx={4} fill="none" stroke={GOLD_LIT} strokeOpacity={0.35} strokeWidth={3} />}
              </g>
            );
          })}
          <line x1={BX0 - 8} x2={BX0 + (V * BPITCH) * bk} y1={BASE} y2={BASE} stroke={GREY} strokeWidth={1.5} />
          <text fontFamily={MONO} fontSize={20} fontWeight={600} textAnchor="middle" opacity={1 - shrink}>
            {VOCAB.map((ch, j) => (
              <tspan key={j} x={barX(j) + BW / 2} y={BASE + 26} fill={j === trueJ ? GOLD_LIT : DIM}>
                {show(ch)}
              </tspan>
            ))}
          </text>
          <Txt x={BX0 + (V * BPITCH * bk) / 2} y={BASE + lerp(58, 30, shrink)} size={22} color={DIM} weight={500}>
            odds for the next letter
          </Txt>
          {/* the blind guess: every symbol the same */}
          {blindU > 0.01 && (
            <g opacity={blindU}>
              <line x1={BX0 - 4} x2={BX0 + V * BPITCH * bk * blindU} y1={BASE - (PX * bk) / V} y2={BASE - (PX * bk) / V} stroke={RED} strokeWidth={2.5} strokeDasharray="7 5" />
            </g>
          )}
        </g>
      )}
      {/* labels on the bars */}
      {eLabelU > 0.01 && (
        <g opacity={eLabelU * barsU}>
          <Txt x={barMid(eJ) + 22} y={barTop(eJ) + 14} size={40} anchor="start" color={GOLD_LIT} weight={700}>
            e: 51%
          </Txt>
          <Txt x={barMid(eJ) + 22} y={barTop(eJ) + 50} size={26} anchor="start" color={PAPER}>
            37 ÷ 73 = 0.507
          </Txt>
        </g>
      )}
      {bLabelU > 0.01 && (
        <g opacity={bLabelU}>
          <Txt x={barMid(bJ)} y={barTop(bJ) - 56} size={34} color={GOLD_LIT} weight={700}>
            b: 4 ÷ 189 ≈ 2%
          </Txt>
          <line x1={barMid(bJ)} x2={barMid(bJ)} y1={barTop(bJ) - 46} y2={barTop(bJ) - 8} stroke={GOLD_LIT} strokeWidth={2} />
        </g>
      )}
      <Txt x={470} y={262} size={28} color={PAPER} opacity={g(scene.thinU)}>
        a word could start with almost any letter
      </Txt>

      {/* the coin: even odds cost one bit */}
      {coinU > 0.01 && (
        <g opacity={coinU}>
          {(() => {
            const cx = 510;
            const cy = 336;
            const sx = Math.cos(life * 3.2);
            const face = sx >= 0;
            return (
              <g>
                <ellipse cx={cx} cy={cy + 46} rx={36} ry={6} fill="#000" opacity={0.35} />
                <ellipse cx={cx} cy={cy} rx={Math.max(4, 40 * Math.abs(sx))} ry={40} fill={face ? '#dfe3ea' : '#9aa3b2'} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
                <ellipse cx={cx} cy={cy} rx={Math.max(2, 30 * Math.abs(sx))} ry={30} fill="none" stroke="#6b7487" strokeWidth={2} />
                <Txt x={cx + 64} y={cy + 10} size={28} anchor="start" color={PAPER}>
                  a coin flip = 1 bit
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* ——— the meter ——— */}
      {meterU > 0.01 && (
        <g opacity={meterU}>
          <line x1={MET.xg - 20} x2={MET.xr + MET.w + 20} y1={MET.base} y2={MET.base} stroke={GREY} strokeWidth={1.5} />
          {/* counting model */}
          <rect x={MET.xg} y={metY(bitsSoFar)} width={MET.w} height={Math.max(0, bitsSoFar * MET.per)} rx={6} fill={`url(#${ID}-green)`} />
          <Txt x={MET.xg + MET.w / 2} y={metY(bitsSoFar) - 14} size={28} color={GREEN} weight={700}>
            {`${Math.round(bitsSoFar)} bits`}
          </Txt>
          <Txt x={MET.xg + MET.w / 2} y={metY(bitsSoFar) - 48} size={24} color={GREEN}>
            counting
          </Txt>
          {/* blind guess */}
          {blindU > 0.01 && (
            <g opacity={clamp(blindU * 2)}>
              <rect
                x={MET.xr}
                y={metY(BLIND_TOTAL * blindU)}
                width={MET.w}
                height={BLIND_TOTAL * blindU * MET.per}
                rx={6}
                fill="rgba(251,113,133,0.08)"
                stroke={RED}
                strokeWidth={2.5 + g(scene.pulseB) * 2}
                strokeDasharray="8 6"
              />
              <Txt x={MET.xr + MET.w / 2} y={metY(BLIND_TOTAL * blindU) - (bigMode >= 3 ? 48 : 14)} size={24} color={RED}>
                blind
              </Txt>
              <Txt x={MET.xr + MET.w / 2} y={metY(BLIND_TOTAL) - 14} size={28} color={RED} weight={700} opacity={bigMode >= 3 ? 1 : 0}>
                120 bits
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={1222} y={404} size={28} anchor="end" color={RED} opacity={g(scene.logU)}>
        log₂ 28 = 4.8
      </Txt>

      {/* ——— the big number ——— */}
      <Txt x={1222} y={226} size={34} anchor="end" color={PAPER} opacity={g(scene.formulaU)}>
        bits = −log₂ p
      </Txt>
      <Txt x={1222} y={264} size={24} anchor="end" color={DIM} opacity={g(scene.glossU)}>
        rarer guess = more bits
      </Txt>
      {bigU > 0.01 && (
        <g opacity={bigU}>
          {head && (
            <Txt x={1222} y={bigMode >= 3 ? 250 : 300} size={28} anchor="end" color={headColor}>
              {head}
            </Txt>
          )}
          {eq && (
            <Txt x={1222} y={bigMode === 4 ? 420 : 340} size={bigMode === 4 ? 24 : 32} anchor="end" color={DIM}>
              {eq}
            </Txt>
          )}
          <g transform={`translate(1222 ${bigMode >= 3 ? 348 : 440}) scale(${1 + 0.15 * bigGold}) translate(-1222 ${bigMode >= 3 ? -348 : -440})`}>
            <BigNum x={1222} y={bigMode >= 3 ? 348 : 440} value={val} unit={unit} size={bigMode >= 3 ? 96 : 100} opacity={bigMode === 4 ? g(scene.valU) : 1} color={bigGold > 0.01 ? mixHex('#ffffff', GOLD_LIT, clamp(bigGold)) : WHITE} />
          </g>
        </g>
      )}
      {g(scene.blindNumU) > 0.01 && (
        <Txt x={1222} y={404} size={28} anchor="end" color={RED} opacity={g(scene.blindNumU)}>
          blind guess: 4.8 bits / char
        </Txt>
      )}

      {/* ——— L7: the staircase of regularities, a sketch ——— */}
      {ladder > 0.01 && ladderOut < 0.99 && (
        <g opacity={1 - ladderOut}>
          {LADDER.map((word, i) => {
            const u = clamp(ladder - i);
            if (u <= 0) return null;
            const x0 = 70 + i * 120;
            const y = 440 - i * 52;
            const lit = bump(clamp(climb * 4.4 - i * 1.0));
            return (
              <g key={word} opacity={u} transform={`translate(0 ${(1 - u) * 20})`}>
                <rect x={x0} y={y} width={116} height={480 - y} rx={8} fill={`url(#${ID}-chip)`} stroke={mixHex('#5d6475', GOLD_LIT, Math.max(lit, i === 3 && climb > 0.9 ? 1 : 0))} strokeWidth={2} />
                <Txt x={x0 + 58} y={y + 34} size={23} color={mixHex('#f2efe6', GOLD_LIT, lit)}>
                  {word}
                </Txt>
              </g>
            );
          })}
          <Txt x={80} y={330} size={22} anchor="start" color={DIM} weight={500} opacity={clamp(ladder)}>
            a sketch, not data
          </Txt>
          <Txt x={300} y={232} size={34} color={GOLD_LIT} weight={700} opacity={g(scene.ruleU)}>
            more regularities exploited
          </Txt>
          <Txt x={300} y={276} size={34} color={GOLD_LIT} weight={700} opacity={g(scene.ruleU)}>
            = fewer bits
          </Txt>
        </g>
      )}

      {/* ——— L8: the bet ——— */}
      <Txt x={295} y={330} size={40} color={GOLD_LIT} weight={700} opacity={g(scene.optU)}>
        predict optimally
      </Txt>
      <Txt x={295} y={386} size={40} color={GOLD_LIT} weight={700} opacity={g(scene.optU)}>
        = compress optimally
      </Txt>
      <Txt x={295} y={440} size={26} color={PAPER} opacity={g(scene.argU)}>
        takes understanding?
      </Txt>
      <Txt x={295} y={474} size={26} color={DIM} opacity={g(scene.argU)}>
        an argument, not a proof
      </Txt>

      {/* ——— L9: next ——— */}
      {arrowU > 0.01 && (
        <g opacity={clamp(arrowU * 2)}>
          <path d={`M90 360 H${lerp(90, 500, smooth(arrowU))}`} stroke={GOLD_LIT} strokeWidth={5} strokeDasharray="14 10" strokeLinecap="round" />
          <path d={`M${lerp(90, 500, smooth(arrowU)) - 18} 344 L${lerp(90, 500, smooth(arrowU)) + 4} 360 L${lerp(90, 500, smooth(arrowU)) - 18} 376`} fill="none" stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={90} y={318} size={34} anchor="start" color={GOLD_LIT} weight={700}>
            next: spend more
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
