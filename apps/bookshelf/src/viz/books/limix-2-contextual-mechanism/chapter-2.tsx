// The Masked Mechanism, chapter 2: one thick slab of cell tokens; attention runs down columns, then across rows, 24 times.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  C, COL, CastDefs, Check, Cross, CurveArrow, Label, Pool, Strip, TaskSlots, Tile, Arrow, bump, clamp, lerp, mix, smooth, stag,
  tokenHeights,
} from './cast';
import type { ColName } from './cast';

const voice = voiceTrack(recording);
const ID = 'limix-2-contextual-mechanism-2';

const COLS: ColName[] = ['age', 'income', 'city', 'balance'];
const NR = 6; // four context rows, two query rows
const TW = 128;
const TH = 48;
const X0 = 150;
const STEPX = 142;
const TGX = 750; // target column
const TGW = 150;
const Y0 = 122;
const STEPY = 60;
const QGAP = 18;
const colX = (c: number) => X0 + c * STEPX;
const rowY = (r: number) => Y0 + r * STEPY + (r >= 4 ? QGAP : 0);
const PLATE = { x: 128, y: 100, w: 800, h: rowY(5) + TH + 22 - 100 };
const TOK = Array.from({ length: NR * 4 }, (_, i) => tokenHeights(18, 100 + i));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const appear = ch('appear');
  const bandCol = ch('bandCol');
  const bandRow = ch('bandRow');
  const pulseDown = ch('pulseDown');
  const lblSample = ch('lblSample');
  const borrow = ch('borrow');
  const flow = ch('flow');
  const focusCol = ch('focusCol');
  const ctxArcs = ch('ctxArcs');
  const upArc = ch('upArc');
  const sideArc = ch('sideArc');
  const block = ch('block');
  const rowFocus = ch('rowFocus');
  const rowPulse = ch('rowPulse');
  const lblFeat = ch('lblFeat');
  const overload = ch('overload');
  const single = ch('single', 1);
  const join = ch('join');
  const lblSlots = ch('lblSlots');
  const lblJoin = ch('lblJoin');
  const tgtPulse = ch('tgtPulse');
  const taskNet = ch('taskNet');
  const kv = ch('kv');
  const back = ch('back');
  const sep = ch('sep');
  const ffn = ch('ffn');
  const grow = ch('grow');
  const gateLbl = ch('gateLbl');
  const widen = ch('widen');
  const stack = ch('stack');
  const dial1 = ch('dial1');
  const depthRun = ch('depthRun');
  const dial2 = ch('dial2');
  const ctxLen = ch('ctxLen');
  const sweepRows = ch('sweepRows');
  const sweepCols = ch('sweepCols');
  const fill = ch('fill', 0.35);
  const lblEnd = ch('lblEnd');
  const ctr = ch('ctr');

  tl.tween(life, D * 0.35, { at: 0, dur: D, ease: ease.linear });
  tl.tween(flow, D * 0.5, { at: 0, dur: D, ease: ease.linear });

  // 0 — the slab; two neighbourhoods
  tl.tween(appear, 1, { at: 0, dur: 0.9, ease: ease.enter });
  tl.tween(bandCol, 1, { at: voice.on(0, 'other samples'), dur: 0.5, ease: ease.enter });
  tl.tween(bandRow, 1, { at: voice.on(0, 'other variables'), dur: 0.5, ease: ease.enter });
  const e0 = voice.end(0);
  tl.tween(bandCol, 0, { at: e0 + 0.25, dur: 0.5 });
  tl.tween(bandRow, 0, { at: e0 + 0.25, dur: 0.5 });

  // 1 — sample axis: down each feature; queries borrow from context
  tl.tween(lblSample, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(pulseDown, 1, { at: voice.on(1, 'down') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(borrow, 1, { at: voice.on(1, 'borrow') - 0.1, dur: 0.6, ease: ease.enter });
  const e1 = voice.end(1);
  tl.tween(borrow, 0, { at: e1 + 0.2, dur: 0.6 });
  tl.tween(lblSample, 0, { at: e1 + 0.2, dur: 0.4 });

  // 2 — the gate: context sees context; queries only upward, never into another query
  tl.tween(focusCol, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(ctxArcs, 1, { at: voice.on(2, 'context sees') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(upArc, 1, { at: voice.on(2, 'upward') - 0.4, dur: 0.9, ease: ease.draw });
  tl.tween(sideArc, 1, { at: voice.on(2, 'sideways') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(block, 1, { at: voice.on(2, 'sideways') + 0.35, dur: 0.35, ease: ease.pop });
  const e2 = voice.end(2);
  for (const c of [focusCol, ctxArcs, upArc, sideArc, block]) tl.tween(c, 0, { at: e2 + 0.25, dur: 0.6 });

  // 3 — feature axis: across one row
  tl.tween(rowFocus, 1, { at: voice.at(3), dur: 0.7, ease: ease.move });
  tl.tween(lblFeat, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(rowPulse, 1, { at: voice.on(3, 'across'), dur: 1.6, ease: ease.linear });
  const e3 = voice.end(3);
  tl.tween(rowFocus, 0, { at: e3 + 0.25, dur: 0.6 });
  tl.tween(lblFeat, 0, { at: e3 + 0.25, dur: 0.4 });
  tl.tween(rowPulse, 0, { at: e3 + 0.25, dur: 0.01 });

  // 4 — the target splits into four task slots, joined into one vector every block
  tl.tween(overload, 1, { at: voice.on(4, 'overloaded'), dur: 1.0, ease: ease.linear });
  tl.tween(single, 0, { at: voice.on(4, 'splits'), dur: 0.8, ease: ease.move });
  tl.tween(lblSlots, 1, { at: voice.on(4, 'four'), dur: 0.5, ease: ease.enter });
  tl.tween(join, 1, { at: voice.on(4, 'joined'), dur: 0.8, ease: ease.move });
  tl.tween(lblJoin, 1, { at: voice.on(4, 'joined'), dur: 0.5, ease: ease.enter });
  tl.tween(tgtPulse, 1, { at: voice.on(4, 'sample attention'), dur: 1.3, ease: ease.linear });
  tl.tween(taskNet, 1, { at: voice.on(4, 'task network') - 0.1, dur: 0.6, ease: ease.enter });
  const e4 = voice.end(4);
  for (const c of [lblSlots, lblJoin, taskNet]) tl.tween(c, 0, { at: e4 + 0.25, dur: 0.5 });

  // 5 — asymmetric feature attention: the task reads keys and values from features
  tl.tween(rowFocus, 1, { at: voice.at(5), dur: 0.7, ease: ease.move });
  tl.tween(kv, 1, { at: voice.on(5, 'keys') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(back, 1, { at: voice.on(5, 'structure'), dur: 0.8, ease: ease.draw });
  tl.tween(sep, 1, { at: voice.on(5, 'without'), dur: 0.9, ease: ease.move });
  const e5 = voice.end(5);
  for (const c of [rowFocus, kv, back]) tl.tween(c, 0, { at: e5 + 0.25, dur: 0.5 });

  // 6 — separate gated feed-forward networks; the task one grows
  tl.tween(cam, { x: 640, y: 430, k: 0.8 }, { at: voice.at(6) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(ffn, 1, { at: voice.on(6, 'separate'), dur: 0.7, ease: ease.enter });
  tl.tween(gateLbl, 1, { at: voice.on(6, 'gated'), dur: 0.5, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(6, 'grow') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(widen, 1, { at: voice.on(6, 'widening'), dur: 0.9, ease: ease.linear });
  const e6 = voice.end(6);
  tl.tween(ffn, 0, { at: e6 + 0.2, dur: 0.6 });
  tl.tween(gateLbl, 0, { at: e6 + 0.2, dur: 0.5 });

  // 7 — 24 dual-axis blocks; bounded scores; a length-scaled query
  tl.tween(cam, { x: 780, y: 300, k: 0.8 }, { at: e6 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(stack, 23, { at: voice.on(7, 'twenty-four') - 0.4, dur: 1.4, ease: ease.linear });
  tl.tween(ctr, 1, { at: voice.on(7, 'twenty-four') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(dial1, 1, { at: voice.on(7, 'normalized'), dur: 0.6, ease: ease.enter });
  tl.tween(depthRun, 1, { at: voice.on(7, 'normalized'), dur: voice.after(7, 'depth') - voice.on(7, 'normalized'), ease: ease.linear });
  tl.tween(dial2, 1, { at: voice.on(7, 'length-scaled'), dur: 0.6, ease: ease.enter });
  tl.tween(ctxLen, 1, { at: voice.on(7, 'longer') - 0.1, dur: 1.0, ease: ease.move });
  const e7 = voice.end(7);
  tl.tween(ctr, 0, { at: e7 + 0.1, dur: 0.3 });
  tl.tween(stack, 0, { at: e7 + 0.15, dur: 0.8, ease: ease.move });
  tl.tween(dial1, 0, { at: e7 + 0.15, dur: 0.5 });
  tl.tween(dial2, 0, { at: e7 + 0.15, dur: 0.5 });
  tl.tween(cam, CAMERA_HOME, { at: e7 + 0.15, dur: 0.9, ease: ease.move });

  // 8 — rows supply evidence, columns expose mechanisms, four slots collect the answer
  tl.tween(sweepRows, 1, { at: voice.at(8), dur: 1.4, ease: ease.linear });
  tl.tween(sweepCols, 1, { at: voice.on(8, 'columns'), dur: 1.4, ease: ease.linear });
  tl.tween(join, 0, { at: voice.on(8, 'four') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(fill, 1, { at: voice.on(8, 'four'), dur: 1.2, ease: ease.move });
  tl.tween(lblEnd, 1, { at: voice.on(8, 'four'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, flow, appear, bandCol, bandRow, pulseDown, lblSample, borrow, focusCol, ctxArcs, upArc, sideArc, block,
    rowFocus, rowPulse, lblFeat, overload, single, join, lblSlots, lblJoin, tgtPulse, taskNet, kv, back, sep, ffn, grow,
    gateLbl, widen, stack, dial1, depthRun, dial2, ctxLen, sweepRows, sweepCols, fill, lblEnd, ctr,
  };
}
const scene = buildScene();

/** A semicircular gauge with a green band and a needle at fraction v (0..1). */
function Gauge({ x, y, r, v, band, opacity }: { x: number; y: number; r: number; v: number; band: [number, number]; opacity: number }) {
  if (opacity <= 0.001) return null;
  const pt = (f: number, rr: number): [number, number] => {
    const a = Math.PI * (1 - f);
    return [x + rr * Math.cos(a), y - rr * Math.sin(a)];
  };
  const arc = (f0: number, f1: number, rr: number) => {
    const [ax, ay] = pt(f0, rr);
    const [bx, by] = pt(f1, rr);
    return `M${ax},${ay} A${rr},${rr} 0 0 1 ${bx},${by}`;
  };
  const [nx, ny] = pt(v, r - 8);
  return (
    <g opacity={opacity}>
      <path d={arc(0, 1, r)} fill="none" stroke="#2c3548" strokeWidth={12} strokeLinecap="round" />
      <path d={arc(band[0], band[1], r)} fill="none" stroke={C.good} strokeWidth={12} strokeLinecap="round" opacity={0.85} />
      <line x1={x} y1={y} x2={nx} y2={ny} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={7} fill={C.ink} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const life = g(scene.life);
  const flow = g(scene.flow);
  const appear = g(scene.appear);
  const focusCol = g(scene.focusCol);
  const rowFocus = g(scene.rowFocus);
  const pulseDown = g(scene.pulseDown);
  const borrow = g(scene.borrow);
  const rowPulse = g(scene.rowPulse);
  const single = g(scene.single);
  const join = g(scene.join);
  const sep = g(scene.sep);
  const stack = g(scene.stack);
  const sweepRows = g(scene.sweepRows);
  const sweepCols = g(scene.sweepCols);
  const fill = g(scene.fill);
  const overload = g(scene.overload);
  const tgtPulse = g(scene.tgtPulse);
  const camS = g(scene.cam);

  const sepW = 26 * smooth(sep);
  const tgx = TGX + sepW;
  const band = ((life * 0.6) % 2.6) - 0.8;
  const FOCUS_C = 3;
  const FOCUS_R = 2;

  // ── the stack of blocks behind the slab
  const copies: JSX.Element[] = [];
  const nCopies = Math.ceil(stack);
  for (let k = nCopies; k >= 1; k--) {
    const a = clamp(stack - (k - 1));
    const dx = 6 * k;
    const dy = -6 * k;
    const lit = g(scene.depthRun) > 0 ? bump(clamp((g(scene.depthRun) * 26 - k) / 3 + 0.5)) : 0;
    copies.push(
      <g key={k} opacity={a * (0.95 - k * 0.025)}>
        <rect x={PLATE.x + dx} y={PLATE.y + dy} width={PLATE.w} height={PLATE.h} rx={16} fill={mix('#1a2131', '#2b3a55', lit)} stroke={mix('#3a465c', C.good, lit)} strokeWidth={1.5} />
      </g>,
    );
  }

  // ── tiles
  const tiles: JSX.Element[] = [];
  const strips: JSX.Element[] = [];
  for (let r = 0; r < NR; r++) {
    for (let c = 0; c < 4; c++) {
      const x = colX(c);
      const y = rowY(r);
      const a = stag(appear, r + c, 9, 3);
      let lit = 0;
      let litColor: string = C.ink;
      let dim = 0;
      if (focusCol > 0 && c !== FOCUS_C) dim = Math.max(dim, focusCol);
      if (rowFocus > 0 && r !== FOCUS_R) dim = Math.max(dim, rowFocus);
      // pulse down each column
      if (pulseDown > 0 && pulseDown < 1) {
        const pos = pulseDown * (NR + 1.5) - c * 0.25;
        lit = Math.max(lit, bump(clamp((pos - r) / 1.6)));
      }
      if (borrow > 0 && r >= 4) { lit = Math.max(lit, borrow); litColor = C.teal; }
      if (rowPulse > 0 && r === FOCUS_R) {
        const pos = rowPulse * 6 - c;
        lit = Math.max(lit, pos > 0 ? Math.max(0.55, bump(clamp(pos / 1.6))) : 0);
      }
      if (sweepRows > 0 && sweepRows < 1) lit = Math.max(lit, bump(clamp((sweepRows * (NR + 1.5) - r) / 1.6)));
      if (sweepCols > 0 && sweepCols < 1) lit = Math.max(lit, bump(clamp((sweepCols * 6.5 - c) / 1.6)));
      const u = (c / 3) * 0.6 + (r / 5) * 0.4;
      const sheen = Math.max(0, 1 - Math.abs(u - band) * 3.5);
      const hue = COL[COLS[c]];
      tiles.push(
        <Tile key={`${r}-${c}`} id={ID} x={x} y={y + 8 * (1 - a)} w={TW} h={TH} hue={hue} opacity={a} dim={dim * 0.8}
          glow={lit} glowColor={litColor} sheen={sheen} depth={1} />,
      );
      strips.push(
        <Strip key={`s${r}-${c}`} x={x + 14} y={y + 8 * (1 - a) + TH / 2} w={TW - 28} h={TH * 0.56} heights={TOK[r * 4 + c]}
          color={mix(hue, '#ffffff', 0.25 + 0.5 * lit)} opacity={a * (1 - dim * 0.8 * 0.62) * (0.55 + 0.45 * lit)} />,
      );
    }
  }

  // ── target column: one token per row, then four task slots, joined
  const targets: JSX.Element[] = [];
  for (let r = 0; r < NR; r++) {
    const y = rowY(r);
    const a = stag(appear, r + 4, 9, 3);
    let dim = 0;
    if (focusCol > 0) dim = Math.max(dim, focusCol);
    if (rowFocus > 0 && r !== FOCUS_R) dim = Math.max(dim, rowFocus);
    let glow = 0;
    if (rowPulse > 0 && r === FOCUS_R) glow = clamp(rowPulse * 6 - 4);
    if (overload > 0 && overload < 1) glow = Math.max(glow, bump(overload) * (0.5 + 0.5 * Math.sin(overload * 30)));
    if (tgtPulse > 0 && tgtPulse < 1) glow = Math.max(glow, bump(clamp((tgtPulse * (NR + 1.5) - r) / 1.6)));
    const f = fill < 0.99 ? lerp(0.35, 1, stag(clamp((fill - 0.35) / 0.65), r, NR, 3)) : 1;
    targets.push(
      <g key={`t${r}`} opacity={a * (1 - dim * 0.6)}>
        <TaskSlots x={tgx + 8} y={y + 4} w={TGW - 16} h={TH - 8} join={join} single={single} fill={f} glow={glow} />
      </g>,
    );
  }

  // header row
  const heads = COLS.map((name, c) => (
    <Label key={name} x={colX(c) + TW / 2} y={88} size={28} color={COL[name]} anchor="middle" weight={700}
      opacity={stag(appear, c, 5, 2) * (focusCol > 0 && c !== FOCUS_C ? 1 - focusCol * 0.5 : 1)}>{name}</Label>
  ));

  // ── line-specific marks
  const bandColO = g(scene.bandCol);
  const bandRowO = g(scene.bandRow);
  const ctxA = g(scene.ctxArcs);
  const upA = g(scene.upArc);
  const sideA = g(scene.sideArc);
  const blockA = g(scene.block);
  const kvA = g(scene.kv);
  const backA = g(scene.back);
  const ffnA = g(scene.ffn);
  const growA = smooth(g(scene.grow));
  const widen = g(scene.widen);
  const d1 = g(scene.dial1);
  const d2 = g(scene.dial2);
  const ctxLen = smooth(g(scene.ctxLen));

  const fx = colX(FOCUS_C) + TW; // the right edge of the focus column, where gate arcs bulge
  const cy = (r: number) => rowY(r) + TH / 2;
  const arcPairs: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]];

  // particles flowing from context rows down into query rows (sample axis "borrow")
  const parts: JSX.Element[] = [];
  if (borrow > 0.01) {
    for (let c = 0; c < 4; c++) {
      for (let k = 0; k < 5; k++) {
        const ph = (flow * 1.4 + k / 5 + c * 0.13) % 1;
        const y = lerp(rowY(0) + TH / 2, rowY(5) + TH / 2, ph);
        const x = colX(c) + TW / 2 + (k % 2 ? 22 : -22);
        parts.push(<circle key={`${c}-${k}`} cx={x} cy={y} r={4.5} fill={C.teal} opacity={borrow * (ph < 0.08 ? ph / 0.08 : ph > 0.9 ? (1 - ph) / 0.1 : 1) * 0.95} />);
      }
    }
  }

  const ffnTop = PLATE.y + PLATE.h + 34;
  const featH = 92;
  const taskH = lerp(92, 150, growA);
  const widenP = bump(widen);

  // gauge values
  const dr = g(scene.depthRun);
  const v1 = 0.5 + 0.08 * Math.sin(dr * 40) * (dr > 0 && dr < 1 ? 1 : 0.3);
  const nRatio = lerp(1, 8, ctxLen); // context grows eightfold
  const v2 = 0.12 + 0.76 * (Math.log(nRatio) / Math.log(8));

  const tgCenter = tgx + TGW / 2;

  return (
    <>
      <Camera {...camS}>
        <CastDefs id={ID} />
        <Pool id={ID} x={560} y={300} rx={620} ry={360} opacity={0.85 + 0.15 * Math.sin(life * 0.8)} />
        {copies}
        {/* the slab itself: a thick plate with a lit rim */}
        <g opacity={appear}>
          <rect x={PLATE.x + 10} y={PLATE.y + 12} width={PLATE.w + sepW} height={PLATE.h} rx={16} fill="#080b12" />
          <rect x={PLATE.x} y={PLATE.y} width={PLATE.w + sepW} height={PLATE.h} rx={16} fill="#151b29" stroke="#3a465c" strokeWidth={2} />
          <rect x={PLATE.x + 18} y={PLATE.y + 1.5} width={PLATE.w - 36} height={2} fill="#ffffff" opacity={0.18} />
          {/* context and query outlines */}
          <rect x={PLATE.x + 8} y={rowY(0) - 14} width={PLATE.w - 16 + sepW} height={rowY(3) + TH + 10 - (rowY(0) - 14)} rx={12} fill="none" stroke={C.teal} strokeWidth={2.5} opacity={0.85} />
          <rect x={PLATE.x + 8} y={rowY(4) - 10} width={PLATE.w - 16 + sepW} height={rowY(5) + TH + 10 - (rowY(4) - 10)} rx={12} fill="none" stroke={C.amber} strokeWidth={2.5} opacity={0.85} />
        </g>
        <g transform={`translate(${PLATE.x - 14},${(rowY(0) + rowY(3) + TH) / 2}) rotate(-90)`}>
          <Label x={0} y={0} size={26} color={C.teal} anchor="middle" weight={700} opacity={appear}>context</Label>
        </g>
        <g transform={`translate(${PLATE.x - 14},${(rowY(4) + rowY(5) + TH) / 2}) rotate(-90)`}>
          <Label x={0} y={0} size={26} color={C.amber} anchor="middle" weight={700} opacity={appear}>query</Label>
        </g>

        {/* line 0 bands */}
        {bandColO > 0.01 && <rect x={colX(1) - 8} y={rowY(0) - 16} width={TW + 16} height={rowY(5) + TH + 20 - rowY(0)} rx={14} fill="#ffffff" opacity={0.1 * bandColO} stroke={C.ink} strokeWidth={2.5} strokeOpacity={0.8 * bandColO} />}
        {bandRowO > 0.01 && <rect x={colX(0) - 10} y={rowY(4) - 8} width={tgx + TGW - colX(0) + 20} height={TH + 16} rx={14} fill="#ffffff" opacity={0.1 * bandRowO} stroke={C.ink} strokeWidth={2.5} strokeOpacity={0.8 * bandRowO} />}

        {tiles}
        {strips}
        {targets}
        {sep > 0.01 && (
          <rect x={tgx - 4} y={rowY(0) - 8} width={TGW + 8} height={rowY(5) + TH + 8 - (rowY(0) - 8)} rx={12} fill="none" stroke={C.violet} strokeWidth={2.5} opacity={smooth(sep) * (1 - rowFocus * 0.5)} />
        )}
        {heads}
        <Label x={tgCenter} y={88} size={28} color={C.violet} anchor="middle" weight={700} opacity={appear}>target</Label>
        {parts}

        {/* line 2: the gate, drawn on the balance column */}
        {ctxA > 0.01 && arcPairs.map(([a, b], k) => {
          const y1 = cy(a);
          const y2 = cy(b);
          const bulge = 18 + (b - a) * 12;
          return (
            <g key={k} opacity={ctxA}>
              <CurveArrow x1={fx - 4} y1={y1} cx={fx + bulge * 1.6} cy={(y1 + y2) / 2} x2={fx - 4} y2={y2} p={stag(ctxA, k, 6, 3)} color={C.teal} width={2.6} head={10} />
              <CurveArrow x1={fx - 4} y1={y2} cx={fx + bulge * 1.6} cy={(y1 + y2) / 2} x2={fx - 4} y2={y1} p={stag(ctxA, k, 6, 3)} color={C.teal} width={0} head={10} />
            </g>
          );
        })}
        {upA > 0.01 && [1, 3].map((rr, k) => (
          <CurveArrow key={k} x1={fx - 4} y1={cy(4) - 4} cx={fx + 70 + k * 6} cy={(cy(4) + cy(rr)) / 2} x2={fx - 2} y2={cy(rr) + 4} p={upA} color={C.good} width={4} head={14} />
        ))}
        {sideA > 0.01 && (
          <g>
            <CurveArrow x1={colX(FOCUS_C) + 4} y1={cy(4) + 6} cx={colX(FOCUS_C) - 46} cy={(cy(4) + cy(5)) / 2} x2={colX(FOCUS_C) - 14 + 18 * (1 - sideA)} y2={(cy(4) + cy(5)) / 2 + 2} p={sideA} color={C.bad} width={4} head={12} />
            <rect x={colX(FOCUS_C) - 52} y={(cy(4) + cy(5)) / 2 - 3} width={44} height={8} rx={4} fill={C.bad} opacity={blockA} />
            <Cross x={colX(FOCUS_C) - 30} y={(cy(4) + cy(5)) / 2 + 1} s={14} opacity={blockA} width={5} />
          </g>
        )}

        {/* line 3: the light crossing a row */}
        {rowPulse > 0 && rowPulse < 1 && (
          <circle cx={lerp(colX(0), tgx + TGW, rowPulse)} cy={cy(FOCUS_R)} r={10} fill={C.ink} opacity={0.9} />
        )}

        {/* line 4: task network */}
        {g(scene.taskNet) > 0.01 && (
          <g opacity={g(scene.taskNet)}>
            <Arrow x1={tgx + TGW + 6} y1={cy(4)} x2={984} y2={cy(4)} color={C.violet} width={4} head={14} />
            <rect x={988} y={cy(4) - 40} width={200} height={80} rx={14} fill="#241a35" stroke={C.violet} strokeWidth={2.5} />
            <Label x={1088} y={cy(4) - 6} size={26} anchor="middle" color={C.ink} weight={700}>task</Label>
            <Label x={1088} y={cy(4) + 24} size={26} anchor="middle" color={C.ink} weight={700}>network</Label>
          </g>
        )}

        {/* line 5: keys and values from features into the task slots */}
        {kvA > 0.01 && [0, 1, 2, 3].map((c) => {
          const x1 = colX(c) + TW / 2;
          const y1 = rowY(FOCUS_R) - 4;
          const x2 = tgx + 30 + c * 22;
          const lift = 40 + (3 - c) * 20;
          return <CurveArrow key={c} x1={x1} y1={y1} cx={(x1 + x2) / 2} cy={y1 - lift} x2={x2} y2={y1 + 2} p={stag(kvA, c, 4, 2)} color={C.violet} width={3.5} head={12} />;
        })}
        {backA > 0.01 && (
          <g opacity={backA * 0.85}>
            <CurveArrow x1={tgx + TGW / 2} y1={rowY(FOCUS_R) + TH + 6} cx={(colX(2) + tgx) / 2} cy={rowY(FOCUS_R) + TH + 60} x2={colX(2) + TW / 2} y2={rowY(FOCUS_R) + TH + 6} p={backA} color={C.dim} width={2.5} head={10} />
          </g>
        )}

        {/* line 6: two feed-forward networks */}
        {ffnA > 0.01 && (
          <g opacity={ffnA}>
            <rect x={colX(0)} y={ffnTop} width={colX(3) + TW - colX(0)} height={featH * ffnA} rx={14} fill="#1c2434" stroke={mix('#7b8597', C.ink, widenP)} strokeWidth={2.5 + widenP * 2} />
            <Label x={(colX(0) + colX(3) + TW) / 2} y={ffnTop + featH / 2 + 10} size={30} anchor="middle" weight={700}>features: own network</Label>
            <rect x={tgx + 8} y={ffnTop} width={TGW - 16} height={taskH * ffnA} rx={14} fill="#241a35" stroke={C.violet} strokeWidth={2.5} />
            {[0, 1, 2].map((k) => (
              <line key={k} x1={tgx + 28} y1={ffnTop + 22 + k * ((taskH - 44) / 2)} x2={tgx + TGW - 28} y2={ffnTop + 22 + k * ((taskH - 44) / 2)} stroke={C.violet} strokeWidth={3} opacity={0.6} />
            ))}
            <Label x={tgx + TGW + 18} y={ffnTop + 36} size={30} color={C.violet} weight={700}>task: own,</Label>
            <Label x={tgx + TGW + 18} y={ffnTop + 74} size={30} color={C.violet} weight={700} opacity={growA}>bigger network</Label>
          </g>
        )}
      </Camera>

      {/* screen-space words on the right */}
      {g(scene.lblSample) > 0.01 && (
        <g opacity={g(scene.lblSample)}>
          <Label x={960} y={250} size={30} weight={700}>sample axis:</Label>
          <Label x={960} y={290} size={30} weight={700}>down a column ↓</Label>
        </g>
      )}
      {bandColO > 0.01 && <Label x={960} y={240} size={30} weight={700} opacity={bandColO}>other samples ↕</Label>}
      {bandRowO > 0.01 && <Label x={960} y={cy(4) + 10} size={30} weight={700} opacity={bandRowO}>other variables ↔</Label>}
      {upA > 0.01 && (
        <g opacity={upA}>
          <Check x={978} y={cy(4) - 30} s={13} />
          <Label x={1002} y={cy(4) - 20} size={28} color={C.good} weight={700}>query → context</Label>
        </g>
      )}
      {blockA > 0.01 && (
        <g opacity={blockA}>
          <Cross x={978} y={cy(5) + 4} s={11} width={5} />
          <Label x={1002} y={cy(5) + 14} size={28} color={C.bad} weight={700}>query → query</Label>
        </g>
      )}
      {g(scene.lblFeat) > 0.01 && (
        <g opacity={g(scene.lblFeat)}>
          <Label x={960} y={cy(FOCUS_R) - 80} size={30} weight={700}>feature axis:</Label>
          <Label x={960} y={cy(FOCUS_R) - 42} size={30} weight={700}>across a row →</Label>
        </g>
      )}
      {g(scene.lblSlots) > 0.01 && <Label x={960} y={150} size={30} color={C.violet} weight={700} opacity={g(scene.lblSlots)}>4 task slots</Label>}
      {g(scene.lblJoin) > 0.01 && (
        <g opacity={g(scene.lblJoin)}>
          <Label x={960} y={214} size={28} weight={700}>joined into</Label>
          <Label x={960} y={248} size={28} weight={700}>one vector,</Label>
          <Label x={960} y={282} size={28} weight={700}>every block</Label>
        </g>
      )}
      {kvA > 0.01 && (
        <g opacity={kvA}>
          <Label x={960} y={cy(FOCUS_R) - 50} size={30} color={C.violet} weight={700}>task reads</Label>
          <Label x={960} y={cy(FOCUS_R) - 14} size={30} color={C.violet} weight={700}>features</Label>
        </g>
      )}
      {backA > 0.01 && (
        <g opacity={backA}>
          <Label x={960} y={cy(FOCUS_R) + 52} size={24} color={C.dim} weight={600}>features can</Label>
          <Label x={960} y={cy(FOCUS_R) + 80} size={24} color={C.dim} weight={600}>read the task</Label>
        </g>
      )}
      {g(scene.gateLbl) > 0.01 && (
        <g opacity={g(scene.gateLbl)}>
          <Label x={960} y={150} size={28} weight={700}>gated feed-forward</Label>
          <Label x={960} y={184} size={24} color={C.dim} weight={600}>(SwiGLU)</Label>
        </g>
      )}
      {g(scene.ctr) > 0.01 && (
        <g opacity={g(scene.ctr)}>
          <Label x={910} y={180} size={110} weight={800} mono>{Math.min(24, Math.round(stack + 1))}</Label>
          <Label x={1060} y={176} size={30} color={C.dim} weight={700}>blocks</Label>
        </g>
      )}
      <Gauge x={985} y={318} r={46} v={v1} band={[0.35, 0.65]} opacity={d1} />
      {d1 > 0.01 && (
        <g opacity={d1}>
          <Label x={1050} y={276} size={22} color={C.dim} weight={600}>normalized</Label>
          <Label x={1050} y={302} size={22} color={C.dim} weight={600}>queries and keys</Label>
          <Label x={1050} y={330} size={24} color={C.good} weight={700}>stable</Label>
        </g>
      )}
      {d2 > 0.01 && (
        <g opacity={d2}>
          <Gauge x={985} y={478} r={46} v={v2} band={[0, 1]} opacity={1} />
          <rect x={912} y={488 - 20 - 80 * ctxLen} width={18} height={20 + 80 * ctxLen} rx={4} fill={C.teal} opacity={0.9} />
          <Label x={1050} y={436} size={22} color={C.dim} weight={600}>query scaled by</Label>
          <Label x={1050} y={462} size={22} color={C.teal} weight={700}>context length</Label>
          <Label x={1050} y={490} size={22} color={C.dim} weight={600} mono>log(n/400)</Label>
        </g>
      )}
      {g(scene.sweepRows) > 0.01 && (
        <Label x={960} y={200} size={30} color={C.teal} weight={700} opacity={clamp(sweepRows * 4)}>rows → evidence</Label>
      )}
      {sweepCols > 0.01 && (
        <g opacity={clamp(sweepCols * 4)}>
          <Label x={960} y={260} size={30} weight={700}>columns →</Label>
          <Label x={960} y={296} size={30} weight={700}>mechanisms</Label>
        </g>
      )}
      {g(scene.lblEnd) > 0.01 && (
        <g opacity={g(scene.lblEnd)}>
          <Label x={960} y={360} size={30} color={C.violet} weight={700}>4 task slots →</Label>
          <Label x={960} y={396} size={30} color={C.violet} weight={700}>the answer</Label>
        </g>
      )}
    </>
  );
}
export const vizScene = () => scene;
