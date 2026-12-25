// Voices It Never Heard, chapter 3: the wall sorted into four families; one type held out leaves a dark gap that its
// clips slip through (GAN vocoders 38%, flow-trained 45%, voice changers 22–41%); ten times the audio barely moves
// the error; the rule is coverage, and one gap is left for a maker nobody trained on.
import { mulberry32, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CastDefs,
  DIM,
  DotGrid,
  FAKE,
  INK,
  Label,
  Passes,
  RING,
  Ribbon,
  Ring,
  SLOTS,
  Swatch,
  VerdictTag,
  bandPoint,
  clamp,
  lerp,
  mix,
  ringGeo,
  rowLeft,
  rowPhi,
  slotCenter,
  smooth,
  span,
  stag,
  verdictAt,
  verdictY,
} from './cast';
import type { Pass, RingGeo, Tile } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'voices-it-never-heard-3';
const D = voice.duration;
const THETA3 = (44 * Math.PI) / 180;
const RX = 640;
const RY = 290;

// ── the wall, sorted into bays ──
const BAYS = [
  { name: 'reads text', r0: 0, r1: 4 },
  { name: 'changes voice', r0: 4, r1: 6 },
  { name: 'codec', r0: 6, r1: 9 },
  { name: 'vocoder', r0: 9, r1: 14 },
];
const HOME: (number | null)[] = Array.from({ length: SLOTS }, (_, k) => {
  if (k < 12) return [0, 5, 1][Math.floor(k / 4)];
  if (k < 15) return [2, 9, 6][k - 12];
  if (k < 18) return null;
  if (k < 23) return 4;
  if (k < 27) return 8;
  if (k < 33) return 3; // GAN vocoders
  if (k < 36) return 7; // flow vocoders
  if (k < 40) return 11;
  return null;
});
const GAN = [27, 28, 29, 30, 31, 32];
const FLOW = [33, 34, 35];
const VOICE = [12, 13, 14];
const GAP = 22;
const NEW_MAKER = 10;
const FILLED = HOME.map((m, k) => (m === null ? -1 : k)).filter((k) => k >= 0);
// where each swatch sat before the sort: a shuffle of the wall
const SHUFFLE = (() => {
  const rand = mulberry32(303);
  const slots = Array.from({ length: SLOTS }, (_, k) => k);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
})();
// where each swatch pours in from, in coverage
const POUR_FROM = FILLED.map((k, i) => {
  const a = (i / FILLED.length) * Math.PI * 2 + 0.4;
  return [Math.cos(a) * 640 - 0 * k, Math.sin(a) * 420] as [number, number];
});

// ── right column ──
const CXR = 1045;
const GX = CXR - 90;
const GY = 300;

// ── the GAN cluster, then forger and critic ──
const CL = { x: CXR, y: 300 };
const FORGER = { x: CXR - 120, y: 300 };
const CRITIC = { x: CXR + 120, y: 300 };

// ── clips ──
const tGan = voice.on(3, 'held out');
const WAIT_X = 150;
const tSeen = voice.on(3, 'Vocoder');
const tFlowGan = voice.on(4, 'GANs');
const vcAt = [voice.on(5, 'Hold'), voice.on(5, 'Hold') + 1.15, voice.on(5, 'Hold') + 2.3];
const PASSES: Pass[] = [
  { t: tSeen + 0.4, kind: 7, verdict: 'fake', w: 230, to: RX + 200, seed: 61 },
  { t: tSeen + 1.3, kind: 11, verdict: 'fake', w: 230, to: RX + 200, seed: 62 },
  { t: tSeen + 2.2, kind: 7, verdict: 'fake', w: 230, to: RX + 200, seed: 63 },
  { t: tFlowGan, kind: 3, verdict: 'real', wrong: true, w: 230, to: RX + 200, seed: 64 },
  ...VOICE.map((k, i) => ({ t: vcAt[i] + 0.55, kind: HOME[k] ?? 2, verdict: 'real' as const, wrong: true, w: 220, speed: 420, to: RX + 200, seed: 70 + i })),
];
// the held-out GAN clip that waits at the left and then slips through
const GAN_CLIP: Pass = { t: tGan, kind: 3, verdict: 'real', wrong: true, seed: 66 };
const VERDICTS = [...PASSES, GAN_CLIP];

