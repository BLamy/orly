// Search the Claim, Keep the Source, chapter 2: one ranking board. A single column splits into four lanes that rank
// the same four claim cards differently; the lanes vote and braid into one fused column, its top window is reread,
// one paper is capped, and the winners stand with their DOI and evidence still attached.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  BLUE,
  BLUE_LIT,
  Card,
  CastDefs,
  Chip,
  Cross,
  GOOD,
  GREY,
  MUTED,
  Magnifier,
  Page,
  TEXT,
  Tag,
  Tether,
  Tick,
  Txt,
  beats,
  chipW,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'askchem-2';

// ───────────────────────── the made-up example ─────────────────────────
const LETTERS = ['X', 'Y', 'Z', 'W'];
const X = 0;
const Y = 1;
const Z = 2;
const W = 3;
/** each lane's ranking, best first (the plan's made-up orders) */
const LANE_ORDER = [
  [Z, X, Y, W], // full text
  [X, Y, W, Z], // dense
  [Y, X, W, Z], // taxonomy
  [X, Y, Z, W], // paper
];
const LANE_NAME = ['full text', 'dense', 'taxonomy', 'paper'];
const LANE_DEF = ['exact words', 'meaning, not words', 'a tree of topics', 'nearby papers'];
const rankIn = (lane: number, card: number) => LANE_ORDER[lane].indexOf(card);
const K = 60;
/** reciprocal rank fusion: the sum over lanes of 1/(60 + rank) */
const RRF = LETTERS.map((_, c) => LANE_ORDER.reduce((sum, _l, l) => sum + 1 / (K + rankIn(l, c) + 1), 0));
const FUSED = [0, 1, 2, 3].sort((a, b) => RRF[b] - RRF[a]); // X, Y, Z, W
const fusedRank = (c: number) => FUSED.indexOf(c);
const SCORE = RRF.map((v) => v.toFixed(4)); // 0.0650 0.0645 0.0635 0.0630
const X_TERMS = LANE_ORDER.map((_, l) => `1/${K + rankIn(l, X) + 1}`); // 1/62 1/61 1/62 1/61
const X_SUM = `${X_TERMS.join(' + ')} = ${SCORE[X]}`;
const PAPER_OF = ['A', 'B', 'A', 'C']; // X and Z from paper A, Y from B, W from C (made up)

