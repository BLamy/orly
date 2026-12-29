// TanStack DB, chapter 1: an app's request staircase between screen and backend, replaced by one client store in the middle.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Arrow,
  BLUE,
  CARD,
  CastDefs,
  Clock,
  DIM,
  FONT,
  Glow,
  INK,
  Label,
  MAG,
  MONO,
  Note,
  RED,
  ReqDot,
  RowCard,
  SERVER,
  Server,
  StoreBox,
  clamp,
  lerp,
  pathD,
  quad,
  smooth,
  span,
  stag,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const P = 'tanstack-db-1';

// ───────────────────────── layout ─────────────────────────
// The app is drawn at 320×380 and scaled; the backend at 150×300.
const APP_W = 320;
const APP_H = 380;
type Box = { x: number; y: number; s: number };
const APP_A: Box = { x: 50, y: 110, s: 1 };
const APP_B: Box = { x: 60, y: 205, s: 0.72 };
const SRV_W = 150;
const SRV_H = 300;
const SRV_A: Box = { x: 1070, y: 150, s: 1 };
const SRV_B: Box = { x: 1085, y: 205, s: 0.9 };
const boxAt = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });

// The staircase: four requests, each starting where the one above ends.
const BARS = ['config', 'filters', 'list', 'stats'];
const BAR_W = 150;
const BAR_H = 46;
const barX = (i: number) => 420 + BAR_W * i;
const barY = (i: number) => 223 + 65 * i;

// The store, from line 5 on.
const ST = { x: 380, y: 180, w: 440, h: 300 };
const COL_X = [495, 705];
const ROW_Y = (i: number) => 262 + 42 * i;
const GAP_X = 952; // middle of the gap between store and backend

