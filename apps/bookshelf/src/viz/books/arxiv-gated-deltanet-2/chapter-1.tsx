// Erase, Then Write, chapter 1: a cache that grows folds into one fixed 8 × 8 state, and the first memory in it blurs.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  DIM,
  Dial,
  ERASE,
  ERASE_LIT,
  ExampleTag,
  FAINT,
  INK,
  Label,
  NAVY,
  NEG,
  POS,
  POS_LIT,
  SOFT,
  StateGrid,
  TROUBLE,
  WRITE,
  WRITE_LIT,
  clamp01,
  hash,
  lerp,
  lerpMat,
  mix,
  outer,
  readOut,
  cosine,
  smooth,
  stag,
  ui,
  zeros,
} from './cast';
import type { Mat } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-gated-deltanet-2-1';

// ── the example run: 8 channels, 24 random unit keys and values (seed 1754) ──
const D = 8;
const T = 24;
const rand = mulberry32(1754);
const unit = (): number[] => {
  const v = Array.from({ length: D }, () => rand() * 2 - 1);
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const KEYS = Array.from({ length: T }, unit);
const VALS = Array.from({ length: T }, unit);
/** STATES[t] = the state after t writes of S = S + k vᵀ */
const STATES: Mat[] = [zeros(D)];
for (let t = 0; t < T; t++) {
  const P = outer(KEYS[t], VALS[t]);
  STATES.push(STATES[t].map((r, i) => r.map((x, j) => x + P[i][j])));
}
/** cosine between what the state returns for the first key and the first value; RECALL[24] = 0.35 */
const RECALL = STATES.map((S, t) => (t === 0 ? 1 : cosine(readOut(S, KEYS[0]), VALS[0])));
const FIRST = outer(KEYS[0], VALS[0]);
/** the cells where the first pair is strongest: the ones we outline */
const FIRST_CELLS = FIRST.flatMap((r, i) => r.map((v, j) => ({ i, j, v: Math.abs(v) })))
  .sort((a, b) => b.v - a.v)
  .slice(0, 9);
const HEAT = 1.0;

const stateAt = (tok: number): Mat => {
  const f = Math.max(0, Math.min(T, tok));
  const i = Math.floor(f);
  if (i >= T) return STATES[T];
  return lerpMat(STATES[i], STATES[i + 1], smooth(f - i));
};
const recallAt = (tok: number) => {
  const f = Math.max(1, Math.min(T, tok));
  const i = Math.floor(f);
  if (i >= T) return RECALL[T];
  return lerp(RECALL[i], RECALL[i + 1], smooth(f - i));
};

// ── layout ─────────────────────────────────────────────────────────────────
const PITCH = 44;
const G1 = { x: 380, y: 124 }; // the state while it is introduced
const G2 = { x: 140, y: 124 }; // the state when it is measured
// the cache: slots stack upward from the bottom
const SLOT_P = 16;
const SLOT_H = 12;
const COL_X = [300, 530];
const KEY_W = 58;
const VAL_W = 132;
const SLOT_W = KEY_W + 6 + VAL_W;
const slotY = (i: number) => 482 - (i + 1) * SLOT_P;
// where each of the 48 slots lands when the cache folds
const FOLD_TARGET = Array.from({ length: 48 }, (_, idx) => (idx * 37 + 11) % 64);
// recall chart
const CH = { x0: 600, x1: 1180, y0: 470, y1: 300 };
const chX = (t: number) => CH.x0 + ((t - 1) / (T - 1)) * (CH.x1 - CH.x0);
const chY = (r: number) => CH.y0 - r * (CH.y0 - CH.y1);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const cacheIn = ch('cacheIn');
  const slots0 = ch('slots0');
  const scan = ch('scan');
  const cacheTxt = ch('cacheTxt');
  const count = ch('count', 24);
  const countIn = ch('countIn');
  const slots1 = ch('slots1');
  const ctxEq = ch('ctxEq');
  const cost = ch('cost');
  const costOut = ch('costOut');
  const fold = ch('fold');
  const gridIn = ch('gridIn');
  const gx = ch('gx', G1.x);
  const matTag = ch('matTag');
  const linLbl = ch('linLbl');
  const third = ch('third');
  const pulse = ch('pulse');
  const tokCount = ch('tokCount');
  const tokCountIn = ch('tokCountIn');
  const stream = ch('stream');
  const tok = ch('tok');
  const kvIn = ch('kvIn');
  const eqIn = ch('eqIn');
  const chanLbl = ch('chanLbl');
  const shelves = ch('shelves');
  const pile = ch('pile');
  const ghost = ch('ghost');
  const ring = ch('ring');
  const blur = ch('blur');
  const counterIn = ch('counterIn');
  const drain = ch('drain', 1);
  const recLbl = ch('recLbl');
  const chartIn = ch('chartIn');
  const compact = ch('compact');
  const readOutIn = ch('readOutIn');
  const q1 = ch('q1');
  const q2 = ch('q2');
  const card = ch('card');
  const knobs = ch('knobs');
  const wire = ch('wire');
  const split = ch('split');
  const defs = ch('defs');
  const why = ch('why');
  const disagree = ch('disagree');

  const D_ = voice.duration;
  tl.tween(life, D_ * 0.55, { at: 0, dur: D_, ease: ease.linear });

  // line 0: the cache fills, one key and value per slot, and the question looks back through all of them
  tl.tween(cacheIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(slots0, 3, { at: 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(cacheTxt, 1, { at: voice.on(0, 'transformer'), dur: 0.6, ease: ease.enter });
  tl.tween(slots0, 24, { at: voice.on(0, 'keeps'), dur: 2.6, ease: ease.linear });
  tl.tween(scan, 1, { at: voice.on(0, 'looks back'), dur: 1.6, ease: ease.linear });

  // line 1: exact, but growing; double the context, double the cache, and the cost with it
  tl.tween(cacheTxt, 0, { at: voice.on(1, 'exact') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(countIn, 1, { at: voice.on(1, 'exact'), dur: 0.5, ease: ease.enter });
  tl.tween(slots1, 9, { at: voice.on(1, 'grows'), dur: 1.9, ease: ease.linear });
  tl.tween(count, 33, { at: voice.on(1, 'grows'), dur: 1.9, ease: ease.linear });
  tl.tween(slots1, 24, { at: voice.on(1, 'Double'), dur: 2.4, ease: ease.linear });
  tl.tween(count, 48, { at: voice.on(1, 'Double'), dur: 2.4, ease: ease.linear });
  tl.tween(ctxEq, 1, { at: voice.on(1, 'double#2'), dur: 0.5, ease: ease.enter });
  tl.tween(cost, 1, { at: voice.on(1, 'hardware'), dur: 1.0, ease: ease.move });

  // line 2: the column folds into one fixed matrix; the token count climbs, the grid does not grow
  const l2 = voice.on(2, 'Linear');
  tl.tween(costOut, 1, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(fold, 1, { at: l2 + 0.2, dur: 1.8, ease: ease.move });
  tl.tween(gridIn, 1, { at: l2 + 1.1, dur: 1.0, ease: ease.enter });
  tl.tween(linLbl, 1, { at: l2, dur: 0.5, ease: ease.enter });
  tl.tween(matTag, 1, { at: voice.on(2, 'one matrix'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(2, 'fixed size'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(2, 'fixed size') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(tokCountIn, 1, { at: voice.on(2, 'no matter'), dur: 0.4, ease: ease.enter });
  tl.set(tokCount, 24, voice.on(2, 'no matter'));
  tl.set(tokCount, 48, voice.on(2, 'long'));
  tl.set(tokCount, 96, voice.on(2, 'sequence'));
  tl.tween(stream, 1, { at: voice.on(2, 'no matter'), dur: 2.4, ease: ease.linear });

  // line 3: one token stamps its key column × value row; then all 24 land
  const l3 = voice.at(3);
  tl.tween(matTag, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(linLbl, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(tokCountIn, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(kvIn, 1, { at: voice.on(3, 'stamps'), dur: 0.6, ease: ease.enter });
  tl.tween(eqIn, 1, { at: voice.on(3, 'stamps') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(tok, 1, { at: voice.on(3, 'outer'), dur: 1.1, ease: ease.linear });
  tl.tween(counterIn, 1, { at: voice.on(3, 'outer'), dur: 0.4, ease: ease.enter });
  tl.tween(tok, 23, { at: voice.on(3, 'twenty'), dur: 3.9, ease: ease.linear });
  tl.tween(chanLbl, 1, { at: voice.on(3, 'eight by eight'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(3, 'eight by eight'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(3, 'eight by eight') + 0.3, dur: 0.7, ease: ease.move });

  // line 4: no free shelves; the 24th write lands on top; the first pair blurs away
  const l4 = voice.at(4);
  tl.tween(eqIn, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(chanLbl, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(kvIn, 0, { at: l4, dur: 0.4, ease: ease.move });
  tl.tween(shelves, 1, { at: voice.on(4, 'no free'), dur: 0.5, ease: ease.enter });
  tl.tween(pile, 1, { at: voice.on(4, 'Every'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(4, 'Every'), dur: 1.0, ease: ease.enter });
  tl.tween(ghost, 2, { at: voice.on(4, 'lands'), dur: 0.8, ease: ease.move });
  tl.tween(tok, 24, { at: voice.on(4, 'lands'), dur: 0.8, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(4, 'and the old') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(blur, 1, { at: voice.on(4, 'associations'), dur: 1.9, ease: ease.move });
  tl.tween(ring, 0, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.move });
  tl.set(blur, 0, voice.end(4) + 0.7);

  // line 5: measure it. Store the first pair alone, then keep writing; recall falls to 0.35
  const l5 = voice.at(5);
  tl.tween(shelves, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(pile, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(counterIn, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(gx, G2.x, { at: l5 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(recLbl, 1, { at: voice.on(5, 'computed'), dur: 0.5, ease: ease.enter });
  tl.tween(drain, 0, { at: voice.on(5, 'computed') + 0.2, dur: 0.8, ease: ease.move });
  tl.set(tok, 0, voice.on(5, 'We') - 0.05);
  tl.set(drain, 1, voice.on(5, 'We'));
  tl.tween(tok, 1, { at: voice.on(5, 'store'), dur: 0.6, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(5, 'first pair'), dur: 0.4, ease: ease.enter });
  tl.tween(chartIn, 1, { at: voice.on(5, 'store'), dur: 0.5, ease: ease.enter });
  tl.tween(readOutIn, 1, { at: voice.on(5, 'store'), dur: 0.5, ease: ease.enter });
  tl.tween(third, 1, { at: voice.on(5, 'about'), dur: 0.4, ease: ease.enter });
  tl.tween(third, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(tok, 24, { at: voice.on(5, 'keep writing'), dur: voice.after(5, 'third') - voice.on(5, 'keep writing'), ease: ease.linear });

  // line 6: something must go. What, and on whose terms? A paper says the forgetting was wired wrong
  const l6 = voice.at(6);
  tl.tween(chartIn, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(ring, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(compact, 1, { at: l6 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(q1, 1, { at: voice.on(6, 'forgotten'), dur: 0.5, ease: ease.enter });
  tl.tween(q2, 1, { at: voice.on(6, 'on whose'), dur: 0.5, ease: ease.enter });
  tl.tween(q1, 0, { at: voice.on(6, 'A paper') - 0.35, dur: 0.35, ease: ease.move });
  tl.tween(q2, 0, { at: voice.on(6, 'A paper') - 0.35, dur: 0.35, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(6, 'A paper'), dur: 0.7, ease: ease.enter });
  tl.tween(knobs, 1, { at: voice.on(6, 'argues'), dur: 0.6, ease: ease.enter });
  tl.tween(wire, 1, { at: voice.on(6, 'wired'), dur: 0.4, ease: ease.enter });
  tl.tween(readOutIn, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.move });

  // line 7: two decisions: the wire is cut, the dials part, and then they disagree
  tl.tween(split, 1, { at: voice.on(7, 'Erasing'), dur: 1.0, ease: ease.move });
  tl.tween(defs, 1, { at: voice.on(7, 'two different'), dur: 0.5, ease: ease.enter });
  tl.tween(card, 0, { at: voice.on(7, 'This book') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(why, 1, { at: voice.on(7, 'This book'), dur: 0.6, ease: ease.enter });
  tl.tween(disagree, 1, { at: voice.on(7, 'finally'), dur: 1.1, ease: ease.move });

  return {
    tl, cam, life, cacheIn, slots0, scan, cacheTxt, count, countIn, slots1, ctxEq, cost, costOut, fold, gridIn, gx,
    matTag, pulse, tokCount, tokCountIn, stream, tok, kvIn, eqIn, chanLbl, shelves, pile, ghost, ring, blur, counterIn,
    drain, recLbl, linLbl, third, chartIn, compact, readOutIn, q1, q2, card, knobs, wire, split, defs, why, disagree,
  };
}
const scene = buildScene();

const valColor = (v: number, scale = 0.6) => mix(NAVY, v >= 0 ? POS : NEG, Math.pow(clamp01(Math.abs(v) / scale), 0.7));

function Cache({ s }: { s: SceneState }) {
  const cacheIn = s.get(scene.cacheIn);
  const fold = s.get(scene.fold);
  if (cacheIn <= 0 || fold >= 1) return null;
  const n0 = s.get(scene.slots0);
  const n1 = s.get(scene.slots1);
  const scan = s.get(scene.scan);
  const life = s.get(scene.life);
  const out: ReactNode[] = [];
  const scanIdx = scan > 0 && scan < 1 ? scan * 25 - 0.5 : -10;
  const pitch = PITCH;
  for (let c = 0; c < 2; c++) {
    const n = c === 0 ? n0 : n1;
    for (let i = 0; i < 24; i++) {
      const u = clamp01(n - i);
      if (u <= 0) continue;
      const idx = c * 24 + i;
      const f = smooth(clamp01(fold * 1.6 - hash(idx, 3) * 0.6));
      const land = smooth(u);
      const flash = c === 0 ? clamp01(1 - (n - i - 1) * 0.8) : clamp01(1 - (n - i - 1) * 0.8);
      const lit = Math.max(flash * 0.8, Math.exp(-((i - scanIdx) ** 2) / 1.2) * (c === 0 ? 1 : 0));
      const x0 = COL_X[c];
      const y0 = slotY(i) - (1 - land) * 36;
      const tgt = FOLD_TARGET[idx];
      const tx = G1.x + (tgt % 8) * pitch + 3.5;
      const ty = G1.y + Math.floor(tgt / 8) * pitch + 3.5;
      const kc = mix('#1b3a66', '#5fb0ff', 0.45 + 0.4 * hash(idx, 1) + lit * 0.4);
      const vc = mix('#3a3320', '#e9c46a', 0.35 + 0.35 * hash(idx, 2) + lit * 0.5);
      const op = land * (1 - smooth(clamp01((fold - 0.75) * 4)));
      if (f <= 0) {
        out.push(<rect key={`k${idx}`} x={x0} y={y0} width={KEY_W} height={SLOT_H} rx={3} fill={kc} opacity={op} />);
        out.push(<rect key={`v${idx}`} x={x0 + KEY_W + 6} y={y0} width={VAL_W} height={SLOT_H} rx={3} fill={vc} opacity={op} />);
      } else {
        const w = lerp(SLOT_W, 37, f);
        const h = lerp(SLOT_H, 37, f);
        out.push(
          <rect key={`f${idx}`} x={lerp(x0, tx, f)} y={lerp(y0, ty, f)} width={w} height={h} rx={lerp(3, 6, f)} fill={mix('#3c6fae', '#244a7a', f)} opacity={op} />,
        );
      }
    }
  }
  // the question and the arrow that looks back through every slot
  const qOp = cacheIn * (1 - smooth(clamp01(fold * 3)));
  const scanY = slotY(0) + SLOT_H - scan * (slotY(0) + SLOT_H - slotY(23));
  const arrowOn = scan > 0 ? 1 - smooth(clamp01((scan - 1) * 4)) : 0;
  const txt = s.get(scene.cacheTxt);
  const breathe = 0.5 + 0.5 * Math.sin(life * 3);
  return (
    <g opacity={cacheIn}>
      {out}
      <g opacity={qOp}>
        <rect x={140} y={452} width={132} height={40} rx={20} fill="#16233b" stroke={POS_LIT} strokeWidth={2} />
        <Label x={206} y={480} size={22} anchor="middle" color={POS_LIT} weight={600}>
          question
        </Label>
        {arrowOn > 0 && (
          <g opacity={arrowOn}>
            <path d={`M272,472 L286,472 L286,${scanY}`} fill="none" stroke={POS_LIT} strokeWidth={3} strokeLinecap="round" />
            <path d={`M278,${scanY + 10} L286,${scanY - 2} L294,${scanY + 10}`} fill="none" stroke={POS_LIT} strokeWidth={3} strokeLinecap="round" />
            <circle cx={286} cy={scanY} r={9 + 3 * breathe} fill={POS} opacity={0.35} />
          </g>
        )}
        <Label x={COL_X[0] + KEY_W / 2} y={slotY(23) - 16} size={24} anchor="middle" color={SOFT} opacity={1 - smooth(clamp01(fold * 4))}>
          key
        </Label>
        <Label x={COL_X[0] + KEY_W + 6 + VAL_W / 2} y={slotY(23) - 16} size={24} anchor="middle" color={SOFT} opacity={1 - smooth(clamp01(fold * 4))}>
          value
        </Label>
      </g>
      <g opacity={txt}>
        <Label x={720} y={210} size={36} weight={600}>
          softmax attention
        </Label>
        <Label x={720} y={256} size={26} color={SOFT}>
          the cache: every key and value
        </Label>
        <Label x={720} y={316} size={24} color={DIM}>
          key: what it is filed under
        </Label>
        <Label x={720} y={352} size={24} color={DIM}>
          value: what it holds
        </Label>
      </g>
    </g>
  );
}

function Doubling({ s }: { s: SceneState }) {
  const inU = s.get(scene.countIn) * (1 - s.get(scene.costOut));
  if (inU <= 0.001) return null;
  const count = Math.round(s.get(scene.count));
  const eq = s.get(scene.ctxEq);
  const cost = s.get(scene.cost);
  const barW = 330;
  return (
    <g opacity={inU}>
      <Label x={800} y={230} size={112} weight={700} color={INK} family="ui-monospace, SFMono-Regular, Menlo, monospace">
        {count}
      </Label>
      <Label x={800 + (count >= 10 ? 150 : 80)} y={230} size={34} color={SOFT}>
        slots
      </Label>
      <Label x={800} y={290} size={30} color={SOFT} opacity={eq}>
        2 × context = 2 × cache
      </Label>
      <ExampleTag x={800} y={326} text="an example" anchor="start" opacity={eq} />
      {cost > 0.001 && (
        <g>
          <Label x={800} y={392} size={26} color={TROUBLE} opacity={smooth(cost * 2)}>
            memory cost
          </Label>
          <rect x={800} y={410} width={barW} height={30} rx={6} fill="#22161c" opacity={smooth(cost * 2)} />
          <rect x={800} y={410} width={barW * cost} height={30} rx={6} fill={TROUBLE} />
          <line x1={800 + barW / 2} y1={404} x2={800 + barW / 2} y2={446} stroke={INK} strokeWidth={2} opacity={0.7 * smooth(cost * 2)} />
          <Label x={800 + barW / 2} y={474} size={21} anchor="middle" color={DIM} opacity={smooth(cost * 2)}>
            at 24
          </Label>
          <Label x={800 + barW} y={474} size={21} anchor="end" color={DIM} opacity={smooth((cost - 0.8) * 5)}>
            at 48
          </Label>
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const gridIn = s.get(scene.gridIn);
  const gxv = s.get(scene.gx);
  const tok = s.get(scene.tok);
  const drain = s.get(scene.drain);
  const pulse = s.get(scene.pulse);
  const kvIn = s.get(scene.kvIn);
  const ring = s.get(scene.ring);
  const blur = s.get(scene.blur);
  const ghost = s.get(scene.ghost);

  // the state's values: token 1 is wiped in corner to corner, later tokens blend in
  let values: Mat;
  if (tok <= 1) {
    values = FIRST.map((r, i) => r.map((v, j) => v * smooth(clamp01(tok * 2.2 - (i + j) / 14 * 1.2))));
  } else values = stateAt(tok);
  const curTok = Math.max(1, Math.min(T, Math.ceil(tok - 0.001)));
  const shownTok = tok < 0.02 ? 0 : Math.min(T, Math.round(tok < 1 ? 1 : Math.floor(tok + 0.5)));

  // the sliding light across the slab
  const sweepX = ((life * 90) % 1400) - 300;

  const gridNodes: ReactNode[] = [];
  // key column and value row of the token being written
  if (kvIn > 0.001) {
    const k = KEYS[curTok - 1];
    const v = VALS[curTok - 1];
    const slide = 1 - smooth(kvIn);
    for (let i = 0; i < D; i++) {
      gridNodes.push(
        <rect key={`kc${i}`} x={gxv - 50 - slide * 30} y={G1.y + i * PITCH + 4} width={34} height={36} rx={6} fill={valColor(k[i])} stroke={POS_LIT} strokeOpacity={0.5} strokeWidth={1.2} opacity={kvIn} />,
      );
      gridNodes.push(
        <rect key={`vr${i}`} x={gxv + i * PITCH + 4} y={G1.y - 58 - slide * 30} width={36} height={34} rx={6} fill={valColor(v[i])} stroke={POS_LIT} strokeOpacity={0.5} strokeWidth={1.2} opacity={kvIn} />,
      );
    }
  }
  // the 24th write, hovering, then landing on top of everything already there
  if (ghost > 0.001 && ghost < 2) {
    const P = outer(KEYS[23], VALS[23]);
    const u = ghost <= 1 ? smooth(ghost) : 1;
    const drop = ghost <= 1 ? 0 : smooth(ghost - 1);
    const dy = -70 * (1 - drop);
    const op = ghost <= 1 ? u * 0.9 : 0.9 * (1 - drop);
    for (let i = 0; i < D; i++)
      for (let j = 0; j < D; j++)
        gridNodes.push(
          <rect key={`gh${i}-${j}`} x={gxv + j * PITCH + 8} y={G1.y + i * PITCH + 8 + dy} width={28} height={28} rx={5} fill={valColor(P[i][j], 0.35)} stroke={INK} strokeOpacity={0.25} opacity={op} />,
        );
  }
  // the first pair's strongest cells, outlined; in line 4 they smear away
  if (ring > 0.001) {
    for (const c of FIRST_CELLS) {
      const jx = (hash(c.i, c.j, 1) - 0.5) * 14 * blur;
      const jy = (hash(c.i, c.j, 2) - 0.5) * 14 * blur;
      const grow = 8 * blur;
      gridNodes.push(
        <rect
          key={`r${c.i}-${c.j}`}
          x={gxv + c.j * PITCH + 1 - grow / 2 + jx}
          y={G1.y + c.i * PITCH + 1 - grow / 2 + jy}
          width={42 + grow}
          height={42 + grow}
          rx={8 + grow / 2}
          fill="none"
          stroke={POS_LIT}
          strokeWidth={3 + 5 * blur}
          opacity={ring * (1 - 0.88 * blur)}
        />,
      );
    }
    gridNodes.push(
      <Label key="rl" x={gxv - 14} y={G1.y - 30} size={24} color={POS_LIT} weight={600} opacity={ring * (1 - blur)}>
        first pair
      </Label>,
    );
  }

  // the token stream that the fixed grid swallows
  const streamU = s.get(scene.stream);
  const streamNodes: ReactNode[] = [];
  if (streamU > 0 && streamU < 1) {
    for (let d = 0; d < 22; d++) {
      const u = clamp01(streamU * 1.6 - d / 22 * 0.6) ;
      if (u <= 0 || u >= 1) continue;
      const tgt = Math.floor(hash(d, 9) * 64);
      const tx = G1.x + (tgt % 8) * PITCH + 22;
      const ty = G1.y + Math.floor(tgt / 8) * PITCH + 22;
      const sx = 860;
      const sy = 380 + (hash(d, 4) - 0.5) * 40;
      const e = smooth(u);
      streamNodes.push(<circle key={`st${d}`} cx={lerp(sx, tx, e)} cy={lerp(sy, ty, e) - Math.sin(e * Math.PI) * 50} r={5} fill={POS_LIT} opacity={Math.sin(u * Math.PI)} />);
    }
  }

  const matTag = s.get(scene.matTag);
  const tcIn = s.get(scene.tokCountIn);
  const eqIn = s.get(scene.eqIn);
  const chanLbl = s.get(scene.chanLbl);
  const counterIn = s.get(scene.counterIn);
  const shelves = s.get(scene.shelves);
  const pile = s.get(scene.pile);

  // the recall readout
  const recLbl = s.get(scene.recLbl);
  const chartIn = s.get(scene.chartIn);
  const compact = smooth(s.get(scene.compact));
  const roIn = s.get(scene.readOutIn);
  const rTok = Math.max(1, tok);
  const rec = recallAt(rTok);
  const chartNodes: ReactNode[] = [];
  if (chartIn > 0.001) {
    const pts: string[] = [];
    const upto = Math.min(T, rTok);
    for (let t = 1; t <= Math.floor(upto); t++) pts.push(`${chX(t)},${chY(RECALL[t])}`);
    if (upto % 1 > 0) pts.push(`${chX(upto)},${chY(rec)}`);
    chartNodes.push(
      <g key="chart" opacity={chartIn}>
        <line x1={CH.x0} y1={CH.y0} x2={CH.x1} y2={CH.y0} stroke={FAINT} strokeWidth={2} />
        <line x1={CH.x0} y1={chY(1)} x2={CH.x1} y2={chY(1)} stroke={FAINT} strokeWidth={1.5} strokeDasharray="4 6" />
        <Label x={CH.x0 - 10} y={chY(1) + 8} size={21} anchor="end" color={DIM}>1.00</Label>
        <Label x={CH.x0 - 10} y={CH.y0 + 8} size={21} anchor="end" color={DIM}>0</Label>
        {[1, 24].map((t) => (
          <Label key={t} x={chX(t)} y={CH.y0 + 30} size={21} anchor="middle" color={DIM}>{t}</Label>
        ))}
        <Label x={(CH.x0 + CH.x1) / 2} y={CH.y0 + 30} size={21} anchor="middle" color={DIM}>tokens written</Label>
        <polyline points={pts.join(' ')} fill="none" stroke={TROUBLE} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={chX(upto)} cy={chY(rec)} r={8} fill={TROUBLE} />
        <circle cx={chX(upto)} cy={chY(rec)} r={16} fill={TROUBLE} opacity={0.25} />
      </g>,
    );
  }
  // readout position: big under its label, then small in the top-right corner
  const roX = lerp(600, 1210, compact);
  const roY = lerp(250, 150, compact);
  const roSize = lerp(120, 64, compact);
  const roAnchor = compact > 0.5 ? 'end' : 'start';

  // the two knobs
  const knobs = s.get(scene.knobs);
  const wire = s.get(scene.wire);
  const split = smooth(s.get(scene.split));
  const defs = s.get(scene.defs);
  const why = s.get(scene.why);
  const dis = smooth(s.get(scene.disagree));
  const card = s.get(scene.card);
  const q1 = s.get(scene.q1);
  const q2 = s.get(scene.q2);
  const kE = lerp(810, 770, split);
  const kW = lerp(1050, 1090, split);
  const KY = 408;
  const eVal = lerp(0.5, 0.88, dis);
  const wVal = lerp(0.5, 0.18, dis);
  const spark = 0.5 + 0.5 * Math.sin(life * 9);

  return (
    <Camera {...s.get(scene.cam)}>
      <Cache s={s} />
      <Doubling s={s} />
      <StateGrid id={ID} x={gxv} y={G1.y} values={values} heat={HEAT} opacity={gridIn} life={life} pulse={pulse} cellsIn={drain}>
        <defs>
          <linearGradient id={`${ID}-sweep`} gradientUnits="userSpaceOnUse" x1={sweepX} y1={0} x2={sweepX + 260} y2={260}>
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0} />
            <stop offset="50%" stopColor="#ffffff" stopOpacity={0.06} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect x={gxv - 14} y={G1.y - 14} width={380} height={380} rx={16} fill={`url(#${ID}-sweep)`} />
      </StateGrid>
      {gridIn > 0.001 && <g opacity={gridIn}>{gridNodes}</g>}
      {streamNodes}

      {/* line 2: one fixed matrix, however many tokens */}
      <Label x={800} y={190} size={36} weight={600} opacity={s.get(scene.linLbl)}>linear attention</Label>
      <g opacity={matTag}>
        <Label x={800} y={236} size={28} color={SOFT}>one matrix, 8 × 8 = 64 cells</Label>
      </g>
      <g opacity={tcIn}>
        <Label x={800} y={318} size={26} color={DIM}>tokens</Label>
        <Label x={800} y={420} size={104} weight={700} family="ui-monospace, SFMono-Regular, Menlo, monospace">{s.get(scene.tokCount)}</Label>
        <ExampleTag x={800} y={462} text="made-up counts, same size" anchor="start" />
      </g>

      {/* line 3: the write rule, the counter, the channel names */}
      <g opacity={eqIn}>
        <Label x={800} y={200} size={30} weight={600}>state = state + key × value</Label>
        <Label x={800} y={240} size={22} color={DIM}>key column × value row</Label>
      </g>
      <g opacity={kvIn * (1 - chanLbl)}>
        <Label x={G1.x - 33} y={G1.y - 24} size={24} anchor="middle" color={POS_LIT} weight={600}>key</Label>
        <Label x={G1.x + 8 * PITCH + 14} y={G1.y - 34} size={24} color={POS_LIT} weight={600}>value</Label>
      </g>
      <g opacity={chanLbl}>
        <text x={G1.x - 72} y={G1.y + 4 * PITCH} fontSize={24} fontFamily={ui} fill={POS_LIT} fontWeight={600} textAnchor="middle" transform={`rotate(-90 ${G1.x - 72} ${G1.y + 4 * PITCH})`}>
          8 key channels
        </text>
        <Label x={G1.x + 8 * PITCH + 14} y={G1.y - 34} size={24} color={POS_LIT} weight={600}>8 value channels</Label>
      </g>
      <g opacity={counterIn}>
        <Label x={800} y={322} size={26} color={DIM}>token</Label>
        <Label x={800} y={424} size={104} weight={700} family="ui-monospace, SFMono-Regular, Menlo, monospace">{shownTok}</Label>
        <ExampleTag x={800} y={464} text="an example" anchor="start" />
      </g>
      <g opacity={shelves}>
        <Label x={800} y={200} size={36} weight={600}>no free shelves</Label>
      </g>
      <g opacity={pile}>
        <Label x={800} y={244} size={28} color={SOFT}>writes pile on top</Label>
      </g>

      {/* line 5: recall of the first pair */}
      <g opacity={recLbl * (1 - compact)}>
        <Label x={600} y={132} size={30} weight={600}>recall of the first pair</Label>
      </g>
      <ExampleTag x={1180} y={132} text="an example, computed" opacity={recLbl * (1 - compact)} />
      {chartNodes}
      {roIn > 0.001 && (
        <g opacity={roIn}>
          <Label x={roX} y={roY} size={roSize} weight={700} anchor={roAnchor} color={rec > 0.9 ? INK : mix('#e6edf6', TROUBLE, clamp01((1 - rec) * 1.6))} family="ui-monospace, SFMono-Regular, Menlo, monospace">
            {rec.toFixed(2)}
          </Label>
          <Label x={1210} y={88} size={22} anchor="end" color={DIM} opacity={compact}>recall of the first pair</Label>
          <Label x={roX + 320} y={roY} size={30} color={SOFT} opacity={s.get(scene.third)}>about a third</Label>
        </g>
      )}

      {/* line 6: the questions, the paper, the wired knobs */}
      <Label x={660} y={290} size={48} weight={600} opacity={q1}>what gets forgotten?</Label>
      <Label x={660} y={350} size={36} color={SOFT} opacity={q2}>on whose terms?</Label>
      {card > 0.001 && (
        <g opacity={card} transform={`translate(${(1 - smooth(card)) * 60}, 0)`}>
          <rect x={640} y={168} width={580} height={122} rx={14} fill="#111a2c" stroke="#3a4a68" strokeWidth={1.5} />
          <Label x={666} y={208} size={28} weight={600}>Decoupling Erase and Write</Label>
          <Label x={666} y={244} size={28} weight={600}>in Linear Attention</Label>
          <Label x={666} y={276} size={21} color={DIM}>arXiv:2605.22791 · May 2026</Label>
        </g>
      )}
      {knobs > 0.001 && (
        <g opacity={knobs}>
          {/* the wire that ties them; it parts when the line says they are two decisions */}
          {split < 0.999 ? (
            <g>
              <path d={`M${kE + 50},${KY} L${lerp(930, 900, split)},${KY}`} stroke={wire > 0 ? mix('#5a6478', TROUBLE, wire) : '#5a6478'} strokeWidth={6} strokeLinecap="round" opacity={1 - split} />
              <path d={`M${lerp(930, 960, split)},${KY} L${kW - 50},${KY}`} stroke={wire > 0 ? mix('#5a6478', TROUBLE, wire) : '#5a6478'} strokeWidth={6} strokeLinecap="round" opacity={1 - split} />
              {wire > 0.01 && split < 0.5 && <circle cx={930} cy={KY} r={18 + 8 * spark} fill={TROUBLE} opacity={0.3 * wire * (1 - split * 2)} />}
            </g>
          ) : null}
          <Dial id={`${ID}-de`} cx={kE} cy={KY} r={50} value={eVal} color={ERASE} lit={ERASE_LIT} />
          <Dial id={`${ID}-dw`} cx={kW} cy={KY} r={50} value={wVal} color={WRITE} lit={WRITE_LIT} />
          <Label x={kE} y={340} size={32} weight={600} anchor="middle" color={ERASE_LIT}>erase</Label>
          <Label x={kW} y={340} size={32} weight={600} anchor="middle" color={WRITE_LIT}>write</Label>
          <Label x={kE} y={490} size={23} anchor="middle" color={SOFT} opacity={defs}>remove old content</Label>
          <Label x={kW} y={490} size={23} anchor="middle" color={SOFT} opacity={defs}>put in new content</Label>
        </g>
      )}
      <Label x={930} y={210} size={56} weight={700} anchor="middle" opacity={why}>Why one decision?</Label>
    </Camera>
  );
}
export const vizScene = () => scene;
