// Sequence Models, chapter 3: one sentence. A gold packet is relayed nine hops from "keys" to "were" and leaks to
// 39%; one attention arc does it in a single hop; every word draws its arcs; then twelve lamps race, one by one
// against all at once.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CLUE, CastDefs, DIM, GLASS, INK, Label, MEM_LIT, SOFT, bump, clamp01, lerp, mix, mono, smooth, stag, ui, vis } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'explained-sequence-models-3';

// ── the sentence ──
const WORDS = ['The', 'keys', 'that', 'I', 'left', 'on', 'the', 'kitchen', 'table', 'yesterday', 'were', 'lost'];
const N = WORDS.length;
const KEYS = 1;
const WERE = 10; // nine hops from "keys"
const FS = 28;
const CH = 15.4; // px per character at 28px
const PAD = 13;
const GAP = 8;
const WW = WORDS.map((w) => w.length * CH + PAD * 2);
const TOTAL = WW.reduce((a, b) => a + b, 0) + GAP * (N - 1);
const WX: number[] = (() => {
  let x = 640 - TOTAL / 2;
  return WW.map((w) => {
    const c = x + w / 2;
    x += w + GAP;
    return c;
  });
})();
const SY = 330; // the sentence, lines 0–5 and 8
const SY_UP = 196; // the sentence, while the lamps race
const BH = 56;
// the stretched layout (line 4): keys far left, were far right, the words between become a long run of dots
const STRETCH_X = (i: number) => (i <= KEYS ? 150 - (KEYS - i) * 120 : i >= WERE ? 1130 + (i - WERE) * 120 : lerp(150, 1130, (i - KEYS) / (WERE - KEYS)));
const EXTRA = 40; // dots added between them when the line stretches
// fifty words (line 2): fifty tiles across the stage
const FIFTY = 50;
const fx = (k: number) => 100 + (k / (FIFTY - 1)) * 1080;
// lamps
const LAMP_TOP = 322;
const LAMP_BOT = 446;

