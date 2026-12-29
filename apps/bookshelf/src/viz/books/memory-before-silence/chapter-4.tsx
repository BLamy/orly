// Memory Before Silence, chapter 4: the reply ribbon. A classified query runs a facts rail and a feelings rail at once;
// both pour into one reply card with two sections; a top-five gate squeezes the card into a compact ribbon; the ribbon
// is measured (430 tokens, 134 ms), sits on a swappable engine, rides the confirmed turn into the speech model, and the
// book ends on the silence it hides in.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BLUE,
  BLUE_LIT,
  CastDefs,
  Coin,
  Cross,
  ExampleTag,
  GREEN,
  GREEN_LIT,
  GREY,
  MUTED,
  MemCell,
  Node,
  ORANGE,
  ORANGE_LIT,
  QUESTION,
  RED,
  SearchBar,
  Speaker,
  Stopwatch,
  TEXT,
  TurnToken,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  ui,
  waveHeights,
} from './cast';
import type { CellTone } from './cast';

const voice = voiceTrack(recording);
const UID = 'memory-before-silence-4';
const D = voice.duration;

// ── the facts: seven candidates on the rail, ranked; the top five reach the ribbon ─────────────
const SCORES = [0.62, 0.91, 0.48, 0.83, 0.95, 0.35, 0.77];
const CAFE_I = 3; // the activated entity
const RANK: number[] = (() => {
  const order = SCORES.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  const r: number[] = [];
  order.forEach((i, k) => (r[i] = k));
  return r;
})();
const RAIL_TOP = 180;
const RAIL_BOT = 440;
const RAIL_X0 = 340;
const RAIL_X1 = 1220;
const railX = (k: number) => 540 + k * 88;
// the reply card
const CARD = { x: 560, y: 92, w: 620, h: 400 };
const cardCellX = (k: number) => CARD.x + 88 + k * 74;
const CARD_CELL_Y = 222;
const NOTES = [
  { t: 'persona', sub: 'guarded with advice' },
  { t: 'emotion', sub: 'uneasy in cafés' },
  { t: 'how to speak', sub: '' },
];
const cardNoteX = (j: number) => CARD.x + 120 + j * 190;
const CARD_NOTE_Y = 410;
const RAIL_NOTE_X = [640, 920];
// the ribbon
const RIB_W = 480;
const RIB_H = 84;
type Rib = { x: number; y: number; s: number };
const RIB_A: Rib = { x: 640, y: 250, s: 1.45 }; // after the gate, large
const RIB_B: Rib = { x: 640, y: 160, s: 1 }; // measured, and on its layer
const RIB_L6: Rib = { x: 500, y: 214, s: 0.9 }; // waiting on the timeline
const ribCellX = (r: Rib, k: number) => r.x + (-RIB_W / 2 + 56 + 62 * k) * r.s;
const ribNoteX = (r: Rib, j: number) => r.x + (-RIB_W / 2 + 360 + 45 * j) * r.s;
const lerpRib = (a: Rib, b: Rib, u: number): Rib => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });
// the cost bars (to scale: 0.4 px a token)
const TOK = 0.42;
const BAR_X = 300;
// line 6: timeline and speech model
const TL_X0 = 160;
const TL_X1 = 960;
const TL_Y = 330;
const CONF_X = 900;
const SPK = { x: 1140, y: 300 };
// line 7: the path back
const STOPS = [
  { x: 180, label: 'unfinished speech' },
  { x: 410, label: 'early wager' },
  { x: 640, label: 'factual funnel' },
  { x: 870, label: 'affect graph' },
  { x: 1100, label: 'five memories' },
];
const STOP_Y = 270;
// line 8: the silence
const F_X0 = 300;
const F_X1 = 950;
const fx = (ms: number) => F_X0 + (ms / 500) * (F_X1 - F_X0);
const F_Y = 300;
const WAVE_XS = Array.from({ length: 30 }, (_, i) => 60 + i * 7);
const WAVE_HS = waveHeights([{ word: 'q', x0: 54, x1: 270 }], WAVE_XS, 5);

