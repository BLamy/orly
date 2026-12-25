// Voices It Never Heard, chapter 4: AASIST4's wall fills from 42 datasets; of fifteen released detectors, six trained
// on some test sets, and the best one scored on all of them errs 16% against AASIST4's 4%; then its weak spots
// (filtered fakes, stitched speech, paid services, a cutoff that has to be re-tuned: 1 real voice in 6 called fake);
// the answer; and the sister's call returns to a ring that has not met its maker.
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
import type { Pass, RingGeo, Tile } from './cast';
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
const HOLLOW_SLOT = 31;
const SIS_SLOT = 19;
const BEST_TILES = [7, 19, 22, 31];

const LANGS = ['a', 'я', 'あ', 'ह', 'ب', '中', 'ñ', 'Ω', '한', 'ü', 'ש', 'ก'];

// ── line 1: fifteen released detectors, five by three; six trained on some of the test sets ──
const LINEUP = Array.from({ length: 15 }, (_, i) => ({ x: 852 + (i % 5) * 84, y: 186 + Math.floor(i / 5) * 110 }));
const TRAINED_ON_TESTS = [1, 4, 6, 9, 11, 13];
const BEST = 7;

// ── clips ──
const tFool = voice.after(3, 'target system') + 0.1;
const tUnit = voice.on(4, 'hardest');
const tOpen = voice.on(5, 'OpenAI');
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
const research: Pass[] = Array.from({ length: 5 }, (_, i) => ({
  t: tResearch - 1.6 + i * 0.42,
  kind: ALLOWED[(i * 3 + 1) % ALLOWED.length],
  verdict: 'fake',
  quiet: true,
  w: 140,
  h: 24,
  speed: 520,
  to: RX + 220,
  seed: 160 + i,
}));
// line 6: six real voices; with the cutoff fixed in advance, one of them is called fake
const realAt = voice.on(6, 'one real') - 0.1;
const realRow: Pass[] = Array.from({ length: 6 }, (_, i) => {
  const wrong = i === 3;
  return {
    t: realAt + 0.25 + i * 0.32,
    kind: 'real',
    verdict: wrong ? 'fake' : 'real',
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
const PASSES: Pass[] = [
  ...testStream,
  { t: tFool, kind: 6, verdict: 'real', wrong: true, w: 240, sheen: 1, to: RX + 220, seed: 121 },
  ...research,
  ...realRow,
  { t: tMet, kind: ALLOWED[3], verdict: 'fake', w: 230, to: RX + 220, seed: 126 },
  { t: tUnmet, kind: SISTER, verdict: 'real', wrong: true, w: 230, to: RX + 220, seed: 127 },
  { t: tFilled, kind: 9, verdict: 'fake', w: 230, sheen: 1, to: RX + 220, seed: 125 },
];
// drawn by hand (they wait before passing), but they light the ring like the rest
const HELD: Pass[] = [
  { t: tUnit, kind: 'real', verdict: 'real', wrong: true },
  { t: tOpen, kind: 8, verdict: 'real', wrong: true },
];
const VERDICTS = [...PASSES, ...HELD];

// ── right column ──
const CXR = 1030;
const BAR_Y0 = -95;
const BAR_Y1 = 40;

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

  // 1 — fifteen released detectors line up; six had trained on some of the test sets
  const langsOut = ch('langsOut');
  const lineup = ch('lineup');
  const n15 = ch('n15');
  const six = ch('six');
  tl.tween(langsOut, 1, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(n42, 0, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(lineup, 1, { at: voice.on(1, 'fifteen') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(n15, 1, { at: voice.on(1, 'fifteen') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(six, 1, { at: voice.on(1, 'six') - 0.05, dur: 0.8, ease: ease.enter });

  // 2 — the best released, scored on all of them, 16%; AASIST4, 4%
  const pair = ch('pair');
  const g16 = ch('g16');
  const r16 = ch('r16');
  const n16 = ch('n16');
  const g4 = ch('g4');
  const r4 = ch('r4');
  const n4 = ch('n4');
  tl.tween(pair, 1, { at: voice.on(2, 'best') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(g16, 1, { at: voice.on(2, 'best') + 0.4, dur: 1.4, ease: ease.enter });
  tl.tween(r16, 16, { at: voice.on(2, '16') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n16, 1, { at: voice.on(2, '16') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(g4, 1, { at: voice.on(2, 'This one') - 0.3, dur: 0.8, ease: ease.enter });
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

  // 4 — stitched from real snippets: unit selection
  const out3 = ch('out3');
  const stitch = ch('stitch');
  const unitLbl = ch('unitLbl');
  tl.tween(out3, 1, { at: voice.on(4, 'snippets'), dur: 0.6, ease: ease.enter });
  tl.tween(dimCorner, 0, { at: voice.at(4), dur: 0.8, ease: ease.enter });
  tl.tween(stitch, 1, { at: stitchAt - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(unitLbl, 1, { at: voice.on(4, 'unit selection') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 — paid services; one missed; research systems caught
  const paid = ch('paid');
  const openLbl = ch('openLbl');
  const resLbl = ch('resLbl');
  tl.tween(unitLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(paid, 1, { at: voice.on(5, 'Commercial') - 0.05, dur: 1.0, ease: ease.enter });
  tl.tween(openLbl, 1, { at: tOpen - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(resLbl, 1, { at: tResearch - 0.05, dur: 0.5, ease: ease.enter });

  // 6 — those rates used a cutoff tuned per set; fix one in advance: 1 real voice in 6 called fake; re-tune
  const paidOut = ch('paidOut');
  const cutoff = ch('cutoff');
  const tuned = ch('tuned');
  const strike = ch('strike');
  const oneIn6 = ch('oneIn6');
  const barMove = ch('barMove');
  const retune = ch('retune');
  tl.tween(paidOut, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(cutoff, 1, { at: voice.on(6, 'cutoff') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(tuned, 1, { at: voice.on(6, 'tuned') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(6, 'Fix') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(oneIn6, 1, { at: voice.on(6, 'one real') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(barMove, 1, { at: voice.on(6, 're-tuning') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(retune, 1, { at: voice.on(6, 're-tuning') - 0.05, dur: 0.6, ease: ease.enter });

  // 7 — the weak spots together: not in training; no marks to find; a setting
  const realOut = ch('realOut');
  const gaps = ch('gaps');
  const hollow = ch('hollow');
  const aside = ch('aside');
  tl.tween(realOut, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(gaps, 1, { at: voice.on(7, 'gaps') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(hollow, 1, { at: voice.on(7, 'no vocoder') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(aside, 1, { at: voice.on(7, 'a setting') - 0.05, dur: 1.0, ease: ease.move });

  // 8 — the answer: reliable on what it met; not on most of the rest; the missing kind fills the gaps
  const clear7 = ch('clear7');
  const known = ch('known');
  const stamp = ch('stamp');
  const fillGaps = ch('fillGaps');
  const rule = ch('rule');
  tl.tween(clear7, 1, { at: voice.on(8, 'detectors') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(known, 1, { at: voice.on(8, 'reliable') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(8, 'Hours') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(fillGaps, 1, { at: voice.on(8, 'missing kind') - 0.05, dur: 0.9, ease: ease.pop });
  tl.tween(rule, 1, { at: voice.after(8, 'can#2') - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — the sister's call returns; reliable on makers it has met; usually not on the rest, whatever its home score
  const end8 = ch('end8');
  const center = ch('center');
  const sister = ch('sister');
  const metGlow = ch('metGlow');
  const unsure = ch('unsure');
  const moral = ch('moral');
  const home = ch('home');
  tl.tween(end8, 1, { at: voice.at(9) - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(rule, 0, { at: voice.on(9, 'call') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(center, 1, { at: voice.at(9) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(sister, 1, { at: voice.on(9, 'sister') - 0.3, dur: 1.8, ease: ease.move });
  tl.tween(moral, 1, { at: voice.on(9, 'A detector') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(metGlow, 1, { at: voice.on(9, 'makers') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(metGlow, 0.25, { at: voice.on(9, 'usually') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(unsure, 1, { at: voice.on(9, 'usually') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(home, 1, { at: voice.on(9, 'home score') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(home, 0, { at: voice.on(9, 'home score') + 0.45, dur: 0.5, ease: ease.enter });

  return {
    tl, clock, fill, n42, langs, name, langsOut, lineup, n15, six, pair, g16, r16, n16, g4, r4, n4,
    unpair, dimCorner, filt, g11, r11, g7, r7, n11, n7, out3, stitch, unitLbl, paid, openLbl, resLbl,
    paidOut, cutoff, tuned, strike, oneIn6, barMove, retune, realOut, gaps, hollow, aside,
    clear7, known, stamp, fillGaps, rule, end8, center, sister, metGlow, unsure, moral, home,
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

  // ── ring position: alone, then paired, then alone, then centred ──
  const pair = smooth(v(S.pair)) * (1 - smooth(v(S.unpair)));
  const center = smooth(v(S.center));
  const rx = lerp(lerp(RX, 770, pair), 640, center);
  const rk = lerp(1, 0.62, pair);

  // ── the wall ──
  const fill = v(S.fill);
  const dimCorner = v(S.dimCorner);
  const gaps = v(S.gaps) * (1 - v(S.fillGaps));
  const hollow = v(S.hollow) * (1 - v(S.clear7));
  const known = v(S.known) * (1 - v(S.end8));
  const stamp = v(S.stamp);
  const fillGaps = v(S.fillGaps);
  const end8 = v(S.end8);
  const metGlow = v(S.metGlow);
  const tiles: Tile[] = WALL.map((maker, k) => {
    let a = smooth(stag(fill, k, SLOTS, 12));
    let lit = 0.15 + 0.1 * Math.sin(clock * 1.1 + k);
    let ghost = 0;
    let hole = 0;
    if (DIM_ROWS(k)) a *= 1 - 0.6 * dimCorner;
    if (k === PAID_SLOT || k === FILTER_SLOT) {
      a *= 1 - gaps;
      ghost = gaps;
      if (fillGaps > 0) lit = Math.max(lit, fillGaps * (1 - span(clock, voice.on(8, 'missing') + 1.2, voice.on(8, 'missing') + 3)));
    }
    if (k === HOLLOW_SLOT) a *= 1 - hollow;
    if (known > 0) lit = Math.max(lit, 0.45 * known);
    if (stamp > 0 && stamp < 1) lit = Math.max(lit, Math.max(0, 1 - Math.abs(stamp * 16 - (k % 14) - 1) / 1.5) * 0.8);
    if (k === SIS_SLOT) {
      a *= 1 - end8;
      hole = end8;
    } else if (metGlow > 0) lit = Math.max(lit, 0.75 * metGlow * (0.8 + 0.2 * Math.sin(clock * 3 + k)));
    return { k, maker, a, lit, ghost, hole };
  });

  // the hollow where stitched speech would leave its marks: a black oval, nothing to find
  const back = (g: RingGeo) => {
    if (hollow <= 0.001) return null;
    const [cx, cy] = slotCenter(g, HOLLOW_SLOT);
    return (
      <g opacity={hollow}>
        <ellipse cx={cx} cy={cy} rx={16} ry={22} fill="#020305" stroke={DIM} strokeWidth={1.6} />
        <ellipse cx={cx} cy={cy} rx={24} ry={30} fill="none" stroke={RING} strokeOpacity={0.35 * (0.6 + 0.4 * Math.sin(clock * 4))} strokeWidth={2} />
      </g>
    );
  };

  // undecided: the rim drifts between mint and amber
  const unsure = v(S.unsure);
  const drift = 0.5 + 0.5 * Math.sin(clock * 2.4);
  const flash = Math.max(verdict.amt, unsure * 0.45);
  const flashColor = verdict.amt > unsure * 0.45 ? verdict.color : mix(REAL, FAKE, drift);

  // ── cutoff: on the ring, tuned per set, then fixed and re-tuned, then set off to one side ──
  const cutoff = v(S.cutoff) * (1 - v(S.clear7));
  const aside = smooth(v(S.aside));
  const barY = lerp(BAR_Y0, BAR_Y1, smooth(v(S.barMove)));
  const realOn = 1 - v(S.realOut);

  // ── the lineup of fifteen ──
  const lineup = v(S.lineup) * (1 - smooth(v(S.pair)));
  const six = v(S.six);

  // ── pair grids ──
  const pairOn = pair;
  const leftX = lerp(RX, 200, pair);
  // the best released detector leaves the lineup to stand beside AASIST4
  const bestFrom = LINEUP[BEST];
  const bestX = lerp(bestFrom.x, leftX, smooth(v(S.pair)));
  const bestY = lerp(bestFrom.y, RY, smooth(v(S.pair)));
  const bestK = lerp(0.2, rk, smooth(v(S.pair)));

  // ── clips drawn by hand ──
  const stitch = v(S.stitch);
  const unitX = clock < tUnit - (rx - WAIT_X) / 330 ? WAIT_X : rx + (clock - tUnit) * 330;
  const unitOn = stitch > 0 && unitX < rx + 220;
  const paid = v(S.paid) * (1 - v(S.paidOut));
  const openX = clock < tOpen - (rx - 180) / 330 ? 180 : rx + (clock - tOpen) * 330;
  const sister = smooth(v(S.sister));
  const out3 = 1 - v(S.out3);
  // the filtered fake waits at the left with its tag, then goes through on "target system"
  const filt = v(S.filt);
  const filtX = clock < tFool - (rx - WAIT_X) / 330 ? WAIT_X : rx + (clock - tFool) * 330;

  // labels for the weak spots, beside the wall
  const [gx, gy] = rowLeft(geo, 6.5);
  const [hx, hy] = rowLeft(geo, 10.5);
  const [p1x, p1y] = slotCenter(geo, PAID_SLOT);
  const [p2x, p2y] = slotCenter(geo, FILTER_SLOT);
  const [p3x, p3y] = slotCenter(geo, HOLLOW_SLOT);
  const clear7 = 1 - v(S.clear7);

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
              <RingGhost cx={lerp(RX, p.x, u)} cy={lerp(RY, p.y, u)} k={lerp(0.6, 0.2, u)} theta={theta} opacity={lerp(0.75, 0.45, greyed)} color={mix(RING, '#5d6878', greyed)} />
              <Label x={p.x} y={p.y + 64} size={20} color={DIM} weight={600} opacity={greyed}>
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
          k={pairOn > 0.001 ? bestK : lerp(0.6, 0.2, smooth(stag(v(S.lineup), BEST, 15, 6)))}
          theta={theta}
          opacity={pairOn > 0.001 ? pairOn : smooth(stag(v(S.lineup), BEST, 15, 6)) * lineup}
          tiles={BEST_TILES.map((k, i) => ({ k, maker: ALLOWED[i * 2], a: 1, lit: 0.2 }))}
        />
      )}

      <Ring id={ID} cx={rx} cy={RY} k={rk} theta={theta} tiles={tiles} flash={flash} flashColor={flashColor} back={back}
        front={(g) => (
          <g opacity={1 - aside}>
            <CutoffBar g={g} y={barY} draw={cutoff} />
          </g>
        )}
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
            const stay = moving ? 1 : 1 - span(clock, tResearch - 2.2, tResearch - 1.6);
            if (stay <= 0) return null;
            return (
              <Ribbon key={i} x={lerp(-200, x, smooth(v(S.paid)))} y={yy} w={190} h={30} kind={8} seed={210 + i} phase={phase + i} sheen={1} opacity={paid * stay * (1 - span(x, rx + 100, rx + 220))} />
            );
          })}
        {/* line 9: the sister's call */}
        {sister > 0 && <Ribbon x={lerp(-260, 255, sister)} y={RY + Math.sin(clock * 1.3) * 5} w={250} h={50} kind={SISTER} seed={2} phase={phase} opacity={clamp(sister * 2)} />}
      </Ring>
      <VerdictTag v={verdict} x={rx} y={verdictY(RY, rk)} opacity={1 - pairOn} />

      {/* line 0: the name, 42 datasets, many languages */}
      <Label x={180} y={118} size={40} weight={700} opacity={v(S.name) * (1 - smooth(v(S.pair)))}>
        AASIST4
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

      {/* line 1: fifteen, and the six */}
      <g opacity={lineup}>
        <Label x={1020} y={92} size={30} color={INK} opacity={v(S.n15)}>
          15 released detectors
        </Label>
        <Label x={1020} y={124} size={24} color={DIM} weight={500} opacity={six}>
          6 trained on some test sets
        </Label>
      </g>

      {/* line 2: 16% and 4% */}
      <g opacity={pairOn}>
        <Reading x={leftX + 255} sub="best released, scored on all 15" name="XLSR-SLS" n="16%" color={BAD} opacity={v(S.g16)} nOpacity={v(S.n16)} />
        <DotGrid x={leftX + 255 - 81} y={268} gap={18} r={6} shown={v(S.g16)} red={v(S.r16)} />
        <Reading x={rx + 255} name="AASIST4" n="4%" color={INK} opacity={v(S.g4)} nOpacity={v(S.n4)} />
        <DotGrid x={rx + 255 - 81} y={268} gap={18} r={6} shown={v(S.g4)} red={v(S.r4)} />
      </g>

      {/* line 3: filtered fakes 11%, the rest 7% */}
      <g opacity={out3}>
        <Reading x={CXR - 95} name="filtered fakes" n="11%" color={BAD} opacity={v(S.g11)} nOpacity={v(S.n11)} />
        <DotGrid x={CXR - 95 - 72} y={268} gap={16} r={5.5} shown={v(S.g11)} red={v(S.r11)} />
        <Reading x={CXR + 105} name="other fakes" n="7%" color={INK} opacity={v(S.g7)} nOpacity={v(S.n7)} />
        <DotGrid x={CXR + 105 - 72} y={268} gap={16} r={5.5} shown={v(S.g7)} red={v(S.r7)} />
      </g>
      <g opacity={filt * (filtX === WAIT_X ? 1 : clamp(1 - (filtX - WAIT_X) / 120))}>
        <Label x={WAIT_X} y={RY + 78} size={24} color={INK} weight={500}>
          filter tuned to fool
        </Label>
        <Label x={WAIT_X} y={RY + 106} size={24} color={INK} weight={500}>
          a target system
        </Label>
      </g>

      {/* line 4–5 names */}
      <Label x={WAIT_X} y={RY + 78} size={30} color={FAKE} opacity={v(S.unitLbl) * (unitX === WAIT_X ? 1 : 0)}>
        unit selection
      </Label>
      <Label x={180} y={128} size={30} color={INK} opacity={paid * (1 - span(clock, tResearch - 2.2, tResearch - 1.6))}>
        paid services
      </Label>
      <Label x={Math.min(openX, rx + 40)} y={RY + 66} size={28} color={FAKE} opacity={v(S.openLbl) * (1 - span(clock, voice.after(5, 'worst') + 0.2, voice.after(5, 'worst') + 0.6))}>
        OpenAI
      </Label>
      <Label x={180} y={PAID_Y[2] + 10} size={30} color={FAKE} opacity={v(S.resLbl) * (1 - v(S.paidOut))}>
        research systems
      </Label>

      {/* line 6: the cutoff's tag from chapter 1, struck out; one real voice in six called fake; re-tune */}
      {cutoff > 0.001 && (
        <g opacity={realOn}>
          <CutoffTag x={rx - 240} y={RY + BAR_Y0 + 10} name={clamp(cutoff * 2 - 1)} tuned={v(S.tuned)} strike={v(S.strike)} />
          <line x1={rx + 82} y1={RY + BAR_Y1} x2={lerp(rx + 82, rx + 236, v(S.retune))} y2={RY + BAR_Y1} stroke={RING} strokeWidth={2} strokeDasharray="6 6" strokeOpacity={0.6} />
          <Label x={rx + 248} y={RY + BAR_Y1 + 9} size={26} anchor="start" color={INK} opacity={v(S.retune)}>
            re-tune on local real speech
          </Label>
        </g>
      )}
      {v(S.oneIn6) > 0.001 && (
        <g opacity={v(S.oneIn6) * realOn}>
          <Label x={CXR + 20} y={170} size={72} weight={700} color={BAD}>
            1 in 6
          </Label>
          <Label x={CXR + 20} y={208} size={26} color={INK}>
            real voices called fake
          </Label>
          {Array.from({ length: 6 }, (_, i) => {
            const shown = clamp((clock - realRow[i].t) / 0.2);
            const bad = i === 3;
            return (
              <circle key={i} cx={CXR + 20 + (i - 2.5) * 34} cy={250} r={11} fill={bad && shown > 0.5 ? BAD : REAL} fillOpacity={bad && shown > 0.5 ? 1 : 0.35 + 0.45 * shown} stroke={bad && shown > 0.5 ? BAD : REAL} strokeWidth={2} />
            );
          })}
        </g>
      )}

      {/* line 7: the weak spots together */}
      <g opacity={clear7}>
        {v(S.gaps) > 0 && (
          <g opacity={v(S.gaps) * (1 - v(S.fillGaps))}>
            <line x1={rx + gx - 18} y1={RY + gy} x2={rx + p1x - 14} y2={RY + p1y} stroke={FAKE} strokeOpacity={0.6} strokeWidth={1.5} />
            <line x1={rx + gx - 18} y1={RY + gy} x2={rx + p2x - 14} y2={RY + p2y} stroke={FAKE} strokeOpacity={0.6} strokeWidth={1.5} />
            <Label x={rx + gx - 26} y={RY + gy + 10} size={30} anchor="end" color={FAKE}>
              not in training
            </Label>
          </g>
        )}
        {hollow > 0 && (
          <g opacity={hollow}>
            <line x1={rx + hx - 18} y1={RY + hy} x2={rx + p3x - 20} y2={RY + p3y} stroke={RING} strokeOpacity={0.6} strokeWidth={1.5} />
            <Label x={rx + hx - 26} y={RY + hy + 10} size={30} anchor="end" color={INK}>
              no marks to find
            </Label>
          </g>
        )}
      </g>

      {/* line 7: the cutoff, set off to one side: a setting, not a gap */}
      {aside > 0.001 && cutoff > 0.001 && (
        <g opacity={aside * cutoff} transform={`translate(${lerp(rx - 40, CXR, aside)},${lerp(RY + barY, RY, aside)})`}>
          <line x1={-80} y1={0} x2={80} y2={0} stroke={RING} strokeWidth={10} strokeOpacity={0.15} strokeLinecap="round" />
          <line x1={-80} y1={0} x2={80} y2={0} stroke={RING} strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={20 + 14 * Math.sin(clock * 5) * aside} cy={0} r={8} fill="#111821" stroke={RING} strokeWidth={2.5} />
          <Label x={0} y={-30} size={28}>
            cutoff
          </Label>
          <Label x={0} y={48} size={28} color={DIM}>
            a setting
          </Label>
        </g>
      )}

      {/* line 8: the answer */}
      <Label x={CXR} y={300} size={40} weight={700} color={FAKE} opacity={v(S.rule)}>
        {'coverage > volume'}
      </Label>

      {/* line 9: the sister's call, and the line to remember */}
      <Handset x={78} y={RY} size={56} clock={clock} ring={0.6 * clamp(sister * 2 - 1)} color={FAKE} opacity={clamp(sister * 2 - 1)} />
      <Label x={255} y={RY + 92} size={30} color={FAKE} opacity={clamp(sister * 2 - 1)}>
        her call
      </Label>
      <Label x={255} y={RY + 128} size={24} color={DIM} weight={500} opacity={clamp(sister * 2 - 1)}>
        an example
      </Label>
      {v(S.home) > 0.001 && (
        <g opacity={v(S.home) * (0.75 + 0.25 * Math.sin(clock * 40))}>
          <Label x={930} y={RY + 18} size={52} weight={700} anchor="start">
            1%
          </Label>
          <Label x={1036} y={RY + 12} size={26} anchor="start" color={DIM}>
            home test
          </Label>
        </g>
      )}
      <Label x={640} y={68} size={34} weight={600} opacity={v(S.moral)}>
        A detector is reliable on makers it has met.
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
