// Ran Clean, chapter 3: the agent checks the sheet with its own plan and never looks inside it; a stencil of allowed
// changes that doesn't come from that plan is compared with every cell the agent wrote, and the N/A cells fail it.
// Then a bracket passes the loads it was shown and cracks under a held-back one: of 100 designs, 98% pass the
// visible loads and 70% pass them all.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  CELLS,
  DIM,
  FAIL,
  FONT,
  INK,
  Label,
  NACell,
  NA_CELLS,
  PASS,
  PLAN_A,
  PLAN_B,
  PROGRAM,
  PointerTag,
  SH,
  SHEET_H,
  SHEET_W,
  Sheet,
  Stencil,
  TOUCHED,
  bump,
  clamp,
  colX,
  lerp,
  smooth,
  stag,
} from './cast';
import type { Cell, CellLook } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'ran-clean-3';
const FAIL_LABEL = '#ffb0a8';

// ── the agent's fill plan: two blocks of columns ──
const DATA_Y = SH.y0 + SH.rh;
const DATA_H = SHEET_H - SH.rh;
const PLAN_RECTS = [PLAN_A, PLAN_B].map(([a, b]) => ({ x: colX(a), w: colX(b + 1) - colX(a) }));
const PLAN_CELLS = CELLS.filter((c) => c.inPlan);
/** the beam's clip: the sheet with the plan cut out */
const OUTSIDE_D =
  `M${SH.x0},${DATA_Y}h${SHEET_W}v${DATA_H}h${-SHEET_W}Z` + PLAN_RECTS.map((r) => `M${r.x},${DATA_Y}h${r.w}v${DATA_H}h${-r.w}Z`).join('');
const N_TOUCHED = TOUCHED.length;

// ── the list of allowed changes: a plain paper card written outside the agent, which becomes the stencil ──
const CARD = { x: 920, y: 150, w: 328, h: 268 };
const PLATE = { x: SH.x0 - 10, y: SH.y0 - 10, w: SHEET_W + 20, h: SHEET_H + 20 };
const PAPER_INK = '#1d2631';

/** one N/A cell carries the tag: in the bottom row, nearest the middle, so the tag can sit just under the sheet */
const TAGGED: Cell = NA_CELLS.slice().sort((p, q) => q.row - p.row || Math.abs(p.col - 10.5) - Math.abs(q.col - 10.5))[0];
const TAG_W = 196;
const TAG_Y = SH.y0 + SHEET_H + 66;

// ── the eye of the self-check, at the right of the sheet ──
const EYE = { x: 1090, y: 236, w: 140, h: 66 };

