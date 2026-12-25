// The Imagined Experiment, chapter 3: one big scatter of anchor pairs (world model's score against
// the real score); ten bins become a staircase, pooling makes it rise, it becomes a green calibration
// map, and the map bends every cheap score back toward the truth.
import type { ReactNode } from 'react';
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import { AMBER, Bead, CastDefs, DIM, GREEN, INK, Label, RED, VIOLET, bracePath, clamp, easeOut, lerp, smooth } from './cast';

const voice = voiceTrack(recording);
const ID = 'world-model-rl-3';

// ---------------------------------------------------------------------------
// The plot
// ---------------------------------------------------------------------------
const X0 = 190;
const Y0 = 490;
const SZ = 430;
const sx = (v: number) => X0 + v * SZ;
const sy = (v: number) => Y0 - v * SZ;
const PX = 690; // the right-hand panel starts here
const PC = 950; // and is centred here

// Example data from the plan: the bin averages of the real score, bins 1 to 10.
const RAW = [0.12, 0.21, 0.28, 0.26, 0.42, 0.5, 0.48, 0.67, 0.76, 0.86];
const CENTERS = RAW.map((_, b) => 0.05 + b * 0.1);

/** Pool adjacent violators: merge neighbours that go down until the sequence only rises. */
function pav(ys: number[]): number[] {
  const blocks: { sum: number; n: number }[] = [];
  for (const y of ys) {
    blocks.push({ sum: y, n: 1 });
    while (blocks.length > 1) {
      const a = blocks[blocks.length - 2];
      const b = blocks[blocks.length - 1];
      if (a.sum / a.n <= b.sum / b.n + 1e-12) break;
      blocks.splice(blocks.length - 2, 2, { sum: a.sum + b.sum, n: a.n + b.n });
    }
  }
  const out: number[] = [];
  for (const b of blocks) for (let i = 0; i < b.n; i++) out.push(b.sum / b.n);
  return out;
}
/** np.interp over the bin centres, flat beyond the ends */
function interp(x: number, ys: number[]): number {
  if (x <= CENTERS[0]) return ys[0];
  if (x >= CENTERS[9]) return ys[9];
  const b = Math.floor((x - 0.05) / 0.1);
  const u = (x - CENTERS[b]) / 0.1;
  return lerp(ys[b], ys[b + 1], u);
}

// 200 anchor pairs, 20 per bin, each bin's real scores averaging exactly to RAW.
// The first five are the clean examples of line 0 (bins 5, 6, 8, 9, 10 at their averages).
interface P {
  x: number;
  y: number;
  b: number;
}
const rand = mulberry32(31);
const norm = gaussian(rand);
const FIRST: P[] = [4, 5, 7, 8, 9].map((b) => ({ x: CENTERS[b], y: RAW[b], b }));
const REST: P[] = [];
for (let b = 0; b < 10; b++) {
  const n = FIRST.some((f) => f.b === b) ? 19 : 20;
  const xs = Array.from({ length: n }, () => b * 0.1 + 0.006 + rand() * 0.088);
  const ns = Array.from({ length: n }, () => norm() * 0.045);
  const extra = FIRST.some((f) => f.b === b) ? 0 : 0;
  const mean = ns.reduce((a, v) => a + v, 0) / n;
  for (let i = 0; i < n; i++) REST.push({ x: xs[i], y: clamp(RAW[b] + ns[i] - mean + extra, 0.01, 0.99), b });
}
// shuffle the arrival order, repeatably
for (let i = REST.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [REST[i], REST[j]] = [REST[j], REST[i]];
}
const PAIRS: P[] = [...FIRST, ...REST]; // 200
const FIT1 = pav(RAW);
// 64 newer pairs from a policy that has moved on: real scores a little higher
const NEW: P[] = Array.from({ length: 64 }, (_, i) => {
  const b = i % 10;
  return { x: b * 0.1 + 0.006 + rand() * 0.088, y: clamp(RAW[b] + 0.06 + norm() * 0.045, 0.01, 0.99), b };
});
const ALL = [...PAIRS, ...NEW];
const MEANS2 = CENTERS.map((_, b) => {
  const inBin = ALL.filter((p) => p.b === b);
  return inBin.reduce((a, p) => a + p.y, 0) / inBin.length;
});
const FIT2 = pav(MEANS2);

