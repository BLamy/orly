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
  MistakeTag,
  Passes,
  REAL,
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
  if (k < 39) return 11; // diffusion vocoders
  if (k < 40) return 9; // autoregressive vocoders
  return null;
});
const GAN = [27, 28, 29, 30, 31, 32];
const FLOW = [33, 34, 35];
const VOICE = [12, 13, 14];
const GAP = 22;
const NEW_MAKER = 10;
const FILLED = HOME.map((m, k) => (m === null ? -1 : k)).filter((k) => k >= 0);
// line 7: on "new kinds" fresh swatches light up in the wall's empty slots (and stay: the wall is full from then on)
const EXTRA = [15, 16, 17, 40, 41];
const EXTRA_MAKER: Record<number, number> = { 15: 10, 16: 0, 17: 2, 40: 9, 41: 9 };
const ALL = [...FILLED, ...EXTRA];
// line 8: GAN clues that carry over, to a flow, a diffusion and an autoregressive vocoder swatch. Those three are
// lifted out of the wall to a row on the right, each under its own arrow, coloured, with its error under it
const ARROW_FROM = [32, 30, 28];
// each arrow's level as it passes over the nearer swatches (the flow arrow goes straight in)
const RAIL = [0, 334, 318];
const ARROW_TO = [34, 37, 39];
const TRANSFER = [
  { name: 'flow', value: '8.7%', color: '#a78bfa', x: 885, maker: 7 },
  { name: 'diffusion', value: '13%', color: '#60a5fa', x: 1030, maker: 11 },
  { name: 'AR', value: '14% error', color: '#fde68a', x: 1170, maker: 9 },
];
const ROW_SW_Y = 372;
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
const POUR_FROM = ALL.map((_, i) => {
  const a = (i / ALL.length) * Math.PI * 2 + 0.4;
  return [Math.cos(a) * 640, Math.sin(a) * 420] as [number, number];
});

// ── right column ──
const CXR = 1045;
const GX = CXR - 90;
const GY = 300;

// ── the GAN cluster, then forger and critic ──
const CL = { x: CXR, y: 300 };
const FORGER = { x: CXR - 120, y: 300 };
const CRITIC = { x: CXR + 120, y: 300 };

// line 9: where "a maker it never met" sits, to the left of the ring and below the ribbon's path
const NEVER = { x: 250, y: 430 };

