// The Electric Forest Loop, chapter 3: the claim card, pinned to its recording, meets the critic. Five attacks in
// turn: predict, interrogate the recording, hold the diff's hunks against it, sabotage a scratch copy, fuzz. Each
// fills a numbered mark on the card's rim; a skeptic cross-examines the findings and the verdict lands.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_T,
  BLUE,
  CARD_H,
  ClaimCard,
  Cross,
  CriticToken,
  DiffPage,
  ExampleTag,
  Eye,
  GREEN,
  GREEN_T,
  GREY,
  Glow,
  INK,
  MAG_HI,
  MAG_T,
  Pin,
  RED,
  RED_T,
  SOFT,
  SkepticToken,
  Stamp,
  TAPE_H,
  TEAL,
  TEAL_T,
  Tape,
  Tick,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  rgba,
  seq,
  span,
  tickX,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-forest-loop-3';
const D = voice.duration;

const W = {
  critic: voice.on(0, 'critic'),
  noMemory: voice.on(0, 'no memory'),
  spec: voice.on(0, 'spec'),
  diff: voice.on(0, 'diff'),
  claim: voice.on(0, 'claim#2'),
  refute: voice.on(0, 'refute'),
  end0: voice.end(0),
  l1: voice.at(1),
  alone: voice.on(1, 'alone'),
  lead: voice.on(1, 'lead critic'),
  inTurn: voice.on(1, 'attacks in turn'),
  skeptic: voice.on(1, 'skeptic'),
  every: voice.on(1, 'every finding'),
  never: voice.on(1, 'never convicts'),
  end1: voice.end(1),
  l2: voice.at(2),
  falsifier: voice.on(2, 'falsifier'),
  predict: voice.on(2, 'predict'),
  criterion: voice.on(2, 'acceptance criterion'),
  writes: voice.on(2, 'writes down'),
  before: voice.on(2, 'before it looks'),
  end2: voice.end(2),
  l3: voice.at(3),
  interrogates: voice.on(3, 'interrogates'),
  rerun: voice.on(3, 'not a rerun'),
  actual: voice.on(3, 'actual session'),
  jumps: voice.on(3, 'jumps'),
  evaluates: voice.on(3, 'evaluates'),
  console: voice.on(3, 'console'),
  network: voice.on(3, 'network'),
  end3: voice.end(3),
  l4: voice.at(4),
  sufficiency: voice.on(4, 'sufficiency'),
  hold: voice.on(4, 'Hold the diff'),
  hunk: voice.on(4, 'hunk by hunk'),
  did: voice.on(4, 'did this changed line'),
  run4: voice.on(4, 'run'),
  end4: voice.end(4),
  l5: voice.at(5),
  verdict: voice.on(5, 'verdict'),
  executed: voice.on(5, 'Executed'),
  neverRan: voice.on(5, 'Never ran'),
  prove: voice.on(5, 'prove it'),
  unproven: voice.on(5, 'unproven'),
  record: voice.on(5, 'record a run'),
  dead: voice.on(5, 'or dead'),
  deleted: voice.on(5, 'deleted'),
  end5: voice.end(5),
  l6: voice.at(6),
  mocks: voice.on(6, 'mocks'),
  sabotage: voice.on(6, 'sabotage'),
  copy: voice.on(6, 'disposable copy'),
  breaks: voice.on(6, 'breaks'),
  inverts: voice.on(6, 'inverts'),
  drops: voice.on(6, 'drops an event'),
  watches: voice.on(6, 'watches the tests'),
  end6: voice.end(6),
  l7: voice.at(7),
  goRed: voice.on(7, 'go red'),
  guard: voice.on(7, 'guard'),
  stayGreen: voice.on(7, 'stay green'),
  finding7: voice.on(7, 'finding'),
  cannot: voice.on(7, 'cannot fail'),
  protect: voice.on(7, 'protect anything'),
  end7: voice.end(7),
  l8: voice.at(8),
  reruns: voice.on(8, 'reruns'),
  ownInputs: voice.on(8, 'its own inputs'),
  builders: voice.on(8, 'builder'),
  fuzzes: voice.on(8, 'fuzzes'),
  malformed: voice.on(8, 'malformed'),
  outOfOrder: voice.on(8, 'out of order'),
  concurrent: voice.on(8, 'concurrent'),
  truncated: voice.on(8, 'truncated'),
  end8: voice.end(8),
  l9: voice.at(9),
  surviving: voice.on(9, 'surviving'),
  cross: voice.on(9, 'cross-examined'),
  verified: voice.on(9, 'verified'),
  refuted: voice.on(9, 'refuted'),
  needs: voice.on(9, 'needs evidence'),
  flaky: voice.on(9, 'The sync is flaky'),
  opinion: voice.on(9, 'opinion'),
  citations: voice.on(9, 'Client B'),
  point: voice.on(9, 'Client B'),
  offset: voice.on(9, 'offset'),
  evidence9: voice.on(9, 'evidence#2'),
  end9: voice.end(9),
  l10: voice.at(10),
  passive: voice.on(10, 'passive reviewer'),
  story: voice.on(10, 'story'),
  ranIt: voice.on(10, 'ran it'),
  bent: voice.on(10, 'bent'),
  broke: voice.on(10, 'broke'),
  demanded: voice.on(10, 'demanded'),
  everyLine: voice.on(10, 'every changed line'),
};

