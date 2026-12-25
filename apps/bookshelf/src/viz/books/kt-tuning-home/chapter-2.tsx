// Tuning at Home, chapter 2: an ordinary training config gains two lines, and the injection rules sweep the 61-layer
// model column, swapping its grey stock experts, attention and router for the KTransformers versions.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ADAPTER_LIT,
  BGHEX,
  CARD_LIT,
  CPU,
  CPU_LIT,
  Card,
  CastDefs,
  EXPERT,
  Glow,
  INK,
  Label,
  ROUTER,
  SOFT,
  STOCK,
  StageLight,
  WEIGHT_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-tuning-home-2';

interface R {
  x: number;
  y: number;
  w: number;
  h: number;
}
const lerpR = (a: R, b: R, t: number): R => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

// ── the model column: 61 layers, the first 3 dense ──
const LAYERS = 61;
const DENSE = 3;
const COL_SMALL: R = { x: 790, y: 150, w: 400, h: 380 };
const COL_BIG: R = { x: 624, y: 116, w: 446, h: 424 };
const ATT_F = 90 / 450; // attention part, as a fraction of the width
const RT_X = 106 / 450;
const RT_W = 50 / 450;
const EX_X = 174 / 450;
const HOT_LAYER = 30;
const HOT_COL = 9;

