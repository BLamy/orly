// One Read, Many Decisions, chapter 2: the shared input is read once into one grid of kept state (18 pieces × 6
// layers); it is opened to show keys and values, defended against per-field rereads, given two short question
// branches, stretched to show what a long page costs, copied once per field, and counted.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Backdrop, Bracket, CREAM, CREAM_INK, CastDefs, Chip, Cross, DIM, GREY, INK, INSTR_PIECES, Label, NOTE_PIECES, SOFT, Stack, TEAL,
  TEAL_DIM, TEAL_LIT, bump, clamp01, hash, lerp, mix, mono, rowLayout,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-read-many-decisions-2';
const on = voice.on;

type E = (u: number) => number;
const pr = (t: number, at: number, dur: number, e: E = ease.move) => e(clamp01((t - at) / dur));
const life = (t: number, a: number, b: number, fin = 0.45, fout = 0.45) =>
  Math.min(pr(t, a, fin, ease.enter), 1 - pr(t, b, fout, ease.move));

// ── key moments ──────────────────────────────────────────────────────────
const T = {
  prefill: on(0, 'prefill'),
  builds: on(0, 'builds'),
  reuse: on(0, 'reuse'),
  transformer: on(1, 'transformer'),
  cache: on(1, 'cache'),
  keys: on(1, 'keys'),
  reusable: on(1, 'reusable'),
  summary: on(1, 'summary'),
  ordinary: on(1, 'ordinary'),
  back: on(2, 'For'),
  text: on(2, 'text'),
  instructions: on(2, 'common'),
  shared: on(2, 'shared'),
  separate: on(2, 'separate'),
  every: on(2, 'every'),
  line2end: voice.end(2),
  engine: on(3, 'engine'),
  one: on(3, 'one'),
  question: on(3, 'short'),
  each: on(3, 'each'),
  branch: on(4, 'branch'),
  topic: on(4, 'topic'),
  another: on(4, 'Another'),
  urgency: on(4, 'urgency'),
  same: on(4, 'same'),
  own: on(4, 'own'),
  notFree: on(5, 'free'),
  long: on(5, 'long'),
  expensive: on(5, 'expensive'),
  stored: on(5, 'stored'),
  memory: on(5, 'memory'),
  guarantee: on(6, 'guarantee'),
  copies: on(6, 'copies'),
  measure: on(6, 'measure'),
  gain: on(7, 'gain'),
  organizing: on(7, 'organizing'),
  decisions: on(7, 'decisions'),
  accounting: on(7, 'accounting'),
  honestly: on(7, 'honestly'),
  remains: on(7, 'work#2'),
};

// ── the grid ─────────────────────────────────────────────────────────────
const LAYERS = 6;
const COL = 6; // the column that is opened: "export"
const FULL = { x0: 70, pitch: 50, cw: 41 };
const COMPACT = { x0: 110, pitch: 26, cw: 21 };
const LONG_PITCH = 14.5;
const GY0 = 200;
const LP = 36;
const CH = 28;
const GRID_MID_Y = GY0 + (LAYERS * LP - (LP - CH)) / 2;
// the opened column, pulled out of the grid into a tall tower of key and value tiles
const TOWER = { x: 996, w: 236, y0: 176, pitch: 50, h: 40 };

// the shared input as two cards over the grid: instructions over columns 0–4, the note over 5–17
const CARD_Y = 128;
const CARD_H = 44;
const CARD_FS = 20;
const INSTR_TEXT = 'Classify this note:';
const NOTE_FULL = 'The export failed twice; I need the report for tomorrow.';
function cardFor(text: string, pieces: string[], first: number, last: number) {
  const x1 = FULL.x0 + first * FULL.pitch - 4;
  const x2 = FULL.x0 + last * FULL.pitch + FULL.cw + 4;
  const textW = x2 - x1 - 20;
  const adv = textW / text.length;
  const left = (x1 + x2) / 2 - textW / 2;
  const centres: number[] = [];
  let from = 0;
  for (const p of pieces) {
    const at = text.indexOf(p, from);
    centres.push(left + (at + p.length / 2) * adv);
    from = at + p.length;
  }
  return { text, x1, x2, textW, adv, centres, first };
}
const CARDS = [cardFor(INSTR_TEXT, INSTR_PIECES, 0, 4), cardFor(NOTE_FULL, NOTE_PIECES, 5, 17)];

