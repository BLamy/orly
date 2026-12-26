// Linux in a Tab, chapter 3: a running machine laid flat into one tagged ribbon, locked to its build, stored, and woken anywhere.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BOOT_PROFILE,
  COLS,
  CastDefs,
  Cross,
  DIM,
  Drum,
  Glow,
  HOT,
  HOT_LIT,
  INK,
  Label,
  LockIcon,
  Node,
  PEER,
  SOFT,
  StageLight,
  TAB,
  TAB_LIT,
  TROUBLE,
  TabFrame,
  Tag,
  Tick,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  prog,
  rgba,
  smooth,
  vis,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'wasm-vm-internals-3';

// ---------------------------------------------------------------------------- the machine and its ribbon
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const BOARD: Box = { x: 240, y: 140, w: 800, h: 300 };
const MEM_SRC: Box = { x: 450, y: 165, w: 410, h: 250 };
const CPU_SRC: Box = { x: 270, y: 165, w: 150, h: 250 };
const CHIPS: Box[] = [0, 1, 2, 3, 4].map((k) => ({ x: 892, y: 168 + k * 50, w: 118, h: 36 }));

const SECTIONS = [
  { word: 'processor', tag: 'CPU', w: 1.2, src: CPU_SRC },
  { word: 'memory', tag: 'RAM', w: 5, src: MEM_SRC },
  { word: 'interrupts', tag: 'PLIC', w: 1.3, src: CHIPS[0] },
  { word: 'serial', tag: 'UART', w: 1, src: CHIPS[1] },
  { word: 'devices', tag: 'VIRTIO', w: 1.8, src: { x: 892, y: 268, w: 118, h: 86 } },
  { word: 'clocks', tag: 'RTC', w: 1.2, src: CHIPS[4] },
];
const SAID = ['processor', 'memory,', 'interrupt', 'serial', 'virtual', 'clocks'];
const W_SUM = SECTIONS.reduce((a, s) => a + s.w, 0);
/** section boxes for a ribbon placed at (x, y) with width w (header excluded) and height h */
function ribbonBoxes(x: number, y: number, w: number, h: number): Box[] {
  const gap = Math.max(2, w * 0.006);
  let cx = x;
  return SECTIONS.map((s) => {
    const bw = (w - gap * (SECTIONS.length - 1)) * (s.w / W_SUM);
    const b = { x: cx, y: y - h / 2, w: bw, h };
    cx += bw + gap;
    return b;
  });
}
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// 128 MB of RAM is mostly zero: the non-zero islands (an illustration of where they sit).
const ISLANDS = [
  { a: 0.02, b: 0.09 },
  { a: 0.14, b: 0.19 },
  { a: 0.31, b: 0.36 },
  { a: 0.53, b: 0.57 },
  { a: 0.74, b: 0.82 },
  { a: 0.93, b: 0.97 },
];
const ZEROS = (() => {
  const z: { a: number; b: number }[] = [];
  let at = 0;
  for (const i of ISLANDS) {
    z.push({ a: at, b: i.a });
    at = i.b;
  }
  z.push({ a: at, b: 1 });
  return z;
})();
const MEM_X = 140;
const MEM_W = 1000;
const TOKEN_W = 30;
/** where each island and zero run sits once folded (fold = 1) */
const FOLDED = (() => {
  const total = ISLANDS.reduce((a, i) => a + (i.b - i.a) * MEM_W, 0) + ZEROS.length * TOKEN_W;
  let x = 640 - total / 2;
  const isl: { x: number; w: number }[] = [];
  const zer: { x: number; w: number }[] = [];
  ZEROS.forEach((z, k) => {
    zer.push({ x, w: TOKEN_W });
    x += TOKEN_W;
    const i = ISLANDS[k];
    if (i) {
      isl.push({ x, w: (i.b - i.a) * MEM_W });
      x += (i.b - i.a) * MEM_W;
    }
  });
  return { isl, zer, total };
})();

// Sizes to scale: the shipped snapshot is 11,530,215 bytes, the RAM it came from 128 MiB.
const SNAP_BYTES = 11_530_215;
const RAM_BYTES = 128 * 1024 * 1024;
const SNAP_W = (SNAP_BYTES / RAM_BYTES) * MEM_W; // ≈ 86
const PIECES = Math.ceil(SNAP_BYTES / (1024 * 1024)); // 11
const LAST_PIECE = SNAP_BYTES - (PIECES - 1) * 1024 * 1024; // 1,044,455

