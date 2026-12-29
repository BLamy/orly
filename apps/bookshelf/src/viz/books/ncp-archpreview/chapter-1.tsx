// Four Tokens Ahead, chapter 1: sixteen chalk tokens grow hidden-state columns that fold, four by four, into green
// concept beads ticking once every four tokens, while the token stream still runs on to the decoder.
import { Camera, Timeline, colors, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Arc,
  Bead,
  CONCEPT,
  CONCEPT_LIT,
  CastDefs,
  DIM,
  ExampleTag,
  INK,
  SOFT,
  TEXT,
  Token,
  Txt,
  bracePath,
  bump,
  clamp01,
  head,
  lerp,
  mix,
  span,
  win,
} from './cast';

const ID = 'ncp-archpreview-1';
const voice = voiceTrack(recording);

// ── geometry ────────────────────────────────────────────────────────────────
const N = 16;
const TS = 52;
const PITCH = 62;
const ROW_Y = 400;
const X = (i: number) => 640 + (i - 7.5) * PITCH;
const GX = (g: number) => X(4 * g + 1.5);
const BEAD_Y = 215;
const BEAD_R = 48;
const RING_R = 62;
const COL_W = 40;
const CELLS = 16;
const CELL_H = 14;
const CELL_STEP = 15.5;
const COL_BASE = ROW_Y - TS / 2 - 8; // 366
const COL_TOP = COL_BASE - CELLS * CELL_STEP; // 118
const COL_MID = (COL_BASE + COL_TOP) / 2;

// made-up hidden-state values, one column of cells per token (an example)
const rand = mulberry32(4096);
const g01 = gaussian(rand);
const VALS: number[][] = Array.from({ length: N }, () => Array.from({ length: CELLS }, () => Math.max(-1, Math.min(1, g01() * 0.55))));
const cellColor = (v: number) => mix('#262c34', '#f4f2ec', clamp01((v + 1) / 2));

// camera for the pull-back in line 8
const CAM_FAR = { x: 765, y: 330, k: 0.85 };
const CAM_OPEN = { x: 640, y: 372, k: 1.2 };

// the irregular spans a plain token model might group by accident (line 9)
const GHOSTS: [number, number][] = [
  [1, 2],
  [4, 7],
  [9, 10],
  [12, 14],
];

