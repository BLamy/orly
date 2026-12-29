// Effect, chapter 2: the card grows its contract. Effect<A, E, R> across the title bar; a green chute, a red chute and a
// purple socket. Filled in as succeed(42), fail, tryPromise and a Database request; the socket is plugged; a throw
// falls straight through a trap door under the card.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  CARD_INK,
  Card,
  CastDefs,
  MONO_STYLE,
  Chute,
  CodeBars,
  DIM,
  Dust,
  Example,
  Fiber,
  GOLD_LIT,
  GREEN,
  GREEN_LIT,
  PURPLE_LIT,
  Plug,
  RED,
  RED_LIT,
  SOFT,
  Socket,
  Sparks,
  StopSign,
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
  phase,
  span,
  win,
} from './cast';
import type { TypeParts } from './cast';

const voice = voiceTrack(recording);
const UID = 'effect-type-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const w0 = {
  type: voice.on(0, 'type'),
  A: voice.on(0, 'A'),
  E: voice.on(0, 'E'),
  R: voice.on(0, 'R'),
  yields: voice.on(0, 'yields'),
  errors: voice.on(0, 'expected errors'),
  needs: voice.on(0, 'needs'),
};
const w1 = { at: voice.at(1), slides: voice.on(1, 'slides') };
const w2 = { at: voice.at(2), errors: voice.on(2, 'errors'), types: voice.on(2, 'as types'), buried: voice.on(2, 'buried') };
const w3 = { at: voice.at(3), services: voice.on(3, 'services'), plugged: voice.on(3, 'plugged'), fiber: voice.on(3, 'fiber') };
const w4 = {
  at: voice.at(4),
  forty: voice.on(4, 'forty two'),
  reads: voice.on(4, 'reads'),
  never: voice.on(4, 'never'),
  welded: voice.on(4, 'welded'),
  cannot: voice.on(4, 'cannot fail'),
  compiler: voice.on(4, 'compiler'),
};
const w5 = {
  at: voice.at(5),
  flip: voice.on(5, 'slots flip'),
  seals: voice.on(5, 'seals'),
  names: voice.on(5, 'carries'),
  vague: voice.on(5, 'Not some'),
  type: voice.on(5, 'A type'),
};
const w6 = {
  at: voice.at(6),
  wraps: voice.on(6, 'wraps'),
  reject: voice.on(6, 'reject'),
  catch: voice.on(6, 'catch'),
  maps: voice.on(6, 'maps'),
  typed: voice.on(6, 'typed error'),
  both: voice.on(6, 'both chutes'),
  response: voice.on(6, 'response'),
  named: voice.on(6, 'named error'),
};
const w7 = {
  at: voice.at(7),
  database: voice.on(7, 'database'),
  alive: voice.on(7, 'R comes'),
  socket: voice.on(7, 'socket opens'),
  cannot: voice.on(7, 'cannot run'),
};
const w8 = {
  at: voice.at(8),
  disappears: voice.on(8, 'socket disappears'),
  collapses: voice.on(8, 'R collapses'),
  runnable: voice.on(8, 'runnable'),
};
const w9 = {
  at: voice.at(9),
  expected: voice.on(9, 'expected failures'),
  throw: voice.on(9, 'A throw'),
  defect: voice.on(9, 'becomes'),
  typeNot: voice.on(9, "type doesn't"),
  catches: voice.on(9, 'E never'),
};

// ── layout ─────────────────────────────────────────────────────────────────
const C = { x: 590, y: 230, w: 780, h: 350 };
const L = C.x - C.w / 2; // 200
const RGT = C.x + C.w / 2; // 980
const TOP = C.y - C.h / 2; // 55
const BOT = C.y + C.h / 2; // 405
const BAR = 70;
const AY = 190;
const EY = 320;
const RY = 330;
const MOUTH = RGT + 74; // where things leave a chute
const OUT = 1150; // where they rest
const TRACK_Y = 492;
const FIBER_HOME = 210;
const CODE_X = 560;

