// The Long Game, chapter 1: one huge ring of 365 day ticks around the store; a marker walks it hour by hour, fog hides
// what lies ahead, one early listing sends a wake round the year, and the year closes on a single ledger.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Cues,
  DIM,
  FOG,
  GREEN,
  INK,
  Label,
  PURPLE,
  PURPLE_DEEP,
  PURPLE_HI,
  StoreDefs,
  StoreTile,
  TEAL,
  UI,
  clamp,
  fmt,
  hash,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'merchantbench-1';

// ───────────────────────── geometry ─────────────────────────
const CX = 640;
const CY = 292;
const R = 192; // middle of the ring
const TAU = Math.PI * 2;
const ang = (d: number) => (d / 365) * TAU;
const px = (d: number, r: number) => CX + r * Math.sin(ang(d));
const py = (d: number, r: number) => CY - r * Math.cos(ang(d));
const P = (d: number, r: number) => `${px(d, r).toFixed(1)},${py(d, r).toFixed(1)}`;

/** A clockwise arc along the ring from day d0 to day d1. */
function arc(d0: number, d1: number, r: number): string {
  const len = d1 - d0;
  if (len <= 0.01) return '';
  if (len >= 364.9) return `M${P(d0, r)} A${r},${r} 0 1 1 ${P(d0 + 182.5, r)} A${r},${r} 0 1 1 ${P(d0 + 364.9, r)}`;
  return `M${P(d0, r)} A${r},${r} 0 ${len > 182.5 ? 1 : 0} 1 ${P(d1, r)}`;
}
/** A filled band of the ring between two radii. */
function sector(d0: number, d1: number, r0: number, r1: number): string {
  const len = Math.min(d1 - d0, 364.9);
  if (len <= 0.01) return '';
  const big = len > 182.5 ? 1 : 0;
  const e = d0 + len;
  return `M${P(d0, r1)} A${r1},${r1} 0 ${big} 1 ${P(e, r1)} L${P(e, r0)} A${r0},${r0} 0 ${big} 0 ${P(d0, r0)} Z`;
}

// 365 day ticks, the first day of each month a little longer.
const MONTH_START = new Set([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]);
const TICK = Array.from({ length: 365 }, (_, i) => {
  const d = i + 0.5;
  const long = MONTH_START.has(i);
  return `M${P(d, long ? R - 21 : R - 12)}L${P(d, long ? R + 21 : R + 12)}`;
});
const ticks = (from: number, to: number) => TICK.slice(Math.max(0, Math.floor(from)), Math.max(0, Math.min(365, Math.ceil(to)))).join('');

// Fog: soft puffs scattered over the ring, and bigger ones drifting out to the left where the hidden things are named.
const PUFFS = Array.from({ length: 110 }, (_, i) => ({
  d: hash(i, 1) * 365,
  r: R - 38 + hash(i, 2) * 92,
  s: 12 + hash(i, 3) * 22,
  w: hash(i, 4),
}));
const OUTER_PUFFS = Array.from({ length: 26 }, (_, i) => ({
  x: 150 + hash(i, 5) * 290,
  y: 140 + hash(i, 6) * 300,
  s: 30 + hash(i, 7) * 40,
}));

// The wake of one early listing: three trails of real marks along the ring, growing as they go.
const LIST_DAY = 25;
const WAKE = [
  { key: 'orders', r: R + 27, color: AMBER, label: 'orders', at: 62 },
  { key: 'cash', r: R + 40, color: GREEN, label: 'cash', at: 99 },
  { key: 'rating', r: R + 53, color: PURPLE_HI, label: 'store rating', at: 126 },
] as const;
const WAKE_STEP = 5;
const WAKE_MARKS = Array.from({ length: Math.floor((365 - LIST_DAY) / WAKE_STEP) }, (_, i) => LIST_DAY + 4 + i * WAKE_STEP);

// Demand flowing in from all round the year, until it stops at the boundary.
const DEMAND_ANGLES = Array.from({ length: 16 }, (_, j) => j * (365 / 16) + 11);
const DEMAND_START = 42.2;
const DEMAND_STOP = voice.on(5, 'stops');
const DEMAND_PERIOD = 0.75;
const DEMAND_TRAVEL = 1.6;

// Orders already on their way when the year ends.
const OPEN_LAGS = [4, 10, 16, 22, 28];
const BOUNDARY_T = voice.on(5, 'boundary') - 0.2;
const LANDS = [voice.on(5, 'every'), voice.on(5, 'terminal'), voice.on(5, 'settlement') - 0.05, voice.on(5, 'lands'), voice.after(5, 'lands') + 0.15];
const OPEN_SPEED = 16; // days a second, after the boundary
const TURN_IN = 1.2;

