// The Delta Rule, chapter 5: a transition is a diagonal minus one column × row; eight multiply into the same shape, checked to 3.9 × 10⁻¹⁶.
import type { ReactNode } from 'react';
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  INK,
  KEY,
  MemoryGrid,
  PURPLE,
  PURPLE_LIT,
  RIGHT,
  SOFT,
  TROUBLE,
  Tag,
  Txt,
  VAL,
  VecBar,
  bump,
  clamp01,
  hash,
  lerp,
  mix,
  readOut,
  stag,
  unitVec,
  zeros,
} from './cast';
import type { Mat, Vec } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);

// ── the real run: C = 8 transitions A_t = Λ_t − u_t r_tᵀ, d = 8, the paper's chunk recursion (seed 20260714) ──
const D = 8;
const C = 8;
const rand = mulberry32(20260714);
const LAM: Vec[] = [];
const US: Vec[] = [];
const RS: Vec[] = [];
for (let t = 0; t < C; t++) {
  LAM.push(Array.from({ length: D }, () => 0.85 + rand() * 0.14));
  const k = unitVec(rand, D);
  const beta = 0.5 + rand() * 0.5;
  US.push(k.map((x) => beta * x)); // u_t = β_t k_t
  RS.push(k.map((x, i) => LAM[t][i] * x)); // r_t = Λ_tᵀ k_t
}
const matmul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((acc, x, k) => acc + x * B[k][j], 0)));
const denseA = (t: number): Mat =>
  Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => (i === j ? LAM[t][i] : 0) - US[t][i] * RS[t][j]));
/** running dense products A_t ··· A_1, t = 1..8 */
const RUNNING: Mat[] = (() => {
  const out: Mat[] = [denseA(0)];
  for (let t = 1; t < C; t++) out.push(matmul(denseA(t), out[t - 1]));
  return out;
})();
const P_DENSE = RUNNING[C - 1];
interface WY {
  Gam: Vec;
  Y: Vec[]; // columns
  W: Vec[];
  M: Mat;
}
const WY_STEPS: WY[] = (() => {
  const out: WY[] = [];
  let Gam: Vec = new Array(D).fill(1) as number[];
  let Y: Vec[] = [];
  let W: Vec[] = [];
  let Mm: Mat = [];
  for (let t = 0; t < C; t++) {
    const wcol = RS[t].map((x, i) => Gam[i] * x);
    const rY = Y.map((col) => RS[t].reduce((acc, x, i) => acc + x * col[i], 0));
    const rYM = Mm.length ? Mm[0].map((_, j) => rY.reduce((acc, x, i) => acc + x * (Mm[i][j] ?? 0), 0)) : [];
    Mm = Mm.map((r) => [...r, 0]);
    Mm.push([...rYM.map((x) => -x), 1]);
    Y = Y.map((col) => col.map((x, i) => LAM[t][i] * x));
    Y.push([...US[t]]);
    W = [...W, wcol];
    Gam = Gam.map((g, i) => LAM[t][i] * g);
    out.push({ Gam: [...Gam], Y: Y.map((c) => [...c]), W: W.map((c) => [...c]), M: Mm.map((r) => [...r]) });
  }
  return out;
})();
const FIN = WY_STEPS[C - 1];
const diagM = (g: Vec): Mat => g.map((x, i) => g.map((_, j) => (i === j ? x : 0)));
/** Y M Wᵀ, the correction */
const CORR: Mat = Array.from({ length: D }, (_, i) =>
  Array.from({ length: D }, (_, j) => {
    let s = 0;
    for (let a = 0; a < C; a++) for (let b = 0; b < C; b++) s += FIN.Y[a][i] * FIN.M[a][b] * FIN.W[b][j];
    return s;
  }),
);
// rebuilt entry by entry, in the same order as the original check: Γ_ii, then minus each Y M Wᵀ term
const REBUILT: Mat = Array.from({ length: D }, (_, i) =>
  Array.from({ length: D }, (_, j) => {
    let v = i === j ? FIN.Gam[i] : 0;
    for (let a = 0; a < C; a++) for (let b = 0; b < C; b++) v -= FIN.Y[a][i] * FIN.M[a][b] * FIN.W[b][j];
    return v;
  }),
);
const DIFF: Mat = P_DENSE.map((r, i) => r.map((x, j) => x - REBUILT[i][j]));
let MAX_DIFF = 0;
let MAX_I = 0;
let MAX_J = 0;
DIFF.forEach((r, i) =>
  r.forEach((x, j) => {
    if (Math.abs(x) > MAX_DIFF) {
      MAX_DIFF = Math.abs(x);
      MAX_I = i;
      MAX_J = j;
    }
  }),
);
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const sci = (v: number) => {
  const e = Math.floor(Math.log10(v));
  const m = v / Math.pow(10, e);
  return `${m.toFixed(1)} × 10${String(e).split('').map((c) => SUP[c] ?? c).join('')}`;
};
const MAX_TXT = sci(MAX_DIFF); // 3.9 × 10⁻¹⁶
const A1 = denseA(0);
const LAM1 = diagM(LAM[0]);
const UR1: Mat = US[0].map((u) => RS[0].map((r) => u * r));
const DENSE_EX: Mat = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => (hash(i, j, 41) - 0.5) * 1.1));
// the closing memory: a small delta-rule run, 10 random writes into 16 × 16
const FINAL: Mat = (() => {
  const r = mulberry32(20261229);
  let S = zeros(16);
  for (let t = 0; t < 10; t++) {
    const k = unitVec(r, 16);
    const v = unitVec(r, 16);
    const p = readOut(S, k);
    S = S.map((row, i) => row.map((x, j) => x + k[i] * (v[j] - p[j])));
  }
  return S;
})();

