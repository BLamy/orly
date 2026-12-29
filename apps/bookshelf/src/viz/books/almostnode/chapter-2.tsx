// almostnode, chapter 2: the memory tree. A disk dissolves into dust that becomes the root hub; the tree grows file
// tiles whose byte bars are drawn to scale, is walked by a read, copied into a five-cell snapshot tape, regrown as a
// twin inside a web worker, drifts when a folder is made, and rings its watcher bell.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  Bell,
  Branch,
  CastDefs,
  Chip,
  DIM,
  Disk,
  Example,
  GATE,
  GATE_LIT,
  Hub,
  INK,
  LayerStack,
  REQ_LIT,
  SOFT,
  TREE,
  TREE_LIT,
  Tile,
  Txt,
  along,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  stag,
  win,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'almostnode-2';
const D = voice.duration;
const v = voice;

// ── the example project (sizes in bytes, from the old scene's test) ────────
type Id = 'root' | 'src' | 'index' | 'main' | 'app' | 'style';
const FILES: { id: Id; name: string; bytes: number; path: string }[] = [
  { id: 'index', name: 'index.html', bytes: 561, path: '/index.html' },
  { id: 'main', name: 'main.jsx', bytes: 163, path: '/src/main.jsx' },
  { id: 'app', name: 'App.jsx', bytes: 305, path: '/src/App.jsx' },
  { id: 'style', name: 'style.css', bytes: 297, path: '/src/style.css' },
];
const BYTE_PX = 0.24; // px per byte for the byte bars
const PARENT: Record<Id, Id | null> = { root: null, src: 'root', index: 'root', main: 'src', app: 'src', style: 'src' };
const A: Record<Id, [number, number]> = { root: [640, 112], src: [430, 240], index: [880, 240], main: [230, 370], app: [430, 370], style: [630, 370] };
const B: Record<Id, [number, number]> = { root: [392, 128], src: [255, 240], index: [560, 240], main: [115, 360], app: [255, 360], style: [395, 360] };
const TW: Record<Id, [number, number]> = { root: [960, 184], src: [858, 264], index: [1080, 264], main: [752, 342], app: [858, 342], style: [964, 342] };
const ROOT_R = 46;
const SRC_R = 42;
const TILE_S = 72;
const KB = 0.85;
const GHOST: [number, number] = [402, 240];
const BOX = { x: 690, y: 92, w: 540, h: 362 };
const BELL: [number, number] = [116, 112];
const TAPE = ['/src', '/index.html', '/src/main.jsx', '/src/App.jsx', '/src/style.css'];
const TAPE_IDS: Id[] = ['src', 'index', 'main', 'app', 'style'];
const CELL = { w: 200, h: 50, gap: 10, y: 458 };
const cellX = (i: number) => 640 + (i - 2) * (CELL.w + CELL.gap);

// the disk's dust: points on its outline, each with a drift
const DUST = (() => {
  const rand = mulberry32(2024);
  const pts: { x: number; y: number; dx: number; dy: number; r: number; d: number }[] = [];
  const cx = 640;
  const top = 222;
  const rx = 140;
  const ry = 44;
  const h = 92;
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2;
    const k = rand();
    let x: number;
    let y: number;
    if (k < 0.4) {
      x = cx + Math.cos(a) * rx;
      y = top + Math.sin(a) * ry;
    } else if (k < 0.75) {
      x = cx + Math.cos(a) * rx;
      y = top + h + Math.abs(Math.sin(a)) * ry;
    } else {
      x = cx + (rand() < 0.5 ? -rx : rx);
      y = top + rand() * h;
    }
    const ang = Math.atan2(y - 280, x - cx) + (rand() - 0.5) * 0.9;
    const dist = 60 + rand() * 140;
    pts.push({ x, y, dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist - 30 * rand(), r: 2 + rand() * 3, d: rand() });
  }
  return pts;
})();

