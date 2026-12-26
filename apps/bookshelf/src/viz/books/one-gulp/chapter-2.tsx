// One Gulp, chapter 2: the object file opens and holds only source; at link time every envelope pours into one
// amber volume, which splits into function cells that the cores compile one by one into a single executable.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  C,
  CELL_COUNT,
  CELL_N,
  CastDefs,
  Cells,
  Clamp,
  CodeStrip,
  CoreLights,
  CrackedSlab,
  Label,
  OneCell,
  PITCH,
  Sheet,
  VolumeShell,
  VolumeText,
  cellScreen,
  cellXYZ,
  clamp01,
  codeLines,
  lerp,
  proj,
  seg,
  smooth,
  volYaw,
} from './cast';
import type { CellLook, View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-gulp-2';

// --- layout ------------------------------------------------------------------------------------------------------
const SLAB = { x: 630, y: 335, w: 520, h: 270 };
const ENV_K = 0.4;
const ENV = [487, 220, 753, 1020].map((x) => ({ x, y: 250 }));
const VOL = { x: 500, y: 278, s: 118 };
const LIGHTS = { x: 500, y: 498, n: 8, gap: 40 };
const lightX = (i: number) => LIGHTS.x + (i - (LIGHTS.n - 1) / 2) * LIGHTS.gap;
const RIGHT_X = 800;
const KEEP = 3;
const OUT_ORDER = [7, 0, 6, 1, 5, 2, 4];

// tabs that peel off the source text
const TABS = [
  { text: 'path', y: 205 },
  { text: 'options', y: 290 },
  { text: 'source text', y: 375 },
];

// cells with a part to play
const at = (gx: number, gy: number, gz: number) => gx + gy * CELL_N + gz * CELL_N * CELL_N;
const DEMO = at(3, 6, 6);
const TWIN_A = at(1, 3, 6);
const TWIN_B = at(4, 4, 6);
const INL_A = at(0, 2, 6);
const INL_B = at(5, 2, 6);
const NAMED = [
  { i: at(2, 1, 6), name: 'parse_row()' },
  { i: at(5, 3, 6), name: 'hash_key()' },
  { i: at(1, 5, 6), name: 'main()' },
];
const SPECIAL = new Set([DEMO, TWIN_A, TWIN_B]);

// the order the cores take the cells in, and where each sits from the centre (for the split)
const RANK = (() => {
  const r = mulberry32(5);
  const ids = Array.from({ length: CELL_COUNT }, (_, i) => i).filter((i) => !SPECIAL.has(i));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const rank = new Array<number>(CELL_COUNT).fill(0);
  ids.forEach((id, k) => (rank[id] = k / ids.length));
  return rank;
})();
const DIST = Array.from({ length: CELL_COUNT }, (_, i) => {
  const [x, y, z] = cellXYZ(i);
  return Math.sqrt(x * x + y * y + z * z) / 1.3;
});

// the pile of machine-code strips beside the volume
const PILE = { x: 860, bottom: 452, step: 13, max: 15 };
const STRIP_W = (() => {
  const r = mulberry32(8);
  return Array.from({ length: 20 }, () => 170 + r() * 130);
})();
const EXE = { x: 810, y: 392, w: 250, h: 40 };

// flicker that only depends on time
const flick = (i: number, t: number) => {
  const k = Math.floor(t * 7) * 31 + i * 17;
  const r = mulberry32(k)();
  return r;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const go = (c: ChannelRef<number>, at0: number, dur: number, e = ease.enter, to = 1) =>
    tl.tween(c, to, { at: at0, dur, ease: e });
  const back = (c: ChannelRef<number>, at0: number, dur = 0.5) => tl.tween(c, 0, { at: at0, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the cracked slab from chapter 1 opens; only source text inside
  const cmdExt = ch('cmdExt');
  go(cmdExt, voice.on(0, 'dash'), 0.5);
  const open = ch('open');
  go(open, voice.on(0, 'open') - 0.05, 1.0, ease.move);
  const glow = ch('glow');
  go(glow, voice.on(0, 'source text'), 0.7);

  // line 1: path, options, source text; treat it as source
  const tabs = [voice.on(1, 'path'), voice.on(1, 'options'), voice.on(1, 'full source')].map((t0, k) => {
    const c = ch(`tab${k}`);
    go(c, t0, 0.8, ease.move);
    return c;
  });
  const stamp = ch('stamp');
  go(stamp, voice.on(1, 'treat'), 0.5, ease.pop);
  const tabsOut = ch('tabsOut');
  go(tabsOut, voice.end(1) + 0.3, 0.5, ease.move);

  // line 2: no machine code yet; a scan; the text is sealed back into an ordinary-looking slab
  const noMC = ch('noMC');
  go(noMC, voice.on(2, 'machine'), 0.5);
  const scan = ch('scan');
  go(scan, voice.on(2, 'parses'), 1.4, ease.linear);
  const seal = ch('seal');
  go(seal, voice.on(2, 'wraps'), 1.3, ease.move);
  back(open, voice.on(2, 'wraps'), 1.3);
  const objLbl = ch('objLbl');
  go(objLbl, voice.on(2, 'ordinary'), 0.5);

  // line 3: four envelopes open and pour into one volume
  const toEnv = ch('toEnv');
  go(toEnv, voice.at(3) - 0.2, 0.9, ease.move);
  back(noMC, voice.at(3) - 0.3, 0.4);
  back(objLbl, voice.at(3) - 0.3, 0.4);
  const envIn = ch('envIn');
  go(envIn, voice.at(3), 0.9, ease.linear);
  const envOpen = ch('envOpen');
  go(envOpen, voice.on(3, 'opens') - 0.05, 1.1, ease.linear);
  const pour = ch('pour');
  go(pour, voice.on(3, 'pulls'), 1.7, ease.move);
  const volIn = ch('volIn');
  go(volIn, voice.on(3, 'one text') - 0.1, 1.2, ease.move);
  const readPulse = ch('readPulse');
  go(readPulse, voice.on(3, 'reads'), 1.6, ease.linear);
  const oneProg = ch('oneProg');
  go(oneProg, voice.on(3, 'single program'), 0.5);
  back(oneProg, voice.at(4) - 0.1, 0.4);

  // line 4: a shared header read once and reused; a bug, fixed in 0.4.24
  const hdrIn = ch('hdrIn');
  go(hdrIn, voice.on(4, 'several'), 0.6);
  const hdrLbl = ch('hdrLbl');
  go(hdrLbl, voice.on(4, 'shared'), 0.5);
  const hdrOnce = ch('hdrOnce');
  go(hdrOnce, voice.on(4, 'read once'), 0.7, ease.move);
  const fan = ch('fan');
  go(fan, voice.on(4, 'reused'), 0.9, ease.draw);
  const red = ch('red');
  go(red, voice.on(4, 'rejected'), 0.3);
  const ver = ch('ver');
  go(ver, voice.on(4, '0.4.24'), 0.5);
  const fixed = ch('fixed');
  go(fixed, voice.on(4, 'fixed'), 0.5);
  back(red, voice.on(4, 'fixed'), 0.5);
  const hdrOut = ch('hdrOut');
  go(hdrOut, voice.end(4) + 0.4, 0.6, ease.move);

  // line 5: FTLC's own libraries, already cut into pieces, stored inside FTLC
  const libIn = ch('libIn');
  go(libIn, voice.on(5, 'ships'), 0.7);
  const cut = ch('cut');
  go(cut, voice.on(5, 'split'), 1.1, ease.move);
  const builtLbl = ch('builtLbl');
  go(builtLbl, voice.on(5, 'when'), 0.5);
  const frame = ch('frame');
  go(frame, voice.on(5, 'stored'), 0.9, ease.move);
  const libOut = ch('libOut');
  go(libOut, voice.end(5) + 0.3, 0.6, ease.move);

  // line 6: one pile; it splits by function
  const pile = ch('pile');
  go(pile, voice.on(6, 'one big'), 1.2, ease.linear);
  const cellsIn = ch('cellsIn');
  go(cellsIn, voice.on(6, 'splits') - 0.05, 1.2, ease.linear);
  const names = ch('names');
  go(names, voice.on(6, 'splits') + 0.6, 0.5);
  const bigWord = ch('bigWord');
  go(bigWord, voice.on(6, 'function'), 0.4);
  const wordSettle = ch('wordSettle');
  go(wordSettle, voice.on(6, 'not by'), 0.6, ease.move);
  back(names, voice.at(7) + 0.2, 0.5);

  // line 7: each function to a free core; optimized; machine code out
  const lights = ch('lights');
  go(lights, voice.at(7), 0.6);
  back(wordSettle, voice.at(7) + 0.2, 0.01);
  const lblFade = ch('lblFade');
  go(lblFade, voice.at(7) + 0.1, 0.5, ease.move);
  const lift = ch('lift');
  go(lift, voice.on(7, 'whichever'), 1.0, ease.move);
  const demoLit = ch('demoLit');
  go(demoLit, voice.on(7, 'core is') - 0.05, 0.4);
  const opt = ch('opt');
  go(opt, voice.on(7, 'optimizes'), 0.6);
  const strip0 = ch('strip0');
  go(strip0, voice.on(7, 'machine'), 1.0, ease.move);
  const coreLbl = ch('coreLbl');
  go(coreLbl, voice.on(7, 'core is'), 0.5);
  back(coreLbl, voice.end(7) + 0.4, 0.5);

  // line 8: freed; then every core at once; identical twins compiled once
  const free = ch('free');
  go(free, voice.on(8, 'frees'), 0.8, ease.move);
  back(demoLit, voice.on(8, 'frees') + 0.3, 0.4);
  const proc = ch('proc');
  go(proc, voice.on(8, 'memory'), voice.on(9, 'written') - 0.3 - voice.on(8, 'memory'), ease.linear);
  const twin = ch('twin');
  go(twin, voice.on(8, 'identical'), 0.5);
  const merge = ch('merge');
  go(merge, voice.on(8, 'just once'), 0.9, ease.move);
  const twinLbl = ch('twinLbl');
  go(twinLbl, voice.on(8, 'identical'), 0.5);
  back(twinLbl, voice.end(8) + 0.4, 0.5);
  const twinDone = ch('twinDone');
  go(twinDone, voice.end(8) + 0.4, 0.6, ease.move);

  // line 9: the strips fuse into the executable; no linker in between
  const fuse = ch('fuse');
  go(fuse, voice.on(9, 'written'), 1.0, ease.move);
  const exeLbl = ch('exeLbl');
  go(exeLbl, voice.on(9, 'written') + 0.3, 0.5);
  const ghost = ch('ghost');
  go(ghost, voice.on(9, 'linker') - 0.1, 0.6);
  const exeOut = ch('exeOut');
  go(exeOut, voice.end(9) + 0.4, 0.7, ease.move);

  // line 10: all one module again; two cells from different files; one pasted into the other
  const reset = ch('reset');
  go(reset, voice.at(10), 1.2, ease.linear);
  const pair = ch('pair');
  go(pair, voice.on(10, 'one module'), 0.7, ease.move);
  const together = ch('together');
  go(together, voice.on(10, 'inline'), 1.0, ease.move);
  const acrossLbl = ch('acrossLbl');
  go(acrossLbl, voice.on(10, 'across'), 0.5);
  const melt = ch('melt');
  go(melt, voice.on(10, 'pastes'), 1.0, ease.move);
  const pairOut = ch('pairOut');
  go(pairOut, voice.end(10) + 0.4, 0.7, ease.move);

  // line 11: every core for FTLC; then the cores are taken away, one left, the cells queue
  const flicker = ch('flicker');
  go(flicker, voice.at(11), 0.5);
  const allLit = ch('allLit');
  go(allLit, voice.on(11, 'every core'), 0.5);
  const away = ch('away');
  go(away, voice.on(11, 'takes'), 0.9, ease.linear);
  const queue = ch('queue');
  go(queue, voice.on(11, 'takes'), 1.0, ease.move);
  const oneLbl = ch('oneLbl');
  go(oneLbl, voice.on(11, 'takes') + 0.9, 0.4);

  return {
    tl,
    clock,
    cmdExt,
    open,
    glow,
    tabs,
    stamp,
    tabsOut,
    noMC,
    scan,
    seal,
    objLbl,
    toEnv,
    envIn,
    envOpen,
    pour,
    volIn,
    readPulse,
    oneProg,
    hdrIn,
    hdrLbl,
    hdrOnce,
    fan,
    red,
    ver,
    fixed,
    hdrOut,
    libIn,
    cut,
    builtLbl,
    frame,
    libOut,
    pile,
    cellsIn,
    names,
    bigWord,
    wordSettle,
    lights,
    lblFade,
    lift,
    demoLit,
    opt,
    strip0,
    coreLbl,
    free,
    proc,
    twin,
    merge,
    twinLbl,
    twinDone,
    fuse,
    exeLbl,
    ghost,
    exeOut,
    reset,
    pair,
    together,
    acrossLbl,
    melt,
    pairOut,
    flicker,
    allLit,
    away,
    queue,
    oneLbl,
  };
}
const scene = buildScene();

// the library's pre-cut pieces: a dense grid of tiny glowing tokens
const LIB = { x: 1010, y: 300, w: 250, h: 200 };
const TOKENS = (() => {
  const r = mulberry32(23);
  const out: { x: number; y: number; w: number }[] = [];
  for (let row = 0; row < 13; row++) {
    let x = 0;
    while (x < LIB.w - 24) {
      const w = 8 + Math.floor(r() * 4) * 6;
      if (x + w > LIB.w - 24) break;
      out.push({ x, y: row * 13.5, w });
      x += w + 5;
    }
  }
  return out;
})();

function HeaderStamp({ x, y, o, k = 1 }: { x: number; y: number; o: number; k?: number }) {
  if (o <= 0.01) return null;
  const w = 56 * k;
  const h = 40 * k;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} fill="#0d1a22" stroke={C.header} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={x - w / 2 + 8 * k}
          y={y - h / 2 + (9 + i * 10) * k}
          width={(i === 1 ? 24 : 36) * k}
          height={4.5 * k}
          rx={2 * k}
          fill={C.header}
        />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const t = g(scene.clock);

  // ----- the slab (lines 0–2), then it shrinks into the first envelope (line 3) -----
  const toEnv = g(scene.toEnv);
  const open = g(scene.open);
  const seal = g(scene.seal);
  const slabK = lerp(1, ENV_K, toEnv);
  const slabX = lerp(SLAB.x, ENV[0].x, toEnv);
  const slabY = lerp(SLAB.y, ENV[0].y, toEnv);

  // ----- the volume -----
  const volIn = g(scene.volIn);
  const v: View = { cx: VOL.x, cy: VOL.y, s: VOL.s * volIn, yaw: volYaw(t), pitch: PITCH };
  const pulse = g(scene.readPulse);
  const pileP = g(scene.pile);
  const bright = 0.75 + 0.25 * Math.sin(pulse * Math.PI) + 0.15 * Math.sin(pileP * Math.PI);
  const cellsIn = g(scene.cellsIn);

  // ----- cells -----
  const proc = g(scene.proc);
  const reset = g(scene.reset);
  const free = g(scene.free);
  const lift = g(scene.lift);
  const twin = g(scene.twin);
  const merge = g(scene.merge);
  const twinDone = g(scene.twinDone);
  const pair = g(scene.pair);
  const pairOut = g(scene.pairOut);
  const queue = g(scene.queue);

  const look = (i: number): CellLook | null => {
    const k = smooth(seg(cellsIn * 1.35 - DIST[i], 0, 0.35));
    if (k <= 0) return null;
    // cells drawn on their own elsewhere
    if (i === DEMO && lift > 0 && free < 1) return null;
    if ((i === TWIN_A || i === TWIN_B) && twin > 0 && twinDone < 1) return null;
    if ((i === INL_A || i === INL_B) && pair > 0 && pairOut < 1) return null;
    let done = false;
    let working = false;
    if (i === DEMO) done = free >= 1;
    else if (i === TWIN_A || i === TWIN_B) done = twinDone >= 1;
    else if (proc > 0) {
      const a = RANK[i] * 0.9;
      working = proc >= a && proc < a + 0.1;
      done = proc >= a + 0.1;
    }
    // line 10: the module is whole again
    if (done && reset > 0 && reset >= RANK[i] * 0.8 + 0.1) done = false;
    if (i === DEMO && reset > 0.2) done = false;
    // line 11: some cells queue for the one core
    if (queue > 0 && RANK[i] < 0.03) return { c: C.cell, o: 1 - queue, k };
    if (working) return { c: '#ffffff', o: 1, k: k * 1.15 };
    if (done) return { c: C.amber, o: 0.75, hollow: true, k };
    return { c: C.cell, o: 0.85, k };
  };

  // ----- core lights -----
  const lightsO = g(scene.lights);
  const demoLit = g(scene.demoLit);
  const flicker = g(scene.flicker);
  const allLit = g(scene.allLit);
  const away = g(scene.away);
  const busyAll = proc > 0 && proc < 1 ? 1 : 0;
  const lit = (i: number) => {
    if (away > 0) {
      const k = OUT_ORDER.indexOf(i);
      return k < 0 ? 1 : away < (k + 1) / (OUT_ORDER.length + 1) ? 1 : 0;
    }
    if (allLit > 0) return Math.max(allLit, flicker * (flick(i, t) > 0.4 ? 1 : 0.2));
    if (flicker > 0) return flicker * (flick(i, t) > 0.45 ? 1 : 0.15);
    if (busyAll) return flick(i, t) > 0.12 ? 1 : 0.35;
    if (i === 2) return demoLit;
    return 0;
  };

  // ----- strips -----
  const fuse = g(scene.fuse);
  const exeOut = g(scene.exeOut);
  const strip0 = g(scene.strip0);
  const pileCount = (strip0 >= 1 ? 1 : 0) + proc * (PILE.max - 1);
  const nFull = Math.floor(pileCount);
  const frac = pileCount - nFull;

  const demoPos = cellScreen(v, DEMO);
  const liftTo: [number, number] = [lightX(2), LIGHTS.y - 46];
  const opt = g(scene.opt);
  const demoX = lerp(demoPos[0], liftTo[0], smooth(lift) * (1 - smooth(free)));
  const demoY = lerp(demoPos[1], liftTo[1], smooth(lift) * (1 - smooth(free)));

  const labelsO = 1 - g(scene.lblFade);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ===== line 0–2: the slab and its source ===== */}
      {toEnv < 1 && (
        <g
          transform={`translate(${slabX},${slabY}) scale(${slabK}) translate(${-SLAB.x},${-SLAB.y})`}
          opacity={1 - seg(toEnv, 0.85, 1)}
        >
          <CrackedSlab
            cx={SLAB.x}
            cy={SLAB.y}
            w={SLAB.w}
            h={SLAB.h}
            d={30}
            crack={1 - seal}
            gap={92 * (1 - seal)}
            inner={(1 - seal) * (0.8 + 0.2 * g(scene.glow)) + open * seal}
            open={open}
            id={ID}
          />
          {/* the scan that parses the text */}
          {g(scene.scan) > 0 && g(scene.scan) < 1 && (
            <rect
              x={SLAB.x - SLAB.w / 2 + 6}
              y={SLAB.y - SLAB.h / 2 + 8 + g(scene.scan) * (SLAB.h - 20)}
              width={SLAB.w - 12}
              height={5}
              rx={2.5}
              fill="#ffffff"
              opacity={0.85 * Math.sin(g(scene.scan) * Math.PI)}
            />
          )}
        </g>
      )}
      <Label x={640} y={150} text="ftlc -c" size={40} mono color={C.amber} o={(1 - g(scene.cmdExt)) * (1 - toEnv)} />
      <Label x={640} y={150} text="ftlc -c util.c" size={40} mono color={C.amber} o={g(scene.cmdExt) * (1 - toEnv)} />
      <Label x={948} y={330} text="no machine code yet" size={28} anchor="start" color={C.muted} o={g(scene.noMC)} />
      <Label x={948} y={380} text="an ordinary object file" size={26} anchor="start" color="#c5cbd6" o={g(scene.objLbl)} />

      {/* tabs peeling off the text */}
      {TABS.map((tab, k) => {
        const u = g(scene.tabs[k]);
        const o = clamp01(u * 3) * (1 - g(scene.tabsOut));
        if (o <= 0.01) return null;
        const p = smooth(u);
        const x = lerp(SLAB.x - 120, 948, p);
        const y = lerp(SLAB.y - 90 + k * 60, tab.y, p);
        const w = tab.text.length * 15 + 36;
        return (
          <g key={k} opacity={o}>
            <rect x={x - 14} y={y - 30} width={w} height={44} rx={10} fill="#0e2230" stroke={C.sheet} strokeWidth={2} />
            <Label x={x + 4} y={y + 2} text={tab.text} size={28} anchor="start" color={C.sheet} />
          </g>
        );
      })}
      {(() => {
        const st = g(scene.stamp);
        const o = clamp01(st * 2) * (1 - g(scene.tabsOut));
        if (o <= 0.01) return null;
        const k = lerp(1.5, 1, clamp01(st));
        return (
          <g opacity={o} transform={`translate(${SLAB.x},${SLAB.y}) rotate(-8) scale(${k})`}>
            <rect x={-170} y={-36} width={340} height={64} rx={8} fill="#08131b" fillOpacity={0.75} stroke="#ffffff" strokeWidth={3} />
            <Label x={0} y={9} text="treat as source" size={36} weight={800} color="#ffffff" />
          </g>
        );
      })()}

      {/* ===== line 3: four envelopes ===== */}
      {(() => {
        const pour = g(scene.pour);
        if (toEnv <= 0 || pour >= 1) return null;
        const envOpen = g(scene.envOpen);
        return ENV.map((p, k) => {
          const inU = k === 0 ? 1 : smooth(seg(g(scene.envIn), (k - 1) * 0.25, (k - 1) * 0.25 + 0.5));
          if (inU <= 0) return null;
          const op = smooth(seg(envOpen, k * 0.15, k * 0.15 + 0.6));
          const x = p.x;
          const yy = p.y + 120 * (1 - inU);
          const pu = smooth(seg(pour, k * 0.06, 0.7 + k * 0.06));
          const showSlab = k > 0 || toEnv >= 1;
          return (
            <g key={k}>
              {showSlab && (
                <g transform={`translate(${x},${yy}) scale(${ENV_K}) translate(${-SLAB.x},${-SLAB.y})`} opacity={inU * (1 - pu)}>
                  <CrackedSlab cx={SLAB.x} cy={SLAB.y} w={SLAB.w} h={SLAB.h} d={30} crack={0} gap={0} inner={op} open={op} id={ID} />
                </g>
              )}
              {op > 0.3 && (
                <Sheet
                  cx={lerp(x, VOL.x, pu)}
                  cy={lerp(yy, VOL.y, pu)}
                  w={lerp(130, 40, pu)}
                  h={lerp(66, 30, pu)}
                  lines={4}
                  seed={60 + k}
                  o={clamp01((op - 0.3) * 3) * (1 - seg(pu, 0.75, 1))}
                  glow={0.6}
                  id={ID}
                />
              )}
            </g>
          );
        });
      })()}

      {/* ===== the volume ===== */}
      {volIn > 0.01 && (
        <g>
          <VolumeShell v={v} id={ID} layer="back" bright={bright} />
          <VolumeText v={v} o={(0.55 + 0.45 * Math.sin(pulse * Math.PI)) * (1 - cellsIn)} />
          <Cells v={v} look={look} />
          <VolumeShell v={v} id={ID} layer="front" bright={bright * (1 - 0.35 * cellsIn)} />
        </g>
      )}
      <Label x={720} y={300} text="one program" size={34} anchor="start" color={C.amber} o={g(scene.oneProg)} />

      {/* ===== line 4: the shared header ===== */}
      {(() => {
        const inO = g(scene.hdrIn) * (1 - g(scene.hdrOut));
        if (inO <= 0.01 || volIn < 0.5) return null;
        const once = g(scene.hdrOnce);
        const fan = g(scene.fan);
        const red = g(scene.red);
        const top = proj(v, 0, 1, 0);
        const spots: [number, number, number][] = [
          [-0.5, 0.1, 0.6],
          [0.5, -0.3, 0.6],
          [0.0, 0.5, -0.4],
        ];
        const targets: [number, number, number][] = [
          [-0.6, 0.3, 0.7],
          [0.6, 0.2, 0.6],
          [-0.2, -0.5, 0.7],
          [0.5, -0.6, 0.2],
          [-0.6, -0.2, -0.4],
        ];
        const flickRed = red > 0 ? (Math.floor(t * 9) % 2 ? 1 : 0.55) * red : 0;
        const lineColor = flickRed > 0.05 ? C.trouble : C.header;
        return (
          <g opacity={inO}>
            {spots.map((sp, k) => {
              const [x, y] = proj(v, sp[0], sp[1], sp[2]);
              const m = smooth(once);
              const keep = k === 0;
              return (
                <HeaderStamp
                  key={k}
                  x={lerp(x, top[0], keep ? m : m)}
                  y={lerp(y, top[1] - 10, m)}
                  o={keep ? 1 : 1 - seg(once, 0.6, 1)}
                  k={keep ? lerp(1, 1.25, m) : 1}
                />
              );
            })}
            {fan > 0 &&
              targets.map((tg, k) => {
                const [x, y] = proj(v, tg[0], tg[1], tg[2]);
                const u = clamp01(fan * 1.4 - k * 0.1);
                return (
                  <line
                    key={k}
                    x1={top[0]}
                    y1={top[1] + 12}
                    x2={lerp(top[0], x, u)}
                    y2={lerp(top[1] + 12, y, u)}
                    stroke={lineColor}
                    strokeWidth={2.5}
                    strokeOpacity={flickRed > 0.05 ? flickRed : 0.75}
                    strokeLinecap="round"
                  />
                );
              })}
            <Label x={RIGHT_X} y={190} text="shared header" size={30} anchor="start" color={C.header} o={g(scene.hdrLbl)} />
            <Label x={RIGHT_X} y={232} text="read once, reused" size={28} anchor="start" color={C.muted} o={g(scene.fan)} />
            <Label x={RIGHT_X} y={300} text="rejected valid code" size={28} anchor="start" color={C.trouble} o={red} />
            <Label x={RIGHT_X} y={372} text="0.4.24" size={56} anchor="start" weight={700} o={g(scene.ver)} />
            <Label x={RIGHT_X + 190} y={370} text="fixed" size={34} anchor="start" color={C.core} o={g(scene.fixed)} />
          </g>
        );
      })()}

      {/* ===== line 5: FTLC's own libraries, pre-cut ===== */}
      {(() => {
        const o = g(scene.libIn) * (1 - g(scene.libOut));
        if (o <= 0.01) return null;
        const cut = g(scene.cut);
        const fr = g(scene.frame);
        const x0 = LIB.x - LIB.w / 2;
        const y0 = LIB.y - LIB.h / 2;
        const lines = codeLines(77, 9);
        // before the cut: three stacked header sheets; after: the same marks as separate tokens
        const sheetsO = 1 - smooth(cut);
        let tokens = '';
        const shown = Math.floor(TOKENS.length * smooth(cut));
        for (let i = 0; i < shown; i++) {
          const tk = TOKENS[i];
          tokens += `M${(x0 + 12 + tk.x).toFixed(1)},${(y0 + 16 + tk.y).toFixed(1)}h${tk.w}v6h${-tk.w}Z`;
        }
        return (
          <g opacity={o}>
            {sheetsO > 0.01 &&
              [2, 1, 0].map((k) => (
                <Sheet
                  key={k}
                  cx={LIB.x + k * 14}
                  cy={LIB.y - k * 14}
                  w={LIB.w - 30}
                  h={LIB.h - 30}
                  lines={lines.length}
                  seed={80 + k}
                  o={sheetsO}
                  glow={k === 0 ? 0.6 : 0}
                  id={ID}
                />
              ))}
            {shown > 0 && <path d={tokens} fill={C.sheet} opacity={0.85} />}
            {fr > 0.01 && (
              <g opacity={fr}>
                <rect
                  x={x0 - 22 + (1 - fr) * -30}
                  y={y0 - 22 + (1 - fr) * -30}
                  width={LIB.w + 44 + (1 - fr) * 60}
                  height={LIB.h + 44 + (1 - fr) * 60}
                  rx={18}
                  fill="none"
                  stroke={C.amber}
                  strokeWidth={3}
                />
                <Label x={LIB.x} y={y0 - 38} text="inside FTLC itself" size={30} color={C.amber} />
              </g>
            )}
            <Label x={LIB.x} y={y0 - 38} text="FTLC's own libraries" size={30} color={C.sheet} o={1 - fr} />
            <Label x={LIB.x} y={LIB.y + LIB.h / 2 + 64} text="cut when FTLC was built" size={26} color={C.muted} o={g(scene.builtLbl)} />
          </g>
        );
      })()}

      {/* ===== line 6: made-up names and the word function ===== */}
      {(() => {
        const o = g(scene.names);
        if (o <= 0.01) return null;
        return (
          <g opacity={o}>
            {NAMED.map((n, k) => {
              const [x, y] = cellScreen(v, n.i);
              const ly = 384 + k * 40;
              return (
                <g key={k}>
                  <line x1={x} y1={y} x2={RIGHT_X - 10} y2={ly - 8} stroke={C.cell} strokeOpacity={0.45} strokeWidth={1.2} />
                  <circle cx={x} cy={y} r={5} fill="none" stroke="#ffffff" strokeWidth={1.5} />
                  <Label x={RIGHT_X} y={ly} text={n.name} size={26} anchor="start" mono color={C.cell} weight={500} />
                </g>
              );
            })}
            <Label x={RIGHT_X} y={ly0(3)} text="made-up names" size={22} anchor="start" color={C.muted} weight={500} />
          </g>
        );
      })()}
      {(() => {
        const b = g(scene.bigWord);
        const settle = g(scene.wordSettle);
        return (
          <g>
            <Label x={RIGHT_X} y={300} text="function" size={lerp(72, 40, settle)} anchor="start" color="#ffffff" weight={800} o={b * (1 - settle) * labelsO} />
            <Label x={RIGHT_X} y={300} text="one cell = one function" size={30} anchor="start" color={C.cell} o={settle * labelsO} />
          </g>
        );
      })()}

      {/* ===== line 7–9: cores, strips, the executable ===== */}
      <CoreLights
        x={LIGHTS.x}
        y={LIGHTS.y}
        n={LIGHTS.n}
        gap={LIGHTS.gap}
        r={11}
        lit={lit}
        show={(i) => (away > 0 && i !== KEEP ? Math.max(lit(i), 0) : 1)}
        o={lightsO * (1 - seg(away, 0.88, 1))}
        id={ID}
      />
      <CoreLights x={lightX(KEEP)} y={LIGHTS.y} n={1} r={11} lit={() => 1} o={seg(away, 0.88, 1)} id={ID} />
      <Label x={LIGHTS.x + 190} y={LIGHTS.y + 9} text="one core, one function" size={26} anchor="start" color={C.core} o={g(scene.coreLbl)} />
      <Label x={lightX(KEEP) + 30} y={LIGHTS.y + 10} text="one core" size={30} anchor="start" color={C.core} o={g(scene.oneLbl)} />

      {/* the demo cell: lifted to a free core, optimized white, freed */}
      {lift > 0 && free < 1 && (
        <OneCell
          v={v}
          x={demoX}
          y={demoY}
          k={lerp(1, 2.2, smooth(lift) * (1 - free))}
          c={opt > 0.5 ? '#ffffff' : C.cell}
          halo={opt * (1 - free)}
          hollow={free > 0.5}
          id={ID}
        />
      )}

      {/* the twins: identical, compiled once */}
      {twin > 0 && twinDone < 1 && (
        <g opacity={1 - twinDone}>
          {[TWIN_A, TWIN_B].map((ci, k) => {
            const [x, y] = cellScreen(v, ci);
            const [ax, ay] = cellScreen(v, TWIN_A);
            const m = smooth(merge);
            const px = k === 1 ? lerp(x, ax, m) : x;
            const py = k === 1 ? lerp(y, ay, m) : y;
            return (
              <g key={k}>
                <OneCell v={v} x={px} y={py} k={1.7} c={merge >= 1 ? '#ffffff' : C.cell} o={k === 1 ? 1 - seg(merge, 0.7, 1) : 1} id={ID} />
                <circle cx={px} cy={py} r={18} fill="none" stroke="#ffffff" strokeWidth={2} strokeDasharray="4 3" opacity={twin * (k === 1 ? 1 - seg(merge, 0.6, 1) : 1)} />
              </g>
            );
          })}
        </g>
      )}
      <Label x={RIGHT_X} y={190} text="identical:" size={30} anchor="start" color="#ffffff" o={g(scene.twinLbl)} />
      <Label x={RIGHT_X} y={228} text="compiled once" size={30} anchor="start" color="#ffffff" o={g(scene.twinLbl) * clamp01(merge * 3)} />

      {/* strips of machine code piling beside the volume */}
      {(() => {
        if (strip0 <= 0 || exeOut >= 1) return null;
        const items = [];
        const fz = smooth(fuse);
        const count = Math.min(PILE.max, nFull + (frac > 0 ? 1 : 0));
        for (let i = 0; i < count; i++) {
          let x = PILE.x;
          let y = PILE.bottom - i * PILE.step;
          let o = 1;
          if (i === 0 && strip0 < 1) {
            const u = smooth(strip0);
            x = lerp(demoX, PILE.x, u);
            y = lerp(demoY, PILE.bottom, u);
            o = clamp01(strip0 * 4);
          } else if (i === nFull && frac > 0) {
            x = lerp(VOL.x + 120, PILE.x, frac);
            o = frac;
          }
          y = lerp(y, EXE.y + EXE.h / 2 - 5, fz);
          items.push(<CodeStrip key={i} x={x} y={y} w={lerp(STRIP_W[i], EXE.w, fz)} h={10} o={o * (1 - fz)} seed={i + 3} color="#fff1d0" />);
        }
        return <g opacity={1 - exeOut}>{items}</g>;
      })()}
      {fuse > 0 && exeOut < 1 && (
        <g opacity={smooth(fuse) * (1 - exeOut)}>
          <rect x={EXE.x - 10} y={EXE.y - 10} width={EXE.w + 20} height={EXE.h + 20} rx={16} fill={C.amber} opacity={0.12} />
          <rect x={EXE.x} y={EXE.y} width={EXE.w} height={EXE.h} rx={10} fill={`url(#${ID}-bar)`} />
          <CodeStrip x={EXE.x + 14} y={EXE.y + 15} w={EXE.w - 28} h={10} seed={99} color="#fff8e6" />
          <Label x={EXE.x + EXE.w / 2} y={EXE.y - 26} text="executable" size={34} color="#ffffff" o={g(scene.exeLbl)} />
        </g>
      )}
      {g(scene.ghost) > 0.01 && exeOut < 1 && (
        <g opacity={g(scene.ghost) * (1 - exeOut)}>
          <Clamp x0={1104} x1={1134} yTop={EXE.y - 30} yBot={EXE.y + EXE.h + 30} ghost={1} id={ID} />
          <Label x={1150} y={EXE.y - 112} text="no linker" size={26} color={C.ghost} weight={600} />
        </g>
      )}

      {/* ===== line 10: inlining across files ===== */}
      {pair > 0 && pairOut < 1 && (
        <g opacity={1 - pairOut}>
          {(() => {
            const [ax, ay] = cellScreen(v, INL_A);
            const [bx, by] = cellScreen(v, INL_B);
            const p = smooth(pair);
            const tg = smooth(g(scene.together));
            const m = smooth(g(scene.melt));
            // lifted out beside the volume
            const A = { x: lerp(ax, 800, p), y: lerp(ay, 300, p) };
            const B = { x: lerp(bx, 1020, p), y: lerp(by, 300, p) };
            const meet = { x: 910, y: 300 };
            const Ax = lerp(A.x, meet.x - 40, tg);
            const Bx = lerp(B.x, meet.x + 30, tg);
            const Ay = lerp(A.y, meet.y, tg);
            const By = lerp(B.y, meet.y, tg);
            return (
              <g>
                <OneCell v={v} x={lerp(Ax, Bx, m)} y={lerp(Ay, By, m)} k={lerp(2.2, 0.8, m)} stroke="#bfeeff" o={1 - seg(m, 0.75, 1)} id={ID} />
                <OneCell v={v} x={Bx} y={By} k={lerp(3, 3.4, m)} stroke="#2f9fe0" c={m > 0.7 ? '#fff4dc' : C.cell} halo={m * 0.6} id={ID} />
                <Label x={Ax - 16} y={Ay + 64} text="file 1" size={24} color="#bfeeff" o={p * (1 - m)} />
                <Label x={Bx} y={By + 78} text="file 2" size={24} color={C.sheet} o={p} />
              </g>
            );
          })()}
        </g>
      )}
      <Label x={910} y={176} text="inlined across files" size={32} anchor="middle" color="#ffffff" o={g(scene.acrossLbl) * (1 - pairOut)} />
      <Label x={910} y={210} text="at -O2 and up" size={24} anchor="middle" color={C.muted} o={g(scene.acrossLbl) * (1 - pairOut)} />

      {/* ===== line 11: one core left; the cells queue ===== */}
      {queue > 0 &&
        Array.from({ length: 9 }, (_, k) => {
          const x = lerp(VOL.x - 20 - k * 12, lightX(KEEP) - 44 - k * 34, smooth(queue));
          const y = lerp(VOL.y + 60, LIGHTS.y, smooth(queue));
          return <OneCell key={k} v={v} x={x} y={y} k={1.5} o={clamp01(queue * 3)} id={ID} />;
        })}
    </g>
  );
}

function ly0(k: number): number {
  return 384 + k * 40;
}

export const vizScene = () => scene;