// ── geometry ───────────────────────────────────────────────────────────────
const CARD = { x: 700, y: 170, k: 0.9 };
const TAPE_Y = 420;
const TAPE_TOP = TAPE_Y - TAPE_H / 2;
const ORIGIN = 60;
const PIN_TICK = 12;
const SCROLL = PIN_TICK * 52 + 26 + ORIGIN - CARD.x; // tick 12 sits under the card
const PIN_X = tickX(PIN_TICK, ORIGIN, SCROLL);
const SLOT_Y = CARD.y - (CARD_H / 2) * CARD.k;
const SLOTS = [0, 1, 2, 3, 4, 5].map((k) => CARD.x + (k - 2.5) * 52);
const CRIT_HOME: [number, number] = [1060, 170];
const CRIT_LEFT: [number, number] = [478, 200];
const SKEP = { x: 1186, y: 96 };
// when each attack leaves its mark
// falsify, audit the hunks, hunt mocks, sabotage, own attacks, fuzz: the six of chapter 5
const MARKS = [W.network, W.deleted, W.sabotage - 0.3, W.protect, W.builders + 0.4, W.truncated];
// scratches on the card face, card-local
const SCARS = [
  [-150, -48, -116, -18],
  [118, -52, 150, -22],
  [-152, 28, -118, 56],
  [112, 26, 152, 52],
  [-24, -66, 40, -60],
  [-30, 58, 36, 64],
];
// the diff's hunks held against the tape (block centre x); hunk 3 never ran
const HUNKS = [130, 270, 410, 990, 1130];
const HUNK_Y = 296;
const NEVER = 2;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── small parts ────────────────────────────────────────────────────────────
function Heading({ text, u, color = INK }: { text: string; u: number; color?: string }) {
  return (
    <Txt x={70} y={72} size={32} weight={800} anchor="start" color={color} opacity={u}>
      {text}
    </Txt>
  );
}

function HunkBlock({ x, y, op, dark = 0, tick = 0 }: { x: number; y: number; op: number; dark?: number; tick?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <rect x={x - 50} y={y - 24} width={100} height={48} rx={8} fill="#1b2232" stroke={mix('#6b7a93', '#3a4252', dark)} strokeWidth={2.5} />
      <rect x={x - 40} y={y - 14} width={60} height={8} rx={4} fill={rgba(GREEN, 0.85 - dark * 0.5)} />
      <rect x={x - 40} y={y - 2} width={44} height={8} rx={4} fill={rgba(RED, 0.85 - dark * 0.5)} />
      <rect x={x - 40} y={y + 10} width={70} height={8} rx={4} fill={rgba(GREEN, 0.85 - dark * 0.5)} />
      <Tick x={x + 40} y={y - 26} size={34} draw={tick} width={7} />
    </g>
  );
}

function Die({ x, y, rot, color, opacity = 1 }: { x: number; y: number; rot: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-18} y={-18} width={36} height={36} rx={7} fill={mix(color, '#111827', 0.35)} stroke={color} strokeWidth={3} />
      <circle cx={-8} cy={-8} r={3.5} fill="#f8fafc" />
      <circle cx={0} cy={0} r={3.5} fill="#f8fafc" />
      <circle cx={8} cy={8} r={3.5} fill="#f8fafc" />
    </g>
  );
}

