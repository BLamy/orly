// Voices It Never Heard, chapter 4: AASIST4's wall fills from 42 datasets; of fifteen released detectors, some trained
// on the test sets (six have no full score), and the best one scored on all of them errs 16% against AASIST4's 4%;
// then its weak spots (filtered fakes, stitched speech, commercial voices, a cutoff that has to be re-tuned: 1 real
// voice in 6 called fake); the answer, with a separate card for AASIST3 and language; and the sister's call, an
// example, returns to a ring that has not met its maker.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CastDefs,
  CutoffBar,
  CutoffTag,
  DIM,
  DotGrid,
  FAKE,
  Handset,
  INK,
  Label,
  Passes,
  REAL,
  RING,
  Ribbon,
  Ring,
  RingGhost,
  SLOTS,
  VerdictTag,
  clamp,
  lerp,
  mix,
  ringGeo,
  rowLeft,
  slotCenter,
  smooth,
  span,
  stag,
  verdictAt,
  verdictY,
} from './cast';
import type { Pass, Tile } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'voices-it-never-heard-4';
const D = voice.duration;
const THETA4 = (44 * Math.PI) / 180;
const RX = 560;
const RY = 300;

// ── the wall: every maker but the sister's ──
const SISTER = 3;
const ALLOWED = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
const WALL = Array.from({ length: SLOTS }, (_, k) => ALLOWED[(k * 5 + Math.floor(k / 3)) % ALLOWED.length]);
const DIM_ROWS = (k: number) => k >= 6 && k < 18;
const PAID_SLOT = 13;
const FILTER_SLOT = 25;
const SIS_SLOT = 19;
const BEST_TILES = [7, 19, 22, 31];

const LANGS = ['a', 'я', 'あ', 'ह', 'ب', '中', 'ñ', 'Ω', '한', 'ü', 'ש', 'ก'];

// ── line 1: fifteen released detectors, five by three; six trained on some of the test sets ──
// TRAINED_ON_TESTS: the six with no full score (trained on some test sets, or no result on them)
const LINEUP = Array.from({ length: 15 }, (_, i) => ({ x: 852 + (i % 5) * 84, y: 166 + Math.floor(i / 5) * 112 }));
const LINE_K = 0.16;
const TRAINED_ON_TESTS = [1, 4, 6, 9, 11, 13];
const BEST = 7;

// ── clips ──
const tFool = voice.after(3, 'target system') + 0.1;
const tUnit = voice.on(4, 'hardest');
const tOpen = voice.on(5, 'OpenAI');
// the paid clip reaches the ring a beat into "OpenAI's", so its tag holds through "voices"
const tPaid = tOpen + 0.35;
const tResearch = voice.on(5, 'research');
const stitchAt = voice.on(4, 'stitched');
const WAIT_X = 190;
const PAID_Y = [205, 300, 395];

const testStream: Pass[] = Array.from({ length: 6 }, (_, i) => ({
  t: voice.on(1, 'fifteen') + 0.5 + i * 0.32,
  kind: i % 2 ? 'real' : ALLOWED[i * 2],
  verdict: i % 2 ? 'real' : 'fake',
  quiet: true,
  w: 120,
  h: 20,
  speed: 560,
  to: 780,
  seed: 140 + i,
}));
// line 6: six real voices; with the cutoff fixed in advance, one of them is called fake. The five it gets right leave
// the ring dark (no mint glow while the line says real voices are called fake); the one it gets wrong flashes amber.
const realAt = voice.on(6, 'one in six') - 0.1;
const realRow: Pass[] = Array.from({ length: 6 }, (_, i) => {
  const wrong = i === 3;
  return {
    t: realAt + 0.25 + i * 0.32,
    kind: 'real',
    verdict: wrong ? 'fake' : null,
    wrong,
    quiet: !wrong,
    w: 120,
    h: 22,
    speed: 560,
    to: RX + 220,
    seed: 180 + i,
  } satisfies Pass;
});
// line 8: met — caught; never met — slips through; the missing kind filled in — caught
const tMet = voice.on(8, 'reliable') + 0.5;
const tUnmet = voice.on(8, 'hadn') + 0.1;
const tFilled = voice.on(8, 'can#2') + 0.05;
// the two tiles on the wall in line 8: one maker it met, one it never met (the same kind that is filled in at the end)
const MET_SLOT = 10;
const MET_MAKER = ALLOWED[3];
const DASH_SLOT = 28;
const NEW_KIND = 9;
const COPIES = [4, 7, 13, 16, 1, 22];
const PASSES: Pass[] = [
  ...testStream,
  { t: tFool, kind: 6, verdict: 'real', wrong: true, w: 240, sheen: 1, to: RX + 220, seed: 121 },
  ...realRow,
  { t: tMet, kind: ALLOWED[3], verdict: 'fake', w: 230, to: RX + 220, seed: 126 },
  { t: tUnmet, kind: NEW_KIND, verdict: 'real', wrong: true, w: 230, to: RX + 220, seed: 127 },
  { t: tFilled, kind: NEW_KIND, verdict: 'fake', w: 230, to: RX + 220, seed: 125 },
];
// drawn by hand (they wait before passing), but they light the ring like the rest
const HELD: Pass[] = [
  { t: tUnit, kind: 'real', verdict: 'real', wrong: true },
  { t: tPaid, kind: 8, verdict: 'real', wrong: true },
];
const VERDICTS = [...PASSES, ...HELD];

// ── right column ──
const CXR = 1030;
const BAR_Y0 = -95;

// line 5: paid voice services against research systems, on one scale (per cent error)
const SVC_X0 = 870;
const SVC_U = 24;
const SERVICES = [
  { name: 'OpenAI 13.8%', v: 13.8 },
  { name: 'Voicemaker 11.9%', v: 11.9 },
  { name: 'ElevenLabs 9.5%', v: 9.5 },
  { name: 'SpeechGen 8.7%', v: 8.7 },
];
const SVC_Y = (i: number) => 150 + i * 62;

