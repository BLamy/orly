// WAL on S3, chapter 4: the manifest grows until every rewrite is expensive (the staircase), folds its frozen prefix
// into a snapshot (the sawtooth), and becomes a lopsided tree that a crashed writer cannot break.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  Badge,
  BucketBack,
  BucketFront,
  Card,
  CastDefs,
  CHECKSUM,
  DIM,
  Example,
  Eye,
  GOOD,
  INK,
  NAVY,
  READER,
  SOFT,
  TILE,
  Ticket,
  Tick,
  Tile,
  Txt,
  WRITER,
  Writer,
  blip,
  cardRowY,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  ui,
  win,
} from './cast';
import type { BucketGeo, CardRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'wal-on-s3-4';
const D = voice.duration;
const FROST = '#cfe3ff';
const FROST_BG = '#1a2a40';

// ── the words ──────────────────────────────────────────────────────────────
const tRewrites = voice.on(0, 'every append');
const tHundred = voice.on(0, 'a hundred');
const tFive = voice.on(0, 'five thousand');
const tKB = voice.on(0, 'three hundred');
const tL1 = voice.at(1);
const tChart = voice.on(1, 'chart');
const tSquare = voice.on(1, 'grow with the square');
const tL2 = voice.at(2);
const tOld = voice.on(2, 'Old entries');
const tLifted = voice.on(2, 'lifted out');
const tPublish = voice.on(3, 'publishes');
const tNext = voice.on(3, 'the very next manifest');
const tL4 = voice.at(4);
const tFirst = voice.on(4, 'written first');
const tAdopted = voice.on(4, 'adopted later');
const tNoExtra = voice.on(4, 'no extra round trip');
const tL5 = voice.at(5);
const tStops = voice.on(5, 'stops climbing');
const tSaw = voice.on(5, 'sawtooths');
const tFloor = voice.on(5, 'floor');
const tThreshold = voice.on(5, 'threshold');
const tL6 = voice.at(6);
const tRoot = voice.on(6, 'A root');
const tTwo = voice.on(6, 'two levels');
const tLeaves = voice.on(6, 'the fragments themselves');
const tTail = voice.on(7, 'chasing the tail');
const tScan = voice.on(7, 'full scan');
const tL8 = voice.at(8);
const tSetsum = voice.on(8, 'the checksum');
const tDepth = voice.on(8, 'its depth');
const tRange = voice.on(8, 'the range');
const tCheck = voice.on(8, 'an accounting move');
const tL9 = voice.at(9);
const tKill = voice.on(9, 'kill the writer');
const tLands = voice.on(9, 'a fragment lands');
const tBefore = voice.on(9, 'before the manifest');
const tNotYet = voice.on(9, 'not yet durable');
const tNothing = voice.on(9, 'nothing points');
const tL10 = voice.at(10);
const tFinds = voice.on(10, 'finds the orphan');
const tLinks = voice.on(10, 'links it');
const tAgain = voice.on(10, 'asks to be opened again');
const tConsistent = voice.on(10, 'valid at every step');
const tL11 = voice.at(11);
const tNever = voice.on(11, 'never overwriting');
const tSkip = voice.on(11, 'recovery becomes');

// ── geometry ───────────────────────────────────────────────────────────────
const G: BucketGeo = { cx: 640, rimY: 470, rx: 590, ry: 20, depth: 110, rb: 560 };
const LIST_A = { x: 70, y: 60, w: 270 };
const LIST_B = { x: 110, y: 60, w: 330 };
const ROWH = 28;

// the chart
const CH = { x0: 560, x1: 1200, base: 440, per: 3.0 };
const N = 96;
const STEP = (CH.x1 - CH.x0) / N;
const barX = (n: number) => CH.x0 + (n - 1) * STEP;

// the bucket's snapshot, lines 3–5
const SNAP_IN = { x: 200, y: 492, w: 150, h: 60 };

// the tree
const ROOT = { x: 975, y: 60, w: 255 };
const RH = 24;
const rootRowY = (i: number) => cardRowY(ROOT.y, i, RH);
const L1 = [
  { x: 280, y: 290, w: 130, h: 50 },
  { x: 430, y: 290, w: 130, h: 50 },
];
const L2 = [
  { x: 275, y: 370, w: 60, h: 46 },
  { x: 345, y: 370, w: 60, h: 46 },
  { x: 425, y: 370, w: 60, h: 46 },
  { x: 495, y: 370, w: 60, h: 46 },
];
const LEAF_Y = 486;
const LEAF_H = 76;
const leafX = (g: number, k: number) => L2[g].x + k * 16;
const NEW_X = [600, 640, 680, 720];
const NEW_W = 28;
const ORPHAN_X = 760;
const OC = ORPHAN_X + NEW_W / 2;
const L1_TARGET = [L1[0].x + L1[0].w / 2, L1[1].x + L1[1].w / 2];
const NEW_C = NEW_X.map((x) => x + NEW_W / 2);

// the appends in line 4: dot k lands at DOT_T(k); dot 3 is the one that adopts the snapshot
const DOT_GAP = (tAdopted - tL4 - 0.8) / 3;
const DOT_T = (k: number) => tL4 + 0.8 + k * DOT_GAP;
const DOT_X = (k: number) => 580 + k * 110;

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
/** a snapshot: an immutable file of pointers, frosted blue */
function Snap({ x, y, w, h, op = 1, glow = 0, lines = 3 }: { x: number; y: number; w: number; h: number; op?: number; glow?: number; lines?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      {glow > 0.01 && <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={12} fill={rgba(FROST, 0.25 * glow)} />}
      <rect x={x} y={y + 4} width={w} height={h} rx={8} fill="#0c1422" />
      <rect x={x} y={y} width={w} height={h} rx={8} fill={FROST_BG} stroke={FROST} strokeWidth={2.5} />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={x + 10} y={y + 10 + (i * (h - 16)) / lines} width={Math.max(4, w - 20 - (i % 2) * 14)} height={5} rx={2.5} fill={rgba(FROST, 0.5)} />
      ))}
    </g>
  );
}