const LOCK_Y = [190, 262, 334];
const LOCK_X = 196;
const LOCK_TEXT = ['which build wrote it', 'which kernel and disk', 'which generation of writes'];
const RIB4 = { x: 300, y: 450, w: 640, h: 52 }; // the ribbon while it is checked

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the machine
  const board = vis(tl, 'board', 0.05, undefined, 0.7);
  const pc = vis(tl, 'pc', voice.on(0, 'program counter'), undefined, 0.5);
  const regs = prog(tl, 'regs', voice.on(0, 'thirty-two'), 0.8, ease.linear);
  const mem = vis(tl, 'mem', voice.on(0, 'guest memory'), undefined, 0.6);
  const dev = vis(tl, 'dev', voice.on(0, 'devices'), undefined, 0.5);

  // 1 — laid end to end
  const flat = SECTIONS.map((_, k) => prog(tl, `flat${k}`, voice.on(1, SAID[k]) - 0.1, 0.9, ease.move));
  const boardOff = prog(tl, 'boardOff', voice.on(1, 'processor'), voice.on(1, 'clocks') - voice.on(1, 'processor') + 0.8, ease.linear);
  const header = vis(tl, 'header', voice.on(1, 'laid'), undefined, 0.5);
  const container = vis(tl, 'container', voice.on(1, 'one container'), voice.at(2) + 0.3, 0.5, 0.5);
  const words = vis(tl, 'words', voice.on(1, 'processor'), voice.at(2) + 0.1, 0.4, 0.5);

  // 2 — memory: mostly zero
  const memZoom = prog(tl, 'memZoom', voice.at(2), 1.3, ease.move);
  const zeros = prog(tl, 'zeros', voice.on(2, 'most'), 1.0, ease.enter);
  const memL = vis(tl, 'memL', voice.on(2, 'hundred'), voice.at(3) + 0.8, 0.5, 0.5);
  const fold = prog(tl, 'fold', voice.on(2, 'runs'), 2.0, ease.move);
  const scan = prog(tl, 'scan', voice.on(2, 'Writing'), voice.on(2, 'runs') - voice.on(2, 'Writing') - 0.1, ease.linear);
  const lenL = vis(tl, 'lenL', voice.on(2, 'length'), voice.at(3) + 0.3, 0.4, 0.5);

  // 3 — 11.5 MB
  const scale = prog(tl, 'scale', voice.on(3, 'result') - 0.2, 1.4, ease.move);
  const snapL = vis(tl, 'snapL', voice.on(3, 'eleven'), voice.at(4) + 0.6, 0.5, 0.5);
  const photos = vis(tl, 'photos', voice.on(3, 'smaller'), voice.at(4) - 0.1, 0.5, 0.5);
  const thought = vis(tl, 'thought', voice.on(3, 'operating system'), voice.at(4) - 0.1, 0.5, 0.5);

  // 4 — three bindings
  const toCheck = prog(tl, 'toCheck', voice.at(4) + 0.2, 1.2, ease.move);
  const locks = vis(tl, 'locks', voice.on(4, 'header'), voice.at(6) - 0.2, 0.5, 0.5);
  const lk = [voice.on(4, 'emulator'), voice.on(4, 'kernel'), voice.on(4, 'generation')].map((at, k) => prog(tl, `lk${k}`, at - 0.15, 0.5, ease.enter));

  // 5 — one disagrees: refused; the danger is silence
  const restorer = vis(tl, 'restorer', voice.at(5), voice.on(5, 'stale') - 0.2, 0.5, 0.5);
  const cmp = prog(tl, 'cmp', voice.on(5, 'any one'), 0.9, ease.linear);
  const refused = prog(tl, 'refused', voice.on(5, 'refused'), 0.6, ease.enter);
  const bootBar = prog(tl, 'bootBar', voice.on(5, 'boots'), 2.2, ease.linear);
  const stale = vis(tl, 'stale', voice.on(5, 'stale'), voice.at(6) - 0.1, 0.5, 0.5);
  const slide = prog(tl, 'slide', voice.on(5, 'restored'), 1.0, ease.move);
  const crack = prog(tl, 'crack', voice.on(5, 'silently'), 0.8, ease.draw);
  const silent = prog(tl, 'silent', voice.on(5, 'silent'), 0.6, ease.draw);

  // 6 — a megabyte at a time
  const toStore = prog(tl, 'toStore', voice.at(6), 1.1, ease.move);
  const storeOff = prog(tl, 'storeOff', voice.at(7) - 0.2, 0.6, ease.move);
  const store = vis(tl, 'store', voice.at(6) + 0.3, voice.at(7) - 0.1, 0.6, 0.5);
  const ghost = vis(tl, 'ghost', voice.on(6, 'never'), voice.on(6, 'blob'), 0.5, 0.5);
  const ghostX = prog(tl, 'ghostX', voice.on(6, 'second'), 0.5, ease.enter);
  const cut = prog(tl, 'cut', voice.on(6, 'streamed') - 0.3, 0.6, ease.enter);
  const feed = prog(tl, 'feed', voice.on(6, 'streamed'), voice.after(6, 'time') - voice.on(6, 'streamed') + 0.3, ease.linear);
  const piecesL = vis(tl, 'piecesL', voice.on(6, 'megabyte'), voice.at(7) - 0.1, 0.5, 0.5);
  const back = prog(tl, 'back', voice.on(6, 'missing') - 0.4, 1.0, ease.move);
  const caught = prog(tl, 'caught', voice.on(6, 'detected'), 0.5, ease.enter);

  // 7 — three questions
  const qs = [voice.on(7, 'Do you'), voice.on(7, 'is the one'), voice.on(7, 'boot Linux')].map((at, k) => prog(tl, `q${k}`, at - 0.1, 0.6, ease.enter));
  const ask = vis(tl, 'ask', voice.on(7, 'every page'), voice.on(8, 'Executing') - 0.45, 0.5, 0.4);
  const no1 = prog(tl, 'no1', voice.on(7, 'No'), 0.5, ease.enter);
  const no2 = prog(tl, 'no2', voice.on(7, 'No#2'), 0.5, ease.enter);

  // 8 — 40 s against 1 s, one scale, real time
  const race = vis(tl, 'race', voice.on(8, 'Executing') - 0.05, voice.end(8) + 0.4, 0.5, 0.5);
  const bootT = tl.channel('bootT', 0);
  tl.tween(bootT, 40, { at: voice.on(8, 'Executing'), dur: 4.0, ease: ease.linear }); // 10× faster than life
  const restT = tl.channel('restT', 0);
  tl.tween(restT, 1, { at: voice.on(8, 'Restoring'), dur: 0.1, ease: ease.linear }); // the same 10×
  const fortyL = vis(tl, 'fortyL', voice.on(8, 'forty'), voice.end(8) + 0.4, 0.4, 0.5);
  const oneL = vis(tl, 'oneL', voice.on(8, 'about#2'), voice.end(8) + 0.4, 0.4, 0.5);

  // 9 — clock and randomness read live
  const live = vis(tl, 'live', voice.on(9, 'Not everything'), voice.at(10) - 0.1, 0.6, 0.5);
  const bar9 = vis(tl, 'bar9', voice.on(9, 'Wall-clock') - 0.1, voice.at(10) - 0.1, 0.5, 0.5);
  const browserL = vis(tl, 'browserL', voice.on(9, 'browser') - 0.1, voice.at(10) - 0.1, 0.4, 0.5);
  const tapClock = prog(tl, 'tapClock', voice.on(9, 'Wall-clock'), 0.8, ease.draw);
  const tapRand = prog(tl, 'tapRand', voice.on(9, 'randomness'), 0.8, ease.draw);
  const hour = vis(tl, 'hour', voice.on(9, 'hour'), voice.at(10) - 0.1, 0.5, 0.5);
  const knows = prog(tl, 'knows', voice.on(9, 'knows'), 0.8, ease.move);

  // 10 — anywhere with a matching build
  const file = vis(tl, 'file', voice.on(10, 'Today'), voice.at(11) - 0.1, 0.5, 0.5);
  const selfC = vis(tl, 'selfC', voice.at(10), voice.on(10, 'Today') - 0.5, 0.6, 0.45);
  const selfLock = prog(tl, 'selfLock', voice.on(10, 'identity-checked'), 0.6, ease.enter);
  const toDrum = prog(tl, 'toDrum', voice.on(10, 'object storage') - 0.3, 1.0, ease.move);
  const fresh = vis(tl, 'fresh', voice.on(10, 'a tab'), voice.at(11) - 0.1, 0.5, 0.5);
  const binds = prog(tl, 'binds', voice.on(10, 'matching'), voice.after(10, 'overlay') - voice.on(10, 'matching'), ease.linear);
  const pullIn = prog(tl, 'pullIn', voice.on(10, 'base') + 0.2, 1.0, ease.move);
  const wake = prog(tl, 'wake', voice.on(10, 'restores'), 0.6, ease.enter);

  // 11 — the three results
  const r1 = vis(tl, 'r1', voice.on(11, 'disk'), undefined, 0.6);
  const r2 = vis(tl, 'r2', voice.on(11, 'network'), undefined, 0.6);
  const r3 = vis(tl, 'r3', voice.on(11, 'machine'), undefined, 0.6);
  const r4 = vis(tl, 'r4', voice.on(11, 'Linux'), undefined, 0.6);

  return {
    tl, clock, storeOff, scan, binds, browserL, board, pc, regs, mem, dev, flat, boardOff, header, container, words, memZoom, zeros, memL, fold, lenL, scale,
    snapL, photos, thought, toCheck, locks, lk, restorer, cmp, refused, bootBar, stale, slide, crack, silent, toStore, store,
    ghost, ghostX, cut, feed, piecesL, back, caught, qs, ask, no1, no2, race, bootT, restT, fortyL, oneL, live, selfC, selfLock, tapClock,
    tapRand, bar9, hour, knows, file, toDrum, fresh, pullIn, wake, r1, r2, r3, r4,
  };
}
const scene = buildScene();
type Ch = Parameters<SceneState['get']>[0];

