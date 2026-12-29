// WAL on S3, chapter 5: a balance scale weighs what the files add up to against the total the manifest declares.
// It stays level through folding and deleting, tips when a fragment goes missing, and ends level above the bucket.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  BucketBack,
  BucketFront,
  CastDefs,
  CHECKSUM,
  Cross,
  DIM,
  Example,
  Eye,
  GOOD,
  INK,
  NAVY,
  Padlock,
  Pin,
  SOFT,
  TILE,
  Ticket,
  Tick,
  Tile,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  ui,
  win,
  wirePath,
} from './cast';
import type { BucketGeo } from './cast';

const voice = voiceTrack(recording);
const UID = 'wal-on-s3-5';
const D = voice.duration;
const FROST = '#cfe3ff';
const FROST_BG = '#1a2a40';
const STONE = '#8d96a6';

// ── the words ──────────────────────────────────────────────────────────────
const tBroken = voice.on(0, 'broken');
const tIntact = voice.on(0, 'intact');
const tEvidence = voice.on(0, 'needs evidence');
const tL1 = voice.at(1);
const tOwn = voice.on(1, 'a checksum of its own');
const tManifest1 = voice.on(1, 'the manifest carries');
const tSingle = voice.on(1, 'a single checksum');
const tRunning = voice.on(2, 'running total');
const tAdd = voice.on(2, 'Add up');
const tExactly = voice.on(2, 'exactly');
const tNumber = voice.on(2, 'the number the manifest declares');
const tAdded = voice.on(3, 'added');
const tSub = voice.on(3, 'subtracted');
const tOrder = voice.on(3, 'Order');
const tTen = voice.on(3, 'ten files');
const tMillion = voice.on(3, 'ten million');
const tL4 = voice.at(4);
const tSnapshot = voice.on(4, 'The snapshot covering');
const tCombined = voice.on(4, 'combined sum');
const tConserved = voice.on(4, 'conserved');
const tL5 = voice.at(5);
const tBytes = voice.on(5, 'the bytes really are gone');
const tSecond = voice.on(5, 'a second number');
const tStands = voice.on(5, 'stands in');
const tWalk = voice.on(6, 'Walk');
const tAddCol = voice.on(6, 'add what was collected');
const tCompare = voice.on(6, 'compare');
const tL7 = voice.at(7);
const tLose = voice.on(7, 'quietly lose');
const tSumNo = voice.on(7, 'The sum no longer');
const tSays = voice.on(7, 'the scrub says so');
const tL8 = voice.at(8);
const tRest = voice.on(8, 'the data at rest');
const tNothing8 = voice.on(8, 'says nothing');
const tDropped = voice.on(8, 'dropped');
const tL9 = voice.at(9);
const tWrite = voice.on(9, 'write a message');
const tRead = voice.on(9, 'read it back');
const tOneRead = voice.on(9, 'one read for every write');
const tOther = voice.on(9, 'Anything other');
const tL10 = voice.at(10);
const tFive = voice.on(10, 'one idea repeated five ways');
const tImm = voice.on(10, 'Immutable files');
const tRecord = voice.on(10, 'one small record');
const tL11 = voice.at(11);
const tPile = voice.on(11, 'pile up data');
const tCond = voice.on(11, 'a single conditional write');
const tMove = voice.on(11, 'move the pointer');
const tL12 = voice.at(12);
const tBucket = voice.on(12, 'A bucket');
const tFiles = voice.on(12, 'files that never change');
const tHeader = voice.on(12, 'one header');
const tSum = voice.on(12, 'a sum that has');
const tLin = voice.on(12, 'linearizable');
const tNoLock = voice.on(12, 'depends on a lock service');

// ── the example ────────────────────────────────────────────────────────────
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const VALUES = [4, 7, 2, 9, 5, 3, 8, 6, 1, 10];
const TOTAL = 55;
const G_IDX = 6;
const SHUFFLE = [3, 7, 0, 9, 5, 1, 8, 2, 6, 4];

// ── geometry ───────────────────────────────────────────────────────────────
const G: BucketGeo = { cx: 640, rimY: 470, rx: 560, ry: 18, depth: 100, rb: 530 };
const TW = 70;
const TY = 486;
const TH = 78;
const TX = (k: number) => 218 + k * 86;
const TC = (k: number) => TX(k) + TW / 2;

// the big scale (lines 2–8)
const P = { x: 640, y: 130 };
const ARM = 280;
const STR = 150;
const PAN_W = 220;
// the small scale of the final picture
const PF = { x: 640, y: 84 };
const ARM_F = 200;
const STR_F = 44;
const PAN_WF = 90;

// the manifest card
const CF = { x: 540, y: 212, w: 200 };
const CARD_W = 200;

// chips on the left pan: five columns, two rows
const CHIP_W = 34;
const CHIP_H = 22;
const slot = (k: number, lx: number, ly: number) => ({ x: lx - 93 + (k % 5) * 38, y: ly - CHIP_H - 2 - Math.floor(k / 5) * (CHIP_H + 2) });
const DEP = (k: number) => tAdd + k * 0.46;
const FLIGHT = 0.55;

// the scrub's walk
const LIVE = [4, 5, 6, 7, 8, 9];
const RUN = [5, 8, 16, 22, 23, 33];
const LIVE_LOST = [4, 5, 7, 8, 9];
const RUN_LOST = [5, 8, 14, 15, 25];
const STEP_A = 0.38;
const STEP_B = 0.24;
const LENS_Y = 430;
const LENS_HOME = { x: 1130, y: 420 };