// line 6: three cheap scores through the map
const CHEAP = [0.24, 0.52, 0.78];
const CORR = CHEAP.map((x) => interp(x, FIT1));

const mapPath = (ys: number[]) => {
  let d = `M${sx(0)} ${sy(ys[0])}`;
  for (let b = 0; b < 10; b++) d += `L${sx(CENTERS[b])} ${sy(ys[b])}`;
  return d + `L${sx(1)} ${sy(ys[9])}`;
};
const stairPath = (ys: number[]) => {
  let d = '';
  for (let b = 0; b < 10; b++) d += `${b ? 'L' : 'M'}${sx(b * 0.1)} ${sy(ys[b])}L${sx(b * 0.1 + 0.1)} ${sy(ys[b])}`;
  return d;
};
const circ = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (ref: ChannelRef<number>, to: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(ref, to, { at, dur, ease: e });

  // line 0
  const axes = ch('axes');
  const n = ch('pairs shown');
  const offLbl = ch('off label');
  const order = ch('order');
  on(axes, 1, 0, 0.6);
  on(n, 5, voice.on(0, 'predicted') - 0.1, 1.2, ease.linear);
  on(offLbl, 1, voice.on(0, 'consistently') - 0.1, 0.5);
  on(order, 1, voice.on(0, 'ranks') - 0.1, 0.6);
  const l0out = ch('line 0 out');
  on(l0out, 1, voice.end(0) + 0.2, 0.5);

  // line 1
  const eachLbl = ch('each label');
  const diag = ch('diagonal bright');
  on(eachLbl, 1, voice.at(1) - 0.1, 0.5);
  on(n, 34, voice.at(1), voice.on(1, 'The') - voice.at(1) - 0.2, ease.linear);
  on(diag, 1, voice.on(1, 'diagonal') - 0.1, 0.6);

  // line 2: identity until 200
  const lock = ch('lock');
  const counter = ch('counter');
  const unlock = ch('unlock');
  const need = ch('need');
  tl.set(need, 1, voice.on(2, 'two') - 0.1);
  on(lock, 1, voice.on(2, 'identity') - 0.1, 0.5, ease.pop);
  on(counter, 1, voice.on(2, 'implementation') - 0.1, 0.5);
  on(n, 200, voice.on(2, 'stays'), voice.on(2, 'paired') - voice.on(2, 'stays'), ease.linear);
  on(unlock, 1, voice.after(2, 'accumulated') - 0.1, 0.5, ease.pop);
  const l2out = ch('line 2 out');
  on(l2out, 1, voice.end(2) + 0.6, 0.5);

  // line 3: bins and their averages
  const bins = ch('bins');
  const avg = ch('averages');
  on(bins, 1, voice.on(3, 'ten') - 0.1, 1.0, ease.move);
  on(avg, 1, voice.on(3, 'averages') - 0.1, 2.0, ease.linear);
  const cntOut = ch('counter out');
  on(cntOut, 1, voice.end(3) + 0.1, 0.5);

  // line 4: pooling
  const stairs = ch('stairs');
  const dips = ch('dips');
  const pool = ch('pool');
  const trace = ch('trace');
  const pavLbl = ch('pav label');
  on(stairs, 1, voice.at(4) - 0.2, 0.8, ease.draw);
  on(dips, 1, voice.on(4, 'down') - 0.1, 0.5);
  on(pool, 1, voice.on(4, 'averaged') - 0.1, 0.9, ease.move);
  on(pavLbl, 1, voice.on(4, 'That') - 0.1, 0.5);
  on(trace, 1, voice.on(4, 'until') - 0.1, 1.4, ease.linear);

  // line 5: the calibration map
  const glow = ch('glow');
  const map = ch('map');
  const relabel = ch('relabel');
  const relabelY = ch('relabel y');
  on(glow, 1, voice.on(5, 'monotone') - 0.1, 0.6);
  on(map, 1, voice.on(5, 'piecewise') - 0.1, 1.2, ease.move);
  on(relabel, 1, voice.on(5, 'predicted') - 0.1, 0.5);
  on(relabelY, 1, voice.on(5, 'expected') - 0.1, 0.5);

  // line 6: cheap scores through the map
  const cheap = ch('cheap');
  const rise = ch('rise');
  const adv = ch('advantages');
  on(cheap, 1, voice.on(6, 'cheap') - 0.1, 0.5, ease.pop);
  on(rise, 1, voice.on(6, 'passes') - 0.1, 1.2, ease.move);
  on(adv, 1, voice.on(6, 'advantages') - 0.1, 0.6);
  const advOut = ch('adv out');
  on(advOut, 1, voice.at(7) - 0.3, 0.4);

  // line 7: same order, different spacing
  const lines7 = ch('number lines');
  const order7 = ch('order7');
  const spacing = ch('spacing');
  on(lines7, 1, voice.at(7) - 0.1, 0.9, ease.move);
  on(order7, 1, voice.on(7, 'preserves') - 0.1, 0.6);
  on(spacing, 1, voice.on(7, 'correcting') - 0.1, 0.6);
  const l7out = ch('line 7 out');
  on(l7out, 1, voice.end(7) + 0.1, 0.5);

  // line 8: refit after 64
  const ring = ch('ring');
  const newN = ch('new pairs');
  const refit = ch('refit');
  const changing = ch('changing');
  on(ring, 1, voice.at(8) - 0.1, 0.4);
  on(newN, 64, voice.on(8, 'sixty') - 0.1, voice.after(8, 'arrive') - voice.on(8, 'sixty') + 0.1, ease.linear);
  on(refit, 1, voice.on(8, 'fit') - 0.1, 1.0, ease.move);
  on(changing, 1, voice.on(8, 'policy') - 0.1, 0.5);
  const l8out = ch('line 8 out');
  on(l8out, 1, voice.end(8) + 0.1, 0.5);

  // line 9: online debiasing
  const bend = ch('bend');
  const amber = ch('amber');
  const title = ch('title');
  on(title, 1, voice.at(9) - 0.1, 0.6);
  on(bend, 1, voice.on(9, 'bends') - 0.1, 2.4, ease.move);
  on(amber, 1, voice.on(9, 'real') - 0.1, 0.8);

  return {
    tl, life, need, axes, n, offLbl, order, l0out, eachLbl, diag, lock, counter, unlock, l2out, bins, avg, cntOut, stairs, dips, pool,
    trace, pavLbl, glow, map, relabel, relabelY, cheap, rise, adv, advOut, lines7, order7, spacing, l7out, ring, newN, refit,
    changing, l8out, bend, amber, title,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const axes = g(scene.axes);
  const n = g(scene.n);
  const shown = Math.floor(n + 0.0001);
  const bins = g(scene.bins);
  const avg = g(scene.avg);
  const stairs = g(scene.stairs);
  const dips = g(scene.dips);
  const pool = g(scene.pool);
  const glow = g(scene.glow);
  const map = g(scene.map);
  const refit = g(scene.refit);
  const bend = g(scene.bend);
  const amber = g(scene.amber);
  const newN = g(scene.newN);
  const newShown = Math.floor(newN + 0.0001);

  // the current map (FIT1, then FIT2 after the refit) and the bin heights under the staircase
  const fitNow = FIT1.map((v, b) => lerp(v, FIT2[b], smooth(refit)));
  const stairYs = RAW.map((v, b) => lerp(v, FIT1[b], smooth(pool)));

  // ---- dots: grouped into a few paths
  const dimByBin = (b: number) => 1 - 0.65 * clamp(avg * 10 * 1.4 - b * 1.4 + 0.4) * (1 - map);
  const binPaths: string[] = Array.from({ length: 10 }, () => '');
  let freshPath = '';
  let newPath = '';
  const R = 5;
  const xNow = (p: P) => lerp(p.x, interp(p.x, fitNow), smooth(bend));
  for (let i = 0; i < Math.min(shown, PAIRS.length); i++) {
    const p = PAIRS[i];
    const d = circ(sx(xNow(p)), sy(p.y), i < 5 ? 7 : R);
    if (i >= shown - 1 && n < 34 && i >= 5) freshPath += d;
    else binPaths[p.b] += d;
  }
  for (let i = 0; i < newShown; i++) {
    const p = NEW[i];
    newPath += circ(sx(xNow(p)), sy(p.y), R);
  }
  const newest = shown >= 6 && n < 34 ? PAIRS[shown - 1] : null;
  const dotColor = amber > 0.01 ? `rgb(${Math.round(lerp(220, 255, amber))},${Math.round(lerp(214, 179, amber))},${Math.round(lerp(240, 71, amber))})` : '#dcd6f0';

  // ---- line 0 overlays
  const l0 = (1 - g(scene.l0out)) * (n > 0.5 ? 1 : 0);
  const offLbl = g(scene.offLbl) * (1 - g(scene.l0out));
  const order = g(scene.order) * (1 - g(scene.l0out));

  // ---- labels on the axes
  const relabel = g(scene.relabel);
  const relabelY = g(scene.relabelY);

  // ---- line 2
  const lockOp = g(scene.lock) * (1 - g(scene.l2out));
  const unlock = g(scene.unlock);
  const counterOp = g(scene.counter) * (1 - g(scene.cntOut));
  const count = Math.min(200, shown);

  // ---- line 6
  const cheap = g(scene.cheap) * (1 - g(scene.lines7));
  const rise = g(scene.rise);
  const advOp = g(scene.adv) * (1 - g(scene.advOut));

  // ---- line 7
  const l7 = g(scene.lines7) * (1 - g(scene.l7out));
  const order7 = g(scene.order7);
  const spacing = g(scene.spacing);
  const NL_X = 720;
  const NL_W = 460;
  const nl = (v: number) => NL_X + v * NL_W;

  // ---- line 8
  const ringOp = g(scene.ring) * (1 - g(scene.l8out));
  const changing = g(scene.changing) * (1 - g(scene.l8out));

  const overlays: ReactNode[] = [];

  // bins (line 3) and their averages
  if (bins > 0.01 && map < 0.999) {
    for (let b = 0; b < 10; b++) {
      const u = clamp(bins * 12 - b);
      if (b % 2 === 0) overlays.push(<rect key={`band${b}`} x={sx(b * 0.1)} y={sy(1)} width={SZ * 0.1} height={SZ * u} fill="#8da2be" opacity={0.08 * (1 - map)} />);
      overlays.push(<line key={`bl${b}`} x1={sx(b * 0.1)} y1={sy(0)} x2={sx(b * 0.1)} y2={lerp(sy(0), sy(1), u)} stroke="#8da2be" strokeWidth={1} opacity={0.35 * (1 - map)} />);
    }
  }

  const avgBeads: ReactNode[] = [];
  if (avg > 0.01 && map < 0.999) {
    for (let b = 0; b < 10; b++) {
      const u = easeOut(clamp(avg * 10 * 1.4 - b * 1.4));
      if (u <= 0.01) continue;
      const isDip = [2, 3, 5, 6].includes(b);
      const color = isDip && dips > 0.5 ? (pool > 0.5 ? GREEN : RED) : AMBER;
      const yv = stairYs[b];
      avgBeads.push(<Bead key={`ab${b}`} x={sx(CENTERS[b])} y={lerp(sy(1.02), sy(yv), u)} r={9} color={color} opacity={u * (1 - map)} />);
    }
  }

  // dips: the two pairs that go down, with their numbers
  const dipLabels: ReactNode[] = [];
  if (dips > 0.01 && map < 0.999) {
    const pairsAt: [number, number][] = [
      [2, 3],
      [5, 6],
    ];
    pairsAt.forEach(([a, b], k) => {
      const merged = smooth(pool);
      const col = merged > 0.5 ? GREEN : RED;
      const txt = merged > 0.5 ? FIT1[a].toFixed(2) : `${RAW[a].toFixed(2)} ${RAW[b].toFixed(2)}`;
      dipLabels.push(
        <g key={k} opacity={dips * (1 - map)}>
          <rect x={sx(a * 0.1) - 4} y={sy(Math.max(stairYs[a], stairYs[b])) - 16} width={SZ * 0.2 + 8} height={32} rx={10} fill="none" stroke={col} strokeWidth={2.5} />
          <Label x={sx(a * 0.1 + 0.1)} y={sy(Math.max(RAW[a], RAW[b])) - 28} size={24} anchor="middle" color={col} weight={700}>
            {txt}
          </Label>
        </g>,
      );
    });
  }

  // the trace that walks the staircase
  const traceU = g(scene.trace);
  let traceDot: ReactNode = null;
  if (traceU > 0.01 && traceU < 0.999) {
    const f = traceU * 10;
    const b = Math.min(9, Math.floor(f));
    traceDot = <circle cx={sx(f * 0.1)} cy={sy(stairYs[b])} r={10} fill="#ffffff" opacity={0.85} />;
  }

  return (
    <g>
      <CastDefs id={ID} />
      {/* axes */}
      <g opacity={axes}>
        <rect x={sx(0)} y={sy(1)} width={SZ} height={SZ} fill="#ffffff" opacity={0.025} rx={6} />
        <path d={`M${sx(0)} ${sy(1)}V${sy(0)}H${sx(1)}`} fill="none" stroke={DIM} strokeWidth={2} />
        <Label x={sx(1)} y={sy(0) - 14} size={26} anchor="end" color={relabel > 0.5 ? INK : VIOLET} opacity={1 - clamp(g(scene.cheap) * 3) * (1 - clamp(g(scene.rise) * 3 - 2))}>
          {bend > 0.5 ? 'corrected score →' : relabel > 0.5 ? 'predicted reward →' : 'world model says →'}
        </Label>
        <Label x={sx(0) + 14} y={sy(1) + 34} size={26} color={relabelY > 0.5 ? INK : AMBER}>
          {relabelY > 0.5 ? '↑ expected real reward' : '↑ real score'}
        </Label>
        <Label x={sx(0) - 12} y={sy(0) + 8} size={22} anchor="end" color={DIM}>
          0
        </Label>
        <Label x={sx(0) - 12} y={sy(1) + 8} size={22} anchor="end" color={DIM}>
          1
        </Label>
        <Label x={sx(1)} y={sy(0) + 30} size={22} anchor="middle" color={DIM}>
          1
        </Label>
      </g>
      {overlays}
      {/* the diagonal: perfect agreement */}
      <line
        x1={sx(0)}
        y1={sy(0)}
        x2={sx(1)}
        y2={sy(1)}
        stroke={INK}
        strokeWidth={lockOp > 0.5 ? 3 : 2}
        strokeDasharray={lockOp > 0.5 && unlock < 0.5 ? undefined : '8 8'}
        opacity={axes * lerp(0.4, 0.85, g(scene.diag)) * (0.9 + 0.1 * Math.sin(life * 1.7))}
        strokeDashoffset={-life * 6}
      />
      <g transform={`translate(${sx(0.56) - 16} ${sy(0.6) - 16}) rotate(-45)`}>
        <Label x={0} y={0} size={26} anchor="middle" opacity={g(scene.diag) * (1 - g(scene.l2out))}>
          perfect agreement
        </Label>
      </g>

      {/* line 0: the gaps, and the order */}
      {l0 > 0.01 && (
        <g opacity={l0}>
          {FIRST.slice(0, Math.min(5, shown)).map((p, k) => (
            <line key={k} x1={sx(p.x)} y1={sy(p.y)} x2={sx(p.x)} y2={sy(p.x)} stroke={RED} strokeWidth={4} strokeLinecap="round" opacity={offLbl} />
          ))}
          {order > 0.01 &&
            [1, 3].map((k, j) => (
              <g key={k} opacity={order}>
                <circle cx={sx(FIRST[k].x)} cy={sy(FIRST[k].y)} r={18} fill="none" stroke={INK} strokeWidth={2.5} />
                <Label x={sx(FIRST[k].x) + 10} y={sy(FIRST[k].y) + 46} size={26} anchor="middle" weight={700}>
                  {String(j + 1)}
                </Label>
              </g>
            ))}
        </g>
      )}
      <Label x={PX} y={170} size={32} color={RED} weight={600} opacity={offLbl}>
        consistently off
      </Label>
      <Label x={PX} y={250} size={28} opacity={order}>
        but the order is right
      </Label>

      {/* the dots */}
      {binPaths.map((d, b) => (d ? <path key={b} d={d} fill={dotColor} opacity={dimByBin(b)} /> : null))}
      {newPath && <path d={newPath} fill={dotColor} stroke="#ffffff" strokeWidth={refit < 0.5 ? 2 : 0} opacity={0.95} />}
      {freshPath && <path d={freshPath} fill="#ffffff" />}
      {newest && (
        <g opacity={0.9}>
          <line x1={sx(newest.x)} y1={sy(0)} x2={sx(newest.x)} y2={sy(newest.y)} stroke={VIOLET} strokeWidth={2} strokeDasharray="4 5" />
          <line x1={sx(0)} y1={sy(newest.y)} x2={sx(newest.x)} y2={sy(newest.y)} stroke={AMBER} strokeWidth={2} strokeDasharray="4 5" />
          <Bead x={sx(newest.x)} y={sy(0)} r={10} color={VIOLET} />
          <Bead x={sx(0)} y={sy(newest.y)} r={10} color={AMBER} />
        </g>
      )}
      <Label x={PX} y={170} size={30} opacity={g(scene.eachLbl) * (1 - g(scene.l2out))}>
        each dot = one pair
      </Label>

      {/* line 2: the lock and the counter */}
      {lockOp > 0.01 && (
        <g opacity={lockOp} transform={`translate(${sx(0.9)} ${sy(0.9)})`}>
          <path d={`M-12 -6v-12a12 12 0 0 1 24 0${unlock > 0.5 ? 'v-6' : 'v12'}`} fill="none" stroke={INK} strokeWidth={4} transform={unlock > 0.5 ? 'translate(14 -4)' : undefined} />
          <rect x={-18} y={-8} width={36} height={28} rx={5} fill={INK} />
          <Label x={36} y={14} size={26}>
            {unlock > 0.5 ? 'unlocked' : 'no correction yet'}
          </Label>
        </g>
      )}
      {counterOp > 0.01 && (
        <g opacity={counterOp}>
          <Label x={PC} y={290} size={110} weight={700} anchor="middle">
            {String(count)}
          </Label>
          <Label x={PC} y={336} size={30} anchor="middle" color={AMBER}>
            {count >= 200 ? 'pairs: enough' : g(scene.need) > 0.5 ? 'pairs, 200 needed' : 'pairs'}
          </Label>
        </g>
      )}

      {/* line 3 labels */}
      <Label x={PX} y={390} size={28} opacity={bins * (1 - g(scene.pavLbl))}>
        10 bins, each 0.1 wide
      </Label>
      <Label x={PX} y={430} size={28} color={AMBER} opacity={clamp(avg * 4) * (1 - g(scene.pavLbl))}>
        average real score in each bin
      </Label>

      {/* line 4: the staircase */}
      {stairs > 0.01 && map < 0.999 && (
        <path
          d={stairPath(stairYs)}
          fill="none"
          stroke={glow > 0.01 ? GREEN : AMBER}
          strokeWidth={4 + glow * 2}
          opacity={stairs * (1 - map) * 0.9}
          strokeDasharray={`${stairs * 1400} 1400`}
          strokeLinejoin="round"
        />
      )}
      {avgBeads}
      {dipLabels}
      {traceDot}
      <Label x={PX} y={390} size={30} weight={600} opacity={g(scene.pavLbl) * (1 - glow)}>
        pool-adjacent-violators
      </Label>
      <Label x={PX} y={430} size={26} opacity={g(scene.pavLbl) * (1 - glow)}>
        merge neighbors that go the wrong way
      </Label>

      {/* line 5 onward: the calibration map */}
      {refit > 0.01 && <path d={mapPath(FIT1)} fill="none" stroke={GREEN} strokeWidth={3} strokeDasharray="6 8" opacity={0.6 * (1 - bend)} />}
      {map > 0.01 && (
        <g>
          <path d={mapPath(fitNow.map((v, b) => lerp(v, CENTERS[b], smooth(bend))))} fill="none" stroke={GREEN} strokeWidth={14 + 4 * Math.sin(life * 2.2)} opacity={(0.15 + 0.06 * Math.sin(life * 2.2)) * map} strokeLinejoin="round" />
          <path d={mapPath(fitNow.map((v, b) => lerp(v, CENTERS[b], smooth(bend))))} fill="none" stroke={GREEN} strokeWidth={6} opacity={map} strokeLinejoin="round" strokeLinecap="round" />
          <Label x={sx(1) + 14} y={sy(lerp(fitNow[9], 1, smooth(bend))) + 10} size={32} color={GREEN} weight={700} opacity={map * (1 - g(scene.title))}>
            calibration map
          </Label>
        </g>
      )}

      {/* line 6: three cheap scores rise to the map */}
      {cheap > 0.01 &&
        CHEAP.map((x, k) => {
          const u = smooth(clamp(rise * 1.3 - k * 0.15));
          const yv = lerp(0, CORR[k], u);
          return (
            <g key={k} opacity={cheap}>
              {u > 0.01 && <line x1={sx(x)} y1={sy(0)} x2={sx(x)} y2={sy(yv)} stroke={GREEN} strokeWidth={2} strokeDasharray="4 5" opacity={0.8} />}
              {u > 0.98 && <line x1={sx(0)} y1={sy(CORR[k])} x2={sx(x)} y2={sy(CORR[k])} stroke={GREEN} strokeWidth={2} strokeDasharray="4 5" opacity={0.6} />}
              <Bead x={sx(x)} y={sy(yv)} r={12} color={u > 0.9 ? GREEN : VIOLET} />
              <Label x={sx(x)} y={sy(0) - 22} size={22} anchor="middle" color={VIOLET} weight={700} opacity={1 - u}>
                {x.toFixed(2)}
              </Label>
              <Label x={sx(x) + 18} y={sy(yv) - 16} size={24} color={GREEN} weight={700} opacity={clamp(u * 5 - 4)}>
                {CORR[k].toFixed(2)}
              </Label>
            </g>
          );
        })}
      <Label x={PX} y={200} size={28} opacity={cheap}>
        <tspan fill={VIOLET}>cheap score</tspan> → <tspan fill={GREEN}>corrected</tspan>
      </Label>
      {advOp > 0.01 && (
        <g opacity={advOp}>
          <line x1={sx(0.8) + 40} y1={sy(0.5)} x2={PC - 110} y2={330} stroke={INK} strokeWidth={2.5} />
          <path d={`M${PC - 100} 330l-16 -9v18z`} fill={INK} />
          <rect x={PC - 96} y={300} width={200} height={60} rx={14} fill="#1a1f2c" stroke={INK} strokeWidth={2} />
          <Label x={PC + 4} y={340} size={28} anchor="middle">
            advantages
          </Label>
        </g>
      )}

      {/* line 7: same order, different spacing */}
      {l7 > 0.01 && (
        <g opacity={l7}>
          {[0, 1].map((row) => (
            <g key={row}>
              <line x1={nl(0)} y1={row ? 400 : 280} x2={nl(1)} y2={row ? 400 : 280} stroke={DIM} strokeWidth={2} />
            </g>
          ))}
          {CHEAP.map((x, k) => (
            <g key={k}>
              <line x1={nl(x)} y1={280} x2={nl(CORR[k])} y2={400} stroke={INK} strokeWidth={2} opacity={0.6 * order7} />
              <Bead x={nl(x)} y={280} r={12} color={VIOLET} />
              <Bead x={nl(CORR[k])} y={400} r={12} color={GREEN} />
              <Label x={nl(x)} y={252} size={22} anchor="middle" color={VIOLET} weight={700}>
                {x.toFixed(2)}
              </Label>
              <Label x={nl(CORR[k])} y={436} size={22} anchor="middle" color={GREEN} weight={700}>
                {CORR[k].toFixed(2)}
              </Label>
              <Label x={(nl(x) + nl(CORR[k])) / 2 + 14} y={346} size={24} anchor="middle" weight={700} opacity={order7}>
                {String(k + 1)}
              </Label>
            </g>
          ))}
          {spacing > 0.01 &&
            [0, 1].map((k) => (
              <g key={k} opacity={spacing}>
                <path d={bracePath(nl(CHEAP[k]) + 14, 300, nl(CHEAP[k + 1]) - 14, 300, -14)} fill="none" stroke={VIOLET} strokeWidth={2} />
                <path d={bracePath(nl(CORR[k]) + 14, 380, nl(CORR[k + 1]) - 14, 380, 14)} fill="none" stroke={GREEN} strokeWidth={2} />
              </g>
            ))}
          <Label x={PC} y={190} size={32} anchor="middle" weight={600} opacity={order7}>
            same order
          </Label>
          <Label x={PC} y={490} size={30} anchor="middle" opacity={spacing}>
            different spacing
          </Label>
        </g>
      )}

      {/* line 8: refit every 64 */}
      {ringOp > 0.01 && (
        <g opacity={ringOp}>
          <circle cx={PC} cy={240} r={74} fill="none" stroke="#2a3142" strokeWidth={12} />
          <path
            d={`M${PC} ${240 - 74}A74 74 0 ${newN / 64 > 0.5 ? 1 : 0} 1 ${PC + 74 * Math.sin((Math.min(newN, 63.9) / 64) * 2 * Math.PI)} ${240 - 74 * Math.cos((Math.min(newN, 63.9) / 64) * 2 * Math.PI)}`}
            fill="none"
            stroke={AMBER}
            strokeWidth={12}
            strokeLinecap="round"
          />
          <Label x={PC} y={262} size={60} anchor="middle" weight={700}>
            {String(newShown)}
          </Label>
          <Label x={PC} y={360} size={28} anchor="middle" color={AMBER}>
            new pairs: refit
          </Label>
        </g>
      )}
      <Label x={PC} y={440} size={28} anchor="middle" opacity={changing}>
        the agent keeps changing
      </Label>

      {/* line 9 */}
      <Label x={PC} y={250} size={60} anchor="middle" weight={700} color={GREEN} opacity={g(scene.title)}>
        online debiasing
      </Label>
      <Label x={PC} y={310} size={28} anchor="middle" color={AMBER} opacity={amber}>
        only real outcomes
      </Label>
      <Label x={PC} y={346} size={28} anchor="middle" color={AMBER} opacity={amber}>
        already paid for
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