const T = {
  classified: voice.on(0, 'classified'),
  separate: voice.on(0, 'run'),
  ranks: voice.on(1, 'ranks'),
  follows: voice.on(1, 'follows'),
  persona: voice.on(1, 'persona'),
  emotional: voice.on(1, 'emotional'),
  builder: voice.on(2, 'reply'),
  oneSec: voice.on(2, 'one labelled'),
  rightB: voice.on(2, 'right'),
  persona2: voice.on(2, 'persona'),
  emotion2: voice.on(2, 'emotion'),
  how: voice.on(2, 'how'),
  gate: voice.on(3, 'top-five'),
  compact: voice.on(3, 'compact'),
  speech: voice.on(3, 'speech'),
  paper: voice.on(4, 'paper'),
  n430: voice.on(4, 'four hundred'),
  n134: voice.on(4, 'one hundred thirty-four'),
  upper: voice.on(5, 'upper'),
  routing: voice.on(5, 'routing'),
  lower: voice.on(5, 'lower'),
  replaceable: voice.on(5, 'replaceable'),
  ready: voice.on(6, 'ready'),
  gets: voice.on(6, 'gets'),
  confirmed: voice.on(6, 'confirmed'),
  speech6: voice.on(6, 'speech'),
  carrying: voice.on(6, 'carrying'),
  what: voice.on(6, 'what'),
  why: voice.on(6, 'why'),
  follow: voice.on(7, 'Follow'),
  s0: voice.on(7, 'unfinished'),
  s1: voice.on(7, 'early'),
  s2: voice.on(7, 'factual'),
  s3: voice.on(7, 'affect'),
  s4: voice.on(7, 'five'),
  hides: voice.on(8, 'hides'),
  remember: voice.on(8, 'remember'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v: number) => tl.channel<number>(k, v);
  const tw = (c: ReturnType<typeof ch>, to: number, at: number, dur: number, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });
  const life = ch('life', 0);
  tw(life, D, 0, D, ease.linear);

  // line 0: the rails
  const open = ch('open', 0);
  tw(open, 1, 0, 0.5);
  const q = ch('q', 0);
  tw(q, 1, 0.1, 0.5);
  const rails = ch('rails', 0);
  tw(rails, 1, T.classified - 0.05, 1.0, ease.draw);
  const railTags = ch('railTags', 0);
  tw(railTags, 1, T.classified + 0.6, 0.4);
  tw(railTags, 0, T.builder - 0.1, 0.4, ease.move);
  const pulse = ch('pulse', 0);
  tw(pulse, 1, T.separate - 0.05, 1.6, ease.linear);
  tw(pulse, 2, T.ranks + 0.2, 1.6, ease.linear);
  const sameTag = ch('sameTag', 0);
  tw(sameTag, 1, T.separate - 0.05, 0.4);
  tw(sameTag, 0, T.follows - 0.3, 0.4, ease.move);
  // line 1
  const rank = ch('rank', 0);
  tw(rank, 1, T.ranks - 0.05, 1.1, ease.move);
  const arrow = ch('arrow', 0);
  tw(arrow, 1, T.follows - 0.05, 0.9, ease.draw);
  const chipP = ch('chipP', 0);
  tw(chipP, 1, T.persona - 0.05, 0.6, ease.move);
  const chipE = ch('chipE', 0);
  tw(chipE, 1, T.emotional - 0.05, 0.6, ease.move);
  // line 2: into the card
  const card = ch('card', 0);
  tw(card, 1, T.builder - 0.05, 0.7);
  const pour = ch('pour', 0);
  tw(pour, 1, T.builder + 0.3, 1.4, ease.move);
  const sec1 = ch('sec1', 0);
  tw(sec1, 1, T.oneSec - 0.05, 0.4);
  const sec2 = ch('sec2', 0);
  tw(sec2, 1, T.rightB - 0.05, 0.4);
  const note2 = ch('note2', 0);
  tw(note2, 1, T.how - 0.05, 0.5, ease.pop);
  const railOut = ch('railOut', 0);
  tw(railOut, 1, T.gate - 0.3, 0.6, ease.move);
  // line 3: the gate
  const gate = ch('gate', 0);
  tw(gate, 1, T.gate - 0.05, 0.6);
  tw(gate, 0, voice.end(3) + 0.3, 0.5, ease.move);
  const squeeze = ch('squeeze', 0);
  tw(squeeze, 1, T.gate + 0.4, 1.3, ease.move);
  const drop = ch('drop', 0);
  tw(drop, 1, T.gate + 0.3, 1.0, ease.move);
  const cost = ch('cost', 0);
  tw(cost, 1, T.compact - 0.05, 0.45);
  tw(cost, 0, voice.at(4) + 1.2, 0.4, ease.move);
  const ribTag = ch('ribTag', 0);
  tw(ribTag, 1, T.compact - 0.05, 0.45);
  tw(ribTag, 0, T.upper - 0.3, 0.4, ease.move);
  // line 4: the measures
  const bars = ch('bars', 0);
  tw(bars, 1, T.paper - 0.05, 0.8, ease.move);
  const b430 = ch('b430', 0);
  tw(b430, 1, T.n430 - 0.05, 0.9, ease.move);
  const b1899 = ch('b1899', 0);
  tw(b1899, 1, T.n430 + 0.9, 1.1, ease.move);
  const ratio = ch('ratio', 0);
  tw(ratio, 1, T.n430 + 2.0, 0.5);
  const watch = ch('watch', 0);
  tw(watch, 1, T.n134 - 0.05, 0.5, ease.pop);
  const score = ch('score', 0);
  tw(score, 1, T.n134 + 1.0, 0.5);
  const up = ch('up', 0);
  tw(up, 1, T.paper - 0.3, 1.0, ease.move);
  const barsOut = ch('barsOut', 0);
  tw(barsOut, 1, voice.end(4) + 0.05, 0.45, ease.move);
  const badge = ch('badge', 0);
  tw(badge, 1, voice.end(4) + 0.4, 0.5);
  tw(badge, 0, T.ready - 0.4, 0.4, ease.move);
  // line 5: two layers
  const slabs = ch('slabs', 0);
  tw(slabs, 1, T.upper - 0.05, 0.7, ease.move);
  const lowerIn = ch('lowerIn', 0);
  tw(lowerIn, 1, T.lower - 0.4, 0.7, ease.move);
  const swap = ch('swap', 0);
  tw(swap, 1, T.replaceable - 0.05, 1.1, ease.move);
  const result = ch('result', 0);
  tw(result, 1, T.replaceable + 0.8, 0.5);
  const slabsOut = ch('slabsOut', 0);
  tw(slabsOut, 1, voice.at(6) - 0.2, 0.7, ease.move);
  // line 6: hand-over
  const toTl = ch('toTl', 0);
  tw(toTl, 1, voice.at(6) - 0.2, 1.0, ease.move);
  const timeline = ch('timeline', 0);
  tw(timeline, 1, voice.at(6), 0.9, ease.draw);
  const tlFill = ch('tlFill', 0);
  tw(tlFill, 1, voice.at(6) + 0.6, T.confirmed - (voice.at(6) + 0.6), ease.linear);
  const spk = ch('spk', 0);
  tw(spk, 1, T.speech6 - 0.05, 0.5, ease.pop);
  const readyL = ch('readyL', 0);
  tw(readyL, 1, T.ready - 0.05, 0.5, ease.pop);
  const turn = ch('turn', 0);
  tw(turn, 1, T.confirmed - 0.25, 0.5, ease.enter);
  const snap = ch('snap', 0);
  tw(snap, 1, T.confirmed + 0.35, 0.45, ease.move);
  const travel = ch('travel', 0);
  tw(travel, 1, T.carrying - 0.05, 1.0, ease.move);
  const handTag = ch('handTag', 0);
  tw(handTag, 1, T.confirmed - 0.05, 0.4);
  const whatTag = ch('whatTag', 0);
  tw(whatTag, 1, T.what - 0.05, 0.4);
  const whyTag = ch('whyTag', 0);
  tw(whyTag, 1, T.why - 0.05, 0.4);
  const talk = ch('talk', 0);
  tw(talk, 1, T.carrying + 0.9, 0.6);
  const l6Out = ch('l6Out', 0);
  tw(l6Out, 1, T.follow - 0.3, 0.6, ease.move);
  // line 7: the path back
  const path = ch('path', 0);
  tw(path, 1, T.follow - 0.05, 0.9, ease.draw);
  const lit = ch('lit', 0);
  [T.s0, T.s1, T.s2, T.s3, T.s4].forEach((at, i) => tw(lit, i + 1, at - 0.1, 0.5, ease.move));
  const pathOut = ch('pathOut', 0);
  tw(pathOut, 1, voice.at(8) - 0.3, 0.9, ease.move);
  // line 8: the silence it hides in
  const fin = ch('fin', 0);
  tw(fin, 1, voice.at(8) - 0.1, 1.0, ease.move);
  const finFill = ch('finFill', 0);
  tw(finFill, 1, voice.at(8) + 0.3, T.hides + 0.8 - (voice.at(8) + 0.3), ease.linear);
  const finSearch = ch('finSearch', 0);
  tw(finSearch, 1, T.hides - 0.05, 1.2, ease.linear);
  const quiet = ch('quiet', 0);
  tw(quiet, 1, T.hides - 0.05, 0.8, ease.move);
  const fitsTag = ch('fitsTag', 0);
  tw(fitsTag, 1, T.hides + 1.2, 0.45);
  const answer = ch('answer', 0);
  tw(answer, 1, T.remember - 0.05, 0.8, ease.move);
  const slowTag = ch('slowTag', 0);
  tw(slowTag, 1, T.remember + 0.6, 0.45);

  return {
    tl, life, up, tlFill, spk, open, q, rails, railTags, pulse, sameTag, rank, arrow, chipP, chipE, card, pour, sec1, sec2, note2, railOut,
    gate, squeeze, drop, cost, ribTag, bars, b430, b1899, ratio, watch, score, barsOut, badge, slabs, lowerIn, swap,
    result, slabsOut, toTl, timeline, readyL, turn, snap, travel, handTag, whatTag, whyTag, talk, l6Out, path, lit,
    pathOut, fin, finFill, finSearch, quiet, fitsTag, answer, slowTag,
  };
}
const scene = buildScene();
type Scene = typeof scene;

