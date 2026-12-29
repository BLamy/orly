// Proof or It Didn't Happen, chapter 2: a ruled proof sheet fills with a five-line derivation of A ∧ B → B ∧ A, the
// kernel stamp reruns every line and ticks it, then the same kernel rejects a confident one-line fake.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import { C, Cross, Glow, Hand, Kernel, MONO, UI, Magnifier, Paper, Person, Seal, T, Tick, Tile, bump, clamp01, lerp, popS, seg, smooth } from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-formal-verification-2';

// ------------------------------------------------------------------ the kernel, for real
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
interface Judgment {
  hyps: Form[];
  concl: Form;
}
type Rule = 'assume' | 'andEL' | 'andER' | 'andI' | 'impI';
interface Line {
  rule: Rule;
  prem: number[];
  arg?: Form;
  stated: Judgment;
}
function applyRule(rule: Rule, prems: Judgment[], arg?: Form): Judgment | string {
  switch (rule) {
    case 'assume':
      if (!arg) return 'assume needs a formula';
      return { hyps: [arg], concl: arg };
    case 'andEL': {
      const p = prems[0];
      if (!p || p.concl.k !== 'and') return 'premise is not a conjunction';
      return { hyps: p.hyps, concl: p.concl.l };
    }
    case 'andER': {
      const p = prems[0];
      if (!p || p.concl.k !== 'and') return 'premise is not a conjunction';
      return { hyps: p.hyps, concl: p.concl.r };
    }
    case 'andI': {
      const [p, q] = prems;
      if (!p || !q) return 'and-intro needs two premises';
      return { hyps: [...p.hyps, ...q.hyps], concl: And(p.concl, q.concl) };
    }
    case 'impI': {
      const p = prems[0];
      if (!p || !arg) return 'imp-intro needs a premise and a hypothesis';
      return { hyps: p.hyps.filter((h) => !eq(h, arg)), concl: Imp(arg, p.concl) };
    }
  }
}
const sameJudgment = (a: Judgment, b: Judgment): boolean =>
  eq(a.concl, b.concl) && a.hyps.length === b.hyps.length && a.hyps.every((h) => b.hyps.some((g) => eq(h, g)));
function check(lines: Line[]): { ok: boolean; got: Judgment | string }[] {
  const derived: Judgment[] = [];
  return lines.map((ln) => {
    const got = applyRule(ln.rule, ln.prem.map((i) => derived[i]), ln.arg);
    if (typeof got === 'string') {
      derived.push(ln.stated);
      return { ok: false, got };
    }
    derived.push(got);
    return { ok: sameJudgment(got, ln.stated), got };
  });
}
const A = V('A');
const B = V('B');
const AB = And(A, B);
const BA = And(B, A);
const GOAL = Imp(AB, BA);
const GOOD: Line[] = [
  { rule: 'assume', prem: [], arg: AB, stated: { hyps: [AB], concl: AB } },
  { rule: 'andER', prem: [0], stated: { hyps: [AB], concl: B } },
  { rule: 'andEL', prem: [0], stated: { hyps: [AB], concl: A } },
  { rule: 'andI', prem: [1, 2], stated: { hyps: [AB, AB], concl: BA } },
  { rule: 'impI', prem: [3], arg: AB, stated: { hyps: [], concl: GOAL } },
];
const FAKE: Line[] = [{ rule: 'andI', prem: [], stated: { hyps: [], concl: GOAL } }];
const GOOD_V = check(GOOD);
const FAKE_V = check(FAKE);
const GOOD_OK = GOOD_V.filter((v) => v.ok).length; // 5
const FAKE_OK = FAKE_V[0].ok; // false

// display
const NAME: Record<Rule, string> = { assume: 'assume', andEL: 'take left', andER: 'take right', andI: 'join ∧', impI: 'discharge' };
const fmtF = (f: Form, top = true): string =>
  f.k === 'var' ? f.name : f.k === 'and' ? (top ? `${fmtF(f.l, false)} ∧ ${fmtF(f.r, false)}` : `${fmtF(f.l, false)}∧${fmtF(f.r, false)}`) : `${fmtF(f.l, false)} → ${fmtF(f.r, false)}`;
const fmtJ = (j: Judgment): string => {
  const hs: Form[] = [];
  j.hyps.forEach((h) => {
    if (!hs.some((g) => eq(g, h))) hs.push(h);
  });
  return `${hs.map((h) => fmtF(h, false)).join(', ')}${hs.length ? ' ' : ''}⊢ ${fmtF(j.concl, false)}`;
};
const ROWS = GOOD.map((ln, i) => ({
  n: i + 1,
  rule: NAME[ln.rule],
  text: fmtJ(ln.stated),
}));
const toks = (str: string): string[] => Array.from(str.replace(/[ ,]/g, ''));
const ROW2_STATED = toks(fmtJ(GOOD[1].stated));
const ROW2_GOT = typeof GOOD_V[1].got === 'string' ? [] : toks(fmtJ(GOOD_V[1].got));
const ROW2_MATCH = ROW2_STATED.map((tk, i) => tk === ROW2_GOT[i]);
const FAKE_STATED = toks(fmtJ(FAKE[0].stated));
const FAKE_ERR = typeof FAKE_V[0].got === 'string' ? FAKE_V[0].got.replace('and-intro', NAME.andI) : '';

