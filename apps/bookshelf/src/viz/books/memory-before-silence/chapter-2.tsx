// Memory Before Silence, chapter 2: one grid of 60 made-up memories. A schema band, an entity match and one-hop
// neighbours grow a pool of 28 candidates; a similarity sweep scores only those, and the five strongest rise into the
// reply strip while the other 55 stay stored. It ends as a funnel: 60 → 28 → 5.
import { Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CastDefs,
  Cross,
  ExampleTag,
  GREEN,
  GREEN_LIT,
  GREY,
  MUTED,
  MemCell,
  RED,
  TEAL,
  TEAL_LIT,
  TEXT,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  ui,
} from './cast';
import type { CellTone } from './cast';

const voice = voiceTrack(recording);
const UID = 'memory-before-silence-2';
const D = voice.duration;

// ── the example store ─────────────────────────────────────────────────────
const COLS = 10;
const ROWS = 6;
const CELL = 48;
const PITCH = 56;
const GX = 274; // centre of column 0
const GY = 184; // centre of row 0
const cx = (c: number) => GX + c * PITCH;
const cy = (r: number) => GY + r * PITCH;
const GRID_L = GX - CELL / 2;
const GRID_R = cx(COLS - 1) + CELL / 2;

type RC = [number, number];
const key = ([r, c]: RC) => r * COLS + c;
const BAND = new Set<number>(Array.from({ length: 20 }, (_, i) => 2 * COLS + i)); // rows 2 and 3
const ENT_IN: RC[] = [[2, 1], [2, 4], [2, 7], [3, 2], [3, 5], [3, 8]];
const ENT_OUT: RC[] = [[1, 5], [4, 3]];
const HOPS: { from: RC; to: RC }[] = [
  { from: [1, 5], to: [1, 4] },
  { from: [1, 5], to: [0, 5] },
  { from: [2, 1], to: [1, 1] },
  { from: [4, 3], to: [4, 4] },
  { from: [4, 3], to: [5, 3] },
  { from: [3, 8], to: [4, 8] },
];
const ENT = new Set<number>([...ENT_IN, ...ENT_OUT].map(key));
const ENTO = new Set<number>(ENT_OUT.map(key));
const HOP = new Set<number>(HOPS.map((h) => key(h.to)));
const POOL = new Set<number>([...BAND, ...ENTO, ...HOP]); // 20 + 2 + 6 = 28
const WRONG: RC = [0, 8]; // the dentist visit, filed under another category
const TOP: RC[] = [[1, 5], [2, 4], [3, 5], [4, 4], [2, 7]]; // the five strongest, in strip order
const TOP_I = new Map<number, number>(TOP.map((rc, i) => [key(rc), i]));
const SCORE: number[] = (() => {
  const rand = mulberry32(42);
  return Array.from({ length: 60 }, (_, k) => {
    const v = 0.22 + rand() * 0.5;
    const t = TOP_I.get(k);
    return t === undefined ? v : 0.97 - t * 0.02;
  });
})();

// reply strip
const STRIP_X = 1125;
const slotY = (i: number) => 206 + i * 58;
// the top-100 pile of a text agent
const PILE_X = 940;
const PILE_Y = 290;
const PILE: [number, number][] = Array.from({ length: 100 }, (_, i) => [PILE_X - 58 + (i % 10) * 12 + 4.5, PILE_Y + Math.floor(i / 10) * 12 + 4.5]);
// the counter
const CNT_X = 950;
// final funnel
const FUN_X = 560;
const FUN: { n: number; word: string; y: number; color: string }[] = [
  { n: 60, word: 'cells', y: 262, color: GREY },
  { n: 28, word: 'candidates', y: 332, color: TEAL_LIT },
  { n: 5, word: 'picked', y: 402, color: GREEN_LIT },
];

