// Effect, chapter 3: a pipeline of cards. A nest of brackets straightens into pipe(x, h, g, f); a map piece and a
// flatMap piece bolt on; the flatMap piece opens into an OnSuccess node; then it runs twice: 100 → 200 → 190 out of
// the green chute, and with rate 0 a typed error out of the red one.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CARD_INK,
  Card,
  CastDefs,
  Chute,
  CodeBars,
  Console,
  Dust,
  Example,
  FROST,
  Fiber,
  GOLD_LIT,
  GREEN,
  GREEN_LIT,
  INK,
  MONO_STYLE,
  RED,
  RED_LIT,
  SOFT,
  Tag,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  num,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'effect-type-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const w0 = { build: voice.on(0, 'build'), small: voice.on(0, 'small'), without: voice.on(0, 'without'), pipeline: voice.on(0, 'pipeline') };
const w1 = {
  at: voice.at(1),
  inside: voice.on(1, 'inside out'),
  reading: voice.on(1, 'reading'),
  pipe: voice.on(1, 'Pipe'),
  left: voice.on(1, 'left to right'),
};
const w2 = {
  at: voice.at(2),
  first: voice.on(2, 'first verb'),
  bolts: voice.on(2, 'bolts'),
  whatever: voice.on(2, 'whatever'),
  apply: voice.on(2, 'apply'),
  fetch: voice.on(2, 'Fetch'),
  double: voice.on(2, 'double'),
};
const w3 = {
  at: voice.at(3),
  returned: voice.on(3, 'returned'),
  another: voice.on(3, 'another'),
  nothing: voice.on(3, 'Nothing'),
  described: voice.on(3, 'described'),
  followed: voice.on(3, 'followed'),
};
const w4 = {
  at: voice.at(4),
  second: voice.on(4, 'second verb'),
  itself: voice.on(4, 'itself'),
  chosen: voice.on(4, 'chosen'),
  fail: voice.on(4, 'might fail'),
};
const w5 = {
  at: voice.at(5),
  node: voice.on(5, 'node tagged'),
  previous: voice.on(5, 'previous step'),
  fn: voice.on(5, 'your function'),
  linked: voice.on(5, 'linked'),
  notRunning: voice.on(5, 'not a running'),
};
const w6 = {
  at: voice.at(6),
  run: voice.on(6, 'run it'),
  hundred: voice.on(6, 'One hundred'),
  doubles: voice.on(6, 'doubles'),
  discount: voice.on(6, 'discount'),
  five: voice.on(6, 'five percent'),
  ninety: voice.on(6, 'one hundred ninety'),
  drops: voice.on(6, 'drops'),
};
const w7 = {
  at: voice.at(7),
  zero: voice.on(7, 'zero'),
  junction: voice.on(7, 'junction'),
  other: voice.on(7, 'other track'),
  typed: voice.on(7, 'typed'),
  same: voice.on(7, 'Same pipeline'),
};
const w8 = { at: voice.at(8), map: voice.on(8, 'Map transforms'), flat: voice.on(8, 'Flat map'), everything: voice.on(8, 'everything'), run: voice.on(8, 'say run') };

// ── layout ─────────────────────────────────────────────────────────────────
const PY = 262; // the pipe's centre line
const PH = 220; // piece height
interface Rect {
  x: number;
  w: number;
}
const S1: Rect = { x: 195, w: 250 };
const S2: Rect = { x: 495, w: 230 };
const S3: Rect = { x: 830, w: 320 };
const RGT = S3.x + S3.w / 2; // 990
const AY = 215;
const EY = 310;
const MOUTH = RGT + 70;
const VAL_Y = 92;
const SUB_Y = 414;
const TRACK_Y = 466;

const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), w: lerp(a.w, b.w, u) });

