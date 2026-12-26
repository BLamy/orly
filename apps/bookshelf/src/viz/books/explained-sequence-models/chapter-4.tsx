// Sequence Models, chapter 4: a six-frame CTC lattice. Greedy walks the blank row and hears nothing (0.007); the
// 729 alignments summed give A B 0.128, eighteen times more; a width-3 beam search finds A B frame by frame.
import { CAMERA_HOME, CanvasLayer, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CLUE, CastDefs, INK, Label, MEM, MEM_LIT, PLAIN, SOFT, bump, clamp01, lerp, mix, mono, smooth, stag, vis } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'explained-sequence-models-4';

// ── the lattice: per-frame probabilities [blank, A, B], an example ──
const P: number[][] = [
  [0.44, 0.36, 0.2],
  [0.42, 0.38, 0.2],
  [0.46, 0.3, 0.24],
  [0.4, 0.34, 0.26],
  [0.44, 0.32, 0.24],
  [0.48, 0.3, 0.22],
];
const T = 6;
const SYM = ['', 'A', 'B'];
const collapse = (path: number[]) => {
  let out = '';
  let prev = 0;
  for (const s of path) {
    if (s !== 0 && s !== prev) out += SYM[s];
    prev = s;
  }
  return out;
};
/** all 3^6 = 729 alignments, with their transcript and probability */
const ALL: { path: number[]; label: string; p: number }[] = [];
(function rec(t: number, path: number[], p: number) {
  if (t === T) {
    ALL.push({ path, label: collapse(path), p });
    return;
  }
  for (let s = 0; s < 3; s++) rec(t + 1, [...path, s], p * P[t][s]);
})(0, [], 1);
const TOTAL = (label: string) => ALL.filter((a) => a.label === label).reduce((x, a) => x + a.p, 0);
const P_AB = TOTAL('AB'); // 0.1276
const P_EMPTY = TOTAL(''); // 0.0072

/** prefix beam search, width 3: the kept beams after each frame */
const BEAM_HIST: { label: string; p: number }[][] = (() => {
  let beams = new Map<string, { pb: number; pnb: number }>([['', { pb: 1, pnb: 0 }]]);
  const hist: { label: string; p: number }[][] = [];
  for (const probs of P) {
    const next = new Map<string, { pb: number; pnb: number }>();
    const get = (k: string) => {
      let v = next.get(k);
      if (!v) {
        v = { pb: 0, pnb: 0 };
        next.set(k, v);
      }
      return v;
    };
    for (const [pre, { pb, pnb }] of beams) {
      get(pre).pb += (pb + pnb) * probs[0];
      for (let s = 1; s < 3; s++) {
        const ch = SYM[s];
        if (pre.endsWith(ch)) {
          get(pre).pnb += pnb * probs[s];
          get(pre + ch).pnb += pb * probs[s];
        } else {
          get(pre + ch).pnb += (pb + pnb) * probs[s];
        }
      }
    }
    beams = new Map([...next.entries()].sort((a, b) => b[1].pb + b[1].pnb - (a[1].pb + a[1].pnb)).slice(0, 3));
    hist.push([...beams.entries()].map(([k, v]) => ({ label: k, p: v.pb + v.pnb })));
  }
  return hist;
})();
const NAME = (label: string) => (label === '' ? 'nothing' : label.split('').join(' '));

// six alignments that all read A B (0 = blank)
const AB_PATHS = [
  [1, 1, 1, 2, 2, 2],
  [0, 1, 1, 0, 2, 2],
  [1, 0, 2, 2, 0, 0],
  [0, 0, 1, 2, 0, 0],
  [1, 1, 0, 2, 0, 0],
  [0, 1, 0, 0, 2, 2],
];

// ── layout ──
const lx = (t: number) => 300 + t * 112;
const ROWS = [220, 330, 440];
const RX = 225; // row labels, right-aligned
const dotR = (p: number) => 56 * Math.sqrt(p);
const SLICE_W = 92;
const STRIP_Y0 = 166;
const STRIP_Y1 = 486;
// bars (right panel)
const BASE = 440;
const BAR_K = 1953; // px per unit of probability: 0.128 → 250 px
const BX_RED = 1000;
const BX_ORG = 1150;
// beam table
const TBL_X = 940;
const TBL_BAR = 1052;
const TBL_K = 230;
const rowY = (rank: number) => 250 + rank * 52;

