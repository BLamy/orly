// Computer Vision, chapter 4: a convolution's keyhole needs six layers to see two far corners; cut into nine patches,
// the image becomes a row of tokens, and attention links the twin corners in a single hop.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import type { ReactNode } from 'react';
import recording from './chapter-4.voice.json';
import {
  CastDefs,
  CellGrid,
  DIM,
  FIRE,
  FLASH,
  INK,
  Plate,
  SOFT,
  StageGlow,
  TEAL_LIT,
  Txt,
  WIN,
  WindowBox,
  arcPath,
  bump,
  clamp01,
  fmt,
  lerp,
  makeGrid,
  pixColor,
  popIn,
  smooth,
} from './cast';
import type { Grid } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-vision-4';

// ── the image and its nine patches ─────────────────────────────────────────
const IMG: Grid = makeGrid(12, (r, c) => {
  const checker = (r <= 3 && c <= 3) || (r >= 8 && c >= 8);
  if (checker) return (r + c) % 2 === 0 ? 0.95 : 0.08;
  const edge = (r <= 3 && c >= 8) || (r >= 4 && r <= 7 && c >= 4 && c <= 7);
  if (edge) return c % 4 < 2 ? 1 : 0.2;
  return 0.04;
});
const PATCH = (k: number): number[] => {
  const pr = Math.floor(k / 3);
  const pc = k % 3;
  const out: number[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) out.push(IMG[pr * 4 + r][pc * 4 + c]);
  return out;
};
const PATCHES = Array.from({ length: 9 }, (_, k) => PATCH(k));
/** each patch with its own average taken away, scaled to length 1 (a blank patch has nothing left: all zeros) */
const UNIT = PATCHES.map((p) => {
  const m = p.reduce((a, b) => a + b, 0) / p.length;
  const d = p.map((v) => v - m);
  const n = Math.sqrt(d.reduce((a, b) => a + b * b, 0));
  return n < 1e-9 ? d.map(() => 0) : d.map((v) => v / n);
});
const SIM = UNIT.map((a) => UNIT.map((b) => a.reduce((s, v, i) => s + v * b[i], 0)));
const WEIGHTS = SIM.map((row) => {
  const e = row.map((v) => Math.exp(4 * v));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
});

// ── layout ─────────────────────────────────────────────────────────────────
const IX = 412;
const IY = 52;
const IC = 38;
const TOKX = (i: number) => 120 + i * 112; // token centres
const TOKY = 246;
const TOKW = 44;
const TOKH = 13; // one of a token's 16 cells
const TAGY = 218;
const ARCY = 194;
const BARBASE = 584;
const BARSCALE = 200;
/** the small map of where the patches came from */
const MX = 1090;
const MY = 246;
const MC = 11;
/** the height of an arc between two tokens: taller for farther pairs, never above the stage */
const arcLift = (len: number, top = 140) => 2 * (30 + (top - 30) * Math.pow(Math.min(1, len / 896), 0.7));

