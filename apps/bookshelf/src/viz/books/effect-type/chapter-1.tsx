// Effect, chapter 1: a plain function prints the moment it is called; wrapped in Effect.sync it becomes a frozen cream
// card that prints nothing, is copied and passed around, and only prints when a fiber runs it, twice.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CARD_INK,
  Card,
  CastDefs,
  MONO_STYLE,
  Console,
  Cross,
  DIM,
  Dust,
  FROST,
  Fiber,
  GOLD_LIT,
  INK,
  RED_LIT,
  SOFT,
  Strike,
  Txt,
  blip,
  cardBar,
  clamp01,
  lerp,
  mix,
  mono,
  monoW,
  num,
  path,
  span,
  win,
} from './cast';
import type { ConsoleLine } from './cast';

const voice = voiceTrack(recording);
const UID = 'effect-type-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const w0 = {
  whatIf: voice.on(0, 'What if'),
  program: voice.on(0, 'whole program'),
  value: voice.on(0, 'value'),
  hold: voice.on(0, 'hold'),
  copy: voice.on(0, 'copy'),
  hand: voice.on(0, 'hand around'),
  number: voice.on(0, 'number'),
};
const w1 = {
  at: voice.at(1),
  call: voice.on(1, 'Call'),
  define: voice.on(1, 'Definition'),
  exec: voice.on(1, 'execution'),
  together: voice.on(1, 'together'),
};
const w2 = {
  at: voice.at(2),
  wrap: voice.on(2, 'wrap'),
  out: voice.on(2, 'Out comes'),
  frozen: voice.on(2, 'immutable'),
  look: voice.on(2, 'look'),
  nothing: voice.on(2, 'Nothing happened'),
};
const w3 = {
  at: voice.at(3),
  copy: voice.on(3, 'Copy'),
  list: voice.on(3, 'Put the copies'),
  pass: voice.on(3, 'Pass'),
  world: voice.on(3, 'world'),
};
const w4 = {
  at: voice.at(4),
  describes: voice.on(4, 'describes'),
  recipe: voice.on(4, 'recipe'),
  not: voice.on(4, 'not a meal'),
};
const w5 = {
  at: voice.at(5),
  hand: voice.on(5, 'hand'),
  run: voice.on(5, 'Run sync'),
  feeds: voice.on(5, 'feeds'),
  evaluates: voice.on(5, 'evaluates'),
  prints: voice.on(5, 'now the console'),
};
const w6 = {
  at: voice.at(6),
  survives: voice.on(6, 'survives'),
  again: voice.on(6, 'run it again'),
  same: voice.on(6, 'Same recipe'),
  second: voice.on(6, 'second meal'),
  tryIt: voice.on(6, 'Try'),
  already: voice.on(6, 'already'),
};
const w7 = {
  at: voice.at(7),
  creating: voice.on(7, 'Creating'),
  running: voice.on(7, 'Running'),
  separate: voice.on(7, 'separate'),
  composing: voice.on(7, 'composing'),
};

// ── layout ─────────────────────────────────────────────────────────────────
const SEVEN = { x: 330, y: 280 };
const PROG = { x: 650, y: 280 };
const CODE_SIZE = 40;
const LOOSE = { x: 70, y: 200, k: 1 };
const BIG = { x: 450, y: 240, w: 640, h: 320 };
const CON = { x: 870, y: 100, w: 330, h: 300 };
const TRACK_Y = 462;
const TRACK = { x0: 110, x1: 790 };
const FIBER_HOME = 150;
const ROW = [300, 500, 700];
const ROW_W = 180;
const ROW_H = 140;
const COMPOSE = [175, 450, 725];
const SMALL = { w: 230, h: 170 };

function cardCodeOrigin(c: { x: number; y: number; w: number; h: number }) {
  const bar = cardBar(c.h);
  return { x: c.x - c.w / 2 + 52, y: c.y - c.h / 2 + bar + 66, k: 0.8 * (c.w / 640) };
}

