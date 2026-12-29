// A Million Tokens Deep, chapter 2: a column of layers with the residual stream rising through it as one blended
// ribbon; the ribbon breaks into one teal chip per layer that a learned query weighs and mixes; keeping all 93 outputs
// fills a memory tube, blocks of 12 collapse it to 9 sources; and depth ends up looking back the way time does.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER_LIT,
  AMBER_TEXT,
  CHIP,
  CHIP_LIT,
  CastDefs,
  Check,
  Chip,
  DIM,
  Example,
  GREEN,
  INK,
  RED,
  RED_TEXT,
  SOFT,
  Slab,
  Strike,
  TOKEN,
  Token,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  qbez,
  qpartial,
  rgba,
  span,
  stag,
  win,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const UID = 'kimi-k3-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tResidual = voice.on(0, 'residual stream');
const tCarries = voice.on(0, 'carries');
const tOne = voice.on(0, 'one accumulated');
const tRiseEnd = voice.after(0, 'layer to layer') - 0.2;

const t1 = voice.at(1);
const tDepth = voice.on(1, 'depth');
const tOld = voice.on(1, 'old detail');
const tMerge = voice.on(1, 'every later merge');

const t2 = voice.at(2);
const tOutputs = voice.on(2, 'earlier layer outputs');
const tKeys = voice.on(2, 'keys');
const tValues = voice.on(2, 'values');
const tFlatten = voice.on(2, 'flattening');

const t3 = voice.at(3);
const tQuery = voice.on(3, 'learned query');
const tSoft = voice.on(3, 'soft weight');
const tMixes = voice.on(3, 'mixes');

const t4 = voice.at(4);
const tAfford = voice.on(4, 'affordable');
const tKeeping = voice.on(4, 'keeping every layer');
const tMemory4 = voice.on(4, 'costs memory');
const tPipeline = voice.on(4, 'pipeline');

const t5 = voice.at(5);
const tGroups = voice.on(5, 'groups');
const tBlocks5 = voice.on(5, 'blocks');
const tPartial = voice.on(5, 'partial sums');
const tSummary = voice.on(5, 'one summary');

const t6 = voice.at(6);
const tTwelve = voice.on(6, 'twelve');
const tShorter = voice.on(6, 'shorter');
const tLastOne = voice.after(6, 'last one');
const tRecover6 = voice.on(6, 'recover most');
const tEmbedding = voice.on(6, 'embedding');
const tSource = voice.on(6, 'extra source');

const t7 = voice.at(7);
const tShrinks = voice.on(7, 'shrinks');
const tEveryBlock = voice.on(7, 'every block');
const tReaches = voice.on(7, 'each layer still reaches');
const tThrough = voice.on(7, 'through block summaries');
const tRecover7 = voice.on(7, 'recover most');

const t8 = voice.at(8);
const tMoves = voice.on(8, 'moves information');
const tTime = voice.on(8, 'across time');
const tRetrieve = voice.on(8, 'retrieve');
const tWeight = voice.on(8, 'weight');
const tCombine = voice.on(8, 'combine');

// ── the sketch column: six layers ──────────────────────────────────────────
const LX = 100;
const LW = 290;
const LD = 30;
const LSK = 36;
const layerY = (k: number) => 470 - (k - 1) * 74; // k = 1..6, top face back edge
const RIB_X = LX + LSK / 2 + LW / 2 - 14; // ribbon centre
const RIB_W = 30;
const RIB_BOT = 522;
const RIB_TOP = 92;
const LAYER_COL = ['#5fd9c9', '#6aa8f0', '#ffd23f', '#4cc3a0', '#7fb0ff', '#58c4dd'];
// what the ribbon carries above layer k: each layer merges 40 % of its colour into the blend
const BLEND: string[] = [];
{
  let c = TOKEN;
  for (let k = 0; k < 6; k++) {
    c = mix(c, LAYER_COL[k], 0.4);
    BLEND.push(c);
  }
}
const CHIP_X = 560;
const chipY = (k: number) => layerY(k) + LD / 2;
// made-up weights for layers 1..5: they add up to 1
const WEIGHTS = [0.03, 0.07, 0.5, 0.15, 0.25];
const WEIGHT_TXT = ['0.03', '0.07', '0.50', '0.15', '0.25'];

