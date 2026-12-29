// Distributed Systems, chapter 6: one dataflow pipeline drawn huge across the top of the stage. The batch way scans a
// giant table for one edit; the differential way sends one (data, time, diff) chip down the pipe, the join answers
// from its arrangement, a −1 rides the same rails, and a frontier seals the past.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { DIM, GOLD, INK, LOST, MSG, RIGHT, SLATE, SLATE_LINE, SOFT, Txt, bump, clamp01, lerp, mix, mono, smooth } from './cast';
import recording from './chapter-6.voice.json';

const voice = voiceTrack(recording);
const on = voice.on;
const ID = 'explained-distributed-6';

// ── layout ───────────────────────────────────────────────────────────────
const PY = 186;
const BW = 176;
const BH = 136;
const BX = [128, 384, 640, 896, 1152];
const NAMES = ['orders', 'map', 'join', 'count', 'dashboard'];
const PILL_Y = 88;
const BLOCK = { x0: 60, y0: 320, x1: 620, y1: 540 };
const ORDERS_BOX = { x0: BX[0] - BW / 2, y0: PY - BH / 2, x1: BX[0] + BW / 2, y1: PY + BH / 2 };
const ZOOM_JOIN = { x: 640, y: 330, w: 440, h: 320 };
const ZOOM_DASH = { x: 1150, y: 330 };
const ROW_Y = [270, 340, 410];
const KEY_X = 448;
const ENTRY_X = 586;
const ENTRY_DX = 100;
const ENTRY_W = 88;
// the join's arrangement (an example): every update it has seen, by key
const ENTRIES: { key: string; text: string[] }[] = [
  { key: 'alice', text: ['EU +1', 'EU −1', 'EU +1'] },
  { key: 'bob', text: ['US +1', 'UK +1'] },
  { key: 'carol', text: ['EU +1'] },
];
const TRIP1 = ['(alice, t=4, +1)', '(alice, +1)', '(alice ⋈ EU, +1)', '(total, +1)'];
const TRIP2 = ['(alice, t=6, −1)', '(alice, −1)', '(alice ⋈ EU, −1)', '(total, −1)'];
// timestamps t = 1 … 7 along a line under the pipeline
const AX0 = 150;
const AX1 = 1130;
const AXIS_Y = 440;
const tX = (t: number) => lerp(AX0, AX1, (t - 1) / 6);
// the counts the dashboard shows, checked
if (41 + 1 !== 42 || 42 + 2 !== 44 || 44 - 1 !== 43 || 10_000_000 - 1 !== 9_999_999) throw new Error('sums drifted');
if (ENTRIES[1].text.length !== 2) throw new Error('bob should have two stored matches');

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const label = (name: string, inAt: number, out?: number, dur = 0.5) => {
    const ch = c(name);
    tl.tween(ch, 1, { at: inAt, dur, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: 0.5, ease: ease.move });
    return ch;
  };
  const go = (ch: ReturnType<typeof c>, to: number, at: number, dur: number, e = ease.move) => tl.tween(ch, to, { at, dur, ease: e });

  // L0 the pipeline
  const boxes = c('boxes');
  go(boxes, 1, 0.05, on(0, 'dataflow') - 0.05, ease.linear);
  const stream = c('stream');
  go(stream, 1, on(0, 'orders'), 0.4);
  go(stream, 0, voice.at(1), 0.6);
  const countOn = label('countOn', on(0, 'live'));
  const count = c('count', 41);
  const setCount = (v: number, at: number) => go(count, v, at, 0.05, ease.linear);
  setCount(42, on(3, 'table'));
  setCount(41, on(6, 'Same'));
  setCount(42, 48.5);
  setCount(44, 80.0);
  setCount(43, on(13, 'down'));
  // L1 one row changes
  const drop = c('drop');
  go(drop, 1, on(1, 'row'), 0.6, ease.enter);
  // L2–3 the batch run
  const grow = c('grow');
  go(grow, 1, on(2, 'run'), 0.9);
  const scan = c('scan');
  go(scan, 1, on(2, 'run') + 0.5, 0.4);
  go(scan, 0, on(3, 'table'), 0.4);
  const hand = c('hand');
  go(hand, 9, on(2, 'run') + 0.5, on(3, 'table') - on(2, 'run') - 0.5, ease.linear);
  const timer = label('timer', on(3, 'clock'), on(4, 'Differential'));
  // L4 the change, not the data
  const rowsFade = c('rowsFade');
  go(rowsFade, 1, on(4, 'not'), 1.4);
  const morph = c('morph');
  go(morph, 1, on(4, 'change') - 0.2, 0.9);
  const tData = label('tData', on(4, 'data#2'));
  const tTime = label('tTime', on(4, 'time'));
  const tDiff = label('tDiff', on(4, 'diff'));
  const triple = c('triple');
  go(triple, 1, on(4, 'change') + 0.1, 0.6);
  go(triple, 0, on(5, '+1'), 0.5);
  // L5 the vocabulary
  const chipA = label('chipA', on(5, '+1'));
  const chipC = label('chipC', on(5, '−1#2'), on(6, 'Same'));
  const vocab = c('vocab');
  go(vocab, 1, on(5, 'entire'), 0.6);
  go(vocab, 0, on(6, 'Same'), 0.5);
  // L6–7 only the delta
  const fly = c('fly');
  go(fly, 1, on(6, 'delta'), 0.8);
  const asleep = c('asleep');
  go(asleep, 1, on(6, 'enters'), 0.8);
  go(asleep, 0, on(9, 'Zoom'), 0.5);
  const trip1 = c('trip1');
  go(trip1, 1, 44.85, 0.75);
  go(trip1, 2, 45.95, 0.75);
  go(trip1, 3, 47.2, 0.77);
  const pill1Out = c('pill1Out');
  go(pill1Out, 1, 48.3, 0.4);
  const pulse1 = c('pulse1');
  go(pulse1, 1, 48.0, 0.5, ease.linear);
  const zzz = label('zzz', on(7, 'sleep'), on(9, 'Zoom'));
  // L8 the measured run
  const sw = c('sw');
  go(sw, 1, 0, voice.duration, ease.linear);
  // L9–11 inside the join
  const zoom = c('zoom');
  go(zoom, 1, on(9, 'Zoom'), 1.3);
  go(zoom, 0, on(12, 'Now'), 1.2);
  const entries = c('entries');
  go(entries, 1, on(9, 'every'), 1.2, ease.linear);
  const keys = c('keys');
  go(keys, 1, on(9, 'indexed'), 0.4);
  go(keys, 0, on(9, 'indexed') + 1.2, 0.6);
  const squash = c('squash');
  go(squash, 1, on(9, 'consolidated'), 0.7);
  const bobIn = c('bobIn');
  go(bobIn, 1, on(10, '+1') - 0.2, 0.9);
  go(bobIn, 2, on(10, 'output'), 0.5);
  const lookup = c('lookup');
  go(lookup, 1, on(10, 'Ask'), 0.5);
  go(lookup, 0, on(10, 'output'), 0.5);
  const twoGlow = c('twoGlow');
  go(twoGlow, 1, on(10, 'two'), 0.4);
  go(twoGlow, 0, on(10, 'Nothing'), 0.6);
  const outs = c('outs');
  go(outs, 1, on(10, 'output'), 1.0, ease.linear);
  const past = label('past', on(11, 'Joins'), on(12, 'Now'));
  const noSign = c('noSign');
  go(noSign, 1, on(11, 're-scan'), 0.5);
  go(noSign, 0, on(12, 'Now'), 0.5);
  const memGlow = c('memGlow');
  go(memGlow, 1, on(11, 'remember'), 0.4);
  go(memGlow, 0, on(12, 'Now'), 0.6);
  // L12–13 the cancel
  const pill2 = label('pill2', on(12, 'alice'), undefined, 0.6);
  const trip2 = c('trip2');
  go(trip2, 1, 89.95, 0.78);
  go(trip2, 2, 91.2, 0.8);
  go(trip2, 3, 92.9, 0.8);
  const pill2Out = c('pill2Out');
  go(pill2Out, 1, on(13, 'count') + 0.3, 0.4);
  const pulse2 = c('pulse2');
  go(pulse2, 1, on(13, 'count') + 0.2, 0.6, ease.linear);
  const rails = c('rails');
  go(rails, 1, on(12, 'rails'), 0.5);
  go(rails, 0, on(13, 'count'), 0.6);
  const strike = c('strike');
  go(strike, 1, on(13, 'recompute') + 0.3, 0.5, ease.draw);
  // L14–15 time and the frontier
  const axis = label('axis', on(14, 'every'), undefined, 0.8);
  const stamps = label('stamps', on(14, 'timestamp'));
  const front = c('front');
  go(front, 1, on(14, 'frontier'), 0.4);
  const frontT = c('frontT', 1);
  go(frontT, 6.5, on(14, 'sweeps'), 3.3, ease.move);
  const sealed = label('sealed', on(15, 'Past'), undefined, 0.8);
  const lockDash = label('lockDash', on(15, 'trust'));

  const L = {
    flow: label('flow', on(0, 'dataflow'), voice.at(1)),
    ex0: label('ex0', on(0, 'live'), voice.at(1)),
    oneRow: label('oneRow', on(1, 'changes'), voice.at(2)),
    batch: label('batch', on(2, 'batch'), on(3, 'change')),
    tenM: label('tenM', on(2, 'Ten'), on(4, 'not')),
    exBatch: label('exBatch', on(2, 'Ten'), on(4, 'not')),
    minutes: label('minutes', on(3, 'running'), on(4, 'Differential')),
    changed: label('changed', on(3, 'change'), on(4, 'Differential')),
    effort: label('effort', on(3, 'effort'), on(4, 'Differential')),
    hdr: label('hdr', on(4, 'data#2'), on(5, '+1')),
    diffHdr: label('diffHdr', on(5, 'diff'), on(6, 'Same')),
    aLbl: label('aLbl', on(5, '+1'), on(6, 'Same')),
    cLbl: label('cLbl', on(5, '−1#2'), on(6, 'Same')),
    madeUp: label('madeUp', on(5, '+1'), on(6, 'Same')),
    back: label('back', on(6, 'Same'), 47.9),
    delta: label('delta', on(6, 'delta'), voice.at(8)),
    plus1: label('plus1', 48.5, on(9, 'Zoom')),
    sleepy: label('sleepy', on(7, '9,999,999'), on(9, 'Zoom')),
    us: label('us', on(8, 'Microseconds'), on(9, 'Zoom')),
    load: label('load', on(8, 'measured'), on(9, 'Zoom')),
    prop: label('prop', on(8, 'proportional'), on(9, 'Zoom')),
    arr: label('arr', on(9, 'arrangement'), on(11, 'remember') - 0.3),
    old: label('old', on(9, 'consolidated'), voice.at(10)),
    two: label('two', on(10, 'two#2'), on(12, 'Now')),
    plus2: label('plus2', 80.0, on(12, 'Now')),
    remember: label('remember', on(11, 'remember'), on(12, 'Now') + 0.6),
    cancel: label('cancel', on(12, 'cancels'), on(13, 'count')),
    railsLbl: label('railsLbl', on(12, 'rails'), on(13, 'count') + 0.4),
    minus1: label('minus1', on(13, 'down'), voice.at(15)),
    recompute: label('recompute', on(13, 'recompute'), voice.at(14)),
    justUpd: label('justUpd', on(13, 'subtraction'), voice.at(14)),
    frontLbl: label('frontLbl', on(14, 'frontier')),
    sealedLbl: label('sealedLbl', on(15, 'nothing')),
    exEnd: label('exEnd', voice.at(15) + 0.3),
  };
  return {
    tl,
    ch: {
      life, boxes, stream, countOn, count, drop, grow, scan, hand, timer, rowsFade, morph, tData, tTime, tDiff, triple, chipA, chipC, vocab,
      fly, asleep, trip1, pill1Out, pulse1, zzz, sw, zoom, entries, keys, squash, bobIn, lookup, twoGlow, outs, past, noSign, memGlow,
      pill2, trip2, pill2Out, pulse2, rails, strike, axis, stamps, front, frontT, sealed, lockDash, ...L,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

const pillW = (text: string, size: number) => text.length * size * 0.6 + 30;
function Pill({ x: x0, y, text, color, size = 24, opacity = 1, glow = 0 }: { x: number; y: number; text: string; color: string; size?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  let x = x0;
  const w = pillW(text, size);
  const h = size * 1.7;
  x = Math.max(40 + w / 2, Math.min(1240 - w / 2, x));
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 10} y={y - h / 2 - 10} width={w + 20} height={h + 20} rx={h / 2 + 10} fill={color} opacity={0.25 * glow} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={mix(color, '#0b1020', 0.72)} stroke={color} strokeWidth={3} />
      <text x={x} y={y + size * 0.36} fontSize={size} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={INK}>
        {text}
      </text>
    </g>
  );
}

type Rect = { x0: number; y0: number; x1: number; y1: number };
const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x0: lerp(a.x0, b.x0, u), y0: lerp(a.y0, b.y0, u), x1: lerp(a.x1, b.x1, u), y1: lerp(a.y1, b.y1, u) });