// ── the picture ────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const sheen = (((T / 8) % 1.4) / 1.4) * 1.2 - 0.1;
  const open = win(T, 0, 0.45);

  // line 0: two appends, each a full rewrite; then 100 and 5,000 pointers
  const app = [win(T, tRewrites + 0.2, 0.5, ease.move), win(T, tRewrites + 1.3, 0.5, ease.move)];
  const fly = [clamp01((T - tRewrites - 0.5) / 1.1), clamp01((T - tRewrites - 1.6) / 1.1)];
  const copiesOn = 1 - win(T, tL1 + 0.3, 0.6);
  const fullLabel = span(T, tRewrites + 0.3, tHundred - 0.2, 0.5, 0.4);
  const strip = Math.min(win(T, tHundred, 0.8, ease.move), 1 - win(T, tL1, 1.0, ease.move));
  const column = Math.min(win(T, tFive, 1.4, ease.move), 1 - win(T, tL1, 1.0, ease.move));
  const label100 = span(T, tHundred + 0.3, tFive, 0.4, 0.3);
  const label5000 = span(T, tFive + 0.3, tL2, 0.4, 0.5);
  const kb = span(T, tKB, tL2, 0.5, 0.5);
  const kbMove = win(T, tL1, 1.0, ease.move);

  // line 1 and line 5: the chart
  const chartOn = Math.max(span(T, tChart - 0.4, tL2 + 0.2, 0.5, 0.6), span(T, tL5 + 0.2, tL6 + 0.4, 0.6, 0.6));
  const bars = clamp01((T - tChart) / (tSquare - 0.3 - tChart));
  const tri = span(T, tSquare, tL2 + 0.2, 0.6, 0.6);
  const narrow = win(T, tL1, 1.0, ease.move);
  const redStairs = win(T, tStops, 0.6);
  const saw = clamp01((T - tStops - 0.3) / (tSaw - tStops + 0.6));
  const floorOn = win(T, tFloor, 0.4);
  const threshOn = win(T, tThreshold, 0.4);
  const sumSaw = win(T, tThreshold + 0.6, 0.5);
  const realRoot = win(T, tThreshold + 1.4, 0.5);

  // lines 2–3: freeze, lift, publish, replace
  const wide = Math.min(win(T, tL2, 1.0, ease.move), 1 - win(T, tL6, 1.2, ease.move));
  const freeze = win(T, tOld, 0.8);
  const frozenLabel = span(T, tOld + 0.4, tLifted + 0.4, 0.5, 0.5);
  const lift = win(T, tLifted, 1.0, ease.move);
  const dropSnap = win(T, tPublish, 0.9, ease.move);
  const replace = win(T, tNext + 0.4, 1.0, ease.move);
  const replaced = T >= tNext + 0.4;
  const countOn = span(T, tNext + 1.2, tL4 + 0.2, 0.5, 0.5);
  const snapWire = Math.min(win(T, tNext + 1.0, 0.8, ease.draw), 1 - win(T, tL6, 0.6));

  // line 4: two lanes
  const lanes = span(T, tL4 + 0.2, tL5 + 0.1, 0.6, 0.6);
  const sideBar = clamp01((T - tFirst) / (tAdopted - 0.4 - tFirst));
  const adopt = win(T, tAdopted, 0.5, ease.pop);
  const oneWrite = win(T, tNoExtra, 0.5);
  const nowX = clamp01((T - tL4 - 0.4) / (tL5 - tL4 - 0.4)) * 680 + 520;

  // line 6: the tree
  const toRoot = win(T, tL6, 1.4, ease.move);
  const rootPulse = blip(T, tRoot + 0.1, 1.4);
  const newTiles = win(T, tRoot + 0.5, 0.6);
  const lvl1 = win(T, tTwo, 0.6, ease.pop);
  const lvl2 = win(T, tTwo + 0.7, 0.6, ease.pop);
  const leaves = win(T, tLeaves, 0.8);
  const levelNames = 1 - win(T, tL8, 0.6);

  // line 7: two readers
  const tailP = clamp01((T - tTail) / 1.8);
  const tailOn = span(T, tTail - 0.3, tL8 + 0.2, 0.5, 0.6);
  const scanP = clamp01((T - tScan) / 2.4);
  const scanOn = span(T, tScan - 0.3, tL8 + 0.2, 0.5, 0.6);
  const scanning = scanP > 0 && scanP < 1;

  // line 8: one pointer, opened
  const zoom = Math.min(win(T, tL8, 0.9, ease.move), 1 - win(T, tL9 - 0.2, 0.7, ease.move));
  const fSet = win(T, tSetsum, 0.4);
  const fDepth = win(T, tDepth, 0.4);
  const fRange = win(T, tRange, 0.5);
  const eq = win(T, tCheck, 0.6);

  // lines 9–11: a crash and the next writer
  const wIn = span(T, tKill - 0.2, tBefore + 0.9, 0.8, 0.6);
  const tileDrop = win(T, tLands, 0.7, ease.move);
  const killed = win(T, tBefore - 0.2, 0.3);
  const fall = win(T, tBefore + 0.1, 0.9, ease.move);
  const dashed = win(T, tNotYet, 0.4);
  const notDurable = span(T, tNotYet, tLinks + 0.3, 0.4, 0.4);
  const qMark = span(T, tNothing, tLinks, 0.4, 0.4);
  const nothingLabel = span(T, tNothing, tFinds, 0.4, 0.4);
  const w2 = span(T, tL10 - 0.2, tL11 + 0.3, 0.8, 0.6);
  const w2Down = win(T, tL10 - 0.2, 1.0, ease.move);
  const already = span(T, tFinds + 0.3, tL11 + 0.4, 0.4, 0.5);
  const link = win(T, tLinks, 0.8, ease.draw);
  const solid = win(T, tLinks + 0.5, 0.5);
  const usual = span(T, tLinks + 0.3, tL11 + 0.4, 0.4, 0.5);
  const again = span(T, tAgain, tL11 + 0.4, 0.4, 0.5);
  const valid = span(T, tConsistent, tL11 + 0.4, 0.5, 0.5);
  const allGlow = span(T, tNever, tNever + 2.4, 0.5, 0.9);
  const noRepair = win(T, tSkip, 0.5);
  const strike = win(T, tSkip + 0.4, 0.5, ease.draw);
  const tagBack = win(T, tL10, 0.5);

  // ── the manifest card, in all its shapes ──
  const rowNames = Array.from({ length: 12 }, (_, i) => `#${i + 2}`);
  const listX = lerp(lerp(LIST_A.x, LIST_B.x, wide), ROOT.x, toRoot);
  const listW = lerp(lerp(lerp(270, 120, strip), LIST_A.w, narrow * (1 - strip)) * (1 - wide) + LIST_B.w * wide, ROOT.w, toRoot);
  const stripMode = strip > 0.02;
  const inTree = toRoot >= 0.5;

  const rows: CardRow[] = [];
  if (!replaced) {
    for (let i = 0; i < 12; i++) {
      const op = i < 10 ? 1 : app[i - 10];
      const fz = i < 8 ? freeze * (1 - lift) : 0;
      // after line 0 the middle rows are drawn as bars: the count matters, not the names
      const bar = T >= tL1 && i >= 1 && i <= 7;
      rows.push({ a: bar ? '' : rowNames[i], bar, op, color: mix('#f6dc94', FROST, fz), hi: fz * 0.8, hiColor: FROST });
    }
  } else {
    rows.push({ a: 'snapshot #2–#9', op: replace, color: FROST, hi: 0.7, hiColor: FROST });
    for (let i = 0; i < 8; i++) rows.push({ bar: true, a: '', op: 1 - replace, color: FROST });
    for (let i = 8; i < 12; i++) rows.push({ a: rowNames[i] });
  }
  const treeRows: CardRow[] = [
    { a: '', bar: true, color: FROST, hi: 0.5 + 0.5 * blip(T, tTwo, 1.0), hiColor: FROST },
    { a: '', bar: true, color: FROST, hi: 0.5 + 0.5 * blip(T, tTwo + 0.3, 1.0), hiColor: FROST },
    { a: '#16' },
    { a: '#17' },
    { a: '#18' },
    { a: '#19', hi: tailOn * clamp01(tailP * 3), hiColor: READER },
    { a: '#20', op: link },
  ];
  const tag = (() => {
    if (T < tRewrites + 1.3) return { from: 'v13', to: 'v14', flip: app[0] };
    if (T < tNext + 0.4) return { from: 'v14', to: 'v15', flip: app[1] };
    if (T < tL10) return { from: 'v15', to: 'v16', flip: win(T, tNext + 0.4, 0.5) };
    return { from: 'v41', to: 'v42', flip: win(T, tLinks + 0.2, 0.5) };
  })();
  const tagOp = open * (1 - column) * (T < tL10 ? 1 - toRoot : tagBack);

  const cardGlow = Math.max(
    rootPulse,
    blip(T, tRewrites + 0.3, 0.8),
    blip(T, tRewrites + 1.4, 0.8),
    blip(T, tNext + 0.6, 1.2),
    blip(T, tLinks + 0.4, 1.2),
    adopt * blip(T, tAdopted, 1.0),
    allGlow,
  );

  const leafGlow = (g: number, k: number) => {
    if (!scanning) return allGlow;
    const idx = g * 4 + k;
    return Math.max(allGlow, clamp01(1 - Math.abs(scanP * 17 - idx) / 1.5));
  };
  const scanX = lerp(L2[0].x, L2[3].x + L2[3].w, scanP);

  return (
    <g>
      <CastDefs uid={UID} />
      <BucketBack g={G} uid={UID} opacity={open} />

      {/* each append: a whole new copy of the manifest drops into the bucket */}
      {[0, 1].map((k) => {
        const u = ease.move(fly[k]);
        if (fly[k] <= 0 || copiesOn <= 0.01) return null;
        const x = lerp(LIST_A.x, 150 + k * 70, u);
        const y = lerp(LIST_A.y, 494, u);
        const sc = lerp(1, 0.17, u);
        return (
          <g key={k} opacity={copiesOn} transform={`translate(${x} ${y}) scale(${sc})`}>
            <rect x={0} y={0} width={270} height={44 + (11 + k) * ROWH + 14} rx={14} fill={rgba(AMBER, 0.18)} stroke={AMBER_LIT} strokeWidth={6} strokeDasharray="16 12" />
          </g>
        );
      })}

      {/* the snapshot inside the bucket */}
      {dropSnap > 0.01 && (
        <Snap
          x={lerp(640, SNAP_IN.x, dropSnap)}
          y={lerp(140, SNAP_IN.y, dropSnap)}
          w={lerp(240, SNAP_IN.w, dropSnap)}
          h={lerp(230, SNAP_IN.h, dropSnap)}
          lines={dropSnap < 0.5 ? 8 : 3}
          glow={Math.max(blip(T, tNext + 1.4, 1.0), lanes * span(T, tFirst, tAdopted + 0.6, 0.4, 0.5))}
          op={wide}
        />
      )}

      {/* the tree's leaves */}
      {L2.map((_, g) =>
        [0, 1, 2, 3].map((k) => <Tile key={`${g}-${k}`} x={leafX(g, k)} y={LEAF_Y} w={13} h={LEAF_H} uid={UID} marks={0} opacity={leaves} glow={leafGlow(g, k)} />),
      )}
      {NEW_X.map((x, k) => (
        <Tile key={k} x={x} y={LEAF_Y} w={NEW_W} h={LEAF_H} uid={UID} marks={4} seed={k} opacity={newTiles} glow={Math.max(allGlow, k === 3 ? tailOn * clamp01(tailP * 2 - 1) : 0)} />
      ))}
      {tileDrop > 0.01 && (
        <Tile x={ORPHAN_X} y={lerp(330, LEAF_Y, tileDrop)} w={NEW_W} h={LEAF_H} uid={UID} marks={4} seed={9} dashed={dashed * (1 - solid)} glow={Math.max(allGlow, blip(T, tLinks + 0.5, 1.0))} />
      )}
      <BucketFront g={G} uid={UID} opacity={open} sheen={sheen} />

      {/* the tree's wires: root → level 1 → level 2 → fragments, and root → recent fragments */}
      {toRoot > 0.01 && (
        <g opacity={toRoot}>
          {L1_TARGET.map((tx, i) => (
            <path key={i} d={`M ${ROOT.x} ${rootRowY(i)} H ${tx} V ${L1[i].y}`} fill="none" stroke={FROST} strokeWidth={2.5} opacity={lvl1} />
          ))}
          {L2.map((c, i) => {
            const p = L1[Math.floor(i / 2)];
            return <path key={i} d={`M ${p.x + p.w / 2} ${p.y + p.h} V 356 H ${c.x + c.w / 2} V ${c.y}`} fill="none" stroke={FROST} strokeWidth={2} opacity={lvl2} />;
          })}
          {L2.map((c, g) =>
            [0, 1, 2, 3].map((k) => <line key={`${g}${k}`} x1={c.x + c.w / 2} y1={c.y + c.h} x2={leafX(g, k) + 6.5} y2={LEAF_Y} stroke={rgba(FROST, 0.6)} strokeWidth={1.5} opacity={leaves} />),
          )}
          {NEW_C.map((cx, k) => (
            <path key={k} d={`M ${ROOT.x} ${rootRowY(2 + k)} H ${cx} V ${LEAF_Y}`} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={newTiles} />
          ))}
          {link > 0.01 && <path d={`M ${ROOT.x} ${rootRowY(6)} H ${OC} V ${LEAF_Y}`} fill="none" stroke={AMBER_LIT} strokeWidth={3} strokeDasharray={`${560 * link} 600`} />}
          {tailOn > 0.01 && (
            <path d={`M ${ROOT.x} ${rootRowY(5)} H ${NEW_C[3]} V ${LEAF_Y}`} fill="none" stroke={READER} strokeWidth={5} strokeDasharray={`${560 * clamp01(tailP * 2 - 0.6)} 600`} opacity={tailOn} />
          )}
        </g>
      )}
      {L1.map((c, i) => (
        <Snap key={i} {...c} op={lvl1 * toRoot} glow={Math.max(allGlow, scanning && i === (scanP < 0.5 ? 0 : 1) ? 0.9 : 0)} lines={4} />
      ))}
      {L2.map((c, i) => (
        <Snap key={i} {...c} op={lvl2 * toRoot} glow={Math.max(allGlow, scanning ? clamp01(1 - Math.abs(scanP * 4 - 0.5 - i)) : 0)} />
      ))}

      {/* the manifest card */}
      {stripMode && !replaced ? (
        (() => {
          const top = lerp(LIST_A.y, -460, column);
          const h = 456 - top;
          const n = 100;
          return (
            <g>
              <rect x={listX} y={top + 6} width={listW} height={h} rx={12} fill="#120d02" opacity={0.7} />
              <rect x={listX} y={top} width={listW} height={h} rx={12} fill={`url(#${UID}-card)`} stroke={AMBER} strokeWidth={3} />
              {Array.from({ length: n }, (_, i) => {
                const y = top + 10 + (i * (h - 20)) / n;
                return <line key={i} x1={listX + 14} x2={listX + listW - 14 - (i % 3) * 10} y1={y} y2={y} stroke={rgba('#f6dc94', 0.55)} strokeWidth={1.4} />;
              })}
            </g>
          );
        })()
      ) : (
        <Card
          x={listX}
          y={LIST_A.y}
          w={listW}
          rows={inTree ? treeRows : rows}
          uid={UID}
          rowH={inTree ? RH : ROWH}
          size={inTree ? 20 : 22}
          glow={cardGlow}
          opacity={open}
          note="an example"
        />
      )}
      <Ticket x={listX + listW - 40} y={LIST_A.y - 24} from={tag.from} to={tag.to} flip={tag.flip} uid={UID} opacity={tagOp} />

      {/* the replaced row points at the snapshot in the bucket */}
      {snapWire > 0.01 && (
        <path
          d={`M ${LIST_B.x} ${cardRowY(LIST_A.y, 0, ROWH)} H 86 V ${SNAP_IN.y + SNAP_IN.h / 2} H ${SNAP_IN.x}`}
          fill="none"
          stroke={FROST}
          strokeWidth={3}
          strokeDasharray={`${700 * snapWire} 800`}
          opacity={wide}
        />
      )}
      {dropSnap > 0.6 && (
        <Txt x={SNAP_IN.x + SNAP_IN.w + 18} y={SNAP_IN.y + SNAP_IN.h / 2} size={24} anchor="start" color={FROST} opacity={wide * clamp01((dropSnap - 0.6) / 0.4)}>
          snapshot file
        </Txt>
      )}

      {/* line 2: the frozen prefix, lifted out */}
      {freeze > 0.01 && lift < 0.99 && !replaced && (
        <path
          d={`M ${LIST_B.x + LIST_B.w + 12} ${LIST_A.y + 46} h 12 V ${LIST_A.y + 42 + 8 * ROWH} h -12`}
          fill="none"
          stroke={FROST}
          strokeWidth={4}
          opacity={freeze * (1 - lift) * wide}
        />
      )}
      <Txt x={LIST_B.x + LIST_B.w + 40} y={LIST_A.y + 44 + 4 * ROWH - 18} size={28} anchor="start" color={FROST} opacity={frozenLabel}>
        old rows: never change again
      </Txt>
      <Example x={LIST_B.x + LIST_B.w + 40} y={LIST_A.y + 44 + 4 * ROWH + 22} anchor="start" opacity={frozenLabel}>
        an example: 12 pointers
      </Example>
      {lift > 0.01 && dropSnap < 0.01 && (
        <g>
          <Snap
            x={lerp(LIST_B.x, 640, lift)}
            y={lerp(LIST_A.y + 44, 140, lift)}
            w={lerp(LIST_B.w, 240, lift)}
            h={lerp(8 * ROWH, 230, lift)}
            lines={8}
            glow={blip(T, tLifted + 0.9, 0.9)}
          />
          <Txt x={760} y={110} size={30} color={FROST} opacity={win(T, tLifted + 0.5, 0.5)}>
            snapshot
          </Txt>
        </g>
      )}

      {/* line 3: the count */}
      <Txt x={860} y={200} size={84} weight={800} color={INK} opacity={countOn}>
        12 → 5
      </Txt>
      <Txt x={860} y={262} size={28} opacity={countOn}>
        pointers (an example)
      </Txt>
      <Txt x={860} y={330} size={30} color={FROST} opacity={countOn}>
        8 pointers become 1
      </Txt>

      {/* line 0 words */}
      <Txt x={360} y={170} size={30} anchor="start" opacity={fullLabel}>
        every append rewrites all of it
      </Txt>
      <Txt x={260} y={250} size={30} anchor="start" opacity={label100}>
        100 pointers: fine
      </Txt>
      {Math.max(label5000, kb) > 0.01 && (
        <g transform={`translate(${lerp(260, 366, kbMove)} ${lerp(326, 230, kbMove)}) scale(${lerp(1, 0.7, kbMove)})`}>
          <Txt x={0} y={-78} size={30} anchor="start" opacity={label5000}>
            5,000 pointers =
          </Txt>
          <Txt x={0} y={0} size={96} weight={800} anchor="start" color={AMBER_LIT} opacity={kb}>
            329 kB
          </Txt>
          <Txt x={0} y={68} size={30} anchor="start" opacity={kb}>
            per rewrite
          </Txt>
        </g>
      )}

      {/* the chart: the staircase, then the sawtooth */}
      {chartOn > 0.01 && (
        <g opacity={chartOn}>
          <line x1={CH.x0 - 6} x2={CH.x1 + 6} y1={CH.base} y2={CH.base} stroke={SOFT} strokeWidth={2} />
          {tri > 0.01 && <path d={`M ${CH.x0} ${CH.base} L ${CH.x1} ${CH.base} L ${CH.x1} ${CH.base - N * CH.per} Z`} fill={rgba(BAD, 0.16 * tri)} />}
          {Array.from({ length: N }, (_, i) => {
            const n = i + 1;
            const show = T >= tL5 ? 1 : clamp01(bars * N - i);
            if (show <= 0) return null;
            const h = n * CH.per * show;
            return (
              <rect
                key={i}
                x={barX(n) + 0.8}
                y={CH.base - h}
                width={STEP - 1.6}
                height={h}
                fill={redStairs > 0.01 ? rgba(BAD, 0.85 - 0.7 * redStairs) : rgba(AMBER, 0.85)}
              />
            );
          })}
          <Txt x={CH.x0} y={70} size={26} anchor="start">
            pointers rewritten, write by write
          </Txt>
          <Example x={CH.x1} y={70} anchor="end" />
          <Txt x={CH.x0 + 20} y={150} size={28} weight={700} anchor="start" color={INK} opacity={tri}>
            96 writes: 1 + 2 + ... + 96 = 4,656
          </Txt>
          {saw > 0 && (
            <path
              d={(() => {
                const m = Math.max(1, Math.floor(saw * N));
                let d = `M ${CH.x0} ${CH.base}`;
                for (let n = 1; n <= m; n++) {
                  const y = CH.base - (((n - 1) % 16) + 1) * CH.per;
                  d += ` L ${barX(n)} ${y} L ${barX(n) + STEP} ${y}`;
                }
                return d;
              })()}
              fill="none"
              stroke={GOOD}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          )}
          {floorOn > 0.01 && (
            <g opacity={floorOn}>
              <line x1={CH.x0} x2={CH.x1} y1={CH.base - CH.per} y2={CH.base - CH.per} stroke={SOFT} strokeWidth={2} strokeDasharray="4 6" />
              <Txt x={CH.x0 + 4} y={CH.base - 26} size={24} anchor="start" color={SOFT}>
                floor
              </Txt>
            </g>
          )}
          {threshOn > 0.01 && (
            <g opacity={threshOn}>
              <line x1={CH.x0} x2={CH.x1} y1={CH.base - 16 * CH.per} y2={CH.base - 16 * CH.per} stroke={GOOD} strokeWidth={2} strokeDasharray="4 6" />
              <Txt x={CH.x1} y={CH.base - 16 * CH.per - 22} size={24} anchor="end" color={GOOD}>
                threshold: 16
              </Txt>
            </g>
          )}
          <Txt x={CH.x0 + 20} y={150} size={28} weight={700} anchor="start" color={GOOD} opacity={sumSaw}>
            6 × (1 + ... + 16) = 816, not 4,656
          </Txt>
          <Txt x={CH.x0 + 20} y={198} size={26} anchor="start" color={INK} opacity={realRoot}>
            real root: 20-25 pointers = 2 kB
          </Txt>
        </g>
      )}

      {/* line 4: the snapshot is written on the side, then adopted by a normal append */}
      {lanes > 0.01 && (
        <g opacity={lanes}>
          <line x1={520} x2={1200} y1={220} y2={220} stroke={rgba(WRITER, 0.5)} strokeWidth={3} />
          <line x1={520} x2={1200} y1={370} y2={370} stroke={rgba(FROST, 0.4)} strokeWidth={3} />
          <Txt x={520} y={184} size={26} anchor="start" color={WRITER}>
            appends: one write each
          </Txt>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const p = win(T, DOT_T(k), 0.4, ease.pop);
            if (p <= 0.01) return null;
            return (
              <g key={k}>
                <circle cx={DOT_X(k)} cy={220} r={15 * p + 6 * blip(T, DOT_T(k), 0.6)} fill={WRITER} />
                {k === 3 && adopt > 0.01 && <circle cx={DOT_X(k)} cy={220} r={26} fill="none" stroke={FROST} strokeWidth={4} opacity={adopt} />}
              </g>
            );
          })}
          <rect x={560} y={356} width={Math.max(1, 260 * sideBar)} height={28} rx={8} fill={rgba(FROST, 0.35)} stroke={FROST} strokeWidth={2} />
          <Txt x={560} y={414} size={26} anchor="start" color={FROST} opacity={win(T, tFirst, 0.4)}>
            snapshot written on the side
          </Txt>
          {adopt > 0.01 && (
            <path d={`M 820 356 Q 880 300 ${DOT_X(3)} 248`} fill="none" stroke={FROST} strokeWidth={3} strokeDasharray={`${200 * adopt} 300`} />
          )}
          <Txt x={DOT_X(3)} y={128} size={28} color={INK} opacity={oneWrite}>
            this append: still one write
          </Txt>
          <line x1={nowX} x2={nowX} y1={200} y2={392} stroke={rgba(SOFT, 0.45)} strokeWidth={2} />
        </g>
      )}

      {/* line 6: the level names */}
      <Txt x={ROOT.x - 16} y={82} size={28} anchor="end" color={AMBER_LIT} opacity={win(T, tRoot, 0.5) * levelNames}>
        root
      </Txt>
      <Txt x={60} y={315} size={26} anchor="start" color={FROST} opacity={lvl1 * levelNames}>
        interior level 1
      </Txt>
      <Txt x={60} y={393} size={26} anchor="start" color={FROST} opacity={lvl2 * levelNames}>
        interior level 2
      </Txt>
      <Txt x={60} y={446} size={26} anchor="start" color={TILE} opacity={leaves * levelNames}>
        fragments
      </Txt>

      {/* line 7: a tail reader and a full scan */}
      {tailOn > 0.01 && (
        <g opacity={tailOn}>
          <Eye id={`${UID}-tail`} x={1130} y={360} look={-0.2} lookY={-0.8} />
          <path d={`M 1130 322 V ${lerp(322, 296, clamp01(tailP * 3))}`} stroke={READER} strokeWidth={5} strokeLinecap="round" />
          <Txt x={1230} y={420} size={24} anchor="end" color={READER}>
            tail: found in the root
          </Txt>
        </g>
      )}
      {scanOn > 0.01 && (
        <g opacity={scanOn}>
          <Eye id={`${UID}-scan`} x={150} y={180} look={0.6} lookY={0.6} />
          <text x={60} y={238} fontSize={24} fontWeight={600} fontFamily={ui} fill={READER} dominantBaseline="middle">
            <tspan x={60}>full scan:</tspan>
            <tspan x={60} dy={30}>
              walks the old branches
            </tspan>
          </text>
          {scanning && <circle cx={scanX} cy={LEAF_Y - 12} r={9} fill={READER} />}
        </g>
      )}

      {/* line 8: one pointer, opened */}
      {zoom > 0.01 && (
        <g opacity={clamp01(zoom * 1.5)} transform={`translate(${lerp(ROOT.x + 20, 300, zoom)} ${lerp(rootRowY(0), 110, zoom)}) scale(${lerp(0.15, 1, zoom)})`}>
          <rect x={0} y={6} width={680} height={330} rx={18} fill="#060a12" />
          <rect x={0} y={0} width={680} height={330} rx={18} fill={FROST_BG} stroke={FROST} strokeWidth={3} />
          <text x={24} y={36} fontSize={24} fontWeight={700} fontFamily={ui} fill={FROST} dominantBaseline="middle">
            one snapshot pointer
          </text>
          {[
            { k: 'setsum', v: '22', on: fSet, x: 24 },
            { k: 'depth', v: '1', on: fDepth, x: 188 },
            { k: 'start', v: '0', on: fRange, x: 352 },
            { k: 'limit', v: '40', on: fRange, x: 516 },
          ].map((f) => (
            <g key={f.k}>
              <rect x={f.x} y={64} width={140} height={96} rx={12} fill={rgba(FROST, 0.06 + 0.16 * f.on)} stroke={mix('#5f7390', FROST, f.on)} strokeWidth={2.5} />
              <text x={f.x + 70} y={92} fontSize={22} fontFamily={ui} fontWeight={600} fill={FROST} textAnchor="middle" dominantBaseline="middle" opacity={0.4 + 0.6 * f.on}>
                <tspan x={f.x + 70}>{f.k}</tspan>
                <tspan x={f.x + 70} dy={42} fontSize={36} fontWeight={800} fill={f.k === 'setsum' ? CHECKSUM : INK}>
                  {f.v}
                </tspan>
              </text>
            </g>
          ))}
          {fRange > 0.01 && <path d="M 422 176 V 188 H 586 V 176" fill="none" stroke={FROST} strokeWidth={3} opacity={fRange} />}
          <text x={340} y={240} fontSize={26} fontFamily={mono} fontWeight={700} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={eq}>
            setsum(A-J) = setsum(A-D) + setsum(E-J)
          </text>
          <text x={340} y={290} fontSize={30} fontFamily={ui} fontWeight={800} fill={CHECKSUM} textAnchor="middle" dominantBaseline="middle" opacity={eq}>
            55 = 22 + 33{' '}
            <tspan fontSize={22} fontWeight={500} fill={DIM} fontStyle="italic">
              (made-up numbers)
            </tspan>
          </text>
        </g>
      )}

      {/* line 9: the writer dies between the fragment and the manifest */}
      {wIn > 0.01 && (
        <g opacity={wIn * (1 - fall)} transform={`translate(${30 * fall} ${120 * fall}) rotate(${50 * fall} ${OC} 300)`}>
          <Writer x={OC} y={lerp(120, 318, win(T, tKill - 0.2, 0.8, ease.move))} angle={90} scale={0.75} color={mix(WRITER, BAD, killed)} />
          {killed > 0.01 && (
            <path
              transform={`translate(${OC} 214) scale(${0.5 + 0.6 * killed})`}
              d="M 0 -40 L 10 -12 L 38 -18 L 18 4 L 34 30 L 6 16 L -4 42 L -12 14 L -40 22 L -18 0 L -36 -24 L -8 -12 Z"
              fill={rgba(BAD, 0.85)}
            />
          )}
        </g>
      )}
      {notDurable > 0.01 && <Badge x={OC} y={426} text="not durable" size={22} color={BAD} opacity={notDurable} />}
      {qMark > 0.01 && (
        <g opacity={qMark}>
          <path d={`M ${ROOT.x} ${rootRowY(6)} H ${OC} V 400`} fill="none" stroke={BAD} strokeWidth={2.5} strokeDasharray="6 6" />
          <circle cx={(ROOT.x + OC) / 2} cy={rootRowY(6)} r={18} fill={NAVY} stroke={BAD} strokeWidth={2.5} />
          <Txt x={(ROOT.x + OC) / 2} y={rootRowY(6) + 1} size={24} weight={800} color={BAD}>
            ?
          </Txt>
        </g>
      )}
      <Txt x={1030} y={330} size={26} color={BAD} opacity={nothingLabel}>
        nothing points at it
      </Txt>

      {/* line 10: the next writer opens the log and links the orphan */}
      {w2 > 0.01 && <Writer x={OC + 10} y={lerp(60, 330, w2Down)} angle={90} scale={0.7} opacity={w2} />}
      <Txt x={1030} y={318} size={26} color={INK} opacity={already}>
        next number: already there
      </Txt>
      <Txt x={1030} y={355} size={26} color={AMBER_LIT} opacity={usual}>
        linked in the usual way
      </Txt>
      <Txt x={1030} y={392} size={26} color={INK} opacity={again}>
        then: open again
      </Txt>
      {valid > 0.01 && (
        <g opacity={valid}>
          <Tick x={920} y={431} r={18} p={valid} />
          <Txt x={948} y={431} size={26} anchor="start" color={GOOD}>
            valid at every step
          </Txt>
        </g>
      )}

      {/* line 11: no repair mode */}
      {noRepair > 0.01 && (
        <g opacity={noRepair}>
          <Txt x={1030} y={330} size={34} weight={800} color={SOFT}>
            repair mode
          </Txt>
          <line x1={926} x2={926 + 208 * strike} y1={331} y2={331} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
          <Txt x={1030} y={384} size={28} color={GOOD}>
            the normal open did it
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
