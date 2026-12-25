// Electric Internals, chapter 3: the tape becomes typed change events, and folding it builds a map.
// A second reader folds the same tape into the same map; snapshots let late joiners skip history;
// a reset wipes the map and the tape refills it.
import { interpolateRgb } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BOOK,
  CastDefs,
  Cell,
  Cross,
  DIM,
  ENT,
  ExampleTag,
  Head,
  MONO,
  Playhead,
  Pool,
  READ_LIT,
  RIGHT,
  Rail,
  Shine,
  TAPE,
  TAPE_LIT,
  TROUBLE,
  Txt,
  UI,
  DARK,
  clamp,
  lerp,
  smooth,
  stag,
  vis,
} from './cast';
import type { Ent } from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-internals-3';

// --- the example log (made-up names, from the plan) ---------------------------
type Op = 'insert' | 'update' | 'delete';
interface Ev {
  type: Ent;
  key: string;
  op: Op;
  value?: string;
}
const LOG: Ev[] = [
  { type: 'user', key: '1', op: 'insert', value: 'Alice' },
  { type: 'user', key: '2', op: 'insert', value: 'Bob' },
  { type: 'message', key: 'm1', op: 'insert', value: '“hi”' },
  { type: 'reaction', key: 'r1', op: 'insert', value: '👍 on m1' },
  { type: 'user', key: '1', op: 'update', value: 'Alice Smith' },
  { type: 'message', key: 'm2', op: 'insert', value: '“hello”' },
  { type: 'reaction', key: 'r1', op: 'delete' },
  { type: 'message', key: 'm1', op: 'update', value: '“hi there”' },
  { type: 'user', key: '3', op: 'insert', value: 'Carol' },
  { type: 'user', key: '2', op: 'delete' },
];
const OPC: Record<Op, string> = { insert: RIGHT, update: BOOK, delete: TROUBLE };

// Rows of the map, in the order they were first inserted.
interface Row {
  id: string;
  type: Ent;
  ins: number;
  del: number; // index of the deleting event, or 99
  vals: { at: number; v: string }[];
}
const ROWS: Row[] = [];
LOG.forEach((e, j) => {
  const id = `${e.type}/${e.key}`;
  let r = ROWS.find((x) => x.id === id && x.del === 99);
  if (e.op === 'insert') {
    r = { id, type: e.type, ins: j, del: 99, vals: [{ at: j, v: e.value ?? '' }] };
    ROWS.push(r);
  } else if (r && e.op === 'update') r.vals.push({ at: j, v: e.value ?? '' });
  else if (r) r.del = j;
});
const FINAL = ROWS.filter((r) => r.del === 99);

