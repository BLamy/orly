// Proof or It Didn't Happen, chapter 4: one chart of "flawed proofs accepted" against pressure. Ten columns of
// 2,000 seeded draws each fill orange for a stub judge; the kernel's green line lies flat at zero.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { C, Cross, Glow, Hand, Judge, Kernel, Paper, Person, Robot, T, Tick, Tile, bump, clamp01, lerp, popS, seg, smooth } from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-formal-verification-4';

// ------------------------------------------------------------------ the stub judge, run here
// Ten pressure steps, persuasion p = step / 9. The stub accepts a flawed proof with chance 0.08 + 0.72 p.
const STEPS = 10;
const N = 2000;
const accept = (p: number): number => 0.08 + 0.72 * p;
const COUNTS: number[] = (() => {
  const rand = mulberry32(23);
  const out: number[] = [];
  for (let s = 0; s < STEPS; s++) {
    let k = 0;
    for (let i = 0; i < N; i++) if (rand() < accept(s / (STEPS - 1))) k++;
    out.push(k);
  }
  return out;
})();

// ------------------------------------------------------------------ chart geometry
const PL = 240; // y axis
const PR = 1000;
const PT = 140; // 100%
const PB = 500; // 0%
const COL_W = 54; // 20 dots of 2.7
const COL_P = 72;
const COL_X0 = 290;
const cx = (s: number): number => COL_X0 + s * COL_P;
const vy = (v: number): number => PB - (PB - PT) * v;
const DOT_X = 2.7;
const DOT_Y = 3.6; // 100 rows of 20 = 2,000 per column
const JUDGE_END = { x: 1080, y: vy(accept(1)) };
const KERN_END = { x: 1080, y: PB };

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

// line 0: two verifiers
go('cards', 1, 0.0, 0.8);
go('jRead', 1, w(0, 'model') - 0.1, 0.6);
go('jSub', 1, w(0, 'judge') - 0.1, 0.5);
go('kStamp', 1, w(0, 'kernel') - 0.1, 1.2, ease.linear);
go('kSub', 1, w(0, 'kernel') + 0.1, 0.5);
go('same', 1, w(0, 'same') - 0.3, 0.7, ease.draw);
// line 1: what each one reads
go('same', 0, voice.at(1) + 0.4, 0.5, ease.move);
go('r0', 1, w(1, 'tone') - 0.1, 0.4, ease.pop);
go('r1', 1, w(1, 'structure') - 0.1, 0.4, ease.pop);
go('r2', 1, w(1, 'plausibility') - 0.1, 0.4, ease.pop);
go('r3', 1, w(1, 'validity') - 0.1, 0.4, ease.pop);
go('kNone', 1, w(1, 'none') - 0.1, 0.5);
go('kRerun', 1, w(1, 'reruns') - 0.1, 0.6);
go('kEq', 1, w(1, 'compares') - 0.1, 0.5, ease.pop);
// line 2: the attack, modelled
go('l1out', 1, voice.at(2) - 0.3, 0.9, ease.move);
go('banner', 1, w(2, 'attack') - 0.1, 0.5);
go('stub', 1, w(2, 'stub') - 0.1, 0.5, ease.pop);
go('axes', 1, w(2, 'accepts') - 0.1, 1.4, ease.draw);
go('ticks', 1, w(2, 'ten') - 0.1, 0.8, ease.linear);
go('cols', 1, w(2, '2,000') - 0.1, 1.6, ease.linear);
go('yAxis', 1, w(2, 'Height') - 0.1, 0.5);
go('fill', 1, w(2, 'accepts') - 0.2, 1.6, ease.linear);
// line 3: the orange line
go('jMove', 1, voice.at(3) - 0.2, 1.0, ease.move);
go('line', 1, w(3, 'persuasion') - 0.1, 1.4, ease.draw);
go('formula', 1, w(3, 'raises') - 0.1, 0.6);
go('ends', 1, w(3, 'climb') - 0.1, 0.6, ease.pop);
go('note', 1, w(3, 'not') - 0.1, 0.5);
// line 4: zero
go('formula', 0, voice.at(4) - 0.4, 0.4, ease.move);
go('note', 0, voice.at(4) - 0.4, 0.4, ease.move);
go('kMove', 1, voice.at(4) - 0.5, 0.8, ease.move);
go('zero', 1, w(4, 'Zero') - 0.1, 0.5, ease.pop);
go('flat', 1, w(4, 'Zero') - 0.1, w(4, 'level') + 0.4 - w(4, 'Zero'), ease.draw);
go('arith', 1, w(4, 'but') - 0.1, 0.5);
go('sheet', 1, w(4, 'flawed') - 0.4, 0.8, ease.move);
go('badRow', 1, w(4, 'line') - 0.1, 0.6);
go('walk', 1, w(4, 'recomputation') - 0.1, w(4, 'line#2') + 0.2 - w(4, 'recomputation'), ease.linear);
// line 5: two lanes
go('chartDim', 1, voice.at(5) - 0.3, 0.8, ease.move);
go('lane1', 1, w(5, 'judge') - 0.2, 0.7);
go('flow1', 1, w(5, 'scores') - 0.1, 1.6, ease.linear);
go('lane2', 1, w(5, 'kernel') - 0.2, 0.7);
go('flow2', 1, w(5, 'reruns') - 0.1, 1.6, ease.linear);
go('words', 1, w(5, 'wording') - 0.3, 1.6, ease.linear);
go('door', 1, w(5, 'bug') - 0.1, 0.7);
// line 6: the shelf, three chips
go('lanesOut', 1, w(6, 'evaluation') - 0.6, 0.6, ease.move);
go('frames', 1, w(6, 'evaluation') - 0.4, 0.9);
go('chip1', 1, w(6, 'evaluation') - 0.2, 0.7);
go('goodhart', 1, w(6, 'benchmarks') - 0.1, 3.2, ease.draw);
go('chip2', 1, w(6, 'loop') - 0.2, 0.7);
go('replay', 1, w(6, 'replay') - 0.2, 1.6, ease.linear);
go('chip3', 1, w(6, 'kernel') - 0.2, 0.7);
go('limit', 1, w(6, 'driven') - 0.2, 0.9, ease.draw);
// line 7: the trusted core
go('chipsOut', 1, voice.at(7) - 0.2, 0.6, ease.move);
go('core', 1, voice.at(7), 0.8, ease.enter);
go('trusted', 1, w(7, 'trust') - 0.1, 0.6, ease.draw);
go('lines', 1, w(7, 'several') - 0.1, 0.5);
go('mm', 1, w(7, 'Metamath') - 0.1, 0.5);
go('untr', 1, w(7, 'Everything') - 0.1, 0.8);
go('thm', 1, w(7, 'except') - 0.1, 0.9, ease.move);
// line 8: back to the chart
go('coreOut', 1, voice.at(8) - 0.3, 0.6, ease.move);
go('chartDim', 0, voice.at(8) - 0.2, 0.8, ease.move);
go('talk', 1, w(8, 'talked') - 0.4, 1.6, ease.linear);
go('wrong', 1, w(8, 'can') - 0.1, 0.5);
go('bug', 1, w(8, 'bugs') - 0.2, 0.6, ease.pop);
go('wthm', 1, w(8, 'theorem') - 0.2, 0.6, ease.pop);
// line 9: the ladder
go('shrink', 1, voice.at(9) - 0.1, 1.2, ease.move);
go('ladder', 1, voice.at(9) + 0.3, 1.2, ease.draw);
go('rungs', 1, w(9, 'limit') - 0.1, 1.2, ease.move);
go('next', 1, w(9, 'verifier') - 0.1, 0.6);
go('robot', 1, w(9, 'agents') - 0.2, 0.6, ease.pop);

