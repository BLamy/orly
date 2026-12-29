// Skills From Their Own Runs, chapter 1: one skill card is written from a run, named part by part, frozen,
// sent down the three modes, and finally stands inside the ring of the benchmark's 100 tasks.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  Dot,
  Glow,
  INK,
  Lock,
  MODE,
  MONO,
  Mark,
  PAPER,
  PURPLE_LIT,
  RED,
  SLATE_LIT,
  SkillCard,
  TEAL_M,
  Tag,
  Txt,
  UI,
  Workspace,
  bump,
  clamp,
  count,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-evoclaw-1';

// ---------------------------------------------------------------------------
// Geometry, worked out once
// ---------------------------------------------------------------------------
const WS_L = { x: 70, y: 170, w: 290, h: 300 };
const WS_R = { x: 920, y: 170, w: 290, h: 300 };
// the first run: a zigzag of steps inside the left workspace
const TRAIL = [
  [110, 420],
  [170, 350],
  [230, 410],
  [290, 330],
  [210, 270],
  [130, 230],
  [250, 215],
].map(([x, y]) => ({ x, y }));
const trailLen = (() => {
  const seg: number[] = [];
  for (let i = 1; i < TRAIL.length; i++) seg.push(Math.hypot(TRAIL[i].x - TRAIL[i - 1].x, TRAIL[i].y - TRAIL[i - 1].y));
  return seg;
})();
const TRAIL_TOTAL = trailLen.reduce((a, b) => a + b, 0);
function trailAt(u: number): { x: number; y: number } {
  let d = clamp(u) * TRAIL_TOTAL;
  for (let i = 0; i < trailLen.length; i++) {
    if (d <= trailLen[i]) {
      const f = d / trailLen[i];
      return { x: lerp(TRAIL[i].x, TRAIL[i + 1].x, f), y: lerp(TRAIL[i].y, TRAIL[i + 1].y, f) };
    }
    d -= trailLen[i];
  }
  return TRAIL[TRAIL.length - 1];
}

// the card's example contents (line 2 calls them example names)
const CARD = {
  title: 'parse-csv',
  trigger: 'when: input is a CSV',
  steps: ['sniff the delimiter', 'validate every row'],
  script: 'sniff.py',
};

// the model's weights: points on a sphere (Fibonacci lattice), turned slowly
const MODEL = { x: 1020, y: 300, r: 160 };
const WEIGHTS = Array.from({ length: 140 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 140;
  const r = Math.sqrt(1 - y * y);
  const th = i * 2.399963;
  return { x: Math.cos(th) * r, y, z: Math.sin(th) * r };
});

// lanes for the three modes
const LY = [158, 298, 438];
const MINI = { w: 150, h: 92 };
const SLOT_X = 720;
const FRESH_X = 830;

