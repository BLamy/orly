// Effect Internals, chapter 1: the program is one nest of instruction cards, built inside-out while nothing runs,
// until a fiber loads it into its 'current' slot.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Column,
  Cross,
  Cues,
  DIM,
  Dust,
  FAINT,
  FiberChip,
  INK,
  LEVELS,
  Wheel,
  MONO,
  MachinePanel,
  Nest,
  Slot,
  Switch,
  T,
  bright,
  clamp,
  lerp,
  levelRect,
  mix,
  qbez,
  smooth,
  wave,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'effect-internals-1';

const rand = mulberry32(101);
const DUST: [number, number, number, number][] = Array.from({ length: 46 }, () => [
  40 + rand() * 1200,
  rand() * 760,
  1 + rand() * 2.2,
  0.4 + rand() * 1.2,
]);

const CODE = ['succeed(2)', '  .flatMap(n => sync(() => n * 21))', '  .flatMap(n => sync(() => "answer: " + n))', '  .catchCause(recover)'];
const CODE_X = 197;
const CODE_Y = 256;
const CODE_DY = 54;

// the fiber panel (from line 6)
const P = { x: 540, y: 150, w: 690, h: 420 };
const SLOT = { x: 574, y: 296, w: 410, h: 252 };
const COL = { x: 1016, y: 296, w: 180, h: 252 };
const SW = { x: 880, y: 150 };
/** how far the fiber slides left once it holds the program */
const SHIFT = 240;

