// Proof or It Didn't Happen, chapter 3: the kernel as a stamp over a belt. A violet hand slides proposal tiles in;
// accepted ones stack up as state, rejected ones drop into a bin. Blind, then guided, from the book's own 200 runs.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import { C, Cross, Glow, Hand, Judge, Kernel, T, Tick, Tile, bump, clamp01, lerp, popS, seg, smooth } from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-formal-verification-3';

// ------------------------------------------------------------------ the book's own search, run here
type Form = { k: 'var'; name: string } | { k: 'and'; l: Form; r: Form } | { k: 'imp'; l: Form; r: Form };
const V = (name: string): Form => ({ k: 'var', name });
const And = (l: Form, r: Form): Form => ({ k: 'and', l, r });
const Imp = (l: Form, r: Form): Form => ({ k: 'imp', l, r });
const eq = (a: Form, b: Form): boolean => {
  if (a.k !== b.k) return false;
  if (a.k === 'var') return a.name === (b as { k: 'var'; name: string }).name;
  const bb = b as { k: 'and' | 'imp'; l: Form; r: Form };
  return eq(a.l, bb.l) && eq(a.r, bb.r);
};
const A = V('A');
const B = V('B');
const AB = And(A, B);
const GOAL = Imp(AB, And(B, A));
interface Judgment {
  hyps: Form[];
  concl: Form;
}
const key = (f: Form): string => (f.k === 'var' ? f.name : f.k === 'and' ? `(${key(f.l)}^${key(f.r)})` : `(${key(f.l)}>${key(f.r)})`);
const jkey = (j: Judgment): string => j.hyps.map(key).sort().join(',') + '|-' + key(j.concl);
const depth = (f: Form): number => (f.k === 'var' ? 1 : 1 + Math.max(depth(f.l), depth(f.r)));
type Rule = 'assume' | 'andEL' | 'andER' | 'andI' | 'impI';
function apply(rule: Rule, prems: Judgment[], arg?: Form): Judgment | null {
  if (rule === 'assume') return arg ? { hyps: [arg], concl: arg } : null;
  if (rule === 'andEL') {
    const p = prems[0];
    return p && p.concl.k === 'and' ? { hyps: p.hyps, concl: p.concl.l } : null;
  }
  if (rule === 'andER') {
    const p = prems[0];
    return p && p.concl.k === 'and' ? { hyps: p.hyps, concl: p.concl.r } : null;
  }
  if (rule === 'andI') {
    const [p, q] = prems;
    if (!p || !q) return null;
    const hyps = [...p.hyps, ...q.hyps].filter((h, i, arr) => arr.findIndex((g) => eq(g, h)) === i);
    return { hyps, concl: And(p.concl, q.concl) };
  }
  const p = prems[0];
  return p && arg ? { hyps: p.hyps.filter((h) => !eq(h, arg)), concl: Imp(arg, p.concl) } : null;
}
const RULES: Rule[] = ['assume', 'andEL', 'andER', 'andI', 'impI'];
interface SearchResult {
  proposals: number;
  rejects: number;
  fail?: boolean;
}
function search(seed: number, guided: boolean, trace?: boolean[]): SearchResult {
  const rand = mulberry32(seed);
  const lines: Judgment[] = [];
  const seen = new Set<string>();
  let proposals = 0;
  let rejects = 0;
  while (proposals < 5000) {
    proposals++;
    const r = rand();
    const pick = () => lines[Math.floor(rand() * lines.length)];
    let j: Judgment | null = null;
    if (!guided || rand() < 0.25) {
      const rule = RULES[Math.floor(r * 5)];
      if (rule === 'assume') j = apply('assume', [], AB);
      else if (rule === 'andI') j = lines.length ? apply('andI', [pick(), pick()]) : null;
      else if (rule === 'impI') j = lines.length ? apply('impI', [pick()], AB) : null;
      else j = lines.length ? apply(rule, [pick()]) : null;
    } else {
      const conjs = lines.filter((l) => l.concl.k === 'and');
      const atoms = lines.filter((l) => l.concl.k === 'var');
      const ba = lines.find((l) => eq(l.concl, And(B, A)));
      if (lines.length === 0) j = apply('assume', [], AB);
      else if (ba) j = apply('impI', [ba], AB);
      else if (atoms.length >= 2 && rand() < 0.6) j = apply('andI', [atoms[Math.floor(rand() * atoms.length)], atoms[Math.floor(rand() * atoms.length)]]);
      else if (conjs.length) j = apply(rand() < 0.5 ? 'andEL' : 'andER', [conjs[Math.floor(rand() * conjs.length)]]);
      else j = apply('assume', [], AB);
    }
    const ok = !!j && depth(j.concl) <= 3 && !seen.has(jkey(j));
    trace?.push(ok);
    if (!ok || !j) {
      rejects++;
      continue;
    }
    seen.add(jkey(j));
    lines.push(j);
    if (j.hyps.length === 0 && eq(j.concl, GOAL)) return { proposals, rejects };
  }
  return { proposals: 5000, rejects, fail: true };
}
function summarize(guided: boolean) {
  const res: SearchResult[] = [];
  for (let s = 0; s < 200; s++) res.push(search(1000 + s, guided));
  const props = res.map((r) => r.proposals).sort((a, b) => a - b);
  return {
    median: props[100],
    rejectPct: (res.reduce((a, r) => a + r.rejects, 0) / res.reduce((a, r) => a + r.proposals, 0)) * 100,
    fails: res.filter((r) => r.fail).length,
    failed: res.map((r) => !!r.fail),
  };
}
const BLIND = summarize(false); // median 417, 98.5% rejected, 21 never finish
const GUIDED = summarize(true); // median 14, 54.7% rejected, 0 never finish
const BUDGET = 5000;
const pct = (v: number): string => `${v.toFixed(1)}%`;

// The streams on the belt are real runs: a stretch from deep inside one blind run that never finishes, then five
// complete guided runs, then the guided run of seed 1000 (19 proposals) played slowly.
const BLIND_SEED = 1000 + BLIND.failed.findIndex((f) => f);
const blindTrace: boolean[] = [];
search(BLIND_SEED, false, blindTrace);
const BLIND_STRETCH = blindTrace.slice(2000, 2090);
const GUIDED_RUNS: boolean[][] = [1001, 1002, 1003, 1004, 1005].map((sd) => {
  const tr: boolean[] = [];
  search(sd, true, tr);
  return tr;
});
const ONE: boolean[] = [];
search(1000, true, ONE); // 19 proposals
const ONE_OK = ONE.filter((x) => x).length;

