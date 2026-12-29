// Proof or It Didn't Happen, chapter 5: a ladder of four verifiers (tests, judges, critics, kernel), ordered by how
// much the claimant can still negotiate. A marker climbs it; each rung's picture shrinks into an icon on that rung.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import type { ReactElement } from 'react';
import recording from './chapter-5.voice.json';
import { C, Cross, Glow, Hand, Judge, Kernel, Magnifier, Paper, Person, Robot, T, Tick, Tile, bump, clamp01, lerp, popS, seg, smooth } from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-formal-verification-5';

// chapter one's numbers, recomputed: 60 seeded tests with both inputs under 128; failures are exactly a + b ≥ 256
const TESTS: { a: number; b: number }[] = (() => {
  const rand = mulberry32(41);
  const out: { a: number; b: number }[] = [];
  for (let i = 0; i < 60; i++) {
    const a = Math.floor(rand() * 128);
    const b = Math.floor(rand() * 128);
    out.push({ a, b });
  }
  return out;
})();
const avg8 = (a: number, b: number): number => ((a + b) & 0xff) >> 1;
const holds = (a: number, b: number): boolean => avg8(a, b) >= Math.min(a, b) && avg8(a, b) <= Math.max(a, b);
const PASSED = TESTS.filter((p) => holds(p.a, p.b)).length; // 60
let FAILS = 0;
for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) if (!holds(a, b)) FAILS++; // 32,640
const fmt = (n: number): string => n.toLocaleString('en-US');

// ------------------------------------------------------------------ geometry
const LW = 200;
const LX_CENTER = 540;
const LX_LEFT = 170;
const RAIL_TOP = 110;
const RAIL_BOT = 570;
const RUNG = [510, 390, 270, 150]; // bottom to top
const NAMES = ['tests', 'judges', 'critics', 'kernel'];
const VERBS = ['sample', 'grade', 'attack', 'check rules'];
const PCX = 880; // the picture panel
const PCY = 300;

// ------------------------------------------------------------------ timeline
const tl = new Timeline();
const CH: Record<string, ChannelRef<number>> = {};
const go = (name: string, to: number, at: number, dur = 0.6, e: (u: number) => number = ease.enter) => {
  if (!CH[name]) CH[name] = tl.channel(name, 0);
  tl.tween(CH[name], to, { at, dur, ease: e });
};
const w = (line: number, word: string): number => voice.on(line, word);
voice.captions(tl);
go('life', 1, 0, voice.duration, ease.linear);