const T = {
  fill: voice.on(0, 'hold'),
  reply: voice.on(0, 'spoken'),
  carry: voice.on(0, 'cannot'),
  q: voice.on(1, 'left brain'),
  turns: voice.on(1, 'turns'),
  schemas: voice.on(1, 'schemas'),
  entities: voice.on(1, 'entities'),
  vector: voice.on(1, 'touching'),
  lights: voice.on(2, 'lights'),
  narrow: voice.on(2, 'narrow'),
  fuzzy: voice.on(3, 'fuzzy'),
  adds: voice.on(3, 'adds'),
  named: voice.on(3, 'named'),
  hop: voice.on(4, 'One-hop'),
  join: voice.on(4, 'join'),
  sweep: voice.on(5, 'sweep'),
  notEvery: voice.on(5, 'not every'),
  wrong: voice.on(5, 'wrong'),
  fewer: voice.on(5, 'fewer'),
  whole: voice.on(5, 'searches'),
  five: voice.on(6, 'five'),
  rise: voice.on(6, 'rise'),
  rest: voice.on(6, 'rest'),
  funnel: voice.on(7, 'funnel'),
  dense: voice.on(7, 'dense'),
  pile: voice.on(7, 'not'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (k: string, v: number) => tl.channel<number>(k, v);
  const tw = (c: ReturnType<typeof ch>, to: number, at: number, dur: number, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });
  const life = ch('life', 0);
  tw(life, D, 0, D, ease.linear);

  const fill = ch('fill', 0.04);
  tw(fill, 1, 0.05, T.fill + 1.3, ease.linear);
  const storeTag = ch('storeTag', 0);
  tw(storeTag, 1, 0.3, 0.5);
  tw(storeTag, 0, T.funnel - 0.3, 0.4, ease.move);
  const strip = ch('strip', 0);
  tw(strip, 1, T.reply - 0.1, 0.6);
  const stripTag = ch('stripTag', 0);
  tw(stripTag, 1, T.reply - 0.05, 0.4);
  tw(stripTag, 0, T.dense - 0.4, 0.4, ease.move);
  const stripTag2 = ch('stripTag2', 0);
  tw(stripTag2, 1, T.carry - 0.05, 0.4);
  tw(stripTag2, 0, T.lights - 0.4, 0.4, ease.move);
  const pile = ch('pile', 0);
  tw(pile, 1, T.reply - 0.3, 0.7);
  tw(pile, 0, T.turns + 0.5, 0.5, ease.move);
  tw(pile, 1, T.pile - 0.05, 0.5);
  const pileX = ch('pileX', 0);
  tw(pileX, 1, T.pile - 1.0, 0.01);
  const pileCross = ch('pileCross', 0);
  tw(pileCross, 1, T.pile + 0.35, 0.4, ease.pop);

  // the query and its two tags
  const q = ch('q', 0);
  tw(q, 1, T.q - 0.05, 0.6, ease.move);
  const split = ch('split', 0);
  tw(split, 1, T.turns, 0.8, ease.move);
  const defS = ch('defS', 0);
  tw(defS, 1, T.schemas - 0.05, 0.4);
  tw(defS, 0, T.lights - 0.35, 0.4, ease.move);
  const defE = ch('defE', 0);
  tw(defE, 1, T.entities - 0.05, 0.4);
  tw(defE, 0, T.lights - 0.35, 0.4, ease.move);
  const tagNote = ch('tagNote', 0);
  tw(tagNote, 1, T.turns + 0.6, 0.4);
  const chipsOut = ch('chipsOut', 0);
  tw(chipsOut, 1, T.funnel - 0.3, 0.4, ease.move);
  const vec = ch('vec', 0);
  tw(vec, 1, T.vector - 0.05, 0.4);
  tw(vec, 0, voice.end(1) + 0.4, 0.4, ease.move);

  // the pool grows
  const band = ch('band', 0);
  tw(band, 1, T.lights - 0.05, 0.9, ease.linear);
  const dim = ch('dim', 0);
  tw(dim, 1, T.lights + 0.6, 0.8, ease.move);
  const ray = ch('ray', 0);
  tw(ray, 1, T.fuzzy - 0.05, 0.7, ease.draw);
  tw(ray, 0, T.named, 0.5, ease.move);
  const ent = ch('ent', 0);
  tw(ent, 1, T.fuzzy + 0.2, 0.6);
  const entOut = ch('entOut', 0);
  tw(entOut, 1, T.adds - 0.05, 0.8, ease.move);
  const links = ch('links', 0);
  tw(links, 1, T.hop - 0.05, 0.8, ease.draw);
  const hop = ch('hop', 0);
  tw(hop, 1, T.join - 0.05, 0.7, ease.move);

  // the counter (pool size), its equations and notes
  const cnt = ch('cnt', 0);
  tw(cnt, 1, T.lights - 0.05, 0.5);
  tw(cnt, 0, T.funnel - 0.4, 0.4, ease.move);
  const n = ch('n', 20);
  tw(n, 22, T.adds - 0.05, 0.6, ease.move);
  tw(n, 28, T.join - 0.05, 0.6, ease.move);
  tw(n, 5, T.five - 0.05, 0.6, ease.move);
  const eqA = ch('eqA', 0); // 20 of 60 / search only this pool
  tw(eqA, 1, T.lights + 0.3, 0.4);
  tw(eqA, 0, T.adds - 0.4, 0.35, ease.move);
  const poolNote = ch('poolNote', 0);
  tw(poolNote, 1, T.narrow - 0.05, 0.4);
  tw(poolNote, 0, T.adds - 0.4, 0.35, ease.move);
  const eqB = ch('eqB', 0); // 20 + 2 = 22 / added, not cut
  tw(eqB, 1, T.adds - 0.05, 0.4);
  tw(eqB, 0, T.hop - 0.35, 0.35, ease.move);
  const notCut = ch('notCut', 0);
  tw(notCut, 1, T.named - 0.05, 0.4);
  tw(notCut, 0, T.hop - 0.35, 0.35, ease.move);
  const eqC = ch('eqC', 0); // 22 + 6 = 28 / one hop = one link away
  tw(eqC, 1, T.join - 0.05, 0.4);
  tw(eqC, 0, T.sweep - 0.35, 0.35, ease.move);
  const hopNote = ch('hopNote', 0);
  tw(hopNote, 1, T.hop + 0.6, 0.4);
  tw(hopNote, 0, T.sweep - 0.35, 0.35, ease.move);
  const eqD = ch('eqD', 0); // 60 − 28 = 32 skipped
  tw(eqD, 1, T.notEvery - 0.05, 0.4);
  tw(eqD, 0, T.five - 0.35, 0.35, ease.move);
  const eqE = ch('eqE', 0); // top 5 go to the reply
  tw(eqE, 1, T.five - 0.05, 0.4);
  tw(eqE, 0, T.rest - 0.35, 0.35, ease.move);
  const eqF = ch('eqF', 0); // 60 − 5 = 55 stay stored
  tw(eqF, 1, T.rest - 0.05, 0.4);

  // scoring
  const sweep = ch('sweep', 0);
  tw(sweep, 1, T.sweep - 0.05, 1.8, ease.linear);
  const wrong = ch('wrong', 0);
  tw(wrong, 1, T.wrong - 0.05, 0.5, ease.pop);
  const wrongTag = ch('wrongTag', 0);
  tw(wrongTag, 1, T.wrong - 0.05, 0.4);
  tw(wrongTag, 0, T.fewer - 0.4, 0.35, ease.move);
  tw(wrong, 0, T.five, 0.5, ease.move);
  const fewer = ch('fewer', 0);
  tw(fewer, 1, T.fewer - 0.05, 0.4);
  tw(fewer, 0, voice.end(5) + 0.6, 0.4, ease.move);
  const all = ch('all', 0);
  tw(all, 1, T.whole - 0.05, 1.3, ease.linear);

  // the five
  const pick = ch('pick', 0);
  tw(pick, 1, T.five - 0.05, 0.6);
  const fly = ch('fly', 0);
  tw(fly, 1, T.rise - 0.05, 1.3, ease.move);
  // the funnel
  const shrink = ch('shrink', 0);
  tw(shrink, 1, T.funnel - 0.3, 1.2, ease.move);
  const fun = ch('fun', 0);
  tw(fun, 1, T.funnel + 0.3, 1.4, ease.linear);
  const denseTag = ch('denseTag', 0);
  tw(denseTag, 1, T.dense - 0.05, 0.5);

  return {
    tl, life, fill, storeTag, strip, stripTag, stripTag2, pile, pileX, pileCross, q, split, defS, defE, tagNote, chipsOut, vec, band, dim, ray,
    ent, entOut, links, hop, cnt, n, eqA, poolNote, eqB, notCut, eqC, hopNote, eqD, eqE, eqF, sweep, wrong, wrongTag,
    fewer, all, pick, fly, shrink, fun, denseTag,
  };
}
const scene = buildScene();
type Scene = typeof scene;

