// Scaling to Millions, chapter 3: one enormous database drum. A hundred reads for every write drain its health ring;
// tuning helps a notch, a memory cache catches most reads (memory 250 µs against disk 30 ms per MB), sessions move
// into the cache, two read replicas take the rest, and the master is left calm, doing writes only.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  DB_HI,
  DIM,
  Defs,
  Drum,
  GOOD,
  INK,
  Label,
  READ,
  REQ,
  ReqDot,
  WARN,
  WEB_HI,
  WebServer,
  WriteDot,
  along,
  clamp,
  hash,
  lerp,
  smooth,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-scaling-aws-3';

const CACHE_C = '#5eead4';
const SESSION_C = '#f9a8d4';
const WEB: Pt[] = [
  { x: 172, y: 252 },
  { x: 172, y: 368 },
  { x: 172, y: 484 },
];
const CACHE = { x: 432, y0: 238, y1: 452, w: 150 };
const MASTER = { x: 772, y: 456 };
const REPL: Pt[] = [
  { x: 1112, y: 304 },
  { x: 1112, y: 474 },
];
const GRID = { x: 250, y: 236, step: 14 };
const WRITE1 = { x: 190, y: 300 };
const LINE_Y = 352;
const BAR = { x: 250, y1: 116, y2: 196, h: 40, full: 900 };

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

  // line 0: one write, a hundred reads, all in one line
  const drumIn = show('drumIn', 0, undefined, 0.6);
  const write1 = show('write1', voice.on(0, 'every write') - 0.1, voice.end(0) + 0.4);
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: voice.on(0, 'hundred') - 0.1, dur: 0.9, ease: ease.enter });
  const exLab = show('exLab', voice.on(0, 'hundred'), voice.end(0) + 0.4);
  const lineUp = tl.channel('lineUp', 0);
  tl.tween(lineUp, 1, { at: voice.on(0, 'lining'), dur: 1.2, ease: ease.move });
  tl.tween(grid, 0, { at: voice.on(1, 'pour'), dur: 0.8, ease: ease.move });

  // line 1: the reads pour through the web tier; health drains
  const web = show('web', voice.on(1, 'web tier') - 0.4, undefined, 0.6);
  const webLab = show('webLab', voice.on(1, 'web tier') - 0.1, voice.at(3) - 0.2);
  tl.tween(webLab, 1, { at: voice.on(5, 'web tier') - 0.1, dur: 0.5, ease: ease.enter });
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.on(1, 'pour'), dur: 1.0, ease: ease.enter });
  const masterLab = show('masterLab', voice.on(1, 'write master') - 0.1, voice.at(3) - 0.2);
  const health = tl.channel('health', 1);
  tl.tween(health, 0.2, { at: voice.on(1, 'drains') - 0.2, dur: 3.2, ease: ease.linear });
  const healthLab = show('healthLab', voice.on(1, 'health') - 0.1, voice.end(1) + 0.4);
  const neck = tl.channel('neck', 0);
  tl.tween(neck, 1, { at: voice.on(1, 'bottleneck'), dur: 0.5, ease: ease.pop });
  tl.tween(neck, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.move });

  // line 2: tune, built-in cache, not enough
  const wrench = show('wrench', voice.on(2, 'tune') - 0.05, voice.end(2) + 0.3, 0.5);
  const inner = show('inner', voice.on(2, 'internal') - 0.1, voice.end(2) + 0.3);
  tl.tween(health, 0.38, { at: voice.on(2, 'cache'), dur: 1.0, ease: ease.move });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(2, 'not enough'), dur: 0.35, ease: ease.pop });
  tl.tween(stamp, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.move });

  // line 3: the memory cache; memory against disk
  const cache = tl.channel('cache', 0);
  tl.tween(cache, 1, { at: voice.on(3, 'memory cache') - 0.1, dur: 0.9, ease: ease.move });
  const cacheLab = show('cacheLab', voice.on(3, 'memory cache'), undefined);
  const hits = tl.channel('hits', 0);
  tl.tween(hits, 1, { at: voice.on(3, 'frequently'), dur: 1.0, ease: ease.move });
  tl.tween(health, 0.56, { at: voice.on(3, 'frequently') + 0.3, dur: 1.4, ease: ease.move });
  const cmpOut = voice.at(4) + 2.2;
  const rowsLab = show('rowsLab', voice.on(3, 'Memory') - 0.05, cmpOut);
  const diskRow = show('diskRow', voice.on(3, 'disk') - 0.05, cmpOut);
  const title = show('title', voice.on(3, 'megabyte') - 0.1, cmpOut);
  const memBar = show('memBar', voice.on(3, 'two hundred') - 0.05, cmpOut, 0.4);
  const diskBar = tl.channel('diskBar', 0);
  tl.tween(diskBar, 1, { at: voice.on(3, 'thirty') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(diskBar, 0, { at: cmpOut, dur: 0.5, ease: ease.move });
  const times = show('times', voice.on(3, 'milliseconds') + 0.4, cmpOut);
  const cmp = tl.channel('cmp', 0);
  tl.tween(cmp, 1, { at: voice.on(3, 'Memory') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(cmp, 0, { at: cmpOut + 0.2, dur: 0.9, ease: ease.move });

  // line 4: sessions move into the cache; stateless
  const sess = tl.channel('sess', 0);
  tl.tween(sess, 1, { at: voice.on(4, 'holding') - 0.1, dur: 1.6, ease: ease.move });
  const sessLab = show('sessLab', voice.on(4, 'sessions') - 0.1, undefined);
  const chipsIn = show('chipsIn', voice.on(4, 'second job') - 0.1, undefined, 0.5);
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(4, 'identical'), dur: 0.6, ease: ease.move });
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(4, 'disposable') - 0.1, dur: 1.4, ease: ease.linear });
  const stateless = show('stateless', voice.on(4, 'stateless') - 0.1, voice.end(4) + 0.4);
  const auto = show('auto', voice.on(4, 'autoscaling') - 0.1, voice.end(4) + 0.4);

  // line 5: read replicas and the rule
  const repl = tl.channel('repl', 0);
  tl.tween(repl, 1, { at: voice.on(5, 'read replicas') - 0.1, dur: 1.2, ease: ease.move });
  const replLab = show('replLab', voice.on(5, 'read replicas') - 0.1, undefined);
  const copyLab = show('copyLab', voice.on(5, 'replicas') + 0.6, voice.end(5) + 0.4);
  tl.tween(health, 0.74, { at: voice.on(5, 'replicas') + 0.4, dur: 1.4, ease: ease.move });
  const ruleW = show('ruleW', voice.on(5, 'writes') - 0.1, voice.end(5) + 0.35);
  const ruleR = show('ruleR', voice.on(5, 'reads go') - 0.1, voice.end(5) + 0.35);
  const routed = tl.channel('routed', 0);
  tl.tween(routed, 1, { at: voice.on(5, 'reads go'), dur: 1.0, ease: ease.move });
  const masterLab2 = show('masterLab2', voice.on(5, 'master') - 0.1, undefined);
  tl.tween(masterLab, 1, { at: cmpOut + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(masterLab, 0, { at: voice.on(5, 'master') - 0.1, dur: 0.4, ease: ease.move });

  // line 6: the master exhales
  const exhale = tl.channel('exhale', 0);
  tl.tween(exhale, 1, { at: voice.on(6, 'exhales') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(health, 0.96, { at: voice.on(6, 'exhales') - 0.1, dur: 1.6, ease: ease.move });
  const only = show('only', voice.on(6, 'accepting') - 0.1, voice.end(6) + 0.4);
  const delegated = show('delegated', voice.on(6, 'memory') - 0.1, voice.end(6) + 0.4);
  const writeLine = show('writeLine', voice.on(5, 'writes') - 0.1, undefined, 0.6);

  // line 7: the three moves, and a dotted outline that breathes
  const glowC = show('glowC', voice.on(7, 'hot reads') - 0.05, voice.on(7, 'evict') + 0.1, 0.4, 0.5);
  const glowS = show('glowS', voice.on(7, 'evict') - 0.05, voice.on(7, 'replicate') + 0.1, 0.4, 0.5);
  const glowR = show('glowR', voice.on(7, 'replicate') - 0.05, voice.on(7, 'One chapter'), 0.4, 0.5);
  const outline = show('outline', voice.on(7, 'grow') - 0.15, undefined, 0.6);
  const next = show('next', voice.on(7, 'grow') - 0.1, undefined);

  return {
    tl,
    life,
    drumIn,
    write1,
    grid,
    exLab,
    lineUp,
    web,
    webLab,
    flow,
    masterLab,
    health,
    healthLab,
    neck,
    wrench,
    inner,
    stamp,
    cache,
    cacheLab,
    hits,
    rowsLab,
    diskRow,
    title,
    memBar,
    diskBar,
    times,
    cmp,
    sess,
    sessLab,
    chipsIn,
    same,
    swap,
    stateless,
    auto,
    repl,
    replLab,
    copyLab,
    ruleW,
    ruleR,
    routed,
    masterLab2,
    exhale,
    only,
    delegated,
    writeLine,
    glowC,
    glowS,
    glowR,
    outline,
    next,
  };
}
const scene = buildScene();

const lerpPt = (a: Pt, b: Pt, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });

function SessionChip({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-16} y={-11} width={32} height={22} rx={6} fill={SESSION_C} />
      <circle cx={-6} cy={-1} r={4} fill="#3b0d2a" />
      <path d="M-12,8 Q-6,1 0,8" fill="#3b0d2a" />
      <rect x={3} y={-4} width={9} height={3} rx={1} fill="#3b0d2a" />
      <rect x={3} y={2} width={7} height={3} rx={1} fill="#3b0d2a" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (ch: { key: string }) => s.get(ch as never) as number;
  const S = scene;
  const life = n(S.life);
  const health = n(S.health);
  const cache = n(S.cache);
  const hits = n(S.hits);
  const repl = n(S.repl);
  const routed = n(S.routed);
  const exhale = n(S.exhale);
  const flow = n(S.flow);
  const webU = n(S.web);

  // the drum: enormous while it is overloaded, normal once it exhales
  const dr = lerp(118, 92, smooth(exhale));
  const dh = lerp(206, 152, smooth(exhale));
  const breathe = 1 + Math.sin(life * 2.2) * 0.008 * (1 - exhale) + (1 - health) * Math.sin(life * 9) * 0.006;
  const qHealth = Math.round(health * 40) / 40;
  const masterTop = MASTER.y - dh;
  const masterMid = { x: MASTER.x - dr, y: MASTER.y - dh * 0.5 };

  // --- read traffic --------------------------------------------------------------------------------------------
  const behind: ReactNode[] = [];
  const front: ReactNode[] = [];
  if (flow > 0.01) {
    const N = 42;
    for (let i = 0; i < N; i++) {
      const rate = 0.2;
      const ph = (life * rate + i / N + hash(i) * 0.02) % 1;
      const fade = smooth(Math.min(ph * 10, (1 - ph) * 8)) * flow;
      const w = WEB[i % 3];
      const webPt = { x: w.x, y: w.y - 45 };
      const src = { x: 30, y: webPt.y + ((i % 4) - 1.5) * 8 };
      const hit = hash(i * 3 + 7) < 0.82 * hits;
      const toRepl = !hit && hash(i * 5 + 1) < routed;
      const cacheFront = { x: CACHE.x - CACHE.w / 2 + 4, y: lerp(CACHE.y0 + 30, CACHE.y1 - 30, (i % 7) / 6) };
      let path: Pt[];
      if (hit) path = [src, webPt, cacheFront, webPt];
      else if (toRepl) {
        const r = REPL[i % 2];
        path = [src, webPt, { x: CACHE.x, y: cacheFront.y }, { x: r.x - 52, y: r.y - 46 }];
      } else path = [src, webPt, { x: cache > 0.5 ? CACHE.x : webPt.x + 1, y: cache > 0.5 ? cacheFront.y : webPt.y }, { x: masterMid.x + 6, y: masterMid.y + ((i % 5) - 2) * 22 }];
      const p = along(path, ph);
      const dot = <ReqDot key={`r${i}`} id={ID} x={p.x} y={p.y} r={4.6} color={READ} opacity={fade * webU} />;
      if (toRepl && p.x > MASTER.x - dr && p.x < MASTER.x + dr * 1.3) behind.push(dot);
      else front.push(dot);
    }
    // writes: one in a while, larger, always to the master
    for (let k = 0; k < 2; k++) {
      const ph = (life * 0.13 + k * 0.5) % 1;
      const w = WEB[(k + 1) % 3];
      const path: Pt[] = [
        { x: 30, y: w.y - 45 },
        { x: w.x, y: w.y - 45 },
        { x: CACHE.x, y: CACHE.y0 - 4 },
        { x: masterMid.x + 4, y: masterTop + 40 },
      ];
      const p = along(path, ph);
      front.push(<WriteDot key={`w${k}`} id={ID} x={p.x} y={p.y} r={7} opacity={smooth(Math.min(ph * 10, (1 - ph) * 8)) * flow * webU} />);
    }
  }

  // --- line 0: the grid of a hundred, sliding into a line --------------------------------------------------------
  const gridU = n(S.grid);
  const lineUp = n(S.lineUp);
  const gridNodes: ReactNode[] = [];
  if (gridU > 0.01) {
    for (let k = 0; k < 100; k++) {
      const appear = clamp(gridU * 1.6 - (k / 100) * 0.6);
      if (appear <= 0) continue;
      const g = { x: GRID.x + (k % 10) * GRID.step, y: GRID.y + Math.floor(k / 10) * GRID.step };
      const l = { x: 70 + (99 - k) * 5.2, y: LINE_Y + ((k % 2) - 0.5) * 7 };
      const u = smooth(clamp(lineUp * 1.5 - (k / 100) * 0.5));
      const p = lerpPt(g, l, u);
      gridNodes.push(<circle key={k} cx={p.x} cy={p.y} r={4.6} fill={READ} opacity={appear} />);
    }
  }

  // --- labels ------------------------------------------------------------------------------------------------------
  const labels: ReactNode[] = [];
  const add = (key: string, o: number, node: ReactNode) => {
    if (o > 0.01) labels.push(<g key={key} opacity={o}>{node}</g>);
  };
  add(
    'write1',
    n(S.write1),
    <g>
      <WriteDot id={ID} x={WRITE1.x} y={WRITE1.y} r={11} />
      <Label x={WRITE1.x} y={WRITE1.y - 34} size={30} color={REQ} weight={700}>
        1 write
      </Label>
    </g>,
  );
  add(
    'exLab',
    n(S.exLab),
    <g>
      <Label x={lerp(GRID.x + 4.5 * GRID.step, 330, smooth(n(S.lineUp)))} y={lerp(GRID.y - 26, LINE_Y - 30, smooth(n(S.lineUp)))} size={34} color={READ} weight={800}>
        100 reads
      </Label>
      <Label x={330} y={430} size={22} color={DIM} weight={500}>
        an example system
      </Label>
    </g>,
  );
  add('webLab', n(S.webLab), <Label x={WEB[0].x} y={WEB[0].y - 116} size={28} color={WEB_HI} weight={700}>web tier</Label>);
  add('masterLab', n(S.masterLab), <Label x={MASTER.x} y={masterTop - 58} size={30} color={DB_HI} weight={700}>write master</Label>);
  add(
    'healthLab',
    n(S.healthLab),
    <Label x={MASTER.x + dr * 1.22 + 22} y={MASTER.y - dh * 0.5 + 54} size={26} anchor="start" color={INK}>
      master health
    </Label>,
  );
  const neckU = n(S.neck);
  if (neckU > 0.01) {
    labels.push(
      <g key="neck" opacity={clamp(neckU * 1.5)} transform={`translate(0,${(1 - clamp(neckU)) * -60})`}>
        <Label x={MASTER.x} y={MASTER.y - dh * 0.5 + 96} size={40} color={BAD} weight={800}>
          bottleneck
        </Label>
      </g>,
    );
  }
  const wrU = n(S.wrench);
  if (wrU > 0.01) {
    const wy = lerp(masterTop - 120, masterTop + 18, smooth(wrU));
    labels.push(
      <g key="wrench" opacity={clamp(wrU * 2)}>
        <g transform={`translate(${MASTER.x - dr + 10},${wy}) rotate(-35)`}>
          <rect x={-6} y={-4} width={12} height={58} rx={5} fill={INK} />
          <path d="M-16,-18 A16,16 0 1 1 16,-18 L8,-18 L8,-30 L-8,-30 L-8,-18 Z" fill={INK} />
        </g>
        <Label x={MASTER.x - dr - 58} y={masterTop + 32} size={26} anchor="end">
          tuned queries
        </Label>
      </g>,
    );
  }
  const innerU = n(S.inner);
  if (innerU > 0.01) {
    labels.push(
      <g key="inner" opacity={innerU}>
        <rect x={MASTER.x - 44} y={masterTop + 54} width={88} height={40} rx={8} fill="#0b1024" stroke={CACHE_C} strokeWidth={3} />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={MASTER.x - 34 + k * 18} y={masterTop + 64} width={12} height={20} rx={2} fill={CACHE_C} opacity={0.5 + 0.5 * Math.abs(Math.sin(life * 3 + k))} />
        ))}
        <Label x={MASTER.x - dr - 58} y={masterTop + 84} size={26} anchor="end" color={CACHE_C}>
          built-in cache
        </Label>
      </g>,
    );
  }
  const stampU = n(S.stamp);
  if (stampU > 0.01) {
    labels.push(
      <g key="stamp" opacity={clamp(stampU)} transform={`translate(1070,${MASTER.y - 120}) rotate(-9) scale(${0.6 + 0.4 * stampU})`}>
        <rect x={-110} y={-36} width={220} height={66} rx={10} fill="none" stroke={BAD} strokeWidth={5} />
        <Label x={0} y={10} size={34} color={BAD} weight={800}>
          not enough
        </Label>
      </g>,
    );
  }
  // the comparison: read 1 MB in sequence
  const rows = n(S.rowsLab);
  const diskRow = n(S.diskRow);
  const memBar = n(S.memBar);
  const diskBar = n(S.diskBar);
  add('title', n(S.title), <Label x={BAR.x} y={62} size={26} anchor="start" color={DIM} weight={600}>read 1 MB in sequence</Label>);
  add('memRow', rows, <Label x={BAR.x - 16} y={BAR.y1 + 11} size={32} anchor="end" color={CACHE_C} weight={700}>memory</Label>);
  add('diskRow', diskRow, <Label x={BAR.x - 16} y={BAR.y2 + 11} size={32} anchor="end" color={WARN} weight={700}>disk</Label>);
  const memW = BAR.full / 120;
  add(
    'memBar',
    memBar,
    <g>
      <rect x={BAR.x} y={BAR.y1 - BAR.h / 2} width={memW} height={BAR.h} rx={2} fill={CACHE_C} />
      <Label x={BAR.x + memW + 16} y={BAR.y1 + 22} size={64} anchor="start" color={CACHE_C} weight={800}>
        250 µs
      </Label>
    </g>,
  );
  if (diskBar > 0.01) {
    const w = BAR.full * diskBar;
    labels.push(
      <g key="diskBar" opacity={Math.min(1, diskBar * 3)}>
        <rect x={BAR.x} y={BAR.y2 - BAR.h / 2} width={w} height={BAR.h} rx={4} fill={WARN} />
        <Label x={BAR.x + w} y={BAR.y2 - 30} size={64} anchor="end" color={WARN} weight={800}>
          30 ms
        </Label>
      </g>,
    );
  }
  add(
    'times',
    n(S.times),
    <g>
      <text x={BAR.x + 30} y={BAR.y2 + 10} fontFamily="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif" fontSize={28} fontWeight={800} fill="#2a1a02">
        120× longer
      </text>
    </g>,
  );
  add('cacheLab', n(S.cacheLab), <Label x={CACHE.x} y={CACHE.y0 - 22} size={28} color={CACHE_C} weight={700}>memory cache</Label>);
  add('sessLab', n(S.sessLab), <Label x={CACHE.x} y={CACHE.y1 - 22} size={22} color={SESSION_C} weight={700}>user sessions</Label>);
  add(
    'stateless',
    n(S.stateless),
    <Label x={WEB[0].x + 10} y={112} size={46} color={GOOD} weight={800}>
      stateless
    </Label>,
  );
  add(
    'auto',
    n(S.auto),
    <g>
      <Label x={WEB[0].x + 10} y={146} size={22} color={INK} weight={600}>
        autoscaling comes next →
      </Label>
    </g>,
  );
  add(
    'replLab',
    n(S.replLab),
    <g>
      <Label x={REPL[0].x} y={REPL[0].y - 150} size={28} color={DB_HI} weight={700}>
        read replicas
      </Label>
      {REPL.map((r, i) => (
        <Label key={i} x={r.x - 74} y={r.y - 36} size={20} anchor="end" color={DIM} weight={600}>
          read-only
        </Label>
      ))}
    </g>,
  );
  add('copyLab', n(S.copyLab), <Label x={REPL[0].x} y={REPL[0].y - 186} size={22} color={DIM} weight={600}>updates copied across</Label>);
  add(
    'rules',
    Math.max(n(S.ruleW), n(S.ruleR)),
    <g>
      <g opacity={n(S.ruleW)}>
        <Label x={CACHE.x + 40} y={136} size={28} color={REQ} weight={700}>
          writes → master
        </Label>
      </g>
      <g opacity={n(S.ruleR)}>
        <Label x={CACHE.x + 40} y={172} size={28} color={READ} weight={700}>
          reads → replicas
        </Label>
      </g>
    </g>,
  );
  add(
    'masterLab2',
    n(S.masterLab2) * (1 - n(S.only)),
    <Label x={MASTER.x} y={masterTop - 58} size={30} color={DB_HI} weight={700}>
      master
    </Label>,
  );
  add(
    'only',
    n(S.only),
    <Label x={MASTER.x} y={masterTop - 58} size={30} color={REQ} weight={700}>
      master: writes only
    </Label>,
  );
  add(
    'delegated',
    n(S.delegated),
    <Label x={CACHE.x + 40} y={154} size={28} color={READ} weight={700}>
      reads: cache + replicas
    </Label>,
  );
  add(
    'next',
    n(S.next),
    <Label x={640} y={86} size={32} weight={700}>
      next: grow and shrink on its own
    </Label>,
  );

  // --- the cache block -------------------------------------------------------------------------------------------
  let cacheNode: ReactNode = null;
  if (cache > 0.01) {
    const cy = lerp(CACHE.y0 - 260, CACHE.y0, smooth(cache));
    const h = CACHE.y1 - CACHE.y0;
    const glowC = n(S.glowC);
    cacheNode = (
      <g opacity={clamp(cache * 2)}>
        <ellipse cx={CACHE.x} cy={cy + h / 2} rx={CACHE.w * 1.1} ry={h * 0.75} fill={`url(#${ID}-glow-files)`} opacity={0.5 + glowC * 0.5} />
        <rect x={CACHE.x - CACHE.w / 2} y={cy} width={CACHE.w} height={h} rx={16} fill="#0c2a2a" stroke={CACHE_C} strokeWidth={4 + glowC * 3} />
        {Array.from({ length: 4 }, (_, r) =>
          Array.from({ length: 5 }, (_, c) => (
            <rect
              key={`m${r}${c}`}
              x={CACHE.x - CACHE.w / 2 + 16 + c * 25}
              y={cy + 18 + r * 26}
              width={18}
              height={18}
              rx={3}
              fill={CACHE_C}
              opacity={0.35 + 0.45 * Math.abs(Math.sin(life * 1.7 + r * 1.3 + c * 0.7))}
            />
          )),
        )}
      </g>
    );
  }
  // session chips: in each web server, then flying into the cache
  const sess = n(S.sess);
  const chipsIn = n(S.chipsIn);
  const glowS = n(S.glowS);
  const chipNodes: ReactNode[] = [];
  if (chipsIn > 0.01) {
    WEB.forEach((w, i) => {
      const u = smooth(clamp(sess * 1.6 - i * 0.3));
      const from = { x: w.x + 22, y: w.y - 22 };
      const to = { x: CACHE.x - 40 + i * 40, y: CACHE.y1 - 64 };
      const p = lerpPt(from, to, u);
      chipNodes.push(<SessionChip key={i} x={p.x} y={p.y - Math.sin(Math.PI * u) * 70} s={1 + glowS * 0.25} opacity={chipsIn} />);
    });
  }

  // --- web servers -----------------------------------------------------------------------------------------------
  const same = n(S.same);
  const swap = n(S.swap);
  const webNodes = WEB.map((w, i) => {
    let o = webU;
    if (i === 1 && swap > 0 && swap < 1) o *= swap < 0.4 ? 1 - swap / 0.4 : swap < 0.55 ? 0 : (swap - 0.55) / 0.45;
    return (
      <WebServer key={i} id={ID} x={w.x} y={w.y} w={84} h={90} opacity={o} rim={same > 0.5 ? GOOD : undefined} glow={same * 0.25} />
    );
  });

  // --- replicas and the copy lines -------------------------------------------------------------------------------
  const glowR = n(S.glowR);
  const replNodes: ReactNode[] = [];
  if (repl > 0.01) {
    REPL.forEach((r, i) => {
      const u = smooth(clamp(repl * 1.5 - i * 0.3));
      if (u <= 0) return;
      const start = { x: MASTER.x + dr * 0.8, y: MASTER.y - dh * 0.55 };
      const end = { x: r.x - 56, y: r.y - 50 };
      replNodes.push(
        <g key={`rl${i}`} opacity={u}>
          <line x1={start.x} y1={start.y} x2={lerp(start.x, end.x, u)} y2={lerp(start.y, end.y, u)} stroke={DB_HI} strokeWidth={3} strokeDasharray="6 7" opacity={0.7} />
          {[0, 1, 2].map((k) => {
            const ph = (life * 0.45 + k / 3) % 1;
            const p = lerpPt(start, end, ph);
            return <circle key={k} cx={p.x} cy={p.y} r={4} fill={DB_HI} opacity={smooth(Math.min(ph * 6, (1 - ph) * 6)) * u} />;
          })}
          <Drum id={ID} x={r.x} y={r.y} r={52 * u} h={92 * u} health={0.93} glow={glowR * 0.8} tint="#8fd0ff" />
        </g>,
      );
    });
  }

  // the one thin write line into the calm master
  const writeLineU = n(S.writeLine);
  const outline = n(S.outline);
  let outlineNode: ReactNode = null;
  if (outline > 0.01) {
    const b = Math.sin(life * 1.6) * 16;
    outlineNode = (
      <rect
        x={72 - b}
        y={118 - b * 0.6}
        width={1150 + 2 * b}
        height={384 + 1.2 * b}
        rx={30}
        fill="none"
        stroke={INK}
        strokeWidth={3}
        strokeDasharray="12 10"
        opacity={outline * 0.75}
      />
    );
  }

  const drumScale = breathe * (0.85 + 0.15 * n(S.drumIn));
  const cmpK = 1 - 0.2 * smooth(n(S.cmp));
  const cmpLabels = new Set(['title', 'memRow', 'diskRow', 'memBar', 'diskBar', 'times']);
  const sceneLabels = labels.filter((l) => !cmpLabels.has(String((l as { key: string | null }).key)));
  const topLabels = labels.filter((l) => cmpLabels.has(String((l as { key: string | null }).key)));
  return (
    <g>
      <Defs id={ID} />
      <g transform={`translate(640,500) scale(${cmpK}) translate(-640,-500)`}>
      {outlineNode}
      {replNodes}
      {n(S.ruleR) > 0.01 &&
        REPL.map((r, i) => (
          <g key={`ra${i}`} opacity={n(S.ruleR)}>
            <path d={`M${CACHE.x + CACHE.w / 2 + 6},${CACHE.y0 + 60 + i * 90} Q${MASTER.x},${r.y - 46 + (i ? 60 : -90)} ${r.x - 66},${r.y - 46}`} fill="none" stroke={READ} strokeWidth={4} strokeDasharray="10 8" />
            <path d={`M${r.x - 60},${r.y - 46} l-14,-8 l0,16 Z`} fill={READ} />
          </g>
        ))}
      {behind}
      <g opacity={n(S.drumIn)} transform={`translate(${MASTER.x},${MASTER.y}) scale(${drumScale}) translate(${-MASTER.x},${-MASTER.y})`}>
        <Drum id={ID} x={MASTER.x} y={MASTER.y} r={dr} h={dh} health={qHealth} ringW={16} glow={0.7} glowColor={health < 0.35 ? 'bad' : health < 0.7 ? 'warn' : 'db'} />
      </g>
      {writeLineU > 0.01 && (
        <g opacity={writeLineU}>
          <path d={`M${WEB[0].x + 40},${WEB[0].y - 60} Q${CACHE.x},${CACHE.y0 - 6} ${masterMid.x + 4},${masterTop + 40}`} fill="none" stroke={REQ} strokeWidth={3} />
        </g>
      )}
      {cacheNode}
      {webNodes}
      {chipNodes}
      {gridNodes}
      {front}
      {sceneLabels}
      </g>
      {topLabels}
    </g>
  );
}
export const vizScene = () => scene;
