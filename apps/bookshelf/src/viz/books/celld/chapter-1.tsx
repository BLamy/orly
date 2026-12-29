// Celld, chapter 1: one shared database breaks into a field of cells; room-7 grows to fill the stage, shows its one
// thread, its await siding and its gap-free storage, steps back into a V8 isolate, and ends as one cell among thousands.
import { Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  Arrow,
  C,
  CastDefs,
  CellBox,
  Cross,
  Drum,
  ExampleTag,
  FONT,
  Label,
  NodeSlab,
  ReqDot,
  TEXT,
  clamp01,
  drumOf,
  lerp,
  seg,
  smooth,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'celld-1';
const on = (l: number, p: string) => voice.on(l, p);
const after = (l: number, p: string) => voice.after(l, p);

// --- layout ----------------------------------------------------------------------------------------------------
const N = 24;
const ANA = 1;
const DOC = 3;
const R7 = 5;
const NAMES: Record<number, string> = { [ANA]: 'ana', [DOC]: 'plan.doc', [R7]: 'room-7' };

type Box = { cx: number; cy: number; s: number; h: number };

// line 0: an 8 by 3 grid across the stage
const G0 = { x0: 115, y0: 150, s: 112, pitch: 134 };
const grid0 = (i: number): Box => ({
  cx: G0.x0 + (i % 8) * G0.pitch + G0.s / 2,
  cy: G0.y0 + Math.floor(i / 8) * G0.pitch + G0.s / 2,
  s: G0.s,
  h: G0.s,
});

// the big room-7
const BIG: Box = { cx: 640, cy: 300, s: 480, h: 440 };
const BX0 = BIG.cx - BIG.s / 2; // 400
const BX1 = BIG.cx + BIG.s / 2; // 880
const THREAD_Y = 270;
const DOOR_X = BX0;
const BIG_DRUM = drumOf(BIG.cx, BIG.cy, BIG.s, BIG.h);
const STOR0 = 728;
const STOR1 = 852;
const SIDING = { x: 622, y: 184 };

// line 5: room-7 on the left
const LEFT: Box = { cx: 290, cy: 300, s: 360, h: 360 };
const LEFT_DRUM = drumOf(LEFT.cx, LEFT.cy, LEFT.s, LEFT.h);

// line 6: three compartments in one isolate
const ISO = { x: 120, y: 92, w: 1040, h: 390 };
const isoBox = (k: number): Box => ({ cx: 330 + k * 310, cy: 262, s: 190, h: 190 });

// line 7: a 6 by 4 field on the right, the ghost of the shared drum on the left
const F = { x0: 668, y0: 130, s: 78, pitch: 92 };
const field = (i: number): Box => ({
  cx: F.x0 + (i % 6) * F.pitch + F.s / 2,
  cy: F.y0 + Math.floor(i / 6) * F.pitch + F.s / 2,
  s: F.s,
  h: F.s,
});
const GHOST = { cx: 330, cy: 250, rx: 150, h: 170 };

// line 8: three node slabs with a 9 by 6 grid of small cells on each
const SLABS = [70, 460, 850].map((x) => ({ x, y: 404, w: 360, h: 62 }));
const TINY = 30;
const TP = 38;
const slot = (k: number, col: number, row: number): Box => ({
  cx: SLABS[k].x + 13 + col * TP + TINY / 2,
  cy: 396 - (6 - row) * TP + 8 + TINY / 2,
  s: TINY,
  h: TINY,
});
const rand = mulberry32(71);
const ALL_SLOTS: { k: number; col: number; row: number }[] = [];
for (let k = 0; k < 3; k++) for (let row = 0; row < 6; row++) for (let col = 0; col < 9; col++) ALL_SLOTS.push({ k, col, row });
// room-7 goes top row of the right slab; the others take random slots
const R7_SLOT = { k: 2, col: 4, row: 0 };
const free = ALL_SLOTS.filter((sl) => !(sl.k === R7_SLOT.k && sl.col === R7_SLOT.col && sl.row === R7_SLOT.row));
for (let i = free.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [free[i], free[j]] = [free[j], free[i]];
}
const ORIG_SLOT = Array.from({ length: N }, (_, i) => (i === R7 ? R7_SLOT : free[i < R7 ? i : i - 1]));
const EXTRA = free.slice(N - 1).map((sl) => ({ ...sl, order: rand() }));
const slabBox = (i: number): Box => {
  const sl = ORIG_SLOT[i];
  return slot(sl.k, sl.col, sl.row);
};

// shards: where each cell starts, inside the big shared drum
const SHARED = { cx: 640, cy: 205, rx: 200, h: 200 };
const SHARD = Array.from({ length: N }, () => ({
  x: SHARED.cx + (rand() - 0.5) * 300,
  y: SHARED.cy + 30 + rand() * 170,
}));
// the crowd of users jammed against the shared drum
const CROWD = Array.from({ length: N }, (_, i) => {
  const a = Math.PI * (0.05 + 0.9 * (i / (N - 1))) + (rand() - 0.5) * 0.12;
  const rr = 1 + rand() * 0.18;
  return {
    x: SHARED.cx - Math.cos(a) * (SHARED.rx + 40) * rr,
    y: SHARED.cy + SHARED.h * 0.55 + Math.sin(a) * 150 * rr,
    ph: rand() * 6.283,
  };
});
// the jam at the ghost drum in line 7
const JAM = Array.from({ length: N }, (_, i) => {
  const a = Math.PI * (0.1 + 0.8 * (i / (N - 1)));
  const rr = 0.9 + rand() * 0.35;
  return {
    x: GHOST.cx - Math.cos(a) * (GHOST.rx + 30) * rr,
    y: GHOST.cy + GHOST.h * 0.6 + Math.sin(a) * 110 * rr,
    ph: rand() * 6.283,
  };
});

// --- timeline ----------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, v = 0) => tl.channel<number>(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const clock = n('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 -------------------------------------------------------------------------------------------------------
  const sharedIn = n('sharedIn', 1);
  const crack = n('crack');
  const split = n('split');
  const spread = n('spread');
  const nameAna = n('nameAna');
  const nameDoc = n('nameDoc');
  const nameR7 = n('nameR7');
  const exTag = n('exTag');
  tl.tween(crack, 1, { at: on(0, 'share') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(split, 1, { at: on(0, 'splits'), dur: 1.5, ease: ease.move });
  tl.tween(spread, 1, { at: on(0, 'cells') + 0.3, dur: 1.6, ease: ease.move });
  up(nameAna, on(0, 'user') - 0.1, 0.5, ease.pop);
  up(exTag, on(0, 'user'), 0.5);
  up(nameDoc, on(0, 'document') - 0.1, 0.5, ease.pop);
  up(nameR7, on(0, 'chat') - 0.05, 0.5, ease.pop);
  down(nameAna, voice.end(0) + 0.5, 0.5);
  down(nameDoc, voice.end(0) + 0.5, 0.5);

  // line 1 -------------------------------------------------------------------------------------------------------
  const fall = n('fall');
  const focus = n('focus');
  const doName = n('doName');
  const namePulse = n('namePulse');
  const door = n('door');
  const req1 = n('req1');
  const drumIn = n('drumIn');
  const wall = n('wall');
  const privLbl = n('privLbl');
  const nb = n('nb');
  const nbShot = n('nbShot');
  tl.tween(fall, 1, { at: on(1, 'cell') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(focus, 1, { at: on(1, 'cell') - 0.1, dur: 1.4, ease: ease.move });
  up(doName, on(1, 'durable'), 0.6);
  tl.tween(namePulse, 1, { at: on(1, 'name'), dur: 0.9, ease: ease.linear });
  up(door, on(1, 'serves'), 0.5);
  tl.tween(req1, 1, { at: on(1, 'serves'), dur: 2.2, ease: ease.linear });
  up(drumIn, on(1, 'private') - 0.1, 0.6, ease.pop);
  tl.tween(wall, 1, { at: on(1, 'private') + 0.3, dur: 1.0, ease: ease.draw });
  up(privLbl, on(1, 'SQLite'), 0.5);
  up(nb, on(1, 'that') - 0.2, 0.5);
  tl.tween(nbShot, 1, { at: on(1, 'other'), dur: 1.3, ease: ease.linear });
  down(doName, voice.end(1) + 0.3);
  down(privLbl, voice.end(1) + 0.3);
  down(nb, voice.end(1) + 0.3);

  // line 2 -------------------------------------------------------------------------------------------------------
  const thread = n('thread');
  const threadLbl = n('threadLbl');
  const abIn = n('abIn');
  const aStep = n('aStep');
  const notBoth = n('notBoth');
  const sqliteLbl = n('sqliteLbl');
  up(sqliteLbl, voice.end(1) + 0.3, 0.5);
  tl.tween(thread, 1, { at: on(2, 'runs'), dur: 1.2, ease: ease.draw });
  up(threadLbl, on(2, 'exactly'), 0.5);
  tl.tween(abIn, 1, { at: on(2, 'two') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(aStep, 1, { at: on(2, 'never'), dur: 0.7, ease: ease.move });
  up(notBoth, on(2, 'execute'), 0.4, ease.pop);
  down(notBoth, voice.end(2) + 0.3);

  // line 3 -------------------------------------------------------------------------------------------------------
  const aRun = n('aRun');
  const sidingIn = n('sidingIn');
  const aPark = n('aPark');
  const svc = n('svc');
  const call = n('call');
  const bRun = n('bRun');
  const onlyAwait = n('onlyAwait');
  tl.tween(aRun, 1, { at: on(3, 'runs'), dur: 0.8, ease: ease.move });
  up(sidingIn, on(3, 'until'), 0.5);
  tl.tween(aPark, 1, { at: on(3, 'awaits'), dur: 0.7, ease: ease.move });
  up(svc, on(3, 'call') - 0.1, 0.5);
  tl.tween(call, 0.5, { at: on(3, 'another'), dur: 0.8, ease: ease.move });
  tl.tween(bRun, 1, { at: on(3, 'second') - 0.4, dur: 1.4, ease: ease.move });
  up(onlyAwait, on(3, 'only'), 0.5);

  // line 4 -------------------------------------------------------------------------------------------------------
  const aBack = n('aBack');
  const solid = n('solid');
  const aStore = n('aStore');
  const bBump = n('bBump');
  const lock = n('lock');
  const consistent = n('consistent');
  tl.tween(call, 1, { at: voice.end(3) - 0.1, dur: 0.7, ease: ease.move });
  down(svc, on(4, 'different'), 0.5);
  down(onlyAwait, on(4, 'different'), 0.5);
  tl.tween(aBack, 1, { at: on(4, 'storage') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(solid, 1, { at: on(4, 'is'), dur: 0.8, ease: ease.move });
  tl.tween(aStore, 1, { at: on(4, 'storage#2'), dur: 4.2, ease: ease.linear });
  tl.tween(bBump, 1, { at: on(4, 'synchronous'), dur: 0.9, ease: ease.linear });
  up(lock, on(4, 'synchronous'), 0.5, ease.pop);
  up(consistent, on(4, 'stays') - 0.1, 0.7);

  // line 5 -------------------------------------------------------------------------------------------------------
  const innerOut = n('innerOut');
  const toLeft = n('toLeft');
  const lid = n('lid');
  const looks = n('looks');
  const peel = n('peel');
  const rust = n('rust');
  const rustBar = n('rustBar');
  const fileArrow = n('fileArrow');
  const fileLbl = n('fileLbl');
  tl.tween(innerOut, 1, { at: voice.end(4) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(toLeft, 1, { at: voice.at(5) - 0.2, dur: 1.2, ease: ease.move });
  up(lid, on(5, 'storage') - 0.1, 0.7);
  up(looks, on(5, 'look') - 0.05, 0.5);
  tl.tween(peel, 1, { at: on(5, 'underneath'), dur: 1.0, ease: ease.move });
  up(rust, on(5, 'underneath') + 0.3, 0.6);
  tl.tween(rustBar, 1, { at: on(5, 'synchronous'), dur: 1.2, ease: ease.linear });
  tl.tween(fileArrow, 1, { at: on(5, 'writing'), dur: 0.8, ease: ease.draw });
  up(fileLbl, on(5, 'own') - 0.1, 0.5);
  const codeOut = n('codeOut');
  tl.tween(codeOut, 1, { at: voice.end(5) + 0.1, dur: 0.6, ease: ease.move });

  // line 6 -------------------------------------------------------------------------------------------------------
  const toIso = n('toIso');
  const objLbl = n('objLbl');
  const drumPulse = n('drumPulse');
  const iso = n('iso');
  const isoLbl = n('isoLbl');
  const host = n('host');
  const moreLbl = n('moreLbl');
  const made = n('made');
  const flash = n('flash');
  const rq1 = n('rq1');
  const reused = n('reused');
  const rq2 = n('rq2');
  const exTag2 = n('exTag2');
  tl.tween(toIso, 1, { at: on(6, 'inside') - 0.1, dur: 1.3, ease: ease.move });
  up(objLbl, on(6, 'object'), 0.5);
  tl.tween(drumPulse, 1, { at: on(6, 'SQLite'), dur: 1.0, ease: ease.linear });
  tl.tween(iso, 1, { at: on(6, 'inside'), dur: 1.6, ease: ease.draw });
  up(isoLbl, on(6, 'V8'), 0.6);
  tl.tween(host, 1, { at: on(6, 'host') - 0.2, dur: 1.1, ease: ease.move });
  up(moreLbl, on(6, 'several'), 0.5);
  up(exTag2, on(6, 'several'), 0.5);
  up(made, on(6, 'made'), 0.4);
  tl.tween(flash, 1, { at: on(6, 'made'), dur: 0.9, ease: ease.enter });
  tl.tween(rq1, 1, { at: on(6, 'made') - 0.6, dur: 1.0, ease: ease.move });
  tl.tween(rq2, 1, { at: on(6, 'reused') - 0.6, dur: 1.0, ease: ease.move });
  up(reused, on(6, 'reused'), 0.5);

  // line 7 -------------------------------------------------------------------------------------------------------
  const isoOut = n('isoOut');
  const toField = n('toField');
  const fieldPop = n('fieldPop');
  const links = n('links');
  const ghost = n('ghost');
  const jam = n('jam');
  const xOut = n('xOut');
  const designed = n('designed');
  tl.tween(isoOut, 1, { at: voice.end(6) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(toField, 1, { at: voice.at(7) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(fieldPop, 1, { at: on(7, 'cells'), dur: 1.4, ease: ease.move });
  tl.tween(links, 1, { at: on(7, 'share'), dur: 1.2, ease: ease.move });
  up(ghost, on(7, 'contention') - 0.1, 0.7);
  tl.tween(jam, 1, { at: on(7, 'contention'), dur: 1.0, ease: ease.move });
  tl.tween(xOut, 1, { at: on(7, 'designed'), dur: 0.7, ease: ease.draw });
  up(designed, on(7, 'designed'), 0.5, ease.pop);
  const ghostOut = n('ghostOut');
  tl.tween(ghostOut, 1, { at: voice.end(7) + 0.1, dur: 0.7, ease: ease.move });

  // line 8 -------------------------------------------------------------------------------------------------------
  const toSlab = n('toSlab');
  const slabsIn = n('slabsIn');
  const slabLit = n('slabLit');
  const machLbl = n('machLbl');
  const more = n('more');
  const thouLbl = n('thouLbl');
  const r7Tag = n('r7Tag');
  const ask = n('ask');
  tl.tween(slabsIn, 1, { at: on(8, 'object') - 0.2, dur: 0.9, ease: ease.enter });
  tl.tween(toSlab, 1, { at: on(8, 'object'), dur: 1.5, ease: ease.move });
  up(slabLit, on(8, 'fleet'), 0.6);
  up(machLbl, on(8, 'ordinary'), 0.5);
  tl.tween(more, 1, { at: on(8, 'thousands'), dur: 1.4, ease: ease.move });
  up(thouLbl, on(8, 'thousands'), 0.5);
  up(r7Tag, on(8, 'object') + 1.2, 0.5);
  up(ask, on(8, 'alive') - 0.1, 0.7);

  return {
    tl,
    clock,
    sharedIn,
    crack,
    split,
    spread,
    nameAna,
    nameDoc,
    nameR7,
    exTag,
    fall,
    focus,
    doName,
    namePulse,
    door,
    req1,
    drumIn,
    wall,
    privLbl,
    nb,
    nbShot,
    thread,
    threadLbl,
    abIn,
    aStep,
    notBoth,
    sqliteLbl,
    aRun,
    sidingIn,
    aPark,
    svc,
    call,
    bRun,
    onlyAwait,
    aBack,
    solid,
    aStore,
    bBump,
    lock,
    consistent,
    innerOut,
    toLeft,
    lid,
    looks,
    peel,
    rust,
    rustBar,
    fileArrow,
    fileLbl,
    codeOut,
    toIso,
    objLbl,
    drumPulse,
    iso,
    isoLbl,
    host,
    moreLbl,
    made,
    flash,
    rq1,
    reused,
    rq2,
    exTag2,
    isoOut,
    toField,
    fieldPop,
    links,
    ghost,
    jam,
    xOut,
    designed,
    ghostOut,
    toSlab,
    slabsIn,
    slabLit,
    machLbl,
    more,
    thouLbl,
    r7Tag,
    ask,
  };
}
const scene = buildScene();
type Sc = typeof scene;

const lerpBox = (a: Box, b: Box, u: number): Box => ({
  cx: lerp(a.cx, b.cx, u),
  cy: lerp(a.cy, b.cy, u),
  s: lerp(a.s, b.s, u),
  h: lerp(a.h, b.h, u),
});

// --- render --------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const k = scene as Sc;
  const t = g(k.clock);

  const split = g(k.split);
  const fall = g(k.fall);
  const focus = g(k.focus);
  const toLeft = g(k.toLeft);
  const toIso = g(k.toIso);
  const toField = g(k.toField);
  const toSlab = g(k.toSlab);
  const fieldPop = g(k.fieldPop);
  const host = g(k.host);
  const isoOut = g(k.isoOut);

  // the hero's box through the whole chapter
  let r7 = grid0(R7);
  const sh0: Box = { cx: SHARD[R7].x, cy: SHARD[R7].y, s: 26, h: 26 };
  r7 = lerpBox(sh0, r7, smooth(clamp01(split * 1.4 - (R7 / N) * 0.4)));
  r7 = lerpBox(r7, BIG, focus);
  r7 = lerpBox(r7, LEFT, toLeft);
  r7 = lerpBox(r7, isoBox(0), toIso);
  r7 = lerpBox(r7, field(R7), toField);
  r7 = lerpBox(r7, slabBox(R7), toSlab);
  const isBig = focus > 0.5 && toLeft < 0.01;

  // --- line 0: the shared drum and its crowd ---------------------------------------------------------------------
  const sharedO = 1 - seg(split, 0, 0.45);
  const crack = g(k.crack);
  const spread = g(k.spread);

  // the 24 cells (room-7 drawn separately, on top)
  const cellEls: JSX.Element[] = [];
  const dotEls: JSX.Element[] = [];
  for (let i = 0; i < N; i++) {
    if (i === R7) continue;
    const u = smooth(clamp01(split * 1.4 - (i / N) * 0.4));
    const a0: Box = { cx: SHARD[i].x, cy: SHARD[i].y, s: 26, h: 26 };
    let b = lerpBox(a0, grid0(i), u);
    // falls away in line 1
    const fi = smooth(clamp01(fall * 1.5 - ((i * 7) % N) / N * 0.5));
    b = { ...b, cy: b.cy + 340 * fi * fi };
    let o = clamp01(u * 3) * (1 - fi);
    // ana and plan.doc come back as compartments of the isolate
    if ((i === ANA || i === DOC) && host > 0) {
      const kk = i === ANA ? 1 : 2;
      const hu = smooth(clamp01(host * 1.6 - (kk - 1) * 0.6));
      const ib = isoBox(kk);
      b = { cx: ib.cx, cy: ib.cy, s: ib.s * lerp(0.4, 1, hu), h: ib.h * lerp(0.4, 1, hu) };
      o = hu;
      if (toField > 0) {
        b = lerpBox(ib, field(i), toField);
        o = 1;
      }
    }
    // the field in line 7
    if (fieldPop > 0 && !(i === ANA || i === DOC)) {
      const pu = smooth(clamp01(fieldPop * 1.6 - (i / N) * 0.6));
      const fb = field(i);
      b = { cx: fb.cx, cy: fb.cy, s: fb.s * lerp(0.3, 1, pu), h: fb.h * lerp(0.3, 1, pu) };
      o = pu;
    }
    if (toSlab > 0 && (fieldPop > 0 || i === ANA || i === DOC)) {
      b = lerpBox(i === ANA || i === DOC ? field(i) : b, slabBox(i), toSlab);
      if (!(i === ANA || i === DOC)) b = lerpBox(field(i), slabBox(i), toSlab);
    }
    const named = i === ANA ? g(k.nameAna) : i === DOC ? g(k.nameDoc) : 0;
    const inIso = (i === ANA || i === DOC) && host > 0 && toField < 0.5;
    cellEls.push(
      <CellBox
        key={`c${i}`}
        id={ID}
        cx={b.cx}
        cy={b.cy}
        s={b.s}
        h={b.h}
        o={o}
        glow={named * 0.8}
        ring={named}
        name={inIso ? NAMES[i] : undefined}
        nameSize={30}
      />,
    );

    // each cell's user: from the crowd to the cell's door, then the field's links
    const crowd = CROWD[i];
    const sp = smooth(clamp01(spread * 1.5 - (i / N) * 0.5));
    const jx = Math.sin(t * 3.1 + crowd.ph) * 3 * (1 - sp);
    const jy = Math.cos(t * 2.7 + crowd.ph) * 3 * (1 - sp);
    const door0 = grid0(i);
    let dx = lerp(crowd.x + jx, door0.cx - door0.s / 2, sp);
    let dy = lerp(crowd.y + jy, door0.cy, sp);
    let dO = 1 - fi;
    if (fieldPop > 0) {
      const fb = field(i);
      const lk = smooth(clamp01(g(k.links) * 1.5 - (i / N) * 0.5));
      dx = fb.cx - fb.s / 2;
      dy = fb.cy;
      dO = lk * (1 - toSlab);
    }
    if (dO > 0.01) dotEls.push(<ReqDot key={`d${i}`} id={ID} x={dx} y={dy} r={fieldPop > 0 ? 8 : 10} o={dO} />);
  }
  // room-7's own user dot
  {
    const crowd = CROWD[R7];
    const sp = smooth(clamp01(spread * 1.5 - (R7 / N) * 0.5));
    const g0 = grid0(R7);
    const dx = lerp(crowd.x + Math.sin(t * 3.1 + crowd.ph) * 3 * (1 - sp), g0.cx - g0.s / 2, sp);
    const dy = lerp(crowd.y, g0.cy, sp);
    const o0 = 1 - focus;
    if (o0 > 0.01) dotEls.push(<ReqDot key="dR7" id={ID} x={dx} y={dy} r={10} o={o0} />);
    if (fieldPop > 0) {
      const fb = field(R7);
      const lk = smooth(clamp01(g(k.links) * 1.5 - (R7 / N) * 0.5));
      const o1 = lk * (1 - toSlab);
      if (o1 > 0.01) dotEls.push(<ReqDot key="dR7f" id={ID} x={fb.cx - fb.s / 2} y={fb.cy} r={8} o={o1} />);
    }
  }

  // --- line 8: extra cells, so there are thousands ---------------------------------------------------------------
  const more = g(k.more);
  const extraEls: JSX.Element[] = [];
  if (more > 0) {
    EXTRA.forEach((sl, j) => {
      const u = smooth(clamp01(more * 1.6 - sl.order * 0.6));
      if (u <= 0.01) return;
      const b = slot(sl.k, sl.col, sl.row);
      const ss = TINY * lerp(0.2, 1, u);
      extraEls.push(
        <g key={`e${j}`} opacity={u}>
          <rect x={b.cx - ss / 2} y={b.cy - ss / 2} width={ss} height={ss} rx={ss * 0.18} fill={`url(#${ID}-cell)`} />
          <rect x={b.cx + ss * 0.08} y={b.cy + ss * 0.12} width={ss * 0.28} height={ss * 0.26} rx={ss * 0.08} fill={C.drum} opacity={0.9} />
        </g>,
      );
    });
  }

  // --- the big room-7's insides --------------------------------------------------------------------------------
  const innerO = 1 - g(k.innerOut);
  const door = g(k.door) * (isBig ? 1 : 0);
  const thread = g(k.thread);
  const solid = g(k.solid);
  const drumIn = g(k.drumIn);
  const wall = g(k.wall);
  const r7Drum = drumOf(r7.cx, r7.cy, r7.s, r7.h);
  const drumO = focus < 0.5 ? 1 : drumIn;
  const consistent = g(k.consistent);
  const drumPulse = g(k.drumPulse);

  // A and B
  const abIn = g(k.abIn);
  const aStep = g(k.aStep);
  const aRun = g(k.aRun);
  const aPark = g(k.aPark);
  const aBack = g(k.aBack);
  const aStore = g(k.aStore);
  const bRun = g(k.bRun);
  const bBump = g(k.bBump);
  let ax = lerp(70, 352, abIn);
  let ay = lerp(210, THREAD_Y - 34, abIn);
  ax = lerp(ax, 470, aStep);
  ay = lerp(ay, THREAD_Y, aStep);
  ax = lerp(ax, SIDING.x, aRun);
  ay = lerp(ay, SIDING.y, aPark);
  ax = lerp(ax, 760, aBack);
  ay = lerp(ay, THREAD_Y, aBack);
  ax = lerp(ax, 836, aStore);
  let bx = lerp(70, 352, abIn);
  const by0 = lerp(330, THREAD_Y + 34, abIn);
  let by = lerp(by0, THREAD_Y, aStep);
  bx = lerp(bx, 360, aStep);
  bx = lerp(bx, 692, smooth(bRun));
  const bump = Math.sin(Math.PI * clamp01(bBump)) * 22;
  bx += bump;
  const abO = abIn * innerO;

  // the call out to another service
  const call = g(k.call);
  const svcO = g(k.svc) * innerO;
  const SVC = { x: 70, y: 112, w: 262, h: 64 };
  const callA = { x: SIDING.x - 14, y: SIDING.y - 14 };
  const callB = { x: SVC.x + SVC.w, y: SVC.y + SVC.h / 2 };
  const cu = call <= 0.5 ? call * 2 : 2 - call * 2;
  const callDot = { x: lerp(callA.x, callB.x, cu), y: lerp(callA.y, callB.y, cu) };

  // the request in line 1: in through the door, an answer back out
  const req1 = g(k.req1);
  const rIn = seg(req1, 0, 0.45);
  const rOut = seg(req1, 0.55, 1);
  const reqX = req1 < 0.5 ? lerp(120, 560, smooth(rIn)) : lerp(560, 120, smooth(rOut));
  const reqO = (req1 > 0 && req1 < 1 ? 1 : 0) * Math.min(1, seg(req1, 0, 0.08) * 1 + 0) * (1 - seg(req1, 0.92, 1));

  // neighbour cell bounced off the wall
  const nbO = g(k.nb);
  const nbShot = g(k.nbShot);
  const NB = { cx: 1150, cy: 150, s: 104 };
  const WALL_HIT = { x: BIG_DRUM.cx + BIG_DRUM.rx + 16, y: BIG_DRUM.cy + 20 };
  const nbA = { x: NB.cx - NB.s / 2 - 6, y: NB.cy + 18 };
  const goIn = seg(nbShot, 0, 0.45);
  const goBack = seg(nbShot, 0.45, 1);
  const shotU = nbShot < 0.45 ? smooth(goIn) : 1 - smooth(goBack) * 0.45;
  const shotX = lerp(nbA.x, WALL_HIT.x, shotU);
  const shotY = lerp(nbA.y, WALL_HIT.y, shotU);
  const hitFlash = nbShot > 0.4 ? Math.max(0, 1 - Math.abs(nbShot - 0.5) * 4) : 0;

  // --- line 5: the code lid and the Rust underneath -------------------------------------------------------------
  const codeO = 1 - g(k.codeOut);
  const lid = g(k.lid) * codeO;
  const peel = g(k.peel);
  const rust = g(k.rust) * codeO;
  const LID = { x: 540, y: 150, w: 680, h: 104 };
  const lidY = lerp(LID.y, 64, peel);
  const lidSy = lerp(1, 0.86, peel);
  const RUST = { x: 540, y: 206, w: 680, h: 150 };

  // --- line 6: the isolate --------------------------------------------------------------------------------------
  const isoO = (1 - isoOut);
  const isoP = g(k.iso);
  const isoLen = 2 * (ISO.w + ISO.h);

  // --- line 7: the ghost of the shared drum --------------------------------------------------------------------
  const ghostO = g(k.ghost) * (1 - g(k.ghostOut));
  const jam = g(k.jam);
  const xOut = g(k.xOut);

  // --- line 8 ---------------------------------------------------------------------------------------------------
  const slabsIn = g(k.slabsIn);
  const slabLit = g(k.slabLit);

  const r7Breath = 0.5 + 0.5 * Math.sin(t * 1.6);
  const r7Glow = isBig ? 0.35 + 0.15 * r7Breath : toSlab > 0.5 ? 0.9 : g(k.nameR7) * 0.8 + (fieldPop > 0 ? 0.5 : 0);
  const r7Ring = toSlab > 0.5 ? 1 : g(k.nameR7) * (1 - focus) + (fieldPop > 0 && toSlab < 0.5 ? 0.7 : 0);
  const r7NameInside = r7.s >= 150;

  return (
    <g>
      <CastDefs id={ID} />

      {/* line 0: the one shared database ------------------------------------------------------------------- */}
      {sharedO > 0.01 && (
        <g opacity={sharedO}>
          <ellipse cx={SHARED.cx} cy={SHARED.cy + SHARED.h * 0.6} rx={SHARED.rx * 1.5} ry={SHARED.h * 0.9} fill={`url(#${ID}-red)`} opacity={0.35 + 0.15 * Math.sin(t * 4)} />
          <Drum id={ID} cx={SHARED.cx} cy={SHARED.cy} rx={SHARED.rx * lerp(1, 1.08, split)} h={SHARED.h} fill={`url(#${ID}-bigdrum)`} top="#a9b3c4" />
          {crack > 0.01 && (
            <polyline
              points={[
                [SHARED.cx - 30, SHARED.cy + 8],
                [SHARED.cx - 8, SHARED.cy + 60],
                [SHARED.cx - 40, SHARED.cy + 110],
                [SHARED.cx + 6, SHARED.cy + 160],
                [SHARED.cx - 18, SHARED.cy + 222],
              ]
                .map(([x, y], j, arr) => {
                  const lim = crack * (arr.length - 1);
                  if (j <= lim) return `${x},${y}`;
                  const p = arr[j - 1];
                  const f = lim - (j - 1);
                  return f > 0 ? `${lerp(p[0], x, f)},${lerp(p[1], y, f)}` : '';
                })
                .join(' ')}
              fill="none"
              stroke="#0a0e1a"
              strokeWidth={7}
              strokeLinejoin="round"
            />
          )}
          <Label x={SHARED.cx} y={112} text="one shared database" size={34} o={1} />
        </g>
      )}

      {/* line 7: the ghost drum with its jam */}
      {ghostO > 0.01 && (
        <g opacity={ghostO}>
          <g opacity={0.55}>
            <Drum id={ID} cx={GHOST.cx} cy={GHOST.cy} rx={GHOST.rx} h={GHOST.h} fill={`url(#${ID}-bigdrum)`} top="#a9b3c4" />
          </g>
          {JAM.map((d, i) => {
            const cr = CROWD[i];
            const ju = smooth(clamp01(jam * 1.4 - (i / N) * 0.4));
            const x = lerp(cr.x - 300, d.x, ju) + Math.sin(t * 4 + d.ph) * 3;
            const y = lerp(cr.y + 60, d.y, ju) + Math.cos(t * 3.4 + d.ph) * 3;
            return <ReqDot key={i} id={ID} x={x} y={y} r={10} o={ju} />;
          })}
          <Label x={GHOST.cx} y={GHOST.cy - 70} text="contention" size={36} color={C.stopHi} weight={700} />
          <Cross x={GHOST.cx} y={GHOST.cy + 90} r={140} p={xOut} width={12} />
        </g>
      )}

      {/* line 6: the isolate around the compartments */}
      {isoP > 0.01 && isoO > 0.01 && (
        <g opacity={isoO}>
          <rect
            x={ISO.x}
            y={ISO.y}
            width={ISO.w}
            height={ISO.h}
            rx={34}
            fill="#a78bfa"
            fillOpacity={0.06 * isoP}
            stroke="#c4b5fd"
            strokeOpacity={0.8}
            strokeWidth={4}
            strokeDasharray={`${isoLen * isoP} ${isoLen}`}
          />
          <Label x={ISO.x + 34} y={ISO.y + 50} text="V8 isolate = one JS heap" size={32} anchor="start" color="#ddd6fe" o={g(k.isoLbl)} />
          <ExampleTag x={ISO.x + ISO.w - 30} y={ISO.y + 46} text="made-up names" anchor="end" o={g(k.exTag2)} />
          
          <Label x={isoBox(0).cx} y={isoBox(0).cy + 190} text={g(k.reused) > 0.5 ? 'reused: same object' : 'made on activation'} size={28} color={C.reqHi} o={g(k.made) * (g(k.reused) > 0.5 ? seg(g(k.reused), 0.5, 1) : 1 - seg(g(k.reused), 0, 0.5))} />
          <Label x={(isoBox(1).cx + isoBox(2).cx) / 2} y={isoBox(1).cy + 146} text="more cells, same isolate" size={28} o={g(k.moreLbl)} />
        </g>
      )}

      {/* the cells, their users, and the slabs ---------------------------------------------------------------- */}
      {slabsIn > 0.01 &&
        SLABS.map((sb, j) => (
          <NodeSlab key={j} id={ID} x={sb.x} y={sb.y + (1 - slabsIn) * 60} w={sb.w} h={sb.h} o={slabsIn} lit={slabLit} leds={t * 0.7 + j * 0.3} />
        ))}
      {cellEls}
      {extraEls}
      {dotEls}

      {/* each user's own line to its own cell in line 7 */}
      {g(k.designed) > 0.01 && <Label x={F.x0 + 270} y={F.y0 - 30} text="designed out" size={34} color={C.ok} weight={700} o={g(k.designed) * (1 - toSlab)} />}

      {/* room-7, the hero */}
      <CellBox
        id={ID}
        cx={r7.cx}
        cy={r7.cy}
        s={r7.s}
        h={r7.h}
        o={clamp01(split * 3)}
        glow={r7Glow + drumPulse * 0}
        ring={r7Ring}
        name={r7NameInside ? 'room-7' : undefined}
        nameSize={36}
        drumO={drumO}
      />
      {/* room-7's name above it while it is small */}
      <Label
        x={r7.cx}
        y={r7.cy - r7.s / 2 - 18}
        text="room-7"
        size={toSlab > 0.5 ? 28 : 30}
        o={g(k.nameR7) * (1 - focus) + (toSlab > 0.5 ? g(k.r7Tag) : 0)}
      />
      <ExampleTag x={G0.x0 + 8 * G0.pitch - 22} y={G0.y0 - 22} text="made-up names" anchor="end" o={g(k.exTag) * (1 - focus)} />
      {isBig && <ExampleTag x={BX1 + 18} y={BIG.cy - BIG.h / 2 + 40} text="an example" o={1 - g(k.innerOut)} />}
      {toSlab > 0.5 && <ExampleTag x={r7.cx + 56} y={r7.cy - r7.s / 2 - 22} text="an example" o={g(k.r7Tag)} />}

      {/* the drum's glow when it is consistent */}
      {consistent > 0.01 && (
        <circle cx={r7Drum.cx} cy={r7Drum.cy + r7Drum.h * 0.6} r={r7Drum.rx * 2.4} fill={`url(#${ID}-green)`} opacity={consistent * (0.8 + 0.2 * Math.sin(t * 2.4)) * innerO} />
      )}
      {consistent > 0.01 && innerO > 0.01 && (
        <ellipse cx={r7Drum.cx} cy={r7Drum.cy} rx={r7Drum.rx} ry={r7Drum.rx * 0.28} fill={C.ok} opacity={consistent * 0.75 * innerO} />
      )}
      {drumPulse > 0.01 && drumPulse < 1 && (
        <circle cx={r7Drum.cx} cy={r7Drum.cy + r7Drum.h / 2} r={r7Drum.rx * (1 + drumPulse * 1.2)} fill="none" stroke={C.drum} strokeWidth={4} opacity={1 - drumPulse} />
      )}

      {/* line 1: the door, the request, the drum's wall, the neighbour --------------------------------------- */}
      {isBig && (
        <g opacity={innerO}>
          {door > 0.01 && (
            <g>
              <rect x={DOOR_X - 6} y={THREAD_Y - 48 * door} width={14} height={96 * door} fill={colors.BG} />
              <line x1={DOOR_X - 8} y1={THREAD_Y - 48 * door} x2={DOOR_X + 10} y2={THREAD_Y - 48 * door} stroke={C.req} strokeWidth={4} strokeLinecap="round" />
              <line x1={DOOR_X - 8} y1={THREAD_Y + 48 * door} x2={DOOR_X + 10} y2={THREAD_Y + 48 * door} stroke={C.req} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          {wall > 0.01 && (
            <rect
              x={BIG_DRUM.cx - BIG_DRUM.rx - 16}
              y={BIG_DRUM.cy - BIG_DRUM.rx * 0.28 - 16}
              width={BIG_DRUM.rx * 2 + 32}
              height={BIG_DRUM.h + BIG_DRUM.rx * 0.56 + 32}
              rx={22}
              fill="none"
              stroke="#ffe1f1"
              strokeWidth={8}
              strokeDasharray={`${wall * 640} 640`}
            />
          )}
        </g>
      )}
      <ReqDot id={ID} x={reqX} y={THREAD_Y} r={16} angle={req1 < 0.5 ? 0 : Math.PI} tail={26} o={reqO} />
      <Label x={370} y={152} text="cell =" size={34} anchor="end" o={g(k.doName)} />
      <Label x={370} y={194} text="durable object" size={34} anchor="end" o={g(k.doName)} />
      <Label x={908} y={404} text="private SQLite" size={30} anchor="start" o={g(k.privLbl)} />
      <Label x={908} y={440} text="database" size={30} anchor="start" o={g(k.privLbl)} />
      {nbO > 0.01 && (
        <g opacity={nbO}>
          <CellBox id={ID} cx={NB.cx} cy={NB.cy} s={NB.s} drum />
          <Label x={NB.cx} y={NB.cy + NB.s / 2 + 34} text="other cell" size={26} color={C.muted} />
          {nbShot > 0.01 && nbShot < 0.98 && <Arrow x1={nbA.x} y1={nbA.y} x2={shotX} y2={shotY} color={C.stopHi} width={5} head={20} />}
          {hitFlash > 0.01 && <circle cx={WALL_HIT.x} cy={WALL_HIT.y} r={30 + 20 * (1 - hitFlash)} fill={`url(#${ID}-red)`} opacity={hitFlash} />}
        </g>
      )}

      {/* line 2-4: the thread, A and B, the await siding, storage ------------------------------------------ */}
      {isBig && thread > 0.01 && (
        <g opacity={innerO}>
          <line x1={DOOR_X + 8} y1={THREAD_Y} x2={lerp(DOOR_X + 8, 862, thread)} y2={THREAD_Y} stroke="#fff3fa" strokeWidth={5} strokeLinecap="round" />
          {/* a light running along the thread */}
          {thread >= 1 && (
            <circle cx={lerp(DOOR_X + 20, 850, (t * 0.35) % 1)} cy={THREAD_Y} r={5} fill="#fff" opacity={0.7} />
          )}
          {g(k.sidingIn) > 0.01 && (
            <g opacity={g(k.sidingIn)}>
              <line x1={SIDING.x} y1={THREAD_Y} x2={SIDING.x} y2={SIDING.y + 24} stroke="#fff3fa" strokeWidth={4} strokeDasharray="7 7" />
              <circle cx={SIDING.x} cy={SIDING.y} r={25} fill="none" stroke="#fff3fa" strokeWidth={3} strokeDasharray="6 6" />
              <Label x={SIDING.x + 40} y={SIDING.y + 10} text="await" size={28} anchor="start" mono />
            </g>
          )}
          {solid > 0.01 && (
            <g>
              <line x1={STOR0} y1={THREAD_Y} x2={STOR1} y2={THREAD_Y} stroke="#ffffff" strokeWidth={lerp(5, 16, solid)} strokeLinecap="round" />
              <line x1={BIG_DRUM.cx} y1={THREAD_Y + 6} x2={BIG_DRUM.cx} y2={BIG_DRUM.cy - BIG_DRUM.rx * 0.28 - 16} stroke="#ffffff" strokeWidth={10 * solid} />
            </g>
          )}
        </g>
      )}
      <Label x={DOOR_X + 26} y={THREAD_Y - 30} text="one thread" size={28} anchor="start" o={g(k.threadLbl) * innerO * (1 - g(k.sidingIn) * 0) * (isBig ? 1 : 0)} />
      <Label x={SIDING.x} y={THREAD_Y + 52} text="only at an await" size={28} color={C.reqHi} o={g(k.onlyAwait) * innerO} />
      {svcO > 0.01 && (
        <g opacity={svcO}>
          <rect x={SVC.x} y={SVC.y} width={SVC.w} height={SVC.h} rx={14} fill="#1a2130" stroke={C.muted} strokeWidth={2} />
          <Label x={SVC.x + SVC.w / 2} y={SVC.y + 42} text="another service" size={28} />
          <line x1={callA.x} y1={callA.y} x2={callB.x} y2={callB.y} stroke={C.muted} strokeWidth={3} strokeDasharray="4 9" strokeLinecap="round" />
          {call > 0.02 && call < 0.98 && <circle cx={callDot.x} cy={callDot.y} r={8} fill={C.reqHi} />}
        </g>
      )}
      <ReqDot id={ID} x={bx} y={by} r={20} label="B" o={abO} />
      <ReqDot id={ID} x={ax} y={ay} r={20} label="A" o={abO} />
      <Label x={300} y={200} text="not both" size={32} color={C.stopHi} weight={700} o={g(k.notBoth) * innerO} />
      {g(k.lock) > 0.01 && innerO > 0.01 && (
        <g opacity={g(k.lock) * innerO}>
          <g transform={`translate(${(STOR0 + STOR1) / 2},${THREAD_Y - 46})`}>
            <rect x={-14} y={0} width={28} height={22} rx={4} fill="#ffffff" />
            <path d="M-8,0 V-8 A8,8 0 0 1 8,-8 V0" fill="none" stroke="#ffffff" strokeWidth={4} />
          </g>
          <Label x={908} y={THREAD_Y + 10} text="storage: no gap" size={30} anchor="start" />
        </g>
      )}
      <Label x={908} y={BIG_DRUM.cy + 52} text="consistent" size={32} anchor="start" color={C.ok} weight={700} o={consistent * innerO} />
      <Label x={r7Drum.cx - r7Drum.rx - 30} y={r7Drum.cy + r7Drum.h * 0.75} text="SQLite" size={28} anchor="end" color="#ffe1f1" o={g(k.sqliteLbl) * innerO * (isBig ? 1 : 0)} />

      {/* line 5: the lid of code and the Rust beneath ------------------------------------------------------- */}
      {rust > 0.01 && (
        <g opacity={rust}>
          <rect x={RUST.x} y={RUST.y} width={RUST.w} height={RUST.h} rx={16} fill="#2a1420" stroke={C.cellRim} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={RUST.x + 30} y={RUST.y + 64} text="Rust: runs to the end" size={38} anchor="start" />
          <rect x={RUST.x + 30} y={RUST.y + 98} width={RUST.w - 60} height={18} rx={9} fill="#ffffff" opacity={0.12} />
          <rect x={RUST.x + 30} y={RUST.y + 98} width={(RUST.w - 60) * g(k.rustBar)} height={18} rx={9} fill={C.drum} />
        </g>
      )}
      {lid > 0.01 && (
        <g opacity={lid} transform={`translate(${lerp(80, 0, smooth(g(k.lid)))},${lidY}) scale(1,${lidSy})`}>
          <rect x={LID.x} y={0} width={LID.w} height={LID.h} rx={16} fill="#141a26" stroke="#3b4660" strokeWidth={2} />
          <text x={LID.x + 28} y={64} fontSize={36} fill={TEXT} fontFamily={FONT.mono} fontWeight={600}>
            await storage.get()
          </text>
          <g transform={`translate(${LID.x + 432},${52}) rotate(${(t * 360) % 360})`}>
            <circle r={15} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeWidth={5} />
            <path d="M0,-15 A15,15 0 0 1 15,0" fill="none" stroke={C.req} strokeWidth={5} strokeLinecap="round" />
          </g>
          <Label x={LID.x + LID.w - 26} y={58} text="looks async" size={30} anchor="end" color={C.reqHi} o={g(k.looks)} />
        </g>
      )}
      <Arrow
        x1={RUST.x + 40}
        y1={RUST.y + RUST.h + 10}
        x2={LEFT_DRUM.cx + LEFT_DRUM.rx + 22}
        y2={LEFT_DRUM.cy + 10}
        p={g(k.fileArrow)}
        o={codeO}
        color={C.drum}
        width={7}
        head={22}
      />
      <Label x={LEFT.cx + LEFT.s / 2 + 18} y={LEFT_DRUM.cy + 74} text="room-7.sqlite" size={30} anchor="start" mono o={g(k.fileLbl) * codeO} />

      {/* line 6: two requests, the object made once and reused */}
      {(() => {
        const out: JSX.Element[] = [];
        const ib = isoBox(0);
        const enter = (u: number, key: string, label: string) => {
          if (u <= 0.01 || u >= 0.999) return;
          const x = lerp(40, ib.cx - ib.s / 2 + 8, smooth(u));
          out.push(<ReqDot key={key} id={ID} x={x} y={ib.cy - 30} r={18} label={label} angle={0} tail={24} o={(1 - seg(u, 0.85, 1)) * isoO} />);
        };
        enter(g(k.rq1), 'q1', '1');
        enter(g(k.rq2), 'q2', '2');
        const f = g(k.flash);
        if (f > 0.01 && f < 0.999)
          out.push(<rect key="fl" x={ib.cx - ib.s / 2 - 30 * f} y={ib.cy - ib.h / 2 - 30 * f} width={ib.s + 60 * f} height={ib.h + 60 * f} rx={40} fill="none" stroke="#ffffff" strokeWidth={6} opacity={1 - f} />);
        return out;
      })()}

      <Label x={r7.cx} y={r7.cy + r7.h / 2 + 44} text="object: room-7" size={28} o={g(k.objLbl) * isoO} />
      {/* line 8: names */}
      <Label x={640} y={498} text="ordinary machines" size={30} color={TEXT} o={g(k.machLbl)} />
      <Label x={70} y={150} text="thousands of cells" size={28} anchor="start" o={g(k.thouLbl)} />
      <Label x={640} y={96} text="who runs room-7?" size={46} weight={800} o={g(k.ask)} />
      {g(k.ask) > 0.01 && (
        <line x1={760} y1={110} x2={r7.cx - 26} y2={r7.cy - r7.s / 2 - 46} stroke="#ffffff" strokeOpacity={0.5 * g(k.ask)} strokeWidth={2} strokeDasharray="4 6" />
      )}
    </g>
  );
}
export const vizScene = () => scene;
