// Agentic World Models, chapter 3: one big terminal window reads off Echo's results, then splits into two domains —
// forth lang, where world modelling helps, and deepdive, where memorizing makes it hurt.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { SceneState } from '../../core';
import {
  AMBER_LIT,
  BAD,
  CastDefs,
  DIM,
  GLOW,
  GOOD,
  INK,
  Label,
  Mark,
  REWARD,
  SOFT,
  TEAL,
  TEAL_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  ui,
  vis,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'agentic-world-models-3';

type Rect = { x: number; y: number; w: number; h: number };
const TAB: Rect = { x: 220, y: 250, w: 330, h: 100 };
const WIDE: Rect = { x: 120, y: 100, w: 1040, h: 400 };
const HALF_L: Rect = { x: 70, y: 110, w: 560, h: 380 };
const HALF_R: Rect = { x: 650, y: 110, w: 560, h: 380 };
const TILE: Rect = { x: 540, y: 200, w: 200, h: 130 };
const PANEL_L: Rect = { x: 70, y: 110, w: 550, h: 380 };
const PANEL_R: Rect = { x: 660, y: 110, w: 550, h: 380 };
const TBAR = 48;

// made-up terminal session
const TERM = [
  { s: '$ pytest tests/config_loader.py', cmd: true },
  { s: '3 failed, 12 passed', cmd: false },
  { s: '$ sed -i s/prot:/proto:/ config.yml', cmd: true },
  { s: 'edited config.yml', cmd: false },
  { s: '$ ./scripts/build.sh', cmd: true },
  { s: 'build succeeded', cmd: false },
  { s: '$ curl -sf localhost:8080/health', cmd: true },
  { s: '200 OK', cmd: false },
];
const TOTAL_CHARS = TERM.reduce((a, l) => a + (l.cmd ? l.s.length : 1), 0);

// Terminal-Bench 2.0 pass@1 (%)
const PASS = [
  { model: '8B', rl: 2.7, echo: 5.17, rlS: '2.70%', echoS: '5.17%' },
  { model: '14B', rl: 5.17, echo: 10.79, rlS: '5.17%', echoS: '10.79%' },
];
const PX_PER_PCT = 22;
const PASS_BASE = 430;

// the race (a sketch): plain RL reaches its best at the end; Echo reaches it 1/1.9 of the way
const K = 3;
const plainY = (x: number) => (1 - Math.exp(-K * x)) / (1 - Math.exp(-K));
const XE = 1 / 1.9;
const ECHO_A = 1 / (1 - Math.exp(-K * XE));
const echoY = (x: number) => ECHO_A * (1 - Math.exp(-K * x));

const FACTS = [
  { q: "Vira's capital", a: 'Ostmark' },
  { q: "Oren's river", a: 'Lune' },
  { q: "Sela's founder", a: 'Ada Pell' },
];

const rnd = mulberry32(31);
const DUST = Array.from({ length: 30 }, () => ({ x: rnd() * 1280, y: rnd() * 720, r: 0.8 + rnd() * 1.5, v: 3 + rnd() * 7 }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const rectI = (a: Rect, b: Rect) => (u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // the main window: a tab that opens into the terminal, later a tile, later wide again
  const main = tl.channel<Rect>('main', TAB, rectI);
  tl.tween(main, WIDE, { at: voice.on(0, 'The first'), dur: 1.2, ease: ease.move });
  tl.tween(main, HALF_L, { at: voice.on(5, 'another') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(main, TILE, { at: voice.on(6, 'Pull back'), dur: 1.2, ease: ease.move });
  tl.tween(main, { x: 560, y: 60, w: 160, h: 90 }, { at: voice.on(7, 'forth lang'), dur: 0.8, ease: ease.move });
  const mainO = tl.channel('mainO', 0);
  tl.tween(mainO, 1, { at: 0, dur: 0.4, ease: ease.enter });
  tl.tween(mainO, 0, { at: voice.on(7, 'forth lang'), dur: 0.7, ease: ease.move });
  const tab2 = tl.channel('tab2', 0);
  tl.tween(tab2, 1, { at: 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tab2, 2, { at: voice.on(0, 'The first'), dur: 1.0, ease: ease.move });
  tl.tween(tab2, 3, { at: voice.on(6, 'second paper'), dur: 0.8, ease: ease.move });
  tl.tween(tab2, 4, { at: voice.on(7, 'forth lang'), dur: 0.6, ease: ease.move });

  // L0–L1 terminal session
  const typed = tl.channel('typed', 0);
  tl.tween(typed, TOTAL_CHARS, { at: voice.on(0, 'typing'), dur: 5.0, ease: ease.linear });
  const term = tl.channel('term', 1);
  tl.tween(term, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  const echoName = vis(tl, 'echoName', voice.on(1, 'called Echo'), voice.on(6, 'Pull back'), 0.5, 0.5);
  const rlMark = vis(tl, 'rlMark', voice.on(1, 'Action'), voice.at(2), 0.6, 0.5);
  const supMark = vis(tl, 'supMark', voice.on(1, 'every terminal'), voice.at(2), 0.6, 0.5);
  const tbName = vis(tl, 'tbName', voice.on(1, 'Terminal Bench'), voice.on(6, 'Pull back'), 0.5, 0.5);
  const example = vis(tl, 'example', voice.on(0, 'typing'), voice.at(2), 0.5, 0.5);

  // L2 pass rate bars
  const rlBars = tl.channel('rlBars', 0);
  tl.tween(rlBars, 1, { at: voice.on(2, 'payoff'), dur: 0.8, ease: ease.move });
  const echoBars = tl.channel('echoBars', 0);
  tl.tween(echoBars, 1, { at: voice.on(2, 'Echo'), dur: 1.0, ease: ease.move });
  const ghost2 = tl.channel('ghost2', 0);
  tl.tween(ghost2, 1, { at: voice.on(2, 'doubled'), dur: 0.8, ease: ease.move });
  const bars = tl.channel('bars', 1);
  tl.tween(bars, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // L3 the race
  const race = tl.channel('race', 0);
  tl.tween(race, 1, { at: voice.on(3, 'learns'), dur: 3.2, ease: ease.linear });
  const ceil = tl.channel('ceil', 0);
  tl.tween(ceil, 1, { at: voice.on(3, 'eight billion'), dur: 0.9, ease: ease.draw });
  const cross = vis(tl, 'cross', voice.on(3, 'ceiling'), undefined, 0.5);
  const brace = tl.channel('brace', 0);
  tl.tween(brace, 1, { at: voice.on(3, 'one and a half'), dur: 0.8, ease: ease.draw });
  const raceO = tl.channel('raceO', 1);
  tl.tween(raceO, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // L4 timeouts
  const clock = vis(tl, 'clock', voice.on(4, 'ran out'), voice.at(5) - 0.1, 0.6, 0.5);
  const toRL = tl.channel('toRL', 0);
  tl.tween(toRL, 1, { at: voice.on(4, 'nineteen'), dur: 0.9, ease: ease.move });
  const toEcho = tl.channel('toEcho', 0);
  tl.tween(toEcho, 1, { at: voice.on(4, 'nine percent'), dur: 0.9, ease: ease.move });

  // L5 another agent; prediction error
  const agent = tl.channel('agent', 0);
  tl.tween(agent, 1, { at: voice.on(5, 'another'), dur: 1.0, ease: ease.move });
  tl.tween(agent, 2, { at: voice.on(6, 'Pull back'), dur: 0.9, ease: ease.move });
  const err = tl.channel('err', 0);
  tl.tween(err, 1, { at: voice.on(5, 'predicts'), dur: 0.8, ease: ease.move });
  const errEcho = tl.channel('errEcho', 0);
  tl.tween(errEcho, 1, { at: voice.on(5, 'better'), dur: 0.9, ease: ease.move });
  const never = vis(tl, 'never', voice.on(5, 'never'), voice.on(6, 'Pull back'), 0.5, 0.5);
  const errO = tl.channel('errO', 1);
  tl.tween(errO, 0, { at: voice.on(6, 'Pull back'), dur: 0.5, ease: ease.move });

  // L6–L8 the second paper: two domains
  const left = tl.channel<Rect>('left', TILE, rectI);
  const right = tl.channel<Rect>('right', TILE, rectI);
  const lq: Rect = { x: 300, y: 210, w: 180, h: 110 };
  const rq: Rect = { x: 800, y: 210, w: 180, h: 110 };
  tl.tween(left, lq, { at: voice.on(6, 'domains'), dur: 0.9, ease: ease.move });
  tl.tween(right, rq, { at: voice.on(6, 'domains'), dur: 0.9, ease: ease.move });
  const sideO = vis(tl, 'sideO', voice.on(6, 'domains'), undefined, 0.5);
  tl.tween(left, PANEL_L, { at: voice.on(7, 'forth lang'), dur: 1.0, ease: ease.move });
  tl.tween(right, PANEL_R, { at: voice.on(8, 'deepdive'), dur: 1.0, ease: ease.move });
  const forthName = vis(tl, 'forthName', voice.on(7, 'forth lang'), voice.at(13), 0.5, 0.4);
  const deepName = vis(tl, 'deepName', voice.on(8, 'deepdive'), voice.at(13), 0.5, 0.4);

  // L7 forth code
  const code = tl.channel('code', 0);
  tl.tween(code, 1, { at: voice.on(7, 'unfamiliar'), dur: 1.6, ease: ease.linear });
  const run2 = vis(tl, 'run2', voice.on(7, 'deterministic'), undefined, 0.6);
  const codeO = tl.channel('codeO', 1);
  tl.tween(codeO, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });

  // L8 deepdive facts
  const search = vis(tl, 'search', voice.on(8, 'retrieval'), undefined, 0.5);
  const facts = tl.channel('facts', 0);
  tl.tween(facts, 1, { at: voice.on(8, 'heavy'), dur: 1.4, ease: ease.linear });
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(8, 'closer'), dur: 1.0, ease: ease.move });
  const factsO = tl.channel('factsO', 1);
  tl.tween(factsO, 0, { at: voice.at(11), dur: 0.6, ease: ease.move });
  const factWords = tl.channel('factWords', 1);
  tl.tween(factWords, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });

  // L9 forth chart: code only ≈ everything
  const fAxis = vis(tl, 'fAxis', voice.on(9, 'training') - 0.2, voice.at(13), 0.6, 0.4);
  const lineCode = tl.channel('lineCode', 0);
  tl.tween(lineCode, 1, { at: voice.on(9, 'only on code'), dur: 1.4, ease: ease.draw });
  const lineAll = tl.channel('lineAll', 0);
  tl.tween(lineAll, 1, { at: voice.on(9, 'every observation'), dur: 1.4, ease: ease.draw });
  const ahead = vis(tl, 'ahead', voice.on(9, 'came out'), voice.at(10), 0.5, 0.5);
  const pairO = tl.channel('pairO', 1);
  tl.tween(pairO, 0, { at: voice.at(10), dur: 0.5, ease: ease.move });

  // L10 the drop at step 500
  const runLine = tl.channel('runLine', 0);
  tl.tween(runLine, 0.5, { at: voice.on(10, 'held-out'), dur: 1.0, ease: ease.draw });
  tl.tween(runLine, 1, { at: voice.on(10, 'dropped'), dur: 1.2, ease: ease.linear });
  const m500 = vis(tl, 'm500', voice.on(10, 'five hundred'), voice.at(13), 0.5, 0.4);
  const qOver = vis(tl, 'qOver', voice.on(10, 'overfitting'), voice.at(11), 0.5, 0.4);
  const qCrash = vis(tl, 'qCrash', voice.on(10, 'random crash'), voice.at(11), 0.5, 0.4);
  const evalDef = vis(tl, 'evalDef', voice.on(10, 'eval'), voice.at(11), 0.5, 0.4);
  const evalName = vis(tl, 'evalName', voice.on(10, 'held-out'), undefined, 0.5);
  const tenEp = vis(tl, 'tenEp', voice.at(11) + 0.2, voice.at(13), 0.5, 0.4);

  // L11–L12 deepdive chart
  const dAxis = vis(tl, 'dAxis', voice.at(11) + 0.3, voice.at(13), 0.6, 0.4);
  const dLine = tl.channel('dLine', 0);
  tl.tween(dLine, 0.42, { at: voice.at(11) + 0.4, dur: 1.2, ease: ease.draw });
  tl.tween(dLine, 1, { at: voice.on(11, 'one epoch'), dur: 1.3, ease: ease.linear });
  const m1 = vis(tl, 'm1', voice.on(11, 'one epoch'), voice.at(13), 0.5, 0.4);
  const epDef = vis(tl, 'epDef', voice.on(11, 'epoch'), voice.at(12) + 0.4, 0.5, 0.4);
  const helps1 = vis(tl, 'helps1', voice.on(12, 'help'), voice.at(13), 0.6, 0.4);
  const hurts = vis(tl, 'hurts', voice.on(12, 'actively'), voice.at(13), 0.6, 0.4);

  // L13 tokens per trajectory
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.at(13), dur: 1.0, ease: ease.move });
  tl.tween(merge, 0, { at: voice.at(14), dur: 1.0, ease: ease.move });
  const tokRL = tl.channel('tokRL', 0);
  tl.tween(tokRL, 1, { at: voice.on(13, 'trained'), dur: 0.8, ease: ease.move });
  const tokEcho = tl.channel('tokEcho', 0);
  tl.tween(tokEcho, 1, { at: voice.on(13, 'fewer'), dur: 1.0, ease: ease.move });
  const longer = vis(tl, 'longer', voice.on(13, 'code-only'), voice.at(14), 0.5, 0.4);
  const tokO = tl.channel('tokO', 1);
  tl.tween(tokO, 0, { at: voice.at(14), dur: 0.4, ease: ease.move });
  const finalNames = vis(tl, 'finalNames', voice.at(14) + 0.5, undefined, 0.6);

  // L14 verdict
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(14, 'clearly'), dur: 0.9, ease: ease.pop });
  const upLabel = vis(tl, 'upLabel', voice.on(14, 'complex'), undefined, 0.5);
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(14, 'can hurt'), dur: 0.9, ease: ease.pop });
  const downLabel = vis(tl, 'downLabel', voice.on(14, 'memorizing'), undefined, 0.5);

  return {
    tl,
    main,
    left,
    right,
    ch: {
      life, mainO, tab2, typed, term, echoName, rlMark, supMark, tbName, example, rlBars, echoBars, ghost2, bars, race,
      ceil, cross, brace, raceO, clock, toRL, toEcho, agent, err, errEcho, never, errO, sideO, forthName, deepName, code,
      run2, codeO, search, facts, pile, factsO, factWords, fAxis, lineCode, lineAll, ahead, pairO, runLine, m500, qOver, qCrash,
      evalDef, evalName, tenEp, dAxis, dLine, m1, epDef, helps1, hurts, merge, tokRL, tokEcho, longer, tokO, finalNames, up, upLabel,
      down, downLabel,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** A big terminal window: title bar with dots, a dark teal body. */
function Win({ r, o, glow = 0, children }: { r: Rect; o: number; glow?: number; children?: ReactNode }) {
  if (o <= 0.01) return null;
  const bar = Math.min(TBAR, r.h * 0.3);
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={r.x - 14} y={r.y - 14} width={r.w + 28} height={r.h + 28} rx={30} fill="none" stroke={TEAL_LIT} strokeWidth={10} opacity={0.12 * glow} />}
      <rect x={r.x} y={r.y + 10} width={r.w} height={r.h} rx={18} fill="#000" opacity={0.4} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} fill={`url(#${UID}-teal)`} />
      <path d={`M${r.x} ${r.y + bar} V${r.y + 18} Q${r.x} ${r.y} ${r.x + 18} ${r.y} H${r.x + r.w - 18} Q${r.x + r.w} ${r.y} ${r.x + r.w} ${r.y + 18} V${r.y + bar} Z`} fill={TEAL} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={r.x + 20 + i * 18} cy={r.y + bar / 2} r={5.5} fill="#0b2e2a" />
      ))}
      <rect x={r.x + 1} y={r.y + 1} width={r.w - 2} height={r.h - 2} rx={18} fill="none" stroke={TEAL_LIT} strokeWidth={2} opacity={0.8} />
      {children}
    </g>
  );
}

