// WAL on S3, chapter 1: a glass bucket holds a log; one rewritten file loses an append to two writers, the version tag
// arrives, and the file splits into a mountain of blue fragment tiles and one small amber manifest that alone moves on.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  BucketBack,
  BucketFront,
  Card,
  CastDefs,
  Cross,
  DIM,
  Example,
  Eye,
  GOOD,
  INK,
  NAVY,
  Padlock,
  READER,
  SOFT,
  SlashRing,
  TAG,
  TILE,
  Ticket,
  Tick,
  Tile,
  Txt,
  WRITER,
  WRITER2,
  Writer,
  blip,
  braceH,
  cardRowY,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  stag,
  ui,
  win,
  wireLength,
  wirePath,
} from './cast';
import type { BucketGeo, CardRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'wal-on-s3-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tDrop = [voice.on(0, 'durable'), voice.on(0, 'strictly'), voice.on(0, 'ordered')];
const tBucket = voice.on(0, 'bucket');
const tLocks = voice.on(0, 'no locks');
const tTrans = voice.on(0, 'no transactions');
const tOne = voice.on(1, 'one object');
const tRewrite = voice.on(1, 'rewrite');
const tTwo = voice.on(1, 'two writers');
const tRead = voice.on(2, 'Both read');
const tWriteBack = voice.on(2, 'write');
const tSecond = voice.on(2, 'the second');
const tGone = voice.on(2, 'simply');
const tL3 = voice.at(3);
const tTag = voice.on(3, 'version tag');
const tAccept = voice.on(3, 'accept');
const tOnlyIf = voice.on(3, 'only if');
const tMatchTag = voice.on(3, 'tag#2');
const tL4 = voice.at(4);
const tBulk = voice.on(4, 'bulk data');
const tSplit = voice.on(4, 'splits');
const tIdea = voice.on(4, 'whole idea');
const tL5 = voice.at(5);
const tLand = voice.on(5, 'land');
const tOnce = voice.on(5, 'written once');
const tNever = voice.on(5, 'never touched');
const tWithout = voice.on(5, 'without waiting');
const tRate = voice.on(5, 'up to a set rate');
const tL6 = voice.at(6);
const tManifest = voice.on(6, 'the manifest');
const tList = voice.on(6, 'list');
const tWhich = voice.on(6, 'which fragments');
const tOrder = voice.on(6, 'in what order');
const tOffsets = voice.on(6, 'covering');
const tL7 = voice.at(7);
const tParquet = voice.on(7, 'parquet');
const tNamed = voice.on(7, 'named');
const tKey = voice.on(7, 'one fixed key');
const tForward = voice.on(7, 'the only');
const tAppends = voice.on(8, 'appends');
const tScans = voice.on(8, 'a reader');
const tNeither = voice.on(8, 'neither');
const tFollows = voice.on(8, 'follows');
const tStraight = voice.on(8, 'straight');
const tL9 = voice.at(9);
const tMountain = voice.on(9, 'mountain');
const tTiny = voice.on(9, 'one tiny');
const tCond = voice.on(9, 'single conditional write');

// ── geometry ───────────────────────────────────────────────────────────────
const G: BucketGeo = { cx: 560, rimY: 300, rx: 420, ry: 32, depth: 280, rb: 385 };
const TW = 92;
const TGAP = 14;
const TX0 = 196;
const TY = 400;
const TH = 172;
const tileX = (i: number) => TX0 + i * (TW + TGAP);
const tileCX = (i: number) => tileX(i) + TW / 2;
const RANGES = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69'];

const CARD_X = 995;
const CARD_Y = 90;
const CARD_W = 240;

// the one rewritten file
const FILE = { x: 260, y: 345, w: 600, head: 44, rowH: 34 };
const fileRowRect = (k: number) => ({ x: FILE.x + 12, y: FILE.y + FILE.head + k * FILE.rowH + 3, w: FILE.w - 24, h: FILE.rowH - 6 });
// the three first records, as they land
const FIRST = [0, 1, 2].map((k) => ({ x: 305 + k * 180, y: 410, w: 150, h: 120 }));

// copies the writers pull out
const COPY_A = { x: 70, y: 128, w: 210 };
const COPY_B = { x: 840, y: 128, w: 210 };
const COPY_ROWH = 30;
const COPY_HEAD = 36;

const BIG = { x: 250, y: 150, w: 720, h: 228 };
const CW = 17;
const NAME_X = BIG.x + BIG.w / 2 - (38 * CW) / 2;

type Rect = { x: number; y: number; w: number; h: number };
const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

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
interface FileRow {
  text: string;
  color?: string;
  op?: number;
  strike?: number;
  slot?: number;
  note?: number;
}
function LogFile({ x, y, w, head, rowH, rows, minRows, size, flash = 0, opacity = 1, title = 'LOG', titleOp = 1, bodyOp = 1, lift = 0 }: {
  x: number;
  y: number;
  w: number;
  head: number;
  rowH: number;
  rows: FileRow[];
  minRows: number;
  size: number;
  flash?: number;
  opacity?: number;
  title?: string;
  titleOp?: number;
  bodyOp?: number;
  lift?: number;
}) {
  if (opacity <= 0.01) return null;
  const n = Math.max(minRows, rows.length);
  const h = head + n * rowH + 10;
  const yy = y - lift;
  return (
    <g opacity={opacity}>
      {flash > 0.01 && (
        <rect x={x - 14 * flash} y={yy - 14 * flash} width={w + 28 * flash} height={h + 28 * flash} rx={16} fill="none" stroke={rgba('#d8ebff', 0.7 * (1 - flash))} strokeWidth={5} />
      )}
      <g opacity={bodyOp}>
        <rect x={x} y={yy + 7} width={w} height={h} rx={12} fill={mix(TILE, NAVY, 0.55)} />
        <rect x={x} y={yy} width={w} height={h} rx={12} fill={`url(#${UID}-tile)`} />
        <rect x={x + 4} y={yy + 2} width={w - 8} height={3} rx={1.5} fill="rgba(255,255,255,0.5)" />
      </g>
      {titleOp > 0.01 && (
        <text x={x + 18} y={yy + head / 2 + 1} fontSize={size} fontWeight={800} fontFamily={ui} fill={NAVY} dominantBaseline="middle" opacity={titleOp}>
          {title}
        </text>
      )}
      {rows.map((r, k) => {
        const op = r.op ?? 1;
        if (op <= 0.01) return null;
        const ry = yy + head + k * rowH;
        const col = r.color ?? NAVY;
        const slot = r.slot ?? 0;
        return (
          <g key={k}>
            {slot > 0.01 && (
              <rect x={x + 12} y={ry + 3} width={w - 24} height={rowH - 6} rx={6} fill={rgba(NAVY, 0.6 * slot)} stroke={BAD} strokeWidth={3} strokeDasharray="9 6" opacity={slot} />
            )}
            <g opacity={op}>
              <rect x={x + 12} y={ry + 3} width={w - 24} height={rowH - 6} rx={6} fill={r.color ? rgba(r.color, 0.32) : 'rgba(255,255,255,0.22)'} />
              <text x={x + 28} y={ry + rowH / 2 + 1} fontSize={size} fontWeight={800} fontFamily={ui} fill={r.color ? mix(r.color, NAVY, 0.45) : col} dominantBaseline="middle">
                {r.text}
              </text>
              {[0, 1, 2].map((j) => (
                <rect key={j} x={x + 70 + j * ((w - 110) / 3)} y={ry + rowH / 2 - 3} width={(w - 130) / 3 - 10 * ((k + j) % 3)} height={6} rx={3} fill={NAVY} opacity={0.25} />
              ))}
              {(r.strike ?? 0) > 0.01 && (
                <line x1={x + 18} x2={x + 18 + (w - 36) * (r.strike ?? 0)} y1={ry + rowH / 2} y2={ry + rowH / 2} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
              )}
            </g>
            {(r.note ?? 0) > 0.01 && (
              <text x={x + w / 2} y={ry + rowH / 2 + 1} fontSize={24} fontWeight={800} fontFamily={ui} fill={BAD} textAnchor="middle" dominantBaseline="middle" opacity={r.note}>
                A's append: gone
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** A tick box, for "transactions". */
function TickBox({ x, y, s, slash }: { x: number; y: number; s: number; slash: number }) {
  if (s <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-34} y={-30} width={68} height={68} rx={10} fill={mix(SOFT, NAVY, 0.25)} />
      <path d="M -18 4 L -4 18 L 20 -12" fill="none" stroke={NAVY} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      {slash > 0.01 && <SlashRing p={slash} r={64} cy={4} />}
    </g>
  );
}

function Gauge({ x, y, r, p, op }: { x: number; y: number; r: number; p: number; op: number }) {
  if (op <= 0.01) return null;
  const MARK = 0.72;
  const pt = (u: number, rr: number) => [x - Math.cos(Math.PI * u) * rr, y - Math.sin(Math.PI * u) * rr] as const;
  const ticks = Array.from({ length: 11 }, (_, i) => i / 10);
  const [nx, ny] = pt(MARK * p, r - 16);
  const [m1x, m1y] = pt(MARK, r + 4);
  const [m2x, m2y] = pt(MARK, r - 26);
  const [ax, ay] = pt(MARK, r);
  return (
    <g opacity={op}>
      <path d={`M ${x - r} ${y} A ${r} ${r} 0 0 1 ${x + r} ${y}`} fill="none" stroke={rgba(SOFT, 0.35)} strokeWidth={14} strokeLinecap="round" />
      <path d={`M ${x - r} ${y} A ${r} ${r} 0 0 1 ${ax} ${ay}`} fill="none" stroke={WRITER} strokeWidth={14} strokeLinecap="round" opacity={0.9} />
      {ticks.map((u) => {
        const [a, b] = pt(u, r - 12);
        const [c, d] = pt(u, r - 22);
        return <line key={u} x1={a} y1={b} x2={c} y2={d} stroke={rgba(SOFT, 0.5)} strokeWidth={2} />;
      })}
      <line x1={m1x} y1={m1y} x2={m2x} y2={m2y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <line x1={x} y1={y} x2={nx} y2={ny} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={10} fill={INK} />
    </g>
  );
}

// ── the picture ────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  const camX = lerp(560, 640, win(T, tL4 + 0.1, 1.6, ease.move));
  const sheen = ((T / 7) % 1.4) / 1.4 * 1.2 - 0.1;
  const bucketOp = win(T, 0, 0.45);

  // ── line 0: three records, no locks, no transactions ──
  const signsOut = win(T, voice.end(0) + 2.0, 0.5, ease.move);
  const firstDrop = tDrop.map((t) => clamp01((T - t) / 0.5));
  const merge = win(T, tOne, 0.9, ease.move);
  const t3Lift = win(T, tOne, 0.8, ease.move);
  const t3Drop = win(T, tRewrite, 0.6, ease.move);
  const t3Land = tRewrite + 0.6;

  // ── the file and its rows ──
  const fileOn = merge;
  const copyAOut = win(T, tRead, 0.9, ease.move);
  const copyBOut = win(T, tRead + 0.15, 0.9, ease.move);
  const aRow = win(T, voice.on(2, 'object') - 0.1, 0.4);
  const bRow = win(T, voice.on(2, 'object') + 0.3, 0.4);
  const copyAIn = win(T, tWriteBack, 0.7, ease.move);
  const aLanded = T >= tWriteBack + 0.7;
  const copyBIn = win(T, tSecond, 0.7, ease.move);
  const bLanded = T >= tSecond + 0.7;
  const aStrike = win(T, tSecond + 0.8, 0.5, ease.draw);
  const aFade = win(T, tSecond + 1.6, 0.8, ease.move);
  const goneNote = win(T, tGone, 0.4);
  const l2Out = win(T, tL3 + 0.5, 0.6, ease.move);

  // line 3: the tag, a matching write
  const tagIn = win(T, tTag, 0.5, ease.pop);
  const wIn = win(T, tAccept, 0.8, ease.move);
  const cmp = win(T, tOnlyIf, 0.7, ease.move);
  const cmpBack = win(T, tL4 - 0.9, 0.6, ease.move);
  const okTick = span(T, tMatchTag, tL4 - 0.9, 0.5, 0.4);
  const wWrite = win(T, tL4 - 0.4, 0.7, ease.move);
  const wGone = win(T, tL4 + 0.4, 0.7, ease.move);
  const tagFlip = win(T, tL4 + 0.3, 0.5, ease.move);

  // line 4: the split
  const bulkGlow = span(T, tBulk, tSplit, 0.4, 0.4);
  const split = win(T, tSplit, 1.0, ease.move);
  const splitDone = T >= tSplit + 1.0;
  const braces = span(T, tSplit + 1.0, tL5 + 0.3, 0.5, 0.5);
  const bulkLabel = span(T, tBulk, tL5 + 0.3, 0.5, 0.5);
  const idea = blip(T, tIdea, 0.9);

  // line 5: fragments land, a hand bounces off, the rate cap
  const stampAt = (i: number) => tLand + (i % 3) * 0.14 + (i >= 3 ? 0.95 : 0) + 0.45;
  const fragLabel = span(T, tOnce, tL6 + 0.7, 0.5, 0.5);
  const poke = (() => {
    const u = (T - tNever) / 0.9;
    if (u <= 0 || u >= 1) return 0;
    return u < 0.4 ? ease.move(u / 0.4) : 1 - ease.move((u - 0.4) / 0.6);
  })();
  const pokeCross = span(T, tNever + 0.3, tNever + 1.5, 0.15, 0.5);
  const gauge = span(T, tRate, tL6 + 2.2, 0.5, 0.6);
  const needle = ease.pop(clamp01((T - tRate - 0.1) / 0.9));

  // line 6: the manifest
  const rowsIn = win(T, tList, 0.9);
  const wires = span(T, tWhich, tL7 + 0.4, 1.3, 0.6);
  const sweep = clamp01((T - tOrder) / 1.4);
  const ranges = clamp01((T - tOffsets) / 1.1);
  const listLabel = span(T, tManifest, tKey, 0.5, 0.5);

  // line 7: one tile swells; the fixed key; forward
  const swell = Math.min(win(T, tParquet, 0.8, ease.move), 1 - win(T, tKey - 1.6, 0.8, ease.move));
  const nameOp = span(T, tParquet + 0.5, tKey - 1.8, 0.4, 0.3);
  const digitsLit = win(T, tNamed, 0.4);
  const keyType = clamp01((T - tKey) / 0.7);
  const keySwell = Math.min(win(T, tKey, 0.5, ease.move), 1 - win(T, tKey + 2.0, 0.7, ease.move));
  const fwdGlow = span(T, tForward, tForward + 3.0, 0.5, 0.8);
  const fwdLabel = span(T, tForward, voice.at(8) + 1.9, 0.5, 0.5);

  // line 8: writer appends, reader scans
  const wDown = win(T, tAppends, 0.8, ease.move);
  const wUp = win(T, tFollows - 0.5, 0.8, ease.move);
  const t6Dash = win(T, tAppends + 0.8, 0.5);
  const reader = span(T, tScans, tL9 + 0.4, 0.5, 0.6);
  const nobody = span(T, tNeither, tFollows + 2.2, 0.5, 0.5);
  const vWires = span(T, tFollows, tL9 + 0.4, 1.2, 0.6);
  const lift = clamp01((T - tStraight) / 1.4);

  // line 9: the shape
  const mountainGlow = span(T, tMountain, tTiny + 0.4, 0.6, 1.0);
  const mountainLabel = span(T, tMountain, tTiny - 0.1, 0.5, 0.5);
  const tinyGlow = span(T, tTiny, tCond + 2.0, 0.6, 1.0);
  const tinyLabel = win(T, tTiny, 0.5);
  const condFlip = win(T, tCond, 0.6, ease.move);
  const row6 = win(T, tCond + 0.2, 0.6, ease.move);
  const t6Solid = win(T, tCond + 0.6, 0.6, ease.move);

  // ── assemble the file's rows ──
  const fileRows: FileRow[] = [];
  const fileRowsOp = 1 - win(T, tSplit, 0.4);
  if (merge > 0.98) {
    fileRows.push({ text: '1', op: fileRowsOp }, { text: '2', op: fileRowsOp });
    if (T >= t3Land) fileRows.push({ text: '3', op: fileRowsOp });
    if (aLanded && !bLanded) fileRows.push({ text: 'A', color: WRITER, op: fileRowsOp });
    if (bLanded) {
      fileRows.push({ text: 'B', color: WRITER2, op: fileRowsOp });
      if (l2Out < 1) fileRows.push({ text: 'A', color: WRITER, op: (1 - aFade) * (1 - l2Out), strike: aStrike, slot: aFade * (1 - l2Out), note: goneNote * (1 - l2Out) });
      else if (wWrite >= 1) fileRows.push({ text: 'C', color: WRITER, op: fileRowsOp });
    }
  }
  const fileMin = wWrite >= 1 ? 5 : bLanded ? lerp(5, 4, l2Out) : 4;
  const fileFlash = Math.max(clamp01((T - t3Land) / 0.8) * (T < t3Land + 0.8 ? 1 : 0), aLanded && T < tWriteBack + 1.5 ? clamp01((T - tWriteBack - 0.7) / 0.8) : 0, bLanded && T < tSecond + 1.5 ? clamp01((T - tSecond - 0.7) / 0.8) : 0, T > tL4 + 0.3 && T < tL4 + 1.1 ? clamp01((T - tL4 - 0.3) / 0.8) : 0);
  const fileH = FILE.head + fileMin * FILE.rowH + 10;
  const fileLift = 10 * (blip(T, t3Land - 0.1, 0.6) + blip(T, tWriteBack + 0.6, 0.6) + blip(T, tSecond + 0.6, 0.6));

  // the stored tag: on the file's corner, then on the card's
  const cardFlyX = lerp(FILE.x, CARD_X, split);
  const cardFlyY = lerp(FILE.y, CARD_Y, split);
  const cardFlyW = lerp(FILE.w, CARD_W, split);
  const tagHome = { x: lerp(FILE.x + FILE.w - 10, CARD_X + CARD_W - 40, split), y: lerp(FILE.y + 6, CARD_Y - 24, split) };
  const tagCmp = { x: 650, y: 190 };
  const tagPos = {
    x: lerp(lerp(tagHome.x, tagCmp.x, cmp), tagHome.x, cmpBack),
    y: lerp(lerp(tagHome.y, tagCmp.y, cmp), tagHome.y, cmpBack),
  };
  const tagNoteX = lerp(FILE.x + FILE.w - 10, CARD_X - 75, split);
  const tagNoteY = lerp(FILE.y - 105, CARD_Y + 22, split);

  // the writer's copy in line 3
  const wCopy = { x: lerp(-260, 20, wIn), y: 150, w: 190 };
  const wCopyIn = lerpRect({ x: wCopy.x, y: wCopy.y, w: wCopy.w, h: 150 }, { x: FILE.x, y: FILE.y, w: FILE.w, h: fileH }, wWrite);
  const wTagHome = { x: wCopyIn.x + wCopyIn.w - 14, y: wCopyIn.y + 6 };
  const wTagCmp = { x: 490, y: 190 };
  const wTag = {
    x: lerp(lerp(wTagHome.x, wTagCmp.x, cmp), wTagHome.x, cmpBack),
    y: lerp(lerp(wTagHome.y, wTagCmp.y, cmp), wTagHome.y, cmpBack),
  };

  // card rows
  const nRows = 6;
  const cardRows: CardRow[] = [];
  for (let i = 0; i < nRows; i++) {
    const sw = clamp01(1 - Math.abs(sweep * (nRows + 1) - i - 0.5));
    const hiV = i >= 2 && i <= 4 ? vWires : 0;
    cardRows.push({
      a: `#${i}`,
      b: RANGES[i],
      op: stag(rowsIn, i, nRows, 2),
      bOp: stag(ranges, i, nRows, 2) * (1 - win(T, voice.at(8), 0.6)),
      hi: Math.max(sw * (sweep < 1 ? 1 : 0), hiV),
      hiColor: hiV > sw ? READER : AMBER_LIT,
    });
  }
  cardRows.push({ a: '#6', op: row6, hi: blip(T, tCond + 0.3, 1.4) });
  const keyTitle = 'manifest/MANIFEST'.slice(0, Math.round(17 * keyType));

  // tile glow from the order sweep
  const tileSweep = (i: number) => (sweep > 0 && sweep < 1 ? clamp01(1 - Math.abs(sweep * (nRows + 1) - i - 0.5)) : 0);

  // ── draw ──
  const tilesVisible = T >= tSplit;
  const dropY = (u: number) => lerp(-160, FIRST[0].y, u * u);

  const tiles = (front: boolean) =>
    [0, 1, 2, 3, 4, 5, 6].map((i) => {
          if (i < 6 && !splitDone) return null;
          if (i === 6 && wDown <= 0) return null;
          if (i === 6) {
            if (front) return null;
            const carried = 1 - t6Dash;
            const tipY = lerp(-260, TY - 6, wDown);
            return (
              <Tile key={i} x={tileX(6)} y={tipY + 6} w={TW} h={TH} uid={UID} label="#6" seed={6} dashed={1 - Math.max(carried, t6Solid)} glow={mountainGlow} />
            );
          }
          const stamp = win(T, stampAt(i), 0.35, ease.pop);
          const sw = swell;
          let x = tileX(i);
          let y = TY;
          let w = TW;
          let h = TH;
          if (i === 5 && sw > 0) {
            x = lerp(x, BIG.x, sw);
            y = lerp(y, BIG.y, sw);
            w = lerp(w, BIG.w, sw);
            h = lerp(h, BIG.h, sw);
          }
          const glow = Math.max(mountainGlow, blip(T, stampAt(i) - 0.05, 0.6), tileSweep(i) * 0.9, i >= 2 && i <= 4 ? vWires * 0.6 : 0);
          if (front !== (i === 5 && sw > 0)) return null;
          return (
            <g key={i}>
              <Tile x={x} y={y} w={w} h={h} uid={UID} label={stamp > 0.01 ? `#${i}` : undefined} labelOpacity={stamp} size={lerp(26, 34, i === 5 ? sw : 0)} seed={i} glow={glow} marks={i === 5 && sw > 0.2 ? 0 : 5} />
              {i === 5 && nameOp > 0.01 && (
                <g opacity={nameOp}>
                  <rect x={NAME_X + 14 * CW - 6} y={150 + 106 - 22} width={16 * CW + 12} height={44} rx={8} fill={NAVY} opacity={digitsLit} />
                  <text y={150 + 106} fontSize={28} fontFamily={mono} fontWeight={700} dominantBaseline="middle" fill={NAVY}>
                    <tspan x={NAME_X} textLength={14 * CW} lengthAdjust="spacingAndGlyphs">FragmentSeqNo=</tspan>
                    <tspan x={NAME_X + 14 * CW} textLength={16 * CW} lengthAdjust="spacingAndGlyphs" fill={mix(NAVY, AMBER_LIT, digitsLit)}>0000000000000005</tspan>
                    <tspan x={NAME_X + 30 * CW} textLength={8 * CW} lengthAdjust="spacingAndGlyphs">.parquet</tspan>
                  </text>
                  <text x={BIG.x + BIG.w / 2} y={150 + 180} fontSize={24} fontFamily={ui} fontWeight={600} textAnchor="middle" dominantBaseline="middle" fill={NAVY}>
                    parquet = a common file format for tables
                  </text>
                </g>
              )}
            </g>
          );
    });
  const copies =
        [2, 3, 4].map((i, j) => {
          const u = clamp01(lift * 1.3 - j * 0.12);
          if (u <= 0 || u >= 1) return null;
          const up = ease.move(clamp01(u / 0.45));
          const fly = ease.move(clamp01((u - 0.45) / 0.55));
          const x0 = tileX(i);
          const y0 = lerp(TY, 250, up);
          const x = lerp(x0, 1115 - TW / 2, fly);
          const y = lerp(y0, 462 - TH / 2, fly);
          const k = lerp(1, 0.2, fly);
          return (
            <g key={i} transform={`translate(${x + TW / 2} ${y + TH / 2}) scale(${k}) translate(${-TW / 2} ${-TH / 2})`} opacity={1 - clamp01((u - 0.85) / 0.15)}>
              <rect x={-4} y={-4} width={TW + 8} height={TH + 8} rx={12} fill="none" stroke={READER} strokeWidth={3} />
              <Tile x={0} y={0} w={TW} h={TH} uid={UID} label={`#${i}`} seed={i} />
            </g>
          );
        });

  return (
    <Camera x={camX} y={360} k={1}>
      <CastDefs uid={UID} />
      <BucketBack g={G} uid={UID} opacity={bucketOp} />

      {/* line 0: the first three records */}
      {[0, 1, 2].map((k) => {
        const f = firstDrop[k];
        if (f <= 0) return null;
        if (k < 2 && merge >= 0.999) return null;
        if (k === 2 && T >= t3Land) return null;
        const base = { ...FIRST[k], y: dropY(f) };
        let r: Rect = base;
        if (k < 2) r = lerpRect(base, fileRowRect(k), merge);
        else {
          const up = { ...base, x: lerp(base.x, 700, t3Lift), y: lerp(base.y, 170, t3Lift) };
          r = lerpRect(up, fileRowRect(2), t3Drop);
        }
        const sq = f >= 1 ? 1 - 0.08 * blip(T, tDrop[k] + 0.5, 0.3) : 1;
        return (
          <g key={k}>
            <Tile x={r.x} y={r.y + r.h * (1 - sq)} w={r.w} h={r.h * sq} uid={UID} label={`${k + 1}`} size={lerp(40, 26, k < 2 ? merge : t3Drop)} marks={4} seed={k} />
          </g>
        );
      })}

      {/* the file */}
      {bulkGlow > 0.01 && <rect x={FILE.x - 16} y={FILE.y - 16} width={FILE.w + 32} height={fileH + 32} rx={22} fill={rgba('#a8cdf0', 0.3 * bulkGlow)} />}
      {fileOn > 0.01 && T < tSplit + 0.4 && (
        <LogFile
          x={FILE.x}
          y={FILE.y}
          w={FILE.w}
          head={FILE.head}
          rowH={FILE.rowH}
          rows={fileRows}
          minRows={fileMin}
          size={26}
          opacity={fileOn}
          flash={fileFlash}
          lift={fileLift}
          titleOp={T >= tSplit ? 0 : merge}
          bodyOp={T >= tSplit ? 0 : 1}
        />
      )}
      {/* the split: header becomes the card, body becomes tiles */}
      {T >= tSplit && T < tSplit + 1.3 &&
        [0, 1, 2, 3, 4, 5].map((k) => {
          const u = clamp01((split * 1.15 - k * 0.03));
          const from: Rect = { x: FILE.x + k * (FILE.w / 6), y: FILE.y + FILE.head, w: FILE.w / 6, h: fileH - FILE.head };
          const to: Rect = { x: tileX(k), y: TY, w: TW, h: TH };
          const r = lerpRect(from, to, ease.move(clamp01(u)));
          return <Tile key={k} x={r.x} y={r.y} w={r.w} h={r.h} uid={UID} marks={0} opacity={1 - clamp01((T - tSplit - 1.0) / 0.3)} />;
        })}

      {/* the fragments */}
      {tilesVisible && tiles(false)}
      <BucketFront g={G} uid={UID} opacity={bucketOp} sheen={sheen} lit={blip(T, tBucket, 1.2)} />
      {tilesVisible && tiles(true)}
      {copies}


      {/* the card's wires */}
      {wires > 0.01 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const y0 = cardRowY(CARD_Y, i);
          const L = wireLength(CARD_X, y0, tileCX(i), TY);
          const p = stag(wires, i, 6, 2.5);
          return (
            <path key={i} d={wirePath(CARD_X, y0, tileCX(i), TY - 4)} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray={`${L * p} ${L}`} opacity={Math.min(1, wires * 3)} />
          );
        })}
      {vWires > 0.01 &&
        [2, 3, 4].map((i, j) => {
          const y0 = cardRowY(CARD_Y, i);
          const L = wireLength(CARD_X, y0, tileCX(i), TY);
          const p = stag(vWires, j, 3, 2);
          return (
            <path key={i} d={wirePath(CARD_X, y0, tileCX(i), TY - 4)} fill="none" stroke={READER} strokeWidth={4} strokeDasharray={`${L * p} ${L}`} opacity={Math.min(1, vWires * 3)} />
          );
        })}

      {/* the card */}
      {T >= tSplit && (
        <g transform={keySwell > 0 ? `translate(${CARD_X + CARD_W} ${CARD_Y}) scale(${1 + 0.1 * keySwell}) translate(${-CARD_X - CARD_W} ${-CARD_Y})` : undefined}>
          <Card
            x={cardFlyX}
            y={cardFlyY}
            w={cardFlyW}
            rows={splitDone ? cardRows : []}
            uid={UID}
            title={keyType > 0 ? keyTitle : ''}
            glow={Math.max(fwdGlow, tinyGlow, idea * 0.8, blip(T, tCond + 0.1, 1.6))}
          />
        </g>
      )}
      {/* the file's header while it rises */}
      {T >= tSplit && T < tSplit + 0.4 && (
        <rect x={cardFlyX} y={cardFlyY} width={cardFlyW} height={FILE.head} rx={12} fill={`url(#${UID}-tile)`} opacity={1 - clamp01((T - tSplit) / 0.4)} />
      )}

      {/* the stored version tag */}
      <Ticket x={tagPos.x} y={tagPos.y} from={T < tL9 ? 'v5' : 'v6'} to={T < tL9 ? 'v6' : 'v7'} flip={T < tL9 ? tagFlip : condFlip} uid={UID} opacity={tagIn} glow={okTick + idea * 0.6 + blip(T, tCond, 1.2)} />
      <Example x={tagNoteX} y={tagNoteY} opacity={tagIn} />
      <Txt x={FILE.x + FILE.w - 10} y={FILE.y - 48} size={28} color={TAG} opacity={span(T, tTag, tL4 + 0.3, 0.5, 0.5)}>
        version tag
      </Txt>

      {/* line 3: a writer whose copy carries the same tag */}
      {wIn > 0.01 && wGone < 1 && (
        <g opacity={1 - wGone}>
          {wWrite < 0.99 && (
            <LogFile x={wCopyIn.x} y={wCopyIn.y} w={wCopyIn.w} head={lerp(COPY_HEAD, FILE.head, wWrite)} rowH={lerp(COPY_ROWH, FILE.rowH, wWrite)} rows={[{ text: '1' }, { text: '2' }, { text: '3' }, { text: 'B', color: WRITER2 }, { text: 'C', color: WRITER }]} minRows={5} size={lerp(22, 26, wWrite)} title="copy" opacity={1 - clamp01((wWrite - 0.8) / 0.2)} />
          )}
          <Writer x={wCopyIn.x - 4} y={wCopyIn.y + lerp(100, fileH / 2, wWrite)} color={WRITER} />
          <Ticket x={wTag.x} y={wTag.y} from="v5" uid={UID} opacity={1 - clamp01((wWrite - 0.7) / 0.3)} />
        </g>
      )}
      {cmp > 0.01 && (
        <g opacity={1 - cmpBack}>
          <Tick x={570} y={192} r={26} p={okTick} />
          <Txt x={570} y={118} size={30} opacity={cmp}>
            accept only if the tag matches
          </Txt>
        </g>
      )}

      {/* line 0: no locks, no transactions */}
      <Txt x={560} y={240} size={30} opacity={win(T, tBucket, 0.5) * (1 - signsOut)}>
        a bucket: files in, files out
      </Txt>
      {signsOut < 1 && (
        <g opacity={1 - signsOut}>
          <Padlock x={410} y={104} s={ease.pop(clamp01((T - tLocks) / 0.45))} slash={win(T, tLocks + 0.2, 0.5)} />
          <Txt x={410} y={196} size={30} color={BAD} opacity={win(T, tLocks, 0.4)}>
            no locks
          </Txt>
          <TickBox x={710} y={104} s={ease.pop(clamp01((T - tTrans) / 0.45))} slash={win(T, tTrans + 0.2, 0.5)} />
          <Txt x={710} y={196} size={30} color={BAD} opacity={win(T, tTrans, 0.4)}>
            no transactions
          </Txt>
        </g>
      )}
      <Txt x={560} y={232} size={28} opacity={span(T, tRewrite + 0.6, tRead - 0.3, 0.5, 0.4)}>
        one file, rewritten each time
      </Txt>

      {/* lines 1–2: two writers, two copies */}
      {T >= tTwo && l2Out < 1 && (() => {
        const inA = win(T, tTwo, 0.8, ease.move);
        const inB = win(T, tTwo + 0.1, 0.8, ease.move);
        const aRect = lerpRect({ x: FILE.x, y: FILE.y, w: FILE.w, h: fileH }, { x: COPY_A.x, y: COPY_A.y, w: COPY_A.w, h: 0 }, copyAOut);
        const bRect = lerpRect({ x: FILE.x, y: FILE.y, w: FILE.w, h: fileH }, { x: COPY_B.x, y: COPY_B.y, w: COPY_B.w, h: 0 }, copyBOut);
        const aBack = lerpRect(aRect, { x: FILE.x, y: FILE.y, w: FILE.w, h: 0 }, copyAIn);
        const bBack = lerpRect(bRect, { x: FILE.x, y: FILE.y, w: FILE.w, h: 0 }, copyBIn);
        const rowHa = lerp(FILE.rowH, COPY_ROWH, copyAOut * (1 - copyAIn));
        const headA = lerp(FILE.head, COPY_HEAD, copyAOut * (1 - copyAIn));
        const rowHb = lerp(FILE.rowH, COPY_ROWH, copyBOut * (1 - copyBIn));
        const headB = lerp(FILE.head, COPY_HEAD, copyBOut * (1 - copyBIn));
        const base: FileRow[] = [{ text: '1' }, { text: '2' }, { text: '3' }];
        const aTipX = lerp(-220, 215, inA);
        const bTipX = lerp(1360, 905, inB);
        return (
          <g opacity={1 - l2Out}>
            {copyAOut > 0.01 && !aLanded && (
              <LogFile x={aBack.x} y={aBack.y} w={aBack.w} head={headA} rowH={rowHa} rows={[...base, { text: 'A', color: WRITER, op: aRow }]} minRows={4} size={lerp(26, 22, copyAOut * (1 - copyAIn))} title="copy" opacity={Math.min(1, copyAOut * 3)} />
            )}
            {copyBOut > 0.01 && !bLanded && (
              <LogFile x={bBack.x} y={bBack.y} w={bBack.w} head={headB} rowH={rowHb} rows={[...base, { text: 'B', color: WRITER2, op: bRow }]} minRows={4} size={lerp(26, 22, copyBOut * (1 - copyBIn))} title="copy" opacity={Math.min(1, copyBOut * 3)} />
            )}
            <Writer x={lerp(aTipX, aBack.x - 4, copyAOut)} y={lerp(lerp(250, COPY_A.y + 83, copyAOut), FILE.y + fileH / 2, copyAIn)} color={WRITER} angle={18 * (1 - copyAOut)} />
            <Writer x={lerp(bTipX, bBack.x + bBack.w + 4, copyBOut)} y={lerp(lerp(250, COPY_B.y + 83, copyBOut), FILE.y + fileH / 2, copyBIn)} color={WRITER2} dir={-1} angle={-18 * (1 - copyBOut)} />
            <Txt x={lerp(90, 175, copyAOut)} y={lerp(150, 92, copyAOut)} size={30} color={WRITER} opacity={inA}>
              writer A
            </Txt>
            <Txt x={lerp(1030, 945, copyBOut)} y={lerp(150, 92, copyBOut)} size={30} color={WRITER2} opacity={inB}>
              writer B
            </Txt>
            <Example x={560} y={232} opacity={win(T, tRead, 0.5)} />
          </g>
        );
      })()}

      {/* line 4: two braces */}
      {braces > 0.01 && (
        <g opacity={braces}>
          <path d={braceH(TX0, tileX(5) + TW, 384)} fill="none" stroke={TILE} strokeWidth={3 + 2 * idea} />
          <Txt x={CARD_X + CARD_W / 2} y={CARD_Y + 96} size={28 + 4 * idea} color={AMBER_LIT}>
            one tiny record
          </Txt>
        </g>
      )}

      <Txt x={560} y={lerp(228, 352, split)} size={30 + 4 * idea} color={mix(TILE, '#ffffff', 0.25)} opacity={bulkLabel}>
        bulk data
      </Txt>

      {/* line 5: writers drop records in, one pokes and bounces */}
      {T > tLand && T < tWithout + 2 &&
        [0, 1, 2].map((j) => {
          const a1 = stampAt(j) - 0.45;
          const a2 = stampAt(j + 3) - 0.45;
          const leave = win(T, tWithout + j * 0.3, 0.7, ease.move);
          const first = win(T, a1, 0.45, ease.move);
          const second = win(T, a2 - 0.1, 0.45, ease.move);
          const x = lerp(tileCX(j), tileCX(j + 3), second);
          const hop = Math.sin(Math.PI * second) * 50;
          const bob = Math.sin((T - j * 0.7) * 3.1) * 7 * win(T, a2 + 0.5, 0.5);
          const pk = j === 1 ? poke * 22 : 0;
          const tipY = lerp(-60, TY - 12, first) - hop + bob + pk - leave * 520;
          return <Writer key={j} x={x} y={tipY} angle={90} scale={0.78} />;
        })}
      <Cross x={tileCX(4)} y={TY - 40} r={30} p={pokeCross} opacity={pokeCross} />
      <Txt x={560} y={108} size={30} opacity={fragLabel}>
        fragment = a file written once
      </Txt>
      <Gauge x={390} y={266} r={88} p={needle} op={gauge} />
      <Txt x={520} y={186} size={24} color={DIM} anchor="start" opacity={gauge}>
        default cap
      </Txt>
      <Txt x={520} y={232} size={64} weight={800} color={INK} anchor="start" opacity={gauge}>
        2,000
      </Txt>
      <Txt x={520} y={280} size={26} anchor="start" opacity={gauge}>
        operations a second
      </Txt>

      {/* line 6: the list */}
      {listLabel > 0.01 && (
        <text textAnchor="middle" fontFamily={ui} fontWeight={600} fontSize={28} opacity={listLabel} dominantBaseline="middle">
          <tspan x={CARD_X + CARD_W / 2} y={CARD_Y + 306} fontSize={30} fill={AMBER_LIT}>manifest</tspan>
          <tspan x={CARD_X + CARD_W / 2} y={CARD_Y + 342} fontSize={28} fill={INK}>= the list</tspan>
        </text>
      )}

      {/* line 7: forward */}
      <Txt x={CARD_X - 30} y={CARD_Y + 90} size={28} anchor="end" color={AMBER_LIT} opacity={fwdLabel}>
        the only object that moves the log forward
      </Txt>

      {/* line 8: writer adds, reader reads */}
      {wDown > 0.01 && wUp < 1 && (
        <g>
          <Writer x={tileCX(6)} y={lerp(-260, TY - 6, wDown) - (T > tAppends + 0.8 ? 26 * win(T, tAppends + 0.8, 0.4) + Math.sin((T - tAppends) * 3) * 6 : 0) - wUp * 560} angle={90} scale={0.85} />
          <Txt x={tileCX(6) - 60} y={250} size={28} color={WRITER} anchor="end" opacity={span(T, tAppends + 0.3, tNeither - 0.5, 0.4, 0.4)}>
            writer adds
          </Txt>
        </g>
      )}
      <Eye id={`${UID}-eye`} x={1115} y={462} look={lerp(-0.7, -0.2, (Math.sin(T * 1.7) + 1) / 2)} lookY={-0.8 + 0.3 * Math.sin(T * 2.3)} opacity={reader} open={1 - blip(T, tFollows - 0.6, 0.25)} />
      <Txt x={1115} y={392} size={28} color={READER} opacity={reader}>
        reader reads
      </Txt>
      <Txt x={500} y={110} size={34} weight={700} opacity={nobody}>
        nobody waits
      </Txt>

      {/* line 9: the shape */}
      <Txt x={(TX0 + tileX(6) + TW) / 2} y={352} size={30} color={mix(TILE, '#ffffff', 0.3)} opacity={mountainLabel}>
        a mountain of files nobody edits
      </Txt>
      <Txt x={CARD_X - 30} y={CARD_Y + 130} size={28} anchor="end" color={AMBER_LIT} opacity={tinyLabel}>
        one tiny record that says which count
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
