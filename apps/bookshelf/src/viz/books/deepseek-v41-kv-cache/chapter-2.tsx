// A Token to Remember, chapter 2: the indigo global-memory strip, imagined as 40 copies, is shrunk three ways:
// pairs pooled into one entry, values rounded to 4 bits, and 40 copies merged into four sources: 890 bytes a token.
import type { ReactNode } from 'react';
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER_LIT,
  Bead,
  Bracket,
  CastDefs,
  Entry,
  Glow,
  INDIGO,
  INDIGO_LIT,
  INK,
  Label,
  PINK_LIT,
  Query,
  Ring,
  SOFT,
  StageLight,
  TOKEN_LIT,
  Tray,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  vis,
  wave,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'deepseek-v41-kv-cache-2';
const VIOLET = colors.SECONDARY;

// ── example numbers (made up, from the plan) ──
const A = [1, 2, 3, 4];
const B = [4, 3, 2, 1];
const WA = [0.25, 0.75, 0.25, 0.75];
const POOLED = A.map((a, k) => WA[k] * a + (1 - WA[k]) * B[k]); // 3.25, 2.25, 2.25, 3.25
const RAW = [0, 0.4, 0.9, 1.4, 2.1, 2.8, 4.2, 6, -0.4, -0.9, -1.4, -2.1, -2.8, -4.2, -6, 0];
const LEVELS = [0, 0.5, 1, 1.5, 2, 3, 4, 6];
const snap = (v: number) => {
  const a = Math.abs(v);
  let best = 0;
  for (const l of LEVELS) if (Math.abs(l - a) < Math.abs(best - a)) best = l;
  return Math.sign(v) * best;
};
const SNAPPED = RAW.map(snap); // 0, .5, 1, 1.5, 2, 3, 4, 6, -.5, -1, -1.5, -2, -3, -4, -6, 0

// ── the byte count of one token's global memory ──
const MAIN_VALUES = (512 * 4) / 8; // 256
const MAIN_SCALES = 512 / 16; // 32
const IDX_VALUES = (128 * 4) / 8; // 64
const IDX_SCALES = 128 / 32; // 4
const ENTRY_BYTES = MAIN_VALUES + MAIN_SCALES + IDX_VALUES + IDX_SCALES; // 356
const PER_TOKEN = [0.5, 0.5, 0.5, 1]; // layers 2, 8, 14 pool pairs; layer 20 does not
const TOTAL = ENTRY_BYTES * PER_TOKEN.reduce((a, b) => a + b, 0); // 890
const PX = 360 / TOTAL; // pixels per byte in the column

// the strip
const N = 32; // entries shown (entries 40 … 71)
const LAYERS = 40;
const SOURCES = [2, 8, 14, 20];
const sourceOf = (i: number) => (i < 2 ? -1 : i < 8 ? 2 : i < 14 ? 8 : i < 20 ? 14 : 20);

interface StripPos {
  x0: number;
  y: number;
  p: number;
  s: number;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const strip = tl.channel<StripPos>('strip', { x0: 128, y: 330, p: 32, s: 27 });
  const stripIn = tl.channel('stripIn', 0);
  tl.tween(stripIn, 1, { at: 0, dur: 1.4, ease: ease.move });

  // line 0: forty imagined copies, then three tags
  const spread0 = tl.channel('spread0', 0);
  tl.tween(spread0, 1, { at: voice.on(0, 'every'), dur: 1.3, ease: ease.move });
  tl.tween(spread0, 0, { at: voice.on(0, 'Watch'), dur: 1.0, ease: ease.move });
  const imagLbl = vis(tl, 'imagLbl', voice.on(0, 'every'), voice.on(0, 'Watch'), 0.5, 0.5);
  const tags0 = tl.channel('tags0', 0);
  tl.tween(tags0, 1, { at: voice.on(0, 'three'), dur: 1.4, ease: ease.linear });
  const tags0Out = tl.channel('tags0Out', 1);
  tl.tween(tags0Out, 0, { at: voice.end(0) + 0.2, dur: 0.5, ease: ease.move });

  // the strip rises to the top as the anchor for lines 1–4
  tl.tween(strip, { x0: 224, y: 92, p: 26, s: 22 }, { at: voice.at(1) - 0.5, dur: 1.0, ease: ease.move });