function Flag({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <line x1={x - 8} y1={y - 14} x2={x - 8} y2={y + 14} stroke="#f1f5f9" strokeWidth={3} strokeLinecap="round" />
      <path d={`M ${x - 7} ${y - 14} L ${x + 14} ${y - 8} L ${x - 7} ${y - 1} Z`} fill={RED} />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // critic route
  const [crx, cry] = seq(T, [1340, 170], [
    [W.critic - 0.2, 1.0, CRIT_HOME],
    [W.falsifier, 1.2, CRIT_LEFT],
    [W.l4, 1.2, CRIT_HOME],
    [W.copy - 0.6, 1.2, CRIT_LEFT],
    [W.l8, 1.2, CRIT_HOME],
  ]);
  const bob = Math.sin(T * 2.2) * 4;
  const critOp = win(T, W.critic - 0.2, 0.6);
  const freshLbl = span(T, W.critic + 0.4, W.lead - 0.2, 0.5, 0.3);
  const leadLbl = win(T, W.lead, 0.5);
  const bubble = span(T, W.noMemory, W.spec + 0.4, 0.4, 0.4);

  // line 0: what it read
  const readOut = 1 - win(T, W.alone, 0.5);
  const specLit = win(T, W.spec, 0.4);
  const diffLit = win(T, W.diff, 0.4);
  const claimLit = win(T, W.claim, 0.4);
  const beams = span(T, W.refute, W.alone, 0.4, 0.5);
  const claimLbl = span(T, W.claim, W.inTurn, 0.4, 0.4);

  // line 1: skeptic and the five marks
  const skepIn = win(T, W.alone - 0.2, 0.5, ease.pop);
  const skepLbl = Math.max(span(T, W.skeptic, W.l2 + 0.6, 0.4, 0.4), span(T, W.surviving, W.end9, 0.4, 0.5));
  const slotsIn = (k: number) => win(T, W.inTurn + k * 0.18, 0.35, ease.pop);
  const flight = clamp01((T - (W.every + 0.1)) / 0.9);
  const checksLbl = span(T, W.every, W.l2 + 0.6, 0.4, 0.4);
  const aloneLbl = span(T, W.never, W.l2 + 1.4, 0.4, 0.4);
  const tether = span(T, W.never, W.l2 + 1.4, 0.4, 0.4);

  // line 2: predictions
  const p2Out = 1 - win(T, W.l3 + 0.6, 0.5);
  const h1 = span(T, W.predict, W.l3 + 0.6, 0.4, 0.4);
  const rowsIn = (k: number) => win(T, W.criterion + k * 0.35, 0.4);
  const notes = (k: number) => win(T, W.writes + k * 0.55, 0.4, ease.pop);
  const beforeLbl = span(T, W.before, W.l3 + 0.6, 0.4, 0.4);
  const cover = win(T, W.before, 0.7, ease.move) * (1 - win(T, W.interrogates, 0.8, ease.move));

  // line 3: the recording
  const h2 = span(T, W.interrogates, W.l4, 0.4, 0.4);
  const ghost = span(T, W.rerun, W.actual + 0.6, 0.4, 0.5);
  const ghostX = win(T, W.rerun + 0.5, 0.3);
  const actualLit = bump(T, W.actual + 0.6, 0.9);
  const [cpx] = seq(T, [PIN_X - 160], [
    [W.jumps, 0.35, [1000]],
    [W.jumps + 0.45, 0.35, [560]],
    [W.jumps + 0.9, 0.35, [260]],
  ]);
  const cpin = span(T, W.jumps - 0.2, W.l4, 0.3, 0.4);
  const inspect = span(T, W.evaluates - 0.1, W.l4, 0.4, 0.4);
  const rowEval = win(T, W.evaluates, 0.4);
  const rowCon = win(T, W.console, 0.4);
  const rowNet = win(T, W.network, 0.4);

  // line 4–5: hunks
  const h3 = span(T, W.sufficiency, W.l6, 0.4, 0.4);
  const hunkGloss = span(T, W.hunk, W.l5 + 1.2, 0.4, 0.4);
  const hunksIn = (k: number) => win(T, W.hold + k * 0.25, 0.4, ease.pop);
  const hunksOut = 1 - win(T, W.l6, 0.5);
  const lamp = (k: number) => (k === NEVER ? 0 : win(T, W.hunk + k * 0.35, 0.3));
  const question = span(T, W.did, W.neverRan + 0.3, 0.4, 0.3);
  const okTicks = win(T, W.executed, 0.5, ease.draw);
  const fineLbl = span(T, W.executed, W.unproven - 0.2, 0.4, 0.4);
  const neverLbl = span(T, W.neverRan, W.unproven, 0.4, 0.3);
  const proveLbl = span(T, W.prove, W.unproven, 0.4, 0.3);
  const splitU = win(T, W.unproven, 0.8, ease.move);
  const proveLine = win(T, W.record, 0.7, ease.draw);
  const binDrop = win(T, W.dead + 0.4, 0.8, ease.move);
  const deadGone = win(T, W.deleted, 0.4);

  // line 6–7: sabotage
  const h3b = span(T, W.mocks, W.sabotage - 0.1, 0.4, 0.3);
  const h4 = span(T, W.sabotage, W.l8, 0.4, 0.4);
  const copyIn = win(T, W.copy, 0.7, ease.move);
  const copyOut = 1 - win(T, W.l7 + 1.2, 0.5);
  const inverted = win(T, W.inverts, 0.3);
  const dropped = win(T, W.drops, 0.8, ease.move);
  const tests = win(T, W.watches, 0.5);
  const goRed = win(T, W.goRed, 0.6);
  const guardLbl = win(T, W.guard, 0.4);
  const stay = win(T, W.stayGreen, 0.5);
  const findingLbl = win(T, W.finding7, 0.4);
  const testsOut = 1 - win(T, W.l8, 0.5);

  // line 8: own inputs and fuzz
  const h5 = span(T, W.reruns, W.fuzzes - 0.1, 0.4, 0.3);
  const h6 = span(T, W.fuzzes, W.l9 + 0.6, 0.4, 0.4);
  const dice = span(T, W.ownInputs, W.fuzzes + 1.4, 0.5, 0.5);
  const blueX = win(T, W.builders, 0.3);
  const fuzzIn = span(T, W.fuzzes, W.l9 + 0.6, 0.5, 0.5);
  const junk = [
    { at: W.malformed, text: 'malformed events' },
    { at: W.outOfOrder, text: 'out-of-order appends' },
    { at: W.concurrent, text: 'concurrent writers' },
    { at: W.truncated, text: 'truncated streams' },
  ];
  const shudder = junk.reduce((a, j) => a + bump(T, j.at + 0.75, 0.25), 0);

  // line 9: cross-examination and verdict
  const flags = clamp01((T - (W.cross - 0.4)) / 1.2);
  const stamps = [
    { at: W.verified, text: 'verified', color: GREEN, y: 140 },
    { at: W.refuted, text: 'refuted', color: RED, y: 212 },
    { at: W.needs, text: 'needs evidence', color: AMBER, y: 284 },
  ];
  const stampsOut = 1 - win(T, W.l10 + 0.3, 0.5);
  const refGlow = win(T, W.citations, 0.5) * stampsOut;
  const citePin = win(T, W.point, 0.4, ease.pop) * stampsOut;
  const citeLog = win(T, W.offset, 0.4) * stampsOut;
  const citeLbl = win(T, W.point, 0.4) * stampsOut;

  // line 10
  const reviewer = win(T, W.passive, 0.6);
  const markPulse = bump(T, W.ranIt + 0.1, 0.35) + bump(T, W.bent + 0.1, 0.35) + bump(T, W.broke + 0.1, 0.35);
  const finalLbl = win(T, W.everyLine, 0.5);
  const lineLit = (k: number) => win(T, W.demanded + 0.3 + k * 0.35, 0.3);

  const playhead = ORIGIN + ((T * 70) % 1160);
  const pulse = (T / 1.8) % 1;

  return (
    <g>
      {/* ── the tape, with the claim's pin ── */}
      <Tape uid={UID} x0={ORIGIN} x1={1220} y={TAPE_Y} origin={ORIGIN} scroll={SCROLL} lit={PIN_TICK} litAmt={0.6 + actualLit * 0.4} cover={cover} />
      {cover < 0.5 && <line x1={playhead} x2={playhead} y1={TAPE_TOP + 4} y2={TAPE_TOP + TAPE_H - 4} stroke={rgba(TEAL_T, 0.5)} strokeWidth={2} />}
      {cover > 0.3 && (
        <g opacity={clamp01((cover - 0.3) / 0.4)}>
          <Eye x={PIN_X - 300} y={TAPE_Y} s={0.75} shut={1} />
        </g>
      )}
      <Glow x={PIN_X} y={TAPE_Y} r={200} color={TEAL} opacity={actualLit} />
      <line x1={CARD.x} y1={CARD.y + (CARD_H / 2) * CARD.k - 4} x2={PIN_X} y2={TAPE_TOP - 55} stroke={MAG_HI} strokeWidth={4} />
      <circle cx={PIN_X} cy={TAPE_TOP + 25} r={10 + pulse * 40} fill="none" stroke={TEAL_T} strokeWidth={3} opacity={(1 - pulse) * 0.6} />
      <Pin x={PIN_X} yTop={TAPE_TOP - 55} yTip={TAPE_TOP + 25} />

      {/* ── the claim card with its five marks ── */}
      <Glow x={CARD.x} y={CARD.y} r={260} color={MAG_HI} opacity={claimLit * readOut * 0.8} />
      <ClaimCard uid={UID} x={CARD.x} y={CARD.y} scale={CARD.k} steady={1}>
        {SCARS.map((sc, k) => {
          const u = win(T, MARKS[k], 0.5, ease.draw);
          if (u <= 0.01) return null;
          return <line key={k} x1={sc[0]} y1={sc[1]} x2={lerp(sc[0], sc[2], u)} y2={lerp(sc[1], sc[3], u)} stroke={RED} strokeWidth={5 + markPulse * 2} strokeLinecap="round" opacity={0.9} />;
        })}
      </ClaimCard>
      {SLOTS.map((x, k) => {
        const u = slotsIn(k);
        if (u <= 0.01) return null;
        const hit = win(T, MARKS[k], 0.4);
        return (
          <g key={k} opacity={u} transform={`translate(${x} ${SLOT_Y}) scale(${0.6 + 0.4 * u + markPulse * 0.12 * hit})`}>
            {hit > 0.01 && <circle r={30} fill={rgba(RED, 0.2 * hit)} />}
            <circle r={19} fill={mix('#1b1222', RED, hit)} stroke={hit > 0.5 ? RED_T : '#8b93a7'} strokeWidth={3} />
            <Txt x={0} y={1} size={22} weight={800} color={hit > 0.5 ? '#fff' : SOFT}>
              {k + 1}
            </Txt>
          </g>
        );
      })}
      <Txt x={CARD.x} y={58} size={30} weight={700} color={MAG_T} opacity={claimLbl}>
        claim
      </Txt>

      {/* ── line 0: spec and diff, read ── */}
      {readOut > 0.01 && (
        <g opacity={readOut * win(T, 0, 0.5)}>
          <Glow x={200} y={170} r={110} color="#cbd5e1" opacity={specLit} />
          <rect x={160} y={118} width={80} height={104} rx={8} fill="#1d2738" stroke={specLit > 0.5 ? INK : SOFT} strokeWidth={2.5} />
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={172} y={136 + k * 16} width={k % 2 ? 40 : 56} height={6} rx={3} fill={rgba('#cbd5e1', 0.6)} />
          ))}
          <Txt x={200} y={252} size={30} weight={700} color={INK} opacity={specLit}>
            spec
          </Txt>
          <Glow x={380} y={170} r={110} color="#cbd5e1" opacity={diffLit} />
          <DiffPage uid={`${UID}-d`} x={380} y={170} w={96} h={110} />
          <Txt x={380} y={252} size={30} weight={700} color={INK} opacity={diffLit}>
            diff
          </Txt>
        </g>
      )}
      {beams > 0.01 && (
        <g opacity={beams} stroke={rgba(RED_T, 0.7)} strokeWidth={3} strokeDasharray="10 8">
          <line x1={crx - 40} y1={cry} x2={430} y2={170} />
          <line x1={crx - 40} y1={cry} x2={CARD.x + 170} y2={CARD.y} />
        </g>
      )}
      <Txt x={CRIT_HOME[0]} y={292} size={36} weight={800} color={RED_T} opacity={beams}>
        goal: refute
      </Txt>

      {/* ── line 2: predict, then verify ── */}
      <Heading text="1. falsify: predict" u={h1} />
      {p2Out > 0.01 &&
        [0, 1, 2].map((k) => {
          const u = rowsIn(k);
          if (u <= 0.01) return null;
          const y = 128 + k * 62;
          const n = notes(k);
          return (
            <g key={k} opacity={u * p2Out}>
              <rect x={70} y={y - 20} width={24} height={24} rx={5} fill="none" stroke={SOFT} strokeWidth={2.5} />
              {k === 0 ? (
                <Txt x={106} y={y - 7} size={24} weight={700} anchor="start" color={INK}>
                  clients A, B
                </Txt>
              ) : (
                <rect x={106} y={y - 12} width={110} height={10} rx={5} fill={rgba('#cbd5e1', 0.5)} />
              )}
              <g opacity={n} transform={`translate(${k === 0 ? 262 : 236} ${y - 8}) scale(${0.7 + 0.3 * n})`}>
                <rect x={0} y={-22} width={k === 0 ? 196 : 160} height={40} rx={7} fill="rgba(251,191,36,0.1)" stroke={AMBER} strokeWidth={2} />
                <Txt x={14} y={-1} size={24} weight={700} anchor="start" color={AMBER_T} font="ui-monospace, Menlo, monospace">
                  {k === 0 ? 'same digest' : 'state = ?'}
                </Txt>
                <g transform={`translate(${k === 0 ? 36 : 0} 0)`}>
                  <rect x={134} y={-6} width={16} height={13} rx={2} fill={AMBER} />
                  <path d="M 137 -6 v -5 a 5 5 0 0 1 10 0 v 5" fill="none" stroke={AMBER} strokeWidth={2.5} />
                </g>
              </g>
            </g>
          );
        })}
      <Txt x={70} y={312} size={26} weight={600} anchor="start" color={SOFT} opacity={beforeLbl}>
        write it down before looking
      </Txt>
      <ExampleTag x={468} y={74} opacity={Math.max(notes(0) * p2Out, inspect * rowEval)} />

      {/* ── line 3: interrogate the recording ── */}
      <Heading text="1. falsify: then check" u={h2} />
      {ghost > 0.01 && (
        <g opacity={ghost}>
          <rect x={760} y={TAPE_TOP - 70} width={440} height={64} rx={10} fill="rgba(141,162,190,0.06)" stroke={GREY} strokeWidth={2.5} strokeDasharray="10 7" />
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <rect key={k} x={780 + k * 60} y={TAPE_TOP - 58} width={36} height={40} rx={4} fill="none" stroke={rgba(GREY, 0.7)} strokeWidth={1.5} strokeDasharray="4 4" />
          ))}
          <Cross x={980} y={TAPE_TOP - 38} size={46} opacity={ghostX} />
          <Txt x={980} y={TAPE_TOP - 100} size={30} weight={700} color={RED_T} opacity={ghostX}>
            not a rerun
          </Txt>
        </g>
      )}
      {cpin > 0.01 && (
        <g opacity={cpin}>
          <line x1={cpx} x2={cpx} y1={TAPE_TOP} y2={TAPE_TOP + TAPE_H} stroke={RED_T} strokeWidth={3} />
          <Pin x={cpx} yTop={TAPE_TOP - 26} yTip={TAPE_TOP + 30} color={RED} />
        </g>
      )}
      {inspect > 0.01 && (
        <g opacity={inspect}>
          <line x1={260} x2={260} y1={TAPE_TOP - 38} y2={282} stroke={RED_T} strokeWidth={2.5} />
          <rect x={62} y={118} width={334} height={164} rx={12} fill="#1a1420" stroke={RED_T} strokeWidth={2.5} />
          {[
            { u: rowEval, text: "B's digest: differs", mono: true },
            { u: rowCon, text: 'console: clean', mono: false },
            { u: rowNet, text: 'network: clean', mono: false },
          ].map((r, k) => (
            <g key={k} opacity={r.u}>
              <circle cx={88} cy={152 + k * 48} r={7} fill={k === 0 ? RED : TEAL_T} />
              <Txt x={106} y={153 + k * 48} size={k === 0 ? 24 : 28} weight={700} anchor="start" color={k === 0 ? RED_T : INK} font={r.mono ? 'ui-monospace, Menlo, monospace' : undefined}>
                {r.text}
              </Txt>
            </g>
          ))}
        </g>
      )}

      {/* ── line 4–5: hunks against the recording ── */}
      <Heading text="2. did this code run?" u={h3} />
      <Txt x={70} y={114} size={26} weight={600} anchor="start" color={SOFT} opacity={hunkGloss}>
        hunk = one changed block
      </Txt>
      {HUNKS.map((x, k) => {
        const u = hunksIn(k) * hunksOut;
        if (u <= 0.01) return null;
        const isNever = k === NEVER;
        const l = lamp(k);
        const blockOp = isNever ? 1 - splitU : 1;
        return (
          <g key={k} opacity={u}>
            <line x1={x} x2={x} y1={HUNK_Y + 24} y2={TAPE_TOP + 20} stroke={rgba('#94a3b8', 0.5)} strokeWidth={2} strokeDasharray="4 5" />
            <circle cx={x} cy={TAPE_TOP + 26} r={14} fill={isNever ? '#151b26' : mix('#151b26', GREEN, l)} stroke={isNever ? '#5b6678' : GREEN} strokeWidth={3} />
            {l > 0.01 && <circle cx={x} cy={TAPE_TOP + 26} r={26} fill={rgba(GREEN, 0.2 * l)} />}
            <HunkBlock x={x} y={HUNK_Y} op={blockOp} dark={isNever ? 1 : 0} tick={isNever ? 0 : okTicks} />
          </g>
        );
      })}
      <Txt x={HUNKS[NEVER]} y={HUNK_Y - 60} size={72} weight={800} color={RED_T} opacity={question * hunksOut}>
        ?
      </Txt>
      <Txt x={200} y={236} size={28} weight={700} color={GREEN_T} opacity={fineLbl}>
        executed: fine
      </Txt>
      <Txt x={HUNKS[NEVER]} y={HUNK_Y - 56} size={30} weight={700} color={RED_T} opacity={neverLbl * hunksOut}>
        never ran
      </Txt>
      <Txt x={HUNKS[NEVER]} y={HUNK_Y - 92} size={26} weight={700} color={SOFT} opacity={proveLbl * hunksOut}>
        prove it or lose it
      </Txt>
      {splitU > 0.01 && hunksOut > 0.01 && (
        <g opacity={hunksOut}>
          {/* prove it: a run that reaches it */}
          <HunkBlock x={lerp(HUNKS[NEVER], 190, splitU)} y={lerp(HUNK_Y, 196, splitU)} op={1} dark={1 - proveLine} />
          {proveLine > 0.01 && <line x1={190} x2={190} y1={TAPE_TOP} y2={lerp(TAPE_TOP, 222, proveLine)} stroke={TEAL_T} strokeWidth={4} strokeDasharray="8 6" />}
          <Txt x={190} y={112} size={30} weight={700} color={TEAL_T} opacity={win(T, W.unproven, 0.4)}>
            unproven
          </Txt>
          <Txt x={190} y={146} size={24} weight={600} color={TEAL_T} opacity={win(T, W.record, 0.4)}>
            record a run
          </Txt>
          {/* or dead: into the bin */}
          <HunkBlock x={lerp(HUNKS[NEVER], 420, splitU)} y={lerp(HUNK_Y, 196, splitU) + binDrop * 60} op={1 - deadGone} dark={1} />
          <g opacity={win(T, W.dead, 0.4)}>
            <path d="M 378 238 L 462 238 L 454 300 L 386 300 Z" fill="#1c2230" stroke={SOFT} strokeWidth={3} />
            <line x1={370} x2={470} y1={236} y2={236} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
            <Txt x={420} y={112} size={30} weight={700} color={RED_T}>
              dead
            </Txt>
            <Txt x={420} y={322} size={26} weight={700} color={RED_T} opacity={win(T, W.deleted, 0.4)}>
              deleted
            </Txt>
          </g>
        </g>
      )}

      {/* ── line 6: a test whose expected value is the code's own answer ── */}
      <Heading text="3. hunt mocks" u={h3b} />
      {h3b > 0.01 && (
        <g opacity={h3b}>
          <rect x={70} y={112} width={380} height={158} rx={12} fill="#141b29" stroke="#6b7a93" strokeWidth={2.5} />
          <Txt x={92} y={148} size={24} weight={700} anchor="start" color={AMBER_T} font="ui-monospace, Menlo, monospace">
            expected = run(code)
          </Txt>
          <Txt x={92} y={188} size={24} weight={700} anchor="start" color={INK} font="ui-monospace, Menlo, monospace">
            {'got      = run(code)'}
          </Txt>
          <circle cx={104} cy={236} r={13} fill={GREEN} />
          <Txt x={130} y={237} size={26} weight={700} anchor="start" color={GREEN_T}>
            always green
          </Txt>
          <ExampleTag x={380} y={238} />
        </g>
      )}

      {/* ── line 6–7: sabotage in a scratch copy ── */}
      <Heading text="4. sabotage in a scratch copy" u={h4} />
      {copyIn * copyOut > 0.01 && (
        <g opacity={copyIn * copyOut} transform={`translate(${(1 - copyIn) * -30} 0)`}>
          <path d={`M 70 112 L 200 112 L 222 134 L 420 134 L 420 322 L 70 322 Z`} fill="rgba(141,162,190,0.05)" stroke={GREY} strokeWidth={2.5} strokeDasharray="10 7" />
          <Txt x={88} y={124} size={24} weight={700} anchor="start" color={SOFT}>
            scratch copy
          </Txt>
          <g fontFamily="ui-monospace, Menlo, monospace">
            <Txt x={96} y={176} size={26} weight={700} anchor="start" color={INK} font="ui-monospace, Menlo, monospace">
              <tspan>if (</tspan>
              <tspan fill={RED_T} opacity={inverted}>
                {inverted > 0.5 ? '!' : ''}
              </tspan>
              <tspan>ok) {'{'}</tspan>
            </Txt>
            <g opacity={1 - dropped} transform={`translate(0 ${dropped * 40})`}>
              <Txt x={126} y={216} size={26} weight={700} anchor="start" color={TEAL_T} font="ui-monospace, Menlo, monospace">
                emit(event)
              </Txt>
            </g>
            <Txt x={96} y={256} size={26} weight={700} anchor="start" color={INK} font="ui-monospace, Menlo, monospace">
              {'}'}
            </Txt>
          </g>
          {inverted > 0.01 && <rect x={88} y={158} width={170} height={36} rx={6} fill="none" stroke={RED} strokeWidth={3} opacity={bump(T, W.inverts + 0.3, 0.6) + 0.35} />}
          <ExampleTag x={245} y={296} />
        </g>
      )}
      {tests * testsOut > 0.01 && (
        <g opacity={tests * testsOut}>
          <rect x={880} y={102} width={262} height={210} rx={12} fill="#141b29" stroke="#6b7a93" strokeWidth={2.5} />
          <Txt x={900} y={126} size={28} weight={800} anchor="start" color={INK}>
            tests
          </Txt>
          {[0, 1, 2, 3].map((k) => {
            const flip = clamp01(goRed * 4 - k * 0.8);
            return <circle key={k} cx={908 + k * 40} cy={168} r={13} fill={mix(GREEN, RED, flip)} />;
          })}
          <Txt x={900} y={202} size={26} weight={700} anchor="start" color={RED_T} opacity={guardLbl}>
            red = tests guard it
          </Txt>
          <g opacity={stay}>
            {[0, 1, 2, 3].map((k) => (
              <circle key={k} cx={908 + k * 40} cy={246} r={13} fill={GREEN} />
            ))}
            <path d="M 1092 230 L 1112 264 L 1072 264 Z" fill={AMBER} />
            <Txt x={1092} y={255} size={20} weight={900} color="#1a1406">
              !
            </Txt>
          </g>
          <Txt x={900} y={286} size={26} weight={700} anchor="start" color={AMBER_T} opacity={findingLbl}>
            green = a finding
          </Txt>
        </g>
      )}

      {/* ── line 8: own inputs, fuzz ── */}
      <Heading text="5. its own attacks" u={h5} />
      <Heading text="6. fuzz" u={h6} />
      {dice > 0.01 && (
        <g opacity={dice}>
          <Die x={990} y={290 + Math.sin(T * 7) * 3} rot={(T * 140) % 360} color={RED} />
          <Die x={1040} y={288 + Math.cos(T * 6) * 3} rot={(T * -120) % 360} color={RED} />
          <Die x={1120} y={290} rot={12} color={BLUE} opacity={0.9} />
          <Cross x={1120} y={290} size={44} opacity={blueX} />
          <Txt x={1055} y={328} size={26} weight={700} color={RED_T}>
            own inputs
          </Txt>
        </g>
      )}
      {fuzzIn > 0.01 && (
        <g opacity={fuzzIn}>
          <Txt x={70} y={112} size={26} weight={600} anchor="start" color={SOFT}>
            fuzz = feed it junk
          </Txt>
          <g transform={`translate(${Math.sin(T * 50) * shudder * 4} 0)`}>
            <path d="M 210 282 L 390 282 L 350 330 L 250 330 Z" fill="#1b2232" stroke={SOFT} strokeWidth={3} />
          </g>
          {junk.map((j, k) => {
            const u = win(T, j.at - 0.05, 0.4);
            if (u <= 0.01) return null;
            const fall = win(T, j.at + 0.35, 0.45, ease.move);
            const y = 152 + k * 34;
            return (
              <g key={k} opacity={u}>
                <g opacity={1 - win(T, j.at + 0.75, 0.15)} transform={`translate(${lerp(84, 300, fall)} ${lerp(y, 300, fall)}) rotate(${k * 40 + fall * 90})`}>
                  <path d="M -9 -7 L 6 -10 L 10 4 L -3 10 L -10 2 Z" fill={k % 2 ? AMBER : RED} />
                </g>
                <Txt x={106} y={y + 1} size={26} weight={700} anchor="start" color={INK}>
                  {j.text}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* ── line 9: findings cross-examined, verdicts ── */}
      {flags > 0 && flags < 1 &&
        SLOTS.map((x, k) => {
          const u = clamp01(flags * 1.6 - k * 0.15);
          return <Flag key={k} x={lerp(x, SKEP.x - 40, ease.move(u))} y={lerp(SLOT_Y - 26, SKEP.y + 10, ease.move(u)) - Math.sin(u * Math.PI) * 40} opacity={1 - u * 0.4} />;
        })}
      {stamps.map((st, k) => {
        const u = win(T, st.at, 0.35, ease.enter);
        if (u <= 0.01 || stampsOut <= 0.01) return null;
        return (
          <g key={k}>
            {k === 1 && <Glow x={230} y={st.y} r={150} color={RED} opacity={refGlow} />}
            <Stamp x={230} y={st.y} text={st.text} color={st.color} size={30} rot={-5} opacity={u * stampsOut} scale={lerp(1.6, 1, u)} />
          </g>
        );
      })}
      {citePin > 0.01 && (
        <g opacity={citePin}>
          <line x1={900} x2={900} y1={TAPE_TOP} y2={TAPE_TOP + TAPE_H / 2} stroke={RED_T} strokeWidth={3} />
          <Pin x={900} yTop={TAPE_TOP - 26} yTip={TAPE_TOP + 40} color={RED} />
        </g>
      )}
      {citeLog > 0.01 && <rect x={954} y={TAPE_TOP + 80} width={56} height={46} rx={6} fill={rgba(RED, 0.18)} stroke={RED_T} strokeWidth={3} opacity={citeLog} />}
      <g opacity={win(T, W.flaky, 0.4) * stampsOut}>
        <Txt x={330} y={534} size={28} weight={700} color={SOFT}>
          “the sync is flaky”
        </Txt>
        <line x1={198} x2={lerp(198, 462, win(T, W.opinion, 0.5, ease.draw))} y1={534} y2={534} stroke={RED} strokeWidth={4} strokeLinecap="round" opacity={win(T, W.opinion, 0.2)} />
        <Txt x={330} y={570} size={24} weight={600} color={RED_T} opacity={win(T, W.opinion, 0.4)}>
          an opinion
        </Txt>
      </g>
      <Txt x={900} y={534} size={28} weight={700} color={INK} opacity={citeLbl}>
        “B's digest diverges at offset 4821”
      </Txt>
      <Txt x={900} y={570} size={24} weight={600} color={GREEN_T} opacity={win(T, W.evidence9, 0.4) * stampsOut}>
        evidence anyone can jump to
      </Txt>

      {/* ── line 10: the reviewer only read ── */}
      {reviewer > 0.01 && (
        <g opacity={reviewer}>
          <Eye x={130} y={226} s={0.7} shut={0.9} color="#94a3b8" />
          <Txt x={130} y={290} size={28} weight={700} color={SOFT}>
            reviewer
          </Txt>
          <DiffPage uid={`${UID}-r`} x={320} y={222} w={110} h={120} />
          <Txt x={320} y={312} size={26} weight={600} color={SOFT} opacity={win(T, W.story, 0.4)}>
            only the story
          </Txt>
        </g>
      )}
      {HUNKS.map((x, k) => {
        if (k === NEVER) return null;
        const u = lineLit(k > NEVER ? k - 1 : k);
        if (u <= 0.01) return null;
        return (
          <g key={k} opacity={u}>
            <circle cx={x} cy={TAPE_TOP + 26} r={26} fill={rgba(GREEN, 0.25)} />
            <circle cx={x} cy={TAPE_TOP + 26} r={14} fill={GREEN} />
          </g>
        );
      })}
      <Txt x={70} y={76} size={32} weight={800} anchor="start" color={GREEN_T} opacity={finalLbl}>
        every changed line:
      </Txt>
      <Txt x={70} y={116} size={30} weight={700} anchor="start" color={GREEN_T} opacity={finalLbl}>
        executed, waived, or gone
      </Txt>

      {/* ── the critic and the skeptic ── */}
      {critOp > 0.01 && (
        <g opacity={critOp}>
          <CriticToken uid={`${UID}-c`} x={crx} y={cry + bob} r={44} tilt={markPulse * 10} />
          {bubble > 0.01 && (
            <g opacity={bubble}>
              <path d={`M ${crx - 46} ${cry - 112} h 92 a 12 12 0 0 1 12 12 v 30 a 12 12 0 0 1 -12 12 h -30 l -16 16 l -2 -16 h -44 a 12 12 0 0 1 -12 -12 v -30 a 12 12 0 0 1 12 -12 z`} fill="#161d2b" stroke={SOFT} strokeWidth={2.5} />
            </g>
          )}
          <Txt x={crx} y={cry + 70} size={28} weight={700} color={RED_T} opacity={freshLbl}>
            fresh session
          </Txt>
          <Txt x={crx} y={cry + 70} size={28} weight={700} color={RED_T} opacity={leadLbl}>
            lead critic
          </Txt>
        </g>
      )}
      {skepIn > 0.01 && (
        <g>
          {tether > 0.01 && <line x1={crx + 30} y1={cry + bob - 20} x2={SKEP.x - 18} y2={SKEP.y + 10} stroke={AMBER} strokeWidth={4} opacity={tether} />}
          <SkepticToken x={SKEP.x} y={SKEP.y} r={24 + bump(T, W.cross + 0.6, 0.8) * 6} opacity={skepIn} />
          <Txt x={SKEP.x} y={SKEP.y + 50} size={24} weight={700} color={AMBER_T} opacity={skepLbl}>
            skeptic
          </Txt>
          {flight > 0 && flight < 1 && <Flag x={lerp(crx, SKEP.x, ease.move(flight))} y={lerp(cry - 30, SKEP.y, ease.move(flight)) - Math.sin(flight * Math.PI) * 40} />}
        </g>
      )}
      <Txt x={1060} y={288} size={26} weight={700} color={AMBER_T} opacity={checksLbl}>
        skeptic checks every finding
      </Txt>
      <Txt x={1060} y={322} size={26} weight={700} color={AMBER_T} opacity={aloneLbl}>
        critic never convicts alone
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
