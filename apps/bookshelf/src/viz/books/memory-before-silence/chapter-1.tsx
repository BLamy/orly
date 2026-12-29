// Memory Before Silence, chapter 1: the question's sound wave runs across the stage, launches and cancels searches as
// its words arrive, then squeezes left and becomes the silence ruler, where the bet, the 100 ms window, a barge-in and
// the clean 134 ms search all play out on one bar.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  CastDefs,
  Coin,
  Cross,
  Ear,
  ExampleTag,
  GREEN,
  GREEN_LIT,
  MemCell,
  QUESTION,
  RED,
  SearchBar,
  Stopwatch,
  TEXT,
  TurnToken,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  waveHeights,
} from './cast';
import type { CellTone, WaveWord } from './cast';

const voice = voiceTrack(recording);
const UID = 'memory-before-silence-1';
const D = voice.duration;

// ── the spoken question (a made-up example) ────────────────────────────────
const BASE_Y = 270;
const AMP = 105;
const WAVE_X0 = 90;
const WAVE_X1 = 1000;
const WORDS: WaveWord[] = [
  { word: 'What', x0: 100, x1: 210 },
  { word: 'did', x0: 240, x1: 330 },
  { word: 'I', x0: 380, x1: 410 },
  { word: 'say', x0: 430, x1: 520 },
  { word: 'about', x0: 600, x1: 730 },
  { word: 'the', x0: 755, x1: 820 },
  { word: 'café?', x0: 845, x1: 990 },
];
// when each word lands in the partial transcript
const ARRIVE = [2.3, 7.31, 14.12, 14.45, 19.0, 19.65, 20.5];
const CHARS = WORDS.map((_, i) => WORDS.slice(0, i + 1).map((w) => w.word).join(' ').length); // 4, 8, 10, 14, 20, 24, 30
const N_BARS = 140;
const BAR_X = Array.from({ length: N_BARS }, (_, i) => WAVE_X0 + 4 + (i * (WAVE_X1 - WAVE_X0 - 8)) / (N_BARS - 1));
const BAR_H = waveHeights(WORDS, BAR_X, 3);

// the playhead: where the person has got to in the sentence (slowed down so it can be followed)
const PH_KEYS: [number, number][] = [
  [0, 90], [0.3, 100], [2.1, 210], [2.8, 240], [5.2, 330], [9.0, 380], [10.0, 410], [10.6, 430], [13.6, 520],
  [16.6, 600], [18.6, 730], [18.8, 755], [19.5, 820], [19.6, 845], [20.4, 990], [20.6, 1000],
];
function phAt(t: number): number {
  if (t <= PH_KEYS[0][0]) return PH_KEYS[0][1];
  for (let i = 1; i < PH_KEYS.length; i++) {
    const [t1, x1] = PH_KEYS[i];
    const [t0, x0] = PH_KEYS[i - 1];
    if (t <= t1) return lerp(x0, x1, (t - t0) / (t1 - t0));
  }
  return PH_KEYS[PH_KEYS.length - 1][1];
}

// squeezing the wave to the left once the voice stops
const SQ_X0 = 70;
const SQ_X1 = 330;
const squeeze = (x: number) => SQ_X0 + ((x - WAVE_X0) * (SQ_X1 - SQ_X0)) / (WAVE_X1 - WAVE_X0);

// the silence ruler
const R_X0 = 360;
const R_X1 = 1120;
const R_H = 44;
const xms = (ms: number, max: number) => R_X0 + (ms / max) * (R_X1 - R_X0);
const LANE_Y = 410;
const BIG_X = 200;

// sentence layout once squeezed: two short lines over the small wave
const charW = (s: string, size: number) => s.length * size * 0.56;
const SENT_SIZE = 28;
const SENT: { x: number; y: number }[] = (() => {
  const lines = [[0, 1, 2, 3], [4, 5, 6]];
  const out: { x: number; y: number }[] = [];
  lines.forEach((ids, li) => {
    const widths = ids.map((i) => charW(WORDS[i].word, SENT_SIZE));
    const gap = SENT_SIZE * 0.3;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (ids.length - 1);
    let x = 200 - total / 2;
    ids.forEach((i, k) => {
      out[i] = { x: x + widths[k] / 2, y: 112 + li * 38 };
      x += widths[k] + gap;
    });
  });
  return out;
})();

// the burst of voice when the speaker cuts back in
const BURST_X = Array.from({ length: 52 }, (_, i) => R_X0 + 8 + i * 8);
const BURST_H = waveHeights([{ word: 'more', x0: R_X0, x1: R_X0 + 52 * 8 + 10 }], BURST_X, 11);

