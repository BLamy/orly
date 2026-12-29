// Sixteen Shared Words, chapter 1: one sentence, cut two ways, laid on one byte ruler; a cursor closes strict and
// skipped groups, then the paper's coverage bar for Qwen to Llama and the six percent left without a strict loss.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Block, C, CastDefs, Dust, GROUPS, Halo, MadeUp, Numeral, SENT, S_CUT, T_CUT, Txt, clamp01, glyph, lerp, life, mono, pr,
} from './cast';
import type { Cut } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'cross-tokenizer-sixteen-shared-words-1';
const on = voice.on;

// ── key moments, from the recording ──────────────────────────────────────
const T = {
  student: on(0, 'student'),
  type0: on(0, 'writes'),
  type1: voice.after(0, 'response'),
  teacher: on(0, 'teacher'),
  copy: on(0, 'judge'),
  cutS: on(0, 'cut'),
  cutT: on(0, 'different'),
  token: on(0, 'tokens'),
  snap: on(1, 'one'),
  ruler: on(1, 'byte'),
  edges: on(1, 'boundaries'),
  same1: on(1, 'same'),
  scan: on(2, 'that'),
  bytes: on(2, 'bytes'),
  equal: on(2, 'Equal'),
  unflip: voice.end(2) + 0.2,
  cur0: voice.at(3),
  shared: on(3, 'shared'),
  closes: on(3, 'closes'),
  oneEach: on(3, 'One'),
  strict0: on(3, 'strict'),
  run1: on(4, 'one'),
  faces: on(4, 'faces'),
  two: on(4, 'two'),
  noLoss: on(4, 'receives'),
  run2: on(5, 'next'),
  close2: on(5, 'token'),
  lines: on(5, 'lines'),
  again: on(5, 'again'),
  remaining: on(5, 'remaining'),
  endMk: on(6, 'End'),
  paired: on(6, 'paired'),
  starts: on(6, 'starts'),
  fresh: on(6, 'fresh'),
  so: on(6, 'so'),
  cross: on(6, 'cross'),
  l7: voice.at(7),
  strictG: on(7, 'strict'),
  ninety: on(7, 'ninety-four'),
  l8: voice.at(8),
  overlap: on(8, 'overlap'),
  setCount: on(8, 'simple'),
  counting: on(8, 'Counting'),
  l9: voice.at(9),
  six: on(9, 'six'),
  lowered: on(9, 'lowered'),
  first: on(9, 'First'),
  nextTok: on(9, 'next'),
};

// ── geometry ─────────────────────────────────────────────────────────────
const X0 = 200; // byte 0 on the ruler
const BW = 58; // one byte
const CX = X0 + 8 * BW; // 664
const SY = 244; // student row centre
const TY = 364; // teacher row centre
const BH = 88;
const RY = 452; // ruler
const FS = 54; // letters
const CW = 34; // letter advance before the ruler
const PAD = 14;
const GAP = 22;
const TYPED_X0 = CX - (16 * CW + 2 * PAD) / 2;
const bx = (b: number) => X0 + b * BW;

function looseLefts(cut: Cut): number[] {
  const widths = cut.map(([a, b]) => (b - a) * CW + 2 * PAD);
  const total = widths.reduce((s, w) => s + w, 0) + GAP * (cut.length - 1);
  const out: number[] = [];
  let x = CX - total / 2;
  for (const w of widths) {
    out.push(x);
    x += w + GAP;
  }
  return out;
}
const S_LOOSE = looseLefts(S_CUT);
const T_LOOSE = looseLefts(T_CUT);

