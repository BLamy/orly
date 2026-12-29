// WAL on S3, chapter 3: a long bucket holds the row of fragments; readers pin it with cursor files, the earliest pin
// sets the cutoff, and garbage collection plans, unlists, waits and only then deletes, while one collector holds the blade.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER_LIT,
  BAD,
  Badge,
  BucketBack,
  BucketFront,
  Card,
  CastDefs,
  CHECKSUM,
  Cross,
  DIM,
  Eye,
  GOOD,
  INK,
  NAVY,
  Pin,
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
const UID = 'wal-on-s3-3';
const D = voice.duration;
const WARM = '#f59e0b';
const GREY = '#9aa4b5';

// ── the words ──────────────────────────────────────────────────────────────
const tGrows = voice.on(0, 'grows');
const tRent = voice.on(0, 'storage rent');
const tL1 = voice.at(1);
const tNotWriter = voice.on(1, 'Not the writer');
const tMoved = voice.on(1, 'moved on');
const tReaders = voice.on(1, 'the readers');
const tDisagree = voice.on(1, 'readers disagree');
const tL2 = voice.at(2);
const tCursor = voice.on(2, 'cursor');
const tPosition = voice.on(2, 'position');
const tStamp = voice.on(2, 'timestamp');
const tName = voice.on(2, 'name');
const tPins = voice.on(2, 'pins');
const tL3 = voice.at(3);
const tOwn = voice.on(3, 'their own files');
const tFight = voice.on(3, 'fighting');
const tL4 = voice.at(4);
const tEarliest = voice.on(4, 'earliest pin');
const tOlder = voice.on(4, 'Anything strictly older');
const tNewer = voice.on(4, 'anything newer');
const tL5 = voice.at(5);
const tSnap = voice.on(5, 'records which snapshots');
const tFrags = voice.on(5, 'which fragments');
const tSum = voice.on(5, 'the checksum');
const tCrash = voice.on(6, 'Crash here');
const tNote = voice.on(6, 'a note');
const tL7 = voice.at(7);
const tHands = voice.on(7, 'hands the work');
const tProto = voice.on(7, 'ordinary append protocol');
const tNoLonger = voice.on(7, 'no longer references');
const tL8 = voice.at(8);
const tWaits = voice.on(8, 'phase three waits');
const tHolding = voice.on(8, 'a reader is still');
const tFinish = voice.on(8, 'allowed to finish');
const tL9 = voice.at(9);
const tDeletes = voice.on(9, 'deletes go out');
const tOrphans = voice.on(9, 'orphans');
const tGrace = voice.on(9, 'older than a grace period');
const tL10 = voice.at(10);
const tOne = voice.on(10, 'exactly one service');
const tOthers = voice.on(10, 'Every other');
const tL11 = voice.at(11);
const tStalls = voice.on(11, 'A reader that stalls');
const tInterval = voice.on(11, 'collection interval');
const tFails = voice.on(11, 'fails');
const tWriterStall = voice.on(11, 'A writer stalled');
const tSplit = voice.on(11, 'split the log');
const tDetect = voice.on(11, 'checksums detect');

// ── geometry ───────────────────────────────────────────────────────────────
const G: BucketGeo = { cx: 640, rimY: 420, rx: 598, ry: 22, depth: 150, rb: 568 };
const TW = 72;
const TGAP = 10;
const TX0 = 72;
const TY = 440;
const TH = 120;
const tileX = (i: number) => TX0 + i * (TW + TGAP);
const tileCX = (i: number) => tileX(i) + TW / 2;
const posX = (p: number) => tileX(Math.floor(p / 10)) + ((p % 10) / 10) * TW;
const ROW_END = tileX(11) + TW;
const ORPHAN = [1070, 1152];

const CARD = { x: 984, y: 84, w: 252 };
const TAG = { x: CARD.x + CARD.w - 40, y: CARD.y - 24 };
const LAND = [0, 1, 2, 3].map((k) => tGrows + k * 0.62);
const GC = { x: 520, y: 92, w: 320 };
const COLLECTOR_TIP = { x: GC.x - 6, y: 170 };