// the title, through the chapter
const TITLES: [number, TypeParts][] = [
  [0, [['Effect', '#f4f8fc']]],
  [w0.type, effectType('A', 'E', 'R')],
  [w4.reads, effectType('number', 'never', 'never')],
  [voice.on(5, 'flip'), effectType('never', 'Error', 'never')],
  [w6.wraps, effectType('Response', 'Error', 'never')],
  [w7.alive, effectType('void', 'never', 'Database')],
  [w8.collapses, effectType('void', 'never', 'never')],
  [w9.at, effectType('A', 'E', 'R')],
];
// the code on the card's body
const BODIES: [number, string[]][] = [
  [0, []],
  [w4.at, ['Effect.succeed(42)']],
  [w5.at, ['Effect.fail(error)']],
  [w6.at, ['Effect.tryPromise(fetch…)', 'catch → Error']],
  [voice.at(7), ['yield* Database']],
  [w8.at, ['provideService(program, …)']],
  [w9.at, []],
  [w9.throw, ['Effect.sync(() => {', '  throw new Error()', '})']],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** the title's letters A, E and R light in their colours as they are named */
function lineZeroTitle(T: number): TypeParts {
  const w = '#f4f8fc';
  const c = (at: number, col: string) => mix(w, col, win(T, at, 0.35));
  return [
    ['Effect<', w],
    ['A', c(w0.A, GREEN_LIT)],
    [', ', w],
    ['E', c(w0.E, RED_LIT)],
    [', ', w],
    ['R', c(w0.R, PURPLE_LIT)],
    ['>', w],
  ];
}

function Shard({ x, y, rot, opacity }: { x: number; y: number; rot: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${rot})`}>
      <path d="M -26 -10 L -6 -30 L 8 -14 L 28 -22 L 18 6 L 30 22 L 2 18 L -14 30 L -12 8 Z" fill="#9aa3b0" stroke="#e2e8f0" strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── the title and body ──
  const title = phase(T, TITLES, 0.5);
  const body = phase(T, BODIES, 0.45);
  const titleParts = (p: TypeParts) => (p.length === 7 && p[1][0] === 'A' && T < w1.at ? lineZeroTitle(T) : p);
  const titleFlash = Math.max(blip(T, w4.reads, 1), blip(T, w9.typeNot, 1.2));

  // ── the slots ──
  const slotsIn = win(T, w0.A, 0.6, ease.pop);
  const eIn = win(T, w0.E, 0.6, ease.pop);
  const rIn = win(T, w0.R, 0.6, ease.pop);
  const aBig = 1.25 + 0.2 * span(T, w1.at, w2.at, 0.6, 0.5);
  const eBig = 1.25 + 0.2 * span(T, w2.at, w3.at, 0.6, 0.5);
  const aLit = Math.max(
    span(T, w1.at, w2.at, 0.5, 0.5),
    blip(T, w4.forty, 1.4),
    span(T, w6.both, w7.at, 0.4, 0.5),
  );
  const eLit = Math.max(
    span(T, w2.at, w3.at, 0.5, 0.5),
    blip(T, w5.names, 1.4),
    span(T, w6.both, w7.at, 0.4, 0.5),
    blip(T, w9.expected, 1.4),
  );
  // the socket: closed (R letter) until line 3, open in lines 3 and 7, plugged in line 8
  const rOpen = Math.max(span(T, w3.at, w4.at, 0.6, 0.6), win(T, w7.socket, 0.6) * (1 - win(T, w8.disappears, 0.6)));
  const rLit = Math.max(span(T, w3.at, w4.at, 0.5, 0.5), span(T, w7.alive, w8.disappears, 0.5, 0.5));
  const rGone = win(T, w8.disappears, 0.6) * (1 - win(T, w9.at, 0.6));
  const rScale = 1 + 0.35 * Math.max(span(T, w3.at, w4.at, 0.6, 0.6), win(T, w7.socket, 0.6) * (1 - win(T, w8.disappears, 0.6)));

  // plate: on E in line 4, slides to A in line 5, leaves in line 6
  const plateOn = win(T, w4.never, 0.6, ease.move);
  const plateMove = win(T, w5.flip, 1.0, ease.move);
  const plateOff = win(T, w6.at, 0.6, ease.move);
  const plateY = lerp(EY, AY, plateMove);
  const plateX = MOUTH + 120 * plateOff;
  const plateP = plateOn * (1 - plateOff);

  // ── labels on the card ──
  const lab = (at: number, until: number) => span(T, at, until, 0.45, 0.45);
  const aLabel0 = lab(w0.yields, w1.at);
  const eLabel0 = lab(w0.errors, w2.at);
  const rLabel0 = lab(w0.needs, w3.at);
  const aLabel1 = lab(w1.at, w2.at);
  const eLabel2 = lab(w2.at + 0.3, w3.at);
  const rLabel3 = lab(w3.services, w4.at);
  const neverLabel = lab(w4.cannot, w5.at);
  const needsDb = lab(w7.socket, w8.at);
  const rNever = lab(w8.collapses + 0.3, w9.at);

  // line 1: success token
  const tokenOut = win(T, w1.slides, 0.8, ease.move);
  const tokenOp = span(T, w1.slides, w2.at, 0.2, 0.5);

  // line 2: error tags, throw
  const tags2 = win(T, w2.errors, 1.0, ease.move);
  const tags2Op = span(T, w2.errors, w3.at, 0.2, 0.5);
  const typesGlow = blip(T, w2.types, 1.2);
  const throwOp = span(T, w2.buried - 0.2, w3.at + 0.2, 0.4, 0.5);
  const throwStrike = win(T, w2.buried + 0.3, 0.5, ease.move);

  // line 3/7/8: fiber
  const fiberOp = Math.max(span(T, w3.fiber - 0.3, w4.at, 0.5, 0.5), span(T, w7.cannot - 0.3, w9.at, 0.5, 0.5));
  const stopOp = Math.max(span(T, w3.fiber, w4.at, 0.4, 0.5), span(T, w7.cannot, w9.at, 0.4, 0.5));
  const go = win(T, w8.runnable, 0.5);
  const fiberRise = win(T, w8.runnable + 0.4, 0.9, ease.move);
  const fiberY = lerp(TRACK_Y, BOT + 30, fiberRise);
  const fiberX = lerp(FIBER_HOME, 420, fiberRise);
  const cannotLabel = Math.max(span(T, w3.fiber, w4.at, 0.4, 0.5), span(T, w7.cannot, w8.disappears, 0.4, 0.3));
  const runnableLabel = span(T, w8.runnable, w9.at, 0.4, 0.5);
  const cardGlow = fiberRise * (1 - win(T, w9.at, 0.6));

  // line 4: 42, compiler
  const fortyOut = win(T, w4.forty, 0.8, ease.move);
  const fortyOp = span(T, w4.forty, w5.at, 0.2, 0.5);
  const weld = clamp01((T - w4.welded) / 0.9);
  const weld2 = clamp01((T - w5.seals) / 0.9);
  const compilerOp = span(T, w4.compiler, w5.at, 0.4, 0.5);

  // line 5: error tag, exception
  const err5 = win(T, w5.names, 0.8, ease.move);
  const err5Op = span(T, w5.names, w6.at, 0.2, 0.5);
  const excOp = span(T, w5.vague, w6.at, 0.4, 0.5);
  const excStrike = win(T, w5.vague + 0.6, 0.5, ease.move);
  const aTypeOp = span(T, w5.type, w6.at, 0.4, 0.5);

  // line 6: rejection blob mapped to Error, Response
  const blobOp = span(T, w6.reject, w6.typed + 0.1, 0.3, 0.3);
  const blobMove = win(T, w6.maps, 1.2, ease.move);
  const blobX = lerp(CODE_X + 140, MOUTH - 30, blobMove);
  const blobY = lerp(EY - 10, EY, blobMove);
  const err6 = win(T, w6.typed, 0.8, ease.move);
  const err6Op = span(T, w6.typed, w7.at, 0.2, 0.5);
  const resp6 = win(T, w6.response - 0.1, 0.8, ease.move);
  const resp6Op = span(T, w6.response - 0.1, w7.at, 0.2, 0.5);
  const catchGlow = blip(T, w6.catch, 1.6);

  // line 8: plug
  const plugIn = win(T, w8.at, 1.0, ease.move);
  const plugOp = span(T, w8.at, w8.disappears + 0.2, 0.3, 0.6);
  const plugX = lerp(L - 120, L + 6, plugIn);
  const click = blip(T, w8.at + 1.0, 0.5);

  // line 9: error tag, defect
  const err9 = win(T, w9.expected, 0.8, ease.move);
  const err9Op = win(T, w9.expected, 0.3) * (1 - win(T, w9.throw - 0.1, 0.4));
  const trap = win(T, w9.defect - 0.3, 0.4, ease.move);
  const fall = clamp01((T - w9.defect) / 1.4);
  const shardY = lerp(BOT - 80, BOT + 70, ease.enter(fall));
  const shardOp = win(T, w9.throw + 0.6, 0.4);
  const defectLabel = win(T, w9.defect + 0.3, 0.5);
  const notTypeLabel = win(T, w9.typeNot, 0.5);
  const notELabel = win(T, w9.catches, 0.5);
  const catchAllOp = win(T, w9.catches + 0.6, 0.5);

  const tag = (x: number, y: number, text: string, color: string, op: number, size = 24) => (
    <Tag x={x} y={y} text={text} color={color} opacity={op} size={size} />
  );

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      {/* fiber track */}
      {fiberOp > 0.01 && (
        <g opacity={fiberOp}>
          <line x1={130} x2={440} y1={TRACK_Y} y2={TRACK_Y} stroke="#56627a" strokeWidth={4} strokeLinecap="round" />
          <Txt x={470} y={TRACK_Y} size={26} color={GOLD_LIT} anchor="start">
            fiber = one running program
          </Txt>
        </g>
      )}

      {/* the card */}
      <Card uid={UID} x={C.x} y={C.y} w={C.w} h={C.h} title="" frost={0.35 * (1 - cardGlow)} T={T} glow={cardGlow}>
        {/* trap door for line 9 */}
        {trap > 0.01 && (
          <g>
            <rect x={C.x - 60} y={BOT - 10} width={120} height={14} fill="#0b0f15" opacity={trap} />
            <line x1={C.x - 60} y1={BOT - 3} x2={C.x - 60 + 60 * Math.cos(trap * 1.2)} y2={BOT - 3 + 60 * Math.sin(trap * 1.2)} stroke={DIM} strokeWidth={4} />
            <line x1={C.x + 60} y1={BOT - 3} x2={C.x + 60 - 60 * Math.cos(trap * 1.2)} y2={BOT - 3 + 60 * Math.sin(trap * 1.2)} stroke={DIM} strokeWidth={4} />
          </g>
        )}
      </Card>
      {/* title */}
      {title.prev && <TypeLine x={C.x} y={TOP + BAR / 2 + 1} parts={titleParts(title.prev)} size={38} opacity={1 - title.u} dy={-14 * title.u} />}
      <TypeLine x={C.x} y={TOP + BAR / 2 + 1} parts={titleParts(title.cur)} size={38} opacity={title.u} dy={14 * (1 - title.u)} />
      {titleFlash > 0.01 && (
        <rect x={L + 8} y={TOP + 6} width={C.w - 16} height={BAR - 12} rx={10} fill="none" stroke="#ffffff" strokeWidth={3} opacity={titleFlash * 0.7} />
      )}

      {/* body code */}
      {[body.prev, body.cur].map((lines, k) => {
        if (!lines || lines.length === 0) return null;
        const op = k === 0 ? 1 - body.u : body.u;
        const y0 = lines.length === 3 ? 180 : lines.length === 2 ? 196 : 214;
        return (
          <g key={k} opacity={op}>
            {lines.map((ln, i) => (
              <Txt key={i} x={lines.length === 3 ? 270 : CODE_X} y={y0 + i * 58} size={lines.length === 3 ? 38 : 40} color={i === 1 && lines.length === 2 ? mix(CARD_INK, RED, catchGlow) : CARD_INK} font={mono} weight={700} anchor={lines.length === 3 ? 'start' : 'middle'}>
                {ln}
              </Txt>
            ))}
          </g>
        );
      })}
      <CodeBars x={300} y={172} w={300} rowH={32} barH={12} rows={4} opacity={span(T, 0, w4.at, 0.3, 0.4) * 0.9 + span(T, w9.at + 0.2, w9.throw - 0.35, 0.4, 0.3) * 0.9} />

      {/* chutes and socket */}
      <Chute uid={UID} x={RGT} y={AY} color={GREEN} letter="A" lit={aLit} scale={aBig * slotsIn} opacity={slotsIn} />
      <Chute uid={UID} x={RGT} y={EY} color={RED} letter="E" lit={eLit} scale={eBig * eIn} opacity={eIn} />
      <Socket uid={UID} x={L} y={RY} open={rOpen} lit={rLit} scale={rScale * rIn} opacity={rIn * (1 - rGone)} />
      {/* steel plate */}
      {plateP > 0.01 && (
        <g opacity={plateP}>
          <rect x={plateX - 14} y={plateY - 46} width={34} height={92} rx={5} fill={`url(#${UID}-steel)`} stroke="#e2e8f0" strokeWidth={1.5} />
          {[-1, 1].map((k) => (
            <circle key={k} cx={plateX + 3} cy={plateY + k * 36} r={3.5} fill="#3b4250" />
          ))}
          <text x={plateX + 3} y={plateY} fontSize={22} fill="#1d232c" fontFamily={mono}
          style={MONO_STYLE} fontWeight={800} textAnchor="middle" dominantBaseline="middle" transform={`rotate(90,${plateX + 3},${plateY})`}>
            never
          </text>
        </g>
      )}
      <Sparks x={MOUTH + 3} y={EY} p={weld} />
      <Sparks x={MOUTH + 3} y={AY} p={weld2} />

      {/* slot labels, on the card beside each slot */}
      <Txt x={RGT - 24} y={AY} size={30} color="#1f6b45" anchor="end" opacity={aLabel0}>
        A = result
      </Txt>
      <Txt x={RGT - 24} y={AY} size={30} color="#1f6b45" anchor="end" opacity={aLabel1}>
        A = success value
      </Txt>
      <Txt x={RGT - 24} y={EY} size={30} color="#9b2f27" anchor="end" opacity={eLabel0}>
        E = expected errors
      </Txt>
      <Txt x={RGT - 24} y={EY} size={30} color="#9b2f27" anchor="end" opacity={eLabel2}>
        E = errors it admits to
      </Txt>
      <Txt x={L + 64} y={RY} size={30} color="#5a3fa0" anchor="start" opacity={rLabel0}>
        R = needs
      </Txt>
      <Txt x={L + 78} y={RY} size={30} color="#5a3fa0" anchor="start" opacity={rLabel3}>
        R = needs plugged in first
      </Txt>
      <Txt x={RGT - 24} y={EY} size={30} color="#5b6472" anchor="end" opacity={neverLabel}>
        never = can't fail
      </Txt>
      <Txt x={L + 78} y={RY} size={30} color="#5a3fa0" anchor="start" opacity={needsDb}>
        needs: Database
      </Txt>
      <Example x={L + 78} y={RY + 40} anchor="start" opacity={needsDb}>
        <tspan fill="#6b7280">an example</tspan>
      </Example>
      <Txt x={L + 64} y={RY} size={30} color="#5a3fa0" anchor="start" opacity={rNever}>
        R = never → runnable
      </Txt>

      {/* line 1: the success token */}
      {tokenOp > 0.01 && (
        <g opacity={tokenOp}>
          <circle cx={lerp(MOUTH - 20, OUT, tokenOut)} cy={AY} r={46} fill={`url(#${UID}-glowG)`} />
          <circle cx={lerp(MOUTH - 20, OUT, tokenOut)} cy={AY} r={30} fill={GREEN} stroke={GREEN_LIT} strokeWidth={3} />
          <Txt x={lerp(MOUTH - 20, OUT, tokenOut)} y={AY + 62} size={26} color={GREEN_LIT}>
            a value
          </Txt>
        </g>
      )}

      {/* line 2: error tags and the struck throw */}
      {tag(lerp(MOUTH - 60, MOUTH + 10, tags2), EY - 4, 'NotFound', RED, tags2Op * clamp01(tags2 * 2), 24)}
      {tag(lerp(MOUTH - 60, MOUTH + 10, clamp01(tags2 * 1.4 - 0.4)), EY + 54, 'Timeout', RED, tags2Op * clamp01(tags2 * 2 - 0.6), 24)}
      {typesGlow > 0.01 && tags2Op > 0.01 && (
        <rect x={MOUTH} y={EY - 30} width={170} height={116} rx={20} fill="none" stroke={RED_LIT} strokeWidth={3} opacity={typesGlow} />
      )}
      <Example x={MOUTH + 85} y={EY + 108} opacity={tags2Op}>
        made-up names
      </Example>
      {throwOp > 0.01 && (
        <g opacity={throwOp}>
          <Txt x={105} y={150} size={34} color={SOFT} font={mono} weight={700}>
            throw
          </Txt>
          <Strike x1={50} x2={160} y={150} p={throwStrike} />
          <Txt x={105} y={196} size={24} color={RED_LIT} opacity={throwStrike}>
            not thrown:
          </Txt>
          <Txt x={105} y={228} size={24} color={RED_LIT} opacity={throwStrike}>
            typed
          </Txt>
        </g>
      )}

      {/* line 4: 42 and the compiler */}
      {fortyOp > 0.01 && (
        <g opacity={fortyOp}>
          <circle cx={lerp(MOUTH - 30, OUT, fortyOut)} cy={AY} r={86} fill={`url(#${UID}-glowG)`} />
          <circle cx={lerp(MOUTH - 30, OUT, fortyOut)} cy={AY} r={60} fill={mix(GREEN, '#000000', 0.2)} stroke={GREEN_LIT} strokeWidth={4} />
          <Txt x={lerp(MOUTH - 30, OUT, fortyOut)} y={AY + 3} size={64} color="#ffffff" font={mono} weight={800}>
            42
          </Txt>
        </g>
      )}
      {compilerOp > 0.01 && (
        <g opacity={compilerOp}>
          <Tick x={OUT - 64} y={EY + 2} r={16} w={5} />
          <Txt x={OUT - 38} y={EY + 2} size={28} color={GREEN_LIT} anchor="start">
            compiler
          </Txt>
        </g>
      )}

      {/* line 5: the named error and "not an exception" */}
      {tag(lerp(MOUTH - 60, MOUTH + 12, err5), EY, 'Error', RED, err5Op * clamp01(err5 * 2), 28)}
      {excOp > 0.01 && (
        <g opacity={excOp}>
          <Txt x={OUT} y={EY + 74} size={30} color={SOFT} weight={600}>
            exception
          </Txt>
          <Strike x1={OUT - 76} x2={OUT + 76} y={EY + 74} p={excStrike} />
          <Txt x={OUT} y={EY + 118} size={34} color={RED_LIT} weight={800} opacity={aTypeOp / Math.max(0.01, excOp)}>
            a type
          </Txt>
        </g>
      )}

      {/* line 6: rejection → Error; Response */}
      {blobOp > 0.01 && (
        <g opacity={blobOp} transform={`translate(${blobX},${blobY}) rotate(${T * 40})`}>
          <path d="M -22 -6 L -8 -24 L 6 -10 L 24 -18 L 16 4 L 26 18 L 2 14 L -12 24 L -10 6 Z" fill="#8b93a1" stroke="#dfe5ee" strokeWidth={2} />
        </g>
      )}
      <Txt x={CODE_X + 140} y={EY + 40} size={26} color="#5b6472" opacity={span(T, w6.reject, w6.maps, 0.3, 0.3)}>
        rejected
      </Txt>
      {tag(lerp(MOUTH - 60, MOUTH + 12, err6), EY, 'Error', RED, err6Op * clamp01(err6 * 2), 28)}
      {tag(lerp(MOUTH - 60, MOUTH + 12, resp6), AY, 'Response', GREEN, resp6Op * clamp01(resp6 * 2), 26)}

      {/* line 3/7/8: fiber and stop sign */}
      <StopSign x={FIBER_HOME} y={TRACK_Y - 48} r={20} go={go} opacity={stopOp * (1 - fiberRise)} />
      <Fiber uid={UID} x={fiberX} y={fiberY} opacity={fiberOp} T={T} glow={fiberRise} />
      <Txt x={FIBER_HOME + 34} y={TRACK_Y - 48} size={26} color={RED_LIT} anchor="start" opacity={cannotLabel * (1 - go)}>
        cannot run yet
      </Txt>
      <Txt x={FIBER_HOME + 34} y={TRACK_Y - 48} size={26} color={GREEN_LIT} anchor="start" opacity={runnableLabel * (1 - fiberRise)}>
        runnable
      </Txt>

      {/* line 8: the Database plug */}
      <Plug x={plugX} y={RY} label="Database" opacity={plugOp} />
      {click > 0.01 && <circle cx={L} cy={RY} r={40 + 30 * click} fill="none" stroke={PURPLE_LIT} strokeWidth={3} opacity={click} />}

      {/* line 9: typed error and the defect */}
      {tag(lerp(MOUTH - 60, MOUTH + 12, err9), EY, 'Error', RED, err9Op * clamp01(err9 * 2), 28)}
      <Txt x={MOUTH + 70} y={EY + 52} size={24} color={RED_LIT} opacity={err9Op}>
        typed
      </Txt>
      <Shard x={C.x} y={shardY} rot={fall * 120} opacity={shardOp * (1 - win(T, w9.defect + 1.6, 0.6)) + shardOp * win(T, w9.defect + 1.6, 0.6)} />
      <Txt x={C.x + 56} y={BOT + 66} size={30} color={SOFT} anchor="start" opacity={defectLabel}>
        defect
      </Txt>
      <Txt x={C.x - 56} y={BOT + 52} size={24} color={DIM} anchor="end" opacity={notTypeLabel}>
        not in the type
      </Txt>
      <Txt x={C.x - 56} y={BOT + 84} size={24} color={DIM} anchor="end" opacity={notELabel}>
        not in E
      </Txt>
      <Txt x={C.x + 160} y={BOT + 66} size={24} color={DIM} anchor="start" opacity={catchAllOp}>
        (catchAllDefect can handle it)
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