// ------------------------------------------------------------------ machine geometry (local units)
const HAND_X = -400;
const TILE_W = 104;
const TILE_H = 56;
const TY = -TILE_H / 2 - 4; // tile centre on the belt
const STACK_X = 400;
const STACK_P = 44;
const KS = 1.1; // stamp scale
const K_HOVER = -TILE_H - 14;
const BIN = { x: -120, y: 24, w: 240, h: 108 };
const HEAP: { x: number; y: number; r: number }[] = (() => {
  const r = mulberry32(5);
  const out: { x: number; y: number; r: number }[] = [];
  for (let row = 0; row < 10; row++)
    for (let c = 0; c < 4; c++) {
      const w = row < 4 ? 4 : 4 - Math.floor((row - 4) / 2) * 0.5;
      out.push({ x: -84 + c * 56 * (w / 4) + (row % 2) * 14 + (r() - 0.5) * 8, y: 118 - row * 26, r: (r() - 0.5) * 18 });
    }
  return out;
})();
const TREE: { x1: number; y1: number; x2: number; y2: number; on: boolean; d: number }[] = (() => {
  const out: { x1: number; y1: number; x2: number; y2: number; on: boolean; d: number }[] = [];
  const pathBits = [1, 0, 1, 1];
  const walk = (x: number, y: number, d: number, spread: number, on: boolean) => {
    if (d >= 4) return;
    [-1, 1].forEach((side, k) => {
      const x2 = x + 92;
      const y2 = y + side * spread;
      const isOn = on && pathBits[d] === k;
      out.push({ x1: x, y1: y, x2, y2, on: isOn, d });
      walk(x2, y2, d + 1, spread * 0.5, isOn);
    });
  };
  walk(-560, -190, 0, 64, true);
  return out;
})();

// ------------------------------------------------------------------ streams
interface Item {
  spawn: number;
  ok: boolean;
  run: number;
  last: boolean;
  fast?: boolean;
}
const TRAVEL = 1.15;
function stream(runs: boolean[][], t0: number, dt: number, fast = false): Item[] {
  const out: Item[] = [];
  let t = t0;
  runs.forEach((run, ri) =>
    run.forEach((ok, i) => {
      out.push({ spawn: t, ok, run: ri, last: i === run.length - 1, fast });
      t += dt;
    }),
  );
  return out;
}

// ------------------------------------------------------------------ timeline
interface Mach {
  x: number;
  y: number;
  k: number;
}
const M0: Mach = { x: 640, y: 420, k: 1.0 };
const M2: Mach = { x: 480, y: 390, k: 0.78 };
const M6: Mach = { x: 600, y: 470, k: 0.8 };
const M8: Mach = { x: 820, y: 430, k: 0.74 };
const M9: Mach = { x: 380, y: 400, k: 1.05 };