// ---------------------------------------------------------------------------- pieces
const SEC_COLOR = ['#3fb8cc', '#5b8fd0', '#7f8fd8', '#c8a14a', '#d0884a', '#8aa0b4'];

function MemFill({ b, uid, zeros = 0 }: { b: Box; uid: string; zeros?: number }) {
  // the islands lit, the zero runs hatched
  return (
    <g>
      {ZEROS.map((z, k) => (
        <rect key={`z${k}`} x={b.x + z.a * b.w} y={b.y} width={(z.b - z.a) * b.w} height={b.h} fill={`url(#${uid}-hatch)`} opacity={zeros} />
      ))}
      {ISLANDS.map((i, k) => (
        <rect key={`i${k}`} x={b.x + i.a * b.w} y={b.y + 2} width={(i.b - i.a) * b.w} height={b.h - 4} rx={2} fill={`url(#${uid}-island)`} />
      ))}
    </g>
  );
}

/** The ribbon in its compact form: header plus six sections. */
function Ribbon({ x, y, w, h, uid, opacity = 1, shake = 0, glow = 0 }: { x: number; y: number; w: number; h: number; uid: string; opacity?: number; shake?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const hw = Math.max(10, w * 0.07);
  const bx = ribbonBoxes(x + hw + 3, y, w - hw - 3, h);
  return (
    <g opacity={opacity} transform={`translate(${shake},0)`}>
      {glow > 0.01 && <Glow uid={uid} kind="gTab" x={x + w / 2} y={y} r={w * 0.7} opacity={glow} />}
      <rect x={x} y={y - h / 2 - 4} width={hw} height={h + 8} rx={4} fill={HOT} />
      {bx.map((b, k) => (
        <rect key={k} x={b.x} y={b.y} width={b.w} height={b.h} rx={3} fill={mix('#1a2630', SEC_COLOR[k], 0.55)} stroke={SEC_COLOR[k]} strokeWidth={1.2} />
      ))}
      {w > 200 && <MemFill b={{ x: bx[1].x + 2, y: bx[1].y + 4, w: bx[1].w - 4, h: bx[1].h - 8 }} uid={uid} zeros={0} />}
      <rect x={x} y={y - h / 2 + 3} width={w} height={3} fill="rgba(255,255,255,0.18)" />
    </g>
  );
}

// ---------------------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = (ch: unknown) => s.get(ch as Ch) as number;
  const t = g(scene.clock);
  const parts: ReactNode[] = [];
  const add = (n: ReactNode) => parts.push(n);

  const boardV = g(scene.board) * (1 - g(scene.boardOff));
  const memZoom = g(scene.memZoom);
  const scale = g(scene.scale);
  const toCheck = g(scene.toCheck);
  const toStore = g(scene.toStore);
  const after7 = g(scene.ask);

  // ------------------------------------------------ 0 — the machine
  if (boardV > 0.01) {
    const pc = g(scene.pc);
    const regs = g(scene.regs);
    const dev = g(scene.dev);
    const cells: ReactNode[] = [];
    for (let k = 0; k < 32; k++) {
      const c = k % 4;
      const r = Math.floor(k / 4);
      const u = clamp01(regs * 32 - k);
      const flick = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.7 + k * 1.3));
      cells.push(<rect key={k} x={CPU_SRC.x + 18 + c * 30} y={CPU_SRC.y + 74 + r * 22} width={24} height={17} rx={3} fill={mix('#1b2833', TAB_LIT, u * flick)} />);
    }
    add(
      <g key="board" opacity={boardV}>
        <rect x={BOARD.x - 16} y={BOARD.y - 16 + 10} width={BOARD.w + 32} height={BOARD.h + 32} rx={22} fill="#04070b" opacity={0.6} />
        <rect x={BOARD.x - 16} y={BOARD.y - 16} width={BOARD.w + 32} height={BOARD.h + 32} rx={22} fill={`url(#${UID}-board)`} stroke="rgba(200,225,245,0.2)" strokeWidth={1.5} />
        {/* traces */}
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <path key={k} d={`M${CPU_SRC.x + CPU_SRC.w},${CPU_SRC.y + 40 + k * 36} H${MEM_SRC.x}`} stroke={rgba(TAB_LIT, 0.25)} strokeWidth={2} />
        ))}
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={`c${k}`} d={`M${MEM_SRC.x + MEM_SRC.w},${CHIPS[k].y + 18} H${CHIPS[k].x}`} stroke={rgba(TAB_LIT, 0.25)} strokeWidth={2} />
        ))}
        {/* program counter */}
        <g opacity={0.3 + 0.7 * pc}>
          <Glow uid={UID} kind="gHot" x={CPU_SRC.x + 75} y={CPU_SRC.y + 34} r={60} opacity={pc * (0.7 + 0.3 * Math.sin(t * 3))} />
          <path d={`M${CPU_SRC.x + 26},${CPU_SRC.y + 22} h70 v-12 l26,24 l-26,24 v-12 h-70 z`} fill={mix('#3a3320', HOT, pc)} />
        </g>
        {cells}
        {/* memory */}
        <rect x={MEM_SRC.x} y={MEM_SRC.y} width={MEM_SRC.w} height={MEM_SRC.h} rx={8} fill="#0d141b" stroke={rgba('#5b8fd0', 0.4 + 0.5 * g(scene.mem))} strokeWidth={2} />
        <g opacity={g(scene.mem)}>
          <MemPages b={MEM_SRC} t={t} />
        </g>
        {/* devices */}
        {CHIPS.map((c, k) => (
          <g key={`chip${k}`}>
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={5} fill="#17212a" stroke={rgba(SOFT, 0.35 + 0.4 * dev)} strokeWidth={1.5} />
            {[0, 1, 2, 3].map((j) => (
              <rect key={j} x={c.x + 14 + j * 16} y={c.y + c.h - 4} width={6} height={8} fill="#5a6672" />
            ))}
            <circle cx={c.x + c.w - 16} cy={c.y + c.h / 2} r={5} fill={(Math.floor(t * (1.3 + k * 0.4)) + k) % 2 ? mix('#2a333b', '#7fe0a2', dev) : '#2a333b'} />
          </g>
        ))}
      </g>,
    );
    const lblV = g(scene.board) * (1 - clamp01(g(scene.boardOff) * 5));
    add(<Label key="pcL" x={CPU_SRC.x + 75} y={BOARD.y - 32} text="program counter" size={26} color={HOT_LIT} opacity={g(scene.pc) * lblV} />);
    add(<Label key="regL" x={CPU_SRC.x + 75} y={BOARD.y + BOARD.h + 52} text="32 registers" size={28} color={TAB_LIT} opacity={clamp01(g(scene.regs) * 2) * lblV} />);
    add(<Label key="memL0" x={MEM_SRC.x + MEM_SRC.w / 2} y={BOARD.y - 32} text="128 MB guest memory" size={30} color={INK} opacity={g(scene.mem) * lblV} />);
    add(<Label key="devL" x={CHIPS[0].x + 59} y={BOARD.y - 32} text="devices" size={28} color={SOFT} opacity={g(scene.dev) * lblV} />);
  }

  // ------------------------------------------------ 1 — sections fly into the ribbon
  const RX = 190;
  const RW = 950;
  const RY = 300;
  const RH = 64;
  const target = ribbonBoxes(RX + 70, RY, RW - 70, RH);
  const flats = scene.flat.map((c) => g(c));
  const inRibbon = flats[0] > 0.01 && memZoom < 0.999 && scale < 0.01;
  if (inRibbon) {
    const hv = g(scene.header);
    const wv = g(scene.words) * (1 - memZoom);
    const nodes: ReactNode[] = [];
    SECTIONS.forEach((sec, k) => {
      const u = smooth(flats[k]);
      if (u <= 0) return;
      let b = lerpBox(sec.src, target[k], u);
      if (k === 1) b = lerpBox(b, { x: MEM_X, y: 255, w: MEM_W, h: 90 }, memZoom);
      const fadeOthers = k === 1 ? 1 : 1 - memZoom;
      nodes.push(
        <g key={`sec${k}`} opacity={fadeOthers * clamp01(u * 3)}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill={mix('#1a2630', SEC_COLOR[k], 0.5)} stroke={SEC_COLOR[k]} strokeWidth={1.5} />
          {k === 1 && <MemFill b={{ x: b.x + 3, y: b.y + 5, w: b.w - 6, h: b.h - 10 }} uid={UID} zeros={g(scene.zeros)} />}
          <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 7} fontSize={20} fontFamily={mono} fontWeight={700} fill="#eaf6ff" textAnchor="middle" opacity={clamp01(u * 2 - 1) * (1 - memZoom)}>
            {sec.tag}
          </text>
        </g>,
      );
      const above = k % 2 === 0;
      nodes.push(<Label key={`w${k}`} x={target[k].x + target[k].w / 2} y={above ? RY - RH / 2 - 18 : RY + RH / 2 + 38} text={sec.word} size={28} color={SEC_COLOR[k]} opacity={wv * clamp01(u * 2 - 1)} />);
    });
    nodes.push(
      <g key="hdr" opacity={hv * (1 - memZoom)}>
        <rect x={RX} y={RY - RH / 2 - 6} width={60} height={RH + 12} rx={5} fill={HOT} />
        <text x={RX + 30} y={RY + 7} fontSize={20} fontWeight={800} fill="#2a1d00" textAnchor="middle">
          hdr
        </text>
      </g>,
    );
    const cv = g(scene.container) * (1 - memZoom);
    nodes.push(
      <g key="cont" opacity={cv}>
        <path d={`M${RX},${RY + RH / 2 + 62} v10 H${RX + RW} v-10`} fill="none" stroke={HOT_LIT} strokeWidth={2.5} />
        <Label x={RX + RW / 2} y={RY + RH / 2 + 110} text="one container" size={30} color={HOT_LIT} />
      </g>,
    );
    add(<g key="ribbon1">{nodes}</g>);
  }

  // ------------------------------------------------ 2 — fold the zeros
  {
    const fold = g(scene.fold);
    if (memZoom > 0.999 && scale < 1) {
      const by = 255;
      const bh = 90;
      const sc = smooth(scale);
      const nodes: ReactNode[] = [];
      // islands slide together; zero runs shrink into tokens
      ISLANDS.forEach((i, k) => {
        const x0 = MEM_X + i.a * MEM_W;
        const w0 = (i.b - i.a) * MEM_W;
        const f = FOLDED.isl[k];
        const x = lerp(x0, f.x, smooth(fold));
        nodes.push(<rect key={`i${k}`} x={x} y={by + 4} width={w0} height={bh - 8} rx={3} fill={`url(#${UID}-island)`} />);
      });
      ZEROS.forEach((z, k) => {
        const x0 = MEM_X + z.a * MEM_W;
        const w0 = (z.b - z.a) * MEM_W;
        const f = FOLDED.zer[k];
        const u = smooth(fold);
        const x = lerp(x0, f.x, u);
        const w = lerp(w0, f.w - 4, u);
        nodes.push(
          <g key={`z${k}`}>
            <rect x={x + (u > 0 ? 2 * u : 0)} y={by + lerp(4, 22, u)} width={Math.max(2, w)} height={lerp(bh - 8, bh - 44, u)} rx={lerp(2, 8, u)} fill={u > 0.6 ? '#2e3a46' : `url(#${UID}-hatch)`} stroke={u > 0.6 ? SOFT : 'none'} strokeWidth={1} />
            {u > 0.8 && (
              <text x={x + 2 + w / 2} y={by + bh / 2 + 7} fontSize={20} fontFamily={mono} fontWeight={700} fill={INK} textAnchor="middle">
                0
              </text>
            )}
          </g>,
        );
      });
      const frame = smooth(fold);
      const sn = g(scene.scan);
      if (sn > 0 && fold < 0.05) {
        const hx = MEM_X + sn * MEM_W;
        nodes.push(<rect key="written" x={MEM_X} y={by + 4} width={sn * MEM_W} height={bh - 8} fill={rgba(TROUBLE, 0.16)} />);
        nodes.push(<line key="head" x1={hx} x2={hx} y1={by - 10} y2={by + bh + 10} stroke={TROUBLE} strokeWidth={3} opacity={sn < 1 ? 1 : 0.5} />);
      }
      add(
        <g key="mem2" opacity={1 - sc}>
          <rect x={lerp(MEM_X, 640 - FOLDED.total / 2, frame) - 4} y={by - 4} width={lerp(MEM_W, FOLDED.total, frame) + 8} height={bh + 8} rx={8} fill="none" stroke="#5b8fd0" strokeWidth={2} />
          {nodes}
        </g>,
      );
      add(<Label key="memL" x={640} y={by - 34} text="128 MB of RAM, mostly zeros" size={32} opacity={g(scene.memL) * (1 - frame)} />);
      add(<Label key="zeroL" x={MEM_X + 0.42 * MEM_W} y={by + bh + 52} text="zero" size={28} color={SOFT} opacity={g(scene.zeros) * (1 - frame)} />);
      add(<Label key="dataL" x={MEM_X + 0.55 * MEM_W} y={by + bh + 52} text="data" size={28} color="#8fb8ec" opacity={g(scene.zeros) * (1 - frame)} />);
      const lv = g(scene.lenL);
      if (lv > 0.01) {
        const z = FOLDED.zer[3];
        add(
          <g key="lenL" opacity={lv * (1 - sc)}>
            <line x1={z.x + z.w / 2} y1={by + bh - 18} x2={z.x + z.w / 2} y2={by + bh + 30} stroke={SOFT} strokeWidth={2} />
            <Label x={z.x + z.w / 2} y={by + bh + 64} text="a run of zeros = one length" size={28} color={SOFT} />
          </g>,
        );
      }
    }
  }

  // ------------------------------------------------ 3 — to scale: 11.5 MB from 128 MB
  if (scale > 0.01 && toCheck < 0.999) {
    const sc = smooth(scale);
    const off = toCheck;
    const ramY = 220;
    const snapY = 350;
    const w = lerp(FOLDED.total, SNAP_W, sc);
    const x = lerp(640 - FOLDED.total / 2, MEM_X, sc);
    add(
      <g key="scale" opacity={1 - off}>
        <g opacity={sc}>
          <rect x={MEM_X} y={ramY - 30} width={MEM_W} height={60} rx={6} fill="none" stroke="#5b8fd0" strokeWidth={2} strokeDasharray="8 6" />
          <Label x={MEM_X + MEM_W / 2} y={ramY + 10} text="128 MB of RAM" size={30} color="#8fb8ec" />
        </g>
        <rect x={x} y={snapY - 30} width={w} height={60} rx={6} fill={mix('#1a2630', TAB_LIT, 0.5)} stroke={TAB_LIT} strokeWidth={2} />
        <rect x={x} y={snapY - 34} width={Math.min(10, w * 0.12)} height={68} rx={3} fill={HOT} opacity={sc} />
      </g>,
    );
    add(<Label key="snapL" x={MEM_X + SNAP_W + 26} y={snapY + 16} text="11.5 MB snapshot" size={44} weight={700} color={TAB_LIT} anchor="start" opacity={g(scene.snapL) * (1 - off)} />);
    const ph = g(scene.photos);
    if (ph > 0.01) {
      add(
        <g key="photos" opacity={ph * (1 - off)}>
          {[0, 1, 2].map((k) => (
            <g key={k} transform={`translate(${880 + k * 26},${snapY - 8 - k * 10}) rotate(${-8 + k * 8})`}>
              <rect x={-38} y={-28} width={76} height={56} rx={4} fill="#e8e2d4" />
              <rect x={-32} y={-22} width={64} height={38} fill="#5a7c96" />
              <circle cx={14} cy={-10} r={6} fill="#f4d58a" />
            </g>
          ))}
          <Label x={930} y={snapY + 70} text="smaller than most photo albums" size={24} color={SOFT} />
        </g>,
      );
    }
    const th = g(scene.thought);
    if (th > 0.01) {
      add(
        <g key="thought" opacity={th * (1 - off)}>
          <rect x={MEM_X} y={snapY + 52} width={300} height={54} rx={8} fill="#071015" stroke={rgba('#a9d8ff', 0.6)} strokeWidth={1.5} />
          <text x={MEM_X + 16} y={snapY + 87} fontSize={22} fontFamily={mono} fill="#cfe9ee">
            $ make install
          </text>
          <rect x={MEM_X + 206} y={snapY + 70} width={12} height={22} fill="#a9d8ff" />
          <Label x={MEM_X + 320} y={snapY + 88} text="frozen mid-thought" size={24} color="#a9d8ff" anchor="start" />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 4–5 — the header's three locks
  const checkV = toCheck * (1 - toStore);
  if (checkV > 0.01) {
    const u = smooth(toCheck);
    const rib = { x: lerp(MEM_X, RIB4.x, u), y: lerp(350, RIB4.y, u), w: lerp(SNAP_W, RIB4.w, u), h: lerp(60, RIB4.h, u) };
    const ref = g(scene.refused);
    const shake = ref > 0 && ref < 1 ? Math.sin(ref * 30) * 10 * (1 - ref) : 0;
    const slide = g(scene.slide);
    add(<Ribbon key="rib4" x={rib.x - slide * 0} y={rib.y} w={rib.w} h={rib.h} uid={UID} shake={shake} opacity={1 - toStore} />);
    const lv = g(scene.locks);
    if (lv > 0.01) {
      const cmp = g(scene.cmp);
      const rv = g(scene.restorer);
      add(
        <g key="locks" opacity={lv}>
          <line x1={rib.x + 10} y1={rib.y - rib.h / 2 - 4} x2={LOCK_X} y2={LOCK_Y[2] + 30} stroke={HOT} strokeWidth={3} />
          {LOCK_Y.map((y, k) => {
            const on = g(scene.lk[k]);
            const bad = k === 2 && cmp > 0.66;
            const col = bad ? TROUBLE : on > 0.5 ? HOT_LIT : DIM;
            return (
              <g key={k} opacity={0.15 + 0.85 * on}>
                <rect x={LOCK_X - 30} y={y - 30} width={60} height={56} rx={10} fill="#141c24" stroke={col} strokeWidth={2} />
                <LockIcon x={LOCK_X} y={y - 2} s={1} color={col} />
                <Label x={LOCK_X + 50} y={y + 9} text={LOCK_TEXT[k]} size={30} anchor="start" color={bad ? TROUBLE : INK} opacity={on} />
              </g>
            );
          })}
        </g>,
      );
      if (rv > 0.01) {
        const tb = { x: 860, y: 150, w: 320, h: 230 };
        const bb = g(scene.bootBar);
        add(
          <g key="restorer" opacity={rv}>
            <TabFrame uid={UID} x={tb.x} y={tb.y} w={tb.w} h={tb.h} />
            <Label x={tb.x + tb.w / 2} y={tb.y - 16} text="the tab restoring it" size={26} color={SOFT} />
            {LOCK_Y.map((y, k) => {
              const u2 = clamp01(cmp * 3 - k);
              const bad = k === 2;
              return (
                <g key={k} opacity={u2}>
                  <line x1={LOCK_X + 50 + 400} y1={y - 2} x2={tb.x + 20} y2={y - 2} stroke={bad ? TROUBLE : '#3fae6a'} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
                  {bad ? <Cross x={tb.x + 40} y={y - 2} s={0.7} p={1} /> : <Tick x={tb.x + 40} y={y - 2} s={0.7} p={1} />}
                </g>
              );
            })}
            <g opacity={ref}>
              <Label x={tb.x + tb.w / 2 + 30} y={tb.y + 110} text="refused" size={40} weight={700} color={TROUBLE} />
            </g>
            <g opacity={clamp01(bb * 3)}>
              <rect x={tb.x + 30} y={tb.y + 160} width={tb.w - 60} height={16} rx={8} fill="#1b252e" />
              <rect x={tb.x + 30} y={tb.y + 160} width={(tb.w - 60) * bb} height={16} rx={8} fill={SOFT} />
              <Label x={tb.x + tb.w / 2} y={tb.y + 210} text="boots normally" size={24} color={SOFT} />
            </g>
          </g>,
        );
      }
    }
    const st = g(scene.stale);
    if (st > 0.01) {
      const tb = { x: 860, y: 150, w: 320, h: 230 };
      const cr = g(scene.crack);
      const si = g(scene.silent);
      add(
        <g key="stale" opacity={st}>
          <Glow uid={UID} kind="gTrouble" x={tb.x + tb.w / 2} y={tb.y + tb.h / 2} r={220} opacity={(0.25 + 0.25 * Math.sin(t * 3)) * Math.max(g(scene.slide), cr)} />
          <TabFrame uid={UID} x={tb.x} y={tb.y} w={tb.w} h={tb.h} stroke={mix(TAB_LIT, TROUBLE, cr)} />
          <Ribbon x={lerp(RIB4.x + 200, tb.x + 30, smooth(g(scene.slide)))} y={lerp(RIB4.y, tb.y + 170, smooth(g(scene.slide)))} w={lerp(200, 140, g(scene.slide))} h={28} uid={UID} opacity={g(scene.slide)} />
          <text x={tb.x + 24} y={tb.y + 80} fontSize={22} fontFamily={mono} fill="#cfe9ee">
            alpine:~#
          </text>
          <path d={`M${tb.x + 200},${tb.y + 36} l-20,40 l26,22 l-30,46 l18,30 l-16,52`} fill="none" stroke={TROUBLE} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - cr} />
          <Label x={tb.x + tb.w / 2} y={tb.y - 16} text="a stale snapshot restored" size={26} color={TROUBLE} />
          <g opacity={si}>
            <ellipse cx={tb.x + tb.w / 2} cy={tb.y + tb.h + 56} rx={86} ry={34} fill="none" stroke={TROUBLE} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - si} />
            <Label x={tb.x + tb.w / 2} y={tb.y + tb.h + 68} text="silent" size={36} weight={700} color={TROUBLE} />
          </g>
        </g>,
      );
    }
  }

  // ------------------------------------------------ 6 — into the database, a megabyte at a time
  const storeOff = g(scene.storeOff);
  if (toStore > 0.01 && storeOff < 0.999) {
    const u = smooth(toStore);
    const RXs = lerp(RIB4.x, 150, u);
    const RYs = lerp(RIB4.y, 300, u);
    const RWs = lerp(RIB4.w, 770, u);
    const cutP = g(scene.cut);
    const feed = g(scene.feed);
    const bk = g(scene.back);
    const sv = g(scene.store) * (1 - storeOff);
    const DR = { x: 1110, y: 300 };
    const pw = RWs / PIECES;
    const nodes: ReactNode[] = [];
    if (cutP < 0.01) {
      nodes.push(<Ribbon key="ribS" x={RXs} y={RYs} w={RWs} h={56} uid={UID} />);
    } else {
      for (let k = 0; k < PIECES; k++) {
        const fk = clamp01(feed * (PIECES + 1.5) - k);
        const w = k === PIECES - 1 ? pw * (LAST_PIECE / (1024 * 1024)) : pw;
        const gap = cutP * 6;
        const x0 = RXs + k * pw + gap * (k - PIECES / 2);
        const inDrum = fk >= 1;
        const bx = k % 6;
        const by = Math.floor(k / 6);
        const outX = 220 + bx * 120;
        const outY = 450 + by * 0;
        const backU = clamp01(bk * (PIECES + 2) - k);
        let x = lerp(x0, DR.x - w / 2, smooth(fk));
        let y = lerp(RYs, DR.y, smooth(fk)) - Math.sin(fk * Math.PI) * 60;
        let op = inDrum ? 0 : 1;
        if (backU > 0) {
          x = lerp(DR.x - w / 2, outX + (k >= 6 ? 60 : 0) + (k % 6) * 0, smooth(backU));
          x = lerp(DR.x - w / 2, 160 + k * 74, smooth(backU));
          y = lerp(DR.y, outY, smooth(backU));
          op = 1;
        }
        const isBad = k === 6 && backU > 0.9;
        const caught = g(scene.caught);
        nodes.push(
          <g key={`p${k}`} opacity={op}>
            <rect x={x} y={y - 26} width={backU > 0 ? 62 : w - 3} height={52} rx={4} fill={isBad ? 'none' : mix('#1a2630', TAB_LIT, 0.45)} stroke={isBad ? mix(TAB_LIT, TROUBLE, caught) : TAB_LIT} strokeWidth={isBad ? 2.5 : 1.5} strokeDasharray={isBad ? '6 5' : undefined} />
            <text x={x + (backU > 0 ? 31 : (w - 3) / 2)} y={y + 8} fontSize={22} fontWeight={700} fill={INK} textAnchor="middle" opacity={cutP}>
              {k + 1}
            </text>
          </g>,
        );
        void bx;
        void by;
        void outX;
      }
    }
    add(<g key="store" opacity={1 - storeOff}>{nodes}</g>);
    add(<Drum key="db" uid={UID} x={DR.x} y={DR.y} r={62} h={90} opacity={sv} label="database" size={28} glow={feed > 0 && feed < 1 ? 0.5 : 0} />);
    const gv = g(scene.ghost);
    if (gv > 0.01) {
      add(
        <g key="ghost" opacity={gv}>
          <rect x={RXs} y={RYs - 140} width={RWs} height={56} rx={4} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 6" />
          <Label x={RXs + RWs / 2} y={RYs - 158} text="a second copy" size={28} color={SOFT} />
          <line x1={RXs - 10} y1={RYs - 112} x2={RXs + (RWs + 20) * g(scene.ghostX)} y2={RYs - 112} stroke={TROUBLE} strokeWidth={5} />
        </g>,
      );
    }
    add(<Label key="pcsL" x={RXs + RWs / 2} y={RYs - 64} text="1 MB pieces: 11 of them" size={32} color={TAB_LIT} opacity={g(scene.piecesL) * (1 - bk)} />);
    add(<Label key="caughtL" x={160 + 6 * 74 + 31} y={450 + 70} text="short piece: caught" size={28} color={TROUBLE} opacity={g(scene.caught) * sv} />);
  }

  // ------------------------------------------------ 7 — the boot path, in order
  if (after7 > 0.01) {
    const q = scene.qs.map((c) => g(c));
    const no1 = g(scene.no1);
    const no2 = g(scene.no2);
    const rows = [
      { y: 160, text: 'Your own snapshot?', yes: true },
      { y: 280, text: 'Shipped snapshot still fits?', yes: true },
      { y: 400, text: 'Else: boot Linux, slowly', yes: false },
    ];
    add(
      <g key="ask" opacity={after7}>
        {rows.map((r, k) => (
          <g key={k} opacity={q[k]}>
            <rect x={160} y={r.y - 40} width={560} height={72} rx={14} fill="#0f1820" stroke={r.yes ? TAB_LIT : DIM} strokeWidth={2} />
            {r.yes && <Ribbon x={186} y={r.y - 4} w={70} h={30} uid={UID} />}
            <Label x={280} y={r.y + 7} text={r.text} size={30} anchor="start" color={r.yes ? INK : SOFT} />
            {r.yes && (
              <g>
                <path d={`M720,${r.y - 4} H860`} stroke={RIGHT_C} strokeWidth={3} />
                <Label x={790} y={r.y - 16} text="yes" size={24} color={RIGHT_C} />
              </g>
            )}
            {!r.yes && <path d={`M720,${r.y - 4} H860`} stroke={DIM} strokeWidth={3} />}
          </g>
        ))}
        <g opacity={no1}>
          <path d={`M300,196 V236`} stroke={SOFT} strokeWidth={2.5} />
          <Label x={320} y={226} text="no" size={24} color={SOFT} anchor="start" />
        </g>
        <g opacity={no2}>
          <path d={`M300,316 V356`} stroke={SOFT} strokeWidth={2.5} />
          <Label x={320} y={346} text="no" size={24} color={SOFT} anchor="start" />
        </g>
        <g opacity={Math.max(q[0], q[1])}>
          <rect x={870} y={170} width={260} height={100} rx={16} fill={rgba(RIGHT_C, 0.12 + 0.1 * Math.sin(g(scene.clock) * 2.4))} stroke={RIGHT_C} strokeWidth={2.5} />
          <Label x={1000} y={232} text="restore" size={36} weight={700} color={RIGHT_C} />
          <path d={`M860,${156} Q870,${180} 878,${196}`} fill="none" stroke={RIGHT_C} strokeWidth={0} />
        </g>
        <g opacity={q[2]}>
          <rect x={870} y={358} width={260} height={84} rx={16} fill="#141b22" stroke={DIM} strokeWidth={2} />
          <rect x={874} y={436} width={(252 * ((g(scene.clock) * 0.06) % 1))} height={4} rx={2} fill={DIM} />
          <Label x={1000} y={410} text="cold boot" size={32} color={SOFT} />
        </g>
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-board`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#16222c" />
          <stop offset="1" stopColor="#0b1218" />
        </linearGradient>
        <linearGradient id={`${UID}-island`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8c8f0" />
          <stop offset="1" stopColor="#4a78b8" />
        </linearGradient>
        <pattern id={`${UID}-hatch`} width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={10} height={10} fill="#1a222a" />
          <line x1={0} y1={0} x2={0} y2={10} stroke="#3a4652" strokeWidth={3} />
        </pattern>
      </defs>
      <StageLight uid={UID} x={640} y={300} rx={700} ry={340} />
      {parts}
      <Later s={s} />
    </g>
  );
}
const RIGHT_C = '#34d399';

/** memory pages: mostly dark (zero), a few lit islands, with a slow shimmer */
function MemPages({ b, t }: { b: Box; t: number }) {
  const cols = 32;
  const rows = 18;
  const cw = (b.w - 16) / cols;
  const ch = (b.h - 16) / rows;
  const cells: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const u = (r * cols + c) / (rows * cols);
      const lit = ISLANDS.some((i) => u >= i.a && u < i.b);
      if (!lit) continue;
      const sh = 0.7 + 0.3 * Math.sin(t * 2 + r * 0.7 + c * 0.3);
      cells.push(<rect key={`${r}-${c}`} x={b.x + 8 + c * cw} y={b.y + 8 + r * ch} width={cw - 1.5} height={ch - 1.5} fill="#7ea8e0" opacity={sh} />);
    }
  return <g>{cells}</g>;
}

// ---------------------------------------------------------------------------- lines 8–11
function Later({ s }: { s: SceneState }) {
  const g = (ch: unknown) => s.get(ch as Ch) as number;
  const t = g(scene.clock);
  const parts: ReactNode[] = [];
  const add = (n: ReactNode) => parts.push(n);

  // 8 — 40 s against 1 s, one scale
  const rv = g(scene.race);
  if (rv > 0.01) {
    const X0 = 200;
    const W = 880;
    const per = W / 40;
    const bt = Math.min(40, g(scene.bootT));
    const rt = g(scene.restT);
    const ticks: ReactNode[] = [];
    for (let k = 0; k <= 40; k += 10) {
      ticks.push(
        <g key={k}>
          <line x1={X0 + k * per} x2={X0 + k * per} y1={400} y2={412} stroke={SOFT} strokeWidth={2} />
          <text x={X0 + k * per} y={440} fontSize={22} fill={SOFT} textAnchor="middle">
            {k} s
          </text>
        </g>,
      );
    }
    add(
      <g key="race" opacity={rv}>
        <line x1={X0} x2={X0 + W} y1={400} y2={400} stroke={SOFT} strokeWidth={1.5} opacity={0.6} />
        {ticks}
        <rect x={X0} y={190} width={W} height={56} rx={10} fill="#121a21" stroke="#2b3742" strokeWidth={1.5} />
        <rect x={X0} y={190} width={bt * per} height={56} rx={10} fill={SOFT} opacity={0.85} />
        <Label x={X0} y={174} text="boot: about 40 s of kernel work" size={30} anchor="start" opacity={g(scene.fortyL)} />
        <text x={Math.min(X0 + bt * per + 12, X0 + W - 90)} y={bt > 36 ? 180 : 228} fontSize={26} fontFamily={mono} fill={SOFT} textAnchor={bt > 36 ? 'end' : 'start'}>
          {`${Math.round(bt)} s`}
        </text>
        <Tag x={X0 + W} y={130} text="drawn 10× faster" color={SOFT} anchor="end" />
        <rect x={X0} y={300} width={W} height={56} rx={10} fill="#121a21" stroke="#2b3742" strokeWidth={1.5} opacity={clamp01(rt * 8)} />
        <rect x={X0} y={300} width={Math.max(0.01, rt) * per} height={56} rx={6} fill={TAB_LIT} opacity={clamp01(rt * 8)} />
        <Label x={X0} y={284} text="restore: about 1 s" size={30} anchor="start" color={TAB_LIT} opacity={g(scene.oneL)} />
        <Label x={X0 + per + 16} y={338} text="ready" size={30} weight={700} color={TAB_LIT} anchor="start" opacity={rt >= 1 ? 1 : 0} />
      </g>,
    );
  }

  // 9 — clock and randomness, read live
  const lv = g(scene.live);
  if (lv > 0.01) {
    const tb = { x: 440, y: 270, w: 400, h: 210 };
    const tc = g(scene.tapClock);
    const tr = g(scene.tapRand);
    const kn = g(scene.knows);
    const hour = g(scene.hour);
    const frozenH = 10;
    const showH = lerp(frozenH, 11, kn);
    const hand = (h: number, cx: number, cy: number, r: number) => {
      const a = ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2;
      return <line x1={cx} y1={cy} x2={cx + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke={INK} strokeWidth={4} strokeLinecap="round" />;
    };
    add(
      <g key="live" opacity={lv}>
        <g opacity={g(scene.bar9)}>
          <rect x={200} y={90} width={880} height={50} rx={12} fill="#10171e" stroke={SOFT} strokeWidth={1.5} />
          <Label x={640} y={124} text="the browser" size={26} color={SOFT} opacity={g(scene.browserL)} />
        </g>
        <TabFrame uid={UID} x={tb.x} y={tb.y} w={tb.w} h={tb.h} />
        <Ribbon x={tb.x + 30} y={tb.y + 170} w={160} h={30} uid={UID} />
        <Label x={tb.x + 110} y={tb.y + 140} text="restored" size={22} color={SOFT} />
        {/* the machine's clock */}
        <circle cx={tb.x + 300} cy={tb.y + 120} r={52} fill="#0e161d" stroke={kn > 0.5 ? RIGHT_C : '#a9d8ff'} strokeWidth={3} />
        {hand(showH, tb.x + 300, tb.y + 120, 30)}
        <line x1={tb.x + 300} y1={tb.y + 120} x2={tb.x + 300} y2={tb.y + 80} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <Label x={tb.x + 300} y={tb.y + 204} text={kn > 0.5 ? '11:00' : '10:00, frozen'} size={24} color={kn > 0.5 ? RIGHT_C : '#a9d8ff'} />
        {/* taps */}
        <path d={`M${tb.x + 300},140 V${lerp(140, tb.y + 60, tc)}`} stroke={HOT} strokeWidth={8} strokeLinecap="round" />
        <path d={`M${tb.x + 110},140 V${lerp(140, tb.y + 60, tr)}`} stroke={HOT} strokeWidth={8} strokeLinecap="round" />
        <Label x={tb.x + 300 + 24} y={200} text="wall clock" size={26} color={HOT_LIT} anchor="start" opacity={tc} />
        <Label x={tb.x + 110 - 24} y={200} text="randomness" size={26} color={HOT_LIT} anchor="end" opacity={tr} />
        {tr > 0.5 && [0, 1, 2, 3].map((k) => <rect key={k} x={tb.x + 104} y={150 + ((t * 120 + k * 30) % (tb.y + 50 - 150))} width={12} height={8} fill={HOT_LIT} opacity={0.8} />)}
        <g opacity={hour}>
          <circle cx={tb.x + 540} cy={200} r={42} fill="#1d1608" stroke={HOT} strokeWidth={3} />
          {hand(11, tb.x + 540, 200, 24)}
          <line x1={tb.x + 540} y1={200} x2={tb.x + 540} y2={166} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <Label x={tb.x + 540} y={276} text="now 11:00" size={24} color={HOT_LIT} />
          <Tag x={tb.x + 540} y={320} text="an example" color={SOFT} />
        </g>
      </g>,
    );
  }

  // 10 — self-contained and identity-checked
  const sc10 = g(scene.selfC);
  if (sc10 > 0.01) {
    const sl = g(scene.selfLock);
    add(
      <g key="selfC" opacity={sc10}>
        <Ribbon x={360} y={300} w={560} h={60} uid={UID} glow={0.3 + 0.15 * Math.sin(t * 2)} />
        <LockIcon x={376} y={232} s={1.2} color={HOT_LIT} opacity={sl} />
        <Label x={640} y={420} text="identity-checked" size={32} color={HOT_LIT} opacity={sl} />
      </g>,
    );
  }

  // 10 — a file in a bucket wakes up in any matching tab
  const fv = g(scene.file);
  if (fv > 0.01) {
    const td = g(scene.toDrum);
    const fr = g(scene.fresh);
    const pi = g(scene.pullIn);
    const wk = g(scene.wake);
    const F0 = { x: 280, y: 280 };
    const DR = { x: 640, y: 300 };
    const TB = { x: 860, y: 190, w: 320, h: 220 };
    const fx = lerp(F0.x, DR.x, smooth(td));
    const fy = lerp(F0.y, DR.y - 70, smooth(td)) - Math.sin(td * Math.PI) * 60;
    const rx = lerp(DR.x, TB.x + 40, smooth(pi));
    const ry = lerp(DR.y, TB.y + 170, smooth(pi));
    add(
      <g key="file" opacity={fv}>
        <Drum uid={UID} x={DR.x} y={DR.y} r={66} h={96} opacity={clamp01(td * 2)} label="object storage" size={28} />
        <g opacity={pi > 0.01 ? 0 : 1}>
          <g transform={`translate(${fx},${fy})`}>
            <path d="M-34,-44 h48 l20,20 v68 h-68 z" fill="#1a2630" stroke={TAB_LIT} strokeWidth={2} />
            <path d="M14,-44 v20 h20" fill="none" stroke={TAB_LIT} strokeWidth={2} />
            <rect x={-26} y={4} width={52} height={20} rx={3} fill={HOT} />
          </g>
          <Label x={fx} y={fy + 80} text="the boot snapshot" size={24} color={SOFT} opacity={1 - td} />
          <Label x={fx} y={fy - 64} text="ships with the build" size={26} color={SOFT} opacity={1 - td} />
        </g>
        <g opacity={fr}>
          <TabFrame uid={UID} x={TB.x} y={TB.y} w={TB.w} h={TB.h} />
          <Label x={TB.x + TB.w / 2} y={TB.y - 52} text="a tab that matches" size={26} color={SOFT} />
          {['build', 'base', 'overlay'].map((w, k) => {
            const u = clamp01(g(scene.binds) * 3 - k);
            return (
              <g key={w} opacity={clamp01(u * 3)}>
                <Tick x={TB.x + 16 + k * 106} y={TB.y - 24} s={0.55} p={u} />
                <Label x={TB.x + 34 + k * 106} y={TB.y - 14} text={w} size={24} color={HOT_LIT} anchor="start" />
              </g>
            );
          })}
          <text x={TB.x + 24} y={TB.y + 84} fontSize={22} fontFamily={mono} fill="#cfe9ee">
            $ make install
          </text>
          <rect x={TB.x + 214} y={TB.y + 66} width={12} height={22} fill={wk > 0.5 ? TAB_LIT : '#a9d8ff'} opacity={wk > 0.5 ? Math.floor(t * 2) % 2 : 1} />
          <Glow uid={UID} kind="gTab" x={TB.x + 220} y={TB.y + 78} r={50} opacity={bump(wk)} />
          <Label x={TB.x + TB.w / 2} y={TB.y + TB.h + 44} text="the frozen machine, restored" size={26} color={TAB_LIT} opacity={wk} />
        </g>
        {pi > 0.01 && <Ribbon x={rx} y={ry} w={lerp(60, 120, pi)} h={26} uid={UID} />}
      </g>,
    );
  }

  // 11 — the three results, and Linux as a page load
  const r1 = g(scene.r1);
  if (r1 > 0.01) {
    const r2 = g(scene.r2);
    const r3 = g(scene.r3);
    const r4 = g(scene.r4);
    const cells: ReactNode[] = [];
    const cw = 3.2;
    const shown = new Set(BOOT_PROFILE);
    for (let i = 0; i < 64 * COLS; i += 1) {
      if (!shown.has(i)) continue;
      cells.push(<rect key={i} x={140 + (i % COLS) * cw} y={250 + Math.floor(i / COLS) * cw} width={cw - 0.6} height={cw - 0.6} fill={HOT} />);
    }
    const ring = { x: 640, y: 330, r: 90 };
    add(
      <g key="fin">
        <g opacity={r1}>
          <rect x={136} y={246} width={COLS * cw + 8} height={64 * cw + 8} rx={4} fill="#121a21" stroke="rgba(200,220,240,0.2)" />
          {cells}
          <Label x={140 + (COLS * cw) / 2} y={500} text="a disk you barely download" size={26} color={HOT_LIT} />
        </g>
        <g opacity={r2}>
          <circle cx={ring.x} cy={ring.y} r={ring.r} fill="none" stroke={PEER} strokeWidth={3} />
          {[0, 72, 144, 216].map((a) => (
            <Node key={a} uid={UID} x={ring.x + ring.r * Math.cos(((a - 30) * Math.PI) / 180)} y={ring.y + ring.r * Math.sin(((a - 30) * Math.PI) / 180)} r={11} kind="peer" />
          ))}
          <Node uid={UID} x={ring.x + ring.r * Math.cos((258 * Math.PI) / 180)} y={ring.y + ring.r * Math.sin((258 * Math.PI) / 180)} r={16} kind="tab" />
          <Label x={ring.x} y={500} text="a tab that is a node" size={26} color={TAB_LIT} />
        </g>
        <g opacity={r3}>
          <Drum uid={UID} x={1040} y={340} r={70} h={100} />
          <Ribbon x={985} y={250} w={110} h={26} uid={UID} />
          <Label x={1040} y={500} text="a machine in a bucket" size={26} color={SOFT} />
        </g>
        <g opacity={r4}>
          <TabFrame uid={UID} x={380} y={70} w={520} h={110} fill />
          <text x={410} y={146} fontSize={30} fontFamily={mono} fill="#cfe9ee">
            alpine:~#
          </text>
          <rect x={570} y={124} width={14} height={28} fill={TAB_LIT} opacity={Math.floor(t * 2) % 2} />
          <Label x={790} y={146} text="a page load" size={30} color={TAB_LIT} />
        </g>
      </g>,
    );
  }
  void TAB;
  return <g>{parts}</g>;
}

export const vizScene = () => scene;
