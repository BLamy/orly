// One Gulp, chapter 3: the fair race. The amber volume, held to one core, against the grey ghost of the old way;
// then what the bars say about run speed, a second tester's 12.5x, the 405x headline, and program size.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  C,
  CELL_N,
  CastDefs,
  Cells,
  Clamp,
  CoreLights,
  Label,
  Machine,
  OneCell,
  PITCH,
  Sheet,
  Slab,
  VolumeShell,
  cellScreen,
  clamp01,
  lerp,
  seg,
  smooth,
  volYaw,
} from './cast';
import type { View } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-gulp-3';

// --- layout ------------------------------------------------------------------------------------------------------
const VOL = { x: 300, y: 330, s: 88 };
const VOL_END = { x: 640, y: 290, s: 118 };
const PIPS = { y: 498, n: 8, gap: 28 };
const KEEP = 3;
const OUT_ORDER = [7, 0, 6, 1, 5, 2, 4];
const GH = { x: 880, y: 330 }; // ghost machine
const GS = { x: 1100, y: 330 }; // ghost slabs and clamp
const GCC_X = 985;
const FEED = { x: 640, y: 118 };

// bars (right side): x where they start and the longest length
const BAR_X = 760;
const BAR_MAX = 420;
// run times, ms
const FIB = [
  { name: 'GCC', v: 69, c: '#9aa2b1' },
  { name: 'Clang', v: 64, c: '#9aa2b1' },
  { name: 'FTLC', v: 64, c: C.amber },
];
const LOOP = [
  { name: 'GCC', v: 1.2, c: '#9aa2b1' },
  { name: 'FTLC', v: 1.7, c: C.amber },
];
// SQLite program sizes, bytes (shown only as lengths)
const SIZES = [
  { name: 'FTLC', v: 1990912, c: C.amber },
  { name: 'Clang', v: 1563896, c: '#9aa2b1' },
  { name: 'GCC', v: 1478640, c: '#9aa2b1' },
];
// the 405x sketch: made-up heights around a line, not data
const SKETCH = (() => {
  const r = mulberry32(31);
  const raw = Array.from({ length: 9 }, () => 0.45 + r() * 1.05);
  // scaled so their geometric mean sits exactly on the dashed line
  const gm = Math.exp(raw.reduce((acc, x) => acc + Math.log(x), 0) / raw.length);
  return raw.map((x) => x / gm);
})();
const EDGE_CELL = 6 + 2 * CELL_N + 6 * CELL_N * CELL_N; // right-front edge