// Made-up routes (from the plan).
const ROUTES = ['/home-screen', '/stats-screen', '/list-screen', '/filters-screen'];
const routeY = (i: number) => 200 + 56 * i;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = ch('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the app
  const appIn = ch('appIn', 0);
  tl.tween(appIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const nList = ch('nList', 0);
  const nFilters = ch('nFilters', 0);
  const nStats = ch('nStats', 0);
  tl.tween(nList, 1, { at: voice.on(0, 'list'), dur: 0.4, ease: ease.enter });
  tl.tween(nFilters, 1, { at: voice.on(0, 'filters'), dur: 0.4, ease: ease.enter });
  tl.tween(nStats, 1, { at: voice.on(0, 'stats'), dur: 0.4, ease: ease.enter });
  const sweep = ch('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(0, 'feels fast'), dur: 1.3, ease: ease.move });
  const need = ch('need', 0);
  tl.tween(need, 1, { at: voice.on(0, 'needs'), dur: 0.5, ease: ease.enter });
  const wire = ch('wire', 0);
  tl.tween(wire, 1, { at: voice.on(0, 'needs'), dur: 0.9, ease: ease.draw });

  // line 1: the staircase
  const fetch = ch('fetch', 0);
  tl.tween(fetch, 1, { at: voice.on(1, 'fetches'), dur: 1.1, ease: ease.move });
  const bars = BARS.map((n) => ch(`bar-${n}`, 0));
  tl.tween(bars[0], 1, { at: voice.on(1, 'The filters'), dur: 1.3, ease: ease.linear });
  tl.tween(bars[1], 1, { at: voice.on(1, 'config'), dur: 0.9, ease: ease.linear });
  tl.tween(bars[2], 1, { at: voice.on(1, 'list'), dur: 1.0, ease: ease.linear });
  tl.tween(bars[3], 1, { at: voice.on(1, 'the stats'), dur: 1.2, ease: ease.linear });
  const joints = ch('joints', 0);
  tl.tween(joints, 1, { at: voice.on(1, 'queue'), dur: 1.4, ease: ease.linear });

  // line 2: its name
  const outline = ch('outline', 0);
  tl.tween(outline, 1, { at: voice.on(2, 'staircase'), dur: 1.3, ease: ease.draw });
  const wfName = ch('wfName', 0);
  tl.tween(wfName, 1, { at: voice.on(2, 'network'), dur: 0.5, ease: ease.enter });
  const trip = ch('trip', 0);
  tl.tween(trip, 1, { at: voice.on(2, 'full round trip'), dur: 0.5, ease: ease.enter });
  const wait = ch('wait', 0);
  tl.tween(wait, 1, { at: voice.on(2, 'your user'), dur: 0.5, ease: ease.enter });
  const l2Out = ch('l2Out', 0);
  tl.tween(l2Out, 1, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // line 3: the same rows, twice
  const todosTag = ch('todosTag', 0);
  tl.tween(todosTag, 1, { at: voice.on(3, 'want'), dur: 0.5, ease: ease.pop });
  const dup = ch('dup', 0);
  tl.tween(dup, 1, { at: voice.on(3, 'data'), dur: 1.1, ease: ease.move });
  const dup2 = ch('dup2', 0);
  tl.tween(dup2, 1, { at: voice.on(3, 'data') + 0.75, dur: 1.1, ease: ease.move });
  const twice = ch('twice', 0);
  tl.tween(twice, 1, { at: voice.on(3, 'twice'), dur: 0.4, ease: ease.enter });

  // line 4: endpoint sprawl
  const chartOut = ch('chartOut', 0);
  tl.tween(chartOut, 1, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 900, y: 285, k: 1.38 }, { at: voice.at(4) + 0.2, dur: 1.3, ease: ease.move });
  const routes = ch('routes', 0);
  tl.tween(routes, 1, { at: voice.on(4, 'grows'), dur: 2.2, ease: ease.linear });
  const sprawl = ch('sprawl', 0);
  tl.tween(sprawl, 1, { at: voice.on(4, 'endpoint sprawl'), dur: 0.6, ease: ease.pop });
  const stubs = ch('stubs', 0);
  tl.tween(stubs, 1, { at: voice.on(4, 'each one'), dur: 1.4, ease: ease.linear });

  // line 5: the store arrives
  tl.tween(cam, CAMERA_HOME, { at: voice.at(5), dur: 1.3, ease: ease.move });
  const routesOut = ch('routesOut', 0);
  tl.tween(routesOut, 1, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const phase = ch('phase', 0);
  tl.tween(phase, 1, { at: voice.on(5, 'put') - 0.3, dur: 1.4, ease: ease.move });
  const storeIn = ch('storeIn', 0);
  tl.tween(storeIn, 1, { at: voice.on(5, 'real client store'), dur: 0.9, ease: ease.enter });
  const talk = ch('talk', 0);
  tl.tween(talk, 1, { at: voice.on(5, 'both sides'), dur: 0.8, ease: ease.draw });

  // line 6: one bulk load, two collections
  const bulk = ch('bulk', 0);
  tl.tween(bulk, 1, { at: voice.on(6, 'load'), dur: 1.6, ease: ease.move });
  const fill = ch('fill', 0);
  tl.tween(fill, 1, { at: voice.on(6, 'load') + 1.0, dur: 1.0, ease: ease.linear });
  const split = ch('split', 0);
  tl.tween(split, 1, { at: voice.on(6, 'normalized'), dur: 1.0, ease: ease.move });
  const oneCopy = ch('oneCopy', 0);
  tl.tween(oneCopy, 1, { at: voice.on(6, 'normalized'), dur: 0.5, ease: ease.enter });
  const nTodos = ch('nTodos', 0);
  tl.tween(nTodos, 1, { at: voice.on(6, 'todos'), dur: 0.4, ease: ease.pop });
  const nConfig = ch('nConfig', 0);
  tl.tween(nConfig, 1, { at: voice.on(6, 'config'), dur: 0.4, ease: ease.pop });
  const l6Out = ch('l6Out', 0);
  tl.tween(l6Out, 1, { at: voice.at(7), dur: 0.5, ease: ease.move });

  // line 7: local reads
  const stopFetch = ch('stopFetch', 0);
  tl.tween(stopFetch, 1, { at: voice.on(7, 'stop fetching'), dur: 0.8, ease: ease.move });
  const reads = ch('reads', 0);
  tl.tween(reads, 1, { at: voice.on(7, 'query the store'), dur: 0.6, ease: ease.enter });
  const backDim = ch('backDim', 0);
  tl.tween(backDim, 1, { at: voice.on(7, 'store,'), dur: 0.8, ease: ease.move });
  tl.tween(backDim, 0, { at: voice.on(9, 'send') - 0.6, dur: 0.6, ease: ease.move });
  const ms = ch('ms', 0);
  tl.tween(ms, 1, { at: voice.on(7, 'under a millisecond'), dur: 0.5, ease: ease.pop });
  const eager = ch('eager', 0);
  tl.tween(eager, 1, { at: voice.on(7, 'Eager'), dur: 0.5, ease: ease.enter });
  const eagerNum = ch('eagerNum', 0);
  tl.tween(eagerNum, 1, { at: voice.on(7, '10,000'), dur: 0.4, ease: ease.pop });
  const onDemand = ch('onDemand', 0);
  tl.tween(onDemand, 1, { at: voice.on(7, 'big sets'), dur: 0.5, ease: ease.enter });

  // line 8: the timing chart again
  const chart = ch('chart', 0);
  tl.tween(chart, 1, { at: voice.on(8, 'timing chart'), dur: 0.6, ease: ease.enter });
  const collapse = ch('collapse', 0);
  tl.tween(collapse, 1, { at: voice.on(8, 'collapses'), dur: 1.2, ease: ease.move });
  const ticks = ch('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(8, 'instant'), dur: 1.3, ease: ease.linear });

  // line 9: writes
  const l8Out = ch('l8Out', 0);
  tl.tween(l8Out, 1, { at: voice.at(9) + 0.2, dur: 0.6, ease: ease.move });
  const newTodo = ch('newTodo', 0);
  tl.tween(newTodo, 1, { at: voice.on(9, 'land') - 0.1, dur: 0.7, ease: ease.enter });
  const sync = ch('sync', 0);
  tl.tween(sync, 1, { at: voice.on(9, 'send'), dur: 1.0, ease: ease.draw });
  const syncDot = ch('syncDot', 0);
  tl.tween(syncDot, 1, { at: voice.on(9, 'send') + 0.3, dur: 1.6, ease: ease.move });
  const ch3 = ch('ch3', 0);
  tl.tween(ch3, 1, { at: voice.on(9, 'its own chapter'), dur: 0.5, ease: ease.pop });

  // line 10: one shape
  const l9Out = ch('l9Out', 0);
  tl.tween(l9Out, 1, { at: voice.at(10), dur: 0.6, ease: ease.move });
  const cap1 = ch('cap1', 0);
  const cap2 = ch('cap2', 0);
  const cap3 = ch('cap3', 0);
  tl.tween(cap1, 1, { at: voice.on(10, 'loaded'), dur: 0.5, ease: ease.enter });
  tl.tween(cap2, 1, { at: voice.on(10, 'queried'), dur: 0.5, ease: ease.enter });
  tl.tween(cap3, 1, { at: voice.on(10, 'synced'), dur: 0.5, ease: ease.enter });
  const settled = ch('settled', 0);
  tl.tween(settled, 1, { at: voice.on(10, 'synced'), dur: 0.8, ease: ease.move });
  const hold = ch('hold', 0);
  tl.tween(hold, 1, { at: voice.on(10, 'Hold'), dur: 1.5, ease: ease.draw });

  return {
    tl, cam, clock, appIn, nList, nFilters, nStats, sweep, need, wire, fetch, bars, joints, outline, wfName, trip, wait,
    l2Out, todosTag, dup, dup2, twice, chartOut, routes, sprawl, stubs, routesOut, phase, storeIn, talk, bulk, fill,
    split, oneCopy, nTodos, nConfig, l6Out, stopFetch, reads, backDim, ms, eager, eagerNum, onDemand, chart, collapse,
    ticks, l8Out, newTodo, sync, syncDot, ch3, l9Out, cap1, cap2, cap3, settled, hold,
  };
}
const scene = buildScene();

// ───────────────────────── the app ─────────────────────────
const PANELS = {
  filters: { x: 16, y: 50, w: 288, h: 54 },
  list: { x: 16, y: 118, w: 170, h: 246 },
  stats: { x: 198, y: 118, w: 106, h: 246 },
};
const STAT_H = [0.45, 0.8, 0.6, 0.95];

function App({
  box, op, clock, sweep, need, loaded, names,
}: {
  box: Box;
  op: number;
  clock: number;
  sweep: number;
  need: number;
  loaded: [number, number, number];
  names: [number, number, number];
}) {
  if (op <= 0.001) return null;
  const [lf, ll, ls] = loaded;
  const shim = (k: number) => need * (1 - k);
  const panel = (key: keyof typeof PANELS, name: string, nameOp: number, load: number, body: ReactElement) => {
    const p = PANELS[key];
    return (
      <g>
        <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={12} fill="#1b2130" stroke="#3a4458" strokeWidth={2} />
        <g opacity={1 - shim(load) * 0.92}>{body}</g>
        {shim(load) > 0.01 && (
          <g opacity={shim(load)} clipPath={`url(#${P}-clip-${key})`}>
            <rect x={p.x + 10} y={p.y + 36} width={p.w - 20} height={Math.max(8, p.h - 48)} rx={8} fill="#2a3142" />
            <rect x={p.x - 120 + ((clock * 0.7) % 1) * (p.w + 240)} y={p.y + 36} width={120} height={Math.max(8, p.h - 48)} fill={`url(#${P}-shimmer)`} />
          </g>
        )}
        <text x={p.x + 12} y={p.y + 20} fontSize={24} fontFamily={FONT} fontWeight={700} fill={INK} opacity={nameOp} dominantBaseline="middle">
          {name}
        </text>
      </g>
    );
  };
  const f = PANELS.filters;
  const l = PANELS.list;
  const s = PANELS.stats;
  return (
    <g transform={`translate(${box.x},${box.y}) scale(${box.s})`} opacity={op}>
      <defs>
        <clipPath id={`${P}-app`}>
          <rect x={0} y={0} width={APP_W} height={APP_H} rx={22} />
        </clipPath>
        {(Object.keys(PANELS) as (keyof typeof PANELS)[]).map((k) => {
          const p = PANELS[k];
          return (
            <clipPath key={k} id={`${P}-clip-${k}`}>
              <rect x={p.x + 10} y={p.y + 36} width={p.w - 20} height={Math.max(8, p.h - 48)} rx={8} />
            </clipPath>
          );
        })}
      </defs>
      <rect x={6} y={12} width={APP_W} height={APP_H} rx={22} fill="#05070c" opacity={0.5} />
      <rect x={0} y={0} width={APP_W} height={APP_H} rx={22} fill="#121722" stroke="#5d6a82" strokeWidth={3} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={22 + i * 18} cy={22} r={5.5} fill={['#fb7185', '#fbbf24', '#34d399'][i]} opacity={0.8} />
      ))}
      {panel(
        'filters',
        'filters',
        names[1],
        lf,
        <g>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={f.x + 110 + i * 60} y={f.y + 14} width={50} height={26} rx={13} fill={i === 0 ? MAG : '#3a4458'} opacity={0.9} />
          ))}
        </g>,
      )}
      {panel(
        'list',
        'list',
        names[0],
        ll,
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={l.x + 12} y={l.y + 44 + i * 38} width={l.w - 24} height={28} rx={6} fill={CARD} opacity={0.92} />
              <rect x={l.x + 22} y={l.y + 54 + i * 38} width={(l.w - 50) * (0.5 + 0.1 * ((i * 3) % 4))} height={8} rx={4} fill="#9aa3b3" />
            </g>
          ))}
        </g>,
      )}
      {panel(
        'stats',
        'stats',
        names[2],
        ls,
        <g>
          {STAT_H.map((hgt, i) => (
            <rect key={i} x={s.x + 14 + i * 21} y={s.y + s.h - 16 - hgt * 160} width={14} height={hgt * 160} rx={3} fill={i === 3 ? MAG : '#7f8aa3'} />
          ))}
        </g>,
      )}
      {sweep > 0 && sweep < 1 && (
        <g clipPath={`url(#${P}-app)`}>
          <rect x={-160 + sweep * (APP_W + 260)} y={-40} width={70} height={APP_H + 80} fill="#ffffff" opacity={0.16 * Math.sin(sweep * Math.PI)} transform={`skewX(-18)`} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── geometry helpers ─────────────────────────
const appRight = (b: Box, dy: number): Pt => [b.x + APP_W * b.s, b.y + dy * b.s];
const srvLeft = (b: Box, dy: number): Pt => [b.x, b.y + dy * b.s];
function wirePts(a: Pt, b: Pt, n = 48): Pt[] {
  const c: Pt = [(a[0] + b[0]) / 2, 40];
  return Array.from({ length: n + 1 }, (_, i) => quad(a, c, b, i / n));
}
const along = (pts: Pt[], f: number): Pt => {
  const x = clamp(f) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(x));
  const u = x - i;
  return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
};

// a mini block of three rows (the duplicated todos)
function RowBlock({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      <rect x={x - 46} y={y - 34} width={92} height={68} rx={10} fill={RED} opacity={0.18} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x - 36} y={y - 26 + i * 18} width={72} height={14} rx={3} fill={CARD} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(scene.clock);
  const phase = v(scene.phase);
  const appBox = boxAt(APP_A, APP_B, phase);
  const srvBox = boxAt(SRV_A, SRV_B, phase);
  const bars = scene.bars.map((b) => s.get(b));
  const chartOut = v(scene.chartOut);
  const keep = 1 - chartOut;
  const l2Out = v(scene.l2Out);
  const loaded: [number, number, number] = [span(bars[1], 0.9, 1), span(bars[2], 0.9, 1), span(bars[3], 0.9, 1)];
  const namesOut = 1 - chartOut;
  const names: [number, number, number] = [v(scene.nList) * namesOut, v(scene.nFilters) * namesOut, v(scene.nStats) * namesOut];
  const need = v(scene.need);

  // the wire over the top, app → backend
  const wA = appRight(appBox, 40);
  const wB = srvLeft(srvBox, 40);
  const wire = wirePts(wA, wB);
  const wireU = v(scene.wire);
  const stopFetch = v(scene.stopFetch);
  const wireOp = (1 - stopFetch) * (wireU > 0 ? 1 : 0);
  const glintF = (clock * 0.45) % 1;

  // staircase
  const fetch = v(scene.fetch);
  const joints = v(scene.joints);
  const outline = v(scene.outline);
  const trip = v(scene.trip) * (1 - l2Out);
  const wfName = v(scene.wfName) * (1 - l2Out);
  const wait = v(scene.wait) * (1 - l2Out);
  const todosTag = v(scene.todosTag) * keep;
  const dup = v(scene.dup);
  const dup2 = v(scene.dup2);
  const twice = v(scene.twice) * keep;

  // endpoint sprawl
  const routesOut = v(scene.routesOut);
  const routes = v(scene.routes) * (1 - routesOut);
  const sprawl = v(scene.sprawl) * (1 - routesOut);
  const stubs = v(scene.stubs) * (1 - routesOut);

  // store
  const storeIn = v(scene.storeIn);
  const talk = v(scene.talk);
  const bulk = v(scene.bulk);
  const fill = v(scene.fill);
  const split = v(scene.split);
  const l6Out = v(scene.l6Out);
  const reads = v(scene.reads);
  const backDim = v(scene.backDim);
  const ms = v(scene.ms);
  const l8Out = v(scene.l8Out);
  const eager = v(scene.eager) * (1 - l8Out);
  const eagerNum = v(scene.eagerNum) * (1 - l8Out);
  const onDemand = v(scene.onDemand) * (1 - l8Out);
  const chart = v(scene.chart) * (1 - l8Out);
  const collapse = v(scene.collapse);
  const ticks = v(scene.ticks);
  const newTodo = v(scene.newTodo);
  const l9Out = v(scene.l9Out);
  const sync = v(scene.sync);
  const syncDot = v(scene.syncDot);
  const ch3 = v(scene.ch3) * (1 - l9Out);
  const settled = v(scene.settled);
  const hold = v(scene.hold);
  const cap1 = v(scene.cap1);
  const cap2 = v(scene.cap2);
  const cap3 = v(scene.cap3);

  const storeY = ST.y + (1 - storeIn) * 40;
  const storeMid = ST.y + ST.h / 2;
  const talkY = 340;
  const appEdge = appRight(appBox, 0)[0];
  const srvEdge = srvBox.x;

  // row cards in the store: 4 todos, 3 config. They fill at the middle, then split into two stacks.
  const cards: ReactElement[] = [];
  const counts = [4, 3];
  let k = 0;
  for (let c = 0; c < 2; c++) {
    for (let i = 0; i < counts[c]; i++, k++) {
      const u = stag(fill, k, 7, 0.45);
      if (u <= 0) continue;
      const x = lerp(600, COL_X[c], split);
      cards.push(<RowCard key={`c${c}-${i}`} p={P} x={x} y={ROW_Y(i) + (1 - smooth(u)) * -20} w={180} h={34} lines op={smooth(u) * storeIn} />);
    }
  }

  // the bulk bar, backend → store
  const bulkX = lerp(srvEdge - 10, ST.x + ST.w - 40, bulk);
  const bulkOp = bulk > 0 && bulk < 1 ? Math.min(1, bulk * 6, (1 - bulk) * 5) : 0;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      <defs>
        <linearGradient id={`${P}-shimmer`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${P}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb2ff" />
          <stop offset="1" stopColor="#3d78e0" />
        </linearGradient>
      </defs>

      {hold > 0 && <ellipse cx={640} cy={340} rx={640 * hold} ry={190} fill={`url(#${P}-glow)`} opacity={0.55 * hold} />}
      {/* the wire over the top: the network */}
      {wireOp > 0.001 && (
        <g opacity={wireOp}>
          <path d={pathD(wire.slice(0, Math.max(2, Math.round(wireU * wire.length))))} fill="none" stroke={BLUE} strokeWidth={3} strokeOpacity={0.55} strokeDasharray="2 9" strokeLinecap="round" />
          {wireU >= 1 && <ReqDot p={P} {...ptObj(along(wire, glintF))} r={5} op={0.8} />}
        </g>
      )}

      {/* the backend */}
      <g transform={`translate(${srvBox.x},${srvBox.y}) scale(${srvBox.s})`}>
        <Server p={P} x={0} y={0} w={SRV_W} h={SRV_H} op={v(scene.appIn)} clock={clock} dim={backDim * 0.85} />
      </g>
      <Label x={srvBox.x + (SRV_W * srvBox.s) / 2} y={srvBox.y - 28} text="backend" size={30} color={SERVER} op={v(scene.appIn) * (1 - backDim * 0.5)} />

      {/* endpoint sprawl: route tags grow out of the backend */}
      {routes > 0.001 &&
        ROUTES.map((r, i) => {
          const u = smooth(stag(v(scene.routes), i, 4, 0.5));
          if (u <= 0) return null;
          const y = routeY(i);
          const x1 = 1062;
          const x0 = x1 - 212 * u;
          const st = smooth(stag(v(scene.stubs), i, 4, 0.5)) * (1 - routesOut);
          return (
            <g key={r} opacity={(1 - routesOut) * u}>
              <rect x={x0} y={y - 21} width={x1 - x0} height={42} rx={10} fill="#232938" stroke={sprawl > 0 ? RED : SERVER} strokeWidth={2.5} />
              <text x={x0 + 14} y={y + 1} fontSize={21} fontFamily={MONO} fill={INK} dominantBaseline="middle" opacity={span(u, 0.6, 1)}>
                {r}
              </text>
              {st > 0 &&
                [0, 1, 2].map((j) => (
                  <rect key={j} x={x0 - 92 + j * 26} y={y - 14 + j * 10} width={26 * clamp(st * 3 - j)} height={8} rx={3} fill={RED} opacity={0.9} />
                ))}
            </g>
          );
        })}
      <Label x={800} y={112} text="endpoint sprawl" size={42} color={RED} op={sprawl} weight={800} />
      <Note x={880} y={430} text="made-up routes, one per screen" op={smooth(span(routes, 0, 0.2)) * (1 - routesOut)} />

      {/* the staircase */}
      {keep > 0.001 && (
        <g opacity={keep}>
          {outline > 0 && (
            <path
              d={STAIR_OUTLINE}
              fill="none"
              stroke="#9cc3ff"
              strokeWidth={3}
              strokeLinejoin="round"
              strokeDasharray={2400}
              strokeDashoffset={2400 * (1 - outline)}
              opacity={0.85 * (1 - l2Out * 0.6)}
            />
          )}
          {BARS.map((name, i) => {
            const u = bars[i];
            const x = barX(i);
            const y = barY(i);
            // a request dot flies from its panel to where its request will start, and waits there
            const from = appRight(appBox, i === 0 || i === 1 ? 77 : 241);
            const dotF = smooth(stag(fetch, i, 4, 0.55));
            const dot: Pt = u > 0 ? [x + BAR_W * u, y] : quad(from, [lerp(from[0], x, 0.5), Math.min(from[1], y) - 40], [x, y], dotF);
            const waiting = u <= 0 && dotF >= 1;
            const hot = todosTag * (i >= 2 ? 1 : 0);
            return (
              <g key={name}>
                {u > 0 && (
                  <g>
                    <rect x={x} y={y - BAR_H / 2} width={BAR_W * u} height={BAR_H} rx={10} fill={`url(#${P}-bar)`} />
                    {hot > 0 && <rect x={x - 4} y={y - BAR_H / 2 - 4} width={BAR_W * u + 8} height={BAR_H + 8} rx={13} fill="none" stroke={RED} strokeWidth={4} opacity={hot} />}
                    <text x={x + BAR_W / 2 + 12} y={y + 1} fontSize={24} fontFamily={FONT} fontWeight={700} fill="#0b1630" textAnchor="middle" dominantBaseline="middle" opacity={span(u, 0.55, 0.9)}>
                      {name}
                    </text>
                    <Clock x={x + 20} y={y} r={13} turn={clock * 0.8} color="#0b1630" face="#e3eeff" op={trip} />
                  </g>
                )}
                {fetch > 0 && u < 1 && <ReqDot p={P} x={dot[0]} y={dot[1]} r={waiting ? 7 + 2 * Math.sin(clock * 6 + i) : 7} op={dotF > 0 ? 1 : 0} />}
                {i < 3 && joints > 0 && (
                  <line
                    x1={x + BAR_W}
                    y1={y + BAR_H / 2}
                    x2={x + BAR_W}
                    y2={lerp(y + BAR_H / 2, barY(i + 1) - BAR_H / 2, clamp(joints * 3 - i))}
                    stroke="#cfe0ff"
                    strokeWidth={3}
                    strokeDasharray="4 5"
                  />
                )}
              </g>
            );
          })}
          <Label x={barX(0) + 4} y={172} text="requests" size={26} color="#9cc3ff" anchor="start" op={smooth(span(fetch, 0, 0.4)) * (1 - l2Out)} />
          <Label x={565} y={392} text="network waterfall" size={36} color="#9cc3ff" op={wfName} weight={800} />
          <Label x={565} y={436} text="one round trip per step" size={24} color={INK} op={trip} weight={500} />
          <Clock x={880} y={474} r={13} turn={clock * 0.8} color={INK} op={wait} />
          <Label x={902} y={474} text="you wait here" size={24} color={INK} op={wait} anchor="start" weight={600} />
          {/* line 3: both want the todos */}
          <TodosTag x={935} y={barY(2)} op={todosTag} />
          <TodosTag x={795} y={barY(3)} op={todosTag} />
          <Label x={565} y={392} text="same rows, twice" size={34} color={RED} op={twice} weight={800} />
        </g>
      )}
      {/* the same rows cross the wire twice */}
      {[dup, dup2].map((d, i) => {
        if (d <= 0 || d >= 1 || keep <= 0) return null;
        const pt = along(wire, 1 - d);
        return <RowBlock key={i} x={pt[0]} y={pt[1]} op={Math.min(1, d * 8, (1 - d) * 8) * keep} />;
      })}

      {/* the app */}
      <App box={appBox} op={v(scene.appIn)} clock={clock} sweep={v(scene.sweep)} need={need} loaded={loaded} names={names} />

      {/* the store */}
      {storeIn > 0.001 && (
        <g>
          <StoreBox p={P} x={ST.x} y={storeY} w={ST.w} h={ST.h} op={storeIn} glow={0.35 + 0.15 * Math.sin(clock * 1.4) + hold * 0.4} glint={clock * 0.11} />
          <g transform={`translate(0,${storeY - ST.y})`}>
            {cards}
            <RowCard p={P} x={COL_X[0]} y={ROW_Y(4) - (1 - newTodo) * 220} w={180} h={34} title="new todo" size={21} optimistic={1 - settled} op={newTodo} />
            <Label x={COL_X[0]} y={226} text="todos" size={28} op={v(scene.nTodos) * storeIn} />
            <Label x={COL_X[1]} y={226} text="config" size={28} op={v(scene.nConfig) * storeIn} />
          </g>
          <g opacity={storeIn}>
            <rect x={600 - 100} y={storeY - 19} width={200} height={38} rx={19} fill={MAG} />
            <text x={600} y={storeY + 1} fontSize={24} fontFamily={FONT} fontWeight={800} fill="#ffffff" textAnchor="middle" dominantBaseline="middle">
              client store
            </text>
          </g>
        </g>
      )}

      {/* both sides talk to the store */}
      <Arrow a={[appEdge + 6, talkY]} b={[ST.x - 8, talkY]} color={MAG} width={5} u={talk} op={talk > 0 ? 1 - reads : 0} head={13} />
      <Arrow a={[srvEdge - 6, talkY]} b={[ST.x + ST.w + 8, talkY]} color={MAG} width={5} u={talk} op={(talk > 0 ? 1 : 0) * (1 - backDim * 0.6) * (1 - v(scene.eager))} head={13} />

      {/* line 6: one bulk load */}
      {bulkOp > 0 && (
        <g opacity={bulkOp}>
          <Glow x={bulkX + 90} y={talkY} r={90} color={BLUE} />
          <rect x={bulkX} y={talkY - 16} width={180} height={32} rx={16} fill={`url(#${P}-bar)`} />
        </g>
      )}
      <Label x={GAP_X} y={290} text="loaded once" size={28} op={smooth(span(bulk, 0, 0.25)) * (1 - l6Out)} />
      <Note x={GAP_X} y={396} text="one copy of each row" op={v(scene.oneCopy) * (1 - l6Out)} size={22} />

      {/* line 7: local reads */}
      {reads > 0.001 &&
        [77, 200, 300].map((dy, i) => {
          const y = appBox.y + dy * appBox.s;
          const a = appEdge + 6;
          const b = ST.x - 6;
          const ph = (clock * 1.6 + i * 0.33) % 1;
          const x = ph < 0.5 ? lerp(a, b, ph * 2) : lerp(b, a, (ph - 0.5) * 2);
          return (
            <g key={i} opacity={reads}>
              <line x1={a} y1={y} x2={b} y2={y} stroke={MAG} strokeWidth={3 + hold * 1.5} strokeOpacity={0.6 + hold * 0.4} />
              <circle cx={x} cy={y} r={6} fill="#ffd1ea" />
            </g>
          );
        })}
      {ms > 0.001 && (
        <g opacity={ms * (1 - l8Out)}>
          <Label x={335} y={70} text="usually" size={26} color={DIM} weight={600} />
          <Label x={335} y={122} text="< 1 ms" size={60} color="#ffd1ea" weight={800} />
        </g>
      )}
      {eager > 0.001 && (
        <g opacity={eager}>
          <rect x={GAP_X - 112} y={222} width={224} height={84} rx={16} fill="#181c27" stroke={GREEN_SOFT} strokeWidth={2.5} />
          <Label x={GAP_X} y={246} text="eager:" size={24} color={DIM} />
          <Label x={GAP_X} y={282} text="<10k rows" size={34} weight={800} op={eagerNum} />
        </g>
      )}
      {onDemand > 0.001 && (
        <g opacity={onDemand}>
          <rect x={GAP_X - 112} y={318} width={224} height={84} rx={16} fill="#181c27" stroke={SERVER} strokeWidth={2.5} />
          <Label x={GAP_X} y={342} text="on-demand:" size={24} color={DIM} />
          <Label x={GAP_X} y={378} text=">50k rows" size={34} weight={800} />
          <Note x={GAP_X} y={426} text="each query fetches" size={21} />
          <Note x={GAP_X} y={452} text="only its rows" size={21} />
        </g>
      )}

      {/* line 8: the timing chart again */}
      {chart > 0.001 && <TimingChart chart={chart} collapse={collapse} ticks={ticks} />}

      {/* line 9: writes sync behind the scenes */}
      {sync > 0.001 && (
        <g>
          <Arrow a={[ST.x + ST.w + 8, talkY]} b={[srvEdge - 8, talkY]} color={settled > 0 ? MAG : '#f9a8d4'} width={4} u={sync} dash="3 9" head={13} />
          {syncDot > 0 && syncDot < 1 && <ReqDot p={P} x={lerp(ST.x + ST.w + 8, srvEdge - 8, syncDot)} y={talkY} r={7} />}
          {['onInsert', 'onUpdate', 'onDelete'].map((h, i) => (
            <Label key={h} x={GAP_X} y={254 + i * 30} text={h} size={22} font={MONO} weight={600} color="#f9a8d4" op={smooth(span(sync, 0.2 + i * 0.2, 0.5 + i * 0.2)) * (1 - l9Out)} />
          ))}
        </g>
      )}
      {ch3 > 0.001 && (
        <g opacity={ch3}>
          <rect x={GAP_X - 70} y={378} width={140} height={40} rx={20} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={GAP_X} y={399} text="chapter 3" size={24} />
        </g>
      )}
      <Note x={COL_X[0]} y={510} text="new todo: an example" op={newTodo * (1 - l9Out)} size={21} />

      {/* line 10: one shape */}
      <Label x={200} y={116} text="queried locally" size={28} op={cap2} color="#ffd1ea" />
      <Label x={600} y={116} text="loaded once" size={28} op={cap1} color="#ffd1ea" />
      <Label x={1000} y={116} text="synced in the background" size={28} op={cap3} color="#ffd1ea" />
    </Camera>
  );
}

const GREEN_SOFT = '#34d399';
const ptObj = (p: Pt) => ({ x: p[0], y: p[1] });

function TodosTag({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      <rect x={x - 52} y={y - 19} width={104} height={38} rx={19} fill="#2a1520" stroke={RED} strokeWidth={2.5} />
      <text x={x} y={y + 1} fontSize={23} fontFamily={FONT} fontWeight={700} fill={RED} textAnchor="middle" dominantBaseline="middle">
        todos
      </text>
    </g>
  );
}

// the stepped outline that hugs the staircase
const STAIR_OUTLINE = (() => {
  const pad = 9;
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i < 4; i++) {
    const x0 = barX(i) - pad;
    const x1 = barX(i) + BAR_W + pad;
    const y0 = barY(i) - BAR_H / 2 - pad;
    const y1 = barY(i) + BAR_H / 2 + pad;
    top.push([x0 + (i === 0 ? 0 : 2 * pad), y0], [x1, y0]);
    bot.unshift([x1 - (i === 3 ? 0 : 2 * pad), y1], [x0, y1]);
  }
  const pts = [...top, [barX(3) + BAR_W + pad, barY(3) + BAR_H / 2 + pad] as Pt, ...bot];
  return pathD(pts) + 'Z';
})();