  // line 1: pooling a pair
  const mixer = vis(tl, 'mixer', voice.on(1, 'encoder'), voice.end(1) + 0.3, 0.6, 0.6);
  const together = tl.channel('together', 0);
  tl.tween(together, 1, { at: voice.on(1, 'completed'), dur: 0.9, ease: ease.move });
  const entryBox = vis(tl, 'entryBox', voice.on(1, 'becomes'), undefined, 0.5);
  const weights = tl.channel('weights', 0);
  tl.tween(weights, 1, { at: voice.on(1, 'learned'), dur: 1.0, ease: ease.linear });
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(1, 'choosing'), dur: 1.1, ease: ease.move });
  const pairLbl = vis(tl, 'pairLbl', voice.on(1, 'becomes'), voice.end(1) + 0.3, 0.5, 0.6);

  // line 2: 142 waits, 143 completes pair 71
  const capsule = vis(tl, 'capsule', voice.on(2, 'An'), voice.end(2) + 0.2, 0.5, 0.5);
  const b142 = tl.channel('b142', 0);
  tl.tween(b142, 1, { at: voice.on(2, 'unfinished'), dur: 0.9, ease: ease.move });
  const waitLbl = vis(tl, 'waitLbl', voice.on(2, 'waits') - 0.1, voice.on(2, 'completes') - 0.1, 0.4, 0.3);
  const b143 = tl.channel('b143', 0);
  tl.tween(b143, 1, { at: voice.on(2, 'Our'), dur: 0.9, ease: ease.move });
  const doneLbl = vis(tl, 'doneLbl', voice.on(2, 'completes'), voice.end(2) + 0.2, 0.4, 0.5);
  const fuse = tl.channel('fuse', 0);
  tl.tween(fuse, 1, { at: voice.on(2, 'completes'), dur: 0.8, ease: ease.move });
  const rise71 = tl.channel('rise71', 0);
  tl.tween(rise71, 1, { at: voice.on(2, 'compressed'), dur: 0.9, ease: ease.move });
  const n71 = vis(tl, 'n71', voice.on(2, 'compressed') + 0.7, voice.end(3) + 0.3, 0.4, 0.5);

  // line 3: the latent, its indexer key, then rotate and quantize the main copy
  const latent = tl.channel('latent', 0);
  tl.tween(latent, 1, { at: voice.at(3) - 0.05, dur: 0.9, ease: ease.move });
  const latentOut = tl.channel('latentOut', 1);
  tl.tween(latentOut, 0, { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.move });
  const idxCopy = tl.channel('idxCopy', 0);
  tl.tween(idxCopy, 1, { at: voice.on(3, 'takes'), dur: 1.0, ease: ease.move });
  const glossLbl = vis(tl, 'glossLbl', voice.on(3, 'indexer'), voice.on(3, 'before') - 0.45, 0.5, 0.3);
  const idxLbl = vis(tl, 'idxLbl', voice.on(3, 'before'), voice.end(3) + 0.3);
  const mainCopy = tl.channel('mainCopy', 0);
  tl.tween(mainCopy, 1, { at: voice.on(3, 'main'), dur: 0.9, ease: ease.move });
  const rot = tl.channel('rot', 0);
  tl.tween(rot, 1, { at: voice.on(3, 'rotated'), dur: 1.0, ease: ease.move });
  const rotLbl = vis(tl, 'rotLbl', voice.on(3, 'rotated'), voice.end(3) + 0.3);
  const quant = tl.channel('quant', 0);
  tl.tween(quant, 1, { at: voice.on(3, 'quantized'), dur: 0.6, ease: ease.pop });
  const quantLbl = vis(tl, 'quantLbl', voice.on(3, 'quantized'), voice.end(3) + 0.3);

  // line 4: the main copy grows into sixteen channels on four-bit levels; one scale; the window at 8 bits
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.at(4) - 0.6, dur: 1.2, ease: ease.move });
  const levels = tl.channel('levels', 0);
  tl.tween(levels, 1, { at: voice.on(4, 'four-bit'), dur: 0.9, ease: ease.draw });
  const bitsLbl = vis(tl, 'bitsLbl', voice.on(4, 'four-bit'), voice.end(4) + 0.3);
  const scaleBr = vis(tl, 'scaleBr', voice.on(4, 'one'), voice.end(4) + 0.3, 0.6);
  const ring8 = tl.channel('ring8', 0);
  tl.tween(ring8, 1, { at: voice.on(4, 'local'), dur: 1.1, ease: ease.draw });
  const ringOut = tl.channel('ringOut', 1);
  tl.tween(ringOut, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });
  const eightLbl = vis(tl, 'eightLbl', voice.on(4, 'eight-bit'), voice.end(4) + 0.3, 0.4);
  const chartOut = tl.channel('chartOut', 1);
  tl.tween(chartOut, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });

  // line 5: forty copies again; four sources write, the rest read
  const single = tl.channel('single', 1);
  tl.tween(single, 0, { at: voice.on(5, 'duplication'), dur: 0.5, ease: ease.move });
  tl.tween(single, 1, { at: voice.end(8) + 0.5, dur: 0.6, ease: ease.move });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(5, 'duplication'), dur: 1.2, ease: ease.move });
  const srcLit = tl.channel('srcLit', 0);
  tl.tween(srcLit, 1, { at: voice.on(5, 'only'), dur: 0.8, ease: ease.move });
  const others = tl.channel('others', 0);
  tl.tween(others, 1, { at: voice.on(5, 'produce'), dur: 0.8, ease: ease.move });
  const collapse = tl.channel('collapse', 0);
  tl.tween(collapse, 1, { at: voice.on(5, 'other') - 0.1, dur: 1.2, ease: ease.move });
  const writeLbl = vis(tl, 'writeLbl', voice.on(5, 'four'), voice.at(6) - 0.15, 0.5, 0.4);
  const readLbl = vis(tl, 'readLbl', voice.on(5, 'other'), voice.at(6) - 0.15, 0.5, 0.4);
  const layerLbl = vis(tl, 'layerLbl', voice.on(5, 'four'), voice.at(7) - 0.4, 0.5, 0.4);

  // line 6: encoder rows pool pairs; the decoder row has one entry per token
  const dec = tl.channel('dec', 0);
  tl.tween(dec, 1, { at: voice.on(6, "decoder's"), dur: 1.0, ease: ease.move });
  const groupLbl = vis(tl, 'groupLbl', voice.on(6, "decoder's"), voice.at(7) - 0.4, 0.5, 0.4);
  const plainLbl = vis(tl, 'plainLbl', voice.on(6, "decoder's"), voice.on(6, 'one') - 0.4, 0.5, 0.3);
  const hidArrow = tl.channel('hidArrow', 0);
  tl.tween(hidArrow, 1, { at: voice.on(6, "encoder's"), dur: 1.0, ease: ease.draw });
  const toks = tl.channel('toks', 0);
  tl.tween(toks, 1, { at: voice.on(6, 'one'), dur: 1.2, ease: ease.linear });
  const ratioLbl = vis(tl, 'ratioLbl', voice.on(6, 'one'), voice.at(7) - 0.4, 0.5, 0.4);

  // line 7: count the bytes
  tl.tween(strip, { x0: 80, y: 92, p: 13.75, s: 12 }, { at: voice.at(7) - 0.4, dur: 1.0, ease: ease.move });
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.at(7) - 0.4, dur: 1.0, ease: ease.move });
  const sVals = tl.channel('sVals', 0);
  tl.tween(sVals, 1, { at: voice.on(7, 'packed'), dur: 0.8, ease: ease.move });
  const sScales = tl.channel('sScales', 0);
  tl.tween(sScales, 1, { at: voice.on(7, 'scales'), dur: 0.5, ease: ease.move });
  const sIdx = tl.channel('sIdx', 0);
  tl.tween(sIdx, 1, { at: voice.on(7, "indexer's"), dur: 0.7, ease: ease.move });
  const sumLbl = vis(tl, 'sumLbl', voice.on(7, 'three'), voice.end(7) + 0.5, 0.5, 0.5);
  const valSum = vis(tl, 'valSum', voice.on(7, 'packed'), voice.on(7, 'scales') - 0.05, 0.5, 0.3);
  const mainSum = vis(tl, 'mainSum', voice.on(7, 'scales') + 0.25, voice.on(7, 'token') - 0.2, 0.4, 0.4);
  const idxSum = vis(tl, 'idxSum', voice.on(7, "indexer's"), voice.on(7, 'token') - 0.2, 0.5, 0.4);
  const encDecLbl = vis(tl, 'encDecLbl', voice.at(7) + 0.2, voice.end(7) + 0.5, 0.5, 0.5);
  const pieces = tl.channel('pieces', 0);
  tl.tween(pieces, 1, { at: voice.on(7, 'token'), dur: 1.4, ease: ease.linear });
  const timesLbl = vis(tl, 'timesLbl', voice.on(7, 'two'), voice.end(7) + 0.5, 0.5, 0.5);
  const big890 = vis(tl, 'big890', voice.on(7, 'eight'), undefined, 0.5);
  const perTok = vis(tl, 'perTok', voice.on(7, 'bytes#2'), voice.end(8) + 0.4, 0.4, 0.5);
  const rowsOut = tl.channel('rowsOut', 1);
  tl.tween(rowsOut, 0, { at: voice.end(7) + 0.5, dur: 0.6, ease: ease.move });

  // line 8: the reference code rounds in place; the paper packs
  const ref = vis(tl, 'ref', voice.on(8, 'reference'), voice.end(8) + 0.4, 0.6, 0.6);
  const refSnap = tl.channel('refSnap', 0);
  tl.tween(refSnap, 1, { at: voice.on(8, 'simulates'), dur: 0.9, ease: ease.move });
  const writeBack = tl.channel('writeBack', 0);
  tl.tween(writeBack, 1, { at: voice.on(8, 'in'), dur: 0.9, ease: ease.draw });
  const sameLbl = vis(tl, 'sameLbl', voice.on(8, 'in'), voice.end(8) + 0.4, 0.5, 0.6);
  const paperLbl = vis(tl, 'paperLbl', voice.on(8, 'packed'), voice.end(8) + 0.4, 0.5, 0.6);
  const allocLbl = vis(tl, 'allocLbl', voice.on(8, 'allocated'), voice.end(8) + 0.4, 0.4, 0.6);
  const colOut = tl.channel('colOut', 1);
  tl.tween(colOut, 0, { at: voice.end(8) + 0.4, dur: 0.7, ease: ease.move });

  // line 9: one short strip, three lit tags, the query asks
  tl.tween(strip, { x0: 150, y: 250, p: 21.5, s: 19 }, { at: voice.end(8) + 0.4, dur: 0.1, ease: ease.move });
  const tag1 = vis(tl, 'tag1', voice.on(9, 'fewer'));
  const tag2 = vis(tl, 'tag2', voice.on(9, 'fewer#2'));
  const tag3 = vis(tl, 'tag3', voice.on(9, 'fewer#3'));
  const fmtLbl = vis(tl, 'fmtLbl', voice.on(9, "paper's"));
  const final890 = vis(tl, 'final890', voice.end(8) + 0.6, undefined, 0.6);
  const ask = vis(tl, 'ask', voice.on(9, 'which'), undefined, 0.6);

  return {
    tl, life, strip, stripIn, spread0, imagLbl, tags0, tags0Out, mixer, together, entryBox, weights, pour, pairLbl,
    capsule, n71, b142, waitLbl, b143, doneLbl, fuse, rise71, latent, latentOut, idxCopy, glossLbl, idxLbl, mainCopy, rot, rotLbl,
    quant, quantLbl, grow, levels, bitsLbl, scaleBr, ring8, ringOut, eightLbl, chartOut, single, wall, srcLit, others,
    collapse, writeLbl, readLbl, layerLbl, dec, groupLbl, plainLbl, hidArrow, toks, ratioLbl, shrink, sVals, sScales, sIdx,
    sumLbl, valSum, mainSum, idxSum, encDecLbl, pieces, timesLbl, big890, perTok, rowsOut, ref, refSnap, writeBack, sameLbl, paperLbl, allocLbl,
    colOut, tag1, tag2, tag3, fmtLbl, final890, ask,
  };
}
const scene = buildScene();