const STREAM_B = stream([BLIND_STRETCH], voice.on(2, 'run') + 0.1, 0.36);
const STREAM_G = stream(GUIDED_RUNS, voice.on(4, 'same') - 0.6, 0.4);
const STREAM_1 = stream([ONE], voice.on(6, 'each') - 0.4, 0.34, true);
const STREAMS = [STREAM_B, STREAM_G, STREAM_1];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const mach = tl.channel<Mach>('mach', M0);

  // line 0
  const kIn = ch('kIn');
  const sheet0 = ch('sheet0');
  const kl1 = ch('kl1');
  const kl2 = ch('kl2');
  const qm = ch('qm');
  const tree = ch('tree');
  const handIn = ch('handIn');
  const lmL = ch('lmL');
  const prop0 = ch('prop0');
  tl.tween(kIn, 1, { at: 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(sheet0, 1, { at: voice.on(0, 'kernel') - 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(kl1, 1, { at: voice.on(0, 'checks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(kl2, 1, { at: voice.on(0, 'cannot') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(qm, 1, { at: voice.on(0, 'cannot') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(tree, 1, { at: voice.on(0, 'search') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(qm, 0, { at: voice.on(0, 'language') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(handIn, 1, { at: voice.on(0, 'language') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(lmL, 1, { at: voice.on(0, 'model') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(prop0, 1, { at: voice.on(0, 'side') - 0.2, dur: 0.6, ease: ease.enter });

  // line 1: the loop, by hand
  const goal = ch('goal');
  const roles = ch('roles');
  const treeOut = ch('treeOut');
  const ta = ch('ta');
  const tb = ch('tb');
  const tc = ch('tc');
  const stateL = ch('stateL');
  const arc = ch('arc');
  const acc1 = ch('acc1');
  tl.tween(treeOut, 1, { at: voice.at(1), dur: 0.6, ease: ease.move });
  tl.tween(goal, 1, { at: voice.at(1) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(roles, 1, { at: voice.on(1, 'roles') - 0.2, dur: 0.6, ease: ease.move });
  // ta: out at "suggests", waits, stamped at "accepts", to the stack at "accepted"
  tl.tween(ta, 1, { at: voice.on(1, 'suggests') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(ta, 2, { at: voice.on(1, 'accepts') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(ta, 3, { at: voice.on(1, 'accepted') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tb, 1, { at: voice.on(1, 'any') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(tb, 2, { at: voice.on(1, 'rejects') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(tb, 3, { at: voice.on(1, 'rejects') + 0.15, dur: 0.5, ease: ease.move });
  tl.tween(tc, 1, { at: voice.on(1, 'accepted') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(tc, 2, { at: voice.on(1, 'state') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(tc, 3, { at: voice.on(1, 'state') + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(acc1, 1, { at: voice.on(1, 'accepts') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(stateL, 1, { at: voice.on(1, 'accepted') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(arc, 1, { at: voice.on(1, 'conditions') - 0.1, dur: 1.0, ease: ease.draw });

  // line 2: blind
  const l1out = ch('l1out');
  const blind = ch('blind');
  const sim = ch('sim');
  const grid = ch('grid');
  const budget = ch('budget');
  const med = ch('med');
  const rej = ch('rej');
  tl.tween(l1out, 1, { at: voice.at(2) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(mach, M2, { at: voice.at(2), dur: 1.3, ease: ease.move });
  tl.tween(blind, 1, { at: voice.on(2, 'uniformly') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sim, 1, { at: voice.on(2, 'two') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(grid, 1, { at: voice.on(2, 'two') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(budget, 1, { at: voice.on(2, 'five') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(med, 1, { at: voice.on(2, 'four') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(rej, 1, { at: voice.on(2, 'ninety') - 0.1, dur: 1.2, ease: ease.move });

  // line 3: the 21, the drowning
  const red21 = ch('red21');
  const runOut = ch('runOut');
  const heapOut = ch('heapOut');
  tl.tween(red21, 1, { at: voice.on(3, 'twenty') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(runOut, 1, { at: voice.on(3, 'budget') - 0.1, dur: 0.8, ease: ease.move });

  // line 4: policy
  const policy = ch('policy');
  const card = ch('card');
  const gptf = ch('gptf');
  const same = ch('same');
  const drop = ch('drop');
  tl.tween(heapOut, 1, { at: voice.at(4), dur: 0.9, ease: ease.move });
  tl.tween(policy, 1, { at: voice.on(4, 'policy') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(4, 'handful') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gptf, 1, { at: voice.on(4, 'published') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(same, 3, { at: voice.on(4, 'same'), dur: voice.after(4, 'budget') - voice.on(4, 'same'), ease: ease.linear });
  tl.tween(drop, 1, { at: voice.on(4, 'drops') - 0.1, dur: 1.4, ease: ease.move });

  // line 5
  const rej2 = ch('rej2');
  const green200 = ch('green200');
  const sameGate = ch('sameGate');
  tl.tween(rej2, 1, { at: voice.on(5, 'falls') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(green200, 1, { at: voice.on(5, 'not') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sameGate, 1, { at: voice.on(5, 'change') - 0.2, dur: 1.2, ease: ease.linear });

  // line 6: one guided search
  const l5out = ch('l5out');
  const row = ch('row');
  const redMeans = ch('redMeans');
  const cheap = ch('cheap');
  const crack = ch('crack');
  const crackL = ch('crackL');
  tl.tween(l5out, 1, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(mach, M6, { at: voice.at(6), dur: 1.2, ease: ease.move });
  tl.tween(row, 1, { at: voice.on(6, 'guided') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(redMeans, 1, { at: voice.on(6, 'red') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cheap, 1, { at: voice.on(6, 'cheap') - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(6, 'bugs') - 0.4, dur: 0.8, ease: ease.draw });
  tl.tween(crackL, 1, { at: voice.on(6, 'malicious') - 0.1, dur: 0.6, ease: ease.enter });

  // line 7: the architecture
  const l6out = ch('l6out');
  const formal = ch('formal');
  const disposes = ch('disposes');
  const tree7 = ch('tree7');
  const madeUp = ch('madeUp');
  tl.tween(l6out, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(formal, 1, { at: voice.on(7, 'model') - 0.1, dur: 3.6, ease: ease.linear });
  tl.tween(disposes, 1, { at: voice.on(7, 'kernel') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(tree7, 1, { at: voice.on(7, 'search') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(madeUp, 1, { at: voice.on(7, 'hallucinate') - 0.3, dur: voice.after(7, 'off') + 0.3 - voice.on(7, 'hallucinate'), ease: ease.linear });

  // line 8: fluency, in its right job
  const l7out = ch('l7out');
  const else8 = ch('else8');
  const para = ch('para');
  const risk = ch('risk');
  const shiny = ch('shiny');
  const owns = ch('owns');
  const genT = ch('genT');
  const verT = ch('verT');
  tl.tween(l7out, 1, { at: voice.at(8) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(mach, M8, { at: voice.at(8), dur: 1.2, ease: ease.move });
  tl.tween(else8, 1, { at: voice.on(8, 'every') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(para, 1, { at: voice.on(8, 'language') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(risk, 1, { at: voice.on(8, 'fluency') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(else8, 0, { at: voice.on(8, 'here') + 1.4, dur: 0.6, ease: ease.move });
  tl.tween(shiny, 1, { at: voice.on(8, 'here') - 0.2, dur: 2.0, ease: ease.linear });
  tl.tween(owns, 1, { at: voice.on(8, 'different') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(genT, 1, { at: voice.on(8, 'generation') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(verT, 1, { at: voice.on(8, 'verification') - 0.1, dur: 0.5, ease: ease.pop });

  // line 9
  const l8out = ch('l8out');
  const lock = ch('lock');
  const judge = ch('judge');
  const next9 = ch('next9');
  tl.tween(next9, 1, { at: voice.on(9, 'question') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l8out, 1, { at: voice.at(9) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(mach, M9, { at: voice.at(9), dur: 1.3, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(9, 'kernel') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(judge, 1, { at: voice.on(9, 'judge') - 0.3, dur: 0.8, ease: ease.pop });

  return {
    tl, life, mach, kIn, sheet0, kl1, kl2, qm, tree, handIn, lmL, prop0,
    goal, roles, treeOut, ta, tb, tc, stateL, arc, acc1,
    l1out, blind, sim, grid, budget, med, rej, red21, runOut, heapOut,
    policy, card, gptf, same, drop, rej2, green200, sameGate,
    l5out, row, redMeans, cheap, crack, crackL,
    l6out, formal, disposes, tree7, madeUp,
    l7out, else8, para, risk, shiny, owns, genT, verT, l8out, lock, judge, next9,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ------------------------------------------------------------------ render helpers

function Chip({ x, y, state, s = 1, o = 1, rot = 0, text, w = TILE_W, h = TILE_H }: { x: number; y: number; state: 'new' | 'ok' | 'no'; s?: number; o?: number; rot?: number; text?: string; w?: number; h?: number }) {
  if (o <= 0.01) return null;
  const fill = state === 'ok' ? C.pass : state === 'no' ? C.fail : C.paper;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={clamp01(o)}>
      <Tile x={0} y={0} w={w} h={h} fill={fill} text={text} size={26} ink={state === 'new' ? C.ink : '#fff'} />
      {!text && state === 'new' && (
        <g opacity={0.55}>
          <rect x={-w / 2 + 16} y={-8} width={w * 0.42} height={6} rx={3} fill={C.inkSoft} />
          <rect x={-w / 2 + 16} y={4} width={w * 0.62} height={6} rx={3} fill={C.inkSoft} />
        </g>
      )}
      {!text && state === 'ok' && <Tick x={0} y={0} r={18} color="#ffffff" />}
      {!text && state === 'no' && <Cross x={0} y={0} r={18} color="#ffffff" w={5} />}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K): number => s.get(scene[k] as never) as number;
  const t = s.t;
  const life = g('life');
  const M = s.get(scene.mach);

  // --- the streams at time t
  let press = 0;
  let heapN = 0;
  const flying: { x: number; y: number; state: 'new' | 'ok' | 'no'; s: number; rot: number }[] = [];
  let stackN = 0;
  let stackFlash = 0;
  let held: 'new' | null = null;
  const rowState: ('ok' | 'no' | null)[] = new Array(ONE.length).fill(null);
  STREAMS.forEach((items, si) => {
    const isBlind = si === 0;
    const isOne = si === 2;
    // the stream stops being drawn when its part of the chapter is over
    const endAt = si === 0 ? voice.at(4) : si === 1 ? voice.at(6) : voice.at(7);
    if (t > endAt + 1.2) return;
    const fade = 1 - seg(t, endAt, endAt + 1.0);
    let stackRun = -1;
    let stackCount = 0;
    items.forEach((it, idx) => {
      const u = t - it.spawn;
      const judgeAt = TRAVEL;
      const fall = it.fast ? 0.3 : 0.5;
      if (u < -0.4 || fade <= 0) return;
      if (u < 0) {
        held = 'new';
        return;
      }
      if (u < judgeAt) {
        const p = u / judgeAt;
        flying.push({ x: lerp(HAND_X + 40, 0, p), y: TY, state: 'new', s: 1, rot: 0 });
        return;
      }
      const after = u - judgeAt;
      if (after < 0.3) press = Math.max(press, bump(after / 0.3) * fade);
      const state: 'ok' | 'no' = it.ok ? 'ok' : 'no';
      if (isOne && after >= 0.08) rowState[idx] = state;
      if (!it.ok) {
        if (after < 0.15) flying.push({ x: 0, y: TY, state: after > 0.08 ? 'no' : 'new', s: 1, rot: 0 });
        else if (after < 0.15 + fall) {
          const f = (after - 0.15) / fall;
          const slot = HEAP[Math.min(HEAP.length - 1, Math.floor(heapN))];
          flying.push({ x: lerp(0, slot.x, f), y: lerp(TY, slot.y, f * f), state: 'no', s: lerp(1, 0.55, f), rot: slot.r * f });
        } else heapN += isBlind ? 0.5 : 1;
        return;
      }
      // accepted: to the stack
      if (it.run !== stackRun) {
        stackRun = it.run;
        stackCount = 0;
      }
      if (after < 0.15) {
        flying.push({ x: 0, y: TY, state: after > 0.08 ? 'ok' : 'new', s: 1, rot: 0 });
        return;
      }
      if (after < 0.85) {
        const f = smooth((after - 0.15) / 0.7);
        flying.push({ x: lerp(0, STACK_X, f), y: lerp(TY, -22 - stackCount * STACK_P, f) - 60 * bump(f), state: 'ok', s: lerp(1, 0.9, f), rot: 0 });
        return;
      }
      stackCount++;
      if (it.last) {
        // a finished proof: the stack flashes, then clears for the next run
        const since = after - 0.85;
        if (since < 0.6) stackFlash = Math.max(stackFlash, bump(since / 0.6));
        else if (!isOne) stackCount = 0;
      }
    });
    if (t >= items[0].spawn) stackN = stackCount * fade;
  });

  // --- line 1 tiles by hand
  const ta = g('ta');
  const tb = g('tb');
  const tc = g('tc');
  const l1o = 1 - g('l1out');
  const handTile = (u: number, ok: boolean, waitX: number, stackIdx: number) => {
    // 0→1 out to the waiting place, 1→2 under the stamp, 2→3 away (stack or bin)
    if (u <= 0) return null;
    if (u <= 1) return { x: lerp(HAND_X + 40, waitX, smooth(u)), y: TY, state: 'new' as const, s: 1, rot: 0 };
    if (u <= 2) return { x: lerp(waitX, 0, smooth(u - 1)), y: TY, state: u > 1.9 ? (ok ? ('ok' as const) : ('no' as const)) : ('new' as const), s: 1, rot: 0 };
    const f = smooth(u - 2);
    if (ok) return { x: lerp(0, STACK_X, f), y: lerp(TY, -22 - stackIdx * STACK_P, f) - 60 * bump(f), state: 'ok' as const, s: lerp(1, 0.9, f), rot: 0 };
    return { x: lerp(0, HEAP[0].x, f), y: lerp(TY, HEAP[0].y, f * f), state: 'no' as const, s: lerp(1, 0.55, f), rot: HEAP[0].r * f };
  };
  const l1tiles = [handTile(ta, true, -150, 0), handTile(tb, false, -290, 0), handTile(tc, true, -150, 1)].filter((x) => x) as {
    x: number;
    y: number;
    state: 'new' | 'ok' | 'no';
    s: number;
    rot: number;
  }[];
  const l1stack = (ta >= 3 ? 1 : 0) + (tc >= 3 ? 1 : 0);
  const l1heap = tb >= 3 ? 1 : 0;
  if (t < voice.at(2) + 0.5) {
    l1tiles.forEach((x) => flying.push(x));
    stackN = Math.max(stackN, l1stack * l1o);
    heapN = Math.max(heapN, l1heap * l1o);
    press = Math.max(press, bump(seg(ta, 1.7, 2.1)), bump(seg(tb, 1.7, 2.1)), bump(seg(tc, 1.7, 2.1)));
  }

  // line 0 sheet through the stamp
  const sheet0 = g('sheet0');
  if (sheet0 > 0 && sheet0 < 1) {
    const under = seg(sheet0, 0.35, 0.55);
    press = Math.max(press, bump(under));
  }

  // line 7 formal tile, made-up tile; line 8 shiny tile
  const formal = g('formal');
  const madeUp = g('madeUp');
  const shiny = g('shiny');
  const bounce = (u: number) => {
    // out from the hand, hit the stamp at 0.55, bounce back
    if (u < 0.55) return { x: lerp(HAND_X + 40, 0, smooth(u / 0.55)), flash: 0 };
    const b = (u - 0.55) / 0.45;
    return { x: lerp(0, -230, smooth(b)), flash: bump(seg(b, 0, 0.5)) };
  };
  const mu = madeUp > 0 && madeUp < 1 ? bounce(madeUp) : null;
  const sh = shiny > 0 && shiny < 1 ? bounce(shiny) : null;
  if (mu && madeUp > 0.55) press = Math.max(press, bump(seg(madeUp, 0.5, 0.7)));
  if (sh && shiny > 0.55) press = Math.max(press, bump(seg(shiny, 0.5, 0.7)));
  const fo =
    formal > 0 && formal < 1
      ? formal < 0.45
        ? { x: lerp(HAND_X + 40, -150, smooth(formal / 0.45)), y: TY, st: 'new' as const }
        : formal < 0.6
          ? { x: lerp(-150, 0, smooth((formal - 0.45) / 0.15)), y: TY, st: formal > 0.58 ? ('ok' as const) : ('new' as const) }
          : { x: lerp(0, STACK_X, smooth((formal - 0.6) / 0.25)), y: TY, st: 'ok' as const }
      : null;
  if (formal > 0.57 && formal < 0.68) press = Math.max(press, bump(seg(formal, 0.57, 0.68)));

  // --- the machine's parts and their life
  const kIn = g('kIn');
  const handIn = smooth(g('handIn'));
  const l8out = g('l8out');
  const partsO = 1 - l8out; // hand, belt, stack, bin go before the last line
  const heapOut = g('heapOut');
  const heapShown = Math.min(HEAP.length, Math.floor(heapN));
  const heapWin = t >= voice.at(4) && t < voice.at(4) + 1.2;
  const heapO = heapWin ? 1 - heapOut : 1;
  const crack = g('crack');
  const sameGate = g('sameGate');
  const same = g('same');
  const gatePulse = Math.max(bump(seg(same, 0, 1)) * 0.5, bump(seg(same, 1, 2)) * 0.5, bump(seg(same, 2, 3)) * 0.5, bump(sameGate) * 0.6, bump(g('disposes')), bump(g('owns')));
  const kGlow = Math.max(g('owns'), g('verT')) * (1 - l8out) + gatePulse;
  const policyU = g('policy');
  const blindU = g('blind');
  const roles = g('roles');

  // hand label text
  const handLabel = (() => {
    if (t >= voice.at(8)) return { a: 'model', b: '', c: C.propHi };
    if (t >= voice.at(7)) return { a: 'model', b: t >= voice.on(7, 'proposes') - 0.1 ? 'proposes' : '', c: C.propHi };
    if (policyU > 0.5) return { a: 'proposer', b: 'policy', c: C.propHi };
    if (blindU > 0.5) return { a: 'proposer', b: 'blind', c: C.propHi };
    if (roles > 0.5) return { a: 'proposer', b: t < voice.at(2) ? 'suggests a step' : '', c: C.propHi };
    return { a: 'language model', b: g('prop0') > 0.5 ? 'proposes' : '', c: C.propHi };
  })();
  const kernLabel = (() => {
    if (t >= voice.at(9)) return { a: '', b: '' };
    if (t >= voice.at(7)) return { a: 'kernel', b: g('disposes') > 0.3 ? 'disposes' : '' };
    if (roles > 0.5) return { a: 'kernel', b: g('acc1') > 0.3 ? 'accepts or rejects' : '' };
    return { a: 'kernel', b: g('kl2') > 0.3 ? "checks proofs, can't find them" : g('kl1') > 0.3 ? 'checks proofs' : '' };
  })();
  const kLabelO = kIn;

  // panel (lines 2–5)
  const panelO = g('sim') * (1 - g('l5out'));
  const PX = 880;
  const PW = 330;
  const grid = g('grid');
  const red21 = g('red21');
  const green200 = g('green200');
  const budgetU = g('budget');
  const medU = g('med');
  const drop = smooth(g('drop'));
  const bx = (v: number): number => PX + (v / BUDGET) * PW;
  const medV = lerp(BLIND.median, GUIDED.median, drop);
  const rejU = g('rej');
  const rej2 = g('rej2');

  // line 6 row
  const rowO = g('row') * (1 - g('l6out'));
  const RX0 = 500;
  const RP = 38;

  return (
    <g>
      {/* ================= line 1: the goal */}
      {g('goal') > 0.01 && (
        <T x={60} y={80} size={32} weight={700} o={g('goal') * (1 - g('l1out'))} color={C.text}>
          <tspan fill={C.muted}>goal: </tspan>A ∧ B → B ∧ A
        </T>
      )}

      {/* ================= the machine */}
      <g transform={`translate(${M.x} ${M.y}) scale(${M.k})`}>
        {/* search tree (lines 0 and 7) */}
        {(g('tree') > 0.01 && g('treeOut') < 1) || g('tree7') > 0.01 ? (
          <g opacity={g('tree7') > 0.01 ? (1 - g('l7out')) : 1 - g('treeOut')}>
            {TREE.map((e, i) => {
              const u = g('tree7') > 0.01 ? g('tree7') : g('tree');
              const p = seg(u, e.d / 5, e.d / 5 + 0.35);
              if (p <= 0) return null;
              const on = g('tree7') > 0.3 && e.on;
              return <line key={i} x1={e.x1} y1={e.y1} x2={lerp(e.x1, e.x2, p)} y2={lerp(e.y1, e.y2, p)} stroke={on ? C.passHi : '#9fb0c8'} strokeWidth={on ? 6 : 3} opacity={on ? 1 : 0.55} strokeLinecap="round" />;
            })}
            {TREE.filter((e) => e.d === 3).map((e, i) => (
              <circle key={i} cx={e.x2} cy={e.y2} r={7} fill={e.on && g('tree7') > 0.3 ? C.passHi : '#9fb0c8'} opacity={seg(g('tree7') > 0.01 ? g('tree7') : g('tree'), 0.75, 1)} />
            ))}
            <T x={-560} y={-330} size={34} weight={700} color={C.text} o={g('tree7') > 0.01 ? seg(g('tree7'), 0.2, 0.6) : seg(g('tree'), 0.2, 0.6)}>
              {g('tree7') > 0.01 ? 'search glues them together' : 'finding a proof = search'}
            </T>
          </g>
        ) : null}

        {/* belt */}
        {kIn > 0.01 && partsO > 0.01 && (
          <g opacity={kIn * partsO}>
            <rect x={HAND_X + 10} y={-2} width={STACK_X - HAND_X + 50} height={16} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2} />
            {Array.from({ length: 14 }, (_, i) => {
              const x = HAND_X + 30 + i * 70 + ((life * 160 * 40) % 70);
              return x < STACK_X + 40 ? <circle key={i} cx={x} cy={6} r={3} fill="#64748b" /> : null;
            })}
            {/* the bin for rejected proposals */}
            <rect x={BIN.x} y={BIN.y} width={BIN.w} height={BIN.h} rx={12} fill="#1a0f14" stroke="#7f3a40" strokeWidth={2.5} opacity={0.9} />
          </g>
        )}
        {/* heap */}
        {partsO > 0.01 &&
          HEAP.slice(0, heapShown).map((h, i) => (
            <g key={i} opacity={heapO * partsO} transform={`translate(0 ${heapWin ? 60 * heapOut : 0})`}>
              <Chip x={h.x} y={h.y} state="no" s={0.55} rot={h.r} />
            </g>
          ))}
        {/* stack */}
        {partsO > 0.01 && stackN > 0.01 && (
          <g opacity={partsO}>
            {Array.from({ length: Math.ceil(stackN) }, (_, i) => (
              <Chip key={i} x={STACK_X} y={-22 - i * STACK_P} state="ok" s={0.9} h={40} o={clamp01(stackN - i)} />
            ))}
            {stackFlash > 0.01 && <rect x={STACK_X - 60} y={-30 - Math.ceil(stackN) * STACK_P} width={120} height={Math.ceil(stackN) * STACK_P + 30} rx={12} fill="none" stroke={C.passHi} strokeWidth={5} opacity={stackFlash} />}
          </g>
        )}
        {partsO > 0.01 && (g('stateL') > 0.01 || t > voice.at(2)) && (
          <g opacity={partsO * (t > voice.at(2) ? 1 : g('stateL'))}>
            <T x={STACK_X} y={66} size={34} anchor="middle" weight={750} color={C.passHi}>
              state
            </T>
            <T x={STACK_X} y={102} size={24} anchor="middle" color={C.muted} o={t < voice.at(2) ? 1 : 0}>
              accepted steps only
            </T>
          </g>
        )}
        {/* the loop back: the proposer reads the state */}
        {g('arc') > 0.01 && l1o > 0.01 && (
          <g opacity={l1o}>
            <path
              d={`M ${STACK_X} -150 C ${STACK_X - 100} -400, ${HAND_X + 100} -400, ${HAND_X + 10} -90`}
              fill="none"
              stroke={C.propHi}
              strokeWidth={5}
              strokeDasharray={1300}
              strokeDashoffset={1300 * (1 - g('arc'))}
              strokeLinecap="round"
            />
            <path d={`M ${HAND_X - 6} -108 L ${HAND_X + 10} -86 L ${HAND_X + 30} -106`} fill="none" stroke={C.propHi} strokeWidth={5} strokeLinecap="round" opacity={seg(g('arc'), 0.85, 1)} />
          </g>
        )}

        {/* the line-0 sheet */}
        {sheet0 > 0 && sheet0 < 1 && (
          <g transform={`translate(${lerp(HAND_X + 20, 420, sheet0)} ${-56})`} opacity={bump(seg(sheet0, 0, 0.15)) > 0 && sheet0 < 0.1 ? sheet0 * 10 : 1 - seg(sheet0, 0.85, 1)}>
            <rect x={-48} y={-50} width={96} height={104} rx={6} fill={C.paper} />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={-34} y={-32 + i * 20} width={[60, 44, 54][i]} height={6} rx={3} fill={C.inkSoft} opacity={0.5} />
            ))}
            {sheet0 > 0.5 && <Tick x={10} y={24} r={20} color={C.pass} />}
          </g>
        )}
        {/* the empty place in front of the kernel */}
        {g('qm') > 0.01 && (
          <g opacity={g('qm')}>
            <rect x={-150 - TILE_W / 2} y={TY - TILE_H / 2} width={TILE_W} height={TILE_H} rx={10} fill="none" stroke="#cbd5e1" strokeWidth={3} strokeDasharray="8 7" />
            <T x={-150} y={TY + 14} size={40} anchor="middle" weight={800} color={C.text}>
              ?
            </T>
          </g>
        )}

        {/* tiles in flight */}
        {flying.map((f, i) => (
          <Chip key={i} x={f.x} y={f.y} state={f.state} s={f.s} rot={f.rot} />
        ))}
        {fo && <Chip x={fo.x} y={fo.y} state={fo.st} text="A ∧ B" w={130} />}
        {mu && (
          <g>
            <Chip x={mu.x} y={TY} state={madeUp > 0.6 ? 'no' : 'new'} text="made up" w={150} />
            {mu.flash > 0 && <Glow x={0} y={TY} r={120} color={C.fail} o={mu.flash} />}
          </g>
        )}
        {sh && (
          <g>
            <Chip x={sh.x} y={TY} state={shiny > 0.6 ? 'no' : 'new'} text="polished" w={150} />
            {shiny < 0.6 && <rect x={sh.x - 75} y={TY - 28} width={150} height={56} rx={9} fill="none" stroke={C.judgeHi} strokeWidth={3} opacity={0.8} />}
            {sh.flash > 0 && <Glow x={0} y={TY} r={120} color={C.fail} o={sh.flash} />}
          </g>
        )}

        {/* the hand */}
        {handIn > 0.01 && partsO > 0.01 && (
          <g opacity={partsO}>
            <Hand uid={`${ID}-h`} x={lerp(HAND_X - 300, HAND_X, handIn)} y={0} s={1} />
            {held && t > voice.at(2) && <Chip x={lerp(HAND_X - 300, HAND_X, handIn) - 6} y={TY} state="new" s={0.9} />}
            <T x={HAND_X - 40} y={70} size={34} anchor="middle" weight={750} color={handLabel.c} o={g('lmL')}>
              {handLabel.a}
            </T>
            <T x={HAND_X - 40} y={108} size={28} anchor="middle" color={handLabel.b === 'blind' ? C.text : handLabel.b === 'policy' ? C.passHi : C.muted} o={g('lmL') * (handLabel.b ? 1 : 0)} weight={handLabel.b === 'blind' || handLabel.b === 'policy' ? 750 : 500}>
              {handLabel.b}
            </T>
            {g('genT') > 0.01 && (
              <g transform={`translate(${HAND_X - 40} -110) scale(${popS(g('genT'))})`}>
                <rect x={-96} y={-26} width={192} height={48} rx={24} fill={C.prop} stroke={C.propHi} strokeWidth={2.5} />
                <T x={0} y={10} size={28} anchor="middle" weight={750} color="#fff">
                  generation
                </T>
              </g>
            )}
          </g>
        )}

        {/* the kernel */}
        {kIn > 0.01 && (
          <g>
            {kGlow > 0.01 && <Glow x={0} y={K_HOVER - 110} r={250} color={C.kernel} o={clamp01(kGlow)} />}
            <Kernel uid={`${ID}-k`} x={0} y={K_HOVER + 30 * press + (press > 0 ? 0 : 3 * Math.sin(life * 150 * 1.2))} s={KS} o={kIn} lit={Math.max(press, kGlow * 0.8)} slot={press > 0.1 ? C.passHi : C.kernelHi} />
            {crack > 0.01 && (
              <path
                d={`M -70 ${K_HOVER - 104} L -30 ${K_HOVER - 80} L -44 ${K_HOVER - 62} L 6 ${K_HOVER - 44} L -8 ${K_HOVER - 30} L 40 ${K_HOVER - 18}`}
                fill="none"
                stroke="#fecaca"
                strokeWidth={3}
                strokeDasharray={220}
                strokeDashoffset={220 * (1 - crack)}
                opacity={1 - l8out}
              />
            )}
            <T x={120} y={K_HOVER - 150} size={36} weight={750} color={C.kernelHi} o={kLabelO * (1 - l8out)}>
              {kernLabel.a}
            </T>
            <T x={120} y={K_HOVER - 110} size={26} color={C.muted} o={kLabelO * (kernLabel.b ? 1 : 0) * (1 - l8out)}>
              {kernLabel.b}
            </T>
            {g('owns') > 0.01 && (
              <T x={0} y={K_HOVER - 300} size={34} anchor="middle" weight={750} color={C.kernelHi} o={g('owns') * (1 - l8out)}>
                owns the truth
              </T>
            )}
            {g('verT') > 0.01 && (
              <g transform={`translate(0 50) scale(${popS(g('verT'))})`} opacity={1 - l8out}>
                <rect x={-110} y={-26} width={220} height={48} rx={24} fill="#134e48" stroke={C.kernelHi} strokeWidth={2.5} />
                <T x={0} y={10} size={28} anchor="middle" weight={750} color="#fff">
                  verification
                </T>
              </g>
            )}
            {/* line 9: the lock */}
            {g('lock') > 0.01 && (
              <g transform={`translate(0 ${K_HOVER - 76 * KS}) scale(${popS(g('lock'))})`}>
                <circle r={46} fill="#0b1220" opacity={0.85} />
                <path d="M -14 -6 L -14 -18 A 14 14 0 0 1 14 -18 L 14 -6" fill="none" stroke={C.kernelHi} strokeWidth={5} />
                <rect x={-20} y={-8} width={40} height={30} rx={6} fill={C.kernelHi} />
                <T x={58} y={-24} size={40} weight={800} color={C.text}>
                  ?
                </T>
              </g>
            )}
          </g>
        )}
      </g>

      {/* the policy card */}
      {g('card') > 0.01 && (
        <g opacity={g('card') * (1 - g('l5out'))}>
          <rect x={60} y={118} width={420} height={60} rx={14} fill="#1b1430" stroke={C.propHi} strokeWidth={2} />
          <T x={80} y={157} size={24} color={C.text}>
            <tspan fill={C.propHi}>rule: </tspan>a conjunction? split it
          </T>
          <T x={60} y={214} size={24} color={C.muted} o={g('gptf')}>
            published systems:
          </T>
          <T x={60} y={244} size={24} color={C.text} o={g('gptf')}>
            a trained model (GPT-f)
          </T>
        </g>
      )}

      {/* ================= the panel: 200 runs, the budget, rejections */}
      {panelO > 0.01 && (
        <g opacity={panelO}>
          <T x={PX} y={78} size={24} color={C.muted}>
            this book’s own simulation
          </T>
          {BLIND.failed.map((f, i) => {
            const c = i % 20;
            const r = Math.floor(i / 20);
            const u = seg(grid, i / 260, i / 260 + 0.25);
            if (u <= 0) return null;
            const failed = f && red21 > 0.3 && green200 < 0.5;
            const done = green200 > 0.5;
            return <circle key={i} cx={PX + 8 + c * 16.4} cy={104 + r * 15} r={5.2 * u} fill={failed ? C.failHi : done ? C.passHi : '#cbd5e1'} />;
          })}
          {red21 > 0.01 &&
            BLIND.failed.map((f, i) =>
              f ? <circle key={`r${i}`} cx={PX + 8 + (i % 20) * 16.4} cy={104 + Math.floor(i / 20) * 15} r={10} fill="none" stroke={C.failHi} strokeWidth={2} opacity={red21 * (1 - green200)} /> : null,
            )}
          <T x={PX} y={282} size={28} weight={700} o={grid}>
            {red21 > 0.3 ? (green200 > 0.5 ? `never finish: ${BLIND.fails} → ${GUIDED.fails} of 200` : `${BLIND.fails} of 200 never finish`) : '200 searches'}
          </T>
          {/* budget */}
          {budgetU > 0.01 && (
            <g>
              <rect x={PX} y={350} width={PW * budgetU} height={16} rx={8} fill="#334155" />
              <rect x={PX + PW - 6} y={346} width={6} height={24} rx={3} fill={g('runOut') > 0 ? C.failHi : '#cbd5e1'} opacity={budgetU} />
              {g('runOut') > 0.01 && <rect x={PX - 4} y={346} width={PW + 8} height={24} rx={12} fill="none" stroke={C.failHi} strokeWidth={3} opacity={bump(g('runOut'))} />}
              <T x={PX + PW} y={394} size={22} anchor="end" color={C.muted} o={budgetU}>
                budget 5,000
              </T>
              {medU > 0.01 && (
                <g>
                  <path d={`M ${bx(medV)} 346 L ${bx(medV) - 8} 334 L ${bx(medV) + 8} 334 Z`} fill={drop > 0.5 ? C.passHi : C.text} />
                  <line x1={bx(medV)} x2={bx(medV)} y1={346} y2={370} stroke={drop > 0.5 ? C.passHi : C.text} strokeWidth={3} />
                  <T x={PX + 30} y={332} size={34} weight={800} color={drop > 0.5 ? C.passHi : C.text} o={medU}>
                    {drop > 0.02 ? `median ${BLIND.median} → ${Math.round(medV)}` : `median ${BLIND.median}`}
                  </T>
                </g>
              )}
            </g>
          )}
          {/* rejected share */}
          {rejU > 0.01 && (
            <g>
              <T x={PX} y={436} size={30} weight={800} color={C.failHi}>
                {`${pct(BLIND.rejectPct)} rejected`}
              </T>
              <T x={PX + PW} y={436} size={24} anchor="end" color={C.muted} o={rej2}>
                blind
              </T>
              <rect x={PX} y={448} width={PW} height={16} rx={8} fill={C.pass} opacity={0.8} />
              <rect x={PX} y={448} width={PW * (BLIND.rejectPct / 100) * smooth(rejU)} height={16} rx={8} fill={C.fail} />
            </g>
          )}
          {rej2 > 0.01 && (
            <g opacity={rej2}>
              <rect x={PX} y={476} width={PW} height={16} rx={8} fill={C.pass} opacity={0.8} />
              <rect x={PX} y={476} width={PW * (GUIDED.rejectPct / 100) * smooth(rej2)} height={16} rx={8} fill={C.fail} />
              <T x={PX} y={520} size={30} weight={800} color={C.passHi}>
                {`${pct(GUIDED.rejectPct)} rejected`}
              </T>
              <T x={PX + PW} y={520} size={24} anchor="end" color={C.muted}>
                guided
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= line 6: one guided search, as a row */}
      {rowO > 0.01 && (
        <g opacity={rowO}>
          <T x={70} y={104} size={28} weight={700}>
            an example run:
          </T>
          <T x={70} y={138} size={28} weight={700}>
            {`${ONE.length} proposals`}
          </T>
          {ONE.map((_, i) => {
            const st = rowState[i];
            return (
              <rect
                key={i}
                x={RX0 + i * RP}
                y={96}
                width={RP - 8}
                height={40}
                rx={7}
                fill={st === 'ok' ? C.pass : st === 'no' ? C.fail : 'none'}
                stroke={st ? 'none' : '#64748b'}
                strokeWidth={2}
                strokeDasharray={st ? undefined : '4 4'}
              />
            );
          })}
          <T x={RX0} y={178} size={26} color={C.failHi} o={g('redMeans')}>
            red = the kernel said no
          </T>
          <T x={1230} y={178} size={26} anchor="end" color={C.text} o={g('cheap')}>
            a no is cheap
          </T>
          {g('crackL') > 0.01 && (
            <g opacity={g('crackL')}>
              <T x={70} y={250} size={26} color="#fecaca" weight={700}>
                a bug once let Lean’s kernel
              </T>
              <T x={70} y={282} size={26} color="#fecaca" weight={700}>
                accept a proof of False
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= line 8: fluency elsewhere */}
      {g('else8') > 0.01 && (
        <g opacity={g('else8')}>
          <Hand uid={`${ID}-h8`} x={190} y={330} s={0.9} />
          <g transform={`translate(${lerp(150, 330, smooth(g('para')))} ${lerp(300, 230, smooth(g('para')))}) rotate(${-4 * smooth(g('para'))})`}>
            <rect x={-10} y={-50} width={200} height={92} rx={10} fill="#f4f1ea" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={6} y={-36 + i * 19} width={[170, 150, 165, 110][i]} height={7} rx={3} fill="#8b8577" />
            ))}
          </g>
          <g transform={`translate(380 380) scale(${popS(g('risk'))})`}>
            <path d="M 0 -34 L 32 22 L -32 22 Z" fill={C.judge} />
            <T x={0} y={16} size={34} anchor="middle" weight={900} color="#1a1206">
              !
            </T>
          </g>
          <T x={60} y={120} size={28} color={C.muted}>
            elsewhere:
          </T>
          <T x={60} y={156} size={32} weight={750} color={C.judgeHi} o={g('risk')}>
            fluency is the risk
          </T>
        </g>
      )}

      {/* ================= line 9: the judge */}
      {g('judge') > 0.01 && (
        <g>
          <Judge uid={`${ID}-j`} x={900} y={290} r={92} o={g('judge')} lean={-6 * g('judge')} look={-1} />
          <T x={1010} y={210} size={56} weight={800} o={g('judge')}>
            ?
          </T>
          <T x={900} y={450} size={34} anchor="middle" weight={750} color={C.judgeHi} o={g('judge')}>
            judge
          </T>
          <T x={900} y={494} size={28} anchor="middle" color={C.text} o={g('judge')}>
            why can’t a judge match it?
          </T>
        </g>
      )}
      {g('next9') > 0.01 && (
        <T x={640} y={92} size={30} anchor="middle" color={C.muted} o={g('next9')}>
          the next chapter’s questions
        </T>
      )}
      {t > voice.at(9) && (
        <T x={M9.x} y={450} size={34} anchor="middle" weight={750} color={C.kernelHi} o={g('l8out')}>
          kernel
        </T>
      )}
      {g('lock') > 0.01 && (
        <T x={M9.x} y={494} size={28} anchor="middle" color={C.text} o={g('lock')}>
          what makes it hard to game?
        </T>
      )}
    </g>
  );
}
export const vizScene = () => scene;
