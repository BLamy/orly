// Voices It Never Heard, chapter 1: a sister's voice turns fake; the ring judges clips, looks solved at home (1%),
// cracks on new tests (10–44%), and splits into two copies of the same design fed different data.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CastDefs,
  CutoffBar,
  CutoffTag,
  Handset,
  DIM,
  DotGrid,
  FAKE,
  INK,
  Knob,
  Label,
  Passes,
  REAL,
  RING,
  Ribbon,
  Ring,
  RingGhost,
  THETA,
  VerdictTag,
  bandPoint,
  clamp,
  ringGeo,
  lerp,
  mix,
  smooth,
  stag,
  verdictAt,
  verdictY,
} from './cast';
import type { Pass, RingGeo, Tile } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'voices-it-never-heard-1';
const D = voice.duration;
const RY = 300;

// ── the clips that pass through the ring ──
const PILE_X = 170;
const PILE_N = 11;
const pileStart = voice.after(2, 'known answers') - 0.2;
const pileGap = (voice.on(2, 'error rate') - pileStart) / (PILE_N - 1);
const PILE: Pass[] = Array.from({ length: PILE_N }, (_, i) => {
  const isReal = i % 3 === 1;
  const last = i === PILE_N - 1;
  return {
    t: pileStart + i * pileGap,
    kind: isReal ? 'real' : (i % 4) + 0,
    verdict: last ? 'real' : isReal ? 'real' : 'fake',
    wrong: last,
    quiet: !last,
    w: 150,
    h: 26,
    speed: 440,
    from: PILE_X,
    to: 760,
    seed: 20 + i,
  } satisfies Pass;
});

// ── line 3: each clip gets a score; a cutoff splits the scores into "real" above and "fake" below ──
// Eight made-up scores, lowest first, and what each clip really is. The bar starts low, between ranks 1 and 2
// (two fakes above it, no real below it: 2 and 0), climbs one rank (2 and 1), then one more, where the two
// mistakes are equal: one each.
const SCORES = ['0.06', '0.17', '0.31', '0.42', '0.53', '0.66', '0.80', '0.93'];
const TRUTH: ('real' | 'fake')[] = ['fake', 'fake', 'real', 'fake', 'fake', 'real', 'real', 'real'];
const BAR_FROM = 2;
const BAR_MID = 3;
const BAR_TO = 4;
const TAG_TOP = 152;
const TAG_GAP = 30;
const tagY = (r: number) => TAG_TOP + (7 - r) * TAG_GAP;
const barY = (k: number) => tagY(k - 0.5);
/** 1 when rank r sits above a bar at k (called real), 0 below, soft in between */
const above = (r: number, k: number) => clamp((r - k + 0.5) * 4 + 0.5);
const COLX = 810;
const CNT_X = 960;
const ORDER = [5, 1, 6, 3, 7, 0, 4, 2];
const scoreStart = voice.on(3, 'scores') + 0.15;
const SCORED: Pass[] = ORDER.map((r, i) => {
  const called = r >= BAR_FROM ? 'real' : 'fake';
  return {
    t: scoreStart + i * 0.21,
    kind: TRUTH[r] === 'real' ? 'real' : (r % 4) + 1,
    verdict: called,
    wrong: called !== TRUTH[r],
    quiet: true,
    w: 110,
    h: 20,
    speed: 560,
    to: 740,
    seed: 100 + r,
  } satisfies Pass;
});

const PASSES: Pass[] = [
  { t: voice.on(1, 'person'), kind: 'real', verdict: 'real', seed: 4 },
  { t: voice.on(1, 'machine'), kind: 1, verdict: 'fake', seed: 5 },
  ...PILE,
  ...SCORED,
  { t: voice.on(4, 'none') + 0.2, kind: 4, verdict: 'real', wrong: true, w: 230, speed: 420, to: 780, seed: 11 },
  { t: voice.on(4, 'none') + 1.0, kind: 'real', verdict: 'fake', wrong: true, w: 230, speed: 420, to: 780, seed: 12 },
  { t: voice.on(4, 'none') + 1.8, kind: 7, verdict: 'real', wrong: true, w: 230, speed: 420, to: 780, seed: 13 },
  { t: voice.on(4, 'none') + 2.6, kind: 9, verdict: 'fake', w: 230, speed: 420, to: 780, seed: 14 },
  { t: voice.on(4, 'none') + 3.4, kind: 5, verdict: 'real', wrong: true, w: 230, speed: 420, to: 780, seed: 15 },
];

