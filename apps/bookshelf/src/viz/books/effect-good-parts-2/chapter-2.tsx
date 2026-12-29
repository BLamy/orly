// Effect, chapter 2: three error names crowd the E slot until one AiError shell wraps them; the shell rolls out, turns
// to glass, catchReason reaches through it, a catch-all net sweeps the rest, unwrapReason cracks it open, and the same
// shape returns as UsersError with its status codes.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_TXT,
  Backdrop,
  Capsule,
  CastDefs,
  Cues,
  DIM,
  ERR,
  ERR_TXT,
  INK,
  Label,
  MONO,
  NEVER,
  OK,
  OK_TXT,
  REQ,
  REQ_TXT,
  TypeStrip,
  capW,
  clamp,
  lerp,
  mix,
  mw,
  pulse,
  slotPoint,
  slotW,
  smooth,
} from './cast';
import type { SlotSpec } from './cast';

const voice = voiceTrack(recording);
const ID = 'effect-good-parts-2-2';

const NAMES = ['RateLimitError', 'QuotaExceededError', 'SafetyBlockedError'];
const FS_E = 26;
const ROW = 32;
const W_EMPTY = 120;
const W_RL = slotW(NAMES[0], FS_E);
const W_3 = slotW(NAMES[1], FS_E);
const W_AI = slotW('AiError', 28);
const W_NEVER = slotW('never', 28);
const W_USERS = slotW('UsersError', 28);
const W_GEN = 64;
const W_STR = slotW('string', 28);

