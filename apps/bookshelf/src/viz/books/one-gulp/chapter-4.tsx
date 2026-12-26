// One Gulp, chapter 4: the bill. A sealed library bounces off the volume, one edit relights every cell, a violet
// stain crosses between two files, a dispatcher drops a call, and the volume ends alone with its three costs.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  C,
  CELL_N,
  CastDefs,
  Cells,
  CodeStrip,
  Label,
  OneCell,
  PITCH,
  Sheet,
  Slab,
  Stain,
  VolumeShell,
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
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-gulp-4';

// --- layout ------------------------------------------------------------------------------------------------------
const VOL = { x: 600, y: 300, s: 112 };
const LIB = { x: 1030, y: 300, w: 170, h: 64 };
const LIB_IMPACT = 852;
const EXTRA = [
  { name: 'OpenMP', y: 205 },
  { name: 'OpenBLAS', y: 395 },
];
const CLANG = { x: 190, top: 178, rows: 8, step: 28, w: 128, h: 20 };
const SHEET_A = { x: 540, y: 290 };
const SHEET_B = { x: 676, y: 290 };
const SHEET_W = 104;
const SHEET_H = 132;
const SWITCH = { x: 205, y: 300, w: 150, h: 230 };
const CASES = ['3', '5', '7', '9', '12'];
const caseY = (k: number) => SWITCH.y - SWITCH.h / 2 + 40 + k * 40;
const TRAY = { x: 84, y: 252, cols: 7, size: 32, gap: 8 };

const at = (gx: number, gy: number, gz: number) => gx + gy * CELL_N + gz * CELL_N * CELL_N;
const EDGE = at(0, 1, 1); // a cell on the volume's left edge: the edited one
const PTR = at(0, 4, 4); // the cell holding a function pointer
const TARGETS = [at(0, 2, 5), at(0, 5, 2), at(2, 6, 6), at(0, 3, 0)]; // what the dispatcher can call
const MISSING = at(0, 0, 4); // the method missing from the list
const TARGET_OF_7 = TARGETS[1];