// key moments
const T = {
  wait: voice.on(0, 'cannot'),
  s1: voice.on(1, 'launches'),
  local: voice.on(1, 'local'),
  classify: voice.on(1, 'classification'),
  long: voice.on(1, 'long'),
  cancel: voice.on(2, 'canceled'),
  fresh: voice.on(2, 'fresher'),
  speechEnd: 20.6,
  silence: voice.on(3, 'silence'),
  wagers: voice.on(3, 'wagers'),
  done: voice.on(3, 'turn'),
  window: voice.on(4, 'one hundred'),
  vad: voice.on(4, 'voice'),
  confirms: voice.on(4, 'confirms'),
  resumes: voice.on(5, 'resumes'),
  barge: voice.on(5, 'barge-in'),
  wager: voice.on(5, 'wager'),
  wasted: voice.on(5, 'Only'),
  clean: voice.on(6, 'clean'),
  survives: voice.on(6, 'survives'),
  retrieval: voice.on(6, 'Retrieval'),
  n134: voice.on(6, '134'),
  after: voice.on(6, 'after'),
  turn: voice.on(7, 'confirmed'),
  takes: voice.on(7, 'takes'),
  running: voice.on(7, 'still'),
  waits: voice.on(7, 'waits'),
  pause: voice.on(7, 'pause'),
};
const SIL_200 = T.silence + 0.05; // the ruler reaches 200 ms on "silence"
const S4_END = T.retrieval + 3.5; // the clean search: 200 → 334 ms

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = <V,>(k: string, v: V) => tl.channel<V>(k, v);
  const life = ch('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // speech
  const baseIn = ch('baseIn', 0);
  tl.tween(baseIn, 1, { at: 0, dur: 0.45, ease: ease.enter });
  const ph = ch('ph', PH_KEYS[0][1]);
  for (let i = 1; i < PH_KEYS.length; i++) {
    const [t1, x1] = PH_KEYS[i];
    const [t0] = PH_KEYS[i - 1];
    tl.tween(ph, x1, { at: t0, dur: t1 - t0, ease: ease.linear });
  }
  const nw = ch('nw', 0);
  ARRIVE.forEach((at, i) => tl.tween(nw, i + 1, { at, dur: 0.35, ease: ease.enter }));
  const mem = ch('mem', 0);
  tl.tween(mem, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  const watch = ch('watch', 0);
  tl.tween(watch, 1, { at: T.wait - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(watch, 0, { at: 5.45, dur: 0.4, ease: ease.move });
  const count = ch('count', 0);
  tl.tween(count, 1, { at: 5.95, dur: 0.4, ease: ease.enter });
  tl.tween(count, 0, { at: T.speechEnd, dur: 0.4, ease: ease.move });
  const enough = ch('enough', 0);
  tl.tween(enough, 1, { at: T.long, dur: 0.4, ease: ease.enter });

  // search 1 (cancelled), search 2 (fresh)
  const s1 = ch('s1', 0);
  tl.tween(s1, 1, { at: T.s1, dur: 0.35, ease: ease.enter });
  const s1Red = ch('s1Red', 0);
  tl.tween(s1Red, 1, { at: T.cancel, dur: 0.3, ease: ease.enter });
  const s1Drop = ch('s1Drop', 0);
  tl.tween(s1Drop, 1, { at: T.cancel + 0.35, dur: 0.8, ease: ease.move });
  const s1Tag = ch('s1Tag', 0);
  tl.tween(s1Tag, 1, { at: T.local - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(s1Tag, 0, { at: 15.6, dur: 0.4, ease: ease.move });
  const s1Tag2 = ch('s1Tag2', 0);
  tl.tween(s1Tag2, 1, { at: T.classify - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(s1Tag2, 0, { at: 15.6, dur: 0.4, ease: ease.move });
  const dropTag = ch('dropTag', 0);
  tl.tween(dropTag, 1, { at: T.cancel, dur: 0.4, ease: ease.enter });
  tl.tween(dropTag, 0, { at: 20.4, dur: 0.4, ease: ease.move });
  const s2 = ch('s2', 0);
  tl.tween(s2, 1, { at: T.fresh - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(s2, 0, { at: T.speechEnd + 0.1, dur: 0.6, ease: ease.move });
  const s2Tag = ch('s2Tag', 0);
  tl.tween(s2Tag, 1, { at: T.fresh, dur: 0.4, ease: ease.enter });
  tl.tween(s2Tag, 0, { at: 20.5, dur: 0.4, ease: ease.move });

  // the voice stops: squeeze, ruler
  const sq = ch('sq', 0);
  tl.tween(sq, 1, { at: T.speechEnd, dur: 1.0, ease: ease.move });
  const sentOut = ch('sentOut', 0);
  tl.tween(sentOut, 1, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  const ruler = ch('ruler', 0);
  tl.tween(ruler, 1, { at: T.speechEnd + 0.3, dur: 0.8, ease: ease.move });
  const maxms = ch('maxms', 360);
  const sil = ch('sil', 0);
  tl.tween(sil, 200, { at: T.speechEnd + 1.0, dur: SIL_200 - (T.speechEnd + 1.0), ease: ease.linear });
  tl.tween(sil, 0, { at: T.resumes + 0.05, dur: 0.75, ease: ease.move });
  tl.tween(sil, 200, { at: T.clean + 0.05, dur: T.survives - T.clean - 0.05, ease: ease.linear });
  tl.tween(sil, 334, { at: T.retrieval, dur: S4_END - T.retrieval, ease: ease.linear });
  const readout = ch('readout', 1);
  tl.tween(readout, 0, { at: S4_END + 0.6, dur: 0.4, ease: ease.move });
  const tick200 = ch('tick200', 0);
  tl.tween(tick200, 1, { at: SIL_200 - 0.3, dur: 0.4, ease: ease.enter });
  const tick300 = ch('tick300', 0);
  tl.tween(tick300, 1, { at: T.window, dur: 0.5, ease: ease.enter });
  const silTag = ch('silTag', 0);
  tl.tween(silTag, 1, { at: T.speechEnd + 0.8, dur: 0.4, ease: ease.enter });
  tl.tween(silTag, 0, { at: T.clean - 0.2, dur: 0.4, ease: ease.move });
  // the one large number, on the left under the question: 100 ms → 134 ms → +34 ms
  const big = ch('big', 0);
  tl.tween(big, 1, { at: T.window - 0.05, dur: 0.5, ease: ease.enter });
  const bigA = ch('bigA', 1); // 100 ms window
  tl.tween(bigA, 0, { at: T.n134 - 0.1, dur: 0.35, ease: ease.move });
  const bigB = ch('bigB', 0); // 134 ms retrieval
  tl.tween(bigB, 1, { at: T.n134 - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(bigB, 0, { at: T.waits - 0.15, dur: 0.35, ease: ease.move });
  const bigC = ch('bigC', 0); // +34 ms pause
  tl.tween(bigC, 1, { at: T.waits - 0.05, dur: 0.45, ease: ease.enter });

  // the bet
  const coin = ch('coin', 0);
  tl.tween(coin, 1, { at: SIL_200, dur: 0.45, ease: ease.pop });
  const spin = ch('spin', 0);
  const landDown = T.wager;
  const spinRate = 0.55;
  const atLand = (landDown - SIL_200) * spinRate;
  tl.tween(spin, atLand, { at: SIL_200, dur: landDown - SIL_200, ease: ease.linear });
  tl.tween(spin, Math.ceil(atLand) + 0.5, { at: landDown, dur: 0.7, ease: ease.enter });
  tl.tween(spin, Math.ceil(atLand) + 3, { at: T.clean, dur: T.survives - T.clean + 0.3, ease: ease.move });
  const won = ch('won', 0);
  tl.set(won, 1, T.clean);
  const betTag = ch('betTag', 0);
  tl.tween(betTag, 1, { at: T.wagers - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(betTag, 0, { at: T.retrieval + 0.6, dur: 0.4, ease: ease.move });
  const doneTag = ch('doneTag', 0);
  tl.tween(doneTag, 1, { at: T.done - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(doneTag, 0, { at: T.window - 0.45, dur: 0.35, ease: ease.move });
  const s3 = ch('s3', 0);
  tl.tween(s3, 1, { at: T.wagers, dur: 0.45, ease: ease.pop });
  const s3Red = ch('s3Red', 0);
  tl.tween(s3Red, 1, { at: T.barge, dur: 0.3, ease: ease.enter });
  const s3Drop = ch('s3Drop', 0);
  tl.tween(s3Drop, 1, { at: T.barge + 0.45, dur: 0.8, ease: ease.move });

  // the window and the confirm
  const win = ch('win', 0);
  tl.tween(win, 1, { at: T.window, dur: 0.6, ease: ease.enter });
  tl.tween(win, 0, { at: T.survives, dur: 0.6, ease: ease.move });
  const ear = ch('ear', 0);
  tl.tween(ear, 1, { at: T.vad - 0.05, dur: 0.5, ease: ease.pop });
  const earCheck = ch('earCheck', 0);
  tl.tween(earCheck, 1, { at: T.confirms, dur: 0.4, ease: ease.pop });
  const vadTag = ch('vadTag', 0);
  tl.tween(vadTag, 1, { at: T.vad - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(vadTag, 0, { at: voice.at(5) - 0.1, dur: 0.4, ease: ease.move });

  // barge-in
  const burst = ch('burst', 0);
  tl.tween(burst, 1, { at: T.resumes - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(burst, 0, { at: T.clean - 0.3, dur: 0.6, ease: ease.move });
  const bargeTag = ch('bargeTag', 0);
  tl.tween(bargeTag, 1, { at: T.barge, dur: 0.4, ease: ease.enter });
  tl.tween(bargeTag, 0, { at: voice.end(5) + 0.4, dur: 0.4, ease: ease.move });
  const wasteTag = ch('wasteTag', 0);
  tl.tween(wasteTag, 1, { at: T.wasted, dur: 0.4, ease: ease.enter });
  tl.tween(wasteTag, 0, { at: T.survives, dur: 0.4, ease: ease.move });

  // the clean search
  const s4 = ch('s4', 0);
  tl.tween(s4, 1, { at: T.retrieval - 0.05, dur: 0.3, ease: ease.enter });
  const fetched = ch('fetched', 0);
  tl.tween(fetched, 1, { at: T.retrieval + 0.4, dur: S4_END - T.retrieval - 0.4, ease: ease.linear });
  const n134 = ch('n134', 0);
  tl.tween(n134, 1, { at: T.n134 - 0.05, dur: 0.4, ease: ease.enter });
  const sum = ch('sum', 0);
  tl.tween(sum, 1, { at: S4_END, dur: 0.5, ease: ease.enter });
  tl.tween(sum, 0, { at: T.takes, dur: 0.5, ease: ease.move });
  const in134 = ch('in134', 0);
  tl.tween(in134, 1, { at: T.waits - 0.1, dur: 0.4, ease: ease.enter });
  const over = ch('over', 0);
  tl.tween(over, 1, { at: T.after - 0.05, dur: 0.5, ease: ease.enter });
  const cross300 = ch('cross300', 0);
  tl.tween(cross300, 1, { at: T.retrieval + (100 / 134) * 3.5 - 0.2, dur: 0.6, ease: ease.linear });

  // the turn
  const token = ch('token', 0);
  tl.tween(token, 1, { at: T.turn - 0.05, dur: 0.55, ease: ease.enter });
  const reach = ch('reach', 0);
  tl.tween(reach, 1, { at: T.takes, dur: 0.9, ease: ease.draw });
  tl.tween(reach, 0, { at: T.pause + 0.9, dur: 0.4, ease: ease.move });
  const still = ch('still', 0);
  tl.tween(still, 1, { at: T.running - 0.1, dur: 1.2, ease: ease.linear });
  const waitTag = ch('waitTag', 0);
  tl.tween(waitTag, 1, { at: T.waits - 0.05, dur: 0.4, ease: ease.move });
  const clock = ch('clock', 0);
  tl.tween(clock, 1, { at: T.waits - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(clock, 0, { at: T.pause + 1.0, dur: 0.4, ease: ease.move });
  const tokMove = ch('tokMove', 0);
  tl.tween(tokMove, 1, { at: T.pause, dur: 0.9, ease: ease.move });
  const pauseTag = ch('pauseTag', 0);
  tl.tween(pauseTag, 1, { at: T.pause - 0.05, dur: 0.45, ease: ease.enter });
  const take = ch('take', 0);
  tl.tween(take, 1, { at: T.pause + 0.9, dur: 1.0, ease: ease.move });

  return {
    tl, life, baseIn, ph, nw, mem, watch, count, enough, s1, s1Red, s1Drop, s1Tag, s1Tag2, dropTag, s2, s2Tag, sq,
    sentOut, ruler, maxms, sil, readout, tick200, tick300, silTag, big, bigA, bigB, bigC, coin, spin, won, betTag, doneTag, s3, s3Red, s3Drop,
    win, ear, earCheck, vadTag, burst, bargeTag, wasteTag, s4, fetched, n134, sum, in134, over, cross300, token, reach, still,
    waitTag, clock, tokMove, pauseTag, take,
  };
}
const scene = buildScene();
type Scene = typeof scene;

const S1_X0 = phAt(T.s1);
const S1_X1 = phAt(T.cancel);
const S2_X0 = phAt(T.fresh);

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const sq = g('sq');
  const ph = g('ph');
  const nw = g('nw');
  const maxms = g('maxms');
  const X = (ms: number) => xms(ms, maxms);
  const sil = g('sil');
  const ruler = g('ruler');
  const wx = (x: number) => lerp(x, squeeze(x), sq); // a wave-space x, squeezed as the voice stops
  const speaking = 1 - sq;

  // memory column
  const memX = lerp(1150, 1185, sq);
  const memSize = lerp(44, 36, sq);
  const memGap = lerp(52, 44, sq);
  const fetched = g('fetched');
  const take = g('take');
  const tokMove = g('tokMove');
  const tokX = lerp(X(300), X(334), tokMove);
  const tokW = 96;
  const cellX = (i: number) => tokX - 56 + i * 28;
  const CELL_Y = BASE_Y - 46;

  const words = WORDS.map((w, i) => {
    const op = clamp01(nw - i) * (1 - g('sentOut'));
    const x0 = (w.x0 + w.x1) / 2;
    const x = lerp(x0, SENT[i].x, sq);
    const y = lerp(125, SENT[i].y, sq);
    const size = lerp(40, SENT_SIZE, sq);
    const fresh = bump(s.t, ARRIVE[i] + 0.4, 0.9) * speaking;
    return { w, op, x, y, size, fresh };
  });
  const charsNow = nw >= 1 ? CHARS[Math.min(WORDS.length, Math.floor(nw + 0.001)) - 1] : 0;

  const s1x1 = s.t < T.cancel ? Math.max(S1_X0, ph) : S1_X1;
  const s2x1 = Math.max(S2_X0, ph);

  // ruler geometry
  const rW = (R_X1 - R_X0) * smooth(ruler);
  const rH = R_H * smooth(ruler * 1.4 - 0.2);
  const fillX = X(sil);
  const spinRing = life * 1.4;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the question's wave ───────────────────────────────────── */}
      <line
        x1={wx(WAVE_X0)}
        x2={wx(WAVE_X1)}
        y1={BASE_Y}
        y2={BASE_Y}
        stroke={QUESTION}
        strokeOpacity={0.35 * g('baseIn')}
        strokeWidth={2}
      />
      <g fill={QUESTION}>
        {BAR_X.map((x, i) => {
          const reveal = smooth((ph - x + 12) / 26);
          if (reveal <= 0.001) return null;
          const shimmer = 1 + 0.07 * Math.sin(life * 5.3 + i * 0.9);
          const h = BAR_H[i] * AMP * reveal * lerp(1, 0.55, sq) * shimmer;
          const bw = lerp(3.8, 1.3, sq);
          const near = speaking * clamp01(1 - Math.abs(ph - x) / 70);
          return (
            <rect
              key={i}
              x={wx(x) - bw / 2}
              y={BASE_Y - h}
              width={bw}
              height={h * 2}
              rx={bw / 2}
              opacity={0.55 + 0.45 * near}
              fill={near > 0.05 ? mix(QUESTION, '#ffffff', near) : QUESTION}
            />
          );
        })}
      </g>
      {speaking > 0.01 && ph < WAVE_X1 + 1 && (
        <g opacity={speaking * (ph >= WAVE_X1 ? clamp01((20.9 - s.t) / 0.3) : 1)}>
          <line x1={ph} x2={ph} y1={BASE_Y - 125} y2={BASE_Y + 125} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
          <circle cx={ph} cy={BASE_Y} r={7} fill="#ffffff" />
          <circle cx={ph} cy={BASE_Y} r={16} fill="#ffffff" opacity={0.15} />
        </g>
      )}
      <ExampleTag x={lerp(WAVE_X0, SQ_X0, sq)} y={lerp(62, 70, sq)} text="an example question" opacity={g('baseIn')} />

      {/* transcript words */}
      {words.map(({ w, op, x, y, size, fresh }, i) => (
        <g key={i}>
          {fresh > 0.01 && <circle cx={x} cy={y - size * 0.35} r={size * 1.1} fill={GREEN} opacity={0.12 * fresh} />}
          <Txt x={x} y={y} size={size} weight={700} color={fresh > 0.05 ? mix(QUESTION, GREEN_LIT, fresh * 0.8) : QUESTION} opacity={op}>
            {w.word}
          </Txt>
        </g>
      ))}

      {/* line 0: how much extra wait real-time talk allows */}
      {g('watch') > 0.01 && (
        <g opacity={g('watch')}>
          <Stopwatch x={505} y={56} r={20 * (1 + 0.18 * bump(s.t, voice.on(0, 'wait') + 0.15, 0.35))} hand={life * 0.8} />
          <Txt x={540} y={66} size={28} anchor="start" color={AMBER}>extra wait allowed: 100–200 ms</Txt>
        </g>
      )}
      {/* line 1: the transcript's length */}
      {g('count') > 0.01 && (
        <g opacity={g('count')}>
          <Txt x={560} y={66} size={30} anchor="end" weight={700}>{`${charsNow} characters`}</Txt>
          <Txt x={580} y={66} size={28} anchor="start" color={GREEN_LIT} opacity={g('enough')}>6 = enough to start</Txt>
        </g>
      )}

      {/* ── searches during speech (squeeze with the wave) ───────────── */}
      {g('s1') > 0.01 && (
        <g transform={`translate(0 ${70 * g('s1Drop')})`} opacity={g('s1') * (1 - g('s1Drop'))}>
          <SearchBar uid={UID} x0={wx(S1_X0)} x1={wx(s1x1)} y={LANE_Y} red={g('s1Red')} />
          <Cross x={wx(s1x1)} y={LANE_Y} s={9} color="#ffffff" w={4} opacity={g('s1Red')} />
          <Txt x={wx(S1_X0) - 16} y={LANE_Y + 10} size={28} anchor="end" color={mix(GREEN_LIT, RED, g('s1Red'))}>search</Txt>
        </g>
      )}
      <Txt x={S1_X0} y={LANE_Y + 50} size={26} anchor="start" color={GREEN_LIT} opacity={g('s1Tag')}>runs on this device</Txt>
      <Txt x={S1_X0} y={LANE_Y + 84} size={24} anchor="start" color={TEXT} opacity={g('s1Tag2')}>no network, no AI model call</Txt>
      <Txt x={S1_X0} y={LANE_Y + 50} size={26} anchor="start" color={RED} opacity={g('dropTag') * speaking}>new word → old search dropped</Txt>
      {g('s2') > 0.01 && (
        <g opacity={g('s2')}>
          <SearchBar uid={UID} x0={wx(S2_X0)} x1={wx(s2x1)} y={LANE_Y} h={lerp(30, 20, sq)} />
          <Txt x={wx(S2_X0) - 16} y={LANE_Y + 10} size={28} anchor="end" color={GREEN_LIT} opacity={speaking}>search</Txt>
        </g>
      )}
      <Txt x={S2_X0} y={LANE_Y + 84} size={26} anchor="start" color={GREEN_LIT} opacity={g('s2Tag') * speaking}>new search, longer text</Txt>

      {/* ── the silence ruler ─────────────────────────────────────── */}
      {ruler > 0.01 && (
        <g>
          <rect x={R_X0} y={BASE_Y - rH / 2 + 4} width={rW} height={rH} rx={rH / 2} fill="#000000" opacity={0.45} />
          <rect x={R_X0} y={BASE_Y - rH / 2} width={rW} height={rH} rx={rH / 2} fill="#1a2030" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} />
          {/* millisecond marks every 20 ms */}
          {Array.from({ length: Math.floor(maxms / 20) + 1 }, (_, i) => i * 20).map((ms) => {
            const x = X(ms);
            if (x > R_X0 + rW - 4) return null;
            const big = ms % 100 === 0;
            return <line key={ms} x1={x} x2={x} y1={BASE_Y + rH / 2 + 4} y2={BASE_Y + rH / 2 + (big ? 16 : 9)} stroke={AMBER} strokeOpacity={big ? 0.7 : 0.4} strokeWidth={big ? 2.5 : 1.5} />;
          })}
          {/* the window between the bet and the confirm */}
          {g('win') > 0.01 && (
            <g opacity={g('win')}>
              <rect x={X(200)} y={BASE_Y - rH / 2 - 10} width={X(300) - X(200)} height={rH + 20} rx={10} fill={AMBER} opacity={0.18 + 0.06 * Math.sin(life * 4)} />
              <rect x={X(200)} y={BASE_Y - rH / 2 - 10} width={X(300) - X(200)} height={rH + 20} rx={10} fill="none" stroke={AMBER} strokeWidth={3} />
            </g>
          )}
          {/* silence fill */}
          {sil > 0.5 && (
            <g>
              <rect x={R_X0 + 3} y={BASE_Y - rH / 2 + 3} width={Math.max(0, fillX - R_X0 - 3)} height={rH - 6} rx={(rH - 6) / 2} fill={`url(#${UID}-amber)`} />
              <circle cx={fillX} cy={BASE_Y} r={30} fill={AMBER} opacity={0.18} />
              <line x1={fillX} x2={fillX} y1={BASE_Y - rH / 2 - 6} y2={BASE_Y + rH / 2 + 6} stroke="#fff4d6" strokeWidth={3} strokeLinecap="round" />
              {fillX - R_X0 > 120 && (
                <Txt x={fillX - 12} y={BASE_Y + 9} size={26} weight={800} anchor="end" color="#2a1a00" halo={false} opacity={g('readout')}>
                  {`${Math.round(sil)} ms`}
                </Txt>
              )}
            </g>
          )}
          <Txt x={R_X0} y={BASE_Y - rH / 2 - 16} size={28} anchor="start" color={AMBER} opacity={g('silTag') * (1 - g('burst'))}>silence</Txt>
          <Txt x={R_X0} y={BASE_Y + rH / 2 + 50} size={24} anchor="middle" color={AMBER} opacity={g('silTag')}>0</Txt>
        </g>
      )}
      {/* the voice comes back */}
      {g('burst') > 0.01 && (
        <g fill={QUESTION}>
          {BURST_X.map((x, i) => {
            const grow = clamp01(g('burst') * 1.6 - (i / BURST_X.length) * 0.6);
            const h = BURST_H[i] * 78 * grow * (1 + 0.1 * Math.sin(life * 9 + i));
            if (h < 0.5) return null;
            return <rect key={i} x={x - 2} y={BASE_Y - h} width={4} height={h * 2} rx={2} opacity={0.9} />;
          })}
        </g>
      )}

      {/* tall ticks */}
      {[
        { ms: 200, op: g('tick200'), label: '200 ms', flash: 0 },
        { ms: 300, op: g('tick300'), label: '300 ms', flash: bump(g('cross300'), 0.5, 0.5) },
      ].map(({ ms, op, label, flash }) =>
        op > 0.01 ? (
          <g key={ms} opacity={op}>
            <line x1={X(ms)} x2={X(ms)} y1={BASE_Y - 88} y2={BASE_Y + 40} stroke={ms === 500 ? '#c9d3e3' : AMBER} strokeWidth={4 + 4 * flash} strokeLinecap="round" strokeDasharray={ms === 500 ? '8 8' : undefined} />
            <Txt x={X(ms)} y={BASE_Y + 62} size={28} color={ms === 500 ? TEXT : AMBER} weight={700}>{label}</Txt>
          </g>
        ) : null,
      )}

      {/* the bet */}
      <Coin x={X(200)} y={156} r={28} spin={g('spin')} opacity={g('coin')} won={g('won') > 0.5} />
      <Txt x={X(200)} y={106} size={30} color={AMBER} weight={700} opacity={g('betTag')}>the bet</Txt>
      <Txt x={X(200)} y={BASE_Y - R_H / 2 - 18} size={26} color={TEXT} opacity={g('doneTag')}>they are probably done</Txt>
      {g('win') > 0.01 && (
        <g opacity={g('win')}>
          <Txt x={(X(200) + X(300)) / 2} y={BASE_Y - R_H / 2 - 20} size={28} color={AMBER} weight={700}>window</Txt>
        </g>
      )}
      {/* the confirm */}
      <Ear x={X(300)} y={156} s={0.95} check={g('earCheck')} opacity={g('ear')} />
      <Txt x={X(300)} y={106} size={30} color={TEXT} weight={700} opacity={g('earCheck')}>confirmed</Txt>
      <Txt x={R_X1} y={BASE_Y + 96} size={24} anchor="end" color={TEXT} weight={500} opacity={g('vadTag')}>VAD = detects the end of speech</Txt>

      {/* the bet's search, thrown away on barge-in */}
      {g('s3') > 0.01 && (
        <g transform={`translate(0 ${70 * g('s3Drop')})`} opacity={g('s3') * (1 - g('s3Drop'))}>
          <SearchBar uid={UID} x0={X(200) - 2} x1={X(200) + 2} y={LANE_Y} red={g('s3Red')} />
          <circle cx={X(200)} cy={LANE_Y} r={30} fill="none" stroke={mix(GREEN_LIT, RED, g('s3Red'))} strokeWidth={3} strokeDasharray="14 10" transform={`rotate(${spinRing * 360} ${X(200)} ${LANE_Y})`} opacity={1 - g('s3Red')} />
          <Cross x={X(200)} y={LANE_Y} s={9} color="#ffffff" w={4} opacity={g('s3Red')} />
          <Txt x={X(200) - 42} y={LANE_Y + 10} size={28} anchor="end" color={mix(GREEN_LIT, RED, g('s3Red'))}>search</Txt>
        </g>
      )}
      <Txt x={560} y={62} size={28} color={RED} weight={700} opacity={g('bargeTag')}>barge-in = talking again</Txt>
      <Txt x={X(200)} y={LANE_Y + 50} size={28} color={TEXT} opacity={g('wasteTag')}>wasted: one local search</Txt>

      {/* the clean search: 200 → 334 ms */}
      {g('s4') > 0.01 && (
        <g opacity={g('s4')}>
          <SearchBar uid={UID} x0={X(200)} x1={X(Math.max(200.5, Math.min(334, sil)))} y={LANE_Y} head={sil < 333.5} />
          {g('over') > 0.01 && (
            <rect
              x={X(300)}
              y={LANE_Y - 15}
              width={X(334) - X(300)}
              height={30}
              rx={6}
              fill={AMBER}
              opacity={g('over') * (0.85 + 0.15 * bump(g('still'), 0.5, 0.5))}
            />
          )}
          {sil >= 333.5 && <circle cx={X(334)} cy={LANE_Y} r={15} fill={g('over') > 0.5 ? AMBER : GREEN} />}
          <Txt x={X(200) - 16} y={LANE_Y + 10} size={28} anchor="end" color={GREEN_LIT}>search</Txt>
          <Txt x={(X(200) + X(300)) / 2} y={LANE_Y + 8} size={22} weight={800} color="#04240f" halo={false} opacity={g('in134')}>134 ms</Txt>
        </g>
      )}
      <Txt x={X(200)} y={LANE_Y + 50} size={28} anchor="start" color={TEXT} opacity={g('sum')}>200 + 134 = 334 ms</Txt>
      <Txt x={X(200)} y={LANE_Y + 84} size={26} anchor="start" color={AMBER} opacity={g('over') * (1 - g('waitTag'))}>34 ms past confirm</Txt>

      {/* the turn */}
      {g('token') > 0.01 && (
        <g>
          {g('reach') > 0.01 && (
            <line
              x1={tokX + 40}
              y1={BASE_Y - 16}
              x2={lerp(tokX + 40, memX - 26, g('reach'))}
              y2={lerp(BASE_Y - 16, 270 - memGap, g('reach'))}
              stroke={TEXT}
              strokeOpacity={0.7}
              strokeWidth={2.5}
              strokeDasharray="7 7"
            />
          )}
          <TurnToken x={tokX + (tokW - 96) / 2} y={lerp(150, BASE_Y, g('token'))} opacity={g('token')} w={tokW} label="" />
          <Txt x={tokX} y={lerp(150, BASE_Y, g('token')) + 9} size={26} weight={700} color="#0d1321" halo={false} opacity={g('token')}>turn</Txt>
          {g('clock') > 0.01 && <Stopwatch x={tokX} y={BASE_Y - 52} r={16} hand={life * 1.2} opacity={g('clock')} />}
        </g>
      )}
      {/* the large number */}
      {g('big') > 0.01 && (
        <g opacity={g('big')}>
          {[
            { op: g('bigA') * (1 - g('bigB')) * g('win'), n: '100 ms', sub: 'the window', color: AMBER },
            { op: g('bigB'), n: '134 ms', sub: 'one search', color: GREEN_LIT },
            { op: g('bigC'), n: '+34 ms', sub: g('pauseTag') > 0.5 ? 'added to the pause' : 'the turn waits', color: AMBER },
          ].map(({ op, n, sub, color }) =>
            op > 0.01 ? (
              <g key={n} opacity={op} transform={`translate(0 ${(1 - op) * 14})`}>
                <Txt x={BIG_X} y={438} size={84} weight={800} color={color}>{n}</Txt>
                <Txt x={BIG_X} y={480} size={28} color={TEXT}>{sub}</Txt>
              </g>
            ) : null,
          )}
          <ExampleTag x={BIG_X} y={512} anchor="middle" text="an example" opacity={g('bigC')} />
        </g>
      )}

      {/* memory: a column of five cells that the clean search fetches and the turn takes */}
      {g('mem') > 0.01 && (
        <g opacity={g('mem')}>
          {[0, 1, 2, 3, 4].map((i) => {
            const got = clamp01(fetched * 5.5 - i);
            const k = smooth(take * 1.6 - i * 0.15);
            const x = lerp(memX, cellX(i), k);
            const y = lerp(270 + (i - 2) * memGap, CELL_Y, k);
            const size = lerp(memSize, 24, k);
            const tone: CellTone = got > 0 ? 'teal' : 'grey';
            return (
              <MemCell
                key={i}
                uid={UID}
                x={x}
                y={y}
                size={size}
                tone={k > 0.01 ? 'teal' : 'grey'}
                toTone={k > 0.01 ? 'green' : tone === 'teal' ? 'teal' : undefined}
                u={k > 0.01 ? k : got}
                glow={0.5 * k + 0.3 * bump(got, 0.6, 0.4)}
              />
            );
          })}
          <Txt
            x={lerp(memX, cellX(4) + 22 + 48, smooth(take))}
            y={lerp(270 - 2 * memGap - memSize / 2 - 16, CELL_Y + 9, smooth(take))}
            size={lerp(28, 26, smooth(take))}
            color={take > 0.5 ? GREEN_LIT : TEXT}
          >
            memory
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