// ------------------------------------------------------------------ layout
const SX = 280;
const SY = 56;
const SW = 560;
const SH = 440;
const GOAL_Y = 102;
const RY = [186, 248, 310, 372, 434];
const NUM_X = 314;
const RULE_X = 342;
const TXT_X = 512;
const SLOT_X = 798;
const TAB = { x: 40, y: 320, w: 160, h: 80 };
const TAB_TILE = { x: 120, y: 360 };
const KX0 = 1130;
const GOAL_T = ['A', '∧', 'B', '→', 'B', '∧', 'A'];
const goalX = (i: number): number => 390 + i * 50;
const DEMO_Y = 318;
const MOVES = ['assume', 'take left', 'take right', 'join ∧', 'discharge'];
const CODE = (() => {
  const r = mulberry32(7);
  const out: number[] = [];
  for (let i = 0; i < 50; i++) out.push(0.25 + 0.75 * r());
  return out;
})();
const CODE_BLOCKS = [
  { name: 'eq', at: 0 },
  { name: 'applyRule', at: 7 },
  { name: 'sameJudgment', at: 31 },
  { name: 'check', at: 37 },
];
const BIG_CODE = (() => {
  const r = mulberry32(11);
  const out: { x: number; y: number; w: number }[] = [];
  for (let c = 0; c < 9; c++)
    for (let i = 0; i < 44; i++) {
      const x = 150 + c * 112;
      const y = 150 + i * 7.6;
      if (x > 400 && x < 860 && y > 170 && y < 440) continue;
      out.push({ x, y, w: 20 + 70 * r() });
    }
  return out;
})();

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const small = ch('small', 0);
  const sq1 = ch('sq1', 1);
  const ws = ch('ws');
  tl.tween(ws, 1, { at: voice.on(0, 'covers') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sq1, 0, { at: voice.on(0, 'what') - 0.1, dur: 0.8, ease: ease.move });
  const grow = ch('grow');
  const argU = ch('argU');
  const argX = ch('argX');
  const ruled = ch('ruled');
  const kIn = ch('kIn');
  tl.tween(small, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(0, 'what') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(argU, 1, { at: voice.on(0, 'not') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(argX, 1, { at: voice.on(0, 'reader') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(argU, 0, { at: voice.end(0) + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(ruled, 1, { at: voice.on(0, 'data') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(kIn, 1, { at: voice.on(0, 'dumb') - 0.1, dur: 0.9, ease: ease.move });

  // line 1
  const goalL = ch('goalL');
  const goalR = ch('goalR');
  const legend = ch('legend');
  const eye = ch('eye');
  const rules = ch('rules');
  const gm = ch('gm');
  tl.tween(gm, 1, { at: voice.on(1, 'obvious'), dur: 0.5, ease: ease.move });
  tl.tween(goalL, 1, { at: voice.on(1, 'if') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(legend, 1, { at: voice.on(1, 'if') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(goalR, 1, { at: voice.on(1, 'then') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(eye, 1, { at: voice.on(1, 'obvious') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(rules, 1, { at: voice.on(1, 'rules') - 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(eye, 0, { at: voice.on(1, 'rules') - 0.4, dur: 0.6, ease: ease.move });

  // line 2: five moves, shown as the proof itself in miniature
  const l2in = ch('l2in');
  const mv = ch('mv'); // how many move names are listed
  const d1 = ch('d1');
  const d1tab = ch('d1tab');
  const tabU = ch('tabU');
  const d2 = ch('d2');
  const d3 = ch('d3');
  const d4 = ch('d4');
  const demoOut = ch('demoOut');
  tl.tween(l2in, 1, { at: voice.at(2), dur: 0.8, ease: ease.move });
  tl.tween(mv, 0.0001, { at: voice.on(2, 'five') - 0.1, dur: 0.3 });
  tl.tween(d1, 1, { at: voice.on(2, 'assume') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(mv, 1, { at: voice.on(2, 'assume') - 0.1, dur: 0.4 });
  tl.tween(d1tab, 1, { at: voice.on(2, 'goes') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(tabU, 1, { at: voice.on(2, 'tab') - 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(d2, 1, { at: voice.on(2, 'take') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(mv, 3, { at: voice.on(2, 'take') - 0.1, dur: 0.6 });
  tl.tween(d3, 1, { at: voice.on(2, 'build') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(mv, 4, { at: voice.on(2, 'build') - 0.1, dur: 0.4 });
  tl.tween(d4, 1, { at: voice.on(2, 'discharging') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(mv, 5, { at: voice.on(2, 'discharging') - 0.1, dur: 0.4 });
  tl.tween(demoOut, 1, { at: voice.at(3) - 0.2, dur: 0.6, ease: ease.move });

  // line 3: the five rows
  const nums = ch('nums');
  const fitch = ch('fitch');
  const rows = ch('rows'); // 0..5, how many rows are written
  const tab3 = ch('tab3');
  tl.tween(nums, 1, { at: voice.on(3, 'numbered') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(fitch, 1, { at: voice.on(3, 'every') - 0.1, dur: 0.6, ease: ease.enter });
  const rowWords = ['assume', 'take', 'take#2', 'rebuild', 'discharge'];
  rowWords.forEach((w, i) => tl.tween(rows, i + 1, { at: voice.on(3, w) - 0.1, dur: 0.6, ease: ease.move }));
  tl.tween(tab3, 1, { at: voice.on(3, 'assume') + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(tab3, 2, { at: voice.on(3, 'discharge') + 0.1, dur: 0.7, ease: ease.move });

  // line 4: rerun and compare, on row 2
  const l4out = ch('l4out');
  const k4 = ch('k4');
  const noRead = ch('noRead');
  const cmpS = ch('cmpS');
  const cmpR = ch('cmpR');
  const cmpJoin = ch('cmpJoin');
  const sym = ch('sym');
  tl.tween(l4out, 1, { at: voice.at(4) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(k4, 1, { at: voice.on(4, 'kernel') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(noRead, 1, { at: voice.on(4, 'not') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noRead, 2, { at: voice.on(4, 'for') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(cmpS, 1, { at: voice.on(4, 'reruns') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cmpR, 1, { at: voice.on(4, 'named#2') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(cmpJoin, 1, { at: voice.on(4, 'compares') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(sym, 1, { at: voice.on(4, 'symbol') - 0.1, dur: 1.0, ease: ease.linear });

  // line 5: five ticks, empty tab, theorem
  const cmpOut = ch('cmpOut');
  const walk = ch('walk');
  const cnt = ch('cnt');
  const tabGlow = ch('tabGlow');
  const thm = ch('thm');
  tl.tween(cmpOut, 1, { at: voice.at(5) - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(walk, 5, { at: voice.at(5), dur: voice.after(5, 'matches') - voice.at(5) - 0.1, ease: ease.linear });
  tl.tween(cnt, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(tabGlow, 1, { at: voice.on(5, 'no') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(thm, 1, { at: voice.on(5, 'theorem#2') - 0.15, dur: 0.6, ease: ease.pop });
  const rest = ch('rest');
  tl.tween(rest, 1, { at: voice.after(5, 'matches') + 0.1, dur: 0.8, ease: ease.move });

  // line 6: the fake
  const away = ch('away');
  const l5out = ch('l5out');
  const fake = ch('fake');
  const fakeTxt = ch('fakeTxt');
  const lm = ch('lm');
  const k6 = ch('k6');
  const press6 = ch('press6');
  const rer6 = ch('rer6');
  const gap6 = ch('gap6');
  tl.tween(l5out, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(away, 1, { at: voice.at(6) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(fake, 1, { at: voice.on(6, 'different') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fakeTxt, 1, { at: voice.on(6, 'one') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lm, 1, { at: voice.on(6, 'fluent') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(k6, 1, { at: voice.on(6, 'kernel#2') - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(press6, 1, { at: voice.on(6, 'reruns') - 0.1, dur: 0.25, ease: ease.move });
  tl.tween(press6, 0, { at: voice.on(6, 'reruns') + 0.2, dur: 0.35, ease: ease.move });
  tl.tween(rer6, 1, { at: voice.on(6, 'reruns'), dur: 0.8, ease: ease.move });
  tl.tween(gap6, 1, { at: voice.on(6, 'does') - 0.1, dur: 0.7, ease: ease.enter });

  // line 7: rejected
  const rej = ch('rej');
  const press7 = ch('press7');
  const cmp7out = ch('cmp7out');
  const syntax = ch('syntax');
  const score = ch('score');
  const mute = ch('mute');
  const l7clear = ch('l7clear');
  const both = ch('both');
  tl.tween(press7, 1, { at: voice.at(7) - 0.12, dur: 0.18, ease: ease.move });
  tl.tween(press7, 0, { at: voice.at(7) + 0.15, dur: 0.4, ease: ease.move });
  tl.tween(rej, 1, { at: voice.at(7) - 0.02, dur: 0.5, ease: ease.pop });
  tl.tween(cmp7out, 1, { at: voice.on(7, 'the') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(syntax, 1, { at: voice.on(7, 'compiler') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(score, 1, { at: voice.on(7, 'no') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(mute, 1, { at: voice.on(7, 'nothing') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(l7clear, 1, { at: voice.on(7, 'check') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(both, 1, { at: voice.on(7, 'scene') - 0.3, dur: 1.2, ease: ease.move });

  // line 8: what you trusted
  const l8 = ch('l8');
  const bars = ch('bars');
  const thmTile = ch('thmTile');
  const untrust = ch('untrust');
  const x1 = ch('x1');
  const x2 = ch('x2');
  const scale8 = ch('scale8');
  tl.tween(l8, 1, { at: voice.at(8) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(8, 'fifty') - 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(thmTile, 1, { at: voice.on(8, 'theorem') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(untrust, 1, { at: voice.on(8, 'not') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(x1, 1, { at: voice.on(8, 'search') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(x2, 1, { at: voice.on(8, 'author') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(untrust, 0, { at: voice.on(8, 'real') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(scale8, 1, { at: voice.on(8, 'real'), dur: 1.4, ease: ease.move });

  // line 9: anyone writes, the kernel decides
  const l9 = ch('l9');
  const au = ch('au');
  const s1 = ch('s1');
  const s2 = ch('s2');
  const s3 = ch('s3');
  const greyA = ch('greyA');
  const decide = ch('decide');
  const next = ch('next');
  tl.tween(l9, 1, { at: voice.at(9) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(au, 1, { at: voice.on(9, 'anyone') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(s1, 1, { at: voice.on(9, 'genius') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(s2, 1, { at: voice.on(9, 'search') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(s3, 1, { at: voice.on(9, 'language') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(greyA, 1, { at: voice.on(9, 'authority') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(decide, 1, { at: voice.on(9, 'lives#2') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(next, 1, { at: voice.on(9, 'next') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, sq1, ws, small, grow, argU, argX, ruled, kIn, goalL, goalR, gm, legend, eye, rules, rest,
    l2in, mv, d1, d1tab, tabU, d2, d3, d4, demoOut, nums, fitch, rows, tab3,
    l4out, k4, noRead, cmpS, cmpR, cmpJoin, sym, cmpOut, walk, cnt, tabGlow, thm,
    away, l5out, fake, fakeTxt, lm, k6, press6, rer6, gap6,
    rej, press7, cmp7out, syntax, score, mute, l7clear, both,
    l8, bars, thmTile, untrust, x1, x2, scale8, l9, au, s1, s2, s3, greyA, decide, next,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ------------------------------------------------------------------ small parts

/** a row of symbol tiles, one label; (x, y) is the centre of the first */
function Tokens({ x, y, toks, o = 1, ring, pitch = 50, fill = '#26303e', ink = '#f1f5f9', n }: { x: number; y: number; toks: string[]; o?: number; ring?: (i: number) => string | undefined; pitch?: number; fill?: string; ink?: string; n?: number }) {
  if (o <= 0.01) return null;
  const shown = toks.slice(0, n ?? toks.length);
  return (
    <g opacity={clamp01(o)}>
      {shown.map((_, i) => (
        <Tile key={i} x={x + i * pitch} y={y} w={pitch - 6} h={50} fill={fill} ink={ink} ring={ring?.(i)} />
      ))}
      {shown.length > 0 && (
        <text y={y + 10} fontSize={28} fontFamily={MONO} fontWeight={700} fill={ink} textAnchor="middle">
          {shown.map((tk, i) => (
            <tspan key={i} x={x + i * pitch}>
              {tk}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

function Eye({ x, y, o, struck = 0 }: { x: number; y: number; o: number; struck?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)} transform={`translate(${x} ${y})`}>
      <path d="M -46 0 Q 0 -38 46 0 Q 0 38 -46 0 Z" fill="#e2e8f0" />
      <circle r={16} fill="#334155" />
      <circle r={7} fill="#0b1220" />
      <circle cx={-5} cy={-5} r={3} fill="#fff" />
      {struck > 0 && <line x1={-48} y1={34} x2={-48 + 96 * struck} y2={34 - 68 * struck} stroke={C.fail} strokeWidth={7} strokeLinecap="round" />}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K): number => s.get(scene[k] as never) as number;
  const life = g('life');
  const t = s.t;

  // the good sheet's frame: small at first, then tall, later shrunk to the side
  const grow = smooth(g('grow'));
  const away = smooth(g('away'));
  const both = smooth(g('both'));
  const l8 = smooth(g('l8'));
  const sheetBox = {
    x: lerp(620, SX, grow),
    y: lerp(160, SY, grow),
    w: lerp(300, SW, grow),
    h: lerp(330, SH, grow),
  };
  // whole-sheet transform for lines 6–7
  const sk = lerp(lerp(1, 0.46, away), 0.56, both);
  const stx = lerp(lerp(0, 50 - SX * 0.46, away), 150 - SX * 0.56, both);
  const sty = lerp(lerp(0, 110 - SY * 0.46, away), 120 - SY * 0.56, both);
  const sheetO = g('small') * (1 - l8);

  const ruled = g('ruled');
  const goalL = g('goalL');
  const goalR = smooth(g('goalR'));
  const rows = g('rows');
  const walk = g('walk');
  const thm = g('thm');
  const tab3 = g('tab3');
  const l2in = g('l2in');
  const demoOut = g('demoOut');
  const demoO = l2in * (1 - demoOut);

  // the stamp: where it is and what it is doing
  const kIn = smooth(g('kIn'));
  const k4 = smooth(g('k4'));
  const k6 = smooth(g('k6'));
  const l2out = 1 - smooth(seg(l2in, 0, 1)) * (1 - k4);
  let kx = KX0;
  let ky = lerp(560, 470, kIn);
  let ks = 0.9;
  let ticks = 0;
  if (k4 > 0) {
    // to row 2's slot
    kx = lerp(KX0, SLOT_X, k4);
    ky = lerp(470, RY[1] - 22, k4);
    ks = lerp(0.9, 0.5, k4);
  }
  if (walk > 0) {
    const k = Math.min(4, Math.floor(walk));
    const f = walk - k;
    const fromY = k === 0 ? RY[1] - 22 : RY[k - 1] - 22;
    const moveU = smooth(seg(f, 0, 0.4));
    const pressU = bump(seg(f, 0.4, 0.8));
    kx = SLOT_X;
    ky = lerp(fromY, RY[k] - 22, moveU) + 34 * pressU;
    ks = 0.5;
    ticks = k + (f >= 0.6 ? 1 : 0);
    if (walk >= 5) {
      ticks = 5;
      const r = smooth(g('rest'));
      kx = lerp(SLOT_X, 1010, r);
      ky = lerp(RY[4] - 22, 190, r);
    }
  }
  const kernelSheetO = walk > 0 || k4 > 0 ? 1 - g('l5out') : 1;
  const kO = kIn * l2out * kernelSheetO;
  // the stamp walks with the sheet when it shrinks away? no: it leaves and returns for the fake
  const fakeRowY = 180;
  const FX = 380;
  const FSLOT = 870;
  const press6 = g('press6');
  const press7 = g('press7');
  const k2x = lerp(1300, FSLOT, k6);
  const k2y = fakeRowY - 26 + 40 * Math.max(press6, press7);
  const k2o = k6 * (1 - g('l7clear'));
  // line 5 counter
  const cnt = g('cnt');
  const l5o = 1 - g('l5out');

  // demo tile geometry (line 2)
  const d1 = g('d1');
  const d1tab = smooth(g('d1tab'));
  const d2 = smooth(g('d2'));
  const d3 = smooth(g('d3'));
  const d4 = smooth(g('d4'));
  const tabU = g('tabU');
  // the tab holds A ∧ B from "assume" to "discharge" (line 2), and again from row 1 to row 5 (line 3)
  const tabHas = tab3 > 0.01 && tab3 < 1.99;

  const tabO = tabU * (1 - g('l5out'));
  const tabGlow = g('tabGlow');

  // line 8 group
  const bars = g('bars');
  const scale8 = smooth(g('scale8'));
  const l9 = smooth(g('l9'));
  const g8o = l8 * (1 - l9);
  const gk = lerp(1, 0.42, scale8);
  const gcx = 560;
  const gcy = 290;
  const gtx = lerp(0, 640 - gcx, scale8);
  const gty = lerp(0, 300 - gcy, scale8);

  // line 9
  const au = g('au');
  const greyA = g('greyA');
  const sheets = [g('s1'), g('s2'), g('s3')];
  const authors = [
    { y: 170, name: 'a genius' },
    { y: 300, name: 'a search procedure' },
    { y: 430, name: 'a language model' },
  ];
  const K9 = { x: 900, y: 430 };
  const press9 = Math.max(...sheets.map((u) => bump(seg(u, 0.55, 0.8))));
  const KS9 = 1.25;

  return (
    <g>
      {/* ================= the good sheet */}
      {sheetO > 0.01 && (
        <g opacity={sheetO} transform={`translate(${stx} ${sty}) scale(${sk})`}>
          {grow < 1 && <Glow x={sheetBox.x + sheetBox.w / 2} y={sheetBox.y + sheetBox.h / 2} r={330} color={C.pass} o={(1 - grow) * (0.7 + 0.3 * Math.sin(life * 150 * 1.3))} />}
          <Paper x={sheetBox.x} y={sheetBox.y} w={sheetBox.w} h={sheetBox.h} frame={thm > 0.01 ? C.pass : undefined} frameW={8 * thm} />
          {/* small sheet from chapter 1 */}
          {grow < 1 && (
            <g opacity={1 - seg(grow, 0, 0.5)}>
              <T x={sheetBox.x + sheetBox.w / 2} y={sheetBox.y + 64} size={48} anchor="middle" weight={800} color={C.ink}>
                proof
              </T>
              <Seal x={sheetBox.x + sheetBox.w * 0.62} y={sheetBox.y + sheetBox.h * 0.62} r={62} ok />
            </g>
          )}
          {/* ruling */}
          {ruled > 0.01 && (
            <g opacity={ruled}>
              <line x1={SX + 20} x2={SX + 20 + (SW - 40) * ruled} y1={142} y2={142} stroke={C.inkSoft} strokeWidth={2.5} />
              {RY.map((y, i) => (
                <g key={i}>
                  <line x1={SX + 20} x2={SX + 20 + (SW - 40) * seg(ruled, i * 0.1, i * 0.1 + 0.5)} y1={y + 31} y2={y + 31} stroke="#9fb4c8" strokeWidth={1.5} opacity={0.7} />
                  <circle cx={SLOT_X} cy={y} r={20} fill="none" stroke={C.inkSoft} strokeWidth={2} opacity={seg(ruled, 0.5 + i * 0.08, 0.7 + i * 0.08)} />
                </g>
              ))}
              <line x1={NUM_X + 18} x2={NUM_X + 18} y1={152} y2={152 + 312 * ruled} stroke="#d98a8a" strokeWidth={1.5} opacity={0.7} />
              <line x1={TXT_X - 16} x2={TXT_X - 16} y1={152} y2={152 + 312 * ruled} stroke="#9fb4c8" strokeWidth={1.5} opacity={0.6} />
            </g>
          )}
          {/* the goal */}
          {goalL > 0.01 && (
            <g opacity={1 - seg(away, 0, 0.4)}>
              {g('gm') < 1 &&
                GOAL_T.map((tk, i) => {
                  const o = 1 - g('gm');
                  if (i < 3) return <Tile key={i} x={goalX(i)} y={GOAL_Y} w={46} h={50} text={tk} size={28} fill="#26303e" ink="#f1f5f9" s={popS(goalL)} o={o} />;
                  if (i === 3) return <Tile key={i} x={goalX(i)} y={GOAL_Y} w={46} h={50} text={tk} size={28} fill="#26303e" ink={C.judgeHi} o={goalR * o} />;
                  const src = i === 4 ? goalX(2) : i === 6 ? goalX(0) : goalX(1);
                  const lift = 46 * bump(goalR) * (i === 5 ? 0 : i === 4 ? 1 : -1);
                  return <Tile key={i} x={lerp(src, goalX(i), goalR)} y={GOAL_Y - lift} w={46} h={50} text={tk} size={28} fill="#26303e" ink="#f1f5f9" o={goalR > 0 ? o : 0} />;
                })}
              {g('gm') > 0.01 && <Tile x={goalX(3)} y={GOAL_Y} w={346} h={50} text="A ∧ B → B ∧ A" size={30} fill="#26303e" ink="#f1f5f9" o={g('gm')} />}
              {thm > 0.01 && <Tile x={goalX(0) - 56} y={GOAL_Y} w={46} h={50} text="⊢" size={30} fill="#1f4d33" ink={C.passHi} s={popS(thm)} />}
            </g>
          )}
          {away > 0.3 && (
            <g opacity={seg(away, 0.3, 0.7)}>
              <rect x={goalX(0) - 20} y={GOAL_Y - 16} width={340} height={32} rx={8} fill="#26303e" />
              {RY.map((y, i) => (
                <rect key={i} x={RULE_X} y={y - 9} width={[300, 230, 230, 270, 330][i]} height={18} rx={6} fill={C.inkSoft} opacity={0.5} />
              ))}
            </g>
          )}
          <T x={SX + SW - 22} y={SY + SH - 12} size={22} anchor="end" color={C.inkSoft} o={g('fitch') * (1 - seg(away, 0, 0.4))}>
            one format: Fitch-style
          </T>
          {/* rows: number, rule and line in one label each */}
          {g('nums') > 0.01 && (
            <g opacity={1 - seg(away, 0, 0.4)}>
              {RY.map((y, i) => {
                const u = clamp01(rows - i);
                return (
                  <text key={i} y={y + 10} fontFamily={MONO} fontSize={28} opacity={seg(g('nums'), i * 0.12, i * 0.12 + 0.5)}>
                    <tspan x={NUM_X} textAnchor="middle" fontSize={28} fill={C.inkSoft} fontWeight={700}>
                      {i + 1}
                    </tspan>
                    {u > 0 && (
                      <tspan x={RULE_X + 16 * (1 - u)} fontSize={25} fill={C.inkSoft} fontWeight={650} fontFamily={UI} opacity={u}>
                        {ROWS[i].rule}
                      </tspan>
                    )}
                    {u > 0 && (
                      <tspan x={TXT_X + 16 * (1 - u)} fontSize={29} fill={C.ink} fontWeight={700} opacity={u}>
                        {ROWS[i].text}
                      </tspan>
                    )}
                  </text>
                );
              })}
            </g>
          )}
          {/* pointers to earlier lines */}
          {rows > 1 &&
            GOOD.map((ln, i) =>
              ln.prem.map((p) => {
                const u = clamp01(rows - i);
                if (u <= 0) return null;
                const y0 = RY[i];
                const y1 = RY[p];
                const bulge = 26 + (i - p) * 16;
                const hot = g('cmpR') > 0 && g('cmpOut') < 1 && i === 1 ? 1 : 0;
                return (
                  <path
                    key={`${i}-${p}`}
                    d={`M ${SX - 4} ${y0} C ${SX - 4 - bulge} ${y0}, ${SX - 4 - bulge} ${y1}, ${SX - 4} ${y1}`}
                    fill="none"
                    stroke={hot ? C.judgeHi : '#7dd3fc'}
                    strokeWidth={hot ? 4 : 3}
                    opacity={u * 0.9}
                    strokeDasharray={200}
                    strokeDashoffset={200 * (1 - u)}
                  />
                );
              }),
            )}
          {/* row-2 premise highlight during the rerun */}
          {g('cmpR') > 0.01 && g('cmpOut') < 1 && (
            <g opacity={(1 - g('cmpOut')) * seg(g('cmpR'), 0, 0.3)}>
              <rect x={TXT_X - 8} y={RY[0] - 24} width={200} height={46} rx={8} fill={C.judge} opacity={0.22} />
              <rect x={RULE_X - 8} y={RY[1] - 24} width={160} height={46} rx={8} fill={C.judge} opacity={0.22} />
            </g>
          )}
          {/* ticks from the walk */}
          {RY.map((y, i) => (i < ticks ? <Tick key={i} x={SLOT_X} y={y} r={22} color={C.pass} draw={1} /> : null))}
          {thm > 0.01 && <Seal x={SX + SW - 52} y={GOAL_Y + 8} r={56} ok label={away < 0.3 ? 'THEOREM' : undefined} o={thm} s={0.7 + 0.3 * popS(thm)} />}
        </g>
      )}

      {/* ================= line 0: chapter one's square, covered */}
      {g('sq1') > 0.01 && (
        <g opacity={g('sq1')} transform={`translate(${-60 * (1 - g('sq1'))} 0)`}>
          <defs>
            <pattern id={`${ID}-dots`} patternUnits="userSpaceOnUse" width={8} height={8} x={110} y={150}>
              <circle cx={4} cy={4} r={2} fill="#ffffff" opacity={0.55} />
            </pattern>
          </defs>
          <rect x={120} y={164} width={320} height={320} fill="#000" opacity={0.35} rx={6} />
          <path d="M 110 150 L 430 150 L 430 470 Z" fill={C.fail} opacity={0.65} />
          <path d="M 110 150 L 110 470 L 430 470 Z" fill={C.pass} opacity={0.55} />
          <rect x={110} y={150} width={320} height={320} fill={`url(#${ID}-dots)`} opacity={0.45} />
          <rect x={110} y={150} width={320} height={320} fill="none" stroke="#a9bbd6" strokeWidth={2} />
          <T x={270} y={124} size={28} anchor="middle" color={C.muted} o={g('ws')}>
            the whole space
          </T>
        </g>
      )}

      {/* ================= line 0: not an argument */}
      {g('argU') > 0.01 && (
        <g opacity={g('argU')} transform={`translate(0 ${-20 * (1 - g('argU'))})`}>
          <path d="M 96 236 L 84 268 L 124 238 Z" fill="#f4f1ea" />
          <rect x={60} y={140} width={190} height={100} rx={30} fill="#f4f1ea" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M 84 ${170 + i * 24} q 18 -10 36 0 t 36 0 t 36 0 t 36 0`} fill="none" stroke="#8b8577" strokeWidth={4} strokeLinecap="round" />
          ))}
          <Cross x={155} y={190} r={70} draw={g('argX')} w={10} />
          <T x={155} y={316} size={28} anchor="middle" color={C.text}>
            not an argument
          </T>
        </g>
      )}
      {ruled > 0.01 && l2in < 1 && (
        <T x={KX0} y={128} size={32} anchor="middle" weight={700} o={ruled * (1 - g('legend'))}>
          a proof = data
        </T>
      )}

      {/* ================= line 1: legend and the eye */}
      {g('legend') > 0.01 && l2in < 1 && (
        <g opacity={g('legend') * (1 - l2in)}>
          <T x={890} y={124} size={32} weight={700}>
            <tspan fill={C.judgeHi}>∧</tspan> = and
          </T>
          <T x={890} y={172} size={32} weight={700}>
            <tspan fill={C.judgeHi}>→</tspan> = if … then
          </T>
        </g>
      )}
      <Eye x={940} y={360} o={g('eye')} />
      {g('eye') > 0.01 && (
        <T x={940} y={430} size={24} anchor="middle" color={C.muted} o={g('eye')}>
          obvious to you
        </T>
      )}

      {/* ================= line 2: the five moves */}
      {demoO > 0.01 && (
        <g opacity={demoO}>
          {/* names on the right */}
          <T x={890} y={124} size={28} color={C.muted} o={clamp01(g('mv') * 1e4)}>
            a toy logic: 5 moves
          </T>
          {MOVES.map((m, i) => (
            <T key={m} x={890} y={180 + i * 50} size={32} weight={700} color={C.kernelHi} o={clamp01(g('mv') - i)}>
              {m}
            </T>
          ))}
          {/* the demo: A ∧ B, split, joined swapped, wrapped */}
          {d1 > 0.01 && d2 < 1 && <Tile x={560} y={DEMO_Y} w={150} h={58} text="A ∧ B" size={32} fill="#26303e" ink="#f1f5f9" s={popS(d1)} o={1 - d2} />}
          {d2 > 0.01 && (
            <g>
              <Tile x={lerp(lerp(560, 450, d2), 600, d3)} y={DEMO_Y - 50 * bump(d3)} w={64} h={58} text="A" size={32} fill="#26303e" ink="#f1f5f9" o={1 - seg(d3, 0.85, 1)} />
              <Tile x={lerp(lerp(560, 670, d2), 520, d3)} y={DEMO_Y + 50 * bump(d3)} w={64} h={58} text="B" size={32} fill="#26303e" ink="#f1f5f9" o={1 - seg(d3, 0.85, 1)} />
            </g>
          )}
          {d3 > 0.85 && <Tile x={lerp(560, 650, d4)} y={DEMO_Y} w={150} h={58} text="B ∧ A" size={32} fill="#26303e" ink="#f1f5f9" />}
          {d4 > 0.01 && (
            <g>
              <Tile x={lerp(TAB_TILE.x, 430, d4)} y={lerp(TAB_TILE.y, DEMO_Y, d4)} w={150} h={58} text="A ∧ B" size={32} fill="#26303e" ink="#f1f5f9" />
              <T x={538} y={DEMO_Y + 12} size={40} anchor="middle" color={C.judgeHi} weight={800} o={seg(d4, 0.6, 1)}>
                →
              </T>
            </g>
          )}
          {d1tab > 0.01 && d4 <= 0 && <Tile x={lerp(560, TAB_TILE.x, d1tab)} y={lerp(DEMO_Y, TAB_TILE.y, d1tab)} w={150} h={58} text="A ∧ B" size={32} fill="#26303e" ink="#f1f5f9" />}
        </g>
      )}

      {/* ================= the tab */}
      {tabO > 0.01 && (
        <g opacity={tabO * (1 - away)}>
          <rect x={TAB.x} y={TAB.y} width={TAB.w} height={TAB.h} rx={14} fill="#111a26" stroke={tabGlow > 0.01 ? C.passHi : '#64748b'} strokeWidth={2.5 + 2 * tabGlow} />
          {tabGlow > 0.01 && <rect x={TAB.x - 8} y={TAB.y - 8} width={TAB.w + 16} height={TAB.h + 16} rx={20} fill={C.pass} opacity={0.15 * tabGlow} />}
          <T x={TAB.x + TAB.w / 2} y={TAB.y - 16} size={32} anchor="middle" weight={750} color={tabGlow > 0.5 ? C.passHi : C.text}>
            {tabGlow > 0.5 ? 'tab: empty' : 'tab'}
          </T>
          <T x={TAB.x + TAB.w / 2} y={TAB.y + TAB.h + 32} size={22} anchor="middle" color={C.muted} o={1 - tabGlow}>
            assumptions
          </T>
          <T x={TAB.x + TAB.w / 2} y={TAB.y + TAB.h + 58} size={22} anchor="middle" color={C.muted} o={1 - tabGlow}>
            still open
          </T>
          {tabHas && (
            <Tile x={tab3 < 1 ? lerp(TXT_X + 90, TAB_TILE.x, smooth(tab3)) : TAB_TILE.x} y={tab3 < 1 ? lerp(RY[0], TAB_TILE.y, smooth(tab3)) : TAB_TILE.y} w={150} h={58} text="A ∧ B" size={32} fill="#26303e" ink="#f1f5f9" o={tab3 > 1 ? 2 - tab3 : 1} />
          )}
        </g>
      )}

      {/* ================= line 4: the comparison */}
      {g('noRead') > 0.01 && g('noRead') < 2 && (
        <Eye x={1060} y={150} o={Math.min(1, g('noRead')) * (2 - Math.max(1, g('noRead')))} struck={seg(g('noRead'), 0.3, 1)} />
      )}
      {g('cmpS') > 0.01 && g('cmpOut') < 1 && (
        <g opacity={1 - g('cmpOut')}>
          {(() => {
            const join = smooth(g('cmpJoin'));
            const yS = lerp(262, 280, join);
            const yR = lerp(362, 338, join);
            const x0 = 960;
            const cS = smooth(g('cmpS'));
            const nR = Math.floor(g('cmpR') * (ROW2_GOT.length + 0.999));
            const lit = g('sym') * ROW2_STATED.length;
            return (
              <g>
                <T x={x0 - 34} y={yS + 9} size={24} anchor="end" color={C.muted}>
                  stated
                </T>
                <g transform={`translate(${lerp(TXT_X - x0, 0, cS)} ${lerp(RY[1] - yS, 0, cS)})`}>
                  <Tokens x={x0} y={yS} toks={ROW2_STATED} ring={(i) => (lit > i ? (ROW2_MATCH[i] ? C.passHi : C.failHi) : undefined)} />
                </g>
                <T x={x0 - 34} y={yR + 9} size={24} anchor="end" color={C.kernelHi} o={g('cmpR') > 0 ? 1 : 0}>
                  rerun
                </T>
                {ROW2_GOT.map((_, i) => (
                  <rect key={i} x={x0 + i * 50 - 22} y={yR - 25} width={44} height={50} rx={9} fill="none" stroke={C.kernelHi} strokeWidth={2} strokeDasharray="5 5" opacity={g('cmpR') > 0 ? 0.7 : 0} />
                ))}
                <Tokens x={x0} y={yR} toks={ROW2_GOT} n={nR} fill="#14423c" ink="#e6fffa" ring={(i) => (lit > i ? (ROW2_MATCH[i] ? C.passHi : C.failHi) : undefined)} />
                {lit >= ROW2_STATED.length - 0.01 && (
                  <T x={x0 + 100} y={yR + 80} size={30} anchor="middle" color={C.passHi} weight={750}>
                    stated = rerun ✓
                  </T>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ================= line 5: counter and turnstile */}
      {cnt > 0.01 && l5o > 0.01 && (
        <g opacity={cnt * l5o}>
          <T x={900} y={300} size={110} weight={800} color={C.passHi}>
            {`${ticks} / 5`}
          </T>
          <T x={904} y={346} size={32} color={C.passHi}>
            {ticks === GOOD_OK && walk >= 5 ? 'match ✓' : 'match'}
          </T>
          <T x={900} y={430} size={26} color={C.text} o={thm}>
            ⊢ = proved,
          </T>
          <T x={900} y={464} size={26} color={C.text} o={thm}>
            assuming nothing
          </T>
        </g>
      )}

      {/* ================= the stamp on the good sheet */}
      {kO > 0.01 && (
        <g>
          <Kernel uid={`${ID}-k`} x={kx * sk + stx} y={(ky + (walk > 0 || k4 > 0 ? 0 : 4 * Math.sin(life * 150))) * sk + sty} s={ks * sk} o={kO} lit={walk > 0 ? 0.6 : g('rules')} slot={C.kernelHi} />
          <T x={KX0} y={232} size={34} anchor="middle" weight={750} color={C.kernelHi} o={kO * (1 - k4) * (1 - walk)}>
            kernel
          </T>
          <T x={KX0} y={266} size={26} anchor="middle" color={C.muted} o={kO * (1 - k4) * (1 - walk)}>
            a small checker
          </T>
        </g>
      )}

      {/* ================= line 6–7: the fake */}
      {g('fake') > 0.01 && (
        <g transform={`translate(${lerp(700, 0, smooth(g('fake')))} 0)`}>
          {(() => {
            const bo = smooth(g('both'));
            // in "both verdicts" the fake slides right
            const fx = lerp(FX, 700, bo);
            const fy = lerp(120, 170, bo);
            const fk = lerp(1, 0.8, bo);
            return (
              <g transform={`translate(${fx} ${fy}) scale(${fk})`} opacity={(1 - l8) * clamp01(g('fake') * 2)}>
                <Paper x={0} y={0} w={540} h={184} rule={0} frame={g('rej') > 0.01 ? C.fail : undefined} frameW={8 * g('rej')} />
                <T x={34} y={70} size={28} color={C.inkSoft} weight={700} anchor="middle">
                  1
                </T>
                <g opacity={g('fakeTxt')}>
                  <T x={60} y={69} size={26} color={C.inkSoft} weight={650}>
                    {NAME.andI}
                  </T>
                  <T x={176} y={70} size={29} color={C.ink} weight={700} mono>
                    {fmtJ(FAKE[0].stated)}
                  </T>
                </g>
                <circle cx={FSLOT - FX} cy={fakeRowY - 120} r={20} fill="none" stroke={C.inkSoft} strokeWidth={2} />
                {g('rej') > 0.01 && !FAKE_OK && <Cross x={FSLOT - FX} y={fakeRowY - 120} r={26} draw={1} o={g('rej')} />}
                {g('rej') > 0.01 && (
                  <g transform={`translate(270 136) rotate(-5) scale(${0.6 + 0.4 * popS(g('rej'))})`} opacity={g('rej')}>
                    <rect x={-170} y={-46} width={340} height={82} rx={12} fill="none" stroke={C.fail} strokeWidth={6} />
                    <T x={0} y={18} size={54} anchor="middle" color={C.failHi} weight={900} ls={3}>
                      REJECTED
                    </T>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}
      {/* stated vs rerun for the fake */}
      {g('rer6') > 0.01 && g('cmp7out') < 1 && (
        <g opacity={(1 - g('cmp7out')) * g('rer6')}>
          <T x={470} y={360} size={24} anchor="end" color={C.muted}>
            stated
          </T>
          <Tokens x={510} y={352} toks={FAKE_STATED} ring={(i) => (g('gap6') > 0.01 ? (i >= 0 ? C.failHi : undefined) : undefined)} />
          <T x={470} y={442} size={24} anchor="end" color={C.kernelHi}>
            rerun
          </T>
          {FAKE_STATED.map((_, i) => (
            <rect key={i} x={510 + i * 50 - 22} y={409} width={44} height={50} rx={9} fill="none" stroke={C.failHi} strokeWidth={2} strokeDasharray="5 5" opacity={0.6 * (1 - g('gap6'))} />
          ))}
          <g opacity={g('gap6')}>
            <rect x={486} y={409} width={FAKE_STATED.length * 50 - 2} height={50} rx={10} fill={C.fail} opacity={0.18} stroke={C.failHi} strokeWidth={2.5} />
            <T x={486 + (FAKE_STATED.length * 50) / 2} y={444} size={26} anchor="middle" color={C.failHi} weight={700}>
              {FAKE_ERR}
            </T>
          </g>
        </g>
      )}
      {/* the language model's confidence */}
      {g('lm') > 0.01 && g('l7clear') < 1 && (
        <g opacity={g('lm') * (1 - g('l7clear'))}>
          <Hand uid={`${ID}-h6`} x={lerp(1380, 1110, smooth(g('lm')))} y={330} s={0.9} flip grey={g('mute')} />
          <g opacity={1 - 0.6 * g('mute')}>
            <rect x={960} y={196} width={250} height={74} rx={30} fill={g('mute') > 0.5 ? '#64748b' : '#f4f1ea'} />
            <path d="M 1150 266 L 1176 300 L 1130 266 Z" fill={g('mute') > 0.5 ? '#64748b' : '#f4f1ea'} />
            <T x={1085} y={244} size={32} anchor="middle" color={C.ink} weight={750} o={1 - g('mute')}>
              certainly!
            </T>
          </g>
          <T x={1110} y={402} size={28} anchor="middle" color={C.propHi} weight={700}>
            language model
          </T>
        </g>
      )}
      {/* the stamp on the fake */}
      {k2o > 0.01 && <Kernel uid={`${ID}-k2`} x={k2x} y={k2y} s={0.5} o={k2o} lit={g('rer6')} slot={g('rej') > 0 ? C.failHi : C.kernelHi} />}
      {/* a compiler rejects a syntax error */}
      {g('syntax') > 0.01 && g('l7clear') < 1 && (
        <g opacity={g('syntax') * (1 - g('l7clear'))}>
          <T x={540} y={360} size={40} mono weight={700} color={C.text}>
            retrun x;
          </T>
          <path d={`M 542 374 ${Array.from({ length: 10 }, (_, i) => `q 7 ${i % 2 ? 8 : -8} 14 0`).join(' ')}`} fill="none" stroke={C.failHi} strokeWidth={3.5} />
          <T x={540} y={414} size={24} color={C.failHi}>
            syntax error
          </T>
        </g>
      )}
      {g('score') > 0.01 && g('l7clear') < 1 && (
        <g opacity={g('score') * (1 - g('l7clear'))}>
          <T x={890} y={398} size={84} weight={800} color={C.failHi} anchor="middle">
            0 / 1
          </T>
          <T x={890} y={440} size={26} anchor="middle" color={C.failHi}>
            no partial credit
          </T>
        </g>
      )}
      {/* both verdicts */}
      {both > 0.01 && l8 < 1 && (
        <g opacity={both * (1 - l8)}>
          <T x={150 + (SW * 0.56) / 2} y={410} size={32} anchor="middle" color={C.passHi} weight={750}>
            {`5-line proof ${GOOD_OK === 5 ? '✓' : '✗'}`}
          </T>
          <T x={700 + 216} y={360} size={32} anchor="middle" color={C.failHi} weight={750}>
            {`1-line fake ${FAKE_OK ? '✓' : '✗'}`}
          </T>
        </g>
      )}

      {/* ================= line 8: what you trusted */}
      {g8o > 0.01 && (
        <g opacity={g8o}>
          {/* real proof assistants: the same shape, much bigger */}
          {scale8 > 0.01 && (
            <g opacity={scale8}>
              <rect x={120} y={84} width={1040} height={410} rx={26} fill="#0f2421" stroke={C.kernelHi} strokeWidth={3} />
              <Glow x={640} y={300} r={420} color={C.kernel} o={0.4} />
              {BIG_CODE.map((b, i) => (
                <rect key={i} x={b.x} y={b.y} width={b.w} height={4} rx={2} fill={C.kernelHi} opacity={0.22 * seg(scale8, (i % 9) / 12, (i % 9) / 12 + 0.3)} />
              ))}
              <T x={640} y={136} size={34} anchor="middle" weight={750} color={C.kernelHi}>
                real proof assistants: same shape, bigger
              </T>
            </g>
          )}
          <g transform={`translate(${gtx} ${gty}) translate(${gcx} ${gcy}) scale(${gk}) translate(${-gcx} ${-gcy})`}>
            <rect x={180} y={96} width={800} height={398} rx={24} fill="#0c1a1c" stroke={C.kernelHi} strokeWidth={3 / Math.max(gk, 0.5)} opacity={l8} />
            <T x={206} y={140} size={30} weight={750} color={C.kernelHi} o={1 - scale8}>
              trusted
            </T>
            <Kernel uid={`${ID}-k8`} x={310} y={470} s={1.0} lit={0.5} />
            <Tile x={310} y={206} w={230} h={58} text="A ∧ B → B ∧ A" size={28} fill="#26303e" ink="#f1f5f9" s={popS(g('thmTile'))} o={g('thmTile') * (1 - scale8)} />
            <T x={310} y={258} size={24} anchor="middle" color={C.muted} o={g('thmTile') * (1 - scale8)}>
              your theorem
            </T>
            {CODE.map((w, i) => {
              const u = seg(bars, i / 60, i / 60 + 0.15);
              const block = CODE_BLOCKS.findIndex((b, k) => i >= b.at && (k === CODE_BLOCKS.length - 1 || i < CODE_BLOCKS[k + 1].at));
              const indent = CODE_BLOCKS.some((b) => b.at === i) ? 0 : 18;
              return <rect key={i} x={460 + indent} y={130 + i * 7} width={(240 - indent) * w * u} height={4.5} rx={2} fill={block % 2 ? '#5eead4' : '#99f6e4'} opacity={0.85} />;
            })}
            {CODE_BLOCKS.map((b) => (
              <T key={b.name} x={730} y={137 + b.at * 7 + 4} size={24} mono color={C.kernelHi} o={seg(bars, b.at / 60 + 0.05, b.at / 60 + 0.25) * (1 - scale8)}>
                {b.name}
              </T>
            ))}
            <path d={`M 446 130 L 436 130 L 436 ${130 + 49 * 7 + 5} L 446 ${130 + 49 * 7 + 5}`} fill="none" stroke={C.text} strokeWidth={3} opacity={seg(bars, 0.3, 0.7)} />
            <T x={730} y={466} size={30} weight={800} color={C.text} o={seg(bars, 0.4, 0.8) * (1 - scale8)}>
              about 50 lines
            </T>
          </g>
          {/* not trusted */}
          {g('untrust') > 0.01 && (
            <g opacity={g('untrust')}>
              <T x={1100} y={130} size={28} anchor="middle" color={C.muted}>
                not trusted
              </T>
              <Magnifier x={1086} y={208} r={28} color="#64748b" />
              <T x={1100} y={290} size={28} anchor="middle" color="#94a3b8" weight={700}>
                proof search
              </T>
              <Person x={1100} y={330} s={0.7} color="#64748b" />
              <T x={1100} y={436} size={28} anchor="middle" color="#94a3b8" weight={700}>
                author
              </T>
              <Cross x={1100} y={228} r={70} draw={g('x1')} w={8} />
              <Cross x={1100} y={370} r={70} draw={g('x2')} w={8} />
            </g>
          )}
        </g>
      )}

      {/* ================= line 9: anyone writes, the kernel decides */}
      {l9 > 0.01 && (
        <g opacity={l9}>
          <T x={70} y={96} size={30} color={C.muted} o={au}>
            anyone can write a proof
          </T>
          {authors.map((a, i) => {
            const icoO = seg(sheets[i], 0, 0.15);
            const grey = greyA;
            return (
              <g key={i} opacity={icoO}>
                {i === 0 && <Person x={130} y={a.y - 48} s={0.8} color={grey > 0.5 ? '#64748b' : '#e2e8f0'} />}
                {i === 1 && <Magnifier x={122} y={a.y - 8} r={30} color={grey > 0.5 ? '#64748b' : '#e2e8f0'} />}
                {i === 2 && <Hand uid={`${ID}-h9`} x={150} y={a.y} s={0.62} grey={grey} />}
                <T x={200} y={a.y + 10} size={30} weight={700} color={grey > 0.5 ? '#64748b' : i === 2 ? C.propHi : C.text}>
                  {a.name}
                </T>
              </g>
            );
          })}
          {sheets.map((u, i) => {
            if (u <= 0) return null;
            const a = authors[i];
            const fly = smooth(seg(u, 0, 0.55));
            const out = smooth(seg(u, 0.8, 1));
            const x = lerp(lerp(440, K9.x - 50, fly), 1100, out);
            const y = lerp(lerp(a.y - 30, K9.y - 30, fly), 150 + i * 46, out);
            const sc = lerp(0.5, 0.4, out);
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
                <Paper x={0} y={0} w={200} h={150} rule={30} top={30} />
                {u > 0.7 && <Seal x={140} y={90} r={44} ok />}
              </g>
            );
          })}
          <Glow x={K9.x} y={K9.y - 120} r={260} color={C.kernel} o={g('decide') * (0.75 + 0.25 * Math.sin(life * 146 * 1.5))} />
          <Kernel uid={`${ID}-k9`} x={K9.x} y={K9.y - 40 + 50 * press9 + (press9 > 0 ? 0 : 4 * Math.sin(life * 150))} s={KS9} lit={Math.max(g('decide'), press9)} slot={press9 > 0 ? C.passHi : C.kernelHi} />
          <T x={K9.x - 132} y={K9.y - 130} size={36} anchor="end" weight={750} color={C.kernelHi}>
            kernel
          </T>
          <T x={K9.x} y={K9.y + 50} size={36} anchor="middle" weight={750} o={g('decide')}>
            the kernel decides
          </T>
          <T x={1230} y={92} size={30} anchor="end" color={C.text} o={g('next')}>
            next: propose, then check
          </T>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