// ── more audio: a chart beside the ring, audio across (10% to 100%), error rate up, to scale ──
// the ring steps left for it (lines 6–7)
const CHART_RX = 330;
const CHART_RK = 0.8;
const X0 = 640;
const X1 = 1010;
const audX = (p: number) => X0 + ((p - 10) / 90) * (X1 - X0);
const errY = (v: number) => 380 - 19 * v;
const AXIS_Y = errY(0);
// the pooled line (6.87% → 6.09%), then the tests it splits into: the two with the most varied fakes kept
// improving; the easy sets are a sketch, flat near the bottom
const POOLED = [6.87, 6.09] as const;
const TESTS: { a: number; b: number; varied: boolean }[] = [
  { a: 14.0, b: 10.7, varied: true },
  { a: 1.5, b: 0.16, varied: true },
  { a: 0.95, b: 0.95, varied: false },
  { a: 0.3, b: 0.3, varied: false },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — four families
  const sort = ch('sort');
  const bayLbl = [ch('bay0'), ch('bay1'), ch('bay2'), ch('bay3')];
  const vocGlow = ch('vocGlow');
  const sketch = ch('sketch');
  const toAudio = ch('toAudio');
  tl.tween(sort, 1, { at: voice.on(0, 'four families') - 0.1, dur: 2.6, ease: ease.move });
  tl.tween(bayLbl[0], 1, { at: voice.on(0, 'read text') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bayLbl[1], 1, { at: voice.on(0, 'voice changers') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bayLbl[2], 1, { at: voice.on(0, 'codecs') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bayLbl[3], 1, { at: voice.on(0, 'vocoders') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(vocGlow, 1, { at: voice.on(0, 'vocoders'), dur: 0.4, ease: ease.enter });
  tl.tween(vocGlow, 0, { at: voice.on(0, 'vocoders') + 1.2, dur: 0.8, ease: ease.enter });
  tl.tween(sketch, 1, { at: voice.on(0, 'sketch') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(toAudio, 1, { at: voice.on(0, 'into audio') - 0.05, dur: 0.9, ease: ease.move });

  // 1 — hold one type out
  const sketchOut = ch('sketchOut');
  const ganOut = ch('ganOut');
  const heldLbl = ch('heldLbl');
  const restGlow = ch('restGlow');
  const waitIn = ch('waitIn');
  tl.tween(sketchOut, 1, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(ganOut, 1, { at: voice.on(1, 'held') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(heldLbl, 1, { at: voice.on(1, 'held') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(restGlow, 1, { at: voice.on(1, 'every other') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(restGlow, 0, { at: voice.on(1, 'every other') + 1.4, dur: 0.8, ease: ease.enter });
  tl.tween(waitIn, 1, { at: voice.on(1, 'never saw') - 0.3, dur: 0.9, ease: ease.enter });

  // 2 — the GAN: a forger and a critic
  const vocEmph = ch('vocEmph');
  const common = ch('common');
  const ganLbl = ch('ganLbl');
  const forger = ch('forger');
  const critic = ch('critic');
  const duel = ch('duel');
  tl.tween(vocEmph, 1, { at: voice.on(2, 'Take') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(common, 1, { at: voice.on(2, 'most common') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ganLbl, 1, { at: voice.on(2, 'GAN') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(forger, 1, { at: voice.on(2, 'forger') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(critic, 1, { at: voice.on(2, 'critic') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(duel, 1, { at: voice.on(2, 'trained') - 0.1, dur: voice.end(2) - voice.on(2, 'trained') + 0.5, ease: ease.linear });

  // 3 — seen: at most 4%; GANs held out: 38%
  const clear2 = ch('clear2');
  const gShown = ch('gShown');
  const gRed = ch('gRed');
  const gRange = ch('gRange');
  const nSeen = ch('nSeen');
  const up1 = ch('up1');
  const nGan = ch('nGan');
  tl.tween(clear2, 1, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(vocEmph, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(gShown, 1, { at: tSeen, dur: voice.on(3, '4') - tSeen, ease: ease.linear });
  tl.tween(gRed, 4, { at: voice.on(3, '4') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(nSeen, 1, { at: voice.on(3, '4') - 0.05, dur: 0.5, ease: ease.pop });
  const blank1 = voice.on(3, 'With');
  tl.tween(up1, 1, { at: blank1, dur: 0.8, ease: ease.move });
  tl.tween(gShown, 0, { at: blank1, dur: 0.35, ease: ease.enter });
  tl.set(gRed, 0, blank1 + 0.4);
  tl.tween(gShown, 1, { at: tGan, dur: voice.on(3, '38') - tGan, ease: ease.linear });
  tl.tween(gRed, 38, { at: voice.on(3, '38') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(nGan, 1, { at: voice.on(3, '38') - 0.05, dur: 0.5, ease: ease.pop });

  // 4 — trained only on flow vocoders: 45%, close to a coin flip
  const flowOnly = ch('flowOnly');
  const flowLbl = ch('flowLbl');
  const up2 = ch('up2');
  const nFlow = ch('nFlow');
  const coin = ch('coin');
  const blank2 = voice.at(4);
  tl.tween(up2, 1, { at: blank2, dur: 0.8, ease: ease.move });
  tl.tween(gShown, 0, { at: blank2, dur: 0.35, ease: ease.enter });
  tl.set(gRed, 0, blank2 + 0.4);
  tl.tween(flowOnly, 1, { at: voice.on(4, 'only') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(flowLbl, 1, { at: voice.on(4, 'flow') - 0.05, dur: 0.5, ease: ease.enter });
  const rival = ch('rival');
  tl.tween(rival, 1, { at: voice.on(4, 'rival') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gShown, 1, { at: tFlowGan - 0.4, dur: voice.on(4, '45') - tFlowGan + 0.4, ease: ease.linear });
  tl.tween(gRed, 45, { at: voice.on(4, '45') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(nFlow, 1, { at: voice.on(4, '45') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(coin, 1, { at: voice.on(4, 'coin') - 0.1, dur: 1.0, ease: ease.linear });

  // 5 — voice changers: each of three types held out; 22–41%
  const restore = ch('restore');
  const up3 = ch('up3');
  const vcOut = [ch('vc0'), ch('vc1'), ch('vc2')];
  const nVc = ch('nVc');
  const thin = ch('thin');
  const blank3 = voice.at(5);
  tl.tween(restore, 1, { at: blank3, dur: 1.0, ease: ease.move });
  const vcLbl = ch('vcLbl');
  tl.tween(vcLbl, 1, { at: voice.on(5, 'Voice changers') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(up3, 1, { at: blank3, dur: 0.8, ease: ease.move });
  tl.tween(gShown, 0, { at: blank3, dur: 0.35, ease: ease.enter });
  tl.set(gRed, 0, blank3 + 0.4);
  vcOut.forEach((c, i) => {
    tl.tween(c, 1, { at: vcAt[i] - 0.05, dur: 0.4, ease: ease.move });
    tl.tween(c, 0, { at: vcAt[i] + 0.9, dur: 0.4, ease: ease.move });
  });
  tl.tween(gShown, 1, { at: vcAt[0], dur: voice.on(5, '22') - vcAt[0], ease: ease.linear });
  tl.tween(gRed, 22, { at: voice.on(5, '22') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(gRange, 22, { at: voice.on(5, '22') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(gRange, 41, { at: voice.on(5, '41') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(nVc, 1, { at: voice.on(5, '22') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(thin, 1, { at: voice.on(5, 'only a few') - 0.05, dur: 0.6, ease: ease.enter });

  // 6 — the ring steps aside; ten times the audio; the pooled error moves under a point, partly from a model change
  const clear5 = ch('clear5');
  const chart = ch('chart');
  const axis = ch('axis');
  const b1 = ch('b1');
  const bAll = ch('bAll');
  const drop = ch('drop');
  const under = ch('under');
  const model = ch('model');
  tl.tween(clear5, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(chart, 1, { at: voice.at(6) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(axis, 1, { at: voice.at(6) + 0.2, dur: 0.9, ease: ease.draw });
  tl.tween(b1, 1, { at: voice.on(6, 'More audio') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(bAll, 1, { at: voice.on(6, 'all of it') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(drop, 1, { at: voice.on(6, 'cut') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(under, 1, { at: voice.on(6, 'under one point') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(model, 1, { at: voice.on(6, 'partly') - 0.05, dur: 0.6, ease: ease.enter });

  // 7 — the pooled line splits into the tests: the most varied kept improving; new kinds fill the gap
  const fan = ch('fan');
  const creep = ch('creep');
  const variedLbl = ch('variedLbl');
  const hoursPulse = ch('hoursPulse');
  const gapOpen = ch('gapOpen');
  const gapFill = ch('gapFill');
  tl.tween(under, 0, { at: voice.on(7, 'tests') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(model, 0, { at: voice.on(7, 'tests') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fan, 1, { at: voice.on(7, 'tests') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(creep, 1, { at: voice.on(7, 'kept improving') - 0.05, dur: 2.4, ease: ease.move });
  tl.tween(variedLbl, 1, { at: voice.on(7, 'kept improving') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(hoursPulse, 1, { at: voice.on(7, 'Hours') - 0.05, dur: 2.6, ease: ease.linear });
  tl.tween(gapOpen, 1, { at: voice.on(7, 'Hours') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(gapFill, 1, { at: voice.on(7, 'new kinds') - 0.05, dur: 0.6, ease: ease.pop });

  // 8 — coverage
  const clear7 = ch('clear7');
  const empty = ch('empty');
  const cover = ch('cover');
  const pour = ch('pour');
  const transfer = ch('transfer');
  tl.tween(clear7, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(chart, 0, { at: voice.at(8) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(empty, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(cover, 1, { at: voice.on(8, 'coverage') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(pour, 1, { at: voice.on(8, 'as many') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(transfer, 1, { at: voice.on(8, 'still work') - 0.05, dur: 0.6, ease: ease.enter });

  // 9 — one gap left; a clip from a maker nobody trained on
  const transferOut = ch('transferOut');
  const coverOut = ch('coverOut');
  const worth = ch('worth');
  const lastGap = ch('lastGap');
  const stranger = ch('stranger');
  tl.tween(transferOut, 1, { at: voice.at(9), dur: 0.7, ease: ease.enter });
  tl.tween(coverOut, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(worth, 1, { at: voice.on(9, 'worth') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(stranger, 1, { at: voice.on(9, 'you have') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(lastGap, 1, { at: voice.on(9, 'nobody') - 0.05, dur: 0.7, ease: ease.move });

  return {
    tl, clock, sort, bayLbl, vocGlow, sketch, toAudio, sketchOut, ganOut, heldLbl, restGlow, waitIn,
    vocEmph, common, ganLbl, forger, critic, duel, clear2, gShown, gRed, gRange, nSeen, up1, nGan,
    flowOnly, flowLbl, rival, up2, nFlow, coin, restore, vcLbl, up3, vcOut, nVc, thin,
    clear5, chart, axis, b1, bAll, drop, under, model, fan, creep, variedLbl, hoursPulse, gapOpen, gapFill,
    clear7, empty, cover, pour, transfer, transferOut, coverOut, worth, lastGap, stranger,
  };
}
const scene = buildScene();

/** One line of the ledger, or the large reading under it. */
function Reading({ n, label, up, row, color, opacity }: { n: string; label: string; up: number; row: number; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  const u = smooth(up);
  const rowY = 108 + row * 48;
  return (
    <g opacity={opacity}>
      <Label x={lerp(CXR, CXR - 30, u)} y={lerp(276, rowY, u)} size={lerp(84, 42, u)} weight={700} color={color} anchor={u > 0.5 ? 'end' : 'middle'}>
        {n}
      </Label>
      <Label x={lerp(CXR, CXR - 14, u)} y={lerp(188, rowY - 4, u)} size={lerp(30, 26, u)} color={DIM} anchor={u > 0.5 ? 'start' : 'middle'}>
        {label}
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(S.clock);
  const phase = clock * 0.9;
  const theta = THETA3 + 0.035 * Math.sin(clock * 0.3);
  const geo = ringGeo(theta);
  const verdict = verdictAt(VERDICTS, clock);
  const chartU = smooth(v(S.chart));
  const rx = lerp(RX, CHART_RX, chartU);
  const rk = lerp(1, CHART_RK, chartU);

  // ── the wall ──
  const sort = v(S.sort);
  const ganOut = v(S.ganOut) * (1 - v(S.restore));
  const flowOnly = v(S.flowOnly) * (1 - v(S.restore));
  const empty = v(S.empty);
  const pour = v(S.pour);
  const vocGlow = v(S.vocGlow);
  const restGlow = v(S.restGlow);
  const transfer = v(S.transfer) * (1 - v(S.transferOut));
  const ganPassGlow = Math.max(0, 1 - Math.abs(clock - tGan) / 0.8);
  const common = v(S.common) * (1 - v(S.clear2));
  const thin = v(S.thin) * (1 - v(S.clear5));
  const gapOpen = v(S.gapOpen) * (1 - v(S.empty));
  const gapFill = v(S.gapFill);
  const lastGap = v(S.lastGap);

  const tiles: Tile[] = [];
  FILLED.forEach((k, i) => {
    const maker = k === GAP && gapFill > 0.5 ? NEW_MAKER : (HOME[k] as number);
    const isGan = GAN.includes(k);
    const isFlow = FLOW.includes(k);
    const isVoc = k >= 27;
    let a = 1;
    let lit = 0.12;
    let hole = 0;
    let dx = 0;
    let dy = 0;
    if (isGan) {
      a *= 1 - ganOut;
      dx = 90 * ganOut;
      hole = Math.max(ganOut, 0) * (0.7 + 0.3 * Math.max(common, ganPassGlow));
    }
    if (!isFlow) a *= 1 - flowOnly;
    else lit = Math.max(lit, flowOnly * 0.6);
    const vi = VOICE.indexOf(k);
    if (vi >= 0) {
      const o = v(S.vcOut[vi]);
      a *= 1 - o;
      dx += 60 * o;
      hole = Math.max(hole, o);
    }
    if (k === GAP) {
      const open = gapOpen * (1 - gapFill);
      a *= 1 - open;
      hole = Math.max(hole, open);
      if (gapFill > 0.5) lit = Math.max(lit, 0.9 * (1 - span(clock, voice.on(7, 'new kinds') + 1, voice.on(7, 'new kinds') + 3)));
      a *= 1 - lastGap;
      hole = Math.max(hole, lastGap);
    }
    // coverage: empty the wall, then pour every swatch back in from all sides
    if (empty > 0) {
      const u = smooth(stag(pour, i, FILLED.length, 10));
      a *= lerp(1 - empty, 1, u > 0 ? 1 : 0) * (pour > 0 ? Math.min(1, u * 2) : 1);
      if (pour > 0 && u < 1) {
        dx += POUR_FROM[i][0] * (1 - u);
        dy += POUR_FROM[i][1] * (1 - u);
      }
    }
    if (isVoc) lit = Math.max(lit, vocGlow * 0.8, isGan ? 0 : restGlow * 0.8);
    if (transfer > 0 && (isGan || k < 12)) lit = Math.max(lit, transfer * (0.75 + 0.25 * Math.sin(clock * 4 + k)));
    tiles.push({ k, maker, a, lit, hole: k === GAP || isGan || vi >= 0 ? hole : 0, from: SHUFFLE[i], move: smooth(stag(sort, i, FILLED.length, 14)), dx, dy });
  });

  const sepOn = smooth(span(sort, 0.6, 1));
  const back = (g: RingGeo) => (
    <g opacity={sepOn * (1 - empty * (1 - smooth(pour)))}>
      {BAYS.slice(1).map((b) => {
        const [x0, y0] = bandPoint(g, rowPhi(b.r0), 0);
        const [x1, y1] = bandPoint(g, rowPhi(b.r0), g.L);
        return <line key={b.name} x1={x0} y1={y0} x2={x1} y2={y1} stroke={RING} strokeOpacity={0.55} strokeWidth={2} />;
      })}
      {transfer > 0.01 &&
        [...GAN, 1, 4, 7, 10].map((k) => {
          const [cx, cy] = slotCenter(g, k);
          return [-1, 1].map((dir) => {
            const [nx, ny] = slotCenter(g, Math.max(0, Math.min(SLOTS - 1, k + dir * 3)));
            return <line key={`${k}${dir}`} x1={cx} y1={cy} x2={lerp(cx, nx, 0.9 * transfer)} y2={lerp(cy, ny, 0.9 * transfer)} stroke="#fff1dc" strokeWidth={2} opacity={0.8 * transfer} strokeLinecap="round" />;
          });
        })}
    </g>
  );

  // bay labels
  const bayFade = (1 - flowOnly) * (1 - empty * (1 - smooth(pour))) * (1 - chartU);
  const vocEmph = v(S.vocEmph);
  const bayLabel = (b: (typeof BAYS)[number], i: number) => {
    const [x, y] = rowLeft(geo, (b.r0 + b.r1) / 2);
    const isVoc = i === 3;
    const isVc = i === 1;
    const emph = isVoc ? Math.max(vocEmph, vocGlow) : isVc ? Math.max(thin, v(S.vcLbl) * (1 - v(S.clear5))) : 0;
    return (
      <g key={b.name}>
        <Label x={RX + x - 22} y={RY + y + 10} size={lerp(28, 32, emph)} anchor="end" color={mix(INK, FAKE, emph)} opacity={v(S.bayLbl[i]) * bayFade}>
          {b.name}
        </Label>
        {isVc && (
          <Label x={RX + x - 22} y={RY + y + 40} size={22} anchor="end" color={INK} weight={500} opacity={thin * bayFade}>
            only a few systems
          </Label>
        )}
      </g>
    );
  };

  // the GAN cluster set aside, which then becomes forger and critic
  const clear2 = 1 - v(S.clear2);
  const ganOutRaw = v(S.ganOut);
  const ganLbl = v(S.ganLbl);
  const cluster = GAN.map((k, i) => {
    const [tx, ty] = slotCenter(geo, k);
    const u = smooth(span(ganOutRaw, 0.25, 1));
    const cx = CL.x + ((i % 3) - 1) * 50;
    const cy = CL.y + (Math.floor(i / 3) - 0.5) * 50;
    const gather = smooth(ganLbl);
    return (
      <Swatch
        key={k}
        id={ID}
        x={lerp(lerp(RX + tx, cx, u), CL.x, gather)}
        y={lerp(lerp(RY + ty, cy, u), CL.y, gather)}
        size={lerp(28, 42, u) * (1 - 0.6 * gather)}
        maker={3}
        lit={common}
        opacity={(ganOutRaw > 0.05 ? 1 : 0) * clear2 * (1 - gather)}
      />
    );
  });
  const duel = v(S.duel);
  const duelX = CL.x + 50 * Math.sin(duel * Math.PI * 5);

  // the clip that waits on the left and slips through on "held out"
  const waitIn = v(S.waitIn);
  const ganX = clock < tGan - (RX - WAIT_X) / 330 ? WAIT_X : RX + (clock - tGan) * 330;

  // the grid's readings
  const clear5 = 1 - v(S.clear5);
  const up3 = v(S.up3);

  // coin
  const coin = v(S.coin);
  const coinOn = coin > 0 ? 1 - v(S.restore) : 0;

  // stack of audio and the error axis
  const axis = v(S.axis) * (1 - v(S.clear7));
  const b1 = v(S.b1);
  const bAll = v(S.bAll);
  const hoursPulse = v(S.hoursPulse);
  const fan = smooth(v(S.fan));
  const creep = v(S.creep);

  return (
    <g>
      <CastDefs id={ID} />
      <Ring id={ID} cx={rx} cy={RY} k={rk} theta={theta} tiles={tiles} flash={verdict.amt} flashColor={verdict.color} back={back}>
        <g transform={`translate(0,${RY})`}>
          <Passes passes={PASSES} clock={clock} ringX={RX} phase={phase} />
        </g>
        {waitIn > 0 && ganX < RX + 200 && (
          <Ribbon x={ganX} y={RY + (ganX === WAIT_X ? Math.sin(clock * 1.5) * 5 : 0)} w={200} kind={3} seed={66} phase={phase} opacity={waitIn * (1 - span(ganX, RX + 80, RX + 200))} />
        )}
        {v(S.stranger) > 0 && (
          <Ribbon x={lerp(-160, 165, smooth(v(S.stranger)))} y={RY + Math.sin(clock * 1.3) * 5} w={200} kind={NEW_MAKER} seed={88} phase={phase} grainGlow={0.4} opacity={clamp(v(S.stranger) * 2)} />
        )}
      </Ring>
      <VerdictTag v={verdict} x={RX} y={verdictY(RY)} />

      {BAYS.map(bayLabel)}
      {/* flow: the only vocoders it trained on */}
      {(() => {
        const [x, y] = rowLeft(geo, 11.5);
        return (
          <>
            <Label x={RX + x - 22} y={RY + y + 10} size={30} anchor="end" color={FAKE} opacity={v(S.flowLbl) * flowOnly}>
              flow vocoders only
            </Label>
            <Label x={RX + x - 22} y={RY + y + 42} size={24} anchor="end" color={INK} weight={500} opacity={v(S.rival) * flowOnly}>
              a rival design
            </Label>
          </>
        );
      })()}

      {/* line 0: a sketch of the sound becomes audio */}
      {v(S.sketch) > 0 && (
        <g opacity={1 - v(S.sketchOut)}>
          <path
            d="M890,420 l18,-28 l14,46 l16,-60 l14,70 l18,-52 l14,30 l16,-40 l14,52 l16,-34 l14,20 l18,-12 l14,6 l20,0"
            fill="none"
            stroke={DIM}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeDasharray="420"
            strokeDashoffset={420 * (1 - v(S.sketch))}
            opacity={1 - smooth(v(S.toAudio))}
          />
          <Ribbon x={1010} y={420} w={250} h={46} kind={11} seed={77} phase={phase} opacity={smooth(v(S.toAudio))} ripple={v(S.toAudio) < 1 ? v(S.toAudio) : 0} />
          <Label x={1010} y={500} size={28} color={DIM} opacity={v(S.sketch) * (1 - smooth(v(S.toAudio)))}>
            sketch
          </Label>
          <Label x={1010} y={500} size={28} color={FAKE} opacity={smooth(v(S.toAudio))}>
            audio
          </Label>
        </g>
      )}

      {/* lines 1–2: the GAN type set aside, then a forger and a critic */}
      {cluster}
      <Label x={CL.x} y={CL.y - 76} size={30} color={DIM} opacity={v(S.heldLbl) * clear2 * (1 - ganLbl)}>
        held out
      </Label>
      <Label x={CL.x} y={CL.y - 76} size={32} color={FAKE} opacity={ganLbl * clear2}>
        GAN
      </Label>
      {v(S.forger) > 0 && (
        <g opacity={v(S.forger) * clear2}>
          <circle cx={FORGER.x} cy={FORGER.y} r={30} fill="#141b26" stroke={FAKE} strokeWidth={2.5} />
          <path d={`M${FORGER.x - 10},${FORGER.y + 12} L${FORGER.x + 9},${FORGER.y - 9} L${FORGER.x + 13},${FORGER.y - 5} L${FORGER.x - 6},${FORGER.y + 16} Z M${FORGER.x - 10},${FORGER.y + 12} L${FORGER.x - 13},${FORGER.y + 19} L${FORGER.x - 6},${FORGER.y + 16}`} fill="none" stroke={FAKE} strokeWidth={2} strokeLinejoin="round" />
          <Label x={FORGER.x} y={FORGER.y + 70} size={28}>
            forger
          </Label>
        </g>
      )}
      {v(S.critic) > 0 && (
        <g opacity={v(S.critic) * clear2}>
          <circle cx={CRITIC.x} cy={CRITIC.y} r={30} fill="#141b26" stroke={RING} strokeWidth={2.5} />
          <circle cx={CRITIC.x - 4} cy={CRITIC.y - 4} r={9} fill="none" stroke={RING} strokeWidth={2.4} />
          <line x1={CRITIC.x + 3} y1={CRITIC.y + 3} x2={CRITIC.x + 12} y2={CRITIC.y + 12} stroke={RING} strokeWidth={3} strokeLinecap="round" />
          <Label x={CRITIC.x} y={CRITIC.y + 70} size={28}>
            critic
          </Label>
        </g>
      )}
      {ganLbl > 0.3 && (
        <Ribbon x={duelX} y={CL.y} w={80} h={20} kind={3} seed={67} phase={phase} grain={1 - duel} opacity={clamp((ganLbl - 0.3) * 2) * clear2} />
      )}

      {/* lines 3–5: the grid and its readings */}
      <DotGrid x={GX} y={GY} gap={20} r={6.5} shown={v(S.gShown)} red={v(S.gRed)} range={v(S.gRange)} opacity={clear5} />
      <Reading n="4%" label="seen, at most" up={v(S.up1)} row={0} color={INK} opacity={v(S.nSeen) * (1 - v(S.restore))} />
      <Reading n="38%" label="GAN held out" up={v(S.up2)} row={1} color={BAD} opacity={v(S.nGan) * (1 - v(S.restore))} />
      <Reading n="45%" label="flow → GAN" up={up3} row={0} color={BAD} opacity={v(S.nFlow) * clear5} />
      <Label x={CXR} y={188} size={30} color={DIM} opacity={v(S.vcLbl) * clear5}>
        voice changers
      </Label>
      <Label x={CXR} y={276} size={84} weight={700} color={BAD} opacity={v(S.nVc) * clear5}>
        22–41%
      </Label>
      {coinOn > 0.001 && (
        <g opacity={coinOn}>
          <line x1={GX - 12} y1={GY + 90} x2={lerp(GX - 12, GX + 192, smooth(Math.min(1, coin * 2)))} y2={GY + 90} stroke={INK} strokeWidth={3} strokeDasharray="8 6" />
          <Label x={GX - 22} y={GY + 99} size={26} anchor="end" color={INK} opacity={clamp(coin * 3)}>
            coin flip
          </Label>
        </g>
      )}

      {/* lines 6–7: ten times the audio, and the error rate, to scale */}
      {axis > 0.001 && (
        <g opacity={Math.min(1, axis * 2)}>
          <line x1={X0} y1={AXIS_Y} x2={lerp(X0, X1, v(S.axis))} y2={AXIS_Y} stroke={RING} strokeOpacity={0.45} strokeWidth={2} />
          {/* the training audio, a bar along the axis that grows tenfold */}
          {(() => {
            const reach = lerp(10, 100, smooth(bAll));
            const pulse = hoursPulse > 0 && hoursPulse < 1 ? 0.5 + 0.5 * Math.sin(hoursPulse * Math.PI * 6) : 0;
            return (
              <g opacity={smooth(b1)}>
                <rect x={X0 - 6} y={AXIS_Y + 8} width={audX(reach) - X0 + 12} height={12} rx={6} fill={mix('#3b4a5e', '#7a8ca6', pulse)} opacity={0.9} />
                <Label x={X0 - 6} y={AXIS_Y + 48} size={22} anchor="start" color={DIM} weight={500}>
                  10% of the audio
                </Label>
                <Label x={X1 + 6} y={AXIS_Y + 48} size={22} anchor="end" color={DIM} weight={500} opacity={smooth(span(bAll, 0.7, 1))}>
                  100%
                </Label>
              </g>
            );
          })()}
          {(() => {
            const reach = lerp(10, 100, smooth(bAll));
            const endPooled = lerp(POOLED[0], POOLED[1], smooth(v(S.drop)));
            const pooledOn = 1 - fan;
            const t = (reach - 10) / 90;
            return (
              <>
                {/* the pooled line, which splits into the separate tests */}
                {TESTS.map((ts, j) => {
                  const a0 = lerp(POOLED[0], ts.a, fan);
                  const bEnd = ts.varied ? lerp(ts.a, ts.b, creep) : ts.b;
                  const a1 = lerp(endPooled, bEnd, fan);
                  const o = j === 0 ? 1 : fan;
                  if (o <= 0.001 || b1 <= 0.001) return null;
                  const color = ts.varied && fan > 0.5 ? FAKE : RING;
                  const y0 = errY(a0);
                  const y1 = lerp(errY(a0), errY(a1), t);
                  return (
                    <g key={j} opacity={o * smooth(b1)}>
                      <line x1={X0} y1={y0} x2={audX(reach)} y2={y1} stroke={color} strokeWidth={j === 0 && fan < 0.5 ? 4.5 : ts.varied ? 3 : 2} strokeLinecap="round" strokeOpacity={!ts.varied && fan > 0.5 ? 0.7 : 1} strokeDasharray={!ts.varied && fan > 0.5 ? '10 9' : undefined} />
                      <circle cx={X0} cy={y0} r={5.5} fill={color} />
                      <circle cx={audX(reach)} cy={y1} r={5.5} fill={color} />
                    </g>
                  );
                })}
                <g opacity={pooledOn}>
                  <Label x={(X0 + X1) / 2} y={errY(POOLED[0]) - 22} size={24} color={INK} opacity={smooth(b1)}>
                    all tests, pooled
                  </Label>
                  <Label x={X0 - 14} y={errY(POOLED[0]) + 9} size={26} anchor="end" weight={700} opacity={smooth(b1)}>
                    6.87%
                  </Label>
                  <Label x={X1 + 16} y={errY(endPooled) + 9} size={26} anchor="start" weight={700} opacity={smooth(span(bAll, 0.7, 1)) * smooth(v(S.drop))}>
                    6.09%
                  </Label>
                  <Label x={X1 + 16} y={errY(POOLED[1]) + 42} size={24} anchor="start" color={INK} opacity={v(S.under)}>
                    under one point
                  </Label>
                  <Label x={X1} y={errY(POOLED[1]) + 46} size={22} anchor="end" color={DIM} weight={500} opacity={v(S.model)}>
                    part of this is a model change,
                  </Label>
                  <Label x={X1} y={errY(POOLED[1]) + 72} size={22} anchor="end" color={DIM} weight={500} opacity={v(S.model)}>
                    not data
                  </Label>
                </g>
                {/* the tests, named */}
                <g opacity={fan}>
                  <Label x={X0} y={72} size={28} anchor="start" weight={700} color={FAKE} opacity={v(S.variedLbl)}>
                    kept improving
                  </Label>
                  <Label x={X0} y={errY(TESTS[0].a) - 14} size={24} anchor="start" color={FAKE}>
                    ASVspoof 5: 14.0 → 10.7%
                  </Label>
                  <Label x={X0} y={errY(TESTS[1].a) - 16} size={24} anchor="start" color={FAKE}>
                    SONAR: 1.5 → 0.16%
                  </Label>
                  <Label x={X1} y={AXIS_Y + 82} size={22} anchor="end" color={INK} weight={500}>
                    easy sets: solved with 5–10% of the audio
                  </Label>
                  <Label x={X1} y={AXIS_Y + 106} size={20} anchor="end" color={DIM} weight={500}>
                    dashed: a sketch, not data
                  </Label>
                </g>
              </>
            );
          })()}
        </g>
      )}

      {/* lines 8–9 */}
      <Label x={CXR + 20} y={300} size={72} weight={700} color={FAKE} opacity={v(S.cover) * (1 - v(S.coverOut))}>
        coverage
      </Label>
      <Label x={CXR + 20} y={190} size={40} weight={600} opacity={v(S.worth)}>
        worth testing
      </Label>
      {lastGap > 0.001 &&
        (() => {
          const [gx, gy] = slotCenter(geo, GAP);
          return (
            <g opacity={smooth(lastGap)}>
              <line x1={878} y1={RY + 52} x2={RX + gx + 16} y2={RY + gy} stroke={INK} strokeOpacity={0.55} strokeWidth={1.6} strokeDasharray="4 4" />
              <Label x={888} y={RY + 60} size={28} anchor="start" color={INK}>
                a maker it never met
              </Label>
            </g>
          );
        })()}
    </g>
  );
}

export const vizScene = () => scene;
