// Electric Internals, chapter 4: StreamDB as one machine. The tape on top feeds a dispatcher, which routes
// events into two typed collections, which feed a live joined query. An insert flows through it; an
// optimistic write appears as a ghost row, goes round through the tape, and hardens; a failed one rolls back.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BOOK,
  CastDefs,
  Cell,
  Cross,
  DIM,
  ENT,
  ExampleTag,
  Head,
  Lines,
  MONO,
  Playhead,
  Pool,
  READ_LIT,
  RIGHT,
  Rail,
  Shine,
  TAPE_LIT,
  TROUBLE,
  Tick,
  Txt,
  UI,
  DARK,
  clamp,
  lerp,
  smooth,
  vis,
} from './cast';
import type { Ent } from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-internals-4';

// --- example data (made up, from the plan) -------------------------------------
interface Ev {
  type: Ent;
  key: string;
  chip: string;
}
const EVS: Ev[] = [
  { type: 'user', key: '1', chip: 'Alice' },
  { type: 'user', key: '2', chip: 'Bob' },
  { type: 'message', key: 'm1', chip: 'hi' },
  { type: 'message', key: 'm2', chip: 'hello' },
  { type: 'message', key: 'm3', chip: 'and now?' },
  { type: 'message', key: 'm4', chip: 'the plan' },
];
const slotOf = [0, 1, 0, 1, 2, 3];

// --- geometry -------------------------------------------------------------------
const TX0 = 120;
const PITCH = 140;
const CW = 130;
const CH = 76;
const TY = 44;
const TCY = TY + CH / 2;
const FUN_TOP = 150;
const FUN_NECK = 222;
const BIN = { user: { x0: 120, x1: 500 }, message: { x0: 780, x1: 1160 } } as const;
const BY0 = 158;
const BY1 = 286;
const QX0 = 300;
const QX1 = 980;
const QY0 = 326; // query panel top
const ROWH = 46;
const ROW0 = 392; // first row centre
const binChip = (type: Ent, slot: number) => {
  const b = type === 'user' ? BIN.user : BIN.message;
  const col = slot % 2;
  const row = Math.floor(slot / 2);
  return { x: b.x0 + 14 + col * 182, y: BY0 + 50 + row * 40 };
};

