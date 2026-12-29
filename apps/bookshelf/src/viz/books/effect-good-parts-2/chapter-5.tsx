// Effect, chapter 5: resources come with a promise to close; a scope is a column of plates, acquired bottom up and
// released top down through one door, a heartbeat fiber dies with its scope, tenants get child scopes, and the strip,
// the slots and the scope come together as one picture.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER_TXT,
  Backdrop,
  Bolt,
  Capsule,
  CastDefs,
  Cues,
  DEFECT,
  DIM,
  ERR,
  ERR_TXT,
  INK,
  Label,
  LayerBlock,
  MONO,
  NEVER,
  OK,
  OK_TXT,
  REQ,
  REQ_TXT,
  SCOPE,
  SCOPE_TXT,
  TypeStrip,
  clamp,
  fillOf,
  lerp,
  mix,
  pulse,
  slotPoint,
  slotW,
  smooth,
} from './cast';
import type { SlotSpec } from './cast';

const voice = voiceTrack(recording);
const ID = 'effect-good-parts-2-5';

const COL = { x: 640, top: 150, bot: 505, w: 520 };
const PW = 440;
const PH = 80;
const PY = (i: number) => 452 - i * 92;
const LEFT = COL.x - COL.w / 2 - 22;
const RIGHT = COL.x + COL.w / 2 + 22;
const DOOR = { x: 640, y: 236 };
// where a closed plate ends up: to the right of the scope, the transporter low, the mailer high
const SHELF = { x: 1088, k: 0.74, y: [452, 262] };
const W_GEN = 64;