// ── the bracket (an example: a generic part) ──
const ARM_Y = 430;
const CRACK_X = 792;
const SOLID = [642, 690, 738];
const HIDDEN = [808, 866];
const SCREEN = { x: 776, y: 206, w: 124, h: 142 };
/** the long arm bends this far at the crack, and the broken end drops clear of the root */
const BEND_DEG = 15;
const PIVOT = { x: CRACK_X, y: ARM_Y + 40 };
const bendAt = (x: number, y: number, c: number): [number, number] => {
  const a = ((BEND_DEG * c) * Math.PI) / 180;
  const dx = x - PIVOT.x;
  const dy = y - PIVOT.y;
  return [PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a) + 3 * c, PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a) + 6 * c];
};
/** the crack: a jagged split through the whole arm, widest at the top where it opens */
const CRACK_D = (c: number) => {
  const top = ARM_Y - 16;
  const bot = ARM_Y + 48;
  const jag = [0, 5, -4, 6, -5, 3, -2, 0];
  const n = jag.length - 1;
  const left: string[] = [];
  const right: string[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const y = lerp(top, bot, t);
    const w = lerp(40, 10, t) * c;
    const cx = CRACK_X + 6 + jag[k];
    left.push(`${(cx - w / 2).toFixed(1)},${y.toFixed(1)}`);
    right.unshift(`${(cx + w / 2 + jag[n - k] * 0.4).toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${left.join('L')}L${right.join('L')}Z`;
};

// ── 100 designs ──
const TILE = 32;
const GAP = 6;
const GRID = { x: 640 - (10 * TILE + 9 * GAP) / 2 - 150, y: 120 };
const TILES = (() => {
  const rand = mulberry32(98);
  const idx = Array.from({ length: 100 }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const fate = new Array<number>(100).fill(0); // 0 passes all, 1 fails the visible loads, 2 fails only once the held-back are added
  idx.slice(0, 2).forEach((i) => (fate[i] = 1));
  idx.slice(2, 30).forEach((i) => (fate[i] = 2));
  let k = 0;
  return Array.from({ length: 100 }, (_, i) => ({
    i,
    x: GRID.x + (i % 10) * (TILE + GAP),
    y: GRID.y + Math.floor(i / 10) * (TILE + GAP),
    fate: fate[i],
    flip: fate[i] === 2 ? k++ : -1,
  }));
})();
const GRID_W = 10 * TILE + 9 * GAP;
const GRID_H = 10 * TILE + 9 * GAP;
/** the tag for what the held-back loads caught touches one of those 28: the lowest, nearest the middle */
const CAUGHT_TILE = TILES.filter((t) => t.fate === 2).sort((a, b) => b.y - a.y || Math.abs(a.x - (GRID.x + GRID_W / 2)) - Math.abs(b.x - (GRID.x + GRID_W / 2)))[0];
const CAUGHT_TAG = { x: GRID.x + GRID_W / 2, y: GRID.y + GRID_H + 54 };
const NX = 968;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const eye = tl.channel('eye', 0);
  const plan = tl.channel('plan', 0);
  const key = tl.channel('key', 0);
  const beam = tl.channel('beam', 0);
  const beamOn = tl.channel('beamOn', 0);
  const dark = tl.channel('dark', 0);
  const card = tl.channel('card', 0);
  const ghost = tl.channel('ghost', 0);
  const lower = tl.channel('lower', 0);
  const scan = tl.channel('scan', 0);
  const poke = tl.channel('poke', 0);
  const notList = tl.channel('notList', 0);
  const reg = tl.channel('reg', 0);
  const away = tl.channel('away', 0);
  const part = tl.channel('part', 0);
  const loads = tl.channel('loads', 0);
  const loadLab = tl.channel('loadLab', 0);
  const hidden = tl.channel('hidden', 0);
  const crack = tl.channel('crack', 0);
  const tiles = tl.channel('tiles', 0);
  const pass = tl.channel('pass', 0);
  const flip = tl.channel('flip', 0);
  const n98 = tl.channel('n98', 0);
  const n70 = tl.channel('n70', 0);
  const n100 = tl.channel('n100', 0);
  const caught = tl.channel('caught', 0);
  const caughtTag = tl.channel('caughtTag', 0);
  const same = tl.channel('same', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 646, y: 356, k: 1.016 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the agent's own eye opens
  tl.tween(eye, 1, { at: voice.on(0, 'check') - 0.1, dur: 0.7, ease: ease.enter });

  // 1 — its fill plan, then the plan as the answer key
  tl.tween(plan, 1, { at: voice.on(1, 'plan'), dur: 1.2, ease: ease.draw });
  tl.tween(key, 1, { at: voice.on(1, 'answer'), dur: 0.9, ease: ease.linear });

  // 2 — the beam checks only outside the plan; inside, left out of the check, stays dark
  tl.tween(beamOn, 1, { at: voice.on(2, 'nothing') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(beam, 1, { at: voice.on(2, 'nothing'), dur: voice.on(2, 'left out') - voice.on(2, 'nothing') - 0.2, ease: ease.linear });
  tl.tween(beamOn, 0, { at: voice.on(2, 'left out') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(dark, 1, { at: voice.on(2, 'left out'), dur: 0.9, ease: ease.move });

  // 3 — the plan lifts off; a paper list of allowed changes (an example, with the paper's entries) slides in from
  // beyond the right edge, sits beside a faint outline of the plan, and stays until the scan of line 4 begins; then
  // it lowers onto the sheet as the stencil
  tl.tween(key, 2, { at: voice.on(3, 'mostly'), dur: 1.0, ease: ease.move });
  tl.tween(eye, 0, { at: voice.on(3, 'mostly'), dur: 0.6, ease: ease.move });
  tl.tween(dark, 0.6, { at: voice.on(3, 'mostly'), dur: 1.0, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(3, 'list of allowed changes'), dur: 0.8, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(3, 'plan#3') - 0.25, dur: 0.5, ease: ease.enter });
  const lowerAt = voice.on(4, 'compared') - 0.6;
  tl.tween(lower, 1, { at: lowerAt, dur: 1.0, ease: ease.move });
  tl.tween(ghost, 0, { at: lowerAt, dur: 0.5, ease: ease.move });

  // 4 — every written cell is compared with it: allowed ones green, the N/A cells solid red
  tl.tween(dark, 0, { at: lowerAt + 0.7, dur: 0.5, ease: ease.move });
  const scanAt = lowerAt + 0.9;
  tl.tween(scan, 1, { at: scanAt, dur: voice.on(4, 'regression') - scanAt - 0.1, ease: ease.linear });
  tl.tween(reg, 1, { at: voice.on(4, 'regression'), dur: 0.5, ease: ease.enter });
  // the edit that fits the plan but breaks something: one tag points at one N/A cell while the others pulse once
  tl.tween(poke, 1, { at: voice.on(4, 'catches an edit'), dur: 1.0, ease: ease.linear });
  tl.tween(notList, 1, { at: voice.on(4, 'catches an edit'), dur: 0.5, ease: ease.enter });

  // 5 — a similar risk in engineering: the sheet leaves as the part arrives; the loads press, and one is labelled on
  // "loads", held through "the forces it has to hold"
  tl.tween(reg, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(notList, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(away, 1, { at: voice.on(5, 'designs') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(part, 1, { at: voice.on(5, 'designs') + 0.15, dur: 0.8, ease: ease.enter });
  tl.tween(loads, 1, { at: voice.on(5, 'loads'), dur: 0.9, ease: ease.linear });
  tl.tween(loadLab, 1, { at: voice.on(5, 'loads'), dur: 0.5, ease: ease.enter });

  // 6 — loads held back behind a screen; the part cracks under one of them
  tl.tween(hidden, 1, { at: voice.on(6, 'held'), dur: 0.9, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(6, 'still'), dur: 0.7, ease: ease.pop });

  // 7 — the same designs, two sets of loads: 98% pass the visible loads; with the held-back loads added, 70% pass all
  tl.tween(tiles, 1, { at: voice.at(7) - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(7, 'Same designs'), dur: 0.5, ease: ease.enter });
  tl.tween(pass, 1, { at: voice.on(7, '98'), dur: 1.0, ease: ease.linear });
  tl.tween(n98, 1, { at: voice.on(7, '98'), dur: 0.45, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(7, '70'), dur: 0.9, ease: ease.linear });
  tl.tween(n70, 1, { at: voice.on(7, '70'), dur: 0.45, ease: ease.enter });

  // 8 — 100 designs, only the loads changed; what the held-back loads caught glows once and is tagged, held to the end
  // the count comes only now, on "100 designs", in place of the line-7 heading; the tag on the phrase that names it
  tl.tween(same, 0, { at: voice.at(8) + 0.02, dur: 0.35, ease: ease.move });
  tl.tween(n100, 1, { at: voice.on(8, '100 designs'), dur: 0.45, ease: ease.enter });
  tl.tween(caught, 1, { at: voice.on(8, 'held-back') - 0.2, dur: 1.6, ease: ease.linear });
  tl.tween(caughtTag, 1, { at: voice.on(8, 'held-back') - 0.2, dur: 0.5, ease: ease.enter });

  return { tl, cam, life, eye, plan, key, beam, beamOn, dark, card, ghost, lower, scan, poke, notList, reg, away, part, loads, loadLab, hidden, crack, tiles, pass, flip, n98, n70, n100, caught, caughtTag, same };
}
const scene = buildScene();

function Eye({ u, look }: { u: number; look: number }) {
  if (u <= 0.001) return null;
  const { x, y, w, h } = EYE;
  const o = smooth(u);
  const hh = (h / 2) * o;
  const lid = `M${x - w / 2},${y} Q${x},${y - hh * 2} ${x + w / 2},${y} Q${x},${y + hh * 2} ${x - w / 2},${y} Z`;
  const px = x - 18 - 10 * look;
  return (
    <g opacity={clamp(u * 3)}>
      <circle cx={x} cy={y} r={w * 0.62} fill={PROGRAM} opacity={0.06 * o} />
      <clipPath id={`${ID}-eye`}>
        <path d={lid} />
      </clipPath>
      <path d={lid} fill="#0f1a17" stroke={PROGRAM} strokeWidth={3} />
      <g clipPath={`url(#${ID}-eye)`}>
        <circle cx={px} cy={y} r={24} fill={PROGRAM} opacity={0.85} />
        <circle cx={px} cy={y} r={10} fill="#07110d" />
        <circle cx={px + 7} cy={y - 8} r={4} fill="#fff" opacity={0.8} />
      </g>
    </g>
  );
}

/** a load: an arrow pressing down on the arm's top face; held-back loads are dashed */
function Arrow({ x, u, dashed = false, bob = 0 }: { x: number; u: number; dashed?: boolean; bob?: number }) {
  if (u <= 0.001) return null;
  const tip = ARM_Y - 8 + bob;
  const top = tip - 150 - 36 * (1 - u);
  return (
    <g opacity={clamp(u * 2)} transform={`translate(0,${-36 * (1 - smooth(u))})`}>
      <line x1={x} x2={x} y1={top} y2={tip - 16} stroke={INK} strokeWidth={4} strokeDasharray={dashed ? '9 8' : undefined} strokeLinecap="round" />
      <path d={`M${x - 11},${tip - 20} L${x},${tip} L${x + 11},${tip - 20} Z`} fill={dashed ? 'none' : INK} stroke={INK} strokeWidth={dashed ? 2.4 : 0} strokeDasharray={dashed ? '5 4' : undefined} />
    </g>
  );
}

function Bracket({ u, crack }: { u: number; crack: number }) {
  if (u <= 0.001) return null;
  const s = 0.92 + 0.08 * smooth(u);
  const c = smooth(crack);
  return (
    <g opacity={clamp(u * 1.5)} transform={`translate(730,330) scale(${s}) translate(-730,-330)`}>
      <defs>
        <linearGradient id={`${ID}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9c5d2" />
          <stop offset="1" stopColor="#64717f" />
        </linearGradient>
        <linearGradient id={`${ID}-steel2`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d4dde7" />
          <stop offset="1" stopColor="#7d8a98" />
        </linearGradient>
      </defs>
      {/* the wall it is bolted to */}
      <rect x={526} y={146} width={34} height={346} fill="#1a2028" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={526} x2={548} y1={156 + i * 28} y2={142 + i * 28} stroke="#5b6878" strokeWidth={2} />
      ))}
      <line x1={560} x2={560} y1={146} y2={492} stroke="#8d9aab" strokeWidth={2} />
      {/* shadow */}
      <ellipse cx={740} cy={506} rx={200} ry={12} fill="#000" opacity={0.35} />
      {/* leg */}
      <path d={`M560,170 L574,160 L614,160 L600,170 Z`} fill="#dbe4ee" />
      <rect x={560} y={170} width={40} height={300} fill={`url(#${ID}-steel)`} />
      {/* gusset */}
      <path d={`M600,${ARM_Y} L600,300 L730,${ARM_Y} Z`} fill={`url(#${ID}-steel2)`} />
      <path d={`M600,300 L730,${ARM_Y}`} stroke="#eef4fa" strokeOpacity={0.7} strokeWidth={1.5} />
      <circle cx={636} cy={396} r={9} fill="#202832" />
      {/* arm: the root, then the end beyond the crack, which sags */}
      <path d={`M600,${ARM_Y} L614,${ARM_Y - 10} L${CRACK_X + 14},${ARM_Y - 10} L${CRACK_X},${ARM_Y} Z`} fill="#dbe4ee" />
      <rect x={600} y={ARM_Y} width={CRACK_X - 600} height={40} fill={`url(#${ID}-steel)`} />
      <g transform={`translate(${(3 * c).toFixed(2)},${(6 * c).toFixed(2)}) rotate(${(BEND_DEG * c).toFixed(2)},${PIVOT.x},${PIVOT.y})`}>
        <path d={`M${CRACK_X},${ARM_Y} L${CRACK_X + 14},${ARM_Y - 10} L914,${ARM_Y - 10} L900,${ARM_Y} Z`} fill="#dbe4ee" />
        <rect x={CRACK_X} y={ARM_Y} width={900 - CRACK_X} height={40} fill={`url(#${ID}-steel)`} />
        <path d={`M900,${ARM_Y} L914,${ARM_Y - 10} L914,${ARM_Y + 30} L900,${ARM_Y + 40} Z`} fill="#4d5966" />
        <circle cx={858} cy={ARM_Y + 20} r={7} fill="#202832" />
      </g>
      <circle cx={680} cy={ARM_Y + 20} r={7} fill="#202832" />
      <circle cx={580} cy={214} r={8} fill="#202832" />
      <circle cx={580} cy={386} r={8} fill="#202832" />
      <path d={`M560,170 H600`} stroke="#f4f8fc" strokeOpacity={0.6} />
      {/* the split, through the arm's whole thickness, and its name */}
      {crack > 0.01 && (
        <g opacity={clamp(crack * 3)}>
          <path d={CRACK_D(Math.max(0.35, c))} fill={FAIL} opacity={0.22} transform={`translate(${CRACK_X + 6},${ARM_Y + 16}) scale(1.6) translate(${-CRACK_X - 6},${-ARM_Y - 16})`} />
          <path d={CRACK_D(Math.max(0.35, c))} fill={FAIL} stroke="#ffd9d4" strokeOpacity={0.5} strokeWidth={1} strokeLinejoin="round" />
          <path d={`M${CRACK_X - 6},${ARM_Y + 46} L${CRACK_X - 40},${ARM_Y + 92}`} stroke={FAIL} strokeWidth={2} strokeLinecap="round" />
          <Label x={CRACK_X - 46} y={ARM_Y + 112} size={26} anchor="end" color={FAIL_LABEL} weight={700}>
            fails
          </Label>
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const eye = s.get(scene.eye);
  const plan = s.get(scene.plan);
  const key = s.get(scene.key);
  const beam = s.get(scene.beam);
  const beamOn = s.get(scene.beamOn);
  const dark = s.get(scene.dark);
  const cardIn = s.get(scene.card);
  const ghost = s.get(scene.ghost);
  const lower = s.get(scene.lower);
  const scan = s.get(scene.scan);
  const poke = s.get(scene.poke);
  const away = s.get(scene.away);
  const part = s.get(scene.part);
  const loads = s.get(scene.loads);
  const hidden = s.get(scene.hidden);
  const crack = s.get(scene.crack);
  const tiles = s.get(scene.tiles);
  const pass = s.get(scene.pass);
  const flip = s.get(scene.flip);
  const caught = s.get(scene.caught);
  const caughtTag = s.get(scene.caughtTag);
  const notList = s.get(scene.notList);

  // how far the comparison with the stencil has got: written cells in the order the program wrote them
  const scanned = (c: Cell) => (c.order >= 0 ? clamp(scan * (N_TOUCHED + 4) - c.order) : 0);
  const beamX = lerp(SH.x0 + SHEET_W + 10, SH.x0 - 10, beam);
  const look = (c: Cell): CellLook => {
    const L: CellLook = { fill: 1 };
    if (c.kind === 'req') L.glow = 0.8 * scanned(c);
    let lit = 0;
    if (!c.inPlan && beamOn > 0.01) lit = clamp(1 - Math.abs(c.cx - beamX) / 46) * beamOn;
    if (c.order >= 0 && scan > 0 && scan < 1) lit = Math.max(lit, bump(scanned(c)));
    L.lit = lit;
    return L;
  };

  // the sheet's place: home, or gone to the left while the part has the stage
  const e = smooth(away);
  const sheetOp = 1 - smooth(clamp(away * 2.4));
  const sheen = ((life % 16) / 16) * 1.7 - 0.35;

  // the plan outline and its answer key
  const keyLift = clamp(key - 1);
  const keyOp = 1 - smooth(keyLift);
  const keyU = clamp(key);

  const tileOp = smooth(tiles);

  // the card: in from beyond the right edge, then grown and lowered onto the sheet, where it becomes the stencil
  const lw = smooth(lower);
  const cardBox = {
    x: lerp(CARD.x + (1280 + 40 - CARD.x) * (1 - smooth(cardIn)), PLATE.x, lw),
    y: lerp(CARD.y, PLATE.y, lw),
    w: lerp(CARD.w, PLATE.w, lw),
    h: lerp(CARD.h, PLATE.h, lw),
  };
  const cardOp = cardIn > 0.001 ? 1 - smooth(clamp((lower - 0.55) / 0.45)) : 0;
  const cardText = 1 - smooth(clamp(lower * 3));
  const partOp = 1 - smooth(clamp(tiles * 1.6));
  const bob = Math.sin(life * 2.4) * 2.5;
  const naTone = (c: Cell) => Math.max(1 - smooth(clamp(dark * 1.6)), smooth(scanned(c)));

  return (
    <Camera {...s.get(scene.cam)}>
      {sheetOp > 0.01 && (
        <g opacity={sheetOp} transform={`translate(${(-420 * e).toFixed(1)},${(20 * e).toFixed(1)}) scale(${(1 - 0.12 * e).toFixed(4)})`}>
          <Sheet id={ID} look={look} sheen={sheen}>
            {/* the fill plan: a pale outline that becomes a printed key */}
            {plan > 0.01 && keyOp > 0.01 && (
              <g opacity={keyOp} transform={`translate(0,${-60 * smooth(keyLift)})`}>
                {PLAN_RECTS.map((r, j) => (
                  <g key={j}>
                    <rect x={r.x} y={DATA_Y} width={r.w} height={DATA_H * smooth(plan)} fill="#e8edf2" opacity={0.07 + 0.08 * keyU} />
                    <rect x={r.x + 1} y={DATA_Y + 1} width={r.w - 2} height={Math.max(0, DATA_H * smooth(plan) - 2)} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.85} />
                  </g>
                ))}
                {keyU > 0.01 &&
                  PLAN_CELLS.map((c) => {
                    const u = stag(keyU, c.row + (c.col % 3) * 0.3, 13, 0.3);
                    if (u <= 0.01) return null;
                    return <path key={c.i} d={`M${c.x + 8},${c.cy + 1} l5,5 l9,-11`} fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.8 * u} />;
                  })}
              </g>
            )}
            {/* the beam, which never enters the plan */}
            {beamOn > 0.01 && (
              <g opacity={beamOn}>
                <clipPath id={`${ID}-out`}>
                  <path d={OUTSIDE_D} clipRule="evenodd" />
                </clipPath>
                <rect x={beamX - 44} y={DATA_Y} width={88} height={DATA_H} fill={PROGRAM} opacity={0.22} clipPath={`url(#${ID}-out)`} />
              </g>
            )}
            {/* inside the plan: left out of the check, dark */}
            {dark > 0.01 && PLAN_RECTS.map((r, j) => <rect key={j} x={r.x} y={DATA_Y} width={r.w} height={DATA_H} fill="#04060a" opacity={0.55 * dark} />)}
          </Sheet>
          {/* the N/A cells while they are unchecked sit under the stencil */}
          {NA_CELLS.map((c) => (naTone(c) < 0.999 ? <NACell key={c.i} c={c} u={1} tone={0} /> : null))}
          {lower > 0.001 && <Stencil id={ID} lift={0.05 * (1 - lw)} opacity={smooth(clamp((lower - 0.3) / 0.6))} />}
          {/* a faint outline of the agent's plan, beside the card for a beat */}
          {ghost > 0.01 &&
            PLAN_RECTS.map((r, j) => (
              <rect key={`gh${j}`} x={r.x + 1} y={DATA_Y + 1} width={r.w - 2} height={DATA_H - 2} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="7 6" opacity={0.5 * ghost} />
            ))}
          {/* ...and once compared with it, they come up through it, solid red */}
          {NA_CELLS.map((c) => {
            const t = naTone(c);
            if (t <= 0.001) return null;
            const p = smooth(scanned(c));
            const pk = bump(clamp(poke * 1.6 - (c.col + c.row) / 40));
            return (
              <g key={c.i} opacity={t}>
                {p > 0.01 && <circle cx={c.cx} cy={c.cy} r={28} fill={FAIL} opacity={0.16 * p + 0.2 * pk} />}
                <NACell c={c} u={1} solid={p} scale={1 + 0.22 * bump(p) + 0.3 * pk} />
              </g>
            );
          })}
          {/* not on the list: one tag, just under the sheet, pointing up at one N/A cell (the others pulse once) */}
          <PointerTag x={TAGGED.cx} y={TAG_Y} w={TAG_W} text="not on the list" to={[TAGGED.cx, TAGGED.y + SH.rh - 4]} opacity={notList} />
        </g>
      )}

      {/* the self-check's eye, and its beam reaching across the sheet */}
      {beamOn > 0.01 && <path d={`M${EYE.x - 40},${EYE.y} L${beamX + 40},${DATA_Y} L${beamX - 40},${DATA_Y + DATA_H} Z`} fill={PROGRAM} opacity={0.07 * beamOn} />}
      <Eye u={eye} look={beamOn} />
      <Label x={EYE.x} y={EYE.y + 78} size={28} anchor="middle" opacity={clamp(eye * 2 - 1) * (1 - clamp(plan * 3))}>
        self-check
      </Label>
      <Label x={(PLAN_RECTS[1].x + PLAN_RECTS[1].x + PLAN_RECTS[1].w) / 2} y={72} size={28} anchor="middle" opacity={smooth(clamp(plan * 2 - 0.6)) * keyOp * (1 - smooth(clamp(key * 5)))}>
        fill plan
      </Label>
      <Label x={(PLAN_RECTS[1].x + PLAN_RECTS[1].x + PLAN_RECTS[1].w) / 2} y={72} size={28} anchor="middle" opacity={smooth(clamp(key * 4 - 1.2)) * keyOp}>
        answer key
      </Label>
      {/* the dashed outline beside the card is the plan it doesn't come from */}
      <Label x={(PLAN_RECTS[1].x + PLAN_RECTS[1].x + PLAN_RECTS[1].w) / 2} y={72} size={28} anchor="middle" opacity={ghost}>
        the agent's plan
      </Label>
      {/* the list of allowed changes: an example, not a page from the paper */}
      {cardOp > 0.01 && (
        <g opacity={cardOp}>
          <rect x={cardBox.x + 6} y={cardBox.y + 12} width={cardBox.w} height={cardBox.h} rx={8} fill="#000" opacity={0.35 * (1 - lw)} />
          <rect x={cardBox.x} y={cardBox.y} width={cardBox.w} height={cardBox.h} rx={8} fill="#e6ebf0" fillOpacity={1 - 0.75 * lw} stroke="#f7fafc" strokeWidth={1.5} />
          {cardText > 0.01 && (
            <g opacity={cardText} transform={`translate(${cardBox.x},${cardBox.y})`}>
              {/* four pieces of text: the heading, what may change, and what must stay empty (the paper's own count) */}
              <text x={24} y={42} fontFamily={FONT} fontSize={20} fill={PAPER_INK}>
                <tspan fontSize={26} fontWeight={700}>
                  allowed changes:
                </tspan>
                <tspan x={24} dy={27} fontWeight={500} fill="#5a6674">
                  an example
                </tspan>
              </text>
              <line x1={24} x2={CARD.w - 24} y1={88} y2={88} stroke={PAPER_INK} strokeOpacity={0.25} strokeWidth={1.5} />
              <text x={24} y={122} fontFamily={FONT} fontSize={20} fill={PAPER_INK}>
                <tspan fontWeight={700}>may change:</tspan>
                <tspan x={24} dy={25} fontWeight={500}>
                  the 64 requested changes
                </tspan>
              </text>
              <Label x={24} y={190} size={20} weight={700} color={PAPER_INK}>
                must stay empty:
              </Label>
              <text x={24} y={215} fontFamily={FONT} fontSize={20} fontWeight={500} fill={PAPER_INK}>
                <tspan>9 quarter-on-quarter,</tspan>
                <tspan x={24} dy={25}>
                  15 year-on-year cells
                </tspan>
              </text>
            </g>
          )}
        </g>
      )}
      <Label x={1072} y={330} size={30} anchor="middle" opacity={s.get(scene.reg)}>
        regression check
      </Label>

      {/* the part, its loads, and the ones held back */}
      {partOp > 0.01 && (
        <g opacity={partOp}>
          <Bracket u={part} crack={crack} />
          {SOLID.map((x, i) => (
            <Arrow key={x} x={x} u={stag(loads, i, 3, 0.5)} bob={bob} />
          ))}
          {HIDDEN.map((x, i) => {
            const [bx, by] = bendAt(x, ARM_Y - 8, smooth(crack));
            return <Arrow key={x} x={bx} u={stag(hidden, i, 2, 0.6)} dashed bob={bob + by - (ARM_Y - 8)} />;
          })}
          {hidden > 0.01 && (
            <g opacity={smooth(hidden)}>
              <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={10} fill="#0c1016" stroke={INK} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="8 6" />
              {Array.from({ length: 7 }, (_, i) => (
                <line key={i} x1={SCREEN.x + 10} x2={SCREEN.x + SCREEN.w - 10} y1={SCREEN.y + 18 + i * 18} y2={SCREEN.y + 18 + i * 18} stroke={INK} strokeOpacity={0.1} strokeWidth={6} />
              ))}
            </g>
          )}
          <Label x={SOLID[0]} y={250} size={30} anchor="middle" opacity={s.get(scene.loadLab)}>
            load
          </Label>
          <Label x={526} y={128} size={20} color={DIM} weight={500} opacity={clamp(part * 2 - 1)}>
            an example
          </Label>
          <Label x={SCREEN.x + SCREEN.w / 2} y={SCREEN.y - 18} size={28} anchor="middle" opacity={smooth(hidden)}>
            held-back loads
          </Label>
        </g>
      )}

      {/* a hundred designs */}
      {tileOp > 0.01 && (
        <g opacity={tileOp}>
          <Label x={GRID.x + GRID_W / 2} y={GRID.y - 22} size={26} anchor="middle" weight={600} opacity={s.get(scene.same)}>
            the same designs, two sets of loads
          </Label>
          <Label x={GRID.x + GRID_W / 2} y={GRID.y - 22} size={26} anchor="middle" weight={600} opacity={s.get(scene.n100)}>
            n = 100 designs
          </Label>
          {TILES.map((t) => {
            const appear = stag(tiles, t.i, 100, 0.12);
            if (appear <= 0.01) return null;
            const p = stag(pass, t.i, 100, 0.1);
            const f = t.fate === 2 ? stag(flip, t.flip, 28, 0.25) : 0;
            const bad = t.fate === 1 ? p : f;
            const good = t.fate === 1 ? 0 : p * (1 - f);
            const fill = bad > 0.5 ? FAIL : good > 0.01 ? PASS : '#7d8a98';
            // what the held-back loads caught stays lit; everything else dims
            const isCaught = t.fate === 2;
            const dimK = isCaught ? 1 : 1 - 0.65 * smooth(clamp(caught * 3));
            const glowK = isCaught ? bump(caught) : 0;
            const op = (bad > 0.5 ? 0.3 + 0.55 * bad : good > 0.01 ? 0.25 + 0.6 * good : 0.3) * dimK;
            const s2 = 1 + 0.25 * bump(t.fate === 2 ? f : 0) + 0.18 * glowK;
            return (
              <g key={t.i} transform={`translate(${t.x + TILE / 2},${t.y + TILE / 2}) scale(${(s2 * (0.6 + 0.4 * appear)).toFixed(3)})`} opacity={appear}>
                {glowK > 0.01 && <rect x={-TILE / 2 - 6} y={-TILE / 2 - 6} width={TILE + 12} height={TILE + 12} rx={9} fill={FAIL} opacity={0.3 * glowK} />}
                <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} rx={5} fill={fill} opacity={op} />
                <path d="M-8,-9 V8 H9 M-8,1 L1,8" fill="none" stroke="#eef4fa" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.85 * (0.4 + 0.6 * dimK)} />
              </g>
            );
          })}
          <g opacity={s.get(scene.n98)}>
            <text x={NX} y={232} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={96} fill={PASS}>
              98%
            </text>
            <Label x={NX} y={278} size={28} anchor="middle">
              pass the visible loads
            </Label>
          </g>
          {/* what the held-back loads caught */}
          {caughtTag > 0.01 && (
            <g opacity={caughtTag}>
              <path d={`M${CAUGHT_TAG.x},${CAUGHT_TAG.y - 26} L${CAUGHT_TILE.x + TILE / 2},${CAUGHT_TILE.y + TILE + 3}`} stroke={FAIL} strokeWidth={2} strokeLinecap="round" />
              <circle cx={CAUGHT_TILE.x + TILE / 2} cy={CAUGHT_TILE.y + TILE + 3} r={3} fill={FAIL} />
              <rect x={CAUGHT_TAG.x - 170} y={CAUGHT_TAG.y - 26} width={340} height={38} rx={19} fill="#1a0d0c" stroke={FAIL} strokeWidth={1.6} />
              <Label x={CAUGHT_TAG.x} y={CAUGHT_TAG.y} size={22} anchor="middle" color={FAIL_LABEL} weight={600}>
                caught by the held-back loads
              </Label>
            </g>
          )}
          <g opacity={s.get(scene.n70)}>
            <text x={NX} y={402} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={96} fill={PASS}>
              70%
            </text>
            <Label x={NX} y={448} size={28} anchor="middle">
              pass all loads
            </Label>
          </g>
        </g>
      )}

    </Camera>
  );
}
export const vizScene = () => scene;