// the 100-task field: a 10 × 10 grid that later becomes a ring
const FIELD = { cx: 430, cy: 300, pitch: 32 };
const RING = { cx: 560, cy: 282, rx: 255, ry: 182 };
const FAMILIES = [
  { name: 'coding', x: 262, y: 196, a: 'end' as const, word: 'coding' },
  { name: 'data', x: 262, y: 304, a: 'end' as const, word: 'data' },
  { name: 'office', x: 262, y: 412, a: 'end' as const, word: 'office' },
  { name: 'security', x: 598, y: 196, a: 'start' as const, word: 'security' },
  { name: 'operations', x: 598, y: 304, a: 'start' as const, word: 'operations' },
  { name: 'documents', x: 598, y: 412, a: 'start' as const, word: 'document' },
];

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
type CardPose = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 — run, look back, write, start smarter, the dream
  const card = tl.channel<CardPose>('card', { x: 640, y: 315, k: 0.95 });
  const cardIn = tl.channel('cardIn', 0);
  const ws = tl.channel('ws', 0);
  const run = tl.channel('run', 0);
  const tick = tl.channel('tick', 0);
  const scan = tl.channel('scan', 0);
  const ink = tl.channel('ink', 0);
  const rGlow = tl.channel('rGlow', 0);
  const stairs = tl.channel('stairs', 0);
  const fall = tl.channel('fall', 0);
  tl.tween(cardIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(ws, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(run, 1, { at: 0.6, dur: voice.after(0, 'task') - 0.8, ease: ease.linear });
  tl.tween(tick, 1, { at: voice.on(0, 'task') + 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(scan, 1, { at: voice.on(0, 'looks back'), dur: 1.3, ease: ease.move });
  tl.tween(ink, 1, { at: voice.on(0, 'writes down'), dur: 1.4, ease: ease.draw });
  tl.tween(card, { x: 1065, y: 320, k: 0.62 }, { at: voice.on(0, 'next run') , dur: 1.0, ease: ease.move });
  tl.tween(rGlow, 1, { at: voice.on(0, 'starts smarter'), dur: 0.6, ease: ease.enter });
  tl.tween(ws, 0, { at: voice.on(0, 'compounding') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(rGlow, 0, { at: voice.on(0, 'compounding') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(card, { x: 600, y: 330, k: 0.95 }, { at: voice.on(0, 'compounding') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(stairs, 1, { at: voice.on(0, 'compounding'), dur: 1.3, ease: ease.move });
  // line 1 — the dream cracks; a question; measured
  const q = tl.channel('q', 0);
  const bench = tl.channel('bench', 0);
  const skmd = tl.channel('skmd', 0);
  const ruler = tl.channel('ruler', 0);
  tl.tween(fall, 1, { at: voice.at(1) + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(card, { x: 560, y: 315, k: 0.95 }, { at: voice.at(1) + 0.6, dur: 1.2, ease: ease.move });
  tl.tween(bench, 1, { at: voice.on(1, 'benchmark'), dur: 0.6, ease: ease.enter });
  tl.tween(bench, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(skmd, 1, { at: voice.on(2, 'procedural'), dur: 0.6, ease: ease.enter });
  tl.tween(skmd, 0, { at: voice.on(2, 'injected') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(q, 1, { at: voice.on(1, 'does that'), dur: 0.6, ease: ease.pop });
  tl.tween(q, 0, { at: voice.on(1, 'measured') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.on(1, 'measured') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ruler, 0, { at: voice.at(2) + 0.7, dur: 0.5, ease: ease.move });

  // line 2 — the card grows; its parts are named; it goes into the context; no retraining
  const erase = tl.channel('erase', 0);
  const pTitle = tl.channel('pTitle', 0);
  const pTrig = tl.channel('pTrig', 0);
  const pSteps = tl.channel('pSteps', 0);
  const pScript = tl.channel('pScript', 0);
  const partsLbl = tl.channel('partsLbl', 1);
  const model = tl.channel('model', 0);
  const strike = tl.channel('strike', 0);
  tl.tween(erase, 1, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(card, { x: 545, y: 300, k: 1.12 }, { at: voice.at(2) + 0.5, dur: 1.3, ease: ease.move });
  tl.tween(pTitle, 1, { at: voice.on(2, 'name'), dur: 0.5, ease: ease.enter });
  tl.tween(pTrig, 1, { at: voice.on(2, 'trigger'), dur: 0.7, ease: ease.enter });
  tl.tween(pSteps, 1, { at: voice.on(2, 'numbered'), dur: 0.9, ease: ease.draw });
  tl.tween(pScript, 1, { at: voice.on(2, 'helper'), dur: 0.6, ease: ease.enter });
  tl.tween(partsLbl, 0, { at: voice.on(2, 'injected') - 0.15, dur: 0.45, ease: ease.move });
  tl.tween(model, 1, { at: voice.on(2, 'injected') + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(card, { x: 735, y: 300, k: 0.62 }, { at: voice.on(2, 'injected') - 0.1, dur: 1.0, ease: ease.move });
  const noRe = tl.channel('noRe', 0);
  tl.tween(noRe, 1, { at: voice.on(2, 'no retraining'), dur: 0.4, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(2, 'retraining'), dur: 0.6, ease: ease.draw });

  // line 3 — frozen; fingerprints before and after; an edit would break them
  const lock = tl.channel('lock', 0);
  const hashB = tl.channel('hashB', 0);
  const hashA = tl.channel('hashA', 0);
  const edit = tl.channel('edit', 0);
  const hold = tl.channel('hold', 0);
  tl.tween(model, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(card, { x: 470, y: 300, k: 1.0 }, { at: voice.at(3), dur: 0.9, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(3, 'frozen'), dur: 0.6, ease: ease.pop });
  tl.tween(hashB, 1, { at: voice.on(3, 'before'), dur: 0.5, ease: ease.enter });
  tl.tween(hashA, 1, { at: voice.on(3, 'after'), dur: 0.5, ease: ease.enter });
  tl.tween(edit, 1, { at: voice.on(3, 'quietly'), dur: 1.0, ease: ease.move });
  tl.tween(edit, 0, { at: voice.on(3, 'what you wrote'), dur: 0.7, ease: ease.move });
  tl.tween(hold, 1, { at: voice.on(3, 'what you wrote'), dur: 0.6, ease: ease.enter });
  tl.tween(hold, 0, { at: voice.end(3) + 0.2, dur: 0.6, ease: ease.move });

  // line 4 — three modes: Baseline, Pre skill
  const hashOut = tl.channel('hashOut', 0);
  const blank = tl.channel('blank', 0);
  const lane = [tl.channel('lane0', 0), tl.channel('lane1', 0), tl.channel('lane2', 0)];
  const l0ws = tl.channel('l0ws', 0);
  const l0x = tl.channel('l0x', 0);
  const l1au = tl.channel('l1au', 0);
  const l1doc = tl.channel('l1doc', 0);
  const l1files = tl.channel('l1files', 0);
  const l1ink = tl.channel('l1ink', 0);
  const l1fresh = tl.channel('l1fresh', 0);
  const relock = tl.channel('relock', 0);
  tl.tween(hashOut, 1, { at: voice.on(4, 'three modes') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lock, 0, { at: voice.on(4, 'three modes') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(blank, 1, { at: voice.on(4, 'three modes'), dur: 0.8, ease: ease.move });
  tl.tween(card, { x: 1112, y: 300, k: 0.52 }, { at: voice.on(4, 'three modes') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(card, { x: SLOT_X, y: LY[1], k: 0.24 }, { at: voice.on(4, 'pre skill') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lane[0], 1, { at: voice.on(4, 'baseline') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(l0ws, 1, { at: voice.on(4, 'just solve'), dur: 0.6, ease: ease.enter });
  tl.tween(l0x, 1, { at: voice.on(4, 'no skills'), dur: 0.5, ease: ease.pop });
  tl.tween(lane[1], 1, { at: voice.on(4, 'pre skill') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(l1au, 1, { at: voice.on(4, 'write'), dur: 0.6, ease: ease.enter });
  tl.tween(l1doc, 1, { at: voice.on(4, 'task prompt'), dur: 0.5, ease: ease.enter });
  tl.tween(l1files, 1, { at: voice.on(4, 'input files'), dur: 0.5, ease: ease.enter });
  tl.tween(l1ink, 1, { at: voice.on(4, 'input files') + 0.2, dur: 1.0, ease: ease.draw });
  tl.tween(l1fresh, 1, { at: voice.on(4, 'hand'), dur: 0.6, ease: ease.enter });
  tl.tween(card, { x: FRESH_X + 44, y: LY[1], k: 0.24 }, { at: voice.on(4, 'hand'), dur: 0.8, ease: ease.move });
  tl.tween(relock, 1, { at: voice.on(4, 'fresh copy'), dur: 0.5, ease: ease.pop });

  // line 5 — Post skill
  const l2ws = tl.channel('l2ws', 0);
  const l2tick = tl.channel('l2tick', 0);
  const l2bundle = tl.channel('l2bundle', 0);
  const cardB = tl.channel<CardPose>('cardB', { x: SLOT_X, y: LY[2], k: 0.24 });
  const cardBIn = tl.channel('cardBIn', 0);
  const l2fresh = tl.channel('l2fresh', 0);
  const lockB = tl.channel('lockB', 0);
  tl.tween(lane[2], 1, { at: voice.on(5, 'post skill') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(l2ws, 1, { at: voice.on(5, 'solve'), dur: 0.6, ease: ease.enter });
  tl.tween(l2tick, 1, { at: voice.on(5, 'once'), dur: 0.4, ease: ease.pop });
  tl.tween(l2bundle, 1, { at: voice.on(5, 'compact'), dur: 1.0, ease: ease.move });
  tl.tween(cardBIn, 1, { at: voice.on(5, 'write'), dur: 0.9, ease: ease.draw });
  tl.tween(l2fresh, 1, { at: voice.on(5, 'execute'), dur: 0.6, ease: ease.enter });
  tl.tween(cardB, { x: FRESH_X + 44, y: LY[2], k: 0.24 }, { at: voice.on(5, 'execute'), dur: 0.8, ease: ease.move });
  tl.tween(lockB, 1, { at: voice.on(5, 'fresh workspace'), dur: 0.5, ease: ease.pop });

  // line 6 — the arena
  const lanesOut = tl.channel('lanesOut', 0);
  const field = tl.channel('field', 0);
  const n502 = tl.channel('n502', 0);
  const fam = tl.channel('fam', 0);
  tl.tween(lanesOut, 1, { at: voice.on(6, 'one hundred') - 0.5, dur: 0.9, ease: ease.move });
  tl.tween(field, 1, { at: voice.on(6, 'one hundred') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(n502, 1, { at: voice.on(6, 'five hundred'), dur: voice.after(6, 'two') - voice.on(6, 'five hundred'), ease: ease.linear });
  FAMILIES.forEach((f, i) => tl.tween(fam, i + 1, { at: voice.on(6, f.word) - 0.05, dur: 0.45, ease: ease.enter }));

  // line 7 — same tasks, same models; the card in the middle of them
  const ring = tl.channel('ring', 0);
  const same = tl.channel('same', 0);
  const tested = tl.channel('tested', 0);
  const also = tl.channel('also', 0);
  const spot = tl.channel('spot', 0);
  const famOut = tl.channel('famOut', 0);
  tl.tween(famOut, 1, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(ring, 1, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(same, 1, { at: voice.at(7) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(same, 2, { at: voice.on(7, 'same#2'), dur: 0.5, ease: ease.enter });
  tl.set(card, { x: RING.cx, y: RING.cy, k: 0.2 }, voice.at(7));
  tl.tween(card, { x: RING.cx, y: RING.cy, k: 0.6 }, { at: voice.on(7, 'skill loop') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tested, 1, { at: voice.on(7, 'skill loop') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(also, 1, { at: voice.on(7, 'reuse prompt'), dur: 0.6, ease: ease.enter });
  tl.tween(spot, 1, { at: voice.on(7, 'nowhere'), dur: 0.7, ease: ease.enter });

  return {
    tl, drift, bench, skmd, card, cardIn, ws, run, tick, scan, ink, rGlow, stairs, fall, q, ruler,
    erase, pTitle, pTrig, pSteps, pScript, partsLbl, model, strike,
    noRe, lock, hashB, hashA, edit, hold,
    hashOut, blank, lane, l0ws, l0x, l1au, l1doc, l1files, l1ink, l1fresh, relock,
    l2ws, l2tick, l2bundle, cardB, cardBIn, l2fresh, lockB,
    lanesOut, field, n502, fam, ring, same, tested, also, spot, famOut,
  };
}
const scene = buildScene();
const T_L2 = voice.at(2);
const T_L4 = voice.at(4);
const T_L7 = voice.at(7);

// ---------------------------------------------------------------------------
// Small drawn parts
// ---------------------------------------------------------------------------
/** a short run inside a mini workspace: four steps that light in turn */
function MiniRun({ x, y, u, color = '#c9d6ea' }: { x: number; y: number; u: number; color?: string }) {
  const pts = [
    [24, 66],
    [56, 40],
    [88, 62],
    [120, 34],
  ];
  return (
    <g>
      <polyline points={pts.map(([a, b]) => `${x + a},${y + b}`).join(' ')} fill="none" stroke={color} strokeWidth={3} opacity={0.35} />
      {pts.map(([a, b], i) => (
        <circle key={i} cx={x + a} cy={y + b} r={7} fill={stag(u, i, 4, 0.6) > 0.5 ? color : '#3a4658'} />
      ))}
    </g>
  );
}

/** the evidence bundle: a folder with four labelled lines */
function Bundle({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  const items = ['prompt', 'grade', 'outputs', 'transcript'];
  return (
    <g opacity={clamp(u * 3)}>
      <path d={`M${x} ${y + 8} q0 -8 8 -8 h40 l10 10 h84 q8 0 8 8 v96 q0 8 -8 8 h-134 q-8 0 -8 -8 z`} fill="#e9dcc0" stroke="#bfa676" strokeWidth={2} />
      {items.map((s, i) => (
        <text key={s} x={x + 14} y={y + 38 + i * 24} fontSize={20} fontFamily={UI} fontWeight={600} fill="#4a3b22" opacity={stag(u, i, 4, 1)}>
          {s}
        </text>
      ))}
    </g>
  );
}

/** a page with a folded corner: the task prompt and its input files */
function PromptDoc({ x, y, u, files }: { x: number; y: number; u: number; files: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={u}>
      {files > 0.01 && (
        <g opacity={files} transform={`translate(${10 * files} ${-8 * files})`}>
          <rect x={x - 22} y={y - 34} width={50} height={64} rx={5} fill="#c9d1dd" />
        </g>
      )}
      <path d={`M${x - 30} ${y - 26} h36 l14 14 v46 h-50 z`} fill={PAPER} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x - 24} y={y - 6 + i * 11} width={34 - i * 6} height={4} rx={2} fill="#8b7f6c" />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.t;
  const drift = s.get(c.drift);
  const D = voice.duration;
  const bob = Math.sin(drift * D * 1.1) * 4;

  const pose = s.get(c.card);
  const ws = s.get(c.ws);
  const run = s.get(c.run);
  const tick = s.get(c.tick);
  const scan = s.get(c.scan);
  const ink = s.get(c.ink);
  const rGlow = s.get(c.rGlow);
  const stairs = s.get(c.stairs);
  const fall = s.get(c.fall);
  const q = s.get(c.q);
  const ruler = s.get(c.ruler);
  const erase = s.get(c.erase);
  const model = s.get(c.model);
  const strike = s.get(c.strike);
  const lock = s.get(c.lock);
  const hashB = s.get(c.hashB);
  const hashA = s.get(c.hashA);
  const edit = s.get(c.edit);
  const hold = s.get(c.hold);
  const hashOut = s.get(c.hashOut);
  const blank = s.get(c.blank);
  const lanesOut = s.get(c.lanesOut);
  const field = s.get(c.field);
  const ring = s.get(c.ring);
  const famOut = s.get(c.famOut);

  // ---- the hero card's content, by phase
  const early = t < T_L2 + 0.5;
  const lanePhase = t >= voice.on(4, 'three modes') - 0.2 && t < T_L7;
  const partsU = {
    title: s.get(c.pTitle),
    trigger: s.get(c.pTrig),
    steps: s.get(c.pSteps),
    script: s.get(c.pScript),
  };
  let show: { title?: number; trigger?: number; steps?: number; script?: number };
  if (early) {
    const u = ink * (1 - erase);
    show = { title: u, trigger: u, steps: u, script: 0 };
  } else if (lanePhase) {
    const w = Math.max(1 - blank, s.get(c.l1ink));
    show = { title: w, trigger: w, steps: w, script: w };
  } else {
    show = partsU;
  }
  const lbl = s.get(c.partsLbl);
  const litU = (u: number) => (lbl > 0.5 ? bump(u) : 0);
  const lanesOp = 1 - lanesOut;
  const laneDx = -260 * smooth(lanesOut);
  const cardOp = s.get(c.cardIn) * (lanePhase ? lanesOp : 1);
  const cardX = pose.x + (lanePhase ? laneDx : 0);
  const cardY = pose.y + (lanePhase ? 0 : bob * (1 - ruler * 0)) ;
  const lockShut = lanePhase ? s.get(c.relock) : t >= T_L7 ? 1 : lock;
  const lockOp = lanePhase ? s.get(c.relock) * lanesOp : t >= T_L7 ? 1 : lock > 0 ? Math.min(1, lock * 2) : 0;

  // ---- line 0: the trail of the first run
  const head = trailAt(run);
  const scanPt = trailAt(1 - scan);

  // ---- staircase behind the card (the dream), then it falls
  const stairCards = [1, 2, 3].map((i) => {
    const u = stag(stairs, i - 1, 3, 1);
    const fx = fall * (40 + i * 30);
    const fy = fall * fall * (380 + i * 40);
    return {
      x: 600 + 118 * i * u + fx,
      y: 330 - 52 * i * u + fy,
      k: 0.95 - 0.1 * i,
      rot: fall * (14 + i * 9),
      op: u * (1 - fall),
    };
  });

  // ---- the model sphere's weights
  const turn = drift * D * 0.25;
  const wpts = WEIGHTS.map((p) => {
    const x = p.x * Math.cos(turn) + p.z * Math.sin(turn);
    const z = -p.x * Math.sin(turn) + p.z * Math.cos(turn);
    return { x: MODEL.x + x * MODEL.r * 0.86, y: MODEL.y + p.y * MODEL.r * 0.86, z };
  });

  // ---- lanes: flow particles on each lane's track
  const laneU = c.lane.map((ch) => s.get(ch));
  const flowShift = (drift * D * 70) % 70;

  // ---- the 100-task field and the ring it becomes
  const dots = Array.from({ length: 100 }, (_, i) => {
    const gx = FIELD.cx + ((i % 10) - 4.5) * FIELD.pitch;
    const gy = FIELD.cy + (Math.floor(i / 10) - 4.5) * FIELD.pitch;
    const a = (i / 100) * Math.PI * 2 + drift * D * 0.05 - Math.PI / 2;
    const rx = RING.cx + Math.cos(a) * RING.rx;
    const ry = RING.cy + Math.sin(a) * RING.ry;
    const u = smooth(ring);
    const appear = stag(field, i, 100, 25);
    return { x: lerp(gx, rx, u), y: lerp(gy, ry, u), r: lerp(11, 8, u) * (0.3 + 0.7 * appear), op: appear };
  });
  const n502 = count(s.get(c.n502), 502);
  const fam = s.get(c.fam);
  const same = s.get(c.same);
  const tested = s.get(c.tested);
  const also = s.get(c.also);
  const spot = s.get(c.spot);
  // where the "100 tasks" and "502" labels sit: beside the grid, then in the right column
  const ringU = smooth(ring);
  const numX = lerp(980, 1020, ringU);
  const numY = lerp(300, 180, ringU);
  const numSize = lerp(124, 72, ringU);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ================= line 0–1: workspaces, the run, the dream ================= */}
      <Workspace id={ID} {...WS_L} title="first run" opacity={ws}>
        <polyline points={TRAIL.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#56657c" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
        {TRAIL.map((p, i) => {
          const reached = run * (TRAIL.length - 1) >= i - 0.02;
          return <circle key={i} cx={p.x} cy={p.y} r={10} fill={reached ? '#c9d6ea' : '#3a4658'} />;
        })}
        {run > 0 && run < 1 && <circle cx={head.x} cy={head.y} r={15} fill="none" stroke="#e8eef7" strokeWidth={3} />}
        {scan > 0.01 && scan < 0.99 && <Glow id={ID} x={scanPt.x} y={scanPt.y} r={46} opacity={bump(scan) * 1.6} />}
        <Mark x={318} y={420} r={24} ok u={tick} />
      </Workspace>
      <Workspace id={ID} {...WS_R} title="fresh run" opacity={ws} glow={rGlow} />
      {/* what was learned, flowing from the run into the card while it is written */}
      {ink > 0.01 &&
        ink < 0.99 &&
        Array.from({ length: 10 }, (_, j) => {
          const u = clamp(ink * 1.6 - j * 0.06);
          if (u <= 0 || u >= 1) return null;
          const x = lerp(260, 560, u);
          const y = 300 - Math.sin(u * Math.PI) * 80 + j * 3;
          return <circle key={j} cx={x} cy={y} r={5} fill={PURPLE_LIT} opacity={bump(u)} />;
        })}
      {stairCards
        .slice()
        .reverse()
        .map((sc, i) => (
          <SkillCard key={i} id={ID} x={sc.x} y={sc.y} k={sc.k} rot={sc.rot} opacity={sc.op} steps={['xxxxxxxxxxxx', 'xxxxxxxxxx', 'xxxxxxxxxxx']} show={{ steps: 1, trigger: 1 }} trigger="xxxxxxxxxx" />
        ))}
      {stairs > 0.01 && (
        <g opacity={stairs * (1 - fall)}>
          <Txt x={1010} y={128} size={96} weight={800} color={PURPLE_LIT}>
            ?
          </Txt>
          <Txt x={260} y={140} size={40} weight={700}>
            compounding,
          </Txt>
          <Txt x={260} y={190} size={40} weight={700}>
            for free?
          </Txt>
        </g>
      )}

      {/* ================= line 2: the model the card is injected into ================= */}
      {model > 0.01 && (
        <g opacity={model}>
          <circle cx={MODEL.x} cy={MODEL.y} r={MODEL.r} fill="#1a2232" stroke={SLATE_LIT} strokeWidth={2} />
          {wpts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={2.2 + 1.6 * (p.z + 1) * 0.5} fill="#9fb3d1" opacity={0.25 + 0.55 * (p.z + 1) * 0.5} />
          ))}
          <circle cx={MODEL.x - 50} cy={MODEL.y - 60} r={MODEL.r * 0.7} fill="#ffffff" opacity={0.04} />
          <Txt x={MODEL.x} y={MODEL.y - MODEL.r - 18} size={32} weight={700}>
            model
          </Txt>
          <Txt x={735} y={140} size={28} weight={650} color={PURPLE_LIT}>
            context
          </Txt>
          {s.get(c.noRe) > 0.01 && (
            <g opacity={s.get(c.noRe)}>
              <Txt x={MODEL.x + 20} y={MODEL.y + 12} size={34} weight={700} color={INK}>
                retraining
              </Txt>
              <line x1={MODEL.x - 72} x2={MODEL.x - 72 + 184 * strike} y1={MODEL.y} y2={MODEL.y} stroke={RED} strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* ================= lines 4–5: three lanes ================= */}
      {t >= T_L4 - 0.1 && lanesOp > 0.01 && (
        <g opacity={lanesOp} transform={`translate(${laneDx} 0)`}>
          {(['base', 'pre', 'post'] as const).map((m, i) => {
            const u = laneU[i];
            if (u <= 0.01) return null;
            const y = LY[i];
            const x0 = 300;
            const x1 = lerp(x0, 1010, smooth(u));
            const from = i === 0 ? 700 : i === 1 ? 340 : 330;
            return (
              <g key={m}>
                <Txt x={52} y={y + 11} size={32} weight={750} anchor="start" color={MODE[m].color} opacity={clamp(u * 2)}>
                  {MODE[m].name}
                </Txt>
                <line x1={Math.max(x0, from)} x2={x1} y1={y} y2={y} stroke={MODE[m].color} strokeWidth={3} opacity={0.45} />
                {Array.from({ length: 10 }, (_, j) => {
                  const x = from + flowShift + j * 70;
                  if (x > x1 - 6 || x > 1006) return null;
                  return <circle key={j} cx={x} cy={y} r={4} fill={MODE[m].color} opacity={0.8} />;
                })}
              </g>
            );
          })}
          {/* Baseline: just solve, the skill slot crossed out */}
          <Workspace id={ID} x={FRESH_X} y={LY[0] - MINI.h / 2} w={MINI.w} h={MINI.h} title="solve" titleSize={20} opacity={s.get(c.l0ws)}>
            <MiniRun x={FRESH_X} y={LY[0] - MINI.h / 2} u={span(t, voice.on(4, 'just solve'), voice.end(4))} />
          </Workspace>
          {s.get(c.l0x) > 0.01 && (
            <g opacity={s.get(c.l0x)}>
              <rect x={SLOT_X - 36} y={LY[0] - 46} width={72} height={92} rx={8} fill="none" stroke="#7b8494" strokeWidth={2.5} strokeDasharray="7 6" />
              <Mark x={SLOT_X} y={LY[0]} r={22} ok={false} u={s.get(c.l0x)} />
            </g>
          )}
          {/* Pre skill: prompt + files → author → card → fresh run */}
          <PromptDoc x={372} y={LY[1]} u={s.get(c.l1doc)} files={s.get(c.l1files)} />
          {s.get(c.l1doc) > 0.01 && (
            <Txt x={372} y={LY[1] - 52} size={20} weight={600} color={TEAL_M} opacity={s.get(c.l1doc)}>
              {s.get(c.l1files) > 0.5 ? 'prompt + files' : 'prompt'}
            </Txt>
          )}
          <Workspace id={ID} x={445} y={LY[1] - MINI.h / 2} w={MINI.w} h={MINI.h} title="author" titleSize={20} opacity={s.get(c.l1au)}>
            <MiniRun x={445} y={LY[1] - MINI.h / 2} u={span(t, voice.on(4, 'write'), voice.on(4, 'input files') + 1)} color={TEAL_M} />
          </Workspace>
          <Workspace id={ID} x={FRESH_X} y={LY[1] - MINI.h / 2} w={MINI.w} h={MINI.h} title="fresh run" titleSize={20} opacity={s.get(c.l1fresh)} glow={s.get(c.relock)}>
            <MiniRun x={FRESH_X + 40} y={LY[1] - MINI.h / 2} u={span(t, voice.on(4, 'fresh copy'), voice.end(4) + 1.5)} />
          </Workspace>
          {/* Post skill: first run → evidence → card → fresh run */}
          <Workspace id={ID} x={330} y={LY[2] - MINI.h / 2} w={MINI.w} h={MINI.h} title="first run" titleSize={20} opacity={s.get(c.l2ws)}>
            <MiniRun x={330} y={LY[2] - MINI.h / 2} u={span(t, voice.on(5, 'solve'), voice.on(5, 'once') + 0.3)} />
            <Mark x={330 + 130} y={LY[2] + 26} r={14} ok u={s.get(c.l2tick)} />
          </Workspace>
          <g transform={`translate(0 ${-30 * (1 - smooth(s.get(c.l2bundle)))})`}>
            <Bundle x={505} y={LY[2] - 56} u={s.get(c.l2bundle)} />
          </g>
          <Workspace id={ID} x={FRESH_X} y={LY[2] - MINI.h / 2} w={MINI.w} h={MINI.h} title="fresh run" titleSize={20} opacity={s.get(c.l2fresh)} glow={s.get(c.lockB)}>
            <MiniRun x={FRESH_X + 40} y={LY[2] - MINI.h / 2} u={span(t, voice.on(5, 'fresh workspace'), voice.end(5) + 1.2)} />
          </Workspace>
          {(() => {
            const pb = s.get(c.cardB);
            const u = s.get(c.cardBIn);
            return (
              <g>
                <SkillCard id={ID} x={pb.x} y={pb.y} k={pb.k} opacity={clamp(u * 3)} title={CARD.title} trigger={CARD.trigger} steps={CARD.steps} show={{ title: u, trigger: u, steps: u }} />
                <Lock id={ID} x={pb.x + 100 * pb.k} y={pb.y - 194 * pb.k} s={1.15 * pb.k} shut={s.get(c.lockB)} opacity={s.get(c.lockB)} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ================= the hero card ================= */}
      {hold > 0.01 && <Glow id={ID} x={cardX} y={cardY} r={300} opacity={hold} />}
      {spot > 0.01 && <Glow id={ID} x={cardX} y={cardY} r={240} opacity={spot} />}
      <SkillCard
        id={ID}
        x={cardX}
        y={cardY}
        k={pose.k}
        opacity={cardOp}
        title={early ? undefined : CARD.title}
        trigger={CARD.trigger}
        steps={CARD.steps}
        script={early ? undefined : CARD.script}
        show={show}
        ruled
        lit={{ title: litU(partsU.title), trigger: litU(partsU.trigger), steps: litU(partsU.steps), script: litU(partsU.script) }}
        edit={edit > 0.01 ? { line: 1, u: edit, text: 'skip the check' } : undefined}
      />
      <Lock id={ID} x={cardX + 100 * pose.k} y={cardY - 190 * pose.k - 4 * pose.k} s={1.15 * pose.k} shut={lockShut} opacity={lockOp * cardOp} />
      {early && (
        <Txt x={cardX - 150 * pose.k - 22} y={cardY + 10} size={34} weight={700} anchor="end" opacity={s.get(c.cardIn) * (1 - erase) * (1 - smooth(stairs) * (1 - fall)) * span(pose.k, 0.7, 0.9)}>
          skill
        </Txt>
      )}

      {s.get(c.bench) > 0.01 && (
        <Txt x={cardX} y={96} size={44} weight={800} color={PURPLE_LIT} opacity={s.get(c.bench)}>
          EvoClawBench
        </Txt>
      )}
      {s.get(c.skmd) > 0.01 && (
        <Txt x={cardX - 150 * pose.k} y={cardY - 190 * pose.k - 16} size={28} weight={700} anchor="start" mono color={DIM} opacity={s.get(c.skmd)}>
          SKILL.md
        </Txt>
      )}
      {/* line 1: the question, then the ruler */}
      {q > 0.01 && (
        <Txt x={250} y={370} size={170} weight={800} color={AMBER} opacity={Math.min(1, q)}>
          ?
        </Txt>
      )}
      {ruler > 0.01 && (
        <g opacity={ruler} transform={`translate(${60 * (1 - ruler)} 0)`}>
          <rect x={826} y={130} width={44} height={370} rx={6} fill="#d9c9a3" />
          {Array.from({ length: 21 }, (_, i) => (
            <line key={i} x1={826} x2={826 + (i % 10 === 0 ? 30 : i % 5 === 0 ? 22 : 13)} y1={490 - i * 17.5} y2={490 - i * 17.5} stroke="#5a4a2a" strokeWidth={2} />
          ))}
          <Txt x={900} y={328} size={56} weight={800} anchor="start">
            measured
          </Txt>
        </g>
      )}

      {/* line 2: names of the parts, beside them */}
      {!early && t < voice.at(3) && lbl > 0.01 && (
        <g opacity={lbl}>
          {[
            { u: partsU.title, y: 300 + (-190 + 32) * 1.12, text: 'name' },
            { u: partsU.trigger, y: 300 + (-190 + 104) * 1.12, text: 'trigger' },
            { u: partsU.steps, y: 300 + (-190 + 210) * 1.12, text: 'steps' },
          ].map((p) =>
            p.u > 0.01 ? (
              <g key={p.text} opacity={p.u}>
                <Txt x={340} y={p.y + 11} size={30} weight={700} anchor="end" color={PURPLE_LIT}>
                  {p.text}
                </Txt>
              </g>
            ) : null,
          )}
          {partsU.script > 0.01 && (
            <Txt x={930} y={300 + 125 * 1.12 + 10} size={30} weight={700} anchor="start" color={PURPLE_LIT} opacity={partsU.script}>
              script
            </Txt>
          )}
          <Tag x={190} y={470} opacity={partsU.title} color={DIM}>
            example names
          </Tag>
        </g>
      )}

      {/* line 3: fingerprints before and after */}
      {hashB > 0.01 && hashOut < 0.99 && (
        <g opacity={1 - hashOut}>
          {[
            { u: hashB, y: 210, label: 'before', hex: '9f3c a17e', bad: 0 },
            { u: hashA, y: 330, label: 'after', hex: edit > 0.5 ? '51d0 e88b' : '9f3c a17e', bad: edit > 0.5 ? 1 : 0 },
          ].map((h) =>
            h.u > 0.01 ? (
              <g key={h.label} opacity={h.u} transform={`translate(${30 * (1 - h.u)} 0)`}>
                <Txt x={820} y={h.y - 16} size={26} weight={650} anchor="start" color={DIM}>
                  {h.label}
                </Txt>
                <rect x={820} y={h.y} width={270} height={64} rx={12} fill="#141b27" stroke={h.bad ? RED : '#5b6b84'} strokeWidth={2.5} />
                <text x={955} y={h.y + 44} fontSize={34} fontFamily={MONO} fontWeight={700} fill={h.bad ? RED : '#e6edf6'} textAnchor="middle">
                  {h.hex}
                </text>
              </g>
            ) : null,
          )}
          <Mark x={1160} y={300} r={30} ok={edit <= 0.5} u={hashA} />
          {edit > 0.01 && (
            <Txt x={820} y={460} size={26} weight={700} anchor="start" mono color={RED} opacity={clamp(edit * 2 - 0.6)}>
              skill_mutation_violation
            </Txt>
          )}
        </g>
      )}

      {/* ================= lines 6–7: the arena ================= */}
      {field > 0.01 && (
        <g>
          {dots.map((d, i) =>
            d.op > 0.01 ? (
              <g key={i} opacity={d.op}>
                <circle cx={d.x} cy={d.y} r={d.r} fill="#2a3346" />
                <circle cx={d.x} cy={d.y} r={d.r * 0.72} fill={ringU > 0.5 ? PURPLE_LIT : '#c9d6ea'} opacity={lerp(0.85, 0.75, ringU)} />
              </g>
            ) : null,
          )}
          <Txt x={lerp(FIELD.cx, numX, ringU)} y={lerp(122, numY - 80, ringU)} size={lerp(36, 34, ringU)} weight={700} opacity={field} anchor="middle">
            100 tasks
          </Txt>
          {n502 > 0 && (
            <g>
              <Txt x={numX} y={numY + numSize * 0.35} size={numSize} weight={800} color={AMBER}>
                {n502}
              </Txt>
              <Txt x={numX} y={numY + numSize * 0.35 + lerp(52, 40, ringU)} size={lerp(30, 26, ringU)} weight={600} color={DIM}>
                graded sub-problems
              </Txt>
            </g>
          )}
          {FAMILIES.map((f, i) => {
            const u = clamp(fam - i) * (1 - famOut);
            return u > 0.01 ? (
              <Txt key={f.name} x={f.x + (f.a === 'end' ? -1 : 1) * 10 * (1 - u)} y={f.y} size={30} weight={700} anchor={f.a} color={TEAL_M} opacity={u}>
                {f.name}
              </Txt>
            ) : null;
          })}
        </g>
      )}
      {t >= T_L7 && (
        <g>
          {same > 0.01 && (
            <g>
              <Txt x={1020} y={360} size={32} weight={700} opacity={clamp(same)}>
                same tasks
              </Txt>
              <Txt x={1020} y={404} size={32} weight={700} opacity={clamp(same - 1)}>
                same models
              </Txt>
            </g>
          )}
          {tested > 0.01 && (
            <g opacity={tested}>
              <Txt x={165} y={250} size={32} weight={750} color={PURPLE_LIT}>
                tested:
              </Txt>
              <Txt x={165} y={292} size={32} weight={750} color={PURPLE_LIT}>
                the skill loop
              </Txt>
            </g>
          )}
          {also > 0.01 && (
            <g opacity={also}>
              <Txt x={165} y={360} size={24} weight={600} color={DIM}>
                also changes:
              </Txt>
              <Txt x={165} y={392} size={24} weight={600} color={DIM}>
                reuse prompt,
              </Txt>
              <Txt x={165} y={424} size={24} weight={600} color={DIM}>
                fresh start
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