// dust for deleted tiles
const rand = mulberry32(31);
const DUST = Array.from({ length: 26 }, () => ({ dx: rand() * TW, dy: rand() * TH, vx: (rand() - 0.5) * 60, vy: -40 - rand() * 90, r: 2 + rand() * 3.5 }));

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
function Chip({ x, y, text, op, color = INK }: { x: number; y: number; text: string; op: number; color?: string }) {
  if (op <= 0.01) return null;
  const w = text.length * 13.2 + 34;
  return (
    <g opacity={op}>
      <rect x={x} y={y - 22} width={w} height={44} rx={22} fill={rgba(NAVY, 0.9)} stroke={color} strokeWidth={2.5} />
      <text x={x + 17} y={y + 1} fontSize={24} fontWeight={700} fontFamily={ui} fill={color} dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

function Hourglass({ x, y, h, p, op, uid }: { x: number; y: number; h: number; p: number; op: number; uid: string }) {
  if (op <= 0.01) return null;
  const w = h * 0.62;
  const half = h / 2;
  const top = 1 - clamp01(p);
  const bot = clamp01(p);
  const sand = '#f3d28a';
  const neck = 6;
  return (
    <g opacity={op} transform={`translate(${x} ${y})`}>
      <clipPath id={`${uid}-hg-top`}>
        <path d={`M ${-w / 2 + 8} ${-half + 10} L ${w / 2 - 8} ${-half + 10} L ${neck} -4 L ${-neck} -4 Z`} />
      </clipPath>
      <clipPath id={`${uid}-hg-bot`}>
        <path d={`M ${-neck} 4 L ${neck} 4 L ${w / 2 - 8} ${half - 10} L ${-w / 2 + 8} ${half - 10} Z`} />
      </clipPath>
      <ellipse cx={0} cy={0} rx={w * 0.9} ry={half * 0.95} fill={rgba(sand, 0.05)} />
      <rect x={0 - neck} y={-4} width={neck * 2} height={8} fill={rgba(SOFT, 0.2)} />
      <rect x={-w / 2} y={-half + 10 + (half - 14) * (1 - top)} width={w} height={(half - 14) * top + 4} fill={sand} clipPath={`url(#${uid}-hg-top)`} />
      <rect x={-w / 2} y={half - 10 - (half - 14) * bot} width={w} height={(half - 14) * bot + 2} fill={sand} clipPath={`url(#${uid}-hg-bot)`} />
      {p > 0.01 && p < 0.99 && <line x1={0} y1={-4} x2={0} y2={half - 12 - (half - 14) * bot} stroke={sand} strokeWidth={3} />}
      <path d={`M ${-w / 2} ${-half + 10} L ${w / 2} ${-half + 10} L ${neck} 0 L ${w / 2} ${half - 10} L ${-w / 2} ${half - 10} L ${-neck} 0 Z`} fill={rgba('#cfe2f7', 0.06)} stroke={rgba('#cfe2f7', 0.7)} strokeWidth={3} strokeLinejoin="round" />
      <rect x={-w / 2 - 16} y={-half - 2} width={w + 32} height={14} rx={6} fill={mix(SOFT, NAVY, 0.3)} />
      <rect x={-w / 2 - 16} y={half - 12} width={w + 32} height={14} rx={6} fill={mix(SOFT, NAVY, 0.3)} />
    </g>
  );
}

function Blade({ x, y, op, glow }: { x: number; y: number; op: number; glow: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} transform={`translate(${x} ${y})`}>
      {glow > 0.01 && <ellipse cx={42} cy={0} rx={62} ry={26} fill={rgba('#e8f0ff', 0.25 * glow)} />}
      <rect x={-6} y={-8} width={22} height={16} rx={4} fill={mix(GREY, NAVY, 0.4)} />
      <path d="M 16 -12 L 92 -4 Q 100 0 92 4 L 16 12 Z" fill="#e3e9f3" stroke="#ffffff" strokeWidth={1.5} />
    </g>
  );
}

/** A small violet cursor file. */
function CursorCard({ x, y, rows, op, w = 240, title }: { x: number; y: number; rows: { text: string; op: number }[]; op: number; w?: number; title: string }) {
  if (op <= 0.01) return null;
  const h = 44 + rows.length * 34 + 10;
  return (
    <g opacity={op}>
      <rect x={x} y={y + 5} width={w} height={h} rx={12} fill="#120a26" />
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#22153f" stroke={READER} strokeWidth={3} />
      <text x={x + 16} y={y + 23} fontSize={22} fontWeight={700} fontFamily={ui} fill="#c9b8f5" dominantBaseline="middle">
        {title}
      </text>
      <line x1={x + 10} x2={x + w - 10} y1={y + 42} y2={y + 42} stroke={rgba(READER, 0.6)} strokeWidth={1.5} />
      {rows.map((r, i) =>
        r.op > 0.01 ? (
          <text key={i} x={x + 18} y={y + 44 + i * 34 + 18} fontSize={22} fontWeight={600} fontFamily={mono} fill="#e6dcff" dominantBaseline="middle" opacity={r.op}>
            {r.text}
          </text>
        ) : (
          <rect key={i} x={x + 18} y={y + 44 + i * 34 + 14} width={w - 50} height={8} rx={4} fill={rgba(READER, 0.35)} />
        ),
      )}
    </g>
  );
}

// ── the picture ────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const sheen = ((T / 8) % 1.4) / 1.4 * 1.2 - 0.1;
  const open = win(T, 0, 0.45);

  // line 0: the row keeps growing
  const landP = LAND.map((t) => clamp01((T - t) / 0.5));
  const landed = landP.filter((p) => p >= 1).length;
  const coins = span(T, tRent, tL1 + 1.4, 0.4, 0.5);
  const coinN = T < tRent ? 0 : Math.min(9, 1 + Math.floor((T - tRent) / 0.6));
  const farLabels = 1 - win(T, tL1 + 0.3, 0.6);

  // line 1: who decides?
  const whoLabel = span(T, tL1, tReaders + 0.2, 0.5, 0.5);
  const writerQ = span(T, tNotWriter, tL2 - 0.2, 0.5, 0.5);
  const readersOn = span(T, tReaders, tL4 + 0.3, 0.5, 0.6);
  const disagree = span(T, tDisagree, tCursor, 0.4, 0.4);

  // line 2: cursors and pins
  const card1 = span(T, tCursor, tL4 + 0.3, 0.6, 0.6);
  const card2 = span(T, tPosition, tL4 + 0.3, 0.5, 0.6);
  const rowPos = win(T, tPosition, 0.4);
  const rowStamp = win(T, tStamp, 0.4);
  const rowName = win(T, tName, 0.4);
  const cursorLabel = span(T, tCursor, tL3 + 0.6, 0.5, 0.5);
  const pinDrop = win(T, tPins, 0.6, ease.move);
  const kept = span(T, tPins + 0.4, tL4 + 0.3, 0.6, 0.6);
  const pinLabel = span(T, tPins, tOwn - 0.3, 0.4, 0.4);
  const pinsOn = 1 - win(T, tL5 + 0.2, 0.6);

  // line 3: separate files
  const ownLabel = span(T, tOwn, tL4 + 0.3, 0.5, 0.5);
  const arrows = span(T, tOwn, tL4 + 0.3, 0.6, 0.5);
  const fight = span(T, tFight, tFight + 2.2, 0.4, 0.6);

  // line 4: the cutoff
  const sweep = win(T, tEarliest, 1.1, ease.move);
  const cutOn = Math.min(win(T, tEarliest - 0.05, 0.3), 1 - win(T, tL9 + 1.6, 0.6));
  const cutLabel = span(T, tEarliest + 0.8, tL5 + 0.3, 0.4, 0.5);
  const warm = Math.min(win(T, tOlder, 0.6), 1 - win(T, tDeletes, 0.4));
  const olderLabel = span(T, tOlder, tL5 + 0.3, 0.4, 0.5);
  const newerGlow = span(T, tNewer, tNewer + 1.8, 0.4, 0.8);
  const newerLabel = span(T, tNewer, tL5 + 0.6, 0.4, 0.5);

  // lines 5–7: the garbage plan, a crash, phase two
  const gcOn = span(T, tL5, tL8 + 0.4, 0.6, 0.6);
  const collector = Math.max(span(T, tL5, tL8 + 0.4, 0.6, 0.6), span(T, tL10, tL11 + 0.4, 0.6, 0.6));
  const gcRows = [win(T, tSnap, 0.4), win(T, tFrags, 0.4), win(T, tSum, 0.4)];
  const gcLines = span(T, tFrags + 0.3, tL7 + 0.4, 0.6, 0.5);
  const phase1 = span(T, tL5, tL7, 0.5, 0.4);
  const crash = blip(T, tCrash, 0.7);
  const dazed = Math.min(win(T, tCrash, 0.3), 1 - win(T, tHands - 0.4, 0.5));
  const crashLabel = span(T, tCrash + 0.3, tL7 + 0.3, 0.4, 0.5);
  const noteSlide = Math.min(win(T, tNote, 0.9, ease.move), 1 - win(T, tL7 + 0.1, 0.8, ease.move));
  const noteTag = span(T, tNote, tL7 + 0.4, 0.4, 0.5);
  const phase2 = span(T, tL7, tL8, 0.5, 0.4);
  const w2In = span(T, tHands, tL8 + 0.4, 0.7, 0.6);
  const w2ToCard = win(T, tProto - 0.3, 0.9, ease.move);
  const protoCheck = span(T, tProto + 0.5, tNoLonger + 0.6, 0.4, 0.4);
  const unlist = win(T, tNoLonger, 0.8, ease.move);
  const flip13 = win(T, tNoLonger + 0.3, 0.5, ease.move);
  const stillThere = span(T, tNoLonger + 0.5, tL8 + 1.6, 0.5, 0.5);

  // line 8: phase three waits
  const phase3 = span(T, tL8, tL9 + 0.4, 0.5, 0.4);
  const hg1 = span(T, tWaits, tL9 + 0.4, 0.6, 0.6);
  const hgP1 = clamp01((T - tWaits) / (tL9 - tWaits));
  const oldReader = span(T, tHolding, tL9 + 0.2, 0.6, 0.6);
  const walk = clamp01((T - tFinish) / 1.6);
  const finishTick = span(T, tFinish + 1.4, tL9 + 0.2, 0.4, 0.5);
  const oldLabel = span(T, tHolding + 0.4, tL9 + 0.2, 0.5, 0.5);

  // line 9: deletes, orphans
  const dust = clamp01((T - tDeletes) / 1.5);
  const gone01 = T >= tDeletes + 0.4;
  const delLabel = span(T, tDeletes + 0.3, tL10 + 1.0, 0.4, 0.5);
  const orphansOn = win(T, tOrphans, 0.5);
  const graceOn = span(T, tGrace, tL10 + 1.6, 0.4, 0.5);
  const oldDust = clamp01((T - tGrace - 0.6) / 1.4);
  const verdict = win(T, tGrace + 0.6, 0.5);
  const orphanLabels = span(T, tOrphans + 0.3, tL10 + 1.6, 0.4, 0.5);

  // line 10: one deleter
  const blade = span(T, tL10, tL11 + 0.4, 0.6, 0.6);
  const bladeGlow = blip(T, tOne, 1.4) + 0.3;
  const oneLabel = span(T, tOne, tL11 + 0.4, 0.4, 0.5);
  const othersLabel = span(T, tOthers, tL11 + 1.0, 0.4, 0.5);
  const othersOn = span(T, tOthers - 0.4, tL11 + 1.0, 0.6, 0.6);

  // line 11: stalls
  const hg2 = win(T, tL11, 0.7);
  const hgP2 = clamp01((T - tInterval) / (tFails - 0.2 - tInterval));
  const intervalLabel = win(T, tInterval, 0.5);
  const sleeper = span(T, tStalls, tWriterStall - 0.3, 0.6, 0.5);
  const awake = win(T, tFails - 0.25, 0.25);
  const pinFall = win(T, tFails - 0.2, 0.4, ease.move);
  const pinRed = blip(T, tFails + 0.1, 1.0);
  const readerLabel = span(T, tFails, tWriterStall - 0.3, 0.4, 0.5);
  const stallW = win(T, tWriterStall, 0.6, ease.move);
  const wWake = win(T, tSplit - 0.3, 0.3);
  const forkDrop = win(T, tSplit, 0.6, ease.move);
  const fork = win(T, tSplit + 0.5, 0.6, ease.move);
  const mismatch = win(T, tDetect, 0.4, ease.pop);
  const writerLabel = win(T, tDetect, 0.5);
  const writerOut = win(T, tDetect + 0.2, 0.7, ease.move);

  // ── the manifest card ──
  const rowsShown = 8 + landed + (landP[landed] ?? 0);
  const rows: CardRow[] = Array.from({ length: 12 }, (_, i) => ({
    a: '',
    bar: true,
    op: i < 8 ? 1 : clamp01(rowsShown - i),
    hi: i < 2 ? warm * (1 - unlist) : 0,
    hiColor: WARM,
  }));
  rows[0].op = 1 - unlist;
  rows[1].op = 1 - unlist;
  const tagStep = Math.min(landed, 3);
  const tagFrom = T < tL7 ? `v${8 + tagStep}` : 'v12';
  const tagTo = T < tL7 ? `v${9 + tagStep}` : 'v13';
  const tagFlip = T < tL7 ? (landed >= 4 ? 1 : landP[landed] ?? 0) : flip13;

  // ── fragments ──
  const tileOp = (i: number) => {
    if (i < 8) return open;
    return landP[i - 8] > 0 ? 1 : 0;
  };
  const tileY = (i: number) => (i < 8 ? TY : lerp(-140, TY, landP[i - 8] * landP[i - 8]));

  const W2 = { x: lerp(lerp(1000, 900, w2In), CARD.x - 6, w2ToCard), y: lerp(170, 210, w2ToCard) };

  return (
    <g>
      <CastDefs uid={UID} />
      <BucketBack g={G} uid={UID} opacity={open} />

      {/* violet "kept" shade */}
      {kept > 0.01 && <rect x={posX(20)} y={TY - 10} width={ROW_END - posX(20) + 8} height={TH + 20} rx={10} fill={rgba(READER, 0.16 * kept)} stroke={rgba(READER, 0.6 * kept)} strokeWidth={2} />}

      {Array.from({ length: 12 }, (_, i) => {
        const op = tileOp(i);
        if (op <= 0.01) return null;
        if (i < 2 && gone01) return null;
        const candidate = i < 2 ? warm : 0;
        const dashed = i < 2 ? unlist : 0;
        const labelOp = i <= 4 ? 1 : farLabels;
        const glow = Math.max(i >= 2 ? newerGlow : 0, blip(T, LAND[i - 8] ?? -9, 0.6), i < 2 ? clamp01(walk * 2 - i * 0.4) * (1 - walk) : 0);
        return (
          <Tile
            key={i}
            x={tileX(i)}
            y={tileY(i)}
            w={TW}
            h={TH}
            uid={UID}
            label={labelOp > 0.01 ? `#${i}` : undefined}
            labelOpacity={labelOp}
            size={22}
            seed={i}
            marks={6}
            opacity={op}
            tint={candidate > 0.5 ? WARM : undefined}
            dashed={dashed}
            glow={glow}
          />
        );
      })}
      {/* dust of the deleted */}
      {dust > 0 && dust < 1 &&
        [0, 1].map((i) => (
          <g key={i}>
            {DUST.map((d, j) => (
              <circle key={j} cx={tileX(i) + d.dx + d.vx * dust} cy={TY + d.dy + d.vy * dust} r={d.r * (1 - dust * 0.5)} fill={WARM} opacity={(1 - dust) * 0.9} />
            ))}
          </g>
        ))}
      {/* the orphans */}
      {orphansOn > 0.01 &&
        ORPHAN.map((x, k) => {
          if (k === 0 && oldDust >= 1) return null;
          return (
            <g key={k}>
              <Tile x={x} y={TY} w={TW} h={TH} uid={UID} dashed={1} opacity={orphansOn * (k === 0 ? 1 - oldDust : 1)} marks={0} />
              {k === 0 && oldDust > 0 &&
                DUST.map((d, j) => <circle key={j} cx={x + d.dx + d.vx * oldDust} cy={TY + d.dy + d.vy * oldDust} r={d.r} fill={TILE} opacity={(1 - oldDust) * 0.9} />)}
            </g>
          );
        })}
      {/* the stalled writer's #1, and the #1 the log remembers */}
      {forkDrop > 0.01 && (
        <g>
          <Tile x={tileX(1)} y={lerp(260, TY, forkDrop)} w={TW} h={TH} uid={UID} label="#1" size={22} seed={21} tint={mix(TILE, WRITER, 0.35)} />
        </g>
      )}
      <BucketFront g={G} uid={UID} opacity={open} sheen={sheen} />
      {fork > 0.01 && (
        <g opacity={fork}>
          <path d={`M ${tileX(2) - 4} ${TY + 60} C ${tileX(2) - 30} ${TY + 60} ${tileX(2) - 20} ${330} ${tileX(1) + TW + 6} ${330}`} fill="none" stroke={BAD} strokeWidth={4} strokeDasharray="8 6" />
          <Tile x={tileX(1)} y={270} w={TW} h={TH * 0.9} uid={UID} label="#1" size={22} dashed={1} tint={SOFT} />
        </g>
      )}

      {/* the cutoff line */}
      {cutOn > 0.01 && (
        <g opacity={cutOn}>
          <line x1={lerp(ROW_END + 14, posX(20), sweep)} x2={lerp(ROW_END + 14, posX(20), sweep)} y1={TY - 200} y2={TY + TH + 14} stroke={AMBER_LIT} strokeWidth={5} strokeLinecap="round" />
          <line x1={lerp(ROW_END + 14, posX(20), sweep)} x2={lerp(ROW_END + 14, posX(20), sweep)} y1={TY - 200} y2={TY + TH + 14} stroke={rgba(AMBER_LIT, 0.25)} strokeWidth={16} strokeLinecap="round" />
        </g>
      )}
      <Txt x={posX(20)} y={TY - 226} size={30} color={AMBER_LIT} opacity={cutLabel}>
        cutoff = 20
      </Txt>
      <Txt x={130} y={300} size={26} color={WARM} opacity={olderLabel}>
        older: candidates
      </Txt>
      <Txt x={720} y={372} size={28} color={mix(TILE, '#ffffff', 0.3)} opacity={newerLabel}>
        20 and after: untouchable
      </Txt>

      {/* pins */}
      {readersOn > 0.01 || pinsOn > 0.01 ? (
        <g>
          <Pin x={posX(20)} y={lerp(TY - 120, TY, pinDrop)} opacity={pinDrop > 0 ? pinsOn : 0} />
          <Pin x={posX(40)} y={lerp(TY - 120, TY, pinDrop)} opacity={pinDrop > 0 ? pinsOn : 0} />
        </g>
      ) : null}

      {/* the manifest card */}
      <Card x={CARD.x} y={CARD.y} w={CARD.w} rows={rows} uid={UID} rowH={16} glow={blip(T, LAND[landed - 1] ?? -9, 0.7) + protoCheck * 0.6 + blip(T, tNoLonger + 0.3, 1.2)} opacity={open} note="an example" />
      <Ticket x={TAG.x} y={TAG.y} from={tagFrom} to={tagTo} flip={tagFlip} uid={UID} opacity={open} glow={protoCheck} />
      <Tick x={CARD.x - 30} y={TAG.y + 4} r={20} p={protoCheck} opacity={protoCheck} />

      {/* line 0: storage rent */}
      {coins > 0.01 && (
        <g opacity={coins}>
          {Array.from({ length: coinN }, (_, k) => (
            <g key={k}>
              <ellipse cx={600} cy={300 - k * 11 + 6} rx={42} ry={12} fill="#8a5a00" />
              <ellipse cx={600} cy={300 - k * 11} rx={42} ry={12} fill={k === coinN - 1 ? '#ffd76a' : '#e0a81e'} stroke="#ffe7a3" strokeWidth={1.2} />
            </g>
          ))}
          <Txt x={600} y={150} size={30} color={AMBER_LIT}>
            storage rent keeps ticking
          </Txt>
        </g>
      )}

      {/* line 1: the writer has moved on; readers disagree */}
      <Txt x={560} y={90} size={30} opacity={whoLabel}>
        who is finished with a record?
      </Txt>
      {writerQ > 0.01 && (
        <g opacity={writerQ}>
          <Writer x={tileCX(11) - 10} y={TY - 14} angle={lerp(60, 80, win(T, tMoved, 0.6, ease.move))} scale={0.85} />
          <Txt x={tileCX(11) - 70} y={250} size={28} color={WRITER}>
            writer
          </Txt>
          <Txt x={tileCX(11) - 150} y={300} size={56} weight={800} color={BAD}>
            ?
          </Txt>
        </g>
      )}
      <Eye id={`${UID}-r1`} x={180} y={318} look={0.6} lookY={0.7} opacity={readersOn} />
      <Eye id={`${UID}-r2`} x={500} y={318} look={-0.6} lookY={0.7} opacity={readersOn} />
      <Txt x={180} y={258} size={26} color={READER} opacity={disagree}>
        reader 1: from #2
      </Txt>
      <Txt x={500} y={258} size={26} color={READER} opacity={disagree}>
        reader 2: from #4
      </Txt>

      {/* line 2: the cursor file */}
      <CursorCard
        x={60}
        y={88}
        title="reader 1's cursor"
        op={card1}
        rows={[
          { text: 'position 20', op: rowPos },
          { text: 'timestamp', op: rowStamp },
          { text: 'reader-1', op: rowName },
        ]}
      />
      <CursorCard x={390} y={88} title="reader 2's cursor" op={card2} rows={[{ text: 'position 40', op: rowPos }, { text: '', op: 0 }, { text: '', op: 0 }]} w={220} />
      <Txt x={180} y={258} size={26} color={READER} opacity={pinLabel}>
        pin at position 20
      </Txt>
      <Txt x={640} y={258} size={26} color={DIM} italic opacity={Math.max(pinLabel, cursorLabel)}>
        an example
      </Txt>
      <Txt x={860} y={150} size={28} color={READER} opacity={cursorLabel}>
        cursor = a tiny file
      </Txt>

      {/* line 3: separate files */}
      {arrows > 0.01 && (
        <g opacity={arrows}>
          <path d={`M 180 288 V 240`} stroke={READER} strokeWidth={4} markerEnd="" />
          <path d="M 170 250 L 180 236 L 190 250" fill="none" stroke={READER} strokeWidth={4} strokeLinecap="round" />
          <path d={`M 500 288 V 240`} stroke={READER} strokeWidth={4} />
          <path d="M 490 250 L 500 236 L 510 250" fill="none" stroke={READER} strokeWidth={4} strokeLinecap="round" />
          <Writer x={CARD.x - 8} y={CARD.y + 150} scale={0.8} />
        </g>
      )}
      <Txt x={340} y={272} size={28} color={READER} opacity={ownLabel}>
        cursors: their own files
      </Txt>
      <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 290} size={26} color={AMBER_LIT} opacity={ownLabel}>
        manifest: the writer's
      </Txt>
      {fight > 0.01 && (
        <g opacity={fight}>
          <path d={`M 560 300 Q 780 300 ${CARD.x - 150} ${CARD.y + 220}`} fill="none" stroke={READER} strokeWidth={4} strokeDasharray="9 7" />
          <Cross x={760} y={290} r={40} p={win(T, tFight + 0.3, 0.4)} />
        </g>
      )}

      {/* line 5: the collector and gc/GARBAGE */}
      {collector > 0.01 && (
        <g opacity={collector}>
          <g transform={dazed > 0 ? `rotate(${-14 * dazed} ${COLLECTOR_TIP.x - 80} ${COLLECTOR_TIP.y})` : undefined}>
            <Writer x={T > tL10 ? 520 : COLLECTOR_TIP.x} y={T > tL10 ? 200 : COLLECTOR_TIP.y} color={mix(GREY, '#5b6474', dazed)} />
            <Blade x={T > tL10 ? 528 : COLLECTOR_TIP.x + 8} y={T > tL10 ? 200 : COLLECTOR_TIP.y} op={blade} glow={bladeGlow} />
          </g>
          <Txt x={T > tL10 ? 440 : COLLECTOR_TIP.x - 80} y={T > tL10 ? 148 : COLLECTOR_TIP.y - 54} size={28} color={GREY}>
            collector
          </Txt>
          {crash > 0.01 && (
            <path
              transform={`translate(${COLLECTOR_TIP.x - 80} ${COLLECTOR_TIP.y}) scale(${0.6 + crash})`}
              d="M 0 -46 L 12 -14 L 44 -22 L 20 4 L 40 34 L 6 18 L -6 48 L -14 16 L -46 26 L -22 0 L -42 -28 L -10 -14 Z"
              fill={rgba(BAD, 0.85 * crash)}
            />
          )}
        </g>
      )}
      {gcOn > 0.01 && (
        <g opacity={gcOn} transform={`translate(${110 * noteSlide} ${46 * noteSlide})`}>
          <rect x={GC.x} y={GC.y + 5} width={GC.w} height={44 + 3 * 38 + 12} rx={10} fill="#0c1019" />
          <rect x={GC.x} y={GC.y} width={GC.w} height={44 + 3 * 38 + 12} rx={10} fill="#232a36" stroke={mix(SOFT, NAVY, 0.2 + 0.4 * noteSlide)} strokeWidth={3} />
          <text x={GC.x + 16} y={GC.y + 24} fontSize={22} fontWeight={700} fontFamily={mono} fill={INK} dominantBaseline="middle">
            gc/GARBAGE
          </text>
          <line x1={GC.x + 10} x2={GC.x + GC.w - 10} y1={GC.y + 44} y2={GC.y + 44} stroke={rgba(SOFT, 0.5)} strokeWidth={1.5} />
          <Txt x={GC.x + 18} y={GC.y + 44 + 19} size={22} anchor="start" color={SOFT} opacity={gcRows[0]}>
            snapshots: none yet
          </Txt>
          <Txt x={GC.x + 18} y={GC.y + 44 + 57} size={22} anchor="start" color={WARM} opacity={gcRows[1]}>
            fragments: #0, #1
          </Txt>
          <g opacity={gcRows[2]}>
            <Badge x={GC.x + 150} y={GC.y + 44 + 95} text="checksum of #0 + #1" size={20} color={CHECKSUM} />
          </g>
          {noteTag > 0.01 && (
            <g opacity={noteTag}>
              <rect x={GC.x + GC.w - 150} y={GC.y - 26} width={150} height={40} rx={8} fill={AMBER_LIT} />
              <text x={GC.x + GC.w - 75} y={GC.y - 5} fontSize={24} fontWeight={800} fontFamily={ui} fill={NAVY} textAnchor="middle" dominantBaseline="middle">
                just a note
              </text>
            </g>
          )}
        </g>
      )}
      {gcLines > 0.01 &&
        [0, 1].map((i) => (
          <line key={i} x1={GC.x + 4} y1={GC.y + 44 + 57} x2={tileCX(i)} y2={TY - 4} stroke={WARM} strokeWidth={2.5} strokeDasharray="6 6" opacity={gcLines * (1 - noteSlide)} />
        ))}
      {noteSlide > 0.01 && (
        <g opacity={noteSlide} transform="translate(905 350)">
          <path d="M -34 -30 H 34 L 28 34 H -28 Z" fill={rgba(SOFT, 0.12)} stroke={SOFT} strokeWidth={3} strokeLinejoin="round" />
          <rect x={-40} y={-40} width={80} height={10} rx={4} fill={SOFT} />
        </g>
      )}
      <Chip x={60} y={62} text="PHASE 1: write the plan" op={phase1} />
      <Txt x={610} y={330} size={28} color={GOOD} opacity={crashLabel}>
        crash here: nothing lost
      </Txt>

      {/* line 7: phase two */}
      <Chip x={60} y={62} text="PHASE 2: publish a manifest without #0, #1" op={phase2} />
      {w2In > 0.01 && <Writer x={W2.x} y={W2.y} color={WRITER} dir={w2ToCard > 0.5 ? 1 : -1} opacity={w2In} />}
      {stillThere > 0.01 && (
        <text textAnchor="middle" fontFamily={ui} fontWeight={600} fontSize={26} opacity={stillThere} dominantBaseline="middle" fill={WARM}>
          <tspan x={150} y={320}>the tiles are</tspan>
          <tspan x={150} y={352}>still there</tspan>
        </text>
      )}

      {/* line 8: phase three waits */}
      <Chip x={60} y={62} text="PHASE 3: wait for old readers" op={phase3} />
      <Hourglass x={810} y={250} h={250} p={hgP1} op={hg1} uid={`${UID}-a`} />
      {oldReader > 0.01 && (
        <g opacity={oldReader}>
          <Card x={70} y={118} w={170} rows={Array.from({ length: 12 }, (_, i) => ({ a: '', bar: true, hi: i < 2 ? 1 : 0, hiColor: WARM }))} uid={UID} rowH={13} title="old copy" titleSize={20} />
          <Ticket x={210} y={98} from="v12" uid={UID} scale={0.85} />
          {[0, 1].map((i) => (
            <line key={i} x1={100 + i * 50} y1={118 + 44 + 12 * 13 + 14} x2={tileCX(i)} y2={TY - 4} stroke={READER} strokeWidth={3} strokeDasharray="6 5" />
          ))}
          {walk > 0 && walk < 1 &&
            [0, 1].map((i) => {
              const u = clamp01(walk * 1.6 - i * 0.5);
              return <circle key={i} cx={lerp(100 + i * 50, tileCX(i), u)} cy={lerp(332, TY - 4, u)} r={8} fill={READER} opacity={u > 0 && u < 1 ? 1 : 0} />;
            })}
          <Eye id={`${UID}-old`} x={330} y={240} look={-0.7} lookY={0.2 + 0.5 * walk} />
          <Tick x={330} y={170} r={22} p={finishTick} opacity={finishTick} />
        </g>
      )}
      {oldLabel > 0.01 && (
        <text textAnchor="start" fontFamily={ui} fontWeight={600} fontSize={26} opacity={oldLabel} dominantBaseline="middle" fill={READER}>
          <tspan x={400} y={130}>an old manifest is still</tspan>
          <tspan x={400} y={162}>in someone's hands</tspan>
        </text>
      )}

      {/* line 9: deletes and orphans */}
      <Txt x={200} y={372} size={28} color={WARM} opacity={delLabel}>
        proved unreferenced: deleted
      </Txt>
      {orphanLabels > 0.01 && (
        <g opacity={orphanLabels}>
          <line x1={ORPHAN[0] + 36} y1={TY - 6} x2={ORPHAN[0] - 10} y2={352} stroke={SOFT} strokeWidth={2} />
          <text textAnchor="middle" fontFamily={ui} fontWeight={600} fontSize={24} dominantBaseline="middle">
            <tspan x={ORPHAN[0] - 60} y={318} fill={INK}>
              orphan, 2 hours old
            </tspan>
            <tspan x={ORPHAN[0] - 60} y={348} fill={BAD} fillOpacity={verdict}>
              older than 1 hour: deleted
            </tspan>
          </text>
          <text textAnchor="end" fontFamily={ui} fontWeight={600} fontSize={24} dominantBaseline="middle">
            <tspan x={1236} y={384} fill={INK}>
              5 minutes old
            </tspan>
          </text>
        </g>
      )}
      <Txt x={ORPHAN[1] + 36} y={TY + TH / 2} size={22} color={GOOD} opacity={orphanLabels * verdict}>
        kept
      </Txt>
      {graceOn > 0.01 && (
        <g opacity={graceOn}>
          <circle cx={640} cy={250} r={46} fill={rgba(SOFT, 0.06)} stroke={SOFT} strokeWidth={4} />
          <line x1={640} y1={250} x2={640} y2={218} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <line x1={640} y1={250} x2={666} y2={262} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={640} y={322} size={28}>
            grace period: 1 hour
          </Txt>
          <Txt x={640} y={170} size={22} color={DIM} italic>
            ages: an example
          </Txt>
        </g>
      )}

      {/* line 10: one deleter */}
      <Txt x={440} y={262} size={30} color={INK} opacity={oneLabel}>
        one deleter
      </Txt>
      {othersOn > 0.01 && (
        <g opacity={othersOn}>
          <Writer x={900} y={210} scale={0.8}>
            <Tile x={906} y={176} w={44} h={66} uid={UID} marks={3} />
          </Writer>
          <Eye id={`${UID}-r3`} x={150} y={230} look={0.5} lookY={0.5} />
          <Pin x={226} y={290} />
        </g>
      )}
      <Txt x={560} y={360} size={26} opacity={othersLabel}>
        everyone else: add a file or advance a pointer
      </Txt>

      {/* line 11: the collection interval, a stalled reader, a stalled writer */}
      <Hourglass x={760} y={210} h={260} p={hgP2} op={hg2 * (1 - win(T, tWriterStall - 0.4, 0.4)) + win(T, tWriterStall - 0.4, 0.4)} uid={`${UID}-b`} />
      <Txt x={760} y={368} size={26} color={'#f3d28a'} opacity={intervalLabel}>
        collection interval = the wait before deleting
      </Txt>
      {sleeper > 0.01 && (
        <g opacity={sleeper}>
          <Eye id={`${UID}-sl`} x={150} y={240} look={0.3} lookY={0.8} open={lerp(0.12, 1, awake)} />
          {awake < 1 && (
            <g opacity={1 - awake}>
              <Txt x={210} y={190} size={26} color={READER}>
                z
              </Txt>
              <Txt x={236} y={164} size={22} color={READER}>
                z
              </Txt>
            </g>
          )}
          <Pin x={posX(15)} y={lerp(330, TY + 30, pinFall)} color={mix(READER, BAD, pinRed)} />
          {pinRed > 0.01 && <circle cx={posX(15)} cy={TY + 30} r={30 + 30 * pinRed} fill="none" stroke={BAD} strokeWidth={4} opacity={pinRed} />}
        </g>
      )}
      <Txt x={60} y={110} size={26} anchor="start" color={READER} opacity={readerLabel}>
        stalled reader: its pin points at deleted data
      </Txt>
      {stallW > 0.01 && (
        <g opacity={1 - writerOut}>
          <Writer x={tileCX(1) + 6} y={lerp(-40, 250, stallW)} angle={90} scale={0.8} color={mix('#4b6b5c', WRITER, wWake)} />
        </g>
      )}
      {mismatch > 0.01 && <Badge x={tileX(1) - 6} y={385} text="≠" size={26} color={BAD} glow={blip(T, tDetect, 1.0)} opacity={mismatch} />}
      <Txt x={60} y={110} size={26} anchor="start" color={BAD} opacity={writerLabel}>
        stalled writer: split log, only detected
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