// skeleton code bars for the program in line 0: [indent, length, colour]
const SKELETON: [number, number, string][] = [
  [0, 0.62, '#7fb4e6'],
  [0.12, 0.74, '#c9b3f2'],
  [0.12, 0.46, '#f2c77a'],
  [0.24, 0.58, '#8fd6b0'],
  [0.12, 0.36, '#f29a8f'],
  [0, 0.28, '#7fb4e6'],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function SevenTile({ x, y, opacity, pulse }: { x: number; y: number; opacity: number; pulse: number }) {
  if (opacity <= 0.01) return null;
  const s = 1 + 0.06 * pulse;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={150} rx={120} ry={16} fill={`url(#${UID}-shadow)`} />
      <rect x={-110} y={-130} width={220} height={260} rx={22} fill="#1a2332" stroke="#5d7390" strokeWidth={2.5} />
      <rect x={-110} y={-130} width={220} height={260} rx={22} fill={`url(#${UID}-glowB)`} />
      <line x1={-88} x2={88} y1={-128} y2={-128} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
      <text x={0} y={8} fontSize={190} fontFamily={mono}
          style={MONO_STYLE} fontWeight={700} fill={INK} textAnchor="middle" dominantBaseline="middle">
        7
      </text>
    </g>
  );
}

function Skeleton({ x, y, w, rowH, barH, opacity }: { x: number; y: number; w: number; rowH: number; barH: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {SKELETON.map(([ind, len, c], i) => (
        <rect key={i} x={x + ind * w} y={y + i * rowH - barH / 2} width={len * w} height={barH} rx={barH / 2} fill={c} />
      ))}
    </g>
  );
}

const codeStyle = MONO_STYLE;

/** The code, drawn at 40px in local units, from loose (line 1) to wrapped (line 2). */
function Code({ ox, oy, k, inkMix, wrapU, callU, callFlash, thaw, opacity }: {
  ox: number;
  oy: number;
  k: number;
  /** 0 = light on the dark stage, 1 = dark ink on the card */
  inkMix: number;
  wrapU: number;
  callU: number;
  callFlash: number;
  thaw: number;
  opacity: number;
}) {
  if (opacity <= 0.01) return null;
  const base = mix(mix('#eef2f7', CARD_INK, inkMix), '#7a4a00', thaw * 0.6);
  const kw = mix('#8fb8e8', BLUE, inkMix);
  const str = mix('#f2c77a', '#9a5b12', inkMix);
  const line = (y: number, op: number, dx: number, parts: [string, string, number?][]) =>
    op > 0.01 ? (
      <text x={dx} y={y} fontSize={CODE_SIZE} fontFamily={mono} fontWeight={600} opacity={op} dominantBaseline="middle" style={codeStyle} xmlSpace="preserve">
        {parts.map(([t, c, o], i) => (
          <tspan key={i} fill={c} fillOpacity={o ?? 1}>
            {t}
          </tspan>
        ))}
      </text>
    ) : null;
  return (
    <g opacity={opacity} transform={`translate(${ox},${oy}) scale(${k})`}>
      {line(0, 1 - wrapU, -30 * wrapU, [['const hello = ', kw], ['() =>', base]])}
      {line(0, wrapU, 30 * (1 - wrapU), [['Effect.sync(', kw], ['() =>', base]])}
      {line(60, 1, 48, [['console.log(', base], ['"hello"', str], [')', base], [')', kw, wrapU]])}
      {callU > 0.01 && (
        <g opacity={callU}>
          {callFlash > 0.01 && (
            <circle cx={CODE_SIZE * 0.6 * 6} cy={122} r={44 + 20 * callFlash} fill={GOLD_LIT} opacity={callFlash * 0.4} />
          )}
          {line(122, 1, 0, [['hello', base], ['()', mix('#ffffff', GOLD_LIT, Math.max(callFlash, 0.4))]])}
        </g>
      )}
    </g>
  );
}

