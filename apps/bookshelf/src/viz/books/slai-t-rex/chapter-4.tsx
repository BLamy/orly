// Training T-Rex, chapter 4: a prose problem becomes Gurobi code, the code becomes a feasible region where a plausible
// answer lands outside and a valid one lands on the optimum, and the plane splits into four benchmark bars.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { C, Chip, ChipDefs, Glow, Hex, Stamp, T, braceH, clamp01, lerp, popS, seg, smooth, stag } from './cast';

const voice = voiceTrack(recording);
const ID = 'slai-t-rex-4';

// ------------------------------------------------------------------ geometry
const CARD = { x: 190, y: 150, w: 900, h: 280 };
const VAR = '#60a5fa';
const OBJ = C.amber;
const CON = C.violet;
const PROSE: { pre: string; hi: string; post: string; col: string; tag: string }[] = [
  { pre: 'A firm can fund a share of ', hi: 'each project', post: '.', col: VAR, tag: 'variables' },
  { pre: 'Choose shares that add the ', hi: 'most value', post: '.', col: OBJ, tag: 'objective' },
  { pre: 'Each costs money; the ', hi: 'budget is limited', post: '.', col: CON, tag: 'constraints' },
];
const PROSE_Y = [212, 292, 372];
const PX = 236;
const CODE: { text: string; col?: string }[] = [
  { text: 'import gurobipy as gp' },
  { text: 'from gurobipy import GRB' },
  { text: 'm = gp.Model()' },
  { text: 'x = m.addVars(projects, ub=1)  # shares', col: VAR },
  { text: 'm.setObjective(x.prod(value), GRB.MAXIMIZE)', col: OBJ },
  { text: 'm.addConstr(x.prod(cost) <= budget)', col: CON },
  { text: 'm.optimize()' },
];
const CODE_Y = (i: number) => CARD.y + 34 + i * 36;

// the plane: u, v in [0, 1]
const PL = { x0: 250, y0: 470, w: 470, h: 330 };
const PU = (u: number) => PL.x0 + PL.w * u;
const PV = (v: number) => PL.y0 - PL.h * v;
const REGION: [number, number][] = [
  [0, 0],
  [0.9, 0],
  [0.9, 0.35],
  [0.5, 0.95],
  [0, 0.95],
];
const OPT: [number, number] = [0.9, 0.35];
const BAD: [number, number] = [1.02, 0.72];
const INSIDE: [number, number] = [0.66, 0.22];
// objective 2u + v; its iso-line through the optimum has value 2.15
const isoLine = (k: number) => {
  // v = k - 2u, clipped to the plane
  const u0 = Math.max(0, (k - 1.1) / 2);
  const u1 = Math.min(1.1, k / 2);
  return { x1: PU(u0), y1: PV(k - 2 * u0), x2: PU(u1), y2: PV(k - 2 * u1) };
};

// the four benchmarks
const BENCH = [
  { name: 'NL4OPT', score: 89.52 },
  { name: 'OptiBench', score: 67.12 },
  { name: 'B4O-Feasible', score: 71.22 },
  { name: 'B4O-ORGEval', score: 59.39 },
];
const AVG = 71.81; // (89.52 + 67.12 + 71.22 + 59.39) / 4 = 71.8125
const TILE = { x0: 100, pitch: 192, w: 170, top: 136, base: 470 };
const tileX = (i: number) => TILE.x0 + TILE.pitch * i;
const BAR_H = TILE.base - TILE.top; // 100%
const scoreY = (v: number) => TILE.base - (BAR_H * v) / 100;

