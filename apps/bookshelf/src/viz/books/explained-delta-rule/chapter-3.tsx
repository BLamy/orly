// The Delta Rule, chapter 3: one stream of 24 writes into two grids, no decay against decay; recall by age, then gates and KDA.
import type { ReactNode } from 'react';
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  INK,
  KEY,
  MemoryGrid,
  PURPLE_LIT,
  RIGHT,
  SOFT,
  TROUBLE,
  Txt,
  VAL,
  bump,
  clamp01,
  cosine,
  lerp,
  mix,
  readOut,
  stag,
  unitVec,
  zeros,
} from './cast';
import type { Mat, Vec } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);

// ── the real run: d = 16, 24 different random pairs, decay α on every channel (seed 20260712) ──
const D = 16;
const T = 24;
const ALPHA = 0.85;
const rand = mulberry32(20260712);
const KEYS: Vec[] = Array.from({ length: T }, () => unitVec(rand, D));
const VALS: Vec[] = Array.from({ length: T }, () => unitVec(rand, D));
function snapshots(alpha: number): Mat[] {
  const out: Mat[] = [zeros(D)];
  let S = zeros(D);
  for (let t = 0; t < T; t++) {
    S = S.map((r, i) => r.map((x, j) => x * alpha + KEYS[t][i] * VALS[t][j]));
    out.push(S);
  }
  return out;
}
const NO = snapshots(1);
const DEC = snapshots(ALPHA);
const recallBy = (states: Mat[]) => KEYS.map((k, t) => cosine(readOut(states[T], k), VALS[t]));
const R_NO = recallBy(NO);
const R_DEC = recallBy(DEC);
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const NO_NEW = avg(R_NO.slice(T - 4)); // 0.70
const NO_OLD = avg(R_NO.slice(0, 4)); // 0.59
const DEC_NEW = avg(R_DEC.slice(T - 4)); // 0.96
const DEC_OLD = avg(R_DEC.slice(0, 4)); // -0.07
// gate values for one token: made up, to show channels choosing differently
const gr = mulberry32(5150);
const GATE: number[] = Array.from({ length: D }, () => 0.25 + 0.75 * gr());

const HEAT = 0.5;
type Box = { x: number; y: number; p: number };
const ONE: Box = { x: 464, y: 120, p: 22 };
const L_SPLIT: Box = { x: 150, y: 130, p: 20 };
const R_SPLIT: Box = { x: 790, y: 130, p: 20 };
const L_TOP: Box = { x: 330, y: 62, p: 11 };
const R_TOP: Box = { x: 950, y: 62, p: 11 };
const R_BIG: Box = { x: 330, y: 120, p: 22 };
const R_EQ: Box = { x: 150, y: 150, p: 18 };
const R_END: Box = { x: 130, y: 150, p: 18 };
const DECAYC = PURPLE_LIT;
const NOC = '#94a3b8';

