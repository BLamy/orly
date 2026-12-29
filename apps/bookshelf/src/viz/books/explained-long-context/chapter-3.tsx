// Long Context, chapter 3: one row of 40 token blocks with a gold sink at the left. Bars over the blocks are
// attention; a softmax budget underneath always fills to 1. Dropping the sink sprays its 43% over the rest and
// swings the layer output by 99.6% of its length; pinning four blocks keeps it still.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Block,
  CastDefs,
  DANGER,
  DANGER_LIT,
  DIM,
  HAND,
  HAND_LIT,
  HAND_PALE,
  Label,
  SINK,
  SINK_LIT,
  SOFT,
  TILE_LIT,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-long-context-3';

// ── the toy, computed (copied from the book's earlier scene) ───────────────
const T = 40;
const DV = 8;
const g = gaussian(mulberry32(23));
const LOGITS: number[] = Array.from({ length: T }, () => g() * 0.5);
const SINK_L = 3.5;
LOGITS[0] = SINK_L;
const EXPW = LOGITS.map((x) => Math.exp(x));
const Z = EXPW.reduce((a, x) => a + x, 0);
const W_FULL = EXPW.map((x) => x / Z); // W_FULL[0] = 0.435
const unit = (): number[] => {
  const v = Array.from({ length: DV }, () => g());
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
const VALS = Array.from({ length: T }, unit);
const outOf = (w: number[]) => {
  const o = new Array<number>(DV).fill(0);
  w.forEach((wt, t) => VALS[t].forEach((x, i) => (o[i] += wt * x)));
  return o;
};
const OUT_FULL = outOf(W_FULL);
const OUT_EVICT = outOf(EXPW.map((x, i) => (i === 0 ? 0 : x / (Z - EXPW[0]))));
// pinned: the sink and the next three stay; the oldest other token (4) is the one the window drops
const OUT_PIN = outOf(EXPW.map((x, i) => (i === 4 ? 0 : x / (Z - EXPW[4]))));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const OUT_NORM = Math.hypot(...OUT_FULL); // 0.445
const SHIFT = Math.hypot(...OUT_FULL.map((x, i) => x - OUT_EVICT[i])); // 0.443
const plane = (o: number[]) => {
  const along = dot(o, OUT_FULL) / OUT_NORM;
  return { a: along, p: Math.sqrt(Math.max(0, dot(o, o) - along * along)) };
};
const P_EVICT = plane(OUT_EVICT);
const P_PIN = plane(OUT_PIN);
const SHIFT_TXT = `${SHIFT.toFixed(3)} ÷ ${OUT_NORM.toFixed(3)} ≈ 99.6%`; // 0.443 ÷ 0.445

/** softmax over the row with a given sink logit, content offset, and the sink optionally removed */
function weights(sinkL: number, damp: number, gone: number): number[] {
  const e = LOGITS.map((x, i) => (i === 0 ? Math.exp(sinkL) : Math.exp(x - damp)));
  const z = e.reduce((a, x) => a + x, 0) - gone * e[0];
  return e.map((x, i) => (i === 0 ? (x * (1 - gone)) / z : x / z));
}
// schematic shape of the reported pattern: the first token's pull, layer by layer (low in the first two)
const LAYER_SINK = [0, 0.4, 3.0, 3.4, 3.6, 3.3, 3.7, 3.5];
const sinkAt = (layer: number) => {
  const f = Math.max(0, Math.min(7, layer - 1));
  const i = Math.floor(f);
  const j = Math.min(7, i + 1);
  return lerp(LAYER_SINK[i], LAYER_SINK[j], smooth(f - i));
};
const WORDS = ['The', 'Once', '#', 'Hi'];

// ── layout ─────────────────────────────────────────────────────────────────
const X0 = 100;
const PITCH = 27;
const BW = 24;
const BY = 390;
const BH = 50;
const BAR_PX = 560;
const BUD_Y = 458;
const BUD_W = 1077;
const bx = (i: number) => X0 + i * PITCH;

// output vectors
const OX = 300;
const OY = 470;
const VS = 420 / OUT_NORM;
const tipFull = { x: OX + VS * OUT_NORM, y: OY };
const tipEvict = { x: OX + VS * P_EVICT.a, y: OY - VS * P_EVICT.p };
const tipPin = { x: OX + VS * P_PIN.a, y: OY - VS * P_PIN.p };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const rowIn = tl.channel('rowIn', 0);
  const barsIn = tl.channel('barsIn', 0);
  const layer = tl.channel('layer', 1);
  const layerOn = tl.channel('layerOn', 0);
  const word = tl.channel('word', 0);
  const wordOn = tl.channel('wordOn', 0);
  const sketch = tl.channel('sketch', 0);
  const stamp = tl.channel('stamp', 0);
  const halo = tl.channel('halo', 0);
  const budget = tl.channel('budget', 0);
  const damp = tl.channel('damp', 0);
  const left = tl.channel('left', 0);
  const toy = tl.channel('toy', 0);
  const split = tl.channel('split', 0);
  const win = tl.channel('win', 0);
  const drop = tl.channel('drop', 0);
  const spray = tl.channel('spray', 0);
  const back = tl.channel('back', 0);
  const vec = tl.channel('vec', 0);
  const swing = tl.channel('swing', 0);
  const shiftOn = tl.channel('shiftOn', 0);
  const pin = tl.channel('pin', 0);
  const cache = tl.channel('cache', 0);
  const slide = tl.channel('slide', 0);
  const calm = tl.channel('calm', 0);
  const fin = tl.channel('fin', 0);
  const warn = tl.channel('warn', 0);
  const pile = tl.channel('pile', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: attention bars; in the deep layers the first token takes a huge share, whatever it says
  tl.tween(rowIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(sketch, 1, { at: 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(barsIn, 1, { at: voice.on(0, 'attention'), dur: 0.9, ease: ease.enter });
  tl.tween(layerOn, 1, { at: voice.on(0, 'deeper') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(layer, 6, { at: voice.on(0, 'deeper'), dur: 1.8, ease: ease.move });
  tl.tween(wordOn, 1, { at: voice.on(0, 'very'), dur: 0.4, ease: ease.enter });
  tl.tween(word, 3, { at: voice.on(0, 'whatever'), dur: 1.4, ease: ease.linear });

  // line 1: layer by layer; a schematic; the sink
  tl.tween(layer, 1, { at: voice.on(1, 'measured'), dur: 0.6, ease: ease.move });
  tl.tween(layer, 8, { at: voice.on(1, 'layer'), dur: 2.6, ease: ease.linear });
  tl.tween(stamp, 1, { at: voice.on(1, 'schematic') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(halo, 1, { at: voice.on(1, 'first') - 0.1, dur: 0.8, ease: ease.enter });

  // line 2: softmax is a budget of 1; when nothing deserves attention the sink takes the rest
  tl.tween(stamp, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(wordOn, 0, { at: voice.on(2, 'Because'), dur: 0.4, ease: ease.move });
  tl.tween(budget, 1, { at: voice.on(2, 'budget') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(damp, 0.5, { at: voice.on(2, 'deserves') - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(left, 1, { at: voice.on(2, 'parks') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3: the toy: 40 tokens, sink logit 3.5, 43% of the budget
  tl.tween(left, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(layerOn, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(damp, 0, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(toy, 1, { at: voice.on(3, 'forty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(3, 'forty#2') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4: a sliding window drops the sink; its mass sprays over 39 tokens
  tl.tween(win, 1, { at: voice.on(4, 'sliding') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(drop, 1, { at: voice.on(4, 'drops#2') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(split, 0, { at: voice.on(4, 'drops#2') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(spray, 1, { at: voice.on(4, 'spray') - 0.1, dur: 1.6, ease: ease.move });

  // line 5: the row steps back; the layer output swings by 99.6% of its length
  tl.tween(win, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(back, 1, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(vec, 1, { at: voice.on(5, 'layer') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(swing, 1, { at: voice.on(5, 'swings') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(shiftOn, 1, { at: voice.on(5, 'ninety') - 0.2, dur: 0.7, ease: ease.draw });

  // line 6: pin four tokens; slide the window over the rest; the output barely moves
  tl.tween(shiftOn, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(pin, 1, { at: voice.on(6, 'four') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cache, 1, { at: voice.on(6, 'cache') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slide, 1, { at: voice.on(6, 'slide') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(calm, 1, { at: voice.on(6, 'keeps') - 0.1, dur: 1.4, ease: ease.move });

  // line 7: one gold block, a warning label, a pile of mass
  tl.tween(fin, 1, { at: voice.at(7), dur: 1.3, ease: ease.move });
  tl.tween(warn, 1, { at: voice.on(7, 'warning') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(pile, 1, { at: voice.on(7, 'mass') - 0.3, dur: 1.6, ease: ease.move });

  return {
    tl, life, rowIn, barsIn, layer, layerOn, word, wordOn, sketch, stamp, halo, budget, damp, left, toy, split, win,
    drop, spray, back, vec, swing, shiftOn, pin, cache, slide, calm, fin, warn, pile,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const rowIn = s.get(scene.rowIn);
  const barsIn = s.get(scene.barsIn);
  const layer = s.get(scene.layer);
  const layerOn = s.get(scene.layerOn);
  const word = s.get(scene.word);
  const wordOn = s.get(scene.wordOn);
  const sketch = s.get(scene.sketch);
  const stamp = s.get(scene.stamp);
  const halo = s.get(scene.halo);
  const budget = s.get(scene.budget);
  const damp = s.get(scene.damp);
  const left = s.get(scene.left);
  const toy = s.get(scene.toy);
  const split = s.get(scene.split);
  const win = s.get(scene.win);
  const drop = s.get(scene.drop);
  const spray = s.get(scene.spray);
  const back = s.get(scene.back);
  const vec = s.get(scene.vec);
  const swing = s.get(scene.swing);
  const shiftOn = s.get(scene.shiftOn);
  const pin = s.get(scene.pin);
  const cache = s.get(scene.cache);
  const slide = s.get(scene.slide);
  const calm = s.get(scene.calm);
  const fin = s.get(scene.fin);
  const warn = s.get(scene.warn);
  const pile = s.get(scene.pile);
  const time = life * voice.duration;

  // which logits: the schematic layers before the toy, the toy after; pinning brings the sink back
  const sinkL = sinkAt(layer);
  const gone = smooth(spray) * (1 - smooth(pin));
  const w = weights(sinkL, damp, gone);
  const sinkDrop = smooth(drop) * (1 - smooth(pin));
  const bk = smooth(back);
  const fn = smooth(fin);
  // the whole row steps back to the top in lines 5-6
  const k = lerp(1, 0.6, bk);
  const tx = lerp(0, 640 - 0.6 * 640, bk);
  const ty = lerp(0, 230 - 0.6 * BY, bk);
  const rowOp = rowIn * (1 - fn);

  const pinned = (i: number) => i < 4 && pin > 0.001;
  const pinU = smooth(pin);
  // in line 6 the window drops token 4, the oldest of the rest
  const slideU = smooth(slide);

  // the spray particles
  const sprayOn = spray > 0.001 && spray < 0.999;
  const sinkTop = BY - 8 - W_FULL[0] * BAR_PX;

  // budget segments
  let acc = 0;
  const seg = w.map((wv) => {
    const x = acc;
    acc += wv;
    return { x, wv };
  });
  const freedRed = sinkDrop > 0.4 && gone < 0.999;

  // output vectors
  const sw = smooth(swing);
  const cu = smooth(calm);
  const redTip = {
    x: lerp(lerp(tipFull.x, tipEvict.x, sw), tipPin.x, cu),
    y: lerp(lerp(tipFull.y, tipEvict.y, sw), tipPin.y, cu),
  };
  const vecOp = clamp01(vec * 2) * (1 - fn);

  return (
    <g>
      <CastDefs id={ID} />

      {rowOp > 0.001 && (
        <g opacity={rowOp} transform={`translate(${tx} ${ty}) scale(${k})`}>
          {/* window frame (line 4) */}
          {win > 0.001 && (
            <g opacity={win}>
              <rect
                x={lerp(X0 - 10, X0 + PITCH - 6, smooth(drop))}
                y={118}
                width={lerp(BUD_W + 20, BUD_W + 16 - PITCH, smooth(drop))}
                height={BY + BH + 12 - 118}
                rx={16}
                fill="none"
                stroke={SOFT}
                strokeWidth={3}
                strokeDasharray="14 10"
              />
              <Label x={640} y={104} text="sliding window: drops the oldest first" size={28} color={SOFT} />
            </g>
          )}
          {/* window over the rest (line 6) */}
          {pin > 0.001 && (
            <g opacity={pinU * (1 - fn)}>
              <rect
                x={lerp(bx(4) - 6, bx(5) - 6, slideU)}
                y={BY - 70}
                width={bx(39) + BW + 6 - lerp(bx(4) - 6, bx(5) - 6, slideU)}
                height={BH + 80}
                rx={14}
                fill="none"
                stroke={SOFT}
                strokeWidth={3}
                strokeDasharray="14 10"
              />
            </g>
          )}
          {/* blocks and their attention bars */}
          {Array.from({ length: T }, (_, i) => {
            const isSink = i === 0;
            const fall = isSink ? sinkDrop : 0;
            const dropped4 = i === 4 ? slideU : 0;
            const x = bx(i);
            const y = BY + fall * 140;
            const op = (isSink ? 1 - fall : 1) * (1 - dropped4 * 0.85) * stag(rowIn, i, T, 8);
            if (op <= 0.001) return null;
            const h = w[i] * BAR_PX * barsIn * (1 - dropped4);
            const gold = isSink || (pinned(i) && pinU > 0.5);
            const barFill = isSink ? `url(#${ID}-gold)` : pinned(i) ? mix(HAND_LIT, SINK, pinU) : HAND_LIT;
            return (
              <g key={i} opacity={op} transform={isSink && fall > 0 ? `rotate(${fall * 24} ${x + BW / 2} ${y + BH / 2})` : undefined}>
                {h > 0.3 && <rect x={x + 2} y={y - 8 - h} width={BW - 4} height={h} rx={3} fill={barFill} opacity={isSink ? 1 : 0.9} />}
                <Block id={ID} x={x} y={y} w={BW} h={BH} gold={gold} red={isSink && fall > 0.3} />
                {pinned(i) && (
                  <g opacity={pinU}>
                    <circle cx={x + BW / 2} cy={y + BH + 16} r={6} fill={SINK_LIT} />
                    <line x1={x + BW / 2} y1={y + BH + 16} x2={x + BW / 2} y2={y + BH + 4} stroke={SINK_LIT} strokeWidth={2.5} />
                  </g>
                )}
              </g>
            );
          })}
          {/* the sink's halo and name */}
          {halo > 0.001 && sinkDrop < 0.999 && (
            <g opacity={halo * (1 - sinkDrop)}>
              <circle cx={bx(0) + BW / 2} cy={BY + 4} r={70} fill={`url(#${ID}-goldglow)`} opacity={0.7 + 0.2 * Math.sin(time * 2)} />
              <Label x={bx(0) + BW + 14} y={BY - 18 - w[0] * BAR_PX * 0.5} text="sink" size={34} color={SINK_LIT} anchor="start" />
            </g>
          )}
          {/* the first token's word changes; its bar stays tall */}
          {wordOn > 0.001 && (
            <g opacity={wordOn}>
              <Label x={bx(0) - 4} y={BY + BH + 40} text={`“${WORDS[Math.min(3, Math.floor(word + 0.0001))]}”`} size={30} color={SINK_LIT} anchor="start" family={mono} />
              <Label x={bx(0) + 130} y={BY + BH + 40} text="the first token, whatever it says" size={24} color={DIM} anchor="start" weight={500} opacity={clamp01(word)} />
            </g>
          )}
          {/* freed mass spraying */}
          {sprayOn &&
            Array.from({ length: T - 1 }, (_, j) => {
              const i = j + 1;
              const u = smooth(stag(spray, j, T - 1, 18));
              if (u <= 0.001 || u >= 0.999) return null;
              const x0 = bx(0) + BW / 2;
              const y0 = sinkTop;
              const x1 = bx(i) + BW / 2;
              const y1 = BY - 8 - w[i] * BAR_PX;
              const x = lerp(x0, x1, u);
              const y = lerp(y0, y1, u) - Math.sin(Math.PI * u) * (60 + 140 * (i / T));
              return <circle key={i} cx={x} cy={y} r={5} fill={mix(SINK, HAND_PALE, u)} />;
            })}
          {/* the budget */}
          {budget > 0.001 && (
            <g opacity={clamp01(budget * 2) * (1 - bk)}>
              {seg.map((sg, i) => {
                const u = smooth(stag(budget, i, T, 6));
                const wv = sg.wv * u;
                if (wv * BUD_W < 0.3) return null;
                const isFreed = i === 0 && freedRed;
                const fill = isFreed ? DANGER : i === 0 ? `url(#${ID}-gold)` : i % 2 ? HAND : HAND_LIT;
                return <rect key={i} x={X0 + sg.x * BUD_W} y={BUD_Y} width={Math.max(0.5, wv * BUD_W - 1)} height={44} rx={4} fill={fill} opacity={i === 0 ? 1 : 0.85} />;
              })}
              <rect x={X0 - 2} y={BUD_Y - 2} width={BUD_W + 4} height={48} rx={6} fill="none" stroke={SOFT} strokeOpacity={0.45} strokeWidth={1.5} />
              <Label x={X0 + BUD_W + 12} y={BUD_Y + 34} text="1" size={34} color={SOFT} anchor="start" family={mono} weight={700} />
              <Label x={X0 + BUD_W - 16} y={BUD_Y + 31} text="softmax budget: adds up to 1" size={24} color={SOFT} anchor="end" opacity={clamp01(budget * 2) * (1 - toy) * (1 - left)} />
              {left > 0.001 && (
                <text x={X0 + 16} y={BUD_Y + 30} fontSize={24} fontWeight={800} fill="#2a2208" opacity={left}>
                  the leftover goes to the sink
                </text>
              )}
              {split > 0.001 && (
                <text x={X0 + 16} y={BUD_Y + 32} fontSize={28} fontWeight={800} fontFamily={mono} fill="#2a2208" opacity={split}>
                  sink 43%
                </text>
              )}
              <Label x={X0 + BUD_W - 16} y={BUD_Y + 31} text="the other 39 tokens: 57%" size={26} color={SOFT} anchor="end" weight={700} opacity={split} />
              <Label x={X0 + BUD_W - 16} y={BUD_Y + 31} text="39 tokens now share all of it" size={26} color={SOFT} anchor="end" weight={700} opacity={smooth(spray)} />
              <Label x={X0 + 16} y={BUD_Y + 31} text="freed: 43%" size={26} color={SOFT} anchor="start" weight={700} opacity={clamp01(sinkDrop * 2 - 0.8) * (1 - smooth(spray))} />
            </g>
          )}
        </g>
      )}

      {/* names that stay in screen space */}
      <Label x={1180} y={70} text={`layer ${Math.round(layer)} of 8`} size={28} color={SOFT} anchor="end" family={mono} opacity={layerOn * rowOp} />
      <Label x={160} y={70} text="attention each token gets" size={28} color={HAND_PALE} anchor="start" opacity={barsIn * rowOp * (1 - bk) * (1 - toy)} />
      <Label x={160} y={70} text="a made-up toy: 40 tokens" size={28} color={HAND_PALE} anchor="start" opacity={toy * rowOp * (1 - win) * (1 - bk)} />
      <Label x={640} y={200} text="a sketch, not data" size={24} color={DIM} weight={500} opacity={sketch * (1 - toy) * rowOp * (1 - stamp)} />
      {stamp > 0.001 && (
        <g opacity={clamp01(stamp)} transform={`translate(680 190) rotate(-4) scale(${lerp(1.5, 1, clamp01(stamp))})`}>
          <rect x={-250} y={-34} width={500} height={56} rx={10} fill="none" stroke={SOFT} strokeWidth={3} />
          <text x={0} y={4} textAnchor="middle" fontSize={28} fontWeight={700} fontFamily="var(--font-ui, Inter, system-ui, sans-serif)" fill={SOFT}>
            schematic: redrawn shape, not data
          </text>
        </g>
      )}
      <Label x={640} y={200} text="toy: its 43% sprays over 39 tokens" size={28} color={SINK_LIT} opacity={smooth(spray) * (1 - bk)} />

      {/* output vectors (lines 5-6) */}
      {vecOp > 0.001 && (
        <g opacity={vecOp}>
          <Label x={OX - 22} y={OY + 9} text="toy layer output" size={26} color={DIM} anchor="end" weight={500} />
          <circle cx={OX} cy={OY} r={7} fill={SOFT} />
          <line x1={OX} y1={OY} x2={lerp(OX, tipFull.x - 14, smooth(vec))} y2={OY} stroke={DIM} strokeWidth={9} strokeLinecap="round" />
          <path d={`M${tipFull.x},${OY}l-24,-13v26z`} fill={DIM} opacity={clamp01(vec * 3 - 2)} />
          <Label x={tipFull.x + 16} y={OY + 10} text="with sink" size={28} color={DIM} anchor="start" />
          {swing > 0.001 && (
            <g>
              {(() => {
                const ang = Math.atan2(redTip.y - OY, redTip.x - OX);
                const len = Math.hypot(redTip.x - OX, redTip.y - OY);
                const ex = OX + Math.cos(ang) * (len - 14);
                const ey = OY + Math.sin(ang) * (len - 14);
                const col = mix(DANGER_LIT, SINK_LIT, cu);
                return (
                  <g opacity={clamp01(swing * 3)}>
                    <line x1={OX} y1={OY} x2={ex} y2={ey} stroke={col} strokeWidth={7} strokeLinecap="round" />
                    <path
                      d={`M${redTip.x},${redTip.y}l${-24 * Math.cos(ang) + 13 * Math.sin(ang)},${-24 * Math.sin(ang) - 13 * Math.cos(ang)}l${-26 * Math.sin(ang)},${26 * Math.cos(ang)}z`}
                      fill={col}
                    />
                    <Label x={redTip.x + (cu > 0.5 ? 10 : -14)} y={redTip.y + (cu > 0.5 ? -24 : -16)} text={cu > 0.5 ? 'pinned' : 'without sink'} size={28} color={col} anchor={cu > 0.5 ? 'middle' : 'end'} opacity={cu > 0.001 && cu < 0.999 ? Math.abs(cu - 0.5) * 2 : 1} />
                  </g>
                );
              })()}
            </g>
          )}
          {shiftOn > 0.001 && (
            <g opacity={shiftOn}>
              <line
                x1={tipFull.x}
                y1={OY}
                x2={lerp(tipFull.x, tipEvict.x, smooth(shiftOn))}
                y2={lerp(OY, tipEvict.y, smooth(shiftOn))}
                stroke={SOFT}
                strokeWidth={3}
                strokeDasharray="10 8"
              />
              <Label x={(tipFull.x + tipEvict.x) / 2 + 16} y={(OY + tipEvict.y) / 2 - 12} text={SHIFT.toFixed(3)} size={26} color={SOFT} anchor="start" family={mono} />
              <Label x={(OX + tipFull.x) / 2} y={OY + 40} text={OUT_NORM.toFixed(3)} size={26} color={DIM} family={mono} />
              <Label x={690} y={330} text="its tip moved 99.6% of its length" size={30} color={SOFT} anchor="start" />
              <Label x={690} y={370} text={`${SHIFT_TXT}, toy numbers`} size={24} color={DIM} anchor="start" family={mono} />
            </g>
          )}
        </g>
      )}
      {pin > 0.001 && fn < 0.999 && (
        <g opacity={pinU * (1 - fn)}>
          <Label x={100} y={62} text="pin 4 tokens, slide the rest" size={30} color={SINK_LIT} anchor="start" />
          <Label x={1180} y={62} text="cache = stored keys and values" size={26} color={DIM} anchor="end" weight={500} opacity={cache} />
          <Label x={900} y={360} text="4 pinned + 1020 recent" size={32} color={SINK_LIT} anchor="middle" family={mono} weight={700} opacity={calm} />
          <Label x={900} y={398} text="the real setting" size={24} color={DIM} anchor="middle" weight={500} opacity={calm} />
        </g>
      )}

      {/* line 7: one gold block with a warning label and a pile of mass */}
      {fn > 0.001 && (
        <g opacity={fn}>
          {(() => {
            // the first pinned block grows into the centre
            const from = { x: tx + k * bx(0), y: ty + k * BY, w: k * BW, h: k * BH };
            const x = lerp(from.x, 560, fn);
            const y = lerp(from.y, 300, fn);
            const bw = lerp(from.w, 160, fn);
            const bh = lerp(from.h, 120, fn);
            const pu = smooth(pile);
            return (
              <g>
                <circle cx={x + bw / 2} cy={y + bh / 2} r={190} fill={`url(#${ID}-goldglow)`} opacity={0.45 + 0.1 * Math.sin(time * 1.6)} />
                {Array.from({ length: 36 }, (_, i) => {
                  // a mound of mass on top of the block
                  const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);
                  const inRow = i - (row * (row + 1)) / 2;
                  const perRow = row + 1;
                  const level = 7 - row;
                  const px = x + bw / 2 + (inRow - (perRow - 1) / 2) * 20;
                  const py = y - 12 - level * 17;
                  const u = clamp01(pu * 1.6 - (i / 36) * 0.6);
                  if (u <= 0.001 || level < 0) return null;
                  return <circle key={i} cx={px} cy={lerp(py - 120, py, smooth(u))} r={8} fill={SINK_LIT} opacity={smooth(u) * 0.9} />;
                })}
                <Label x={x + bw / 2} y={y - 168} text="the attention it absorbs" size={26} color={SINK_LIT} opacity={clamp01(pu * 2 - 1)} />
                <path d={`M${x},${y}l${bw * 0.22 * fn},${-bh * 0.28 * fn}h${bw}l${-bw * 0.22 * fn},${bh * 0.28 * fn}z`} fill={SINK_LIT} />
                <path d={`M${x + bw},${y}l${bw * 0.22 * fn},${-bh * 0.28 * fn}v${bh}l${-bw * 0.22 * fn},${bh * 0.28 * fn}z`} fill="#8a6f16" />
                <Block id={ID} x={x} y={y} w={bw} h={bh} gold />
                {warn > 0.001 && (
                  <g opacity={clamp01(warn)} transform={`translate(${x + bw + 30} ${y + bh / 2}) rotate(-2) scale(${lerp(1.3, 1, clamp01(warn))})`}>
                    <rect x={0} y={-52} width={400} height={104} rx={8} fill={SINK_LIT} />
                    <text x={22} y={-10} fontSize={28} fontWeight={800} fill="#2a2208" fontFamily="var(--font-ui, Inter, system-ui, sans-serif)">
                      some entries matter for
                    </text>
                    <text x={22} y={32} fontSize={28} fontWeight={800} fill="#2a2208" fontFamily="var(--font-ui, Inter, system-ui, sans-serif)">
                      the mass they absorb
                    </text>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}
      {/* keep the stage alive: tiny drift on the newest token */}
      <circle cx={tx + k * (bx(39) + BW / 2)} cy={ty + k * (BY + BH + 10) + 3 * Math.sin(time * 2)} r={3} fill={TILE_LIT} opacity={rowOp * 0.8} />
    </g>
  );
}
export const vizScene = () => scene;