// Rows of the live query, newest on top.
interface QRow {
  text: string;
  who: string;
  type: 'plain' | 'ghost' | 'oops';
}
const QROWS: QRow[] = [
  { text: '“hi”', who: 'Alice', type: 'plain' },
  { text: '“hello”', who: 'Bob', type: 'plain' },
  { text: '“and now?”', who: 'Bob', type: 'plain' },
  { text: '“the plan”', who: 'Alice', type: 'ghost' },
  { text: '“oops”', who: 'Bob', type: 'oops' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const up = (name: string, at: number, dur = 0.5, e = ease.enter) => {
    const c = ch(name, 0);
    tl.tween(c, 1, { at, dur, ease: e });
    return c;
  };

  const life = ch('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const intro = up('intro', 0, 0.6);

  // Line 0: a folded map, then a database you can query, then a schema.
  const query0 = up('query0', voice.on(0, 'database'), 0.8, ease.move);
  const schema = up('schema', voice.on(0, 'schema'), 0.5);

  // Line 1: the schema's two collections; the dispatcher; routing.
  const sRows = up('sRows', voice.on(1, 'collection'), 0.5);
  const cType = up('cType', voice.on(1, 'entity'), 0.4);
  const cVal = up('cVal', voice.on(1, 'validator'), 0.4);
  const cKey = up('cKey', voice.on(1, 'primary'), 0.4);
  const build = up('build', voice.on(1, 'creating'), 1.2, ease.move);
  tl.tween(cam, { x: 640, y: 178, k: 1.2 }, { at: voice.on(1, 'creating'), dur: 1.3, ease: ease.move });
  const funnel = up('funnel', voice.on(1, 'dispatcher'), 0.6, ease.pop);
  const route = ch('route', 0);
  tl.tween(route, 1, { at: voice.on(1, 'routing'), dur: 1.8, ease: ease.linear });

  // Line 2: preload replays from the start; up to date; ready.
  const clear = up('clear', voice.on(2, 'preload'), 0.5, ease.move);
  const ph = ch('ph', 0);
  const phOn = ch('phOn', 0);
  tl.tween(phOn, 1, { at: voice.on(2, 'replays'), dur: 0.4, ease: ease.enter });
  const drops = EVS.map((_, k) => ch(`drop${k}`, 0));
  const fillAt = [voice.on(2, 'collections'), voice.on(2, 'fill'), voice.on(2, 'in'), voice.on(2, 'order')];
  fillAt.forEach((at, k) => {
    tl.tween(ph, k, { at: at - 0.45, dur: 0.35, ease: ease.move });
    tl.tween(drops[k], 1, { at: at - 0.45, dur: 0.75, ease: ease.move });
  });
  tl.tween(phOn, 0, { at: voice.end(2) + 0.3, dur: 0.4, ease: ease.move });
  const preWord = up('preWord', voice.on(2, 'replays'), 0.4);
  const upToDate = up('upToDate', voice.on(2, 'up'), 0.4);
  const ready = up('ready', voice.on(2, 'ready'), 0.45, ease.pop);
  const l2Out = up('l2Out', voice.end(2) + 0.4, 0.5, ease.move);

  // Line 3: the live query.
  tl.tween(cam, CAMERA_HOME, { at: voice.at(3), dur: 1.3, ease: ease.move });
  const qOn = up('qOn', voice.on(3, 'standing'), 0.7);
  const joinW = up('joinW', voice.on(3, 'joins'), 0.5);
  const rows = ch('rows', 0);
  tl.tween(rows, 1, { at: voice.on(3, 'messages'), dur: 0.5, ease: ease.enter });
  tl.tween(rows, 2, { at: voice.on(3, 'authors'), dur: 0.5, ease: ease.enter });
  const dd = up('dd', voice.on(3, 'differential'), 0.5);
  const incr = up('incr', voice.on(3, 'never'), 0.5);

  // Line 4: one insert flows through.
  const cells = ch('cells', 4);
  tl.tween(cells, 5, { at: voice.on(4, 'insert'), dur: 0.5, ease: ease.enter });
  const oneIns = up('oneIns', voice.on(4, 'insert'), 0.4);
  tl.tween(drops[4], 0.6, { at: voice.on(4, 'flows'), dur: 0.9, ease: ease.move });
  tl.tween(drops[4], 1, { at: voice.on(4, 'into'), dur: 0.6, ease: ease.move });
  tl.tween(rows, 3, { at: voice.on(4, 'only'), dur: 0.6, ease: ease.move });
  const oneRow = up('oneRow', voice.on(4, 'affected'), 0.4);
  const l4Out = up('l4Out', voice.end(4) + 0.3, 0.5, ease.move);

  // Line 5: the optimistic ghost row.
  const optW = up('optW', voice.on(5, 'optimistic'), 0.4);
  tl.tween(rows, 4, { at: voice.on(5, 'applies'), dur: 0.45, ease: ease.enter });
  const ghostW = up('ghostW', voice.on(5, 'ghost'), 0.4);
  const notYet = up('notYet', voice.on(5, 'not'), 0.4);
  const l5Out = up('l5Out', voice.end(5) + 0.3, 0.5, ease.move);

  // Line 6: appended in the background with a txid.
  const fly = ch('fly', 0);
  tl.tween(fly, 1, { at: voice.on(6, 'appended'), dur: 1.0, ease: ease.move });
  tl.tween(cells, 6, { at: voice.on(6, 'appended') + 0.9, dur: 0.4, ease: ease.enter });
  const appW = up('appW', voice.on(6, 'appended'), 0.4);
  const txid = up('txid', voice.on(6, 'transaction'), 0.45, ease.pop);
  const pathOut = up('pathOut', voice.on(6, 'tagged'), 0.5, ease.move);
  const l6Out = up('l6Out', voice.end(6) + 0.3, 0.5, ease.move);

  // Line 7: back around; the txid matches; the ghost hardens.
  const pulse7 = ch('pulse7', 0);
  tl.tween(pulse7, 1, { at: voice.on(7, 'comes'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse7, 0, { at: voice.on(7, 'around'), dur: 0.6, ease: ease.move });
  tl.tween(drops[5], 0.6, { at: voice.on(7, 'through'), dur: 0.9, ease: ease.move });
  tl.tween(drops[5], 1, { at: voice.on(7, 'into'), dur: 0.6, ease: ease.move });
  const match = up('match', voice.on(7, 'awaited'), 0.5);
  const matchTick = up('matchTick', voice.on(7, 'matches'), 0.4);
  const harden = up('harden', voice.on(7, 'hardens'), 0.6, ease.move);
  const l7Out = up('l7Out', voice.end(7) + 0.35, 0.5, ease.move);

  // Line 8: a second write fails and rolls back.
  tl.tween(rows, 5, { at: voice.on(8, 'if'), dur: 0.35, ease: ease.enter });
  const fly2 = ch('fly2', 0);
  tl.tween(fly2, 0.55, { at: voice.on(8, 'if') + 0.2, dur: voice.on(8, 'fails') - voice.on(8, 'if') - 0.2, ease: ease.move });
  const fail = up('fail', voice.on(8, 'fails'), 0.4);
  const roll = up('roll', voice.on(8, 'rolls'), 0.6, ease.move);
  const confW = up('confW', voice.on(8, 'confirmed'), 0.5);
  const l8Out = up('l8Out', voice.end(8) + 0.35, 0.5, ease.move);

  // Line 9: the loop.
  const loop = up('loop', voice.on(9, 'reads'), 0.8, ease.draw);
  const readsW = up('readsW', voice.on(9, 'reads'), 0.4);
  const writesW = up('writesW', voice.on(9, 'writes'), 0.4);
  const loopRun = ch('loopRun', 0);
  tl.tween(loopRun, 3.2, { at: voice.on(9, 'reactivity'), dur: D - 0.9 - voice.on(9, 'reactivity'), ease: ease.linear });
  const files = up('files', voice.on(9, 'files') - 0.1, 0.5);

  return {
    tl, cam, life, intro, query0, schema, sRows, cType, cVal, cKey, build, funnel, route, clear, ph, phOn, drops,
    preWord, upToDate, ready, l2Out, qOn, joinW, rows, dd, incr, cells, oneIns, oneRow, l4Out, optW, ghostW, notYet,
    l5Out, fly, appW, txid, l6Out, pulse7, match, matchTick, harden, l7Out, fly2, fail, roll, confW, l8Out, loop,
    readsW, writesW, loopRun, files, pathOut,
  };
}
const scene = buildScene();

function OpPlus({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 8} ${y}h16M${x} ${y - 8}v16`} stroke={DARK} strokeWidth={4} strokeLinecap="round" />;
}

/** Where an event is on its way down: from its cell, through the funnel, along a lane, into its bin. */
function dropPos(k: number, d: number, cellCx: number): { x: number; y: number } {
  const ev = EVS[k];
  const c = binChip(ev.type, slotOf[k]);
  const bx = c.x + 84;
  const by = c.y;
  if (d < 0.35) {
    const u = smooth(d / 0.35);
    return { x: lerp(cellCx, 640, u), y: lerp(TY + CH, FUN_TOP + 6, u) };
  }
  if (d < 0.6) {
    const u = (d - 0.35) / 0.25;
    return { x: 640, y: lerp(FUN_TOP + 6, FUN_NECK, u) };
  }
  const u = smooth((d - 0.6) / 0.4);
  return { x: lerp(640, bx, u), y: lerp(FUN_NECK, by, u) - Math.sin(Math.PI * u) * 10 };
}

function Chip({ x, y, text, type, dashed = 0, glow = 0, opacity = 1, textOp = 1 }: { x: number; y: number; text: string; type: Ent; dashed?: number; glow?: number; opacity?: number; textOp?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 6} y={y - 22} width={180} height={44} rx={12} fill={RIGHT} opacity={0.35 * glow} />}
      <rect
        x={x}
        y={y - 16}
        width={168}
        height={32}
        rx={9}
        fill={ENT[type]}
        fillOpacity={lerp(1, 0.25, dashed)}
        stroke={ENT[type]}
        strokeWidth={2.5}
        strokeDasharray={dashed > 0.5 ? '6 5' : undefined}
      />
      <text x={x + 84} y={y + 8} fontSize={21} fontFamily={UI} fontWeight={700} textAnchor="middle" fill={dashed > 0.5 ? '#e8eef8' : DARK} opacity={textOp}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const T = s.get(S.life) * voice.duration;
  const pulse = 0.5 + 0.5 * Math.sin(T * 2.6);
  const intro = s.get(S.intro);
  const cells = s.get(S.cells);
  const off = (6 - cells) * (PITCH / 2);
  const cellX = (k: number) => TX0 + off + k * PITCH;
  const headX = TX0 + off + cells * PITCH - 5;
  const build = s.get(S.build);
  const funnel = s.get(S.funnel);
  const clear = s.get(S.clear);
  const qOn = s.get(S.qOn);
  const query0 = s.get(S.query0);
  const schema = s.get(S.schema);
  const rowsN = s.get(S.rows);
  const harden = s.get(S.harden);
  const roll = s.get(S.roll);
  const drops = S.drops.map((c) => s.get(c));
  const upToDate = s.get(S.upToDate);

  // --- tape cells ---
  const tape: JSX.Element[] = [];
  EVS.forEach((ev, k) => {
    const a = clamp(cells - k);
    if (a <= 0.01) return;
    const lit = Math.max(s.get(S.phOn) * clamp(1 - Math.abs(s.get(S.ph) - k)), k === 5 ? s.get(S.pulse7) : 0, k === 4 ? s.get(S.oneIns) * (1 - s.get(S.l4Out)) * 0.6 : 0);
    tape.push(
      <Cell key={k} id={ID} x={cellX(k)} y={TY - (1 - smooth(a)) * 40} w={CW} h={CH} tint={ENT[ev.type]} rim="#ffffff" marks={false} lit={lit} litColor="#ffffff" opacity={clamp(a * 2) * intro}>
        <OpPlus x={20} y={20} />
        <text x={CW / 2} y={k === 5 && s.get(S.txid) * (1 - s.get(S.l7Out)) > 0.01 ? 36 : 50} fontSize={30} fontWeight={800} fontFamily={MONO} textAnchor="middle" fill={DARK} opacity={1 - (drops[k] >= 0.999 ? s.get(k < 4 ? S.l2Out : k === 4 ? S.l4Out : S.l7Out) : 0)}>
          {ev.key}
        </text>
        {k === 5 && s.get(S.txid) * (1 - s.get(S.l7Out)) > 0.01 && (
          <g opacity={clamp(s.get(S.txid) * 2) * (1 - s.get(S.l7Out))}>
            <rect x={8} y={44} width={CW - 16} height={26} rx={7} fill={DARK} opacity={0.85} />
            <text x={CW / 2} y={64} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#ffd27a">
              txid: 7f2c
            </text>
          </g>
        )}
      </Cell>,
    );
  });

  // --- the folded map of the opening, which splits into the two collections ---
  const mapRows = [0, 1, 2, 3];
  const mapX0 = lerp(380, QX0, query0);
  const mapX1 = lerp(900, QX1, query0);
  const mapOp = 1 - smooth(build);

  // --- query rows (newest on top) ---
  const alive = QROWS.map((_, i) => {
    const a = clamp(rowsN - i);
    if (i === 4) return a * (1 - roll);
    return a;
  });
  const qRows: JSX.Element[] = [];
  QROWS.forEach((r, i) => {
    const a = alive[i];
    if (a <= 0.005) return;
    let above = 0;
    for (let j = i + 1; j < QROWS.length; j++) above += smooth(alive[j]);
    const y = ROW0 + above * ROWH - (1 - smooth(clamp(rowsN - i))) * 24;
    const isGhost = r.type === 'ghost' ? 1 - harden : r.type === 'oops' ? 1 : 0;
    const flash = i === 2 ? s.get(S.oneRow) * (1 - s.get(S.l4Out)) : i === 3 ? harden * (1 - s.get(S.l7Out)) : 0;
    const k = i === 4 ? lerp(1, 0.6, roll) : 1;
    qRows.push(
      <g key={i} opacity={clamp(a * 2) * qOn} transform={`translate(${640},${y}) scale(${k}) translate(${-640},${-y})`}>
        <rect
          x={QX0 + 14}
          y={y - ROWH / 2 + 4}
          width={QX1 - QX0 - 28}
          height={ROWH - 8}
          rx={10}
          fill={isGhost > 0.5 ? BOOK : '#16233a'}
          fillOpacity={isGhost > 0.5 ? 0.14 : 1}
          stroke={isGhost > 0.5 ? BOOK : TAPE_LIT}
          strokeOpacity={isGhost > 0.5 ? 1 : 0.35}
          strokeWidth={isGhost > 0.5 ? 3 : 1.5}
          strokeDasharray={isGhost > 0.5 ? '9 7' : undefined}
        />
        {flash > 0.01 && <rect x={QX0 + 14} y={y - ROWH / 2 + 4} width={QX1 - QX0 - 28} height={ROWH - 8} rx={10} fill={RIGHT} opacity={0.3 * Math.sin(Math.PI * clamp(flash))} />}
        <text x={QX0 + 36} y={y + 10} fontSize={28} fontFamily={UI} fontWeight={600} fill="#e8eef8">
          {r.text}
          <tspan dx={18} fill={ENT.user}>
            {r.who}
          </tspan>
        </text>
        {r.type === 'ghost' && (
          <g opacity={vis(s.get(S.txid), harden)}>
            <rect x={QX1 - 178} y={y - 15} width={150} height={30} rx={8} fill="none" stroke="#ffd27a" strokeWidth={2} strokeDasharray="5 4" />
            <text x={QX1 - 103} y={y + 7} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#ffd27a">
              txid: 7f2c
            </text>
          </g>
        )}
      </g>,
    );
  });
  const ghostY = (() => {
    let above = 0;
    for (let j = 4; j < QROWS.length; j++) above += smooth(alive[j]);
    return ROW0 + above * ROWH;
  })();

  // the write's flight from the ghost row to the tape head
  const flightPath = (u: number, y0: number) => {
    // right along the row, up the side, then left to the head
    const pts = [
      [QX1, y0],
      [1195, y0],
      [1195, TCY],
      [cellX(5) + CW / 2, TCY],
    ];
    const seg = [Math.abs(pts[1][0] - pts[0][0]), Math.abs(pts[2][1] - pts[1][1]), Math.abs(pts[3][0] - pts[2][0])];
    const total = seg[0] + seg[1] + seg[2];
    let d = u * total;
    for (let i = 0; i < 3; i++) {
      if (d <= seg[i] || i === 2) {
        const f = seg[i] > 0 ? clamp(d / seg[i]) : 1;
        return { x: lerp(pts[i][0], pts[i + 1][0], f), y: lerp(pts[i][1], pts[i + 1][1], f) };
      }
      d -= seg[i];
    }
    return { x: pts[3][0], y: pts[3][1] };
  };
  const fly = s.get(S.fly);
  const fly2 = s.get(S.fly2);
  const F1 = flightPath(fly, ROW0);
  const F2 = flightPath(fly2, ROW0);

  // the loop of line 9
  const loop = s.get(S.loop);
  const loopPts: [number, number][] = [
    [cellX(5) + CW / 2, TCY],
    [640, TCY],
    [640, FUN_NECK],
    [960, FUN_NECK + 10],
    [960, BY1],
    [720, QY0 + 6],
    [QX1, ROW0 + 60],
    [1195, ROW0 + 60],
    [1195, TCY],
    [cellX(5) + CW / 2, TCY],
  ];
  const loopD = 'M' + loopPts.map((p) => `${p[0]} ${p[1]}`).join('L');
  const lens = loopPts.slice(1).map((p, i) => Math.hypot(p[0] - loopPts[i][0], p[1] - loopPts[i][1]));
  const loopLen = lens.reduce((a, b) => a + b, 0);
  const loopAt = (u: number) => {
    let d = (u - Math.floor(u)) * loopLen;
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i]) {
        const f = d / lens[i];
        return { x: lerp(loopPts[i][0], loopPts[i + 1][0], f), y: lerp(loopPts[i][1], loopPts[i + 1][1], f) };
      }
      d -= lens[i];
    }
    return { x: loopPts[0][0], y: loopPts[0][1] };
  };
  const loopRun = s.get(S.loopRun);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />
      <Pool id={ID} x={640} y={300} rx={700} ry={320} />

      {/* the loop, behind everything */}
      {loop > 0.01 && (
        <g>
          <path d={loopD} fill="none" stroke={TAPE_LIT} strokeWidth={14} strokeLinejoin="round" opacity={0.12} pathLength={1} style={{ strokeDasharray: `${loop} 1` }} />
          <path d={loopD} fill="none" stroke={TAPE_LIT} strokeWidth={3} strokeLinejoin="round" strokeDasharray="4 10" opacity={0.7 * loop} />
          {loopRun > 0 &&
            [0, 0.33, 0.66].map((o) => {
              const p = loopAt(loopRun / 3 + o);
              return <circle key={o} cx={p.x} cy={p.y} r={9} fill="#e8eef8" opacity={loop} />;
            })}
        </g>
      )}

      {/* the tape */}
      <Rail x0={cellX(0) - 14} x1={headX + 22} y={TCY} h={CH + 24} opacity={intro} />
      {tape}
      <Shine id={ID} x0={cellX(0) - 14} x1={headX + 22} y={TCY} h={CH + 14} phase={T / 7} opacity={intro} />
      <Head id={ID} x={headX + 6} y={TCY} h={CH} pulse={pulse} opacity={intro} />
      <Playhead x={cellX(Math.min(5, s.get(S.ph)))} y={TY} w={CW} h={CH} opacity={s.get(S.phOn)} />

      {/* dispatcher funnel */}
      {funnel > 0.01 && (
        <g opacity={clamp(funnel * 2)} transform={`translate(640,${FUN_TOP}) scale(${lerp(0.6, 1, clamp(funnel))}) translate(-640,${-FUN_TOP})`}>
          <path d={`M560 ${FUN_TOP}H720L662 ${FUN_TOP + 52}V${FUN_NECK}H618V${FUN_TOP + 52}Z`} fill="#2a3446" stroke="#a9b8cf" strokeWidth={3} strokeLinejoin="round" />
          <path d={`M574 ${FUN_TOP + 6}H706`} stroke="#fff" strokeOpacity={0.3} strokeWidth={2} />
          <path d={`M618 ${FUN_NECK}C600 ${FUN_NECK + 6} 540 ${FUN_NECK} ${BIN.user.x1} ${FUN_NECK}`} fill="none" stroke={ENT.user} strokeWidth={4} opacity={0.7} />
          <path d={`M662 ${FUN_NECK}C680 ${FUN_NECK + 6} 740 ${FUN_NECK} ${BIN.message.x0} ${FUN_NECK}`} fill="none" stroke={ENT.message} strokeWidth={4} opacity={0.7} />
          <Txt x={640} y={FUN_NECK + 38} size={24} color="#c9d6ea">
            dispatcher
          </Txt>
        </g>
      )}

      {/* the collections */}
      {build > 0.01 &&
        (['user', 'message'] as const).map((type) => {
          const b = BIN[type];
          const name = type === 'user' ? 'users' : 'messages';
          return (
            <g key={type} opacity={clamp(build * 2)}>
              <rect x={b.x0} y={BY0} width={b.x1 - b.x0} height={BY1 - BY0} rx={16} fill="#0e1726" stroke={ENT[type]} strokeWidth={3} />
              <text x={b.x0 + 16} y={BY0 + 26} fontSize={24} fontWeight={800} fontFamily={UI} fill={ENT[type]}>
                {name}
              </text>
            </g>
          );
        })}
      {/* chips in the collections: first from the opening map, then from the preload, then new writes.
          Each collection's chip words are one text, read together. */}
      {(() => {
        const chipState = EVS.map((ev, k) => {
          const c = binChip(ev.type, slotOf[k]);
          const fromMap = k < 4 ? smooth(build) * (1 - clear) : 0;
          const dropped = drops[k] >= 0.999 ? 1 : 0;
          const o = Math.max(fromMap, dropped);
          const buffered = k < 4 && dropped > 0 && upToDate < 0.5 ? 1 : 0;
          const glow = k === 5 ? s.get(S.match) * (1 - s.get(S.l7Out)) : k === 4 ? s.get(S.oneIns) * (1 - s.get(S.l4Out)) * (drops[4] >= 1 ? 1 : 0) : 0;
          const mx = lerp(mapX0 + 30, c.x, smooth(build));
          const my = lerp(370 + k * 46, c.y, smooth(build));
          return { ev, k, o, buffered, glow, x: dropped ? c.x : mx, y: dropped ? c.y : my };
        });
        const textOp = 1 - s.get(S.loop);
        return (
          <g>
            {chipState.map((c) => (
              <Chip key={c.k} x={c.x} y={c.y} text="" type={c.ev.type} dashed={c.buffered} glow={c.glow} opacity={c.o} textOp={0} />
            ))}
            {(['user', 'message'] as const).map((type) => {
              const mine = chipState.filter((c) => c.ev.type === type && c.o > 0.01);
              if (!mine.length || textOp <= 0.01) return null;
              return (
                <text key={type} fontSize={21} fontFamily={UI} fontWeight={700} textAnchor="middle" opacity={textOp}>
                  {mine.map((c) => (
                    <tspan key={c.k} x={c.x + 84} y={c.y + 8} fill={c.buffered ? '#e8eef8' : DARK} fillOpacity={c.o}>
                      {c.ev.chip}
                    </tspan>
                  ))}
                </text>
              );
            })}
          </g>
        );
      })()}
      {/* events on their way down */}
      {EVS.map((ev, k) => {
        const d = drops[k];
        if (d <= 0.001 || d >= 0.999) return null;
        const p = dropPos(k, d, cellX(k) + CW / 2);
        return <rect key={k} x={p.x - 16} y={p.y - 12} width={32} height={24} rx={6} fill={ENT[ev.type]} stroke="#fff" strokeWidth={2} />;
      })}
      {/* routing pulses (line 1) */}
      {s.get(S.route) > 0 &&
        s.get(S.route) < 1 &&
        [0, 1, 2, 3].map((k) => {
          const d = clamp(s.get(S.route) * 1.8 - k * 0.27);
          if (d <= 0 || d >= 1) return null;
          const p = dropPos(k, d, cellX(k) + CW / 2);
          return <circle key={k} cx={p.x} cy={p.y} r={10} fill={ENT[EVS[k].type]} stroke="#fff" strokeWidth={2} />;
        })}

      {/* the opening's folded map, growing into a database you can query */}
      {mapOp > 0.01 && (
        <g opacity={mapOp * intro}>
          <rect x={mapX0} y={300} width={mapX1 - mapX0} height={250} rx={18} fill="#0c1420" stroke={TAPE_LIT} strokeWidth={2.5} />
          <text x={mapX0 + 18} y={336} fontSize={28} fontWeight={800} fontFamily={UI} fill="#e8eef8">
            {query0 > 0.5 ? 'a database you can query' : 'a folded map'}
          </text>
          {query0 > 0.01 && (
            <g opacity={query0}>
              <circle cx={mapX1 - 40} cy={326} r={11} fill="none" stroke={TAPE_LIT} strokeWidth={3.5} />
              <line x1={mapX1 - 32} y1={334} x2={mapX1 - 22} y2={344} stroke={TAPE_LIT} strokeWidth={3.5} strokeLinecap="round" />
            </g>
          )}
          {mapRows.map((k) => {
            const ev = EVS[k];
            const fly = smooth(build);
            if (fly > 0.02) return null;
            return <Chip key={k} x={mapX0 + 30} y={370 + k * 46} text={ev.chip} type={ev.type} />;
          })}
        </g>
      )}

      {/* the schema card */}
      {schema > 0.01 && build < 0.99 && (
        <g opacity={schema * (1 - smooth(build))}>
          <rect x={300} y={140} width={680} height={150} rx={18} fill="#101a2a" stroke="#e8eef8" strokeWidth={2.5} />
          <text x={320} y={174} fontSize={28} fontWeight={800} fontFamily={UI} fill="#e8eef8">
            schema
          </text>
          {(['user', 'message'] as const).map((type, r) => {
            const y = 214 + r * 46;
            const name = type === 'user' ? 'users' : 'messages';
            return (
              <g key={type} opacity={s.get(S.sRows)}>
                {[
                  { t: `type ${type}`, p: s.get(S.cType), x: 470 },
                  { t: 'validator', p: s.get(S.cVal), x: 650 },
                  { t: 'key id', p: s.get(S.cKey), x: 810 },
                ].map((c) => (
                  <rect key={c.t} x={c.x} y={y - 16} width={c.t.length * 12 + 26} height={32} rx={9} fill="none" stroke={ENT[type]} strokeWidth={2} opacity={clamp(c.p * 2)} />
                ))}
                <text y={y + 8} fontSize={26} fontWeight={800} fontFamily={UI} fill={ENT[type]}>
                  <tspan x={320}>{name}</tspan>
                  {[
                    { t: `type ${type}`, p: s.get(S.cType), x: 470 },
                    { t: 'validator', p: s.get(S.cVal), x: 650 },
                    { t: 'key id', p: s.get(S.cKey), x: 810 },
                  ].map((c) => (
                    <tspan key={c.t} x={c.x + (c.t.length * 12 + 26) / 2} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#e8eef8" fillOpacity={clamp(c.p * 2)}>
                      {c.t}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* preload words: one place under the funnel */}
      <g opacity={1 - s.get(S.l2Out)}>
        <Txt x={640} y={318} size={26} opacity={s.get(S.preWord) * (1 - upToDate)}>
          preload: replay from the start
        </Txt>
        <Txt x={640} y={318} size={26} color={RIGHT} opacity={upToDate * (1 - s.get(S.ready))}>
          up to date
        </Txt>
        {s.get(S.ready) > 0.01 && (
          <g transform={`translate(640,316) scale(${lerp(1.5, 1, clamp(s.get(S.ready)))})`} opacity={clamp(s.get(S.ready) * 2)}>
            <rect x={-80} y={-28} width={160} height={52} rx={26} fill={RIGHT} />
            <text x={0} y={10} fontSize={30} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={DARK}>
              ready
            </text>
          </g>
        )}
      </g>
      <ExampleTag x={900} y={146} text="an example" opacity={intro} />

      {/* the live query */}
      {qOn > 0.01 && (
        <g opacity={qOn}>
          <path d={`M${(BIN.user.x0 + BIN.user.x1) / 2} ${BY1}C${(BIN.user.x0 + BIN.user.x1) / 2} ${QY0 - 4} 560 ${QY0 - 20} 600 ${QY0}`} fill="none" stroke={ENT.user} strokeWidth={4} opacity={0.75} />
          <path d={`M${(BIN.message.x0 + BIN.message.x1) / 2} ${BY1}C${(BIN.message.x0 + BIN.message.x1) / 2} ${QY0 - 4} 720 ${QY0 - 20} 680 ${QY0}`} fill="none" stroke={ENT.message} strokeWidth={4} opacity={0.75} />
          <rect x={QX0} y={QY0} width={QX1 - QX0} height={5 * ROWH + 52} rx={18} fill="#0c1420" fillOpacity={0.9} stroke="#e8eef8" strokeWidth={2.5} />
          <text y={QY0 + 36} fontSize={24} fontWeight={800} fontFamily={UI} fill="#e8eef8">
            <tspan x={QX0 + 20} fontSize={28}>
              a live query
            </tspan>
            <tspan x={QX1 - 20} fontFamily={MONO} fontWeight={700} textAnchor="end" fill="#c9d6ea" fillOpacity={s.get(S.joinW)}>
              messages ⋈ users
            </tspan>
          </text>
        </g>
      )}
      {qRows}
      <g opacity={qOn}>
        <g opacity={1 - s.get(S.l4Out)}>
          <Lines x={50} y={420} lines={['differential', 'dataflow']} anchor="start" opacity={s.get(S.dd)} />
          <Lines x={50} y={500} lines={['updates', 'incrementally']} size={24} anchor="start" color={RIGHT} opacity={s.get(S.incr)} />
        </g>
      </g>

      {/* line 4 words */}
      <g opacity={1 - s.get(S.l4Out)}>
        <Txt x={headX + 30} y={TCY + 10} size={26} anchor="start" color="#e8eef8" opacity={s.get(S.oneIns)}>
          one insert
        </Txt>
        <Lines x={QX1 + 20} y={ROW0 + 10} lines={['one row', 'changes']} anchor="start" color={RIGHT} opacity={s.get(S.oneRow)} />
      </g>
      {/* line 5 words */}
      <g opacity={1 - s.get(S.l5Out)}>
        <Txt x={QX1 + 20} y={QY0 + 36} size={24} anchor="start" color={BOOK} opacity={s.get(S.optW)}>
          optimistic action
        </Txt>
        <Txt x={QX1 + 20} y={ROW0 + 10} size={26} anchor="start" color={BOOK} opacity={s.get(S.ghostW)}>
          ghost row
        </Txt>
        <Lines x={QX1 + 20} y={ROW0 + 50} lines={['on screen,', 'not on the tape yet']} size={24} anchor="start" opacity={s.get(S.notYet)} />
      </g>
      {/* line 6: the write flies up to the tape */}
      {fly > 0.01 && fly < 0.999 && <rect x={F1.x - 16} y={F1.y - 12} width={32} height={24} rx={6} fill={ENT.message} stroke={BOOK} strokeWidth={3} />}
      {fly > 0.01 && (
        <g opacity={1 - s.get(S.l6Out)}>
          <path
            d={`M${QX1} ${ROW0}H1195V${TCY}H${cellX(5) + CW / 2 + 70}`}
            fill="none"
            stroke={BOOK}
            strokeWidth={3}
            strokeDasharray="4 8"
            pathLength={1}
            style={{ strokeDasharray: `${fly} 1` }}
            opacity={0.8 * (1 - s.get(S.pathOut))}
          />
          <Txt x={1180} y={312} size={24} anchor="end" color={BOOK} opacity={s.get(S.appW)}>
            append to the tape
          </Txt>
          <Lines x={1100} y={TCY - 18} lines={['txid: a unique id', 'for this write']} size={22} color="#ffd27a" opacity={s.get(S.txid)} />
        </g>
      )}
      <ExampleTag x={1100} y={TCY + 44} text="example id" opacity={vis(s.get(S.txid), s.get(S.l6Out))} />
      {/* line 7 */}
      <g opacity={1 - s.get(S.l7Out)}>
        {s.get(S.match) > 0.01 && (
          <g opacity={s.get(S.match)}>
            <path
              d={`M${binChip('message', 3).x + 84} ${binChip('message', 3).y + 18}C${binChip('message', 3).x + 84} ${ROW0 - 70} ${QX1 - 60} ${ROW0 - 70} ${QX1 - 103} ${ghostY - 16}`}
              fill="none"
              stroke={RIGHT}
              strokeWidth={3}
              strokeDasharray="5 6"
            />
            <Tick x={1060} y={ROW0 - 50} r={18} p={s.get(S.matchTick)} />
          </g>
        )}
        <Txt x={QX1 + 20} y={ROW0 + 10} size={26} anchor="start" color={RIGHT} opacity={s.get(S.matchTick) * (1 - harden)}>
          txid matches
        </Txt>
        <Txt x={QX1 + 20} y={ROW0 + 10} size={26} anchor="start" color={RIGHT} opacity={harden}>
          confirmed
        </Txt>
      </g>
      {/* line 8: the failed write */}
      {fly2 > 0.01 && (
        <g opacity={1 - s.get(S.l8Out)}>
          <path d={`M${QX1} ${ROW0}H1195V${F2.y}`} fill="none" stroke={TROUBLE} strokeWidth={3} strokeDasharray="4 8" opacity={0.8} />
          {s.get(S.fail) < 0.5 && <rect x={F2.x - 16} y={F2.y - 12} width={32} height={24} rx={6} fill={ENT.message} stroke={TROUBLE} strokeWidth={3} />}
          <Cross x={1195} y={F2.y} r={24} p={s.get(S.fail)} />
          <Txt x={1170} y={F2.y - 40} size={24} anchor="end" color={TROUBLE} opacity={s.get(S.fail)}>
            append failed
          </Txt>
          <Txt x={QX1 + 20} y={ROW0 + 10} size={26} anchor="start" color={TROUBLE} opacity={roll}>
            rolled back
          </Txt>
          <Lines x={QX1 + 20} y={ROW0 + 60} lines={['confirmed once the', 'tape carries it back']} size={22} anchor="start" opacity={s.get(S.confW)} />
        </g>
      )}

      {/* line 9 words */}
      <Txt x={200} y={310} size={26} color={TAPE_LIT} opacity={s.get(S.readsW)}>
        reads are folds
      </Txt>
      <Txt x={1100} y={310} size={26} color={TAPE_LIT} opacity={s.get(S.writesW)}>
        writes are appends
      </Txt>
      {s.get(S.files) > 0.01 && (
        <g opacity={s.get(S.files)} transform={`translate(${(1 - s.get(S.files)) * 30},0)`}>
          <path d="M1060 440h34l9 9h52v50h-95z" fill="#132033" stroke={TAPE_LIT} strokeWidth={3} strokeLinejoin="round" />
          <Txt x={1108} y={540} size={24} color={TAPE_LIT}>
            next: files
          </Txt>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
