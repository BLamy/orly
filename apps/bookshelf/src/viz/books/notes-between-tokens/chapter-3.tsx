// Notes Between Tokens, chapter 3: two probe dials read the token and the note back out. Adding the note smudges the
// card, multiplying flattens it; two copies, one kept clean, let the note stand out and read back best of all.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  CLEAN,
  CastDefs,
  DIM,
  DesignGlyph,
  Dial,
  GlassCase,
  IVORY,
  LABEL,
  Label,
  MUDDY,
  Motes,
  NOTE_COPY,
  Note,
  StageLight,
  TROUBLE,
  TokenCard,
  bump,
  clamp01,
  lerp,
  mix,
  stag,
} from './cast';
import type { GlyphKind } from './cast';

const voice = voiceTrack(recording);
const UID = 'notes-between-tokens-3';
const ui = colors.font.ui;

const TDX = 215; // token read-back dial
const NDX = 1065; // note read-back dial
const DY = 330;
const DR = 120;
const CX = 640;
const CY = 290;
const SS = 0.7; // a copy's scale
const WORD = 'France';
const CAPTION = 'share recovered, out of 100';
const MULT_GREY = '#bdb8ae';

// note read-back at 113M (Section 3.4, Appendix 10.1): clean copy 56.4, same blend 49.3, note alone on the second
// copy 45.3, adds the note 5.7 points behind (about 50.7); the paper's text gives no number for multiplying.
const ROWS: { name: string; v: number | null; txt: string }[] = [
  { name: 'same blend', v: 49.3, txt: '49.3' },
  { name: 'note alone on the second copy', v: 45.3, txt: '45.3' },
  { name: 'adds the note', v: 50.7, txt: 'about 50.7' },
  { name: 'multiplies the note in', v: null, txt: 'lower' },
];
const ROW_X = 830; // bars start here; names end just left of it
const ROW_PX = 4.6; // pixels per point
const ROW_Y0 = 170;
const ROW_DY = 62;
const BIG_DIAL = { x: 300, y: 330, r: 140 };

// two-hop gradient, percent (Section 3.4): same blend 1.88, clean copy 3.69, multiplying 4.80. Arrows to scale.
const ARROWS: { kind: GlyphKind; name: string; v: number; color: string }[] = [
  { kind: 'blend', name: 'same blend', v: 1.88, color: MUDDY },
  { kind: 'recurloop', name: 'clean copy', v: 3.69, color: CLEAN },
  { kind: 'mult', name: 'multiplies the note in', v: 4.8, color: MULT_GREY },
];
const AR_X = 380;
const AR_PX = 108; // pixels per percent
const AR_Y = [175, 300, 425];