// the nest and the pipe: each glyph, where it sits in "f(g(h(x)))" and in "pipe(x, h, g, f)"
const NEST = 'f(g(h(x)))';
const PIPE = 'pipe(x, h, g, f)';
// [glyph, index in NEST or -1, index in PIPE or -1]
const GLYPHS: [string, number, number][] = [
  ['f', 0, 14],
  ['(', 1, -1],
  ['g', 2, 11],
  ['(', 3, -1],
  ['h', 4, 8],
  ['(', 5, 4],
  ['x', 6, 5],
  [')', 7, -1],
  [')', 8, -1],
  [')', 9, 15],
  ['p', -1, 0],
  ['i', -1, 1],
  ['p', -1, 2],
  ['e', -1, 3],
  [',', -1, 6],
  [',', -1, 9],
  [',', -1, 12],
];
const NEST_SIZE = 104;
const PIPE_SIZE = 84;
const nestX0 = 640 - (NEST.length * NEST_SIZE * 0.6) / 2;
const pipeX0 = 640 - (PIPE.length * PIPE_SIZE * 0.6) / 2;
const GLYPH_Y = 270;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Tube({ x0, x1, opacity, dashed = 0 }: { x0: number; x1: number; opacity: number; dashed?: number }) {
  if (opacity <= 0.01 || x1 <= x0) return null;
  return (
    <g opacity={opacity}>
      {dashed < 0.99 && (
        <g opacity={1 - dashed}>
          <rect x={x0} y={PY - 34} width={x1 - x0} height={68} rx={34} fill={`url(#${UID}-tube)`} />
          <rect x={x0 + 14} y={PY - 26} width={x1 - x0 - 28} height={10} rx={5} fill="#ffffff" opacity={0.22} />
          <rect x={x0 + 14} y={PY + 18} width={x1 - x0 - 28} height={6} rx={3} fill="#000000" opacity={0.25} />
        </g>
      )}
      {dashed > 0.01 && (
        <rect x={x0} y={PY - 34} width={x1 - x0} height={68} rx={34} fill="none" stroke={BLUE_LIT} strokeWidth={3} strokeDasharray="12 10" opacity={dashed} />
      )}
    </g>
  );
}
function Collar({ x, opacity }: { x: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 12} y={PY - 40} width={24} height={80} rx={6} fill={`url(#${UID}-steel)`} stroke="#e2e8f0" strokeWidth={1.2} />
      <circle cx={x} cy={PY - 26} r={3.5} fill="#3b4250" />
      <circle cx={x} cy={PY + 26} r={3.5} fill="#3b4250" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── which picture: pipe (lines 0, 2–4, 6–8), nest (line 1), node (line 5) ──
  const pipeOut1 = win(T, w1.at, 0.6, ease.move);
  const pipeIn2 = win(T, w2.at, 0.7, ease.move);
  const nodeIn = win(T, w5.at + 0.2, 1.0, ease.move); // S3 opens into a node
  const linked = win(T, w5.linked, 1.0, ease.move); // node shrinks into a linked row
  const backToPipe = win(T, w6.at, 0.8, ease.move);
  const pipeVis = (1 - pipeOut1) + pipeIn2 * (1 - nodeIn) + backToPipe;
  const pipeOp = clamp01(pipeVis);

  // final line: S1 leaves, S2/S3 re-centre
  const fin = win(T, w8.at, 1.0, ease.move);
  const s1 = S1;
  const s2 = lerpRect(S2, { x: 420, w: 300 }, fin);
  const s3 = lerpRect(S3, { x: 790, w: 360 }, fin);
  const rgt = s3.x + s3.w / 2;
  const mouth = rgt + 70;

  // line 0: build
  const tubeDraw = win(T, w0.build, 1.0, ease.draw);
  const p2In = win(T, w0.small, 0.6, ease.pop);
  const p3In = win(T, w0.small + 0.35, 0.6, ease.pop);
  const pipelineWord = span(T, w0.pipeline, w1.at, 0.5, 0.4);
  const consoleL0 = span(T, w0.without - 0.1, w1.at, 0.5, 0.4);
  const consoleL3 = span(T, w3.nothing, w4.at, 0.5, 0.5);
  const consoleOp = Math.max(consoleL0, consoleL3);

  // which pieces exist when
  const isL0 = T < w1.at + 0.7;
  const p2Show = isL0 ? p2In : win(T, w2.first, 0.7, ease.pop);
  const p3Show = isL0 ? p3In : win(T, w4.second, 0.7, ease.pop);
  const s1Show = 1 - fin;
  const tubeSolid = isL0 ? clamp01(p3In) : 1;
  const tubeX1 = isL0 ? lerp(S1.x + S1.w / 2, RGT, tubeDraw) : T < w4.second ? lerp(S2.x + S2.w / 2, RGT, p3Show) : rgt;
  const tubeX0 = lerp(46, s2.x - s2.w / 2 + 20, fin);
  const drop2 = (1 - p2Show) * -80;
  const drop3 = (1 - p3Show) * -80;
  const bolt2 = blip(T, w2.bolts, 0.6);
  const bolt3 = blip(T, w4.second + 0.6, 0.6);

  // titles and bodies of the pieces
  const merged = T > w3.returned && T < w4.at;
  const s1Title = T < w2.at ? 'Effect' : merged ? 'fetch' : 'Effect<number>';
  const s2Title = T < w2.at ? 'Effect' : 'map';
  const s3Title = T < w2.at ? 'Effect' : 'flatMap';
  const realBodies = T > w2.at;
  // line 3: S1 and S2 become one description
  const merge = span(T, w3.returned, w4.at, 0.8, 0.6);
  const frost = Math.max(span(T, w3.nothing, w4.at, 0.8, 0.6), span(T, w8.everything, D + 1, 0.9, 0.5));
  const glowFetch = Math.max(blip(T, w2.fetch, 1.2), blip(T, w3.described + 0.2, 1.1));
  const glowDouble = Math.max(blip(T, w2.double, 1.2), blip(T, w3.followed, 1.1));

  // code captions above the pipe
  const mapCode = span(T, w2.first + 0.3, w3.at, 0.5, 0.5);
  const flatCode = span(T, w4.second + 0.3, w5.at, 0.5, 0.5);

  // line 2: ghost value
  const ghost = span(T, w2.whatever, w3.at, 0.4, 0.5);
  const ghostX = num(T, S1.x, [
    { at: w2.whatever, dur: 1.4, to: S1.x + S1.w / 2 + 20 },
    { at: w2.apply, dur: 1.2, to: S2.x + S2.w / 2 + 30 },
  ]);
  const inOut = span(T, w2.apply, w3.at, 0.5, 0.5);

  // line 3 labels
  const anEffect = span(T, w3.another, w4.at, 0.5, 0.5);
  const describedLabel = span(T, w3.described, w4.at, 0.5, 0.5);

  // line 4: inner card, arrow, red stub
  const inner = win(T, w4.itself, 0.6, ease.pop);
  const chosen = span(T, w4.chosen, w5.at, 0.6, 0.5);
  const stub = win(T, w4.fail, 0.5, ease.pop);
  const itselfLabel = span(T, w4.itself + 0.2, w5.at, 0.5, 0.5);
  const mayFail = span(T, w4.fail, w5.at, 0.4, 0.5);

  // line 6/7: the runs
  const run = T >= w6.at && T < w8.at;
  const fiberOp = span(T, w6.run - 0.2, w8.at, 0.5, 0.6);
  const run2 = T >= w7.at;
  const fiberX = run2
    ? num(T, 60, [
        { at: w7.at, dur: 0.7, to: S1.x },
        { at: w7.at + 0.9, dur: 0.6, to: S2.x },
        { at: w7.zero, dur: 0.8, to: S3.x },
        { at: w7.typed, dur: 1.0, to: S3.x + 120 },
      ])
    : num(T, 40, [
        { at: w6.run, dur: 1.0, to: S1.x },
        { at: w6.doubles, dur: 0.8, to: S2.x },
        { at: w6.discount, dur: 0.8, to: S3.x },
        { at: w6.ninety, dur: 0.9, to: S3.x + 120 },
      ]);
  // the value riding above the pipe
  const v1x = num(T, S1.x - 160, [
    { at: w6.hundred, dur: 0.8, to: S1.x },
    { at: w6.doubles, dur: 0.8, to: S2.x },
    { at: w6.discount, dur: 0.8, to: S3.x },
  ]);
  const v1Op = span(T, w6.hundred, w6.ninety, 0.4, 0.4);
  const v1Text = T < w6.doubles + 0.4 ? '100' : T < w6.five + 0.9 ? '200' : '190';
  const v1Flash = Math.max(blip(T, w6.doubles + 0.3, 0.7), blip(T, w6.five + 0.8, 0.7));
  const out190 = win(T, w6.ninety, 1.0, ease.move);
  const out190Op = span(T, w6.ninety, w7.at, 0.3, 0.5);
  const rate5 = span(T, w6.five - 0.2, w7.at, 0.4, 0.5);
  const sum = span(T, w6.five + 0.3, w7.at, 0.5, 0.5);
  const v2x = num(T, S1.x - 160, [
    { at: w7.at + 0.2, dur: 0.6, to: S1.x },
    { at: w7.at + 0.9, dur: 0.6, to: S2.x },
  ]);
  const v2Op = span(T, w7.at + 0.2, w7.same, 0.4, 0.5);
  const v2Text = T < w7.at + 1.2 ? '100' : '200';
  const rate0 = span(T, w7.zero - 0.1, w8.at, 0.4, 0.5);
  const switchU = win(T, w7.other - 0.2, 0.6, ease.move); // 0 = to A, 1 = to E
  const errOut = win(T, w7.typed, 1.6, ease.move);
  const errOp = span(T, w7.typed, w8.at, 0.3, 0.5);
  const bothGlow = span(T, w7.same, w8.at, 0.5, 0.5);
  const twoEndings = span(T, w7.same, w8.at, 0.5, 0.5);
  const branchesOp = clamp01(span(T, w4.itself, w5.at, 0.5, 0.5) + (run ? 1 : 0) * backToPipe + fin);
  const aLit = Math.max(run && !run2 ? win(T, w6.ninety, 0.4) : 0, bothGlow);
  const eLit = Math.max(run2 ? win(T, w7.typed, 0.4) * (1 - bothGlow) : 0, bothGlow);

  // line 8
  const mapLabel = win(T, w8.map, 0.5);
  const flatLabel = win(T, w8.flat, 0.5);
  const untilRun = win(T, w8.everything, 0.5);
  const runBtn = win(T, w8.run, 0.5, ease.pop);

  // ── line 1: the nest ──
  const nestOp = span(T, w1.at + 0.4, w2.at, 0.6, 0.6);
  const straighten = win(T, w1.pipe, 1.4, ease.move);
  const inner3 = [w1.reading, w1.reading + 0.6, w1.reading + 1.2, w1.reading + 1.8];
  const insideLabel = span(T, w1.inside, w1.pipe, 0.4, 0.4);
  const leftLabel = win(T, w1.left, 0.5);
  const leftArrow = win(T, w1.left, 1.0, ease.draw);

  // ── line 5: node and linked row ──
  const nodeOp = nodeIn * (1 - backToPipe);
  const NODE = { x: 700, y: 262, w: 760, h: 270 };
  const nodeRect = {
    x: lerp(S3.x, NODE.x, nodeIn),
    y: lerp(PY, NODE.y, nodeIn),
    w: lerp(S3.w, NODE.w, nodeIn),
    h: lerp(PH, NODE.h, nodeIn),
  };
  const nodeFields = win(T, w5.node, 0.6) * (1 - linked);
  const prevField = win(T, w5.previous, 0.6) * (1 - linked);
  const fnField = win(T, w5.fn, 0.6) * (1 - linked);
  const prevStub = { x: lerp(S1.x, 170, nodeIn), w: lerp(S1.w + S2.w, 200, nodeIn) };
  const ROW = [
    { x: 230, label: 'fetch amount', tag: '' },
    { x: 640, label: 'map', tag: 'OnSuccess' },
    { x: 1050, label: 'flatMap', tag: 'OnSuccess' },
  ];
  const rowOp = linked * (1 - backToPipe);
  const noFiber = span(T, w5.notRunning, w6.at, 0.5, 0.5);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-tube`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d8db0" />
          <stop offset="0.45" stopColor="#3c5a7a" />
          <stop offset="1" stopColor="#1e2f43" />
        </linearGradient>
      </defs>
      <Dust T={T} />

      {/* ── the pipeline ── */}
      {pipeOp > 0.01 && (
        <g opacity={pipeOp}>
          <Tube x0={tubeX0} x1={tubeX1} opacity={1} dashed={isL0 ? 1 - tubeSolid : 0} />
          {/* line 3: one description around fetch and map */}
          {merge > 0.01 && (
            <g opacity={merge}>
              <rect x={S1.x - S1.w / 2 - 14} y={PY - PH / 2 - 16} width={S2.x + S2.w / 2 - S1.x + S1.w / 2 + 28} height={PH + 32} rx={24} fill="none" stroke={BLUE_LIT} strokeWidth={4} />
              <Txt x={(S1.x - S1.w / 2 + S2.x + S2.w / 2) / 2} y={PY - PH / 2 - 44} size={30} color={BLUE_LIT} font={mono} weight={700}>
                Effect&lt;number&gt;
              </Txt>
            </g>
          )}
          {s1Show > 0.01 && (
            <Card uid={UID} x={s1.x} y={PY} w={s1.w} h={PH} title={s1Title} titleSize={26} frost={frost} T={T} glow={glowFetch} opacity={s1Show}>
              {realBodies ? (
                <Txt x={s1.x} y={PY + 34} size={32} color={CARD_INK} weight={700}>
                  fetch amount
                </Txt>
              ) : (
                <CodeBars x={s1.x - 80} y={PY - 24} w={170} rowH={26} barH={10} rows={4} />
              )}
            </Card>
          )}
          {p2Show > 0.01 && (
            <Card uid={UID} x={s2.x} y={PY + drop2} w={s2.w} h={PH} title={s2Title} titleSize={28} frost={frost} T={T} glow={glowDouble} opacity={p2Show}>
              {realBodies ? (
                <Txt x={s2.x} y={PY + drop2 + 34} size={68} color={CARD_INK} font={mono} weight={800}>
                  × 2
                </Txt>
              ) : (
                <CodeBars x={s2.x - 70} y={PY + drop2 - 24} w={150} rowH={26} barH={10} rows={4} />
              )}
            </Card>
          )}
          {p3Show > 0.01 && (
            <Card uid={UID} x={s3.x} y={PY + drop3} w={s3.w} h={PH} title={s3Title} titleSize={28} frost={frost} T={T} opacity={p3Show * (1 - nodeIn * (1 - backToPipe))}>
              {!realBodies && <CodeBars x={s3.x - 90} y={PY + drop3 - 24} w={190} rowH={26} barH={10} rows={4} />}
            </Card>
          )}
          {/* S3's insides: inner card and the two branches */}
          {realBodies && p3Show > 0.01 && (
            <g opacity={p3Show * (1 - nodeIn * (1 - backToPipe))}>
              {branchesOp > 0.01 && (
                <g opacity={branchesOp}>
                  <path d={`M ${s3.x + 70} ${PY + 28} C ${rgt - 50} ${PY + 28}, ${rgt - 50} ${AY}, ${rgt} ${AY}`} fill="none" stroke={mix('#9fb4a8', GREEN_LIT, aLit)} strokeWidth={5} opacity={run2 ? 0.35 + 0.65 * (1 - switchU) : 0.9} />
                  <path d={`M ${s3.x + 70} ${PY + 28} C ${rgt - 50} ${PY + 28}, ${rgt - 50} ${EY}, ${rgt} ${EY}`} fill="none" stroke={mix('#b4a09f', RED_LIT, eLit)} strokeWidth={5} opacity={run2 ? 0.35 + 0.65 * switchU : 0.5} />
                  {run2 && (
                    <g transform={`rotate(${lerp(-28, 28, switchU)},${s3.x + 70},${PY + 28})`}>
                      <line x1={s3.x + 70} y1={PY + 28} x2={s3.x + 112} y2={PY + 28} stroke={CARD_INK} strokeWidth={7} strokeLinecap="round" />
                    </g>
                  )}
                </g>
              )}
              {inner > 0.01 && (
                <g opacity={inner}>
                  <Card uid={UID} x={s3.x - 40} y={PY + 30} w={180} h={104} title="Effect" titleSize={24} ruled={false} T={T} />
                  <Txt x={s3.x - 40} y={PY + 56} size={26} color={CARD_INK} font={mono} weight={700}>
                    discount
                  </Txt>
                  {rate5 > 0.01 && (
                    <g opacity={rate5}>
                      <circle cx={s3.x + 40} cy={PY - 14} r={26} fill={GOLD_LIT} stroke="#fff3c9" strokeWidth={2} />
                      <Txt x={s3.x + 40} y={PY - 12} size={24} color="#3a2a06" weight={800}>
                        5%
                      </Txt>
                    </g>
                  )}
                  {rate0 > 0.01 && (
                    <g opacity={rate0}>
                      <circle cx={s3.x + 40} cy={PY - 14} r={26} fill={RED_LIT} stroke="#ffd9d4" strokeWidth={2} />
                      <Txt x={s3.x + 40} y={PY - 12} size={24} color="#3a0a06" weight={800}>
                        0
                      </Txt>
                    </g>
                  )}
                  {stub > 0.01 && (
                    <g opacity={stub}>
                      <path d={`M ${s3.x - 40} ${PY + 82} L ${s3.x - 54} ${PY + 108} L ${s3.x - 26} ${PY + 108} Z`} fill={RED} stroke={RED_LIT} strokeWidth={2} />
                    </g>
                  )}
                </g>
              )}
            </g>
          )}
          <Collar x={(s1.x + s1.w / 2 + s2.x - s2.w / 2) / 2} opacity={p2Show * s1Show} />
          <Collar x={(s2.x + s2.w / 2 + s3.x - s3.w / 2) / 2} opacity={p3Show * (1 - nodeIn * (1 - backToPipe))} />
          {bolt2 > 0.01 && <circle cx={(S1.x + S1.w / 2 + S2.x - S2.w / 2) / 2} cy={PY} r={30 + 30 * bolt2} fill="none" stroke={GOLD_LIT} strokeWidth={4} opacity={bolt2} />}
          {bolt3 > 0.01 && <circle cx={(S2.x + S2.w / 2 + S3.x - S3.w / 2) / 2} cy={PY} r={30 + 30 * bolt3} fill="none" stroke={GOLD_LIT} strokeWidth={4} opacity={bolt3} />}
          {/* the chutes at the end */}
          <Chute uid={UID} x={rgt} y={AY} color={GREEN} letter="A" lit={aLit} scale={1.15} opacity={p3Show * (1 - nodeIn * (1 - backToPipe))} />
          <Chute uid={UID} x={rgt} y={EY} color={RED} letter="E" lit={eLit} scale={1.15} opacity={p3Show * (1 - nodeIn * (1 - backToPipe))} />
        </g>
      )}

      {/* line 0 words */}
      <Txt x={560} y={VAL_Y} size={52} color={INK} weight={700} opacity={pipelineWord}>
        pipeline
      </Txt>
      <Console x={390} y={404} w={500} h={96} lines={[]} opacity={consoleOp} ghost={1} ghostText="empty" cursorT={T} />

      {/* line 2: map code, ghost value */}
      <Txt x={S2.x} y={VAL_Y} size={30} color={INK} font={mono} weight={700} opacity={mapCode}>
        map(amount =&gt; amount * 2)
      </Txt>
      {ghost > 0.01 && (
        <g opacity={ghost}>
          <circle cx={ghostX} cy={PY} r={20} fill="none" stroke={GOLD_LIT} strokeWidth={3} strokeDasharray="6 5" transform={`rotate(${T * 30},${ghostX},${PY})`} />
        </g>
      )}
      <Txt x={S2.x} y={SUB_Y} size={30} color={SOFT} opacity={inOut}>
        pure: value in, value out
      </Txt>

      {/* line 3 labels */}
      <Txt x={(S1.x + S2.x) / 2} y={SUB_Y} size={30} color={SOFT} opacity={anEffect * (1 - consoleL3)}>
        map gives back an Effect
      </Txt>
      <Txt x={S3.x + 40} y={PY} size={30} color={FROST} opacity={describedLabel} anchor="middle">
        described, not run
      </Txt>

      {/* line 4 */}
      <Txt x={S3.x - 60} y={VAL_Y} size={28} color={INK} font={mono} weight={700} opacity={flatCode}>
        flatMap(amount =&gt; discount(amount))
      </Txt>
      {chosen > 0.01 && (
        <g opacity={chosen}>
          <path d={`M ${S2.x + 40} ${PY - 2} Q ${S3.x - 150} ${PY - 70} ${S3.x - 120} ${PY + 20}`} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeDasharray="8 6" />
          <path d={`M ${S3.x - 132} ${PY + 6} L ${S3.x - 120} ${PY + 24} L ${S3.x - 108} ${PY + 6}`} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Txt x={S3.x} y={SUB_Y} size={30} color={SOFT} opacity={itselfLabel}>
        the next step is itself an Effect
      </Txt>
      <Txt x={S3.x - 40} y={SUB_Y + 42} size={30} color={RED_LIT} opacity={mayFail}>
        may fail
      </Txt>

      {/* ── line 1: the nest straightens ── */}
      {nestOp > 0.01 && (
        <g opacity={nestOp}>
          {GLYPHS.map(([g, ni, pi], i) => {
            const size = lerp(NEST_SIZE, PIPE_SIZE, straighten);
            const fromX = ni >= 0 ? nestX0 + (ni + 0.5) * NEST_SIZE * 0.6 : null;
            const toX = pi >= 0 ? pipeX0 + (pi + 0.5) * PIPE_SIZE * 0.6 : null;
            let x = 0;
            let op = 1;
            if (fromX !== null && toX !== null) x = lerp(fromX, toX, straighten);
            else if (fromX !== null) {
              x = fromX;
              op = 1 - clamp01(straighten * 2);
            } else if (toX !== null) {
              x = toX;
              op = clamp01(straighten * 2 - 1);
            }
            const letter = 'fghx'.includes(g);
            const lit = g === 'x' ? win(T, inner3[0], 0.3) : g === 'h' ? win(T, inner3[1], 0.3) : g === 'g' ? win(T, inner3[2], 0.3) : g === 'f' ? win(T, inner3[3], 0.3) : 0;
            const arc = letter ? Math.sin(Math.PI * straighten) * (g === 'x' ? -40 : 40) : 0;
            if (op <= 0.01) return null;
            return (
              <text
                key={i}
                x={x}
                y={GLYPH_Y + arc}
                fontSize={size}
                fontFamily={mono}
                style={MONO_STYLE}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={letter ? mix('#eef2f7', GOLD_LIT, lit * (1 - straighten)) : pi >= 0 && ni < 0 ? BLUE_LIT : '#c9d3e0'}
                opacity={op}
              >
                {g}
              </text>
            );
          })}
          {/* nested underlines, innermost first */}
          {[
            [4, 7, inner3[1], 0],
            [2, 8, inner3[2], 1],
            [0, 9, inner3[3], 2],
          ].map(([a, b, at, k]) => {
            const p = win(T, at, 0.4) * (1 - clamp01(straighten * 3));
            if (p <= 0.01) return null;
            const x0 = nestX0 + a * NEST_SIZE * 0.6 + 4;
            const x1 = nestX0 + (b + 1) * NEST_SIZE * 0.6 - 4;
            const y = GLYPH_Y + 66 + k * 20;
            return <path key={k} d={`M ${x0} ${y - 8} L ${x0} ${y} L ${x1} ${y} L ${x1} ${y - 8}`} fill="none" stroke={GOLD_LIT} strokeWidth={4} opacity={p} strokeLinejoin="round" />;
          })}
          <Txt x={640} y={GLYPH_Y + 160} size={34} color={GOLD_LIT} opacity={insideLabel}>
            inside out
          </Txt>
          {leftArrow > 0.01 && (
            <g>
              <line x1={pipeX0 + 4 * PIPE_SIZE * 0.6} y1={GLYPH_Y + 80} x2={lerp(pipeX0 + 4 * PIPE_SIZE * 0.6, pipeX0 + 16 * PIPE_SIZE * 0.6, leftArrow)} y2={GLYPH_Y + 80} stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />
              <path d={`M ${lerp(pipeX0 + 4 * PIPE_SIZE * 0.6, pipeX0 + 16 * PIPE_SIZE * 0.6, leftArrow) - 14} ${GLYPH_Y + 70} L ${lerp(pipeX0 + 4 * PIPE_SIZE * 0.6, pipeX0 + 16 * PIPE_SIZE * 0.6, leftArrow) + 2} ${GLYPH_Y + 80} L ${lerp(pipeX0 + 4 * PIPE_SIZE * 0.6, pipeX0 + 16 * PIPE_SIZE * 0.6, leftArrow) - 14} ${GLYPH_Y + 90}`} fill="none" stroke={GOLD_LIT} strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
          <Txt x={640} y={GLYPH_Y + 132} size={34} color={GOLD_LIT} opacity={leftLabel}>
            left to right
          </Txt>
          <Example x={640} y={130} opacity={1}>
            f, g, h: made-up names
          </Example>
        </g>
      )}

      {/* ── line 5: the node ── */}
      {nodeOp > 0.01 && (
        <g opacity={nodeOp}>
          {/* what came before, shrunk to the left */}
          <g opacity={1 - linked}>
            <Card uid={UID} x={prevStub.x} y={lerp(PY, 260, nodeIn)} w={prevStub.w} h={lerp(PH, 150, nodeIn)} title="Effect<number>" titleSize={22} T={T} opacity={nodeIn}>
              <Txt x={prevStub.x} y={lerp(PY, 260, nodeIn) + 22} size={24} color={CARD_INK} weight={700}>
                fetch, × 2
              </Txt>
            </Card>
          </g>
          {(1 - linked) > 0.01 && (
            <g opacity={1 - linked}>
              <Card uid={UID} x={nodeRect.x} y={nodeRect.y} w={nodeRect.w} h={nodeRect.h} title="flatMap" titleSize={30} T={T} ruled={false} />
              {nodeFields > 0.01 && (
                <g opacity={nodeFields}>
                  <g transform={`translate(${NODE.x - 230},${NODE.y - 58}) rotate(-4)`}>
                    <rect x={-120} y={-28} width={240} height={56} rx={8} fill="rgba(65,96,127,0.12)" stroke={BLUE} strokeWidth={4} />
                    <Txt x={0} y={2} size={32} color={BLUE} font={mono} weight={800}>
                      OnSuccess
                    </Txt>
                  </g>
                  <Txt x={NODE.x + 120} y={NODE.y - 58} size={26} color="#5b6472" anchor="middle">
                    a node: plain data
                  </Txt>
                </g>
              )}
              {prevField > 0.01 && (
                <g opacity={prevField}>
                  <rect x={NODE.x - 350} y={NODE.y + 4} width={330} height={60} rx={10} fill="#ffffff" stroke="#9aa7b8" strokeWidth={2} />
                  <Txt x={NODE.x - 185} y={NODE.y + 35} size={28} color={CARD_INK} weight={700}>
                    previous step
                  </Txt>
                  <line x1={NODE.x - 352} y1={NODE.y + 34} x2={284} y2={NODE.y + 34} stroke={BLUE_LIT} strokeWidth={5} />
                  <path d={`M ${298} ${NODE.y + 22} L ${282} ${NODE.y + 34} L ${298} ${NODE.y + 46}`} fill="none" stroke={BLUE_LIT} strokeWidth={5} strokeLinecap="round" />
                </g>
              )}
              {fnField > 0.01 && (
                <g opacity={fnField}>
                  <rect x={NODE.x + 10} y={NODE.y + 4} width={330} height={60} rx={10} fill="#ffffff" stroke="#9aa7b8" strokeWidth={2} />
                  <Txt x={NODE.x + 175} y={NODE.y + 35} size={28} color={CARD_INK} weight={700}>
                    your function
                  </Txt>
                  <Txt x={NODE.x + 175} y={NODE.y + 100} size={24} color={CARD_INK} font={mono} weight={700}>
                    amount =&gt; discount(amount)
                  </Txt>
                  <line x1={NODE.x + 175} y1={NODE.y + 66} x2={NODE.x + 175} y2={NODE.y + 82} stroke={BLUE_LIT} strokeWidth={4} />
                </g>
              )}
            </g>
          )}
          {/* linked row */}
          {rowOp > 0.01 && (
            <g opacity={rowOp}>
              {ROW.map((r, i) => (
                <g key={i}>
                  <rect x={r.x - 150} y={200} width={300} height={130} rx={16} fill="#f3ebd8" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
                  <Txt x={r.x} y={r.tag ? 285 : 265} size={30} color={CARD_INK} weight={700} font={r.tag ? mono : undefined}>
                    {r.label}
                  </Txt>
                  {r.tag && (
                    <Txt x={r.x} y={238} size={26} color={BLUE} weight={800} font={mono}>
                      {r.tag}
                    </Txt>
                  )}
                  {i > 0 && (
                    <g>
                      <line x1={r.x - 150} y1={265} x2={ROW[i - 1].x + 160} y2={265} stroke={BLUE_LIT} strokeWidth={5} />
                      <path d={`M ${ROW[i - 1].x + 174} ${253} L ${ROW[i - 1].x + 156} ${265} L ${ROW[i - 1].x + 174} ${277}`} fill="none" stroke={BLUE_LIT} strokeWidth={5} strokeLinecap="round" />
                    </g>
                  )}
                </g>
              ))}
              <Txt x={845} y={372} size={24} color={BLUE_LIT}>
                previous step
              </Txt>
              <Txt x={435} y={372} size={24} color={BLUE_LIT}>
                previous step
              </Txt>
            </g>
          )}
          {noFiber > 0.01 && (
            <g opacity={noFiber}>
              <circle cx={560} cy={460} r={24} fill="none" stroke={GOLD_LIT} strokeWidth={3} strokeDasharray="6 5" />
              <line x1={540} y1={480} x2={580} y2={440} stroke={RED_LIT} strokeWidth={5} strokeLinecap="round" />
              <Txt x={600} y={460} size={30} color={SOFT} anchor="start">
                no fiber: data, not a process
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── lines 6/7: the runs ── */}
      {fiberOp > 0.01 && (
        <g>
          <line x1={60} x2={RGT} y1={TRACK_Y} y2={TRACK_Y} stroke="#56627a" strokeWidth={4} strokeLinecap="round" opacity={fiberOp} />
          <Fiber uid={UID} x={fiberX} y={TRACK_Y} r={20} opacity={fiberOp} T={T} glow={1} />
          <Txt x={70} y={SUB_Y} size={26} color={GOLD_LIT} opacity={fiberOp} anchor="start">
            fiber = one running program
          </Txt>
        </g>
      )}
      {v1Op > 0.01 && (
        <Txt x={v1x} y={VAL_Y} size={76} color={mix('#ffffff', GOLD_LIT, v1Flash)} font={mono} weight={800} opacity={v1Op}>
          {v1Text}
        </Txt>
      )}
      <Txt x={S3.x - 20} y={SUB_Y} size={34} color={INK} font={mono} weight={700} opacity={sum}>
        200 − (200 × 5) ÷ 100 = 190
      </Txt>
      {out190Op > 0.01 && (
        <Txt x={lerp(S3.x, 1122, out190)} y={lerp(VAL_Y, 128, out190)} size={80} color={GREEN_LIT} font={mono} weight={800} opacity={out190Op}>
          190
        </Txt>
      )}
      {v2Op > 0.01 && (
        <Txt x={v2x} y={VAL_Y} size={76} color="#ffffff" font={mono} weight={800} opacity={v2Op}>
          {v2Text}
        </Txt>
      )}
      <Txt x={S3.x + 10} y={VAL_Y} size={40} color={RED_LIT} weight={700} opacity={rate0 * (1 - twoEndings)}>
        discount rate = 0
      </Txt>
      {errOp > 0.01 && (
        <Tag
          x={lerp(MOUTH - 300, 1200 - 545, errOut)}
          y={lerp(EY, SUB_Y, clamp01(errOut * 1.3 - 0.3))}
          text="Error: Discount rate cannot be zero"
          color={RED}
          size={24}
          opacity={errOp * clamp01(errOut * 3)}
        />
      )}
      <Txt x={560} y={VAL_Y} size={40} color={INK} weight={700} opacity={twoEndings}>
        same pipeline, two endings
      </Txt>

      {/* ── line 8 ── */}
      <Txt x={s2.x} y={SUB_Y} size={32} color={SOFT} opacity={mapLabel}>
        transforms the value
      </Txt>
      <Txt x={s3.x} y={SUB_Y} size={32} color={SOFT} opacity={flatLabel}>
        chains another effect
      </Txt>
      <Txt x={(s2.x + s3.x) / 2} y={VAL_Y} size={36} color={FROST} weight={700} opacity={untilRun}>
        a description until you say run
      </Txt>
      {runBtn > 0.01 && (
        <g opacity={runBtn} transform={`translate(${mouth + 110},${PY}) scale(${0.6 + 0.4 * runBtn})`}>
          <circle r={70} fill={`url(#${UID}-halo)`} />
          <circle r={46} fill={GOLD_LIT} stroke="#fff4cc" strokeWidth={3} />
          <path d="M -12 -20 L 22 0 L -12 20 Z" fill="#3a2a06" />
          <Txt x={0} y={78} size={30} color={GOLD_LIT} weight={800}>
            run
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