// Points along the way that do not count.
const WINS = Array.from({ length: 24 }, (_, i) => (i + 0.5) * (365 / 24));

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // Line 0: the ring draws itself round the store; one purchase flashes and goes; the year fills.
  c.in('ring', 0.02, 1.4, ease.draw);
  c.in('store', 0.05, 0.6, ease.pop);
  c.in('purchase', voice.on(0, 'one') - 0.05, 0.35, ease.pop);
  c.out('purchase', voice.after(0, 'purchase') + 0.5, 0.5);
  c.in('oneStore', voice.on(0, 'one#2'), 0.5);
  c.in('pulse', voice.on(0, 'store'), 0.35);
  c.out('pulse', voice.on(0, 'store') + 0.5, 0.9);
  c.in('year', voice.on(0, 'for#2') - 0.1, 1.45, ease.move);
  c.in('days365', voice.on(0, 'simulated'), 0.5);

  // Line 1: the marker walks the whole year while the counter runs to 8,760.
  const walkStart = voice.on(1, 'one');
  const walkEnd = voice.after(1, 'sixty');
  c.out('oneStore', voice.at(1) - 0.4, 0.4);
  c.in('storeUp', voice.at(1) + 0.6, 0.9, ease.move);
  c.in('marker', walkStart - 0.15, 0.3);
  c.in('trail', walkStart, 0.3);
  c.out('trail', walkEnd, 0.4);
  const mday = c.ch('mday');
  tl.tween(mday, 365, { at: walkStart, dur: walkEnd - walkStart, ease: ease.linear });
  tl.set(mday, 0, walkEnd + 0.01);
  const count = c.ch('count');
  tl.tween(count, 8760, { at: walkStart, dur: walkEnd - walkStart, ease: ease.linear });
  c.in('counter', walkStart - 0.1, 0.3);
  c.in('stepHour', voice.on(1, 'hour'), 0.5);
  c.in('steps', voice.on(1, 'steps') - 0.1, 0.5);

  // Line 2: a lens opens on the first day: the world moves every hour, the agent gets a window every twelfth.
  c.in('lens', voice.at(2) - 0.1, 0.7, ease.move);
  c.in('rowDemand', voice.on(2, 'demand'), 0.45);
  c.in('rowSuppliers', voice.on(2, 'suppliers'), 0.45);
  c.in('rowOrders', voice.on(2, 'orders'), 0.45);
  c.in('rowAgent', voice.on(2, 'agent'), 0.45);
  const hour = c.ch('hour');
  tl.tween(hour, 24, { at: 18.0, dur: 6.2, ease: ease.linear });
  c.in('windowLabel', voice.on(2, 'decision'), 0.45);
  c.in('every12', voice.on(2, 'twelve'), 0.45);
  c.in('div', voice.on(2, 'twelve'), 0.7, ease.move);
  c.out('stepHour', voice.on(2, 'twelve'), 0.4);
  c.out('lens', voice.at(3) + 0.05, 0.55, ease.move);

  // Line 3: the marker moves into the year and fog lies over everything it has not reached.
  const intoYear = voice.at(3) + 0.02;
  tl.tween(mday, 120, { at: intoYear, dur: 1.35, ease: ease.move });
  tl.tween(mday, 136, { at: intoYear + 1.35, dur: 41.9 - intoYear - 1.35, ease: ease.linear });
  c.in('trail', intoYear, 0.2);
  c.out('trail', intoYear + 1.2, 0.3);
  c.in('fog', voice.on(3, 'partly') - 0.1, 1.0, ease.move);
  c.in('fogDemand', voice.on(3, 'future'), 0.5);
  c.in('fogRisks', voice.on(3, 'hidden'), 0.5);
  c.in('fogRecovery', voice.on(3, 'recovery'), 0.5);
  c.in('boundaryLabel', voice.on(3, 'observation'), 0.5);
  const fogOut = voice.end(3) + 0.35;
  c.out('fog', fogOut, 0.8);
  c.out('fogDemand', fogOut, 0.6);
  c.out('fogRisks', fogOut, 0.6);
  c.out('fogRecovery', fogOut, 0.6);
  c.out('boundaryLabel', fogOut, 0.6);
  c.out('counter', fogOut, 0.5);
  c.out('steps', fogOut, 0.5);
  c.out('every12', fogOut, 0.5);
  c.to('storeUp', 0, fogOut + 0.2, 1.0, ease.move);

  // Line 4: an early listing; its wake runs forward through orders, cash and store rating.
  c.out('days365', voice.at(4) - 0.3, 0.4);
  c.in('listing', voice.on(4, 'early'), 0.5, ease.pop);
  c.in('listingLabel', voice.on(4, 'early'), 0.5);
  c.in('wake', voice.on(4, 'changes'), 5.1, ease.linear);
  c.in('wakeOrders', voice.on(4, 'orders') - 0.05, 0.45);
  c.in('wakeCash', voice.on(4, 'cash') - 0.05, 0.45);
  c.in('wakeRating', voice.on(4, 'store') - 0.05, 0.45);
  c.in('actionPulse', voice.on(4, 'action') - 0.05, 0.3);
  c.out('actionPulse', voice.on(4, 'action') + 0.4, 0.7);
  const wakeOut = voice.end(4) + 0.35;
  c.out('wakeLabels', wakeOut, 0.5);
  c.set('wakeLabels', 1, 0);
  c.out('wakeShow', wakeOut, 0.7);
  c.set('wakeShow', 1, 0);
  c.out('listing', wakeOut, 0.5);
  c.out('listingLabel', wakeOut, 0.5);

  // Line 5: the marker reaches the year boundary; a gate closes; demand stops; open orders keep moving and land.
  tl.tween(mday, 365, { at: 41.9, dur: BOUNDARY_T - 41.9, ease: ease.move });
  c.in('trail', 41.9, 0.3);
  c.out('trail', BOUNDARY_T - 0.2, 0.3);
  c.in('demandFlow', DEMAND_START, 0.4);
  c.in('openOrders', 42.6, 0.5);
  c.in('gate', voice.on(5, 'boundary') - 0.05, 0.45, ease.pop);
  c.out('marker', voice.on(5, 'boundary'), 0.4);
  c.in('day365', voice.on(5, 'year'), 0.5);
  c.in('demandStops', voice.on(5, 'new'), 0.5);
  c.in('openLabel', voice.on(5, 'unresolved'), 0.5);
  c.in('ledger', voice.on(5, 'unresolved') - 0.3, 1.0, ease.move);
  c.in('settleLabel', voice.on(5, 'settlement'), 0.5);
  const l5out = voice.end(5) + 1.0;
  c.out('day365', l5out, 0.5);
  c.out('demandStops', l5out, 0.5);
  c.out('openLabel', l5out, 0.5);

  // Line 6: short wins light up and go grey; the ledger grows, shows net assets, and closes.
  c.in('wins', voice.on(6, 'streak') - 0.1, 0.6, ease.linear);
  c.in('winsDim', voice.after(6, 'wins') + 0.1, 0.6, ease.move);
  c.in('noPoints', voice.on(6, 'wins') + 0.1, 0.5);
  c.in('winsGone', voice.on(6, 'whole') - 0.2, 0.6, ease.move);
  c.out('noPoints', voice.on(6, 'whole') - 0.2, 0.5);
  c.out('settleLabel', voice.on(6, 'score') - 0.45, 0.4);
  c.in('grow', voice.on(6, 'terminal'), 0.9, ease.move);
  c.in('netAssets', voice.on(6, 'net'), 0.5);
  c.in('score', voice.on(6, 'score'), 0.5);
  c.in('close', voice.on(6, 'ledger'), 0.75, ease.move);

  // Line 7: the year lights once more and the early listing's wake runs all the way into the closed ledger.
  c.in('sweep', voice.on(7, 'long'), 1.8, ease.move);
  c.in('listing2', voice.on(7, 'long'), 0.5, ease.pop);
  c.in('wake2', voice.on(7, 'past') - 0.1, 1.4, ease.move);
  c.in('wakeIn', voice.on(7, 'past') + 1.1, 0.7, ease.move);
  return { tl, c, clock, mday, count, hour };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────
