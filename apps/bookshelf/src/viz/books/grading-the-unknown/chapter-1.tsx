// Grading the Unknown, chapter 1: a glass gauge whose number was hard to pin down, error beads solid to 16 and fading
// out toward 24, a ring of beads that shows what distance means, an agent that hands back a hollow claim, and the solid
// file of evidence that goes into a clean box to be checked again.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  Agent,
  Claim,
  ClockRing,
  DIM,
  ERR,
  ErrorColumn,
  FILE,
  FONT,
  FileBook,
  GLASS,
  Gauge,
  Haze,
  INK,
  Label,
  Mark,
  clamp,
  gy,
  lerp,
  smooth,
  stag,
} from './cast';
import type { GaugeGeom } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'grading-the-unknown-1';

const G: GaugeGeom = { x: 540, top: 96, bot: 470, w: 128 };
const LO = 0;
const HI = 28;
const Y16 = gy(G, 16, LO, HI);
const Y24 = gy(G, 24, LO, HI);
const GMID = (G.top + G.bot) / 2;
const SIDE_X = G.x - G.w / 2 - 20; // right edge of the labels on the gauge's left

// the ring of beads: the quantum code, drawn as a sketch of a code (not its real layout)
const RING = { x: 930, y: 270, rx: 200, ry: 84, n: 30 };
const SMALL_ERR = new Set([4, 12, 19, 27]);
const LAMP = { x: RING.x + 110, y: 262 }; // beside the data box, inside the ring

// fifty small gauges: the benchmark; the big one becomes cell (4, 2)
const COLS = 10;
const ROWS = 5;
const PX = 46;
const PY = 76;
const GRID_X0 = 520 - ((COLS - 1) * PX) / 2;
const GRID_Y0 = 281 - ((ROWS - 1) * PY) / 2;
const MINI_H = 58;
const MINI_W = 18;
const HOME_CELL = 2 * COLS + 4;
const cellXY = (i: number): [number, number] => [GRID_X0 + (i % COLS) * PX, GRID_Y0 + Math.floor(i / COLS) * PY];
const CLEAR = new Set([1, 8, 13, 26, 31, 37, 40, 45, 48]); // nine that reproduce known results
const CELL_ORDER = (() => {
  const [hx, hy] = cellXY(HOME_CELL);
  const idx = Array.from({ length: COLS * ROWS }, (_, i) => i);
  const d = idx.map((i) => {
    const [x, y] = cellXY(i);
    return Math.hypot(x - hx, (y - hy) * 0.8);
  });
  const rank = new Array<number>(idx.length);
  idx.slice().sort((a, b) => d[a] - d[b]).forEach((c, r) => (rank[c] = r));
  return rank;
})();
const OPEN_ORDER = (() => {
  const rank = new Array<number>(COLS * ROWS).fill(0);
  let k = 0;
  for (let i = 0; i < COLS * ROWS; i++) if (!CLEAR.has(i)) rank[i] = k++;
  return rank;
})();
const MINI_HAZE = (() => {
  const rnd = mulberry32(4141);
  return Array.from({ length: 5 }, () => ({ u: rnd(), v: rnd(), ph: rnd() * 6.28 }));
})();

// the agent
const AG = { x: 880, y: 262 };