// the right-hand wall after the split: many different makers
const DENSE: { k: number; maker: number }[] = Array.from({ length: 42 }, (_, k) => ({ k, maker: (k * 7 + Math.floor(k / 3)) % 10 }));
const SPARSE_SLOT = 19;

// right column for the numbers
const CXR = 1000;
const GX = CXR - 90;

// line 0: the handset at the left, her voice drawn out of it
const PHONE_X = 205;
const HERO_X = 640;

// line 4: nine test-set cards, three by three, that pool into one grid
const CARD_W = 52;
const CARD_H = 40;
const CARD_GAP = 12;
const CARDS_Y = 391;
const CARD_MAKERS = [4, 7, 9, 5, 11, 2, 8, 10, 6];

// three new clips that arrive from three sides
const NEW: { x: number; y: number; fromX: number; fromY: number; maker: number; seed: number; label: string; noise: number }[] = [
  { x: 210, y: 175, fromX: -200, fromY: 120, maker: 4, seed: 31, label: 'new maker', noise: 0 },
  { x: 210, y: 410, fromX: -200, fromY: 470, maker: 7, seed: 32, label: 'new language', noise: 0 },
  { x: 1070, y: 290, fromX: 1480, fromY: 290, maker: 9, seed: 33, label: 'noisy line', noise: 1 },
];