// greedy vs sampling paths over the tiles
const PATH_X = [150, 260, 370, 480, 590, 700, 810];
const PATH_Y = 300;
const RUNS: number[][] = [
  [0, -1, -1, 0, -1, -2, -2],
  [0, 1, 1, 2, 1, 1, 2],
  [0, 0, 1, 0, -1, 0, 1],
];

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the prose card
  const card = ch('card');
  tl.tween(card, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const prose = ch('prose');
  tl.tween(prose, 1, { at: 0.3, dur: 1.6, ease: ease.linear });
  const exTag = ch('exTag');
  tl.tween(exTag, 1, { at: voice.on(0, 'natural-language'), dur: 0.5, ease: ease.enter });
  const hi = ch('hi'); // 0..3 highlights
  tl.tween(hi, 1, { at: voice.on(0, 'variables') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hi, 2, { at: voice.on(0, 'objective') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hi, 3, { at: voice.on(0, 'constraints') - 0.1, dur: 0.4, ease: ease.enter });

  // line 1: into Python
  const code = ch('code');
  tl.tween(code, 1, { at: voice.on(1, 'executable'), dur: 1.4, ease: ease.linear });
  const gurobi = ch('gurobi');
  tl.tween(gurobi, 1, { at: voice.on(1, 'Gurobi'), dur: 0.5, ease: ease.enter });

  // line 2: the plane
  const tPlane = voice.on(2, 'constraints');
  const plane = ch('plane');
  tl.tween(plane, 1, { at: voice.at(2) + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(gurobi, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(exTag, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  const lines = ch('lines');
  tl.tween(lines, 1, { at: tPlane, dur: 0.9, ease: ease.draw });
  const region = ch('region');
  tl.tween(region, 1, { at: voice.on(2, 'feasible') - 0.1, dur: 0.7, ease: ease.enter });
  const dot = ch('dot'); // 0 none, 1 landed outside
  tl.tween(dot, 1, { at: voice.on(2, 'plausible'), dur: 0.9, ease: ease.pop });
  const outLbl = ch('outLbl');
  tl.tween(outLbl, 1, { at: voice.on(2, 'outside'), dur: 0.5, ease: ease.enter });

  // line 3: similarity applauds, the solver says no
  const bubble = ch('bubble');
  tl.tween(bubble, 1, { at: voice.at(3), dur: 0.6, ease: ease.pop });
  const gear = ch('gear');
  tl.tween(gear, 1, { at: voice.on(3, 'Solver') - 0.1, dur: 0.5, ease: ease.enter });
  const red = ch('red');
  tl.tween(red, 1, { at: voice.on(3, 'infeasible'), dur: 0.6, ease: ease.linear });
  const tE3 = voice.end(3);

  // line 4: a valid answer on the optimum
  const tValid = voice.on(4, 'valid');
  tl.tween(red, 0, { at: tValid, dur: 0.4, ease: ease.move });
  tl.tween(bubble, 0, { at: tValid, dur: 0.4, ease: ease.move });
  tl.tween(outLbl, 0, { at: tValid, dur: 0.3, ease: ease.move });
  void tE3;
  const move = ch('move'); // 0 outside, 1 inside, 2 on the optimum
  tl.tween(move, 1, { at: voice.on(4, 'satisfies'), dur: 0.9, ease: ease.move });
  const iso = ch('iso');
  tl.tween(iso, 1, { at: voice.on(4, 'reaches'), dur: 1.0, ease: ease.move });
  tl.tween(move, 2, { at: voice.on(4, 'reference') - 0.1, dur: 0.7, ease: ease.move });
  const ref = ch('ref');
  tl.tween(ref, 1, { at: voice.on(4, 'reference') - 0.1, dur: 0.5, ease: ease.enter });
  const green = ch('green');
  tl.tween(green, 1, { at: voice.on(4, 'objective'), dur: 0.6, ease: ease.linear });
  const test = ch('test');
  tl.tween(test, 1, { at: voice.on(4, 'objective') + 0.2, dur: 0.5, ease: ease.enter });
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(4, 'lands'), dur: 1.0, ease: ease.linear });
  tl.tween(gear, 0, { at: voice.on(4, 'objective'), dur: 0.4, ease: ease.move });

  // line 5: four targets
  const tFour = voice.on(5, 'four targets');
  const split = ch('split');
  tl.tween(split, 1, { at: tFour - 0.1, dur: 1.1, ease: ease.move });
  for (const c of [region, lines, green, test, ref, iso, dot, plane]) tl.tween(c, c === plane ? 1 : 0, { at: tFour - 0.15, dur: 0.4, ease: ease.move });
  const names = ch('names');
  tl.tween(names, 1, { at: tFour + 0.3, dur: 0.6, ease: ease.linear });
  const solver3 = ch('solver3');
  tl.tween(solver3, 1, { at: voice.on(5, 'Three'), dur: 0.8, ease: ease.linear });
  const struct = ch('struct');
  tl.tween(struct, 1, { at: voice.on(5, 'B4O-ORGEval'), dur: 0.6, ease: ease.enter });
  const match = ch('match');
  tl.tween(match, 1, { at: voice.on(5, 'compares'), dur: 0.9, ease: ease.draw });
  const tE5 = voice.end(5);
  for (const c of [solver3, struct, match]) tl.tween(c, 0, { at: tE5 + 0.35, dur: 0.45, ease: ease.move });

  // line 6: greedy, then sampling
  const greedy = ch('greedy');
  tl.tween(greedy, 1, { at: voice.on(6, 'decoded') - 0.1, dur: 1.2, ease: ease.draw });
  const paperLbl = ch('paperLbl');
  tl.tween(paperLbl, 1, { at: voice.on(6, 'Pass@1'), dur: 0.5, ease: ease.enter });
  const likeLbl = ch('likeLbl');
  tl.tween(likeLbl, 1, { at: voice.on(6, 'always'), dur: 0.5, ease: ease.enter });
  const sample = ch('sample');
  tl.tween(sample, 1, { at: voice.on(6, 'sampling'), dur: 1.3, ease: ease.draw });
  const temp = ch('temp');
  tl.tween(temp, 1, { at: voice.on(6, 'temperature'), dur: 0.5, ease: ease.enter });
  const differ = ch('differ');
  tl.tween(differ, 1, { at: voice.on(6, 'results'), dur: 0.8, ease: ease.linear });
  const tE6 = voice.end(6);
  for (const c of [greedy, paperLbl, likeLbl, sample, temp, differ]) tl.tween(c, 0, { at: tE6 + 0.35, dur: 0.45, ease: ease.move });

  // line 7: Pass@1
  const p1 = ch('p1');
  tl.tween(p1, 1, { at: voice.on(7, 'Pass@1') - 0.1, dur: 0.6, ease: ease.enter });
  const kind3 = ch('kind3'); // what a pass means under the first three tiles
  tl.tween(kind3, 1, { at: voice.on(7, 'three') - 0.1, dur: 0.7, ease: ease.enter });
  const kind1 = ch('kind1'); // and under the fourth
  tl.tween(kind1, 1, { at: voice.on(7, 'fourth') - 0.1, dur: 0.7, ease: ease.enter });
  const stamps = ch('stamps');
  tl.tween(stamps, 1, { at: voice.on(7, 'pass'), dur: 0.9, ease: ease.linear });
  const tE7 = voice.end(7);
  for (const c of [p1, stamps]) tl.tween(c, 0, { at: tE7 + 0.3, dur: 0.45, ease: ease.move });

  // line 8: the scores and their average
  const fill = ch('fill');
  tl.tween(fill, 1, { at: voice.on(8, 'averages'), dur: 1.6, ease: ease.linear });
  const avg = ch('avg');
  tl.tween(avg, 1, { at: voice.on(8, 'seventy-one'), dur: 1.1, ease: ease.move });
  const avgLbl = ch('avgLbl');
  tl.tween(avgLbl, 1, { at: voice.on(8, 'seventy-one'), dur: 0.6, ease: ease.enter });
  const sum = ch('sum');
  tl.tween(sum, 1, { at: voice.on(8, 'averages'), dur: 0.5, ease: ease.enter });
  const zero = ch('zero');
  tl.tween(zero, 1, { at: voice.on(8, 'zero-shot'), dur: 0.5, ease: ease.enter });
  const bench4 = ch('bench4');
  tl.tween(bench4, 1, { at: voice.on(8, 'those four'), dur: 0.9, ease: ease.linear });

  // line 9: the recap, then the last words
  const recap = ch('recap'); // 0..4
  tl.tween(recap, 1, { at: voice.on(9, 'structured') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recap, 2, { at: voice.on(9, 'training') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recap, 3, { at: voice.on(9, 'one shuffle') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(recap, 4, { at: voice.on(9, 'solver') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(zero, 0, { at: voice.on(9, 'structured') - 0.2, dur: 0.35, ease: ease.move });
  tl.tween(sum, 0, { at: voice.on(9, 'structured') - 0.2, dur: 0.35, ease: ease.move });
  const loop = ch('loop');
  tl.tween(loop, 1, { at: voice.on(9, 'last') - 0.1, dur: 0.8, ease: ease.draw });
  const last = ch('last');
  tl.tween(last, 1, { at: voice.end(9) + 0.2, dur: 0.6, ease: ease.enter });

  return {
    tl, life, card, prose, exTag, hi, code, gurobi, plane, lines, region, dot, outLbl, bubble, gear, red, move, iso,
    ref, green, test, pulse, split, names, solver3, struct, match, greedy, paperLbl, likeLbl, sample, temp, differ, p1,
    kind3, kind1, stamps, fill, avg, avgLbl, sum, zero, bench4, recap, loop, last,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces
function Gear({ x, y, r, a, color, o = 1 }: { x: number; y: number; r: number; a: number; color: string; o?: number }) {
  if (o <= 0.002) return null;
  const teeth: ReactNode[] = [];
  for (let k = 0; k < 8; k++) {
    teeth.push(<rect key={k} x={-r * 0.16} y={-r * 1.18} width={r * 0.32} height={r * 0.4} rx={2} fill={color} transform={`rotate(${k * 45})`} />);
  }
  return (
    <g opacity={o} transform={`translate(${x} ${y}) rotate(${a})`}>
      {teeth}
      <circle r={r} fill={color} />
      <circle r={r * 0.42} fill="#0b1220" />
    </g>
  );
}

// ------------------------------------------------------------------ render
export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof typeof scene>(k: K) => s.get(scene[k] as never) as number;
  const t = g('life');
  const card = g('card');
  const code = g('code');
  const plane = g('plane');
  const split = g('split');
  const out: ReactNode[] = [];

  // ---------------------------------------------------------------- the card / plane / tiles frame
  // card rect -> plane rect -> four tiles
  const planeRect = { x: PL.x0 - 50, y: PL.y0 - PL.h - 40, w: PL.w + 110, h: PL.h + 80 };
  const cardRect = { x: lerp(CARD.x, planeRect.x, smooth(plane)), y: lerp(CARD.y, planeRect.y, smooth(plane)), w: lerp(CARD.w, planeRect.w, smooth(plane)), h: lerp(CARD.h, planeRect.h, smooth(plane)) };
  if (split < 0.999 && card > 0.01) {
    const cardFill = code > 0.5 ? '#0a0f1a' : '#f1efe8';
    const o = card * (1 - seg(split, 0, 0.3));
    out.push(
      <g key="card" opacity={o}>
        <rect x={cardRect.x + 8} y={cardRect.y + 10} width={cardRect.w} height={cardRect.h} rx={18} fill="#000" opacity={0.35 * (1 - plane)} />
        <rect x={cardRect.x} y={cardRect.y} width={cardRect.w} height={cardRect.h} rx={18} fill={cardFill} fillOpacity={lerp(code > 0.5 ? 0.95 : 0.1, 0.0, smooth(plane))} stroke={code > 0.5 ? C.muted : '#e7e2d3'} strokeWidth={2} strokeOpacity={lerp(0.8, 0.0, smooth(plane))} />
        {plane < 0.5 && (
          <rect x={cardRect.x + 4 + ((t * 90) % (cardRect.w - 168))} y={cardRect.y + 2} width={160} height={cardRect.h - 4} fill={`url(#${ID}-sheen)`} opacity={1 - plane * 2} />
        )}
      </g>,
    );
  }
  // tiles grow out of the plane
  if (split > 0.001) {
    for (let i = 0; i < 4; i++) {
      const u = smooth(stag(split, i, 4, 1.5));
      const x = lerp(planeRect.x + (planeRect.w / 4) * i, tileX(i), u);
      const w = lerp(planeRect.w / 4 - 6, TILE.w, u);
      const y = lerp(planeRect.y, TILE.top, u);
      const h = lerp(planeRect.h, BAR_H, u);
      out.push(<rect key={`tile${i}`} x={x} y={y} width={w} height={h} rx={14} fill={C.good} fillOpacity={0.05} stroke={C.gate} strokeWidth={2} strokeOpacity={0.6} />);
    }
  }

  // ---------------------------------------------------------------- prose and code
  const prose = g('prose');
  const hi = g('hi');
  if (card > 0.01 && plane < 1) {
    PROSE.forEach((p, i) => {
      const o = stag(prose, i, 3, 1) * (1 - seg(code, 0, 0.12));
      if (o <= 0.002) return;
      const lit = clamp01(hi - i);
      const y = PROSE_Y[i];
      const pre = p.pre.length * 34 * (p.pre.includes('share of') ? 0.465 : 0.5); // narrow letters in that line
      const hw = p.hi.length * 34 * 0.47;
      out.push(
        <g key={`p${i}`} opacity={o}>
          {lit > 0.01 && <rect x={PX + pre - 6} y={y - 24} width={hw + 12} height={46} rx={8} fill={p.col} opacity={0.22 * lit} />}
          <text x={PX} y={y} fontSize={34} fontFamily="Georgia, serif" fill="#f5f1e6" dominantBaseline="middle">
            {p.pre}
            <tspan fill={lit > 0.5 ? p.col : '#f5f1e6'} fontWeight={lit > 0.5 ? 700 : 400}>{p.hi}</tspan>
            {p.post}
          </text>
          <T x={PX + pre + hw / 2} y={y + 38} size={24} anchor="middle" weight={700} color={p.col} o={lit}>
            {p.tag}
          </T>
        </g>,
      );
    });
    CODE.forEach((c, i) => {
      const o = stag(seg(code, 0.12, 1), i, CODE.length, 2) * (1 - seg(plane, 0, 0.5));
      if (o <= 0.002) return;
      out.push(
        <T key={`c${i}`} x={CARD.x + 48} y={CODE_Y(i)} size={26} mono weight={500} color={c.col ?? C.text} o={o}>
          {c.text}
        </T>,
      );
    });
  }
  out.push(
    <T key="ex" x={CARD.x} y={CARD.y - 30} size={24} color={C.muted} weight={600} o={g('exTag')}>
      an example problem (made up)
    </T>,
  );
  const gurobi = g('gurobi');
  out.push(
    <T key="gur" x={640} y={CARD.y + CARD.h + 44} size={28} anchor="middle" weight={700} o={gurobi}>
      Gurobi = a solver program; the prompt asks for its Python
    </T>,
  );

  // ---------------------------------------------------------------- the plane
  const lines = g('lines');
  const region = g('region');
  const dotU = g('dot');
  const red = g('red');
  const green = g('green');
  const moveU = g('move');
  const iso = g('iso');
  const ref = g('ref');
  if (plane > 0.3 && split < 1) {
    const po = seg(plane, 0.3, 1) * (1 - seg(split, 0, 0.25));
    out.push(
      <g key="axes" opacity={po}>
        <line x1={PU(0)} y1={PV(0)} x2={PU(1.12)} y2={PV(0)} stroke={C.muted} strokeWidth={2} />
        <line x1={PU(0)} y1={PV(0)} x2={PU(0)} y2={PV(1.08)} stroke={C.muted} strokeWidth={2} />
        <T x={PU(1.12)} y={PV(0) + 26} size={24} anchor="end" color={C.muted} weight={600}>share of A</T>
        <T x={PU(0) - 12} y={PV(1.08) - 4} size={24} anchor="start" color={C.muted} weight={600}>
          <tspan dx={14}>share of B</tspan>
        </T>
        <T x={PU(0)} y={PV(0) + 56} size={22} color={C.muted} weight={500}>a sketch, not data</T>
      </g>,
    );
    if (region > 0.01) {
      const pts = REGION.map(([u, v]) => `${PU(u)},${PV(v)}`).join(' ');
      out.push(
        <g key="region" opacity={region * (1 - seg(split, 0, 0.25))}>
          <polygon points={pts} fill={`url(#${ID}-region)`} stroke={C.good} strokeWidth={2.5} />
          <T x={PU(0.38)} y={PV(0.52)} size={30} anchor="middle" weight={800} color={C.good}>feasible region</T>
          <T x={PU(0.38)} y={PV(0.52) + 34} size={22} anchor="middle" weight={600} color={C.text}>obeys every constraint</T>
        </g>,
      );
    }
    if (lines > 0.01) {
      const L = (x1: number, y1: number, x2: number, y2: number, k: string) => {
        const ex = lerp(x1, x2, lines);
        const ey = lerp(y1, y2, lines);
        return <line key={k} x1={x1} y1={y1} x2={ex} y2={ey} stroke={CON} strokeWidth={3} opacity={0.9} />;
      };
      out.push(
        <g key="cons" opacity={1 - seg(split, 0, 0.25)}>
          {L(PU(0.9), PV(-0.04), PU(0.9), PV(1.05), 'a')}
          {L(PU(1.0), PV(0.2), PU(0.4), PV(1.1), 'b')}
          {L(PU(-0.02), PV(0.95), PU(1.1), PV(0.95), 'c')}
          <T x={PU(1.1)} y={PV(0.95) - 20} size={22} anchor="end" color={CON} weight={700} o={lines}>constraints</T>
        </g>,
      );
    }
    if (iso > 0.01) {
      const k = lerp(1.0, 2.15, iso);
      const l = isoLine(k);
      out.push(
        <g key="iso" opacity={Math.min(1, iso * 3) * (1 - seg(split, 0, 0.25))}>
          <line {...l} stroke={OBJ} strokeWidth={3} strokeDasharray="10 7" />
          <T x={l.x1 + 8} y={l.y1 - 18} size={22} color={OBJ} weight={700}>objective</T>
        </g>,
      );
    }
    if (ref > 0.01) {
      out.push(
        <g key="ref" opacity={ref * (1 - seg(split, 0, 0.25))}>
          <circle cx={PU(OPT[0])} cy={PV(OPT[1])} r={20} fill="none" stroke={C.text} strokeWidth={2.5} strokeDasharray="5 4" />
          <T x={PU(OPT[0]) - 26} y={PV(OPT[1]) + 36} size={22} anchor="end" color={C.text} weight={700}>reference</T>
        </g>,
      );
    }
    // the answer dot
    if (dotU > 0.01) {
      const m1 = smooth(clamp01(moveU));
      const m2 = smooth(clamp01(moveU - 1));
      const ux = lerp(lerp(BAD[0], INSIDE[0], m1), OPT[0], m2);
      const vy = lerp(lerp(BAD[1], INSIDE[1], m1), OPT[1], m2);
      const x = PU(ux);
      const y = lerp(PV(vy) - 260, PV(vy), popS(clamp01(dotU)));
      const col = red > 0.5 ? C.bad : green > 0.5 ? C.good : C.orange;
      const pulse = g('pulse');
      out.push(
        <g key="dot" opacity={clamp01(dotU * 2) * (1 - seg(split, 0, 0.25))}>
          <Glow x={x} y={y} r={44} color={col} />
          {pulse > 0.01 && pulse < 1 && <circle cx={x} cy={y} r={lerp(14, 70, pulse)} fill="none" stroke={C.good} strokeWidth={3} opacity={1 - pulse} />}
          <circle cx={x} cy={y} r={13} fill={col} stroke="#fff" strokeWidth={2.5} />
        </g>,
      );
      const outLbl = g('outLbl');
      out.push(
        <g key="outl" opacity={outLbl}>
          <T x={PU(BAD[0]) + 26} y={PV(BAD[1]) - 30} size={26} weight={700} color={C.orange}>plausible,</T>
          <T x={PU(BAD[0]) + 26} y={PV(BAD[1]) + 2} size={26} weight={700} color={C.orange}>but outside</T>
        </g>,
      );
      const gear = g('gear');
      out.push(<Gear key="gear" x={x - 44} y={y - 44} r={18} a={t * 120} color={C.gate} o={gear * (1 - seg(split, 0, 0.25))} />);
    }
  }
  // verdict column (right)
  const bubble = g('bubble');
  if (bubble > 0.01) {
    const sc = popS(bubble);
    out.push(
      <g key="bubble" opacity={clamp01(bubble * 2)} transform={`translate(1046 140) scale(${sc})`}>
        <rect x={-170} y={-44} width={350} height={88} rx={22} fill="#141b2b" stroke={C.muted} strokeWidth={2} />
        <path d="M -170 10 L -200 36 L -170 28 Z" fill="#141b2b" stroke={C.muted} strokeWidth={2} />
        <path d="M -140 6 l 0 22 l 10 0 l 0 -22 Z M -128 26 l 20 0 c 8 0 10 -6 10 -10 l 2 -12 c 0 -6 -4 -8 -8 -8 l -10 0 l 2 -12 c 0 -8 -10 -10 -12 -2 l -4 12 Z" fill={C.amber} />
        <T x={-80} y={-12} size={24} weight={600} color={C.muted}>text similarity:</T>
        <T x={-80} y={18} size={28} weight={800} color={C.amber}>looks right</T>
      </g>,
    );
  }
  out.push(<Stamp key="red" x={900} y={330} r={42} pass={false} u={red} word="INFEASIBLE" wordSize={32} />);
  if (red > 0.01) out.push(<T key="solverl" x={958} y={284} size={24} weight={700} color={C.muted} o={red}>solver:</T>);
  out.push(<Stamp key="green" x={890} y={260} r={42} pass u={green} word="OPTIMAL" wordSize={32} />);
  const test = g('test');
  if (test > 0.01) {
    out.push(
      <g key="test" opacity={test}>
        <T x={850} y={372} size={28} mono weight={700}>|answer − reference|</T>
        <T x={850} y={410} size={28} mono weight={700}>≤ 1e-6</T>
        <T x={850} y={454} size={22} weight={600} color={C.muted}>an example: reference 120,</T>
        <T x={850} y={482} size={22} weight={600} color={C.muted}>answer 120, error 0</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- tiles: names, content, bars
  const names = g('names');
  const fill = g('fill');
  const bench4 = g('bench4');
  if (split > 0.01) {
    BENCH.forEach((b, i) => {
      const cx = tileX(i) + TILE.w / 2;
      out.push(
        <T key={`n${i}`} x={cx} y={TILE.top - 24} size={26} anchor="middle" weight={700} o={stag(names, i, 4, 1.5)} color={bench4 > 0 && bench4 < 1 && Math.abs(bench4 * 4 - i - 0.5) < 0.5 ? C.good : C.text}>
          {b.name}
        </T>,
      );
      const u = smooth(stag(fill, i, 4, 2));
      if (u > 0.001) {
        const v = b.score * u;
        const y = scoreY(v);
        out.push(
          <g key={`bar${i}`}>
            <rect x={tileX(i) + 4} y={y} width={TILE.w - 8} height={TILE.base - y - 2} rx={10} fill={i === 3 ? C.tape : `url(#${ID}-bar)`} />
            <T x={cx} y={y + 30} size={30} anchor="middle" weight={800} color="#05261a">{v.toFixed(2)}</T>
          </g>,
        );
      }
    });
  }
  // three solvers, one structure
  const solver3 = g('solver3');
  const struct = g('struct');
  const match = g('match');
  if (solver3 > 0.01) {
    for (let i = 0; i < 3; i++) {
      const o = stag(solver3, i, 3, 1);
      const cx = tileX(i) + TILE.w / 2;
      out.push(
        <g key={`s3${i}`} opacity={o}>
          <rect x={cx - 44} y={220} width={88} height={60} rx={8} fill="#0a0f1a" stroke={C.muted} strokeWidth={2} />
          {[0, 1, 2].map((q) => (
            <line key={q} x1={cx - 32} y1={236 + q * 14} x2={cx + 20 - q * 12} y2={236 + q * 14} stroke={[VAR, OBJ, CON][q]} strokeWidth={4} strokeLinecap="round" />
          ))}
          <Gear x={cx} y={340} r={26} a={t * 90 + i * 20} color={C.gate} />
          <line x1={cx} y1={282} x2={cx} y2={306} stroke={C.muted} strokeWidth={2.5} />
        </g>,
      );
    }
    out.push(
      <g key="b3" opacity={solver3}>
        <path d={braceH(tileX(0) + 6, tileX(2) + TILE.w - 6, 84, 12, true)} fill="none" stroke={C.muted} strokeWidth={2} />
        <T x={(tileX(0) + tileX(2) + TILE.w) / 2} y={62} size={28} anchor="middle" weight={700}>3 run the code in a solver</T>
      </g>,
    );
  }
  if (struct > 0.01) {
    const cx = tileX(3) + TILE.w / 2;
    const graph = (ox: number, col: string) => {
      const P = [
        [0, -50],
        [-26, -10],
        [26, -10],
        [-14, 34],
        [20, 40],
      ];
      return { P: P.map(([x, y]) => [ox + x * 0.9, 300 + y]), col };
    };
    const A = graph(cx - 40, C.orange);
    const B = graph(cx + 40, C.tape);
    const E = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
      [1, 2],
    ];
    out.push(
      <g key="struct" opacity={struct}>
        {[A, B].map((G, gi) => (
          <g key={gi}>
            {E.map(([a, b], k) => (
              <line key={k} x1={G.P[a][0]} y1={G.P[a][1]} x2={G.P[b][0]} y2={G.P[b][1]} stroke={G.col} strokeWidth={2.5} opacity={0.8} />
            ))}
            {G.P.map(([x, y], k) => (
              <circle key={k} cx={x} cy={y} r={7} fill={G.col} />
            ))}
          </g>
        ))}
        {A.P.map(([x, y], k) => {
          const u = stag(match, k, 5, 1.5);
          if (u <= 0) return null;
          return <line key={`m${k}`} x1={x} y1={y} x2={lerp(x, B.P[k][0], u)} y2={lerp(y, B.P[k][1], u)} stroke={C.text} strokeWidth={1.5} strokeDasharray="3 3" />;
        })}
        <path d={braceH(tileX(3) + 6, tileX(3) + TILE.w - 6, 84, 12, true)} fill="none" stroke={C.muted} strokeWidth={2} />
        <T x={cx} y={62} size={28} anchor="middle" weight={700}>compares structure</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- greedy vs sampling
  const greedy = g('greedy');
  const sample = g('sample');
  if (greedy > 0.01) {
    const n = PATH_X.length;
    const gp: ReactNode[] = [];
    for (let k = 0; k < n; k++) {
      const u = stag(greedy, k, n, 1);
      if (u <= 0) continue;
      const x = PATH_X[k];
      if (k > 0) gp.push(<line key={`gl${k}`} x1={PATH_X[k - 1]} y1={PATH_Y} x2={lerp(PATH_X[k - 1], x, u)} y2={PATH_Y} stroke={C.text} strokeWidth={4} />);
      // other words not taken
      if (k < n - 1) {
        gp.push(<line key={`a${k}`} x1={x} y1={PATH_Y} x2={x + 40} y2={PATH_Y - 34} stroke={C.muted} strokeWidth={2} opacity={0.6 * u} />);
        gp.push(<line key={`b${k}`} x1={x} y1={PATH_Y} x2={x + 40} y2={PATH_Y + 34} stroke={C.muted} strokeWidth={2} opacity={0.6 * u} />);
      }
      gp.push(<circle key={`gn${k}`} cx={x} cy={PATH_Y} r={10} fill={C.text} opacity={u} />);
    }
    out.push(<g key="greedy">{gp}</g>);
    out.push(
      <g key="gl">
        <T x={PATH_X[0]} y={PATH_Y - 70} size={28} weight={700} o={g('likeLbl')}>greedy: always the likeliest next word</T>
      </g>,
    );
  }
  if (sample > 0.01) {
    const runs: ReactNode[] = [];
    const cols = ['#fdba74', C.orange, '#ea580c'];
    RUNS.forEach((run, r) => {
      const pts = run.map((dy, k) => [PATH_X[k], PATH_Y + dy * 42]);
      for (let k = 1; k < pts.length; k++) {
        const u = stag(sample, k - 1, pts.length - 1, 1);
        if (u <= 0) continue;
        runs.push(<line key={`r${r}-${k}`} x1={pts[k - 1][0]} y1={pts[k - 1][1]} x2={lerp(pts[k - 1][0], pts[k][0], u)} y2={lerp(pts[k - 1][1], pts[k][1], u)} stroke={cols[r]} strokeWidth={3} opacity={0.9} />);
        if (u >= 1 && run[k] !== run[k - 1]) {
          // a die where this run turns away
          const [x, y] = pts[k - 1];
          runs.push(<rect key={`d${r}-${k}`} x={x - 8} y={y - 8} width={16} height={16} rx={3} fill="#0b1220" stroke={cols[r]} strokeWidth={2} />);
          runs.push(<circle key={`dp${r}-${k}`} cx={x} cy={y} r={2.4} fill={cols[r]} />);
        }
      }
    });
    out.push(<g key="runs">{runs}</g>);
    const differ = g('differ');
    if (differ > 0.01) {
      const ends = RUNS.map((run) => PATH_Y + run[run.length - 1] * 42);
      [true, false, true].forEach((pass, r) => out.push(<Stamp key={`ds${r}`} x={PATH_X[6] + 46} y={ends[r]} r={16} pass={pass} u={stag(differ, r, 3, 1)} />));
    }
  }
  const paperLbl = g('paperLbl');
  const temp = g('temp');
  if (paperLbl > 0.01 || temp > 0.01) {
    out.push(
      <g key="settings">
        <T x={930} y={176} size={26} weight={600} color={C.muted} o={paperLbl}>paper:</T>
        <T x={930} y={210} size={30} weight={800} o={paperLbl}>greedy, Pass@1</T>
        <T x={930} y={286} size={26} weight={600} color={C.muted} o={temp}>runner default:</T>
        <T x={930} y={326} size={30} weight={800} color={C.orange} o={temp}>sampling at 0.6</T>
        <T x={930} y={366} size={24} weight={600} color={C.muted} o={temp}>temperature, seed 42</T>
        <T x={930} y={430} size={26} weight={700} color={C.amber} o={g('differ')}>results depend on settings</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- Pass@1
  const p1 = g('p1');
  const stamps = g('stamps');
  if (p1 > 0.01) {
    const outcome = [true, false, true, true];
    BENCH.forEach((_, i) => {
      const cx = tileX(i) + TILE.w / 2;
      const o = stag(p1, i, 4, 1.5);
      out.push(
        <g key={`p1${i}`} opacity={o}>
          <rect x={cx - 52} y={220} width={104} height={70} rx={10} fill="#0a0f1a" stroke={C.text} strokeWidth={2} />
          {[0, 1, 2].map((q) => (
            <line key={q} x1={cx - 38} y1={238 + q * 16} x2={cx + 30 - q * 14} y2={238 + q * 16} stroke={[VAR, OBJ, CON][q]} strokeWidth={4} strokeLinecap="round" />
          ))}
        </g>,
      );
      out.push(<Stamp key={`p1s${i}`} x={cx + 48} y={220} r={22} pass={outcome[i]} u={stag(stamps, i, 4, 1.5)} o={o} />);
    });
    out.push(
      <g key="p1l" opacity={p1}>
        <T x={(TILE.x0 + tileX(3) + TILE.w) / 2} y={66} size={30} anchor="middle" weight={800}>Pass@1 = share that pass on the first answer</T>
        <T x={872} y={255} size={28} weight={700}>1 answer each</T>
        <T x={872} y={296} size={22} weight={600} color={C.muted} o={g('stamps')}>stamps: an example</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- two kinds of score, under the tiles
  const kind3 = g('kind3');
  const kind1 = g('kind1');
  if (kind3 > 0.01) {
    out.push(
      <g key="kind3" opacity={kind3}>
        <path d={braceH(tileX(0) + 6, tileX(2) + TILE.w - 6, TILE.base + 10, 12, true)} fill="none" stroke={C.good} strokeWidth={2} />
        <T x={(tileX(0) + tileX(2) + TILE.w) / 2} y={TILE.base + 54} size={24} anchor="middle" weight={700} color={C.good}>solver returns the reference value</T>
      </g>,
    );
  }
  if (kind1 > 0.01) {
    out.push(
      <g key="kind1" opacity={kind1}>
        <path d={braceH(tileX(3) + 6, tileX(3) + TILE.w - 6, TILE.base + 10, 12, true)} fill="none" stroke={C.tape} strokeWidth={2} />
        <T x={tileX(3) + TILE.w / 2} y={TILE.base + 54} size={24} anchor="middle" weight={700} color={C.tape}>same structure</T>
      </g>,
    );
  }

  // ---------------------------------------------------------------- the average
  const avg = g('avg');
  const avgLbl = g('avgLbl');
  if (avg > 0.01) {
    const y = scoreY(AVG);
    const x1 = lerp(TILE.x0 - 10, tileX(3) + TILE.w + 14, avg);
    out.push(<line key="avg" x1={TILE.x0 - 10} y1={y} x2={x1} y2={y} stroke={C.text} strokeWidth={3} strokeDasharray="12 6" />);
  }
  if (avgLbl > 0.01) {
    const y = scoreY(AVG);
    out.push(
      <g key="avgl" opacity={avgLbl}>
        <T x={900} y={y - 6} size={84} weight={800} color={C.good}>71.81%</T>
        <T x={904} y={y + 50} size={24} weight={600} color={C.muted}>average zero-shot Pass@1</T>
      </g>,
    );
  }
  out.push(
    <T key="sum" x={(TILE.x0 + tileX(3) + TILE.w) / 2} y={66} size={24} anchor="middle" mono weight={600} o={g('sum')}>
      (89.52 + 67.12 + 71.22 + 59.39) / 4 = 71.81
    </T>,
  );
  out.push(
    <g key="zero" opacity={g('zero')}>
      <T x={904} y={y0Zero()} size={24} weight={700} color={C.text}>zero-shot =</T>
      <T x={904} y={y0Zero() + 30} size={24} weight={600} color={C.text}>no worked examples</T>
    </g>,
  );

  // ---------------------------------------------------------------- recap
  const recap = g('recap');
  if (recap > 0.01) {
    const items = ['example', 'training', 'shuffle', 'solver'];
    const RY = (k: number) => 330 + k * 44;
    const RX = 920;
    items.forEach((w, k) => {
      const o = clamp01(recap - k);
      if (o <= 0) return;
      const y = RY(k);
      let icon: ReactNode;
      if (k === 0) icon = <Hex x={RX} y={y} r={14} color={C.tape} fillO={0.5} sw={2} />;
      else if (k === 1)
        icon = (
          <g>
            {[0, 1, 2, 3].map((q) => (
              <Chip key={q} id={ID} x={RX - 7 + (q % 2) * 14} y={y - 7 + Math.floor(q / 2) * 14} w={12} h={12} lit={0.5} />
            ))}
          </g>
        );
      else if (k === 2)
        icon = (
          <g>
            <rect x={RX - 18} y={y - 9} width={36} height={18} rx={4} fill={C.tapeDeep} stroke={C.tape} strokeWidth={2} />
            {[0, 1, 2].map((q) => (
              <line key={q} x1={RX - 9 + q * 9} y1={y - 9} x2={RX - 9 + q * 9} y2={y + 9} stroke={C.tape} strokeWidth={1.5} />
            ))}
          </g>
        );
      else icon = <Stamp x={RX} y={y} r={14} pass u={1} />;
      out.push(
        <g key={`rc${k}`} opacity={o}>
          {icon}
          <T x={RX + 30} y={y} size={26} weight={700} color={k === 3 ? C.good : C.text}>{w}</T>
          {k > 0 && <line x1={RX} y1={RY(k - 1) + 18} x2={RX} y2={y - 18} stroke={C.muted} strokeWidth={2} />}
        </g>,
      );
    });
    out.push(<Glow key="trav" x={RX} y={lerp(RY(0), RY(3), clamp01((recap - 1) / 3))} r={34} color={C.tape} o={0.9 * (1 - g('loop'))} />);
    const loop = g('loop');
    if (loop > 0.01) {
      out.push(<rect key="loop" x={RX - 30} y={RY(3) - 24} width={160} height={48} rx={12} fill="none" stroke={C.good} strokeWidth={3} strokeDasharray={`${loop * 420} 420`} />);
    }
  }
  const last = g('last');
  out.push(
    <T key="last" x={(TILE.x0 + tileX(3) + TILE.w) / 2} y={66} size={36} anchor="middle" weight={800} o={last} color={C.text}>
      plausible is not feasible
    </T>,
  );

  return (
    <g>
      <defs>
        <ChipDefs id={ID} />
        <linearGradient id={`${ID}-region`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34d399" stopOpacity={0.45} />
          <stop offset="1" stopColor="#34d399" stopOpacity={0.15} />
        </linearGradient>
        <linearGradient id={`${ID}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.06} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${ID}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <radialGradient id={`${ID}-bg`} cx="0.45" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#34d399" stopOpacity={0.08} />
          <stop offset="1" stopColor="#34d399" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-bg)`} />
      {out}
    </g>
  );
}
function y0Zero(): number {
  return scoreY(AVG) + 86;
}

export const vizScene = () => scene;
