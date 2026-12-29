// Scaling to Millions, chapter 4: a day of traffic as one big curve, with the fleet beside it lighting up and going
// dark to follow it; then a queue and workers for the slow jobs, the database's ways out when writes strain it, and
// the whole journey from one box to a city.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  DB_HI,
  DIM,
  Defs,
  Drum,
  FILES,
  GOOD,
  INK,
  Label,
  Meter,
  READ,
  REQ,
  ReqDot,
  Room,
  WARN,
  WEB,
  WEB_HI,
  WebServer,
  WriteDot,
  Check,
  Person,
  clamp,
  hash,
  lerp,
  polyD,
  roomGeom,
  smooth,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-scaling-aws-4';
const CACHE_C = '#5eead4';

// ---------------------------------------------------------------------------------------------------------------
// The day: an example curve, midnight to midnight (from the plan).
// ---------------------------------------------------------------------------------------------------------------
const dayLoad = (t: number): number => 0.14 + 0.86 * Math.exp(-(((t - 0.55) * 4.2) ** 2));
const PLOT = { x0: 110, x1: 820, base: 400, top: 136 };
const X = (t: number) => lerp(PLOT.x0, PLOT.x1, t);
const Y = (v: number) => lerp(PLOT.base, PLOT.top, v);
const N = 160;
const CURVE: Pt[] = Array.from({ length: N + 1 }, (_, i) => ({ x: X(i / N), y: Y(dayLoad(i / N)) }));
const MIN_I = 2;
const MAX_I = 8;
const capAt = (t: number) => Math.max(MIN_I, Math.ceil(dayLoad(t) * MAX_I - 0.05));
const BILL: Pt[] = (() => {
  const pts: Pt[] = [];
  let prev = capAt(0);
  pts.push({ x: X(0), y: Y(prev / MAX_I) });
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const c = capAt(t);
    if (c !== prev) {
      pts.push({ x: X(t), y: Y(prev / MAX_I) });
      pts.push({ x: X(t), y: Y(c / MAX_I) });
      prev = c;
    }
  }
  pts.push({ x: X(1), y: Y(prev / MAX_I) });
  return pts;
})();

// the fleet: two groups (web, app), each two zones × four columns. Rank r lights zone r%2, column r>>1.
const FLEET = { x0: 924, colW: 72, slotW: 58, slotH: 34 };
const GROUP_Y = [
  [190, 234],
  [344, 388],
];
const slotPos = (g: number, r: number): Pt => ({ x: FLEET.x0 + (r >> 1) * FLEET.colW + FLEET.slotW / 2, y: GROUP_Y[g][r % 2] });

// the queue scene
const Q = { user: { x: 118, y: 372 }, web: { x: 300, y: 400 }, x0: 400, x1: 840, y: 318, h: 92, worker: [{ x: 948, y: 262 }, { x: 948, y: 424 }], thumbs: 1112 };
// the database scene
const DBC = { x: 640, y: 440 };
const DBTOP = { x: 640, y: 214 };
const EXITS = [330, 640, 950];

