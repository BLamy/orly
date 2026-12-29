// Mechanistic Interpretability, chapter 5: the chapter-4 circuit, switched off part by part. Head 1 off: 0 of 9.
// Head 2 off: 0 of 9. Every count here comes from running the hand-wired circuit with the part removed.
import type { ReactNode } from 'react';
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Cross,
  DIM,
  FCOL,
  GRIDLINE,
  H1,
  H2,
  H2_LIT,
  HeadLabel,
  L,
  LETTERS,
  LetterRow,
  ORANGE,
  PROBE,
  PredSlot,
  RIGHT,
  ROW,
  SOFT,
  TEAL,
  TOKS,
  TX,
  Tile,
  Txt,
  WRONG,
  arcPath,
  argmaxRow,
  bump,
  clamp01,
  h1Path,
  h2Path,
  lerp,
  mix,
  mono,
  runCircuit,
  smooth,
  stag,
  type RowLetter,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);

// the same hand-wired circuit, run three times
const FULL = runCircuit(false, false); // 9 of 9
const NO_PREV = runCircuit(true, false); // head 1's output set to zero
const NO_IND = runCircuit(false, true); // head 2's output set to zero
const TOT = FULL.tot;
const LET = (i: number) => LETTERS[TOKS[i]];
const TARGET = (q: number) => argmaxRow(FULL.A2[q]);
// with head 1 gone every note is zero, so head 2's scores are all equal and its softmax is flat
const SMEAR_Q = 10;
const SMEAR = NO_PREV.A2[SMEAR_Q].slice(0, SMEAR_Q + 1); // eleven equal weights
const SMEAR_W = SMEAR[0].toFixed(2); // "0.09"
// head 2 cannot change head 1's pattern: the weights are the same numbers, bit for bit
const IDENT = FULL.A1.every((row, i) => row.every((v, j) => v === NO_IND.A1[i][j]));
const GREY = '#5b6472';

// line 7: a head's output over many inputs (a diagram, no data)
const PLOT = { x0: 220, x1: 980, zero: 440, avg: 290, amp: 92 };
const wob = (x: number, ph: number) => 0.55 * Math.sin(7.1 * x + ph) + 0.3 * Math.sin(17.3 * x + 1.3 + 1.7 * ph) + 0.15 * Math.sin(31 * x + 2.1 - ph);
const plotPath = (yOf: (x: number) => number, u = 1) => {
  const n = 90;
  const pts: string[] = [];
  for (let k = 0; k <= n * u; k++) {
    const x = k / n;
    pts.push(`${k ? 'L' : 'M'} ${lerp(PLOT.x0, PLOT.x1, x).toFixed(1)} ${yOf(x).toFixed(1)}`);
  }
  return pts.join(' ');
};

