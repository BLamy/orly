// Effect, chapter 5: why lazy wins. A grey Promise starts the moment it is born and is spent after one rejection;
// the cream Effect card waits until a fiber picks it up, so it can be retried, timed out and recovered by name.
// It ends on the one card with a retry loop and a clock around it, and a payment that must not be charged twice.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BLUE_LIT,
  CARD_INK,
  Card,
  CastDefs,
  Chute,
  Cross,
  DIM,
  Dust,
  Example,
  FROST,
  Fiber,
  GOLD_LIT,
  GREEN,
  GREEN_LIT,
  INK,
  RED,
  RED_LIT,
  SOFT,
  Socket,
  Strike,
  Tag,
  Tick,
  Txt,
  TypeLine,
  blip,
  clamp01,
  effectType,
  lerp,
  mix,
  mono,
  monoW,
  path,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'effect-type-5';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const w0 = { rivalry: voice.on(0, 'rivalry'), future: voice.on(0, 'future'), promise: voice.on(0, 'the promise'), lazy: voice.on(0, 'lazy') };
const w1 = {
  at: voice.at(1),
  born: voice.on(1, 'born'),
  already: voice.on(1, 'already running'),
  creating: voice.on(1, 'Creating'),
  starting: voice.on(1, 'starting'),
  same: voice.on(1, 'same event'),
  gap: voice.on(1, 'no gap'),
};
const w2 = {
  at: voice.at(2),
  settles: voice.on(2, 'settles'),
  caches: voice.on(2, 'caches'),
  failed: voice.on(2, 'request failed'),
  spent: voice.on(2, 'spent'),
  rebuild: voice.on(2, 'rebuild'),
};
const w3 = { at: voice.at(3), honest: voice.on(3, 'honest'), silent: voice.on(3, 'silent'), wrong: voice.on(3, 'What can go'), shrugs: voice.on(3, 'just shrugs') };
const w4 = {
  at: voice.at(4),
  effect: voice.on(4, 'as an Effect'),
  sits: voice.on(4, 'sits'),
  fiber: voice.on(4, 'fiber'),
  creation: voice.on(4, 'Creation'),
  execution: voice.on(4, 'execution'),
  gap: voice.on(4, 'that gap'),
};
const w5 = {
  at: voice.at(5),
  one: voice.on(5, 'attempt one'),
  survives: voice.on(5, 'survives'),
  retry: voice.on(5, 'Retry'),
  two: voice.on(5, 'attempt two'),
  three: voice.on(5, 'attempt three'),
  lands: voice.on(5, 'lands'),
};
const w6 = {
  at: voice.at(6),
  races: voice.on(6, 'races'),
  time: voice.on(6, 'time runs out'),
  interrupted: voice.on(6, 'interrupted'),
  signal: voice.on(6, 'its signal'),
  only: voice.on(6, 'Only a fetch'),
};
const w7 = { at: voice.at(7), typed: voice.on(7, 'typed'), red: voice.on(7, 'the red channel'), recovery: voice.on(7, 'recovery'), guess: voice.on(7, 'not a guess') };
const w8 = {
  at: voice.at(8),
  frozen: voice.on(8, 'immutable'),
  success: voice.on(8, 'success'),
  failure: voice.on(8, 'failure'),
  requirements: voice.on(8, 'requirements'),
  pipes: voice.on(8, 'Pipes'),
  fibers: voice.on(8, 'Fibers'),
};
const w9 = {
  at: voice.at(9),
  retry: voice.on(9, 'retry and'),
  timeout: voice.on(9, 'timeout'),
  runs: voice.on(9, 'runs everything'),
  payment: voice.on(9, 'payment'),
  key: voice.on(9, 'idempotency'),
};