// the write/read test (line 9)
const BX = (k: number) => 190 + k * 156;
const BW = 120;
const W_Y = 150;
const R_Y = 322;
const BH = 86;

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
/** a balance: post, beam, strings and two pans; `theta` in degrees, positive tips the right pan down */
function Balance({ p, arm, str, panW, theta, color, glow = 0, op = 1, children }: {
  p: { x: number; y: number };
  arm: number;
  str: number;
  panW: number;
  theta: number;
  color: string;
  glow?: number;
  op?: number;
  children?: (lx: number, ly: number, rx: number, ry: number) => React.ReactNode;
}) {
  if (op <= 0.01) return null;
  const a = (theta * Math.PI) / 180;
  const dx = arm * Math.cos(a);
  const dy = arm * Math.sin(a);
  const L = { x: p.x - dx, y: p.y - dy };
  const R = { x: p.x + dx, y: p.y + dy };
  const ly = L.y + str;
  const ry = R.y + str;
  const postH = str + 30;
  const dish = (cx: number, y: number) => `M ${cx - panW / 2} ${y} Q ${cx} ${y + panW * 0.2} ${cx + panW / 2} ${y} Z`;
  return (
    <g opacity={op}>
      <rect x={p.x - 5} y={p.y} width={10} height={postH} fill="#5b677a" />
      <path d={`M ${p.x - 46} ${p.y + postH + 12} L ${p.x + 46} ${p.y + postH + 12} L ${p.x + 24} ${p.y + postH} L ${p.x - 24} ${p.y + postH} Z`} fill="#6c788c" />
      {[L, R].map((e, i) => (
        <g key={i} stroke={rgba(SOFT, 0.7)} strokeWidth={2}>
          <line x1={e.x} y1={e.y} x2={e.x - panW / 2 + 6} y2={e.y + str} />
          <line x1={e.x} y1={e.y} x2={e.x + panW / 2 - 6} y2={e.y + str} />
        </g>
      ))}
      {glow > 0.01 && <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={rgba(color, 0.35 * glow)} strokeWidth={22} strokeLinecap="round" />}
      <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={color} strokeWidth={10} strokeLinecap="round" />
      <circle cx={L.x} cy={L.y} r={7} fill={color} />
      <circle cx={R.x} cy={R.y} r={7} fill={color} />
      <circle cx={p.x} cy={p.y} r={12} fill={NAVY} stroke={color} strokeWidth={4} />
      <path d={dish(L.x, ly)} fill="#46546a" stroke="#9fb0c8" strokeWidth={2.5} />
      <path d={dish(R.x, ry)} fill="#46546a" stroke="#9fb0c8" strokeWidth={2.5} />
      {children && children(L.x, ly, R.x, ry)}
    </g>
  );
}

/** the manifest card: a title, pointer bars, one big number and the collected row */
function MCard({ x, y, w, bars = 0, num, numOp = 0, numColor = INK, colOp = 0, glow = 0, op = 1, titleOp = 1 }: {
  x: number;
  y: number;
  w: number;
  bars?: number;
  num?: string;
  numOp?: number;
  numColor?: string;
  colOp?: number;
  glow?: number;
  op?: number;
  titleOp?: number;
}) {
  if (op <= 0.01) return null;
  const h = lerp(120, 146, bars) + 34 * colOp;
  return (
    <g opacity={op}>
      {glow > 0.01 && (
        <>
          <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.95} ry={h * 0.8} fill={`url(#${UID}-amberglow)`} opacity={glow} />
          <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={18} fill="none" stroke={rgba(AMBER_LIT, 0.45 * glow)} strokeWidth={6} />
        </>
      )}
      <rect x={x} y={y + 6} width={w} height={h} rx={12} fill="#120d02" opacity={0.7} />
      <rect x={x} y={y} width={w} height={h} rx={12} fill={`url(#${UID}-card)`} stroke={mix(AMBER, AMBER_LIT, glow)} strokeWidth={3} />
      {titleOp > 0.01 && (
        <text x={x + 18} y={y + 24} fontSize={22} fontWeight={700} fontFamily={ui} fill={AMBER_LIT} dominantBaseline="middle" letterSpacing={1} opacity={titleOp}>
          manifest
        </text>
      )}
      <line x1={x + 12} x2={x + w - 12} y1={y + 42} y2={y + 42} stroke={rgba(AMBER, 0.6)} strokeWidth={1.5} />
      {bars > 0.01 &&
        [0, 1, 2, 3].map((i) => (
          <rect key={i} x={x + 22} y={y + 44 + 22 * i + 7} width={w - 44 - (i % 2) * 20} height={8} rx={4} fill={rgba('#f6dc94', 0.5)} opacity={bars} />
        ))}
      {num !== undefined && numOp > 0.01 && (
        <text x={x + w / 2} y={y + 44 + 40} fontSize={72} fontWeight={800} fontFamily={ui} fill={numColor} textAnchor="middle" dominantBaseline="middle" opacity={numOp}>
          {num}
        </text>
      )}
      {colOp > 0.01 && (
        <text x={x + w / 2} y={y + h - 26} fontSize={22} fontWeight={700} fontFamily={mono} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={colOp}>
          collected: 22
        </text>
      )}
    </g>
  );
}

