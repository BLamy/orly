// Differential Dataflow, chapter 1: one cream ledger page — a restless graph, three wasteful tables, then a ledger of
// eight difference chips whose running sums are six edge bars, replayed forward, backward, compacted and cancelled.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { ChannelRef, SceneState } from '../../core';
import {
  Arrow,
  CastDefs,
  Chip,
  CHIP_FIELDS,
  CHIP_H,
  CHIP_INK,
  CHIP_SOFT,
  CHIP_W,
  Glow,
  INK,
  Label,
  MAGENTA,
  MAGENTA_LIT,
  MINUS,
  MINUS_LIT,
  Node,
  PLUS,
  PLUS_LIT,
  RULE,
  SOFT,
  bump,
  clamp01,
  diffText,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  steps,
  ui,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'differential-dataflow-1';

// ── the example: three rounds of the cursors example ──
const LEDGER: { data: string; t: number; d: number }[] = [
  { data: '1→2', t: 1, d: +1 },
  { data: '2→1', t: 1, d: +1 },
  { data: '2→3', t: 2, d: +1 },
  { data: '3→2', t: 2, d: +1 },
  { data: '1→2', t: 2, d: -1 },
  { data: '3→4', t: 3, d: +1 },
  { data: '4→3', t: 3, d: +1 },
  { data: '2→3', t: 3, d: -1 },
];
const EDGES = ['1→2', '2→1', '2→3', '3→2', '3→4', '4→3'];
const TABLES = [
  { rows: ['1→2', '2→1'], rep: [false, false], count: '2 rows' },
  { rows: ['2→1', '2→3', '3→2'], rep: [true, false, false], count: '3 rows · 1 repeated' },
  { rows: ['2→1', '3→2', '3→4', '4→3'], rep: [true, true, false, false], count: '4 rows · 2 repeated' },
];
// after compaction + consolidation the 1→2 pair (rows 0 and 4) is dropped
const KEPT_INDEX = [-1, 0, 1, 2, -1, 3, 4, 5];

// ── layout ──
type Rect = { x: number; y: number; w: number; h: number };
const WIDE: Rect = { x: 150, y: 46, w: 980, h: 500 };
const NARROW: Rect = { x: 70, y: 46, w: 540, h: 500 };
const rowY = (i: number) => 108 + i * 53;
const CHIP_X = 370; // chip centre in ledger mode
const RACK_X = (i: number) => 735 + i * 90;
const FLOOR = 420;
const UNIT = 150;
const HEAD_X = 960;
const CUR = { start: 80, t1: 188, t2: 347, t3: 509 };

// graph nodes (round view)
const NODE_X = [340, 540, 740, 940];
const NODE_Y = 300;
const GRAPH_EDGES: { a: number; b: number }[] = [
  { a: 0, b: 1 },
  { a: 1, b: 0 },
  { a: 1, b: 2 },
  { a: 2, b: 1 },
  { a: 2, b: 3 },
  { a: 3, b: 2 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const page = tl.channel<Rect>('page', WIDE);
  const pageIn = vis(tl, 'pageIn', 0, undefined, 0.35);
  tl.tween(page, NARROW, { at: voice.at(4) + 0.2, dur: 1.2, ease: ease.move });

  // line 0: the restless graph
  const nodesIn = tl.channel('nodesIn', 0);
  tl.tween(nodesIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  const e0 = voice.on(0, 'edges'); // round 1
  const e1 = voice.on(0, 'edges#2'); // round 2
  const gone = voice.on(0, 'taken');
  const r3 = voice.end(0) + 0.05;
  const draw = [e0, e0 + 0.35, e1, e1 + 0.3, r3 + 0.15, r3 + 0.4].map((at, i) => {
    const ch = tl.channel(`edge${i}`, 0);
    tl.tween(ch, 1, { at, dur: 0.8, ease: ease.draw });
    return ch;
  });
  const strike12 = tl.channel('strike12', 0);
  tl.tween(strike12, 1, { at: gone, dur: 0.35, ease: ease.enter });
  tl.tween(strike12, 2, { at: gone + 0.5, dur: 0.5, ease: ease.move });
  const strike23 = tl.channel('strike23', 0);
  tl.tween(strike23, 1, { at: r3 + 0.75, dur: 0.35, ease: ease.enter });
  tl.tween(strike23, 2, { at: r3 + 1.2, dur: 0.5, ease: ease.move });
  const round = steps(tl, 'round', 0, [
    [e0 - 0.15, 1, 0.45],
    [voice.on(0, 'Every') - 0.05, 2, 0.5],
    [r3, 3, 0.5],
  ]);
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(1, 'every'), dur: 1.2, ease: ease.move });

  // line 1: three whole tables
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(1, 'Three') + 0.05, dur: 2.3, ease: ease.linear });
  const repeats = tl.channel('repeats', 0);
  tl.tween(repeats, 1, { at: voice.on(1, 'some'), dur: 0.6, ease: ease.enter });
  const counts = tl.channel('counts', 0);
  tl.tween(counts, 1, { at: voice.on(1, 'rows'), dur: 1.4, ease: ease.linear });
  const again = tl.channel('again', 0);
  tl.tween(again, 1, { at: voice.on(1, 'all'), dur: 1.0, ease: ease.linear });

  // line 2: throw the copies away, keep a ledger
  const toss = tl.channel('toss', 0);
  tl.tween(toss, 1, { at: voice.on(2, 'throws'), dur: 1.0, ease: ease.move });
  const ruled = tl.channel('ruled', 0);
  tl.tween(ruled, 1, { at: voice.on(2, 'keeps'), dur: 1.2, ease: ease.draw });
  const c0In = tl.channel('c0In', 0);
  tl.tween(c0In, 1, { at: voice.on(2, 'Each'), dur: 0.9, ease: ease.move });
  const fData = vis(tl, 'fData', voice.on(2, 'data') - 0.05, voice.at(3), 0.45);
  const fTime = vis(tl, 'fTime', voice.on(2, 'time') - 0.05, voice.at(3), 0.45);
  const fDiff = vis(tl, 'fDiff', voice.on(2, 'diff') - 0.05, voice.at(4), 0.45);

  // line 3: what a diff means
  const colIn = [
    voice.on(3, 'positive'),
    voice.on(3, 'Negative'),
    voice.on(3, 'Other'),
    voice.on(3, 'remove'),
  ].map((at, i) => vis(tl, `col${i}`, at - 0.05, voice.at(4), 0.45, 0.5));
  const copies = [
    [voice.on(3, 'adds'), 1.0],
    [voice.on(3, 'removes'), 0.9],
    [voice.on(3, 'add'), 1.2],
    [voice.on(3, 'that'), 0.9],
  ].map(([at, dur], i) => {
    const ch = tl.channel(`copy${i}`, 0);
    tl.tween(ch, 1, { at: at - 0.05, dur, ease: ease.move });
    return ch;
  });
  const exTag = vis(tl, 'exTag', voice.on(3, 'positive'), voice.at(4), 0.5);

  // line 4: the full ledger, the multiset, the rack
  const c0Row = tl.channel('c0Row', 0);
  tl.tween(c0Row, 1, { at: voice.at(4) + 0.2, dur: 1.2, ease: ease.move });
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 1, { at: voice.at(4) + 0.9, dur: 2.6, ease: ease.linear });
  const multiset = vis(tl, 'multiset', voice.on(4, 'multiset') - 0.05, voice.on(5, 'time') - 0.1, 0.5, 0.4);
  const sumLbl = vis(tl, 'sumLbl', voice.on(4, 'multiplicity') - 0.05, voice.on(6, 'Nothing') - 0.2, 0.5, 0.35);
  const rack = tl.channel('rack', 0);
  tl.tween(rack, 1, { at: voice.on(4, 'bar') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(rack, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(rack, 1, { at: voice.at(8), dur: 0.7, ease: ease.enter });

  // line 5: sweep time forward
  const cursorIn = vis(tl, 'cursorIn', voice.at(5), voice.at(7), 0.4, 0.4);
  const cursor = steps(
    tl,
    'cursor',
    CUR.start,
    [
      [voice.on(5, 'time') - 0.05, CUR.t1, 1.0],
      [voice.on(5, 'replay') + 0.1, CUR.t2, 2.3],
      [voice.on(5, 'one') - 0.2, CUR.t3, 1.7],
      [voice.on(6, 'history') - 0.05, CUR.t2, 1.1],
      [voice.on(6, 'sum'), CUR.t1, 0.9],
      [voice.on(6, 'blurs'), CUR.t3, 1.2],
    ],
    ease.linear,
  );
  const timeLbl = vis(tl, 'timeLbl', voice.on(5, 'time') - 0.05, voice.at(7), 0.4, 0.4);
  const replay = vis(tl, 'replay', voice.at(5), voice.on(6, 'blurs'), 0.6, 0.8);

  // line 6: backwards, appended, compaction
  const appended = vis(tl, 'appended', voice.on(6, 'Nothing') - 0.05, voice.on(6, 'compaction') - 0.1, 0.5, 0.3);
  const compLbl = vis(tl, 'compLbl', voice.on(6, 'compaction') - 0.05, voice.at(7), 0.5, 0.4);
  const haze = vis(tl, 'haze', voice.on(6, 'compaction') - 0.05, voice.on(7, 'Once'), 0.9, 0.8);

  // line 7: the 1→2 pair cancels
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(7, 'edge'), dur: 1.1, ease: ease.move });
  const bornLit = vis(tl, 'bornLit', voice.on(7, 'born') - 0.05, voice.on(7, 'compaction'), 0.4, 0.5);
  const retrLit = vis(tl, 'retrLit', voice.on(7, 'retracted') - 0.05, voice.on(7, 'compaction'), 0.4, 0.5);
  const toT2 = tl.channel('toT2', 0);
  tl.tween(toT2, 1, { at: voice.on(7, 'compaction'), dur: 0.8, ease: ease.move });
  const together = tl.channel('together', 0);
  tl.tween(together, 1, { at: voice.on(7, 'puts'), dur: 1.0, ease: ease.move });
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.on(7, 'plus'), dur: 0.9, ease: ease.move });
  const sumEq = vis(tl, 'sumEq', voice.on(7, 'plus') - 0.05, voice.end(7) + 0.3, 0.5, 0.5);
  const dropPair = tl.channel('dropPair', 0);
  tl.tween(dropPair, 1, { at: voice.on(7, 'consolidation'), dur: 0.8, ease: ease.move });
  const close = tl.channel('close', 0);
  tl.tween(close, 1, { at: voice.on(7, 'drop'), dur: 0.9, ease: ease.move });

  // line 8: states → differences
  const states = vis(tl, 'states', voice.on(8, 'states') - 0.4, undefined, 0.45);
  const strike = tl.channel('strike', 0);
  tl.tween(strike, 1, { at: voice.on(8, 'states'), dur: 0.5, ease: ease.enter });
  const diffs = vis(tl, 'diffs', voice.on(8, 'start') - 0.05, undefined, 0.5);
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(8, 'differences'), dur: 0.9, ease: ease.draw });
  const motto = vis(tl, 'motto', voice.on(8, 'collection') - 0.1, undefined, 0.6);

  return {
    tl,
    life,
    page,
    pageIn,
    nodesIn,
    draw,
    strike12,
    strike23,
    round,
    shrink,
    cards,
    repeats,
    counts,
    again,
    toss,
    ruled,
    c0In,
    fData,
    fTime,
    fDiff,
    colIn,
    copies,
    exTag,
    c0Row,
    fill,
    multiset,
    sumLbl,
    rack,
    cursorIn,
    cursor,
    timeLbl,
    replay,
    appended,
    compLbl,
    haze,
    lift,
    bornLit,
    retrLit,
    toT2,
    together,
    merge,
    sumEq,
    dropPair,
    close,
    states,
    strike,
    diffs,
    ring,
    motto,
  };
}
const scene = buildScene();