// line 0: the ladder, the question, the axis
go('ladder', 1, 0.0, 1.6, ease.draw);
go('q', 1, w(0, 'question') - 0.1, 0.6, ease.pop);
go('axis', 1, w(0, 'axis') - 0.1, 1.0, ease.draw);
go('axisT', 1, w(0, 'negotiate') - 0.3, 0.6);
// line 1: tests
go('q', 0, voice.at(1) - 0.2, 0.5, ease.move);
go('axisT', 0, voice.at(1) - 0.2, 0.5, ease.move);
go('lx', 1, voice.at(1) - 0.2, 1.2, ease.move);
go('mark', 1, w(1, 'bottom') - 0.3, 0.8, ease.move);
go('p1', 1, voice.at(1) + 0.4, 0.8);
go('p1t', 1, w(1, 'test') - 0.1, 0.5);
go('pick', 1, w(1, 'choose') - 0.1, 3.0, ease.linear);
go('sixty', 1, w(1, 'sixty') - 0.1, 0.5, ease.pop);
go('red', 1, w(1, 'failing') - 0.1, 0.8);
go('omit', 1, w(1, 'negotiation') - 0.1, 0.5);
go('k1', 1, voice.at(2) - 0.4, 1.0, ease.move);
// line 2: judges
go('mark', 2, w(2, 'rung') - 0.1, 0.8, ease.move);
go('p2', 1, w(2, 'benchmarks') - 0.2, 0.7);
go('picks', 1, w(2, 'Someone') - 0.1, 1.4, ease.move);
go('surface', 1, w(2, 'surface') - 0.5, 1.2, ease.move);
go('stub', 1, w(2, 'stub') - 0.2, 0.7);
go('k2', 1, voice.at(3) - 0.4, 1.0, ease.move);
// line 3: critics
go('mark', 3, w(3, 'rung') - 0.1, 0.8, ease.move);
go('p3', 1, w(3, 'critic') - 0.6, 0.7);
go('tape', 1, w(3, 'replays') - 0.1, 1.6, ease.linear);
go('diff', 1, w(3, 'holds') - 0.1, 0.8, ease.move);
go('sab', 1, w(3, 'sabotages') - 0.1, 1.2, ease.linear);
go('argue', 1, w(3, 'arguing') - 0.2, 0.7);
// line 4: people in the loop, same rung
go('p3out', 1, voice.at(4) - 0.2, 0.6, ease.move);
go('rework', 1, w(4, 'rework') - 0.2, 1.6, ease.draw);
go('human', 1, w(4, 'human') - 0.1, 0.6, ease.pop);
go('stop', 1, w(4, 'stop') - 0.2, 0.5, ease.pop);
go('loop', 1, w(4, 'people') - 0.2, 0.6, ease.pop);
go('k3', 1, voice.at(5) - 0.4, 1.0, ease.move);
// line 5: the kernel
go('mark', 4, w(5, 'kernel') - 0.2, 0.8, ease.move);
go('p5', 1, w(5, 'kernel') - 0.2, 0.7);
go('noPick', 1, w(5, 'samples') - 0.2, 1.4, ease.linear);
go('noSurf', 1, w(5, 'surface') - 0.2, 1.6, ease.linear);
go('crack', 1, w(5, 'bug') - 0.1, 0.8, ease.draw);
go('slip', 1, w(5, 'move') - 0.1, 1.2, ease.linear);
go('lean', 1, w(5, 'Lean\'s') - 0.2, 0.6, ease.pop);
go('k5', 1, voice.at(6) - 0.4, 1.0, ease.move);
// line 6: not free
go('tag', 1, w(6, 'free') - 0.2, 0.6, ease.pop);
go('form', 1, w(6, 'written') - 0.2, 0.7);
go('c0', 1, w(6, 'proof') - 0.1, 0.4, ease.pop);
go('c1', 1, w(6, 'type') - 0.1, 0.4, ease.pop);
go('c2', 1, w(6, 'invariant') - 0.1, 0.4, ease.pop);
go('formOk', 1, w(6, 'invariant') + 0.5, 0.5, ease.pop);
go('crowd', 1, w(6, 'most') - 0.1, 2.4, ease.linear);
go('three', 1, w(6, 'shelf') - 0.1, 0.8);
go('p6out', 1, voice.at(7) - 0.2, 0.6, ease.move);
// line 7: pushed up a rung
go('push', 1, w(7, 'pushed') - 0.1, 1.2, ease.draw);
go('r0', 1, w(7, 'test') - 0.1, 1.0, ease.move);
go('r1', 1, w(7, 'review') - 0.1, 1.0, ease.move);
go('r2', 1, w(7, 'spec') - 0.1, 1.0, ease.move);
go('fluency', 1, w(7, 'fluency') - 0.1, 1.6, ease.linear);
go('p7out', 1, voice.at(8) - 0.3, 0.6, ease.move);
// line 8: the whole ladder
go('lx', 0, voice.at(8) - 0.2, 1.2, ease.move);
go('mark', 5, voice.at(8) - 0.2, 0.6, ease.move);
go('bubble', 1, w(8, 'word') - 0.3, 0.5, ease.pop);
go('predict', 1, w(8, 'prediction') - 0.1, 0.5);
go('v0', 1, w(8, 'Tests') - 0.1, 0.5, ease.pop);
go('v1', 1, w(8, 'judges') - 0.1, 0.5, ease.pop);
go('v2', 1, w(8, 'critics') - 0.1, 0.5, ease.pop);
go('v3', 1, w(8, 'kernel') - 0.1, 0.6, ease.pop);
// line 9: the plaque
go('bubble', 0, voice.at(9) - 0.3, 0.5, ease.move);
go('plaque', 1, w(9, 'Proof,') - 0.2, 0.8, ease.pop);
go('brace', 1, w(9, 'Everything') - 0.1, 0.9, ease.draw);
go('tags', 1, w(9, 'know') - 0.3, 1.0, ease.linear);

const scene = { tl };

// ------------------------------------------------------------------ pieces

/** Chapter one's square: S wide, (x, y) top-left. a runs right, b runs up. */
function Square({ x, y, S, red = 0, dots = 0, full = 0, o = 1 }: { x: number; y: number; S: number; red?: number; dots?: number; full?: number; o?: number }) {
  if (o <= 0.01) return null;
  const k = S / 256;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x} y={y} width={S} height={S} rx={4} fill="#111a2b" stroke="#64748b" strokeWidth={2} />
      {full > 0.01 && <rect x={x} y={y} width={S} height={S} rx={4} fill={C.pass} opacity={0.75 * full} />}
      {red > 0.01 && <path d={`M ${x} ${y} L ${x + S} ${y} L ${x + S} ${y + S} Z`} fill={C.fail} opacity={0.85 * red} />}
      {TESTS.map((p, i) =>
        dots * 60 > i ? <circle key={i} cx={x + (p.a + 0.5) * k} cy={y + S - (p.b + 0.5) * k} r={Math.max(1.6, S / 70)} fill={C.passHi} /> : null,
      )}
    </g>
  );
}

