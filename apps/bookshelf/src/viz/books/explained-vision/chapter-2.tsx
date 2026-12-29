// Computer Vision, chapter 2: a bright bar's edge map folds into a 5×5 max-pooled map; nudging the bar one pixel
// changes 10 map cells but 0 pooled ones, the next nudge gets 5 through, and the corner lights other cells.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-2.voice.json';
import {
  CastDefs,
  CellGrid,
  CellNum,
  DIM,
  FIRE,
  FLASH,
  INK,
  PIX1,
  Plate,
  SAME,
  SOFT,
  StageGlow,
  Txt,
  WIN,
  WindowBox,
  barMap,
  bump,
  clamp01,
  fireColor,
  fmt,
  lerp,
  makeGrid,
  pixColor,
  pool2,
  smooth,
} from './cast';
import type { Grid } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-vision-2';

// ── data: the bar at columns 1–2, 2–3, 3–4 and 10–11 ───────────────────────
const BARS = [1, 2, 3, 10];
const MAPS = BARS.map(barMap);
const POOLS = MAPS.map(pool2);
const lerpGrid = (a: Grid, b: Grid, u: number) => (u <= 0 ? a : u >= 1 ? b : a.map((r, i) => r.map((v, j) => lerp(v, b[i][j], u))));
const gridAt = (list: Grid[], f: number) => {
  const i = Math.max(0, Math.min(list.length - 2, Math.floor(f)));
  return lerpGrid(list[i], list[i + 1], f - i);
};
/** which of the four cells in each pool window is the loudest (first one on ties) */
const argmax = (m: Grid, i: number, j: number) => {
  const cand = [
    [2 * i, 2 * j],
    [2 * i, 2 * j + 1],
    [2 * i + 1, 2 * j],
    [2 * i + 1, 2 * j + 1],
  ];
  let best = cand[0];
  for (const c of cand) if (m[c[0]][c[1]] > m[best[0]][best[1]]) best = c;
  return best;
};