/** the paper label colour */
const ON_PAPER = CHIP_INK;

function Paper({ r, life, opacity }: { r: { x: number; y: number; w: number; h: number }; life: number; opacity: number }) {
  const sheen = ((life * 22) % (r.w + 700)) - 350;
  const clipId = `${UID}-pageClip`;
  return (
    <g opacity={opacity}>
      <defs>
        <clipPath id={clipId}>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={14} />
        </clipPath>
        <linearGradient id={`${UID}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <Glow uid={UID} id="gPaper" x={r.x + r.w / 2} y={r.y + r.h / 2} r={Math.max(r.w, r.h) * 0.85} />
      <rect x={r.x + 6} y={r.y + 12} width={r.w} height={r.h} rx={14} fill="#000" opacity={0.4} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={14} fill={`url(#${UID}-paper)`} />
      <g clipPath={`url(#${clipId})`}>
        <rect
          x={r.x + sheen}
          y={r.y - 40}
          width={160}
          height={r.h + 80}
          fill={`url(#${UID}-sheen)`}
          transform={`rotate(14 ${r.x + sheen + 80} ${r.y + r.h / 2})`}
          opacity={0.5}
        />
      </g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={14} fill="none" stroke="#e3d7c2" strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g<number>(S.life);
  const page = g<Rect>(S.page);
  const pageIn = g<number>(S.pageIn);
  const nodesIn = g<number>(S.nodesIn);
  const shrink = g<number>(S.shrink);
  const toss = g<number>(S.toss);
  const ruled = g<number>(S.ruled);
  const c0In = g<number>(S.c0In);
  const c0Row = g<number>(S.c0Row);
  const fill = g<number>(S.fill);
  const rack = g<number>(S.rack);
  const cursor = g<number>(S.cursor);
  const replay = g<number>(S.replay);
  const haze = g<number>(S.haze);
  const lift = g<number>(S.lift);
  const toT2 = g<number>(S.toT2);
  const together = g<number>(S.together);
  const merge = g<number>(S.merge);
  const dropPair = g<number>(S.dropPair);
  const close = g<number>(S.close);
  const narrowU = clamp01((page.x - WIDE.x) / (NARROW.x - WIDE.x));

  const cardsP = g<number>(S.cards);
  // ── the graph (line 0–1) ──
  const graphOp = nodesIn * (1 - smooth(stag(cardsP, 2, 3, 1.2)));
  const gs = lerp(1, 0.55, shrink);
  const gx = (x: number) => lerp(x, 370 + (x - 640) * 0.55, shrink);
  const gy = (y: number) => lerp(y, 108 + (y - NODE_Y) * 0.55, shrink);
  const strike12 = g<number>(S.strike12);
  const strike23 = g<number>(S.strike23);
  const edgeOp = (i: number) => {
    if (i === 0) return 1 - clamp01(strike12 - 1);
    if (i === 2) return 1 - clamp01(strike23 - 1);
    return 1;
  };
  const edgeStrike = (i: number) => (i === 0 ? clamp01(strike12) : i === 2 ? clamp01(strike23) : 0);
  const round = g<number>(S.round);
  const roundN = Math.max(1, Math.round(round));
  const roundOp = round < 0.5 ? clamp01(round * 2) : 1 - bump(round - Math.floor(round)) * 0.85;

  const graph =
    graphOp > 0.01 ? (
      <g opacity={graphOp}>
        {GRAPH_EDGES.map((e, i) => {
          const p = g<number>(S.draw[i]);
          const bobA = Math.sin(life * 1.4 + e.a * 1.7) * 6 * (1 - shrink);
          const bobB = Math.sin(life * 1.4 + e.b * 1.7) * 6 * (1 - shrink);
          return (
            <Arrow
              key={i}
              x1={gx(NODE_X[e.a])}
              y1={gy(NODE_Y + bobA)}
              x2={gx(NODE_X[e.b])}
              y2={gy(NODE_Y + bobB)}
              r1={46 * gs}
              r2={46 * gs}
              bend={-50 * gs}
              p={p}
              color={PLUS}
              width={8 * gs}
              opacity={edgeOp(i)}
              strike={edgeStrike(i) * (1 - shrink)}
            />
          );
        })}
        {NODE_X.map((x, i) => {
          const bob = Math.sin(life * 1.4 + i * 1.7) * 6 * (1 - shrink);
          const u = stag(nodesIn, i, 4, 1.5);
          return <Node key={i} uid={UID} x={gx(x)} y={gy(NODE_Y + bob)} r={46 * gs * (0.6 + 0.4 * u)} text={String(i + 1)} opacity={u} />;
        })}
        <Label x={640} y={150} text={`round ${roundN}`} size={38} weight={700} color={ON_PAPER} opacity={roundOp * (1 - shrink)} />
        <Label x={640} y={500} text="an example" size={22} weight={500} color={CHIP_SOFT} opacity={clamp01(round) * (1 - shrink)} />
      </g>
    ) : null;

  // ── three whole tables (line 1) ──
  const repeats = g<number>(S.repeats);
  const countsP = g<number>(S.counts);
  const again = g<number>(S.again);
  const cardEls =
    cardsP > 0 && toss < 1
      ? TABLES.map((t, k) => {
          const u = smooth(stag(cardsP, k, 3, 1.2));
          if (u <= 0) return null;
          const cx0 = 330 + k * 310;
          const cy0 = 310;
          const x = lerp(330, cx0, u);
          const y = lerp(110, cy0, u) + toss * toss * 260;
          const sc = lerp(0.25, 1, u) * lerp(1, 0.35, toss);
          const rot = toss * [-22, 14, 28][k];
          const op = clamp01(u * 1.5) * (1 - clamp01(toss * 1.25));
          const h = 84 + t.rows.length * 50;
          const cu = stag(countsP, k, 3, 1);
          return (
            <g key={k} transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`} opacity={op}>
              <rect x={-138} y={-128} width={276} height={h} rx={14} fill="#000" opacity={0.18} transform="translate(4 8)" />
              <rect x={-138} y={-128} width={276} height={h} rx={14} fill="#fff" stroke={CHIP_INK} strokeWidth={2.5} />
              <text x={0} y={-94} fontSize={28} fontWeight={700} fontFamily={ui} fill={CHIP_SOFT} textAnchor="middle" dominantBaseline="middle">
                {`round ${k + 1}`}
              </text>
              <line x1={-110} y1={-70} x2={110} y2={-70} stroke={RULE} strokeWidth={2} />
              {t.rows.map((r, j) => {
                const rep = t.rep[j];
                const col = mix(CHIP_INK, rep ? '#a3a9b3' : MAGENTA, repeats);
                const pulse = rep ? bump(again * 2 - j * 0.3) : 0;
                return (
                  <g key={j}>
                    {rep && repeats > 0.01 && (
                      <rect x={-100} y={-66 + j * 50} width={200} height={44} rx={8} fill="#a3a9b3" opacity={0.18 * repeats + 0.25 * pulse} />
                    )}
                    <text x={0} y={-43 + j * 50} fontSize={34} fontWeight={700} fontFamily={mono} fill={col} textAnchor="middle" dominantBaseline="middle">
                      {r}
                    </text>
                  </g>
                );
              })}
              {cu > 0.01 && (
                <text
                  x={0}
                  y={h - 128 + 32}
                  fontSize={24}
                  fontWeight={600}
                  fontFamily={ui}
                  fill={k === 0 ? MAGENTA : CHIP_INK}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  opacity={cu}
                >
                  {t.count}
                </text>
              )}
            </g>
          );
        })
      : null;

  // ── ledger rules and time ruler ──
  const rowAt = (i: number) => {
    const ni = KEPT_INDEX[i];
    return ni < 0 ? rowY(i) : lerp(rowY(i), rowY(ni), close);
  };
  const rules: ReactNode[] = [];
  if (ruled > 0.01) {
    for (let i = -1; i < 8; i++) {
      const u = stag(ruled, i + 1, 9, 2);
      const y = rowY(i) + 26.5;
      rules.push(
        <line key={`r${i}`} x1={page.x + 20} y1={y} x2={page.x + 20 + (page.w - 40) * u} y2={y} stroke={RULE} strokeWidth={2} opacity={pageIn} />,
      );
    }
  }
  // ruler bands: t1 rows 0–1, t2 rows 2–4, t3 rows 5–7; compaction folds t1 into t2; consolidation re-spaces
  const compU = Math.max(toT2, haze > 0.01 ? smooth(haze) : 0, close);
  const bandMid = (a: number, b: number) => (rowAt(a) + rowAt(b)) / 2;
  const t1y = bandMid(0, 1);
  const t2yFull = bandMid(2, 4);
  const t2yComp = close > 0 ? lerp(bandMid(0, 4), (rowY(0) + rowY(2)) / 2, close) : bandMid(0, 4);
  const t3y = close > 0 ? lerp(bandMid(5, 7), (rowY(3) + rowY(5)) / 2, close) : bandMid(5, 7);
  const rx = page.x + 46;
  const rulerTxt = clamp01(fill * 3);
  const ruler =
    ruled > 0.01 ? (
      <g opacity={clamp01(ruled * 1.5) * pageIn}>
        <line x1={rx + 20} y1={rowY(0) - 26} x2={rx + 20} y2={rowY(0) - 26 + (rowY(7) - rowY(0) + 52) * rulerTxt} stroke={MAGENTA} strokeWidth={3} opacity={0.55} />
        <text x={rx - 4} y={lerp(t1y, t2yComp, compU)} fontSize={26} fontWeight={700} fontFamily={mono} fill={ON_PAPER} textAnchor="middle" dominantBaseline="middle" opacity={(1 - compU) * rulerTxt}>
          t1
        </text>
        <text x={rx - 4} y={lerp(t2yFull, t2yComp, compU)} fontSize={26} fontWeight={700} fontFamily={mono} fill={compU > 0.5 ? MAGENTA : ON_PAPER} textAnchor="middle" dominantBaseline="middle" opacity={rulerTxt}>
          t2
        </text>
        <text x={rx - 4} y={t3y} fontSize={26} fontWeight={700} fontFamily={mono} fill={ON_PAPER} textAnchor="middle" dominantBaseline="middle" opacity={rulerTxt}>
          t3
        </text>
        {[1.5, 4.5].map((b, i) => {
          const y = b === 1.5 ? (rowAt(1) + rowAt(2)) / 2 : close > 0 ? lerp((rowY(4) + rowY(5)) / 2, (rowY(2) + rowY(3)) / 2, close) : (rowY(4) + rowY(5)) / 2;
          return <line key={i} x1={rx + 10} y1={y} x2={rx + 30} y2={y} stroke={MAGENTA} strokeWidth={3} opacity={(i === 0 ? 1 - compU : 0.8) * rulerTxt} />;
        })}
      </g>
    ) : null;

  // ── chips ──
  const fData = g<number>(S.fData);
  const fTime = g<number>(S.fTime);
  const fDiff = g<number>(S.fDiff);
  const bornLit = g<number>(S.bornLit);
  const retrLit = g<number>(S.retrLit);
  const chipEls: ReactNode[] = [];
  const pairEls: ReactNode[] = [];
  const crossed = (i: number) => smooth((cursor - rowY(i) + 8) / 16);
  const chipX = lerp(WIDE.x + WIDE.w / 2, CHIP_X, narrowU);
  LEDGER.forEach((c, i) => {
    const ty = rowAt(i);
    let x = chipX;
    let y = ty;
    let sc = 1;
    let op = 1;
    if (i === 0) {
      // the first chip: slides in large, then settles into row 0
      if (c0In <= 0) return;
      const bigX = 640;
      const bigY = 140;
      x = lerp(lerp(1200, bigX, c0In), CHIP_X, c0Row);
      y = lerp(bigY + Math.sin(life * 1.2) * 4, ty, c0Row);
      sc = lerp(1.45, 1, c0Row);
      op = clamp01(c0In * 2);
    } else {
      const u = smooth(stag(fill, i - 1, 7, 1.6));
      if (u <= 0) return;
      x = lerp(1240, CHIP_X, u);
      op = clamp01(u * 2);
    }
    const lit = replay > 0.01 ? smooth(1 - Math.abs(cursor - rowY(i)) / 30) * replay : 0;
    const dimmed = replay * 0.55 * (1 - crossed(i));
    const isPair = i === 0 || i === 4;
    const compT = i === 0 || i === 1 ? toT2 : 0;
    const fieldLit: [number, number, number] | undefined = i === 0 && c0Row < 1 ? [fData, fTime, fDiff] : undefined;
    if (isPair && lift > 0.001) {
      // dashed slot left behind
      chipEls.push(
        <rect
          key={`slot${i}`}
          x={CHIP_X - CHIP_W / 2}
          y={ty - CHIP_H / 2}
          width={CHIP_W}
          height={CHIP_H}
          rx={12}
          fill="none"
          stroke="#b9ae9b"
          strokeWidth={2.5}
          strokeDasharray="9 8"
          opacity={clamp01(lift * 2) * (1 - close)}
        />,
      );
      // lifted out to the right, side by side, then together, then merged
      const ax = 930;
      const ay = i === 0 ? lerp(232, 308, together) : lerp(392, 372, together);
      const my = 340;
      const yy = lerp(ay, my, merge);
      const px = lerp(x, ax, lift);
      const py = lerp(y, yy, lift) - bump(lift) * 30;
      const ps = lerp(1, 1.3, lift);
      const mergedOp = 1 - smooth((merge - 0.55) / 0.3);
      pairEls.push(
        <Chip
          key={`c${i}`}
          uid={UID}
          x={px}
          y={py}
          s={ps}
          data={c.data}
          time={`t${c.t}`}
          time2={i === 0 ? 't2' : undefined}
          timeU={i === 0 ? toT2 : 0}
          diff={c.d}
          opacity={op * mergedOp}
          lit={i === 0 ? bornLit : retrLit}
        />,
      );
      return;
    }
    chipEls.push(
      <Chip
        key={`c${i}`}
        uid={UID}
        x={x}
        y={y}
        s={sc}
        data={c.data}
        time={`t${c.t}`}
        time2={compT > 0 ? 't2' : undefined}
        timeU={compT}
        diff={c.d}
        opacity={op * (1 - dimmed)}
        lit={lit}
        fieldLit={fieldLit}
      />,
    );
  });
  // the merged pair: one chip with diff 0 that flattens and is dropped
  if (merge > 0.5 && dropPair < 1) {
    const u = smooth((merge - 0.55) / 0.3);
    pairEls.push(
      <Chip key="merged" uid={UID} x={930} y={340} s={1.3} squash={1 - smooth(dropPair)} data="1→2" time="t2" diff={0} opacity={u * (1 - smooth((dropPair - 0.6) / 0.4))} />,
    );
  }

  // field labels under the big first chip
  const bigFieldLbl =
    c0In > 0 && c0Row < 1
      ? (['data', 'time', 'diff'] as const).map((w, k) => {
          const v = [fData, fTime, fDiff][k];
          if (v <= 0.01) return null;
          const fx = 640 + CHIP_FIELDS[k] * 1.45;
          return (
            <g key={w} opacity={v * (1 - c0Row)}>
              <line x1={fx} y1={140 + 40} x2={fx} y2={140 + 58} stroke={MAGENTA} strokeWidth={3} />
              <text x={fx} y={140 + 80} fontSize={34} fontWeight={700} fontFamily={ui} fill={MAGENTA} textAnchor="middle" dominantBaseline="middle">
                {w}
              </text>
            </g>
          );
        })
      : null;

  // ── diff examples (line 3) ──
  const COLS = [
    { d: 1, lbl: ['one copy more'], start: 0, end: 1 },
    { d: -1, lbl: ['one copy less'], start: 1, end: 0 },
    { d: 3, lbl: ['three copies', 'at once'], start: 0, end: 3 },
    { d: -2, lbl: ['two copies less'], start: 2, end: 0 },
  ];
  const exTag = g<number>(S.exTag);
  const exampleEls = COLS.map((c, k) => {
    const v = g<number>(S.colIn[k]);
    if (v <= 0.01) return null;
    const cp = g<number>(S.copies[k]);
    const cx = 310 + k * 220;
    const color = c.d > 0 ? PLUS : MINUS;
    const n = Math.max(c.start, c.end);
    const pulse = bump(cp);
    return (
      <g key={k} opacity={v}>
        <text x={cx} y={c.lbl.length > 1 ? 258 : 268} fontSize={25} fontWeight={600} fontFamily={ui} fill={ON_PAPER} textAnchor="middle" dominantBaseline="middle">
          {c.lbl.map((l, j) => (
            <tspan key={j} x={cx} dy={j === 0 ? 0 : 28}>
              {l}
            </tspan>
          ))}
        </text>
        <g transform={`translate(${cx} 334) scale(${1 + 0.12 * pulse})`}>
          <rect x={-62} y={-30} width={124} height={60} rx={14} fill={color} />
          <text x={0} y={2} fontSize={40} fontWeight={800} fontFamily={ui} fill="#fff" textAnchor="middle" dominantBaseline="middle">
            {diffText(c.d)}
          </text>
        </g>
        {Array.from({ length: n }, (_, j) => {
          const arriving = c.end > c.start;
          // each copy has its own slice of the motion
          const u = smooth(stag(cp, j, n, 0.8));
          const restY = 462 - j * 40;
          let y = restY;
          let op = 1;
          if (arriving) {
            y = lerp(350, restY, u);
            op = clamp01(u * 3);
          } else {
            y = restY - u * 110;
            op = 1 - u;
          }
          if (op <= 0.01) return null;
          return (
            <g key={j} opacity={op}>
              <rect x={cx - 52} y={y - 17} width={104} height={34} rx={8} fill="#fff" stroke={arriving ? PLUS : MINUS} strokeWidth={2.5} />
              <text x={cx} y={y + 1} fontSize={22} fontWeight={700} fontFamily={mono} fill={ON_PAPER} textAnchor="middle" dominantBaseline="middle">
                1→2
              </text>
            </g>
          );
        })}
        <line x1={cx - 70} y1={482} x2={cx + 70} y2={482} stroke="#cbbfa9" strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  });

  // ── the rack of edge bars ──
  const values = EDGES.map((e) => LEDGER.reduce((acc, c, i) => (c.data === e ? acc + c.d * crossed(i) : acc), 0));
  const falling = EDGES.map((e) =>
    LEDGER.reduce((acc, c, i) => (c.data === e && c.d < 0 ? Math.max(acc, smooth(1 - Math.abs(cursor - rowY(i)) / 34) * replay) : acc), 0),
  );
  const cursorOn = clamp01(g<number>(S.cursorIn));
  const near = EDGES.map((e) => LEDGER.reduce((acc, c, i) => (c.data === e ? Math.max(acc, smooth(1 - (Math.abs(cursor - rowY(i)) - 30) / 40)) : acc), 0) * cursorOn);
  const rackEls =
    rack > 0.01 ? (
      <g>
        <line x1={RACK_X(0) - 50} y1={FLOOR} x2={RACK_X(0) - 50 + (RACK_X(5) - RACK_X(0) + 100) * clamp01(rack * 1.4)} y2={FLOOR} stroke={SOFT} strokeWidth={3} opacity={0.7} />
        {EDGES.map((e, i) => {
          const u = stag(rack, i, 6, 1.5);
          if (u <= 0.01) return null;
          const v = values[i];
          const h = v * UNIT;
          const x = RACK_X(i);
          const top = FLOOR - h;
          const shimmer = 0.5 + 0.5 * Math.sin(life * 1.6 + i);
          const fall = falling[i];
          const col = mix(PLUS_LIT, MINUS_LIT, fall);
          return (
            <g key={e} opacity={u}>
              {h > 1 && (
                <>
                  <rect x={x - 28} y={top} width={56} height={h} rx={6} fill={`url(#${UID}-barPlus)`} />
                  <rect x={x - 28} y={top} width={56} height={Math.min(h, 10)} rx={5} fill={col} opacity={0.9} />
                  <rect x={x - 14} y={top + 12} width={6} height={Math.max(0, h - 20)} rx={3} fill="#fff" opacity={0.12 + 0.12 * shimmer} />
                </>
              )}
              <rect x={x - 28} y={FLOOR - 4} width={56} height={8} rx={4} fill={col} opacity={0.85} />
              <text x={x} y={top - 26} fontSize={32} fontWeight={800} fontFamily={ui} fill={fall > 0.2 ? MINUS_LIT : INK} textAnchor="middle" dominantBaseline="middle" opacity={near[i]}>
                {Math.round(v)}
              </text>
            </g>
          );
        })}
        <text y={FLOOR + 32} fontSize={26} fontWeight={700} fontFamily={mono} fill={INK} textAnchor="middle" dominantBaseline="middle">
          {EDGES.map((e, i) => (
            <tspan key={e} x={RACK_X(i)} fillOpacity={stag(rack, i, 6, 1.5)}>
              {e}
            </tspan>
          ))}
        </text>
      </g>
    ) : null;

  // ── the time cursor ──
  const cursorIn = g<number>(S.cursorIn);
  const cursorEl =
    cursorIn > 0.01 ? (
      <g opacity={cursorIn}>
        <rect x={page.x + 70} y={cursor - 12} width={page.w - 86} height={24} rx={12} fill={MAGENTA_LIT} opacity={0.16 + 0.06 * Math.sin(life * 4)} />
        <line x1={page.x + 70} y1={cursor} x2={page.x + page.w - 16} y2={cursor} stroke={MAGENTA} strokeWidth={4} />
        <path d={`M${page.x + 58},${cursor - 13} L${page.x + 80},${cursor} L${page.x + 58},${cursor + 13} Z`} fill={MAGENTA} />
      </g>
    ) : null;

  // ── haze of compaction over the old rows ──
  const hazeEl =
    haze > 0.01 ? (
      <g opacity={haze}>
        <rect x={page.x + 10} y={rowY(0) - 26} width={58} height={rowY(4) - rowY(0) + 52} rx={14} fill={MAGENTA} opacity={0.14} />
        <rect x={page.x + 14} y={rowY(0) - 22} width={50} height={rowY(4) - rowY(0) + 44} rx={12} fill="none" stroke={MAGENTA} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.7} />
      </g>
    ) : null;

  // ── headings on the right ──
  const multiset = g<number>(S.multiset);
  const sumLbl = g<number>(S.sumLbl);
  const timeLbl = g<number>(S.timeLbl);
  const appended = g<number>(S.appended);
  const compLbl = g<number>(S.compLbl);
  const tNow = cursor <= CUR.t1 + 1 ? 1 : cursor <= CUR.t2 + 1 ? 2 : 3;
  const sumEq = g<number>(S.sumEq);
  const states = g<number>(S.states);
  const strike = g<number>(S.strike);
  const diffs = g<number>(S.diffs);
  const ring = g<number>(S.ring);
  const motto = g<number>(S.motto);
  const rackOp = Math.min(1, rack * 3);

  return (
    <g>
      <CastDefs uid={UID} />
      <Paper r={page} life={life} opacity={pageIn} />
      {rules}
      {ruler}
      {graph}
      {cardEls}
      {exampleEls}
      {exTag > 0.01 && <Label x={640} y={518} text="an example" size={22} weight={500} color={CHIP_SOFT} opacity={exTag} />}
      {chipEls}
      {hazeEl}
      {cursorEl}
      {bigFieldLbl}
      {rackEls}
      <Label x={HEAD_X} y={lerp(250, 112, rackOp)} text="multiset" size={lerp(72, 54, rackOp)} weight={800} color={INK} opacity={multiset} />
      <Label x={HEAD_X} y={108} text={`time t${tNow}`} size={58} weight={800} color={MAGENTA_LIT} opacity={timeLbl} family={ui} />
      <Label x={HEAD_X} y={lerp(320, 170, rackOp)} text="multiplicity = sum of its diffs" size={28} weight={600} color={SOFT} opacity={sumLbl} />
      <Label x={HEAD_X} y={170} text="appended, never overwritten" size={28} weight={600} color={SOFT} opacity={appended} />
      <Label x={HEAD_X} y={170} text="compaction blurs old times" size={28} weight={600} color={SOFT} opacity={compLbl} />
      {/* line 7: the pair */}
      {pairEls}
      <Label x={930} y={176} text="born t1" size={32} weight={700} color={PLUS_LIT} opacity={bornLit} />
      <Label x={930} y={338} text="retracted t2" size={32} weight={700} color={MINUS_LIT} opacity={retrLit} />
      <Label x={930} y={236} text="+1 −1 = 0" size={52} weight={800} color={INK} opacity={sumEq} />
      {/* line 8 */}
      {states > 0.01 && (
        <g opacity={states}>
          <text x={800} y={100} fontSize={44} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle">
            states
          </text>
          <line x1={800 - 70} y1={102} x2={800 - 70 + 140 * strike} y2={102} stroke={MINUS_LIT} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
      {diffs > 0.01 && (
        <g opacity={diffs}>
          <text x={898} y={100} fontSize={40} fontWeight={700} fontFamily={ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle">
            →
          </text>
          <text x={1050} y={100} fontSize={44} fontWeight={800} fontFamily={ui} fill={PLUS_LIT} textAnchor="middle" dominantBaseline="middle">
            differences
          </text>
          {ring > 0.01 && (
            <ellipse
              cx={1050}
              cy={100}
              rx={138}
              ry={40}
              fill="none"
              stroke={PLUS_LIT}
              strokeWidth={4}
              pathLength={1}
              strokeDasharray={`${ring} 1`}
              transform="rotate(-4 1050 100)"
            />
          )}
        </g>
      )}
      <Label x={HEAD_X} y={166} text="a collection is the running" size={30} weight={600} color={INK} opacity={motto} />
      <Label x={HEAD_X} y={204} text="sum of its changes" size={30} weight={600} color={INK} opacity={motto} />
    </g>
  );
}

export const vizScene = () => scene;