function Tape({ x, y, w, play = 0, o = 1 }: { x: number; y: number; w: number; play?: number; o?: number }) {
  if (o <= 0.01) return null;
  const n = Math.floor(w / 26);
  return (
    <g opacity={clamp01(o)}>
      <rect x={x} y={y - 28} width={w} height={56} rx={8} fill="#0b1220" stroke="#64748b" strokeWidth={2} />
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x + 8 + i * 26} y={y - 18} width={18} height={36} rx={3} fill={i / n < play ? C.kernel : '#334155'} />
      ))}
      <line x1={x + 6 + (w - 12) * play} x2={x + 6 + (w - 12) * play} y1={y - 38} y2={y + 38} stroke={C.passHi} strokeWidth={4} />
    </g>
  );
}

function Shine({ x, y, w = 120, h = 150, o = 1, rot = 0 }: { x: number; y: number; w?: number; h?: number; o?: number; rot?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={clamp01(o)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#fff8e8" stroke={C.judgeHi} strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-w / 2 + 14} y={-h / 2 + 22 + i * 24} width={(w - 28) * [0.9, 0.7, 0.85, 0.6][i]} height={7} rx={3} fill="#b9a98a" />
      ))}
      <path d={`M ${-w / 2 + 10} ${h / 2 - 20} L ${w / 2 - 30} ${-h / 2 + 10}`} stroke="#ffffff" strokeWidth={10} opacity={0.5} strokeLinecap="round" />
      <path d={`M ${w / 2 - 22} ${-h / 2 - 12} l 6 12 l 12 6 l -12 6 l -6 12 l -6 -12 l -12 -6 l 12 -6 z`} fill={C.judgeHi} />
    </g>
  );
}