// recall panels
const BASE = 440;
const HS = 170; // px per unit of recall
const BAR = 18;
const L_PANEL = 100;
const R_PANEL = 720;
const barX = (x0: number, t: number) => x0 + t * BAR;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 60, { at: 0, dur: voice.duration, ease: ease.linear });

  const lBox = tl.channel<Box>('lBox', ONE);
  const rBox = tl.channel<Box>('rBox', ONE);
  const rOn = tl.channel('rOn', 0);
  const lOn = tl.channel('lOn', 0);
  const wl = tl.channel('wl', 0);
  const wr = tl.channel('wr', 0);
  const build = tl.channel('build', 0);
  const exOn = tl.channel('exOn', 0);
  tl.tween(lOn, 1, { at: 0, dur: 0.4, ease: ease.enter });
  tl.tween(build, 1, { at: 0, dur: 1.4, ease: ease.linear });

  // line 0: 24 strangers
  const fixOn = tl.channel('fixOn', 0);
  const cntOn = tl.channel('cntOn', 0);
  tl.tween(fixOn, 1, { at: 0, dur: 0.4, ease: ease.enter });
  tl.tween(fixOn, 0, { at: voice.on(0, 'here') - 0.2, dur: 0.5, ease: ease.enter });
  const w0 = voice.on(0, 'fills');
  const wEnd = voice.end(0) + 0.3;
  tl.tween(wl, T, { at: w0, dur: wEnd - w0, ease: ease.linear });
  tl.tween(wr, T, { at: w0, dur: wEnd - w0, ease: ease.linear });
  tl.tween(cntOn, 1, { at: voice.on(0, 'twenty'), dur: 0.5, ease: ease.enter });
  tl.tween(exOn, 1, { at: voice.on(0, 'fills'), dur: 0.5, ease: ease.enter });

  // line 1: split, decay on the right
  const lName = tl.channel('lName', 0);
  const rName = tl.channel('rName', 0);
  const dials = tl.channel('dials', 0);
  const swr = tl.channel('swr', 0); // which run the right grid shows: 0 no decay, 1 decay
  const subOn = tl.channel('subOn', 0);
  const sameOn = tl.channel('sameOn', 0);
  tl.tween(cntOn, 0, { at: voice.at(1) - 0.1, dur: 0.4, ease: ease.enter });
  tl.set(rOn, 1, voice.at(1));
  tl.tween(lBox, L_SPLIT, { at: voice.at(1), dur: 1.1, ease: ease.move });
  tl.tween(rBox, R_SPLIT, { at: voice.at(1), dur: 1.1, ease: ease.move });
  tl.tween(lName, 1, { at: voice.on(1, 'no'), dur: 0.5, ease: ease.enter });
  tl.tween(wr, 0, { at: voice.on(1, 'same') , dur: 0.6, ease: ease.move });
  tl.set(swr, 1, voice.on(1, 'same') + 0.6);
  tl.tween(sameOn, 1, { at: voice.on(1, 'same'), dur: 0.4, ease: ease.enter });
  tl.tween(sameOn, 0, { at: voice.on(1, 'diagonal') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(rName, 1, { at: voice.on(1, 'diagonal'), dur: 0.5, ease: ease.enter });
  tl.tween(dials, 1, { at: voice.on(1, 'diagonal'), dur: 0.8, ease: ease.enter });
  tl.tween(subOn, 1, { at: voice.on(1, 'shrinks'), dur: 0.5, ease: ease.enter });
  tl.tween(wr, T, { at: voice.on(1, 'shrinks'), dur: voice.end(1) + 0.6 - voice.on(1, 'shrinks'), ease: ease.linear });

  // line 2: recall by age
  const bars = tl.channel('bars', 0);
  const axis = tl.channel('axis', 0);
  const curve = tl.channel('curve', 0);
  const l2 = voice.at(2);
  tl.tween(subOn, 0, { at: l2, dur: 0.4, ease: ease.enter });
  tl.tween(lBox, L_TOP, { at: l2, dur: 1.2, ease: ease.move });
  tl.tween(rBox, R_TOP, { at: l2, dur: 1.2, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(2, 'recall'), dur: voice.on(2, 'sorted') + 0.4 - voice.on(2, 'recall'), ease: ease.linear });
  tl.tween(axis, 1, { at: voice.on(2, 'sorted'), dur: 0.5, ease: ease.enter });
  tl.tween(curve, 1, { at: voice.on(2, 'measured'), dur: 1.2, ease: ease.draw });

  // line 3: no decay, everything mediocre
  const noNew = tl.channel('noNew', 0);
  const noNewN = tl.channel('noNewN', 0);
  const noOld = tl.channel('noOld', 0);
  const noOldN = tl.channel('noOldN', 0);
  const babble = tl.channel('babble', 0);
  tl.tween(noNew, 1, { at: voice.on(3, 'four') , dur: 0.5, ease: ease.enter });
  tl.tween(noNewN, 1, { at: voice.on(3, 'around'), dur: 0.5, ease: ease.enter });
  tl.tween(noOld, 1, { at: voice.on(3, 'four#2'), dur: 0.5, ease: ease.enter });
  tl.tween(noOldN, 1, { at: voice.on(3, 'near'), dur: 0.5, ease: ease.enter });
  tl.tween(babble, 1, { at: voice.on(3, 'crowded'), dur: 0.6, ease: ease.enter });
  tl.tween(babble, 0, { at: voice.end(3) + 0.4, dur: 0.6, ease: ease.enter });

  // line 4: decay at 0.85
  const alphaOn = tl.channel('alphaOn', 0);
  const decNew = tl.channel('decNew', 0);
  const decNewN = tl.channel('decNewN', 0);
  const decOld = tl.channel('decOld', 0);
  const decOldN = tl.channel('decOldN', 0);
  const melt = tl.channel('melt', 0);
  tl.tween(alphaOn, 1, { at: voice.on(4, 'point'), dur: 0.5, ease: ease.enter });
  tl.tween(decNew, 1, { at: voice.on(4, 'newest'), dur: 0.5, ease: ease.enter });
  tl.tween(decNewN, 1, { at: voice.on(4, 'nine') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(decOld, 1, { at: voice.on(4, 'oldest'), dur: 0.5, ease: ease.enter });
  tl.tween(decOldN, 1, { at: voice.on(4, 'roughly'), dur: 0.5, ease: ease.enter });
  tl.tween(melt, 1, { at: voice.on(4, 'old') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(melt, 2, { at: voice.on(4, 'melted'), dur: 1.1, ease: ease.move });

  // line 5: fixed rate is blunt; a gate per token
  const l5 = voice.at(5);
  const panelsOff = tl.channel('panelsOff', 0);
  const fixedOn = tl.channel('fixedOn', 0);
  const fixedBars = tl.channel('fixedBars', 0);
  const fade = tl.channel('fade', 0);
  const gate = tl.channel('gate', 0);
  const gateOn = tl.channel('gateOn', 0);
  const tok = tl.channel('tok', 0);
  tl.tween(panelsOff, 1, { at: l5 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(lOn, 0, { at: l5 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(lName, 0, { at: l5 - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(rBox, R_BIG, { at: l5, dur: 1.2, ease: ease.move });
  tl.tween(fixedOn, 1, { at: voice.on(5, 'fixed'), dur: 0.5, ease: ease.enter });
  tl.tween(fixedBars, 1, { at: voice.on(5, 'your') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(fade, 1, { at: voice.on(5, 'forgets'), dur: voice.after(5, 'noise') - voice.on(5, 'forgets'), ease: ease.linear });
  tl.tween(fixedOn, 0, { at: voice.on(5, 'modern'), dur: 0.5, ease: ease.enter });
  tl.tween(alphaOn, 0, { at: voice.on(5, 'alpha'), dur: 0.4, ease: ease.enter });
  tl.tween(gateOn, 1, { at: voice.on(5, 'decision'), dur: 0.5, ease: ease.enter });
  tl.tween(tok, 1, { at: voice.on(5, 'gate') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(gate, 1, { at: voice.on(5, 'computed'), dur: 1.0, ease: ease.move });

  // line 6: KDA
  const kda = tl.channel('kda', 0);
  const eqA = tl.channel('eqA', 0);
  const eqB = tl.channel('eqB', 0);
  const erase = tl.channel('erase', 0);
  const forget = tl.channel('forget', 0);
  const ctrl = tl.channel('ctrl', 0);
  tl.tween(gateOn, 0, { at: voice.at(6) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(tok, 0, { at: voice.at(6) + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(rBox, R_EQ, { at: voice.at(6), dur: 1.2, ease: ease.move });
  tl.tween(kda, 1, { at: voice.on(6, 'kimi'), dur: 0.6, ease: ease.enter });
  tl.tween(eqA, 1, { at: voice.on(6, 'delta') + 1.0, dur: 0.6, ease: ease.enter });
  tl.tween(eqB, 1, { at: voice.on(6, 'wrapped'), dur: 1.0, ease: ease.move });
  tl.tween(erase, 1, { at: voice.on(6, 'erase'), dur: 0.5, ease: ease.enter });
  tl.tween(forget, 1, { at: voice.on(6, 'forget'), dur: 0.5, ease: ease.enter });
  tl.tween(ctrl, 1, { at: voice.on(6, 'both'), dur: 0.6, ease: ease.enter });

  // line 7: real decay can only shrink; a cycle needs a turn
  const l7 = voice.at(7);
  const lineOn = tl.channel('lineOn', 0);
  const dot = tl.channel('dot', 1);
  const clockOn = tl.channel('clockOn', 0);
  const spin = tl.channel('spin', 0);
  const nextOn = tl.channel('nextOn', 0);
  for (const ch of [kda, eqA, eqB, erase, forget, ctrl]) tl.tween(ch, 0, { at: l7 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(rBox, R_END, { at: l7, dur: 0.8, ease: ease.move });
  tl.tween(lineOn, 1, { at: voice.on(7, 'real'), dur: 0.6, ease: ease.enter });
  tl.tween(dot, 0.25, { at: voice.on(7, 'shrink'), dur: 1.0, ease: ease.move });
  tl.tween(dot, 1, { at: voice.on(7, 'keep'), dur: 0.7, ease: ease.move });
  tl.tween(clockOn, 1, { at: voice.on(7, 'positions'), dur: 0.7, ease: ease.enter });
  tl.tween(nextOn, 1, { at: voice.on(7, 'next'), dur: 0.5, ease: ease.enter });
  tl.tween(spin, 1, { at: voice.on(7, 'rotates') - 0.1, dur: voice.duration - voice.on(7, 'rotates') + 0.1, ease: ease.linear });

  return {
    tl, life, lBox, rBox, rOn, lOn, wl, wr, build, exOn, fixOn, cntOn,
    lName, rName, dials, swr, subOn, sameOn, bars, axis, curve,
    noNew, noNewN, noOld, noOldN, babble, alphaOn, decNew, decNewN, decOld, decOldN, melt,
    panelsOff, fixedOn, fixedBars, fade, gate, gateOn, tok, kda, eqA, eqB, erase, forget, ctrl,
    lineOn, dot, clockOn, spin, nextOn,
  };
}
const scene = buildScene();

const wipe = (f: number, i: number, j: number) => clamp01(f * 1.7 - ((i + j) / 30) * 0.7);
function runValues(states: Mat[], alpha: number, w: number): Mat {
  const q = Math.min(T, Math.floor(w));
  const f = w - q;
  if (q >= T || f <= 0) return states[q];
  const A = states[q];
  const dim = alpha < 1 ? lerp(1, alpha, clamp01(f / 0.3)) : 1;
  const B = states[q + 1];
  return A.map((r, i) =>
    r.map((x, j) => {
      const shrunk = x * dim;
      return shrunk + (B[i][j] - shrunk) * wipe(clamp01((f - 0.2) / 0.8), i, j);
    }),
  );
}

/** a column of decay dials along a grid's left edge, one per channel */
function Dials({ box, values, on }: { box: Box; values: number[]; on: number }) {
  if (on <= 0.01) return null;
  const items: ReactNode[] = [];
  const len = Math.max(20, box.p * 1.8);
  const x1 = box.x - box.p * 0.5 - 8;
  for (let i = 0; i < D; i++) {
    const u = stag(on, i, D, 4);
    const y = box.y + (i + 0.5) * box.p;
    const h = Math.max(3, box.p * 0.5);
    items.push(
      <g key={i} opacity={u}>
        <rect x={x1 - len} y={y - h / 2} width={len} height={h} rx={h / 2} fill="#2a2440" />
        <rect x={x1 - len * values[i]} y={y - h / 2} width={len * values[i]} height={h} rx={h / 2} fill={DECAYC} />
      </g>,
    );
  }
  return <g>{items}</g>;
}

function Bracket({ x0, x1, y, label, color, on, numOn, size = 52, below = false }: { x0: number; x1: number; y: number; label: string; color: string; on: number; numOn: number; size?: number; below?: boolean }) {
  if (on <= 0.01) return null;
  const d = below ? 1 : -1;
  return (
    <g>
      <path d={`M${x0} ${y - d * 10} v${d * 10} H${x1} v${-d * 10}`} fill="none" stroke={color} strokeWidth={3} opacity={on} />
      <Txt x={(x0 + x1) / 2} y={below ? y + size + 4 : y - 16} size={size} weight={700} color={color} opacity={numOn}>
        {label}
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const lBox = s.get(scene.lBox);
  const rBox = s.get(scene.rBox);
  const lOn = s.get(scene.lOn);
  const rOn = s.get(scene.rOn);
  const wl = s.get(scene.wl);
  const wr = s.get(scene.wr);
  const swr = s.get(scene.swr);
  const babble = s.get(scene.babble);
  const dialsOn = s.get(scene.dials);
  const gate = s.get(scene.gate);
  const dialVals = GATE.map((g) => lerp(ALPHA, g, gate));
  const lValues = runValues(NO, 1, wl);
  const rValues = swr < 0.5 ? runValues(NO, 1, wr) : runValues(DEC, ALPHA, wr);
  const lW = lBox.p * D;
  const rW = rBox.p * D;
  const panels = 1 - s.get(scene.panelsOff);
  return (
    <g>
      <MemoryGrid id="explained-delta-rule-3-l" x={lBox.x} y={lBox.y} values={lValues} heat={HEAT} pitch={lBox.p} life={life * (1 + babble * 6)} opacity={lOn} build={s.get(scene.build)} sheets={Math.min(T, wl) * 0.5 * (lBox.p / 20)} />
      <MemoryGrid id="explained-delta-rule-3-r" x={rBox.x} y={rBox.y} values={rValues} heat={HEAT} pitch={rBox.p} life={life} opacity={rOn} sheets={Math.min(T, wr) * 0.5 * (rBox.p / 20)} sheetTint={swr > 0.5 ? '#5d4d7e' : '#4a5368'} />
      <Dials box={rBox} values={dialVals} on={dialsOn * rOn} />

      {/* line 0 */}
      <Txt x={250} y={270} size={30} color={RIGHT} opacity={s.get(scene.fixOn)}>
        error correction
      </Txt>
      <Txt x={250} y={308} size={30} color={RIGHT} opacity={s.get(scene.fixOn)}>
        fixes repeats
      </Txt>
      {s.get(scene.cntOn) > 0.01 && (
        <g opacity={s.get(scene.cntOn)}>
          <Txt x={1010} y={290} size={110} weight={700}>
            {String(Math.max(1, Math.round(wl)))}
          </Txt>
          <Txt x={1010} y={340} size={30} color={SOFT} weight={500}>
            writes, all different keys
          </Txt>
        </g>
      )}

      {/* names */}
      <Names s={s} lBox={lBox} rBox={rBox} lW={lW} rW={rW} />

      {/* recall panels */}
      {panels > 0.01 && <Panels s={s} op={panels} />}

      <Fixed s={s} />
      <Gate s={s} rBox={rBox} />
      <Kda s={s} />
      <Cycle s={s} />

      <Txt x={640} y={580} size={22} color={DIM} weight={500} opacity={s.get(scene.exOn)}>
        made-up random vectors, our own small run · each bracket is an average
      </Txt>
    </g>
  );
}

function Names({ s, lBox, rBox, lW, rW }: { s: SceneState; lBox: Box; rBox: Box; lW: number; rW: number }) {
  const lName = s.get(scene.lName);
  const rName = s.get(scene.rName);
  const top = clamp01((L_SPLIT.y - lBox.y) / (L_SPLIT.y - L_TOP.y));
  const alphaOn = s.get(scene.alphaOn);
  const panels = 1 - s.get(scene.panelsOff);
  // split: names above the grids; top: names beside the small grids
  const lx = lerp(lBox.x + lW / 2, L_PANEL, top);
  const rx = lerp(rBox.x + rW / 2, R_PANEL, top);
  const ny = lerp(100, 112, top);
  const anchor = top > 0.5 ? 'start' : 'middle';
  const rIsBig = clamp01((rBox.p - 11) / 11) > 0.9 && rBox.x < 500;
  return (
    <g>
      <Txt x={lx} y={ny} size={34} anchor={anchor} color={INK} opacity={lName}>
        no forgetting
      </Txt>
      <Txt x={rx} y={ny} size={34} anchor={anchor} color={DECAYC} opacity={rName * panels * (rIsBig ? 0 : 1)}>
        decay
      </Txt>
      <Txt x={rx} y={ny + 40} size={30} anchor={anchor} color={DECAYC} weight={600} opacity={alphaOn * panels}>
        α = 0.85
      </Txt>
      <Txt x={rBox.x + rW / 2} y={rBox.y + rW + 52} size={28} color={SOFT} weight={500} opacity={s.get(scene.subOn)}>
        shrink, then write
      </Txt>
      <Txt x={rBox.x - 30} y={rBox.y + rW + 52} size={22} color={DECAYC} weight={500} anchor="end" opacity={s.get(scene.subOn)}>
        same α, every channel
      </Txt>
      <Txt x={rBox.x + rW / 2} y={ny} size={30} color={SOFT} weight={500} opacity={s.get(scene.sameOn)}>
        same stream
      </Txt>
    </g>
  );
}

function Panels({ s, op }: { s: SceneState; op: number }) {
  const bars = s.get(scene.bars);
  if (bars <= 0.001) return null;
  const axis = s.get(scene.axis);
  const curve = s.get(scene.curve);
  const melt = s.get(scene.melt);
  const items: ReactNode[] = [];
  const panel = (x0: number, R: number[], color: string, key: string, ghost?: number[]) => {
    const pts: string[] = [];
    for (let t = 0; t < T; t++) {
      const u = stag(bars, t, T, 3);
      const v = R[t] * u;
      const x = barX(x0, t);
      const h = v * HS;
      items.push(<rect key={`${key}${t}`} x={x + 2} y={h >= 0 ? BASE - h : BASE} width={BAR - 4} height={Math.max(1.5, Math.abs(h))} rx={3} fill={color} opacity={u > 0 ? 1 : 0} />);
      if (ghost && melt > 0.01 && t < 10) {
        const g = lerp(ghost[t], R[t], clamp01(melt - 1));
        const gh = g * HS;
        items.push(<rect key={`${key}g${t}`} x={x + 2} y={gh >= 0 ? BASE - gh : BASE} width={BAR - 4} height={Math.max(1.5, Math.abs(gh))} rx={3} fill="none" stroke={NOC} strokeDasharray="4 3" strokeWidth={1.5} opacity={Math.min(1, melt) * (1 - clamp01(melt - 1.7) / 0.3)} />);
      }
      pts.push(`${x + BAR / 2},${BASE - R[t] * HS}`);
    }
    items.push(<line key={`${key}base`} x1={x0 - 6} y1={BASE} x2={x0 + T * BAR + 6} y2={BASE} stroke={DIM} strokeOpacity={0.7} strokeWidth={1.5} />);
    items.push(<line key={`${key}one`} x1={x0 - 6} y1={BASE - HS} x2={x0 + T * BAR + 6} y2={BASE - HS} stroke={DIM} strokeOpacity={0.3} strokeDasharray="3 6" />);
    items.push(
      <text key={`${key}zero`} x={x0 - 14} y={BASE + 7} fontSize={20} fill={DIM} textAnchor="end" fontFamily="sans-serif">
        0
      </text>,
    );
    if (curve > 0.01) {
      const len = T * BAR * 2.2;
      items.push(<polyline key={`${key}c`} points={pts.join(' ')} fill="none" stroke="#ffffff" strokeOpacity={0.85} strokeWidth={2.5} strokeLinejoin="round" strokeDasharray={`${len * curve} ${len}`} />);
    }

  };
  panel(L_PANEL, R_NO, NOC, 'n');
  panel(R_PANEL, R_DEC, DECAYC, 'd', R_NO);
  const topOf = (R: number[], a: number, b: number) => BASE - Math.max(...R.slice(a, b)) * HS - 14;
  return (
    <g opacity={op}>
      {items}
      <Txt x={626} y={300} size={26} color={SOFT} weight={600} opacity={clamp01(bars * 4)}>
        recall of
      </Txt>
      <Txt x={626} y={334} size={26} color={SOFT} weight={600} opacity={clamp01(bars * 4)}>
        every pair
      </Txt>
      <Txt x={626} y={532} size={22} color={DIM} weight={500} opacity={axis}>
        oldest → newest
      </Txt>
      <Txt x={R_PANEL} y={BASE - HS - 10} size={20} color={DIM} weight={500} anchor="start" opacity={axis}>
        1 = perfect
      </Txt>
      <Bracket x0={barX(L_PANEL, 20)} x1={barX(L_PANEL, 24)} y={topOf(R_NO, 20, 24)} label={NO_NEW.toFixed(2)} color={INK} on={s.get(scene.noNew)} numOn={s.get(scene.noNewN)} />
      <Bracket x0={barX(L_PANEL, 0)} x1={barX(L_PANEL, 4)} y={topOf(R_NO, 0, 4)} label={NO_OLD.toFixed(2)} color={INK} on={s.get(scene.noOld)} numOn={s.get(scene.noOldN)} />
      <Bracket x0={barX(R_PANEL, 20)} x1={barX(R_PANEL, 24)} y={topOf(R_DEC, 20, 24)} label={DEC_NEW.toFixed(2)} color={INK} on={s.get(scene.decNew)} numOn={s.get(scene.decNewN)} />
      <Bracket x0={barX(R_PANEL, 0)} x1={barX(R_PANEL, 4)} y={BASE - 42} label={DEC_OLD.toFixed(2).replace('-', '−')} color={INK} on={s.get(scene.decOld)} numOn={s.get(scene.decOldN)} />
      <Txt x={barX(R_PANEL, 9)} y={474} size={20} color={SOFT} weight={500} anchor="start" opacity={s.get(scene.decOldN)}>
        below zero: only noise
      </Txt>
      <Txt x={barX(R_PANEL, 9)} y={500} size={20} color={SOFT} weight={500} anchor="start" opacity={s.get(scene.decOldN)}>
        from other pairs
      </Txt>
      <Txt x={L_PANEL} y={154} size={26} color={SOFT} weight={500} anchor="start" opacity={s.get(scene.babble)}>
        a crowded room
      </Txt>
    </g>
  );
}

function Fixed({ s }: { s: SceneState }) {
  const on = s.get(scene.fixedOn);
  if (on <= 0.01) return null;
  const fade = s.get(scene.fade);
  const n = Math.floor(fade * 10);
  const f = fade * 10 - n;
  const h = 220 * Math.pow(ALPHA, n + f);
  const x0 = 820;
  const base = 470;
  return (
    <g opacity={on}>
      <Txt x={950} y={170} size={34} color={DECAYC} weight={700}>
        fixed α
      </Txt>
      {s.get(scene.fixedBars) > 0.01 && [
        { x: x0, label: 'best fact', color: RIGHT },
        { x: x0 + 170, label: 'noise', color: NOC },
      ].map((b) => (
        <g key={b.label}>
          <rect x={b.x} y={base - 220} width={90} height={220} rx={8} fill="none" stroke={b.color} strokeOpacity={0.35} strokeDasharray="5 5" />
          <rect x={b.x} y={base - h} width={90} height={h} rx={8} fill={b.color} opacity={0.9} />
          <Txt x={b.x + 45} y={base + 36} size={28} color={b.color}>
            {b.label}
          </Txt>
        </g>
      ))}
      <Txt x={950} y={214} size={24} color={SOFT} weight={500} opacity={clamp01(fade * 3)}>
        same fade for both
      </Txt>
    </g>
  );
}

function Gate({ s, rBox }: { s: SceneState; rBox: Box }) {
  const on = s.get(scene.gateOn);
  const tok = s.get(scene.tok);
  if (on <= 0.01 && tok <= 0.01) return null;
  const rW = rBox.p * D;
  const tx = lerp(1180, rBox.x + rW + 70, tok);
  const ty = rBox.y + rW / 2;
  return (
    <g>
      <g opacity={tok}>
        <rect x={tx - 50} y={ty - 30} width={100} height={60} rx={14} fill="#1b2232" stroke={KEY} strokeWidth={2} />
        <Txt x={tx} y={ty + 10} size={28} color={KEY}>
          token
        </Txt>
        <path d={`M${tx - 54} ${ty} H${rBox.x + rW + 14}`} stroke={KEY} strokeWidth={2} strokeDasharray="5 5" opacity={clamp01(tok * 2 - 1)} />
      </g>
      <g opacity={on}>
        <Txt x={960} y={170} size={34} color={DECAYC} weight={700}>
          gate: α from the token
        </Txt>
        <Txt x={960} y={212} size={24} color={SOFT} weight={500}>
          one per channel
        </Txt>
        <Txt x={rBox.x - 40} y={rBox.y + rW + 50} size={22} color={DIM} weight={500} anchor="start">
          made-up gate values
        </Txt>
      </g>
    </g>
  );
}

function Kda({ s }: { s: SceneState }) {
  const kda = s.get(scene.kda);
  const eqA = s.get(scene.eqA);
  const eqB = s.get(scene.eqB);
  if (kda <= 0.01 && eqA <= 0.01) return null;
  const erase = s.get(scene.erase);
  const forget = s.get(scene.forget);
  const ctrl = s.get(scene.ctrl);
  const y = 300;
  const open = eqB; // the gap where diag(α) slides in
  const xE = 705;
  const xS = lerp(848, 1005, open);
  const xW = lerp(955, 1112, open);
  const life = s.get(scene.life);
  const glow = ctrl > 0.01 ? 0.5 + 0.5 * Math.sin(life * 5) : 0;
  return (
    <g>
      <Txt x={840} y={150} size={40} weight={700} opacity={kda}>
        Kimi Delta Attention
      </Txt>
      <Txt x={840} y={192} size={28} color={SOFT} weight={500} opacity={kda}>
        KDA
      </Txt>
      <g opacity={eqA}>
        <MathLabel tex="S \leftarrow" x={537} y={y} fontSize={40} />
        <MathLabel tex="(I - \beta\,k\,k^{\top})" x={xE} y={y} fontSize={40} color={mix('#e6edf6', TROUBLE, erase)} />
        <MathLabel tex="S" x={xS} y={y} fontSize={40} />
        <MathLabel tex="+\;\beta\,k\,v^{\top}" x={xW} y={y} fontSize={40} color={mix('#e6edf6', RIGHT, erase)} />
      </g>
      {eqB > 0.01 && <MathLabel tex="\mathrm{diag}(\alpha)" x={910} y={y - (1 - eqB) * 60} fontSize={40} color={DECAYC} opacity={eqB} />}
      <Txt x={700} y={y + 70} size={28} color={TROUBLE} opacity={erase}>
        erase by content
      </Txt>
      <Txt x={930} y={y + 70} size={28} color={DECAYC} opacity={forget}>
        forget by time
      </Txt>
      {ctrl > 0.01 && (
        <g opacity={ctrl}>
          <MathLabel tex="\beta = \mathrm{Sigmoid}(W x)" x={760} y={y + 150} fontSize={32} color={SOFT} />
          <Txt x={760} y={y + 210} size={26} color={KEY} weight={600}>
            both chosen from the token
          </Txt>
          <circle cx={1010} cy={y + 150} r={8 + 4 * glow} fill={KEY} opacity={0.8} />
        </g>
      )}
    </g>
  );
}

function Cycle({ s }: { s: SceneState }) {
  const lineOn = s.get(scene.lineOn);
  const clockOn = s.get(scene.clockOn);
  if (lineOn <= 0.01 && clockOn <= 0.01) return null;
  const dot = s.get(scene.dot);
  const spin = s.get(scene.spin);
  const nextOn = s.get(scene.nextOn);
  const x0 = 520;
  const x1 = 820;
  const y = 300;
  const cx = 1060;
  const cy = 290;
  const R = 110;
  const ang = -Math.PI / 2 + spin * Math.PI * 2 * 0.6;
  return (
    <g>
      <g opacity={lineOn}>
        <Txt x={(x0 + x1) / 2} y={190} size={30} color={DECAYC} weight={600}>
          real decay, 0 to 1
        </Txt>
        <line x1={x0} y1={y} x2={x1} y2={y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
        {[0, 1].map((v) => (
          <g key={v}>
            <line x1={lerp(x0, x1, v)} y1={y - 12} x2={lerp(x0, x1, v)} y2={y + 12} stroke={DIM} strokeWidth={3} />
            <Txt x={lerp(x0, x1, v)} y={y + 46} size={28} color={SOFT}>
              {String(v)}
            </Txt>
          </g>
        ))}
        <circle cx={lerp(x0, x1, dot)} cy={y} r={16} fill={DECAYC} />
        <Txt x={(x0 + x1) / 2} y={y + 100} size={30} color={INK} weight={600}>
          shrink or keep
        </Txt>
      </g>
      {clockOn > 0.01 && (
        <g opacity={clockOn}>
          <circle cx={cx} cy={cy} r={R} fill="#151a26" stroke={PURPLE_LIT} strokeWidth={3} />
          {Array.from({ length: 5 }, (_, i) => {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
            return <circle key={i} cx={cx + R * Math.cos(a)} cy={cy + R * Math.sin(a)} r={9} fill={VAL} />;
          })}
          <line x1={cx} y1={cy} x2={cx + (R - 22) * Math.cos(ang)} y2={cy + (R - 22) * Math.sin(ang)} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={8} fill="#ffffff" />
          <Txt x={cx} y={cy + R + 50} size={30} color={INK} weight={600}>
            a cycle
          </Txt>
        </g>
      )}
      <Txt x={(x0 + cx) / 2 + 40} y={500} size={30} color={PURPLE_LIT} weight={600} opacity={nextOn}>
        next: the decay rotates
      </Txt>
      {bump(0) > 1 && <g />}
    </g>
  );
}

export const vizScene = () => scene;