// ── the config page ──
const PAGE_L0: R = { x: 90, y: 110, w: 470, h: 400 };
const PAGE_L2: R = { x: 50, y: 100, w: 500, h: 440 };
const PAGE_CARD: R = { x: 50, y: 84, w: 500, h: 112 };
const PAGE_L7: R = { x: 50, y: 116, w: 500, h: 420 };
const ORDINARY = 8;
const INSERT_AT = 5;
const LINE_W = [0.62, 0.38, 0.5, 0.3, 0.56, 0.44, 0.34, 0.52];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, at: number, dur: number, e = ease.enter, to = 1) => {
    const c = tl.channel(name, 0);
    tl.tween(c, to, { at, dur, ease: e });
    return c;
  };

  // page geometry runs on one rect channel
  const page = tl.channel<R>('page', PAGE_L0);
  const pageScale = tl.channel('pageScale', 1);
  const dim = tl.channel('dim', 1); // how much of the ordinary page is showing
  const col = tl.channel<R>('col', COL_SMALL);

  // L0
  const pageIn = ch('pageIn', 0, 0.7, ease.move);
  const fill = ch('fill', 0.3, 5.5, ease.linear);
  const colIn = ch('colIn', 0.2, 0.8, ease.move);
  const tagData = ch('tagData', voice.on(0, 'data') - 0.1, 0.5, ease.pop);
  const tagSched = ch('tagSched', voice.on(0, 'schedule') - 0.1, 0.5, ease.pop);
  const tagConf = ch('tagConf', voice.on(0, 'configs') - 0.1, 0.5, ease.pop);

  // L1: install
  const tagsOut = ch('tagsOut', voice.at(1), 0.5);
  tl.tween(pageScale, 0.32, { at: voice.at(1), dur: 0.9, ease: ease.move });
  const box = ch('box', voice.on(1, 'package') - 0.1, 0.7, ease.move);
  const open = ch('open', voice.on(1, 'installing') - 0.1, 0.6, ease.move);
  const bin = ch('bin', voice.on(1, 'installing') - 0.1, 0.6, ease.move);
  const k1 = ch('k1', voice.on(1, 'kernel') - 0.2, 0.8, ease.move);
  const k2 = ch('k2', voice.on(1, 'transformers') - 0.2, 0.8, ease.move);
  const k3 = ch('k3', voice.on(1, 'accelerate') - 0.2, 0.8, ease.move);
  const lid = ch('lid', voice.on(1, 'environment') - 0.1, 0.6, ease.move);

  // L2: the two lines
  const binOut = ch('binOut', voice.at(2), 1.0, ease.move);
  tl.tween(pageScale, 1, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(page, PAGE_L2, { at: voice.at(2), dur: 1.0, ease: ease.move });
  const ins = ch('ins', voice.on(2, 'two lines') - 0.1, 0.8, ease.move);
  const flip = ch('flip', voice.on(2, 'switch') - 0.1, 0.4, ease.pop);
  const path = ch('path', voice.on(2, 'one path') - 0.1, 0.9, ease.move);

  // L3: engine swap
  tl.tween(page, PAGE_CARD, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(dim, 0, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(col, COL_BIG, { at: voice.on(3, 'engine swap') - 0.1, dur: 1.2, ease: ease.move });
  const scan = ch('scan', voice.on(3, 'injection') - 0.1, voice.after(3, 'name') - voice.on(3, 'injection') + 0.1, ease.linear);
  const oneMod = ch('oneMod', voice.on(3, 'expert module') - 0.1, 0.5);
  const swapE = ch('swapE', voice.on(3, 'replace') - 0.1, 1.5, ease.linear);
  const nameE = ch('nameE', voice.on(3, 'K Transformers') - 0.1, 0.5);

  // L4: the rule as text, one module, its generate path
  const oneOut = ch('oneOut', voice.at(4), 0.4);
  const rule = ch('rule', voice.on(4, 'plain text') - 0.1, 1.0, ease.linear);
  const match = ch('match', voice.on(4, 'matches') - 0.1, 1.0, ease.move);
  const flow = ch('flow', voice.on(4, 'runs') - 0.1, 0.6, ease.move);
  const gen = ch('gen', voice.on(4, 'generate') - 0.1, voice.after(4, 'processor') - voice.on(4, 'generate') + 0.1, ease.move);
  const back = ch('back', voice.on(4, 'sends') - 0.1, voice.after(4, 'card') - voice.on(4, 'sends') + 0.1, ease.move);

  // L5: attention, router, cards
  const out4 = ch('out4', voice.at(5), 0.6);
  const swapA = ch('swapA', voice.on(5, 'attention') - 0.1, 1.0, ease.linear);
  const swapR = ch('swapR', voice.on(5, 'router') - 0.1, 1.0, ease.linear);
  const cards = ch('cards', voice.on(5, 'placed') - 0.1, 0.8, ease.move);

  // L6: one accelerate launch
  const type1 = ch('type1', voice.on(6, 'one') - 0.15, 0.8, ease.linear);
  const type2 = ch('type2', voice.on(6, 'distributed') - 0.1, 1.0, ease.linear);
  const type3 = ch('type3', voice.on(6, 'training recipe') - 0.1, 0.6, ease.pop);
  const wave = ch('wave', voice.on(6, 'new machinery') - 0.2, 2.2, ease.linear);

  // L7: the clean frame
  const out6 = ch('out6', voice.at(7), 0.6);
  tl.tween(page, PAGE_L7, { at: voice.at(7) + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(dim, 1, { at: voice.at(7) + 0.2, dur: 1.1, ease: ease.move });
  const honest = ch('honest', voice.on(7, 'two honest') - 0.1, 0.6);
  const engine = ch('engine', voice.on(7, 'transplanted') - 0.1, 0.6);

  return {
    tl, life, page, pageScale, dim, col, pageIn, fill, colIn, tagData, tagSched, tagConf, tagsOut, box, open, bin, k1, k2, k3,
    lid, binOut, ins, flip, path, scan, oneMod, swapE, nameE, oneOut, rule, match, flow, gen, back, out4, swapA, swapR,
    cards, type1, type2, type3, wave, out6, honest, engine,
  };
}
const scene = buildScene();

/** the row rect of layer i in a column */
const rowOf = (c: R, i: number) => {
  const rh = c.h / LAYERS;
  return { y: c.y + i * rh, h: rh };
};
const hotSquare = (c: R): R => {
  const r = rowOf(c, HOT_LAYER);
  const ex = c.x + c.w * EX_X;
  const pitch = 7 * (c.w / 450);
  return { x: ex + HOT_COL * pitch, y: r.y, w: pitch, h: r.h };
};

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const page = s.get(scene.page);
  const pageScale = v(scene.pageScale);
  const dim = v(scene.dim);
  const col = s.get(scene.col);
  const pageIn = v(scene.pageIn);
  const fill = v(scene.fill);
  const colIn = v(scene.colIn);
  const tagsOut = v(scene.tagsOut);
  const box = v(scene.box);
  const open = v(scene.open);
  const bin = v(scene.bin);
  const kk = [v(scene.k1), v(scene.k2), v(scene.k3)];
  const lid = v(scene.lid);
  const binOut = v(scene.binOut);
  const ins = v(scene.ins);
  const flip = v(scene.flip);
  const path = v(scene.path);
  const scan = v(scene.scan);
  const oneMod = v(scene.oneMod);
  const swapE = v(scene.swapE);
  const nameE = v(scene.nameE);
  const oneOut = v(scene.oneOut);
  const rule = v(scene.rule);
  const match = v(scene.match);
  const flow = v(scene.flow);
  const gen = v(scene.gen);
  const back = v(scene.back);
  const out4 = v(scene.out4);
  const swapA = v(scene.swapA);
  const swapR = v(scene.swapR);
  const cards = v(scene.cards);
  const type1 = v(scene.type1);
  const type2 = v(scene.type2);
  const type3 = v(scene.type3);
  const wave = v(scene.wave);
  const out6 = v(scene.out6);
  const honest = v(scene.honest);
  const engine = v(scene.engine);

  const els: ReactNode[] = [];
  const hud: ReactNode[] = [];
  const spin = life * 0.3;

  // ── the model column ──
  const rh = col.h / LAYERS;
  const big = clamp01((col.w - COL_SMALL.w) / (COL_BIG.w - COL_SMALL.w));
  const colOp = smooth(colIn);
  const attX = col.x;
  const attW = col.w * ATT_F;
  const rtX = col.x + col.w * RT_X;
  const rtW = col.w * RT_W;
  const exX = col.x + col.w * EX_X;
  const exW = col.w - col.w * EX_X;
  const pitch = 7 * (col.w / 450);
  const rows: ReactNode[] = [];
  const scanY = col.y + col.h * scan;
  const breathe = 0.5 + 0.5 * Math.sin(life * 1.3);
  for (let i = 0; i < LAYERS; i++) {
    const y = col.y + i * rh;
    const h = rh - Math.max(1, rh * 0.18);
    const pi = i / (LAYERS - 1);
    const a = smooth(clamp01(swapA * 1.4 - pi * 0.4));
    const r = smooth(clamp01(swapR * 1.4 - pi * 0.4));
    const e = smooth(clamp01(swapE * 1.35 - pi * 0.35));
    const wv = wave > 0 && wave < 1 ? bump(clamp01((wave * 1.4 - pi * 0.4) * 3)) : 0;
    const attCol = mix(STOCK, WEIGHT_LIT, a);
    rows.push(<rect key={`a${i}`} x={attX} y={y} width={attW} height={h} rx={1.5} fill={mix(attCol, '#ffffff', 0.5 * wv)} />);
    if (i < DENSE) {
      // dense layers: one plain feed-forward block, no router, no experts
      rows.push(<rect key={`d${i}`} x={rtX} y={y} width={col.x + col.w - rtX} height={h} rx={1.5} fill={mix(STOCK, '#8796ab', 0.25)} />);
      continue;
    }
    rows.push(<rect key={`r${i}`} x={rtX} y={y} width={rtW} height={h} rx={1.5} fill={mix(mix(STOCK, ROUTER, r), '#ffffff', 0.5 * wv)} />);
    const matched = scan > 0 && scanY > y ? 1 : 0;
    rows.push(<rect key={`e${i}`} x={exX} y={y} width={exW} height={h} fill={`url(#${UID}-stock)`} />);
    if (e > 0.01) rows.push(<rect key={`k${i}`} x={exX} y={y} width={exW} height={h} fill={`url(#${UID}-kt)`} opacity={e} />);
    if (matched && e < 0.99) rows.push(<rect key={`m${i}`} x={exX - 1} y={y - 0.5} width={exW + 2} height={h + 1} fill="none" stroke="#ffffff" strokeOpacity={0.55 * (1 - e)} strokeWidth={1} />);
    if (wv > 0.01) rows.push(<rect key={`w${i}`} x={exX} y={y} width={exW} height={h} fill="#ffffff" opacity={0.35 * wv} />);
  }
  els.push(
    <g key="column" opacity={colOp} transform={`translate(${(1 - colOp) * 40}, 0)`}>
      <Glow uid={UID} kind="glowOrange" x={col.x + col.w * 0.6} y={col.y + col.h / 2} r={col.w * 0.75} opacity={0.12 + 0.3 * smooth(swapE) * (0.7 + 0.3 * breathe)} />
      <rect x={col.x - 12} y={col.y - 12} width={col.w + 24} height={col.h + 24} rx={10} fill={BGHEX} opacity={0.6} />
      <rect x={col.x - 12} y={col.y - 12} width={col.w + 24} height={col.h + 24} rx={10} fill="none" stroke={mix(STOCK, '#8fa3bd', 0.5)} strokeWidth={2} />
      {rows}
      {scan > 0 && scan < 1 && (
        <g>
          <rect x={col.x - 20} y={scanY - 3} width={col.w + 40} height={6} rx={3} fill="#ffffff" opacity={0.9} />
          <Glow uid={UID} kind="glowWhite" x={col.x + col.w / 2} y={scanY} r={60} opacity={0.6} />
        </g>
      )}
    </g>,
  );
  // column names
  const smallName = colOp * (1 - big);
  hud.push(<Label key="model" x={COL_SMALL.x + COL_SMALL.w / 2} y={COL_SMALL.y - 32} text="the model" size={30} color={SOFT} opacity={smallName} />);
  const partOp = smooth(big, 0.6, 1) * (1 - engine);
  hud.push(<Label key="attN" x={attX + attW / 2} y={col.y - 22} text="attention" size={22} color={mix('#9fb0c6', WEIGHT_LIT, smooth(swapA))} opacity={partOp} />);
  hud.push(<Label key="rtN" x={rtX + rtW / 2} y={col.y - 48} text="router" size={22} color={mix('#9fb0c6', ROUTER, smooth(swapR))} opacity={partOp} />);
  hud.push(<line key="rtTick" x1={rtX + rtW / 2} y1={col.y - 42} x2={rtX + rtW / 2} y2={col.y - 16} stroke="#9fb0c6" strokeWidth={1.5} opacity={partOp} />);
  hud.push(<Label key="exN" x={exX + exW / 2} y={col.y - 22} text="experts" size={22} color="#9fb0c6" opacity={partOp * (1 - nameE)} />);
  hud.push(<Label key="exN2" x={exX + exW / 2} y={col.y - 22} text="KTransformersExperts" size={22} color={EXPERT} family={mono} weight={700} opacity={partOp * nameE} />);
  hud.push(<Label key="engine" x={col.x + col.w / 2} y={col.y - 30} text="engine swapped" size={32} color={EXPERT} weight={700} opacity={engine} />);

  // one expert module, named
  const hs = hotSquare(col);
  const oneOp = vis(oneMod, oneOut);
  if (oneOp > 0.01) {
    hud.push(
      <g key="oneMod" opacity={oneOp}>
        <rect x={hs.x - 4} y={hs.y - 4} width={hs.w + 8} height={hs.h + 8} fill="none" stroke="#ffffff" strokeWidth={2.5} />
        <line x1={hs.x - 6} y1={hs.y + hs.h / 2} x2={520} y2={hs.y + hs.h / 2} stroke="#ffffff" strokeWidth={1.5} opacity={0.7} />
        <Label x={500} y={hs.y - 6} text="one expert module" size={28} color={INK} anchor="end" weight={700} />
        <Label x={500} y={hs.y + 34} text="a small sub-network" size={24} color={SOFT} anchor="end" />
      </g>,
    );
  }

  // ── the config page ──
  const pOp = smooth(pageIn);
  const insP = smooth(ins);
  const items: { kind: 'title' | 'line' | 'ins'; i: number; h: number }[] = [];
  items.push({ kind: 'title', i: 0, h: 64 * dim });
  for (let i = 0; i < ORDINARY; i++) {
    if (i === INSERT_AT) {
      items.push({ kind: 'ins', i: 0, h: 46 * insP });
      items.push({ kind: 'ins', i: 1, h: 46 * insP });
    }
    items.push({ kind: 'line', i, h: 34 * dim });
  }
  const pageEls: ReactNode[] = [];
  let cy = page.y + 18;
  const textOp = smooth(pageScale, 0.75, 1);
  const lineOf: Record<string, number> = {};
  for (const it of items) {
    const mid = cy + it.h / 2;
    if (it.kind === 'title' && it.h > 4) {
      pageEls.push(<Label key="title" x={page.x + 26} y={mid + 11} text="LLaMA-Factory" size={30} color={INK} anchor="start" weight={700} opacity={dim * textOp} halo={false} />);
      pageEls.push(<line key="tline" x1={page.x + 20} y1={cy + it.h - 4} x2={page.x + page.w - 20} y2={cy + it.h - 4} stroke={SOFT} strokeOpacity={0.3 * dim} strokeWidth={1.5} />);
    } else if (it.kind === 'line' && it.h > 2) {
      const typed = clamp01(fill * (ORDINARY + 1) - it.i);
      const w = (page.w - 60) * LINE_W[it.i] * typed;
      lineOf[`l${it.i}`] = mid;
      pageEls.push(<rect key={`l${it.i}`} x={page.x + 26} y={mid - 5} width={w * 0.35} height={10} rx={5} fill="#7f93b0" opacity={0.75 * dim} />);
      pageEls.push(<rect key={`v${it.i}`} x={page.x + 26 + w * 0.35 + 12} y={mid - 5} width={Math.max(0, w * 0.65 - 12)} height={10} rx={5} fill="#56657d" opacity={0.75 * dim} />);
    } else if (it.kind === 'ins' && it.h > 2) {
      const op = smooth(ins, 0.4, 1) * textOp;
      const glowOp = 0.25 + 0.35 * honest + 0.25 * bump(it.i === 0 ? flip : path);
      pageEls.push(<rect key={`ib${it.i}`} x={page.x + 12} y={mid - 19} width={page.w - 24} height={38} rx={8} fill={ADAPTER_LIT} opacity={glowOp * op * 0.35} />);
      if (it.i === 0) {
        pageEls.push(<Label key="i0" x={page.x + 26} y={mid + 8} text="use_kt:" size={24} color={INK} anchor="start" family={mono} weight={700} opacity={op} halo={false} />);
        // the switch
        const sx = page.x + 150;
        const on = smooth(flip);
        pageEls.push(
          <g key="switch" opacity={op}>
            <rect x={sx} y={mid - 13} width={52} height={26} rx={13} fill={mix('#3a4456', ADAPTER_LIT, on)} />
            <circle cx={sx + 13 + 26 * on} cy={mid} r={10} fill="#ffffff" />
          </g>,
        );
        pageEls.push(<Label key="true" x={page.x + 216} y={mid + 8} text="true" size={24} color={ADAPTER_LIT} anchor="start" family={mono} weight={700} opacity={op * on} halo={false} />);
      } else {
        pageEls.push(<Label key="i1" x={page.x + 26} y={mid + 8} text="kt_optimize_rule:" size={22} color={INK} anchor="start" family={mono} weight={700} opacity={op} halo={false} />);
        lineOf.path = mid;
      }
    }
    cy += it.h;
  }
  const pageH = cy - page.y + 14;
  if (pOp > 0.01) {
    els.push(
      <g key="page" opacity={pOp} transform={`translate(${page.x}, ${page.y}) scale(${pageScale}) translate(${-page.x + (1 - pOp) * -40}, ${-page.y})`}>
        <rect x={page.x + 6} y={page.y + 9} width={page.w} height={pageH} rx={14} fill="#000" opacity={0.35} />
        <rect x={page.x} y={page.y} width={page.w} height={pageH} rx={14} fill="#121a2a" />
        <rect x={page.x} y={page.y} width={page.w} height={pageH} rx={14} fill="none" stroke="#3d4d66" strokeWidth={2} />
        {pageEls}
      </g>,
    );
  }
  // the path chip: slides out of the page toward the model
  const pathY = lineOf.path;
  if (path > 0.01 && pathY !== undefined) {
    const p = smooth(path);
    const x0 = page.x + 240;
    const chipX = lerp(x0, x0 + 14, p);
    const pw = 292;
    const pathOp = smooth(path, 0, 0.5);
    hud.push(
      <g key="path" opacity={pathOp}>
        <rect x={chipX} y={pathY - 18} width={pw * p} height={36} rx={8} fill="#1d2a40" stroke={EXPERT} strokeWidth={2} />
        <Label x={chipX + 12} y={pathY + 7} text="…sft-amx-multi-gpu.yaml" size={20} color={EXPERT} anchor="start" family={mono} weight={700} opacity={smooth(path, 0.5, 1)} halo={false} />
      </g>,
    );
  }

  // L0 tags
  const tagOp = (t: number) => clamp01(t) * (1 - tagsOut);
  const tags = [
    { t: 'data', p: v(scene.tagData), line: 'l1' },
    { t: 'schedule', p: v(scene.tagSched), line: 'l3' },
    { t: 'configs', p: v(scene.tagConf), line: 'l6' },
  ];
  tags.forEach((tg, i) => {
    const y = lineOf[tg.line];
    if (y === undefined || tg.p <= 0.01) return;
    const op = tagOp(tg.p);
    if (op <= 0.01) return;
    const x = PAGE_L0.x + PAGE_L0.w + 18;
    const c = [CARD_LIT, CPU_LIT, WEIGHT_LIT][i];
    hud.push(
      <g key={`tag${i}`} opacity={op} transform={`translate(${(1 - smooth(tg.p)) * 30}, 0)`}>
        <line x1={PAGE_L0.x + PAGE_L0.w - 30} y1={y} x2={x} y2={y} stroke={c} strokeWidth={2.5} />
        <rect x={x} y={y - 22} width={150} height={44} rx={22} fill={mix(c, '#0a0e1a', 0.75)} stroke={c} strokeWidth={2.5} />
        <Label x={x + 75} y={y + 9} text={tg.t} size={26} color="#ffffff" weight={700} halo={false} />
      </g>,
    );
  });

  // ── L1: the install ──
  const bOp = smooth(box) * (1 - smooth(lid, 0.5, 1));
  if (bOp > 0.01) {
    const bx = 330;
    const by = 140 + (1 - smooth(box)) * -40;
    const lidA = -125 * smooth(open);
    hud.push(
      <g key="box" opacity={bOp}>
        <Label x={bx + 100} y={by - 22} text="pip install" size={24} color={SOFT} family={mono} />
        <rect x={bx} y={by} width={200} height={96} rx={6} fill="#6b4f2e" />
        <rect x={bx} y={by} width={200} height={96} rx={6} fill={`url(#${UID}-shadeX)`} />
        <rect x={bx + 92} y={by} width={16} height={96} fill="#c9a46a" opacity={0.6} />
        <g transform={`rotate(${lidA}, ${bx}, ${by})`}>
          <rect x={bx - 2} y={by - 12} width={102} height={14} rx={4} fill="#8a6a40" />
        </g>
        <g transform={`rotate(${-lidA}, ${bx + 200}, ${by})`}>
          <rect x={bx + 100} y={by - 12} width={102} height={14} rx={4} fill="#8a6a40" />
        </g>
        <Label x={bx + 100} y={by + 64} text="[sft]" size={26} color="#ffe9c9" family={mono} weight={700} halo={false} />
      </g>,
    );
  }
  const binP = smooth(bin);
  const binR: R = lerpR({ x: 250, y: 300, w: 370, h: 220 }, { x: COL_SMALL.x + COL_SMALL.w / 2 - 20, y: COL_SMALL.y + COL_SMALL.h - 20, w: 40, h: 28 }, smooth(binOut));
  const binOp = binP * (1 - smooth(binOut, 0.6, 1));
  if (binOp > 0.01) {
    const k = binR.w / 370;
    const names = ['kt-kernel', 'transformers', 'accelerate'];
    const pkg: ReactNode[] = [];
    kk.forEach((p, i) => {
      if (p <= 0.01) return;
      const tx = binR.x + 30 * k;
      const ty = binR.y + binR.h - (14 + 56 * (i + 1)) * k;
      const sy = lerp(200, ty, smooth(p));
      pkg.push(
        <g key={`pkg${i}`} opacity={smooth(p, 0, 0.3)}>
          <rect x={tx} y={sy} width={310 * k} height={46 * k} rx={8 * k} fill={i === 0 ? mix(EXPERT, '#0a0e1a', 0.45) : '#24344f'} stroke={i === 0 ? EXPERT : WEIGHT_LIT} strokeWidth={2} />
          {k > 0.6 && <Label x={tx + 16 * k} y={sy + 31 * k} text={names[i]} size={24} color="#ffffff" anchor="start" family={mono} weight={700} halo={false} />}
        </g>,
      );
    });
    const lidP = smooth(lid);
    const pk = smooth(kk[1], 0.6, 1);
    if (pk > 0.01 && k > 0.6) {
      const bx2 = binR.x + binR.w + 12;
      const yA = binR.y + binR.h - (14 + 56 * 3) * k;
      const yB = binR.y + binR.h - (14 + 56 * 2) * k + 46 * k;
      const y1 = kk[2] > 0.5 ? yA : binR.y + binR.h - (14 + 56 * 2) * k;
      pkg.push(
        <g key="patched" opacity={pk}>
          <path d={`M${bx2},${y1} h10 V${yB} h-10`} fill="none" stroke={ADAPTER_LIT} strokeWidth={2.5} />
          <Label x={bx2 + 20} y={(y1 + yB) / 2 + 9} text="patched" size={26} color={ADAPTER_LIT} anchor="start" weight={800} />
        </g>,
      );
    }
    hud.push(
      <g key="bin" opacity={binOp}>
        <path d={`M${binR.x},${binR.y} L${binR.x + 14 * k},${binR.y + binR.h} H${binR.x + binR.w - 14 * k} L${binR.x + binR.w},${binR.y}`} fill="#101827" stroke="#6f86a6" strokeWidth={3} />
        {pkg}
        {k > 0.6 && <Label x={binR.x + binR.w / 2} y={binR.y - 20 - 18 * lidP} text="environment" size={26} color={SOFT} opacity={1} />}
        <rect x={binR.x - 10 * k} y={lerp(binR.y - 70 * k, binR.y - 10 * k, lidP)} width={binR.w + 20 * k} height={14 * k} rx={5} fill="#6f86a6" opacity={lidP} />
      </g>,
    );
  }

  // ── L4: the rule as text, one module and its path ──
  const o4 = 1 - out4;
  if (rule > 0.01 && o4 > 0.01) {
    const lines = [
      { k: 'match:', v: '.mlp.experts', c: INK, lit: smooth(match) },
      { k: 'generate_op:', v: 'KSFTExpertsCPU', c: CPU_LIT, lit: gen > 0 && back < 1 ? 1 : 0 },
      { k: 'prefill_op:', v: 'KExpertsTorch', c: CARD_LIT, lit: 0 },
    ];
    lines.forEach((L, i) => {
      const p = clamp01(rule * 3.5 - i);
      if (p <= 0.01) return;
      const y = 246 + i * 42;
      hud.push(
        <g key={`rule${i}`} opacity={p * o4}>
          {L.lit > 0.01 && <rect x={44} y={y - 26} width={510} height={36} rx={8} fill={L.c} opacity={0.18 * L.lit} />}
          <Label x={58} y={y} text={L.k} size={22} color={SOFT} anchor="start" family={mono} halo={false} />
          <Label x={58 + L.k.length * 13.4 + 12} y={y} text={L.v} size={22} color={L.c} anchor="start" family={mono} weight={700} halo={false} />
        </g>,
      );
    });
  }
  // magnified module, processor chip, card
  if (match > 0.01 && o4 > 0.01) {
    const from = hotSquare(col);
    const to: R = { x: 90, y: 430, w: 76, h: 76 };
    const m = lerpR(from, to, smooth(match));
    const fOp = smooth(flow);
    const chipC = { x: 320, y: 468 };
    const cardR: R = { x: 430, y: 430, w: 120, h: 78 };
    const modC = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
    hud.push(
      <g key="flow" opacity={o4}>
        <rect x={from.x - 3} y={from.y - 3} width={from.w + 6} height={from.h + 6} fill="none" stroke="#ffffff" strokeWidth={2} opacity={smooth(match)} />
        <Glow uid={UID} kind="glowOrange" x={m.x + m.w / 2} y={m.y + m.h / 2} r={m.w} opacity={0.6} />
        <rect x={m.x} y={m.y} width={m.w} height={m.h} rx={Math.min(10, m.w * 0.12)} fill={EXPERT} />
        <rect x={m.x} y={m.y} width={m.w} height={m.h} rx={Math.min(10, m.w * 0.12)} fill={`url(#${UID}-shadeX)`} />
        <Label x={to.x + to.w / 2} y={to.y - 14} text="expert" size={24} color={EXPERT} weight={700} opacity={smooth(match, 0.7, 1)} />
      </g>,
    );
    if (fOp > 0.01) {
      // the processor chip
      const pins: ReactNode[] = [];
      for (let i = 0; i < 5; i++) {
        const d = -30 + i * 15;
        pins.push(<rect key={`pt${i}`} x={chipC.x + d - 3} y={chipC.y - 48} width={6} height={8} fill={CPU_LIT} />);
        pins.push(<rect key={`pb${i}`} x={chipC.x + d - 3} y={chipC.y + 40} width={6} height={8} fill={CPU_LIT} />);
        pins.push(<rect key={`pl${i}`} x={chipC.x - 48} y={chipC.y + d - 3} width={8} height={6} fill={CPU_LIT} />);
        pins.push(<rect key={`pr${i}`} x={chipC.x + 40} y={chipC.y + d - 3} width={8} height={6} fill={CPU_LIT} />);
      }
      const gp = smooth(gen);
      const bp = smooth(back);
      // pulse position: module → chip during gen, chip → card during back
      let px = modC.x;
      let py = modC.y;
      let pOp = 0;
      if (gen > 0 && back <= 0) {
        px = lerp(modC.x, chipC.x, gp);
        py = lerp(modC.y, chipC.y, gp) - Math.sin(Math.PI * gp) * 50;
        pOp = gen < 1 ? 1 : 0.9;
      } else if (back > 0) {
        px = lerp(chipC.x, cardR.x + cardR.w / 2, bp);
        py = lerp(chipC.y, cardR.y + cardR.h / 2, bp) - Math.sin(Math.PI * bp) * 50;
        pOp = back < 1 ? 1 : 0;
      }
      hud.push(
        <g key="chip" opacity={fOp * o4}>
          <Glow uid={UID} kind="glowPurple" x={chipC.x} y={chipC.y} r={80} opacity={0.3 + 0.6 * (gen > 0 && back < 1 ? smooth(gen, 0.7, 1) : 0)} />
          {pins}
          <rect x={chipC.x - 40} y={chipC.y - 40} width={80} height={80} rx={8} fill={mix(CPU, '#0b0618', 0.5)} stroke={CPU_LIT} strokeWidth={3} />
          <Label x={chipC.x} y={chipC.y - 62} text="processor" size={24} color={CPU_LIT} weight={700} />
        </g>,
      );
      hud.push(<Card key="flowCard" uid={UID} x={cardR.x} y={cardR.y} w={cardR.w} h={cardR.h} name="" opacity={fOp * o4} spin={spin} glow={smooth(back, 0.7, 1)} />);
      hud.push(<Label key="flowCardL" x={cardR.x + cardR.w / 2} y={cardR.y - 22} text="card" size={24} color={CARD_LIT} weight={700} opacity={fOp * o4} />);
      if (pOp > 0.01) {
        hud.push(
          <g key="pulse" opacity={pOp * o4}>
            <Glow uid={UID} kind="glowWhite" x={px} y={py} r={34} />
            <circle cx={px} cy={py} r={9} fill="#ffffff" />
          </g>,
        );
      }
    }
  }

  // ── L5: attention and router names, two cards ──
  const o6 = 1 - out6;
  if (swapA > 0.01 && o6 > 0.01) {
    const ay = rowOf(COL_BIG, 24).y + 3;
    hud.push(
      <g key="attName" opacity={smooth(swapA, 0, 0.4) * o6}>
        <line x1={540} y1={ay} x2={COL_BIG.x + 6} y2={ay} stroke={WEIGHT_LIT} strokeWidth={2} />
        <circle cx={COL_BIG.x + 6} cy={ay} r={4} fill={WEIGHT_LIT} />
        <Label x={530} y={ay + 8} text="KDeepseekV2Attention" size={22} color={WEIGHT_LIT} anchor="end" family={mono} weight={700} />
      </g>,
    );
  }
  if (swapR > 0.01 && o6 > 0.01) {
    const ry = rowOf(COL_BIG, 34).y + 3;
    const rx = COL_BIG.x + COL_BIG.w * (RT_X + RT_W / 2);
    hud.push(
      <g key="rtName" opacity={smooth(swapR, 0, 0.4) * o6}>
        <line x1={540} y1={ry} x2={rx} y2={ry} stroke={ROUTER} strokeWidth={2} />
        <circle cx={rx} cy={ry} r={4} fill={ROUTER} />
        <Label x={530} y={ry + 8} text="KMoEGate" size={22} color={ROUTER} anchor="end" family={mono} weight={700} />
      </g>,
    );
  }
  if (cards > 0.01) {
    const half = (COL_BIG.h * 30) / LAYERS;
    const spans = [
      { y0: COL_BIG.y, y1: COL_BIG.y + half - 3, name: 'cuda:0' },
      { y0: COL_BIG.y + half + 3, y1: COL_BIG.y + COL_BIG.h, name: 'cuda:1' },
    ];
    spans.forEach((sp, i) => {
      const p = smooth(stag(cards, i, 2, 1));
      if (p <= 0.01) return;
      const cyc = (sp.y0 + sp.y1) / 2;
      const bx = COL_BIG.x + COL_BIG.w + 18;
      els.push(
        <g key={`gpu${i}`} opacity={p}>
          <path d={`M${bx},${sp.y0 + 4} h10 V${sp.y1 - 4} h-10`} fill="none" stroke={CARD_LIT} strokeWidth={2.5} />
        </g>,
      );
      els.push(<Card key={`gpuC${i}`} uid={UID} x={bx + 22 + (1 - p) * 30} y={cyc - 48} w={124} h={96} name={sp.name} nameSize={22} opacity={p} spin={spin} glow={0.2 + 0.5 * bump(clamp01((wave - 0.2 * i) * 1.5))} />);
    });
  }

  // ── L6: one accelerate launch ──
  if (type1 > 0.01 && o6 > 0.01) {
    const tx = 44;
    const ty = 384;
    const l1 = 'accelerate launch';
    const l2 = '--config_file fsdp2_kt_bf16.yaml';
    const c1 = l1.slice(0, Math.round(l1.length * type1));
    const c2 = l2.slice(0, Math.round(l2.length * type2));
    const cursorOn = Math.floor(life * 2.5) % 2 === 0;
    hud.push(
      <g key="term" opacity={smooth(type1, 0, 0.2) * o6}>
        <rect x={tx} y={ty} width={510} height={150} rx={12} fill="#0b111d" stroke="#3d4d66" strokeWidth={2} />
        <circle cx={tx + 20} cy={ty + 18} r={5} fill={SOFT} opacity={0.5} />
        <circle cx={tx + 38} cy={ty + 18} r={5} fill={SOFT} opacity={0.5} />
        <circle cx={tx + 56} cy={ty + 18} r={5} fill={SOFT} opacity={0.5} />
        <Label x={tx + 20} y={ty + 64} text={`$ ${c1}`} size={24} color={INK} anchor="start" family={mono} weight={700} halo={false} />
        {type2 <= 0 && cursorOn && <rect x={tx + 34 + (c1.length + 1) * 14.4} y={ty + 44} width={12} height={26} fill={INK} />}
        {type2 > 0 && <Label x={tx + 44} y={ty + 100} text={c2} size={20} color={CPU_LIT} anchor="start" family={mono} weight={700} halo={false} />}
        {type3 > 0.01 && (
          <g opacity={clamp01(type3)}>
            <rect x={tx + 40} y={ty + 114} width={210} height={30} rx={15} fill={mix(ADAPTER_LIT, '#0a0e1a', 0.75)} stroke={ADAPTER_LIT} strokeWidth={2} />
            <Label x={tx + 145} y={ty + 136} text="training recipe" size={20} color={ADAPTER_LIT} weight={700} halo={false} />
          </g>
        )}
      </g>,
    );
  }
  hud.push(<Label key="honest" x={PAGE_L7.x + PAGE_L7.w / 2} y={PAGE_L7.y - 26} text="two lines changed" size={32} color={ADAPTER_LIT} weight={700} opacity={honest} />);

  const ph = rh;
  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-stock`} x={exX} y={col.y} width={pitch} height={ph} patternUnits="userSpaceOnUse">
          <rect x={pitch * 0.12} y={0} width={pitch * 0.72} height={Math.max(1, ph * 0.8)} rx={1} fill="#56627a" />
        </pattern>
        <pattern id={`${UID}-kt`} x={exX} y={col.y} width={pitch} height={ph} patternUnits="userSpaceOnUse">
          <rect x={pitch * 0.12} y={0} width={pitch * 0.72} height={Math.max(1, ph * 0.8)} rx={1} fill={EXPERT} />
        </pattern>
      </defs>
      <StageLight uid={UID} />
      {els}
      {hud}
    </g>
  );
}
export const vizScene = () => scene;