function Plate({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + 22} rx={130} ry={36} fill="rgba(0,0,0,0.35)" />
      <ellipse cx={x} cy={y} rx={128} ry={46} fill="#e9edf2" stroke="#ffffff" strokeWidth={2} />
      <ellipse cx={x} cy={y - 2} rx={84} ry={28} fill="#cfd6df" />
      <ellipse cx={x - 12} cy={y - 14} rx={50} ry={22} fill="#d9894a" />
      <ellipse cx={x + 30} cy={y - 8} rx={28} ry={14} fill="#7fb069" />
      <ellipse cx={x - 24} cy={y - 21} rx={18} ry={7} fill="#f0b07a" opacity={0.8} />
    </g>
  );
}

function Bracket({ x, y, h, side, p }: { x: number; y: number; h: number; side: 1 | -1; p: number }) {
  if (p <= 0.01) return null;
  const arm = 26 * side;
  return (
    <path
      d={`M ${x + arm} ${y - h / 2} L ${x} ${y - h / 2} L ${x} ${y + h / 2} L ${x + arm} ${y + h / 2}`}
      fill="none"
      stroke={INK}
      strokeWidth={7}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={p}
    />
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // line 0: the number and the program
  const l0out = win(T, w1.at, 0.6, ease.move);
  const sevenOp = win(T, 0.05, 0.45) * (1 - l0out);
  const sevenPulse = blip(T, w0.number, 1.0);
  const progIn = win(T, w0.whatIf, 0.6);
  const progName = win(T, w0.program - 0.1, 0.4);
  const collapse = win(T, w0.program + 0.3, 1.1, ease.move);
  const lift = win(T, w0.hold, 0.5, ease.move);
  const copyOut = win(T, w0.copy, 0.7, ease.move);
  const handOut = win(T, w0.hand, 0.9, ease.move);
  const valueU = win(T, w0.value, 0.5);

  // line 1 → 2: the code
  const codeIn = win(T, w1.at + 0.2, 0.7);
  const wrapU = win(T, w2.wrap, 0.9, ease.move);
  const intoCard = win(T, w2.out, 1.3, ease.move);
  const callU = span(T, w1.call - 0.1, w2.at, 0.3, 0.5);
  const callFlash = blip(T, w1.call, 0.9);

  // the card: geometry through the chapter
  const card = path(T, BIG, [
    { at: w3.copy, dur: 0.9, to: { x: ROW[0], y: 240, w: ROW_W, h: ROW_H } },
    { at: w4.at, dur: 1.2, to: { x: 540, y: 240, w: 640, h: 320 } },
    { at: w5.at, dur: 1.1, to: { x: BIG.x, y: BIG.y, w: BIG.w, h: BIG.h } },
    { at: w7.composing, dur: 1.2, to: { x: COMPOSE[1], y: 240, w: SMALL.w, h: SMALL.h } },
  ]);
  const frost = clamp01(
    win(T, w2.frozen, 1.2) * (1 - win(T, w5.evaluates, 1.1)) +
      win(T, w6.survives, 0.9) * (1 - win(T, w6.again + 1.3, 1.0)) +
      win(T, w6.second + 1.2, 0.9),
  );
  const fullBody = clamp01((card.w - 330) / 140);
  const origin = cardCodeOrigin(card);
  const touch1 = span(T, w5.feeds + 1.1, w5.prints + 1.0, 0.4, 0.6);
  const touch2 = span(T, w6.again + 1.0, w6.second + 0.8, 0.4, 0.6);
  const cardGlow = Math.max(touch1, touch2);
  const thaw = Math.max(win(T, w5.evaluates, 1.0) * (1 - win(T, w6.survives, 0.9)), touch2);

  // console
  const consoleOp = Math.max(span(T, w1.call - 0.4, w4.at, 0.4, 0.7), win(T, w5.at, 0.6));
  const hello1 = win(T, w1.call + 0.05, 0.25, ease.linear) * (1 - win(T, w2.at, 0.5));
  const run1 = win(T, w5.prints + 0.15, 0.5, ease.linear);
  const run2 = win(T, w6.second, 0.5, ease.linear);
  const lines: ConsoleLine[] = [];
  if (T < w2.at + 0.6) lines.push({ text: '"hello"', p: hello1, color: '#f2c77a' });
  else if (T > w5.at) {
    lines.push({ text: '"hello"', p: run1, color: '#f2c77a', tag: 'run #1' });
    lines.push({ text: '"hello"', p: run2, color: '#f2c77a', tag: 'run #2' });
  }
  const ghost = Math.max(span(T, w2.nothing - 0.1, w4.at, 0.5, 0.5), win(T, w5.at + 0.4, 0.5) * (1 - win(T, w5.prints, 0.2)));
  const ghostText = T > w3.world - 0.1 && T < w4.at + 1 ? 'still empty' : 'empty';
  const consoleLit = Math.max(blip(T, w2.look, 1.6), blip(T, w3.world, 1.4), blip(T, w5.prints, 1.0), blip(T, w6.second, 1.0));
  const exampleOp = Math.max(span(T, w1.call, w2.at, 0.3, 0.5), win(T, w5.prints + 0.15, 0.4));

  // line 1: the time strip
  const stripOp = span(T, w1.define - 0.2, w2.at, 0.4, 0.5);
  const defineU = win(T, w1.define, 0.6, ease.pop);
  const runU = win(T, w1.exec, 0.6, ease.pop);
  const together = win(T, w1.together, 0.5);
  const togetherRing = blip(T, w1.together, 1.2);
  const PIN = 330;

  // line 2
  const frozenLabel = span(T, w2.frozen + 0.2, w3.copy, 0.5, 0.4);

  // line 3: copies, list, fn
  const copies = win(T, w3.copy + 0.3, 0.9, ease.move);
  const merge = win(T, w4.at, 1.0, ease.move);
  const listU = span(T, w3.list, w4.at, 0.6, 0.6);
  const fnU = span(T, w3.pass, w4.at, 0.6, 0.6);
  const fnSlide = 1 - win(T, w3.pass, 0.7, ease.move);
  const dip = blip(T, w3.pass + 0.3, 0.9) * 10;

  // line 4
  const stamp = span(T, w4.describes, w5.at, 0.35, 0.5);
  const stampScale = 1 + 0.35 * (1 - win(T, w4.describes, 0.35));
  const recipeOp = span(T, w4.recipe - 0.1, w5.at, 0.4, 0.5);
  const plateOp = span(T, w4.not - 0.1, w5.at, 0.4, 0.5);
  const plateCross = win(T, w4.not + 0.15, 0.4);

  // line 5/6: the fiber
  const fiberOp = win(T, w5.hand, 0.5);
  const fx = num(T, FIBER_HOME, [
    { at: w5.feeds, dur: 1.1, to: BIG.x },
    { at: w5.prints + 1.3, dur: 1.0, to: FIBER_HOME },
    { at: w6.again, dur: 1.0, to: BIG.x },
    { at: w6.second + 0.7, dur: 1.0, to: FIBER_HOME },
  ]);
  const fy = lerp(TRACK_Y, BIG.y + BIG.h / 2 + 30, cardGlow);
  const runSyncOp = span(T, w5.run - 0.1, w6.tryIt, 0.4, 0.5);

  // line 6
  const alreadyOp = span(T, w6.tryIt, w7.at, 0.5, 0.5);
  const alreadyStrike = win(T, w6.already, 0.6, ease.move);
  const sameLabel = span(T, w6.same, w7.at, 0.5, 0.5);

  // line 7
  const createOp = win(T, w7.creating, 0.5);
  const runOp = win(T, w7.running, 0.5);
  const neqOp = win(T, w7.separate, 0.5, ease.pop);
  const compose = win(T, w7.composing, 1.2, ease.move);
  const composeLabel = win(T, w7.composing + 0.4, 0.6);

  const l0Card = (x: number, y: number, op: number, tilt: number, lifted: number) => (
    <g>
      <Card uid={UID} x={x} y={y - lifted * 26} w={220 * (1 + 0.06 * lifted)} h={260 * (1 + 0.06 * lifted)} title="program" titleSize={26} opacity={op * collapse} rotate={tilt} T={T} />
      <g transform={tilt ? `rotate(${tilt},${x},${y})` : undefined}>
        <Skeleton x={x - 80} y={y - lifted * 26 - 34} w={160} rowH={30} barH={10} opacity={op * collapse} />
      </g>
    </g>
  );
  const progW = lerp(340, 160, collapse);

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      {/* ── line 0 ── */}
      <SevenTile x={SEVEN.x} y={SEVEN.y} opacity={sevenOp} pulse={sevenPulse} />
      {T < w1.at + 0.8 && (
        <g opacity={1 - l0out}>
          <Skeleton x={PROG.x - progW / 2 + (1 - collapse) * 40} y={PROG.y - 84 + collapse * 50} w={progW} rowH={lerp(36, 30, collapse)} barH={lerp(16, 10, collapse)} opacity={progIn * (1 - collapse)} />
          {copyOut > 0.01 && l0Card(lerp(PROG.x, 900, copyOut) + 170 * handOut, PROG.y + 26 * handOut, copyOut, 8 * handOut, 0)}
          {l0Card(PROG.x, PROG.y, 1, 0, lift)}
          <Txt x={PROG.x + 20 * (1 - collapse)} y={470} size={32} color={SOFT} opacity={progName * (1 - valueU)}>
            a program?
          </Txt>
          <Txt x={PROG.x} y={470} size={32} color={SOFT} opacity={valueU}>
            a program
          </Txt>
          <Txt x={SEVEN.x} y={470} size={32} color={SOFT} opacity={win(T, w0.number, 0.4)}>
            a number
          </Txt>
          <Txt x={640} y={86} size={42} color={INK} weight={700} opacity={valueU}>
            a program = a value
          </Txt>
        </g>
      )}

      {/* ── line 1: the time strip ── */}
      {stripOp > 0.01 && (
        <g opacity={stripOp}>
          <line x1={80} x2={PIN - 20} y1={470} y2={470} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={PIN + 20} x2={720} y1={470} y2={470} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <path d="M 720 462 L 736 470 L 720 478 Z" fill={DIM} />
          <Txt x={748} y={470} size={24} color={DIM} anchor="start" weight={500}>
            time
          </Txt>
          <g opacity={defineU} transform={`translate(0,${(1 - defineU) * -30})`}>
            <line x1={PIN} x2={PIN} y1={428} y2={464} stroke={BLUE_LIT} strokeWidth={5} strokeLinecap="round" />
            <Txt x={PIN} y={408} size={30} color={BLUE_LIT}>
              define
            </Txt>
          </g>
          <g opacity={runU} transform={`translate(0,${(1 - runU) * 30})`}>
            <line x1={PIN} x2={PIN} y1={476} y2={512} stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />
            <Txt x={PIN} y={534} size={30} color={GOLD_LIT}>
              run
            </Txt>
          </g>
          <circle cx={PIN} cy={470} r={12 + 30 * togetherRing} fill="none" stroke={INK} strokeWidth={3} opacity={togetherRing} />
          <circle cx={PIN} cy={470} r={9} fill={INK} opacity={together} />
          <Txt x={PIN + 40} y={430} size={30} color={INK} anchor="start" opacity={together}>
            one moment
          </Txt>
        </g>
      )}

      {/* ── the card ── */}
      {intoCard > 0.01 && T < w4.at + 1.2 && copies > 0.01 &&
        [1, 2].map((i) => {
          const x = lerp(lerp(ROW[0], ROW[i], copies), card.x, merge);
          const op = clamp01(copies * 3) * (1 - win(T, w4.at + 0.6, 0.4));
          return (
            <Card key={i} uid={UID} x={x} y={card.y + dip} w={card.w} h={card.h} title="Effect" titleSize={26} opacity={op} frost={frost} T={T}>
              <Txt x={x} y={card.y + dip + 22} size={24} color={CARD_INK} font={mono} opacity={1 - fullBody}>
                {'() => …'}
              </Txt>
            </Card>
          );
        })}
      {compose > 0.01 &&
        [-1, 1].map((k) => {
          const x = lerp(card.x + k * 60, COMPOSE[1 + k], compose);
          return (
            <g key={k}>
              <Card uid={UID} x={x} y={240} w={SMALL.w} h={SMALL.h} title="Effect" titleSize={28} opacity={clamp01(compose * 2)} frost={1} T={T} />
              <Skeleton x={x - 80} y={240 - 18} w={150} rowH={20} barH={8} opacity={clamp01(compose * 2) * 0.85} />
            </g>
          );
        })}
      {intoCard > 0.01 && (
        <Card
          uid={UID}
          x={card.x}
          y={card.y + (copies > 0.01 && merge < 1 ? dip : 0)}
          w={card.w}
          h={card.h}
          title={card.w > 330 ? 'Effect<void>' : 'Effect'}
          titleSize={card.w > 330 ? 38 : 28}
          opacity={intoCard}
          frost={frost}
          T={T}
          glow={cardGlow}
        >
          <Txt x={card.x} y={card.y + dip + 22} size={24} color={CARD_INK} font={mono} opacity={(1 - fullBody) * (1 - compose)}>
            {'() => …'}
          </Txt>
        </Card>
      )}
      <Skeleton x={card.x - 80} y={card.y - 18} w={150} rowH={20} barH={8} opacity={compose * 0.85} />
      <Code
        ox={lerp(LOOSE.x, origin.x, intoCard)}
        oy={lerp(LOOSE.y, origin.y, intoCard)}
        k={lerp(LOOSE.k, origin.k, intoCard)}
        inkMix={intoCard}
        wrapU={wrapU}
        callU={callU}
        callFlash={callFlash}
        thaw={thaw}
        opacity={codeIn * (intoCard < 0.99 ? 1 : fullBody)}
      />
      {compose > 0.01 &&
        [0, 1].map((i) => (
          <Txt key={i} x={(COMPOSE[i] + COMPOSE[i + 1]) / 2} y={244} size={56} color={INK} weight={700} opacity={win(T, w7.composing + 0.5, 0.5)}>
            +
          </Txt>
        ))}
      <Txt x={COMPOSE[1]} y={372} size={32} color={SOFT} opacity={composeLabel}>
        composing descriptions
      </Txt>

      {/* list brackets and fn( ) */}
      {listU > 0.01 && (
        <g transform={`translate(0,${dip})`}>
          <Bracket x={ROW[0] - 115} y={240} h={190} side={1} p={listU} />
          <Bracket x={ROW[2] + 115} y={240} h={190} side={-1} p={listU} />
          {[0, 1].map((i) => (
            <Txt key={i} x={(ROW[i] + ROW[i + 1]) / 2 + 4} y={300} size={48} color={INK} weight={700} opacity={listU}>
              ,
            </Txt>
          ))}
        </g>
      )}
      {fnU > 0.01 && (
        <g opacity={fnU}>
          <Txt x={ROW[0] - 128 - 50 * fnSlide} y={242} size={62} color={GOLD_LIT} font={mono} weight={700} anchor="end">
            fn(
          </Txt>
          <Txt x={ROW[2] + 122 + 50 * fnSlide} y={242} size={62} color={GOLD_LIT} font={mono} weight={700} anchor="start">
            )
          </Txt>
        </g>
      )}
      <Txt x={(ROW[0] + ROW[2]) / 2} y={380} size={32} color={SOFT} opacity={span(T, w3.list + 0.3, w4.at, 0.5, 0.4)}>
        three copies of one value
      </Txt>
      <Txt x={BIG.x} y={56} size={32} color={FROST} opacity={frozenLabel}>
        an immutable value
      </Txt>

      {/* line 4: stamp, recipe, meal */}
      {stamp > 0.01 && (
        <g opacity={stamp} transform={`translate(${card.x + 70},${card.y + 100}) rotate(-6) scale(${stampScale})`}>
          <rect x={-190} y={-30} width={380} height={60} rx={8} fill="rgba(65,96,127,0.08)" stroke={BLUE} strokeWidth={4} />
          <Txt x={0} y={2} size={32} color={BLUE} weight={800}>
            describes a job
          </Txt>
        </g>
      )}
      <Txt x={540} y={456} size={42} color={INK} weight={700} opacity={recipeOp}>
        a recipe
      </Txt>
      <Plate x={1070} y={260} opacity={plateOp} />
      <Cross x={1070} y={252} r={74} w={10} opacity={plateOp * plateCross} />
      <Txt x={1070} y={456} size={42} color={INK} weight={700} opacity={plateOp}>
        not a meal
      </Txt>

      {/* console */}
      <Console
        x={CON.x}
        y={CON.y}
        w={CON.w}
        h={CON.h}
        lines={lines}
        opacity={consoleOp}
        ghost={ghost}
        ghostText={ghostText}
        lit={consoleLit}
        cursorT={T}
        note="an example"
        noteOpacity={exampleOp}
      />

      {/* line 5/6: track, fiber, runSync */}
      {fiberOp > 0.01 && (
        <g opacity={fiberOp}>
          <line x1={TRACK.x0} x2={TRACK.x1} y1={TRACK_Y} y2={TRACK_Y} stroke="#56627a" strokeWidth={4} strokeLinecap="round" />
          {Array.from({ length: 10 }, (_, i) => (
            <circle key={i} cx={TRACK.x0 + 30 + i * 70} cy={TRACK_Y} r={3} fill="#7b89a1" />
          ))}
          <Txt x={310} y={TRACK_Y + 44} size={26} color={GOLD_LIT} weight={600}>
            fiber = one running program
          </Txt>
        </g>
      )}
      <Fiber uid={UID} x={fx} y={fy} opacity={fiberOp} T={T} glow={cardGlow} />
      <Txt x={680} y={TRACK_Y + 44} size={30} color={GOLD_LIT} font={mono} weight={700} opacity={runSyncOp}>
        runSync(card)
      </Txt>
      <Txt x={BIG.x} y={56} size={32} color={SOFT} opacity={sameLabel}>
        same card, two runs
      </Txt>

      {/* line 6: code that already ran */}
      {alreadyOp > 0.01 && (
        <g opacity={alreadyOp}>
          <Txt x={CON.x + CON.w / 2} y={448} size={26} color={SOFT} font={mono} weight={600}>
            {'console.log("hello")'}
          </Txt>
          <Strike
            x1={CON.x + CON.w / 2 - monoW('console.log("hello")', 26) / 2 - 6}
            x2={CON.x + CON.w / 2 + monoW('console.log("hello")', 26) / 2 + 6}
            y={448}
            p={alreadyStrike}
          />
          <Txt x={CON.x + CON.w / 2} y={492} size={26} color={RED_LIT} opacity={alreadyStrike}>
            already ran, nothing left
          </Txt>
        </g>
      )}

      {/* line 7: create ≠ run */}
      <Txt x={COMPOSE[1]} y={56} size={42} color={FROST} weight={700} opacity={createOp}>
        create
      </Txt>
      <Txt x={CON.x + CON.w / 2} y={56} size={42} color={GOLD_LIT} weight={700} opacity={runOp}>
        run
      </Txt>
      <Txt x={(COMPOSE[1] + CON.x + CON.w / 2) / 2} y={56} size={56} color={INK} weight={700} opacity={neqOp}>
        ≠
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