// the example waveform, cut into six slices
const wave = (x: number) => {
  const e = 0.35 + 0.65 * Math.sin(((x - 250) / 680) * Math.PI) ** 2;
  return e * (0.55 * Math.sin(x * 0.11) + 0.3 * Math.sin(x * 0.27 + 1.3) + 0.15 * Math.sin(x * 0.61 + 0.4));
};
const slicePath = (t: number, cy: number, amp: number) => {
  let d = '';
  const x0 = lx(t) - SLICE_W / 2 + 6;
  for (let i = 0; i <= 20; i++) {
    const x = x0 + ((SLICE_W - 12) * i) / 20;
    d += `${i ? 'L' : 'M'}${x.toFixed(1)},${(cy - wave(x) * amp).toFixed(1)}`;
  }
  return d;
};

// the explosion: many random alignments over twenty columns
const rnd = mulberry32(5);
const BOOM_COLS = 20;
const bx = (c: number) => 300 + c * (560 / (BOOM_COLS - 1));
const BOOM: number[][] = Array.from({ length: 260 }, () => Array.from({ length: BOOM_COLS }, () => Math.floor(rnd() * 3)));
const JIT: number[] = Array.from({ length: ALL.length }, () => (rnd() - 0.5) * 22);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 600, y: 330, k: 1.12 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, 'lattice'), dur: 1.6, ease: ease.move });

  // line 0: six frames, two letters, no alignment
  const waveP = tl.channel('waveP', 0);
  tl.tween(waveP, 1, { at: 0.1, dur: 2.5, ease: ease.linear });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(0, 'six') - 0.1, dur: 0.8, ease: ease.move });
  const framesLbl = vis(tl, 'framesLbl', voice.on(0, 'six'), voice.on(1, 'lattice'), 0.5, 0.4);
  const slots = vis(tl, 'slots', voice.on(0, 'two'), voice.on(1, 'lattice') - 0.2, 0.5, 0.5);
  const tangle = tl.channel('tangle', 0);
  tl.tween(tangle, 1, { at: voice.on(0, 'Nobody'), dur: 1.4, ease: ease.draw });
  tl.tween(tangle, 0, { at: voice.on(1, 'lattice') - 0.3, dur: 0.5, ease: ease.move });
  const which = vis(tl, 'which', voice.on(0, 'which'), voice.on(1, 'lattice') - 0.2, 0.5, 0.4);
  const exLbl = vis(tl, 'exLbl', voice.on(0, 'two'), undefined, 0.5);

  // line 1: the lattice
  const lat = tl.channel('lat', 0);
  tl.tween(lat, 1, { at: voice.on(1, 'lattice') - 0.1, dur: 1.2, ease: ease.move });
  const dots = tl.channel('dots', 0);
  tl.tween(dots, 1, { at: voice.on(1, 'each dot') - 0.1, dur: 1.6, ease: ease.linear });
  const sized = tl.channel('sized', 0);
  tl.tween(sized, 1, { at: voice.on(1, 'sized'), dur: 1.2, ease: ease.linear });
  const col1 = vis(tl, 'col1', voice.on(1, 'probability') - 0.1, voice.at(3), 0.5, 0.4);
  const blankLbl = vis(tl, 'blankLbl', voice.on(1, 'say'), voice.at(2) + 0.6, 0.5, 0.4);

  // line 2: greedy
  const greedyLbl = vis(tl, 'greedyLbl', voice.on(2, 'greedy'), voice.at(3), 0.5, 0.4);
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(2, 'take'), dur: voice.after(2, 'column') - voice.on(2, 'take'), ease: ease.linear });
  tl.tween(pick, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  const nums = vis(tl, 'nums', voice.on(2, 'In this'), voice.at(3), 0.5, 0.4);
  const gLine = tl.channel('gLine', 0);
  tl.tween(gLine, 1, { at: voice.on(2, 'blank') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(gLine, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(gLine, 1, { at: voice.on(6, 'diverge'), dur: 0.5, ease: ease.enter });
  tl.tween(gLine, 0, { at: voice.on(6, 'threw'), dur: 0.8, ease: ease.move });
  const wins = vis(tl, 'wins', voice.on(2, 'wins'), voice.on(2, 'nothing') - 0.1, 0.5, 0.3);
  const gRes = vis(tl, 'gRes', voice.on(2, 'nothing'), voice.at(3), 0.5, 0.4);

  // line 3: many paths read A B
  const rule1 = vis(tl, 'rule1', voice.on(3, 'Repeats'), voice.at(4), 0.5, 0.4);
  const rule2 = vis(tl, 'rule2', voice.on(3, 'blanks'), voice.at(4), 0.5, 0.4);
  const merge1 = tl.channel('merge1', 0);
  tl.tween(merge1, 1, { at: voice.on(3, 'collapse'), dur: 0.8, ease: ease.move });
  const merge2 = tl.channel('merge2', 0);
  tl.tween(merge2, 1, { at: voice.on(3, 'vanish'), dur: 0.8, ease: ease.move });
  const paths = tl.channel('paths', 0);
  tl.tween(paths, 2, { at: voice.on(3, 'Repeats'), dur: 1.4, ease: ease.linear });
  tl.tween(paths, 6, { at: voice.on(3, 'many'), dur: 2.2, ease: ease.linear });
  tl.tween(paths, 0, { at: voice.on(4, 'every') - 0.2, dur: 0.6, ease: ease.move });
  const tag = vis(tl, 'tag', voice.on(3, 'many'), voice.on(4, 'Sum') + 0.3, 0.5, 0.4);
  const readAB = vis(tl, 'readAB', voice.on(3, 'all'), voice.on(4, 'Sum') + 0.3, 0.5, 0.4);

  // line 4: all 729, summed
  const n729 = tl.channel('n729', 0);
  tl.tween(n729, ALL.length, { at: voice.on(4, 'every'), dur: voice.after(4, 'nine') - voice.on(4, 'every'), ease: ease.move });
  const c729 = vis(tl, 'c729', voice.on(4, 'every'), voice.on(4, 'silence') - 0.2, 0.4, 0.6);
  const lbl729 = vis(tl, 'lbl729', voice.on(4, 'every'), voice.on(5, 'blows'), 0.5, 0.4);
  const barRed = tl.channel('barRed', 0);
  tl.tween(barRed, 1, { at: voice.on(4, 'silence'), dur: 0.8, ease: ease.move });
  const barOrg = tl.channel('barOrg', 0);
  tl.tween(barOrg, 1, { at: voice.on(4, 'A then B') - 0.05, dur: 1.0, ease: ease.move });
  const barsO = vis(tl, 'barsO', voice.on(4, 'silence'), voice.on(5, 'keep') - 0.4, 0.3, 0.5);
  tl.tween(barsO, 1, { at: voice.on(7, 'likeliest'), dur: 0.6, ease: ease.enter });
  const v007 = vis(tl, 'v007', voice.on(4, 'zero'), voice.on(5, 'keep') - 0.4, 0.5, 0.4);
  const v128 = vis(tl, 'v128', voice.on(4, 'zero#4'), voice.on(5, 'keep') - 0.4, 0.5, 0.4);
  const x18 = vis(tl, 'x18', voice.on(4, 'Eighteen'), voice.on(5, 'keep') - 0.4, 0.5, 0.4);

  // line 5: too many paths; the beam keeps three, extends, merges, prunes
  const boom = tl.channel('boom', 0);
  tl.tween(boom, 1, { at: voice.on(5, 'blows') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(boom, 0, { at: voice.on(5, 'beam') - 0.2, dur: 1.0, ease: ease.move });
  const tooMany = vis(tl, 'tooMany', voice.on(5, 'blows'), voice.on(5, 'beam') - 0.2, 0.5, 0.4);
  const width3 = vis(tl, 'width3', voice.on(5, 'beam'), voice.on(7, 'likeliest') - 0.3, 0.5, 0.4);
  const tbl = vis(tl, 'tbl', voice.on(5, 'keep'), voice.on(7, 'likeliest') - 0.3, 0.5, 0.4);
  const ext = tl.channel('ext', 0);
  tl.tween(ext, 1, { at: voice.on(5, 'extend'), dur: 1.0, ease: ease.move });
  const mrg = tl.channel('mrg', 0);
  tl.tween(mrg, 1, { at: voice.on(5, 'sum'), dur: 0.9, ease: ease.move });
  const prn = tl.channel('prn', 0);
  tl.tween(prn, 1, { at: voice.on(5, 'prune'), dur: 0.7, ease: ease.move });
  const mrgLbl = vis(tl, 'mrgLbl', voice.on(5, 'merge'), voice.at(6), 0.4, 0.4);
  const prnLbl = vis(tl, 'prnLbl', voice.on(5, 'prune'), voice.at(6), 0.4, 0.4);

  // line 6: frame by frame
  const cursor = vis(tl, 'cursor', voice.on(5, 'keep'), voice.on(6, 'threw'), 0.4, 0.5);
  const bf = tl.channel('bf', 0); // which frame the beam has read (0 = frame 1)
  tl.tween(bf, 1, { at: voice.on(5, 'extend'), dur: 1.0, ease: ease.move });
  tl.tween(bf, 2, { at: voice.on(6, 'overtaken') + 0.5, dur: 0.5, ease: ease.move });
  tl.tween(bf, 3, { at: voice.on(6, 'By#2') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(bf, 4, { at: voice.on(6, 'A then B') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bf, 5, { at: voice.on(6, 'never') - 0.1, dur: 0.5, ease: ease.move });
  const f2 = vis(tl, 'f2', voice.on(6, 'By'), voice.on(6, 'By#2') - 0.2, 0.5, 0.3);
  const f5 = vis(tl, 'f5', voice.on(6, 'A then B'), voice.on(7, 'likeliest') - 0.3, 0.5, 0.4);

  // line 7: the lesson
  const neq = vis(tl, 'neq', voice.on(7, 'likeliest'), undefined, 0.6);
  const sumFirst = vis(tl, 'sumFirst', voice.on(7, 'sum'), undefined, 0.6);
  const orSearch = vis(tl, 'orSearch', voice.on(7, 'or'), undefined, 0.6);
  const finalNames = vis(tl, 'finalNames', voice.on(7, 'likeliest'), undefined, 0.6);

  return {
    tl, life, cam, waveP, cut, framesLbl, slots, tangle, which, exLbl, lat, dots, sized, col1, blankLbl,
    greedyLbl, pick, nums, gLine, wins, gRes, rule1, rule2, merge1, merge2, paths, tag, readAB,
    n729, c729, lbl729, barRed, barOrg, barsO, v007, v128, x18, boom, tooMany, width3, tbl, ext, mrg, prn, mrgLbl,
    prnLbl, cursor, bf, f2, f5, neq, sumFirst, orSearch, finalNames,
  };
}
const scene = buildScene();

const ROW_COLOR = ['#aab3c2', MEM_LIT, CLUE];

/** the many-alignments layer: 729 paths (line 4), or the explosion (line 5) */
function drawPaths(ctx: CanvasRenderingContext2D, s: SceneState) {
  const n = Math.floor(s.get(scene.n729));
  const o729 = s.get(scene.c729);
  if (o729 > 0.01 && n > 0) {
    ctx.lineWidth = 1.3;
    for (let i = 0; i < n; i++) {
      const a = ALL[i];
      ctx.strokeStyle = a.label === 'AB' ? MEM_LIT : a.label === '' ? PLAIN : '#8a93a3';
      ctx.globalAlpha = o729 * (a.label === 'AB' ? 0.32 : 0.1);
      ctx.beginPath();
      a.path.forEach((sym, t) => {
        const x = lx(t);
        const y = ROWS[sym] + JIT[i];
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }
  const boom = s.get(scene.boom);
  if (boom > 0.01) {
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = '#c99a5a';
    BOOM.forEach((p, i) => {
      ctx.globalAlpha = boom * 0.16;
      ctx.beginPath();
      p.forEach((sym, c) => {
        const x = bx(c);
        const y = ROWS[sym] + JIT[i] * 0.8;
        if (c === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
  }
  ctx.globalAlpha = 1;
}

/** the table's rows for line 5: frame 1 → extended → merged → pruned */
function demoRows(ext: number, mrg: number, prn: number) {
  const f1 = BEAM_HIST[0]; // ∅ .44, A .36, B .20
  const rank1 = (l: string) => f1.findIndex((r) => r.label === l);
  const p = P[1];
  const ofs = (l: string) => f1.find((r) => r.label === l)?.p ?? 0;
  // candidates before merging: [name, value, parent, slot before merge (7 rows), merged name]
  const pre: [string, number, string, number, string][] = [
    ['A', ofs('A') * (p[0] + p[1]), 'A', 0, 'A'],
    ['A', ofs('') * p[1], '', 1, 'A'],
    ['B', ofs('B') * (p[0] + p[2]), 'B', 2, 'B'],
    ['B', ofs('') * p[2], '', 3, 'B'],
    ['', ofs('') * p[0], '', 4, ''],
    ['BA', ofs('B') * p[1], 'B', 5, 'BA'],
    ['AB', ofs('A') * p[2], 'A', 6, 'AB'],
  ];
  const mergedOrder = ['A', 'B', '', 'BA', 'AB'];
  const sums = new Map<string, number>();
  pre.forEach(([, v, , , m]) => sums.set(m, (sums.get(m) ?? 0) + v));
  return pre.map(([name, v, parent, slot, m]) => {
    const y0 = rowY(rank1(parent));
    const y1 = 246 + slot * 34;
    const mr = mergedOrder.indexOf(m);
    const y2 = rowY(mr);
    const y = lerp(lerp(y0, y1, smooth(ext)), y2, smooth(mrg));
    const val = lerp(v, sums.get(m) ?? v, smooth(mrg));
    const dropped = mr >= 3 ? smooth(prn) : 0;
    // the second copy of a merged row disappears into the first
    const dup = slot === 1 || slot === 3 ? smooth(mrg) : 0;
    return { name, y, val, o: (1 - dropped) * (1 - dup) * (ext > 0 ? 1 : slot === 0 || slot === 2 || slot === 4 ? 1 : 0), key: `${slot}` };
  });
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const lat = s.get(scene.lat);
  const cut = s.get(scene.cut);
  const dots = s.get(scene.dots);
  const boom = s.get(scene.boom);
  const pick = s.get(scene.pick);
  const nums = s.get(scene.nums);
  const pathsU = s.get(scene.paths);
  const barsO = s.get(scene.barsO);
  const bf = s.get(scene.bf);
  const final = s.get(scene.finalNames);

  const colX = (t: number) => lerp(lx(t), bx(t), boom * 0.85);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        {[
          ['#f4f6fa', '#aab3c2', '#5a6272'],
          ['#fff1dc', '#ffb35c', '#a5520c'],
          ['#fff6c8', '#f2c744', '#8c680c'],
        ].map(([a, b, c], i) => (
          <radialGradient key={i} id={`${UID}-dot${i}`} cx="0.38" cy="0.32" r="0.75">
            <stop offset="0" stopColor={a} />
            <stop offset="0.45" stopColor={b} />
            <stop offset="1" stopColor={c} />
          </radialGradient>
        ))}
      </defs>

      {/* ── the six frames: waveform slices, which become the lattice's columns ── */}
      {Array.from({ length: T }, (_, t) => {
        const wp = clamp01(s.get(scene.waveP) * 6 - t);
        if (wp <= 0) return null;
        const y0 = lerp(140, STRIP_Y0, lat);
        const y1 = lerp(330, STRIP_Y1, lat);
        const w = lerp(SLICE_W + 20 * (1 - cut), SLICE_W, cut);
        const x = colX(t);
        return (
          <g key={t} opacity={1 - boom * 0.8}>
            <rect x={x - w / 2} y={y0} width={w} height={y1 - y0} rx={14} fill="#121826" stroke={mix('#121826', '#3a4458', Math.max(cut, lat))} strokeWidth={1.5} />
            <path
              d={slicePath(t, lerp(235, 110, lat), lerp(62, 0, lat))}
              fill="none"
              stroke={MEM_LIT}
              strokeWidth={2.5}
              strokeOpacity={(1 - lat) * 0.9}
              pathLength={1}
              strokeDasharray={`${wp} 1`}
            />
          </g>
        );
      })}
      <Label x={lx(T - 1) + 70} y={248} size={30} color={INK} weight={700} anchor="start" o={s.get(scene.framesLbl)}>
        6 frames
      </Label>
      {/* two letter slots and the tangle */}
      {s.get(scene.slots) > 0 && (
        <g opacity={s.get(scene.slots)}>
          {[0, 1].map((k) => (
            <g key={k}>
              <rect x={540 + k * 140 - 36} y={420} width={72} height={72} rx={14} fill="#141a26" stroke={MEM_LIT} strokeOpacity={0.7} strokeWidth={2} />
              <Label x={540 + k * 140} y={470} size={40} color={k === 0 ? MEM_LIT : CLUE} o={0.45} weight={800}>
                {k === 0 ? 'A' : 'B'}
              </Label>
            </g>
          ))}
          <Label x={790} y={466} size={30} color={INK} weight={700} anchor="start">
            2 letters
          </Label>
        </g>
      )}
      {s.get(scene.tangle) > 0 &&
        Array.from({ length: T * 2 }, (_, i) => {
          const t = i % T;
          const k = Math.floor(i / T);
          const x1 = lx(t);
          const x2 = 540 + k * 140;
          const wob = Math.sin(i * 2.3 + life * 1.5) * 30;
          return (
            <path
              key={i}
              d={`M${x1},334 C${x1 + wob},380 ${x2 - wob},370 ${x2},418`}
              fill="none"
              stroke={SOFT}
              strokeOpacity={0.45}
              strokeWidth={1.5}
              pathLength={1}
              strokeDasharray={`${s.get(scene.tangle)} 1`}
            />
          );
        })}
      {s.get(scene.tangle) > 0.5 &&
        [0, 1, 2].map((k) => (
          <Label key={k} x={420 + k * 200} y={388 + (k % 2) * 8} size={34} color={CLUE} weight={800} o={(s.get(scene.tangle) - 0.5) * 2 * (0.8 + 0.2 * Math.sin(life * 3 + k))}>
            ?
          </Label>
        ))}
      <Label x={640} y={86} size={34} color={INK} weight={700} o={s.get(scene.which)}>
        which frame is which?
      </Label>

      {/* ── the lattice ── */}
      <CanvasLayer state={s} draw={drawPaths} />
      {lat > 0 && (
        <g opacity={lat}>
          {ROWS.map((y, sym) => (
            <Label key={sym} x={RX} y={y + (sym ? 14 : 10)} size={sym ? 40 : 30} color={ROW_COLOR[sym]} weight={800} anchor="end">
              {['blank', 'A', 'B'][sym]}
            </Label>
          ))}
        </g>
      )}
      <Label x={RX} y={ROWS[0] + 42} size={22} color={SOFT} anchor="end" o={s.get(scene.blankLbl)}>
        = say nothing
      </Label>
      {/* ghost columns during the explosion */}
      {boom > 0.01 &&
        Array.from({ length: BOOM_COLS }, (_, c) =>
          ROWS.map((y, sym) => <circle key={`${c}-${sym}`} cx={bx(c)} cy={y} r={5} fill={ROW_COLOR[sym]} opacity={boom * 0.7} />),
        )}
      {/* greedy line along the blank row */}
      {s.get(scene.gLine) > 0 && (
        <line
          x1={lx(0)}
          y1={ROWS[0]}
          x2={lerp(lx(0), lx(T - 1), Math.min(1, s.get(scene.gLine) * 1.0))}
          y2={ROWS[0]}
          stroke={PLAIN}
          strokeWidth={6}
          strokeLinecap="round"
          opacity={s.get(scene.gLine) < 1 && s.t > voice.at(6) ? s.get(scene.gLine) : Math.min(1, s.get(scene.gLine) * 3)}
        />
      )}
      {/* the six A B paths */}
      {pathsU > 0 &&
        AB_PATHS.map((path, k) => {
          const u = clamp01(pathsU - k);
          if (u <= 0) return null;
          const off = (k - 2.5) * 5;
          const bold = (k === 0 && s.get(scene.rule1) > 0 && s.t < voice.on(3, 'many')) || (k === 1 && s.get(scene.rule2) > 0 && s.t < voice.on(3, 'many'));
          const d = path.map((sym, t) => `${t ? 'L' : 'M'}${lx(t)},${ROWS[sym] + off}`).join('') + ` L${lx(T - 1) + 70},${ROWS[1] + off * 0.4}`;
          return (
            <path
              key={k}
              d={d}
              fill="none"
              stroke={mix(MEM, CLUE, k / 5)}
              strokeWidth={bold ? 6 : 3.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${u} 1`}
              opacity={s.t > voice.on(4, 'every') ? clamp01(pathsU / 6) : 1}
            />
          );
        })}
      {/* dots, sized by probability */}
      {lat > 0 &&
        P.map((col, t) =>
          col.map((p, sym) => {
            const u = stag(dots, t, T, 1.5);
            if (u <= 0) return null;
            const pulse = 1 + 0.12 * bump(s.get(scene.sized) * 1.3 - t * 0.05);
            const r = dotR(p) * ease.pop(u) * pulse * (1 - 0.78 * boom);
            const x = colX(t);
            const y = ROWS[sym];
            const picked = sym === 0 && clamp01(pick * 6 - t) > 0;
            const showNum = (t === 0 && s.get(scene.col1) > 0 && (sym < 2 || nums < 0.5)) || (nums > 0 && sym < 2);
            return (
              <g key={`${t}-${sym}`}>
                <circle cx={x} cy={y} r={r * 1.55} fill={`url(#${UID}-${sym === 0 ? 'glowNeg' : sym === 1 ? 'glowMem' : 'glowClue'})`} opacity={sym === 0 ? 0.18 : 0.45} />
                <circle cx={x} cy={y} r={r} fill={`url(#${UID}-dot${sym})`} stroke={picked ? PLAIN : '#ffffff'} strokeOpacity={picked ? 1 : 0.25} strokeWidth={picked ? 5 : 1.5} />
                {showNum && boom < 0.2 && (
                  <text x={x} y={y + 8} fontSize={22} fontFamily={mono} fontWeight={800} textAnchor="middle" fill="#10141c" opacity={t === 0 ? Math.max(s.get(scene.col1), nums) : nums}>
                    {p.toFixed(2)}
                  </text>
                )}
              </g>
            );
          }),
        )}
      <Label x={640} y={86} size={30} color={INK} weight={700} o={s.get(scene.col1) * (1 - s.get(scene.greedyLbl))}>
        0.44 · 0.36 · 0.20
      </Label>
      <Label x={RX - 160} y={556} size={22} color={SOFT} anchor="start" o={s.get(scene.exLbl)}>
        a made-up example: the word is A B
      </Label>

      {/* line 2 */}
      <Label x={580} y={86} size={30} color={PLAIN} weight={700} o={s.get(scene.greedyLbl)}>
        greedy: biggest dot in each column
      </Label>
      <Label x={580} y={128} size={30} color={INK} weight={700} o={s.get(scene.wins)}>
        blank wins all six
      </Label>
      <g opacity={s.get(scene.gRes)}>
        <rect x={lx(T - 1) + 60} y={ROWS[0] - 30} width={236} height={60} rx={12} fill="#2a1416" stroke={PLAIN} strokeWidth={2} />
        <Label x={lx(T - 1) + 178} y={ROWS[0] + 11} size={30} color={PLAIN} weight={800}>
          result: nothing
        </Label>
      </g>

      {/* line 3: the rules */}
      <g opacity={s.get(scene.rule1)}>
        <Label x={250} y={86} size={28} color={INK} weight={700} anchor="start">
          repeats merge:
        </Label>
        {(() => {
          const u = smooth(s.get(scene.merge1));
          const letters = ['A', 'A', 'A', 'B', 'B', 'B'];
          return letters.map((l, i) => {
            const grp = i < 3 ? 0 : 1;
            const x = lerp(480 + i * 34, 480 + 40 + grp * 40, u);
            return (
              <Label key={i} x={x} y={86} size={30} color={i < 3 ? MEM_LIT : CLUE} weight={800} font={mono} o={i % 3 === 0 ? 1 : 1 - u * 0.999}>
                {l}
              </Label>
            );
          });
        })()}
      </g>
      <g opacity={s.get(scene.rule2)}>
        <Label x={250} y={128} size={28} color={INK} weight={700} anchor="start">
          blanks vanish:
        </Label>
        {(() => {
          const u = smooth(s.get(scene.merge2));
          const letters = ['·', 'A', 'A', '·', 'B', 'B'];
          let k = 0;
          return letters.map((l, i) => {
            const blank = l === '·';
            const target = blank ? 480 + i * 34 : 480 + 40 + (k++ < 2 ? 0 : 40);
            const x = lerp(480 + i * 34, target, u);
            const keep = !blank && (i === 1 || i === 4);
            return (
              <Label key={i} x={x} y={128} size={30} color={blank ? SOFT : l === 'A' ? MEM_LIT : CLUE} weight={800} font={mono} o={keep ? 1 : 1 - u * 0.999}>
                {l}
              </Label>
            );
          });
        })()}
      </g>
      {s.get(scene.tag) > 0 && (
        <g opacity={s.get(scene.tag)}>
          <rect x={lx(T - 1) + 72} y={ROWS[1] - 30} width={110} height={60} rx={14} fill="#3a2508" stroke={MEM_LIT} strokeWidth={2.5} />
          <Label x={lx(T - 1) + 127} y={ROWS[1] + 12} size={34} color={MEM_LIT} weight={800}>
            A B
          </Label>
        </g>
      )}
      <g opacity={s.get(scene.readAB)}>
        <Label x={lx(T - 1) + 72} y={ROWS[1] - 74} size={28} color={INK} weight={700} anchor="start">
          all of these
        </Label>
        <Label x={lx(T - 1) + 72} y={ROWS[1] - 42} size={28} color={INK} weight={700} anchor="start">
          read A B
        </Label>
      </g>

      {/* line 4 */}
      <g opacity={s.get(scene.lbl729)}>
        <Label x={580} y={92} size={64} color={MEM_LIT} weight={800} anchor="end" font={mono}>
          {`${Math.round(s.get(scene.n729))}`}
        </Label>
        <Label x={600} y={86} size={30} color={INK} weight={700} anchor="start">
          alignments, all summed
        </Label>
      </g>
      {barsO > 0 && (
        <g opacity={barsO}>
          <line x1={BX_RED - 60} y1={BASE} x2={BX_ORG + 60} y2={BASE} stroke={SOFT} strokeWidth={2} />
          {(() => {
            const hr = P_EMPTY * BAR_K * s.get(scene.barRed);
            const ho = P_AB * BAR_K * s.get(scene.barOrg);
            return (
              <g>
                <rect x={BX_RED - 40} y={BASE - hr} width={80} height={hr} rx={4} fill={PLAIN} />
                <rect x={BX_ORG - 40} y={BASE - ho} width={80} height={ho} rx={6} fill={`url(#${UID}-belt)`} />
                <Label x={BX_RED} y={BASE - hr - 14} size={30} color={PLAIN} weight={800} o={Math.max(s.get(scene.v007), final)}>
                  0.007
                </Label>
                <Label x={BX_ORG} y={BASE - ho - 14} size={30} color={MEM_LIT} weight={800} o={Math.max(s.get(scene.v128), final)}>
                  0.128
                </Label>
              </g>
            );
          })()}
          <Label x={BX_RED} y={BASE + 34} size={26} color={PLAIN} weight={700} o={1 - final}>
            nothing
          </Label>
          <Label x={BX_ORG} y={BASE + 34} size={26} color={MEM_LIT} weight={700} o={(1 - final) * clamp01(s.get(scene.barOrg) * 3)}>
            A B
          </Label>
          <g opacity={final}>
            <Label x={BX_RED} y={BASE + 34} size={24} color={PLAIN} weight={700}>
              greedy:
            </Label>
            <Label x={BX_RED} y={BASE + 62} size={24} color={PLAIN} weight={700}>
              nothing
            </Label>
            <Label x={BX_ORG} y={BASE + 34} size={24} color={MEM_LIT} weight={700}>
              summed:
            </Label>
            <Label x={BX_ORG} y={BASE + 62} size={24} color={MEM_LIT} weight={700}>
              A B
            </Label>
          </g>
          <Label x={(BX_RED + BX_ORG) / 2} y={300} size={52} color={INK} weight={800} o={Math.max(s.get(scene.x18), final)}>
            18×
          </Label>
        </g>
      )}

      {/* line 5 */}
      <Label x={580} y={86} size={34} color={INK} weight={700} o={s.get(scene.tooMany)}>
        too many paths
      </Label>
      <Label x={TBL_X} y={200} size={28} color={INK} weight={700} anchor="start" o={s.get(scene.width3)}>
        beam width 3
      </Label>
      {/* cursor over the lattice */}
      {s.get(scene.cursor) > 0 && (
        <line
          x1={lerp(lx(0), lx(T - 1), bf / (T - 1))}
          y1={STRIP_Y0 - 6}
          x2={lerp(lx(0), lx(T - 1), bf / (T - 1))}
          y2={STRIP_Y1 + 6}
          stroke={INK}
          strokeWidth={2.5}
          strokeDasharray="8 7"
          strokeDashoffset={-life * 20}
          opacity={s.get(scene.cursor)}
        />
      )}
      {/* the beam table */}
      {s.get(scene.tbl) > 0 &&
        (() => {
          const inDemo = s.t < voice.at(6) - 0.3;
          const rows: { name: string; y: number; val: number; o: number; key: string }[] = [];
          if (inDemo) {
            rows.push(...demoRows(s.get(scene.ext), s.get(scene.mrg), s.get(scene.prn)));
          } else {
            const fi = Math.min(T - 2, Math.floor(bf));
            const u = smooth(bf - fi);
            const a = BEAM_HIST[fi];
            const b = BEAM_HIST[fi + 1];
            const labels = [...new Set([...a.map((r) => r.label), ...b.map((r) => r.label)])];
            labels.forEach((l) => {
              const ra = a.findIndex((r) => r.label === l);
              const rb = b.findIndex((r) => r.label === l);
              const ya = rowY(ra < 0 ? 3 : ra);
              const yb = rowY(rb < 0 ? 3 : rb);
              const pa = ra < 0 ? 0 : a[ra].p;
              const pb = rb < 0 ? 0 : b[rb].p;
              rows.push({ name: l, y: lerp(ya, yb, u), val: lerp(pa, pb, u), o: lerp(ra < 0 ? 0 : 1, rb < 0 ? 0 : 1, u), key: l });
            });
          }
          return (
            <g opacity={s.get(scene.tbl)}>
              {rows.map((r) =>
                r.o > 0.01 ? (
                  <g key={r.key} opacity={r.o}>
                    <text x={TBL_X} y={r.y + 9} fontSize={26} fontFamily={mono} fontWeight={800} fill={r.name === 'AB' ? MEM_LIT : r.name === '' ? PLAIN : INK}>
                      {NAME(r.name)}
                    </text>
                    <rect x={TBL_BAR} y={r.y - 13} width={Math.max(3, r.val * TBL_K)} height={26} rx={6} fill={r.name === 'AB' ? MEM : r.name === '' ? PLAIN : '#6b7488'} />
                  </g>
                ) : null,
              )}
            </g>
          );
        })()}
      <Label x={1236} y={rowY(0) + 9} size={24} color={MEM_LIT} weight={700} anchor="end" o={s.get(scene.mrgLbl)}>
        merge
      </Label>
      <Label x={1236} y={rowY(3) + 30} size={24} color={PLAIN} weight={700} anchor="end" o={s.get(scene.prnLbl)}>
        prune
      </Label>

      {/* line 6 */}
      <Label x={580} y={86} size={32} color={INK} weight={700} o={s.get(scene.f2)}>
        frame 2: A leads nothing
      </Label>
      <Label x={580} y={86} size={32} color={MEM_LIT} weight={700} o={s.get(scene.f5)}>
        frame 5: A B takes the lead
      </Label>

      {/* line 7 */}
      <Label x={580} y={70} size={32} color={INK} weight={700} o={s.get(scene.neq)}>
        the likeliest path ≠ the likeliest answer
      </Label>
      <Label x={580} y={110} size={30} color={MEM_LIT} weight={800} o={s.get(scene.sumFirst)}>
        sum first, then decide
      </Label>
      <Label x={580} y={146} size={26} color={SOFT} o={s.get(scene.orSearch)}>
        or search as if you had
      </Label>
    </Camera>
  );
}
export const vizScene = () => scene;
