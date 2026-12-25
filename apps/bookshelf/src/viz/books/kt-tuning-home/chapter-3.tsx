// Tuning at Home, chapter 3: one crate of weights rides a belt. FP8 strips of 8 cells are stopped at a BF16-only gate,
// widened to 16 cells by the conversion script, then fork into a full-fidelity BF16 lane and an INT8 lane that squeezes
// them back to 8 cells while the model loads.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ADAPTER_LIT,
  BGHEX,
  CPU_LIT,
  CastDefs,
  Glow,
  INK,
  Label,
  RIGHT,
  SOFT,
  Sliver,
  StageLight,
  TROUBLE,
  WEIGHT,
  WEIGHT_LIT,
  bump,
  clamp01,
  hash,
  lerp,
  mix,
  mono,
  smooth,
  vis,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-tuning-home-3';

const ROWS = 5;
const BELT_Y = 470;
const GATE_X = 920;
const CAST_X = 430;
const K0 = 1.3;
const BITS: number[][] = Array.from({ length: ROWS * 2 }, (_, s) => Array.from({ length: 16 }, (_, j) => (hash(s * 97 + j * 13 + 5) > 0.48 ? 1 : 0)));

// the fork
const JX = 560;
const JY = 330;
const LANE_UP = [
  [JX, JY],
  [690, 196],
  [900, 196],
];
const LANE_DN = [
  [JX, JY],
  [690, 420],
  [900, 420],
];
const GRID_UP = { x: 920, y: 116, w: 260, h: 160 };
const GRID_DN = { x: 920, y: 340, w: 260, h: 160 };

