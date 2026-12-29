// Recordings Become Practice, chapter 2: six made-up sessions on one laptop are compressed, split into raw tapes and
// small example tiles, traced to their sources, masked, grouped across a boundary and fanned into four bins.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER, BLUE, Bracket, CastDefs, Check, Cross, Drum, ExampleTile, FileIcon, GREEN, GREY, INK, Lock, NIGHT, RED,
  SessionTape, T, TEAL, Tag, VIOLET, clamp, lerp, ramp, smooth, textW,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'recordings-become-practice-2';

// ───────────── the made-up sessions ─────────────
const NAMES = ['S1 A', 'S1 B', 'S2 A', 'S2 B', 'S3 A', 'S4 A'];
const SRC = [0, 0, 1, 1, 2, 3];
const ROWX = [200, 376, 552, 728, 904, 1080];
const ROW_Y = 340;
const RAW_Y = 160;
const LANE_EX_Y = 330;
const SRC_X = [288, 640, 904, 1080];
const SRC_R = 36;

// the laptop
const FRAME = { x: 60, y: 44, w: 1160, h: 456 };
const EXT = { x: 100, y: 80, w: 400, h: 160 };
const NAT = { x: 780, y: 80, w: 400, h: 160 };

// line 5: grouped row, with room for the boundary between S1 and the rest
const GX = [170, 330, 570, 730, 900, 1070];
const G_Y = 330;
const BOUND_X = 450;

// line 6: four bins
const BINS = [
  { name: 'TRAIN', x: 80, w: 260, color: BLUE },
  { name: 'DEVELOP', x: 360, w: 260, color: TEAL },
  { name: 'CALIBRATE', x: 640, w: 260, color: VIOLET },
  { name: 'SEALED TEST', x: 920, w: 280, color: GREEN },
];
const BIN_Y = 200;
const BIN_H = 250;
const BIN_OF = [0, 0, 1, 1, 2, 3];
const SLOT_OF = [0, 1, 0, 1, 0, 0];
const slotY = (k: number) => BIN_Y + 84 + k * 58;
// line 7: the same bins, small, on the right
const CBINS = [600, 752, 904, 1056];
const CBIN_W = 144;
const CBIN_Y = 210;
const CBIN_H = 190;
const cslotY = (k: number) => CBIN_Y + 66 + k * 42;

// the heap of unfiltered events (line 7): a mound of loose grey ticks
const HEAP = (() => {
  const rand = mulberry32(2207);
  const out: { x: number; y: number; a: number; c: number; order: number }[] = [];
  const cx = 320, half = 230, base = 404, peak = 270;
  while (out.length < 420) {
    const x = cx + (rand() * 2 - 1) * half;
    const top = base - peak * Math.pow(Math.max(0, 1 - ((x - cx) / half) ** 2), 0.8);
    const y = base - rand() * (base - top);
    if (y < top) continue;
    out.push({ x, y, a: (rand() - 0.5) * 140, c: rand(), order: (base - y) / peak + rand() * 0.25 });
  }
  return out.sort((p, q) => p.order - q.order);
})();

