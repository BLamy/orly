// The World Compiler, chapter 4: one big evidence ledger. The release check runs over it, each
// claim's row opens to show its numbers and then folds into a one-line entry with its source, a
// grey band says what was not rerun, and four stamps sum up the book.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  CheckDot,
  Chip,
  DIM,
  FAIL,
  FilmIcon,
  GateIcon,
  INK,
  LedgerIcon,
  MONO,
  PASS,
  RoomIcon,
  SHEET,
  Txt,
  clamp,
  hash,
  lerp,
  smooth,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-world-compiler-4';

const SHEET_X = 110;
const SHEET_W = 1060;
const Y0 = 78; // top of the first entry
const SHUT = 46; // a folded row's height
const GAP = 8;
const OPEN = [292, 292, 262, 244];
const ROWS = [
  { name: 'main benchmark', summary: 'best of eight seeds 0.681, picked', source: 'Fig. 4 + 5' },
  { name: 'fresh generation', summary: '640 plans, exit code 0', source: 'App. B.2' },
  { name: 'transfer', summary: '0.25→0.75 · 0.25→0.35 · 0.15→0.35', source: 'Table 4' },
  { name: 'embodied', summary: 'three benchmarks, each in its own metric', source: 'Table 6' },
];

// Table 4: judge score, scratch → adapted
const TRANSFER = [
  { name: 'held-out Unity', a: 0.25, b: 0.75, word: 'held-out' },
  { name: 'Unreal', a: 0.25, b: 0.35, word: 'Unreal' },
  { name: 'Godot', a: 0.15, b: 0.35, word: 'Godot' },
];
// Table 6: baseline → augmented, each in its own metric
const GAUGES = [
  { name: 'R2R', metric: 'success rate', a: 76.006, b: 76.607, gain: '+0.79%' },
  { name: 'MuJoCo', metric: 'rollout return', a: 1568.44, b: 1724.73, gain: '+9.96%' },
  { name: 'D4RL', metric: 'normalized score', a: 18.295, b: 27.155, gain: '+48.43%' },
];
const PLANS = 640;
const PLAN_COLS = 40;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  const sheet = tl.channel('sheet', 0);
  tl.tween(sheet, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // line 0: three heads, one ring
  const heads = tl.channel('heads', 0);
  tl.tween(heads, 1, { at: voice.on(0, 'result'), dur: 0.45, ease: ease.pop });
  tl.tween(heads, 2, { at: voice.on(0, 'scripts'), dur: 0.45, ease: ease.pop });
  tl.tween(heads, 3, { at: voice.on(0, 'provenance'), dur: 0.45, ease: ease.pop });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(0, 'checked'), dur: 1.0, ease: ease.draw });
  const topRow = tl.channel('topRow', 0); // the heads fold into the ledger's top row
  tl.tween(topRow, 1, { at: voice.at(1) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(ring, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });

  // line 1: release check
  const band = tl.channel('band', 0); // 0 none, 1 open, 2 compact, 3 gone
  tl.tween(band, 1, { at: voice.on(1, 'release'), dur: 0.7, ease: ease.move });
  // each count stands at its spoken value on its word; the icons light quickly behind it
  const hashes = tl.channel('hashes', 0);
  tl.tween(hashes, 1, { at: voice.on(1, 'fifty-two') - 0.05, dur: 0.4, ease: ease.pop });
  const pys = tl.channel('pys', 0);
  tl.tween(pys, 10, { at: voice.on(1, 'ten') - 0.05, dur: 0.5, ease: ease.linear });
  const shell = tl.channel('shell', 0);
  tl.tween(shell, 1, { at: voice.on(1, 'one'), dur: 0.45, ease: ease.pop });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(1, 'scans'), dur: 1.0, ease: ease.move });
  const none = tl.channel('none', 0);
  tl.tween(none, 1, { at: voice.on(1, 'traces'), dur: 0.4, ease: ease.pop });

  // rows: 0 hidden, 1 open, 2 folded
  const rows = ROWS.map((r, i) => tl.channel(`row${i}`, 0));

  // line 2: main benchmark
  tl.tween(band, 2, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(rows[0], 1, { at: voice.at(2), dur: 0.8, ease: ease.move });
  const meanBand = tl.channel('meanBand', 0);
  tl.tween(meanBand, 1, { at: voice.on(2, 'separates'), dur: 0.8, ease: ease.enter });
  const bestSeed = tl.channel('bestSeed', 0);
  tl.tween(bestSeed, 1, { at: voice.on(2, 'best'), dur: 1.0, ease: ease.move });
  const picked = tl.channel('picked', 0);
  tl.tween(picked, 1, { at: voice.on(2, 'picked'), dur: 0.5, ease: ease.enter });

  // line 3: fresh generation
  tl.tween(band, 3, { at: voice.at(3) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(rows[0], 2, { at: voice.at(3) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(rows[1], 1, { at: voice.at(3), dur: 0.8, ease: ease.move });
  const quality = tl.channel('quality', 0);
  tl.tween(quality, 1, { at: voice.on(3, 'quality'), dur: 0.45, ease: ease.enter });
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(3, 'plans'), dur: 1.2, ease: ease.linear });
  const exit0 = tl.channel('exit0', 0);
  tl.tween(exit0, 1, { at: voice.on(3, 'exit'), dur: 0.8, ease: ease.linear });

  // line 4: transfer
  tl.tween(rows[1], 2, { at: voice.at(4) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(rows[2], 1, { at: voice.at(4), dur: 0.8, ease: ease.move });
  const pairs = TRANSFER.map((p, i) => tl.channel(`pair${i}`, 0));
  TRANSFER.forEach((p, i) => tl.tween(pairs[i], 1, { at: voice.on(4, p.word), dur: 0.8, ease: ease.move }));
  const triple = tl.channel('triple', 0);
  tl.tween(triple, 1, { at: voice.on(4, 'Unity') + 0.3, dur: 0.4, ease: ease.pop });

  // line 5: embodied
  tl.tween(rows[2], 2, { at: voice.at(5) - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(rows[3], 1, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const needles = tl.channel('needles', 0);
  tl.tween(needles, 1, { at: voice.on(5, 'different'), dur: 1.3, ease: ease.move });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: voice.on(5, 'keeps'), dur: 0.5, ease: ease.enter });

  // line 6: not rerun
  tl.tween(rows[3], 2, { at: voice.at(6) - 0.3, dur: 0.8, ease: ease.move });
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  const grey = tl.channel('grey', 0);
  tl.tween(grey, 1, { at: voice.on(6, 'reproduces'), dur: 0.7, ease: ease.move });
  const notA = tl.channel('notA', 0);
  const notB = tl.channel('notB', 0);
  tl.tween(notA, 1, { at: voice.on(6, 'not'), dur: 0.45, ease: ease.pop });
  tl.tween(notB, 1, { at: voice.on(6, 'original'), dur: 0.45, ease: ease.pop });

  // line 7: the full loop
  const l7 = voice.at(7);
  tl.tween(dim, 0, { at: l7, dur: 0.7, ease: ease.move });
  tl.tween(grey, 0, { at: l7 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(notA, 0, { at: l7 - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(notB, 0, { at: l7 - 0.4, dur: 0.5, ease: ease.move });
  // a folded row keeps its numbers through the next line, then shows only its name until the end
  const sums = ROWS.map((r, i) => tl.channel(`sum${i}`, 1));
  [voice.at(4), voice.at(5), voice.at(6)].forEach((at, i) => tl.tween(sums[i], 0, { at: at - 0.3, dur: 0.4, ease: ease.move }));
  sums.forEach((c) => tl.tween(c, 1, { at: l7 + 0.3, dur: 0.6, ease: ease.enter }));
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: l7, dur: 0.9, ease: ease.move });
  const stamps = tl.channel('stamps', 0);
  tl.tween(stamps, 1, { at: voice.on(7, 'execute'), dur: 0.45, ease: ease.pop });
  tl.tween(stamps, 2, { at: voice.on(7, 'combine'), dur: 0.45, ease: ease.pop });
  tl.tween(stamps, 3, { at: voice.on(7, 'keep'), dur: 0.45, ease: ease.pop });
  tl.tween(stamps, 4, { at: voice.on(7, 'audit'), dur: 0.45, ease: ease.pop });

  return {
    tl, life, sheet, heads, ring, topRow, band, hashes, pys, shell, scan, none, rows, meanBand, bestSeed, quality, pour,
    exit0, pairs, triple, needles, own, dim, grey, notA, notB, drop, stamps, sums, picked,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------

function HeadIcon({ kind, x, y, k = 1, c }: { kind: number; x: number; y: number; k?: number; c: string }) {
  const g = (children: ReactElement) => <g transform={`translate(${x},${y}) scale(${k})`}>{children}</g>;
  if (kind === 0)
    return g(
      <g>
        <rect x={-46} y={-36} width={92} height={72} rx={6} fill="none" stroke={c} strokeWidth={4} />
        <line x1={-46} x2={46} y1={-12} y2={-12} stroke={c} strokeWidth={3} />
        <line x1={-46} x2={46} y1={12} y2={12} stroke={c} strokeWidth={3} />
        <line x1={-14} x2={-14} y1={-36} y2={36} stroke={c} strokeWidth={3} />
        <line x1={16} x2={16} y1={-36} y2={36} stroke={c} strokeWidth={3} />
      </g>,
    );
  if (kind === 1)
    return g(
      <g>
        <path d="M-34,-42 h46 l22,22 v62 h-68 z" fill="none" stroke={c} strokeWidth={4} strokeLinejoin="round" />
        <text x={-2} y={18} fontSize={30} fontFamily={MONO} fontWeight={700} fill={c} textAnchor="middle">{'{ }'}</text>
      </g>,
    );
  return g(
    <g>
      <circle cx={0} cy={-6} r={30} fill="none" stroke={c} strokeWidth={4} />
      <circle cx={0} cy={-6} r={18} fill="none" stroke={c} strokeWidth={3} strokeDasharray="5 4" />
      <path d="M-18,20 l-8,26 l14,-6 l8,12 l6,-26 M18,20 l8,26 l-14,-6 l-8,12 l-6,-26" fill="none" stroke={c} strokeWidth={3.5} strokeLinejoin="round" />
    </g>,
  );
}

function ScriptIcon({ x, y, lit, c = PASS }: { x: number; y: number; lit: number; c?: string }) {
  const col = lit > 0.5 ? c : '#4a5570';
  return (
    <g transform={`translate(${x},${y})`}>
      <path d="M-14,-18 h20 l8,8 v28 h-28 z" fill={lit > 0.5 ? '#123026' : '#151b2a'} stroke={col} strokeWidth={2.5} />
      <line x1={-8} x2={6} y1={-4} y2={-4} stroke={col} strokeWidth={2.5} />
      <line x1={-8} x2={6} y1={4} y2={4} stroke={col} strokeWidth={2.5} />
      <line x1={-8} x2={2} y1={11} y2={11} stroke={col} strokeWidth={2.5} />
    </g>
  );
}

const rowH = (r: number, i: number) => (r <= 1 ? r * OPEN[i] : lerp(OPEN[i], SHUT, smooth(r - 1)));

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const sheetOp = s.get(scene.sheet);
  const heads = s.get(scene.heads);
  const topRow = s.get(scene.topRow);
  const band = s.get(scene.band);
  const dim = s.get(scene.dim);
  const drop = s.get(scene.drop);
  const stamps = s.get(scene.stamps);
  const rowsR = scene.rows.map((r) => s.get(r));

  // stacking
  const bandH = band <= 1 ? band * 230 : band <= 2 ? lerp(230, SHUT, smooth(band - 1)) : lerp(SHUT, 0, smooth(band - 2));
  let y = lerp(Y0, 262, drop) + (bandH > 0.5 ? bandH + GAP : bandH * 2);
  const rowY = rowsR.map((r, i) => {
    const top = y;
    const h = rowH(r, i);
    y += h > 0.5 ? h + GAP : 0;
    return top;
  });
  const bandY = lerp(Y0, 262, drop);
  const sheetTop = lerp(52, 210, drop);
  const glint = ((life * 0.06) % 1.6) - 0.3;

  const headX = [330, 640, 950];
  const headNames = ['tables', 'scripts', 'provenance'];
  const ledgerOp = 1 - 0.45 * dim;

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-sheet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18203a" />
          <stop offset="1" stopColor="#10162a" />
        </linearGradient>
        <clipPath id={`${ID}-clip`}>
          <rect x={SHEET_X} y={sheetTop} width={SHEET_W} height={540 - sheetTop} rx={18} />
        </clipPath>
      </defs>

      {/* the ledger sheet */}
      <g opacity={sheetOp}>
        <rect x={SHEET_X} y={sheetTop} width={SHEET_W} height={540 - sheetTop} rx={18} fill={`url(#${ID}-sheet)`} stroke={stamps >= 4 ? PASS : '#3a4761'} strokeWidth={stamps >= 4 ? 4 : 2} />
        <g clipPath={`url(#${ID}-clip)`}>
          {Array.from({ length: 12 }, (_, k) => (
            <line key={k} x1={SHEET_X + 20} x2={SHEET_X + SHEET_W - 20} y1={sheetTop + 40 + k * 42} y2={sheetTop + 40 + k * 42} stroke="#24304d" strokeWidth={1.5} />
          ))}
          {glint > 0 && glint < 1 && <rect x={SHEET_X + glint * SHEET_W * 1.3 - 120} y={sheetTop} width={70} height={600} fill="#ffffff" opacity={0.035} transform={`skewX(-18)`} />}
        </g>
      </g>

      {/* line 0: the three heads, then the ledger's top row */}
      {heads > 0.01 &&
        headNames.map((n, i) => {
          const u = clamp(heads - i);
          if (u <= 0.01) return null;
          const big = 1 - smooth(topRow);
          const op = clamp(u) * (1 - clamp(topRow * 1.4));
          const hx = headX[i];
          return (
            <g key={n} opacity={op}>
              <HeadIcon kind={i} x={hx} y={270} k={lerp(0.6, 1.2, Math.min(1, u)) * big + 0.01} c={INK} />
              <Txt x={hx} y={lerp(170, 100, 1 - big)} size={40} weight={800}>{n}</Txt>
            </g>
          );
        })}
      {s.get(scene.ring) > 0.01 && (
        <rect x={180} y={104} width={920} height={256} rx={40} fill="none" stroke={PASS} strokeWidth={6} pathLength={1} style={{ strokeDasharray: `${s.get(scene.ring)} 1` }} opacity={clamp(s.get(scene.ring) * 4)} />
      )}
      <Txt x={640} y={460} size={34} weight={700} color={PASS} opacity={clamp(s.get(scene.ring) * 2 - 0.6) * (1 - topRow)}>checked together</Txt>
      <g opacity={ledgerOp}>
        {/* line 1: the release check band */}
        {bandH > 0.5 && (() => {
          const open = band <= 1 ? band : band <= 2 ? 1 - smooth(band - 1) : 0;
          const compact = band <= 1 ? 0 : band <= 2 ? smooth(band - 1) : 1 - smooth(band - 2);
          const h = bandH;
          const hashesN = s.get(scene.hashes);
          const pys = s.get(scene.pys);
          const shell = s.get(scene.shell);
          const scan = s.get(scene.scan);
          const none = s.get(scene.none);
          return (
            <g>
              <rect x={SHEET_X + 20} y={bandY} width={SHEET_W - 40} height={h} rx={14} fill="#1b2442" stroke={AMBER} strokeWidth={3} />
              {open > 0.05 && (
                <g opacity={clamp(open * 1.5 - 0.5)}>
                  <Txt x={SHEET_X + 44} y={bandY + 40} size={26} weight={800} color={AMBER} anchor="start">release check</Txt>
                  {/* 52 file hashes */}
                  <g transform={`translate(260,${bandY + 150}) scale(${clamp(hashesN, 0, 1.15)})`}>
                    <Txt x={0} y={0} size={96} weight={800} opacity={clamp(hashesN * 2)}>52</Txt>
                  </g>
                  <Txt x={260} y={bandY + 196} size={28} weight={700} opacity={clamp(hashesN * 2)}>file hashes</Txt>
                  {/* 10 Python scripts */}
                  {pys > 0.01 && (
                    <g>
                      {Array.from({ length: 10 }, (_, k) => (
                        <ScriptIcon key={k} x={470 + (k % 5) * 40} y={bandY + 90 + Math.floor(k / 5) * 50} lit={clamp(pys - k)} />
                      ))}
                      <Txt x={550} y={bandY + 196} size={28} weight={700} opacity={clamp(pys * 2)}>10 Python scripts</Txt>
                    </g>
                  )}
                  {shell > 0.01 && (
                    <g opacity={clamp(shell)}>
                      <g transform={`translate(800,${bandY + 115}) scale(1.6)`}>
                        <ScriptIcon x={0} y={0} lit={1} c={AMBER_LIT} />
                      </g>
                      <Txt x={800} y={bandY + 196} size={28} weight={700}>1 shell script</Txt>
                    </g>
                  )}
                  {scan > 0.01 && (
                    <g>
                      <g transform={`translate(${lerp(960, 1060, Math.sin(Math.PI * scan))},${bandY + 110})`} opacity={clamp(scan * 3) * (1 - none * 0.6)}>
                        <circle r={26} fill="none" stroke={INK} strokeWidth={5} />
                        <line x1={18} y1={18} x2={40} y2={40} stroke={INK} strokeWidth={7} strokeLinecap="round" />
                      </g>
                      {none > 0.01 && <CheckDot x={1010} y={bandY + 112} state={1} r={24 * clamp(none, 0, 1.15)} />}
                      <Txt x={1010} y={bandY + 196} size={28} weight={700} color={PASS} opacity={clamp(none)}>no private traces</Txt>
                    </g>
                  )}
                </g>
              )}
              {compact > 0.05 && (
                <g opacity={clamp(compact * 1.5 - 0.5)}>
                  <Txt x={SHEET_X + 44} y={bandY + 31} size={24} weight={800} color={AMBER} anchor="start">release check</Txt>
                  <Txt x={SHEET_X + 250} y={bandY + 31} size={24} weight={700} anchor="start">52 file hashes · 10 Python scripts · 1 shell script · no private traces</Txt>
                </g>
              )}
            </g>
          );
        })()}

        {/* the four rows */}
        {ROWS.map((row, i) => {
          const r = rowsR[i];
          if (r <= 0.01) return null;
          const top = rowY[i];
          const h = rowH(r, i);
          const openOp = r <= 1 ? clamp(r * 1.5 - 0.5) : 1 - clamp((r - 1) * 2);
          const shutOp = clamp((r - 1) * 2 - 1);
          return (
            <g key={row.name}>
              <rect x={SHEET_X + 20} y={top} width={SHEET_W - 40} height={h} rx={12} fill={SHEET} stroke="#3a4761" strokeWidth={2} />
              {/* heading line, shared by both states */}
              <Txt x={SHEET_X + 44} y={top + 32} size={26} weight={800} anchor="start" halo={false}>{row.name}</Txt>
              <Chip x={SHEET_X + SHEET_W - 100} y={top + 23} text={row.source} color={DIM} size={20} opacity={clamp(r * 2 - 1) * (1 - shutOp)} />
              {shutOp > 0.01 && (
                <g opacity={shutOp * s.get(scene.sums[i])}>
                  {i !== 0 && <path d={`M${SHEET_X + 300},${top + 24} l6,6 l12,-13`} stroke={PASS} strokeWidth={4} fill="none" strokeLinecap="round" />}
                  <Txt x={SHEET_X + 330} y={top + 32} size={24} weight={600} anchor="start" halo={false}>{row.summary}</Txt>
                </g>
              )}
              {openOp > 0.01 && (
                <g opacity={openOp}>
                  {i === 0 && <RowMain s={s} top={top} life={life} />}
                  {i === 1 && <RowFresh s={s} top={top} />}
                  {i === 2 && <RowTransfer s={s} top={top} />}
                  {i === 3 && <RowEmbodied s={s} top={top} life={life} />}
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* line 6: what this check did not rerun */}
      {s.get(scene.grey) > 0.01 && (() => {
        const g = s.get(scene.grey);
        const by = 318;
        const bx = lerp(SHEET_X - 20, SHEET_X + 20, smooth(g));
        return (
          <g>
            <g transform={`translate(${bx},${by})`} opacity={clamp(g)}>
              <rect x={0} y={0} width={SHEET_W - 40} height={140} rx={14} fill="#2a303e" stroke="#7b8498" strokeWidth={3} />
              <CheckDot x={52} y={70} state={1} r={22} />
              <Txt x={90} y={66} size={30} weight={800} anchor="start" halo={false}>numbers from</Txt>
              <Txt x={90} y={102} size={30} weight={800} anchor="start" halo={false}>released files</Txt>
            </g>
            <Txt x={836} y={by + 44} size={30} weight={800} color="#c3c9d6" opacity={clamp(s.get(scene.notA))}>not rerun</Txt>
            {[
              { u: s.get(scene.notA), x: 690, t: 'graphics engines' },
              { u: s.get(scene.notB), x: 985, t: 'training jobs' },
            ].map((b) =>
              b.u > 0.01 ? (
                <g key={b.t} transform={`translate(${b.x},${by + 90}) scale(${clamp(b.u, 0, 1.15)})`} opacity={clamp(b.u)}>
                  <rect x={-138} y={-30} width={276} height={60} rx={10} fill="#1c212c" stroke="#9aa3b5" strokeWidth={3} />
                  <path d="M-122,-9 L-104,9 M-104,-9 L-122,9" stroke={FAIL} strokeWidth={4} strokeLinecap="round" />
                  <text x={16} y={9} fontSize={26} fontWeight={700} fill={INK} textAnchor="middle">{b.t}</text>
                </g>
              ) : null,
            )}
          </g>
        );
      })()}

      {/* line 7: the four stamps */}
      {stamps > 0.01 && (() => {
        const items = [
          { x: 250, label: 'execute', el: <RoomIcon x={0} y={0} /> },
          { x: 510, label: 'two judges', el: <GateIcon x={0} y={0} /> },
          { x: 770, label: 'keep the repair', el: <FilmIcon x={0} y={0} /> },
          { x: 1030, label: 'audit', el: <LedgerIcon x={0} y={0} /> },
        ];
        return (
          <g>
            {items.map((it, i) => {
              const u = clamp(stamps - i);
              if (u <= 0.01) return null;
              const k = u < 1 ? lerp(1.6, 1, smooth(u)) : 1;
              return (
                <g key={it.label}>
                  {i > 0 && (
                    <g opacity={u}>
                      <line x1={items[i - 1].x + 76} x2={it.x - 76} y1={96} y2={96} stroke={DIM} strokeWidth={3} />
                      <path d={`M${it.x - 88},${88} l12,8 l-12,8`} stroke={DIM} strokeWidth={3} fill="none" />
                    </g>
                  )}
                  <g transform={`translate(${it.x},${96}) scale(${k})`} opacity={clamp(u * 2)}>
                    {it.el}
                  </g>
                  <Txt x={it.x} y={180} size={28} weight={800} color={i === 3 ? PASS : INK} opacity={clamp(u * 2 - 0.5)}>{it.label}</Txt>
                </g>
              );
            })}
          </g>
        );
      })()}
    </g>
  );
}

function RowMain({ s, top, life }: { s: SceneState; top: number; life: number }) {
  const mean = s.get(scene.meanBand);
  const best = s.get(scene.bestSeed);
  const cy = top + 150;
  const b = smooth(best);
  return (
    <g>
      {mean > 0.01 && (
        <g opacity={mean}>
          <rect x={200} y={cy - 40} width={430} height={80} rx={40} fill="#26304f" stroke="#55627e" strokeWidth={2} />
          <Txt x={415} y={cy + 92} size={28} weight={700}>mean over eight seeds</Txt>
          <Txt x={415} y={cy + 126} size={22} weight={500} color={DIM}>Figure 5</Txt>
        </g>
      )}
      {mean > 0.01 &&
        Array.from({ length: 8 }, (_, i) => {
          const u = stag(mean, i, 8, 3);
          const isBest = i === 6;
          const x0 = 240 + i * 50;
          const bb = isBest ? b : 0;
          const x = lerp(x0, 806, bb);
          const yy = lerp(cy, cy - 30, bb) - Math.sin(Math.PI * bb) * 70 + Math.sin(life * 1.4 + i) * 3 * (1 - bb);
          return <CheckDot key={i} x={x} y={yy} state={isBest ? bb : 0} r={lerp(12, 18, bb)} />;
        })}
      {best > 0.01 && (
        <g opacity={clamp(best * 2 - 0.8)}>
          <Txt x={856} y={cy + 4} size={92} weight={800} color={PASS} anchor="start">0.681</Txt>
          <Txt x={856} y={cy + 50} size={27} weight={700} anchor="start">best of eight seeds</Txt>
        </g>
      )}
      <Txt x={856} y={cy + 86} size={24} weight={600} color={DIM} anchor="start" opacity={s.get(scene.picked)}>a picked top run</Txt>
    </g>
  );
}

function RowFresh({ s, top }: { s: SceneState; top: number }) {
  const q = s.get(scene.quality);
  const pour = s.get(scene.pour);
  const exit0 = s.get(scene.exit0);
  const gx = 420;
  const gy = top + 70;
  const cell = 11;
  const rows = PLANS / PLAN_COLS;
  const n = Math.round(pour * PLANS);
  const marks: ReactElement[] = [];
  for (let k = 0; k < n; k++) {
    const c = k % PLAN_COLS;
    const r = Math.floor(k / PLAN_COLS);
    const green = exit0 * (PLANS + 60) - (k + hash(k, 2) * 60) > 0;
    marks.push(<rect key={k} x={gx + c * cell} y={gy + r * cell} width={cell - 2.5} height={cell - 2.5} rx={1.5} fill={green ? PASS : '#6b7894'} />);
  }
  return (
    <g>
      <Txt x={270} y={top + 160} size={38} weight={800} color={INK} opacity={q}>quality</Txt>
      <Txt x={270} y={top + 196} size={24} weight={600} color={DIM} opacity={q}>scored on</Txt>
      {q > 0.01 && <path d={`M345,${top + 150} h50 m-12,-10 l12,10 l-12,10`} stroke={DIM} strokeWidth={3} fill="none" opacity={q} />}
      {n > 0 && <rect x={gx - 8} y={gy - 8} width={PLAN_COLS * cell + 14} height={rows * cell + 14} rx={8} fill="none" stroke="#3a4761" strokeWidth={2} />}
      {marks}
      <Txt x={900} y={top + 140} size={34} weight={800} anchor="start" opacity={clamp(pour * 3)}>640 fresh plans</Txt>
      <Txt x={900} y={top + 186} size={34} weight={800} color={PASS} anchor="start" opacity={clamp(exit0 * 2)}>exit code 0</Txt>
    </g>
  );
}

function RowTransfer({ s, top }: { s: SceneState; top: number }) {
  const base = top + 214;
  const scale = 220;
  return (
    <g>
      <text x={SHEET_X + 430} y={top + 32} fontSize={24} fontWeight={700} fill={DIM}>
        AI judge score: <tspan fill="#9aa3b5">scratch</tspan> → <tspan fill={PASS}>adapted</tspan>
      </text>
      <line x1={SHEET_X + 60} x2={SHEET_X + SHEET_W - 60} y1={base} y2={base} stroke="#55627e" strokeWidth={2} />
      {TRANSFER.map((p, i) => {
        const u = smooth(s.get(scene.pairs[i]));
        if (u <= 0.01) return null;
        const cx = 330 + i * 310;
        const ha = p.a * scale * clamp(u * 1.6);
        const hb = p.b * scale * clamp(u * 1.6 - 0.6);
        return (
          <g key={p.name}>
            <rect x={cx - 66} y={base - ha} width={58} height={ha} rx={4} fill="#7b8498" />
            <rect x={cx + 8} y={base - hb} width={58} height={hb} rx={4} fill={PASS} />
            <Txt x={cx - 37} y={base - ha - 10} size={24} weight={700} color="#c3c9d6">{p.a.toFixed(2)}</Txt>
            <Txt x={cx + 37} y={base - hb - 10} size={26} weight={800} color={PASS} opacity={clamp(u * 1.6 - 0.6)}>{p.b.toFixed(2)}</Txt>
            <Txt x={cx} y={base + 30} size={26} weight={700}>{p.name}</Txt>
            {i === 0 && (
              <Txt x={cx - 80} y={base - 70} size={44} weight={800} color={PASS} anchor="end" opacity={s.get(scene.triple)}>3×</Txt>
            )}
          </g>
        );
      })}
    </g>
  );
}

function RowEmbodied({ s, top, life }: { s: SceneState; top: number; life: number }) {
  const nd = s.get(scene.needles);
  const cy = top + 180;
  return (
    <g>
      <text x={SHEET_X + 430} y={top + 32} fontSize={24} fontWeight={700} fill={DIM}>
        relative gain over each baseline
      </text>
      {GAUGES.map((g, i) => {
        const cx = 330 + i * 310;
        const R = 86;
        // each gauge's own scale: full at twice its baseline, so the baseline points straight up
        const fa = g.a / (2 * g.a);
        const fb = g.b / (2 * g.a);
        const f = lerp(fa, fb, stag(nd, i, 3, 1));
        const ang = (fv: number) => Math.PI * (1 - fv);
        const jit = Math.sin(life * 3 + i) * 0.004;
        const p = (fv: number, r: number) => ({ x: cx + Math.cos(ang(fv)) * r, y: cy - Math.sin(ang(fv)) * r });
        const a0 = p(0, R);
        const a1 = p(1, R);
        const bTip = p(fa, R - 10);
        const tip = p(f + jit, R - 6);
        const arcFrom = p(fa, R);
        const arcTo = p(Math.max(fa + 0.0001, f), R);
        return (
          <g key={g.name}>
            <path d={`M${a0.x},${a0.y} A${R},${R} 0 0 1 ${a1.x},${a1.y}`} fill="none" stroke="#2c3650" strokeWidth={16} strokeLinecap="round" />
            <path d={`M${arcFrom.x},${arcFrom.y} A${R},${R} 0 0 1 ${arcTo.x},${arcTo.y}`} fill="none" stroke={PASS} strokeWidth={16} />
            <line x1={cx} y1={cy} x2={bTip.x} y2={bTip.y} stroke="#7b8498" strokeWidth={4} strokeDasharray="6 5" />
            <line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke={INK} strokeWidth={5} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={8} fill={INK} />
            <Txt x={cx} y={cy - R - 22} size={26} weight={800}>{g.name}</Txt>
            {/* each gain sits on its own metric's name */}
            <text x={cx} y={cy + 38} fontSize={24} fontWeight={700} textAnchor="middle">
              <tspan fill={DIM}>{g.metric} </tspan>
              <tspan fill={PASS} fillOpacity={clamp(nd * 3 - i)} fontWeight={800}>{g.gain}</tspan>
            </text>
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;