/** A pill-shaped tag. */
function Tag({ x, y, text, lit, opacity = 1 }: { x: number; y: number; text: string; lit: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 15.5 + 44;
  return (
    <g opacity={clamp01(opacity)}>
      <rect x={x - w / 2} y={y - 26} width={w} height={52} rx={26} fill={mix('#151a33', '#2b3577', lit)} stroke={mix('#4d568a', INDIGO_LIT, lit)} strokeWidth={2.5} />
      <Label x={x} y={y + 1} text={text} size={28} color={lit > 0.5 ? INK : SOFT} />
    </g>
  );
}

/** Sixteen channel bars, on a card or bare. */
function Bars({ cx, cy, w, h, vals, unit, card = 1, grid = 0, ticks = false, opacity = 1, color = INDIGO_LIT }: { cx: number; cy: number; w: number; h: number; vals: number[]; unit: number; card?: number; grid?: number; ticks?: boolean; opacity?: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const n = vals.length;
  const pitch = (w - 20) / n;
  const bw = pitch * 0.72;
  const x0 = cx - w / 2 + 10;
  return (
    <g opacity={clamp01(opacity)}>
      {card > 0.01 ? (
        <g opacity={card}>
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={14} fill={`url(#${UID}-entry)`} opacity={0.35} />
          <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={14} fill="none" stroke={INDIGO_LIT} strokeOpacity={0.7} strokeWidth={2} />
        </g>
      ) : null}
      {grid > 0.01
        ? LEVELS.flatMap((l) => (l === 0 ? [0] : [l, -l])).map((l) => (
            <line key={`g${l}`} x1={x0 - 4} x2={x0 + n * pitch} y1={cy - l * unit} y2={cy - l * unit} stroke={INK} strokeOpacity={0.32 * grid} strokeWidth={1} />
          ))
        : null}
      {grid > 0.01 && ticks
        ? [6, 3, 0, -3, -6].map((l) => (
            <Label key={`t${l}`} x={x0 - 14} y={cy - l * unit} text={l < 0 ? `−${-l}` : `${l}`} size={20} anchor="end" color={SOFT} opacity={grid} weight={500} />
          ))
        : null}
      {vals.map((v, k) => {
        const hgt = v * unit;
        return <rect key={k} x={x0 + k * pitch + (pitch - bw) / 2} y={hgt >= 0 ? cy - hgt : cy} width={bw} height={Math.max(1, Math.abs(hgt))} rx={Math.min(3, bw / 3)} fill={color} />;
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const sp = g(S.strip);
  const out: ReactNode[] = [];
  const bob = Math.sin(life * 1.6) * 2.5;

  const ex = (j: number) => sp.x0 + j * sp.p;
  const ecx = (j: number) => ex(j) + sp.s / 2;
  const ecy = sp.y + sp.s / 2;
  const rowW = (N - 1) * sp.p + sp.s;

  // pattern of entries for drawing rows of copies
  const defs = (
    <defs>
      <pattern id={`${UID}-cells`} x={sp.x0} y={0} width={sp.p} height={20} patternUnits="userSpaceOnUse">
        <rect x={0} y={0} width={sp.s} height={20} fill={INDIGO} />
        <rect x={0} y={0} width={sp.s * 0.35} height={20} fill="#ffffff" opacity={0.12} />
      </pattern>
    </defs>
  );

  // ── single strip (lines 0–4 and 9) ──
  const single = g(S.single);
  const spread0 = g(S.spread0);
  const stripIn = g(S.stripIn);
  const rise71 = g(S.rise71);
  const tag1 = g(S.tag1);
  const final9 = g(S.final890);
  const singleOn = single * (spread0 > 0.001 ? 0 : 1) * stripIn;
  if (singleOn > 0.01 || spread0 > 0.001) {
    const sh = (life * 6) % 50 - 9;
    if (singleOn > 0.01) {
      const ents: ReactNode[] = [];
      for (let j = 0; j < N; j++) {
        const a = wave(stripIn, j, N, 0.2);
        if (a <= 0.01) continue;
        const isOurs = j === N - 1;
        const filled = isOurs ? (final9 > 0.01 ? 1 : smooth(clamp01((rise71 - 0.75) / 0.25))) : 1;
        let hl = Math.max(0, 1 - Math.abs(j - sh) / 3) * 0.22;
        if (isOurs) hl = Math.max(hl, bump(clamp01((rise71 - 0.7) / 0.3)) * 1.2, 0.6 * final9 * (0.75 + 0.25 * Math.sin(life * 2)));
        ents.push(<Entry key={j} uid={UID} x={ex(j)} y={sp.y} s={sp.s} fill={filled} hl={hl} opacity={a} />);
      }
      out.push(
        <g key="single" opacity={singleOn}>
          <Tray x0={sp.x0} x1={sp.x0 + rowW} y={sp.y} h={sp.s} opacity={stripIn} />
          {ents}
        </g>,
      );
      if (final9 > 0.01) {
        out.push(<rect key="ours" x={ex(N - 1) - 5} y={sp.y - 5} width={sp.s + 10} height={sp.s + 10} rx={6} fill="none" stroke={TOKEN_LIT} strokeWidth={3} opacity={final9 * singleOn} />);
      }
      out.push(<Label key="gm" x={sp.x0} y={sp.y - 34} text="global memory" size={28} anchor="start" color={INDIGO_LIT} opacity={singleOn} />);
    }
    // line 0: forty imagined copies
    if (spread0 > 0.001) {
      const rows: ReactNode[] = [];
      for (let i = LAYERS - 1; i >= 0; i--) {
        const dy = -i * 5.6 * spread0;
        const dx = i * 3.2 * spread0;
        rows.push(
          <g key={i} transform={`translate(${dx} ${dy})`} opacity={0.4 + 0.6 * (1 - i / LAYERS)}>
            <rect x={sp.x0 - 3} y={sp.y - 3} width={rowW + 6} height={sp.s + 6} rx={5} fill="#0e1328" stroke={INDIGO_LIT} strokeOpacity={0.35} strokeWidth={1} />
            <rect x={sp.x0} y={sp.y} width={rowW} height={sp.s} fill={`url(#${UID}-cells)`} />
          </g>,
        );
      }
      out.push(<g key="wall0">{rows}</g>);
    }
  }
  out.push(<Label key="imag" x={640} y={70} text="imagined: one full copy per layer" size={30} color={INK} opacity={g(S.imagLbl)} />);
  const tags0 = g(S.tags0);
  const tags0Out = g(S.tags0Out);
  const TAGS = ['fewer entries', 'fewer bits', 'fewer copies'];
  if (tags0Out > 0.01 && tags0 > 0.01) {
    TAGS.forEach((t, k) => {
      const u = clamp01(tags0 * 3.2 - k * 1.0);
      out.push(<Tag key={`t0${k}`} x={360 + k * 280} y={440} text={t} lit={u} opacity={u * tags0Out} />);
    });
  }

  // ── line 1: pooling a pair ──
  const mixer = g(S.mixer);
  if (mixer > 0.01) {
    const together = smooth(g(S.together));
    const weights = g(S.weights);
    const pour = g(S.pour);
    const entryBox = g(S.entryBox);
    const U = 34;
    const rowY = (k: number) => 280 + k * 52;
    const aX = lerp(170, 220, together);
    const bX = lerp(480, 370, together) + 10 * together;
    const wX = 650;
    const eX = 880;
    const A_COL = '#dbe3ef';
    const B_COL = '#8ea0bb';
    const items: ReactNode[] = [];
    for (let k = 0; k < 4; k++) {
      const y = rowY(k) - 15;
      // tokens
      items.push(<rect key={`a${k}`} x={aX} y={y} width={A[k] * U * 0.9} height={30} rx={5} fill={A_COL} opacity={1 - 0.55 * pour} />);
      items.push(<rect key={`b${k}`} x={bX + 150 - B[k] * U * 0.9} y={y} width={B[k] * U * 0.9} height={30} rx={5} fill={B_COL} opacity={1 - 0.55 * pour} />);
      // weights: a split pill, share for A then the rest for B
      const wv = clamp01(weights * 5 - k * 0.8);
      if (wv > 0.01) {
        const W = 140;
        items.push(
          <g key={`w${k}`} opacity={wv}>
            <rect x={wX} y={y + 4} width={W * WA[k]} height={22} rx={4} fill={A_COL} />
            <rect x={wX + W * WA[k] + 2} y={y + 4} width={W * (1 - WA[k]) - 2} height={22} rx={4} fill={B_COL} />
          </g>,
        );
      }
      // the pooled entry: A's share then B's share, to scale
      const aw = WA[k] * A[k] * U;
      const bw = (1 - WA[k]) * B[k] * U;
      const pk = smooth(clamp01(pour * 1.6 - k * 0.2));
      if (pk > 0.01) {
        const fromA = { x: aX, w: A[k] * U * 0.9 };
        const fromB = { x: bX + 150 - B[k] * U * 0.9, w: B[k] * U * 0.9 };
        items.push(
          <rect key={`pa${k}`} x={lerp(fromA.x, eX, pk)} y={y} width={lerp(fromA.w, aw, pk)} height={30} rx={4} fill={A_COL} />,
          <rect key={`pb${k}`} x={lerp(fromB.x, eX + aw + 2, pk)} y={y} width={lerp(fromB.w, bw, pk)} height={30} rx={4} fill={B_COL} />,
        );
        if (pk > 0.98) items.push(<rect key={`po${k}`} x={eX - 3} y={y - 3} width={POOLED[k] * U + 8} height={36} rx={6} fill="none" stroke={INDIGO_LIT} strokeWidth={2.5} opacity={0.9} />);
      }
    }
    if (entryBox > 0.01) {
      items.push(<rect key="eb" x={eX - 14} y={rowY(0) - 36} width={4 * U + 30} height={rowY(3) - rowY(0) + 72} rx={14} fill={INDIGO} fillOpacity={0.12 + 0.12 * pour} stroke={INDIGO_LIT} strokeOpacity={0.6} strokeWidth={2} strokeDasharray={pour > 0.9 ? undefined : '6 6'} opacity={entryBox} />);
    }
    out.push(
      <g key="mixer" opacity={mixer}>
        {items}
        {together > 0.5 ? <Bracket x0={aX} x1={bX + 150} y={rowY(3) + 34} dir={-1} color={SOFT} opacity={(together - 0.5) * 2} /> : null}
      </g>,
      <Label key="ta" x={aX + 70} y={232} text="token A" size={28} opacity={mixer} />,
      <Label key="tb" x={bX + 80} y={232} text="token B" size={28} opacity={mixer} color={'#b7c4d8'} />,
      <Label key="wl" x={wX + 70} y={232} text="weights" size={28} opacity={mixer * clamp01(weights * 4)} />,
      <Label key="el" x={eX + 68} y={232} text="1 entry" size={28} color={INDIGO_LIT} opacity={mixer * entryBox} />,
      <Label key="pl" x={640} y={178} text="2 tokens → 1 entry" size={36} weight={700} opacity={g(S.pairLbl)} />,
      <Label key="mu" x={1230} y={178} text="made-up numbers: an example" size={22} anchor="end" color={SOFT} opacity={mixer * clamp01(weights * 4)} weight={500} />,
    );
  }

  // ── line 2: the pair waits, then completes ──
  const capsule = g(S.capsule);
  if (capsule > 0.01) {
    const b142 = g(S.b142);
    const b143 = g(S.b143);
    const fuse = g(S.fuse);
    const cx = 640;
    const cy = 340;
    const seatL = cx - 62;
    const seatR = cx + 62;
    const x142 = lerp(-60, seatL, smooth(b142));
    const x143 = lerp(1340, seatR, smooth(b143));
    const fx = smooth(fuse);
    const items: ReactNode[] = [
      <rect key="cap" x={cx - 140} y={cy - 64} width={280} height={128} rx={64} fill="#10162c" stroke={mix('#5a6690', INDIGO_LIT, fx)} strokeWidth={3} />,
      <circle key="sR" cx={seatR} cy={cy} r={40} fill="none" stroke={SOFT} strokeOpacity={0.5 * (1 - b143)} strokeWidth={2.5} strokeDasharray="6 6" />,
    ];
    if (fx > 0.01) items.push(<Glow key="fg" uid={UID} kind="gIndigo" x={cx} y={cy} r={170} opacity={fx * (1 - rise71)} />);
    out.push(<g key="cap" opacity={capsule * (1 - smooth(clamp01(rise71 * 1.6)))}>{items}</g>);
    // the two beads close together and become one square, which rises into slot 71
    const r = 40 * (1 - 0.25 * fx);
    const mergeX = (x: number) => lerp(x, cx, fx * 0.6);
    if (rise71 < 0.5) {
      out.push(
        <Bead key="b142" uid={UID} x={mergeX(x142)} y={cy + bob} r={r} label="142" other opacity={capsule * (1 - clamp01(rise71 * 3))} />,
        <Bead key="b143" uid={UID} x={mergeX(x143)} y={cy + bob} r={r} label="143" opacity={capsule * clamp01(b143 * 3) * (1 - clamp01(rise71 * 3))} />,
      );
    }
    if (rise71 > 0.01 && rise71 < 0.99) {
      const u = smooth(rise71);
      const tx = ecx(N - 1);
      const sz = lerp(60, sp.s, u);
      const x = lerp(cx, tx, u);
      const y = lerp(cy, ecy, u) - 40 * bump(u);
      out.push(<Entry key="riser" uid={UID} x={x - sz / 2} y={y - sz / 2} s={sz} fill={1} hl={0.5} />);
    }
    out.push(
      <Label key="wait" x={cx} y={cy + 100} text="142 waits" size={32} opacity={g(S.waitLbl)} />,
      <Label key="done" x={cx} y={cy + 100} text="143 completes pair 71" size={32} opacity={g(S.doneLbl)} />,
    );
  }
  // entry number under slot 71, lines 2–3
  out.push(<Label key="n71" x={ecx(N - 1)} y={ecy + 38} text="entry 71" size={24} color={INDIGO_LIT} opacity={g(S.n71)} />);

  // ── line 3: latent → indexer key; main copy rotated, quantized ──
  const latent = g(S.latent);
  const latentOut = g(S.latentOut);
  const grow = g(S.grow);
  const chartOut = g(S.chartOut);
  if (latent > 0.01 && latentOut > 0.01) {
    const u = smooth(latent);
    const from = { x: ecx(N - 1), y: ecy };
    const L = { x: lerp(from.x, 250, u), y: lerp(from.y, 340, u) };
    const w = lerp(sp.s, 220, u);
    const h = lerp(sp.s, 180, u);
    out.push(<Bars key="lat" cx={L.x} cy={L.y} w={w} h={h} vals={RAW} unit={h * 0.4 / 6} opacity={latentOut} />);
    out.push(<Label key="latL" x={250} y={462} text="latent" size={28} color={INDIGO_LIT} opacity={latentOut * clamp01((latent - 0.6) * 3)} />);
    const ic = smooth(g(S.idxCopy));
    if (ic > 0.01) {
      out.push(<Bars key="idx" cx={lerp(250, 580, ic)} cy={lerp(340, 205, ic)} w={lerp(220, 170, ic)} h={lerp(180, 140, ic)} vals={RAW} unit={lerp(180, 140, ic) * 0.4 / 6} opacity={latentOut} color={'#c7cbff'} />);
    }
    out.push(
      <Label key="glossL" x={690} y={205} text="indexer: picks what to read" size={28} anchor="start" color={INK} opacity={g(S.glossLbl)} />,
      <Label key="idxL" x={690} y={205} text="indexer key: before rotation" size={28} anchor="start" color={INK} opacity={g(S.idxLbl)} />,
    );
  }
  const mc = smooth(g(S.mainCopy));
  if (mc > 0.01 && chartOut > 0.01) {
    const quant = g(S.quant);
    const rot = g(S.rot);
    const q = clamp01(quant);
    const vals = RAW.map((v, k) => lerp(v, SNAPPED[k], q));
    // the main copy, then (line 4) grown into the big chart
    const gw = smooth(grow);
    const cardC = { x: lerp(250, 580, mc), y: lerp(340, 410, mc) };
    const cx = lerp(cardC.x, 520, gw);
    const cy = lerp(cardC.y, 322, gw);
    const w = lerp(lerp(220, 170, mc), 760, gw);
    const h = lerp(lerp(180, 140, mc), 250, gw);
    const unit = lerp(h * 0.4 / 6, 18, gw);
    const levels = g(S.levels);
    out.push(<Bars key="main" cx={cx} cy={cy} w={w} h={h} vals={vals} unit={unit} card={1 - gw} grid={Math.max(q * (1 - gw), levels)} ticks={gw > 0.9} opacity={chartOut} />);
    // the position stamp: a dial that turns
    const dialOp = (1 - gw) * clamp01(rot * 4) * chartOut;
    if (dialOp > 0.01) {
      const dx = cx + w / 2 - 4;
      const dy = cy - h / 2 + 4;
      const ang = (-90 + 143 * smooth(rot)) * (Math.PI / 180);
      out.push(
        <g key="dial" opacity={dialOp}>
          <circle cx={dx} cy={dy} r={22} fill="#1b1f3d" stroke={AMBER_LIT} strokeWidth={2.5} />
          <line x1={dx} y1={dy} x2={dx + 16 * Math.cos(ang)} y2={dy + 16 * Math.sin(ang)} stroke={AMBER_LIT} strokeWidth={3.5} strokeLinecap="round" />
        </g>,
      );
    }
    out.push(
      <Label key="rotL" x={690} y={392} text="rotated: stamped with its position" size={28} anchor="start" color={AMBER_LIT} opacity={g(S.rotLbl)} />,
      <Label key="qL" x={690} y={432} text="quantized: rounded to coarser values" size={28} anchor="start" color={INK} opacity={g(S.quantLbl)} />,
    );
    // line 4 labels
    const x0 = cx - w / 2 + 10;
    const x1 = x0 + w - 20;
    out.push(
      <Label key="bits" x={x0} y={168} text="main memory: 4 bits each" size={30} anchor="start" color={INDIGO_LIT} opacity={g(S.bitsLbl)} />,
      <Bracket key="scb" x0={x0} x1={x1} y={cy + 126 + 8} dir={1} color={INK} opacity={g(S.scaleBr)} />,
      <Label key="scl" x={(x0 + x1) / 2} y={cy + 166} text="1 scale per 16 channels" size={28} opacity={g(S.scaleBr)} />,
    );
  }
  const ring8 = g(S.ring8);
  const ringOut = g(S.ringOut);
  if (ring8 > 0.01 && ringOut > 0.01) {
    out.push(
      <Ring key="r8" uid={UID} cx={1085} cy={322} r={112} w={20} lit={(i) => clamp01(ring8 * 1.4 - i / 128)} track={ring8} opacity={ringOut} sheen={(life * 0.08) % 1} />,
      <circle key="r8o" cx={1085} cy={322} r={124} fill="none" stroke={AMBER_LIT} strokeWidth={2} opacity={ringOut * ring8 * 0.8} />,
      <Label key="r8l" x={1085} y={168} text="window" size={30} color={AMBER_LIT} opacity={ringOut * ring8} />,
      <Label key="r8n" x={1085} y={322} text="8 bits" size={40} weight={700} opacity={g(S.eightLbl)} />,
    );
  }

  // ── lines 5–7: the copies, the sources, and the byte count ──
  const wall = g(S.wall);
  const rowsOut = g(S.rowsOut);
  if (wall > 0.01 && rowsOut > 0.01) {
    const srcLit = g(S.srcLit);
    const others = g(S.others);
    const collapse = smooth(g(S.collapse));
    const dec = smooth(g(S.dec));
    const shrink = smooth(g(S.shrink));
    // the forty copies stack into a deck; the four sources lift out; the rest fold into them
    const deckY = (i: number) => 160 + i * 6.2;
    const deckX = (i: number) => i * 3;
    const L6: Record<number, number> = { 2: 150, 8: 200, 14: 250, 20: 372 };
    const L7: Record<number, number> = { 2: 150, 8: 190, 14: 230, 20: 310 };
    const srcY = (i: number) => lerp(lerp(lerp(92, deckY(i), wall) - 8 * srcLit * (1 - dec), L6[i], dec), L7[i], shrink);
    const srcX = (i: number) => deckX(i) * wall * (1 - dec);
    const rowAt = (key: string, dx: number, y: number, op: number, lit: number) => (
      <g key={key} transform={`translate(${dx} 0)`} opacity={op}>
        <rect x={sp.x0 - 3} y={y - 3} width={rowW + 6} height={sp.s + 6} rx={5} fill={mix('#0e1328', '#2a3470', lit)} stroke={INDIGO_LIT} strokeOpacity={0.8 * lit} strokeWidth={1.5} />
        <rect x={sp.x0} y={y} width={rowW} height={sp.s} fill={`url(#${UID}-cells)`} />
      </g>
    );
    const back: ReactNode[] = [];
    const front: ReactNode[] = [];
    for (let i = 0; i < LAYERS; i++) {
      const isSrc = SOURCES.includes(i);
      if (isSrc) {
        const node = rowAt(`r${i}`, srcX(i), srcY(i), 1, srcLit);
        (srcLit > 0.01 ? front : back).push(node);
        continue;
      }
      let y = lerp(92, deckY(i), wall);
      let dx = deckX(i) * wall;
      let op = (0.4 + 0.6 * (1 - i / LAYERS)) * (1 - 0.6 * others);
      const src = sourceOf(i);
      if (src >= 0) {
        y = lerp(y, srcY(src), collapse);
        dx = lerp(dx, srcX(src), collapse);
      }
      op *= 1 - collapse;
      if (op > 0.01) back.push(rowAt(`r${i}`, dx, y, op, 0));
    }
    const rows = [...back, ...front];
    out.push(<g key="wall" opacity={rowsOut}>{rows}</g>);
    const ll = g(S.layerLbl);
    SOURCES.forEach((i) => {
      out.push(<Label key={`ll${i}`} x={sp.x0 + srcX(i) - 18} y={srcY(i) + sp.s / 2} text={`layer ${i}`} size={24} anchor="end" color={INDIGO_LIT} opacity={ll} />);
    });
    out.push(
      <Label key="wr" x={430} y={90} text="4 layers write" size={30} color={INDIGO_LIT} opacity={g(S.writeLbl)} />,
      <Label key="rd" x={1150} y={90} text="the rest read" size={30} color={SOFT} opacity={g(S.readLbl)} />,
    );
    const rl = g(S.readLbl) * (1 - dec);
    if (rl > 0.01) {
      const READERS: Record<number, string> = { 2: '3–7', 8: '9–13', 14: '15–19', 20: '21–39' };
      SOURCES.forEach((i, k) => {
        const y = srcY(i) + sp.s / 2;
        const x0 = sp.x0 + rowW + srcX(i) + 10;
        const x1 = 1236 - 76;
        const u = clamp01(rl * 1.6 - k * 0.15);
        out.push(
          <g key={`rd${i}`} opacity={u}>
            <line x1={x0} y1={y} x2={lerp(x0, x1, u)} y2={y} stroke={SOFT} strokeWidth={2} />
            <path d={`M${x1 + 2},${y} l-10,-6 l0,12 Z`} fill={SOFT} opacity={u > 0.95 ? 1 : 0} />
          </g>,
          <Label key={`rdl${i}`} x={1236} y={y} text={READERS[i]} size={24} anchor="end" color={SOFT} opacity={u} />,
        );
      });
    }
    // line 6: encoder / decoder
    const groupLbl = g(S.groupLbl);
    out.push(
      <Label key="enc" x={640} y={104} text="encoder: 2 tokens → 1 entry" size={30} opacity={groupLbl * g(S.ratioLbl)} />,
      <Label key="enc0" x={640} y={104} text="encoder" size={30} opacity={g(S.plainLbl)} />,
      <Label key="dec" x={640} y={466} text="decoder: 1 token → 1 entry" size={30} opacity={groupLbl * g(S.ratioLbl)} />,
      <Label key="dec0" x={640} y={466} text="decoder" size={30} opacity={g(S.plainLbl)} />,
    );
    const ha = g(S.hidArrow);
    if (ha > 0.01) {
      const x = sp.x0 + rowW + 26;
      out.push(
        <g key="ha" opacity={groupLbl}>
          <path d={`M${x},${srcY(14) + 11} C${x + 50},${srcY(14) + 40} ${x + 50},${srcY(20) - 20} ${x + 4},${srcY(20) + 8}`} fill="none" stroke={INK} strokeWidth={3} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ha} />
          {ha > 0.9 ? <path d={`M${x + 4},${srcY(20) + 8} l14,-2 l-6,-12 Z`} fill={INK} /> : null}
        </g>,
      );
    }
    const toks = g(S.toks);
    if (toks > 0.01) {
      const dots: ReactNode[] = [];
      const y14 = srcY(14) + 22 + 16;
      const y20 = srcY(20) + 22 + 16;
      for (let t = 0; t < N * 2; t++) {
        const a = clamp01(toks * 2.2 - t / (N * 2));
        if (a > 0.01) dots.push(<circle key={`e${t}`} cx={ex(t >> 1) + sp.s * (t % 2 ? 0.76 : 0.24)} cy={y14} r={4} fill={SOFT} opacity={a} />);
      }
      for (let t = 0; t < N; t++) {
        const a = clamp01(toks * 2.2 - 0.3 - t / N);
        if (a > 0.01) dots.push(<circle key={`d${t}`} cx={ecx(t)} cy={y20} r={4} fill={SOFT} opacity={a} />);
      }
      out.push(<g key="toks" opacity={g(S.ratioLbl)}>{dots}</g>);
    }

    // line 7: the per-token pieces fly into the column
    const encDec = g(S.encDecLbl);
    out.push(
      <Label key="enc7" x={sp.x0} y={srcY(2) - 26} text="encoder" size={26} anchor="start" opacity={encDec} />,
      <Label key="dec7" x={sp.x0} y={srcY(20) - 26} text="decoder" size={26} anchor="start" opacity={encDec} />,
    );
  }

  // the unit entry and the column of bytes
  const sVals = g(S.sVals);
  const colOut = g(S.colOut);
  const UX = 700;
  const UW = 64;
  const BASE = 470;
  if (sVals > 0.01 && rowsOut > 0.01) {
    const segs = [
      { b: MAIN_VALUES, u: sVals, c: INDIGO },
      { b: MAIN_SCALES, u: g(S.sScales), c: INDIGO_LIT },
      { b: IDX_VALUES, u: g(S.sIdx), c: VIOLET },
      { b: IDX_SCALES, u: g(S.sIdx), c: '#e3d5ff' },
    ];
    let y = BASE;
    const rects: ReactNode[] = [];
    segs.forEach((sg, k) => {
      const h = sg.b * PX * smooth(sg.u);
      if (h > 0.2) rects.push(<rect key={k} x={UX - UW / 2} y={y - h} width={UW} height={h} fill={sg.c} stroke="#0b0e1c" strokeWidth={k === 3 ? 0 : 1} />);
      y -= h;
    });
    out.push(<g key="unit" opacity={rowsOut}>{rects}</g>);
    out.push(
      <Label key="ui" x={UX - UW / 2 - 14} y={362} text="indexer key: 128 × 4 bits = 64 + 4 scales" size={22} anchor="end" color={'#c9b8ff'} opacity={g(S.idxSum)} />,
      <Label key="uv" x={UX - UW / 2 - 14} y={402} text="512 values × 4 bits = 256" size={22} anchor="end" color={INDIGO_LIT} opacity={g(S.valSum)} />,
      <Label key="um" x={UX - UW / 2 - 14} y={402} text="main: 512 × 4 bits = 256 + 32 scales" size={22} anchor="end" color={INDIGO_LIT} opacity={g(S.mainSum)} />,
      <Label key="sum" x={UX - UW / 2 - 14} y={450} text="288 + 68 = 356 bytes" size={28} anchor="end" opacity={g(S.sumLbl)} />,
    );
  }
  const pieces = g(S.pieces);
  const COLX = 900;
  const COLW = 84;
  if (pieces > 0.01 && colOut > 0.01) {
    let top = BASE;
    const rects: ReactNode[] = [];
    const rowsY = [150, 190, 230, 310];
    const j = 20;
    PER_TOKEN.forEach((frac, k) => {
      const u = smooth(wave(pieces, k, 4, 0.45));
      const h = frac * ENTRY_BYTES * PX;
      const fromW = sp.s * frac;
      const from = { x: ex(j), y: rowsY[k], w: fromW, h: sp.s };
      const to = { x: COLX - COLW / 2, y: top - h, w: COLW, h };
      top -= h;
      if (u <= 0.001) {
        rects.push(<rect key={`h${k}`} x={from.x - 3} y={from.y - 3} width={from.w + 6} height={from.h + 6} rx={3} fill="none" stroke={TOKEN_LIT} strokeWidth={2} opacity={clamp01(pieces * 20) * rowsOut} />);
        return;
      }
      rects.push(
        <rect key={`p${k}`} x={lerp(from.x, to.x, u)} y={lerp(from.y, to.y, u) - 30 * bump(u)} width={lerp(from.w, to.w, u)} height={lerp(from.h, to.h, u)} rx={3} fill={`url(#${UID}-entry)`} stroke="#0b0e1c" strokeWidth={1.5} />,
      );
    });
    out.push(<g key="col" opacity={colOut}>{rects}</g>);
    if (pieces < 0.3) out.push(<Glow key="tokg" uid={UID} kind="gToken" x={ex(j) + sp.s / 2} y={230} r={70} opacity={rowsOut * bump(pieces / 0.3)} />);
    out.push(
      <Label key="x25" x={COLX} y={BASE - TOTAL * PX - 34} text="½ + ½ + ½ + 1 = 2.5 entries" size={28} opacity={g(S.timesLbl)} />,
      <Label key="890" x={1110} y={268} text="890" size={120} weight={700} opacity={g(S.big890) * colOut} />,
      <Label key="bpt" x={1110} y={350} text="bytes per token" size={30} color={SOFT} opacity={g(S.perTok) * colOut} />,
      <Label key="pap" x={1110} y={396} text="paper: packed format" size={28} color={INDIGO_LIT} opacity={g(S.paperLbl) * colOut} />,
    );
  }

  // ── line 8: the reference code's slot ──
  const ref = g(S.ref);
  if (ref > 0.01) {
    const refSnap = g(S.refSnap);
    const wb = g(S.writeBack);
    const vals = RAW.map((v, k) => lerp(v, SNAPPED[k], smooth(refSnap)));
    const bx = 330;
    const by = 300;
    const bw = 440;
    const bh = 170;
    out.push(
      <g key="ref" opacity={ref}>
        <line x1={640} y1={130} x2={640} y2={470} stroke={SOFT} strokeOpacity={0.35} strokeWidth={1.5} />
        <rect x={bx - bw / 2} y={by - bh / 2} width={bw} height={bh} rx={12} fill="#141a33" stroke={INDIGO_LIT} strokeOpacity={0.6} strokeWidth={2} />
        <Bars cx={bx} cy={by} w={bw} h={bh} vals={vals} unit={(bh * 0.42) / 6} card={0} grid={smooth(refSnap)} />
        {wb > 0.01 ? (
          <path d={`M${bx + bw / 2 - 30},${by - bh / 2 - 6} C${bx + bw / 2 - 10},${by - bh / 2 - 60} ${bx - bw / 2 + 10},${by - bh / 2 - 60} ${bx - bw / 2 + 30},${by - bh / 2 - 6}`} fill="none" stroke={AMBER_LIT} strokeWidth={3} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - wb} />
        ) : null}
        {wb > 0.95 ? <path d={`M${bx - bw / 2 + 30},${by - bh / 2 - 6} l-4,-14 l13,4 Z`} fill={AMBER_LIT} /> : null}
      </g>,
      <Label key="refL" x={bx} y={150} text="reference code: rounds in place" size={28} color={AMBER_LIT} opacity={ref} />,
      <Label key="same" x={bx} y={by + bh / 2 + 36} text="same size" size={28} opacity={g(S.sameLbl)} />,
      <Label key="alloc" x={bx} y={by + bh / 2 + 74} text="allocated, full size" size={24} color={SOFT} opacity={g(S.allocLbl)} weight={500} />,
    );
    if (g(S.sameLbl) > 0.01) {
      const o = g(S.sameLbl);
      out.push(
        <g key="dim" opacity={o}>
          <line x1={bx - bw / 2} y1={by + bh / 2 + 12} x2={bx + bw / 2} y2={by + bh / 2 + 12} stroke={SOFT} strokeWidth={1.5} />
          <line x1={bx - bw / 2} y1={by + bh / 2 + 4} x2={bx - bw / 2} y2={by + bh / 2 + 20} stroke={SOFT} strokeWidth={1.5} />
          <line x1={bx + bw / 2} y1={by + bh / 2 + 4} x2={bx + bw / 2} y2={by + bh / 2 + 20} stroke={SOFT} strokeWidth={1.5} />
        </g>,
      );
    }
  }

  // ── line 9: the final image ──
  if (final9 > 0.01) {
    out.push(
      <Label key="f890" x={sp.x0 + rowW / 2} y={170} text="890 bytes per token" size={36} weight={700} opacity={final9} />,
    );
    const T9 = ['fewer entries', 'fewer bits', 'fewer copies'];
    const lits = [tag1, g(S.tag2), g(S.tag3)];
    T9.forEach((t, k) => {
      out.push(<Tag key={`t9${k}`} x={sp.x0 + rowW / 2 + (k - 1) * 262} y={366} text={t} lit={lits[k]} opacity={lits[k]} />);
    });
    out.push(<Label key="fmt" x={sp.x0 + rowW / 2} y={420} text="in the paper's packed format" size={22} color={SOFT} opacity={g(S.fmtLbl)} weight={500} />);
    const ask = g(S.ask);
    out.push(
      <Query key="q" uid={UID} x={1075} y={ecy + bob} r={30} opacity={ask} ask={1} dir={180} />,
      <Label key="qL" x={1075} y={ecy + 72} text="which entries to read?" size={28} color={PINK_LIT} opacity={ask} />,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      {defs}
      <StageLight uid={UID} x={640} y={320} rx={640} ry={330} />
      {out}
    </g>
  );
}
export const vizScene = () => scene;
