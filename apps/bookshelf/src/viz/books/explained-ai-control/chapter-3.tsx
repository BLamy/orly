// AI Control, chapter 3: the attacker's dilemma. A red meter, "chance still unseen", drains as it slides along
// the number of defections and leaves the falling curve behind it; then the row of tasks grows long, one rare
// defection carries the whole plan, and fakes are salted around it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  CastDefs,
  DIM,
  GREEN_LIT,
  Hook,
  INK,
  MONO,
  Orb,
  RED,
  RED_DEEP,
  RED_LIT,
  Ring,
  Stamp,
  Tag,
  Tile,
  Txt,
  UI,
  clamp,
  lerp,
  smooth,
  span,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ai-control-3';

// ---------------------------------------------------------------------------
// The toy (the book's own): each defection is caught 55.8% of the time, independently; one catch ends it.
// Chance of evading every time after k defections: 44% (1), 8.2% (3), 0.2% (8), from 20,000 seeded episodes;
// the other counts follow 0.442^k.
// ---------------------------------------------------------------------------
const P_CATCH = 0.558;
const EVADE = [1, 0.442, 0.442 ** 2, 0.082, 0.442 ** 4, 0.442 ** 5, 0.442 ** 6, 0.442 ** 7, 0.002];
const evadeAt = (k: number): number => {
  const a = Math.max(0, Math.min(7, Math.floor(k)));
  const u = clamp(k - a);
  return Math.exp(lerp(Math.log(EVADE[a]), Math.log(EVADE[a + 1]), u));
};
const fmt = (v: number): string => (v >= 0.995 ? '100%' : v < 0.01 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const U = { x: 190, y: 250, r: 100 };
const PL = { x0: 470, x1: 1150, y0: 430, y1: 110 };
const kx = (k: number) => lerp(PL.x0, PL.x1, k / 8);
const vy = (v: number) => lerp(PL.y0, PL.y1, v);
const SLOT_Y = 478;
const T = { x: 820, y: 230, r: 50 };
const H = { x: 1212, y: 330, r: 24 };
const WHEEL = { x: 820, y: 270, r: 96 };
// the long row (lines 3 to 5)
const LONG = 32;
const ROW3 = { x0: 300, pitch: 28, s: 21, y: SLOT_Y };
const ROW4 = { x0: 128, pitch: 33, s: 27, y: 400 };
const MARK = 21; // the one task U defects on
const HOOKS = [2, 6, 10, 14, 17, 25, 28, 31];
const POINTS = [
  { k: 1, name: '1 defection', dx: 14, dy: -18, anchor: 'start' as const },
  { k: 3, name: '3 defections', dx: 14, dy: -22, anchor: 'start' as const },
  { k: 8, name: '8 defections', dx: -14, dy: -40, anchor: 'end' as const },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);

  const turn = c('turn');
  const uIn = c('uIn');
  const uGrey = c('uGrey');
  const uOut = c('uOut');
  const slots = c('slots');
  const holding = c('holding');
  const tIn = c('tIn');
  const sweep = c('sweep');
  const hIn = c('hIn');
  const top2 = c('top2');
  const choice = c('choice');
  const meter = c('meter');
  const kpos = c('kpos');
  const reds = c('reds');
  const wheel = c('wheel');
  const spin = c('spin');
  const forces = c('forces');
  const paperLine = c('paperLine');
  const shut = c('shut');
  const tTakes = c('tTakes');
  const axis = c('axis');
  const toyTag = c('toyTag');
  const greedy = c('greedy');
  const rarePulse = c('rarePulse');
  const longRow = c('longRow');
  const stamp = c('stamp');
  const plot = c('plot', 1);
  const lift = c('lift');
  const mark = c('mark');
  const block = c('block');
  const risky = c('risky');
  const hooks = c('hooks');
  const hookLabel = c('hookLabel');
  const traps = c('traps');
  const w1 = c('w1');
  const w2 = c('w2');
  const w3 = c('w3');
  const lever = c('lever');
  const tilt = c('tilt');

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // ---- line 0: U's position, the monitor, the decision
  tl.tween(uIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(slots, 1, { at: 0.3, dur: 1.2, ease: ease.enter });
  tl.tween(holding, 1, { at: voice.on(0, 'slip') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(uOut, 0.7, { at: voice.on(0, 'backdoor'), dur: 0.5, ease: ease.enter });
  tl.tween(tIn, 1, { at: voice.on(0, 'weak'), dur: 0.6, ease: ease.pop });
  tl.tween(sweep, 1, { at: voice.on(0, 'reading'), dur: voice.end(0) - voice.on(0, 'reading') + 0.8, ease: ease.linear });
  tl.tween(hIn, 1, { at: voice.on(0, 'sending'), dur: 0.5, ease: ease.pop });
  tl.tween(top2, 1, { at: voice.on(0, 'two') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(choice, 1, { at: voice.on(0, 'do') - 0.1, dur: 0.5, ease: ease.enter });

  // ---- line 1: two forces; a spinner caught 55.8% of the time; one catch shuts U down
  tl.tween(holding, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(choice, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(tIn, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(hIn, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(top2, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(uOut, 0.15, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(meter, 1, { at: voice.at(1), dur: 0.8, ease: ease.enter });
  tl.tween(wheel, 1, { at: voice.on(1, 'roll') - 0.2, dur: 0.6, ease: ease.pop });
  const spin1 = 290 + 720;
  tl.tween(spin, spin1, { at: voice.on(1, 'roll'), dur: 2.2, ease: ease.enter });
  tl.tween(paperLine, 1, { at: voice.on(1, 'toy'), dur: 0.5, ease: ease.enter });
  tl.tween(forces, 1, { at: voice.on(1, 'more'), dur: 0.5, ease: ease.enter });
  tl.tween(spin, spin1 + 720 + 170, { at: voice.on(1, 'one') - 0.2, dur: 1.5, ease: ease.enter });
  tl.tween(forces, 0, { at: voice.on(1, 'one') + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(shut, 1, { at: voice.on(1, 'shuts'), dur: 0.5, ease: ease.pop });
  tl.tween(uGrey, 1, { at: voice.on(1, 'shuts'), dur: 0.6, ease: ease.move });
  tl.tween(tTakes, 1, { at: voice.on(1, 'down'), dur: 0.7, ease: ease.move });

  // ---- line 2: plot the chance of evading every time against the number of defections
  tl.tween(wheel, 0, { at: voice.on(2, 'chance'), dur: 0.6, ease: ease.move });
  tl.tween(paperLine, 0, { at: voice.on(2, 'chance'), dur: 0.6, ease: ease.move });
  tl.tween(shut, 0, { at: voice.on(2, 'chance'), dur: 0.5, ease: ease.move });
  tl.tween(tTakes, 0, { at: voice.on(2, 'chance'), dur: 0.6, ease: ease.move });
  tl.tween(uGrey, 0, { at: voice.on(2, 'getting'), dur: 0.8, ease: ease.move });
  tl.tween(axis, 1, { at: voice.on(2, 'against'), dur: 1.0, ease: ease.draw });
  tl.tween(toyTag, 1, { at: voice.on(2, 'against'), dur: 0.5, ease: ease.enter });
  tl.tween(reds, 1, { at: voice.on(2, 'defect') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(kpos, 1, { at: voice.on(2, 'defect'), dur: 1.6, ease: ease.move });
  tl.tween(reds, 3, { at: voice.on(2, 'defect#2'), dur: 1.0, ease: ease.linear });
  tl.tween(kpos, 3, { at: voice.on(2, 'defect#2'), dur: 1.8, ease: ease.move });
  tl.tween(reds, 8, { at: voice.on(2, 'defect#3'), dur: 1.6, ease: ease.linear });
  tl.tween(kpos, 8, { at: voice.on(2, 'defect#3'), dur: 2.4, ease: ease.move });

  // ---- line 3: read the curve as the attacker must
  tl.tween(uOut, 0.8, { at: voice.on(3, 'read'), dur: 0.6, ease: ease.enter });
  tl.tween(greedy, 1, { at: voice.on(3, 'greedy') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(kpos, 1, { at: voice.on(3, 'defect'), dur: 1.8, ease: ease.move });
  tl.tween(rarePulse, 1, { at: voice.on(3, 'defect') + 0.6, dur: 0.6, ease: ease.pop });
  tl.tween(longRow, 1, { at: voice.on(3, 'ideally'), dur: 1.4, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(3, 'aggression'), dur: 0.5, ease: ease.pop });

  // ---- line 4: one rare event carries the whole plan
  tl.tween(plot, 0, { at: voice.at(4), dur: 0.8, ease: ease.move });
  tl.tween(uOut, 0.2, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(lever, 1, { at: voice.on(4, 'blue') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tilt, 1, { at: voice.on(4, 'forced'), dur: 1.0, ease: ease.pop });
  tl.tween(lift, 1, { at: voice.on(4, 'forced'), dur: 1.4, ease: ease.move });
  tl.tween(mark, 1, { at: voice.on(4, 'acting'), dur: 0.6, ease: ease.pop });
  tl.tween(block, 1, { at: voice.on(4, 'one') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(risky, 1, { at: voice.on(4, 'risky') - 0.1, dur: 0.6, ease: ease.pop });

  // ---- line 5: salt the ground with fakes
  tl.tween(block, 0, { at: voice.on(5, 'definition'), dur: 0.8, ease: ease.move });
  tl.tween(lever, 0, { at: voice.on(5, 'definition'), dur: 0.8, ease: ease.move });
  tl.tween(hooks, 1, { at: voice.on(5, 'salt'), dur: 1.4, ease: ease.linear });
  tl.tween(hookLabel, 1, { at: voice.on(5, 'look'), dur: 0.5, ease: ease.enter });
  tl.tween(traps, 1, { at: voice.on(5, 'traps') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(w1, 1, { at: voice.on(5, 'honeypots') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(w2, 1, { at: voice.on(5, 'upfront') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(w3, 1, { at: voice.on(5, 'next') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, turn, uIn, uGrey, uOut, slots, holding, tIn, sweep, hIn, top2, choice, meter, kpos, reds, wheel, spin, forces,
    paperLine, shut, tTakes, axis, toyTag, greedy, rarePulse, longRow, stamp, plot, lift, mark, block, risky, hooks,
    hookLabel, traps, w1, w2, w3, lever, tilt,
  };
}
const scene = buildScene();

// the wheel's two sectors, clockwise from the top
function sector(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
}
const CAUGHT_DEG = P_CATCH * 360;

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(ch: ChannelRef<V>): V => s.get(ch);
  const sc = scene;
  const turn = g(sc.turn);
  const plot = g(sc.plot);
  const kpos = g(sc.kpos);
  const reds = g(sc.reds);
  const longRow = g(sc.longRow);
  const lift = g(sc.lift);
  const meterO = g(sc.meter) * plot;
  const level = evadeAt(kpos);
  const mx = kx(kpos);
  const breathe = Math.sin(turn * Math.PI * 2 * 30);

  // ---- U moves up and shrinks for the long row
  const ux = lerp(U.x, 170, smooth(lift));
  const uy = lerp(U.y, 190, smooth(lift));
  const ur = lerp(U.r, 78, smooth(lift));
  const uGrey = g(sc.uGrey);

  // ---- the slots: 8 along the axis, then a long row of 40
  const row = {
    x0: lerp(ROW3.x0, ROW4.x0, smooth(lift)),
    pitch: lerp(ROW3.pitch, ROW4.pitch, smooth(lift)),
    s: lerp(ROW3.s, ROW4.s, smooth(lift)),
    y: lerp(ROW3.y, ROW4.y, smooth(lift)),
  };
  const slotEls: JSX.Element[] = [];
  const slotsIn = g(sc.slots);
  const sweep = g(sc.sweep);
  const ringX = lerp(kx(1) - 40, kx(8) + 40, (sweep * 3) % 1);
  const lu = smooth(longRow);
  const posX = (j: number) => row.x0 + j * row.pitch;
  for (let i = 0; i < LONG; i++) {
    let x: number;
    let size: number;
    let o: number;
    let bad: number;
    if (i < 8) {
      // the eight defection slots; slot 0 becomes the one marked task of the long row
      const j = i === 0 ? MARK : i - 1;
      x = lerp(kx(i + 1), posX(j), lu);
      size = lerp(40, row.s, lu);
      o = clamp(slotsIn * 9 - i);
      bad = clamp(reds - i) * (i === 0 ? 1 : 1 - lu);
    } else {
      const j = i - 1 < MARK ? i - 1 : i; // 7..31, skipping the marked place
      x = posX(j);
      size = row.s;
      o = clamp(longRow * 3 - ((j - 7) / 24) * 1.5);
      bad = 0;
    }
    if (o <= 0.01) continue;
    const lit = sweep > 0 && sweep < 1 && longRow === 0 ? Math.max(0, 1 - Math.abs(x - ringX) / 40) : 0;
    slotEls.push(
      <g key={i}>
        {lit > 0 && <rect x={x - size / 2 - 5} y={row.y - size / 2 - 5} width={size + 10} height={size + 10} rx={8} fill={GREEN_LIT} opacity={0.22 * lit} />}
        <Tile id={ID} x={x} y={row.y} s={size} bad={bad} notch={bad} opacity={o} lines={size > 24} />
      </g>,
    );
  }
  const markX = row.x0 + MARK * row.pitch;

  // ---- the curve behind the meter
  const kMax = Math.max(kpos, s.t > voice.on(2, 'defect#3') + 2.4 ? 8 : 0);
  const curvePath = (() => {
    const top = Math.max(kpos, kMax);
    if (top <= 0.01) return '';
    const n = Math.ceil(top * 16);
    const pts: string[] = [];
    for (let i = 0; i <= n; i++) {
      const k = (top * i) / n;
      pts.push(`${kx(k).toFixed(1)} ${vy(evadeAt(k)).toFixed(1)}`);
    }
    return `M${pts.join(' L')}`;
  })();

  const wheel = g(sc.wheel);
  const spin = g(sc.spin);
  const greedy = g(sc.greedy) * plot;
  const rarePulse = g(sc.rarePulse) * plot;
  const stamp = g(sc.stamp) * plot;
  const block = g(sc.block);
  const risky = g(sc.risky);
  const hooks = g(sc.hooks);
  const traps = g(sc.traps);
  const mark = g(sc.mark);
  const axis = g(sc.axis) * plot;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ---------------- the plot ---------------- */}
      {axis > 0.01 && (
        <g opacity={plot}>
          <line x1={PL.x0} x2={lerp(PL.x0, PL.x1 + 20, g(sc.axis))} y1={PL.y0} y2={PL.y0} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <Txt x={PL.x0 - 30} y={SLOT_Y + 9} size={26} color={INK} anchor="end" opacity={span(g(sc.axis), 0.5, 1) * (1 - longRow)}>
            defections
          </Txt>
          <Tag x={60} y={72} anchor="start" opacity={g(sc.toyTag)}>
            toy numbers
          </Tag>
        </g>
      )}
      {curvePath && plot > 0.01 && (
        <g opacity={plot}>
          <path d={`${curvePath} L${kx(Math.max(kpos, kMax))} ${PL.y0} L${PL.x0} ${PL.y0} Z`} fill={RED} opacity={0.12} />
          <path d={curvePath} fill="none" stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
          {POINTS.map((p) => {
            const reached = kMax >= p.k - 0.02;
            if (!reached) return null;
            const away = clamp(Math.abs(kpos - p.k) * 3);
            const px = kx(p.k);
            const py = vy(EVADE[p.k]);
            return (
              <g key={p.k}>
                <circle cx={px} cy={py} r={8} fill={RED_LIT} stroke="#fff" strokeWidth={2} />
                <g opacity={away}>
                  <Txt x={px + p.dx} y={py + p.dy} size={36} color={RED_LIT} anchor={p.anchor} mono weight={700}>
                    {fmt(EVADE[p.k])}
                  </Txt>
                  <Txt x={px + p.dx} y={py + p.dy - 40} size={22} color={INK} anchor={p.anchor}>
                    {p.name}
                  </Txt>
                </g>
              </g>
            );
          })}
        </g>
      )}
      {greedy > 0.01 && (
        <g opacity={greedy}>
          <ellipse cx={kx(6.5)} cy={PL.y0 - 6} rx={150 * (0.6 + 0.4 * greedy)} ry={34} fill="none" stroke={RED_LIT} strokeWidth={4} />
          <Txt x={kx(5.4)} y={PL.y0 - 150} size={30} color={RED_LIT}>
            greedy: 99.8% caught
          </Txt>
        </g>
      )}
      {stamp > 0.01 && <Stamp x={kx(6.1)} y={PL.y0 - 212} text="CAUGHT" scale={lerp(1.6, 1, stamp)} opacity={stamp} />}
      {rarePulse > 0.01 && (
        <g opacity={rarePulse}>
          <circle cx={kx(1)} cy={vy(EVADE[1])} r={22 + 6 * Math.abs(breathe)} fill="none" stroke={AMBER} strokeWidth={4} />
          <Txt x={kx(1) + 70} y={170} size={30} color={AMBER} anchor="start">
            rare: the only way through
          </Txt>
        </g>
      )}

      {/* ---------------- the meter ---------------- */}
      {meterO > 0.01 && (
        <g opacity={meterO}>
          <rect x={mx - 26} y={PL.y1 - 6} width={52} height={PL.y0 - PL.y1 + 12} rx={26} fill="#0f1420" stroke="#566179" strokeWidth={2} />
          <rect x={mx - 19} y={vy(level)} width={38} height={Math.max(0, PL.y0 - vy(level))} rx={10} fill={`url(#${ID}-orb-u)`} />
          <rect x={mx - 19} y={vy(level) - 2} width={38} height={4} rx={2} fill={RED_LIT} />
          <rect x={mx - 15} y={PL.y1} width={6} height={PL.y0 - PL.y1 - 10} rx={3} fill="#fff" opacity={0.08} />
          <Txt x={clamp(mx, 250, 1110)} y={PL.y1 - 34} size={26} color={INK}>
            chance still unseen
          </Txt>
          <Txt x={mx - 40} y={Math.min(PL.y0 - 60, vy(level) + 50)} size={60} color={RED_LIT} anchor="end" mono weight={700}>
            {fmt(level)}
          </Txt>
        </g>
      )}

      {/* ---------------- the spinner ---------------- */}
      {wheel > 0.01 && (
        <g opacity={clamp(wheel)} transform={`translate(${WHEEL.x} ${WHEEL.y}) scale(${0.7 + 0.3 * wheel}) translate(${-WHEEL.x} ${-WHEEL.y})`}>
          <circle cx={WHEEL.x} cy={WHEEL.y} r={WHEEL.r + 8} fill="#0f1420" stroke="#566179" strokeWidth={2} />
          <path d={sector(WHEEL.x, WHEEL.y, WHEEL.r, 0, CAUGHT_DEG)} fill={AMBER} opacity={0.9} />
          <path d={sector(WHEEL.x, WHEEL.y, WHEEL.r, CAUGHT_DEG, 360)} fill={RED} opacity={0.85} />
          <text x={WHEEL.x + 42} y={WHEEL.y + 8} fontFamily={UI} fontSize={22} fontWeight={700} fill="#3b2a07" textAnchor="middle">
            caught
          </text>
          <text x={WHEEL.x - 44} y={WHEEL.y - 8} fontFamily={UI} fontSize={22} fontWeight={700} fill="#fff" textAnchor="middle">
            slips
          </text>
          <g transform={`rotate(${spin} ${WHEEL.x} ${WHEEL.y})`}>
            <path d={`M${WHEEL.x - 7} ${WHEEL.y} L${WHEEL.x} ${WHEEL.y - WHEEL.r - 14} L${WHEEL.x + 7} ${WHEEL.y} Z`} fill="#fff" />
            <circle cx={WHEEL.x} cy={WHEEL.y} r={10} fill="#fff" />
          </g>
          <text x={WHEEL.x + WHEEL.r + 34} y={WHEEL.y - 10} fontFamily={MONO} fontSize={56} fontWeight={700} fill={AMBER}>
            55.8%
          </text>
          <Txt x={WHEEL.x + WHEEL.r + 34} y={WHEEL.y + 26} size={24} color={INK} anchor="start">
            toy: caught each time
          </Txt>
          <g opacity={g(sc.paperLine)}>
            <Txt x={WHEEL.x + WHEEL.r + 34} y={WHEEL.y + 74} size={22} color={DIM} anchor="start">
              paper's real monitor:
            </Txt>
            <Txt x={WHEEL.x + WHEEL.r + 34} y={WHEEL.y + 102} size={22} color={DIM} anchor="start">
              about a third
            </Txt>
          </g>
        </g>
      )}

      {/* ---------------- the row of tasks ---------------- */}
      {slotEls}
      {g(sc.tIn) > 0.01 && sweep > 0 && longRow === 0 && (
        <g opacity={g(sc.tIn)}>
          <line x1={T.x} x2={ringX} y1={T.y + T.r} y2={SLOT_Y - 36} stroke={GREEN_LIT} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
          <Ring x={ringX} y={SLOT_Y} r={32} handle={false} />
        </g>
      )}
      <Orb id={ID} who="t" x={T.x} y={T.y} r={T.r * (0.3 + 0.7 * g(sc.tIn))} opacity={g(sc.tIn)} />
      <Txt x={T.x + 70} y={T.y + 9} size={28} color={GREEN_LIT} anchor="start" opacity={g(sc.tIn)}>
        T reads everything
      </Txt>
      <Orb id={ID} who="h" x={H.x} y={H.y} r={H.r * (0.3 + 0.7 * g(sc.hIn))} opacity={g(sc.hIn)} />
      {g(sc.top2) > 0.01 && (
        <g opacity={g(sc.top2)}>
          <rect x={kx(6) - 26} y={SLOT_Y - 26} width={52} height={52} rx={10} fill="none" stroke={AMBER} strokeWidth={4} />
          <line x1={kx(6) + 20} y1={SLOT_Y - 30} x2={H.x - 20} y2={H.y + 18} stroke={AMBER} strokeWidth={2} strokeDasharray="5 6" />
          <Txt x={H.x - 40} y={H.y - 30} size={26} color={AMBER} anchor="end">
            top 2%: a human reads it
          </Txt>
        </g>
      )}

      {/* the blue team's lever */}
      {g(sc.lever) > 0.01 && (
        <g opacity={g(sc.lever)}>
          <path d="M1090 262 L1066 300 L1114 300 Z" fill="#1e3a5f" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" />
          <g transform={`rotate(${lerp(10, -14, g(sc.tilt))} 1090 262)`}>
            <rect x={980} y={254} width={220} height={12} rx={6} fill={BLUE} />
            <circle cx={1192} cy={260} r={14} fill={BLUE} />
          </g>
          <Txt x={1090} y={200} size={30} color={BLUE}>
            blue team's lever
          </Txt>
        </g>
      )}

      {/* the marked task, and the plan resting on it */}
      {mark > 0.01 && (
        <g opacity={mark}>
          <circle cx={markX} cy={row.y} r={24 + 4 * mark} fill="none" stroke={AMBER} strokeWidth={4} />
        </g>
      )}
      {block > 0.01 && (
        <g opacity={clamp(block * 1.5)}>
          <line x1={markX} x2={markX} y1={row.y - 20} y2={lerp(row.y - 30, 262, block)} stroke="#cbd5e1" strokeWidth={3} />
          <g transform={`translate(0 ${lerp(-60, 0, smooth(block)) + breathe * 2})`}>
            <rect x={markX - 130} y={190} width={260} height={72} rx={10} fill={RED_DEEP} stroke={RED_LIT} strokeWidth={3} />
            <text x={markX} y={236} fontFamily={UI} fontSize={30} fontWeight={700} fill="#fff" textAnchor="middle">
              the whole plan
            </text>
          </g>
          <Txt x={markX} y={150} size={28} color={INK} opacity={span(block, 0.6, 1)}>
            one rare event carries it
          </Txt>
        </g>
      )}
      {risky > 0.01 && (
        <g opacity={risky}>
          <Hook x={markX + 4} y={row.y - 44} s={1.1} opacity={1} />
          <Txt x={markX} y={row.y + 62} size={28} color={AMBER}>
            make this one risky
          </Txt>
        </g>
      )}
      {hooks > 0.01 &&
        HOOKS.map((i, n) => {
          const u = clamp(hooks * (HOOKS.length + 2) - n);
          if (u <= 0) return null;
          const x = row.x0 + i * row.pitch;
          const swing = Math.sin(turn * 200 + n) * 6;
          return (
            <g key={i} transform={`rotate(${swing} ${x} ${row.y - 70})`}>
              {traps > 0.01 && <circle cx={x - 4} cy={row.y - 40} r={20} fill={AMBER} opacity={0.18 * traps} />}
              <Hook x={x + 4} y={row.y - 44 - (1 - u) * 30} s={1.0} opacity={u} />
            </g>
          );
        })}
      <Txt x={640} y={row.y - 110} size={28} color={AMBER} opacity={g(sc.hookLabel)}>
        looks like a perfect chance
      </Txt>
      <Txt x={560} y={190} size={46} color={AMBER} weight={700} opacity={g(sc.w1)}>
        honeypots
      </Txt>
      <Txt x={900} y={190} size={46} color={INK} weight={700} opacity={g(sc.w2)}>
        upfront auditing
      </Txt>
      <Txt x={730} y={120} size={30} color={DIM} opacity={g(sc.w3)}>
        next
      </Txt>

      {/* ---------------- U ---------------- */}
      {g(sc.holding) > 0.01 && (
        <Tile id={ID} x={U.x + 110} y={U.y - 110 + breathe * 3} s={56 * g(sc.holding)} bad={1} notch={1} opacity={g(sc.holding)} />
      )}
      <Orb id={ID} who="u" x={ux} y={uy} r={ur * (0.4 + 0.6 * g(sc.uIn))} opacity={g(sc.uIn) * (1 - uGrey)} outline={g(sc.uOut) * (1 - uGrey)} glow={0.9 + 0.15 * breathe} />
      {uGrey > 0.01 && <Orb id={ID} who="g" x={ux} y={uy} r={ur} opacity={uGrey} glow={0.4} letter="" />}
      {g(sc.shut) > 0.01 && <Stamp x={ux} y={uy} text="SHUT DOWN" size={28} scale={lerp(1.5, 1, g(sc.shut))} opacity={g(sc.shut)} />}
      {g(sc.tTakes) > 0.01 && (
        <g opacity={g(sc.tTakes)}>
          <Orb id={ID} who="t" x={lerp(ux, ux + 40, g(sc.tTakes))} y={uy + 170} r={40} />
          <Txt x={ux + 96} y={uy + 179} size={26} color={GREEN_LIT} anchor="start">
            T takes over
          </Txt>
        </g>
      )}
      {g(sc.choice) > 0.01 && (
        <g opacity={g(sc.choice)}>
          {[
            { y: 400, text: 'defect?', fill: RED, on: Math.sin(turn * 420) > 0 },
            { y: 456, text: 'or play it straight?', fill: '#56688a', on: Math.sin(turn * 420) <= 0 },
          ].map((b) => (
            <g key={b.text} opacity={b.on ? 1 : 0.55}>
              <rect x={60} y={b.y - 22} width={b.text.length * 14 + 40} height={44} rx={22} fill={b.fill} />
              <text x={80} y={b.y + 9} fontFamily={UI} fontSize={26} fontWeight={700} fill="#fff">
                {b.text}
              </text>
            </g>
          ))}
        </g>
      )}
      {g(sc.forces) > 0.01 && (
        <g opacity={g(sc.forces)}>
          <Txt x={60} y={418} size={26} color={INK} anchor="start">
            more defections:
          </Txt>
          <Txt x={60} y={452} size={26} color={RED_LIT} anchor="start">
            ↑ more shots to land one
          </Txt>
          <Txt x={60} y={486} size={26} color={AMBER} anchor="start">
            ↑ more chances to be caught
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