/** a hop arc under the sentence between neighbours */
const hopPath = (x1: number, x2: number, y: number, dip = 26) => `M${x1},${y} Q${(x1 + x2) / 2},${y + dip * 2} ${x2},${y}`;
/** an attention arc over the sentence */
const arcPath = (x1: number, x2: number, y: number, k = 0.2) => {
  const h = 34 + Math.abs(x2 - x1) * k;
  return `M${x1},${y} C${x1},${y - h * 1.33} ${x2},${y - h * 1.33} ${x2},${y}`;
};
const pct = (k: number) => `${Math.round(Math.pow(0.9, k) * 100)}%`;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 350, k: 1.0 }, cameraInterp);
  tl.tween(cam, { x: 640, y: 360, k: 1.0 }, { at: 0, dur: voice.at(1), ease: ease.linear });
  tl.tween(cam, { x: 640, y: 340, k: 1.0 }, { at: voice.at(1), dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 360, k: 1.0 }, { at: voice.on(6, 'second'), dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 350, k: 1.0 }, { at: voice.at(8) - 0.3, dur: 1.4, ease: ease.move });

  // line 0: the words, read aloud
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: 0.1, dur: 1.4, ease: ease.linear });
  const wordAt = WORDS.map((w, i) => voice.on(0, i === 0 ? 'The#1' : i === 6 ? 'the#2' : w));
  const words = tl.channel('words', 0); // number of words shown, stepped at their spoken times
  wordAt.forEach((t, i) => tl.tween(words, i + 1, { at: t - 0.05, dur: 0.2, ease: ease.enter }));
  const keysGold = vis(tl, 'keysGold', voice.on(0, 'keys') - 0.05, undefined, 0.5);
  const wereGold = vis(tl, 'wereGold', voice.on(0, 'that verb'), undefined, 0.5);
  const nine = tl.channel('nine', 0);
  tl.tween(nine, 1, { at: voice.on(0, 'nine'), dur: 0.9, ease: ease.draw });
  tl.tween(nine, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.move });
  const exLbl = vis(tl, 'exLbl', voice.on(0, 'keys'), voice.on(5, 'Every') - 0.3, 0.5, 0.4);
  tl.tween(exLbl, 1, { at: voice.on(6, 'second'), dur: 0.5, ease: ease.enter });

  // line 1: neighbours only; the relay
  const hops = tl.channel('hops', 0);
  tl.tween(hops, 1, { at: voice.on(1, 'pass'), dur: 1.6, ease: ease.linear });
  tl.tween(hops, 0, { at: voice.on(3, 'Attention'), dur: 0.7, ease: ease.move });
  const relay = tl.channel('relay', 0);
  tl.tween(relay, 9, { at: voice.on(1, 'relayed'), dur: voice.after(1, 'long') - voice.on(1, 'relayed') - 0.1, ease: ease.linear });
  const relayO = vis(tl, 'relayO', voice.on(1, 'relayed') - 0.2, voice.end(1) + 0.4, 0.3, 0.3);
  const handLbl = vis(tl, 'handLbl', voice.on(1, 'relayed'), voice.end(1) + 0.3, 0.4, 0.3);
  const bucket = vis(tl, 'bucket', voice.on(1, 'bucket'), voice.end(1) + 0.3, 0.5, 0.3);

  // line 2: each hand-off leaks; then fifty words
  const leak = tl.channel('leak', 0);
  tl.tween(leak, 9, { at: voice.on(2, 'hand-off') - 0.1, dur: voice.on(2, 'thirty') - voice.on(2, 'hand-off') + 0.1, ease: ease.linear });
  const leakO = vis(tl, 'leakO', voice.at(2), voice.on(2, 'fifty') - 0.1, 0.3, 0.3);
  const assumed = vis(tl, 'assumed', voice.on(2, 'ninety'), voice.on(2, 'fifty') - 0.2, 0.5, 0.3);
  const r39 = vis(tl, 'r39', voice.on(2, 'thirty'), voice.end(3) + 0.2, 0.5, 0.4);
  const fifty = tl.channel('fifty', 0);
  tl.tween(fifty, 1, { at: voice.on(2, 'At') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(fifty, 0, { at: voice.at(3) - 0.2, dur: 0.9, ease: ease.move });
  const run50 = tl.channel('run50', 0);
  tl.tween(run50, FIFTY - 1, { at: voice.on(2, 'fifty') + 0.1, dur: voice.on(2, 'half') - voice.on(2, 'fifty') - 0.1, ease: ease.linear });
  const run50O = vis(tl, 'run50O', voice.on(2, 'fifty'), voice.at(3) - 0.3, 0.2, 0.3);
  const r05 = vis(tl, 'r05', voice.on(2, 'half'), voice.end(3) + 0.2, 0.5, 0.4);

  // line 3: one arc, one hop
  const arc = tl.channel('arc', 0);
  tl.tween(arc, 1, { at: voice.on(3, 'reaches'), dur: 1.0, ease: ease.draw });
  tl.tween(arc, 0, { at: voice.on(5, 'Every') - 0.4, dur: 0.01, ease: ease.linear });
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(3, 'pulls'), dur: 1.3, ease: ease.move });
  const pullO = vis(tl, 'pullO', voice.on(3, 'pulls'), voice.at(4) + 0.2, 0.2, 0.4);
  const hop1 = vis(tl, 'hop1', voice.on(3, 'one hop'), voice.at(4) - 0.1, 0.45, 0.3);

  // line 4: any distance; a learned weight; paths 9 and 1
  const stretch = tl.channel('stretch', 0);
  tl.tween(stretch, 1, { at: voice.on(4, 'any') - 0.15, dur: 1.2, ease: ease.move });
  tl.tween(stretch, 0, { at: voice.at(5) - 0.1, dur: 1.0, ease: ease.move });
  const weight = vis(tl, 'weight', voice.on(4, 'depends'), voice.at(5) - 0.2, 0.5, 0.4);
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 3, { at: voice.on(4, 'How'), dur: voice.end(4) - voice.on(4, 'How'), ease: ease.linear });
  const p9 = vis(tl, 'p9', voice.on(4, 'path'), voice.on(5, 'Every') - 0.3, 0.5, 0.4);
  const p1 = vis(tl, 'p1', voice.on(4, 'exactly'), voice.on(5, 'Every') - 0.3, 0.5, 0.4);

  // line 5: every word draws its arcs, all in one layer
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(5, 'draws'), dur: voice.after(5, 'token#2') - voice.on(5, 'draws'), ease: ease.linear });
  tl.tween(fan, 0, { at: voice.on(6, 'second') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(fan, 1, { at: voice.at(8), dur: 1.0, ease: ease.move });
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: voice.on(5, 'all') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(flash, 0.35, { at: voice.on(5, 'all') + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(flash, 0, { at: voice.on(6, 'second') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(flash, 0.7, { at: voice.at(8), dur: 1.0, ease: ease.move });
  const every = vis(tl, 'every', voice.on(5, 'Every'), voice.on(6, 'second') - 0.2, 0.5, 0.4);
  const board = vis(tl, 'board', voice.on(5, 'switchboard'), voice.on(6, 'second') - 0.2, 0.5, 0.4);

  // line 6: lamps; the race
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(6, 'second'), dur: 1.2, ease: ease.move });
  tl.tween(up, 0, { at: voice.at(8) - 0.3, dur: 1.1, ease: ease.move });
  const lamps = vis(tl, 'lamps', voice.on(6, 'second') + 0.3, undefined, 0.7);
  const recLbl = vis(tl, 'recLbl', voice.on(6, 'Recurrence'), voice.at(8) - 0.3, 0.5, 0.4);
  const attLbl = vis(tl, 'attLbl', voice.on(6, 'Attention'), voice.at(8) + 1.2, 0.5, 0.4);
  const seq = tl.channel('seq', 0);
  tl.tween(seq, N, { at: voice.on(6, 'step'), dur: voice.after(6, 'finishes') - voice.on(6, 'step'), ease: ease.linear });
  tl.tween(seq, 0, { at: voice.on(6, 'Watch') - 0.15, dur: 0.15, ease: ease.linear });
  const all = tl.channel('all', 0);
  tl.tween(all, 1, { at: voice.on(6, 'every'), dur: 0.25, ease: ease.enter });
  tl.tween(all, 0, { at: voice.on(6, 'Watch') - 0.15, dur: 0.15, ease: ease.linear });
  const TICK = 0.15; // one clock tick in the race
  const race = tl.channel('race', 0);
  tl.tween(race, N, { at: voice.on(6, 'Watch'), dur: N * TICK, ease: ease.linear });
  tl.tween(all, 1, { at: voice.on(6, 'Watch') + TICK * 0.5, dur: 0.15, ease: ease.enter });
  const clocks = vis(tl, 'clocks', voice.on(6, 'Watch'), voice.at(8) - 0.3, 0.3, 0.4);

  // line 7: 12 ticks against 1; the chip
  const bigClock = vis(tl, 'bigClock', voice.on(7, 'Twelve') - 0.1, voice.at(8) - 0.3, 0.4, 0.4);
  const chip = tl.channel('chip', 0);
  tl.tween(chip, 1, { at: voice.on(7, 'hardware'), dur: 0.4, ease: ease.enter });
  tl.tween(chip, 0, { at: voice.at(8) - 0.3, dur: 0.6, ease: ease.move });
  const chipLbl = vis(tl, 'chipLbl', voice.on(7, 'multiplies'), voice.at(8) - 0.3, 0.5, 0.4);
  const lane = tl.channel('lane', 0);
  tl.tween(lane, 1, { at: voice.on(7, 'Twelve') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(lane, 0, { at: voice.at(8) - 0.3, dur: 0.4, ease: ease.move });

  // line 8: the last image
  const shortLbl = vis(tl, 'shortLbl', voice.on(8, 'Shorter'), undefined, 0.5);
  const parLbl = vis(tl, 'parLbl', voice.on(8, 'parallelism'), undefined, 0.5);
  const next = vis(tl, 'next', voice.on(8, 'How'), undefined, 0.6);

  return {
    tl, life, cam, frame, words, keysGold, wereGold, nine, exLbl, hops, relay, relayO, handLbl, bucket,
    leak, leakO, assumed, r39, fifty, run50, run50O, r05, arc, pull, pullO, hop1, stretch, weight, pulse, p9, p1,
    fan, flash, every, board, up, lamps, recLbl, attLbl, seq, all, race, clocks, bigClock, chip, chipLbl, lane,
    shortLbl, parLbl, next,
  };
}
const scene = buildScene();

const PAIRS: [number, number][] = [];
for (let j = 1; j < N; j++) for (let i = 0; i < j; i++) PAIRS.push([i, j]);

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const frame = s.get(scene.frame);
  const words = s.get(scene.words);
  const fifty = s.get(scene.fifty);
  const stretch = s.get(scene.stretch);
  const up = s.get(scene.up);
  const sy = lerp(SY, SY_UP, up);
  const fanU = s.get(scene.fan);
  const flash = s.get(scene.flash) * (s.t > voice.at(8) + 1 ? 0.85 + 0.15 * Math.sin(life * 2.2) : 1);
  const hops = s.get(scene.hops);
  const lampsO = s.get(scene.lamps);

  // where word i sits right now
  const wx = (i: number) => {
    const a = lerp(WX[i], STRETCH_X(i), smooth(stretch));
    return lerp(a, fx(Math.round((i / (N - 1)) * (FIFTY - 1))), fifty);
  };
  const shrinkMid = (i: number) => (i > KEYS && i < WERE ? stretch : 0); // middle words become dots
  const endFade = (i: number) => (i < KEYS || i > WERE ? stretch : 0);

  const gold = (i: number) => (i === KEYS ? s.get(scene.keysGold) : i === WERE ? s.get(scene.wereGold) : 0);

  // the relay packet (lines 1–2)
  const relayK = s.get(scene.relayO) > 0 ? s.get(scene.relay) : s.get(scene.leakO) > 0 ? s.get(scene.leak) : -1;
  const leaking = s.get(scene.leakO) > 0;
  const packet = (k: number) => {
    const a = Math.floor(Math.min(8.999, k));
    const f = k - a;
    const x1 = wx(KEYS + a);
    const x2 = wx(KEYS + a + 1);
    const hopF = smooth(clamp01(f / 0.8));
    return { x: lerp(x1, x2, hopF), y: sy + BH / 2 + 2 + bump(hopF) * 26, done: Math.floor(k + 0.2) };
  };

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-chip`} width={12} height={12} patternUnits="userSpaceOnUse">
          <rect x={1.5} y={1.5} width={9} height={9} rx={1.5} fill={CLUE} />
        </pattern>
        <radialGradient id={`${UID}-lamp`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.4" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#b8860b" />
        </radialGradient>
      </defs>

      {/* ── line 7: the chip, thousands of multipliers lighting at once ── */}
      {s.get(scene.chip) > 0 && (
        <g opacity={s.get(scene.chip)}>
          <rect x={60} y={LAMP_BOT - 46} width={1160} height={92} rx={10} fill={`url(#${UID}-chip)`} opacity={0.32 + 0.06 * Math.sin(life * 6)} />
          <rect x={60} y={LAMP_BOT - 46} width={1160} height={92} rx={10} fill="none" stroke={CLUE} strokeOpacity={0.6} strokeWidth={2} />
        </g>
      )}

      {/* ── fan of attention arcs (line 5, line 8) ── */}
      {fanU > 0 &&
        PAIRS.map(([i, j], n) => {
          const u = stag(fanU, j - 1, N - 1, 2);
          if (u <= 0) return null;
          const special = i === KEYS && j === WERE;
          return (
            <path
              key={n}
              d={arcPath(wx(j), wx(i), sy - BH / 2 - 4, 0.17)}
              fill="none"
              stroke={special ? CLUE : mix('#c9a23a', '#fff0b0', flash)}
              strokeOpacity={special ? 1 : 0.28 + 0.5 * flash}
              strokeWidth={special ? 3.5 : 1.6 + flash}
              pathLength={1}
              strokeDasharray={`${u} 1`}
            />
          );
        })}

      {/* ── the one arc, were → keys (lines 3–4) ── */}
      {s.get(scene.arc) > 0 && (
        <path
          d={arcPath(wx(WERE), wx(KEYS), sy - BH / 2 - 4, lerp(0.2, 0.17, stretch))}
          fill="none"
          stroke={CLUE}
          strokeWidth={s.get(scene.weight) > 0 ? 3 + 9 * (0.5 - 0.5 * Math.cos(s.get(scene.pulse) * Math.PI * 2)) : 5}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${s.get(scene.arc)} 1`}
        />
      )}

      {/* ── neighbour hops under the sentence (lines 1–2) ── */}
      {hops > 0 &&
        Array.from({ length: N - 1 }, (_, i) => {
          const u = stag(hops, i, N - 1, 2);
          if (u <= 0) return null;
          return (
            <g key={i} opacity={Math.min(1, u * 1.5) * (1 - fifty)}>
              <path d={hopPath(wx(i) + 6, wx(i + 1) - 6, sy + BH / 2 + 4, 22)} fill="none" stroke={SOFT} strokeWidth={2} strokeOpacity={0.7} />
              <path d={`M${wx(i + 1) - 6},${sy + BH / 2 + 4} l-9,3 l4,-9`} fill={SOFT} fillOpacity={0.7} />
            </g>
          );
        })}

      {/* ── the fifty-word line (line 2) ── */}
      {fifty > 0 &&
        Array.from({ length: FIFTY }, (_, k) => {
          const isWord = Array.from({ length: N }, (_, i) => Math.round((i / (N - 1)) * (FIFTY - 1))).includes(k);
          if (isWord) return null;
          return <rect key={k} x={fx(k) - 8} y={sy - 20} width={16} height={40} rx={4} fill={GLASS} stroke="#3a4458" opacity={fifty} />;
        })}
      {/* extra dots when the line stretches (line 4) */}
      {stretch > 0 &&
        Array.from({ length: EXTRA }, (_, k) => {
          const x = lerp(150, 1130, (k + 0.5) / EXTRA);
          return <circle key={k} cx={x} cy={sy} r={5} fill={DIM} opacity={stag(stretch, k, EXTRA, 6)} />;
        })}

      {/* ── the words ── */}
      {Array.from({ length: N }, (_, i) => {
        const shown = clamp01(words - i);
        const slot = stag(frame, i, N, 3);
        if (slot <= 0) return null;
        const x = wx(i);
        const g = gold(i);
        const mid = shrinkMid(i);
        const w = lerp(lerp(WW[i], 16, fifty), 10, mid);
        const h = lerp(lerp(BH, 40, fifty), 10, mid);
        const o = 1 - endFade(i);
        if (o <= 0.01) return null;
        return (
          <g key={i} opacity={o}>
            {g > 0 && <circle cx={x} cy={sy} r={w * 0.75} fill={`url(#${UID}-glowClue)`} opacity={g * (1 - fifty) * 0.8} />}
            <rect
              x={x - w / 2}
              y={sy - h / 2}
              width={w}
              height={h}
              rx={Math.min(12, h / 2)}
              fill={g > 0 ? mix('#1a2130', '#4a3a10', g) : GLASS}
              stroke={g > 0 ? mix('#3a4458', CLUE, g) : '#3a4458'}
              strokeWidth={g > 0 ? 2.5 : 1.5}
              opacity={lerp(0.5, 1, shown)}
            />
            {shown > 0 && fifty < 0.6 && mid < 0.6 && (
              <text
                x={x}
                y={sy + FS * 0.36}
                fontSize={FS}
                fontFamily={ui}
                fontWeight={g > 0 ? 800 : 600}
                textAnchor="middle"
                fill={g > 0 ? mix('#e6edf6', CLUE, g) : INK}
                opacity={shown * (1 - fifty * 1.6) * (1 - mid * 1.6)}
              >
                {WORDS[i]}
              </text>
            )}
          </g>
        );
      })}
      <Label x={60} y={556} size={22} color={SOFT} anchor="start" o={s.get(scene.exLbl) * (1 - up)}>
        an example sentence
      </Label>

      {/* line 0: nine words back */}
      {s.get(scene.nine) > 0 && (
        <g opacity={Math.min(1, s.get(scene.nine) * 2)}>
          <path
            d={`M${WX[KEYS]},${SY - BH / 2 - 10} v-14 H${WX[WERE]} v14`}
            fill="none"
            stroke={CLUE}
            strokeWidth={2.5}
            pathLength={1}
            strokeDasharray={`${s.get(scene.nine)} 1`}
          />
          <Label x={(WX[KEYS] + WX[WERE]) / 2 - 20} y={SY - 70} size={76} color={CLUE} weight={800} anchor="end">
            9
          </Label>
          <Label x={(WX[KEYS] + WX[WERE]) / 2} y={SY - 74} size={32} color={INK} weight={700} anchor="start">
            words back
          </Label>
        </g>
      )}

      {/* lines 1–2: the relay packet */}
      {relayK >= 0 && (
        (() => {
          const p = packet(relayK);
          const sig = leaking ? Math.pow(0.9, Math.min(9, relayK)) : 1;
          const r = 17 * Math.sqrt(sig);
          return (
            <g>
              <circle cx={p.x} cy={p.y} r={r * 2.4} fill={`url(#${UID}-glowClue)`} opacity={sig} />
              <circle cx={p.x} cy={p.y} r={r} fill={CLUE} stroke="#fff3bf" strokeWidth={1.5} opacity={0.4 + 0.6 * sig} />
              {leaking && (
                <Label x={p.x} y={p.y + 52} size={24} color={CLUE} weight={800} font={mono}>
                  {relayK < 0.2 ? '100%' : pct(Math.min(9, Math.floor(relayK + 0.2)))}
                </Label>
              )}
            </g>
          );
        })()
      )}
      <Label x={640} y={470} size={30} color={INK} weight={700} font={mono} o={s.get(scene.handLbl)}>
        {`hand-off ${Math.max(1, Math.min(9, Math.floor(s.get(scene.relay) + 0.2)))}`}
      </Label>
      <Label x={640} y={150} size={34} color={CLUE} weight={700} o={s.get(scene.bucket)}>
        bucket brigade
      </Label>
      <Label x={WX[KEYS] - WW[KEYS] / 2} y={430} size={28} color={SOFT} anchor="start" o={s.get(scene.assumed)}>
        assumed: 90% per hop
      </Label>
      {/* the fifty-hop run */}
      {s.get(scene.run50O) > 0 &&
        (() => {
          const k = s.get(scene.run50);
          const a = Math.floor(Math.min(FIFTY - 1.001, k));
          const x = lerp(fx(a), fx(a + 1), k - a);
          const sig = Math.pow(0.9, k);
          const r = Math.max(1.5, 17 * Math.sqrt(sig));
          return (
            <g opacity={s.get(scene.run50O)}>
              <circle cx={x} cy={sy + 42} r={r * 2.4} fill={`url(#${UID}-glowClue)`} opacity={Math.min(1, sig * 3)} />
              <circle cx={x} cy={sy + 42} r={r} fill={CLUE} />
            </g>
          );
        })()}
      <g opacity={s.get(scene.r39)}>
        <Label x={340} y={486} size={30} color={INK} anchor="end">
          9 hops:
        </Label>
        <Label x={352} y={496} size={64} color={CLUE} weight={800} anchor="start">
          39%
        </Label>
      </g>
      <g opacity={s.get(scene.r05)}>
        <Label x={880} y={486} size={30} color={INK} anchor="end">
          50 hops:
        </Label>
        <Label x={892} y={496} size={64} color={MEM_LIT} weight={800} anchor="start">
          0.5%
        </Label>
      </g>

      {/* line 3: the keys pulled forward along the arc */}
      {s.get(scene.pullO) > 0 &&
        (() => {
          const u = s.get(scene.pull);
          const x1 = wx(KEYS);
          const x2 = wx(WERE);
          const y = sy - BH / 2 - 4;
          const h = (34 + Math.abs(x2 - x1) * 0.2) * 1.33;
          // point on the cubic from keys to were
          const b = (t: number, a0: number, a1: number, a2: number, a3: number) =>
            (1 - t) ** 3 * a0 + 3 * (1 - t) ** 2 * t * a1 + 3 * (1 - t) * t * t * a2 + t ** 3 * a3;
          const px = b(u, x1, x1, x2, x2);
          const py = b(u, y, y - h, y - h, y);
          return (
            <g opacity={s.get(scene.pullO) * (u < 0.98 ? 1 : 0.0)}>
              <circle cx={px} cy={py} r={40} fill={`url(#${UID}-glowClue)`} />
              <rect x={px - 40} y={py - 20} width={80} height={40} rx={10} fill="#4a3a10" stroke={CLUE} strokeWidth={2.5} />
              <text x={px} y={py + 9} fontSize={24} fontFamily={ui} fontWeight={800} textAnchor="middle" fill={CLUE}>
                keys
              </text>
            </g>
          );
        })()}
      <Label x={640} y={432} size={40} color={CLUE} weight={800} o={s.get(scene.hop1)}>
        1 hop
      </Label>

      {/* line 4 */}
      <Label x={640} y={70} size={28} color={CLUE} weight={700} o={s.get(scene.weight)}>
        thickness = learned weight
      </Label>
      <g opacity={s.get(scene.p9)}>
        <Label x={600} y={446} size={30} color={SOFT} anchor="end">
          relay path:
        </Label>
        <Label x={612} y={450} size={44} color={SOFT} weight={800} anchor="start">
          9
        </Label>
      </g>
      <g opacity={s.get(scene.p1)}>
        <Label x={600} y={494} size={30} color={CLUE} anchor="end">
          attention path:
        </Label>
        <Label x={612} y={498} size={44} color={CLUE} weight={800} anchor="start">
          1
        </Label>
      </g>

      {/* line 5 */}
      <g opacity={s.get(scene.every)}>
        <Label x={52} y={82} size={28} color={INK} weight={700} anchor="start">
          every word looks at
        </Label>
        <Label x={52} y={116} size={28} color={INK} weight={700} anchor="start">
          every earlier word
        </Label>
      </g>
      <Label x={1228} y={96} size={40} color={CLUE} weight={800} anchor="end" o={s.get(scene.board)}>
        switchboard
      </Label>

      {/* ── lines 6–8: the lamps ── */}
      {lampsO > 0 &&
        (() => {
          const seq = s.get(scene.seq);
          const race = s.get(scene.race);
          const all = s.get(scene.all);
          const lane = s.get(scene.lane);
          const endRow = s.t >= voice.at(8) - 0.3;
          const topO = lampsO * (1 - clamp01((s.t - (voice.at(8) - 0.3)) / 0.5));
          const botY = lerp(LAMP_BOT, 430, clamp01((s.t - (voice.at(8) - 0.3)) / 1.1));
          const runner = Math.floor((life * 7) % N);
          return (
            <g>
              {Array.from({ length: N }, (_, i) => {
                const x = WX[i];
                const litSeq = clamp01((seq - i) * 3) * (seq > 0 ? 1 : 0);
                const litRace = clamp01((race - i) * 3);
                const litLane = lane * (i === runner ? 1 : 0);
                const top = Math.max(litSeq, litRace, litLane);
                return (
                  <g key={i}>
                    {topO > 0.01 && (
                      <g opacity={topO}>
                        {top > 0 && <circle cx={x} cy={LAMP_TOP} r={40} fill={`url(#${UID}-glowClue)`} opacity={top} />}
                        <circle cx={x} cy={LAMP_TOP} r={19} fill={`url(#${UID}-glass)`} stroke="#4a5368" strokeWidth={1.5} />
                        {top > 0 && <circle cx={x} cy={LAMP_TOP} r={17} fill={`url(#${UID}-lamp)`} opacity={top} />}
                      </g>
                    )}
                    <g opacity={lampsO}>
                      {(all > 0 || endRow) && <circle cx={x} cy={botY} r={40} fill={`url(#${UID}-glowClue)`} opacity={endRow ? 1 : all} />}
                      <circle cx={x} cy={botY} r={19} fill={`url(#${UID}-glass)`} stroke="#4a5368" strokeWidth={1.5} />
                      {(all > 0 || endRow) && <circle cx={x} cy={botY} r={17} fill={`url(#${UID}-lamp)`} opacity={endRow ? 1 : all} />}
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })()}
      <Label x={WX[0] - WW[0] / 2} y={LAMP_TOP - 34} size={28} color={INK} weight={700} anchor="start" o={s.get(scene.recLbl)}>
        recurrence
      </Label>
      <Label x={WX[0] - WW[0] / 2} y={LAMP_BOT - 34} size={28} color={CLUE} weight={700} anchor="start" o={s.get(scene.attLbl)}>
        attention
      </Label>
      {/* the clocks */}
      {s.get(scene.clocks) > 0 &&
        (() => {
          const race = s.get(scene.race);
          const ticks = Math.max(1, Math.min(N, Math.ceil(race - 0.001)));
          const big = s.get(scene.bigClock);
          return (
            <g opacity={s.get(scene.clocks)}>
              <Label x={WX[N - 1] + WW[N - 1] / 2} y={LAMP_TOP - 30} size={lerp(28, 40, big)} color={INK} weight={800} anchor="end" font={mono}>
                {`${ticks} tick${ticks === 1 ? '' : 's'}`}
              </Label>
              <Label x={WX[N - 1] + WW[N - 1] / 2} y={LAMP_BOT - 30} size={lerp(28, 40, big)} color={CLUE} weight={800} anchor="end" font={mono}>
                1 tick
              </Label>
            </g>
          );
        })()}
      <Label x={640} y={LAMP_BOT + 84} size={28} color={CLUE} weight={700} o={s.get(scene.chipLbl)}>
        a chip does thousands at once
      </Label>

      {/* line 8 */}
      <Label x={52} y={96} size={34} color={CLUE} weight={800} anchor="start" o={s.get(scene.shortLbl)}>
        short paths
      </Label>
      <Label x={WX[0] - WW[0] / 2} y={486} size={30} color={CLUE} weight={800} anchor="start" o={s.get(scene.parLbl)}>
        parallel
      </Label>
      <g opacity={s.get(scene.next)}>
        <Label x={1228} y={80} size={24} color={SOFT} anchor="end">
          next: how the arcs
        </Label>
        <Label x={1228} y={110} size={24} color={SOFT} anchor="end">
          are computed
        </Label>
      </g>
    </Camera>
  );
}
export const vizScene = () => scene;