// ───────────── where each example tile is, layout by layout ─────────────
type Spot = { x: number; y: number; w: number; h: number; o: number };
const LAYOUTS: ((i: number) => Spot)[] = [
  // 0: docked under S1 A (only the first one exists yet)
  (i) => (i === 0 ? { x: ROWX[0], y: 448, w: 150, h: 56, o: 1 } : { x: ROWX[i], y: ROW_Y, w: 90, h: 50, o: 0 }),
  // 1: the examples lane
  (i) => ({ x: ROWX[i], y: LANE_EX_Y, w: 140, h: 64, o: 1 }),
  // 2: the grouped row
  (i) => ({ x: GX[i], y: G_Y, w: 140, h: 76, o: 1 }),
  // 3: in the bins
  (i) => ({ x: BINS[BIN_OF[i]].x + BINS[BIN_OF[i]].w / 2, y: slotY(SLOT_OF[i]), w: BINS[BIN_OF[i]].w - 40, h: 46, o: 1 }),
  // 4: small bins on the right
  (i) => ({ x: CBINS[BIN_OF[i]] + CBIN_W / 2, y: cslotY(SLOT_OF[i]), w: CBIN_W - 24, h: 34, o: 1 }),
];
const spotAt = (i: number, stage: number): Spot => {
  const k = Math.max(0, Math.min(LAYOUTS.length - 1, Math.floor(stage)));
  const a = LAYOUTS[k](i);
  const b = LAYOUTS[Math.min(LAYOUTS.length - 1, k + 1)](i);
  const u = clamp(stage - k);
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u), o: lerp(a.o, b.o, u) };
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const vis = (name: string, at: number, out?: number, dIn = 0.5, dOut = 0.5, e = ease.enter): ChannelRef<number> => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur: dIn, ease: e });
    if (out !== undefined) tl.tween(c, 0, { at: out, dur: dOut, ease: ease.move });
    return c;
  };

  // 0 — the example from chapter 1 joins six sessions; a laptop closes round them; two programs swap v1 files.
  const intro = vis('intro', 0.05, undefined, 0.5);
  const dock = tl.channel('dock', 0);
  tl.tween(dock, 1, { at: voice.on(0, 'recordings') - 0.1, dur: 1.1, ease: ease.move });
  const tapesIn = tl.channel('tapesIn', 0);
  tl.tween(tapesIn, 1, { at: voice.on(0, 'recordings') - 0.1, dur: 1.0, ease: ease.linear });
  const madeUp = vis('madeUp', voice.on(0, 'recordings') + 0.4, undefined, 0.5);
  const laptop = vis('laptop', voice.on(0, "user's machine") - 0.1, undefined, 0.9, 0.5, ease.move);
  const ext = vis('ext', voice.on(0, 'extension') - 0.1, voice.end(1) + 0.2, 0.6, 0.5);
  const nat = vis('nat', voice.on(0, 'native') - 0.1, voice.end(1) + 0.2, 0.6, 0.5);
  const files = tl.channel('files', 0);
  tl.tween(files, 2.2, { at: voice.on(0, 'exchange') - 0.1, dur: voice.at(1) - voice.on(0, 'exchange') + 0.1, ease: ease.linear });
  const filesO = vis('filesO', voice.on(0, 'exchange') - 0.1, voice.at(1) - 0.1, 0.3, 0.4);

  // 1 — two drums; the sessions squeeze into compressed chunks; the choice is left to the prototype.
  const drumE = vis('drumE', voice.on(1, 'browser database') - 0.1, voice.end(1) + 0.2, 0.6, 0.5);
  const drumN = vis('drumN', voice.on(1, 'local database') - 0.1, voice.end(1) + 0.2, 0.6, 0.5);
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.on(1, 'compressed') - 0.05, dur: 0.9, ease: ease.move });
  const chunkLabel = vis('chunkLabel', voice.on(1, 'compressed') + 0.2, voice.end(1) + 0.2, 0.5, 0.4);
  const proto = vis('proto', voice.on(1, 'choice') - 0.1, voice.end(1) + 0.2, 0.5, 0.5);

  // 2 — raw tapes rise to their own lane; example tiles drop out of them; a timer runs out on the raw lane.
  const tLanes = voice.on(2, 'Raw');
  const lanes = tl.channel('lanes', 0);
  tl.tween(lanes, 1, { at: tLanes, dur: 1.1, ease: ease.move });
  tl.tween(squeeze, 0, { at: tLanes, dur: 1.0, ease: ease.move });
  const exStage = tl.channel('exStage', 0);
  tl.tween(exStage, 1, { at: voice.on(2, 'training examples') - 0.1, dur: 1.0, ease: ease.move });
  const laneRaw = vis('laneRaw', tLanes + 0.3, voice.on(2, 'compact') + 0.8, 0.5, 0.5);
  const laneEx = vis('laneEx', voice.on(2, 'training examples'), voice.end(3) + 0.4, 0.5, 0.5);
  const timer = tl.channel('timer', 0);
  const tTimer = voice.on(2, 'retain');
  tl.tween(timer, 1, { at: tTimer, dur: voice.on(2, 'keep') - tTimer, ease: ease.linear });
  const timerO = vis('timerO', tTimer - 0.1, voice.on(2, 'compact') + 0.8, 0.3, 0.5);
  const rawGone = vis('rawGone', voice.on(2, 'keep') - 0.05, undefined, 0.8, 0.5, ease.move);
  const rebuilt = vis('rebuilt', voice.on(2, 'reproducible') - 0.1, voice.end(2) + 0.6, 0.5, 0.4);
  const sources = vis('sources', voice.on(2, 'separately') - 0.1, voice.end(3) + 0.4, 0.7, 0.5, ease.move);

  // 3 — each tile traces back to its source; S2 is corrected; only its two tiles need rebuilding.
  const trail = vis('trail', voice.on(3, 'trail') - 0.1, voice.end(3) + 0.4, 0.9, 0.5, ease.draw);
  const extractor = vis('extractor', voice.on(3, 'extraction') - 0.1, voice.end(3) + 0.4, 0.5, 0.5);
  const corrected = vis('corrected', voice.on(3, 'correcting') - 0.1, voice.end(3) + 0.4, 0.5, 0.5, ease.pop);
  const rebuild = vis('rebuild', voice.on(3, 'which') - 0.1, voice.end(3) + 0.4, 0.7, 0.5);
  const artifact = vis('artifact', voice.on(3, 'artifacts') - 0.1, voice.end(3) + 0.4, 0.5, 0.5);
  const tilesO = tl.channel('tilesO', 1);
  tl.tween(tilesO, 0, { at: voice.end(3) + 0.4, dur: 0.5, ease: ease.move });

  // 4 — a gate, a page with three kinds of text, and a switch that only a click turns on.
  const gate = vis('gate', voice.on(4, 'Only') - 0.1, voice.end(4) + 0.4, 0.6, 0.5);
  const enter = tl.channel('enter', 0);
  tl.tween(enter, 1, { at: voice.on(4, 'eligible') - 0.1, dur: 1.3, ease: ease.move });
  const page = vis('page', voice.on(4, 'workshop') - 0.3, voice.end(4) + 0.4, 0.6, 0.5);
  const dots = tl.channel('dots', 0);
  tl.tween(dots, 1, { at: voice.on(4, 'workshop') + 0.4, dur: 1.2, ease: ease.linear });
  const lblPw = vis('lblPw', voice.on(4, 'Unnecessary') - 0.1, voice.end(4) + 0.4, 0.5, 0.5);
  const lblText = vis('lblText', voice.on(4, 'private') - 0.1, voice.end(4) + 0.4, 0.5, 0.5);
  const mask = vis('mask', voice.on(4, 'masked') - 0.1, voice.end(4) + 0.4, 0.6, 0.5, ease.linear);
  const sw = vis('sw', voice.on(4, 'sending') - 0.1, voice.end(4) + 0.4, 0.5, 0.5);
  const hand = tl.channel('hand', 0);
  tl.tween(hand, 1, { at: voice.on(4, 'explicit') - 0.6, dur: 0.6, ease: ease.move });
  const flip = vis('flip', voice.on(4, 'explicit') + 0.05, voice.end(4) + 0.4, 0.3, 0.5, ease.move);
  const choice = vis('choice', voice.on(4, 'choice') - 0.1, voice.end(4) + 0.4, 0.4, 0.5);

  // 5 — back to the six tiles: tie each source together, stack a duplicate, draw the boundary.
  tl.tween(tilesO, 1, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.enter });
  tl.set(exStage, 2, voice.at(5) - 0.5);
  const brackets = vis('brackets', voice.on(5, 'group') - 0.05, voice.end(5) + 0.4, 0.6, 0.4, ease.move);
  const dup = vis('dup', voice.on(5, 'duplicates') - 0.2, undefined, 0.8, 0.5, ease.move);
  const bound = vis('bound', voice.on(5, 'cannot') - 0.1, voice.end(5) + 0.4, 0.8, 0.4, ease.draw);
  const ghost = vis('ghost', voice.on(5, 'both') - 0.15, voice.end(5) + 0.4, 0.5, 0.4);
  const ghostX = vis('ghostX', voice.on(5, 'sides') - 0.05, voice.end(5) + 0.4, 0.4, 0.4, ease.pop);
  const boundName = vis('boundName', voice.on(5, 'evaluation') - 0.1, voice.end(5) + 0.4, 0.5, 0.4);

  // 6 — the groups fan into four bins; a later session and an unseen site go into the sealed one.
  const bins = vis('bins', voice.at(6) - 0.2, undefined, 0.6);
  tl.tween(exStage, 3, { at: voice.at(6), dur: 1.3, ease: ease.move });
  const tuning = vis('tuning', voice.on(6, 'development') - 0.05, undefined, 0.5);
  const sealedNote = vis('sealedNote', voice.on(6, 'sealed') - 0.1, undefined, 0.5);
  const later = vis('later', voice.on(6, 'Later') - 0.1, undefined, 0.8, 0.5, ease.move);
  const unseen = vis('unseen', voice.on(6, 'unfamiliar') - 0.1, undefined, 0.8, 0.5, ease.move);
  const memo = vis('memo', voice.on(6, 'memorized') - 0.1, voice.end(6) + 0.4, 0.5, 0.4);

  // 7 — the bins step aside, small; a grey mountain of loose events grows beside them.
  const tEnd = voice.at(7);
  tl.tween(exStage, 4, { at: tEnd, dur: 1.2, ease: ease.move });
  const compact = tl.channel('compact', 0);
  tl.tween(compact, 1, { at: tEnd, dur: 1.2, ease: ease.move });
  tl.tween(tuning, 0, { at: tEnd - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(sealedNote, 0, { at: tEnd - 0.3, dur: 0.4, ease: ease.move });
  const heap = tl.channel('heap', 0);
  tl.tween(heap, 0.55, { at: voice.on(7, 'large') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(heap, 1, { at: voice.on(7, 'mountain') - 0.1, dur: 1.4, ease: ease.move });
  const checks = tl.channel('checks', 0);
  tl.tween(checks, 1, { at: voice.on(7, 'usable') - 0.1, dur: 1.4, ease: ease.linear });
  const value = vis('value', voice.on(7, 'value') + 0.2, undefined, 0.5);
  const usable = vis('usable', voice.on(7, 'usable') - 0.1, undefined, 0.5);
  const unfilt = vis('unfilt', voice.on(7, 'unfiltered') - 0.1, undefined, 0.5);
  const work = vis('work', voice.on(7, 'mountain#2') - 0.1, undefined, 0.5);

  return {
    tl, cam, life, intro, dock, tapesIn, madeUp, laptop, ext, nat, files, filesO, drumE, drumN, squeeze, chunkLabel, proto,
    lanes, exStage, laneRaw, laneEx, timer, timerO, rawGone, rebuilt, sources, trail, extractor, corrected, rebuild,
    artifact, tilesO, gate, enter, page, dots, lblPw, lblText, mask, sw, hand, flip, choice, brackets, dup, bound, ghost,
    ghostX, boundName, bins, tuning, sealedNote, later, unseen, memo, compact, heap, checks, value, usable, unfilt, work,
  };
}
const scene = buildScene();

/** the chapter 1 example card, big, as it arrives */
function IntroCard({ x, y, w, h, o }: { x: number; y: number; w: number; h: number; o: number }) {
  if (o < 0.01) return null;
  const k = w / 380;
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={18 * k} fill="#0f1d36" stroke={BLUE} strokeWidth={3} />
      <rect x={x + 16 * k} y={y + 52 * k} width={w - 32 * k} height={36 * k} rx={8 * k} fill="none" stroke={GREY} strokeWidth={2} strokeDasharray="7 5" />
      <rect x={x + 16 * k} y={y + 98 * k} width={110 * k} height={86 * k} rx={8 * k} fill={BLUE} opacity={0.22} />
      <rect x={x + 136 * k} y={y + 98 * k} width={w - 152 * k} height={40 * k} rx={8 * k} fill={BLUE} opacity={0.22} />
      <rect x={x + 136 * k} y={y + 144 * k} width={100 * k} height={40 * k} rx={8 * k} fill={GREEN} opacity={0.3} />
      <rect x={x + 246 * k} y={y + 144 * k} width={w - 262 * k} height={40 * k} rx={8 * k} fill="none" stroke={GREY} strokeWidth={2} strokeDasharray="6 4" />
      <T x={x + 18 * k} y={y + 36 * k} size={28} color={BLUE} weight={800} o={clamp((k - 0.6) * 3)}>one example</T>
      <T x={x + w - 40 * k} y={y + 80 * k} size={30} color={GREY} weight={800} o={clamp((k - 0.6) * 3)}>?</T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const life = g(S.life);
  const t = life * voice.duration;
  const dock = g(S.dock);
  const lanes = g(S.lanes);
  const squeeze = g(S.squeeze);
  const exStage = g(S.exStage);
  const rawGone = g(S.rawGone);
  const tilesO = g(S.tilesO);
  const compact = g(S.compact);
  const laptop = g(S.laptop);
  const trail = g(S.trail);
  const rebuild = g(S.rebuild);
  const corrected = g(S.corrected);
  const bins = g(S.bins);
  const heap = g(S.heap);
  const checks = g(S.checks);
  const dup = g(S.dup);

  // the intro card shrinks onto the docked tile
  const big = { x: 350, y: 80, w: 580, h: 305 };
  const small = { x: ROWX[0] - 75, y: 448 - 28, w: 150, h: 56 };
  const ic = { x: lerp(big.x, small.x, smooth(dock)), y: lerp(big.y, small.y, smooth(dock)), w: lerp(big.w, small.w, smooth(dock)), h: lerp(big.h, small.h, smooth(dock)) };

  const tileColor = (i: number) => (SRC[i] === 1 && rebuild > 0.5 ? AMBER : BLUE);

  // the laptop frame, drawn as a closing outline
  const fp = smooth(laptop);
  const fx = lerp(FRAME.x - 40, FRAME.x, fp), fy = lerp(FRAME.y - 30, FRAME.y, fp);
  const fw = lerp(FRAME.w + 80, FRAME.w, fp), fh = lerp(FRAME.h + 60, FRAME.h, fp);
  const labelW = textW('this laptop', 28) + 24;

  return (
    <Camera {...g(S.cam)}>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-heap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#94a3b8" />
          <stop offset="1" stopColor="#475569" />
        </linearGradient>
      </defs>

      {/* ── this laptop */}
      {laptop > 0.01 && (
        <g opacity={clamp(laptop * 1.5)}>
          <path d={`M${fx + 24 + labelW + 14},${fy} H${fx + fw - 22} Q${fx + fw},${fy} ${fx + fw},${fy + 22} V${fy + fh - 22} Q${fx + fw},${fy + fh} ${fx + fw - 22},${fy + fh} H${fx + 22} Q${fx},${fy + fh} ${fx},${fy + fh - 22} V${fy + 22} Q${fx},${fy} ${fx + 22},${fy} H${fx + 24}`}
            fill="rgba(148,163,184,0.035)" stroke="#cbd5e1" strokeWidth={3} strokeOpacity={0.55} />
          <path d={`M${fx - 20},${fy + fh + 6} H${fx + fw + 20} L${fx + fw - 10},${fy + fh + 18} H${fx + 10} Z`} fill="#334155" opacity={0.7} />
          <T x={fx + 36} y={fy + 10} size={28} weight={700} color="#cbd5e1">this laptop</T>
        </g>
      )}

      {/* line 0–1: the two programs */}
      {[{ b: EXT, o: g(S.ext), title: 'Browser extension' }, { b: NAT, o: g(S.nat), title: 'Native training process' }].map(({ b, o, title }) =>
        o > 0.01 ? (
          <g key={title} opacity={o} transform={`translate(0 ${(1 - o) * 14})`}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={16} fill="#111a2c" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
            <T x={b.x + 20} y={b.y + 40} size={28} weight={700}>{title}</T>
          </g>
        ) : null,
      )}
      <T x={NAT.x + 20} y={NAT.y + 74} size={22} color={GREY} weight={500} o={g(S.nat)}>native = an ordinary Mac app</T>
      {g(S.filesO) > 0.01 && (() => {
        const f = g(S.files);
        const u1 = f % 1, u2 = (f + 0.5) % 1;
        const fade = (u: number) => clamp(Math.min(u, 1 - u) * 8);
        return (
          <g opacity={g(S.filesO)}>
            <T x={640} y={112} size={24} anchor="middle" weight={600} color={INK}>versioned files</T>
            <FileIcon cx={lerp(540, 740, smooth(u1))} cy={158} o={fade(u1)} />
            <FileIcon cx={lerp(740, 540, smooth(u2))} cy={210} o={fade(u2)} />
          </g>
        );
      })()}
      <Drum cx={EXT.x + 44} cy={EXT.y + 112} o={g(S.drumE)} />
      <T x={EXT.x + 84} y={EXT.y + 110} size={24} weight={600} o={g(S.drumE)}>browser database</T>
      <T x={EXT.x + 84} y={EXT.y + 138} size={22} color={GREY} o={g(S.drumE)}>(IndexedDB)</T>
      <Drum cx={NAT.x + 44} cy={NAT.y + 112} o={g(S.drumN)} />
      <T x={NAT.x + 84} y={NAT.y + 122} size={24} weight={600} o={g(S.drumN)}>local database</T>
      <T x={640} y={140} size={24} anchor="middle" color={AMBER} weight={700} o={g(S.proto)}>decided by</T>
      <T x={640} y={170} size={24} anchor="middle" color={AMBER} weight={700} o={g(S.proto)}>the prototype</T>

      {/* ── the six sessions (raw tapes) */}
      {NAMES.map((name, i) => {
        const appear = smooth(clamp(g(S.tapesIn) * 2.2 - i * 0.24));
        const o = appear * (1 - rawGone);
        if (o < 0.01) return null;
        const cy = lerp(ROW_Y, RAW_Y, lanes) + (1 - appear) * 30;
        return (
          <g key={name}>
            <SessionTape id={ID} cx={ROWX[i]} cy={cy} squeeze={squeeze} o={o} />
            <T x={ROWX[i]} y={cy - 56} size={26} anchor="middle" weight={700} color={AMBER} o={o * (1 - smooth(ramp(lanes, 0, 0.4)))}>{name}</T>
          </g>
        );
      })}
      <T x={640} y={ROW_Y + 82} size={24} anchor="middle" color={AMBER} weight={600} o={g(S.chunkLabel)}>compressed chunks</T>
      <T x={1192} y={486} size={20} anchor="end" color={GREY} weight={500} o={g(S.madeUp)}>made-up sessions</T>

      {/* line 2: lanes */}
      <T x={100} y={98} size={28} weight={700} color={AMBER} o={g(S.laneRaw)}>raw recordings</T>
      <T x={1180} y={98} size={24} anchor="end" weight={500} color={INK} o={g(S.timerO)}>kept only as long as needed</T>
      {g(S.timerO) > 0.01 && (
        <g opacity={g(S.timerO)}>
          <rect x={120} y={226} width={1040} height={10} rx={5} fill="rgba(148,163,184,0.18)" />
          <rect x={120} y={226} width={1040 * (1 - g(S.timer))} height={10} rx={5} fill={AMBER} />
        </g>
      )}
      <T x={100} y={410} size={28} weight={700} color={BLUE} o={g(S.laneEx)}>training examples</T>
      <T x={1180} y={410} size={24} anchor="end" weight={500} color={INK} o={g(S.rebuilt)}>small, can be rebuilt</T>

      {/* sources: what is left of the raw lane, and what the trails lead back to */}
      {g(S.sources) > 0.01 && (
        <g opacity={g(S.sources)}>
          <T x={100} y={98} size={28} weight={700} color={AMBER} o={clamp(rawGone * 2 - 1)}>sources</T>
          {SRC_X.map((x, k) => {
            const hot = k === 1 ? corrected : 0;
            return (
              <g key={k}>
                {hot > 0.01 && <circle cx={x} cy={RAW_Y} r={SRC_R + 14} fill={AMBER} opacity={0.18 * hot} />}
                <circle cx={x} cy={RAW_Y} r={SRC_R} fill={hot > 0.5 ? '#3a2a07' : '#1b1508'} stroke={AMBER} strokeWidth={3} />
                <T x={x} y={RAW_Y + 10} size={28} anchor="middle" weight={800} color={AMBER}>{`S${k + 1}`}</T>
              </g>
            );
          })}
        </g>
      )}
      {trail > 0.01 && NAMES.map((name, i) => {
        const sp = spotAt(i, exStage);
        const x2 = SRC_X[SRC[i]], y2 = RAW_Y + SRC_R;
        const x1 = sp.x, y1 = sp.y - sp.h / 2;
        const hot = SRC[i] === 1 ? rebuild : 0;
        return (
          <line key={name} x1={x1} y1={y1} x2={lerp(x1, x2, trail)} y2={lerp(y1, y2, trail)}
            stroke={hot > 0.5 ? AMBER : '#cbd5e1'} strokeWidth={hot > 0.5 ? 4.5 : 2.5} opacity={0.85} />
        );
      })}
      {g(S.extractor) > 0.01 && <Tag x={ROWX[0] + 88} y={252} text="extractor v1" size={22} color={INK} o={g(S.extractor)} />}
      {corrected > 0.01 && <Tag x={SRC_X[1] + SRC_R + 14} y={RAW_Y} anchor="start" text="S2 corrected" size={24} color={AMBER} o={corrected} />}
      <Tag x={640} y={406} text="rebuild" size={26} color={AMBER} o={rebuild} />
      <T x={640} y={460} size={24} anchor="middle" color={INK} weight={500} o={g(S.artifact)}>artifact = anything built from it</T>

      {/* ── the example tiles */}
      {g(S.intro) > 0.01 && dock < 0.98 && <IntroCard {...ic} o={g(S.intro)} />}
      {NAMES.map((name, i) => {
        const sp = spotAt(i, exStage);
        let o = sp.o * tilesO * (i === 0 ? smooth(ramp(dock, 0.85, 1)) : 1);
        if (o < 0.01) return null;
        const inSmall = clamp(exStage - 3);
        const isDup = i === 4 ? dup : 0;
        o = clamp(o);
        return (
          <g key={name}>
            {isDup > 0.01 && (
              <g opacity={clamp(isDup * 2)}>
                <ExampleTile cx={lerp(sp.x + 160, sp.x + 9, smooth(isDup))} cy={lerp(sp.y - 160, sp.y - 9, smooth(isDup))} w={sp.w} h={sp.h}
                  name="" color={BLUE} o={0.8} size={sp.h > 50 ? 24 : 22} />
              </g>
            )}
            <ExampleTile cx={sp.x} cy={sp.y} w={sp.w} h={sp.h} name={inSmall > 0.5 ? '' : i === 0 && exStage < 0.5 ? 'example' : name} color={tileColor(i)} o={o}
              size={sp.h > 50 ? 24 : 22} check={stagger(checks, i, 6, 1.5)} glow={SRC[i] === 1 ? rebuild : 0} />
          </g>
        );
      })}

      {/* line 4: the gate, the page, the switch */}
      {g(S.gate) > 0.01 && (() => {
        const o = g(S.gate);
        const e = g(S.enter);
        return (
          <g opacity={o}>
            <rect x={100} y={150} width={18} height={270} rx={6} fill="#cbd5e1" opacity={0.8} />
            <rect x={282} y={150} width={18} height={270} rx={6} fill="#cbd5e1" opacity={0.8} />
            <rect x={92} y={136} width={216} height={18} rx={6} fill="#cbd5e1" />
            <T x={200} y={118} size={30} anchor="middle" weight={800}>eligible?</T>
            <SessionTape id={ID} cx={lerp(-60, 200, e)} cy={300} w={130} h={72} o={clamp(e * 3)} />
            <Check x={200} y={220} r={22} draw={smooth(ramp(e, 0.75, 1))} o={smooth(ramp(e, 0.7, 0.8))} />
          </g>
        );
      })()}
      {g(S.page) > 0.01 && (() => {
        const o = g(S.page);
        const px = 350, py = 66, pw = 500, ph = 336;
        const pw8 = 'sam-2024!';
        const nDots = Math.round(g(S.dots) * pw8.length);
        const mask = g(S.mask);
        const note = 'call the bank on Friday';
        const shown = note.split('').map((c, k) => (k < mask * note.length && c !== ' ' ? '*' : c)).join('');
        return (
          <g opacity={o}>
            <rect x={px} y={py} width={pw} height={ph} rx={16} fill={`url(#${ID}-card)`} stroke="#e2e8f0" strokeOpacity={0.55} strokeWidth={2} />
            <rect x={px + 1} y={py + 1} width={pw - 2} height={36} rx={15} fill="#334155" opacity={0.55} />
            {[0, 1, 2].map((k) => <circle key={k} cx={px + 20 + k * 18} cy={py + 19} r={5.5} fill={[RED, AMBER, GREEN][k]} opacity={0.8} />)}
            <T x={px + 80} y={py + 27} size={22} color="#cbd5e1">made-up page</T>
            <T x={px + 22} y={py + 72} size={24} color="#cbd5e1">Password</T>
            <rect x={px + 22} y={py + 82} width={pw - 44} height={46} rx={9} fill="#0b1220" stroke={GREEN} strokeWidth={2.5} />
            <T x={px + 38} y={py + 115} size={30} weight={800} color={INK}>{'•'.repeat(nDots)}</T>
            <T x={px + 22} y={py + 168} size={24} color="#cbd5e1">About me</T>
            <rect x={px + 22} y={py + 178} width={pw - 44} height={46} rx={9} fill="#0b1220" stroke={AMBER} strokeWidth={2.5} />
            <T x={px + 38} y={py + 210} size={26} weight={600}>I like hiking and jazz</T>
            <T x={px + 22} y={py + 264} size={24} color="#cbd5e1">Notes</T>
            <Tag x={px + 110} y={py + 256} anchor="start" text="rr-mask" size={20} color={VIOLET} padX={10} h={28} />
            <rect x={px + 22} y={py + 274} width={pw - 44} height={46} rx={9} fill="#0b1220" stroke={mask > 0.5 ? GREEN : '#64748b'} strokeWidth={2.5} />
            <T x={px + 38} y={py + 306} size={26} weight={600} family="ui-monospace, Menlo, monospace">{shown}</T>
          </g>
        );
      })()}
      <T x={880} y={180} size={26} weight={700} color={GREEN} o={g(S.lblPw)}>masked by default</T>
      <T x={880} y={276} size={26} weight={700} color={AMBER} o={g(S.lblText)}>still recorded</T>
      <T x={880} y={360} size={26} weight={700} color={GREEN} o={g(S.mask)}>masked: you</T>
      <T x={880} y={392} size={26} weight={700} color={GREEN} o={g(S.mask)}>marked it</T>
      {g(S.sw) > 0.01 && (() => {
        const o = g(S.sw);
        const f = g(S.flip);
        const hp = g(S.hand);
        const sx = 900, sy = 452;
        const hx = lerp(1100, sx + 40, smooth(hp)), hy = lerp(520, sy + 6, smooth(hp));
        return (
          <g opacity={o}>
            <T x={sx - 24} y={sy + 9} size={26} anchor="end" weight={600}>send examples to a remote teacher</T>
            <rect x={sx} y={sy - 20} width={78} height={40} rx={20} fill={f > 0.5 ? '#14532d' : '#1e293b'} stroke={f > 0.5 ? GREEN : GREY} strokeWidth={2.5} />
            <circle cx={lerp(sx + 20, sx + 58, f)} cy={sy} r={14} fill={f > 0.5 ? GREEN : GREY} />
            <T x={sx + 96} y={sy + 9} size={26} weight={800} color={GREEN} o={g(S.choice)}>your choice</T>
            <path d={`M${hx},${hy} l0,30 l8,-8 l7,14 l6,-3 l-7,-14 l11,0 Z`} fill={INK} stroke={NIGHT} strokeWidth={1.5} opacity={clamp(hp * 3) * (1 - g(S.choice))} />
          </g>
        );
      })()}

      {/* line 5: groups, the duplicate, the boundary */}
      {g(S.brackets) > 0.01 && (
        <g>
          <Bracket x1={GX[0] - 74} x2={GX[1] + 74} y={262} o={g(S.brackets)} />
          <Bracket x1={GX[2] - 74} x2={GX[3] + 74} y={262} o={g(S.brackets)} />
          <T x={250} y={244} size={26} anchor="middle" weight={700} o={g(S.brackets)}>same source: kept together</T>
          <Bracket x1={GX[4] - 74} x2={GX[4] + 84} y={248} o={g(S.brackets) * dup} />
          <T x={900} y={230} size={26} anchor="middle" weight={700} o={g(S.brackets) * smooth(ramp(dup, 0.6, 1))}>duplicates: kept together</T>
        </g>
      )}
      {g(S.bound) > 0.01 && (() => {
        const b = g(S.bound);
        return (
          <g>
            <line x1={BOUND_X} x2={BOUND_X} y1={150} y2={lerp(150, 476, b)} stroke={INK} strokeWidth={3.5} strokeDasharray="12 9" />
            <T x={BOUND_X - 18} y={186} size={24} anchor="end" weight={600} color={BLUE} o={b}>learn from</T>
            <T x={BOUND_X + 18} y={186} size={24} weight={600} color={TEAL} o={b}>graded on</T>
            <T x={BOUND_X} y={130} size={28} anchor="middle" weight={800} o={g(S.boundName)}>evaluation boundary</T>
          </g>
        );
      })()}
      {g(S.ghost) > 0.01 && (
        <g opacity={g(S.ghost)}>
          <rect x={570 - 70} y={430 - 30} width={140} height={60} rx={11} fill="none" stroke={BLUE} strokeWidth={2.5} strokeDasharray="8 6" />
          <T x={570} y={439} size={24} anchor="middle" weight={700} color={INK} o={0.8}>S1 B</T>
          <Cross x={570} y={430} r={26} o={g(S.ghostX)} />
          <T x={660} y={440} size={26} weight={700} color={RED} o={g(S.ghostX)}>not on both sides</T>
        </g>
      )}

      {/* line 6–7: bins */}
      {bins > 0.01 && BINS.map((b, k) => {
        const bx = lerp(b.x, CBINS[k], compact), bw = lerp(b.w, CBIN_W, compact);
        const by = lerp(BIN_Y, CBIN_Y, compact), bh = lerp(BIN_H, CBIN_H, compact);
        const sealed = k === 3;
        const fs = lerp(28, 20, compact);
        return (
          <g key={b.name} opacity={bins}>
            <rect x={bx} y={by} width={bw} height={bh} rx={16} fill="rgba(148,163,184,0.06)" stroke={b.color} strokeWidth={3}
              strokeDasharray={sealed ? '12 8' : undefined} strokeDashoffset={sealed ? -t * 14 : 0} />
            <T x={bx + bw / 2 - (sealed ? 14 * (1 - compact) : 0)} y={by + 40 - 8 * compact} size={fs} anchor="middle" weight={800} color={b.color}>{b.name}</T>
            {sealed && <Lock cx={bx + bw / 2 + textW(b.name, fs) / 2 + 8 + 4 * (1 - compact)} cy={by + 28 - 6 * compact} s={lerp(1, 0.7, compact)} o={1 - compact} />}
          </g>
        );
      })}
      {g(S.tuning) > 0.01 && (
        <g opacity={g(S.tuning)}>
          <Bracket x1={BINS[1].x + 10} x2={BINS[2].x + BINS[2].w - 10} y={178} o={1} />
          <T x={(BINS[1].x + BINS[2].x + BINS[2].w) / 2} y={164} size={26} anchor="middle" weight={700}>tuning data</T>
        </g>
      )}
      <T x={BINS[3].x + BINS[3].w / 2} y={164} size={26} anchor="middle" weight={700} color={GREEN} o={g(S.sealedNote)}>final check only</T>
      {[{ c: S.later, name: 'a later session', k: 1 }, { c: S.unseen, name: 'a site never seen', k: 2 }].map(({ c, name, k }) => {
        const u = g(c);
        if (u < 0.01) return null;
        const b = BINS[3];
        const x = lerp(b.x + b.w / 2, CBINS[3] + CBIN_W / 2, compact);
        const y = lerp(lerp(40, slotY(k), smooth(u)), cslotY(k), compact);
        const w = lerp(b.w - 40, CBIN_W - 24, compact), h = lerp(46, 34, compact);
        return (
          <g key={name} opacity={clamp(u * 3)}>
            <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill="#0f2a1c" stroke={GREEN} strokeWidth={2.5} />
            <T x={x} y={y + 8} size={22} anchor="middle" weight={700} o={1 - compact}>{name}</T>
            {compact > 0.01 && <Check x={x + w / 2 - 18} y={y} r={9} w={4} draw={stagger(checks, 5 + k, 8, 1.5)} />}
          </g>
        );
      })}
      <T x={1180} y={112} size={24} anchor="end" weight={700} color={RED} o={g(S.memo)}>a model that only memorized layouts fails here</T>

      {/* line 7: the heap, the checks, the two names */}
      {heap > 0.01 && (
        <g>
          {HEAP.map((p, k) => {
            const u = clamp(heap * HEAP.length * 1.08 - k);
            if (u < 0.02) return null;
            return (
              <rect key={k} x={p.x - 4} y={p.y - 13 - (1 - u) * 40} width={8} height={26} rx={3}
                fill={p.c > 0.85 ? '#a8a29e' : `url(#${ID}-heap)`} opacity={u * 0.9} transform={`rotate(${p.a} ${p.x} ${p.y})`} />
            );
          })}
        </g>
      )}
      <T x={320} y={450} size={24} anchor="middle" weight={600} color={GREY} o={g(S.unfilt)}>unfiltered events:</T>
      <T x={320} y={484} size={30} anchor="middle" weight={800} color={INK} o={g(S.work)}>a mountain of work</T>
      {checks > 0.01 && (
        <g opacity={clamp(checks * 3)}>
          {['eligible', 'masked', 'traceable', 'grouped'].map((w, k) => {
            const x = 650 + (k % 2) * 290, y = 132 + Math.floor(k / 2) * 40;
            const u = stagger(checks, k, 4, 1);
            return (
              <g key={w} opacity={clamp(u * 2)}>
                <T x={x} y={y} size={26} weight={700}>{w}</T>
                <Check x={x + textW(w, 26) * 1.1 + 26} y={y - 9} r={10} w={4.5} draw={u} />
              </g>
            );
          })}
        </g>
      )}
      <T x={902} y={450} size={24} anchor="middle" weight={600} color={BLUE} o={g(S.usable)}>usable, representative examples:</T>
      <T x={902} y={484} size={30} anchor="middle" weight={800} color={INK} o={g(S.value)}>the value</T>
    </Camera>
  );
}

function stagger(p: number, i: number, n: number, spread: number) {
  return clamp(p * (n + spread) - i);
}
export const vizScene = () => scene;