function Book({ x, y, s, close, glow, entries, title }: { x: number; y: number; s: number; close: number; glow: number; entries: number; title: number }) {
  if (s <= 0.01) return null;
  // the right half turns over the spine: its width goes 1 → 0 → -1; then the closed book slides to the centre
  const turn = Math.cos(close * Math.PI);
  const shut = smooth(span(close, 0.5, 1));
  const lines = [0, 1, 2, 3, 4];
  const ink = '#4b3a66';
  return (
    <g transform={`translate(${x + 43 * s * shut},${y}) scale(${s})`}>
      <circle cx={-43 * shut} cy={0} r={150} fill={`url(#${ID}-bookglow)`} opacity={0.5 + glow * 0.5} />
      {/* left half: back cover and page */}
      <rect x={-86} y={-58} width={88} height={116} rx={8} fill={PURPLE_DEEP} stroke={PURPLE_HI} strokeOpacity={0.6} strokeWidth={2} />
      <rect x={-80} y={-52} width={78} height={104} rx={4} fill="#efe8fb" />
      {lines.map((i) => (
        <rect key={`l${i}`} x={-70} y={-38 + i * 18} width={56} height={4} rx={2} fill="#6a5a86" opacity={0.6} />
      ))}
      {/* right half, turning */}
      <g transform={`scale(${turn},1)`}>
        {turn > 0 ? (
          <>
            <rect x={-2} y={-58} width={88} height={116} rx={8} fill={PURPLE_DEEP} stroke={PURPLE_HI} strokeOpacity={0.6} strokeWidth={2} />
            <rect x={2} y={-52} width={78} height={104} rx={4} fill="#f6f1ff" />
            {title < 0.01 &&
              lines.map((i) => {
                const on = clamp(entries - i);
                return (
                  <g key={`r${i}`}>
                    <rect x={12} y={-38 + i * 18} width={56} height={4} rx={2} fill="#6a5a86" opacity={0.5} />
                    {on > 0 && <rect x={12} y={-40 + i * 18} width={56 * on} height={8} rx={3} fill={GREEN} opacity={0.9} />}
                  </g>
                );
              })}
            {title > 0.01 && (
              <g opacity={title}>
                <text x={41} y={-16} textAnchor="middle" fontSize={18} fontWeight={800} fill={ink} fontFamily={UI}>net</text>
                <text x={41} y={6} textAnchor="middle" fontSize={18} fontWeight={800} fill={ink} fontFamily={UI}>assets</text>
                <rect x={14} y={24} width={54} height={14} rx={3} fill="none" stroke={ink} strokeWidth={1.5} strokeDasharray="3 3" />
              </g>
            )}
          </>
        ) : (
          <>
            <rect x={-2} y={-58} width={88} height={116} rx={8} fill={`url(#${ID}-cover)`} stroke={PURPLE_HI} strokeWidth={2} />
            <g transform="scale(-1,1)">
              <text x={-43} y={-8} textAnchor="middle" fontSize={18} fontWeight={800} fill="#ffffff" fontFamily={UI}>net</text>
              <text x={-43} y={14} textAnchor="middle" fontSize={18} fontWeight={800} fill="#ffffff" fontFamily={UI}>assets</text>
              <rect x={-68} y={-40} width={50} height={4} rx={2} fill={AMBER} opacity={0.9} />
              <rect x={-68} y={30} width={50} height={4} rx={2} fill={AMBER} opacity={0.9} />
            </g>
          </>
        )}
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (name: string) => s.get(scene.c.ch(name));
  const t = s.get(scene.clock);
  const mday = s.get(scene.mday);
  const count = s.get(scene.count);
  const hour = s.get(scene.hour);

  const ring = g('ring');
  const year = g('year');
  const fog = g('fog');
  const storeUp = smooth(g('storeUp'));
  const ledger = g('ledger');
  const grow = g('grow');
  const close = g('close');
  const sweep = g('sweep');
  const lens = g('lens');
  const div = g('div');

  const drawnTo = ring * 365;
  const litTo = year * 365;
  const shimmerDay = ((t / 18) * 365) % 365;

  // store tile and ledger share the centre
  const storeX = CX;
  const storeY = lerp(CY, 182, storeUp);
  const storeS = lerp(1, 0.62, storeUp) * (1 + 0.08 * g('pulse'));
  const storeOpacity = g('store') * (1 - smooth(span(ledger, 0, 0.6)));
  const bookS = smooth(span(ledger, 0.3, 1)) * lerp(1, 1.55, smooth(grow));
  const landed = LANDS.filter((l) => t >= l).length;

  // marker
  const markerOn = g('marker');
  const trail = g('trail');

  // demand particles
  const demand: { x: number; y: number; o: number }[] = [];
  if (g('demandFlow') > 0.01) {
    DEMAND_ANGLES.forEach((d, j) => {
      const off = (j * 0.37) % DEMAND_PERIOD;
      for (let k = 0; k < 6; k++) {
        const e = DEMAND_START + off + k * DEMAND_PERIOD;
        if (e > DEMAND_STOP) break;
        const u = (t - e) / DEMAND_TRAVEL;
        if (u < 0 || u > 1) continue;
        const r = lerp(312, 96, u);
        demand.push({ x: px(d + u * 6, r), y: py(d + u * 6, r), o: Math.sin(u * Math.PI) * g('demandFlow') });
      }
    });
  }

  // orders still open at the year boundary
  const open = OPEN_LAGS.map((lag, i) => {
    if (g('openOrders') <= 0.01) return null;
    const land = LANDS[i];
    if (t >= land) return null;
    const dayAt = (tt: number) => (tt < BOUNDARY_T ? mday - lag : 365 - lag + OPEN_SPEED * (tt - BOUNDARY_T));
    const turnAt = land - TURN_IN;
    if (t < turnAt) return { x: px(dayAt(t), R), y: py(dayAt(t), R), o: g('openOrders'), r: 8 };
    const u = smooth((t - turnAt) / TURN_IN);
    const d0 = 365 - lag + OPEN_SPEED * (turnAt - BOUNDARY_T);
    const d = d0 + 40 * u;
    const rr = lerp(R, 10, u);
    return { x: px(d, rr), y: py(d, rr), o: g('openOrders'), r: lerp(8, 5, u) };
  });

  // lens on the first day
  const LX0 = 200;
  const LX1 = 392;
  const hx = (h: number) => LX0 + ((h - 1) * (LX1 - LX0)) / 23;
  const rows = [
    { key: 'rowDemand', label: 'demand', y: 196, color: TEAL },
    { key: 'rowSuppliers', label: 'suppliers', y: 246, color: '#d6dde8' },
    { key: 'rowOrders', label: 'orders', y: 296, color: AMBER },
  ];
  const gateGlow = (h: number) => (hour >= h ? 0.45 + 0.55 * clamp(1 - (hour - h) / 3) : 0);

  // wake
  const wakeHead = LIST_DAY + 340 * g('wake');
  const wake2Head = LIST_DAY + 340 * g('wake2');
  const wakeShow = g('wakeShow');
  const wakeAlpha = (d: number) => {
    const a1 = d <= wakeHead ? wakeShow * (g('wake') > 0 ? 1 : 0) : 0;
    const a2 = d <= wake2Head && g('wake2') > 0 ? 1 : 0;
    return Math.max(a1, a2);
  };
  const listingOn = Math.max(g('listing'), g('listing2'));

  return (
    <g>
      <defs>
        <StoreDefs id={ID} />
        <radialGradient id={`${ID}-halo`}>
          <stop offset="0.55" stopColor={PURPLE} stopOpacity="0" />
          <stop offset="0.78" stopColor={PURPLE} stopOpacity="0.22" />
          <stop offset="1" stopColor={PURPLE} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ID}-fog`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={256}>
          <stop offset="0.55" stopColor={FOG} stopOpacity="0" />
          <stop offset="0.66" stopColor={FOG} stopOpacity="0.55" />
          <stop offset="0.75" stopColor="#a3abbb" stopOpacity="0.72" />
          <stop offset="0.88" stopColor={FOG} stopOpacity="0.45" />
          <stop offset="1" stopColor={FOG} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ID}-bookglow`}>
          <stop offset="0" stopColor={PURPLE} stopOpacity="0.4" />
          <stop offset="1" stopColor={PURPLE} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${ID}-cover`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8d62d4" />
          <stop offset="1" stopColor="#4a2a78" />
        </linearGradient>
      </defs>

      {/* halo and the body of the ring */}
      <circle cx={CX} cy={CY} r={300} fill={`url(#${ID}-halo)`} opacity={ring} />
      <path d={arc(0, drawnTo, R)} fill="none" stroke={PURPLE_DEEP} strokeOpacity={0.45} strokeWidth={36} />
      <path d={arc(0, drawnTo, R + 18)} fill="none" stroke={PURPLE_HI} strokeOpacity={0.35} strokeWidth={1.5} />
      <path d={arc(0, drawnTo, R - 18)} fill="none" stroke={PURPLE_HI} strokeOpacity={0.2} strokeWidth={1.2} />
      {ring > 0.99 && (
        <path d={arc(shimmerDay, shimmerDay + 46, R)} fill="none" stroke={PURPLE_HI} strokeOpacity={0.13} strokeWidth={34} strokeLinecap="round" />
      )}
      <path d={ticks(0, drawnTo)} stroke={PURPLE} strokeOpacity={0.6} strokeWidth={1.4} />
      {litTo > 0 && <path d={ticks(0, litTo)} stroke={PURPLE_HI} strokeOpacity={0.9} strokeWidth={1.6} />}
      {year > 0 && year < 1 && (
        <path d={arc(Math.max(0, litTo - 40), litTo, R)} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={30} />
      )}
      {sweep > 0 && sweep < 1 && (
        <path d={arc(Math.max(0, sweep * 365 - 60), sweep * 365, R)} fill="none" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={32} strokeLinecap="round" />
      )}

      {/* one clever purchase: a single flash on the ring */}
      {g('purchase') > 0.01 && (
        <g opacity={g('purchase')}>
          <circle cx={px(70, R)} cy={py(70, R)} r={34 * g('purchase')} fill={AMBER} opacity={0.25} />
          <circle cx={px(70, R)} cy={py(70, R)} r={11} fill={AMBER} />
          <Label x={px(70, R) + 40} y={py(70, R) + 10} anchor="start" color={AMBER} size={30}>
            one purchase
          </Label>
        </g>
      )}

      {/* fog over the part of the year not yet reached */}
      {fog > 0.01 && (
        <g opacity={fog}>
          <path d={sector(mday, 365, R - 52, R + 64)} fill={`url(#${ID}-fog)`} />
          {PUFFS.map((p, i) => {
            const d = p.d + Math.sin(t * 0.4 + p.w * 6) * 3;
            const vis = clamp((d - mday - 2) / 8);
            if (vis <= 0) return null;
            return <circle key={i} cx={px(d, p.r)} cy={py(d, p.r)} r={p.s * 1.3} fill="#b7bfcd" opacity={0.07 * vis} />;
          })}
          {OUTER_PUFFS.map((p, i) => (
            <circle key={`o${i}`} cx={p.x + Math.sin(t * 0.3 + i) * 8} cy={p.y} r={p.s * 1.2} fill="#9aa3b4" opacity={0.05} />
          ))}
          {/* observation boundary */}
          <line x1={px(mday, R - 52)} y1={py(mday, R - 52)} x2={px(mday, R + 72)} y2={py(mday, R + 72)} stroke="#ffffff" strokeWidth={9} strokeOpacity={0.18} strokeLinecap="round" />
          <line x1={px(mday, R - 52)} y1={py(mday, R - 52)} x2={px(mday, R + 72)} y2={py(mday, R + 72)} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      <Label x={420} y={186} anchor="end" size={32} color="#dfe5ee" italic weight={500} opacity={g('fogDemand')}>
        future demand
      </Label>
      <Label x={392} y={296} anchor="end" size={32} color="#dfe5ee" italic weight={500} opacity={g('fogRisks')}>
        hidden risks
      </Label>
      <Label x={432} y={406} anchor="end" size={32} color="#dfe5ee" italic weight={500} opacity={g('fogRecovery')}>
        recovery schedules
      </Label>
      <Label x={px(mday, R + 82) + 12} y={py(mday, R + 82) + 14} anchor="start" size={28} opacity={g('boundaryLabel')}>
        observation boundary
      </Label>

      {/* the wake of the early listing */}
      {WAKE.map((b, bi) => (
        <g key={b.key}>
          {WAKE_MARKS.map((d, i) => {
            const a = wakeAlpha(d);
            if (a <= 0) return null;
            const size = 1.5 + 4.2 * clamp((d - LIST_DAY) / 300);
            const x = px(d, b.r);
            const y = py(d, b.r);
            if (bi === 2)
              return <rect key={i} x={x - size} y={y - size} width={size * 2} height={size * 2} transform={`rotate(45 ${x} ${y})`} fill={b.color} opacity={0.9 * a} />;
            return <circle key={i} cx={x} cy={y} r={size} fill={b.color} opacity={0.9 * a} stroke={bi === 1 ? '#0b3b2a' : 'none'} strokeWidth={1} />;
          })}
        </g>
      ))}
      {WAKE.map((b) => {
        const key = b.key === 'orders' ? 'wakeOrders' : b.key === 'cash' ? 'wakeCash' : 'wakeRating';
        const o = Math.min(g(key), g('wakeLabels'));
        if (o <= 0.01) return null;
        const x0 = px(b.at, b.r + 8);
        const y0 = py(b.at, b.r + 8);
        const x1 = px(b.at, R + 96);
        const y1 = py(b.at, R + 96);
        return (
          <g key={`l${b.key}`} opacity={o}>
            <circle cx={px(b.at, b.r)} cy={py(b.at, b.r)} r={9} fill="none" stroke={b.color} strokeWidth={2.5} />
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={b.color} strokeWidth={2} />
            <Label x={x1 + 8} y={y1 + 10} anchor="start" color={b.color} size={30}>
              {b.label}
            </Label>
          </g>
        );
      })}
      {listingOn > 0.01 && (
        <g transform={`translate(${px(LIST_DAY, R)},${py(LIST_DAY, R)}) scale(${listingOn * (1 + 0.25 * g('actionPulse'))})`}>
          <circle r={30} fill={PURPLE_HI} opacity={0.18 + 0.3 * g('actionPulse')} />
          <rect x={-15} y={-15} width={30} height={30} rx={5} fill={PURPLE_HI} stroke="#ffffff" strokeWidth={2} />
          <rect x={-8} y={-6} width={16} height={4} rx={2} fill={PURPLE_DEEP} />
          <rect x={-8} y={2} width={10} height={4} rx={2} fill={PURPLE_DEEP} />
        </g>
      )}
      <Label x={px(LIST_DAY, R) + 34} y={py(LIST_DAY, R) - 14} anchor="start" size={30} color={PURPLE_HI} opacity={Math.max(g('listingLabel'), g('listing2'))}>
        early listing
      </Label>
      {/* the wake runs into the ledger at the end */}
      {g('wakeIn') > 0.01 && (
        <path
          d={`M${P(364, R + 40)} Q${CX + 30},${CY - 140} ${CX},${CY - 92}`}
          fill="none"
          stroke={PURPLE_HI}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray="420"
          strokeDashoffset={420 * (1 - g('wakeIn'))}
          opacity={0.9}
        />
      )}

      {/* short wins: dots along the year that do not count */}
      {g('wins') > 0.01 && g('winsGone') < 0.99 &&
        WINS.map((d, i) => {
          const on = stag(g('wins'), i, WINS.length);
          const dim = g('winsDim');
          const o = on * (1 - g('winsGone'));
          if (o <= 0.01) return null;
          return <circle key={i} cx={px(d, R)} cy={py(d, R)} r={lerp(8, 5, dim)} fill={mix(AMBER, '#5b6475', dim)} opacity={o} />;
        })}
      <Label x={880} y={302} anchor="start" size={28} color={DIM} opacity={g('noPoints')}>
        no points along the way
      </Label>

      {/* demand flowing in, open orders still moving */}
      {demand.map((p, i) => (
        <circle key={`d${i}`} cx={p.x} cy={p.y} r={5.5} fill={TEAL} opacity={p.o} />
      ))}
      {open.map((p, i) =>
        p ? (
          <g key={`o${i}`} opacity={p.o}>
            <circle cx={p.x} cy={p.y} r={p.r * 2} fill={AMBER} opacity={0.2} />
            <rect x={p.x - p.r} y={p.y - p.r} width={p.r * 2} height={p.r * 2} rx={2.5} fill={AMBER} />
          </g>
        ) : null,
      )}

      {/* the year boundary gate */}
      {g('gate') > 0.01 && (
        <g>
          <line x1={CX} y1={CY - R} x2={CX} y2={CY - R - 30 * g('gate')} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />
          <line x1={CX} y1={CY - R} x2={CX} y2={CY - R + 32 * g('gate')} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />
          <circle cx={CX} cy={CY - R} r={20} fill="#ffffff" opacity={0.15 * g('gate')} />
        </g>
      )}
      <Label x={470} y={100} anchor="end" size={38} weight={800} opacity={g('day365')}>
        day 365
      </Label>
      <Label x={470} y={136} anchor="end" size={28} color={TEAL} opacity={g('demandStops')}>
        new demand stops
      </Label>
      <Label x={848} y={96} anchor="start" size={28} color={AMBER} opacity={g('openLabel')}>
        open orders keep moving
      </Label>
      <Label x={848} y={128} anchor="start" size={22} color={DIM} opacity={g('openLabel')}>
        sketch, not real counts
      </Label>

      {/* the marker */}
      {markerOn > 0.01 && (
        <g opacity={markerOn}>
          {trail > 0.01 &&
            [0, 1, 2, 3, 4, 5].map((k) => {
              const len = 42 * trail;
              const a = Math.max(0, mday - len + (k * len) / 6);
              const b = Math.max(0, mday - len + ((k + 1) * len) / 6);
              return <path key={k} d={arc(a, b, R)} fill="none" stroke="#ffffff" strokeOpacity={0.07 + k * 0.07} strokeWidth={22} />;
            })}
          <line x1={px(mday, R - 26)} y1={py(mday, R - 26)} x2={px(mday, R + 27)} y2={py(mday, R + 27)} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
          <circle cx={px(mday, R)} cy={py(mday, R)} r={22} fill="#ffffff" opacity={0.18} />
          <circle cx={px(mday, R)} cy={py(mday, R)} r={9} fill="#ffffff" />
        </g>
      )}

      {/* lens on the first day */}
      {lens > 0.01 && (
        <g opacity={smooth(lens)}>
          <line x1={px(0.3, 236)} y1={py(0.3, 236)} x2={420} y2={134} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="5 6" />
          <g transform={`translate(${lerp(CX, 0, smooth(lens))},${lerp(CY - R, 0, smooth(lens))}) scale(${smooth(lens)})`}>
            <rect x={40} y={130} width={380} height={340} rx={18} fill="#0e1222" fillOpacity={0.82} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.5} />
            {rows.map((row) => {
              const ro = g(row.key);
              if (ro <= 0.01) return null;
              return (
                <g key={row.key} opacity={ro}>
                  <Label x={188} y={row.y + 9} anchor="end" size={26} color={row.color}>
                    {row.label}
                  </Label>
                  {Array.from({ length: 24 }, (_, i) => {
                    const h = i + 1;
                    const lit = hour >= h ? 1 : 0;
                    const flash = lit ? clamp(1 - (hour - h) / 1.2) : 0;
                    const hh = 16 + 10 * flash;
                    return <rect key={i} x={hx(h) - 2.6} y={row.y - hh / 2} width={5.2} height={hh} rx={2.6} fill={row.color} opacity={lit ? 0.6 + 0.4 * flash : 0.2} />;
                  })}
                </g>
              );
            })}
            {g('rowAgent') > 0.01 && (
              <g opacity={g('rowAgent')}>
                <Label x={188} y={384} anchor="end" size={26} color="#93c5fd">
                  agent
                </Label>
                <line x1={LX0} y1={375} x2={LX1} y2={375} stroke="#3b82f6" strokeOpacity={0.45} strokeWidth={3} />
              </g>
            )}
            {[12, 24].map((h) => {
              const gg = gateGlow(h) * g('rowAgent');
              return (
                <g key={h}>
                  <rect x={hx(h) - 6} y={174} width={12} height={212} rx={6} fill="none" stroke="#93c5fd" strokeOpacity={0.35 * g('rowAgent')} strokeWidth={1.5} />
                  {gg > 0 && <rect x={hx(h) - 6} y={174} width={12} height={212} rx={6} fill="#bfdbfe" opacity={gg} />}
                  {gg > 0 && <circle cx={hx(h)} cy={375} r={14} fill="#60a5fa" opacity={gg} stroke="#ffffff" strokeWidth={2} />}
                </g>
              );
            })}
            {hour > 0.8 && hour < 24.2 && <line x1={hx(Math.max(1, hour))} y1={170} x2={hx(Math.max(1, hour))} y2={392} stroke="#ffffff" strokeWidth={2} strokeOpacity={0.8} />}
            <Label x={hx(12)} y={164} size={24} color="#bfdbfe" opacity={g('windowLabel')}>
              decision window
            </Label>
            {g('every12') > 0.01 && (
              <g opacity={g('every12')}>
                <path d={`M${hx(12)},404 v10 H${hx(24)} v-10`} fill="none" stroke="#bfdbfe" strokeWidth={2} />
                <Label x={(hx(12) + hx(24)) / 2} y={446} size={26} color="#bfdbfe">
                  12 hours
                </Label>
              </g>
            )}
          </g>
        </g>
      )}

      {/* the store, then the ledger */}
      <StoreTile id={ID} x={storeX} y={storeY} s={storeS} opacity={storeOpacity} glow={g('pulse')} />
      <Label x={CX} y={CY + 108} size={32} weight={700} color={PURPLE_HI} opacity={g('oneStore') * storeOpacity}>
        one store
      </Label>
      <Book x={CX} y={CY} s={bookS} close={close} glow={0.5 + 0.5 * Math.sin(t * 1.3)} entries={landed} title={g('netAssets')} />
      <Label x={CX} y={CY + 96} size={26} color={GREEN} opacity={g('settleLabel')}>
        settlements land
      </Label>
      <Label x={CX} y={CY + 58 * bookS + 40} size={30} weight={700} color={PURPLE_HI} opacity={g('score')}>
        score
      </Label>

      {/* numbers inside the ring */}
      {g('counter') > 0.01 && (
        <g opacity={g('counter')}>
          <Label
            x={lerp(779, 622, smooth(div))}
            y={lerp(CY + 36, CY - 35, smooth(div))}
            anchor="end"
            size={lerp(96, 34, smooth(div))}
            weight={800}
          >
            {fmt(count)}
          </Label>
          <Label x={632} y={CY - 35} anchor="start" size={34} weight={800} opacity={smooth(span(div, 0.4, 1))}>
            ÷ 12 =
          </Label>
          <Label x={CX} y={CY + 63} size={96} weight={800} color={PURPLE_HI} opacity={smooth(span(div, 0.3, 1))}>
            730
          </Label>
        </g>
      )}
      <Label x={CX} y={CY + 78} size={30} color={DIM} opacity={g('steps') * (1 - smooth(div))}>
        steps
      </Label>
      <Label x={CX} y={CY + 104} size={28} color={DIM} opacity={g('counter') * smooth(span(div, 0.3, 1))}>
        windows
      </Label>
      <Label x={CX} y={CY + 120} size={26} color={DIM} opacity={g('stepHour')}>
        1 step = 1 hour
      </Label>
      <Label x={880} y={306} anchor="start" size={40} weight={800} color={PURPLE_HI} opacity={g('days365')}>
        365 days
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
