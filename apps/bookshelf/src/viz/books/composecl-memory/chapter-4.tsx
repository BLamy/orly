// The Three Anchors, chapter 4: a field of 90 glowing configurations is halved at 10, 20 and 50 tasks (90 → 45 → 23
// → 10); four switches unfold into the 16 factorial cells; the all-on cell becomes three retention bars that pour
// together into 34.9%, beside naive's 1.2%; then the factorial effects, and the price paid in general skill.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CastDefs,
  ChanceBars,
  Cross,
  DATA,
  DIM,
  ExampleTag,
  FUNC,
  FUNC_LIT,
  MODEL_LIT,
  ModelBlock,
  Pool,
  RIGHT,
  Reel,
  Rope,
  SLOT,
  SOFT,
  Slot,
  Spring,
  TEXT,
  TROUBLE,
  Txt,
  WEIGHT,
  WEIGHT_LIT,
  clamp01,
  lerp,
  mix,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'composecl-memory-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tSearch = voice.on(0, 'search');
const tNinety = voice.on(0, 'ninety');
const tAnchorAlloc = voice.on(0, 'anchor');
const tTSH = voice.at(1);
const tTen = voice.on(1, 'ten');
const tSeeds = voice.on(1, 'scores');
const tKeeps45 = voice.on(1, 'keeps');
const tTwenty = voice.on(2, 'twenty');
const t45to23 = voice.on(2, 'forty-five');
const tWeak = voice.on(2, 'Weak');
const tFifty = voice.on(3, 'fifty');
const t23to10 = voice.on(3, 'twenty-three');
const tOnly = voice.on(3, 'Only');
const tFinal = voice.at(4);
const tFour = voice.on(4, 'four');
const tSI = voice.on(4, 'Synaptic');
const tSD = voice.on(4, 'self-distillation');
const tReplay = voice.on(4, 'replay');
const tMergedSw = voice.on(4, 'merged');
const tEvery = voice.at(5);
const tSixteen = voice.on(5, 'sixteen');
const tHand = voice.on(5, 'instead');
const tOne = voice.at(6);
const tOnlyCell = voice.on(6, 'It');
const tTop = voice.on(6, 'top');
const tIts = voice.at(7);
const t185 = voice.on(7, 'eighteen');
const t418 = voice.on(7, 'forty-one');
const t443 = voice.on(7, 'forty-four');
const tAvg = voice.at(8);
const t349 = voice.on(8, 'thirty-four');
const tNaive = voice.at(9);
const t12 = voice.on(9, 'one');
const t28 = voice.on(9, 'twenty-eight');
const tFactorial = voice.at(10);
const tReplayMerged = voice.on(10, 'replay');
const tSuper = voice.on(10, 'super-additive');
const tAll3 = voice.on(10, 'all');
const tShape = voice.on(11, 'shape');
const tDepends = voice.on(11, 'depends');
const tMergedUp = voice.on(11, 'Merged');
const tChange = voice.on(11, 'change');
const tPrice = voice.at(12);
const tMerged13 = voice.on(12, 'merged');
const t13 = voice.on(12, '13%');
const tBase = voice.on(12, 'base');
const t69 = voice.on(12, '69%');

// ── the field of 90 configurations ─────────────────────────────────────────
const NDOT = 90;
const SCORE = Array.from({ length: NDOT }, (_, i) => {
  const v = Math.sin(i * 45.17 + 2.31) * 24634.6;
  return v - Math.floor(v);
});
const RANK = (() => {
  const order = SCORE.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]);
  const r = new Array<number>(NDOT);
  order.forEach(([, i], k) => (r[i] = k));
  return r;
})();
const KEEP = [90, 45, 23, 10];
/** compact grid position of the k-th survivor when n survive */
function layout(k: number, n: number): [number, number] {
  const cols = n === 90 ? 9 : n === 45 ? 9 : n === 23 ? 6 : 5;
  const sp = n === 90 ? 40 : n === 45 ? 50 : n === 23 ? 64 : 88;
  const rows = Math.ceil(n / cols);
  const c = k % cols;
  const r = Math.floor(k / cols);
  const inRow = r === rows - 1 ? n - r * cols : cols;
  return [640 + (c - (inRow - 1) / 2) * sp, 300 + (r - (rows - 1) / 2) * sp];
}
/** survivors' order: sorted by original index among those kept */
function slotOf(i: number, n: number): number {
  let k = 0;
  for (let j = 0; j < i; j++) if (RANK[j] < n) k++;
  return k;
}
const SLOT_AT = KEEP.map((n) => Array.from({ length: NDOT }, (_, i) => (RANK[i] < n ? slotOf(i, n) : -1)));

