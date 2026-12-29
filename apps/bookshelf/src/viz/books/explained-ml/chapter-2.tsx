// Machine Learning, chapter 2: one tiny network drawn large as a chain of glass nodes with three dials above it —
// sky-blue numbers flow forward, rose blame flows back, the dials turn, and the loss falls in the corner.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { DIM, FONT, Glow, INK, Label, MONO, RIGHT, ROSE, SKY, Ticket, VIOLET, clamp, lerp, mix, pathD } from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ml-2';

// ───────────────────────── the example network, solved (the book's own numbers) ─────────────────────────
// z = w1·x + b, h = max(0, z), ŷ = w2·h, loss = ½(ŷ − target)², η = 0.4, the bias held at −0.2.
const X_IN = 1.5;
const B = -0.2;
const TARGET = 1;
const ETA = 0.4;
interface Lap {
  w1: number;
  w2: number;
  z: number;
  h: number;
  yhat: number;
  loss: number;
  gY: number;
  gW2: number;
  gH: number;
  gW1: number;
}
const LAPS: Lap[] = (() => {
  const out: Lap[] = [];
  let w1 = 0.8;
  let w2 = 1.2;
  for (let k = 0; k < 4; k++) {
    const z = w1 * X_IN + B;
    const h = Math.max(0, z);
    const yhat = w2 * h;
    const gY = yhat - TARGET;
    const gW2 = gY * h;
    const gH = gY * w2;
    const gW1 = gH * (z > 0 ? 1 : 0) * X_IN;
    out.push({ w1, w2, z, h, yhat, loss: (gY * gY) / 2, gY, gW2, gH, gW1 });
    w1 -= ETA * gW1;
    w2 -= ETA * gW2;
  }
  return out;
})();
const f2 = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);

