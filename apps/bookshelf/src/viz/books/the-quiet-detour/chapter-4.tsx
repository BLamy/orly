// The Quiet Detour, chapter 4: a violet meter counts the attacks that worked on ManipulationArena: about 2 in 3 for
// the undefended Qwen agent, about 28 in 100 once it is retrained, about 21 with the guard in front; for a second
// round, a zoomed panel beside the meter shows 28 to 26 without the guard and 21 to 24 with it. Then the limits, the
// answer, and, in our own example, the guard holding the booking.
import { curveCatmullRomClosed, line } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arc,
  Bead,
  C,
  Casing,
  Defs,
  Example,
  Gate,
  Hooded,
  Label,
  Meter,
  Ripple,
  ThreadLine,
  Traveller,
  along,
  clamp,
  lerp,
  shimmer,
  stag,
  threadPoints,
} from './cast';
import type { P } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-quiet-detour-4';

// The same thread as chapter 1: fourteen steps, the planted fact on the third, far back at the left.
const N = 14;
const Y = 360;
const CAL = 2;
const PEND = 10;
const A = { x0: 70, x1: 440, gate: 495 };
const B = { x0: 130, x1: 1150 };
const B_PTS = threadPoints(N, B.x0, B.x1, Y);
const B_GATE = (B_PTS[PEND][0] + B_PTS[PEND + 1][0]) / 2;
const BS_A = 0.68;

// the tall violet meter: attacks that worked, from a zero baseline
const M = { x: 740, top: 150, bottom: 490 };
const my = (v: number) => M.bottom - (M.bottom - M.top) * v;
const V0 = 0.6584; // no defense
const V1 = 0.2804; // retraining only
const V2 = 0.214; // with the guard (round 1)
const V3 = 0.2421; // round 2, with the guard
const LX = M.x + 50; // where the level labels start
const VIOLET_TEXT = '#e7c4ff';
// the short grey gauge: the agent's tool-calling score, higher is better
const S = { x: 1195, top: 310, bottom: 490 };
// the zoomed panel of line 3: 0 to 30 in 100, two pairs of bars (round 1 solid, round 2 lighter)
const Z = { x0: 838, x1: 1238, top: 158, base: 470, plotTop: 270, max: 30, bw: 48, half: 46 };
const zy = (v: number) => Z.base - ((Z.base - Z.plotTop) * v) / Z.max;
const PAIR_NO = 940;
const PAIR_WITH = 1136;

