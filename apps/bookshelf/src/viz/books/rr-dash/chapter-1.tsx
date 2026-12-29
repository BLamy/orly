// rr-dash: Time Travel on a Stream, chapter 1: a sealed recording folder opens into seven addressable lanes
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CastDefs,
  Check,
  Cross,
  FilmStrip,
  Folder,
  Glow,
  HitChip,
  LANES,
  Lane,
  MUTED,
  Pill,
  Pin,
  RED,
  Sheet,
  TEALL,
  TEXT,
  Txt,
  bump,
  clamp01,
  lerp,
  mono,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'rr-dash-1';
const on = voice.on;

const t = {
  whole: on(0, 'whole'),
  program: on(0, 'as long as'),
  cpu: on(0, 'CPU'),
  folder: on(0, 'folder'),
  rr: on(0, 'rr'),
  l1: voice.at(1),
  howOften: on(1, 'how often'),
  address: on(1, 'address'),
  l2: voice.at(2),
  flattened: on(2, 'flattened'),
  files: on(2, 'files'),
  names: [on(2, 'sources'), on(2, 'per line'), on(2, 'first hit'), on(2, 'system call'), on(2, 'full line'), on(2, 'sampled')],
  l3: voice.at(3),
  upload: on(3, 'upload script'),
  message: on(3, 'message by message'),
  appendOnly: on(3, 'append-only'),
  sidecar: on(3, 'sidecar'),
  l4: voice.at(4),
  flash: [on(4, 'sources land'), on(4, 'hit counts'), on(4, 'first hit'), on(4, 'events on')],
  record: on(4, 'one small'),
  l5: voice.at(5),
  long: on(5, 'run long'),
  chunks: on(5, 'travels'),
  flatten: on(5, 'flatten'),
  oneSeq: on(5, 'one sequence'),
  l6: voice.at(6),
  refuses: on(6, 'refuses'),
  copied: on(6, 'copied'),
  blob: on(6, 'blob'),
  keyed: on(6, 'keyed'),
  l7: voice.at(7),
  single: on(7, 'single'),
  fields: [on(7, 'id'), on(7, 'title'), on(7, 'command'), on(7, 'counts')],
  knows: on(7, 'dashboard'),
  l8: voice.at(8),
  webapp: on(8, 'web app'),
  reads: on(8, 'reads'),
  every: on(8, 'every request'),
  nodb: on(8, 'no relational'),
  nomig: on(8, 'no migrations'),
  areDb: on(8, 'streams are'),
  l9: voice.at(9),
  still: on(9, 'still on disk'),
  addressable: on(9, 'addressable'),
  next: on(9, 'next'),
  end: voice.duration,
};

// ── geometry, worked out once ──────────────────────────────────────────────
type Box = { x: number; y: number; w: number; h: number };
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
function chain(T: number, base: Box, steps: [number, number, Box][]): Box {
  let p = base;
  for (const [at, dur, q] of steps) p = lerpBox(p, q, win(T, at, dur, ease.move));
  return p;
}

const F_SEALED: Box = { x: 640, y: 262, w: 540, h: 330 };
const F_SMALL: Box = { x: 640, y: 245, w: 430, h: 262 };
const F_OPEN: Box = { x: 400, y: 300, w: 500, h: 320 };
const F_CORNER: Box = { x: 190, y: 552, w: 270, h: 84 };
const F_CENTER: Box = { x: 380, y: 300, w: 460, h: 300 };
const F_LEFT: Box = { x: 195, y: 232, w: 270, h: 170 };

const DATA = LANES.slice(1);
const SHEET_FAN_X = 900;
const SHEET_COL_X = 180;
const SHEET_W = 300;
const SHEET_COL_W = 240;
const rowSix = (i: number) => 165 + 58 * i;
const rowSeven = (i: number) => 178 + 56 * i; // data lanes once the index sits on top
const INDEX_Y = 120;

const STRIP_Y = 480;
const LT_Y = 300; // the line trace, enlarged
const BLOCKS = 11;
const BLOCK_W = 84;
const BLOCK_GAP = 14;
const rand = mulberry32(7);
const TRACE_MARKS = Array.from({ length: 140 }, () => 0.25 + rand() * 0.75);

