// The Turn That Mattered, chapter 3: the belief gauge bends into an S-curve, where the same evidence moves the bead far
// in the middle and barely at the flat top; credit is the climb, measured on the belief axis. Then each turn's push in
// its thin 90-110% band, a ruler of what each removed piece cost, and the one setting that mattered: the weight.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ACCENT,
  BAD,
  BELIEF,
  Bead,
  Bracket,
  COLD,
  COOL,
  CREDIT,
  DIM,
  Defs,
  EVIDENCE,
  Example,
  GAUGE,
  GAUGE_HI,
  INK,
  LAMP,
  Label,
  PUSH_FACTOR,
  SLATE,
  Strike,
  TURNS,
  clamp,
  lerp,
  logit,
  pathD,
  sigmoid,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-turn-that-mattered-3';

// the S-curve: height is belief, left to right is the evidence added up
const ST = 110;
const SB = 420;
const SH = SB - ST;
const BASE = 446; // the evidence axis
const AX = 104; // the belief axis, where both climbs are measured
const yz = (z: number) => SB - SH * sigmoid(z);
// the gauge it starts as (chapter two's)
const GX = 150;
const GTOP = 120;
const GBOT = 460;
const NPTS = 90;

// the same piece of evidence, twice
const Z_MID = -0.6;
const Z_TOP = 2.6;
const DZ = 1.4;
// the example attempt's beads along the curve
const ZK = BELIEF.map((b) => logit(b));
// three turns, each scored by its gap alone (line 0): same-height bars, no link between them
const LONE_X = [860, 985, 1110];
const LONE_Y = 404;
const LONE_H = 112;
// each turn's push, flat, and the band around it
const LINE_Y = 220;
const LINE_X0 = 300;
const LINE_X1 = 1020;
const PUSH_H = BASE - LINE_Y;
const BAND_H = PUSH_H * 0.1;
const barX = (k: number) => lerp(LINE_X0 + 30, LINE_X1 - 30, k / (TURNS - 1));
const MEAN_CREDIT = CREDIT.reduce((a, b) => a + b, 0) / TURNS;
const ARROW_X = 1150;
// the ruler: household success, percent (Table 2, Qwen2.5-7B on ALFWorld)
const R_LO = 76;
const R_HI = 90;
const RT = 110;
const RBOT = 460;
const RX = 640;
const ry = (v: number) => RBOT - ((v - R_LO) / (R_HI - R_LO)) * (RBOT - RT);
const FULL = 89.1;
const DROPS: { v: number; name: string; text: string }[] = [
  { v: 78.9, name: 'no starting belief', text: '78.9' },
  { v: 80.5, name: 'no outcome sign', text: '80.5' },
  { v: 82.8, name: 'gap alone, no memory', text: '82.8' },
  { v: 85.9, name: 'per piece', text: '85.9' },
];
// the method's parts, waiting in a tray; each is pulled out as its removal lands on the ruler
const PARTS = ['starting belief', 'outcome sign', "belief's memory", 'turn-by-turn adding'];
const TRAY_X = 1110;
const TRAY_Y0 = 112;
const TRAY_DY = 45;
// the weight (line 9): the band narrows with it; then the paper's four points (Section 3.4)
const W_LINE_Y = 214;
const W_X0 = 300;
const W_X1 = 800;
const KX = 990;
const KY = 214;
const KR = 46;
const kAng = (w: number) => ((-130 + (w / 0.5) * 170) * Math.PI) / 180;
const SWEEP: { w: string; v: number }[] = [
  { w: '0.01', v: 83.6 },
  { w: '0.1', v: 85.9 },
  { w: '0.25', v: 84.4 },
  { w: '0.5', v: 89.1 },
];
const P_X0 = 380;
const P_DX = 170;
const P_LO = 82;
const P_HI = 90;
const P_TOP = 170;
const P_BOT = 450;
const py = (v: number) => P_BOT - ((v - P_LO) / (P_HI - P_LO)) * (P_BOT - P_TOP);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the gauge lies down into an S; three turns scored by their gap alone, and they do worse
  const bend = tl.channel('bend', 0);
  const axes = tl.channel('axes', 0);
  const lone = tl.channel('lone', 0);
  const crumble = tl.channel('crumble', 0);
  const worse = tl.channel('worse', 0);
  const loneLbl = tl.channel('loneLbl', 0);
  tl.tween(bend, 1, { at: 0.2, dur: 2.0, ease: ease.move });
  tl.tween(axes, 1, { at: 1.6, dur: 0.8, ease: ease.enter });
  tl.tween(lone, 1, { at: voice.on(0, 'gap') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(loneLbl, 1, { at: voice.on(0, 'gap') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(crumble, 1, { at: voice.on(0, 'did worse') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(worse, 1, { at: voice.on(0, 'worse') - 0.1, dur: 0.5, ease: ease.enter });

  // line 1 — a bead on the S; in the open middle a small bit of evidence sends it far
  const zs = tl.channel('zs', 88);
  const beadO = tl.channel('beadO', 0);
  const bz = tl.channel('bz', -3.2);
  const glow = tl.channel('glow', 0);
  const steep = tl.channel('steep', 0);
  const push1 = tl.channel('push1', 0);
  const rise1 = tl.channel('rise1', 0);
  tl.tween(loneLbl, 0, { at: voice.at(1) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(worse, 0, { at: voice.at(1) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(beadO, 1, { at: voice.on(1, 'bead') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(1, 'S-shaped') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(glow, 0, { at: voice.on(1, 'S-shaped') + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(bz, Z_MID, { at: voice.on(1, 'while') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(steep, 1, { at: voice.on(1, 'open') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(push1, 1, { at: voice.on(1, 'small') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bz, Z_MID + DZ, { at: voice.on(1, 'sends') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(rise1, 1, { at: voice.on(1, 'sends') - 0.05, dur: 0.8, ease: ease.move });

  // line 2 — near the flat top, the same evidence hardly moves it: redundant
  const ghost = tl.channel('ghost', 0);
  const flat = tl.channel('flat', 0);
  const push2 = tl.channel('push2', 0);
  const rise2 = tl.channel('rise2', 0);
  const dull = tl.channel('dull', 0);
  tl.set(ghost, 1, voice.on(2, 'near') - 0.1);
  tl.tween(bz, Z_TOP, { at: voice.on(2, 'near') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(flat, 1, { at: voice.on(2, 'nearly') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(push2, 1, { at: voice.on(2, 'same') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bz, Z_TOP + DZ, { at: voice.on(2, 'hardly') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(rise2, 1, { at: voice.on(2, 'hardly') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(dull, 1, { at: voice.on(2, 'redundant') - 0.1, dur: 0.6, ease: ease.move });

  // line 3 — credit follows the climb, not the push; it builds up across the attempt
  const credit = tl.channel('credit', 0);
  const strike = tl.channel('strike', 0);
  const chain = tl.channel('chain', 0);
  const notCredit = tl.channel('notCredit', 0);
  tl.tween(steep, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(flat, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(credit, 1, { at: voice.on(3, 'how far') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(3, 'not') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(notCredit, 1, { at: voice.on(3, 'not#2') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(chain, 1, { at: voice.on(3, 'builds') - 0.1, dur: 1.3, ease: ease.move });

  // line 4 — add up turn by turn, not piece by piece
  const clear = tl.channel('clear', 0);
  const turns = tl.channel('turns', 0);
  const bits = tl.channel('bits', 0);
  const bitsX = tl.channel('bitsX', 0);
  const at4 = voice.at(4);
  tl.tween(clear, 1, { at: at4 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(notCredit, 0, { at: at4 - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(zs, 200, { at: at4 + 0.2, dur: 1.6, ease: ease.move });
  tl.tween(turns, 1, { at: voice.on(4, 'added') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(bits, 1, { at: voice.on(4, 'piece') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(bitsX, 1, { at: voice.on(4, 'piece') + 0.3, dur: 0.4, ease: ease.draw });

  // line 5 — the S flattens into the attempt's own push; each turn's push only scales inside a capped band
  const toLine = tl.channel('toLine', 0);
  const lineLbl = tl.channel('lineLbl', 0);
  const bars = tl.channel('bars', 0);
  const scale = tl.channel('scale', 0);
  const band = tl.channel('band', 0);
  const capped = tl.channel('capped', 0);
  const lock = tl.channel('lock', 0);
  tl.tween(bits, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(turns, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(toLine, 1, { at: voice.at(5) - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(band, 1, { at: voice.at(5) + 0.5, dur: 0.8, ease: ease.draw });
  tl.tween(lineLbl, 1, { at: voice.on(5, "verifier's") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bars, 1, { at: voice.on(5, "verifier's"), dur: 0.9, ease: ease.move });
  tl.tween(scale, 1, { at: voice.on(5, 'scales') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(capped, 1, { at: voice.on(5, 'capped') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(capped, 0, { at: voice.on(5, 'capped') + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(5, 'never') - 0.1, dur: 0.6, ease: ease.pop });

  // line 6 — at most ten percent: more if its credit beats the attempt's average, less if not
  const pct = tl.channel('pct', 0);
  const more = tl.channel('more', 0);
  const less = tl.channel('less', 0);
  tl.tween(pct, 1, { at: voice.on(6, 'at most') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(pct, 0, { at: voice.on(6, 'percent') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(more, 1, { at: voice.on(6, 'more') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(less, 1, { at: voice.on(6, 'less') - 0.1, dur: 0.7, ease: ease.move });

  // line 7 — take parts out: the ruler; without the starting belief, 89.1 falls to 78.9
  const lineOut = tl.channel('lineOut', 0);
  const ruler = tl.channel('ruler', 0);
  const full = tl.channel('full', 0);
  const drops = DROPS.map((_, i) => tl.channel(`drop${i}`, 0));
  const most = tl.channel('most', 0);
  const fullName = tl.channel('fullName', 0);
  const dropName = tl.channel('dropName', 0);
  tl.tween(lineOut, 1, { at: voice.at(7) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  const tray = tl.channel('tray', 0);
  tl.tween(tray, 1, { at: voice.at(7) + 0.3, dur: 0.9, ease: ease.enter });
  tl.tween(fullName, 1, { at: voice.on(7, 'parts') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dropName, 1, { at: voice.on(7, 'starting') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(full, 1, { at: voice.on(7, 'eighty-nine') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(drops[0], 1, { at: voice.on(7, 'seventy-eight') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(most, 1, { at: voice.on(7, 'hurt') - 0.1, dur: 0.5, ease: ease.enter });

  // line 8 — the other three removals, each hurting less; the belief's memory isn't the biggest piece
  const least = tl.channel('least', 0);
  const memory = tl.channel('memory', 0);
  tl.tween(most, 0.7, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(drops[1], 1, { at: voice.on(8, 'Ignoring') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(drops[2], 1, { at: voice.on(8, 'Scoring') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(memory, 1, { at: voice.on(8, 'hurt') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(drops[3], 1, { at: voice.on(8, 'adding') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(least, 1, { at: voice.on(8, 'least') - 0.1, dur: 0.5, ease: ease.enter });

  // line 9 — the ruler goes; the band returns and closes as the weight is turned down; the paper's four points
  const rulerOut = tl.channel('rulerOut', 0);
  const wO = tl.channel('wO', 0);
  const weight = tl.channel('weight', 0.5);
  const only = tl.channel('only', 0);
  const plot = tl.channel('plot', 0);
  const dots = tl.channel('dots', 0);
  const setting = tl.channel('setting', 0);
  tl.tween(rulerOut, 1, { at: voice.at(9) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(wO, 1, { at: voice.at(9) + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(weight, 0, { at: voice.on(9, 'too') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(weight, 0.5, { at: voice.on(9, 'Yet') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(only, 1, { at: voice.on(9, 'only') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(wO, 0, { at: voice.on(9, 'smaller') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(plot, 1, { at: voice.on(9, 'smaller') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(9, 'smaller') + 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(setting, 1, { at: voice.on(9, 'worse') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, bend, axes, lone, crumble, worse, loneLbl, zs, beadO, bz, glow, steep, push1, rise1, ghost, flat, push2, rise2,
    dull, credit, strike, chain, notCredit, clear, turns, bits, bitsX, toLine, lineLbl, bars, scale, band, capped, lock, pct,
    more, less, lineOut, ruler, tray, full, fullName, dropName, drops, most, least, memory, rulerOut, wO, weight, only, plot,
    dots, setting,
  };
}
const scene = buildScene();

// a few pieces of text per turn, for the per-piece blur
const BITS: number[] = Array.from({ length: 64 }, (_, i) => i);

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const zs = s.get(scene.zs);
  const xz = (z: number) => 640 + z * zs;
  const bend = s.get(scene.bend);
  const toLine = s.get(scene.toLine);
  const lineOut = s.get(scene.lineOut);
  const clear = s.get(scene.clear);
  const glow = s.get(scene.glow);

  // ── the curve: gauge → S → flat line ──
  const zLo = (40 - 640) / zs;
  const zHi = (1240 - 640) / zs;
  const z0 = Math.max(-5, zLo);
  const z1 = Math.min(5, zHi);
  const pts: Pt[] = [];
  for (let i = 0; i < NPTS; i++) {
    const u = i / (NPTS - 1);
    const z = lerp(z0, z1, u);
    const g: Pt = [GX, GBOT - (GBOT - GTOP) * u];
    const c: Pt = [xz(z), yz(z)];
    const f: Pt = [lerp(LINE_X0, LINE_X1, u), LINE_Y];
    const sx = lerp(g[0], c[0], bend);
    const sy = lerp(g[1], c[1], bend);
    pts.push([lerp(sx, f[0], toLine), lerp(sy, f[1], toLine)]);
  }
  const curveD = pathD(pts);
  const curveO = 1 - lineOut;
  const curveCol = toLine > 0.5 ? LAMP : GAUGE;
  const sw = lerp(20, 6, bend);

  // ── the bead ──
  const bz = s.get(scene.bz);
  const beadO = s.get(scene.beadO) * (1 - clear);
  const dull = s.get(scene.dull);
  const moving = clamp(1 - dull) * s.get(scene.rise1);
  const ghost = s.get(scene.ghost) * (1 - clear);

  const push1 = s.get(scene.push1);
  const push2 = s.get(scene.push2);
  const rise1 = s.get(scene.rise1);
  const rise2 = s.get(scene.rise2);
  const credit = s.get(scene.credit);
  const strike = s.get(scene.strike);
  const pushO = 1 - clear;
  const yM0 = yz(Z_MID);
  const yM1 = yz(Z_MID + DZ);
  const yT0 = yz(Z_TOP);
  const yT1 = yz(Z_TOP + DZ);
  const bxM = xz(Z_MID + DZ) + 34;
  const axesO = s.get(scene.axes) * (1 - toLine) * (1 - lineOut);

  // ── three turns scored alone (line 0) ──
  const lone = s.get(scene.lone);
  const crumble = s.get(scene.crumble);
  const loneEls = [];
  if (lone > 0.01 && crumble < 0.99) {
    for (let j = 0; j < LONE_X.length; j++) {
      const x = LONE_X[j];
      const a = clamp(lone * 3 - j * 0.6);
      if (a <= 0) continue;
      const pieces = [];
      for (let q = 0; q < 4; q++) {
        const fall = clamp(crumble * 1.5 - q * 0.12 - j * 0.08);
        const h = LONE_H / 4;
        const y = LONE_Y - 20 - (q + 1) * h + fall * fall * 140;
        pieces.push(
          <rect key={q} x={x - 9 + fall * (q % 2 ? 16 : -14)} y={y} width={18} height={h - 3} rx={3} fill={INK} opacity={0.9 * (1 - fall)} transform={`rotate(${fall * (q % 2 ? 40 : -35)} ${x} ${y + h / 2})`} />,
        );
      }
      loneEls.push(
        <g key={j} opacity={a}>
          {pieces}
          <Bead id={ID} x={x} y={LONE_Y} r={14} o={1} alpha={1 - crumble * 0.6} />
        </g>,
      );
    }
  }

  // ── the chain of beads along the curve ──
  const chain = s.get(scene.chain);
  const turns = s.get(scene.turns);
  const chainEls = [];
  if (chain > 0.01 && lineOut < 0.99) {
    for (let k = 0; k <= TURNS; k++) {
      const p = clamp(chain * (TURNS + 4) - k * 1.0);
      if (p <= 0) continue;
      const z = ZK[k];
      // in line 5 the beads drop to the baseline, one per turn
      const tx = k === 0 ? xz(z) : barX(k - 1);
      const x = lerp(xz(z), tx, toLine);
      const y = lerp(yz(z), BASE, toLine);
      const c = k === 0 ? 0 : CREDIT[k - 1];
      const strength = clamp(0.3 + Math.sqrt(Math.abs(c) / 0.54));
      chainEls.push(
        <Bead
          key={k}
          id={ID}
          x={x}
          y={y}
          r={k === 0 ? 9 : 13}
          o={1}
          alpha={p * (k === 0 ? 1 - toLine : 1) * (1 - lineOut)}
          hot={c > 0 ? strength * (1 - toLine) : 0}
          cold={c < 0 ? strength * (1 - toLine) * 0.8 : 0}
        />,
      );
    }
  }
  // evidence added up turn by turn, under the chain
  const segEls = [];
  if (turns > 0.01) {
    for (let k = 0; k < TURNS; k++) {
      const a = xz(ZK[k]);
      const b = xz(ZK[k + 1]);
      const p = clamp(turns * (TURNS + 3) - k);
      if (p <= 0) continue;
      segEls.push(
        <rect
          key={k}
          x={Math.min(a, b) + 1.5}
          y={BASE - 7}
          width={Math.max(3, Math.abs(b - a) - 3)}
          height={14}
          rx={4}
          fill={EVIDENCE[k] >= 0 ? INK : COLD}
          opacity={p * (k % 2 ? 0.65 : 0.95)}
        />,
      );
    }
  }
  const bits = s.get(scene.bits);
  const bitsX = s.get(scene.bitsX);
  const bx0 = xz(ZK[0]);
  const bx1 = xz(Math.max(...ZK));

  // ── each turn's push and its band ──
  const bars = s.get(scene.bars);
  const scale = s.get(scene.scale);
  const band = s.get(scene.band);
  const lock = s.get(scene.lock);
  const pct = s.get(scene.pct);
  const more = s.get(scene.more);
  const less = s.get(scene.less);
  const capped = s.get(scene.capped);
  const barEls = [];
  if (bars > 0.01 && lineOut < 0.99) {
    for (let k = 0; k < TURNS; k++) {
      const m = lerp(1, PUSH_FACTOR[k], scale);
      const h = PUSH_H * m * clamp(bars * 1.6 - k * 0.05);
      const above = CREDIT[k] > MEAN_CREDIT;
      const tint = above ? more : less;
      barEls.push(
        <g key={k}>
          <rect x={barX(k) - 8} y={BASE - h} width={16} height={Math.max(0, h - 14)} rx={8} fill={LAMP} opacity={0.85} />
          {tint > 0.01 && <rect x={barX(k) - 8} y={BASE - h} width={16} height={Math.max(0, h - 14)} rx={8} fill={above ? ACCENT : COLD} opacity={tint} />}
        </g>,
      );
    }
  }
  const bandW = (LINE_X1 - LINE_X0 + 40) * band;
  const bandC = (LINE_X0 + LINE_X1) / 2;

  // ── the ruler ──
  const ruler = s.get(scene.ruler);
  const rulerOut = s.get(scene.rulerOut);
  const full = s.get(scene.full);
  const most = s.get(scene.most);
  const least = s.get(scene.least);
  const memory = s.get(scene.memory);
  const rTop = lerp(RBOT, RT, ruler);
  const rO = ruler * (1 - rulerOut);
  const rDrop = rulerOut * 120;

  // ── the weight, and the paper's four points ──
  const wO = s.get(scene.wO);
  const weight = s.get(scene.weight);
  const wBand = BAND_H * (weight / 0.5);
  const plot = s.get(scene.plot);
  const dots = s.get(scene.dots);

  return (
    <g>
      <Defs id={ID} />

      {/* axes of the S: belief up the side (where climbs are measured), evidence along the bottom */}
      <g opacity={axesO}>
        <line x1={60} y1={BASE} x2={1220} y2={BASE} stroke={SLATE} strokeOpacity={0.35} strokeWidth={1.5} />
        <line x1={AX} y1={BASE} x2={AX} y2={ST - 14} stroke={GAUGE} strokeOpacity={0.5} strokeWidth={2} />
        <Label x={AX} y={ST - 32} size={28} color={GAUGE}>
          belief
        </Label>
        <Label x={86} y={BASE + 40} size={24} anchor="start" color={DIM} weight={500}>
          evidence added up →
        </Label>
      </g>

      {/* the curve */}
      {curveO > 0.01 && (
        <g opacity={curveO * (toLine > 0 ? lerp(1, 0.9, toLine) : 1)}>
          <path d={curveD} fill="none" stroke={curveCol} strokeOpacity={0.18 + 0.25 * glow} strokeWidth={sw + 16 + 10 * glow} strokeLinecap="round" strokeLinejoin="round" />
          <path d={curveD} fill="none" stroke={curveCol} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <path d={curveD} fill="none" stroke={toLine > 0.5 ? '#fff4d6' : GAUGE_HI} strokeOpacity={0.7} strokeWidth={Math.max(1.5, sw * 0.3)} strokeLinecap="round" />
          {bend > 0.99 &&
            [0, 1, 2].map((j) => {
              const u = (life * 9 + j / 3) % 1;
              const p = pts[Math.min(NPTS - 1, Math.floor(u * NPTS))];
              return <circle key={j} cx={p[0]} cy={p[1]} r={7} fill="#ffffff" opacity={0.5 * Math.sin(u * Math.PI)} />;
            })}
        </g>
      )}

      {/* the shortcut: three turns, each scored by its gap alone */}
      {loneEls}
      <Label x={LONE_X[1]} y={LONE_Y - LONE_H - 46} size={28} weight={700} o={s.get(scene.loneLbl)}>
        gap alone
      </Label>
      <Label x={LONE_X[1]} y={LONE_Y - LONE_H - 12} size={28} weight={700} color={BAD} o={s.get(scene.worse)}>
        did worse
      </Label>

      {/* the two bits of evidence and the two climbs, measured on the belief axis */}
      <g opacity={pushO}>
        {push1 > 0.01 && <line x1={xz(Z_MID)} y1={BASE} x2={xz(Z_MID) + DZ * zs * push1} y2={BASE} stroke={INK} strokeWidth={10} strokeLinecap="round" />}
        <Label x={xz(Z_MID + DZ / 2)} y={BASE + 40} size={26} color={INK} o={push1}>
          evidence
        </Label>
        {push2 > 0.01 && <line x1={xz(Z_TOP)} y1={BASE} x2={xz(Z_TOP) + DZ * zs * push2} y2={BASE} stroke={INK} strokeWidth={10} strokeLinecap="round" />}
        <Label x={xz(Z_TOP + DZ / 2)} y={BASE + 40} size={26} color={INK} o={push2}>
          same evidence
        </Label>
        <Strike x0={xz(Z_MID) - 10} y0={BASE + 14} x1={xz(Z_MID + DZ) + 10} y1={BASE - 14} u={strike} />
        <Strike x0={xz(Z_TOP) - 10} y0={BASE + 14} x1={xz(Z_TOP + DZ) + 10} y1={BASE - 14} u={strike} />
        {rise1 > 0.01 && (
          <g opacity={rise1}>
            <line x1={AX} y1={yM0} x2={xz(Z_MID)} y2={yM0} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" />
            <line x1={AX} y1={lerp(yM0, yM1, rise1)} x2={xz(Z_MID + DZ * rise1)} y2={lerp(yM0, yM1, rise1)} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" />
            <Bracket x={AX + 16} y0={yM0} y1={lerp(yM0, yM1, rise1)} side={-1} color={credit > 0.01 ? ACCENT : INK} />
          </g>
        )}
        {rise2 > 0.01 && (
          <g opacity={rise2}>
            <line x1={AX} y1={yT0} x2={xz(Z_TOP)} y2={yT0} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" />
            <line x1={AX} y1={lerp(yT0, yT1, rise2)} x2={xz(Z_TOP + DZ * rise2)} y2={lerp(yT0, yT1, rise2)} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" />
            <Bracket x={AX + 16} y0={yT0} y1={lerp(yT0, yT1, rise2) - 1} side={-1} color={credit > 0.01 ? ACCENT : INK} />
          </g>
        )}
        <Label x={AX + 34} y={(yM0 + yM1) / 2 + 10} size={30} anchor="start" weight={700} color={ACCENT} o={credit}>
          big credit
        </Label>
        <Label x={AX + 34} y={yT0 + 30} size={26} anchor="start" weight={700} color={ACCENT} o={credit}>
          tiny credit
        </Label>
      </g>
      <Label x={bxM + 16} y={(yM0 + yM1) / 2 - 4} size={26} anchor="start" o={s.get(scene.steep)}>
        steep middle:
      </Label>
      <Label x={bxM + 16} y={(yM0 + yM1) / 2 + 28} size={26} anchor="start" color={DIM} o={s.get(scene.steep)}>
        open outcome
      </Label>
      <Label x={xz(Z_TOP + DZ / 2) - 20} y={yT0 - 44} size={26} o={s.get(scene.flat)}>
        flat top: nearly maxed out
      </Label>
      <Label x={420} y={190} size={34} weight={700} o={s.get(scene.notCredit)}>
        a gap is not credit
      </Label>

      {/* the bead (and where it was) */}
      <Bead id={ID} x={xz(Z_MID + DZ)} y={yM1} r={22} o={1} alpha={ghost * 0.45} />
      <Bead id={ID} x={xz(bz)} y={yz(bz)} r={22} o={1} alpha={beadO * (1 - 0.5 * dull)} hot={moving * 0.9} />

      {chainEls}
      {segEls}
      {bits > 0.01 && (
        <g opacity={bits}>
          {BITS.map((i) => {
            const x = lerp(bx0, bx1, (i + 0.5) / BITS.length);
            return <line key={i} x1={x} y1={BASE - 30} x2={x} y2={BASE - 20} stroke={DIM} strokeWidth={2} />;
          })}
          <Strike x0={bx0 - 10} y0={BASE - 25} x1={bx1 + 10} y1={BASE - 25} u={bitsX} />
        </g>
      )}
      <Label x={bx0 - 24} y={BASE - 50} size={26} anchor="end" o={turns}>
        added up turn by turn
      </Label>
      <Label x={bx0 - 24} y={BASE - 18} size={24} anchor="end" color={DIM} o={bits}>
        not piece by piece
      </Label>

      {/* the band around the attempt's own push: 90% to 110% */}
      {band > 0.01 && lineOut < 0.99 && (
        <g opacity={1 - lineOut}>
          <rect x={bandC - bandW / 2} y={LINE_Y - BAND_H} width={bandW} height={BAND_H * 2} rx={BAND_H} fill={LAMP} opacity={0.12 + 0.2 * capped} />
          <rect x={bandC - bandW / 2} y={LINE_Y - BAND_H} width={bandW} height={BAND_H * 2} rx={BAND_H} fill="none" stroke={LAMP} strokeOpacity={0.8} strokeWidth={1.5 + 2 * capped} />
        </g>
      )}
      {barEls}
      <g opacity={(1 - lineOut) * toLine}>
        {Array.from({ length: TURNS }, (_, k) => (
          <Bead key={k} id={ID} x={barX(k)} y={BASE} r={13} o={1} alpha={0} />
        ))}
      </g>
      <g opacity={s.get(scene.lineLbl) * (1 - lineOut)}>
        <Label x={LINE_X0 - 24} y={LINE_Y + 2} size={26} anchor="end" color={LAMP} weight={700}>
          attempt's own push
        </Label>
        <Label x={LINE_X0 - 24} y={LINE_Y + 32} size={26} anchor="end" color={LAMP}>
          = 100%
        </Label>
        <Label x={LINE_X0 - 24} y={BASE - 70} size={26} anchor="end" color={INK}>
          each turn's push
        </Label>
      </g>
      <g opacity={band * (1 - lineOut)} transform={`translate(${LINE_X1 + 40} ${LINE_Y}) scale(${1 + 0.18 * pct}) translate(${-(LINE_X1 + 40)} ${-LINE_Y})`}>
        <Label x={LINE_X1 + 40} y={LINE_Y - BAND_H + 4} size={24} anchor="start" color={LAMP} weight={700}>
          110%
        </Label>
        <Label x={LINE_X1 + 40} y={LINE_Y + BAND_H + 16} size={24} anchor="start" color={LAMP} weight={700}>
          90%
        </Label>
      </g>
      {/* the sign of the push is locked: up stays up */}
      {lock > 0.01 && (
        <g opacity={lock * (1 - lineOut)}>
          <line x1={ARROW_X} y1={BASE - 6} x2={ARROW_X} y2={LINE_Y + 18} stroke={LAMP} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${ARROW_X - 14},${LINE_Y + 28} L${ARROW_X},${LINE_Y + 6} L${ARROW_X + 14},${LINE_Y + 28} Z`} fill={LAMP} />
          <g transform={`translate(${ARROW_X} ${(BASE + LINE_Y) / 2 + 10})`}>
            <rect x={-17} y={-8} width={34} height={26} rx={5} fill="#2a2416" stroke={LAMP} strokeWidth={2.5} />
            <path d="M-9,-8 L-9,-17 A9,9 0 0 1 9,-17 L9,-8" fill="none" stroke={LAMP} strokeWidth={3.5} />
          </g>
          <Label x={ARROW_X} y={BASE + 36} size={26} weight={700} color={LAMP}>
            sign locked
          </Label>
        </g>
      )}
      <g opacity={more * (1 - lineOut)}>
        <Label x={barX(COOL)} y={LINE_Y - BAND_H - 18} size={24} weight={700} color={ACCENT}>
          cool tomato
        </Label>
      </g>
      <Example x={bandC} y={BASE + 36} o={scale * (1 - lineOut)} text="bar heights: an example" />

      {/* the ruler of success, and what each removed piece cost */}
      {rO > 0.01 && (
        <g opacity={rO} transform={`translate(0 ${rDrop})`}>
          <line x1={RX} y1={RBOT} x2={RX} y2={rTop} stroke={INK} strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" />
          <circle cx={RX} cy={lerp(RBOT, rTop, (life * 7) % 1)} r={5} fill="#ffffff" opacity={0.45 * Math.sin(((life * 7) % 1) * Math.PI)} />
          <path d={`M${RX - 10},${RBOT + 6} l7,-6 l6,6 l7,-6`} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
          {Array.from({ length: R_HI - R_LO + 1 }, (_, j) => R_LO + j).map((v) =>
            ry(v) >= rTop - 0.5 ? <line key={v} x1={RX - (v % 2 ? 9 : 18)} y1={ry(v)} x2={RX + (v % 2 ? 9 : 18)} y2={ry(v)} stroke={INK} strokeOpacity={v % 2 ? 0.3 : 0.55} strokeWidth={2} /> : null,
          )}
          <Label x={RX} y={RT - 40} size={26} color={DIM} weight={600}>
            household success, %
          </Label>
          {/* the full method */}
          <g opacity={s.get(scene.fullName)}>
            <line x1={RX - 36} y1={ry(FULL)} x2={RX + 36} y2={ry(FULL)} stroke={ACCENT} strokeWidth={6} strokeLinecap="round" />
            <circle cx={RX} cy={ry(FULL)} r={26 + 4 * Math.sin(life * Math.PI * 2 * 18)} fill={`url(#${ID}-glow)`} />
            <Label x={RX - 54} y={ry(FULL) + 10} size={28} anchor="end">
              full method
            </Label>
          </g>
          <Label x={RX + 54} y={ry(FULL) + 18} size={52} anchor="start" weight={800} color={ACCENT} o={full}>
            89.1
          </Label>
          {/* the method's parts; the one named next glows, and each is pulled out as its removal lands */}
          {PARTS.map((name, i) => {
            const tIn = clamp(s.get(scene.tray) * 1.6 - i * 0.2);
            const pulled = clamp(s.get(scene.drops[i]) * 1.8);
            const o = tIn * (1 - pulled);
            if (o <= 0.01) return null;
            const named = i === 0 ? s.get(scene.dropName) : 0;
            const y = TRAY_Y0 + i * TRAY_DY;
            return (
              <g key={name} opacity={o} transform={`translate(${pulled * 70} 0)`}>
                <rect x={TRAY_X - 120} y={y - 18} width={240} height={36} rx={18} fill={ACCENT} fillOpacity={0.14 + 0.2 * named} stroke={ACCENT} strokeOpacity={0.55 + 0.45 * named} strokeWidth={1.5 + named} />
                <Label x={TRAY_X} y={y + 7} size={20} color={INK} weight={600}>
                  {name}
                </Label>
              </g>
            );
          })}
          {DROPS.map((d, i) => {
            const p = s.get(scene.drops[i]);
            if (p <= 0.01) return null;
            const y = lerp(ry(FULL), ry(d.v), p);
            const hi = i === 0 ? most : i === 3 ? least : i === 2 ? memory : 0;
            const col = i === 2 && memory > 0.5 ? LAMP : BAD;
            return (
              <g key={d.name} opacity={clamp(p * 3)}>
                {hi > 0.01 && <circle cx={RX} cy={y} r={30} fill={`url(#${ID}-glow)`} opacity={hi} />}
                <line x1={RX - 28} y1={y} x2={RX + 28} y2={y} stroke={col} strokeWidth={5} strokeLinecap="round" />
                <Label x={RX - 54} y={y + 9} size={26} anchor="end" color={INK} o={clamp(p * 2 - 1)}>
                  {d.name}
                </Label>
                <Label x={RX + 54} y={y + 11} size={32} anchor="start" weight={700} color={col} o={clamp(p * 2 - 1)}>
                  {d.text}
                </Label>
              </g>
            );
          })}
          <Label x={RX + 150} y={ry(78.9) + 10} size={24} anchor="start" color={BAD} o={most}>
            hurt most
          </Label>
          <Label x={RX + 150} y={ry(85.9) + 10} size={24} anchor="start" color={BAD} o={least}>
            hurt least
          </Label>
          <g opacity={memory}>
            <Label x={RX + 150} y={ry(82.8) - 2} size={22} anchor="start" color={LAMP} weight={600}>
              the belief's memory of earlier turns:
            </Label>
            <Label x={RX + 150} y={ry(82.8) + 26} size={22} anchor="start" color={LAMP} weight={600}>
              not the biggest piece
            </Label>
          </g>
        </g>
      )}

      {/* the weight: turned down, the band closes into the plain line */}
      {wO > 0.01 && (
        <g opacity={wO}>
          <rect x={W_X0 - 10} y={W_LINE_Y - wBand} width={W_X1 - W_X0 + 20} height={Math.max(2, wBand * 2)} rx={Math.max(1, wBand)} fill={LAMP} opacity={0.14} />
          <rect x={W_X0 - 10} y={W_LINE_Y - wBand} width={W_X1 - W_X0 + 20} height={Math.max(2, wBand * 2)} rx={Math.max(1, wBand)} fill="none" stroke={LAMP} strokeOpacity={0.85} strokeWidth={1.5} />
          <line x1={W_X0} y1={W_LINE_Y} x2={W_X1} y2={W_LINE_Y} stroke={LAMP} strokeWidth={4} strokeLinecap="round" />
          <Label x={W_X0 - 28} y={W_LINE_Y + 9} size={26} anchor="end" color={LAMP}>
            attempt's push
          </Label>
          <g opacity={clamp((weight - 0.4) / 0.1)}>
            <Label x={W_X1 + 26} y={W_LINE_Y - BAND_H + 6} size={22} anchor="start" color={LAMP} weight={700}>
              110%
            </Label>
            <Label x={W_X1 + 26} y={W_LINE_Y + BAND_H + 14} size={22} anchor="start" color={LAMP} weight={700}>
              90%
            </Label>
          </g>
          <Label x={(W_X0 + W_X1) / 2} y={W_LINE_Y + 56} size={28} weight={700} o={clamp(1 - weight / 0.06)}>
            weight 0 = plain GRPO
          </Label>
          {/* the knob */}
          <path d={`M${KX + Math.sin(kAng(0)) * (KR + 12)},${KY - Math.cos(kAng(0)) * (KR + 12)} A${KR + 12},${KR + 12} 0 0 1 ${KX + Math.sin(kAng(0.5)) * (KR + 12)},${KY - Math.cos(kAng(0.5)) * (KR + 12)}`} fill="none" stroke={LAMP} strokeOpacity={0.5} strokeWidth={3} />
          <circle cx={KX} cy={KY} r={KR} fill="#161b26" stroke={LAMP} strokeWidth={3} />
          <circle cx={KX} cy={KY} r={KR + 26} fill={`url(#${ID}-wglow)`} opacity={0.6} />
          <line x1={KX} y1={KY} x2={KX + Math.sin(kAng(weight)) * (KR - 10)} y2={KY - Math.cos(kAng(weight)) * (KR - 10)} stroke={LAMP} strokeWidth={5} strokeLinecap="round" />
          <Label x={KX + Math.sin(kAng(0)) * (KR + 34)} y={KY - Math.cos(kAng(0)) * (KR + 34) + 8} size={22} color={DIM} weight={600}>
            0
          </Label>
          <Label x={KX + Math.sin(kAng(0.5)) * (KR + 34) + 6} y={KY - Math.cos(kAng(0.5)) * (KR + 34) + 4} size={22} color={DIM} weight={600}>
            0.5
          </Label>
          <Label x={KX} y={KY + KR + 44} size={28} weight={700} color={LAMP}>
            weight
          </Label>
        </g>
      )}
      <Label x={640} y={104} size={34} weight={700} o={s.get(scene.only)}>
        only this weight: consistent effect
      </Label>

      {/* the paper's sweep of the weight: four points, no line through them */}
      {plot > 0.01 && (
        <g opacity={plot}>
          <line x1={P_X0 - 60} y1={P_BOT} x2={P_X0 + 3 * P_DX + 60} y2={P_BOT} stroke={SLATE} strokeOpacity={0.6} strokeWidth={1.5} />
          <line x1={P_X0 - 60} y1={P_BOT} x2={P_X0 - 60} y2={P_TOP - 10} stroke={SLATE} strokeOpacity={0.6} strokeWidth={1.5} />
          {[82, 86, 90].map((v) => (
            <g key={v}>
              <line x1={P_X0 - 66} y1={py(v)} x2={P_X0 - 60} y2={py(v)} stroke={SLATE} strokeWidth={1.5} />
              <Label x={P_X0 - 74} y={py(v) + 7} size={20} anchor="end" color={DIM} weight={500}>
                {v}
              </Label>
            </g>
          ))}
          <Label x={P_X0 - 60} y={P_TOP - 26} size={24} anchor="start" color={DIM} weight={600}>
            household success, %
          </Label>
          <Label x={P_X0 + 1.5 * P_DX} y={P_BOT + 62} size={24} color={DIM} weight={600}>
            weight on the nudge
          </Label>
          <line x1={P_X0 - 60} y1={py(89.1)} x2={P_X0 + 3 * P_DX} y2={py(89.1)} stroke={ACCENT} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="5 7" />
          {SWEEP.map((d, i) => {
            const a = clamp(dots * 5 - i * 1.2);
            const x = P_X0 + i * P_DX;
            const top = i === 3;
            return (
              <g key={d.w}>
                <Label x={x} y={P_BOT + 30} size={22} color={INK} weight={600}>
                  {d.w}
                </Label>
                {a > 0.01 && (
                  <g opacity={a}>
                    {top && <circle cx={x} cy={py(d.v)} r={34} fill={`url(#${ID}-glow)`} />}
                    <circle cx={x} cy={py(d.v)} r={(top ? 13 : 11) * (0.6 + 0.4 * a)} fill={top ? ACCENT : SLATE} stroke="#0b0d12" strokeWidth={2} />
                    <Label x={x + 20} y={py(d.v) + 7} size={22} anchor="start" color={top ? ACCENT : INK} weight={700}>
                      {d.v.toFixed(1)}
                    </Label>
                  </g>
                )}
              </g>
            );
          })}
          <Label x={P_X0 + 3 * P_DX + 20} y={py(89.1) - 22} size={26} anchor="start" weight={700} color={ACCENT} o={s.get(scene.setting)}>
            authors' setting
          </Label>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
