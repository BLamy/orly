// Training T-Rex, chapter 2: eight servers race to write one shuffle index; node 0 alone builds it, shuffles it with
// seed 1234, drafts it under a temporary name, swaps it in whole, plants a ready flag, and the others join one by one.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import { C, ChipDefs, Glow, NodeBlock, Stamp, T, braceH, clamp01, lerp, popS, seg, smooth, stag } from './cast';

const voice = voiceTrack(recording);
const ID = 'slai-t-rex-2';

// ------------------------------------------------------------------ geometry
const NODE_X = Array.from({ length: 8 }, (_, k) => 640 + (k - 3.5) * 140);
const NODE_Y = 140;
const NODE_DOWN = 196;
const TX = 250; // tape left
const TW = 940; // tape width
const TY = 330; // tape centre (the final index file)
const TH = 56;
const DY = 440; // the draft lane
const NC = 30; // cells in the example
const CW = TW / NC;
const cellX = (q: number) => TX + CW * q + CW / 2;

// the example: 10 documents, 25 samples needed, 3 passes
const ORDERS = [
  [7, 2, 9, 1, 4, 0, 8, 3, 6, 5],
  [4, 1, 7, 9, 2, 0, 6, 8, 5, 3],
  [2, 8, 5, 0, 9, 3, 7, 1, 6, 4],
];
const PASS_COL = ['#60a5fa', '#3b82f6', '#93c5fd'];
// when each waiting node's 5-second clock next ticks (seconds after the clocks start)
const TICK = [0, 1.55, 3.4, 2.2, 4.1, 2.75, 1.95, 3.85];

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const tapeIn = ch('tapeIn');
  tl.tween(tapeIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const nameLbl = ch('nameLbl');
  tl.tween(nameLbl, 1, { at: voice.on(0, 'shuffle index') - 0.1, dur: 0.5, ease: ease.enter });
  const nodesIn = ch('nodesIn');
  tl.tween(nodesIn, 1, { at: 0.15, dur: 1.2, ease: ease.linear });
  const race = ch('race');
  tl.tween(race, 1, { at: voice.on(0, 'race'), dur: 1.0, ease: ease.linear });

  // line 1
  const sw = ch('sw');
  tl.tween(sw, 1, { at: voice.on(1, 'PREPARE'), dur: 0.5, ease: ease.enter });
  const swOn = ch('swOn');
  tl.tween(swOn, 1, { at: voice.on(1, 'set to one'), dur: 0.35, ease: ease.move });
  tl.tween(race, 0, { at: voice.on(1, 'stops'), dur: 0.6, ease: ease.move });
  const builder = ch('builder');
  tl.tween(builder, 1, { at: voice.on(1, 'Node zero'), dur: 0.6, ease: ease.enter });
  const readers = ch('readers');
  tl.tween(readers, 1, { at: voice.on(1, 'readers'), dur: 0.6, ease: ease.enter });
  tl.tween(sw, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });

  // line 2: iterations x batch = 32,000
  const formula = ch('formula');
  tl.tween(formula, 1, { at: voice.on(2, 'training iterations') - 0.1, dur: 0.5, ease: ease.enter });
  const nums = ch('nums');
  tl.tween(nums, 1, { at: voice.on(2, 'multiplied'), dur: 0.5, ease: ease.enter });
  const fill32 = ch('fill32');
  tl.tween(fill32, 1, { at: voice.on(2, 'global'), dur: 1.0, ease: ease.move });
  const tEx = voice.on(3, 'identifiers');
  tl.tween(formula, 0, { at: tEx, dur: 0.4, ease: ease.move });
  tl.tween(nums, 0, { at: tEx, dur: 0.4, ease: ease.move });
  tl.tween(fill32, 0, { at: voice.at(3) - 0.1, dur: 0.4, ease: ease.move });

  // line 3: 3 passes of 10 documents
  const exLbl = ch('exLbl');
  tl.tween(exLbl, 1, { at: voice.at(3) + 0.1, dur: 0.5, ease: ease.enter });
  const write = ch('write'); // 0..30 cells written
  tl.tween(write, 10, { at: voice.at(3) + 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(write, 20, { at: voice.on(3, 'repeat'), dur: 0.8, ease: ease.linear });
  tl.tween(write, 30, { at: voice.on(3, 'tape') - 0.1, dur: 0.8, ease: ease.linear });
  const enough = ch('enough');
  tl.tween(enough, 1, { at: voice.on(3, 'at least'), dur: 0.6, ease: ease.enter });
  tl.tween(enough, 0, { at: voice.on(4, 'shuffles') - 0.3, dur: 0.4, ease: ease.move });

  // line 4: shuffle each pass, seed 1234, a second run matches
  const shuf = ch('shuf'); // 0..3 passes shuffled
  tl.tween(shuf, 1, { at: voice.on(4, 'shuffles'), dur: 0.7, ease: ease.move });
  tl.tween(shuf, 2, { at: voice.on(4, 'each pass'), dur: 0.7, ease: ease.move });
  tl.tween(shuf, 3, { at: voice.on(4, 'pass') + 0.35, dur: 0.7, ease: ease.move });
  const seed = ch('seed');
  tl.tween(seed, 1, { at: voice.on(4, 'Seed'), dur: 0.5, ease: ease.linear });
  const run2 = ch('run2');
  tl.tween(run2, 1, { at: voice.on(4, 'makes'), dur: 0.5, ease: ease.enter });
  const run2s = ch('run2s');
  tl.tween(run2s, 1, { at: voice.on(4, 'order'), dur: 0.6, ease: ease.move });
  const run2ok = ch('run2ok');
  tl.tween(run2ok, 1, { at: voice.on(4, 'reproducible'), dur: 0.5, ease: ease.linear });
  tl.tween(run2, 0, { at: voice.at(5) + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(run2ok, 0, { at: voice.at(5) + 0.4, dur: 0.4, ease: ease.move });

  // line 5: the draft under a temporary name
  const draft = ch('draft');
  tl.tween(draft, 1, { at: voice.on(5, 'temporary') - 0.1, dur: 0.9, ease: ease.move });
  const tmpLbl = ch('tmpLbl');
  tl.tween(tmpLbl, 1, { at: voice.on(5, 'temporary'), dur: 0.5, ease: ease.enter });
  const pid = ch('pid');
  tl.tween(pid, 1, { at: voice.on(5, 'process'), dur: 0.5, ease: ease.enter });

  // line 6: complete, then one atomic replace
  const complete = ch('complete');
  tl.tween(complete, 1, { at: voice.on(6, 'complete') - 0.1, dur: 0.9, ease: ease.linear });
  const swap = ch('swap');
  tl.tween(swap, 1, { at: voice.on(6, 'atomic'), dur: 0.55, ease: ease.move });
  const swapLbl = ch('swapLbl');
  tl.tween(swapLbl, 1, { at: voice.on(6, 'replace'), dur: 0.5, ease: ease.enter });
  tl.tween(swapLbl, 0, { at: voice.at(7) + 0.6, dur: 0.4, ease: ease.move });
  const node0Down = ch('node0Down');
  tl.tween(node0Down, 1, { at: voice.on(6, 'final'), dur: 0.8, ease: ease.move });

  // line 7: the ready flag, and a flag that proves nothing
  const flag = ch('flag');
  tl.tween(flag, 1, { at: voice.on(7, 'ready') - 0.1, dur: 0.6, ease: ease.pop });
  const fake = ch('fake');
  tl.tween(fake, 1, { at: voice.on(7, 'signal'), dur: 0.6, ease: ease.enter });
  const fakeX = ch('fakeX');
  tl.tween(fakeX, 1, { at: voice.on(7, 'not proof'), dur: 0.5, ease: ease.linear });
  tl.tween(fake, 0, { at: voice.end(7) + 0.5, dur: 0.4, ease: ease.move });
  tl.tween(fakeX, 0, { at: voice.end(7) + 0.5, dur: 0.4, ease: ease.move });

  // line 8: two checks, 5-second clocks, nodes leave one by one
  const chk1 = ch('chk1');
  tl.tween(chk1, 1, { at: voice.on(8, 'marker') - 0.1, dur: 0.5, ease: ease.linear });
  const chk2 = ch('chk2');
  tl.tween(chk2, 1, { at: voice.on(8, 'valid') - 0.1, dur: 0.5, ease: ease.linear });
  const clockT = voice.on(8, 'five') - 0.4;
  const clock = ch('clock'); // seconds since the clocks started
  tl.tween(clock, 6, { at: clockT, dur: 6, ease: ease.linear });
  const apart = ch('apart');
  tl.tween(apart, 1, { at: voice.on(8, 'apart'), dur: 0.5, ease: ease.enter });
  const tE8 = voice.end(8);
  tl.tween(chk1, 0, { at: tE8 + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(chk2, 0, { at: tE8 + 0.4, dur: 0.4, ease: ease.move });

  // line 9: one shuffle, one handoff, 128 readers
  const one1 = ch('one1');
  tl.tween(one1, 1, { at: voice.on(9, 'deterministic'), dur: 0.9, ease: ease.linear });
  const one2 = ch('one2');
  tl.tween(one2, 1, { at: voice.on(9, 'atomic'), dur: 0.9, ease: ease.linear });
  const lit = ch('lit');
  tl.tween(lit, 128, { at: voice.on(9, 'one hundred'), dur: 1.6, ease: ease.linear });
  const total = ch('total');
  tl.tween(total, 1, { at: voice.on(9, 'one hundred') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(apart, 0, { at: voice.on(9, 'one hundred') - 0.3, dur: 0.4, ease: ease.move });
  const rdv = ch('rdv');
  tl.tween(rdv, 1, { at: voice.on(9, 'rendezvous') - 0.15, dur: 0.75, ease: ease.linear });

  return {
    tl, life, tapeIn, nameLbl, nodesIn, race, sw, swOn, builder, readers, formula, nums, fill32, exLbl, write, enough,
    shuf, seed, run2, run2s, run2ok, draft, tmpLbl, pid, complete, swap, swapLbl, node0Down, flag, fake, fakeX, chk1,
    chk2, clock, apart, one1, one2, lit, total, rdv, clockT,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

function ClockIcon({ x, y, r, u, o, done }: { x: number; y: number; r: number; u: number; o: number; done: number }) {
  if (o <= 0.002) return null;
  const a = -Math.PI / 2 + u * Math.PI * 2;
  const large = u > 0.5 ? 1 : 0;
  const ex = x + r * Math.cos(a);
  const ey = y + r * Math.sin(a);
  const col = done > 0.5 ? C.good : C.tapeHi;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="#0b1220" stroke={C.muted} strokeWidth={2} opacity={0.95} />
      {u > 0.001 && u < 0.999 && <path d={`M ${x} ${y - r} A ${r} ${r} 0 ${large} 1 ${ex} ${ey}`} fill="none" stroke={col} strokeWidth={4} />}
      {u >= 0.999 && <circle cx={x} cy={y} r={r} fill="none" stroke={col} strokeWidth={4} />}
      <line x1={x} y1={y} x2={x + (r - 5) * Math.cos(a)} y2={y + (r - 5) * Math.sin(a)} stroke={C.text} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

function Pen({ x1, y1, x2, y2, color, o }: { x1: number; y1: number; x2: number; y2: number; color: string; o: number }) {
  if (o <= 0.002) return null;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = Math.cos(a);
  const ny = Math.sin(a);
  const bx = x2 - nx * 16;
  const by = y2 - ny * 16;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${bx - ny * 7},${by + nx * 7} ${bx + ny * 7},${by - nx * 7}`} fill={color} />
    </g>
  );
}

function Flag({ x, y, h, u, color, label }: { x: number; y: number; h: number; u: number; color: string; label: string }) {
  if (u <= 0.002) return null;
  const s = popS(u);
  return (
    <g opacity={clamp01(u * 2)}>
      <line x1={x} y1={y} x2={x} y2={y - h * s} stroke={C.text} strokeWidth={3} strokeLinecap="round" />
      <path d={`M ${x} ${y - h * s} L ${x - 46} ${y - h * s + 14} L ${x} ${y - h * s + 28} Z`} fill={color} />
      <T x={x - 56} y={y - h * s + 14} size={28} anchor="end" weight={800} color={color} mono>
        {label}
      </T>
    </g>
  );
}

// ------------------------------------------------------------------ render
export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof typeof scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const tapeIn = g('tapeIn');
  const nodesIn = g('nodesIn');
  const race = g('race');
  const builder = g('builder');
  const readers = g('readers');
  const write = g('write');
  const shuf = g('shuf');
  const draft = g('draft');
  const complete = g('complete');
  const swap = g('swap');
  const node0Down = g('node0Down');
  const clock = g('clock');
  const lit = g('lit');
  const one2 = g('one2');
  const rdv = g('rdv');
  const exLbl = g('exLbl');
  const fill32 = g('fill32');

  // the array's lane: centre, then the draft lane, then back up into the file
  const arrY = lerp(lerp(TY, DY, smooth(draft)), TY, smooth(swap));
  const arrDashed = draft > 0.5 && swap < 0.5;
  const fileSlot = draft > 0.01 && swap < 1; // the empty final path while the draft exists

  const parts: ReactNode[] = [];

  // ---------------------------------------------------------------- tape body
  const tapeBody = (y: number, h: number, o: number, dashed: boolean, key: string) => (
    <g key={key} opacity={o}>
      <rect x={TX - 6} y={y - h / 2 - 6} width={TW + 12} height={h + 12} rx={12} fill={C.tapeDeep} fillOpacity={dashed ? 0.25 : 0.55} stroke={C.tape} strokeWidth={2.5} strokeDasharray={dashed ? '10 7' : undefined} />
      {Array.from({ length: NC - 1 }, (_, q) => (
        <line key={q} x1={TX + CW * (q + 1)} y1={y - h / 2} x2={TX + CW * (q + 1)} y2={y + h / 2} stroke={C.tape} strokeWidth={1} opacity={0.18} />
      ))}
    </g>
  );
  if (fileSlot) {
    // the final path, empty while the draft is written
    parts.push(
      <g key="slot" opacity={draft}>
        <rect x={TX - 6} y={TY - TH / 2 - 6} width={TW + 12} height={TH + 12} rx={12} fill="none" stroke={C.muted} strokeWidth={2} strokeDasharray="4 8" />
      </g>,
    );
  }
  parts.push(tapeBody(arrY, TH, tapeIn, arrDashed, 'tape'));

  // 32,000 fill (line 2)
  if (fill32 > 0.01) {
    parts.push(
      <g key="f32" opacity={Math.min(1, fill32 * 3)}>
        <rect x={TX} y={TY - TH / 2} width={TW * smooth(fill32)} height={TH} rx={6} fill={C.tape} opacity={0.55} />
        {Array.from({ length: 60 }, (_, k) => {
          const x = TX + (TW * (k + 0.5)) / 60;
          if (x > TX + TW * smooth(fill32)) return null;
          return <line key={k} x1={x} y1={TY - TH / 2 + 6} x2={x} y2={TY + TH / 2 - 6} stroke={C.tapeHi} strokeWidth={1} opacity={0.35} />;
        })}
      </g>,
    );
  }

  // cells of the example
  if (write > 0.01) {
    for (let p = 0; p < 3; p++) {
      const u = smooth(clamp01(shuf - p));
      for (let v = 0; v < 10; v++) {
        const born = clamp01(write - (p * 10 + v));
        if (born <= 0) continue;
        const from = p * 10 + v;
        const to = p * 10 + ORDERS[p].indexOf(v);
        const x = lerp(cellX(from), cellX(to), u);
        const arc = Math.sin(Math.PI * u) * (v % 2 === 0 ? -34 : 34);
        const y = arrY + arc;
        const solid = arrDashed ? 0.35 + 0.65 * clamp01(complete * 32 - (from - 0)) : 1;
        parts.push(
          <g key={`c${p}-${v}`} opacity={born * (arrDashed ? (complete > 0 ? solid : 0.55) : 1)}>
            <rect x={x - CW / 2 + 2} y={y - TH / 2 + 4} width={CW - 4} height={TH - 8} rx={5} fill={PASS_COL[p]} fillOpacity={0.3} />
            <rect x={x - CW / 2 + 4} y={y + TH / 2 - 6 - ((TH - 12) * (v + 1)) / 10} width={CW - 8} height={((TH - 12) * (v + 1)) / 10} rx={3} fill={PASS_COL[p]} fillOpacity={p === 0 ? 0.45 : 0.95} />
            {p === 0 && (
              <T x={x} y={y + 1} size={24} anchor="middle" weight={800} color={C.text} mono>
                {`${v}`}
              </T>
            )}
          </g>,
        );
      }
      // pass separators
      if (write >= p * 10 + 10 && p < 2) {
        const x = TX + CW * (p * 10 + 10);
        parts.push(<line key={`sep${p}`} x1={x} y1={arrY - TH / 2 - 10} x2={x} y2={arrY + TH / 2 + 10} stroke={C.text} strokeWidth={2.5} opacity={0.8} />);
      }
    }
  }

  // "at least 25"
  const enough = g('enough');
  if (enough > 0.01) {
    const x25 = TX + CW * 25;
    parts.push(
      <g key="enough" opacity={enough}>
        <line x1={x25} y1={TY - TH / 2 - 18} x2={x25} y2={TY + TH / 2 + 18} stroke={C.amber} strokeWidth={3} />
        <T x={x25} y={TY + TH / 2 + 38} size={26} anchor="middle" weight={700} color={C.amber}>25 needed</T>
        <path d={braceH(TX, TX + TW, TY + TH / 2 + 62, 12, true)} fill="none" stroke={C.good} strokeWidth={2.5} />
        <T x={TX + TW / 2} y={TY + TH / 2 + 106} size={28} anchor="middle" weight={700} color={C.good}>3 passes = 30 ≥ 25</T>
      </g>,
    );
  }

  // draft labels
  const tmpLbl = g('tmpLbl');
  const pid = g('pid');
  if (tmpLbl > 0.01 && swap < 1) {
    const o = tmpLbl * (1 - seg(swap, 0, 0.4));
    parts.push(
      <g key="tmp" opacity={o}>
        <T x={TX - 24} y={DY - 16} size={28} anchor="end" weight={700} color={C.tapeHi}>draft</T>
        <T x={TX - 24} y={DY + 18} size={22} anchor="end" color={C.muted} weight={500} mono o={pid}>
          .tmp.&lt;pid&gt;
        </T>
      </g>,
    );
  }
  if (complete > 0.01 && swap < 1) {
    parts.push(
      <g key="cpl" opacity={1 - seg(swap, 0, 0.3)}>
        <rect x={TX} y={DY + TH / 2 + 14} width={TW * complete} height={8} rx={4} fill={C.good} />
        <T x={TX + TW} y={DY + TH / 2 + 46} size={24} anchor="end" weight={700} color={C.good} o={seg(complete, 0.85, 1)}>complete</T>
      </g>,
    );
  }
  const swapLbl = g('swapLbl');
  if (swapLbl > 0.01) {
    parts.push(
      <g key="swapl" opacity={swapLbl}>
        <T x={TX + TW / 2} y={DY - 8} size={32} anchor="middle" weight={800} color={C.tapeHi}>os.replace: one step</T>
        <T x={TX + TW / 2} y={DY + 32} size={26} anchor="middle" weight={600} color={C.muted}>the whole file, or none</T>
      </g>,
    );
  }

  // the lane's name on the left
  const nameLbl = g('nameLbl');
  const finalName = seg(draft, 0.3, 0.8);
  parts.push(
    <g key="name">
      <T x={TX - 24} y={TY - 16} size={28} anchor="end" weight={700} o={nameLbl * (1 - finalName)}>shuffle</T>
      <T x={TX - 24} y={TY + 18} size={28} anchor="end" weight={700} o={nameLbl * (1 - finalName)}>index</T>
      <T x={TX - 24} y={TY - 16} size={28} anchor="end" weight={700} o={nameLbl * finalName}>index</T>
      <T x={TX - 24} y={TY + 18} size={28} anchor="end" weight={700} o={nameLbl * finalName}>file</T>
    </g>,
  );
  parts.push(
    <T key="name2" x={TX} y={TY + TH / 2 + 34} size={24} color={C.muted} weight={500} o={nameLbl * (1 - exLbl) * (1 - race)}>
      the order examples are read in
    </T>,
  );
  parts.push(
    <T key="ex" x={TX} y={TY - TH / 2 - 30} size={24} color={C.muted} weight={600} o={exLbl}>
      an example: 10 documents, 25 samples needed
    </T>,
  );

  // seed badge
  const seed = g('seed');
  const one1 = g('one1');
  if (seed > 0.01) {
    const sc = lerp(1.7, 1, popS(seed)) * (1 + 0.12 * Math.sin(Math.PI * one1));
    parts.push(
      <g key="seed" opacity={clamp01(seed * 2)} transform={`translate(${TX + 690} ${TY - TH / 2 - 32}) scale(${sc}) rotate(-4)`}>
        <rect x={-88} y={-22} width={176} height={44} rx={22} fill="#0b1730" stroke={C.amber} strokeWidth={3} />
        <T x={0} y={1} size={26} anchor="middle" weight={800} color={C.amber} mono>seed 1234</T>
      </g>,
    );
  }

  // second run
  const run2 = g('run2');
  const run2s = g('run2s');
  const run2ok = g('run2ok');
  if (run2 > 0.01) {
    const y = DY;
    const h = 40;
    const cells: ReactNode[] = [];
    for (let p = 0; p < 3; p++) {
      for (let v = 0; v < 10; v++) {
        const from = p * 10 + v;
        const to = p * 10 + ORDERS[p].indexOf(v);
        const x = lerp(cellX(from), cellX(to), smooth(run2s));
        cells.push(
          <g key={`${p}-${v}`}>
            <rect x={x - CW / 2 + 2} y={y - h / 2 + 3} width={CW - 4} height={h - 6} rx={4} fill={PASS_COL[p]} fillOpacity={0.25} />
            <rect x={x - CW / 2 + 4} y={y + h / 2 - 5 - ((h - 10) * (v + 1)) / 10} width={CW - 8} height={((h - 10) * (v + 1)) / 10} rx={2} fill={PASS_COL[p]} fillOpacity={0.95} />
          </g>,
        );
      }
    }
    parts.push(
      <g key="run2" opacity={run2}>
        <rect x={TX - 6} y={y - h / 2 - 4} width={TW + 12} height={h + 8} rx={10} fill={C.tapeDeep} fillOpacity={0.4} stroke={C.tape} strokeWidth={1.5} />
        {cells}
        <T x={TX - 24} y={y} size={26} anchor="end" weight={700} color={run2ok > 0.5 ? C.good : C.text}>run 2</T>
        <T x={TX + TW / 2} y={y + 50} size={26} anchor="middle" weight={700} color={C.good} o={run2ok}>same seed, same order</T>
      </g>,
    );
    if (run2ok > 0.01) parts.push(<Stamp key="r2s" x={TX - 160} y={y} r={22} pass u={run2ok} o={run2} />);
  }

  // ---------------------------------------------------------------- the flag, the fake flag
  const flag = g('flag');
  parts.push(<Flag key="flag" x={TX + TW - 4} y={TY - TH / 2 - 6} h={52} u={flag} color={C.good} label=".ready" />);
  const fake = g('fake');
  const fakeX = g('fakeX');
  if (fake > 0.01) {
    const y = DY;
    const n = 9;
    parts.push(
      <g key="fake" opacity={fake}>
        {Array.from({ length: n }, (_, q) => (
          <rect key={q} x={TX + CW * q + 2} y={y - 20} width={CW - 4} height={40} rx={4} fill={C.gate} fillOpacity={0.35} transform={`rotate(${(q - 4) * 1.4} ${TX + CW * q} ${y})`} />
        ))}
        <path d={`M ${TX + CW * n} ${y - 24} l 10 12 l -8 10 l 10 12 l -8 14`} fill="none" stroke={C.gate} strokeWidth={2.5} />
        <line x1={TX + CW * n + 60} y1={y + 20} x2={TX + CW * n + 60} y2={y - 46} stroke={C.text} strokeWidth={3} />
        <path d={`M ${TX + CW * n + 60} ${y - 46} L ${TX + CW * n + 106} ${y - 32} L ${TX + CW * n + 60} ${y - 18} Z`} fill={C.good} />
        <T x={TX + CW * n + 140} y={y - 4} size={28} weight={700} color={C.bad} o={fakeX}>a flag alone is not proof</T>
      </g>,
    );
    if (fakeX > 0.01) parts.push(<Stamp key="fx" x={TX - 120} y={y} r={26} pass={false} u={fakeX} o={fake} />);
  }

  // ---------------------------------------------------------------- the two checks
  const chk1 = g('chk1');
  const chk2 = g('chk2');
  const check = (key: string, x: number, label: string, u: number) =>
    u > 0.01 ? (
      <g key={key} opacity={clamp01(u * 3)}>
        <rect x={x} y={DY - 22} width={44} height={44} rx={8} fill="#0b1220" stroke={C.good} strokeWidth={3} />
        {u > 0.4 && <path d={`M ${x + 10} ${DY} l 9 10 l 16 -20`} fill="none" stroke={C.good} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
        <T x={x + 60} y={DY} size={28} weight={700}>{label}</T>
      </g>
    ) : null;
  parts.push(check('k1', TX, 'marker exists', chk1));
  parts.push(check('k2', TX + 380, 'valid, ≥ 25 samples', chk2));

  // ---------------------------------------------------------------- nodes, pens, clocks
  const nodes: ReactNode[] = [];
  const clockT = scene.clockT;
  void clockT;
  for (let k = 0; k < 8; k++) {
    const o = stag(nodesIn, k, 8, 4);
    if (o <= 0.002) continue;
    const x = NODE_X[k];
    // leaving: node 0 after the replace, the others at their own clock tick
    const leave = k === 0 ? smooth(node0Down) : smooth(clamp01((clock - TICK[k]) / 0.6));
    const y = lerp(NODE_Y, NODE_DOWN, leave);
    const isReader = k > 0;
    const litN = (i: number) => {
      const idx = k * 16 + i;
      const base = 0.08 + 0.06 * Math.sin(life * 1.3 + idx * 0.6);
      if (lit > idx) return 0.85;
      if (k === 0 && builder > 0.5) return 0.55 + base;
      if (isReader && leave > 0.5) return 0.35 + base;
      return base;
    };
    const frame = k === 0 && builder > 0.5 ? C.good : isReader && readers > 0.5 && leave < 0.5 ? C.muted : '#8fe39a';
    nodes.push(<NodeBlock key={`n${k}`} id={ID} x={x} y={y} pitch={20} lit={litN} o={o} frame={frame} frameO={0.75} />);
    if (k === 0 && builder > 0.01) nodes.push(<Glow key="g0" x={x} y={y} r={90} color={C.good} o={builder * 0.6 * (1 - one2 * 0)} />);
    // waiting clocks
    if (isReader && readers > 0.01 && leave < 1) {
      const u = clock > 0 ? clamp01(1 - (TICK[k] - clock) / 5) : 0;
      nodes.push(<ClockIcon key={`ck${k}`} x={x + 46} y={y - 46} r={16} u={u} o={readers * (1 - leave)} done={clock >= TICK[k] ? 1 : 0} />);
    }
  }
  // race pens and scribble
  if (race > 0.01) {
    for (let k = 0; k < 8; k++) {
      const u = stag(race, k, 8, 3);
      if (u <= 0) continue;
      const jx = 640 + Math.sin(life * 9 + k * 2.1) * 26;
      const jy = TY - TH / 2 + 8 + Math.cos(life * 11 + k) * 6;
      nodes.push(<Pen key={`p${k}`} x1={NODE_X[k]} y1={NODE_Y + 56} x2={lerp(NODE_X[k], jx, u)} y2={lerp(NODE_Y + 56, jy, u)} color={C.bad} o={race} />);
    }
    const pts: string[] = [];
    const n = Math.floor(40 * race);
    for (let q = 0; q < n; q++) {
      const a = q * 2.3 + life * 0.5;
      pts.push(`${(640 + Math.sin(a * 1.7) * 90 * Math.sin(q * 0.4)).toFixed(1)},${(TY + Math.cos(a * 2.3) * 20).toFixed(1)}`);
    }
    if (pts.length > 1) nodes.push(<polyline key="scrib" points={pts.join(' ')} fill="none" stroke={C.bad} strokeWidth={3.5} opacity={race * 0.9} strokeLinejoin="round" />);
    nodes.push(
      <g key="racel" opacity={seg(race, 0.4, 1)}>
        <rect x={640 - 200} y={TY + TH / 2 + 16} width={400} height={48} rx={12} fill="#1a0a0d" fillOpacity={0.9} />
        <T x={640} y={TY + TH / 2 + 40} size={30} anchor="middle" weight={800} color={C.bad}>same file, eight writers</T>
      </g>,
    );
  }
  // node 0's pen writes the cells
  if (builder > 0.01 && write < 30.5 && draft < 0.5) {
    const head = write > 0 ? Math.min(write, 29.5) : 0;
    const tipX = write > 0 && write < 30 ? TX + CW * head : NODE_X[0] + 30;
    const penO = builder * (write >= 30 ? 0 : 1) * (1 - g('fill32') * 0);
    nodes.push(<Pen key="pen0" x1={NODE_X[0] + 10} y1={NODE_Y + 56} x2={tipX} y2={TY - TH / 2 - 4} color={C.good} o={penO} />);
  }
  // node labels
  const readersLbl = readers * (1 - seg(clock, 1.0, 2.0));
  nodes.push(
    <g key="nl">
      <T x={NODE_X[0]} y={NODE_Y - 70} size={26} anchor="middle" weight={800} color={C.good} o={builder * (1 - node0Down)}>node 0 builds</T>
      <T x={(NODE_X[1] + NODE_X[7]) / 2} y={NODE_Y + 78} size={28} anchor="middle" weight={700} color={C.muted} o={readersLbl}>7 readers wait</T>
      <T x={NODE_X[0]} y={NODE_Y - 70} size={26} anchor="middle" weight={600} color={C.muted} o={nodesIn * (1 - builder)}>node 0</T>
    </g>,
  );

  // switch
  const sw = g('sw');
  const swOn = g('swOn');
  if (sw > 0.01) {
    const kx = lerp(452, 480, swOn);
    nodes.push(
      <g key="sw" opacity={sw}>
        <rect x={432} y={44} width={68} height={36} rx={18} fill={swOn > 0.5 ? C.good : '#1f2937'} stroke={C.text} strokeWidth={2} />
        <circle cx={kx} cy={62} r={13} fill={C.text} />
        <T x={520} y={63} size={28} weight={700} mono color={swOn > 0.5 ? C.good : C.text}>{swOn > 0.5 ? 'PREPARE_INDEXMAP=1' : 'PREPARE_INDEXMAP=0'}</T>
      </g>,
    );
  }

  // formula
  const formula = g('formula');
  const nums = g('nums');
  if (formula > 0.01) {
    nodes.push(
      <g key="formula">
        <T x={TX + TW / 2} y={DY - 18} size={28} anchor="middle" weight={600} color={C.muted} o={formula}>training iterations × global batch size</T>
        <T x={TX + TW / 2} y={DY + 30} size={40} anchor="middle" weight={800} color={C.tapeHi} o={nums * formula}>250 × 128 = 32,000 samples</T>
      </g>,
    );
  }

  // leaving apart
  const apart = g('apart');
  nodes.push(
    <T key="apart" x={640} y={64} size={30} anchor="middle" weight={700} o={apart}>
      each goes on alone, within about 5 s
    </T>,
  );

  // final
  const total = g('total');
  if (total > 0.01) {
    nodes.push(
      <g key="total" opacity={total}>
        <T x={TX + TW / 2} y={DY - 6} size={36} anchor="middle" weight={800} color={C.good}>8 × 16 = 128 workers, one index</T>
        <T x={TX + TW / 2} y={DY + 38} size={26} anchor="middle" weight={600} color={C.muted}>one builds, seven wait</T>
      </g>,
    );
  }
  if (rdv > 0.01 && rdv < 1) {
    const r = lerp(60, 640, rdv);
    nodes.push(<ellipse key="rdv" cx={640} cy={TY} rx={r} ry={r * 0.32} fill="none" stroke={C.good} strokeWidth={3} opacity={(1 - rdv) * 0.8} />);
  }
  if (one2 > 0.01 && one2 < 1) {
    nodes.push(<rect key="one2" x={TX - 10} y={TY - TH / 2 - 10} width={TW + 20} height={TH + 20} rx={14} fill="none" stroke={C.tapeHi} strokeWidth={4} opacity={Math.sin(Math.PI * one2)} />);
  }

  return (
    <g>
      <defs>
        <ChipDefs id={ID} />
        <radialGradient id={`${ID}-bg`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#60a5fa" stopOpacity={0.12} />
          <stop offset="1" stopColor="#60a5fa" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-bg)`} />
      {parts}
      {nodes}
    </g>
  );
}

export const vizScene = () => scene;