/** where each box sits: the zoom pushes the others aside and opens the join */
function boxGeom(i: number, z: number) {
  const zz = smooth(z);
  if (i === 2) return { x: BX[2], y: lerp(PY, ZOOM_JOIN.y, zz), w: lerp(BW, ZOOM_JOIN.w, zz), h: lerp(BH, ZOOM_JOIN.h, zz), op: 1 };
  if (i === 4) return { x: lerp(BX[4], ZOOM_DASH.x, zz), y: lerp(PY, ZOOM_DASH.y, zz), w: BW, h: BH, op: 1 };
  const dir = i < 2 ? -1 : 1;
  return { x: BX[i] + dir * 520 * zz, y: PY, w: BW, h: BH, op: 1 - zz };
}

function Icon({ i, x, y, op }: { i: number; x: number; y: number; op: number }) {
  if (op <= 0.01) return null;
  const s = { fill: 'none', stroke: SOFT, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (i === 1)
    return (
      <g opacity={op}>
        <circle cx={x - 34} cy={y} r={11} {...s} />
        <path d={`M${x - 14} ${y} H${x + 12} M${x + 4} ${y - 8} L${x + 13} ${y} L${x + 4} ${y + 8}`} {...s} />
        <rect x={x + 24} y={y - 11} width={22} height={22} rx={3} {...s} />
      </g>
    );
  if (i === 2)
    return (
      <g opacity={op}>
        <path d={`M${x - 28} ${y - 20} V${y + 20} L${x + 28} ${y - 20} V${y + 20} Z`} {...s} />
      </g>
    );
  if (i === 3)
    return (
      <g opacity={op}>
        <path d={`M${x + 20} ${y - 22} H${x - 20} L${x + 4} ${y} L${x - 20} ${y + 22} H${x + 20}`} {...s} />
      </g>
    );
  return null;
}

function Pipeline({ v }: { v: V }) {
  const z = v.zoom;
  const out: ReactElement[] = [];
  // pipes
  for (let i = 0; i < 4; i++) {
    const show = clamp01(v.boxes * 5 - i - 0.6) * (1 - smooth(z));
    if (show <= 0.01) continue;
    const xa = BX[i] + BW / 2 + 4;
    const xb = BX[i + 1] - BW / 2 - 8;
    const railGlow = v.rails;
    const col = mix(SLATE_LINE, LOST, railGlow);
    out.push(
      <g key={`p${i}`} opacity={show}>
        {railGlow > 0.01 && <line x1={xa} y1={PY} x2={xb} y2={PY} stroke={LOST} strokeWidth={18} opacity={0.25 * railGlow} />}
        <line x1={xa} y1={PY} x2={xb - 10} y2={PY} stroke={col} strokeWidth={6} strokeDasharray="10 8" strokeDashoffset={-v.life * 24} />
        <path d={`M${xb - 14} ${PY - 11} L${xb + 2} ${PY} L${xb - 14} ${PY + 11} Z`} fill={col} />
      </g>,
    );
    // orders streaming in (line 0)
    if (v.stream > 0.01)
      for (let k = 0; k < 2; k++) {
        const u = (v.life * 0.9 + k * 0.5 + i * 0.13) % 1;
        out.push(<circle key={`s${i}${k}`} cx={lerp(xa, xb, u)} cy={PY} r={7} fill={GOLD} opacity={v.stream * show * bump(u)} />);
      }
  }
  // the batch scan lights the boxes one after another
  const scanPhase = ((v.life - on(2, 'run')) / 1.6) % 1;
  BX.forEach((_, i) => {
    const show = clamp01(v.boxes * 5 - i);
    const g = boxGeom(i, z);
    const op = show * g.op;
    if (op <= 0.01) return;
    const near = (p: number) => clamp01(1 - Math.abs(p - i) * 1.6);
    const trip1Glow = v.trip1 > 0 && v.pill1Out < 1 ? near(v.trip1) : 0;
    const trip2Glow = v.pill2 > 0.5 && v.pill2Out < 1 ? near(v.trip2) : 0;
    const scanGlow = v.scan * near(scanPhase * 5 - 0.5);
    const pulseGlow = i === 4 ? bump(clamp01(v.pulse1 * 1.4 - 0.4)) + bump(clamp01(v.pulse2 * 1.4 - 0.4)) : 0;
    const glow = clamp01(Math.max(trip1Glow, trip2Glow, scanGlow, pulseGlow, i === 2 ? v.memGlow : 0));
    const edge = trip2Glow > 0.05 ? LOST : trip1Glow > 0.05 || i === 2 ? mix('#2dd4bf', GOLD, v.memGlow) : '#2dd4bf';
    const x0 = g.x - g.w / 2;
    const y0 = g.y - g.h / 2;
    out.push(
      <g key={`b${i}`} opacity={op}>
        {glow > 0.01 && <rect x={x0 - 12} y={y0 - 12} width={g.w + 24} height={g.h + 24} rx={26} fill={edge} opacity={0.18 * glow} />}
        <rect x={x0} y={y0} width={g.w} height={g.h} rx={18} fill={`url(#${ID}-box)`} stroke={mix(SLATE_LINE, edge, 0.5 + 0.5 * glow)} strokeWidth={3 + 2 * glow} />
        <Txt x={g.x} y={y0 + 40} size={i === 4 ? 28 : 30} anchor="middle" weight={800}>
          {NAMES[i]}
        </Txt>
        <Icon i={i} x={g.x} y={y0 + 88} op={i === 2 ? 1 - smooth(z) : 1} />
      </g>,
    );
  });
  return <g>{out}</g>;
}

/** the dashboard's number */
function Dash({ v }: { v: V }) {
  const g = boxGeom(4, v.zoom);
  const show = clamp01(v.boxes * 5 - 4);
  const n = Math.round(v.count);
  const op = v.countOn * show;
  const under = g.y + g.h / 2 + 42;
  const lx = g.x + g.w / 2;
  return (
    <g>
      <Txt x={g.x} y={g.y + 52} size={76} anchor="middle" weight={800} color={GOLD} opacity={op}>
        {String(n)}
      </Txt>
      {v.lockDash > 0.01 && (
        <g opacity={v.lockDash} transform={`translate(${g.x + g.w / 2 - 6} ${g.y - g.h / 2 + 6})`}>
          <rect x={-14} y={-4} width={28} height={22} rx={5} fill={RIGHT} />
          <path d="M-9 -4 v-6 a9 9 0 0 1 18 0 v6" fill="none" stroke={RIGHT} strokeWidth={4} />
        </g>
      )}
      <Txt x={lx} y={under} size={24} anchor="end" color={DIM} opacity={v.ex0}>
        matching orders (an example)
      </Txt>
      <Txt x={lx} y={under} size={26} anchor="end" color={SOFT} opacity={v.back}>
        back to 41
      </Txt>
      <Txt x={lx} y={under} size={26} anchor="end" color={RIGHT} family={mono} weight={700} opacity={v.plus1}>
        41 + 1 = 42
      </Txt>
      <Txt x={lx} y={under} size={26} anchor="end" color={RIGHT} family={mono} weight={700} opacity={v.plus2}>
        42 + 2 = 44
      </Txt>
      <Txt x={lx} y={under} size={26} anchor="end" color={LOST} family={mono} weight={700} opacity={v.minus1}>
        44 − 1 = 43
      </Txt>
      <Txt x={lx} y={under} size={24} anchor="end" color={DIM} opacity={v.exEnd}>
        an example
      </Txt>
    </g>
  );
}

/** the orders box's own rows, and the one new row */
function OrderRows({ v }: { v: V }) {
  const op = clamp01(v.boxes * 5) * (1 - smooth(v.zoom)) * (1 - v.grow);
  if (op <= 0.01) return null;
  const x0 = BX[0] - 60;
  const out: ReactElement[] = [];
  for (let k = 0; k < 4; k++) out.push(<rect key={k} x={x0} y={PY + 2 + k * 12} width={120} height={6} rx={3} fill={SLATE_LINE} />);
  if (v.drop > 0.01) {
    const y = lerp(PY - 120, PY - 10, smooth(v.drop));
    out.push(<rect key="a" x={x0} y={y} width={120} height={7} rx={3} fill={MSG} opacity={v.drop} />);
    if (v.drop > 0.9) out.push(<rect key="r" x={x0 - 8} y={y - 7} width={136} height={21} rx={10} fill="none" stroke={MSG} strokeWidth={3} />);
  }
  return <g opacity={op}>{out}</g>;
}

/** the whole table: grows out of the orders box for the batch run, comes back dark while the rest sleeps */
function Block({ v }: { v: V }) {
  const out: ReactElement[] = [];
  const batchOp = v.grow > 0.01 ? clamp01(v.grow * 3) * (1 - smooth(clamp01(v.morph * 1.4))) : 0;
  if (batchOp > 0.01) {
    const r = lerpRect(ORDERS_BOX, BLOCK, smooth(v.grow));
    const rows = 16;
    const h = (r.y1 - r.y0 - 24) / rows;
    const lines: ReactElement[] = [];
    for (let k = 1; k < rows; k++) lines.push(<rect key={k} x={r.x0 + 14} y={r.y0 + 12 + k * h + h * 0.3} width={r.x1 - r.x0 - 28} height={h * 0.4} rx={3} fill={SLATE_LINE} opacity={0.9} />);
    // the scan line sweeps the whole table again and again
    const phase = ((v.life - on(2, 'run')) / 1.6) % 1;
    const sx = lerp(r.x0 + 10, r.x1 - 10, phase);
    out.push(
      <g key="batch" opacity={batchOp}>
        <rect x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} rx={16} fill={SLATE} stroke={SLATE_LINE} strokeWidth={3} opacity={1 - v.rowsFade} />
        <g opacity={1 - v.rowsFade}>{lines}</g>
        {v.scan > 0.01 && (
          <g opacity={v.scan}>
            <rect x={r.x0 + 4} y={r.y0 + 4} width={Math.max(0, sx - r.x0 - 4)} height={r.y1 - r.y0 - 8} rx={12} fill={GOLD} opacity={0.12} />
            <line x1={sx} y1={r.y0 + 6} x2={sx} y2={r.y1 - 6} stroke={GOLD} strokeWidth={6} />
          </g>
        )}
      </g>,
    );
  }
  // the one changed row: on top of the table, then off to become the triple
  if (v.grow > 0.01 && v.morph < 1) {
    const r = lerpRect(ORDERS_BOX, BLOCK, smooth(v.grow));
    const rowH = (r.y1 - r.y0 - 24) / 16;
    const from: Rect = { x0: r.x0 + 14, y0: r.y0 + 12 + rowH * 0.2, x1: r.x1 - 14, y1: r.y0 + 12 + rowH * 0.8 };
    const to: Rect = { x0: 352, y0: 398, x1: 928, y1: 462 };
    const m = smooth(v.morph);
    const q = lerpRect(from, to, m);
    const op = clamp01(v.grow * 3) * (1 - smooth(clamp01((v.morph - 0.55) / 0.45)));
    out.push(
      <g key="alice" opacity={op}>
        <rect x={q.x0} y={q.y0} width={q.x1 - q.x0} height={q.y1 - q.y0} rx={Math.min(10, (q.y1 - q.y0) / 2)} fill={MSG} opacity={0.9 - 0.6 * m} />
        <rect x={q.x0 - 8} y={q.y0 - 7} width={q.x1 - q.x0 + 16} height={q.y1 - q.y0 + 14} rx={12} fill="none" stroke={MSG} strokeWidth={3} />
      </g>,
    );
  }
  // asleep: the other rows, dark
  if (v.asleep > 0.01) {
    const r = BLOCK;
    const rows = 16;
    const h = (r.y1 - r.y0 - 24) / rows;
    const lines: ReactElement[] = [];
    for (let k = 0; k < rows; k++) lines.push(<rect key={k} x={r.x0 + 14} y={r.y0 + 12 + k * h + h * 0.3} width={r.x1 - r.x0 - 28} height={h * 0.4} rx={3} fill="#2a3550" />);
    const zs: ReactElement[] = [];
    if (v.zzz > 0.01)
      for (let k = 0; k < 3; k++) {
        const u = (v.life * 0.35 + k / 3) % 1;
        const x = r.x1 - 70 + k * 18 + u * 20;
        const y = r.y0 + 60 - u * 70;
        const s = 10 + k * 5;
        zs.push(<path key={k} d={`M${x - s} ${y - s} H${x + s} L${x - s} ${y + s} H${x + s}`} fill="none" stroke={SOFT} strokeWidth={3.5} strokeLinejoin="round" opacity={v.zzz * bump(u)} />);
      }
    out.push(
      <g key="asleep" opacity={v.asleep}>
        <rect x={r.x0} y={r.y0} width={r.x1 - r.x0} height={r.y1 - r.y0} rx={16} fill="#0f1524" stroke="#2a3550" strokeWidth={3} />
        {lines}
        {zs}
      </g>,
    );
  }
  return <g>{out}</g>;
}