// ───────────────────────── layout ─────────────────────────
const LX = [190, 390, 590, 790];
const AUTHOR_X = 1000;
const ROW = (r: number) => 246 + r * 86;
const TW = 150;
const TH = 68;
const COL0_X = 590;
const FX = 1090; // the fused column beside the lanes
const FW = 200;
const CX2 = 600; // the fused column, centred
const CROW = (r: number) => 206 + r * 90;
const CW2 = 300;
const CH2 = 74;
const SUM_Y = 128;
const SUM_X0 = 490 - (X_SUM.length * 26 * 0.6) / 2;
const termX = (i: number) => SUM_X0 + (i * 7 + 2) * 26 * 0.6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const b = beats(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const query = b.up('query', 0, 0.5);
  const column = b.up('column', 0.15, 0.6);
  const aqueous = b.life('aqueous', voice.on(0, 'vocabulary'), voice.end(2) + 0.5, 0.5, 0.5);
  const crack = b.up('crack', voice.on(0, 'bet'), 0.6, ease.draw);
  const split = b.up('split', voice.on(0, 'one#2'), 1.1, ease.move);

  // lanes light, then sort
  const laneAt = [voice.on(1, 'Full'), voice.on(2, 'Dense'), voice.on(3, 'Taxonomy'), voice.on(3, 'paper')];
  const sortAt = [voice.on(1, 'exact'), voice.on(2, 'surface'), voice.on(3, 'Taxonomy') + 0.35, voice.on(3, 'paper') + 0.3];
  const defOut = [voice.at(2) - 0.1, voice.at(3) - 0.1, voice.at(4) - 0.2, voice.at(4) - 0.2];
  const laneOn = laneAt.map((at, l) => b.up(`lane${l}`, at, 0.5));
  const laneSort = sortAt.map((at, l) => b.up(`sort${l}`, at, 0.9, ease.move));
  const laneDef = laneAt.map((at, l) => b.life(`def${l}`, at, defOut[l], 0.5, 0.4));
  const qExact = b.life('qExact', voice.on(1, 'exact'), voice.end(1) + 0.4, 0.4, 0.4);
  const zTick = b.life('zTick', voice.on(1, 'terminology'), voice.end(1) + 0.4, 0.4, 0.4);
  const qMeaning = b.life('qMeaning', voice.on(2, 'meaning'), voice.end(2) + 0.5, 0.4, 0.4);
  const author = b.life('author', voice.on(3, 'Author'), voice.at(4) + 0.3, 0.6, 0.5);

  // line 4: votes, braid, scores
  const formula = b.life('formula', voice.on(4, 'Reciprocal'), voice.at(5) - 0.1, 0.6, 0.5);
  const chips = b.up('chips', voice.on(4, 'lets'), 1.1, ease.linear);
  const braid = b.up('braid', voice.on(4, 'high'), 1.5, ease.move);
  const sumIn = b.up('sumIn', voice.on(4, 'high') + 0.9, 0.5);
  const sumOut = b.up('sumOut', voice.at(5) - 0.1, 0.5, ease.move);
  const scores = b.life('scores', voice.on(4, 'place') + 0.8, voice.on(5, 'cross') + 0.2, 0.5, 0.5);
  const star = b.life('star', voice.on(4, 'lucky'), voice.on(5, 'cross') + 0.2, 0.5, 0.5);

  // line 5: centre, the window, the reread, the swap
  const center = b.up('center', voice.at(5) - 0.1, 1.3, ease.move);
  const bracket = b.life('bracket', voice.on(5, 'cross') + 0.3, voice.on(6, 'cap') - 0.2, 0.6, 0.5);
  const ceLabel = b.life('ceLabel', voice.on(5, 'encoder'), voice.at(6) + 0.4, 0.5, 0.4);
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: voice.on(5, 'reads'), dur: voice.after(5, 'claims') - voice.on(5, 'reads'), ease: ease.linear });
  const lensOn = b.life('lensOn', voice.on(5, 'reads') - 0.2, voice.after(5, 'claims') + 0.1, 0.3, 0.4);
  const swap = b.up('swap', voice.on(5, 'adjusts'), 1.0, ease.move);

  // line 6: papers and the cap
  const tags = b.up('tags', voice.on(6, 'Paper'), 0.6);
  const visLine = b.up('visLine', voice.on(6, 'diversity'), 0.7, ease.draw);
  const rule = b.life('rule', voice.on(6, 'cap'), voice.on(7, 'evidence') + 0.4, 0.5, 0.5);
  const cap = b.up('cap', voice.on(6, 'cap') + 0.2, 0.9, ease.move);
  const prolific = b.up('prolific', voice.on(6, 'one'), voice.end(6) - voice.on(6, 'one'), ease.linear);

  // line 7: the winners keep their evidence
  const zGone = b.up('zGone', voice.on(7, 'ranking'), 0.6);
  const shuffle = b.up('shuffle', voice.on(7, 'ranking'), 1.3, ease.linear);
  const widen = b.up('widen', voice.on(7, 'evidence'), 1.0, ease.move);
  const doiTick = b.up('doiTick', voice.on(7, 'identifier'), 0.5, ease.pop);
  const quote = b.up('quote', voice.on(7, 'quote'), 0.5, ease.pop);
  const locator = b.up('locator', voice.on(7, 'locator'), 0.5, ease.pop);

  return {
    tl,
    clock,
    query,
    column,
    aqueous,
    crack,
    split,
    laneOn,
    laneSort,
    laneDef,
    qExact,
    zTick,
    qMeaning,
    author,
    formula,
    chips,
    braid,
    sumIn,
    sumOut,
    scores,
    star,
    center,
    bracket,
    ceLabel,
    lens,
    lensOn,
    swap,
    tags,
    visLine,
    rule,
    cap,
    prolific,
    zGone,
    shuffle,
    widen,
    doiTick,
    quote,
    locator,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
/** each made-up card has its own shape, so it can be followed from lane to lane without a letter */
function Glyph({ c, x, y, r = 15, color = '#f1f5fb' }: { c: number; x: number; y: number; r?: number; color?: string }) {
  if (c === X) return <circle cx={x} cy={y} r={r} fill={color} />;
  if (c === Y) return <rect x={x - r * 0.88} y={y - r * 0.88} width={r * 1.76} height={r * 1.76} rx={3} fill={color} />;
  if (c === Z) return <polygon points={`${x},${y - r * 1.05} ${x + r * 1.05},${y + r * 0.8} ${x - r * 1.05},${y + r * 0.8}`} fill={color} />;
  return <polygon points={`${x},${y - r * 1.15} ${x + r * 1.05},${y} ${x},${y + r * 1.15} ${x - r * 1.05},${y}`} fill={color} />;
}

function Tile({
  x,
  y,
  w = TW,
  h = TH,
  c,
  lit = 1,
  opacity = 1,
  grey = 0,
  glow = 0,
  letter = false,
  lines = true,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  c: number;
  lit?: number;
  opacity?: number;
  grey?: number;
  glow?: number;
  letter?: boolean;
  lines?: boolean;
}) {
  if (opacity <= 0.01) return null;
  const dim = Math.max(grey, 1 - lit);
  const ink = mix('#f1f5fb', '#8c95a5', dim);
  const gx = x - w / 2 + (letter ? 28 : 38);
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 7} y={y - h / 2 - 7} width={w + 14} height={h + 14} rx={20} fill="none" stroke={AMBER} strokeWidth={3.5} opacity={glow} />}
      <Card uid={UID} x={x - w / 2} y={y - h / 2} w={w} h={h} grey={dim}>
        <Glyph c={c} x={gx} y={y + 3} r={letter ? 12 : 15} color={ink} />
        {letter && (
          <text x={gx + 24} y={y + 15} fontSize={34} fontFamily={ui} fontWeight={800} fill={ink}>
            {LETTERS[c]}
          </text>
        )}
        {lines &&
          [0, 1].map((i) => (
            <rect key={i} x={x - w / 2 + (letter ? 104 : 70)} y={y - 4 + i * 14} width={(w - (letter ? 128 : 92)) * (i ? 0.6 : 0.92)} height={6} rx={3} fill={mix('#5b7fc0', '#4b5563', dim)} opacity={0.85} />
          ))}
      </Card>
    </g>
  );
}