/** Rung icons, drawn at (x, y) about 60 across. */
function Icon({ k, x, y, o = 1, s = 1 }: { k: number; x: number; y: number; o?: number; s?: number }): ReactElement | null {
  if (o <= 0.01) return null;
  const inner =
    k === 0 ? (
      <Square x={-28} y={-28} S={56} red={1} dots={1} />
    ) : k === 1 ? (
      <Judge uid={`${ID}-ji`} x={0} y={-2} r={26} />
    ) : k === 2 ? (
      <Magnifier x={-6} y={-6} r={17} />
    ) : (
      <Kernel uid={`${ID}-ki`} x={0} y={24} s={0.25} />
    );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      {inner}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const g = (n: string): number => (CH[n] ? (s.get(CH[n]) as number) : 0);
  const t = s.t;
  const life = g('life');
  const breathe = Math.sin(life * 144 * 1.3);

  const lx = lerp(LX_CENTER, LX_LEFT, smooth(g('lx')));
  const ladder = g('ladder');
  const iconX = lx + LW + 60;
  const mark = g('mark'); // 0 hidden; 1..4 rung; 5 all lit
  const markRung = Math.min(4, Math.max(1, mark)) - 1;
  const markY = mark < 1 ? RUNG[0] : lerp(RUNG[Math.floor(markRung)], RUNG[Math.min(3, Math.floor(markRung) + 1)], markRung % 1);
  const markO = clamp01(mark) * (1 - seg(mark, 4, 5));

  // each rung's picture: at home in the panel, then shrinking onto its rung
  const shrinkTo = (u: number, k: number, pcx = PCX, pcy = PCY, size = 7) => {
    const e = smooth(u);
    const sc = lerp(1, 1 / size, e);
    return `translate(${lerp(pcx, iconX, e)} ${lerp(pcy, RUNG[k] - 4, e)}) scale(${sc}) translate(${-pcx} ${-pcy})`;
  };
  const iconO = [g('k1'), g('k2'), g('k3'), g('k5')].map((u) => seg(u, 0.75, 1));
  const lit = (k: number): number => [g('v0'), g('v1'), g('v2'), g('v3')][k];
  const three = g('three');

  return (
    <g>
      {/* ================= the ladder */}
      <g>
        {/* the axis */}
        {g('axis') > 0.01 && (
          <g opacity={1 - g('brace')}>
            <line x1={lx - 50} y1={RUNG[0]} x2={lx - 50} y2={lerp(RUNG[0], RUNG[3] + 10, g('axis'))} stroke="#cbd5e1" strokeWidth={4} />
            {g('axis') > 0.95 && <path d={`M ${lx - 62} ${RUNG[3] + 22} L ${lx - 50} ${RUNG[3] + 4} L ${lx - 38} ${RUNG[3] + 22}`} fill="none" stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />}
            <T x={lx - 50} y={RUNG[0] + 36} size={24} anchor="middle" color={C.muted} o={seg(g('axis'), 0, 0.3)}>
              much
            </T>
            <T x={lx - 50} y={RUNG[3] - 22} size={24} anchor="middle" color={C.muted} o={seg(g('axis'), 0.7, 1)}>
              little
            </T>
          </g>
        )}
        {g('axisT') > 0.01 && (
          <g opacity={g('axisT')}>
            <T x={lx - 80} y={320} size={30} anchor="end" weight={700}>
              how much can
            </T>
            <T x={lx - 80} y={358} size={30} anchor="end" weight={700}>
              the claimant negotiate?
            </T>
          </g>
        )}
        {/* rails and rungs */}
        <rect x={lx - 5} y={lerp(RAIL_BOT, RAIL_TOP, ladder)} width={10} height={(RAIL_BOT - RAIL_TOP) * ladder} rx={5} fill="#94a3b8" />
        <rect x={lx + LW - 5} y={lerp(RAIL_BOT, RAIL_TOP, ladder)} width={10} height={(RAIL_BOT - RAIL_TOP) * ladder} rx={5} fill="#94a3b8" />
        {RUNG.map((y, k) => {
          const o = seg(ladder, 0.15 + k * 0.2, 0.35 + k * 0.2);
          const here = markO > 0.01 && Math.abs(markY - y) < 4;
          const L = lit(k);
          const glow3 = k === 2 ? three * (1 - g('p6out') * 0.6) : 0;
          const col = L > 0.5 ? [C.passHi, C.judge, C.kernelHi, C.passHi][k] : here || glow3 > 0.3 ? '#e2e8f0' : '#64748b';
          return (
            <g key={k} opacity={o}>
              {glow3 > 0.01 && <rect x={lx - 20} y={y - 22} width={LW + 40} height={44} rx={22} fill={C.kernel} opacity={0.35 * glow3} />}
              <rect x={lx} y={y - 4.5} width={LW} height={9} rx={4.5} fill={col} />
              <T x={lx + LW / 2} y={y - 18} size={26} anchor="middle" weight={700} color={L > 0.5 || here ? C.text : C.muted} o={t > voice.at(1) - 0.2 && mark > k + 0.6 ? 1 : 0}>
                {NAMES[k]}
              </T>
            </g>
          );
        })}
        {/* the climbing marker */}
        {markO > 0.01 && (
          <g transform={`translate(${lx + 28} ${markY - 22})`} opacity={markO}>
            <Glow x={0} y={0} r={26} color={C.propHi} o={0.6 + 0.2 * breathe} />
            <circle r={11} fill="#f3e8ff" />
          </g>
        )}
        {/* icons on the rungs */}
        {[0, 1, 2, 3].map((k) => (
          <Icon key={k} k={k} x={iconX} y={RUNG[k] - 4} o={iconO[k]} s={1 + 0.15 * bump(lit(k))} />
        ))}
        {/* a price tag on the top rung */}
        {g('tag') > 0.01 && (
          <g transform={`translate(${iconX + 50} ${RUNG[3] - 30}) rotate(${8 + 3 * breathe}) scale(${popS(g('tag'))})`} opacity={1 - g('p6out')}>
            <path d="M 0 0 L 90 0 L 110 20 L 90 40 L 0 40 Z" fill={C.judge} />
            <circle cx={92} cy={20} r={5} fill="#1a1206" />
            <text x={44} y={28} fontSize={22} textAnchor="middle" fill="#1a1206" fontWeight={800}>
              not free
            </text>
          </g>
        )}
        {/* line 7: a claim pushed up one rung */}
        {g('push') > 0.01 && g('p7out') < 1 && (
          <g opacity={1 - g('p7out')}>
            <path d={`M ${lx + LW + 20} ${RUNG[0]} L ${lx + LW + 20} ${lerp(RUNG[0], RUNG[3], g('push'))}`} stroke={C.propHi} strokeWidth={6} strokeLinecap="round" />
            {g('push') > 0.95 && <path d={`M ${lx + LW + 8} ${RUNG[3] + 16} L ${lx + LW + 20} ${RUNG[3]} L ${lx + LW + 32} ${RUNG[3] + 16}`} fill="none" stroke={C.propHi} strokeWidth={6} strokeLinecap="round" />}
          </g>
        )}
        {/* line 8: verbs */}
        {VERBS.map((v, k) => (
          <T key={v} x={iconX + (k === 2 ? 120 : 56)} y={RUNG[k] + 9} size={30} weight={750} color={[C.passHi, C.judgeHi, C.kernelHi, C.passHi][k]} o={lit(k)}>
            {v}
          </T>
        ))}
        {lit(3) > 0.01 && <Tick x={iconX + 260} y={RUNG[3]} r={22} color={C.pass} o={lit(3)} draw={lit(3)} />}
      </g>

      {/* the question card */}
      {g('q') > 0.01 && (
        <g transform={`translate(640 66) scale(${popS(g('q'))})`} opacity={g('q')}>
          <rect x={-250} y={-30} width={500} height={56} rx={28} fill="#1e293b" stroke="#cbd5e1" strokeWidth={2.5} />
          <text y={9} fontSize={30} textAnchor="middle" fill={C.text} fontWeight={700}>
            should I believe this claim?
          </text>
        </g>
      )}

      {/* ================= rung 1: tests */}
      {g('p1') > 0.01 && g('k1') < 1 && (
        <g transform={shrinkTo(g('k1'), 0)} opacity={g('p1') * (1 - seg(g('k1'), 0.6, 1))}>
          <T x={PCX} y={100} size={30} anchor="middle" weight={750} o={g('p1t') * (1 - g('k1'))}>
            tests: the claimant picks the samples
          </T>
          <Square x={700} y={150} S={280} red={g('red')} dots={g('pick')} />
          {g('pick') > 0.01 && g('pick') < 1 && <Hand uid={`${ID}-h1`} x={680 + 60 * Math.sin(g('pick') * 18)} y={340 + 20 * Math.cos(g('pick') * 14)} s={0.8} />}
          <rect x={700} y={290} width={140} height={140} fill="none" stroke={C.passHi} strokeWidth={2} strokeDasharray="6 6" opacity={seg(g('pick'), 0, 0.2) * 0.8} />
          <T x={1006} y={420} size={32} weight={800} color={C.passHi} o={g('sixty') * (1 - g('k1'))}>
            {`${PASSED} / 60 pass`}
          </T>
          {g('red') > 0.01 && (
            <g opacity={g('red') * (1 - g('k1'))}>
              <T x={1006} y={190} size={32} weight={800} color={C.failHi}>
                {`${fmt(FAILS)} of`}
              </T>
              <T x={1006} y={228} size={32} weight={800} color={C.failHi}>
                65,536 fail
              </T>
            </g>
          )}
          <T x={PCX} y={482} size={30} anchor="middle" weight={700} color={C.text} o={g('omit') * (1 - g('k1'))}>
            negotiation by omission
          </T>
        </g>
      )}

      {/* ================= rung 2: judges */}
      {g('p2') > 0.01 && g('k2') < 1 && (
        <g transform={shrinkTo(g('k2'), 1, 960, 280)} opacity={g('p2') * (1 - seg(g('k2'), 0.6, 1))}>
          <T x={PCX} y={100} size={30} anchor="middle" weight={750} o={1 - g('k2')}>
            benchmarks and model judges
          </T>
          <Judge uid={`${ID}-j2`} x={1010} y={270} r={80} lean={-10 * smooth(g('surface'))} look={-1} smile={0.4 + 0.4 * g('surface')} />
          {/* a box of questions someone else picks from */}
          {g('stub') < 1 && (
            <g opacity={1 - g('stub')}>
              <rect x={590} y={290} width={150} height={80} rx={10} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
              {[0, 1, 2].map((i) => (
                <rect key={i} x={606 + i * 42} y={276 - (i === 1 ? 50 * smooth(g('picks')) : 0)} width={32} height={40} rx={4} fill={C.paper} />
              ))}
              {g('picks') > 0.01 && <Hand uid={`${ID}-h2`} x={700} y={226 - 50 * smooth(g('picks')) + 50} s={0.7} flip grey={0.3} />}
              <T x={665} y={414} size={24} anchor="middle" color={C.text} o={g('picks')}>
                someone else picks
              </T>
            </g>
          )}
          {/* the polished surface */}
          <Shine x={lerp(700, 860, smooth(g('surface')))} y={300} o={g('surface')} rot={-6} />
          <T x={PCX} y={482} size={28} anchor="middle" weight={700} color={C.judgeHi} o={(t > w(2, 'verdict') - 0.1 ? 1 : 0) * (1 - g('k2'))}>
            but the verdict reads a surface
          </T>
          {/* chapter four's stub, no numbers */}
          {g('stub') > 0.01 && (
            <g opacity={g('stub')}>
              {Array.from({ length: 10 }, (_, i) => (
                <rect key={i} x={580 + i * 17} y={380 - (10 + i * 12) * g('stub')} width={12} height={(10 + i * 12) * g('stub')} fill={C.judge} opacity={0.85} />
              ))}
              <line x1={574} x2={756} y1={381} y2={381} stroke="#64748b" strokeWidth={2} />
              <T x={665} y={414} size={24} anchor="middle" color={C.text}>
                chapter 4: a stub
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= rung 3: critics */}
      {g('p3') > 0.01 && g('k3') < 1 && (
        <g transform={shrinkTo(g('k3'), 2, 640, 220)} opacity={g('p3') * (1 - seg(g('k3'), 0.6, 1))}>
          <T x={PCX} y={100} size={30} anchor="middle" weight={750} o={1 - g('k3')}>
            {t < voice.at(4) - 0.2 ? 'a critic replays the recording' : 'even here: people in the loop'}
          </T>
          <Person x={620} y={150} s={0.85} color="#cbd5e1" />
          <Magnifier x={678} y={220} r={26} rot={-10} />
          {g('p3out') < 1 && (
            <g opacity={1 - g('p3out')}>
              <Tape x={760} y={190} w={420} play={g('tape')} o={seg(g('tape'), 0, 0.15)} />
              {g('diff') > 0.01 && (
                <g transform={`translate(${40 * (1 - g('diff'))} 0)`} opacity={g('diff')}>
                  <rect x={760} y={250} width={420} height={120} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={2} />
                  {[0, 1, 2].map((i) => {
                    const broken = i === 1 && g('sab') > 0.3;
                    return (
                      <g key={i}>
                        <rect x={776} y={268 + i * 34} width={22} height={20} rx={3} fill={i === 2 ? C.fail : C.pass} opacity={0.8} />
                        <rect x={808} y={274 + i * 34} width={[260, 200, 230][i]} height={9} rx={4} fill={broken ? C.failHi : '#94a3b8'} transform={broken ? `rotate(${4 * bump(seg(g('sab'), 0.3, 0.6))} 900 ${278 + i * 34})` : undefined} />
                        <Tick x={1150} y={278 + i * 34} r={10} color={C.passHi} o={seg(g('diff'), 0.6, 1) * (broken ? 0 : 1)} />
                      </g>
                    );
                  })}
                  {g('sab') > 0.01 && (
                    <g>
                      <circle cx={1150} cy={312} r={14} fill={g('sab') > 0.6 ? C.fail : C.pass} />
                      {g('sab') > 0.6 && <Cross x={1150} y={312} r={7} color="#fff" w={3} />}
                    </g>
                  )}
                  <T x={970} y={402} size={24} anchor="middle" color={C.text}>
                    {g('sab') > 0.3 ? 'sabotage: can the tests go red?' : 'diff held against the tape'}
                  </T>
                </g>
              )}
              {g('argue') > 0.01 && (
                <g opacity={g('argue')}>
                  <T x={PCX} y={482} size={28} anchor="middle" weight={700}>
                    negotiation: arguing about evidence
                  </T>
                </g>
              )}
            </g>
          )}
          {/* line 4 */}
          {g('rework') > 0.01 && (
            <g>
              <line x1={740} y1={370} x2={930} y2={370} stroke="#475569" strokeWidth={2} />
              <path d="M 740 230 C 780 330, 840 352, 930 360" fill="none" stroke={C.judgeHi} strokeWidth={5} strokeDasharray={260} strokeDashoffset={260 * (1 - g('rework'))} />
              <T x={830} y={414} size={24} anchor="middle" color={C.text} o={seg(g('rework'), 0.3, 0.7)}>
                is the rework converging?
              </T>
            </g>
          )}
          {g('human') > 0.01 && (
            <g opacity={g('human')}>
              <Person x={1090} y={230} s={0.8} color="#e2e8f0" />
              <g transform={`translate(1150 240) scale(${popS(g('stop'))})`}>
                <line x1={0} y1={0} x2={0} y2={70} stroke="#94a3b8" strokeWidth={5} />
                <path d="M -14 -34 L 14 -34 L 34 -14 L 34 14 L 14 34 L -14 34 L -34 14 L -34 -14 Z" fill={C.fail} />
                <text y={8} fontSize={22} textAnchor="middle" fill="#fff" fontWeight={800}>
                  STOP
                </text>
              </g>
              <T x={1116} y={414} size={24} anchor="middle" color={C.text}>
                a human says stop
              </T>
            </g>
          )}
          {g('loop') > 0.01 && (
            <g opacity={g('loop')}>
              <T x={PCX} y={482} size={28} anchor="middle" weight={700}>
                people, or models, in the loop
              </T>
            </g>
          )}
        </g>
      )}
      {/* people and models stay beside the critics' rung */}
      {g('loop') > 0.01 && (
        <g opacity={g('loop') * (1 - g('p6out') * 0)}>
          <Person x={iconX + 40} y={RUNG[2] - 30} s={0.32} color="#e2e8f0" />
          <Robot x={iconX + 80} y={RUNG[2] - 8} s={0.36} />
        </g>
      )}

      {/* ================= rung 4: the kernel */}
      {g('p5') > 0.01 && g('k5') < 1 && (
        <g transform={shrinkTo(g('k5'), 3, 960, 260)} opacity={g('p5') * (1 - seg(g('k5'), 0.6, 1))}>
          <T x={PCX} y={100} size={30} anchor="middle" weight={750} o={1 - g('k5')}>
            the kernel
          </T>
          <Glow x={960} y={250} r={150} color={C.kernel} o={0.35} />
          <Kernel uid={`${ID}-k5`} x={960} y={360 + 12 * bump(seg(g('noSurf'), 0.35, 0.55))} s={1.0} lit={0.3} />
          {g('crack') > 0.01 && (
            <path d="M 916 230 L 944 250 L 930 268 L 970 290 L 958 306 L 996 322" fill="none" stroke="#fecaca" strokeWidth={3} strokeDasharray={180} strokeDashoffset={180 * (1 - g('crack'))} />
          )}
          {/* a hand reaching for samples is stopped */}
          {g('noPick') > 0.01 && (
            <g opacity={1 - seg(g('noSurf'), 0, 0.2)}>
              <Hand uid={`${ID}-h5`} x={lerp(600, 760, smooth(seg(g('noPick'), 0, 0.5)))} y={300} s={0.8} />
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={lerp(620, 780, smooth(seg(g('noPick'), 0, 0.5))) - 20 + i * 14} cy={292} r={6} fill={C.passHi} />
              ))}
              <rect x={820} y={230} width={10} height={150} rx={5} fill="#e2e8f0" opacity={seg(g('noPick'), 0.3, 0.5)} />
              <Cross x={826} y={210} r={16} o={seg(g('noPick'), 0.45, 0.6)} />
            </g>
          )}
          {/* a polished page slides off */}
          {g('noSurf') > 0.01 && g('noSurf') < 1 && (
            <Shine
              x={g('noSurf') < 0.45 ? lerp(620, 880, smooth(g('noSurf') / 0.45)) : lerp(880, 820, (g('noSurf') - 0.45) / 0.55)}
              y={g('noSurf') < 0.45 ? 300 : 300 + 260 * Math.pow((g('noSurf') - 0.45) / 0.55, 2)}
              rot={g('noSurf') < 0.45 ? -4 : -4 - 70 * ((g('noSurf') - 0.45) / 0.55)}
              o={1 - seg(g('noSurf'), 0.8, 1)}
              w={100}
              h={124}
            />
          )}
          <T x={600} y={452} size={26} color={C.text} o={(t > w(5, 'no') - 0.1 ? 1 : 0) * (1 - g('k5'))}>
            no samples to pick
          </T>
          <T x={600} y={490} size={26} color={C.text} o={(t > w(5, 'no#2') - 0.1 ? 1 : 0) * (1 - g('k5'))}>
            no surface to optimize
          </T>
          {/* a bug is a move too */}
          {g('slip') > 0.01 && g('slip') < 1 && <Person x={lerp(1010, 950, g('slip'))} y={lerp(240, 300, g('slip'))} s={0.3} color={C.failHi} o={bump(g('slip')) * 1.5} />}
          <T x={600} y={300} size={26} weight={700} color="#fecaca" o={g('crack') * (1 - g('k5'))}>
            a bug is a move too
          </T>
          {g('lean') > 0.01 && (
            <g transform={`translate(1110 400) scale(${popS(g('lean'))})`} opacity={1 - g('k5')}>
              <Tile x={0} y={0} w={180} h={50} text="proof of False" size={22} ring={C.failHi} />
              <Tick x={96} y={-26} r={14} color={C.pass} />
              <T x={0} y={62} size={22} anchor="middle" color="#fecaca">
                Lean once accepted
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= line 6: claims that can be formal */}
      {g('form') > 0.01 && g('p6out') < 1 && (
        <g opacity={g('form') * (1 - g('p6out'))}>
          <T x={PCX} y={100} size={30} anchor="middle" weight={750}>
            it needs a formal claim
          </T>
          <Paper x={820} y={140} w={300} h={260} frame={g('formOk') > 0.5 ? C.passHi : undefined} frameW={5}>
            {['proof', 'type', 'invariant'].map((c, i) => (
              <Tile key={c} x={970} y={190 + i * 64} w={200} h={48} text={c} size={24} fill="#cdeee8" s={popS(g(`c${i}`))} o={g(`c${i}`)} />
            ))}
          </Paper>
          {g('formOk') > 0.01 && <Kernel uid={`${ID}-k6`} x={1170} y={250} s={0.4} lit={g('formOk')} />}
          {g('formOk') > 0.01 && <Tick x={1100} y={380} r={22} color={C.pass} o={g('formOk')} />}
          {/* ordinary claims crowd outside */}
          {['it works', 'tests are green', 'done'].map((c, i) => {
            const u = seg(g('crowd'), i * 0.15, i * 0.15 + 0.5);
            if (u <= 0) return null;
            const x = lerp(560, 760 - i * 10, smooth(u)) - 26 * bump(seg(u, 0.85, 1));
            return (
              <g key={c} transform={`translate(${x - 60} ${180 + i * 80})`} opacity={u}>
                <rect x={-80} y={-24} width={160 + c.length * 2} height={46} rx={23} fill="#f4f1ea" />
                <text x={c.length} y={8} fontSize={22} textAnchor="middle" fill={C.ink} fontWeight={700}>
                  {c}
                </text>
              </g>
            );
          })}
          <T x={PCX} y={482} size={28} anchor="middle" weight={700} color={three > 0.5 ? C.kernelHi : C.text} o={seg(g('crowd'), 0.3, 0.6)}>
            {three > 0.5 ? 'so the shelf lives on rung three' : 'most agent claims aren’t formal, yet'}
          </T>
        </g>
      )}

      {/* ================= line 7: promotions */}
      {g('r0') > 0.01 && g('p7out') < 1 && (
        <g opacity={1 - g('p7out')}>
          <T x={PCX} y={100} size={30} anchor="middle" weight={750} color={g('fluency') > 0.3 ? C.passHi : C.text} o={g('fluency') > 0.05 ? 1 : 0}>
            fluency matters less, work matters more
          </T>
          {/* test → property */}
          <g opacity={g('r0')}>
            <circle cx={620} cy={190} r={8} fill={C.passHi} />
            <path d="M 660 190 L 740 190 M 728 180 L 742 190 L 728 200" stroke="#cbd5e1" strokeWidth={4} fill="none" />
            <Square x={780} y={160} S={60 * popS(g('r0'))} full={g('r0')} />
            <T x={880} y={200} size={28} weight={700}>
              test → property
            </T>
          </g>
          {/* review → replay */}
          {g('r1') > 0.01 && (
            <g opacity={g('r1')}>
              <Person x={620} y={262} s={0.5} color="#94a3b8" />
              <path d="M 660 300 L 740 300 M 728 290 L 742 300 L 728 310" stroke="#cbd5e1" strokeWidth={4} fill="none" />
              <Tape x={770} y={300} w={90} play={g('r1')} />
              <T x={880} y={310} size={28} weight={700}>
                review → replay
              </T>
            </g>
          )}
          {/* spec → proof */}
          {g('r2') > 0.01 && (
            <g opacity={g('r2')}>
              <rect x={596} y={378} width={50} height={64} rx={5} fill="#f4f1ea" />
              <path d="M 660 410 L 740 410 M 728 400 L 742 410 L 728 420" stroke="#cbd5e1" strokeWidth={4} fill="none" />
              <rect x={774} y={378} width={56} height={64} rx={5} fill={C.paper} stroke={C.passHi} strokeWidth={2 + 3 * g('fluency')} />
              <Tick x={802} y={410} r={14} color={C.pass} />
              {g('fluency') > 0.01 && <Glow x={802} y={410} r={60} color={C.passHi} o={0.5 * g('fluency')} />}
              <T x={880} y={420} size={28} weight={700}>
                spec → proof
              </T>
            </g>
          )}
          {/* the fluent bubble fades */}
          {g('fluency') > 0.01 && (
            <g opacity={1 - g('fluency')}>
              <rect x={1040} y={380} width={150} height={56} rx={28} fill={C.judge} />
              <text x={1115} y={416} fontSize={24} textAnchor="middle" fill="#1a1206" fontWeight={700}>
                fluent!
              </text>
            </g>
          )}
        </g>
      )}

      {/* ================= line 8: a prediction */}
      {g('bubble') > 0.01 && (
        <g transform={`translate(260 400) scale(${popS(g('bubble'))})`} opacity={g('bubble')}>
          <rect x={-90} y={-36} width={180} height={66} rx={30} fill="#f4f1ea" />
          <path d="M 40 26 L 70 54 L 20 30 Z" fill="#f4f1ea" />
          <text y={12} fontSize={34} textAnchor="middle" fill={C.ink} fontWeight={800}>
            {g('predict') > 0.5 ? '?' : 'done!'}
          </text>
          <T x={0} y={84} size={26} anchor="middle" color={C.text} o={g('predict')}>
            a prediction
          </T>
        </g>
      )}

      {/* ================= line 9: the plaque, the brace, the tags */}
      {g('plaque') > 0.01 && (
        <g transform={`translate(640 62) scale(${popS(g('plaque'))})`}>
          <rect x={-330} y={-34} width={660} height={68} rx={14} fill="#1c1a14" stroke={C.judgeHi} strokeWidth={3} />
          <text y={14} fontSize={40} textAnchor="middle" fill="#fff4dc" fontWeight={800}>
            Proof, or it did not happen.
          </text>
        </g>
      )}
      {g('brace') > 0.01 && (
        <g opacity={g('brace')}>
          <path
            d={`M ${lx - 30} ${RUNG[0] + 10} C ${lx - 50} ${RUNG[0] + 10}, ${lx - 40} ${RUNG[1] - 60}, ${lx - 60} ${RUNG[1] - 60} C ${lx - 40} ${RUNG[1] - 60}, ${lx - 50} ${RUNG[2] - 10}, ${lx - 30} ${RUNG[2] - 10}`}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={3}
            opacity={0.7}
            strokeDasharray={520}
            strokeDashoffset={520 * (1 - g('brace'))}
          />
          <T x={lx - 76} y={RUNG[1] - 52} size={24} anchor="end" color={C.muted}>
            compromises
          </T>
        </g>
      )}
      {g('tags') > 0.01 &&
        [
          { k: 0, text: 'tests: arithmetic', c: C.passHi },
          { k: 1, text: 'judge: a stub, not measured', c: C.judgeHi },
          { k: 3, text: 'kernel: has had bugs', c: '#fecaca' },
        ].map((tg, i) => {
          const u = seg(g('tags'), i * 0.25, i * 0.25 + 0.5);
          return (
            <T key={tg.k} x={lx - 76} y={RUNG[tg.k] + 9 + (tg.k === 1 ? 14 : 0)} size={24} anchor="end" weight={700} color={tg.c} o={u}>
              {tg.text}
            </T>
          );
        })}
    </g>
  );
}
export const vizScene = () => scene;