function BatchWords({ v }: { v: V }) {
  const tx = 340;
  const RX = 960;
  const angle = v.hand * 360;
  return (
    <g>
      <Txt x={tx} y={448} size={80} anchor="middle" weight={800} opacity={v.tenM}>
        10,000,000
      </Txt>
      <Txt x={tx} y={492} size={32} anchor="middle" weight={700} color={SOFT} opacity={v.tenM}>
        rows
        <tspan fontSize={22} fill={DIM} fontWeight={600} dx={14}>
          (an example)
        </tspan>
      </Txt>
      <Txt x={RX} y={350} size={32} anchor="middle" weight={800} color={GOLD} opacity={v.batch}>
        batch: run it all again
      </Txt>
      <Txt x={RX} y={350} size={30} anchor="middle" weight={800} color={MSG} opacity={v.changed}>
        1 row changed
      </Txt>
      <Txt x={RX} y={392} size={28} anchor="middle" weight={700} color={GOLD} opacity={v.effort}>
        the whole table redone
      </Txt>
      {v.timer > 0.01 && (
        <g opacity={v.timer}>
          <circle cx={830} cy={478} r={46} fill="#111a2c" stroke={GOLD} strokeWidth={5} />
          <rect x={822} y={420} width={16} height={10} rx={3} fill={GOLD} />
          <line x1={830} y1={478} x2={830 + 34 * Math.sin((angle * Math.PI) / 180)} y2={478 - 34 * Math.cos((angle * Math.PI) / 180)} stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
          <circle cx={830} cy={478} r={6} fill={GOLD} />
        </g>
      )}
      <Txt x={900} y={490} size={32} weight={800} color={GOLD} opacity={v.minutes}>
        every row, again
      </Txt>
    </g>
  );
}