// heartbeat: one turn every 5 seconds from the moment it is forked
const HB_START = voice.on(5, 'heartbeat');
const HB_STOP = voice.on(5, 'scope closes');

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cue = new Cues(tl);
  const life = cue.ch('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: open things, promise to close them
  cue.in('strip', 0, 0.5);
  cue.in('chip1', voice.on(0, 'connections') - 0.1, 0.5, ease.pop);
  cue.in('chip2', voice.on(0, 'transporters') - 0.1, 0.5, ease.pop);
  cue.in('chip3', voice.on(0, 'background') - 0.1, 0.5, ease.pop);
  cue.in('locks', voice.on(0, 'promise'), 0.6, ease.pop);
  cue.to('run', 1, voice.on(0, 'kept'), voice.on(0, 'dies') - voice.on(0, 'kept'), ease.linear);
  cue.in('runO', voice.on(0, 'kept') - 0.2, 0.4);
  cue.in('die', voice.on(0, 'dies'), 0.4, ease.pop);
  cue.in('shut', voice.on(0, 'halfway'), 0.6, ease.move);
  cue.in('always', voice.on(0, 'through'), 0.5);

  // line 1: a scope; acquire / release
  const L1 = voice.at(1);
  cue.out('runO', L1, 0.5);
  cue.out('locksO', L1 + 0.6, 0.5);
  cue.set('locksO', 1, 0);
  cue.out('always', L1 + 1.2, 0.5);
  cue.in('frame', voice.on(1, 'runs in a scope'), 0.9, ease.move);
  cue.to('land0', 1, voice.on(1, 'scope') + 0.1, 1.0, ease.move);
  cue.in('split', voice.on(1, 'pairs'), 0.6, ease.move);
  cue.in('lblBuild', voice.on(1, 'how to build'), 0.5);
  cue.in('lblClose', voice.on(1, 'how to close'), 0.5);
  cue.in('check0', voice.on(1, 'registered'), 0.6, ease.pop);

  // line 2: the mailer on top; bottom up
  const L2 = voice.at(2);
  cue.out('lblBuild', L2 + 0.5, 0.5);
  cue.out('lblClose', L2 + 0.5, 0.5);
  cue.in('feed', L2, 0.8, ease.move);
  cue.in('land1', voice.on(2, 'mailer') - 0.1, 0.9, ease.move);
  cue.in('check1', voice.on(2, 'adds'), 0.6, ease.pop);
  cue.in('upArrow', voice.on(2, 'bottom up'), 0.8, ease.draw);
  cue.in('n1', voice.on(2, 'transporter first'), 0.5, ease.pop);
  cue.in('n2', voice.on(2, 'then the mailer'), 0.5, ease.pop);
  cue.to('glow', 1, voice.on(2, 'stack keeps'), 0.4);
  cue.to('glow', 0, voice.end(2) + 0.5, 0.6);

  // line 3: the scope closes, plates pop in reverse
  const L3 = voice.at(3);
  cue.out('feed', L3, 0.5);
  cue.out('upArrow', L3, 0.5);
  cue.out('n1', L3, 0.5);
  cue.out('n2', L3, 0.5);
  cue.to('closing', 1, voice.on(3, 'scope closes'), 0.5);
  cue.to('closing', 0, voice.on(3, 'scope closes') + 1.4, 0.6);
  cue.to('pop1', 1, voice.on(3, 'pop') - 0.1, 1.3, ease.move);
  cue.in('c1', voice.on(3, 'pop') + 0.8, 0.5);
  cue.in('rule', voice.on(3, 'last'), 0.6);
  cue.to('pop0', 1, voice.on(3, 'things') - 0.2, 1.3, ease.move);
  cue.in('c0', voice.on(3, 'things') + 0.8, 0.5);
  cue.in('list', voice.on(3, 'You never'), 0.5);
  cue.to('strike', 1, voice.on(3, 'write'), 0.6, ease.draw);
  cue.out('listO', voice.on(3, 'the stack is') + 0.3, 0.5);
  cue.set('listO', 1, 0);
  cue.to('glow', 1, voice.on(3, 'the stack is'), 0.4);
  cue.to('glow', 0, voice.end(3) + 0.6, 0.6);

  // line 4: every ending through the same door; then the mailer's build fails and the transporter still closes
  const L4 = voice.at(4);
  cue.out('c1', L4, 0.4);
  cue.out('c0', L4, 0.4);
  cue.out('rule', L4, 0.4);
  cue.set('mail', 1, 0);
  cue.out('mail', L4, 0.4);
  cue.to('pop1', 0, L4 + 0.5, 0.05);
  cue.to('pop0', 0, L4 + 0.1, 0.8, ease.move);
  cue.in('door', voice.on(4, 'same door'), 0.6, ease.pop);
  cue.to('a1', 1, voice.on(4, 'success'), 0.7, ease.draw);
  cue.to('a2', 1, voice.on(4, 'failure'), 0.7, ease.draw);
  cue.to('a3', 1, voice.on(4, 'interruption'), 0.7, ease.draw);
  const build = voice.on(4, 'Suppose') + 0.1;
  cue.in('mTry', build - 0.2, 0.5);
  cue.to('mBuild', 1, build, Math.max(0.4, voice.on(4, 'fails') - build), ease.linear);
  cue.in('mFail', voice.on(4, 'fails'), 0.4, ease.pop);
  cue.to('flash', 1, voice.on(4, 'underneath') - 0.2, 0.3);
  cue.to('flash', 0, voice.on(4, 'underneath') + 0.6, 0.5);
  cue.to('pop0', 1, voice.on(4, 'still') - 0.1, 1.2, ease.move);
  cue.in('still', voice.on(4, 'closes') + 0.2, 0.5);
  cue.in('finNote', voice.on(4, 'finalizer'), 0.6);
  cue.to('exit', 1, voice.on(4, 'see') - 0.1, 1.1, ease.move);

  // line 5: a heartbeat fiber in the scope
  const L5 = voice.at(5);
  cue.out('door', L5, 0.5);
  cue.out('a1', L5, 0.5);
  cue.out('a2', L5, 0.5);
  cue.out('a3', L5, 0.5);
  cue.out('finNote', L5, 0.5);
  cue.out('exitO', L5, 0.5);
  cue.set('exitO', 1, 0);
  cue.out('mTry', L5, 0.4);
  cue.out('still', L5, 0.4);
  cue.to('pop0', 0, L5 + 0.1, 0.8, ease.move);
  cue.in('mail', L5 + 0.4, 0.6);
  cue.to('split', 0, L5 + 0.3, 0.7, ease.move);
  cue.in('land2', voice.on(5, 'Fork'), 0.9, ease.move);
  cue.in('fiberLbl', voice.on(5, 'heartbeat'), 0.6);
  cue.in('every', voice.on(5, 'every'), 0.5);
  cue.to('closing', 1, voice.on(5, 'scope closes'), 0.4);
  cue.to('closing', 0, voice.on(5, 'scope closes') + 1.2, 0.6);
  cue.in('zz', voice.on(5, 'interrupted'), 0.6);

  // line 6: child scopes per tenant
  const L6 = voice.at(6);
  cue.out('fiberLbl', voice.on(5, 'scope closes'), 0.5);
  cue.out('every', L6, 0.4);
  cue.out('zz', L6 + 0.3, 0.4);
  cue.in('clear', L6 + 0.2, 0.9, ease.move);
  cue.move('trunk', 1, voice.on(6, 'nest'), 1.1);
  cue.in('kid1', voice.on(6, 'one database'), 0.8, ease.move);
  cue.in('kid2', voice.on(6, 'per tenant'), 0.8, ease.move);
  cue.to('kidGlow', 1, voice.on(6, 'child scope'), 0.4);
  cue.to('kidGlow', 0, voice.after(6, 'child scope') + 0.6, 0.6);
  cue.to('timer', 1, voice.on(6, 'idle'), 1.0, ease.linear);
  cue.in('release', voice.after(6, 'minute'), 0.8, ease.move);
  cue.in('policy', voice.on(6, 'policy'), 0.6);

  // line 7: step back; the error slot
  const L7 = voice.at(7);
  cue.in('step', L7, 1.3, ease.move);
  cue.in('lane', voice.on(7, 'Expected'), 0.9, ease.draw);
  cue.in('eLit', voice.on(7, 'error slot'), 0.6);
  cue.in('catch', voice.on(7, 'catch'), 0.7, ease.move);
  cue.in('unwrap', voice.on(7, 'unwrap'), 0.8, ease.move);
  cue.in('drain', voice.on(7, 'drain'), 0.8, ease.move);

  // line 8: the requirements slot
  const L8 = voice.at(8);
  cue.out('eSide', L8, 0.6);
  cue.set('eSide', 1, 0);
  cue.in('rLit', voice.on(8, 'Needs'), 0.6);
  cue.to('keyFly', 1, voice.on(8, 'keys'), 0.9, ease.move);
  cue.in('ctx', voice.on(8, 'contexts'), 0.6, ease.pop);
  cue.in('lay', voice.on(8, 'layers'), 0.6, ease.pop);
  cue.in('studs', voice.on(8, 'hiding'), 0.7);

  // line 9: a scope around the whole run
  const L9 = voice.at(9);
  cue.out('rSide', L9, 0.6);
  cue.set('rSide', 1, 0);
  cue.in('wrap', voice.on(9, 'around'), 1.4, ease.move);
  cue.out('drain', L9 + 0.2, 0.9);
  cue.to('rev', 1, voice.on(9, 'reverse'), 1.2, ease.linear);
  cue.in('w1', voice.on(9, 'Errors'), 0.5);
  cue.in('w2', voice.on(9, 'dependencies'), 0.5);
  cue.in('w3', voice.on(9, 'resources'), 0.5);
  cue.in('values', voice.on(9, 'Values'), 0.6);
  cue.in('effect', voice.on(9, 'Effect') - 0.1, 0.8, ease.pop);
  return { tl, cue, life };
}
const scene = buildScene();

