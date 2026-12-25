// Electric Agents, chapter 2: typed events land on the tape, Stream DB routes each one by type and
// key into a table row, and every row can be wiped and replayed back from the tape.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Block,
  Bracket,
  DIM,
  EV,
  INK,
  MONO,
  Pill,
  RED,
  RED_LIT,
  RIGHT,
  TABLE,
  TablePanel,
  Tape,
  TapeDefs,
  Txt,
  clamp,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-agents-2';

// ---------------------------------------------------------------------------
// The tape and its events
// ---------------------------------------------------------------------------
const TY = 190;
const TH = 96;
const TX0 = 50;
const TX1 = 1215;
const BY = TY - 6;
const BH = 60;

type Kind = 'run' | 'step' | 'text' | 'tool' | 'inbox' | 'state';
const WIDTH: Record<Kind, number> = { run: 84, step: 84, text: 24, tool: 116, inbox: 84, state: 84 };
const LABEL: Record<Kind, string | undefined> = {
  run: 'run',
  step: 'step',
  text: undefined,
  tool: 'tool_call',
  inbox: 'inbox',
  state: 'state',
};
// in the order they land
const KINDS: Kind[] = [
  'run', 'step', 'text', 'text', 'text', 'text', // 0-5, line 1
  'tool', 'text', 'inbox', 'text', 'state', 'text', 'text', // 6-12, line 2
  'text', // 13, line 3
  'tool', 'tool', 'tool', // 14-16, line 6: the same tool call, three more times
];
const GAP = 5;
const BX: number[] = [];
{
  let x = 62;
  for (const k of KINDS) {
    BX.push(x);
    x += WIDTH[k] + GAP;
  }
}
const bcx = (i: number): number => BX[i] + WIDTH[KINDS[i]] / 2;
const TOOL_IDX = [6, 14, 15, 16];
const RUN_IDX = 0;
const INBOX_IDX = 8;
const STATE_IDX = 10;
const STATUS = ['started', 'args_complete', 'executing', 'completed'];

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------
const TB_Y = 300;
const TB_H = 170;
const TABLES = {
  runs: { x: 60, w: 240, title: 'runs' },
  messages: { x: 320, w: 240, title: 'messages' },
  tools: { x: 580, w: 380, title: 'tool calls' },
  notes: { x: 980, w: 240, title: 'notes' },
} as const;
const SHIFT0 = 130; // three tables, centred, before the fourth arrives
const ROW_Y = TB_Y + 92; // centre of the first row

// ---------------------------------------------------------------------------
// The twenty built-in collections: the eight that are named aloud first
// ---------------------------------------------------------------------------
const NAMED = ['runs', 'steps', 'texts', 'toolCalls', 'errors', 'wakes', 'signals', 'childStatus'];
const SAID = ['runs', 'steps', 'texts', 'tool calls', 'errors', 'wakes', 'signals', 'child status'];
const GRID = { x: 430, y: 270, cw: 188, ch: 40, gx: 10, gy: 7, cols: 4 };
const cell = (i: number) => ({
  x: GRID.x + (i % GRID.cols) * (GRID.cw + GRID.gx),
  y: GRID.y + Math.floor(i / GRID.cols) * (GRID.ch + GRID.gy),
});