function Star({ x, y, r = 16, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`;
  }).join(' ');
  return <polygon points={pts} fill={AMBER_LIT} stroke="#7a4b05" strokeWidth={1.5} opacity={opacity} />;
}

type G = (c: { key: string }) => number;

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: G = (c) => s.get(c as never) as number;
  const S = scene;
  const t = g(S.clock);
  const split = g(S.split);
  const braid = g(S.braid);
  const center = smooth(g(S.center));
  const laneOn = S.laneOn.map(g);
  const laneSort = S.laneSort.map(g);
  const laneDef = S.laneDef.map(g);
  const swap = g(S.swap);
  const cap = g(S.cap);
  const widen = smooth(g(S.widen));
  const shuffle = g(S.shuffle);
  const zGone = g(S.zGone);
  const chips = g(S.chips);
  const sumIn = g(S.sumIn);
  const sumOut = g(S.sumOut);
  const crack = g(S.crack);
  const qExact = g(S.qExact);
  const qMeaning = g(S.qMeaning);
  const lanesGone = center; // lanes and ribbons leave as the fused column moves to the middle

  // the fused column: beside the lanes, then centred and larger, then shifted left to make room for the papers
  const fx = lerp(FX, CX2, center) - widen * 130;
  const fRow = (r: number) => lerp(ROW(r), CROW(r), center);
  const fw = lerp(FW, CW2, center);
  const fh = lerp(TH, CH2, center);
  const fusedPos = (c: number) => {
    let r = fusedRank(c);
    if (c === Z) r += swap; // the cross encoder swaps Z (3rd) and W (4th)
    if (c === W) r -= swap;
    if (c === Z) r += cap * 0.55; // capped: dropped below the visible line
    return r;
  };
  const fusedY = (c: number) => {
    const p = fusedPos(c);
    const i = Math.floor(p);
    return lerp(fRow(i), fRow(i + 1), p - i);
  };
  const fusedShift = (c: number) => {
    const u = clamp01(shuffle * 1.5 - c * 0.17);
    return Math.sin(u * Math.PI) * (c === Y ? 70 : c === W ? -60 : 36);
  };

  // tiles in the lanes
  const laneX = (l: number) => lerp(COL0_X, LX[l], smooth(split));
  const laneY = (l: number, c: number) => {
    const u = smooth(laneSort[l]);
    return lerp(ROW(c), ROW(rankIn(l, c)), u);
  };
  const laneBob = (l: number, c: number) => {
    const u = smooth(laneSort[l]);
    const r0 = c;
    const r1 = rankIn(l, c);
    return r0 !== r1 ? Math.sin(u * Math.PI) * (r1 < r0 ? 34 : -18) : 0;
  };

  const tiles = [];
  const ribbons = [];
  if (lanesGone < 0.999) {
    for (let l = 0; l < 4; l++) {
      if (split <= 0.001 && l > 0) continue;
      const lit = split < 0.5 ? 1 : laneOn[l];
      for (let c = 0; c < 4; c++) {
        const x = laneX(l) + laneBob(l, c);
        const y = laneY(l, c);
        const glow = (l === 0 && c === Z ? qExact : 0) + (l === 1 && c === X ? qMeaning : 0);
        tiles.push(<Tile key={`${l}-${c}`} x={x} y={y} c={c} lit={lit} glow={glow} opacity={1 - lanesGone} letter={split < 0.5} />);
        // the braid: one ribbon from every lane's copy to the card's place in the fused column
        const bu = clamp01(braid * 1.5 - l * 0.15);
        if (bu > 0.001) {
          const x1 = x + TW / 2;
          const x2 = fx - fw / 2;
          const y2 = fusedY(c);
          const d = `M${x1},${y} C${x1 + 120},${y} ${x2 - 160},${y2} ${x2},${y2}`;
          const isX = c === X;
          ribbons.push(
            <path
              key={`r${l}-${c}`}
              d={d}
              fill="none"
              stroke={isX ? AMBER : BLUE}
              strokeWidth={isX ? 5 : 3.5}
              strokeOpacity={(isX ? 0.85 : 0.5) * (1 - lanesGone)}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${bu} 2`}
            />,
          );
        }
      }
    }
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-rail`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE} stopOpacity="0.22" />
          <stop offset="1" stopColor={BLUE} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* the query */}
      <Query g={g} />

      {/* lit lanes stand on soft rails of light */}
      {[0, 1, 2, 3].map((l) => {
        const on = laneOn[l] * (1 - lanesGone);
        if (on <= 0.01) return null;
        return <rect key={l} x={LX[l] - TW / 2 - 12} y={132} width={TW + 24} height={ROW(3) + TH / 2 + 26 - 132} rx={22} fill={`url(#${UID}-rail)`} opacity={on} />;
      })}

      {/* line 0: one column, cracked, then four */}
      <Txt x={COL0_X} y={176} size={30} color={MUTED} weight={600} opacity={g(S.column) * (1 - split)}>
        one method?
      </Txt>

      {ribbons}
      {tiles}

      {crack > 0.01 && split < 0.6 && (
        <path
          d={`M${COL0_X - 96},${ROW(0) + 30} L${COL0_X - 24},${ROW(1) - 10} L${COL0_X - 56},${ROW(1) + 40} L${COL0_X + 26},${ROW(2) + 6} L${COL0_X - 8},${ROW(2) + 52} L${COL0_X + 96},${ROW(3) + 14}`}
          fill="none"
          stroke={BAD}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={`${crack} 2`}
          opacity={1 - clamp01(split * 2.2)}
        />
      )}

      {/* lane names and what each one rewards */}
      {[0, 1, 2, 3].map((l) => {
        const on = laneOn[l] * (1 - lanesGone);
        if (on <= 0.01) return null;
        return (
          <g key={l} opacity={on}>
            <Txt x={LX[l]} y={162} size={30} color={BLUE_LIT} weight={700}>
              {LANE_NAME[l]}
            </Txt>
            <Txt x={LX[l]} y={ROW(3) + TH / 2 + 34} size={22} color={MUTED} weight={500} opacity={laneDef[l]}>
              {LANE_DEF[l]}
            </Txt>
          </g>
        );
      })}

      {/* what lights each card up */}
      <PhraseNote x={LX[0] + 20} y={ROW(0) - TH / 2 - 10} c={Z} text="“Suzuki coupling …”" opacity={qExact * (1 - braid)} />
      <Tick x={LX[0] + TW / 2 - 2} y={ROW(0) - TH / 2 + 2} r={15} p={g(S.zTick)} opacity={1 - lanesGone} />
      <PhraseNote x={LX[1] + 40} y={ROW(0) - TH / 2 - 10} c={X} text="“aqueous cross-coupling”" opacity={qMeaning * (1 - braid)} />

      {/* the author lane, dashed, never lit */}
      <g opacity={g(S.author)}>
        <rect x={AUTHOR_X - TW / 2 - 14} y={ROW(0) - TH / 2} width={TW + 28} height={ROW(3) - ROW(0) + TH} rx={18} fill="none" stroke={GREY} strokeWidth={2.5} strokeDasharray="10 8" />
        <Txt x={AUTHOR_X} y={162} size={30} color={GREY} weight={700}>
          author
        </Txt>
        <Txt x={AUTHOR_X} y={ROW(1) + 30} size={22} color={MUTED} weight={500}>
          only for
        </Txt>
        <Txt x={AUTHOR_X} y={ROW(1) + 60} size={22} color={MUTED} weight={500}>
          person names
        </Txt>
      </g>

      {/* line 4: each lane's vote for X, on its X, then into the sum */}
      {chips > 0.01 &&
        sumIn < 0.999 &&
        [0, 1, 2, 3].map((l) => {
          const u = clamp01(chips * 1.6 - l * 0.2);
          if (u <= 0.01) return null;
          const fly = smooth(clamp01(braid * 2 - l * 0.12));
          const x = lerp(laneX(l) + 28, termX(l), fly);
          const y = lerp(laneY(l, X), SUM_Y - 9, fly);
          return <Chip key={l} x={x} y={y} text={X_TERMS[l]} size={22} isMono anchor="middle" fill="#3a2a08" stroke={AMBER} color={AMBER_LIT} opacity={u * (1 - sumIn)} />;
        })}
      <Txt x={SUM_X0} y={SUM_Y} size={26} anchor="start" font={mono} color={TEXT} weight={700} opacity={sumIn * (1 - sumOut)}>
        {X_TERMS.join(' + ')} = <tspan fill={AMBER_LIT}>{SCORE[X]}</tspan>
      </Txt>
      <Txt x={FX} y={176} size={30} font={mono} color={AMBER_LIT} weight={700} opacity={g(S.formula)}>
        1/(60 + rank)
      </Txt>

      {/* the fused column */}
      {braid > 0.5 &&
        [0, 1, 2, 3].map((c) => {
          const op = clamp01((braid - 0.6) / 0.3) * (c === Z ? 1 - zGone : 1);
          if (op <= 0.01) return null;
          const x = fx + fusedShift(c);
          const y = fusedY(c);
          const w = c === Z ? fw : lerp(fw, 500, widen);
          return (
            <g key={c}>
              <Tile x={x - fw / 2 + w / 2} y={y} w={w} h={fh} c={c} grey={c === Z ? cap * 0.85 : 0} opacity={op} letter lines={widen < 0.3 && g(S.scores) < 0.01} />
              <WinnerFields c={c} x={x - fw / 2} y={y} s={s} />
            </g>
          );
        })}
      <FusedLabels g={g} s={s} t={t} fx={fx} fw={fw} fRow={fRow} fusedY={fusedY} />
    </g>
  );
}