// ── layout ─────────────────────────────────────────────────────────────────
const UP_Y = 160; // the Promise lane
const LO_Y = 370; // the Effect lane
const OBJ_X = 200;
const AX0 = 470;
const AX1 = 960;
const SERVER = { x: 1130, y: 280, w: 120, h: 330 };
const CARD5 = { x: 300, y: 270, w: 380, h: 220 };
const FINAL = { x: 500, y: 250, w: 500, h: 280 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function PromiseOrb({ x, y, r, spent, opacity }: { x: number; y: number; r: number; spent: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const base = mix('#b9c3d1', '#5d6674', spent);
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + r + 10} rx={r * 0.9} ry={r * 0.18} fill="rgba(0,0,0,0.4)" />
      <circle cx={x} cy={y} r={r} fill={base} />
      <circle cx={x} cy={y} r={r} fill={`url(#${UID}-orb)`} />
      <ellipse cx={x - r * 0.32} cy={y - r * 0.4} rx={r * 0.34} ry={r * 0.2} fill="#ffffff" opacity={0.55 * (1 - spent * 0.7)} />
    </g>
  );
}
function Server({ opacity, lit, label }: { opacity: number; lit: number; label: string }) {
  if (opacity <= 0.01) return null;
  const { x, y, w, h } = SERVER;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill="#1b2230" stroke={mix('#6b7a92', '#ffffff', lit)} strokeWidth={3} />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <rect x={x - w / 2 + 14} y={y - h / 2 + 22 + i * 50} width={w - 28} height={34} rx={6} fill="#252f40" />
          <circle cx={x + w / 2 - 26} cy={y - h / 2 + 39 + i * 50} r={5} fill={i % 2 ? GREEN_LIT : GOLD_LIT} opacity={0.5 + 0.5 * lit} />
        </g>
      ))}
      <Txt x={x} y={y + h / 2 + 30} size={26} color={SOFT}>
        {label}
      </Txt>
    </g>
  );
}
function Packet({ x, y, kind, opacity }: { x: number; y: number; kind: 'go' | 'bad' | 'good'; opacity: number }) {
  if (opacity <= 0.01) return null;
  const c = kind === 'go' ? GOLD_LIT : kind === 'bad' ? RED_LIT : GREEN_LIT;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={20} fill={rgbaHex(c, 0.25)} />
      <circle cx={x} cy={y} r={11} fill={c} />
      {kind === 'bad' && <Cross x={x} y={y - 34} r={11} w={5} />}
      {kind === 'good' && <Tick x={x} y={y - 34} r={12} w={5} />}
    </g>
  );
}
function rgbaHex(c: string, a: number) {
  const h = c.replace('#', '');
  return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
}
/** A request's flight there and back: p 0..1 out, 1..2 back */
function flight(T: number, out: number, outDur: number, back: number, backDur: number) {
  if (T < out) return -1;
  if (T < out + outDur) return (T - out) / outDur;
  if (T < back) return 1;
  if (T < back + backDur) return 1 + (T - back) / backDur;
  return 2;
}
function Axis({ y, opacity, marks, gap }: { y: number; opacity: number; marks: { x: number; label: string; color: string; p: number; below?: boolean }[]; gap?: { x0: number; x1: number; p: number; label: string; color: string } }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <line x1={AX0} x2={AX1} y1={y} y2={y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
      <path d={`M ${AX1} ${y - 8} L ${AX1 + 16} ${y} L ${AX1} ${y + 8} Z`} fill={DIM} />
      <Txt x={AX1 + 26} y={y} size={22} color={DIM} anchor="start" weight={500}>
        time
      </Txt>
      {marks.map((m, i) =>
        m.p > 0.01 ? (
          <g key={i} opacity={m.p} transform={`translate(0,${(1 - m.p) * (m.below ? 20 : -20)})`}>
            <line x1={m.x} x2={m.x} y1={m.below ? y + 6 : y - 36} y2={m.below ? y + 36 : y - 6} stroke={m.color} strokeWidth={5} strokeLinecap="round" />
            <Txt x={m.x} y={m.below ? y + 56 : y - 54} size={28} color={m.color}>
              {m.label}
            </Txt>
          </g>
        ) : null,
      )}
      {gap && gap.p > 0.01 && (
        <g opacity={gap.p}>
          <path d={`M ${gap.x0 + 8} ${y + 22} L ${gap.x0 + 8} ${y + 32} L ${gap.x1 - 8} ${y + 32} L ${gap.x1 - 8} ${y + 22}`} fill="none" stroke={gap.color} strokeWidth={4} />
          <Txt x={(gap.x0 + gap.x1) / 2} y={y + 58} size={28} color={gap.color} weight={700}>
            {gap.label}
          </Txt>
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0 → lanes ──
  const toLanes = win(T, w1.at, 1.0, ease.move);
  const orb = { x: lerp(380, OBJ_X, toLanes), y: lerp(270, UP_Y, toLanes), r: lerp(96, 62, toLanes) };
  const bornPop = 1 + 0.15 * blip(T, w1.born - 0.1, 0.6);
  const upperOut = win(T, w5.at, 0.8, ease.move);
  const orbOp = win(T, 0.1, 0.5) * (1 - upperOut);
  const vsOp = span(T, w0.rivalry - 0.2, w1.at, 0.5, 0.5);
  const clockOp = span(T, w0.future, w1.at, 0.5, 0.5);
  const qOp = span(T, w0.lazy - 0.1, w1.at, 0.5, 0.5);
  const whyLazy = span(T, w0.lazy, w1.at, 0.5, 0.5);

  // the Effect card: line 0 right, lower lane 1–4, centre 5–7, final 8–9
  const card = path(T, { x: 900, y: 270, w: 330, h: 210 }, [
    { at: w1.at, dur: 1.0, to: { x: 230, y: LO_Y, w: 300, h: 150 } },
    { at: w4.effect - 0.4, dur: 0.8, to: { x: 240, y: LO_Y, w: 360, h: 160 } },
    { at: w5.at, dur: 1.0, to: { x: CARD5.x, y: CARD5.y, w: CARD5.w, h: CARD5.h } },
    { at: w8.at, dur: 1.2, to: { x: FINAL.x, y: FINAL.y, w: FINAL.w, h: FINAL.h } },
  ]);
  const cardTitle = T < w4.effect ? 'Effect' : T < w8.success ? 'Effect<Response, Error>' : '';
  const cardFrost = clamp01(win(T, w4.sits, 0.8) * (1 - win(T, w4.fiber + 0.5, 0.8)) + span(T, w8.frozen, D + 1, 0.8, 0.5));
  const cardGlow = Math.max(span(T, w4.fiber + 0.5, w5.at, 0.4, 0.5), blip(T, w5.survives, 1.4), blip(T, w5.retry + 1.6, 1.0));

  // lower lane bits
  const lowerGlow = blip(T, w4.effect, 1.2);
  const effFiber = win(T, w4.fiber - 0.3, 1.0, ease.move);
  const fiberLane = { x: lerp(-40, card.x, effFiber), y: card.y + card.h / 2 + 6 };
  const fiberOp = effFiber * (1 - win(T, w7.at, 0.6));

  // server
  const serverOp = Math.max(span(T, w1.already - 0.2, w3.at, 0.5, 0.5), span(T, w4.sits, w7.at, 0.5, 0.6));
  const serverLabel = T > w5.at ? 'server (flaky)' : 'server';

  // ── line 1: promise runs at once ──
  const req1 = flight(T, w1.already, 1.0, w2.settles - 0.8, 0.8);
  const running = span(T, w1.already, w2.settles, 0.3, 0.3);
  const alreadyLabel = span(T, w1.already, w1.creating - 0.3, 0.4, 0.4);
  const upAxis = Math.max(span(T, w1.creating - 0.2, w2.at, 0.5, 0.5), span(T, w4.creation - 0.2, w5.at, 0.5, 0.5));
  const upCreate = Math.max(win(T, w1.creating, 0.5, ease.pop) * (1 - win(T, w2.at, 0.5)), win(T, w4.creation, 0.5, ease.pop));
  const upStart = Math.max(win(T, w1.starting, 0.5, ease.pop) * (1 - win(T, w2.at, 0.5)), win(T, w4.creation + 0.3, 0.5, ease.pop));
  const sameRing = blip(T, w1.same, 1.2);
  const noGap = Math.max(span(T, w1.gap, w2.at, 0.4, 0.5), span(T, w4.creation + 0.6, w5.at, 0.4, 0.5));

  // ── line 2: settles once, spent, rebuilt ──
  const rejected = win(T, w2.settles, 0.5);
  const lock = win(T, w2.caches, 0.6, ease.pop);
  const failedPulse = blip(T, w2.failed, 1.0);
  const spentLabel = span(T, w2.spent, w3.at, 0.4, 0.5);
  const settledLabel = span(T, w2.settles + 0.4, w3.at, 0.4, 0.5);
  const orb2 = win(T, w2.rebuild, 0.6, ease.pop) * (1 - win(T, w3.at, 0.5));
  const req2 = flight(T, w2.rebuild + 0.3, 1.0, D + 10, 1);
  const rebuildLabel = span(T, w2.rebuild + 0.2, w3.at, 0.4, 0.5);

  // ── line 3: Promise<Response> ──
  const typeOp = span(T, w3.at + 0.1, w4.at, 0.5, 0.5);
  const respGlow = win(T, w3.honest, 0.5);
  const slot = win(T, w3.silent, 0.5);
  const qPulse = 1 + 0.25 * blip(T, w3.wrong, 0.8);
  const shrug = win(T, w3.shrugs - 0.3, 0.5);
  const orbShrinkL3 = win(T, w3.at, 0.6) * (1 - win(T, w4.at, 0.6));

  // ── line 4: the gap ──
  const loCreate = win(T, w4.creation, 0.5, ease.pop);
  const loRun = win(T, w4.execution, 0.5, ease.pop);
  const loGap = win(T, w4.gap, 0.6);
  const loAxis = span(T, w4.creation - 0.2, w5.at, 0.5, 0.5);
  const noArrows = span(T, w4.sits + 0.3, w4.fiber, 0.4, 0.4);

  // ── line 5: retry ──
  const P0 = CARD5.x + CARD5.w / 2 + 20;
  const P1 = SERVER.x - SERVER.w / 2 - 10;
  const PY = CARD5.y;
  const att = [
    flight(T, w5.one - 0.8, 0.7, w5.one - 0.1, 0.6),
    flight(T, w5.two - 0.9, 0.6, w5.two - 0.2, 0.5),
    flight(T, w5.three - 0.6, 0.5, w5.three + 0.0, 0.5),
  ];
  const attRow = (i: number) => span(T, [w5.one + 0.4, w5.two + 0.5, w5.lands][i], w6.at, 0.3, 0.5);
  const retryLoop = span(T, w5.retry, w6.at, 0.6, 0.5);
  const retryCode = span(T, w5.retry + 0.3, w6.at, 0.5, 0.5);
  const respIn = span(T, w5.lands, w6.at, 0.4, 0.5);

  // ── line 6: timeout ──
  const clockBar = span(T, w6.races - 0.2, w7.at, 0.4, 0.5);
  const clockFill = clamp01((T - w6.races) / (w6.time + 0.6 - w6.races));
  const slowReq = T >= w6.races && T < w6.only ? clamp01((T - w6.races) / 8) * 0.6 : -1;
  const cut = win(T, w6.interrupted, 0.4);
  const flag = span(T, w6.signal, w7.at, 0.4, 0.5);
  const twoFetch = span(T, w6.only - 0.1, w7.at, 0.5, 0.5);
  const keepGoing = clamp01((T - w6.only) / 2.4);
  const stopAt = 0.42;

  // ── line 7: typed recovery ──
  const eChute = span(T, w7.typed - 0.3, D + 1, 0.6, 0.5);
  const httpOut = win(T, w7.red, 0.8, ease.move);
  const httpOp = span(T, w7.red, w8.at, 0.3, 0.5);
  const fork = span(T, w7.recovery, w8.at, 0.6, 0.5);
  const checked = win(T, w7.recovery + 0.6, 0.4, ease.pop);
  const catchOp = span(T, w7.guess - 0.1, w8.at, 0.4, 0.5);
  const catchStrike = win(T, w7.guess + 0.5, 0.5, ease.move);
  const typeAfter = span(T, w7.recovery + 0.8, w8.at, 0.5, 0.5);

  // ── line 8: the journey ──
  const frozenLabel = span(T, w8.frozen, w9.at, 0.5, 0.5);
  const titleU = win(T, w8.success - 0.6, 0.5);
  const aIn = win(T, w8.success, 0.5, ease.pop);
  const rIn = win(T, w8.requirements, 0.5, ease.pop);
  const pipeIn = span(T, w8.pipes, w9.at, 0.7, 0.5);
  const exitIn = span(T, w8.fibers, w9.at, 0.6, 0.5);
  const fiberRun = win(T, w8.fibers, 1.0, ease.move);

  // ── line 9: free retry and timeout; the payment ──
  const loop9 = win(T, w9.retry, 0.6);
  const clock9 = win(T, w9.timeout, 0.6);
  const pay1 = win(T, w9.runs - 0.2, 0.5, ease.pop);
  const pay2 = win(T, w9.runs + 0.6, 0.5, ease.pop);
  const allAgain = win(T, w9.runs, 0.5);
  const keyIn = win(T, w9.key - 0.5, 0.6, ease.pop);
  const grey = win(T, w9.key + 0.4, 0.6);

  const loop = (cx: number, cy: number, r: number, op: number, color: string, label: string, labelX: number, labelY: number) =>
    op > 0.01 ? (
      <g opacity={op}>
        <g transform={`rotate(${T * 50},${cx},${cy})`}>
          <path d={`M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`} fill="none" stroke={color} strokeWidth={4} />
          <path d={`M ${cx - 12} ${cy - r - 10} L ${cx + 2} ${cy - r} L ${cx - 12} ${cy - r + 10}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
        </g>
        <Txt x={labelX} y={labelY} size={28} color={color} weight={700}>
          {label}
        </Txt>
      </g>
    ) : null;

  const titleParts = effectType('A', 'E', 'R');

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-orb`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="0.6" stopColor="rgba(255,255,255,0)" />
          <stop offset="1" stopColor="rgba(0,0,0,0.45)" />
        </radialGradient>
      </defs>
      <Dust T={T} />

      {/* ── line 0 ── */}
      <Txt x={640} y={272} size={56} color={INK} weight={800} opacity={vsOp}>
        vs
      </Txt>
      {clockOp > 0.01 && (
        <g opacity={clockOp} transform={`translate(380,110)`}>
          <circle r={34} fill="#1c2433" stroke={SOFT} strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-22} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={0} x2={16 * Math.cos(T * 1.5)} y2={16 * Math.sin(T * 1.5)} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Txt x={900} y={110} size={72} color={GOLD_LIT} weight={800} opacity={qOp}>
        ?
      </Txt>
      <Txt x={900} y={430} size={34} color={GOLD_LIT} weight={700} opacity={whyLazy}>
        why lazy?
      </Txt>

      {/* ── the server ── */}
      <Server opacity={serverOp} lit={0.4 + 0.6 * running} label={serverLabel} />
      <Txt x={SERVER.x - 84} y={LO_Y - 10} size={24} color={DIM} opacity={noArrows} anchor="end">
        <tspan>nothing sent</tspan>
      </Txt>

      {/* ── the Promise lane ── */}
      {orbOp > 0.01 && (
        <g>
          <g transform={`translate(${orb.x},${orb.y}) scale(${bornPop * (1 - 0.25 * orbShrinkL3)}) translate(${-orb.x},${-orb.y})`}>
            <PromiseOrb x={orb.x} y={orb.y} r={orb.r} spent={rejected} opacity={orbOp} />
            {running > 0.01 && (
              <g opacity={running} transform={`rotate(${T * 220},${orb.x},${orb.y})`}>
                <circle cx={orb.x} cy={orb.y} r={orb.r + 14} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeDasharray="40 22" />
              </g>
            )}
            {lock > 0.01 && (
              <g opacity={lock * orbOp} transform={`translate(${orb.x},${orb.y + 6}) scale(${0.6 + 0.4 * lock})`}>
                <path d="M -16 -6 L -16 -20 A 16 16 0 0 1 16 -20 L 16 -6" fill="none" stroke="#e8edf3" strokeWidth={6} />
                <rect x={-24} y={-8} width={48} height={38} rx={6} fill="#e8edf3" />
                <circle cx={0} cy={8} r={5} fill="#3b4250" />
              </g>
            )}
          </g>
          <Txt x={orb.x} y={orb.y + orb.r + (toLanes > 0.5 ? 34 : 44)} size={toLanes > 0.5 ? 28 : 36} color={mix('#e2e8f0', '#8b95a5', rejected)} weight={700} opacity={orbOp}>
            Promise
          </Txt>
          <Txt x={orb.x + orb.r + 24} y={orb.y - 10} size={28} color={GOLD_LIT} anchor="start" opacity={alreadyLabel * (1 - rejected)}>
            already running
          </Txt>
          <Txt x={orb.x + orb.r + 24} y={orb.y - 10} size={28} color={RED_LIT} anchor="start" opacity={settledLabel}>
            settled: rejected
          </Txt>
          <Txt x={orb.x + orb.r + 24} y={orb.y + 28} size={28} color={DIM} anchor="start" opacity={spentLabel}>
            spent
          </Txt>
          {failedPulse > 0.01 && <circle cx={orb.x} cy={orb.y} r={orb.r + 10 + 20 * failedPulse} fill="none" stroke={RED_LIT} strokeWidth={4} opacity={failedPulse} />}
        </g>
      )}
      {/* request of the first promise: arc above the lane */}
      {req1 >= 0 && req1 < 2 && T < w3.at && (
        <Packet
          x={req1 <= 1 ? lerp(OBJ_X + 60, SERVER.x - 70, req1) : lerp(SERVER.x - 70, OBJ_X + 60, req1 - 1)}
          y={UP_Y - 80 - Math.sin(Math.PI * (req1 % 1)) * 30}
          kind={req1 <= 1 ? 'go' : 'bad'}
          opacity={1}
        />
      )}
      {/* the rebuilt promise */}
      {orb2 > 0.01 && (
        <g>
          <PromiseOrb x={OBJ_X + 560} y={UP_Y} r={50} spent={0} opacity={orb2} />
          <g opacity={orb2} transform={`rotate(${T * 220},${OBJ_X + 560},${UP_Y})`}>
            <circle cx={OBJ_X + 560} cy={UP_Y} r={64} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeDasharray="34 20" />
          </g>
          <Txt x={OBJ_X + 560} y={UP_Y + 86} size={26} color={SOFT} opacity={rebuildLabel}>
            retry = build a new one
          </Txt>
        </g>
      )}
      {req2 >= 0 && req2 <= 1 && orb2 > 0.01 && (
        <Packet x={lerp(OBJ_X + 620, SERVER.x - 70, req2)} y={UP_Y - 40} kind="go" opacity={orb2} />
      )}
      {/* the upper axis: create = start */}
      <Axis
        y={UP_Y + 8}
        opacity={upAxis * (1 - win(T, w2.at, 0.5)) + (T > w4.at ? upAxis : 0)}
        marks={[
          { x: AX0 + 60, label: 'create', color: BLUE_LIT, p: upCreate },
          { x: AX0 + 60, label: 'start', color: GOLD_LIT, p: upStart, below: true },
        ]}
      />
      {sameRing > 0.01 && <circle cx={AX0 + 60} cy={UP_Y + 8} r={12 + 30 * sameRing} fill="none" stroke={INK} strokeWidth={3} opacity={sameRing} />}
      <Txt x={AX0 + 250} y={UP_Y - 40} size={30} color={INK} weight={700} opacity={span(T, w1.same, w2.at, 0.4, 0.5) + (T > w4.at ? noGap : 0)}>
        create = start
      </Txt>
      <Txt x={AX0 + 250} y={UP_Y + 50} size={30} color={RED_LIT} weight={700} opacity={noGap}>
        no gap
      </Txt>

      {/* line 3: the Promise's type */}
      {typeOp > 0.01 && (
        <g opacity={typeOp}>
          <TypeLine
            x={420}
            y={UP_Y}
            anchor="start"
            size={52}
            parts={[
              ['Promise<', '#e2e8f0'],
              ['Response', mix('#e2e8f0', GREEN_LIT, respGlow)],
              ['>', '#e2e8f0'],
            ]}
          />
          {slot > 0.01 && (
            <g opacity={slot}>
              <rect x={420 + monoW('Promise<Response>', 52) + 30} y={UP_Y - 36} width={150} height={72} rx={12} fill="none" stroke="#8b95a5" strokeWidth={3} strokeDasharray="10 8" />
              <Txt x={420 + monoW('Promise<Response>', 52) + 105} y={UP_Y + 2} size={52 * qPulse} color="#8b95a5" weight={800}>
                ?
              </Txt>
            </g>
          )}
          <Txt x={1040} y={UP_Y + 70} size={28} color={SOFT} opacity={shrug}>
            errors: not in the type
          </Txt>
        </g>
      )}

      {/* ── the Effect card ── */}
      {(
        <g>
          <Card
            uid={UID}
            x={card.x}
            y={card.y}
            w={card.w}
            h={card.h}
            title={cardTitle}
            titleSize={Math.min(cardTitle.length > 10 ? 24 : 32, (card.w - 50) / (0.6 * cardTitle.length))}
            frost={cardFrost}
            T={T}
            glow={Math.max(cardGlow, lowerGlow)}
          >
            {T < w8.at ? (
              <Txt x={card.x} y={card.y + card.h * 0.16} size={card.w > 360 ? 32 : 28} color={CARD_INK} font={mono} weight={700}>
                fetch(url)
              </Txt>
            ) : null}
          </Card>
          {titleU > 0.01 && <TypeLine x={card.x} y={card.y - card.h / 2 + 28} parts={titleParts} size={38} opacity={titleU} />}
        </g>
      )}
      {/* line 4: the fiber picks the card up */}
      <Fiber uid={UID} x={fiberLane.x} y={fiberLane.y} r={20} opacity={fiberOp * (1 - cut * 0.6)} T={T} glow={1 - cut} />
      <Txt x={fiberLane.x + 30} y={fiberLane.y + 40} size={24} color={GOLD_LIT} anchor="start" opacity={span(T, w4.fiber, w5.at, 0.4, 0.4)}>
        fiber = one running program
      </Txt>
      <Txt x={card.x + card.w / 2 + 24} y={LO_Y - 40} size={28} color={FROST} anchor="start" opacity={span(T, w4.sits, w4.fiber, 0.4, 0.4)}>
        inert
      </Txt>
      <Axis
        y={LO_Y + 8}
        opacity={loAxis}
        marks={[
          { x: AX0 + 60, label: 'create', color: BLUE_LIT, p: loCreate },
          { x: AX1 - 80, label: 'run', color: GOLD_LIT, p: loRun },
        ]}
        gap={{ x0: AX0 + 60, x1: AX1 - 80, p: loGap, label: 'a decision goes here', color: GREEN_LIT }}
      />

      {/* ── line 5: retry ── */}
      {att.map((p, i) => {
        if (p < 0 || p >= 2 || T > w6.at + 0.5) return null;
        const back = p > 1;
        const x = back ? lerp(P1, P0, p - 1) : lerp(P0, P1, p);
        const kind = !back ? 'go' : i === 2 ? 'good' : 'bad';
        return <Packet key={i} x={x} y={PY} kind={kind} opacity={1} />;
      })}
      {T > w5.at && T < w7.at + 0.6 && (
        <line x1={P0} x2={P1} y1={PY} y2={PY} stroke="#56627a" strokeWidth={3} strokeDasharray="6 8" opacity={(1 - twoFetch) * win(T, w5.at, 0.6) * (1 - win(T, w7.at, 0.5))} />
      )}
      {[0, 1, 2].map((i) => (
        <g key={i} opacity={attRow(i)}>
          <Txt x={560} y={110 + i * 46} size={32} color={i === 2 ? GREEN_LIT : RED_LIT} anchor="start" weight={700}>
            {`attempt ${i + 1} ${i === 2 ? '✓' : '✗'}`}
          </Txt>
        </g>
      ))}
      {loop(CARD5.x, CARD5.y, 222, retryLoop, GOLD_LIT, '', 0, 0)}
      <Txt x={760} y={450} size={28} color={GOLD_LIT} font={mono} weight={700} opacity={retryCode}>
        {'retry(task, { times: 5 })'}
      </Txt>
      <Tag x={P0 + 10} y={PY + 52} text="Response" color={GREEN} opacity={respIn} size={24} />

      {/* ── line 6: timeout ── */}
      {clockBar > 0.01 && (
        <g opacity={clockBar * (1 - twoFetch)}>
          <rect x={P0} y={PY + 90} width={P1 - P0} height={22} rx={11} fill="#1c2433" stroke="#56627a" strokeWidth={2} />
          <rect x={P0} y={PY + 90} width={(P1 - P0) * clockFill} height={22} rx={11} fill={mix(GOLD_LIT, RED_LIT, clockFill)} />
          <Txt x={P0 + 10} y={PY + 140} size={26} color={SOFT} anchor="start">
            timeout clock
          </Txt>
        </g>
      )}
      {slowReq >= 0 && <Packet x={lerp(P0, P1, slowReq)} y={PY} kind="go" opacity={1 - cut} />}
      {cut > 0.01 && T < w7.at + 0.5 && (
        <g opacity={cut * (1 - win(T, w7.at, 0.4))} transform={`translate(${fiberLane.x + 50},${fiberLane.y})`}>
          <circle cx={-10} cy={14} r={9} fill="none" stroke={RED_LIT} strokeWidth={4} />
          <circle cx={10} cy={14} r={9} fill="none" stroke={RED_LIT} strokeWidth={4} />
          <line x1={-6} y1={7} x2={14} y2={-24} stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
          <line x1={6} y1={7} x2={-14} y2={-24} stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={26} y={44} size={26} color={RED_LIT} anchor="start" weight={700}>
            interrupted
          </Txt>
        </g>
      )}
      {flag > 0.01 && (
        <g opacity={flag} transform={`translate(${CARD5.x - 150},${CARD5.y - CARD5.h / 2 - 50})`}>
          <line x1={0} y1={0} x2={0} y2={-60} stroke="#e2e8f0" strokeWidth={4} />
          <path d={`M 0 -60 L 60 -48 L 0 -36 Z`} fill={RED_LIT} />
          <Txt x={74} y={-50} size={28} color={INK} anchor="start" weight={700} font={mono}>
            AbortSignal
          </Txt>
          <Txt x={74} y={-16} size={24} color={SOFT} anchor="start">
            = the cancel flag
          </Txt>
        </g>
      )}
      {twoFetch > 0.01 && (
        <g opacity={twoFetch}>
          {[0, 1].map((k) => {
            const y = PY - 60 + k * 120;
            const stopped = k === 1;
            const p = stopped ? Math.min(keepGoing, stopAt) : 0.2 + 0.8 * keepGoing;
            return (
              <g key={k}>
                <line x1={P0} x2={P1} y1={y} y2={y} stroke="#56627a" strokeWidth={3} strokeDasharray="6 8" />
                <Txt x={P0} y={y - 30} size={26} color={INK} anchor="start" font={mono} weight={700}>
                  {stopped ? 'fetch(url, { signal })' : 'fetch(url)'}
                </Txt>
                <Txt x={P1} y={y - 30} size={26} color={stopped ? RED_LIT : GOLD_LIT} anchor="end" weight={700}>
                  {stopped ? 'stops' : 'keeps running'}
                </Txt>
                <Packet x={lerp(P0, P1, p)} y={y} kind="go" opacity={stopped ? 1 - 0.5 * clamp01((keepGoing - stopAt) * 4) : 1} />
                {stopped && keepGoing >= stopAt && <Cross x={lerp(P0, P1, stopAt) + 34} y={y} r={12} w={5} opacity={clamp01((keepGoing - stopAt) * 6)} />}
              </g>
            );
          })}
        </g>
      )}

      {/* ── line 7: typed recovery ── */}
      <Chute uid={UID} x={card.x + card.w / 2} y={card.y + 50} color={RED} letter="E" lit={blip(T, w7.red, 1.4)} scale={1.3} opacity={eChute * (T < w8.at ? 1 : 1)} />
      {httpOp > 0.01 && <Tag x={lerp(card.x + card.w / 2 + 20, card.x + card.w / 2 + 100, httpOut)} y={card.y + 50} text="HttpError" color={RED} size={26} opacity={httpOp * clamp01(httpOut * 2)} />}
      {fork > 0.01 && (
        <g opacity={fork}>
          {(() => {
            const fx = card.x + card.w / 2 + 290;
            const fy = card.y + 50;
            return (
              <g>
                <path d={`M ${fx} ${fy} C ${fx + 60} ${fy}, ${fx + 60} ${fy - 90}, ${fx + 130} ${fy - 90}`} fill="none" stroke={GREEN_LIT} strokeWidth={5} />
                <path d={`M ${fx} ${fy} C ${fx + 60} ${fy}, ${fx + 60} ${fy + 90}, ${fx + 130} ${fy + 90}`} fill="none" stroke="#8b95a5" strokeWidth={5} />
                <Txt x={fx + 145} y={fy - 108} size={26} color={GREEN_LIT} anchor="start" font={mono} weight={700}>
                  HttpError
                </Txt>
                <Txt x={fx + 145} y={fy - 74} size={26} color={GREEN_LIT} anchor="start" weight={700}>
                  → recover
                </Txt>
                <Tick x={fx + 290} y={fy - 76} r={14} w={5} opacity={checked} />
                <Txt x={fx + 145} y={fy + 74} size={26} color={SOFT} anchor="start" weight={700}>
                  other errors
                </Txt>
                <Txt x={fx + 145} y={fy + 108} size={26} color={SOFT} anchor="start" weight={700}>
                  → pass through
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={640} y={72} size={30} color={INK} font={mono} weight={700} opacity={span(T, w7.recovery - 0.2, w8.at, 0.5, 0.5)}>
        {'catchTag("HttpError", …)'}
      </Txt>
      {typeAfter > 0.01 && <TypeLine x={830} y={470} parts={effectType('string', 'ValidationError', 'never')} size={30} opacity={typeAfter} />}
      <Txt x={830} y={514} size={24} color={SOFT} opacity={typeAfter}>
        the type after it, in the docs' example
      </Txt>
      {catchOp > 0.01 && (
        <g opacity={catchOp}>
          <Txt x={card.x} y={card.y + card.h / 2 + 50} size={28} color={SOFT} font={mono} weight={700}>
            {'catch (e) { ? }'}
          </Txt>
          <Strike x1={card.x - monoW('catch (e) { ? }', 28) / 2 - 8} x2={card.x + monoW('catch (e) { ? }', 28) / 2 + 8} y={card.y + card.h / 2 + 50} p={catchStrike} />
        </g>
      )}

      {/* ── line 8: the journey ── */}
      <Txt x={FINAL.x} y={FINAL.y - FINAL.h / 2 - 40} size={32} color={FROST} weight={700} opacity={frozenLabel}>
        immutable description
      </Txt>
      <Chute uid={UID} x={FINAL.x + FINAL.w / 2} y={FINAL.y - 50} color={GREEN} letter="A" scale={1.3} opacity={aIn} lit={blip(T, w8.success, 1.2)} />
      <Socket uid={UID} x={FINAL.x - FINAL.w / 2} y={FINAL.y + 10} open={0} scale={1.2} opacity={rIn} lit={blip(T, w8.requirements, 1.2)} />
      {pipeIn > 0.01 && (
        <g opacity={pipeIn}>
          <rect x={FINAL.x + FINAL.w / 2 - 10} y={FINAL.y + 100} width={lerp(0, 210, pipeIn)} height={44} rx={22} fill="#3c5a7a" stroke="#6d8db0" strokeWidth={2} />
          <Card uid={UID} x={FINAL.x + FINAL.w / 2 + 290} y={FINAL.y + 122} w={180} h={110} title="map" titleSize={24} ruled={false} T={T} opacity={clamp01(pipeIn * 2 - 1)} />
          <Txt x={FINAL.x + FINAL.w / 2 + 290} y={FINAL.y + 145} size={30} color={CARD_INK} font={mono} weight={800} opacity={clamp01(pipeIn * 2 - 1)}>
            × 2
          </Txt>
          <Txt x={FINAL.x + FINAL.w / 2 + 110} y={FINAL.y + 176} size={28} color={BLUE_LIT} weight={700}>
            pipe
          </Txt>
        </g>
      )}
      {exitIn > 0.01 && (
        <g opacity={exitIn}>
          <line x1={FINAL.x - 200} x2={FINAL.x + 80} y1={FINAL.y + FINAL.h / 2 + 40} y2={FINAL.y + FINAL.h / 2 + 40} stroke="#56627a" strokeWidth={4} strokeLinecap="round" />
          <Fiber uid={UID} x={lerp(FINAL.x - 200, FINAL.x + 80, fiberRun)} y={FINAL.y + FINAL.h / 2 + 40} r={20} T={T} />
          <g transform={`translate(${FINAL.x + 190},${FINAL.y + FINAL.h / 2 + 40})`}>
            <rect x={-60} y={-30} width={120} height={60} rx={10} fill="#151b26" stroke="#7b8aa3" strokeWidth={3} />
            <rect x={-52} y={-22} width={52} height={44} rx={6} fill={mix(GREEN, '#000000', 0.3)} />
            <rect x={0} y={-22} width={52} height={44} rx={6} fill={mix(RED, '#000000', 0.3)} />
          </g>
          <Txt x={FINAL.x + 190} y={FINAL.y + FINAL.h / 2 + 92} size={28} color={GOLD_LIT} weight={700}>
            fiber → exit
          </Txt>
        </g>
      )}

      {/* ── line 9 ── */}
      {loop(150, 150, 40, loop9, GOLD_LIT, 'retry', 150, 222)}
      {clock9 > 0.01 && (
        <g opacity={clock9} transform={`translate(${870},${100})`}>
          <circle r={34} fill="#1c2433" stroke={SOFT} strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-22} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={0} x2={18 * Math.cos(T * 2)} y2={18 * Math.sin(T * 2)} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={50} y={0} size={28} color={SOFT} anchor="start" weight={700}>
            timeout
          </Txt>
        </g>
      )}
      {[pay1, pay2].map((p, k) => {
        if (p <= 0.01) return null;
        const x = 950;
        const y = 220 + k * 140;
        const g = k === 1 ? grey : 0;
        return (
          <g key={k} opacity={p} transform={`translate(${x},${y}) scale(${0.7 + 0.3 * p})`}>
            <rect x={-80} y={-50} width={160} height={100} rx={14} fill={mix('#2f6f8f', '#4b5260', g)} stroke={mix('#9fd3ea', '#7b8494', g)} strokeWidth={3} />
            <rect x={-80} y={-26} width={160} height={16} fill={mix('#173a4c', '#3a404b', g)} />
            <Txt x={-40} y={22} size={36} color={mix('#ffffff', '#9aa3af', g)} weight={800}>
              $
            </Txt>
            <Txt x={100} y={0} size={28} color={mix(RED_LIT, '#8b95a5', g)} anchor="start" weight={700}>
              charged
            </Txt>
            {g > 0.01 && <Strike x1={92} x2={210} y={0} p={g} color="#c9d3e0" />}
          </g>
        );
      })}
      <Example x={990} y={150} opacity={pay1}>
        payment (an example)
      </Example>
      <Txt x={FINAL.x} y={FINAL.y + FINAL.h / 2 + 46} size={30} color={RED_LIT} weight={700} opacity={allAgain}>
        a retry runs it all again
      </Txt>
      {keyIn > 0.01 && (
        <g opacity={keyIn}>
          <g transform={`translate(${790},${360})`}>
            <circle r={18} fill="none" stroke={GOLD_LIT} strokeWidth={5} />
            <rect x={16} y={-4} width={46} height={8} rx={3} fill={GOLD_LIT} />
            <rect x={48} y={2} width={6} height={12} fill={GOLD_LIT} />
          </g>
          <Txt x={1000} y={444} size={28} color={GOLD_LIT} weight={800} anchor="middle">
            idempotency key
          </Txt>
          <Txt x={1000} y={478} size={26} color={GOLD_LIT} weight={600} anchor="middle">
            = a repeat can't charge twice
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