// ---------------------------------------------------------------------------
// The stack of layers
// ---------------------------------------------------------------------------
const SLAB = { x: 400, w: 760, depth: 60, thick: 38, skew: 70 };
const SLAB_Y = [396, 286, 176]; // top face y: stream, collections, live queries

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.45) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the tape draws itself; a question at its tip
  const draw = ch('draw');
  tl.tween(draw, 1, { at: 0, dur: 1.6, ease: ease.draw });
  const ask = ch('ask');
  up(ask, voice.on(0, 'what') - 0.1, 0.6);
  down(ask, voice.at(1) + 0.6, 0.5);

  // events land
  const b = KINDS.map((_, i) => ch(`b${i}`));
  const land: number[] = [
    voice.on(1, 'run opens'),
    voice.on(1, 'step'),
    voice.on(1, 'text'),
    voice.on(1, 'streams'),
    voice.on(1, 'delta'),
    voice.on(1, 'by delta') + 0.2,
    voice.on(2, 'tool'),
    voice.on(2, 'joins'),
    voice.on(2, 'message'),
    voice.on(2, 'inbox'),
    voice.on(2, 'custom'),
    voice.on(2, 'ordinary'),
    voice.on(2, 'same'),
    voice.on(3, 'raw'),
    voice.on(6, 'Arguments'),
    voice.on(6, 'execution'),
    voice.on(6, 'result'),
  ];
  b.forEach((c, i) => tl.tween(c, 1, { at: land[i] - 0.1, dur: 0.55, ease: ease.pop }));
  const deltaLabel = ch('deltaLabel');
  up(deltaLabel, voice.on(1, 'text'));
  down(deltaLabel, voice.end(2) + 0.3);
  const ownState = ch('ownState');
  up(ownState, voice.on(2, 'custom'));
  down(ownState, voice.end(2) + 0.3);

  // line 3: a magnifier gives up; three empty tables
  const lens = ch('lens');
  tl.tween(lens, 1, { at: voice.on(3, 'scan') - 0.8, dur: 1.4, ease: ease.move });
  const giveUp = ch('giveUp');
  tl.tween(giveUp, 1, { at: voice.after(3, 'events'), dur: 0.7, ease: ease.move });
  const tb = { runs: ch('tRuns'), messages: ch('tMsgs'), tools: ch('tTools'), notes: ch('tNotes') };
  up(tb.runs, voice.on(3, 'runs') - 0.15, 0.55);
  up(tb.messages, voice.on(3, 'messages') - 0.15, 0.55);
  up(tb.tools, voice.on(3, 'tool') - 0.15, 0.55);
  const tqc = ch('tqc');
  up(tqc, voice.on(3, 'Typed'));
  down(tqc, voice.end(3) + 0.3);

  // line 4: Stream DB; type and key; routes
  const sdb = ch('sdb');
  tl.tween(sdb, 1, { at: voice.on(4, 'Stream') - 0.1, dur: 0.7, ease: ease.move });
  const typeTag = ch('typeTag');
  up(typeTag, voice.on(4, 'type') - 0.1);
  const keyTag = ch('keyTag');
  up(keyTag, voice.on(4, 'key') - 0.1);
  const routeT = ch('routeT');
  tl.tween(routeT, 1, { at: voice.on(4, 'route'), dur: 0.9, ease: ease.draw });
  const routeK = ch('routeK');
  tl.tween(routeK, 1, { at: voice.on(4, 'row'), dur: 0.6, ease: ease.draw });
  [typeTag, routeT, routeK].forEach((c) => down(c, voice.end(4) + 0.35));
  const keysOn = ch('keysOn');
  up(keysOn, voice.on(4, 'key') - 0.1);
  down(keysOn, voice.end(7) + 0.4, 0.6);

  // line 5: one tool call: started
  tl.tween(cam, { x: 780, y: 290, k: 1.3 }, { at: voice.at(5), dur: 1.3, ease: ease.move });
  const fly0 = ch('fly0');
  tl.tween(fly0, 1, { at: voice.on(5, 'starts'), dur: 1.1, ease: ease.move });
  const pill0 = ch('pill0');
  tl.tween(pill0, 1, { at: voice.on(5, 'status'), dur: 0.45, ease: ease.pop });

  // line 6: three more with the same key flip the same row
  const fly = [ch('fly1'), ch('fly2'), ch('fly3')];
  const flips = [ch('flip1'), ch('flip2'), ch('flip3')];
  const flipWords = ['finish', 'begins', 'returns'];
  fly.forEach((c, i) => {
    tl.tween(c, 1, { at: land[14 + i] + 0.15, dur: 0.75, ease: ease.move });
    tl.tween(flips[i], 1, { at: voice.on(6, flipWords[i]), dur: 0.5, ease: ease.move });
  });
  const sameRow = ch('sameRow');
  up(sameRow, voice.on(6, 'same key') - 0.1);
  down(sameRow, voice.end(6) + 0.35);
  down(sdb, voice.end(6) + 0.3, 0.6);
  down(keyTag, voice.end(5) + 0.3, 0.6);

  // line 7: both sides at once
  tl.tween(cam, CAMERA_HOME, { at: voice.at(7) - 0.3, dur: 1.3, ease: ease.move });
  const runFly = ch('runFly');
  tl.tween(runFly, 1, { at: voice.on(7, 'everywhere'), dur: 1.0, ease: ease.move });
  const logCount = ch('logCount');
  up(logCount, voice.on(7, 'log') - 0.1);
  const tabCount = ch('tabCount');
  up(tabCount, voice.on(7, 'table') - 0.1);
  const ampGlow = ch('ampGlow');
  tl.tween(ampGlow, 1, { at: voice.on(7, 'append-only'), dur: 0.4, ease: ease.enter });
  tl.tween(ampGlow, 0, { at: voice.end(7) + 0.2, dur: 0.6, ease: ease.move });
  const rowGlow = ch('rowGlow');
  tl.tween(rowGlow, 1, { at: voice.on(7, 'current'), dur: 0.4, ease: ease.enter });
  tl.tween(rowGlow, 0, { at: voice.end(7) + 0.4, dur: 0.6, ease: ease.move });
  [logCount, tabCount].forEach((c) => down(c, voice.end(7) + 0.35));

  // line 8: messages and your own state
  const msgFly = ch('msgFly');
  tl.tween(msgFly, 1, { at: voice.on(8, 'inbox') - 0.1, dur: 1.0, ease: ease.move });
  const msgCount = ch('msgCount');
  up(msgCount, voice.on(8, 'message row') - 0.1);
  const shift = ch('shift', SHIFT0);
  tl.tween(shift, 0, { at: voice.on(8, 'Your own') - 0.1, dur: 0.9, ease: ease.move });
  up(tb.notes, voice.on(8, 'Your own') + 0.2, 0.6);
  const ownTag = ch('ownTag');
  up(ownTag, voice.on(8, 'Your own') + 0.2);
  const stFly = ch('stFly');
  tl.tween(stFly, 1, { at: voice.on(8, 'become') - 0.3, dur: 1.0, ease: ease.move });
  [msgCount, ownTag].forEach((c) => down(c, voice.end(8) + 0.3));

  // line 9: twenty collections
  const toGrid = ch('toGrid');
  tl.tween(toGrid, 1, { at: voice.at(9) - 0.05, dur: 1.0, ease: ease.move });
  const count = ch('count');
  tl.tween(count, 20, { at: voice.at(9), dur: 2.2, ease: ease.linear });
  const named = NAMED.map((_, i) => ch(`n${i}`));
  SAID.forEach((w, i) => up(named[i], voice.on(9, w) - 0.1, 0.4));
  const more = ch('more');
  up(more, voice.on(9, 'and more') - 0.1);

  // line 10: fold into three floors
  const fold = ch('fold');
  tl.tween(fold, 1, { at: voice.at(10) - 0.1, dur: 1.0, ease: ease.move });
  const slabs = [ch('s0'), ch('s1'), ch('s2')];
  up(slabs[0], voice.on(10, 'the durable') - 0.1, 1.2, ease.move);
  up(slabs[1], voice.on(10, 'typed') - 0.1, 0.7, ease.move);
  up(slabs[2], voice.on(10, 'live') - 0.1, 0.7, ease.move);
  const outI = ch('outI');
  tl.tween(outI, 1, { at: voice.on(10, 'interfaces') - 0.1, dur: 0.7, ease: ease.draw });
  const outA = ch('outA');
  tl.tween(outA, 1, { at: voice.on(10, 'agent context') - 0.1, dur: 0.7, ease: ease.draw });
  const viewNote = ch('viewNote');
  up(viewNote, voice.on(10, 'Each layer') - 0.1, 0.6);

  // line 11: open back out; wipe; replay; back
  const unfold = ch('unfold');
  tl.tween(unfold, 1, { at: voice.at(11) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(shift, SHIFT0, { at: voice.at(11) - 0.2, dur: 1.1, ease: ease.move });
  const wipe = ch('wipe');
  tl.tween(wipe, 1, { at: voice.on(11, 'Wipe'), dur: 0.6, ease: ease.move });
  const head = ch('head');
  tl.tween(head, 1, { at: voice.on(11, 'replay'), dur: 3.2, ease: ease.linear });
  const headOn = ch('headOn');
  up(headOn, voice.on(11, 'replay') - 0.1, 0.3);
  down(headOn, voice.on(11, 'replay') + 3.3, 0.5);
  const close1 = ch('close1');
  up(close1, voice.on(11, 'Hold') - 0.1, 0.6);
  const close2 = ch('close2');
  up(close2, voice.on(11, 'chapter') - 0.1, 0.6);

  return {
    tl, cam, clock, draw, ask, b, deltaLabel, ownState, lens, giveUp, tb, tqc, sdb, typeTag, keyTag, routeT, routeK,
    keysOn, fly0, pill0, fly, flips, sameRow, runFly, logCount, tabCount, ampGlow, rowGlow, msgFly, msgCount, shift,
    ownTag, stFly, toGrid, count, named, more, fold, slabs, outI, outA, viewNote, unfold, wipe, head, headOn, close1,
    close2,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
/** A copy of a block flying from the tape down to a row. */
function Flight({ i, p, tx, ty }: { i: number; p: number; tx: number; ty: number }) {
  if (p <= 0.001 || p >= 0.999) return null;
  const k = KINDS[i];
  const sx = bcx(i);
  const sy = BY;
  const u = p;
  const x = lerp(sx, tx, u);
  const y = lerp(sy, ty, u) - Math.sin(u * Math.PI) * 40;
  const w = lerp(WIDTH[k], 60, u);
  return (
    <g opacity={1 - clamp((u - 0.85) / 0.15)}>
      <rect x={x - w / 2 - 6} y={y - 24} width={w + 12} height={48} rx={10} fill={EV[k]} opacity={0.3} />
      <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={7} fill={EV[k]} />
    </g>
  );
}

function Slab({
  y,
  color,
  top,
  label,
  op,
  labelColor = INK,
}: {
  y: number;
  color: string;
  top: string;
  label: string;
  op: number;
  labelColor?: string;
}) {
  if (op <= 0.01) return null;
  const { x, w, depth, thick, skew } = SLAB;
  const yy = y + (1 - op) * 30;
  return (
    <g opacity={op}>
      <path d={`M${x} ${yy + depth}h${w}v${thick}h${-w}z`} fill={color} />
      <path d={`M${x + w} ${yy + depth}l${skew} ${-depth}v${thick}l${-skew} ${depth}z`} fill={color} opacity={0.7} />
      <path d={`M${x} ${yy + depth}l${skew} ${-depth}h${w}l${-skew} ${depth}z`} fill={top} />
      <path d={`M${x} ${yy + depth}l${skew} ${-depth}h${w}l${-skew} ${depth}z`} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} />
      <Txt x={x + skew / 2 + w / 2} y={yy + depth / 2 + 9} size={26} color={labelColor} halo={false} weight={800}>
        {label}
      </Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const t = g(scene.clock);
  const draw = g(scene.draw);
  const toGrid = g(scene.toGrid);
  const fold = g(scene.fold);
  const unfold = g(scene.unfold);
  const shift = g(scene.shift);
  const wipe = g(scene.wipe);
  const head = g(scene.head);
  const headX = lerp(TX0 + 10, TX1 - 10, head);
  const replayed = wipe > 0.99;
  const passed = (i: number) => (replayed ? (headX > bcx(i) ? 1 : 0) : 1);

  // grid/stack phases: 0 = tables, 1 = grid, 2 = stack, back to tables at unfold
  const tablesOp = (1 - smooth(toGrid)) + smooth(unfold) * smooth(toGrid);
  const s0 = g(scene.slabs[0]);
  const s1 = g(scene.slabs[1]);
  const gridOp = smooth(toGrid) * (1 - smooth(s1));
  // the tape sinks into the base slab and comes back
  const sink = smooth(s0) * (1 - smooth(unfold));
  const tapeOp = 1 - smooth(clamp(sink * 2.5 - 1.5));

  const tableX = (k: keyof typeof TABLES) => TABLES[k].x + shift;

  // tool row status
  let toolState = g(scene.pill0) > 0.01 ? 0 : -1;
  let flipScale = 1;
  scene.flips.forEach((c, i) => {
    const f = g(c);
    if (f >= 0.5) toolState = i + 1;
    if (f > 0 && f < 1) flipScale = Math.abs(Math.cos(f * Math.PI));
  });
  if (replayed) {
    const n = TOOL_IDX.filter((i) => headX > bcx(i)).length;
    toolState = n - 1;
    flipScale = 1;
  }
  const rowBase = 1 - (wipe < 0.99 ? wipe : 0);

  // which rows exist
  const toolRowOp = (g(scene.fly0) >= 0.95 ? 1 : 0) * (replayed ? passed(TOOL_IDX[0]) : rowBase);
  const runRowOp = (g(scene.runFly) >= 0.95 ? 1 : 0) * (replayed ? passed(RUN_IDX) : rowBase);
  const msgRowOp = (g(scene.msgFly) >= 0.95 ? 1 : 0) * (replayed ? passed(INBOX_IDX) : rowBase);
  const noteRowOp = g(scene.stFly) >= 0.95 ? 1 : 0;

  const rowGlow = g(scene.rowGlow);
  const ampGlow = g(scene.ampGlow);

  // a table rectangle, morphing into its grid cell
  const morph = (k: keyof typeof TABLES, cellIdx: number) => {
    const u = smooth(toGrid) * (1 - smooth(unfold));
    const c = cell(cellIdx);
    return {
      x: lerp(tableX(k), c.x, u),
      y: lerp(TB_Y, c.y, u),
      w: lerp(TABLES[k].w, GRID.cw, u),
      h: lerp(TB_H, GRID.ch, u),
      u,
    };
  };

  const tbOp = (k: keyof typeof TABLES) => g(scene.tb[k]) * (k === 'notes' ? 1 - smooth(toGrid) : 1);
  const inner = (u: number) => 1 - clamp(u * 3);

  // the base slab is where the tape goes
  const tapeY = lerp(TY, SLAB_Y[0] + SLAB.depth + SLAB.thick / 2, sink);

  return (
    <Camera {...g(scene.cam)}>
      <TapeDefs id={ID} />

      {/* ---- the stack of layers ---- */}
      {fold > 0.01 && (
        <g opacity={1 - smooth(unfold)}>
          <Slab y={SLAB_Y[0]} color="#8f141c" top={RED} label="the durable stream" op={clamp(s0 * 2.5 - 1.5)} />
          <Slab y={SLAB_Y[1]} color="#3b4a63" top="#5b6f91" label="typed collections (StreamDB)" op={g(scene.slabs[1])} />
          <Slab y={SLAB_Y[2]} color="#4b3d7a" top="#7c6bc4" label="live queries (TanStack DB)" op={g(scene.slabs[2])} />
          {[
            { p: g(scene.outI), x: 560, label: 'interfaces' },
            { p: g(scene.outA), x: 990, label: 'agent context' },
          ].map((o, k) =>
            o.p > 0.01 ? (
              <g key={k}>
                <line
                  x1={o.x}
                  y1={SLAB_Y[2] - 4}
                  x2={o.x}
                  y2={lerp(SLAB_Y[2] - 4, 128, o.p)}
                  stroke="#c4b5fd"
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <path d={`M${o.x - 10} ${lerp(SLAB_Y[2] - 4, 128, o.p) + 12}l10 -14l10 14`} fill="none" stroke="#c4b5fd" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                <g opacity={clamp(o.p * 2 - 1)}>
                  <rect x={o.x - 120} y={64} width={240} height={58} rx={12} fill="#1b2433" stroke="#c4b5fd" strokeWidth={2.5} />
                  <Txt x={o.x} y={103} size={28} halo={false}>
                    {o.label}
                  </Txt>
                </g>
              </g>
            ) : null,
          )}
          {g(scene.viewNote) > 0.01 && (
            <g opacity={g(scene.viewNote)}>
              <path d={`M390 ${SLAB_Y[2] + 30}h-16V${SLAB_Y[0] + 70}h16`} fill="none" stroke={DIM} strokeWidth={3} />
              <Txt x={356} y={SLAB_Y[1] + 14} size={28} anchor="end">
                each layer is
              </Txt>
              <Txt x={356} y={SLAB_Y[1] + 50} size={28} anchor="end">
                a view of
              </Txt>
              <Txt x={356} y={SLAB_Y[1] + 86} size={28} anchor="end">
                the one below
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ---- line 9: the grid of twenty ---- */}
      {gridOp > 0.01 && (() => {
        const n = g(scene.count);
        const fu = smooth(fold);
        return (
          <g opacity={gridOp}>
            {Array.from({ length: 20 }, (_, i) => {
              if (i === 0 || i === 3 || i === 11) {
                // those three are the tables, already morphing into their cells
                if (toGrid > 0.98) {
                  /* fall through: drawn as a regular cell once the morph is done */
                } else return null;
              }
              const vis = clamp(n - i);
              if (vis <= 0) return null;
              const c = cell(i);
              const isNamed = i < 8;
              const lit = isNamed ? g(scene.named[i]) : 0;
              const cy = lerp(c.y, SLAB_Y[1] + 6, fu);
              const cx = lerp(c.x, SLAB.x + SLAB.skew / 2 + 10 + i * 35, fu);
              const cw = lerp(GRID.cw, 30, fu);
              return (
                <g key={i} opacity={vis}>
                  <rect
                    x={cx}
                    y={cy}
                    width={cw}
                    height={GRID.ch}
                    rx={10}
                    fill={isNamed ? (lit > 0.5 ? '#2b3a55' : '#1b2433') : '#151c28'}
                    stroke={isNamed ? TABLE : '#475569'}
                    strokeOpacity={isNamed ? 0.35 + lit * 0.5 : 0.8}
                    strokeWidth={2}
                  />
                  {isNamed && fu < 0.3 && (
                    <text
                      x={c.x + GRID.cw / 2}
                      y={cy + 28}
                      fontSize={22}
                      fontWeight={700}
                      fontFamily="inherit"
                      fill={lit > 0.01 ? '#ffffff' : DIM}
                      opacity={1 - fu / 0.3}
                      textAnchor="middle"
                    >
                      {NAMED[i]}
                    </text>
                  )}
                  {!isNamed && fu < 0.3 && <rect x={cx + 30} y={cy + 15} width={GRID.cw - 60} height={10} rx={5} fill="#475569" />}
                </g>
              );
            })}
            <g opacity={1 - fu}>
            <Txt x={230} y={385} size={130} weight={800} color={INK}>
              {Math.round(n)}
            </Txt>
            <Txt x={230} y={432} size={28} color={DIM}>
              built-in collections
            </Txt>
            <Txt x={230} y={474} size={28} color={DIM} opacity={g(scene.more)}>
              + 12 more
            </Txt>
            </g>
          </g>
        );
      })()}

      {/* ---- the tape ---- */}
      {tapeOp > 0.01 && (
        <g opacity={tapeOp}>
          <Tape
            id={ID}
            x0={TX0}
            x1={lerp(TX0 + 4, TX1, draw)}
            y={tapeY}
            h={TH}
            shimmer={t * 0.08}
            tip={0.75 + 0.25 * Math.sin(t * 2.1)}
            glow={g(scene.headOn) * 0.6}
          />
          {scene.b.map((c, i) => {
            const p = g(c);
            if (p <= 0.01) return null;
            const k = KINDS[i];
            const isTool = TOOL_IDX.includes(i);
            const dy = -100 * (1 - clamp(p * 1.25)) + (tapeY - TY);
            const lit = headX > bcx(i) && g(scene.headOn) > 0.01 && headX - bcx(i) < 90 ? 1 : 0;
            return (
              <g key={i}>
                <Block
                  id={ID}
                  x={BX[i]}
                  y={BY}
                  w={WIDTH[k]}
                  h={BH}
                  color={EV[k]}
                  label={isTool && i !== TOOL_IDX[0] ? undefined : LABEL[k]}
                  size={20}
                  dy={dy}
                  opacity={clamp(p * 3)}
                  glow={Math.max(1 - p, isTool ? ampGlow : 0, lit)}
                />
                {isTool && g(scene.keysOn) > 0.01 && (i === 6 || p > 0.6) && (
                  <text
                    x={bcx(i)}
                    y={TY + 42 + (tapeY - TY)}
                    fontSize={20}
                    fontFamily={MONO}
                    fontWeight={700}
                    fill="#ffe1e3"
                    textAnchor="middle"
                    opacity={g(scene.keysOn) * (1 - smooth(clamp(sink * 3)))}
                  >
                    tc_01
                  </text>
                )}
              </g>
            );
          })}
          {/* the replay head */}
          {g(scene.headOn) > 0.01 && (
            <g opacity={g(scene.headOn)}>
              <rect x={headX - 3} y={TY - TH / 2 - 16} width={6} height={TH + 32} rx={3} fill="#fff" />
              <circle cx={headX} cy={TY} r={TH * 0.75} fill="#fff" opacity={0.12} />
            </g>
          )}
        </g>
      )}

      {/* line 0: the question */}
      {g(scene.ask) > 0.01 && (
        <g opacity={g(scene.ask)}>
          <Txt x={TX1 - 30} y={118} size={96} weight={800} color={RED_LIT}>
            ?
          </Txt>
          <Txt x={640} y={340} size={40}>
            What lands on the stream?
          </Txt>
        </g>
      )}

      {/* line 1-2 names */}
      {g(scene.deltaLabel) > 0.01 && (
        <g opacity={g(scene.deltaLabel)}>
          <Bracket x0={BX[2]} x1={BX[5] + WIDTH.text} y={TY + TH / 2 + 10} color={EV.text} />
          <Txt x={(BX[2] + BX[5] + WIDTH.text) / 2} y={TY + TH / 2 + 52} size={26} mono color={EV.text}>
            text_delta
          </Txt>
        </g>
      )}
      <Txt x={bcx(STATE_IDX)} y={TY + TH / 2 + 52} size={26} color={EV.state} opacity={g(scene.ownState)}>
        your own state
      </Txt>

      {/* line 3: the magnifier */}
      {g(scene.lens) > 0.01 && g(scene.giveUp) < 0.99 && (() => {
        const l = g(scene.lens);
        const gu = g(scene.giveUp);
        const x = lerp(120, 760, smooth(l)) + gu * 60;
        const y = TY - 10 + gu * 160;
        return (
          <g opacity={1 - gu} transform={`rotate(${gu * 50} ${x} ${y})`}>
            <circle cx={x} cy={y} r={56} fill="#fff" opacity={0.08} />
            <circle cx={x} cy={y} r={56} fill="none" stroke="#e2e8f0" strokeWidth={7} />
            <line x1={x + 40} y1={y + 40} x2={x + 86} y2={y + 86} stroke="#e2e8f0" strokeWidth={13} strokeLinecap="round" />
          </g>
        );
      })()}
      <Txt x={640} y={276} size={28} color={DIM} opacity={g(scene.tqc)}>
        typed · current · queryable
      </Txt>

      {/* ---- line 4: Stream DB ---- */}
      {g(scene.sdb) > 0.01 && (() => {
        const p = g(scene.sdb);
        const y = lerp(TY, 262, smooth(p));
        let teeth = '';
        for (let x = 80; x < 1200; x += 28) teeth += `M${x} ${y + 12}v10`;
        return (
          <g opacity={clamp(p * 2)}>
            <rect x={60} y={y - 14} width={1160} height={26} rx={8} fill="#cbd5e1" />
            <path d={teeth} stroke="#cbd5e1" strokeWidth={5} strokeLinecap="round" />
            <text x={74} y={y + 7} fontSize={20} fontWeight={800} fill="#0b1020" fontFamily="inherit">
              Stream DB
            </text>
          </g>
        );
      })()}
      {/* type and key tags over the first tool call */}
      {g(scene.typeTag) > 0.01 && (
        <g opacity={g(scene.typeTag)}>
          <Txt x={BX[6]} y={70} size={28} mono anchor="start">
            type: tool_call → which table
          </Txt>
        </g>
      )}
      {g(scene.keyTag) > 0.01 && (
        <g opacity={g(scene.keyTag)}>
          <Txt x={BX[6]} y={114} size={28} mono anchor="start">
            key: tc_01 → which row
          </Txt>
          <Txt x={BX[6] + 420} y={114} size={22} color={DIM} anchor="start">
            an example key
          </Txt>
        </g>
      )}
      {g(scene.routeT) > 0.01 && (() => {
        const x0 = bcx(6);
        const tx = tableX('tools') + 60;
        const d = `M${x0} ${TY + TH / 2}C${x0} 280 ${tx} 250 ${tx} ${TB_Y - 4}`;
        return (
          <path d={d} fill="none" stroke={EV.tool} strokeWidth={4} pathLength={1} strokeDasharray={`${g(scene.routeT)} 1`} opacity={0.9} />
        );
      })()}
      {g(scene.routeK) > 0.01 && (
        <rect
          x={tableX('tools') + 14}
          y={ROW_Y - 34}
          width={TABLES.tools.w - 28}
          height={70}
          rx={10}
          fill="none"
          stroke={EV.tool}
          strokeWidth={3}
          strokeDasharray="8 7"
          opacity={g(scene.routeK) * (1 - toolRowOp)}
        />
      )}

      {/* ---- tables ---- */}
      {tablesOp > 0.01 && (
        <g opacity={tablesOp}>
          {(['runs', 'messages', 'tools', 'notes'] as const).map((k) => {
            const op = tbOp(k);
            if (op <= 0.01) return null;
            const cellIdx = k === 'runs' ? 0 : k === 'tools' ? 3 : k === 'messages' ? 11 : 0;
            const r = morph(k, cellIdx);
            const x = r.x;
            const inOp = inner(r.u);
            const rowX = x + 18;
            const enter = (1 - g(scene.tb[k])) * 30;
            return (
              <g key={k} transform={`translate(0 ${enter})`}>
                <TablePanel
                  x={x}
                  y={r.y}
                  w={r.w}
                  h={r.h}
                  title={inOp > 0.5 ? TABLES[k].title : undefined}
                  opacity={op}
                  glow={k === 'tools' ? rowGlow : 0}
                >
                  {inOp > 0.01 && k === 'tools' && toolRowOp > 0.01 && toolState >= 0 && (
                    <g opacity={toolRowOp * inOp}>
                      <rect x={rowX - 6} y={ROW_Y - 34} width={r.w - 24} height={70} rx={10} fill={EV.tool} opacity={0.1 + rowGlow * 0.25} />
                      <text x={rowX + 6} y={ROW_Y - 6} fontSize={24} fontFamily={MONO} fontWeight={700} fill={INK}>
                        tc_01
                      </text>
                      <text x={rowX + 100} y={ROW_Y - 6} fontSize={24} fontFamily={MONO} fill={INK}>
                        web_search
                      </text>
                      <Pill
                        x={rowX + 6}
                        y={ROW_Y + 20}
                        text={STATUS[toolState]}
                        color={toolState === 3 ? RIGHT : EV.tool}
                        size={20}
                        scaleY={flipScale}
                        opacity={toolState > 0 || replayed ? 1 : g(scene.pill0)}
                      />
                    </g>
                  )}
                  {inOp > 0.01 && k === 'runs' && runRowOp > 0.01 && (
                    <g opacity={runRowOp * inOp}>
                      <rect x={rowX} y={ROW_Y - 18} width={64} height={34} rx={7} fill={EV.run} />
                      <text x={rowX + 32} y={ROW_Y + 6} fontSize={20} fontWeight={800} fill="#0b1020" textAnchor="middle" fontFamily="inherit">
                        run
                      </text>
                      <rect x={rowX + 78} y={ROW_Y - 7} width={110} height={14} rx={7} fill={TABLE} opacity={0.35} />
                    </g>
                  )}
                  {inOp > 0.01 && k === 'messages' && msgRowOp > 0.01 && (
                    <g opacity={msgRowOp * inOp}>
                      <rect x={rowX} y={ROW_Y - 18} width={64} height={34} rx={7} fill={EV.inbox} />
                      <rect x={rowX + 78} y={ROW_Y - 7} width={120} height={14} rx={7} fill={TABLE} opacity={0.35} />
                    </g>
                  )}
                  {inOp > 0.01 && k === 'notes' && noteRowOp > 0.01 && (
                    <g opacity={noteRowOp * inOp}>
                      <rect x={rowX} y={ROW_Y - 18} width={64} height={34} rx={7} fill={EV.state} />
                      <rect x={rowX + 78} y={ROW_Y - 7} width={110} height={14} rx={7} fill={TABLE} opacity={0.35} />
                    </g>
                  )}
                  {/* names that stay inside the panel while it is a grid cell */}
                  {r.u > 0.5 && (
                    <Txt x={x + r.w / 2} y={r.y + 28} size={22} halo={false} opacity={clamp(r.u * 2 - 1)}>
                      {k === 'runs' ? 'runs' : k === 'tools' ? 'toolCalls' : ''}
                    </Txt>
                  )}
                </TablePanel>
              </g>
            );
          })}
        </g>
      )}

      {/* flights from tape to rows */}
      <Flight i={TOOL_IDX[0]} p={g(scene.fly0)} tx={tableX('tools') + 50} ty={ROW_Y} />
      {scene.fly.map((c, k) => (
        <Flight key={k} i={TOOL_IDX[k + 1]} p={g(c)} tx={tableX('tools') + 50} ty={ROW_Y} />
      ))}
      <Flight i={RUN_IDX} p={g(scene.runFly)} tx={tableX('runs') + 50} ty={ROW_Y} />
      <Flight i={INBOX_IDX} p={g(scene.msgFly)} tx={tableX('messages') + 50} ty={ROW_Y} />
      <Flight i={STATE_IDX} p={g(scene.stFly)} tx={tableX('notes') + 50} ty={ROW_Y} />

      {/* line 6-8 labels */}
      <Txt x={tableX('tools') + TABLES.tools.w / 2} y={TB_Y + TB_H - 22} size={26} color={EV.tool} opacity={g(scene.sameRow)}>
        same key → same row
      </Txt>
      <Txt x={(bcx(6) + bcx(16)) / 2} y={96} size={30} opacity={g(scene.logCount)}>
        the log: 4 events, only grows
      </Txt>
      <Txt x={tableX('tools') + TABLES.tools.w / 2} y={TB_Y - 16} size={28} opacity={g(scene.tabCount)}>
        the table: 1 row, always current
      </Txt>
      {g(scene.logCount) > 0.01 &&
        TOOL_IDX.map((i) => (
          <line key={i} x1={bcx(i)} y1={112} x2={bcx(i)} y2={TY - TH / 2 - 4} stroke={EV.tool} strokeWidth={3} strokeDasharray="4 5" opacity={g(scene.logCount) * 0.8} />
        ))}
      <Txt x={tableX('messages') + TABLES.messages.w / 2} y={TB_Y - 16} size={28} color={EV.inbox} opacity={g(scene.msgCount)}>
        messages: 1 row
      </Txt>
      {g(scene.ownTag) > 0.01 && (
        <g opacity={g(scene.ownTag)}>
          <Txt x={tableX('notes') + TABLES.notes.w / 2} y={TB_Y - 16} size={28} color={EV.state}>
            your own: notes
          </Txt>
          <Txt x={tableX('notes') + TABLES.notes.w / 2} y={TB_Y + TB_H + 36} size={22} color={DIM}>
            an example
          </Txt>
        </g>
      )}

      {/* ---- line 11: the closing words ---- */}
      <Txt x={640} y={84} size={38} opacity={g(scene.close1)}>
        Wipe. Replay. It all comes back.
      </Txt>
      <Txt x={640} y={TB_Y + TB_H + 44} size={26} color={DIM} opacity={g(scene.close2)}>
        chapter four picks this up
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
