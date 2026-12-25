// The AMX Path, chapter 1: one amber slab of weights, halved twice, then split into the seven-row precision menu.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_DEEP,
  AMBER_LIT,
  CoreChip,
  DIM,
  GREEN_LIT,
  INK,
  Label,
  MONO,
  RED,
  clamp,
  hash,
  lerp,
  rectsPath,
  seg,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry. The slab: 54 columns × 9 rows of weight cells, 20 px each at 16 bits.
// ---------------------------------------------------------------------------
const X0 = 100;
const Y0 = 270;
const COLS = 54;
const ROWS = 9;
const CELL = 20;
const BAND_H = ROWS * CELL; // 180
const FULL_W = COLS * CELL; // 1080
const FC = 27; // the weight we dive into
const FR = 4;
const MAXD = Math.hypot(FC, FR) + 2;

// The one weight, close up: 16 bit cells, 48 px each, in two bytes.
const BIT = 46;
const BYTE_GAP = 22;
const STRIP_W = 16 * BIT + BYTE_GAP;
const STRIP_X = 640 - STRIP_W / 2;
const STRIP_Y = 300;
const STRIP_H = 96;
// bfloat16 bits of 0.15625: a real pattern, not labelled with its value
const BITS = '0011111000100000';

const SHADES = ['#8a5d1a', AMBER_DEEP, AMBER, AMBER_LIT];