/** a point a fraction t along a polyline */
function along(pts: number[][], t: number): [number, number] {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let want = clamp01(t) * total;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i] || i === seg.length - 1) {
      const u = seg[i] ? want / seg[i] : 0;
      return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
    }
    want -= seg[i];
  }
  return [pts[0][0], pts[0][1]];
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, at: number, dur: number, e = ease.enter, to = 1) => {
    const c = tl.channel(name, 0);
    tl.tween(c, to, { at, dur, ease: e });
    return c;
  };
  const cx = tl.channel('cx', -200);
  const by = tl.channel('by', BELT_Y - 8);
  const k = tl.channel('k', K0);
  const cells = tl.channel('cells', 8); // cells per weight
  const fmt = tl.channel('fmt', 0); // 0 FP8, 1 BF16, 2 INT8

  // L0: the crate arrives; 8 bits a weight
  tl.tween(cx, CAST_X, { at: 0, dur: 2.2, ease: ease.move });
  const belt = ch('belt', 0, 0.6);
  const journey = ch('journey', voice.on(0, 'journey') - 0.1, 1.0, ease.linear);
  const bits8 = ch('bits8', voice.on(0, 'eight bit') - 0.1, 0.6);
  const released = ch('released', voice.on(0, 'leaves') - 0.1, 0.5, ease.pop);

  // L1: the gate
  const out0 = ch('out0', voice.at(1), 0.5);
  const gate = ch('gate', voice.on(1, 'strict') - 0.2, 0.7, ease.move);
  const sixteen = ch('sixteen', voice.on(1, 'sixteen') - 0.1, 0.5);
  const bumpX = GATE_X - 14 - crateGeo(0, 0, K0, 8).w / 2;
  tl.tween(cx, bumpX, { at: voice.on(1, 'Eight bit') - 0.4, dur: voice.on(1, 'stopped') - voice.on(1, 'Eight bit') + 0.4, ease: ease.move });
  tl.tween(cx, bumpX - 26, { at: voice.on(1, 'stopped'), dur: 0.35, ease: ease.enter });
  const stopped = ch('stopped', voice.on(1, 'stopped') - 0.05, 0.4, ease.pop);

  // L2: back to the cast station; widen; scale each block
  const out1 = ch('out1', voice.at(2), 0.5);
  tl.tween(cx, CAST_X, { at: voice.at(2), dur: 1.3, ease: ease.move });
  const station = ch('station', voice.on(2, 'conversion') - 0.15, 0.7, ease.move);
  tl.tween(cells, 16, { at: voice.on(2, 'widens') - 0.1, dur: 2.4, ease: ease.move });
  tl.set(fmt, 1, voice.on(2, 'sixteen'));
  const scaleP = ch('scaleP', voice.on(2, 'scaling') - 0.1, 1.3, ease.linear);
  const bigger = ch('bigger', voice.on(2, 'Bigger') - 0.1, 0.5);
  const rounding = ch('rounding', voice.on(2, 'same values') - 0.1, 0.5);

  // L3: through the gate; the fork
  const out2 = ch('out2', voice.at(3), 0.5);
  const gateOpen = ch('gateOpen', voice.at(3), 0.6, ease.move);
  tl.tween(cx, 290, { at: voice.at(3) + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(by, JY, { at: voice.at(3) + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(k, 0.6, { at: voice.at(3) + 0.2, dur: 1.4, ease: ease.move });
  const fork = ch('fork', voice.on(3, 'forks') - 0.1, 1.0, ease.draw);
  const up = ch('up', voice.on(3, 'sixteen') - 0.1, 0.5);
  const flowUp = ch('flowUp', voice.on(3, 'sixteen'), voice.end(3) - voice.on(3, 'sixteen') + 1.0, ease.linear);
  const dn = ch('dn', voice.on(3, 'eight bit') - 0.1, 0.5);
  const flowDn = ch('flowDn', voice.on(3, 'eight bit'), voice.end(3) - voice.on(3, 'eight bit') + 1.0, ease.linear);
  const thru = ch('thru', voice.on(3, 'integer') - 0.1, 1.0, ease.linear);

  // L4: one BF16 copy on disk; INT8 made in memory while loading
  const out3 = ch('out3', voice.at(4), 0.6);
  tl.tween(cx, 290, { at: voice.at(4), dur: 1.2, ease: ease.move });
  tl.tween(by, 340, { at: voice.at(4), dur: 1.2, ease: ease.move });
  tl.tween(k, 0.85, { at: voice.at(4), dur: 1.2, ease: ease.move });
  const disk = ch('disk', voice.at(4), 0.8, ease.move);
  const mem = ch('mem', voice.on(4, 'quantizes') - 0.3, 0.7, ease.move);
  const load = ch('load', voice.on(4, 'quantizes'), voice.after(4, 'loads') - voice.on(4, 'quantizes') + 0.2, ease.move);
  const oneCopy = ch('oneCopy', voice.on(4, 'one sixteen') - 0.1, 0.5);
  const onlyMem = ch('onlyMem', voice.on(4, 'only in memory') - 0.1, 0.5);

  // L5: the rule file's backend line; the filename
  const out4 = ch('out4', voice.at(5), 0.6);
  const ruleFile = ch('ruleFile', voice.at(5), 1.0, ease.move);
  const backendLine = ch('backendLine', voice.on(5, 'backend line') - 0.1, 0.5);
  // the switch flips to AMXBF16 and back, and the loaded copy follows it
  const sw = tl.channel('sw', 0);
  const flipAt = voice.on(5, 'backend line') + 0.3;
  tl.tween(sw, 1, { at: flipAt, dur: 0.5, ease: ease.move });
  tl.tween(sw, 0, { at: flipAt + 2.2, dur: 0.5, ease: ease.move });
  const fname = ch('fname', voice.on(5, 'filename') - 0.1, 0.6, ease.move);
  const c1 = ch('c1', voice.on(5, 'model') - 0.1, 0.4);
  const c2 = ch('c2', voice.on(5, 'purpose') - 0.1, 0.4);
  const c3 = ch('c3', voice.on(5, 'processor') - 0.1, 0.4);
  const c4 = ch('c4', voice.on(5, 'how many') - 0.1, 0.4);

  // L6: the whole ritual, three stops
  const out5 = ch('out5', voice.at(6), 0.6);
  const ritual = ch('ritual', voice.at(6) + 0.1, 1.0, ease.move);
  const ride = tl.channel('ride', 0); // 0 start, 1 stop one, 2 stop two, 3 stop three
  tl.tween(ride, 1, { at: voice.on(6, 'cast') - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(ride, 2, { at: voice.on(6, 'pick') - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(ride, 3, { at: voice.on(6, 'loader') - 0.6, dur: 0.6, ease: ease.move });
  const s1 = ch('s1', voice.on(6, 'cast') - 0.1, 0.5);
  const w1 = ch('w1', voice.on(6, 'cast'), 1.2, ease.move);
  const s2 = ch('s2', voice.on(6, 'pick') - 0.1, 0.5);
  const s3 = ch('s3', voice.on(6, 'loader') - 0.1, 0.5);
  const q3 = ch('q3', voice.on(6, 'shrinking') - 0.2, 1.0, ease.move);

  // L7: staged
  const out6 = ch('out6', voice.at(7), 0.6);
  const park = ch('park', voice.at(7), 1.2, ease.move);
  const staged = ch('staged', voice.on(7, 'staged') - 0.1, 0.5);
  const waiting = ch('waiting', voice.on(7, 'adapters') - 0.1, 0.7, ease.move);

  return {
    tl, life, cx, by, k, cells, fmt, belt, journey, bits8, released, out0, gate, sixteen, stopped, out1, station, scaleP, bigger,
    rounding, out2, gateOpen, fork, up, flowUp, dn, flowDn, thru, out3, disk, mem, load, oneCopy, onlyMem, out4, ruleFile,
    backendLine, sw, fname, c1, c2, c3, c4, out5, ritual, ride, s1, w1, s2, s3, q3, out6, park, staged, waiting,
  };
}
const scene = buildScene();

interface CrateGeo {
  x: number;
  y: number;
  w: number;
  h: number;
  cw: number;
  ch: number;
  pad: number;
  gap: number;
  rowGap: number;
}
function crateGeo(cx: number, by: number, k: number, n: number): CrateGeo {
  const cw = 16 * k;
  const ch = 24 * k;
  const pad = 16 * k;
  const gap = 14 * k;
  const rowGap = 8 * k;
  const w = 2 * n * cw + gap + 2 * pad;
  const h = ROWS * ch + (ROWS - 1) * rowGap + 2 * pad;
  return { x: cx - w / 2, y: by - h, w, h, cw, ch, pad, gap, rowGap };
}

const FMT = ['FP8', 'BF16', 'INT8'];
const FMT_COL = ['#f0a35e', WEIGHT_LIT, CPU_LIT];

function Crate({
  cx,
  by,
  k,
  n,
  fmt,
  opacity = 1,
  flash = () => 0,
  cross = 0,
  light = 0,
  tag = 1,
  mark = 0,
}: {
  cx: number;
  by: number;
  k: number;
  n: number;
  fmt: number;
  opacity?: number;
  flash?: (row: number) => number;
  cross?: number;
  light?: number;
  tag?: number;
  mark?: number;
}) {
  if (opacity <= 0.01) return null;
  const g = crateGeo(cx, by, k, n);
  const cellsEls: ReactNode[] = [];
  const whole = Math.floor(n + 1e-6);
  const frac = n - whole;
  for (let r = 0; r < ROWS; r++) {
    const fl = flash(r);
    for (let s = 0; s < 2; s++) {
      const sx = g.x + g.pad + s * (n * g.cw + g.gap);
      const sy = g.y + g.pad + r * (g.ch + g.rowGap);
      const cnt = Math.ceil(n - 1e-6);
      for (let j = 0; j < cnt; j++) {
        const a = j < whole ? 1 : frac;
        const on = BITS[r * 2 + s][j];
        const fill = on ? mix(WEIGHT_LIT, '#ffffff', 0.15 + 0.6 * fl) : mix('#173250', '#ffffff', 0.25 * fl);
        cellsEls.push(<rect key={`${r}-${s}-${j}`} x={sx + j * g.cw + 1.2 * k} y={sy} width={(g.cw - 2.4 * k) * a} height={g.ch} rx={2 * k} fill={fill} />);
      }
    }
  }
  const tagCol = FMT_COL[Math.round(fmt)] ?? WEIGHT_LIT;
  return (
    <g opacity={opacity}>
      <rect x={g.x + 6 * k} y={g.y + 10 * k} width={g.w} height={g.h} rx={10 * k} fill="#000" opacity={0.4} />
      <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={10 * k} fill="#0f1d30" />
      <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={10 * k} fill={`url(#${UID}-shadeY)`} />
      <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={10 * k} fill="none" stroke={mix(WEIGHT, WEIGHT_LIT, 0.6)} strokeWidth={3} />
      {cellsEls}
      {mark > 0.01 && (
        <rect x={g.x + g.pad - 5 * k} y={g.y + g.pad - 5 * k} width={n * g.cw + 10 * k} height={g.ch + 10 * k} rx={5 * k} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={mark} />
      )}
      {tag > 0.01 && (
        <g opacity={tag}>
          <rect x={g.x} y={g.y - 50 * Math.max(k, 0.7)} width={Math.max(k, 0.7) * 104} height={Math.max(k, 0.7) * 40} rx={8} fill={mix(tagCol, '#0a0e1a', 0.7)} stroke={tagCol} strokeWidth={2.5} />
          <Label x={g.x + Math.max(k, 0.7) * 52} y={g.y - 50 * Math.max(k, 0.7) + Math.max(k, 0.7) * 30} text={FMT[Math.round(fmt)] ?? ''} size={Math.max(22, 30 * k)} color="#ffffff" weight={800} family={mono} halo={false} />
        </g>
      )}
      {light > 0.01 && (
        <g opacity={light}>
          <circle cx={g.x + g.w - 18 * k} cy={g.y - 22 * k} r={30 * k} fill={RIGHT} opacity={0.25} />
          <circle cx={g.x + g.w - 18 * k} cy={g.y - 22 * k} r={11 * k} fill={RIGHT} />
        </g>
      )}
      {cross > 0.01 && (
        <g opacity={cross} stroke={TROUBLE} strokeWidth={10} strokeLinecap="round">
          <line x1={g.x + 20} y1={g.y + 16} x2={g.x + g.w - 20} y2={g.y + g.h - 16} />
          <line x1={g.x + g.w - 20} y1={g.y + 16} x2={g.x + 20} y2={g.y + g.h - 16} />
        </g>
      )}
    </g>
  );
}

/** a small strip of n cells, for the lanes */
function Strip({ x, y, n, cw = 5, h = 14, opacity = 1, color = WEIGHT_LIT }: { x: number; y: number; n: number; cw?: number; h?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const w = n * cw;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 - 3} y={y - h / 2 - 3} width={w + 6} height={h + 6} rx={4} fill={BGHEX} stroke={color} strokeWidth={1.5} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={2} fill={`url(#${UID}-cellPat)`} />
    </g>
  );
}

function TileGrid({ x, y, w, h, lit, pulse = 0, color, opacity = 1 }: { x: number; y: number; w: number; h: number; lit: number; pulse?: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const cols = 6;
  const rows = 4;
  const tw = (w - 16) / cols;
  const th = (h - 16) / rows;
  const tiles: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const on = clamp01(lit * (cols * rows + 4) - i);
      const pz = pulse > 0 && pulse < 1 ? bump(clamp01((pulse * 1.6 - c / cols) * 2.2)) : 0;
      tiles.push(
        <rect key={i} x={x + 8 + c * tw + 2} y={y + 8 + r * th + 2} width={tw - 4} height={th - 4} rx={3} fill={mix('#1b2536', color, 0.25 + 0.6 * on)} stroke={color} strokeOpacity={0.3 + 0.7 * pz} strokeWidth={1 + 2 * pz} />,
      );
    }
  }
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#0d1422" stroke={mix(color, '#ffffff', 0.15)} strokeWidth={2.5} />
      {tiles}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const cx = v(scene.cx);
  const by = v(scene.by);
  const k = v(scene.k);
  const cells = v(scene.cells);
  const fmt = v(scene.fmt);
  const belt = v(scene.belt);
  const bits8 = v(scene.bits8);
  const released = v(scene.released);
  const out0 = v(scene.out0);
  const gate = v(scene.gate);
  const sixteen = v(scene.sixteen);
  const stopped = v(scene.stopped);
  const out1 = v(scene.out1);
  const station = v(scene.station);
  const scaleP = v(scene.scaleP);
  const bigger = v(scene.bigger);
  const rounding = v(scene.rounding);
  const out2 = v(scene.out2);
  const gateOpen = v(scene.gateOpen);
  const fork = v(scene.fork);
  const up = v(scene.up);
  const flowUp = v(scene.flowUp);
  const dn = v(scene.dn);
  const flowDn = v(scene.flowDn);
  const thru = v(scene.thru);
  const out3 = v(scene.out3);
  const disk = v(scene.disk);
  const mem = v(scene.mem);
  const load = v(scene.load);
  const oneCopy = v(scene.oneCopy);
  const onlyMem = v(scene.onlyMem);
  const out4 = v(scene.out4);
  const ruleFile = v(scene.ruleFile);
  const backendLine = v(scene.backendLine);
  const sw = v(scene.sw);
  const fname = v(scene.fname);
  const cc = [v(scene.c1), v(scene.c2), v(scene.c3), v(scene.c4)];
  const out5 = v(scene.out5);
  const ritual = v(scene.ritual);
  const ride = v(scene.ride);
  const s1 = v(scene.s1);
  const w1 = v(scene.w1);
  const s2 = v(scene.s2);
  const s3 = v(scene.s3);
  const q3 = v(scene.q3);
  const out6 = v(scene.out6);
  const park = v(scene.park);
  const staged = v(scene.staged);
  const waiting = v(scene.waiting);

  const back: ReactNode[] = [];
  const els: ReactNode[] = [];

  // ── the long belt (L0–L2), then the fork (L3) ──
  const beltOp = smooth(belt) * (1 - smooth(out2));
  const dash = -(life * 60) % 40;
  if (beltOp > 0.01) {
    back.push(
      <g key="belt" opacity={beltOp}>
        <rect x={50} y={BELT_Y} width={1180} height={16} rx={8} fill="#1a2436" stroke="#46587a" strokeWidth={2} />
        <line x1={58} y1={BELT_Y + 2} x2={1222} y2={BELT_Y + 2} stroke="#8aa0c0" strokeWidth={2} strokeDasharray="14 26" strokeDashoffset={dash} opacity={0.7} />
        {Array.from({ length: 15 }, (_, i) => (
          <g key={i} transform={`translate(${80 + i * 80}, ${BELT_Y + 30}) rotate(${(life * 120) % 360})`}>
            <circle r={11} fill="#121a28" stroke="#46587a" strokeWidth={2} />
            <line x1={-8} y1={0} x2={8} y2={0} stroke="#6f84a6" strokeWidth={2} />
          </g>
        ))}
      </g>,
    );
  }
  // ── the gate (L1, L3) ──
  const gOp = smooth(gate) * (1 - smooth(out1));
  if (gOp > 0.01) {
    const red = stopped > 0 ? 1 : 0;
    const green = smooth(gateOpen);
    const barCol = mix(mix('#c9d4e4', TROUBLE, red * 0.9), RIGHT, green);
    const lift = 70 * green;
    back.push(
      <g key="gate" opacity={gOp}>
        <rect x={GATE_X - 6} y={250} width={12} height={BELT_Y - 250} fill="#56688a" />
        <g transform={`translate(0, ${-lift})`}>
          <rect x={GATE_X - 22} y={300} width={44} height={BELT_Y - 312} rx={6} fill="#0f1726" stroke={barCol} strokeWidth={4} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={GATE_X - 16} y={318 + i * 36} width={32} height={14} fill={barCol} opacity={0.75} />
          ))}
        </g>
        <rect x={GATE_X - 130} y={130} width={260} height={96} rx={14} fill="#111a2a" stroke={mix('#c9d4e4', WEIGHT_LIT, sixteen)} strokeWidth={3} />
        <Label x={GATE_X} y={172} text="BF16 only" size={34} color={INK} weight={800} halo={false} />
        <g opacity={0.35 + 0.65 * sixteen}>
          {Array.from({ length: 16 }, (_, j) => (
            <rect key={j} x={GATE_X - 96 + j * 12} y={188} width={9} height={20} rx={2} fill={BITS[3][j] ? WEIGHT_LIT : '#24405f'} />
          ))}
        </g>
        <Label x={GATE_X} y={110} text="16 bits a weight" size={24} color={WEIGHT_LIT} opacity={sixteen} />
        {sixteen > 0.01 && <Glow uid={UID} kind="glowBlue" x={GATE_X} y={190} r={150} opacity={0.4 * sixteen} />}
      </g>,
    );
  }

  // ── the cast station (L2) ──
  const stOp = vis(station, out2);
  if (stOp > 0.01) {
    const sx0 = CAST_X - 395;
    const sx1 = CAST_X + 395;
    const top = 150;
    back.push(
      <g key="station" opacity={stOp}>
        <path d={`M${sx0},${BELT_Y} V${top + 20} Q${sx0},${top} ${sx0 + 20},${top} H${sx1 - 20} Q${sx1},${top} ${sx1},${top + 20} V${BELT_Y}`} fill="none" stroke="#5d7396" strokeWidth={6} />
        <rect x={sx0 - 10} y={top - 6} width={sx1 - sx0 + 20} height={10} rx={5} fill="#5d7396" />
        <Label x={CAST_X} y={top - 26} text="conversion script" size={30} color={INK} weight={700} />
      </g>,
    );
  }

  // ── the fork (L3) ──
  const fOp = smooth(fork, 0, 0.4) * (1 - smooth(out3));
  if (fOp > 0.01) {
    const len = 520;
    const pathD = (pts: number[][]) => `M${pts.map((p) => p.join(',')).join(' L')}`;
    back.push(
      <g key="fork" opacity={fOp}>
        <line x1={60} y1={JY + 8} x2={JX} y2={JY + 8} stroke="#46587a" strokeWidth={12} strokeLinecap="round" />
        <path d={pathD(LANE_UP)} fill="none" stroke={mix('#46587a', WEIGHT_LIT, up)} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - smooth(fork))} />
        <path d={pathD(LANE_DN)} fill="none" stroke={mix('#46587a', CPU_LIT, dn)} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - smooth(fork))} />
      </g>,
    );
    els.push(<TileGrid key="gUp" {...GRID_UP} lit={smooth(flowUp, 0.1, 0.9)} color={WEIGHT_LIT} opacity={fOp * smooth(fork, 0.5, 1)} />);
    els.push(<TileGrid key="gDn" {...GRID_DN} lit={smooth(flowDn, 0.1, 0.9)} pulse={thru} color={CPU_LIT} opacity={fOp * smooth(fork, 0.5, 1)} />);
    els.push(<Label key="nUp" x={GRID_UP.x + GRID_UP.w / 2} y={GRID_UP.y - 18} text="AMXBF16" size={32} color={WEIGHT_LIT} weight={800} family={mono} opacity={fOp * up} />);
    els.push(<Label key="sUp" x={760} y={170} text="full fidelity" size={26} color={INK} opacity={fOp * up} />);
    els.push(<Label key="nDn" x={GRID_DN.x + GRID_DN.w / 2} y={GRID_DN.y + GRID_DN.h + 40} text="AMXInt8" size={32} color={CPU_LIT} weight={800} family={mono} opacity={fOp * dn} />);
    els.push(<Label key="sDn" x={700} y={470} text="less precision, more speed" size={26} color={INK} opacity={fOp * dn} />);
    // strips flowing down each lane
    const strips = (flow: number, pts: number[][], squeeze: boolean, key: string, col: string) => {
      if (flow <= 0 || flow >= 1.2) return;
      for (let i = 0; i < 6; i++) {
        const t = (flow * 3 + i / 6) % 1;
        const [x, y] = along(pts, t);
        const n = squeeze ? lerp(16, 8, smooth(t, 0.35, 0.65)) : 16;
        els.push(<Strip key={`${key}${i}`} x={x} y={y} n={n} opacity={fOp * smooth(t, 0, 0.1) * (1 - smooth(t, 0.9, 1))} color={col} />);
      }
    };
    strips(flowUp, LANE_UP, false, 'su', WEIGHT_LIT);
    strips(flowDn, LANE_DN, true, 'sd', CPU_LIT);
  }

  // ── disk and memory (L4) ──
  const dOp = smooth(disk) * (1 - smooth(out4));
  if (dOp > 0.01) {
    const dx = 290;
    back.push(
      <g key="disk" opacity={dOp}>
        <ellipse cx={dx} cy={420} rx={250} ry={50} fill="#141d2d" stroke="#5d7396" strokeWidth={3} />
        <rect x={dx - 250} y={344} width={500} height={76} fill="#141d2d" />
        <line x1={dx - 250} y1={344} x2={dx - 250} y2={420} stroke="#5d7396" strokeWidth={3} />
        <line x1={dx + 250} y1={344} x2={dx + 250} y2={420} stroke="#5d7396" strokeWidth={3} />
        <ellipse cx={dx} cy={344} rx={250} ry={50} fill="#1b2638" stroke="#7d93b6" strokeWidth={3} />
        <Label x={dx} y={500} text="on disk" size={30} color={INK} weight={700} />
        <Label x={dx} y={536} text="one BF16 copy" size={26} color={WEIGHT_LIT} opacity={oneCopy} />
      </g>,
    );
  }
  const mOp = smooth(mem) * (1 - smooth(out4));
  const MEM = { x: 700, y: 120, w: 490, h: 320 };
  if (mOp > 0.01) {
    back.push(
      <g key="mem" opacity={mOp}>
        <rect x={MEM.x} y={MEM.y} width={MEM.w} height={MEM.h} rx={18} fill={mix(CPU_LIT, '#0a0e1a', 0.92)} stroke={CPU_LIT} strokeWidth={3} strokeDasharray="12 9" />
        <Label x={MEM.x + MEM.w / 2} y={MEM.y + MEM.h + 50} text="in memory" size={30} color={INK} weight={700} />
        <Label x={MEM.x + MEM.w / 2} y={MEM.y + MEM.h + 86} text="INT8, made while loading" size={26} color={CPU_LIT} opacity={onlyMem} />
      </g>,
    );
  }

  // ── the main crate ──
  // after L4 the main crate stays on disk; the loaded copy becomes the subject
  const mainOp = 1 - smooth(out4);
  const flash = (r: number) => (scaleP > 0 && scaleP < 1 ? bump(clamp01(scaleP * (ROWS + 1) - r)) : 0);
  if (mainOp > 0.01) {
    els.push(
      <Crate
        key="crate"
        cx={cx}
        by={by}
        k={k}
        n={cells}
        fmt={fmt}
        opacity={mainOp}
        flash={flash}
        cross={stopped * (1 - smooth(out1))}
        tag={smooth(clamp01(cx + 100) / 300)}
        mark={vis(bits8, out0)}
      />,
    );
  }
  // L0 labels
  if (bits8 > 0.01 && out0 < 1) {
    const g = crateGeo(cx, by, k, cells);
    const x1 = g.x + g.pad + 8 * g.cw;
    els.push(
      <g key="bits8" opacity={vis(bits8, out0)}>
        <line x1={x1 + 4} y1={g.y + g.pad + g.ch / 2} x2={g.x + g.w + 60} y2={g.y + g.pad + g.ch / 2} stroke="#ffffff" strokeWidth={2} opacity={0.8} />
        <Label x={g.x + g.w + 70} y={g.y + g.pad + g.ch / 2 + 10} text="1 weight = 8 bits" size={32} color={INK} anchor="start" weight={700} />
      </g>,
    );
  }
  if (released > 0.01 && out0 < 1) {
    const g = crateGeo(cx, by, k, cells);
    els.push(
      <g key="released" opacity={vis(released, out0)} transform={`rotate(-6, ${g.x + g.w + 170}, ${g.y + g.h - 40})`}>
        <rect x={g.x + g.w + 70} y={g.y + g.h - 76} width={200} height={54} rx={8} fill="none" stroke="#f0a35e" strokeWidth={3} />
        <Label x={g.x + g.w + 170} y={g.y + g.h - 40} text="as released" size={28} color="#f0a35e" weight={800} />
      </g>,
    );
  }
  // L1: stopped
  if (stopped > 0.01 && out1 < 1) {
    els.push(<Label key="stoppedL" x={crateGeo(cx, by, k, cells).x - 24} y={372} text="FP8: stopped" size={36} anchor="end" color={TROUBLE} weight={800} opacity={vis(stopped, out1)} />);
  }
  // L2 labels
  if (scaleP > 0.01 && out2 < 1) {
    els.push(<Label key="scaleL" x={CAST_X} y={196} text="× block scale" size={28} color={ADAPTER_LIT} weight={700} opacity={vis(scaleP * 4, out2)} />);
  }
  if (bigger > 0.01 && out2 < 1) {
    els.push(<Label key="bigger" x={860} y={290} text="1 byte → 2 bytes" size={32} color={INK} anchor="start" weight={700} opacity={vis(bigger, out2)} />);
    els.push(<Label key="bigger2" x={860} y={326} text="per weight" size={26} color={SOFT} anchor="start" opacity={vis(bigger, out2)} />);
  }
  if (rounding > 0.01 && out2 < 1) {
    els.push(<Label key="round" x={860} y={400} text="same values," size={26} color={SOFT} anchor="start" opacity={vis(rounding, out2)} />);
    els.push(<Label key="round2" x={860} y={434} text="up to rounding" size={26} color={SOFT} anchor="start" opacity={vis(rounding, out2)} />);
  }

  // ── the loaded copy (L4 → L7) ──
  if (load > 0.01) {
    const lp = smooth(load);
    const from = { x: 290, y: 340, k: 0.85 };
    const toM = { x: MEM.x + MEM.w / 2, y: MEM.y + MEM.h - 50, k: 1.05 };
    let x = lerp(from.x, toM.x, lp);
    let y = lerp(from.y, toM.y, lp) - Math.sin(Math.PI * lp) * 60;
    let kk = lerp(from.k, toM.k, lp);
    let n = lerp(16, 8, smooth(load, 0.25, 0.85));
    let f = n < 12 ? 2 : 1;
    let tagOp = 1;
    // L5: the backend line flips it between INT8 and BF16
    const l5 = smooth(ruleFile);
    if (l5 > 0) {
      x = lerp(x, 925, l5);
      y = lerp(y, 470, l5);
      kk = lerp(kk, 0.95, l5);
      n = lerp(n, lerp(8, 16, sw), l5);
      f = sw > 0.5 ? 1 : 2;
    }
    // L6: back to the start of the line, as it was released
    const rp = smooth(ritual);
    const STOPS = [130, 400, 690, 980];
    if (rp > 0) {
      const rx = ride <= 0 ? STOPS[0] : lerp(STOPS[Math.floor(Math.min(ride, 2.999))], STOPS[Math.floor(Math.min(ride, 2.999)) + 1], ride - Math.floor(Math.min(ride, 2.999)));
      x = lerp(x, rx, rp);
      y = lerp(y, 404, rp);
      kk = lerp(kk, 0.66, rp);
      const nr = 8 + 8 * smooth(w1) - 8 * smooth(q3);
      n = lerp(n, nr, rp);
      f = rp < 0.5 ? f : q3 > 0.5 ? 2 : w1 > 0.3 ? 1 : 0;
      tagOp = 1;
    }
    // L7: parked
    const pp = smooth(park);
    if (pp > 0) {
      x = lerp(x, 470, pp);
      y = lerp(y, 486, pp);
      kk = lerp(kk, 1.6, pp);
    }
    els.push(<Crate key="copy" cx={x} by={y} k={kk} n={n} fmt={f} light={staged} tag={tagOp} />);
  }

  // ── L5: the rule file and its name ──
  const o5 = 1 - out5;
  if (ruleFile > 0.01 && o5 > 0.01) {
    const p = smooth(ruleFile);
    const R0 = { x: 50, y: 250, w: 560, h: 220 };
    const lines: ReactNode[] = [];
    [0.55, 0.4, 0.62].forEach((w, i) => {
      lines.push(<rect key={`d${i}`} x={R0.x + 28} y={R0.y + 30 + i * 30} width={(R0.w - 60) * w} height={10} rx={5} fill="#56657d" opacity={0.8} />);
    });
    const by0 = R0.y + 150;
    const bl = smooth(backendLine);
    els.push(
      <g key="rule" opacity={p * o5} transform={`translate(${(1 - p) * -40}, 0)`}>
        <rect x={R0.x + 6} y={R0.y + 9} width={R0.w} height={R0.h} rx={14} fill="#000" opacity={0.35} />
        <rect x={R0.x} y={R0.y} width={R0.w} height={R0.h} rx={14} fill="#121a2a" stroke="#3d4d66" strokeWidth={2} />
        {lines}
        <rect x={R0.x + 14} y={by0 - 34} width={R0.w - 28} height={56} rx={10} fill={CPU_LIT} opacity={0.18 * bl} />
        <Label x={R0.x + 28} y={by0} text="backend:" size={30} color={INK} anchor="start" family={mono} weight={700} halo={false} />
        <g>
          <rect x={R0.x + 200} y={by0 - 24} width={60} height={30} rx={15} fill={mix(CPU_LIT, WEIGHT_LIT, sw)} />
          <circle cx={R0.x + 215 + 30 * sw} cy={by0 - 9} r={11} fill="#ffffff" />
          <Label x={R0.x + 280} y={by0} text="AMXInt8" size={30} color={CPU_LIT} anchor="start" family={mono} weight={800} opacity={1 - sw} halo={false} />
          <Label x={R0.x + 280} y={by0} text="AMXBF16" size={30} color={WEIGHT_LIT} anchor="start" family={mono} weight={800} opacity={sw} halo={false} />
        </g>
      </g>,
    );
  }
  if (fname > 0.01 && o5 > 0.01) {
    const chunks = [
      { t: 'DeepSeek-V3-Chat', n: 'model', c: INK },
      { t: '-sft-', n: 'purpose', c: ADAPTER_LIT },
      { t: 'amx', n: 'tile backend', c: CPU_LIT },
      { t: '-multi-gpu', n: 'cards', c: '#5fd38c' },
      { t: '.yaml', n: '', c: SOFT },
    ];
    const cw = 19.2; // mono 32px advance
    const total = chunks.reduce((a, c) => a + c.t.length, 0) * cw;
    let x = 640 - total / 2;
    const p = smooth(fname);
    chunks.forEach((c, i) => {
      const w = c.t.length * cw;
      const lit = i < 4 ? cc[i] : 0;
      const gapShift = (i - 2) * 34 * smooth(cc[0]);
      els.push(
        <g key={`fn${i}`} opacity={p * o5}>
          {lit > 0.01 && <rect x={x + gapShift - 4} y={96} width={w + 8} height={46} rx={8} fill={c.c} opacity={0.16 * lit} />}
          <Label x={x + gapShift} y={130} text={c.t} size={32} color={lit > 0.5 ? c.c : '#c6d2e2'} anchor="start" family={mono} weight={700} halo={false} />
          {c.n && <Label x={x + gapShift + w / 2} y={i % 2 ? 214 : 182} text={c.n} size={24} color={c.c} opacity={lit} />}
        </g>,
      );
      x += w;
    });
  }

  // ── L6: the ritual, three stops ──
  const o6 = 1 - out6;
  if (ritual > 0.01 && o6 > 0.01) {
    const p = smooth(ritual);
    const STOPS = [400, 690, 980];
    const texts = ['cast once', 'pick a backend', 'shrinks on load'];
    const sv = [s1, s2, s3];
    back.push(
      <g key="ritualBelt" opacity={p * o6}>
        <rect x={60} y={404} width={1160} height={14} rx={7} fill="#1a2436" stroke="#46587a" strokeWidth={2} />
        <line x1={66} y1={406} x2={1214} y2={406} stroke="#8aa0c0" strokeWidth={2} strokeDasharray="14 26" strokeDashoffset={dash} opacity={0.7} />
      </g>,
    );
    STOPS.forEach((sx, i) => {
      const lit = sv[i];
      els.push(
        <g key={`stop${i}`} opacity={p * o6}>
          <circle cx={sx} cy={470} r={24} fill={mix('#1b2536', ADAPTER_LIT, 0.7 * lit)} stroke={mix('#5d7396', ADAPTER_LIT, lit)} strokeWidth={3} />
          <Label x={sx} y={480} text={`${i + 1}`} size={26} color={lit > 0.5 ? '#0a0e1a' : INK} weight={800} halo={false} />
          <Label x={sx} y={i === 1 ? 150 : 236} text={texts[i]} size={32} color={INK} weight={700} opacity={lit} />
          <line x1={sx} y1={i === 1 ? 222 : 250} x2={sx} y2={i === 1 ? 244 : 262} stroke={SOFT} strokeWidth={2} opacity={0.5 * lit} />
        </g>,
      );
    });
    // stop two: a tiny fork, with the chosen lane lit
    const fx = 690;
    els.push(
      <g key="miniFork" opacity={p * o6}>
        <path d={`M${fx - 70},${404} Q${fx - 20},${404} ${fx},${330} `} fill="none" stroke={mix('#46587a', WEIGHT_LIT, 0.4)} strokeWidth={6} strokeLinecap="round" opacity={0} />
        <rect x={fx - 70} y={176} width={140} height={44} rx={8} fill={mix('#1b2536', CPU_LIT, 0.3 * s2)} stroke={mix('#5d7396', CPU_LIT, s2)} strokeWidth={2.5} />
        <Label x={fx} y={206} text="AMXInt8" size={24} color={mix('#9fb0c6', CPU_LIT, s2)} family={mono} weight={800} halo={false} />
      </g>,
    );
  }

  // ── L7: the adapter, waiting ──
  if (waiting > 0.01) {
    const p = smooth(waiting);
    const glow = 0.4 + 0.3 * Math.sin(life * 2);
    els.push(<Sliver key="sliver" uid={UID} x={900 + (1 - p) * 60} y={200} w={18} h={286} opacity={p} glow={glow} />);
    els.push(<Label key="sliverL" x={909} y={164} text="adapter, waiting" size={28} color={ADAPTER_LIT} weight={700} opacity={p} />);
  }
  if (staged > 0.01) {
    els.push(<Label key="stagedL" x={470} y={96} text="weights staged" size={40} color={INK} weight={800} opacity={staged} />);
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-cellPat`} width={5} height={14} patternUnits="userSpaceOnUse">
          <rect x={0.6} y={0} width={3.8} height={14} rx={1} fill={WEIGHT_LIT} />
        </pattern>
      </defs>
      <StageLight uid={UID} />
      {back}
      {els}
    </g>
  );
}
export const vizScene = () => scene;