// the before-and-after bars of the subtraction (only the 2.2 ratio is from the paper; the token bar is a fixed
// reference and the note bar grows 2.2 times against it)
const BAR_BASE = 410;
const TOK_H = 190;
const NOTE_H0 = 34;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;

  const life = tl.channel('life', 0);
  const cardIn = tl.channel('cardIn', 0);
  const dialT = tl.channel('dialT', 0);
  const dialN = tl.channel('dialN', 0);
  const capLit = tl.channel('capLit', 0);
  const beam = tl.channel('beam', 0);
  const tok = tl.channel('tok', 0);
  const tokTxt = tl.channel('tokTxt', 0); // 0 none, 1: 58.8, 2: 48.5, 3: 82.8
  const tokMark = tl.channel('tokMark', 0);
  const nt = tl.channel('nt', 0);
  const ntTxt = tl.channel('ntTxt', 0); // 0 none, 1: 49.3, 2: 56.4
  const ntMark = tl.channel('ntMark', 0);
  const note = tl.channel('note', 0); // 0 hidden above, 1 waiting, 2 pressed in
  const smudge = tl.channel('smudge', 0);
  const flat = tl.channel('flat', 0);
  const split = tl.channel('split', 0);
  const blue = tl.channel('blue', 0);
  const warm = tl.channel('warm', 0);
  const caseC = tl.channel('caseC', 0);
  const onR = tl.channel('onR', 0);
  const lblC = tl.channel('lblC', 0);
  const lblN = tl.channel('lblN', 0);
  const lblRec = tl.channel('lblRec', 0);
  const blend = tl.channel('blend', 0);
  const lblBlend = tl.channel('lblBlend', 0);
  const pull = tl.channel('pull', 0);
  const pairX = tl.channel('pairX', CX);
  const gap = tl.channel('gap', 220);
  const pairS = tl.channel('pairS', 1);
  const pairO = tl.channel('pairO', 1);
  const before = tl.channel('before', 0);
  const ghost = tl.channel('ghost', 0);
  const minus = tl.channel('minus', 0);
  const after = tl.channel('after', 0);
  const ratio = tl.channel('ratio', 0);
  const bars = tl.channel('bars', 1);
  const big = tl.channel('big', 0);
  const bigV = tl.channel('bigV', 0);
  const top = tl.channel('top', 0);
  const rows = tl.channel('rows', 0);
  const rowsOut = tl.channel('rowsOut', 0);
  const arRows = tl.channel('arRows', 0);
  const arHead = tl.channel('arHead', 0);
  const arB = tl.channel('arB', 0);
  const arC = tl.channel('arC', 0);
  const arM = tl.channel('arM', 0);
  const rowM = tl.channel('rowM', 0);
  const worst = tl.channel('worst', 0);
  const arOut = tl.channel('arOut', 0);
  const drop = tl.channel('drop', 0);
  const beamT = tl.channel('beamT', 0);
  const beamN = tl.channel('beamN', 0);
  const beamOut = tl.channel('beamOut', 0);
  const small = tl.channel('small', 0);
  const smallLbl = tl.channel('smallLbl', 0);
  const bigger = tl.channel('bigger', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0: the card returns; [probe] raises two dials, both at zero; [back out] a beam passes through the card;
  //    [share recovered] lights what each dial reads.
  tl.tween(cardIn, 1, { at: 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(dialT, 1, { at: V.on(0, 'probe'), dur: 0.8, ease: ease.enter });
  tl.tween(dialN, 1, { at: V.on(0, 'probe') + 0.15, dur: 0.8, ease: ease.enter });
  tl.tween(beam, 1, { at: V.on(0, 'back out'), dur: 1.4, ease: ease.linear });
  tl.tween(capLit, 1, { at: V.on(0, 'share recovered'), dur: 0.5, ease: ease.enter });
  tl.tween(capLit, 0, { at: V.on(0, 'share recovered') + 1.4, dur: 0.8, ease: ease.move });

  // 1: the note pressed straight on: [smudged]. The token dial reads 58.8; the clean copy's 82.8 is marked.
  tl.tween(note, 1, { at: V.on(1, 'add'), dur: 0.6, ease: ease.enter });
  tl.tween(note, 2, { at: V.on(1, 'straight onto'), dur: 1.0, ease: ease.move });
  tl.tween(smudge, 1, { at: V.on(1, 'smudged'), dur: 0.8, ease: ease.move });
  tl.tween(tok, 58.8, { at: V.on(1, '58.8'), dur: 0.9, ease: ease.move });
  tl.set(tokTxt, 1, V.on(1, '58.8'));
  tl.tween(tokMark, 1, { at: V.on(1, '82.8'), dur: 0.5, ease: ease.enter });

  // 2: [multiplies the note in]: the dial goes blank and the card is pressed flat; [48.5 percent].
  const r2 = V.at(2);
  tl.tween(smudge, 0, { at: r2, dur: 0.6, ease: ease.move });
  tl.set(note, 0, r2);
  tl.tween(note, 1, { at: r2 + 0.05, dur: 0.5, ease: ease.enter });
  const mul = V.on(2, 'multiplies');
  tl.tween(tok, 0, { at: mul, dur: 0.7, ease: ease.move });
  tl.set(tokTxt, 0, mul);
  tl.tween(note, 2, { at: mul, dur: 0.9, ease: ease.move });
  tl.tween(flat, 0.55, { at: mul + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(flat, 1, { at: V.on(2, 'collapses'), dur: 1.2, ease: ease.move });
  tl.tween(tok, 48.5, { at: V.on(2, '48.5'), dur: 0.9, ease: ease.move });
  tl.set(tokTxt, 2, V.on(2, '48.5'));

  // 3: the dials leave. [two copies]: the card splits. [clean copy]: the left one turns blue-grey; [untouched]: a
  //    glass case. [added only to the other]: the note lands on the right one, the note copy. [Recurloop].
  const a3 = V.at(3);
  tl.tween(flat, 0, { at: a3, dur: 0.6, ease: ease.move });
  tl.tween(dialT, 0, { at: a3, dur: 0.6, ease: ease.move });
  tl.tween(dialN, 0, { at: a3, dur: 0.6, ease: ease.move });
  tl.tween(tok, 0, { at: a3 + 0.6, dur: 0.1, ease: ease.move });
  tl.set(tokTxt, 0, a3 + 0.6);
  tl.set(tokMark, 0, a3 + 0.6);
  tl.tween(split, 1, { at: V.on(3, 'two copies'), dur: 1.1, ease: ease.move });
  tl.tween(blue, 1, { at: V.on(3, 'clean copy'), dur: 0.8, ease: ease.move });
  tl.tween(lblC, 1, { at: V.on(3, 'clean copy'), dur: 0.5, ease: ease.enter });
  tl.tween(caseC, 1, { at: V.on(3, 'untouched'), dur: 0.8, ease: ease.move });
  const addR = V.on(3, 'added only');
  tl.tween(onR, 1, { at: addR - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(warm, 1, { at: addR + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(lblN, 1, { at: addR + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(lblRec, 1, { at: V.on(3, 'Recurloop') - 0.05, dur: 0.6, ease: ease.enter });

  // 4: [same blend]: both copies get the note and turn the same muddy colour. [can't fully separate]: tweezers
  //    pull the note half out. [reads back worse]: the note dial, from the clean copy's 56.4 down to 49.3.
  const sb = V.on(4, 'same blend');
  tl.tween(caseC, 0, { at: sb - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(blend, 1, { at: sb - 0.1, dur: 0.7, ease: ease.move });
  for (const c of [lblC, lblN, lblRec]) tl.tween(c, 0, { at: sb - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(lblBlend, 1, { at: sb + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(pairX, 580, { at: sb - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(pull, 1, { at: V.on(4, "can't fully"), dur: 1.1, ease: ease.move });
  tl.tween(pull, 0.55, { at: V.on(4, "can't fully") + 1.1, dur: 0.6, ease: ease.move });
  tl.tween(dialN, 1, { at: V.on(4, 'separate'), dur: 0.7, ease: ease.enter });
  tl.tween(ntMark, 1, { at: V.on(4, 'and the note'), dur: 0.5, ease: ease.enter });
  tl.tween(nt, 49.3, { at: V.on(4, 'reads back worse'), dur: 0.9, ease: ease.move });
  tl.set(ntTxt, 1, V.on(4, 'reads back worse') + 0.2);

  // 5: one clean copy again, moved left. Before: a big token bar and a small note bar. [subtracts]: a ghost of the
  //    clean copy lifts off its sheet and slides onto the note copy, a large minus standing between the sheets;
  //    [from the other one] it settles there. [stand out]: the ghost fades, the note swells and the after bar grows,
  //    2.2 times taller against the token bar.
  const a5 = V.at(5);
  tl.tween(dialN, 0, { at: a5, dur: 0.6, ease: ease.move });
  tl.tween(nt, 0, { at: a5 + 0.6, dur: 0.1, ease: ease.move });
  tl.set(ntTxt, 0, a5 + 0.6);
  tl.set(ntMark, 0, a5 + 0.6);
  tl.tween(lblBlend, 0, { at: a5, dur: 0.4, ease: ease.move });
  tl.tween(pull, 0, { at: a5, dur: 0.6, ease: ease.move });
  tl.tween(blend, 0, { at: a5, dur: 0.8, ease: ease.move });
  tl.tween(caseC, 1, { at: a5 + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(lblC, 1, { at: V.on(5, 'clean copy'), dur: 0.5, ease: ease.enter });
  tl.tween(lblN, 1, { at: V.on(5, 'clean copy') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(pairX, 470, { at: a5, dur: 1.2, ease: ease.move });
  tl.tween(before, 1, { at: V.on(5, 'learns a trick'), dur: 0.8, ease: ease.enter });
  const sub = V.on(5, 'subtracts');
  tl.tween(minus, 1, { at: sub, dur: 0.4, ease: ease.enter });
  tl.tween(ghost, 1, { at: sub, dur: V.on(5, 'from the other') + 0.45 - sub, ease: ease.move });
  const standOut = V.on(5, 'stand out');
  tl.tween(ghost, 2, { at: standOut, dur: 1.0, ease: ease.move });
  tl.tween(after, 1, { at: standOut, dur: 1.0, ease: ease.move });
  tl.tween(minus, 0, { at: V.on(5, 'times') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(ratio, 1, { at: V.on(5, '2.2'), dur: 0.6, ease: ease.enter });

  // 6: the pair and bars clear. The note dial, large, rises to [56.4 percent], and the clean copy's bar with it;
  //    [any other design]: four designs slide in beneath its line.
  const a6 = V.at(6);
  tl.tween(bars, 0, { at: a6, dur: 0.6, ease: ease.move });
  tl.tween(pairO, 0, { at: a6, dur: 0.6, ease: ease.move });
  tl.tween(big, 1, { at: a6 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(top, 1, { at: V.on(6, 'clean copy'), dur: 0.6, ease: ease.enter });
  tl.tween(bigV, 56.4, { at: V.on(6, '56.4'), dur: 1.0, ease: ease.move });
  tl.tween(rows, 4, { at: V.on(6, 'any other design'), dur: 1.4, ease: ease.move });

  // 7: arrows of the learning signal, to scale, under a heading that names it from the first word. The two designs
  //    come in as the comparison leaves; [flows back]: same blend 1.88% runs back along its thread; [about doubles]:
  //    the clean copy's 3.69%; [multiplying design]: the grey tile; [the most]: 4.80%; [worst loss]: a marker lands
  //    at the bad end of a small loss ruler under that tile.
  const a7 = V.at(7);
  tl.tween(rowsOut, 1, { at: a7, dur: 0.6, ease: ease.move });
  tl.tween(arHead, 1, { at: a7, dur: 0.6, ease: ease.enter });
  tl.tween(arRows, 1, { at: a7 + 0.5, dur: 0.7, ease: ease.enter });
  tl.tween(arB, 1, { at: V.on(7, 'flows back'), dur: 0.8, ease: ease.draw });
  tl.tween(arC, 1, { at: V.on(7, 'about doubles'), dur: 1.0, ease: ease.draw });
  tl.tween(rowM, 1, { at: V.on(7, 'multiplying'), dur: 0.6, ease: ease.enter });
  tl.tween(arM, 1, { at: V.on(7, 'the most'), dur: 1.0, ease: ease.draw });
  tl.tween(worst, 1, { at: V.on(7, 'worst loss') - 0.1, dur: 0.9, ease: ease.move });

  // 8: the two copies come back, apart. [how they go in]: the note slides onto the note copy only; the clean copy
  //    stays in its case. [apart]: the sheets slide most of a card-width further apart and glow. [tell them apart]: a
  //    blue-grey beam from the clean copy to the token dial, an amber one from the note copy to the note dial, and
  //    both needles reach their readings, 82.8 and 56.4, before [later].
  const a8 = V.at(8);
  tl.tween(arOut, 1, { at: a8, dur: 0.6, ease: ease.move });
  tl.tween(big, 0, { at: a8, dur: 0.6, ease: ease.move });
  tl.set(pairX, CX, a8);
  tl.set(gap, 230, a8);
  tl.set(onR, 0, a8);
  tl.tween(pairO, 1, { at: a8 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(onR, 1, { at: V.on(8, 'how they go in'), dur: 0.9, ease: ease.move });
  tl.tween(gap, 370, { at: V.on(8, 'apart') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(drop, 1, { at: V.on(8, 'apart'), dur: 0.6, ease: ease.enter });
  tl.tween(dialT, 1, { at: V.on(8, 'and the model'), dur: 0.6, ease: ease.enter });
  tl.tween(dialN, 1, { at: V.on(8, 'and the model'), dur: 0.6, ease: ease.enter });
  tl.tween(pairS, 0.86, { at: V.on(8, 'and the model'), dur: 0.6, ease: ease.move }); // steps back to clear the dials
  const tell = V.on(8, 'tell them apart');
  tl.tween(beamT, 1, { at: tell - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(beamN, 1, { at: tell - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(tok, 82.8, { at: tell + 0.25, dur: 0.55, ease: ease.move });
  tl.set(tokTxt, 3, tell + 0.5);
  tl.tween(nt, 56.4, { at: tell + 0.35, dur: 0.55, ease: ease.move });
  tl.set(ntTxt, 2, tell + 0.6);

  // 9: [smallest model]: the pair shrinks and is named; [get bigger]: larger outlines rise behind it.
  const a9 = V.at(9);
  tl.tween(dialT, 0, { at: a9, dur: 0.6, ease: ease.move });
  tl.tween(dialN, 0, { at: a9, dur: 0.6, ease: ease.move });
  tl.tween(drop, 0, { at: a9, dur: 0.6, ease: ease.move });
  tl.tween(beamOut, 1, { at: a9, dur: 0.5, ease: ease.move });
  for (const c of [lblC, lblN]) tl.tween(c, 0, { at: a9, dur: 0.5, ease: ease.move });
  tl.tween(small, 1, { at: V.on(9, 'smallest'), dur: 1.0, ease: ease.move });
  tl.tween(pairS, 1, { at: V.on(9, 'smallest'), dur: 1.0, ease: ease.move });
  tl.tween(smallLbl, 1, { at: V.on(9, 'smallest model'), dur: 0.6, ease: ease.enter });
  tl.tween(bigger, 1, { at: V.on(9, 'get bigger') - 0.12, dur: 0.6, ease: ease.move });

  return {
    tl,
    a: { life, cardIn, dialT, dialN, capLit, beam, tok, tokTxt, tokMark, nt, ntTxt, ntMark, note, smudge, flat, split, blue, warm, caseC, onR },
    b: { lblC, lblN, lblRec, blend, lblBlend, pull, pairX, gap, pairS, pairO, before, ghost, minus, after, ratio, bars, big, bigV, top, rows, rowsOut },
    c: { arRows, arHead, arB, arC, arM, rowM, worst, arOut, drop, beamT, beamN, beamOut, small, smallLbl, bigger },
  };
}
const scene = buildScene();

const TOK_TXT = ['', '58.8%', '48.5%', '82.8%'];
const NT_TXT = ['', '49.3%', '56.4%'];

export function Render({ s }: { s: SceneState }) {
  const { a, b, c } = scene;
  const t = s.get(a.life);
  const bob = Math.sin(t * 0.9) * 3;
  const split = s.get(a.split);
  const small = s.get(c.small);
  const pairO = s.get(b.pairO);
  // the pair's centre, spacing and size
  const pX = s.get(b.pairX);
  const g = s.get(b.gap) * lerp(1, 0.6, small);
  const sc = lerp(0.95, SS, split) * lerp(1, 0.6, small) * s.get(b.pairS);
  const pY = CY + 40 * small + bob;
  const lx = lerp(CX, pX - g / 2, split);
  const rx = lerp(CX, pX + g / 2, split);
  const noteU = s.get(a.note);
  const onR = s.get(a.onR);
  const blend = s.get(b.blend);
  const blue = s.get(a.blue) * (1 - blend);
  const warm = s.get(a.warm) * (1 - blend);
  const caseC = s.get(a.caseC);
  const ghost = s.get(b.ghost);
  const pull = s.get(b.pull);
  const beam = s.get(a.beam);
  const capLit = s.get(a.capLit);
  const cardH = 340 * sc;
  const lblY = pY + cardH / 2 + 38;

  // papers of the two copies
  const leftPaper = mix(mix(IVORY, CLEAN, blue), MUDDY, blend);
  const rightPaper = mix(mix(IVORY, NOTE_COPY, warm), MUDDY, blend);

  // the note before the split: waiting beside the card, then pressed into it
  const n1 = { x: 800, y: 150, s: 0.9, o: 1 };
  const n2 = { x: CX, y: CY - 10, s: 1.4, o: 0 };
  const preNote = noteU <= 1 ? { ...n1, y: n1.y - (1 - noteU) * 40, o: noteU } : { x: lerp(n1.x, n2.x, noteU - 1), y: lerp(n1.y, n2.y, noteU - 1), s: lerp(n1.s, n2.s, noteU - 1), o: lerp(1, 0, noteU - 1) };

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={CX} y={CY + 40} rx={600} ry={320} />
      <Motes t={t} />

      {/* bigger models, behind (line 9) */}
      {[0, 1, 2].map((k) => {
        const u = clamp01(s.get(c.bigger) * 1.6 - k * 0.3);
        if (u <= 0.002) return null;
        const w = [340, 450, 570][k] * lerp(0.8, 1, u);
        const h = [260, 330, 400][k] * lerp(0.8, 1, u);
        const base = 474;
        return <rect key={k} x={CX - w / 2} y={base - h} width={w} height={h} rx={18} fill={IVORY} fillOpacity={0.035} stroke={IVORY} strokeOpacity={0.55 - k * 0.1} strokeWidth={2.5} strokeDasharray="12 9" opacity={u} />;
      })}

      {/* the probe dials */}
      {[
        { x: TDX, o: s.get(a.dialT), v: s.get(a.tok), label: 'token read-back', txt: TOK_TXT[Math.round(s.get(a.tokTxt))], color: IVORY, mark: s.get(a.tokMark) > 0.5 ? 82.8 : null, mat: { x: TDX + DR + 28, y: DY - 96, anchor: 'start' as const, name: 'clean copy', value: '82.8%' }, mc: CLEAN },
        { x: NDX, o: s.get(a.dialN), v: s.get(a.nt), label: 'note read-back', txt: NT_TXT[Math.round(s.get(a.ntTxt))], color: AMBER, mark: s.get(a.ntMark) > 0.5 ? 56.4 : null, mat: { x: NDX - DR - 30, y: DY - 70, anchor: 'end' as const, name: 'clean copy', value: '56.4%' }, mc: CLEAN },
      ].map((d) => (
        <g key={d.x} transform={`translate(0 ${(1 - d.o) * 30})`}>
          <Dial x={d.x} y={DY} r={DR} value={d.v} label={d.label} opacity={d.o} shown={d.txt || null} color={d.color} mark={d.mark} markAt={d.mat} markColor={d.mc} caption={CAPTION} />
          {capLit > 0.01 && d.o > 0.01 && <rect x={d.x - 150} y={DY + 94} width={300} height={34} rx={17} fill="#ffffff" opacity={0.08 * capLit * d.o} />}
        </g>
      ))}

      {/* the probe's beam, through the card from one dial to the other */}
      {beam > 0.002 && beam < 1 && <rect x={lerp(TDX, NDX, beam) - 60} y={CY - 4} width={120} height={8} rx={4} fill="#fff6e2" opacity={Math.sin(Math.PI * beam) * 0.9} />}

      {/* the card, or the two copies it splits into */}
      {split < 0.999 && (
        <TokenCard uid={UID} x={CX} y={CY + bob} scale={lerp(0.9, 0.95, s.get(a.cardIn))} opacity={s.get(a.cardIn) * (split > 0 ? 0 : 1)} word={WORD} smudge={s.get(a.smudge)} flat={s.get(a.flat)} lit={0.4} />
      )}
      {split < 0.999 && <Note uid={UID} x={preNote.x} y={preNote.y + bob * 0.5} w={120 * preNote.s} h={84 * preNote.s} rot={10 * (1 - clamp01(noteU - 1))} opacity={preNote.o} />}
      {split > 0.001 && pairO > 0.002 && (
        <g opacity={pairO}>
          {/* the glow of each copy once they are told apart */}
          {s.get(c.drop) > 0.01 && (
            <>
              <ellipse cx={lx} cy={pY} rx={170 * sc} ry={230 * sc} fill={`url(#${UID}-glow)`} opacity={s.get(c.drop)} />
              <ellipse cx={rx} cy={pY} rx={170 * sc} ry={230 * sc} fill={`url(#${UID}-amberglow)`} opacity={s.get(c.drop) * 0.7} />
            </>
          )}
          <TokenCard uid={UID} x={lx} y={pY} scale={sc} word={WORD} paper={leftPaper} lit={0.35} />
          <TokenCard uid={UID} x={rx} y={pY} scale={sc} word={WORD} paper={rightPaper} lit={0.35} />
          <GlassCase uid={UID} x={lx} y={pY} w={280 * sc} h={380 * sc} close={caseC} lit={s.get(c.drop) * 0.6} />
          {/* the note: dropping onto the note copy, and in the same blend, onto both */}
          {(() => {
            const nO = clamp01(onR * 1.5);
            const ny = lerp(pY - 230 * sc, pY + 95 * sc, onR);
            const nx = lerp(rx + 90 * sc, rx, onR);
            const ns = 0.95 * sc * (1 + 0.35 * clamp01(ghost - 1));
            return (
              <>
                {blend > 0.01 && <Note uid={UID} x={lx} y={pY + 95 * sc} w={120 * sc * 0.95} h={84 * sc * 0.95} opacity={blend} glow={0.5} />}
                {nO > 0.01 && <Note uid={UID} x={nx} y={ny} w={120 * ns} h={84 * ns} rot={8 * (1 - onR)} opacity={nO * (1 - 0.55 * pull)} glow={0.9} />}
              </>
            );
          })()}
          <Label x={lx} y={lblY} text="clean copy" size={30} color={CLEAN} opacity={s.get(b.lblC)} />
          <Label x={rx} y={lblY} text="note copy" size={30} color={AMBER} opacity={s.get(b.lblN)} />
          <Label x={(lx + rx) / 2} y={lblY + 46} text="Recurloop" size={36} weight={700} color={AMBER} opacity={s.get(b.lblRec)} />
          <Label x={(lx + rx) / 2} y={lblY} text="same blend" size={30} color={LABEL} opacity={s.get(b.lblBlend)} />
        </g>
      )}
      {/* tweezers: pulling the note back out of the blend only half works */}
      {pull > 0.01 && <Tweezers x={rx + 20 * pull} y={pY + 95 * sc - 150 * pull} open={1 - clamp01(pull * 2)} opacity={clamp01(pull * 3) * pairO} noteO={0.55 * pull} uid={UID} sc={sc} />}
      {/* the clean copy's ghost: it lifts off its sheet, slides onto the note copy and settles there, then fades */}
      {ghost > 0.002 && ghost < 2 && (
        <TokenCard uid={UID} x={ghost < 1 ? lerp(lx, rx, ghost) : rx} y={pY - (ghost < 1 ? bump(ghost) * 40 : 0)} scale={sc} word="" paper={CLEAN} opacity={(ghost < 1 ? 0.55 * clamp01(ghost * 4) : 0.55 * (2 - ghost)) * pairO} />
      )}
      {/* the minus, standing between the two sheets */}
      {s.get(b.minus) > 0.002 && (
        <g opacity={s.get(b.minus) * pairO} transform={`translate(${(lx + rx) / 2} ${pY - 6})`}>
          <circle r={30} fill="#11141b" stroke={CLEAN} strokeWidth={3} />
          <rect x={-17} y={-4.5} width={34} height={9} rx={4.5} fill="#e9eef5" />
        </g>
      )}

      {/* before and after: the note against the token */}
      <BeforeAfter before={s.get(b.before)} after={s.get(b.after)} ratio={s.get(b.ratio)} opacity={s.get(b.bars)} />

      {/* the comparison: the note dial at 56.4, and the other designs beneath its line */}
      <Comparison uid={UID} big={s.get(b.big) * (1 - s.get(b.rowsOut))} v={s.get(b.bigV)} top={s.get(b.top)} rows={s.get(b.rows)} />

      {/* the learning signal, as arrows to scale */}
      <Arrows uid={UID} o={1 - s.get(c.arOut)} head={s.get(c.arHead)} rows={s.get(c.arRows)} rowM={s.get(c.rowM)} draws={[s.get(c.arB), s.get(c.arC), s.get(c.arM)]} worst={s.get(c.worst)} />

      {/* two probe beams: the clean copy read out to the token dial, the note copy to the note dial */}
      <ProbeBeam u={s.get(c.beamT)} out={s.get(c.beamOut)} from={lx - 100 * sc} to={TDX + 18} y={pY - 40} color={CLEAN} />
      <ProbeBeam u={s.get(c.beamN)} out={s.get(c.beamOut)} from={rx + 100 * sc} to={NDX - 18} y={pY + 40} color={AMBER} />

      <Label x={CX} y={lblY + 4} text="smallest model" size={30} opacity={s.get(c.smallLbl)} />
    </g>
  );
}

/** A beam of light sweeping across both copies to one dial. */
function ProbeBeam({ u, out, from, to, y, color }: { u: number; out: number; from: number; to: number; y: number; color: string }) {
  if (u <= 0.002 || out >= 0.999) return null;
  const head = lerp(from, to, u);
  const o = 1 - out;
  // the beam ends in the dial's hub, then stays as a thin line while its reading is shown
  const toY = DY;
  const yy = (x: number) => lerp(y, toY, clamp01((x - from) / (to - from)) ** 3);
  const n = 24;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const x = lerp(from, head, i / n);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${yy(x).toFixed(1)}`;
  }).join(' ');
  return (
    <g opacity={o}>
      <path d={pts} fill="none" stroke={color} strokeOpacity={u < 1 ? 0.3 : 0.14} strokeWidth={20} strokeLinecap="round" />
      <path d={pts} fill="none" stroke={color} strokeOpacity={u < 1 ? 1 : 0.7} strokeWidth={4} strokeLinecap="round" />
      {u < 0.999 && <circle cx={head} cy={yy(head)} r={11} fill="#ffffff" opacity={0.9} />}
    </g>
  );
}

function Tweezers({ uid, x, y, open, opacity, noteO, sc }: { uid: string; x: number; y: number; open: number; opacity: number; noteO: number; sc: number }) {
  if (opacity <= 0.002) return null;
  const a = 6 + 10 * open;
  return (
    <g opacity={opacity}>
      <Note uid={uid} x={x} y={y + 6} w={110 * sc} h={78 * sc} rot={8} opacity={noteO} glow={0.4} />
      <g transform={`translate(${x} ${y - 20})`} stroke="#d9dde4" strokeWidth={5} strokeLinecap="round">
        <line x1={0} y1={-150} x2={-a} y2={0} />
        <line x1={0} y1={-150} x2={a} y2={0} />
      </g>
    </g>
  );
}

function BeforeAfter({ before, after, ratio, opacity }: { before: number; after: number; ratio: number; opacity: number }) {
  if (opacity <= 0.002 || before <= 0.002) return null;
  const pair = (x: number, noteH: number, u: number, names: boolean) => (
    <g>
      <rect x={x - 58} y={BAR_BASE - TOK_H * u} width={42} height={TOK_H * u} rx={5} fill={IVORY} />
      <rect x={x + 16} y={BAR_BASE - noteH * u} width={42} height={noteH * u} rx={5} fill={AMBER} />
      {names && (
        <>
          <text x={x - 37} y={BAR_BASE + 30} textAnchor="middle" fontSize={21} fill={IVORY} fontWeight={600}>
            token
          </text>
          <text x={x + 37} y={BAR_BASE + 30} textAnchor="middle" fontSize={21} fill={AMBER} fontWeight={600}>
            note
          </text>
        </>
      )}
    </g>
  );
  return (
    <g opacity={opacity} fontFamily={ui}>
      <g opacity={before}>
        {pair(900, NOTE_H0, before, true)}
        <text x={900} y={BAR_BASE + 64} textAnchor="middle" fontSize={24} fill={DIM} fontWeight={600}>
          before
        </text>
      </g>
      {after > 0.002 && (
        <g opacity={clamp01(after * 2)}>
          {pair(1090, lerp(NOTE_H0, NOTE_H0 * 2.2, after), 1, false)}
          <text x={1090} y={BAR_BASE + 64} textAnchor="middle" fontSize={24} fill={DIM} fontWeight={600}>
            after
          </text>
        </g>
      )}
      {ratio > 0.002 && (
        <g opacity={ratio} fill={AMBER} fontWeight={700}>
          <text x={1090} y={BAR_BASE - TOK_H - 70} textAnchor="end" fontSize={84}>
            2.2
          </text>
          <text x={1100} y={BAR_BASE - TOK_H - 70} textAnchor="start" fontSize={36}>
            times
          </text>
        </g>
      )}
    </g>
  );
}

function Comparison({ uid, big, v, top, rows }: { uid: string; big: number; v: number; top: number; rows: number }) {
  if (big <= 0.002) return null;
  const lineX = ROW_X + 56.4 * ROW_PX;
  return (
    <g opacity={big} fontFamily={ui}>
      <Dial x={BIG_DIAL.x} y={BIG_DIAL.y} r={BIG_DIAL.r} value={v} label="note read-back" shown={v > 56 ? '56.4%' : null} color={AMBER} caption={CAPTION} numY={84} />
      {/* the clean copy's row and its line, the level the others stay under */}
      <g opacity={top}>
        <DesignGlyph uid={uid} kind="recurloop" x={ROW_X - 236} y={ROW_Y0 - 8} s={0.16} />
        <text x={ROW_X - 16} y={ROW_Y0} textAnchor="end" fontSize={26} fontWeight={600} fill={CLEAN}>
          clean copy
        </text>
        <rect x={ROW_X} y={ROW_Y0 - 20} width={56.4 * ROW_PX * clamp01(v / 56.4)} height={26} rx={5} fill={AMBER} />
        {v > 56 && (
          <text x={lineX + 12} y={ROW_Y0 + 2} fontSize={28} fontWeight={700} fill={AMBER}>
            56.4
          </text>
        )}
        {v > 56 && <line x1={lineX} x2={lineX} y1={ROW_Y0 + 14} y2={ROW_Y0 + 4 * ROW_DY + 6} stroke={AMBER} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="6 6" />}
      </g>
      {ROWS.map((r, i) => {
        const u = stag(rows / 4, i, 4, 0.6);
        if (u <= 0.002) return null;
        const y = ROW_Y0 + (i + 1) * ROW_DY;
        return (
          <g key={r.name} opacity={u} transform={`translate(${(1 - u) * 40} 0)`}>
            <text x={ROW_X - 16} y={y} textAnchor="end" fontSize={24} fontWeight={600} fill={LABEL}>
              {r.name}
            </text>
            {r.v != null ? (
              <>
                <rect x={ROW_X} y={y - 19} width={r.v * ROW_PX * u} height={26} rx={5} fill={LABEL} opacity={0.7} />
                <text x={ROW_X + r.v * ROW_PX - 10} y={y + 1} textAnchor="end" fontSize={22} fontWeight={700} fill="#14161c" opacity={clamp01(u * 2 - 1)}>
                  {r.txt}
                </text>
              </>
            ) : (
              <text x={ROW_X} y={y + 1} fontSize={24} fontWeight={600} fill={DIM}>
                {r.txt}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Arrows({ uid, o, head: headO, rows, rowM, draws, worst }: { uid: string; o: number; head: number; rows: number; rowM: number; draws: number[]; worst: number }) {
  if (o <= 0.002 || (rows <= 0.002 && headO <= 0.002)) return null;
  // a small loss ruler under the grey tile; on [worst loss] its marker lands at the bad end
  const rY = AR_Y[2] + 78;
  const rx0 = AR_X - 205;
  const rx1 = AR_X - 55;
  const wl = clamp01(worst * 2);
  const wm = clamp01(worst * 2 - 1);
  return (
    <g opacity={o} fontFamily={ui}>
      <text x={CX} y={86} textAnchor="middle" fontSize={34} fontWeight={600} fill={LABEL} opacity={headO}>
        learning signal, two steps back
      </text>
      {wl > 0.002 && rowM > 0.002 && (
        <g opacity={wl}>
          <line x1={rx0} x2={rx1} y1={rY} y2={rY} stroke={LABEL} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
          <line x1={rx0} x2={rx0} y1={rY - 7} y2={rY + 7} stroke={LABEL} strokeOpacity={0.55} strokeWidth={2} />
          <line x1={rx1} x2={rx1} y1={rY - 7} y2={rY + 7} stroke={LABEL} strokeOpacity={0.55} strokeWidth={2} />
          <text x={rx0} y={rY + 30} textAnchor="middle" fontSize={20} fontWeight={600} fill={DIM}>
            better
          </text>
          <text x={rx1} y={rY + 30} textAnchor="middle" fontSize={20} fontWeight={600} fill={TROUBLE}>
            worse
          </text>
          <text x={rx0 - 14} y={rY + 7} textAnchor="end" fontSize={22} fontWeight={600} fill={LABEL}>
            loss
          </text>
          <path d={`M${rx1 - 10} ${rY - 22 - (1 - wm) * 36} L${rx1 + 10} ${rY - 22 - (1 - wm) * 36} L${rx1} ${rY - 5 - (1 - wm) * 36} Z`} fill={TROUBLE} opacity={wm} />
        </g>
      )}
      {ARROWS.map((ar, i) => {
        const ro = i === 2 ? rowM : rows;
        if (ro <= 0.002) return null;
        const y = AR_Y[i];
        const L = ar.v * AR_PX;
        const d = clamp01(draws[i]);
        const x1 = AR_X + L; // tail
        const xe = lerp(x1, AR_X, d); // head moves back toward the design
        const head = 22;
        return (
          <g key={ar.name} opacity={ro}>
            <DesignGlyph uid={uid} kind={ar.kind} x={AR_X - 130} y={y} s={0.26} />
            <text x={AR_X} y={y - 30} fontSize={26} fontWeight={600} fill={ar.color === MUDDY ? LABEL : ar.color}>
              {ar.name}
            </text>
            {d > 0.002 && (
              <g>
                <line x1={x1} x2={xe + head * 0.8} y1={y} y2={y} stroke={ar.color} strokeWidth={14} strokeLinecap="butt" />
                <path d={`M${xe} ${y} L${xe + head} ${y - 18} L${xe + head} ${y + 18} Z`} fill={ar.color} />
                <text x={x1 + 16} y={y + 10} fontSize={30} fontWeight={700} fill={ar.color === MUDDY ? LABEL : ar.color} opacity={clamp01(d * 3 - 2)}>
                  {ar.v.toFixed(2)}%
                </text>
              </g>
            )}
            {i === 2 && worst > 0.002 && (
              <text x={x1 + 140} y={y + 10} fontSize={30} fontWeight={700} fill={TROUBLE} opacity={worst}>
                worst loss
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;