// line 8: four small bars in a staircase slide together into one bulk load, then tiny local reads
function TimingChart({ chart, collapse, ticks }: { chart: number; collapse: number; ticks: number }) {
  const x0 = 660;
  const w = 100;
  const c = smooth(collapse);
  const bulkW = 170;
  return (
    <g opacity={chart}>
      {BARS.map((name, i) => {
        const bx = lerp(x0 + w * i, x0 + (bulkW / 4) * i, c);
        const bw = lerp(w - 4, bulkW / 4 + 0.5, c);
        const by = lerp(48 + 18 * i, 76, c);
        return <rect key={name} x={bx} y={by} width={bw} height={14} rx={c > 0.9 ? 0 : 4} fill={`url(#${P}-bar)`} />;
      })}
      {c > 0.9 && <rect x={x0} y={76} width={bulkW} height={14} rx={7} fill={`url(#${P}-bar)`} opacity={span(c, 0.9, 1)} />}
      {ticks > 0 &&
        Array.from({ length: 12 }, (_, i) => {
          const u = clamp(ticks * 12 - i);
          return u > 0 ? <rect key={i} x={x0 + bulkW + 14 + i * 20} y={83 - 7 * u} width={5} height={14 * u} rx={2} fill={MAG} /> : null;
        })}
      <Label x={860} y={140} text="before: four requests in a row" size={22} op={1 - span(c, 0.3, 0.6)} weight={600} />
      <Label x={860} y={140} text="now: one bulk load, then local reads" size={22} op={span(c, 0.6, 1)} weight={600} color="#ffd1ea" />
      <Note x={860} y={170} text="a sketch, not a measurement" size={20} />
    </g>
  );
}

export const vizScene = () => scene;
