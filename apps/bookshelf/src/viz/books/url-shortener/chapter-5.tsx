// The URL Shortener, chapter 5: one server under a load dial breaks, and each fix grows the system: a separate
// database, a load balancer and web servers, a cache and replicas. The camera visits the write master, the logs, the
// janitor and the object store, then pulls back to the whole answer.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  BLUE_LIT,
  CastDefs,
  Cross,
  DIM,
  Drum,
  GREEN_LIT,
  Glow,
  Label,
  LinkPlate,
  Machine,
  ObjectStore,
  PasteCard,
  RED,
  Row,
  SOFT,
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
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'url-shortener-5';
const D = voice.duration;
const MEM = '#b69cff';
const EDGE = '#7dd3fc';

// ── the world ──
const SRC = { x: 30, y: 340 };
const DIAL = { x: 150, y: 165, r: 70 };
const BOX = { x: 600, y: 340, w: 400, h: 230 };
const LB = { x: 330, y: 340 };
const LB2 = { x: 330, y: 452 };
const WEBS = [
  { x: 560, y: 228 },
  { x: 560, y: 340 },
  { x: 560, y: 452 },
];
const CACHE = { x: 800, y: 228 };
const DB = { x: 1000, y: 340 };
const STANDBY = { x: 1000, y: 196 };
const REPS = [920, 1000, 1080].map((x) => ({ x, y: 486 }));
const STORE = { x: 800, y: 470 };
const EDGE_X = 200;
const PLATE = { x: 230, y: 92 };
// example log lines (made-up), whose monthly counts are the table the job prints
const LOG_LINES = ['dSUUsvo 2016-01-04', 'x7Rq2Lp 2016-01-09', 'dSUUsvo 2016-01-17', 'M4nv0Yt 2016-01-22'];

const rnd = (k: number) => frac(Math.sin(k * 12.9898 + 78.233) * 43758.5453);
type P = { x: number; y: number };
const SPEED = 330;