function Triple({ v }: { v: V }) {
  if (v.triple <= 0.01 && v.hdr <= 0.01) return null;
  const size = 64;
  const lit = (u: number, col: string) => mix('#7d8aa3', col, u);
  return (
    <g>
      <g opacity={v.triple}>
        <text x={640} y={452} textAnchor="middle" fontSize={size} fontWeight={800} fontFamily={mono} fill={SOFT}>
          (<tspan fill={lit(v.tData, '#7dd3fc')}>(3, 1)</tspan>, <tspan fill={lit(v.tTime, GOLD)}>1</tspan>, <tspan fill={lit(v.tDiff, LOST)}>−1</tspan>)
        </text>
      </g>
      <Txt x={640} y={346} size={40} anchor="middle" weight={800} family={mono} color={DIM} opacity={v.hdr}>
        (
        <tspan fill="#7dd3fc">data</tspan>, <tspan fill={lit(v.tTime, GOLD)} fillOpacity={0.35 + 0.65 * v.tTime} strokeOpacity={v.tTime}>
          time
        </tspan>
        , <tspan fill={lit(v.tDiff, LOST)} fillOpacity={0.35 + 0.65 * v.tDiff} strokeOpacity={v.tDiff}>
          diff
        </tspan>
        )
      </Txt>
    </g>
  );
}