// where the nest sits, line by line: leaf centre and scale
const NEST_AT = {
  card: { x: 640, y: 370, s: 1.4 },
  anatomy: { x: 580, y: 320, s: 1.35 },
  one: { x: 640, y: 380, s: 1 },
  full: { x: 640, y: 394, s: 1 },
  left: { x: 430, y: 384, s: 0.86 },
  side: { x: 300, y: 392, s: 0.72 },
  slot: { x: SLOT.x + 266, y: SLOT.y + SLOT.h / 2 + 54 * 0.54, s: 0.54 },
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);

  // ── line 0: the code, frozen; the counter at 0
  c.in('code', 0.1, 0.6);
  c.in('counter', 0.6, 0.6);
  c.in('building', on(0, 'building') - 0.05, 0.6);
  c.in('example', on(0, 'building') + 0.3, 0.6);
  c.in('frost', on(0, 'look hard'), 1.3, ease.draw);

  // ── line 1: succeed(2) is a card, not a 2
  const l1 = voice.at(1);
  c.out('code', l1, 0.6);
  c.out('frost', l1, 0.6);
  c.out('building', l1, 0.5);
  c.out('example', l1, 0.5);
  c.in('succeedMove', l1, 1.0, ease.move);
  c.in('two', on(1, 'number') + 0.15, 0.45);
  c.in('cross', on(1, "don't"), 0.6, ease.draw);
  c.in('card', on(1, 'You get') + 0.1, 0.8, ease.pop);
  c.out('cross', on(1, 'object'), 0.4);
  c.in('twoIn', on(1, 'You get') + 0.1, 0.9, ease.move);
  c.in('opLit', on(1, 'op tag'), 0.5);
  c.in('argLit', on(1, 'value'), 0.5);

  // ── line 2: anatomy
  const l2 = voice.at(2);
  c.out('succeedMove', l2, 0.1);
  c.out('succeedLbl', l2, 0.5);
  c.set('succeedLbl', 1, 0);
  c.in('lblOp', on(2, 'op name') - 0.05, 0.5);
  c.in('lblArgs', on(2, 'arguments') - 0.1, 0.5);
  c.in('lblEval', on(2, 'method'), 0.5);
  c.in('evalLit', on(2, 'evaluate'), 0.5);
  c.in('gloss', on(2, 'knows'), 0.6);
  c.in('socket', on(2, 'machine'), 0.6);
  // ── line 3: flatMap wraps it
  const l3 = voice.at(3);
  for (const k of ['lblOp', 'lblArgs', 'lblEval', 'gloss', 'socket']) c.out(k, l3 + 0.3, 0.5);
  c.out('opLit', l3, 0.6);
  c.out('argLit', l3, 0.6);
  c.out('evalLit', l3, 0.6);
  c.in('chip', on(3, 'Flat map'), 0.6);
  c.in('yourFn', on(3, 'your function'), 0.5);
  c.in('notCalled', on(3, 'not'), 0.5);
  c.in('g1', on(3, 'allocates'), 1.0, ease.move);
  c.in('dock', on(3, 'allocates'), 1.0, ease.move);
  c.in('tag1', on(3, 'on success'), 0.5);
  c.in('inner', on(3, 'inner effect') - 0.1, 0.5);
  c.in('still', on(3, 'Still'), 1.0, ease.linear);
  // ── line 4: keep chaining
  const l4 = voice.at(4);
  for (const k of ['yourFn', 'notCalled', 'inner']) c.out(k, voice.end(3) + 0.15, 0.5);
  c.in('g2', on(4, 'chaining'), 0.9, ease.move);
  c.in('g3', on(4, 'build') - 0.3, 0.9, ease.move);
  c.in('link', on(4, 'linked'), 0.7);
  c.out('detail', on(4, 'Your entire'), 0.6);
  c.in('catchGloss', on(4, 'instructions'), 0.6);
  c.in('outline', on(4, 'entire'), 1.0, ease.draw);
  c.in('programLbl', on(4, 'program'), 0.6);
  c.in('breathe', on(4, 'plan'), 1.5);
  // ── line 5: the counter says zero
  const l5 = voice.at(5);
  c.out('catchGloss', l5, 0.5);
  c.out('outline', l5, 0.6);
  c.out('programLbl', l5, 0.5);
  c.out('breathe', l5, 0.6);
  c.set('detail', 1, 0);
  c.to('cnt', 1, l5, 1.2, ease.move);
  c.in('zeroPulse', on(5, 'zero'), 0.35);
  c.out('zeroPulse', on(5, 'zero') + 0.5, 0.8);
  c.in('describing', on(5, 'Describing'), 0.6);
  c.in('doing', on(5, 'doing'), 0.6);
  // ── line 6: run fork allocates a fiber
  const l6 = voice.at(6);
  c.out('describing', l6, 0.5);
  c.out('doing', l6, 0.5);
  c.to('cnt', 2, l6, 1.2, ease.move);
  c.in('pill', l6 + 0.1, 0.5);
  c.in('pillLit', on(6, 'machine') - 0.3, 0.5);
  c.in('panel', on(6, 'fork'), 1.0, ease.move);
  c.in('title', on(6, 'tiny'), 0.5);
  c.in('fid', on(6, 'id'), 0.5);
  c.in('ctx', on(6, 'context'), 0.5);
  c.in('sw', on(6, 'interruptible'), 0.5);
  c.in('col', on(6, 'empty'), 0.6);
  // ── line 7: the unit of execution
  const l7 = voice.at(7);
  c.out('pill', l7, 0.5);
  c.out('pillLit', l7, 0.5);
  c.in('unit', on(7, 'unit'), 0.6);
  c.in('arrows', on(7, 'run'), 0.6);
  c.to('chew', 1, on(7, 'chewing'), 0.4);
  c.in('fork', on(7, 'fork'), 0.9, ease.move);
  c.out('forkO', voice.end(7) + 1.9, 0.5);
  c.set('forkO', 1, 0);
  // ── line 8: load the outermost instruction
  const l8 = voice.at(8);
  c.out('arrows', l8, 0.4);
  c.out('chew', l8, 0.4);
  c.in('slot', on(8, 'fiber') - 0.1, 0.5);
  c.in('fly', on(8, 'outermost') - 0.1, 1.6, ease.move);
  c.in('solid', on(8, 'current') - 0.1, 0.6);
  c.in('center', voice.after(8, 'slot') + 0.05, 1.2, ease.move);
  c.in('wheel', on(8, 'wheel'), 1.2, ease.draw);
  c.in('next', on(8, 'run loop') - 0.1, 0.6);

  return { tl, c };
}
const scene = buildScene();