// ── the memory tube: 93 layer outputs ──────────────────────────────────────
const TUBE = { x: 790, w: 60, top: 100, bot: 460 };
const PITCH = (TUBE.bot - TUBE.top) / 93;
const blockOf = (i: number) => Math.floor(i / 12); // 0..7, the last holds 9
const BLOCKS = Array.from({ length: 8 }, (_, b) => ({ from: b * 12, to: Math.min(93, b * 12 + 12) }));
const SUM_X = 690;
const blockMid = (b: number) => TUBE.bot - ((BLOCKS[b].from + BLOCKS[b].to) / 2) * PITCH;
const EMB_Y = TUBE.bot + 32;
const pipeGroup = (i: number) => (i < 24 ? 0 : i < 47 ? 1 : i < 70 ? 2 : 3);

// ── time: a row of tokens ──────────────────────────────────────────────────
const TOKX = (i: number) => 840 + i * 64;
const TOKY = 360;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** curves from the receiving chip back to each earlier one, bulging left of the chip column */
function fanCurve(k: number): [P, P, P] {
  const A: P = [CHIP_X - 34, chipY(6)];
  const B: P = [CHIP_X - 34, chipY(k)];
  const bulge = 26 + (6 - k) * 14;
  return [A, [CHIP_X - 34 - bulge, (A[1] + B[1]) / 2], B];
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // ═══ the layer column (always there) ═════════════════════════════════════
  const colIn = win(T, 0, 0.6);
  const slabs: ReactElement[] = [];
  for (let k = 1; k <= 6; k++) {
    const y = layerY(k);
    const appear = win(T, (k - 1) * 0.07, 0.5);
    const drop = blip(T, tCarries + ((k - 0.5) / 6) * (tRiseEnd - tCarries), 0.6);
    slabs.push(
      <g key={`L${k}`} opacity={appear}>
        <Slab x={LX} y={y} w={LW} d={LD} h={14} skew={LSK} top={`url(#${UID}-slab)`} edge="#2c3d5a" stroke={mix('#4a5d7c', LAYER_COL[k - 1], 0.6 + 0.4 * drop)} />
        <Txt x={LX - 14} y={y + LD / 2} size={24} anchor="end" color={k === 3 && T > tOld && T < t2 ? '#ffd23f' : DIM} weight={600} opacity={1 - win(T, t2 + 1, 0.6, ease.move)}>
          {k}
        </Txt>
      </g>,
    );
  }
  out.push(
    <g key="col" opacity={colIn}>
      {slabs}
    </g>,
  );
  out.push(
    <Example key="sk" x={LX + 130} y={58} opacity={colIn * (1 - win(T, tTime - 0.4, 0.5, ease.move))}>
      a sketch: 6 of the 93 layers
    </Example>,
  );

  // ═══ L0–L1 the ribbon ═════════════════════════════════════════════════════
  const breakU = win(T, t2, 1.0, ease.move);
  if (T < t2 + 8) {
    const rise = win(T, tCarries - 0.6, tRiseEnd - tCarries + 0.6, ease.linear);
    const topY = lerp(RIB_BOT, RIB_TOP, rise);
    const segs: ReactElement[] = [];
    // segment below layer 1 = the embedding coming in
    const bounds = [RIB_BOT, ...Array.from({ length: 6 }, (_, k) => layerY(k + 1) + LD / 2), RIB_TOP];
    for (let k = 0; k < 7; k++) {
      const y0 = bounds[k];
      const y1 = Math.max(bounds[k + 1], topY);
      if (y1 >= y0) continue;
      const col = k === 0 ? TOKEN : BLEND[k - 1];
      // L2: segments above layers 1..5 leave as chips; what stays is a ghost outline
      const leaving = k >= 1 && k <= 5 ? breakU : win(T, t2, 0.6);
      segs.push(<rect key={`r${k}`} x={RIB_X - RIB_W / 2} y={y1} width={RIB_W} height={y0 - y1} fill={col} opacity={0.92 * (1 - leaving)} />);
    }
    const ghost = win(T, t2 + 0.6, 0.4) * (1 - win(T, tFlatten + 1.6, 0.5, ease.move));
    out.push(
      <g key="rib">
        {rise > 0 && breakU < 1 && <rect x={RIB_X - RIB_W / 2 - 10} y={topY} width={RIB_W + 20} height={RIB_BOT - topY} rx={20} fill={rgba(CHIP_LIT, 0.1)} opacity={1 - breakU} />}
        {segs}
        {ghost > 0 && (
          <g opacity={ghost}>
            <rect x={RIB_X - RIB_W / 2} y={RIB_TOP} width={RIB_W} height={RIB_BOT - RIB_TOP} rx={6} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 7" />
            <Strike x1={RIB_X - 60} y1={RIB_BOT - 40} x2={RIB_X + 60} y2={RIB_TOP + 40} u={win(T, tFlatten, 0.6, ease.draw)} width={6} />
          </g>
        )}
      </g>,
    );
    // L0 labels
    const l0 = 1 - win(T, t1, 0.5, ease.move);
    out.push(
      <g key="l0" opacity={l0}>
        <Txt x={452} y={300} size={30} anchor="start" color={INK} opacity={win(T, tResidual, 0.5)}>
          residual stream = running total
        </Txt>
        <Txt x={452} y={350} size={30} anchor="start" color={CHIP_LIT} weight={700} opacity={win(T, tOne, 0.5)}>
          one stream
        </Txt>
        {/* an arrow from the label to the ribbon */}
        <line x1={442} y1={325} x2={RIB_X + RIB_W / 2 + 14} y2={325} stroke={SOFT} strokeWidth={2} opacity={win(T, tResidual, 0.5)} />
      </g>,
    );
    // L1: layer 3's detail rides up and fades at every merge
    if (T >= tOld - 0.2 && T < t2 + 0.8) {
      const u = win(T, tOld + 0.3, tMerge + 0.9 - tOld, ease.linear);
      const y = lerp(chipY(3) - 4, RIB_TOP + 8, u);
      const merges = [4, 5, 6].filter((k) => y < chipY(k)).length;
      const strength = Math.pow(0.6, merges);
      const o = win(T, tOld, 0.4) * (1 - win(T, t2, 0.6, ease.move));
      out.push(
        <g key="detail" opacity={o}>
          <rect x={RIB_X - RIB_W / 2 - 3} y={y - 16} width={RIB_W + 6} height={32} rx={8} fill="#ffd23f" opacity={strength} />
          <rect x={RIB_X - RIB_W / 2 - 9} y={y - 22} width={RIB_W + 18} height={44} rx={12} fill="none" stroke="#ffd23f" strokeWidth={2} opacity={0.35 + 0.65 * strength} />
          <Txt x={452} y={chipY(3)} size={28} anchor="start" color="#ffd23f" weight={700} opacity={win(T, tOld, 0.4)}>
            layer 3&apos;s detail
          </Txt>
          <Txt x={452} y={chipY(6) - 2} size={28} anchor="start" color={SOFT} opacity={win(T, tMerge, 0.4)}>
            fades at every merge
          </Txt>
        </g>,
      );
    }
    // L1: the same thing turned sideways, a tape of tokens with one state passing along
    if (T >= tDepth - 0.1 && T < t2 + 0.8) {
      const o = win(T, tDepth, 0.5) * (1 - win(T, t2, 0.6, ease.move));
      const hop = clamp01((T - tDepth - 0.3) / 3.6) * 5;
      const hi = Math.min(5, Math.floor(hop));
      const hf = hop >= 5 ? 0 : ease.move(hop - hi);
      const sxp = 790 + (hi + hf) * 74;
      out.push(
        <g key="rnn" opacity={o}>
          {Array.from({ length: 6 }, (_, i) => (
            <Token key={i} uid={UID} x={790 + i * 74} y={190} size={34} color={i < hi + hf ? mix(TOKEN, AMBER_LIT, 0.4) : undefined} />
          ))}
          <circle cx={sxp} cy={262 - 12 * Math.sin(Math.PI * hf)} r={28} fill={`url(#${UID}-s)`} />
          <text x={sxp} y={264 - 12 * Math.sin(Math.PI * hf)} fontSize={28} fontWeight={800} fill="#2a1a00" textAnchor="middle" dominantBaseline="middle" fontStyle="italic">
            S
          </text>
          <Txt x={975} y={336} size={28} color={INK}>
            depth ≈ a recurrence over layers
          </Txt>
        </g>,
      );
    }
  }

  // ═══ L2–L4 the chips, the query, the weights ══════════════════════════════
  if (T >= t2) {
    const o8 = 1; // chips stay to the end
    const chips: ReactElement[] = [];
    for (let k = 1; k <= 5; k++) {
      const u = stag(breakU, k - 1, 5, 2);
      const x = lerp(RIB_X, CHIP_X, ease.move(u));
      const y = lerp(chipY(k) - 30, chipY(k), ease.move(u));
      const glowW = blip(T, tRetrieve + 0.1 * k, 0.8) + blip(T, tReaches + 0.12 * k, 0.8) * 0;
      chips.push(
        <Chip key={`ch${k}`} uid={UID} x={x} y={y} w={lerp(RIB_W, 64, u)} h={28} glow={glowW} opacity={o8}>
          <text x={x} y={y + 1} fontSize={20} fontWeight={800} fill="#062521" textAnchor="middle" dominantBaseline="middle" opacity={u}>
            {`L${k}`}
          </text>
        </Chip>,
      );
      if (k === 3) chips.push(<circle key="gold" cx={x + 24} cy={y - 8} r={5} fill="#ffd23f" opacity={u} />);
      // key / value tabs
      const kv = win(T, tKeys + (k - 1) * 0.05, 0.35);
      const vv = win(T, tValues + (k - 1) * 0.05, 0.35);
      const kvOut = 1 - win(T, t3, 0.6, ease.move);
      if (kv > 0 && kvOut > 0)
        chips.push(
          <g key={`kv${k}`} opacity={kvOut}>
            <rect x={CHIP_X + 38} y={chipY(k) - 13} width={26} height={26} rx={6} fill="none" stroke={SOFT} strokeWidth={2} opacity={kv} />
            <rect x={CHIP_X + 68} y={chipY(k) - 13} width={26} height={26} rx={6} fill={TOKEN} opacity={vv} />
            <text y={chipY(k) + 1} fontSize={20} fontWeight={700} dominantBaseline="middle" fontStyle="italic" textAnchor="middle">
              <tspan x={CHIP_X + 51} fill={SOFT} fillOpacity={kv}>
                k
              </tspan>
              <tspan x={CHIP_X + 81} fill="#2a2416" fillOpacity={vv}>
                v
              </tspan>
            </text>
          </g>,
        );
    }
    out.push(<g key="chips">{chips}</g>);

    // L2 labels
    const l2 = 1 - win(T, t3, 0.5, ease.move);
    out.push(
      <g key="l2" opacity={l2}>
        <Txt x={CHIP_X + 110} y={chipY(5)} size={28} anchor="start" color={CHIP_LIT} weight={700} opacity={win(T, tOutputs, 0.5)}>
          one chip per layer
        </Txt>
        <Txt x={CHIP_X + 110} y={chipY(4)} size={28} anchor="start" color={SOFT} opacity={win(T, tKeys, 0.4)}>
          key = what to match
        </Txt>
        <Txt x={CHIP_X + 110} y={chipY(3)} size={28} anchor="start" color={TOKEN} opacity={win(T, tValues, 0.4)}>
          value = what to take
        </Txt>
      </g>,
    );

    // L3: the query at layer 6, the weights, the mix
    const qIn = win(T, tQuery, 0.5, ease.pop);
    const fanIn = win(T, tSoft, 1.4, ease.linear);
    const mixU = win(T, tMixes, 1.1, ease.move);
    const newChip = win(T, tMixes + 0.9, 0.4, ease.pop);
    const weightsOut = win(T, t4, 0.6, ease.move);
    const green = win(T, tAfford, 0.5);
    // L5–L7 the fan moves to the block summaries; L8 it comes back for "retrieve, weight, combine"
    const fanGone = win(T, tKeeping, 0.6, ease.move) * (1 - win(T, tRetrieve - 0.2, 0.3));
    const l8Weight = win(T, tWeight, 0.5);
    const l8Mix = win(T, tCombine, 0.9, ease.move);
    if (qIn > 0) {
      const curves: ReactElement[] = [];
      for (let k = 1; k <= 5; k++) {
        const [A, Cc, B] = fanCurve(k);
        const w = WEIGHTS[k - 1];
        const show = stag(fanIn, k - 1, 5, 1.5);
        const inL8 = T >= tRetrieve - 0.2;
        const draw = inL8 ? win(T, tRetrieve + (k - 1) * 0.06, 0.6, ease.draw) : show;
        if (draw <= 0) continue;
        const width = inL8 ? lerp(3, 2 + 18 * w, l8Weight) : lerp(2, 2 + 18 * w, show) * (1 - fanGone);
        const col = inL8 ? CHIP_LIT : mix(CHIP_LIT, GREEN, green);
        curves.push(
          <path key={`f${k}`} d={qpartial(A, Cc, B, draw)} fill="none" stroke={col} strokeWidth={width} strokeLinecap="round" opacity={(inL8 ? 0.85 : 0.75) * (1 - fanGone)} />,
        );
        // the mix: value flows from each chip back up into layer 6
        const flow = inL8 ? l8Mix : mixU;
        if (flow > 0 && flow < 1) {
          const p = qbez(B, Cc, A, flow);
          curves.push(<circle key={`m${k}`} cx={p[0]} cy={p[1]} r={4 + 22 * Math.sqrt(w)} fill={k === 3 ? '#ffd23f' : CHIP_LIT} opacity={0.9} />);
        }
        // weight bars, to scale
        const wb = win(T, tSoft + 0.25 * (k - 1), 0.5) * (1 - weightsOut);
        if (wb > 0)
          curves.push(
            <g key={`w${k}`} opacity={wb}>
              <rect x={CHIP_X + 110} y={chipY(k) - 10} width={300 * w} height={20} rx={4} fill={k === 3 ? '#ffd23f' : CHIP_LIT} />
              <Txt x={CHIP_X + 120 + 300 * w} y={chipY(k) + 1} size={26} anchor="start" color={INK} weight={700}>
                {WEIGHT_TXT[k - 1]}
              </Txt>
            </g>,
          );
      }
      out.push(<g key="fan">{curves}</g>);
      // q badge, then the new chip at layer 6
      const qo = qIn * (1 - newChip);
      out.push(
        <g key="q">
          {qo > 0 && (
            <g opacity={qo}>
              <circle cx={CHIP_X} cy={chipY(6)} r={22} fill={INK} />
              <text x={CHIP_X} y={chipY(6) + 1} fontSize={28} fontWeight={800} fill="#10151f" textAnchor="middle" dominantBaseline="middle" fontStyle="italic">
                q
              </text>
            </g>
          )}
          {newChip > 0 && (
            <Chip uid={UID} x={CHIP_X} y={chipY(6)} w={64} h={28} glow={blip(T, tMixes + 0.9, 1.0) + blip(T, tCombine + 0.9, 1.0)}>
              <text x={CHIP_X} y={chipY(6) + 1} fontSize={20} fontWeight={800} fill="#062521" textAnchor="middle" dominantBaseline="middle">
                L6
              </text>
            </Chip>
          )}
          <Txt x={CHIP_X + 50} y={chipY(6)} size={26} anchor="start" color={INK} opacity={win(T, tQuery + 0.3, 0.4) * (1 - weightsOut)}>
            q = a learned question, one per layer
          </Txt>
          <g opacity={win(T, tSoft, 0.5) * (1 - weightsOut)}>
            <Example x={1000} y={chipY(4) + 40} anchor="start">
              an example:
            </Example>
            <Txt x={1000} y={chipY(4) + 72} size={24} anchor="start" color={SOFT} weight={500}>
              weights add up to 1
            </Txt>
          </g>
          {green > 0 && (
            <g opacity={green * (1 - win(T, tKeeping + 1.2, 0.5, ease.move))}>
              <Check x={CHIP_X + 70} y={chipY(4)} s={1.1} u={win(T, tAfford, 0.5, ease.draw)} />
              <Txt x={CHIP_X + 98} y={chipY(4)} size={30} anchor="start" color={GREEN} weight={700}>
                compute: fine
              </Txt>
            </g>
          )}
        </g>,
      );
    }
  }

  // ═══ L4–L7 the memory tube ════════════════════════════════════════════════
  if (T >= tKeeping && T < t8 + 1) {
    const o = 1 - win(T, t8, 0.6, ease.move);
    const fill = win(T, tKeeping, 1.7, ease.linear);
    const shown = fill * 93;
    const red = win(T, tMemory4, 0.5) * (1 - win(T, tGroups, 0.6));
    const pipe = win(T, tPipeline, 0.6, ease.move) * (1 - win(T, t5, 0.6, ease.move));
    const partialP = win(T, tPartial, 1.3, ease.linear);
    const sumIn = win(T, tSummary, 1.0, ease.linear);
    const shrink = win(T, tShrinks, 1.2, ease.move);
    const slices: ReactElement[] = [];
    const yOf = (i: number) => TUBE.bot - (i + 1) * PITCH - pipeGroup(i) * 12 * pipe;
    for (let i = 0; i < 93; i++) {
      if (i >= shown) break;
      const b = blockOf(i);
      // block 0 lights layer by layer as its partial sum grows
      const inPartial = b === 0 ? clamp01(partialP * 12 - (i - 0)) : 0;
      const pulse = blip(T, tSummary + b * 0.12, 0.6) + blip(T, t6 + b * 0.11, 0.5);
      let col = mix(CHIP, RED, red);
      col = mix(col, CHIP_LIT, Math.max(inPartial * 0.8, pulse * 0.8));
      // L7: the 93 outputs drain away; the tube keeps only 9 sources
      const keep = i < 9;
      const drained = keep ? 0 : shrink;
      if (drained >= 1) continue;
      const y = lerp(yOf(i), keep ? TUBE.bot - (i + 1) * PITCH : yOf(i) - 30 * shrink, shrink);
      slices.push(<rect key={i} x={TUBE.x + 6} y={y + 0.5} width={TUBE.w - 12} height={PITCH - 1} rx={1} fill={col} opacity={1 - drained} />);
    }
    const tubeTop = TUBE.top - 36 * pipe;
    out.push(
      <g key="tube" opacity={o}>
        <rect x={TUBE.x} y={tubeTop - 6} width={TUBE.w} height={TUBE.bot - tubeTop + 12} rx={14} fill="rgba(255,255,255,0.035)" stroke={mix(SOFT, RED, red)} strokeWidth={3} />
        {slices}
        {/* pipeline packets hopping between machine groups */}
        {pipe > 0.05 &&
          [24, 47, 70].map((edge, g) => {
            const y0 = TUBE.bot - edge * PITCH - g * 12 * pipe;
            const ph = (T * 1.3 + g * 0.3) % 1;
            return (
              <g key={`pk${g}`} opacity={pipe}>
                <rect x={TUBE.x + TUBE.w + 10} y={y0 - ph * 40 - 6} width={18} height={12} rx={3} fill={CHIP_LIT} />
                <path d={`M ${TUBE.x + TUBE.w + 36} ${y0 + 4} L ${TUBE.x + TUBE.w + 36} ${y0 - 36} m -7 9 l 7 -9 l 7 9`} fill="none" stroke={SOFT} strokeWidth={2.5} />
              </g>
            );
          })}
      </g>,
    );
    // the count beside the tube
    const l4 = 1 - win(T, t5, 0.5, ease.move);
    out.push(
      <g key="l4" opacity={o * l4}>
        <Txt x={900} y={200} size={96} anchor="start" weight={800} color={mix(INK, RED_TEXT, red)}>
          {String(Math.max(1, Math.round(shown)))}
        </Txt>
        <Txt x={904} y={268} size={28} anchor="start" color={mix(INK, RED_TEXT, red)} opacity={win(T, tKeeping, 0.5)}>
          outputs kept alive
        </Txt>
        <Txt x={904} y={312} size={25} anchor="start" color={SOFT} opacity={win(T, tMemory4, 0.5)}>
          memory: all L outputs, O(L·d)
        </Txt>
        <Txt x={904} y={392} size={26} anchor="start" color={SOFT} opacity={win(T, tPipeline, 0.5)}>
          pipeline = layers spread
        </Txt>
        <Txt x={904} y={426} size={26} anchor="start" color={SOFT} opacity={win(T, tPipeline, 0.5)}>
          over machines
        </Txt>
      </g>,
    );

    // L5: brackets, the partial sum, one summary per block
    const brk = win(T, tGroups, 1.0, ease.draw);
    const sumOut = win(T, t8, 0.6, ease.move);
    if (brk > 0) {
      const items: ReactElement[] = [];
      BLOCKS.forEach((bl, b) => {
        const bu = stag(brk, b, 8, 2);
        const y0 = TUBE.bot - bl.from * PITCH - 1;
        const y1 = TUBE.bot - bl.to * PITCH + 1;
        const last = b === 7;
        const hl = last ? win(T, tShorter, 0.4) * (1 - win(T, tRecover6, 0.5)) : 0;
        const bx = TUBE.x - 10;
        // in L7 the brackets go with the drained outputs
        items.push(
          <path
            key={`br${b}`}
            d={`M ${bx + 6} ${y0} L ${bx} ${y0} L ${bx} ${y1} L ${bx + 6} ${y1}`}
            fill="none"
            stroke={mix(SOFT, AMBER_LIT, hl)}
            strokeWidth={last && hl > 0 ? 4 : 2.5}
            opacity={bu * (1 - shrink)}
          />,
        );
        // summary chip of block b
        const grow = b === 0 ? partialP : stag(sumIn, b - 1, 7, 1.5);
        if (grow > 0) {
          const lit = blip(T, t6 + b * 0.11, 0.5);
          const w = b === 0 ? lerp(8, 60, Math.min(12, Math.ceil(partialP * 12)) / 12) : 60 * grow;
          items.push(
            <Chip key={`sm${b}`} uid={UID} x={SUM_X} y={blockMid(b)} w={w} h={26} glow={lit + blip(T, tThrough + b * 0.08, 0.7)} opacity={1 - sumOut}>
            </Chip>,
          );
        }
      });
      // the embedding: an extra source
      const emb = win(T, tEmbedding, 0.5, ease.pop);
      if (emb > 0)
        items.push(
          <g key="emb" opacity={emb * (1 - sumOut)}>
            <rect x={SUM_X - 62} y={EMB_Y - 14} width={124} height={28} rx={9} fill={TOKEN} />
            <text x={SUM_X} y={EMB_Y + 1} fontSize={20} fontWeight={800} fill="#2a2416" textAnchor="middle" dominantBaseline="middle">
              embedding
            </text>
          </g>,
        );
      // the query from layer 6 lands only on the summaries
      const qLand = win(T, tSummary + 0.4, 0.8, ease.draw) * (1 - win(T, t6, 0.5, ease.move));
      const qL7 = win(T, tReaches, 0.9, ease.draw) * (1 - sumOut);
      const qa = Math.max(qLand, qL7);
      if (qa > 0) {
        const targets = [...BLOCKS.map((_, b) => blockMid(b)), ...(T > tEmbedding ? [EMB_Y] : [])];
        targets.forEach((ty, i) => {
          const A: P = [CHIP_X + 34, chipY(6)];
          const B: P = [SUM_X - 34, ty];
          const Cc: P = [(A[0] + B[0]) / 2 + 10, (A[1] + B[1]) / 2 - 20];
          items.push(<path key={`ql${i}`} d={qpartial(A, Cc, B, qa)} fill="none" stroke={CHIP_LIT} strokeWidth={2.5} opacity={0.7} />);
        });
      }
      out.push(<g key="blocks">{items}</g>);
      const l5 = 1 - win(T, t6, 0.5, ease.move);
      out.push(
        <g key="l5" opacity={l5}>
          <Txt x={900} y={150} size={26} anchor="start" color={SOFT} opacity={win(T, tBlocks5, 0.4)}>
            block =
          </Txt>
          <Txt x={900} y={184} size={26} anchor="start" color={SOFT} opacity={win(T, tBlocks5, 0.4)}>
            a group of consecutive layers
          </Txt>
          <Txt x={900} y={300} size={30} anchor="start" color={CHIP_LIT} weight={700} opacity={win(T, tSummary, 0.4)}>
            one summary per block
          </Txt>
          <Txt x={900} y={blockMid(0) - 18} size={26} anchor="start" color={INK} opacity={win(T, tPartial, 0.4)}>
            partial sum:
          </Txt>
          <Txt x={900} y={blockMid(0) + 16} size={26} anchor="start" color={SOFT} opacity={win(T, tPartial, 0.4)}>
            the block&apos;s running total
          </Txt>
        </g>,
      );
    }

    // L6: the split, the sources, most of the benefit
    if (T >= t6) {
      const l6 = 1 - win(T, t7, 0.5, ease.move);
      out.push(
        <g key="l6" opacity={l6}>
          <text x={1060} y={150} fontSize={40} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fill={INK}>
            <tspan fillOpacity={win(T, tTwelve, 0.4)}>7 × 12</tspan>
            <tspan fillOpacity={win(T, tShorter, 0.4)} fill={AMBER_TEXT}>
              {' + 9'}
            </tspan>
            <tspan fillOpacity={win(T, tLastOne, 0.4)}>{' = 93'}</tspan>
          </text>
          <Txt x={1060} y={194} size={26} color={SOFT} opacity={win(T, tLastOne, 0.4)}>
            layers in 8 blocks
          </Txt>
          <Txt x={1060} y={258} size={26} color={SOFT} opacity={win(T, tEmbedding, 0.4)}>
            8 blocks + the embedding
          </Txt>
          <Txt x={1060} y={302} size={40} weight={800} color={CHIP_LIT} opacity={win(T, tSource, 0.4)}>
            = 9 sources
          </Txt>
        </g>,
      );
    }
    // benefit bars (L6 one, L7 two)
    const benefit = win(T, tRecover6, 0.9, ease.move);
    if (benefit > 0) {
      const by = lerp(400, 420, win(T, t7, 0.6, ease.move));
      const full = win(T, tRecover7, 0.6, ease.move);
      out.push(
        <g key="ben" opacity={o * benefit}>
          <Txt x={890} y={by - 30} size={26} anchor="start" color={INK}>
            {T >= t7 ? 'blocks: most of it, not all' : 'most of the benefit'}
          </Txt>
          <Txt x={890} y={by + 4} size={22} anchor="start" color={SOFT}>
            the paper gives no share
          </Txt>
          {full > 0 && (
            <g opacity={full}>
              <Txt x={890} y={by - 76} size={26} anchor="start" color={INK}>
                full: all the benefit
              </Txt>
            </g>
          )}
        </g>,
      );
    }
    // L7: the bill, to scale
    if (T >= t7) {
      const SC = 3.2;
      const a = win(T, t7 + 0.5, 0.5);
      const bIn = win(T, tEveryBlock, 0.6, ease.move);
      const l7top = 1 - win(T, tRecover7 - 0.2, 0.5, ease.move);
      out.push(
        <g key="bill" opacity={o * l7top}>
          <Txt x={890} y={58} size={24} anchor="start" color={SOFT} opacity={a}>
            8 blocks: 7 × 12 + 9 = 93 layers
          </Txt>
          <Txt x={890} y={110} size={25} anchor="start" color={RED_TEXT} opacity={a}>
            every layer: 93 outputs, O(L·d)
          </Txt>
          <rect x={890} y={128} width={93 * SC} height={22} rx={4} fill={RED} opacity={a * 0.85} />
          <Txt x={890} y={192} size={25} anchor="start" color={CHIP_LIT} opacity={bIn}>
            every block: 9 sources, O(N·d)
          </Txt>
          <rect x={890} y={210} width={9 * SC * bIn} height={22} rx={4} fill={CHIP_LIT} opacity={bIn} />
        </g>,
      );
    }
  }

  // ═══ L8 time looks back the same way ══════════════════════════════════════
  if (T >= tMoves - 0.2) {
    const rowIn = win(T, tMoves, 0.7);
    const ret = win(T, tRetrieve, 0.7, ease.draw);
    const wgt = win(T, tWeight, 0.5);
    const comb = win(T, tCombine, 0.9, ease.move);
    const tw = [0.07, 0.5, 0.03, 0.15, 0.25];
    const items: ReactElement[] = [];
    for (let i = 0; i < 6; i++) items.push(<Token key={`t${i}`} uid={UID} x={TOKX(i)} y={TOKY} size={38} opacity={stag(rowIn, i, 6, 2)} lit={i === 5 ? 0.8 : 0} />);
    for (let i = 0; i < 5; i++) {
      const A: P = [TOKX(5), TOKY - 24];
      const B: P = [TOKX(i), TOKY - 24];
      const Cc: P = [(A[0] + B[0]) / 2, TOKY - 60 - (5 - i) * 22];
      if (ret > 0)
        items.push(
          <path key={`a${i}`} d={qpartial(A, Cc, B, ret)} fill="none" stroke={CHIP_LIT} strokeWidth={lerp(3, 2 + 18 * tw[i], wgt)} strokeLinecap="round" opacity={0.85} />,
        );
      if (comb > 0 && comb < 1) {
        const p = qbez(B, Cc, A, comb);
        items.push(<circle key={`d${i}`} cx={p[0]} cy={p[1]} r={4 + 22 * Math.sqrt(tw[i])} fill={CHIP_LIT} opacity={0.9} />);
      }
    }
    const outChip = win(T, tCombine + 0.8, 0.4, ease.pop);
    if (outChip > 0)
      items.push(
        <Chip key="oc" uid={UID} x={TOKX(5)} y={TOKY + 62} w={64} h={28} glow={blip(T, tCombine + 0.8, 1)} opacity={outChip}>
          <text x={TOKX(5)} y={TOKY + 63} fontSize={20} fontWeight={800} fill="#062521" textAnchor="middle" dominantBaseline="middle">
            out
          </text>
        </Chip>,
      );
    const verbs: [string, number][] = [
      ['retrieve', tRetrieve],
      ['weight', tWeight],
      ['combine', tCombine],
    ];
    const active = T >= tCombine ? 2 : T >= tWeight ? 1 : T >= tRetrieve ? 0 : -1;
    out.push(
      <g key="l8">
        {items}
        <Txt x={(TOKX(0) + TOKX(5)) / 2} y={TOKY + 120} size={30} color={INK} opacity={win(T, tTime, 0.5)}>
          across time: tokens look back
        </Txt>
        <Txt x={LX + 130} y={58} size={30} color={INK} opacity={win(T, tTime, 0.5)}>
          across depth: layers look back
        </Txt>
        {verbs.map(([v, t], i) => (
          <Txt key={v} x={710} y={250 + i * 56} size={32} weight={i === active ? 800 : 600} color={i === active ? AMBER_TEXT : SOFT} opacity={win(T, t, 0.4)}>
            {v}
          </Txt>
        ))}
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-slab`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2c3f5e" />
          <stop offset="1" stopColor="#18233a" />
        </linearGradient>
      </defs>
      {out}
    </g>
  );
}

export const vizScene = () => scene;