/** Title text in a window's bar. */
function BarText({ r, text, o, side = 'left', color = '#06231f', size = 28 }: { r: Rect; text: string; o: number; side?: 'left' | 'right' | 'center'; color?: string; size?: number }) {
  if (o <= 0.01) return null;
  const bar = Math.min(TBAR, r.h * 0.3);
  const x = side === 'left' ? r.x + 82 : side === 'right' ? r.x + r.w - 20 : r.x + r.w / 2;
  return (
    <text x={x} y={r.y + bar / 2 + size * 0.35} fontSize={size} fontWeight={800} fontFamily={ui} fill={color} textAnchor={side === 'left' ? 'start' : side === 'right' ? 'end' : 'middle'} opacity={o}>
      {text}
    </text>
  );
}

function Arrow({ x, y, len, dir, color, o }: { x: number; y: number; len: number; dir: 1 | -1; color: string; o: number }) {
  if (o <= 0.01) return null;
  const tip = y - dir * len;
  const hw = 46;
  return (
    <g opacity={o}>
      <rect x={x - 18} y={Math.min(y, tip + dir * 50)} width={36} height={Math.abs(len - 50)} rx={8} fill={color} />
      <path d={`M${x - hw} ${tip + dir * 56} L${x} ${tip} L${x + hw} ${tip + dir * 56} Z`} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]) as number;
  const t = v.life;
  const M = s.get(scene.main);
  const L = s.get(scene.left);
  const R = s.get(scene.right);

  // L13 merges the two panels into one wide window and back
  const mg = ease.move(v.merge);
  const Lm: Rect = { x: lerp(L.x, WIDE.x, mg), y: lerp(L.y, WIDE.y, mg), w: lerp(L.w, WIDE.w, mg), h: lerp(L.h, WIDE.h, mg) };
  const Rm: Rect = { x: lerp(R.x, WIDE.x, mg), y: lerp(R.y, WIDE.y, mg), w: lerp(R.w, WIDE.w, mg), h: lerp(R.h, WIDE.h, mg) };

  // --- terminal text ------------------------------------------------------------------------------------------------
  let left = v.typed;
  const termLines = TERM.map((ln) => {
    const need = ln.cmd ? ln.s.length : 1;
    const shown = Math.max(0, Math.min(need, left));
    left -= need;
    return { ...ln, txt: ln.cmd ? ln.s.slice(0, Math.floor(shown)) : shown >= 1 ? ln.s : '', done: shown >= need };
  });
  const cursorLine = termLines.findIndex((l) => !l.done);
  const blink = Math.sin(t * 6) > 0 ? 1 : 0.15;

  // --- race chart geometry --------------------------------------------------------------------------------------------
  const RX0 = 210;
  const RX1 = 1060;
  const RYB = 440;
  const CEIL = 180;
  const rx = (x: number) => lerp(RX0, RX1, x);
  const ry = (y: number) => RYB - y * CEIL;
  const curve = (f: (x: number) => number, upto: number) => {
    const pts: string[] = [];
    for (let k = 0; k <= 60; k++) {
      const x = (k / 60) * upto;
      pts.push(`${rx(x)},${ry(f(x))}`);
    }
    return pts.join(' ');
  };

  // --- forth / deepdive chart geometry --------------------------------------------------------------------------------
  const cx0 = PANEL_L.x + 50;
  const cx1 = PANEL_L.x + PANEL_L.w - 40;
  const cyB = PANEL_L.y + PANEL_L.h - 70;
  const cyT = PANEL_L.y + TBAR + 70;
  const fx = (st: number) => lerp(cx0, cx1, st / 1000);
  const fy = (y: number) => lerp(cyB, cyT, y);
  const fLine = (f: (u: number) => number, upto: number, x0 = cx0, x1 = cx1) => {
    const pts: string[] = [];
    for (let k = 0; k <= 70; k++) {
      const u = (k / 70) * upto;
      pts.push(`${lerp(x0, x1, u)},${fy(f(u))}`);
    }
    return pts.join(' ');
  };
  const codeF = (u: number) => 0.78 * (1 - Math.exp(-3.4 * u)) + 0.03 * Math.sin(u * 9) * u;
  const allF = (u: number) => 0.75 * (1 - Math.exp(-3.2 * u)) + 0.02 * Math.sin(u * 7 + 1) * u;
  const runF = (u: number) => (u < 0.5 ? 0.8 * (1 - Math.exp(-5 * u)) : 0.8 * (1 - Math.exp(-2.5)) - 0.55 * smooth((u - 0.5) / 0.12) + 0.02 * Math.sin(u * 30));
  const dx0 = PANEL_R.x + 50;
  const dx1 = PANEL_R.x + PANEL_R.w - 40;
  const EP1 = 1 / 3.2; // where one epoch sits on the deepdive axis
  const dF = (u: number) => (u < EP1 ? 0.72 * Math.sin((u / EP1) * Math.PI * 0.5) : 0.72 - 0.5 * smooth((u - EP1) / 0.55));

  // --- token bars (L13) -----------------------------------------------------------------------------------------------
  const PXK = 11.5;
  const tbX = 330;

  const tabO = v.tab2 <= 1 ? v.tab2 : 1;
  const tabPos = v.tab2 <= 1 ? { x: 690, y: 250, w: 380, h: 100, lit: 0.5 } : v.tab2 <= 2 ? { x: lerp(690, 860, v.tab2 - 1), y: lerp(250, 40, v.tab2 - 1), w: lerp(380, 350, v.tab2 - 1), h: lerp(100, 46, v.tab2 - 1), lit: 0.5 } : { x: lerp(860, 445, clamp01(v.tab2 - 2)), y: 40, w: 390, h: 46, lit: lerp(0.5, 1, clamp01(v.tab2 - 2)) };
  const tabFade = v.tab2 > 3 ? 1 - clamp01(v.tab2 - 3) : 1;

  return (
    <g>
      <CastDefs uid={UID} />
      {DUST.map((d, k) => (
        <circle key={k} cx={d.x} cy={(((d.y - t * d.v) % 720) + 720) % 720} r={d.r} fill={SOFT} opacity={0.12} />
      ))}

      {/* the second paper's tab */}
      {tabO * tabFade > 0.01 && (
        <g opacity={tabO * tabFade}>
          <rect x={tabPos.x} y={tabPos.y} width={tabPos.w} height={tabPos.h} rx={12} fill="#141a26" stroke={mix('#4a5568', '#e2e8f0', tabPos.lit)} strokeWidth={2} />
          <text x={tabPos.x + tabPos.w / 2} y={tabPos.y + tabPos.h / 2 + 8} textAnchor="middle" fontSize={22} fontWeight={700} fill={mix('#7d889b', '#f1f5f9', tabPos.lit)}>
            True Agents Model the World
          </text>
        </g>
      )}

      {/* ---------------- the main window ---------------- */}
      <Win r={M} o={v.mainO} glow={v.supMark}>
        <text x={M.x + M.w / 2} y={M.y + M.h / 2 + 22} textAnchor="middle" fontSize={34} fontWeight={800} fill={INK} opacity={(1 - clamp01((M.w - TAB.w) / 120)) * (t < 8 ? 1 : 0)}>
          Echo
        </text>
        <BarText r={M} text="Echo" o={v.echoName} size={30} />
        <BarText r={M} text="Terminal-Bench 2.0" o={v.tbName} side="right" />
        <BarText r={M} text="terminal" o={clamp01((HALF_L.w - M.w) / 200) * (M.w < 300 ? 1 : 0)} side="left" size={26} />

        {/* L0–L1: the session */}
        {v.term > 0.01 && M.w > 900 && (
          <g opacity={v.term}>
            {termLines.map((ln, i) => {
              const y = M.y + TBAR + 50 + i * 40;
              if (!ln.txt) return null;
              return (
                <g key={i}>
                  {ln.cmd && v.rlMark > 0.01 && <rect x={M.x + 40} y={y + 8} width={ln.s.length * 14.4 * v.rlMark} height={4} rx={2} fill={AMBER_LIT} />}
                  {!ln.cmd && v.supMark > 0.01 && <rect x={M.x + 32} y={y - 26} width={ln.s.length * 14.4 + 16} height={36} rx={8} fill={GLOW} opacity={0.16 * v.supMark} />}
                  <text x={M.x + 40} y={y} fontSize={24} fontFamily={mono} fontWeight={600} fill={ln.cmd ? '#ffe2a8' : TEAL_LIT}>
                    {ln.txt}
                  </text>
                </g>
              );
            })}
            {cursorLine >= 0 && (
              <rect x={M.x + 40 + termLines[cursorLine].txt.length * 14.4 + 2} y={M.y + TBAR + 50 + cursorLine * 40 - 22} width={13} height={26} fill={TEAL_LIT} opacity={blink} />
            )}
            {v.rlMark > 0.01 && (
              <g opacity={v.rlMark}>
                <rect x={M.x + 640} y={M.y + TBAR + 22} width={72} height={40} rx={20} fill={AMBER_LIT} />
                <text x={M.x + 676} y={M.y + TBAR + 51} textAnchor="middle" fontSize={26} fontWeight={800} fill="#2b1d00">
                  RL
                </text>
              </g>
            )}
            {v.supMark > 0.01 && (
              <g opacity={v.supMark}>
                <rect x={M.x + 640} y={M.y + TBAR + 62} width={170} height={40} rx={20} fill={GLOW} />
                <text x={M.x + 725} y={M.y + TBAR + 91} textAnchor="middle" fontSize={26} fontWeight={800} fill="#062431">
                  supervised
                </text>
              </g>
            )}
            <text x={M.x + M.w - 24} y={M.y + M.h - 22} textAnchor="end" fontSize={22} fill={DIM} opacity={v.example}>
              made-up example commands
            </text>
          </g>
        )}

        <text x={M.x + 40} y={M.y + TBAR + 44} fontSize={26} fontWeight={700} fill={SOFT} opacity={v.rlBars * v.raceO}>
          pass rate
        </text>
        {/* L2: pass rate, plain RL vs Echo */}
        {v.bars > 0.01 && v.rlBars > 0.01 && (
          <g opacity={v.bars}>
            <line x1={M.x + 120} y1={PASS_BASE} x2={M.x + M.w - 120} y2={PASS_BASE} stroke={DIM} strokeWidth={2} />
            {PASS.map((p, k) => {
              const gx = M.x + 250 + k * 400;
              const hRL = p.rl * PX_PER_PCT * v.rlBars;
              const hE = p.echo * PX_PER_PCT * v.echoBars;
              const hG = p.rl * PX_PER_PCT * v.ghost2;
              return (
                <g key={k}>
                  <rect x={gx} y={PASS_BASE - hRL} width={100} height={hRL} rx={6} fill="#7c8aa0" />
                  {v.ghost2 > 0.01 && <rect x={gx + 2} y={PASS_BASE - hRL - hG} width={96} height={hG} rx={6} fill="none" stroke="#c3ccd9" strokeWidth={2.5} strokeDasharray="7 6" />}
                  <rect x={gx + 130} y={PASS_BASE - hE} width={100} height={hE} rx={6} fill={TEAL_LIT} />
                  <rect x={gx + 130} y={PASS_BASE - hE} width={100} height={Math.min(hE, 12)} rx={6} fill="#ffffff" opacity={0.35} />
                  <text x={gx + 50} y={PASS_BASE - hRL + 32} textAnchor="middle" fontSize={24} fontWeight={800} fill="#0e1420" opacity={v.rlBars}>
                    {p.rlS}
                  </text>
                  <Label x={gx + 180} y={PASS_BASE - hE - 12} size={32} color={TEAL_LIT} weight={800} opacity={v.echoBars}>
                    {p.echoS}
                  </Label>
                  <Label x={gx + 50} y={PASS_BASE + 30} size={22} color={SOFT} weight={600} opacity={v.rlBars}>
                    plain RL
                  </Label>
                  <Label x={gx + 180} y={PASS_BASE + 30} size={22} color={TEAL_LIT} weight={600} opacity={v.echoBars}>
                    Echo
                  </Label>
                  <Label x={gx + 115} y={PASS_BASE + 62} size={28} color={INK} weight={800} opacity={v.rlBars}>
                    {p.model}
                  </Label>
                </g>
              );
            })}
          </g>
        )}

        {/* L3: the race (a sketch) */}
        {v.race > 0.01 && v.raceO > 0.01 && (
          <g opacity={v.raceO}>
            <line x1={RX0} y1={RYB} x2={RX1} y2={RYB} stroke={DIM} strokeWidth={2} />
            <line x1={RX0} y1={RYB} x2={RX0} y2={RYB - 230} stroke={DIM} strokeWidth={2} />
            <Label x={RX1} y={RYB + 32} anchor="end" size={22} color={SOFT} weight={500}>
              training steps
            </Label>
            {v.ceil > 0.01 && (
              <g>
                <line x1={RX0} y1={ry(1)} x2={lerp(RX0, RX1, v.ceil)} y2={ry(1)} stroke={SOFT} strokeWidth={2.5} strokeDasharray="10 8" />
                <Label x={RX1 - 10} y={ry(1) + 50} anchor="end" size={24} color={SOFT} opacity={v.ceil}>
                  plain RL's best (8B)
                </Label>
              </g>
            )}
            <polyline points={curve(plainY, v.race)} fill="none" stroke="#9aa6b8" strokeWidth={5} strokeLinecap="round" />
            <polyline points={curve(echoY, v.race)} fill="none" stroke={TEAL_LIT} strokeWidth={6} strokeLinecap="round" />
            <circle cx={rx(v.race)} cy={ry(plainY(v.race))} r={8} fill="#c3ccd9" opacity={v.race < 1 ? 1 : 0} />
            <circle cx={rx(v.race)} cy={ry(echoY(v.race))} r={9} fill={TEAL_LIT} opacity={v.race < 1 ? 1 : 0} />
            <Label x={rx(0.28) - 8} y={ry(echoY(0.28)) - 14} anchor="end" size={26} color={TEAL_LIT} opacity={clamp01(v.race * 4 - 1)}>
              Echo
            </Label>
            <Label x={rx(0.36) + 10} y={ry(plainY(0.36)) + 34} anchor="start" size={26} color="#c3ccd9" opacity={clamp01(v.race * 4 - 1)}>
              plain RL
            </Label>
            {v.cross > 0.01 && (
              <g opacity={v.cross}>
                <circle cx={rx(XE)} cy={ry(1)} r={11} fill="none" stroke={REWARD} strokeWidth={3.5} />
                <circle cx={rx(1)} cy={ry(1)} r={11} fill="none" stroke={REWARD} strokeWidth={3.5} />
              </g>
            )}
            {v.brace > 0.01 && (
              <g>
                <path
                  d={`M${rx(XE)} ${ry(1) - 14} V${ry(1.3)} H${rx(1)} V${ry(1) - 14}`}
                  fill="none"
                  stroke={REWARD}
                  strokeWidth={3}
                  pathLength={1}
                  strokeDasharray={`${v.brace} 1`}
                />
                <Label x={(rx(XE) + rx(1)) / 2} y={ry(1.3) - 14} size={28} color={REWARD} opacity={v.brace}>
                  Echo reaches RL's best 1.5–2.3× sooner
                </Label>
              </g>
            )}
            <text x={RX0 + 16} y={M.y + M.h - 22} textAnchor="start" fontSize={22} fill={DIM}>
              sketch, not the real curves
            </text>
          </g>
        )}

        {/* L4: timeouts */}
        {v.clock > 0.01 && (
          <g opacity={v.clock}>
            <circle cx={M.x + 230} cy={M.y + 230} r={86} fill="#0b2422" stroke={SOFT} strokeWidth={5} />
            {Array.from({ length: 12 }, (_, k) => {
              const a = (k / 12) * Math.PI * 2;
              return <line key={k} x1={M.x + 230 + 70 * Math.cos(a)} y1={M.y + 230 + 70 * Math.sin(a)} x2={M.x + 230 + 78 * Math.cos(a)} y2={M.y + 230 + 78 * Math.sin(a)} stroke={SOFT} strokeWidth={3} />;
            })}
            <line x1={M.x + 230} y1={M.y + 230} x2={M.x + 230 + 60 * Math.sin(t * 2.2)} y2={M.y + 230 - 60 * Math.cos(t * 2.2)} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
            <line x1={M.x + 230} y1={M.y + 230} x2={M.x + 230 + 38 * Math.sin(t * 0.18)} y2={M.y + 230 - 38 * Math.cos(t * 0.18)} stroke={SOFT} strokeWidth={6} strokeLinecap="round" />
            <Label x={M.x + 230} y={M.y + 360} size={30} color={BAD}>
              timed out
            </Label>
            <line x1={M.x + 440} y1={PASS_BASE} x2={M.x + 940} y2={PASS_BASE} stroke={DIM} strokeWidth={2} />
            {[
              { x: M.x + 500, val: 19.8, s: '19.8%', u: v.toRL, name: 'plain RL', col: BAD },
              { x: M.x + 740, val: 9.0, s: '9.0%', u: v.toEcho, name: 'Echo', col: mix(BAD, '#ffd1d9', 0.25) },
            ].map((b) => {
              const h = b.val * 12 * b.u;
              return (
                <g key={b.name} opacity={clamp01(b.u * 3)}>
                  <rect x={b.x} y={PASS_BASE - h} width={130} height={h} rx={6} fill={b.col} opacity={0.9} />
                  <Label x={b.x + 65} y={PASS_BASE - h - 14} size={36} color={b.col} weight={800}>
                    {b.s}
                  </Label>
                  <Label x={b.x + 65} y={PASS_BASE + 34} size={26} color={b.name === 'Echo' ? TEAL_LIT : SOFT}>
                    {b.name}
                  </Label>
                </g>
              );
            })}
          </g>
        )}

        {/* L5: prediction error on a stronger agent's outputs */}
        {v.err > 0.01 && v.errO > 0.01 && M.w > 400 && (
          <g opacity={v.errO}>
            <Label x={M.x + 40} y={M.y + TBAR + 52} anchor="start" size={28} color={INK}>
              prediction error
            </Label>
            {[
              { y: M.y + 190, w: 0.3, s: 'before training: 0.30', u: v.err, col: SOFT },
              { y: M.y + 280, w: 0.23, s: 'after Echo: 0.23', u: v.errEcho, col: TEAL_LIT },
            ].map((b) => (
              <g key={b.s} opacity={clamp01(b.u * 3)}>
                <Label x={M.x + 40} y={b.y} anchor="start" size={26} color={b.col}>
                  {b.s}
                </Label>
                <rect x={M.x + 40} y={b.y + 14} width={b.w * 1500 * b.u} height={34} rx={6} fill={b.col} opacity={0.85} />
              </g>
            ))}
            <Label x={M.x + 40} y={M.y + 350} anchor="start" size={24} color={SOFT} weight={500} opacity={v.errEcho}>
              plain RL barely changes it
            </Label>
          </g>
        )}
      </Win>

      {/* the stronger agent's window */}
      {v.agent > 0.01 && (() => {
        const u = v.agent <= 1 ? ease.move(v.agent) : 1;
        const out = v.agent > 1 ? v.agent - 1 : 0;
        const r: Rect = { x: lerp(1300, HALF_R.x, u) + out * 300, y: HALF_R.y, w: HALF_R.w, h: HALF_R.h };
        return (
          <Win r={r} o={1 - out}>
            <BarText r={r} text="another, stronger agent" o={1} size={26} />
            {Array.from({ length: 6 }, (_, k) => (
              <rect key={k} x={r.x + 40} y={r.y + TBAR + 40 + k * 40} width={(0.35 + 0.55 * (((k * 7) % 10) / 10)) * (r.w - 80)} height={12} rx={6} fill={k % 2 === 0 ? '#ffe2a8' : TEAL_LIT} opacity={0.55} />
            ))}
            <Label x={r.x + r.w / 2} y={r.y + r.h - 36} size={28} color={REWARD} opacity={v.never}>
              never trained on them
            </Label>
            {/* its outputs are what the model tries to predict */}
            {[0, 1, 2].map((k) => {
              const p = (((t * 0.6 + k / 3) % 1) + 1) % 1;
              return <rect key={k} x={lerp(r.x - 4, HALF_L.x + HALF_L.w + 4, p) - 7} y={r.y + 200 + k * 30} width={14} height={14} rx={3} fill={TEAL_LIT} opacity={bump(p) * u * (1 - out)} />;
            })}
          </Win>
        );
      })()}

      {/* ---------------- the two domains ---------------- */}
      {v.sideO > 0.01 && (
        <g>
          {[
            { r: Rm, name: 'deepdive', nameO: v.deepName, isL: false },
            { r: Lm, name: 'forth lang', nameO: v.forthName, isL: true },
          ].map((p) => {
            const o = p.isL ? v.sideO : v.sideO * (1 - clamp01(v.merge * 1.6));
            const small = p.r.w < 260;
            return (
              <Win key={p.name} r={p.r} o={o}>
                {small && p.nameO < 0.5 && (
                  <text x={p.r.x + p.r.w / 2} y={p.r.y + p.r.h / 2 + 26} textAnchor="middle" fontSize={40} fontWeight={800} fill={SOFT}>
                    ?
                  </text>
                )}
                <BarText r={p.r} text={p.name} o={p.nameO * (p.isL ? 1 - clamp01(v.merge * 2) : 1)} size={30} />
                <BarText r={p.r} text={p.isL ? 'forth lang' : 'deepdive'} o={v.finalNames * (1 - v.merge)} size={30} />
              </Win>
            );
          })}
        </g>
      )}
      <BarText r={Lm} text="Terminal-Bench 2.0, 8B" o={clamp01(v.merge * 2 - 1) * v.tokO} size={28} />

      {/* L7: forth code */}
      {v.code > 0.01 && v.codeO > 0.01 && (
        <g opacity={v.codeO}>
          {[': square dup * ;', '5 square .'].map((ln, k) => {
            const u = clamp01(v.code * 2 - k);
            return (
              <text key={k} x={PANEL_L.x + 40} y={PANEL_L.y + TBAR + 70 + k * 56} fontSize={32} fontFamily={mono} fontWeight={700} fill="#ffe2a8">
                {ln.slice(0, Math.floor(ln.length * u))}
              </text>
            );
          })}
          <text x={PANEL_L.x + 270} y={PANEL_L.y + TBAR + 126} fontSize={32} fontFamily={mono} fontWeight={700} fill={TEAL_LIT} opacity={clamp01(v.code * 4 - 3)}>
            25
          </text>
          {v.run2 > 0.01 && (
            <g opacity={v.run2}>
              <text x={PANEL_L.x + 40} y={PANEL_L.y + TBAR + 196} fontSize={32} fontFamily={mono} fontWeight={700} fill="#ffe2a8">
                5 square .
              </text>
              <text x={PANEL_L.x + 270} y={PANEL_L.y + TBAR + 196} fontSize={32} fontFamily={mono} fontWeight={700} fill={TEAL_LIT}>
                25
              </text>
              <Mark x={PANEL_L.x + 360} y={PANEL_L.y + TBAR + 160} r={34} ok />
              <Label x={PANEL_L.x + 40} y={PANEL_L.y + TBAR + 272} anchor="start" size={28} color={TEAL_LIT}>
                same code, same output
              </Label>
            </g>
          )}
        </g>
      )}

      {/* L8: deepdive search and facts */}
      {v.search > 0.01 && v.factsO > 0.01 && (
        <g opacity={v.factsO * v.search}>
          <rect x={PANEL_R.x + 36} y={PANEL_R.y + TBAR + 26} width={PANEL_R.w - 72} height={50} rx={25} fill="#0a1c1a" stroke={TEAL_LIT} strokeWidth={2} />
          <circle cx={PANEL_R.x + 66} cy={PANEL_R.y + TBAR + 51} r={10} fill="none" stroke={TEAL_LIT} strokeWidth={3} />
          <line x1={PANEL_R.x + 73} y1={PANEL_R.y + TBAR + 58} x2={PANEL_R.x + 81} y2={PANEL_R.y + TBAR + 66} stroke={TEAL_LIT} strokeWidth={3} />
          <text x={PANEL_R.x + 94} y={PANEL_R.y + TBAR + 60} fontSize={24} fontFamily={mono} fill={TEAL_LIT} opacity={v.factWords}>
            search: facts
          </text>
          {FACTS.map((f, k) => {
            const u = stag(v.facts, k, 3, 1);
            if (u <= 0.01) return null;
            const pileU = ease.move(v.pile);
            const x = PANEL_R.x + 40 + pileU * (60 + k * 16);
            const y = PANEL_R.y + TBAR + 100 + k * lerp(62, 26, pileU);
            return (
              <g key={k} opacity={u} transform={`rotate(${pileU * (k - 1) * 4} ${x + 200} ${y + 26})`}>
                <rect x={x} y={y} width={400} height={54} rx={10} fill="#f3efe2" stroke="#c9bfa5" strokeWidth={1.5} />
                <g opacity={k === 2 ? 1 : 1 - pileU}>
                  <text x={x + 18} y={y + 35} fontSize={24} fontWeight={600} fill="#2a2418">
                    {f.q}
                  </text>
                  <text x={x + 382} y={y + 35} textAnchor="end" fontSize={24} fontWeight={800} fill="#7a3d12">
                    {f.a}
                  </text>
                </g>
              </g>
            );
          })}
          <Label x={PANEL_R.x + 40} y={PANEL_R.y + PANEL_R.h - 30} anchor="start" size={26} color={REWARD} opacity={v.pile}>
            made-up facts to recall
          </Label>
        </g>
      )}

      {/* L9–L10: forth chart */}
      {v.fAxis > 0.01 && (
        <g opacity={v.fAxis * (1 - clamp01(v.merge * 3))}>
          <line x1={cx0} y1={cyB} x2={cx1} y2={cyB} stroke={DIM} strokeWidth={2} />
          {[0, 500, 1000].map((st) => (
            <Label key={st} x={fx(st)} y={cyB + 28} size={20} color={SOFT} weight={500}>
              {String(st)}
            </Label>
          ))}
          <Label x={cx1} y={cyB + 56} anchor="end" size={22} color={SOFT} weight={500}>
            training steps
          </Label>
          <Label x={cx0} y={cyT - 30} anchor="start" size={22} color={SOFT} weight={500} opacity={1 - v.evalName}>
            score
          </Label>
          <Label x={cx0} y={cyT - 30} anchor="start" size={22} color={SOFT} weight={500} opacity={v.evalName}>
            held-out eval
          </Label>
          {v.pairO > 0.01 && (
            <g opacity={v.pairO}>
              <polyline points={fLine(allF, v.lineAll)} fill="none" stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" />
              <polyline points={fLine(codeF, v.lineCode)} fill="none" stroke={GLOW} strokeWidth={4} strokeLinecap="round" strokeDasharray="12 7" />
              <Label x={cx1} y={fy(codeF(1)) - 18} anchor="end" size={24} color={GLOW} opacity={clamp01(v.lineCode * 2 - 1)}>
                code only
              </Label>
              <Label x={cx1} y={fy(allF(1)) + 34} anchor="end" size={24} color={TEAL_LIT} opacity={clamp01(v.lineAll * 2 - 1)}>
                all observations
              </Label>
              <Label x={cx0 + 20} y={cyB - 16} anchor="start" size={22} color={DIM} weight={500} italic>
                sketch, not measured
              </Label>
              {v.ahead > 0.01 && (
                <g opacity={v.ahead}>
                  <Label x={lerp(cx0, cx1, 0.34)} y={fy(codeF(0.34)) - 52} size={24} color={REWARD}>
                    ahead in one 200-turn run
                  </Label>
                  <line x1={lerp(cx0, cx1, 0.34)} y1={fy(codeF(0.34)) - 44} x2={lerp(cx0, cx1, 0.34)} y2={fy(codeF(0.34)) - 10} stroke={REWARD} strokeWidth={2.5} />
                </g>
              )}
            </g>
          )}
          {v.runLine > 0.01 && (
            <g>
              <polyline points={fLine(runF, v.runLine)} fill="none" stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" />
              <Label x={cx0 + 20} y={cyB - 16} anchor="start" size={22} color={DIM} weight={500} italic opacity={1 - v.pairO}>
                sketch, not measured
              </Label>
            </g>
          )}
          {v.m500 > 0.01 && (
            <g opacity={v.m500}>
              <line x1={fx(500)} y1={cyT - 10} x2={fx(500)} y2={cyB} stroke={BAD} strokeWidth={3} strokeDasharray="8 6" />
              <Label x={fx(500) + 12} y={cyT + 18} anchor="start" size={24} color={BAD} opacity={1 - v.tenEp}>
                step 500: evals drop
              </Label>
              <Label x={fx(500) + 12} y={cyT + 18} anchor="start" size={22} color={BAD} opacity={v.tenEp}>
                500 steps ≈ 10 epochs
              </Label>
            </g>
          )}
          <Label x={cx1 + 26} y={fy(0.7)} anchor="end" size={24} color={REWARD} opacity={v.qOver}>
            overfitting?
          </Label>
          <Label x={cx1 + 26} y={fy(0.5)} anchor="end" size={24} color={REWARD} opacity={v.qCrash}>
            a random crash?
          </Label>
          <Label x={PANEL_L.x + PANEL_L.w / 2} y={PANEL_L.y + PANEL_L.h + 40} size={22} color={SOFT} weight={500} opacity={v.evalDef}>
            eval = score on separate test tasks
          </Label>
        </g>
      )}

      {/* L11–L12: deepdive chart */}
      {v.dAxis > 0.01 && (
        <g opacity={v.dAxis * (1 - clamp01(v.merge * 3))}>
          {v.helps1 > 0.01 && <rect x={dx0} y={cyT - 20} width={(dx1 - dx0) * EP1} height={cyB - cyT + 20} fill={GOOD} opacity={0.16 * v.helps1} />}
          {v.hurts > 0.01 && <rect x={dx0 + (dx1 - dx0) * EP1} y={cyT - 20} width={(dx1 - dx0) * (1 - EP1)} height={cyB - cyT + 20} fill={BAD} opacity={0.16 * v.hurts} />}
          <line x1={dx0} y1={cyB} x2={dx1} y2={cyB} stroke={DIM} strokeWidth={2} />
          {[1, 2, 3].map((e) => (
            <g key={e}>
              <line x1={lerp(dx0, dx1, e * EP1)} y1={cyB} x2={lerp(dx0, dx1, e * EP1)} y2={cyB + 8} stroke={DIM} strokeWidth={2} />
              <Label x={lerp(dx0, dx1, e * EP1)} y={cyB + 30} size={20} color={SOFT} weight={500}>
                {String(e)}
              </Label>
            </g>
          ))}
          <Label x={dx1} y={cyB + 56} anchor="end" size={22} color={SOFT} weight={500}>
            epochs
          </Label>
          <polyline points={fLine(dF, v.dLine, dx0, dx1)} fill="none" stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" />
          <Label x={dx1} y={fy(0.72) - 10} anchor="end" size={22} color={DIM} weight={500} italic>
            sketch, not measured
          </Label>
          {v.m1 > 0.01 && (
            <g opacity={v.m1}>
              <line x1={lerp(dx0, dx1, EP1)} y1={cyT - 10} x2={lerp(dx0, dx1, EP1)} y2={cyB} stroke={BAD} strokeWidth={3} strokeDasharray="8 6" />
              <Label x={lerp(dx0, dx1, EP1) + 12} y={cyT + 18} anchor="start" size={24} color={BAD}>
                deepdive: 1 epoch
              </Label>
            </g>
          )}
          <Label x={(dx0 + lerp(dx0, dx1, EP1)) / 2} y={cyB - 20} size={24} color={GOOD} opacity={v.helps1}>
            1 epoch: helps
          </Label>
          <Label x={lerp(dx0, dx1, 0.66)} y={cyB - 20} size={24} color={BAD} opacity={v.hurts}>
            several epochs: overfits
          </Label>
          <Label x={PANEL_R.x + PANEL_R.w / 2} y={PANEL_R.y + PANEL_R.h + 40} size={22} color={SOFT} weight={500} opacity={v.epDef}>
            epoch = one full pass over the training data
          </Label>
        </g>
      )}

      {/* L13: tokens per trajectory */}
      {v.tokRL > 0.01 && v.tokO > 0.01 && (
        <g opacity={v.tokO * clamp01(v.merge * 2 - 0.6)}>
          <Label x={WIDE.x + 40} y={WIDE.y + TBAR + 54} anchor="start" size={28} color={AMBER_LIT}>
            model-written: 43.2k to 30.3k tokens
          </Label>
          {[
            { y: 280, name: 'plain RL', k: 43.2, s: '43.2k', u: v.tokRL },
            { y: 380, name: 'Echo', k: lerp(43.2, 30.3, v.tokEcho), s: v.tokEcho > 0.5 ? '30.3k' : '', u: v.tokRL },
          ].map((b) => {
            const w = b.k * PXK * b.u;
            return (
              <g key={b.name}>
                <Label x={tbX - 20} y={b.y + 10} anchor="end" size={28} color={b.name === 'Echo' ? TEAL_LIT : SOFT}>
                  {b.name}
                </Label>
                <rect x={tbX} y={b.y - 26} width={w} height={52} rx={8} fill={`url(#${UID}-amber)`} />
                <text x={tbX + 16} y={b.y + 9} fontSize={26} fontWeight={800} fill="#2b1d00" opacity={b.u}>
                  {b.s}
                </text>
                <rect x={tbX + w + 4} y={b.y - 26} width={190 * b.u} height={52} rx={8} fill={TEAL} stroke={TEAL_LIT} strokeWidth={2} strokeDasharray="8 6" opacity={0.85} />
              </g>
            );
          })}
          <Label x={tbX + 43.2 * PXK + 100} y={232} size={22} color={TEAL_LIT} weight={600}>
            from tools: not measured
          </Label>
          <Label x={WIDE.x + WIDE.w / 2} y={WIDE.y + WIDE.h - 36} size={26} color={REWARD} opacity={v.longer}>
            forth lang, code-only: longer tool outputs
          </Label>
        </g>
      )}

      {/* L14: the verdict */}
      {v.up > 0.01 && <circle cx={PANEL_L.x + PANEL_L.w / 2} cy={PANEL_L.y + 200} r={150} fill={`url(#${UID}-g-teal)`} opacity={0.6 * clamp01(v.up) * (0.85 + 0.15 * Math.sin(t * 2))} />}
      {v.down > 0.01 && <circle cx={PANEL_R.x + PANEL_R.w / 2} cy={PANEL_R.y + 190} r={150} fill={`url(#${UID}-g-rose)`} opacity={0.6 * clamp01(v.down) * (0.85 + 0.15 * Math.sin(t * 2 + 1))} />}
      <Arrow x={PANEL_L.x + PANEL_L.w / 2} y={PANEL_L.y + 300} len={190 * v.up} dir={1} color={GOOD} o={clamp01(v.up * 3) * v.finalNames} />
      <Label x={PANEL_L.x + PANEL_L.w / 2} y={PANEL_L.y + 350} size={30} color={GOOD} opacity={v.upLabel}>
        complex but predictable: helps
      </Label>
      <Arrow x={PANEL_R.x + PANEL_R.w / 2} y={PANEL_R.y + 90} len={190 * v.down} dir={-1} color={BAD} o={clamp01(v.down * 3) * v.finalNames} />
      <Label x={PANEL_R.x + PANEL_R.w / 2} y={PANEL_R.y + 350} size={30} color={BAD} opacity={v.downLabel}>
        memorizing: can hurt
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