function Lens({ x, y, text, op = 1, color = SOFT }: { x: number; y: number; text: string; op?: number; color?: string }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <line x1={x + 26} y1={y + 26} x2={x + 52} y2={y + 52} stroke={color} strokeWidth={10} strokeLinecap="round" />
      <circle cx={x} cy={y} r={36} fill={rgba(NAVY, 0.88)} stroke={color} strokeWidth={6} />
      <text x={x} y={y + 1} fontSize={30} fontWeight={800} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

/** an "=" or "≠" drawn as bars */
function Equals({ x, y, slash = 0, color, op = 1 }: { x: number; y: number; slash?: number; color: string; op?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} stroke={color} strokeWidth={8} strokeLinecap="round">
      <line x1={x - 26} x2={x + 26} y1={y - 10} y2={y - 10} />
      <line x1={x - 26} x2={x + 26} y1={y + 10} y2={y + 10} />
      {slash > 0.01 && <line x1={x + 14} y1={y - 28} x2={x + 14 - 28 * slash} y2={y - 28 + 56 * slash} />}
    </g>
  );
}

/** a heap of plain tiles with a tiny card whose pointer names the top one (line 11) */
function Heap({ cx, base, op, uid, extra = 0, slide = 0 }: { cx: number; base: number; op: number; uid: string; extra?: number; slide?: number }) {
  if (op <= 0.01) return null;
  const w = 46;
  const h = 58;
  const spots = [
    [cx - 75, base - h],
    [cx - 25, base - h],
    [cx + 25, base - h],
    [cx - 50, base - 2 * h - 4],
    [cx, base - 2 * h - 4],
    [cx - 25, base - 3 * h - 8],
  ];
  const top = { x: cx - 2, y: base - 3 * h - 8 };
  const nx = { x: cx + 48, y: base - 3 * h - 8 };
  const tx = lerp(top.x, nx.x, slide);
  const card = { x: cx + 40, y: base - 3 * h - 90, w: 74, h: 42 };
  return (
    <g opacity={op}>
      {spots.map(([x, y], i) => (
        <Tile key={i} x={x} y={y} w={w} h={h} uid={uid} marks={3} seed={i + cx} />
      ))}
      {extra > 0.01 && <Tile x={cx + 25} y={top.y} w={w} h={h} uid={uid} marks={3} seed={7} opacity={extra} glow={blip(extra * 2, 0, 1.4)} />}
      <path d={`M ${card.x} ${card.y + 21} H ${tx} V ${top.y}`} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
      <rect x={card.x} y={card.y} width={card.w} height={card.h} rx={8} fill={`url(#${uid}-card)`} stroke={AMBER} strokeWidth={2.5} />
      <rect x={card.x + 12} y={card.y + 12} width={card.w - 24} height={6} rx={3} fill={rgba('#f6dc94', 0.5)} />
      <rect x={card.x + 12} y={card.y + 24} width={card.w - 36} height={6} rx={3} fill={rgba('#f6dc94', 0.5)} />
    </g>
  );
}

