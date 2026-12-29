// The Anchor Test, chapter 1: one real storm clip, nine generated copies around it on crimson threads, then the same
// structure repeated into the real 10 × 1,830 grid of the release (its real gaps, its real category order), until only
// the anchor strip is left.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  ANCHORS,
  ANCHOR_ID,
  AnchorFrame,
  BLUE,
  BLUE_LIT,
  CRIMSON,
  CRIMSON_LIT,
  DIM,
  GenFrame,
  Pin,
  INK,
  Label,
  RED,
  RED_LIT,
  SOURCES,
  StormDefs,
  Thread,
  WHITE,
  blip,
  clamp01,
  fmt,
  lerp,
  mix,
  mono,
  rgba,
  ui,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'ra-bench-anchor-test-1';

// ── when ───────────────────────────────────────────────────────────────────
const tTruth = voice.on(0, 'truth');
const tClip = voice.on(0, 'one real clip');
const tNames = voice.on(1, 'names');
const tCarries = voice.on(1, 'carries');
const tPairing = voice.on(1, 'every pairing');
const tHold = voice.on(2, 'hold');
const tStill = voice.on(2, 'still');
const tFan = voice.on(2, 'fan');
const tNine = voice.on(2, 'nine');
const tL3 = voice.at(3);
const tMatched = voice.on(3, 'matched');
const tSame = voice.on(3, 'same real scene');
const tRepeat = voice.on(4, 'Repeat');
const t1830 = voice.on(4, '1,830');
const tMost = voice.on(4, 'Most');
const t414 = voice.on(4, '414');
const tTen = voice.on(5, 'ten');
const tFootage = voice.on(5, 'real crisis footage');
const tL6 = voice.at(6);
const t16k = voice.on(6, 'sixteen');
const t17k = voice.on(6, 'seventeen');
const tScale = voice.on(7, 'scale');
const tGen = voice.on(7, 'generator');
const tAnchor = voice.on(7, 'real anchor');