// ── clips ──
// the clips of lines 3 and 5 run below the bay labels ("changes voice", "codec"), clear of them, not across them
const LOW = 80;
const tGan = voice.on(3, 'held out');
const WAIT_X = 150;
const tSeen = voice.on(3, 'Vocoder');
const tFlowGan = voice.on(4, 'GANs');
const vcAt = [voice.on(5, 'Hold'), voice.on(5, 'Hold') + 1.15, voice.on(5, 'Hold') + 2.3];
const PASSES: Pass[] = [
  // seen clips: the ring flashes "fake" (right) as each passes; no word is left over the ring once they have gone
  { t: tSeen + 0.4, kind: 7, verdict: 'fake', w: 230, to: RX + 200, seed: 61, y: LOW, quiet: true },
  { t: tSeen + 1.3, kind: 11, verdict: 'fake', w: 230, to: RX + 200, seed: 62, y: LOW, quiet: true },
  { t: tSeen + 2.2, kind: 7, verdict: 'fake', w: 230, to: RX + 200, seed: 63, y: LOW, quiet: true },
  { t: tFlowGan, kind: 3, verdict: 'real', wrong: true, w: 230, to: RX + 200, seed: 64 },
  ...VOICE.map((k, i) => ({ t: vcAt[i] + 0.55, kind: HOME[k] ?? 2, verdict: 'real' as const, wrong: true, w: 220, speed: 420, to: RX + 200, seed: 70 + i, y: LOW })),
];
// the held-out GAN clip that waits at the left and then slips through. It slows to a near stop inside the ring on
// "held out", and its tag ("fake called real", drawn below, not by the ring's own verdict) is up only while it is there
const GAN_CLIP: Pass = { t: tGan, kind: 3, verdict: 'real', wrong: true, seed: 66, quiet: true };
const GAN_DWELL = 1.3;
const GAN_V = 330;
/** where the held-out GAN clip is: steady from the left, slowing over the last 0.5 s, nearly still, then away */
function ganClipX(t: number): number {
  const t0 = tGan - 0.5;
  const t1 = tGan + GAN_DWELL;
  if (t < t0) return Math.max(WAIT_X, RX - 90 + (t - t0) * GAN_V);
  if (t < tGan) {
    const d = t - t0;
    return RX - 90 + GAN_V * d - 300 * d * d;
  }
  if (t < t1) return RX + 30 * (t - tGan);
  const d = t - t1;
  return RX + 30 * GAN_DWELL + 30 * d + 300 * d * d;
}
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
// line 6: the pooled line (6.87% → 6.09%)
const POOLED = [6.87, 6.09] as const;
// line 7: two small panels, each on its own scale, both measured (Table 13): 10% of the audio to all of it
const PANEL_TOP = 178;
const PANEL_BOT = 382;
const PANELS = [
  { title: 'ASVspoof 5: 14.0 → 10.7%', x0: 636, x1: 870, max: 15, a: 14.0, b: 10.7, aTxt: '14.0', bTxt: '10.7', top: '15%', first: true },
  { title: 'SONAR: 1.5 → 0.16%', x0: 985, x1: 1175, max: 2, a: 1.49, b: 0.16, aTxt: '1.5', bTxt: '0.16', top: '2%', first: false },
];
const panelY = (pn: (typeof PANELS)[number], v: number) => PANEL_BOT - (v / pn.max) * (PANEL_BOT - PANEL_TOP);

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
  const detTag = ch('detTag');
  tl.tween(detTag, 1, { at: voice.on(1, 'the detector trains') - 0.05, dur: 0.6, ease: ease.enter });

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
  tl.tween(duel, 1, { at: voice.on(2, 'trained') - 0.1, dur: 0.5, ease: ease.enter });
  // forger → critic ("fake"), back to the forger, forger → critic again ("passes"); the ribbon ends smooth
  const trip = ch('trip');
  const smoothen = ch('smoothen');
  const markFake = ch('markFake');
  const markPass = ch('markPass');
  const atCritic1 = voice.on(2, 'each other') + 0.1;
  const atForger = voice.on(2, 'to improve');
  const atCritic2 = voice.end(2) + 0.1;
  tl.tween(trip, 1, { at: voice.on(2, 'push') - 0.05, dur: atCritic1 - voice.on(2, 'push') + 0.05, ease: ease.move });
  tl.tween(markFake, 1, { at: atCritic1 - 0.05, dur: 0.2, ease: ease.enter });
  tl.tween(trip, 0, { at: atCritic1 + 0.02, dur: atForger - atCritic1, ease: ease.move });
  tl.tween(markFake, 0, { at: atForger, dur: 0.25, ease: ease.enter });
  tl.tween(smoothen, 1, { at: atForger - 0.1, dur: atCritic2 - atForger + 0.1, ease: ease.linear });
  tl.tween(trip, 1, { at: atForger + 0.02, dur: atCritic2 - atForger, ease: ease.move });
  tl.tween(markPass, 1, { at: atCritic2 - 0.05, dur: 0.25, ease: ease.enter });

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
  const balanced = ch('balanced');
  tl.tween(balanced, 1, { at: voice.on(3, '4') + 0.2, dur: 0.5, ease: ease.enter });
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
  // a key, in the paper's own words: its four vocoder classes on "only on flow vocoders", then what GAN and flow are
  // on "a rival design"; it stays to the end of the line. The "same detector" note on the left makes room for it.
  tl.tween(rival, 1, { at: voice.on(4, 'a rival') - 0.05, dur: 0.5, ease: ease.enter });
  const vkey = ch('vkey');
  tl.tween(vkey, 1, { at: voice.on(4, 'only on flow vocoders') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(detTag, 0, { at: voice.on(4, 'only on flow vocoders') - 0.3, dur: 0.3, ease: ease.enter });
  const chance = ch('chance');
  tl.tween(chance, 1, { at: voice.on(4, 'coin') - 0.05, dur: 0.5, ease: ease.enter });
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

  // 7 — the pooled chart slides aside; two measured panels (the most varied sets) take its place; the easy sets
  // in one grey line; new kinds light up in the wall
  const slide = ch('slide');
  const panels = ch('panels');
  const creep = ch('creep');
  const easy = ch('easy');
  const gapOpen = ch('gapOpen');
  const gapFill = ch('gapFill');
  tl.tween(slide, 1, { at: voice.on(7, 'tests') - 0.05, dur: 0.55, ease: ease.move });
  tl.tween(panels, 1, { at: voice.on(7, 'kept improving') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(creep, 1, { at: voice.on(7, 'kept improving') + 0.2, dur: 2.2, ease: ease.draw });
  tl.tween(easy, 1, { at: voice.on(7, 'Hours') - 0.05, dur: 0.5, ease: ease.enter });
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
  // the flow, diffusion and AR swatches are lifted out to a row on the right on "favour the kinds"; on "still work"
  // the GAN swatches glow and three arrows, one colour each, draw from them to the three
  const lift = ch('lift');
  tl.tween(lift, 1, { at: voice.on(8, 'favour') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(transfer, 1, { at: voice.on(8, 'still work') - 0.05, dur: 1.0, ease: ease.linear });
  const clues = ch('clues');
  tl.tween(clues, 1, { at: voice.on(8, 'clues') - 0.05, dur: 0.5, ease: ease.enter });

  // 9 — one gap left; a clip from a maker nobody trained on
  const transferOut = ch('transferOut');
  const coverOut = ch('coverOut');
  const worth = ch('worth');
  const lastGap = ch('lastGap');
  const stranger = ch('stranger');
  tl.tween(transferOut, 1, { at: voice.at(9), dur: 0.7, ease: ease.enter });
  tl.tween(coverOut, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  const baysOut = ch('baysOut');
  const neverLbl = ch('neverLbl');
  const slotIn = ch('slotIn');
  tl.tween(clues, 0, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(baysOut, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(worth, 1, { at: voice.on(9, 'worth') - 0.05, dur: 0.6, ease: ease.enter });
  // the one slot left empty is there from the start of the line; the ribbon drifts toward it and slides in
  tl.tween(lastGap, 1, { at: voice.at(9) + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(stranger, 1, { at: voice.at(9), dur: voice.on(9, 'nobody') - voice.at(9), ease: ease.linear });
  tl.tween(neverLbl, 1, { at: voice.on(9, 'makers') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(slotIn, 1, { at: voice.on(9, 'nobody') - 0.05, dur: 0.9, ease: ease.move });

  return {
    tl, clock, sort, bayLbl, vocGlow, sketch, toAudio, sketchOut, ganOut, heldLbl, restGlow, waitIn, detTag,
    vocEmph, common, ganLbl, forger, critic, duel, trip, smoothen, markFake, markPass, clear2, gShown, gRed, gRange,
    nSeen, balanced, up1, nGan, flowOnly, flowLbl, rival, vkey, chance, up2, nFlow, coin, restore, vcLbl, up3, vcOut,
    nVc, thin, clear5, chart, axis, b1, bAll, drop, under, model, slide, panels, creep, easy, gapOpen, gapFill,
    clear7, empty, cover, pour, transfer, lift, clues, transferOut, coverOut, worth, lastGap, stranger, baysOut, neverLbl,
    slotIn,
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
  ALL.forEach((k, i) => {
    const extra = i >= FILLED.length;
    const maker = extra ? EXTRA_MAKER[k] : k === GAP && gapFill > 0.5 ? NEW_MAKER : (HOME[k] as number);
    const isGan = GAN.includes(k);
    const isFlow = FLOW.includes(k);
    const isVoc = k >= 27;
    let a = extra ? smooth(stag(gapFill, EXTRA.indexOf(k), EXTRA.length, 2)) : 1;
    let lit = extra && gapFill > 0 ? 0.9 * (1 - span(clock, voice.on(7, 'new kinds') + 1, voice.on(7, 'new kinds') + 3)) + 0.12 : 0.12;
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
    // coverage: the wall dims (never bare), then every swatch pours in fresh from all sides
    if (empty > 0) {
      const u = smooth(stag(pour, i, ALL.length, 10));
      if (pour > 0 && u > 0) {
        a = (k === GAP ? 1 - lastGap : 1) * Math.min(1, u * 2);
        dx += POUR_FROM[i][0] * (1 - u);
        dy += POUR_FROM[i][1] * (1 - u);
      } else a *= lerp(1, 0.3, empty);
    }
    if (isVoc) lit = Math.max(lit, vocGlow * 0.8, isGan ? 0 : restGlow * 0.8);
    if (transfer > 0 && isGan) lit = Math.max(lit, transfer * (0.85 + 0.15 * Math.sin(clock * 4 + k)));
    tiles.push({
      k,
      maker,
      a,
      lit,
      hole: k === GAP || isGan || vi >= 0 ? hole : 0,
      from: extra ? undefined : SHUFFLE[i],
      move: extra ? undefined : smooth(stag(sort, i, FILLED.length, 14)),
      dx,
      dy,
    });
  });

  const sepOn = smooth(span(sort, 0.6, 1));
  const back = (g: RingGeo) => (
    <g opacity={sepOn * (1 - empty * (1 - smooth(pour)))}>
      {BAYS.slice(1).map((b) => {
        const [x0, y0] = bandPoint(g, rowPhi(b.r0), 0);
        const [x1, y1] = bandPoint(g, rowPhi(b.r0), g.L);
        return <line key={b.name} x1={x0} y1={y0} x2={x1} y2={y1} stroke={RING} strokeOpacity={0.55} strokeWidth={2} />;
      })}
    </g>
  );

  // bay labels
  const bayFade = (1 - flowOnly) * (1 - empty * (1 - smooth(pour))) * (1 - chartU) * (1 - v(S.baysOut));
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
  // the clip travels between the forger and the critic, losing its grain as the forger improves
  const duelX = lerp(lerp(CL.x, FORGER.x + 76, duel), CRITIC.x - 76, v(S.trip));
  const smoothen = v(S.smoothen);

  // the clip that waits on the left and slips through on "held out"
  const waitIn = v(S.waitIn);
  const ganX = ganClipX(clock);
  const ganGone = span(ganX, RX + 80, RX + 200);
  const ganTag = waitIn > 0 ? clamp((clock - tGan + 0.06) / 0.15) * (1 - ganGone) : 0;

  // the grid's readings
  const clear5 = 1 - v(S.clear5);
  const up3 = v(S.up3);

  // coin
  const coin = v(S.coin);
  const coinOn = coin > 0 ? 1 - v(S.restore) : 0;

  // stack of audio and the error axis (line 6), then the two panels (line 7)
  const axis = v(S.axis) * (1 - v(S.clear7));
  const b1 = v(S.b1);
  const bAll = v(S.bAll);
  const slide = smooth(v(S.slide));
  const panelsOn = v(S.panels) * (1 - v(S.clear7));
  const creep = v(S.creep);
  // line 9: the stranger's ribbon drifts in from the left, then slides into the one empty slot
  const [slotX, slotY] = slotCenter(geo, GAP);
  const slotIn = smooth(v(S.slotIn));
  const strangerX = lerp(lerp(-160, 230, smooth(v(S.stranger))), RX + slotX, slotIn);
  const strangerY = lerp(RY + Math.sin(clock * 1.3) * 5, RY + slotY, slotIn);

  return (
    <g>
      <CastDefs id={ID} />
      <Ring id={ID} cx={rx} cy={RY} k={rk} theta={theta} tiles={tiles} flash={verdict.amt} flashColor={verdict.color} back={back}>
        <g transform={`translate(0,${RY})`}>
          <Passes passes={PASSES} clock={clock} ringX={RX} phase={phase} />
        </g>
        {waitIn > 0 && ganX < RX + 200 && (
          <Ribbon x={ganX} y={RY + LOW + (ganX === WAIT_X ? Math.sin(clock * 1.5) * 5 : 0)} w={200} kind={3} seed={66} phase={phase} opacity={waitIn * (1 - ganGone)} />
        )}
        {v(S.stranger) > 0 && (
          <Ribbon
            x={strangerX}
            y={strangerY}
            w={lerp(200, 40, slotIn)}
            h={lerp(62, 12, slotIn)}
            kind={NEW_MAKER}
            seed={88}
            phase={phase}
            grainGlow={0.4}
            opacity={clamp(v(S.stranger) * 4)}
          />
        )}
      </Ring>
      <VerdictTag v={verdict} x={RX} y={verdictY(RY)} />
      {/* line 3: the held-out GAN clip's tag, up only while that clip is inside the ring */}
      {ganTag > 0.001 && <MistakeTag x={RX} y={verdictY(RY)} kind="fake called real" opacity={ganTag} />}
      {/* the same detector in every run of the chapter */}
      <Label x={60} y={56} size={21} anchor="start" color={DIM} weight={500} opacity={v(S.detTag)}>
        same detector every run:
      </Label>
      <Label x={60} y={80} size={21} anchor="start" color={DIM} weight={500} opacity={v(S.detTag)}>
        AASIST4 back-end
      </Label>

      {BAYS.map(bayLabel)}
      {/* flow: the only vocoders it trained on */}
      {(() => {
        const [x, y] = rowLeft(geo, 11.5);
        return (
          <>
            <Label x={RX + x - 22} y={RY + y + 10} size={30} anchor="end" color={FAKE} opacity={v(S.flowLbl) * flowOnly}>
              flow vocoders only
            </Label>
            <Label x={48} y={108} size={22} anchor="start" color={INK} weight={600} opacity={v(S.vkey) * clamp(flowOnly * 2 - 1)}>
              4 classes: AR, GAN, diffusion, flow
            </Label>
            <Label x={48} y={138} size={22} anchor="start" color={INK} weight={500} opacity={v(S.rival) * flowOnly}>
              GAN: HiFi-GAN, MelGAN, BigVGAN
            </Label>
            <Label x={48} y={166} size={22} anchor="start" color={INK} weight={500} opacity={v(S.rival) * flowOnly}>
              flow: WaveGlow, another class from GAN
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
        <Ribbon x={duelX} y={CL.y} w={80} h={20} kind={3} seed={67} phase={phase} grain={1 - smoothen} opacity={clamp((ganLbl - 0.3) * 2) * clear2} />
      )}
      {/* the critic's call on each trip */}
      <Label x={CRITIC.x} y={CRITIC.y - 46} size={26} color={FAKE} weight={700} opacity={v(S.markFake) * clear2}>
        fake
      </Label>
      <Label x={CRITIC.x} y={CRITIC.y - 46} size={26} color={REAL} weight={700} opacity={v(S.markPass) * clear2}>
        passes
      </Label>

      {/* lines 3–5: the grid and its readings */}
      <DotGrid x={GX} y={GY} gap={20} r={6.5} shown={v(S.gShown)} red={v(S.gRed)} range={v(S.gRange)} opacity={clear5} />
      {/* under the grid through lines 3 to 5 */}
      <Label x={CXR} y={GY + 222} size={22} color={DIM} weight={500} opacity={v(S.balanced) * clear5}>
        error rate at the balanced cutoff
      </Label>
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
          <Label x={GX - 17} y={GY + 98} size={26} anchor="end" color={INK} opacity={clamp(coin * 3)}>
            coin flip
          </Label>
          <Label x={GX - 17} y={GY + 150} size={20} anchor="end" color={DIM} weight={500} opacity={v(S.chance)}>
            chance is 50%
          </Label>
        </g>
      )}

      {/* line 6: ten times the audio, and the pooled error rate, to scale; it slides aside in line 7 */}
      {axis > 0.001 && slide < 1 && (
        <g opacity={Math.min(1, axis * 2) * (1 - slide)} transform={`translate(${(260 * slide).toFixed(1)},0)`}>
          <line x1={X0} y1={AXIS_Y} x2={lerp(X0, X1, v(S.axis))} y2={AXIS_Y} stroke={RING} strokeOpacity={0.45} strokeWidth={2} />
          {(() => {
            const reach = lerp(10, 100, smooth(bAll));
            const endPooled = lerp(POOLED[0], POOLED[1], smooth(v(S.drop)));
            const t = (reach - 10) / 90;
            const y0 = errY(POOLED[0]);
            const y1 = lerp(y0, errY(endPooled), t);
            return (
              <g opacity={smooth(b1)}>
                {/* the training audio, a bar along the axis that grows tenfold */}
                <rect x={X0 - 6} y={AXIS_Y + 8} width={audX(reach) - X0 + 12} height={12} rx={6} fill="#3b4a5e" opacity={0.9} />
                <Label x={X0 - 6} y={AXIS_Y + 48} size={22} anchor="start" color={DIM} weight={500}>
                  10% of the audio
                </Label>
                <Label x={X1 + 6} y={AXIS_Y + 48} size={22} anchor="end" color={DIM} weight={500} opacity={smooth(span(bAll, 0.7, 1))}>
                  100%
                </Label>
                <line x1={X0} y1={y0} x2={audX(reach)} y2={y1} stroke={RING} strokeWidth={4.5} strokeLinecap="round" />
                <circle cx={X0} cy={y0} r={5.5} fill={RING} />
                <circle cx={audX(reach)} cy={y1} r={5.5} fill={RING} />
                <Label x={(X0 + X1) / 2} y={y0 - 22} size={24} color={INK}>
                  all tests, pooled
                </Label>
                <Label x={X0 - 14} y={y0 + 9} size={26} anchor="end" weight={700}>
                  6.87%
                </Label>
                <Label x={X1 + 16} y={errY(endPooled) + 9} size={26} anchor="start" weight={700} opacity={smooth(span(bAll, 0.7, 1)) * smooth(v(S.drop))}>
                  6.09%
                </Label>
                <Label x={X1 + 16} y={errY(POOLED[1]) + 42} size={24} anchor="start" color={INK} opacity={v(S.under)}>
                  under one point
                </Label>
                <Label x={X1} y={errY(POOLED[1]) + 46} size={22} anchor="end" color={DIM} weight={500} opacity={v(S.model)}>
                  part: how layers are combined,
                </Label>
                <Label x={X1} y={errY(POOLED[1]) + 72} size={22} anchor="end" color={DIM} weight={500} opacity={v(S.model)}>
                  not data
                </Label>
                {/* which run this is: not the AASIST4 of the rest of the chapter */}
                <Label x={(X0 + X1) / 2} y={AXIS_Y + 86} size={22} color={INK} weight={500}>
                  XLS-R 300M model, not AASIST4 (4.05%)
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 7: the most varied sets, each on its own scale, from 10% of the audio to all of it (measured) */}
      {panelsOn > 0.001 && (
        <g opacity={panelsOn}>
          <Label x={(PANELS[0].x0 + PANELS[1].x1) / 2} y={84} size={25} color={FAKE} weight={700}>
            most varied attacks and channel conditions
          </Label>
          {PANELS.map((pn) => {
            const ya = panelY(pn, pn.a);
            const yb = panelY(pn, pn.b);
            const xe = lerp(pn.x0, pn.x1, creep);
            const ye = lerp(ya, yb, creep);
            return (
              <g key={pn.title}>
                <Label x={(pn.x0 + pn.x1) / 2} y={134} size={22} color={INK}>
                  {pn.title}
                </Label>
                {/* the value axis, in per cent error, and the audio axis */}
                <line x1={pn.x0} y1={PANEL_TOP} x2={pn.x0} y2={PANEL_BOT} stroke={RING} strokeOpacity={0.4} strokeWidth={1.6} />
                <line x1={pn.x0} y1={PANEL_BOT} x2={pn.x1} y2={PANEL_BOT} stroke={RING} strokeOpacity={0.4} strokeWidth={1.6} />
                <line x1={pn.x0 - 6} y1={PANEL_TOP} x2={pn.x0} y2={PANEL_TOP} stroke={RING} strokeOpacity={0.5} strokeWidth={1.6} />
                <Label x={pn.x0 - 10} y={PANEL_TOP + 7} size={20} anchor="end" color={DIM} weight={500}>
                  {pn.top}
                </Label>
                <Label x={pn.x0 - 10} y={PANEL_BOT + 7} size={20} anchor="end" color={DIM} weight={500}>
                  0
                </Label>
                <Label x={pn.x0} y={PANEL_BOT + 28} size={20} anchor="start" color={DIM} weight={500}>
                  {pn.first ? '10% of the audio' : '10%'}
                </Label>
                <Label x={pn.x1} y={PANEL_BOT + 28} size={20} anchor="end" color={DIM} weight={500}>
                  100%
                </Label>
                <line x1={pn.x0} y1={ya} x2={xe} y2={ye} stroke={FAKE} strokeWidth={4} strokeLinecap="round" />
                <circle cx={pn.x0} cy={ya} r={6} fill={FAKE} />
                <Label x={pn.x0 + 10} y={ya - 14} size={22} anchor="start" weight={700} color={FAKE}>
                  {pn.aTxt}
                </Label>
                {creep > 0.98 && (
                  <>
                    <circle cx={pn.x1} cy={yb} r={6} fill={FAKE} />
                    <Label x={pn.x1 + 10} y={yb + 8} size={22} anchor="start" weight={700} color={FAKE}>
                      {pn.bTxt}
                    </Label>
                  </>
                )}
              </g>
            );
          })}
          <Label x={(PANELS[0].x0 + PANELS[1].x1) / 2} y={PANEL_BOT + 80} size={24} color={INK} weight={500} opacity={v(S.easy)}>
            5 sets solved early: 0–1.4% at 5% of audio
          </Label>
        </g>
      )}

      {/* lines 8–9 */}
      <Label x={CXR + 20} y={184} size={72} weight={700} color={FAKE} opacity={v(S.cover) * (1 - v(S.coverOut))}>
        coverage
      </Label>
      <Label x={CXR + 20} y={228} size={24} color={DIM} weight={500} opacity={v(S.clues) * (1 - v(S.coverOut))}>
        clues = marks that carry over
      </Label>
      {/* line 8: trained on GAN vocoders, tested on flow, diffusion and AR: three arrows, three lifted swatches */}
      {v(S.lift) > 0.001 &&
        (() => {
          const lift = v(S.lift);
          const lu = smooth(lift);
          const out = 1 - v(S.transferOut);
          if (out <= 0.001) return null;
          return (
            <g opacity={out}>
              {/* the header in two lines, so it stays clear of the ring's edge */}
              <Label x={TRANSFER[1].x} y={ROW_SW_Y - 106} size={24} color={INK} weight={600} opacity={clamp(lift * 2)}>
                trained on GAN vocoders,
              </Label>
              <Label x={TRANSFER[1].x} y={ROW_SW_Y - 80} size={24} color={INK} weight={600} opacity={clamp(lift * 2)}>
                tested on:
              </Label>
              {TRANSFER.map((t, j) => {
                const [fx, fy] = slotCenter(geo, ARROW_TO[j]);
                const x = lerp(RX + fx, t.x, lu);
                const y = lerp(RY + fy, ROW_SW_Y, lu);
                // the arrow: from a GAN swatch in the wall, along its own level over the nearer swatches, then into the
                // left side of its own swatch
                const [ax0, ay0] = slotCenter(geo, ARROW_FROM[j]);
                const ax = RX + ax0;
                const ay = RY + ay0;
                const ex = t.x - 28;
                const ey = ROW_SW_Y;
                let d: string;
                let ang = 0;
                if (j === 0) {
                  const cx = (ax + ex) / 2;
                  const cy = Math.min(ay, ey) - 24;
                  d = `M${ax},${ay}Q${cx},${cy} ${ex},${ey}`;
                  ang = Math.atan2(ey - cy, ex - cx);
                } else {
                  const r = RAIL[j];
                  const gx = ex - 22;
                  d = `M${ax},${ay}Q${ax + 110},${r} ${ax + 230},${r}L${gx - 18},${r}Q${gx},${r} ${gx},${(r + ey) / 2}Q${gx},${ey} ${ex},${ey}`;
                }
                const u = smooth(stag(transfer, j, 3, 1.2));
                const h = 12;
                return (
                  <g key={t.name}>
                    <Swatch id={ID} x={x} y={y} size={lerp(26, 46, lu)} maker={t.maker} lit={0.4 + 0.5 * u} opacity={clamp(lift * 3)} />
                    {u > 0.001 && (
                      <g stroke={t.color} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round">
                        <path d={d} strokeOpacity={0.95} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u} />
                        {u > 0.97 && (
                          <path d={`M${ex - h * Math.cos(ang - 0.5)},${ey - h * Math.sin(ang - 0.5)}L${ex},${ey}L${ex - h * Math.cos(ang + 0.5)},${ey - h * Math.sin(ang + 0.5)}`} />
                        )}
                      </g>
                    )}
                    <Label x={t.x} y={ROW_SW_Y + 54} size={22} color={t.color} weight={700} opacity={clamp((u - 0.7) * 4)}>
                      {t.name}
                    </Label>
                    <Label x={t.x} y={ROW_SW_Y + 80} size={22} color={t.color} weight={700} opacity={clamp((u - 0.7) * 4)}>
                      {t.value}
                    </Label>
                  </g>
                );
              })}
            </g>
          );
        })()}
      <Label x={CXR + 20} y={190} size={40} weight={600} opacity={v(S.worth)}>
        worth testing
      </Label>
      {v(S.neverLbl) > 0.001 &&
        (() => {
          const [gx, gy] = slotCenter(geo, GAP);
          const [lx, ly] = rowLeft(geo, 7.5);
          // the leader comes in from the left, over the band's edge, not across the ring's opening
          return (
            <g opacity={v(S.neverLbl)}>
              <path
                d={`M${NEVER.x + 8},${NEVER.y - 30}L${RX + lx - 6},${RY + ly}L${RX + gx - 18},${RY + gy}`}
                fill="none"
                stroke={INK}
                strokeOpacity={0.6}
                strokeWidth={1.6}
                strokeDasharray="4 4"
              />
              <Label x={NEVER.x} y={NEVER.y} size={28} color={INK}>
                a maker it never met
              </Label>
            </g>
          );
        })()}
    </g>
  );
}

export const vizScene = () => scene;