const HEAT = 0.6;
const PT = 34; // pitch of an 8 × 8 matrix
const MW = PT * D;
const XL = 80;
const XM = 450;
const XR = 900;
const MY = 170;
const GAMMA_C = '#fbbf24';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 80, { at: 0, dur: T, ease: ease.linear });

  // line 0: the chain
  const chainIn = tl.channel('chainIn', 0);
  const cursor = tl.channel('cursor', 0);
  const chainOn = tl.channel('chainOn', 1);
  const needsOn = tl.channel('needsOn', 0);
  const procOn = tl.channel('procOn', 0);
  const worstOn = tl.channel('worstOn', 0);
  tl.tween(chainIn, 1, { at: 0, dur: 1.4, ease: ease.enter });
  tl.tween(cursor, 8.99, { at: 1.0, dur: voice.end(0) + 0.8 - 1.0, ease: ease.linear });
  tl.tween(needsOn, 1, { at: voice.on(0, 'each'), dur: 0.5, ease: ease.enter });
  tl.tween(procOn, 1, { at: voice.on(0, 'worst'), dur: 0.6, ease: ease.enter });
  tl.tween(worstOn, 1, { at: voice.on(0, 'parallel'), dur: 0.5, ease: ease.enter });

  // line 1: one transition = diagonal − column × row
  const l1 = voice.at(1);
  const aOn = tl.channel('aOn', 0);
  const split = tl.channel('split', 0);
  const denseOn = tl.channel('denseOn', 0);
  const aLbl = tl.channel('aLbl', 0);
  tl.tween(chainOn, 0, { at: l1, dur: 0.6, ease: ease.enter });
  tl.tween(aOn, 1, { at: voice.on(1, 'every'), dur: 0.7, ease: ease.enter });
  tl.tween(aLbl, 1, { at: voice.on(1, 'transition'), dur: 0.5, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(1, 'diagonal'), dur: 1.2, ease: ease.move });
  tl.tween(denseOn, 1, { at: voice.on(1, 'not'), dur: 0.5, ease: ease.enter });

  // line 2: eight of them, one product of the same shape
  const l2 = voice.at(2);
  const cards = tl.channel('cards', 0);
  const merge = tl.channel('merge', 0);
  const prod = tl.channel('prod', 0); // 0: A's parts, 1: P's parts
  const pLbl = tl.channel('pLbl', 0);
  tl.tween(denseOn, 0, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.on(2, 'chunk'), dur: voice.after(2, 'them') - voice.on(2, 'chunk'), ease: ease.enter });
  tl.tween(merge, 1, { at: voice.on(2, 'keeping'), dur: 1.1, ease: ease.move });
  tl.tween(prod, 1, { at: voice.on(2, 'keeping') + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(pLbl, 1, { at: voice.on(2, 'product'), dur: 0.5, ease: ease.enter });

  // line 3: factors grow token by token
  const l3 = voice.at(3);
  const grow = tl.channel('grow', 0); // tokens absorbed, 0..8
  const growOn = tl.channel('growOn', 0);
  const rankOn = tl.channel('rankOn', 0);
  const reset = tl.channel('reset', 0);
  tl.tween(growOn, 1, { at: l3, dur: 0.6, ease: ease.move });
  tl.tween(grow, 1, { at: voice.on(3, 'absorbed') - 0.3, dur: 0.4, ease: ease.move });
  const g0 = voice.on(3, 'diagonal');
  const g1 = voice.after(3, 'token#2');
  for (let t = 2; t <= C; t++) tl.tween(grow, t, { at: g0 + ((t - 2) * (g1 - g0)) / 7, dur: 0.35, ease: ease.move });
  tl.tween(rankOn, 1, { at: voice.on(3, 'rank'), dur: 0.5, ease: ease.enter });
  tl.tween(reset, 1, { at: voice.on(3, 'never'), dur: 0.8, ease: ease.move });

  // line 4: run it — dense vs rebuilt
  const l4 = voice.at(4);
  const recipe = tl.channel('recipe', 0);
  const ran = tl.channel('ran', 0);
  const factorsOn = tl.channel('factorsOn', 0);
  tl.tween(factorsOn, 1, { at: voice.on(4, 'recipe'), dur: 0.6, ease: ease.enter });
  const dense = tl.channel('dense', 0); // 0..8 transitions multiplied in
  const denseGrid = tl.channel('denseGrid', 0);
  const rebuild = tl.channel('rebuild', 0);
  tl.tween(growOn, 2, { at: l4 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(recipe, 1, { at: voice.on(4, 'recipe'), dur: 0.6, ease: ease.enter });
  tl.tween(ran, 1, { at: voice.on(4, 'we'), dur: 0.5, ease: ease.pop });
  tl.tween(denseGrid, 1, { at: l4 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(dense, 8, { at: voice.on(4, 'multiply'), dur: voice.after(4, 'densely') + 0.6 - voice.on(4, 'multiply'), ease: ease.linear });
  tl.tween(rebuild, 1, { at: voice.on(4, 'rebuild'), dur: voice.after(4, 'factors') - voice.on(4, 'rebuild') + 0.3, ease: ease.move });

  // line 5: the difference
  const l5 = voice.at(5);
  const sub = tl.channel('sub', 0);
  const scan = tl.channel('scan', 0);
  const maxOn = tl.channel('maxOn', 0);
  const dust = tl.channel('dust', 0);
  const exact = tl.channel('exact', 0);
  tl.tween(recipe, 0, { at: l5, dur: 0.4, ease: ease.enter });
  tl.tween(ran, 0, { at: l5, dur: 0.4, ease: ease.enter });
  tl.tween(sub, 1, { at: l5, dur: 1.3, ease: ease.move });
  tl.tween(scan, 1, { at: voice.on(5, 'sixty'), dur: 1.4, ease: ease.linear });
  tl.tween(maxOn, 1, { at: voice.on(5, 'four#2'), dur: 0.6, ease: ease.enter });
  tl.tween(dust, 1, { at: voice.on(5, 'floating'), dur: 0.9, ease: ease.move });
  tl.tween(exact, 1, { at: voice.on(5, 'exact'), dur: 0.5, ease: ease.pop });

  // line 6: chunks in parallel, one handoff between
  const l6 = voice.at(6);
  const blocks = tl.channel('blocks', 0);
  const flow = tl.channel('flow', 0); // 0..4 chunks done
  const insideOn = tl.channel('insideOn', 0);
  const handOn = tl.channel('handOn', 0);
  const kdaTick = tl.channel('kdaTick', 0);
  const gdnTick = tl.channel('gdnTick', 0);
  for (const ch of [sub, maxOn, dust, exact]) tl.tween(ch, ch === sub ? 2 : 0, { at: l6 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(blocks, 1, { at: l6 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(insideOn, 1, { at: voice.on(6, 'inside'), dur: 0.5, ease: ease.enter });
  tl.tween(flow, 1, { at: voice.on(6, 'inside') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(handOn, 1, { at: voice.on(6, 'between'), dur: 0.5, ease: ease.enter });
  tl.tween(flow, 2, { at: voice.on(6, 'handoff') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(flow, 3, { at: voice.on(6, 'kimi') - 0.2, dur: 1.0, ease: ease.move });
  
  tl.tween(kdaTick, 1, { at: voice.on(6, 'kimi'), dur: 0.5, ease: ease.pop });
  tl.tween(gdnTick, 1, { at: voice.on(6, 'gated'), dur: 0.5, ease: ease.pop });

  // line 7: two levers
  const l7 = voice.at(7);
  const levers = tl.channel('levers', 0);
  const lev1 = tl.channel('lev1', 0);
  const lev2 = tl.channel('lev2', 0);
  const nKda = tl.channel('nKda', 0);
  const nGdn = tl.channel('nGdn', 0);
  const nSfda = tl.channel('nSfda', 0);
  for (const ch of [blocks, insideOn, handOn, kdaTick, gdnTick]) tl.tween(ch, 0, { at: l7 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(levers, 1, { at: voice.on(7, 'two'), dur: 0.6, ease: ease.enter });
  tl.tween(lev1, 1, { at: voice.on(7, 'what'), dur: 0.6, ease: ease.enter });
  tl.tween(lev2, 1, { at: voice.on(7, 'whether'), dur: 0.6, ease: ease.enter });
  tl.tween(nKda, 1, { at: voice.on(7, 'kimi'), dur: 0.6, ease: ease.pop });
  tl.tween(nGdn, 1, { at: voice.on(7, 'gated'), dur: 0.6, ease: ease.pop });
  tl.tween(nSfda, 1, { at: voice.on(7, 'rotating'), dur: 0.6, ease: ease.pop });

  // line 8: one shared form
  const l8 = voice.at(8);
  const toCards = tl.channel('toCards', 0);
  const baseOn = tl.channel('baseOn', 0);
  const kern2 = tl.channel('kern2', 0);
  const kern3 = tl.channel('kern3', 0);
  tl.tween(levers, 0, { at: l8 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(toCards, 1, { at: l8 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(baseOn, 1, { at: voice.on(8, 'one'), dur: 0.7, ease: ease.enter });
  tl.tween(kern2, 1, { at: voice.on(8, 'kimi'), dur: 0.6, ease: ease.pop });
  tl.tween(kern3, 1, { at: voice.on(8, 'rotating'), dur: 0.6, ease: ease.enter });

  // line 9: the reel, then one image
  const l9 = voice.at(9);
  const reel = tl.channel('reel', 0); // 0..5 icons shown
  const fuse = tl.channel('fuse', 0);
  const eqOn = tl.channel('eqOn', 0);
  for (const ch of [toCards, baseOn, kern2, kern3, nKda, nGdn, nSfda]) tl.tween(ch, 0, { at: l9 - 0.3, dur: 0.5, ease: ease.enter });
  const cues = [voice.on(9, 'matrix'), voice.on(9, 'writes'), voice.on(9, 'decay'), voice.on(9, 'phase'), voice.on(9, 'factorization')];
  cues.forEach((t0, i) => tl.tween(reel, i + 1, { at: t0 - 0.1, dur: 0.5, ease: ease.enter }));
  tl.tween(fuse, 1, { at: voice.on(9, 'that#2') - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(eqOn, 1, { at: voice.on(9, 'delta') - 0.1, dur: 0.8, ease: ease.enter });

  return {
    tl, life, chainIn, cursor, chainOn, needsOn, procOn, worstOn,
    aOn, split, denseOn, aLbl, cards, merge, prod, pLbl,
    grow, growOn, rankOn, reset, recipe, ran, factorsOn, dense, denseGrid, rebuild,
    sub, scan, maxOn, dust, exact, blocks, flow, insideOn, handOn, kdaTick, gdnTick,
    levers, lev1, lev2, nKda, nGdn, nSfda, toCards, baseOn, kern2, kern3,
    reel, fuse, eqOn,
  };
}
const scene = buildScene();

/** a small heat tile of a matrix (no frame), for cards and chain links */
function Tile({ x, y, m, size, heat, opacity = 1, lit = 0 }: { x: number; y: number; m: Mat; size: number; heat: number; opacity?: number; lit?: number }) {
  if (opacity <= 0.01) return null;
  const n = m.length;
  const p = size / n;
  return (
    <g opacity={opacity}>
      <rect x={x - 4} y={y - 4} width={size + 8} height={size + 8} rx={6} fill="#141824" stroke={mix('#3b4357', PURPLE_LIT, lit)} strokeWidth={1.5 + lit * 2} />
      {m.map((r, i) =>
        r.map((v, j) => {
          const a = Math.pow(clamp01(Math.abs(v) / heat), 0.75);
          return <rect key={`${i}-${j}`} x={x + j * p + 0.5} y={y + i * p + 0.5} width={p - 1} height={p - 1} rx={1} fill={mix('#2a2f3b', v >= 0 ? '#f97316' : '#4f9cf9', a)} />;
        }),
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  return (
    <g>
      <Chain s={s} life={life} />
      <Transition s={s} life={life} />
      <Grow s={s} life={life} />
      <Check s={s} life={life} />
      <Chunks s={s} life={life} />
      <Levers s={s} />
      <Reel s={s} life={life} />
    </g>
  );
}

function Chain({ s, life }: { s: SceneState; life: number }) {
  const on = s.get(scene.chainOn);
  if (on <= 0.01) return null;
  const chainIn = s.get(scene.chainIn);
  const cursor = s.get(scene.cursor);
  const items: ReactNode[] = [];
  const x0 = 52;
  const step = 136;
  const y = 170;
  const size = 96;
  for (let t = 0; t <= 8; t++) {
    const u = stag(chainIn, t, 9, 3);
    const lit = Math.max(0, 1 - Math.abs(cursor - t) * 1.6) * (cursor > 0 ? 1 : 0);
    const m = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => (hash(i, j, t) - 0.5) * 0.9));
    const x = x0 + t * step;
    items.push(
      <g key={t} opacity={u}>
        <Tile x={x} y={y} m={m} size={size} heat={0.45} lit={lit} opacity={0.55 + 0.45 * Math.max(lit, t === 0 ? 1 : 0, cursor >= t ? 0.6 : 0)} />
        <MathLabel tex={`S_{${t}}`} x={x + size / 2} y={y + size + 34} fontSize={28} color={lit > 0.3 ? '#ffffff' : SOFT} />
      </g>,
    );
    if (t < 8) {
      const ax = x + size + 10;
      const done = clamp01(cursor - t);
      items.push(
        <g key={`a${t}`} opacity={u}>
          <line x1={ax} y1={y + size / 2} x2={ax + step - size - 20} y2={y + size / 2} stroke={mix('#4b5468', PURPLE_LIT, done)} strokeWidth={3} />
          <path d={`M${ax + step - size - 20} ${y + size / 2 - 7} l10 7 l-10 7 z`} fill={mix('#4b5468', PURPLE_LIT, done)} />
        </g>,
      );
    }
  }
  const procOn = s.get(scene.procOn);
  const busy = Math.min(7, Math.floor(cursor));
  return (
    <g opacity={on}>
      {items}
      <Txt x={640} y={118} size={30} color={SOFT} weight={600} opacity={s.get(scene.needsOn)}>
        each state needs the one before
      </Txt>
      {procOn > 0.01 && (
        <g opacity={procOn}>
          <Txt x={640} y={392} size={28} color={SOFT} weight={600}>
            8 processors
          </Txt>
          {Array.from({ length: 8 }, (_, i) => {
            const isBusy = i === busy;
            const x = 260 + i * 98;
            return (
              <g key={i}>
                <rect x={x} y={420} width={70} height={56} rx={10} fill={isBusy ? '#3b2a5c' : '#1a1f2b'} stroke={isBusy ? PURPLE_LIT : '#333a4c'} strokeWidth={2} />
                {isBusy && <circle cx={x + 35} cy={448} r={8 + 3 * Math.sin(life * 8)} fill={PURPLE_LIT} />}
              </g>
            );
          })}
          <Txt x={640} y={530} size={28} color={TROUBLE} weight={600} opacity={s.get(scene.worstOn)}>
            one busy, seven idle
          </Txt>
        </g>
      )}
    </g>
  );
}

/** lines 1–2: A = Λ − u wᵀ, then eight A's multiply into P = Γ − Y M Wᵀ */
function Transition({ s, life }: { s: SceneState; life: number }) {
  const aOn = s.get(scene.aOn);
  const growOn = s.get(scene.growOn);
  if (aOn <= 0.01 || growOn >= 1) return null;
  const split = s.get(scene.split);
  const prod = s.get(scene.prod);
  const cards = s.get(scene.cards);
  const merge = s.get(scene.merge);
  const out = clamp01(growOn);
  const Avals = prod > 0 ? A1.map((r, i) => r.map((x, j) => lerp(x, P_DENSE[i][j], prod))) : A1;
  const Lvals = prod > 0 ? LAM1.map((r, i) => r.map((x, j) => lerp(x, i === j ? FIN.Gam[i] : 0, prod))) : LAM1;
  const Cvals = prod > 0 ? UR1.map((r, i) => r.map((x, j) => lerp(x, CORR[i][j], prod))) : UR1;
  // the whole A sits in the middle, then slides left as it splits
  const ax = lerp((1280 - MW) / 2, XL, split);
  const items: ReactNode[] = [];
  // eight cards in a row above (line 2), then merging into the A
  if (cards > 0.01 && merge < 0.999) {
    for (let t = 0; t < C; t++) {
      const u = stag(cards, t, C, 2);
      const cx = 150 + t * 128;
      const x = lerp(cx, ax + MW / 2 - 36, merge);
      const y = lerp(52, MY + MW / 2 - 36, merge);
      items.push(
        <g key={`c${t}`} opacity={u * (1 - merge)}>
          <Tile x={x} y={y} m={denseA(t)} size={72} heat={HEAT} />
        </g>,
      );
    }
  }
  const pulse = merge > 0.6 && merge < 1 ? bump((merge - 0.6) / 0.4) : 0;
  return (
    <g opacity={aOn * (1 - out)}>
      <MemoryGrid id="explained-delta-rule-5-a" x={ax} y={MY} values={Avals} heat={HEAT} pitch={PT} life={life} pulse={pulse} />
      <Txt x={ax + MW / 2} y={MY - 34} size={30} weight={700} opacity={s.get(scene.aLbl) * (1 - clamp01(cards * 3) * (1 - clamp01(prod * 2 - 1)))}>
        {prod > 0.5 ? 'P: 8 transitions, multiplied' : 'A: one transition'}
      </Txt>
      {split > 0.01 && (
        <g opacity={split}>
          <MathLabel tex="=" x={XM - 60} y={MY + MW / 2} fontSize={56} />
          <MemoryGrid id="explained-delta-rule-5-l" x={lerp(ax, XM, split)} y={MY} values={Lvals} heat={HEAT} pitch={PT} life={life} />
          <MathLabel tex="-" x={XR - 60} y={MY + MW / 2} fontSize={56} />
          <MemoryGrid id="explained-delta-rule-5-c" x={lerp(ax, XR, split)} y={MY} values={Cvals} heat={HEAT} pitch={PT} life={life} />
          {cards < 0.99 && (
            <g opacity={1 - clamp01(cards * 3)}>
              <VecBar x={XR} y={MY} values={US[0]} pitch={PT} side="left" color={KEY} scale={80} gap={10} depth={36} />
              <VecBar x={XR} y={MY} values={RS[0]} pitch={PT} side="top" color={VAL} scale={80} gap={10} depth={36} />
            </g>
          )}
          <Txt x={XM + MW / 2} y={MY + MW + 50} size={28} color={GAMMA_C} weight={600}>
            {prod > 0.5 ? 'Γ: the diagonal' : 'Λ: the diagonal'}
          </Txt>
          <Txt x={XR + MW / 2} y={MY + MW + 50} size={28} color={SOFT} weight={600}>
            {prod > 0.5 ? 'rank ≤ 8: one per token' : 'u wᵀ: one column × one row'}
          </Txt>
          <Txt x={XL + MW / 2} y={MY + MW + 50} size={28} color={INK} weight={600} opacity={s.get(scene.pLbl)}>
            P = Γ − Y M Wᵀ
          </Txt>
          <Txt x={XL + MW / 2} y={MY + MW + 50} size={28} color={INK} weight={600} opacity={(1 - s.get(scene.pLbl)) * split}>
            A = Λ − u wᵀ
          </Txt>
        </g>
      )}
      <DenseCross s={s} />
      <Txt x={640} y={160} size={28} color={SOFT} weight={600} opacity={cards * (1 - merge)}>
        8 transitions → 1 product
      </Txt>
      {items}
    </g>
  );
}

function DenseCross({ s }: { s: SceneState }) {
  const on = s.get(scene.denseOn);
  if (on <= 0.01) return null;
  const x = 560;
  const y = 44;
  return (
    <g opacity={on}>
      <Tile x={x} y={y} m={DENSE_EX} size={80} heat={0.5} />
      <line x1={x - 8} y1={y - 8} x2={x + 88} y2={y + 88} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
      <line x1={x + 88} y1={y - 8} x2={x - 8} y2={y + 88} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
      <Txt x={x + 110} y={y + 50} size={26} anchor="start" color={TROUBLE} weight={600}>
        3 × d numbers, not d × d
      </Txt>
    </g>
  );
}

/** line 3: Γ shrinks and Y gains one column per token */
function Grow({ s, life }: { s: SceneState; life: number }) {
  const on = s.get(scene.growOn);
  if (on <= 0.01 || on >= 2) return null;
  const vis = on <= 1 ? on : 2 - on;
  const grow = s.get(scene.grow);
  const reset = s.get(scene.reset);
  const n = Math.max(0, Math.min(C, Math.floor(grow + 0.0001)));
  const f = clamp01(grow - n);
  const step = n >= 1 ? WY_STEPS[Math.min(C, n) - 1] : null;
  const next = WY_STEPS[Math.min(C - 1, n)];
  // Γ: identity before any token, then the product of the decays
  const gam: Vec = Array.from({ length: D }, (_, i) => {
    const a = step ? step.Gam[i] : 1;
    const b = n < C ? next.Gam[i] : a;
    return lerp(lerp(a, b, f), 1, reset);
  });
  const cols = Math.max(0, (n + f) * (1 - reset));
  const shown = n >= 1 ? (f > 0 && n < C ? next : step) : f > 0 ? next : null;
  const gx = 120;
  const yx = 560;
  const P2 = 30;
  const items: ReactNode[] = [];
  if (shown) {
    const Ycols = shown.Y;
    for (let c = 0; c < Ycols.length; c++) {
      const u = clamp01(cols - c);
      if (u <= 0) continue;
      for (let i = 0; i < D; i++) {
        const v = Ycols[c][i];
        const a = Math.pow(clamp01(Math.abs(v) / 0.5), 0.75);
        items.push(
          <rect key={`y${c}-${i}`} x={yx + c * P2 + 2} y={MY + i * P2 + 2 - (1 - u) * 30} width={P2 - 4} height={P2 - 4} rx={4} fill={mix('#2a2f3b', v >= 0 ? '#f97316' : '#4f9cf9', a)} opacity={u} />,
        );
      }
    }
  }
  const tok = Math.max(1, Math.min(C, Math.round(grow)));
  const rankOn = s.get(scene.rankOn);
  const width = Math.max(1, cols) * P2;
  return (
    <g opacity={vis}>
      <MemoryGrid id="explained-delta-rule-5-g" x={gx} y={MY} values={diagM(gam)} heat={HEAT} pitch={PT} life={life} />
      <Txt x={gx + MW / 2} y={MY + MW + 50} size={28} color={GAMMA_C} weight={600}>
        Γ: decays multiply in
      </Txt>
      <rect x={yx - 8} y={MY - 8} width={width + 16} height={D * P2 + 16} rx={10} fill="none" stroke={PURPLE_LIT} strokeWidth={2} strokeOpacity={0.6} />
      {items}
      <Txt x={yx} y={MY + D * P2 + 50} size={28} anchor="start" color={SOFT} weight={600}>
        Y: one new column per token
      </Txt>
      <Txt x={1010} y={250} size={64} weight={700} opacity={1 - reset}>
        {`token ${tok}`}
      </Txt>
      <Txt x={1010} y={296} size={28} color={SOFT} weight={500} opacity={1 - reset}>
        of 8 in the chunk
      </Txt>
      {rankOn > 0.01 && (
        <g opacity={rankOn * (1 - reset)}>
          <path d={`M${yx} ${MY - 22} v-10 H${yx + width} v10`} fill="none" stroke={PURPLE_LIT} strokeWidth={3} />
          <Txt x={yx + width / 2} y={MY - 44} size={28} color={PURPLE_LIT} weight={700}>
            {`rank ${Math.round(cols)}, inside the chunk`}
          </Txt>
        </g>
      )}
      <Txt x={1010} y={244} size={44} weight={700} color={PURPLE_LIT} opacity={reset}>
        next chunk:
      </Txt>
      <Txt x={1010} y={296} size={30} color={SOFT} weight={500} opacity={reset}>
        starts empty again
      </Txt>
    </g>
  );
}

/** lines 4–5: dense product against the rebuilt one, then their difference */
function Check({ s, life }: { s: SceneState; life: number }) {
  const growOn = s.get(scene.growOn);
  const sub = s.get(scene.sub);
  if (growOn < 1.3 || sub >= 2) return null;
  const recipe = s.get(scene.recipe);
  const ran = s.get(scene.ran);
  const dense = s.get(scene.dense);
  const denseGrid = s.get(scene.denseGrid);
  const rebuild = s.get(scene.rebuild);
  const scan = s.get(scene.scan);
  const maxOn = s.get(scene.maxOn);
  const dust = s.get(scene.dust);
  const exact = s.get(scene.exact);
  const fade = sub > 1 ? 2 - sub : 1;
  const di = Math.max(0, Math.min(C - 1, Math.floor(dense - 0.001)));
  const dVals = dense <= 0 ? A1 : RUNNING[di];
  const rVals = REBUILT.map((r, i) => r.map((x, j) => (i === j ? FIN.Gam[i] : 0) - CORR[i][j] * clamp01(rebuild * 1.4 - ((i + j) / 14) * 0.4)));
  const s1 = clamp01(sub);
  const lx = lerp(180, 300, s1);
  const rx = lerp(828, 300, s1);
  const diffU = clamp01(sub * 1.5 - 0.5);
  const cells: ReactNode[] = [];
  if (scan > 0 && scan < 1) {
    const k = Math.floor(scan * 64);
    const i = Math.floor(k / 8);
    const j = k % 8;
    cells.push(<rect key="scan" x={300 + j * PT} y={MY + i * PT} width={PT} height={PT} rx={4} fill="none" stroke="#ffffff" strokeWidth={2} />);
  }
  return (
    <g opacity={fade}>
      <Txt x={640} y={92} size={34} weight={700} opacity={recipe * (1 - s1)}>
        a recipe, not only a proof
      </Txt>
      <Tag x={640} y={136} text="we ran it" size={24} color="#ffffff" fill={PURPLE} stroke={PURPLE_LIT} opacity={ran * (1 - s1)} />
      <g opacity={denseGrid * (1 - diffU)}>
        <MemoryGrid id="explained-delta-rule-5-d" x={lx} y={MY} values={dVals} heat={HEAT} pitch={PT} life={life} />
        <Txt x={lx + MW / 2} y={MY + MW + 50} size={28} weight={600} opacity={1 - s1}>
          {`dense product · ${Math.max(1, Math.min(8, Math.ceil(dense)))} of 8`}
        </Txt>
      </g>
      <Factors x={828} y={MY} on={s.get(scene.factorsOn) * (1 - clamp01(rebuild * 2.5))} gather={rebuild} />
      <g opacity={clamp01(rebuild * 2.5 - 0.3) * (1 - diffU)}>
        <MemoryGrid id="explained-delta-rule-5-r" x={rx} y={MY} values={rVals} heat={HEAT} pitch={PT} life={life} />
        <Txt x={rx + MW / 2} y={MY + MW + 50} size={28} weight={600} color={GAMMA_C} opacity={1 - s1}>
          rebuilt: Γ − Y M Wᵀ
        </Txt>
      </g>
      {diffU > 0.01 && (
        <g opacity={diffU}>
          <MemoryGrid id="explained-delta-rule-5-x" x={300} y={MY} values={DIFF} heat={HEAT} pitch={PT} life={life} />
          {cells}
          <Txt x={300 + MW / 2} y={MY - 30} size={28} weight={600}>
            dense − rebuilt
          </Txt>
          <Txt x={300 + MW / 2} y={MY + MW + 50} size={28} color={SOFT} weight={600} opacity={clamp01(scan * 3)}>
            64 entries = 8 × 8
          </Txt>
          {maxOn > 0.01 && (
            <g opacity={maxOn}>
              <circle cx={300 + (MAX_J + 0.5) * PT} cy={MY + (MAX_I + 0.5) * PT} r={PT * 0.75 + 3 * Math.sin(life * 5)} fill="none" stroke={VAL} strokeWidth={3} />
              <line x1={300 + (MAX_J + 0.5) * PT + PT} y1={MY + (MAX_I + 0.5) * PT} x2={700} y2={236} stroke={VAL} strokeWidth={2} strokeDasharray="5 5" />
              <Txt x={700} y={250} size={64} anchor="start" weight={700} color={VAL}>
                {MAX_TXT}
              </Txt>
              <Txt x={700} y={292} size={26} anchor="start" color={SOFT} weight={500}>
                biggest gap · our own run
              </Txt>
            </g>
          )}
          {dust > 0.01 && (
            <g opacity={dust}>
              <rect x={700} y={360} width={480 * dust} height={26} rx={6} fill="#e6edf6" opacity={0.85} />
              <Txt x={700 + 480 * dust + 12} y={382} size={28} anchor="start" color={INK} weight={700}>
                1
              </Txt>
              <rect x={700} y={398} width={0.5} height={26} fill={VAL} />
              <Txt x={700} y={456} size={26} anchor="start" color={SOFT} weight={500}>
                the gap on this scale: too small to see
              </Txt>
            </g>
          )}
          <Tag x={820} y={520} text="exact" size={36} color="#ffffff" fill={mix(PURPLE, '#0b3b2c', 0.0)} stroke={RIGHT} opacity={exact} scale={lerp(0.7, 1, exact)} />
        </g>
      )}
    </g>
  );
}

/** the four factors of the chunk, waiting to be multiplied back together */
function Factors({ x, y, on, gather }: { x: number; y: number; on: number; gather: number }) {
  if (on <= 0.01) return null;
  const g = clamp01(gather * 2.5);
  const Mn = FIN.M;
  const Ym: Mat = Array.from({ length: D }, (_, i) => FIN.Y.map((col) => col[i]));
  const Wt: Mat = FIN.W.map((col) => [...col]);
  const parts = [
    { tex: '\\Gamma', m: diagM(FIN.Gam), dx: 0, dy: 0 },
    { tex: 'Y', m: Ym, dx: 170, dy: 0 },
    { tex: 'M', m: Mn, dx: 0, dy: 150 },
    { tex: 'W', m: Wt, dx: 170, dy: 150 },
  ];
  return (
    <g opacity={on}>
      {parts.map((p) => {
        const px = lerp(x + p.dx, x + MW / 2 - 50, g);
        const py = lerp(y + p.dy, y + MW / 2 - 50, g);
        return (
          <g key={p.tex}>
            <Tile x={px} y={py} m={p.m} size={100} heat={p.tex === 'M' ? 1.2 : HEAT} />
            <MathLabel tex={p.tex} x={px + 116} y={py + 50} fontSize={30} color={GAMMA_C} anchor="start" opacity={1 - g} />
          </g>
        );
      })}
      <Txt x={x + 135} y={y + MW + 50} size={28} weight={600} color={GAMMA_C} opacity={1 - g}>
        recipe: Γ, Y, M, W
      </Txt>
      <Txt x={x + 135} y={y + MW + 88} size={22} weight={500} color={SOFT} opacity={1 - g}>
        Γ: decays · Y, W: a column per token · M: mixes them
      </Txt>
    </g>
  );
}

function Chunks({ s, life }: { s: SceneState; life: number }) {
  const on = s.get(scene.blocks);
  if (on <= 0.01) return null;
  const flow = s.get(scene.flow);
  const insideOn = s.get(scene.insideOn);
  const handOn = s.get(scene.handOn);
  const items: ReactNode[] = [];
  const TK = 40;
  const CW = 8 * TK + 20;
  const gap = 64;
  const NC = 3;
  const x0 = (1280 - (NC * CW + (NC - 1) * gap)) / 2;
  const y = 236;
  for (let c = 0; c < NC; c++) {
    const bx = x0 + c * (CW + gap);
    const lit = clamp01(flow - c);
    const now = lit > 0 && lit < 1 ? 1 : flow >= c + 1 ? 0.55 : 0;
    items.push(
      <rect key={`b${c}`} x={bx} y={y} width={CW} height={80} rx={14} fill={mix('#151a26', '#2b1f45', Math.max(now, lit * 0.6))} stroke={mix('#3b4357', PURPLE_LIT, lit)} strokeWidth={2} />,
    );
    for (let k = 0; k < 8; k++) {
      const pulse = lit > 0 && lit < 1 ? 0.5 + 0.5 * Math.sin(life * 9) : 0;
      items.push(
        <rect key={`t${c}-${k}`} x={bx + 10 + k * TK + 3} y={y + 20} width={TK - 6} height={40} rx={6} fill={mix('#2a2f3b', '#f97316', lit * (0.75 + 0.25 * pulse))} />,
      );
    }
    if (c < NC - 1) {
      const hx = bx + CW + 6;
      const done = clamp01(flow - c - 0.7) / 0.3;
      items.push(
        <g key={`h${c}`}>
          <line x1={hx} y1={y + 40} x2={hx + gap - 18} y2={y + 40} stroke={mix('#4b5468', PURPLE_LIT, Math.min(1, done))} strokeWidth={5} />
          <path d={`M${hx + gap - 18} ${y + 31} l13 9 l-13 9 z`} fill={mix('#4b5468', PURPLE_LIT, Math.min(1, done))} />
        </g>,
      );
    }
  }
  return (
    <g opacity={on}>
      {items}
      <Txt x={640} y={190} size={32} weight={600} color={INK} opacity={insideOn}>
        inside a chunk: dense matrix products
      </Txt>
      <Txt x={640} y={372} size={32} weight={600} color={PURPLE_LIT} opacity={handOn}>
        between chunks: one handoff
      </Txt>
      <Tag x={500} y={460} text="KDA ✓" size={30} color={RIGHT} fill="#0f2a22" stroke={RIGHT} opacity={s.get(scene.kdaTick)} scale={lerp(0.7, 1, s.get(scene.kdaTick))} />
      <Tag x={780} y={460} text="Gated DeltaNet-2 ✓" size={30} color={RIGHT} fill="#0f2a22" stroke={RIGHT} opacity={s.get(scene.gdnTick)} scale={lerp(0.7, 1, s.get(scene.gdnTick))} />
    </g>
  );
}

function Levers({ s }: { s: SceneState }) {
  const levers = s.get(scene.levers);
  const toCards = s.get(scene.toCards);
  const nK = s.get(scene.nKda);
  const nG = s.get(scene.nGdn);
  const nS = s.get(scene.nSfda);
  if (levers <= 0.01 && toCards <= 0.01 && nK <= 0.01) return null;
  const lev1 = s.get(scene.lev1);
  const lev2 = s.get(scene.lev2);
  const baseOn = s.get(scene.baseOn);
  const kern2 = s.get(scene.kern2);
  const kern3 = s.get(scene.kern3);
  const X0 = 360;
  const X1 = 920;
  const y1 = 230;
  const y2 = 420;
  const track = (y: number, u: number, l: string, r: string, title: string) => (
    <g opacity={u}>
      <Txt x={(X0 + X1) / 2} y={y - 70} size={30} weight={700}>
        {title}
      </Txt>
      <line x1={X0} y1={y} x2={X1} y2={y} stroke="#4b5468" strokeWidth={8} strokeLinecap="round" />
      <circle cx={X0} cy={y} r={12} fill={DIM} />
      <circle cx={X1} cy={y} r={12} fill={DIM} />
      <Txt x={X0} y={y + 46} size={26} color={SOFT} weight={600}>
        {l}
      </Txt>
      <Txt x={X1} y={y + 46} size={26} color={SOFT} weight={600}>
        {r}
      </Txt>
    </g>
  );
  // name chips: on the levers, then on the cards
  const cardX = [330, 640, 950];
  const cardY = 160;
  const chip = (name: string, u: number, lx: number, ly: number, ci: number) => {
    if (u <= 0.01) return null;
    const x = lerp(lx, cardX[ci], toCards);
    const y = lerp(ly, cardY, toCards);
    return <Tag key={name} x={x} y={y} text={name} size={28} color="#ffffff" fill={PURPLE} stroke={PURPLE_LIT} opacity={Math.min(1, u)} scale={lerp(0.6, 1, Math.min(1, u))} />;
  };
  const cards = [{ what: 'gated real decay' }, { what: 'erase ≠ write' }, { what: 'rotating decay' }];
  const life = s.get(scene.life);
  const icon = (i: number, x: number, y: number): ReactNode => {
    if (i === 0)
      return (
        <g>
          {[0, 1, 2, 3, 4].map((b) => {
            const h = 14 + 22 * (0.5 + 0.5 * Math.sin(life * 1.3 + b * 1.7));
            return <rect key={b} x={x - 44 + b * 18} y={y + 20 - h} width={12} height={h} rx={3} fill={PURPLE_LIT} />;
          })}
        </g>
      );
    if (i === 1)
      return (
        <g>
          {[
            { dx: -28, c: TROUBLE, w: 1.1 },
            { dx: 28, c: RIGHT, w: -0.8 },
          ].map((k) => (
            <g key={k.dx}>
              <circle cx={x + k.dx} cy={y} r={20} fill="none" stroke={k.c} strokeWidth={3} />
              <line x1={x + k.dx} y1={y} x2={x + k.dx + 15 * Math.sin(life * k.w)} y2={y - 15 * Math.cos(life * k.w)} stroke={k.c} strokeWidth={4} strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
    return (
      <g>
        <circle cx={x} cy={y} r={22} fill="none" stroke={PURPLE_LIT} strokeWidth={3} />
        <line x1={x} y1={y} x2={x + 17 * Math.cos(life * 1.6)} y2={y - 17 * Math.sin(life * 1.6)} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  };
  return (
    <g>
      <g opacity={levers}>
        {track(y1, lev1, 'real, gated', 'rotating', 'what the decay is')}
        {track(y2, lev2, 'one knob β', 'two knobs', 'erase and write: one knob or two?')}
      </g>
      {toCards > 0.01 && (
        <g opacity={toCards}>
          {cards.map((c, i) => (
            <g key={i}>
              <rect x={cardX[i] - 140} y={112} width={280} height={200} rx={18} fill="#161b28" stroke="#3b4357" strokeWidth={2} />
              <Txt x={cardX[i]} y={222} size={28} color={SOFT} weight={600}>
                {c.what}
              </Txt>
              {icon(i, cardX[i], 272)}
            </g>
          ))}
          <Tag x={cardX[0]} y={468} text="open kernel ✓" size={26} color={RIGHT} fill="#0f2a22" stroke={RIGHT} opacity={kern2} scale={lerp(0.7, 1, kern2)} />
          <Tag x={cardX[2]} y={468} text="fast kernel: not built yet" size={24} color={DIM} fill="none" stroke="#5b6478" opacity={kern3} />
          <g opacity={baseOn}>
            <rect x={170} y={332} width={940} height={84} rx={16} fill="#231a38" stroke={PURPLE_LIT} strokeWidth={2} />
            <rect x={170 + ((life * 60) % 860)} y={334} width={80} height={80} fill="#ffffff" opacity={0.05} />
            <Txt x={640} y={384} size={30} weight={700} color={INK}>
              one chunked form: diagonal + low-rank, in blocks
            </Txt>
          </g>
        </g>
      )}
      {chip('KDA', nK, X0, y1 - 30, 0)}
      {chip('Gated DeltaNet-2', nG, X1, y2 - 30, 1)}
      {chip('SFDA', nS, X1, y1 - 30, 2)}
    </g>
  );
}

function Reel({ s, life }: { s: SceneState; life: number }) {
  const reel = s.get(scene.reel);
  if (reel <= 0.01) return null;
  const fuse = s.get(scene.fuse);
  const eqOn = s.get(scene.eqOn);
  const fz = clamp01(fuse);
  const P3 = lerp(21, 16, fz);
  const W = P3 * 16;
  const gx = 640 - W / 2;
  const gy = lerp(150, 148, fz);
  const part = (i: number) => clamp01(reel - i) * (1 - clamp01(fuse * 1.6));
  const decay = part(2);
  const dim = decay > 0 ? 1 - 0.35 * bump(clamp01((reel - 2) * 1.2)) : 1;
  const err = FINAL[3].map((v) => v * 2.2);
  return (
    <g>
      <MemoryGrid id="explained-delta-rule-5-f" x={gx} y={gy} values={FINAL.map((r) => r.map((v) => v * dim))} heat={0.35} pitch={P3} life={life} opacity={clamp01(reel)} />
      <Txt x={640} y={gy + W + 46} size={28} color={SOFT} weight={600} opacity={clamp01(reel) * (1 - eqOn)}>
        fast weights
      </Txt>
      <g opacity={part(1)}>
        <VecBar x={gx} y={gy} values={err} pitch={P3} side="top" color="#a78bfa" scale={60} gap={8} depth={44} />
        <Txt x={gx + W + 20} y={gy - 18} size={28} anchor="start" color="#a78bfa" weight={600}>
          error
        </Txt>
      </g>
      <g opacity={decay}>
        {Array.from({ length: 16 }, (_, i) => {
          const v = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(life * 0.9 + i * 1.3));
          const yy = gy + (i + 0.5) * P3;
          return (
            <g key={i}>
              <rect x={gx - 58} y={yy - 4} width={40} height={8} rx={4} fill="#2a2440" />
              <rect x={gx - 18 - 40 * v} y={yy - 4} width={40 * v} height={8} rx={4} fill={PURPLE_LIT} />
            </g>
          );
        })}
        <Txt x={gx - 74} y={gy + W / 2 + 10} size={28} anchor="end" color={PURPLE_LIT} weight={600}>
          decay
        </Txt>
      </g>
      <g opacity={part(3)}>
        <circle cx={200} cy={240} r={70} fill="#151a26" stroke={PURPLE_LIT} strokeWidth={3} />
        <line x1={200} y1={240} x2={200 + 56 * Math.cos(life * 1.5)} y2={240 - 56 * Math.sin(life * 1.5)} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
        <Txt x={200} y={346} size={28} color={SOFT} weight={600}>
          phase
        </Txt>
      </g>
      <g opacity={part(4)}>
        <Tile x={960} y={180} m={diagM(FIN.Gam)} size={120} heat={HEAT} />
        <rect x={1100} y={180} width={28} height={120} rx={5} fill={PURPLE_LIT} opacity={0.85} />
        <Txt x={1044} y={346} size={28} color={SOFT} weight={600}>
          chunks
        </Txt>
      </g>
      {eqOn > 0.01 && (
        <g opacity={eqOn}>
          <MathLabel tex={"S \\leftarrow (I - \\beta\\,k\\,k^{\\top})\\,S + \\beta\\,k\\,v^{\\top}"} x={640} y={gy + W + 64} fontSize={46} />
          <Txt x={640} y={104} size={52} weight={700} color={INK}>
            the delta rule
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