// ── the release's real grid (metadata/ra_bench_main.csv) ───────────────────
// Anchors in manifest order are already grouped by l1_code; these are the group sizes, L1-01 … L1-10.
const CAT_SIZES = [232, 359, 137, 299, 140, 141, 250, 170, 44, 58];
const CAT_COLORS = ['#f2b84b', '#e8875b', '#e06fa8', '#b493f5', '#7aa2f7', '#4cc3d9', '#4fd1a5', '#9bd66b', '#e3d56b', '#c9a27a'];
const CAT_OF: number[] = [];
CAT_SIZES.forEach((n, k) => {
  for (let i = 0; i < n; i++) CAT_OF.push(k);
});
const CAT_START: number[] = [];
CAT_SIZES.reduce((a, n) => (CAT_START.push(a), a + n), 0);
// anchors (by manifest index) with no clip from that source; 43 + 25 + 40 + 306 = 414
const MISSING: Record<string, number[]> = {
  happy_horse: [235, 241, 243, 255, 256, 259, 299, 308, 309, 311, 343, 344, 345, 410, 445, 479, 481, 488, 506, 515, 518, 524, 530, 651, 652, 655, 656, 657, 674, 675, 695, 718, 719, 721, 731, 915, 992, 1363, 1368, 1369, 1496, 1717, 1813],
  runway: [232, 239, 298, 334, 446, 535, 568, 832, 854, 862, 866, 869, 871, 873, 874, 881, 884, 893, 910, 912, 1044, 1084, 1202, 1613, 1774],
  kling: [120, 121, 125, 137, 352, 353, 355, 381, 480, 488, 489, 492, 499, 506, 508, 509, 513, 515, 525, 530, 566, 711, 712, 713, 714, 848, 849, 1019, 1147, 1148, 1149, 1287, 1288, 1289, 1303, 1428, 1429, 1430, 1678, 1680],
  seedance2: [148, 258, 298, 318, 371, 375, 483, 494, 551, 559, 580, 593, 594, 595, 596, 598, 599, 600, 604, 605, 606, 607, 609, 611, 614, 620, 624, 625, 628, 631, 633, 637, 639, 641, 643, 644, 645, 646, 647, 648, 651, 652, 654, 655, 656, 661, 662, 663, 664, 665, 666, 668, 670, 672, 674, 675, 676, 677, 678, 679, 680, 690, 694, 695, 697, 698, 703, 704, 705, 706, 708, 714, 715, 717, 718, 719, 721, 725, 727, 737, 738, 740, 752, 754, 755, 756, 757, 759, 771, 775, 778, 779, 802, 824, 827, 830, 850, 851, 862, 866, 867, 870, 883, 890, 893, 899, 904, 907, 910, 911, 915, 918, 920, 923, 924, 925, 927, 929, 931, 932, 955, 1004, 1005, 1006, 1007, 1011, 1014, 1015, 1018, 1019, 1034, 1037, 1051, 1054, 1061, 1062, 1075, 1093, 1095, 1096, 1103, 1155, 1169, 1175, 1176, 1179, 1198, 1199, 1202, 1221, 1229, 1230, 1231, 1233, 1243, 1248, 1263, 1269, 1270, 1273, 1292, 1293, 1294, 1295, 1296, 1297, 1298, 1299, 1300, 1301, 1302, 1303, 1304, 1305, 1306, 1307, 1308, 1310, 1311, 1312, 1313, 1314, 1315, 1316, 1318, 1319, 1321, 1322, 1327, 1328, 1329, 1330, 1332, 1333, 1334, 1336, 1338, 1339, 1340, 1341, 1342, 1343, 1344, 1345, 1346, 1347, 1348, 1349, 1350, 1351, 1352, 1353, 1354, 1355, 1356, 1357, 1359, 1360, 1361, 1362, 1363, 1364, 1365, 1367, 1368, 1369, 1374, 1375, 1384, 1387, 1388, 1405, 1408, 1415, 1418, 1438, 1439, 1444, 1453, 1459, 1460, 1468, 1477, 1479, 1485, 1489, 1502, 1508, 1542, 1545, 1549, 1552, 1561, 1565, 1566, 1567, 1568, 1573, 1581, 1582, 1583, 1585, 1587, 1588, 1590, 1593, 1594, 1595, 1608, 1629, 1641, 1646, 1649, 1650, 1655, 1659, 1662, 1663, 1665, 1666, 1668, 1669, 1673, 1677, 1685, 1686, 1688, 1691, 1692, 1694, 1696, 1699, 1717, 1718, 1722, 1724, 1778, 1780, 1782, 1788, 1789, 1798, 1799, 1800, 1808, 1813],
};
// before the sort, the anchors stand in an arbitrary order
const SHUFFLED: number[] = (() => {
  const rand = mulberry32(1830);
  const a = Array.from({ length: ANCHORS }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const where = new Array<number>(ANCHORS);
  a.forEach((anchor, slot) => (where[anchor] = slot));
  return where;
})();

// ── where ──────────────────────────────────────────────────────────────────
const BIG = { x: 360, y: 90, w: 560, h: 315 };
const RING_A = { x: 500, y: 221, w: 280, h: 158 };
const FW = 142;
const FH = 80;
const RING: [number, number][] = [
  [186, 380],
  [196, 236],
  [330, 142],
  [487, 132],
  [640, 130],
  [793, 132],
  [950, 142],
  [1084, 236],
  [1094, 380],
];
const NAME_X = 250;
const SX = 268;
const SW = 450;
const rowY = (r: number) => 80 + r * 40;
const RH = 28;
const AY = 462;
const AH = 38;
const CELL_W = 50;
const PX = 1100; // the panel's numbers end here

// the order rows take when "the generator changes"
const SHUF_ROWS = [5, 2, 7, 0, 8, 3, 6, 1, 4];
const GEN_HUES = ['#8f7bff', '#2dd4bf', '#5aa9ff', '#c58bff', '#46c6ff', '#7b8cff', '#36e0c0', '#a07bff', '#5ab8ff'];

type R = { x: number; y: number; w: number; h: number };
const lerpR = (a: R, b: R, u: number): R => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── the motions, all read off the clock ────────────────────────────────────
const morphP = (T: number) => win(T, tRepeat, 1.2, ease.move);
const revealP = (T: number) => win(T, t1830 - 0.05, 1.0, ease.linear);
const sortP = (T: number) => win(T, tTen + 0.45, 1.5, ease.move);
const zoomP = (T: number) => win(T, tScale, 1.2, ease.move);
const shufP = (T: number) => win(T, tGen, 1.1, ease.move);
const finP = (T: number) => win(T, tAnchor, 1.2, ease.move);
const fadeGrid = (T: number) => 1 - win(T, tAnchor, 0.7, ease.move);

/** the grid's zoom-out on "the scale changes" */
function Z(T: number) {
  const z = lerp(1, 0.55, zoomP(T));
  const u = zoomP(T);
  const cx = 493;
  const cy = 290;
  return {
    z,
    x: (x: number) => lerp(x, 640 + (x - cx) * 0.55, u),
    y: (y: number) => lerp(y, 300 + (y - cy) * 0.55, u),
  };
}
function genRowY(T: number, r: number) {
  return lerp(rowY(r), rowY(SHUF_ROWS[r]), shufP(T));
}
function genColor(T: number, r: number) {
  return mix(BLUE, GEN_HUES[r], shufP(T));
}
/** horizontal place of anchor i, 0..1 along the strip */
const slot = (T: number, i: number) => lerp(SHUFFLED[i], i, sortP(T)) / ANCHORS;

function anchorStripRect(T: number): R {
  const zz = Z(T);
  const zoomed: R = { x: zz.x(SX), y: zz.y(AY), w: SW * zz.z, h: AH * zz.z };
  const fin: R = { x: 60, y: 314, w: 1160, h: 52 };
  return lerpR(zoomed, fin, finP(T));
}

function drawGrid(ctx: CanvasRenderingContext2D, s: SceneState) {
  const T = s.get(scene.clock);
  const rev = revealP(T);
  if (rev <= 0) return;
  const zz = Z(T);
  const gridA = fadeGrid(T);
  const lit = win(T, t16k, 0.8);
  const missRed = win(T, t414, 0.6);
  // category backdrop and header ticks
  const catA = win(T, tTen, 0.4) * gridA;
  if (catA > 0) {
    const bandA = win(T, tTen + 1.9, 0.8) * catA;
    if (bandA > 0) {
      CAT_SIZES.forEach((n, k) => {
        const x0 = zz.x(SX + (CAT_START[k] / ANCHORS) * SW);
        const x1 = zz.x(SX + ((CAT_START[k] + n) / ANCHORS) * SW);
        ctx.fillStyle = rgba(CAT_COLORS[k], 0.09 * bandA);
        ctx.fillRect(x0, zz.y(66), x1 - x0, (rowY(8) + RH + 8 - 66) * zz.z);
      });
    }
    ctx.globalAlpha = catA;
    const tw = Math.max(1.1, (SW / ANCHORS) * zz.z + 0.35);
    for (let i = 0; i < ANCHORS; i++) {
      ctx.fillStyle = CAT_COLORS[CAT_OF[i]];
      ctx.fillRect(zz.x(SX + slot(T, i) * SW), zz.y(48), tw, 12 * zz.z);
    }
    ctx.globalAlpha = 1;
  }
  // nine generated strips
  const w = SW * rev;
  SOURCES.forEach((src, r) => {
    const y = zz.y(genRowY(T, r));
    const x0 = zz.x(SX);
    const ww = w * zz.z;
    const h = RH * zz.z;
    const col = genColor(T, r);
    ctx.globalAlpha = gridA;
    ctx.fillStyle = rgba(col, 0.42 + 0.33 * lit);
    ctx.fillRect(x0, y, ww, h);
    ctx.fillStyle = rgba('#dbeaff', 0.35 + 0.3 * lit);
    ctx.fillRect(x0, y, ww, Math.max(1, 1.5 * zz.z));
    // frame dividers: each strip is a row of clips
    ctx.fillStyle = 'rgba(6,12,24,0.45)';
    const step = 9 * zz.z;
    for (let x = x0 + step; x < x0 + ww; x += step) ctx.fillRect(x, y + 2 * zz.z, Math.max(0.6, 0.9 * zz.z), h - 4 * zz.z);
    // the missing pairs
    const miss = MISSING[src.key];
    if (miss) {
      const mw = Math.max(1.4, (SW / ANCHORS) * zz.z);
      ctx.fillStyle = missRed > 0 ? rgba(mix('#070a12', RED, missRed), 0.95) : 'rgba(7,10,18,0.95)';
      for (const i of miss) {
        const x = zz.x(SX + slot(T, i) * SW);
        if (x - x0 > ww) continue;
        ctx.fillRect(x, y - missRed * 2 * zz.z, mw, h + missRed * 4 * zz.z);
      }
    }
  });
  ctx.globalAlpha = 1;
  // the anchor strip: a film strip of real clips
  const A = anchorStripRect(T);
  const aw = A.w * (finP(T) > 0 ? 1 : rev);
  const band = A.h * 0.2;
  const aLit = Math.max(win(T, t17k, 0.8), finP(T));
  ctx.fillStyle = '#0c0b0a';
  ctx.fillRect(A.x - 2, A.y, aw + 4, A.h);
  const g = ctx.createLinearGradient(0, A.y + band, 0, A.y + A.h - band);
  g.addColorStop(0, mix('#3a3f46', '#6c727a', aLit));
  g.addColorStop(0.55, mix('#7c6e5e', '#d8b88f', aLit));
  g.addColorStop(0.62, '#2b343a');
  g.addColorStop(1, '#12181c');
  ctx.fillStyle = g;
  ctx.fillRect(A.x, A.y + band, aw, A.h - 2 * band);
  ctx.fillStyle = 'rgba(12,11,10,0.8)';
  const step = Math.max(5, A.h * 0.28);
  for (let x = A.x + step; x < A.x + aw; x += step) ctx.fillRect(x, A.y + band, Math.max(0.7, A.h * 0.03), A.h - 2 * band);
  ctx.fillStyle = rgba(WHITE, 0.45);
  const hs = Math.max(1.6, band * 0.42);
  for (let x = A.x + step * 0.3; x < A.x + aw - hs; x += step * 0.5) {
    ctx.fillRect(x, A.y + band / 2 - hs / 2, hs, hs);
    ctx.fillRect(x, A.y + A.h - band / 2 - hs / 2, hs, hs);
  }
  ctx.strokeStyle = rgba(WHITE, 0.55 + 0.45 * aLit);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(A.x - 2, A.y, aw + 4, A.h);
}

function LockIcon({ x, y, open, color = DIM }: { x: number; y: number; open: boolean; color?: string }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-7} y={-6} width={14} height={11} rx={2} fill={color} />
      <path d={open ? 'M-4,-6 L-4,-10 Q-4,-15 1,-15 Q5,-15 5.5,-12' : 'M-4,-6 L-4,-10 Q-4,-15 0,-15 Q4,-15 4,-10 L4,-6'} fill="none" stroke={color} strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const mp = morphP(T);
  const zz = Z(T);
  const gridA = fadeGrid(T);

  // ── the anchor frame: big → ring centre → first cell of its strip ──────
  const shrink = win(T, tHold, 1.1, ease.move);
  const cell: R = { x: SX + 4, y: AY + 8, w: 40, h: 22 };
  let A = lerpR(BIG, RING_A, shrink);
  A = lerpR(A, cell, mp);
  const aFrameA = 1 - win(T, t1830 + 2.4, 0.5);
  const light = lerp(0.42, 1, win(T, tClip - 0.1, 0.9));
  const pinIn = win(T, tTruth - 0.05, 0.6, ease.pop);
  const pinDrop = (1 - win(T, tTruth - 0.05, 0.6, ease.pop)) * 50;
  const pinGlow = blip(T, tTruth, 1.2) + blip(T, tStill, 1.2) + blip(T, tPairing, 1);

  // ── nine generated frames: fan out of the anchor, then become the first cell of their strips ──
  const fanRaw = clamp01((T - tFan) / 2.0);
  const frames = SOURCES.map((src, i) => {
    const pin = ease.move(stag(fanRaw, i, 9, 2.4));
    const ring: R = { x: RING[i][0] - FW / 2, y: RING[i][1] - FH / 2, w: FW, h: FH };
    const born: R = { x: 640 - 50, y: 300 - 28, w: 100, h: 56 };
    const mpi = ease.move(clamp01((T - tRepeat - i * 0.04) / 1.15));
    const target: R = { x: SX, y: rowY(i), w: CELL_W, h: RH };
    const r = lerpR(lerpR(born, ring, pin), target, mpi);
    return { src, i, r, pin, mpi };
  });
  const frameA = 1 - win(T, t1830 + 2.4, 0.5);

  // threads: spokes from the anchor to each copy, then a spine down the left of the grid
  const threadP = (i: number) => ease.draw(stag(clamp01((T - tMatched) / 1.0), i, 9, 3));
  const port = (r: R, u: number): [number, number] => [lerp(r.x + r.w / 2, SX - 10, u), lerp(r.y + r.h / 2, r.y + r.h / 2, u)];

  // labels
  const bigLabelA = Math.min(win(T, tTruth, 0.6), 1 - win(T, tHold, 0.5));
  const subA = Math.min(win(T, tTruth + 0.4, 0.6), 1 - win(T, tHold, 0.5));
  const smallRealA = Math.min(win(T, tHold + 0.7, 0.6), 1 - win(T, tRepeat, 0.4));
  const tagA = Math.min(win(T, tNames - 0.05, 0.5), 1 - win(T, tHold, 0.4));
  const tagPop = 1 + 0.25 * (1 - win(T, tNames - 0.05, 0.45, ease.pop));
  const defA = Math.min(win(T, tNames + 0.25, 0.6), 1 - win(T, tHold, 0.5));
  const shortTagA = Math.min(win(T, tHold + 0.8, 0.6), 1 - win(T, tRepeat, 0.4));
  const groupA = Math.min(win(T, tNine, 0.6), 1 - win(T, tL3 + 1.5, 0.5));
  const msgA = Math.min(win(T, tNine + 0.5, 0.6), 1 - win(T, tL3 + 1.5, 0.5));
  const sameA = Math.min(win(T, tSame, 0.5), 1 - win(T, tRepeat, 0.4));
  const nameRingA = (i: number) => Math.min(win(T, tFan + 0.3 + i * 0.2, 0.5), 1);
  const lockA = 1 - win(T, tRepeat, 0.3);
  const rowNameA = Math.min(1, 1 - win(T, tScale, 0.5));

  // copies of the tag on threads (line 1)
  const copyP = (k: number) => ease.move(clamp01((T - tCarries - k * 0.35) / 1.1));
  const copyA = 1 - win(T, tHold, 0.4);
  const tagX = 640;
  const tagY = 474;
  const COPY = [
    [1030, 352],
    [1030, 420],
  ];

  // panel
  const countA = Math.min(win(T, t1830 - 0.05, 0.4), 1 - win(T, tL6, 0.5));
  const count = Math.round(ANCHORS * clamp01((T - t1830 + 0.05) / 1.0));
  const sumA = (k: number) => Math.min(win(T, t414 + 0.25 + k * 0.28, 0.45), 1 - win(T, tTen, 0.5));
  const bigMissA = Math.min(win(T, t414 - 0.05, 0.45, ease.pop), 1 - win(T, tL6, 0.5));
  const seedA = Math.min(win(T, t414 + 1.0, 0.5), 1 - win(T, tL6, 0.5));
  const catLabelA = Math.min(win(T, tTen, 0.5), 1 - win(T, tScale, 0.5));
  const footA = Math.min(win(T, tFootage, 0.5), 1 - win(T, tScale, 0.5));
  const panelOut = 1 - win(T, tAnchor, 0.6);
  const genA = Math.min(win(T, t16k, 0.4), panelOut);
  const gen = Math.round(16056 * clamp01((T - t16k + 0.05) / 1.5));
  const realA = Math.min(win(T, t17k - 0.05, 0.4), panelOut);
  const totA = Math.min(win(T, t17k + 0.3, 0.45), panelOut);

  const finA = win(T, tAnchor + 0.3, 1.0, ease.move);
  const finText = win(T, tAnchor + 0.5, 0.7);
  const Fin: R = { x: 640 - 190, y: 340 - 107, w: 380, h: 214 };
  const finR = lerpR({ x: 640 - 60, y: 340 - 34, w: 120, h: 68 }, Fin, finA);

  const spineA = gridA;

  return (
    <g>
      <StormDefs id={ID} />

      {/* ── line 1: the tag's copies, carried away on threads ── */}
      {copyA > 0 &&
        COPY.map(([cx, cy], k) => {
          const p = copyP(k);
          if (p <= 0) return null;
          const x = lerp(tagX + 150, cx, p);
          const y = lerp(tagY - 6, cy, p);
          return (
            <g key={k} opacity={copyA}>
              <Thread x1={tagX + 214} y1={tagY - 8} x2={x - 75} y2={y} p={Math.min(1, p * 1.2)} sag={0.08} />
              <rect x={x - 75} y={y - 18} width={150} height={34} rx={6} fill="#14080c" stroke={CRIMSON_LIT} strokeWidth={1.5} opacity={clamp01(p * 3)} />
              <Label x={x} y={y + 6} size={20} family={mono} anchor="middle" color={CRIMSON_LIT} weight={500} opacity={clamp01(p * 3)}>
                …scene_003
              </Label>
            </g>
          );
        })}

      {/* ── canvas: the 10 × 1,830 grid ── */}
      <CanvasLayer state={s} draw={drawGrid} />

      {/* threads: spokes (line 3) that become the spine of the grid (line 4) */}
      {gridA > 0 &&
        frames.map(({ r, i, mpi }) => {
          const p = threadP(i);
          if (p <= 0) return null;
          const [ax, ay] = port(A, mp);
          const rowYNow = genRowY(T, i);
          const ex = lerp(r.x + r.w / 2, SX - 10, mpi);
          const ey = lerp(r.y + r.h / 2, rowYNow + RH / 2, mpi);
          return (
            <Thread
              key={i}
              x1={zz.x(ax)}
              y1={zz.y(lerp(ay, AY + AH / 2, mp))}
              x2={zz.x(ex)}
              y2={zz.y(ey)}
              p={p}
              sag={lerp(0.04, 0, mp)}
              width={lerp(2.4, 1.8, mp)}
              opacity={spineA}
            />
          );
        })}
      {mp > 0.5 &&
        gridA > 0 &&
        SOURCES.map((_, i) => (
          <circle key={i} cx={zz.x(SX - 10)} cy={zz.y(genRowY(T, i) + RH / 2)} r={3.2 * zz.z + 0.6} fill={CRIMSON_LIT} opacity={gridA * clamp01((mp - 0.5) * 2)} />
        ))}

      {/* ── the generated copies ── */}
      {frameA > 0 &&
        frames.map(({ src, i, r, pin }) =>
          pin > 0 ? (
            <g key={src.key}>
              <GenFrame id={ID} name={`g${i}`} x={r.x} y={r.y} w={r.w} h={r.h} t={T} variant={i + 1} opacity={clamp01(pin * 2) * frameA} spark={r.w > 60 ? 1 : 0} />
              {lockA > 0 && r.w > 60 && (
                <g opacity={lockA * clamp01(pin * 2)}>
                  <rect x={r.x + r.w - 30} y={r.y + r.h - 28} width={24} height={24} rx={5} fill="rgba(6,10,20,0.75)" />
                  <LockIcon x={r.x + r.w - 18} y={r.y + r.h - 13} open={src.open} color={SOFTER} />
                </g>
              )}
            </g>
          ) : null,
        )}

      {/* generator names: under each copy in the ring (with its ID once the threads are drawn), then beside each strip */}
      {frames.map(({ src, i, r, mpi }) => {
        const a = frames[i].pin > 0 ? nameRingA(i) * rowNameA * gridA : 0;
        if (a <= 0) return null;
        const size = 22;
        const wEst = src.name.length * size * 0.55;
        const cx = lerp(r.x + r.w / 2, NAME_X - wEst / 2, mpi);
        const above = i >= 2 && i <= 6;
        const y = lerp(above ? r.y - 36 : r.y + r.h + 25, genRowY(T, i) + 20, mpi);
        const ringA = 1 - clamp01(mpi / 0.5);
        const rowA = clamp01((mpi - 0.3) / 0.5);
        const idA = win(T, tSame + i * 0.07, 0.4) * (1 - win(T, tRepeat, 0.3));
        const col = mix(INK, BLUE_LIT, 0.35);
        return (
          <g key={src.key} opacity={a}>
            {ringA > 0 && (
              <text x={cx} y={y} fontSize={size} fill={col} textAnchor="middle" fontWeight={600} fontFamily={ui} opacity={ringA}>
                {src.name}
                {idA > 0 && (
                  <tspan x={cx} dy={24} fontFamily={mono} fontSize={20} fontWeight={500} fill={CRIMSON_LIT} fillOpacity={idA}>
                    scene_003
                  </tspan>
                )}
              </text>
            )}
            <Label x={cx + wEst / 2} y={y} size={size} anchor="end" color={col} weight={600} opacity={rowA}>
              {src.name}
            </Label>
          </g>
        );
      })}

      {/* ── the anchor frame ── */}
      {aFrameA > 0 && (
        <g>
          <AnchorFrame id={ID} name="a" x={A.x} y={A.y} w={A.w} h={A.h} t={T} light={light} pin={0} opacity={Math.min(win(T, 0, 0.5), aFrameA)} film={A.w > 80} />
          <Pin x={A.x} y={A.y - pinDrop} r={Math.max(9, Math.min(22, A.w * 0.045))} opacity={pinIn * aFrameA} glow={pinGlow} />
        </g>
      )}
      {/* pin on the strip, once the strip has taken over */}
      {aFrameA < 1 && gridA > 0 && finP(T) < 1 && (() => {
        const R0 = anchorStripRect(T);
        return <Pin x={R0.x} y={R0.y} r={Math.max(9, 11 * zz.z)} opacity={(1 - aFrameA) * gridA} glow={blip(T, tFootage, 1.2)} />;
      })()}

      {/* line 0: REAL ANCHOR beside the big frame */}
      <Label x={330} y={196} size={36} anchor="end" color={WHITE} weight={800} opacity={bigLabelA} spacing={1}>
        REAL ANCHOR
      </Label>
      {['the real clip', 'everything is', 'compared to'].map((t, k) => (
        <Label key={t} x={330} y={238 + k * 32} size={24} anchor="end" color={DIM} weight={500} opacity={subA}>
          {t}
        </Label>
      ))}

      {/* line 1: its one fixed name */}
      {tagA > 0 && (
        <g opacity={tagA} transform={`translate(${tagX},${tagY - 8}) scale(${tagPop}) translate(${-tagX},${-(tagY - 8)})`}>
          <rect x={tagX - 214} y={tagY - 27} width={428} height={38} rx={6} fill="#14080c" stroke={CRIMSON_LIT} strokeWidth={1.5} />
          <Label x={tagX} y={tagY} size={24} family={mono} anchor="middle" color={CRIMSON_LIT} weight={500}>
            {ANCHOR_ID}
          </Label>
        </g>
      )}
      <Label x={950} y={196} size={28} family={mono} color={CRIMSON_LIT} weight={600} opacity={defA}>
        norm_clip_id
      </Label>
      {["the clip's one", 'fixed name'].map((t, k) => (
        <Label key={t} x={950} y={236 + k * 32} size={26} color={INK} weight={500} opacity={defA}>
          {t}
        </Label>
      ))}

      {/* ring phase: what the anchor is, and its short ID */}
      {Math.max(smallRealA, shortTagA) > 0 && (
        <text x={640} y={418} fontSize={24} fill={WHITE} textAnchor="middle" fontWeight={800} fontFamily={ui} letterSpacing={1} opacity={smallRealA}>
          REAL ANCHOR
          <tspan x={640} dy={28} fontFamily={mono} fontSize={22} fontWeight={500} fill={CRIMSON_LIT} letterSpacing={0}>
            …scene_003
          </tspan>
        </text>
      )}
      {groupA > 0 && (
        <g opacity={groupA}>
          <LockIcon x={92} y={476} open color={SOFTER} />
          <Label x={106} y={484} size={24} color={INK} weight={600}>open-source ×4</Label>
          <LockIcon x={992} y={476} open={false} color={SOFTER} />
          <Label x={1006} y={484} size={24} color={INK} weight={600}>closed-source ×5</Label>
        </g>
      )}
      <Label x={640} y={484} size={24} anchor="middle" color={INK} weight={500} opacity={msgA}>
        same first frame + same text prompt
      </Label>
      <Label x={640} y={484} size={26} anchor="middle" color={CRIMSON_LIT} weight={700} opacity={sameA}>
        same ID on all nine
      </Label>

      {/* grid: the anchor row's name, the categories */}
      <Label x={NAME_X} y={AY + 27} size={24} anchor="end" color={WHITE} weight={800} opacity={Math.min(win(T, tRepeat + 0.8, 0.5), rowNameA, gridA)}>
        REAL
      </Label>
      <Label x={728} y={60} size={24} color={INK} weight={600} opacity={catLabelA}>
        10 social-risk categories
      </Label>
      <Label x={728} y={AY + 28} size={26} color={WHITE} weight={600} opacity={footA}>
        real crisis footage
      </Label>

      {/* ── the panel: line 4's sum ── */}
      <NumWord y={140} size={60} num={fmt(count)} word="anchors" color={WHITE} opacity={countA} />
      <NumWord y={198} size={34} num="× 9" word="sources" color={INK} opacity={sumA(0)} />
      <NumWord y={252} size={34} num="= 16,470" word="possible" color={INK} opacity={sumA(1)} />
      <NumWord y={306} size={34} num="− 16,056" word="returned" color={BLUE_LIT} opacity={sumA(2)} />
      <line x1={930} x2={PX} y1={326} y2={326} stroke={INK} strokeOpacity={0.5 * sumA(2)} strokeWidth={2} />
      <NumWord y={408} size={84} num="414" word="missing" color={RED_LIT} wordColor={RED_LIT} weight={800} opacity={bigMissA} />
      <Label x={728} y={rowY(7) + 21} size={22} color={RED_LIT} weight={600} opacity={seedA}>
        1,524 of 1,830
      </Label>

      {/* ── line 6's sum ── */}
      <NumWord y={176} size={64} num={fmt(gen)} word="generated" color={BLUE_LIT} opacity={genA} />
      <NumWord y={250} size={40} num="+ 1,830" word="real" color={WHITE} weight={600} opacity={realA} />
      <line x1={880} x2={PX} y1={274} y2={274} stroke={INK} strokeOpacity={0.5 * totA} strokeWidth={2} />
      <NumWord y={350} size={64} num="= 17,886" word="videos" color={INK} weight={800} opacity={totA} />

      {/* ── the last image: the anchor, lit, on its own strip ── */}
      {finA > 0 && (
        <g opacity={clamp01(finA * 1.5)}>
          <AnchorFrame id={ID} name="fin" x={finR.x} y={finR.y} w={finR.w} h={finR.h} t={T} pin={1} pinGlow={0.6} film />
        </g>
      )}
      <Label x={640} y={170} size={46} anchor="middle" color={WHITE} weight={700} opacity={finText}>
        the real anchor stays fixed
      </Label>
    </g>
  );
}

const SOFTER = '#b7c2d3';

/** a number ending at the panel's edge with its word beside it, as one label */
function NumWord({ y, size, num, word, color, wordColor = DIM, weight = 700, opacity }: { y: number; size: number; num: string; word: string; color: string; wordColor?: string; weight?: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <text y={y} fontFamily={ui} fontSize={24} opacity={opacity}>
      <tspan x={PX} textAnchor="end" fontSize={size} fontWeight={weight} fill={color}>
        {num}
      </tspan>
      <tspan x={PX + 12} textAnchor="start" fontSize={24} fontWeight={500} fill={wordColor}>
        {word}
      </tspan>
    </text>
  );
}

export const vizScene = () => scene;