// ── the switches and the factorial cells ───────────────────────────────────
const SWITCHES = [
  { name: 'SI', role: 'weight anchor', color: WEIGHT, lit: WEIGHT_LIT },
  { name: 'self-distillation', role: 'function anchor', color: FUNC, lit: FUNC_LIT },
  { name: 'replay', role: 'data anchor', color: DATA, lit: '#f3bd68' },
  { name: 'merged LoRA', role: 'where it is kept', color: SLOT, lit: '#9ff0ea' },
];
const SW_X = [235, 505, 775, 1045];
const HX = [250, 400, 680, 860]; // the switches as a header above the sixteen cells
const CELL_W = 128;
const CELL_H = 84;
const GAP = 12;
const GX = 640 - (4 * CELL_W + 3 * GAP) / 2;
const GY = 300 - (4 * CELL_H + 3 * GAP) / 2;
const cellXY = (i: number): [number, number] => [GX + (i % 4) * (CELL_W + GAP), GY + Math.floor(i / 4) * (CELL_H + GAP)];
const bitsOf = (i: number) => [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];

// ── retention bars ─────────────────────────────────────────────────────────
const BASE = 450;
const PX = 7; // px per percentage point
const STREAMS = [
  { name: 'Symbol-QA', gloss: 'symbols', v: 18.5, x: 470 },
  { name: 'LLM-QA', gloss: 'fictional facts', v: 41.8, x: 640 },
  { name: 'Real-QA', gloss: 'real questions', v: 44.3, x: 810 },
];
const AVG = 34.9;
const NAIVE = 1.2;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Switch({ x, y, on, color, scale = 1, op = 1 }: { x: number; y: number; on: number; color: string; scale?: number; op?: number }) {
  if (op <= 0.003) return null;
  const w = 128 * scale;
  const h = 60 * scale;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={mix('#1a2230', color, on * 0.85)} stroke={color} strokeWidth={3} />
      <circle cx={lerp(x - w / 2 + h / 2, x + w / 2 - h / 2, on)} cy={y} r={h / 2 - 7} fill={mix('#6b7a91', '#ffffff', on)} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── lines 0–3: the field ──
  const fieldOp = 1 - win(T, tFinal - 0.3, 0.6, ease.move);
  const appear = clamp01(T / 1.2);
  const cut = [win(T, tKeeps45, 0.9, ease.move), win(T, t45to23, 0.9, ease.move), win(T, t23to10, 0.9, ease.move)];
  const respace = [win(T, tTwenty - 0.6, 0.9, ease.move), win(T, tFifty - 0.6, 0.9, ease.move), win(T, tOnly - 0.4, 0.9, ease.move)];
  const stage = respace[2] > 0 ? 3 : respace[1] > 0 ? 2 : respace[0] > 0 ? 1 : 0;
  const rulerOp = win(T, tTSH, 0.6) * fieldOp;
  const markerTasks = T < tTen ? 0 : T < tTwenty ? lerp(0, 10, win(T, tTen, 0.6, ease.move)) : T < tFifty ? lerp(10, 20, win(T, tTwenty, 0.6, ease.move)) : T < tOnly ? lerp(20, 50, win(T, tFifty, 0.8, ease.move)) : lerp(50, 100, win(T, tOnly + 0.6, 1.6, ease.move));
  const seedsOp = span(T, tSeeds, tTwenty - 0.3, 0.5, 0.5);
  const qOp = span(T, tSearch, tNinety, 0.5, 0.5);
  const tagOp = span(T, tAnchorAlloc, tTSH + 1.4, 0.5, 0.5);
  const exOp = win(T, tKeeps45, 0.5) * fieldOp;
  const countVal = T < tKeeps45 ? 90 : T < t45to23 ? 45 : T < t23to10 ? 23 : 10;
  const countOp = win(T, tNinety, 0.5) * fieldOp;
  const countSub = T < tKeeps45 ? 'configurations' : T < t45to23 ? 'keep 45 of 90' : T < t23to10 ? '45 → 23' : '23 → 10';
  const weakOp = span(T, tWeak, tFifty - 0.2, 0.5, 0.5);
  const onlyOp = win(T, tOnly, 0.5) * fieldOp;
  const twinkle = (i: number) => 0.75 + 0.25 * Math.sin(T * 1.7 + i * 2.3);

  const dots: ReactNode[] = [];
  if (fieldOp > 0.003) {
    for (let i = 0; i < NDOT; i++) {
      const r = RANK[i];
      // where this dot is, and whether it is still in
      let pos = layout(SLOT_AT[0][i], 90);
      let alive = 1;
      let fall = 0;
      for (let k = 1; k <= 3; k++) {
        const n = KEEP[k];
        if (r < n) {
          const next = layout(SLOT_AT[k][i], n);
          pos = [lerp(pos[0], next[0], respace[k - 1]), lerp(pos[1], next[1], respace[k - 1])];
        } else if (r < KEEP[k - 1]) {
          fall = cut[k - 1];
          alive = 0;
          break;
        } else {
          alive = -1;
          break;
        }
      }
      if (alive === -1) continue;
      if (alive === 0 && fall >= 1) continue;
      const lit = alive === 1 ? 1 : 1 - fall;
      const rad = [11, 13, 16, 22][stage] * (alive === 1 ? 1 : 1 - fall * 0.4);
      const y = pos[1] + fall * fall * 90;
      const op = appear > i / NDOT ? (alive === 1 ? 1 : 1 - fall) : 0;
      const col = mix('#5c6678', MODEL_LIT, lit);
      dots.push(
        <g key={i} opacity={op * fieldOp}>
          <circle cx={pos[0]} cy={y} r={rad * 1.9} fill={MODEL_LIT} opacity={0.13 * lit * twinkle(i)} />
          <circle cx={pos[0]} cy={y} r={rad} fill={col} />
          <circle cx={pos[0] - rad * 0.3} cy={y - rad * 0.3} r={rad * 0.35} fill="#ffffff" opacity={0.35 * lit} />
          {seedsOp > 0.01 && alive === 1 && [0, 1, 2].map((k) => (
            <circle key={k} cx={pos[0] + Math.cos(k * 2.1 + T * 2) * 4} cy={y + Math.sin(k * 2.1 + T * 2) * 4} r={rad + 4 + k * 2.5} fill="none" stroke="#e6fffb" strokeWidth={1.5} opacity={seedsOp * 0.55} />
          ))}
        </g>,
      );
    }
  }

  // ── line 4: switches ──
  const swOp = win(T, tFinal, 0.6, ease.pop) * (1 - win(T, tOnlyCell - 0.4, 0.5, ease.move));
  const toGrid = win(T, tEvery, 0.8, ease.move);
  const flipOn = (k: number) => {
    const a = tFour + k * 0.32;
    return span(T, a, a + 0.3, 0.12, 0.12) > 0.5 ? 1 : win(T, [tSI, tSD, tReplay, tMergedSw][k], 0.3);
  };
  const swName = (k: number) => win(T, [tSI, tSD, tReplay, tMergedSw][k], 0.4);
  // ── line 5–6: factorial cells ──
  const gridIn = clamp01((T - tEvery) / 1.6);
  const gridOp = (1 - win(T, tIts - 0.2, 0.6, ease.move)) * (T > tEvery ? 1 : 0);
  const sixteen = win(T, tSixteen, 0.5) * (1 - win(T, tIts - 0.2, 0.6));
  const hand = span(T, tHand, tOne + 1.2, 0.5, 0.5);
  const lift = win(T, tOne + 0.4, 1.0, ease.move);
  const badges = (k: number) => win(T, tTop + k * 0.35, 0.45, ease.pop) * (1 - win(T, tIts - 0.2, 0.6));
  const onlyLab = win(T, tOnlyCell, 0.5) * (1 - win(T, tIts - 0.2, 0.6));
  // ── lines 7–9: bars ──
  const barsOp = win(T, tIts, 0.6) * (1 - win(T, tFactorial - 0.4, 0.6, ease.move));
  const rise = [t185, t418, t443].map((at) => win(T, at - 0.1, 0.9, ease.move));
  const pour = win(T, tAvg, 1.8, ease.move);
  const narrow = win(T, tNaive - 0.6, 0.8, ease.move);
  const formulaOp = win(T, tAvg + 0.6, 0.5);
  const avgNum = win(T, t349 - 0.1, 0.5);
  const naiveIn = win(T, tNaive, 0.8, ease.move);
  const naiveNum = win(T, t12 - 0.1, 0.4);
  const times28 = win(T, t28 - 0.1, 0.6);
  // ── line 10: factorial effects ──
  const fxOp = win(T, tFactorial, 0.6) * (1 - win(T, voice.end(10) + 0.5, 0.6, ease.move));
  const fxGrow = win(T, tReplayMerged - 0.3, 1.2, ease.move);
  const stack = win(T, tSuper, 1.2, ease.move);
  const extra = win(T, tSuper + 0.9, 0.7, ease.pop);
  const all3 = win(T, tAll3, 0.5);
  // ── line 11: what is kept, where it is kept ──
  const blockOp = win(T, voice.end(10) + 0.6, 0.7);
  const ropesOp = win(T, tShape - 0.2, 0.9, ease.draw) * (1 - win(T, tPrice + 0.6, 0.6, ease.move));
  const dependsOp = win(T, tDepends, 0.5) * (1 - win(T, tPrice + 0.6, 0.6));
  const whereOp = win(T, tMergedUp, 0.5) * (1 - win(T, tPrice + 0.6, 0.6));
  const misOp = win(T, tChange, 0.5, ease.pop) * (1 - win(T, tPrice + 0.6, 0.6));
  // ── line 12: the price ──
  const shrink = win(T, tMerged13 - 0.6, 1.0, ease.move);
  const tagOp12 = win(T, tPrice + 0.6, 0.6, ease.pop);
  const m13 = win(T, tMerged13, 1.2, ease.move);
  const base69 = win(T, tBase, 1.2, ease.move);
  const base69Num = win(T, t69 - 0.1, 0.4);
  const headOp = win(T, t13, 0.5);

  const blk = {
    x: lerp(700, 200, shrink),
    y: lerp(290, 300, shrink),
    w: lerp(380, 220, shrink),
    h: lerp(230, 140, shrink),
  };
  const ropeTo: [number, number][] = [
    [300, 170],
    [280, 290],
    [300, 410],
  ];

  return (
    <g>
      <CastDefs id={UID} />
      <Pool id={UID} x={640} y={300} r={620} />

      {/* lines 0–3: the field and the ruler */}
      {dots}
      <Txt x={640} y={300} size={150} weight={800} color={TEXT} opacity={qOp * 0.85}>?</Txt>
      {rulerOp > 0.003 && (
        <g opacity={rulerOp}>
          <line x1={330} y1={64} x2={950} y2={64} stroke={DIM} strokeWidth={3} />
          {[10, 20, 50, 100].map((t) => (
            <g key={t}>
              <line x1={330 + t * 6.2} y1={54} x2={330 + t * 6.2} y2={74} stroke={markerTasks >= t - 0.01 ? '#ffffff' : DIM} strokeWidth={3} />
              <Txt x={330 + t * 6.2} y={96} size={22} color={markerTasks >= t - 0.01 ? TEXT : SOFT} weight={700}>{t === 100 ? '100 tasks' : `${t}`}</Txt>
            </g>
          ))}
          <circle cx={330 + markerTasks * 6.2} cy={64} r={10} fill={MODEL_LIT} />
          <Txt x={290} y={66} size={22} color={SOFT} anchor="end">trained on</Txt>
        </g>
      )}
      <g opacity={countOp}>
        <Txt x={1065} y={262} size={120} weight={800}>{`${countVal}`}</Txt>
        <Txt x={1065} y={340} size={28} weight={700} color={SOFT}>{countSub}</Txt>
      </g>
      <Txt x={1065} y={392} size={26} weight={700} color={MODEL_LIT} opacity={onlyOp}>only these run</Txt>
      <Txt x={1065} y={426} size={26} weight={700} color={MODEL_LIT} opacity={onlyOp}>all 100 tasks</Txt>
      <g opacity={tagOp}>
        <Txt x={250} y={250} size={28} weight={700}>shared or merged</Txt>
        <Txt x={250} y={284} size={28} weight={700}>adapter</Txt>
        <Txt x={250} y={350} size={28} weight={700}>anchors on or off</Txt>
      </g>
      <g opacity={seedsOp}>
        <Txt x={250} y={300} size={28} weight={700}>3 seeds =</Txt>
        <Txt x={250} y={336} size={28} weight={700}>3 separate runs</Txt>
      </g>
      <Txt x={250} y={318} size={28} weight={700} color={SOFT} opacity={weakOp}>weak ones stop early</Txt>
      <ExampleTag x={250} y={470} anchor="middle" text="which dots: an example" opacity={exOp} />

      {/* line 4: four switches */}
      {SWITCHES.map((sw, k) => {
        return (
          <g key={sw.name} opacity={swOp}>
            <Switch x={lerp(SW_X[k], HX[k], toGrid)} y={lerp(250, 60, toGrid)} on={toGrid > 0.5 ? 1 : flipOn(k)} color={sw.color} scale={lerp(1, 0.45, toGrid)} />
            <Txt x={SW_X[k]} y={330} size={30} weight={800} color={sw.lit} opacity={swName(k) * (1 - toGrid)}>{sw.name}</Txt>
            <Txt x={SW_X[k]} y={368} size={24} weight={600} color={SOFT} opacity={swName(k) * (1 - toGrid)}>{sw.role}</Txt>
            <Txt x={HX[k] + 38} y={61} size={22} weight={800} color={sw.lit} anchor="start" opacity={toGrid}>{sw.name}</Txt>
          </g>
        );
      })}

      {/* lines 5–6: sixteen cells */}
      {gridOp > 0.003 &&
        Array.from({ length: 16 }, (_, i) => {
          const u = clamp01(gridIn * 17 - i);
          if (u <= 0) return null;
          const [x, y] = cellXY(i);
          const bits = bitsOf(i);
          const isAll = i === 15;
          const dim = lift * (isAll ? 0 : 0.6);
          const L = isAll ? lift : 0;
          const cx = lerp(x, 1000, L);
          const cy = lerp(y, 220, L);
          const sc = lerp(1, 1.5, L);
          return (
            <g key={i} opacity={u * (1 - dim) * gridOp} transform={`translate(${cx}, ${cy}) scale(${sc})`}>
              {isAll && L > 0.01 && <rect x={-14} y={-14} width={CELL_W + 28} height={CELL_H + 28} rx={22} fill={MODEL_LIT} opacity={0.18 * L} />}
              <rect x={0} y={0} width={CELL_W} height={CELL_H} rx={14} fill={isAll ? mix('#121a26', '#0f3a3a', L) : '#121a26'} stroke={isAll && L > 0.1 ? MODEL_LIT : '#344055'} strokeWidth={isAll ? 2 + L * 2 : 2} />
              {bits.map((b, k) => (
                <circle key={k} cx={22 + k * 28} cy={CELL_H / 2} r={11} fill={b ? SWITCHES[k].color : 'none'} stroke={SWITCHES[k].color} strokeWidth={2} opacity={b ? 1 : 0.45} />
              ))}
            </g>
          );
        })}
      <g opacity={sixteen}>
        <Txt x={190} y={220} size={110} weight={800}>16</Txt>
        <Txt x={190} y={292} size={26} weight={700} color={SOFT}>2 × 2 × 2 × 2 = 16</Txt>
      </g>
      {hand > 0.003 && (
        <g opacity={hand}>
          {[0, 1].map((k) => (
            <rect key={k} x={124 + k * 72} y={370} width={60} height={44} rx={10} fill="#121a26" stroke={SOFT} strokeWidth={2} />
          ))}
          <Cross x={190} y={392} r={30} width={5} />
          <Txt x={190} y={450} size={24} weight={700} color={SOFT}>not a hand-picked pair</Txt>
        </g>
      )}
      <Txt x={1000 + (CELL_W * 1.5) / 2} y={180} size={28} weight={800} color={MODEL_LIT} opacity={lift * gridOp}>all four on</Txt>
      {['Symbol-QA  #2', 'LLM-QA  #1', 'Real-QA  #3'].map((b, k) => (
        <g key={b} opacity={badges(k)}>
          <rect x={1000 + (CELL_W * 1.5) / 2 - 100} y={366 + k * 46} width={200} height={38} rx={19} fill="rgba(52,211,153,0.14)" stroke={RIGHT} strokeWidth={2} />
          <Txt x={1000 + (CELL_W * 1.5) / 2} y={386 + k * 46} size={22} weight={800} color="#bff5dc" halo={false}>{b}</Txt>
        </g>
      ))}
      <Txt x={640} y={84} size={28} weight={700} opacity={onlyLab}>the only cell in the top 3 on all three datasets</Txt>

      {/* lines 7–9: retention */}
      {barsOp > 0.003 && (
        <g opacity={barsOp}>
          <Txt x={640} y={70} size={26} weight={700} color={SOFT} opacity={1 - formulaOp}>all four on · final retention after 100 tasks</Txt>
          <line x1={250} y1={BASE} x2={1030} y2={BASE} stroke={DIM} strokeWidth={2} />
          {STREAMS.map((st, k) => {
            const h = st.v * PX * rise[k];
            const level = lerp(st.v, AVG, pour);
            const hh = lerp(h, level * PX, pour);
            // pouring: the three bars slide together into one wide bar, then it narrows to make room for naive
            const wideX = 420 - 180 + k * 120;
            const narrowX = 300 + k * 80;
            const x = lerp(lerp(st.x - 60, wideX, pour), narrowX, narrow);
            const w = lerp(120, 80, narrow);
            return (
              <g key={st.name}>
                {rise[k] > 0.001 && <rect x={x + (pour > 0.95 ? 0 : 3)} y={BASE - hh} width={w - (pour > 0.95 ? 0 : 6)} height={hh} rx={pour > 0.95 ? 0 : 8} fill={MODEL_LIT} />}
                {rise[k] > 0.001 && pour < 0.99 && <rect x={x + 3} y={BASE - hh} width={w - 6} height={Math.min(10, hh)} rx={4} fill="#ffffff" opacity={0.25} />}
                <g opacity={1 - pour}>
                  <Txt x={st.x} y={BASE - h - 34} size={44} weight={800} opacity={win(T, [t185, t418, t443][k], 0.4)}>{`${st.v}%`}</Txt>
                  <Txt x={st.x} y={BASE + 30} size={26} weight={700} opacity={rise[k]}>{st.name}</Txt>
                  <Txt x={st.x} y={BASE + 60} size={22} color={SOFT} opacity={rise[k]}>{st.gloss}</Txt>
                </g>
              </g>
            );
          })}
          {pour > 0.95 && (() => {
            const bl = lerp(240, 300, narrow);
            const bw = lerp(360, 240, narrow);
            const gx = bl + ((T * 70) % (bw - 36));
            return <rect x={gx} y={BASE - AVG * PX} width={36} height={AVG * PX} fill="#ffffff" opacity={0.1} />;
          })()}
          {/* the poured bar's numbers */}
          <Txt x={lerp(420, 420, narrow)} y={BASE - AVG * PX - 44} size={72} weight={800} opacity={avgNum}>34.9%</Txt>
          <Txt x={420} y={BASE + 32} size={26} weight={700} opacity={avgNum}>{narrow > 0.5 ? 'composed' : 'average final retention, 100 tasks'}</Txt>
          <Txt x={lerp(640, 420, narrow)} y={lerp(84, BASE - AVG * PX - 112, narrow)} size={lerp(30, 24, narrow)} weight={700} color={SOFT} opacity={formulaOp}>
            (18.5 + 41.8 + 44.3) ÷ 3 ≈ 34.9
          </Txt>
          {naiveIn > 0.003 && (
            <g opacity={naiveIn}>
              <rect x={640} y={BASE - NAIVE * PX} width={240} height={NAIVE * PX} fill={TROUBLE} />
              <Txt x={760} y={BASE - 40} size={56} weight={800} opacity={naiveNum}>1.2%</Txt>
              <Txt x={760} y={BASE - 100} size={24} weight={700} color={SOFT} opacity={naiveNum}>(1.0 + 1.4 + 1.3) ÷ 3 ≈ 1.23</Txt>
              <Txt x={760} y={BASE + 32} size={26} weight={700}>naive fine-tuning</Txt>
            </g>
          )}
          {times28 > 0.003 && (
            <g opacity={times28}>
              <path d={`M940,${BASE - NAIVE * PX} L960,${BASE - NAIVE * PX} L960,${BASE - AVG * PX} L940,${BASE - AVG * PX}`} fill="none" stroke="#ffffff" strokeWidth={3} />
              <path d={`M548,${BASE - AVG * PX} L930,${BASE - AVG * PX}`} stroke="#ffffff" strokeWidth={1.5} strokeDasharray="5 6" opacity={0.6} />
              <Txt x={1080} y={300} size={84} weight={800}>28×</Txt>
              <Txt x={1080} y={358} size={24} weight={700} color={SOFT}>34.9 ÷ 1.23 ≈ 28</Txt>
            </g>
          )}
        </g>
      )}

      {/* line 10: factorial effects (heights a sketch) */}
      {fxOp > 0.003 && (
        <g opacity={fxOp}>
          <line x1={250} y1={BASE} x2={1030} y2={BASE} stroke={DIM} strokeWidth={2} />
          {SWITCHES.map((sw, k) => {
            const hgt = [40, 50, 120, 140][k] * fxGrow;
            const isBig = k >= 2;
            const sx = isBig ? lerp(330 + k * 150, 900, stack) : 330 + k * 150;
            const sy = isBig && k === 3 ? BASE - 120 * fxGrow * stack : BASE;
            return (
              <g key={sw.name}>
                <rect x={sx - 55} y={sy - hgt} width={110} height={hgt} rx={8} fill={sw.color} opacity={isBig ? 1 : 0.85} />
                <Txt x={330 + k * 150} y={BASE + 32} size={k === 1 ? 22 : 26} weight={700} color={sw.lit} opacity={isBig ? 1 - stack : 1}>{sw.name}</Txt>
              </g>
            );
          })}
          {extra > 0.003 && (
            <g opacity={extra}>
              <rect x={845} y={BASE - 260 - 70 * extra} width={110} height={70 * extra} rx={8} fill="#ffffff" opacity={0.9} />
              <Txt x={900} y={BASE - 260 - 70 * extra - 28} size={26} weight={800}>together: more than the sum</Txt>
            </g>
          )}
          <Txt x={900} y={BASE + 32} size={24} weight={700} color={SOFT} opacity={stack}>replay + merged</Txt>
          <Txt x={640} y={190} size={30} weight={700} opacity={win(T, tReplayMerged, 0.5) * (1 - stack)}>replay and merged: biggest gains</Txt>
          <g opacity={all3}>
            <path d="M1060,300 l12,14 l24,-30" fill="none" stroke={RIGHT} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <Txt x={1118} y={302} size={28} weight={800} anchor="start" color="#bff5dc">3 of 3</Txt>
            <Txt x={1080} y={346} size={24} weight={600} color={SOFT}>datasets</Txt>
          </g>
          <ExampleTag x={250} y={110} anchor="start" text="heights: a sketch, not data" opacity={fxGrow} />
        </g>
      )}

      {/* lines 11–12: the model, its anchors and slot, and the price */}
      {blockOp > 0.003 && (
        <g opacity={blockOp}>
          {[DATA, FUNC, WEIGHT].map((c, i) => (
            <Rope key={i} a={ropeTo[i]} b={[blk.x - blk.w / 2, blk.y - 70 + i * 70]} sag={18} color={c} progress={ropesOp} width={8} phase={T * 0.5} opacity={ropesOp > 0 ? 1 : 0} />
          ))}
          {ropesOp > 0.01 && (
            <g opacity={ropesOp}>
              <Reel x={ropeTo[0][0]} y={ropeTo[0][1]} r={26} turn={T * 0.3} />
              <rect x={ropeTo[1][0] - 42} y={ropeTo[1][1] - 32} width={84} height={60} rx={9} fill="rgba(20,16,36,0.9)" stroke={FUNC} strokeWidth={3} />
              <ChanceBars x={ropeTo[1][0] - 32} y={ropeTo[1][1] + 20} w={64} h={42} values={[0.9, 0.55, 0.4, 0.3, 0.2]} color={FUNC_LIT} />
              <Spring a={[ropeTo[2][0], ropeTo[2][1] - 30]} b={[ropeTo[2][0], ropeTo[2][1] + 12]} coils={4} amp={11} width={4} color={WEIGHT_LIT} />
              <rect x={ropeTo[2][0] - 20} y={ropeTo[2][1] + 10} width={40} height={20} rx={4} fill={WEIGHT} />
              <Txt x={ropeTo[0][0] - 44} y={ropeTo[0][1]} size={26} weight={800} color="#f3bd68" anchor="end">data</Txt>
            </g>
          )}
          {dependsOp > 0.003 && (
            <g opacity={dependsOp}>
              <path d={`M230,${ropeTo[1][1] - 30} Q214,${ropeTo[1][1] - 30} 214,${ropeTo[1][1]} L214,${ropeTo[2][1]} Q214,${ropeTo[2][1] + 30} 230,${ropeTo[2][1] + 30}`} fill="none" stroke={SOFT} strokeWidth={3} />
              <Txt x={200} y={(ropeTo[1][1] + ropeTo[2][1]) / 2 - 18} size={26} weight={700} anchor="end">depends on</Txt>
              <Txt x={200} y={(ropeTo[1][1] + ropeTo[2][1]) / 2 + 18} size={26} weight={700} anchor="end">the dataset</Txt>
            </g>
          )}
          <ModelBlock id={UID} x={blk.x} y={blk.y} w={blk.w} h={blk.h} glow={0.35} breathe={T / 7} labelSize={lerp(34, 24, shrink)} />
          <Slot x={blk.x + blk.w / 2 + 34} y={blk.y} w={lerp(40, 26, shrink)} h={blk.h * 0.86} glow={whereOp * (0.5 + 0.3 * Math.sin(T * 2))} />
          <Txt x={blk.x + blk.w / 2 + 70} y={blk.y} size={28} weight={800} color={SLOT} anchor="start" opacity={whereOp}>where it is kept</Txt>
          {misOp > 0.003 && (
            <g opacity={misOp}>
              <Cross x={(ropeTo[2][0] + blk.x - blk.w / 2) / 2} y={(ropeTo[2][1] + blk.y + 70) / 2 + 8} r={13} width={5} />
              <Txt x={blk.x} y={blk.y + blk.h / 2 + 50} size={28} weight={800} color="#ff8fa3">same square, new meaning</Txt>
            </g>
          )}
          {tagOp12 > 0.003 && (
            <g opacity={tagOp12} transform={`rotate(${Math.sin(T * 1.6) * 6} ${blk.x + blk.w / 2 - 30} ${blk.y + blk.h / 2})`}>
              <line x1={blk.x + blk.w / 2 - 30} y1={blk.y + blk.h / 2} x2={blk.x + blk.w / 2 - 30} y2={blk.y + blk.h / 2 + 34} stroke={SOFT} strokeWidth={2} />
              <path d={`M${blk.x + blk.w / 2 - 66},${blk.y + blk.h / 2 + 46} l20,-12 l52,0 l0,48 l-52,0 z`} fill="#f1e3c2" stroke="#8a6a3a" strokeWidth={2} />
              <circle cx={blk.x + blk.w / 2 - 42} cy={blk.y + blk.h / 2 + 46} r={4} fill="#8a6a3a" />
            </g>
          )}
        </g>
      )}
      {m13 > 0.003 && (
        <g>
          <line x1={400} y1={BASE} x2={960} y2={BASE} stroke={DIM} strokeWidth={2} opacity={m13} />
          {[
            { v: 13.0, x: 690, s: 'after LLM-QA' },
            { v: 13.4, x: 860, s: 'after Real-QA' },
          ].map((b) => (
            <g key={b.s}>
              <rect x={b.x - 50} y={BASE - b.v * 5 * m13} width={100} height={b.v * 5 * m13} rx={6} fill={SLOT} />
              <Txt x={b.x} y={BASE - b.v * 5 - 34} size={44} weight={800} opacity={win(T, t13, 0.4)}>{`${b.v.toFixed(1)}%`}</Txt>
              <Txt x={b.x} y={BASE - b.v * 5 - 78} size={22} color={SOFT} weight={700} opacity={win(T, t13, 0.4)}>{b.s}</Txt>
            </g>
          ))}
          <Txt x={775} y={BASE + 32} size={26} weight={700} opacity={m13}>merged LoRA</Txt>
        </g>
      )}
      {base69 > 0.003 && (
        <g>
          <rect x={440} y={BASE - 69.4 * 5 * base69} width={120} height={69.4 * 5 * base69} rx={8} fill={MODEL_LIT} />
          <rect x={440} y={BASE - 69.4 * 5 * base69} width={120} height={12} rx={6} fill="#ffffff" opacity={0.3 + 0.3 * base69Num} />
          <Txt x={500} y={BASE - 69.4 * 5 - 34} size={56} weight={800} opacity={base69Num}>69.4%</Txt>
          <Txt x={500} y={BASE + 32} size={26} weight={700} opacity={base69}>base model</Txt>
        </g>
      )}
      <g opacity={headOp}>
        <Txt x={1090} y={250} size={28} weight={700}>general skill</Txt>
        <Txt x={1090} y={288} size={24} color={SOFT}>average of</Txt>
        <Txt x={1090} y={320} size={24} color={SOFT}>4 benchmarks</Txt>
      </g>
    </g>
  );
}

export const vizScene = () => scene;