// the city at the end
const CITY = Array.from({ length: 17 }, (_, i) => {
  const x = 150 + i * 61;
  const mid = Math.abs(i - 8) / 8;
  const floors = Math.max(2, Math.round(7 - mid * 4 + (hash(i + 4) - 0.5) * 3));
  const kind = i % 5 === 2 ? 'drum' : 'tower';
  return { x, floors, kind, delay: mid * 0.6 + hash(i) * 0.2 };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const show = (name: string, at: number, out?: number, din = 0.5, dout = 0.5) => {
    const ch = tl.channel(name, 0);
    tl.tween(ch, 1, { at, dur: din, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: dout, ease: ease.move });
    return ch;
  };

  // line 0: the axis, the curve, the flat peak
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 1, { at: 0, dur: 1.4, ease: ease.draw });
  const ticks = show('ticks', voice.on(0, 'time') - 0.1);
  const sun = tl.channel('sun', 0);
  tl.tween(sun, 1, { at: 0.2, dur: voice.on(0, 'Traffic') - 0.4, ease: ease.linear });
  const curve = tl.channel('curve', 0);
  tl.tween(curve, 0.62, { at: voice.on(0, 'Traffic') - 0.1, dur: 2.2, ease: ease.move });
  tl.tween(curve, 1, { at: voice.on(0, 'collapses') - 0.1, dur: 1.0, ease: ease.move });
  const curveLab = show('curveLab', voice.on(0, 'Traffic'), voice.end(1) + 0.4);
  const peak = tl.channel('peak', 0);
  tl.tween(peak, 1, { at: voice.on(0, 'paying') - 0.1, dur: 1.0, ease: ease.draw });
  const peakLab = show('peakLab', voice.on(0, 'paying') - 0.1, voice.end(0) + 0.5);

  // line 1: the fleet, groups, zones, min and max
  const fleet = show('fleet', voice.on(1, 'web servers') - 0.1, undefined, 0.7);
  const asg = show('asg', voice.on(1, 'autoscaling') - 0.1, undefined, 0.6);
  const groups = show('groups', voice.on(1, 'one group') - 0.1, undefined, 0.7);
  const zones = show('zones', voice.on(1, 'availability') - 0.1, undefined, 0.7);
  const zoneLab = show('zoneLab', voice.on(1, 'availability') - 0.1, voice.on(1, 'minimum') - 0.2);
  const capM = tl.channel('capM', MAX_I);
  tl.tween(capM, MIN_I, { at: voice.on(1, 'minimum'), dur: 0.7, ease: ease.move });
  tl.tween(capM, MAX_I, { at: voice.on(1, 'maximum'), dur: 0.8, ease: ease.move });
  const minLab = show('minLab', voice.on(1, 'minimum') - 0.05, voice.end(1) + 0.4);
  const maxLab = show('maxLab', voice.on(1, 'maximum') - 0.05, voice.end(1) + 0.4);

  // line 2: the morning; alarms; new instances
  const dayT = tl.channel('dayT', 0.2);
  const marker = show('marker', voice.at(2), voice.end(3) + 0.4, 0.6);
  tl.tween(capM, MIN_I, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(dayT, 0.32, { at: voice.on(2, 'morning'), dur: 5.6, ease: ease.move });
  tl.tween(dayT, 0.55, { at: voice.on(2, 'new instances') - 0.1, dur: 2.8, ease: ease.move });
  const follow = tl.channel('follow', 0);
  tl.tween(follow, 1, { at: voice.on(2, 'new instances'), dur: 0.8, ease: ease.move });
  const meters = show('meters', voice.on(2, 'monitoring') - 0.1, voice.end(2) + 0.4);
  const cpuLab = show('cpuLab', voice.on(2, 'processor') - 0.1, voice.end(2) + 0.4);
  const latLab = show('latLab', voice.on(2, 'latency') - 0.1, voice.end(2) + 0.4);
  const bell = show('bell', voice.on(2, 'fire') - 0.05, voice.end(2) + 0.4, 0.3);

  // line 3: evening; the fleet exhales; the bill follows the curve; warm-up
  tl.tween(dayT, 0.95, { at: voice.on(3, 'America') - 0.1, dur: 4.6, ease: ease.move });
  const offLab = show('offLab', voice.on(3, 'Idle') - 0.1, voice.on(3, 'honest') - 0.1);
  tl.tween(peak, 0, { at: voice.on(3, 'bill') - 0.1, dur: 0.8, ease: ease.move });
  const bill = tl.channel('bill', 0);
  tl.tween(bill, 1, { at: voice.on(3, 'bill') - 0.1, dur: 1.4, ease: ease.draw });
  const billLab = show('billLab', voice.on(3, 'bill') - 0.1, voice.end(3) + 0.4);
  const warm = tl.channel('warm', 0);
  tl.tween(warm, 1, { at: voice.on(3, 'new instance'), dur: 1.8, ease: ease.linear });
  const warmLab = show('warmLab', voice.on(3, 'new instance') - 0.1, voice.end(3) + 0.4);

  // line 4: the day slides away; the queue
  const dayOut = tl.channel('dayOut', 0);
  tl.tween(dayOut, 1, { at: voice.on(4, 'Anything') - 0.7, dur: 1.1, ease: ease.move });
  const qScene = show('qScene', voice.on(4, 'Anything') - 0.4, voice.end(4) + 0.4, 0.8, 0.6);
  const syncP = tl.channel('syncP', 0);
  tl.tween(syncP, 1, { at: voice.on(4, 'Anything') - 0.1, dur: 2.3, ease: ease.linear });
  const syncOut = tl.channel('syncOut', 0);
  tl.tween(syncOut, 1, { at: voice.on(4, 'moves behind') - 0.1, dur: 0.6, ease: ease.move });
  const pipe = tl.channel('pipe', 0);
  tl.tween(pipe, 1, { at: voice.on(4, 'moves behind') - 0.1, dur: 1.0, ease: ease.draw });
  const queueLab = show('queueLab', voice.on(4, 'queue') - 0.1, voice.end(4) + 0.4);
  const photo = tl.channel('photo', 0);
  tl.tween(photo, 1, { at: voice.on(4, 'Upload') - 0.1, dur: 0.8, ease: ease.move });
  const uploadLab = show('uploadLab', voice.on(4, 'Upload') - 0.1, voice.end(4) + 0.4);
  const task = tl.channel('task', 0);
  tl.tween(task, 1, { at: voice.on(4, 'thumbnails') - 0.3, dur: 2.4, ease: ease.linear });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 1, { at: voice.on(4, 'thumbnails') - 0.3, dur: 0.8, ease: ease.move });
  const workers = show('workers', voice.on(4, 'workers') - 0.5, voice.end(4) + 0.4);
  const thumbs = tl.channel('thumbs', 0);
  tl.tween(thumbs, 1, { at: voice.on(4, 'workers') + 0.2, dur: 0.9, ease: ease.pop });
  const homeLab = show('homeLab', voice.on(4, 'response') - 0.1, voice.end(4) + 0.4);
  const qFlow = tl.channel('qFlow', 0);
  tl.tween(qFlow, 1, { at: voice.on(4, 'queue') + 0.6, dur: 1.0, ease: ease.enter });

  // line 5: the database again; warehouse, cache, writes, three exits
  const db = show('db', voice.at(5) - 0.2, undefined, 0.8);
  const wh = tl.channel('wh', 0);
  tl.tween(wh, 1, { at: voice.on(5, 'analysis') - 0.1, dur: 1.3, ease: ease.move });
  const whLab = show('whLab', voice.on(5, 'data warehouse') - 0.1, voice.on(5, 'reach') - 0.2);
  const cache = show('cache', voice.on(5, 'keep') - 0.1, voice.on(5, 'reach') - 0.2, 0.6);
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(5, 'growing'), dur: 1.6, ease: ease.move });
  const writes = tl.channel('writes', 0);
  tl.tween(writes, 1, { at: voice.on(5, 'writes') - 0.1, dur: 0.8, ease: ease.enter });
  const strain = tl.channel('strain', 0);
  tl.tween(strain, 1, { at: voice.on(5, 'strain') - 0.1, dur: 0.8, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(5, 'reach') - 0.1, dur: 0.9, ease: ease.move });
  const ex1 = show('ex1', voice.on(5, 'federation') - 0.1, undefined, 0.7);
  const ex2 = show('ex2', voice.on(5, 'sharding') - 0.1, undefined, 0.7);
  const ex3 = show('ex3', voice.on(5, 'NoSQL') - 0.1, undefined, 0.7);
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(5, 'sharding') + 0.3, dur: 0.8, ease: ease.move });
  const dbOut = tl.channel('dbOut', 0);
  tl.tween(dbOut, 1, { at: voice.end(5) + 0.3, dur: 0.8, ease: ease.move });

  // line 6: one box, three gifts, a city
  const box = show('box', voice.on(6, 'one box') - 0.15, undefined, 0.7);
  const measure = show('measure', voice.on(6, 'measure') - 0.1, voice.on(6, 'its own machine') - 0.1);
  const sat = tl.channel('sat', 0);
  tl.tween(sat, 1, { at: voice.on(6, 'saturates') - 0.3, dur: 0.6, ease: ease.enter });
  const g1 = tl.channel('g1', 0);
  tl.tween(g1, 1, { at: voice.on(6, 'its own machine') - 0.05, dur: 0.9, ease: ease.move });
  const g2 = tl.channel('g2', 0);
  tl.tween(g2, 1, { at: voice.on(6, 'its own copies') - 0.05, dur: 0.8, ease: ease.move });
  const g3 = tl.channel('g3', 0);
  tl.tween(g3, 1, { at: voice.on(6, 'its own queue') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(sat, 0, { at: voice.on(6, 'its own machine') + 0.4, dur: 0.6, ease: ease.move });
  const city = tl.channel('city', 0);
  tl.tween(city, 1, { at: voice.on(6, 'That is') - 0.1, dur: 2.2, ease: ease.move });
  const title = show('title', voice.on(6, 'one box#2') - 0.1, undefined, 0.6);
  const loop = show('loop', voice.on(6, 'city') - 0.1, undefined, 0.6);

  return {
    tl,
    life,
    axis,
    ticks,
    sun,
    curve,
    curveLab,
    peak,
    peakLab,
    fleet,
    asg,
    groups,
    zones,
    zoneLab,
    capM,
    minLab,
    maxLab,
    dayT,
    marker,
    follow,
    meters,
    cpuLab,
    latLab,
    bell,
    offLab,
    bill,
    billLab,
    warm,
    warmLab,
    dayOut,
    qScene,
    syncP,
    syncOut,
    pipe,
    queueLab,
    photo,
    uploadLab,
    task,
    tick,
    workers,
    thumbs,
    homeLab,
    qFlow,
    db,
    wh,
    whLab,
    cache,
    grow,
    writes,
    strain,
    lift,
    ex1,
    ex2,
    ex3,
    cut,
    dbOut,
    box,
    measure,
    sat,
    g1,
    g2,
    g3,
    city,
    title,
    loop,
  };
}
const scene = buildScene();
const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });

function MiniServer({ x, y, w, h, lit, warm = -1, zone }: { x: number; y: number; w: number; h: number; lit: number; warm?: number; zone: number }) {
  const on = clamp(lit);
  const fill = on > 0.01 ? `rgba(74,163,255,${0.25 + 0.75 * on})` : 'none';
  return (
    <g>
      {on > 0.5 && <rect x={x - w / 2 - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={10} fill={WEB} opacity={0.12 * on} />}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill={fill} stroke={on > 0.5 ? WEB_HI : zone ? '#4f7a6c' : '#4a5a86'} strokeWidth={on > 0.5 ? 2 : 1.5} strokeDasharray={on > 0.5 ? undefined : '4 4'} />
      {on > 0.3 && (
        <g opacity={on}>
          <rect x={x - w / 2 + 8} y={y - 6} width={w * 0.45} height={4} rx={2} fill="#0d1a30" opacity={0.6} />
          <rect x={x - w / 2 + 8} y={y + 3} width={w * 0.3} height={4} rx={2} fill="#0d1a30" opacity={0.6} />
          <circle cx={x + w / 2 - 9} cy={y} r={3.5} fill={warm >= 0 && warm < 1 ? WARN : GOOD} />
        </g>
      )}
      {warm >= 0 && warm < 1 && (
        <circle
          cx={x}
          cy={y}
          r={w * 0.62}
          fill="none"
          stroke={WARN}
          strokeWidth={4}
          pathLength={1}
          strokeDasharray={`${warm} 1`}
          transform={`rotate(-90 ${x} ${y})`}
        />
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (ch: { key: string }) => s.get(ch as never) as number;
  const S = scene;
  const life = n(S.life);
  const dayOut = n(S.dayOut);
  const labels: ReactNode[] = [];
  const add = (key: string, o: number, node: ReactNode) => {
    if (o > 0.01) labels.push(<g key={key} opacity={o}>{node}</g>);
  };

  // =============================================================================================================
  // The day (lines 0–3)
  // =============================================================================================================
  let dayNode: ReactNode = null;
  if (dayOut < 0.999) {
    const axis = n(S.axis);
    const curveU = n(S.curve);
    const peak = n(S.peak);
    const bill = n(S.bill);
    const dayT = n(S.dayT);
    const marker = n(S.marker);
    const follow = n(S.follow);
    const fleetU = n(S.fleet);
    const groupsU = n(S.groups);
    const zonesU = n(S.zones);
    const asgU = n(S.asg);
    const warm = n(S.warm);
    const k = Math.round(curveU * N);
    const shown = CURVE.slice(0, k + 1);
    const load = dayLoad(dayT);
    const capFollow = Math.max(MIN_I, load * MAX_I);
    const cap = lerp(n(S.capM), capFollow, follow);
    const capNow = Math.max(MIN_I, Math.min(MAX_I, cap));
    const cpu = clamp((0.5 * load) / (Math.max(MIN_I, Math.round(capNow)) / MAX_I));

    // traffic particles rising under the drawn curve, so the day is alive
    const parts: ReactNode[] = [];
    if (curveU > 0.05) {
      for (let i = 0; i < 46; i++) {
        const t = hash(i * 3 + 1) * curveU;
        const ph = (life * (0.12 + hash(i) * 0.1) + hash(i + 9)) % 1;
        const y = lerp(PLOT.base - 4, Y(dayLoad(t)) + 6, ph);
        parts.push(<circle key={i} cx={X(t)} cy={y} r={2.6} fill={WEB_HI} opacity={0.55 * Math.sin(Math.PI * ph)} />);
      }
    }
    const area = shown.length > 1 ? `${polyD(shown)}L${shown[shown.length - 1].x},${PLOT.base}L${PLOT.x0},${PLOT.base}Z` : '';
    const peakY = Y(1);
    const peakW = (PLOT.x1 - PLOT.x0) * peak;

    // the fleet
    const fleetNodes: ReactNode[] = [];
    if (fleetU > 0.01) {
      for (let g = 0; g < 2; g++) {
        const gu = g === 0 ? fleetU : groupsU;
        if (gu <= 0.01) continue;
        for (let r = 0; r < MAX_I; r++) {
          const p = slotPos(g, r);
          let lit = clamp(capNow - r);
          let w = -1;
          if (warm > 0 && warm < 1 && g === 0 && r === 2) {
            lit = 1;
            w = warm;
          }
          fleetNodes.push(
            <g key={`s${g}${r}`} opacity={gu} transform={`translate(${(1 - gu) * 30},0)`}>
              <MiniServer x={p.x} y={p.y} w={FLEET.slotW} h={FLEET.slotH} lit={lit} warm={w} zone={r % 2} />
            </g>,
          );
        }
      }
    }
    const zoneBands =
      zonesU > 0.01
        ? [0, 1].map((z) =>
            [0, 1].map((g) => (
              <rect
                key={`zb${z}${g}`}
                x={FLEET.x0 - 10}
                y={GROUP_Y[g][z] - FLEET.slotH / 2 - 4}
                width={FLEET.colW * 4 + 6}
                height={FLEET.slotH + 8}
                rx={8}
                fill={z ? '#5fe0b0' : '#7aa2ff'}
                opacity={0.14 * zonesU}
              />
            )),
          )
        : null;
    const asgBoxes =
      asgU > 0.01
        ? [0, 1].map((g) => {
            const o = g === 0 ? asgU : groupsU;
            if (o <= 0.01) return null;
            return (
              <rect
                key={`ab${g}`}
                x={FLEET.x0 - 22}
                y={GROUP_Y[g][0] - FLEET.slotH / 2 - 16}
                width={FLEET.colW * 4 + 30}
                height={GROUP_Y[g][1] - GROUP_Y[g][0] + FLEET.slotH + 32}
                rx={14}
                fill="none"
                stroke={INK}
                strokeWidth={2.5}
                strokeDasharray="9 7"
                opacity={o * 0.8}
              />
            );
          })
        : null;

    // the marker and the link from the curve to the fleet
    let markerNode: ReactNode = null;
    if (marker > 0.01) {
      const mx = X(dayT);
      const my = Y(load);
      markerNode = (
        <g opacity={marker}>
          <line x1={mx} y1={PLOT.base} x2={mx} y2={my} stroke={WARN} strokeWidth={3} />
          <line x1={mx} y1={my} x2={FLEET.x0 - 30} y2={my} stroke={WARN} strokeWidth={2} strokeDasharray="5 7" opacity={0.7} />
          <circle cx={mx} cy={my} r={22} fill={`url(#${ID}-glow-warn)`} />
          <circle cx={mx} cy={my} r={9} fill={WARN} stroke={HALO2} strokeWidth={2} />
        </g>
      );
    }
    // monitoring meters, top-left of the plot
    let meterNode: ReactNode = null;
    const mU = n(S.meters);
    if (mU > 0.01) {
      const bellU = n(S.bell);
      const ring = bellU > 0.01 && cpu > 0.62 ? Math.sin(life * 30) * 14 : 0;
      meterNode = (
        <g opacity={mU}>
          <Meter x={186} y={190} r={34} value={cpu} label={n(S.cpuLab) > 0.5 ? 'CPU' : undefined} size={24} />
          <Meter x={306} y={190} r={34} value={clamp(cpu * cpu * 1.05)} label={n(S.latLab) > 0.5 ? 'latency' : undefined} size={24} />
          {/* target tick at 50% on the CPU meter */}
          <line x1={186} y1={190 - 30} x2={186} y2={190 - 42} stroke={INK} strokeWidth={3} />
          {bellU > 0.01 && (
            <g opacity={bellU}>
              <g transform={`translate(196,${104}) rotate(${ring})`}>
                <path d="M-14,8 Q-14,-16 0,-18 Q14,-16 14,8 L18,13 L-18,13 Z" fill={cpu > 0.62 ? BAD : DIM} />
                <circle cx={0} cy={18} r={4} fill={cpu > 0.62 ? BAD : DIM} />
              </g>
              <Label x={222} y={114} size={26} anchor="start" color={cpu > 0.62 ? BAD : DIM} weight={700}>
                alarm → add servers
              </Label>
            </g>
          )}
          <Label x={246} y={288} size={20} color={DIM} weight={500}>
            example target: 50% CPU
          </Label>
        </g>
      );
    }

    const sunU = n(S.sun);
    let sunNode: ReactNode = null;
    if (sunU > 0.001 && curveU < 0.999) {
      const sx = X(sunU);
      const day = Math.sin(Math.PI * clamp((sunU - 0.25) / 0.5));
      const sy = PLOT.base - 40 - 190 * day;
      const o = 1 - clamp(curveU * 3);
      sunNode = (
        <g opacity={o}>
          <path d={Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * sunU; const d2 = Math.sin(Math.PI * clamp((t - 0.25) / 0.5)); return `${i ? 'L' : 'M'}${X(t).toFixed(1)},${(PLOT.base - 40 - 190 * d2).toFixed(1)}`; }).join('')} fill="none" stroke={WARN} strokeWidth={2} strokeDasharray="3 7" opacity={0.6} />
          <circle cx={sx} cy={sy} r={46} fill={`url(#${ID}-glow-warn)`} opacity={0.4 + 0.6 * day} />
          <circle cx={sx} cy={sy} r={16} fill={day > 0.05 ? WARN : '#c7d2fe'} />
          {day <= 0.05 && <circle cx={sx + 7} cy={sy - 5} r={13} fill={HALO2} />}
        </g>
      );
    }
    dayNode = (
      <g opacity={1 - dayOut} transform={`translate(0,${dayOut * 360})`}>
        <rect x={PLOT.x0} y={PLOT.top - 30} width={(PLOT.x1 - PLOT.x0) * axis} height={PLOT.base - PLOT.top + 30} fill={`url(#${ID}-sky)`} />
        {/* bill area and line (line 3) */}
        {bill > 0.01 && (
          <g>
            <path d={`${polyD(BILL)}L${X(1)},${PLOT.base}L${X(0)},${PLOT.base}Z`} fill={GOOD} opacity={0.12 * bill} />
          </g>
        )}
        {/* the flat peak and what it wastes */}
        {peak > 0.01 && (
          <g>
            <rect x={PLOT.x0} y={peakY} width={peakW} height={PLOT.base - peakY} fill={WARN} opacity={0.1 * peak} />
            <line x1={PLOT.x0} y1={peakY} x2={PLOT.x0 + peakW} y2={peakY} stroke={WARN} strokeWidth={4} />
          </g>
        )}
        {area && <path d={area} fill={`url(#${ID}-curvefill)`} />}
        {parts}
        {shown.length > 1 && <path d={polyD(shown)} fill="none" stroke={WEB_HI} strokeWidth={5} strokeLinejoin="round" />}
        {bill > 0.01 && (
          <path d={polyD(BILL)} fill="none" stroke={GOOD} strokeWidth={4} pathLength={1} strokeDasharray={`${bill} 1`} />
        )}
        <line x1={PLOT.x0} y1={PLOT.base} x2={lerp(PLOT.x0, PLOT.x1, axis)} y2={PLOT.base} stroke={DIM} strokeWidth={3} />
        {Array.from({ length: 23 }, (_, h) => (
          <line key={`h${h}`} x1={X((h + 1) / 24)} y1={PLOT.base} x2={X((h + 1) / 24)} y2={PLOT.base + 6} stroke={DIM} strokeWidth={1.5} opacity={axis >= (h + 1) / 24 ? 0.7 : 0} />
        ))}
        {sunNode}
        {[0, 0.5, 1].map((t) => (
          <line key={t} x1={X(t)} y1={PLOT.base} x2={X(t)} y2={PLOT.base + 12 * axis} stroke={DIM} strokeWidth={3} opacity={axis >= t ? 1 : 0} />
        ))}
        {markerNode}
        {meterNode}
        {zoneBands}
        {asgBoxes}
        {fleetNodes}
      </g>
    );

    const o = 1 - dayOut;
    const tk = n(S.ticks) * o;
    add(
      'ticks',
      tk,
      <g>
        <Label x={X(0) + 8} y={PLOT.base + 42} size={24} color={DIM}>
          midnight
        </Label>
        <Label x={X(0.5)} y={PLOT.base + 42} size={24} color={DIM}>
          noon
        </Label>
        <Label x={X(1) - 30} y={PLOT.base + 42} size={24} color={DIM}>
          next midnight
        </Label>
      </g>,
    );
    add(
      'curveLab',
      n(S.curveLab) * o,
      <g>
        <Label x={X(0.3)} y={Y(0.62)} size={30} color={WEB_HI} weight={700} anchor="end">
          traffic
        </Label>
        <Label x={X(0.3)} y={Y(0.62) + 28} size={20} color={DIM} weight={500} anchor="end">
          an example curve
        </Label>
      </g>,
    );
    add('peakLab', n(S.peakLab) * o, <Label x={X(0.55)} y={Y(1) - 20} size={30} color={WARN} weight={700}>we pay for the peak all day</Label>);
    add('asgLab', n(S.asg) * o, <Label x={FLEET.x0 - 22} y={GROUP_Y[0][0] - 74} size={28} anchor="start" weight={700}>autoscaling group</Label>);
    add(
      'groupLab',
      n(S.groups) * o,
      <g>
        <Label x={FLEET.x0 + FLEET.colW * 4 + 14} y={GROUP_Y[0][0] + 30} size={24} anchor="start" color={WEB_HI} weight={700}>
          web
        </Label>
        <Label x={FLEET.x0 + FLEET.colW * 4 + 14} y={GROUP_Y[1][0] + 30} size={24} anchor="start" color={WEB_HI} weight={700}>
          app
        </Label>
      </g>,
    );
    add(
      'zoneLab',
      n(S.zoneLab) * o,
      <g>
        <Label x={FLEET.x0 - 30} y={GROUP_Y[0][0] + 8} size={20} anchor="end" color="#9fb8ff" weight={700}>
          zone 1
        </Label>
        <Label x={FLEET.x0 - 30} y={GROUP_Y[0][1] + 8} size={20} anchor="end" color="#8fe3c0" weight={700}>
          zone 2
        </Label>
      </g>,
    );
    const minU = n(S.minLab) * o;
    const maxU = n(S.maxLab) * o;
    add(
      'minmax',
      Math.max(minU, maxU),
      <g>
        <g opacity={minU / Math.max(0.01, Math.max(minU, maxU))}>
          <Label x={FLEET.x0 + 40} y={GROUP_Y[1][1] + 66} size={28} weight={700}>
            min 2
          </Label>
        </g>
        <g opacity={maxU / Math.max(0.01, Math.max(minU, maxU))}>
          <Label x={FLEET.x0 + 190} y={GROUP_Y[1][1] + 66} size={28} weight={700}>
            max 8
          </Label>
        </g>
        <Label x={FLEET.x0 + 115} y={GROUP_Y[1][1] + 94} size={20} color={DIM} weight={500}>
          an example
        </Label>
      </g>,
    );
    add(
      'offLab',
      n(S.offLab) * o,
      <Label x={FLEET.x0 + 130} y={GROUP_Y[1][1] + 66} size={24}>
        instances off at night
      </Label>,
    );
    add('billLab', n(S.billLab) * o, <Label x={X(0.84)} y={Y(0.84)} size={26} color={GOOD} weight={700}>billed while running</Label>);
    add(
      'warmLab',
      n(S.warmLab) * o,
      <g>
        <Label x={FLEET.x0 + 130} y={GROUP_Y[1][1] + 66} size={24} color={WARN} weight={700}>
          a new instance
        </Label>
        <Label x={FLEET.x0 + 130} y={GROUP_Y[1][1] + 94} size={24} color={WARN} weight={700}>
          warms up first
        </Label>
      </g>,
    );
  }

  // =============================================================================================================
  // The queue (line 4)
  // =============================================================================================================
  let queueNode: ReactNode = null;
  const qU = n(S.qScene);
  if (qU > 0.01) {
    const pipe = n(S.pipe);
    const photo = n(S.photo);
    const task = n(S.task);
    const tick = n(S.tick);
    const workersU = n(S.workers);
    const thumbs = n(S.thumbs);
    const qFlow = n(S.qFlow);
    const len = (Q.x1 - Q.x0) * pipe;
    const cards: ReactNode[] = [];
    if (qFlow > 0.01) {
      for (let i = 0; i < 7; i++) {
        const ph = (life * 0.11 + i / 7) % 1;
        const x = lerp(Q.x0 + 20, Q.x1 + 70, ph);
        const wk = Q.worker[i % 2];
        const y = x > Q.x1 ? lerp(Q.y, wk.y - 60, clamp((x - Q.x1) / 70)) : Q.y;
        cards.push(
          <g key={`c${i}`} opacity={qFlow * smooth(Math.min(ph * 10, (1 - ph) * 7))}>
            <rect x={x - 24} y={y - 18} width={48} height={36} rx={5} fill="#1d3b37" stroke={FILES} strokeWidth={2.5} />
            <path d={`M${x - 15},${y + 11} l9,-12 l7,7 l6,-6 l8,11 Z`} fill={FILES} />
          </g>,
        );
      }
    }
    // the one photo we follow
    const ph = lerpPt({ x: Q.user.x + 34, y: Q.user.y - 60 }, { x: Q.web.x, y: Q.web.y - 90 }, smooth(photo));
    const taskX = lerp(Q.x0 + 20, Q.x1 + 60, task);
    const taskP = taskX > Q.x1 ? lerpPt({ x: Q.x1, y: Q.y }, { x: Q.worker[0].x, y: Q.worker[0].y - 60 }, clamp((taskX - Q.x1) / 60)) : { x: taskX, y: Q.y };
    const tickP = lerpPt({ x: Q.web.x - 50, y: Q.web.y - 120 }, { x: Q.user.x + 34, y: Q.user.y - 104 }, smooth(tick));
    const syncP = n(S.syncP);
    const syncOut = n(S.syncOut);
    let syncNode: ReactNode = null;
    if (syncP > 0.001 && syncOut < 0.999) {
      const fly = smooth(clamp(syncP / 0.15));
      const pp = lerpPt({ x: Q.user.x + 34, y: Q.user.y - 60 }, { x: Q.web.x, y: Q.web.y - 90 }, fly);
      const made = clamp((syncP - 0.18) / 0.8) * 3;
      const a = life * 4;
      syncNode = (
        <g opacity={1 - syncOut}>
          {fly < 0.999 && (
            <g>
              <rect x={pp.x - 18} y={pp.y - 14} width={36} height={28} rx={4} fill="#fef3c7" stroke={REQ} strokeWidth={2} />
              <path d={`M${pp.x - 12},${pp.y + 9} l8,-11 l6,6 l5,-5 l7,10 Z`} fill={REQ} />
            </g>
          )}
          {fly > 0.99 && (
            <g transform={`translate(${Q.web.x},${Q.web.y - 222}) rotate(${life * 120}) scale(1.7)`}>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} x={-4} y={-20} width={8} height={9} rx={2} fill={WARN} transform={`rotate(${k * 60})`} />
              ))}
              <circle r={11} fill="none" stroke={WARN} strokeWidth={4} />
            </g>
          )}
          {[0, 1, 2].map((k) => {
            const u = clamp(made - k);
            if (u <= 0) return null;
            return (
              <g key={k} opacity={u} transform={`translate(${Q.web.x + 170 + k * 120},${Q.web.y - 80}) scale(1.6)`}>
                <rect x={-22} y={-18} width={44} height={36} rx={4} fill="#fef3c7" stroke={REQ} strokeWidth={2} />
                <path d="M-15,12 l10,-13 l7,7 l6,-6 l8,12 Z" fill={REQ} />
              </g>
            );
          })}
          {fly > 0.99 && (
            <g transform={`translate(${Q.user.x + 44},${Q.user.y - 130}) rotate(${Math.floor(a / Math.PI) % 2 ? 180 : 0}) scale(1.3)`}>
              <path d="M-11,-15 L11,-15 L0,0 L11,15 L-11,15 L0,0 Z" fill="none" stroke={WARN} strokeWidth={3.5} strokeLinejoin="round" />
              <path d="M-6,11 L6,11 L0,4 Z" fill={WARN} />
            </g>
          )}
        </g>
      );
    }
    queueNode = (
      <g opacity={qU} transform={`translate(0,${(1 - qU) * 40})`}>
        <Person x={Q.user.x} y={Q.user.y} s={2.1} />
        {syncNode}
        <WebServer id={ID} x={Q.web.x} y={Q.web.y} w={134} h={166} />
        {pipe > 0.01 && (
          <g>
            <rect x={Q.x0} y={Q.y - Q.h / 2} width={len} height={Q.h} rx={Q.h / 2} fill="#0c2a2a" opacity={0.7} />
            <rect x={Q.x0} y={Q.y - Q.h / 2} width={len} height={Q.h} rx={Q.h / 2} fill="none" stroke={FILES} strokeWidth={3.5} />
            <rect x={Q.x0 + 14} y={Q.y - Q.h / 2 + 7} width={Math.max(0, len - 28)} height={6} rx={3} fill="#bff7ef" opacity={0.35} />
          </g>
        )}
        {cards}
        {workersU > 0.01 &&
          Q.worker.map((w, i) => (
            <g key={`wk${i}`} opacity={workersU}>
              <rect x={w.x - 62} y={w.y - 112} width={124} height={112} rx={16} fill="#103a36" stroke={FILES} strokeWidth={3.5} />
              <g transform={`translate(${w.x},${w.y - 56}) rotate(${life * 90 * (i ? -1 : 1)}) scale(1.5)`}>
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <rect key={k} x={-4} y={-22} width={8} height={10} rx={2} fill={FILES} transform={`rotate(${k * 60})`} />
                ))}
                <circle r={13} fill="none" stroke={FILES} strokeWidth={5} />
              </g>
            </g>
          ))}
        {photo > 0.01 && photo < 0.999 && (
          <g>
            <rect x={ph.x - 18} y={ph.y - 14} width={36} height={28} rx={4} fill="#fef3c7" stroke={REQ} strokeWidth={2} />
            <path d={`M${ph.x - 12},${ph.y + 9} l8,-11 l6,6 l5,-5 l7,10 Z`} fill={REQ} />
          </g>
        )}
        {task > 0.01 && task < 0.999 && (
          <g>
            <rect x={taskP.x - 20} y={taskP.y - 15} width={40} height={30} rx={5} fill="#fef3c7" stroke={REQ} strokeWidth={3} />
            <path d={`M${taskP.x - 13},${taskP.y + 9} l8,-11 l6,6 l5,-5 l7,10 Z`} fill={REQ} />
          </g>
        )}
        {tick > 0.01 && (
          <g>
            <circle cx={tickP.x} cy={tickP.y} r={16} fill="#0b2a1e" stroke={GOOD} strokeWidth={3} />
            <Check x={tickP.x} y={tickP.y} s={0.6} />
          </g>
        )}
        {thumbs > 0.01 &&
          [0, 1, 2].map((k) => (
            <g key={`th${k}`} opacity={clamp(thumbs * 3 - k * 0.6)} transform={`translate(${Q.thumbs + (k - 1) * 74},${Q.y - 10}) scale(${(0.6 + 0.4 * thumbs) * (1.25 - k * 0.15)})`}>
              <rect x={-26} y={-22} width={52} height={44} rx={5} fill="#fef3c7" stroke={REQ} strokeWidth={2.5} />
              <path d="M-18,15 l12,-16 l9,9 l7,-7 l10,14 Z" fill={REQ} />
            </g>
          ))}
      </g>
    );
    add('queueLab', n(S.queueLab), <Label x={(Q.x0 + Q.x1) / 2} y={Q.y - Q.h / 2 - 24} size={36} color={FILES} weight={700}>queue</Label>);
    add('uploadLab', n(S.uploadLab), <Label x={Q.user.x + 10} y={Q.user.y + 42} size={28}>upload photo</Label>);
    add('workersLab', n(S.workers), <Label x={Q.worker[0].x} y={Q.worker[0].y - 128} size={30} color={FILES} weight={700}>workers</Label>);
    add('thumbLab', n(S.thumbs), <Label x={Q.thumbs} y={Q.y + 62} size={28} color={REQ} weight={700}>thumbnails</Label>);
    add(
      'homeLab',
      n(S.homeLab),
      <g>
        <Label x={Q.user.x + 40} y={Q.user.y - 186} size={28} color={GOOD} weight={700}>
          reply sent first,
        </Label>
        <Label x={Q.user.x + 40} y={Q.user.y - 154} size={28} color={GOOD} weight={700}>
          work later
        </Label>
      </g>,
    );
  }

  // =============================================================================================================
  // The database and its ways out (line 5)
  // =============================================================================================================
  let dbNode: ReactNode = null;
  const dbU = n(S.db) * (1 - n(S.dbOut));
  if (dbU > 0.01) {
    const wh = n(S.wh);
    const cacheU = n(S.cache);
    const grow = n(S.grow);
    const writes = n(S.writes);
    const strain = n(S.strain);
    const lift = smooth(n(S.lift));
    const pos = lerpPt(DBC, DBTOP, lift);
    const r = lerp(108, 64, lift);
    const h = lerp(190, 106, lift);
    const health = lerp(0.85, 0.12, strain);
    const nodes: ReactNode[] = [];
    // warehouse
    const whX = 1060;
    if (wh > 0.01) {
      const chunk = lerpPt({ x: pos.x, y: pos.y - h * 0.5 }, { x: whX, y: 320 }, smooth(clamp(wh * 1.3)));
      const whO = clamp(wh * 2) * (1 - lift);
      nodes.push(
        <g key="wh" opacity={whO}>
          <rect x={whX - 100} y={240} width={200} height={170} rx={14} fill="#1a2140" stroke={WARN} strokeWidth={3.5} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={whX - 66 + k * 36} y={380 - (40 + k * 22 + hash(k) * 20)} width={24} height={40 + k * 22 + hash(k) * 20} rx={3} fill={WARN} opacity={0.85} />
          ))}
        </g>,
      );
      if (wh < 0.99) {
        nodes.push(
          <g key="chunk" opacity={1 - lift}>
            {[0, 1, 2].map((k) => (
              <rect key={k} x={chunk.x - 18 + k * 13} y={chunk.y - (10 + k * 8)} width={9} height={10 + k * 8} rx={2} fill={WARN} />
            ))}
          </g>,
        );
      }
    }
    // cache and read arrows
    if (cacheU > 0.01) {
      const cw = lerp(110, 190, smooth(grow));
      const cx = 250;
      const reads: ReactNode[] = [];
      const nR = Math.round(lerp(8, 22, grow));
      for (let i = 0; i < nR; i++) {
        const ph = (life * 0.3 + i / nR) % 1;
        const y = 270 + ((i * 37) % 120);
        const x = lerp(40, cx - cw / 2 - 6, ph);
        reads.push(<ReqDot key={`rd${i}`} id={ID} x={x} y={y} r={4.5} color={READ} opacity={cacheU * smooth(Math.min(ph * 8, (1 - ph) * 8))} />);
      }
      nodes.push(
        <g key="cache" opacity={cacheU}>
          <rect x={cx - cw / 2} y={250} width={cw} height={150} rx={14} fill="#0c2a2a" stroke={CACHE_C} strokeWidth={3.5} />
          {Array.from({ length: Math.floor((cw - 20) / 26) }, (_, c) =>
            [0, 1, 2, 3].map((rr) => (
              <rect key={`m${c}${rr}`} x={cx - cw / 2 + 14 + c * 26} y={266 + rr * 30} width={18} height={18} rx={3} fill={CACHE_C} opacity={0.35 + 0.45 * Math.abs(Math.sin(life * 1.7 + rr + c * 0.7))} />
            )),
          )}
          {reads}
        </g>,
      );
    }
    // writes
    if (writes > 0.01) {
      for (let i = 0; i < 5; i++) {
        const ph = (life * 0.35 + i / 5) % 1;
        const from = { x: pos.x + (i - 2) * 60, y: 60 };
        const to = { x: pos.x + (i - 2) * 16, y: pos.y - h - 10 };
        const p = lerpPt(from, to, ph);
        nodes.push(<WriteDot key={`wr${i}`} id={ID} x={p.x} y={p.y} r={7} opacity={writes * (1 - lift) * smooth(Math.min(ph * 8, (1 - ph) * 8))} />);
      }
    }
    // the three exits
    const ex = [n(S.ex1), n(S.ex2), n(S.ex3)];
    ex.forEach((u, i) => {
      if (u <= 0.01) return;
      const x = EXITS[i];
      const y = 380;
      const branch = (
        <path
          key={`br${i}`}
          d={`M${pos.x},${pos.y + 20} C${pos.x},${pos.y + 70} ${x},${y - 150} ${x},${y - 104}`}
          fill="none"
          stroke={DIM}
          strokeWidth={3}
          strokeDasharray="8 7"
          pathLength={1}
          opacity={u}
        />
      );
      let body: ReactNode = null;
      if (i === 0) {
        const tints = ['#8fd0ff', '#f9a8d4', '#8be0a4'];
        body = (
          <g>
            {tints.map((t, k) => (
              <Drum key={k} id={ID} x={x + (k - 1) * 70 * smooth(u)} y={y} r={30} h={56} tint={t} />
            ))}
          </g>
        );
      } else if (i === 1) {
        const c = smooth(n(S.cut));
        const half = (side: number) => (
          <g transform={`translate(${side * 34 * c},${-c * 6})`}>
            {[0, 1, 2, 3].map((row) => (
              <rect key={row} x={side < 0 ? x - 60 : x + 2} y={y - 96 + row * 16} width={58} height={13} rx={2} fill={row === 0 ? DB_HI : '#3a3060'} stroke={DB_HI} strokeWidth={1} />
            ))}
            <Drum id={ID} x={side < 0 ? x - 31 : x + 31} y={y + 8} r={28} h={30} />
          </g>
        );
        body = (
          <g>
            {half(-1)}
            {half(1)}
            {c > 0.1 && <line x1={x} y1={y - 110} x2={x} y2={y + 20} stroke={INK} strokeWidth={3} strokeDasharray="6 6" opacity={c} />}
          </g>
        );
      } else {
        body = (
          <g>
            {[0, 1, 2].map((k) => (
              <g key={k}>
                <rect x={x - 62} y={y - 92 + k * 32} width={124} height={26} rx={13} fill="#123a2c" stroke={GOOD} strokeWidth={2.5} />
                <circle cx={x - 44} cy={y - 79 + k * 32} r={6} fill={GOOD} />
                <rect x={x - 30} y={y - 82 + k * 32} width={80} height={6} rx={3} fill={GOOD} opacity={0.7} />
              </g>
            ))}
          </g>
        );
      }
      nodes.push(
        <g key={`ex${i}`}>
          {branch}
          <g opacity={u} transform={`translate(0,${(1 - u) * 24})`}>
            {body}
          </g>
        </g>,
      );
    });
    dbNode = (
      <g opacity={dbU}>
        {nodes}
        <Drum id={ID} x={pos.x} y={pos.y} r={r} h={h} health={health} ringW={lerp(15, 9, lift)} glow={0.6 + strain * 0.3} glowColor={strain > 0.5 ? 'bad' : 'db'} />
      </g>
    );
    const exL = (i: number, a: string, b: string) => (
      <g>
        <Label x={EXITS[i]} y={452} size={30} weight={700}>
          {a}
        </Label>
        <Label x={EXITS[i]} y={482} size={20} color={DIM} weight={500}>
          {b}
        </Label>
      </g>
    );
    add('ex1L', ex[0] * dbU, exL(0, 'federation', 'split by function'));
    add('ex2L', ex[1] * dbU, exL(1, 'sharding', 'one data set, many hosts'));
    add('ex3L', ex[2] * dbU, exL(2, 'NoSQL', 'a different kind of database'));
    add('whLab', n(S.whLab) * dbU, <Label x={whX} y={226} size={28} color={WARN} weight={700}>data warehouse</Label>);
    add('cacheLab', n(S.cache) * dbU, <Label x={250} y={232} size={28} color={CACHE_C} weight={700}>memory cache</Label>);
    add('masterLab', dbU * (1 - n(S.lift)), <Label x={DBC.x} y={DBC.y - 190 - 62} size={30} color={DB_HI} weight={700}>master</Label>);
    add('strainLab', n(S.strain) * dbU * (1 - n(S.lift)), <Label x={DBC.x} y={DBC.y - 190 - 96} size={26} color={BAD} weight={700}>writes strain it</Label>);
    add('masterLab2', dbU * n(S.lift), <Label x={DBTOP.x + 110} y={DBTOP.y - 46} size={26} color={DB_HI} weight={700} anchor="start">master</Label>);
  }

  // =============================================================================================================
  // One box, three gifts, a city (line 6)
  // =============================================================================================================
  let endNode: ReactNode = null;
  const boxU = n(S.box);
  if (boxU > 0.01) {
    const city = n(S.city);
    const sat = n(S.sat);
    const g1 = n(S.g1);
    const g2 = n(S.g2);
    const g3 = n(S.g3);
    const shrink = smooth(city);
    const bw = lerp(330, 150, shrink);
    const bh = lerp(200, 96, shrink);
    const bcx = 640;
    const bby = lerp(440, 446, shrink);
    const g = roomGeom(bcx, bby, bw, bh);
    const webP = { x: lerp(g.bx0, g.bx1, 0.24), y: g.floor };
    const dbP = { x: lerp(g.bx0, g.bx1, 0.74), y: g.floor };
    // gifts: the drum gets its own machine (left), copies (middle), a queue (right)
    const giftY = 300;
    const gifts: ReactNode[] = [];
    const giftPos = [
      { x: 330, y: giftY },
      { x: 950, y: giftY },
      { x: 640, y: 170 },
    ];
    const towerFade = 1 - shrink;
    if (g1 > 0.01) {
      const gg = roomGeom(giftPos[0].x, giftPos[0].y + 70, 170, 130);
      gifts.push(
        <g key="g1" opacity={clamp(g1 * 2) * towerFade}>
          <Room id={ID} g={gg} glow={0.4} />
          <Drum id={ID} x={lerp(dbP.x, giftPos[0].x, smooth(g1))} y={lerp(dbP.y, gg.floor, smooth(g1))} r={34} h={62} health={0.95} />
        </g>,
      );
    }
    if (g2 > 0.01) {
      const u = smooth(g2);
      gifts.push(
        <g key="g2" opacity={clamp(g2 * 2) * towerFade}>
          {[-1, 1].map((k) => (
            <Drum key={k} id={ID} x={giftPos[1].x + k * 74 * u} y={giftPos[1].y + 62} r={30} h={56} health={0.95} tint="#8fd0ff" />
          ))}
          <Drum id={ID} x={giftPos[1].x} y={giftPos[1].y + 62} r={34} h={62} health={0.95} />
        </g>,
      );
    }
    if (g3 > 0.01) {
      const u = smooth(g3);
      const len = 300 * u;
      gifts.push(
        <g key="g3" opacity={clamp(g3 * 2) * towerFade}>
          <rect x={giftPos[2].x - 150} y={giftPos[2].y - 24} width={len} height={48} rx={24} fill="#0c2a2a" stroke={FILES} strokeWidth={3.5} />
          {[0, 1, 2, 3].map((k) => {
            const x = giftPos[2].x - 130 + ((life * 50 + k * 75) % Math.max(1, len - 30));
            return <rect key={k} x={x} y={giftPos[2].y - 10} width={26} height={20} rx={4} fill={FILES} opacity={u} />;
          })}
        </g>,
      );
    }
    // the city
    const cityNodes: ReactNode[] = [];
    if (city > 0.01) {
      CITY.forEach((b, i) => {
        const u = smooth(clamp((city - b.delay) / 0.55));
        if (u <= 0.01) return;
        if (Math.abs(b.x - 640) < 70) return;
        if (b.kind === 'drum') {
          cityNodes.push(<Drum key={`cd${i}`} id={ID} x={b.x} y={446} r={24} h={(40 + b.floors * 14) * u} health={0.95} />);
          return;
        }
        const fl = Math.max(1, Math.round(b.floors * u));
        for (let f = 0; f < fl; f++) {
          const y = 446 - (f + 1) * 30;
          const lit = hash(i * 13 + f) > 0.3;
          cityNodes.push(
            <g key={`ct${i}-${f}`}>
              <rect x={b.x - 25} y={y} width={50} height={26} rx={5} fill={lit ? 'rgba(74,163,255,0.85)' : '#1a2448'} stroke={WEB_HI} strokeWidth={1.5} />
              <circle cx={b.x + 16} cy={y + 13} r={3} fill={lit ? GOOD : '#3a4472'} />
            </g>,
          );
        }
      });
      // traffic along the street
      for (let k = 0; k < 18; k++) {
        const ph = (life * 0.08 + k / 18) % 1;
        cityNodes.push(<ReqDot key={`tr${k}`} id={ID} x={lerp(110, 1170, ph)} y={462} r={4} opacity={city * Math.sin(Math.PI * ph)} />);
      }
    }
    endNode = (
      <g opacity={boxU}>
        {city > 0.01 && <rect x={100} y={448} width={1080} height={3} rx={1.5} fill={DIM} opacity={0.5 * city} />}
        {cityNodes}
        {gifts}
        <Room id={ID} g={g} red={sat * 0.8} glow={0.7} />
        <WebServer id={ID} x={webP.x} y={webP.y} w={lerp(76, 36, shrink)} h={lerp(90, 42, shrink)} />
        {g1 < 0.5 && <Drum id={ID} x={dbP.x} y={dbP.y} r={lerp(40, 18, shrink)} h={lerp(76, 36, shrink)} health={lerp(0.9, 0.08, sat)} glow={sat} glowColor="bad" />}
        {n(S.measure) > 0.01 && <Meter x={g.x1 + 52} y={g.y0 + 30} r={30} value={0.35 + sat * 0.55} label="CPU" size={22} opacity={n(S.measure)} />}
      </g>
    );
    add('g1L', clamp(g1 * 2) * towerFade, <Label x={giftPos[0].x} y={giftPos[0].y + 116} size={30} weight={700}>its own machine</Label>);
    add('g2L', clamp(g2 * 2) * towerFade, <Label x={giftPos[1].x} y={giftPos[1].y + 116} size={30} weight={700}>its own copies</Label>);
    add('g3L', clamp(g3 * 2) * towerFade, <Label x={giftPos[2].x} y={giftPos[2].y - 44} size={30} weight={700}>its own queue</Label>);
    add('boxL', boxU * (1 - clamp(g1 * 3)), <Label x={640} y={g.y0 - g.slab - 24} size={30} weight={700}>one box</Label>);
    add('title', n(S.title), <Label x={640} y={142} size={50} weight={800}>one box → a city of millions</Label>);
    add(
      'loop',
      n(S.loop),
      <Label x={640} y={500} size={22} color={DIM} weight={600}>
        benchmark · profile · fix the real bottleneck · repeat
      </Label>,
    );
  }

  return (
    <g>
      <Defs id={ID}>
        <linearGradient id={`${ID}-sky`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1b2350" stopOpacity={0.35} />
          <stop offset="0.25" stopColor="#1b2350" stopOpacity={0.35} />
          <stop offset="0.55" stopColor="#3b6fb5" stopOpacity={0.32} />
          <stop offset="0.8" stopColor="#1b2350" stopOpacity={0.35} />
          <stop offset="1" stopColor="#1b2350" stopOpacity={0.35} />
        </linearGradient>
        <linearGradient id={`${ID}-curvefill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={WEB} stopOpacity={0.45} />
          <stop offset="1" stopColor={WEB} stopOpacity={0.04} />
        </linearGradient>
      </Defs>
      {dayNode}
      {queueNode}
      {dbNode}
      {endNode}
      {labels}
    </g>
  );
}
const HALO2 = '#070a14';
export const vizScene = () => scene;