/** the reply ribbon: a blue section of up to five memory cells and an orange section of notes */
function RibbonBody({ r, opacity = 1, glow = 0 }: { r: Rib; opacity?: number; glow?: number }) {
  if (opacity <= 0.002) return null;
  const w = RIB_W * r.s;
  const h = RIB_H * r.s;
  const x0 = r.x - w / 2;
  const split = x0 + 330 * r.s;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x0 - 14} y={r.y - h / 2 - 14} width={w + 28} height={h + 28} rx={(h + 28) / 2} fill={GREEN_LIT} opacity={0.12 * glow} />}
      <rect x={x0} y={r.y - h / 2 + 6 * r.s} width={w} height={h} rx={h / 2} fill="#000000" opacity={0.45} />
      <rect x={x0} y={r.y - h / 2} width={split - x0 + h / 2} height={h} rx={h / 2} fill={mix(BLUE, '#0d1321', 0.55)} stroke={BLUE_LIT} strokeWidth={2.5} />
      <rect x={split} y={r.y - h / 2} width={x0 + w - split} height={h} rx={h / 2} fill={mix(ORANGE, '#0d1321', 0.6)} stroke={ORANGE_LIT} strokeWidth={2.5} />
      <rect x={split - 2} y={r.y - h / 2 + 1.5} width={h / 2 + 4} height={h - 3} fill={mix(ORANGE, '#0d1321', 0.6)} />
      <line x1={split} y1={r.y - h / 2 + 6} x2={split} y2={r.y + h / 2 - 6} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} />
    </g>
  );
}
function NoteDot({ x, y, r, opacity = 1 }: { x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={ORANGE} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#ffffff" opacity={0.4} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const rails = g('rails');
  const railOut = g('railOut');
  const pour = smooth(g('pour'));
  const rank = smooth(g('rank'));
  const squeeze = smooth(g('squeeze'));
  const drop = smooth(g('drop'));
  const up = smooth(g('up'));
  const toTl = smooth(g('toTl'));
  const snap = smooth(g('snap'));
  const travel = smooth(g('travel'));
  const l6Out = g('l6Out');
  const turnU = g('turn');

  // where the ribbon is now
  const ribOnTok: Rib = { x: CONF_X, y: TL_Y - 84, s: 0.6 };
  const ribAtSpk: Rib = { x: SPK.x - 24, y: SPK.y - 128, s: 0.45 };
  let rib = lerpRib(RIB_A, RIB_B, up);
  rib = lerpRib(rib, RIB_L6, toTl);
  rib = lerpRib(rib, ribOnTok, snap);
  rib = lerpRib(rib, ribAtSpk, travel);
  const ribOp = squeeze * (1 - l6Out);

  // fact cells: rail → ranked → card → ribbon (top five) or left out
  const facts = SCORES.map((sc, i) => {
    const k = RANK[i];
    const xr = lerp(railX(i), railX(k), rank);
    let x = lerp(xr, cardCellX(k), pour);
    let y = lerp(RAIL_TOP, CARD_CELL_Y, pour);
    let size = lerp(50, 58, pour);
    let op = g('open');
    if (k < 5) {
      x = lerp(x, ribCellX(rib, k), squeeze);
      y = lerp(y, rib.y, squeeze);
      size = lerp(size, 54 * rib.s, squeeze);
      op *= 1 - l6Out;
    } else {
      x = lerp(x, 520 + (k - 5) * 80, drop);
      y = lerp(y, 420, drop);
      op *= lerp(1, 0.6, drop) * (1 - g('cost') * 0 - (s.t > T.paper ? clamp01((s.t - T.paper) / 0.4) : 0));
    }
    return { i, k, x, y, size, op, sc };
  });

  // notes: circles on the rail → chips → card → ribbon dots
  const chipU = [smooth(g('chipP')), smooth(g('chipE'))];
  const noteEls = NOTES.map((n, j) => {
    const x0 = j < 2 ? RAIL_NOTE_X[j] : cardNoteX(2);
    const x1 = lerp(x0, cardNoteX(j), pour);
    const y1 = lerp(j < 2 ? RAIL_BOT : CARD_NOTE_Y, CARD_NOTE_Y, pour);
    return {
      n,
      j,
      x: lerp(x1, ribNoteX(rib, j), squeeze),
      y: lerp(y1, rib.y, squeeze),
      chip: j < 2 ? chipU[j] : 1,
      op: j < 2 ? g('open') : g('note2'),
    };
  });

  const cardOp = g('card') * (1 - squeeze);
  const railsOp = rails * (1 - railOut);
  const bars = g('bars') * (1 - g('barsOut'));
  const slabs = g('slabs') * (1 - g('slabsOut'));
  const fin = smooth(g('fin'));

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── line 0–2: the query and two rails ──────────────────────── */}
      {g('q') * (1 - railOut) > 0.01 && (
        <g opacity={g('q') * (1 - railOut)}>
          <rect x={40} y={284} width={268} height={52} rx={26} fill="#1c2436" stroke={QUESTION} strokeOpacity={0.7} strokeWidth={2} />
          <Txt x={174} y={319} size={25} color={QUESTION}>“the café yesterday…”</Txt>
          <circle cx={174} cy={310} r={150} fill={QUESTION} opacity={0.08 * bump(s.t, T.classified + 0.2, 0.5)} />
        </g>
      )}
      {railsOp > 0.01 && (
        <g opacity={railsOp}>
          {[
            { y: RAIL_TOP, c: BLUE, lit: BLUE_LIT },
            { y: RAIL_BOT, c: ORANGE, lit: ORANGE_LIT },
          ].map(({ y, c, lit }, ri) => {
            const x1 = lerp(RAIL_X0, RAIL_X1, clamp01(rails * 1.4 - 0.2));
            const xEnd = lerp(x1, CARD.x, pour);
            const yEnd = lerp(y, ri === 0 ? CARD_CELL_Y : CARD_NOTE_Y, pour);
            const p = g('pulse') % 1;
            const pulseOn = g('pulse') > 0 && g('pulse') < 2 && p > 0.001;
            return (
              <g key={ri}>
                <path d={`M 308 310 C 330 310, 320 ${y}, ${RAIL_X0} ${y}`} fill="none" stroke={c} strokeWidth={6} strokeOpacity={clamp01(rails * 3)} />
                <path d={`M ${RAIL_X0} ${y} C ${lerp(RAIL_X0, xEnd, 0.6)} ${y}, ${lerp(RAIL_X0, xEnd, 0.6)} ${yEnd}, ${xEnd} ${yEnd}`} fill="none" stroke={c} strokeWidth={8} strokeLinecap="round" />
                {pulseOn && (
                  <g>
                    <circle cx={lerp(RAIL_X0, xEnd, p)} cy={y} r={26} fill={lit} opacity={0.2} />
                    <circle cx={lerp(RAIL_X0, xEnd, p)} cy={y} r={10} fill="#ffffff" />
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={RAIL_X0} y={RAIL_TOP - 52} size={28} anchor="start" color={BLUE_LIT} opacity={g('railTags')}>facts rail</Txt>
          <Txt x={RAIL_X0} y={RAIL_BOT + 82} size={28} anchor="start" color={ORANGE_LIT} opacity={g('railTags')}>feelings rail</Txt>
          <Txt x={780} y={320} size={28} color={TEXT} opacity={g('sameTag')}>run at the same time</Txt>
        </g>
      )}
      <ExampleTag x={1220} y={70} anchor="end" text="made-up examples" opacity={g('open') * (1 - squeeze)} />
      {/* the activated entity, followed down to the feelings rail */}
      {g('arrow') > 0.01 && railsOp > 0.01 && (
        <g opacity={railsOp * (1 - pour)}>
          {(() => {
            const cx0 = railX(RANK[CAFE_I]);
            const u = g('arrow');
            const x2 = lerp(cx0, RAIL_NOTE_X[1] - 60, u);
            const y2 = lerp(RAIL_TOP + 36, RAIL_BOT - 60, u);
            return (
              <g>
                <path d={`M ${cx0} ${RAIL_TOP + 36} Q ${cx0 + 20} ${(RAIL_TOP + RAIL_BOT) / 2} ${x2} ${y2}`} fill="none" stroke={BLUE_LIT} strokeWidth={4} strokeLinecap="round" />
                {u > 0.9 && <path d={`M ${x2 - 12} ${y2 - 10} L ${x2} ${y2} L ${x2 + 10} ${y2 - 12}`} fill="none" stroke={BLUE_LIT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
                <Txt x={cx0 - 24} y={(RAIL_TOP + RAIL_BOT) / 2 + 8} size={24} anchor="end" color={BLUE_LIT} opacity={clamp01(u * 2 - 0.6)}>activated entity</Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 2: the reply card ─────────────────────────────────── */}
      {cardOp > 0.01 && (
        <g opacity={cardOp}>
          <rect x={CARD.x} y={CARD.y + 6} width={CARD.w} height={CARD.h} rx={26} fill="#000000" opacity={0.4} />
          <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={26} fill="#121a2a" stroke={TEXT} strokeOpacity={0.35} strokeWidth={2} />
          <rect x={CARD.x + 14} y={CARD.y + 14} width={CARD.w - 28} height={176} rx={18} fill={mix(BLUE, '#0d1321', 0.7)} stroke={BLUE_LIT} strokeOpacity={0.8 * g('sec1')} strokeWidth={2} />
          <rect x={CARD.x + 14} y={CARD.y + 204} width={CARD.w - 28} height={182} rx={18} fill={mix(ORANGE, '#0d1321', 0.75)} stroke={ORANGE_LIT} strokeOpacity={0.8 * g('sec2')} strokeWidth={2} />
          <Txt x={CARD.x + 38} y={CARD.y + 60} size={28} anchor="start" color={BLUE_LIT} weight={700} opacity={g('sec1')}>1 · what they remember</Txt>
          <Txt x={CARD.x + 38} y={CARD.y + 252} size={28} anchor="start" color={ORANGE_LIT} weight={700} opacity={g('sec2')}>2 · how to speak to them</Txt>
          <Txt x={CARD.x + CARD.w / 2} y={CARD.y - 18} size={28} weight={700} opacity={g('card')}>reply context</Txt>
        </g>
      )}

      {/* ── line 3: the gate ───────────────────────────────────────── */}
      {g('gate') > 0.01 && (
        <g opacity={g('gate')}>
          {(() => {
            const top = lerp(CARD.y - 12, RIB_A.y - (RIB_H * RIB_A.s) / 2 - 20, squeeze);
            const bot = lerp(CARD.y + CARD.h + 12, RIB_A.y + (RIB_H * RIB_A.s) / 2 + 20, squeeze);
            const x0 = lerp(CARD.x - 20, RIB_A.x - (RIB_W * RIB_A.s) / 2 - 30, squeeze);
            const x1 = lerp(CARD.x + CARD.w + 20, RIB_A.x + (RIB_W * RIB_A.s) / 2 + 30, squeeze);
            return (
              <g>
                <rect x={x0} y={top - 16} width={x1 - x0} height={16} rx={8} fill={GREEN_LIT} />
                <rect x={x0} y={bot} width={x1 - x0} height={16} rx={8} fill={GREEN_LIT} />
                <Txt x={(x0 + x1) / 2} y={top - 34} size={40} weight={800} color={GREEN_LIT}>top 5</Txt>
              </g>
            );
          })()}
        </g>
      )}
      {/* the ribbon */}
      <RibbonBody r={rib} opacity={ribOp} glow={g('readyL') * (1 - travel)} />
      <Txt x={RIB_A.x} y={RIB_A.y - (RIB_H * RIB_A.s) / 2 - 30} size={28} color={TEXT} opacity={g('ribTag') * (1 - g('gate')) * (1 - up)}>the ribbon: five memories + notes</Txt>
      <Txt x={640} y={505} size={28} color={RED} weight={600} opacity={g('cost') * (1 - up)}>cost: a relevant memory may be left out</Txt>

      {/* cells and notes */}
      {facts.map(({ i, k, x, y, size, op, sc }) => {
        const isCafe = i === CAFE_I;
        const pick = k < 5 ? squeeze : 0;
        return (
          <g key={i}>
            <MemCell uid={UID} x={x} y={y} size={size} tone={isCafe ? 'blue' : 'teal'} toTone="green" u={pick} opacity={op} glow={0.3 * bump(g('pulse') % 1, (x - RAIL_X0) / (RAIL_X1 - RAIL_X0), 0.08) * (1 - pour)} />
            {railsOp > 0.01 && pour < 0.99 && (
              <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={10} fill="#ffffff" opacity={railsOp * rank * sc * 0.3 * (1 - pour)} />
            )}
            {isCafe && <Txt x={x} y={y - size / 2 - 14} size={24} color={BLUE_LIT} weight={700} opacity={op * (1 - pour)}>café</Txt>}
            {k >= 5 && drop > 0.01 && (
              <rect x={x - size / 2 - 6} y={y - size / 2 - 6} width={size + 12} height={size + 12} rx={14} fill="none" stroke={RED} strokeWidth={3} strokeDasharray="7 6" opacity={op * drop} />
            )}
          </g>
        );
      })}
      {noteEls.map(({ n, j, x, y, chip, op }) => {
        if (op <= 0.01) return null;
        const onRail = j < 2 && pour < 0.01 && chip < 0.5;
        const w = j < 2 ? lerp(240, 180, pour) : 180;
        const chipIn = j < 2 ? clamp01((chip - 0.5) * 2) : 1;
        const toDot = squeeze;
        return (
          <g key={j} opacity={op * (1 - l6Out)}>
            {onRail ? (
              <g>
                <Node uid={UID} x={x} y={y} r={Math.max(4, 46 * (1 - chip * 2))} />
                <Txt x={x} y={y + 78} size={24} opacity={1 - chip * 2}>{n.sub}</Txt>
              </g>
            ) : toDot < 0.6 ? (
              <g opacity={1 - toDot / 0.6} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * chipIn})`}>
                <rect x={-w / 2} y={-32} width={w} height={64} rx={32} fill={mix(ORANGE, '#0d1321', 0.35)} stroke={ORANGE_LIT} strokeWidth={2} />
                <Txt x={0} y={n.sub && pour < 0.5 ? -3 : 9} size={pour > 0.5 || !n.sub ? 24 : 26} weight={700} color="#fff3e6" halo={false}>{n.t}</Txt>
                {n.sub && <Txt x={0} y={22} size={20} weight={500} color={ORANGE_LIT} halo={false} opacity={1 - pour * 2}>{n.sub}</Txt>}
              </g>
            ) : null}
            {toDot > 0.4 && <NoteDot x={x} y={y} r={15 * rib.s} opacity={clamp01((toDot - 0.4) / 0.4)} />}
          </g>
        );
      })}

      {/* ── line 4: what the ribbon costs ──────────────────────────── */}
      {bars > 0.01 && (
        <g opacity={bars}>
          <Txt x={BAR_X - 18} y={312} size={30} anchor="end" color={GREEN_LIT} weight={700}>VoiceMem</Txt>
          <rect x={BAR_X} y={280} width={Math.max(1, 430 * TOK * smooth(g('b430')))} height={46} rx={8} fill={GREEN} />
          <Txt x={BAR_X + 430 * TOK + 18} y={314} size={32} anchor="start" weight={800} opacity={g('b430')}>430 tokens</Txt>
          <Stopwatch x={BAR_X + 430 * TOK + 222} y={302} r={22} hand={life * 0.6} color={GREEN_LIT} opacity={g('watch')} />
          <Txt x={BAR_X + 430 * TOK + 256} y={316} size={40} anchor="start" weight={800} color={GREEN_LIT} opacity={g('watch')}>134 ms</Txt>
          <g opacity={g('b1899') > 0 ? 1 : 0}>
            <Txt x={BAR_X - 18} y={402} size={30} anchor="end" color={TEXT} weight={700}>EverMemOS</Txt>
            <Txt x={BAR_X - 18} y={430} size={22} anchor="end" color={MUTED}>strongest baseline</Txt>
            <rect x={BAR_X} y={370} width={Math.max(1, 1899 * TOK * smooth(g('b1899')))} height={46} rx={8} fill={GREY} />
          </g>
          <Txt x={BAR_X + 1899 * TOK - 16} y={404} size={30} anchor="end" weight={800} color="#f2f5fa" halo={false} opacity={clamp01(g('b1899') * 2 - 1)}>1,899 tokens</Txt>
          <Txt x={BAR_X + 1899 * TOK} y={356} size={26} anchor="end" color={TEXT} opacity={g('ratio')}>1,899 ÷ 430 = 4.4 times more</Txt>
          <Txt x={BAR_X} y={474} size={24} anchor="start" color={MUTED} opacity={g('score')}>score on LoCoMo, a memory test: 91.2 vs 83.13</Txt>
        </g>
      )}
      <Txt x={RIB_B.x} y={RIB_B.y + RIB_H / 2 + 64} size={28} weight={700} color={GREEN_LIT} opacity={g('badge')}>430 tokens · 134 ms</Txt>

      {/* ── line 5: an upper layer over a swappable engine ─────────── */}
      {slabs > 0.01 && (
        <g opacity={slabs}>
          <rect x={330} y={RIB_B.y - 74} width={620} height={148} rx={26} fill={TEXT} opacity={0.06} />
          <rect x={330} y={RIB_B.y - 74} width={620} height={148} rx={26} fill="none" stroke={TEXT} strokeOpacity={0.35} strokeWidth={2} />
          <Txt x={975} y={RIB_B.y - 6} size={30} anchor="start" weight={700}>upper layer</Txt>
          <Txt x={975} y={RIB_B.y + 28} size={24} anchor="start" color={MUTED} opacity={clamp01((s.t - T.routing + 0.1) * 3)}>routing + streaming</Txt>
          <g>
            {[0, 1].map((k) => {
              const sw = smooth(g('swap'));
              const inU = smooth(g('lowerIn'));
              const x = k === 0 ? lerp(330, 330, inU) : lerp(1400, 330, sw);
              const y = k === 0 ? lerp(470, 300, inU) + 120 * sw : 300;
              const op = k === 0 ? inU * clamp01(1 - sw * 2.2) : sw;
              if (op <= 0.01) return null;
              const c = k === 0 ? '#3a4a66' : '#4d3a66';
              return (
                <g key={k} opacity={op}>
                  <rect x={x} y={y + 14} width={620} height={70} rx={14} fill={mix(c, '#000000', 0.5)} />
                  <rect x={x} y={y} width={620} height={70} rx={14} fill={c} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2} />
                  <Txt x={x + 310} y={y + 45} size={30} weight={700} halo={false} color="#f0f4fa">{k === 0 ? 'memory engine' : 'Mem0 (another engine)'}</Txt>
                </g>
              );
            })}
          </g>
          <Txt x={975} y={330} size={30} anchor="start" weight={700} opacity={g('lowerIn')}>lower engine</Txt>
          <Txt x={975} y={364} size={24} anchor="start" color={MUTED} opacity={g('swap')}>swap it</Txt>
          <Txt x={640} y={460} size={28} color={GREEN_LIT} weight={700} opacity={g('result')}>Mem0 alone 61.68 → with the index 91.20</Txt>
        </g>
      )}

      {/* ── line 6: ready at confirm, handed over with the turn ──────── */}
      {g('timeline') > 0.01 && (
        <g opacity={g('timeline') * (1 - l6Out)}>
          <rect x={TL_X0} y={TL_Y - 18} width={(TL_X1 - TL_X0) * g('timeline')} height={36} rx={18} fill="#1a2030" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} />
          <rect x={TL_X0 + 3} y={TL_Y - 15} width={Math.max(0, (CONF_X - TL_X0 - 3) * g('tlFill'))} height={30} rx={15} fill={`url(#${UID}-amber)`} />
          <line x1={CONF_X} y1={TL_Y - 40} x2={CONF_X} y2={TL_Y + 40} stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={clamp01(g('timeline') * 2 - 1)} />
          <Txt x={CONF_X} y={TL_Y + 76} size={28} weight={700} color={AMBER} opacity={clamp01(g('timeline') * 2 - 1)}>300 ms: confirm</Txt>
          <Txt x={TL_X0} y={TL_Y + 62} size={26} anchor="start" color={AMBER} opacity={clamp01(g('timeline') * 2 - 1)}>silence</Txt>
          {g('readyL') > 0.01 && (
            <g opacity={g('readyL') * (1 - travel)}>
              <circle cx={rib.x + (RIB_W * rib.s) / 2 + 26} cy={rib.y} r={12} fill={GREEN_LIT} />
              <circle cx={rib.x + (RIB_W * rib.s) / 2 + 26} cy={rib.y} r={24} fill={GREEN_LIT} opacity={0.2 + 0.1 * Math.sin(life * 5)} />
            </g>
          )}
          <Txt x={RIB_L6.x} y={RIB_L6.y - 62} size={28} color={GREEN_LIT} weight={700} opacity={g('readyL') * (1 - snap)}>ready at about confirm</Txt>
          <TurnToken x={lerp(CONF_X, SPK.x, travel)} y={lerp(lerp(TL_Y - 140, TL_Y - 40, turnU), SPK.y - 82, travel)} opacity={clamp01(turnU * 3)} />
          <Txt x={640} y={470} size={28} color={TEXT} opacity={g('handTag') * (1 - g('whatTag'))}>handed over with the confirmed turn</Txt>
          {g('whatTag') > 0.01 && (
            <text x={640} y={470} fontFamily={ui} fontSize={32} fontWeight={700} textAnchor="middle" opacity={g('whatTag')} stroke="rgba(6,9,16,0.85)" strokeWidth={4} paintOrder="stroke">
              <tspan fill={BLUE_LIT}>what happened</tspan>
              <tspan fill={TEXT} opacity={g('whyTag')}> + </tspan>
              <tspan fill={ORANGE_LIT} opacity={g('whyTag')}>why it matters</tspan>
            </text>
          )}
          <Speaker x={SPK.x} y={SPK.y} s={1.35} opacity={g('spk')} talk={g('talk') * (0.6 + 0.4 * Math.sin(life * 6))} />
          <Txt x={SPK.x} y={SPK.y + 102} size={28} opacity={g('spk')}>speech model</Txt>
        </g>
      )}

      {/* ── line 7: the path back ─────────────────────────────────── */}
      {g('path') > 0.01 && (
        <g opacity={g('path') * (1 - g('pathOut'))}>
          <line x1={STOPS[0].x} y1={STOP_Y} x2={lerp(STOPS[0].x, STOPS[4].x, g('path'))} y2={STOP_Y} stroke={MUTED} strokeOpacity={0.5} strokeWidth={3} strokeDasharray="8 8" />
          {g('lit') > 0.01 && (
            <line x1={STOPS[0].x} y1={STOP_Y} x2={lerp(STOPS[0].x, STOPS[4].x, clamp01((g('lit') - 1) / 4))} y2={STOP_Y} stroke={GREEN_LIT} strokeWidth={4} />
          )}
          {STOPS.map((st, i) => {
            const on = clamp01(g('lit') - i);
            const app = clamp01(g('path') * 5 - i);
            return (
              <g key={i} opacity={app}>
                <circle cx={st.x} cy={STOP_Y} r={84} fill="#121a2a" stroke={on > 0.5 ? GREEN_LIT : MUTED} strokeOpacity={0.35 + 0.55 * on} strokeWidth={3} />
                {on > 0.01 && <circle cx={st.x} cy={STOP_Y} r={100} fill={GREEN_LIT} opacity={0.08 * on} />}
                <g opacity={0.4 + 0.6 * on} transform={`translate(${st.x} ${STOP_Y}) scale(${1 + 0.12 * on}) translate(${-st.x} ${-STOP_Y})`}>
                  {i === 0 &&
                    Array.from({ length: 13 }, (_, b) => {
                      const h = (8 + 26 * Math.abs(Math.sin(b * 1.4 + 0.5))) * (1 + 0.15 * Math.sin(life * 6 + b) * on);
                      return <rect key={b} x={st.x - 42 + b * 7} y={STOP_Y - h} width={4} height={h * 2} rx={2} fill={QUESTION} />;
                    })}
                  {i === 1 && <Coin x={st.x} y={STOP_Y - 12} r={30} spin={on * 2} won />}
                  {i === 1 && <Txt x={st.x} y={STOP_Y + 48} size={22} color={AMBER} weight={700}>200 ms</Txt>}
                  {i === 2 &&
                    [60, 28, 5].map((n, b) => (
                      <rect key={b} x={st.x - n * 0.95} y={STOP_Y - 34 + b * 26} width={Math.max(4, n * 1.9)} height={18} rx={5} fill={[GREY, '#3fc9c4', GREEN_LIT][b]} />
                    ))}
                  {i === 3 && (
                    <g>
                      <line x1={st.x - 24} y1={STOP_Y} x2={st.x + 24} y2={STOP_Y} stroke={ORANGE_LIT} strokeWidth={3} strokeDasharray="5 5" />
                      <Node uid={UID} x={st.x - 30} y={STOP_Y} r={22} />
                      <Node uid={UID} x={st.x + 30} y={STOP_Y} r={22} />
                    </g>
                  )}
                  {i === 4 && (
                    <g>
                      <RibbonBody r={{ x: st.x, y: STOP_Y, s: 0.28 }} />
                      {[0, 1, 2, 3, 4].map((k) => (
                        <MemCell key={k} uid={UID} x={ribCellX({ x: st.x, y: STOP_Y, s: 0.28 }, k)} y={STOP_Y} size={15} tone="green" lines={false} />
                      ))}
                    </g>
                  )}
                </g>
                <Txt x={st.x} y={STOP_Y + 128} size={26} color={TEXT} weight={700} opacity={on}>{st.label}</Txt>
              </g>
            );
          })}
          <Txt x={640} y={110} size={28} color={TEXT}>the path back, five stops</Txt>
        </g>
      )}

      {/* ── line 8: retrieval hidden inside the silence ────────────── */}
      {fin > 0.01 && (
        <g opacity={fin}>
          {/* the person's wave, going quiet */}
          {WAVE_XS.map((x, i) => {
            const h = Math.max(1.5, WAVE_HS[i] * 90 * lerp(1, 0.16, g('quiet')) * (1 + 0.1 * Math.sin(life * 7 + i)));
            return <rect key={i} x={x - 2} y={F_Y - h} width={4} height={h * 2} rx={2} fill={QUESTION} opacity={0.9} />;
          })}
          {/* the silence, 0 to 500 ms */}
          <rect x={F_X0} y={F_Y - 30} width={F_X1 - F_X0} height={60} rx={30} fill="#1a2030" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} />
          <rect x={F_X0 + 3} y={F_Y - 27} width={Math.max(0, (F_X1 - F_X0 - 6) * g('finFill'))} height={54} rx={27} fill={`url(#${UID}-amber)`} />
          {[0, 100, 200, 300, 400, 500].map((ms) => (
            <line key={ms} x1={fx(ms)} x2={fx(ms)} y1={F_Y + 36} y2={F_Y + (ms % 500 === 0 ? 54 : 44)} stroke={AMBER} strokeOpacity={0.7} strokeWidth={2.5} />
          ))}
          <Txt x={F_X0} y={F_Y + 86} size={28} color={AMBER} weight={700}>0</Txt>
          <Txt x={F_X1} y={F_Y + 86} size={30} color={AMBER} weight={700}>500 ms</Txt>
          <Txt x={F_X1} y={F_Y + 120} size={24} anchor="end" color={TEXT}>usual VAD wait (paper)</Txt>
          {/* the search inside it: 200 → 334 ms */}
          <SearchBar uid={UID} x0={fx(200)} x1={fx(200 + 134 * g('finSearch'))} y={F_Y} h={30} opacity={clamp01(g('finSearch') * 8)} head={g('finSearch') < 0.99} />
          <Txt x={(fx(200) + fx(334)) / 2} y={F_Y - 50} size={30} weight={800} color={GREEN_LIT} opacity={g('finSearch')}>134 ms search</Txt>
          <Txt x={(fx(200) + fx(334)) / 2} y={F_Y + 86} size={26} color={TEXT} opacity={g('fitsTag')}>fits inside</Txt>
          {/* the ribbon above its search, then into the answer */}
          {(() => {
            const a = smooth(g('answer'));
            const r: Rib = { x: lerp((fx(200) + fx(334)) / 2, SPK.x - 24, a), y: lerp(F_Y - 132, SPK.y - 130, a), s: lerp(0.62, 0.45, a) };
            const show = clamp01((g('finSearch') - 0.9) * 10);
            return (
              <g opacity={show}>
                <RibbonBody r={r} glow={0.6} />
                {[0, 1, 2, 3, 4].map((k) => (
                  <MemCell key={k} uid={UID} x={ribCellX(r, k)} y={r.y} size={54 * r.s} tone="green" lines={false} />
                ))}
                {[0, 1, 2].map((j) => (
                  <NoteDot key={j} x={ribNoteX(r, j)} y={r.y} r={15 * r.s} />
                ))}
              </g>
            );
          })()}
          <Speaker x={SPK.x} y={F_Y} s={1.35} talk={g('answer') * (0.55 + 0.45 * Math.sin(life * 6))} />
          <Txt x={SPK.x} y={F_Y + 102} size={28}>speech model</Txt>
          <Txt x={640} y={480} size={26} color={MUTED} opacity={g('slowTag')}>a slow search adds to the pause</Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
