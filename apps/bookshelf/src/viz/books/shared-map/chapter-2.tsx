// The Shared Map, chapter 2: the language model reads a row of pieces and one blank slot at the end; what its last
// layer holds at the slot becomes a point on the sphere, closeness is the score, and a batch of pairs is scored every
// sentence against every photo, each sentence pulled to its own photo and pushed from the rest.
import { geoDistance } from 'd3';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Cloud,
  Example,
  GOLD,
  GREY,
  Globe,
  GlobeDefs,
  GlobeDot,
  Label,
  MUTE,
  Model,
  NumberColumn,
  PINK,
  TEAL,
  TXT,
  Tile,
  arcPath,
  bump,
  clamp,
  glide,
  lerp,
  lerpP,
  mix,
  offset,
  onGlobe,
  ringPath,
  stag,
  view,
} from './cast';
import type { P, TileKind } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'shared-map-2';
const RATE = 0.4;
const F = (t: number) => -RATE * t; // the longitude facing us at time t
const DEG = 180 / Math.PI;

// ── the row of pieces (an example): two words, a picture piece, three words, a frame
const ROW: { kind: TileKind; word?: string }[] = [
  { kind: 'word', word: 'a' },
  { kind: 'word', word: 'rabbit' },
  { kind: 'pic' },
  { kind: 'word', word: 'in' },
  { kind: 'word', word: 'the' },
  { kind: 'word', word: 'grass' },
  { kind: 'frame' },
];
const TS = 46;
const tileW = (t: { kind: TileKind; word?: string }) =>
  t.kind === 'word' ? Math.max(TS, (t.word ?? '').length * TS * 0.32 + TS * 0.5) : TS;
const ROW_Y = 330;
const ROW_X: number[] = (() => {
  const xs: number[] = [];
  let x = 56;
  for (const t of ROW) {
    const w = tileW(t);
    xs.push(x + w / 2);
    x += w + 9;
  }
  xs.push(x + TS / 2); // the blank slot
  return xs;
})();
const SLOT_X = ROW_X[ROW.length];
const MODEL_X = 735;
const LAST_X = MODEL_X + 3 * 24; // the last layer
const OUT_X = 905; // where the list of numbers stands, out of the last layer
// more of the list, under the slot (the same made-up values in every frame)
const STRINGS = ['+0.12 −0.48 …', '−0.07 +0.91 …'];
// a loose pile before the row lines up
const PILE: P[] = [
  [120, 230],
  [250, 420],
  [330, 215],
  [90, 405],
  [430, 300],
  [200, 300],
  [380, 430],
];
const PILE_ROT = [-14, 9, -6, 12, -9, 5, -12];

// ── points on the sphere
const ARROW_AT: P = [F(35) + 72, 20];
const SCATTER: { at: P; c: string }[] = [
  { at: [F(42) - 40, 30], c: GOLD },
  { at: [F(42) - 10, -26], c: TEAL },
  { at: [F(42) + 36, 8], c: PINK },
  { at: [F(42) - 52, -8], c: TEAL },
  { at: [F(42) + 14, 44], c: GOLD },
  { at: [F(42) + 50, -30], c: GOLD },
  { at: [F(42) - 26, 52], c: PINK },
  { at: [F(42) + 4, 6], c: TEAL },
];
const A: P = [F(46) - 16, 16];
const B: P = offset(A, 10, -6);
const C: P = [F(46) + 44, -24];