// ───────────────────────── layout ─────────────────────────
const NY = 312; // the chain
const LANE = 416; // blame's lane
const CHIP = 374; // local-slope badges under the nodes
const NR = 44;
const IN = 92;
const M1 = 252;
const AD = 432;
const CL = 612;
const M2 = 792;
const PRED = 980;
const LOSS = 1162;
const DY = 160; // dials
const DR = 42;
const FROW = 482;
const FROW2 = 526;
const NODES = [
  { x: M1, sym: '×' },
  { x: AD, sym: '+' },
  { x: CL, sym: 'clamp' },
  { x: M2, sym: '×' },
  { x: LOSS, sym: '=?' },
];
// where forward tickets stand: the input, after the add, after the clamp, the prediction
const FST = [IN, (AD + CL) / 2, (CL + M2) / 2, PRED];
// where blame stands: the loss, the prediction, the second multiply, the clamp, the first multiply
const BST = [LOSS, PRED, M2, CL, M1];

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  const chain = tl.channel('chain', 0);
  const nodeTag = tl.channel('nodeTag', 0); // how many node names are shown (0..4)
  const tagsOut = tl.channel('tagsOut', 0);
  const inU = tl.channel('inU', 0);
  const dials = tl.channel('dials', 0);
  const wGlow = tl.channel('wGlow', 0);
  const bGlow = tl.channel('bGlow', 0);
  const predU = tl.channel('predU', 0);
  const scoreU = tl.channel('scoreU', 0);
  const example = tl.channel('example', 0);
  const fwd = tl.channel('fwd', 0);
  const fwdOut = tl.channel('fwdOut', 0);
  const f1 = tl.channel('f1', 0); // formula: z = …
  const actU = tl.channel('actU', 0);
  const f3 = tl.channel('f3', 0); // prediction formula
  const gap = tl.channel('gap', 0);
  const lossF = tl.channel('lossF', 0);
  const big = tl.channel('big', 0);
  const bigVal = tl.channel('bigVal', LAPS[0].loss);
  const flip = tl.channel('flip', 0);
  const blameU = tl.channel('blameU', 0);
  const bwd = tl.channel('bwd', 0);
  const bwdOut = tl.channel('bwdOut', 0);
  const fb = tl.channel('fb', 0); // formula: first piece
  const chips = tl.channel('chips', 0);
  const w2Hi = tl.channel('w2Hi', 0);
  const actLink = tl.channel('actLink', 0);
  const g2 = tl.channel('g2', 0);
  const fg2 = tl.channel('fg2', 0);
  const spot = tl.channel('spot', 0);
  const fc1 = tl.channel('fc1', 0);
  const chainRule = tl.channel('chainRule', 0);
  const fc2 = tl.channel('fc2', 0);
  const g1 = tl.channel('g1', 0);
  const nudge = tl.channel('nudge', 0); // dial values: 0 = lap 1, 1 = lap 2, 2 = lap 3
  const upd = tl.channel('upd', 0);
  const lrTag = tl.channel('lrTag', 0);
  const plot = tl.channel('plot', 0);
  const dots = tl.channel('dots', 0);
  const steps = tl.channel('steps', 0);
  const stream = tl.channel('stream', 0);
  const streamU = tl.channel('streamU', 0);
  const loop = tl.channel('loop', 0);
  const tf = tl.channel('tf', 0);

  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · a chain of tiny computations
  tl.tween(chain, 1, { at: 0, dur: voice.on(0, 'computations'), ease: ease.draw });
  (['multiply', 'add', 'clamp', 'compare'] as const).forEach((w, i) =>
    tl.tween(nodeTag, i + 1, { at: voice.on(0, w) - 0.05, dur: 0.4, ease: ease.enter }),
  );

  // 1 · input, three knobs, a prediction, a score
  tl.tween(inU, 1, { at: voice.on(1, 'an input'), dur: 0.6, ease: ease.pop });
  tl.tween(example, 1, { at: voice.on(1, 'an input'), dur: 0.6, ease: ease.enter });
  tl.tween(dials, 1, { at: voice.on(1, 'three knobs'), dur: 0.8, ease: ease.pop });
  tl.tween(wGlow, 1, { at: voice.on(1, 'two weights'), dur: 0.4, ease: ease.enter });
  tl.tween(wGlow, 0, { at: voice.on(1, 'bias'), dur: 0.5, ease: ease.move });
  tl.tween(bGlow, 1, { at: voice.on(1, 'bias'), dur: 0.4, ease: ease.enter });
  tl.tween(bGlow, 0, { at: voice.on(1, 'prediction'), dur: 0.5, ease: ease.move });
  tl.tween(predU, 1, { at: voice.on(1, 'prediction'), dur: 0.5, ease: ease.enter });
  tl.tween(scoreU, 1, { at: voice.on(1, 'score'), dur: 0.5, ease: ease.enter });
  tl.tween(tagsOut, 1, { at: voice.after(2, 'flow'), dur: 0.5, ease: ease.move });

  // 2 · forward: the numbers flow; w·x + b = 1; the activation waves it through
  tl.tween(fwd, 1, { at: voice.on(2, 'numbers'), dur: 1.2, ease: ease.move });
  tl.tween(f1, 1, { at: voice.on(2, 'weight'), dur: 0.3, ease: ease.enter });
  tl.tween(f1, 2, { at: voice.on(2, 'times'), dur: 0.3, ease: ease.enter });
  tl.tween(f1, 3, { at: voice.on(2, 'input'), dur: 0.3, ease: ease.enter });
  tl.tween(f1, 4, { at: voice.on(2, 'plus bias'), dur: 0.3, ease: ease.enter });
  tl.tween(f1, 5, { at: voice.on(2, 'one') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(actU, 1, { at: voice.on(2, 'activation'), dur: 0.5, ease: ease.enter });
  tl.tween(fwd, 2, { at: voice.on(2, 'waves'), dur: 0.8, ease: ease.move });
  tl.tween(f1, 0, { at: voice.end(2) + 0.5, dur: 0.4, ease: ease.move });
  tl.tween(actU, 0, { at: voice.end(2) + 0.5, dur: 0.4, ease: ease.move });

  // 3 · the prediction lands; the target; the loss scores the miss
  tl.tween(fwd, 3, { at: voice.on(3, 'prediction') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(f3, 1, { at: voice.on(3, 'lands'), dur: 0.4, ease: ease.enter });
  tl.tween(f3, 0, { at: voice.on(3, 'target') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(gap, 1, { at: voice.on(3, 'target'), dur: 0.6, ease: ease.enter });
  tl.tween(lossF, 1, { at: voice.on(3, 'half'), dur: 0.5, ease: ease.enter });
  tl.tween(big, 1, { at: voice.on(3, 'about'), dur: 0.6, ease: ease.pop });
  tl.tween(gap, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(lossF, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // 4 · backward: blame flows the other way; the first piece
  tl.tween(flip, 1, { at: voice.on(4, 'Backward'), dur: 0.6, ease: ease.move });
  tl.tween(blameU, 1, { at: voice.on(4, 'blame'), dur: 1.0, ease: ease.move });
  tl.tween(fb, 1, { at: voice.on(4, 'prediction'), dur: 0.3, ease: ease.enter });
  tl.tween(bwd, 1, { at: voice.on(4, 'prediction'), dur: 1.2, ease: ease.move });
  tl.tween(fb, 2, { at: voice.on(4, 'point two') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(fb, 0, { at: voice.on(5, 'local slope') + 0.2, dur: 0.4, ease: ease.move });

  // 5 · each edge multiplies by its local slope; the second weight's gradient
  tl.tween(chips, 1, { at: voice.on(5, 'multiplies'), dur: 1.0, ease: ease.enter });
  tl.tween(w2Hi, 1, { at: voice.on(5, 'second weight'), dur: 0.5, ease: ease.enter });
  tl.tween(actLink, 1, { at: voice.on(5, 'activation'), dur: 0.6, ease: ease.draw });
  tl.tween(fg2, 1, { at: voice.on(5, 'point two'), dur: 0.3, ease: ease.enter });
  tl.tween(g2, 1, { at: voice.on(5, 'times one'), dur: 0.7, ease: ease.move });
  tl.tween(actLink, 0, { at: voice.end(5) + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(w2Hi, 0, { at: voice.end(5) + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(fg2, 0, { at: voice.on(6, 'chain rule') - 0.4, dur: 0.4, ease: ease.move });

  // 6 · no node sees the whole; the chain rule stitches; 0.36
  tl.tween(spot, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(bwd, 2, { at: voice.at(6), dur: 0.9, ease: ease.move });
  tl.tween(chainRule, 1, { at: voice.on(6, 'chain rule'), dur: 0.5, ease: ease.enter });
  tl.tween(fc1, 1, { at: voice.on(6, 'chain rule'), dur: 0.4, ease: ease.enter });
  tl.tween(bwd, 3, { at: voice.on(6, 'stitches'), dur: 0.8, ease: ease.move });
  tl.tween(bwd, 4, { at: voice.on(6, 'together'), dur: 1.1, ease: ease.move });
  tl.tween(fc1, 0, { at: voice.on(6, 'first weight') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(fc2, 1, { at: voice.on(6, 'first weight') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(fc2, 2, { at: voice.on(6, 'point three') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(g1, 1, { at: voice.on(6, 'point three'), dur: 0.7, ease: ease.move });
  tl.tween(spot, 0, { at: voice.end(6) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(chainRule, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(fc2, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(chips, 0, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(bwdOut, 1, { at: voice.end(6) + 0.2, dur: 0.5, ease: ease.move });

  // 7 · update: nudge each weight downhill by η × its gradient, η = 0.4
  tl.tween(nudge, 1, { at: voice.on(7, 'nudge'), dur: 1.4, ease: ease.move });
  tl.tween(upd, 1, { at: voice.on(7, 'learning rate'), dur: 0.4, ease: ease.enter });
  tl.tween(lrTag, 1, { at: voice.on(7, 'learning rate'), dur: 0.4, ease: ease.enter });
  tl.tween(upd, 2, { at: voice.on(7, 'point four') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(g1, 0, { at: voice.on(7, 'nudge'), dur: 0.9, ease: ease.move });
  tl.tween(g2, 0, { at: voice.on(7, 'nudge'), dur: 0.9, ease: ease.move });
  tl.tween(upd, 0, { at: voice.end(7) + 0.7, dur: 0.4, ease: ease.move });
  tl.tween(lrTag, 0, { at: voice.end(7) + 0.7, dur: 0.4, ease: ease.move });

  // 8 · the forward pass again; the loss falls 0.020 → 0.007; watch the corner
  tl.tween(fwdOut, 1, { at: voice.at(8) - 0.4, dur: 0.35, ease: ease.move });
  tl.set(fwd, 0, voice.at(8));
  tl.set(fwdOut, 0, voice.at(8));
  tl.set(bwdOut, 0, voice.at(8));
  tl.set(bwd, 0, voice.at(8));
  tl.tween(fwd, 3, { at: voice.at(8), dur: 1.3, ease: ease.linear });
  tl.tween(bigVal, LAPS[1].loss, { at: voice.on(8, 'cut'), dur: voice.after(8, 'seven') - voice.on(8, 'cut'), ease: ease.move });
  tl.tween(plot, 1, { at: voice.on(8, 'Watch'), dur: 0.9, ease: ease.move });
  tl.tween(dots, 2, { at: voice.on(8, 'Watch'), dur: 0.9, ease: ease.move });

  // 9 · again: forward, backward, nudge
  tl.tween(steps, 1, { at: voice.on(9, 'forward') - 0.05, dur: 0.3, ease: ease.enter });
  tl.set(fwd, 0, voice.on(9, 'forward'));
  tl.tween(fwd, 3, { at: voice.on(9, 'forward'), dur: 0.9, ease: ease.linear });
  tl.tween(steps, 2, { at: voice.on(9, 'backward') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(bwd, 4, { at: voice.on(9, 'backward'), dur: 0.85, ease: ease.linear });
  tl.tween(steps, 3, { at: voice.on(9, 'nudge') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(bwdOut, 1, { at: voice.on(9, 'nudge') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(nudge, 2, { at: voice.on(9, 'nudge'), dur: 1.0, ease: ease.move });
  tl.tween(steps, 0, { at: voice.end(9) + 0.4, dur: 0.4, ease: ease.move });

  // 10 · and faster: laps blur, the miss shrinks, 0.001
  tl.tween(fwdOut, 1, { at: voice.on(10, 'faster') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(streamU, 1, { at: voice.on(10, 'faster'), dur: 0.5, ease: ease.enter });
  tl.tween(stream, 40, { at: voice.on(10, 'faster'), dur: voice.duration - 0.9 - voice.on(10, 'faster'), ease: ease.linear });
  tl.tween(dots, 3, { at: voice.on(10, 'point zero zero one'), dur: 0.7, ease: ease.move });
  tl.set(fwd, 3, voice.on(10, 'point zero zero one'));
  tl.tween(fwdOut, 0, { at: voice.on(10, 'point zero zero one'), dur: 0.4, ease: ease.enter });

  // 11 · that's training; once per step; the base Transformer's 0.4 s per step
  tl.tween(loop, 1, { at: voice.on(11, 'once per step'), dur: 1.0, ease: ease.draw });
  tl.tween(tf, 1, { at: voice.on(11, '0.4') - 0.1, dur: 0.6, ease: ease.enter });

  return { tl, drift, chain, nodeTag, tagsOut, inU, dials, wGlow, bGlow, predU, scoreU, example, fwd, fwdOut, f1, actU, f3, gap, lossF, big, bigVal, flip, blameU, bwd, bwdOut, fb, chips, w2Hi, actLink, g2, fg2, spot, fc1, chainRule, fc2, g1, nudge, upd, lrTag, plot, dots, steps, stream, streamU, loop, tf };
}
const scene = buildScene();

// times the laps switch over
const T_LAP2 = voice.at(8);
const T_LAP3 = voice.on(10, 'point zero zero one');
const T_BWD2 = voice.on(9, 'backward');
const T_TF = voice.on(11, '0.4');
const T_HIDE = voice.on(6, 'only');
const T_LOOP = voice.on(11, 'once per step');
const T_FB = voice.on(4, 'point two') - 0.05;
const T_036 = voice.on(6, 'point three') - 0.05;
const T_024 = voice.on(6, 'chain rule');
const T_ETA = voice.on(7, 'point four') - 0.05;
const T_SPOT = voice.at(6);

// ───────────────────────── parts ─────────────────────────
function Node({ x, sym, op, glow, rose }: { x: number; sym: string; op: number; glow: number; rose: number }) {
  if (op <= 0) return null;
  const rim = mix('#9fb6d6', ROSE, rose);
  return (
    <g opacity={op}>
      <Glow x={x} y={NY} r={NR * 3} color={mix(SKY, ROSE, rose)} op={0.7 + glow * 0.9} />
      <circle cx={x} cy={NY} r={NR * 1.7} fill={mix(SKY, ROSE, rose)} opacity={0.13} />
      <circle cx={x} cy={NY} r={NR} fill={`url(#${ID}-glass)`} stroke={rim} strokeWidth={2.5 + glow * 1.5} />
      <ellipse cx={x - NR * 0.25} cy={NY - NR * 0.5} rx={NR * 0.5} ry={NR * 0.2} fill="#ffffff" opacity={0.12} />
      {sym === 'clamp' ? (
        <path d={`M${x - 20},${NY + 9}L${x},${NY + 9}L${x + 18},${NY - 12}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      ) : sym === '×' ? (
        <path d={`M${x - 11},${NY - 11}L${x + 11},${NY + 11}M${x + 11},${NY - 11}L${x - 11},${NY + 11}`} stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
      ) : sym === '+' ? (
        <path d={`M${x - 14},${NY}L${x + 14},${NY}M${x},${NY - 14}L${x},${NY + 14}`} stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
      ) : (
        <g>
          {/* compare: two bars side by side, one longer */}
          <rect x={x - 18} y={NY - 12} width={36} height={8} rx={3} fill={SKY} />
          <rect x={x - 18} y={NY + 4} width={28} height={8} rx={3} fill={RIGHT} />
        </g>
      )}
    </g>
  );
}

function Dial({ x, value, name, op, glow, grad }: { x: number; value: number; name: string; op: number; glow: number; grad?: string }) {
  if (op <= 0) return null;
  const a0 = -225;
  const span = 270;
  const ang = a0 + ((value + 0.5) / 2) * span; // the dial reads −0.5 … 1.5
  const rad = (d: number) => (d * Math.PI) / 180;
  const arc = (r: number, from: number, to: number) => {
    const p0: Pt = [x + r * Math.cos(rad(from)), DY + r * Math.sin(rad(from))];
    const p1: Pt = [x + r * Math.cos(rad(to)), DY + r * Math.sin(rad(to))];
    return `M${p0[0]},${p0[1]}A${r},${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p1[0]},${p1[1]}`;
  };
  const zero = a0 + (0.5 / 2) * span;
  return (
    <g opacity={op}>
      <Glow x={x} y={DY} r={DR * 2.4} color={VIOLET} op={glow} />
      <line x1={x} y1={DY + DR + 6} x2={x} y2={NY - NR - 4} stroke="#6b7a93" strokeWidth={2} strokeDasharray="3 5" />
      <path d={arc(DR + 9, a0, a0 + span)} fill="none" stroke="#334155" strokeWidth={6} strokeLinecap="round" />
      <path d={value >= 0 ? arc(DR + 9, zero, Math.max(zero + 0.1, ang)) : arc(DR + 9, ang, zero)} fill="none" stroke={VIOLET} strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={DY} r={DR} fill={`url(#${ID}-knob)`} stroke={mix('#94a3b8', VIOLET, glow)} strokeWidth={2} />
      <line x1={x + (DR - 14) * Math.cos(rad(ang))} y1={DY + (DR - 14) * Math.sin(rad(ang))} x2={x + (DR - 3) * Math.cos(rad(ang))} y2={DY + (DR - 3) * Math.sin(rad(ang))} stroke={VIOLET} strokeWidth={5} strokeLinecap="round" />
      {name.length > 3 || !name ? (
        <text x={x} y={DY + 8} textAnchor="middle" fontSize={23} fontWeight={700} fontFamily={MONO} fill={INK}>
          {f2(value)}
        </text>
      ) : (
        <text x={x} y={DY - 6} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>
          <tspan x={x} fontSize={22} fontFamily={FONT} fill={mix('#ffffff', VIOLET, 0.35)}>{name}</tspan>
          <tspan x={x} dy={25} fontSize={21} fontFamily={MONO}>{f2(value)}</tspan>
        </text>
      )}
      {name.length > 3 && <Label x={x} y={DY - DR - 24} text={name} size={26} color={INK} />}
      {grad && <Ticket x={x + (x < 400 ? -1 : 1) * (DR + 66)} y={DY} text={grad} color={ROSE} size={24} />}
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.t;
  const get = s.get.bind(s);
  const drift = get(scene.drift);
  const breathe = 0.5 + 0.5 * Math.sin(drift * Math.PI * 2 * 22);
  const chain = get(scene.chain);
  const nodeTag = get(scene.nodeTag);
  const tagsOut = get(scene.tagsOut);
  const flip = get(scene.flip);
  const spot = get(scene.spot);
  const nudge = get(scene.nudge);
  const lapIdx = t < T_LAP2 ? 0 : t < T_LAP3 ? 1 : 2;
  const lap = LAPS[lapIdx];
  const bLap = t < T_BWD2 ? LAPS[0] : LAPS[1];
  // dial values follow the nudge channel smoothly between laps
  const w1 = nudge <= 1 ? lerp(LAPS[0].w1, LAPS[1].w1, nudge) : lerp(LAPS[1].w1, LAPS[2].w1, nudge - 1);
  const w2 = nudge <= 1 ? lerp(LAPS[0].w2, LAPS[1].w2, nudge) : lerp(LAPS[1].w2, LAPS[2].w2, nudge - 1);

  // forward tickets
  const fwd = get(scene.fwd);
  const fOp = 1 - get(scene.fwdOut);
  const fVals = [X_IN, lap.z, lap.h, lap.yhat];
  const zShown = lapIdx > 0 || t >= voice.on(2, 'one') - 0.1;
  const fText = (k: number) => (k === 1 && !zShown ? f2(fVals[0]).replace('.50', '.5') : k === 0 ? '1.5' : f2(fVals[k]));
  const fTickets: { x: number; text: string; k: number }[] = [];
  for (let k = 1; k <= 3; k++) if (fwd >= k && !(k < 3 && t > T_HIDE && t < T_LAP2) && !(k === 1 && t > voice.at(4) && t < T_LAP2) && !(k < 3 && t > T_LOOP)) fTickets.push({ x: FST[k], text: k === 3 && lapIdx === 0 ? '1.2' : fText(k), k });
  let mover: { x: number; text: string } | null = null;
  if (fwd > 0 && fwd < 3 && fwd % 1 > 0.001) {
    const k = Math.floor(fwd);
    mover = { x: lerp(FST[k], FST[k + 1], fwd - k), text: k === 0 ? '1.5' : fText(k) };
  }

  // blame ticket
  const bwd = get(scene.bwd);
  const bOp = (bwd > 0 ? 1 : 0) * (1 - get(scene.bwdOut));
  const bk = Math.min(3, Math.floor(bwd));
  const bx = lerp(BST[bk], BST[Math.min(4, bk + 1)], bwd - bk);
  const fc1 = get(scene.fc1);
  const bText = (() => {
    const l = bLap;
    if (bwd < 1.5) return t < voice.on(4, 'point two') && l === LAPS[0] ? '' : f2(l.gY);
    if (bwd <= 2.05) return l === LAPS[0] && t < T_024 ? f2(l.gY) : f2(l.gH);
    if (bwd < 3.95) return f2(l.gH);
    return l === LAPS[0] && t < T_036 ? f2(l.gH) : f2(l.gW1);
  })();
  const blameU = get(scene.blameU);

  // the stream of fast laps
  const stream = get(scene.stream);
  const streamU = get(scene.streamU);

  // the corner plot
  const plot = get(scene.plot);
  const dots = get(scene.dots);
  const big = get(scene.big) * (1 - plot);
  const PX = [1048, 1118, 1188];
  const PY0 = 206;
  const PH = 118;
  const py = (v: number) => PY0 - (v / 0.02) * PH;
  const lossShown = ['0.020', '0.007', '0.001'];

  const knobs = clamp((t - voice.on(1, 'three knobs')) / 0.5);
  const tagOp = (i: number) => clamp(nodeTag - i) * (1 - tagsOut) * (i < 3 ? 1 - knobs : 1);
  const nodeGlow = (i: number) => clamp(1 - Math.abs(nodeTag - (i + 1)) * 1.4) * (1 - tagsOut) * 0.8;

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-glass`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#3b4a66" />
          <stop offset="0.6" stopColor="#18223a" />
          <stop offset="1" stopColor="#0b1020" />
        </radialGradient>
        <radialGradient id={`${ID}-knob`} cx="0.38" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#4a4560" />
          <stop offset="0.7" stopColor="#1c1a2b" />
          <stop offset="1" stopColor="#0d0c16" />
        </radialGradient>
        <linearGradient id={`${ID}-wire`} x1="0" x2="1">
          <stop offset="0" stopColor={SKY} stopOpacity={0.25} />
          <stop offset="1" stopColor={SKY} stopOpacity={0.6} />
        </linearGradient>
      </defs>

      {/* the chain: one glowing wire through five nodes */}
      <g>
        <line x1={IN} y1={NY} x2={lerp(IN, LOSS, chain)} y2={NY} stroke={mix(SKY, ROSE, flip * 0.7)} strokeWidth={16} opacity={0.12} strokeLinecap="round" />
        <line x1={IN} y1={NY} x2={lerp(IN, LOSS, chain)} y2={NY} stroke={mix('#cfe8ff', '#ffd1da', flip * 0.7)} strokeWidth={3.5} opacity={0.8} strokeLinecap="round" />
        {blameU > 0 && (
          <g opacity={blameU * (1 - streamU * 0)}>
            <line x1={lerp(LOSS, M1, blameU)} y1={LANE} x2={LOSS} y2={LANE} stroke={ROSE} strokeWidth={2} opacity={0.5} strokeDasharray="2 7" strokeLinecap="round" />
            <line x1={LOSS} y1={NY + NR} x2={LOSS} y2={LANE} stroke={ROSE} strokeWidth={2} opacity={0.5} strokeDasharray="2 7" />
          </g>
        )}
        {NODES.map((n, i) => (
          <Node key={i} x={n.x} sym={n.sym} op={clamp(chain * 6 - ((n.x - IN) / (LOSS - IN)) * 5)} glow={nodeGlow(i) + (i === 3 ? get(scene.w2Hi) * 0.6 : 0)} rose={i === 4 ? flip : 0} />
        ))}
      </g>

      {/* the clamp's hinge: negatives become 0 */}
      {tagOp(2) > 0 && (
        <g opacity={tagOp(2)}>
          <line x1={CL - 48} y1={NY - 96} x2={CL + 48} y2={NY - 96} stroke={DIM} strokeWidth={2} />
          <line x1={CL} y1={NY - 150} x2={CL} y2={NY - 84} stroke={DIM} strokeWidth={2} />
          <path d={`M${CL - 46},${NY - 96}L${CL},${NY - 96}L${CL + 44},${NY - 146}`} fill="none" stroke={SKY} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {/* the four moves, named */}
      <Label x={M1} y={NY + 82} text="multiply" size={28} op={tagOp(0)} />
      <Label x={AD} y={NY + 82} text="add" size={28} op={tagOp(1)} />
      <Label x={CL} y={NY + 82} text="clamp" size={28} op={tagOp(2)} />
      <Label x={CL} y={NY + 112} text="negatives become 0" size={22} color={DIM} op={tagOp(2)} />
      <Label x={LOSS} y={NY + 82} text={get(scene.scoreU) > 0.5 ? 'loss = score' : 'compare'} size={28} op={tagOp(3)} />
      <Label x={PRED} y={NY + 82} text="prediction" size={28} color={SKY} op={get(scene.predU) * (1 - tagsOut)} />

      {/* the dials: two weights and a bias */}
      <Dial x={M1} value={w1} name={t < voice.at(3) ? 'weight w₁' : t > voice.at(5) && t < voice.at(6) ? '' : 'w₁'} op={get(scene.dials)} glow={get(scene.wGlow)} grad={get(scene.g1) > 0.5 ? f2(LAPS[0].gW1) : undefined} />
      <Dial x={AD} value={B} name={t < voice.at(3) ? 'bias b' : ''} op={get(scene.dials)} glow={get(scene.bGlow)} />
      <Label x={AD} y={DY - DR - 18} text="held fixed here" size={24} color={DIM} op={clamp((t - voice.on(7, 'bias') + 0.1) / 0.4) * clamp((voice.at(11) + 0.4 - t) / 0.4)} />
      <Dial x={M2} value={w2} name={t < voice.at(3) ? 'weight w₂' : t > voice.at(6) + 0.5 && t < voice.at(7) ? '' : 'w₂'} op={get(scene.dials)} glow={get(scene.wGlow) + get(scene.w2Hi)} grad={get(scene.g2) > 0.5 ? f2(LAPS[0].gW2) : undefined} />

      {streamU > 0 &&
        [0, 1, 2].map((k) => {
          const u = (stream + k / 3) % 1;
          const back = Math.floor(stream + k / 3) % 2 === 1;
          const x = back ? lerp(LOSS, M1, u) : lerp(IN, LOSS, u);
          return (
            <g key={k} opacity={streamU * 0.9}>
              <line x1={x} y1={back ? LANE : NY} x2={x + (back ? 90 : -90)} y2={back ? LANE : NY} stroke={back ? ROSE : SKY} strokeWidth={7} strokeLinecap="round" opacity={0.75} />
              <circle cx={x} cy={back ? LANE : NY} r={8} fill={back ? '#ffd1da' : '#d6f0ff'} />
            </g>
          );
        })}

      {/* the input */}
      {get(scene.inU) > 0 && (
        <g opacity={clamp(get(scene.inU))}>
          <Ticket x={IN} y={NY} text="1.5" color={SKY} size={28} w={78} />
          <Label x={IN} y={NY + 62} text="input x" op={t < voice.at(4) ? 1 : 0} size={26} color={SKY} />
        </g>
      )}

      {/* forward tickets */}
      {fOp > 0 && (
        <g opacity={fOp}>
          {fTickets.map((tk) => (
            <Ticket key={tk.k} x={tk.x} y={NY} text={tk.text} color={SKY} size={tk.k === 3 ? 30 : 26} w={tk.k === 3 ? 92 : 78} glow={tk.k === 3 ? 0.4 : 0} />
          ))}
          {mover && <Ticket x={mover.x} y={NY} text={mover.text} color={SKY} size={26} w={78} />}
        </g>
      )}
      {/* the formula row */}
      {get(scene.f1) > 0 &&
        (() => {
          const parts = ['0.8', ' × 1.5', ' − 0.2', ' = 1.0'];
          const n = t >= voice.on(2, 'one') - 0.1 ? 5 : Math.floor(get(scene.f1) + 0.001);
          const shown = [n >= 1 ? parts[0] : '', n >= 3 ? parts[1] : n >= 2 ? ' ×' : '', n >= 4 ? parts[2] : '', n >= 5 ? parts[3] : ''].join('');
          return <Label x={AD} y={FROW} text={shown} size={36} font={MONO} color={INK} op={clamp(get(scene.f1))} />;
        })()}
      {get(scene.actU) > 0 && (
        <g opacity={get(scene.actU)}>
          <Label x={CL + 40} y={FROW2} text="activation = the clamp: 1.0 → 1.0" size={26} color={INK} />
        </g>
      )}
      <Label x={M2} y={FROW} text="1.2 × 1.0 = 1.2" size={36} font={MONO} op={get(scene.f3)} />
      {get(scene.gap) > 0 &&
        (() => {
          const x0 = 900;
          const k = 200;
          const g = get(scene.gap);
          return (
            <g opacity={g}>
              <rect x={x0} y={FROW - 40} width={1.2 * k * g} height={22} rx={5} fill={SKY} opacity={0.85} />
              <rect x={x0} y={FROW + 2} width={1.0 * k * g} height={22} rx={5} fill={RIGHT} opacity={0.85} />
              <rect x={x0 + 1.0 * k} y={FROW - 40} width={0.2 * k * g} height={64} rx={4} fill={ROSE} opacity={0.35 * g} stroke={ROSE} strokeWidth={2} />
              <Label x={x0 - 12} y={FROW - 21} text="prediction 1.2" size={26} color={SKY} anchor="end" />
              <Label x={x0 - 12} y={FROW + 21} text="target 1" size={26} color={RIGHT} anchor="end" />
              <Label x={x0 + 1.1 * k} y={FROW + 54} text="miss 0.2" size={24} color={ROSE} />
            </g>
          );
        })()}
      <Label x={1012} y={190} text="½ × 0.2² =" size={30} font={MONO} anchor="end" op={get(scene.lossF)} />

      {/* the loss, big */}
      {big > 0 && (
        <g opacity={clamp(big)}>
          <Label x={1120} y={112} text="loss" size={26} color={DIM} op={t < voice.at(4) ? 1 : 0} />
          <Label x={1120} y={200} text={get(scene.bigVal) > 0.0135 ? get(scene.bigVal).toFixed(3).replace(/0$/, '') : get(scene.bigVal).toFixed(3)} size={78} font={MONO} weight={700} />
        </g>
      )}

      {/* the first piece of blame */}
      {blameU > 0 && (
        <Label x={LOSS - 70} y={LANE + 10} text="blame" size={30} color={ROSE} anchor="end" op={clamp(blameU * 2 - 1) * (t < voice.on(4, 'prediction') + 0.2 ? 1 : 0)} />
      )}
      {get(scene.fb) > 0 && <Label x={PRED - 10} y={FROW + 10} text={t >= T_FB ? '1.2 − 1 = 0.20' : '1.2 − 1'} size={36} font={MONO} op={clamp(get(scene.fb))} />}

      {/* local slopes on every edge */}
      {get(scene.chips) > 0 &&
        [
          { x: M2, y: CHIP, text: '× 1.2' },
          { x: CL, y: CHIP, text: '× 1' },
          { x: M1, y: CHIP, text: '× 1.5' },
          { x: M2 + 54, y: (DY + DR + NY - NR) / 2, text: '× 1.0' },
        ].map((c, i) => {
          const here = Math.abs(bx - c.x) < 60 && c.y === CHIP;
          const u = clamp(get(scene.chips) * 4 - i) * (here || t < T_SPOT ? 1 : 0);
          if (u <= 0.01) return null;
          return (
            <g key={i} opacity={u}>
              <rect x={c.x - 38} y={c.y - 17} width={76} height={34} rx={17} fill="#2a1420" stroke={ROSE} strokeWidth={1.5} strokeDasharray="4 3" />
              <text x={c.x} y={c.y + 8} textAnchor="middle" fontSize={22} fontWeight={700} fontFamily={MONO} fill="#ffc2cd">
                {c.text}
              </text>
            </g>
          );
        })}
      {get(scene.chips) > 0 && <Label x={AD} y={CHIP + 8} text="× local slope" size={26} color={ROSE} op={clamp(get(scene.chips) * 2) * (1 - spot)} />}
      {get(scene.actLink) > 0 && (
        <g opacity={get(scene.actLink)}>
          <path d={pathD([[FST[2], NY - 24], [FST[2] + 20, NY - 76], [M2 + 18, (DY + DR + NY - NR) / 2]])} fill="none" stroke={SKY} strokeWidth={3} strokeDasharray="6 5" />
          <Label x={FST[2] - 18} y={NY - 70} text="activation" size={26} color={SKY} anchor="end" />
        </g>
      )}
      <Label x={M2} y={FROW + 18} text="0.20 × 1.0 = 0.20" size={36} font={MONO} op={get(scene.fg2)} />

      {/* no node sees the whole network */}
      {spot > 0 && (
        <g>
          <defs>
            <radialGradient id={`${ID}-hole`}>
              <stop offset="0.5" stopColor="#000" />
              <stop offset="1" stopColor="#fff" />
            </radialGradient>
            <mask id={`${ID}-spot`}>
              <rect x={0} y={0} width={1280} height={720} fill="#fff" />
              <ellipse cx={bx} cy={(NY + LANE) / 2} rx={120} ry={130} fill={`url(#${ID}-hole)`} />
            </mask>
          </defs>
          <rect x={0} y={0} width={1280} height={720} fill="#04060b" opacity={0.75 * spot} mask={`url(#${ID}-spot)`} />
        </g>
      )}

      {/* the blame ticket */}
      {bOp > 0 && bText !== '' && <Ticket x={bx} y={LANE} text={bText} color={ROSE} size={28} w={96} glow={0.5} op={bOp} />}
      {bOp > 0 && bText === '' && <Ticket x={bx} y={LANE} text="ŷ − t" color={ROSE} size={26} w={96} op={bOp} />}
      <Label x={640} y={FROW2 + 10} text="chain rule: multiply local slopes" size={28} color={INK} op={get(scene.chainRule)} />
      {fc1 > 0 && <Label x={M2} y={FROW - 8} text="0.20 × 1.2 = 0.24" size={34} font={MONO} op={fc1} />}
      {get(scene.fc2) > 0 && <Label x={M1 + 80} y={FROW - 8} text={t >= T_036 ? '0.24 × 1 × 1.5 = 0.36' : '0.24 × 1 × 1.5'} size={34} font={MONO} op={clamp(get(scene.fc2))} />}

      {/* the update */}
      {get(scene.upd) > 0 && (
        <g opacity={clamp(get(scene.upd))}>
          <Label x={M1 + 60} y={FROW} text={`0.8 − ${t >= T_ETA ? '0.4' : 'η'} × 0.36 = 0.66`} size={32} font={MONO} />
          <Label x={M2 + 40} y={FROW} text={`1.2 − ${t >= T_ETA ? '0.4' : 'η'} × 0.20 = 1.12`} size={32} font={MONO} />
        </g>
      )}
      <Label x={640} y={FROW2 + 12} text={t >= T_ETA ? 'learning rate η = 0.4: how big a nudge' : 'learning rate η: how big a nudge'} size={28} color={VIOLET} op={get(scene.lrTag)} />

      {/* forward · backward · nudge */}
      {get(scene.steps) > 0 &&
        ['forward', 'backward', 'nudge'].map((w, i) => {
          const on = clamp(get(scene.steps) - i);
          return <Label key={w} x={420 + i * 220} y={FROW + 10} text={w} size={34} color={[SKY, ROSE, VIOLET][i]} op={on} />;
        })}

      {/* the corner plot */}
      {plot > 0 && (
        <g opacity={plot}>
          <line x1={1010} y1={PY0} x2={1222} y2={PY0} stroke={DIM} strokeWidth={2} />
          <Label x={1116} y={PY0 + 30} text="loss per step" size={22} color={DIM} />
          {[0, 1, 2].map((i) => {
            const u = clamp(dots - i);
            if (u <= 0) return null;
            const v = LAPS[i].loss;
            return (
              <g key={i} opacity={u}>
                <line x1={PX[i]} y1={PY0} x2={PX[i]} y2={py(v)} stroke={INK} strokeWidth={2} opacity={0.35} />
                <circle cx={PX[i]} cy={py(v) - (1 - u) * 40} r={8} fill={INK} />
                <Label x={PX[i]} y={py(v) - 18 - (1 - u) * 40} text={lossShown[i]} size={22} font={MONO} />
              </g>
            );
          })}
          {dots > 1 && <path d={pathD([0, 1, 2].filter((i) => dots >= i + 0.99).map((i) => [PX[i], py(LAPS[i].loss)] as Pt))} fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />}
        </g>
      )}

      {/* one lap = one step */}
      {get(scene.loop) > 0 &&
        (() => {
          const lp = get(scene.loop);
          const pts: Pt[] = [];
          for (let i = 0; i <= 60; i++) {
            const u = i / 60;
            if (u < 0.45) pts.push([lerp(IN - 10, LOSS + 10, u / 0.45), NY - 62]);
            else if (u < 0.5) {
              const a = -Math.PI / 2 + ((u - 0.45) / 0.05) * Math.PI;
              pts.push([LOSS + 10 + 98 * 0.5 * Math.cos(a) * 0.9, (NY - 62 + LANE + 34) / 2 + ((LANE + 34 - NY + 62) / 2) * Math.sin(a)]);
            } else if (u < 0.95) pts.push([lerp(LOSS + 10, IN - 10, (u - 0.5) / 0.45), LANE + 34]);
            else {
              const a = Math.PI / 2 + ((u - 0.95) / 0.05) * Math.PI;
              pts.push([IN - 10 + 49 * Math.cos(a) * 0.9, (NY - 62 + LANE + 34) / 2 + ((LANE + 34 - NY + 62) / 2) * Math.sin(a)]);
            }
          }
          const shown = pts.slice(0, Math.max(2, Math.round(lp * pts.length)));
          const pulse = pts[Math.floor(((stream * 0.5) % 1) * (pts.length - 1))];
          return (
            <g>
              <path d={pathD(shown)} fill="none" stroke={INK} strokeWidth={2} opacity={0.45} strokeDasharray="6 6" />
              {lp >= 1 && <circle cx={pulse[0]} cy={pulse[1]} r={7} fill={INK} />}
              <Label x={420} y={FROW + 20} text="one lap = one step" size={30} op={clamp(lp * 2)} />
            </g>
          );
        })()}

      {/* the base Transformer, for scale */}
      {get(scene.tf) > 0 &&
        (() => {
          const st = Math.max(0, Math.floor((t - T_TF) / 0.4)) + 1;
          const ring = ((t - T_TF) / 0.4) % 1;
          const cx = 690;
          const cy = FROW + 10;
          return (
            <g opacity={get(scene.tf)}>
              <circle cx={cx} cy={cy} r={20} fill="none" stroke="#475569" strokeWidth={5} />
              <path
                d={`M${cx},${cy - 20}A20,20 0 ${ring > 0.5 ? 1 : 0} 1 ${cx + 20 * Math.sin(ring * Math.PI * 2)},${cy - 20 * Math.cos(ring * Math.PI * 2)}`}
                fill="none"
                stroke={INK}
                strokeWidth={5}
                strokeLinecap="round"
              />
              <Label x={cx + 36} y={cy + 9} text="base Transformer: about 0.4 s per step" size={25} anchor="start" />
              <Label x={cx + 36} y={cy + 46} text={`step ${st}`} size={24} font={MONO} color={DIM} anchor="start" />
            </g>
          );
        })()}

      {/* example tag */}
      <Label x={1236} y={566} text="made-up example" size={22} color={DIM} anchor="end" weight={500} op={get(scene.example)} />
      {/* a slow shimmer down the wire keeps it alive */}
      {chain >= 1 && <circle cx={lerp(IN, LOSS, (drift * 9) % 1)} cy={NY} r={3.5} fill="#e0f2fe" opacity={0.35 + 0.3 * breathe} />}
    </g>
  );
}
export const vizScene = () => scene;