const MID = { x: 640, y: 220, k: 1.15 };
const RAIL = 450;
const X0 = 90;
const X1 = 1190;
const SHELL = { x: 320, w: 440, h: 200 };
const SHELL_Y = RAIL - SHELL.h / 2 - 8;
const STATION = { x: 730, w: 280, h: 236 };
const OUT = { x: 1050, y: 330 };
const PASS_X = 1074; // where an unhandled failure ends up: past the station
const COLS = [250, 640, 1030];
const GREEN = 300;
const RESULTS = ['Back off for 30 seconds', 'raise the quota', 'name the category'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cue = new Cues(tl);
  const life = cue.ch('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the E slot crowds
  cue.in('strip', 0, 0.5);
  cue.to('eRing', 1, voice.on(0, 'error channel'), 0.9, ease.draw);
  cue.out('eRing', voice.on(0, 'rate'), 0.5);
  cue.in('n1', voice.on(0, 'rate'), 0.6, ease.move);
  cue.in('n2', voice.on(0, 'quota'), 0.6, ease.move);
  cue.in('n3', voice.on(0, 'safety'), 0.6, ease.move);
  cue.in('callers', voice.on(0, 'every caller'), 0.7);
  cue.in('drag', voice.on(0, 'drags'), 1.6, ease.move);

  // line 1: wrap them in one AiError
  const L1 = voice.at(1);
  cue.out('callers', L1, 0.5);
  cue.move('up', 1, L1, 1.2);
  cue.to('wrap', 1, voice.on(1, 'wrap'), 1.3, ease.move);
  cue.in('aiName', voice.on(1, 'One tagged'), 0.6, ease.pop);
  cue.in('drawer', voice.on(1, 'reason field'), 0.8, ease.move);
  cue.in('union', voice.on(1, 'tagged union'), 0.6);
  cue.in('toOne', voice.on(1, 'one entry'), 0.9, ease.move);

  // line 2: run it; a single AiError rolls out; look through it
  const L2 = voice.at(2);
  cue.out('wrapO', L2, 0.6);
  cue.set('wrapO', 1, 0);
  cue.to('rail', 1, L2 + 0.3, 1.2, ease.draw);
  cue.to('roll', 1, voice.on(2, 'Out rolls'), 1.3, ease.move);
  cue.in('glass', voice.on(2, 'Look through'), 0.9, ease.move);
  cue.in('rlHot', voice.on(2, 'rate limit'), 0.5);
  cue.in('thirty', voice.on(2, 'thirty') - 0.05, 0.9, ease.move);

  // line 3: catchReason reaches through the shell
  const L3 = voice.at(3);
  cue.set('clock', 1, 0);
  cue.in('noLetters', L3, 0.6);
  cue.in('station', voice.on(3, 'catchReason'), 0.8, ease.move);
  cue.in('plate1', voice.on(3, 'parent'), 0.5, ease.pop);
  cue.in('plate2', voice.on(3, 'reason within'), 0.5, ease.pop);
  cue.to('probe', 1, voice.on(3, 'receives'), 0.9, ease.move);
  cue.to('pull', 1, voice.on(3, 'directly'), 1.3, ease.move);
  cue.to('probe', 0, voice.on(3, 'directly') + 0.9, 0.6, ease.move);
  cue.in('retry', voice.on(3, 'without'), 0.8, ease.move);
  cue.out('clock', voice.on(3, 'without'), 0.6);

  // line 4: a quota failure has no handler and passes through; then the catch-all net
  const L4 = voice.at(4);
  cue.out('retry', L4 + 0.2, 0.5);
  cue.set('shellO', 1, 0);
  cue.out('shellO', L4 + 0.1, 0.6);
  cue.to('oneHot', 1, voice.on(4, 'one reason'), 0.4);
  cue.to('oneHot', 0, voice.on(4, 'quota'), 0.5);
  cue.to('pass', 1, voice.on(4, 'quota') - 0.1, 0.9, ease.move);
  cue.to('pass', 2, voice.on(4, 'passes'), 1.7, ease.move);
  cue.in('passLbl', voice.on(4, 'stays') - 0.1, 0.6);
  cue.to('aiHot', 1, voice.on(4, 'stays'), 0.5);
  cue.to('aiHot', 0, voice.on(4, 'Add'), 0.6);
  cue.out('passLbl', voice.on(4, 'Add'), 0.4);
  cue.in('net', voice.on(4, 'second'), 0.8, ease.move);
  cue.to('q', 1, voice.on(4, 'every other'), 1.9, ease.linear);
  cue.in('netGlow', voice.on(4, 'drains'), 0.5);
  cue.in('never4', voice.on(4, 'drains'), 0.9, ease.move);

  // line 5: crack the shell, the union stands on the rail
  const L5 = voice.at(5);
  cue.out('stationO', L5, 0.6);
  cue.set('stationO', 1, 0);
  cue.move('center', 1, L5, 1.0);
  cue.in('shellO', L5 + 0.1, 0.6);
  cue.out('never4', L5, 0.5);
  cue.to('crack', 1, voice.on(5, 'Crack'), 0.9, ease.draw);
  cue.in('split', voice.on(5, 'unwrapReason'), 1.3, ease.move);
  cue.in('unwrapLbl', voice.on(5, 'unwrapReason'), 0.6);
  cue.in('back3', voice.on(5, 'lifts'), 0.9, ease.move);
  cue.in('land', voice.on(5, 'three causes'), 1.0, ease.move);

  // line 6: catchTags handles each
  const L6 = voice.at(6);
  cue.out('unwrapLbl', L6, 0.5);
  cue.in('green', L6 + 0.2, 1.0, ease.draw);
  cue.in('towers', voice.on(6, 'catchTags'), 0.8, ease.move);
  cue.in('h1', voice.on(6, 'Back off'), 1.0, ease.move);
  cue.in('h2', voice.on(6, 'raise'), 1.0, ease.move);
  cue.in('h3', voice.on(6, 'name'), 1.0, ease.move);
  cue.in('toNever', voice.after(6, 'category') + 0.1, 0.8, ease.move);

  // line 7: the same shape in a web service
  const L7 = voice.at(7);
  cue.in('l6out', L7, 0.6, ease.move);
  cue.in('users', L7, 0.8, ease.move);
  cue.in('uShell', voice.on(7, 'web service') - 0.1, 0.9, ease.pop);
  cue.in('uGlass', voice.on(7, 'wraps'), 0.8, ease.move);
  cue.in('u1', voice.on(7, 'missing'), 0.6, ease.pop);
  cue.in('u2', voice.on(7, 'short search'), 0.6, ease.pop);
  cue.to('swell', 1, voice.on(7, 'status'), 0.5, ease.move);
  cue.to('swell', 0, voice.after(7, 'code') + 0.4, 0.6, ease.move);

  // line 8: flat or nested, then the blue slot
  const L8 = voice.at(8);
  cue.in('uOut', L8, 0.7, ease.move);
  cue.in('generic', L8, 0.8, ease.move);
  cue.in('who', L8 + 0.3, 0.7, ease.pop);
  cue.in('flat', voice.on(8, 'Flat'), 0.8, ease.move);
  cue.in('ticks', voice.on(8, 'recover'), 1.1, ease.linear);
  cue.in('nested', voice.on(8, 'Nested'), 0.8, ease.move);
  cue.to('along', 1, voice.on(8, 'pass'), 2, ease.linear);
  cue.in('away', voice.on(8, 'quiet') - 0.1, 0.9, ease.move);
  cue.in('final', voice.on(8, 'quiet'), 1.2, ease.move);
  cue.in('rLit', voice.on(8, 'blue'), 0.7);
  cue.in('needs', voice.on(8, 'what a program'), 0.6);
  return { tl, cue, life };
}
const scene = buildScene();

function Rail({ y, color, x1, o, t, label }: { y: number; color: string; x1: number; o: number; t: number; label?: string }) {
  if (o <= 0.01 || x1 <= X0 + 1) return null;
  return (
    <g opacity={o}>
      <line x1={X0} x2={x1} y1={y} y2={y} stroke={color} strokeWidth={30} strokeOpacity={0.08} strokeLinecap="round" />
      <line x1={X0} x2={x1} y1={y} y2={y} stroke={color} strokeWidth={10} strokeOpacity={0.55} strokeLinecap="round" />
      <line x1={X0} x2={x1} y1={y} y2={y} stroke="#ffffff" strokeWidth={3} strokeOpacity={0.35} strokeDasharray="16 26" strokeDashoffset={-t * 46} />
      {label && <Label x={X1 - 4} y={y + 30} text={label} fs={26} color={color} anchor="end" o={clamp((x1 - X1 + 200) / 200)} />}
    </g>
  );
}

function Tower({ x, top, bottom, o, glow = 0, t }: { x: number; top: number; bottom: number; o: number; glow?: number; t: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x - 60} y={top - 6} width={120} height={bottom - top + 20} rx={16} fill={OK} opacity={0.06 + 0.16 * glow} />
      <rect x={x - 58} y={top} width={12} height={bottom - top + 12} rx={5} fill={AMBER} />
      <rect x={x + 46} y={top} width={12} height={bottom - top + 12} rx={5} fill={AMBER} />
      <rect x={x - 64} y={top - 8} width={128} height={12} rx={5} fill={AMBER_TXT} />
      {[0, 1].map((i) => {
        const u = (t * 0.5 + i / 2) % 1;
        const y = lerp(bottom - 30, top + 40, u);
        return <path key={i} d={`M ${x - 14} ${y + 7} L ${x} ${y - 7} L ${x + 14} ${y + 7}`} fill="none" stroke={OK_TXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.45 * Math.sin(u * Math.PI)} />;
      })}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const v = scene.cue.reader(s);
  const t = s.get(scene.life);

  // ── strip state ──
  const n1 = v('n1');
  const n2 = v('n2');
  const n3 = v('n3');
  const toOne = v('toOne');
  const back3 = v('back3');
  const toNever = v('toNever');
  const never4 = v('never4');
  const users = v('users');
  const generic = v('generic');
  const hs = [v('h1'), v('h2'), v('h3')];
  const stackW = smooth(n2) * (1 - smooth(toOne)) + smooth(back3) * (1 - smooth(toNever));
  const eH = 58 + (2 * ROW) * stackW;
  let eW = lerp(W_EMPTY, W_RL, smooth(n1));
  eW = lerp(eW, W_3, smooth(n2));
  eW = lerp(eW, W_AI, smooth(toOne));
  eW = lerp(eW, W_NEVER, smooth(never4));
  eW = lerp(eW, W_3, smooth(back3));
  eW = lerp(eW, W_NEVER, smooth(toNever));
  eW = lerp(eW, W_USERS, smooth(users));
  eW = lerp(eW, W_GEN, smooth(generic));
  const nIn = [n1, n2, n3];
  const eItems = NAMES.map((name, i) => {
    const early = nIn[i] * (1 - toOne);
    const late = clamp(back3 * 2.2 - 1.2) * (1 - toNever);
    const o = Math.max(early, late);
    return { text: name, fs: FS_E, o, dy: (i - 1) * ROW * stackW - (1 - nIn[i]) * 30 * (1 - late), strike: late > 0 ? hs[i] : 0 };
  });
  const slots: SlotSpec[] = [
    {
      letter: 'A',
      color: OK,
      txt: OK_TXT,
      w: lerp(W_STR, W_GEN, smooth(users)),
      items: [
        { text: 'string', o: 1 - users },
        { text: 'A', o: users, color: DIM },
      ],
    },
    {
      letter: 'E',
      color: mix(ERR, NEVER, Math.max(smooth(toNever) * (1 - users), smooth(never4))),
      txt: ERR_TXT,
      w: eW,
      h: eH,
      ring: v('eRing'),
      lit: 0.3 * pulse(t, 1.8) * (1 - n1) + 0.3 * stackW + 0.9 * v('aiHot') * (0.75 + 0.25 * pulse(t, 1.2)),
      items: [
        ...eItems,
        { text: 'AiError', o: toOne * (1 - clamp(back3 * 2.5)) * (1 - clamp(never4 * 2)) },
        { text: 'never', o: Math.max(toNever * (1 - users), clamp(never4 * 2 - 1)), color: DIM },
        { text: 'UsersError', o: users * (1 - generic) },
        { text: 'E', o: generic },
      ],
    },
    {
      letter: 'R',
      color: REQ,
      txt: REQ_TXT,
      w: W_NEVER,
      dim: 1 - v('rLit'),
      lit: v('rLit') * (0.6 + 0.4 * pulse(t, 2)),
      items: [
        { text: 'never', o: 1 - generic, color: DIM },
        { text: 'R', o: generic, color: REQ_TXT },
      ],
    },
  ];
  const up = smooth(v('up'));
  const fin = smooth(v('final'));
  const H = Math.max(84, eH + 26);
  const topK = 0.8;
  const topY = 46 + (H * topK) / 2;
  const sx = 640;
  let sy = lerp(MID.y, topY, up);
  let sk = lerp(MID.k, topK, up);
  sy = lerp(sy, 290, fin);
  sk = lerp(sk, 1.45, fin);
  const eSlot = slotPoint('Effect', slots, 1, sx, sy, sk);
  const rSlot = slotPoint('Effect', slots, 2, sx, sy, sk);

  // ── line 0 callers ──
  const callers = v('callers');
  const drag = v('drag');

  // ── line 1 shell with a drawer ──
  const wrap = v('wrap');
  const wrapO = v('wrapO');
  const WS = { x: 640, y: 360, w: 640, h: 270 };
  const drawer = smooth(v('drawer'));
  const aiName = v('aiName');
  const union = v('union');

  // ── runtime shell ──
  const rail = v('rail');
  const roll = v('roll');
  const glass = smooth(v('glass'));
  const center = smooth(v('center'));
  const split = smooth(v('split'));
  const shellX = lerp(lerp(-300, SHELL.x, smooth(roll)), 640, center);
  const shellY = lerp(SHELL_Y, 318, center);
  const shellW = lerp(SHELL.w, 560, center);
  const shellH = lerp(SHELL.h, 250, center);
  const pull = smooth(v('pull'));
  const probe = v('probe');
  const thirty = v('thirty');
  const clock = v('clock');
  const stationIn = smooth(v('station'));
  const stationO = v('stationO');
  const land = smooth(v('land'));
  const back3s = smooth(back3);
  const l6out = smooth(v('l6out'));
  const railX = lerp(X0, X1, smooth(rail));
  const rollSpin = (1 - smooth(roll)) * 4;

  const railO = 1 - l6out;
  const towers = smooth(v('towers'));
  const greenL = v('green');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Backdrop id={ID} t={t} />

      {/* rails */}
      <Rail y={RAIL} color={ERR} x1={railX} o={railO * (1 - 0.6 * smooth(toNever))} t={t} label="error" />
      <Rail y={GREEN} color={OK} x1={lerp(X0, X1, smooth(greenL))} o={railO * clamp(greenL * 3)} t={t} label="success" />

      {/* ── line 0: callers dragging all three ── */}
      {callers > 0.01 &&
        [300, 640, 980].map((cx, i) => {
          const dx = drag * 50 + Math.sin(t * 1.2 + i) * 4;
          const x = cx - 40 + dx;
          const y = 462;
          return (
            <g key={i} opacity={callers}>
              {[0, 1, 2].map((j) => {
                const lag = Math.max(0, drag * 50 - j * 12);
                const bx = cx - 40 - 108 - j * 34 + lag * 0.9;
                return (
                  <g key={j}>
                    <line x1={bx + 14} x2={j === 0 ? x - 76 : bx + 34 - 14} y1={y} y2={y} stroke={ERR_TXT} strokeWidth={2.5} opacity={0.7} />
                    <circle cx={bx} cy={y} r={14} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={2} />
                  </g>
                );
              })}
              <Capsule id={ID} x={x} y={y} w={150} h={62} tone="amber" name="caller" nameFs={28} />
            </g>
          );
        })}
      <Label x={640} y={392} text="every caller carries all three" fs={28} color={ERR_TXT} o={callers} />

      {/* ── line 1: the wrapping shell ── */}
      {wrap > 0.01 && wrapO > 0.01 && (
        <g opacity={wrapO}>
          <Capsule id={ID} x={WS.x} y={WS.y} w={WS.w} h={WS.h} tone="coral" glass={0.35 + 0.5 * (1 - aiName)} k={lerp(0.6, 1, smooth(wrap))} o={clamp(wrap * 2)}>
            <text x={0} y={-90} fill="#ffffff" fontSize={44} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central" opacity={aiName}>
              AiError
            </text>
            {drawer > 0.01 && (
              <g opacity={drawer}>
                <rect x={-250} y={-52} width={500} height={170} rx={22} fill="#3a120c" fillOpacity={0.55} stroke="#ffd0c6" strokeOpacity={0.6} strokeWidth={2} />
                <text x={-232} y={-30} fill="#ffd0c6" fontSize={24} fontFamily={MONO} fontWeight={700} dominantBaseline="central">
                  reason:
                </text>
              </g>
            )}
          </Capsule>
          {NAMES.map((name, i) => {
            const u = smooth(clamp(wrap * 1.3 - i * 0.15));
            const from = { x: eSlot.x, y: eSlot.y + (i - 1) * ROW * sk };
            const to = { x: WS.x + 40, y: WS.y + 2 + (i - 0.5) * 40 + 10 };
            const x = lerp(from.x, to.x, u);
            const y = lerp(from.y, to.y, u);
            return (
              <text key={name} x={x} y={y} fill={ERR_TXT} fontSize={lerp(FS_E * sk, 30, u)} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central" opacity={clamp(wrap * 4)}>
                {name}
                <tspan fill="#ffd0c6" opacity={union}>{i < 2 ? ' |' : ''}</tspan>
              </text>
            );
          })}
        </g>
      )}

      {/* the net */}
      {v('net') > 0.01 && stationO > 0.01 && (
        <g opacity={stationO * v('net')}>
          {(() => {
            const n = smooth(v('net'));
            const gl = v('netGlow');
            const w = 340 * n;
            const top = OUT.y - 40;
            const D = 270 * n;
            const d = `M ${OUT.x - w / 2} ${top} Q ${OUT.x} ${top + D} ${OUT.x + w / 2} ${top}`;
            const mesh = Array.from({ length: 9 }, (_, i) => {
              const u = (i + 1) / 10;
              const x = OUT.x - w / 2 + w * u;
              const yb = top + 2 * D * u * (1 - u);
              return <line key={i} x1={x} x2={x} y1={top} y2={yb} stroke={OK_TXT} strokeWidth={1.5} opacity={0.45} />;
            });
            return (
              <g>
                {gl > 0.01 && <path d={d} fill={OK} opacity={0.12 * gl} />}
                {mesh}
                {[0.3, 0.6].map((f) => (
                  <path key={f} d={`M ${OUT.x - w / 2 + w * 0.1 * f} ${top + D * 0.1 * f} Q ${OUT.x} ${top + D * (0.25 + f * 0.6)} ${OUT.x + w / 2 - w * 0.1 * f} ${top + D * 0.1 * f}`} fill="none" stroke={OK_TXT} strokeWidth={1.5} opacity={0.4} />
                ))}
                <path d={d} fill="none" stroke={OK_TXT} strokeWidth={4} />
                <line x1={OUT.x - w / 2} x2={OUT.x + w / 2} y1={top} y2={top} stroke={OK_TXT} strokeWidth={4} strokeLinecap="round" />
                <Label x={OUT.x} y={top - 66} text="catch-all:" fs={28} color={OK_TXT} />
                <Label x={OUT.x} y={top - 32} text="every other reason" fs={28} color={OK_TXT} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 4: no handler for this reason: the shell rolls past the station unopened ── */}
      {(() => {
        const p = v('pass');
        const o = stationO * clamp(p * 4) * (1 - clamp(smooth(v('net')) * 1.6));
        if (o <= 0.01) return null;
        const x = p <= 1 ? lerp(-240, 310, smooth(p)) : lerp(310, PASS_X, smooth(p - 1));
        const y = RAIL - 82;
        return (
          <g opacity={o}>
            <Capsule id={ID} x={x} y={y} w={380} h={148} tone="coral" glass={0.88}>
              <rect x={-166} y={-34} width={332} height={68} rx={34} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={2.5} />
              <text x={0} y={1} fill="#ffffff" fontSize={26} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                {NAMES[1]}
              </text>
            </Capsule>
            <Label x={x} y={y - 100} text="AiError" fs={30} mono color={ERR_TXT} weight={800} />
          </g>
        );
      })()}
      <Label x={PASS_X} y={218} text="unhandled: still AiError" fs={28} color={INK} o={v('passLbl') * stationO} />

      {/* ── line 4: every other reason drops into the net (behind the station) ── */}
      {(() => {
        const q = v('q');
        if (stationO <= 0.01 || (q <= 0.01 && v('net') <= 0.01)) return null;
        return [NAMES[1], NAMES[2]].map((name, i) => {
          const u = clamp(q * 1.35 - i * 0.35);
          // the first is the one that passed through, out of its shell; the second rolls in along the rail
          const waits = i === 0;
          const o = waits ? clamp(v('net') * 2) : clamp(u * 6);
          if (o <= 0.01) return null;
          const fall = waits ? smooth(u) : smooth(clamp((u - 0.7) / 0.3));
          const x = waits ? lerp(PASS_X, OUT.x - 6, fall) : lerp(-180, OUT.x, smooth(clamp(u / 0.75))) + 6 * fall;
          const y = lerp(waits ? RAIL - 82 : RAIL - 36, OUT.y + (i ? 66 : 14), fall);
          const k = lerp(1, 0.82, fall);
          return <Capsule key={name} id={ID} x={x} y={y} w={capW(name, '', 22, 0) - 20} h={56} tone="coral" name={name} nameFs={22} k={k} rot={(i ? 3 : -3) * fall} o={stationO * o} />;
        });
      })()}

      {/* ── catchReason station ── */}
      {stationIn > 0.01 && stationO > 0.01 && (
        <g opacity={stationO}>
          {(() => {
            const top = lerp(RAIL, RAIL - STATION.h, stationIn);
            const x = STATION.x;
            return (
              <g>
                <rect x={x - STATION.w / 2 - 14} y={top - 14} width={STATION.w + 28} height={RAIL - top + 40} rx={30} fill={AMBER} opacity={0.07 + 0.04 * pulse(t, 2.6)} />
                <rect x={x - STATION.w / 2} y={top} width={STATION.w} height={RAIL - top + 12} rx={22} fill={`url(#${ID}-block)`} stroke={AMBER} strokeWidth={3.5} />
                <rect x={x - STATION.w / 2 - 6} y={RAIL - 62} width={18} height={60} rx={6} fill={AMBER_TXT} opacity={0.5 + 0.4 * pulse(t, 1.4)} />
                <rect x={x - STATION.w / 2 + 14} y={top + 4} width={STATION.w - 28} height={26} rx={12} fill={`url(#${ID}-shine)`} opacity={0.12} />
                {stationIn > 0.9 && (
                  <g>
                    <Label x={x} y={top + 34} text="catchReason" fs={30} mono color={AMBER_TXT} weight={700} />
                    <g opacity={v('plate1')} transform={`translate(${x} ${top + 92}) scale(${lerp(0.7, 1, v('plate1'))})`}>
                      <rect x={-110} y={-22} width={220} height={44} rx={10} fill={ERR} fillOpacity={0.2} stroke={ERR_TXT} strokeWidth={2} />
                      <Label x={0} y={0} text="AiError" fs={26} mono color={INK} weight={700} />
                    </g>
                    <g opacity={v('plate2')} transform={`translate(${x} ${top + 148}) scale(${lerp(0.7, 1, v('plate2'))})`}>
                      <rect x={-118} y={-22} width={236} height={44} rx={10} fill={ERR} fillOpacity={0.2 + 0.5 * v('oneHot')} stroke={ERR_TXT} strokeWidth={2 + 2 * v('oneHot')} />
                      <Label x={0} y={0} text="RateLimitError" fs={26} mono color={INK} weight={700} />
                    </g>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ── the runtime shell ── */}
      {roll > 0.01 && land < 0.999 && (
        <g>
          {(() => {
            const x = shellX;
            const y = shellY + Math.sin(t * 1.3) * 2 * glass;
            const inner = 1 - pull;
            // the shell's halves when unwrapped
            const halves = split > 0.01;
            const shellO = 1 - smooth(clamp(split * 1.3 - 0.2));
            const crack = v('crack');
            const crackD = `M ${shellW * 0.06} ${-shellH / 2} L ${shellW * 0.1} ${-shellH * 0.3} L ${shellW * 0.03} ${-shellH * 0.12} L ${shellW * 0.11} ${shellH * 0.08} L ${shellW * 0.04} ${shellH * 0.28} L ${shellW * 0.08} ${shellH / 2}`;
            const stacked = back3s > 0 ? 0 : 1;
            const content = (
              <g>
                {/* runtime inner reason */}
                {glass > 0.01 && inner > 0.01 && center < 0.5 && (
                  <g opacity={glass * inner * (1 - center * 2)}>
                    <rect x={-150} y={-48} width={300} height={96} rx={48} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={2.5} />
                    <rect x={-120} y={-44} width={240} height={30} rx={15} fill={`url(#${ID}-shine)`} opacity={0.45} />
                    <text x={0} y={thirty > 0.01 ? -16 : 0} fill="#ffffff" fontSize={28} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                      RateLimitError
                    </text>
                    <text x={0} y={22} fill="#ffffff" fontSize={24} fontFamily={MONO} fontWeight={600} textAnchor="middle" dominantBaseline="central" opacity={thirty}>
                      retryAfter: 30
                    </text>
                  </g>
                )}
                {/* the union inside, when centred for unwrapping */}
                {center > 0.01 &&
                  NAMES.map((name, i) => (
                    <g key={name} opacity={center * stacked} transform={`translate(0 ${(i - 1) * 64})`}>
                      <rect x={-180} y={-27} width={360} height={54} rx={27} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={2} />
                      <text x={0} y={1} fill="#ffffff" fontSize={26} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central">
                        {name}
                      </text>
                    </g>
                  ))}
                {crack > 0.01 && !halves && <path d={crackD} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinejoin="round" pathLength={1} strokeDasharray={`${crack} 1`} />}
              </g>
            );
            if (!halves) {
              return (
                <g>
                  <Capsule id={ID} x={x} y={y} w={shellW} h={shellH} tone="coral" glass={glass * 0.88} rot={rollSpin * -6 * (1 - glass)} name={glass < 0.5 ? 'AiError' : undefined} nameFs={40} o={v('shellO')}>
                    {content}
                  </Capsule>
                  {glass > 0.5 && center < 0.5 && <Label x={x} y={y - shellH / 2 - 26} text="AiError" fs={32} mono color={ERR_TXT} weight={800} o={(glass - 0.5) * 2 * (1 - center * 2) * v('shellO')} />}
                </g>
              );
            }
            // split: two halves fall apart
            const dx = split * 120;
            const dy = split * split * 90;
            return (
              <g opacity={shellO}>
                <defs>
                  <clipPath id={`${ID}-lh`}>
                    <rect x={-shellW / 2 - 10} y={-shellH / 2 - 10} width={shellW / 2 + shellW * 0.07 + 10} height={shellH + 20} />
                  </clipPath>
                  <clipPath id={`${ID}-rh`}>
                    <rect x={shellW * 0.07} y={-shellH / 2 - 10} width={shellW / 2 + 10} height={shellH + 20} />
                  </clipPath>
                </defs>
                <g transform={`translate(${x - dx} ${y + dy}) rotate(${-split * 14})`} clipPath={`url(#${ID}-lh)`}>
                  <Capsule id={ID} x={0} y={0} w={shellW} h={shellH} tone="coral" glass={0.88} shadow={false} />
                </g>
                <g transform={`translate(${x + dx} ${y + dy}) rotate(${split * 14})`} clipPath={`url(#${ID}-rh)`}>
                  <Capsule id={ID} x={0} y={0} w={shellW} h={shellH} tone="coral" glass={0.88} shadow={false} />
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {/* catchTags towers */}
      {towers > 0.01 && COLS.map((x, i) => <Tower key={i} x={x} top={lerp(RAIL, GREEN - 58, towers)} bottom={RAIL} o={towers * (1 - l6out)} glow={hs[i] * (1 - hs[i])} t={t} />)}
      {/* the three causes: out of the shell, onto the rail, then handled */}
      {back3s > 0.01 &&
        NAMES.map((name, i) => {
          const from = { x: 640, y: 318 + (i - 1) * 64 };
          const to = { x: COLS[i], y: RAIL - 38 - 7 };
          const u = land;
          const x = lerp(from.x, to.x, u);
          const y = lerp(from.y, to.y, u) - Math.sin(u * Math.PI) * 40;
          const h = hs[i];
          const lift = smooth(h);
          const w = lerp(360, capW(name, '', 26, 0), u);
          const greenY = GREEN - 30 - 7;
          const res = RESULTS[i];
          const rw = mw(res, 24) + 48;
          return (
            <g key={name} opacity={1 - l6out}>
              <Capsule id={ID} x={x} y={lerp(y, greenY, lift)} w={lerp(w, rw, lift)} h={lerp(lerp(54, 76, u), 60, lift)} tone="coral" name={name} nameFs={26} o={1 - smooth(clamp(h * 2))} />
              {h > 0.01 && (
                <Capsule id={ID} x={x} y={lerp(y, greenY, lift)} w={lerp(w, rw, lift)} h={lerp(76, 60, lift)} tone="green" name={res} nameFs={24} o={smooth(clamp(h * 2 - 0.4))} />
              )}
            </g>
          );
        })}
      <Label x={640} y={198} text="catchTags" fs={34} mono color={AMBER_TXT} weight={700} o={towers * (1 - l6out)} />
      <Label x={640} y={192} text={'unwrapReason("AiError")'} fs={32} mono color={INK} weight={700} o={v('unwrapLbl')} />

      {/* the 30-second clock */}
      {thirty > 0.01 && clock > 0.01 && (
        <g opacity={clock * clamp(thirty * 2)} transform={`translate(${OUT.x} ${OUT.y - 6}) scale(${lerp(0.6, 1, smooth(thirty))})`}>
          {(() => {
            const r = 118;
            const a = smooth(thirty) * Math.PI;
            const wedge = `M 0 0 L 0 ${-r + 14} A ${r - 14} ${r - 14} 0 ${a > Math.PI - 0.001 ? 1 : 0} 1 ${((r - 14) * Math.sin(a)).toFixed(2)} ${(-(r - 14) * Math.cos(a)).toFixed(2)} Z`;
            return (
              <g>
                <circle r={r + 20} fill={ERR} opacity={0.08} />
                <rect x={-16} y={-r - 26} width={32} height={20} rx={5} fill="#ffd0c6" />
                <circle r={r} fill="#1a1012" stroke="#ffd0c6" strokeWidth={5} />
                <path d={wedge} fill={ERR} opacity={0.45} />
                {Array.from({ length: 12 }, (_, i) => {
                  const aa = (i / 12) * Math.PI * 2;
                  return <line key={i} x1={Math.sin(aa) * (r - 8)} y1={-Math.cos(aa) * (r - 8)} x2={Math.sin(aa) * (r - 20)} y2={-Math.cos(aa) * (r - 20)} stroke="#ffd0c6" strokeWidth={3} />;
                })}
                <text x={0} y={-4} fill="#ffffff" fontSize={84} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                  30
                </text>
                <Label x={0} y={-r - 50} text="the docs' example" fs={26} color={DIM} />
                <text x={0} y={56} fill="#ffd0c6" fontSize={28} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central">
                  seconds
                </text>
              </g>
            );
          })()}
        </g>
      )}

      {/* the probe and the reason it pulls out */}
      {probe > 0.01 && stationO > 0.01 && (
        <g>
          {(() => {
            const sxp = STATION.x - STATION.w / 2;
            const tip = lerp(sxp, SHELL.x, smooth(probe));
            const tipX = lerp(tip, sxp, 0) + 0;
            return (
              <g>
                <line x1={sxp} x2={tipX} y1={SHELL_Y} y2={SHELL_Y} stroke={AMBER_TXT} strokeWidth={6} strokeLinecap="round" />
                <circle cx={tipX} cy={SHELL_Y} r={12} fill="none" stroke={AMBER_TXT} strokeWidth={5} />
              </g>
            );
          })()}
        </g>
      )}
      {pull > 0.01 && pull < 0.999 && (
        <Capsule id={ID} x={lerp(SHELL.x, STATION.x, pull)} y={SHELL_Y} w={300} h={96} tone="coral" name="RateLimitError" field="retryAfter: 30" nameFs={28} k={lerp(1, 0.4, pull)} o={1 - clamp((pull - 0.8) * 5)} />
      )}
      {/* the handler's answer */}
      {v('retry') > 0.01 && (
        <Capsule id={ID} x={lerp(STATION.x, OUT.x, smooth(v('retry')))} y={OUT.y} w={290} h={120} tone="green" k={lerp(0.5, 1, smooth(v('retry')))} o={v('retry')}>
          <text x={0} y={-22} fill="#ffffff" fontSize={30} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
            Retry after
          </text>
          <text x={0} y={22} fill="#ffffff" fontSize={30} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
            30 seconds
          </text>
        </Capsule>
      )}

      {/* ── line 7: UsersError ── */}
      {(() => {
        const u = v('uShell');
        const out = smooth(v('uOut'));
        if (u <= 0.01 || out >= 0.99) return null;
        const g = smooth(v('uGlass'));
        const sw = v('swell');
        const items = [
          { name: 'UserNotFound', code: '404', o: v('u1'), x: -220 },
          { name: 'SearchQueryTooShort', code: '422', o: v('u2'), x: 220 },
        ];
        return (
          <g opacity={1 - out} transform={`translate(0 ${out * 40})`}>
            <Capsule id={ID} x={640} y={330} w={940} h={270} tone="coral" glass={g * 0.88} k={lerp(0.5, 1, smooth(u))} o={clamp(u * 2)} name={g < 0.5 ? 'UsersError' : undefined} nameFs={44}>
              {items.map((it) => (
                <g key={it.name} opacity={it.o} transform={`translate(${it.x} 14) scale(${lerp(0.6, 1, smooth(it.o))})`}>
                  <rect x={-200} y={-80} width={400} height={160} rx={60} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={2.5} />
                  <rect x={-160} y={-75} width={320} height={40} rx={20} fill={`url(#${ID}-shine)`} opacity={0.45} />
                  <text x={0} y={-36} fill="#ffffff" fontSize={28} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                    {it.name}
                  </text>
                  <text x={0} y={26} fill="#ffffff" fontSize={lerp(56, 76, smooth(sw))} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                    {it.code}
                  </text>
                </g>
              ))}
            </Capsule>
            <Label x={640} y={170} text="UsersError" fs={36} mono color={ERR_TXT} weight={800} o={g * clamp(u * 2)} />
            <Label x={640} y={492} text="status codes" fs={28} color={DIM} o={sw > 0.01 ? clamp(v('swell') * 3) : 0} />
          </g>
        );
      })()}

      {/* ── line 8: flat for a caller that recovers from each cause, nested for callers that pass it on ── */}
      {(() => {
        const who = v('who');
        const f = smooth(v('flat'));
        const n = smooth(v('nested'));
        const away = smooth(v('away'));
        if (who <= 0.01 || away >= 0.99) return null;
        const ROWS = [250, 330, 410];
        const CALLERS = [790, 960, 1130];
        const along = v('along');
        const step = Math.min(1.999, along * 2);
        const hop = step - Math.floor(step);
        const shellX8 = lerp(CALLERS[Math.floor(step)], CALLERS[Math.floor(step) + 1], along >= 1 ? 1 : smooth(clamp(hop * 1.5 - 0.25)));
        return (
          <g opacity={1 - away} transform={`translate(0 ${away * 60})`}>
            <Capsule id={ID} x={505} y={330} w={150} h={66} tone="amber" name="caller" nameFs={28} k={lerp(0.6, 1, who)} o={clamp(who * 2)} />
            {f > 0.01 &&
              NAMES.map((name, i) => {
                const tick = clamp(v('ticks') * 3.2 - i * 0.9);
                return (
                  <g key={name} opacity={f}>
                    <path d={`M 372 ${ROWS[i]} C 410 ${ROWS[i]}, 396 330, 428 330`} fill="none" stroke={tick > 0.5 ? OK : ERR_TXT} strokeWidth={3.5} opacity={0.8} />
                    <Capsule id={ID} x={lerp(20, 212, f)} y={ROWS[i]} w={318} h={60} tone="coral" name={name} nameFs={24} />
                    {tick > 0.01 && (
                      <g transform={`translate(372 ${ROWS[i]}) scale(${lerp(1.7, 1, smooth(tick))})`} opacity={clamp(tick * 2)}>
                        <circle r={19} fill={OK} stroke="#ffffff" strokeWidth={2.5} />
                        <path d="M -8 0 L -2 7 L 9 -7" fill="none" stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
                      </g>
                    )}
                  </g>
                );
              })}
            <Label x={330} y={492} text="flat: recover from each cause" fs={30} color={INK} o={f} />
            <line x1={668} x2={668} y1={220} y2={500} stroke={DIM} strokeWidth={2} opacity={0.35 * n} />
            {CALLERS.map((cx, i) => (
              <g key={cx}>
                <Capsule id={ID} x={cx} y={404} w={140} h={62} tone="amber" name="caller" nameFs={26} k={lerp(0.6, 1, who)} o={clamp(who * 2)} />
                {i < 2 && <path d={`M ${cx + 79} 394 L ${cx + 89} 404 L ${cx + 79} 414`} fill="none" stroke={AMBER_TXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={who} />}
              </g>
            ))}
            {n > 0.01 && (
              <g transform={`translate(${shellX8} ${lerp(200, 300, n) - Math.sin(clamp(hop * 1.5 - 0.25) * Math.PI) * 14})`} opacity={n}>
                <Capsule id={ID} x={0} y={0} w={150} h={96} tone="coral" glass={0.88}>
                  {[-24, 0, 24].map((dy) => (
                    <rect key={dy} x={-38} y={dy - 8} width={76} height={16} rx={8} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={1.5} />
                  ))}
                </Capsule>
                <Label x={0} y={-70} text="AiError" fs={28} mono color={ERR_TXT} weight={800} />
              </g>
            )}
            <Label x={960} y={492} text="nested: pass it along" fs={30} color={INK} o={n} />
          </g>
        );
      })()}

      {/* ── the strip ── */}
      {v('rLit') > 0.01 && <ellipse cx={rSlot.x} cy={sy} rx={140 * sk} ry={90 * sk} fill={REQ} opacity={0.12 * v('rLit') * (0.7 + 0.3 * pulse(t, 2))} />}
      <TypeStrip id={ID} x={sx} y={sy} k={sk} slots={slots} o={v('strip')} letters={(1 - stackW * up) * (1 - generic) * (1 - v('noLetters'))} />
      <Label x={rSlot.x} y={sy + 100} text="what a program needs" fs={32} color={REQ_TXT} o={v('needs')} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