// The menu: seven strips, each as long as its bit width.
const MENU = [
  { name: 'BF16', bits: 16 },
  { name: 'FP8', bits: 8 },
  { name: 'FP8_PERCHANNEL', bits: 8 },
  { name: 'AMXINT8', bits: 8 },
  { name: 'AMXINT4', bits: 4 },
  { name: 'RAWINT4', bits: 4 },
  { name: 'LLAMAFILE', bits: 0 },
] as const;
const M_X = 400; // strips start here; names end just left of it
const M_Y = 126;
const M_STEP = 64;
const M_H = 46;
const PER_BIT = 34;
const RAGGED = 200;
const AMX_BRACKET = 712;
const AMX_MID = M_Y + 3 * M_STEP + (M_STEP + M_H) / 2;
const stripLen = (bits: number): number => (bits === 0 ? RAGGED : bits * PER_BIT);
const stripY = (i: number): number => M_Y + i * M_STEP;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const grow = tl.channel('grow', 0);
  const zoom = tl.channel('zoom', 0);
  const byteSplit = tl.channel('byteSplit', 0);
  const ruler = tl.channel('ruler', 0);
  const brace = tl.channel('brace', 0);
  const oneW = tl.channel('oneW', 0);
  const bf16 = tl.channel('bf16', 0);
  const params = tl.channel('params', 0);
  const times = tl.channel('times', 0);
  const gb = tl.channel('gb', 0);
  const pulse = tl.channel('pulse', 0);
  const bits = tl.channel('bits', 16);
  const ghost = tl.channel('ghost', 0);
  const scales = tl.channel('scales', 0);
  const scaleTag = tl.channel('scaleTag', 0);
  const fam = tl.channel('fam', 0);
  const quarter = tl.channel('quarter', 0);
  const copies = tl.channel('copies', 0);
  const copyTag = tl.channel('copyTag', 0);
  const sizeOut = tl.channel('sizeOut', 1);
  const flag = tl.channel('flag', 0);
  const menu = tl.channel('menu', 0);
  const sweep = tl.channel('sweep', 0);
  const tagAmx = tl.channel('tagAmx', 0);
  const hlFp8 = tl.channel('hlFp8', 0);
  const hlRaw = tl.channel('hlRaw', 0);
  const tagAvx = tl.channel('tagAvx', 0);
  const tagAvx2 = tl.channel('tagAvx2', 0);
  const ribbon = tl.channel('ribbon', 0);
  const crack = tl.channel('crack', 0);
  const cheap = tl.channel('cheap', 0);
  const warn1 = tl.channel('warn1', 0);
  const warn2 = tl.channel('warn2', 0);
  const axis = tl.channel('axis', 0);
  const fastQ = tl.channel('fastQ', 0);
  const amx = tl.channel('amx', 0);
  const chip = tl.channel('chip', 0);
  const next = tl.channel('next', 0);
  const expertTag = tl.channel('expertTag', 0);
  const yard = tl.channel('yard', 0);
  const fp8Note = tl.channel('fp8Note', 0);
  const pillSub = tl.channel('pillSub', 1);
  const bitLbl = tl.channel('bitLbl', 1);
  const avxName = tl.channel('avxName', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · a slab of numbers, then one weight on a ruler
  tl.tween(grow, 1, { at: 0.2, dur: voice.after(0, 'slab') - 0.2 + 0.3, ease: ease.move });
  tl.tween(zoom, 1, { at: voice.on(0, 'Here'), dur: 1.0, ease: ease.move });
  tl.tween(oneW, 1, { at: voice.on(0, 'weight'), dur: 0.5, ease: ease.enter });
  tl.tween(byteSplit, 1, { at: voice.on(0, 'bytes'), dur: 0.6, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.on(0, 'ruler'), dur: 0.9, ease: ease.draw });
  tl.tween(brace, 1, { at: voice.on(0, 'sixteen'), dur: 0.7, ease: ease.draw });
  tl.tween(bf16, 1, { at: voice.on(0, 'BF16'), dur: 0.5, ease: ease.enter });
  tl.tween(expertTag, 1, { at: voice.on(0, 'expert'), dur: 0.5, ease: ease.enter });
  tl.tween(expertTag, 0, { at: voice.on(0, 'Here') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(yard, 1, { at: voice.on(0, 'yardstick'), dur: 0.5, ease: ease.enter });
  tl.tween(fp8Note, 1, { at: voice.on(0, 'FP8') - 0.1, dur: 0.8, ease: ease.move });

  // 1 · pull back to the whole model; the counter
  const out = voice.at(1);
  tl.tween(oneW, 0, { at: out - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bf16, 0, { at: out - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(brace, 0, { at: out - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(yard, 0, { at: out - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(fp8Note, 0, { at: out - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ruler, 0, { at: out, dur: 0.6, ease: ease.enter });
  tl.tween(byteSplit, 0, { at: out, dur: 0.4, ease: ease.enter });
  tl.tween(zoom, 0, { at: out, dur: 1.3, ease: ease.move });
  tl.tween(params, 1, { at: voice.on(1, 'six'), dur: 0.6, ease: ease.enter });
  tl.tween(times, 1, { at: voice.on(1, 'cost'), dur: 0.5, ease: ease.enter });
  tl.tween(gb, 1342, { at: voice.on(1, 'over'), dur: 1.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(1, 'invoice') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(1, 'invoice') + 0.3, dur: 0.6, ease: ease.move });

  // 2 · halve to eight bits; a shared scale per block
  const h8 = voice.on(2, 'Halve');
  tl.tween(bits, 8, { at: h8, dur: 1.3, ease: ease.move });
  tl.tween(ghost, 1, { at: h8, dur: 0.8, ease: ease.enter });
  tl.tween(gb, 671, { at: h8 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(scaleTag, 1, { at: voice.on(2, 'shared'), dur: 0.5, ease: ease.enter });
  tl.tween(scales, 1, { at: voice.on(2, 'per block'), dur: 1.4, ease: ease.move });
  tl.tween(fam, 1, { at: voice.on(2, 'FP8'), dur: 0.5, ease: ease.enter });

  // 3 · halve again to four bits; four models fit where one did
  const h4 = voice.on(3, 'Halve');
  tl.tween(scaleTag, 0, { at: h4 - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(scales, 0, { at: h4 - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(fam, 0, { at: h4 - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bits, 4, { at: h4, dur: 1.3, ease: ease.move });
  tl.tween(gb, 335, { at: h4 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(quarter, 1, { at: voice.on(3, 'quarter'), dur: 0.7, ease: ease.draw });
  tl.tween(copies, 1, { at: voice.on(3, 'Four times'), dur: 1.4, ease: ease.move });
  tl.tween(copyTag, 1, { at: voice.on(3, 'Four times'), dur: 0.5, ease: ease.enter });
  tl.tween(copies, 0, { at: voice.on(3, 'or the same'), dur: 0.9, ease: ease.move });
  tl.tween(copyTag, 0, { at: voice.on(3, 'or the same'), dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(3, 'four times#2') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(3, 'four times#2') + 0.3, dur: 0.6, ease: ease.move });

  // 4 · the band splits into the flag's menu
  const m = voice.at(4);
  tl.tween(sizeOut, 0, { at: m, dur: 0.6, ease: ease.enter });
  tl.tween(quarter, 0, { at: m, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: m, dur: 0.6, ease: ease.enter });
  tl.tween(flag, 1, { at: voice.on(4, 'one flag'), dur: 0.7, ease: ease.linear });
  tl.tween(menu, 1, { at: voice.on(4, 'sixteen'), dur: 0.8, ease: ease.move });
  tl.tween(menu, 4, { at: voice.on(4, 'three'), dur: 1.3, ease: ease.move });
  tl.tween(menu, 6, { at: voice.on(4, 'two'), dur: 1.0, ease: ease.move });
  tl.tween(menu, 7, { at: voice.on(4, 'fallback'), dur: 0.8, ease: ease.move });

  // 5 · hardware tags
  tl.tween(sweep, 1, { at: voice.on(5, 'Most rows'), dur: 1.4, ease: ease.linear });
  tl.tween(tagAmx, 1, { at: voice.on(5, 'AMX'), dur: 0.7, ease: ease.move });
  tl.tween(hlFp8, 1, { at: voice.on(5, 'FP8'), dur: 0.4, ease: ease.enter });
  tl.tween(hlRaw, 1, { at: voice.on(5, 'raw'), dur: 0.4, ease: ease.enter });
  tl.tween(tagAvx, 1, { at: voice.on(5, 'wide') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(avxName, 1, { at: voice.on(5, 'AVX-512') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hlFp8, 0, { at: voice.after(5, 'AVX-512') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(hlRaw, 0, { at: voice.after(5, 'AVX-512') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(tagAvx2, 1, { at: voice.on(5, 'AVX2') - 0.1, dur: 0.7, ease: ease.move });

  // 6 · the warning on the AMX four bit row; the hardware tags keep only their names
  tl.tween(pillSub, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(bitLbl, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(ribbon, 1, { at: voice.on(6, 'documentation'), dur: 0.9, ease: ease.draw });
  tl.tween(warn1, 1, { at: voice.on(6, 'cost'), dur: 0.4, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(6, 'real accuracy'), dur: 0.8, ease: ease.draw });
  tl.tween(warn2, 1, { at: voice.on(6, 'some'), dur: 0.4, ease: ease.enter });
  tl.tween(cheap, 1, { at: voice.on(6, 'Cheaper'), dur: 0.5, ease: ease.enter });

  // 7 · bytes for fidelity; the AMX rows turn green; a chip with a question mark
  const lift = voice.at(7);
  tl.tween(ribbon, 0, { at: lift, dur: 0.6, ease: ease.move });
  tl.tween(crack, 0, { at: lift, dur: 0.5, ease: ease.enter });
  tl.tween(cheap, 0, { at: lift, dur: 0.5, ease: ease.enter });
  tl.tween(warn1, 0, { at: lift, dur: 0.5, ease: ease.enter });
  tl.tween(warn2, 0, { at: lift, dur: 0.5, ease: ease.enter });
  tl.tween(axis, 1, { at: voice.on(7, 'trades'), dur: 0.9, ease: ease.draw });
  tl.tween(fastQ, 1, { at: voice.on(7, 'fast'), dur: 0.5, ease: ease.enter });
  tl.tween(amx, 1, { at: voice.on(7, 'patch') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(chip, 1, { at: voice.on(7, 'silicon'), dur: 0.8, ease: ease.pop });
  tl.tween(next, 1, { at: voice.on(7, 'next'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    life, grow, zoom, byteSplit, ruler, brace, oneW, bf16,
    params, times, gb, pulse, bits, ghost, scales, scaleTag, fam, quarter, copies, copyTag, sizeOut,
    flag, menu, sweep, tagAmx, hlFp8, hlRaw, tagAvx, tagAvx2, ribbon, crack, cheap, warn1, warn2, axis, fastQ, amx, chip, next, expertTag, yard, fp8Note, pillSub, bitLbl, avxName,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
type R4 = [number, number, number, number];

/** The slab's cells, sorted into four shades by a slow travelling shimmer. */
function slabPaths(o: {
  bits: number;
  grow: number;
  zoom: number;
  life: number;
  dx?: number;
  rowFrom?: number;
  seed?: number;
}): string[] {
  const { bits, grow, zoom, life, dx = 0, rowFrom = 0, seed = 0 } = o;
  const cw = (CELL * bits) / 16;
  const gap = Math.min(2, cw * 0.22);
  const s = 1 + 2.2 * zoom;
  const fx = X0 + FC * cw + cw / 2;
  const fy = Y0 + FR * CELL + CELL / 2;
  const groups: R4[][] = [[], [], [], []];
  for (let r = 0; r < ROWS; r++) {
    if ((r + 0.5) * CELL < rowFrom) continue;
    for (let c = 0; c < COLS; c++) {
      if (r === FR && c === FC && dx === 0) continue;
      const appear = clamp(grow * (MAXD + 5) - Math.hypot(c - FC, r - FR));
      if (appear <= 0.02) continue;
      let w = (cw - gap) * appear;
      let h = (CELL - 2) * appear;
      let x = X0 + c * cw + (cw - gap - w) / 2 + dx;
      let y = Y0 + r * CELL + (CELL - 2 - h) / 2;
      if (zoom > 0) {
        x = fx + (x - fx) * s;
        y = fy + (y - fy) * s;
        w *= s;
        h *= s;
      }
      const wave = 0.5 + 0.5 * Math.sin(c * 0.32 + r * 0.5 - life * 1.4);
      const lvl = Math.min(3, Math.floor(hash(c, r, seed) * 2.2 + wave * 1.8));
      groups[lvl].push([x, y, w, h]);
    }
  }
  return groups.map((g) => rectsPath(g));
}

function SlabPaths({ paths, opacity = 1 }: { paths: string[]; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {paths.map((d, i) => (d ? <path key={i} d={d} fill={SHADES[i]} /> : null))}
    </g>
  );
}

const lerpRect = (a: R4, b: R4, u: number): R4 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];

/** a strip of the menu: amber cells with dark dividers */
/** a strip of the menu: amber cells with dark dividers, a slow glint, and maybe a crack */
function StripBody({
  r,
  cells,
  color,
  opacity = 1,
  ragged = false,
  glint = 0,
  cut = 0,
}: {
  r: R4;
  cells: number;
  color: string;
  opacity?: number;
  ragged?: boolean;
  glint?: number;
  cut?: number;
}) {
  if (opacity <= 0.01) return null;
  const [x, y, w, h] = r;
  const cw = w / cells;
  const lit: R4[] = [];
  for (let c = 0; c < cells; c++) if (hash(c, Math.round(y)) > 0.55) lit.push([x + c * cw + 1, y + 1, cw - 2, h - 2]);
  let div = '';
  for (let c = 1; c < cells; c++) div += `M${(x + c * cw).toFixed(1)} ${y.toFixed(1)}v${h.toFixed(1)}`;
  const body = ragged
    ? `M${x} ${y}h${w}l-14 ${h * 0.22}l18 ${h * 0.2}l-16 ${h * 0.26}l12 ${h * 0.32}H${x}z`
    : `M${x} ${y}h${w}v${h}H${x}z`;
  // a soft glint that crosses the menu every seven seconds
  const gx = 300 + (((glint * 120) % 840) + 840) % 840;
  const gw = 90;
  const gl = Math.max(x, gx - gw);
  const gr = Math.min(x + w, gx + gw);
  // the crack: a jagged cut through the cells
  const crackPts = [0, 0.13, 0.26, 0.41, 0.55, 0.7, 0.84, 1].map((u, i) => [x + w * (0.7 + 0.22 * u) + (i % 2 ? 5 : -5), y + h * u]);
  const crackD = crackPts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
  return (
    <g opacity={opacity}>
      <path d={body} fill={ragged ? 'url(#kt-amx-path-1-ragged)' : color} opacity={ragged ? 0.9 : 0.92} />
      {ragged && <path d={body} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="6 6" opacity={0.7} />}
      {!ragged && lit.length > 0 && <path d={rectsPath(lit)} fill="#ffffff" opacity={0.13} />}
      {!ragged && <path d={div} stroke="#2a1c08" strokeWidth={1.4} opacity={0.55} />}
      {!ragged && <rect x={x} y={y} width={w} height={h * 0.18} fill="#ffffff" opacity={0.18} />}
      {gr > gl && <rect x={gl} y={y} width={gr - gl} height={h} fill="url(#kt-amx-path-1-glint)" opacity={0.5} />}
      {cut > 0.01 && (
        <path d={crackD} fill="none" stroke={colors.BG} strokeWidth={6} strokeLinejoin="miter" strokeDasharray={`${h * 2 * cut} ${h * 3}`} />
      )}
      {cut > 0.01 && (
        <path d={crackD} fill="none" stroke={RED} strokeWidth={1.6} strokeLinejoin="miter" strokeDasharray={`${h * 2 * cut} ${h * 3}`} transform="translate(2 0)" />
      )}
    </g>
  );
}

function Pill({ x, y, main, sub, color, fill, p, subP = 1, mainP = 1 }: { x: number; y: number; main: string; sub: string; color: string; fill: string; p: number; subP?: number; mainP?: number }) {
  if (p <= 0.01) return null;
  const xx = x + (1 - p) * 40;
  const sp = sub ? subP : 0;
  const w = Math.max(main.length * 15, sub.length * 12 * sp) + 28;
  const h = 46 + 12 * sp;
  y += 6 * (1 - sp);
  return (
    <g opacity={clamp(p * 1.6)}>
      <rect x={xx} y={y} width={w} height={h} rx={12} fill={fill} stroke={color} strokeWidth={2} />
      <text opacity={mainP} x={xx + 14} y={y + 31 - 6 * sp} fontSize={24} fontWeight={700} fill={color} fontFamily={MONO}>
        {main}
      </text>
      {sub && sp > 0.01 && (
        <text x={xx + 14} y={y + 48} fontSize={20} fill={INK} opacity={0.9 * sp} fontFamily={MONO}>
          {sub}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const grow = s.get(scene.grow);
  const zoom = s.get(scene.zoom);
  const bits = s.get(scene.bits);
  const menu = s.get(scene.menu);
  const sizeOut = s.get(scene.sizeOut);
  const cw = (CELL * bits) / 16;
  const bandW = COLS * cw;
  const bandTop = Y0 + (clamp(menu, 0, 7) / 7) * BAND_H;
  const bandVisible = menu < 6.98;

  // the focal weight: a slab cell that becomes the 16-bit strip
  const slabCell: R4 = [X0 + FC * cw, Y0 + FR * CELL, cw - Math.min(2, cw * 0.22), CELL - 2];
  const stripR: R4 = [STRIP_X, STRIP_Y, STRIP_W, STRIP_H];
  const z = smooth(clamp(zoom));
  const fr = lerpRect(slabCell, stripR, z);
  const bitsOn = seg(zoom, 0.55, 1);
  const split = s.get(scene.byteSplit);

  const gbv = s.get(scene.gb);
  const pulse = s.get(scene.pulse);
  const bytesText = bits > 12 ? '× 2 bytes' : bits > 6 ? '× 1 byte' : '× ½ byte';
  const ghost = s.get(scene.ghost);
  const scales = s.get(scene.scales);
  const quarter = s.get(scene.quarter);
  const copies = s.get(scene.copies);
  const amx = s.get(scene.amx);
  const ribbon = s.get(scene.ribbon);
  const crack = s.get(scene.crack);
  const axis = s.get(scene.axis);
  const chipP = s.get(scene.chip);
  const sweep = s.get(scene.sweep);
  const fp8Note = s.get(scene.fp8Note);
  const pillSub = s.get(scene.pillSub);
  const flagChars = Math.round(s.get(scene.flag) * 11);

  // bit cells inside the close-up strip
  const bitRects: { r: R4; on: boolean }[] = [];
  for (let i = 0; i < 16; i++) {
    const gapX = i >= 8 ? BYTE_GAP * split : 0;
    const inner = (fr[2] - BYTE_GAP * split) / 16;
    bitRects.push({ r: [fr[0] + i * inner + gapX + 2, fr[1] + 3, inner - 4, fr[3] - 6], on: BITS[i] === '1' });
  }

  // the ruler under the close-up: a tick per bit, a long tick per byte
  const rulerP = s.get(scene.ruler);
  const rulerY = STRIP_Y + STRIP_H + 22;
  const pitch = (STRIP_W - BYTE_GAP) / 16;
  let ticks = '';
  if (rulerP > 0.01) {
    const half = 620 * rulerP;
    for (let i = -14; i <= 30; i++) {
      const byteTick = i % 8 === 0;
      const xx = STRIP_X + i * pitch + (i >= 8 ? BYTE_GAP * split : 0) + (i >= 16 ? 0 : 0);
      if (Math.abs(xx - 640) > half || xx < 60 || xx > 1220) continue;
      ticks += `M${xx.toFixed(1)} ${rulerY}v${byteTick ? 22 : 10}`;
    }
  }

  return (
    <g>
      <defs>
        <linearGradient id="kt-amx-path-1-strip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={AMBER_LIT} />
          <stop offset="1" stopColor={AMBER_DEEP} />
        </linearGradient>
        <linearGradient id="kt-amx-path-1-glint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="kt-amx-path-1-ragged" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.85} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0.12} />
        </linearGradient>
        <radialGradient id="kt-amx-path-1-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.18} />
          <stop offset="1" stopColor={AMBER} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* soft warm light behind the hero */}
      {bandVisible && <ellipse cx={X0 + bandW / 2} cy={Y0 + BAND_H / 2} rx={bandW / 2 + 160} ry={190} fill="url(#kt-amx-path-1-halo)" opacity={1 - z} />}

      {/* ghost of the 16-bit slab, with its quarters */}
      {ghost > 0.01 && (
        <g opacity={ghost}>
          <rect x={X0} y={Y0} width={FULL_W} height={BAND_H} rx={4} fill="none" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="8 7" />
          {quarter > 0.01 &&
            [1, 2, 3].map((q) => (
              <line key={q} x1={X0 + (FULL_W * q) / 4} x2={X0 + (FULL_W * q) / 4} y1={Y0 + BAND_H * (1 - quarter)} y2={Y0 + BAND_H} stroke={AMBER} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="4 6" />
            ))}
          <Label x={X0 + FULL_W} y={Y0 + BAND_H + 44} size={26} color={DIM} anchor="end">
            16 bits: 1,342 GB
          </Label>
        </g>
      )}

      {/* four quarter-size models filling the old space */}
      {copies > 0.01 && <rect x={X0 + 3} y={Y0 - 4} width={bandW - 8} height={BAND_H + 6} rx={6} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} opacity={clamp(copies * 3) * 0.8} />}
      {copies > 0.01 &&
        [1, 2, 3].map((k) => {
          const p = smooth(clamp(copies * 1.6 - (k - 1) * 0.3));
          if (p <= 0.01) return null;
          return (
            <g key={k}>
              <SlabPaths opacity={clamp(p * 2)} paths={slabPaths({ bits, grow: 1, zoom: 0, life, dx: p * k * bandW, seed: k })} />
              <rect x={X0 + p * k * bandW + 3} y={Y0 - 4} width={bandW - 8} height={BAND_H + 6} rx={6} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} opacity={clamp(p * 2) * 0.8} />
            </g>
          );
        })}

      {/* the slab */}
      {bandVisible && <SlabPaths paths={slabPaths({ bits, grow, zoom, life, rowFrom: bandTop - Y0 })} opacity={clamp(1 - zoom * 1.7)} />}

      <Label x={640} y={Y0 - 34} size={32} anchor="middle" opacity={s.get(scene.expertTag) * (1 - z)}>
        one expert
      </Label>

      {/* shared scale per block */}
      {scales > 0.01 && (() => {
        const outlines: string[] = [];
        const marks: string[] = [];
        for (let br = 0; br < 3; br++)
          for (let bc = 0; bc < 9; bc++) {
            const i = br * 9 + bc;
            const p = i === 0 ? 1 : clamp(scales * 30 - i);
            if (p <= 0) continue;
            const bx = X0 + bc * 6 * cw;
            const by = Y0 + br * 3 * CELL;
            outlines.push(`M${bx + 1} ${by + 1}h${6 * cw - 3}v${3 * CELL - 3}h${-(6 * cw - 3)}z`);
            const d = 7 * p;
            marks.push(`M${bx + 9} ${by + 9 - d}l${d} ${d}l${-d} ${d}l${-d} ${-d}z`);
          }
        return (
          <g opacity={Math.min(scales * 4, 1)}>
            <path d={outlines.join('')} fill="none" stroke="#fff3d6" strokeOpacity={0.7} strokeWidth={1.5} />
            <path d={marks.join('')} fill="#fff3d6" />
          </g>
        );
      })()}
      {s.get(scene.scaleTag) > 0.01 && (
        <g opacity={s.get(scene.scaleTag)}>
          <path d={`M${X0 + 9} ${Y0 + 2} V${Y0 - 22}`} stroke="#fff3d6" strokeWidth={2} />
          <Label x={X0} y={Y0 - 30} size={28} color="#fff3d6">
            one shared scale per block
          </Label>
        </g>
      )}

      {/* the focal weight, growing into its 16 bits */}
      {(z > 0.001 || grow > 0.98 || (grow > 0 && menu < 0.01)) && menu < 0.01 && (
        <g>
          <rect x={fr[0]} y={fr[1]} width={fr[2]} height={fr[3]} rx={2 + 8 * z} fill={AMBER} opacity={(1 - bitsOn) * Math.min(1, grow * 3)} />
          {bitsOn > 0.01 && (
            <g opacity={bitsOn}>
              {bitRects.map(({ r, on }, i) => (
                <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx={6} fill={on ? 'url(#kt-amx-path-1-strip)' : '#3a2a10'} stroke={AMBER_LIT} strokeOpacity={0.6} strokeWidth={1.5} opacity={i >= 8 ? 1 - 0.7 * fp8Note : 1} />
              ))}
              <text
                x={bitRects.map(({ r }) => (r[0] + r[2] / 2 - 11).toFixed(1)).join(' ')}
                y={fr[1] + fr[3] / 2 + 14}
                fontSize={38}
                fontFamily={MONO}
                fontWeight={700}
                fill="#fff3d6"
                style={{ paintOrder: 'stroke', stroke: '#2a1a04', strokeWidth: 4 }}
              >
                {BITS}
              </text>
              {split > 0.01 &&
                [0, 1].map((b) => {
                  const bx = fr[0] + b * ((fr[2] - BYTE_GAP * split) / 2 + BYTE_GAP * split);
                  const bw = (fr[2] - BYTE_GAP * split) / 2;
                  return <rect key={b} x={bx - 4} y={fr[1] - 6} width={bw + 8} height={fr[3] + 12} rx={12} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} opacity={split} />;
                })}
            </g>
          )}
        </g>
      )}

      {/* the ruler and its measure */}
      {rulerP > 0.01 && (
        <g opacity={Math.min(1, rulerP * 2)}>
          <line x1={640 - 600 * rulerP} x2={640 + 600 * rulerP} y1={rulerY} y2={rulerY} stroke={AMBER} strokeWidth={3} />
          <path d={ticks} stroke={AMBER} strokeWidth={2} />
          <Label x={STRIP_X + ((STRIP_W - BYTE_GAP) / 4)} y={rulerY + 52} size={24} color={AMBER_LIT} anchor="middle" opacity={split}>
            byte
          </Label>
          <Label x={STRIP_X + STRIP_W - (STRIP_W - BYTE_GAP) / 4} y={rulerY + 52} size={24} color={AMBER_LIT} anchor="middle" opacity={split}>
            byte
          </Label>
        </g>
      )}
      {s.get(scene.brace) > 0.01 && (() => {
        const b = s.get(scene.brace);
        const y = rulerY + 72;
        const half = (STRIP_W / 2) * b;
        return (
          <g opacity={Math.min(1, b * 2)}>
            <path d={`M${640 - half} ${y - 10} v10 H${640 + half} v-10`} fill="none" stroke={INK} strokeWidth={2.5} />
            <Label x={640} y={y + 46} size={36} anchor="middle" weight={700}>
              16 bits = 2 bytes
            </Label>
          </g>
        );
      })()}
      {fp8Note > 0.01 && (() => {
        const bw = (STRIP_W - BYTE_GAP) / 2;
        const y = STRIP_Y - 76;
        const w = bw * fp8Note;
        return (
          <g opacity={clamp(fp8Note * 2)}>
            <path d={`M${STRIP_X} ${y + 10} v-10 h${w} v10`} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} />
            <Label x={STRIP_X} y={y - 16} size={30} weight={700} color={AMBER_LIT}>
              DeepSeek's release: FP8, 8 bits
            </Label>
          </g>
        );
      })()}
      <Label x={STRIP_X + STRIP_W} y={STRIP_Y - 82} size={26} anchor="end" color={DIM} opacity={s.get(scene.yard)}>
        our yardstick
      </Label>
      <Label x={STRIP_X} y={STRIP_Y - 28} size={32} opacity={s.get(scene.oneW)}>
        one weight
      </Label>
      <Label x={STRIP_X + STRIP_W} y={STRIP_Y - 24} size={52} anchor="end" weight={800} color={AMBER_LIT} opacity={s.get(scene.bf16)}>
        BF16
      </Label>

      {/* the invoice */}
      {sizeOut > 0.01 && (
        <g opacity={sizeOut}>
          <Label x={1180} y={118} size={32} anchor="end" opacity={s.get(scene.params)}>
            671 billion parameters <tspan opacity={s.get(scene.times)} fill={AMBER_LIT}>{bytesText}</tspan>
          </Label>
          {gbv > 0.5 && (
            <g transform={`translate(1180 226) scale(${1 + 0.1 * pulse}) translate(-1180 -226)`}>
              <Label x={1180} y={226} size={104} anchor="end" weight={800} color={AMBER_LIT}>
                {Math.round(gbv).toLocaleString('en-US')} GB
              </Label>
            </g>
          )}
          {/* what the slab is, under it */}
          <Label x={X0} y={Y0 + BAND_H + 44} size={30} opacity={seg(grow, 0.6, 1) * clamp(1 - zoom * 3)}>
            {bits > 12 ? '16 bits each' : bits > 6 ? '8 bits' : '4 bits (integers)'}
            {s.get(scene.fam) > 0.01 && (
              <tspan fill={AMBER_LIT} opacity={s.get(scene.fam)}>
                {'  ·  FP8'}
              </tspan>
            )}
          </Label>
          {quarter > 0.01 && (
            <g opacity={quarter}>
              <path d={`M${X0} ${Y0 - 12} v-10 H${X0 + bandW} v10`} fill="none" stroke={INK} strokeWidth={2.5} />
              <Label x={X0 + bandW / 2} y={Y0 - 32} size={30} anchor="middle" weight={700}>
                ¼ of the ruler
              </Label>
            </g>
          )}
          <Label x={X0 + FULL_W / 2} y={Y0 + BAND_H + 44} size={32} anchor="middle" weight={700} color={AMBER_LIT} opacity={s.get(scene.copyTag)}>
            4× the model in the same memory
          </Label>
        </g>
      )}

      {/* the menu */}
      <Label x={M_X} y={M_Y - 34} size={34} font={MONO} weight={700} color={INK}>
        {'--kt-method'.slice(0, flagChars)}
      </Label>
      {MENU.map((m, i) => {
        const p = smooth(clamp(menu - i));
        if (p <= 0.001) return null;
        const from: R4 = [X0, Y0 + (i * BAND_H) / 7, bandW, BAND_H / 7];
        const len = stripLen(m.bits);
        const isAmx = i === 3 || i === 4;
        const to: R4 = [M_X, stripY(i), len, M_H];
        const r = lerpRect(from, to, p);
        const hl = i === 1 ? s.get(scene.hlFp8) : i === 5 ? s.get(scene.hlRaw) : 0;
        const sw = i === 0 || i === 2 ? 0 : clamp(1 - Math.abs(sweep * 8 - i) / 1.2);
        const col = isAmx && amx > 0 ? `rgb(${Math.round(lerp(217, 98, amx))},${Math.round(lerp(164, 196, amx))},${Math.round(lerp(65, 98, amx))})` : AMBER;
        return (
          <g key={m.name}>
            {(hl > 0.01 || sw > 0.01 || (isAmx && amx > 0.01)) && (
              <rect x={r[0] - 8} y={r[1] - 8} width={r[2] + 16} height={r[3] + 16} rx={10} fill={isAmx && amx > 0 ? GREEN_LIT : AMBER_LIT} opacity={0.16 * Math.max(hl, sw, isAmx ? amx : 0)} />
            )}
            <StripBody r={r} cells={m.bits === 0 ? 1 : 16} color={col} ragged={m.bits === 0} glint={life} cut={i === 4 ? crack : 0} />
            <Label x={M_X - 18} y={stripY(i) + 32} size={28} anchor="end" font={MONO} weight={600} opacity={seg(p, 0.6, 1)} color={isAmx && amx > 0.5 ? GREEN_LIT : INK}>
              {m.name}
            </Label>
            {p > 0.6 && (i === 0 || i === 1 || i === 4) && (
              <text x={r[0] + 12} y={r[1] + 31} fontSize={24} fontWeight={800} fill="#2a1a04" fontFamily={MONO} opacity={seg(p, 0.7, 1) * s.get(scene.bitLbl)}>
                {`${m.bits} bit`}
              </text>
            )}
          </g>
        );
      })}

      {/* hardware tags */}
      {s.get(scene.tagAmx) > 0.01 && (() => {
        const p = s.get(scene.tagAmx);
        const y3 = stripY(3) + M_H / 2;
        const y4 = stripY(4) + M_H / 2;
        return (
          <g opacity={clamp(p * 2)}>
            <path
              d={`M${M_X + stripLen(8) + 10} ${y3}H${AMX_BRACKET}M${M_X + stripLen(4) + 10} ${y4}H${AMX_BRACKET}M${AMX_BRACKET} ${y3 - 14}V${y4 + 14}`}
              stroke={GREEN_LIT}
              strokeWidth={2.5}
              strokeDasharray={`${700 * p} 700`}
              fill="none"
            />
          </g>
        );
      })()}
      <Pill x={AMX_BRACKET + 16} y={AMX_MID - 27} main="AMX" sub="recent server chips" color={GREEN_LIT} fill="#10240f" p={s.get(scene.tagAmx)} subP={pillSub} />
      <Pill x={M_X + stripLen(8) + 22} y={stripY(1) - 4} main="AVX-512" sub="wide vector unit" color={AMBER_LIT} fill="#241a0a" p={s.get(scene.tagAvx)} subP={pillSub} mainP={s.get(scene.avxName)} />
      <Pill x={M_X + stripLen(4) + 22} y={stripY(5) - 4} main="AVX-512" sub="" color={AMBER_LIT} fill="#241a0a" p={s.get(scene.avxName)} />
      <Pill x={M_X + RAGGED + 22} y={stripY(6) - 4} main="AVX2 only" sub="" color={INK} fill="#1a1d24" p={s.get(scene.tagAvx2)} />

      {/* the warning: a red ribbon around the AMXINT4 row alone */}
      {ribbon > 0.01 && (() => {
        const y = stripY(4) - 10;
        const w = stripLen(4) + 22;
        const h = M_H + 20;
        const per = 2 * (w + h);
        return (
          <rect x={M_X - 14} y={y} width={w} height={h} rx={14} fill={RED} fillOpacity={0.08 * ribbon} stroke={RED} strokeWidth={3} strokeDasharray={`${per * ribbon} ${per}`} opacity={Math.min(1, ribbon * 2)} />
        );
      })()}
      <Label x={AMX_BRACKET + 112} y={stripY(4) + 16} size={28} color={RED} weight={700} opacity={s.get(scene.warn1)}>
        AMXINT4 can cost accuracy
      </Label>
      <Label x={AMX_BRACKET + 112} y={stripY(4) + 50} size={28} color={RED} weight={700} opacity={s.get(scene.warn2)}>
        on some models
      </Label>
      {s.get(scene.cheap) > 0.01 && (
        <g opacity={s.get(scene.cheap)}>
          <Label x={1236} y={274} size={38} anchor="end" weight={800}>
            cheaper bits
          </Label>
          <Label x={1236} y={318} size={38} anchor="end" weight={800} color={RED}>
            are not free bits
          </Label>
        </g>
      )}

      {/* bytes for fidelity */}
      {axis > 0.01 && (
        <g opacity={Math.min(1, axis * 2)}>
          <line x1={74} x2={74} y1={stripY(5) + M_H} y2={stripY(5) + M_H - (stripY(5) + M_H - stripY(0)) * axis} stroke={INK} strokeWidth={3} />
          <path d={`M${74} ${stripY(0) - 14} l-10 18 h20 z`} fill={INK} opacity={seg(axis, 0.8, 1)} />
          <text transform={`translate(58 ${(stripY(0) + stripY(5) + M_H) / 2}) rotate(-90)`} fontSize={26} fontWeight={700} fill={INK} textAnchor="middle" fontFamily={MONO} opacity={seg(axis, 0.5, 1)}>
            more bytes · more fidelity
          </text>
        </g>
      )}

      {/* the patch of silicon, not met yet */}
      {(chipP > 0.01 || s.get(scene.fastQ) > 0.01) && (() => {
        const cx = 1124;
        const cy = AMX_MID;
        const k = 0.6 + 0.4 * chipP;
        return (
          <g>
            <Label x={1236} y={cy - 96} size={30} anchor="end" color={GREEN_LIT} weight={700} opacity={s.get(scene.fastQ) * (1 - s.get(scene.next))}>
              fast, not just small
            </Label>
            {chipP > 0.01 && (
              <g opacity={clamp(chipP * 1.5)}>
                <path d={`M${AMX_BRACKET + 16 + 256} ${cy}H${cx - 70}`} fill="none" stroke={GREEN_LIT} strokeWidth={2} strokeDasharray="5 6" opacity={0.7} />
                <g transform={`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`}>
                  <CoreChip x={cx - 68} y={cy - 60} w={136} h={120} id="kt-amx-path-1-chip" glow={0.6 + 0.4 * Math.sin(life * 2.4)} />
                  <text x={cx} y={cy + 26} fontSize={76} fontWeight={800} fill={GREEN_LIT} textAnchor="middle" fontFamily={MONO}>
                    ?
                  </text>
                </g>
              </g>
            )}
            <Label x={cx} y={cy - 96} size={30} anchor="middle" color={GREEN_LIT} weight={700} opacity={s.get(scene.next)}>
              next: the silicon
            </Label>
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