function Vocab({ v }: { v: V }) {
  const ax = 420;
  const cx = 860;
  const y = 430;
  // the +1 chip later flies up to become the delta
  const f = smooth(v.fly);
  const pa = { x: lerp(ax, BX[0], f), y: lerp(y, PILL_Y, f) };
  const showTrip = v.fly >= 1;
  const tripIdx = Math.max(0, Math.min(3, Math.floor(v.trip1 + 0.02)));
  const tripX = (() => {
    const i = Math.min(2, Math.floor(v.trip1));
    return lerp(BX[i], BX[i + 1], smooth(clamp01(v.trip1 - i)));
  })();
  const fr = v.vocab;
  return (
    <g>
      <Txt x={640} y={346} size={44} anchor="middle" weight={800} color={GOLD} opacity={v.diffHdr}>
        diff
      </Txt>
      {fr > 0.01 && (
        <rect x={210} y={372} width={860 * smooth(fr)} height={150} rx={22} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="12 8" opacity={fr} />
      )}
      {!showTrip && (
        <Pill x={pa.x} y={pa.y} text={TRIP1[0]} color={RIGHT} size={lerp(28, 24, f)} opacity={v.chipA * (v.fly > 0 ? 1 : 1)} />
      )}
      {showTrip && <Pill x={tripX} y={PILL_Y} text={TRIP1[tripIdx]} color={RIGHT} size={24} opacity={1 - v.pill1Out} glow={bump(clamp01(v.trip1 - Math.floor(v.trip1)))} />}
      <Pill x={cx} y={y} text="(carol, t=5, −1)" color={LOST} size={28} opacity={v.chipC} />
      <Txt x={ax} y={y + 62} size={28} anchor="middle" weight={800} color={RIGHT} opacity={v.aLbl}>
        +1 = appeared
      </Txt>
      <Txt x={cx} y={y + 62} size={28} anchor="middle" weight={800} color={LOST} opacity={v.cLbl}>
        −1 = went away
      </Txt>
      <Txt x={640} y={566} size={22} anchor="middle" color={DIM} opacity={v.madeUp}>
        made-up rows
      </Txt>
    </g>
  );
}