// line 7: the weak spots as four small tiles in a column beside the ring: a picture, a name, a reason
const TILE_X = 846;
const TILE_W = 136;
const TILE_H = 76;
const TEXT_X = 930;
const TILE_Y = [140, 232, 324, 420];
const TILES = [
  { name: 'commercial voices:', why: 'thin in training data', gap: true },
  { name: 'filtered fakes:', why: 'not covered by training tricks', gap: true },
  { name: 'stitched speech:', why: 'no marks to find', gap: false },
  { name: 'fixed cutoff:', why: 're-tune on local speech', gap: false },
];

// line 8: the strip on the right, the paper's Piper result for one released detector
const STRIP_X = 880;
const STRIP_W = 300;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — 42 datasets, many languages, AASIST4
  const fill = ch('fill');
  const n42 = ch('n42');
  const langs = ch('langs');
  const name = ch('name');
  tl.tween(fill, 1, { at: voice.on(0, '42') - 0.05, dur: 1.8, ease: ease.move });
  tl.tween(n42, 1, { at: voice.on(0, '42') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(langs, 1, { at: voice.on(0, 'many languages') - 0.05, dur: 1.0, ease: ease.enter });
  tl.tween(name, 1, { at: voice.on(0, 'AASIST4') - 0.05, dur: 0.6, ease: ease.pop });

  // 1 — fifteen released detectors line up; six had trained on some of the test sets (keyed); AASIST4 kept apart
  const langsOut = ch('langsOut');
  const lineup = ch('lineup');
  const n15 = ch('n15');
  const six = ch('six');
  const apart = ch('apart');
  tl.tween(langsOut, 1, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(n42, 0, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(lineup, 1, { at: voice.on(1, 'fifteen') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(n15, 1, { at: voice.on(1, 'fifteen') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(six, 1, { at: voice.on(1, 'some had trained') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(apart, 1, { at: voice.on(1, 'some had trained') + 0.3, dur: 0.6, ease: ease.enter });

  // 2 — the pair forms as the line begins; both grids, with the cutoff they are read at; 16%, then 4
  const pair = ch('pair');
  const g16 = ch('g16');
  const r16 = ch('r16');
  const n16 = ch('n16');
  const g4 = ch('g4');
  const r4 = ch('r4');
  const n4 = ch('n4');
  const ownCut = ch('ownCut');
  tl.tween(pair, 1, { at: voice.at(2) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(g16, 1, { at: voice.at(2) + 0.5, dur: 1.2, ease: ease.enter });
  tl.tween(g4, 1, { at: voice.at(2) + 0.8, dur: 1.2, ease: ease.enter });
  tl.tween(ownCut, 1, { at: voice.at(2) + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(r16, 16, { at: voice.on(2, '16') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n16, 1, { at: voice.on(2, '16') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(r4, 4, { at: voice.on(2, '4') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(n4, 1, { at: voice.on(2, '4') - 0.05, dur: 0.5, ease: ease.pop });

  // 3 — weak spots: fakes filtered to fool a target system, 11% against 7%
  const unpair = ch('unpair');
  const dimCorner = ch('dimCorner');
  const filt = ch('filt');
  const g11 = ch('g11');
  const r11 = ch('r11');
  const g7 = ch('g7');
  const r7 = ch('r7');
  const n11 = ch('n11');
  const n7 = ch('n7');
  tl.tween(n11, 1, { at: voice.on(3, '11') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(n7, 1, { at: voice.on(3, '7') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(unpair, 1, { at: voice.on(3, 'weak spots') - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(dimCorner, 1, { at: voice.on(3, 'weak spots'), dur: 0.8, ease: ease.enter });
  tl.tween(filt, 1, { at: voice.on(3, 'filtered') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(g11, 1, { at: voice.on(3, 'one test') - 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(r11, 11, { at: voice.on(3, '11') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(g7, 1, { at: voice.on(3, 'against') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(r7, 7, { at: voice.on(3, '7') - 0.05, dur: 0.4, ease: ease.enter });

  // 4 — stitched from real snippets: unit selection; on "hardest single fake" its own figure, with 11 and 7 for scale
  const out3 = ch('out3');
  const stitch = ch('stitch');
  const unitLbl = ch('unitLbl');
  const worst = ch('worst');
  const scale = ch('scale');
  tl.tween(out3, 1, { at: voice.on(4, 'snippets'), dur: 0.6, ease: ease.enter });
  tl.tween(dimCorner, 0, { at: voice.at(4), dur: 0.8, ease: ease.enter });
  tl.tween(stitch, 1, { at: stitchAt - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(unitLbl, 1, { at: voice.on(4, 'unit selection') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(worst, 1, { at: voice.on(4, 'hardest') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(scale, 1, { at: voice.on(4, 'single') - 0.05, dur: 0.6, ease: ease.enter });

  // 5 — paid services; four bars on one scale; research systems, short and grey
  const paid = ch('paid');
  const bars = ch('bars');
  const resBar = ch('resBar');
  tl.tween(unitLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(worst, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(scale, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(paid, 1, { at: voice.on(5, 'Commercial') - 0.05, dur: 1.0, ease: ease.enter });
  tl.tween(bars, 1, { at: tOpen - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(resBar, 1, { at: tResearch - 0.05, dur: 0.6, ease: ease.move });

  // 6 — a cutoff tuned per set; locked in advance; on ASVspoof 5, one real voice in six called fake
  const paidOut = ch('paidOut');
  const cutoff = ch('cutoff');
  const tuned = ch('tuned');
  const strike = ch('strike');
  const fixedLbl = ch('fixedLbl');
  const setName = ch('setName');
  const oneIn6 = ch('oneIn6');
  tl.tween(paidOut, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(cutoff, 1, { at: voice.on(6, 'cutoff') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(tuned, 1, { at: voice.on(6, 'tuned') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(6, 'Lock') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(fixedLbl, 1, { at: voice.on(6, 'Lock') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(setName, 1, { at: voice.on(6, 'ASVspoof') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(oneIn6, 1, { at: voice.on(6, 'one in six') - 0.05, dur: 0.6, ease: ease.pop });

  // 7 — the weak spots together, as four tiles, each on its own words
  const realOut = ch('realOut');
  const in6Out = ch('in6Out');
  const tile = [ch('tile0'), ch('tile1'), ch('tile2'), ch('tile3')];
  const in6Tag = ch('in6Tag');
  const barSlide = ch('barSlide');
  const gaps = ch('gaps');
  tl.tween(realOut, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(in6Out, 1, { at: voice.on(7, 'Commercial') - 0.35, dur: 0.4, ease: ease.enter });
  tl.tween(tile[0], 1, { at: voice.on(7, 'Commercial') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(tile[1], 1, { at: voice.on(7, 'filtered') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(gaps, 1, { at: voice.on(7, 'gaps') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(tile[2], 1, { at: voice.on(7, 'Stitched') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(tile[3], 1, { at: voice.on(7, 'fixed cutoff') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(in6Tag, 1, { at: voice.on(7, 'fixed cutoff') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(barSlide, 1, { at: voice.on(7, 're-tuning') - 0.05, dur: 0.8, ease: ease.move });

  // 8 — the four tiles slide down into two on the wall: met (caught), never met (missed); a strip on languages;
  // copies of the met tile pile up and the gap stays dark; the missing kind fills it and is caught
  const tilesDown = ch('tilesDown');
  const clear7 = ch('clear7');
  const known = ch('known');
  const metLbl = ch('metLbl');
  const unmetLbl = ch('unmetLbl');
  const strip = ch('strip');
  const copies = ch('copies');
  const fillGaps = ch('fillGaps');
  tl.tween(tilesDown, 1, { at: voice.at(8) - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(clear7, 1, { at: voice.at(8) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(known, 1, { at: voice.on(8, 'reliable') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(metLbl, 1, { at: voice.on(8, 'reliable') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(unmetLbl, 1, { at: voice.on(8, 'not on most') - 0.05, dur: 0.5, ease: ease.enter });
  // the AASIST3 card comes up in the quiet after the line's last word and stays for the whole quiet; the two tiles'
  // names make room for it as it comes (their line is over)
  tl.tween(strip, 1, { at: voice.end(8) + 0.05, dur: 0.6, ease: ease.enter });
  const tileLblOut = ch('tileLblOut');
  tl.tween(tileLblOut, 1, { at: voice.end(8) + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(8, "can't close") - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(fillGaps, 1, { at: voice.on(8, 'missing kind') - 0.05, dur: 0.6, ease: ease.pop });

  // 9 — the sister's call returns; the closing line in full; her ribbon stops at the edge of the empty slot
  const end8 = ch('end8');
  const center = ch('center');
  const sister = ch('sister');
  const toSlot = ch('toSlot');
  const metGlow = ch('metGlow');
  const unsure = ch('unsure');
  const moral = ch('moral');
  const moral2 = ch('moral2');
  const nextLbl = ch('nextLbl');
  const exampleLbl = ch('exampleLbl');
  tl.tween(end8, 1, { at: voice.at(9) - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(center, 1, { at: voice.at(9) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(sister, 1, { at: voice.on(9, 'sister') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(exampleLbl, 1, { at: voice.on(9, 'only an example') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(toSlot, 1, { at: voice.on(9, 'detector') - 0.05, dur: voice.on(9, 'usually') - voice.on(9, 'detector') + 0.3, ease: ease.move });
  tl.tween(moral, 1, { at: voice.on(9, 'In this study') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(moral2, 1, { at: voice.on(9, 'usually') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(metGlow, 1, { at: voice.on(9, 'makers') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(metGlow, 0.25, { at: voice.on(9, 'usually') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(unsure, 1, { at: voice.on(9, 'usually') - 0.05, dur: 0.6, ease: ease.enter });
  // the two lines under the ring are in place before the last word ends, so the closing picture is complete on it
  tl.tween(nextLbl, 1, { at: voice.on(9, 'not on the rest') - 0.05, dur: 0.45, ease: ease.enter });

  return {
    tl, clock, fill, n42, langs, name, langsOut, lineup, n15, six, apart, pair, g16, r16, n16, g4, r4, n4, ownCut,
    unpair, dimCorner, filt, g11, r11, g7, r7, n11, n7, out3, stitch, unitLbl, worst, scale, paid, bars, resBar,
    paidOut, cutoff, tuned, strike, fixedLbl, setName, oneIn6, realOut, in6Out, tile, in6Tag, barSlide, gaps,
    tilesDown, clear7, known, metLbl, unmetLbl, strip, copies, fillGaps, tileLblOut, end8, center, sister, toSlot, metGlow,
    unsure, moral, moral2, nextLbl, exampleLbl,
  };
}
const scene = buildScene();

function Reading({ x, sub, name, n, color, opacity, nOpacity }: { x: number; sub?: string; name: string; n: string; color: string; opacity: number; nOpacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      {sub && (
        <Label x={x} y={130} size={22} color={DIM} weight={500}>
          {sub}
        </Label>
      )}
      <Label x={x} y={164} size={28} color={INK}>
        {name}
      </Label>
      <Label x={x} y={238} size={64} weight={700} color={color} opacity={nOpacity}>
        {n}
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(S.clock);
  const phase = clock * 0.9;
  const theta = THETA4 + 0.035 * Math.sin(clock * 0.3);
  const geo = ringGeo(theta);
  const verdict = verdictAt(VERDICTS, clock);

  // ── ring position: alone, then paired, then alone, then centred and a little smaller for the last line ──
  const pair = smooth(v(S.pair)) * (1 - smooth(v(S.unpair)));
  const center = smooth(v(S.center));
  const rx = lerp(lerp(RX, 770, pair), 640, center);
  const ry = lerp(RY, 292, center);
  const rk = lerp(lerp(1, 0.62, pair), 0.78, center);

  // ── the wall ──
  const fill = v(S.fill);
  const dimCorner = v(S.dimCorner);
  const clear7 = 1 - v(S.clear7);
  const gaps = v(S.gaps) * clear7;
  const known = v(S.known) * (1 - v(S.end8));
  const fillGaps = v(S.fillGaps);
  const copies = v(S.copies);
  const end8 = v(S.end8);
  const metGlow = v(S.metGlow);
  const dashOn = smooth(span(v(S.tilesDown), 0.5, 1)) * (1 - fillGaps);
  const tiles: Tile[] = WALL.map((maker0, k) => {
    let maker = maker0;
    let a = smooth(stag(fill, k, SLOTS, 12));
    let lit = 0.15 + 0.1 * Math.sin(clock * 1.1 + k);
    let ghost = 0;
    let hole = 0;
    if (DIM_ROWS(k)) a *= 1 - 0.6 * dimCorner;
    if (k === PAID_SLOT || k === FILTER_SLOT) {
      a *= 1 - gaps;
      ghost = gaps;
    }
    // line 8: the tile it met, lit; the tile it never met, a dashed gap until the missing kind fills it
    if (k === MET_SLOT) {
      maker = MET_MAKER;
      lit = Math.max(lit, 0.9 * known * (0.85 + 0.15 * Math.sin(clock * 3)));
    }
    if (k === DASH_SLOT) {
      maker = NEW_KIND;
      a *= 1 - dashOn;
      hole = dashOn;
      if (fillGaps > 0) lit = Math.max(lit, fillGaps * (1 - span(clock, voice.on(8, 'missing') + 1.2, voice.on(8, 'missing') + 3)));
    }
    const ci = COPIES.indexOf(k);
    if (ci >= 0 && copies > 0) {
      const u = smooth(stag(copies, ci, COPIES.length, 2));
      if (u > 0.5) {
        maker = MET_MAKER;
        lit = Math.max(lit, 0.95 * (1 - span(clock, voice.on(8, "can't close") + 1.4, voice.on(8, "can't close") + 3)));
      }
    }
    if (k === SIS_SLOT) {
      a *= 1 - end8;
      hole = Math.max(hole, end8);
    } else if (metGlow > 0) lit = Math.max(lit, 0.75 * metGlow * (0.8 + 0.2 * Math.sin(clock * 3 + k)));
    return { k, maker, a, lit, ghost, hole };
  });


  // undecided: the rim drifts between mint and amber
  const unsure = v(S.unsure);
  const drift = 0.5 + 0.5 * Math.sin(clock * 2.4);
  const flash = Math.max(verdict.amt, unsure * 0.45);
  const flashColor = verdict.amt > unsure * 0.45 ? verdict.color : mix(REAL, FAKE, drift);

  // ── cutoff: on the ring, tuned per set, then locked in advance ──
  const realOn = 1 - v(S.realOut);
  const cutoff = v(S.cutoff) * realOn;

  // ── the lineup of fifteen ──
  const lineup = v(S.lineup) * (1 - smooth(v(S.pair)));
  const six = v(S.six);
  const firstNa = LINEUP[TRAINED_ON_TESTS[0]];

  // ── pair grids ──
  const pairOn = pair;
  const leftX = lerp(RX, 200, pair);
  // the best released detector leaves the lineup to stand beside AASIST4
  const bestFrom = LINEUP[BEST];
  const bestX = lerp(bestFrom.x, leftX, smooth(v(S.pair)));
  const bestY = lerp(bestFrom.y, RY, smooth(v(S.pair)));
  const bestK = lerp(LINE_K, rk, smooth(v(S.pair)));

  // ── clips drawn by hand ──
  const stitch = v(S.stitch);
  const unitX = clock < tUnit - (rx - WAIT_X) / 330 ? WAIT_X : rx + (clock - tUnit) * 330;
  const unitOn = stitch > 0 && unitX < rx + 220;
  const paid = v(S.paid) * (1 - v(S.paidOut));
  const openX = clock < tPaid - (rx - 180) / 330 ? 180 : rx + (clock - tPaid) * 330;
  const sister = smooth(v(S.sister));
  const out3 = 1 - v(S.out3);
  // the filtered fake waits at the left with its tag, then goes through on "target system"
  const filt = v(S.filt);
  const filtX = clock < tFool - (rx - WAIT_X) / 330 ? WAIT_X : rx + (clock - tFool) * 330;

  // line 8: where the two wall tiles are, for the tiles sliding down and for the labels beside them
  const [dsx, dsy] = slotCenter(geo, DASH_SLOT);
  const [mlx, mly] = rowLeft(geo, Math.floor(MET_SLOT / 3) + 0.5);
  const [dlx, dly] = rowLeft(geo, Math.floor(DASH_SLOT / 3) + 0.5);
  const [msx, msy] = slotCenter(geo, MET_SLOT);
  const down = smooth(v(S.tilesDown));

  // line 9: the sister's ribbon drifts in, then toward the empty slot, and stops at its edge
  const [ssx, ssy] = slotCenter(geo, SIS_SLOT);
  const toSlot = smooth(v(S.toSlot));
  const sisW = lerp(250, 110, toSlot);
  const sisX = lerp(lerp(-260, 255, sister), rx + ssx * rk - sisW / 2 - 14, toSlot);
  const sisY = lerp(ry + Math.sin(clock * 1.3) * 5, ry + ssy * rk, toSlot);

  return (
    <g>
      <CastDefs id={ID} />

      {/* line 1: fifteen released detectors; six trained on some of the test sets */}
      {lineup > 0.001 &&
        LINEUP.map((p, i) => {
          if (i === BEST) return null;
          const u = smooth(stag(lineup, i, 15, 6));
          if (u <= 0) return null;
          const greyed = TRAINED_ON_TESTS.includes(i) ? six : 0;
          return (
            <g key={i} opacity={u * lineup}>
              <RingGhost cx={lerp(RX, p.x, u)} cy={lerp(RY, p.y, u)} k={lerp(0.6, LINE_K, u)} theta={theta} opacity={lerp(0.75, 0.45, greyed)} color={mix(RING, '#5d6878', greyed)} />
              <Label x={p.x} y={p.y + 48} size={20} color={DIM} weight={600} opacity={greyed}>
                n/a
              </Label>
            </g>
          );
        })}
      {/* the best of them, which becomes the left ring of the pair */}
      {(lineup > 0.001 || pairOn > 0.001) && (
        <Ring
          id={ID}
          cx={pairOn > 0.001 ? bestX : lerp(RX, bestFrom.x, smooth(stag(v(S.lineup), BEST, 15, 6)))}
          cy={pairOn > 0.001 ? bestY : lerp(RY, bestFrom.y, smooth(stag(v(S.lineup), BEST, 15, 6)))}
          k={pairOn > 0.001 ? bestK : lerp(0.6, LINE_K, smooth(stag(v(S.lineup), BEST, 15, 6)))}
          theta={theta}
          opacity={pairOn > 0.001 ? pairOn : smooth(stag(v(S.lineup), BEST, 15, 6)) * lineup}
          tiles={BEST_TILES.map((k, i) => ({ k, maker: ALLOWED[i * 2], a: 1, lit: 0.2 }))}
        />
      )}

      <Ring id={ID} cx={rx} cy={ry} k={rk} theta={theta} tiles={tiles} flash={flash} flashColor={flashColor}
        front={(g) => <CutoffBar g={g} y={BAR_Y0} draw={cutoff} />}
      >
        <g transform={`translate(0,${RY})`}>
          <Passes passes={PASSES} clock={clock} ringX={rx} phase={phase} />
        </g>
        {/* line 3: the filtered fake, with a polished sheen, waiting with its tag */}
        {filt > 0.001 && filtX < rx + 220 && (
          <Ribbon x={filtX} y={RY} w={240} kind={6} seed={121} sheen={1} phase={phase} opacity={filt * (1 - span(filtX, rx + 100, rx + 220))} />
        )}
        {/* line 4: snippets of real speech, stitched together into a fake with no marks */}
        {unitOn && (
          <g>
            {[0, 1, 2, 3].map((i) => {
              const u = smooth(stag(stitch, i, 4, 2));
              const from = [
                [-120, 120],
                [260, 560],
                [80, -80],
                [-160, 470],
              ][i];
              const w = 230 / 4;
              const x0 = unitX - 115 + w * (i + 0.5);
              const x = lerp(from[0], x0, u);
              const y = lerp(from[1], RY, u);
              return stitch < 1 ? <Ribbon key={i} x={x} y={y} w={w} h={36} kind="real" seed={200 + i} phase={phase + i} opacity={clamp(u * 3)} /> : null;
            })}
            {stitch >= 1 && (
              <Ribbon x={unitX} y={RY} w={230} h={36} kind="real" fake={1} grain={0} seed={204} phase={phase} stitched={1} opacity={1 - span(unitX, rx + 100, rx + 220)} />
            )}
          </g>
        )}
        {/* line 5: three paid services; the middle one goes through */}
        {paid > 0.001 &&
          PAID_Y.map((y, i) => {
            const moving = i === 1;
            const x = moving ? openX : 180;
            const yy = moving ? lerp(y, RY, smooth(span(clock, tOpen - 2.2, tOpen - 1.4))) : y;
            if (x > rx + 220) return null;
            return (
              <Ribbon key={i} x={lerp(-200, x, smooth(v(S.paid)))} y={yy} w={190} h={30} kind={8} seed={210 + i} phase={phase + i} sheen={1} opacity={paid * (1 - span(x, rx + 100, rx + 220))} />
            );
          })}
        {/* line 9: the sister's call, which drifts toward the slot it has never filled and stops at its edge */}
        {sister > 0 && <Ribbon x={sisX} y={sisY} w={sisW} h={lerp(50, 24, toSlot)} kind={SISTER} seed={2} phase={phase} opacity={clamp(sister * 2)} />}
      </Ring>
      <VerdictTag v={verdict} x={rx} y={verdictY(ry, rk)} opacity={1 - pairOn} />

      {/* line 0: the name, 42 datasets, many languages; line 1: kept apart from the fifteen */}
      <Label x={180} y={118} size={40} weight={700} opacity={v(S.name) * (1 - smooth(v(S.pair)))}>
        AASIST4
      </Label>
      <Label x={192} y={152} size={21} color={DIM} weight={500} opacity={v(S.apart) * (1 - smooth(v(S.pair)))}>
        kept apart from the 15 sets
      </Label>
      <g opacity={v(S.n42)}>
        <Label x={180} y={318} size={110} weight={700}>
          42
        </Label>
        <Label x={180} y={372} size={30} color={DIM}>
          datasets
        </Label>
      </g>
      {v(S.langs) > 0 && (
        <g opacity={v(S.langs) * (1 - v(S.langsOut))}>
          {LANGS.map((ch, i) => {
            const a = (i / LANGS.length) * Math.PI * 2 + clock * 0.12;
            const r = lerp(0.6, 1, smooth(stag(v(S.langs), i, LANGS.length, 4)));
            const x = RX + Math.cos(a) * 268 * r;
            const y = RY + Math.sin(a) * 235 * r;
            return (
              <g key={i}>
                <rect x={x - 19} y={y - 19} width={38} height={38} rx={8} fill="#141b26" stroke={RING} strokeOpacity={0.45} />
                <Label x={x} y={y + 9} size={24} weight={600} color={INK}>
                  {ch}
                </Label>
              </g>
            );
          })}
          <Label x={CXR} y={420} size={30} color={INK}>
            many languages
          </Label>
        </g>
      )}

      {/* line 1: fifteen, and the six, with a key for "n/a" and where chapter 1's nine sets sit */}
      <g opacity={lineup}>
        <Label x={1020} y={80} size={30} color={INK} opacity={v(S.n15)}>
          15 released detectors
        </Label>
        <Label x={1020} y={110} size={24} color={DIM} weight={500} opacity={six}>
          6 with no full score
        </Label>
        <Label x={firstNa.x} y={firstNa.y + 70} size={20} color={INK} weight={500} opacity={v(S.apart)}>
          n/a: trained on it, or no result
        </Label>
        <Label x={1020} y={466} size={20} color={DIM} weight={500} opacity={v(S.apart)}>
          the 9 sets of chapter 1 are 9 of these 15:
        </Label>
        <Label x={1020} y={490} size={20} color={DIM} weight={500} opacity={v(S.apart)}>
          none of the 15 detectors trained on them
        </Label>
      </g>

      {/* line 2: 16% and 4%, both read at each set's own cutoff */}
      <g opacity={pairOn}>
        <Reading x={leftX + 255} sub="best released, scored on all 15" name="XLSR-SLS" n="16%" color={BAD} opacity={v(S.g16)} nOpacity={v(S.n16)} />
        <DotGrid x={leftX + 255 - 81} y={268} gap={18} r={6} shown={v(S.g16)} red={v(S.r16)} />
        <Reading x={rx + 255} name="AASIST4" n="4%" color={INK} opacity={v(S.g4)} nOpacity={v(S.n4)} />
        <DotGrid x={rx + 255 - 81} y={268} gap={18} r={6} shown={v(S.g4)} red={v(S.r4)} />
        <Label x={(leftX + rx) / 2 + 255} y={474} size={22} color={DIM} weight={500} opacity={v(S.ownCut)}>
          {"error rate at each set's own cutoff"}
        </Label>
      </g>

      {/* line 3: filtered fakes 11%, the rest 7% */}
      <g opacity={out3}>
        <Reading x={CXR - 95} name="filtered fakes" n="11%" color={BAD} opacity={v(S.g11)} nOpacity={v(S.n11)} />
        <DotGrid x={CXR - 95 - 72} y={268} gap={16} r={5.5} shown={v(S.g11)} red={v(S.r11)} />
        <Reading x={CXR + 105} name="other fakes" n="7%" color={INK} opacity={v(S.g7)} nOpacity={v(S.n7)} />
        <DotGrid x={CXR + 105 - 72} y={268} gap={16} r={5.5} shown={v(S.g7)} red={v(S.r7)} />
        {/* which set: under both grids from the first frame they are there */}
        <Label x={CXR + 5} y={452} size={24} color={INK} weight={500} opacity={v(S.g11)}>
          ASVspoof 5 attacks
        </Label>
      </g>
      <g opacity={filt * (filtX === WAIT_X ? 1 : clamp(1 - (filtX - WAIT_X) / 120))}>
        <Label x={WAIT_X} y={RY + 78} size={24} color={INK} weight={500}>
          filter tuned to fool
        </Label>
        <Label x={WAIT_X} y={RY + 106} size={24} color={INK} weight={500}>
          a target system
        </Label>
      </g>

      {/* line 4: unit selection; its worst-attack figure, with the filtered-fake grids small beside it for scale */}
      <Label x={WAIT_X} y={RY + 78} size={30} color={FAKE} opacity={v(S.unitLbl) * (unitX === WAIT_X ? 1 : 0)}>
        unit selection
      </Label>
      {v(S.worst) > 0.001 && (
        <g opacity={v(S.worst)}>
          <Label x={CXR - 50} y={168} size={64} weight={700} color={BAD}>
            16.3%
          </Label>
          <Label x={CXR - 50} y={206} size={26} color={INK}>
            error: its worst attack
          </Label>
          <DotGrid x={CXR - 50 - 72} y={240} gap={16} r={5.5} shown={1} red={16} />
          <g opacity={v(S.scale)}>
            <DotGrid x={CXR + 90} y={262} gap={9} r={3.2} shown={1} red={11} />
            <DotGrid x={CXR + 90} y={376} gap={9} r={3.2} shown={1} red={7} />
            <Label x={CXR + 90 + 40} y={248} size={20} color={BAD} weight={700}>
              11%
            </Label>
            <Label x={CXR + 90 + 40} y={362} size={20} color={INK} weight={700}>
              7%
            </Label>
            <Label x={CXR} y={490} size={20} color={DIM} weight={500}>
              (11% for filtered fakes, 7% for the rest)
            </Label>
          </g>
        </g>
      )}

      {/* line 5: paid services, four bars on one scale; research systems, short and grey */}
      <Label x={180} y={128} size={30} color={INK} opacity={paid}>
        commercial services
      </Label>
      {v(S.bars) > 0.001 && (
        <g opacity={1 - v(S.paidOut)}>
          <line x1={SVC_X0} y1={SVC_Y(0) - 34} x2={SVC_X0} y2={SVC_Y(4) + 20} stroke={RING} strokeOpacity={0.4} strokeWidth={1.6} />
          {/* which group and which set, over the bars from their first frame */}
          <Label x={1022} y={84} size={22} color={INK} weight={600} opacity={clamp(v(S.bars) * 4)}>
            commercial services, VoiceWukong English
          </Label>
          {SERVICES.map((sv, i) => {
            const u = smooth(stag(v(S.bars), i, 4, 1.5));
            if (u <= 0) return null;
            return (
              <g key={sv.name} opacity={clamp(u * 2)}>
                <Label x={SVC_X0 + 10} y={SVC_Y(i) - 12} size={23} anchor="start" color={i === 0 ? FAKE : INK} weight={i === 0 ? 700 : 600}>
                  {sv.name}
                </Label>
                <line x1={SVC_X0} y1={SVC_Y(i) + 6} x2={SVC_X0 + sv.v * SVC_U * u} y2={SVC_Y(i) + 6} stroke={FAKE} strokeWidth={10} strokeLinecap="butt" opacity={i === 0 ? 1 : 0.75} />
              </g>
            );
          })}
          {v(S.resBar) > 0.001 && (
            <g opacity={v(S.resBar)}>
              <Label x={SVC_X0 + 10} y={SVC_Y(4) - 12} size={22} anchor="start" color={DIM} weight={600}>
                best five research: 1.5 to 2.0%
              </Label>
              <line x1={SVC_X0} y1={SVC_Y(4) + 6} x2={SVC_X0 + 1.5 * SVC_U * v(S.resBar)} y2={SVC_Y(4) + 6} stroke={DIM} strokeWidth={10} />
              <line x1={SVC_X0 + 1.5 * SVC_U} y1={SVC_Y(4) + 6} x2={SVC_X0 + (1.5 + 0.5 * v(S.resBar)) * SVC_U} y2={SVC_Y(4) + 6} stroke={DIM} strokeWidth={10} opacity={0.4} />
            </g>
          )}
        </g>
      )}

      {/* line 6: the cutoff's tag, struck out and fixed in advance; the set named; one real voice in six called fake */}
      {cutoff > 0.001 && (
        <g opacity={realOn}>
          <CutoffTag x={rx - 240} y={RY + BAR_Y0 + 10} name={clamp(v(S.cutoff) * 2 - 1)} tuned={v(S.tuned)} strike={v(S.strike)} />
          <Label x={rx - 240} y={RY + BAR_Y0 + 70} size={24} anchor="end" color={INK} opacity={v(S.fixedLbl)}>
            fixed in advance
          </Label>
          <Label x={rx} y={RY + 236} size={26} color={INK} opacity={v(S.setName)}>
            ASVspoof 5
          </Label>
        </g>
      )}
      {v(S.oneIn6) > 0.001 && (
        <g opacity={v(S.oneIn6) * (1 - v(S.in6Out))}>
          <Label x={CXR + 20} y={170} size={72} weight={700} color={BAD}>
            1 in 6
          </Label>
          <Label x={CXR + 20} y={208} size={26} color={INK}>
            real voices called fake,
          </Label>
          <Label x={CXR + 20} y={240} size={26} color={INK}>
            on ASVspoof 5
          </Label>
          {Array.from({ length: 6 }, (_, i) => {
            const shown = clamp((clock - realRow[i].t) / 0.2);
            const bad = i === 3;
            return (
              <circle key={i} cx={CXR + 20 + (i - 2.5) * 34} cy={282} r={11} fill={bad && shown > 0.5 ? BAD : REAL} fillOpacity={bad && shown > 0.5 ? 1 : 0.35 + 0.45 * shown} stroke={bad && shown > 0.5 ? BAD : REAL} strokeWidth={2} />
            );
          })}
        </g>
      )}

      {/* line 7: the weak spots as four tiles; line 8: they slide down into the wall's dashed gap */}
      {TILES.map((t, i) => {
        const u = smooth(v(S.tile[i]));
        if (u <= 0.001) return null;
        const goes = i === 3 ? 1 - clamp(down * 2) : 1;
        const tx = lerp(TILE_X, rx + dsx * rk, i < 3 ? down : 0) - 30 * (1 - u);
        const ty = lerp(TILE_Y[i], ry + dsy * rk, i < 3 ? down : 0);
        const sc = lerp(1, 0.25, i < 3 ? down : 0);
        const textOn = u * (1 - clamp(down * 3));
        const op = clamp(u * 1.5) * goes * (i < 3 ? 1 - smooth(span(down, 0.7, 1)) : 1);
        if (op <= 0.001) return null;
        const bs = smooth(v(S.barSlide));
        return (
          <g key={t.name} opacity={op}>
            <g transform={`translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${sc.toFixed(3)})`}>
              <rect x={-TILE_W / 2} y={-TILE_H / 2} width={TILE_W} height={TILE_H} rx={6} fill="#0c121a" stroke={t.gap ? INK : RING} strokeOpacity={t.gap ? 0.85 : 0.4} strokeWidth={1.8} strokeDasharray={t.gap ? '5 4' : undefined} />
              {i === 0 &&
                [-20, 0, 20].map((dy, j) => <Ribbon key={j} x={0} y={dy} w={104} h={8} kind={8} seed={230 + j} phase={phase + j} sheen={1} grain={0.6} />)}
              {i === 1 && <Ribbon x={0} y={0} w={108} h={22} kind={6} seed={121} phase={phase} sheen={1} />}
              {i === 2 && <Ribbon x={0} y={0} w={104} h={20} kind="real" fake={1} grain={0} seed={204} phase={phase} stitched={1} />}
              {i === 3 && (
                <g transform={`translate(0,${lerp(-14, 20, bs).toFixed(1)})`}>
                  <line x1={-52} y1={0} x2={52} y2={0} stroke={RING} strokeWidth={3.5} strokeLinecap="round" />
                  <circle cx={14} cy={0} r={7} fill="#111821" stroke={RING} strokeWidth={2.2} />
                </g>
              )}
            </g>
            <g opacity={textOn}>
              <Label x={TEXT_X} y={TILE_Y[i] - (i === 3 ? 18 : 6)} size={23} anchor="start" color={INK} weight={700}>
                {t.name}
              </Label>
              {i < 3 ? (
                <Label x={TEXT_X} y={TILE_Y[i] + 22} size={21} anchor="start" color={DIM} weight={500}>
                  {t.why}
                </Label>
              ) : (
                <>
                  <Label x={TEXT_X} y={TILE_Y[i] + 7} size={20} anchor="start" color={BAD} weight={600} opacity={v(S.in6Tag)}>
                    1 in 6 on ASVspoof 5
                  </Label>
                  <Label x={TEXT_X} y={TILE_Y[i] + 32} size={21} anchor="start" color={INK} weight={500} opacity={bs}>
                    {t.why}
                  </Label>
                </>
              )}
            </g>
          </g>
        );
      })}

      {/* line 8: the two tiles on the wall, named beside it; then, in the quiet, the AASIST3 card */}
      {v(S.metLbl) > 0.001 && (
        <g opacity={v(S.metLbl) * (1 - end8) * (1 - v(S.tileLblOut))}>
          <line x1={rx + mlx - 18} y1={ry + mly} x2={rx + msx - 18} y2={ry + msy} stroke={FAKE} strokeOpacity={0.6} strokeWidth={1.5} />
          <Label x={rx + mlx - 26} y={ry + mly + 2} size={28} anchor="end" color={FAKE}>
            met: caught
          </Label>
          <Label x={rx + mlx - 26} y={ry + mly + 30} size={21} anchor="end" color={DIM} weight={500}>
            (0.2 to 4% error)
          </Label>
        </g>
      )}
      {v(S.unmetLbl) > 0.001 && (
        <g opacity={v(S.unmetLbl) * (1 - end8) * (1 - v(S.tileLblOut))}>
          <line x1={rx + dlx - 18} y1={ry + dly} x2={rx + dsx - 18} y2={ry + dsy} stroke={INK} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 4" />
          <Label x={rx + dlx - 26} y={ry + dly + 2} size={28} anchor="end" color={INK}>
            never met: missed
          </Label>
          <Label x={rx + dlx - 26} y={ry + dly + 30} size={21} anchor="end" color={DIM} weight={500}>
            (38% for GANs)
          </Label>
        </g>
      )}
      {v(S.strip) > 0.001 && end8 < 0.999 && (
        // a separate result, and a different detector: a card on the right, well apart from AASIST4's ring and tiles
        <g opacity={v(S.strip) * (1 - end8)}>
          <rect x={STRIP_X - 24} y={112} width={1238 - (STRIP_X - 24)} height={330} rx={14} fill="#0c121a" stroke={RING} strokeOpacity={0.35} strokeWidth={1.6} />
          <Label x={STRIP_X} y={152} size={24} anchor="start" color={INK} weight={700}>
            AASIST3 (released),
          </Label>
          <Label x={STRIP_X} y={182} size={24} anchor="start" color={INK} weight={700}>
            same voices, new language:
          </Label>
          <Label x={STRIP_X} y={228} size={22} anchor="start" color={INK} weight={600}>
            Danish fakes caught 99.9%
          </Label>
          <rect x={STRIP_X} y={240} width={STRIP_W} height={12} rx={2} fill="none" stroke={RING} strokeOpacity={0.3} />
          <rect x={STRIP_X} y={240} width={STRIP_W * 0.999 * smooth(v(S.strip))} height={12} rx={2} fill={REAL} opacity={0.85} />
          <Label x={STRIP_X} y={292} size={22} anchor="start" color={INK} weight={600}>
            Welsh fakes caught 0.2%
          </Label>
          <rect x={STRIP_X} y={304} width={STRIP_W} height={12} rx={2} fill="none" stroke={RING} strokeOpacity={0.3} />
          <rect x={STRIP_X} y={304} width={Math.max(2, STRIP_W * 0.002)} height={12} fill={REAL} opacity={0.85} />
          <Label x={STRIP_X} y={368} size={22} anchor="start" color={INK} weight={600}>
            phone-line effects:
          </Label>
          <Label x={STRIP_X} y={398} size={22} anchor="start" color={INK} weight={600}>
            not held out in this study
          </Label>
        </g>
      )}

      {/* line 9: the sister's call, the closing line in full, and where to go next */}
      <Handset x={78} y={RY} size={56} clock={clock} ring={0.6 * clamp(sister * 2 - 1)} color={FAKE} opacity={clamp(sister * 2 - 1)} />
      <Label x={150} y={RY + 92} size={30} color={FAKE} opacity={clamp(sister * 2 - 1)}>
        her call
      </Label>
      <Label x={150} y={RY + 128} size={24} color={DIM} weight={500} opacity={v(S.exampleLbl)}>
        an example
      </Label>
      <Label x={640} y={62} size={30} weight={600} opacity={v(S.moral)}>
        In this study: reliable on makers it had met,
      </Label>
      <Label x={640} y={100} size={30} weight={600} opacity={v(S.moral2)}>
        usually not on the rest.
      </Label>
      {/* under the ring, at body size */}
      <Label x={640} y={494} size={26} color={INK} weight={500} opacity={v(S.nextLbl)}>
        weak spots to test (our reading)
      </Label>
      <Label x={640} y={530} size={26} color={INK} weight={500} opacity={v(S.nextLbl)}>
        code: github.com/lab260ai/AASIST4
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