function Padlock({ x, y, o, shut }: { x: number; y: number; o: number; shut: number }) {
  if (o <= 0.01) return null;
  const lift = (1 - shut) * 14;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <path d={`M -13 ${-2 - lift} L -13 ${-16 - lift} A 13 13 0 0 1 13 ${-16 - lift} L 13 ${-2 - lift * (1 - shut) - (1 - shut) * 6}`} fill="none" stroke={SCOPE_TXT} strokeWidth={5} strokeLinecap="round" />
      <rect x={-20} y={-4} width={40} height={32} rx={7} fill={SCOPE} stroke={SCOPE_TXT} strokeWidth={2} />
      <circle cx={0} cy={10} r={4} fill="#0b2b28" />
    </g>
  );
}

/** A teal plate in the scope: its name on top, acquire | release below. */
function Slab({
  x,
  y,
  w = PW,
  h = PH,
  k = 1,
  name,
  o = 1,
  split = 0,
  check = 0,
  flash = 0,
  glow = 0,
  num,
  numO = 0,
  relO = 1,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  k?: number;
  name: string;
  o?: number;
  split?: number;
  check?: number;
  flash?: number;
  glow?: number;
  num?: string;
  numO?: number;
  relO?: number;
  children?: ReactNode;
}) {
  if (o <= 0.01) return null;
  const D = 14;
  const nameY = lerp(0, -h * 0.22, split);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      {glow > 0.01 && <rect x={-w / 2 - 12} y={-h / 2 - D - 10} width={w + D + 24} height={h + D + 20} rx={16} fill={SCOPE} opacity={0.22 * glow} />}
      <path d={`M ${-w / 2} ${-h / 2} L ${-w / 2 + D} ${-h / 2 - D} L ${w / 2 + D} ${-h / 2 - D} L ${w / 2} ${-h / 2} Z`} fill="#5fe0d2" opacity={0.85} />
      <path d={`M ${w / 2} ${-h / 2} L ${w / 2 + D} ${-h / 2 - D} L ${w / 2 + D} ${h / 2 - D} L ${w / 2} ${h / 2} Z`} fill="#167a70" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={fillOf(ID, 'teal')} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="none" stroke="#5fe0d2" strokeWidth={2} />
      <text x={0} y={nameY + 1} fill="#ffffff" fontSize={lerp(30, 26, split)} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
        {name}
      </text>
      {split > 0.01 && (
        <g opacity={split}>
          <line x1={-w / 2 + 10} x2={w / 2 - 10} y1={-2} y2={-2} stroke="#0b3b36" strokeWidth={2} opacity={0.6} />
          <line x1={0} x2={0} y1={2} y2={h / 2 - 6} stroke="#0b3b36" strokeWidth={3} />
          <rect x={4} y={2} width={w / 2 - 10} height={h / 2 - 8} rx={4} fill="#ffffff" opacity={0.28 * flash} />
          <text x={-w / 4} y={h * 0.25} fill="#e9fffb" fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central">
            acquire
          </text>
          <text x={w / 4} y={h * 0.25} fill="#e9fffb" fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central" opacity={relO}>
            release
          </text>
        </g>
      )}
      {check > 0.01 && (
        <g transform={`translate(${w / 2 - 30} ${h * 0.25}) scale(${lerp(1.6, 1, smooth(check))})`} opacity={clamp(check * 2)}>
          <circle r={14} fill={OK} stroke="#ffffff" strokeWidth={2} />
          <path d="M -6 0 L -2 5 L 7 -5" fill="none" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {num && numO > 0.01 && (
        <g transform={`translate(${-w / 2 - 44} 0) scale(${lerp(0.5, 1, smooth(numO))})`} opacity={numO}>
          <circle r={24} fill="#0e2a2a" stroke={SCOPE_TXT} strokeWidth={3} />
          <text x={0} y={1} fill={SCOPE_TXT} fontSize={28} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
            {num}
          </text>
        </g>
      )}
      {children}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const v = scene.cue.reader(s);
  const t = s.get(scene.life);

  // ── strip ──
  const step = smooth(v('step'));
  const wrap = smooth(v('wrap'));
  const drain = smooth(v('drain'));
  const slots: SlotSpec[] = [
    { letter: 'A', color: OK, txt: OK_TXT, w: W_GEN, items: [{ text: 'A', color: DIM }] },
    {
      letter: 'E',
      color: mix(ERR, NEVER, drain),
      txt: ERR_TXT,
      w: lerp(W_GEN, slotW('never', 28), drain),
      lit: v('eLit') * (0.7 + 0.3 * pulse(t, 1.8)) + 0.7 * v('w1'),
      items: [
        { text: 'E', color: ERR_TXT, o: 1 - drain, dy: drain * 26 },
        { text: 'never', color: DIM, o: drain },
      ],
    },
    { letter: 'R', color: REQ, txt: REQ_TXT, w: W_GEN, lit: v('rLit') * (0.7 + 0.3 * pulse(t, 1.8)) + 0.7 * v('w2'), items: [{ text: 'R', color: REQ_TXT }] },
  ];
  let sx = 640;
  let sy = lerp(84, 220, step);
  let sk = lerp(0.8, 1.3, step);
  sy = lerp(sy, 196, wrap);
  sk = lerp(sk, 1.25, wrap);
  sx = lerp(sx, 600, wrap);
  const eP = slotPoint('Effect', slots, 1, sx, sy, sk);
  const rP = slotPoint('Effect', slots, 2, sx, sy, sk);

  // ── stack ──
  const frame = smooth(v('frame'));
  const trunk = smooth(v('trunk'));
  // the column: big in the middle → left trunk (line 6) → small lower right (7–8) → a frame round the strip (9)
  let fx = COL.x;
  let fyTop = COL.top;
  let fyBot = COL.bot;
  let fw = COL.w;
  fx = lerp(fx, 290, trunk);
  fw = lerp(fw, 300, trunk);
  fx = lerp(fx, 1110, step);
  fw = lerp(fw, 170, step);
  fyTop = lerp(fyTop, 330, step);
  fyBot = lerp(fyBot, 480, step);
  fx = lerp(fx, 640, wrap);
  fw = lerp(fw, 1060, wrap);
  fyTop = lerp(fyTop, 108, wrap);
  fyBot = lerp(fyBot, 290, wrap);
  const closing = v('closing');
  const glow = v('glow');

  const land = [v('land0'), v('land1'), v('land2')];
  const pop = [v('pop0'), v('pop1'), 0];
  const split = v('split');
  const flash = v('flash');
  const inScope = (1 - trunk) * (1 - v('clear'));
  const plateO = (i: number) => clamp(land[i] * 3) * inScope * (i === 1 ? v('mail') : 1);
  // a plate stands in its place in the scope (u = 0) or, closed, on the shelf at the right (u = 1)
  const plateAt = (i: number) => {
    const inY = lerp(i === 0 ? 300 : COL.top - 60, PY(i), smooth(land[i]));
    const u = smooth(pop[i]);
    if (u <= 0) return { x: COL.x, y: inY, k: 1, u };
    return { x: lerp(COL.x, SHELF.x, u), y: lerp(inY, SHELF.y[i], u) - Math.sin(u * Math.PI) * 56, k: lerp(1, SHELF.k, u), u };
  };
  const p0 = plateAt(0);
  const p1 = plateAt(1);
  const p2 = plateAt(2);

  // heartbeat ring
  const hbT = clamp(t, HB_START, HB_STOP) - HB_START;
  const hbAngle = (hbT / 5) * 360;
  const ticks = Math.floor(hbT / 5);
  const sinceTick = hbT - ticks * 5;

  // line 0 chips
  const chips = [
    { name: 'connection', x: 280, o: v('chip1') },
    { name: 'transporter', x: 640, o: v('chip2') },
    { name: 'background work', x: 1000, o: v('chip3') },
  ];
  const land0 = smooth(v('land0'));
  const locksO = v('locks') * v('locksO');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SCOPE} stopOpacity="0.16" />
          <stop offset="0.5" stopColor={SCOPE} stopOpacity="0.04" />
          <stop offset="1" stopColor={SCOPE} stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <Backdrop id={ID} t={t} />

      {/* ── line 0: three resources, each with a promise to close ── */}
      {chips.map((c, i) => {
        const isT = i === 1;
        const o = c.o * (isT ? 1 - clamp(land0 * 3) : 1 - smooth(v('frame')));
        if (o <= 0.01) return null;
        return (
          <g key={c.name}>
            <Capsule id={ID} x={c.x} y={300} w={i === 2 ? 290 : 240} h={76} tone="slate" name={c.name} nameFs={28} k={lerp(0.6, 1, smooth(c.o))} o={o} />
            <Padlock x={c.x} y={214} o={locksO * o} shut={v('shut')} />
          </g>
        );
      })}
      <Label x={640} y={160} text="close: always" fs={30} color={SCOPE_TXT} o={v('always') * v('locksO')} />
      {v('runO') > 0.01 && (
        <g opacity={v('runO')}>
          <line x1={220} x2={1060} y1={420} y2={420} stroke={DIM} strokeWidth={3} strokeDasharray="10 8" opacity={0.6} />
          <line x1={220} x2={lerp(220, 640, v('run'))} y1={420} y2={420} stroke={AMBER_TXT} strokeWidth={6} strokeLinecap="round" />
          <circle cx={lerp(220, 640, v('run'))} cy={420} r={11} fill={AMBER_TXT} />
          <Label x={220} y={456} text="program" fs={24} color={AMBER_TXT} anchor="start" />
          {v('die') > 0.01 && (
            <g transform={`translate(640 420) scale(${lerp(1.6, 1, smooth(v('die')))})`} opacity={v('die')}>
              <path d="M -22 -22 L 22 22 M 22 -22 L -22 22" stroke={DEFECT} strokeWidth={9} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* ── the scope column ── */}
      {frame > 0.01 && (
        <g opacity={frame}>
          {(() => {
            const top = lerp(fyBot, fyTop, frame);
            const h = fyBot - top;
            return (
              <g>
                {glow > 0.01 && <rect x={fx - fw / 2 - 16} y={top - 16} width={fw + 32} height={h + 32} rx={34} fill={SCOPE} opacity={0.14 * glow} />}
                <rect x={fx - fw / 2} y={top} width={fw} height={h} rx={lerp(26, 30, wrap)} fill={`url(#${ID}-glass)`} stroke={SCOPE} strokeWidth={3.5} />
                {closing > 0.01 && <rect x={fx - fw / 2} y={top} width={fw} height={h} rx={26} fill="none" stroke={SCOPE_TXT} strokeWidth={8} opacity={closing} />}
                <rect x={fx - fw / 2 + 14} y={top + 8} width={14} height={Math.max(0, h - 16)} rx={7} fill="#ffffff" opacity={0.06} />
                <Label x={fx - fw / 2 - 18} y={top + 24} text="scope" fs={32} color={SCOPE_TXT} anchor="end" o={(1 - step) * (1 - trunk) * (1 - v('door'))} />
                <Label x={fx - fw / 2 + 30} y={top - 24} text="scope" fs={32} color={SCOPE_TXT} anchor="start" o={wrap} />
                <Label x={fx} y={fyBot + 28} text="scope" fs={28} color={SCOPE_TXT} o={step * (1 - clamp(wrap * 3))} />
              </g>
            );
          })()}
        </g>
      )}

      {/* a layer block feeding the scope (line 2) */}
      {v('feed') > 0.01 && (
        <g opacity={v('feed')}>
          <LayerBlock id={ID} x={170} y={250} w={190} h={90} k={0.9} title="Layer" titleFs={26} studs={[{ label: '', n: 3 }]} />
          <path d={`M 270 260 Q 330 300 ${COL.x - PW / 2 - 6} ${PY(1)}`} fill="none" stroke={AMBER_TXT} strokeWidth={4} strokeDasharray="10 7" strokeDashoffset={-t * 30} />
        </g>
      )}

      {/* ── plates ── */}
      {/* where a closed plate stood */}
      {[0, 1].map((i) => {
        const o = smooth(pop[i]) * inScope * (i === 1 ? v('mail') : 1);
        if (o <= 0.01) return null;
        return <rect key={i} x={COL.x - PW / 2} y={PY(i) - PH / 2} width={PW} height={PH} rx={8} fill={SCOPE} fillOpacity={0.05 + 0.2 * glow} stroke={SCOPE_TXT} strokeWidth={2.5 + glow} strokeDasharray="11 9" opacity={o * (0.6 + 0.4 * glow)} />;
      })}
      {/* line 4: the mailer's build stops halfway */}
      {v('mTry') > 0.01 && (
        <g opacity={v('mTry')} transform={`translate(${COL.x + Math.sin(t * 60) * 5 * v('mFail') * (1 - clamp((t - voice.on(4, 'fails')) * 2))} ${PY(1)})`}>
          {(() => {
            const b = v('mBuild') * PW * 0.56;
            const f = v('mFail');
            const left = -PW / 2;
            const edge = left + b;
            return (
              <g>
                <rect x={left} y={-PH / 2} width={PW} height={PH} rx={8} fill="none" stroke={mix(SCOPE_TXT, ERR_TXT, f)} strokeWidth={2.5} strokeDasharray="11 9" />
                <path d={`M ${left} ${-PH / 2} L ${edge} ${-PH / 2} l ${-12 * f} 20 l ${20 * f} 20 l ${-20 * f} 20 l ${12 * f} 20 L ${left} ${PH / 2} Z`} fill={mix('#1f8f84', '#a8392a', f)} fillOpacity={0.9} stroke={mix(SCOPE_TXT, ERR_TXT, f)} strokeWidth={2.5} strokeLinejoin="round" />
                <Label x={left + 118} y={1} text="Mailer" fs={30} mono color="#ffffff" weight={800} o={clamp(v('mBuild') * 2 - 0.6)} />
                <Label x={left + PW * 0.56 + 104} y={1} text="build fails" fs={30} color={ERR_TXT} weight={700} o={f} />
              </g>
            );
          })()}
        </g>
      )}
      <Slab x={p0.x} y={p0.y} k={p0.k} name="SMTP transporter" o={land0 > 0 ? plateO(0) : 0} split={split * (1 - p0.u)} check={v('check0')} flash={flash} glow={glow * (1 - p0.u)} num="1" numO={v('n1')} />
      <Slab x={p1.x} y={p1.y} k={p1.k} name="Mailer" o={plateO(1)} split={0} check={v('check1')} glow={glow * (1 - p1.u)} num="2" numO={v('n2')} />
      <Slab x={p2.x} y={p2.y} name="heartbeat" o={plateO(2)} split={0}>
        {/* the ring of a fiber that logs every 5 seconds */}
        <g transform={`translate(${PW / 2 - 46} 0)`}>
          <circle r={24} fill="none" stroke="#e9fffb" strokeWidth={3} opacity={0.5} />
          <path d={`M 0 -24 A 24 24 0 0 1 ${(24 * Math.sin((hbAngle * Math.PI) / 180)).toFixed(2)} ${(-24 * Math.cos((hbAngle * Math.PI) / 180)).toFixed(2)}`} fill="none" stroke="#ffffff" strokeWidth={5} opacity={hbT > 0 && hbAngle % 360 > 1 ? 1 : 0} />
          <circle cx={24 * Math.sin((hbAngle * Math.PI) / 180)} cy={-24 * Math.cos((hbAngle * Math.PI) / 180)} r={6} fill={v('zz') > 0.5 ? DIM : '#ffffff'} />
        </g>
        {/* "log" each time a turn completes */}
        {ticks > 0 && sinceTick < 1.2 && t < HB_STOP + 0.1 && (
          <g transform={`translate(${PW / 2 - 46} ${-58 - sinceTick * 20})`} opacity={1 - sinceTick / 1.2}>
            <Label x={0} y={0} text="log" fs={24} mono color="#ffffff" weight={700} />
          </g>
        )}
        {v('zz') > 0.01 && <Label x={PW / 2 - 14} y={-58} text="z z" fs={26} color={DIM} anchor="start" o={v('zz')} />}
      </Slab>
      {/* the fork arrow */}
      {v('land2') > 0.01 && v('land2') < 0.999 && <path d={`M 120 160 Q 300 120 ${COL.x - PW / 2} ${p2.y}`} fill="none" stroke={AMBER_TXT} strokeWidth={4} opacity={1 - v('land2')} />}

      {/* side labels for the plates */}
      <Label x={LEFT} y={PY(0)} text="build the transporter" fs={26} color={INK} anchor="end" o={v('lblBuild')} />
      <Label x={RIGHT} y={PY(0)} text="transporter.close()" fs={26} mono color={INK} anchor="start" weight={700} o={v('lblClose')} />
      <Label x={LEFT - 30} y={PY(0)} text="1st: transporter" fs={26} color={SCOPE_TXT} anchor="end" o={v('n1')} />
      <Label x={LEFT - 30} y={PY(1)} text="2nd: mailer" fs={26} color={SCOPE_TXT} anchor="end" o={v('n2')} />
      {v('upArrow') > 0.01 && (
        <g opacity={clamp(v('upArrow') * 2)}>
          <path d={`M ${LEFT + 4} ${PY(0) + 30} L ${LEFT + 4} ${lerp(PY(0) + 30, PY(1) - 40, v('upArrow'))}`} stroke={SCOPE_TXT} strokeWidth={4} />
          {v('upArrow') > 0.9 && <path d={`M ${LEFT - 6} ${PY(1) - 28} L ${LEFT + 4} ${PY(1) - 42} L ${LEFT + 14} ${PY(1) - 28}`} fill="none" stroke={SCOPE_TXT} strokeWidth={4} />}
        </g>
      )}
      <Label x={SHELF.x} y={SHELF.y[1] - 60} text="1st closed" fs={30} color={SCOPE_TXT} o={v('c1')} />
      <Label x={SHELF.x} y={SHELF.y[0] - 60} text="2nd closed" fs={30} color={SCOPE_TXT} o={v('c0')} />
      <Label x={SHELF.x} y={SHELF.y[0] - 60} text="still closed" fs={30} color={SCOPE_TXT} o={v('still')} />
      <Label x={COL.x} y={COL.top + 40} text="last built, first closed" fs={30} color={INK} o={v('rule')} />
      {v('list') > 0.01 && v('listO') > 0.01 && (
        <g opacity={v('list') * v('listO')}>
          <rect x={34} y={232} width={326} height={118} rx={16} fill="#1a2030" stroke={DIM} strokeWidth={2.5} />
          <Label x={58} y={270} text="mailer.close()" fs={28} mono color={INK} anchor="start" />
          <Label x={58} y={314} text="transporter.close()" fs={28} mono color={INK} anchor="start" />
          <path d="M 50 270 L 270 270 M 50 314 L 344 314" stroke={DEFECT} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${v('strike')} 1`} />
        </g>
      )}

      {/* ── line 4: the same door ── */}
      {v('door') > 0.01 && (
        <g opacity={v('door')}>
          <path d={`M ${DOOR.x - 40} ${DOOR.y + 50} L ${DOOR.x - 40} ${DOOR.y - 20} A 40 40 0 0 1 ${DOOR.x + 40} ${DOOR.y - 20} L ${DOOR.x + 40} ${DOOR.y + 50} Z`} fill="#0e2a2a" stroke={SCOPE_TXT} strokeWidth={4} />
          <circle cx={DOOR.x + 22} cy={DOOR.y + 16} r={4} fill={SCOPE_TXT} />
        </g>
      )}
      {[
        { k: 'a1', label: 'success', y: 206, color: OK_TXT },
        { k: 'a2', label: 'failure', y: 266, color: ERR_TXT },
        { k: 'a3', label: 'interruption', y: 326, color: DIM },
      ].map((a) => {
        const u = v(a.k);
        if (u <= 0.01) return null;
        const hit = a.k === 'a2' ? v('mFail') : 0;
        const quiet = a.k === 'a2' ? 1 : 1 - 0.65 * v('mFail');
        const x0 = 250;
        const d = `M ${x0} ${a.y} C ${x0 + 150} ${a.y}, ${DOOR.x - 160} ${DOOR.y + 10}, ${DOOR.x - 46} ${DOOR.y + 10}`;
        return (
          <g key={a.k} opacity={clamp(u * 3) * quiet}>
            <Label x={x0 - 12} y={a.y} text={a.label} fs={28 + 3 * hit} color={a.color} anchor="end" weight={600 + 200 * hit} />
            <path d={d} fill="none" stroke={a.color} strokeWidth={4 + 4 * hit} pathLength={1} strokeDasharray={`${u} 1`} />
          </g>
        );
      })}
      <Label x={SHELF.x} y={SHELF.y[0] + 108} text="finalizer = a close step" fs={26} color={DIM} o={v('finNote')} />
      {v('exit') > 0.01 && v('exitO') > 0.01 && (
        <g opacity={v('exitO') * clamp(v('exit') * 4)}>
          {(() => {
            const u = smooth(v('exit'));
            const x = lerp(DOOR.x, SHELF.x, u);
            const y = lerp(DOOR.y + 10, SHELF.y[0] + 60, u) - Math.sin(u * Math.PI) * 70;
            return (
              <g transform={`translate(${x} ${y})`}>
                <rect x={-100} y={-23} width={200} height={46} rx={12} fill="#ffffff" stroke={ERR_TXT} strokeWidth={3} />
                <Label x={0} y={1} text="Exit: failure" fs={28} mono color="#7c2015" weight={800} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 5 labels ── */}
      <Label x={LEFT} y={PY(2) - 6} text="fiber =" fs={26} color={AMBER_TXT} anchor="end" o={v('fiberLbl')} />
      <Label x={LEFT} y={PY(2) + 26} text="one running program" fs={26} color={AMBER_TXT} anchor="end" o={v('fiberLbl')} />
      <Label x={RIGHT} y={PY(2) - 6} text="heartbeat:" fs={26} color={INK} anchor="start" o={v('every')} />
      <Label x={RIGHT} y={PY(2) + 26} text="every 5 seconds" fs={26} color={INK} anchor="start" o={v('every')} />
      <Label x={COL.x - 30} y={COL.top + 30} text="interrupted mid-sleep" fs={28} color={DIM} o={v('zz')} />

      {/* ── line 6: child scopes per tenant ── */}
      {trunk > 0.01 && step < 0.99 && (
        <g opacity={1 - step}>
          {[
            { k: 'kid1', name: 'acme', x: 720 },
            { k: 'kid2', name: 'globex', x: 1020 },
          ].map((kd, i) => {
            const u = smooth(v(kd.k));
            if (u <= 0.01) return null;
            const rel = i === 1 ? smooth(v('release')) : 0;
            const top = 252;
            const bot = 476;
            const kx = lerp(fx + fw / 2, kd.x, u);
            const timer = i === 1 ? v('timer') : 0;
            return (
              <g key={kd.k} opacity={u}>
                {i === 0 ? (
                  <path d={`M ${fx + fw / 2} 400 C ${fx + fw / 2 + 60} 400, ${kx - 190} ${bot - 44}, ${kx - 130} ${bot - 44}`} fill="none" stroke={SCOPE} strokeWidth={4} opacity={0.7} />
                ) : (
                  <path d={`M ${fx + fw / 2} 450 C ${fx + fw / 2 + 50} 450, ${fx + fw / 2 + 50} ${bot + 22}, ${fx + fw / 2 + 110} ${bot + 22} L ${Math.max(fx + fw / 2 + 110, kx - 40)} ${bot + 22} Q ${kx} ${bot + 22} ${kx} ${bot}`} fill="none" stroke={SCOPE} strokeWidth={4} opacity={0.7} />
                )}
                {v('kidGlow') > 0.01 && <rect x={kx - 146} y={top - 16} width={292} height={bot - top + 32} rx={26} fill={SCOPE} opacity={0.18 * v('kidGlow')} />}
                <rect x={kx - 130} y={top} width={260} height={bot - top} rx={22} fill={`url(#${ID}-glass)`} stroke={SCOPE} strokeWidth={3} />
                <Label x={kx} y={top - 28} text={kd.name} fs={30} mono color={INK} weight={800} />
                <Slab x={kx} y={bot - 44} w={220} h={60} name="DatabasePool" o={1 - rel} />
                {timer > 0.01 && rel < 0.99 && (
                  <g transform={`translate(${kx} ${top + 54})`} opacity={1 - rel}>
                    <circle r={34} fill="none" stroke={DIM} strokeWidth={5} opacity={0.4} />
                    <path d={`M 0 -34 A 34 34 0 ${timer > 0.5 ? 1 : 0} 1 ${(34 * Math.sin(timer * Math.PI * 2 - 0.0001)).toFixed(2)} ${(-34 * Math.cos(timer * Math.PI * 2 - 0.0001)).toFixed(2)}`} fill="none" stroke={AMBER_TXT} strokeWidth={6} strokeLinecap="round" />
                    <Label x={0} y={1} text="1 min" fs={20} color={INK} />
                  </g>
                )}
                {i === 1 && <Label x={kx} y={top + 110} text="idle 1 minute →" fs={24} color={AMBER_TXT} o={clamp(timer * 3) * (1 - rel)} />}
                {i === 1 && <Label x={kx} y={bot - 44} text="released" fs={28} color={SCOPE_TXT} o={rel} />}
              </g>
            );
          })}
          <Label x={870} y={160} text="one pool per tenant" fs={30} color={INK} o={smooth(v('kid1')) * (1 - v('policy'))} />
          <Label x={870} y={160} text="cleanup = policy" fs={32} color={SCOPE_TXT} o={v('policy')} />
          <Label x={1180} y={540} text="made-up names" anchor="end" fs={22} color={DIM} o={smooth(v('kid2'))} />
          <Label x={fx} y={330} text="layer map" fs={26} color={SCOPE_TXT} o={trunk * (1 - step)} />
        </g>
      )}

      {/* ── line 7: the error slot ── */}
      {step > 0.01 && v('eSide') > 0.01 && (
        <g opacity={v('eSide')}>
          {/* the defect lane: never in E */}
          {v('lane') > 0.01 && (
            <g opacity={clamp(v('lane') * 2)}>
              <line x1={430} x2={lerp(430, 1000, smooth(v('lane')))} y1={502} y2={502} stroke={DEFECT} strokeWidth={3} strokeDasharray="14 12" strokeDashoffset={-t * 30} />
              <Bolt x={430 + ((t * 110) % 570)} y={502} k={0.6} rot={Math.sin(t * 9) * 8} />
              <Label x={160} y={502} text="defects: not in E" fs={26} color={DEFECT} anchor="start" />
            </g>
          )}
          <Label x={eP.x} y={sy - 80} text="E: expected failures" fs={30} color={ERR_TXT} o={v('eLit')} />
          {/* catch: an error is lifted to success */}
          {(() => {
            const c = smooth(v('catch'));
            const u = smooth(v('unwrap'));
            const y0 = sy + 160;
            return (
              <g>
                <Capsule id={ID} x={eP.x - 170} y={y0 - c * 20} w={200} h={64} tone="coral" name="error" nameFs={26} o={clamp(v('eLit') * 2) * (1 - c)} />
                <Capsule id={ID} x={eP.x - 170} y={y0 - c * 20} w={200} h={64} tone="green" name="caught" nameFs={26} o={c} />
                {/* unwrap: a shell splits */}
                <g opacity={clamp(v('catch') * 3)}>
                  <g transform={`translate(${eP.x + 110 - u * 50} ${y0 + u * 10}) rotate(${-u * 12})`}>
                    <path d="M 0 -42 L -76 -42 A 42 42 0 0 0 -76 42 L 0 42" fill="none" stroke="#f58a76" strokeWidth={3} />
                  </g>
                  <g transform={`translate(${eP.x + 110 + u * 50} ${y0 + u * 10}) rotate(${u * 12})`}>
                    <path d="M 0 -42 L 76 -42 A 42 42 0 0 1 76 42 L 0 42" fill="none" stroke="#f58a76" strokeWidth={3} />
                  </g>
                  <Capsule id={ID} x={eP.x + 110} y={y0} w={120} h={46} tone="coral" shadow={false} />
                </g>
                <Label x={eP.x - 170} y={y0 + 74} text="catch" fs={28} color={OK_TXT} o={v('catch')} />
                <Label x={eP.x + 110} y={y0 + 74} text="unwrap" fs={28} color={ERR_TXT} o={v('unwrap')} />
              </g>
            );
          })()}
          <Label x={eP.x} y={sy + 80} text="drain to never" fs={28} color={INK} o={v('drain')} />
        </g>
      )}

      {/* ── line 8: the requirements slot ── */}
      {v('rLit') > 0.01 && v('rSide') > 0.01 && (
        <g opacity={v('rSide')}>
          <Label x={rP.x} y={sy - 80} text="R: keys" fs={30} color={REQ_TXT} o={v('rLit')} />
          {(() => {
            const kf = smooth(v('keyFly'));
            const bx = rP.x - 290;
            const by = 410;
            return (
              <g>
                {/* a context board */}
                <g opacity={v('ctx')} transform={`translate(${bx} ${by}) scale(${lerp(0.6, 1, smooth(v('ctx')))})`}>
                  <rect x={-120} y={-70} width={240} height={140} rx={18} fill={`url(#${ID}-board)`} stroke={REQ} strokeWidth={3} />
                  <Label x={0} y={-40} text="Context" fs={26} mono color={REQ_TXT} weight={800} />
                  <rect x={-100} y={-14} width={95} height={36} rx={8} fill={`url(#${ID}-key)`} stroke={REQ_TXT} strokeWidth={1.5} />
                  <rect x={6} y={-14} width={95} height={36} rx={8} fill={fillOf(ID, 'blue')} />
                  <rect x={-100} y={30} width={95} height={30} rx={8} fill={`url(#${ID}-key)`} stroke={REQ_TXT} strokeWidth={1.5} />
                  <rect x={6} y={30} width={95} height={30} rx={8} fill={fillOf(ID, 'blue')} />
                </g>
                <LayerBlock
                  id={ID}
                  x={rP.x + 6}
                  y={by + 10}
                  w={230}
                  h={110}
                  k={lerp(0.6, 1, smooth(v('lay')))}
                  o={v('lay')}
                  title="Layer"
                  titleFs={26}
                  studs={[
                    { label: '', n: 2 },
                    { label: '', n: 2, o: v('studs'), color: OK_TXT },
                  ]}
                />
                {/* a key flying up into R */}
                {kf > 0.01 && kf < 0.999 && (
                  <g transform={`translate(${lerp(bx, rP.x, kf)} ${lerp(by - 40, sy, kf)}) scale(${lerp(1, 0.5, kf)})`} opacity={1 - clamp((kf - 0.8) * 5)}>
                    <rect x={-70} y={-22} width={140} height={44} rx={10} fill={`url(#${ID}-key)`} stroke={REQ_TXT} strokeWidth={2} />
                    <Label x={0} y={1} text="key" fs={26} mono color={INK} weight={800} />
                  </g>
                )}
                <Label x={rP.x - 130} y={by + 104} text="Context + Layer fill them" fs={26} color={REQ_TXT} o={v('lay')} />
                <Label x={rP.x - 130} y={by - 110} text="provide hides · provideMerge exposes" fs={26} color={INK} o={v('studs')} />
              </g>
            );
          })()}
        </g>
      )}

      {/* the recap stack's three small plates (lines 7–9) */}
      {step > 0.01 && (
        <g>
          {[0, 1, 2].map((i) => {
            const r = v('rev');
            const popU = smooth(clamp(r * 3 - (2 - i)));
            const px = lerp(fx, fx + fw / 2 - 110, wrap);
            const pyS = fyBot - 28 - i * 38;
            const pyW = 248 - i * 44;
            const py = lerp(pyS, pyW, wrap) - popU * 50;
            const w = lerp(fw - 40, 150, wrap);
            return (
              <g key={i} opacity={step * (1 - popU)}>
                <rect x={px - w / 2} y={py - 15} width={w} height={30} rx={5} fill={fillOf(ID, 'teal')} stroke="#5fe0d2" strokeWidth={1.5} />
              </g>
            );
          })}
        </g>
      )}

      {/* ── line 9: the closing words ── */}
      {wrap > 0.01 && (
        <g>
          {/* each word hangs from the part it names: E, R, and the scope round the run */}
          {[
            { k: 'w1', x: eP.x, to: eP.x - 46, y0: sy + 29 * sk + 4, text: 'Errors', color: ERR_TXT },
            { k: 'w2', x: rP.x, to: rP.x + 42, y0: sy + 29 * sk + 4, text: 'Dependencies', color: REQ_TXT },
            { k: 'w3', x: 1060, to: 1060, y0: fyBot, text: 'Resources', color: SCOPE_TXT },
          ].map((w) => (
            <g key={w.k} opacity={v(w.k)}>
              <path d={`M ${w.x} ${w.y0} L ${w.x} 302 L ${w.to} 318`} fill="none" stroke={w.color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={w.x} cy={w.y0} r={7} fill={w.color} />
              <Label x={w.to} y={340} text={w.text} fs={32} color={w.color} weight={700} />
            </g>
          ))}
          <Label x={640} y={394} text="values, with types" fs={34} color={INK} italic o={v('values')} />
          <text x={640} y={472} fill={AMBER_TXT} fontSize={lerp(60, 104, smooth(v('effect')))} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central" opacity={v('effect')}>
            Effect
          </text>
        </g>
      )}

      {/* ── strip ── */}
      <TypeStrip id={ID} x={sx} y={sy} k={sk} slots={slots} o={v('strip')} letters={0} glow={0.6 * v('effect')} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