/** The nest's anchor and scale for the current moment. */
function nestPose(v: (k: string) => number): { x: number; y: number; s: number } {
  const t = v('life');
  const A = NEST_AT;
  let p = A.card;
  const L = (a: { x: number; y: number; s: number }, b: { x: number; y: number; s: number }, u: number) => ({
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    s: lerp(a.s, b.s, u),
  });
  const at = (l: number) => voice.at(l);
  p = L(A.card, A.anatomy, smooth((t - at(2)) / 0.9));
  if (t >= at(3)) p = L(A.anatomy, A.one, smooth((t - at(3)) / 0.9));
  if (t >= at(4)) p = L(A.one, A.full, smooth((t - at(4) - 0.2) / 1.6));
  if (t >= at(5)) p = L(A.full, A.left, smooth((t - at(5)) / 1.2));
  if (t >= at(6)) p = L(A.left, A.side, smooth((t - at(6)) / 1.2));
  const fly = v('fly');
  if (fly > 0) {
    const [x, y] = qbez([A.side.x, A.side.y], [560, 120], [A.slot.x, A.slot.y], fly);
    p = { x, y, s: lerp(A.side.s, A.slot.s, fly) };
  }
  p = { ...p, x: p.x - SHIFT * v('center') };
  return p;
}

/** The counter: big at top right, very big at right, compact in the corner. */
function Counter({ v }: { v: (k: string) => number }) {
  const o = v('counter');
  if (o <= 0) return null;
  const k = v('cnt');
  const A = { x: 1118, ly: 84, dy: 214, ds: 100, ls: 24, two: 1 };
  const B = { x: 1010, ly: 468, dy: 380, ds: 130, ls: 30, two: 0 };
  const C = { x: 1100, ly: 62, dy: 136, ds: 72, ls: 22, two: 0 };
  const a = k <= 1 ? A : B;
  const b = k <= 1 ? B : C;
  const u = smooth(k <= 1 ? k : k - 1);
  const x = lerp(a.x, b.x, u);
  const ly = lerp(a.ly, b.ly, u);
  const dy = lerp(a.dy, b.dy, u);
  const ds = lerp(a.ds, b.ds, u) * (1 + 0.12 * v('zeroPulse'));
  const ls = lerp(a.ls, b.ls, u);
  const two = lerp(a.two, b.two, u);
  const still = v('still');
  const t = v('life');
  const ringR = ds * 0.62;
  const glow = 0.15 + 0.35 * v('zeroPulse') + 0.4 * Math.sin(Math.PI * still);
  return (
    <g opacity={o}>
      <circle cx={x} cy={dy - ds * 0.36} r={ringR * 1.6} fill={`url(#${ID}-glow-teal)`} opacity={glow} />
      <circle
        cx={x}
        cy={dy - ds * 0.36}
        r={ringR}
        fill="none"
        stroke="#4fe6e0"
        strokeOpacity={0.45}
        strokeWidth={2.5}
        strokeDasharray="6 10"
        strokeDashoffset={-t * 6}
      />
      <T x={x} y={dy} size={ds} weight={800} color={INK}>
        0
      </T>
      {two > 0.5 ? (
        <>
          <T x={x} y={ly} size={ls} color={DIM} weight={600}>
            instructions
          </T>
          <T x={x} y={ly + ls * 1.2} size={ls} color={DIM} weight={600}>
            executed
          </T>
        </>
      ) : (
        <T x={x} y={ly} size={ls} color={DIM} weight={600}>
          instructions executed
        </T>
      )}
    </g>
  );
}