// ── layout ─────────────────────────────────────────────────────────────────
interface Box {
  x: number;
  y: number;
  c: number;
}
const T_HOME: Box = { x: 88, y: 110, c: 18 };
const T_ROW: Box = { x: 146, y: 180, c: 20 };
const M_HOME: Box = { x: 360, y: 100, c: 44 };
const M_ROW: Box = { x: 446, y: 205, c: 19 };
const P_HOME: Box = { x: 880, y: 196, c: 64 };
const P_BIG: Box = { x: 420, y: 90, c: 88 };
const P_ROW: Box = { x: 696, y: 225, c: 30 };
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), c: lerp(a.c, b.c, u) });

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const thumb = tl.channel('thumb', 0);
  const bar = tl.channel('bar', 1);
  const ghost = tl.channel('ghost', 0);
  const fill = tl.channel('fill', 0);
  const mi = tl.channel('mi', 0); // which bar the map was computed for (index into BARS)
  const pi = tl.channel('pi', 0); // which bar the pooled map was computed for
  const colNums = tl.channel('colNums', 0);
  const fires = tl.channel('fires', 0);

  // line 0: the bar and its map; it fires at exact columns; a ghost shifted one pixel
  tl.tween(thumb, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(fill, 1, { at: 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(colNums, 1, { at: 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(fires, 1, { at: voice.on(0, 'fires') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(0, 'shifted') - 0.1, dur: 0.9, ease: ease.move });

  // line 1: a layer that memorizes coordinates; one nudge breaks it; a halo that cares less
  const memo = tl.channel('memo', 0);
  const crack = tl.channel('crack', 0);
  const halo = tl.channel('halo', 0);
  tl.tween(fires, 0, { at: voice.on(1, 'memorizes') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(memo, 1, { at: voice.on(1, 'memorizes') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(ghost, 0, { at: voice.on(1, 'brittle') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(bar, 2, { at: voice.on(1, 'brittle') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(mi, 1, { at: voice.on(1, 'brittle'), dur: 0.35, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(1, 'brittle') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(halo, 1, { at: voice.on(1, 'care') - 0.05, dur: 1.0, ease: ease.move });
  // the what-if is put back once the line is over
  const back = voice.end(1) + 0.2;
  tl.tween(memo, 0, { at: back, dur: 0.5, ease: ease.move });
  tl.tween(crack, 0, { at: back, dur: 0.5, ease: ease.move });
  tl.tween(halo, 0, { at: back, dur: 0.5, ease: ease.move });
  tl.tween(bar, 1, { at: back, dur: 0.6, ease: ease.move });
  tl.tween(mi, 0, { at: back + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(colNums, 0, { at: back, dur: 0.5, ease: ease.move });

  // line 2: max pooling; a 2×2 window steps two cells at a time; the loudest drops into the pooled map
  const formula = tl.channel('formula', 0);
  const win = tl.channel('win', 0); // 0..25 stops; the integer part is the stop
  const winOn = tl.channel('winOn', 0);
  const drop = tl.channel('drop', 0);
  const poolFill = tl.channel('poolFill', 0); // how many pooled cells are filled
  const jump = tl.channel('jump', 0);
  tl.tween(formula, 1, { at: voice.on(2, 'Max') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(winOn, 1, { at: voice.on(2, 'Slide') - 0.05, dur: 0.4, ease: ease.enter });
  const keep = voice.on(2, 'keep');
  tl.tween(drop, 1, { at: keep - 0.05, dur: 0.7, ease: ease.move });
  tl.set(poolFill, 1, keep + 0.6);
  tl.tween(win, 24.99, { at: keep + 0.9, dur: 3.2, ease: ease.linear });
  tl.tween(poolFill, 25, { at: keep + 0.9, dur: 3.2, ease: ease.linear });
  tl.tween(jump, 1, { at: keep + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(winOn, 0, { at: keep + 4.2, dur: 0.4, ease: ease.move });
  tl.tween(jump, 0, { at: voice.on(3, 'shrinks') + 0.6, dur: 0.4, ease: ease.move });

  // line 3: the map folds into the pooled map; three quarters gone; the strongest survives
  const fold = tl.channel('fold', 0);
  const strike = tl.channel('strike', 0);
  const mapVis = tl.channel('mapVis', 1);
  const poolPos = tl.channel('poolPos', 0); // 0 right column, 1 big in the middle
  const sizes = tl.channel('sizes', 0);
  const gone = tl.channel('gone', 0);
  const kept = tl.channel('kept', 0);
  const sh = voice.on(3, 'shrinks');
  tl.tween(formula, 0, { at: sh - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(fold, 1, { at: sh - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(sizes, 1, { at: voice.on(3, 'ten') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(3, 'Three') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(gone, 1, { at: voice.on(3, 'Three') - 0.05, dur: 0.5, ease: ease.enter });
  tl.set(mapVis, 0, voice.on(3, 'Three') + 1.2);
  tl.set(fold, 0, voice.on(3, 'Three') + 1.25);
  tl.set(strike, 0, voice.on(3, 'Three') + 1.25);
  tl.tween(poolPos, 1, { at: sh - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(kept, 1, { at: voice.on(3, 'strongest') - 0.05, dur: 0.6, ease: ease.enter });

  // line 4: pull back; nudge the bar; a wave recomputes everything downstream
  const wave = tl.channel('wave', 0);
  const nudgeTag = tl.channel('nudgeTag', 0);
  const l4 = voice.at(4);
  tl.tween(sizes, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(gone, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(kept, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(poolPos, 0, { at: l4 + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(mapVis, 1, { at: l4 + 0.4, dur: 0.9, ease: ease.enter });
  const ng = voice.on(4, 'Nudge');
  tl.tween(bar, 2, { at: ng - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(nudgeTag, 1, { at: ng, dur: 0.5, ease: ease.enter });
  const rc = voice.on(4, 'recompute');
  tl.tween(wave, 1, { at: rc - 0.1, dur: 1.6, ease: ease.linear });
  tl.set(mi, 1, rc + 1.5);
  tl.set(pi, 1, rc + 1.5);

  // line 5: the feature map takes the hit: ten cells
  const hit = tl.channel('hit', 0);
  const tick = tl.channel('tick', 0);
  const fmTag = tl.channel('fmTag', 0);
  tl.tween(hit, 1, { at: voice.on(5, 'feature') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fmTag, 1, { at: voice.on(5, 'map') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tick, 10, { at: voice.on(5, 'ten') - 0.05, dur: voice.on(5, 'change') - voice.on(5, 'ten'), ease: ease.linear });

  // line 6: the pooled map: not one of its 25 cells changed
  const same = tl.channel('same', 0);
  const pcount = tl.channel('pcount', 0);
  const inside = tl.channel('inside', 0);
  const circle = tl.channel('circle', 0);
  tl.tween(hit, 0, { at: voice.on(6, 'pooled'), dur: 0.5, ease: ease.move });
  tl.tween(fmTag, 0, { at: voice.on(6, 'pooled'), dur: 0.5, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(6, 'Not') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(pcount, 1, { at: voice.on(6, 'Not') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(inside, 1, { at: voice.on(6, 'stayed') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(circle, 1, { at: voice.on(6, 'maxima') - 0.05, dur: 0.6, ease: ease.draw });

  // line 7: push across a window boundary: five pooled cells change
  const divider = tl.channel('divider', 0);
  const five = tl.channel('five', 0);
  tl.tween(inside, 0, { at: voice.on(7, 'Push') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(circle, 0, { at: voice.on(7, 'Push') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(nudgeTag, 2, { at: voice.on(7, 'Push') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(bar, 3, { at: voice.on(7, 'Push') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(divider, 1, { at: voice.on(7, 'across') - 0.05, dur: 0.7, ease: ease.draw });
  tl.tween(mi, 2, { at: voice.on(7, 'across') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pi, 2, { at: voice.on(7, 'does') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(five, 1, { at: voice.on(7, 'does') - 0.05, dur: 0.5, ease: ease.enter });

  // line 8: stack convolution and pooling; one deep cell sees a wide patch
  const row = tl.channel('row', 0);
  const extra = tl.channel('extra', 0);
  const deep = tl.channel('deep', 0);
  const cone = tl.channel('cone', 0);
  const st = voice.on(8, 'Stack');
  tl.tween(divider, 0, { at: st - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(five, 0, { at: st - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(pcount, 0, { at: st - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(nudgeTag, 3, { at: st - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(row, 1, { at: st - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(extra, 1, { at: voice.on(8, 'pooling') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(deep, 1, { at: voice.on(8, 'one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cone, 4, { at: voice.on(8, 'wide') - 0.1, dur: 1.6, ease: ease.linear });

  // line 9: the price: which of the four cells fired is forgotten
  const close = tl.channel('close', 0);
  const glow9 = tl.channel('glow9', 0);
  const blur = tl.channel('blur', 0);
  tl.tween(row, 2, { at: voice.at(9) + 0.5, dur: 0.8, ease: ease.move }); // the row leaves
  tl.tween(close, 1, { at: voice.on(9, 'exact') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(glow9, 1, { at: voice.on(9, 'keeps') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(blur, 1, { at: voice.on(9, 'forgets') - 0.05, dur: 0.9, ease: ease.move });

  // line 10: detect everywhere, then pool; the gauge; the corner
  const l10 = tl.channel('l10', 0);
  const sweep10 = tl.channel('sweep10', 0);
  const fold10 = tl.channel('fold10', 0);
  const gauge = tl.channel('gauge', 0);
  const corner = tl.channel('corner', 0);
  tl.tween(close, 2, { at: voice.at(10) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(l10, 1, { at: voice.at(10) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(sweep10, 1, { at: voice.on(10, 'Detect') - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(fold10, 1, { at: voice.on(10, 'then') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(10, 'some') - 0.05, dur: 0.8, ease: ease.enter });
  const cn = voice.on(10, 'corner');
  tl.tween(bar, 10, { at: cn - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(pi, 3, { at: cn + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(corner, 1, { at: cn + 0.3, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, thumb, bar, ghost, fill, mi, pi, colNums, fires, memo, crack, halo, formula, win, winOn, drop,
    poolFill, jump, fold, strike, mapVis, poolPos, sizes, gone, kept, wave, nudgeTag, hit, tick, fmTag, same, pcount,
    inside, circle, divider, five, row, extra, deep, cone, close, glow9, blur, l10, sweep10, fold10, gauge, corner,
  };
}
const scene = buildScene();

// ── drawing helpers ────────────────────────────────────────────────────────
function Thumb({ b, bar, ghost }: { b: Box; bar: number; ghost: number }) {
  const n = 12;
  const bg = makeGrid(n, () => 0.04);
  const g = 1.5;
  return (
    <g>
      <Plate uid={UID} x={b.x} y={b.y} w={n * b.c} h={n * b.c} pad={7} />
      <CellGrid x={b.x} y={b.y} cell={b.c} grid={bg} color={pixColor} gap={g} rx={2} />
      <rect x={b.x + bar * b.c + g / 2} y={b.y + 2 * b.c + g / 2} width={2 * b.c - g} height={8 * b.c - g} rx={2} fill={PIX1} />
      {ghost > 0.01 && (
        <rect x={b.x + (bar + ghost) * b.c + g / 2} y={b.y + 2 * b.c + g / 2} width={2 * b.c - g} height={8 * b.c - g} rx={2} fill={PIX1} fillOpacity={0.25} stroke={PIX1} strokeWidth={2} strokeDasharray="5 4" opacity={Math.min(1, ghost * 3)} />
      )}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const camBase = s.get(scene.cam);
  const cam = {
    x: camBase.x + 6 * Math.sin(life * Math.PI * 2 * 2.9),
    y: camBase.y + 4 * Math.sin(life * Math.PI * 2 * 2.1 + 1),
    k: camBase.k * (1 + 0.01 * Math.sin(life * Math.PI * 2 * 1.6)),
  };
  const nodes: ReactNode[] = [];
  const late: ReactNode[] = [];
  const row = s.get(scene.row);
  const rowIn = smooth(clamp01(row));
  const rowOut = clamp01(row - 1);
  const close = s.get(scene.close);
  const l10 = s.get(scene.l10);
  const bar = s.get(scene.bar);
  const mi = s.get(scene.mi);
  const pi = s.get(scene.pi);
  const wave = s.get(scene.wave);
  const mapVis = s.get(scene.mapVis);
  const poolPos = smooth(s.get(scene.poolPos));
  const fold = s.get(scene.fold);
  const strike = s.get(scene.strike);
  const fold10 = s.get(scene.fold10);
  const sweep10 = s.get(scene.sweep10);
  const life2 = life * voice.duration;
  const waveX = lerp(20, 1260, wave);
  const waving = wave > 0 && wave < 1;

  // the stage of lines 0–8 leaves for the close-up of line 9, and comes back for line 10
  const mainOp = (1 - smooth(rowOut)) * (1 - clamp01(close * 2)) + l10 * (close > 1 ? 1 : 0);
  const inL10 = l10 > 0.001;

  // ── layout of the three objects ──
  const rowLay = inL10 ? 0 : rowIn;
  const tBox = lerpBox(T_HOME, T_ROW, rowLay);
  const mBox = lerpBox(M_HOME, M_ROW, rowLay);
  const pBase = inL10 ? P_BIG : lerpBox(P_HOME, P_BIG, poolPos);
  const pBox = lerpBox(pBase, P_ROW, rowLay);

  // ── values as computed ──
  const mapNow: Grid = waving ? makeGrid(10, (r, c) => (mBox.x + (c + 0.5) * mBox.c < waveX ? MAPS[1][r][c] : MAPS[0][r][c])) : gridAt(MAPS, mi);
  const poolNow: Grid = waving ? makeGrid(5, (r, c) => (pBox.x + (c + 0.5) * pBox.c < waveX ? POOLS[1][r][c] : POOLS[0][r][c])) : gridAt(POOLS, pi);

  if (mainOp > 0.01) {
    // ── the thumbnail ──
    const thumb = s.get(scene.thumb);
    nodes.push(
      <g key="thumb" opacity={thumb * mainOp}>
        <Thumb b={tBox} bar={bar} ghost={s.get(scene.ghost)} />
      </g>,
    );
    const nudgeTag = s.get(scene.nudgeTag);
    const tagText = nudgeTag < 1.5 ? 'bar: columns 1–2 → 2–3' : 'one more: columns 3–4';
    const tagOp = nudgeTag < 1.5 ? clamp01(nudgeTag) : 1 - Math.abs(nudgeTag - 2) * 2;
    const labelOp = (1 - rowLay) * (inL10 ? 0 : 1);
    nodes.push(
      <g key="tl" opacity={mainOp * labelOp}>
        <Txt x={tBox.x + 6 * tBox.c} y={tBox.y + 12 * tBox.c + 32} size={24} fill={SOFT} opacity={1 - clamp01(nudgeTag * 2)}>
          a bar stands in for the cat
        </Txt>
        <Txt x={tBox.x + 6 * tBox.c} y={tBox.y + 12 * tBox.c + 62} size={22} fill={DIM} opacity={1 - clamp01(nudgeTag * 2)}>
          (an example)
        </Txt>
        <Txt x={tBox.x + 6 * tBox.c} y={tBox.y + 12 * tBox.c + 34} size={24} fill={INK} weight={700} opacity={clamp01(tagOp)}>
          {tagText}
        </Txt>
      </g>,
    );

    // ── the 10×10 map ──
    const fill = s.get(scene.fill);
    const mapOp = mapVis * mainOp * (inL10 ? 0 : 1);
    if (mapOp > 0.01 || (inL10 && sweep10 > 0 && fold10 < 1)) {
      const foldU = smooth(inL10 ? fold10 : fold);
      const strikeU = inL10 ? smooth(clamp01(fold10 * 1.6 - 0.6)) : smooth(strike);
      const fillP = inL10 ? sweep10 : fill;
      const m = inL10 ? MAPS[2] : mapNow;
      const target = inL10 ? P_BIG : pBox;
      const cells: ReactNode[] = [];
      const halos: ReactNode[] = [];
      const strikes: ReactNode[] = [];
      for (let r = 0; r < 10; r++)
        for (let c = 0; c < 10; c++) {
          if (r * 10 + c >= fillP * 100) continue;
          const v = m[r][c];
          const pr = Math.floor(r / 2);
          const pc = Math.floor(c / 2);
          const [ar, ac] = argmax(m, pr, pc);
          const isMax = ar === r && ac === c;
          // folded: each cell shrinks into its quarter of the pooled cell; the loudest then fills the whole cell
          const qx = target.x + pc * target.c + (c % 2) * (target.c / 2);
          const qy = target.y + pr * target.c + (r % 2) * (target.c / 2);
          const qs = target.c / 2;
          let x = lerp(mBox.x + c * mBox.c, qx, foldU);
          let y = lerp(mBox.y + r * mBox.c, qy, foldU);
          let sz = lerp(mBox.c, qs, foldU);
          let a = 1;
          if (strikeU > 0) {
            if (isMax) {
              x = lerp(x, target.x + pc * target.c, strikeU);
              y = lerp(y, target.y + pr * target.c, strikeU);
              sz = lerp(sz, target.c, strikeU);
            } else a = 1 - strikeU;
          }
          if (a <= 0.01) continue;
          const gap = 3;
          if (v > 0.55)
            halos.push(<rect key={`h${r}-${c}`} x={x - 3} y={y - 3} width={sz + 6 - gap} height={sz + 6 - gap} rx={6} fill={FIRE} opacity={(v - 0.55) * 0.45 * a} />);
          cells.push(<rect key={`${r}-${c}`} x={x + gap / 2} y={y + gap / 2} width={sz - gap} height={sz - gap} rx={3} fill={fireColor(v)} opacity={a} />);
          if (!isMax && strikeU > 0 && a > 0.05)
            strikes.push(<line key={`s${r}-${c}`} x1={x + 4} y1={y + sz - 4} x2={x + sz - 4} y2={y + 4} stroke={FLASH} strokeWidth={2.5} opacity={a} />);
        }
      const plateOp = (1 - foldU) * clamp01(fillP * 40);
      (foldU > 0 ? late : nodes).push(
        <g key="map" opacity={inL10 ? 1 : mapOp}>
          <Plate uid={UID} x={mBox.x} y={mBox.y} w={10 * mBox.c} h={10 * mBox.c} opacity={plateOp} />
          {halos}
          {cells}
          {strikes}
        </g>,
      );
      // column numbers above it
      const colNums = s.get(scene.colNums) * mapOp;
      if (colNums > 0.01)
        nodes.push(
          <g key="cols" opacity={colNums}>
            {Array.from({ length: 10 }, (_, c) => (
              <Txt key={c} x={mBox.x + (c + 0.5) * mBox.c} y={mBox.y - 24} size={22} fill={DIM} weight={700}>
                {c}
              </Txt>
            ))}
          </g>,
        );
    }

    // line 0: it fires at exact columns
    const fires = s.get(scene.fires) * mainOp;
    if (fires > 0.01)
      nodes.push(
        <g key="fires" opacity={fires}>
          <rect x={mBox.x - 5} y={mBox.y - 5} width={3 * mBox.c + 10} height={10 * mBox.c + 10} rx={9} fill="none" stroke="#ffffff" strokeWidth={3.5} />
          <line x1={mBox.x + 3 * mBox.c + 8} y1={mBox.y + 5 * mBox.c} x2={850} y2={mBox.y + 5 * mBox.c} stroke={SOFT} strokeWidth={2} />
          <Txt x={862} y={mBox.y + 5 * mBox.c} size={30} anchor="start" weight={700} fill={INK}>
            fires at columns 0, 1, 2
          </Txt>
        </g>,
      );
    // line 1: the memorizing layer and its broken note
    const memo = s.get(scene.memo) * mainOp;
    if (memo > 0.01) {
      const crack = s.get(scene.crack);
      const halo = s.get(scene.halo);
      const shake = crack > 0 && crack < 1 ? Math.sin(life2 * 80) * 5 * (1 - crack) : 0;
      const nx = 880 + shake;
      const ny = 170;
      const c3x = mBox.x + 3.5 * mBox.c;
      nodes.push(
        <g key="memo" opacity={memo}>
          <rect x={mBox.x + 3 * mBox.c - 4} y={mBox.y - 4} width={mBox.c + 8} height={10 * mBox.c + 8} rx={8} fill="none" stroke={crack > 0.3 ? FLASH : SOFT} strokeWidth={3} strokeDasharray="7 5" />
          <path d={`M${c3x},${mBox.y - 6} C${c3x},${ny - 20} ${nx - 40},${ny + 40} ${nx},${ny + 40}`} fill="none" stroke={crack > 0.3 ? FLASH : SOFT} strokeWidth={2} />
          <rect x={nx} y={ny} width={330} height={92} rx={10} fill="#141b1c" stroke={crack > 0.3 ? FLASH : WIN} strokeWidth={3} />
          <Txt x={nx + 165} y={ny + 28} size={24} fill={DIM}>
            a layer that memorizes:
          </Txt>
          <Txt x={nx + 165} y={ny + 64} size={30} weight={800} fill={crack > 0.3 ? FLASH : INK}>
            “column 3 is dark”
          </Txt>
          {crack > 0.01 && (
            <path d={`M${nx + 120},${ny} l14,22 l-12,18 l16,20 l-10,18 l12,14`} fill="none" stroke={FLASH} strokeWidth={4} opacity={crack} />
          )}
          <Txt x={nx + 165} y={ny + 130} size={28} weight={700} fill={FLASH} opacity={crack}>
            after a nudge:
          </Txt>
          <Txt x={nx + 165} y={ny + 166} size={28} weight={700} fill={FLASH} opacity={crack}>
            column 3 lights up
          </Txt>
          {halo > 0.01 && (
            <rect x={mBox.x - 30 * halo} y={mBox.y - 10} width={4 * mBox.c + 60 * halo} height={10 * mBox.c + 20} rx={40} fill={FIRE} opacity={0.18 * halo} />
          )}
        </g>,
      );
    }

    // ── the pooled map ──
    const poolFill = s.get(scene.poolFill);
    const pOp = mainOp * clamp01(poolFill * 4) * (inL10 ? smooth(clamp01(fold10 * 1.6 - 0.6)) : 1);
    if (pOp > 0.01) {
      const strikeU = smooth(strike);
      const filled = inL10 ? 25 : poolFill;
      // during the fold the arriving map cells are the pooled cells; afterwards the grid shows them
      const showCells = fold > 0 ? strikeU >= 0.99 : true;
      const alpha = (r: number, c: number) => (r * 5 + c < filled ? 1 : 0);
      const same = s.get(scene.same);
      const kept = s.get(scene.kept);
      const corner = s.get(scene.corner);
      const nums: ReactNode[] = [];
      poolNow.forEach((rw, r) =>
        rw.forEach((v, c) => {
          if (alpha(r, c) < 1 || v < 0.3) return;
          nums.push(<CellNum key={`n${r}-${c}`} x={pBox.x} y={pBox.y} cell={pBox.c} r={r} c={c} text={fmt(v)} bg={v} size={pBox.c > 60 ? Math.min(30, pBox.c * 0.32) : 20} opacity={(1 - rowLay) * (showCells ? 1 : 0)} />);
        }),
      );
      nodes.push(
        <g key="pool" opacity={pOp}>
          <Plate uid={UID} x={pBox.x} y={pBox.y} w={5 * pBox.c} h={5 * pBox.c} />
          {showCells && <CellGrid x={pBox.x} y={pBox.y} cell={pBox.c} grid={poolNow} color={fireColor} glow={FIRE} alpha={alpha} gap={4} rx={5} />}
          {kept > 0.01 && <rect x={pBox.x - 6} y={pBox.y - 6} width={2 * pBox.c + 12} height={5 * pBox.c + 12} rx={10} fill="none" stroke="#ffffff" strokeWidth={4} opacity={kept} />}
          {same > 0.01 &&
            poolNow.map((rw, r) =>
              rw.map((_, c) => <rect key={`g${r}-${c}`} x={pBox.x + c * pBox.c + 2} y={pBox.y + r * pBox.c + 2} width={pBox.c - 4} height={pBox.c - 4} rx={6} fill="none" stroke={SAME} strokeWidth={4} opacity={bump(same)} />),
            )}
          {corner > 0.01 &&
            poolNow.map((rw, r) =>
              rw.map((_, c) => (POOLS[2][r][c] !== POOLS[3][r][c] ? <rect key={`f${r}-${c}`} x={pBox.x + c * pBox.c + 2} y={pBox.y + r * pBox.c + 2} width={pBox.c - 4} height={pBox.c - 4} rx={6} fill="none" stroke={FLASH} strokeWidth={4} opacity={corner} /> : null)),
            )}
          {nums}
        </g>,
      );
      // its name, once, beside it
      const big = inL10 || poolPos > 0.5;
      nodes.push(
        <Txt key="pname" x={pBox.x + 2.5 * pBox.c} y={big ? pBox.y - 32 : pBox.y + 5 * pBox.c + 34} size={28} fill={FIRE} weight={700} opacity={pOp * (1 - rowLay) * (inL10 ? 1 : Math.abs(poolPos - 0.5) * 2)}>
          pooled map
        </Txt>,
      );
    }

    // line 2: the formula, the window, the readout, the drop
    const formula = s.get(scene.formula) * mainOp;
    if (formula > 0.01)
      nodes.push(
        <Txt key="formula" x={mBox.x + 5 * mBox.c} y={50} size={34} weight={700} fill={INK} opacity={formula}>
          y = max(x₁, x₂, x₃, x₄)
        </Txt>,
      );
    const winOn = s.get(scene.winOn) * mainOp;
    if (winOn > 0.01) {
      const stop = Math.min(24, Math.floor(s.get(scene.win)));
      const wr = Math.floor(stop / 5);
      const wc = stop % 5;
      const m = mapNow;
      const vals = [m[2 * wr][2 * wc], m[2 * wr][2 * wc + 1], m[2 * wr + 1][2 * wc], m[2 * wr + 1][2 * wc + 1]];
      const mx = Math.max(...vals);
      const mxi = vals.indexOf(mx);
      nodes.push(<WindowBox key="win" uid={UID} x={mBox.x + 2 * wc * mBox.c} y={mBox.y + 2 * wr * mBox.c} w={2 * mBox.c} h={2 * mBox.c} opacity={winOn} />);
      // the four numbers, copied big, the loudest circled
      const rx = 900;
      const ry = 52;
      const rc = 52;
      nodes.push(
        <g key="readout" opacity={winOn}>
          <CellGrid x={rx} y={ry} cell={rc} grid={[vals.slice(0, 2), vals.slice(2)]} color={fireColor} gap={4} rx={5} />
          {vals.map((v, i) => (
            <CellNum key={i} x={rx} y={ry} cell={rc} r={Math.floor(i / 2)} c={i % 2} text={fmt(v)} bg={v} size={20} />
          ))}
          <circle cx={rx + ((mxi % 2) + 0.5) * rc} cy={ry + (Math.floor(mxi / 2) + 0.5) * rc} r={rc * 0.52} fill="none" stroke={WIN} strokeWidth={3.5} />
          <Txt x={rx + 2 * rc + 34} y={ry + rc} size={34} weight={800} fill={WIN}>
            →
          </Txt>
          <Txt x={rx + 2 * rc + 104} y={ry + rc} size={38} weight={800} fill={INK}>
            {fmt(mx)}
          </Txt>
        </g>,
      );
    }
    const drop = s.get(scene.drop);
    if (drop > 0.01 && drop < 0.999) {
      const u = smooth(drop);
      const x = lerp(900 + 2 * 52 + 104, pBox.x + 0.5 * pBox.c, u);
      const y = lerp(52 + 52, pBox.y + 0.5 * pBox.c, u) - 40 * bump(drop);
      nodes.push(
        <Txt key="drop" x={x} y={y} size={lerp(38, 24, u)} weight={800} fill="#ffffff">
          0.75
        </Txt>,
      );
    }
    const jump = s.get(scene.jump) * mainOp;
    if (jump > 0.01)
      nodes.push(
        <Txt key="jump" x={mBox.x + 5 * mBox.c} y={mBox.y + 10 * mBox.c + 36} size={28} fill={SOFT} opacity={jump}>
          the window jumps 2 cells
        </Txt>,
      );
    // line 3: the sizes
    const sizes = s.get(scene.sizes) * mainOp;
    const gone = s.get(scene.gone) * mainOp;
    const kept = s.get(scene.kept) * mainOp;
    if (sizes > 0.01)
      nodes.push(
        <g key="sizes">
          <Txt x={1050} y={170} size={36} weight={700} fill={INK} opacity={sizes}>
            10 × 10 = 100
          </Txt>
          <Txt x={1050} y={220} size={36} weight={700} fill={INK} opacity={sizes}>
            → 5 × 5 = 25
          </Txt>
          <Txt x={1050} y={300} size={34} weight={800} fill={FLASH} opacity={gone}>
            75 numbers gone
          </Txt>
          <Txt x={1050} y={380} size={28} weight={700} fill={INK} opacity={kept}>
            kept: the loudest
          </Txt>
          <Txt x={1050} y={416} size={28} weight={700} fill={INK} opacity={kept}>
            of each 4
          </Txt>
        </g>,
      );

    // line 5: the feature map's column 3, ten cells, counted
    const hit = s.get(scene.hit) * mainOp;
    if (hit > 0.01) {
      const tick = s.get(scene.tick);
      const n = Math.min(10, Math.floor(tick + 1e-6));
      const flashes: ReactNode[] = [];
      for (let r = 0; r < 10; r++) {
        const on = r < n ? 1 : 0.35 + 0.35 * Math.sin(life2 * 9);
        flashes.push(<rect key={r} x={mBox.x + 3 * mBox.c + 1} y={mBox.y + r * mBox.c + 1} width={mBox.c - 2} height={mBox.c - 2} rx={5} fill="none" stroke={FLASH} strokeWidth={4} opacity={on} />);
      }
      nodes.push(
        <g key="hit" opacity={hit}>
          {flashes}
          <Txt x={mBox.x + 5 * mBox.c} y={52} size={36} weight={800} fill={FLASH} opacity={clamp01(tick * 3)}>
            {`${n} / 100 cells changed`}
          </Txt>
        </g>,
      );
    }
    const fmTag = s.get(scene.fmTag) * mainOp;
    if (fmTag > 0.01)
      nodes.push(
        <Txt key="fm" x={mBox.x + 5 * mBox.c} y={mBox.y + 10 * mBox.c + 36} size={26} fill={SOFT} opacity={fmTag}>
          feature map = one detector's output grid
        </Txt>,
      );

    // lines 6 and 7: the pooled counter; the window that kept its maximum; the boundary
    const pcount = s.get(scene.pcount) * mainOp;
    const five = s.get(scene.five);
    if (pcount > 0.01) {
      const n = five > 0.5 ? 5 : 0;
      nodes.push(
        <g key="pc" opacity={pcount}>
          <Txt x={pBox.x + 2.5 * pBox.c} y={110} size={54} weight={800} fill={n > 0 ? FLASH : SAME}>
            {`${n} / 25`}
            <tspan fontSize={28} fill={SOFT} fontWeight={600}>
              {'  changed'}
            </tspan>
          </Txt>
        </g>,
      );
    }
    if (five > 0.01)
      nodes.push(
        <g key="five" opacity={five * mainOp}>
          {[0, 1, 2, 3, 4].map((r) => (
            <rect key={r} x={pBox.x + 2 * pBox.c + 2} y={pBox.y + r * pBox.c + 2} width={pBox.c - 4} height={pBox.c - 4} rx={6} fill="none" stroke={FLASH} strokeWidth={4.5} />
          ))}
        </g>,
      );
    const inside = s.get(scene.inside) * mainOp;
    if (inside > 0.01) {
      // the window at map rows 2–3, columns 2–3: before and after the nudge, both 1.00
      const before = [
        [1, 0],
        [1, 0],
      ];
      const after = [
        [1, 1],
        [1, 1],
      ];
      const bc = 40;
      nodes.push(
        <g key="inside" opacity={inside}>
          <WindowBox uid={UID} x={mBox.x + 2 * mBox.c} y={mBox.y + 2 * mBox.c} w={2 * mBox.c} h={2 * mBox.c} />
          <rect x={pBox.x + pBox.c - 3} y={pBox.y + pBox.c - 3} width={pBox.c + 6} height={pBox.c + 6} rx={8} fill="none" stroke={WIN} strokeWidth={4} />
          {[
            { g: before, x: 74, t: 'before' },
            { g: after, x: 184, t: 'after' },
          ].map((w) => (
            <g key={w.t}>
              <Txt x={w.x + bc} y={464} size={24} fill={DIM}>
                {w.t}
              </Txt>
              <CellGrid x={w.x} y={484} cell={bc} grid={w.g} color={fireColor} gap={3} rx={4} />
              <rect x={w.x - 3} y={481} width={2 * bc + 6} height={2 * bc + 6} rx={7} fill="none" stroke={WIN} strokeWidth={3} />
            </g>
          ))}
          <Txt x={170} y={598} size={26} weight={700} fill={INK}>
            same maximum: 1.00
          </Txt>
        </g>,
      );
    }
    const circle = s.get(scene.circle) * mainOp;
    if (circle > 0.01) {
      const cx = pBox.x + 1.5 * pBox.c;
      const cy = pBox.y + 1.5 * pBox.c;
      const r = pBox.c * 0.62;
      const len = 2 * Math.PI * r;
      nodes.push(<circle key="circ" cx={cx} cy={cy} r={r} fill="none" stroke={WIN} strokeWidth={4} strokeDasharray={len} strokeDashoffset={len * (1 - circle)} opacity={mainOp} />);
    }
    const divider = s.get(scene.divider) * mainOp;
    if (divider > 0.01) {
      const x = mBox.x + 4 * mBox.c;
      nodes.push(
        <g key="div" opacity={mainOp}>
          <line x1={x} x2={x} y1={mBox.y - 16} y2={lerp(mBox.y - 16, mBox.y + 10 * mBox.c + 16, divider)} stroke={WIN} strokeWidth={7} strokeLinecap="round" />
        </g>,
      );
    }

    // the wave that recomputes everything downstream
    if (waving)
      nodes.push(<rect key="wave" x={waveX - 30} y={60} width={60} height={520} rx={30} fill={FIRE} opacity={0.16} />);
  }

  // ── line 8: the stack of stages, and the cone of one deep cell ──
  if (rowIn > 0.01 && rowOut < 1) {
    const op = (1 - smooth(rowOut)) * mainOp;
    const extra = s.get(scene.extra);
    const deep = s.get(scene.deep);
    const cone = s.get(scene.cone);
    const m2: Box = { x: 906, y: 246, c: 36 };
    const p2: Box = { x: 1074, y: 270, c: 60 };
    nodes.push(
      <g key="extra" opacity={extra * op}>
        <Plate uid={UID} x={m2.x} y={m2.y} w={3 * m2.c} h={3 * m2.c} pad={6} />
        <CellGrid x={m2.x} y={m2.y} cell={m2.c} grid={makeGrid(3, () => 0.45)} color={fireColor} gap={3} rx={3} />
        <Plate uid={UID} x={p2.x} y={p2.y} w={p2.c} h={p2.c} pad={6} />
        <CellGrid x={p2.x} y={p2.y} cell={p2.c} grid={[[0.45 + 0.55 * deep]]} color={fireColor} glow={FIRE} gap={4} rx={5} />
      </g>,
    );
    // names under each stage
    const names: [string, Box, number][] = [
      ['image', tBox, 12],
      ['map', mBox, 10],
      ['pooled', pBox, 5],
      ['map 2', m2, 3],
      ['pooled 2', p2, 1],
    ];
    names.forEach(([t, b, n], i) =>
      nodes.push(
        <Txt key={`nm${i}`} x={b.x + (n * b.c) / 2} y={440} size={24} fill={DIM} opacity={op * (i < 3 ? rowIn : extra)}>
          {t}
        </Txt>,
      ),
    );
    // the cone: from the deep cell back through every stage to the image
    const regions: [Box, number][] = [
      [p2, 1],
      [m2, 2],
      [pBox, 4],
      [mBox, 8],
      [tBox, 10],
    ];
    const polys: ReactNode[] = [];
    for (let i = 0; i < 4; i++) {
      const u = clamp01(cone - i);
      if (u <= 0) continue;
      const [a, na] = regions[i];
      const [b, nb] = regions[i + 1];
      const ax = a.x + na * a.c;
      const bx = lerp(ax, b.x + nb * b.c, u);
      const bxl = lerp(a.x, b.x, u);
      const byt = lerp(a.y, b.y, u);
      const byb = lerp(a.y + na * a.c, b.y + nb * b.c, u);
      polys.push(
        <polygon key={`p${i}`} points={`${a.x},${a.y} ${ax},${a.y} ${ax},${a.y + na * a.c} ${a.x},${a.y + na * a.c} ${bxl},${byb} ${bx},${byb} ${bx},${byt} ${bxl},${byt}`} fill={WIN} opacity={0.0} />,
        <line key={`l${i}a`} x1={a.x} y1={a.y} x2={bxl} y2={byt} stroke={WIN} strokeWidth={2} opacity={0.8} />,
        <line key={`l${i}b`} x1={a.x} y1={a.y + na * a.c} x2={bxl} y2={byb} stroke={WIN} strokeWidth={2} opacity={0.8} />,
        <rect key={`r${i}`} x={bxl - 2} y={byt - 2} width={bx - bxl + 4} height={byb - byt + 4} rx={4} fill={WIN} fillOpacity={0.12} stroke={WIN} strokeWidth={3} opacity={u} />,
      );
    }
    // the first stage alone: one pooled cell is 2×2 map cells, which read 4×4 pixels
    const first = clamp01(cone - 3.2) * 1.25;
    nodes.push(
      <g key="cone" opacity={op}>
        {deep > 0.01 && <rect x={p2.x - 5} y={p2.y - 5} width={p2.c + 10} height={p2.c + 10} rx={8} fill="none" stroke={WIN} strokeWidth={4} opacity={deep} />}
        {polys}
        {first > 0.01 && <rect x={tBox.x - 3} y={tBox.y - 3} width={4 * tBox.c + 6} height={4 * tBox.c + 6} rx={4} fill="none" stroke="#ffffff" strokeWidth={3.5} opacity={first} />}
        <Txt x={640} y={510} size={30} weight={700} fill={INK} opacity={first}>
          one pooled cell sees 4 × 4 pixels: 2 + 3 − 1 = 4
        </Txt>
        <Txt x={640} y={556} size={28} fill={WIN} weight={700} opacity={first}>
          each stage widens it
        </Txt>
      </g>,
    );
  }

  // ── line 9: one pooled cell and its two possible windows ──
  if (close > 0.01 && close < 1.999) {
    const op = clamp01(close) * (1 - clamp01((close - 1) * 2));
    const glow9 = s.get(scene.glow9);
    const blur = s.get(scene.blur);
    const before = [
      [1, 0],
      [1, 0],
    ];
    const after = [
      [1, 1],
      [1, 1],
    ];
    const wc = 92;
    const win2 = (g: Grid, x: number, label: string) => (
      <g key={label}>
        <Txt x={x + wc} y={130} size={30} fill={SOFT} weight={700}>
          {label}
        </Txt>
        <Plate uid={UID} x={x} y={170} w={2 * wc} h={2 * wc} pad={8} rim={WIN} />
        <CellGrid x={x} y={170} cell={wc} grid={g} color={(v) => fireColor(lerp(v, 0.3, blur))} gap={5} rx={6} />
        {g.map((rw, r) =>
          rw.map((v, c) => (
            <g key={`${r}-${c}`}>
              <CellNum x={x} y={170} cell={wc} r={r} c={c} text={fmt(v)} bg={v} size={28} opacity={1 - blur} />
              <CellNum x={x} y={170} cell={wc} r={r} c={c} text="?" bg={0} size={44} opacity={blur} color={WIN} />
            </g>
          )),
        )}
      </g>
    );
    const cx = 640;
    const cy = 262;
    const pc = 150;
    nodes.push(
      <g key="close" opacity={op}>
        {win2(before, 130, 'bar at 1–2')}
        {win2(after, 966, 'bar at 2–3')}
        <path d={`M${130 + 2 * wc + 20},${cy} L${cx - pc / 2 - 20},${cy}`} stroke={WIN} strokeWidth={4} />
        <path d={`M${966 - 20},${cy} L${cx + pc / 2 + 20},${cy}`} stroke={WIN} strokeWidth={4} />
        <ellipse cx={cx} cy={cy} rx={pc * 1.1} ry={pc * 1.1} fill={`url(#${UID}-halo)`} opacity={0.4 + 0.6 * glow9} />
        <rect x={cx - pc / 2} y={cy - pc / 2} width={pc} height={pc} rx={14} fill={fireColor(1)} />
        <Txt x={cx} y={cy} size={56} weight={800} fill="#0d1213" halo={false}>
          1.00
        </Txt>
        <Txt x={cx} y={cy + pc / 2 + 40} size={28} fill={FIRE} weight={700}>
          pooled cell
        </Txt>
        <Txt x={cx} y={470} size={32} weight={700} fill={INK} opacity={glow9}>
          both give 1.00
        </Txt>
        <Txt x={cx} y={520} size={32} weight={700} fill={WIN} opacity={blur}>
          which of the 4 cells? lost
        </Txt>
      </g>,
    );
  }

  // ── line 10: the gauge and the corner ──
  if (inL10) {
    const gauge = s.get(scene.gauge);
    const corner = s.get(scene.corner);
    const gx = 880;
    const rows: [string, number, number][] = [
      ['1st nudge', 0, 180],
      ['2nd nudge', 5, 290],
    ];
    nodes.push(
      <g key="gauge" opacity={gauge * l10}>
        {rows.map(([t, n, y]) => (
          <g key={t}>
            <Txt x={gx} y={y} size={28} anchor="start" fill={SOFT} weight={700}>
              {`${t}: ${n} / 25 changed`}
            </Txt>
            <rect x={gx} y={y + 26} width={300} height={22} rx={6} fill="#101617" stroke="#4a5558" strokeWidth={2} />
            {n > 0 && <rect x={gx} y={y + 26} width={(300 * n) / 25} height={22} rx={6} fill={FLASH} />}
          </g>
        ))}
      </g>,
      <Txt key="cornerT" x={P_BIG.x + 2.5 * P_BIG.c} y={P_BIG.y + 5 * P_BIG.c + 40} size={30} weight={700} fill={INK} opacity={corner}>
        bar in the corner: a different column fires
      </Txt>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageGlow uid={UID} />
      <Camera {...cam}>
        {nodes}
        {late}
      </Camera>
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