/** left/right of a block, given how far the row is cut and snapped onto the ruler */
function blockSpan(cut: Cut, loose: number[], i: number, c: number, s: number): [number, number] {
  const [a, b] = cut[i];
  const tl = TYPED_X0 + PAD + a * CW - (a === 0 ? PAD : 0);
  const tr = TYPED_X0 + PAD + b * CW + (b === 16 ? PAD : 0);
  const ll = loose[i];
  const lr = loose[i] + (b - a) * CW + 2 * PAD;
  const rl = bx(a) + 4;
  const rr = bx(b) - 4;
  return [lerp(lerp(tl, ll, c), rl, s), lerp(lerp(tr, lr, c), rr, s)];
}
function letterX(cut: Cut, loose: number[], j: number, c: number, s: number): number {
  const i = cut.findIndex(([a, b]) => j >= a && j < b);
  const typed = TYPED_X0 + PAD + (j + 0.5) * CW;
  const lo = loose[i] + PAD + (j - cut[i][0] + 0.5) * CW;
  return lerp(lerp(typed, lo, c), bx(j + 0.5), s);
}

// cursor: byte position over time
const CURSOR: [number, number, number][] = [
  // [start, end, to byte]
  [T.shared, T.shared + 0.75, 2],
  [T.run1, T.run1 + 1.0, 8],
  [T.run2, T.run2 + 0.55, 15],
  [T.close2 + 0.2, T.close2 + 0.5, 16],
];
function cursorByte(t: number): number {
  let b = 0;
  for (const [a, e, to] of CURSOR) {
    if (t >= e) b = to;
    else if (t > a) return lerp(b, to, ease.move((t - a) / (e - a)));
  }
  return b;
}
const CLOSE = [T.closes, T.faces, T.close2, T.close2 + 0.5];
const VERDICT = [T.strict0, T.noLoss, T.lines, T.again];
const RATIO_AT = [T.oneEach, T.two, T.lines, T.again];

// the next response: a blank ribbon, cut its own way
const S2: Cut = [[0, 3], [3, 7], [7, 12]];
const T2: Cut = [[0, 2], [2, 7], [7, 12]];

// bars
const BAR_X0 = 160;
const BAR_W = 960;
const B1Y = 170;
const B2Y = 352;
const BAR_H = 64;
const COVER = 93.56;
const JACC = 64.32;

// slots at the end
const SLOT_W = 400;
const SLOT_H = 92;
const SLOT_SY = 214;
const SLOT_TY = 366;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ───────────────────────────────────────────────────────────────
function Row({
  cut, loose, y, tone, c, s, typed, op, sheen, flip, label, k,
}: {
  cut: Cut; loose: number[]; y: number; tone: 'student' | 'teacher'; c: number; s: number; typed: number; op: number;
  sheen: number; flip: number; label: number; k: number;
}) {
  if (op <= 0.01) return null;
  const color = tone === 'student' ? C.student : C.teacher;
  const top = y - BH / 2;
  const nShown = typed * 16;
  const flipScale = Math.abs(Math.cos(Math.PI * flip));
  const bang = flip > 0.5;
  return (
    <g opacity={op}>
      {c <= 0.001 ? (
        // one uncut ribbon while it is being written
        (() => {
          const left = TYPED_X0;
          const right = TYPED_X0 + PAD + Math.min(16, nShown) * CW + PAD;
          const lit = Math.exp(-((((left + right) / 2 - sheenX(sheen)) / 220) ** 2)) * 0.5;
          return <Block id={ID} x={left} y={top} w={right - left} h={BH} tone={tone} lit={lit} />;
        })()
      ) : (
        cut.map((_, i) => {
          const [l, r] = blockSpan(cut, loose, i, c, s);
          const mid = (l + r) / 2;
          const lit = Math.exp(-(((mid - sheenX(sheen)) / 140) ** 2)) * 0.55;
          const isBang = tone === 'teacher' && i === cut.length - 1 && bang;
          return (
            <Block key={i} id={ID} x={l} y={top} w={r - l} h={BH} tone={tone} lit={lit} rim={isBang ? C.bad : undefined}
              glow={isBang ? 1 : 0} />
          );
        })
      )}
      <text y={y + FS * 0.36} fontSize={FS} textAnchor="middle" fontFamily={mono} style={{ fontFamily: mono }} fontWeight={600} fill={C.white}>
        {SENT.split('').map((ch, j) => {
          const vis = clamp01(nShown - j);
          if (vis <= 0 || (j === 15 && tone === 'teacher')) return null;
          const isSpace = ch === ' ';
          return (
            <tspan key={j} x={letterX(cut, loose, j, c, s)} fill={isSpace ? C.grey : C.white} fillOpacity={vis * (isSpace ? 0.7 : 1)}>
              {glyph(ch)}
            </tspan>
          );
        })}
      </text>
      {tone === 'teacher' && nShown > 15 && (
        <text x={letterX(cut, loose, 15, c, s)} y={y + FS * 0.36} fontSize={FS} textAnchor="middle" fontFamily={mono} style={{ fontFamily: mono }}
          fontWeight={600} fill={bang ? C.bad : C.white} opacity={clamp01(nShown - 15)}
          transform={flip > 0 ? `translate(0 ${y}) scale(1 ${Math.max(0.02, flipScale)}) translate(0 ${-y})` : undefined}>
          {bang ? '!' : '.'}
        </text>
      )}
      <Txt x={X0 - 26} y={y + 11} size={Math.max(30, 22 / k)} fill={color} anchor="end" op={label} weight={600}>
        {tone}
      </Txt>
    </g>
  );
}
// the sheen value doubles as a time: it carries t so blocks brighten as a slow light passes
const sheenX = (t: number) => ((t * 110) % 1700) - 200;

