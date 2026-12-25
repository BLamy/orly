// The AMX Path, chapter 3: the cache pyramid; scattered weights become tidy bricks and climb from main memory to the tiles.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_DEEP,
  AMBER_LIT,
  DIM,
  FloorBlock,
  GREEN,
  GREEN_LIT,
  INK,
  Label,
  MONO,
  RED,
  clamp,
  lerp,
  pyramidFloors,
  rectsPath,
  seg,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// The pyramid: base floor is main memory, tip is the tile registers.
// ---------------------------------------------------------------------------
const PCX = 430;
const FLOORS = pyramidFloors(PCX, 560); // mem, l3, l2, l1, tiles
const [MEM, L3, L2, L1, TIP] = FLOORS;
const right = (i: number): number => FLOORS[i].x + FLOORS[i].w;
const mid = (i: number): number => FLOORS[i].y + FLOORS[i].h / 2;

const CAM_BASE: CameraState = { x: PCX, y: 482, k: 1.7 };

// ---------------------------------------------------------------------------
// One expert's block of weights: 8 rows × 32 columns of cells, eight bricks of
// 4 × 8 (a sketch, not the real 16 × 64 sizes). File order is row by row; the
// tile-friendly order is brick by brick, column by column.
// ---------------------------------------------------------------------------
type R4 = [number, number, number, number];
interface Cell {
  br: number;
  bc: number;
  r: number;
  c: number;
  file: R4;
  row: R4;
  grid: R4;
  l2: R4;
}
const SNAKE_W = 40; // cells per memory line in file order
const FILE_PITCH = 15;
const BR_PITCH = 75;
const BR_CW = 8.4;
const GRID_BW = 130;
const GRID_CW = GRID_BW / 8;
const TASK_BC = 1; // the column that becomes the task
const L2_BLOCK: R4 = [PCX - 65, L2.y + 22, 130, 40];
const readIndex = (br: number, bc: number): number => bc * 2 + br;
const brickRowX = (k: number): number => 132 + k * BR_PITCH;
const gridX = (bc: number): number => 140 + bc * (GRID_BW + 20);
const gridY = (br: number): number => 466 + br * 46;

const CELLS: Cell[] = [];
for (let R = 0; R < 8; R++)
  for (let C = 0; C < 32; C++) {
    const f = R * 32 + C;
    const br = Math.floor(R / 4);
    const bc = Math.floor(C / 8);
    const r = R % 4;
    const c = C % 8;
    const k = readIndex(br, bc);
    CELLS.push({
      br,
      bc,
      r,
      c,
      file: [130 + (f % SNAKE_W) * FILE_PITCH, 466 + Math.floor(f / SNAKE_W) * 12, FILE_PITCH - 2, 10],
      row: [brickRowX(k) + c * BR_CW, 488 + r * 10, BR_CW - 1.4, 8.6],
      grid: [gridX(bc) + c * GRID_CW, gridY(br) + r * 10, GRID_CW - 2, 8.6],
      l2: [L2_BLOCK[0] + c * GRID_CW, L2_BLOCK[1] + r * 10, GRID_CW - 2, 8.6],
    });
  }
const SHADES = [AMBER_LIT, '#b5802c', AMBER, '#8a5d1a'];

// the file-order thread: through every cell in the order it sits in the file
const THREAD = (() => {
  let d = '';
  for (let line = 0; line < 7; line++) {
    const y = 466 + line * 12 + 5;
    const n = Math.min(SNAKE_W, 256 - line * SNAKE_W);
    d += `M${130} ${y}H${130 + (n - 1) * FILE_PITCH + 10}`;
  }
  return d;
})();