// ── times ───────────────────────────────────────────────────────────────────
const t = {
  adv: voice.on(0, 'advances'),
  one: voice.on(0, 'one'),
  tok: voice.on(0, 'token'),
  next: voice.on(0, 'next'),
  l1: voice.at(1),
  clock: voice.on(1, 'token clock'),
  second: voice.on(1, 'second'),
  e1: voice.end(1),
  l2: voice.at(2),
  turn: voice.on(2, 'turn'),
  dims: voice.on(2, 'four'),
  hidden: voice.on(2, 'hidden'),
  l3: voice.at(3),
  brace: voice.on(3, 'brace'),
  become: voice.on(3, 'become'),
  unit: voice.on(3, 'one unit'),
  mean: voice.on(4, 'mean'),
  folds: voice.on(4, 'folds'),
  favorite: voice.on(4, 'favorite'),
  e4: voice.end(4),
  sixteen: voice.on(5, 'sixteen'),
  four: voice.on(5, 'four'),
  comp: voice.on(5, 'compression'),
  l6: voice.at(6),
  ticks: voice.on(6, 'ticks'),
  once: voice.on(6, 'once'),
  e6: voice.end(6),
  summ: voice.on(7, 'summarizes'),
  target: voice.on(7, 'target'),
  e7: voice.end(7),
  l8: voice.at(8),
  still: voice.on(8, 'still'),
  travel: voice.on(8, 'travel'),
  decoder: voice.on(8, 'decoder'),
  e8: voice.end(8),
  pred: voice.on(9, 'predictable'),
  acc: voice.on(9, 'accidental'),
  e9: voice.end(9),
  inv: voice.on(10, 'invariant'),
  tin: voice.on(10, 'token input'),
  tout: voice.on(10, 'token output'),
  cc: voice.on(10, 'concept clock'),
  dur: voice.duration,
};
const STEP = 0.5; // the reading pointer moves one token every half second
const TICK = 0.19; // the token ticks in line 6

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, t.dur, { at: 0, dur: t.dur, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
  const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  return `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A ${r} ${r} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // camera
  const pull = win(T, t.l8, 1.4, ease.move);
  const open = 1 - win(T, t.adv - 0.3, 1.6, ease.move);
  const cam = {
    x: lerp(lerp(640, CAM_FAR.x, pull), CAM_OPEN.x, open),
    y: lerp(lerp(360, CAM_FAR.y, pull), CAM_OPEN.y, open),
    k: lerp(lerp(1, CAM_FAR.k, pull), CAM_OPEN.k, open),
  };

  // the row slides in
  const rowIn = (i: number) => win(T, 0.05 + i * 0.035, 0.6);

  // ── line 0–1: the reading pointer ──
  const pointerOn = span(T, 0.5, 15.7, 0.4, 0.5);
  const cyc = Math.max(0, (T - t.adv) / STEP);
  const n = Math.floor(cyc) % 15;
  const f = cyc - Math.floor(cyc);
  const slide = ease.move(clamp01((f - 0.55) / 0.45));
  const pos = n + (n < 14 ? slide : 0);
  const wrapFade = n === 14 ? 1 - slide : n === 0 && cyc > 1 ? clamp01(f / 0.25) : 1;
  const pA = pointerOn * wrapFade;
  const px = X(0) + pos * PITCH;
  const targetFlash = 0.55 + 0.45 * Math.cos(f * Math.PI * 2);

  const fastRuler = span(T, t.clock - 0.1, 15.9, 0.5, 0.5);
  const slowRuler = span(T, t.second - 0.1, 15.9, 0.7, 0.5);

  // ── line 2: the encoder scanner and the hidden-state columns ──
  const scanU = win(T, t.l2 + 0.25, t.dims - t.l2 - 0.2, ease.move);
  const scanY = lerp(445, COL_TOP - 20, scanU);
  const scanA = span(T, t.l2 - 0.05, t.dims + 0.9, 0.4, 0.6);

  // ── line 3–4: braces, units, folding to the mean ──
  const braceP = win(T, t.brace - 0.05, 1.6, ease.linear);
  const braceA = 1 - win(T, t.l6 - 0.4, 0.6, ease.move);
  const unitU = win(T, t.unit - 0.05, 0.9, ease.move);
  const foldU = (g: number) => win(T, t.folds - 0.05 + g * 0.4, 1.0, ease.move);
  const condense = win(T, t.four - 0.1, 1.1, ease.move); // columns become beads

  // ── line 6: ticking ──
  const tickAt = (i: number) => t.ticks + i * TICK;
  const ringA = win(T, t.l6, 0.6);

  // ── line 7: cones and target arcs ──
  const coneU = (g: number) => win(T, t.summ - 0.05 + g * 0.25, 0.8, ease.move);
  const arcsA = 1 - win(T, t.l8 + 0.2, 0.5, ease.move);
  const arcU = (g: number) => win(T, t.target - 0.05 + g * 0.35, 0.8, ease.draw);

  // ── line 8+: the stream and the decoder ──
  const streamOn = win(T, t.l8 + 0.4, 0.8);
  const wave = (i: number) => {
    if (streamOn <= 0) return 0;
    const ph = ((T - t.l8 - 0.4) / 2.4 - i / 22) % 1;
    const u = ph < 0 ? ph + 1 : ph;
    return streamOn * Math.max(0, Math.sin(Math.PI * clamp01(u / 0.3)));
  };
  const arrowU = win(T, t.travel - 0.1, 0.9, ease.draw);
  const decU = win(T, t.decoder - 0.15, 0.6, ease.pop);

  // ── line 9: reticles and accidental ghosts ──
  const retU = win(T, t.pred - 0.05, 0.7, ease.move);
  const retA = 1 - win(T, t.e9 + 0.3, 0.5, ease.move);
  const ghostA = span(T, t.acc - 0.05, t.e9 + 0.25, 0.4, 0.5) * (0.62 + 0.38 * Math.sin(T * 9.5));

  // ── line 10: in, out, every four ──
  const inU = win(T, t.tin - 0.05, 0.7, ease.draw);
  const outU = (k: number) => win(T, t.tout - 0.05 + k * 0.35, 0.6, ease.move);
  const ccPulse = (g: number) => bump(T, t.cc + g * 0.32, 0.6);

  const breathe = 0.5 + 0.5 * Math.sin(T * 1.7);

  // ── draw ──
  const tokens = [];
  for (let i = 0; i < N; i++) {
    const g = Math.floor(i / 4);
    const inn = rowIn(i);
    const isCur = Math.abs(pos - i) < 0.5 ? pA : 0;
    const tickLit = T >= tickAt(i) ? bump(T, tickAt(i), 0.45) : 0;
    const allLit = bump(T, t.sixteen, 0.9) + bump(T, t.favorite, 0.9);
    const tint = Math.max(coneU(g) * 0.35, 0);
    const lit = Math.min(1, isCur + tickLit + allLit * 0.8 + wave(i) * 0.9 + ccPulse(g) * (i % 4 === 3 ? 1 : 0));
    tokens.push(<Token key={`t${i}`} id={ID} x={X(i)} y={ROW_Y + (1 - inn) * 40} size={TS} opacity={inn} lit={lit} tint={tint} />);
  }

  // hidden-state columns, then their means, then beads
  const columns = [];
  if (scanU > 0 && condense < 1) {
    for (let i = 0; i < N; i++) {
      const g = Math.floor(i / 4);
      const j = i % 4;
      const fu = foldU(g);
      const pulled = X(i) + (GX(g) - X(i)) * 0.16 * unitU;
      const cx = lerp(pulled, GX(g), fu);
      const cells = [];
      for (let k = 0; k < CELLS; k++) {
        const cy = COL_BASE - (k + 1) * CELL_STEP + (CELL_STEP - CELL_H) / 2;
        const reveal = clamp01((cy + CELL_H / 2 - scanY) / 26);
        if (reveal <= 0) continue;
        const sh = 0.07 * Math.sin(T * 1.3 + i * 0.7 + k * 1.1);
        const own = VALS[i][k] + sh;
        let mean = 0;
        for (let q = 0; q < 4; q++) mean += VALS[g * 4 + q][k] + 0.07 * Math.sin(T * 1.3 + (g * 4 + q) * 0.7 + k * 1.1);
        mean /= 4;
        const v = lerp(own, mean, fu);
        const yy = lerp(cy, BEAD_Y + (cy - COL_MID) * 0.25, condense);
        cells.push(<rect key={k} x={cx - COL_W / 2} y={yy} width={COL_W} height={CELL_H * (1 - 0.6 * condense)} rx={3} fill={cellColor(v)} opacity={reveal * (1 - condense)} />);
      }
      // only one of the four is drawn once they have met
      if (fu >= 0.999 && j > 0) continue;
      columns.push(<g key={`c${i}`}>{cells}</g>);
    }
  }

  // group frames (one unit) that shrink with the fold
  const frames = [];
  if (unitU > 0 && condense < 1) {
    for (let g = 0; g < 4; g++) {
      const fu = foldU(g);
      const full = (X(4 * g + 3) - X(4 * g)) * (1 - 0.16 * unitU) + COL_W + 18;
      const w = lerp(full, COL_W + 18, fu);
      const h = COL_BASE - COL_TOP + 16;
      frames.push(
        <rect key={g} x={GX(g) - w / 2} y={COL_TOP - 8} width={w} height={h} rx={14} fill="none" stroke={CONCEPT_LIT} strokeWidth={3.5} opacity={unitU * (1 - condense)} />,
      );
    }
  }

  return (
    <Camera {...cam}>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CONCEPT_LIT} stopOpacity="0.38" />
          <stop offset="1" stopColor={CONCEPT_LIT} stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`${ID}-scan`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe8f0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#dfe8f0" stopOpacity="0.16" />
          <stop offset="1" stopColor="#dfe8f0" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* light cones: each concept summarizes the span under it */}
      {[0, 1, 2, 3].map((g) => {
        const u = coneU(g);
        if (u <= 0.01) return null;
        const xl = X(4 * g) - TS / 2 - 4;
        const xr = X(4 * g + 3) + TS / 2 + 4;
        const yb = lerp(BEAD_Y + 50, ROW_Y - TS / 2 - 4, u);
        return <path key={g} d={`M ${GX(g) - 34} ${BEAD_Y + 40} L ${GX(g) + 34} ${BEAD_Y + 40} L ${xr} ${yb} L ${xl} ${yb} Z`} fill={`url(#${ID}-cone)`} opacity={u} />;
      })}

      {/* line 1: the slow ruler above the row */}
      {slowRuler > 0.01 && (
        <g opacity={slowRuler}>
          <line x1={X(0) - 31} x2={X(15) + 31} y1={268} y2={268} stroke={CONCEPT_LIT} strokeWidth={3} strokeLinecap="round" />
          {[3, 7, 11, 15].map((i) => {
            const lit = pA > 0 && pos >= i - 0.5 && pos < i + 0.5;
            return <line key={i} x1={X(i)} x2={X(i)} y1={262} y2={296} stroke={CONCEPT_LIT} strokeWidth={lit ? 9 : 5} strokeLinecap="round" />;
          })}
          <Txt x={X(0) - 26} y={232} size={30} anchor="start" color={CONCEPT_LIT}>slower clock</Txt>
        </g>
      )}

      {/* line 2: the scanner of sixteen encoder layers */}
      {scanA > 0.01 && (
        <g opacity={scanA}>
          <rect x={X(0) - 50} y={scanY - 44} width={X(15) - X(0) + 100} height={88} rx={10} fill={`url(#${ID}-scan)`} />
          {Array.from({ length: 16 }, (_, k) => (
            <line key={k} x1={X(0) - 46} x2={X(15) + 46} y1={scanY - 40 + k * 5.3} y2={scanY - 40 + k * 5.3} stroke="#dfe8f0" strokeOpacity={0.16 + 0.5 * (k / 15)} strokeWidth={1.4} />
          ))}
          <line x1={X(0) - 46} x2={X(15) + 46} y1={scanY + 41} y2={scanY + 41} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={2.5} />
          <Txt x={640} y={Math.min(scanY - 62, ROW_Y - TS / 2 - 44)} size={32}>16 encoder layers</Txt>
        </g>
      )}

      {columns}
      {frames}

      {/* braces under each four */}
      {braceP > 0 && braceA > 0.01 && (
        <g opacity={braceA}>
          {[0, 1, 2, 3].map((g) => {
            const u = clamp01(braceP * 4.6 - g * 1.2);
            return (
              <path
                key={g}
                d={bracePath(X(4 * g) - 24, X(4 * g + 3) + 24, ROW_Y + TS / 2 + 10, 22)}
                fill="none"
                stroke={CONCEPT_LIT}
                strokeWidth={4}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - u}
              />
            );
          })}
        </g>
      )}

      {/* line 6: the clock ruler under the row */}
      {ringA > 0.01 && (
        <g opacity={ringA}>
          <line x1={X(0) - 31} x2={X(15) + 31} y1={ROW_Y + TS / 2 + 14} y2={ROW_Y + TS / 2 + 14} stroke={DIM} strokeWidth={2} />
          {Array.from({ length: N }, (_, i) => {
            const on = T >= tickAt(i);
            const big = i % 4 === 3;
            const y0 = ROW_Y + TS / 2 + 14;
            if (big && on) {
              const p = win(T, tickAt(i), 0.35, ease.pop);
              return <line key={i} x1={X(i)} x2={X(i)} y1={y0 - 4} y2={y0 + 4 + 22 * p} stroke={CONCEPT_LIT} strokeWidth={7 + 3 * ccPulse(Math.floor(i / 4))} strokeLinecap="round" />;
            }
            return <line key={i} x1={X(i)} x2={X(i)} y1={y0 - 3} y2={y0 + 9} stroke={on ? SOFT : DIM} strokeWidth={2.5} strokeLinecap="round" />;
          })}
        </g>
      )}

      {/* line 0–1: fast ruler under the row */}
      {fastRuler > 0.01 && (
        <g opacity={fastRuler}>
          <line x1={X(0) - 31} x2={X(15) + 31} y1={ROW_Y + TS / 2 + 16} y2={ROW_Y + TS / 2 + 16} stroke={SOFT} strokeWidth={2} />
          {Array.from({ length: N }, (_, i) => {
            const lit = pA > 0 && Math.abs(pos - i) < 0.5;
            return <line key={i} x1={X(i)} x2={X(i)} y1={ROW_Y + TS / 2 + 10} y2={ROW_Y + TS / 2 + (lit ? 34 : 24)} stroke={lit ? '#ffffff' : SOFT} strokeWidth={lit ? 4 : 2.5} strokeLinecap="round" />;
          })}
          <Txt x={X(15) + 26} y={490} size={30} anchor="end" color={SOFT}>token clock</Txt>
        </g>
      )}

      {tokens}
      {/* the token numbers, one text so the row reads as one label */}
      <text fontFamily={colors.font.ui} fontSize={26} fontWeight={700} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={rowIn(15)}>
        {Array.from({ length: N }, (_, i) => (
          <tspan key={i} x={X(i)} y={ROW_Y + 2 + (1 - rowIn(i)) * 40}>
            {i + 1}
          </tspan>
        ))}
      </text>

      {/* the reading pointer: an arc from this token to its target, the next one */}
      {pA > 0.01 && (
        <g opacity={pA}>
          <rect x={px - TS / 2 - 7} y={ROW_Y - TS / 2 - 7} width={TS + 14} height={TS + 14} rx={16} fill="none" stroke="#ffffff" strokeWidth={4} />
          <Arc x0={px} y0={ROW_Y - TS / 2 - 12} cx={px + PITCH / 2} cy={ROW_Y - TS / 2 - 80} x1={px + PITCH - 4} y1={ROW_Y - TS / 2 - 14} u={1} color="#ffffff" width={3.5} headSize={12} />
          {T >= t.next - 0.1 && (
            <rect x={px + PITCH - TS / 2 - 7} y={ROW_Y - TS / 2 - 7} width={TS + 14} height={TS + 14} rx={16} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray="7 6" opacity={win(T, t.next - 0.1, 0.4) * targetFlash} />
          )}
        </g>
      )}
      <Txt x={Math.max(250, Math.min(1030, px + PITCH))} y={ROW_Y - TS / 2 - 108} size={30} opacity={span(T, t.next - 0.1, t.l1 + 2.2, 0.4, 0.5) * pointerOn}>
        target: the next token
      </Txt>
      <Txt x={640} y={130} size={44} weight={700} opacity={span(T, t.one - 0.05, t.l1 + 1.6, 0.4, 0.6)}>
        one at a time
      </Txt>
      <Txt x={X(0) - 26} y={490} size={30} anchor="start" color={SOFT} opacity={span(T, t.tok - 0.05, 15.9, 0.4, 0.5)}>
        token = a word-piece
      </Txt>

      {/* line 2 labels */}
      <g opacity={span(T, t.dims - 0.05, t.l3 + 0.5, 0.4, 0.5)}>
        <line x1={X(0) - COL_W / 2} x2={X(0) - COL_W / 2} y1={COL_TOP - 14} y2={COL_BASE} stroke={TEXT} strokeWidth={2} opacity={0.7} />
        <Txt x={X(0) - COL_W / 2 - 4} y={COL_TOP - 34} size={30} anchor="start">4,096 numbers per token</Txt>
      </g>
      <Txt x={X(15) + COL_W / 2 + 4} y={COL_TOP - 34} size={30} anchor="end" color={SOFT} opacity={span(T, t.hidden - 0.05, t.l3 + 0.6, 0.4, 0.5)}>
        hidden state
      </Txt>
      <ExampleTag x={X(15) + 30} y={490} anchor="end" opacity={span(T, t.dims + 0.3, t.four + 1.2, 0.5, 0.5)} />

      {/* line 3–4 labels */}
      <Txt x={GX(0)} y={490} size={30} color={CONCEPT_LIT} opacity={span(T, t.become - 0.05, t.e4 - 0.3, 0.4, 0.5)}>
        4 tokens = 1 unit
      </Txt>
      <Txt x={640} y={70} size={34} opacity={span(T, t.mean - 0.05, t.favorite - 0.25, 0.4, 0.4)}>
        mean pooling = average of the four
      </Txt>
      <Txt x={640} y={70} size={34} opacity={span(T, t.favorite - 0.05, t.sixteen - 0.15, 0.4, 0.4)}>
        every token counts equally
      </Txt>

      {/* line 5: sixteen to four */}
      <g opacity={span(T, t.sixteen - 0.05, t.e6 + 0.35, 0.4, 0.5)}>
        <Txt x={447} y={88} size={88} weight={800} anchor="end">16</Txt>
        <Txt x={457} y={96} size={30} anchor="start" color={SOFT}>tokens</Txt>
      </g>
      <g opacity={span(T, t.four - 0.05, t.e6 + 0.35, 0.4, 0.5)}>
        <Txt x={640} y={92} size={50} weight={700} opacity={1 - win(T, t.comp - 0.05, 0.4)}>→</Txt>
        <Txt x={640} y={92} size={44} weight={700} opacity={win(T, t.comp - 0.05, 0.4)}>÷ 4 =</Txt>
        <Txt x={780} y={88} size={88} weight={800} anchor="end" color={CONCEPT_LIT}>4</Txt>
        <Txt x={790} y={96} size={30} anchor="start" color={CONCEPT_LIT}>concepts</Txt>
      </g>

      {/* the beads */}
      {condense > 0 &&
        [0, 1, 2, 3].map((g) => {
          const glow = 0.25 * breathe + bump(T, tickAt(4 * g + 3), 0.7) + ccPulse(g) + bump(T, t.summ + g * 0.25, 0.9) * 0.6;
          return <Bead key={g} id={ID} x={GX(g)} y={BEAD_Y + Math.sin(T * 0.9 + g * 1.4) * 3} r={BEAD_R * condense} glow={Math.min(1.2, glow)} opacity={condense} />;
        })}

      {/* concept-clock rings: four quarters fill as the four tokens tick */}
      {ringA > 0.01 &&
        [0, 1, 2, 3].map((g) => {
          const cy = BEAD_Y + Math.sin(T * 0.9 + g * 1.4) * 3;
          return (
            <g key={g} opacity={ringA}>
              {[0, 1, 2, 3].map((j) => {
                const a0 = -Math.PI / 2 + (j * Math.PI) / 2 + 0.14;
                const a1 = a0 + Math.PI / 2 - 0.28;
                const on = win(T, tickAt(4 * g + j), 0.18);
                return (
                  <g key={j}>
                    <path d={arcPath(GX(g), cy, RING_R, a0, a1)} fill="none" stroke={DIM} strokeOpacity={0.5} strokeWidth={6} strokeLinecap="round" />
                    {on > 0 && <path d={arcPath(GX(g), cy, RING_R, a0, lerp(a0, a1, on))} fill="none" stroke={CONCEPT_LIT} strokeWidth={6 + 3 * ccPulse(g)} strokeLinecap="round" />}
                  </g>
                );
              })}
            </g>
          );
        })}
      <Txt x={640} y={490} size={30} color={CONCEPT_LIT} opacity={span(T, t.once - 0.05, t.summ + 0.4, 0.4, 0.5)}>
        4 token ticks = 1 concept tick
      </Txt>

      {/* line 7: target arcs, bead to next bead */}
      {arcsA > 0.01 &&
        [0, 1, 2].map((g) => (
          <Arc key={g} x0={GX(g) + 18} y0={BEAD_Y - RING_R - 8} cx={(GX(g) + GX(g + 1)) / 2} cy={BEAD_Y - RING_R - 90} x1={GX(g + 1) - 18} y1={BEAD_Y - RING_R - 10} u={arcU(g)} color={CONCEPT_LIT} width={4} opacity={arcsA} />
        ))}
      <Txt x={640} y={62} size={34} color={TEXT} opacity={span(T, t.target - 0.05, t.l8 + 0.2, 0.4, 0.5)}>
        a target above single tokens
      </Txt>

      {/* line 8: the stream runs on to the decoder */}
      {arrowU > 0.01 && (
        <g>
          <line x1={X(15) + TS / 2 + 10} x2={lerp(X(15) + TS / 2 + 10, 1188, arrowU)} y1={ROW_Y} y2={ROW_Y} stroke={TEXT} strokeWidth={5} strokeLinecap="round" />
          <path d={head(lerp(X(15) + TS / 2 + 10, 1190, arrowU), ROW_Y, 0, 16)} fill="none" stroke={TEXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {decU > 0.01 && (
        <g transform={`translate(1250 ${ROW_Y}) scale(${decU}) translate(-1250 ${-ROW_Y})`}>
          <rect x={1202} y={ROW_Y - 95} width={96} height={190} rx={16} fill="#161b22" stroke={TEXT} strokeWidth={3} />
          {Array.from({ length: 16 }, (_, k) => (
            <line key={k} x1={1212} x2={1288} y1={ROW_Y - 83 + k * 11} y2={ROW_Y - 83 + k * 11} stroke={SOFT} strokeOpacity={0.35 + 0.4 * wave(15 + (k % 3))} strokeWidth={2} />
          ))}
          <Txt x={1250} y={ROW_Y - 124} size={36}>decoder</Txt>
        </g>
      )}
      <Txt x={640} y={496} size={34} opacity={span(T, t.still - 0.05, t.e8 + 1.6, 0.4, 0.5)}>
        tokens still go on to the decoder
      </Txt>

      {/* line 9: a trained target vs an accidental side effect */}
      {retU > 0.01 && retA > 0.01 &&
        [0, 1, 2, 3].map((g) => {
          const r = lerp(140, RING_R + 18, retU);
          const cy = BEAD_Y + Math.sin(T * 0.9 + g * 1.4) * 3;
          return (
            <g key={g} opacity={retU * retA}>
              {[0, 1, 2, 3].map((q) => {
                const a = (q * Math.PI) / 2 - Math.PI / 4;
                return <path key={q} d={arcPath(GX(g), cy, r, a - 0.32, a + 0.32)} fill="none" stroke={CONCEPT_LIT} strokeWidth={5} strokeLinecap="round" />;
              })}
            </g>
          );
        })}
      <Txt x={640} y={86} size={36} color={CONCEPT_LIT} opacity={span(T, t.pred - 0.05, t.e9 + 0.3, 0.4, 0.5)}>
        now: a trained target
      </Txt>
      {ghostA > 0.01 &&
        GHOSTS.map(([a, b], k) => (
          <rect key={k} x={X(a) - TS / 2 - 9} y={ROW_Y - TS / 2 - 9} width={X(b) - X(a) + TS + 18} height={TS + 18} rx={18} fill="none" stroke={DIM} strokeWidth={3.5} strokeDasharray="8 7" opacity={ghostA} />
        ))}
      <Txt x={640} y={500} size={34} color={SOFT} opacity={span(T, t.acc - 0.05, t.e9 + 0.25, 0.4, 0.5)}>
        before: only a side effect
      </Txt>

      {/* line 10: tokens in, tokens out, a tick every four */}
      <Txt x={640} y={86} size={38} weight={700} opacity={win(T, t.inv - 0.05, 0.5)}>
        invariant = what never changes
      </Txt>
      {inU > 0.01 && (
        <g>
          <line x1={68} x2={lerp(68, X(0) - TS / 2 - 12, inU)} y1={ROW_Y} y2={ROW_Y} stroke={TEXT} strokeWidth={5} strokeLinecap="round" />
          <path d={head(lerp(68, X(0) - TS / 2 - 10, inU), ROW_Y, 0, 16)} fill="none" stroke={TEXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={76} y={502} size={34} anchor="start" opacity={win(T, t.tin, 0.4)}>tokens in</Txt>
        </g>
      )}
      {outU(0) > 0.01 && (
        <g>
          <line x1={1308} x2={lerp(1308, 1330, outU(0))} y1={ROW_Y} y2={ROW_Y} stroke={TEXT} strokeWidth={5} strokeLinecap="round" />
          {[0, 1].map((k) => {
            const u = outU(k);
            if (u <= 0.01) return null;
            return <Token key={k} id={ID} x={lerp(1250, 1364 + k * 60, u)} y={ROW_Y} size={TS} opacity={u} lit={wave(16 + k) * 0.8} />;
          })}
          <Txt x={1394} y={458} size={32} opacity={win(T, t.tout, 0.4)}>tokens out</Txt>
        </g>
      )}
      <Txt x={760} y={502} size={34} color={CONCEPT_LIT} opacity={win(T, t.cc - 0.05, 0.5)}>
        a concept tick every 4
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
