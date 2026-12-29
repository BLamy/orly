// Memory Before Silence, chapter 3: one made-up person's map of feelings. Two days at the same café become an emotion
// episode, the episode sinks into a layer of moments, and lasting nodes grow above it: an independent one, and a
// cross-entity one tied to the café from the fact store. Evidence feeds it, a session-end pass firms it, a transcript
// lights both, and the map ends as the two kinds of node.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CastDefs,
  ExampleTag,
  GREEN_LIT,
  Glow,
  MUTED,
  MemCell,
  Node,
  ORANGE,
  ORANGE_LIT,
  QUESTION,
  RED,
  Stopwatch,
  TEXT,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'memory-before-silence-3';
const D = voice.duration;

// ── layout ────────────────────────────────────────────────────────────────
const UP_Y = 235; // the lasting layer
const DIV_Y = 388; // the line between moments and lasting nodes
const PERSON = { x: 150, y: UP_Y };
const IND = { x: 400, y: UP_Y, r: 62 };
const SMALL = { x: 600, y: 185, r: 30 };
const CROSS = { x: 850, y: UP_Y, r: 56 };
const CAFE = { x: 1110, y: UP_Y, size: 84 };
const NEWT = { x: 620, y: 180, r: 24 };
const EPI = [
  { x: 380, y: 445 },
  { x: 560, y: 458 },
  { x: 720, y: 444 },
];
const FACTS = [
  { x: 790, y: 452 },
  { x: 850, y: 458 },
  { x: 910, y: 452 },
];
const FIN_L = { x: 420, y: 285, r: 108 };
const FIN_R = { x: 860, y: 285, r: 108 };
// the two days
const CARD_W = 380;
const CARD_H = 250;
const MON = { x: 160, y: 110 };
const FRI = { x: 740, y: 110 };
const EPC = { x: 300, y: 96, w: 680, h: 300 }; // the episode card
// the similarity scale
const SC_X0 = 880;
const SC_X1 = 1200;
const scx = (v: number) => SC_X0 + ((v - 0.92) / 0.06) * (SC_X1 - SC_X0);

