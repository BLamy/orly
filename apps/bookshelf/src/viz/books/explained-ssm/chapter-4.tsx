// State-Space Models, chapter 4: the KV cache of a 32-layer transformer as an orange block of 32 rows that widens
// token by token to 64 GiB at 128k tokens, beside a violet state of 64 MiB — drawn to scale by area, a speck.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CACHE,
  CACHE_DEEP,
  CACHE_LIT,
  CastDefs,
  DIM,
  Label,
  SIGNAL,
  SOFT,
  STATE,
  STATE_LIT,
  StateCase,
  Tile,
  TROUBLE,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-ssm-4';

// ── the arithmetic (the book's own example) ────────────────────────────────
const LAYERS = 32;
const KIB_PER_TOKEN = (2 * 32 * 4096 * 2) / 1024; // 512
const CTX_MAX = 131072;
const gib = (tokens: number) => (tokens * KIB_PER_TOKEN) / (1024 * 1024); // 2, 16, 64
const STATE_MIB = (32 * 8192 * 128 * 2) / (1024 * 1024); // 64
const RATIO = (gib(CTX_MAX) * 1024) / STATE_MIB; // 1024

// ── geometry ───────────────────────────────────────────────────────────────
const ROW_Y0 = 112;
const ROW_P = 11.8;
const ROW_H = 9.5;
const rowY = (i: number) => ROW_Y0 + i * ROW_P;
const BLOCK_W = 900; // width at 131,072 tokens
const BLOCK_AREA = BLOCK_W * LAYERS * ROW_H;
const SPECK = Math.sqrt(BLOCK_AREA / RATIO); // the state, to scale by area
const pxPerToken = BLOCK_W / CTX_MAX;
type P = { x: number };
const MODEL_W = 200;
const MODEL_MID: P = { x: 540 };
const MODEL_LEFT: P = { x: 60 };
const BLOCK_X_L2 = 300;
const BLOCK_X_L4 = 330;
const SPECK_C = { x: 205, y: 400 };
const LENS = { x: 190, y: 220, r: 92 };
// serving box (line 3): grey weights against one cache per conversation, areas to scale
const W_BOX = { x: 120, y: 270, s: 200 };
const N_CONV = 16;
const CONV_W = 30;
const CONV_P = 46;
const CONV_X0 = 400;
const CONV_BASE = 470;
const convH = (ratio: number) => (ratio * W_BOX.s * W_BOX.s) / (N_CONV * CONV_W);
// hybrid (line 8): every fourth layer stays attention, an example mix
const isAttn = (i: number) => i % 4 === 1;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const DUR = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, DUR, { at: 0, dur: DUR, ease: ease.linear });

  const model = tl.channel('model', 0);
  const modelPos = tl.channel<P>('modelPos', MODEL_MID);
  const modelOp = tl.channel('modelOp', 1);
  const t32 = tl.channel('t32', 0);
  const tWidth = tl.channel('tWidth', 0);
  const t16 = tl.channel('t16', 0);
  const tok = tl.channel('tok', 0);
  const kvLbl = tl.channel('kvLbl', 0);
  const sum = tl.channel('sum', 0);
  const held = tl.channel('held', 0);
  const inset = tl.channel('inset', 0);
  const ctx = tl.channel('ctx', 0);
  const blockOp = tl.channel('blockOp', 0);
  const blockX = tl.channel('blockX', BLOCK_X_L2);
  const lv = tl.channel('lv', 0);
  const serve = tl.channel('serve', 0);
  const cfg = tl.channel('cfg', 0);
  const batchLbl = tl.channel('batchLbl', 0);
  const note1 = tl.channel('note1', 0);
  const note2 = tl.channel('note2', 0);
  const speck = tl.channel('speck', 0);
  const lens = tl.channel('lens', 0);
  const ssSum = tl.channel('ssSum', 0);
  const flat = tl.channel('flat', 0);
  const flatLbl = tl.channel('flatLbl', 0);
  const slider = tl.channel('slider', 0);
  const at4k = tl.channel('at4k', 0);
  const at128 = tl.channel('at128', 0);
  const noCache = tl.channel('noCache', 0);
  const ratio1 = tl.channel('ratio1', 0);
  const ratio2 = tl.channel('ratio2', 0);
  const head = tl.channel('head', 0);
  const exact = tl.channel('exact', 0);
  const anyTok = tl.channel('anyTok', 0);
  const lossy = tl.channel('lossy', 0);
  const trade = tl.channel('trade', 0);
  const hybrid = tl.channel('hybrid', 0);
  const hybLbl = tl.channel('hybLbl', 0);
  const recallLbl = tl.channel('recallLbl', 0);
  const lunch = tl.channel('lunch', 0);
  const ask = tl.channel('ask', 0);
  const endLbl = tl.channel('endLbl', 0);

  // 0 — a 32-layer transformer, width 4,096, 16-bit numbers
  tl.tween(model, 1, { at: 0.1, dur: voice.after(0, 'transformer') - 0.1, ease: ease.linear });
  tl.tween(t32, 1, { at: voice.on(0, 'thirty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tWidth, 1, { at: voice.on(0, 'four thousand') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(t16, 1, { at: voice.on(0, 'sixteen') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — each token leaves a key and a value in every layer: 512 KiB, held while decoding
  const r1 = voice.at(1);
  tl.tween(modelPos, MODEL_LEFT, { at: r1, dur: 1.0, ease: ease.move });
  tl.tween(tok, 1, { at: voice.on(1, 'token') - 0.2, dur: voice.after(1, 'layer') - voice.on(1, 'token') + 0.2, ease: ease.linear });
  tl.tween(kvLbl, 1, { at: voice.on(1, 'key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sum, 1, { at: voice.on(1, 'multiply') - 0.1, dur: 0.6, ease: ease.enter });
  for (const ch of [t32, tWidth, t16]) tl.tween(ch, 0, { at: voice.on(1, 'multiply') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sum, 2, { at: voice.on(1, 'half') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(held, 1, { at: voice.on(1, 'held') - 0.1, dur: 0.5, ease: ease.enter });

  // 2 — stretch the context: 2 GiB at 4k, 16 GiB at 32k, 64 GiB at 128k
  const r2 = voice.at(2);
  tl.tween(held, 0, { at: r2, dur: 0.4, ease: ease.enter });
  tl.tween(inset, 1, { at: r2 + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(blockOp, 1, { at: r2 + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(ctx, 4096, { at: voice.on(2, 'context') - 0.2, dur: voice.on(2, 'two gigabytes') - voice.on(2, 'context') + 0.2, ease: ease.move });
  tl.tween(lv, 1, { at: voice.on(2, 'two gigabytes') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ctx, 32768, { at: voice.on(2, 'thirty') - 0.1, dur: voice.on(2, 'sixteen') - voice.on(2, 'thirty') + 0.1, ease: ease.move });
  tl.tween(lv, 2, { at: voice.on(2, 'sixteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ctx, CTX_MAX, { at: voice.on(2, 'hundred') - 0.1, dur: voice.on(2, 'sixty') - voice.on(2, 'hundred') + 0.1, ease: ease.move });
  tl.tween(lv, 3, { at: voice.on(2, 'sixty') - 0.1, dur: 0.5, ease: ease.enter });

  // 3 — the serving box: one cache per conversation; long and big, caches outgrow the weights; short, the weights win
  const r3 = voice.at(3);
  tl.tween(modelOp, 0, { at: r3, dur: 0.6, ease: ease.enter });
  tl.tween(sum, 0, { at: r3, dur: 0.5, ease: ease.enter });
  tl.tween(serve, 1, { at: voice.on(3, 'one cache') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(note2, 1, { at: voice.on(3, 'one cache') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(note2, 0, { at: voice.on(3, 'long') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(batchLbl, 1, { at: voice.on(3, 'batch') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cfg, 1, { at: voice.on(3, 'long') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(note1, 1, { at: voice.on(3, 'outgrow') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cfg, 2, { at: voice.on(3, 'short') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(note1, 0, { at: voice.on(3, 'short') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(note2, 1, { at: voice.on(3, 'short') - 0.1, dur: 0.5, ease: ease.enter });

  const r5_ = voice.at(5);
  // 4 — the same bill for a state-space model: 64 MiB, and that line does not move
  const r4 = voice.at(4);
  for (const ch of [batchLbl, note1, note2, lv]) tl.tween(ch, 0, { at: r4, dur: 0.5, ease: ease.enter });
  tl.tween(serve, 0, { at: r4, dur: 1.0, ease: ease.move });
  tl.tween(blockX, BLOCK_X_L4, { at: r4, dur: 1.0, ease: ease.move });
  tl.tween(speck, 1, { at: voice.on(4, 'state-space') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(lens, 1, { at: voice.on(4, 'thirty') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(ssSum, 1, { at: voice.on(4, 'sixty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(flat, 1, { at: voice.on(4, 'line') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(flatLbl, 1, { at: voice.on(4, 'line') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(flatLbl, 0, { at: r5_ - 0.1, dur: 0.4, ease: ease.enter });

  // 5 — at 4k tokens, 64 MiB; at 128k, still 64; flat because the state never grows
  const r5 = voice.at(5);
  tl.tween(lens, 0, { at: r5, dur: 0.5, ease: ease.enter });
  tl.tween(ssSum, 0, { at: r5, dur: 0.4, ease: ease.enter });
  tl.tween(slider, 1, { at: r5, dur: 0.5, ease: ease.enter });
  tl.tween(ctx, 4096, { at: r5, dur: 0.9, ease: ease.move });
  tl.tween(at4k, 1, { at: voice.on(5, 'sixty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ctx, CTX_MAX, { at: voice.on(5, 'hundred') - 0.1, dur: voice.on(5, 'still') - voice.on(5, 'hundred') + 0.1, ease: ease.move });
  tl.tween(at128, 1, { at: voice.on(5, 'still') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(noCache, 1, { at: voice.on(5, 'never') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — side by side: 65,536 ÷ 64 = 1,024; that gap is headroom
  const r6 = voice.at(6);
  for (const ch of [slider, at4k, at128, noCache]) tl.tween(ch, 0, { at: r6, dur: 0.5, ease: ease.enter });
  tl.tween(ratio1, 1, { at: voice.on(6, 'difference') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ratio2, 1, { at: voice.on(6, 'one thousand') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(head, 1, { at: voice.on(6, 'bigger') - 0.1, dur: 0.5, ease: ease.enter });

  // 7 — say the trade: the cache is expensive because it is exact; the state is cheap because it is lossy
  const r7 = voice.at(7);
  for (const ch of [ratio1, head]) tl.tween(ch, 0, { at: r7, dur: 0.5, ease: ease.enter });
  tl.tween(ratio2, 0, { at: voice.on(7, 'expensive') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(trade, 1, { at: voice.on(7, 'trade') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(exact, 1, { at: voice.on(7, 'expensive') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lossy, 1, { at: voice.on(7, 'cheap') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(anyTok, 1, { at: voice.on(7, 'any') - 0.1, dur: 0.5, ease: ease.enter });

  // 8 — that loss is real: hybrids mix attention layers back in
  const r8 = voice.at(8);
  for (const ch of [trade, exact, anyTok, lossy, flat]) tl.tween(ch, 0, { at: r8, dur: 0.5, ease: ease.enter });
  tl.tween(recallLbl, 1, { at: voice.on(8, 'recall-heavy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hybrid, 1, { at: voice.on(8, 'mix') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(hybLbl, 1, { at: voice.on(8, 'attention') - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — no free lunch, only a price list; who needs the expensive kind?
  const r9 = voice.at(9);
  for (const ch of [recallLbl, hybLbl]) tl.tween(ch, 0, { at: r9, dur: 0.5, ease: ease.enter });
  tl.tween(hybrid, 0, { at: r9, dur: 1.0, ease: ease.move });
  tl.tween(lunch, 1, { at: voice.on(9, 'no free') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(endLbl, 1, { at: voice.on(9, 'price') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lunch, 0, { at: voice.on(9, 'which') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(9, 'which') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, model, modelPos, modelOp, t32, tWidth, t16, tok, kvLbl, sum, held, inset, ctx, blockOp, blockX, lv, serve,
    cfg, batchLbl, note1, note2, speck, lens, ssSum, flat, slider, at4k, at128, noCache, ratio1, ratio2, head, exact,
    lossy, trade, hybrid, hybLbl, recallLbl, lunch, ask, endLbl, anyTok, flatLbl,
  };
}
const scene = buildScene();

/** a thin grey slab: one layer of the transformer */
function Layer({ x, y, w, op }: { x: number; y: number; w: number; op: number }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      <path d={`M${x},${y} L${x + 10},${y - 5} L${x + w + 10},${y - 5} L${x + w},${y} Z`} fill="#a9a6b8" />
      <rect x={x} y={y} width={w} height={ROW_H - 2} fill="#6c6980" />
      <path d={`M${x + w},${y} L${x + w + 10},${y - 5} L${x + w + 10},${y + ROW_H - 7} L${x + w},${y + ROW_H - 2} Z`} fill="#45435a" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const model = s.get(scene.model);
  const mp = s.get(scene.modelPos);
  const modelOp = s.get(scene.modelOp);
  const tok = s.get(scene.tok);
  const sum = s.get(scene.sum);
  const inset = s.get(scene.inset);
  const ctx = s.get(scene.ctx);
  const blockOp = s.get(scene.blockOp);
  const bx0 = s.get(scene.blockX);
  const lv = s.get(scene.lv);
  const serve = s.get(scene.serve);
  const cfg = s.get(scene.cfg);
  const speck = s.get(scene.speck);
  const lens = s.get(scene.lens);
  const flat = s.get(scene.flat);
  const slider = s.get(scene.slider);
  const hybrid = s.get(scene.hybrid);
  const ratio2 = s.get(scene.ratio2);

  const W = ctx * pxPerToken;
  const cellsDone = clamp01(tok * 1.15) * LAYERS; // layers the first token has passed through
  const insetX = mp.x + MODEL_W + 40;

  // ── the cache block ──
  const rows: ReactElement[] = [];
  const blockShown = blockOp * (1 - serve);
  if (blockShown > 0.001) {
    const seamEvery = 4096 * pxPerToken;
    for (let i = 0; i < LAYERS; i++) {
      const keep = isAttn(i) ? 1 : 1 - smooth(hybrid);
      const w = Math.max(0, W * keep);
      const y = rowY(i);
      rows.push(<rect key={`r${i}`} x={bx0} y={y} width={Math.max(0.8, w)} height={ROW_H} fill={`url(#${ID}-slab)`} opacity={w > 0.5 ? 1 : 0} />);
      if (!isAttn(i) && hybrid > 0.001) {
        // a state-space layer: a fixed violet sliver, the same at any context length
        const sliver = (SPECK * SPECK) / LAYERS / (ROW_H - 2);
        rows.push(<circle key={`vg${i}`} cx={bx0 + 3} cy={y + ROW_H / 2} r={6} fill={STATE} opacity={0.35 * smooth(hybrid)} />);
        rows.push(<rect key={`v${i}`} x={bx0} y={y + 1} width={sliver} height={ROW_H - 2} fill={STATE_LIT} opacity={smooth(hybrid)} />);
      }
    }
    for (let k = 1; k * seamEvery < W - 1; k++) {
      rows.push(<line key={`s${k}`} x1={bx0 + k * seamEvery} y1={rowY(0)} x2={bx0 + k * seamEvery} y2={rowY(LAYERS - 1) + ROW_H} stroke={CACHE_DEEP} strokeWidth={1.2} opacity={0.6 * (1 - hybrid)} />);
    }
    if (W > 2) {
      const glow = 0.5 + 0.5 * Math.sin(life * 3);
      rows.push(<rect key="edge" x={bx0 + W - 2} y={rowY(0) - 3} width={4} height={LAYERS * ROW_P + 2} fill={CACHE_LIT} opacity={(0.4 + 0.4 * glow) * (1 - hybrid)} />);
    }
  }

  // ── serving box ──
  const convs: ReactElement[] = [];
  let convTotalH = 0;
  if (serve > 0.001) {
    const r = cfg <= 1 ? lerp(30 / 65, 3, smooth(cfg)) : lerp(3, 30 / 65, smooth(cfg - 1));
    convTotalH = convH(r);
    for (let c = 0; c < N_CONV; c++) {
      const g = stag(serve, c, N_CONV, 4);
      const h = convTotalH * g;
      const x = CONV_X0 + c * CONV_P;
      convs.push(
        <g key={c}>
          <rect x={x} y={CONV_BASE - h} width={CONV_W} height={Math.max(1, h)} rx={3} fill={`url(#${ID}-slab)`} opacity={g > 0 ? 1 : 0} />
          <path d={`M${x},${CONV_BASE - h} L${x + 7},${CONV_BASE - h - 4} L${x + CONV_W + 7},${CONV_BASE - h - 4} L${x + CONV_W},${CONV_BASE - h} Z`} fill={CACHE_LIT} opacity={g > 0 ? 1 : 0} />
        </g>,
      );
    }
  }
  const sliderX = (c: number) => BLOCK_X_L4 + c * pxPerToken;

  return (
    <g>
      <CastDefs id={ID} />

      {/* the transformer's 32 layers */}
      {modelOp > 0.001 && (
        <g opacity={modelOp}>
          {Array.from({ length: LAYERS }, (_, i) => {
            const g = stag(model, LAYERS - 1 - i, LAYERS, 3);
            return <Layer key={i} x={mp.x} y={rowY(i) + (1 - smooth(g)) * 20} w={MODEL_W} op={g} />;
          })}
          <Label x={mp.x + MODEL_W / 2} y={rowY(LAYERS - 1) + 50} text="transformer" size={28} color={SOFT} opacity={clamp01(model * 2 - 1)} />
        </g>
      )}
      <Label x={MODEL_MID.x + MODEL_W + 50} y={rowY(6)} text="an example: 32 layers" size={30} anchor="start" opacity={s.get(scene.t32)} />
      <Label x={MODEL_MID.x + MODEL_W + 50} y={rowY(14)} text="width 4,096" size={30} anchor="start" opacity={s.get(scene.tWidth)} />
      <Label x={MODEL_MID.x + MODEL_W + 50} y={rowY(22)} text="16-bit: 2 bytes per number" size={30} anchor="start" opacity={s.get(scene.t16)} />

      {/* the first token: a key and a value left in every layer */}
      {tok > 0.001 && tok < 1.0001 && inset < 1 && (
        <g>
          {(() => {
            const yTok = lerp(rowY(0) - 40, rowY(LAYERS - 1) + 10, smooth(clamp01(tok * 1.15)));
            return <Tile x={mp.x + MODEL_W + 18} y={yTok} s={30} opacity={(1 - clamp01((tok - 0.87) / 0.13)) * (1 - inset)} glow={1} />;
          })()}
        </g>
      )}
      {tok > 0.001 && inset < 0.999 && (
        <g opacity={1 - inset}>
          {Array.from({ length: LAYERS }, (_, i) => {
            const g = clamp01(cellsDone - i);
            if (g <= 0) return null;
            const x = lerp(insetX, BLOCK_X_L2, inset);
            const y = rowY(i);
            const cw = lerp(26, 0.5, inset);
            return (
              <g key={i} opacity={g}>
                <rect x={x} y={y} width={cw} height={ROW_H} rx={2} fill={CACHE} />
                <rect x={x + cw + 4 * (1 - inset)} y={y} width={cw} height={ROW_H} rx={2} fill={CACHE_LIT} />
              </g>
            );
          })}
          <Label x={insetX + 13} y={rowY(0) - 14} text="key" size={22} color={CACHE} opacity={s.get(scene.kvLbl)} anchor="end" />
          <Label x={insetX + 43} y={rowY(0) - 14} text="value" size={22} color={CACHE_LIT} opacity={s.get(scene.kvLbl)} anchor="start" />
          <Label x={insetX + 80} y={rowY(10)} text="KV cache" size={32} weight={700} color={CACHE} anchor="start" opacity={s.get(scene.kvLbl)} />
          <Label x={insetX + 80} y={rowY(10) + 32} text="= saved keys and values" size={24} color={DIM} anchor="start" opacity={s.get(scene.kvLbl)} />
          <Label x={insetX + 80} y={rowY(25)} text="held while the request is decoding" size={26} anchor="start" opacity={s.get(scene.held)} />
          <Label x={insetX + 80} y={rowY(25) + 30} text="decoding = writing the reply, token by token" size={22} color={DIM} anchor="start" opacity={s.get(scene.held)} />
        </g>
      )}
      {/* per-token arithmetic, then the context arithmetic in the same place */}
      <Label x={insetX + 80} y={rowY(16)} text="2 × 32 × 4,096 × 2 bytes =" size={28} family={mono} weight={600} anchor="start" opacity={clamp01(sum) * (1 - inset)} />
      <Label x={insetX + 80} y={rowY(16) + 66} text="512 KiB per token" size={56} weight={700} color={CACHE_LIT} anchor="start" opacity={clamp01(sum - 1) * (1 - inset)} />

      {/* the block, widening with the context */}
      <g opacity={1 - clamp01(serve * 3)}>{rows}</g>
      {blockShown > 0.001 && lv > 0.001 && (
        <g opacity={blockShown}>
          {[4096, 32768, CTX_MAX].map((c, k) => {
            const u = clamp01(lv - k);
            if (u <= 0) return null;
            const x = bx0 + c * pxPerToken;
            const name = ['2 GiB', '16 GiB', '64 GiB'][k];
            return (
              <g key={k} opacity={u}>
                <line x1={x} y1={rowY(0) - 6} x2={x} y2={rowY(LAYERS - 1) + ROW_H + 14} stroke={SIGNAL} strokeOpacity={0.55} strokeDasharray="4 4" />
                <Label x={x} y={rowY(LAYERS - 1) + ROW_H + 44} text={name} size={k === 2 ? 44 : 36} weight={700} color={SIGNAL} anchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'} />
              </g>
            );
          })}
          <Label
            x={bx0}
            y={70}
            text={['', '4,096 × 512 KiB = 2 GiB', '32,768 × 512 KiB = 16 GiB', '131,072 × 512 KiB = 64 GiB'][Math.max(1, Math.min(3, Math.round(lv)))]}
            size={30}
            family={mono}
            weight={600}
            anchor="start"
          />
        </g>
      )}
      <Label x={BLOCK_X_L2} y={rowY(LAYERS - 1) + ROW_H + 44} text="KV cache" size={26} color={CACHE} anchor="start" opacity={blockShown * clamp01(inset) * (lv < 0.5 ? 1 : 0) * (1 - s.get(scene.noCache))} />

      {/* serving: grey weights, one cache per conversation */}
      {serve > 0.001 && (
        <g opacity={serve}>
          <rect x={W_BOX.x} y={CONV_BASE - W_BOX.s} width={W_BOX.s} height={W_BOX.s} rx={10} fill="#5f5c72" stroke="#a9a6b8" strokeWidth={2} />
          <Label x={W_BOX.x + W_BOX.s / 2} y={CONV_BASE - W_BOX.s / 2 + 10} text="weights" size={30} color={SOFT} />
          {convs}
          <Label x={CONV_X0} y={CONV_BASE + 36} text="one cache per conversation" size={26} color={CACHE} anchor="start" />
          <Label x={CONV_X0 + N_CONV * CONV_P} y={CONV_BASE + 36} text="areas to scale" size={22} color={DIM} anchor="end" />
          <Label x={120} y={70} text="batch = conversations served at once" size={28} anchor="start" opacity={s.get(scene.batchLbl)} />
          <Label x={120} y={110} text="500B+ model, batch 512, 2,048 tokens: cache = 3× the model" size={26} color={CACHE_LIT} anchor="start" opacity={s.get(scene.note1) * (cfg < 1.5 ? 1 : 0) * (1 - s.get(scene.note2))} />
          <Label x={120} y={110} text="13B model (vLLM): weights ~65%, caches ~30%" size={26} color={SOFT} anchor="start" opacity={s.get(scene.note2)} />
        </g>
      )}

      {/* the state-space model's state: a speck, to scale; a lens shows its 32 layers */}
      {speck > 0.001 && (
        <g opacity={speck}>
          <circle cx={SPECK_C.x} cy={SPECK_C.y} r={SPECK * 1.8} fill={`url(#${ID}-glow)`} />
          <rect x={SPECK_C.x - SPECK / 2} y={SPECK_C.y - SPECK / 2} width={SPECK} height={SPECK} rx={2} fill={STATE} stroke={STATE_LIT} strokeWidth={1} />
          <Label x={SPECK_C.x} y={SPECK_C.y + 50} text="state" size={28} color={STATE_LIT} />
          <Label x={SPECK_C.x} y={SPECK_C.y + 88} text={`${STATE_MIB} MiB`} size={36} weight={700} color={STATE_LIT} opacity={Math.max(s.get(scene.ssSum), s.get(scene.at4k), s.get(scene.ratio1), clamp01(s.get(scene.lossy) + s.get(scene.recallLbl) + s.get(scene.endLbl)))} />
          {flat > 0.001 && (
            <line x1={SPECK_C.x + SPECK / 2 + 4} y1={SPECK_C.y - SPECK / 2} x2={lerp(SPECK_C.x + SPECK / 2 + 4, 1230, flat)} y2={SPECK_C.y - SPECK / 2} stroke={STATE_LIT} strokeWidth={2} strokeDasharray="8 6" opacity={0.8} />
          )}
        </g>
      )}
      {lens > 0.001 && (
        <g opacity={lens}>
          <line x1={SPECK_C.x} y1={SPECK_C.y - SPECK} x2={LENS.x + 10} y2={LENS.y + LENS.r} stroke={STATE_LIT} strokeOpacity={0.5} />
          <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill="#120d1c" stroke={STATE_LIT} strokeWidth={2.5} />
          <StateCase id={ID} x={LENS.x - 52} y={LENS.y - 58} w={104} h={116} rx={10} glow={0.4} />
          {Array.from({ length: LAYERS }, (_, i) => (
            <rect key={i} x={LENS.x - 42} y={LENS.y - 50 + i * 3.15} width={84} height={2} fill={STATE_LIT} opacity={0.75} />
          ))}
          <Label x={LENS.x} y={LENS.y - LENS.r - 12} text="magnified: 32 layers" size={22} color={DIM} />
        </g>
      )}
      <Label x={BLOCK_X_L4} y={70} text="state: 32 × 8,192 × 128 × 2 bytes = 64 MiB" size={28} family={mono} weight={600} anchor="start" opacity={s.get(scene.ssSum)} />
      <Label x={BLOCK_X_L4} y={102} text="8,192 = 2 × the model width 4,096; 128 numbers per channel is an example" size={22} color={DIM} anchor="start" opacity={s.get(scene.ssSum)} />
      <Label x={BLOCK_X_L4 + BLOCK_W} y={SPECK_C.y - SPECK / 2 - 10} text="does not move" size={24} color={STATE_LIT} anchor="end" opacity={s.get(scene.flatLbl)} />

      {/* the context slider of line 5 */}
      {slider > 0.001 && (
        <g opacity={slider}>
          <line x1={sliderX(0)} y1={64} x2={sliderX(CTX_MAX)} y2={64} stroke={DIM} strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
          <circle cx={sliderX(ctx)} cy={64} r={10} fill={SIGNAL} />
          <Label x={sliderX(ctx) + (ctx > 60000 ? -18 : 18)} y={100} text={`${Math.round(ctx).toLocaleString('en-US')} tokens`} size={28} weight={700} family={mono} anchor={ctx > 60000 ? 'end' : 'start'} />
          <Label x={sliderX(4096) + 16} y={rowY(16) + 14} text="2 GiB" size={44} weight={700} color={CACHE_LIT} anchor="start" opacity={ctx < 4200 ? 1 : 0} />
          <Label x={sliderX(CTX_MAX) - 24} y={rowY(16) + 14} text="64 GiB" size={56} weight={800} color="#fff7ee" anchor="end" opacity={ctx > CTX_MAX - 100 ? 1 : 0} />
        </g>
      )}
      <Label x={SPECK_C.x} y={SPECK_C.y - 60} text="4,096 tokens: 64 MiB" size={24} color={STATE_LIT} opacity={s.get(scene.at4k) * (1 - s.get(scene.at128))} />
      <Label x={SPECK_C.x} y={SPECK_C.y - 60} text="131,072 tokens: still 64 MiB" size={24} color={STATE_LIT} opacity={s.get(scene.at128)} />
      <Label x={SPECK_C.x} y={SPECK_C.y + 120} text="no cache of earlier tokens" size={22} color={DIM} opacity={s.get(scene.noCache)} />

      {/* side by side: the factor */}
      <Label x={BLOCK_X_L4} y={70} text="64 GiB = 65,536 MiB  vs  64 MiB" size={30} family={mono} weight={600} anchor="start" opacity={s.get(scene.ratio1)} />
      {ratio2 > 0.001 && (
        <g opacity={ratio2}>
          <Label x={BLOCK_X_L4 + BLOCK_W / 2} y={rowY(15) + 34} text="1,024×" size={130} weight={800} color="#fff7ee" />
          <Label x={BLOCK_X_L4 + BLOCK_W / 2} y={rowY(25) + 14} text="65,536 ÷ 64 = 1,024" size={30} family={mono} weight={700} color="#fff7ee" />
        </g>
      )}
      <Label x={BLOCK_X_L4} y={104} text="room for bigger batches" size={26} color={SOFT} anchor="start" opacity={s.get(scene.head)} />

      {/* the trade */}
      <Label x={BLOCK_X_L4 + BLOCK_W / 2} y={rowY(15) + 14} text="cache: exact, expensive" size={44} weight={700} color="#fff7ee" opacity={s.get(scene.exact)} />
      <Label x={BLOCK_X_L4 + BLOCK_W / 2} y={rowY(15) + 52} text="any token, however old" size={26} color="#fff7ee" opacity={s.get(scene.anyTok)} />
      <Label x={SPECK_C.x} y={SPECK_C.y - 60} text="lossy, cheap" size={30} weight={700} color={STATE_LIT} opacity={s.get(scene.lossy)} />
      <Label x={BLOCK_X_L4} y={70} text="the trade" size={34} weight={700} anchor="start" opacity={s.get(scene.trade)} />

      {/* hybrids */}
      <Label x={BLOCK_X_L4} y={70} text="hybrid = attention + state-space layers" size={30} anchor="start" opacity={s.get(scene.hybLbl)} />
      <Label x={BLOCK_X_L4} y={102} text="an example mix: orange = attention, violet = state-space" size={22} color={DIM} anchor="start" opacity={s.get(scene.hybLbl)} />
      <Label x={SPECK_C.x - 12} y={SPECK_C.y - 60} text="state size limits recall" size={22} color={TROUBLE} opacity={s.get(scene.recallLbl)} />
      <Label x={SPECK_C.x - 12} y={SPECK_C.y - 90} text="recall-heavy tasks:" size={22} color={TROUBLE} opacity={s.get(scene.recallLbl)} />

      {/* the last image */}
      <Label x={BLOCK_X_L4} y={70} text="no free lunch: a price list" size={34} weight={700} anchor="start" opacity={s.get(scene.lunch)} />
      <Label x={BLOCK_X_L4 + BLOCK_W / 2} y={rowY(15) + 14} text="64 GiB at 128k tokens: exact" size={40} weight={700} color="#fff7ee" opacity={s.get(scene.endLbl)} />
      <Label x={SPECK_C.x} y={SPECK_C.y - 60} text="a summary" size={28} color={STATE_LIT} opacity={s.get(scene.endLbl)} />
      <Label x={BLOCK_X_L4} y={70} text="which conversations need the expensive kind?" size={34} weight={700} anchor="start" opacity={s.get(scene.ask)} />
    </g>
  );
}
export const vizScene = () => scene;