function DeltaWords({ v }: { v: V }) {
  const RX = 960;
  const tick = (cx: number, cy: number, turn: number) => (
    <g>
      <circle cx={cx} cy={cy} r={27} fill="#111a2c" stroke={RIGHT} strokeWidth={4} />
      <rect x={cx - 6} y={cy - 38} width={12} height={8} rx={2} fill={RIGHT} />
      <line x1={cx} y1={cy} x2={cx + 19 * Math.sin(turn)} y2={cy - 19 * Math.cos(turn)} stroke={RIGHT} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      <Txt x={RX} y={350} size={32} anchor="middle" weight={800} color={RIGHT} opacity={v.delta}>
        only the delta enters
      </Txt>
      <Txt x={340} y={420} size={26} anchor="middle" color={SOFT} family={mono} weight={700} opacity={v.sleepy}>
        10,000,000 − 1 =
      </Txt>
      <Txt x={340} y={482} size={64} anchor="middle" weight={800} color={SOFT} opacity={v.sleepy}>
        9,999,999
        <tspan x={340} dy={40} fontSize={28} fill={DIM}>
          rows asleep
        </tspan>
      </Txt>
      <Txt x={RX} y={344} size={22} anchor="middle" color={DIM} opacity={v.load}>
        README run: 10M nodes, 50M edges
      </Txt>
      {v.us > 0.01 && <g opacity={v.us}>{tick(724, 404, v.sw * 40)}</g>}
      <Txt x={770} y={420} size={44} weight={800} color={RIGHT} opacity={v.us}>
        ≈ 230 µs
        <tspan fontSize={24} fill={SOFT} dx={14} fontWeight={600}>
          one update
        </tspan>
      </Txt>
      {v.load > 0.01 && <g opacity={v.load}>{tick(724, 492, v.sw * 4)}</g>}
      <Txt x={770} y={508} size={44} weight={800} color={GOLD} opacity={v.load}>
        ≈ 15 s
        <tspan fontSize={24} fill={SOFT} dx={14} fontWeight={600}>
          first load
        </tspan>
      </Txt>
      <Txt x={RX} y={568} size={30} anchor="middle" weight={800} color={RIGHT} opacity={v.prop}>
        work grows with the change
      </Txt>
    </g>
  );
}