function Query({ g }: { g: G }) {
  const S = scene;
  const qx = 590;
  const qy = 66;
  const qExact = g(S.qExact);
  const qMeaning = g(S.qMeaning);
  return (
    <g>
      <g opacity={g(S.query)}>
        <rect x={qx - 250} y={qy - 30} width={500} height={60} rx={30} fill="#0f1a33" stroke="#5b7fc0" strokeWidth={2} />
        <Magnifier x={qx - 216} y={qy - 4} r={11} color={BLUE_LIT} />
        <text x={qx - 180} y={qy + 11} fontSize={30} fontFamily={ui} fontWeight={600} fill={TEXT}>
          <tspan fill={mix('#e6edf6', AMBER_LIT, qExact)}>Suzuki coupling</tspan>
          <tspan fill={mix('#e6edf6', AMBER_LIT, qMeaning)}> in water</tspan>
        </text>
        <Tag x={qx + 266} y={qy + 8} text="made-up example" />
      </g>
      <Txt x={qx + 112} y={qy + 56} size={26} anchor="start" color={AMBER_LIT} weight={700} opacity={g(S.aqueous)}>
        = aqueous
      </Txt>
    </g>
  );
}

function PhraseNote({ x, y, c, text, opacity }: { x: number; y: number; c: number; text: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 22 * 0.52 + 34;
  return (
    <g opacity={opacity}>
      <Glyph c={c} x={x - w / 2 + 10} y={y - 8} r={10} color={AMBER_LIT} />
      <Txt x={x - w / 2 + 28} y={y} size={22} anchor="start" color={AMBER_LIT} weight={600}>
        {text}
      </Txt>
    </g>
  );
}

function WinnerFields({ c, x, y, s }: { c: number; x: number; y: number; s: SceneState }) {
  const widen = s.get(scene.widen);
  if (widen <= 0.3 || c === Z) return null;
  const op = clamp01((widen - 0.5) * 2);
  const doiX = x + 108;
  const evX = x + 250;
  const quote = s.get(scene.quote);
  const locator = s.get(scene.locator);
  const isLoc = c === Y;
  const fill = isLoc ? locator : quote;
  const text = c === X ? '“aqueous …”' : c === W ? '“ … ”' : 'locator: Table 2';
  const slotW = chipW(text, 22);
  return (
    <g opacity={op}>
      <Chip x={doiX} y={y} text="DOI" size={22} isMono fill="#dbe6f7" stroke="#8fb0e3" color="#1e3a8a" />
      <Tick x={doiX + 98} y={y} r={14} p={s.get(scene.doiTick)} />
      <rect x={evX} y={y - 17.6} width={slotW} height={35.2} rx={17.6} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="6 5" opacity={1 - clamp01(fill)} />
      {fill > 0.01 &&
        (isLoc ? (
          <Chip x={evX} y={y} text={text} size={22} fill="#3a2a08" stroke={AMBER} color={AMBER_LIT} opacity={clamp01(fill)} />
        ) : (
          <Chip x={evX} y={y} text={text} size={22} fill={AMBER} stroke={AMBER} color="#2a1a02" opacity={clamp01(fill)} />
        ))}
    </g>
  );
}

function FusedLabels({
  g,
  s,
  t,
  fx,
  fw,
  fRow,
  fusedY,
}: {
  g: G;
  s: SceneState;
  t: number;
  fx: number;
  fw: number;
  fRow: (r: number) => number;
  fusedY: (c: number) => number;
}) {
  const S = scene;
  const scores = g(S.scores);
  const star = g(S.star);
  const center = smooth(g(S.center));
  const bracket = g(S.bracket);
  const ceLabel = g(S.ceLabel);
  const lens = g(S.lens);
  const lensOn = g(S.lensOn);
  const swap = g(S.swap);
  const tags = g(S.tags);
  const visLine = g(S.visLine);
  const rule = g(S.rule);
  const cap = g(S.cap);
  const prolific = g(S.prolific);
  const widen = smooth(g(S.widen));
  const zGone = g(S.zGone);
  const sumOut = g(S.sumOut);
  const right = fx + fw / 2;
  const left = fx - fw / 2;
  const top = fRow(0) - 46;
  const bottom = fRow(3) + 46;
  // the lens steps from card to card, resting on each
  const step = clamp01(lens) * 3;
  const k = Math.floor(Math.min(step, 2.999));
  const f = step - k;
  const lensY = lerp(fRow(k), fRow(k + 1), smooth(clamp01((f - 0.55) / 0.45)));
  const cardR = fx - fw / 2 + lerp(fw, 500, widen);
  const tagX = lerp(fx + fw / 2 + 40, fx - fw / 2 + 560, widen);
  void s;
  return (
    <g>
      {/* RRF scores, inside the fused cards */}
      {scores > 0.01 &&
        [0, 1, 2, 3].map((c) => (
          <Txt key={c} x={right - 14} y={fusedY(c) + 9} size={26} anchor="end" font={mono} color={c === X ? AMBER_LIT : TEXT} weight={700} opacity={scores} halo={false}>
            {SCORE[c]}
          </Txt>
        ))}
      <Star x={left - 26} y={fusedY(Z)} r={18} opacity={star} />

      {/* the title, once centred */}
      <Txt x={fx} y={150} size={30} color={BLUE_LIT} weight={700} opacity={center * sumOut * (1 - widen)}>
        fused ranking
      </Txt>

      {/* the top window and the cross encoder */}
      {bracket > 0.01 && (
        <g opacity={bracket}>
          <path d={`M${left - 24},${top} H${left - 38} V${bottom} H${left - 24}`} fill="none" stroke={BLUE_LIT} strokeWidth={3.5} strokeLinecap="round" />
          <Txt x={left - 54} y={(top + bottom) / 2 - 4} size={28} anchor="end" color={BLUE_LIT} weight={700}>
            top window
          </Txt>
          <Txt x={left - 54} y={(top + bottom) / 2 + 28} size={22} anchor="end" color={MUTED} weight={500}>
            only this moves
          </Txt>
        </g>
      )}
      {lensOn > 0.01 && (
        <g opacity={lensOn}>
          <rect x={left - 12} y={lensY - fh(center) / 2 - 10} width={fw + 24} height={fh(center) + 20} rx={22} fill="rgba(147,197,253,0.10)" stroke={BLUE_LIT} strokeWidth={3.5} />
          <Chip x={right + 26} y={lensY} text="query" size={22} fill="#0f1a33" stroke="#5b7fc0" color={TEXT} />
        </g>
      )}
      {swap > 0.01 && swap < 0.999 && (
        <g opacity={Math.sin(swap * Math.PI)}>
          <path d={`M${left - 14},${fRow(2)} C${left - 64},${fRow(2)} ${left - 64},${fRow(3)} ${left - 14},${fRow(3)}`} fill="none" stroke={AMBER_LIT} strokeWidth={3.5} />
          <path d={`M${right + 14},${fRow(3)} C${right + 64},${fRow(3)} ${right + 64},${fRow(2)} ${right + 14},${fRow(2)}`} fill="none" stroke={AMBER_LIT} strokeWidth={3.5} />
        </g>
      )}
      <g opacity={ceLabel}>
        <Txt x={900} y={286} size={34} anchor="start" color={BLUE_LIT} weight={700}>
          cross encoder
        </Txt>
        <Txt x={900} y={324} size={26} anchor="start" color={MUTED} weight={500}>
          reads query and
        </Txt>
        <Txt x={900} y={356} size={26} anchor="start" color={MUTED} weight={500}>
          card together
        </Txt>
      </g>

      {/* papers A, B, C and the cap */}
      {tags > 0.01 &&
        [0, 1, 2, 3].map((c) => {
          const y = fusedY(c);
          const isZ = c === Z;
          const op = tags * (isZ ? 1 - zGone : 1);
          if (op <= 0.01) return null;
          const order = [0, 1, 0, 2][c];
          const pulse = isZ ? 0 : Math.max(0, Math.sin(clamp01(prolific * 2.4 - order * 0.6) * Math.PI));
          const cx = isZ ? fx + fw / 2 + 40 : tagX;
          return (
            <g key={c} opacity={op}>
              {!isZ && widen > 0.01 && <Tether x1={cardR + 4} y1={y} x2={cx - 4} y2={y} p={widen} opacity={widen} width={2.5} flow={t * 0.05} />}
              <Page uid={UID} x={cx} y={y - 22} w={34} lines={4} />
              <Txt x={cx + 48} y={y + 11} size={30} anchor="start" color={mix('#e6edf6', AMBER_LIT, pulse)} weight={800}>
                {PAPER_OF[c]}
              </Txt>
              {isZ && <Cross x={cx + 100} y={y} r={15} p={cap} />}
            </g>
          );
        })}
      <Tag x={fx + fw / 2 + 40} y={fRow(0) - 52} text="made-up papers" opacity={tags * (1 - widen)} />
      {visLine > 0.01 && (
        <g opacity={1 - zGone}>
          <line x1={left - 24} y1={(fRow(2) + fRow(3)) / 2} x2={left - 24 + (fw + 170) * visLine} y2={(fRow(2) + fRow(3)) / 2} stroke={GOOD} strokeWidth={3} strokeDasharray="10 7" />
          <Txt x={left - 40} y={(fRow(2) + fRow(3)) / 2 + 8} size={24} anchor="end" color={GOOD} weight={600} opacity={visLine * (1 - bracket)}>
            visible results ↑
          </Txt>
        </g>
      )}
      <g opacity={rule}>
        <Txt x={940} y={286} size={32} anchor="start" color={TEXT} weight={700}>
          at most 1 claim
        </Txt>
        <Txt x={940} y={326} size={32} anchor="start" color={TEXT} weight={700}>
          per paper
        </Txt>
      </g>
    </g>
  );
}
const fh = (center: number) => lerp(TH, CH2, center);

export const vizScene = () => scene;
