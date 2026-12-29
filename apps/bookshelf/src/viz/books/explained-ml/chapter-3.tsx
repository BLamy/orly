// Machine Learning, chapter 3: six word tiles — "the cat sat on the mat" — grow Query, Key and Value bars; "sat" compares
// its Query with every Key, the scores become beams of light, the Values blend into a new "sat", and a 6×6 grid shows
// every word doing it at once.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { AMBER, DIM, FONT, Glow, INK, Label, MONO, ROSE, TEAL, Ticket, VIOLET, WordTile, cellColor, clamp, lerp, mix, smooth } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ml-3';

// ───────────────────────── the example (made-up numbers, the book's own) ─────────────────────────
const WORDS = ['the', 'cat', 'sat', 'on', 'the', 'mat'];
const N = 6;
const SAT = 2;
const CAT = 1;
const EMB = [
  [0.3, -0.8, 0.5, 0.1],
  [0.9, 0.4, -0.2, 0.6],
  [0.7, 0.6, 0.8, -0.3],
  [-0.5, 0.2, -0.7, 0.4],
  [0.2, -0.9, 0.4, 0.2],
  [0.8, -0.1, -0.6, 0.7],
];
const Q = [
  [0.4, 0.9, -0.2, 0.1],
  [0.8, -0.3, 0.6, 0.5],
  [1.0, 0.7, -0.4, 0.3],
  [-0.2, 0.5, 0.8, -0.6],
  [0.3, 0.8, -0.1, 0.2],
  [0.6, -0.5, 0.9, 0.4],
];
const K = [
  [0.5, -0.6, 0.3, 0.2],
  [0.9, 0.8, -0.1, 0.4],
  [0.6, 0.2, 0.9, -0.3],
  [-0.4, 0.7, 0.5, 0.8],
  [0.4, -0.7, 0.2, 0.3],
  [0.7, 0.3, -0.5, 0.9],
];
const V = [
  [0.2, 0.5, -0.3, 0.6],
  [0.9, -0.2, 0.7, 0.1],
  [0.4, 0.8, 0.2, -0.5],
  [-0.6, 0.3, 0.5, 0.7],
  [0.3, 0.4, -0.2, 0.5],
  [0.8, -0.4, 0.6, 0.2],
];
// raw scores, one row per word (the book's own, chosen by hand)
const RAW = [
  [1.2, 2.6, 0.4, 0.1, 0.3, 0.5],
  [1.8, 1.4, 2.9, 0.2, 0.1, 0.4],
  [0.3, 3.4, 1.6, 0.8, 0.2, 1.1],
  [0.2, 0.5, 2.2, 1.3, 0.4, 2.9],
  [0.9, 0.3, 0.2, 0.7, 1.1, 3.0],
  [0.4, 0.6, 1.5, 3.1, 2.2, 1.3],
];
const softmax = (r: number[]) => {
  const e = r.map(Math.exp);
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const W = RAW.map(softmax);
const WS = W[SAT]; // 0.03 0.70 0.12 0.05 0.03 0.07
const NEW = [0, 1, 2, 3].map((k) => V.reduce((a, v, j) => a + WS[j] * v[k], 0)); // ≈ [0.72, −0.03, 0.57, 0.10]
const TINT = ['#93c5fd', '#f9a8d4', '#e2e8f0', '#86efac', '#67e8f9', '#fdba74'];
const CAT_PINK = TINT[CAT];

// three learned matrices, made-up shading
const MATS: number[][] = (() => {
  const r = mulberry32(31);
  return [0, 1, 2].map(() => Array.from({ length: 16 }, () => r() * 2 - 1));
})();

// ───────────────────────── layout ─────────────────────────
const TW = 150;
const TX = [275, 449, 623, 797, 971, 1145];
const TY = 174;
const BW = 130;
const QY = 264;
const KY = 290;
const VY = 316;
const STACK = 328; // bottom of the bar stack
const LINE_Y = 474; // where the Values line up and blend
// grid
const GX = (j: number) => 330 + j * 118;
const GY = (i: number) => 286 + i * 42;
const GTW = 108;
// embedding map
const MAP = { x0: 380, x1: 1020, y0: 300, y1: 520 };
const mapX = (v: number) => 700 + v * 270;
const mapY = (v: number) => 418 - v * 86;
// the fan: from sat's stack to every tile's stack
function arcCtrl(j: number): [number, number] {
  const dx = Math.abs(TX[j] - TX[SAT]);
  return [(TX[j] + TX[SAT]) / 2, STACK + 70 + 0.17 * dx];
}
function arcD(j: number): string {
  if (j === SAT) return `M${TX[SAT] - 20},${STACK}C${TX[SAT] - 90},${STACK + 120} ${TX[SAT] + 90},${STACK + 120} ${TX[SAT] + 20},${STACK}`;
  const [cx, cy] = arcCtrl(j);
  return `M${TX[SAT]},${STACK}Q${cx},${cy} ${TX[j]},${STACK}`;
}
const arcMid = (j: number): [number, number] => {
  if (j === SAT) return [TX[SAT], STACK + 90];
  const [cx, cy] = arcCtrl(j);
  return [(TX[SAT] + 2 * cx + TX[j]) / 4, (STACK + 2 * cy + STACK) / 4];
};
const f2 = (v: number) => v.toFixed(2);

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  const tiles = tl.channel('tiles', 0);
  const map = tl.channel('map', 0);
  const nums = tl.channel('nums', 0);
  const tokDef = tl.channel('tokDef', 0);
  const vecs = tl.channel('vecs', 0);
  const walls = tl.channel('walls', 0);
  const fwd = tl.channel('fwd', 0); // sat steps forward
  const mats = tl.channel('mats', 0);
  const qkvSat = tl.channel('qkvSat', 0); // 0..3 bars under sat
  const qkvAll = tl.channel('qkvAll', 0);
  const roles = tl.channel('roles', 0);
  const qAsk = tl.channel('qAsk', 0);
  const kAns = tl.channel('kAns', 0);
  const vLift = tl.channel('vLift', 0);
  const defs = tl.channel('defs', 0);
  const satGlow = tl.channel('satGlow', 0);
  const fan = tl.channel('fan', 0);
  const lineUp = tl.channel('lineUp', 0);
  const scores = tl.channel('scores', 0);
  const beams = tl.channel('beams', 0);
  const stack = tl.channel('stack', 0);
  const seventy = tl.channel('seventy', 0);
  const blend = tl.channel('blend', 0);
  const merge = tl.channel('merge', 0);
  const scaleW = tl.channel('scaleW', 0);
  const intoSat = tl.channel('intoSat', 0);
  const memory = tl.channel('memory', 0);
  const toGrid = tl.channel('toGrid', 0);
  const gridRow = tl.channel('gridRow', 0);
  const gridAll = tl.channel('gridAll', 0);
  const sweep = tl.channel('sweep', 0);
  const diag = tl.channel('diag', 0);
  const count6 = tl.channel('count6', 0);
  const count12 = tl.channel('count12', 0);
  const table = tl.channel('table', 0);
  const soft = tl.channel('soft', 0);
  const diff = tl.channel('diff', 0);
  const blame = tl.channel('blame', 0);

  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · every word starts as a point
  tl.tween(tiles, 1, { at: 0, dur: 1.3, ease: ease.linear });
  tl.tween(map, 1, { at: 0.2, dur: 0.8, ease: ease.enter });

  // 1 · six tokens, six vectors, no context yet
  tl.tween(nums, 1, { at: voice.on(1, 'Six tokens') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tokDef, 1, { at: voice.on(1, 'Six tokens'), dur: 0.5, ease: ease.enter });
  tl.tween(vecs, 1, { at: voice.on(1, 'six vectors'), dur: 0.9, ease: ease.move });
  tl.tween(map, 0, { at: voice.on(1, 'six vectors') + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(walls, 1, { at: voice.on(1, 'no context') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tokDef, 0, { at: voice.end(1) + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(nums, 0, { at: voice.end(1) + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(walls, 0, { at: voice.on(2, 'multiplied') - 0.1, dur: 0.5, ease: ease.move });

  // 2 · three learned matrices give a Query, a Key and a Value
  tl.tween(fwd, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(mats, 1, { at: voice.on(2, 'multiplied'), dur: 0.7, ease: ease.enter });
  tl.tween(qkvSat, 1, { at: voice.on(2, 'Query') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(qkvSat, 2, { at: voice.on(2, 'Key') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(qkvSat, 3, { at: voice.on(2, 'Value') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(roles, 1, { at: voice.on(2, 'Query') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(mats, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fwd, 0, { at: voice.end(2) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(qkvAll, 1, { at: voice.end(2) + 0.1, dur: 0.8, ease: ease.move });

  // 3 · queries ask, keys answer, values carry
  tl.tween(qAsk, 1, { at: voice.on(3, 'Queries'), dur: 0.5, ease: ease.enter });
  tl.tween(defs, 1, { at: voice.on(3, 'Queries'), dur: 0.4, ease: ease.enter });
  tl.tween(kAns, 1, { at: voice.on(3, 'Keys'), dur: 0.5, ease: ease.enter });
  tl.tween(defs, 2, { at: voice.on(3, 'Keys'), dur: 0.4, ease: ease.enter });
  tl.tween(vLift, 1, { at: voice.on(3, 'Values'), dur: 0.6, ease: ease.move });
  tl.tween(defs, 3, { at: voice.on(3, 'Values'), dur: 0.4, ease: ease.enter });
  tl.tween(qAsk, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(kAns, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(vLift, 0, { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(defs, 4, { at: voice.on(4, 'sat') - 0.3, dur: 0.5, ease: ease.move });

  // 4 · how much should sat listen? its Query against every Key
  tl.tween(satGlow, 1, { at: voice.on(4, 'sat'), dur: 0.5, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(4, 'Compare'), dur: 1.2, ease: ease.draw });

  // 5 · sat and cat line up: a big raw score
  tl.tween(lineUp, 1, { at: voice.on(5, 'line up') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(scores, 1, { at: voice.on(5, 'big') - 0.3, dur: 0.6, ease: ease.enter });

  // 6 · softmax: a spotlight of positive weights that sum to 1
  tl.tween(beams, 1, { at: voice.on(6, 'Softmax'), dur: 1.0, ease: ease.move });
  tl.tween(stack, 1, { at: voice.on(6, 'sum to'), dur: 0.8, ease: ease.move });

  // 7 · 70% on cat
  tl.tween(seventy, 1, { at: voice.on(7, '70') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(stack, 0, { at: voice.at(8) + 0.4, dur: 0.5, ease: ease.move });

  // 8 · blend the Values, each scaled by its weight, into one new vector
  tl.tween(blend, 1, { at: voice.on(8, 'blend'), dur: 1.4, ease: ease.move });
  tl.tween(scaleW, 1, { at: voice.on(8, 'scaled'), dur: 0.8, ease: ease.move });
  tl.tween(merge, 1, { at: voice.on(8, 'into one') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(seventy, 0, { at: voice.at(9) + 0.3, dur: 0.4, ease: ease.move });

  // 9 · mostly cat, plus a memory of the rest
  tl.tween(intoSat, 1, { at: voice.on(9, 'mostly') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(beams, 0, { at: voice.on(9, 'mostly'), dur: 0.7, ease: ease.move });
  tl.tween(fan, 0, { at: voice.on(9, 'mostly'), dur: 0.7, ease: ease.move });
  tl.tween(satGlow, 0, { at: voice.on(9, 'mostly'), dur: 0.7, ease: ease.move });
  tl.tween(memory, 1, { at: voice.on(9, 'memory') - 0.2, dur: 0.7, ease: ease.enter });

  // 10 · every token at once; each row a word looking at every word; the work grows with n²
  tl.tween(toGrid, 1, { at: voice.at(10), dur: 1.1, ease: ease.move });
  tl.tween(gridRow, 1, { at: voice.at(10) + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(gridAll, 1, { at: voice.on(10, 'does'), dur: 0.9, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(10, 'each row'), dur: voice.after(10, 'sentence') - voice.on(10, 'each row'), ease: ease.linear });
  tl.tween(diag, 1, { at: voice.on(10, 'itself'), dur: 0.6, ease: ease.enter });
  tl.tween(count6, 1, { at: voice.on(10, 'work') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(count12, 1, { at: voice.on(10, 'square') - 0.05, dur: 0.9, ease: ease.move });

  // 11 · a soft, differentiable lookup table
  tl.tween(count6, 0, { at: voice.at(11) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(count12, 0, { at: voice.at(11) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(table, 1, { at: voice.on(11, 'self-attention'), dur: 0.5, ease: ease.enter });
  tl.tween(soft, 1, { at: voice.on(11, 'soft'), dur: 0.5, ease: ease.enter });
  tl.tween(diff, 1, { at: voice.on(11, 'differentiable'), dur: 0.5, ease: ease.enter });
  tl.tween(blame, 1, { at: voice.on(11, 'differentiable'), dur: 1.3, ease: ease.move });

  return { tl, drift, tiles, map, nums, tokDef, vecs, walls, fwd, mats, qkvSat, qkvAll, roles, qAsk, kAns, vLift, defs, satGlow, fan, lineUp, scores, beams, stack, seventy, blend, merge, scaleW, intoSat, memory, toGrid, gridRow, gridAll, sweep, diag, count6, count12, table, soft, diff, blame };
}
const scene = buildScene();

// ───────────────────────── parts ─────────────────────────
/** A role bar: four cells for a vector, in the role's colour. */
function Bar({ x, y, vec, color, op, w = BW, glow = 0 }: { x: number; y: number; vec: number[]; color: string; op: number; w?: number; glow?: number }) {
  if (op <= 0.003 || w <= 0.5) return null;
  const cw = w / 4;
  return (
    <g opacity={clamp(op)}>
      {glow > 0 && <rect x={x - w / 2 - 6} y={y - 14} width={w + 12} height={28} rx={10} fill={color} opacity={0.22 * glow} />}
      <rect x={x - w / 2} y={y - 8} width={w} height={16} rx={6} fill={mix(color, '#05070d', 0.75)} stroke={color} strokeWidth={1.5} />
      {vec.map((v, i) => (
        <rect key={i} x={x - w / 2 + i * cw + 1.5} y={y - 6} width={Math.max(0, cw - 3)} height={12} rx={4} fill={color} opacity={0.2 + 0.8 * clamp((v + 1) / 2)} />
      ))}
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.t;
  const get = s.get.bind(s);
  const drift = get(scene.drift);
  const breathe = 0.5 + 0.5 * Math.sin(drift * Math.PI * 2 * 18);
  const tiles = get(scene.tiles);
  const toGrid = smooth(get(scene.toGrid));
  const fwd = get(scene.fwd);
  const vecs = get(scene.vecs);
  const qkvSat = get(scene.qkvSat);
  const qkvAll = get(scene.qkvAll);
  const qkvOut = 1 - clamp(toGrid * 2);
  const beams = get(scene.beams);
  const fan = get(scene.fan);
  const blend = get(scene.blend);
  const merge = get(scene.merge);
  const intoSat = get(scene.intoSat);
  const memory = get(scene.memory);
  const satGlow = get(scene.satGlow);

  // tile positions: the sentence, then the grid's column heads
  const tx = (j: number) => lerp(TX[j], GX(j), toGrid);
  const tw = lerp(TW, GTW, toGrid);
  const ty = TY;

  // sat's vector: its own, then the blend
  const satVec = intoSat > 0.5 ? NEW : EMB[SAT];

  const barsOf = (j: number) => (j === SAT ? qkvSat : clamp(qkvAll * 1.8 - Math.abs(j - SAT) * 0.25) * 3);
  const defs = get(scene.defs);
  const defOp = (k: number) => clamp(defs - k) * clamp(4 - defs);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="1" stopColor={AMBER} />
        </linearGradient>
      </defs>

      {/* the embedding map: where words live as points */}
      {get(scene.map) > 0 && (
        <g opacity={get(scene.map)}>
          <rect x={MAP.x0} y={MAP.y0} width={MAP.x1 - MAP.x0} height={MAP.y1 - MAP.y0} rx={22} fill="#0f1626" stroke="#334155" strokeWidth={1.5} />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`v${i}`} x1={MAP.x0 + 30 + i * 58} y1={MAP.y0 + 14} x2={MAP.x0 + 30 + i * 58} y2={MAP.y1 - 14} stroke="#1e293b" strokeWidth={1} />
          ))}
          {Array.from({ length: 4 }, (_, i) => (
            <line key={`h${i}`} x1={MAP.x0 + 14} y1={MAP.y0 + 35 + i * 50} x2={MAP.x1 - 14} y2={MAP.y0 + 35 + i * 50} stroke="#1e293b" strokeWidth={1} />
          ))}
          <Label x={MAP.x0 + 22} y={MAP.y0 + 36} text="embedding = a word as numbers" size={24} color={DIM} anchor="start" />
          {WORDS.map((_, j) => {
            const u = clamp(tiles * (N + 1) - j - 0.6);
            if (u <= 0) return null;
            const px = mapX(EMB[j][0]);
            const py = mapY(EMB[j][1]);
            const fly = clamp(vecs * 1.3 - j * 0.05);
            const dx = lerp(px, TX[j], fly);
            const dy = lerp(py, TY + 58, fly);
            return (
              <g key={j}>
                <line x1={TX[j]} y1={TY + 40} x2={dx} y2={dy} stroke={TINT[j]} strokeWidth={1.5} strokeDasharray="3 5" opacity={0.6 * u * (1 - fly)} />
                <Glow x={dx} y={dy} r={26} color={TINT[j]} op={u} />
                <circle cx={dx} cy={dy} r={9 * u} fill={TINT[j]} />
              </g>
            );
          })}
        </g>
      )}

      {/* the fan of comparisons, then the beams */}
      {fan > 0 &&
        WORDS.map((_, j) => {
          const w = WS[j];
          const isCat = j === CAT;
          const width = lerp(isCat ? 2 + 5 * get(scene.lineUp) : 2, 4 + 46 * w, beams);
          const len = 1;
          return (
            <g key={j} opacity={fan}>
              {beams > 0 && <path d={arcD(j)} fill="none" stroke={`url(#${ID}-beam)`} strokeWidth={width + 14} opacity={(0.05 + 0.18 * w) * beams} strokeLinecap="round" />}
              <path
                d={arcD(j)}
                fill="none"
                stroke={beams > 0 ? mix(AMBER, '#fff7d6', beams * w) : AMBER}
                strokeWidth={width}
                opacity={lerp(0.85, 0.3 + 0.7 * Math.sqrt(w), beams)}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${clamp(fan * 1.4 - Math.abs(j - SAT) * 0.08) * len} 1`}
              />
            </g>
          );
        })}

      {/* the tiles */}
      {WORDS.map((w, j) => {
        const u = clamp(tiles * (N + 1) - j);
        if (u <= 0) return null;
        const drop = (1 - smooth(u)) * -30;
        const isSat = j === SAT;
        const sc = isSat ? 1 + 0.12 * fwd : 1;
        const x = tx(j);
        const y = ty + drop + (isSat ? 10 * fwd : 0);
        const tint = isSat && intoSat > 0 ? mix('#e5e7eb', CAT_PINK, intoSat * 0.85) : undefined;
        const glow = isSat ? satGlow * (0.6 + 0.4 * breathe) + intoSat * 0.9 : j === CAT ? get(scene.lineUp) * 0.6 * (1 - get(scene.intoSat)) : 0;
        const vec = isSat ? satVec : EMB[j];
        // the memory strip along sat's bottom edge: one sliver per word, as wide as its weight
        let edge = null;
        if (isSat && memory > 0) {
          let acc = 0;
          edge = (
            <g opacity={memory}>
              {WS.map((wt, k) => {
                const x0 = x - tw / 2 + 10 + acc * (tw - 20);
                acc += wt;
                return <rect key={k} x={x0} y={y + 26} width={wt * (tw - 20)} height={8} fill={TINT[k]} />;
              })}
            </g>
          );
        }
        return (
          <g key={j} transform={sc !== 1 ? `translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})` : undefined}>
            <WordTile x={x} y={y} word={w} vec={vec} op={smooth(u)} cells={clamp(vecs * 1.2 - j * 0.04)} w={tw} glow={glow} tint={tint} edge={edge} />
          </g>
        );
      })}
      {/* token numbers */}
      {get(scene.nums) > 0 &&
        WORDS.map((_, j) => (
          <g key={j} opacity={get(scene.nums)}>
            <circle cx={TX[j] - TW / 2 + 4} cy={TY - 42} r={15} fill="#1e293b" stroke={DIM} strokeWidth={1.5} />
            <text x={TX[j] - TW / 2 + 4} y={TY - 35} textAnchor="middle" fontSize={20} fontWeight={700} fontFamily={FONT} fill={INK}>
              {j + 1}
            </text>
          </g>
        ))}
      {/* no context yet: a wall between neighbours */}
      {get(scene.walls) > 0 &&
        [0, 1, 2, 3, 4].map((j) => (
          <line key={j} x1={(TX[j] + TX[j + 1]) / 2} y1={TY - 50} x2={(TX[j] + TX[j + 1]) / 2} y2={TY + 72} stroke={DIM} strokeWidth={3} strokeDasharray="4 6" opacity={get(scene.walls)} />
        ))}
      <Label x={640} y={78} text="token = a word or word piece" size={30} op={get(scene.tokDef) * (1 - get(scene.walls))} />
      <Label x={640} y={78} text="no context yet" size={32} op={get(scene.walls)} />

      {/* three learned matrices in front of sat */}
      {get(scene.mats) > 0 && (
        <g opacity={get(scene.mats)}>
          {MATS.map((m, k) => {
            const cx = TX[SAT] - 110 + k * 110;
            const col = [AMBER, TEAL, VIOLET][k];
            return (
              <g key={k}>
                {m.map((v, i) => (
                  <rect key={i} x={cx - 34 + (i % 4) * 17} y={376 + Math.floor(i / 4) * 17} width={15} height={15} rx={3} fill={col} opacity={0.15 + 0.7 * clamp((v + 1) / 2)} />
                ))}
                <rect x={cx - 37} y={373} width={72} height={72} rx={6} fill="none" stroke={col} strokeWidth={1.5} />
              </g>
            );
          })}
          <Label x={TX[SAT]} y={486} text="learned matrices = numbers set by training" size={26} color={INK} />
        </g>
      )}

      {/* Query, Key and Value under every tile */}
      {qkvOut > 0 &&
        WORDS.map((_, j) => {
          const n = barsOf(j);
          if (n <= 0) return null;
          const fromMat = j === SAT && get(scene.qkvAll) <= 0;
          const vx = tx(j);
          return (
            <g key={j} opacity={qkvOut}>
              {[0, 1, 2].map((k) => {
                const u = clamp(n - k);
                if (u <= 0) return null;
                const y = [QY, KY, VY][k] - (k === 2 ? get(scene.vLift) * 6 : 0);
                const sy = fromMat ? lerp(408, y, smooth(u)) : y;
                const sx = fromMat ? lerp(TX[SAT] - 110 + k * 110, vx, smooth(u)) : vx;
                const col = [AMBER, TEAL, VIOLET][k];
                const glow = k === 0 ? get(scene.qAsk) * breathe : k === 1 ? get(scene.kAns) + (j === CAT ? get(scene.lineUp) : 0) : get(scene.vLift);
                const satQ = j === SAT && k === 0 ? satGlow + get(scene.lineUp) : 0;
                return <Bar key={k} x={sx} y={sy} vec={[Q, K, V][k][j]} color={col} op={u} glow={clamp(glow + satQ)} />;
              })}
            </g>
          );
        })}
      {/* the role names, beside the first tile */}
      {get(scene.roles) > 0 && qkvOut > 0 && (
        <g opacity={get(scene.roles) * qkvOut}>
          {['Query', 'Key', 'Value'].map((r, k) => {
            const shown = k === 2 ? 1 - get(scene.scores) + clamp(blend * 3) : 1 - get(scene.scores);
            const on = (k === 0 ? clamp(qkvSat) : k === 1 ? clamp(qkvSat - 1) : clamp(qkvSat - 2)) * clamp(shown);
            return <Label key={r} x={190} y={[QY, KY, VY][k] + 9} text={r} size={26} color={[AMBER, TEAL, VIOLET][k]} anchor="end" op={on} />;
          })}
        </g>
      )}
      {/* what each role is for */}
      {defs > 0 && (
        <g>
          <Label x={640} y={410} text="Query = what I am looking for" size={30} color={AMBER} op={defOp(0)} />
          <Label x={640} y={452} text="Key = what I offer" size={30} color={TEAL} op={defOp(1)} />
          <Label x={640} y={494} text="Value = what I hand over" size={30} color={VIOLET} op={defOp(2)} />
        </g>
      )}

      {/* the comparison, read out */}
      <Label x={TX[SAT]} y={104} text="sat's Query vs every Key" size={28} color={AMBER} op={fan * (1 - beams) * (t < voice.at(6) ? 1 : 0)} />
      {get(scene.scores) > 0 &&
        WORDS.map((_, j) => {
          const [mx, my] = arcMid(j);
          const sc = get(scene.scores);
          const isCat = j === CAT;
          const showW = beams > 0.5;
          const text = showW ? f2(WS[j]) : RAW[SAT][j].toFixed(1);
          const op = sc * (1 - get(scene.merge) * 0) * (1 - clamp(intoSat * 2));
          return (
            <g key={j} opacity={op}>
              <circle cx={mx} cy={my} r={isCat ? 34 : 24} fill="#0b0f18" stroke={isCat ? '#fff7d6' : AMBER} strokeWidth={isCat ? 3 : 1.5} />
              <text x={mx} y={my + (isCat ? 9 : 7)} textAnchor="middle" fontSize={isCat ? 26 : 20} fontWeight={700} fontFamily={MONO} fill={isCat ? '#fff7d6' : INK}>
                {text}
              </text>
            </g>
          );
        })}
      <Label x={1236} y={566} text={t > voice.on(6, 'Softmax') + 0.5 ? 'made-up example' : 'made-up scores'} size={22} color={DIM} anchor="end" weight={500} op={get(scene.scores) * (1 - toGrid) + get(scene.gridRow)} />
      <Label x={TX[SAT]} y={104} text="softmax: scores → weights" size={28} color="#fff7d6" op={beams * (1 - get(scene.seventy)) * (1 - get(scene.blend))} />

      {/* the six weights stacked into one full bar */}
      {get(scene.stack) > 0 &&
        (() => {
          const st = get(scene.stack);
          const x0 = 200;
          const L = 1020;
          let acc = 0;
          return (
            <g opacity={clamp(st * 1.5)}>
              {WS.map((w, j) => {
                const xa = x0 + acc * L;
                acc += w;
                const fromX = TX[j] - (w * L) / 2;
                const x = lerp(fromX, xa, smooth(st));
                return <rect key={j} x={x} y={LINE_Y - 4} width={w * L - 2} height={30} rx={6} fill={TINT[j]} opacity={j === CAT ? 0.95 : 0.75} />;
              })}
              <text x={188} y={LINE_Y + 8} textAnchor="end" fontSize={22} fontWeight={600} fontFamily={FONT} fill={DIM}>
                <tspan x={188}>weights</tspan>
                <tspan x={188} dy={24}>add up to 1</tspan>
              </text>
              <Label x={x0 + 0.85 * L} y={LINE_Y - 20} text="the other five: 30%" size={24} color={INK} op={get(scene.seventy)} />
            </g>
          );
        })()}
      <Label x={TX[CAT]} y={112} text="70%" size={76} color={CAT_PINK} weight={800} op={get(scene.seventy)} />

      {/* the Values blend into one new vector for sat */}
      {blend > 0 && intoSat < 1 && (
        <g>
          {WORDS.map((_, j) => {
            const u = smooth(clamp(blend * 1.4 - Math.abs(j - SAT) * 0.06));
            const slot = TX[SAT] + (j - 2.5) * 150 + 75;
            const m = smooth(merge);
            const x = lerp(lerp(TX[j], slot, u), TX[SAT], m);
            const y = lerp(VY, LINE_Y, u) + Math.sin(u * Math.PI) * 30;
            const w = lerp(BW, BW * WS[j], smooth(get(scene.scaleW)));
            return <Bar key={j} x={x} y={y} vec={V[j]} color={VIOLET} op={(1 - m) * clamp(u * 4)} w={w} />;
          })}
          {WORDS.map((_, j) => {
            const slot = TX[SAT] + (j - 2.5) * 150 + 75;
            return <Label key={`w${j}`} x={slot} y={LINE_Y - 22} text={`× ${f2(WS[j])}`} size={20} color={INK} op={get(scene.scaleW) * (1 - merge)} />;
          })}
          <Bar x={TX[SAT]} y={lerp(LINE_Y, TY + 58, smooth(intoSat))} vec={NEW} color={VIOLET} op={merge * (1 - intoSat)} glow={merge} w={BW * 1.2} />
          <Label x={TX[SAT] + 96} y={LINE_Y + 8} text="new vector" size={26} color={VIOLET} anchor="start" op={merge * (1 - intoSat)} />
        </g>
      )}
      <Label x={TX[SAT]} y={104} text="sat, now carrying cat" size={30} color={CAT_PINK} op={clamp(intoSat * 2 - 1) * (1 - toGrid)} />

      {/* the grid: every word looking at every word */}
      {get(scene.gridRow) > 0 &&
        (() => {
          const all = get(scene.gridAll);
          const sweep = get(scene.sweep);
          const c12 = smooth(get(scene.count12));
          const diag = get(scene.diag);
          return (
            <g>
              {W.map((row, i) =>
                row.map((w, j) => {
                  const u = i === SAT ? get(scene.gridRow) : clamp(all * 1.2 - Math.abs(i - SAT) * 0.05);
                  if (u <= 0) return null;
                  const lit = clamp(1 - Math.abs(sweep * 7 - 0.5 - j) * 0.9) * (sweep > 0 && sweep < 1 ? 1 : 0);
                  const x = GX(j);
                  const y = GY(i);
                  const isSat = i === SAT;
                  return (
                    <g key={`${i}-${j}`} opacity={u}>
                      <rect x={x - 52} y={y - 17} width={104} height={34} rx={6} fill={mix('#141c2e', '#fff1c7', Math.sqrt(w))} opacity={0.35 + 0.65 * Math.sqrt(w)} stroke={isSat && get(scene.table) + all > 0 ? '#fff7d6' : 'none'} strokeWidth={0} />
                      {lit > 0 && <rect x={x - 52} y={y - 17} width={104} height={34} rx={6} fill="#ffffff" opacity={0.25 * lit} />}
                      {i === j && diag > 0 && <rect x={x - 54} y={y - 19} width={108} height={38} rx={7} fill="none" stroke={INK} strokeWidth={2.5} opacity={diag} />}
                      {isSat && (
                        <text x={x} y={y + 8} textAnchor="middle" fontSize={j === CAT ? 23 : 21} fontWeight={700} fontFamily={MONO} fill={w > 0.4 ? '#0b0f18' : INK}>
                          {f2(w)}
                        </text>
                      )}
                    </g>
                  );
                }),
              )}
              <rect x={GX(0) - 58} y={GY(SAT) - 21} width={GX(5) - GX(0) + 116} height={42} rx={9} fill="none" stroke={CAT_PINK} strokeWidth={3} opacity={get(scene.gridRow) * (0.7 + 0.3 * breathe)} />
              {WORDS.map((w, i) =>
                i === SAT ? (
                  <Label key={i} x={GX(0) - 70} y={GY(i) + 8} text={w} size={26} color={CAT_PINK} anchor="end" op={get(scene.gridRow)} />
                ) : (
                  <rect key={i} x={GX(0) - 104} y={GY(i) - 9} width={34} height={18} rx={6} fill={TINT[i]} opacity={clamp(all) * 0.85} />
                ),
              )}
              <Label x={640} y={96} text="every word looks at all six" size={28} op={clamp(sweep * 6) * (t < voice.on(10, 'work') ? 1 - get(scene.count6) : 0)} />
              {/* the work grows with n² */}
              {get(scene.count6) > 0 && (
                <g opacity={get(scene.count6)}>
                  {Array.from({ length: 144 }, (_, k) => {
                    const r = Math.floor(k / 12);
                    const c = k % 12;
                    const in6 = r < 6 && c < 6;
                    const op = in6 ? 1 : c12 * clamp(c12 * 3 - (Math.max(r, c) - 6) * 0.4);
                    if (op <= 0.01) return null;
                    return <rect key={k} x={1062 + c * 12} y={252 + r * 12} width={10} height={10} rx={2} fill={in6 ? '#fff1c7' : '#c9b98f'} opacity={op * (in6 ? 0.85 : 0.6)} />;
                  })}
                  <Label x={1134} y={440} text={c12 > 0.5 ? '12 × 12 = 144' : '6 × 6 = 36'} size={30} font={MONO} />
                  <Label x={1134} y={484} text="work ~ n²" size={28} color={DIM} op={c12} />
                </g>
              )}
              {/* a lookup table: soft, differentiable */}
              <Label x={1120} y={300} text="a lookup table" size={30} op={get(scene.table)} />
              <Label x={1120} y={350} text="soft = a blend" size={26} color={INK} op={get(scene.soft)} />
              {get(scene.diff) > 0 && (
                <text x={1120} y={400} textAnchor="middle" fontSize={26} fontWeight={600} fontFamily={FONT} fill={ROSE} opacity={get(scene.diff)}>
                  <tspan x={1120}>differentiable =</tspan>
                  <tspan x={1120} dy={32}>blame flows back</tspan>
                </text>
              )}
              {get(scene.blame) > 0 && get(scene.blame) < 1 && (
                <Ticket x={lerp(GX(5) + 40, GX(0) - 40, smooth(get(scene.blame)))} y={GY(SAT) + 46} text="blame" color={ROSE} size={20} op={clamp((1 - get(scene.blame)) * 6) * clamp(get(scene.blame) * 8)} />
              )}
            </g>
          );
        })()}
    </g>
  );
}
export const vizScene = () => scene;