// the question rows and their decision slots
const ROW_X0 = 696;
const QFS = 26;
const QH = 62;
const TOPIC_Q = ['"', 'topic', '":', '"'];
const URG_Q = ['"', 'urg', 'ency', '":', '"'];
const ROWS = [
  { y: 232, pieces: TOPIC_Q, layout: rowLayout(TOPIC_Q, QFS, 8, ROW_X0, 18), count: 'topic question · 4 pieces' },
  { y: 410, pieces: URG_Q, layout: rowLayout(URG_Q, QFS, 8, ROW_X0, 18), count: 'urgency question · 5 pieces' },
];
const SLOT_X = 1124;

// decorative numbers for the opened column's keys and values
const kv = (j: number, which: number) => {
  const v = (hash(j, which + 7) * 2.4 - 1.2).toFixed(1);
  return v.startsWith('-') ? `−${v.slice(1)}` : v;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

interface GridOpts {
  x0: number;
  pitch: number;
  cw: number;
  n: number;
  /** 0..1 per cell: has this cell been computed */
  fill: (i: number, j: number) => number;
  lit: (i: number, j: number) => number;
  open: number;
  t: number;
}
function gridCells(o: GridOpts): ReactNode[] {
  const out: ReactNode[] = [];
  const faces = o.pitch >= 18;
  for (let i = 0; i < o.n; i++) {
    const left = o.x0 + i * o.pitch;
    const w = o.cw;
    for (let j = 0; j < LAYERS; j++) {
      const f = o.fill(i, j);
      if (f <= 0.01) continue;
      const y = GY0 + j * LP + (1 - f) * -8;
      const lit = o.lit(i, j);
      const base = mix(TEAL_DIM, TEAL, 0.25 + 0.45 * hash(i, j) + 0.3 * lit);
      const top = mix(base, '#ffffff', 0.3 + 0.2 * lit);
      if (i === COL && o.open > 0.02) {
        out.push(<rect key={`${i}-${j}`} x={left} y={y} width={w} height={CH} fill="none" stroke={TEAL_DIM} strokeWidth={1.5} strokeDasharray="4 4" opacity={o.open} />);
        continue;
      }
      out.push(
        <g key={`${i}-${j}`} opacity={f}>
          {faces && <polygon points={`${left},${y} ${left + w},${y} ${left + w + 5},${y - 4} ${left + 5},${y - 4}`} fill={top} />}
          <rect x={left} y={y} width={w} height={CH} fill={base} />
          {lit > 0.4 && <rect x={left} y={y} width={w} height={CH} fill="#ffffff" opacity={0.18 * lit} />}
        </g>,
      );
    }
  }
  return out;
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const stage: ReactNode[] = [];
  const fixed: ReactNode[] = [];

  // ── grid geometry, from the phases ──
  const compact = pr(t, T.engine, 1.1);
  const stretch = pr(t, T.long, 1.2) * (1 - pr(t, T.guarantee, 1.0));
  const nCols = 18 + Math.round(54 * stretch);
  const pitch0 = lerp(FULL.pitch, COMPACT.pitch, compact);
  const pitch = lerp(pitch0, LONG_PITCH, stretch);
  const x0 = lerp(FULL.x0, COMPACT.x0, compact);
  const cw = lerp(lerp(FULL.cw, COMPACT.cw, compact), LONG_PITCH - 3, stretch);
  const open = pr(t, T.transformer, 1.2) * (1 - pr(t, T.back, 1.0));
  const kvOpen = pr(t, T.keys, 0.7) * (1 - pr(t, T.back, 0.5));
  const gridRight = x0 + 18 * pitch - (pitch - cw);
  const gridCx = (x0 + gridRight) / 2;

  // prefill: a sweep down the layers, every column at once
  const sweep = pr(t, T.prefill, 2.4, ease.linear);
  // the long page: the new columns are read too, and it takes longer
  const pageSweep = pr(t, T.long + 0.4, 3.0, ease.linear);
  const fill = (i: number, j: number) => {
    if (i < 18) return clamp01((sweep * LAYERS - j) * 2.5);
    const u = clamp01(pageSweep * (54 + 6) - (i - 18));
    return u;
  };
  const shimmer = (i: number, j: number) => {
    // the state glows as it is built, and when it is named shared
    const b = bump(pr(t, T.builds - 0.2 + i * 0.03, 1.4, ease.linear)) * 0.8;
    const stamp = bump(pr(t, T.one + (i / 18) * 0.6, 0.9, ease.linear));
    const sh = life(t, T.shared, T.separate - 0.3, 0.4, 0.6) * 0.6;
    const pulse = bump(pr(t, T.reuse, 1.0, ease.linear)) * 0.6;
    const keep = 0.12 + 0.1 * Math.sin(t * 1.5 - i * 0.35 + j * 0.6);
    return Math.max(b, stamp, sh, pulse, keep);
  };

  // copies: two kinds — the three-way split in line 2, and the public code's copy per field in line 6
  const split = pr(t, T.separate, 0.9) * (1 - pr(t, T.line2end + 0.1, 0.9));
  const copy = pr(t, T.copies, 0.9) * (1 - pr(t, T.gain, 1.0));

  const cells = gridCells({ x0, pitch, cw, n: nCols, fill, lit: shimmer, open, t });
  const gH = LAYERS * LP - (LP - CH);
  const sweepLine = (p: number, key: string, x1: number, x2: number) => {
    if (p <= 0 || p >= 1) return null;
    const y = GY0 - 6 + p * (gH + 12);
    return (
      <g key={key} opacity={bump(p)}>
        <rect x={x1 - 10} y={y - 14} width={x2 - x1 + 20} height={28} fill={`url(#${ID}-tglow)`} />
        <line x1={x1 - 14} y1={y} x2={x2 + 14} y2={y} stroke={TEAL_LIT} strokeWidth={3} />
      </g>
    );
  };

  // ── the grid itself (once, twice for the split, twice for the copy) ──
  const gridGroup = (key: string, cx: number, cy: number, sc: number, extra?: ReactNode) => (
    <g key={key} transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-gridCx} ${-GRID_MID_Y})`}>
      {cells}
      {extra}
    </g>
  );
  stage.push(<Backdrop key="bd" id={ID} cx={560} cy={320} />);
  if (split > 0.001) {
    const sc = lerp(1, 0.5, split);
    const cx = lerp(gridCx, 430, split);
    const sA = pr(t, T.separate + 0.6, 1.0, ease.linear);
    const sB = pr(t, T.separate + 0.9, 1.0, ease.linear);
    stage.push(
      gridGroup('gA', cx, lerp(GRID_MID_Y, 178, split), sc, sweepLine(sA, 'swA', x0, gridRight)),
      gridGroup('gB', cx, lerp(GRID_MID_Y, 418, split), sc, sweepLine(sB, 'swB', x0, gridRight)),
    );
    const lab = split * (1 - pr(t, T.line2end + 0.1, 0.4));
    const cr = pr(t, T.every, 0.5, ease.draw);
    stage.push(
      <g key="splitL" opacity={lab}>
        <Label x={680} y={190} anchor="start" size={30} fill={INK}>
          topic reads all 18
        </Label>
        <Label x={680} y={430} anchor="start" size={30} fill={INK}>
          urgency reads all 18
        </Label>
        <Cross x={430} y={178} r={46} draw={cr} color={INK} width={7} />
        <Cross x={430} y={418} r={46} draw={cr} color={INK} width={7} />
      </g>,
    );
  } else if (copy > 0.001) {
    const sc = lerp(1, 0.64, copy);
    stage.push(
      gridGroup('cA', gridCx, lerp(GRID_MID_Y, ROWS[0].y, copy), sc),
      gridGroup('cB', gridCx, lerp(GRID_MID_Y, ROWS[1].y, copy), sc),
    );
  } else {
    stage.push(
      gridGroup('g', gridCx, GRID_MID_Y, 1, (
        <>
          {sweepLine(sweep, 'sw', x0, gridRight)}
          {pageSweep > 0 && pageSweep < 1 && stretch > 0.5 && (
            <line x1={x0 + (18 + pageSweep * 54) * pitch} y1={GY0 - 14} x2={x0 + (18 + pageSweep * 54) * pitch} y2={GY0 + gH + 14} stroke={TEAL_LIT} strokeWidth={3} opacity={0.9} />
          )}
        </>
      )),
    );
  }

  // ── the shared input as two cards over the grid, a thread from each piece to its column ──
  const namesOp = pr(t, 0, 0.5, ease.enter) * (1 - pr(t, T.separate - 0.4, 0.4));
  if (namesOp > 0.01) {
    const hiI = life(t, T.instructions, T.separate - 0.3, 0.4, 0.5);
    const hiN = life(t, T.text, T.separate - 0.3, 0.4, 0.5);
    const pulled = open;
    CARDS.forEach((c, ci) => {
      const hi = ci === 0 ? hiI : hiN;
      const threads = c.centres.map((x, k) => {
        const col = c.first + k;
        const colX = FULL.x0 + col * FULL.pitch + FULL.cw / 2;
        const isPulled = col === COL;
        return (
          <path
            key={k}
            d={`M ${x} ${CARD_Y + CARD_H / 2 + 2} C ${x} ${CARD_Y + CARD_H / 2 + 20}, ${colX} ${GY0 - 26}, ${colX} ${GY0 - 8}`}
            fill="none"
            stroke={isPulled && pulled > 0.1 ? TEAL_LIT : ci === 0 ? '#94a3b8' : '#cbbf9f'}
            strokeWidth={isPulled && pulled > 0.1 ? 3 : 1.6}
            opacity={0.75}
          />
        );
      });
      stage.push(
        <g key={`card${ci}`} opacity={namesOp}>
          {threads}
          <rect x={c.x1} y={CARD_Y - CARD_H / 2} width={c.x2 - c.x1} height={CARD_H} rx={10} fill={ci === 0 ? mix('#2b3650', '#3b4a6a', hi) : mix('#e9dfc8', '#fffaf0', hi)} />
          <text x={(c.x1 + c.x2) / 2} y={CARD_Y + 8} fontSize={CARD_FS} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} fill={ci === 0 ? '#e2e8f0' : CREAM_INK} textAnchor="middle" textLength={c.textW} lengthAdjust="spacingAndGlyphs">
            {c.text}
          </text>
          {ci === 1 && pulled > 0.05 && (
            <rect x={c.centres[1] - c.adv * 3.2} y={CARD_Y + CARD_H / 2 - 5} width={c.adv * 6.4} height={4} rx={2} fill={TEAL} opacity={pulled} />
          )}
        </g>,
      );
    });
  }

  // ── line 0 labels ──
  const l0 = 1 - pr(t, voice.at(1), 0.5);
  stage.push(
    <Label key="pf" x={1000} y={286} anchor="start" size={44} fill={TEAL_LIT} weight={700} op={pr(t, T.prefill, 0.5, ease.enter) * l0}>
      prefill
    </Label>,
    <Label key="pf1" x={1000} y={330} anchor="start" size={30} fill={INK} op={pr(t, T.prefill + 2.3, 0.5, ease.enter) * l0}>
      1 pass
    </Label>,
    <Label key="pf6" x={1000} y={380} anchor="start" size={24} fill={DIM} op={pr(t, T.prefill + 2.3, 0.5, ease.enter) * l0}>
      6 layers (a sketch)
    </Label>,
  );

  // ── line 1: one column pulled out into a tower of keys and values ──
  if (open > 0.01) {
    const colLeft = FULL.x0 + COL * FULL.pitch;
    const tiles: ReactNode[] = [];
    for (let j = 0; j < LAYERS; j++) {
      const u = clamp01(open * 1.4 - j * 0.07);
      const x = lerp(colLeft, TOWER.x, u);
      const y = lerp(GY0 + j * LP, TOWER.y0 + j * TOWER.pitch, u);
      const w = lerp(FULL.cw, TOWER.w, u);
      const h = lerp(CH, TOWER.h, u);
      const gap = 10 * kvOpen;
      const half = (w - gap) / 2;
      [0, 1].forEach((which) => {
        const tx = x + which * (half + gap);
        const fillC = which === 0 ? mix(TEAL_DIM, TEAL, 0.55 + 0.25 * hash(j, 2)) : mix(TEAL_DIM, '#5eead4', 0.4 + 0.25 * hash(j, 5));
        tiles.push(
          <g key={`${j}-${which}`}>
            <rect x={tx} y={y} width={half} height={h} rx={5} fill={fillC} />
            <rect x={tx} y={y} width={half} height={h} rx={5} fill={`url(#${ID}-sheen)`} />
          </g>,
        );
      });
      // one line of numbers per layer: its key and its value
      if (kvOpen > 0.3) {
        tiles.push(
          <text key={`n${j}`} y={y + h * 0.7} fontSize={22} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} fill="#042f2e" textAnchor="middle" opacity={kvOpen}>
            <tspan x={x + half / 2}>{kv(j, 0)}</tspan>
            <tspan x={x + half + gap + half / 2}>{kv(j, 1)}</tspan>
          </text>,
        );
      }
    }
    stage.push(<g key="tower">{tiles}</g>);
    stage.push(
      <Label key="twK" x={TOWER.x + TOWER.w / 4} y={TOWER.y0 - 16} size={26} fill={TEAL_LIT} op={kvOpen}>
        K = key
      </Label>,
      <Label key="twV" x={TOWER.x + (3 * TOWER.w) / 4} y={TOWER.y0 - 16} size={26} fill={TEAL_LIT} op={kvOpen}>
        V = value
      </Label>,
    );
  }
  const bub = life(t, T.summary, T.back, 0.4, 0.4);
  if (bub > 0.01) {
    const bx = 96;
    const by = 436;
    stage.push(
      <g key="bubble" opacity={bub}>
        <path d={`M ${bx} ${by} h 300 a 14 14 0 0 1 14 14 v 36 a 14 14 0 0 1 -14 14 h -260 l -18 16 l 2 -16 h -24 a 14 14 0 0 1 -14 -14 v -36 a 14 14 0 0 1 14 -14 z`} fill="#1c2436" stroke={SOFT} strokeWidth={2} />
        <text x={bx + 150} y={by + 41} fontSize={26} fontWeight={600} fill={SOFT} textAnchor="middle">
          “export failed…”
        </text>
        <Cross x={bx + 150} y={by + 32} r={30} draw={pr(t, T.ordinary - 0.3, 0.5, ease.draw)} color={INK} width={5} />
      </g>,
      <Label key="nnw" x={bx + 340} y={by + 42} anchor="start" size={30} fill={INK} op={bub * pr(t, T.ordinary, 0.4, ease.enter)}>
        numbers, not words
      </Label>,
    );
  }

  // ── line 2: what is shared ──
  const brY = GY0 + gH + 22;
  const noteBr = life(t, T.text, T.separate - 0.4, 0.4, 0.4);
  const instrBr = life(t, T.instructions, T.separate - 0.4, 0.4, 0.4);
  const sharedBr = life(t, T.shared, T.separate - 0.4, 0.4, 0.4);
  const colEdge = (i: number) => FULL.x0 + i * FULL.pitch;
  stage.push(
    <Bracket key="brI" x1={colEdge(0)} x2={colEdge(5) - 8} y={brY} up={false} color={SOFT} op={instrBr * (1 - sharedBr)} width={3} />,
    <Bracket key="brN" x1={colEdge(5)} x2={colEdge(18) - 8} y={brY} up={false} color={CREAM} op={noteBr * (1 - sharedBr)} width={3} />,
    <Label key="brIL" x={(colEdge(0) + colEdge(5) - 8) / 2} y={brY + 38} size={26} fill={SOFT} op={instrBr * (1 - sharedBr)}>
      instructions 5
    </Label>,
    <Label key="brNL" x={(colEdge(5) + colEdge(18)) / 2} y={brY + 38} size={26} fill={CREAM} op={noteBr * (1 - sharedBr)}>
      note 13
    </Label>,
    <Bracket key="brS" x1={colEdge(0)} x2={colEdge(18) - 8} y={brY} up={false} color={TEAL_LIT} op={sharedBr} width={3} />,
    <Label key="brSL" x={(colEdge(0) + colEdge(18)) / 2} y={brY + 40} size={30} fill={TEAL_LIT} op={sharedBr}>
      shared: 5 + 13 = 18 pieces
    </Label>,
  );
  stage.push(
    <Label key="oneRead" x={1000} y={300} anchor="start" size={32} fill={INK} op={life(t, T.line2end + 0.6, T.engine + 1.4, 0.5, 0.5)}>
      one read
    </Label>,
    <Label key="oneRead2" x={1000} y={340} anchor="start" size={26} fill={DIM} op={life(t, T.line2end + 0.6, T.engine + 1.4, 0.5, 0.5)}>
      not one per field
    </Label>,
  );

  // ── line 3: one prefill stamp ──
  const blockRight = COMPACT.x0 + 18 * COMPACT.pitch - (COMPACT.pitch - COMPACT.cw);
  const blockCx = (COMPACT.x0 + blockRight) / 2;
  stage.push(
    <Label key="stamp" x={blockCx} y={GY0 - 40} size={40} fill={TEAL_LIT} weight={700} op={life(t, T.one, T.long - 0.2, 0.4, 0.5) * (1 - copy)}>
      1 prefill
    </Label>,
  );

  // ── question rows, branches and decision slots ──
  const rowsAway = pr(t, T.long - 0.3, 0.5) * (1 - pr(t, T.copies + 0.3, 0.6));
  ROWS.forEach((r, ri) => {
    const inAt = ri === 0 ? T.question : T.each;
    const rowIn = pr(t, inAt, 0.5, ease.enter);
    const op = rowIn * (1 - rowsAway);
    if (op <= 0.01) return;
    // the branch from the shared state
    const brIn = pr(t, ri === 0 ? T.branch : T.another, 0.8, ease.draw);
    const sameP = life(t, T.same, T.notFree, 0.5, 0.8);
    const startY = lerp(GRID_MID_Y + (r.y - GRID_MID_Y) * 0.2, r.y, copy);
    const startX = blockRight + 8 - copy * (blockRight - blockCx) * 0.36;
    const endX = ROW_X0 - 12;
    if (brIn > 0.01) {
      const d = `M ${startX} ${startY} C ${startX + 60} ${startY}, ${endX - 60} ${r.y}, ${endX} ${r.y}`;
      stage.push(
        <g key={`br${ri}`} opacity={op}>
          <path d={d} fill="none" stroke={TEAL} strokeWidth={8 + 4 * sameP} strokeLinecap="round" opacity={0.55} pathLength={1} strokeDasharray={`${brIn} 1`} />
          {brIn > 0.99 && <path d={d} fill="none" stroke={TEAL_LIT} strokeWidth={2.5} strokeDasharray="8 12" strokeDashoffset={-t * 30} opacity={0.4 + 0.6 * sameP} />}
        </g>,
      );
    }
    // the pieces of the question
    r.pieces.forEach((p, k) => {
      const u = clamp01(rowIn * 2.2 - k * 0.25);
      if (u <= 0.01) return;
      const cx = r.layout.xs[k] + r.layout.ws[k] / 2;
      stage.push(<Chip key={`q${ri}${k}`} id={ID} x={cx} y={r.y - (1 - u) * 30} w={r.layout.ws[k]} h={QH} text={p} fs={QFS} op={op * u} />);
      // own continuation state
      const own = pr(t, T.own + ri * 0.2 + k * 0.08, 0.5, ease.enter);
      if (own > 0.01)
        stage.push(
          <Stack key={`qs${ri}${k}`} x={cx} top={r.y + QH / 2 + 12} w={r.layout.ws[k] * 0.6} n={3} pitch={10} grow={own} lit={1 - pr(t, T.own + 1.2, 2.5, ease.linear)} op={op} />,
        );
    });
    stage.push(
      <Label key={`qc${ri}`} x={ROW_X0} y={r.y - QH / 2 - 16} anchor="start" size={24} fill={DIM} op={op * life(t, inAt + 0.2, T.same, 0.5, 0.5)}>
        {r.count}
      </Label>,
    );
    // the decision slot at the end of the row
    const slotIn = pr(t, ri === 0 ? T.topic : T.urgency, 0.5, ease.pop);
    if (slotIn > 0.01) {
      const pulse = bump(pr(t, T.organizing + ri * 0.15, 1.0, ease.linear)) + bump(pr(t, T.decisions + ri * 0.15, 1.0, ease.linear));
      const breathe = 0.2 + 0.15 * Math.sin(t * 1.7 + ri * 2);
      stage.push(
        <Chip key={`slot${ri}`} id={ID} x={SLOT_X} y={r.y} w={84 * (0.6 + 0.4 * slotIn)} h={QH * (0.6 + 0.4 * slotIn)} text="?" fs={34} v={1} op={op * clamp01(slotIn)} glow={Math.max(breathe, pulse)} />,
      );
    }
    const ownL = life(t, T.own + 0.5, T.notFree + 0.5, 0.5, 0.5);
    stage.push(
      <Label key={`own${ri}`} x={SLOT_X - 40} y={r.y + QH / 2 + 40} anchor="start" size={24} fill={TEAL_LIT} op={op * ownL}>
        own state
      </Label>,
    );
  });

  // ── line 5: a long page, and memory ──
  const longL = life(t, T.long, T.guarantee, 0.5, 0.5);
  stage.push(
    <Label key="long" x={COMPACT.x0} y={GY0 - 30} anchor="start" size={30} fill={INK} op={longL}>
      a long page: 18 + 54 = 72 pieces
    </Label>,
    <Label key="longM" x={COMPACT.x0 + 18 * LONG_PITCH * 4 - 3} y={GY0 - 30} anchor="end" size={24} fill={DIM} op={longL}>
      made-up page
    </Label>,
    <Label key="heavy" x={COMPACT.x0} y={GY0 + gH + 48} anchor="start" size={28} fill={INK} op={life(t, T.expensive, T.guarantee, 0.5, 0.5)}>
      reading it is heavy work
    </Label>,
  );
  const memIn = pr(t, T.stored, 1.0);
  const memOp = Math.min(pr(t, T.stored, 0.4, ease.enter), 1 - pr(t, T.guarantee, 0.5));
  if (memOp > 0.01) {
    const mx0 = 140;
    const mw = 1000;
    const my = 84;
    const mh = 44;
    const wW = mw * 0.65 * clamp01(memIn * 1.6);
    const sW = mw * 0.3 * clamp01(memIn * 1.6 - 0.6);
    stage.push(
      <g key="mem" opacity={memOp}>
        <rect x={mx0} y={my} width={mw} height={mh} rx={10} fill="#111827" stroke="#3b4a66" strokeWidth={2} />
        <rect x={mx0} y={my} width={wW} height={mh} rx={10} fill={GREY} />
        <rect x={mx0 + mw * 0.65} y={my} width={sW} height={mh} fill={TEAL} />
        <rect x={mx0} y={my} width={mw} height={mh} rx={10} fill={`url(#${ID}-sheen)`} />
        <Label x={mx0 + 16} y={my + 32} anchor="start" size={24} fill={INK} op={clamp01(memIn * 2 - 0.4)}>
          model weights ~65%
        </Label>
        <Label x={mx0 + mw * 0.65 + 14} y={my + 32} anchor="start" size={24} fill="#042f2e" op={clamp01(memIn * 2 - 1)}>
          request state ~30%
        </Label>
        <Label x={mx0 + mw} y={my - 14} anchor="end" size={22} fill={DIM} op={pr(t, T.memory, 0.5, ease.enter)}>
          one 13B model, 40 GB GPU (vLLM paper)
        </Label>
        <Label x={mx0} y={my - 14} anchor="start" size={24} fill={INK} op={pr(t, T.stored + 0.3, 0.5, ease.enter)}>
          GPU memory
        </Label>
      </g>,
    );
  }

  // ── line 6: a copy per field, and measure ──
  stage.push(
    <Label key="copyL" x={blockCx} y={104} size={28} fill={INK} op={life(t, T.copies + 0.3, T.gain, 0.5, 0.6)}>
      public code: a copy per field
    </Label>,
  );
  const ruler = life(t, T.measure, T.gain, 0.5, 0.6);
  if (ruler > 0.01) {
    const rx = 72;
    const y1 = 168;
    const y2 = 476;
    const grow = pr(t, T.measure, 0.8, ease.draw);
    const ticks: ReactNode[] = [];
    for (let y = y1; y <= lerp(y1, y2, grow); y += 14) {
      const big = Math.round((y - y1) / 14) % 5 === 0;
      ticks.push(<line key={y} x1={rx} y1={y} x2={rx + (big ? 18 : 10)} y2={y} stroke="#e2e8f0" strokeWidth={2} />);
    }
    stage.push(
      <g key="ruler" opacity={ruler}>
        <line x1={rx} y1={y1} x2={rx} y2={lerp(y1, y2, grow)} stroke="#e2e8f0" strokeWidth={3} />
        {ticks}
      </g>,
      <Label key="measL" x={blockCx} y={144} size={28} fill={INK} op={ruler}>
        measure, don't assume
      </Label>,
    );
  }

  // ── line 7: the honest ledger ──
  const ledger = [
    { text: '1 prefill', at: T.accounting, x: 340 },
    { text: '2 questions', at: T.honestly, x: 640 },
    { text: '2 copies', at: T.remains, x: 940 },
  ];
  ledger.forEach((l, i) => {
    const u = pr(t, l.at, 0.5, ease.enter);
    if (u <= 0.01) return;
    stage.push(
      <g key={`led${i}`} opacity={u}>
        <Label x={l.x} y={126 - (1 - u) * 12} size={36} fill={i === 0 ? TEAL_LIT : i === 1 ? INK : SOFT} weight={700}>
          {l.text}
        </Label>
        {i > 0 && <circle cx={(l.x + ledger[i - 1].x) / 2} cy={114} r={5} fill={DIM} />}
      </g>,
    );
  });

  fixed.push(
    <Label key="ex" x={1210} y={72} anchor="end" size={24} fill={DIM} weight={500} op={pr(t, 0.1, 0.5, ease.enter) * (1 - life(t, T.stored, T.guarantee, 0.3, 0.5))}>
      made-up example
    </Label>,
  );

  return (
    <g>
      <CastDefs id={ID} />
      {stage}
      {fixed}
    </g>
  );
}

export const vizScene = () => scene;
