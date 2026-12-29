// The URL Shortener, chapter 4: requests rain down a funnel. It starts as a plain column (read service, database,
// object store) and gains a memory cache, read replicas and a CDN edge; each request is caught at the first layer
// that has its paste.
import type { ReactElement } from 'react';
import { curveCatmullRom, geoGraticule10, geoOrthographic, geoPath, line } from 'd3';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  BLUE_LIT,
  CastDefs,
  Drum,
  GREEN_LIT,
  Glow,
  Label,
  LinkPlate,
  Machine,
  ObjectStore,
  PasteCard,
  RED,
  SOFT,
  Stopwatch,
  TEAL,
  Tick,
  bump,
  clamp01,
  frac,
  lerp,
  mix,
  mono,
  run,
  smooth,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'url-shortener-4';
const D = voice.duration;

const MEM = '#b69cff'; // the memory cache
const AMBER_TEXT = '#ffe7a8';
const EDGE = '#7dd3fc'; // the CDN edge

// ── the funnel ──
const FX = 400;
const Y_EDGE = 128;
const Y_SVC = 206;
const Y_MEM = 290;
const Y_DB = 388;
const Y_STORE = 516;
const TOP_Y = 92;

const rnd = (k: number) => frac(Math.sin(k * 12.9898 + 78.233) * 43758.5453);
const RATE = 40; // reads a second, on average
const FALL = 230; // px a second

// ── line 2: reads per link, an example ──
const BARS = [0.95, 0.12, 0.55, 0.08, 0.2, 1.0, 0.1, 0.06, 0.3, 0.15, 0.72, 0.05, 0.1, 0.18];
const BAR_X0 = 760;
const BAR_W = 30;
const BAR_GAP = 4;
const BAR_BASE = 470;
const BAR_H = 250;

// ── line 4: reading 1 MB, all three on one scale: 30 ms = 470 px, so 250 µs is about 4 px ──
const LAT_X0 = 760;
const PX_PER_US = 470 / 30000;
const LANES = [
  { name: 'memory', us: 250, label: 'memory  250 µs', y: 250 },
  { name: 'ssd', us: 1000, label: 'SSD  1 ms · 4× memory', y: 360 },
  { name: 'disk', us: 30000, label: 'spinning disk  30 ms · 120× memory', y: 470 },
];
const GROW = 250; // px a second, the same for every lane (the disk takes about two seconds to finish)

// ── line 5: the LRU shelf (made-up names) ──
const SH_X0 = 690;
const SH_W = 98;
const SH_G = 6;
const SH_Y = 300;
const shX = (i: number) => SH_X0 + i * (SH_W + SH_G) + SH_W / 2;
const NAMES = ['x7Rq2Lp', 'dSUUsvo', 'aB93kQz', 'M4nv0Yt', 'pE6sW1c', 'Zk82hFw'];
// slot of each name: before, after the hit on M4nv0Yt, after inserting Zk82hFw
const SLOT0 = [0, 1, 2, 3, 4, -1];
const SLOT1 = [1, 2, 3, 0, 4, -1];
const SLOT2 = [2, 3, 4, 1, 4.35, 0];

