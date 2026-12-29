// Jacobian Conjecture, chapter 2: the 3×3 Jacobian of the map swells into 82 monomials that annihilate down to −2.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { C, FONT, GlassBox, Label, Strike, TEXT, clamp01, det3, jac, lerp, project, seg, smooth } from './cast';
import type { View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------------------------------------------
// The map, as announced, in pieces so the gear u = (1 + xy) can light up.
// ---------------------------------------------------------------------------------------------------------------
type Seg = { s: string; u?: boolean; mark?: boolean };
const U = '(1 + xy)';
const FORMS: Seg[][] = [
  [{ s: U, u: true, mark: true }, { s: '³·z', mark: true }, { s: ' + y²' }, { s: U, u: true }, { s: '(4 + 3xy)' }],
  [{ s: 'y + 3x' }, { s: U, u: true }, { s: '²·z + 3xy²(4 + 3xy)' }],
  [{ s: '2x − 3x²y − x³z' }],
];
const FORMS_U: Seg[][] = [
  [{ s: 'u', u: true }, { s: '³·z + y²·' }, { s: 'u', u: true }, { s: '·(4 + 3xy)' }],
  [{ s: 'y + 3x·' }, { s: 'u', u: true }, { s: '²·z + 3xy²(4 + 3xy)' }],
  [{ s: '2x − 3x²y − x³z' }],
];
const FSIZE = 44;
const CW = 0.602; // monospace advance, in ems
const len = (f: Seg[]) => f.reduce((n, p) => n + [...p.s].length, 0);
const FY = [190, 282, 374];
const FX0 = 668 - (len(FORMS[1]) * CW * FSIZE) / 2;

// The nine entries, expanded (computed for this book from the formulas above).
const TERMS: string[][][] = [
  [
    ['3yz', '7y³', '6xy²z', '6xy⁴', '3x²y³z'],
    ['8y', '3xz', '21xy²', '6x²yz', '12x²y³', '3x³y²z'],
    ['1', '3xy', '3x²y²', 'x³y³'],
  ],
  [
    ['3z', '12y²', '12xyz', '18xy³', '9x²y²z'],
    ['1', '24xy', '6x²z', '27x²y²', '6x³yz'],
    ['3x', '6x²y', '3x³y²'],
  ],
  [['2 − 6xy − 3x²z'], ['−3x²'], ['−x³']],
];
const SUB = ['₁', '₂', '₃'];
const rnd = mulberry32(19390719);
const TSIZE = 21;
// Each messy cell packs its terms into rows of three, tilted a little: a thicket that never overprints itself.
const THICKET = TERMS.map((row) =>
  row.map((cell) => {
    const rows: string[][] = [];
    for (let k = 0; k < cell.length; k += 3) rows.push(cell.slice(k, k + 3));
    const out: { dx: number; dy: number; rot: number }[] = [];
    rows.forEach((r, ri) => {
      const widths = r.map((term) => [...term].length * CW * TSIZE);
      const total = widths.reduce((a, b) => a + b, 0) + (r.length - 1) * 12;
      let x = -total / 2;
      r.forEach((_, k) => {
        out.push({ dx: x + widths[k] / 2 + (rnd() - 0.5) * 4, dy: (ri - (rows.length - 1) / 2) * 30 + (rnd() - 0.5) * 4, rot: (rnd() - 0.5) * 8 });
        x += widths[k] + 12;
      });
    });
    return out;
  }),
);
// tangled strings behind the terms
const TANGLE = Array.from({ length: 4 }, () => [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()]);

// The six signed products, and their 82 monomials: [product, pile, coefficient] (full expansion, computed for this book).
const STRANDS: { cells: [number, number][]; sign: 1 | -1; n: number }[] = [
  { cells: [[0, 0], [1, 1], [2, 2]], sign: 1, n: 13 },
  { cells: [[0, 0], [1, 2], [2, 1]], sign: -1, n: 9 },
  { cells: [[0, 1], [1, 0], [2, 2]], sign: -1, n: 14 },
  { cells: [[0, 1], [1, 2], [2, 0]], sign: 1, n: 17 },
  { cells: [[0, 2], [1, 0], [2, 1]], sign: 1, n: 11 },
  { cells: [[0, 2], [1, 1], [2, 0]], sign: -1, n: 18 },
];
// prettier-ignore
const CHIPS: [number, number, number][] = [[0,3,-3],[0,4,-7],[0,6,-78],[0,7,-174],[0,8,-18],[0,9,-270],[0,10,-333],[0,11,-54],[0,12,-312],[0,13,-162],[0,14,-54],[0,15,-117],[0,16,-18],[1,3,27],[1,4,63],[1,6,108],[1,7,180],[1,9,162],[1,10,171],[1,12,108],[1,13,54],[1,15,27],[2,3,24],[2,4,96],[2,5,9],[2,6,195],[2,7,396],[2,8,54],[2,9,486],[2,10,522],[2,11,108],[2,12,477],[2,13,216],[2,14,90],[2,15,162],[2,16,27],[3,0,48],[3,1,18],[3,2,78],[3,3,-54],[3,4,-294],[3,5,-27],[3,6,-441],[3,7,-846],[3,8,-108],[3,9,-810],[3,10,-738],[3,11,-162],[3,12,-603],[3,13,-216],[3,14,-108],[3,15,-162],[3,16,-27],[4,1,-9],[4,2,-36],[4,3,-63],[4,4,-162],[4,6,-162],[4,7,-270],[4,9,-198],[4,10,-198],[4,12,-117],[4,13,-54],[4,15,-27],[5,17,-2],[5,0,-48],[5,1,-9],[5,2,-42],[5,3,69],[5,4,304],[5,5,18],[5,6,378],[5,7,714],[5,8,72],[5,9,630],[5,10,576],[5,11,108],[5,12,447],[5,13,162],[5,14,72],[5,15,117],[5,16,18]];
const NPILES = 18;
const X2Y2 = 2; // the pile for x²y²
const CONST = 17; // the pile with no variable

// strand rows
const SR = { y0: 136, gap: 62, label: 418, chip0: 648, step: 27, size: 21, count: 1186 };
// piles: positive chips stack up from the baseline, negative chips hang down; each pile drawn to its own scale
const PL = { x0: 452, step: 44, w: 30, base: 300, h: 118 };

interface ChipGeo {
  sx: number;
  sy: number;
  px: number;
  py: number;
  ph: number;
  idxInStrand: number;
}
const CHIP_GEO: ChipGeo[] = (() => {
  const inStrand = new Array(6).fill(0);
  const pos = new Array(NPILES).fill(0);
  const neg = new Array(NPILES).fill(0);
  for (const [, p, c] of CHIPS) {
    if (c > 0) pos[p] += c;
    else neg[p] -= c;
  }
  const upAcc = new Array(NPILES).fill(0);
  const dnAcc = new Array(NPILES).fill(0);
  return CHIPS.map(([st, p, c]) => {
    const k = inStrand[st]++;
    const total = c > 0 ? pos[p] : neg[p];
    const h = Math.max(3, (Math.abs(c) / total) * PL.h - 2);
    let py: number;
    if (c > 0) {
      py = PL.base - upAcc[p] - h - 1;
      upAcc[p] += h + 2;
    } else {
      py = PL.base + dnAcc[p] + 1;
      dnAcc[p] += h + 2;
    }
    return { sx: SR.chip0 + k * SR.step, sy: SR.y0 + st * SR.gap - SR.size / 2, px: PL.x0 + p * PL.step - PL.w / 2, py, ph: h, idxInStrand: k };
  });
})();

// Probe path (a real slice, an example): x = 1.3 sin(2πt + 0.7), y = 1.1 sin(4πt + 2.1), z = 1.6 sin(2πt + 4.2).
const probeAt = (pt: number): [number, number, number] => [
  1.3 * Math.sin(2 * Math.PI * pt + 0.7),
  1.1 * Math.sin(4 * Math.PI * pt + 2.1),
  1.6 * Math.sin(2 * Math.PI * pt + 4.2),
];
const LATTICE: [number, number, number][] = [];
for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (let k = 0; k < 5; k++) LATTICE.push([-0.8 + i * 0.4, -0.8 + j * 0.4, -0.8 + k * 0.4]);

type Lay = { cx: number; cy: number; w: number; h: number };
const BIG: Lay = { cx: 650, cy: 318, w: 252, h: 112 };
const SMALL: Lay = { cx: 222, cy: 318, w: 88, h: 74 };
const MID: Lay = { cx: 360, cy: 330, w: 168, h: 92 };
const BOX = { x: 965, y: 292 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const formsIn = tl.channel('formsIn', 0);
  const tags = tl.channel('tags', 0);
  const vx = tl.channel('vx', 0);
  const vy = tl.channel('vy', 0);
  const vz = tl.channel('vz', 0);
  const deg7 = tl.channel('deg7', 0);
  const term = tl.channel('term', 0);
  const uLit = tl.channel('uLit', 0);
  const uSwap = tl.channel('uSwap', 0);
  const uLbl = tl.channel('uLbl', 0);
  const noU = tl.channel('noU', 0);
  const toRows = tl.channel('toRows', 0);
  const lay = tl.channel<Lay>('lay', BIG);
  const heads = tl.channel('heads', 0);
  const frame = tl.channel('frame', 0);
  const thick = tl.channel('thick', 0);
  const tame = tl.channel('tame', 0);
  const counts = tl.channel('counts', 0);
  const six = tl.channel('six', 0);
  const bars = tl.channel('bars', 0);
  const strands = tl.channel('strands', 0);
  const burst = tl.channel('burst', 0);
  const total = tl.channel('total', 0);
  const sort = tl.channel('sort', 0);
  const close = tl.channel('close', 0);
  const zero1 = tl.channel('zero1', 0);
  const zeroAll = tl.channel('zeroAll', 0);
  const left = tl.channel('left', 0);
  const two = tl.channel('two', 0);
  const toTop = tl.channel('toTop', 0);
  const box = tl.channel('box', 0);
  const nums = tl.channel('nums', 0);
  const plot = tl.channel('plot', 0);
  const probeLbl = tl.channel('probeLbl', 0);
  const lock = tl.channel('lock', 0);
  const tiles = tl.channel('tiles', 0);
  const ident = tl.channel('ident', 0);
  const ties = tl.channel('ties', 0);
  const fillG = tl.channel('fillG', 0);
  const ghost = tl.channel('ghost', 0);
  const crack = tl.channel('crack', 0);

  // ---- line 0: the map in full
  tl.tween(formsIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(tags, 1, { at: voice.on(0, 'Three polynomials') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vx, 1, { at: voice.on(0, 'three complex'), dur: 0.35, ease: ease.enter });
  tl.tween(vy, 1, { at: voice.on(0, 'complex'), dur: 0.35, ease: ease.enter });
  tl.tween(vz, 1, { at: voice.on(0, 'variables'), dur: 0.35, ease: ease.enter });
  for (const ch of [vx, vy, vz]) tl.tween(ch, 0, { at: voice.on(0, 'total') + 0.3, dur: 0.5 });
  tl.tween(deg7, 1, { at: voice.on(0, 'total'), dur: 0.6, ease: ease.enter });
  tl.tween(term, 1, { at: voice.on(0, 'computer'), dur: 1.4, ease: ease.linear });
  tl.tween(deg7, 0, { at: voice.at(1), dur: 0.4 });
  tl.tween(term, 0, { at: voice.at(1), dur: 0.5 });

  // ---- line 1: the gear u
  tl.tween(uLit, 1, { at: voice.on(1, 'one plus'), dur: 0.6, ease: ease.enter });
  tl.tween(uSwap, 1, { at: voice.on(1, 'Call'), dur: 0.7, ease: ease.move });
  tl.tween(uLbl, 1, { at: voice.on(1, 'Call'), dur: 0.6, ease: ease.enter });
  tl.tween(noU, 1, { at: voice.on(1, 'third'), dur: 0.5, ease: ease.enter });

  // ---- line 2: differentiate; the 3×3 matrix; a thicket
  tl.tween(uLbl, 0, { at: voice.at(2), dur: 0.4 });
  tl.tween(noU, 0, { at: voice.at(2), dur: 0.4 });
  tl.tween(heads, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(toRows, 1, { at: voice.at(2), dur: 1.3, ease: ease.move });
  tl.tween(frame, 1, { at: voice.at(2) + 0.5, dur: 1.0, ease: ease.draw });
  tl.tween(thick, 1, { at: voice.on(2, 'Jacobian'), dur: 3.4, ease: ease.linear });

  // ---- line 3: the tame bottom row; up to six terms
  tl.tween(tame, 1, { at: voice.on(3, 'bottom'), dur: 0.6, ease: ease.enter });
  tl.tween(counts, 1, { at: voice.on(3, 'The rest'), dur: 0.8, ease: ease.enter });
  tl.tween(six, 1, { at: voice.on(3, 'six') - 0.1, dur: 0.5, ease: ease.pop });

  // ---- line 4: six signed products, 82 monomials
  tl.tween(tame, 0, { at: voice.at(4), dur: 0.5 });
  tl.tween(counts, 0, { at: voice.at(4), dur: 0.5 });
  tl.tween(six, 0, { at: voice.at(4), dur: 0.5 });
  tl.tween(bars, 1, { at: voice.on(4, 'determinant'), dur: 0.7, ease: ease.move });
  tl.tween(thick, 0, { at: voice.on(4, 'six') - 0.1, dur: 0.5 });
  tl.tween(heads, 0, { at: voice.on(4, 'six') - 0.1, dur: 0.4 });
  tl.tween(tags, 0, { at: voice.on(4, 'six') - 0.1, dur: 0.4 });
  tl.tween(lay, SMALL, { at: voice.on(4, 'six') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(strands, 1, { at: voice.on(4, 'six') + 0.2, dur: 1.4, ease: ease.linear });
  tl.tween(burst, 1, { at: voice.on(4, 'Multiplied'), dur: 1.5, ease: ease.linear });
  tl.tween(total, 1, { at: voice.on(4, 'eighty-two') - 0.1, dur: 0.6, ease: ease.pop });

  // ---- line 5: they annihilate; x²y² first; −2 left
  tl.tween(total, 0, { at: voice.on(5, 'Sort'), dur: 0.5 });
  tl.tween(strands, 0, { at: voice.on(5, 'Sort'), dur: 0.5 });
  tl.tween(sort, 1, { at: voice.on(5, 'Sort'), dur: 1.6, ease: ease.linear });
  tl.tween(close, 1, { at: voice.on(5, 'variables'), dur: 0.5, ease: ease.enter });
  tl.tween(zero1, 1, { at: voice.on(5, 'every pile'), dur: 0.9, ease: ease.move });
  tl.tween(close, 0, { at: voice.on(5, 'What') - 0.2, dur: 0.4 });
  tl.tween(zeroAll, 1, { at: voice.on(5, 'adds'), dur: 1.6, ease: ease.linear });
  tl.tween(left, 1, { at: voice.on(5, 'What'), dur: 1.2, ease: ease.move });
  tl.tween(two, 1, { at: voice.on(5, 'minus') - 0.1, dur: 0.6, ease: ease.pop });

  // ---- line 6: minus two identically; the probe
  tl.tween(lay, MID, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(bars, 0, { at: voice.at(6), dur: 0.8, ease: ease.move });
  tl.tween(tags, 1, { at: voice.at(6) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(toTop, 1, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(box, 1, { at: voice.at(6) + 0.6, dur: 1.0, ease: ease.draw });
  tl.tween(nums, 1, { at: voice.at(6) + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(probeLbl, 1, { at: voice.at(6) + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(plot, 1, { at: voice.on(6, 'determinant'), dur: voice.duration - voice.on(6, 'determinant') - 1, ease: ease.linear });

  // ---- line 7: not luck; the factor cancels; one identity
  tl.tween(lock, 1, { at: voice.on(7, 'not') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(probeLbl, 0, { at: voice.at(7), dur: 0.5 });
  tl.tween(tiles, 1, { at: voice.on(7, 'Jacobian'), dur: 0.8, ease: ease.move });
  tl.tween(tiles, 2, { at: voice.on(7, 'cancels'), dur: 0.7, ease: ease.move });
  tl.tween(ident, 1, { at: voice.on(7, 'one clean'), dur: 0.7, ease: ease.enter });
  tl.tween(ties, 1, { at: voice.on(7, 'ties'), dur: 0.8, ease: ease.draw });

  // ---- line 8: every point passes; should be invertible; it is not
  tl.tween(ident, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(ties, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(fillG, 1, { at: voice.on(8, 'every'), dur: 2.0, ease: ease.linear });
  tl.tween(ghost, 1, { at: voice.on(8, 'should'), dur: 0.9, ease: ease.draw });
  tl.tween(crack, 1, { at: voice.on(8, 'It is not'), dur: 0.5, ease: ease.move });

  return {
    tl, cam, life, formsIn, tags, vx, vy, vz, deg7, term, uLit, uSwap, uLbl, noU, toRows, lay, heads, frame, thick,
    tame, counts, six, bars, strands, burst, total, sort, close, zero1, zeroAll, left, two, toTop, box, nums, plot, probeLbl,
    lock, tiles, ident, ties, fillG, ghost, crack,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------

function Formula({ f, x, y, size, uLit, vars, opacity, mark = 0, caret = false }: { f: Seg[]; x: number; y: number; size: number; uLit: number; vars: [number, number, number]; opacity: number; mark?: number; caret?: boolean }) {
  if (opacity <= 0.001) return null;
  const parts: { s: string; color: string; w: number; m?: boolean }[] = [];
  for (const p of f) {
    const m = mark > 0.5 && p.mark;
    if (p.u) {
      parts.push({ s: p.s, color: m ? C.ring : uLit > 0.5 ? C.teal : C.white, w: uLit > 0.5 ? 700 : 500, m });
      continue;
    }
    for (const ch of p.s) {
      const vi = 'xyz'.indexOf(ch);
      const lit = vi >= 0 ? vars[vi] : 0;
      parts.push({ s: ch, color: m ? C.ring : lit > 0.5 ? C.ring : C.white, w: lit > 0.5 ? 800 : 500, m });
    }
  }
  if (caret) parts.push({ s: ' ▌', color: C.right, w: 500 });
  return (
    <text x={x} y={y} fontFamily={FONT.mono} fontSize={size} opacity={opacity} textAnchor="start" xmlSpace="preserve">
      {parts.map((p, i) => (
        <tspan key={i} fill={p.color} fontWeight={p.w} textDecoration={p.m ? 'underline' : undefined}>
          {p.s}
        </tspan>
      ))}
    </text>
  );
}

const cellPos = (L: Lay, i: number, j: number): [number, number] => [L.cx + (j - 1) * L.w, L.cy + (i - 1) * L.h];

export function Render({ s }: { s: SceneState }) {
  const g = scene;
  const t = s.get(g.life);
  const L = s.get(g.lay);
  const toRows = s.get(g.toRows);
  const uLit = s.get(g.uLit);
  const uSwap = s.get(g.uSwap);
  const vars: [number, number, number] = [s.get(g.vx), s.get(g.vy), s.get(g.vz)];
  const formsIn = s.get(g.formsIn);
  const tags = s.get(g.tags);
  const term = s.get(g.term);
  const frame = s.get(g.frame);
  const thick = s.get(g.thick);
  const heads = s.get(g.heads);
  const bars = s.get(g.bars);
  const nums = s.get(g.nums);
  const tame = s.get(g.tame);
  const counts = s.get(g.counts);
  const six = s.get(g.six);
  const strands = s.get(g.strands);
  const burst = s.get(g.burst);
  const sort = s.get(g.sort);
  const close = s.get(g.close);
  const zero1 = s.get(g.zero1);
  const zeroAll = s.get(g.zeroAll);
  const left = s.get(g.left);
  const two = s.get(g.two);
  const toTop = s.get(g.toTop);
  const box = s.get(g.box);
  const fillG = s.get(g.fillG);
  const ghost = s.get(g.ghost);
  const crack = s.get(g.crack);
  const tiles = s.get(g.tiles);
  const ident = s.get(g.ident);
  const ties = s.get(g.ties);
  const lock = s.get(g.lock);
  const plot = s.get(g.plot);

  // the probe: moves continuously; the matrix is recomputed at every step (2 a second)
  const pt = t * 0.045;
  const probe = probeAt(pt);
  const stepT = Math.floor(t * 2) / 2;
  const stepP = probeAt(stepT * 0.045);
  const J = jac(stepP[0], stepP[1], stepP[2]);
  const det = det3(J);
  const detShown = Math.round(det * 1000) / 1000;
  const ping = t * 2 - Math.floor(t * 2);

  const view: View = { cx: BOX.x, cy: BOX.y, s: 112, yaw: -0.55 + t * 0.03, pitch: 0.42 };
  const PS = 1 / 1.75; // probe coordinates → box units
  const [ppx, ppy] = project(view, probe[0] * PS, probe[1] * PS, probe[2] * PS);

  // matrix geometry
  const rowLabelX = L.cx - 1.5 * L.w - 34;
  const headY = L.cy - 1.5 * L.h - 26;
  const bx0 = L.cx - 1.5 * L.w - 8;
  const bx1 = L.cx + 1.5 * L.w + 8;
  const by0 = L.cy - 1.5 * L.h;
  const by1 = L.cy + 1.5 * L.h;

  // pile collapse progress per pile
  const pileOrder = Array.from({ length: NPILES - 1 }, (_, i) => i).filter((p) => p !== X2Y2);
  const collapse = (p: number): number => {
    if (p === CONST) return 0;
    if (p === X2Y2) return zero1;
    const k = pileOrder.indexOf(p);
    return clamp01(zeroAll * (pileOrder.length + 4) / 4 - k / 4);
  };

  // the −2 as it travels: constant pile → centre → above the matrix
  const constGeo = CHIP_GEO[CHIPS.findIndex((c) => c[1] === CONST)];
  const twoCentre: [number, number] = [830, 318];
  const twoTop: [number, number] = [MID.cx, 128];
  const twoPos: [number, number] = [
    lerp(lerp(constGeo.px + PL.w / 2, twoCentre[0], smooth(left)), twoTop[0], smooth(toTop)),
    lerp(lerp(constGeo.py + 40, twoCentre[1], smooth(left)), twoTop[1], smooth(toTop)),
  ];
  const twoSize = lerp(lerp(28, 104, smooth(two)), 60, smooth(toTop));

  const formulaOpacity = formsIn * (1 - smooth(toRows));
  const matrixOn = frame > 0;

  return (
    <Camera {...s.get(g.cam)}>
      <defs>
        <radialGradient id="jacobian-conjecture-2-glow">
          <stop offset="0" stopColor={C.white} stopOpacity={0.35} />
          <stop offset="1" stopColor={C.white} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="jacobian-conjecture-2-cell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.gridDeep} stopOpacity={0.4} />
          <stop offset="1" stopColor={C.gridDeep} stopOpacity={0.14} />
        </linearGradient>
      </defs>

      {/* ---------------- the three formulas */}
      {formulaOpacity > 0 &&
        FORMS.map((f, i) => {
          const x0 = FX0 - 260 * smooth(toRows);
          const fu = FORMS_U[i];
          const xu = x0;
          const rise = clamp01(formsIn * 1.4 - i * 0.2);
          return (
            <g key={i}>
              <Formula f={f} x={x0} y={FY[i] + (1 - rise) * 14} size={FSIZE} uLit={uLit} vars={vars} opacity={formulaOpacity * rise * (1 - uSwap)} mark={i === 0 ? s.get(g.deg7) : 0} caret={term > 0 && Math.min(2, Math.floor(term * 3)) === i && Math.sin(t * 9) > 0} />
              <Formula f={fu} x={xu} y={FY[i]} size={FSIZE} uLit={1} vars={vars} opacity={formulaOpacity * uSwap} />
            </g>
          );
        })}
      {/* F tags: they become the matrix's row labels */}
      {tags > 0 &&
        [0, 1, 2].map((i) => {
          const x = lerp(FX0 - 70, rowLabelX, smooth(toRows));
          const y = lerp(FY[i], cellPos(L, i, 0)[1] + 12, smooth(toRows));
          const dim = i === 2 ? 1 - 0.45 * s.get(g.noU) : 1;
          return (
            <Label key={i} x={x} y={y} size={36} family={FONT.math} italic color={i === 2 && tame > 0 ? C.right : C.white} opacity={tags * dim}>
              {`F${SUB[i]}`}
            </Label>
          );
        })}
      {/* total degree seven */}
      {s.get(g.deg7) > 0 && (
        <g opacity={s.get(g.deg7)}>
          <Label x={FX0} y={474} size={32} family={FONT.mono} color={C.ring} anchor="start">
            x³y³z: 3 + 3 + 1 = 7
          </Label>
        </g>
      )}
      {/* the computer algebra terminal around the formulas */}
      {term > 0 && (
        <g opacity={clamp01(term * 3)}>
          <rect x={110} y={100} width={1070} height={320} rx={18} fill="none" stroke={C.muted} strokeOpacity={0.6} strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={136 + k * 22} cy={122} r={6} fill={[C.wall, C.ring, C.right][k]} opacity={0.8} />
          ))}
          <Label x={1170} y={474} size={24} color={C.muted} anchor="end">
            computer algebra: under a minute
          </Label>
        </g>
      )}
      {/* u = 1 + xy */}
      {s.get(g.uLbl) > 0 && (
        <Label x={668} y={486} size={48} family={FONT.mono} weight={700} color={C.teal} opacity={s.get(g.uLbl)}>
          u = 1 + xy
        </Label>
      )}
      {s.get(g.noU) > 0 && (
        <Label x={1080} y={FY[2]} size={28} color={C.muted} anchor="start" opacity={s.get(g.noU) * (1 - smooth(toRows))}>
          no u here
        </Label>
      )}

      {/* ---------------- the Jacobian matrix */}
      {heads > 0 &&
        ['∂/∂x', '∂/∂y', '∂/∂z'].map((h, j) => (
          <Label key={h} x={cellPos(L, 0, j)[0]} y={headY} size={30} family={FONT.math} italic color={C.muted} opacity={heads * clamp01(frame * 2 + toRows)}>
            {h}
          </Label>
        ))}
      {matrixOn && (
        <g>
          {/* cells */}
          {[0, 1, 2].map((i) =>
            [0, 1, 2].map((j) => {
              const [x, y] = cellPos(L, i, j);
              const inStrand = strands > 0 && strands < 1.2 ? STRANDS.some((st, k) => clamp01(strands * 6 - k) > 0 && clamp01(strands * 6 - k) < 1 && st.cells.some(([a, b]) => a === i && b === j)) : false;
              return (
                <rect
                  key={`${i}${j}`}
                  x={x - L.w / 2 + 4}
                  y={y - L.h / 2 + 4}
                  width={L.w - 8}
                  height={L.h - 8}
                  rx={10}
                  fill={i === 2 && tame > 0 ? C.right : 'url(#jacobian-conjecture-2-cell)'}
                  fillOpacity={i === 2 && tame > 0 ? 0.18 * tame : 1}
                  stroke={inStrand ? C.ring : C.grid}
                  strokeOpacity={inStrand ? 1 : 0.35}
                  strokeWidth={inStrand ? 3 : 1.4}
                  opacity={frame}
                />
              );
            }),
          )}
          {/* brackets */}
          <path
            d={`M${bx0 + 16 * (1 - bars)},${by0} L${bx0},${by0} L${bx0},${by1} L${bx0 + 16 * (1 - bars)},${by1} M${bx1 - 16 * (1 - bars)},${by0} L${bx1},${by0} L${bx1},${by1} L${bx1 - 16 * (1 - bars)},${by1}`}
            fill="none"
            stroke={C.white}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray={`${frame} 1`}
          />
          {/* the thicket */}
          {thick > 0 &&
            TERMS.map((row, i) =>
              row.map((cell, j) => {
                const [x, y] = cellPos(L, i, j);
                const cellP = clamp01(thick * 1.6 - (i * 3 + j) * 0.07);
                if (i === 2) {
                  return (
                    <Label key={`${i}${j}`} x={x} y={y + 10} size={j === 0 ? 27 : 32} family={FONT.mono} color={tame > 0 ? C.right : C.white} opacity={cellP}>
                      {cell[0]}
                    </Label>
                  );
                }
                const wob = Math.sin(t * 0.9 + i * 2 + j) * 1.5;
                const k0 = (i * 3 + j) % 4;
                const tangle = TANGLE.map((q, m) => {
                  const r = TANGLE[(k0 + m) % 4];
                  const hw = L.w / 2 - 14;
                  const hh = L.h / 2 - 12;
                  return `M${x - hw},${y + (q[0] - 0.5) * 2 * hh} C${x - hw * 0.3},${y + (q[1] - 0.5) * 2 * hh + Math.sin(t + m) * 6} ${x + hw * 0.3},${y + (r[2] - 0.5) * 2 * hh} ${x + hw},${y + (q[3] - 0.5) * 2 * hh}`;
                });
                return (
                  <g key={`${i}${j}`} opacity={cellP * (tame > 0 ? 1 - 0.35 * tame : 1)}>
                    {tangle.map((d, m) => (
                      <path key={m} d={d} fill="none" stroke={C.grid} strokeOpacity={0.35} strokeWidth={1.2} />
                    ))}
                    {cell.map((term, k) => {
                      const th = THICKET[i][j][k];
                      const p = clamp01(cellP * cell.length - k);
                      const tx = x + th.dx * 0.95;
                      const ty = y + th.dy + wob * (k % 2 ? 1 : -1);
                      const w = Math.max(26, [...term].length * 9 + 6);
                      return (
                        <rect key={term} x={tx - w / 2} y={ty - 10} width={w} height={20} rx={5} fill={k % 2 ? C.white : C.gridDeep} fillOpacity={k % 2 ? 0.8 : 0.9} stroke={C.glass} strokeWidth={1.2} transform={`rotate(${th.rot * 2} ${tx} ${ty})`} opacity={p} />
                      );
                    })}
                  </g>
                );
              }),
            )}
          {/* term counters */}
          {counts > 0 &&
            [0, 1].map((i) =>
              [0, 1, 2].map((j) => {
                const [x, y] = cellPos(L, i, j);
                const n = TERMS[i][j].length;
                const hot = n === 6 ? six : 0;
                return (
                  <g key={`${i}${j}`} opacity={counts}>
                    <circle cx={x + L.w / 2 - 22} cy={y - L.h / 2 + 22} r={20 + 6 * hot} fill={hot > 0 ? C.ring : '#0b111c'} stroke={C.ring} strokeWidth={2.5} />
                    <text x={x + L.w / 2 - 22} y={y - L.h / 2 + 31} fill={hot > 0 ? '#0b111c' : C.ring} fontFamily={FONT.mono} fontWeight={700} fontSize={26} textAnchor="middle">
                      {n}
                    </text>
                  </g>
                );
              }),
            )}
          {counts > 0 && (
            <Label x={L.cx} y={by1 + 62} size={30} color={C.ring} opacity={counts}>
              up to 6 terms each
            </Label>
          )}
          {/* live numbers at the probe */}
          {nums > 0 &&
            [0, 1, 2].map((i) =>
              [0, 1, 2].map((j) => {
                const [x, y] = cellPos(L, i, j);
                const v = J[i][j];
                const txt = Math.abs(v) < 0.05 ? '0.0' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) >= 100 ? 0 : 1);
                return (
                  <Label key={`${i}${j}`} x={x} y={y + 10} size={30} family={FONT.mono} color={C.white} opacity={nums * (1 - 0.15 * ping)}>
                    {txt}
                  </Label>
                );
              }),
            )}
        </g>
      )}

      {/* ---------------- six signed products, and their monomials */}
      {strands > 0 && (
        <g opacity={Math.min(1, strands * 6)}>
          {STRANDS.map((st, k) => {
            const p = clamp01(strands * 6 - k);
            if (p <= 0) return null;
            const y = SR.y0 + k * SR.gap;
            const shown = Math.round(st.n * clamp01(burst * 1.6 - k * 0.1));
            return (
              <g key={k} opacity={p}>
                <Label x={SR.label} y={y + 12} size={36} family={FONT.mono} weight={700} color={st.sign > 0 ? C.white : C.glass} anchor="start">
                  {st.sign > 0 ? '+' : '−'}
                </Label>
                {[0, 1, 2].map((a) =>
                  [0, 1, 2].map((b) => {
                    const on = st.cells.some(([r, c]) => r === a && c === b);
                    return <rect key={`${a}${b}`} x={SR.label + 40 + b * 17} y={y - 25 + a * 17} width={14} height={14} rx={3} fill={on ? C.ring : C.gridDeep} fillOpacity={on ? 0.95 : 0.6} />;
                  }),
                )}
                <Label x={SR.count} y={y + 11} size={30} family={FONT.mono} weight={700} color={C.ring} anchor="end" opacity={burst > 0 ? 1 : 0}>
                  {shown}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      {s.get(g.total) > 0 && (
        <g opacity={s.get(g.total)}>
          <Label x={790} y={82} size={34} family={FONT.mono} color={C.white}>
            13 + 9 + 14 + 17 + 11 + 18
          </Label>
          <Label x={790} y={540} size={44} family={FONT.mono} weight={700} color={C.ring}>
            = 82 monomials
          </Label>
          <Label x={790} y={578} size={22} color={C.muted}>
            worked out by expanding the six products
          </Label>
        </g>
      )}

      {/* the chips: in their strands, then sorted into piles that cancel */}
      {burst > 0 &&
        CHIPS.map(([st, p, c], i) => {
          const geo = CHIP_GEO[i];
          const appear = clamp01(burst * 1.6 - st * 0.1) * STRANDS[st].n - geo.idxInStrand;
          if (appear <= 0) return null;
          const fly = smooth(clamp01(sort * 1.5 - (i / CHIPS.length) * 0.5));
          const col = collapse(p);
          if (col >= 1) return null;
          if (p === CONST && toTop > 0) return null;
          const x = lerp(geo.sx, geo.px, fly);
          const w = lerp(SR.size, PL.w, fly);
          let h = lerp(SR.size, geo.ph, fly);
          let y = lerp(geo.sy, geo.py, fly);
          // collapsing: both stacks squeeze into the baseline
          const k = smooth(col);
          y = lerp(y, PL.base, k);
          h = h * (1 - k);
          const pos = c > 0;
          const isConst = p === CONST;
          const lit = isConst ? left : 0;
          const op = clamp01(appear) * (isConst ? 1 - smooth(left) : 1);
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={w}
              height={Math.max(0.5, h)}
              rx={Math.min(5, h / 2)}
              fill={isConst ? C.ring : pos ? C.white : C.gridDeep}
              fillOpacity={isConst ? 1 : pos ? 0.85 : 0.75}
              stroke={isConst ? C.ring : pos ? C.white : C.glass}
              strokeWidth={1.2 + lit}
              opacity={op}
            />
          );
        })}
      {/* pile flashes as they cancel */}
      {sort > 0 &&
        Array.from({ length: NPILES }, (_, p) => {
          const col = collapse(p);
          if (col <= 0 || col >= 1) return null;
          const x = PL.x0 + p * PL.step;
          return <circle key={p} cx={x} cy={PL.base} r={10 + 26 * col} fill="url(#jacobian-conjecture-2-glow)" opacity={Math.sin(Math.PI * col)} />;
        })}
      {/* baseline of the piles */}
      {sort > 0 && toTop < 1 && (
        <line x1={PL.x0 - 30} y1={PL.base} x2={PL.x0 + (NPILES - 1) * PL.step + 30} y2={PL.base} stroke={C.muted} strokeOpacity={0.5 * (1 - smooth(left))} strokeWidth={2} />
      )}
      {/* close-up on x²y² */}
      {close > 0 && (
        <g opacity={close}>
          <rect x={PL.x0 + X2Y2 * PL.step - 26} y={PL.base - PL.h - 12} width={52} height={2 * PL.h + 24} rx={12} fill="none" stroke={C.ring} strokeWidth={2.5} />
          {(() => {
            const x = PL.x0 + X2Y2 * PL.step + 36;
            const vals = CHIPS.map((c, i) => ({ c, g: CHIP_GEO[i] })).filter((o) => o.c[1] === X2Y2);
            return vals.map((o) => (
              <Label key={o.c[2]} x={x} y={lerp(o.g.py, PL.base, smooth(zero1)) + o.g.ph / 2 + 9} size={26} family={FONT.mono} weight={700} color={o.c[2] > 0 ? C.white : C.glass} anchor="start" opacity={1 - smooth(zero1)}>
                {o.c[2] > 0 ? `+${o.c[2]}` : `−${-o.c[2]}`}
              </Label>
            ));
          })()}
          <Label x={PL.x0 + X2Y2 * PL.step - 30} y={PL.base - PL.h - 40} size={34} family={FONT.mono} color={C.white} anchor="start">
            {`x²y²: +78 −42 −36 = ${zero1 > 0.6 ? '0' : '?'}`}
          </Label>
        </g>
      )}
      {sort > 0 && left < 1 && (
        <Label x={PL.x0 + CONST * PL.step + 20} y={PL.base + 156} size={24} color={C.ring} anchor="end" opacity={seg(sort, 0.8, 1) * (1 - smooth(left))}>
          no variable
        </Label>
      )}

      {/* the −2 */}
      {left > 0 && (
        <g>
          <circle cx={twoPos[0]} cy={twoPos[1] - twoSize * 0.3} r={twoSize * 1.4} fill="url(#jacobian-conjecture-2-glow)" opacity={0.6 * (1 - smooth(toTop))} />
          <Label x={twoPos[0]} y={twoPos[1]} size={twoSize} family={FONT.mono} weight={700} color={C.white} opacity={clamp01(left * 2)}>
            {two > 0.3 ? 'det = −2' : '−2'}
          </Label>
          {s.get(g.left) > 0 && toTop < 0.5 && (
            <Label x={twoPos[0]} y={twoPos[1] + 56} size={22} color={C.muted} opacity={two * (1 - toTop * 2)}>
              worked out by expanding the products
            </Label>
          )}
          {lock > 0 && (
            <g opacity={lock} transform={`translate(${twoPos[0] + 170}, ${twoPos[1] - 22})`}>
              <rect x={-16} y={-6} width={32} height={26} rx={5} fill={C.ring} />
              <path d="M -10,-6 L -10,-14 A 10,10 0 0 1 10,-14 L 10,-6" fill="none" stroke={C.ring} strokeWidth={4} />
              <Label x={30} y={14} size={26} color={C.ring} anchor="start">
                not luck
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ---------------- the probe box */}
      <GlassBox v={view} id="jacobian-conjecture-2-box" grow={box} opacity={box > 0 ? Math.min(1, box * 1.5) : 0} axisLabels={false}>
        {fillG > 0 &&
          LATTICE.map((q, i) => {
            const [x, y] = project(view, q[0], q[1], q[2]);
            const p = clamp01(fillG * 1.5 - (i / LATTICE.length) * 0.5);
            return <circle key={i} cx={x} cy={y} r={4} fill={C.right} opacity={p * 0.8} />;
          })}
      </GlassBox>
      {box > 0 && (
        <g opacity={Math.min(1, box * 1.5)}>
          <circle cx={ppx} cy={ppy} r={10 + 30 * ping} fill="none" stroke={C.white} strokeOpacity={0.5 * (1 - ping)} strokeWidth={2} />
          <circle cx={ppx} cy={ppy} r={20} fill="url(#jacobian-conjecture-2-glow)" />
          <circle cx={ppx} cy={ppy} r={8} fill={C.white} />
          {fillG <= 0 && (
            <Label x={BOX.x} y={474} size={28} family={FONT.mono} color={C.white} opacity={s.get(g.probeLbl)}>
              {`probe (${stepP.map((v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1)).join(', ')})`}
            </Label>
          )}
        </g>
      )}
      {/* the flat line of readouts */}
      {plot > 0 && box > 0 && fillG <= 0 && (
        <g opacity={Math.min(1, box * 1.5) * s.get(g.probeLbl)}>
          <line x1={830} y1={520} x2={1150} y2={520} stroke={C.muted} strokeOpacity={0.3} strokeWidth={2} />
          <line x1={830} y1={520} x2={lerp(830, 1150, clamp01(plot * 3))} y2={520} stroke={C.ring} strokeWidth={4} strokeLinecap="round" />
          <Label x={815} y={528} size={24} family={FONT.mono} color={C.ring} anchor="end">
            {`det = ${detShown === -2 ? '−2' : detShown.toFixed(3)}`}
          </Label>
          <Label x={1150} y={556} size={22} color={C.muted} anchor="end">
            at every step
          </Label>
        </g>
      )}

      {/* ---------------- the factor that cancels, and the identity */}
      {tiles > 0 && tiles < 2 && (
        <g opacity={tiles <= 1.6 ? clamp01(tiles * 2) : 1 - (tiles - 1.6) / 0.4}>
          {[-1, 1].map((side) => {
            const meet = smooth(clamp01((tiles - 1) / 0.6));
            const x = BOX.x + side * lerp(170, 62, meet) - 70;
            return (
              <g key={side} transform={`translate(${x}, 108)`}>
                <rect x={0} y={-34} width={140} height={58} rx={12} fill={side < 0 ? C.pPlus : C.teal} fillOpacity={0.22} stroke={side < 0 ? C.pPlus : C.teal} strokeWidth={2.5} />
                <text x={70} y={6} fill={C.white} fontFamily={FONT.mono} fontSize={28} textAnchor="middle">
                  {side < 0 ? '× factor' : '÷ factor'}
                </text>
              </g>
            );
          })}
          <Label x={BOX.x} y={62} size={28} color={TEXT}>
            built so a factor cancels
          </Label>
        </g>
      )}
      {ident > 0 && (
        <g opacity={ident}>
          <text x={BOX.x - 30} y={112} fontFamily={FONT.mono} fontSize={38} textAnchor="middle" fill={C.white}>
            <tspan fill={C.teal} fontWeight={700}>
              (1 + xy)
            </tspan>
            <tspan>(F₂ − y) = 3x·F₁</tspan>
          </text>
        </g>
      )}
      {ties > 0 && (
        <path
          d={`M ${rowLabelX - 26},${cellPos(L, 0, 0)[1]} C ${rowLabelX - 80},${cellPos(L, 0, 0)[1] + 20} ${rowLabelX - 80},${cellPos(L, 1, 0)[1] - 20} ${rowLabelX - 26},${cellPos(L, 1, 0)[1]}`}
          fill="none"
          stroke={C.teal}
          strokeWidth={4}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${ties} 1`}
        />
      )}

      {/* ---------------- every point passes; the inverse that isn't */}
      {fillG > 0 && (
        <Label x={BOX.x} y={474} size={30} color={C.right} opacity={clamp01(fillG * 2)}>
          det = −2 everywhere
        </Label>
      )}
      {ghost > 0 && (
        <g>
          <path
            d={`M ${BOX.x + 150},${BOX.y - 150} C ${BOX.x + 80},${BOX.y - 250} ${BOX.x - 80},${BOX.y - 250} ${BOX.x - 150},${BOX.y - 150}`}
            fill="none"
            stroke={crack > 0 ? C.wall : C.white}
            strokeOpacity={0.85}
            strokeWidth={4}
            strokeDasharray="10 9"
            opacity={clamp01(ghost * 2)}
          />
          <path d={`M ${BOX.x - 150},${BOX.y - 150} l 6,-24 M ${BOX.x - 150},${BOX.y - 150} l 22,-10`} stroke={crack > 0 ? C.wall : C.white} strokeWidth={4} strokeLinecap="round" opacity={seg(ghost, 0.7, 1)} />
          <Label x={BOX.x} y={BOX.y - 236} size={30} color={crack > 0.5 ? C.wall : C.white} opacity={seg(ghost, 0.4, 1)}>
            {crack > 0.5 ? 'yet no inverse' : 'inverse?'}
          </Label>
          <Strike x1={BOX.x - 40} y1={BOX.y - 220} x2={BOX.x + 40} y2={BOX.y - 160} p={crack} />
          <Strike x1={BOX.x - 40} y1={BOX.y - 160} x2={BOX.x + 40} y2={BOX.y - 220} p={crack} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