// ── the picture ────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const sheen = (((T / 8) % 1.4) / 1.4) * 1.2 - 0.1;
  const open = win(T, 0, 0.45);

  // line 0: cheap "broken", expensive "intact"
  const tagIn = span(T, tBroken, tEvidence + 0.6, 0.15, 0.5);
  const stampIn = span(T, tIntact - 0.2, tEvidence + 0.6, 0.7, 0.5);
  const stampDrop = win(T, tIntact - 0.2, 0.9, ease.move);
  const wiresOut = win(T, tEvidence, 0.8);
  const letters = (k: number) => win(T, tEvidence + 0.3 + k * 0.08, 0.4);

  // line 1: the checksums
  const values = (k: number) => win(T, tOwn + k * 0.16, 0.4);
  const noteOn = span(T, tOwn + 0.5, tRunning, 0.5, 0.5);
  const cardGlow1 = blip(T, tManifest1, 1.2);
  const qOn = win(T, tSingle, 0.4, ease.pop);

  // line 2: the scale, the chips
  const scaleOn = Math.min(win(T, tRunning - 0.3, 0.8), 1 - win(T, tL9, 1.0, ease.move));
  const away = win(T, tL9, 1.0, ease.move);
  const toPan = win(T, tRunning, 1.2, ease.move);
  const arrive = (k: number) => clamp01((T - DEP(k) - FLIGHT) / 0.15);
  const flying = (k: number) => clamp01((T - DEP(k)) / FLIGHT);
  const declared = win(T, tNumber, 0.4);

  // line 3: G hops off and back; the chips shuffle and come back
  const gHop = span(T, tAdded, tSub + 0.7, 0.4, 0.4);
  const shuffle = Math.min(win(T, tOrder, 0.8, ease.move), 1 - win(T, tTen - 0.6, 0.8, ease.move));
  const tenOn = span(T, tTen, tL5, 0.4, 0.5);
  const million = win(T, tMillion, 0.3);

  // line 4: A–D fold into a snapshot
  const fuse = win(T, tSnapshot, 0.8);
  const sumAD = span(T, tCombined - 0.4, tL5 + 0.4, 0.4, 0.5);
  const eqLine = span(T, tConserved, tL5 + 1.2, 0.5, 0.5);

  // line 5: the snapshot is deleted; the collected weight stands in
  const del = win(T, tBytes, 0.8);
  const colOp = win(T, tSecond, 0.5);
  const weightFall = win(T, tStands, 0.6, ease.move);
  const weightOn = T >= tStands;

  // line 6: the scrub
  const stepA = (i: number) => tWalk + 0.2 + i * STEP_A;
  const scrubA = span(T, tWalk - 0.4, tL7 - 0.3, 0.4, 0.5);
  const colFly = clamp01((T - tAddCol) / 0.7);
  const balancedOn = span(T, tCompare, tL7 - 0.3, 0.4, 0.5);

  // line 7: lose G, scrub again
  const lose = Math.min(win(T, tLose, 1.2), 1 - win(T, tL8 + 0.2, 0.6));
  const stepB = (i: number) => tSumNo + 0.1 + i * STEP_B;
  const scrubB = span(T, tSumNo - 0.3, tL8 + 0.2, 0.3, 0.5);
  const corrupt = Math.min(win(T, tSays, 0.4), 1 - win(T, tL8 + 0.2, 0.6));
  const gGone = corrupt > 0.5;

  // line 8: six messages, one dropped before it is counted
  const restOn = span(T, tRest, tL9 + 0.2, 0.4, 0.5);
  const arrivedOn = span(T, tDropped + 0.6, tL9 + 0.2, 0.4, 0.5);

  // line 9: one read for every write
  const testOn = 1 - win(T, tL10 - 0.2, 0.6);
  const brk = win(T, tOther, 0.5);
  const labelsOut = win(T, tL9, 0.6);

  // lines 10–12: the final picture
  const fin = win(T, tL10, 1.0);
  const shrink = Math.min(win(T, tL11, 1.2, ease.move), 1 - win(T, tL12, 1.2, ease.move));
  const fineText = 1 - clamp01(shrink * 5);
  const part = (i: number) => win(T, tFive + i * 0.35, 0.4) * (1 - win(T, tL11, 0.6));
  const partGlow = (i: number) => blip(T, tFive + i * 0.35, 1.2);
  const titleFive = span(T, tFive, tL12, 0.4, 0.6);
  const copies = span(T, tL11 + 0.6, tL12, 0.6, 0.8);
  const extra = win(T, tCond, 0.5, ease.pop);
  const slide = win(T, tMove, 0.8, ease.move);
  const ifMatch = win(T, tHeader, 0.5);
  const linOn = win(T, tLin, 0.5);
  const lockOn = win(T, tNoLock, 0.5);

  // ── the weights ──
  let L = 0;
  for (let k = 0; k < 10; k++) {
    let v = VALUES[k] * arrive(k);
    if (k < 4) v *= 1 - del;
    if (k === G_IDX) v *= 1 - gHop * 1 - (corrupt > 0 ? corrupt : 0);
    L += v;
  }
  L += 22 * (weightOn ? clamp01((weightFall - 0.85) / 0.15) : 0);
  const theta = 12 * clamp01((TOTAL - L) / 12) - 12 * clamp01((L - TOTAL) / 12);
  // the number shown: only whole, true totals
  const shown = (() => {
    let n = 0;
    for (let k = 0; k < 10; k++) if (T >= DEP(k) + FLIGHT + 0.05) n += VALUES[k];
    if (gHop > 0.5) n -= 8;
    if (del > 0.5) n -= 22;
    if (weightOn && weightFall >= 1) n += 22;
    if (gGone) n -= 8;
    return n;
  })();
  const balanced = shown === TOTAL && T >= DEP(9) + FLIGHT + 0.05;
  const beamColor = corrupt > 0.01 ? mix(SOFT, BAD, corrupt) : balanced && T >= tExactly ? mix(SOFT, GOOD, 0.6) : SOFT;
  const subLabel = (() => {
    if (T < tOrder) return 'the files add up to';
    if (T < tConserved) return 'in any order';
    if (T < tBytes + 0.4) return '22 + 33';
    if (!(weightOn && weightFall >= 1)) return '33, and 22 gone';
    if (gGone) return '25 + 22 collected';
    return '33 + 22 collected';
  })();

  // the shrink of lines 11: the whole final picture moves into the left third
  const kS = 1 - 0.5 * shrink;
  const groupT = `translate(${10 * shrink} ${162.5 * shrink}) scale(${kS})`;

  // tiles' look per slot
  const tileOp = (k: number) => {
    if (k < 4) return Math.max(1 - fuse, fin * (k >= 2 ? 1 : 0));
    if (k === G_IDX) return 1;
    return 1;
  };

  const lensA = (() => {
    if (T < stepA(0)) return { x: TC(LIVE[0]) - 80, y: LENS_Y, text: '' };
    for (let i = LIVE.length - 1; i >= 0; i--) {
      if (T >= stepA(i)) {
        if (i === LIVE.length - 1) {
          const u = win(T, stepA(i) + 0.3, 0.6, ease.move);
          return { x: lerp(TC(LIVE[i]), LENS_HOME.x, u), y: lerp(LENS_Y, LENS_HOME.y, u), text: colFly >= 1 ? '55' : String(RUN[i]) };
        }
        const u = win(T, stepA(i) + 0.15, STEP_A - 0.15, ease.move);
        return { x: lerp(TC(LIVE[i]), TC(LIVE[i + 1]), u), y: LENS_Y, text: String(RUN[i]) };
      }
    }
    return { x: TC(LIVE[0]), y: LENS_Y, text: '' };
  })();
  const lensB = (() => {
    if (T < stepB(0)) return { x: TC(LIVE_LOST[0]) - 80, y: LENS_Y, text: '' };
    for (let i = LIVE_LOST.length - 1; i >= 0; i--) {
      if (T >= stepB(i)) {
        if (i === LIVE_LOST.length - 1) {
          const u = win(T, stepB(i) + 0.2, 0.5, ease.move);
          return { x: lerp(TC(LIVE_LOST[i]), LENS_HOME.x, u), y: lerp(LENS_Y, LENS_HOME.y, u), text: T >= stepB(i) + 0.8 ? '47' : String(RUN_LOST[i]) };
        }
        const u = win(T, stepB(i) + 0.1, STEP_B - 0.1, ease.move);
        return { x: lerp(TC(LIVE_LOST[i]), TC(LIVE_LOST[i + 1]), u), y: LENS_Y, text: String(RUN_LOST[i]) };
      }
    }
    return { x: TC(LIVE_LOST[0]), y: LENS_Y, text: '' };
  })();

  const yAway = -520 * away;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the bucket, its tiles and (from line 10) the final picture, which shrinks in line 11 ── */}
      <g transform={groupT}>
        <BucketBack g={G} uid={UID} opacity={open} />
        {LETTERS.map((ch, k) => {
          const op = k < 4 ? 1 - fuse : 1;
          const newOp = k >= 2 && k < 4 ? fin : 0;
          const gLost = k === G_IDX ? lose : 0;
          const glow = Math.max(fin * blip(T, tImm, 1.6), fin * partGlow(0), fin * blip(T, tFiles, 1.4));
          return (
            <g key={ch}>
              {op > 0.01 && <Tile x={TX(k)} y={TY} w={TW} h={TH} uid={UID} marks={0} opacity={op * (1 - gLost)} glow={k === G_IDX ? blip(T, tL8 + 0.2, 1.0) : 0} />}
              {k === G_IDX && gLost > 0.01 && <Tile x={TX(k)} y={TY} w={TW} h={TH} uid={UID} marks={0} dashed={1} opacity={gLost} />}
              {newOp > 0.01 && <Tile x={TX(k)} y={TY} w={TW} h={TH} uid={UID} marks={4} seed={k} opacity={newOp} glow={glow} />}
              {k >= 4 && fin > 0.01 && glow > 0.01 && <Tile x={TX(k)} y={TY} w={TW} h={TH} uid={UID} marks={0} glow={glow} opacity={0.01 + 0.0 * glow} />}
            </g>
          );
        })}
        <Txt x={TC(G_IDX)} y={436} size={26} color={INK} weight={700} opacity={span(T, tL8 + 0.1, tNothing8 - 0.3, 0.4, 0.5)}>
          G put back
        </Txt>
        {/* A–D folded into one snapshot tile, later deleted */}
        {fuse > 0.01 && del < 0.99 && (
          <g opacity={fuse * (1 - del)}>
            <rect x={TX(0) - 6} y={TY - 6} width={TX(3) + TW - TX(0) + 12} height={TH + 12} rx={12} fill={rgba(FROST, 0.25 * blip(T, tSnapshot, 1.2))} />
            <rect x={TX(0)} y={TY} width={TX(3) + TW - TX(0)} height={TH} rx={10} fill={FROST_BG} stroke={FROST} strokeWidth={2.5} />
          </g>
        )}
        {/* the snapshot of the final picture */}
        {fin > 0.01 && (
          <g opacity={fin}>
            <rect x={TX(0) - 6} y={TY - 6} width={TX(1) + TW - TX(0) + 12} height={TH + 12} rx={12} fill={rgba(FROST, 0.3 * Math.max(partGlow(3), blip(T, tFiles, 1.4)))} />
            <rect x={TX(0)} y={TY} width={TX(1) + TW - TX(0)} height={TH} rx={10} fill={FROST_BG} stroke={FROST} strokeWidth={2.5} />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={TX(0) + 16} y={TY + 16 + i * 18} width={TX(1) + TW - TX(0) - 32 - (i % 2) * 20} height={5} rx={2.5} fill={rgba(FROST, 0.5)} />
            ))}
          </g>
        )}
        <BucketFront g={G} uid={UID} opacity={open} sheen={sheen} lit={fin * blip(T, tBucket, 1.6)} />

        {/* tile names and checksums: one text per tile */}
        {LETTERS.map((ch, k) => {
          const op = letters(k) * (k < 4 ? 1 - fuse : 1) * (k === G_IDX ? 1 - lose : 1) * (1 - labelsOut);
          if (op <= 0.01) return null;
          const v = values(k);
          return (
            <text key={ch} x={TC(k)} y={TY + 24} fontSize={28} fontWeight={800} fontFamily={ui} fill={NAVY} textAnchor="middle" dominantBaseline="middle" opacity={op}>
              {ch}
              {v > 0.01 && (
                <tspan x={TC(k)} dy={32} fontSize={26} fontWeight={700} fill="#0d2a4a" fillOpacity={v}>
                  {VALUES[k]}
                </tspan>
              )}
            </text>
          );
        })}
        {fuse > 0.01 && del < 0.99 && (
          <text x={(TX(0) + TX(3) + TW) / 2} y={TY + 24} fontSize={28} fontWeight={800} fontFamily={ui} fill={FROST} textAnchor="middle" dominantBaseline="middle" opacity={fuse * (1 - del)}>
            A–D
            <tspan x={(TX(0) + TX(3) + TW) / 2} dy={32} fontSize={26}>
              22
            </tspan>
          </text>
        )}

        {/* line 0 and the final picture: the card's pointers */}
        {(() => {
          const op0 = open * (1 - wiresOut);
          const opF = fin;
          const op = Math.max(op0, opF);
          if (op <= 0.01) return null;
          const rowY = (i: number) => CF.y + 44 + 22 * i + 11;
          const leftA = opF > 0.01 ? TX(0) + 22 : TC(0);
          return (
            <g opacity={op} fill="none" strokeWidth={2.5}>
              <path d={wirePath(CF.x, rowY(0), leftA, TY)} stroke={opF > 0.01 ? FROST : AMBER} />
              <path d={wirePath(CF.x, rowY(1), TC(2), TY)} stroke={AMBER} />
              <path d={wirePath(CF.x + CF.w, rowY(2), TC(7), TY)} stroke={AMBER} />
              <path d={wirePath(CF.x + CF.w, rowY(3), TC(6), TY)} stroke={AMBER} />
            </g>
          );
        })()}

        {/* the final picture: small balance, card with ticket, a cursor */}
        {fin > 0.01 && (
          <g opacity={fin}>
            <Balance p={PF} arm={ARM_F} str={STR_F} panW={PAN_WF} theta={0} color={mix(SOFT, GOOD, Math.max(0.4, blip(T, tSum, 1.6)))} glow={Math.max(partGlow(4), blip(T, tSum, 1.6))}>
              {(lx, ly, rx, ry) => (
                <>
                  <rect x={lx - 24} y={ly - 16} width={48} height={16} rx={4} fill={TILE} />
                  <rect x={rx - 24} y={ry - 16} width={48} height={16} rx={4} fill={AMBER} />
                </>
              )}
            </Balance>
            <MCard x={CF.x} y={CF.y} w={CF.w} bars={1} glow={Math.max(partGlow(1), blip(T, tRecord, 1.6), blip(T, tHeader, 1.6))} titleOp={fineText} />
            <Ticket x={CF.x + CF.w - 40} y={CF.y - 24} from="v42" to="v43" flip={0} uid={UID} opacity={fineText} glow={blip(T, tHeader, 1.6)} />
            <Pin x={TC(8)} y={TY} />
            <Eye id={`${UID}-cursor`} x={1150} y={410} look={-0.9} lookY={0.6} />
            {partGlow(2) > 0.01 && <circle cx={TC(8)} cy={TY - 70} r={26} fill="none" stroke={rgba('#b9a3f0', 0.8 * partGlow(2))} strokeWidth={4} />}
          </g>
        )}
      </g>

      {/* the five parts, named in turn */}
      <Txt x={640} y={446} size={26} color={TILE} opacity={part(0)}>
        fragments
      </Txt>
      <Txt x={1150} y={350} size={26} color="#b9a3f0" opacity={part(2)}>
        cursors
      </Txt>
      <Txt x={330} y={446} size={26} color={FROST} opacity={part(3)}>
        snapshots
      </Txt>
      <Txt x={880} y={84} size={26} anchor="start" color={GOOD} opacity={part(4)}>
        setsum
      </Txt>
      <Txt x={60} y={58} size={30} anchor="start" color={INK} opacity={titleFive}>
        one idea, five ways
      </Txt>

      {/* line 0: the claims */}
      {tagIn > 0.01 && (
        <g opacity={tagIn} transform={`rotate(-7 300 150)`}>
          <rect x={124} y={118} width={352} height={64} rx={12} fill={rgba(BAD, 0.16)} stroke={BAD} strokeWidth={3} />
          <circle cx={146} cy={150} r={7} fill={BAD} />
          <text x={312} y={151} fontSize={28} fontWeight={800} fontFamily={ui} fill={BAD} textAnchor="middle" dominantBaseline="middle">
            broken? easy to say
          </text>
        </g>
      )}
      {stampIn > 0.01 && (
        <g opacity={stampIn} transform={`translate(0 ${lerp(-200, 0, stampDrop) + 5 * Math.sin(T * 5) * stampDrop})`}>
          <rect x={830} y={84} width={330} height={110} rx={16} fill={rgba(AMBER_LIT, 0.12)} stroke={AMBER_LIT} strokeWidth={5} />
          <text x={995} y={122} fontSize={34} fontWeight={800} fontFamily={ui} fill={AMBER_LIT} textAnchor="middle" dominantBaseline="middle">
            intact?
            <tspan x={995} dy={42} fontSize={26} fontWeight={600} fill={INK}>
              needs evidence
            </tspan>
          </text>
          <line x1={995} x2={995} y1={206} y2={250} stroke={rgba(AMBER_LIT, 0.6)} strokeWidth={3} strokeDasharray="5 7" />
        </g>
      )}

      {/* line 1: notes */}
      <Txt x={640} y={392} size={28} color={INK} opacity={noteOn}>
        setsum = a checksum you can add up
      </Txt>
      <Example x={640} y={430} opacity={noteOn}>
        made-up small numbers
      </Example>

      {/* ── the big balance (lines 2–8) ── */}
      <g transform={`translate(0 ${yAway})`}>
        <Balance p={P} arm={ARM} str={STR} panW={PAN_W} theta={theta} color={beamColor} glow={balanced && T >= tExactly ? blip(T, tExactly, 1.4) + blip(T, tCompare, 1.2) : corrupt} op={scaleOn}>
          {(lx, ly, rx, ry) => (
            <>
              <Example x={rx} y={ry + 62} opacity={win(T, tRunning + 0.6, 0.5)}>
                made-up numbers
              </Example>
              {/* chips that have landed */}
              {VALUES.map((v, k) => {
                if (arrive(k) <= 0) return null;
                const a = slot(k, lx, ly);
                const b = slot(SHUFFLE[k], lx, ly);
                let x = lerp(a.x, b.x, shuffle);
                let y = lerp(a.y, b.y, shuffle) - 30 * Math.sin(Math.PI * shuffle);
                let op = k < 4 ? 1 - fuse : 1;
                if (k === G_IDX) {
                  x += 140 * gHop;
                  y -= 90 * gHop;
                  op *= 1 - (gGone ? corrupt : 0);
                }
                if (op <= 0.01) return null;
                return <rect key={k} x={x} y={y} width={CHIP_W} height={CHIP_H} rx={5} fill={`url(#${UID}-tile)`} stroke={mix(TILE, '#ffffff', 0.4)} strokeWidth={1.5} opacity={op} />;
              })}
              {/* the folded chip, then the collected weight in its place */}
              {fuse > 0.01 && del < 0.99 && (
                <rect x={lx - 93} y={ly - CHIP_H - 2} width={3 * 38 + CHIP_W} height={CHIP_H} rx={5} fill={FROST_BG} stroke={FROST} strokeWidth={2} opacity={fuse * (1 - del)} />
              )}
              {weightOn && (
                <g transform={`translate(0 ${lerp(-260, 0, weightFall)})`}>
                  <path d={`M ${lx - 93} ${ly - 2} L ${lx + 55} ${ly - 2} L ${lx + 45} ${ly - 28} L ${lx - 83} ${ly - 28} Z`} fill={STONE} stroke="#c3cad6" strokeWidth={2} />
                  <text x={lx - 19} y={ly - 14} fontSize={20} fontWeight={800} fontFamily={ui} fill={NAVY} textAnchor="middle" dominantBaseline="middle">
                    22
                  </text>
                </g>
              )}
              {/* the readout under the left pan */}
              {T >= DEP(0) + FLIGHT + 0.05 && (
                <>
                  <text x={lx} y={ly + 80} fontSize={80} fontWeight={800} fontFamily={ui} fill={corrupt > 0.5 ? BAD : INK} textAnchor="middle" dominantBaseline="middle">
                    {shown}
                  </text>
                  <text x={lx} y={ly + 138} fontSize={26} fontWeight={600} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle">
                    {subLabel}
                  </text>
                </>
              )}
            </>
          )}
        </Balance>
        {/* the "=" between the two totals */}
        <Equals x={640} y={362} slash={corrupt} color={corrupt > 0.01 ? BAD : balanced ? GOOD : DIM} op={scaleOn * win(T, DEP(9) + FLIGHT, 0.4)} />
      </g>

      {/* chips in flight (line 2) */}
      {VALUES.map((v, k) => {
        const u = flying(k);
        if (u <= 0 || u >= 1) return null;
        const a = (theta * Math.PI) / 180;
        const lx = P.x - ARM * Math.cos(a);
        const ly = P.y - ARM * Math.sin(a) + STR;
        const to = slot(k, lx, ly);
        const e = ease.move(u);
        const x = lerp(TC(k) - CHIP_W / 2, to.x, e);
        const y = lerp(TY + 10, to.y, e) - 120 * Math.sin(Math.PI * u);
        return <rect key={k} x={x} y={y} width={CHIP_W} height={CHIP_H} rx={5} fill={`url(#${UID}-tile)`} stroke={mix(TILE, '#ffffff', 0.4)} strokeWidth={1.5} />;
      })}

      {/* the manifest card: centre (lines 0–1), then on the right pan */}
      {(() => {
        const op = open * (1 - away);
        if (op <= 0.01 || fin >= 0.99) return null;
        const a = (theta * Math.PI) / 180;
        const rx = P.x + ARM * Math.cos(a);
        const ry = P.y + ARM * Math.sin(a) + STR;
        const h = 120 + 34 * colOp;
        const x = lerp(CF.x, rx - CARD_W / 2, toPan);
        const y = lerp(CF.y, ry - h, toPan) + yAway;
        return (
          <MCard
            x={x}
            y={y}
            w={CARD_W}
            bars={1 - wiresOut}
            num={declared > 0.5 ? '55' : '?'}
            numOp={declared > 0.01 ? 1 : qOn}
            numColor={declared > 0.5 ? CHECKSUM : AMBER_LIT}
            colOp={colOp}
            glow={Math.max(cardGlow1, blip(T, tNumber, 1.2), blip(T, tSecond, 1.2))}
            op={op}
          />
        );
      })()}

      {/* line 3–4 words at the top */}
      <Txt x={60} y={58} size={30} anchor="start" color={INK} opacity={tenOn}>
        {million > 0.5 ? '10,000,000 files: one add' : '10 files: one add'}
      </Txt>
      <Txt x={1220} y={58} size={30} anchor="end" color={FROST} opacity={sumAD}>
        4 + 7 + 2 + 9 = 22
      </Txt>
      <Txt x={640} y={100} size={24} font={mono} color={INK} opacity={eqLine}>
        setsum(A-J) = setsum(A-D) + setsum(E-J)
      </Txt>

      {/* lines 6–7: the scrub */}
      <Lens x={lensA.x} y={lensA.y} text={lensA.text} op={scrubA} />
      {colFly > 0 && colFly < 1 && scrubA > 0.01 && (
        <g opacity={1 - clamp01((colFly - 0.85) / 0.15)}>
          <rect x={lerp(870, LENS_HOME.x - 26, ease.move(colFly))} y={lerp(300, LENS_HOME.y - 14, ease.move(colFly))} width={52} height={28} rx={8} fill={STONE} />
        </g>
      )}
      {balancedOn > 0.01 && (
        <g opacity={balancedOn}>
          <Tick x={1135} y={196} r={20} p={balancedOn} />
          <Txt x={1135} y={250} size={26} color={GOOD}>
            scrub: balanced
          </Txt>
        </g>
      )}
      <Lens x={lensB.x} y={lensB.y} text={lensB.text} op={scrubB} color={corrupt > 0.5 ? BAD : SOFT} />
      {corrupt > 0.01 && (
        <g opacity={corrupt}>
          <Cross x={1135} y={196} r={26} p={corrupt} />
          <Txt x={1135} y={250} size={26} color={BAD}>
            scrub: corrupt
          </Txt>
        </g>
      )}

      {/* line 8: what the sum cannot see */}
      <Txt x={640} y={58} size={30} color={GOOD} opacity={restOn}>
        the sum balances
      </Txt>
      <Txt x={640} y={98} size={26} color={INK} opacity={arrivedOn}>
        but it only counts what arrived
      </Txt>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const dep = tNothing8 - 0.4 + k * 0.45;
        const u = clamp01((T - dep) / 2.2);
        if (u <= 0 || u >= 1 || T > tL9) return null;
        const dropped = k === 3;
        const x = lerp(70, 300, u);
        const y = 200 + (u > 0.75 ? (u - 0.75) * 80 : 0);
        if (dropped && T >= tDropped) {
          const f = clamp01((T - tDropped) / 1.0);
          if (f >= 1) return null;
          return <circle key={k} cx={lerp(70, 300, (tDropped - dep) / 2.2)} cy={200 + 300 * f * f} r={14} fill={BAD} opacity={1 - f} />;
        }
        return <circle key={k} cx={x} cy={y} r={14} fill={INK} opacity={1 - clamp01((u - 0.85) / 0.15)} />;
      })}
      {T > tNothing8 && T < tL9 + 0.4 && (
        <path d="M 60 200 H 240 Q 290 200 300 222" fill="none" stroke={rgba(SOFT, 0.35)} strokeWidth={3} strokeDasharray="6 6" opacity={1 - win(T, tL9, 0.4)} />
      )}

      {/* line 9: writes and reads */}
      {T > tWrite - 0.1 && testOn > 0.01 && (
        <g opacity={testOn}>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const wOn = win(T, tWrite + k * 0.2, 0.4, ease.pop);
            const rOn = win(T, tRead + k * 0.2, 0.4, ease.pop);
            const lOn = win(T, tOneRead + k * 0.15, 0.4, ease.draw);
            const broken = k === 3 ? brk : 0;
            const cx = BX(k) + BW / 2;
            return (
              <g key={k}>
                {wOn > 0.01 && (
                  <g opacity={wOn}>
                    <rect x={BX(k)} y={W_Y} width={BW} height={BH} rx={14} fill={rgba('#3fb27f', 0.18)} stroke="#3fb27f" strokeWidth={3} />
                    <text x={cx} y={W_Y + BH / 2} fontSize={32} fontWeight={800} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle">
                      w{k + 1}
                    </text>
                  </g>
                )}
                {rOn > 0.01 && (
                  <g opacity={rOn}>
                    <rect x={BX(k)} y={R_Y} width={BW} height={BH} rx={14} fill={rgba('#9b7be0', 0.18 * (1 - broken))} stroke="#9b7be0" strokeWidth={3} strokeDasharray={broken > 0.5 ? '8 8' : undefined} opacity={1 - 0.6 * broken} />
                    {broken < 0.5 && (
                      <text x={cx} y={R_Y + BH / 2} fontSize={32} fontWeight={800} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={1 - broken * 2}>
                        r{k + 1}
                      </text>
                    )}
                  </g>
                )}
                {lOn > 0.01 && (
                  <g stroke={broken > 0.01 ? mix(GOOD, BAD, broken) : GOOD} strokeWidth={5} strokeLinecap="round">
                    <line x1={cx} x2={cx - 10 * broken} y1={W_Y + BH + 4} y2={W_Y + BH + 4 + 40 * lOn - 6 * broken} />
                    <line x1={cx} x2={cx + 10 * broken} y1={R_Y - 4 - 40 * lOn + 6 * broken} y2={R_Y - 4} opacity={1 - broken} />
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={640} y={72} size={34} weight={800} color={brk > 0.5 ? BAD : GOOD} opacity={win(T, tOneRead + 0.6, 0.4)}>
            {brk > 0.5 ? '6 in, 5 out: a bug' : '6 writes in, 6 reads out'}
          </Txt>
        </g>
      )}

      {/* line 11: the same shape elsewhere */}
      <Heap cx={820} base={420} op={copies} uid={UID} />
      <Heap cx={1080} base={420} op={copies} uid={UID} extra={extra} slide={slide} />
      <Txt x={950} y={470} size={28} color={TILE} opacity={copies * win(T, tPile, 0.5)}>
        data nobody may edit
      </Txt>
      <Txt x={950} y={140} size={28} color={AMBER_LIT} opacity={copies * win(T, tMove, 0.5)}>
        the pointer moves, the data stays
      </Txt>

      {/* line 12: the closing words */}
      <Txt x={766} y={CF.y - 10} size={24} anchor="start" color={AMBER_LIT} opacity={ifMatch}>
        If-Match
      </Txt>
      {linOn > 0.01 && (
        <text x={1070} y={240} fontSize={30} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={linOn}>
          linearizable =
          <tspan x={1070} dy={38}>
            one clear order
          </tspan>
        </text>
      )}
      {lockOn > 0.01 && (
        <g opacity={lockOn}>
          <Padlock x={920} y={346} s={0.5} slash={win(T, tNoLock + 0.3, 0.6)} />
          <Txt x={962} y={350} size={26} anchor="start" color={SOFT}>
            needs no lock service
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
