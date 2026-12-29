// Mechanistic Interpretability, chapter 4: twenty token tiles; head 1 writes "who came before", head 2 matches and copies — 9 of 9.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Check,
  DIM,
  H1,
  H2,
  H2_LIT,
  HeadLabel,
  L,
  LETTERS,
  PredSlot,
  LetterRow,
  type RowLetter,
  RIGHT,
  WRONG,
  ROW,
  SOFT,
  TEAL_LIT,
  TOKS,
  TX,
  Tile,
  Txt,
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
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);

// the hand-wired circuit, run for real: every weight is a softmax
const FULL = runCircuit(false, false);
const LET = (i: number) => LETTERS[TOKS[i]];
const W1_LO = Math.min(...FULL.A1.slice(1).map((row, k) => row[k])); // weight on the tile just before, lowest
const W1_HI = Math.max(...FULL.A1.slice(1).map((row, k) => row[k]));
const W1_TXT = `${W1_LO.toFixed(2)} to ${W1_HI.toFixed(2)}`; // "0.99 to 1.00"
const TARGET = (q: number) => argmaxRow(FULL.A2[q]); // where head 2 looks from q
const W2 = (q: number) => FULL.A2[q][TARGET(q)];
const PRED = (q: number) => LETTERS[FULL.pred[q]];
const TOT = FULL.tot; // 9