// the clean box the file is checked again in
const BOX = { x: 900, top: 292, bot: 368, hw: 112, depth: 22 };
const FILE_AT_GAUGE: [number, number] = [G.x - 6, 382];
const FILE_IN_BOX: [number, number] = [BOX.x + 8, 286];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 560, y: 286, k: 1.14 }, cameraInterp);
  const drift = tl.channel('drift', 0);
  const life = tl.channel('life', 0);
  const work = tl.channel('work', 0);
  const rise = tl.channel('rise', 0);
  const wander = tl.channel('wander', 0);
  const pin16 = tl.channel('pin16', 0);
  const pin24 = tl.channel('pin24', 0);
  const tag = tl.channel('tag', 0);
  const haze = tl.channel('haze', 0);
  const unk = tl.channel('unk', 0);
  const title = tl.channel('title', 0);
  const band = tl.channel('band', 0);
  const ring = tl.channel('ring', 0);
  const card = tl.channel('card', 0);
  const beads = tl.channel('beads', 0);
  const ghost = tl.channel('ghost', 0);
  const errs = tl.channel('errs', 0);
  const alarm = tl.channel('alarm', 0);
  const flip = tl.channel('flip', 0);
  const sheet = tl.channel('sheet', 0);
  const sheetQ = tl.channel('sheetQ', 0);
  const pulse = tl.channel('pulse', 0);
  const agent = tl.channel('agent', 0);
  const grid = tl.channel('grid', 0);
  const n50 = tl.channel('n50', 0);
  const n41 = tl.channel('n41', 0);
  const n9 = tl.channel('n9', 0);
  const clock = tl.channel('clock', 0);
  const clockOn = tl.channel('clockOn', 0);
  const claimIn = tl.channel('claimIn', 0);
  const dim = tl.channel('dim', 0);
  const twin = tl.channel('twin', 0);
  const sounds = tl.channel('sounds', 0);
  const example = tl.channel('example', 0);
  const nameW = tl.channel('nameW', 0);
  const nameR = tl.channel('nameR', 0);
  const drop = tl.channel('drop', 0);
  const file = tl.channel('file', 0);
  const fileName = tl.channel('fileName', 0);
  const light = tl.channel('light', 0);
  const box = tl.channel('box', 0);
  const slide = tl.channel('slide', 0);
  const open = tl.channel('open', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });
  // the agent's code shimmers slowly, then busily once it runs code
  const tRun = voice.on(3, 'run code');
  tl.tween(work, tRun * 0.5, { at: 0, dur: tRun, ease: ease.linear });
  tl.tween(work, tRun * 0.5 + (D - tRun) * 1.6, { at: tRun, dur: D - tRun, ease: ease.linear });
  tl.tween(cam, { x: 600, y: 290, k: 1.06 }, { at: voice.at(1) + 0.5, dur: 2.5, ease: ease.move });
  tl.tween(cam, { x: 650, y: 290, k: 1 }, { at: voice.on(2, 'normal') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 650, y: 296, k: 1.06 }, { at: voice.on(8, 'evidence'), dur: 2.2, ease: ease.move });

  // 0 — a number that was hard to pin down; when the task was set, somewhere between sixteen and twenty-four
  tl.tween(rise, 1, { at: 0.1, dur: 1.8, ease: ease.move });
  tl.tween(wander, 1, { at: 1.4, dur: 0.6, ease: ease.enter });
  tl.tween(pin16, 1, { at: voice.on(0, 'sixteen') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(tag, 1, { at: voice.on(0, 'sixteen') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pin24, 1, { at: voice.on(0, 'twenty-four') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(haze, 1, { at: voice.after(0, 'twenty-four') - 0.2, dur: 0.9, ease: ease.enter });
  tl.tween(unk, 1, { at: voice.after(0, 'twenty-four') + 0.1, dur: 0.6, ease: ease.enter });

  // 1 — a quantum code; its distance: how many small errors it takes to corrupt the data without anyone noticing
  tl.tween(ring, 1, { at: voice.on(1, 'quantum code') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(card, 1, { at: voice.on(1, 'quantum data') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(title, 1, { at: voice.on(1, 'distance'), dur: 0.6, ease: ease.enter });
  tl.tween(band, 1, { at: voice.on(1, 'distance'), dur: 0.6, ease: ease.enter });
  tl.tween(band, 0, { at: voice.on(1, 'how many') + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(beads, 1, { at: voice.on(1, 'how many') - 0.05, dur: 1.5, ease: ease.linear });
  tl.tween(ghost, 1, { at: voice.on(1, 'how many') + 1.0, dur: 0.9, ease: ease.enter });
  // a few small errors flash red on the ring; on "corrupt" the data flips; the alarm beside it stays dark
  tl.tween(errs, 1, { at: voice.on(1, 'small errors') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(1, 'corrupt') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(alarm, 1, { at: voice.on(1, 'without anyone') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ring, 0, { at: voice.at(2) - 0.05, dur: 0.5, ease: ease.move });

  // 2 — a normal test has an answer key; here there is no key
  tl.tween(sheet, 1, { at: voice.on(2, 'normal'), dur: 0.8, ease: ease.move });
  tl.tween(sheetQ, 1, { at: voice.on(2, 'no key'), dur: 0.5, ease: ease.pop });
  tl.tween(pulse, 1, { at: voice.on(2, 'no key'), dur: 0.35, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(2, 'no key') + 0.35, dur: 0.9, ease: ease.move });
  tl.tween(sheet, 2, { at: voice.end(2) + 0.2, dur: 0.8, ease: ease.move });

  // 3 — hand it to an AI agent
  tl.tween(agent, 1, { at: voice.on(3, 'AI agent') - 0.1, dur: 0.7, ease: ease.enter });

  // 4 — fifty problems; forty-one open, nine reproduce known results
  tl.tween(agent, 0, { at: voice.on(4, 'benchmark'), dur: 0.6, ease: ease.move });
  tl.tween(grid, 1, { at: voice.on(4, 'fifty') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(n50, 1, { at: voice.on(4, 'fifty'), dur: 0.6, ease: ease.enter });
  tl.tween(n41, 1, { at: voice.on(4, 'forty-one') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(n9, 1, { at: voice.on(4, 'forty-one') + 0.7, dur: 0.6, ease: ease.enter });

  // 5 — each agent worked alone, six hours per problem
  tl.tween(grid, 0, { at: voice.at(5) - 0.3, dur: 1.1, ease: ease.move });
  tl.tween(n50, 0, { at: voice.at(5) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(n41, 0, { at: voice.at(5) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(n9, 0, { at: voice.at(5) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(agent, 1, { at: voice.on(5, 'agent'), dur: 0.7, ease: ease.enter });
  tl.tween(clockOn, 1, { at: voice.on(5, 'six') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(clock, 1, { at: voice.on(5, 'six'), dur: 2.2, ease: ease.linear });

  // 6 — it hands back a claim; nobody has the right answer
  tl.tween(claimIn, 1, { at: voice.on(6, 'hands'), dur: 0.9, ease: ease.move });
  tl.tween(dim, 1, { at: voice.on(6, 'nobody'), dur: 0.8, ease: ease.move });
  tl.tween(clockOn, 0, { at: voice.on(6, 'nobody') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(agent, 0, { at: voice.on(6, 'nobody') - 0.1, dur: 0.8, ease: ease.move });

  // 7 — two identical bubbles: an example of a wrong answer and a right one
  tl.tween(twin, 1, { at: voice.on(7, 'judge'), dur: 1.0, ease: ease.move });
  tl.tween(sounds, 1, { at: voice.on(7, 'sounds right'), dur: 0.6, ease: ease.enter });
  tl.tween(example, 1, { at: voice.on(7, 'think'), dur: 0.5, ease: ease.enter });
  tl.tween(nameW, 1, { at: voice.on(7, 'wrong'), dur: 0.5, ease: ease.enter });
  tl.tween(nameR, 1, { at: voice.on(7, 'right one'), dur: 0.5, ease: ease.enter });

  // 8 — evidence a program can check; checked again in a clean setup
  tl.tween(drop, 1, { at: voice.on(8, 'evidence') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(dim, 0, { at: voice.on(8, 'evidence') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(file, 1, { at: voice.on(8, 'evidence') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(fileName, 1, { at: voice.on(8, 'evidence') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(light, 1, { at: voice.on(8, 'program') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(box, 1, { at: voice.on(8, 'checked again') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(slide, 1, { at: voice.on(8, 'clean setup') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(8, 'clean setup') + 0.9, dur: 0.8, ease: ease.move });

  return { tl, cam, drift, life, work, rise, wander, pin16, pin24, tag, haze, unk, title, band, ring, card, beads, ghost, errs, alarm, flip, sheet, sheetQ, pulse, agent, grid, n50, n41, n9, clock, clockOn, claimIn, dim, twin, sounds, example, nameW, nameR, drop, file, fileName, light, box, slide, open };
}
const scene = buildScene();

function Ring({ s, half, life, errs }: { s: number; half: 'back' | 'front'; life: number; errs: number }) {
  if (s <= 0.001) return null;
  const out: ReactNode[] = [];
  for (let i = 0; i < RING.n; i++) {
    const a = (i / RING.n) * Math.PI * 2 + life * 0.12;
    const sin = Math.sin(a);
    if ((half === 'front') !== sin > 0) continue;
    const x = RING.x + RING.rx * Math.cos(a);
    const y = RING.y + RING.ry * sin;
    const depth = 0.55 + (0.45 * (sin + 1)) / 2;
    const bad = SMALL_ERR.has(i) ? errs * (0.65 + 0.35 * Math.sin(life * 11 + i)) : 0;
    const c = bad > 0.05 ? ERR : GLASS;
    out.push(
      <g key={i} opacity={s * depth}>
        <circle cx={x} cy={y} r={13 * depth} fill={c} opacity={0.1 + bad * 0.22} />
        <circle cx={x} cy={y} r={6.5 * depth} fill={c} opacity={0.9} />
      </g>,
    );
  }
  return <g>{out}</g>;
}

/** The data the code protects: a small card of bits, which flips to a changed value when the small errors corrupt it. */
function DataCard({ u, flip }: { u: number; flip: number }) {
  if (u <= 0.001) return null;
  const sx = Math.abs(Math.cos(flip * Math.PI));
  const changed = flip > 0.5;
  const s = u < 1 ? 0.6 + 0.4 * u : 1;
  return (
    <g transform={`translate(${RING.x},${RING.y}) scale(${s * Math.max(0.04, sx)},${s})`} opacity={clamp(u * 2)}>
      <rect x={-52} y={-24} width={104} height={48} rx={8} fill={changed ? '#3a1714' : '#1a2431'} stroke={changed ? ERR : GLASS} strokeOpacity={0.8} strokeWidth={2} />
      <Label x={0} y={2} text={changed ? '0 1 1 0' : '1 0 1 1'} size={24} mono weight={600} color={changed ? ERR : INK} />
    </g>
  );
}

/** A small alarm light that never comes on: the errors go unnoticed. */
function AlarmLamp({ opacity }: { opacity: number }) {
  if (opacity <= 0.001) return null;
  const { x, y } = LAMP;
  return (
    <g opacity={opacity}>
      <path d={`M${x - 16},${y + 6} L${x - 16},${y - 4} A16,16 0 0 1 ${x + 16},${y - 4} L${x + 16},${y + 6} Z`} fill="#3a4452" stroke={GLASS} strokeOpacity={0.5} strokeWidth={1.5} />
      <rect x={x - 22} y={y + 6} width={44} height={8} rx={3} fill="#4b5563" />
    </g>
  );
}

function MiniGauge({ i, u, hazeU, clearU, life }: { i: number; u: number; hazeU: number; clearU: number; life: number }) {
  if (u <= 0.001) return null;
  const [x, y] = cellXY(i);
  const clear = CLEAR.has(i);
  const t = y - MINI_H / 2;
  return (
    <g opacity={u} transform={`translate(${x},${y}) scale(${0.6 + 0.4 * u}) translate(${-x},${-y})`}>
      {clear && clearU > 0.001 && <ellipse cx={x} cy={y} rx={20} ry={38} fill={INK} opacity={0.12 * clearU} />}
      <rect x={x - MINI_W / 2} y={t} width={MINI_W} height={MINI_H} rx={MINI_W / 2} fill="#141c27" stroke={clear ? INK : GLASS} strokeOpacity={clear ? 0.55 + 0.45 * clearU : 0.55} strokeWidth={clear ? 1.2 + clearU : 1.2} />
      {!clear && hazeU > 0.001 && (
        <g opacity={hazeU}>
          <rect x={x - MINI_W / 2 + 3} y={t + 14} width={MINI_W - 6} height={18} fill="#b8c4d2" opacity={0.28} />
          {MINI_HAZE.map((d, k) => (
            <circle key={k} cx={x - 5 + d.u * 10} cy={t + 16 + d.v * 14} r={1.5} fill="#dfe6ee" opacity={0.4 + 0.5 * Math.sin(life * 4 + d.ph + i)} />
          ))}
        </g>
      )}
      {clear && hazeU > 0.001 && <line x1={x - MINI_W / 2 - 4} x2={x + MINI_W / 2 + 4} y1={t + 22} y2={t + 22} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={hazeU} />}
    </g>
  );
}

/** The file lying open: two pages of lines on a green cover. (0, 0) is the middle of its spine. */
function OpenFile({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.001) return null;
  const pw = 88;
  const ph = 104;
  const page = (side: -1 | 1) => {
    const x0 = side * 4;
    const x1 = side * (4 + pw);
    return `M${x0},${-ph / 2} L${x1},${-ph / 2 + 8} L${x1},${ph / 2 + 8} L${x0},${ph / 2} Z`;
  };
  return (
    <g transform={`translate(${x},${y}) scale(${u},1)`}>
      <path d={`M-4,${-ph / 2 - 6} L${-pw - 14},${-ph / 2 + 4} L${-pw - 14},${ph / 2 + 16} L-4,${ph / 2 + 8} L4,${ph / 2 + 8} L${pw + 14},${ph / 2 + 16} L${pw + 14},${-ph / 2 + 4} L4,${-ph / 2 - 6} Z`} fill={FILE} />
      <path d={page(-1)} fill="#eef3ef" />
      <path d={page(1)} fill="#e3ebe6" />
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line x1={-pw + 6} x2={-14 - ((k * 13) % 22)} y1={-ph / 2 + 22 + k * 17} y2={-ph / 2 + 20 + k * 17} stroke="#5b6b62" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
          <line x1={14} x2={pw - 10 - ((k * 17) % 26)} y1={-ph / 2 + 20 + k * 17} y2={-ph / 2 + 22 + k * 17} stroke="#5b6b62" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
        </g>
      ))}
      <line x1={0} x2={0} y1={-ph / 2} y2={ph / 2 + 6} stroke="#2f7d65" strokeWidth={2} />
    </g>
  );
}

const camAt = (c: CameraState, d: number): CameraState => ({ x: c.x, y: c.y, k: c.k * (1 + 0.025 * d) });

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const work = s.get(S.work);
  const rise = s.get(S.rise);
  const wander = s.get(S.wander);
  const pin16 = s.get(S.pin16);
  const pin24 = s.get(S.pin24);
  const tag = s.get(S.tag);
  const haze = s.get(S.haze);
  const unk = s.get(S.unk);
  const title = s.get(S.title);
  const band = s.get(S.band);
  const ring = s.get(S.ring);
  const card = s.get(S.card);
  const beads = s.get(S.beads);
  const ghost = s.get(S.ghost);
  const errs = s.get(S.errs);
  const alarm = s.get(S.alarm);
  const flip = s.get(S.flip);
  const sheet = s.get(S.sheet);
  const sheetQ = s.get(S.sheetQ);
  const pulse = s.get(S.pulse);
  const agent = s.get(S.agent);
  const grid = s.get(S.grid);
  const n50 = s.get(S.n50);
  const n41 = s.get(S.n41);
  const n9 = s.get(S.n9);
  const clock = s.get(S.clock);
  const clockOn = s.get(S.clockOn);
  const claimIn = s.get(S.claimIn);
  const dim = s.get(S.dim);
  const twin = s.get(S.twin);
  const sounds = s.get(S.sounds);
  const example = s.get(S.example);
  const nameW = s.get(S.nameW);
  const nameR = s.get(S.nameR);
  const drop = s.get(S.drop);
  const file = s.get(S.file);
  const fileName = s.get(S.fileName);
  const light = s.get(S.light);
  const box = s.get(S.box);
  const slide = s.get(S.slide);
  const open = s.get(S.open);

  // the searching pointer: it wanders, then pins to 16
  const wanderV = 18 + 7 * Math.sin(life * 1.25) + 3 * Math.sin(life * 2.9 + 1);
  const pointerY = lerp(gy(G, wanderV, LO, HI), Y16, pin16);
  const y24 = lerp(Y16, Y24, pin24);

  // the big gauge folding into the grid of fifty
  const [cx, cy] = cellXY(HOME_CELL);
  const k = lerp(1, MINI_H / (G.bot - G.top), smooth(grid));
  const gx = lerp(G.x, cx, smooth(grid));
  const gyy = lerp(GMID, cy, smooth(grid));
  const big = 1 - clamp(grid * 1.6);
  const gaugeT = `translate(${gx},${gyy}) scale(${k}) translate(${-G.x},${-GMID})`;
  const gridShow = clamp(grid * 1.4 - 0.2);

  // labels that belong to the big gauge
  const labels = rise * big * (1 - dim * 0.3);
  const ringOp = ring;
  const errName = errs * ringOp;

  // the claim, and its twin
  const bob = Math.sin(life * 1.4) * 4;
  const claimX0 = lerp(AG.x - 60, 760, smooth(claimIn));
  const claimY0 = lerp(AG.y + 40, 330, smooth(claimIn)) + bob;
  const tw = smooth(twin);
  const cA = { x: lerp(claimX0, 790, tw), y: claimY0 };
  const cB = { x: lerp(claimX0, 1030, tw), y: claimY0 };
  const fall = smooth(drop);
  const claimOp = claimIn > 0.001 ? clamp(claimIn * 2) * (1 - fall) : 0;
  const cw = lerp(150, 200, tw);

  // the file of evidence: it lands in front of the gauge, then slides into the clean box and opens
  const sl = smooth(slide);
  const fx = lerp(FILE_AT_GAUGE[0], FILE_IN_BOX[0], sl);
  const fy = lerp(lerp(-140, FILE_AT_GAUGE[1], smooth(file)), FILE_IN_BOX[1], sl) - Math.sin(sl * Math.PI) * 90;
  const fScale = lerp(1, 0.66, sl);
  const closedX = 1 - smooth(clamp(open * 2));
  const openX = smooth(clamp(open * 2 - 1));
  const lightX = lerp(G.x, BOX.x, sl);
  const lightY = lerp(486, BOX.bot + 16, sl);
  const lightHalf = lerp(120, 130, sl);
  const lightOp = sl > 0.01 && sl < 0.99 ? 1 - Math.sin(sl * Math.PI) : 1;
  const nameX = lerp(G.x + 100, BOX.x + 8, sl);
  const nameY = lerp(380, 196, sl);

  return (
    <Camera {...camAt(s.get(S.cam), s.get(S.drift))}>
      {/* the clock ring and the agent, behind everything else */}
      <ClockRing x={AG.x} y={AG.y} r={128} u={clock} opacity={clockOn * (1 - dim * 0.6)} />
      <Label x={AG.x} y={AG.y + 168} text="six hours" size={32} color={GLASS} opacity={clockOn * clamp(clock * 4) * (1 - dim * 0.6)} />
      <Agent x={AG.x} y={AG.y} s={1.35} opacity={agent * (1 - dim * 0.65)} work={work} />
      <Label x={AG.x} y={AG.y - 128} text="agent" size={32} color={AGENT} opacity={agent * (1 - clockOn) * (1 - dim)} />

      {/* the quantum code: a ring of beads, the data it protects, and an alarm */}
      {ringOp > 0.001 && (
        <g>
          <Ring s={ringOp} half="back" life={life} errs={errs} />
          <DataCard u={card * ringOp} flip={flip} />
          <Ring s={ringOp} half="front" life={life} errs={errs} />
          <Label x={RING.x} y={RING.y - 52} text="data" size={24} color={flip > 0.5 ? ERR : GLASS} opacity={card * ringOp} weight={600} />
          <Label x={RING.x} y={RING.y + 46} text="an example" size={20} color={DIM} opacity={card * ringOp} />
          <AlarmLamp opacity={ringOp * alarm} />
          <Label x={LAMP.x} y={LAMP.y + 36} text="no alarm" size={20} color={DIM} opacity={ringOp * alarm} weight={600} />
          <Label x={RING.x} y={RING.y + RING.ry + 40} text="quantum code" size={32} color={GLASS} weight={600} opacity={ringOp} />
          <Label x={RING.x} y={RING.y + RING.ry + 74} text="bivariate bicycle code" size={22} color={DIM} opacity={ringOp} />
          <Label x={RING.x} y={RING.y + RING.ry + 102} text="360 qubits, 12 protected" size={22} color={DIM} opacity={ringOp} />
          <Label x={RING.x - RING.rx - 22} y={RING.y + 30} text="errors" size={28} color={ERR} anchor="end" weight={600} opacity={errName} />
        </g>
      )}

      {/* the gauge */}
      <g transform={gaugeT} opacity={1 - dim * 0.3}>
        <Gauge id={ID} g={G} rise={rise} glow={0.45 + 0.1 * Math.sin(life * 0.9) + pulse * 0.3} ticks={big}>
          <Haze g={G} y1={y24} y2={Y16} life={life} opacity={haze} glow={band} pulse={pulse} />
          <ErrorColumn g={G} lo={LO} hi={HI} known={16} fill={beads} ghost={ghost} life={life} />
          {wander > 0.001 && pin24 < 0.999 && (
            <line x1={G.x - G.w / 2} x2={G.x + G.w / 2} y1={pointerY} y2={pointerY} stroke={INK} strokeWidth={3} opacity={wander * (1 - pin16) * 0.9} />
          )}
        </Gauge>
        {pin16 > 0.001 && <Mark g={G} y={pointerY} label="16" size={88} opacity={clamp(pin16 * 2) * big} grow={pin16} />}
        {pin24 > 0.001 && <Mark g={G} y={y24} label="24" size={88} opacity={clamp(pin24 * 2) * big} grow={pin24} />}
        {wander > 0.001 && pin16 < 0.999 && (
          <line x1={G.x - G.w / 2 - 14} x2={G.x + G.w / 2 + 14} y1={pointerY} y2={pointerY} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={wander * (1 - pin16)} />
        )}
      </g>
      <Label x={G.x} y={G.top - 40} text="distance" size={34} color={GLASS} opacity={title * labels} weight={600} />
      {unk * labels > 0.001 && (
        <g opacity={unk * labels}>
          <line x1={G.x + G.w / 2 + 14} x2={G.x + G.w / 2 + 14} y1={Y24} y2={Y16} stroke="#c9d3df" strokeWidth={2} strokeDasharray="4 5" />
          <Label x={G.x + G.w / 2 + 28} y={(Y16 + Y24) / 2 + 2} text="unknown" size={28} color="#c9d3df" anchor="start" weight={500} />
        </g>
      )}
      <Label x={SIDE_X} y={Y16 + 68} text="when the task was set" size={22} color={DIM} anchor="end" opacity={tag * labels} />
      <Label x={SIDE_X} y={gy(G, 5, LO, HI)} text="errors" size={28} color={ERR} anchor="end" weight={600} opacity={clamp(beads * 2) * labels} />

      {/* the answer sheet with its blank key */}
      {sheet > 0.001 && sheet < 1.999 && (
        <g
          transform={`translate(${40 + (sheet <= 1 ? lerp(520, 0, smooth(sheet)) : lerp(0, 520, smooth(sheet - 1)))},0)`}
          opacity={sheet <= 1 ? clamp(sheet * 2) : 1 - smooth(sheet - 1)}
        >
          <rect x={720} y={130} width={300} height={300} rx={10} fill="#e9edf2" opacity={0.94} />
          <text x={870} y={172} fill="#1c2430" fontFamily={FONT} fontSize={30} fontWeight={700} textAnchor="middle" dominantBaseline="middle">
            answer key
          </text>
          <line x1={744} x2={996} y1={198} y2={198} stroke="#1c2430" strokeOpacity={0.35} strokeWidth={2} />
          {[0, 1, 2, 3].map((r) => (
            <g key={r}>
              <line x1={748} x2={848} y1={236 + r * 50} y2={236 + r * 50} stroke="#5b6573" strokeWidth={6} strokeLinecap="round" opacity={0.5} />
              <rect x={890} y={216 + r * 50} width={100} height={38} rx={5} fill="none" stroke="#1c2430" strokeOpacity={0.4} strokeWidth={2} />
            </g>
          ))}
          {sheetQ > 0.001 && (
            <text
              x={940}
              y={312}
              fill="#c2410c"
              fontFamily={FONT}
              fontSize={150}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="middle"
              opacity={clamp(sheetQ * 1.5)}
              transform={`translate(940,312) scale(${0.5 + 0.5 * sheetQ}) translate(-940,-312)`}
            >
              ?
            </text>
          )}
        </g>
      )}

      {/* fifty problems */}
      {gridShow > 0.001 &&
        Array.from({ length: COLS * ROWS }, (_, i) =>
          i === HOME_CELL ? null : (
            <MiniGauge key={i} i={i} u={stag(gridShow, CELL_ORDER[i], COLS * ROWS, 0.25)} hazeU={CLEAR.has(i) ? clamp(n41 * 1.5) : stag(n41, OPEN_ORDER[i], 41, 0.2)} clearU={n9} life={life} />
          ),
        )}
      {n50 > 0.001 && (
        <g opacity={n50}>
          <Label x={820} y={170} text="50" size={110} weight={700} anchor="start" />
          <Label x={970} y={180} text="problems" size={36} anchor="start" color={GLASS} />
        </g>
      )}
      {n41 > 0.001 && (
        <g opacity={clamp(n41 * 3) * n50}>
          <Label x={820} y={310} text="41" size={110} weight={700} anchor="start" color="#c9d3df" />
          <Label x={970} y={320} text="open" size={36} anchor="start" color={GLASS} />
        </g>
      )}
      {n9 > 0.001 && (
        <g opacity={n9 * n50}>
          <Label x={826} y={420} text="9" size={64} weight={700} anchor="start" color={INK} />
          <Label x={874} y={424} text="reproduce known results" size={26} anchor="start" color={GLASS} />
        </g>
      )}

      {/* the claim and its twin */}
      {claimOp > 0.001 && (
        <g transform={`translate(0,${fall * 120})`}>
          <Claim x={cA.x} y={cA.y} w={cw} scale={lerp(0.5, 1, smooth(claimIn))} q={1 - clamp(sounds * 2)} opacity={claimOp} text={sounds > 0.5 ? 'sounds right' : undefined} />
          <Label x={cA.x + cw / 2 + 22} y={cA.y - 4} text="claim" size={30} color={DIM} anchor="start" opacity={claimOp * clamp((claimIn - 0.8) * 5) * (1 - agent) * (1 - clamp(tw * 3))} />
          {twin > 0.001 && <Claim x={cB.x} y={cB.y} w={cw} q={1 - clamp(sounds * 2)} opacity={claimOp * clamp(twin * 3)} text={sounds > 0.5 ? 'sounds right' : undefined} />}
          <Label x={(cA.x + cB.x) / 2} y={cA.y - 92} text="an example" size={24} color={DIM} opacity={example * claimOp} />
          <Label x={cA.x} y={cA.y + 92} text="wrong" size={32} color={INK} opacity={nameW * claimOp} />
          <Label x={cB.x} y={cB.y + 92} text="right" size={32} color={INK} opacity={nameR * claimOp} />
        </g>
      )}

      {/* the clean box: back and side */}
      {box > 0.001 && (
        <g opacity={box}>
          <path d={`M${BOX.x - BOX.hw},${BOX.top} L${BOX.x - BOX.hw + BOX.depth},${BOX.top - BOX.depth} L${BOX.x + BOX.hw + BOX.depth},${BOX.top - BOX.depth} L${BOX.x + BOX.hw},${BOX.top} Z`} fill="#0e151f" stroke={GLASS} strokeOpacity={0.45} strokeWidth={1.5} />
          <path d={`M${BOX.x + BOX.hw},${BOX.top} L${BOX.x + BOX.hw + BOX.depth},${BOX.top - BOX.depth} L${BOX.x + BOX.hw + BOX.depth},${BOX.bot - BOX.depth} L${BOX.x + BOX.hw},${BOX.bot} Z`} fill="#18222f" stroke={GLASS} strokeOpacity={0.45} strokeWidth={1.5} />
        </g>
      )}

      {/* the file, the evidence, and the line of light under it */}
      {light > 0.001 && (
        <g opacity={lightOp}>
          <line x1={lightX - lightHalf} x2={lerp(lightX - lightHalf, lightX + lightHalf, light)} y1={lightY} y2={lightY} stroke={FILE} strokeWidth={12} strokeOpacity={0.18} strokeLinecap="round" />
          <line x1={lightX - lightHalf} x2={lerp(lightX - lightHalf, lightX + lightHalf, light)} y1={lightY} y2={lightY} stroke={FILE} strokeWidth={3} strokeLinecap="round" />
          <circle cx={lerp(lightX - lightHalf, lightX + lightHalf, light)} cy={lightY} r={6} fill="#d8fff0" opacity={light < 1 ? 1 : 0.7} />
        </g>
      )}
      {closedX > 0.001 && (
        <g transform={`translate(${fx},${fy}) scale(${closedX},1) translate(${-fx},${-fy})`}>
          <FileBook id={ID} x={fx} y={fy} scale={fScale} opacity={clamp(file * 3)} />
        </g>
      )}
      <OpenFile x={FILE_IN_BOX[0]} y={FILE_IN_BOX[1] - 6} u={openX} />
      <Label x={nameX} y={nameY} text="evidence" size={34} color={FILE} anchor={sl > 0.5 ? 'middle' : 'start'} opacity={fileName * (sl > 0.15 && sl < 0.85 ? 0 : 1)} weight={600} />

      {/* the clean box: its glass front, over the file */}
      {box > 0.001 && (
        <g opacity={box}>
          <rect x={BOX.x - BOX.hw} y={BOX.top} width={BOX.hw * 2} height={BOX.bot - BOX.top} rx={4} fill="#1d2836" fillOpacity={0.82} stroke={GLASS} strokeOpacity={0.7} strokeWidth={1.8} />
          <line x1={BOX.x - BOX.hw + 10} x2={BOX.x + BOX.hw - 10} y1={BOX.top + 8} y2={BOX.top + 8} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={2} />
          <Label x={BOX.x} y={BOX.bot + 46} text="clean setup" size={30} color={GLASS} weight={600} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