function Frost({ p }: { p: number }) {
  if (p <= 0) return null;
  const x = CODE_X - 30;
  const y = CODE_Y - 52;
  const w = 866;
  const h = 4 * CODE_DY + 34;
  const per = 2 * (w + h);
  const stars: [number, number][] = [
    [x, y + 40],
    [x + 180, y],
    [x + 520, y],
    [x + w, y + 70],
    [x + w, y + h - 40],
    [x + 400, y + h],
    [x + 90, y + h],
  ];
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={22} fill="#bfe6ff" opacity={0.06 * p} />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={22}
        fill="none"
        stroke="#bfe6ff"
        strokeWidth={2.5}
        strokeDasharray={per}
        strokeDashoffset={per * (1 - p)}
        opacity={0.85}
      />
      {stars.map(([sx, sy], i) => {
        const q = clamp(p * 1.6 - i * 0.08);
        if (q <= 0) return null;
        const r = 9 * q;
        return (
          <g key={i} stroke="#e6f6ff" strokeWidth={2} strokeLinecap="round" opacity={q}>
            {[0, 60, 120].map((a) => {
              const rad = (a * Math.PI) / 180;
              return <line key={a} x1={sx - r * Math.cos(rad)} y1={sy - r * Math.sin(rad)} x2={sx + r * Math.cos(rad)} y2={sy + r * Math.sin(rad)} />;
            })}
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const pose = nestPose(v);
  const g1 = v('g1');
  const g2 = v('g2');
  const g3 = v('g3');
  const card = v('card');
  const detail = v('detail');
  const ice = v('frost');

  // the leaf card is a little bigger while it is alone
  const leafShow = card;
  const leafS = lerp(0.3, 1, card);

  // panel slides in from the right
  const pan = v('panel');
  const px = (1 - pan) * 760 - SHIFT * v('center');

  // breathing outline around the whole program
  const br = v('breathe');
  const outer = levelRect(3);
  const breath = wave(t, 3.2);

  // label positions for the anatomy rows (card at its 'anatomy' pose)
  const an = NEST_AT.anatomy;
  const rowY = (ry: number) => an.y + ry * an.s;

  // chip: floats above, then docks into the wrapper header
  const r1 = levelRect(1);
  const chipW = 11 * 21 * 0.6 + 22;
  const dockX = pose.x + (r1.x + r1.w - 18 - chipW / 2) * pose.s;
  const dockY = pose.y + (r1.y + 66 / 2 + 2) * pose.s;
  const dock = v('dock');
  const chipX = dockX;
  const chipY = lerp(dockY - 46, dockY, dock);

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Dust pts={DUST} t={t} o={0.9} />

      {/* the code, frozen */}
      {CODE.map((line, i) => {
        const o0 = v('code');
        if (i === 0) {
          const m = v('succeedMove');
          const o = (t >= voice.at(1) ? 1 : o0) * v('succeedLbl');
          if (o <= 0) return null;
          const size = lerp(32, 40, m);
          const x = lerp(CODE_X, 640 - (10 * size * 0.6) / 2, m);
          const y = lerp(CODE_Y, 168, m);
          return (
            <text key={i} x={x} y={y} fontFamily={MONO} fontSize={size} fontWeight={600} fill={mix(mix(INK, '#bfe6ff', ice), INK, m)} opacity={o}>
              {line}
            </text>
          );
        }
        if (o0 <= 0) return null;
        return (
          <text key={i} x={CODE_X} y={CODE_Y + i * CODE_DY} fontFamily={MONO} fontSize={32} fontWeight={500} fill={mix(INK, '#bfe6ff', ice)} opacity={o0} xmlSpace="preserve">
            {line}
          </text>
        );
      })}
      <Frost p={ice * (v('code') > 0 ? 1 : 0)} />
      <T x={600} y={162} size={40} weight={750} o={v('building')}>
        building ≠ running
      </T>
      <T x={CODE_X - 26} y={CODE_Y + 4 * CODE_DY + 22} size={24} color={DIM} anchor="start" o={v('example')}>
        an example program
      </T>

      {/* line 1: a plain 2 is what you don't get */}
      {v('two') > 0 && (
        <g opacity={v('two') * (1 - v('twoIn'))}>
          <T
            x={lerp(640, 717, v('twoIn'))}
            y={lerp(410, 394, v('twoIn'))}
            size={lerp(140, 36, v('twoIn'))}
            weight={800}
          >
            2
          </T>
        </g>
      )}
      <Cross x={640} y={360} r={62} p={v('cross')} o={v('cross') > 0 ? 1 : 0} w={10} />
      {v('succeedLbl') > 0 && card > 0 && (
        <g opacity={card * v('succeedLbl')} stroke={DIM} strokeWidth={2.5} fill={DIM}>
          <line x1={640} y1={190} x2={640} y2={250} />
          <path d="M632,246 L640,260 L648,246 Z" stroke="none" />
        </g>
      )}

      {/* the fiber panel (behind the nest, which flies into it) */}
      {pan > 0 && (
        <g transform={`translate(${px},0)`}>
          <MachinePanel id={ID} x={P.x} y={P.y} w={P.w} h={P.h} glow={0.4 * v('solid')} tint="#c8adf8">
            <T x={P.x + 34} y={P.y + 54} size={36} weight={800} anchor="start" o={v('title')}>
              fiber
            </T>
            <T x={P.x + 140} y={P.y + 52} size={28} color={DIM} anchor="start" o={v('title') * (1 - v('unit'))}>
              = one running program
            </T>
            <T x={P.x + 140} y={P.y + 52} size={28} color={INK} weight={650} anchor="start" o={v('unit')}>
              = unit of execution
            </T>
            {v('unit') > 0 && (
              <line x1={P.x + 140} x2={P.x + 140 + 272 * v('unit')} y1={P.y + 64} y2={P.y + 64} stroke="#c8adf8" strokeWidth={3} strokeLinecap="round" />
            )}
            {v('fid') > 0 && (
              <g opacity={v('fid')}>
                <rect x={P.x + 34} y={P.y + 78} width={232} height={44} rx={12} fill="#0b0f17" stroke="#5b6b85" />
                <T x={P.x + 50} y={P.y + 109} size={26} anchor="start" mono>
                  id: 1
                </T>
                <T x={P.x + 140} y={P.y + 109} size={22} anchor="start" color={DIM}>
                  (example)
                </T>
              </g>
            )}
            {v('ctx') > 0 && (
              <g opacity={v('ctx')}>
                <rect x={P.x + 284} y={P.y + 78} width={256} height={44} rx={12} fill="#0b0f17" stroke="#5b6b85" />
                <T x={P.x + 300} y={P.y + 109} size={26} anchor="start" mono>
                  context: services
                </T>
              </g>
            )}
          </MachinePanel>
          <Switch x={SW.x} y={SW.y} on={1} o={v('sw')} glow={v('sw') * (1 - smooth((t - voice.on(6, 'interruptible') - 1) / 1))} />
          <T x={SW.x} y={SW.y - 34} size={26} o={v('sw')} mono>
            interruptible: true
          </T>
          <Column id={ID} x={COL.x} y={COL.y} w={COL.w} h={COL.h} o={v('col')} />
          <T x={COL.x + COL.w / 2} y={COL.y + 42} size={28} weight={700} o={v('col')}>
            stack
          </T>
          <T x={COL.x + COL.w / 2} y={COL.y + COL.h / 2 + 22} size={28} mono color={DIM} o={v('col')}>
            [ ] empty
          </T>
          <Slot x={SLOT.x} y={SLOT.y} w={SLOT.w} h={SLOT.h} solid={v('solid')} o={v('slot')} glow={0.6 * v('solid')} color="#c8adf8" />
          <T x={SLOT.x + 18} y={SLOT.y + 38} size={26} weight={700} anchor="start" o={v('solid')} color={bright('violet')}>
            current
          </T>
          <Wheel x={SLOT.x - 9} y={SLOT.y - 9} w={SLOT.w + 18} h={SLOT.h + 18} r={30} phase={0.06} draw={v('wheel')} color="#c8adf8" />
        </g>
      )}

      {/* dotted arrows: a run starts as one fiber chewing through these */}
      {v('arrows') > 0 && (
        <g opacity={v('arrows')}>
          {[0, 1, 2, 3].map((i) => {
            const r = i === 0 ? { x: -190, y: -80, w: 380, h: 160 } : levelRect(i);
            const y0 = pose.y + (r.y + 34) * pose.s;
            const x0 = pose.x + (r.x + r.w) * pose.s + 8;
            const x1 = P.x - 14;
            const y1 = SLOT.y + 40 + i * 50;
            return (
              <g key={i}>
                <path
                  d={`M${x0},${y0} C${x0 + 40},${y0} ${x1 - 40},${y1} ${x1},${y1}`}
                  fill="none"
                  stroke={bright(LEVELS[i].tone)}
                  strokeWidth={3}
                  strokeDasharray="3 9"
                  strokeLinecap="round"
                  strokeDashoffset={-t * 24 * v('chew')}
                  opacity={0.9}
                />
                <circle cx={x1} cy={y1} r={5} fill={bright(LEVELS[i].tone)} />
              </g>
            );
          })}
        </g>
      )}

      {/* the program nest */}
      <Nest
        id={ID}
        ax={pose.x}
        ay={pose.y}
        s={pose.s}
        grow={[g1, g2, g3]}
        o={1}
        link={v('link') * (t < voice.at(5) ? 1 : 1 - smooth((t - voice.at(5)) / 0.6))}
        chipO={[clamp(dock * 5 - 4) * detail, detail, detail]}
        tagO={[v('tag1'), 1, 1]}
        lit={[0, 0, 0, 0.6 * v('solid')]}
        leaf={{
          show: leafShow,
          s: g1 > 0 || t > voice.at(2) ? 1 : leafS,
          opLit: v('opLit'),
          argLit: v('argLit'),
          evalLit: v('evalLit'),
          glow: 0.5 * v('describing') + 0.3 * (1 - card) * card * 4,
        }}
      />

      {/* outline: the program = this one object */}
      {v('outline') > 0 && (
        <g>
          {(() => {
            const pad = 16;
            const x = pose.x + (outer.x - pad) * pose.s;
            const y = pose.y + (outer.y - pad) * pose.s;
            const w = (outer.w + 2 * pad) * pose.s;
            const h = (outer.h + 2 * pad) * pose.s;
            const per = 2 * (w + h);
            return (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={30}
                fill="none"
                stroke="#e6edf6"
                strokeWidth={2.5 + 2.5 * br * breath}
                strokeOpacity={0.55 + 0.35 * br * breath}
                strokeDasharray={per}
                strokeDashoffset={per * (1 - v('outline'))}
              />
            );
          })()}
        </g>
      )}
      <T x={370} y={330} size={36} weight={800} anchor="end" o={v('programLbl')}>
        the program
      </T>
      <T x={370} y={372} size={28} anchor="end" color={DIM} o={v('programLbl')}>
        = this one object
      </T>
      <T x={374} y={150} size={26} anchor="end" color={bright('violet')} weight={650} o={v('catchGloss')}>
        catch = runs only
      </T>
      <T x={374} y={184} size={26} anchor="end" color={bright('violet')} weight={650} o={v('catchGloss')}>
        if something fails
      </T>

      {/* line 2: anatomy labels */}
      {(
        [
          ['op name', -38, 'lblOp'],
          ['arguments', 8.8, 'lblArgs'],
          ['method', 58.4, 'lblEval'],
        ] as const
      ).map(([label, ry, k]) => {
        const o = v(k);
        if (o <= 0) return null;
        const y = rowY(ry);
        return (
          <g key={k} opacity={o}>
            <T x={300} y={y + 10} size={30} weight={750} anchor="end">
              {label}
            </T>
            <line x1={312} x2={334} y1={y} y2={y} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
          </g>
        );
      })}
      <T x={an.x} y={472} size={28} color={DIM} o={v('gloss')}>
        evaluate() = does this one step
      </T>
      {v('socket') > 0 && (
        <g opacity={v('socket')}>
          <rect x={930} y={rowY(58.4) - 56} width={180} height={112} rx={26} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 8" strokeDashoffset={-t * 4} />
          <T x={1020} y={rowY(58.4) - 74} size={30} weight={700}>
            a machine
          </T>
          <path
            d={`M${an.x + 190 * an.s + 12},${rowY(58.4)} H918`}
            stroke={DIM}
            strokeWidth={3}
            strokeDasharray="6 8"
            strokeDashoffset={-t * 8}
            fill="none"
          />
          <path d={`M906,${rowY(58.4) - 9} L922,${rowY(58.4)} L906,${rowY(58.4) + 9} Z`} fill={DIM} />
        </g>
      )}

      {/* line 3: your function, stored and not called */}
      {v('chip') > 0 && dock < 1 && (
        <g opacity={v('chip')}>
          <rect x={chipX - chipW / 2} y={chipY - 19} width={chipW} height={38} rx={10} fill="#0b0f17" stroke={bright('blue')} strokeOpacity={0.8} />
          <text x={chipX} y={chipY + 7.5} textAnchor="middle" fontFamily={MONO} fontSize={21} fill={INK}>
            {LEVELS[1].chip}
          </text>
        </g>
      )}
      <T x={dockX} y={dockY - 82} size={28} weight={700} color={bright('blue')} o={v('yourFn')}>
        your function
      </T>
      {v('notCalled') > 0 && (
        <g opacity={v('notCalled')}>
          <rect x={872} y={lerp(dockY - 46, dockY, dock) - 21} width={150} height={42} rx={21} fill="#3a0d12" stroke="#ff8086" strokeWidth={2} />
          <T x={947} y={lerp(dockY - 46, dockY, dock) + 9} size={26} weight={700} color="#ff8086">
            not called
          </T>
          <path d={`M864,${lerp(dockY - 46, dockY, dock)} H${dockX + chipW / 2 + 14}`} stroke="#ff8086" strokeWidth={2.5} strokeDasharray="5 6" />
        </g>
      )}
      <T x={pose.x - 190 * pose.s - 30} y={pose.y + 10} size={28} weight={700} anchor="end" color={bright('green')} o={v('inner')}>
        inner effect
      </T>

      {/* line 5: describing vs doing */}
      <T x={430} y={110} size={34} weight={800} o={v('describing')}>
        describing work
      </T>
      <T x={1010} y={196} size={34} weight={700} color={FAINT} o={v('doing')}>
        doing work
      </T>

      <Counter v={v} />

      {/* line 6: runFork */}
      {v('pill') > 0 && (
        <g opacity={v('pill')}>
          <rect x={120} y={106} width={360} height={50} rx={25} fill={mix('#141b28', '#3a2a14', v('pillLit'))} stroke={mix('#5b6b85', '#f8cd72', v('pillLit'))} strokeWidth={2 + 2 * v('pillLit')} />
          <T x={300} y={139} size={24} mono color={mix(DIM, INK, v('pillLit'))}>
            Effect.runFork(program)
          </T>
        </g>
      )}

      {/* line 7: a fork starts another fiber */}
      {v('fork') > 0 && (
        <g opacity={v('forkO') * clamp(v('fork') * 3)}>
          <FiberChip
            id={ID}
            x={lerp(P.x + 300, 190, v('fork'))}
            y={lerp(P.y + 200, 102, v('fork'))}
            s={lerp(0.5, 1, v('fork'))}
            name="fiber 2"
          />
          <T x={300} y={112} size={28} weight={650} anchor="start" o={clamp(v('fork') * 2 - 1)}>
            fork → another fiber
          </T>
        </g>
      )}

      {/* line 8 */}
      {v('next') > 0 && (
        <g opacity={v('next')}>
          <rect x={110} y={84} width={330} height={52} rx={26} fill="#141b28" stroke="#c8adf8" strokeWidth={2} />
          <T x={275} y={119} size={28} weight={650}>
            next: the run loop
          </T>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