const SW_X0 = GRID_L - 30;
const SW_X1 = GRID_R + 30;

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof Scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const fill = g('fill');
  const band = g('band');
  const dim = g('dim');
  const ent = g('ent');
  const entOut = g('entOut');
  const hop = g('hop');
  const sweep = g('sweep');
  const swX = lerp(SW_X0, SW_X1, sweep);
  const all = g('all');
  const allX = lerp(SW_X0, SW_X1, all);
  const pick = g('pick');
  const fly = g('fly');
  const shrink = smooth(g('shrink'));
  // the grid shrinks to the left for the funnel
  const gk = lerp(1, 0.5, shrink);
  const gTx = lerp(0, 60 - GRID_L * 0.5, shrink);
  const gTy = lerp(0, 330 - 336 * 0.5, shrink);
  const toStage = (x: number, y: number): [number, number] => [gTx + x * gk, gTy + y * gk];

  // pool membership of each cell, 0..1
  const member = (k: number, r: number, c: number) => {
    if (BAND.has(k)) return clamp01(band * 1.6 - (c / COLS) * 0.6 - (r - 2) * 0.1);
    if (ENTO.has(k)) return entOut;
    if (HOP.has(k)) return hop;
    return 0;
  };

  const cells: { k: number; r: number; c: number }[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ k: r * COLS + c, r, c });

  const ringCells = cells.filter(({ k }) => POOL.has(k));

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the grid ─────────────────────────────────────────────── */}
      <g transform={`translate(${gTx} ${gTy}) scale(${gk})`}>
        {/* the pool's outline: a teal ring around the union of its cells */}
        <g>
          {ringCells.map(({ k, r, c }) => {
            const m = member(k, r, c);
            if (m <= 0.01) return null;
            const e = 9 * m + (CELL / 2) * (1 - m) * 0;
            const sz = CELL * m + 2 * e;
            return <rect key={`o${k}`} x={cx(c) - sz / 2} y={cy(r) - sz / 2} width={sz} height={sz} rx={14} fill={TEAL_LIT} opacity={0.95} />;
          })}
          {ringCells.map(({ k, r, c }) => {
            const m = member(k, r, c);
            if (m <= 0.01) return null;
            const e = 6 * m;
            const sz = CELL * m + 2 * e;
            return <rect key={`i${k}`} x={cx(c) - sz / 2} y={cy(r) - sz / 2} width={sz} height={sz} rx={12} fill={colors.BG} />;
          })}
        </g>
        {/* one-hop links */}
        {g('links') > 0.01 &&
          HOPS.map(({ from, to }, i) => {
            const [x1, y1] = [cx(from[1]), cy(from[0])];
            const [x2, y2] = [cx(to[1]), cy(to[0])];
            const u = clamp01(g('links') * 1.5 - i * 0.08);
            const mx = (x1 + x2) / 2 + (y2 - y1) * 0.35;
            const my = (y1 + y2) / 2 - (x2 - x1) * 0.35;
            const ex = lerp(x1, x2, u);
            const ey = lerp(y1, y2, u);
            return (
              <path
                key={i}
                d={`M ${x1} ${y1} Q ${lerp(x1, mx, u)} ${lerp(y1, my, u)} ${ex} ${ey}`}
                fill="none"
                stroke={BLUE_LIT}
                strokeWidth={4}
                strokeLinecap="round"
                opacity={0.95 * (1 - shrink)}
              />
            );
          })}
        {cells.map(({ k, r, c }) => {
          const appear = clamp01(fill * (ROWS + 2) - r - c / COLS);
          if (appear <= 0.01) return null;
          const inPool = POOL.has(k);
          const m = member(k, r, c);
          const isEnt = ENT.has(k);
          const entU = isEnt ? (ENTO.has(k) ? entOut : ent) : 0;
          const scored = inPool && swX > cx(c) - CELL / 2 ? clamp01((swX - cx(c) + CELL / 2) / 60) : 0;
          const ti = TOP_I.get(k);
          const isTop = ti !== undefined;
          const picked = isTop ? pick : 0;
          const flyU = isTop ? smooth(fly * 1.4 - ti * 0.1) : 0;
          let tone: CellTone = 'grey';
          let toTone: CellTone | undefined;
          let u = 0;
          if (m > 0) {
            tone = 'grey';
            toTone = 'teal';
            u = m;
          }
          if (entU > 0) {
            tone = m > 0.99 || BAND.has(k) ? 'teal' : 'grey';
            if (BAND.has(k) && m < 0.99) tone = 'grey';
            toTone = 'blue';
            u = entU;
          }
          if (picked > 0) {
            tone = isEnt ? 'blue' : 'teal';
            toTone = 'green';
            u = picked;
          }
          const dimmed = !inPool ? dim : 0;
          const op = appear * lerp(1, 0.42, dimmed) * (isTop ? 1 - flyU : 1);
          const allGlow = bump(allX, cx(c), 70) * (all < 1 ? 1 : 0);
          const score = SCORE[k];
          const isWrong = k === key(WRONG);
          return (
            <g key={k}>
              {isTop && flyU > 0.01 && (
                <rect x={cx(c) - CELL / 2} y={cy(r) - CELL / 2} width={CELL} height={CELL} rx={10} fill="none" stroke={GREEN_LIT} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="5 5" />
              )}
              <MemCell uid={UID} x={cx(c)} y={cy(r) + (1 - appear) * 10} size={CELL} tone={tone} toTone={toTone} u={u} opacity={op} glow={0.6 * picked * (1 - flyU)} />
              {scored > 0 && (
                <rect x={cx(c) - CELL / 2} y={cy(r) - CELL / 2} width={CELL} height={CELL} rx={10} fill="#ffffff" opacity={scored * score * 0.42 * (1 - picked) * (isTop ? 1 - flyU : 1)} />
              )}
              {allGlow > 0.01 && <rect x={cx(c) - CELL / 2 - 3} y={cy(r) - CELL / 2 - 3} width={CELL + 6} height={CELL + 6} rx={12} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={allGlow} />}
              {isWrong && g('wrong') > 0.01 && (
                <circle cx={cx(c)} cy={cy(r)} r={CELL * 0.78 * (0.8 + 0.2 * g('wrong'))} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="8 6" opacity={g('wrong')} transform={`rotate(${life * 30} ${cx(c)} ${cy(r)})`} />
              )}
            </g>
          );
        })}
        {/* the similarity sweep: only across the candidates */}
        {sweep > 0.001 && sweep < 0.999 && (
          <g>
            <rect x={swX - 3} y={GY - CELL / 2 - 16} width={6} height={ROWS * PITCH + 24} rx={3} fill={GREEN_LIT} />
            <rect x={swX - 40} y={GY - CELL / 2 - 16} width={40} height={ROWS * PITCH + 24} fill={GREEN} opacity={0.12} />
          </g>
        )}
        {all > 0.001 && all < 0.999 && (
          <rect x={allX - 3} y={GY - CELL / 2 - 16} width={6} height={ROWS * PITCH + 24} rx={3} fill={GREEN_LIT} opacity={0.8} />
        )}
      </g>

      {/* the store's name: an example */}
      {g('storeTag') > 0.01 && (
        <g opacity={g('storeTag')}>
          <ExampleTag x={GRID_L - 18} y={314} anchor="end" text="60 made-up" />
          <ExampleTag x={GRID_L - 18} y={342} anchor="end" text="memories" />
        </g>
      )}

      {/* ── the query and its tags ─────────────────────────────────── */}
      {g('q') > 0.01 && (
        <g opacity={g('q') * (1 - g('chipsOut'))}>
          {(() => {
            const sp = smooth(g('split'));
            const x0 = lerp(-480, 60, smooth(g('q')));
            const qw = 470;
            return (
              <g>
                {sp < 0.99 && (
                  <g opacity={1 - sp}>
                    <rect x={x0} y={56} width={qw} height={46} rx={23} fill="#1c2436" stroke={TEXT} strokeOpacity={0.6} strokeWidth={2} />
                    <Txt x={x0 + qw / 2} y={88} size={28} weight={600}>What did I say about the café?</Txt>
                  </g>
                )}
                {sp > 0.01 && (
                  <g opacity={sp}>
                    {/* schema tag */}
                    <g transform={`translate(${lerp(x0, 60, sp)} ${lerp(56, 40, sp)})`}>
                      <rect width={150} height={40} rx={20} fill={TEAL} stroke={TEAL_LIT} strokeWidth={2} />
                      <Txt x={75} y={28} size={24} weight={700} color="#e9fffd" halo={false}>daily life</Txt>
                    </g>
                    {/* entity tag */}
                    <g transform={`translate(${lerp(x0 + 300, 60, sp)} ${lerp(56, 92, sp)})`}>
                      <rect width={150} height={40} rx={20} fill={BLUE} stroke={BLUE_LIT} strokeWidth={2} opacity={1} />
                      <circle cx={75} cy={20} r={44} fill={BLUE} opacity={0.25 * bump(s.t, T.fuzzy + 0.3, 0.6)} />
                      <Txt x={75} y={28} size={24} weight={700} color="#f2f7ff" halo={false}>café</Txt>
                    </g>
                  </g>
                )}
              </g>
            );
          })()}
          <Txt x={228} y={68} size={26} anchor="start" opacity={g('defS')}>schema: a kind of memory</Txt>
          <Txt x={228} y={120} size={26} anchor="start" opacity={g('defE')}>entity: a named person or thing</Txt>
          <Txt x={228} y={68} size={24} anchor="start" color={TEAL_LIT} opacity={g('split') * (1 - g('defS')) * clamp01(s.t > T.schemas ? 1 : 0) * clamp01((T.sweep - s.t) / 0.4)}>schema</Txt>
          <Txt x={228} y={120} size={24} anchor="start" color={BLUE_LIT} opacity={g('split') * (1 - g('defE')) * clamp01(s.t > T.entities ? 1 : 0) * clamp01((T.sweep - s.t) / 0.4)}>entity</Txt>
          <ExampleTag x={60} y={150} text="made-up tags" opacity={g('tagNote') * (1 - band)} />
        </g>
      )}
      {/* rays from the entity tag to the cells it matches */}
      {g('ray') > 0.01 &&
        [...ENT_IN, ...ENT_OUT].map(([r, c], i) => {
          const u = clamp01(g('ray') * 1.4 - i * 0.05);
          const x1 = 210;
          const y1 = 112;
          return <line key={i} x1={x1} y1={y1} x2={lerp(x1, cx(c), u)} y2={lerp(y1, cy(r), u)} stroke={BLUE_LIT} strokeWidth={2} opacity={0.55 * g('ray')} />;
        })}

      {/* vector ranking has not started */}
      {g('vec') > 0.01 && (
        <g opacity={g('vec')}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={CNT_X - 70} y={268 + i * 22} width={140 - i * 28} height={14} rx={7} fill={MUTED} opacity={0.75} />
          ))}
          <Cross x={CNT_X - 10} y={300} s={42} w={7} />
          <Txt x={CNT_X} y={385} size={26}>vector ranking</Txt>
        </g>
      )}

      {/* ── the counter ───────────────────────────────────────────── */}
      {g('cnt') > 0.01 && (
        <g opacity={g('cnt')}>
          <Txt x={CNT_X} y={300} size={104} weight={800} color={g('n') < 10 ? GREEN_LIT : TEAL_LIT}>{Math.round(g('n'))}</Txt>
          <Txt x={CNT_X} y={340} size={28} color={TEXT} opacity={(1 - g('pick')) * (1 - g('eqD'))}>candidates</Txt>
          <Txt x={CNT_X} y={340} size={28} color={TEXT} opacity={g('eqD')}>scored</Txt>
          <Txt x={CNT_X} y={340} size={28} color={GREEN_LIT} opacity={g('pick')}>picked</Txt>
          {[
            { op: g('eqA'), a: 'of 60 cells', b: '' },
            { op: g('eqB'), a: '20 + 2 = 22', b: '' },
            { op: g('eqC'), a: '22 + 6 = 28', b: '' },
            { op: g('eqD'), a: '60 − 28 = 32', b: 'skipped' },
            { op: g('eqE'), a: 'top 5 go', b: 'to the reply' },
            { op: g('eqF'), a: '60 − 5 = 55', b: 'stay stored' },
          ].map(({ op, a, b }) =>
            op > 0.01 ? (
              <g key={a} opacity={op}>
                <Txt x={CNT_X} y={386} size={30} weight={700}>{a}</Txt>
                {b && <Txt x={CNT_X} y={420} size={26} color={TEXT}>{b}</Txt>}
              </g>
            ) : null,
          )}
          <Txt x={CNT_X} y={420} size={26} color={TEAL_LIT} opacity={g('poolNote')}>search only these</Txt>
          <Txt x={CNT_X} y={420} size={26} color={BLUE_LIT} opacity={g('notCut')}>added, not cut</Txt>
          <Txt x={CNT_X} y={420} size={26} color={BLUE_LIT} opacity={g('hopNote')}>one hop = one link</Txt>
        </g>
      )}

      {/* explainer above the grid */}
      <Txt x={GRID_R} y={140} size={26} anchor="end" color={RED} opacity={g('wrongTag')}>dropped: filed under the wrong category</Txt>
      <Txt x={GRID_R} y={140} size={26} anchor="end" color={GREEN_LIT} opacity={g('fewer')}>if only 3 hits: search all 60</Txt>

      {/* ── text agents' top 100 ─────────────────────────────────── */}
      {g('pile') > 0.01 && (
        <g opacity={g('pile')} transform={`translate(${g('pileX') * 70} 0)`}>
          <Txt x={PILE_X} y={234} size={26} color={TEXT}>text agents</Txt>
          <Txt x={PILE_X} y={272} size={34} weight={800} color={MUTED}>top 100</Txt>
          {PILE.map(([x, y], i) => (
            <rect key={i} x={x - 4.5} y={y - 4.5} width={9} height={9} rx={2} fill={mix(GREY, '#9aa6ba', ((i * 37) % 11) / 14)} />
          ))}
          <Cross x={PILE_X} y={PILE_Y + 58} s={60} w={8} opacity={g('pileCross')} />
        </g>
      )}

      {/* ── the reply strip ─────────────────────────────────────── */}
      {g('strip') > 0.01 && (
        <g opacity={g('strip')}>
          <rect x={STRIP_X - 40} y={slotY(0) - 40} width={80} height={slotY(4) - slotY(0) + 80} rx={20} fill="#121a2a" stroke={GREEN_LIT} strokeOpacity={0.55} strokeWidth={2} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={STRIP_X - CELL / 2} y={slotY(i) - CELL / 2} width={CELL} height={CELL} rx={10} fill="none" stroke={GREEN_LIT} strokeOpacity={0.35 + 0.15 * Math.sin(life * 2 + i)} strokeWidth={2} strokeDasharray="6 5" />
          ))}
          <Txt x={STRIP_X} y={130} size={28} opacity={g('stripTag')}>a spoken reply</Txt>
          <Txt x={STRIP_X} y={164} size={28} color={GREEN_LIT} weight={700} opacity={g('stripTag2')}>can take 5</Txt>
          <Txt x={STRIP_X} y={146} size={30} color={GREEN_LIT} weight={700} opacity={g('denseTag')}>dense evidence</Txt>
        </g>
      )}
      {/* the five, rising into the strip */}
      {TOP.map(([r, c], i) => {
        const flyU = smooth(fly * 1.4 - i * 0.1);
        if (flyU <= 0.001) return null;
        const [sx, sy] = toStage(cx(c), cy(r));
        const x = lerp(sx, STRIP_X, flyU);
        const y = lerp(sy, slotY(i), flyU) - Math.sin(flyU * Math.PI) * 60;
        return <MemCell key={i} uid={UID} x={x} y={y} size={CELL} tone={ENT.has(key([r, c])) ? 'blue' : 'teal'} toTone="green" u={1} glow={0.5} />;
      })}

      {/* ── the funnel ──────────────────────────────────────────── */}
      {g('fun') > 0.01 &&
        FUN.map(({ n, word, y, color }, i) => {
          const u = smooth(g('fun') * 3 - i);
          if (u <= 0.001) return null;
          const w = n * 4 * u;
          return (
            <g key={n} opacity={clamp01(u * 2)}>
              <rect x={FUN_X - w / 2} y={y - 18} width={Math.max(w, 2)} height={36} rx={8} fill={color} opacity={0.9} />
              <text x={FUN_X + 140} y={y + 14} fontFamily={ui} fontSize={26} textAnchor="start">
                <tspan fontSize={40} fontWeight={800} fill={color}>{n}</tspan>
                <tspan fontSize={26} fontWeight={600} fill={TEXT} dx={10}>{word}</tspan>
              </text>
            </g>
          );
        })}
      <ExampleTag x={FUN_X} y={464} anchor="middle" text="an example: 60 → 28 → 5" opacity={g('fun')} />
    </g>
  );
}

export const vizScene = () => scene;