const fmt = (x: number, d: number) => x.toFixed(d);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const go = (c: ChannelRef<number>, at0: number, dur: number, e = ease.enter, to = 1) =>
    tl.tween(c, to, { at: at0, dur, ease: e });
  const back = (c: ChannelRef<number>, at0: number, dur = 0.5) => tl.tween(c, 0, { at: at0, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: an old laptop, the same flags for everyone
  const ghostIn = ch('ghostIn');
  go(ghostIn, 0.1, 0.8);
  const names = ch('names');
  go(names, 0.2, 0.6);
  const laptop = ch('laptop');
  go(laptop, voice.on(0, 'old'), 0.7);
  const flags = ch('flags');
  go(flags, voice.on(0, 'same'), 0.6);
  const laptopOut = ch('laptopOut');
  go(laptopOut, voice.end(1) + 0.3, 0.6, ease.move);

  // line 1: all cores, then one thread; GCC and Clang one thread each
  const allCores = ch('allCores');
  go(allCores, voice.on(1, 'all its'), 0.6);
  const oneThread = ch('oneThread');
  go(oneThread, voice.on(1, 'held'), 0.9, ease.linear);
  const gccPip = ch('gccPip');
  go(gccPip, voice.on(1, 'GCC'), 0.5);
  const gccOnly = ch('gccOnly');
  go(gccOnly, voice.on(2, 'GCC'), 0.4);

  // line 2: LZ4; GCC's counter runs to 18.5
  const feed = ch('feed');
  go(feed, voice.on(2, 'LZ4'), 0.7);
  const gccRun = ch('gccRun');
  go(gccRun, voice.on(2, 'GCC'), voice.on(2, '18.5') - voice.on(2, 'GCC'), ease.linear);

  // line 3: FTLC, one thread: 0.32
  const ftlcRun = ch('ftlcRun');
  go(ftlcRun, voice.on(3, '0.32') - 0.05, 0.4, ease.linear);

  // line 4: Lua: both gauges blank, then 10.5 and 0.49
  const lua = ch('lua');
  go(lua, voice.at(4) - 0.1, 0.6, ease.move);
  const gccRun2 = ch('gccRun2');
  go(gccRun2, voice.on(4, 'language'), voice.on(4, '10.5') - voice.on(4, 'language'), ease.linear);
  const ftlcRun2 = ch('ftlcRun2');
  go(ftlcRun2, voice.on(4, '0.49') - 0.05, 0.4, ease.linear);

  // line 5: not the whole story; a parallel GCC; the missing pipeline
  const story = ch('story');
  go(story, voice.on(5, 'cores'), 0.6);
  const parallel = ch('parallel');
  go(parallel, voice.on(5, 'parallel'), 0.6);
  back(parallel, voice.on(5, 'makers'), 0.5);
  const pipeOut = ch('pipeOut');
  go(pipeOut, voice.on(5, 'missing'), 0.9, ease.linear);

  // line 6: run speed bars
  const raceOut = ch('raceOut');
  go(raceOut, voice.end(5) + 0.3, 0.6, ease.move);
  const fib = ch('fib');
  go(fib, voice.on(6, 'about'), 1.0, ease.move);
  const loop = ch('loop');
  go(loop, voice.on(6, 'always'), 1.0, ease.move);
  const runOut = ch('runOut');
  go(runOut, voice.end(6) + 0.4, 0.6, ease.move);

  // line 7: a second tester; about 12.5x faster than Clang
  const sqlite = ch('sqlite');
  go(sqlite, voice.on(7, 'SQLite'), 0.6);
  const race2 = ch('race2');
  go(race2, voice.on(7, 'FTLC'), voice.on(7, 'times') - voice.on(7, 'FTLC'), ease.linear);
  const ratio = ch('ratio');
  go(ratio, voice.on(7, 'twelve'), 0.5);
  const r2Out = ch('r2Out');
  go(r2Out, voice.end(7) + 0.4, 0.6, ease.move);

  // line 8: 405x, one bar per project
  const tall = ch('tall');
  go(tall, voice.on(8, '405') - 0.1, 0.9, ease.move);
  const split = ch('split');
  go(split, voice.on(8, 'one bar'), 1.1, ease.move);
  const each = ch('each');
  go(each, voice.on(8, 'each'), 0.5);
  const hOut = ch('hOut');
  go(hOut, voice.end(8) + 0.4, 0.6, ease.move);

  // line 9: SQLite program size
  const size = ch('size');
  go(size, voice.on(9, "FTLC's"), 1.2, ease.move);
  const largest = ch('largest');
  go(largest, voice.on(9, 'largest'), 0.5);
  const sizeOut = ch('sizeOut');
  go(sizeOut, voice.end(9) + 0.3, 0.6, ease.move);

  // line 10: full builds; one small change
  const center = ch('center');
  go(center, voice.at(10), 1.4, ease.move);
  const edit = ch('edit');
  go(edit, voice.on(10, 'one small') - 0.05, 0.5);
  const editLbl = ch('editLbl');
  go(editLbl, voice.on(10, 'small thing'), 0.5);

  return {
    tl,
    clock,
    ghostIn,
    names,
    laptop,
    flags,
    laptopOut,
    allCores,
    oneThread,
    gccPip,
    gccOnly,
    feed,
    gccRun,
    ftlcRun,
    lua,
    gccRun2,
    ftlcRun2,
    story,
    parallel,
    pipeOut,
    raceOut,
    fib,
    loop,
    runOut,
    sqlite,
    race2,
    ratio,
    r2Out,
    tall,
    split,
    each,
    hOut,
    size,
    largest,
    sizeOut,
    center,
    edit,
    editLbl,
  };
}
const scene = buildScene();

function Laptop({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y})`} fill="none" stroke="#c5cbd6" strokeWidth={2.5} strokeLinejoin="round">
      <rect x={-78} y={-56} width={156} height={100} rx={8} fill="#11151c" />
      <rect x={-66} y={-45} width={132} height={78} rx={3} stroke="#5d6574" strokeWidth={1.5} />
      <path d="M-98,48 L98,48 L110,62 L-110,62 Z" fill="#1b2029" />
      <line x1={-20} y1={55} x2={20} y2={55} strokeWidth={1.5} />
      {/* a scuff and a sticker: it is old */}
      <line x1={36} y1={-30} x2={52} y2={-16} stroke="#5d6574" strokeWidth={1.2} />
    </g>
  );
}

function Bar({
  x,
  y,
  w,
  h = 30,
  color,
  name,
  o = 1,
  glow = 0,
  value,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  color: string;
  name: string;
  o?: number;
  glow?: number;
  value?: string;
}) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)}>
      {glow > 0 && <rect x={x - 6} y={y - h / 2 - 6} width={w + 12} height={h + 12} rx={10} fill={color} opacity={0.18 * glow} />}
      <rect x={x} y={y - h / 2} width={Math.max(2, w)} height={h} rx={6} fill={color} />
      <rect x={x} y={y - h / 2} width={Math.max(2, w)} height={4} rx={2} fill="#ffffff" opacity={0.3} />
      <Label x={x - 16} y={y + 10} text={name} size={28} anchor="end" color={color === C.amber ? C.amber : '#d5dae2'} />
      {value && <Label x={x + w + 12} y={y + 9} text={value} size={24} anchor="start" color={color === C.amber ? C.amber : '#d5dae2'} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const t = g(scene.clock);

  const center = smooth(g(scene.center));
  const v: View = {
    cx: lerp(VOL.x, VOL_END.x, center),
    cy: lerp(VOL.y, VOL_END.y, center),
    s: lerp(VOL.s, VOL_END.s, center),
    yaw: volYaw(t + 40),
    pitch: PITCH,
  };
  const pipsY = lerp(PIPS.y, VOL_END.y + 205, center);
  const pipX = (i: number) => v.cx + (i - KEEP) * PIPS.gap;

  // FTLC's lights: one at first (as chapter 2 ended), all on "all its cores", back to one on "held to one thread"
  const allC = g(scene.allCores);
  const one = g(scene.oneThread);
  const pipLit = (i: number) => {
    if (i === KEEP) return 1;
    if (one > 0) {
      const k = OUT_ORDER.indexOf(i);
      return one < (k + 1) / (OUT_ORDER.length + 1) ? 1 : 0;
    }
    return allC;
  };

  const raceO = 1 - g(scene.raceOut);
  const ghostO = g(scene.ghostIn) * raceO;
  const pipeOut = g(scene.pipeOut);
  const slabFlick = pipeOut > 0 && pipeOut < 1 ? (Math.floor(t * 12) % 2 ? 0.25 : 1) * (1 - pipeOut) : 1 - pipeOut;

  // counters: LZ4 then Lua; blank when the sheet changes
  const lua = g(scene.lua);
  const gccV = lua > 0.5 ? g(scene.gccRun2) * 10.5 : g(scene.gccRun) * 18.5;
  const ftlcV = lua > 0.5 ? g(scene.ftlcRun2) * 0.49 : g(scene.ftlcRun) * 0.32;
  const gccShown = lua > 0.5 ? g(scene.gccRun2) > 0 : g(scene.gccRun) > 0;
  const ftlcShown = lua > 0.5 ? g(scene.ftlcRun2) > 0 : g(scene.ftlcRun) > 0;
  const swapO = lua > 0 && lua < 1 ? Math.abs(lua - 0.5) * 2 : 1;
  const feedO = g(scene.feed) * raceO;

  const edit = g(scene.edit);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ===== the volume, FTLC ===== */}
      <VolumeShell v={v} id={ID} layer="back" />
      <Cells v={v} look={(i) => (i === EDGE_CELL && edit > 0 ? null : { c: C.cell, o: 0.85 })} />
      <VolumeShell v={v} id={ID} layer="front" bright={0.75} />
      {edit > 0 && (() => {
        const [x, y] = cellScreen(v, EDGE_CELL);
        return <OneCell v={v} x={x} y={y} k={lerp(1, 1.5, edit)} c="#ffffff" halo={edit} id={ID} />;
      })()}
      <CoreLights
        x={v.cx}
        y={pipsY}
        n={PIPS.n}
        gap={PIPS.gap}
        r={10}
        lit={pipLit}
        show={(i) => (i === KEEP ? 1 : pipLit(i)) * raceO}
        id={ID}
      />
      <Label
        x={pipX(KEEP) + (allC > 0.5 && one < 0.95 ? 4.5 * PIPS.gap : 0) + 26}
        y={pipsY + 9}
        text={allC > 0.5 && one < 0.5 ? 'all cores' : '1 thread'}
        size={26}
        anchor="start"
        color={C.core}
        o={allC * raceO /* only the first tester's race was held to one thread */}
      />
      <Label x={v.cx} y={72} text="FTLC" size={32} color={C.amber} o={g(scene.names) * (1 - center)} />

      {/* ===== the ghost of the old way, GCC ===== */}
      {ghostO > 0.01 && (
        <g opacity={ghostO}>
          <Machine cx={GH.x} cy={GH.y} s={0.72} ghost={1} id={ID} />
          <g opacity={slabFlick}>
            {[0, 1, 2].map((k) => (
              <rect
                key={k}
                x={GS.x - 52}
                y={GS.y - 58 + k * 42}
                width={104}
                height={32}
                rx={5}
                fill="none"
                stroke={C.ghost}
                strokeWidth={1.5}
                strokeDasharray="6 5"
              />
            ))}
            <Clamp x0={GS.x - 52} x1={GS.x + 52} yTop={GS.y - 62} yBot={GS.y + 62} ghost={1} id={ID} />
          </g>
          <CoreLights
            x={GCC_X}
            y={PIPS.y}
            n={3}
            gap={28}
            r={10}
            lit={(i) => (i === 0 ? g(scene.gccPip) : g(scene.parallel))}
            show={(i) => (i === 0 ? g(scene.gccPip) : g(scene.parallel))}
            id={ID}
          />
          <Label x={GCC_X + 26} y={PIPS.y + 9} text="1 thread each" size={26} anchor="start" color={C.core} o={g(scene.gccPip) * (1 - g(scene.parallel))} />
          <Label x={GCC_X + 84} y={PIPS.y + 9} text="parallel GCC" size={26} anchor="start" color={C.muted} o={g(scene.parallel)} />
          <Label x={GCC_X} y={72} text="GCC, Clang" size={32} color="#d5dae2" o={g(scene.names) * (1 - g(scene.gccOnly))} />
          <Label x={GCC_X} y={72} text="GCC" size={32} color="#d5dae2" o={g(scene.gccOnly)} />
        </g>
      )}

      {/* ===== line 0–1: the laptop ===== */}
      <Laptop x={605} y={150} o={g(scene.laptop) * (1 - g(scene.laptopOut))} />
      <Label x={605} y={252} text="old laptop, first release" size={26} color={C.muted} o={g(scene.laptop) * (1 - g(scene.laptopOut))} />
      <Label x={605} y={292} text="same flags for all" size={26} color={C.muted} o={g(scene.flags) * (1 - g(scene.laptopOut))} />

      {/* ===== lines 2–5: the program being built feeds both sides; the counters ===== */}
      {feedO > 0.01 && (
        <g opacity={feedO}>
          {[v.cx + 60, GCC_X - 60].map((tx, k) => {
            const d = `M${FEED.x + (k ? 44 : -44)},${FEED.y + 10} C${FEED.x + (k ? 120 : -120)},${FEED.y + 10} ${tx},${FEED.y + 40} ${tx},${190}`;
            return (
              <path
                key={k}
                d={d}
                fill="none"
                stroke={C.sheet}
                strokeWidth={2}
                strokeOpacity={0.6}
                strokeDasharray="5 9"
                strokeDashoffset={-t * 30}
              />
            );
          })}
          <g opacity={swapO}>
            <Sheet cx={FEED.x} cy={FEED.y} w={70} h={86} lines={5} seed={lua > 0.5 ? 91 : 90} glow={0.6} id={ID} />
            <Label x={FEED.x} y={FEED.y + 84} text={lua > 0.5 ? 'Lua' : 'LZ4'} size={32} color={C.sheet} />
          </g>
        </g>
      )}
      <Label x={GCC_X} y={156} text={gccShown ? `${fmt(gccV, 1)} s` : ''} size={80} weight={700} color="#e6e9ee" o={raceO * swapO} />
      {/* Clang's time from the same table: it is much closer than GCC's, so it is shown too */}
      <Label x={GCC_X + 27} y={202} text={lua > 0.5 ? 'Clang 4.0 s' : 'Clang 4.3 s'} size={30} color="#d5dae2" o={(lua > 0.5 ? clamp01((g(scene.gccRun2) - 0.8) * 5) : clamp01((g(scene.gccRun) - 0.8) * 5)) * raceO * swapO} />
      <Label x={v.cx} y={156} text={ftlcShown ? `${fmt(ftlcV, 2)} s` : ''} size={80} weight={700} color={C.amber} o={raceO * swapO * (1 - center)} />
      <Label x={640} y={300} text="cores are not" size={32} color="#ffffff" o={g(scene.story) * raceO} />
      <Label x={640} y={340} text="the whole story" size={32} color="#ffffff" o={g(scene.story) * raceO} />

      {/* ===== line 6: run speed ===== */}
      {(() => {
        const o = 1 - g(scene.runOut);
        const f = g(scene.fib);
        const l = g(scene.loop);
        if (f <= 0 || o <= 0.01) return null;
        return (
          <g opacity={o}>
            <Label x={BAR_X - 120} y={128} text="run time: shorter is faster" size={24} anchor="start" color={C.muted} weight={500} o={f} />
            <Label x={BAR_X - 120} y={178} text="Lua: recursive Fibonacci" size={28} anchor="start" color="#ffffff" o={f} />
            {FIB.map((b, k) => (
              <Bar key={k} x={BAR_X} y={222 + k * 44} w={(b.v / 69) * BAR_MAX * smooth(f)} color={b.c} name={b.name} o={f} value={`${b.v} ms`} />
            ))}
            <Label x={BAR_X - 120} y={390} text="a plain 8-bit vector loop" size={28} anchor="start" color="#ffffff" o={l} />
            {LOOP.map((b, k) => (
              <Bar key={k} x={BAR_X} y={434 + k * 44} w={(b.v / 1.7) * BAR_MAX * smooth(l)} color={b.c} name={b.name} o={l} glow={b.c === C.amber ? l : 0} value={`${b.v} ms`} />
            ))}
          </g>
        );
      })()}

      {/* ===== line 7: about 12.5x faster than Clang ===== */}
      {(() => {
        const o = g(scene.sqlite) * (1 - g(scene.r2Out));
        if (o <= 0.01) return null;
        const r = g(scene.race2);
        const clangW = BAR_MAX * r;
        const ftlcW = Math.min(clangW, BAR_MAX / 12.5);
        return (
          <g opacity={o}>
            <Label x={BAR_X - 120} y={150} text="SQLite, and the core" size={28} anchor="start" color="#ffffff" />
            <Label x={BAR_X - 120} y={186} text="of a formatting library" size={28} anchor="start" color="#ffffff" />
            <Label x={BAR_X - 120} y={226} text="build time" size={24} anchor="start" color={C.muted} weight={500} />
            {r > 0 && <Bar x={BAR_X} y={276} w={clangW} color="#9aa2b1" name="Clang" />}
            {r > 0 && <Bar x={BAR_X} y={324} w={ftlcW} color={C.amber} name="FTLC" />}
            <Label x={BAR_X - 120} y={392} text="about" size={28} anchor="start" color="#ffffff" o={g(scene.ratio)} />
            <Label x={BAR_X - 124} y={472} text="12.5×" size={96} anchor="start" weight={800} color={C.amber} o={g(scene.ratio)} />
            <Label x={BAR_X + 160} y={438} text="faster" size={30} anchor="start" color="#ffffff" o={g(scene.ratio)} />
            <Label x={BAR_X + 160} y={472} text="than Clang" size={30} anchor="start" color="#ffffff" o={g(scene.ratio)} />
          </g>
        );
      })()}

      {/* ===== line 8: the 405x headline over one bar per project ===== */}
      {(() => {
        const o = g(scene.tall) * (1 - g(scene.hOut));
        if (o <= 0.01) return null;
        const sp = smooth(g(scene.split));
        const base = 450;
        const meanH = 185;
        const x0 = 680;
        const w0 = 90;
        const n = SKETCH.length;
        const bw = 28;
        const gap = 10;
        const tallH = meanH * smooth(g(scene.tall));
        return (
          <g opacity={o}>
            {SKETCH.map((hk, k) => {
              const xx = lerp(x0, x0 + k * (bw + gap), sp);
              const ww = lerp(w0, bw, sp);
              const hh = lerp(tallH, meanH * hk, sp);
              return (
                <rect
                  key={k}
                  x={xx}
                  y={base - hh}
                  width={ww}
                  height={hh}
                  rx={5}
                  fill={C.amber}
                  opacity={k === 0 ? 1 : sp}
                />
              );
            })}
            <line x1={x0 - 10} x2={x0 + n * (bw + gap)} y1={base} y2={base} stroke={C.muted} strokeWidth={1.5} />
            {sp > 0.02 && (
              <line
                x1={x0 - 10}
                x2={lerp(x0 + w0, x0 + n * (bw + gap) + 10, sp)}
                y1={base - meanH}
                y2={base - meanH}
                stroke="#ffffff"
                strokeWidth={2.5}
                strokeDasharray="8 6"
              />
            )}
            <Label x={1046} y={base - meanH + 30} text="405×" size={80} anchor="start" weight={800} color="#ffffff" o={g(scene.tall)} />
            <Label x={1050} y={base - meanH + 70} text="faster" size={30} anchor="start" color="#ffffff" o={g(scene.tall)} />
            <Label x={x0 + (n * (bw + gap)) / 2} y={base + 40} text="each: one project, FTLC vs GCC" size={24} anchor="middle" color={C.muted} o={g(scene.each)} />
            <Label x={x0 + (n * (bw + gap)) / 2} y={104} text="a sketch, not data" size={24} anchor="middle" color={C.muted} />
          </g>
        );
      })()}

      {/* ===== line 9: SQLite program size ===== */}
      {(() => {
        const o = g(scene.size) * (1 - g(scene.sizeOut));
        if (o <= 0.01) return null;
        const u = smooth(g(scene.size));
        const lg = g(scene.largest);
        return (
          <g opacity={clamp01(o * 2)}>
            <Label x={BAR_X - 120} y={160} text="SQLite program size" size={30} anchor="start" color="#ffffff" />
            {SIZES.map((b, k) => {
              const w = (b.v / SIZES[0].v) * 340 * u;
              const y = 230 + k * 76;
              return (
                <g key={k}>
                  <Slab cx={BAR_X + w / 2} cy={y} w={Math.max(4, w)} h={40} d={10} id={ID} edge={b.c === C.amber ? C.amber : C.blockEdge} />
                  {b.c === C.amber && lg > 0 && <rect x={BAR_X - 4} y={y - 24} width={w + 8} height={48} rx={8} fill="none" stroke={C.amber} strokeWidth={2.5} opacity={lg} />}
                  <Label x={BAR_X - 18} y={y + 10} text={b.name} size={28} anchor="end" color={b.c === C.amber ? C.amber : '#d5dae2'} />
                </g>
              );
            })}
            <Label x={BAR_X + 340 + 30} y={240} text="largest" size={30} anchor="start" color={C.amber} o={lg} />
          </g>
        );
      })()}

      {/* ===== line 10: a small edit ===== */}
      {(() => {
        const o = g(scene.editLbl);
        if (o <= 0.01) return null;
        const [x, y] = cellScreen(v, EDGE_CELL);
        return (
          <g opacity={o}>
            <line x1={x + 18} y1={y - 10} x2={x + 110} y2={y - 60} stroke="#ffffff" strokeWidth={1.5} />
            <Label x={x + 120} y={y - 58} text="a small edit?" size={32} anchor="start" color="#ffffff" />
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