// the sketch for line 7: two curves that jump in the same window (no data)
const sig = (x: number, at: number, k: number) => 1 / (1 + Math.exp(-(x - at) * k));
const CURVE = { x0: 220, x1: 1180, base: 470, h: 210, jump: 0.36 };
const curvePath = (f: (x: number) => number, u: number) => {
  const pts: string[] = [];
  const n = 80;
  for (let k = 0; k <= n * u; k++) {
    const x = k / n;
    pts.push(`${k ? 'L' : 'M'} ${lerp(CURVE.x0, CURVE.x1, x).toFixed(1)} ${(CURVE.base - f(x) * CURVE.h).toFixed(1)}`);
  }
  return pts.join(' ');
};
const fHeads = (x: number) => 0.06 + 0.84 * sig(x, CURVE.jump, 40);
const fIcl = (x: number) => 0.14 + 0.5 * sig(x, CURVE.jump + 0.01, 34) + 0.08 * x;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const tiles = c('tiles');
  const tokLbl = c('tokLbl');
  const br1 = c('br1');
  const br2 = c('br2');
  const twins = c('twins');
  const hop = c('hop');
  const l0Out = c('l0Out');
  const bands = c('bands');
  const h2Name = c('h2Name');
  const headGloss = c('headGloss');
  const wired = c('wired');
  const l1Out = c('l1Out');
  const h1Lit = c('h1Lit');
  const h1Arcs = c('h1Arcs');
  const wLbl = c('wLbl');
  const notes = c('notes');
  const noteGloss = c('noteGloss');
  const noteHi = c('noteHi');
  const l2Out = c('l2Out');
  const h2Lit = c('h2Lit');
  const query = c('query');
  const beam = c('beam');
  const only = c('only');
  const arc = c('arc');
  const w1 = c('w1');
  const smGloss = c('smGloss');
  const l3Out = c('l3Out');
  const copy = c('copy');
  const past = c('past');
  const future = c('future');
  const l4Out = c('l4Out');
  const q = c('q', 10);
  const slideOn = c('slideOn');
  const posTxt = c('posTxt');
  const n19 = c('n19');
  const wHi = c('wHi');
  const l5Out = c('l5Out');
  const arcsOff = c('arcsOff');
  const chipM = c('chipM');
  const chipS = c('chipS');
  const chipC = c('chipC');
  const verbs = c('verbs');
  const l6Out = c('l6Out');
  const shrink = c('shrink');
  const cur1 = c('cur1');
  const cur2 = c('cur2');
  const small = c('small');
  const allArcs = c('allArcs');
  const defn = c('defn');
  const seen = c('seen');
  const proven = c('proven');
  const pulse = c('pulse');

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 · twenty tokens, a run of ten repeated
  tl.tween(tiles, 1, { at: 0, dur: 1.6, ease: ease.linear });
  tl.tween(tokLbl, 1, { at: voice.on(0, 'tokens'), dur: 0.6, ease: ease.enter });
  tl.tween(br1, 1, { at: voice.on(0, 'random run'), dur: 0.7, ease: ease.draw });
  tl.tween(br2, 1, { at: voice.on(0, 'exact same'), dur: 0.7, ease: ease.draw });
  tl.tween(twins, 1, { at: voice.on(0, 'ten again'), dur: 1.0, ease: ease.draw });
  tl.tween(hop, 3, { at: voice.on(0, 'copy what came next') - 0.1, dur: 1.6, ease: ease.linear });

  // 1 · a two-head circuit: the induction head
  tl.tween(l0Out, 1, { at: voice.on(1, 'two head') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(bands, 1, { at: voice.on(1, 'two head'), dur: 0.8, ease: ease.enter });
  tl.tween(headGloss, 1, { at: voice.on(1, 'two head') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(h2Name, 1, { at: voice.on(1, 'induction head'), dur: 0.7, ease: ease.enter });
  tl.tween(wired, 1, { at: voice.on(1, 'small enough'), dur: 0.6, ease: ease.enter });

  // 2 · head 1 looks one step back and writes a note
  tl.tween(l1Out, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(h1Lit, 1, { at: voice.on(2, 'Head one'), dur: voice.on(2, 'attends') + 0.6 - voice.on(2, 'Head one'), ease: ease.linear });
  tl.tween(h1Arcs, 1, { at: voice.on(2, 'attends'), dur: 2.6, ease: ease.linear });
  tl.tween(wLbl, 1, { at: voice.on(2, 'true attention weights'), dur: 0.6, ease: ease.enter });
  tl.tween(notes, 1, { at: voice.on(2, 'side channel'), dur: 1.4, ease: ease.linear });
  tl.tween(noteGloss, 1, { at: voice.on(2, 'each token now'), dur: 0.6, ease: ease.enter });
  tl.tween(noteHi, 1, { at: voice.on(2, 'who stood'), dur: 0.6, ease: ease.pop });

  // 3 · head 2 reads the notes
  tl.tween(l2Out, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(noteHi, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(h2Lit, 1, { at: voice.on(3, 'Head two'), dur: 2.0, ease: ease.linear });
  tl.tween(query, 1, { at: voice.on(3, 'Standing'), dur: 0.6, ease: ease.pop });
  tl.tween(beam, 1, { at: voice.on(3, 'find a position'), dur: 3.4, ease: ease.linear });
  tl.tween(only, 1, { at: voice.on(3, 'The only match'), dur: 0.6, ease: ease.enter });
  tl.tween(arc, 1, { at: voice.on(3, 'right after'), dur: 1.0, ease: ease.draw });
  tl.tween(smGloss, 1, { at: voice.on(3, 'softmax'), dur: 0.6, ease: ease.enter });
  tl.tween(w1, 1, { at: voice.on(3, 'weight one point zero'), dur: 0.6, ease: ease.pop });

  // 4 · copy into the prediction
  tl.tween(l3Out, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(only, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(copy, 1, { at: voice.on(4, 'copies'), dur: 1.4, ease: ease.move });
  tl.tween(past, 1, { at: voice.on(4, 'ahead in the past'), dur: 0.6, ease: ease.enter });
  tl.tween(future, 1, { at: voice.on(4, 'ahead in the future'), dur: 0.6, ease: ease.pop });

  // 5 · slide the query: 9 of 9
  tl.tween(l4Out, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(w1, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  const tSlide = voice.on(5, 'Slide') + 0.6;
  const tSlideEnd = voice.on(5, 'nine correct') - 0.2;
  tl.tween(slideOn, 1, { at: voice.on(5, 'Slide'), dur: 0.4, ease: ease.enter });
  tl.tween(q, 18, { at: tSlide, dur: tSlideEnd - tSlide, ease: ease.linear });
  tl.tween(posTxt, 1, { at: voice.on(5, 'query'), dur: 0.6, ease: ease.enter });
  tl.tween(n19, 1, { at: voice.on(5, 'every attention'), dur: 0.6, ease: ease.enter });
  tl.tween(wHi, 1, { at: voice.on(5, 'real softmax'), dur: 0.8, ease: ease.pop });

  // 6 · match, step, copy
  tl.tween(l5Out, 1, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(arcsOff, 1, { at: voice.on(6, 'you read'), dur: 0.8, ease: ease.enter });
  tl.tween(chipM, 1, { at: voice.on(6, 'Match'), dur: 0.8, ease: ease.draw });
  tl.tween(chipS, 1, { at: voice.on(6, 'step forward'), dur: 0.6, ease: ease.pop });
  tl.tween(chipC, 1, { at: voice.on(6, 'copy'), dur: 0.8, ease: ease.move });
  tl.tween(verbs, 1, { at: voice.on(6, 'Three verbs'), dur: 0.6, ease: ease.enter });

  // 7 · induction heads appear abruptly (a sketch)
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(shrink, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(cur1, 1, { at: voice.on(7, 'appear abruptly'), dur: 1.6, ease: ease.draw });
  tl.tween(cur2, 1, { at: voice.on(7, 'suddenly'), dur: 1.4, ease: ease.draw });
  tl.tween(small, 1, { at: voice.on(7, 'Small circuit'), dur: 0.6, ease: ease.enter });

  // 8 · read, not yet proven
  const t8 = voice.at(8);
  tl.tween(shrink, 0, { at: t8, dur: 1.0, ease: ease.move });
  for (const ch of [cur1, cur2, small]) tl.tween(ch, 0, { at: t8, dur: 0.4, ease: ease.enter });
  tl.tween(allArcs, 1, { at: t8 + 0.4, dur: 1.2, ease: ease.draw });
  tl.tween(defn, 1, { at: voice.on(8, 'circuit is'), dur: 0.6, ease: ease.enter });
  tl.tween(seen, 1, { at: voice.on(8, 'read off'), dur: 0.5, ease: ease.pop });
  tl.tween(proven, 1, { at: voice.on(8, 'not proof'), dur: 0.5, ease: ease.pop });
  tl.tween(pulse, 1, { at: voice.on(8, 'Proof is next'), dur: 0.8, ease: ease.linear });

  return {
    tl, life, tiles, tokLbl, br1, br2, twins, hop, l0Out, bands, h2Name, headGloss, wired, l1Out, h1Lit, h1Arcs, wLbl,
    notes, noteGloss, noteHi, l2Out, h2Lit, query, beam, only, arc, w1, smGloss, l3Out, copy, past, future, l4Out, q,
    slideOn, posTxt, n19, wHi, l5Out, arcsOff, chipM, chipS, chipC, verbs, l6Out, shrink, cur1, cur2, small, allArcs,
    defn, seen, proven, pulse,
  };
}
const scene = buildScene();

/** little lights travelling along a path: what the head moves, flowing */
function Flow({ d, color, life, speed = 40, opacity = 1, w = 4 }: { d: string; color: string; life: number; speed?: number; opacity?: number; w?: number }) {
  if (opacity <= 0.001) return null;
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray="2 34" strokeDashoffset={-life * speed} opacity={opacity} />;
}

/** a short chip of text on a coloured pill */
function Chip({ x, y, text, color, opacity }: { x: number; y: number; text: string; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  const w = text.length * 14 + 28;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 20} width={w} height={40} rx={20} fill={color} />
      <text x={x} y={y + 9} textAnchor="middle" fontSize={26} fontWeight={700} fill="#0b1020" fontFamily="inherit">
        {text}
      </text>
    </g>
  );
}

function Stamp({ x, y, text, color, opacity, dashed }: { x: number; y: number; text: string; color: string; opacity: number; dashed?: boolean }) {
  if (opacity <= 0.001) return null;
  const w = text.length * 19 + 34;
  const k = 1.3 - 0.3 * opacity;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(-6) scale(${k})`}>
      <rect x={-w / 2} y={-26} width={w} height={52} rx={10} fill="none" stroke={color} strokeWidth={4} strokeDasharray={dashed ? '9 6' : undefined} />
      <text x={0} y={11} textAnchor="middle" fontSize={32} fontWeight={800} fill={color} letterSpacing={2} fontFamily="inherit">
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K extends keyof typeof scene>(k: K) => s.get(scene[k] as never) as number;
  const life = g('life');
  const tiles = g('tiles');
  const tokLbl = g('tokLbl');
  const br1 = g('br1');
  const br2 = g('br2');
  const twins = g('twins');
  const hop = g('hop');
  const l0Out = g('l0Out');
  const bands = g('bands');
  const h2Name = g('h2Name');
  const headGloss = g('headGloss');
  const wired = g('wired');
  const l1Out = g('l1Out');
  const h1Lit = g('h1Lit');
  const h1Arcs = g('h1Arcs');
  const wLbl = g('wLbl');
  const notes = g('notes');
  const noteGloss = g('noteGloss');
  const noteHi = g('noteHi');
  const l2Out = g('l2Out');
  const h2Lit = g('h2Lit');
  const query = g('query');
  const beam = g('beam');
  const only = g('only');
  const arc = g('arc');
  const w1 = g('w1');
  const smGloss = g('smGloss');
  const l3Out = g('l3Out');
  const copy = g('copy');
  const past = g('past');
  const future = g('future');
  const l4Out = g('l4Out');
  const q = g('q');
  const slideOn = g('slideOn');
  const posTxt = g('posTxt');
  const n19 = g('n19');
  const wHi = g('wHi');
  const l5Out = g('l5Out');
  const arcsOff = g('arcsOff');
  const chipM = g('chipM');
  const chipS = g('chipS');
  const chipC = g('chipC');
  const verbs = g('verbs');
  const l6Out = g('l6Out');
  const shrink = g('shrink');
  const cur1 = g('cur1');
  const cur2 = g('cur2');
  const small = g('small');
  const allArcs = g('allArcs');
  const defn = g('defn');
  const seen = g('seen');
  const proven = g('proven');
  const pulse = g('pulse');

  // shrink the whole circuit to the top for line 7
  const k = smooth(shrink);
  const sc = lerp(1, 0.7, k);
  const circuitU = 1 - k;
  const ox = lerp(625, 640, k);
  const oy = lerp(110, 46, k);
  const groupT = `translate(${ox - 625 * sc} ${oy - 110 * sc}) scale(${sc})`;

  const ty = ROW.ty;
  const half = ROW.tile / 2;
  const h1Glow = bump(h1Lit) + bump(pulse * 2) * 0.8;
  const h2Glow = bump(h2Lit) + bump(pulse * 2 - 1) * 0.8;

  // where the query stands now
  const qi = Math.round(q);
  const qFrac = Math.abs(q - qi);
  const sliding = slideOn > 0 && l5Out < 1;
  const curArcU = sliding ? clamp01(1 - qFrac * 2.2) : arc;

  // predictions made so far
  const made = (p: number) => {
    if (p === 10) return copy;
    if (slideOn <= 0) return 0;
    return clamp01((q - (p - 0.55)) / 0.45);
  };
  const madeN = [10, 11, 12, 13, 14, 15, 16, 17, 18].filter((p) => made(p) >= 1).length;
  const rightN = madeN; // every one made is right (FULL.right is all true)

  const body: ReactNode[] = [];

  // bands behind everything
  body.push(
    <g key="bands" opacity={bands}>
      <rect x={TX(0) - 30} y={ty + half + 6} width={TX(19) - TX(0) + 60} height={ROW.noteY + 22 - (ty + half + 6)} rx={14} fill={H1} opacity={(0.06 + 0.1 * h1Glow) * clamp01(Math.max(h1Lit, h1Arcs) * 4)} />
      <rect x={TX(0) - 30} y={112} width={TX(19) - TX(0) + 60} height={ROW.arc2Y - 112 + 4} rx={14} fill={H2} opacity={(0.05 + 0.1 * h2Glow) * clamp01(h2Lit * 4)} />
    </g>,
  );

  // twin links (line 0)
  if (twins > 0 && l0Out < 1)
    for (let i = 0; i < 10; i++) {
      const p = stag(twins, i, 10, 3);
      body.push(<path key={`tw${i}`} d={arcPath(TX(i), TX(i + 10), ty - half - 6, 60 + i * 2)} fill="none" stroke="#cbd5e1" strokeWidth={1.6} strokeDasharray={`${p * 900} 900`} opacity={0.45 * (1 - l0Out)} />);
      if (p >= 1) body.push(<Flow key={`twf${i}`} d={arcPath(TX(i), TX(i + 10), ty - half - 6, 60 + i * 2)} color="#e2e8f0" life={life} speed={-50} opacity={0.8 * (1 - l0Out)} w={3} />);
    }

  // head 1 arcs and notes
  const h1Show = h1Arcs > 0 ? 1 : 0;
  if (h1Show)
    for (let i = 1; i < L; i++) {
      const p = stag(h1Arcs, i - 1, L - 1, 3);
      if (p <= 0) continue;
      const w = FULL.A1[i][i - 1];
      body.push(<path key={`a1${i}`} d={h1Path(i)} fill="none" stroke={H1} strokeWidth={2 + 2.5 * w} strokeDasharray={`${p * 140} 140`} opacity={0.9} strokeLinecap="round" />);
      if (p >= 1) body.push(<Flow key={`a1f${i}`} d={h1Path(i)} color="#fff1d6" life={life} speed={22} w={3.5} />);
    }
  const noteRow: RowLetter[] = [];
  if (notes > 0)
    for (let i = 1; i < L; i++) {
      const p = stag(notes, i - 1, L - 1, 4);
      if (p <= 0) continue;
      const x = TX(i);
      const hiThis = (noteHi > 0 && i === 1) || (beam > 0 && l3Out < 1 && i === 1 && only > 0);
      const scanned = beam > 0 && l3Out < 1 ? clamp01((beam * 21 - i) * 1.5) : 0;
      const dimOthers = only > 0 && i !== 1 ? 1 - 0.6 * only : 1;
      const lit = hiThis ? 1 : bump(scanned) * 0.8;
      body.push(
        <g key={`n${i}`} opacity={p * dimOthers}>
          <rect x={x - 19} y={ROW.noteY - 16} width={38} height={32} rx={8} fill={mix('#3a2a12', '#7a5410', lit)} stroke={hiThis ? '#ffffff' : H1} strokeWidth={hiThis ? 2.5 : 1.4} />
        </g>,
      );
      noteRow.push({ x, y: ROW.noteY + 8, letter: LET(i - 1), color: '#ffe2ad', alpha: p * dimOthers });
    }
  body.push(<LetterRow key="noteRow" items={noteRow} size={22} />);

  // tiles
  const tileRow: RowLetter[] = [];
  for (let i = 0; i < L; i++) {
    const p = stag(tiles, i, L, 4);
    if (p <= 0) continue;
    const isQ = query > 0 && i === qi && arcsOff < 0.5;
    const yy = ty + (1 - smooth(p)) * 40;
    body.push(<Tile key={`t${i}`} x={TX(i)} y={yy} s={ROW.tile} letter="" opacity={p} stroke={isQ ? H2_LIT : '#4a5869'} glow={isQ ? H2 : undefined} />);
    tileRow.push({ x: TX(i), y: yy + ROW.tile * 0.22, letter: LET(i), color: '#ffffff', alpha: p });
  }
  body.push(<LetterRow key="tileRow" items={tileRow} size={ROW.tile * 0.6} />);
  // query ring
  if (query > 0 && arcsOff < 1) {
    body.push(<rect key="qring" x={lerp(TX(10), TX(18), (q - 10) / 8) - half - 5} y={ty - half - 5} width={ROW.tile + 10} height={ROW.tile + 10} rx={12} fill="none" stroke={H2_LIT} strokeWidth={3} opacity={query * (1 - arcsOff)} />);
  }

  // brackets (line 0)
  if (l0Out < 1) {
    const brk = (a: number, b: number, u: number, label: string) =>
      u > 0 && (
        <g key={label} opacity={u * (1 - l0Out)}>
          <path d={`M ${TX(a) - half} ${ty + half + 12} L ${TX(a) - half} ${ty + half + 22} L ${lerp(TX(a) - half, TX(b) + half, u)} ${ty + half + 22} L ${lerp(TX(a) - half, TX(b) + half, u)} ${ty + half + 12}`} fill="none" stroke={SOFT} strokeWidth={2} />
          <Txt x={(TX(a) + TX(b)) / 2} y={ty + half + 58} size={26} anchor="middle" color={SOFT}>{label}</Txt>
        </g>
      );
    body.push(brk(0, 9, br1, 'first pass'), brk(10, 19, br2, 'the repeat'));
  }

  // line 0: the hop C → C → H → prediction
  if (hop > 0 && l0Out < 1) {
    const a = clamp01(hop);
    const b = clamp01(hop - 1);
    const d = clamp01(hop - 2);
    body.push(
      <g key="hop" opacity={1 - l0Out}>
        <path d={h2Path(10, 0)} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray={`${a * 900} 900`} />
        {a >= 1 && <Flow d={h2Path(10, 0)} color="#ffffff" life={life} speed={60} w={5} />}
        {b > 0 && <path d={arcPath(TX(0), TX(1), ty - half - 4, 26)} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray={`${b * 120} 120`} />}
        {d > 0 && <PredSlot pos={11} letter="H" state="open" opacity={d} />}
      </g>,
    );
  }

  // head 2's arc from the query (lines 3–5)
  const arcVisible = (arc > 0 || sliding) && arcsOff < 1 && l6Out < 1;
  if (arcVisible && curArcU > 0) {
    const tgt = TARGET(qi);
    body.push(
      <g key="arc2" opacity={1 - arcsOff}>
        <path d={h2Path(qi, tgt)} fill="none" stroke={H2} strokeWidth={10} opacity={0.18} strokeLinecap="round" />
        <path d={h2Path(qi, tgt)} fill="none" stroke={H2_LIT} strokeWidth={2 + 3 * W2(qi)} strokeDasharray={sliding ? undefined : `${curArcU * 900} 900`} opacity={sliding ? curArcU : 1} strokeLinecap="round" />
        {(sliding || curArcU >= 1) && <Flow d={h2Path(qi, tgt)} color="#ffffff" life={life} speed={60} w={5} opacity={sliding ? curArcU : 1} />}
      </g>,
    );
    // the weight on it
    const apexX = (TX(qi) + TX(tgt)) / 2;
    const apexY = ROW.arc2Y - (40 + Math.abs(qi - tgt) * 11) - 14;
    if (!sliding && w1 > 0) body.push(<Txt key="w1" x={apexX} y={apexY} size={30} anchor="middle" color={H2_LIT} weight={700} opacity={w1}>1.0</Txt>);
    if (sliding)
      body.push(
        <Txt key="w2" x={apexX} y={apexY} size={24 + 6 * bump(wHi)} anchor="middle" color={H2_LIT} weight={700} opacity={curArcU} family={mono}>
          {W2(qi).toFixed(3)}
        </Txt>,
      );
  }
  // the beam that scans the notes (line 3)
  if (beam > 0 && beam < 1 && l3Out < 1) {
    const x = lerp(TX(1) - 30, TX(19) + 30, beam);
    body.push(<rect key="beam" x={x - 26} y={ROW.noteY - 26} width={52} height={52} rx={12} fill={H2_LIT} opacity={0.22} />);
  }

  // the copied H flying along the arc into the slot above tile 11 (line 4)
  if (copy > 0 && copy < 1) {
    const u = smooth(copy);
    const x0 = TX(1);
    const x1 = TX(11);
    const x = lerp(x0, x1, u);
    const y = lerp(ty, ROW.predY, u) - Math.sin(Math.PI * u) * 150;
    body.push(
      <text key="fly" x={x} y={y + 10} textAnchor="middle" fontSize={30} fontWeight={800} fill={H2_LIT} fontFamily="inherit">
        H
      </text>,
    );
  }
  // prediction slots
  const predRow: RowLetter[] = [];
  for (let p = 10; p <= 18; p++) {
    const m = made(p);
    if (m <= 0) continue;
    const ok = FULL.right[p - 10];
    const judged = p === 10 ? future : clamp01(m * 2 - 1);
    const st = judged >= 1 ? (ok ? 'right' : 'wrong') : 'open';
    body.push(<PredSlot key={`p${p}`} pos={p + 1} letter="" state={st} opacity={clamp01(m * 3)} />);
    predRow.push({ x: TX(p + 1), y: ROW.predY + ROW.tile * 0.22, letter: PRED(p), color: st === 'right' ? RIGHT : st === 'wrong' ? WRONG : H2_LIT, alpha: m >= 1 ? 1 : 0 });
  }
  body.push(<LetterRow key="predRow" items={predRow} size={ROW.tile * 0.6} />);
  // "C then H" boxes (line 4)
  if (past > 0 && l4Out < 1) {
    body.push(<rect key="past" x={TX(0) - half - 7} y={ty - half - 7} width={ROW.pitch + ROW.tile + 14} height={ROW.tile + 14} rx={12} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={past * (1 - l4Out)} />);
  }
  if (future > 0 && l4Out < 1) {
    body.push(<rect key="fut" x={TX(10) - half - 7} y={ty - half - 7} width={ROW.pitch + ROW.tile + 14} height={ROW.tile + 14} rx={12} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={future * (1 - l4Out)} />);
    body.push(<Check key="tick" x={TX(11) + 38} y={ROW.predY} s={0.8} draw={future} opacity={1 - l4Out} />);
  }

  // line 6: match, step, copy
  if (chipM > 0 && l6Out < 1) {
    body.push(
      <g key="chips" opacity={1 - l6Out}>
        <path d={h2Path(10, 0)} fill="none" stroke={H2_LIT} strokeWidth={3} strokeDasharray="10 7" opacity={chipM} />
        <rect x={TX(0) - half - 5} y={ty - half - 5} width={ROW.tile + 10} height={ROW.tile + 10} rx={12} fill="none" stroke={H2_LIT} strokeWidth={3} opacity={chipM} />
        <rect x={TX(10) - half - 5} y={ty - half - 5} width={ROW.tile + 10} height={ROW.tile + 10} rx={12} fill="none" stroke={H2_LIT} strokeWidth={3} opacity={chipM} />
        <Chip x={(TX(0) + TX(10)) / 2} y={ROW.arc2Y - 150} text="match" color={H2_LIT} opacity={chipM} />
        <path d={h1Path(1)} fill="none" stroke={H1} strokeWidth={6} opacity={chipS} strokeLinecap="round" />
        <Chip x={TX(1) + 74} y={ROW.noteY + 40} text="step forward" color={H1} opacity={chipS} />
        <Chip x={TX(11) + 70} y={ROW.predY - 46} text="copy" color={H2_LIT} opacity={chipC} />
        {chipC > 0 && chipC < 1 && (
          <text x={TX(11)} y={ROW.predY + 10 - (1 - smooth(chipC)) * 60} textAnchor="middle" fontSize={30} fontWeight={800} fill={H2_LIT} fontFamily="inherit">
            H
          </text>
        )}
      </g>,
    );
  }

  // line 8: all nine copy arcs at once
  if (allArcs > 0)
    for (let p = 10; p <= 18; p++) {
      const u = stag(allArcs, p - 10, 9, 3);
      body.push(<path key={`all${p}`} d={h2Path(p, TARGET(p))} fill="none" stroke={H2_LIT} strokeWidth={3} strokeDasharray={`${u * 900} 900`} opacity={0.75} strokeLinecap="round" />);
      if (u >= 1) body.push(<Flow key={`allf${p}`} d={h2Path(p, TARGET(p))} color="#ffffff" life={life} speed={60} w={4} opacity={0.9} />);
    }

  return (
    <g>
      <g transform={groupT} opacity={circuitU}>
        {body}
        <HeadLabel y={188} name="head 2" sub={h2Name > 0 ? 'induction' : ''} color={H2_LIT} opacity={bands} />
        <HeadLabel y={418} name="head 1" sub="previous token" color={H1} opacity={bands} />
        <g opacity={tokLbl * (1 - bands)}>
          <Txt x={56} y={ty + 8} size={24} color={SOFT}>tokens</Txt>
        </g>
        {h2Name > 0 && <rect x={36} y={150} width={140} height={76} rx={10} fill="none" stroke={H2_LIT} strokeWidth={2} opacity={bump(h2Name) * 0.9} />}
        <g opacity={wLbl * (1 - l2Out)}>
          <Txt x={56} y={474} size={20} color={H1} weight={600}>weights</Txt>
          <Txt x={56} y={498} size={20} color={H1} weight={600}>{W1_TXT}</Txt>
        </g>
      </g>

      {/* ── the top strip: one thought per line ── */}
      <g opacity={1 - l0Out}>
        <Txt x={200} y={84} size={26} opacity={tokLbl * (1 - clamp01(hop - 2))}>token = one piece of text (here a letter)</Txt>
        <Txt x={200} y={84} size={26} opacity={clamp01(hop - 2)}>C was followed by H last time</Txt>
        <Txt x={1240} y={84} size={22} anchor="end" color={DIM} weight={500} opacity={tokLbl}>an example sequence of 20</Txt>
      </g>
      <g opacity={1 - l1Out}>
        <Txt x={200} y={84} size={26} opacity={headGloss}>head = a unit that looks back</Txt>
        <Txt x={1240} y={84} size={22} anchor="end" color={DIM} weight={500} opacity={wired}>ours is hand-wired, not trained</Txt>
      </g>
      <g opacity={1 - l2Out}>
        <Txt x={200} y={84} size={26} opacity={wLbl}>attention weight = how much it looks there</Txt>
        <Txt x={1240} y={84} size={24} anchor="end" color={H1} weight={600} opacity={noteGloss}>each token gets a note: who came before</Txt>
      </g>
      <g opacity={1 - l3Out}>
        <Txt x={200} y={84} size={30} color={H2_LIT} opacity={query}>query: I am C</Txt>
        <Txt x={1240} y={84} size={24} anchor="end" color={SOFT} weight={500} opacity={smGloss}>softmax: scores → weights that add to 1</Txt>
      </g>
      <g opacity={1 - l4Out}>
        <Txt x={200} y={84} size={30} color={H2_LIT} opacity={clamp01(copy * 2 - 1)}>predicts: H</Txt>
        <Txt x={1240} y={84} size={24} anchor="end" color={SOFT} weight={500} opacity={past}>last time C was followed by H</Txt>
      </g>
      <g opacity={slideOn * (1 - l5Out)}>
        <Txt x={200} y={84} size={26} opacity={posTxt}>query at positions 10 to 18</Txt>
        <Txt x={200} y={118} size={22} color={DIM} weight={500} opacity={n19}>position 19 has nothing after it</Txt>
      </g>
      {/* the score */}
      <g opacity={slideOn * (1 - k)}>
        <Txt x={1240} y={84} size={52} anchor="end" weight={700} family={mono} color={rightN === TOT ? RIGHT : '#e6edf6'}>
          {`${rightN} / ${TOT}`}
        </Txt>
      </g>
      <g opacity={verbs * (1 - l6Out)}>
        <Txt x={200} y={84} size={30}>3 verbs, 2 heads</Txt>
      </g>

      {/* line 7: a sketch, not data */}
      {(cur1 > 0 || cur2 > 0) && (
        <g>
          <line x1={CURVE.x0} y1={CURVE.base} x2={CURVE.x1} y2={CURVE.base} stroke="#56667c" strokeWidth={2} />
          <Txt x={CURVE.x1} y={CURVE.base + 32} size={22} anchor="end" color={DIM} weight={500}>training time →</Txt>
          <rect x={lerp(CURVE.x0, CURVE.x1, CURVE.jump - 0.035)} y={CURVE.base - CURVE.h - 20} width={(CURVE.x1 - CURVE.x0) * 0.07} height={CURVE.h + 20} fill="#ffffff" opacity={0.08 * Math.max(cur1, cur2)} />
          <path d={curvePath(fHeads, cur1)} fill="none" stroke={H2_LIT} strokeWidth={5} strokeLinecap="round" />
          <path d={curvePath(fIcl, cur2)} fill="none" stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" />
          <Txt x={lerp(CURVE.x0, CURVE.x1, CURVE.jump + 0.05)} y={CURVE.base - fHeads(0.6) * CURVE.h - 16} size={28} color={H2_LIT} opacity={clamp01(cur1 * 2 - 0.8)}>induction heads form</Txt>
          <Txt x={lerp(CURVE.x0, CURVE.x1, CURVE.jump + 0.05)} y={CURVE.base - fIcl(0.6) * CURVE.h + 40} size={28} color={TEAL_LIT} opacity={clamp01(cur2 * 2 - 0.8)}>in-context learning jumps</Txt>
          <Txt x={CURVE.x0} y={CURVE.base + 32} size={22} color={DIM} weight={500} opacity={cur1}>a sketch of the idea, not data</Txt>
          <Txt x={640} y={110} size={36} anchor="middle" color={SOFT} opacity={small}>small circuit, large consequences</Txt>
        </g>
      )}

      {/* line 8 */}
      <g opacity={defn}>
        <Txt x={200} y={84} size={26}>circuit = a small part that does one job</Txt>
      </g>
      <Stamp x={790} y={74} text="SEEN" color={RIGHT} opacity={seen} />
      <Stamp x={960} y={74} text="PROVEN?" color="#b8c2cf" opacity={proven} dashed />
    </g>
  );
}
export const vizScene = () => scene;