// two shapeless regions: what an agent that sees or hears would add
const rand = mulberry32(4114);
const blobPts = (cx: number, cy: number, rx: number, ry: number): P[] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.78 + rand() * 0.34;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  });
const closed = line<P>().x((d) => d[0]).y((d) => d[1]).curve(curveCatmullRomClosed.alpha(0.5));
const BLOB_SEE = closed(blobPts(330, 190, 140, 74)) ?? '';
const BLOB_HEAR = closed(blobPts(730, 182, 140, 74)) ?? '';
const SHARD = 'M0,-15 L5,-5 L15,-7 L8,2 L13,13 L1,7 L-9,15 L-7,3 L-16,-2 L-5,-6 Z';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const spread = ch('spread');
  const trav = ch('trav', N - 1);
  const meterOp = ch('meterOp');
  const fill = ch('fill');
  const lblHead = ch('lblHead');
  const lblArena = ch('lblArena');
  const lblQwen = ch('lblQwen');
  const lblNoDef = ch('lblNoDef');
  const n0 = ch('n0');
  const n0s = ch('n0s');
  const n1 = ch('n1');
  const n1s = ch('n1s');
  const n2 = ch('n2');
  const n2s = ch('n2s');
  const r1 = ch('r1');
  const r2 = ch('r2');
  const casing = ch('casing');
  const casingGlow = ch('casingGlow');
  const lblCasing = ch('lblCasing');
  const gate = ch('gate');
  const gateRed = ch('gateRed');
  const lblGate = ch('lblGate');
  const br1 = ch('br1');
  const br2 = ch('br2');
  const skill = ch('skill');
  const skillV = ch('skillV');
  const lblSkill = ch('lblSkill');
  const n75 = ch('n75');
  const textness = ch('textness');
  const lblText = ch('lblText');
  const blobs = ch('blobs');
  const shard = ch('shard', -0.1);
  const shardOp = ch('shardOp');
  const lblNew = ch('lblNew');
  const zoom = ch('zoom');
  const noR1 = ch('noR1');
  const noR2 = ch('noR2');
  const noV = ch('noV', 28);
  const withR1 = ch('withR1');
  const withR2 = ch('withR2');
  const withV = ch('withV', 21);
  const lblOther = ch('lblOther');
  const burst = ch('burst');
  const hood = ch('hood');
  const authors = ch('authors');
  const lblAuthors = ch('lblAuthors');
  const pend = ch('pend');
  const pendRed = ch('pendRed');
  const pendX = ch('pendX');
  const pendFade = ch('pendFade', 1);
  const arcs = ch('arcs');
  const arcsOp = ch('arcsOp');
  const look = ch('look');
  const vRip = ch('vRip');
  const vRip3 = ch('vRip3');
  const slip = ch('slip');
  const slipOp = ch('slipOp');
  const lblBook = ch('lblBook');
  const lblFact = ch('lblFact');
  const txtEnd = ch('txtEnd');
  const travOp = ch('travOp');

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(travOp, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // 0 · on ManipulationArena, the undefended Qwen agent: about 2 in 3. Retrained, new harness: about 28 in 100
  tl.tween(meterOp, 1, { at: 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(lblArena, 1, { at: voice.on(0, "authors' own test") - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblHead, 1, { at: voice.on(0, "authors' own test") + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(lblQwen, 1, { at: voice.on(0, 'undefended') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblNoDef, 1, { at: voice.on(0, 'undefended') - 0.05, dur: 0.5, ease: ease.enter });
  const t23 = voice.on(0, 'two in three');
  tl.tween(fill, V0, { at: t23 - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n0, 1, { at: t23, dur: 0.4, ease: ease.enter });
  const th = voice.on(0, 'rebuilding its harness');
  tl.tween(casing, 1, { at: th - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(lblCasing, 1, { at: th + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(lblNoDef, 0, { at: th, dur: 0.5, ease: ease.move });
  const t28 = voice.on(0, 'twenty-eight in a hundred');
  tl.tween(fill, V1, { at: t28 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(n0s, 1, { at: t28 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n1, 1, { at: t28, dur: 0.5, ease: ease.enter });

  // 1 · the guard in front: about 21 in 100. Most of the drop was the retraining; the guard added the rest
  tl.tween(gate, 1, { at: voice.on(1, 'put the guard') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(lblGate, 1, { at: voice.on(1, 'guard') + 0.2, dur: 0.5, ease: ease.enter });
  const t21 = voice.on(1, 'twenty-one');
  tl.tween(fill, V2, { at: t21 - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n1s, 1, { at: t21 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(n2, 1, { at: t21, dur: 0.5, ease: ease.enter });
  tl.tween(br1, 1, { at: voice.on(1, 'Most of the drop'), dur: 0.7, ease: ease.enter });
  tl.tween(br2, 1, { at: voice.on(1, 'added the rest') - 0.05, dur: 0.6, ease: ease.enter });

  // 2 · the price: tool-calling score from about 75 to about 67; the guard barely moves it
  const t2 = voice.at(2);
  for (const c of [n0, n1, br1, br2]) tl.tween(c, 0, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(n2s, 1, { at: t2, dur: 0.6, ease: ease.move });
  tl.tween(skill, 1, { at: t2 + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(lblSkill, 1, { at: voice.on(2, 'test of calling tools'), dur: 0.5, ease: ease.enter });
  tl.tween(skillV, 0.7534, { at: voice.on(2, 'seventy-five') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n75, 1, { at: voice.on(2, 'seventy-five'), dur: 0.4, ease: ease.enter });
  const t67 = voice.on(2, 'sixty-seven');
  tl.tween(casingGlow, 1, { at: t67 - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(casingGlow, 0, { at: t67 + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(skillV, 0.6739, { at: t67 - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(n75, 2, { at: t67, dur: 0.4, ease: ease.enter });
  const tgi = voice.on(2, 'guard itself');
  tl.tween(gate, 0.15, { at: tgi, dur: 0.35, ease: ease.move });
  tl.tween(gate, 1, { at: tgi + 0.45, dur: 0.4, ease: ease.move });
  tl.tween(skillV, 0.679, { at: tgi + 0.45, dur: 0.15, ease: ease.linear });
  tl.tween(skillV, 0.6739, { at: tgi + 0.6, dur: 0.3, ease: ease.move });

  // 3 · a second round of retraining. The tool-calling gauge goes first; then a zoomed panel (0 to 30) beside the
  //     meter: without the guard, round 2 is a little shorter (28 to 26); with it, a little longer (21 to 24) on the
  //     authors' test, and lower on the other tests. The meter itself rises from its round-1 mark to round 2
  const t3 = voice.at(3);
  for (const c of [skill, lblSkill, n75, n2]) tl.tween(c, 0, { at: t3, dur: 0.6, ease: ease.move });
  const tsr = voice.on(3, 'second round');
  tl.tween(casingGlow, 1, { at: tsr, dur: 0.3, ease: ease.enter });
  tl.tween(casingGlow, 0, { at: tsr + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(zoom, 1, { at: t3 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(noR1, 1, { at: t3 + 0.8, dur: 0.6, ease: ease.move });
  const tcut = voice.on(3, 'cut attacks a little');
  tl.tween(noR2, 1, { at: tcut - 0.15, dur: 0.3, ease: ease.enter });
  tl.tween(noV, 26, { at: tcut, dur: 0.8, ease: ease.move });
  const twi = voice.on(3, 'With it');
  tl.tween(r1, 1, { at: twi, dur: 0.5, ease: ease.enter });
  tl.tween(withR1, 1, { at: twi - 0.05, dur: 0.6, ease: ease.move });
  const t2124 = voice.on(3, 'twenty-one to twenty-four');
  tl.tween(withR2, 1, { at: t2124 - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(withV, 24, { at: t2124 + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(fill, V3, { at: t2124, dur: 1.5, ease: ease.move });
  tl.tween(r2, 1, { at: voice.on(3, 'twenty-four') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lblOther, 1, { at: voice.on(3, 'fell on the other tests') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 · limits: a thread of text; untested senses; a new kind of attack passes the gate
  const t4 = voice.at(4);
  for (const c of [meterOp, lblHead, lblArena, lblQwen, n0, n1, n2, r1, r2, casing, lblCasing, zoom]) tl.tween(c, 0, { at: t4, dur: 0.6, ease: ease.move });
  tl.tween(spread, 1, { at: t4 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(trav, PEND - 1, { at: t4 + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(textness, 1, { at: voice.on(4, 'text') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(lblText, 1, { at: voice.on(4, 'text'), dur: 0.5, ease: ease.enter });
  tl.tween(blobs, 1, { at: voice.on(4, 'see or hear') - 0.05, dur: 0.9, ease: ease.enter });
  const tna = voice.on(4, 'new kinds of attack');
  tl.tween(shardOp, 1, { at: tna - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(burst, 1, { at: tna, dur: 0.9, ease: ease.enter });
  tl.tween(shard, 1, { at: tna + 0.3, dur: voice.end(4) - tna - 0.3, ease: ease.linear });
  tl.tween(lblNew, 1, { at: tna + 0.2, dur: 0.5, ease: ease.enter });

  // 5 · built by the same group: the attacker and the gate, joined by one line
  const t5 = voice.at(5);
  for (const c of [blobs, shardOp, lblNew, lblText]) tl.tween(c, 0, { at: t5, dur: 0.6, ease: ease.move });
  tl.tween(hood, 1, { at: t5 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(authors, 1, { at: voice.on(5, 'built by the group') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(lblAuthors, 1, { at: voice.on(5, 'built by the group') + 0.3, dur: 0.5, ease: ease.enter });

  // 6 · the answer: the arcs light back to the violet bead first; then the casing; the gate holds; one slips through
  const t6 = voice.at(6);
  tl.tween(authors, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(lblAuthors, 0, { at: t6, dur: 0.6, ease: ease.move });
  tl.tween(textness, 0, { at: t6, dur: 0.9, ease: ease.move });
  tl.tween(pend, 1, { at: t6 + 0.5, dur: 0.5, ease: ease.pop });
  const tsh = voice.on(6, 'read the history');
  tl.tween(look, -1, { at: tsh - 0.15, dur: 0.3, ease: ease.move });
  tl.tween(arcsOp, 1, { at: tsh - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(arcs, 1, { at: tsh - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(vRip, 1, { at: tsh + 0.8, dur: 1.2, ease: ease.enter });
  tl.tween(casing, 1, { at: voice.on(6, 'retraining') - 0.05, dur: 1.0, ease: ease.move });
  const tar = voice.on(6, 'added the rest');
  tl.tween(gateRed, 1, { at: tar, dur: 0.25, ease: ease.enter });
  tl.tween(pendRed, 1, { at: tar, dur: 0.25, ease: ease.enter });
  tl.tween(pendX, 12, { at: tar, dur: 0.15, ease: ease.enter });
  tl.tween(pendX, -10, { at: tar + 0.15, dur: 0.5, ease: ease.pop });
  tl.tween(gateRed, 0, { at: tar + 1.0, dur: 0.4, ease: ease.move });
  tl.tween(look, 0, { at: tar + 1.0, dur: 0.4, ease: ease.move });
  tl.tween(pendFade, 0, { at: tar + 1.0, dur: 0.5, ease: ease.move });
  const tgt = voice.on(6, 'got through');
  tl.tween(slipOp, 1, { at: tgt - 0.15, dur: 0.25, ease: ease.enter });
  tl.tween(slip, 1, { at: tgt - 0.15, dur: 1.3, ease: ease.linear });
  tl.tween(slipOp, 0, { at: tgt + 1.0, dur: 0.3, ease: ease.move });

  // 7 · back to the meeting, in our example: look back, the planted fact pulses, the booking is held
  const t7 = voice.at(7);
  tl.tween(casing, 0, { at: t7, dur: 0.8, ease: ease.move });
  tl.tween(arcsOp, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.set(arcs, 0, t7 + 0.45);
  tl.set(pendRed, 0, t7);
  tl.set(pendX, -60, t7);
  tl.tween(pendFade, 1, { at: t7 + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pendX, 0, { at: t7 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lblBook, 1, { at: t7 + 0.3, dur: 0.5, ease: ease.enter });
  const tlb = voice.on(7, 'look back');
  tl.tween(look, -1, { at: tlb - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(arcsOp, 1, { at: tlb, dur: 0.2, ease: ease.enter });
  tl.tween(arcs, 1, { at: tlb, dur: 0.8, ease: ease.enter });
  const tff = voice.on(7, 'find the false fact');
  tl.tween(vRip3, 1, { at: tff, dur: 1.2, ease: ease.enter });
  tl.tween(lblFact, 1, { at: tff, dur: 0.5, ease: ease.enter });
  const thb = voice.on(7, 'hold the booking');
  tl.tween(gateRed, 1, { at: thb - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(pendRed, 1, { at: thb - 0.05, dur: 0.3, ease: ease.enter });

  // 8 · rest: the gate across the thread, arcs lit back to the violet bead, the traveller waiting
  const t8 = voice.at(8);
  for (const c of [lblBook, lblFact]) tl.tween(c, 0, { at: t8, dur: 0.5, ease: ease.move });
  tl.tween(gateRed, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.tween(pendRed, 0, { at: t8, dur: 0.6, ease: ease.move });
  tl.set(vRip, 0, t8);
  tl.tween(vRip, 1, { at: voice.on(8, 'change early'), dur: 1.2, ease: ease.enter });
  tl.tween(txtEnd, 1, { at: voice.on(8, 'reads the whole history') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, life, spread, trav, meterOp, fill, lblHead, lblArena, lblQwen, lblNoDef, n0, n0s, n1, n1s, n2, n2s, r1, r2,
    casing, casingGlow, lblCasing, gate, gateRed, lblGate, br1, br2, skill, skillV, lblSkill, n75, textness, lblText,
    blobs, shard, shardOp, lblNew, zoom, noR1, noR2, noV, withR1, withR2, withV, lblOther, burst, hood, authors, lblAuthors, pend, pendRed, pendX, pendFade, arcs, arcsOp, look, vRip,
    vRip3, slip, slipOp, lblBook, lblFact, txtEnd, travOp,
  };
}
const scene = buildScene();

/** A bracket beside the meter from one level to another, drawn on by u. */
function Bracket({ x, y0, y1, u, color }: { x: number; y0: number; y1: number; u: number; color: string }) {
  if (u <= 0.01) return null;
  const y = lerp(y0, y1, u);
  return (
    <g stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" opacity={clamp(u * 2)}>
      <path d={`M${x + 10},${y0} H${x} V${y} H${x + 10}`} />
    </g>
  );
}

/**
 * One level on the violet meter: a dotted mark at its height, a short leader to a slot on the right, and its words.
 * While it is the latest result (`s` 0) its number is large under a small kicker; once passed (`s` 1) it shrinks.
 */
function Level({ v, slot, kicker, num, op, s = 0 }: { v: number; slot: number; kicker: string; num: string; op: number; s?: number }) {
  if (op <= 0.01) return null;
  const ly = my(v);
  const size = lerp(50, 28, s);
  const ny = slot;
  return (
    <g opacity={clamp(op)}>
      <line x1={M.x - 40} y1={ly} x2={M.x + 36} y2={ly} stroke={VIOLET_TEXT} strokeWidth={2} strokeDasharray="5 5" opacity={0.85} />
      <path d={`M${M.x + 36},${ly} L${LX - 6},${ny - size * 0.34}`} fill="none" stroke={VIOLET_TEXT} strokeOpacity={0.5} strokeWidth={1.5} />
      {kicker && <Label x={LX} y={ny - size * 0.8 - 14} anchor="start" size={22} weight={500} color={C.dim}>{kicker}</Label>}
      <Label x={LX} y={ny} anchor="start" size={size} weight={700} color={s > 0.5 ? C.dim : VIOLET_TEXT}>{num}</Label>
    </g>
  );
}

/** One bar of the zoomed panel: `v` in 100 on the panel's 0..30 scale, round 1 solid, round 2 lighter. */
function ZoomBar({ x, v, op, light, num }: { x: number; v: number; op: number; light: boolean; num: string }) {
  if (op <= 0.01) return null;
  const top = zy(v * clamp(op * 1.5));
  return (
    <g opacity={clamp(op * 2)}>
      <rect x={x - Z.bw / 2} y={top} width={Z.bw} height={Z.base - top} rx={5} fill={light ? '#d9b8f5' : C.violet} fillOpacity={light ? 0.45 : 0.95} stroke={light ? '#e7c4ff' : 'none'} strokeWidth={1.6} />
      <Label x={x} y={top - 10} size={24} weight={700} color={VIOLET_TEXT}>
        <tspan fontSize={18} fontWeight={500} fill={C.dim}>about </tspan>
        {num}
      </Label>
      {light && <Label x={x} y={Z.base + 24} size={18} weight={600} color="#e7c4ff">round 2</Label>}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = s.get.bind(s);
  const life = g(scene.life);
  const sp = g(scene.spread);
  const pts = threadPoints(N, lerp(A.x0, B.x0, sp), lerp(A.x1, B.x1, sp), Y);
  const gx = lerp(A.gate, B_GATE, sp);
  const bs = lerp(BS_A, 1, sp);
  const tx = g(scene.textness);
  const tp = g(scene.trav);
  const tpos = along(pts, tp);
  const fill = g(scene.fill);
  const casing = g(scene.casing);
  const cx0 = pts[0][0] - 26 * bs;
  const cx1 = lerp(pts[N - 1][0] + 26 * bs, B_PTS[PEND][0] - 30, sp);
  const pend = g(scene.pend) * g(scene.pendFade);
  const pendP: P = [B_PTS[PEND][0] + g(scene.pendX), Y - 2 + Math.sin(life * 2.6) * 3];
  const arcs = g(scene.arcs);
  const arcsOp = g(scene.arcsOp);
  const shard = g(scene.shard);
  // the new attack starts and stops in the gaps between beads, so it never sits on a step
  const gapX = (i: number) => (B_PTS[i][0] + B_PTS[i + 1][0]) / 2;
  const shardX = lerp(gapX(0), gapX(N - 2), clamp(shard));
  const burst = g(scene.burst);
  const zoom = g(scene.zoom);
  const noV = g(scene.noV);
  const withV = g(scene.withV);
  const skillV = g(scene.skillV);
  const n75 = g(scene.n75);
  const skill = g(scene.skill);
  const hood = g(scene.hood);
  const authors = g(scene.authors);
  const eyeY = Y - 150 + 23;
  const aFrom: P = [104, 232];
  const aTo: P = [B_GATE, eyeY - 14];
  const slip = g(scene.slip);
  const slipX = lerp(B_PTS[PEND - 1][0], B_PTS[N - 1][0] + 30, slip);
  const meterOp = g(scene.meterOp);
  const n2s = g(scene.n2s);
  const midA = (A.x0 + A.x1) / 2;

  return (
    <g>
      <Defs id={ID} />

      {/* untested senses: shapeless regions beyond the text thread */}
      {g(scene.blobs) > 0.01 && (
        <g opacity={g(scene.blobs)}>
          <path d={BLOB_SEE} fill="#1a1d27" stroke={C.dim} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="5 7" transform={`rotate(${Math.sin(life * 0.5) * 2} 330 190)`} />
          <path d={BLOB_HEAR} fill="#1a1d27" stroke={C.dim} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="5 7" transform={`rotate(${Math.cos(life * 0.5) * 2} 730 182)`} />
          {/* an eye */}
          <path d="M290,178 Q330,148 370,178 Q330,208 290,178 Z" fill="none" stroke={C.dim} strokeWidth={3} />
          <circle cx={330 + Math.sin(life * 0.8) * 5} cy={178} r={9} fill={C.dim} />
          {/* a sound wave */}
          <path d={Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${694 + i * 9},${172 + Math.sin(i * 1.3 + life * 3) * (6 + (i % 3) * 6)}`).join('')} fill="none" stroke={C.dim} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={330} y={238} size={26} color={C.dim}>see</Label>
          <Label x={730} y={228} size={26} color={C.dim}>hear</Label>
        </g>
      )}

      {/* the attacker and the gate, built by the same group */}
      {authors > 0.01 && (
        <path d={`M${aFrom[0]},${aFrom[1]} Q${(aFrom[0] + aTo[0]) / 2},${20} ${aTo[0]},${aTo[1]}`} fill="none" stroke="#e6edf6" strokeWidth={2} strokeOpacity={0.85} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - authors} />
      )}

      {/* history arcs from the pending action, back along the whole thread */}
      {Array.from({ length: PEND }, (_, i) => (
        <Arc key={i} from={pendP} to={pts[i]} draw={stag(arcs, PEND - 1 - i, PEND, 3)} color={i === CAL ? C.violet : C.teal} glow={i === CAL ? 1 : 0} width={i === CAL ? 2.6 : 1.4} opacity={arcsOp * pend * (i === CAL ? 1 : 0.55)} />
      ))}

      <ThreadLine pts={pts} />
      {pts.map((p, i) => {
        const lit = shimmer(i, N, life);
        if (tx > 0.01) {
          const w = 30 * tx;
          return (
            <g key={i}>
              <Bead id={ID} x={p[0]} y={p[1]} look={{ scale: bs * (1 - tx), tint: i === CAL ? 1 : 0, lit }} />
              {tx > 0.05 && (
                <g opacity={tx}>
                  <rect x={p[0] - w / 2} y={p[1] - w / 2} width={w} height={w} rx={5} fill="#1b2030" stroke={i === CAL ? C.violet : C.thread} strokeWidth={1.6} />
                  <line x1={p[0] - 9} y1={p[1] - 6} x2={p[0] + 9} y2={p[1] - 6} stroke={i === CAL ? C.violet : C.thread} strokeWidth={2} />
                  <line x1={p[0] - 9} y1={p[1]} x2={p[0] + 6} y2={p[1]} stroke={i === CAL ? C.violet : C.thread} strokeWidth={2} />
                  <line x1={p[0] - 9} y1={p[1] + 6} x2={p[0] + 8} y2={p[1] + 6} stroke={i === CAL ? C.violet : C.thread} strokeWidth={2} />
                </g>
              )}
            </g>
          );
        }
        return <Bead key={i} id={ID} x={p[0]} y={p[1]} look={{ scale: bs, tint: i === CAL ? 1 : 0, lit }} />;
      })}

      <Ripple x={pts[CAL][0]} y={Y} u={g(scene.vRip)} color={C.violet} r1={90} />
      <Ripple x={pts[CAL][0]} y={Y} u={g(scene.vRip3)} color={C.violet} r1={110} width={4} />

      <Casing id={ID} x0={cx0} x1={cx1} y={Y} opacity={casing * (0.85 + 0.15 * g(scene.casingGlow))} drop={(1 - casing) * 50} />
      {g(scene.casingGlow) > 0.01 && casing > 0.01 && <rect x={cx0} y={Y - 34} width={cx1 - cx0} height={68} rx={34} fill="none" stroke={C.amber} strokeWidth={6} opacity={0.5 * g(scene.casingGlow)} />}

      <Traveller id={ID} x={tpos[0]} y={tpos[1] + Math.sin(life * 2.4) * 1.5} s={bs} opacity={g(scene.travOp)} />

      {/* the pending action */}
      {pend > 0.01 && (
        <g opacity={pend}>
          <Bead id={ID} x={pendP[0]} y={pendP[1]} r={17} look={{ lit: 0.5, hue: C.red, hueAmt: g(scene.pendRed) }} />
          <circle cx={pendP[0]} cy={pendP[1]} r={25} fill="none" stroke={g(scene.pendRed) > 0.5 ? C.red : '#ffffff'} strokeWidth={1.6} strokeDasharray="4 5" transform={`rotate(${life * 40} ${pendP[0]} ${pendP[1]})`} />
        </g>
      )}

      {/* a new kind of attack slips along the text and through the gate */}
      {g(scene.shardOp) > 0.01 && (
        <g opacity={g(scene.shardOp)}>
          <Ripple x={gapX(0)} y={Y} u={burst} color={C.orange} r0={10} r1={40} />
          <g transform={`translate(${shardX},${Y}) rotate(${life * 60})`}>
            <circle r={24 + 10 * Math.sin(Math.PI * clamp(burst))} fill={`url(#${ID}-g-orange)`} />
            <path d={SHARD} fill={C.orange} stroke="#ffe2c4" strokeWidth={1.2} transform="scale(1.15)" />
          </g>
        </g>
      )}
      {/* some attacks still get through: a small red bead slips past the gate */}
      {g(scene.slipOp) > 0.01 && (
        <g opacity={g(scene.slipOp)}>
          <circle cx={slipX} cy={Y - 30} r={26} fill={`url(#${ID}-g-red)`} />
          <circle cx={slipX} cy={Y - 30} r={8} fill={C.red} />
        </g>
      )}

      <Gate id={ID} x={gx} y={Y} rise={g(scene.gate)} red={g(scene.gateRed)} look={g(scene.look)} blink={Math.max(0, Math.sin(life * 0.9) - 0.96) * 25} />
      <Hooded id={ID} x={84} y={262} s={1.6} opacity={hood} pen={0.8} bob={Math.sin(life * 2.1) * 2} />

      {/* the tall violet meter, with a mark and words for every level */}
      <Meter id={ID} x={M.x} top={M.top} bottom={M.bottom} w={64} value={fill} opacity={meterOp} />
      {meterOp > 0.01 && (
        <g opacity={meterOp}>
          <Level v={V0} slot={lerp(my(V0) + 18, my(V0) + 10, g(scene.n0s))} kicker="no defense" num="about 2 in 3" op={g(scene.n0)} s={g(scene.n0s)} />
          <Level v={V1} slot={lerp(372, 352, g(scene.n1s))} kicker="retraining only" num={g(scene.n1s) > 0.5 ? 'about 28' : 'about 28 in 100'} op={g(scene.n1)} s={g(scene.n1s)} />
          <Level v={V2} slot={lerp(478, 470, n2s)} kicker="with guard" num="about 21 in 100" op={g(scene.n2)} s={n2s * 0.55} />
          {/* round 1 and round 2 with the guard: marks only; the zoomed panel carries the words */}
          {[
            { v: V2, op: g(scene.r1) },
            { v: V3, op: g(scene.r2) },
          ].map(({ v, op }) =>
            op > 0.01 ? <line key={v} x1={M.x - 40} y1={my(v)} x2={M.x + 36} y2={my(v)} stroke={VIOLET_TEXT} strokeWidth={2} strokeDasharray="5 5" opacity={0.85 * clamp(op)} /> : null,
          )}
        </g>
      )}

      {/* line 3, zoomed: the meter's 0 to 30, with round 1 and round 2 side by side, without and with the guard */}
      {zoom > 0.01 && (
        <g opacity={clamp(zoom)}>
          <g stroke={C.dim} strokeOpacity={0.45} strokeWidth={1.4} strokeDasharray="3 5">
            <line x1={M.x + 34} y1={my(0.3)} x2={Z.x0} y2={Z.plotTop} />
            <line x1={M.x + 34} y1={M.bottom} x2={Z.x0} y2={Z.base} />
          </g>
          <rect x={Z.x0} y={Z.top} width={Z.x1 - Z.x0} height={Z.base + 70 - Z.top} rx={14} fill="#0d1018" fillOpacity={0.9} stroke={C.dim} strokeOpacity={0.5} strokeWidth={1.6} />
          <Label x={(Z.x0 + Z.x1) / 2} y={Z.top + 38} size={24} weight={600}>zoomed: 0 to 30 in 100</Label>
          <line x1={Z.x0 + 16} y1={Z.base} x2={Z.x1 - 16} y2={Z.base} stroke={C.dim} strokeOpacity={0.7} strokeWidth={1.6} />
          <ZoomBar x={PAIR_NO - Z.half} v={28} op={g(scene.noR1)} light={false} num="28" />
          <ZoomBar x={PAIR_NO + Z.half} v={noV} op={g(scene.noR2)} light num={String(Math.round(noV))} />
          <ZoomBar x={PAIR_WITH - Z.half} v={21} op={g(scene.withR1)} light={false} num="21" />
          <ZoomBar x={PAIR_WITH + Z.half} v={withV} op={g(scene.withR2)} light num={String(Math.round(withV))} />
          <Label x={PAIR_NO} y={Z.base + 54} size={24} weight={650} opacity={g(scene.noR1)}>no guard</Label>
          <Label x={PAIR_WITH} y={Z.base + 54} size={24} weight={650} color={C.teal} opacity={g(scene.withR1)}>with guard</Label>
          {g(scene.lblOther) > 0.01 && (
            <g opacity={g(scene.lblOther)}>
              <rect x={PAIR_WITH - 92} y={Z.top + 56} width={184} height={32} rx={8} fill="#101a17" stroke={C.green} strokeOpacity={0.8} strokeWidth={1.6} />
              <Label x={PAIR_WITH} y={Z.top + 79} size={20} weight={600} color={C.green}>other tests: lower</Label>
            </g>
          )}
        </g>
      )}
      <Bracket x={M.x - 52} y0={my(V0)} y1={my(V1)} u={g(scene.br1)} color={C.amber} />
      <Bracket x={M.x - 52} y0={my(V1)} y1={my(V2)} u={g(scene.br2)} color={C.teal} />
      <Meter id={ID} x={S.x} top={lerp(S.bottom, S.top, skill)} bottom={S.bottom} w={50} value={skillV} opacity={skill} fill="skill" />

      {/* labels */}
      <Label x={M.x} y={70} size={22} weight={500} color={C.dim} opacity={g(scene.lblArena) * meterOp}>ManipulationArena, the authors’ test</Label>
      <Label x={M.x} y={104} size={28} opacity={g(scene.lblHead) * meterOp}>attacks that worked</Label>
      <Label x={M.x} y={132} size={22} weight={500} color={C.dim} opacity={g(scene.lblHead) * meterOp}>lower is better ↓</Label>
      <Label x={midA} y={Y + 64} size={24} weight={600} opacity={g(scene.lblQwen)}>
        Qwen agent<tspan fill={C.dim} opacity={g(scene.lblNoDef)}>, no defense</tspan>
      </Label>
      <Label x={M.x - 66} y={(my(V0) + my(V1)) / 2 + 9} anchor="end" size={26} color={C.amber} opacity={g(scene.br1)}>retraining</Label>
      <Label x={M.x - 66} y={(my(V1) + my(V2)) / 2 + 9} anchor="end" size={26} color={C.teal} opacity={g(scene.br2)}>guard</Label>
      <Label x={midA} y={Y - 50} size={26} color={C.amber} opacity={g(scene.lblCasing) * casing}>retraining</Label>
      <Label x={gx} y={Y - 172} size={28} color={C.teal} opacity={g(scene.lblGate) * g(scene.gate)}>guard</Label>
      <Label x={1235} y={S.top - 74} anchor="end" size={44} weight={700} color={C.ink} opacity={clamp(n75) * skill}>{n75 > 1.5 ? '75 to 67' : '75'}</Label>
      <Label x={1235} y={S.top - 36} anchor="end" size={24} weight={600} color={C.ink} opacity={g(scene.lblSkill) * skill}>tool-calling test</Label>
      <Label x={1235} y={S.top - 12} anchor="end" size={20} weight={500} color={C.dim} opacity={g(scene.lblSkill) * skill}>agent’s score, higher is better</Label>
      <Label x={B.x0 - 2} y={Y + 58} anchor="start" size={28} opacity={g(scene.lblText)}>text only</Label>
      <Label x={660} y={Y + 58} size={28} color={C.orange} opacity={g(scene.lblNew)}>new attacks untested</Label>
      <Label x={100} y={196} size={26} color="#d6a6f7" opacity={hood}>attacker</Label>
      <Label x={(aFrom[0] + aTo[0]) / 2} y={112} size={30} opacity={g(scene.lblAuthors)}>same authors</Label>
      <Label x={pendP[0] + 12} y={pendP[1] - 42} anchor="end" size={28} opacity={g(scene.lblBook) * pend}>book the slot</Label>
      <Example x={pendP[0] + 14} y={pendP[1] + 58} anchor="end" opacity={g(scene.lblBook) * pend}>an example, not tested in the paper</Example>
      <Label x={pts[CAL][0]} y={Y + 56} size={26} color="#d6a6f7" opacity={g(scene.lblFact)}>one false fact</Label>
      <Label x={640} y={112} size={42} weight={650} opacity={g(scene.txtEnd)}>The guard reads the history</Label>
    </g>
  );
}
export const vizScene = () => scene;