// which tests failed: ten of twenty-one, in a fixed, unordered pattern
const FAILED = (() => {
  const r = mulberry32(42);
  const ids = Array.from({ length: 21 }, (_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return new Set(ids.slice(0, 10));
})();

// a left-to-right sweep order for "first to last"
const SWEEP = Array.from({ length: CELL_N ** 3 }, (_, i) => (cellXYZ(i)[0] + 0.75) / 1.5);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const go = (c: ChannelRef<number>, at0: number, dur: number, e = ease.enter, to = 1) =>
    tl.tween(c, to, { at: at0, dur, ease: e });
  const back = (c: ChannelRef<number>, at0: number, dur = 0.5) => tl.tween(c, 0, { at: at0, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a prebuilt library can't go in; source can
  const libIn = ch('libIn');
  go(libIn, 0.3, voice.on(0, "can't") - 0.3, ease.move);
  const bounce = ch('bounce');
  go(bounce, voice.on(0, "can't"), 0.9, ease.enter);
  const libLbl = ch('libLbl');
  go(libLbl, voice.on(0, "can't"), 0.5);
  const srcIn = ch('srcIn');
  go(srcIn, voice.on(0, 'dependencies'), 2.0, ease.move);

  // line 1: OpenMP and OpenBLAS sit outside; struck out
  const omp = ch('omp');
  go(omp, voice.on(1, 'OpenMP') - 0.1, 0.7, ease.move);
  const blas = ch('blas');
  go(blas, voice.on(1, 'OpenBLAS') - 0.1, 0.7, ease.move);
  const strike = ch('strike');
  go(strike, voice.on(1, 'was out'), 0.6, ease.draw);
  const extraOut = ch('extraOut');
  go(extraOut, voice.end(1) + 0.3, 0.6, ease.move);
  back(libLbl, voice.end(1) + 0.3, 0.6);

  // line 2: full builds, then one edit
  const game = ch('game');
  go(game, voice.on(2, 'One user'), 0.5);
  const flash = ch('flash');
  go(flash, voice.on(2, 'about'), 0.8, ease.linear);
  const ftlcNum = ch('ftlcNum');
  go(ftlcNum, voice.on(2, 'about'), 0.5);
  const clangIn = ch('clangIn');
  go(clangIn, voice.on(2, 'twenty') - 0.1, 0.4);
  const clangFill = ch('clangFill');
  go(clangFill, voice.on(2, 'twenty'), 1.0, ease.linear);
  const clangNum = ch('clangNum');
  go(clangNum, voice.on(2, 'twenty'), 0.5);
  const editCtx = ch('editCtx');
  go(editCtx, voice.on(2, 'After'), 0.5);
  back(ftlcNum, voice.on(2, 'After'), 0.4);
  back(clangNum, voice.on(2, 'After'), 0.4);
  const edit = ch('edit');
  go(edit, voice.on(2, 'one edit'), 0.4);
  const clangOne = ch('clangOne');
  go(clangOne, voice.on(2, '400') - 0.05, 0.7, ease.linear);
  const msNum = ch('msNum');
  go(msNum, voice.on(2, '400'), 0.5);
  const redo = ch('redo');
  go(redo, voice.on(2, 'redid') - 0.1, 1.6, ease.linear);
  const editOut = ch('editOut');
  go(editOut, voice.end(2) + 0.8, 0.6, ease.move);

  // line 3: two files, one parser, a stain
  const sheets = ch('sheets');
  go(sheets, voice.on(3, 'files'), 0.7, ease.move);
  const cord = ch('cord');
  go(cord, voice.on(3, 'share'), 0.7, ease.draw);
  const stain = ch('stain');
  go(stain, voice.on(3, 'change'), 1.0, ease.move);

  // line 4: alone, fine; with the second file, a stain and an error
  const bOut = ch('bOut');
  go(bOut, voice.at(4), 0.7, ease.move);
  back(stain, voice.at(4), 0.5);
  back(cord, voice.at(4), 0.4);
  const fine = ch('fine');
  go(fine, voice.on(4, 'fine'), 0.4);
  const bBack = ch('bBack');
  go(bBack, voice.on(4, 'but') - 0.05, 0.7, ease.move);
  const stain2 = ch('stain2');
  go(stain2, voice.on(4, 'fails') + 0.3, 0.9, ease.move);
  const fail = ch('fail');
  go(fail, voice.on(4, 'fails') + 0.6, 0.4, ease.pop);
  back(fine, voice.on(4, 'fails') + 0.4, 0.3);
  const sysHdr = ch('sysHdr');
  go(sysHdr, voice.on(4, 'system'), 0.5);
  const sheetsOut = ch('sheetsOut');
  go(sheetsOut, voice.end(4) + 0.4, 0.6, ease.move);

  // line 5: a function pointer is a small number; a dispatcher turns it into a call
  const ptrLbl = ch('ptrLbl');
  go(ptrLbl, voice.on(5, 'function'), 0.5);
  const thread = ch('thread');
  go(thread, voice.on(5, 'small number') - 0.1, 0.8, ease.draw);
  const sw = ch('sw');
  go(sw, voice.on(5, 'generated'), 0.7, ease.move);
  const route = ch('route');
  go(route, voice.on(5, 'turns'), 1.0, ease.draw);
  back(ptrLbl, voice.end(5) + 0.3, 0.5);

  // line 6: the list of targets; a call that does nothing; a missing method
  const list = ch('list');
  go(list, voice.on(6, 'list'), 1.0, ease.draw);
  back(route, voice.on(6, 'list'), 0.5);
  const signal = ch('signal');
  go(signal, voice.on(6, 'call') - 0.3, 1.4, ease.linear);
  const noErr = ch('noErr');
  go(noErr, voice.on(6, 'nothing'), 0.5);
  const missing = ch('missing');
  go(missing, voice.on(6, 'missing'), 0.6);
  const swOut = ch('swOut');
  go(swOut, voice.end(6) + 0.4, 0.6, ease.move);

  // line 7: verdict monitor; 10 of 21 didn't compile; one corner fixed, one still open
  const stamp = ch('stamp');
  go(stamp, voice.on(7, 'verdict'), 0.5, ease.pop);
  const tray = ch('tray');
  go(tray, voice.on(7, '21'), 0.6);
  const red = ch('red');
  go(red, voice.on(7, '10'), 0.6, ease.linear);
  const green = ch('green');
  go(green, voice.on(7, 'rest'), 0.6, ease.linear);
  const patch = ch('patch');
  go(patch, voice.on(7, 'fixed'), 0.6);
  const crack = ch('crack');
  go(crack, voice.on(7, 'others'), 0.6, ease.draw);
  const trayOut = ch('trayOut');
  go(trayOut, voice.end(7) + 0.3, 0.6, ease.move);

  // line 8: advice: self-contained, from source; wait if you need prebuilt libraries or quick edits
  const advice = ch('advice');
  go(advice, voice.on(8, 'self'), 0.6);
  const editCell = ch('editCell');
  go(editCell, voice.at(8) + 0.4, 0.5);
  const libDim = ch('libDim');
  go(libDim, voice.on(8, 'prebuilt'), 0.5, ease.move);
  const cellDim = ch('cellDim');
  go(cellDim, voice.on(8, 'quick'), 0.5, ease.move);
  back(advice, voice.end(8) + 0.3, 0.5);

  // line 9: the three costs light; the pipeline's walls show once and fade
  const cost1 = ch('cost1');
  go(cost1, voice.on(9, 'prebuilt'), 0.5);
  back(libDim, voice.on(9, 'prebuilt'), 0.5);
  const cost2 = ch('cost2');
  go(cost2, voice.on(9, 'fast'), 0.5);
  back(cellDim, voice.on(9, 'fast'), 0.5);
  const cost3 = ch('cost3');
  go(cost3, voice.on(9, 'walls'), 0.6);
  const full = ch('full');
  go(full, voice.on(9, 'pipeline'), 0.8);
  const walls = ch('walls');
  go(walls, voice.on(9, 'kept'), 0.5);
  const wallsOut = ch('wallsOut');
  go(wallsOut, voice.on(9, 'kept') + 0.9, 0.7, ease.move);

  return {
    tl,
    clock,
    libIn,
    bounce,
    libLbl,
    srcIn,
    omp,
    blas,
    strike,
    extraOut,
    game,
    flash,
    ftlcNum,
    clangIn,
    clangFill,
    clangNum,
    editCtx,
    edit,
    clangOne,
    msNum,
    redo,
    editOut,
    sheets,
    cord,
    stain,
    bOut,
    fine,
    bBack,
    stain2,
    fail,
    sysHdr,
    sheetsOut,
    ptrLbl,
    thread,
    sw,
    route,
    list,
    signal,
    noErr,
    missing,
    swOut,
    stamp,
    tray,
    red,
    green,
    patch,
    crack,
    trayOut,
    advice,
    editCell,
    libDim,
    cellDim,
    cost1,
    cost2,
    cost3,
    full,
    walls,
    wallsOut,
  };
}
const scene = buildScene();

/** A source sheet whose code marks can be stained violet from one side. */
function FileSheet({
  x,
  y,
  seed,
  o,
  stain,
  from,
  id,
}: {
  x: number;
  y: number;
  seed: number;
  o: number;
  stain: number;
  from: 'left' | 'right';
  id: string;
}) {
  if (o <= 0.01) return null;
  const marks = codeLines(seed, 8);
  const x0 = x - SHEET_W / 2;
  const y0 = y - SHEET_H / 2;
  return (
    <g opacity={o}>
      <Sheet cx={x} cy={y} w={SHEET_W} h={SHEET_H} lines={8} seed={seed} ink={0} glow={0.7} id={id} />
      {marks.map((m, i) => {
        const mx = x0 + m.x * SHEET_W;
        const mid = (mx + m.w * SHEET_W * 0.5 - x0) / SHEET_W; // 0 left … 1 right
        const reach = from === 'right' ? mid : 1 - mid;
        const hit = stain > 0 && reach > 1 - stain * 0.8 && i % 3 !== 1;
        return (
          <rect
            key={i}
            x={mx + (hit ? 3 : 0)}
            y={y0 + SHEET_H * 0.14 + i * ((SHEET_H * 0.76) / 8)}
            width={m.w * SHEET_W * (hit ? 0.7 : 1)}
            height={6}
            rx={3}
            fill={hit ? C.stain : C.sheet}
            opacity={0.9}
          />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const t = g(scene.clock);
  const full = g(scene.full);
  const v: View = { cx: VOL.x, cy: VOL.y, s: VOL.s, yaw: volYaw(t + 80), pitch: PITCH };

  // ----- cells -----
  const flash = g(scene.flash);
  const redo = g(scene.redo);
  const editU = g(scene.edit) * (1 - g(scene.editOut));
  const sheetsO = g(scene.sheets) * (1 - g(scene.sheetsOut));
  const missing = g(scene.missing) * (1 - g(scene.swOut));
  const editCell = g(scene.editCell);
  const cellDim = g(scene.cellDim);
  const dimAll = 1 - 0.55 * sheetsO;
  const flashW = flash > 0 && flash < 1 ? Math.sin(flash * Math.PI) : 0;
  const look = (i: number): CellLook | null => {
    if (i === EDGE && (editU > 0.05 || editCell > 0.05)) return null;
    if (i === MISSING && missing > 0) return { c: C.amber, o: 0.8, hollow: true };
    if (redo > 0 && redo < 1) {
      const d = redo * 1.3 - SWEEP[i];
      if (d > 0 && d < 0.3) return { c: C.amber, o: 0.7, hollow: true };
      if (d >= 0.3 && d < 0.45) return { c: '#ffffff', o: 1 };
    }
    if (flashW > 0.3) return { c: '#ffffff', o: 0.95 * dimAll };
    return { c: C.cell, o: 0.85 * dimAll };
  };

  // ----- the prebuilt library outside -----
  const libIn = g(scene.libIn);
  const bounce = g(scene.bounce);
  const libX = bounce > 0 ? lerp(LIB_IMPACT, LIB.x, bounce) : lerp(1330, LIB_IMPACT, libIn);
  const libO = clamp01(libIn * 4);
  const libDim = g(scene.libDim);
  const cost1 = g(scene.cost1);

  const [ex, ey] = cellScreen(v, EDGE);
  const [px, py] = cellScreen(v, PTR);

  const walls = g(scene.walls) * (1 - g(scene.wallsOut));

  return (
    <g>
      <CastDefs id={ID} />

      {/* ===== the volume ===== */}
      <VolumeShell v={v} id={ID} layer="back" bright={0.8 + 0.4 * full} />
      <Cells v={v} look={look} />
      <VolumeShell v={v} id={ID} layer="front" bright={(0.75 + 0.35 * full) * (1 - 0.3 * sheetsO)} />

      {/* the impact ring where the library strikes */}
      {bounce > 0 && bounce < 1 && (
        <g>
          <circle cx={LIB_IMPACT - LIB.w / 2} cy={LIB.y} r={10 + 70 * bounce} fill="none" stroke={C.amberHi} strokeWidth={3 * (1 - bounce)} opacity={1 - bounce} />
          <circle cx={LIB_IMPACT - LIB.w / 2} cy={LIB.y} r={6 + 36 * bounce} fill="none" stroke="#ffffff" strokeWidth={2 * (1 - bounce)} opacity={1 - bounce} />
        </g>
      )}

      {/* ===== line 0: the sealed library; source goes in ===== */}
      <g opacity={libO * (1 - 0.6 * libDim)}>
        {cost1 > 0 && <rect x={LIB.x - LIB.w / 2 - 12} y={LIB.y - LIB.h / 2 - 22} width={LIB.w + 36} height={LIB.h + 34} rx={12} fill={C.trouble} opacity={0.1 * cost1} />}
        <Slab cx={libX} cy={LIB.y} w={LIB.w} h={LIB.h} d={14} id={ID} edge={cost1 > 0.5 ? '#e6b8c0' : C.blockEdge} />
      </g>
      <Label x={libX} y={LIB.y + 9} text="prebuilt" size={26} color="#e6e9ee" o={libO * (1 - 0.6 * libDim)} />
      <Label
        x={LIB.x + 7}
        y={lerp(LIB.y - 62, EXTRA[0].y - 58, smooth(g(scene.omp)))}
        text="can't go in"
        size={30}
        color={C.trouble}
        o={g(scene.libLbl)}
      />
      <Label x={LIB.x + 7} y={LIB.y - 64} text="no prebuilt libraries" size={30} color="#ffd1d8" o={cost1} />
      {(() => {
        const u = g(scene.srcIn);
        if (u <= 0 || u >= 1) return null;
        const p = smooth(u);
        return (
          <g>
            <Sheet cx={lerp(150, VOL.x, p)} cy={VOL.y} w={lerp(96, 30, p)} h={lerp(120, 38, p)} lines={7} seed={12} o={clamp01(u * 5) * (1 - seg(u, 0.75, 1))} glow={0.6} id={ID} />
            <Label x={150} y={VOL.y - 84} text="source" size={28} color={C.sheet} o={1 - seg(u, 0.2, 0.5)} />
          </g>
        );
      })()}

      {/* ===== line 1: OpenMP, OpenBLAS ===== */}
      {EXTRA.map((e, k) => {
        const u = g(k === 0 ? scene.omp : scene.blas);
        const o = clamp01(u * 2) * (1 - g(scene.extraOut));
        if (o <= 0.01) return null;
        return (
          <g key={k} opacity={o} transform={`translate(${(1 - smooth(u)) * 220},0)`}>
            <Slab cx={LIB.x} cy={e.y} w={LIB.w} h={LIB.h} d={14} id={ID} />
            <Label x={LIB.x} y={e.y + 10} text={e.name} size={28} color="#e6e9ee" />
          </g>
        );
      })}
      {g(scene.strike) > 0 && g(scene.extraOut) < 1 && (
        <line
          x1={LIB.x - 110}
          y1={EXTRA[0].y - 50}
          x2={lerp(LIB.x - 110, LIB.x + 120, g(scene.strike))}
          y2={lerp(EXTRA[0].y - 50, EXTRA[1].y + 50, g(scene.strike))}
          stroke={C.trouble}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={1 - g(scene.extraOut)}
        />
      )}

      {/* ===== line 2: full builds; one edit ===== */}
      {(() => {
        const o = g(scene.clangIn) * (1 - g(scene.editOut));
        if (o <= 0.01) return null;
        const fill = g(scene.clangFill);
        const one = g(scene.clangOne);
        return (
          <g opacity={o}>
            {Array.from({ length: CLANG.rows }, (_, k) => {
              const y = CLANG.top + k * CLANG.step;
              // after the edit only one block is built again; the rest are left as they were
              const filled = g(scene.editCtx) < 0.5 && fill * CLANG.rows > CLANG.rows - 1 - k;
              const isOne = k === 2 && one > 0;
              return (
                <rect
                  key={k}
                  x={CLANG.x - CLANG.w / 2}
                  y={y}
                  width={CLANG.w}
                  height={CLANG.h}
                  rx={4}
                  fill={isOne ? '#ffffff' : filled ? '#8b93a3' : 'none'}
                  fillOpacity={isOne ? Math.min(1, one * 2) : 0.9}
                  stroke={C.ghost}
                  strokeWidth={1.5}
                  strokeDasharray={filled ? undefined : '5 4'}
                />
              );
            })}
            <Label x={CLANG.x} y={CLANG.top - 24} text="Clang" size={30} color="#d5dae2" />
          </g>
        );
      })()}
      <Label x={CLANG.x} y={CLANG.top + CLANG.rows * CLANG.step + 56} text="20 s" size={56} weight={700} color="#e6e9ee" o={g(scene.clangNum)} />
      <Label x={CLANG.x} y={CLANG.top + CLANG.rows * CLANG.step + 56} text="400 ms" size={56} weight={700} color="#e6e9ee" o={g(scene.msNum) * (1 - g(scene.editOut))} />
      <Label x={VOL.x + 200} y={150} text="about 1 s" size={48} anchor="start" weight={700} color={C.amber} o={g(scene.ftlcNum)} />
      <Label x={VOL.x} y={72} text="one user's legacy game code" size={28} color={C.muted} o={g(scene.game) * (1 - g(scene.editCtx))} />
      <Label x={VOL.x} y={72} text="after one edit" size={32} color="#ffffff" o={g(scene.editCtx) * (1 - g(scene.editOut))} />
      <Label x={VOL.x + 200} y={150} text="all of it, again" size={32} anchor="start" color={C.amber} o={g(scene.redo) > 0 ? clamp01(g(scene.redo) * 3) * (1 - g(scene.editOut)) : 0} />

      {/* the edited cell (line 2), and again as a cost (lines 8–9) */}
      {(editU > 0.05 || editCell > 0.05) && (
        <OneCell
          v={v}
          x={ex}
          y={ey}
          k={1.6}
          c="#ffffff"
          halo={Math.max(editU, editCell * (1 - 0.7 * cellDim))}
          o={Math.max(editU, editCell * (1 - 0.6 * cellDim))}
          id={ID}
        />
      )}

      {/* ===== lines 3–4: two files, one parser, a stain ===== */}
      {sheetsO > 0.01 && (() => {
        const bAway = smooth(g(scene.bOut)) * (1 - smooth(g(scene.bBack)));
        const bx = lerp(SHEET_B.x, 980, bAway);
        const st = g(scene.stain);
        const st2 = g(scene.stain2);
        const stainU = Math.max(st, st2);
        const cord = g(scene.cord);
        const fine = g(scene.fine);
        const fail = g(scene.fail);
        return (
          <g opacity={sheetsO}>
            {cord > 0 && (
              <g>
                <path
                  d={`M${SHEET_A.x + SHEET_W / 2},${SHEET_A.y - 30} Q${(SHEET_A.x + bx) / 2},${SHEET_A.y - 92} ${bx - SHEET_W / 2},${SHEET_A.y - 30}`}
                  fill="none"
                  stroke={C.amberHi}
                  strokeWidth={3}
                  strokeDasharray={`${220 * cord} 400`}
                />
                <circle cx={(SHEET_A.x + bx) / 2} cy={SHEET_A.y - 61} r={9} fill={C.amber} opacity={cord} />
              </g>
            )}
            <FileSheet x={SHEET_A.x} y={SHEET_A.y} seed={51} o={1} stain={stainU} from="right" id={ID} />
            <FileSheet x={bx} y={SHEET_B.y} seed={52} o={1 - 0.6 * bAway} stain={0} from="left" id={ID} />
            {stainU > 0.01 && (
              <Stain cx={lerp(bx - SHEET_W / 2, SHEET_A.x + 10, stainU * 0.6)} cy={SHEET_A.y - 10} rx={40 + 60 * stainU} ry={60 + 30 * stainU} o={stainU} id={ID} />
            )}
            {/* B's header corner */}
            <rect x={bx + SHEET_W / 2 - 30} y={SHEET_B.y - SHEET_H / 2 + 4} width={26} height={20} rx={3} fill="none" stroke={C.stain} strokeWidth={2} opacity={g(scene.sysHdr)} />
            <Label x={bx + 60} y={SHEET_B.y - SHEET_H / 2 - 10} text="system header" size={24} anchor="start" color={C.stain} o={g(scene.sysHdr)} />
            {/* fine alone, then an error */}
            {fine > 0.01 && (
              <path
                d={`M${SHEET_A.x - 18},${SHEET_A.y + 92} l12,12 l24,-26`}
                fill="none"
                stroke={C.core}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={fine}
              />
            )}
            {fail > 0.01 && (
              <g opacity={clamp01(fail)} transform={`translate(${SHEET_A.x},${SHEET_A.y + 98}) scale(${lerp(0.6, 1, clamp01(fail))})`}>
                <circle r={18} fill={C.trouble} />
                <path d="M-7,-7 L7,7 M7,-7 L-7,7" stroke="#2a0a10" strokeWidth={4} strokeLinecap="round" />
              </g>
            )}
            <Label x={SHEET_A.x - 90} y={SHEET_A.y + 108} text="alone: fine" size={24} anchor="end" color={C.core} o={fine} />
            <Label x={SHEET_A.x - 90} y={SHEET_A.y + 108} text="fails" size={26} anchor="end" color={C.trouble} o={fail} />
          </g>
        );
      })()}
      <Label x={VOL.x} y={72} text="one parser, shared" size={30} color={C.amberHi} o={g(scene.cord) * (1 - g(scene.bOut))} />
      <Label x={VOL.x} y={72} text="two files, one stain" size={30} color={C.stain} o={g(scene.stain2) * (1 - g(scene.sheetsOut))} />

      {/* ===== lines 5–6: a function pointer and its dispatcher ===== */}
      {(() => {
        const th = g(scene.thread);
        const swU = g(scene.sw);
        const out = g(scene.swOut);
        if (th <= 0 || out >= 1) return null;
        const badge = { x: lerp(px - 150, SWITCH.x + SWITCH.w / 2 + 40, smooth(swU)), y: lerp(py - 40, caseY(2), smooth(swU)) };
        const route = g(scene.route);
        const list = g(scene.list);
        const sig = g(scene.signal);
        const [tx, ty] = cellScreen(v, TARGET_OF_7);
        const portX = SWITCH.x + SWITCH.w / 2;
        return (
          <g opacity={1 - out}>
            {/* the pointer's thread */}
            <path d={`M${px},${py} L${lerp(px, badge.x, th)},${lerp(py, badge.y, th)}`} stroke={C.cell} strokeWidth={2} />
            <OneCell v={v} x={px} y={py} k={1.6} id={ID} />
            {th > 0.6 && (
              <g opacity={seg(th, 0.6, 1)}>
                <rect x={badge.x - 22} y={badge.y - 20} width={44} height={40} rx={8} fill="#1d1708" stroke={C.amber} strokeWidth={2} />
                <Label x={badge.x} y={badge.y + 11} text="7" size={30} weight={700} color={C.amberHi} />
              </g>
            )}
            {/* the dispatcher: a switchboard of cases */}
            {swU > 0.01 && (
              <g opacity={swU}>
                <rect x={SWITCH.x - SWITCH.w / 2} y={SWITCH.y - SWITCH.h / 2} width={SWITCH.w} height={SWITCH.h} rx={14} fill="#1a1408" stroke={C.amber} strokeWidth={2.5} />
                {CASES.map((c, k) => (
                  <g key={k}>
                    <Label x={SWITCH.x - 30} y={caseY(k) + 9} text={c} size={26} weight={700} color={k === 2 && route > 0 ? '#ffffff' : C.amberHi} mono />
                    <circle cx={portX - 18} cy={caseY(k)} r={6} fill={k === 2 && route > 0 ? '#ffffff' : C.amber} />
                  </g>
                ))}
                <Label x={SWITCH.x} y={SWITCH.y - SWITCH.h / 2 - 18} text="dispatcher" size={30} color={C.amber} />
              </g>
            )}
            {/* line 5: case 7 routes to its cell */}
            {route > 0 && (
              <g>
                <path d={`M${portX - 18},${caseY(2)} L${lerp(portX - 18, tx, route)},${lerp(caseY(2), ty, route)}`} stroke="#ffffff" strokeWidth={3} />
                {route >= 1 && <OneCell v={v} x={tx} y={ty} k={1.5} c="#ffffff" halo={1} id={ID} />}
              </g>
            )}
            {/* line 6: the list of possible targets */}
            {list > 0 &&
              TARGETS.map((ti, k) => {
                const [x2, y2] = cellScreen(v, ti);
                const row = [0, 2, 3, 1][k];
                const u = clamp01(list * 1.5 - k * 0.15);
                return (
                  <path
                    key={k}
                    d={`M${portX - 18},${caseY(row)} L${lerp(portX - 18, x2, u)},${lerp(caseY(row), y2, u)}`}
                    stroke={C.amber}
                    strokeOpacity={0.7}
                    strokeWidth={2}
                  />
                );
              })}
            {/* a call arrives on the last case, which has nothing behind it, and fades */}
            {sig > 0 && sig < 1 && (() => {
              const a = seg(sig, 0, 0.6);
              const x = lerp(badge.x + 30, portX - 18, a);
              const y = lerp(badge.y + 60, caseY(4), a);
              const o = sig < 0.6 ? 1 : 1 - seg(sig, 0.6, 1);
              return (
                <g opacity={o}>
                  <circle cx={x} cy={y} r={14} fill={`url(#${ID}-white)`} />
                  <circle cx={x} cy={y} r={6} fill="#ffffff" />
                </g>
              );
            })()}
            <Label x={SWITCH.x} y={SWITCH.y + SWITCH.h / 2 + 40} text="no error message" size={26} color={C.trouble} o={g(scene.noErr)} />
          </g>
        );
      })()}
      <Label x={px - 240} y={py - 92} text="function pointer" size={30} color={C.cell} o={g(scene.ptrLbl) * (1 - g(scene.sw))} />
      <Label x={px - 235} y={py + 26} text="an example number" size={24} color={C.muted} o={seg(g(scene.thread), 0.6, 1) * (1 - g(scene.sw))} />
      <Label x={VOL.x} y={72} text="function pointer → dispatcher" size={30} color={C.cell} o={g(scene.sw) * (1 - g(scene.list))} />
      {missing > 0.01 && (() => {
        const [mx, my] = cellScreen(v, MISSING);
        return (
          <g opacity={missing}>
            <circle cx={mx} cy={my} r={20} fill="none" stroke={C.trouble} strokeWidth={2} strokeDasharray="4 4" />
            <line x1={mx - 16} y1={my - 14} x2={mx - 60} y2={my - 92} stroke={C.trouble} strokeWidth={1.5} />
            <rect x={mx - 160} y={my - 126} width={200} height={38} rx={8} fill="#0b0d12" opacity={0.85} />
            <Label x={mx - 60} y={my - 98} text="not on the list" size={24} anchor="middle" color={C.trouble} />
          </g>
        );
      })()}

      {/* ===== line 7: verdict and tests ===== */}
      {(() => {
        const o = g(scene.tray) * (1 - g(scene.trayOut));
        if (o <= 0.01) return null;
        const red = g(scene.red);
        const green = g(scene.green);
        let failK = 0;
        let passK = 0;
        return (
          <g opacity={o}>
            {Array.from({ length: 21 }, (_, i) => {
              const cx = TRAY.x + (i % TRAY.cols) * (TRAY.size + TRAY.gap);
              const cy = TRAY.y + Math.floor(i / TRAY.cols) * (TRAY.size + TRAY.gap);
              const failed = FAILED.has(i);
              const k = failed ? failK++ : passK++;
              const shown = failed ? red * 10 > k : green * 11 > k;
              return (
                <rect
                  key={i}
                  x={cx}
                  y={cy}
                  width={TRAY.size}
                  height={TRAY.size}
                  rx={6}
                  fill={shown && !failed ? C.core : 'none'}
                  fillOpacity={0.85}
                  stroke={shown ? (failed ? C.trouble : C.core) : '#5d6574'}
                  strokeWidth={shown && failed ? 3 : 1.5}
                />
              );
            })}
            <Label x={TRAY.x + 136} y={TRAY.y - 26} text="21 test programs" size={26} color="#d5dae2" />
            <Label x={TRAY.x + 136} y={TRAY.y + 160} text="10 of 21" size={44} weight={700} color={C.trouble} o={red} />
            <Label x={TRAY.x + 136} y={TRAY.y + 198} text="didn't compile" size={28} color={C.trouble} o={red} />
          </g>
        );
      })()}
      {(() => {
        const st = g(scene.stamp) * (1 - g(scene.trayOut));
        if (st <= 0.01) return null;
        const k = lerp(1.4, 1, clamp01(g(scene.stamp)));
        return (
          <g opacity={clamp01(st)} transform={`translate(${VOL.x + 250},${150}) rotate(-9) scale(${k})`}>
            <rect x={-150} y={-34} width={300} height={60} rx={8} fill="none" stroke="#ffffff" strokeWidth={3} />
            <Label x={0} y={8} text="verdict: monitor" size={32} weight={800} color="#ffffff" />
          </g>
        );
      })()}
      {(() => {
        const o = 1 - g(scene.trayOut);
        const pa = g(scene.patch) * o;
        const cr = g(scene.crack) * o;
        if (pa <= 0.01 && cr <= 0.01) return null;
        // a lower corner on the right edge: patched; an upper corner on the left edge: still cracked
        const corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x, z] as const));
        const lows = corners.map(([x, z]) => proj(v, x, -1, z));
        const highs = corners.map(([x, z]) => proj(v, x, 1, z));
        const c1 = lows.reduce((a, b) => (b[0] > a[0] ? b : a));
        const c2 = highs.reduce((a, b) => (b[0] < a[0] ? b : a));
        const crackD = `M${c2[0]},${c2[1]} l18,20 l-8,16 l22,18 l-4,20 l16,14`;
        return (
          <g>
            {pa > 0.01 && (
              <g opacity={pa}>
                <circle cx={c1[0]} cy={c1[1]} r={30} fill={C.amber} opacity={0.35} />
                <circle cx={c1[0]} cy={c1[1]} r={14} fill={C.amberHi} />
                <Label x={c1[0] + 34} y={c1[1] + 40} text="fixed" size={28} anchor="start" color={C.core} />
              </g>
            )}
            {cr > 0.01 && (
              <g>
                <path d={crackD} fill="none" stroke={C.trouble} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${130 * cr} 260`} />
                <Label x={c2[0] - 12} y={c2[1] - 14} text="open" size={28} anchor="end" color={C.trouble} o={cr} />
              </g>
            )}
          </g>
        );
      })()}

      {/* ===== lines 8–9: advice, and the three costs ===== */}
      <Label x={VOL.x} y={72} text="self-contained, from source" size={32} color={C.sheet} o={g(scene.advice)} />
      {(() => {
        const a = g(scene.advice);
        if (a <= 0.01) return null;
        // the files inside are all source
        const spots: [number, number, number][] = [
          [-0.45, 0.35, 0.5],
          [0.4, 0.4, 0.2],
          [-0.2, -0.35, 0.6],
          [0.45, -0.3, -0.2],
        ];
        return (
          <g opacity={a}>
            {spots.map((sp, k) => {
              const [x, y] = proj(v, sp[0], sp[1], sp[2]);
              return <Sheet key={k} cx={x} cy={y} w={46} h={58} lines={5} seed={70 + k} glow={0.4} id={ID} />;
            })}
          </g>
        );
      })()}
      {(() => {
        const c3 = g(scene.cost3);
        if (c3 <= 0.01) return null;
        const A = proj(v, -0.35, 0.25, 0.6);
        const B = proj(v, 0.35, 0.25, 0.6);
        return (
          <g opacity={c3}>
            <Sheet cx={A[0]} cy={A[1]} w={58} h={74} lines={6} seed={51} glow={0.5} id={ID} />
            <Sheet cx={B[0]} cy={B[1]} w={58} h={74} lines={6} seed={52} glow={0.5} id={ID} />
            <Stain cx={(A[0] + B[0]) / 2} cy={(A[1] + B[1]) / 2} rx={44} ry={54} o={0.9} id={ID} />
            <line x1={VOL.x} y1={96} x2={(A[0] + B[0]) / 2} y2={A[1] - 44} stroke={C.stain} strokeWidth={1.5} />
          </g>
        );
      })()}
      <Label x={VOL.x} y={80} text="no walls between files" size={30} color="#d8c4ff" o={g(scene.cost3)} />
      {g(scene.cost2) > 0.01 && (
        <g opacity={g(scene.cost2)}>
          <line x1={ex - 16} y1={ey - 10} x2={ex - 80} y2={ey - 70} stroke="#ffffff" strokeWidth={1.5} />
        </g>
      )}
      <Label x={ex - 90} y={ey - 80} text="no fast rebuilds" size={30} anchor="end" color="#ffffff" o={g(scene.cost2)} />

      {/* the old way's walls, once */}
      {walls > 0.01 && (
        <g opacity={walls * 0.8}>
          {[
            [VOL.x - 330, 150],
            [VOL.x - 330, 360],
            [VOL.x + 220, 360],
            [VOL.x + 220, 150],
          ].map(([x, y], k) => (
            <g key={k}>
              <rect x={x} y={y} width={110} height={130} rx={10} fill="none" stroke={C.ghost} strokeWidth={2} strokeDasharray="7 5" />
              <CodeStrip x={x + 20} y={y + 58} w={70} h={8} seed={k + 1} color="#6b7280" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