// ── the moments ─────────────────────────────────────────────────────────────
const t = {
  assumes: v.on(0, 'assumes'),
  disk: v.on(0, 'disk'),
  noDown: v.on(0, 'no down there'),
  thin: v.on(0, 'built out of thin air'),
  L1: v.at(1),
  trick: v.on(1, 'whole trick'),
  recursive: v.on(1, 'one recursive value'),
  either: v.on(1, 'A node is either'),
  file: v.on(1, 'a file'),
  raw: v.on(1, 'raw bytes'),
  dir: v.on(1, 'a directory'),
  map: v.on(1, 'map from names'),
  more: v.on(1, 'more nodes'),
  L2: v.at(2),
  hub: v.on(2, 'new hub'),
  parent: v.on(2, 'parent map'),
  L3: v.at(3),
  write: v.on(3, 'Write a file'),
  typed: v.on(3, 'typed array'),
  every: v.on(3, 'every byte'),
  L4: v.at(4),
  start: v.on(4, 'Start at the root'),
  segment: v.on(4, 'each path segment'),
  land: v.on(4, 'land on the node'),
  L5: v.at(5),
  back: v.on(5, 'bytes come straight back'),
  noDisk: v.on(5, 'No disk'),
  pointers: v.on(5, 'pointers chasing'),
  L6: v.at(6),
  flatten: v.on(6, 'flatten'),
  oneCall: v.on(6, 'in one call'),
  L7: v.at(7),
  ship: v.on(7, 'Ship'),
  worker: v.on(7, 'web worker'),
  regrows: v.on(7, 'exact same tree'),
  L8: v.at(8),
  written: v.on(8, 'file written'),
  sent: v.on(8, 'sent across'),
  renames: v.on(8, 'Renames'),
  folders: v.on(8, 'new folders'),
  not: v.on(8, 'are not'),
  drift: v.on(8, 'the copy'),
  L9: v.at(9),
  watchers: v.on(9, 'watchers'),
  under: v.on(9, 'everything under it'),
  subscribe: v.on(9, 'subscribe'),
  rings: v.on(9, 'every write'),
  remember: v.on(9, 'Remember'),
  hot: v.on(9, 'hot reload'),
  L10: v.at(10),
  struct: v.on(10, 'data structure'),
  manners: v.on(10, 'good manners'),
};
const APPEAR: Record<Id, number> = {
  root: 0,
  src: t.hub - 0.15,
  index: t.write + 0.2,
  main: t.write + 1.35,
  app: t.write + 1.95,
  style: t.write + 2.55,
};
const LAY = { at: t.L6 + 0.1, dur: 1.3 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** where a node of the original tree is, and how big */
function place(id: Id, T: number): { x: number; y: number; k: number } {
  const lay = win(T, LAY.at, LAY.dur, ease.move);
  let x = lerp(A[id][0], B[id][0], lay);
  let y = lerp(A[id][1], B[id][1], lay);
  let k = lerp(1, KB, lay);
  if (id === 'root') {
    // the hub made of dust: centre, then right (the directory half), then up to be the root
    const toRight = win(T, t.either, 1.0, ease.move);
    const toRoot = win(T, t.L2, 1.0, ease.move);
    const hx = lerp(lerp(640, 860, toRight), A.root[0], toRoot);
    const hy = lerp(lerp(280, 250, toRight), A.root[1], toRoot);
    x = lerp(hx, x, toRoot);
    y = lerp(hy, y, toRoot);
    const big = lerp(60, 80, win(T, t.trick - 0.1, 1.0, ease.move)) / ROOT_R;
    k = lerp(big, k, toRoot);
  }
  return { x, y, k };
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const breathe = 0.5 + 0.5 * Math.sin(T * 1.3);

  // ── line 0: the stack closes into band 1; the disk; its dust becomes the root ──
  const fold = win(T, 0.2, 1.0, ease.move);
  const toTop = win(T, 1.1, 1.0, ease.move);
  const bandOut = 1 - win(T, t.L1, 0.6);
  const diskIn = win(T, t.disk - 0.1, 0.5);
  const dissolve = win(T, t.noDown - 0.05, 1.6, ease.move);
  const gather = win(T, t.thin - 0.1, 1.2, ease.move);
  const hubR = win(T, t.thin + 0.6, 0.8, ease.pop);
  const lblDisk = Math.min(win(T, t.disk, 0.4), 1 - win(T, t.noDown - 0.1, 0.3));
  const lblNone = span(T, t.noDown, t.L1 + 0.6, 0.4, 0.4);

  // ── line 1: file and directory ──
  const l1Out = 1 - win(T, t.L2, 0.5);
  const title = Math.min(win(T, t.recursive - 0.1, 0.5), l1Out);
  const fileIn = win(T, t.either, 1.0, ease.move);
  const fileOp = Math.min(win(T, t.either, 0.4), l1Out);
  const bytesIn = Math.min(win(T, t.raw - 0.1, 0.8), l1Out);
  const dirLbl = Math.min(win(T, t.dir - 0.1, 0.5), l1Out);
  const kids = Math.min(win(T, t.map - 0.1, 1.0, ease.move), l1Out);

  // ── the tree ──
  const lay = win(T, LAY.at, LAY.dur, ease.move);
  const P = (id: Id) => place(id, T);
  const appear = (id: Id) => (id === 'root' ? 1 : win(T, APPEAR[id], 0.45, ease.pop));
  const rootR = ROOT_R * P('root').k * hubR;
  const orbit = Math.min(win(T, t.recursive - 0.3, 0.8, ease.move), 1 - win(T, t.either - 0.1, 0.9, ease.move));

  // chips (top left while the tree is big, top centre once it moves left)
  const chipA = (at: number, out: number) => span(T, at - 0.1, out, 0.35, 0.3);
  const curWrite = FILES.reduce((acc, f) => (T >= APPEAR[f.id] - 0.2 ? f : acc), FILES[0]);
  const writeChip = chipA(t.write, t.L4 - 0.1);
  const mkChip = chipA(t.L2 + 0.1, t.write - 0.15);
  const readChip = chipA(t.L4, t.L6);
  const exTag = win(T, t.write, 0.5);
  const mapCard = Math.min(win(T, t.parent - 0.15, 0.5), 1 - win(T, t.L6, 0.5));
  const mapRow2 = win(T, APPEAR.index, 0.4);
  const sizesOp = 1 - win(T, t.L6, 0.5);

  // ── line 4–5: the walk and the bytes back ──
  const walk = [t.start - 0.05, t.segment + 0.4, t.land - 0.1];
  const walkPts: [number, number][] = [
    [P('root').x, P('root').y],
    [P('src').x, P('src').y],
    [P('app').x, P('app').y],
  ];
  const hop1 = win(T, walk[1], 0.6, ease.move);
  const hop2 = win(T, walk[2], 0.6, ease.move);
  const dotOp = Math.min(win(T, walk[0], 0.3), 1 - win(T, t.L6, 0.4));
  const dot: [number, number] = hop2 > 0 ? along([walkPts[1], walkPts[2]], hop2) : along([walkPts[0], walkPts[1]], hop1);
  const seg = (i: number) => win(T, walk[i], 0.3);
  const walkLit = (i: number) => (i === 0 ? hop1 : hop2) * (1 - win(T, t.L6, 0.5));
  const bytesBack = win(T, t.back - 0.1, 1.0, ease.move);
  const backOp = Math.min(win(T, t.back - 0.1, 0.3), 1 - win(T, t.L6, 0.5));
  const backLbl = span(T, t.back + 0.6, t.L6, 0.4, 0.4);
  const ptrLbl = span(T, t.noDisk - 0.1, t.L6 + 0.3, 0.4, 0.4);
  const arrows = win(T, t.pointers - 0.1, 0.5) * (1 - win(T, t.L6, 0.5));

  // ── line 6–7: the snapshot tape and the twin ──
  const snapChip = span(T, t.flatten - 0.1, t.L7 + 1.2, 0.4, 0.4);
  const tapeP = win(T, t.flatten - 0.1, 2.2, ease.linear);
  const shipP = win(T, t.ship + 0.2, 1.4, ease.move);
  const tapeOp = 1 - win(T, t.ship + 1.2, 0.4);
  const entries = Math.min(win(T, t.oneCall - 0.1, 0.4), 1 - win(T, t.ship, 0.4));
  const boxIn = win(T, t.ship - 0.1, 0.7, ease.move);
  const regrow = win(T, t.regrows - 0.1, 1.8, ease.linear);
  const sameLbl = win(T, t.regrows + 0.8, 0.5);
  const offLbl = win(T, t.worker + 0.4, 0.5);

  // ── line 8: one file sent across; a new folder isn't ──
  const sendP = win(T, t.written - 0.1, 1.5, ease.move);
  const sendOp = span(T, t.written - 0.1, t.written + 1.5, 0.2, 0.3);
  const twinFlash = blip(T, t.written + 1.3, 0.9);
  const origFlash = blip(T, t.written - 0.15, 0.8);
  const sentLbl = Math.min(win(T, t.sent - 0.1, 0.4), 1 - win(T, t.L9 + 2.0, 0.4));
  const ghost = win(T, t.folders - 0.1, 0.6, ease.pop);
  const notLbl = Math.min(win(T, t.not - 0.15, 0.4), 1 - win(T, t.L9 + 2.0, 0.4));
  const drift = Math.min(win(T, t.drift - 0.1, 0.4, ease.pop), 1 - win(T, t.subscribe - 0.6, 0.4));

  // ── line 9: the bell ──
  const bellIn = win(T, t.watchers - 0.2, 0.6, ease.pop);
  const watchChip = win(T, t.subscribe - 0.1, 0.4);
  const cord = win(T, t.subscribe, 0.7, ease.draw);
  const ringAt = t.rings + 0.75;
  const pulse = win(T, t.rings - 0.05, 0.8, ease.linear);
  const pulseOp = span(T, t.rings - 0.05, t.rings + 0.8, 0.1, 0.15);
  const ringU = (T - ringAt) / 1.6;
  const ring = ringU > 0 && ringU < 1 ? Math.sin(ringU * Math.PI * 6) * 18 * (1 - ringU) : 0;
  const bellGlow = blip(T, ringAt, 1.6) + blip(T, t.remember + 0.2, 1.2) * 0.5;
  const appWrite = blip(T, t.rings - 0.15, 0.8);
  const ringLbl = Math.min(win(T, t.rings + 0.2, 0.4), 1 - win(T, t.L10 + 0.1, 0.4));
  const rememberLbl = Math.min(win(T, t.remember - 0.1, 0.4), 1 - win(T, t.L10 + 0.1, 0.4));
  const hotLbl = Math.min(win(T, t.hot - 0.1, 0.4), 1 - win(T, t.L10 + 0.1, 0.4));
  const directLbl = Math.min(win(T, t.under + 0.6, 0.4), 1 - win(T, t.L10 + 0.1, 0.4));

  // ── line 10 ──
  const fin1 = win(T, t.struct - 0.15, 0.5);
  const fin2 = win(T, t.manners - 0.1, 0.5);

  const nodeOp = (id: Id) => (id === 'root' ? 1 : appear(id));
  const lit = (id: Id) => {
    let l = 0;
    if (id === 'root') l = Math.max(seg(0) * (1 - hop1), 0.15 * breathe);
    if (id === 'src') l = hop1 * (1 - hop2) + blip(T, t.rings + 0.3, 0.6);
    if (id === 'app') l = hop2 * (1 - win(T, t.L6, 0.5));
    return l;
  };

  const twinNode = (id: Id, i: number) => stag(regrow, i, 6, 1.2);
  const ids: Id[] = ['root', 'src', 'index', 'main', 'app', 'style'];

  return (
    <g>
      <CastDefs uid={UID} />

      {/* line 0: the four layers close up into band 1 */}
      {fold < 1 && (
        <LayerStack cx={600} cy={318} w={640} bandH={84} gap={18} lit={[1, 0.3, 0.3, 0.3]} op={[1, 1 - fold, 1 - fold, 1 - fold]} rise={[1, 1 - fold, 1 - fold, 1 - fold]} nameSize={34} />
      )}
      {fold >= 1 && bandOut > 0.01 && (() => {
        const x = lerp(280, 440, toTop);
        const y = lerp(429, 56, toTop);
        const w = lerp(640, 400, toTop);
        const h = lerp(84, 64, toTop);
        return (
          <g opacity={bandOut}>
            <rect x={x} y={y} width={w} height={h} rx={16} fill={mix('#1e232b', TREE, 0.25)} stroke={TREE_LIT} strokeWidth={3} />
            <rect x={x + 12} y={y + 12} width={10} height={h - 24} rx={5} fill={TREE} />
            <Txt x={x + 56} y={y + h / 2 + 1} size={30} color={TREE_LIT} weight={800} font={mono}>1</Txt>
            <Txt x={x + 92} y={y + h / 2 + 1} size={34} color="#ffffff" weight={700} anchor="start">filesystem</Txt>
          </g>
        );
      })()}
      {diskIn > 0.01 && dissolve < 1 && (
        <g opacity={diskIn * (1 - dissolve)}>
          <Disk x={640} y={222} s={2} color={SOFT} />
          <Txt x={640} y={176} size={80} color={SOFT} weight={800} opacity={1 - dissolve * 2}>?</Txt>
        </g>
      )}
      {dissolve > 0.01 && gather < 1 && (
        <g>
          {DUST.map((p, i) => {
            const ox = p.x + p.dx * dissolve;
            const oy = p.y + p.dy * dissolve + Math.sin(T * 1.5 + p.d * 6) * 6 * dissolve;
            const g = clamp01((gather - p.d * 0.35) / 0.65);
            const x = lerp(ox, 640, g);
            const y = lerp(oy, 280, g);
            return <circle key={i} cx={x} cy={y} r={p.r * (1 - g * 0.5)} fill={mix(SOFT, TREE_LIT, Math.max(dissolve * 0.4, g))} opacity={(0.25 + 0.6 * (1 - dissolve * 0.5)) * (1 - g * g)} />;
          })}
        </g>
      )}
      <Txt x={640} y={436} size={36} color={INK} weight={600} opacity={lblDisk}>
        Node expects a disk
      </Txt>
      <Txt x={640} y={436} size={36} color={BAD} weight={700} opacity={lblNone}>
        the tab has none
      </Txt>

      {/* line 1: one recursive value */}
      <Txt x={640} y={92} size={44} color={TREE_LIT} weight={800} font={mono} opacity={title}>
        FSNode
      </Txt>
      {fileOp > 0.01 && (
        <g opacity={fileOp}>
          <Tile x={lerp(640, 400, fileIn)} y={lerp(280, 240, fileIn)} s={lerp(70, 150, fileIn)} uid={UID} />
          <g opacity={bytesIn}>
            {['3c', '21', '64', '6f', '63', '74', '79', '70'].map((b, i) => (
              <g key={i} transform={`translate(${210 + i * 48} ${376 + (1 - stag(bytesIn, i, 8, 2)) * 14})`} opacity={stag(bytesIn, i, 8, 2)}>
                <rect x={0} y={-21} width={44} height={42} rx={6} fill="#132238" stroke={TREE_LIT} strokeWidth={1.5} />
                <Txt x={22} y={1} size={22} color={INK} font={mono} weight={600}>{b}</Txt>
              </g>
            ))}
          </g>
          <Txt x={400} y={452} size={32} color={INK} weight={700} opacity={win(T, t.file - 0.1, 0.4)}>
            file: raw bytes
          </Txt>
        </g>
      )}
      {kids > 0.01 && (
        <g opacity={kids}>
          <Branch a={[860, 250]} b={[770, 380]} u={kids} />
          <Branch a={[860, 250]} b={[950, 380]} u={kids} />
          <Hub x={770} y={380} r={32 * kids} uid={UID} />
          <Tile x={950} y={380} s={56 * kids} uid={UID} />
          <Txt x={860} y={452} size={32} color={INK} weight={700} opacity={dirLbl}>
            directory: name → node
          </Txt>
        </g>
      )}
      {kids <= 0.01 && dirLbl > 0.01 && (
        <Txt x={860} y={452} size={32} color={INK} weight={700} opacity={dirLbl}>
          directory: name → node
        </Txt>
      )}

      {/* one recursive value: small copies of the node circling it */}
      {orbit > 0.01 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const p = P('root');
          const a = T * 0.7 + (i * Math.PI) / 3;
          const rr = 170 * orbit;
          const x = p.x + Math.cos(a) * rr;
          const y = p.y + Math.sin(a) * rr * 0.62;
          return i % 2 === 0 ? (
            <Hub key={i} x={x} y={y} r={20} uid={UID} opacity={orbit} />
          ) : (
            <Tile key={i} x={x} y={y} s={34} uid={UID} opacity={orbit} />
          );
        })}

      {/* the root's own map */}
      {mapCard > 0.01 && (
        <g opacity={mapCard}>
          <rect x={740} y={52} width={210} height={40 + 38 * (mapRow2 > 0.01 ? 2 : 1) + 6} rx={12} fill="#101a28" stroke={rgba(TREE_LIT, 0.8)} strokeWidth={2} />
          <Txt x={845} y={72} size={22} color={TREE_LIT} weight={700} font={mono}>children: Map</Txt>
          <line x1={740} y1={92} x2={950} y2={92} stroke={rgba(TREE_LIT, 0.4)} />
          <Txt x={758} y={112} size={24} color={mix(INK, REQ_LIT, seg(1) * (1 - hop2))} font={mono} weight={700} anchor="start">src/ →</Txt>
          <Txt x={758} y={150} size={24} color={INK} font={mono} weight={700} anchor="start" opacity={mapRow2}>index.html →</Txt>
          <line x1={740} y1={80} x2={A.root[0] + 46} y2={A.root[1] - 10} stroke={rgba(TREE_LIT, 0.5)} strokeWidth={2} strokeDasharray="4 5" opacity={1 - lay} />
        </g>
      )}

      {/* the tree: branches, then nodes */}
      {ids.map((id) => {
        const p = PARENT[id];
        if (!p) return null;
        const a = P(p);
        const b = P(id);
        const u = id === 'src' ? win(T, APPEAR.src - 0.3, 0.4, ease.draw) : win(T, APPEAR[id] - 0.3, 0.35, ease.draw);
        const wl = id === 'src' ? walkLit(0) : id === 'app' ? walkLit(1) : 0;
        return <Branch key={id} a={[a.x, a.y]} b={[b.x, b.y]} u={u} lit={Math.max(wl, id === 'src' || id === 'app' ? pulseOp * 0.9 : 0)} />;
      })}
      {ghost > 0.01 && (
        <g>
          <Branch a={[P('root').x, P('root').y]} b={GHOST} u={ghost} dashed />
          <Hub x={GHOST[0]} y={GHOST[1]} r={36 * ghost} uid={UID} dashed label="new/" labelSize={22} />
        </g>
      )}
      {arrows > 0.01 &&
        [0, 1].map((i) => {
          const a = walkPts[i];
          const b = walkPts[i + 1];
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const r = i === 0 ? SRC_R * P('src').k : (TILE_S * P('app').k) / 2;
          const tip: [number, number] = [b[0] - Math.cos(ang) * r, b[1] - Math.sin(ang) * r];
          return (
            <g key={i} opacity={arrows}>
              <line x1={a[0]} y1={a[1]} x2={tip[0]} y2={tip[1]} stroke={REQ_LIT} strokeWidth={4} strokeDasharray="10 8" strokeDashoffset={-T * 30} />
              <path d={`M ${tip[0]} ${tip[1]} l ${-Math.cos(ang - 0.45) * 18} ${-Math.sin(ang - 0.45) * 18} M ${tip[0]} ${tip[1]} l ${-Math.cos(ang + 0.45) * 18} ${-Math.sin(ang + 0.45) * 18}`} stroke={REQ_LIT} strokeWidth={4} strokeLinecap="round" />
            </g>
          );
        })}
      {ids.map((id) => {
        const p = P(id);
        const op = nodeOp(id);
        if (id === 'root') {
          return (
            <Hub key={id} x={p.x} y={p.y} r={rootR} uid={UID} lit={lit(id)} label={T > t.L2 + 0.6 ? '/' : undefined} labelSize={30} labelOpacity={win(T, t.L2 + 0.6, 0.4)} />
          );
        }
        if (id === 'src') {
          return <Hub key={id} x={p.x} y={p.y} r={SRC_R * p.k * op} uid={UID} lit={lit(id)} label="src/" labelSize={lerp(24, 22, lay)} labelOpacity={op} />;
        }
        const f = FILES.find((ff) => ff.id === id);
        if (!f) return null;
        const flash = id === 'app' ? Math.max(origFlash, appWrite) : 0;
        return (
          <Tile key={id} x={p.x} y={p.y} s={TILE_S * p.k * op} uid={UID} lit={lit(id)} flash={flash} label={f.name} labelSize={lerp(24, 22, lay)} labelOpacity={op} />
        );
      })}

      {/* byte bars, to scale: 0.24 px per byte */}
      {sizesOp > 0.01 &&
        FILES.map((f, i) => {
          const p = P(f.id);
          const g = win(T, t.typed - 0.1 + i * 0.25, 0.7, ease.move);
          if (g <= 0.01) return null;
          const w = f.bytes * BYTE_PX * g;
          const y = p.y + TILE_S / 2 + 46;
          const x0 = p.x - (f.bytes * BYTE_PX) / 2;
          return (
            <g key={f.id} opacity={sizesOp}>
              <rect x={x0} y={y - 7} width={w} height={14} rx={3} fill={TREE_LIT} opacity={0.9 + blip(T, t.every + i * 0.15, 0.8) * 0.1} />
              {Array.from({ length: Math.floor(w / 6) }, (_, k) => (
                <line key={k} x1={x0 + (k + 1) * 6} y1={y - 7} x2={x0 + (k + 1) * 6} y2={y + 7} stroke="#173352" strokeWidth={1} />
              ))}
              <Txt x={p.x} y={y + 28} size={22} color={SOFT} font={mono} weight={600} opacity={win(T, t.typed + 0.5 + i * 0.25, 0.4)}>
                {`${f.bytes} B`}
              </Txt>
            </g>
          );
        })}
      <Example x={lerp(880, 60, lay)} y={lerp(394, 62, lay)} anchor={lay > 0.5 ? 'start' : 'middle'} opacity={exTag * (lay > 0.45 && lay < 0.55 ? 0 : 1)}>
        an example project
      </Example>

      {/* chips */}
      <Chip x={80} y={66} anchor="start" text="mkdirSync('/src')" size={26} rim={TREE_LIT} opacity={mkChip} />
      <Chip x={80} y={66} anchor="start" text={`writeFileSync('${curWrite.path}', …)`} size={24} rim={TREE_LIT} opacity={writeChip} />
      {readChip > 0.01 && (
        <g opacity={readChip}>
          <rect x={80} y={66 - 21} width={430} height={42} rx={16} fill="#151a22" stroke={TREE_LIT} strokeWidth={2} />
          <text x={98} y={67} fontSize={24} fontFamily={mono} fontWeight={600} dominantBaseline="middle">
            <tspan fill={INK}>readFileSync('</tspan>
            <tspan fill={mix(INK, REQ_LIT, seg(0))}>/</tspan>
            <tspan fill={mix(INK, REQ_LIT, seg(1))}>src</tspan>
            <tspan fill={mix(INK, REQ_LIT, seg(1))}>/</tspan>
            <tspan fill={mix(INK, REQ_LIT, seg(2))}>App.jsx</tspan>
            <tspan fill={INK}>')</tspan>
          </text>
        </g>
      )}
      {/* the walking dot */}
      {dotOp > 0.01 && (
        <g opacity={dotOp}>
          <circle cx={dot[0]} cy={dot[1]} r={22} fill={rgba(REQ_LIT, 0.25)} />
          <circle cx={dot[0]} cy={dot[1]} r={11} fill={REQ_LIT} stroke="#eaffea" strokeWidth={2} />
        </g>
      )}
      {/* the same bytes back to the call */}
      {backOp > 0.01 && (() => {
        const from = P('app');
        const x = lerp(from.x - (305 * BYTE_PX) / 2, 98, bytesBack);
        const y = lerp(from.y + TILE_S / 2 + 46, 112, bytesBack);
        return (
          <g opacity={backOp}>
            <rect x={x} y={y - 7} width={305 * BYTE_PX} height={14} rx={3} fill={REQ_LIT} />
            <Txt x={x + 305 * BYTE_PX + 14} y={y} size={24} color={INK} weight={600} anchor="start" opacity={backLbl}>
              305 B · the same bytes back
            </Txt>
          </g>
        );
      })()}
      <Txt x={200} y={180} size={28} color={REQ_LIT} weight={700} opacity={ptrLbl}>
        no disk, just pointers
      </Txt>

      {/* line 6: the snapshot tape */}
      <Chip x={640} y={62} text="toSnapshot() — one call" size={26} rim={TREE_LIT} opacity={snapChip} />
      {tapeP > 0.01 && tapeOp > 0.01 &&
        TAPE.map((path, i) => {
          const u = stag(tapeP, i, 5, 1.4);
          if (u <= 0.01) return null;
          const src = place(TAPE_IDS[i], T);
          const cx = lerp(src.x, cellX(i), ease.move(u));
          const cy = lerp(src.y, CELL.y, ease.move(u));
          const w = lerp(40, CELL.w, ease.move(u));
          // then into the worker box
          const gx = lerp(cx, 960, shipP);
          const gy = lerp(cy, 400, shipP);
          const gw = lerp(w, 60, shipP);
          return (
            <g key={path} opacity={tapeOp}>
              <rect x={gx - gw / 2} y={gy - CELL.h / 2} width={gw} height={CELL.h} rx={10} fill="#0f2036" stroke={TREE_LIT} strokeWidth={2} />
              <Txt x={gx} y={gy + 1} size={22} color={INK} font={mono} weight={600} opacity={clamp01((u - 0.6) / 0.4) * (1 - shipP)}>
                {path}
              </Txt>
            </g>
          );
        })}
      <Txt x={640} y={CELL.y + 54} size={26} color={SOFT} weight={600} opacity={entries}>
        5 entries
      </Txt>

      {/* line 7: the web worker and the twin */}
      {boxIn > 0.01 && (
        <g opacity={boxIn} transform={`translate(${lerp(60, 0, boxIn)} 0)`}>
          <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx={22} fill="rgba(74,144,217,0.07)" stroke={rgba(TREE_LIT, 0.7)} strokeWidth={2.5} />
          <Txt x={BOX.x + BOX.w / 2} y={BOX.y + 34} size={30} color={INK} weight={700}>
            web worker
          </Txt>
          {ids.map((id, i) => {
            const p = PARENT[id];
            const u = twinNode(id, i);
            if (!p || u <= 0.01) return null;
            return <Branch key={`b${id}`} a={TW[p]} b={TW[id]} u={u} />;
          })}
          {ids.map((id, i) => {
            const u = twinNode(id, i);
            if (u <= 0.01) return null;
            const [x, y] = TW[id];
            if (id === 'root' || id === 'src') return <Hub key={id} x={x} y={y} r={(id === 'root' ? 32 : 29) * ease.pop(u)} uid={UID} />;
            return <Tile key={id} x={x} y={y} s={50 * ease.pop(u)} uid={UID} flash={id === 'app' ? twinFlash : 0} />;
          })}
          <Txt x={BOX.x + BOX.w / 2} y={BOX.y + 308} size={28} color={TREE_LIT} weight={600} opacity={sameLbl}>
            same tree, regrown
          </Txt>
          <Txt x={BOX.x + BOX.w / 2} y={BOX.y + 340} size={22} color={DIM} weight={500} font={mono} opacity={offLbl}>
            off by default: useWorker
          </Txt>
        </g>
      )}

      {/* line 8: a write is sent across */}
      {sendOp > 0.01 && (() => {
        const a = B.app;
        const b = TW.app;
        const pts: [number, number][] = [];
        for (let k = 0; k <= 24; k++) {
          const u = k / 24;
          const x = lerp(a[0], b[0], u);
          const y = lerp(a[1] + 36, b[1] + 30, u) + Math.sin(u * Math.PI) * 50;
          pts.push([x, y]);
        }
        const [px, py] = along(pts, sendP);
        return (
          <g opacity={sendOp}>
            <path d={`M ${pts.map((p) => p.join(' ')).join(' L ')}`} fill="none" stroke={rgba(REQ_LIT, 0.6)} strokeWidth={3} strokeDasharray="6 8" />
            <rect x={px - 14} y={py - 14} width={28} height={28} rx={5} fill={REQ_LIT} stroke="#eaffea" strokeWidth={2} />
          </g>
        );
      })()}
      <Txt x={640} y={482} size={30} color={REQ_LIT} weight={700} opacity={sentLbl}>
        write, delete: sent
      </Txt>
      <Txt x={640} y={520} size={30} color={BAD} weight={700} opacity={notLbl}>
        rename, new folder: not sent
      </Txt>
      {drift > 0.01 && (
        <g opacity={drift}>
          <rect x={640 - 170} y={62 - 24} width={340} height={48} rx={24} fill="rgba(251,113,133,0.12)" stroke={BAD} strokeWidth={2} />
          <Txt x={640} y={63} size={28} color={BAD} weight={800}>
            ≠ the copy can drift
          </Txt>
        </g>
      )}

      {/* line 9: the watcher bell */}
      {cord > 0.01 && (
        <path
          d={`M ${BELL[0] + 30} ${BELL[1] + 56} Q ${BELL[0] + 70} ${BELL[1] + 140} ${B.src[0] - 34} ${B.src[1] + 4}`}
          fill="none"
          stroke={GATE}
          strokeWidth={3}
          strokeDasharray={220}
          strokeDashoffset={220 * (1 - cord)}
        />
      )}
      {pulseOp > 0.01 && (() => {
        const pts: [number, number][] = [
          [B.app[0], B.app[1]],
          [B.src[0], B.src[1]],
          [BELL[0] + 30, BELL[1] + 56],
        ];
        const [px, py] = along(pts, pulse);
        return <circle cx={px} cy={py} r={12} fill={GATE_LIT} opacity={pulseOp} stroke="#fff4cc" strokeWidth={2} />;
      })()}
      <Bell x={BELL[0]} y={BELL[1]} s={0.92} uid={UID} ring={ring + Math.sin(T * 0.9) * 1.5} opacity={bellIn} glow={bellGlow} />
      <Chip x={640} y={62} text="watch('/src', recursive)" size={26} rim={GATE} color={GATE_LIT} opacity={watchChip} />
      <Txt x={640} y={482} size={30} color={GATE_LIT} weight={700} opacity={ringLbl}>
        write → bell rings
      </Txt>
      <Txt x={568} y={108} size={22} color={SOFT} weight={500} opacity={directLbl}>
        not recursive:
      </Txt>
      <Txt x={568} y={135} size={22} color={SOFT} weight={500} opacity={directLbl}>
        direct children only
      </Txt>
      <Txt x={640} y={520} size={30} color={INK} weight={700} opacity={rememberLbl}>
        remember the bell
        <tspan fill={DIM} fontWeight={500} opacity={hotLbl}>{'  · hot reload'}</tspan>
      </Txt>

      {/* line 10 */}
      <Txt x={640} y={482} size={34} color={INK} weight={800} opacity={fin1}>
        a filesystem = a data structure
      </Txt>
      <Txt x={640} y={522} size={28} color={TREE_LIT} weight={600} opacity={fin2}>
        files: bytes · directories: maps
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