const KNOBS = [
  { phi: (140 * Math.PI) / 180, label: 'model', y: 150 },
  { phi: Math.PI / 2, label: 'data', y: 300 },
  { phi: (40 * Math.PI) / 180, label: 'training tricks', y: 450 },
];
const KNOB_LX = 880;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — her voice, then a fake of it
  const heroDraw = ch('heroDraw');
  const heroLbl = ch('heroLbl');
  const heroFake = ch('heroFake');
  const heroOut = ch('heroOut');
  const phone = ch('phone');
  const ringing = ch('ringing');
  tl.tween(phone, 1, { at: voice.on(0, 'call') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ringing, 1, { at: voice.on(0, 'call') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ringing, 0.35, { at: voice.after(0, 'sister'), dur: 1.0, ease: ease.enter });
  tl.tween(heroDraw, 1, { at: voice.on(0, 'call') - 0.05, dur: 1.5, ease: ease.draw });
  tl.tween(heroLbl, 1, { at: voice.on(0, 'call') + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(heroFake, 1, { at: voice.on(0, 'fake it') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(heroOut, 1, { at: voice.at(1), dur: 0.8, ease: ease.move });

  // 1 — the ring
  const ringDraw = ch('ringDraw');
  const detLbl = ch('detLbl');
  tl.tween(ringDraw, 1, { at: voice.on(1, 'program') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(detLbl, 1, { at: voice.on(1, 'detector'), dur: 0.6, ease: ease.enter });

  // 2 — the test set, the grid, 1%
  const pile = ch('pile');
  const grid1 = ch('grid1');
  const red1 = ch('red1');
  const one = ch('one');
  tl.tween(detLbl, 0, { at: voice.on(2, 'fixed'), dur: 0.5, ease: ease.enter });
  tl.tween(pile, 1, { at: voice.on(2, 'test set') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(grid1, 1, { at: voice.on(2, 'known'), dur: voice.on(2, 'error rate') - voice.on(2, 'known'), ease: ease.linear });
  // the single red dot, the 1% and its two captions all land together on "error rate of about 1 percent"
  tl.tween(red1, 1, { at: voice.on(2, 'error rate') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(2, 'error rate') - 0.05, dur: 0.6, ease: ease.pop });
  const oneNum = ch('oneNum');
  tl.tween(oneNum, 1, { at: voice.on(2, '1') - 0.05, dur: 0.5, ease: ease.pop });

  // 3 — "equal error rate" named; the 1% is put aside while a toy of eight made-up clips runs: scores, a cutoff,
  // two counters, the bar tuned until they match; then the toy goes and the 1% comes back
  const errLbl = ch('errLbl');
  const oneOut = ch('oneOut');
  const oneBack = ch('oneBack');
  const cutoff = ch('cutoff');
  const grid1Out = ch('grid1Out');
  const counters = ch('counters');
  const barK = ch('barK', BAR_FROM);
  const match = ch('match');
  const matchPulse = ch('matchPulse');
  tl.tween(errLbl, 1, { at: voice.on(3, 'equal') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(grid1Out, 1, { at: voice.on(3, 'scores') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(oneOut, 1, { at: voice.on(3, 'scores') - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(errLbl, 0, voice.on(3, 'scores') + 0.5);
  tl.tween(cutoff, 1, { at: voice.on(3, 'cutoff') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(counters, 1, { at: voice.on(3, 'cutoff') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(barK, BAR_MID, { at: voice.on(3, 'tuned') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(barK, BAR_TO, { at: voice.on(3, 'equally') - 0.75, dur: 0.75, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(3, 'equally'), dur: 0.5, ease: ease.enter });
  tl.tween(matchPulse, 1, { at: voice.on(3, 'equally'), dur: 0.15, ease: ease.enter });
  tl.tween(matchPulse, 0, { at: voice.on(3, 'equally') + 0.2, dur: 0.6, ease: ease.enter });

  // 4 — nine new test sets, pooled: 10 to 44%
  const pairOut = ch('pairOut');
  const cutOut = ch('cutOut');
  const homeUp = ch('homeUp');
  const cards = ch('cards');
  const pool = ch('pool');
  const grid2 = ch('grid2');
  const red2 = ch('red2');
  const range2 = ch('range2');
  const num2 = ch('num2');
  // the toy leaves in the silence after line 3, and the classic set's 1% comes back for the last second
  tl.tween(pairOut, 1, { at: voice.end(3) + 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(cutOut, 1, { at: voice.end(3) + 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(oneBack, 1, { at: voice.end(3) + 0.35, dur: 0.45, ease: ease.enter });
  tl.tween(homeUp, 1, { at: voice.at(4), dur: 0.9, ease: ease.move });
  tl.tween(cards, 1, { at: voice.on(4, 'nine') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(pool, 1, { at: voice.on(4, 'Pooled') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(grid2, 1, { at: voice.on(4, 'Pooled') + 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(red2, 10, { at: voice.on(4, '10') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(range2, 10, { at: voice.on(4, '10') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(range2, 44, { at: voice.on(4, '44') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(num2, 1, { at: voice.on(4, '10') - 0.05, dur: 0.6, ease: ease.pop });

  // 5 — "looks solved" on its "home test", then it cracks
  const solved = ch('solved');
  const crack = ch('crack');
  const shock = ch('shock');
  const homeLbl = ch('homeLbl');
  tl.tween(solved, 1, { at: voice.on(5, 'looks'), dur: 0.6, ease: ease.enter });
  tl.tween(homeLbl, 1, { at: voice.on(5, 'home test') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(crack, 1, { at: voice.on(5, 'fall') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(shock, 1, { at: voice.on(5, 'fall'), dur: 0.12, ease: ease.enter });
  tl.tween(shock, 0, { at: voice.on(5, 'fall') + 0.2, dur: 1.2, ease: ease.enter });

  // 6 — three kinds of new; the ring moves to the middle
  const clear5 = ch('clear5');
  const ringX = ch('ringX', 500);
  const arrive = [ch('arr0'), ch('arr1'), ch('arr2')];
  tl.tween(clear5, 1, { at: voice.at(6), dur: 0.7, ease: ease.enter });
  tl.tween(ringX, 640, { at: voice.at(6), dur: 1.3, ease: ease.move });
  // they start drifting in on "the fakes that matter most", and each settles, named, on its own words
  const words6 = ['new voice maker', 'new language', 'noisy'];
  const named = [ch('nm0'), ch('nm1'), ch('nm2')];
  arrive.forEach((c, i) => {
    tl.tween(c, 1, { at: voice.on(6, 'fakes') - 0.1 + i * 0.3, dur: 1.3, ease: ease.move });
    tl.tween(named[i], 1, { at: voice.on(6, words6[i]) - 0.1, dur: 0.5, ease: ease.pop });
  });

  // 7 — three knobs, all turning at once
  const newOut = ch('newOut');
  const why = ch('why');
  tl.tween(why, 1, { at: voice.on(7, 'why') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(why, 0, { at: voice.on(7, 'model') - 0.3, dur: 0.4, ease: ease.enter });
  const knobLbl = [ch('kl0'), ch('kl1'), ch('kl2')];
  const gloss = ch('gloss');
  // the definition comes up with the knob's name and holds through "all at once", into the pause after it
  tl.tween(gloss, 1, { at: voice.on(7, 'training tricks') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.at(8) - 0.15, dur: 0.4, ease: ease.enter });
  const spin = ch('spin');
  const blur = ch('blur');
  tl.tween(newOut, 1, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(knobLbl[0], 1, { at: voice.on(7, 'model') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(knobLbl[1], 1, { at: voice.on(7, 'data') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(knobLbl[2], 1, { at: voice.on(7, 'training tricks') - 0.05, dur: 0.5, ease: ease.pop });
  const spinAt = voice.on(7, 'all at once');
  tl.tween(spin, 1, { at: spinAt, dur: voice.on(8, 'one thing') - spinAt, ease: ease.linear });
  tl.tween(blur, 1, { at: spinAt, dur: 0.3, ease: ease.enter });

  // 8 — one at a time; more than 80 trained
  const lock = ch('lock');
  const solo = ch('solo');
  const fan = ch('fan');
  const eighty = ch('eighty');
  const lblOut = ch('lblOut');
  const oneAt = voice.on(8, 'one thing');
  tl.tween(blur, 0, { at: oneAt - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(lock, 1, { at: oneAt - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(solo, 1, { at: oneAt, dur: voice.end(8) + 1 - oneAt, ease: ease.linear });
  tl.tween(lblOut, 1, { at: voice.on(8, 'more than') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(8, 'more than') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(eighty, 1, { at: voice.on(8, '80') - 0.05, dur: 0.6, ease: ease.pop });

  // 9 — the same design, split in two, fed different data
  const fanOut = ch('fanOut');
  const split = ch('split');
  const sameLbl = ch('sameLbl');
  const sparse = ch('sparse');
  const dense = ch('dense');
  const diffLbl = ch('diffLbl');
  const fewer = ch('fewer');
  const wait = ch('wait');
  tl.tween(fanOut, 1, { at: voice.at(9), dur: 1.0, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(9, 'same design') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(sameLbl, 1, { at: voice.on(9, 'same design'), dur: 0.6, ease: ease.enter });
  tl.tween(sparse, 1, { at: voice.on(9, 'two different piles'), dur: 0.6, ease: ease.pop });
  tl.tween(dense, 1, { at: voice.on(9, 'two different piles'), dur: 1.6, ease: ease.move });
  tl.tween(diffLbl, 1, { at: voice.on(9, 'different piles'), dur: 0.6, ease: ease.enter });
  tl.tween(fewer, 1, { at: voice.on(9, 'fewer') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(wait, 1, { at: voice.on(9, 'It isn') , dur: 1.2, ease: ease.enter });

  return {
    tl,
    clock,
    heroDraw,
    heroLbl,
    heroFake,
    heroOut,
    phone,
    ringing,
    ringDraw,
    detLbl,
    pile,
    grid1,
    red1,
    one,
    oneNum,
    errLbl,
    oneOut,
    oneBack,
    cutoff,
    grid1Out,
    counters,
    barK,
    match,
    matchPulse,
    gloss,
    pairOut,
    cutOut,
    homeUp,
    cards,
    pool,
    homeLbl,
    grid2,
    red2,
    range2,
    num2,
    solved,
    crack,
    shock,
    clear5,
    ringX,
    arrive,
    named,
    newOut,
    why,
    knobLbl,
    spin,
    blur,
    lock,
    solo,
    fan,
    eighty,
    lblOut,
    fanOut,
    split,
    sameLbl,
    sparse,
    dense,
    diffLbl,
    fewer,
    wait,
  };
}
const scene = buildScene();

// a crack across the top right of the band, from its front edge to its back edge
function crackPath(g: RingGeo): string {
  const pts: string[] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * g.L * 1.04 - g.L * 0.02;
    const phi = (148 * Math.PI) / 180 + (i % 2 ? 0.07 : -0.05) * (i === 0 || i === steps ? 0 : 1);
    const [x, y] = bandPoint(g, phi, s);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${pts.join('L')}`;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(S.clock);
  const phase = clock * 0.9;
  const theta = THETA + 0.045 * Math.sin(clock * 0.33);

  // ── hero ribbon (line 0) ──
  const heroOut = v(S.heroOut);
  const heroFake = v(S.heroFake);
  const heroOpacity = 1 - smooth(heroOut);

  // ── ring position ──
  const rx = v(S.ringX);
  const split = v(S.split);
  const leftX = lerp(rx, 350, split);
  const rightX = lerp(rx, 935, split);
  const rk = lerp(1, 0.78, split);

  const verdict = verdictAt(PASSES, clock);
  const shock = v(S.shock);
  const flash = Math.max(verdict.amt, shock);
  const flashColor = shock > verdict.amt ? BAD : verdict.color;

  // ── the pile (line 2) ──
  const pileIn = v(S.pile);
  const pileLeft = PILE.filter((p) => clock < p.t - (rx - PILE_X) / 440).length;

  // ── tiles after the split ──
  const sparse = v(S.sparse);
  const dense = v(S.dense);
  const leftTiles: Tile[] = sparse > 0 ? [{ k: SPARSE_SLOT, maker: 1, a: sparse, lit: 0.6 + 0.3 * Math.sin(clock * 1.7) }] : [];
  const rightTiles: Tile[] =
    dense > 0
      ? DENSE.map((t, i) => ({ ...t, a: stag(dense, i, DENSE.length, 10), lit: 0.15 + 0.15 * Math.sin(clock * 1.3 + i) }))
      : [];

  // ── knobs (lines 7–9) ──
  const spin = v(S.spin);
  const blur = v(S.blur);
  const lock = v(S.lock);
  const solo = v(S.solo);
  const knobFade = 1 - v(S.fanOut);
  // the spin channel stops at "one thing at a time"; only the data knob keeps turning after it
  const knobTurn = (i: number) => [-0.6, 1.9, 0.4][i] + spin * 34 + (i === 1 ? solo * 3.2 : 0);

  const barK = v(S.barK);
  const by = barY(barK);
  const front = (geo: RingGeo) => (
    <>
      <CutoffBar g={geo} y={by - RY} draw={v(S.cutoff)} opacity={1 - v(S.cutOut)} />
      {v(S.crack) > 0 && (
        <g opacity={1 - v(S.clear5)}>
          <path
            d={crackPath(geo)}
            fill="none"
            stroke="#05070a"
            strokeWidth={9}
            strokeDasharray="400"
            strokeDashoffset={400 * (1 - v(S.crack))}
          />
          <path
            d={crackPath(geo)}
            fill="none"
            stroke={BAD}
            strokeWidth={2.6}
            strokeDasharray="400"
            strokeDashoffset={400 * (1 - v(S.crack))}
          />
        </g>
      )}
      {KNOBS.map((kn, i) => (
        <Knob
          key={i}
          g={geo}
          phi={kn.phi}
          turn={knobTurn(i)}
          opacity={v(S.knobLbl[i]) * knobFade}
          blur={i === 1 ? blur : blur * (1 - lock)}
        />
      ))}
    </>
  );

  const fan = v(S.fan) * (1 - v(S.fanOut));
  const verdictOn = 1 - split;

  // numbers: 1% sits over the grid as "error rate" ("tuned cutoff (explained next)" under it), is named "equal error
  // rate", goes while the toy runs, comes back, then moves to the top as the classic set's score, "its home test"
  const one = v(S.one);
  const homeUp = smooth(v(S.homeUp));
  const clear5 = 1 - v(S.clear5);
  const oneOut = v(S.oneOut);
  const oneBack = v(S.oneBack);
  const stackOp = clamp(one * (1 - oneOut) + oneBack);
  const oneX = lerp(1000, 730, homeUp);
  const oneY = lerp(166, 120, homeUp);
  const oneSize = lerp(96, 54, homeUp);
  const errLbl = v(S.errLbl);
  const homeLbl = v(S.homeLbl);
  const pairOn = 1 - v(S.pairOut);
  const cutOn = 1 - v(S.cutOut);

  // the scores: each tag pops out of the ring as its clip passes, then flies to its place in the column
  const g0 = ringGeo(theta);
  const halfW = (cx: number, side: number, y: number) => cx + side * g0.a * Math.sqrt(Math.max(0, 1 - (y / g0.R) ** 2));
  const barL = rx + halfW(g0.X0 + g0.d, -1, by - RY) - 10;
  const barR = rx + halfW(g0.X0, 1, by - RY) + 10;
  const cutDraw = v(S.cutoff);
  const ringsOn = clamp(cutDraw * 2 - 1);
  let missed = 0;
  let falseAlarms = 0;
  for (let r = 0; r < SCORES.length; r++) {
    if (TRUTH[r] === 'fake') missed += above(r, barK) > 0.5 ? 1 : 0;
    else falseAlarms += above(r, barK) < 0.5 ? 1 : 0;
  }
  const counters = v(S.counters);
  const mp = v(S.matchPulse);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the fan of 80 copies, receding behind the ring */}
      {fan > 0.001 &&
        Array.from({ length: 80 }, (_, j) => {
          const i = 79 - j;
          const u = stag(fan, i, 80, 18);
          if (u <= 0) return null;
          const t = (i + 1) / 80;
          const cx = rx + 470 * Math.pow(t, 0.85) * u;
          const cy = RY - 70 * t * u;
          return <RingGhost key={i} cx={cx} cy={cy} k={1 - 0.62 * Math.pow(t, 0.7) * u} theta={theta} opacity={(0.5 - 0.35 * t) * u} />;
        })}

      {/* the right-hand copy after the split */}
      {split > 0.001 && <Ring id={ID} cx={rightX} cy={RY} k={rk} theta={theta} tiles={rightTiles} />}

      <Ring
        id={ID}
        cx={leftX}
        cy={RY}
        k={rk}
        theta={theta}
        draw={v(S.ringDraw)}
        opacity={v(S.ringDraw) > 0 ? 1 : 0}
        flash={flash * verdictOn}
        flashColor={flashColor}
        tiles={leftTiles}
        front={front}
      >
        <g transform={`translate(0,${RY})`}>
          <Passes passes={PASSES} clock={clock} ringX={rx} phase={phase} />
        </g>
      </Ring>

      {/* line 0: a call comes in; her voice draws out of the handset, then turns into a fake of it */}
      <Handset
        x={PHONE_X}
        y={RY}
        size={92}
        clock={clock}
        ring={v(S.ringing)}
        color={mix(REAL, FAKE, heroFake)}
        opacity={v(S.phone) * heroOpacity}
      />
      {heroOpacity > 0.001 && (
        <g
          transform={`translate(${lerp(HERO_X, 120, smooth(heroOut))},${RY}) scale(${lerp(1, 0.4, smooth(heroOut))})`}
          opacity={heroOpacity}
        >
          <Ribbon
            x={0}
            y={0}
            w={600}
            h={105}
            kind={3}
            seed={2}
            phase={phase}
            fake={heroFake}
            grain={heroFake}
            ripple={heroFake > 0 && heroFake < 1 ? heroFake : 0}
            grainGlow={0.3}
            draw={v(S.heroDraw)}
          />
          <Label x={0} y={170} size={34} color={mix(REAL, FAKE, heroFake)} opacity={v(S.heroLbl) * (1 - heroOut * 3)}>
            {heroFake < 0.5 ? 'her voice' : 'a fake of it'}
          </Label>
          <Label x={0} y={212} size={24} color={DIM} weight={500} opacity={v(S.heroLbl) * (1 - heroOut * 3)}>
            an example
          </Label>
        </g>
      )}

      {/* line 1: the name */}
      <Label x={720} y={128} size={34} anchor="start" opacity={v(S.detLbl)}>
        detector
      </Label>
      <VerdictTag v={verdict} x={rx} y={verdictY(RY)} opacity={verdictOn * (1 - v(S.solved))} />

      {/* line 2: the test set */}
      {pileIn > 0.001 && (
        <g opacity={pileIn}>
          {Array.from({ length: pileLeft }, (_, i) => (
            <Ribbon
              key={i}
              x={PILE_X}
              y={RY + 110 - i * 22}
              w={150}
              h={9}
              kind={i % 3 === 1 ? 'real' : i % 4}
              seed={40 + i}
              phase={phase * 0.3 + i}
              grain={0}
            />
          ))}
          <Label x={PILE_X} y={RY - 160} size={30} opacity={pileLeft > 0 ? 1 : clamp(1 - (clock - PILE[PILE_N - 1].t) * 2)}>
            test set
          </Label>
        </g>
      )}

      {/* the home-test grid, and its 1% */}
      <DotGrid x={GX} y={290} gap={20} r={6.5} shown={v(S.grid1)} red={v(S.red1)} opacity={1 - v(S.grid1Out)} />
      {one > 0 && (
        <g opacity={clear5}>
          <Label x={oneX} y={oneY} size={oneSize} weight={700} opacity={stackOp * v(S.oneNum)}>
            1%
          </Label>
          <Label x={CXR} y={224} size={30} color={DIM} opacity={stackOp * (1 - errLbl) * (1 - homeUp)}>
            error rate
          </Label>
          <Label x={CXR} y={224} size={30} color={INK} opacity={stackOp * errLbl * (1 - homeUp)}>
            equal error rate
          </Label>
          <Label x={CXR} y={256} size={22} color={DIM} weight={500} opacity={one * (1 - oneOut)}>
            tuned cutoff (explained next)
          </Label>
          <Label x={790} y={113} size={28} anchor="start" color={DIM} opacity={stackOp * homeUp}>
            classic set
            <tspan fill={INK} opacity={homeLbl}>
              {' = its home test'}
            </tspan>
          </Label>
        </g>
      )}

      {/* line 3: the scores, split by the cutoff; the two mistakes, tuned until they are the same size */}
      {pairOn > 0.001 && (
        <g opacity={pairOn}>
          {ORDER.map((r, i) => {
            const t0 = SCORED[i].t;
            const u = clamp((clock - t0) / 0.18);
            if (u <= 0) return null;
            const fly = smooth((clock - t0 - 0.12) / 0.6);
            const x = lerp(rx + 150, COLX, fly);
            const y = lerp(RY - 46, tagY(r), fly);
            const real = TRUTH[r] === 'real';
            const up = above(r, barK);
            const err = (real ? 1 - up : up) * ringsOn;
            const c = real ? REAL : FAKE;
            return (
              <g key={r} opacity={u}>
                {err > 0.01 && <rect x={x - 41} y={y - 17} width={82} height={34} rx={17} fill="none" stroke={BAD} strokeWidth={3} opacity={err} />}
                <rect x={x - 34} y={y - 12} width={68} height={24} rx={12} fill="#111821" stroke={c} strokeWidth={2} />
                <Label x={x} y={y + 7} size={20} weight={600} color={c}>
                  {SCORES[r]}
                </Label>
              </g>
            );
          })}
          <Label x={COLX} y={tagY(-1.4)} size={22} weight={500} color={DIM} opacity={clamp((clock - scoreStart) * 2)}>
            8 made-up clips
          </Label>
        </g>
      )}
      {cutDraw > 0.001 && cutOn > 0.001 && (
        <g opacity={cutOn}>
          {/* the cutoff runs on past the ring, across the column of scores */}
          <line x1={lerp(barL, 296, cutDraw)} y1={by} x2={barL} y2={by} stroke={RING} strokeWidth={2} strokeDasharray="6 6" strokeOpacity={0.55} />
          <line x1={barR} y1={by} x2={lerp(barR, COLX + 52, cutDraw)} y2={by} stroke={RING} strokeWidth={2} strokeDasharray="6 6" strokeOpacity={0.7} />
          <Label x={COLX + 62} y={by - 12} size={26} anchor="start" color={REAL} opacity={clamp(cutDraw * 2 - 1) * pairOn}>
            real
          </Label>
          <Label x={COLX + 62} y={by + 30} size={26} anchor="start" color={FAKE} opacity={clamp(cutDraw * 2 - 1) * pairOn}>
            fake
          </Label>
          <CutoffTag x={284} y={by + 10} name={clamp(cutDraw * 2 - 1)} tuned={0} />
        </g>
      )}
      {pairOn > 0.001 && counters > 0.001 && (
        <g opacity={pairOn * counters}>
          <Label x={CNT_X} y={340} size={28 * (1 + 0.18 * mp)} anchor="start" color={FAKE}>
            missed fakes: {missed}
          </Label>
          <Label x={CNT_X} y={382} size={28 * (1 + 0.18 * mp)} anchor="start" color={REAL}>
            false alarms: {falseAlarms}
          </Label>
          <Label x={CNT_X} y={436} size={28} anchor="start" opacity={v(S.match)}>
            equal error rate:
          </Label>
          <Label x={CNT_X} y={468} size={26} anchor="start" color={DIM} weight={500} opacity={v(S.match)}>
            where they match
          </Label>
        </g>
      )}

      {/* line 4: nine test sets none of them trained on, pooled into one grid: 10–44% */}
      <g opacity={clear5}>
        {v(S.cards) > 0.001 &&
          v(S.pool) < 1 &&
          CARD_MAKERS.map((m, i) => {
            const u = smooth(stag(v(S.cards), i, 9, 3));
            if (u <= 0) return null;
            const p = smooth(stag(v(S.pool), i, 9, 4));
            const c = i % 3;
            const r = Math.floor(i / 3);
            const cx = lerp(CXR + (c - 1) * (CARD_W + CARD_GAP), CXR, p);
            const cy = lerp(CARDS_Y + (r - 1) * (CARD_H + CARD_GAP), CARDS_Y, p);
            const x = lerp(1340, cx, u);
            const sc = 1 - p;
            return (
              <g key={i} opacity={Math.min(1, u * 2) * (1 - p)} transform={`translate(${x},${cy}) scale(${sc})`}>
                <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={5} fill={`url(#${ID}-g${m})`} stroke={FAKE} strokeOpacity={0.7} strokeWidth={1.6} />
              </g>
            );
          })}
        <DotGrid x={GX + 9} y={322} gap={18} r={6} shown={v(S.grid2)} red={v(S.red2)} range={v(S.range2)} />
        <Label x={CXR} y={216} size={84} weight={700} color={BAD} opacity={v(S.num2)}>
          10–44%
        </Label>
        <Label x={CXR} y={258} size={28} color={DIM} opacity={clamp(v(S.cards) * 2)}>
          nine test sets
          <tspan opacity={v(S.pool)}>, pooled</tspan>
        </Label>
        <Label x={CXR} y={290} size={20} color={DIM} weight={500} opacity={v(S.num2)}>
          pooled: all their clips counted as one pile
        </Label>
      </g>

      {/* line 5: looks solved — struck through */}
      {v(S.solved) > 0 && (
        <g opacity={v(S.solved) * clear5}>
          <Label x={500} y={70} size={38} weight={600}>
            looks solved
          </Label>
          <line x1={385} y1={58} x2={385 + 230 * v(S.crack)} y2={58} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}

      {/* line 6: new makers, languages and lines */}
      {NEW.map((n, i) => {
        const u = smooth(v(S.arrive[i]));
        if (u <= 0) return null;
        const out = smooth(v(S.newOut));
        const x = lerp(lerp(n.fromX, n.x, u), rx, out * 0.8);
        const y = lerp(lerp(n.fromY, n.y, u), RY, out * 0.8);
        const nm = v(S.named[i]);
        return (
          <g key={i} opacity={(1 - out) * Math.min(1, u * 1.5) * (0.4 + 0.6 * clamp(nm))} transform={`translate(${x},${y}) scale(${(1 - 0.5 * out) * (0.85 + 0.15 * nm)}) translate(${-x},${-y})`}>
            <Ribbon x={x} y={y} w={250} h={46} kind={n.maker} seed={n.seed} phase={phase + i} noise={n.noise * (0.3 + 0.7 * clamp(nm))} grainGlow={0.5 * clamp(nm)} />
            <Label x={x} y={y + 82} size={30} color={INK} opacity={clamp(nm)}>
              {n.label}
            </Label>
          </g>
        );
      })}

      {/* line 7: from outside, why? */}
      <Label x={rx + 20} y={RY + 40} size={120} weight={300} color={DIM} opacity={v(S.why)}>
        ?
      </Label>

      {/* line 7: the three knobs' names */}
      {KNOBS.map((kn, i) => {
        const o = v(S.knobLbl[i]) * (1 - v(S.lblOut));
        if (o <= 0.001) return null;
        const [kx, ky] = bandPoint(ringGeo(theta), kn.phi, 0);
        const locked = i !== 1 ? lock : 0;
        return (
          <g key={i} opacity={o}>
            <line x1={rx + kx + 24} y1={RY + ky} x2={KNOB_LX - 12} y2={kn.y - 10} stroke={RING} strokeOpacity={0.35} strokeWidth={1.5} />
            <Label x={KNOB_LX} y={kn.y} size={32} anchor="start" color={mix(INK, DIM, locked)}>
              {kn.label}
            </Label>
            {locked > 0.01 && (
              <Label x={KNOB_LX} y={kn.y + 32} size={22} anchor="start" color={DIM} weight={500} opacity={locked}>
                held still
              </Label>
            )}
            {i === 2 && (
              <>
                <Label x={KNOB_LX} y={kn.y + 38} size={24} anchor="start" color={INK} weight={500} opacity={v(S.gloss)}>
                  tricks: noise, codec squeeze,
                </Label>
                <Label x={KNOB_LX} y={kn.y + 68} size={24} anchor="start" color={INK} weight={500} opacity={v(S.gloss)}>
                  echo, pitch
                </Label>
              </>
            )}
          </g>
        );
      })}

      {/* line 8: more than 80 */}
      {v(S.eighty) > 0 && (
        <g opacity={v(S.eighty) * (1 - v(S.fanOut))}>
          <Label x={190} y={196} size={32} color={DIM}>
            more than
          </Label>
          <Label x={190} y={345} size={124} weight={700}>
            80
          </Label>
          <Label x={190} y={412} size={30} color={DIM}>
            detectors
          </Label>
        </g>
      )}

      {/* line 9: same design, different data */}
      <Label x={640} y={98} size={32} opacity={v(S.sameLbl)}>
        same design
      </Label>
      <Label x={640} y={312} size={30} color={FAKE} opacity={v(S.diffLbl)}>
        different data
      </Label>
      {/* "fewer training tricks": the same definition as on the knob, under both halves, since it is one list */}
      <Label x={640} y={502} size={24} color={INK} weight={500} opacity={v(S.fewer)}>
        tricks = noise, codec squeeze, echo, pitch
      </Label>
      {v(S.wait) > 0 && (
        <Ribbon x={lerp(-60, 100, smooth(v(S.wait)))} y={RY + Math.sin(clock * 1.4) * 6} w={110} h={28} kind={6} seed={7} phase={phase} opacity={v(S.wait)} />
      )}
    </g>
  );
}

export const vizScene = () => scene;