// Threads of the scheduler: slices dealt at first, then drained; one runs dry.
const LANES = [6, 6, 3, 6];
const RATES = [1.0, 0.8, 1.8, 0.9];
const LANE_X = 880;
const LANE_Y = 400;
const LANE_STEP = 38;
const SLICE = 34;
const EXPERTS = 6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const build = tl.channel('build', 0);
  const lat = tl.channel('lat', 0);
  const ratio = tl.channel('ratio', 0);
  const cells = tl.channel('cells', 0);
  const thread = tl.channel('thread', 0);
  const fileTag = tl.channel('fileTag', 0);
  const want = tl.channel('want', 0);
  const fetch = tl.channel('fetch', 0);
  const miss = tl.channel('miss', 0);
  const missTag = tl.channel('missTag', 0);
  const starve = tl.channel('starve', 0);
  const arrange = tl.channel('arrange', 0);
  const frames = tl.channel('frames', 0);
  const align = tl.channel('align', 0);
  const order = tl.channel('order', 0);
  const fold = tl.channel('fold', 0);
  const task = tl.channel('task', 0);
  const lift = tl.channel('lift', 0);
  const l2Tag = tl.channel('l2Tag', 0);
  const rise = tl.channel('rise', 0);
  const riseTag = tl.channel('riseTag', 0);
  const stay = tl.channel('stay', 0);
  const pieces = tl.channel('pieces', 0);
  const once = tl.channel('once', 0);
  const piecesTag = tl.channel('piecesTag', 0);
  const sched = tl.channel('sched', 0);
  const fuseA = tl.channel('fuseA', 0);
  const fuseB = tl.channel('fuseB', 0);
  const twoTag = tl.channel('twoTag', 0);
  const deal = tl.channel('deal', 0);
  const drain = tl.channel('drain', 0);
  const steal = tl.channel('steal', 0);
  const stealTag = tl.channel('stealTag', 0);
  const tok = tl.channel('tok', 0);
  const tokRows = tl.channel('tokRows', 0);
  const vec = tl.channel('vec', 0);
  const rule = tl.channel('rule', 0);
  const recap = tl.channel('recap', 0);
  const nextT = tl.channel('nextT', 0);
  const alignTag = tl.channel('alignTag', 0);
  const expTag = tl.channel('expTag', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · the pyramid builds, floor by floor; latencies and steps
  tl.tween(build, 5, { at: voice.on(0, 'main'), dur: voice.after(0, 'registers') - voice.on(0, 'main'), ease: ease.linear });
  tl.tween(lat, 1, { at: voice.on(0, 'smaller'), dur: 1.4, ease: ease.linear });
  tl.tween(ratio, 1, { at: voice.on(0, 'three'), dur: 1.1, ease: ease.linear });

  // 1 · weights in file order; a tile wants a grid; misses fall through every floor
  tl.tween(cam, CAM_BASE, { at: voice.on(1, 'Expert'), dur: 1.3, ease: ease.move });
  tl.tween(cells, 1, { at: voice.on(1, 'Expert'), dur: 1.2, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(1, 'file'), dur: 1.2, ease: ease.draw });
  tl.tween(fileTag, 1, { at: voice.on(1, 'file'), dur: 0.5, ease: ease.enter });
  tl.tween(want, 1, { at: voice.on(1, 'terrible'), dur: 0.6, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, 'Feeding'), dur: 1.2, ease: ease.move });
  tl.tween(thread, 0, { at: voice.on(1, 'Feeding'), dur: 0.5, ease: ease.enter });
  tl.tween(fileTag, 0, { at: voice.on(1, 'Feeding'), dur: 0.4, ease: ease.enter });
  tl.tween(fetch, 1, { at: voice.on(1, 'scattered'), dur: 0.8, ease: ease.draw });
  tl.tween(miss, 1, { at: voice.on(1, 'cache'), dur: 1.6, ease: ease.linear });
  tl.tween(missTag, 1, { at: voice.on(1, 'cache'), dur: 0.4, ease: ease.enter });
  tl.tween(starve, 1, { at: voice.on(1, 'erase'), dur: 0.6, ease: ease.move });

  // 2 · rearranged once, at load time, into bricks
  const a = voice.on(2, 'load');
  tl.tween(want, 0, { at: a - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(fetch, 0, { at: a - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(missTag, 0, { at: a - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(starve, 0, { at: a - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lat, 0, { at: a - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(ratio, 0, { at: a - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(cam, CAM_BASE, { at: a - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(arrange, 1, { at: voice.on(2, 'rearranges'), dur: 2.0, ease: ease.move });
  tl.tween(frames, 1, { at: voice.on(2, 'tile-shaped'), dur: 0.7, ease: ease.enter });
  tl.tween(align, 1, { at: voice.on(2, 'aligned'), dur: 0.8, ease: ease.draw });
  tl.tween(alignTag, 1, { at: voice.on(2, 'sixty'), dur: 0.5, ease: ease.enter });
  tl.tween(order, 1, { at: voice.on(2, 'exactly'), dur: 1.4, ease: ease.linear });

  // 3 · work climbs: a column is a task, a block to L2, tiles to the registers
  const inf = voice.at(3);
  tl.tween(align, 0, { at: inf, dur: 0.4, ease: ease.enter });
  tl.tween(order, 0, { at: inf, dur: 0.4, ease: ease.enter });
  tl.tween(alignTag, 0, { at: inf, dur: 0.4, ease: ease.enter });
  tl.tween(cam, CAMERA_HOME, { at: inf, dur: 1.3, ease: ease.move });
  tl.tween(fold, 1, { at: voice.on(3, 'climbs'), dur: 1.2, ease: ease.move });
  tl.tween(task, 1, { at: voice.on(3, 'column'), dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(3, 'block'), dur: 2.0, ease: ease.move });
  tl.tween(l2Tag, 1, { at: voice.on(3, 'per'), dur: 0.5, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(3, 'tiles') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(riseTag, 1, { at: voice.on(3, 'tiles'), dur: 0.5, ease: ease.enter });

  // 4 · it stays in L2; each weight one trip to slow memory
  tl.tween(stay, 1, { at: voice.on(4, 'stays') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(l2Tag, 0, { at: voice.on(4, 'Inputs') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(pieces, 1, { at: voice.on(4, 'Inputs'), dur: 0.6, ease: ease.move });
  tl.tween(piecesTag, 1, { at: voice.on(4, 'Inputs'), dur: 0.3, ease: ease.enter });
  tl.tween(pieces, 2, { at: voice.on(4, 'weights'), dur: 0.5, ease: ease.move });
  tl.tween(pieces, 3, { at: voice.on(4, 'partial'), dur: 0.6, ease: ease.move });
  tl.tween(task, 0, { at: voice.on(4, 'Every') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(once, 1, { at: voice.on(4, 'Every'), dur: 0.6, ease: ease.enter });

  // 5 · above the cores: fuse, split fine, steal
  const sc = voice.at(5);
  tl.tween(once, 0, { at: sc - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(riseTag, 0, { at: sc - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(piecesTag, 0, { at: sc - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(sched, 1, { at: sc, dur: 0.8, ease: ease.enter });
  tl.tween(fuseA, 1, { at: voice.on(5, 'fuses'), dur: 1.6, ease: ease.move });
  tl.tween(expTag, 1, { at: voice.on(5, 'every') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fuseB, 1, { at: voice.on(5, 'every'), dur: 1.2, ease: ease.move });
  tl.tween(twoTag, 1, { at: voice.on(5, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(deal, 1, { at: voice.on(5, 'splits'), dur: 1.0, ease: ease.move });
  const dr = voice.on(5, 'splits') + 1.0;
  tl.tween(drain, voice.end(5) + 0.6 - dr, { at: dr, dur: voice.end(5) + 0.6 - dr, ease: ease.linear });
  tl.tween(steal, 1, { at: voice.on(5, 'steal') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(stealTag, 1, { at: voice.on(5, 'steal'), dur: 0.5, ease: ease.enter });

  // 6 · tiles hate small work: one token → vector unit; a long prompt → tiles
  const t6 = voice.at(6);
  tl.tween(sched, 0, { at: t6 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(tok, 1, { at: t6, dur: 0.7, ease: ease.enter });
  tl.tween(tokRows, 1, { at: voice.on(6, 'one'), dur: 0.5, ease: ease.move });
  tl.tween(vec, 1, { at: voice.on(6, 'switches'), dur: 0.8, ease: ease.move });
  tl.tween(vec, 0, { at: voice.on(6, 'back'), dur: 0.6, ease: ease.move });
  tl.tween(tokRows, 13, { at: voice.on(6, 'long'), dur: 1.0, ease: ease.move });
  tl.tween(rule, 1, { at: voice.on(6, 'more'), dur: 0.6, ease: ease.enter });

  // 7 · five tags along the pyramid
  const r7 = voice.at(7);
  tl.tween(tok, 0, { at: r7 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(recap, 1, { at: voice.on(7, 'Layout'), dur: 0.5, ease: ease.enter });
  tl.tween(recap, 2, { at: voice.on(7, 'locality'), dur: 0.5, ease: ease.enter });
  tl.tween(recap, 3, { at: voice.on(7, 'fusion'), dur: 0.5, ease: ease.enter });
  tl.tween(recap, 4, { at: voice.on(7, 'theft'), dur: 0.5, ease: ease.enter });
  tl.tween(recap, 5, { at: voice.on(7, 'mode'), dur: 0.5, ease: ease.enter });
  tl.tween(nextT, 1, { at: voice.on(7, 'next'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, build, lat, ratio, cells, thread, fileTag, want, fetch, miss, missTag, starve,
    arrange, frames, align, order, fold, task, lift, l2Tag, rise, riseTag, stay, pieces, once, piecesTag,
    sched, fuseA, fuseB, twoTag, deal, drain, steal, stealTag, tok, tokRows, vec, rule, recap, nextT, alignTag, expTag,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
const lerpR = (a: R4, b: R4, u: number): R4 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];
const toS = (c: CameraState, x: number, y: number): [number, number] => [640 + c.k * (x - c.x), 360 + c.k * (y - c.y)];
const MISS_ORDER: Record<string, number> = { l1: 0, l2: 1, l3: 2, mem: 3, tiles: -9 };
const SHUTTLE = 1.4;

/** where a lane's queue stands after `t` seconds of draining */
function laneLeft(l: number, t: number, stolen: number): number {
  const base = LANES[l] + (l === 2 ? stolen : 0) - (l === 0 ? stolen : 0);
  return Math.max(0, base - RATES[l] * t);
}

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const k = cam.k;
  const build = s.get(scene.build);
  const cellsOn = s.get(scene.cells);
  const arrange = smooth(clamp(s.get(scene.arrange)));
  const fold = smooth(clamp(s.get(scene.fold)));
  const lift = s.get(scene.lift);
  const rise = s.get(scene.rise);
  const stay = s.get(scene.stay);
  const pieces = s.get(scene.pieces);
  const miss = s.get(scene.miss);
  const want = s.get(scene.want);
  const task = s.get(scene.task);
  const recap = s.get(scene.recap);
  const home = k < 1.04 ? 1 : 0;
  const starve = s.get(scene.starve);

  // per-cell positions
  const groups: R4[][] = [[], [], [], [], [], [], [], []];
  const wanted: R4[] = [];
  const lifted: R4[] = [];
  for (const cl of CELLS) {
    let r = lerpR(cl.file, cl.row, arrange);
    if (fold > 0) r = lerpR(r, cl.grid, fold);
    const isBlock = cl.br === 0 && cl.bc === TASK_BC;
    if (isBlock && lift > 0) {
      const u = smooth(clamp(lift));
      const arc: R4 = lerpR(r, cl.l2, u);
      arc[1] -= Math.sin(u * Math.PI) * 30;
      lifted.push(arc);
      continue;
    }
    groups[cl.bc + 4 * cl.br].push(r);
    if (cl.br === 0 && cl.bc === 0) wanted.push(r);
  }

  // the block in L2 splits into inputs | weights | partial results
  const pIn = clamp(pieces);
  const pRes = clamp(pieces - 2);
  const blockShift = 0;

  // the scheduler's chips
  const fuseA = smooth(clamp(s.get(scene.fuseA)));
  const fuseB = smooth(clamp(s.get(scene.fuseB)));
  const deal = smooth(clamp(s.get(scene.deal)));
  const drain = s.get(scene.drain);
  const stealP = s.get(scene.steal);

  return (
    <g>
      <defs>
        <radialGradient id="kt-amx-path-3-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#6aa2e0" stopOpacity={0.16} />
          <stop offset="1" stopColor="#6aa2e0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={PCX} cy={380} rx={460} ry={260} fill="url(#kt-amx-path-3-glow)" />

      <Camera {...cam}>
        {/* floors */}
        {FLOORS.map((f, i) => {
          const b = clamp(build - i);
          const m = clamp(1 - Math.abs(miss * 5 - MISS_ORDER[f.key]) * 1.2) * (miss > 0 && miss < 1 ? 1 : 0);
          const glow = f.key === 'l2' ? Math.max(stay, recap >= 2 && recap < 3 ? recap - 1 : recap >= 3 ? 1 : 0) : f.key === 'tiles' ? clamp(rise) * (1 - 0.6 * starve) : 0;
          return <FloorBlock key={f.key} f={f} i={i} id="kt-amx-path-3" build={b} miss={m} glow={glow} />;
        })}
        {/* rising motes: the slow life of the building */}
        {build > 4.5 &&
          Array.from({ length: 10 }, (_, j) => {
            const u = (life * 0.07 + j / 10) % 1;
            const y = lerp(MEM.y + 20, TIP.y + 30, u);
            const halfW = lerp(MEM.w / 2 - 40, TIP.w / 2 - 20, u);
            const x = PCX + Math.sin(j * 2.3 + life * 0.3) * halfW * 0.8;
            return <circle key={j} cx={x} cy={y} r={2.2} fill="#cfe2fb" opacity={0.35 * Math.sin(u * Math.PI)} />;
          })}
        {/* tile slots at the tip */}
        {(() => {
          const b = clamp(build - 4);
          if (b <= 0.01) return null;
          const n = 4;
          const filled = rise >= 1 ? 2 : 0;
          return (
            <g opacity={b}>
              {Array.from({ length: n }, (_, i) => {
                const x = PCX - 66 + i * 34;
                const on = i < filled || (recap >= 5 && i < 3);
                return (
                  <rect key={i} x={x} y={TIP.y + 24} width={26} height={26} rx={3} fill={on ? GREEN_LIT : '#0c1410'} opacity={on ? 1 - 0.6 * starve : 0.9} stroke={GREEN_LIT} strokeWidth={1.5} />
                );
              })}
            </g>
          );
        })()}

        {/* the weights */}
        {cellsOn > 0.01 && (
          <g opacity={cellsOn}>
            {groups.map((g, i) => (g.length ? <path key={i} d={rectsPath(g)} fill={SHADES[i % 4]} opacity={i >= 4 ? 0.78 : 1} /> : null))}
            {lifted.length > 0 && <path d={rectsPath(lifted)} fill={SHADES[TASK_BC]} />}
          </g>
        )}
        {/* the file-order thread */}
        {s.get(scene.thread) > 0.01 && (
          <path d={THREAD} fill="none" stroke="#ffffff" strokeWidth={1.2} opacity={0.75} strokeDasharray={`${3000 * s.get(scene.thread)} 3000`} />
        )}
        {/* the cells one tile wants: scattered across the file */}
        {want > 0.01 && arrange < 0.01 && <path d={rectsPath(wanted)} fill="none" stroke={GREEN_LIT} strokeWidth={2 / k} opacity={want} />}
        {/* fetch lines from each scattered run up to the tip */}
        {s.get(scene.fetch) > 0.01 && (() => {
          const runs = [0, 1, 2, 3].map((R) => CELLS[R * 32]);
          const f = s.get(scene.fetch);
          return (
            <g opacity={Math.min(1, f * 2)}>
              {runs.map((cl, i) => {
                const x0 = cl.file[0] + 50;
                const y0 = cl.file[1];
                const x1 = PCX - 40 + i * 24;
                const y1 = TIP.y + 50;
                return <line key={i} x1={x0} y1={y0} x2={lerp(x0, x1, f)} y2={lerp(y0, y1, f)} stroke={RED} strokeWidth={2} strokeDasharray="5 5" opacity={0.85} />;
              })}
            </g>
          );
        })()}
        {/* brick frames, alignment gridlines, reading order */}
        {s.get(scene.frames) > 0.01 && fold < 0.99 && (() => {
          const fr = s.get(scene.frames) * (1 - fold);
          const rects: R4[] = [];
          for (let kk = 0; kk < 8; kk++) rects.push([brickRowX(kk) - 2, 486, 8 * BR_CW + 2.6, 42]);
          return <path d={rectsPath(rects)} fill="none" stroke={GREEN_LIT} strokeWidth={2 / k} opacity={fr} />;
        })()}
        {s.get(scene.align) > 0.01 && (() => {
          const al = s.get(scene.align);
          let d = '';
          for (let kk = 0; kk <= 8; kk++) {
            const x = brickRowX(kk) - 4;
            d += `M${x} ${478}V${478 + 60 * al}`;
          }
          return <path d={d} stroke="#ffffff" strokeWidth={2 / k} strokeDasharray={`${4 / k} ${3 / k}`} opacity={0.95} />;
        })()}
        {s.get(scene.order) > 0.01 && (() => {
          const o = s.get(scene.order);
          const end = brickRowX(0) + o * 8 * BR_PITCH - 10;
          return <path d={`M${brickRowX(0)} 540H${end}`} stroke={GREEN_LIT} strokeWidth={2.5 / k} markerEnd="" opacity={0.9} />;
        })()}
        {/* the task column */}
        {task > 0.01 && (
          <rect x={gridX(TASK_BC) - 6} y={gridY(0) - 4} width={GRID_BW + 10} height={92 + 2} rx={6} fill="none" stroke={GREEN_LIT} strokeWidth={2.5} opacity={task} />
        )}
        {/* the block settled in L2, with its neighbours */}
        {lift >= 1 && (
          <g>
            {pIn > 0.01 && <rect x={L2_BLOCK[0] - 10 - 54 * pIn} y={L2_BLOCK[1]} width={54 * pIn} height={38} rx={4} fill="#9be3c7" opacity={0.9} />}
            {pRes > 0.01 && <rect x={L2_BLOCK[0] + 130 + 10} y={L2_BLOCK[1]} width={54 * pRes} height={38} rx={4} fill={GREEN_LIT} opacity={0.9} />}
            <rect x={L2_BLOCK[0] - 3 + blockShift} y={L2_BLOCK[1] - 3} width={130 + 4} height={44} rx={4} fill="none" stroke="#fff3d6" strokeWidth={1.5} opacity={0.4 + 0.6 * stay} />
          </g>
        )}
        {/* tiles peel off the block and rise to the registers; later they keep shuttling */}
        {rise > 0.01 && (() => {
          const out: R4[] = [];
          for (let i = 0; i < 2; i++) {
            const u = smooth(clamp(rise * 1.3 - i * 0.3));
            const x0 = L2_BLOCK[0] + 20 + i * 60;
            const y0 = L2_BLOCK[1];
            const x1 = PCX - 66 + i * 34;
            const y1 = TIP.y + 24;
            if (u < 1) out.push([lerp(x0, x1, u), lerp(y0, y1, u), 26, 26]);
          }
          if (rise >= 1 && starve < 0.01) {
            const u = ((life % SHUTTLE) + SHUTTLE) % SHUTTLE / SHUTTLE;
            out.push([lerp(L2_BLOCK[0] + 52, PCX - 66 + 2 * 34, u), lerp(L2_BLOCK[1], TIP.y + 24, u), 26 * (1 - 0.3 * u), 26 * (1 - 0.3 * u)]);
          }
          return <path d={rectsPath(out)} fill={GREEN_LIT} stroke="#0c1410" strokeWidth={1} opacity={0.95} />;
        })()}
      </Camera>

      {/* ---------------- labels, in screen units ---------------- */}
      {FLOORS.map((f, i) => {
        const b = clamp(build - i);
        if (b <= 0.01 || f.key === 'tiles') return null;
        const [x, y] = toS(cam, f.x, f.y);
        const size = f.key === 'mem' ? 28 : 30;
        return (
          <Label key={f.key} x={x + 14} y={y + (f.key === 'mem' ? 24 : 50 * k)} size={size} weight={700} opacity={b * (f.key === 'mem' && k > 1.3 && s.get(scene.arrange) > 0.01 ? 0 : 1)} color="#e8f1fc">
            {f.name}
          </Label>
        );
      })}
      {(() => {
        const [x, y] = toS(cam, right(4), mid(4));
        return (
          <Label x={x + 18} y={y + 9} size={28} weight={700} color={GREEN_LIT} opacity={clamp(build - 4) * (recap >= 5 ? 0 : 1)}>
            tile registers
          </Label>
        );
      })()}
      {/* latencies on each floor's edge, and the steps between */}
      {FLOORS.slice(0, 4).map((f, i) => {
        const p = clamp(s.get(scene.lat) * 4 - (3 - i)) * home;
        return (
          <Label key={f.key} x={right(i) + 16} y={mid(i) + 10} size={28} weight={700} color={INK} opacity={p}>
            {f.latency}
          </Label>
        );
      })}
      <Label x={right(0) + 16} y={mid(0) + 42} size={22} color={DIM} opacity={clamp(s.get(scene.lat) * 4 - 3) * home}>
        one example CPU
      </Label>
      {(
        [
          ['↑ 7× faster', 0],
          ['↑ 3.4×', 1],
          ['↑ 3.5×', 2],
        ] as const
      ).map(([txt, i]) => {
        const p = clamp(s.get(scene.ratio) * 3 - i) * home;
        const x = (right(i) + right(i + 1)) / 2 + 150;
        const y = FLOORS[i].y + 8;
        return (
          <Label key={txt} x={x} y={y} size={24} color="#9cc4f0" weight={700} opacity={p}>
            {txt}
          </Label>
        );
      })}

      {/* the cells are a sketch: 4 × 8 bricks standing in for 16 × 64-byte tiles */}
      {cellsOn > 0.01 && (() => {
        const [x, y] = toS(cam, PCX, MEM.y + MEM.h);
        return (
          <Label x={x} y={y + 28} size={20} anchor="middle" color={DIM} opacity={cellsOn}>
            a sketch, not real sizes
          </Label>
        );
      })()}

      {/* file order, and the tile that wants a tidy grid */}
      <Label x={1170} y={toS(cam, 0, MEM.y)[1] + 30} size={28} anchor="end" color={AMBER_LIT} opacity={s.get(scene.fileTag)}>
        file order: fine for storage
      </Label>
      {want > 0.01 && (() => {
        const p = want * (k > 1.5 ? 1 : 0);
        return (
          <g opacity={p}>
            <rect x={1094} y={142} width={120} height={62} rx={4} fill="none" stroke={GREEN_LIT} strokeWidth={3} strokeDasharray="7 5" />
            <Label x={1220} y={234} size={26} anchor="end" color={GREEN_LIT} weight={700}>
              tile wants
            </Label>
            <Label x={1220} y={262} size={26} anchor="end" color={GREEN_LIT} weight={700}>
              a tidy grid
            </Label>
          </g>
        );
      })()}
      <Label x={900} y={330} size={44} weight={800} color={RED} opacity={s.get(scene.missTag)}>
        cache misses
      </Label>
      <Label x={900} y={372} size={28} color={DIM} opacity={s.get(scene.missTag) * starve}>
        the tiles wait
      </Label>

      {/* load-time layout */}
      {(() => {
        const [, by] = toS(cam, 0, 486);
        const fr = s.get(scene.frames) * (1 - fold);
        return (
          <g>
            <Label x={110} y={by - 40} size={28} color={AMBER_LIT} opacity={s.get(scene.arrange) > 0.05 ? (1 - fold) * clamp(s.get(scene.arrange) * 3) * (k > 1.5 ? 1 : 0) : 0}>
              rearranged once, at load time
            </Label>
            <Label x={1170} y={by - 40} size={28} anchor="end" color={GREEN_LIT} weight={700} opacity={fr * (k > 1.5 ? 1 : 0)}>
              tile-shaped bricks
            </Label>
          </g>
        );
      })()}
      {(() => {
        const [, by] = toS(cam, 0, 540);
        const al = s.get(scene.align);
        const o = s.get(scene.order);
        return (
          <g opacity={k > 1.5 ? 1 : 0}>
            <Label x={110} y={by + 70} size={28} opacity={s.get(scene.alignTag) * (al > 0.01 ? 1 : 0)}>
              64-byte aligned
            </Label>
            <Label x={1170} y={by + 70} size={28} anchor="end" color={GREEN_LIT} opacity={o}>
              in reading order →
            </Label>
          </g>
        );
      })()}

      {/* the climb */}
      <Label x={right(0) + 20} y={gridY(0) + 44} size={28} color={GREEN_LIT} weight={700} opacity={task * home}>
        a column = a task
      </Label>
      <Label x={right(2) + 20} y={mid(2) + 10} size={28} weight={700} opacity={s.get(scene.l2Tag) * home}>
        a block moves up to L2 <tspan fill={DIM}>(per core)</tspan>
      </Label>
      <Label x={right(3) + 20} y={mid(3) + 10} size={28} color={GREEN_LIT} weight={700} opacity={s.get(scene.riseTag) * home}>
        tiles go up to the registers
      </Label>
      {pieces > 0.01 && (
        <Label x={right(2) + 20} y={mid(2) + 10} size={28} weight={700} opacity={s.get(scene.piecesTag)}>
          L2: <tspan fill="#9be3c7" opacity={clamp(pieces)}>inputs</tspan>
          <tspan opacity={clamp(pieces - 1)}> + </tspan>
          <tspan fill={AMBER_LIT} opacity={clamp(pieces - 1)}>weights</tspan>
          <tspan opacity={clamp(pieces - 2)}> + </tspan>
          <tspan fill={GREEN_LIT} opacity={clamp(pieces - 2)}>partial results</tspan>
        </Label>
      )}
      <Label x={right(0) + 20} y={mid(0) + 10} size={28} color={AMBER_LIT} weight={700} opacity={s.get(scene.once)}>
        each weight: 1 trip
      </Label>
      <Label x={right(0) + 20} y={mid(0) + 44} size={26} color={DIM} opacity={s.get(scene.once)}>
        to slow memory
      </Label>

      {/* ---------------- the scheduler, above the cores ---------------- */}
      {s.get(scene.sched) > 0.01 && (() => {
        const op = s.get(scene.sched);
        const chips: { kind: 0 | 1 | 2; r: R4 }[] = [];
        const barA: R4 = [LANE_X - 40, 262, 380, 34];
        const barB: R4 = [LANE_X - 40, 304, 380, 34];
        const sliceAt = (j: number, fromBar: R4, total: number): R4 => [fromBar[0] + (j * fromBar[2]) / total, fromBar[1], fromBar[2] / total - 3, fromBar[3]];
        for (let e = 0; e < EXPERTS; e++) {
          const x = LANE_X - 40 + e * 64;
          for (let kind = 0 as 0 | 1 | 2; kind < 3; kind = (kind + 1) as 0 | 1 | 2) {
            const home0: R4 = [x, 128 + kind * 38, 48, 30];
            const u = kind === 2 ? fuseB : fuseA;
            const target = kind === 2 ? barB : barA;
            const idx = kind === 2 ? e : e * 2 + kind;
            const total = kind === 2 ? EXPERTS : EXPERTS * 2;
            const r = lerpR(home0, sliceAt(idx, target, total), u);
            chips.push({ kind, r });
          }
        }
        const merged = (u: number) => clamp((u - 0.85) / 0.15);
        // slices dealt to four threads, then drained; one lane runs dry and steals
        const laneSlices: R4[] = [];
        const stolen = stealP >= 1 ? 1 : 0;
        let dealt = 0;
        LANES.forEach((n, l) => {
          const left = laneLeft(l, drain, stolen);
          const y = LANE_Y + l * LANE_STEP;
          for (let j = 0; j < n + (l === 2 ? stolen : 0); j++) {
            const idx = dealt + j;
            const from = idx < 11 ? sliceAt(idx, barA, 11) : sliceAt(idx - 11, barB, 10);
            const q = n + (l === 2 ? stolen : 0) - j; // slices from the back
            if (q > left + 0.999 && drain > 0) continue;
            const partial = Math.min(1, left - (q - 1));
            const to: R4 = [LANE_X + j * (SLICE + 3), y, SLICE * (drain > 0 ? clamp(partial) : 1), 26];
            laneSlices.push(lerpR(from, to, deal));
          }
          dealt += n;
        });
        // the stolen slice, flying from lane 0 to lane 2
        let flying: R4 | null = null;
        if (stealP > 0.01 && stealP < 0.999) {
          const from: R4 = [LANE_X + 2 * (SLICE + 3), LANE_Y, SLICE, 24];
          const to: R4 = [LANE_X, LANE_Y + 2 * LANE_STEP, SLICE, 24];
          const u = smooth(stealP);
          flying = lerpR(from, to, u);
          flying[0] -= Math.sin(u * Math.PI) * 60;
        }
        return (
          <g opacity={op}>
            <Label x={LANE_X - 40} y={110} size={26} weight={700} opacity={s.get(scene.expTag)}>
              every expert in a layer
            </Label>
            {(['gate', 'up', 'down'] as const).map((n, i) => (
              <Label key={n} x={LANE_X - 54} y={151 + i * 38} size={24} anchor="end" color={DIM} opacity={1 - fuseA}>
                {n}
              </Label>
            ))}
            {deal < 0.999 && (
              <g opacity={1 - deal}>
                <path d={rectsPath(chips.filter((c) => c.kind !== 2).map((c) => c.r))} fill={AMBER} opacity={0.95} />
                <path d={rectsPath(chips.filter((c) => c.kind === 2).map((c) => c.r))} fill={AMBER_DEEP} stroke={AMBER_LIT} strokeWidth={1} />
                {merged(fuseA) > 0 && <rect x={barA[0]} y={barA[1]} width={barA[2]} height={barA[3]} rx={5} fill={AMBER} opacity={merged(fuseA)} />}
                {merged(fuseB) > 0 && <rect x={barB[0]} y={barB[1]} width={barB[2]} height={barB[3]} rx={5} fill={AMBER_DEEP} stroke={AMBER_LIT} opacity={merged(fuseB)} />}
                <text x={barA[0] + 10} y={barA[1] + 22} fontSize={20} fontWeight={800} fill="#2a1a04" fontFamily={MONO} opacity={merged(fuseA)}>
                  gate + up
                </text>
                <text x={barB[0] + 10} y={barB[1] + 22} fontSize={20} fontWeight={800} fill="#fff3d6" fontFamily={MONO} opacity={merged(fuseB)}>
                  down
                </text>
              </g>
            )}
            <Label x={barA[0]} y={378} size={28} weight={700} opacity={s.get(scene.twoTag) * (1 - deal)}>
              2 big tasks
            </Label>
            {deal > 0.01 && <path d={rectsPath(laneSlices)} fill={AMBER} stroke="#2a1a04" strokeWidth={1} />}
            {flying && <rect x={flying[0]} y={flying[1]} width={flying[2]} height={flying[3]} fill={AMBER_LIT} stroke="#ffffff" strokeWidth={2} />}
            {deal > 0.01 &&
              [0, 1, 2, 3].map((l) => (
                <line key={l} x1={LANE_X - 6} x2={LANE_X + 6 * (SLICE + 3)} y1={LANE_Y + l * LANE_STEP + 28} y2={LANE_Y + l * LANE_STEP + 28} stroke={DIM} strokeWidth={1} opacity={0.4 * deal} />
              ))}
            <Label x={LANE_X - 16} y={LANE_Y + 1.5 * LANE_STEP + 18} size={24} anchor="end" color={DIM} opacity={deal}>
              4 threads
            </Label>
            <Label x={LANE_X - 40} y={LANE_Y - 16} size={28} weight={700} color={GREEN_LIT} opacity={s.get(scene.stealTag)}>
              work stealing
            </Label>
          </g>
        );
      })()}

      {/* ---------------- tokens: one row vs a long prompt ---------------- */}
      {s.get(scene.tok) > 0.01 && (() => {
        const op = s.get(scene.tok);
        const x = 900;
        const y = 130;
        const w = 260;
        const h = 260;
        const rows = s.get(scene.tokRows);
        const vec = s.get(scene.vec);
        const rh = h / 16;
        const tileLit = rows > 4 ? 1 : 0.35;
        const one = clamp(rows);
        const many = clamp((rows - 1) / 12);
        // the single token's row slides down into the vector lane
        const rowY = lerp(y, y + h + 40, smooth(vec));
        return (
          <g opacity={op}>
            <rect x={x} y={y} width={w} height={h} rx={4} fill="#0c1410" stroke={GREEN_LIT} strokeWidth={2.5} opacity={0.5 + 0.5 * tileLit} />
            {rows > 1.01 && <rect x={x} y={y} width={w} height={rh * rows} fill={GREEN} opacity={0.9} />}
            {one > 0.01 && rows <= 1.01 && <rect x={x} y={rowY} width={w} height={rh} fill={vec > 0.5 ? '#8da2be' : GREEN_LIT} opacity={one} />}
            <path d={Array.from({ length: 15 }, (_, i) => `M${x} ${y + (i + 1) * rh}h${w}`).join('')} stroke="#0a120c" strokeWidth={1} opacity={0.8} />
            <Label x={x + w / 2} y={y - 18} size={28} anchor="middle" color={GREEN_LIT} weight={700}>
              a tile
            </Label>
            {/* the rule: more than four tokens per expert */}
            <line x1={x - 14} x2={x + w + 14} y1={y + 4 * rh} y2={y + 4 * rh} stroke={INK} strokeWidth={2} strokeDasharray="6 5" opacity={s.get(scene.rule)} />
            <Label x={x - 22} y={y + 4 * rh + 8} size={24} anchor="end" opacity={s.get(scene.rule)}>
              4
            </Label>
            <Label x={x + w / 2} y={y + rh * Math.max(rows, 1) + 30 > y + h ? y + h - 20 : y + rh * 1 + 30} size={26} anchor="middle" weight={700} opacity={one * (1 - many) * (1 - vec)}>
              1 token
            </Label>
            {/* the vector unit: a narrow lane, named from the start */}
            <rect x={x} y={y + h + 40} width={w} height={rh} rx={2} fill="#8da2be" fillOpacity={0.12 + 0.3 * vec} stroke="#8da2be" strokeWidth={2.5} opacity={0.7 + 0.3 * vec} />
            <Label x={x + w / 2} y={y + h + 40 + rh + 30} size={26} anchor="middle" color="#b9c7da" weight={700} opacity={0.7 + 0.3 * vec}>
              vector unit (AVX-512)
            </Label>
            {/* the switch: the kernel points at the tile or at the vector unit */}
            {(() => {
              const py = lerp(y + h / 2 + 40, y + h + 40 + rh / 2, smooth(vec));
              return (
                <g>
                  <path d={`M${x - 16} ${py}l-22 -14v28z`} fill={vec > 0.5 ? '#b9c7da' : GREEN_LIT} />
                  <Label x={x - 46} y={py + 9} size={26} anchor="end" weight={700} color={vec > 0.5 ? '#b9c7da' : GREEN_LIT}>
                    kernel
                  </Label>
                </g>
              );
            })()}
            <Label x={x + w / 2} y={y + h / 2 + 50} size={26} anchor="middle" color="#ffffff" weight={700} opacity={many}>
              a long prompt
            </Label>
            <Label x={x + w / 2} y={y + h + 40 + rh + 64} size={24} anchor="middle" color={GREEN_LIT} weight={700} opacity={s.get(scene.rule)}>
              more than 4 tokens per expert,
            </Label>
            <Label x={x + w / 2} y={y + h + 40 + rh + 92} size={24} anchor="middle" color={GREEN_LIT} weight={700} opacity={s.get(scene.rule)}>
              on average: tiles
            </Label>
          </g>
        );
      })()}

      {/* ---------------- the recap: five tags along the pyramid ---------------- */}
      {recap > 0.01 && (() => {
        const tags: { t: string; x: number; y: number; ax: number; ay: number }[] = [
          { t: 'layout', x: 830, y: 516, ax: right(0) - 10, ay: 505 },
          { t: 'locality', x: 830, y: 384, ax: right(2) - 10, ay: mid(2) },
          { t: 'fusion', x: 830, y: 238, ax: 0, ay: 0 },
          { t: 'stealing', x: 830, y: 310, ax: 0, ay: 0 },
          { t: 'mode switch', x: 830, y: 166, ax: right(4) - 6, ay: mid(4) },
        ];
        return (
          <g>
            {tags.map((g, i) => {
              const p = clamp(recap - i);
              if (p <= 0.01) return null;
              const w = g.t.length * 17 + 36;
              return (
                <g key={g.t} opacity={p}>
                  {g.ax > 0 && <path d={`M${g.x - 8} ${g.y - 12}L${g.ax} ${g.ay}`} stroke={GREEN_LIT} strokeWidth={2} opacity={0.7} />}
                  {g.ax > 0 && <circle cx={g.ax} cy={g.ay} r={5} fill={GREEN_LIT} />}
                  <rect x={g.x} y={g.y - 36} width={w} height={48} rx={24} fill="#10240f" stroke={GREEN_LIT} strokeWidth={2.5} />
                  <text x={g.x + w / 2} y={g.y - 3} fontSize={30} fontWeight={800} fill={GREEN_LIT} textAnchor="middle" fontFamily={MONO}>
                    {g.t}
                  </text>
                </g>
              );
            })}
            {/* fusion and stealing are the scheduler's: a tiny sketch of its two tasks and four lanes */}
            <g opacity={clamp(recap - 2)}>
              <rect x={1000} y={206} width={150} height={14} rx={3} fill={AMBER} />
              <rect x={1000} y={224} width={150} height={14} rx={3} fill={AMBER_DEEP} stroke={AMBER_LIT} />
            </g>
            <g opacity={clamp(recap - 3)}>
              {[0, 1, 2, 3].map((l) => (
                <rect key={l} x={1000} y={276 + l * 10} width={[120, 96, 50, 108][l]} height={6} rx={2} fill={AMBER} opacity={0.85} />
              ))}
            </g>
          </g>
        );
      })()}
      <Label x={1220} y={572} size={26} anchor="end" color={DIM} opacity={s.get(scene.nextT)}>
        next: the numbers
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