/** inside the join: the arrangement */
function Arrangement({ v }: { v: V }) {
  const z = clamp01(v.zoom * 1.4 - 0.4);
  if (z <= 0.01) return null;
  const out: ReactElement[] = [];
  let n = 0;
  const total = ENTRIES.reduce((a, e) => a + e.text.length, 0);
  ENTRIES.forEach((e, r) => {
    const y = ROW_Y[r];
    const bobHit = r === 1 ? v.lookup : 0;
    if (bobHit > 0.01) out.push(<rect key={`h${r}`} x={ZOOM_JOIN.x - ZOOM_JOIN.w / 2 + 14} y={y - 30} width={ZOOM_JOIN.w - 28} height={60} rx={12} fill={GOLD} opacity={0.14 * bobHit} />);
    out.push(
      <Txt key={`k${r}`} x={KEY_X} y={y + 10} size={30} weight={800} color={mix(INK, GOLD, Math.max(v.keys, bobHit))} opacity={clamp01(v.entries * 3 - r * 0.6)}>
        {e.key}
      </Txt>,
    );
    e.text.forEach((t, k) => {
      const show = clamp01(v.entries * (total + 1) - n);
      n++;
      if (show <= 0.01) return;
      // alice's history squashes into one entry
      const sq = r === 0 && k > 0 ? smooth(v.squash) : 0;
      const x = lerp(ENTRY_X + k * ENTRY_DX, ENTRY_X, sq);
      const op = show * (1 - sq);
      const label = r === 0 && k === 0 && v.squash > 0.5 ? 'EU +1' : t;
      const glow = r === 1 ? v.twoGlow : 0;
      const neg = t.includes('−');
      out.push(
        <g key={`e${r}${k}`} opacity={op}>
          {glow > 0.01 && <rect x={x - ENTRY_W / 2 - 8} y={y - 30} width={ENTRY_W + 16} height={60} rx={14} fill={GOLD} opacity={0.3 * glow} />}
          <rect x={x - ENTRY_W / 2} y={y - 22} width={ENTRY_W} height={44} rx={10} fill={mix(neg ? LOST : '#2dd4bf', '#0b1020', 0.7)} stroke={neg ? LOST : '#2dd4bf'} strokeWidth={2.5} />
          <text x={x} y={y + 8} fontSize={22} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={INK}>
            {label}
          </text>
        </g>,
      );
    });
  });
  // bob's +1 comes in from the left and asks the index
  const bob = v.bobIn;
  if (bob > 0.01 && bob < 2) {
    const u = smooth(Math.min(1, bob));
    const x = lerp(-120, 296, u);
    const op = bob <= 1 ? 1 : 1 - (bob - 1);
    out.push(<Pill key="bob" x={x} y={ROW_Y[1]} text="(bob, +1)" color={RIGHT} size={26} opacity={op} />);
    if (v.lookup > 0.01) {
      const xa = 386;
      const xb = lerp(xa, KEY_X - 10, smooth(v.lookup));
      out.push(
        <g key="look" opacity={Math.min(1, v.lookup * 2)}>
          <line x1={xa} y1={ROW_Y[1]} x2={xb - 6} y2={ROW_Y[1]} stroke={GOLD} strokeWidth={5} />
          <path d={`M${xb - 14} ${ROW_Y[1] - 9} L${xb + 2} ${ROW_Y[1]} L${xb - 14} ${ROW_Y[1] + 9} Z`} fill={GOLD} />
        </g>,
      );
    }
  }
  // two output deltas leave for the dashboard
  if (v.outs > 0.01 && v.outs < 1) {
    ['(bob ⋈ US, +1)', '(bob ⋈ UK, +1)'].forEach((t, k) => {
      const u = smooth(v.outs);
      const x = lerp(ENTRY_X + k * ENTRY_DX, ZOOM_DASH.x - 40, u);
      const y = lerp(ROW_Y[1] + (k ? 34 : -34), ZOOM_DASH.y + (k ? 20 : -20), u);
      out.push(<Pill key={`o${k}`} x={x} y={y} text={t} color={RIGHT} size={20} opacity={1 - clamp01((v.outs - 0.75) * 4)} />);
    });
  }
  return (
    <g opacity={z}>
      {out}
      <Txt x={640} y={128} size={30} anchor="middle" weight={800} color={SOFT} opacity={v.arr}>
        arrangement = indexed memory
      </Txt>
      <Txt x={640} y={128} size={38} anchor="middle" weight={800} color={GOLD} opacity={v.remember}>
        remember, don’t re-scan
      </Txt>
      <Txt x={640} y={540} size={24} anchor="middle" color={DIM} opacity={v.old}>
        old history is consolidated
      </Txt>
      <Txt x={640} y={540} size={26} anchor="middle" color={SOFT} opacity={v.two}>
        2 matches → 2 output updates
      </Txt>
    </g>
  );
}

function Past({ v }: { v: V }) {
  if (v.past <= 0.01) return null;
  const lines: ReactElement[] = [];
  for (let k = 0; k < 12; k++) lines.push(<rect key={k} x={86} y={218 + k * 19} width={248} height={8} rx={3} fill="#2a3550" />);
  const n = smooth(v.noSign);
  return (
    <g opacity={v.past}>
      <rect x={70} y={200} width={280} height={250} rx={16} fill="#0f1524" stroke="#2a3550" strokeWidth={3} />
      {lines}
      {n > 0.01 && (
        <g opacity={n}>
          <circle cx={210} cy={325} r={96} fill="none" stroke={LOST} strokeWidth={12} />
          <line x1={142} y1={257} x2={142 + 136 * n} y2={257 + 136 * n} stroke={LOST} strokeWidth={12} strokeLinecap="round" />
        </g>
      )}
      <Txt x={210} y={492} size={26} anchor="middle" color={DIM}>
        the past
      </Txt>
    </g>
  );
}