const WIN: Box = { x: 1052, y: 250, w: 320, h: 260 };
const VAULT_C: Box = { x: 930, y: 300, w: 360, h: 230 };
const VAULT_L: Box = { x: 195, y: 420, w: 230, h: 120 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Vault({ b, T, opacity }: { b: Box; T: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  const { x, y, w, h } = b;
  const r = Math.min(w, h) * 0.28;
  const dial = T * 12;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + h / 2 + 6} rx={w * 0.5} ry={10} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill="#2a3446" stroke="#8796ad" strokeWidth={2} />
      <rect x={x - w / 2 + 12} y={y - h / 2 + 12} width={w - 24} height={h - 24} rx={12} fill="#1b2231" stroke="#56637a" strokeWidth={1.5} />
      <g transform={`translate(${x + w * 0.24},${y}) rotate(${dial})`}>
        <circle r={r} fill="#323d52" stroke="#a9b6cb" strokeWidth={2.5} />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <line key={a} x1={0} y1={0} x2={r * 0.85 * Math.cos((a * Math.PI) / 180)} y2={r * 0.85 * Math.sin((a * Math.PI) / 180)} stroke="#a9b6cb" strokeWidth={3} strokeLinecap="round" />
        ))}
        <circle r={r * 0.22} fill="#a9b6cb" />
      </g>
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── the folder ──
  const fb = chain(T, F_SEALED, [
    [t.l1 + 0.4, 1.2, F_SMALL],
    [t.flattened, 1.0, F_OPEN],
    [t.upload, 1.0, F_CORNER],
    [t.l6, 1.1, F_CENTER],
    [t.l7, 1.1, F_LEFT],
  ]);
  const fOpen = Math.max(0, win(T, t.flattened, 0.8, ease.move) - win(T, t.upload, 0.8)) + 0.55 * span(T, t.l6 + 0.3, t.l7, 0.8, 0.8);
  const fIn = win(T, 0, 0.5);

  // ── film strip of the whole execution ──
  const stripReveal = win(T, t.whole, 1.4, ease.draw);
  const into = win(T, t.flattened - 0.1, 0.9, ease.move); // the strip folds into the folder
  const stripOp = 1 - win(T, t.flattened + 0.5, 0.4, ease.move);
  const stripX0 = lerp(60, F_OPEN.x - 120, into);
  const stripX1 = lerp(1220, F_OPEN.x + 120, into);
  const stripY = lerp(STRIP_Y, F_OPEN.y, into);
  const playX = lerp(60, 1220, clamp01((T - t.rr) / 3.2));
  const playOn = T > t.rr && T < t.rr + 3.4 ? 1 : 0;

  // ── line 0 tags and the rr replay button ──
  const tagP = span(T, t.program, t.l1 + 1.0, 0.5, 0.6);
  const tagC = span(T, t.cpu, t.l1 + 1.0, 0.5, 0.6);
  const rrP = span(T, t.folder, t.l1 + 1.0, 0.5, 0.6);

  // ── line 1 questions ──
  const qL = span(T, t.howOften, t.l2 + 0.1, 0.5, 0.6);
  const qR = span(T, t.address, t.l2 + 0.1, 0.5, 0.6);
  const pinDrop = win(T, t.address, 0.6, ease.pop);

  // ── sheets ──
  const sheetsGone = win(T, t.flash[3] + 0.9, 0.8, ease.move); // fold back into the folder
  const sheetsToCol = win(T, t.upload, 1.0, ease.move);
  const landed = t.names.filter((n) => T >= n + 0.35).length;

  // ── lanes ──
  const lanesIn = win(T, t.upload + 0.3, 1.0, ease.draw); // rails grow
  const seven = win(T, t.l7 + 0.2, 1.0, ease.move);
  const lanesOut6 = win(T, t.l6 - 0.1, 0.6, ease.move); // all leave for the vault
  const lanesBack = win(T, t.l7 + 0.2, 1.0, ease.move);
  const focusLT = span(T, t.l5 + 0.1, t.l6 - 0.4, 0.7, 0.6); // the line trace takes the stage
  const otherOp = (1 - focusLT) * (1 - lanesOut6 + lanesBack * lanesOut6);
  const lanesX0 = lerp(lerp(316, 60, win(T, t.l5 - 0.4, 0.8, ease.move)), 370, lanesBack);
  const lanesX1 = lerp(lerp(1220, 860, win(T, t.webapp - 0.2, 1.0, ease.move)), 1225, win(T, t.l9 + 0.6, 1.0, ease.move));
  const dimIdx = span(T, t.knows, t.l8, 0.5, 0.6); // others dim while the index pulses
  const fillOf = (i: number) => Math.max(0, (T - t.message - i * 0.35) * 1.7) + 2 * win(T, t.flash[i] ?? 999, 0.8);
  const fromX = T < t.l5 ? SHEET_COL_X + SHEET_COL_W / 2 : undefined;
  const flashOf = (i: number) => bump(T, t.flash[i] ?? -9, 0.9);
  // sweeps of the web app's reads
  const sweeps = [t.reads, t.every + 0.3];
  const sweepY = (k: number) => lerp(INDEX_Y - 30, rowSeven(5) + 30, clamp01((T - sweeps[k]) / 1.1));
  const sweepOn = (k: number) => (T > sweeps[k] && T < sweeps[k] + 1.1 ? 1 : 0);
  const tilt = win(T, t.next, 1.3, ease.move);
  const glowAll = win(T, t.addressable, 0.6) * (0.6 + 0.4 * Math.sin(T * 2.2));

  const laneEls: ReactNode[] = [];
  DATA.forEach((L, i) => {
    const isLT = L.key === 'linetrace';
    const y = lerp(rowSix(i), rowSeven(i), seven);
    const op = isLT ? Math.max(otherOp, 0) : otherOp;
    if (isLT && focusLT > 0.001) return; // drawn separately while enlarged
    const reveal = lanesIn;
    const x1 = lerp(lanesX0 + 170, lanesX1, reveal);
    const sweepFlash = Math.max(...[0, 1].map((k) => (sweepOn(k) ? Math.max(0, 1 - Math.abs(sweepY(k) - y) / 40) : 0)));
    const lit = lerp(1, 0.45, dimIdx) * lerp(1, 0.55, span(T, t.l7 + 0.2, t.l7 + 1.2, 0.3, 0.3) * 0);
    laneEls.push(
      <Lane
        key={L.key}
        k={L.key}
        x0={lanesX0}
        x1={x1}
        y={y}
        h={lerp(40, 38, seven)}
        fill={fillOf(i)}
        from={fromX}
        opacity={op * win(T, t.upload + 0.3, 0.5)}
        lit={lit}
        flash={Math.max(flashOf(i), sweepFlash, glowAll * 0.5, bump(T, t.next + 0.15 * (i + 1), 0.8))}
        nameW={lerp(168, 150, lanesBack)}
      />,
    );
  });

  // index lane
  const idxIn = win(T, t.l7 + 0.4, 0.9, ease.move);
  const idxY = lerp(40, INDEX_Y, idxIn);
  const entryLand = win(T, t.single, 0.8, ease.move);
  const idxPulse = bump(T, t.knows, 1.2);
  const idxSweep = Math.max(...[0, 1].map((k) => (sweepOn(k) ? Math.max(0, 1 - Math.abs(sweepY(k) - INDEX_Y) / 40) : 0)));

  // linetrace, enlarged
  const ltY = lerp(rowSix(4), LT_Y, focusLT);
  const ltH = lerp(40, 96, focusLT);
  const runLong = win(T, t.long, 0.9, ease.move);
  const cut = win(T, t.chunks, 0.6, ease.move);
  const merge = win(T, t.flatten, 1.0, ease.move);
  const ltX1 = lerp(1220, 1400, runLong * (1 - merge));
  const gap = BLOCK_GAP * cut * (1 - merge);
  const conveyor = (T - t.chunks) * 18 * cut * (1 - merge);

  // vault and the packed trace
  const vaultB = chain(T, VAULT_C, [[t.l7, 1.1, VAULT_L]]);
  const vaultOp = win(T, t.copied - 0.3, 0.6) * (1 - win(T, t.l9 + 0.1, 0.7, ease.move));
  const shake = T > t.refuses && T < t.refuses + 0.9 ? Math.sin(((T - t.refuses) / 0.9) * Math.PI) : 0;
  const copyP = win(T, t.copied, 1.1, ease.move);
  const traceSheetOp = span(T, t.l6 + 0.5, t.l7, 0.5, 0.6);
  const keyLit = win(T, t.keyed, 0.5);

  // web app window
  const winOp = win(T, t.webapp - 0.1, 0.6) * (1 - win(T, t.l9 + 0.1, 0.7, ease.move));
  const winFill = clamp01((T - sweeps[0] - 0.4) / 0.9) * 0.5 + clamp01((T - sweeps[1] - 0.4) / 0.9) * 0.5;
  const dbOp = win(T, t.nodb, 0.5) * (1 - win(T, t.l9 + 0.1, 0.7, ease.move));
  const dbCross = win(T, t.nodb + 0.7, 0.6, ease.draw);
  const migOp = win(T, t.nomig, 0.5) * (1 - win(T, t.l9 + 0.1, 0.7, ease.move));

  const folderEl = (
    <Folder
      id={ID}
      x={fb.x}
      y={fb.y}
      w={fb.w * lerp(0.92, 1, fIn)}
      h={fb.h * lerp(0.92, 1, fIn)}
      open={fOpen}
      opacity={fIn}
      scroll={T * 0.35}
      titleSize={fb.w < 300 ? 20 : undefined}
    >
      {DATA.map((L, i) => {
        const op = Math.min(win(T, t.flattened + 0.2, 0.6), 1 - win(T, t.names[i], 0.25)) * (1 - win(T, t.upload, 0.3));
        if (op <= 0) return null;
        return (
          <rect key={L.key} x={fb.x - fb.w * 0.36 + i * 10} y={fb.y - fb.h * 0.3 + i * 9} width={fb.w * 0.62} height={fb.h * 0.5} rx={6} fill="#e9eef6" stroke={L.color} strokeWidth={3} opacity={op} />
        );
      })}
      {traceSheetOp > 0 && (
        <Sheet
          x={fb.x}
          y={fb.y - fb.h * 0.2}
          w={fb.w * 0.66}
          h={Math.max(30, fb.h * 0.18)}
          color={TEALL}
          name="trace.tar.zst"
          size={fb.w > 350 ? 28 : 20}
          opacity={traceSheetOp}
          shake={shake}
        />
      )}
    </Folder>
  );

  // the copy flying to the vault
  const copyFrom = { x: F_CENTER.x, y: F_CENTER.y - F_CENTER.h * 0.2 };
  const copyTo = { x: VAULT_C.x - 40, y: VAULT_C.y };
  const cx = lerp(copyFrom.x, copyTo.x, copyP);
  const cy = lerp(copyFrom.y, copyTo.y, copyP) - Math.sin(copyP * Math.PI) * 90;
  const copyOp = (T > t.copied ? 1 : 0) * (1 - win(T, t.l7, 0.5, ease.move));

  // ── draw ──
  return (
    <g>
      <CastDefs id={ID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      {/* film strip and the whole execution */}
      <FilmStrip x0={stripX0} x1={stripX1} y={stripY} reveal={stripReveal} scroll={-T * 1.5} opacity={stripOp} />
      {playOn > 0 && (
        <g opacity={stripOp}>
          <line x1={playX} y1={STRIP_Y - 26} x2={playX} y2={STRIP_Y + 22} stroke="#e6fffd" strokeWidth={3} />
          <Glow x={playX} y={STRIP_Y} r={34} color={TEALL} />
        </g>
      )}

      {folderEl}

      {/* line 0: the conditions, and rr replay */}
      <g opacity={tagP}>
        <line x1={F_SEALED.x + F_SEALED.w / 2} y1={190} x2={948} y2={190} stroke={MUTED} strokeWidth={2} />
        <Pill x={1080} y={190} text="same program" size={26} color="#d9e2f0" font={undefined} />
      </g>
      <g opacity={tagC}>
        <line x1={F_SEALED.x + F_SEALED.w / 2} y1={262} x2={938} y2={262} stroke={MUTED} strokeWidth={2} />
        <Pill x={1080} y={262} text="same CPU features" size={24} color="#d9e2f0" font={undefined} />
      </g>
      <g opacity={rrP}>
        <Glow x={200} y={238} r={90} color={TEALL} opacity={0.8} />
        <circle cx={200} cy={238} r={54} fill="#0b2a2a" stroke={TEALL} strokeWidth={3} />
        <path d="M184,212 L226,238 L184,264 Z" fill={TEALL} />
        <Txt x={200} y={328} size={34} font={mono} weight={700} color={TEXT}>
          rr replay
        </Txt>
        <Txt x={200} y={368} size={21} color={MUTED} weight={500}>
          record-and-replay
        </Txt>
        <Txt x={200} y={394} size={21} color={MUTED} weight={500}>
          debugger
        </Txt>
      </g>

      {/* line 1: two promises */}
      <g opacity={qL}>
        <Txt x={225} y={200} size={28} color={TEXT}>
          how often did it run?
        </Txt>
        <rect x={70} y={236} width={310} height={52} rx={10} fill="#141b29" stroke="#334058" strokeWidth={1.5} />
        <HitChip x={118} y={262} hits={0} label="?×" w={70} h={34} size={22} />
        <rect x={168} y={256} width={70} height={12} rx={6} fill="#4b5a73" />
        <rect x={248} y={256} width={110} height={12} rx={6} fill="#4b5a73" />
      </g>
      {qR > 0 && (
        <g opacity={qR}>
          <Txt x={1050} y={318} size={28} color={TEXT}>
            where in time?
          </Txt>
          <Pin id={ID} x={1050} y={lerp(STRIP_Y - 160, STRIP_Y - 18, pinDrop)} s={1.25} q />
        </g>
      )}

      {/* six file sheets */}
      {sheetsGone < 1 &&
        DATA.map((L, i) => {
          const at = t.names[i];
          const p = win(T, at, 0.7, ease.move);
          if (p <= 0) return null;
          const fanX = lerp(F_OPEN.x, SHEET_FAN_X, p);
          const fanY = lerp(F_OPEN.y - 30, rowSix(i), p);
          const x = lerp(fanX, SHEET_COL_X, sheetsToCol);
          const y = fanY;
          const w = lerp(SHEET_W, SHEET_COL_W, sheetsToCol);
          const gx = lerp(x, fb.x, sheetsGone);
          const gy = lerp(y, fb.y, sheetsGone);
          return (
            <Sheet
              key={L.key}
              x={gx}
              y={gy}
              w={w * lerp(1, 0.3, sheetsGone)}
              h={44 * lerp(1, 0.3, sheetsGone)}
              color={L.color}
              name={`${L.key}.json`}
              size={lerp(28, 24, sheetsToCol) * lerp(1, 0.4, sheetsGone)}
              opacity={clamp01(p * 3) * (1 - sheetsGone)}
            />
          );
        })}
      {/* the count of files */}
      {landed > 0 && (
        <g opacity={1 - win(T, t.upload, 0.6, ease.move)}>
          <Txt x={SHEET_FAN_X} y={104} size={38} weight={700} color={TEXT}>
            {`${['one', 'two', 'three', 'four', 'five', 'six'][landed - 1]} file${landed > 1 ? 's' : ''}`}
          </Txt>
        </g>
      )}

      {/* sidecar frame around the lanes */}
      {(() => {
        const op = span(T, t.sidecar, t.l5 - 0.6, 0.6, 0.6);
        if (op <= 0) return null;
        const draw = win(T, t.sidecar, 1.0, ease.draw);
        const x0 = 324;
        const y0 = 128;
        const w = 908;
        const h = 368;
        const per = 2 * (w + h);
        return (
          <g opacity={op}>
            <rect x={x0} y={y0} width={w} height={h} rx={22} fill="none" stroke="#8fa3c2" strokeWidth={2.5} strokeDasharray={`${per * draw} ${per}`} />
            <rect x={x0 + 24} y={y0 - 22} width={360} height={44} rx={12} fill="#0c111b" />
            <Txt x={x0 + 40} y={y0} size={30} weight={700} color={TEXT} anchor="start">
              sidecar
            </Txt>
            <Txt x={x0 + 170} y={y0 + 2} size={22} weight={500} color={MUTED} anchor="start" opacity={1 - win(T, t.record - 0.3, 0.4)}>
              a helper server
            </Txt>
          </g>
        );
      })()}

      {/* upload script */}
      <g opacity={span(T, t.upload, t.appendOnly - 0.2, 0.5, 0.5)}>
        <Pill x={SHEET_COL_X} y={104} text="upload script ▸" size={24} color="#d9e2f0" />
      </g>
      {/* append only */}
      <g opacity={span(T, t.appendOnly, t.sidecar + 0.2, 0.5, 0.5)}>
        <Txt x={1210} y={100} size={28} weight={700} color={TEXT} anchor="end">
          append only →
        </Txt>
        {DATA.map((L, i) => (
          <rect key={L.key} x={1216} y={rowSix(i) - 18} width={5} height={36} rx={2.5} fill={L.ink} opacity={0.5 + 0.5 * bump(T, t.appendOnly + i * 0.12, 0.9)} />
        ))}
      </g>

      {/* lanes */}
      <g
        transform={tilt > 0 ? `translate(800,300) scale(${1 + tilt * 0.04}) translate(-800,-300)` : undefined}
      >
        {idxIn > 0 && (
          <g opacity={idxIn * (1 - 0)}>
            <Lane k="index" x0={lanesX0} x1={lerp(lanesX0 + 170, lanesX1, lanesIn)} y={idxY} h={46} fill={0} nameW={150} flash={Math.max(idxPulse, idxSweep, glowAll * 0.5, bump(T, t.next, 0.8))} />
            {entryLand > 0 && (
              <g opacity={clamp01(entryLand * 3)} transform={`translate(0,${(1 - entryLand) * -50})`}>
                {(() => {
                  const x0 = lanesX0 + 150 + 10;
                  const x1 = lerp(lanesX0 + 170, lanesX1, lanesIn) - 10;
                  const fields = ['sample-cachesim-01', 'title', 'command', 'counts'];
                  const ws = [258, 92, 128, 112];
                  const total = ws.reduce((a, b) => a + b, 0) + 3 * 14;
                  const scale = 1;
                  const narrow = win(T, t.webapp - 0.4, 0.6, ease.move) * (1 - win(T, t.l9 + 0.6, 0.6, ease.move));
                  let fx = x0;
                  return (
                    <g>
                      <rect x={x0} y={idxY - 17} width={Math.min(lerp(total, ws[0] + 8, narrow), x1 - x0)} height={34} rx={8} fill="#f1f1f6" />
                      {fields.map((f, j) => {
                        const op = j === 0 ? 1 : win(T, t.fields[j], 0.4) * (1 - win(T, t.webapp - 0.4, 0.4));
                        const w = ws[j] * scale;
                        const el = (
                          <g key={f} opacity={op}>
                            {j > 0 && <line x1={fx - 7} y1={idxY - 11} x2={fx - 7} y2={idxY + 11} stroke="#9aa3b5" strokeWidth={1.5} />}
                            <text
                              x={fx + w / 2}
                              y={idxY + 1}
                              fontFamily={mono}
                              fontSize={j === 0 ? 20 : 20}
                              fontWeight={700}
                              fill={j === 0 ? '#0d5b5a' : '#3a4356'}
                              textAnchor="middle"
                              dominantBaseline="middle"
                            >
                              {f}
                            </text>
                          </g>
                        );
                        fx += w + 14 * scale;
                        return el;
                      })}
                    </g>
                  );
                })()}
              </g>
            )}
          </g>
        )}
        {laneEls}
        {[0, 1].map((k) =>
          sweepOn(k) ? (
            <g key={k}>
              <line x1={lanesX0 + 140} y1={sweepY(k)} x2={lanesX1 + 6} y2={sweepY(k)} stroke="#ffffff" strokeWidth={3} opacity={0.9} />
              <line x1={lanesX0 + 140} y1={sweepY(k)} x2={lanesX1 + 6} y2={sweepY(k)} stroke="#ffffff" strokeWidth={14} opacity={0.12} />
            </g>
          ) : null,
        )}
      </g>

      {/* the record, magnified */}
      {(() => {
        const op = span(T, t.record, t.l5 + 0.2, 0.6, 0.5);
        if (op <= 0) return null;
        const chipY = rowSix(1);
        const g = win(T, t.record, 0.7, ease.move);
        return (
          <g opacity={op}>
            <line x1={1180} y1={chipY - 16} x2={lerp(1180, 900, g)} y2={lerp(chipY - 16, 112, g)} stroke="#7fb0ff" strokeWidth={2} strokeDasharray="5 5" />
            <g transform={`translate(${lerp(1180, 700, g)},${lerp(chipY, 82, g)}) scale(${lerp(0.08, 1, g)})`}>
              <rect x={-230} y={-30} width={460} height={60} rx={14} fill="#0f1d3a" stroke="#3b82f6" strokeWidth={2.5} />
              <text x={0} y={2} fontFamily={mono} fontSize={30} fontWeight={700} fill="#dbe8ff" textAnchor="middle" dominantBaseline="middle">
                {'{ line: 41, hits: 83 }'}
              </text>
            </g>
            <Txt x={950} y={82} size={22} color={MUTED} weight={500} opacity={g} anchor="start">
              an example
            </Txt>
            <Txt x={250} y={82} size={24} color={TEXT} weight={600} opacity={g}>
              one message = one record
            </Txt>
          </g>
        );
      })()}

      {/* the line trace, enlarged */}
      {focusLT > 0.001 && (
        <g opacity={focusLT}>
          {(() => {
            const x0 = lerp(316 + 168, 60, focusLT);
            const top = ltY - ltH / 2;
            const els: ReactNode[] = [];
            if (cut <= 0.001) {
              // one long unbroken strip, its marks running
              els.push(<rect key="s" x={x0} y={top} width={ltX1 - x0} height={ltH} rx={14} fill="#0b2e2e" stroke={TEALL} strokeWidth={2} />);
              const n = Math.floor((ltX1 - x0) / 10);
              for (let i = 0; i < n; i++) {
                const mx = x0 + 10 + i * 10 - ((T * 30) % 10);
                if (mx > ltX1 - 8 || mx < x0 + 6) continue;
                const hh = TRACE_MARKS[i % TRACE_MARKS.length] * ltH * 0.62;
                els.push(<rect key={i} x={mx} y={ltY - hh / 2} width={3} height={hh} rx={1.5} fill={TEALL} opacity={0.85} />);
              }
            } else {
              const totalW = BLOCKS * BLOCK_W + (BLOCKS - 1) * gap;
              const start = 70 + (conveyor % 1) * 0;
              for (let b = 0; b < BLOCKS; b++) {
                // after the cut, the chunks arrive one after another
                const arrive = merge > 0 ? 1 : win(T, t.chunks + 0.2 + b * 0.11, 0.5, ease.move);
                const bx = start + b * (BLOCK_W + gap) - (1 - arrive) * 120;
                const w = BLOCK_W + (merge > 0.999 ? BLOCK_GAP * 0 + 0.5 : 0);
                els.push(
                  <g key={b} opacity={arrive}>
                    <rect x={bx} y={top} width={w} height={ltH} rx={lerp(12, 2, merge)} fill="#0f3a3a" stroke={TEALL} strokeWidth={2} strokeOpacity={1 - merge * 0.8} />
                    {Array.from({ length: 7 }, (_, j) => {
                      const hh = TRACE_MARKS[(b * 7 + j) % TRACE_MARKS.length] * ltH * 0.62;
                      return <rect key={j} x={bx + 9 + j * 11} y={ltY - hh / 2} width={3} height={hh} rx={1.5} fill={TEALL} opacity={0.85} />;
                    })}
                  </g>,
                );
              }
              if (merge > 0.6) {
                els.push(
                  <rect key="one" x={start - 2} y={top - 2} width={totalW + 4} height={ltH + 4} rx={14} fill="none" stroke="#bff7f4" strokeWidth={3} opacity={(merge - 0.6) / 0.4} />,
                );
              }
              els.push(
                <Txt key="more" x={start + totalW + 40} y={ltY} size={40} color={TEALL} weight={800} opacity={cut}>
                  …
                </Txt>,
              );
            }
            return els;
          })()}
          <Txt x={70} y={ltY - 78} size={30} font={mono} weight={700} color={TEALL} anchor="start">
            linetrace
          </Txt>
          <Txt x={640} y={ltY + 100} size={36} weight={700} color={TEXT} opacity={win(T, t.long, 0.4) * (1 - win(T, t.chunks, 0.3))}>
            one long trace
          </Txt>
          <Txt x={640} y={ltY + 100} size={36} weight={700} color={TEXT} opacity={win(T, t.chunks, 0.4) * (1 - win(T, t.flatten + 0.3, 0.3))}>
            chunks
          </Txt>
          <Txt x={640} y={ltY + 100} size={36} weight={700} color={TEXT} opacity={win(T, t.flatten + 0.6, 0.5)}>
            one sequence
          </Txt>
        </g>
      )}

      {/* the vault */}
      <Vault b={vaultB} T={T} opacity={vaultOp} />
      {vaultOp > 0 && (
        <g opacity={vaultOp}>
          {(() => {
            const small = win(T, t.l7, 1.0, ease.move);
            const lx = vaultB.x - vaultB.w * 0.12;
            return (
              <g>
                <g opacity={1 - small}>
                  <text x={VAULT_C.x} y={VAULT_C.y - VAULT_C.h / 2 - 34} fontFamily={mono} fontSize={28} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
                    <tspan fill={TEXT}>blobs / </tspan>
                    <tspan fill={keyLit > 0.5 ? '#e9fffd' : TEXT} style={{ textDecoration: keyLit > 0.5 ? 'underline' : 'none' }}>
                      sample-cachesim-01
                    </tspan>
                  </text>
                  <Glow x={VAULT_C.x + 70} y={VAULT_C.y - VAULT_C.h / 2 - 34} r={110} color={TEALL} opacity={keyLit * 0.8} />
                  <Txt x={VAULT_C.x} y={VAULT_C.y + VAULT_C.h / 2 + 36} size={22} color={MUTED} weight={500} opacity={win(T, t.blob, 0.5)}>
                    blob = a stored file
                  </Txt>
                </g>
                <Txt x={lx} y={vaultB.y} size={lerp(26, 24, small)} font={mono} weight={700} color={TEALL} opacity={win(T, t.copied + 1.0, 0.4)}>
                  {small > 0.5 ? 'blobs' : 'trace.tar.zst'}
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
      {T > t.refuses && T < t.refuses + 1.4 &&
        [0, 1, 2, 3, 4].map((k) => {
          const u = (T - t.refuses) / 1.4;
          const out = Math.sin(Math.PI * Math.min(1, u * 1.1)) * (40 + k * 22);
          return (
            <rect key={k} x={F_CENTER.x + F_CENTER.w * 0.33 + out} y={F_CENTER.y - F_CENTER.h * 0.2 - 30 + k * 14} width={22} height={10} rx={4} fill={TEALL} opacity={0.9 * Math.sin(Math.PI * u)} />
          );
        })}
      {copyOp > 0 && copyP < 1 && <Sheet x={cx} y={cy} w={200} h={40} color={TEALL} name="trace.tar.zst" size={22} opacity={copyOp} />}

      {/* web app window */}
      {winOp > 0 && (
        <g opacity={winOp}>
          <rect x={WIN.x - WIN.w / 2} y={WIN.y - WIN.h / 2} width={WIN.w} height={WIN.h} rx={16} fill={`url(#${ID}-panel)`} stroke="#7f93b3" strokeWidth={2} />
          <rect x={WIN.x - WIN.w / 2} y={WIN.y - WIN.h / 2} width={WIN.w} height={44} rx={16} fill="#232d40" />
          <rect x={WIN.x - WIN.w / 2} y={WIN.y - WIN.h / 2 + 30} width={WIN.w} height={14} fill="#232d40" />
          {[0, 1, 2].map((d) => (
            <circle key={d} cx={WIN.x - WIN.w / 2 + 22 + d * 20} cy={WIN.y - WIN.h / 2 + 22} r={6} fill={['#ff6b6b', '#f5c04a', '#4ad37a'][d]} opacity={0.8} />
          ))}
          <Txt x={WIN.x + 26} y={WIN.y - WIN.h / 2 + 23} size={26} weight={700} color={TEXT} halo={false}>
            web app
          </Txt>
          {LANES.map((L, i) => {
            const w = (WIN.w - 60) * clamp01(winFill * 1.2 - i * 0.04) * (0.55 + ((i * 37) % 40) / 100);
            return <rect key={L.key} x={WIN.x - WIN.w / 2 + 30} y={WIN.y - WIN.h / 2 + 66 + i * 26} width={Math.max(0, w)} height={14} rx={7} fill={L.color} opacity={0.9} />;
          })}
        </g>
      )}
      {dbOp > 0 && (
        <g opacity={dbOp}>
          <g transform="translate(960,452)">
            <ellipse cx={0} cy={-30} rx={44} ry={12} fill="#3a4252" stroke="#7d8697" strokeWidth={2} />
            <path d="M-44,-30 V24 A44 12 0 0 0 44,24 V-30" fill="#2b3240" stroke="#7d8697" strokeWidth={2} />
            <ellipse cx={0} cy={-30} rx={44} ry={12} fill="#4a5366" stroke="#7d8697" strokeWidth={2} />
            <path d="M-44,-8 A44 12 0 0 0 44,-8" fill="none" stroke="#7d8697" strokeWidth={1.5} />
          </g>
          <Cross x={960} y={452} s={2.1} draw={dbCross} />
          <Txt x={1030} y={438} size={28} weight={700} color={dbCross > 0.5 ? RED : TEXT} anchor="start">
            {dbCross > 0.5 ? 'no database' : 'database'}
          </Txt>
          <Txt x={1030} y={478} size={26} weight={600} color={RED} anchor="start" opacity={migOp}>
            no migrations
          </Txt>
        </g>
      )}

      {(() => {
        const op = span(T, t.fields[0], t.fields[1] + 0.6, 0.3, 0.5);
        if (op <= 0) return null;
        const d = win(T, t.fields[0], 0.6, ease.draw);
        const x0 = F_LEFT.x + 60;
        const y0 = F_LEFT.y - 20;
        const x1 = 370 + 150 + 10 + 129;
        const y1 = INDEX_Y + 18;
        return (
          <path d={`M${x0},${y0} C${x0 + 80},${y0 - 60} ${x1 - 80},${y1 + 60} ${x1},${y1}`} fill="none" stroke={TEALL} strokeWidth={3} strokeDasharray="8 7" pathLength={1} strokeDashoffset={0} opacity={op * d} />
        );
      })()}
      {/* the folder's note, and the closing phrase */}
      <g opacity={win(T, t.still, 0.6)}>
        <Txt x={F_LEFT.x} y={F_LEFT.y + F_LEFT.h / 2 + 36} size={26} weight={600} color={MUTED}>
          still on disk
        </Txt>
        <Check x={F_LEFT.x + 110} y={F_LEFT.y + F_LEFT.h / 2 + 36} s={0.7} color={TEALL} opacity={0} />
      </g>
      <Txt x={800} y={58} size={52} weight={800} color={TEXT} opacity={win(T, t.addressable, 0.7)} spacing={0.5}>
        addressable data
      </Txt>
      <rect x={800 - 160 * win(T, t.addressable + 0.3, 0.9, ease.draw)} y={88} width={320 * win(T, t.addressable + 0.3, 0.9, ease.draw)} height={4} rx={2} fill={TEALL} opacity={win(T, t.addressable, 0.5)} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