// line 8: small pictures of chapters 1–4
const THUMB = { w: 240, h: 170, cy: 300, cx: [220, 500, 780, 1060] };
const CLOUD = (() => {
  const r = mulberry32(17);
  const g = gaussian(r);
  const pts: { x: number; y: number; c: string }[] = [];
  for (let i = 0; i < 44; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    pts.push({ x: side * 34 + g() * 15, y: -side * 18 + g() * 15, c: side < 0 ? ORANGE : TEAL });
  }
  return pts;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const pretty = c('pretty');
  const glass = c('glass');
  const cheap = c('cheap');
  const costly = c('costly');
  const l0Out = c('l0Out');
  const interv = c('interv');
  const scIn = c('scIn');
  const snip = c('snip');
  const ck1 = c('ck1');
  const ck2 = c('ck2');
  const ckOut = c('ckOut');
  const sb = c('sb');
  const sb1 = c('sb1');
  const sbRows = c('sbRows');
  const l1Out = c('l1Out');
  const hi2 = c('hi2');
  const off1 = c('off1');
  const lOff = c('lOff');
  const zz = c('zz');
  const blank = c('blank');
  const set1 = c('set1');
  const untouched = c('untouched');
  const v9 = c('v9', 1);
  const smear = c('smear');
  const flip = c('flip');
  const val2 = c('val2');
  const l2Out = c('l2Out');
  const wire = c('wire');
  const dep = c('dep');
  const snap = c('snap');
  const kill = c('kill');
  const small = c('small');
  const l3Out = c('l3Out');
  const predOut = c('predOut');
  const cntOp = c('cntOp', 1);
  const hi3 = c('hi3');
  const off2 = c('off2');
  const set2 = c('set2');
  const writes = c('writes');
  const overlay = c('overlay');
  const ident = c('ident');
  const empty = c('empty');
  const cnt2 = c('cnt2');
  const val3 = c('val3');
  const l4Out = c('l4Out');
  const circ = c('circ', 1);
  const grow = c('grow', 1);
  const wireOut = c('wireOut');
  const sk = c('sk');
  const ghost = c('ghost');
  const cutA = c('cutA');
  const backup = c('backup');
  const score = c('score', 1);
  const under = c('under');
  const group = c('group');
  const cutB = c('cutB');
  const full = c('full');
  const abl = c('abl');
  const l5Out = c('l5Out');
  const big = c('big');
  const allComp = c('allComp');
  const nec = c('nec');
  const dir = c('dir');
  const spec = c('spec');
  const proof = c('proof');
  const l6Out = c('l6Out');
  const plot = c('plot');
  const zeroU = c('zeroU');
  const notAvg = c('notAvg');
  const later = c('later');
  const meanT = c('meanT');
  const meanU = c('meanU');
  const varies = c('varies');
  const l7Out = c('l7Out');
  const th1 = c('th1');
  const th2 = c('th2');
  const th3 = c('th3');
  const th4 = c('th4');
  const thOut = c('thOut');
  const evid = c('evid');

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 · convincing is not the same as proven
  tl.tween(pretty, 1, { at: voice.on(0, 'looked convincing'), dur: 1.4, ease: ease.linear });
  tl.tween(glass, 1, { at: voice.on(0, 'Be suspicious'), dur: 0.6, ease: ease.enter });
  tl.tween(cheap, 1, { at: voice.on(0, 'cheap to admire'), dur: 0.6, ease: ease.enter });
  tl.tween(costly, 1, { at: voice.on(0, 'expensive'), dur: 0.6, ease: ease.enter });

  // 1 · intervention: reach in, delete, watch
  tl.tween(l0Out, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(interv, 1, { at: voice.on(1, 'intervention'), dur: 0.6, ease: ease.enter });
  tl.tween(scIn, 1, { at: voice.on(1, 'reach in'), dur: 0.9, ease: ease.move });
  tl.tween(snip, 1, { at: voice.on(1, 'delete the part'), dur: 0.5, ease: ease.pop });
  tl.tween(scIn, 0, { at: voice.on(1, 'watch'), dur: 0.8, ease: ease.move });
  tl.tween(ck1, 1, { at: voice.on(1, 'predicted behavior'), dur: 0.6, ease: ease.enter });
  tl.tween(ck2, 1, { at: voice.on(1, 'nothing else'), dur: 0.6, ease: ease.enter });
  tl.tween(ckOut, 1, { at: voice.on(1, 'break our own'), dur: 0.5, ease: ease.enter });
  tl.tween(sb, 1, { at: voice.on(1, 'break our own'), dur: 0.7, ease: ease.enter });
  tl.tween(sb1, 1, { at: voice.on(1, 'break our own') + 0.4, dur: 0.9, ease: ease.move });
  tl.tween(sbRows, 1, { at: voice.on(1, 'twice'), dur: 0.6, ease: ease.enter });

  // 2 · knockout one: head 1
  tl.tween(l1Out, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(hi2, 1, { at: voice.on(2, 'Knockout one'), dur: 0.6, ease: ease.enter });
  tl.tween(off1, 1, { at: voice.on(2, 'zero the output'), dur: 1.2, ease: ease.move });
  tl.tween(lOff, 1, { at: voice.on(2, 'zero the output'), dur: 0.8, ease: ease.enter });
  tl.tween(zz, 1, { at: voice.on(2, 'zero the output') + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(set1, 1, { at: voice.on(2, 'zero the output'), dur: 0.6, ease: ease.enter });
  tl.tween(untouched, 1, { at: voice.on(2, 'induction head is'), dur: 1.4, ease: ease.linear });
  tl.tween(zz, 0, { at: voice.on(2, 'gone blank'), dur: 0.7, ease: ease.enter });
  tl.tween(blank, 1, { at: voice.on(2, 'gone blank'), dur: 0.7, ease: ease.enter });
  tl.tween(v9, 0, { at: voice.on(2, 'there are no') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(smear, 1, { at: voice.on(2, 'no notes'), dur: 1.0, ease: ease.draw });
  const tZero = voice.after(2, 'from nine of nine to'); // the start of the last word, "zero"
  tl.tween(flip, TOT, { at: voice.on(2, 'collapses'), dur: tZero - voice.on(2, 'collapses'), ease: ease.linear });
  tl.tween(val2, 1, { at: tZero, dur: 0.5, ease: ease.pop });

  // 3 · the wire between the heads
  tl.tween(l2Out, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(smear, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(wire, 1, { at: voice.on(3, 'composition'), dur: 1.0, ease: ease.draw });
  tl.tween(dep, 1, { at: voice.on(3, 'head two depends'), dur: 0.6, ease: ease.enter });
  tl.tween(snap, 1, { at: voice.on(3, 'severing'), dur: 0.7, ease: ease.pop });
  tl.tween(kill, 1, { at: voice.on(3, 'kills'), dur: 1.0, ease: ease.linear });
  tl.tween(small, 1, { at: voice.on(3, 'kills') + 0.3, dur: 0.6, ease: ease.enter });

  // 4 · knockout two: head 2
  const t4 = voice.at(4);
  tl.tween(l3Out, 1, { at: t4, dur: 0.5, ease: ease.enter });
  tl.tween(predOut, 1, { at: t4, dur: 0.6, ease: ease.enter });
  tl.tween(cntOp, 0, { at: t4, dur: 0.6, ease: ease.enter });
  tl.tween(hi2, 0, { at: t4, dur: 0.5, ease: ease.enter });
  const tRestore = voice.on(4, 'restore head one');
  tl.tween(off1, 0, { at: tRestore, dur: 1.0, ease: ease.move });
  tl.tween(lOff, 0, { at: tRestore + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(blank, 0, { at: tRestore, dur: 0.6, ease: ease.enter });
  tl.tween(snap, 0, { at: tRestore, dur: 0.8, ease: ease.move });
  tl.tween(hi3, 1, { at: voice.on(4, 'zero the induction'), dur: 0.6, ease: ease.enter });
  tl.tween(off2, 1, { at: voice.on(4, 'zero the induction'), dur: 1.0, ease: ease.move });
  tl.tween(set2, 1, { at: voice.on(4, 'zero the induction'), dur: 0.6, ease: ease.enter });
  tl.tween(writes, 1, { at: voice.on(4, 'writes its notes'), dur: 1.6, ease: ease.linear });
  tl.tween(overlay, 1, { at: voice.on(4, 'bit for bit'), dur: 1.0, ease: ease.move });
  tl.tween(ident, 1, { at: voice.on(4, 'identical'), dur: 0.6, ease: ease.enter });
  tl.tween(empty, 1, { at: voice.on(4, 'nobody reads'), dur: 0.7, ease: ease.enter });
  tl.tween(cnt2, 1, { at: voice.on(4, 'Zero of nine'), dur: 0.5, ease: ease.pop });
  tl.tween(val3, 1, { at: voice.on(4, 'Zero of nine'), dur: 0.5, ease: ease.pop });

  // 5 · backups (a sketch)
  const t5 = voice.at(5);
  tl.tween(l4Out, 1, { at: t5 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(circ, 0, { at: t5 - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(wireOut, 1, { at: t5 - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(hi3, 0, { at: t5 - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(sk, 1, { at: t5 + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(5, 'another head'), dur: 0.6, ease: ease.enter });
  tl.tween(cutA, 1, { at: voice.on(5, 'removed'), dur: 0.5, ease: ease.pop });
  tl.tween(backup, 1, { at: voice.on(5, 'removed') + 0.3, dur: 0.8, ease: ease.draw });
  tl.tween(score, 0.85, { at: voice.on(5, 'removed') + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(under, 1, { at: voice.on(5, 'understate'), dur: 0.6, ease: ease.enter });
  tl.tween(group, 1, { at: voice.on(5, 'Ablate'), dur: 0.8, ease: ease.draw });
  tl.tween(abl, 1, { at: voice.on(5, 'Ablate'), dur: 0.6, ease: ease.enter });
  tl.tween(under, 0, { at: voice.on(5, 'Ablate'), dur: 0.4, ease: ease.enter });
  tl.tween(cutB, 1, { at: voice.on(5, 'together'), dur: 0.5, ease: ease.pop });
  tl.tween(backup, 0, { at: voice.on(5, 'together') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(score, 0, { at: voice.on(5, 'backups show'), dur: 0.8, ease: ease.move });
  tl.tween(full, 1, { at: voice.on(5, 'show up'), dur: 0.6, ease: ease.enter });

  // 6 · the scoreboard
  const t6 = voice.at(6);
  tl.tween(l5Out, 1, { at: t6 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(big, 1, { at: t6, dur: 1.0, ease: ease.move });
  tl.tween(allComp, 1, { at: voice.on(6, 'all computed'), dur: 0.6, ease: ease.enter });
  tl.tween(nec, 1, { at: voice.on(6, 'Necessity'), dur: 1.2, ease: ease.linear });
  tl.tween(dir, 1, { at: voice.on(6, 'direction'), dur: 0.6, ease: ease.enter });
  tl.tween(spec, 1, { at: voice.on(6, 'specificity'), dur: 0.6, ease: ease.enter });
  tl.tween(proof, 1, { at: voice.on(6, 'what proof'), dur: 0.6, ease: ease.enter });

  // 7 · zero is not the average
  const t7 = voice.at(7);
  tl.tween(l6Out, 1, { at: t7, dur: 0.5, ease: ease.enter });
  tl.tween(big, 0, { at: t7, dur: 1.0, ease: ease.move });
  tl.tween(plot, 1, { at: t7, dur: 0.9, ease: ease.draw });
  tl.tween(zeroU, 1, { at: voice.on(7, 'arbitrary'), dur: 0.9, ease: ease.move });
  tl.tween(notAvg, 1, { at: voice.on(7, 'arbitrary value') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(later, 1, { at: voice.on(7, 'later parts'), dur: 0.7, ease: ease.enter });
  tl.tween(meanT, 1, { at: voice.on(7, 'mean ablation'), dur: 0.6, ease: ease.enter });
  tl.tween(notAvg, 0, { at: voice.on(7, 'replace'), dur: 0.4, ease: ease.enter });
  tl.tween(meanU, 1, { at: voice.on(7, 'replace'), dur: 1.1, ease: ease.move });
  tl.tween(varies, 1, { at: voice.on(7, 'removing only'), dur: 0.6, ease: ease.enter });

  // 8 · the tour, then the last picture
  const t8 = voice.at(8);
  tl.tween(l7Out, 1, { at: t8, dur: 0.5, ease: ease.enter });
  tl.tween(grow, 0, { at: t8, dur: 0.05, ease: ease.linear });
  tl.tween(th1, 1, { at: voice.on(8, 'features are'), dur: 0.7, ease: ease.enter });
  tl.tween(th2, 1, { at: voice.on(8, 'superposition'), dur: 0.7, ease: ease.enter });
  tl.tween(th3, 1, { at: voice.on(8, 'sparse autoencoders'), dur: 0.7, ease: ease.enter });
  tl.tween(th4, 1, { at: voice.on(8, 'circuits compose'), dur: 0.7, ease: ease.enter });
  tl.tween(circ, 1, { at: voice.on(8, 'circuits compose'), dur: 0.7, ease: ease.enter });
  tl.tween(thOut, 1, { at: voice.on(8, 'ablation'), dur: 0.6, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(8, 'ablation'), dur: 1.4, ease: ease.move });
  tl.tween(evid, 1, { at: voice.on(8, 'earns'), dur: 0.7, ease: ease.enter });

  return {
    tl, life, pretty, glass, cheap, costly, l0Out, interv, scIn, snip, ck1, ck2, ckOut, sb, sb1, sbRows, l1Out, hi2,
    off1, lOff, zz, blank, set1, untouched, v9, smear, flip, val2, l2Out, wire, dep, snap, kill, small, l3Out, predOut,
    cntOp, hi3, off2, set2, writes, overlay, ident, empty, cnt2, val3, l4Out, circ, grow, wireOut, sk, ghost, cutA,
    backup, score, under, group, cutB, full, abl, l5Out, big, allComp, nec, dir, spec, proof, l6Out, plot, zeroU,
    notAvg, later, meanT, meanU, varies, l7Out, th1, th2, th3, th4, thOut, evid,
  };
}
const scene = buildScene();

/** little lights travelling along a path */
function Flow({ d, color, life, speed = 40, opacity = 1, w = 4 }: { d: string; color: string; life: number; speed?: number; opacity?: number; w?: number }) {
  if (opacity <= 0.001) return null;
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray="2 34" strokeDashoffset={-life * speed} opacity={opacity} />;
}

function Scissors({ x, y, open, opacity }: { x: number; y: number; open: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const blade = (a: number) => (
    <g transform={`rotate(${a})`}>
      <line x1={0} y1={0} x2={-54} y2={0} stroke="#e6edf6" strokeWidth={6} strokeLinecap="round" />
      <line x1={0} y1={0} x2={20} y2={0} stroke="#e6edf6" strokeWidth={5} strokeLinecap="round" />
      <circle cx={31} cy={0} r={11} fill="none" stroke="#e6edf6" strokeWidth={5} />
    </g>
  );
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(-30)`}>
      {blade(open * 16)}
      {blade(-open * 16)}
      <circle cx={0} cy={0} r={4} fill="#0b1020" />
    </g>
  );
}

function CheckBox({ x, y, text, opacity }: { x: number; y: number; text: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - 22} width={26} height={26} rx={5} fill="none" stroke={SOFT} strokeWidth={2.5} />
      <Txt x={x + 40} y={y} size={28} color={SOFT}>{text}</Txt>
    </g>
  );
}

/** the scoreboard: a strip of three cells under the circuit, or (big = 1) three large rows in the middle */
function Scoreboard({ s, rowsIn, big, fill1, val2, val3, hi2, hi3, nec, op }: { s: number; rowsIn: number; big: number; fill1: number; val2: number; val3: number; hi2: number; hi3: number; nec: number; op: number }) {
  if (op * s <= 0.001) return null;
  const k = smooth(big);
  const rows = [
    { name: 'full circuit', fill: fill1, val: fill1 >= 1 ? `${FULL.ok} / ${TOT}` : '', good: true, show: 1, hi: 0 },
    { name: 'head 1 off', fill: 0, val: `${NO_PREV.ok} / ${TOT}`, good: false, show: val2, hi: hi2 },
    { name: 'head 2 off', fill: 0, val: `${NO_IND.ok} / ${TOT}`, good: false, show: val3, hi: hi3 },
  ];
  return (
    <g opacity={op * s}>
      {rows.map((r, i) => {
        const cellX = 200 + i * 350;
        const rowY = 210 + i * 115;
        const lx = lerp(cellX, 230, k);
        const ly = lerp(528, rowY + 12, k);
        const bx = lerp(cellX, 500, k);
        const by = lerp(542, rowY - 22, k);
        const bw = lerp(200, 380, k);
        const bh = lerp(22, 44, k);
        const vx = lerp(cellX + 216, 920, k);
        const vy = lerp(564, rowY + 26, k);
        const vs = lerp(26, 72, k) * (1 + 0.12 * bump(nec) * (r.good ? 0 : 1));
        const col = r.good ? RIGHT : WRONG;
        const glow = r.good ? 0 : nec;
        return (
          <g key={r.name} opacity={i === 0 ? 1 : rowsIn}>
            {r.hi > 0.001 && <rect x={lerp(cellX - 14, 210, k)} y={lerp(500, rowY - 46, k)} width={lerp(330, 860, k)} height={lerp(80, 92, k)} rx={12} fill="none" stroke="#e6edf6" strokeWidth={2} opacity={r.hi * 0.8} />}
            {glow > 0.001 && <rect x={bx - 8} y={by - 8} width={bw + 16} height={bh + 16} rx={10} fill={WRONG} opacity={0.18 * glow} />}
            <Txt x={lx} y={ly} size={lerp(22, 34, k)} color={SOFT} weight={600}>{r.name}</Txt>
            <rect x={bx} y={by} width={bw} height={bh} rx={bh / 2} fill="#1b2430" stroke={r.show > 0.5 && !r.good ? WRONG : '#3d4a5a'} strokeWidth={2} />
            {r.fill > 0.001 && <rect x={bx} y={by} width={bw * r.fill} height={bh} rx={bh / 2} fill={col} />}
            <g opacity={r.good ? (r.fill >= 1 ? 1 : 0) : r.show}>
              <Txt x={vx} y={vy} size={vs} color={col} weight={700} family={mono}>{r.val}</Txt>
            </g>
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof typeof scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const pretty = g('pretty');
  const glass = g('glass');
  const cheap = g('cheap');
  const costly = g('costly');
  const l0Out = g('l0Out');
  const interv = g('interv');
  const scIn = g('scIn');
  const snip = g('snip');
  const ck1 = g('ck1');
  const ck2 = g('ck2');
  const ckOut = g('ckOut');
  const sb = g('sb');
  const sb1 = g('sb1');
  const sbRows = g('sbRows');
  const l1Out = g('l1Out');
  const hi2 = g('hi2');
  const off1 = g('off1');
  const lOff = g('lOff');
  const zz = g('zz');
  const blank = g('blank');
  const set1 = g('set1');
  const untouched = g('untouched');
  const v9 = g('v9');
  const smear = g('smear');
  const flip = g('flip');
  const val2 = g('val2');
  const l2Out = g('l2Out');
  const wire = g('wire');
  const dep = g('dep');
  const snap = g('snap');
  const kill = g('kill');
  const small = g('small');
  const l3Out = g('l3Out');
  const predOut = g('predOut');
  const cntOp = g('cntOp');
  const hi3 = g('hi3');
  const off2 = g('off2');
  const set2 = g('set2');
  const writes = g('writes');
  const overlay = g('overlay');
  const ident = g('ident');
  const empty = g('empty');
  const cnt2 = g('cnt2');
  const val3 = g('val3');
  const l4Out = g('l4Out');
  const circ = g('circ');
  const grow = g('grow');
  const wireOut = g('wireOut');
  const sk = g('sk');
  const ghost = g('ghost');
  const cutA = g('cutA');
  const backup = g('backup');
  const score = g('score');
  const under = g('under');
  const group = g('group');
  const cutB = g('cutB');
  const full = g('full');
  const abl = g('abl');
  const l5Out = g('l5Out');
  const big = g('big');
  const allComp = g('allComp');
  const nec = g('nec');
  const dir = g('dir');
  const spec = g('spec');
  const proof = g('proof');
  const l6Out = g('l6Out');
  const plot = g('plot');
  const zeroU = g('zeroU');
  const notAvg = g('notAvg');
  const later = g('later');
  const meanT = g('meanT');
  const meanU = g('meanU');
  const varies = g('varies');
  const l7Out = g('l7Out');
  const th1 = g('th1');
  const th2 = g('th2');
  const th3 = g('th3');
  const th4 = g('th4');
  const thOut = g('thOut');
  const evid = g('evid');

  const ty = ROW.ty;
  const half = ROW.tile / 2;

  // the circuit sits full size, or as the fourth small picture in line 8
  const gk = smooth(grow);
  const sc = lerp(0.19, 1, gk);
  const cx = lerp(THUMB.cx[3], 640, gk);
  const cy = lerp(THUMB.cy - 6, 290, gk);
  const groupT = `translate(${cx - 640 * sc} ${cy - 290 * sc}) scale(${sc})`;
  const txtU = clamp01((sc - 0.8) / 0.2); // words only once they are big enough to read

  const prettyGlow = bump(pretty);
  const arcCol = mix(H1, GREY, off1);
  const body: ReactNode[] = [];

  // bands
  body.push(
    <g key="bands">
      <rect x={TX(0) - 30} y={ty + half + 6} width={TX(19) - TX(0) + 60} height={ROW.noteY + 22 - (ty + half + 6)} rx={14} fill={mix(H1, GREY, off1)} opacity={0.08 + 0.08 * bump(writes) + 0.06 * prettyGlow} />
      <rect x={TX(0) - 30} y={112} width={TX(19) - TX(0) + 60} height={ROW.arc2Y - 112 + 4} rx={14} fill={mix(H2, GREY, off2)} opacity={0.07 + 0.1 * bump(untouched) + 0.06 * prettyGlow} />
    </g>,
  );

  // head 1: arcs (grey and still when it is switched off)
  for (let i = 1; i < L; i++) {
    const w = FULL.A1[i][i - 1];
    body.push(<path key={`a1${i}`} d={h1Path(i)} fill="none" stroke={arcCol} strokeWidth={2 + 2.5 * w} opacity={0.9} strokeLinecap="round" />);
    body.push(<Flow key={`a1f${i}`} d={h1Path(i)} color="#fff1d6" life={life} speed={22} w={3.5} opacity={1 - off1} />);
  }
  // line 4: the full circuit's head-1 arcs laid over the knocked-out run's
  if (overlay > 0 && l4Out < 1) {
    const dy = (1 - smooth(overlay)) * -34;
    body.push(
      <g key="over" transform={`translate(0 ${dy})`} opacity={(1 - l4Out) * (0.4 + 0.6 * clamp01(overlay * 2))}>
        {Array.from({ length: L - 1 }, (_, k) => (
          <path key={k} d={h1Path(k + 1)} fill="none" stroke="#ffffff" strokeWidth={2} strokeDasharray="5 5" strokeLinecap="round" />
        ))}
      </g>,
    );
  }
  // notes: the letter, then 0, then nothing
  const noteRow: RowLetter[] = [];
  const zeroRow: RowLetter[] = [];
  for (let i = 1; i < L; i++) {
    const x = TX(i);
    const scan = writes > 0 && writes < 1 ? bump(clamp01((writes * 22 - i) * 0.6)) : 0;
    body.push(
      <rect key={`n${i}`} x={x - 19} y={ROW.noteY - 16} width={38} height={32} rx={8} fill={mix('#3a2a12', '#7a5410', scan)} fillOpacity={1 - 0.85 * blank} stroke={mix(H1, GREY, off1)} strokeWidth={1.4} strokeDasharray={blank > 0.5 ? '4 4' : undefined} />,
    );
    noteRow.push({ x, y: ROW.noteY + 8, letter: LET(i - 1), color: '#ffe2ad', alpha: 1 - lOff });
    zeroRow.push({ x, y: ROW.noteY + 8, letter: '0', color: '#c3cad3', alpha: zz });
  }
  body.push(<LetterRow key="noteRow" items={noteRow} size={22} opacity={txtU} />);
  body.push(<LetterRow key="zeroRow" items={zeroRow} size={22} opacity={txtU} />);

  // tiles
  const tileRow: RowLetter[] = [];
  for (let i = 0; i < L; i++) {
    const isQ = smear > 0 && i === SMEAR_Q;
    body.push(<Tile key={`t${i}`} x={TX(i)} y={ty} s={ROW.tile} letter="" stroke={isQ ? H2_LIT : '#4a5869'} glow={isQ ? H2 : undefined} />);
    tileRow.push({ x: TX(i), y: ty + ROW.tile * 0.22, letter: LET(i), color: '#ffffff', alpha: 1 });
  }
  body.push(<LetterRow key="tileRow" items={tileRow} size={ROW.tile * 0.6} opacity={txtU} />);

  // head 2: the nine copy arcs of the full circuit
  if (v9 > 0)
    for (let p = 10; p <= 18; p++) {
      const d = h2Path(p, TARGET(p));
      body.push(<path key={`v${p}`} d={d} fill="none" stroke={H2_LIT} strokeWidth={3 + 2 * prettyGlow} opacity={0.75 * v9} strokeLinecap="round" />);
      body.push(<Flow key={`vf${p}`} d={d} color="#ffffff" life={life} speed={60} w={4} opacity={0.9 * v9} />);
    }
  // line 2: with no notes, head 2's attention from position 10 is spread flat over all eleven tiles
  if (smear > 0) {
    SMEAR.forEach((w, j) => {
      const u = stag(smear, j, SMEAR.length, 3);
      if (u <= 0) return;
      const d = j === SMEAR_Q ? arcPath(TX(j) - 14, TX(j) + 14, ROW.arc2Y, 22) : h2Path(SMEAR_Q, j);
      body.push(<path key={`sm${j}`} d={d} fill="none" stroke={H2_LIT} strokeWidth={1.5 + 6 * w} strokeDasharray={`${u * 900} 900`} opacity={0.75 * clamp01(smear * 3)} strokeLinecap="round" />);
    });
  }

  // predictions: the full circuit's nine, turning into what the knocked-out circuit says
  const predRow: RowLetter[] = [];
  let greenN = 0;
  if (predOut < 1)
    for (let p = 10; p <= 18; p++) {
      const flipped = flip > p - 10 + 0.5;
      const pulse = flipped ? 0.5 * bump(clamp01(kill * 1.4 - (p - 10) * 0.05)) : 0;
      if (!flipped) greenN++;
      body.push(<PredSlot key={`p${p}`} pos={p + 1} letter="" state={flipped ? 'wrong' : 'right'} opacity={1 - predOut} />);
      if (pulse > 0.01) body.push(<rect key={`pp${p}`} x={TX(p + 1) - half - 6} y={ROW.predY - half - 6} width={ROW.tile + 12} height={ROW.tile + 12} rx={12} fill={WRONG} opacity={pulse * 0.4 * (1 - predOut)} />);
      const letter = flipped ? (NO_PREV.pred[p] >= 0 ? LETTERS[NO_PREV.pred[p]] : '') : LETTERS[FULL.pred[p]];
      predRow.push({ x: TX(p + 1), y: ROW.predY + ROW.tile * 0.22, letter, color: flipped ? WRONG : RIGHT, alpha: 1 - predOut });
    }
  body.push(<LetterRow key="predRow" items={predRow} size={ROW.tile * 0.6} opacity={txtU} />);
  // with head 2 off there is no prediction at all: empty slots
  if (empty > 0) for (let p = 10; p <= 18; p++) body.push(<PredSlot key={`e${p}`} pos={p + 1} letter="" state="open" opacity={empty * (0.75 + 0.25 * Math.sin(life * 2.4 + p))} />);

  // the wire: head 2 reads head 1 (lines 3–4)
  if (wire > 0 && wireOut < 1) {
    const x = 100;
    const yA = 376;
    const yB = 234;
    const mid = (yA + yB) / 2;
    const gap = 16 * smooth(snap);
    const len = (yA - yB) * wire;
    const sparkU = snap > 0 && snap < 1 ? snap : 0;
    body.push(
      <g key="wire" opacity={1 - wireOut}>
        <line x1={x} y1={yA} x2={x} y2={Math.max(mid + gap, yA - len)} stroke="#e6edf6" strokeWidth={4} strokeLinecap="round" />
        {yA - len < mid - gap && <line x1={x} y1={mid - gap} x2={x} y2={yA - len} stroke="#e6edf6" strokeWidth={4} strokeLinecap="round" />}
        {wire >= 1 && <path d={`M ${x - 9} ${yB + 12} L ${x} ${yB} L ${x + 9} ${yB + 12}`} fill="none" stroke="#e6edf6" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />}
        {wire >= 1 && snap < 0.5 && <Flow d={`M ${x} ${yA} L ${x} ${yB}`} color={H1} life={life} speed={30} w={5} opacity={1 - snap * 2} />}
        {sparkU > 0 &&
          Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            const r0 = 6 + 26 * sparkU;
            const r1 = r0 + 14;
            return <line key={k} x1={x + Math.cos(a) * r0} y1={mid + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={mid + Math.sin(a) * r1} stroke="#fde68a" strokeWidth={3} strokeLinecap="round" opacity={1 - sparkU} />;
          })}
      </g>,
    );
  }

  // line 0: the magnifying glass over the pretty arcs
  const glassOn = glass * (1 - l0Out);
  if (glassOn > 0) {
    const gx = 720 + 300 * Math.sin(life * 0.7);
    const gy = 182 + 16 * Math.sin(life * 1.3);
    body.push(
      <g key="glass" opacity={glassOn}>
        <circle cx={gx} cy={gy} r={48} fill="#ffffff" fillOpacity={0.06} stroke="#e6edf6" strokeWidth={5} />
        <line x1={gx + 34} y1={gy + 34} x2={gx + 70} y2={gy + 70} stroke="#e6edf6" strokeWidth={9} strokeLinecap="round" />
        <text x={gx} y={gy + 16} textAnchor="middle" fontSize={46} fontWeight={800} fill="#ffffff" fontFamily="inherit" opacity={txtU}>
          ?
        </text>
      </g>,
    );
  }
  // line 1: scissors reach in and snip the amber band
  if (scIn > 0) {
    const u = smooth(scIn);
    const px = lerp(1150, 555, u);
    const py = lerp(40, 386, u);
    body.push(<Scissors key="sc" x={px} y={py} open={snip >= 1 && scIn < 1 ? 0 : 1 - bump(snip) * 0.9} opacity={clamp01(scIn * 2)} />);
  }

  const counterN = flip > 0 ? greenN : TOT;
  const circOp = circ;

  return (
    <g>
      <g transform={groupT} opacity={circOp}>
        {body}
        <g opacity={txtU}>
          <HeadLabel y={188} name="head 2" sub="induction" color={mix(H2_LIT, '#8b94a0', off2)} crossed={off2} />
          <HeadLabel y={418} name="head 1" sub="previous token" color={mix(H1, '#8b94a0', off1)} crossed={off1} />
          {/* the count */}
          <g opacity={cntOp}>
            <Txt x={1240} y={84} size={52} anchor="end" weight={700} family={mono} color={counterN === TOT ? RIGHT : counterN === 0 ? WRONG : '#e6edf6'}>
              {`${counterN} / ${TOT}`}
            </Txt>
          </g>
          <g opacity={cnt2 * (1 - cntOp)}>
            <Txt x={1240} y={84} size={52} anchor="end" weight={700} family={mono} color={WRONG}>{`${NO_IND.ok} / ${TOT}`}</Txt>
          </g>
          <g opacity={smear}>
            <Txt x={1240} y={124} size={22} anchor="end" color={H2_LIT} weight={600}>{`head 2: ${SMEAR_W} on each of ${SMEAR.length} tiles`}</Txt>
          </g>
        </g>
      </g>

      {/* the top strip, one thought at a time */}
      <g opacity={1 - l0Out}>
        <Txt x={200} y={548} size={30} color={SOFT} opacity={cheap}>looking: cheap</Txt>
        <Txt x={1240} y={548} size={30} anchor="end" color="#fde68a" opacity={costly}>proving it causes the behavior: costly</Txt>
      </g>
      <g opacity={1 - l1Out}>
        <Txt x={200} y={84} size={28} opacity={interv}>intervention: delete a part, watch</Txt>
      </g>
      <g opacity={1 - ckOut}>
        <CheckBox x={200} y={552} text="predicted behavior dies?" opacity={ck1} />
        <CheckBox x={760} y={552} text="nothing else breaks?" opacity={ck2} />
      </g>
      <g opacity={1 - l2Out}>
        <Txt x={200} y={84} size={28} color={H1} opacity={set1}>head 1 output set to 0</Txt>
      </g>
      <g opacity={1 - l3Out}>
        <Txt x={200} y={84} size={28} opacity={dep}>head 2 depends on head 1</Txt>
        <Txt x={200} y={118} size={22} color={DIM} weight={500} opacity={small}>shown in this small circuit</Txt>
      </g>
      <g opacity={1 - l4Out}>
        <Txt x={200} y={84} size={28} color={H2_LIT} opacity={set2}>head 2 output set to 0</Txt>
        <Txt x={200} y={118} size={24} color={H1} weight={600} opacity={ident}>{`head 1 pattern: ${IDENT ? 'identical' : 'changed'}`}</Txt>
      </g>

      {/* line 5: backups (a sketch) */}
      {sk > 0 && l5Out < 1 && (
        <g opacity={sk * (1 - l5Out)}>
          <Txt x={200} y={84} size={26} color={SOFT}>a sketch: our circuit has no backup</Txt>
          <Txt x={200} y={118} size={22} color={DIM} weight={500} opacity={abl}>ablate = knock out a part</Txt>
          {/* head 2 */}
          <rect x={300} y={190} width={220} height={70} rx={14} fill={H2} fillOpacity={0.25 * (1 - 0.6 * cutA)} stroke={H2_LIT} strokeWidth={2.5} />
          <Txt x={410} y={235} size={30} anchor="middle" color={mix(H2_LIT, '#8b94a0', cutA)} weight={700}>head 2</Txt>
          <path d="M 520 225 C 620 225, 650 270, 740 270" fill="none" stroke={H2_LIT} strokeWidth={4} opacity={1 - cutA} />
          <Cross x={264} y={225} s={1.8} opacity={cutA} />
          {/* the backup */}
          <g opacity={ghost * (0.4 + 0.6 * Math.max(backup, cutB))}>
            <rect x={300} y={320} width={220} height={70} rx={14} fill={H2} fillOpacity={0.12 + 0.2 * backup} stroke={H2_LIT} strokeWidth={2.5} strokeDasharray="8 6" />
            <Txt x={410} y={365} size={30} anchor="middle" color={H2_LIT} weight={700}>backup</Txt>
          </g>
          <path d="M 520 355 C 620 355, 650 270, 740 270" fill="none" stroke={H2_LIT} strokeWidth={4} strokeDasharray={`${backup * 300} 300`} opacity={backup} />
          {backup >= 1 && <Flow d="M 520 355 C 620 355, 650 270, 740 270" color="#ffffff" life={life} speed={60} w={5} />}
          {cutA < 0.5 && <Flow d="M 520 225 C 620 225, 650 270, 740 270" color="#ffffff" life={life} speed={60} w={5} opacity={1 - cutA * 2} />}
          <Cross x={264} y={355} s={1.8} opacity={cutB} />
          {/* the group */}
          {group > 0 && <rect x={236} y={170} width={306} height={240} rx={18} fill="none" stroke="#e6edf6" strokeWidth={2.5} strokeDasharray={`${group * 1100} 1100`} />}
          <Txt x={410} y={452} size={26} anchor="middle" color={SOFT} opacity={abl}>ablate the group, not one head</Txt>
          {/* the score */}
          <Txt x={760} y={232} size={28} color={SOFT} weight={600}>copying</Txt>
          <rect x={760} y={250} width={360} height={40} rx={20} fill="#1b2430" stroke="#3d4a5a" strokeWidth={2} />
          {score > 0.001 && <rect x={760} y={250} width={360 * score} height={40} rx={20} fill={mix(RIGHT, '#f6ad55', clamp01((1 - score) * 6))} />}
          <Txt x={1120} y={336} size={26} anchor="end" color="#f6ad55" opacity={under}>drop looks small</Txt>
          <Txt x={1120} y={336} size={26} anchor="end" color={WRONG} opacity={full}>the full drop shows</Txt>
        </g>
      )}

      {/* line 6: scoreboard texts */}
      <g opacity={1 - l6Out}>
        <Txt x={200} y={84} size={28} opacity={allComp * (1 - dir)}>all computed, this circuit</Txt>
        <Txt x={200} y={84} size={28} opacity={dir}>direction: head 2 reads head 1</Txt>
        <Txt x={200} y={118} size={24} color={H1} weight={600} opacity={spec}>{`head 1 pattern with head 2 off: ${IDENT ? 'identical' : 'changed'}`}</Txt>
        <Txt x={640} y={548} size={32} anchor="middle" color="#fde68a" weight={700} opacity={proof}>what proof looks like here: remove, collapse, survive</Txt>
      </g>

      {/* line 7: zero versus the average (a diagram) */}
      {plot > 0 && l7Out < 1 && (
        <g opacity={1 - l7Out}>
          <Txt x={200} y={84} size={28} opacity={1 - meanT}>a head&apos;s output over many inputs</Txt>
          <Txt x={200} y={84} size={28} color={RIGHT} opacity={meanT}>mean ablation: swap in the average</Txt>
          <line x1={PLOT.x0} y1={PLOT.zero} x2={PLOT.x1} y2={PLOT.zero} stroke="#56667c" strokeWidth={2} />
          <Txt x={PLOT.x0 - 14} y={PLOT.zero + 8} size={26} anchor="end" color={SOFT}>0</Txt>
          <line x1={PLOT.x0} y1={PLOT.avg} x2={PLOT.x1} y2={PLOT.avg} stroke={GRIDLINE} strokeWidth={2} strokeDasharray="8 7" opacity={plot} />
          <Txt x={PLOT.x0 - 14} y={PLOT.avg + 8} size={24} anchor="end" color={DIM} weight={500} opacity={plot}>average</Txt>
          {/* what varies: the wobble, faint once it has been replaced */}
          {zeroU > 0 && <path d={plotPath((x) => PLOT.avg - PLOT.amp * wob(x, life * 0.8))} fill="none" stroke={SOFT} strokeWidth={2} opacity={0.28 * (1 - smooth(varies) * 0.8)} />}
          <path
            d={plotPath((x) => {
              const w = PLOT.avg - PLOT.amp * wob(x, life * 0.8);
              const z = lerp(w, PLOT.zero, smooth(zeroU));
              return lerp(z, PLOT.avg, smooth(meanU));
            }, plot)}
            fill="none"
            stroke={mix(mix('#e6edf6', WRONG, zeroU), RIGHT, meanU)}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <Txt x={PLOT.x1} y={PLOT.zero + 40} size={26} anchor="end" color={WRONG} opacity={notAvg}>zero is not the average</Txt>
          {/* the later part that reads this output */}
          <g opacity={later}>
            <rect x={1050} y={PLOT.avg - 36} width={170} height={72} rx={14} fill="#1b2430" stroke={SOFT} strokeWidth={2} />
            <Txt x={1135} y={PLOT.avg + 9} size={26} anchor="middle" color={SOFT} weight={600}>later part</Txt>
            <path d={`M ${PLOT.x1 + 8} ${lerp(lerp(PLOT.avg, PLOT.zero, zeroU), PLOT.avg, meanU)} L 1042 ${PLOT.avg}`} fill="none" stroke={mix(WRONG, RIGHT, meanU)} strokeWidth={4} strokeLinecap="round" />
            <Flow d={`M ${PLOT.x1 + 8} ${lerp(lerp(PLOT.avg, PLOT.zero, zeroU), PLOT.avg, meanU)} L 1042 ${PLOT.avg}`} color="#ffffff" life={life} speed={40} w={5} />
          </g>
          <Txt x={600} y={PLOT.avg - 40} size={28} anchor="middle" color={RIGHT} opacity={varies}>only what varies is removed</Txt>
        </g>
      )}

      {/* line 8: chapters 1–4 in small */}
      {th1 > 0 && (
        <g>
          <Thumb i={0} u={th1} out={thOut} label="directions">
            {CLOUD.map((p, k) => (
              <circle key={k} cx={p.x} cy={p.y} r={4} fill={p.c} />
            ))}
            <line x1={-62} y1={32} x2={62} y2={-32} stroke={PROBE} strokeWidth={4} strokeLinecap="round" />
          </Thumb>
          <Thumb i={1} u={th2} out={thOut} label="superposition">
            <polygon points={Array.from({ length: 5 }, (_, k) => `${Math.cos((-90 + 72 * k) * (Math.PI / 180)) * 60},${Math.sin((-90 + 72 * k) * (Math.PI / 180)) * 60}`).join(' ')} fill="none" stroke={GRIDLINE} strokeWidth={2} />
            {FCOL.map((col, k) => {
              const a = (-90 + 72 * k) * (Math.PI / 180);
              return <line key={k} x1={0} y1={0} x2={Math.cos(a) * 60} y2={Math.sin(a) * 60} stroke={col} strokeWidth={5} strokeLinecap="round" />;
            })}
          </Thumb>
          <Thumb i={2} u={th3} out={thOut} label="sparse autoencoders">
            {[12, 48, 84, 120, 156].map((d, k) => {
              const a = d * (Math.PI / 180);
              const sgn = k % 2 ? -1 : 1;
              return (
                <g key={k}>
                  <line x1={-Math.cos(a) * 70} y1={-Math.sin(a) * 70} x2={Math.cos(a) * 70} y2={Math.sin(a) * 70} stroke="#8b94a0" strokeWidth={1.6} strokeDasharray="5 5" />
                  <line x1={0} y1={0} x2={sgn * Math.cos(a) * 56} y2={sgn * Math.sin(a) * 56} stroke={RIGHT} strokeWidth={4} strokeLinecap="round" />
                </g>
              );
            })}
          </Thumb>
          <Thumb i={3} u={th4} out={0} label="circuits" frameOut={thOut} />
        </g>
      )}
      <Txt x={200} y={84} size={36} weight={700} color="#fde68a" opacity={evid}>evidence by removal</Txt>

      {/* the scoreboard (always last, on top) */}
      <Scoreboard s={sb} rowsIn={sbRows} big={big} fill1={sb1} val2={val2} val3={val3} hi2={hi2} hi3={hi3} nec={nec} op={1} />
    </g>
  );
}

function Thumb({ i, u, out, label, children, frameOut = 0 }: { i: number; u: number; out: number; label: string; children?: ReactNode; frameOut?: number }) {
  const op = u * (1 - out);
  if (op <= 0.001) return null;
  const x = THUMB.cx[i];
  const y = THUMB.cy;
  const fo = 1 - frameOut;
  return (
    <g opacity={op}>
      <g opacity={fo}>
        <rect x={x - THUMB.w / 2} y={y - THUMB.h / 2} width={THUMB.w} height={THUMB.h} rx={16} fill="#111923" stroke={GRIDLINE} strokeWidth={2} />
        <Txt x={x} y={y + THUMB.h / 2 + 40} size={24} anchor="middle" color={SOFT} weight={600}>{label}</Txt>
      </g>
      {children && <g transform={`translate(${x} ${y}) scale(${0.85 + 0.15 * smooth(u)})`}>{children}</g>}
    </g>
  );
}

export const vizScene = () => scene;