function Ruler({ t, op, k, edges, n = 16, labels = true, zeroBig = 0, inner = 1 }: {
  t: number; op: number; k: number; edges: number; n?: number; labels?: boolean; zeroBig?: number; inner?: number;
}) {
  if (op <= 0.01) return null;
  const draw = clamp01(op);
  const xEnd = bx(n);
  const len = (xEnd - X0 + 24) * draw;
  const sEdges = [0, 2, 8, 15, 16];
  const tEdges = [0, 2, 5, 8, 15, 16];
  const all = [0, 2, 5, 8, 15, 16];
  const fs = Math.max(22, 22 / k);
  return (
    <g>
      <line x1={X0 - 12} y1={RY} x2={X0 - 12 + len} y2={RY} stroke={C.ruler} strokeWidth={2.5} />
      {Array.from({ length: n + 1 }, (_, b) => {
        const vis = clamp01((len - (bx(b) - X0 + 12)) / 30);
        if (vis <= 0) return null;
        return <line key={b} x1={bx(b)} y1={RY - 7} x2={bx(b)} y2={RY + 7} stroke={C.ruler} strokeWidth={2} opacity={vis} />;
      })}
      {labels && edges > 0 && n === 16 &&
        all.map((b, i) => {
          const u = clamp01(edges * 6 - i) * (b === 0 || b === 16 ? 1 : inner);
          if (u <= 0.01) return null;
          const fromS = sEdges.includes(b);
          const fromT = tEdges.includes(b);
          const both = fromS && fromT;
          const dropY = lerp(TY + BH / 2, RY, ease.enter(clamp01(u * 1.4)));
          return (
            <g key={b}>
              <line x1={bx(b)} y1={TY + BH / 2 + 2} x2={bx(b)} y2={dropY} stroke={both ? C.white : C.teacher} strokeWidth={2.5}
                strokeOpacity={0.55 * u} strokeDasharray="4 5" />
              <line x1={bx(b)} y1={RY - 14} x2={bx(b)} y2={RY + 14} stroke={both ? C.white : C.teacher} strokeWidth={3.5} opacity={u} />
              <Txt x={bx(b)} y={RY + 22 + fs} size={fs} anchor="middle" fill={both ? C.white : C.teacher} op={u} font={mono}>
                {b}
              </Txt>
            </g>
          );
        })}
      {!labels && (
        <>
          <Txt x={X0} y={RY + 22 + fs * 1.4} size={fs * 1.5} anchor="middle" fill={C.white} op={zeroBig} font={mono} weight={700}>0</Txt>
        </>
      )}
      <Txt x={X0 - 26} y={RY + 9} size={Math.max(26, 22 / k)} fill={C.ruler} anchor="end" op={draw} weight={600}>bytes</Txt>
    </g>
  );
}