// ── a batch of five pairs (an example): sentence 0 at the centre, four more around it
const BC: P = [F(66), 4];
const ROT = (a: number) => (a * Math.PI) / 180;
const G: P[] = [BC];
const T0: P[] = [offset(BC, 13, -5)];
for (let i = 1; i <= 4; i++) {
  const a = ROT(20 + 90 * (i - 1));
  const g = offset(BC, 31 * Math.cos(a), 31 * Math.sin(a));
  G.push(g);
  T0.push(offset(g, 12 * Math.cos(a + ROT(115)), 12 * Math.sin(a + ROT(115))));
}
// pulled in: photo 0 touches sentence 0. pushed: the other photos move out from sentence 0.
const T0_TOUCH: P = offset(BC, 5, -1.2);
const PUSHED: P[] = T0.map((t, i) => (i === 0 ? T0_TOUCH : glide(BC, t, 1.38)));
// then every other sentence finishes beside its own photo
const G_TOUCH: P[] = G.map((g, i) => (i === 0 ? g : glide(PUSHED[i], g, 5 / (geoDistance(PUSHED[i], g) * DEG))));
// how close each sentence is to each photo before training moves them: short arcs bright, long arcs dim
const ARC_W: number[][] = G.map((g) =>
  T0.map((t) => {
    const d = geoDistance(g, t) * DEG;
    return clamp(1 - (d - 10) / 38);
  }),
);
// the grey ring of wrong answers around the pair, at the end
const RING: P[] = Array.from({ length: 12 }, (_, i) => {
  const b = (i / 12) * 2 * Math.PI + 0.2;
  const d = 15 + (i % 2) * 2.5;
  return offset(BC, d * Math.cos(b), d * Math.sin(b));
});
const LEGEND = [
  { c: GOLD, name: 'sentence', x: 832 },
  { c: TEAL, name: 'photo', x: 972 },
  { c: PINK, name: 'video', x: 1078 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const spin = tl.channel('spin', 0);
  const g = tl.channel('g', { x: 640, y: 318, r: 262 });
  const model = tl.channel('model', 0);
  const qwen = tl.channel('qwen', 0);
  const lms = tl.channel('lms', 0);
  const tiles = tl.channel('tiles', 0);
  const order = tl.channel('order', 0);
  const orderLbl = tl.channel('orderLbl', 0);
  const sweepRow = tl.channel('sweepRow', -1);
  const slot = tl.channel('slot', 0);
  const slotLbl = tl.channel('slotLbl', 0);
  const reads = tl.channel('reads', -1);
  const look = tl.channel('look', 0);
  const layers = tl.channel('layers', -1);
  const last = tl.channel('last', 0);
  const pour = tl.channel('pour', 0);
  const embLbl = tl.channel('embLbl', 0);
  const strings = tl.channel('strings', 0);
  const phaseA = tl.channel('phaseA', 1);
  const fly = tl.channel('fly', 0);
  const len = tl.channel('len', 1.6);
  const arrowO = tl.channel('arrowO', 0);
  const arrowDot = tl.channel('arrowDot', 1);
  const lenLbl = tl.channel('lenLbl', 0);
  const scatter = tl.channel('scatter', 0);
  const abc = tl.channel('abc', 0);
  const arcs = tl.channel('arcs', 0);
  const closeLbl = tl.channel('closeLbl', 0);
  const pairs = tl.channel('pairs', 0);
  const names = tl.channel('names', 0);
  const photoName = tl.channel('photoName', 0);
  const ringB = tl.channel('ringB', 0);
  const weave = tl.channel('weave', 0);
  const weaveLbl = tl.channel('weaveLbl', 0);
  const others = tl.channel('others', 1);
  const own = tl.channel('own', 0);
  const row0 = tl.channel('row0', 1);
  const pull0 = tl.channel('pull0', 0);
  const push = tl.channel('push', 0);
  const pullLbl = tl.channel('pullLbl', 0);
  const pushLbl = tl.channel('pushLbl', 0);
  const cl = tl.channel('cl', 0);
  const rest = tl.channel('rest', 0);
  const wrong = tl.channel('wrong', 0);
  const supply = tl.channel('supply', 0);
  const batchOut = tl.channel('batchOut', 0);
  const cloud = tl.channel('cloud', 0);
  const stage1 = tl.channel('stage1', 0);
  const legend = [0, 1, 2].map((i) => tl.channel(`legend${i}`, 0));
  const flash = tl.channel('flash', 0);
  const focus = tl.channel('focus', 0);
  const bring = tl.channel('bring', 0);
  const fence = tl.channel('fence', 0);
  const ring = tl.channel('ring', 0);
  const ringPulse = tl.channel('ringPulse', 0);
  const which = tl.channel('which', 0);

  tl.tween(spin, RATE * D, { at: 0, dur: D, ease: ease.linear });

  // 0 · Qwen: a family of language models that already read everything
  tl.tween(g, { x: 1122, y: 330, r: 128 }, { at: 0, dur: 1.5, ease: ease.move });
  tl.tween(model, 1, { at: voice.on(0, 'Qwen') - 0.15, dur: 0.8, ease: ease.enter });
  tl.tween(qwen, 1, { at: voice.on(0, 'Qwen'), dur: 0.5, ease: ease.enter });
  tl.tween(lms, 1, { at: voice.on(0, 'language models'), dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 1, { at: voice.on(0, 'text'), dur: 2.2, ease: ease.linear });

  // 1 · in the order you gave them
  tl.tween(order, 1, { at: voice.on(1, 'goes'), dur: 2.4, ease: ease.move });
  tl.tween(sweepRow, ROW.length + 1, { at: voice.on(1, 'in the order'), dur: 1.2, ease: ease.linear });
  tl.tween(orderLbl, 1, { at: voice.on(1, 'in the order'), dur: 0.5, ease: ease.enter });

  // 2 · one blank slot that sees everything before it
  tl.tween(orderLbl, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(slot, 1, { at: voice.on(2, 'blank slot'), dur: 0.6, ease: ease.pop });
  tl.tween(slotLbl, 1, { at: voice.on(2, 'blank slot') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(reads, ROW.length + 1.5, { at: voice.on(2, 'left'), dur: 1.0, ease: ease.linear });
  tl.tween(look, 1, { at: voice.on(2, 'see everything'), dur: 1.2, ease: ease.draw });

  // 3 · the row stays put; the layers light one after another; the last layer's list of numbers comes out
  tl.tween(look, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(slotLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(layers, 7.6, { at: voice.at(3), dur: voice.after(3, 'last layer') - voice.at(3), ease: ease.linear });
  tl.tween(last, 1, { at: voice.on(3, 'last layer'), dur: 0.5, ease: ease.enter });
  tl.tween(pour, 1, { at: voice.on(3, 'last layer') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(embLbl, 1, { at: voice.on(3, 'answer'), dur: 0.5, ease: ease.enter });
  tl.tween(strings, 1, { at: voice.on(3, 'list of numbers') - 0.05, dur: 0.9, ease: ease.linear });

  // 4 · scaled to length one, it lands on the sphere
  tl.tween(phaseA, 0, { at: voice.at(4), dur: 0.7, ease: ease.enter });
  tl.tween(g, { x: 640, y: 330, r: 250 }, { at: voice.at(4), dur: 1.3, ease: ease.move });
  tl.tween(fly, 1, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(arrowO, 1, { at: voice.at(4) + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(len, 1, { at: voice.on(4, 'scaled'), dur: 1.4, ease: ease.move });
  tl.tween(lenLbl, 1, { at: voice.on(4, 'length one'), dur: 0.5, ease: ease.enter });
  tl.tween(arrowO, 0, { at: voice.on(4, 'every input'), dur: 0.6, ease: ease.enter });
  tl.tween(lenLbl, 0, { at: voice.on(4, 'every input'), dur: 0.5, ease: ease.enter });
  tl.tween(scatter, 1, { at: voice.on(4, 'same sphere') - 0.1, dur: 0.5, ease: ease.pop });

  // 5 · closeness is the score
  tl.tween(scatter, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(abc, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(arrowDot, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(arcs, 1, { at: voice.on(5, 'closeness'), dur: 1.0, ease: ease.draw });
  tl.tween(closeLbl, 1, { at: voice.on(5, 'near each other'), dur: 0.5, ease: ease.enter });

  // 6 · pairs; a batch; every sentence scored against every photo
  tl.tween(abc, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(closeLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(g, { x: 640, y: 352, r: 240 }, { at: voice.at(6), dur: 1.2, ease: ease.move });
  tl.tween(pairs, 1, { at: voice.on(6, 'pairs') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(names, 1, { at: voice.on(6, 'sentence'), dur: 0.5, ease: ease.enter });
  tl.tween(photoName, 1, { at: voice.on(6, 'true photo'), dur: 0.5, ease: ease.enter });
  tl.tween(ringB, 1, { at: voice.on(6, 'batch'), dur: 0.9, ease: ease.draw });
  tl.tween(names, 0, { at: voice.on(6, 'scores'), dur: 0.4, ease: ease.enter });
  tl.tween(photoName, 0, { at: voice.on(6, 'scores'), dur: 0.4, ease: ease.enter });
  tl.tween(weave, 5, { at: voice.on(6, 'scores'), dur: voice.end(6) - voice.on(6, 'scores') + 0.2, ease: ease.linear });
  tl.tween(weaveLbl, 1, { at: voice.on(6, 'every sentence'), dur: 0.5, ease: ease.enter });

  // 7 · own photo outscores the rest: pull the pair together, push the other photos away
  tl.tween(weaveLbl, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(others, 0, { at: voice.at(7) + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(own, 1, { at: voice.on(7, 'outscores'), dur: 0.7, ease: ease.enter });
  tl.tween(row0, 0, { at: voice.on(7, 'pulls'), dur: 0.6, ease: ease.enter });
  tl.tween(pull0, 1, { at: voice.on(7, 'pulls'), dur: 1.1, ease: ease.move });
  tl.tween(pullLbl, 1, { at: voice.on(7, 'pulls'), dur: 0.5, ease: ease.enter });
  tl.tween(push, 1, { at: voice.on(7, 'pushes'), dur: 1.1, ease: ease.move });
  tl.tween(pushLbl, 1, { at: voice.on(7, 'pushes'), dur: 0.5, ease: ease.enter });
  tl.tween(own, 0, { at: voice.on(7, 'pushes'), dur: 0.6, ease: ease.enter });

  // 8 · contrastive learning: every pair finishes; the rest of the batch are the wrong answers
  tl.tween(pullLbl, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(pushLbl, 0, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(cl, 1, { at: voice.on(8, 'contrastive'), dur: 0.6, ease: ease.enter });
  tl.tween(rest, 1, { at: voice.at(8), dur: 1.4, ease: ease.move });
  tl.tween(wrong, 1, { at: voice.on(8, 'wrong answers'), dur: 0.6, ease: ease.enter });
  tl.tween(supply, 1, { at: voice.on(8, 'batch'), dur: 1.0, ease: ease.linear });

  // 9 · several hundred million pairs fill the map
  tl.tween(cl, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(wrong, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(ringB, 0, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  tl.tween(batchOut, 1, { at: voice.at(9) + 0.2, dur: 1.0, ease: ease.enter });
  tl.tween(g, { x: 450, y: 330, r: 245 }, { at: voice.at(9), dur: 1.4, ease: ease.move });
  tl.tween(cloud, 1, { at: voice.on(9, 'several') - 0.2, dur: voice.end(9) - voice.on(9, 'several') + 0.4, ease: ease.linear });
  tl.tween(stage1, 1, { at: voice.on(9, 'several'), dur: 0.6, ease: ease.enter });
  ['words', 'photos', 'video'].forEach((w, i) => tl.tween(legend[i], 1, { at: voice.on(9, w), dur: 0.5, ease: ease.enter }));

  // 10 · a strong starting map; how a batch is built decides which photos count as wrong answers
  tl.tween(flash, 1, { at: voice.on(10, 'strong'), dur: 1.2, ease: ease.linear });
  tl.tween(focus, 1, { at: voice.on(10, 'But'), dur: 1.0, ease: ease.move });
  tl.tween(bring, 1, { at: voice.on(10, 'But'), dur: 0.8, ease: ease.enter });
  tl.tween(fence, 1, { at: voice.on(10, 'batch'), dur: 0.9, ease: ease.draw });
  tl.tween(which, 1, { at: voice.on(10, 'which'), dur: 0.5, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(10, 'wrong answers') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(ringPulse, 1, { at: voice.on(10, 'wrong answers') + 0.25, dur: 0.8, ease: ease.linear });

  return {
    tl, spin, g, model, qwen, lms, tiles, order, orderLbl, sweepRow, slot, slotLbl, reads, look, layers, last, pour,
    embLbl, strings, phaseA, fly, len, arrowO, arrowDot, lenLbl, scatter, abc, arcs, closeLbl, pairs, names, photoName, ringB,
    weave, weaveLbl, others, own, row0, pull0, push, pullLbl, pushLbl, cl, rest, wrong, supply, batchOut, cloud,
    stage1, legend, flash, focus, bring, fence, ring, ringPulse, which,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const spin = s.get(S.spin);
  const g = s.get(S.g);
  const v = view(g.x, g.y, g.r, spin);

  // ── phase A: the reader
  const phaseA = s.get(S.phaseA);
  const model = s.get(S.model) * phaseA;
  const tiles = s.get(S.tiles);
  const order = s.get(S.order);
  const sweepRow = s.get(S.sweepRow);
  const slot = s.get(S.slot);
  const reads = s.get(S.reads);
  const look = s.get(S.look);
  const last = s.get(S.last);
  const pour = s.get(S.pour);
  const fly = s.get(S.fly);

  // the arrow on the sphere
  const len = s.get(S.len);
  const arrowO = s.get(S.arrowO);
  const tip = onGlobe(v, ARROW_AT[0], ARROW_AT[1]);
  const tx = v.cx + (tip.x - v.cx) * len;
  const ty = v.cy + (tip.y - v.cy) * len;
  const colX = lerp(lerp(LAST_X, OUT_X, pour), v.cx, fly);
  const colY = lerp(ROW_Y - 10, v.cy, fly);
  const landed = clamp((1.08 - len) / 0.08); // the tip has touched the surface

  // ── phase B: points
  const abc = s.get(S.abc);
  const arcs = s.get(S.arcs);
  const pairs = s.get(S.pairs);
  const pull0 = s.get(S.pull0);
  const push = s.get(S.push);
  const rest = s.get(S.rest);
  const wrong = s.get(S.wrong);
  const batchOut = s.get(S.batchOut);
  const focus = s.get(S.focus);
  const ringB = s.get(S.ringB);
  const supply = s.get(S.supply);
  const weave = s.get(S.weave);
  const others = s.get(S.others);
  const own = s.get(S.own);
  const row0 = s.get(S.row0);
  const tealAt = (i: number): P => (i === 0 ? glide(T0[0], T0_TOUCH, pull0) : glide(T0[i], PUSHED[i], push));
  const goldAt = (i: number): P => (i === 0 ? G[0] : glide(G[i], G_TOUCH[i], rest));
  const batchO = 1 - batchOut;
  const pair0O = Math.max(batchO, s.get(S.bring));

  return (
    <g>
      <GlobeDefs id={ID} />
      <Globe id={ID} v={v} />
      {/* a strong starting map: the whole sphere brightens once */}
      {s.get(S.flash) > 0 && s.get(S.flash) < 1 && (
        <circle cx={v.cx} cy={v.cy} r={v.r} fill={TEAL} opacity={0.14 * bump(s.get(S.flash))} stroke={TEAL} strokeWidth={4} strokeOpacity={0.6 * bump(s.get(S.flash))} />
      )}
      <Cloud v={v} fill={s.get(S.cloud)} o={1 - 0.7 * focus} />

      {/* ── 0–3 the reader */}
      {model > 0.001 && (
        <g>
          <Model id={ID} x={MODEL_X} y={ROW_Y} h={330} gap={24} o={model} sweep={s.get(S.layers)} last={last} />
          <Label x={MODEL_X} y={ROW_Y - 165 - 66} size={40} weight={700} color={TXT} o={model * s.get(S.qwen)}>
            Qwen
            <tspan fontSize={26} fontWeight={500} fill="#c7d3d6">{' (said “chwen”)'}</tspan>
          </Label>
          <Label x={MODEL_X} y={ROW_Y - 165 - 28} size={24} weight={500} color="#c7d3d6" o={model * s.get(S.lms)}>
            language models
          </Label>
        </g>
      )}
      {phaseA > 0.001 &&
        ROW.map((t, i) => {
          const appear = t.kind === 'word' ? clamp(tiles * 3) : t.kind === 'pic' ? clamp(tiles * 3 - 0.9) : clamp(tiles * 2.4 - 1.4);
          const u = stag(order, i, ROW.length, 0.45);
          const p = lerpP(PILE[i], [ROW_X[i], ROW_Y], u);
          const rot = PILE_ROT[i] * (1 - u);
          const hl = Math.max(
            sweepRow >= 0 ? clamp(1 - Math.abs(sweepRow - i - 0.5) / 1.2) : 0,
            reads >= 0 ? clamp(1 - Math.abs(reads - i - 0.5) / 1.2) : 0,
          );
          return (
            <g key={i} transform={`rotate(${rot} ${p[0]} ${p[1]})`}>
              {hl > 0.01 && <rect x={p[0] - tileW(t) / 2 - 6} y={p[1] - TS / 2 - 6} width={tileW(t) + 12} height={TS + 12} rx={12} fill="#ffffff" opacity={0.14 * hl} />}
              <Tile id={`${ID}-t${i}`} x={p[0]} y={p[1]} kind={t.kind} word={t.word} s={TS} o={appear * phaseA} piece={1} />
            </g>
          );
        })}
      {/* the row's name and the "an example" note */}
      <Label x={(ROW_X[0] + ROW_X[ROW.length - 1]) / 2} y={ROW_Y + 64} size={26} o={s.get(S.orderLbl) * phaseA}>
        same order as the input
      </Label>
      <Example x={ROW_X[0] - 20} y={ROW_Y - 58} anchor="start" o={clamp(order * 2) * phaseA} />
      {/* each earlier piece looks into the slot; none look back */}
      {look > 0.01 &&
        ROW.map((_, i) => {
          const x0 = ROW_X[i];
          const x1 = SLOT_X;
          const h = 30 + (x1 - x0) * 0.32;
          const d = `M${x0},${ROW_Y - TS / 2 - 4} Q${(x0 + x1) / 2},${ROW_Y - TS / 2 - 4 - h * 2} ${x1},${ROW_Y - TS / 2 - 6}`;
          const u = stag(look, ROW.length - 1 - i, ROW.length, 0.5);
          return <path key={i} d={d} fill="none" stroke={TEAL} strokeWidth={2.2} opacity={0.8 * phaseA} pathLength={1} strokeDasharray={`${u} 1`} />;
        })}
      {/* the blank slot: it glows once the last layer holds its answer */}
      {slot > 0.001 && phaseA > 0.001 && (
        <g transform={`translate(${SLOT_X},${ROW_Y}) scale(${lerp(1.5, 1, Math.min(1, slot))})`} opacity={clamp(slot * 2) * phaseA}>
          <circle r={44} fill={TEAL} opacity={0.1 + 0.14 * last} />
          <rect x={-TS / 2} y={-TS / 2} width={TS} height={TS} rx={8} fill={mix('#0d1517', TEAL, last * 0.55)} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="6 5" />
        </g>
      )}
      <Label x={SLOT_X} y={ROW_Y + 62} size={28} o={s.get(S.slotLbl) * phaseA}>
        blank slot
      </Label>
      {/* the last layer's list of numbers (the same values in every frame), then an arrow from the sphere's centre */}
      {pour > 0.001 && fly < 1 && (
        <g>
          <g opacity={pour * (1 - fly)}>
            <rect x={colX - 50} y={colY - 80} width={100} height={160} rx={12} fill="#0f2a2a" stroke={TEAL} strokeWidth={2.5} />
            <NumberColumn x={colX} y={colY} rows={6} size={21} tick={-1} color={TEAL} seed={5} />
          </g>
          <Label x={OUT_X + 14} y={ROW_Y - 10 - 110} size={28} o={s.get(S.embLbl) * phaseA}>
            the embedding
          </Label>
          <Example x={OUT_X} y={ROW_Y - 10 + 106} o={pour * phaseA} />
          {/* the list goes on: faint strings of more numbers drop out of the slot */}
          {STRINGS.map((t, i) => {
            const u = clamp(s.get(S.strings) * 2 - i);
            return (
              <Label key={i} x={SLOT_X - 8} y={ROW_Y + 68 + i * 34 - 20 * (1 - u)} anchor="end" size={21} mono weight={500} color={TEAL} o={0.7 * u * (1 - fly)}>
                {t}
              </Label>
            );
          })}
        </g>
      )}
      {arrowO > 0.001 && (
        <g opacity={arrowO}>
          <line x1={v.cx} y1={v.cy} x2={tx} y2={ty} stroke={TXT} strokeWidth={4} strokeLinecap="round" />
          <circle cx={v.cx} cy={v.cy} r={5} fill={TXT} />
          <circle cx={tx} cy={ty} r={7} fill={TXT} opacity={1 - landed} />
          <Label x={(v.cx + tx) / 2 + 18} y={(v.cy + ty) / 2 + 34} anchor="start" size={34} weight={700} o={s.get(S.lenLbl)}>
            length = 1
          </Label>
        </g>
      )}
      <GlobeDot v={v} at={ARROW_AT} color={GOLD} half={TEAL} o={landed * s.get(S.arrowDot)} glow={1 + bump(landed) * 1.5} />

      {/* 4 · every input is a point on the same sphere */}
      {SCATTER.map((d, i) => (
        <GlobeDot key={i} v={v} at={d.at} color={d.c} o={clamp(s.get(S.scatter) * 1.5 - i * 0.06)} />
      ))}

      {/* 5 · closeness is the score */}
      {abc > 0.001 && (
        <g opacity={abc}>
          <path d={arcPath(v, A, B)} fill="none" stroke={TXT} strokeWidth={4} pathLength={1} strokeDasharray={`${arcs} 1`} opacity={0.95} />
          <path d={arcPath(v, A, C)} fill="none" stroke={TXT} strokeWidth={2} pathLength={1} strokeDasharray={`${arcs} 1`} opacity={0.28} />
          <GlobeDot v={v} at={A} color={GOLD} glow={1 + arcs * 0.6} />
          <GlobeDot v={v} at={B} color={TEAL} glow={1 + arcs * 0.6} />
          <GlobeDot v={v} at={C} color={PINK} glow={0.4} o={0.75} />
          {(() => {
            const m = onGlobe(v, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
            return (
              <Label x={m.x - 10} y={m.y - 58} size={34} weight={700} o={s.get(S.closeLbl)}>
                close = match
              </Label>
            );
          })()}
        </g>
      )}

      {/* 6–8 · a batch of five pairs */}
      {pairs > 0.001 && pair0O > 0.001 && (
        <g>
          {batchO > 0.001 && (
            <g opacity={batchO}>
              <path d={ringPath(v, BC, 55)} fill="none" stroke={TXT} strokeWidth={2} pathLength={1} strokeDasharray={`${ringB} 1`} opacity={0.4 + 0.4 * bump(supply)} />
              {/* every sentence against every photo: short arcs bright, long arcs dim */}
              {weave > 0 &&
                G.map((_, j) =>
                  T0.map((_t, k) => {
                    const draw = clamp((weave - j * 0.8) / 1.0);
                    if (draw <= 0) return null;
                    const w = ARC_W[j][k];
                    const isOwn = j === 0 && k === 0;
                    const keep = j === 0 ? (isOwn ? 1 : row0) : others;
                    const bright = isOwn ? lerp(0.22 + 0.75 * w ** 1.4, 1, own) : (0.22 + 0.75 * w ** 1.4) * (j === 0 ? 1 - 0.7 * own : 1);
                    const o = keep * bright * (isOwn ? 1 - push : 1);
                    if (o <= 0.01) return null;
                    return (
                      <path
                        key={`${j}-${k}`}
                        d={arcPath(v, goldAt(j), tealAt(k))}
                        fill="none"
                        stroke={isOwn && own > 0 ? mix(TXT, GOLD, own) : TXT}
                        strokeWidth={1.2 + 2.2 * w + (isOwn ? 2 * own : 0)}
                        strokeLinecap="round"
                        pathLength={1}
                        strokeDasharray={`${draw} 1`}
                        opacity={o}
                      />
                    );
                  }),
                )}
              {/* each sentence tied to its own photo by a faint line, until training moves them */}
              {G.map((_, i) => {
                const tie = clamp(pairs * 1.6 - i * 0.12) * (1 - clamp(weave)) * 0.55;
                if (tie <= 0.01) return null;
                return <path key={i} d={arcPath(v, goldAt(i), tealAt(i))} fill="none" stroke={GOLD} strokeWidth={1.6} strokeDasharray="3 6" opacity={tie} />;
              })}
              {G.map((_, i) => {
                if (i === 0) return null;
                const a = clamp(pairs * 1.6 - i * 0.12);
                const grey = Math.max(push * 0.45, wrong * 0.85);
                return (
                  <g key={i} opacity={a}>
                    <GlobeDot v={v} at={goldAt(i)} color={GOLD} r={10} glow={0.6} />
                    <GlobeDot v={v} at={tealAt(i)} color={mix(TEAL, GREY, grey)} r={10} glow={0.6 + wrong * 0.6} />
                  </g>
                );
              })}
              {/* shoves outward on "pushes the other photos away" */}
              {push > 0.01 && push < 1 &&
                T0.map((t, i) => {
                  if (i === 0) return null;
                  const tp = tealAt(i);
                  return <path key={i} d={arcPath(v, glide(BC, tp, 0.6), tp)} fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.6 * bump(push)} />;
                })}
            </g>
          )}
          {/* sentence 0 and its photo */}
          {(() => {
            const a = clamp(pairs * 1.6) * pair0O;
            const gs = onGlobe(v, G[0][0], G[0][1]);
            const tp = tealAt(0);
            const ps = onGlobe(v, tp[0], tp[1]);
            return (
              <g opacity={a}>
                <GlobeDot v={v} at={G[0]} color={GOLD} r={11} glow={1 + 0.8 * own} />
                <GlobeDot v={v} at={tp} color={TEAL} r={11} glow={1 + 0.8 * own} />
                <Label x={gs.x - 22} y={gs.y - 8} anchor="end" size={26} color={GOLD} o={s.get(S.names)}>
                  sentence
                </Label>
                <Label x={ps.x + 22} y={ps.y + 8} anchor="start" size={26} color={TEAL} o={s.get(S.photoName)}>
                  its photo
                </Label>
                <Label x={gs.x + 14} y={gs.y + 46} size={26} weight={700} o={s.get(S.pullLbl)}>
                  pull the match in
                </Label>
              </g>
            );
          })()}
          {batchO > 0.001 && (() => {
            const rb = onGlobe(v, ...offset(BC, 36, 44));
            const w = onGlobe(v, PUSHED[4][0], PUSHED[4][1]);
            const ex = onGlobe(v, ...offset(BC, -40, -40));
            return (
              <g opacity={batchO}>
                <Label x={rb.x + 30} y={rb.y - 6} anchor="start" size={32} weight={700} o={ringB * (1 - s.get(S.cl))}>
                  batch
                </Label>
                <Example x={ex.x - 10} y={ex.y + 26} anchor="end" o={clamp(pairs * 2)} />
                <Label x={v.cx} y={v.cy - v.r - 38} size={32} weight={700} o={s.get(S.weaveLbl)}>
                  every sentence × every photo
                </Label>
                <Label x={w.x + 24} y={w.y + 30} anchor="start" size={28} weight={600} color="#d6dde0" o={s.get(S.pushLbl)}>
                  push the rest away
                </Label>
                <Label x={v.cx} y={v.cy - v.r - 38} size={34} weight={700} o={s.get(S.cl)}>
                  contrastive learning
                </Label>
                <Label x={w.x + 24} y={w.y + 30} anchor="start" size={28} weight={600} color="#d6dde0" o={wrong}>
                  wrong answers
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* 9 · several hundred million pairs */}
      <Label x={980} y={200} size={28} weight={600} color="#c7d3d6" o={s.get(S.stage1)}>
        Stage 1
      </Label>
      <Label x={980} y={268} size={54} weight={800} o={s.get(S.stage1)}>
        several hundred
      </Label>
      <Label x={980} y={336} size={54} weight={800} o={s.get(S.stage1)}>
        million pairs
      </Label>
      {LEGEND.map((l, i) => {
        const u = s.get(S.legend[i]);
        if (u <= 0.002) return null;
        return (
          <g key={i} opacity={u}>
            <circle cx={l.x} cy={412} r={8} fill={l.c} />
            <circle cx={l.x} cy={412} r={14} fill={l.c} opacity={0.2} />
            <Label x={l.x + 18} y={412} anchor="start" size={23} weight={600} color={MUTE}>
              {l.name}
            </Label>
          </g>
        );
      })}

      {/* 10 · how a batch is built decides which photos count as wrong answers */}
      <path d={ringPath(v, BC, 26)} fill="none" stroke={TXT} strokeWidth={2} pathLength={1} strokeDasharray={`${s.get(S.fence)} 1`} opacity={0.55 * (s.get(S.fence) > 0 ? 1 : 0)} />
      {s.get(S.ring) > 0.001 && (
        <g>
          {RING.map((r, i) => {
            const u = stag(Math.min(1, s.get(S.ring)), i, RING.length, 0.5);
            const p = bump(clamp(s.get(S.ringPulse) * 1.4 - (i % 4) * 0.08));
            return <GlobeDot key={i} v={v} at={r} r={(7 + p * 3) * Math.max(1, s.get(S.ring))} color={GREY} o={u} glow={0.5 + p * 1.5} />;
          })}
        </g>
      )}
      {(() => {
        const c0 = onGlobe(v, BC[0], BC[1]);
        return (
          <Label x={c0.x} y={c0.y + 150} size={34} weight={700} o={s.get(S.which)}>
            which wrong answers?
          </Label>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
