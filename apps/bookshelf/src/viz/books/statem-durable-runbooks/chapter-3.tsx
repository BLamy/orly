// The Runbook Remembers, chapter 3: two ledgers hang under one runbook; run-a's card fills the stage, keeps
// growing, survives a restart that wipes the trace, is read back on resume, and ends alone with its core rows.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BoardPanel,
  CARD_INK,
  CREAM,
  CastDefs,
  Cross,
  DIM,
  FileIcon,
  GREEN_LIT,
  Label,
  LedgerCard,
  PHASES,
  Pointer,
  RowText,
  SOFT,
  Station,
  TRACE,
  Tag,
  Trace,
  bump,
  clamp01,
  hash,
  lerp,
  lerpRect,
  mono,
  rectAt,
  smooth,
} from './cast';
import type { Rect } from './cast';

const voice = voiceTrack(recording);
const UID = 'statem-durable-runbooks-3';

const MINI = PHASES.map((_, i) => rectAt(400 + 160 * i, 118, 132, 60));
const BOARD_BIG = PHASES.map((_, i) => rectAt(205 + 290 * i, 290, 230, 150));
const MINI_PANEL: Rect = { x: MINI[0].x - 16, y: MINI[0].y - 14, w: MINI[3].x + MINI[3].w - MINI[0].x + 32, h: 88 };
const A0: Rect = { x: 250, y: 262, w: 340, h: 172 };
const B0: Rect = { x: 690, y: 262, w: 340, h: 172 };
const BIG: Rect = { x: 268, y: 174, w: 576, h: 392 };
const FINAL: Rect = { x: 290, y: 104, w: 700, h: 430 };
const HEAD = 56;
const ROW = 56;
const RIGHT = { x: 878, w: 356 };
const EVENTS = 4; // history rows written while the run advances
const EV_Y = (r: Rect, k: number) => r.y + HEAD + ROW * 3 + 34 + k * 26;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);

  const board = tl.channel('board', 0);
  const shrink = tl.channel('shrink', 0);
  const cards = tl.channel('cards', 0); // 0..2
  const ptrs = tl.channel('ptrs', 0);
  const shared = tl.channel('shared', 0);
  const names = tl.channel('names', 0);

  const big = tl.channel('big', 0); // run-a fills the stage
  const rows = tl.channel('rows', 0); // entry/spec/history rows appear
  const aAt = tl.channel('aAt', 0); // run-a pointer: prepare → execute
  const fresh = tl.channel('fresh', 0); // e1 → e2
  const pulse = tl.channel('pulse', 0);
  const events = tl.channel('events', 0); // 0..EVENTS
  const evName = tl.channel('evName', 0);

  const trace = tl.channel('trace', 0); // ribbon height 0..1
  const scroll = tl.channel('scroll', 0);
  const traceName = tl.channel('traceName', 0);
  const evidence = tl.channel('evidence', 0);
  const onlyCopy = tl.channel('onlyCopy', 0);

  const flash = tl.channel('flash', 0); // white sweep 0..1
  const flash2 = tl.channel('flash2', 0);
  const restartName = tl.channel('restartName', 0);
  const compactNote = tl.channel('compactNote', 0);
  const wipe = tl.channel('wipe', 0);
  const gone = tl.channel('gone', 0);
  const still = tl.channel('still', 0);

  const start = tl.channel('start', 0);
  const flow = tl.channel('flow', 0);
  const refreshed = tl.channel('refreshed', 0);
  const resume = tl.channel('resume', 0);

  const cur = tl.channel('cur', 0);
  const curRows = tl.channel('curRows', 0);
  const histLit = tl.channel('histLit', 0);

  const ctxWin = tl.channel('ctxWin', 0);
  const progGlide = tl.channel('progGlide', 0);
  const ctxFill = tl.channel('ctxFill', 0);
  const savedNote = tl.channel('savedNote', 0);
  const cloud = tl.channel('cloud', 0);
  const cloudX = tl.channel('cloudX', 0);

  const door = tl.channel('door', 0);
  const chips = tl.channel('chips', 0);
  const run1 = tl.channel('run1', 0);
  const run2 = tl.channel('run2', 0);
  const bubble = tl.channel('bubble', 0);
  const run3 = tl.channel('run3', 0);

  const bound = tl.channel('bound', 0);
  const inside = tl.channel('inside', 0);
  const unsaved = tl.channel('unsaved', 0);
  const outside = tl.channel('outside', 0);

  const alone = tl.channel('alone', 0);
  const core = tl.channel('core', 0); // 0..3 big rows
  const alsoKept = tl.channel('alsoKept', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(scroll, D * 3, { at: 0, dur: D, ease: ease.linear });

  // line 0 — one runbook, two ledgers
  tl.tween(board, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(names, 1, { at: 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(shrink, 1, { at: voice.on(0, 'Each') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(names, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  tl.tween(cards, 1, { at: voice.on(0, 'execution') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cards, 2, { at: voice.on(0, 'own') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ptrs, 1, { at: voice.on(0, 'mutable') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(shared, 1, { at: voice.on(0, 'share') - 0.05, dur: 0.9, ease: ease.draw });

  // line 1 — run-a fills the stage; fresh entries; events pile up
  tl.tween(shared, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(big, 1, { at: voice.at(1), dur: 1.3, ease: ease.move });
  tl.tween(rows, 1, { at: voice.at(1) + 0.9, dur: 0.6, ease: ease.enter });
  tl.tween(aAt, 1, { at: voice.on(1, 'advances') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(fresh, 1, { at: voice.on(1, 'fresh') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(1, 'current') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(1, 'moves') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(events, EVENTS, { at: voice.on(1, 'hook') - 0.05, dur: 2.8, ease: ease.linear });
  tl.tween(evName, 1, { at: voice.on(1, 'hook') - 0.05, dur: 0.5, ease: ease.enter });

  // line 2 — the trace grows beside it; useful, but not the only copy of the place
  tl.tween(evName, 0, { at: voice.on(2, 'terminal'), dur: 0.5, ease: ease.move });
  tl.tween(trace, 0.55, { at: voice.on(2, 'terminal') - 0.1, dur: 1.4, ease: ease.enter });
  tl.tween(trace, 1, { at: voice.on(2, 'growing') - 0.1, dur: 2.0, ease: ease.move });
  tl.tween(traceName, 1, { at: voice.on(2, 'trace') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(evidence, 1, { at: voice.on(2, 'useful') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(onlyCopy, 1, { at: voice.on(2, 'only') - 0.05, dur: 0.6, ease: ease.enter });

  // line 3 — restart or compaction; the trace is wiped; runbook and ledger stay
  tl.tween(onlyCopy, 0, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(evidence, 0, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(flash, 1, { at: voice.on(3, 'process') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(restartName, 1, { at: voice.on(3, 'restarts') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(flash2, 1, { at: voice.on(3, 'compacted') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(compactNote, 1, { at: voice.on(3, 'compacted') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wipe, 1, { at: voice.on(3, 'transient') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(traceName, 0, { at: voice.on(3, 'transient') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(gone, 1, { at: voice.on(3, 'disappears'), dur: 0.5, ease: ease.enter });
  tl.tween(still, 1, { at: voice.on(3, 'runbook') - 0.05, dur: 0.5, ease: ease.enter });

  // line 4 — start run-a again: reload the spec, refresh its path and hash, append resume
  tl.tween(restartName, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(compactNote, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(gone, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(still, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(start, 1, { at: voice.on(4, 'Starting') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(flow, 1, { at: voice.on(4, 'reloads') - 0.05, dur: 2.6, ease: ease.linear });
  tl.tween(refreshed, 1, { at: voice.on(4, 'refreshes') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(resume, 1, { at: voice.on(4, 'appends') - 0.05, dur: 0.6, ease: ease.enter });

  // line 5 — statem cur and statem history read the record back
  tl.tween(refreshed, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(start, 0, { at: voice.at(5) - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(cur, 1, { at: voice.on(5, 'current-state') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(curRows, 1, { at: voice.on(5, 'active') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(curRows, 2, { at: voice.on(5, 'pending') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(curRows, 3, { at: voice.on(5, 'legal') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(histLit, 1, { at: voice.on(5, 'Recent') - 0.05, dur: 0.6, ease: ease.enter });

  // line 6 — the entry hook reloads progress.md; hidden thoughts are not restored
  tl.tween(cur, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(histLit, 0, { at: voice.at(6) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(ctxWin, 1, { at: voice.on(6, 'phase') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(progGlide, 1, { at: voice.on(6, 'hook') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(ctxFill, 1, { at: voice.on(6, 'reload') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(savedNote, 1, { at: voice.on(6, 'reactivates') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cloud, 1, { at: voice.on(6, 'without') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(cloudX, 1, { at: voice.on(6, 'hidden') - 0.05, dur: 0.5, ease: ease.enter });

  // line 7 — a stop hook reads the same record
  tl.tween(ctxWin, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(savedNote, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(cloud, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(door, 1, { at: voice.on(7, 'host') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(chips, 1, { at: voice.on(7, 'record') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(run1, 1, { at: voice.on(7, 'Terminal') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(7, 'explain') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(run2, 1, { at: voice.on(7, 'stop#3') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(run3, 1, { at: voice.on(7, 'Others') - 0.05, dur: 1.4, ease: ease.linear });

  // line 8 — the precise boundary of recovery
  tl.tween(door, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(chips, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(bound, 1, { at: voice.on(8, 'precise') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(inside, 1, { at: voice.on(8, 'recorded') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(unsaved, 1, { at: voice.on(8, 'work') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(outside, 1, { at: voice.on(8, 'arbitrary') - 0.05, dur: 0.6, ease: ease.enter });

  // line 9 — the card alone: phase, evidence, history
  tl.tween(bound, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  tl.tween(inside, 0, { at: voice.at(9) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(unsaved, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  tl.tween(outside, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  tl.tween(alone, 1, { at: voice.on(9, 'survives'), dur: 1.3, ease: ease.move });
  tl.tween(core, 1, { at: voice.on(9, 'current') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(core, 2, { at: voice.on(9, 'evidence') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(core, 3, { at: voice.on(9, 'history') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(alsoKept, 1, { at: voice.on(9, 'Enough') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, board, shrink, cards, ptrs, shared, names, big, rows, aAt, fresh, pulse, events, evName, trace, scroll,
    traceName, evidence, onlyCopy, flash, flash2, restartName, compactNote, wipe, gone, still, start, flow, refreshed,
    resume, cur, curRows, histLit, ctxWin, progGlide, ctxFill, savedNote, cloud, cloudX, door, chips, run1, run2, bubble,
    run3, bound, inside, unsaved, outside, alone, core, alsoKept,
  };
}
const scene = buildScene();

const CHIPS = [
  { text: 'terminal', y: 246 },
  { text: 'needs input', y: 352 },
  { text: 'unfinished', y: 458 },
];
const DOOR = { x: 1150, y: 196, w: 62, h: 300 };
const CHIP_X = 978;

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const big = s.get(scene.big);
  const alone = s.get(scene.alone);
  const cardsN = s.get(scene.cards);
  const ptrs = s.get(scene.ptrs);
  const aAt = s.get(scene.aAt);
  const rows = s.get(scene.rows);
  const fresh = s.get(scene.fresh);
  const pulse = s.get(scene.pulse);
  const events = s.get(scene.events);
  const histLit = s.get(scene.histLit);
  const resume = s.get(scene.resume);
  const refreshed = s.get(scene.refreshed);
  const flowP = s.get(scene.flow);
  const inside = s.get(scene.inside);
  const core = s.get(scene.core);
  const boardOp = s.get(scene.board) * (1 - alone);
  const shrink = smooth(s.get(scene.shrink));

  // run-a's card, from small to big to final
  const aR = alone > 0 ? lerpRect(BIG, FINAL, smooth(alone)) : lerpRect(A0, BIG, smooth(big));
  const bR: Rect = { ...B0, x: B0.x + smooth(big) * 640 };
  const aIn = clamp01(cardsN);
  const bIn = clamp01(cardsN - 1) * (1 - smooth(big));
  const oldRows = 1 - clamp01(alone * 2.5);

  const ptrA = lerpRect(MINI[0], MINI[1], aAt);
  const ptrAR: Rect = { ...ptrA, y: ptrA.y - bump(aAt) * 14 };

  // the trace ribbon on the right
  const trH = s.get(scene.trace) * 390;
  const wipe = s.get(scene.wipe);
  const traceR: Rect = { x: RIGHT.x + 10, y: 552 - trH + wipe * trH, w: RIGHT.w - 20, h: trH * (1 - wipe) };

  const flashP = s.get(scene.flash);
  const flash2 = s.get(scene.flash2);
  const sweep = (p: number) => (p > 0 && p < 1 ? p : -1);
  const sw1 = sweep(flashP);
  const sw2 = sweep(flash2);

  const rowY = (i: number) => aR.y + HEAD + ROW * i;
  const hx = aR.x + 24;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-sweep`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* the one shared runbook */}
      <g opacity={boardOp}>
        <BoardPanel r={lerpRect(MINI_PANEL, { x: BOARD_BIG[0].x - 22, y: BOARD_BIG[0].y - 28, w: BOARD_BIG[3].x + BOARD_BIG[3].w - BOARD_BIG[0].x + 44, h: 206 }, 1 - shrink)} uid={UID} />
        {MINI.map((r, i) => (
          <Station key={i} r={lerpRect(BOARD_BIG[i], r, shrink)} uid={UID} name={PHASES[i]} fontSize={lerp(32, 23, shrink)} nameOpacity={s.get(scene.names)} lit={i === 1 ? pulse * 0.8 : 0} />
        ))}
        <Label x={MINI_PANEL.x + MINI_PANEL.w + 20} y={MINI[0].y + 40} text="one runbook, shared" size={26} color={GREEN_LIT} anchor="start" opacity={clamp01(s.get(scene.shared) * 2) * (1 - big)} />
      </g>

      {/* shared: both cards hang from the same graph */}
      {s.get(scene.shared) > 0 && (
        <g opacity={1 - big}>
          {[A0, B0].map((r, k) => {
            const p = s.get(scene.shared);
            const x0 = r.x + r.w / 2;
            const y0 = r.y;
            const x1 = 640 + (k === 0 ? -60 : 60);
            const y1 = MINI_PANEL.y + MINI_PANEL.h;
            return <line key={k} x1={x0} y1={y0} x2={lerp(x0, x1, p)} y2={lerp(y0, y1, p)} stroke={GREEN_LIT} strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" />;
          })}
        </g>
      )}

      {/* threads from each pointer to its own ledger */}
      {ptrs > 0 && (
        <g opacity={ptrs * (1 - alone)}>
          <line x1={ptrAR.x + ptrAR.w / 2} y1={ptrAR.y + ptrAR.h + 10} x2={aR.x + aR.w / 2} y2={aR.y} stroke={AMBER} strokeOpacity={0.6} strokeWidth={2.5} />
          {bIn > 0.01 && <line x1={MINI[1].x + MINI[1].w / 2 + 14} y1={MINI[1].y + MINI[1].h + 10} x2={bR.x + bR.w / 2} y2={bR.y} stroke={AMBER} strokeOpacity={0.6 * bIn} strokeWidth={2.5} />}
        </g>
      )}

      {/* run-b */}
      {bIn > 0.004 && (
        <g transform={`translate(0, ${(1 - clamp01((cardsN - 1) * 1.4)) * -30})`}>
          <LedgerCard r={bR} uid={UID} title="run-b" opacity={bIn} rows={1} rowH={60} headH={HEAD}>
            <RowText x={bR.x + 24} y={bR.y + HEAD + 44} k="phase" v="execute" />
          </LedgerCard>
        </g>
      )}

      {/* the trace ribbon */}
      {traceR.h > 2 && (
        <g>
          <rect x={traceR.x - 10} y={traceR.y - 10} width={traceR.w + 20} height={traceR.h + 20} rx={16} fill="#0d0f13" fillOpacity={0.7} />
          <Trace r={traceR} uid={UID} scroll={s.get(scene.scroll)} opacity={0.9} flicker={0.4} maskId={`${UID}-traceMask`} />
        </g>
      )}
      <Label x={RIGHT.x + RIGHT.w / 2} y={Math.min(552 - s.get(scene.trace) * 390, 520) - 22} text="the trace" size={28} color={TRACE} opacity={s.get(scene.traceName)} />
      <Label x={RIGHT.x + RIGHT.w / 2} y={240} text="useful evidence" size={28} color="#e7eaee" opacity={s.get(scene.evidence)} halo />
      {(() => {
        const o = s.get(scene.onlyCopy);
        if (o <= 0.004) return null;
        const cx = RIGHT.x + RIGHT.w / 2;
        return (
          <g opacity={o}>
            <rect x={cx - 52} y={300} width={104} height={56} rx={14} fill="none" stroke={AMBER} strokeWidth={4} />
            <Cross x={cx} y={328} size={50} p={o} />
            <Label x={cx} y={404} text="not the only copy" size={28} color="#ffd0c2" halo />
            <Label x={cx} y={440} text="of the place" size={28} color="#ffd0c2" halo />
          </g>
        );
      })()}

      {/* restart / compaction */}
      <Label x={RIGHT.x + RIGHT.w / 2} y={300} text="restart / compaction" size={30} weight={700} color="#ffffff" opacity={s.get(scene.restartName) * (1 - s.get(scene.wipe) * 0)} halo />
      <Label x={RIGHT.x + RIGHT.w / 2} y={340} text="compaction: old chat summarized" size={21} color={SOFT} opacity={s.get(scene.compactNote)} halo />
      <Label x={RIGHT.x + RIGHT.w / 2} y={410} text="trace: gone" size={30} color={DIM} opacity={s.get(scene.gone)} />
      <Label x={RIGHT.x + RIGHT.w / 2} y={470} text="runbook + ledger: still here" size={26} color={GREEN_LIT} opacity={s.get(scene.still)} />

      {/* run-a's ledger */}
      {aIn > 0.004 && (
        <g transform={`translate(0, ${(1 - clamp01(cardsN * 1.4)) * -30})`}>
          <LedgerCard
            r={aR}
            uid={UID}
            title="run-a"
            opacity={aIn}
            rows={alone > 0.5 ? 3 : big > 0.5 ? 3 : 1}
            rowH={alone > 0.5 ? 100 : big > 0.5 ? ROW : 60}
            headH={HEAD}
            glow={Math.max(inside, s.get(scene.still) * (0.6 + 0.4 * Math.sin(t * 3)))}
          >
            {/* the run's rows while it runs */}
            <g opacity={oldRows}>
              <clipPath id={`${UID}-phaseClip`}>
                <rect x={aR.x + 14} y={aR.y + HEAD + 6} width={aR.w - 28} height={ROW - 10} />
              </clipPath>
              {pulse > 0.01 && <rect x={aR.x + 10} y={aR.y + HEAD + 4} width={aR.w - 20} height={ROW - 6} rx={8} fill={AMBER} opacity={pulse * 0.25} />}
              <g clipPath={`url(#${UID}-phaseClip)`}>
                <RowText x={hx} y={aR.y + HEAD + 38 - aAt * 44} k="phase" v="prepare" opacity={1 - aAt} keySize={22} valueSize={30} />
                <RowText x={hx} y={aR.y + HEAD + 82 - aAt * 44} k="phase" v="execute" opacity={aAt} keySize={22} valueSize={30} />
              </g>
              <circle cx={aR.x + aR.w - 34} cy={aR.y + HEAD + 26} r={9} fill={AMBER} />
              <g opacity={rows}>
                <RowText x={hx} y={rowY(1) + 38} k="entry" v="e1" opacity={1 - fresh} keySize={22} valueSize={30} />
                <RowText x={hx} y={rowY(1) + 38} k="entry" v="e2" opacity={fresh} valueColor={fresh < 1 ? '#2d7a2d' : CARD_INK} keySize={22} valueSize={30} />
                <Tag x={aR.x + aR.w - 22} y={aR.y + HEAD / 2} text="made-up ids" anchor="end" size={20} color="#e6eefc" fill="rgba(255,255,255,0.1)" opacity={fresh * (1 - s.get(scene.trace) * 0)} />
                <RowText x={hx} y={rowY(2) + 38} k="spec" v="path + hash" keySize={22} valueSize={30} />
                {(flowP > 0 || refreshed > 0) && <rect x={aR.x + 10} y={rowY(2) + 4} width={aR.w - 20} height={ROW - 6} rx={8} fill="#2d9a4a" opacity={0.18 * Math.max(bump(flowP), clamp01(refreshed) * (1 - clamp01(resume)))} />}
                <Tag x={aR.x + aR.w - 22} y={rowY(2) + 27} text="refreshed" anchor="end" size={21} color="#1f7a35" fill="rgba(46,160,80,0.12)" opacity={clamp01(refreshed)} weight={700} />
                <RowText x={hx} y={rowY(3) + 26} k="history" v="" keySize={22} />
                {Array.from({ length: EVENTS }, (_, k) => {
                  const p = clamp01(events - k);
                  if (p <= 0) return null;
                  const y = EV_Y(aR, k);
                  const isHook = k % 2 === 1;
                  const w = 120 + hash(k * 3.3) * 160;
                  const lit = histLit * clamp01((k - 0.5) / 2);
                  return (
                    <g key={k} opacity={p}>
                      {lit > 0 && <rect x={aR.x + 14} y={y - 12} width={aR.w - 28} height={24} rx={6} fill={AMBER} opacity={lit * 0.3} />}
                      {isHook ? <rect x={hx + 2} y={y - 6} width={12} height={12} transform={`rotate(45 ${hx + 8} ${y})`} fill="#2d7a2d" /> : <path d={`M${hx},${y - 7} L${hx + 14},${y} L${hx},${y + 7} Z`} fill={BLUE} />}
                      <rect x={hx + 26} y={y - 5} width={w * p} height={10} rx={5} fill={isHook ? '#8cbf8c' : '#9cb3d6'} />
                    </g>
                  );
                })}
                {resume > 0 && (
                  <g opacity={clamp01(resume)}>
                    {histLit > 0 && <rect x={aR.x + 14} y={EV_Y(aR, EVENTS) - 14} width={aR.w - 28} height={26} rx={6} fill={AMBER} opacity={histLit * 0.3} />}
                    <path d={`M${hx},${EV_Y(aR, EVENTS) - 7} L${hx + 14},${EV_Y(aR, EVENTS)} L${hx},${EV_Y(aR, EVENTS) + 7} Z`} fill="#1f7a35" />
                    <Label x={hx + 26} y={EV_Y(aR, EVENTS) + 8} text="resume" size={23} weight={800} family={mono} color="#1f7a35" anchor="start" />
                  </g>
                )}
              </g>
            </g>
            {/* the core rows, once the card is alone */}
            {alone > 0.3 &&
              [
                { k: 'phase', v: 'execute' },
                { k: 'evidence', v: '' },
                { k: 'history', v: '' },
              ].map((r, i) => {
                const p = clamp01(core - i);
                if (p <= 0.004) return null;
                const y = aR.y + HEAD + 100 * i;
                return (
                  <g key={r.k} opacity={p} transform={`translate(${(1 - p) * 30}, 0)`}>
                    <Label x={hx + 10} y={y + 62} text={r.k} size={32} weight={700} color="#6a7487" anchor="start" />
                    {i === 0 && <Label x={hx + 210} y={y + 66} text="execute" size={46} weight={800} family={mono} color={CARD_INK} anchor="start" />}
                    {i === 0 && <circle cx={aR.x + aR.w - 44} cy={y + 50} r={12} fill={AMBER} />}
                    {i === 1 && [0, 1, 2].map((k) => <FileIcon key={k} x={hx + 236 + k * 66} y={y + 50} w={44} h={58} fill={1} color="#fffaf0" />)}
                    {i === 2 &&
                      [0, 1, 2, 3, 4, 5].map((k) => (
                        <rect key={k} x={hx + 212 + k * 60} y={y + 40} width={46} height={20} rx={5} fill={k === 5 ? '#1f7a35' : BLUE} opacity={0.4 + k * 0.1} />
                      ))}
                  </g>
                );
              })}
            <Label x={aR.x + aR.w / 2} y={aR.y + aR.h - 26} text="also kept: run id, entry, spec hash" size={26} color="#5d6676" opacity={s.get(scene.alsoKept)} />
          </LedgerCard>
        </g>
      )}

      {/* pointers */}
      {ptrs > 0 && (
        <g opacity={boardOp}>
          <Pointer r={ptrAR} uid={UID} pad={7} opacity={ptrs} label={big > 0.5 ? 'now' : 'run-a'} pulse={0.5 + 0.5 * Math.sin(t * 2)} />
          {bIn > 0.01 && <Pointer r={{ ...MINI[1], x: MINI[1].x + 0 }} uid={UID} pad={7} opacity={ptrs * bIn} label="run-b" />}
        </g>
      )}
      <Tag x={640} y={472} text="made-up run names" opacity={clamp01(cardsN - 1) * (1 - big)} />
      <Label x={BIG.x + BIG.w + 24} y={EV_Y(BIG, 1) + 8} text="hook results + events" size={26} color={SOFT} anchor="start" opacity={s.get(scene.evName)} />

      {/* start run-a: the spec flows in again */}
      {(() => {
        const st = s.get(scene.start);
        if (st <= 0.004) return null;
        return (
          <g opacity={st} transform={`translate(${(1 - st) * 30}, 0)`}>
            <rect x={RIGHT.x + 10} y={250} width={RIGHT.w - 20} height={72} rx={14} fill="#11151c" stroke="#7d8aa0" strokeWidth={1.5} />
            <Label x={RIGHT.x + 34} y={297} text="$ start run-a" size={30} weight={700} family={mono} color="#ffffff" anchor="start" />
          </g>
        );
      })()}
      {flowP > 0 && flowP < 1 &&
        Array.from({ length: 6 }, (_, k) => {
          const u = clamp01(flowP * 1.6 - k * 0.12);
          if (u <= 0 || u >= 1) return null;
          const x0 = 640;
          const y0 = MINI_PANEL.y + MINI_PANEL.h;
          const x1 = BIG.x + BIG.w - 120;
          const y1 = BIG.y + HEAD + ROW * 2 + 24;
          return <circle key={k} cx={lerp(x0, x1, u)} cy={lerp(y0, y1, u)} r={6} fill={GREEN_LIT} opacity={bump(u)} />;
        })}

      {/* statem cur, statem history */}
      {(() => {
        const c = s.get(scene.cur);
        if (c <= 0.004) return null;
        const curRows = s.get(scene.curRows);
        const x0 = RIGHT.x + 10;
        return (
          <g opacity={c} transform={`translate(${(1 - c) * 30}, 0)`}>
            <rect x={x0} y={200} width={RIGHT.w - 20} height={196} rx={14} fill="#1c2330" stroke="#7d8aa0" strokeWidth={1.5} />
            <Label x={x0 + 20} y={238} text="statem cur" size={28} weight={700} family={mono} color="#ffffff" anchor="start" />
            <line x1={x0} x2={x0 + RIGHT.w - 20} y1={254} y2={254} stroke="#7d8aa0" strokeOpacity={0.6} />
            {['prompt', 'pending checks', 'next: verify'].map((r, i) => (
              <g key={r} opacity={clamp01(curRows - i)}>
                <circle cx={x0 + 28} cy={286 + i * 40} r={6} fill={i === 2 ? GREEN_LIT : '#b9c3d3'} />
                <Label x={x0 + 46} y={294 + i * 40} text={r} size={27} color={i === 2 ? GREEN_LIT : SOFT} anchor="start" />
              </g>
            ))}
          </g>
        );
      })()}
      <g opacity={histLit}>
        <path d={`M${BIG.x + BIG.w + 14},${EV_Y(BIG, 1) - 12} h14 V${EV_Y(BIG, EVENTS) + 12} h-14`} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
        <Label x={BIG.x + BIG.w + 40} y={EV_Y(BIG, 2) + 6} text="statem history" size={27} weight={700} family={mono} color={AMBER_LIT} anchor="start" />
        <Label x={BIG.x + BIG.w + 40} y={EV_Y(BIG, 2) + 40} text="the path so far" size={26} color={SOFT} anchor="start" />
      </g>

      {/* entry hook: progress.md into a fresh context */}
      {(() => {
        const w = s.get(scene.ctxWin);
        if (w <= 0.004) return null;
        const g = s.get(scene.progGlide);
        const fill = s.get(scene.ctxFill);
        const x0 = RIGHT.x + 10;
        const px = lerp(x0 + 40, x0 + RIGHT.w / 2 - 10, smooth(g));
        const py = lerp(222, 340, smooth(g)) - bump(g) * 30;
        return (
          <g opacity={w}>
            <Label x={x0 + 4} y={190} text="entry hook loads" size={26} color={SOFT} anchor="start" />
            <rect x={x0} y={262} width={RIGHT.w - 20} height={196} rx={14} fill="#0f1319" stroke={GREEN_LIT} strokeOpacity={0.6} strokeWidth={2} />
            <Label x={x0 + 18} y={292} text="new context" size={22} color={DIM} anchor="start" />
            {Array.from({ length: 5 }, (_, k) => {
              const p = clamp01(fill * 5 - k);
              return <rect key={k} x={x0 + 22} y={318 + k * 24} width={(150 + hash(k + 7) * 120) * p} height={10} rx={5} fill="#c9e8c9" opacity={0.75} />;
            })}
            {g < 1 && (
              <g>
                <FileIcon x={px} y={py} w={42} h={54} fill={1} color={CREAM} />
              </g>
            )}
            <Label x={x0 + 74} y={232} text="progress.md" size={26} weight={700} family={mono} color="#ffffff" anchor="start" />
            <Label x={x0 + (RIGHT.w - 20) / 2} y={500} text="restored: what was saved" size={26} color={GREEN_LIT} opacity={s.get(scene.savedNote)} />
          </g>
        );
      })()}
      {(() => {
        const c = s.get(scene.cloud);
        if (c <= 0.004) return null;
        const x = s.get(scene.cloudX);
        const cx = 160;
        const cy = 300;
        return (
          <g opacity={c}>
            {[
              [-48, 8, 38],
              [-10, -18, 46],
              [36, -2, 40],
              [8, 26, 36],
              [-34, 30, 28],
            ].map(([dx, dy, r], k) => (
              <circle key={k} cx={cx + dx} cy={cy + dy + Math.sin(t * 1.4 + k) * 2} r={r} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="3 7" />
            ))}
            <Cross x={cx} y={cy + 6} size={70} p={x} />
            <Label x={cx} y={cy + 102} text="not restored:" size={26} color="#ffd0c2" opacity={x} />
            <Label x={cx} y={cy + 136} text="hidden thoughts" size={26} color="#ffd0c2" opacity={x} />
          </g>
        );
      })()}

      {/* the stop hook */}
      {(() => {
        const d = s.get(scene.door);
        if (d <= 0.004) return null;
        const ch = s.get(scene.chips);
        const r1 = s.get(scene.run1);
        const r2 = s.get(scene.run2);
        const r3 = s.get(scene.run3);
        const bub = s.get(scene.bubble);
        const thru = DOOR.x + DOOR.w / 2;
        const chipX = (i: number) => {
          if (i === 0) return lerp(CHIP_X, thru, smooth(r1));
          if (i === 1) return lerp(CHIP_X, thru, smooth(r2));
          return CHIP_X + bump(r3) * 80;
        };
        const chipOp = (i: number) => ch * (i === 0 ? 1 - clamp01((r1 - 0.55) * 2.3) : i === 1 ? 1 - clamp01((r2 - 0.55) * 2.3) : 1);
        return (
          <g opacity={d}>
            <line x1={BIG.x + BIG.w} y1={BIG.y + 22} x2={DOOR.x} y2={DOOR.y + 16} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="5 6" />
            <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={8} fill="#1a2029" stroke={SOFT} strokeWidth={3} />
            <rect x={DOOR.x + 9} y={DOOR.y + 9} width={DOOR.w - 18} height={DOOR.h - 18} rx={5} fill="#0f1319" />
            <circle cx={DOOR.x + 16} cy={DOOR.y + DOOR.h / 2} r={5} fill={SOFT} />
            <Label x={DOOR.x + DOOR.w / 2 - 20} y={DOOR.y - 20} text="stop hook" size={28} weight={700} color="#ffffff" />
            {CHIPS.map((c, i) => {
              const x = chipX(i);
              const op = chipOp(i);
              if (op <= 0.004) return null;
              return (
                <g key={c.text} opacity={op}>
                  <rect x={x - 82} y={c.y - 22} width={164} height={44} rx={22} fill="#262c36" stroke={i === 2 ? AMBER : SOFT} strokeWidth={2} />
                  <Label x={x} y={c.y + 8} text={c.text} size={23} weight={700} color="#ffffff" />
                </g>
              );
            })}
            <Label x={CHIP_X} y={CHIPS[0].y + 9} text="may stop" size={27} weight={700} color={GREEN_LIT} opacity={clamp01((r1 - 0.7) * 3.4)} />
            {bub > 0.004 && (
              <g opacity={clamp01(bub)} transform={`translate(${CHIP_X}, ${CHIPS[1].y - 50})`}>
                <rect x={-112} y={-24} width={224} height={42} rx={14} fill="#f3f5f8" />
                <path d="M -10 17 L 0 30 L 10 17 Z" fill="#f3f5f8" />
                <Label x={0} y={5} text="explain, then stop" size={23} weight={700} color="#1b2230" />
              </g>
            )}
            <g opacity={clamp01(r3 * 2 - 0.6)}>
              <Label x={CHIP_X} y={CHIPS[2].y + 52} text="back to work:" size={25} weight={700} color={AMBER_LIT} />
              <Label x={CHIP_X} y={CHIPS[2].y + 82} text="phase + what's owed" size={23} color={SOFT} />
            </g>
          </g>
        );
      })()}

      {/* the boundary of recovery */}
      {(() => {
        const b = s.get(scene.bound);
        if (b <= 0.004 && inside <= 0.004) return null;
        const r: Rect = { x: BIG.x - 18, y: BIG.y - 18, w: BIG.w + 36, h: BIG.h + 36 };
        const per = 2 * (r.w + r.h);
        return (
          <g>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={30} fill="none" stroke={GREEN_LIT} strokeWidth={5} strokeDasharray={`${per * b} ${per}`} />
            <Label x={RIGHT.x + RIGHT.w / 2} y={236} text="restored:" size={28} color={GREEN_LIT} opacity={inside} />
            <Label x={RIGHT.x + RIGHT.w / 2} y={272} text="recorded control state" size={28} weight={700} color={GREEN_LIT} opacity={inside} />
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.unsaved);
        const o = s.get(scene.outside);
        if (u <= 0.004 && o <= 0.004) return null;
        const x1 = 955;
        const x2 = 1135;
        return (
          <g>
            <Label x={RIGHT.x + RIGHT.w / 2} y={356} text="not restored:" size={28} color="#ffd0c2" opacity={u} />
            <g opacity={u}>
              <FileIcon x={x1} y={410} w={50} h={64} fill={0} />
              <Cross x={x1} y={410} size={52} p={u} />
              <Label x={x1} y={476} text="unsaved work" size={23} weight={700} color="#ffd0c2" />
            </g>
            <g opacity={o}>
              <rect x={x2 - 38} y={384} width={76} height={52} rx={6} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="6 5" />
              <path d={`M${x2 - 38},${386} L${x2},${414} L${x2 + 38},${386}`} fill="none" stroke={DIM} strokeWidth={3} />
              <Cross x={x2} y={410} size={52} p={o} />
              <Label x={x2} y={476} text="outside effects" size={23} weight={700} color="#ffd0c2" />
            </g>
          </g>
        );
      })()}

      {/* the white flash of a restart */}
      {sw1 > 0 && <rect x={lerp(-400, 1400, sw1)} y={0} width={400} height={720} fill={`url(#${UID}-sweep)`} opacity={0.6} />}
      {sw1 > 0 && <rect x={0} y={0} width={1280} height={720} fill="#ffffff" opacity={bump(sw1) * 0.12} />}
      {sw2 > 0 && <rect x={lerp(-400, 1400, sw2)} y={0} width={400} height={720} fill={`url(#${UID}-sweep)`} opacity={0.45} />}
      {(() => {
        const g = s.get(scene.still);
        if (g <= 0.004) return null;
        return <rect x={MINI_PANEL.x - 8} y={MINI_PANEL.y - 8} width={MINI_PANEL.w + 16} height={MINI_PANEL.h + 16} rx={30} fill="none" stroke={GREEN_LIT} strokeOpacity={0.5 * g * (0.6 + 0.4 * Math.sin(t * 3))} strokeWidth={6} />;
      })()}
    </Camera>
  );
}
export const vizScene = () => scene;