// --- geometry -------------------------------------------------------------------
const X0 = 90;
const CH = 96;
const MAPW = 620;
const ROWH = 50;
const tint = LOG.map((e) => interpolateRgb(TAPE, ENT[e.type]));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);

  const life = ch('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const intro = ch('intro', 0);
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const tapeY = ch('tapeY', 300);
  tl.tween(tapeY, 128, { at: voice.at(4), dur: 1.2, ease: ease.move });

  // Line 0
  const tokens = ch('tokens', 0);
  tl.tween(tokens, 1, { at: voice.on(0, 'token'), dur: 0.5, ease: ease.enter });
  tl.tween(tokens, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  const rows0 = ch('rows0', 0);
  tl.tween(rows0, 1, { at: voice.on(0, 'state'), dur: 0.7, ease: ease.enter });
  tl.tween(rows0, 0, { at: voice.at(1) + 0.2, dur: 0.5, ease: ease.move });
  const change0 = ch('change0', 0);
  tl.tween(change0, 1, { at: voice.on(0, 'rows'), dur: 1.0, ease: ease.move });
  const rowsWord = ch('rowsWord', 0);
  tl.tween(rowsWord, 1, { at: voice.on(0, 'rows'), dur: 0.4, ease: ease.enter });
  tl.tween(rowsWord, 0, { at: voice.at(1) + 0.2, dur: 0.5, ease: ease.move });

  // Line 1
  const structured = ch('structured', 0);
  tl.tween(structured, 1, { at: voice.on(1, 'structured'), dur: 0.5, ease: ease.enter });
  const typed = ch('typed', 0);
  tl.tween(typed, 1, { at: voice.on(1, 'typed'), dur: 1.1, ease: ease.linear });
  const typedWord = ch('typedWord', 0);
  tl.tween(typedWord, 1, { at: voice.on(1, 'message'), dur: 0.5, ease: ease.enter });
  const l1Out = ch('l1Out', 0);
  tl.tween(l1Out, 1, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });

  // Line 2: one event, large.
  const card = ch('card', 0);
  tl.tween(card, 1, { at: voice.on(2, 'change'), dur: 0.8, ease: ease.move });
  tl.tween(card, 0, { at: voice.at(3), dur: 0.8, ease: ease.move });
  const cType = ch('cType', 0);
  tl.tween(cType, 1, { at: voice.on(2, 'entity'), dur: 0.4, ease: ease.enter });
  const cKey = ch('cKey', 0);
  tl.tween(cKey, 1, { at: voice.on(2, 'key'), dur: 0.4, ease: ease.enter });
  const cVal = ch('cVal', 0);
  tl.tween(cVal, 1, { at: voice.on(2, 'carries'), dur: 0.4, ease: ease.enter });
  const cOp = ch('cOp', 0);
  tl.tween(cOp, 1, { at: voice.on(2, 'operation'), dur: 0.4, ease: ease.pop });
  const flip = ch('flip', 0);
  tl.tween(flip, 1, { at: voice.on(2, 'update'), dur: 0.3, ease: ease.move });
  tl.tween(flip, 2, { at: voice.on(2, 'delete'), dur: 0.3, ease: ease.move });

  // Line 3: types interleaved, one strict order.
  const tU = ch('tU', 0);
  tl.tween(tU, 1, { at: voice.on(3, 'users'), dur: 0.4, ease: ease.enter });
  const tM = ch('tM', 0);
  tl.tween(tM, 1, { at: voice.on(3, 'messages'), dur: 0.4, ease: ease.enter });
  const tR = ch('tR', 0);
  tl.tween(tR, 1, { at: voice.on(3, 'reactions'), dur: 0.4, ease: ease.enter });
  const order = ch('order', 0);
  tl.tween(order, 1, { at: voice.on(3, 'strict'), dur: 1.0, ease: ease.linear });
  const l3Out = ch('l3Out', 0);
  tl.tween(l3Out, 1, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // Line 4: the map; start empty; fold.
  const mapOn = ch('mapOn', 0);
  tl.tween(mapOn, 1, { at: voice.on(4, 'map'), dur: 0.6, ease: ease.enter });
  const mapSub = ch('mapSub', 0);
  tl.tween(mapSub, 1, { at: voice.on(4, 'type'), dur: 0.5, ease: ease.enter });
  const empty = ch('empty', 0);
  tl.tween(empty, 1, { at: voice.on(4, 'start'), dur: 0.4, ease: ease.enter });
  tl.tween(empty, 0, { at: voice.on(4, 'apply'), dur: 0.3, ease: ease.move });
  const phOn = ch('phOn', 0);
  tl.tween(phOn, 1, { at: voice.on(4, 'start'), dur: 0.4, ease: ease.enter });
  const fold = ch('fold', 0);
  const ph = ch('ph', 0);
  const E = [
    voice.on(4, 'apply'),
    voice.on(4, 'every'),
    voice.on(4, 'in#1') - 0.1,
    voice.on(5, 'insert'),
    voice.on(5, 'update'),
    voice.on(5, 'overwrites') + 0.5,
    voice.on(5, 'delete'),
    voice.on(5, 'removes') + 0.35,
    voice.on(5, 'each'),
    voice.on(5, 'rebuilds') + 0.2,
  ];
  E.forEach((at, j) => {
    tl.tween(ph, j, { at: at - 0.3, dur: 0.3, ease: ease.move });
    tl.tween(fold, j + 1, { at, dur: 0.45, ease: ease.enter });
  });
  const opI = ch('opI', 0);
  tl.tween(opI, 1, { at: voice.on(5, 'insert'), dur: 0.4, ease: ease.enter });
  const opU = ch('opU', 0);
  tl.tween(opU, 1, { at: voice.on(5, 'update'), dur: 0.4, ease: ease.enter });
  const opD = ch('opD', 0);
  tl.tween(opD, 1, { at: voice.on(5, 'delete'), dur: 0.4, ease: ease.enter });
  const mem = ch('mem', 0);
  tl.tween(mem, 1, { at: voice.on(5, 'each'), dur: 0.5, ease: ease.enter });
  const l5Out = ch('l5Out', 0);
  tl.tween(l5Out, 1, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });

  // Line 6: a second reader on another machine builds the same map.
  const split = ch('split', 0);
  tl.tween(split, 1, { at: voice.on(6, 'second'), dur: 1.0, ease: ease.move });
  const fold2 = ch('fold2', 0);
  tl.tween(fold2, 10, { at: voice.on(6, 'folding'), dur: 1.5, ease: ease.linear });
  const eq = ch('eq', 0);
  tl.tween(eq, 1, { at: voice.on(6, 'exact'), dur: 0.45, ease: ease.pop });
  const two = ch('two', 0);
  tl.tween(two, 1, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(split, 0, { at: voice.at(7) + 0.2, dur: 1.0, ease: ease.move });

  // Line 7: snapshot markers; a late joiner skips history.
  const compress = ch('compress', 0);
  tl.tween(compress, 1, { at: voice.at(7), dur: 1.3, ease: ease.move });
  const snap = ch('snap', 0);
  tl.tween(snap, 1, { at: voice.on(7, 'snapshot'), dur: 0.45, ease: ease.enter });
  [0, 1, 2, 3].forEach((k) => tl.tween(snap, 2 + k, { at: voice.on(7, 'full') + k * 0.25, dur: 0.4, ease: ease.enter }));
  tl.tween(snap, 6, { at: voice.on(7, 'state'), dur: 0.45, ease: ease.enter });
  const late = ch('late', 0);
  tl.tween(late, 1, { at: voice.on(7, 'late'), dur: 0.4, ease: ease.enter });
  const skip = ch('skip', 0);
  tl.tween(skip, 1, { at: voice.on(7, 'skip'), dur: 0.8, ease: ease.move });
  const l7Out = ch('l7Out', 0);
  tl.tween(l7Out, 1, { at: voice.end(7) + 0.35, dur: 0.5, ease: ease.move });

  // Line 8: reset; the map wipes and refills from the tape.
  const reset = ch('reset', 0);
  tl.tween(reset, 1, { at: voice.on(8, 'reset'), dur: 0.5, ease: ease.enter });
  const back = ch('back', 0);
  tl.tween(back, 1, { at: voice.on(8, 'tells'), dur: 0.9, ease: ease.draw });
  const wipe = ch('wipe', 0);
  tl.tween(wipe, 1, { at: voice.on(8, 'clear'), dur: 0.8, ease: ease.linear });
  tl.tween(ph, 10, { at: voice.on(8, 'start'), dur: 0.5, ease: ease.move });
  tl.tween(ph, 14, { at: voice.on(8, 'again'), dur: 1.0, ease: ease.linear });
  tl.tween(ph, 15, { at: voice.on(8, 'again') + 1.0, dur: 0.3, ease: ease.move });
  const refill = ch('refill', 0);
  tl.tween(refill, 4, { at: voice.on(8, 'again') + 0.15, dur: 1.0, ease: ease.linear });
  const truth = ch('truth', 0);
  tl.tween(truth, 1, { at: voice.on(8, 'source'), dur: 0.5, ease: ease.enter });
  const cache = ch('cache', 0);
  tl.tween(cache, 1, { at: voice.on(8, 'cache'), dur: 0.5, ease: ease.enter });
  const l8Out = ch('l8Out', 0);
  tl.tween(l8Out, 1, { at: voice.end(8) + 0.35, dur: 0.5, ease: ease.move });
  tl.tween(phOn, 0, { at: voice.end(8) + 0.35, dur: 0.5, ease: ease.move });

  // Line 9: database semantics, no database server; next.
  const sem = ch('sem', 0);
  tl.tween(sem, 1, { at: voice.on(9, 'database'), dur: 0.5, ease: ease.enter });
  const noSrv = ch('noSrv', 0);
  tl.tween(noSrv, 1, { at: voice.on(9, 'no'), dur: 0.5, ease: ease.enter });
  const srvX = ch('srvX', 0);
  tl.tween(srvX, 1, { at: voice.on(9, 'server'), dur: 0.5, ease: ease.enter });
  const next = ch('next', 0);
  tl.tween(next, 1, { at: voice.on(9, 'next'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, intro, tapeY, tokens, rows0, change0, rowsWord, structured, typed, typedWord, l1Out, card, cType, cKey,
    cVal, cOp, flip, tU, tM, tR, order, l3Out, mapOn, mapSub, empty, phOn, fold, ph, opI, opU, opD, mem, l5Out,
    split, fold2, eq, two, compress, snap, late, skip, l7Out, reset, back, wipe, refill, truth, cache, l8Out, sem,
    noSrv, srvX, next,
  };
}
const scene = buildScene();

/** The operation as a mark: + insert, Δ update, × delete. */
function OpMark({ op, x, y, r = 9, color = DARK }: { op: Op; x: number; y: number; r?: number; color?: string }) {
  if (op === 'insert')
    return <path d={`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`} stroke={color} strokeWidth={4} strokeLinecap="round" />;
  if (op === 'update')
    return <path d={`M${x} ${y - r}L${x + r} ${y + r * 0.8}H${x - r}Z`} fill="none" stroke={color} strokeWidth={3.5} strokeLinejoin="round" />;
  return <path d={`M${x - r * 0.8} ${y - r * 0.8}L${x + r * 0.8} ${y + r * 0.8}M${x + r * 0.8} ${y - r * 0.8}L${x - r * 0.8} ${y + r * 0.8}`} stroke={color} strokeWidth={4} strokeLinecap="round" />;
}

/** One row of the map: a key chip coloured by entity type, and the latest value, read as one line. */
function RowLine({ y, id, type, value }: { y: number; id: string; type: Ent; value: string }) {
  return (
    <g>
      <rect x={18} y={y - 19} width={196} height={38} rx={10} fill={ENT[type]} />
      <rect x={18} y={y - 19} width={196} height={38} rx={10} fill={`url(#${ID}-shade)`} />
      <text y={y + 9} fontSize={27} fontWeight={700} fill={DARK}>
        <tspan x={116} fontSize={27} fontFamily={MONO} textAnchor="middle">
          {id}
        </tspan>
        <tspan x={232} fontSize={30} fontFamily={UI} fontWeight={600} fill="#e8eef8" textAnchor="start">
          {value}
        </tspan>
      </text>
    </g>
  );
}

/** The folded map: rows come and go as `fold` passes their events. */
function MapView({
  fold,
  wipe = 0,
  refill = 0,
  header,
  sub,
  subOn = 1,
  frame = 1,
  thin = 0,
}: {
  fold: number;
  wipe?: number;
  refill?: number;
  header: string;
  sub?: string;
  subOn?: number;
  frame?: number;
  thin?: number;
}) {
  const out: JSX.Element[] = [];
  if (wipe < 1) {
    let y = 0;
    ROWS.forEach((r, i) => {
      const ins = clamp(fold - r.ins);
      const del = clamp(fold - r.del);
      const w = smooth(ins) * (1 - smooth(del));
      if (ins <= 0.001) return;
      const wipeI = clamp(wipe * (ROWS.length + 1) - i);
      const o = clamp(ins * 2) * (1 - del) * (1 - wipeI);
      if (o > 0.01) {
        // current value and the flash of the event that just touched this row
        let v = r.vals[0].v;
        let flash = 0;
        let fc = RIGHT;
        r.vals.forEach((val, k) => {
          const p = clamp(fold - val.at);
          if (p > 0.5) v = val.v;
          if (p > 0 && p < 1) {
            flash = Math.sin(Math.PI * p);
            fc = k === 0 ? RIGHT : BOOK;
          }
        });
        if (del > 0 && del < 1) {
          flash = Math.sin(Math.PI * del);
          fc = TROUBLE;
        }
        const yy = y + ROWH / 2 - (1 - smooth(ins)) * 30;
        out.push(
          <g key={r.id + i} opacity={o} transform={`translate(${del * 80 + wipeI * -40},0)`}>
            <rect x={6} y={yy - ROWH / 2 + 4} width={MAPW - 12} height={ROWH - 8} rx={10} fill={fc} opacity={0.08 + 0.3 * flash} />
            <RowLine y={yy} id={r.id} type={r.type} value={v} />
          </g>,
        );
      }
      y += w * ROWH;
    });
  } else {
    FINAL.forEach((r, i) => {
      const a = clamp(refill - i);
      if (a <= 0.01) return;
      const yy = i * ROWH + ROWH / 2 - (1 - smooth(a)) * 20;
      out.push(
        <g key={r.id} opacity={a}>
          <rect x={6} y={yy - ROWH / 2 + 4} width={MAPW - 12} height={ROWH - 8} rx={10} fill={READ_LIT} opacity={0.08 + 0.25 * Math.sin(Math.PI * a)} />
          <RowLine y={yy} id={r.id} type={r.type} value={r.vals[r.vals.length - 1].v} />
        </g>,
      );
    });
  }
  return (
    <g>
      <rect
        x={-14}
        y={-58}
        width={MAPW + 28}
        height={5 * ROWH + 74}
        rx={18}
        fill="#0c1420"
        fillOpacity={0.85}
        stroke={TAPE_LIT}
        strokeWidth={lerp(2.5, 1.2, thin)}
        strokeDasharray={thin > 0.5 ? '8 7' : undefined}
        opacity={frame}
      />
      <text x={6} y={-20} fontSize={30} fontWeight={800} fontFamily={UI} fill="#e8eef8" opacity={frame}>
        {header}
      </text>
      {sub && (
        <text x={MAPW - 4} y={-22} fontSize={22} fontWeight={600} fontFamily={UI} fill={DIM} textAnchor="end" opacity={frame * subOn}>
          {sub}
        </text>
      )}
      {out}
    </g>
  );
}

function Laptop({ opacity }: { opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={-34} y={-78} width={MAPW + 68} height={5 * ROWH + 104} rx={24} fill="none" stroke="#9aa6b8" strokeWidth={5} />
      <path d={`M${-40} ${5 * ROWH + 44}h${MAPW + 80}l-30 26h${-MAPW - 20}z`} fill="#2a3242" stroke="#9aa6b8" strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const T = s.get(S.life) * voice.duration;
  const pulse = 0.5 + 0.5 * Math.sin(T * 2.6);
  const TCY = s.get(S.tapeY);
  const TY = TCY - CH / 2;
  const compress = s.get(S.compress);
  const typed = s.get(S.typed);
  const snap = s.get(S.snap);
  const reset = s.get(S.reset);
  const card = s.get(S.card);
  const order = s.get(S.order);
  const l3Out = s.get(S.l3Out);
  const split = s.get(S.split);
  const two = s.get(S.two);

  // History cells shrink when the snapshot arrives.
  const hp = lerp(110, 44, compress);
  const hw = lerp(100, 36, compress);
  const SX0 = X0 + 10 * hp + 10;
  const SP = 100;
  const SW = 92;
  const slotX = (i: number) => (i < 10 ? X0 + i * hp : i < 16 ? SX0 + (i - 10) * SP : SX0 + 6 * SP);
  const slotW = (i: number) => (i < 10 ? hw : SW);
  const nSlots = 10 + snap + reset;
  const lastI = Math.ceil(nSlots - 0.001) - 1;
  const endX = lastI < 10 ? X0 + 9 * hp + hw : slotX(lastI) + SW * clamp(nSlots - lastI);
  const ph = s.get(S.ph);
  const phI = Math.floor(ph);
  const phF = ph - phI;
  const phX = lerp(slotX(phI), slotX(Math.min(phI + 1, 16)), phF);
  const phW = lerp(slotW(phI), slotW(Math.min(phI + 1, 16)), phF);

  // Maps.
  const m1x = lerp(330, 70, split);
  const m1k = lerp(1, 0.75, split);
  const m2x = 724;
  const mapY = 300;

  const cells: JSX.Element[] = [];
  LOG.forEach((e, i) => {
    const ty = stag(typed, i, 10, 2);
    const isCard = i === 0 && card > 0.01;
    const lit = Math.max(
      s.get(S.phOn) * clamp(1 - Math.abs(ph - i)),
      (e.type === 'user' ? s.get(S.tU) : e.type === 'message' ? s.get(S.tM) : s.get(S.tR)) * (1 - l3Out) * 0.5 * (1 - order),
      order > 0 && order < 1 ? clamp(1 - Math.abs(order * 11 - i - 0.5)) : 0,
    );
    cells.push(
      <Cell
        key={i}
        id={ID}
        x={X0 + i * hp}
        y={TY}
        w={hw}
        h={CH}
        tint={tint[i](ty)}
        rim={ty > 0.5 ? '#ffffff' : TAPE_LIT}
        seed={i + 11}
        marks={ty < 0.5}
        lit={lit}
        litColor="#ffffff"
        opacity={(isCard ? 1 - clamp(card * 3) : 1) * s.get(S.intro)}
      >
        {ty > 0.01 && compress < 0.6 && (
          <g opacity={ty * (1 - compress / 0.6)}>
            <OpMark op={e.op} x={22} y={22} />
            <text x={hw / 2} y={CH / 2 + 26} fontSize={30} fontWeight={800} fontFamily={MONO} textAnchor="middle" fill={DARK} opacity={1 - clamp(s.get(S.fold) - i - 1)}>
              {e.key}
            </text>
          </g>
        )}
      </Cell>,
    );
  });
  // Snapshot cells: start, four rows of current state, end; then the reset.
  const snapCells: JSX.Element[] = [];
  for (let k = 0; k < 6; k++) {
    const a = clamp(snap - k);
    if (a <= 0.01) continue;
    const isMark = k === 0 || k === 5;
    const r = FINAL[k - 1];
    snapCells.push(
      <Cell
        key={`s${k}`}
        id={ID}
        x={SX0 + k * SP}
        y={TY - (1 - smooth(a)) * 50}
        w={SW}
        h={CH}
        tint={isMark ? '#cfd8e6' : ENT[r.type]}
        rim="#ffffff"
        marks={false}
        opacity={clamp(a * 2)}
        lit={s.get(S.phOn) * clamp(1 - Math.abs(ph - 10 - k))}
        litColor="#ffffff"
      >
        {isMark ? (
          <text x={SW / 2} y={CH / 2 + 22} fontSize={64} fontWeight={700} fontFamily={UI} textAnchor="middle" fill={DARK}>
            {k === 0 ? '⟦' : '⟧'}
          </text>
        ) : (
          <g>
            <OpMark op="insert" x={22} y={22} />
            <text x={SW / 2} y={CH / 2 + 26} fontSize={30} fontWeight={800} fontFamily={MONO} textAnchor="middle" fill={DARK}>
              {r.id.split('/')[1]}
            </text>
          </g>
        )}
      </Cell>,
    );
  }
  if (reset > 0.01) {
    snapCells.push(
      <Cell key="reset" id={ID} x={SX0 + 6 * SP} y={TY - (1 - smooth(reset)) * 50} w={SW} h={CH} tint={TROUBLE} rim="#ffffff" marks={false} opacity={clamp(reset * 2)}>
        <text x={SW / 2} y={CH / 2 + 9} fontSize={25} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={DARK}>
          reset
        </text>
      </Cell>,
    );
  }

  const truth = s.get(S.truth);
  const l8Out = s.get(S.l8Out);

  // the opening's abstract table of rows
  const rows0 = s.get(S.rows0);
  const change0 = s.get(S.change0);

  // the large change-event card
  const cx = lerp(X0 + 50, 640, smooth(card));
  const cy = lerp(TCY, 150, smooth(card));
  const ck = lerp(0.18, 1, smooth(card));
  const flip = s.get(S.flip);
  const opNow: Op = flip < 0.5 ? 'insert' : flip < 1.5 ? 'update' : 'delete';

  return (
    <g>
      <CastDefs id={ID} />
      <Pool id={ID} x={640} y={TCY + 120} rx={720} ry={320} />

      {/* the tape */}
      <Rail x0={X0 - 14} x1={endX + 22} y={TCY} h={CH + 26} stroke={truth > 0 ? interpolateRgb(TAPE, '#e8eef8')(truth * (1 - l8Out)) : TAPE} />
      {truth > 0.01 && <rect x={X0 - 18} y={TY - 17} width={endX - X0 + 44} height={CH + 34} rx={20} fill="none" stroke="#e8eef8" strokeWidth={5} opacity={truth * (1 - l8Out)} />}
      {cells}
      {snapCells}
      <Shine id={ID} x0={X0 - 14} x1={endX + 22} y={TCY} h={CH + 16} phase={T / 7} />
      <Head id={ID} x={endX + 8} y={TCY} h={CH} pulse={pulse} />
      <Playhead x={phX} y={TY} w={phW} h={CH} opacity={s.get(S.phOn)} />

      {/* line 0 */}
      <Txt x={X0} y={TY - 36} size={30} anchor="start" color={TAPE_LIT} opacity={s.get(S.tokens)}>
        token streams
      </Txt>
      {rows0 > 0.01 && (
        <g opacity={rows0}>
          {[0, 1, 2].map((r) => {
            const w = r === 1 ? lerp(220, 330, smooth(change0)) : 260 - r * 30;
            const fl = r === 1 ? Math.sin(Math.PI * change0) : 0;
            return (
              <g key={r} transform={`translate(0,${(1 - rows0) * 20})`}>
                <rect x={380} y={420 + r * 56} width={520} height={44} rx={10} fill="#0f1826" stroke={TAPE_LIT} strokeOpacity={0.5} />
                <rect x={380} y={420 + r * 56} width={520} height={44} rx={10} fill={BOOK} opacity={0.35 * fl} />
                <rect x={396} y={430 + r * 56} width={120} height={24} rx={7} fill={[ENT.user, ENT.message, ENT.user][r]} />
                <rect x={540} y={436 + r * 56} width={w} height={12} rx={6} fill="#e8eef8" opacity={0.7} />
              </g>
            );
          })}
          <Txt x={920} y={480} size={30} anchor="start" opacity={s.get(S.rowsWord)}>
            rows that change
          </Txt>
        </g>
      )}

      {/* line 1 */}
      <g opacity={1 - s.get(S.l1Out)}>
        <Txt x={X0} y={TY - 36} size={30} anchor="start" color={TAPE_LIT} opacity={s.get(S.structured)}>
          structured mode
        </Txt>
        <Txt x={640} y={TY + CH + 76} size={30} opacity={s.get(S.typedWord)}>
          typed messages, not raw bytes
        </Txt>
      </g>

      {/* line 2: the change event, large */}
      {card > 0.01 && (
        <g transform={`translate(${cx},${cy}) scale(${ck})`} opacity={clamp(card * 3)}>
          <rect x={-320} y={-100} width={640} height={200} rx={22} fill={ENT.user} />
          <rect x={-320} y={-100} width={640} height={200} rx={22} fill={`url(#${ID}-shade)`} />
          <rect x={-310} y={-90} width={620} height={180} rx={16} fill="#0d1522" opacity={0.92} />
          <g fontFamily={MONO} fontWeight={700} fontSize={30} fill="#e8eef8">
            <text x={-280} y={-38} opacity={s.get(S.cType)}>
              type: <tspan fill={ENT.user}>user</tspan>
            </text>
            <text x={-280} y={8} opacity={s.get(S.cKey)}>
              key: 1
            </text>
            <text x={-280} y={54} opacity={s.get(S.cVal)}>
              value: {'{'} name: 'Alice' {'}'}
            </text>
          </g>
          {s.get(S.cOp) > 0.01 && (
            <g transform={`translate(205,-38) scale(${lerp(0.5, 1, clamp(s.get(S.cOp)))})`} opacity={clamp(s.get(S.cOp) * 2)}>
              <rect x={-88} y={-24} width={176} height={48} rx={24} fill={OPC[opNow]} />
              <OpMark op={opNow} x={-52} y={0} r={10} />
              <text x={16} y={10} fontSize={28} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={DARK}>
                {opNow}
              </text>
            </g>
          )}
          <ExampleTag x={290} y={78} anchor="end" text="an example" opacity={s.get(S.cType)} />
        </g>
      )}

      {/* line 3: the three types and their order */}
      <g opacity={1 - l3Out}>
        <Txt x={X0 + hw / 2} y={TY + CH + 60} size={30} color={ENT.user} opacity={s.get(S.tU)}>
          users
        </Txt>
        <Txt x={X0 + 3 * hp + hw / 2} y={TY + CH + 60} size={30} color={ENT.reaction} opacity={s.get(S.tR)}>
          reactions
        </Txt>
        <Txt x={X0 + 7 * hp + hw / 2} y={TY + CH + 60} size={30} color={ENT.message} opacity={s.get(S.tM)}>
          messages
        </Txt>
        {order > 0.01 && (
          <g>
            <line x1={X0} y1={TY - 26} x2={lerp(X0, X0 + 9 * hp + hw, order)} y2={TY - 26} stroke="#e8eef8" strokeWidth={4} strokeLinecap="round" />
            <path d={`M${lerp(X0, X0 + 9 * hp + hw, order) + 4} ${TY - 26}l-16 -9v18z`} fill="#e8eef8" />
          </g>
        )}
        <Txt x={640} y={TY + CH + 150} size={46} weight={800} opacity={clamp(order * 3)}>
          one strict order
        </Txt>
      </g>

      {/* the map(s) */}
      {s.get(S.mapOn) > 0.01 && (
        <g>
          <g transform={`translate(${m1x},${mapY}) scale(${m1k})`} opacity={s.get(S.mapOn)}>
            <Laptop opacity={split} />
            <MapView
              fold={s.get(S.fold)}
              wipe={s.get(S.wipe)}
              refill={s.get(S.refill)}
              header={split > 0.5 ? 'reader 1' : s.get(S.sem) > 0.5 ? 'database semantics' : s.get(S.cache) > 0.5 ? 'map: cache of the fold' : 'a map'}
              sub={split > 0.5 || s.get(S.cache) > 0.5 ? undefined : 'type + key → latest value'}
              subOn={s.get(S.mapSub)}
              thin={s.get(S.cache)}
            />
            <Txt x={MAPW / 2} y={130} size={30} color={DIM} opacity={s.get(S.empty)}>
              start empty
            </Txt>
          </g>
          {split > 0.01 && (
            <g transform={`translate(${m2x + (1 - split) * 200},${mapY}) scale(0.75)`} opacity={split * (1 - two)}>
              <Laptop opacity={1} />
              <MapView fold={s.get(S.fold2)} header="reader 2" />
            </g>
          )}
          {split > 0.01 && (
            <g opacity={(1 - two) * clamp(s.get(S.eq) * 2)}>
              <Txt x={629} y={420} size={86} weight={800} color={RIGHT}>
                =
              </Txt>
              <Txt x={629} y={470} size={26} color={RIGHT}>
                identical
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 5: what each operation does */}
      <g opacity={1 - s.get(S.l5Out)}>
        <Txt x={50} y={360} size={26} anchor="start" color={RIGHT} opacity={s.get(S.opI)}>
          insert: adds a row
        </Txt>
        <Txt x={50} y={410} size={26} anchor="start" color={BOOK} opacity={s.get(S.opU)}>
          update: overwrites it
        </Txt>
        <Txt x={50} y={460} size={26} anchor="start" color={TROUBLE} opacity={s.get(S.opD)}>
          delete: removes it
        </Txt>
        <g opacity={s.get(S.mem)}>
          <Txt x={1105} y={360} size={26}>
            each reader
          </Txt>
          <Txt x={1105} y={395} size={26}>
            rebuilds the map
          </Txt>
          <Txt x={1105} y={430} size={26}>
            in memory
          </Txt>
        </g>
      </g>

      {/* line 7: snapshot labels and the late joiner */}
      <g opacity={1 - s.get(S.l7Out)}>
        <Txt x={SX0 + SW / 2} y={TY + CH + 42} size={24} color="#cfd8e6" opacity={clamp(snap)}>
          snapshot start
        </Txt>
        <Txt x={SX0 + 5 * SP + SW / 2} y={TY + CH + 42} size={24} color="#cfd8e6" opacity={clamp(snap - 5)}>
          snapshot end
        </Txt>
        {s.get(S.late) > 0.01 && (
          <g opacity={s.get(S.late)}>
            <path
              d={`M${X0 + 10} ${TY + CH + 16}Q${(X0 + SX0) / 2} ${TY + CH + 110} ${SX0 + 6} ${TY + CH + 16}`}
              fill="none"
              stroke={READ_LIT}
              strokeWidth={4}
              strokeDasharray="3 9"
              strokeLinecap="round"
              pathLength={1}
              style={{ strokeDasharray: `${s.get(S.skip)} 1` }}
            />
            <Playhead
              x={lerp(X0, SX0, smooth(s.get(S.skip)))}
              y={TY - Math.sin(Math.PI * s.get(S.skip)) * 0}
              w={lerp(hw, SW, s.get(S.skip))}
              h={CH}
              opacity={1}
            />
            <Txt x={50} y={TY + CH + 100} size={26} anchor="start" color={READ_LIT}>
              late joiner
            </Txt>
            <Txt x={50} y={TY + CH + 132} size={26} anchor="start" color={READ_LIT}>
              skips history
            </Txt>
          </g>
        )}
      </g>

      {/* line 8: reset back to the snapshot; source of truth */}
      {s.get(S.back) > 0.01 && (
        <g opacity={1 - l8Out}>
          <path
            d={`M${SX0 + 6 * SP + SW / 2} ${TY - 6}Q${SX0 + 3 * SP + SW / 2} ${TY - 70} ${SX0 + SW / 2} ${TY - 6}`}
            fill="none"
            stroke={TROUBLE}
            strokeWidth={4}
            pathLength={1}
            style={{ strokeDasharray: `${s.get(S.back)} 1` }}
          />
          <path d={`M${SX0 + SW / 2} ${TY - 4}l-6 -16l14 4z`} fill={TROUBLE} opacity={clamp(s.get(S.back) * 3 - 2)} />
        </g>
      )}
      <Txt x={endX} y={TY + CH + 46} size={28} anchor="end" opacity={truth * (1 - l8Out)}>
        tape: source of truth
      </Txt>

      {/* line 9 */}
      {s.get(S.noSrv) > 0.01 && (
        <g opacity={s.get(S.noSrv)}>
          <g transform="translate(1110,370)">
            {[0, 1, 2].map((k) => (
              <g key={k}>
                <rect x={-50} y={-50 + k * 34} width={100} height={28} rx={6} fill="#1a2433" stroke="#9aa6b8" strokeWidth={2.5} />
                <circle cx={-34} cy={-36 + k * 34} r={4} fill={RIGHT} opacity={0.4} />
              </g>
            ))}
          </g>
          <Cross x={1110} y={386} r={42} p={s.get(S.srvX)} />
          <Txt x={1105} y={472} size={26}>
            no database server
          </Txt>
        </g>
      )}
      <Txt x={endX} y={TY + CH + 46} size={26} anchor="end" color={TAPE_LIT} opacity={s.get(S.next)}>
        next: make the fold reactive →
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