const T = {
  same: voice.on(0, 'same'),
  different: voice.on(0, 'feels'),
  records: voice.on(1, 'records'),
  acoustic: voice.on(1, 'acoustic'),
  semantic: voice.on(1, 'semantic'),
  tied: voice.on(1, 'tied'),
  transient: voice.on(2, 'transient'),
  notAuto: voice.on(2, 'not'),
  separates: voice.on(2, 'separates'),
  ind: voice.on(3, 'Independent'),
  across: voice.on(3, 'across'),
  such: voice.on(3, 'such'),
  cross: voice.on(4, 'Cross-entity'),
  narrower: voice.on(4, 'narrower'),
  attached: voice.on(4, 'attached'),
  entity: voice.on(4, 'entity'),
  repeated: voice.on(5, 'Repeated'),
  record: voice.on(5, 'record'),
  one: voice.on(5, 'One'),
  ranks: voice.on(5, 'retrieval'),
  long: voice.on(6, 'Long-horizon'),
  consolidate: voice.on(6, 'consolidate'),
  retaining: voice.on(6, 'retaining'),
  links: voice.on(6, 'memory'),
  activates: voice.on(7, 'activates'),
  personLevel: voice.on(7, 'person-level'),
  feelings: voice.on(7, 'feelings'),
  result: voice.on(8, 'The'),
  two: voice.on(8, 'two'),
  who: voice.on(8, 'who'),
  how: voice.on(8, 'how'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v: number) => tl.channel<number>(k, v);
  const tw = (c: ReturnType<typeof ch>, to: number, at: number, dur: number, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });
  const life = ch('life', 0);
  tw(life, D, 0, D, ease.linear);

  // line 0: two days at the same café
  const mon = ch('mon', 0);
  tw(mon, 1, 0, 0.5);
  const fri = ch('fri', 0);
  tw(fri, 1, 0.25, 0.5);
  const facts = ch('facts', 0);
  tw(facts, 1, 0.35, 0.5);
  const mood = ch('mood', 0);
  tw(mood, 1, T.different - 0.1, 0.9, ease.move);
  const dayTag = ch('dayTag', 0);
  tw(dayTag, 1, T.same - 0.05, 0.4);
  // line 1: the Friday card becomes an episode
  const monOut = ch('monOut', 0);
  tw(monOut, 1, T.records - 0.4, 0.6, ease.move);
  const epi = ch('epi', 0);
  tw(epi, 1, T.records - 0.1, 1.0, ease.move);
  const heard = ch('heard', 0);
  tw(heard, 1, T.acoustic - 0.05, 0.45);
  const said = ch('said', 0);
  tw(said, 1, T.semantic - 0.05, 0.45);
  const string = ch('string', 0);
  tw(string, 1, T.tied - 0.05, 0.8, ease.draw);
  const epTag = ch('epTag', 0);
  tw(epTag, 1, T.records + 0.6, 0.4);
  tw(epTag, 0, T.transient - 0.4, 0.4, ease.move);
  // line 2: the card sinks into the layer of moments
  const sink = ch('sink', 0);
  tw(sink, 1, T.transient - 0.2, 1.1, ease.move);
  const more = ch('more', 0);
  tw(more, 1, T.transient + 0.9, 0.8);
  const mood2 = ch('mood2', 0);
  tw(mood2, 1, T.notAuto - 0.05, 0.5, ease.pop);
  tw(mood2, 0, T.ind - 0.3, 0.4, ease.move);
  const layers = ch('layers', 0);
  tw(layers, 1, T.separates - 0.05, 1.0, ease.draw);
  const person = ch('person', 0);
  tw(person, 1, T.ind - 0.3, 0.6);
  const personTag = ch('personTag', 0);
  tw(personTag, 1, T.ind - 0.3, 0.6);
  tw(personTag, 0, T.repeated - 0.3, 0.4, ease.move);
  const cafeTagOut = ch('cafeTagOut', 0);
  tw(cafeTagOut, 1, T.repeated - 0.3, 0.4, ease.move);
  // line 3: independent nodes
  const ind = ch('ind', 0);
  tw(ind, 1, T.ind - 0.05, 0.9, ease.pop);
  const indTag = ch('indTag', 0);
  tw(indTag, 1, voice.on(3, 'nodes') - 0.05, 0.4);
  tw(indTag, 0, T.cross - 0.3, 0.4, ease.move);
  const small = ch('small', 0);
  tw(small, 1, T.across - 0.05, 0.7, ease.pop);
  tw(small, 0, T.cross + 0.6, 0.5, ease.move);
  const slots = ch('slots', 0);
  tw(slots, 1, T.such - 0.05, 0.5);
  tw(slots, 0, T.cross + 0.6, 0.5, ease.move);
  // line 4: a cross-entity node, tied to the café
  const cross = ch('cross', 0);
  tw(cross, 1, T.cross - 0.05, 0.9, ease.pop);
  const crossTag = ch('crossTag', 0);
  tw(crossTag, 1, voice.on(4, 'nodes') - 0.05, 0.4);
  tw(crossTag, 0, T.repeated - 0.3, 0.4, ease.move);
  const cafe = ch('cafe', 0);
  tw(cafe, 1, T.narrower - 0.05, 0.9, ease.move);
  const tie = ch('tie', 0);
  tw(tie, 1, T.attached - 0.05, 0.7, ease.draw);
  const cafeTag = ch('cafeTag', 0);
  tw(cafeTag, 1, T.entity - 0.05, 0.4);
  // line 5: evidence
  const ev = ch('ev', 0);
  tw(ev, 1, T.repeated - 0.05, 1.8, ease.linear);
  const scale = ch('scale', 0);
  tw(scale, 1, T.record - 0.05, 0.6);
  tw(scale, 0, voice.end(5) + 1.0, 0.5, ease.move);
  const newt = ch('newt', 0);
  tw(newt, 1, T.one - 0.05, 1.0, ease.move);
  tw(newt, 2, T.long - 0.2, 0.5, ease.move);
  const oneTag = ch('oneTag', 0);
  tw(oneTag, 1, T.one - 0.05, 0.4);
  tw(oneTag, 0, T.ranks - 0.35, 0.35, ease.move);
  const rankTag = ch('rankTag', 0);
  tw(rankTag, 1, T.ranks - 0.05, 0.4);
  tw(rankTag, 0, T.long - 0.3, 0.4, ease.move);
  // line 6: the session-end pass
  const clock = ch('clock', 0);
  tw(clock, 1, T.long - 0.05, 2.4, ease.move);
  const sessTag = ch('sessTag', 0);
  tw(sessTag, 1, T.long - 0.05, 0.4);
  tw(sessTag, 0, T.retaining - 0.35, 0.35, ease.move);
  const firm = ch('firm', 0);
  tw(firm, 1, T.consolidate - 0.05, 1.0, ease.move);
  const mlinks = ch('mlinks', 0);
  tw(mlinks, 1, T.links - 0.3, 0.9, ease.draw);
  const keepTag = ch('keepTag', 0);
  tw(keepTag, 1, T.retaining - 0.05, 0.4);
  tw(keepTag, 0, T.activates - 0.4, 0.4, ease.move);
  // line 7: a transcript lights both
  const bubble = ch('bubble', 0);
  tw(bubble, 1, voice.at(7) - 0.05, 0.5);
  const beamA = ch('beamA', 0);
  tw(beamA, 1, T.personLevel - 0.05, 0.7, ease.draw);
  const beamB = ch('beamB', 0);
  tw(beamB, 1, T.feelings - 0.05, 1.2, ease.linear);
  const bothTag = ch('bothTag', 0);
  tw(bothTag, 1, T.feelings + 0.8, 0.4);
  // line 8: the two kinds
  const fin = ch('fin', 0);
  tw(fin, 1, T.result - 0.05, 1.3, ease.move);
  const twoTag = ch('twoTag', 0);
  tw(twoTag, 1, T.two - 0.05, 0.45);
  const whoTag = ch('whoTag', 0);
  tw(whoTag, 1, T.who - 0.05, 0.45);
  const howTag = ch('howTag', 0);
  tw(howTag, 1, T.how - 0.05, 0.45);

  return {
    tl, life, personTag, cafeTagOut, mon, fri, facts, mood, dayTag, monOut, epi, heard, said, string, epTag, sink, more, mood2, layers, person,
    ind, indTag, small, slots, cross, crossTag, cafe, tie, cafeTag, ev, scale, newt, oneTag, rankTag, clock, sessTag,
    firm, mlinks, keepTag, bubble, beamA, beamB, bothTag, fin, twoTag, whoTag, howTag,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ── small drawings used only here ─────────────────────────────────────────
function Face({ x, y, r, mood, opacity = 1 }: { x: number; y: number; r: number; mood: number; opacity?: number }) {
  // mood: +1 relaxed (smile, soft brows), −1 uneasy (frown, tight brows)
  if (opacity <= 0.002) return null;
  const m = mood;
  const mouthY = y + r * 0.38;
  const brow = -m * 0.22;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y + 4} r={r} fill="#000000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={mix('#f4d7b5', '#e8c39a', 0.4)} />
      <circle cx={x - r * 0.33} cy={y - r * 0.08} r={r * 0.09} fill="#2b1d12" />
      <circle cx={x + r * 0.33} cy={y - r * 0.08} r={r * 0.09} fill="#2b1d12" />
      <line x1={x - r * 0.5} y1={y - r * (0.33 + brow)} x2={x - r * 0.18} y2={y - r * (0.33 - brow)} stroke="#2b1d12" strokeWidth={r * 0.07} strokeLinecap="round" />
      <line x1={x + r * 0.18} y1={y - r * (0.33 - brow)} x2={x + r * 0.5} y2={y - r * (0.33 + brow)} stroke="#2b1d12" strokeWidth={r * 0.07} strokeLinecap="round" />
      <path d={`M ${x - r * 0.32} ${mouthY} Q ${x} ${mouthY + m * r * 0.3} ${x + r * 0.32} ${mouthY}`} fill="none" stroke="#2b1d12" strokeWidth={r * 0.08} strokeLinecap="round" />
    </g>
  );
}
function Cup({ x, y, s = 1, life }: { x: number; y: number; s?: number; life: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M ${-14 + i * 14} -40 q 6 -10 0 -20 q -6 -10 0 -20`}
          fill="none"
          stroke={TEXT}
          strokeOpacity={0.35 + 0.25 * Math.sin(life * 2 + i)}
          strokeWidth={3}
          strokeLinecap="round"
          transform={`translate(0 ${-((life * 6 + i * 3) % 6)})`}
        />
      ))}
      <path d="M -30 -30 L 30 -30 L 24 22 Q 22 32 12 32 L -12 32 Q -22 32 -24 22 Z" fill="#c98b5a" />
      <path d="M 28 -18 Q 48 -18 46 0 Q 44 16 24 14" fill="none" stroke="#c98b5a" strokeWidth={7} />
      <ellipse cx={0} cy={-30} rx={30} ry={6} fill="#5b3418" />
    </g>
  );
}
function Person({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={62} fill={QUESTION} opacity={0.08} />
      <circle cy={-18} r={22} fill={QUESTION} />
      <path d="M -40 42 Q -40 8 0 8 Q 40 8 40 42 Z" fill={QUESTION} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const bob = (i: number) => Math.sin(life * 1.3 + i * 1.7) * 3;
  const fin = smooth(g('fin'));
  const mapOp = 1 - fin; // what the last line clears away
  const epi = smooth(g('epi'));
  const sink = smooth(g('sink'));
  const mood = g('mood');
  const firm = g('firm');
  const glowA = g('beamA') > 0.95 ? 1 : 0;
  const beamB = g('beamB');
  const glowB = beamB > 0.98 ? 1 : 0;

  // the Friday card: day card → episode card → a dot among the moments
  const fx = lerp(FRI.x, EPC.x, epi);
  const fy = lerp(FRI.y, EPC.y, epi);
  const fw = lerp(CARD_W, EPC.w, epi);
  const fh = lerp(CARD_H, EPC.h, epi);
  const cardX = lerp(fx, EPI[0].x - 13, sink);
  const cardY = lerp(fy, EPI[0].y - 13, sink);
  const cardW = lerp(fw, 26, sink);
  const cardH = lerp(fh, 26, sink);
  const inner = 1 - clamp01(sink * 3);

  // nodes, which move to the last picture
  const ind = g('ind');
  const cross = g('cross');
  const indP = { x: lerp(IND.x, FIN_L.x, fin), y: lerp(IND.y + bob(0), FIN_L.y, fin), r: lerp(IND.r * ind, FIN_L.r, fin) };
  const crossR = CROSS.r * cross * (1 + 0.12 * firm);
  const crP = { x: lerp(CROSS.x, FIN_R.x, fin), y: lerp(CROSS.y + bob(1), FIN_R.y, fin), r: lerp(crossR, FIN_R.r, fin) };
  const cafeP = { x: lerp(CAFE.x, FIN_R.x + FIN_R.r + 52, fin), y: lerp(CAFE.y, FIN_R.y, fin), size: lerp(CAFE.size, 60, fin) };
  const cafeIn = smooth(g('cafe'));
  const cafeX = lerp(1340, cafeP.x, cafeIn);

  const ev = g('ev');
  const evDot = (i: number) => clamp01(ev * 3.6 - i * 1.15); // 0..1 flight of evidence dot i
  const record = [0, 1, 2].filter((i) => evDot(i) >= 1).length;
  const newt = g('newt');

  return (
    <g>
      <CastDefs uid={UID} />
      <ExampleTag x={60} y={52} text="a made-up person" opacity={g('mon') * (1 - g('fin') * 0)} />

      {/* ── line 0: two days, same café ─────────────────────────────── */}
      {g('monOut') < 0.999 && (
        <g opacity={g('mon') * (1 - g('monOut'))} transform={`translate(${-120 * g('monOut')} 0)`}>
          <rect x={MON.x} y={MON.y} width={CARD_W} height={CARD_H} rx={26} fill="#151c2b" stroke={BLUE_LIT} strokeOpacity={0.35} strokeWidth={2} />
          <Txt x={MON.x + 30} y={MON.y + 50} size={32} anchor="start" weight={700}>Monday</Txt>
          <Cup x={MON.x + 100} y={MON.y + 160} life={life} />
          <Face x={MON.x + 270} y={MON.y + 145} r={58} mood={lerp(0, 1, mood)} />
          <Txt x={MON.x + 270} y={MON.y + 234} size={28} color={GREEN_LIT} opacity={g('mood')}>relaxed</Txt>
        </g>
      )}
      {g('fri') > 0.01 && sink < 0.999 && (
        <g opacity={g('fri')}>
          <rect
            x={cardX}
            y={cardY}
            width={cardW}
            height={cardH}
            rx={lerp(26, 13, sink)}
            fill={mix('#151c2b', '#2a1a10', epi)}
            stroke={mix(BLUE_LIT, ORANGE, epi)}
            strokeOpacity={lerp(0.35, 1, epi)}
            strokeWidth={lerp(2, 4, epi)}
          />
          {inner > 0.01 && (
            <g opacity={inner}>
              <Txt x={fx + 30} y={fy + 50} size={32} anchor="start" weight={700} opacity={1 - epi}>Friday</Txt>
              <Txt x={fx + 30} y={fy + 52} size={32} anchor="start" weight={700} color={ORANGE_LIT} opacity={epi}>emotion episode</Txt>
              <g opacity={1 - epi}>
                <Cup x={fx + 100} y={fy + 160} life={life} />
              </g>
              <Face x={lerp(fx + 270, fx + 110, epi)} y={lerp(fy + 145, fy + 165, epi)} r={lerp(58, 64, epi)} mood={lerp(0, -1, mood)} />
              <Txt x={lerp(fx + 270, fx + 110, epi)} y={lerp(fy + 234, fy + 268, epi)} size={28} color={ORANGE_LIT} opacity={g('mood')}>uneasy</Txt>
              {/* the evidence */}
              <g opacity={g('heard')}>
                <g transform={`translate(${fx + 250} ${fy + 135})`}>
                  {Array.from({ length: 9 }, (_, i) => {
                    const h = 6 + 14 * Math.abs(Math.sin(i * 1.3 + life * 4));
                    return <rect key={i} x={i * 7} y={-h / 2} width={4} height={h} rx={2} fill={ORANGE_LIT} />;
                  })}
                </g>
                <Txt x={fx + 330} y={fy + 145} size={28} anchor="start">heard: tight voice</Txt>
              </g>
              <g opacity={g('said')}>
                <Txt x={fx + 262} y={fy + 210} size={34} anchor="start" color={ORANGE_LIT} weight={800}>“</Txt>
                <Txt x={fx + 288} y={fy + 207} size={28} anchor="start">said: “I guess it's fine”</Txt>
              </g>
            </g>
          )}
        </g>
      )}
      <Txt x={640} y={72} size={28} opacity={g('dayTag') * (1 - g('monOut'))}>same café, two different days</Txt>
      {/* the facts: one bar, the same under both days */}
      {g('facts') > 0.01 && g('monOut') < 0.999 && (
        <g opacity={g('facts') * (1 - g('monOut'))}>
          {[MON.x + CARD_W / 2, FRI.x + CARD_W / 2].map((x) => (
            <line key={x} x1={x} y1={MON.y + CARD_H} x2={x} y2={MON.y + CARD_H + 40} stroke={BLUE_LIT} strokeWidth={3} />
          ))}
          <rect x={MON.x + 60} y={MON.y + CARD_H + 40} width={FRI.x + CARD_W - MON.x - 120} height={52} rx={26} fill={BLUE} />
          <Txt x={640} y={MON.y + CARD_H + 75} size={28} color="#f2f7ff" weight={700} halo={false}>café: where they go for coffee</Txt>
          <Txt x={640} y={MON.y + CARD_H + 126} size={24} color={BLUE_LIT}>the facts: the same both days</Txt>
        </g>
      )}
      <Txt x={640} y={72} size={28} color={ORANGE_LIT} opacity={g('epTag')}>episode = one turn's feeling</Txt>
      {/* the string to its turn */}
      {g('string') > 0.01 && inner > 0.01 && (
        <g opacity={inner}>
          <path
            d={`M ${EPC.x + EPC.w} ${EPC.y + 210} C ${EPC.x + EPC.w + 50} ${EPC.y + 210}, ${1060} ${EPC.y + 270}, ${lerp(EPC.x + EPC.w, 1110, g('string'))} ${lerp(EPC.y + 210, EPC.y + 250, g('string'))}`}
            fill="none"
            stroke={ORANGE}
            strokeWidth={7}
            strokeLinecap="round"
          />
          <g opacity={clamp01(g('string') * 2 - 1)}>
            <rect x={1110 - 64} y={EPC.y + 230} width={128} height={44} rx={22} fill="#eef3fb" />
            <Txt x={1110} y={EPC.y + 261} size={26} weight={700} color="#0d1321" halo={false}>turn 12</Txt>
            <ExampleTag x={1110} y={EPC.y + 304} anchor="middle" text="made-up" />
          </g>
        </g>
      )}

      {/* ── the two layers ─────────────────────────────────────────── */}
      {g('layers') > 0.01 && (
        <g opacity={mapOp}>
          <line x1={60} y1={DIV_Y} x2={lerp(60, 1220, g('layers'))} y2={DIV_Y} stroke={MUTED} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="10 8" />
          <Txt x={60} y={DIV_Y - 18} size={26} anchor="start" color={ORANGE_LIT} opacity={clamp01(g('layers') * 2 - 1) * (1 - g('cross'))}>node: lasts</Txt>
          <Txt x={60} y={DIV_Y + 44} size={26} anchor="start" color={MUTED} opacity={clamp01(g('layers') * 2 - 1) * (1 - g('cross'))}>episode: one moment</Txt>
        </g>
      )}
      {/* episodes: the Friday one and two more */}
      {EPI.map((p, i) => {
        const op = i === 0 ? (sink > 0.98 ? 1 : 0) : g('more');
        if (op <= 0.01) return null;
        const f = smooth(evDot(i));
        if (f >= 1) return null;
        const x = lerp(p.x, CROSS.x, f);
        const y = lerp(p.y, CROSS.y, f) - Math.sin(f * Math.PI) * 50;
        return (
          <g key={i} opacity={op * mapOp}>
            <circle cx={x} cy={y} r={13 + 3 * bump(life % 4, 2, 2) * 0} fill="#2a1a10" stroke={ORANGE} strokeWidth={4} />
            <circle cx={x} cy={y} r={5} fill={ORANGE_LIT} />
          </g>
        );
      })}
      {/* a mood is not a personality */}
      {g('mood2') > 0.01 && (
        <g opacity={g('mood2')}>
          <rect x={640 - 250} y={200} width={500} height={70} rx={35} fill="#1b1410" stroke={ORANGE} strokeWidth={2} />
          <Txt x={640} y={246} size={34} weight={700} color={ORANGE_LIT}>a mood is not a personality</Txt>
        </g>
      )}

      {/* ── the person and their lasting nodes ──────────────────────── */}
      <g opacity={mapOp}>
        <Person x={PERSON.x} y={PERSON.y} opacity={g('person')} />
        <Txt x={PERSON.x} y={PERSON.y + 92} size={26} opacity={g('personTag')}>the person</Txt>
        {ind > 0.01 && <line x1={PERSON.x + 44} y1={PERSON.y} x2={IND.x - IND.r} y2={IND.y} stroke={QUESTION} strokeOpacity={0.4 * ind} strokeWidth={2.5} />}
        {g('small') > 0.01 && <line x1={PERSON.x + 40} y1={PERSON.y - 14} x2={SMALL.x - SMALL.r} y2={SMALL.y} stroke={QUESTION} strokeOpacity={0.35 * g('small')} strokeWidth={2} />}
        {cross > 0.01 && (
          <path d={`M ${PERSON.x + 40} ${PERSON.y + 20} Q ${(PERSON.x + CROSS.x) / 2} ${UP_Y + 130} ${CROSS.x - CROSS.r} ${CROSS.y + 10}`} fill="none" stroke={QUESTION} strokeOpacity={0.35 * cross} strokeWidth={2.5} />
        )}
        <Node uid={UID} x={SMALL.x} y={SMALL.y + bob(2)} r={SMALL.r * g('small')} opacity={g('small')} />
        <Txt x={SMALL.x} y={SMALL.y + SMALL.r + 34} size={24} opacity={g('small')}>short answers</Txt>
        {g('slots') > 0.01 && (
          <g opacity={g('slots')}>
            {[
              { t: 'expression style', x: 690, w: 210 },
              { t: 'way of thinking', x: 920, w: 200 },
            ].map(({ t, x, w }) => (

              <g key={t}>
                <rect x={x} y={262} width={w} height={40} rx={20} fill="#2a1a10" stroke={ORANGE} strokeWidth={2} />
                <Txt x={x + w / 2} y={290} size={22} color={ORANGE_LIT} halo={false}>{t}</Txt>
              </g>
            ))}
          </g>
        )}
      </g>
      <Txt x={640} y={72} size={28} color={ORANGE_LIT} opacity={g('indTag')}>independent node = true across topics</Txt>
      <Txt x={640} y={72} size={28} color={ORANGE_LIT} opacity={g('crossTag')}>cross-entity node = a feeling about one thing</Txt>

      {/* the tie to the café */}
      {g('tie') > 0.01 && (
        <line
          x1={crP.x + crP.r}
          y1={crP.y}
          x2={lerp(crP.x + crP.r, cafeX - cafeP.size / 2, g('tie'))}
          y2={lerp(crP.y, cafeP.y, g('tie'))}
          stroke={ORANGE}
          strokeWidth={lerp(9, 7, fin)}
          strokeLinecap="round"
        />
      )}
      {/* memory links (line 6) */}
      {g('mlinks') > 0.01 && (
        <g opacity={mapOp}>
          {FACTS.map((p, i) => {
            const u = clamp01(g('mlinks') * 1.4 - i * 0.15);
            return (
              <g key={i}>
                <line x1={CROSS.x} y1={CROSS.y + crossR} x2={lerp(CROSS.x, p.x, u)} y2={lerp(CROSS.y + crossR, p.y - 20, u)} stroke={BLUE_LIT} strokeWidth={2.5} />
                <MemCell uid={UID} x={p.x} y={p.y} size={40} tone="blue" opacity={clamp01(u * 2)} />
              </g>
            );
          })}
        </g>
      )}
      {/* the record under the cross-entity node */}
      {record > 0 && (
        <g opacity={mapOp}>
          {Array.from({ length: record }, (_, i) => (
            <rect key={i} x={CROSS.x - 44} y={CROSS.y + CROSS.r + 48 + i * 12} width={88} height={7} rx={3.5} fill={ORANGE_LIT} opacity={0.9} />
          ))}
        </g>
      )}

      {/* the independent node */}
      <Node uid={UID} x={indP.x} y={indP.y} r={indP.r} opacity={clamp01(ind * 2)} glow={0.9 * glowA * (1 - fin) + 0.5 * fin} />
      <Txt x={indP.x} y={indP.y - indP.r - 18} size={24} color={ORANGE_LIT} opacity={clamp01(ind * 2) * mapOp}>independent</Txt>
      {fin < 0.5 ? (
        <>
          <Txt x={IND.x} y={IND.y + IND.r + 36} size={26} opacity={clamp01(ind * 2) * (1 - fin * 2)}>guarded with advice</Txt>
        </>
      ) : null}
      {/* the cross-entity node */}
      <Node uid={UID} x={crP.x} y={crP.y} r={crP.r} opacity={clamp01(cross * 2)} solid={lerp(0.25, 1, Math.max(firm, fin))} glow={0.9 * glowB * (1 - fin) + 0.5 * fin + 0.6 * bump(ev * 3.6, 1, 0.3) + 0.6 * bump(ev * 3.6, 2.15, 0.3) + 0.6 * bump(ev * 3.6, 3.3, 0.3)} />
      <Txt x={crP.x} y={crP.y - crP.r - 18} size={24} color={ORANGE_LIT} opacity={clamp01(cross * 2) * mapOp}>cross-entity</Txt>
      {fin < 0.5 && <Txt x={CROSS.x} y={CROSS.y + CROSS.r + 34} size={26} opacity={clamp01(cross * 2) * (1 - fin * 2)}>uneasy in cafés</Txt>}

      {/* the café, an entity from the fact store */}
      {cafeIn > 0.01 && (
        <g>
          <MemCell uid={UID} x={cafeX} y={cafeP.y} size={cafeP.size} tone="blue" glow={0.7 * glowB * (1 - fin) + 0.3 * bump(beamB, 0.5, 0.25)} />
          <Txt x={cafeX} y={cafeP.y - cafeP.size / 2 - 16} size={lerp(30, 26, fin)} weight={700} color={BLUE_LIT}>café</Txt>
          <Txt x={cafeX} y={cafeP.y + cafeP.size / 2 + 32} size={24} opacity={g('cafeTag') * (1 - g('cafeTagOut')) * mapOp}>from the fact store</Txt>
        </g>
      )}

      {/* line 5: evidence and similarity */}
      {g('scale') > 0.01 && (
        <g opacity={g('scale')}>
          <line x1={SC_X0} y1={452} x2={SC_X1} y2={452} stroke={MUTED} strokeWidth={3} strokeLinecap="round" />
          <line x1={scx(0.95)} y1={430} x2={scx(0.95)} y2={472} stroke={TEXT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={scx(0.95)} y={418} size={24} weight={700}>merge if ≥ 0.95</Txt>
          <circle cx={scx(0.934)} cy={452} r={10} fill={RED} />
          <circle cx={scx(0.964)} cy={452} r={10} fill={GREEN_LIT} />
          <Txt x={scx(0.934) - 16} y={500} size={24} color={RED} weight={700}>0.934 apart</Txt>
          <Txt x={scx(0.964) + 6} y={500} size={24} color={GREEN_LIT} weight={700}>0.964 merged</Txt>
        </g>
      )}
      {/* one turn can start a trait */}
      {newt > 0.01 && newt < 1.999 && (
        <g opacity={(newt > 1 ? 2 - newt : 1) * mapOp}>
          {(() => {
            const u = smooth(Math.min(1, newt));
            const x = lerp(NEWT.x, NEWT.x, u);
            const y = lerp(DIV_Y + 62, NEWT.y, u);
            return (
              <g>
                {u < 0.6 ? (
                  <g>
                    <circle cx={x} cy={y} r={13} fill="#2a1a10" stroke={ORANGE} strokeWidth={4} />
                    <circle cx={x} cy={y} r={5} fill={ORANGE_LIT} />
                  </g>
                ) : (
                  <Node uid={UID} x={x} y={y} r={NEWT.r * smooth((u - 0.6) / 0.4)} glow={0.9} />
                )}
                <Txt x={x} y={NEWT.y + NEWT.r + 32} size={24} opacity={clamp01(u * 3 - 2)}>new trait</Txt>
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={640} y={72} size={28} color={ORANGE_LIT} opacity={g('oneTag')}>one turn can start a trait</Txt>
      <Txt x={640} y={72} size={28} color={ORANGE_LIT} opacity={g('rankTag')}>ranked by similarity only</Txt>

      {/* line 6: the session-end pass */}
      {g('clock') > 0.01 && g('clock') < 0.999 && (
        <g opacity={bump(g('clock'), 0.5, 0.5) * 1.6 > 1 ? 1 : bump(g('clock'), 0.5, 0.5) * 1.6}>
          {(() => {
            const u = g('clock');
            const x = lerp(260, CROSS.x, u);
            const y = 150 - Math.sin(u * Math.PI) * 40;
            return <Stopwatch x={x} y={y} r={26} hand={u * 2} color={ORANGE_LIT} />;
          })()}
        </g>
      )}
      <Txt x={640} y={72} size={28} color={ORANGE_LIT} opacity={g('sessTag')}>end of session: look at all the evidence</Txt>
      <Txt x={640} y={72} size={28} color={BLUE_LIT} opacity={g('keepTag')}>the trait keeps links to its memories</Txt>

      {/* line 7: the transcript lights both */}
      {g('bubble') > 0.01 && (
        <g opacity={g('bubble') * mapOp}>
          <path d={`M ${PERSON.x - 6} ${PERSON.y - 56} L ${PERSON.x - 4} ${PERSON.y - 84} L ${PERSON.x + 24} ${PERSON.y - 84} Z`} fill="#1c2436" />
          <rect x={30} y={PERSON.y - 142} width={286} height={56} rx={28} fill="#1c2436" stroke={QUESTION} strokeOpacity={0.7} strokeWidth={2} />
          <Txt x={173} y={PERSON.y - 105} size={26} color={QUESTION}>“the café yesterday…”</Txt>
        </g>
      )}
      {g('beamA') > 0.01 && (
        <line x1={300} y1={PERSON.y - 86} x2={lerp(300, IND.x, g('beamA'))} y2={lerp(PERSON.y - 86, IND.y - IND.r * 0.7, g('beamA'))} stroke={ORANGE_LIT} strokeWidth={5} strokeLinecap="round" opacity={mapOp} />
      )}
      {beamB > 0.01 && (
        <g opacity={mapOp}>
          <path
            d={`M 330 ${PERSON.y - 114} Q 740 ${30} ${CAFE.x} ${CAFE.y - CAFE.size / 2}`}
            fill="none"
            stroke={BLUE_LIT}
            strokeWidth={5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${clamp01(beamB * 1.6)} 1`}
          />
          {beamB > 0.62 && (
            <circle
              cx={lerp(CAFE.x - CAFE.size / 2, CROSS.x + CROSS.r, clamp01((beamB - 0.62) / 0.36))}
              cy={CAFE.y}
              r={10}
              fill={ORANGE_LIT}
            />
          )}
        </g>
      )}
      <Txt x={640} y={72} size={28} color={TEXT} opacity={g('bothTag') * mapOp}>both nodes light up</Txt>

      {/* ── line 8: the two kinds of node ───────────────────────────── */}
      {fin > 0.01 && (
        <g>
          <line x1={FIN_L.x + FIN_L.r + 10} y1={FIN_L.y} x2={FIN_R.x - FIN_R.r - 10} y2={FIN_R.y} stroke={ORANGE_LIT} strokeOpacity={0.7 * fin} strokeWidth={3} strokeDasharray="10 10" />
          <g opacity={clamp01(fin * 2 - 1)}>
            <Txt x={FIN_L.x} y={FIN_L.y - 6} size={30} weight={800} color="#2a1405" halo={false}>guarded</Txt>
            <Txt x={FIN_L.x} y={FIN_L.y + 30} size={30} weight={800} color="#2a1405" halo={false}>with advice</Txt>
            <Txt x={FIN_R.x} y={FIN_R.y - 6} size={30} weight={800} color="#2a1405" halo={false}>uneasy</Txt>
            <Txt x={FIN_R.x} y={FIN_R.y + 30} size={30} weight={800} color="#2a1405" halo={false}>in cafés</Txt>
          </g>
          {[FIN_L, FIN_R].map((c, ci) =>
            Array.from({ length: 7 }, (_, i) => {
              const a = life * (ci === 0 ? 0.35 : -0.3) + (i / 7) * Math.PI * 2;
              const rr = c.r + 22 + 6 * Math.sin(life * 0.9 + i);
              return <circle key={`${ci}-${i}`} cx={c.x + Math.cos(a) * rr} cy={c.y + Math.sin(a) * rr} r={4} fill={ORANGE_LIT} opacity={0.75 * fin} />;
            }),
          )}
          <Txt x={640} y={72} size={30} weight={700} opacity={g('twoTag')}>two kinds of node</Txt>
          <Txt x={FIN_L.x} y={FIN_L.y - FIN_L.r - 26} size={32} weight={700} color={ORANGE_LIT} opacity={g('whoTag')}>who they tend to be</Txt>
          <Txt x={FIN_R.x} y={FIN_R.y - FIN_R.r - 26} size={32} weight={700} color={ORANGE_LIT} opacity={g('howTag')}>how the café affects them</Txt>
          <Txt x={FIN_L.x} y={FIN_L.y + FIN_L.r + 42} size={26} color={TEXT} opacity={g('whoTag')}>independent</Txt>
          <Txt x={FIN_R.x} y={FIN_R.y + FIN_R.r + 42} size={26} color={TEXT} opacity={g('howTag')}>cross-entity</Txt>
        </g>
      )}
      {/* soft light under the map so the dark is not empty */}
      <Glow uid={UID} x={640} y={300} r={0} color={ORANGE} opacity={0} />
    </g>
  );
}

export const vizScene = () => scene;