// ── line 7: the globe of edge servers ──
const GLOBE = { x: 1040, y: 190, r: 100 };
const EDGE_SITES: [number, number][] = [
  [-74, 40.7],
  [-122, 37.6],
  [-46.6, -23.5],
  [2.3, 48.9],
  [28, -26],
  [77, 28.6],
  [139.7, 35.7],
  [151, -33.9],
  [103.8, 1.3],
];
const GRATICULE = geoGraticule10();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: someone clicks
  const plate = vis(tl, 'plate', 0.05, voice.at(2) - 0.4, 0.5, 0.6);
  const plateBack = vis(tl, 'plateBack', voice.on(9, 'Fast') - 0.1, undefined, 0.7);
  const click = run(tl, 'click', voice.on(0, 'clicks') - 0.1, 0.6, ease.linear);
  const rain = vis(tl, 'rain', voice.on(0, 'link') - 0.1, undefined, 0.8);
  const rate = vis(tl, 'rate', voice.on(0, 'forty') - 0.1, voice.at(2) - 0.3);
  const burst = tl.channel('burst', 0);
  tl.tween(burst, 1, { at: voice.on(0, 'spikes') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(burst, 0, { at: voice.end(0) + 0.6, dur: 1.2, ease: ease.move });
  const peak = vis(tl, 'peak', voice.on(0, 'spikes') - 0.05, voice.at(2) - 0.3);

  // line 1: the plain path
  const svc = vis(tl, 'svc', voice.on(1, 'read service') - 0.2, undefined, 0.6);
  const db = vis(tl, 'db', voice.on(1, 'database') - 0.5, undefined, 0.6);
  const store = vis(tl, 'store', voice.on(1, 'object store') - 0.6, undefined, 0.6);
  const walls = run(tl, 'walls', voice.on(1, 'plain') - 0.1, 1.2, ease.draw);
  const walk = tl.channel('walk', 0); // 0 top, 1 service, 2 db, 3 store, 4 back at top
  tl.tween(walk, 1, { at: voice.on(1, 'plain'), dur: voice.on(1, 'read service') - voice.on(1, 'plain') + 0.3, ease: ease.move });
  tl.tween(walk, 2, { at: voice.on(1, 'looks'), dur: voice.on(1, 'database') - voice.on(1, 'looks') + 0.2, ease: ease.move });
  tl.tween(walk, 3, { at: voice.on(1, 'follows'), dur: voice.on(1, 'object store') - voice.on(1, 'follows') + 0.3, ease: ease.move });
  tl.tween(walk, 4, { at: voice.on(1, 'returns') - 0.1, dur: 1.2, ease: ease.move });
  const svcLab = vis(tl, 'svcLab', voice.on(1, 'read service') - 0.1);
  const dbLab = vis(tl, 'dbLab', voice.on(1, 'database') - 0.1);
  const storeLab = vis(tl, 'storeLab', voice.on(1, 'object store') - 0.1);
  const rainDim = tl.channel('rainDim', 0);
  tl.tween(rainDim, 0.75, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(rainDim, 0, { at: voice.end(1) + 0.3, dur: 0.6, ease: ease.move });

  // line 2: which links people follow
  const bars = run(tl, 'bars', voice.on(2, 'which links') - 0.1, voice.on(2, 'some pastes') - voice.on(2, 'which links') + 0.6, ease.linear);
  const barsLab = vis(tl, 'barsLab', voice.on(2, 'which links') - 0.1, voice.on(3, 'memory') + 0.4);
  const hot = vis(tl, 'hot', voice.on(2, 'some pastes') - 0.1);
  const toCache = run(tl, 'toCache', voice.on(3, 'memory') - 0.1, 1.2, ease.move);

  // line 3: the memory cache
  const mem = vis(tl, 'mem', voice.on(3, 'memory') + 0.3, undefined, 0.8);
  const memLab = vis(tl, 'memLab', voice.on(3, 'memory') - 0.05, voice.end(3) + 0.4);
  const redis = vis(tl, 'redis', voice.on(3, 'Redis') - 0.1, voice.at(4) - 0.2);
  const CACHE_ON = voice.on(3, 'sit in memory');
  const missLab = vis(tl, 'missLab', voice.on(3, 'While') - 0.1, voice.at(4) - 0.2);
  const hitLab = vis(tl, 'hitLab', voice.on(3, 'never reach') - 0.1, voice.at(4) - 0.2);

  // line 4: the latency race
  const latLab = vis(tl, 'latLab', voice.on(4, 'Reading') - 0.1, voice.end(4) + 0.4);
  const lane0 = vis(tl, 'lane0', voice.on(4, 'memory') - 0.1, voice.end(4) + 0.4);
  const lane1 = vis(tl, 'lane1', voice.on(4, 'solid') - 0.1, voice.end(4) + 0.4);
  const lane2 = vis(tl, 'lane2', voice.on(4, 'spinning') - 0.1, voice.end(4) + 0.4);
  const L_START = [voice.on(4, 'memory'), voice.on(4, 'solid'), voice.on(4, 'spinning')];
  const lab0 = vis(tl, 'lab0', voice.on(4, 'two hundred') - 0.1, voice.end(4) + 0.4);
  const lab1 = vis(tl, 'lab1', voice.on(4, 'four times') - 0.1, voice.end(4) + 0.4);
  const lab2 = vis(tl, 'lab2', voice.on(4, 'hundred and twenty') - 0.1, voice.end(4) + 0.4);

  // line 5: LRU
  const shelf = vis(tl, 'shelf', voice.on(5, 'Memory is small') - 0.1, voice.end(5) + 0.5, 0.7, 0.6);
  const lruLab = vis(tl, 'lruLab', voice.on(5, 'least') - 0.1, voice.end(5) + 0.5);
  const hit = run(tl, 'hit', voice.on(5, 'every hit') - 0.1, 0.7, ease.linear);
  const front = run(tl, 'front', voice.on(5, 'moves') - 0.1, 1.0, ease.move);
  const insert = run(tl, 'insert', voice.on(5, 'space runs') - 0.1, 1.0, ease.move);
  const fall = run(tl, 'fall', voice.on(5, 'tail falls') - 0.05, 0.9, ease.linear);
  const hitHold = vis(tl, 'hitHold', voice.on(5, 'every hit') - 0.1, voice.on(5, 'space runs') - 0.1, 0.4, 0.5);

  // line 6: read replicas
  const dbGone = run(tl, 'dbGone', voice.on(6, 'fall') - 0.1, 0.4, ease.move);
  const reps = run(tl, 'reps', voice.on(6, 'read replicas') - 0.2, 1.1, ease.move);
  const REPS_ON = voice.on(6, 'read replicas') + 0.6;
  const repLab = vis(tl, 'repLab', voice.on(6, 'read replicas') - 0.1);
  const masterLab = vis(tl, 'masterLab', voice.on(6, 'write master') - 0.1, voice.end(6) + 0.5);
  const lag = vis(tl, 'lag', voice.on(6, 'replication') - 0.1, voice.end(6) + 0.5, 0.4);
  const masterOff = run(tl, 'masterOff', voice.end(6) + 0.5, 0.6);

  // line 7: the edge
  const edge = vis(tl, 'edge', voice.on(7, 'content delivery') - 0.2, undefined, 0.8);
  const globe = vis(tl, 'globe', voice.on(7, 'content delivery') - 0.1, voice.end(7) + 0.5, 0.8, 0.6);
  const reader = vis(tl, 'reader', voice.on(7, 'close') - 0.1, voice.end(7) + 0.5);
  const EDGE_ON = voice.on(7, 'serve') - 0.1;
  const atEdge = vis(tl, 'atEdge', voice.on(7, 'never') - 0.1, voice.end(7) + 0.5);

  // line 8: the funnel
  const b0 = vis(tl, 'b0', voice.on(8, 'edge serves') - 0.1, voice.at(9) - 0.2);
  const b1 = vis(tl, 'b1', voice.on(8, 'memory takes') - 0.1, voice.at(9) - 0.2);
  const b2 = vis(tl, 'b2', voice.on(8, 'read replicas') - 0.1, voice.at(9) - 0.2);

  // line 9: the promise
  const watch = vis(tl, 'watch', voice.on(9, 'Fast') - 0.15, undefined, 0.7);
  const tick = run(tl, 'tick', voice.on(9, 'cheap') - 0.05, 0.6, ease.draw);
  const promise = vis(tl, 'promise', voice.on(9, 'promise') - 0.1);
  const shine = vis(tl, 'shine', voice.on(9, 'funnel') - 0.1, undefined, 0.9);

  return {
    tl, cam, clock, plate, plateBack, click, rain, rate, burst, peak, svc, db, store, walls, walk, svcLab, dbLab, storeLab, rainDim,
    bars, barsLab, hot, toCache, mem, memLab, redis, CACHE_ON, missLab, hitLab, latLab, lane0, lane1, lane2, L_START,
    lab0, lab1, lab2, shelf, lruLab, hit, hitHold, front, insert, fall, dbGone, reps, REPS_ON, repLab, masterLab, lag, masterOff, edge,
    globe, reader, EDGE_ON, atEdge, b0, b1, b2, watch, tick, promise, shine,
  };
}
const scene = buildScene();
const BURST_AT = voice.on(0, 'spikes') - 0.1;
const RAIN_AT = voice.on(0, 'link');
const SVC_ON = voice.on(1, 'plain');

const wallLine = line<[number, number]>()
  .x((d) => d[0])
  .y((d) => d[1])
  .curve(curveCatmullRom.alpha(0.5));

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const clock = s.get(S.clock);
  const mem = s.get(S.mem);
  const reps = smooth(s.get(S.reps));
  const edge = s.get(S.edge);
  const walls = s.get(S.walls);
  const shine = s.get(S.shine);
  const masterOff = s.get(S.masterOff);

  // the funnel's half-width at each level, growing as layers arrive
  const hwTop = lerp(110, 270, edge);
  const hwSvc = lerp(110, 210, Math.max(edge * 0.9, mem * 0.85));
  const hwMem = lerp(110, 215, mem);
  const hwDb = lerp(110, 185, reps);
  const pts: [number, number][] = [
    [hwTop, TOP_Y],
    [hwSvc, Y_SVC],
    [hwMem, Y_MEM],
    [hwDb, Y_DB],
    [150, Y_STORE - 30],
    [150, Y_STORE + 50],
  ];
  const left = wallLine(pts.map(([w, y]) => [FX - w - 8, y] as [number, number])) ?? '';
  const right = wallLine(pts.map(([w, y]) => [FX + w + 8, y] as [number, number])) ?? '';
  const wallCol = mix('#5b6f94', GREEN_LIT, shine);

  // ── the rain of requests ──
  const rainOp = s.get(S.rain) * (1 - s.get(S.rainDim));
  const burst = s.get(S.burst);
  const dots: ReactElement[] = [];
  if (rainOp > 0.01) {
    const emit = (k: number, t0: number, seed: number, hot: boolean) => {
      const age = clock - t0;
      if (age < 0) return;
      const r = rnd(k * 3 + seed);
      // where it's caught: the first layer, at its spawn time, that has its paste
      const hasSvc = t0 >= SVC_ON;
      let catchY = Y_DB;
      let col = AMBER;
      if (t0 >= S.EDGE_ON && r < 0.35) {
        catchY = Y_EDGE;
        col = EDGE;
      } else if (t0 >= S.CACHE_ON && r < 0.75) {
        catchY = Y_MEM;
        col = MEM;
      } else if (t0 >= S.REPS_ON) {
        catchY = Y_DB + 16;
        col = TEAL;
      } else if (!hasSvc) {
        catchY = 600;
      }
      const startY = 70;
      const fallT = (catchY - startY) / FALL;
      const xr = (rnd(k * 7 + seed + 1) - 0.5) * 2;
      if (age < fallT) {
        const y = startY + age * FALL;
        const hw = y < Y_SVC ? lerp(hwTop, hwSvc, (y - TOP_Y) / (Y_SVC - TOP_Y)) : y < Y_MEM ? lerp(hwSvc, hwMem, (y - Y_SVC) / (Y_MEM - Y_SVC)) : lerp(hwMem, hwDb, clamp01((y - Y_MEM) / (Y_DB - Y_MEM)));
        const x = FX + xr * Math.max(20, hw - 22) * (catchY === 600 ? 0.5 : 1);
        dots.push(<circle key={`${seed}-${k}`} cx={x} cy={y} r={hot ? 5.5 : 4.6} fill={AMBER} opacity={clamp01(age * 4) * (catchY === 600 ? clamp01((600 - y) / 60) : 1)} />);
      } else if (catchY !== 600) {
        // caught: answered, it flies back up and out
        const u = (age - fallT) / 0.7;
        if (u > 1) return;
        const hw = catchY === Y_EDGE ? hwTop - 30 : catchY === Y_MEM ? hwMem - 22 : hwDb - 22;
        const x = FX + xr * hw;
        if (catchY === Y_EDGE) {
          dots.push(<circle key={`${seed}-${k}-r`} cx={x} cy={catchY} r={5 + u * 16} fill="none" stroke={EDGE} strokeWidth={2} opacity={(1 - u) * 0.9} />);
          dots.push(<circle key={`${seed}-${k}`} cx={x + xr * u * 30} cy={catchY - u * 60} r={6} fill="#e0f4ff" opacity={(1 - u) * 0.95} />);
          return;
        }
        dots.push(<circle key={`${seed}-${k}`} cx={x + xr * u * 30} cy={catchY - u * 40} r={4.6} fill={col === AMBER ? AMBER : col} opacity={(1 - u) * 0.95} />);
      }
    };
    const kMax = Math.floor((clock - RAIN_AT) * RATE);
    const kMin = Math.max(0, Math.floor((clock - RAIN_AT - 2.6) * RATE));
    for (let k = kMin; k <= kMax; k++) emit(k, RAIN_AT + k / RATE, 0, false);
    if (clock > BURST_AT) {
      const bMax = Math.floor((clock - BURST_AT) * 90);
      const bMin = Math.max(0, Math.floor((clock - BURST_AT - 2.6) * 90));
      for (let k = bMin; k <= bMax; k++) {
        const t0 = BURST_AT + k / 90;
        const strength = t0 < voice.end(0) + 0.6 ? 1 : clamp01(1 - (t0 - voice.end(0) - 0.6) / 1.2);
        if (rnd(k * 11 + 5) < strength) emit(k, t0, 9000, true);
      }
    }
  }

  // ── line 1: the walkthrough dot ──
  const walk = s.get(S.walk);
  let wpt: { x: number; y: number } | null = null;
  let carrying = false;
  if (walk > 0.001 && walk < 3.999) {
    if (walk <= 1) wpt = { x: FX, y: lerp(70, Y_SVC, smooth(walk)) };
    else if (walk <= 2) wpt = { x: FX, y: lerp(Y_SVC, Y_DB - 20, smooth(walk - 1)) };
    else if (walk <= 3) wpt = { x: FX + 60 * bump(walk - 2), y: lerp(Y_DB - 20, Y_STORE - 20, smooth(walk - 2)) };
    else {
      wpt = { x: FX, y: lerp(Y_STORE - 20, 70, smooth(walk - 3)) };
      carrying = true;
    }
  }

  // ── the LRU shelf ──
  const front = smooth(s.get(S.front));
  const insert = smooth(s.get(S.insert));
  const fall = s.get(S.fall);
  const shelf = s.get(S.shelf);

  // ── the globe ──
  const globeOp = s.get(S.globe);
  const proj = geoOrthographic()
    .scale(GLOBE.r)
    .translate([GLOBE.x, GLOBE.y])
    .rotate([-clock * 6, -18]);
  const gpath = geoPath(proj);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs uid={UID}>
        <radialGradient id={`${UID}-globe`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#1e3a5f" />
          <stop offset="1" stopColor="#081321" />
        </radialGradient>
      </CastDefs>
      <Glow uid={UID} kind="gWhite" x={FX} y={330} r={520} />

      {/* ── the funnel walls ── */}
      {walls > 0.01 ? (
        <g opacity={walls}>
          <path d={left} fill="none" stroke={wallCol} strokeWidth={3 + 2 * shine} strokeOpacity={0.75} pathLength={1} strokeDasharray={`${walls} 1`} />
          <path d={right} fill="none" stroke={wallCol} strokeWidth={3 + 2 * shine} strokeOpacity={0.75} pathLength={1} strokeDasharray={`${walls} 1`} />
          {shine > 0.01 ? <Glow uid={UID} kind="gGreen" x={FX} y={300} r={330} opacity={shine * 0.5} /> : null}
        </g>
      ) : null}

      {/* ── layers ── */}
      {/* the edge */}
      {edge > 0.01 ? (
        <g opacity={edge}>
          <rect x={FX - hwTop} y={Y_EDGE - 24} width={hwTop * 2} height={48} rx={24} fill={EDGE} fillOpacity={0.16} stroke={EDGE} strokeWidth={2.5 + 2 * s.get(S.b0)} />
          {Array.from({ length: 7 }, (_, i) => (
            <circle key={i} cx={FX - hwTop + 40 + (i * (hwTop * 2 - 80)) / 6} cy={Y_EDGE} r={6} fill={EDGE} opacity={0.6 + 0.4 * Math.sin(clock * 3 + i)} />
          ))}
        </g>
      ) : null}
      {/* the memory cache */}
      {mem > 0.01 ? (
        <g opacity={mem}>
          <rect x={FX - hwMem} y={Y_MEM - 26} width={hwMem * 2} height={52} rx={14} fill={MEM} fillOpacity={0.18} stroke={MEM} strokeWidth={2.5 + 2 * s.get(S.b1)} />
        </g>
      ) : null}
      {/* the database: one drum, then a master and three read replicas */}
      {s.get(S.db) > 0.01
        ? (() => {
            const op = s.get(S.db);
            const els: ReactElement[] = [];
            // the master moves out of the funnel
            const mx = lerp(FX, 790, reps);
            const my = lerp(Y_DB, Y_DB + 10, reps);
            els.push(
              <Drum key="m" uid={UID} x={mx} y={my} rx={lerp(70, 56, reps)} h={lerp(64, 56, reps)} opacity={op * (1 - masterOff)}>
                {reps < 0.5 ? <rect x={mx - 46} y={my - 2} width={92} height={14} rx={3} fill={TEAL} opacity={0.85 * (1 - reps * 2)} /> : null}
              </Drum>,
            );
            if (reps > 0.01) {
              [-110, 0, 110].forEach((dx, i) => {
                const x = lerp(FX, FX + dx, reps);
                els.push(<Drum key={`r${i}`} uid={UID} x={x} y={Y_DB + 4} rx={44} h={44} opacity={reps} glow={0.15} />);
              });
              // copies of writes: master → replicas
              els.push(
                <path key="copy" d={`M${mx - 60},${my} L${FX + 160},${Y_DB + 4}`} stroke={s.get(S.lag) > 0.5 ? mix(TEAL, AMBER, 0.5 + 0.5 * Math.sin(clock * 8)) : TEAL} strokeWidth={3} strokeDasharray="8 7" strokeDashoffset={clock * 20} opacity={reps * (1 - masterOff)} />,
              );
            }
            return <g>{els}</g>;
          })()
        : null}
      <Label x={FX + 140} y={Y_DB - 4} text="database" size={28} color={TEAL} weight={700} anchor="start" opacity={s.get(S.dbLab) * (1 - s.get(S.dbGone))} />
      <Label x={FX} y={Y_DB + 44} text="read replicas" size={28} color={TEAL} weight={700} opacity={s.get(S.repLab)} />
      <Label x={790} y={Y_DB + 74} text="write master" size={28} color={TEAL} weight={700} opacity={s.get(S.masterLab)} />
      {s.get(S.lag) > 0.01 ? (
        <g opacity={s.get(S.lag)}>
          <path d="M680,300 L700,266 L720,300 Z" fill="none" stroke={AMBER} strokeWidth={3} strokeLinejoin="round" />
          <Label x={700} y={290} text="!" size={22} color={AMBER} weight={800} />
          <Label x={734} y={284} text="replication lag" size={28} color={AMBER} weight={700} anchor="start" />
        </g>
      ) : null}
      {/* the object store, with the path down to it */}
      {s.get(S.store) > 0.01 ? (
        <g>
          <line x1={FX} y1={Y_DB + 30} x2={FX} y2={Y_STORE - 40} stroke={TEAL} strokeWidth={3} opacity={s.get(S.store) * 0.7 * (1 - reps)} />
          <ObjectStore uid={UID} x={FX} y={Y_STORE} w={240} h={86} cards={5} opacity={s.get(S.store)} glow={0.3} />
          <Label x={FX + 160} y={Y_STORE + 4} text="object store" size={28} color={BLUE_LIT} weight={700} anchor="start" opacity={s.get(S.storeLab)} />
        </g>
      ) : null}

      {/* the requests */}
      <g>{dots}</g>

      {/* over the flow: the read service, and the layer names on solid chips */}
      <Machine uid={UID} x={FX} y={Y_SVC} w={200} h={52} opacity={s.get(S.svc)} label="read service" labelSize={26} />
      {edge > 0.01 ? (
        <g opacity={edge}>
          <rect x={FX - 48} y={Y_EDGE - 19} width={96} height={38} rx={19} fill="#0c2233" stroke={EDGE} strokeWidth={1.5} />
          <Label x={FX} y={Y_EDGE - 1} text="edge" size={28} weight={800} color="#e0f4ff" />
        </g>
      ) : null}
      {mem > 0.01 ? (
        <g opacity={mem}>
          <rect x={FX - 70} y={Y_MEM - 19} width={140} height={38} rx={12} fill="#1d1538" stroke={MEM} strokeWidth={1.5} />
          <Label x={FX} y={Y_MEM} text="memory" size={28} weight={800} color="#efe8ff" />
        </g>
      ) : null}

      {/* the walkthrough request */}
      {wpt ? (
        <g>
          <Glow uid={UID} kind="gAmber" x={wpt.x} y={wpt.y} r={34} />
          <circle cx={wpt.x} cy={wpt.y} r={11} fill={AMBER} />
          {carrying ? <PasteCard uid={UID} x={wpt.x + 34} y={wpt.y} w={36} h={46} tag={false} lines={3} /> : null}
        </g>
      ) : null}

      {/* ── the link at the top ── */}
      <LinkPlate uid={UID} x={FX} y={58} slot={28} opacity={Math.max(s.get(S.plate), s.get(S.plateBack))} glow={0.6 + 0.6 * bump(s.get(S.click))} />
      {s.get(S.click) > 0.01 && s.get(S.click) < 0.999 ? <circle cx={FX + 60} cy={58} r={lerp(8, 50, s.get(S.click))} fill="none" stroke={AMBER} strokeWidth={3} opacity={1 - s.get(S.click)} /> : null}

      {/* ── line 0: the rate ── */}
      <Label x={980} y={150} text="40 reads / second" size={44} weight={800} opacity={s.get(S.rate)} />
      <Label x={980} y={196} text="on average" size={28} color={SOFT} opacity={s.get(S.rate)} />
      <Label x={980} y={262} text="peak: higher" size={34} color={RED} weight={800} opacity={s.get(S.peak)} />

      {/* ── line 2: reads per link ── */}
      {s.get(S.bars) > 0.001
        ? (() => {
            const toCache = smooth(s.get(S.toCache));
            const els: ReactElement[] = [];
            BARS.forEach((h, i) => {
              const u = clamp01(s.get(S.bars) * (BARS.length + 4) - i * 1);
              if (u <= 0) return;
              const tall = h > 0.5;
              const bh = h * BAR_H * smooth(u);
              let x = BAR_X0 + i * (BAR_W + BAR_GAP);
              let y = BAR_BASE - bh;
              let w = BAR_W;
              let hh = bh;
              let op = 1;
              if (toCache > 0) {
                if (tall) {
                  const slot = [0, 2, 5, 10].indexOf(i);
                  x = lerp(x, FX - 90 + slot * 50, toCache);
                  y = lerp(y, Y_MEM - 14, toCache);
                  w = lerp(BAR_W, 28, toCache);
                  hh = lerp(bh, 28, toCache);
                  op = 1 - clamp01((toCache - 0.8) * 5);
                } else op = 1 - toCache;
              }
              const glow = tall ? s.get(S.hot) : 0;
              els.push(<rect key={i} x={x} y={y} width={w} height={hh} rx={4} fill={mix('#6b7a95', AMBER, glow)} opacity={op} />);
            });
            return (
              <g>
                <line x1={BAR_X0 - 10} y1={BAR_BASE} x2={BAR_X0 + BARS.length * (BAR_W + BAR_GAP) + 4} y2={BAR_BASE} stroke={SOFT} strokeWidth={2} opacity={s.get(S.barsLab)} />
                {els}
              </g>
            );
          })()
        : null}
      <Label x={BAR_X0} y={196} text="reads per link" size={32} weight={700} anchor="start" opacity={s.get(S.barsLab)} />
      <Label x={BAR_X0} y={504} text="an example, not measured" size={24} color={SOFT} weight={500} anchor="start" opacity={s.get(S.barsLab)} />

      {/* ── line 3: the cache's names ── */}
      <Label x={FX + hwMem + 30} y={Y_MEM - 14} text="memory cache" size={30} color={MEM} weight={800} anchor="start" opacity={s.get(S.memLab) * (1 - s.get(S.shelf))} />
      <Label x={FX + hwMem + 30} y={Y_MEM + 20} text="Redis / Memcached" size={26} color={SOFT} anchor="start" opacity={s.get(S.redis)} />
      <Label x={FX - hwMem - 30} y={Y_MEM} text="hit" size={30} color={GREEN_LIT} weight={800} anchor="end" opacity={s.get(S.hitLab)} />
      <Label x={FX - 160} y={Y_DB} text="miss" size={30} color={AMBER} weight={800} anchor="end" opacity={s.get(S.missLab)} />

      {/* ── line 4: reading 1 MB ── */}
      <Label x={LAT_X0} y={176} text="reading 1 MB (primer's table)" size={30} weight={700} anchor="start" opacity={s.get(S.latLab)} />
      {LANES.map((ln, i) => {
        const op = [s.get(S.lane0), s.get(S.lane1), s.get(S.lane2)][i];
        if (op <= 0.01) return null;
        const full = ln.us * PX_PER_US;
        const grown = Math.min(full, Math.max(0, (clock - S.L_START[i]) * GROW));
        const maxW = 1240 - LAT_X0;
        const w = Math.min(grown, maxW);
        const lab = [s.get(S.lab0), s.get(S.lab1), s.get(S.lab2)][i];
        const col = i === 0 ? MEM : i === 1 ? '#9fb3d1' : '#6b7a95';
        return (
          <g key={ln.name} opacity={op}>
            <rect x={LAT_X0} y={ln.y - 14} width={maxW} height={28} rx={6} fill="#141c2c" opacity={0.6} />
            <rect x={LAT_X0} y={ln.y - 14} width={Math.max(4, w)} height={28} rx={Math.min(6, Math.max(2, w / 2))} fill={col} />
            <Label x={LAT_X0} y={ln.y - 40} text={ln.label} size={28} weight={700} anchor="start" opacity={lab > 0.01 ? lab : 0} />
            <Label x={LAT_X0} y={ln.y - 40} text={i === 0 ? 'memory' : i === 1 ? 'SSD' : 'spinning disk'} size={28} weight={700} anchor="start" opacity={1 - lab} />
          </g>
        );
      })}

      {/* ── line 5: the LRU shelf ── */}
      {shelf > 0.01 ? (
        <g opacity={shelf}>
          <path d={`M${FX + hwMem + 8},${Y_MEM} L${SH_X0 - 10},${SH_Y}`} stroke={MEM} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.7} />
          {Array.from({ length: 5 }, (_, i) => (
            <rect key={i} x={shX(i) - SH_W / 2} y={SH_Y - 26} width={SH_W} height={52} rx={8} fill="#1a1530" stroke={MEM} strokeOpacity={0.5} strokeWidth={1.5} />
          ))}
          {Array.from({ length: 4 }, (_, i) => (
            <path key={i} d={`M${shX(i) + SH_W / 2 - 2},${SH_Y + 38} l6,-5 l-6,-5`} fill="none" stroke={MEM} strokeWidth={2} opacity={0.6} />
          ))}
          {NAMES.map((n, i) => {
            const s0 = SLOT0[i];
            const s1 = SLOT1[i];
            const s2 = SLOT2[i];
            let slot = s0;
            let lift = 0;
            if (front > 0) {
              slot = lerp(s0, s1, front);
              if (i === 3) lift = bump(front) * 60;
            }
            if (insert > 0) slot = lerp(s1, s2, insert);
            let x = s0 < 0 && insert <= 0 ? shX(0) : shX(slot);
            let y = SH_Y - lift;
            let op = 1;
            if (i === 5) {
              if (insert <= 0) return null;
              y = lerp(SH_Y - 110, SH_Y, insert);
              x = shX(0);
              op = insert;
            }
            if (i === 4 && insert > 0) y = SH_Y + insert * 44;
            if (i === 4 && fall > 0) {
              y = SH_Y + 44 + fall * fall * 200;
              op = 1 - fall;
              x = shX(4.35);
            }
            const isHit = i === 3 ? bump(s.get(S.hit)) : 0;
            const held = i === 3 ? s.get(S.hitHold) : 0;
            return (
              <g key={n} opacity={op}>
                {isHit > 0.01 ? <Glow uid={UID} kind="gAmber" x={x} y={y} r={70} opacity={isHit} /> : null}
                {held > 0.01 ? <rect x={x - SH_W / 2 + 1} y={y - 25} width={SH_W - 2} height={50} rx={8} fill={AMBER} fillOpacity={0.12} stroke={AMBER} strokeWidth={3} opacity={held} /> : null}
                <text x={x} y={y + 1} fontSize={22} fontFamily={mono} fontWeight={700} fill={i === 4 && fall > 0 ? RED : held > 0.5 ? AMBER_TEXT : '#efe8ff'} textAnchor="middle" dominantBaseline="middle">
                  {n}
                </text>
              </g>
            );
          })}
          {s.get(S.hit) > 0.01 && s.get(S.hit) < 0.999 ? <circle cx={shX(3)} cy={lerp(SH_Y - 120, SH_Y - 30, s.get(S.hit))} r={9} fill={AMBER} /> : null}
          <Label x={shX(0)} y={SH_Y - 58} text="head" size={28} weight={700} />
          <Label x={shX(4)} y={SH_Y - 58} text="tail" size={28} weight={700} />
          <Label x={SH_X0 + 257} y={SH_Y + 70} text="made-up names" size={24} color={SOFT} weight={500} />
        </g>
      ) : null}
      <Label x={SH_X0 + 257} y={SH_Y + 120} text="least recently used leaves first" size={28} color={MEM} weight={700} opacity={s.get(S.lruLab)} />

      {/* ── line 7: the edge servers on a globe ── */}
      {globeOp > 0.01 ? (
        <g opacity={globeOp}>
          <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill={`url(#${UID}-globe)`} stroke={EDGE} strokeOpacity={0.5} strokeWidth={1.5} />
          <path d={gpath(GRATICULE) ?? ''} fill="none" stroke={EDGE} strokeOpacity={0.22} strokeWidth={1} />
          {EDGE_SITES.map((p, i) => {
            const xy = proj(p);
            const visible = gpath({ type: 'Point', coordinates: p }) !== null;
            if (!xy || !visible) return null;
            return <circle key={i} cx={xy[0]} cy={xy[1]} r={5.5} fill={EDGE} opacity={0.85 + 0.15 * Math.sin(clock * 4 + i)} />;
          })}
          {s.get(S.reader) > 0.01
            ? (() => {
                const site = EDGE_SITES[3];
                const xy = proj(site);
                const vis2 = gpath({ type: 'Point', coordinates: site }) !== null;
                if (!xy || !vis2) return null;
                return (
                  <g opacity={s.get(S.reader)}>
                    <circle cx={xy[0] + 14} cy={xy[1] + 10} r={7} fill={AMBER} />
                    <circle cx={xy[0]} cy={xy[1]} r={16} fill="none" stroke={GREEN_LIT} strokeWidth={2} />
                  </g>
                );
              })()
            : null}
          <path d={`M${FX + hwTop + 10},${Y_EDGE} L${GLOBE.x - GLOBE.r - 8},${GLOBE.y - 40}`} stroke={EDGE} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
          <Label x={GLOBE.x} y={GLOBE.y + GLOBE.r + 34} text="CDN: edge servers" size={30} color={EDGE} weight={800} />
          <Label x={GLOBE.x} y={GLOBE.y + GLOBE.r + 70} text="near the reader" size={26} color={SOFT} opacity={s.get(S.reader)} />
        </g>
      ) : null}
      <Label x={FX + hwTop + 20} y={Y_EDGE + 62} text="served at the edge" size={26} color={GREEN_LIT} weight={700} anchor="start" opacity={s.get(S.atEdge)} />
      {s.get(S.atEdge) > 0.01 ? <Tick x={FX + hwTop + 30} y={Y_EDGE + 100} s={16} opacity={s.get(S.atEdge)} /> : null}

      {/* ── line 8: what each layer catches ── */}
      {[
        { y: Y_EDGE, t: 'edge: recently requested', c: EDGE, p: s.get(S.b0), hw: hwTop },
        { y: Y_MEM, t: 'memory: the popular', c: MEM, p: s.get(S.b1), hw: hwMem },
        { y: Y_DB, t: 'read replicas: what is left', c: TEAL, p: s.get(S.b2), hw: hwDb },
      ].map((b) =>
        b.p > 0.01 ? (
          <g key={b.t} opacity={b.p}>
            <path d={`M${FX + b.hw + 24},${b.y - 22} l10,0 l0,44 l-10,0`} fill="none" stroke={b.c} strokeWidth={3} />
            <Label x={FX + b.hw + 50} y={b.y} text={b.t} size={30} color={b.c} weight={700} anchor="start" />
          </g>
        ) : null,
      )}

      {/* ── line 9: the promise ── */}
      <Stopwatch uid={UID} x={1000} y={lerp(540, 460, smooth(s.get(S.watch)))} r={72} opacity={s.get(S.watch)} sweep={clock * 0.5} tick={s.get(S.tick)} />
      <Label x={1000} y={300} text="following a link" size={30} color={GREEN_LIT} weight={700} opacity={s.get(S.watch)} />
      <Label x={1000} y={336} text="should be fast  ✓" size={30} color={GREEN_LIT} weight={700} opacity={s.get(S.watch)} />
      <Label x={1000} y={248} text="the promise from the envelope math" size={24} color={SOFT} opacity={s.get(S.promise)} />
    </Camera>
  );
}

export const vizScene = () => scene;