// ── the picture ──────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ribbon state
  const typed = clamp01((t - T.type0) / (T.type1 - T.type0));
  const studentOp = t < T.type0 ? 1 : 1;
  const copyP = pr(t, T.copy, 0.9);
  const cutS = pr(t, T.cutS, 0.7);
  const cutT = pr(t, T.cutT, 0.7);
  const snap = pr(t, T.snap, 1.1);
  const rulerP = pr(t, T.ruler, 0.9, ease.draw);
  const edgeP = clamp01((t - T.edges) / 1.4);

  // the byte check
  const scanP = pr(t, T.scan, 2.6, ease.linear);
  const scanOn = life(t, T.scan, T.bytes + 0.5, 0.3, 0.4);
  const washOp = life(t, T.scan, T.equal + 0.2, 0.3, 0.5);
  const okLabel = life(t, T.bytes, T.equal - 0.05, 0.4, 0.25);
  const flip = t < T.unflip ? pr(t, T.equal, 0.45, ease.linear) : 1 - pr(t, T.unflip, 0.45, ease.linear);
  const badLabel = life(t, T.equal, T.unflip, 0.3, 0.4);

  // the cursor and groups
  const cb = cursorByte(t);
  const cursorOp = life(t, T.cur0, voice.end(5) + 0.6, 0.4, 0.5);
  const closeP = CLOSE.map((c) => pr(t, c, 0.55, ease.draw));
  const verdictP = VERDICT.map((v) => pr(t, v, 0.5, ease.enter));
  const ratioP = RATIO_AT.map((v) => pr(t, v, 0.4, ease.enter));
  const pulse = life(t, T.remaining, T.remaining + 1.4, 0.4, 0.8);

  // end markers + the fresh ruler
  const endP = pr(t, T.endMk, 0.6, ease.enter);
  const endLink = pr(t, T.paired, 0.5, ease.enter);
  const shrink = pr(t, T.starts, 1.2);
  const k = lerp(1, 0.55, shrink);
  const ty = lerp(172, 60, shrink);
  const second = pr(t, T.fresh, 0.9);
  const wall = pr(t, T.so, 0.6, ease.move);
  const crossP = pr(t, T.cross, 0.45, ease.draw);
  const crossX = pr(t, T.cross + 0.45, 0.35, ease.pop);

  // leaving for the bars
  const leave = pr(t, T.l7, 0.9);
  const ribbonOp = 1 - leave;
  const madeUpOp = life(t, 1.2, T.l7, 0.5, 0.8);

  // bars
  const b1Frame = life(t, T.strictG - 0.3, T.first, 0.5, 0.6);
  const b1Fill = pr(t, T.strictG, 1.4);
  const b1Num = life(t, T.ninety, T.first, 0.5, 0.6);
  const b2Op = life(t, T.overlap - 0.2, T.l9 + 0.3, 0.5, 0.8);
  const b2Slide = pr(t, T.l9 + 0.3, 0.8);
  const b2Fill = pr(t, T.overlap, 1.3);
  const b2Num = life(t, T.overlap + 1.0, T.l9 + 0.3, 0.5, 0.8);
  const sum1 = life(t, T.setCount, T.l9 + 0.3, 0.5, 0.8);
  const sum2 = life(t, T.counting, T.l9 + 0.3, 0.5, 0.8);
  const amber = pr(t, T.six, 0.7);
  const sixNum = life(t, T.six + 0.2, T.first, 0.5, 0.6);
  const tag = life(t, T.lowered, T.first, 0.5, 0.6);
  const slots = pr(t, T.nextTok - 0.1, 0.8, ease.move);
  const slotLink = pr(t, T.nextTok + 0.5, 0.5, ease.enter);

  // row labels
  const sLabel = pr(t, T.student, 0.45, ease.enter);
  const tLabel = pr(t, T.teacher, 0.45, ease.enter);
  const tokGloss = life(t, T.token, T.ruler - 0.6, 0.4, 0.4);

  const caret = t < T.type0 + 0.05 ? (Math.floor(t * 3.2) % 2 === 0 ? 1 : 0.25) : 0;

  const ribbon = (
    <g transform={`translate(${CX} ${ty}) scale(${k}) translate(${-CX} -172)`}>
      {/* the byte check wash */}
      {washOp > 0.01 && (
        <rect x={X0} y={SY - BH / 2 - 8} width={16 * BW * scanP} height={TY - SY + BH + 16} rx={10} fill={C.strict} opacity={0.09 * washOp} />
      )}
      {/* group frames, under the blocks */}
      {GROUPS.map((g, i) => {
        if (closeP[i] <= 0) return null;
        const x = bx(g.a) + 1;
        const w = (g.b - g.a) * BW - 2;
        const y = SY - BH / 2 - 10;
        const h = TY - SY + BH + 20;
        const v = verdictP[i];
        const col = v > 0 ? (g.kind === 'strict' ? C.strict : C.skip) : C.soft;
        const glowK = g.kind === 'strict' ? v * (1 + pulse * 1.2) : 0;
        return (
          <g key={i}>
            {glowK > 0.01 && (
              <>
                <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={24} fill={C.strict} opacity={0.07 * glowK} />
                <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={18} fill={C.strict} opacity={0.1 * glowK} />
              </>
            )}
            {g.kind === 'skip' && v > 0 && <rect x={x} y={y} width={w} height={h} rx={14} fill={`url(#${ID}-hatch)`} opacity={v} />}
            <rect x={x} y={y} width={w} height={h} rx={14} fill="none" stroke={col} strokeWidth={3}
              pathLength={1} strokeDasharray={g.kind === 'skip' && v > 0.5 ? '0.025 0.015' : `${closeP[i]} 1`} />
          </g>
        );
      })}
      <Row cut={T_CUT} loose={T_LOOSE} y={lerp(SY, TY, copyP)} tone="teacher" c={cutT} s={snap} typed={typed} op={copyP > 0 ? Math.min(1, copyP * 1.6) : 0}
        sheen={t} flip={flip} label={tLabel} k={k} />
      <Row cut={S_CUT} loose={S_LOOSE} y={SY} tone="student" c={cutS} s={snap} typed={typed} op={studentOp} sheen={t} flip={0} label={sLabel} k={k} />
      {/* links for strict groups */}
      {GROUPS.map((g, i) =>
        g.kind === 'strict' && verdictP[i] > 0 ? (
          <rect key={i} x={bx((g.a + g.b) / 2) - 5} y={SY + BH / 2 + 2} width={10} height={(TY - SY - BH - 4) * verdictP[i]} rx={5} fill={C.strict} />
        ) : null,
      )}
      {/* caret before typing */}
      {caret > 0 && <rect x={TYPED_X0 + PAD - 2} y={SY - 32} width={4} height={64} fill={C.white} opacity={caret} />}
      {/* knife flashes on the cuts */}
      {[{ cut: S_CUT, loose: S_LOOSE, y: SY, at: T.cutS, col: C.student }, { cut: T_CUT, loose: T_LOOSE, y: TY, at: T.cutT, col: C.teacher }].map((r, ri) => {
        const f = life(t, r.at, r.at + 0.35, 0.12, 0.5);
        if (f <= 0.01) return null;
        return r.cut.slice(1).map(([a], i) => {
          const xx = TYPED_X0 + PAD + a * CW;
          return <line key={`${ri}-${i}`} x1={xx} y1={r.y - BH / 2 - 16} x2={xx} y2={r.y + BH / 2 + 16} stroke={C.white} strokeWidth={3} opacity={f} />;
        });
      })}
      <Ruler t={t} op={rulerP} k={k} edges={edgeP} inner={1 - pr(t, T.endMk - 0.3, 0.5)} />
      {/* scan bar */}
      {scanOn > 0.01 && (
        <g opacity={scanOn}>
          <rect x={X0 + 16 * BW * scanP - 3} y={SY - BH / 2 - 18} width={6} height={TY - SY + BH + 36} rx={3} fill={C.strict} />
          <rect x={X0 + 16 * BW * scanP - 14} y={SY - BH / 2 - 18} width={28} height={TY - SY + BH + 36} rx={14} fill={C.strict} opacity={0.18} />
        </g>
      )}
      {/* the mismatched byte */}
      {badLabel > 0.01 && (
        <rect x={bx(15) - 6} y={SY - BH / 2 - 12} width={BW + 12} height={TY - SY + BH + 24} rx={14} fill="none" stroke={C.bad} strokeWidth={3.5} opacity={badLabel} />
      )}
      {/* cursor */}
      {cursorOp > 0.01 && (
        <g opacity={cursorOp}>
          <line x1={bx(cb)} y1={SY - BH / 2 - 8} x2={bx(cb)} y2={RY + 4} stroke={C.white} strokeWidth={3.5} />
          <path d={`M${bx(cb)},${RY + 2} l-11,16 l22,0 z`} fill={C.white} />
          <circle cx={bx(cb)} cy={SY - BH / 2 - 8} r={6} fill={C.white} />
        </g>
      )}
      {/* group ratios */}
      {GROUPS.map((g, i) => {
        const u = ratioP[i] * (1 - pr(t, T.endMk - 0.3, 0.5));
        if (u <= 0.01) return null;
        const col = verdictP[i] > 0.3 ? (g.kind === 'strict' ? C.strict : C.skip) : C.white;
        const label = g.kind === 'strict' ? '1 : 1' : '1 : 2';
        return (
          <Txt key={i} x={bx((g.a + g.b) / 2)} y={SY - BH / 2 - 22} size={Math.max(28, 22 / k)} anchor="middle" fill={col} op={u * (1 - shrink * 0.0)} weight={700}>
            {label}
          </Txt>
        );
      })}
      {/* end markers */}
      {endP > 0.01 && (
        <g opacity={endP}>
          {[SY, TY].map((y, i) => (
            <g key={i}>
              <Block id={ID} x={bx(16) + 16} y={y - 30 + (i === 0 ? -36 : 36) * (1 - endP)} w={76} h={60} tone={i === 0 ? 'student' : 'teacher'} r={12} glow={endLink} />
              <Txt x={bx(16) + 54} y={y + 9 + (i === 0 ? -36 : 36) * (1 - endP)} size={Math.max(24, 22 / k)} anchor="middle" font={mono} weight={700}>end</Txt>
            </g>
          ))}
          <rect x={bx(16) + 49} y={SY + 32} width={10} height={(TY - SY - 64) * endLink} rx={5} fill={C.strict} />
        </g>
      )}
    </g>
  );

  // the next response, its own ruler from 0
  const next =
    second > 0.01 ? (
      <g opacity={second * ribbonOp} transform={`translate(${CX} ${288 + (1 - second) * 60}) scale(0.55) translate(${-CX} -172)`}>
        {[{ cut: S2, y: SY, tone: 'student' as const }, { cut: T2, y: TY, tone: 'teacher' as const }].map((r) => (
          <g key={r.tone}>
            {r.cut.map(([a, b], i) => (
              <Block key={i} id={ID} x={bx(a) + 4} y={r.y - BH / 2} w={(b - a) * BW - 8} h={BH} tone={r.tone} op={0.75} />
            ))}
          </g>
        ))}
        <Ruler t={t} op={1} k={0.55} edges={0} n={12} labels={false} zeroBig={1} />
      </g>
    ) : null;

  return (
    <g>
      <CastDefs id={ID} />
      <Dust t={t} />
      <Halo id={ID} x={640} y={300} rx={640} ry={300} />

      {ribbonOp > 0.01 && <g opacity={ribbonOp} transform={`translate(0 ${-50 * leave})`}>{ribbon}</g>}
      {next}
      {/* the wall between responses */}
      {wall > 0.01 && ribbonOp > 0.01 && (
        <g opacity={ribbonOp}>
          <rect x={CX - 330 * wall} y={258} width={660 * wall} height={9} rx={4.5} fill={C.soft} />
          <rect x={CX - 340 * wall} y={252} width={680 * wall} height={21} rx={10} fill={C.soft} opacity={0.12} />
        </g>
      )}
      {crossP > 0.01 && ribbonOp > 0.01 && (
        <g opacity={life(t, T.cross, voice.end(6) + 0.9, 0.2, 0.5) * ribbonOp}>
          <line x1={CX + 120} y1={196} x2={CX + 120} y2={lerp(196, 250, crossP)} stroke={C.bad} strokeWidth={4} strokeDasharray="7 6" />
          <g transform={`translate(${CX + 120} 262) scale(${crossX})`}>
            <path d="M-13,-13 L13,13 M13,-13 L-13,13" stroke={C.bad} strokeWidth={6} strokeLinecap="round" />
          </g>
        </g>
      )}
      <Txt x={1000} y={366} size={28} fill={C.white} op={second * ribbonOp} weight={600}>next response:</Txt>
      <Txt x={1000} y={404} size={28} fill={C.white} op={second * ribbonOp} weight={600}>ruler starts at 0</Txt>
      <MadeUp x={1236} y={60} op={madeUpOp} />

      {/* status words, above the group they describe */}
      <Txt x={X0} y={130} size={34} fill={C.strict} op={life(t, T.strict0, T.noLoss - 0.3, 0.4, 0.3)} weight={700}>strict match</Txt>
      <Txt x={bx(5)} y={130} size={34} fill={C.skip} anchor="middle" op={life(t, T.noLoss, voice.at(5) + 0.4, 0.4, 0.4)} weight={700}>no strict loss</Txt>
      <Txt x={CX} y={130} size={34} fill={C.white} anchor="middle" op={life(t, T.remaining, T.endMk - 0.1, 0.4, 0.4)} weight={700}>
        <tspan fill={C.strict}>3 strict groups</tspan>
        <tspan fill={C.grey}> · </tspan>
        <tspan fill={C.skip}>1 skipped</tspan>
      </Txt>
      <Txt x={1214} y={130} size={34} fill={C.strict} anchor="end" op={life(t, T.paired, T.starts - 0.2, 0.4, 0.3)} weight={700}>end markers paired</Txt>
      <Txt x={CX} y={130} size={34} fill={C.strict} anchor="middle" op={okLabel} weight={700}>16 bytes = 16 bytes · same text ✓</Txt>
      <Txt x={CX} y={130} size={34} fill={C.bad} anchor="middle" op={badLabel} weight={700}>same length is not enough ✗</Txt>
      <Txt x={CX} y={RY + 4} size={28} fill={C.soft} anchor="middle" op={tokGloss} weight={500}>token = a chunk of text</Txt>

      {/* ── the coverage bar ── */}
      {b1Frame > 0.01 && (
        <g opacity={b1Frame}>
          <Txt x={BAR_X0} y={80} size={24} fill={C.grey} weight={600}>Qwen → Llama · steps 1–100</Txt>
          <Txt x={BAR_X0} y={B1Y - 18} size={30} fill={C.white} weight={600}>student tokens in strict groups</Txt>
          <rect x={BAR_X0} y={B1Y} width={BAR_W} height={BAR_H} rx={12} fill="#0f172a" fillOpacity={0.5} stroke={C.faint} strokeWidth={2} />
          <rect x={BAR_X0} y={B1Y} width={(BAR_W * COVER * b1Fill) / 100} height={BAR_H} rx={12} fill={`url(#${ID}-strict)`} stroke={C.strict} strokeWidth={2.5} />
          <rect x={BAR_X0 + 12} y={B1Y + 4} width={Math.max(0, (BAR_W * COVER * b1Fill) / 100 - 24)} height={2} fill="#fff" opacity={0.25} />
          {amber > 0.01 && (
            <rect x={BAR_X0 + (BAR_W * COVER) / 100 + 3} y={B1Y} width={((BAR_W * (100 - COVER)) / 100 - 3) * amber} height={BAR_H} rx={10}
              fill={`url(#${ID}-hatch)`} stroke={C.skip} strokeWidth={2.5} strokeDasharray="6 4" />
          )}
          <Txt x={BAR_X0} y={B1Y + BAR_H + 30} size={22} fill={C.grey} anchor="middle" font={mono}>0</Txt>
          <Txt x={BAR_X0 + BAR_W} y={B1Y + BAR_H + 30} size={22} fill={C.grey} anchor="middle" font={mono} op={1 - sixNum}>100%</Txt>
        </g>
      )}
      <Numeral x={BAR_X0 + BAR_W} y={B1Y - 18} anchor="end" op={b1Num}>93.56%</Numeral>
      {b2Op > 0.01 && (
        <g opacity={b2Op} transform={`translate(${-260 * b2Slide} 0)`}>
          <Txt x={BAR_X0} y={B2Y - 18} size={30} fill={C.vocab} weight={600}>dictionary entries shared</Txt>
          <rect x={BAR_X0} y={B2Y} width={BAR_W} height={BAR_H} rx={12} fill="#0f172a" fillOpacity={0.5} stroke={C.faint} strokeWidth={2} />
          <rect x={BAR_X0} y={B2Y} width={(BAR_W * JACC * b2Fill) / 100} height={BAR_H} rx={12} fill={`url(#${ID}-vocab)`} stroke={C.vocab} strokeWidth={2.5} />
          <Numeral x={BAR_X0 + BAR_W} y={B2Y - 18} anchor="end" op={b2Num / Math.max(b2Op, 0.01)}>64.32%</Numeral>
          <Txt x={BAR_X0} y={450} size={25} fill={C.soft} font={mono} op={sum1 / Math.max(b2Op, 0.01)}>
            Qwen 151,665 + Llama 128,256 − shared 109,567 = 170,354
          </Txt>
          <Txt x={BAR_X0} y={488} size={25} fill={C.white} font={mono} op={sum2 / Math.max(b2Op, 0.01)} weight={700}>
            109,567 ÷ 170,354 = 64.32%
          </Txt>
        </g>
      )}
      {sixNum > 0.01 && (
        <g opacity={sixNum}>
          <line x1={BAR_X0 + BAR_W - 31} y1={B1Y + BAR_H + 6} x2={BAR_X0 + BAR_W - 31} y2={B1Y + BAR_H + 30} stroke={C.skip} strokeWidth={3} />
        </g>
      )}
      <Numeral x={BAR_X0 + BAR_W} y={B1Y + BAR_H + 116} anchor="end" op={sixNum}>6.44%</Numeral>
      <Txt x={BAR_X0 + BAR_W - 320} y={B1Y + BAR_H + 104} size={32} fill={C.skip} anchor="end" op={sixNum} weight={700}>no strict loss</Txt>
      <Txt x={BAR_X0 + BAR_W} y={B1Y + BAR_H + 160} size={25} fill={C.soft} anchor="end" font={mono} op={sixNum}>100 − 93.56 = 6.44</Txt>
      <Txt x={BAR_X0 + BAR_W} y={B1Y + BAR_H + 226} size={30} fill={C.skip} anchor="end" op={tag} weight={600}>an added loss here lowered scores</Txt>

      {/* ── the two next-token slots ── */}
      {slots > 0.01 && (
        <g opacity={slots}>
          {[{ y: SLOT_SY, tone: 'student' as const }, { y: SLOT_TY, tone: 'teacher' as const }].map((r) => (
            <g key={r.tone} transform={`translate(0 ${(r.tone === 'student' ? -30 : 30) * (1 - slots)})`}>
              <Block id={ID} x={640 - SLOT_W / 2} y={r.y} w={SLOT_W} h={SLOT_H} tone={r.tone} glow={0.6} lit={0.2 + 0.15 * Math.sin(t * 2)} r={18} />
              <Txt x={640} y={r.y + SLOT_H / 2 + 20} size={56} anchor="middle" weight={700}>?</Txt>
              <Txt x={640 - SLOT_W / 2 - 26} y={r.y + SLOT_H / 2 + 11} size={30} anchor="end" weight={600} fill={r.tone === 'student' ? C.student : C.teacher}>
                {r.tone}
              </Txt>
            </g>
          ))}
          <Txt x={640 + SLOT_W / 2 + 30} y={(SLOT_SY + SLOT_TY + SLOT_H) / 2 + 12} size={34} weight={700}>next token</Txt>
          <rect x={635} y={SLOT_SY + SLOT_H + 2} width={10} height={(SLOT_TY - SLOT_SY - SLOT_H - 4) * slotLink} rx={5} fill={C.strict} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