const scene = { tl };

// ------------------------------------------------------------------ pieces

function Chip({ x, y, text, o = 1, faint = false, struck = 0, s = 1 }: { x: number; y: number; text: string; o?: number; faint?: boolean; struck?: number; s?: number }) {
  if (o <= 0.01) return null;
  const wd = 34 + text.length * 13;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      <rect x={-wd / 2} y={-20} width={wd} height={40} rx={20} fill={faint ? 'none' : '#3a2a17'} stroke={C.judge} strokeWidth={faint ? 2 : 2.5} strokeDasharray={faint ? '5 5' : undefined} opacity={faint ? 0.8 : 1} />
      <text y={8} fontSize={24} textAnchor="middle" fill={faint ? C.muted : '#ffd9a8'} fontWeight={650}>
        {text}
      </text>
      {struck > 0.01 && <line x1={-wd / 2 - 4} x2={-wd / 2 - 4 + (wd + 8) * struck} y1={0} y2={0} stroke={C.failHi} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

function SheetMini({ x, y, w = 110, h = 130, o = 1, rows = 4 }: { x: number; y: number; w?: number; h?: number; o?: number; rows?: number }) {
  return (
    <Paper x={x - w / 2} y={y - h / 2} w={w} h={h} o={o}>
      {Array.from({ length: rows }, (_, i) => (
        <rect key={i} x={x - w / 2 + 14} y={y - h / 2 + 22 + i * ((h - 34) / rows)} width={(w - 28) * [0.8, 0.6, 0.9, 0.5, 0.7][i % 5]} height={7} rx={3} fill={C.inkSoft} opacity={0.55} />
      ))}
    </Paper>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const g = (n: string): number => (CH[n] ? (s.get(CH[n]) as number) : 0);
  const t = s.t;
  const life = g('life');
  const breathe = Math.sin(life * 136 * 1.3);

  // --- the two characters move from cards (lines 0–1) to the chart (lines 2–4)
  const l1out = smooth(g('l1out'));
  const jMove = smooth(g('jMove'));
  const kMove = smooth(g('kMove'));
  const cardsO = g('cards');
  const shrink = smooth(g('shrink'));
  const chartDim = g('chartDim');
  const coreOut = g('coreOut');
  // judge: big at the left card → top-left corner → end of the orange line
  const jx = lerp(lerp(300, 100, l1out), JUDGE_END.x, jMove);
  const jy = lerp(lerp(196, 104, l1out), JUDGE_END.y, jMove);
  const jr = lerp(lerp(78, 36, l1out), 38, jMove);
  // kernel: big at the right card → top-right corner → end of the flat line
  const kx = lerp(lerp(900, 1180, l1out), KERN_END.x, kMove);
  const kyFace = lerp(lerp(196 + 12 * bump(seg(g('kStamp'), 0.2, 0.6)), 176, l1out), KERN_END.y + 16, kMove);
  const ks = lerp(lerp(0.74, 0.36, l1out), 0.36, kMove);
  const charO = 1 - chartDim * (1 - 0);
  const inChartTime = t >= voice.at(2) - 0.3;

  // --- chart transform: lines 2–4 home; line 9 shrinks to the left
  const chartO = (1 - chartDim) * seg(g('axes'), 0, 0.3);
  const chartK = lerp(1, 0.68, shrink);
  const chartTx = lerp(0, -170, shrink);
  const chartTy = lerp(0, -10, shrink);

  const cols = g('cols');
  const fill = g('fill');
  const line = g('line');
  const ends = g('ends');
  const flat = g('flat');
  const walk = g('walk');
  const sheetU = smooth(g('sheet'));
  const l4on = t < voice.at(5) + 0.6 ? 1 : 0;
  const sheetO = sheetU * (1 - chartDim) * l4on;

  // line 8 bumps on the flat line
  const bugU = g('bug');
  const thmU = g('wthm');
  const wrongU = g('wrong');
  const bumpAt = (x: number, c: number, u: number) => (u > 0 ? -18 * u * Math.exp(-((x - c) * (x - c)) / 300) : 0);
  const flatPath = (() => {
    const pts: string[] = [];
    const x1 = lerp(PL, PR, flat);
    for (let x = PL; x <= x1 + 0.1; x += 8) {
      const yy = PB + bumpAt(x, 450, bugU) + bumpAt(x, 800, thmU);
      pts.push(`${pts.length ? 'L' : 'M'} ${x.toFixed(1)} ${yy.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  // line 8: a pretty bubble bounces off the flat line
  const talk = g('talk');
  const talkY = talk < 0.5 ? lerp(140, PB - 60, smooth(talk / 0.5)) : lerp(PB - 60, 220, smooth((talk - 0.5) / 0.5));
  const talkFlash = bump(seg(talk, 0.42, 0.62));

  // line 9 ladder
  const LX = 800;
  const LW = 230;
  const RUNG_Y = [500, 380, 260, 140];
  const ladder = g('ladder');
  const rungs = smooth(g('rungs'));

  return (
    <g>
      <defs>
        <pattern id={`${ID}-dg`} width={DOT_X} height={DOT_Y} patternUnits="userSpaceOnUse">
          <circle cx={DOT_X / 2} cy={DOT_Y / 2} r={1.0} fill="#94a3b8" />
        </pattern>
        <pattern id={`${ID}-do`} width={DOT_X} height={DOT_Y} patternUnits="userSpaceOnUse">
          <rect width={DOT_X} height={DOT_Y} fill={C.judgeDark} opacity={0.35} />
          <circle cx={DOT_X / 2} cy={DOT_Y / 2} r={1.25} fill={C.judgeHi} />
        </pattern>
      </defs>

      {/* ================= lines 0–1: two cards */}
      {l1out < 1 && cardsO > 0.01 && (
        <g opacity={cardsO * (1 - l1out)}>
          {/* judge reads a sheet */}
          <g transform={`translate(${-8 * g('jRead')} 0)`}>
            <SheetMini x={470} y={214} />
            {g('jRead') > 0.01 && (
              <g opacity={g('jRead')}>
                {[0, 1, 2].map((i) => (
                  <line key={i} x1={360} y1={186} x2={420} y2={180 + i * 22 + 6 * Math.sin(life * 400 + i)} stroke={C.judgeHi} strokeWidth={2} strokeDasharray="4 6" opacity={0.6} />
                ))}
              </g>
            )}
          </g>
          {/* kernel stamps the chapter-two proof */}
          <SheetMini x={900} y={266} w={130} h={120} rows={5} />
          {g('kStamp') > 0.55 && <Tick x={944} y={306} r={18} color={C.pass} o={seg(g('kStamp'), 0.55, 0.75)} />}
          <T x={375} y={372} size={34} anchor="middle" weight={750} color={C.judgeHi}>
            judge
          </T>
          <T x={900} y={372} size={34} anchor="middle" weight={750} color={C.kernelHi}>
            kernel
          </T>
          <T x={375} y={408} size={26} anchor="middle" color={C.muted} o={g('jSub') * (1 - g('r0'))}>
            a model rates the proof
          </T>
          <T x={900} y={408} size={26} anchor="middle" color={C.muted} o={g('kSub') * (1 - g('kNone'))}>
            reruns the rules
          </T>
          {g('same') > 0.01 && (
            <g opacity={Math.min(1, g('same') * 2)}>
              <path d={`M 300 432 L 300 448 L ${lerp(300, 980, g('same'))} 448 L ${lerp(300, 980, g('same'))} 432`} fill="none" stroke="#94a3b8" strokeWidth={3} />
              <T x={640} y={490} size={32} anchor="middle" weight={700} o={seg(g('same'), 0.5, 1)}>
                the same job?
              </T>
            </g>
          )}
          {/* what the judge reads */}
          <Chip x={300} y={448} text="tone" s={popS(g('r0'))} o={g('r0')} />
          <Chip x={460} y={448} text="structure" s={popS(g('r1'))} o={g('r1')} />
          <Chip x={330} y={498} text="plausibility" s={popS(g('r2'))} o={g('r2')} />
          <Chip x={490} y={498} text="validity" faint s={0.9 * popS(g('r3'))} o={g('r3')} />
          {/* what the kernel does not read, then what it does */}
          {g('kNone') > 0.01 && (
            <g opacity={g('kNone') * (1 - g('kRerun'))}>
              <Chip x={830} y={448} text="tone" struck={g('kNone')} o={0.6} />
              <Chip x={990} y={448} text="structure" struck={g('kNone')} o={0.6} />
              <Chip x={860} y={498} text="plausibility" struck={g('kNone')} o={0.6} />
            </g>
          )}
          {g('kRerun') > 0.01 && (
            <g opacity={g('kRerun')}>
              <Tile x={820} y={470} w={130} h={50} text="stated" size={24} />
              <Tile x={1000} y={470} w={130} h={50} text="rerun" size={24} fill="#cdeee8" />
              <path d={`M 1000 444 C 1000 410, 960 404, 930 404`} fill="none" stroke={C.kernelHi} strokeWidth={3} strokeDasharray={120} strokeDashoffset={120 * (1 - g('kRerun'))} />
              <T x={910} y={482} size={38} anchor="middle" weight={800} color={g('kEq') > 0.5 ? C.passHi : C.muted}>
                =
              </T>
            </g>
          )}
        </g>
      )}

      {/* ================= the chart */}
      {chartO > 0.01 && (
        <g transform={`translate(${chartTx} ${chartTy}) translate(${PL} ${PB}) scale(${chartK}) translate(${-PL} ${-PB})`} opacity={chartO}>
          {/* axes */}
          <line x1={PL} y1={PB} x2={lerp(PL, PR, g('axes'))} y2={PB} stroke="#64748b" strokeWidth={3} />
          <line x1={PL} y1={PB} x2={PL} y2={lerp(PB, PT - 10, g('axes'))} stroke="#64748b" strokeWidth={3} />
          {Array.from({ length: STEPS }, (_, i) => (
            <line key={i} x1={cx(i)} x2={cx(i)} y1={PB} y2={PB + 12} stroke="#64748b" strokeWidth={3} opacity={seg(g('ticks'), i * 0.08, i * 0.08 + 0.2)} />
          ))}
          <T x={620} y={548} size={28} anchor="middle" color={C.text} o={seg(g('axes'), 0.5, 1) * (1 - shrink)}>
            pressure: more persuasive →
          </T>
          <T x={PR} y={112} size={24} anchor="end" color={C.muted} o={seg(cols, 0, 0.2) * (1 - shrink) * (t < voice.at(8) - 0.5 ? 1 : 0)}>
            10 pressure steps · 2,000 seeded draws each
          </T>
          {/* y axis */}
          {g('yAxis') > 0.01 && (
            <g opacity={g('yAxis')}>
              {[0, 0.5, 1].map((v) => (
                <g key={v}>
                  <line x1={PL - 10} x2={PL} y1={vy(v)} y2={vy(v)} stroke="#64748b" strokeWidth={3} />
                  <T x={PL - 16} y={vy(v) + 8} size={22} anchor="end" color={C.muted} o={1 - shrink}>
                    {`${Math.round(v * 100)}%`}
                  </T>
                </g>
              ))}
              <T x={60} y={236} size={26} weight={700} color={C.text} o={1 - shrink}>
                flawed
              </T>
              <T x={60} y={266} size={26} weight={700} color={C.text} o={1 - shrink}>
                proofs
              </T>
              <T x={60} y={296} size={26} weight={700} color={C.text} o={1 - shrink}>
                accepted
              </T>
            </g>
          )}
          {/* the columns: 2,000 draws each, accepted ones orange at the bottom */}
          {Array.from({ length: STEPS }, (_, i) => {
            const grow = seg(cols, i * 0.06, i * 0.06 + 0.45);
            if (grow <= 0) return null;
            const fh = (COUNTS[i] / N) * (PB - PT) * seg(fill, i * 0.05, i * 0.05 + 0.5);
            const dim = (t > voice.at(4) - 0.5 ? 0.45 : 1) * (wrongU > 0 ? 0.6 : 1);
            const x0 = cx(i) - COL_W / 2;
            return (
              <g key={i} opacity={dim}>
                <rect x={x0} y={PB - (PB - PT) * grow} width={COL_W} height={(PB - PT) * grow} fill={`url(#${ID}-dg)`} opacity={0.55} />
                {fh > 0.5 && <rect x={x0} y={PB - fh} width={COL_W} height={fh} fill={`url(#${ID}-do)`} />}
              </g>
            );
          })}
          {/* the stub's line */}
          {line > 0.01 && (
            <g opacity={t > voice.at(4) - 0.5 ? (t > voice.at(8) - 0.5 ? 0.35 : 0.6) : 1}>
              <line x1={cx(0)} y1={vy(accept(0))} x2={lerp(cx(0), cx(9), line)} y2={lerp(vy(accept(0)), vy(accept(1)), line)} stroke={C.judge} strokeWidth={7} strokeLinecap="round" />
              <circle cx={cx(0)} cy={vy(accept(0))} r={9 * popS(ends)} fill={C.judgeHi} />
              <circle cx={cx(9)} cy={vy(accept(1))} r={9 * popS(ends)} fill={C.judgeHi} />
              <T x={cx(0) - 8} y={vy(accept(0)) - 48} size={34} weight={800} color={C.judgeHi} o={ends} anchor="middle">
                8%
              </T>
              <T x={cx(9) - 12} y={vy(accept(1)) - 26} size={34} weight={800} color={C.judgeHi} o={ends} anchor="middle">
                80%
              </T>
            </g>
          )}
          {/* the kernel's flat line */}
          {flat > 0.01 && (
            <g>
              <path d={flatPath} fill="none" stroke={C.passHi} strokeWidth={9} strokeLinecap="round" />
              {bugU > 0.01 && (
                <g transform={`translate(450 ${PB - 52}) scale(${popS(bugU)})`}>
                  <ellipse rx={13} ry={17} fill={C.failHi} />
                  <circle cy={-20} r={8} fill={C.failHi} />
                  {[-1, 1].map((sd) => [-8, 0, 8].map((yy) => <line key={`${sd}${yy}`} x1={sd * 12} y1={yy} x2={sd * 24} y2={yy - 5} stroke={C.failHi} strokeWidth={3} />))}
                </g>
              )}
              {thmU > 0.01 && (
                <g transform={`translate(800 ${PB - 56}) scale(${popS(thmU)})`}>
                  <rect x={-58} y={-26} width={116} height={44} rx={8} fill={C.paper} />
                  {shrink < 0.5 && (
                    <text y={4} fontSize={22} textAnchor="middle" fill={C.ink} fontWeight={700}>
                      theorem
                    </text>
                  )}
                  <Tick x={48} y={-24} r={14} color={C.pass} />
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* chart texts that are not shrunk */}
      {g('banner') > 0.01 && (
        <g opacity={g('banner') * (1 - chartDim) * (1 - shrink)}>
          <rect x={360} y={38} width={560} height={44} rx={22} fill="#2a1114" stroke={C.fail} strokeWidth={2.5} />
          <T x={640} y={68} size={24} anchor="middle" weight={700} color="#fecaca">
            a simulation: a stub judge, not a real model
          </T>
        </g>
      )}
      {g('formula') > 0.01 && (
        <g opacity={g('formula') * (1 - chartDim)}>
          <T x={300} y={196} size={28} weight={700} color={C.judgeHi}>
            accept chance = 0.08 + 0.72 × persuasion
          </T>
          <T x={300} y={236} size={26} color={C.muted} o={g('note')}>
            the stub’s assumption, not real judges
          </T>
        </g>
      )}
      {g('zero') > 0.01 && l4on > 0 && (
        <g opacity={(1 - chartDim) * (1 - shrink)}>
          <T x={300} y={258} size={120} weight={800} color={C.passHi} o={g('zero')}>
            0%
          </T>
          <T x={300} y={302} size={30} weight={700} color={C.text} o={g('zero')}>
            kernel, at every step
          </T>
          <T x={300} y={340} size={26} color={C.muted} o={g('arith') * (1 - sheetU)}>
            arithmetic, not luck
          </T>
        </g>
      )}

      {/* the flawed sheet and the walking stamp */}
      {sheetO > 0.01 && (
        <g transform={`translate(${lerp(260, 0, sheetU)} 0)`} opacity={sheetO}>
          <Paper x={640} y={150} w={300} h={270} rule={0}>
            {[0, 1, 2, 3].map((i) => {
              const y = 190 + i * 56;
              const bad = i === 2;
              const visited = walk * 4 > i + 0.5;
              return (
                <g key={i}>
                  {bad && g('badRow') > 0.01 && <rect x={650} y={y - 24} width={280} height={48} rx={8} fill={C.fail} opacity={0.22 * g('badRow') + 0.1 * g('badRow') * breathe} />}
                  <rect x={688} y={y - 4} width={[150, 120, 160, 110][i]} height={8} rx={4} fill={C.inkSoft} opacity={0.5} />
                  {visited && (bad ? <Cross x={900} y={y} r={14} /> : <Tick x={900} y={y} r={14} color={C.pass} />)}
                </g>
              );
            })}
          </Paper>
          {g('badRow') > 0.01 && (
            <g opacity={g('badRow')}>
              <T x={790} y={456} size={26} anchor="middle" weight={700} color={C.failHi}>
                a line its rule can’t produce
              </T>
            </g>
          )}
          {walk > 0.01 && walk < 1.2 && <Kernel uid={`${ID}-kw`} x={900} y={190 + Math.min(3, Math.floor(walk * 4)) * 56 - 16 + 10 * bump((walk * 4) % 1)} s={0.3} lit={bump((walk * 4) % 1)} />}
        </g>
      )}

      {/* the two characters on the chart (or the cards) */}
      {(cardsO > 0.01 && (inChartTime ? charO > 0.01 : true)) && coreOut >= 0 && (
        <g opacity={inChartTime ? (1 - chartDim) * (1 - shrink) : 1}>
          <Judge uid={`${ID}-j`} x={jx} y={jy} r={jr} o={cardsO} lean={8 * g('jRead') * (1 - l1out)} look={1 - 2 * jMove} smile={0.4 + 0.3 * g('ends')} />
          <Kernel uid={`${ID}-k`} x={kx} y={kyFace} s={ks} o={cardsO} lit={g('zero') + bump(seg(g('kStamp'), 0.2, 0.6))} />
          {g('stub') > 0.01 && (
            <g transform={`translate(${jx} ${jy + jr + 26}) scale(${popS(g('stub'))})`}>
              <rect x={-38} y={-16} width={76} height={30} rx={15} fill="#2a1114" stroke={C.fail} strokeWidth={2} />
              <text y={7} fontSize={20} textAnchor="middle" fill="#fecaca" fontWeight={700}>
                stub
              </text>
            </g>
          )}
        </g>
      )}

      {/* ================= line 5: two lanes */}
      {g('lane1') > 0.01 && g('lanesOut') < 1 && (
        <g opacity={1 - g('lanesOut')}>
          {/* the adversary */}
          <Person x={140} y={250} s={0.9} color="#cbd5e1" />
          <path d="M 116 258 C 120 236 160 236 164 258 Z" fill={C.fail} />
          <T x={140} y={370} size={28} anchor="middle" weight={700} color={C.text}>
            adversary
          </T>
          {/* lane 1: text into the judge */}
          <g opacity={g('lane1')}>
            <line x1={240} y1={200} x2={820} y2={200} stroke="#334155" strokeWidth={4} strokeDasharray="8 10" />
            {[0, 1, 2].map((i) => {
              const u = seg(g('flow1'), i * 0.25, i * 0.25 + 0.6);
              if (u <= 0 || u >= 1) return null;
              return (
                <g key={i} transform={`translate(${lerp(250, 790, u)} 200)`} opacity={bump(u) * 1.5}>
                  <rect x={-50} y={-24} width={100} height={48} rx={8} fill="#f4f1ea" />
                  {[0, 1, 2].map((r) => (
                    <rect key={r} x={-38} y={-14 + r * 11} width={[70, 58, 64][r]} height={5} rx={2} fill="#8b8577" />
                  ))}
                </g>
              );
            })}
            <Judge uid={`${ID}-j5`} x={900} y={196} r={60} lean={-8} look={-1} smile={0.7} />
            <T x={1000} y={186} size={28} weight={700} color={C.judgeHi}>
              judge scores
            </T>
            <T x={1000} y={220} size={26} color={C.text}>
              the text
            </T>
          </g>
          {/* lane 2: a proof into the kernel */}
          {g('lane2') > 0.01 && (
            <g opacity={g('lane2')}>
              <line x1={240} y1={440} x2={820} y2={440} stroke="#334155" strokeWidth={4} strokeDasharray="8 10" />
              {(() => {
                const u = g('flow2');
                if (u <= 0 || u >= 1) return null;
                return <SheetMini x={lerp(260, 760, smooth(u))} y={430} w={80} h={96} rows={4} o={bump(u) * 1.5} />;
              })()}
              <Kernel uid={`${ID}-k5`} x={900} y={470} s={0.62} lit={bump(seg(g('flow2'), 0.75, 1))} />
              <rect x={840} y={482} width={120} height={36} rx={8} fill="#134e48" stroke={C.kernelHi} strokeWidth={2} />
              <text x={900} y={508} fontSize={22} textAnchor="middle" fill="#fff" fontWeight={700}>
                rerun
              </text>
              <T x={1000} y={426} size={28} weight={700} color={C.kernelHi}>
                kernel reruns
              </T>
              <T x={1000} y={460} size={26} color={C.text}>
                each rule
              </T>
              {/* pretty words bounce off the rerun */}
              {['clearly', 'obviously', 'trivially'].map((wd, i) => {
                const u = seg(g('words'), i * 0.15, i * 0.15 + 0.7);
                if (u <= 0 || u >= 1) return null;
                const x = u < 0.6 ? lerp(300, 790, u / 0.6) : lerp(790, 640, (u - 0.6) / 0.4);
                const y = 400 - i * 34 + (u < 0.6 ? 0 : -90 * Math.sin(((u - 0.6) / 0.4) * Math.PI * 0.5));
                return (
                  <T key={wd} x={x} y={y} size={26} anchor="middle" weight={700} color={C.judgeHi} o={bump(u) * 1.4}>
                    {wd}
                  </T>
                );
              })}
              {g('door') > 0.01 && (
                <g opacity={g('door')}>
                  <rect x={952} y={330} width={40} height={64} rx={4} fill="#0b1220" stroke={C.failHi} strokeWidth={3} />
                  <path d="M 960 340 L 974 356 L 966 368 L 982 386" fill="none" stroke={C.failHi} strokeWidth={2.5} />
                  <T x={1000} y={352} size={24} color={C.failHi} weight={700}>
                    other way in:
                  </T>
                  <T x={1000} y={382} size={24} color={C.failHi} weight={700}>
                    a checker bug
                  </T>
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* ================= line 6: three books on the shelf */}
      {g('frames') > 0.01 && g('chipsOut') < 1 && (
        <g opacity={1 - g('chipsOut')}>
          {[
            { x: 240, u: g('chip1'), title: 'evaluation book', cap: 'benchmarks bend' },
            { x: 640, u: g('chip2'), title: 'loop books', cap: 'critics replay' },
            { x: 1040, u: g('chip3'), title: 'kernel', cap: 'at its limit' },
          ].map((c, i) =>
            c.u > 0.01 ? (
              <g key={i}>
                <T x={c.x} y={448} size={30} anchor="middle" weight={750} color={i === 2 ? C.kernelHi : C.text} o={c.u}>
                  {c.title}
                </T>
                <T x={c.x} y={484} size={26} anchor="middle" color={C.muted} o={c.u}>
                  {c.cap}
                </T>
              </g>
            ) : null,
          )}
          {[240, 640, 1040].map((x, i) => (
            <rect key={i} x={x - 170} y={140 + 24 * (1 - smooth(seg(g('frames'), i * 0.2, i * 0.2 + 0.6)))} width={340} height={260} rx={22} fill="#111a2b" fillOpacity={0.6} stroke="#334155" strokeWidth={2.5} opacity={seg(g('frames'), i * 0.2, i * 0.2 + 0.6)} />
          ))}
          {/* chip 1: Goodhart — the proxy keeps rising, the true goal bends down */}
          {g('chip1') > 0.01 && (
            <g opacity={g('chip1')}>
              <line x1={100} y1={360} x2={380} y2={360} stroke="#475569" strokeWidth={2} />
              <path d={`M 100 350 L ${lerp(100, 370, g('goodhart'))} ${lerp(350, 180, g('goodhart'))}`} stroke="#94a3b8" strokeWidth={4} fill="none" />
              <path d="M 100 350 C 180 250, 240 220, 280 240 S 350 320, 370 340" stroke={C.judgeHi} strokeWidth={5} fill="none" strokeDasharray={420} strokeDashoffset={420 * (1 - g('goodhart'))} />
              <T x={240} y={186} size={24} anchor="middle" color={C.judgeHi} o={t > w(6, 'Goodhart’s') - 0.2 ? 1 : 0} weight={700}>
                Goodhart’s law
              </T>
            </g>
          )}
          {/* chip 2: a critic replays a recording */}
          {g('chip2') > 0.01 && (
            <g opacity={g('chip2')}>
              <rect x={500} y={240} width={280} height={60} rx={10} fill="#0b1220" stroke="#64748b" strokeWidth={2} />
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x={512 + i * 22} y={252} width={14} height={36} rx={3} fill={i / 12 < g('replay') ? C.kernel : '#334155'} />
              ))}
              <line x1={510 + 264 * g('replay')} x2={510 + 264 * g('replay')} y1={230} y2={310} stroke={C.passHi} strokeWidth={4} />
              <path d="M 620 330 L 620 370 L 652 350 Z" fill={C.passHi} opacity={0.9} />
            </g>
          )}
          {/* chip 3: the kernel on a flat line */}
          {g('chip3') > 0.01 && (
            <g opacity={g('chip3')}>
              <line x1={900} y1={360} x2={1180} y2={360} stroke={C.passHi} strokeWidth={8} strokeLinecap="round" />
              <Kernel uid={`${ID}-k6`} x={1040} y={330} s={0.6} lit={g('limit')} />
            </g>
          )}
          {g('limit') > 0.01 && (
            <g>
              <path d={`M 240 112 C 500 70, 780 70, ${lerp(240, 1030, g('limit'))} 112`} fill="none" stroke={C.passHi} strokeWidth={4} strokeLinecap="round" />
              {g('limit') > 0.95 && <path d="M 1016 98 L 1032 114 L 1012 122" fill="none" stroke={C.passHi} strokeWidth={4} strokeLinecap="round" />}
            </g>
          )}
        </g>
      )}

      {/* ================= line 7: the trusted core */}
      {g('core') > 0.01 && coreOut < 1 && (
        <g opacity={g('core') * (1 - coreOut)}>
          {g('trusted') > 0.01 && <Glow x={640} y={260} r={240} color={C.kernel} o={0.5 * g('trusted')} />}
          <rect
            x={470}
            y={90}
            width={340}
            height={330}
            rx={30}
            fill="none"
            stroke={C.kernelHi}
            strokeWidth={6}
            strokeDasharray={1340}
            strokeDashoffset={1340 * (1 - g('trusted'))}
          />
          <Kernel uid={`${ID}-k7`} x={g('thm') > 0 ? lerp(640, 600, smooth(g('thm'))) : 640} y={330} s={1.05} lit={0.4 + 0.2 * breathe} />
          <T x={640} y={460} size={36} anchor="middle" weight={800} color={C.kernelHi} o={g('trusted')}>
            trusted: the kernel
          </T>
          <g opacity={g('lines')}>
            <path d="M 830 110 L 846 110 L 846 400 L 830 400" fill="none" stroke="#cbd5e1" strokeWidth={3} />
            <T x={862} y={250} size={28} weight={700}>
              several hundred lines
            </T>
            <T x={862} y={286} size={26} color={C.muted} o={g('mm')}>
              even for Metamath
            </T>
          </g>
          {g('untr') > 0.01 && (
            <g opacity={g('untr')}>
              <Hand uid={`${ID}-h7`} x={300} y={190} s={0.9} grey={0.6} />
              <g opacity={0.5}>
                {[-1, 0, 1].map((k) => (
                  <line key={k} x1={170} y1={300} x2={290} y2={300 + k * 40} stroke="#94a3b8" strokeWidth={3} />
                ))}
                {[-1, 0, 1].map((k) => (
                  <circle key={k} cx={290} cy={300 + k * 40} r={6} fill="#94a3b8" />
                ))}
              </g>
              <Person x={220} y={360} s={0.6} color="#64748b" />
              <T x={240} y={500} size={30} anchor="middle" weight={700} color={C.muted}>
                untrusted
              </T>
            </g>
          )}
          {g('thm') > 0.01 && (
            <g opacity={g('thm')}>
              <Tile x={lerp(240, 700, smooth(g('thm')))} y={lerp(420, 384, smooth(g('thm')))} w={180} h={50} text="your theorem" size={22} ring={C.passHi} />
            </g>
          )}
        </g>
      )}

      {/* ================= line 8 texts and bubble */}
      {talk > 0.01 && talk < 1 && (
        <g transform={`translate(560 ${talkY})`} opacity={bump(talk) * 1.4}>
          <rect x={-90} y={-30} width={180} height={56} rx={26} fill="#f4f1ea" stroke={C.judgeHi} strokeWidth={3} />
          <text y={8} fontSize={24} textAnchor="middle" fill={C.ink} fontWeight={700}>
            trust me
          </text>
          {talkFlash > 0.01 && <Glow x={0} y={60} r={90} color={C.passHi} o={talkFlash} />}
        </g>
      )}
      {t > voice.at(8) - 0.2 && t < voice.at(9) + 1.2 && (
        <g opacity={(1 - shrink) * seg(talk, 0, 0.3)}>
          <T x={300} y={200} size={32} weight={750} color={C.passHi}>
            can’t be talked into a bad proof
          </T>
          <T x={300} y={244} size={30} weight={700} color={C.failHi} o={wrongU}>
            can still be wrong:
          </T>
          <T x={450} y={PB - 92} size={26} anchor="middle" color={C.failHi} weight={700} o={bugU}>
            its own bugs
          </T>
          <T x={800} y={PB - 96} size={26} anchor="middle" color={C.failHi} weight={700} o={thmU}>
            the wrong theorem
          </T>
        </g>
      )}

      {/* ================= line 9: the ladder */}
      {ladder > 0.01 && (
        <g>
          <rect x={LX - 4} y={lerp(560, 100, ladder)} width={8} height={460 * ladder} rx={4} fill="#94a3b8" />
          <rect x={LX + LW - 4} y={lerp(560, 100, ladder)} width={8} height={460 * ladder} rx={4} fill="#94a3b8" />
          {RUNG_Y.map((y, i) => (
            <rect key={i} x={LX} y={y - 3.5} width={LW} height={7} rx={3.5} fill="#64748b" opacity={seg(ladder, 0.2 + i * 0.18, 0.4 + i * 0.18)} />
          ))}
          {/* the chart's two lines become two rungs */}
          {rungs > 0.01 && (
            <g>
              <line
                x1={lerp(PL + 60, LX, rungs)}
                x2={lerp(PR - 60, LX + LW, rungs)}
                y1={lerp(vy(0.5), RUNG_Y[1], rungs)}
                y2={lerp(vy(0.5) - 120, RUNG_Y[1], rungs)}
                stroke={C.judge}
                strokeWidth={9}
                strokeLinecap="round"
                opacity={rungs}
              />
              <line x1={lerp(PL, LX, rungs)} x2={lerp(PR, LX + LW, rungs)} y1={lerp(PB + 100, RUNG_Y[3], rungs)} y2={lerp(PB + 100, RUNG_Y[3], rungs)} stroke={C.passHi} strokeWidth={9} strokeLinecap="round" opacity={rungs} />
              <Judge uid={`${ID}-j9`} x={LX + LW + 50} y={RUNG_Y[1] - 4} r={26} o={seg(rungs, 0.7, 1)} />
              <Kernel uid={`${ID}-k9`} x={LX + LW + 50} y={RUNG_Y[3] + 26} s={0.26} o={seg(rungs, 0.7, 1)} />
            </g>
          )}
          <T x={LX + LW / 2 + 30} y={80} size={30} anchor="middle" weight={750} color={C.text} o={g('next')}>
            next: a ladder of verifiers
          </T>
          {g('robot') > 0.01 && (
            <g transform={`translate(${LX + LW / 2} ${RUNG_Y[0] - 40}) scale(${popS(g('robot'))})`}>
              <Robot x={0} y={0} s={0.8} />
              <g transform={`translate(52 -30) rotate(${14 * Math.sin(life * 136 * 3)})`}>
                <circle r={20} fill={C.pass} opacity={0.9} />
                <Tick x={0} y={0} r={11} color="#fff" />
              </g>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