// ── timeline ───────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the keyhole, two far corners, six layers
  const img = tl.channel('img', 0);
  const key = tl.channel('key', 0);
  const reach = tl.channel('reach', 1); // layers seen: window is 1 + 2k wide
  const ruler = tl.channel('ruler', 0);
  const far = tl.channel('far', 0);
  const layers = tl.channel('layers', 0);
  const wide = tl.channel('wide', 0);
  tl.tween(img, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: voice.on(0, 'keyhole') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 1, { at: voice.on(0, 'three') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wide, 1, { at: voice.on(0, 'three') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(far, 1, { at: voice.on(0, 'far') - 0.1, dur: 0.8, ease: ease.move });
  const pl = voice.on(0, 'many');
  tl.tween(layers, 1, { at: pl - 0.1, dur: 0.4, ease: ease.enter });
  for (let k = 2; k <= 6; k++) tl.tween(reach, k, { at: pl + (k - 2) * 0.36, dur: 0.26, ease: ease.move });

  // line 1: a sentence of pieces; every piece to every other
  const regions = tl.channel('regions', 0);
  const pairs = tl.channel('pairs', 0);
  const flash = tl.channel('flash', 0);
  tl.tween(key, 0, { at: voice.on(1, 'transformers'), dur: 0.5, ease: ease.move });
  tl.tween(ruler, 0, { at: voice.on(1, 'transformers'), dur: 0.5, ease: ease.move });
  tl.tween(far, 0, { at: voice.on(1, 'transformers'), dur: 0.5, ease: ease.move });
  tl.tween(layers, 0, { at: voice.on(1, 'stranger'), dur: 0.5, ease: ease.move });
  tl.tween(wide, 0, { at: voice.on(1, 'stranger'), dur: 0.5, ease: ease.move });
  tl.tween(regions, 1, { at: voice.on(1, 'treat') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pairs, 1, { at: voice.on(1, 'every') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(flash, 1, { at: voice.on(1, 'once') - 0.3, dur: 0.6, ease: ease.linear });

  // line 2: cut, flatten one, all become tokens
  const cutU = tl.channel('cutU', 0);
  const unroll = tl.channel('unroll', 0);
  const tokens = tl.channel('tokens', 0);
  tl.tween(pairs, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(regions, 0, { at: voice.on(2, 'Cut'), dur: 0.4, ease: ease.move });
  tl.tween(cutU, 1, { at: voice.on(2, 'Cut') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(unroll, 1, { at: voice.on(2, 'flattened') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(tokens, 1, { at: voice.on(2, 'word') - 0.2, dur: 1.4, ease: ease.move });

  // line 3: position tags; shuffled without them; the layout they remember
  const tags = tl.channel('tags', 0);
  const shuffle = tl.channel('shuffle', 0);
  const layout = tl.channel('layout', 0);
  const ptag = tl.channel('ptag', 0);
  tl.tween(ptag, 1, { at: voice.on(3, 'position') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ptag, 0, { at: voice.at(4) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(3, 'position') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(shuffle, 1, { at: voice.on(3, 'once') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(shuffle, 0, { at: voice.on(3, 'nothing') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(layout, 1, { at: voice.on(3, 'nothing') - 0.05, dur: 0.6, ease: ease.enter });

  // line 4: attention: 81 scores become weights
  const att = tl.channel('att', 0);
  const scores = tl.channel('scores', 0);
  const formula = tl.channel('formula', 0);
  tl.tween(att, 1, { at: voice.on(4, 'attention') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(scores, 1, { at: voice.on(4, 'Every') - 0.05, dur: 2.6, ease: ease.linear });
  tl.tween(formula, 1, { at: voice.on(4, 'scores#2') - 0.05, dur: 0.6, ease: ease.enter });

  // line 5: the twin checker corners
  const q0 = tl.channel('q0', 0); // tokens 0 and 8 glow
  const bars = tl.channel('bars', 0); // which query the bars show: 0 none; 1 patch 0; 2 patch 2; 3 patch 1
  const barH = tl.channel('barH', 0);
  const hop08 = tl.channel('hop08', 0);
  tl.tween(scores, 2, { at: voice.at(5) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(formula, 0, { at: voice.at(5) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(att, 0, { at: voice.at(5) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(q0, 1, { at: voice.on(5, 'Watch') - 0.05, dur: 0.6, ease: ease.enter });
  tl.set(bars, 1, voice.on(5, 'nearly') - 0.1);
  tl.tween(barH, 1, { at: voice.on(5, 'nearly') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(hop08, 1, { at: voice.on(5, 'single') - 0.1, dur: 0.8, ease: ease.draw });

  // line 6: the edge twins; distance costs nothing
  const q2 = tl.channel('q2', 0);
  const hop24 = tl.channel('hop24', 0);
  const dist = tl.channel('dist', 0);
  const content = tl.channel('content', 0);
  tl.tween(content, 1, { at: voice.on(6, 'Content') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hop08, 0, { at: voice.on(6, 'vertical') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(q0, 0, { at: voice.on(6, 'vertical') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(q2, 1, { at: voice.on(6, 'vertical') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(barH, 0, { at: voice.on(6, 'find') - 0.35, dur: 0.3, ease: ease.move });
  tl.set(bars, 2, voice.on(6, 'find') - 0.05);
  tl.tween(barH, 1, { at: voice.on(6, 'find') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(hop24, 1, { at: voice.on(6, 'way') - 0.2, dur: 0.7, ease: ease.draw });
  tl.tween(dist, 1, { at: voice.on(6, 'distance') - 0.05, dur: 0.8, ease: ease.move });

  // line 7: a blank sky patch spreads its attention evenly
  const q1 = tl.channel('q1', 0);
  const zero = tl.channel('zero', 0);
  const even = tl.channel('even', 0);
  tl.tween(q2, 0, { at: voice.on(7, 'blank') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(hop24, 0, { at: voice.on(7, 'blank') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(dist, 0, { at: voice.on(7, 'blank') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(content, 0, { at: voice.on(7, 'blank') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(barH, 0, { at: voice.on(7, 'blank') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(q1, 1, { at: voice.on(7, 'blank') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(zero, 1, { at: voice.on(7, 'no') - 0.05, dur: 0.5, ease: ease.enter });
  tl.set(bars, 3, voice.on(7, 'spread') - 0.1);
  tl.tween(barH, 1, { at: voice.on(7, 'spread') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(even, 1, { at: voice.on(7, 'evenly') - 0.1, dur: 0.5, ease: ease.enter });

  // line 8: the trade: built in versus learned; data
  const split = tl.channel('split', 0);
  const conv = tl.channel('conv', 0);
  const learned = tl.channel('learned', 0);
  const data = tl.channel('data', 0); // number of example images stacked, 0..24
  tl.tween(q1, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(zero, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(even, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(barH, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(layout, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(split, 1, { at: voice.at(8) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(conv, 1, { at: voice.on(8, 'convolution') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(learned, 1, { at: voice.on(8, 'transformer') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(data, 6, { at: voice.on(8, 'costs') - 0.05, dur: 0.6, ease: ease.linear });

  // line 9: enough images; near first, then far; the long arc
  const near = tl.channel('near', 0);
  const farther = tl.channel('farther', 0);
  const longArc = tl.channel('longArc', 0);
  tl.tween(data, 22, { at: voice.on(9, 'Feed') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(conv, 0, { at: voice.on(9, 'Feed') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(learned, 0, { at: voice.on(9, 'Feed') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(split, 2, { at: voice.on(9, 'Feed'), dur: 1.0, ease: ease.move });
  tl.tween(near, 1, { at: voice.on(9, 'learns') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(farther, 1, { at: voice.on(9, 'outgrows') - 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(longArc, 1, { at: voice.on(9, 'content') - 0.05, dur: 0.8, ease: ease.draw });

  // line 10: patches to tokens, tokens to attention, a sentence; one hop and a tower of keyholes
  const recap = tl.channel('recap', 0);
  const spread = tl.channel('spread', 0);
  const read = tl.channel('read', 0);
  const finale = tl.channel('finale', 0);
  tl.tween(near, 0, { at: voice.at(10) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(farther, 0, { at: voice.at(10) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(longArc, 0, { at: voice.at(10) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(data, 0, { at: voice.at(10) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(recap, 1, { at: voice.on(10, 'Patches') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(spread, 1, { at: voice.on(10, 'tokens#2') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(read, 1, { at: voice.on(10, 'picture') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(spread, 0, { at: voice.on(10, 'one') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(finale, 1, { at: voice.on(10, 'one') - 0.1, dur: 1.0, ease: ease.move });

  return {
    tl, cam, life, img, key, reach, ruler, far, layers, wide, ptag, regions, pairs, flash, cutU, unroll, tokens, tags, shuffle,
    layout, att, scores, formula, q0, bars, barH, hop08, q2, hop24, dist, content, q1, zero, even, split, conv, learned, data,
    near, farther, longArc, recap, spread, read, finale,
  };
}
const scene = buildScene();

const SHUF = [5, 2, 7, 0, 8, 3, 1, 6, 4];
const PAIRS: [number, number][] = [];
for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) PAIRS.push([a, b]);

function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const life2 = life * voice.duration;
  const camBase = s.get(scene.cam);
  const cam = {
    x: camBase.x + 6 * Math.sin(life * Math.PI * 2 * 3.0),
    y: camBase.y + 4 * Math.sin(life * Math.PI * 2 * 2.2 + 1),
    k: camBase.k * (1 + 0.01 * Math.sin(life * Math.PI * 2 * 1.5)),
  };
  const nodes: ReactNode[] = [];
  const imgU = s.get(scene.img);
  const cutU = smooth(s.get(scene.cutU));
  const unroll = s.get(scene.unroll);
  const tokU = smooth(s.get(scene.tokens));
  const split = s.get(scene.split);
  const splitU = smooth(clamp01(split)) * (1 - smooth(clamp01(split - 1)));
  const shuffle = smooth(s.get(scene.shuffle));

  // ── the image (lines 0–2), cut into patches that become tokens ──
  const gap = 14 * cutU;
  const patchOrigin = (k: number) => {
    const pr = Math.floor(k / 3);
    const pc = k % 3;
    return { x: IX + pc * 4 * IC + (pc - 1) * gap, y: IY + pr * 4 * IC + (pr - 1) * gap };
  };
  // where token i stands (its slot moves when shuffled, and squeezes right during line 8)
  const slotX = (i: number) => {
    const slot = lerp(i, SHUF[i], shuffle);
    const full = TOKX(slot);
    const right = 700 + slot * 58;
    return lerp(full, right, splitU);
  };
  const tokScale = lerp(1, 0.72, splitU);
  const tokTop = lerp(TOKY, 250, splitU);

  if (tokU < 0.999 && imgU > 0.01) {
    const key = s.get(scene.key);
    const reach = s.get(scene.reach);
    const far = s.get(scene.far);
    const regions = s.get(scene.regions);
    const pairs = s.get(scene.pairs);
    const flash = s.get(scene.flash);
    const dimOthers = key * 0.6;
    const w = 1 + 2 * reach; // pixels wide
    for (let k = 0; k < 9; k++) {
      const o = patchOrigin(k);
      const pr = Math.floor(k / 3);
      const pc = k % 3;
      const cells: ReactNode[] = [];
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          const gr = pr * 4 + r;
          const gc = pc * 4 + c;
          const v = IMG[gr][gc];
          const inKey = gr < w && gc < w;
          // unrolling patch 0: its 16 cells travel to a tall strip on the right
          let x = o.x + c * IC;
          let y = o.y + r * IC;
          let cw = IC;
          let ch = IC;
          if (k === 0 && unroll > 0) {
            const idx = r * 4 + c;
            const u = smooth(clamp01(unroll * 1.5 - (3 - r) * 0.12));
            x = lerp(x, 934, u);
            y = lerp(y, 66 + idx * 30, u);
            cw = lerp(IC, 58, u);
            ch = lerp(IC, 30, u);
          }
          // forming tokens: every patch's cells fall into its column
          if (tokU > 0) {
            const idx = r * 4 + c;
            const tx = slotX(k) - TOKW / 2;
            const ty = TOKY + idx * TOKH;
            x = lerp(x, tx, tokU);
            y = lerp(y, ty, tokU);
            cw = lerp(cw, TOKW, tokU);
            ch = lerp(ch, TOKH, tokU);
          }
          const a = 1 - (inKey ? 0 : dimOthers);
          cells.push(<rect key={`${r}-${c}`} x={x + 1.5} y={y + 1.5} width={cw - 3} height={ch - 3} rx={3} fill={pixColor(v)} opacity={a} />);
          if (k === 0 && unroll > 0.3 && tokU < 0.5) {
            const u = clamp01((unroll - 0.6) * 3) * (1 - clamp01(tokU * 3));
            cells.push(
              <Txt key={`n${r}-${c}`} x={x + cw / 2} y={y + ch / 2} size={20} weight={800} fill={v > 0.5 ? '#0d1213' : '#f2f6f7'} opacity={u} halo={false}>
                {fmt(v)}
              </Txt>,
            );
          }
        }
      nodes.push(<g key={`p${k}`}>{cells}</g>);
    }
    // the plate behind the whole image, while it is whole
    nodes.unshift(<Plate key="plate" uid={UID} x={IX} y={IY} w={12 * IC} h={12 * IC} opacity={imgU * (1 - cutU)} />);
    // patch numbers while cut, until the flattening starts
    if (cutU > 0.01) {
      const numOp = cutU * (1 - clamp01(unroll * 4));
      for (let k = 0; k < 9; k++) {
        const o = patchOrigin(k);
        nodes.push(
          <g key={`pn${k}`} opacity={numOp}>
            <circle cx={o.x + 2 * IC} cy={o.y + 2 * IC} r={22} fill="#0d1415" stroke={WIN} strokeWidth={3} />
            <Txt x={o.x + 2 * IC} y={o.y + 2 * IC + 1} size={24} weight={800} fill={WIN} halo={false}>
              {k}
            </Txt>
          </g>,
        );
      }
      nodes.push(
        <Txt key="nine" x={200} y={260} size={30} weight={700} fill={INK} opacity={cutU * (1 - clamp01(unroll * 3))}>
          9 patches of 4 × 4
        </Txt>,
      );
    }
    if (unroll > 0.01)
      nodes.push(
        <g key="ul" opacity={clamp01(unroll * 2) * (1 - tokU)}>
          <rect x={930} y={62} width={66} height={16 * 30 + 8} rx={8} fill="none" stroke={WIN} strokeWidth={3} />
          <Txt x={200} y={260} size={28} weight={700} fill={INK} opacity={clamp01(unroll * 3 - 1)}>
            one patch = 16 numbers
          </Txt>
        </g>,
      );

    // line 0: the keyhole, its ruler, the far corners
    if (key > 0.01) {
      const ww = Math.min(w, 13) * IC;
      nodes.push(<WindowBox key="key" uid={UID} x={IX} y={IY} w={ww} h={ww} opacity={key} width={6} />);
      const ruler = s.get(scene.ruler);
      nodes.push(
        <g key="ruler" opacity={ruler * key}>
          <path d={`M${IX},${IY + ww + 14} v10 H${IX + ww} v-10`} fill="none" stroke={WIN} strokeWidth={3} />
        </g>,
      );
      if (s.get(scene.layers) < 0.01)
        nodes.push(
          <Txt key="k3" x={170} y={140} size={30} weight={700} fill={WIN} opacity={ruler * key}>
            3 × 3 window
          </Txt>,
        );
    }
    if (far > 0.01) {
      const p = 0.5 + 0.5 * Math.sin(life2 * 7);
      nodes.push(
        <g key="far" opacity={far}>
          <rect x={IX - 4} y={IY - 4} width={4 * IC + 8} height={4 * IC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.5 + 0.5 * p} />
          <rect x={IX + 8 * IC - 4} y={IY + 8 * IC - 4} width={4 * IC + 8} height={4 * IC + 8} rx={8} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.5 + 0.5 * p} />
          <line x1={IX + 2 * IC} y1={IY + 2 * IC} x2={lerp(IX + 2 * IC, IX + 10 * IC, far)} y2={lerp(IY + 2 * IC, IY + 10 * IC, far)} stroke="#ffffff" strokeWidth={3} strokeDasharray="6 8" />
        </g>,
      );
    }
    const layers = s.get(scene.layers);
    const wide = s.get(scene.wide);
    const k = Math.round(reach);
    if (wide > 0.01)
      nodes.push(
        <g key="wide" opacity={wide}>
          <Txt x={1060} y={250} size={110} weight={800} fill={WIN}>
            {`${1 + 2 * k}`}
          </Txt>
          <Txt x={1060} y={330} size={28} fill={SOFT}>
            pixels wide
          </Txt>
        </g>,
      );
    if (layers > 0.01) {
      nodes.push(
        <g key="layers" opacity={layers}>
          <Txt x={1060} y={150} size={28} fill={SOFT}>
            each layer adds 2
          </Txt>
          <Txt x={1060} y={420} size={34} weight={800} fill={INK}>
            {`${k} layer${k > 1 ? 's' : ''}`}
          </Txt>
          <Txt x={1060} y={462} size={26} fill={SOFT} opacity={k >= 6 ? 1 : 0}>
            to see both corners
          </Txt>
        </g>,
      );
    }
    // line 1: nine soft regions, every pair joined
    if (regions > 0.01) {
      const centres = Array.from({ length: 9 }, (_, k) => {
        const o = patchOrigin(k);
        return [o.x + 2 * IC, o.y + 2 * IC];
      });
      nodes.push(
        <g key="regions" opacity={regions}>
          {centres.map(([x, y], k) => (
            <rect key={k} x={x - 2 * IC + 5} y={y - 2 * IC + 5} width={4 * IC - 10} height={4 * IC - 10} rx={14} fill="none" stroke={TEAL_LIT} strokeWidth={3} strokeDasharray="10 8" />
          ))}
          {PAIRS.map(([a, b], i) => {
            const u = clamp01(pairs * 36 - i);
            if (u <= 0) return null;
            const [x1, y1] = centres[a];
            const [x2, y2] = centres[b];
            return <line key={i} x1={x1} y1={y1} x2={lerp(x1, x2, u)} y2={lerp(y1, y2, u)} stroke={FIRE} strokeWidth={2 + 3 * bump(flash)} opacity={0.55 + 0.45 * bump(flash)} />;
          })}
          {centres.map(([x, y], k) => (
            <circle key={`d${k}`} cx={x} cy={y} r={7} fill={FIRE} />
          ))}
        </g>,
        <Txt key="sent" x={1070} y={220} size={28} weight={700} fill={INK} opacity={regions}>
          the image ≈ a sentence
        </Txt>,
        <Txt key="every" x={1070} y={320} size={26} fill={FIRE} weight={700} opacity={clamp01(pairs * 3) * regions}>
          every part ↔
        </Txt>,
        <Txt key="every2" x={1070} y={356} size={26} fill={FIRE} weight={700} opacity={clamp01(pairs * 3) * regions}>
          every other part
        </Txt>,
      );
    }
  }

  // ── the row of tokens (line 2 on) ──
  if (tokU > 0.999) {
    const tags = s.get(scene.tags);
    const q0 = s.get(scene.q0);
    const q1 = s.get(scene.q1);
    const q2 = s.get(scene.q2);
    const recap = s.get(scene.recap);
    const read = s.get(scene.read);
    const glowOf = (i: number) => {
      let g = 0;
      if (i === 0 || i === 8) g = Math.max(g, q0);
      if (i === 2 || i === 4) g = Math.max(g, q2);
      if (i === 1) g = Math.max(g, q1);
      g = Math.max(g, bump(clamp01(recap * 10 - i * 1.0) / 1.0) * 0.8, bump(clamp01(read * 11 - i - 0.5)) * 0.9);
      return g;
    };
    for (let i = 0; i < 9; i++) {
      const x = slotX(i);
      const w = TOKW * tokScale;
      const h = TOKH * tokScale;
      const g = glowOf(i);
      const cells: ReactNode[] = [];
      PATCHES[i].forEach((v, idx) => cells.push(<rect key={idx} x={x - w / 2 + 1.5} y={tokTop + idx * h + 1.5} width={w - 3} height={h - 3} rx={2} fill={pixColor(v)} />));
      nodes.push(
        <g key={`t${i}`}>
          {g > 0.01 && <rect x={x - w / 2 - 16} y={tokTop - 16} width={w + 32} height={16 * h + 32} rx={14} fill={FIRE} opacity={0.22 * g} />}
          <rect x={x - w / 2 - 5} y={tokTop - 5} width={w + 10} height={16 * h + 10} rx={8} fill="#0d1314" stroke={g > 0.3 ? FIRE : '#3a4a4f'} strokeWidth={g > 0.3 ? 3 : 1.5} />
          {cells}
        </g>,
      );
      // position tag
      const tu = popIn(clamp01(tags * 9 - i) * 1.0);
      const lift = shuffle * 40;
      const tagOp = clamp01(tags * 9 - i) * (1 - shuffle) * (1 - splitU);
      if (tagOp > 0.01)
        nodes.push(
          <g key={`tag${i}`} opacity={tagOp} transform={`translate(${x} ${TAGY - 4 + lerp(0, -22, splitU) - lift}) scale(${Math.max(0.01, tu)})`}>
            <circle r={19} fill="#0d1415" stroke={WIN} strokeWidth={3} />
            <Txt x={0} y={1} size={22} weight={800} fill={WIN} halo={false}>
              {i}
            </Txt>
          </g>,
        );
    }
    // the name, once
    const nameOp = clamp01(tokU) * (1 - clamp01(tags * 2));
    nodes.push(
      <Txt key="tokname" x={640} y={500} size={28} weight={700} fill={INK} opacity={nameOp}>
        token = one patch, flattened
      </Txt>,
    );
    const shufOp = bump(clamp01(shuffle));
    nodes.push(
      <Txt key="ptag" x={640} y={500} size={28} weight={700} fill={WIN} opacity={s.get(scene.ptag) * (1 - shufOp) * (s.get(scene.layout) > 0.5 ? 0 : 1)}>
        position tag
      </Txt>,
      <Txt key="where" x={640} y={500} size={28} weight={700} fill={FLASH} opacity={shufOp}>
        without it: which patch came from where?
      </Txt>,
    );

    // the small map of where the patches came from
    const layout = s.get(scene.layout) * (1 - splitU);
    const hiPatch = (k: number) => (k === 0 || k === 8 ? q0 : 0) + (k === 2 || k === 4 ? q2 : 0) + (k === 1 ? q1 : 0) + bump(clamp01(recap * 10 - k));
    const layoutOp = Math.max(layout, clamp01(q0 + q1 + q2 + recap * 4) * (1 - splitU)) * (1 - clamp01(s.get(scene.finale) * 2));
    if (layoutOp > 0.01) {
      nodes.push(
        <g key="layout" opacity={layoutOp}>
          <Plate uid={UID} x={MX} y={MY} w={12 * MC} h={12 * MC} pad={6} />
          <CellGrid x={MX} y={MY} cell={MC} grid={IMG} color={pixColor} gap={1} rx={1} />
          {Array.from({ length: 9 }, (_, k) => {
            const h = clamp01(hiPatch(k));
            return <rect key={k} x={MX + (k % 3) * 4 * MC} y={MY + Math.floor(k / 3) * 4 * MC} width={4 * MC} height={4 * MC} fill="none" stroke={h > 0.05 ? FIRE : '#7a8a8e'} strokeWidth={h > 0.05 ? 3.5 : 1} opacity={h > 0.05 ? h : 0.8} />;
          })}
          <g opacity={1 - clamp01(s.get(scene.scores) * 2)}>
            <Txt x={MX + 6 * MC} y={MY + 12 * MC + 28} size={22} fill={DIM}>
              where they
            </Txt>
            <Txt x={MX + 6 * MC} y={MY + 12 * MC + 56} size={22} fill={DIM}>
              came from
            </Txt>
          </g>
        </g>,
      );
    }

    // line 4: every patch scores every other: arcs and a count to 81
    const scores = s.get(scene.scores);
    const scoreIn = clamp01(scores);
    const scoreOut = 1 - clamp01(scores - 1);
    if (scores > 0.01 && scoreOut > 0.01) {
      const arcs: ReactNode[] = [];
      PAIRS.forEach(([a, b], i) => {
        const u = clamp01(scoreIn * 40 - i);
        if (u <= 0) return;
        const x1 = slotX(a);
        const x2 = slotX(b);
        const len = Math.abs(x2 - x1);
        arcs.push(<path key={i} d={arcPath(x1, lerp(x1, x2, u), ARCY, arcLift(len))} fill="none" stroke={FIRE} strokeWidth={1.6} opacity={0.5 * scoreOut} />);
      });
      const n = Math.min(81, Math.round(scoreIn * 81));
      nodes.push(
        <g key="arcs">{arcs}</g>,
        <Txt key="att" x={70} y={500} size={30} weight={800} fill={TEAL_LIT} anchor="start" opacity={s.get(scene.att)}>
          attention
        </Txt>,
        <Txt key="81" x={70} y={548} size={30} weight={700} fill={INK} anchor="start" opacity={scoreOut * clamp01(scores * 4)}>
          {`9 × 9 = ${n} scores`}
        </Txt>,
      );
    }
    const formula = s.get(scene.formula);
    if (formula > 0.01)
      nodes.push(
        <g key="formula" opacity={formula}>
          <Txt x={760} y={490} size={28} weight={700} fill={INK}>
            weight = softmax(4 × similarity)
          </Txt>
          <Txt x={760} y={530} size={24} fill={SOFT}>
            similarity = how alike two patches look
          </Txt>
          <Txt x={760} y={566} size={24} fill={DIM}>
            no learned weights in this toy
          </Txt>
        </g>,
      );

    // lines 5–7: one patch's attention as bars under the tokens
    const bars = s.get(scene.bars);
    const barH = s.get(scene.barH);
    if (bars > 0 && barH > 0.01) {
      const q = bars === 1 ? 0 : bars === 2 ? 2 : 1;
      const wts = WEIGHTS[q];
      const items: ReactNode[] = [];
      wts.forEach((wv, i) => {
        const x = slotX(i);
        const h = wv * BARSCALE * smooth(barH);
        items.push(<rect key={i} x={x - 18} y={BARBASE - Math.max(2, h)} width={36} height={Math.max(2, h)} rx={4} fill={i === q || wv > 0.3 ? FIRE : '#6fa9a5'} />);
        if (wv > 0.3)
          items.push(
            <Txt key={`v${i}`} x={x} y={BARBASE - h - 20} size={24} weight={800} fill={INK} opacity={barH}>
              {fmt(wv)}
            </Txt>,
          );
      });
      const small = wts.filter((v) => v < 0.3);
      const smallLabel = q === 1 ? `${fmt(wts[0])} to every patch` : `${fmt(small[0])} to each of the other 7`;
      const sx = q === 1 ? 640 : (slotX(q === 0 ? 1 : 5) + slotX(7)) / 2;
      items.push(
        <Txt key="sl" x={sx} y={q === 1 ? BARBASE - wts[0] * BARSCALE - 26 : BARBASE - 40} size={24} weight={700} fill={SOFT} opacity={barH}>
          {smallLabel}
        </Txt>,
      );
      nodes.push(<g key="bars">{items}</g>);
      nodes.push(
        <Txt key="whose" x={1150} y={BARBASE - 60} size={24} fill={FIRE} weight={700} opacity={barH}>
          {`patch ${q}'s`}
        </Txt>,
        <Txt key="whose2" x={1150} y={BARBASE - 28} size={24} fill={FIRE} weight={700} opacity={barH}>
          attention
        </Txt>,
      );
    }
    // the hops
    const hop = (a: number, b: number, u: number, label: string, k: string) => {
      if (u <= 0.01) return;
      const x1 = slotX(a);
      const x2 = slotX(b);
      const lift = arcLift(Math.abs(x2 - x1));
      const len = Math.abs(x2 - x1) * 1.5 + lift;
      const peak = ARCY - lift / 2;
      const ly = peak < 90 ? peak + 34 : peak - 24;
      nodes.push(
        <g key={k}>
          <path d={arcPath(x1, x2, ARCY, lift)} fill="none" stroke={FIRE} strokeWidth={14} opacity={0.18} />
          <path d={arcPath(x1, x2, ARCY, lift)} fill="none" stroke={FIRE} strokeWidth={6} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - u)} />
          {label !== '' && (
            <Txt x={(x1 + x2) / 2} y={ly} size={28} weight={800} fill={FIRE} opacity={clamp01(u * 2 - 1)}>
              {label}
            </Txt>
          )}
        </g>,
      );
    };
    hop(0, 8, s.get(scene.hop08), '0.47 · 1 hop', 'h08');
    hop(2, 4, s.get(scene.hop24), '0.47 · 1 hop', 'h24');
    const dist = s.get(scene.dist);
    const content = s.get(scene.content);
    if (content > 0.01 || dist > 0.01) {
      nodes.push(
        <Txt key="content" x={1236} y={84} size={28} weight={800} fill={INK} anchor="end" opacity={content}>
          content decides
        </Txt>,
        <Txt key="dist" x={1236} y={124} size={24} weight={700} fill={SOFT} anchor="end" opacity={dist}>
          distance costs nothing
        </Txt>,
      );
    }
    const zero = s.get(scene.zero);
    const even = s.get(scene.even);
    if (zero > 0.01 || even > 0.01)
      nodes.push(
        <Txt key="blank" x={slotX(1)} y={140} size={26} weight={700} fill={FIRE} opacity={s.get(scene.q1)}>
          blank sky (an example)
        </Txt>,
        <Txt key="zero" x={640} y={60} size={28} weight={700} fill={SOFT} opacity={zero}>
          similarity to every patch: 0.00
        </Txt>,
        <Txt key="even" x={1150} y={140} size={28} weight={800} fill={INK} opacity={even}>
          1 ÷ 9 = 0.11
        </Txt>,
      );

    // line 8: the convolution's built-in window, and data
    if (splitU > 0.01) {
      const convU = s.get(scene.conv);
      const learned = s.get(scene.learned);
      const cx0 = 90;
      const cy0 = 150;
      const cc = 24;
      nodes.push(
        <g key="conv" opacity={splitU}>
          <Plate uid={UID} x={cx0} y={cy0} w={12 * cc} h={12 * cc} pad={8} />
          <CellGrid x={cx0} y={cy0} cell={cc} grid={IMG} color={pixColor} gap={2} rx={2} alpha={(r, c) => (convU > 0.01 && (r < 4 || r > 6 || c < 4 || c > 6) ? 1 - 0.65 * convU : 1)} />
          <WindowBox uid={UID} x={cx0 + 4 * cc} y={cy0 + 4 * cc} w={3 * cc} h={3 * cc} opacity={convU} />
          <Txt x={cx0 + 6 * cc} y={cy0 - 36} size={30} weight={800} fill={WIN} opacity={convU}>
            convolution: built in
          </Txt>
          <Txt x={cx0 + 6 * cc} y={cy0 + 12 * cc + 40} size={24} fill={SOFT} opacity={convU}>
            near pixels matter
          </Txt>
          <Txt x={700 + 4 * 58} y={92} size={30} weight={800} fill={TEAL_LIT} opacity={learned}>
            transformer: learned
          </Txt>
          {PAIRS.map(([a, b], i) => {
            const x1 = slotX(a);
            const x2 = slotX(b);
            return <path key={i} d={arcPath(x1, x2, 236, arcLift(Math.abs(x2 - x1) * 1.4, 110))} fill="none" stroke={FIRE} strokeWidth={1.4} opacity={0.35 * learned} />;
          })}
        </g>,
      );
    }
    // the stack of example images: data
    const data = s.get(scene.data);
    if (data > 0.05) {
      const n = Math.floor(data);
      const cards: ReactNode[] = [];
      for (let k = 0; k < n; k++)
        cards.push(<rect key={k} x={1130 - (k % 2) * 4} y={490 - k * 15} width={70} height={52} rx={6} fill="#1b2729" stroke={k % 3 === 0 ? FIRE : '#5a6a6e'} strokeWidth={2} />);
      nodes.push(
        <g key="data">
          {cards}
          <Txt x={1165} y={576} size={26} weight={800} fill={INK} opacity={clamp01(data)}>
            costs data
          </Txt>
        </g>,
      );
    }
    // line 9: near first, then far, then the long one
    const near = s.get(scene.near);
    const farther = s.get(scene.farther);
    const longArc = s.get(scene.longArc);
    if (near > 0.01 || farther > 0.01) {
      const arcs: ReactNode[] = [];
      for (let i = 0; i < 8; i++) {
        const x1 = slotX(i);
        const x2 = slotX(i + 1);
        arcs.push(<path key={`n${i}`} d={arcPath(x1, x2, ARCY, 70)} fill="none" stroke={FIRE} strokeWidth={3} opacity={near * (1 - 0.6 * farther)} strokeDasharray={200} strokeDashoffset={200 * (1 - near)} />);
      }
      const longs: [number, number][] = [
        [0, 4],
        [2, 7],
        [1, 6],
        [3, 8],
      ];
      longs.forEach(([a, b], i) => {
        const u = clamp01(farther * 4 - i);
        const x1 = slotX(a);
        const x2 = slotX(b);
        arcs.push(<path key={`f${i}`} d={arcPath(x1, x2, ARCY, arcLift(Math.abs(x2 - x1)))} fill="none" stroke={FIRE} strokeWidth={3} opacity={u * 0.8} />);
      });
      nodes.push(
        <g key="ln">{arcs}</g>,
        <Txt key="early" x={70} y={490} size={26} anchor="start" weight={700} fill={INK} opacity={near}>
          early layers: some heads look near
        </Txt>,
        <Txt key="deep" x={70} y={530} size={26} anchor="start" weight={700} fill={INK} opacity={farther}>
          deeper layers: look farther
        </Txt>,
        <Txt key="sketch" x={70} y={570} size={22} anchor="start" fill={DIM} opacity={near}>
          a sketch, not measured · a head = one attention pattern
        </Txt>,
      );
    }
    hop(0, 8, longArc, '', 'long');

    // line 10: the finale: one hop beside a tower of six keyholes
    const finale = s.get(scene.finale);
    const spread = s.get(scene.spread);
    if (spread > 0.01) {
      nodes.push(
        <g key="spread">
          {PAIRS.map(([a, b], i) => {
            const x1 = slotX(a);
            const x2 = slotX(b);
            return <path key={i} d={arcPath(x1, x2, ARCY, arcLift(Math.abs(x2 - x1)))} fill="none" stroke={FIRE} strokeWidth={1.5} opacity={0.4 * spread} />;
          })}
        </g>,
      );
    }
    if (finale > 0.01) {
      hop(0, 8, finale, '1 hop', 'fin');
      const tx = 1150;
      const tw = 66;
      nodes.push(
        <g key="tower" opacity={clamp01(finale * 2)}>
          {Array.from({ length: 6 }, (_, k) => {
            const u = clamp01(finale * 6 - k);
            const y = 470 - k * 34;
            return (
              <g key={k} opacity={u}>
                <rect x={tx - tw / 2} y={y - 22} width={tw} height={44} rx={6} fill="#141b1c" stroke={WIN} strokeWidth={3} transform={`skewX(-20)`} style={{ transformOrigin: `${tx}px ${y}px` }} />
                {[1, 2].map((q) => (
                  <line key={q} x1={tx - tw / 2 + (q * tw) / 3} x2={tx - tw / 2 + (q * tw) / 3} y1={y - 22} y2={y + 22} stroke={WIN} strokeWidth={1.5} opacity={0.6} transform={`skewX(-20)`} style={{ transformOrigin: `${tx}px ${y}px` }} />
                ))}
              </g>
            );
          })}
          <Txt x={tx} y={260} size={30} weight={800} fill={WIN}>
            6 layers
          </Txt>
          <Txt x={tx} y={530} size={22} fill={SOFT}>
            of 3 × 3 keyholes
          </Txt>
          <Txt x={560} y={520} size={28} weight={700} fill={SOFT}>
            9 patches, 81 scores
          </Txt>
        </g>,
      );
    }
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageGlow uid={UID} />
      <Camera {...cam}>{nodes}</Camera>
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