function along(pts: P[], d: number): P | null {
  let left = d;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len) return { x: lerp(a.x, b.x, left / len), y: lerp(a.y, b.y, left / len) };
    left -= len;
  }
  return null;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const go = (at: number, x: number, y: number, k: number, dur = 1.4) => tl.tween(cam, { x, y, k }, { at, dur, ease: ease.move });

  // line 0: one server, a loop
  const box = vis(tl, 'box', 0.05, undefined, 0.6);
  const dial = vis(tl, 'dial', 0.2, voice.at(4) - 0.2, 0.6, 0.6);
  const loop = run(tl, 'loop', voice.on(0, 'loop') - 0.1, 0.8, ease.draw);
  const loopOff = run(tl, 'loopOff', voice.at(1) - 0.3, 0.5);
  const words = [
    run(tl, 'w0', voice.on(0, 'benchmark') - 0.1, 0.4, ease.enter),
    run(tl, 'w1', voice.on(0, 'profile') - 0.1, 0.4, ease.enter),
    run(tl, 'w2', voice.on(0, 'fix') - 0.1, 0.4, ease.enter),
    run(tl, 'w3', voice.on(0, 'go again') - 0.1, 0.4, ease.enter),
  ];
  const load = tl.channel('load', 0);
  tl.tween(load, 0.35, { at: voice.on(1, 'crank') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(load, 0.6, { at: voice.on(1, 'lone') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(load, 0.45, { at: voice.on(2, 'several') , dur: 1.2, ease: ease.move });
  tl.tween(load, 0.8, { at: voice.on(3, 'read flood') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(load, 0.55, { at: voice.on(3, 'soaks') , dur: 1.4, ease: ease.move });

  const wide = tl.channel('wide', 1);
  tl.tween(wide, 0, { at: voice.at(4) - 0.3, dur: 0.4 });
  tl.tween(wide, 1, { at: voice.on(8, 'Pull') + 0.6, dur: 0.6 });
  const dbLab = vis(tl, 'dbLab', voice.on(1, 'database') - 0.1, voice.on(8, 'metadata') - 0.1);

  // line 1: the single box gives way
  const flow = vis(tl, 'flow', 0.6, undefined, 0.8);
  const boxHot = vis(tl, 'boxHot', voice.on(1, 'single box') - 0.1, undefined, 0.6);
  const bars = run(tl, 'bars', voice.on(1, 'database') - 0.1, voice.after(1, 'CPU') - voice.on(1, 'database') + 0.3, ease.move);
  const barLabs = vis(tl, 'barLabs', voice.on(1, 'memory') - 0.1, voice.on(1, 'and then') - 0.1, 0.4, 0.4);
  const lift = run(tl, 'lift', voice.on(1, 'and then') - 0.4, 1.0, ease.move);
  const LIFT_AT = voice.on(1, 'and then') + 0.2;
  const queue = vis(tl, 'queue', voice.on(1, 'buckles') - 0.2, voice.on(2, 'several') + 0.6, 0.5, 0.8);
  const peak = vis(tl, 'peak', voice.on(1, 'peak') - 0.1, voice.end(2) + 0.2);

  // line 2: horizontal
  const lb = run(tl, 'lb', voice.on(2, 'load balancer') - 0.2, 0.8, ease.move);
  const lbLab = vis(tl, 'lbLab', voice.on(2, 'load balancer') - 0.1, voice.at(8) - 0.3);
  const split = run(tl, 'split', voice.on(2, 'several') - 0.1, 1.0, ease.move);
  const LB_AT = voice.on(2, 'load balancer') + 0.4;
  const webLab = vis(tl, 'webLab', voice.on(2, 'web servers') - 0.1, voice.at(8) - 0.3);
  const down = run(tl, 'down', voice.on(2, 'Losing') - 0.1, 0.6);
  const DOWN_AT = voice.on(2, 'Losing') + 0.2;
  const up = run(tl, 'up', voice.end(2) + 0.6, 0.6);
  const twin = run(tl, 'twin', voice.on(2, 'redundant') - 0.6, 0.8, ease.pop);
  const twinLab = vis(tl, 'twinLab', voice.on(2, 'redundant') - 0.1, voice.end(2) + 0.4);

  // line 3: the read flood
  const cache = run(tl, 'cache', voice.on(3, 'memory cache') - 0.2, 0.8, ease.pop);
  const CACHE_AT = voice.on(3, 'soaks') - 0.4;
  const cacheLab = vis(tl, 'cacheLab', voice.on(3, 'memory cache') - 0.1, voice.at(8) - 0.3);
  const reps = run(tl, 'reps', voice.on(3, 'read replicas') - 0.2, 0.8, ease.pop);
  const REPS_AT = voice.on(3, 'take the misses') - 0.6;
  const repLab = vis(tl, 'repLab', voice.on(3, 'read replicas') - 0.1, voice.at(8) - 0.3);
  const flood = tl.channel('flood', 0);
  tl.tween(flood, 1, { at: voice.on(3, 'read flood') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(flood, 0, { at: voice.on(3, 'soaks'), dur: 1.6, ease: ease.move });

  // line 4: the write master (camera on the database)
  go(voice.at(4) - 0.1, 1040, 330, 1.45);
  const W_OFF = voice.at(5) + 0.4; // the write side holds until the camera moves on
  const wmeter = vis(tl, 'wmeter', voice.on(4, 'four') - 0.1, W_OFF);
  const masterLab = vis(tl, 'masterLab', voice.on(4, 'one master') - 0.1, W_OFF);
  const standby = run(tl, 'standby', voice.on(4, 'standby') - 0.3, 0.7, ease.pop);
  const standbyLab = vis(tl, 'standbyLab', voice.on(4, 'standby') - 0.1, W_OFF);
  const calm = vis(tl, 'calm', voice.on(4, 'standby') + 0.4, W_OFF);
  const shelfLab = vis(tl, 'shelfLab', voice.on(4, 'escalation') - 0.1, W_OFF);
  const tiles = ['federation', 'sharding', 'denormalization', 'query tuning'].map((w) =>
    vis(tl, `tile-${w}`, voice.on(4, w) - 0.1, W_OFF, 0.5, 0.4),
  );

  // line 5: analytics (camera on the web servers)
  go(W_OFF + 0.1, 610, 490, 1.3, 1.3);
  const MR_OFF = voice.at(6) + 0.2;
  const notRT = vis(tl, 'notRT', voice.on(5, 'realtime') - 0.2, MR_OFF);
  const mr = vis(tl, 'mr', voice.on(5, 'map reduce') - 0.2, MR_OFF, 0.6);
  const logs = vis(tl, 'logs', voice.on(5, 'map reduce') - 0.2, MR_OFF);
  const chew = run(tl, 'chew', voice.on(5, 'chews') - 0.1, voice.on(5, 'monthly') - voice.on(5, 'chews') + 0.2, ease.linear);
  const counts = run(tl, 'counts', voice.on(5, 'monthly') - 0.1, 1.0, ease.linear);

  // line 6: the janitor (camera on the rows)
  go(MR_OFF + 0.1, 1060, 320, 1.45, 1.2);
  const rows = vis(tl, 'rows', voice.on(6, 'Expired') - 0.1, voice.end(6) + 0.4, 0.6);
  const janitor = vis(tl, 'janitor', voice.on(6, 'janitor') - 0.1, voice.end(6) + 0.4);
  const sweep = run(tl, 'sweep', voice.on(6, 'periodic') - 0.1, voice.on(6, 'stale') - voice.on(6, 'periodic') + 0.2, ease.linear);
  const clockFace = vis(tl, 'clockFace', voice.on(6, 'compares') - 0.2, voice.end(6) + 0.4);
  const stale = run(tl, 'stale', voice.on(6, 'stale') - 0.1, 0.5, ease.move);
  const gone = run(tl, 'gone', voice.on(6, 'deleted') - 0.1, 0.6, ease.move);

  // line 7: the object store (camera on it)
  go(voice.at(7) - 0.2, 820, 410, 1.45);
  const store = vis(tl, 'store', voice.on(7, 'object store') - 0.3, undefined, 0.6);
  const storeLab = vis(tl, 'storeLab', voice.on(7, 'object store') - 0.1, voice.at(8) - 0.3);
  const gb = vis(tl, 'gb', voice.on(7, 'Twelve') - 0.1, voice.end(7) + 0.3);
  const notNeck = vis(tl, 'notNeck', voice.on(7, 'refuse') - 0.1, voice.end(7) + 0.3);

  // line 8: pull back
  go(voice.on(8, 'Pull') - 0.1, 640, 360, 1, 1.6);
  const sName = vis(tl, 'sName', voice.on(8, 'name') - 0.1, undefined, 0.6);
  const sB62 = vis(tl, 'sB62', voice.on(8, 'base') - 0.1);
  const sRow = vis(tl, 'sRow', voice.on(8, 'metadata') - 0.1);
  const sContent = vis(tl, 'sContent', voice.on(8, 'content') - 0.1);
  const sHot = vis(tl, 'sHot', voice.on(8, 'hot reads') - 0.1);
  const edge = vis(tl, 'edge', voice.on(8, 'edge') - 0.4, undefined, 0.6);

  // line 9: the four words
  const solved = run(tl, 'solved', voice.on(9, 'solved') - 0.1, 0.6, ease.pop);
  const dim = run(tl, 'dim', voice.on(9, 'Interviewers') - 0.1, 1.4, ease.move);
  const t0 = vis(tl, 't0', voice.on(9, 'size') - 0.1);
  const t1 = vis(tl, 't1', voice.on(9, 'split') - 0.1);
  const t2 = vis(tl, 't2', voice.on(9, 'cache the') - 0.1);
  const t3 = vis(tl, 't3', voice.on(9, 'know') - 0.1);

  return {
    tl, cam, clock, box, dial, loop, loopOff, words, load, flow, boxHot, bars, barLabs, lift, LIFT_AT, queue, peak, lb,
    lbLab, split, LB_AT, webLab, down, DOWN_AT, up, twin, twinLab, cache, CACHE_AT, cacheLab, reps, REPS_AT, repLab,
    flood, wmeter, masterLab, standby, standbyLab, calm, shelfLab, tiles, notRT, mr, logs, chew, counts, rows, janitor,
    sweep, clockFace, stale, gone, store, storeLab, gb, notNeck, sName, sB62, sRow, sContent, sHot, edge, solved, dim, wide, dbLab, t0, t1,
    t2, t3,
  };
}
const scene = buildScene();
const UP_AT = voice.end(2) + 0.6;
const EDGE_AT = voice.on(8, 'edge') - 0.2;

/** the route a request takes, given when it entered */
function route(k: number, t0: number): { pts: P[]; col: string; bounceAt?: number } {
  const r = rnd(k);
  if (t0 >= EDGE_AT && r < 0.3) {
    const y = SRC.y + (rnd(k + 9) - 0.5) * 120;
    return { pts: [SRC, { x: EDGE_X, y }, { x: 90, y: y - 50 }], col: EDGE, bounceAt: 1 };
  }
  if (t0 < scene.LIFT_AT) return { pts: [SRC, { x: BOX.x - BOX.w / 2 + 10, y: BOX.y }], col: AMBER };
  if (t0 < scene.LB_AT) return { pts: [SRC, { x: 450, y: 340 }, { x: DB.x - 70, y: DB.y }], col: AMBER };
  const down = t0 >= scene.DOWN_AT && t0 < UP_AT;
  const wi = down ? Math.floor(rnd(k + 3) * 2) : Math.floor(rnd(k + 3) * 3);
  const w = WEBS[wi];
  const head: P[] = [SRC, { x: LB.x, y: LB.y }, { x: w.x - 85, y: w.y }, { x: w.x + 85, y: w.y }];
  if (t0 >= scene.CACHE_AT && r < 0.6) return { pts: [...head, { x: CACHE.x - 85, y: CACHE.y }, { x: w.x + 85, y: w.y - 20 }], col: MEM, bounceAt: 4 };
  if (t0 >= scene.REPS_AT) {
    const rep = REPS[Math.floor(rnd(k + 5) * 3)];
    return { pts: [...head, { x: rep.x, y: rep.y - 30 }], col: TEAL };
  }
  return { pts: [...head, { x: DB.x - 70, y: DB.y }], col: AMBER };
}

function Broom({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x}, ${y}) rotate(-20)`}>
      <line x1={0} y1={-46} x2={0} y2={8} stroke="#c9a36b" strokeWidth={4} strokeLinecap="round" />
      <path d="M-14,8 L14,8 L20,28 L-20,28 Z" fill={AMBER} />
      {[-14, -7, 0, 7, 14].map((dx) => (
        <line key={dx} x1={dx} y1={12} x2={dx * 1.3} y2={28} stroke="#7a5a10" strokeWidth={1.5} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const clock = s.get(S.clock);
  const load = s.get(S.load);
  const lift = smooth(s.get(S.lift));
  const lb = smooth(s.get(S.lb));
  const split = smooth(s.get(S.split));
  const down = s.get(S.down) * (1 - s.get(S.up));
  const cache = s.get(S.cache);
  const reps = s.get(S.reps);
  const standby = s.get(S.standby);
  const store = s.get(S.store);
  const boxHot = s.get(S.boxHot);
  const bars = s.get(S.bars);
  const queue = s.get(S.queue);
  const flood = s.get(S.flood);
  const wide = s.get(S.wide);
  const dim = s.get(S.dim);
  const keep = 1 - dim;

  // ── requests ──
  const flowOp = s.get(S.flow);
  const dots: ReactElement[] = [];
  if (flowOp > 0.01) {
    const rate = 4 + 18 * load + 16 * flood + 10 * queue;
    // a steady emitter: index k enters at t = start + k / base, with extra dots hidden unless the rate is up
    const base = 40;
    const start = 0.6;
    const kMax = Math.floor((clock - start) * base);
    const kMin = Math.max(0, Math.floor((clock - start - 4.2) * base));
    void 0;
    for (let k = kMin; k <= kMax; k++) {
      const t0 = start + k / base;
      if (rnd(k * 7 + 1) > rate / base) continue;
      const rt = route(k, t0);
      const d = (clock - t0) * SPEED;
      const p = along(rt.pts, d);
      if (!p) continue;
      // green once it has been answered by the cache or the edge
      let col = AMBER;
      if (rt.bounceAt !== undefined) {
        let seg = 0;
        for (let i = 0; i < rt.bounceAt; i++) seg += Math.hypot(rt.pts[i + 1].x - rt.pts[i].x, rt.pts[i + 1].y - rt.pts[i].y);
        if (d > seg) col = rt.col;
      }
      const last = rt.pts[rt.pts.length - 1];
      const fadeEnd = clamp01(Math.hypot(last.x - p.x, last.y - p.y) / 30);
      dots.push(<circle key={k} cx={p.x} cy={p.y} r={5} fill={col} opacity={flowOp * Math.min(1, fadeEnd + (rt.bounceAt !== undefined ? 0 : 0.2)) * clamp01(d / 30)} />);
    }
  }

  // the web servers: one, then three
  const webOp = clamp01(lift * 3);
  const webEls: ReactElement[] = [];
  WEBS.forEach((w, i) => {
    const y = i === 1 ? w.y : lerp(WEBS[1].y, w.y, split);
    const op = i === 1 ? webOp : split;
    if (op <= 0.01) return;
    const heat = i === 1 ? queue * (1 - split) : 0;
    const grey = i === 2 ? down : 0;
    webEls.push(
      <Machine key={i} uid={UID} x={w.x} y={y} w={170} h={62} opacity={op * (1 - grey * 0.6)} heat={heat} stroke={grey > 0.5 ? DIM : '#6b7fa3'}>
        {[0, 1, 2].map((j) => (
          <circle key={j} cx={w.x - 60 + j * 16} cy={y} r={5} fill={grey > 0.5 ? '#3a4458' : j === 0 ? GREEN_LIT : '#3a4a66'} opacity={j === 0 ? 0.6 + 0.4 * bump(frac(clock * 0.9 + i * 0.3)) : 1} />
        ))}
        <rect x={w.x - 6} y={y - 7} width={70} height={14} rx={7} fill="#0a0f1a" />
      </Machine>,
    );
    if (grey > 0.5) webEls.push(<Cross key={`x${i}`} x={w.x} y={y} s={22} draw={clamp01(grey * 2 - 1)} />);
  });

  // the database: inside the box first, then lifted out to the right
  const dbX = lerp(BOX.x + 90, DB.x, lift);
  const dbY = lerp(BOX.y - 10, DB.y, lift);
  const dbHeat = bars * (1 - lift);

  const cam = s.get(S.cam);
  const inHome = cam.k < 1.05;
  void inHome;

  return (
    <g>
      <Camera {...cam}>
        <CastDefs uid={UID} />
        <Glow uid={UID} kind="gWhite" x={640} y={340} r={640} />
        <g opacity={1 - 0.2 * dim} transform={`translate(${28 * dim}, ${136 * dim}) scale(${1 - 0.4 * dim})`}>

        {/* ── the load dial ── */}
        {s.get(S.dial) > 0.01 ? (
          <g opacity={s.get(S.dial)}>
            <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r + 10} fill="#0c1220" stroke="#5c6c8a" strokeWidth={3} />
            {Array.from({ length: 11 }, (_, i) => {
              const a = (-130 + i * 26) * (Math.PI / 180);
              const col = i >= 8 ? RED : SOFT;
              return <line key={i} x1={DIAL.x + Math.sin(a) * (DIAL.r - 6)} y1={DIAL.y - Math.cos(a) * (DIAL.r - 6)} x2={DIAL.x + Math.sin(a) * (DIAL.r - 18)} y2={DIAL.y - Math.cos(a) * (DIAL.r - 18)} stroke={col} strokeWidth={3} />;
            })}
            {(() => {
              const a = (-130 + load * 260 + Math.sin(clock * 7) * 2 * load) * (Math.PI / 180);
              return <line x1={DIAL.x} y1={DIAL.y} x2={DIAL.x + Math.sin(a) * (DIAL.r - 14)} y2={DIAL.y - Math.cos(a) * (DIAL.r - 14)} stroke={mix('#ffffff', RED, clamp01((load - 0.5) * 3))} strokeWidth={6} strokeLinecap="round" />;
            })()}
            <circle cx={DIAL.x} cy={DIAL.y} r={9} fill={SOFT} />
            <Label x={DIAL.x} y={DIAL.y + DIAL.r + 36} text="load" size={30} weight={700} />
            <Label x={DIAL.x} y={DIAL.y + DIAL.r + 72} text="peak hours" size={26} color={RED} weight={700} opacity={s.get(S.peak)} />
          </g>
        ) : null}

        {/* ── the edge (line 8) ── */}
        {s.get(S.edge) > 0.01 ? (
          <g opacity={s.get(S.edge)}>
            <rect x={EDGE_X - 18} y={SRC.y - 120} width={36} height={240} rx={18} fill={EDGE} fillOpacity={0.15} stroke={EDGE} strokeWidth={2.5 + 2 * s.get(S.sHot)} />
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} cx={EDGE_X} cy={SRC.y - 84 + i * 56} r={6} fill={EDGE} opacity={0.6 + 0.4 * Math.sin(clock * 3 + i)} />
            ))}
          </g>
        ) : null}

        {/* ── the one server box ── */}
        {s.get(S.box) > 0.01 && lift < 0.999 ? (
          <g opacity={s.get(S.box) * (1 - lift)}>
            <Machine uid={UID} x={BOX.x} y={BOX.y} w={BOX.w} h={BOX.h} heat={boxHot * 0.4 + dbHeat * 0.5} />
            <Label x={BOX.x} y={BOX.y - BOX.h / 2 - 30} text="one server" size={34} weight={800} />
            <Machine uid={UID} x={BOX.x - 95} y={BOX.y - 10} w={160} h={70}>
              {[0, 1, 2].map((j) => (
                <circle key={j} cx={BOX.x - 150 + j * 18} cy={BOX.y - 10} r={5} fill={j === 0 ? GREEN_LIT : '#3a4a66'} opacity={j === 0 ? 0.5 + 0.5 * bump(frac(clock * 0.9)) : 1} />
              ))}
            </Machine>
            {/* the database's memory, CPU and disk filling */}
            {[
              { n: 'memory', f: clamp01(bars * 1.3) },
              { n: 'CPU', f: clamp01(bars * 1.2 - 0.1) },
              { n: 'disk', f: clamp01(bars * 0.9) },
            ].map((b, i) => (
              <g key={b.n}>
                <rect x={BOX.x + 30} y={BOX.y + 46 + i * 24} width={130} height={12} rx={6} fill="#1a2234" />
                <rect x={BOX.x + 30} y={BOX.y + 46 + i * 24} width={130 * b.f} height={12} rx={6} fill={mix(TEAL, RED, clamp01(b.f * 1.4 - 0.4))} />
              </g>
            ))}
          </g>
        ) : null}
        {/* bar names, outside the box so they stay readable */}
        <Label x={BOX.x + BOX.w / 2 + 14} y={BOX.y + 52} text="memory" size={24} color={RED} weight={700} anchor="start" opacity={s.get(S.barLabs)} />
        <Label x={BOX.x + BOX.w / 2 + 14} y={BOX.y + 76} text="CPU" size={24} color={RED} weight={700} anchor="start" opacity={s.get(S.barLabs)} />
        <Label x={BOX.x + BOX.w / 2 + 14} y={BOX.y + 100} text="disk" size={24} color={SOFT} weight={700} anchor="start" opacity={s.get(S.barLabs)} />

        {/* ── the loop ── */}
        {s.get(S.loop) > 0.01 && s.get(S.loopOff) < 0.999 ? (
          <g opacity={1 - s.get(S.loopOff)}>
            <circle cx={1040} cy={340} r={110} fill="none" stroke="#5b6f94" strokeWidth={3} strokeDasharray={`${s.get(S.loop) * 700} 700`} />
            {(() => {
              const a = clock * 2.2;
              const x = 1040 + Math.sin(a) * 110;
              const y = 340 - Math.cos(a) * 110;
              return <circle cx={x} cy={y} r={9} fill={GREEN_LIT} opacity={s.get(S.loop)} />;
            })()}
            {[
              { t: 'benchmark', x: 1040, y: 205, a: 'middle' as const },
              { t: 'profile', x: 1164, y: 340, a: 'start' as const },
              { t: 'fix', x: 1040, y: 478, a: 'middle' as const },
              { t: 'repeat', x: 916, y: 340, a: 'end' as const },
            ].map((w, i) => (
              <Label key={w.t} x={w.x} y={w.y} text={w.t} size={30} weight={700} anchor={w.a} opacity={s.get(S.words[i])} />
            ))}
          </g>
        ) : null}

        {/* ── the load balancer, and its twin ── */}
        {lb > 0.01 ? <Machine uid={UID} x={LB.x} y={lerp(LB.y - 120, LB.y, lb)} w={130} h={62} opacity={lb} stroke={AMBER}>
          <path d={`M${LB.x - 30},${LB.y} L${LB.x + 26},${LB.y - 16} M${LB.x - 30},${LB.y} L${LB.x + 26},${LB.y} M${LB.x - 30},${LB.y} L${LB.x + 26},${LB.y + 16}`} stroke={AMBER} strokeWidth={3} strokeLinecap="round" opacity={lb} />
        </Machine> : null}
        {s.get(S.twin) > 0.01 ? (
          <Machine uid={UID} x={LB2.x} y={LB2.y} w={130 * smooth(s.get(S.twin))} h={62} opacity={clamp01(s.get(S.twin))} stroke={AMBER}>
            <path d={`M${LB2.x - 30},${LB2.y} L${LB2.x + 26},${LB2.y - 16} M${LB2.x - 30},${LB2.y} L${LB2.x + 26},${LB2.y} M${LB2.x - 30},${LB2.y} L${LB2.x + 26},${LB2.y + 16}`} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
          </Machine>
        ) : null}
        <Label x={LB.x} y={LB.y - 62} text="load balancer" size={26} color={AMBER} weight={700} opacity={s.get(S.lbLab) * wide} />
        <Label x={LB2.x} y={LB2.y + 56} text="a twin, too" size={26} color={AMBER} weight={700} opacity={s.get(S.twinLab)} />

        {/* ── web servers ── */}
        {webEls}
        <Label x={WEBS[0].x} y={WEBS[0].y - 56} text={split > 0.5 ? 'web servers' : 'web server'} size={26} weight={700} opacity={(s.get(S.webLab) * split + clamp01(lift * 2 - 1) * (1 - split)) * wide} />
        {/* the queue at the lone web server */}
        {queue > 0.01
          ? Array.from({ length: 12 }, (_, i) => (
              <circle key={i} cx={WEBS[1].x - 110 - i * 17 + Math.sin(clock * 6 + i) * 2} cy={WEBS[1].y + Math.cos(clock * 5 + i * 1.7) * 3} r={6} fill={mix(AMBER, RED, 0.4)} opacity={queue * clamp01(1 - split * 1.5)} />
            ))
          : null}
        <Label x={WEBS[1].x} y={WEBS[1].y + 62} text="slow" size={28} color={RED} weight={800} opacity={queue * (1 - split)} />

        {/* ── the memory cache ── */}
        {cache > 0.01 ? (
          <g opacity={clamp01(cache)}>
            <rect x={CACHE.x - 85} y={CACHE.y - 31} width={170} height={62} rx={14} fill={MEM} fillOpacity={0.16 + 0.15 * s.get(S.sHot)} stroke={MEM} strokeWidth={2.5 + 2 * s.get(S.sHot)} transform={`translate(${CACHE.x}, ${CACHE.y}) scale(${smooth(clamp01(cache))}) translate(${-CACHE.x}, ${-CACHE.y})`} />
          </g>
        ) : null}
        <Label x={CACHE.x} y={CACHE.y} text="memory cache" size={24} color="#efe8ff" weight={800} opacity={s.get(S.cacheLab) * wide} />

        {/* ── the database cluster ── */}
        {(() => {
          const els: ReactElement[] = [];
          if (standby > 0.01) {
            els.push(<line key="sl" x1={DB.x} y1={STANDBY.y + 30} x2={DB.x} y2={DB.y - 54} stroke={TEAL} strokeWidth={3} strokeDasharray="6 6" strokeDashoffset={-clock * 12} opacity={clamp01(standby)} />);
            els.push(<Drum key="sb" uid={UID} x={STANDBY.x} y={STANDBY.y} rx={44 * smooth(clamp01(standby))} h={42} opacity={clamp01(standby)} />);
          }
          if (reps > 0.01) {
            REPS.forEach((r, i) => els.push(<Drum key={`r${i}`} uid={UID} x={r.x} y={r.y} rx={34 * smooth(clamp01(reps))} h={38} opacity={clamp01(reps)} glow={0.12} />));
          }
          els.push(
            <Drum key="db" uid={UID} x={dbX} y={dbY} rx={lerp(55, 64, lift)} h={lerp(70, 72, lift)} red={dbHeat * 0.8} glow={0.2 + 0.4 * dbHeat + 0.4 * s.get(S.calm)} opacity={s.get(S.box)}>
              {s.get(S.sRow) > 0.01 ? null : null}
            </Drum>,
          );
          return els;
        })()}
        <Label x={dbX} y={dbY + lerp(-66, 66, lift)} text={s.get(S.masterLab) > 0.01 ? 'one master' : 'database'} size={24} color={TEAL} weight={700} opacity={s.get(S.dbLab) * (s.get(S.masterLab) > 0.01 ? 1 : wide)} />
        <Label x={REPS[1].x} y={REPS[1].y + 52} text="read replicas" size={24} color={TEAL} weight={700} opacity={s.get(S.repLab) * wide} />

        {/* ── the object store ── */}
        {store > 0.01 ? <ObjectStore uid={UID} x={STORE.x} y={STORE.y} w={190} h={84} cards={4} opacity={store} glow={0.3 + 0.3 * s.get(S.notNeck)} /> : null}
        <Label x={STORE.x} y={STORE.y + 70} text="object store" size={22} color={BLUE_LIT} weight={700} opacity={s.get(S.storeLab)} />

        {/* the requests, over everything */}
        <g>{dots}</g>

        {/* ── line 4: four writes a second, one master and a standby, the shelf ── */}
        {s.get(S.wmeter) > 0.01 ? (
          <g opacity={s.get(S.wmeter)}>
            {Array.from({ length: 4 }, (_, i) => {
              const u = frac(clock * 4 / 4 + i / 4);
              return <circle key={i} cx={DB.x} cy={DB.y} r={lerp(40, 90, u)} fill="none" stroke={TEAL} strokeWidth={2} opacity={(1 - u) * 0.6} />;
            })}
            <Label x={900} y={300} text="4 writes" size={24} weight={800} anchor="end" />
            <Label x={900} y={330} text="a second" size={24} weight={800} anchor="end" />
          </g>
        ) : null}
        <Label x={STANDBY.x + 62} y={STANDBY.y} text="standby" size={22} color={TEAL} weight={700} anchor="start" opacity={s.get(S.standbyLab)} />
        {s.get(S.calm) > 0.01 ? <Tick x={872} y={376} s={14} draw={s.get(S.calm)} /> : null}
        {['federation', 'sharding', 'denormalization', 'query tuning'].map((w, i) => {
          const op = s.get(S.tiles[i]);
          if (op <= 0.01) return null;
          const x = 1200;
          const y = 250 + i * 50;
          return (
            <g key={w} opacity={op}>
              <rect x={x - 92} y={y - 21} width={184} height={42} rx={8} fill="#1a2030" stroke="#7a879c" strokeWidth={1.5} strokeDasharray="5 4" />
              <Label x={x} y={y + 1} text={w === 'query tuning' ? 'SQL tuning' : w} size={20} color={SOFT} weight={700} />
            </g>
          );
        })}
        <Label x={1130} y={460} text="only if writes" size={17} color={SOFT} weight={600} anchor="start" opacity={s.get(S.shelfLab)} />
        <Label x={1130} y={482} text="outgrow one master" size={17} color={SOFT} weight={600} anchor="start" opacity={s.get(S.shelfLab)} />

        {/* ── line 5: page views, counted once a month ── */}
        {s.get(S.logs) > 0.01 ? (
          <g opacity={s.get(S.logs)}>
            <Label x={300} y={548} text="web server logs" size={18} color={SOFT} weight={600} />
            {LOG_LINES.map((t, i) => {
              const eaten = smooth(clamp01(s.get(S.chew) * 4.4 - i * 1.1));
              return (
                <Label key={t} x={lerp(220, 430, eaten)} y={lerp(578 + i * 24, 592, eaten)} text={t} size={17} family={mono} weight={600} color="#c9d4e6" anchor="start" opacity={1 - Math.sqrt(eaten)} />
              );
            })}
          </g>
        ) : null}
        {s.get(S.mr) > 0.01 ? (
          <g opacity={s.get(S.mr)}>
            <Machine uid={UID} x={600} y={592} w={150} h={64} label="MapReduce" labelSize={20} />
            {[0, 1].map((i) => (
              <circle key={i} cx={548 + i * 104} cy={622} r={10} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="4 4" transform={`rotate(${clock * 90 * (i ? -1 : 1)}, ${548 + i * 104}, 622)`} />
            ))}
          </g>
        ) : null}
        <Label x={600} y={528} text="analytics: not realtime" size={20} color={SOFT} weight={700} opacity={s.get(S.notRT)} />
        {['(2016-01, dSUUsvo), 2', '(2016-01, x7Rq2Lp), 1', '(2016-01, M4nv0Yt), 1'].map((t, i) => {
          const u = clamp01(s.get(S.counts) * 3.2 - i);
          if (u <= 0.01) return null;
          return <Label key={t} x={lerp(680, 694, u)} y={566 + i * 28} text={t} size={20} family={mono} weight={700} color={i === 0 ? GREEN_LIT : '#e2e8f0'} anchor="start" opacity={u * s.get(S.mr)} />;
        })}
        <Label x={694} y={652} text="an example" size={17} color={SOFT} weight={500} anchor="start" opacity={Math.max(s.get(S.logs), clamp01(s.get(S.counts) * 3)) * s.get(S.mr)} />

        {/* ── line 6: the janitor ── */}
        {s.get(S.rows) > 0.01 ? (
          <g opacity={s.get(S.rows)}>
            {[0, 1, 2, 3, 4].map((i) => {
              const isStale = i === 1 || i === 3;
              const g = isStale ? s.get(S.stale) : 0;
              const gone = isStale ? s.get(S.gone) : 0;
              const y = 232 + i * 44;
              const swept = s.get(S.sweep) * 5 > i + 0.5;
              return (
                <g key={i} opacity={1 - gone} transform={`translate(${gone * 40}, 0)`}>
                  <Row uid={UID} x={1094} y={y} h={30} cells={[{ w: 92, fill: 1, lit: swept && !isStale ? 0.6 : 0 }, { w: 64, fill: 1 }]} opacity={1 - g * 0.6} />
                  {g > 0.3 ? <line x1={1094} y1={y} x2={1250} y2={y} stroke={RED} strokeWidth={2.5} opacity={g} /> : null}
                </g>
              );
            })}
            <Label x={1200} y={150} text="expiration vs. the clock" size={18} weight={700} anchor="end" opacity={s.get(S.clockFace)} />
          </g>
        ) : null}
        {s.get(S.clockFace) > 0.01 ? (
          <g opacity={s.get(S.clockFace)}>
            <circle cx={1238} cy={144} r={24} fill="#0c1220" stroke={SOFT} strokeWidth={2.5} />
            <line x1={1238} y1={144} x2={1238 + Math.sin(clock * 2) * 16} y2={144 - Math.cos(clock * 2) * 16} stroke={INK2} strokeWidth={2.5} strokeLinecap="round" />
            <line x1={1238} y1={144} x2={1238 + Math.sin(clock * 0.2) * 11} y2={144 - Math.cos(clock * 0.2) * 11} stroke={INK2} strokeWidth={3} strokeLinecap="round" />
          </g>
        ) : null}
        <Broom x={1080} y={226 + s.get(S.sweep) * 176} opacity={s.get(S.janitor)} />
        <Label x={1172} y={458} text="the janitor" size={20} color={AMBER} weight={700} opacity={s.get(S.janitor) * (1 - s.get(S.stale))} />
        <Label x={1172} y={458} text="stale rows deleted" size={20} color={RED} weight={700} opacity={s.get(S.stale) * s.get(S.rows)} />

        {/* ── line 7: the object store shrugs ── */}
        {s.get(S.gb) > 0.01 ? (
          <g opacity={s.get(S.gb)}>
            {Array.from({ length: 3 }, (_, i) => {
              const u = frac(clock * 0.45 + i / 3);
              return <PasteCard key={i} uid={UID} x={STORE.x + (i - 1) * 40} y={lerp(340, STORE.y - 20, u)} w={22} h={28} tag={false} lines={3} opacity={Math.min(1, (1 - u) * 4) * 0.9} />;
            })}
            <Label x={STORE.x} y={318} text="12.7 GB / month" size={22} family={mono} weight={800} />
          </g>
        ) : null}
        {s.get(S.notNeck) > 0.01 ? (
          <g opacity={s.get(S.notNeck)}>
            <Label x={STORE.x} y={STORE.y + 100} text="not the bottleneck" size={22} color={GREEN_LIT} weight={800} />
          </g>
        ) : null}

        {/* ── line 8: the whole answer ── */}
        <Label x={PLATE.x} y={PLATE.y + 50} text={s.get(S.sB62) > 0.5 ? 'name: hash → base 62' : 'name: from a hash'} size={30} color={GREEN_LIT} weight={700} opacity={s.get(S.sName) * keep} />
        {s.get(S.sRow) > 0.01 ? <Row uid={UID} x={DB.x + 76} y={DB.y} h={30} cells={[{ w: 62, fill: 1 }, { w: 46, fill: 1 }, { w: 46, fill: 1 }]} opacity={s.get(S.sRow)} glow={0.4} /> : null}
        <Label x={1240} y={412} text="metadata: relational row" size={28} color={TEAL} weight={700} anchor="end" opacity={s.get(S.sRow) * keep} />
        <Label x={STORE.x - 30} y={STORE.y + 76} text="content: object store" size={30} color={BLUE_LIT} weight={700} opacity={s.get(S.sContent) * keep} />
        <Label x={760} y={150} text="hot reads: memory and edge" size={30} color={MEM} weight={700} opacity={s.get(S.sHot) * keep} />

        <LinkPlate uid={UID} x={PLATE.x} y={PLATE.y} slot={38} opacity={s.get(S.sName)} glow={0.8 + 0.8 * s.get(S.solved)} />
        {s.get(S.solved) > 0.01 ? <Tick x={PLATE.x + 190} y={PLATE.y} s={22} draw={s.get(S.solved)} /> : null}
        </g>
      </Camera>

      {/* ── line 9: the four words, on the stage itself ── */}
      {[
        { t: 'size the load', p: s.get(S.t0) },
        { t: 'split the data', p: s.get(S.t1) },
        { t: 'cache the reads', p: s.get(S.t2) },
        { t: 'know what breaks first', p: s.get(S.t3) },
      ].map((w, i) => (
        <Label key={w.t} x={1010} y={lerp(216, 206, smooth(w.p)) + i * 70} text={w.t} size={40} weight={800} color={i === 3 ? AMBER : '#f1f5f9'} opacity={w.p} />
      ))}
    </g>
  );
}
const INK2 = '#e6edf6';

export const vizScene = () => scene;