function Cancel({ v }: { v: V }) {
  if (v.pill2 <= 0.01) return null;
  const idx = Math.max(0, Math.min(3, Math.floor(v.trip2 + 0.02)));
  const i = Math.min(2, Math.floor(v.trip2));
  const x = lerp(BX[i], BX[i + 1], smooth(clamp01(v.trip2 - i)));
  const y = lerp(PILL_Y - 60, PILL_Y, smooth(v.pill2));
  return (
    <g>
      <Pill x={x} y={y} text={TRIP2[idx]} color={LOST} size={24} opacity={v.pill2 * (1 - v.pill2Out)} glow={bump(clamp01(v.trip2 - Math.floor(v.trip2)))} />
      <Txt x={BX[0]} y={300} size={30} anchor="middle" weight={800} color={LOST} opacity={v.cancel}>
        alice cancels
      </Txt>
      <Txt x={640} y={310} size={32} anchor="middle" weight={800} color={LOST} opacity={v.railsLbl}>
        same rails, only the sign changes
      </Txt>
    </g>
  );
}

/** a dot from count to dashboard as the number changes */
function Pulses({ v }: { v: V }) {
  const out: ReactElement[] = [];
  [
    { u: v.pulse1, c: RIGHT },
    { u: v.pulse2, c: LOST },
  ].forEach(({ u, c }, k) => {
    if (u <= 0.01 || u >= 0.99) return;
    const x = lerp(BX[3] + BW / 2, BX[4] - BW / 2, u);
    out.push(<circle key={k} cx={x} cy={PY} r={11} fill={c} />);
  });
  return <g>{out}</g>;
}

function Recompute({ v }: { v: V }) {
  const w = 300;
  return (
    <g>
      <Txt x={640} y={430} size={48} anchor="middle" weight={800} color={SOFT} opacity={v.recompute}>
        “recompute”
      </Txt>
      {v.strike > 0.01 && <line x1={640 - w / 2} y1={414} x2={640 - w / 2 + w * v.strike} y2={414} stroke={LOST} strokeWidth={7} strokeLinecap="round" opacity={v.recompute} />}
      <Txt x={640} y={492} size={30} anchor="middle" weight={700} color={RIGHT} opacity={v.justUpd}>
        subtraction is just another update
      </Txt>
    </g>
  );
}

function Frontier({ v }: { v: V }) {
  if (v.axis <= 0.01) return null;
  const fx = tX(v.frontT);
  const seal = v.sealed;
  return (
    <g opacity={v.axis}>
      {seal > 0.01 && <rect x={AX0 - 20} y={AXIS_Y - 28} width={Math.max(0, fx - AX0 + 20)} height={56} rx={14} fill={RIGHT} opacity={0.28 * seal} />}
      <line x1={AX0 - 20} y1={AXIS_Y} x2={AX1 + 20} y2={AXIS_Y} stroke={SLATE_LINE} strokeWidth={5} strokeLinecap="round" />
      {[1, 2, 3, 4, 5, 6, 7].map((t) => (
        <circle key={t} cx={tX(t)} cy={AXIS_Y} r={8} fill={tX(t) < fx && seal > 0.5 ? RIGHT : '#56688c'} />
      ))}
      <text fontSize={24} fontWeight={700} fontFamily={mono} fill={DIM} textAnchor="middle">
        {[1, 2, 3, 4, 5, 6, 7].map((t) => (
          <tspan key={t} x={tX(t)} y={AXIS_Y + 50}>{`t=${t}`}</tspan>
        ))}
      </text>
      <g opacity={v.stamps}>
        <Pill x={tX(4)} y={AXIS_Y - 58} text="alice +1" color={RIGHT} size={22} />
        <Pill x={tX(6)} y={AXIS_Y - 58} text="alice −1" color={LOST} size={22} />
      </g>
      {v.front > 0.01 && (
        <g opacity={v.front}>
          <rect x={fx - 10} y={AXIS_Y - 100} width={20} height={150} rx={10} fill={GOLD} opacity={0.18} />
          <line x1={fx} y1={AXIS_Y - 96} x2={fx} y2={AXIS_Y + 22} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
          {seal > 0.01 && (
            <g opacity={seal} transform={`translate(${fx - 34} ${AXIS_Y - 12})`}>
              <rect x={-13} y={-3} width={26} height={21} rx={5} fill={RIGHT} />
              <path d="M-8 -3 v-6 a8 8 0 0 1 16 0 v6" fill="none" stroke={RIGHT} strokeWidth={4} />
            </g>
          )}
        </g>
      )}
      <Txt x={fx} y={AXIS_Y - 112} size={28} anchor="middle" weight={800} color={GOLD} opacity={v.frontLbl}>
        frontier
      </Txt>
      <Txt x={500} y={316} size={32} anchor="middle" weight={800} color={RIGHT} opacity={v.sealedLbl}>
        sealed: nothing older can change
      </Txt>
    </g>
  );
}

function Opening({ v }: { v: V }) {
  return (
    <g>
      <Txt x={640} y={350} size={32} anchor="middle" weight={700} color={SOFT} opacity={v.flow}>
        dataflow = a pipeline of small steps
      </Txt>
      <Txt x={BX[0]} y={300} size={28} anchor="middle" weight={800} color={MSG} opacity={v.oneRow}>
        1 row changes
      </Txt>
    </g>
  );
}

export function Render({ s: state }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = state.get(scene.ch[k]);
  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-box`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c2a42" />
          <stop offset="1" stopColor="#111a2c" />
        </linearGradient>
      </defs>
      <Block v={v} />
      <Pipeline v={v} />
      <OrderRows v={v} />
      <Pulses v={v} />
      <Dash v={v} />
      <Opening v={v} />
      <BatchWords v={v} />
      <Triple v={v} />
      <Vocab v={v} />
      <DeltaWords v={v} />
      <Past v={v} />
      <Arrangement v={v} />
      <Cancel v={v} />
      <Recompute v={v} />
      <Frontier v={v} />
    </g>
  );
}
export const vizScene = () => scene;
