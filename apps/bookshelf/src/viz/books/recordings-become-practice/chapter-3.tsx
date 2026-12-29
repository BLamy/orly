// Recordings Become Practice, chapter 3: a three-dial linear ranker scores one made-up example's three choices and
// learns from its target; a trail shows where offline scores mislead; then teacher, decoding vs training, export.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER, BLUE, BLUE_HI, CastDefs, Check, Cross, Dial, GREEN, GREY, INK, Lock, NIGHT, RED, T, Tag, VIOLET,
  clamp, lerp, ramp, smooth, textW,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'recordings-become-practice-3';

// ───────────── the made-up example and the training rule (from the plan) ─────────────
const CANDS = ['focus Email', 'focus Display name', 'focus Sign out'];
const FEATS = ['page features', 'recent history', 'optional task'];
const FEATURES = [[1, 0, 0.2], [1, 1, 0.1], [1, 0.2, 0.7]];
const TARGET = 1;
const LR = 0.35;
const STEPS = 18;
const softmax = (w: number[]) => {
  const sc = FEATURES.map((f) => f.reduce((v, x, j) => v + x * w[j], 0));
  const ex = sc.map(Math.exp);
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / sum);
};
// weights at steps 0 … 18 (step 0 = [0, 0, 0]); w ← w − 0.35 · Σ (share − [is target]) · features
const W: number[][] = (() => {
  const out: number[][] = [];
  let w = [0, 0, 0];
  for (let i = 0; i <= STEPS; i++) {
    out.push([...w]);
    const p = softmax(w);
    w = w.map((v, j) => v - LR * FEATURES.reduce((g, f, k) => g + (p[k] - (k === TARGET ? 1 : 0)) * f[j], 0));
  }
  return out;
})();
const P_TARGET = W.map((w) => softmax(w)[TARGET]); // 0.333, 0.383, 0.432, …
const W_END = W[STEPS - 1]; // the chart shows 18 points: steps 0 … 17
const weightsAt = (step: number) => {
  const s = Math.max(0, Math.min(STEPS - 1, step));
  const i = Math.floor(s), u = s - i;
  const a = W[i], b = W[Math.min(STEPS - 1, i + 1)];
  return a.map((v, j) => lerp(v, b[j], u));
};

// ───────────── layout ─────────────
const BOX = { x: 60, y: 80, w: 350, h: 262 };
const DIAL_X = [132, 235, 338];
const DIAL_Y = 206;
const CARD = { x: 440, y: 80, w: 760, h: 380 };
const CARD_H0 = 300; // while the opening sketch of a later network sits below it
const ROW_Y = [215, 315, 415];
const ROW_Y0 = [190, 260, 330];
const LBL_X = 462;
const TRACK_X = 760;
const TRACK_W = 330; // share 1 = 330 px, from zero
const BAR_H = 56;
const CHART = { x: 80, y: 404, w: 320, h: 76 };

// line 3: the trail
const TRAIL_X = [130, 300, 470, 640, 810, 980, 1150];
const TRAIL_Y = 400;
const VEER = [0, 0, 0, 70, 150, 230, 300];
const MENDED = [0, 0, 0, 70, 44, 22, 6];

// line 5: decoding on the left, training on the right, shared names in the middle
const BF_Y = [300, 370, 440];
const BF_L = 495; // decoding bars grow leftwards from here
const BF_R = 785; // training bars grow rightwards from here
const BF_W = 380;
const BF_DIAL_L = [150, 270, 390];
const BF_DIAL_R = [890, 1010, 1130];
const BF_DIAL_Y = 180;

// line 6: two blocks
const MAC = { x: 70, y: 90, w: 450, h: 340 };
const WEB = { x: 760, y: 90, w: 450, h: 340 };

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

  // 0 — the example card; the smallest model; counts; a baseline any later network must beat.
  const card = vis('card', 0.05, undefined, 0.6, 0.5, ease.move);
  const box = vis('box', voice.on(0, 'smallest') - 0.1, undefined, 0.6);
  const counts = vis('counts', voice.on(0, 'Counts') - 0.1, voice.end(0) + 0.3, 0.5, 0.5);
  const rankerName = vis('rankerName', voice.on(0, 'linear') - 0.1, undefined, 0.5);
  const base = vis('base', voice.on(0, 'baselines') - 0.1, voice.end(0) + 0.3, 0.7, 0.5, ease.draw);
  const nn = vis('nn', voice.on(0, 'neural') - 0.1, voice.end(0) + 0.3, 0.7, 0.5);

  // 1 — the inputs slide in under the dials; the menu is named; each choice gets its starting share.
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.at(1) - 0.4, dur: 1.0, ease: ease.move });
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: voice.on(1, 'page') - 0.1, dur: voice.after(1, 'optional task') - voice.on(1, 'page') + 0.2, ease: ease.linear });
  const menu = vis('menu', voice.on(1, 'candidate') - 0.1, voice.at(2) + 0.2, 0.6, 0.5, ease.draw);
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.on(1, 'assigns') - 0.1, dur: 1.2, ease: ease.linear });
  const bars = vis('bars', voice.on(1, 'score') - 0.1, undefined, 0.9, 0.5, ease.move);
  const scoreLbl = vis('scoreLbl', voice.on(1, 'score') - 0.1, voice.at(2) + 0.3, 0.5, 0.4);

  // 2 — the target; the dials turn step by step; the chart climbs from chance.
  const target = vis('target', voice.on(2, 'training target') - 0.1, undefined, 0.5, 0.5, ease.pop);
  const step = tl.channel('step', 0);
  const tTrain = voice.on(2, 'adjusts') - 0.05;
  tl.tween(step, STEPS - 1, { at: tTrain, dur: voice.after(2, 'recognize') - tTrain + 0.1, ease: ease.linear });
  const wLbl = vis('wLbl', tTrain, voice.end(2) + 0.4, 0.5, 0.4);
  const chart = vis('chart', voice.on(2, 'Repeated') - 0.15, voice.end(2) + 0.5, 0.5, 0.4);

  // 3 — the card becomes the first page of a trail; one mistake leads off it; corrections bend it back.
  const toTrail = tl.channel('toTrail', 0);
  tl.tween(toTrail, 1, { at: voice.at(3) - 0.2, dur: 1.1, ease: ease.move });
  const amber = tl.channel('amber', 0);
  tl.tween(amber, 1, { at: voice.on(3, 'old') - 0.1, dur: 1.4, ease: ease.draw });
  const amberLbl = vis('amberLbl', voice.on(3, 'recordings') - 0.1, voice.end(3) + 0.3, 0.5, 0.4);
  const blue = tl.channel('blue', 0);
  tl.tween(blue, 1, { at: voice.on(3, 'After') - 0.1, dur: 1.2, ease: ease.draw });
  const veer = tl.channel('veer', 0);
  tl.tween(veer, 0.35, { at: voice.on(3, 'mistake') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(veer, 1, { at: voice.on(3, 'errors') - 0.1, dur: 1.1, ease: ease.move });
  const never = vis('never', voice.on(3, 'pages') - 0.05, voice.end(3) + 0.3, 0.5, 0.4);
  const compound = vis('compound', voice.on(3, 'errors') - 0.05, voice.on(3, 'collect') - 0.1, 0.6, 0.5);
  const fix = tl.channel('fix', 0);
  tl.tween(fix, 1, { at: voice.on(3, 'collect') - 0.05, dur: 1.6, ease: ease.move });
  const trailO = tl.channel('trailO', 1);
  tl.tween(trailO, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // 4 — back to the card; a teacher proposes; it can favour a position; its signal is audited.
  tl.tween(toTrail, 0, { at: voice.end(3) + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(box, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(rankerName, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.move });
  const teacher = vis('teacher', voice.on(4, 'larger') - 0.1, voice.end(4) + 0.4, 0.6, 0.5);
  const proposal = vis('proposal', voice.on(4, 'propose') - 0.1, voice.end(4) + 0.4, 0.8, 0.5, ease.draw);
  const posTest = tl.channel('posTest', 0);
  tl.tween(posTest, 1, { at: voice.on(4, 'but') - 0.1, dur: 1.4, ease: ease.linear });
  const posO = vis('posO', voice.on(4, 'but') - 0.1, voice.end(4) + 0.4, 0.4, 0.5);
  const favors = vis('favors', voice.on(4, 'fallible') - 0.1, voice.end(4) + 0.4, 0.5, 0.5, ease.pop);
  const audit = vis('audit', voice.on(4, 'audit') - 0.1, voice.end(4) + 0.4, 0.6, 0.5, ease.pop);
  const agree = vis('agree', voice.on(4, 'calling') - 0.1, voice.end(4) + 0.4, 0.8, 0.5, ease.move);

  // 5 — decoding (dials frozen, one choice blocked) beside training (the dials themselves turn).
  const tBf = voice.at(5) - 0.3;
  tl.tween(card, 0, { at: tBf, dur: 0.5, ease: ease.move });
  const bf = vis('bf', tBf + 0.2, voice.end(5) + 0.4, 0.7, 0.5, ease.move);
  const dec = vis('dec', voice.on(5, 'Constrained') - 0.1, voice.end(5) + 0.4, 0.5, 0.5);
  const blocked = vis('blocked', voice.on(5, 'changes how') - 0.1, voice.end(5) + 0.4, 0.6, 0.5, ease.pop);
  const trn = vis('trn', voice.on(5, 'training') - 0.1, voice.end(5) + 0.4, 0.5, 0.5);
  const turn = tl.channel('turn', 0);
  tl.tween(turn, 1, { at: voice.on(5, 'training') + 0.2, dur: voice.after(5, 'weights') - voice.on(5, 'training') - 0.2, ease: ease.move });

  // 6 — trained on the Mac, packed into a small file, scored in the browser, checked for the same top choice.
  const mac = vis('mac', voice.on(6, 'native') - 0.3, voice.end(6) + 0.4, 0.6, 0.5);
  const pack = tl.channel('pack', 0);
  tl.tween(pack, 1, { at: voice.on(6, 'export') - 0.1, dur: 1.6, ease: ease.move });
  const web = vis('web', voice.on(6, 'export') + 0.4, voice.end(6) + 0.4, 0.6, 0.5);
  const inference = vis('inference', voice.on(6, 'inference') - 0.1, voice.end(6) + 0.4, 0.5, 0.5);
  const same = vis('same', voice.on(6, 'verify') - 0.1, voice.end(6) + 0.4, 0.8, 0.5, ease.draw);
  const tick = vis('tick', voice.on(6, 'consistent') - 0.1, voice.end(6) + 0.4, 0.5, 0.5);

  // 7 — not a big model inside Chrome first: one small ranker, one task.
  const qwen = vis('qwen', voice.on(7, 'big') - 0.1, undefined, 0.6);
  const strike = vis('strike', voice.on(7, 'not') - 0.05, undefined, 0.6, 0.5, ease.draw);
  const small = vis('small', voice.on(7, 'smaller') - 0.2, undefined, 1.0, 0.5, ease.move);
  const win = vis('win', voice.on(7, 'one useful') - 0.1, undefined, 0.6, 0.5);

  return {
    tl, cam, life, grow, card, box, counts, rankerName, base, nn, tiles, menu, flow, bars, scoreLbl, target, step, wLbl, chart,
    toTrail, amber, amberLbl, blue, veer, never, compound, fix, trailO, teacher, proposal, posTest, posO, favors, audit,
    agree, bf, dec, blocked, trn, turn, mac, pack, web, inference, same, tick, qwen, strike, small, win,
  };
}
const scene = buildScene();

function PageIcon({ x, y, color, o = 1, dashed }: { x: number; y: number; color: string; o?: number; dashed?: boolean }) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x - 44} y={y - 33} width={88} height={66} rx={10} fill="#0f1a2e" stroke={color} strokeWidth={3} strokeDasharray={dashed ? '8 6' : undefined} />
      <rect x={x - 32} y={y - 19} width={42} height={7} rx={3.5} fill={color} opacity={0.6} />
      <rect x={x - 32} y={y - 3} width={64} height={7} rx={3.5} fill={color} opacity={0.35} />
      <rect x={x - 32} y={y + 13} width={30} height={7} rx={3.5} fill={color} opacity={0.35} />
    </g>
  );
}

/** three share bars, from zero; `grey` greys one row out */
function ShareBars({ shares, x, ys, w, h, dir = 1, o = 1, greyRow = -1, greyO = 0, targetRow = -1, targetO = 0 }: {
  shares: number[]; x: number; ys: number[]; w: number; h: number; dir?: 1 | -1; o?: number; greyRow?: number; greyO?: number;
  targetRow?: number; targetO?: number;
}) {
  if (o < 0.01) return null;
  return (
    <g opacity={o}>
      {shares.map((p, k) => {
        const len = p * w;
        const x0 = dir === 1 ? x : x - w;
        const xf = dir === 1 ? x : x - len;
        const grey = k === greyRow ? greyO : 0;
        const col = k === targetRow && targetO > 0.5 ? GREEN : BLUE;
        return (
          <g key={k}>
            <rect x={x0} y={ys[k] - h / 2} width={w} height={h} rx={h / 2} fill="rgba(148,163,184,0.1)" stroke="#334155" strokeWidth={1.5} />
            <rect x={xf} y={ys[k] - h / 2} width={len} height={h} rx={h / 2} fill={grey > 0.5 ? '#475569' : col} opacity={0.92} />
            <rect x={xf + 6} y={ys[k] - h / 2 + 5} width={Math.max(0, len - 12)} height={h * 0.25} rx={h * 0.12} fill="#fff" opacity={grey > 0.5 ? 0.08 : 0.18} />
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const S = scene;
  const life = g(S.life);
  const t = life * voice.duration;
  const step = g(S.step);
  const w = weightsAt(step);
  const shares = softmax(w);
  const barsIn = g(S.bars);
  const shown = shares.map((p) => p * barsIn);
  const cardO = g(S.card);
  const toTrail = g(S.toTrail);
  const target = g(S.target);
  const tiles = g(S.tiles);
  const grow = smooth(g(S.grow));
  const rowY = ROW_Y.map((y, k) => lerp(ROW_Y0[k], y, grow));
  const barH = lerp(44, BAR_H, grow);
  const cardH = lerp(CARD_H0, CARD.h, grow);

  // card → first page of the trail
  const cx = lerp(CARD.x, TRAIL_X[0] - 44, smooth(toTrail));
  const cy = lerp(CARD.y, TRAIL_Y - 33, smooth(toTrail));
  const cw = lerp(CARD.w, 88, smooth(toTrail));
  const ch = lerp(cardH, 66, smooth(toTrail));
  const inner = cardO * (1 - smooth(ramp(toTrail, 0, 0.4)));

  // trail geometry
  const veer = g(S.veer);
  const fix = g(S.fix);
  const blueY = TRAIL_X.map((_, i) => TRAIL_Y - lerp(VEER[i] * veer, MENDED[i], fix) - (i >= 3 ? 0 : 0));
  const trailO = g(S.trailO);
  const amberP = g(S.amber);
  const blueP = g(S.blue);
  const path = (ys: number[], dx = 0, dy = 0) => TRAIL_X.map((x, i) => `${i ? 'L' : 'M'}${x + dx},${ys[i] + dy}`).join(' ');
  const amberLen = TRAIL_X[6] - TRAIL_X[0];

  // butterfly (line 5)
  const turn = g(S.turn);
  const wTrain = W[0].map((v, j) => lerp(v, W_END[j], turn));
  const endShares = softmax(W_END);

  // export (line 6)
  const pack = g(S.pack);

  return (
    <Camera {...g(S.cam)}>
      <CastDefs id={ID} />

      {/* ── the model: three dials */}
      {g(S.box) > 0.01 && (
        <g opacity={g(S.box)}>
          <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx={18} fill={`url(#${ID}-blue)`} stroke={BLUE} strokeWidth={2.5} />
          <T x={BOX.x + 20} y={BOX.y + 36} size={28} color={BLUE} weight={800} o={g(S.rankerName)}>linear ranker</T>
          <T x={BOX.x + 20} y={BOX.y + 64} size={22} color={GREY} weight={500} o={g(S.rankerName) * (1 - g(S.wLbl))}>weighted sum of features</T>
          <T x={BOX.x + 20} y={BOX.y + 64} size={22} color={BLUE_HI} weight={600} o={g(S.wLbl)}>weights: the dials</T>
          {DIAL_X.map((x, j) => <Dial key={j} cx={x} cy={DIAL_Y} r={42} w={w[j]} />)}
          {FEATS.map((f, j) => {
            const u = smooth(clamp(tiles * 3.4 - j * 1.1));
            if (u < 0.01) return null;
            const [a, b] = f.split(' ');
            const tx = lerp(-120, DIAL_X[j], u);
            return (
              <g key={f} opacity={clamp(u * 2)}>
                <rect x={tx - 48} y={268} width={96} height={56} rx={10} fill="#0b1220" stroke={j === 2 ? GREY : BLUE_HI} strokeWidth={2} strokeDasharray={j === 2 ? '6 4' : undefined} />
                <T x={tx} y={292} size={21} anchor="middle" weight={600}>
                  {a}
                  <tspan x={tx} dy={23}>{b}</tspan>
                </T>
              </g>
            );
          })}
        </g>
      )}
      {/* counts: how often each was picked (no numbers) */}
      {g(S.counts) > 0.01 && (
        <g opacity={g(S.counts)}>
          {[0, 1, 2, 3].map((k) => <line key={k} x1={84 + k * 13} x2={84 + k * 13} y1={364} y2={408} stroke={INK} strokeWidth={4} strokeLinecap="round" />)}
          <line x1={76} x2={136} y1={402} y2={368} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <T x={156} y={382} size={26} weight={700}>counts =</T>
          <T x={156} y={410} size={22} weight={500} color={GREY}>how often each was picked</T>
        </g>
      )}
      {/* a baseline any later network has to beat */}
      {g(S.base) > 0.01 && (
        <g>
          <line x1={80} x2={lerp(80, 870, g(S.base))} y1={462} y2={462} stroke={AMBER} strokeWidth={3.5} strokeDasharray="12 8" />
          <T x={640} y={448} size={26} anchor="middle" weight={700} color={AMBER} o={g(S.base)}>baseline: beat this</T>
        </g>
      )}
      {g(S.nn) > 0.01 && (() => {
        const o = g(S.nn) * 0.55;
        const L = [[920, [440, 480]], [1010, [425, 460, 495]], [1100, [425, 460, 495]], [1180, [460]]] as const;
        const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
        for (let a = 0; a < L.length - 1; a++) for (const y1 of L[a][1]) for (const y2 of L[a + 1][1]) lines.push({ x1: L[a][0], y1, x2: L[a + 1][0], y2 });
        return (
          <g opacity={o}>
            {lines.map((l, k) => <line key={k} {...l} stroke={VIOLET} strokeWidth={1.5} opacity={0.6} />)}
            {L.flatMap(([x, ys]) => ys.map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={9} fill="#1e1b4b" stroke={VIOLET} strokeWidth={2} />))}
            <T x={1050} y={410} size={28} anchor="middle" weight={800} color={VIOLET} o={1.6}>later</T>
          </g>
        );
      })()}

      {/* ── the example card with its three choices */}
      {cardO > 0.01 && (
        <g opacity={cardO * trailO + cardO * (1 - smooth(toTrail)) * (1 - trailO)}>
          <rect x={cx} y={cy} width={cw} height={ch} rx={lerp(20, 8, smooth(toTrail))} fill={`url(#${ID}-blue)`} stroke={toTrail > 0.5 ? AMBER : BLUE} strokeWidth={2.5} />
          <g opacity={inner}>
            <T x={CARD.x + 22} y={CARD.y + 40} size={28} weight={800} color={BLUE}>one example · TRAIN</T>
            <T x={CARD.x + CARD.w - 20} y={CARD.y + 38} size={20} anchor="end" color={GREY}>a made-up example</T>
            {g(S.menu) > 0.01 && (
              <g opacity={g(S.menu)}>
                <path d={`M${LBL_X - 8},${rowY[0] - 30} H${LBL_X - 14} V${rowY[2] + 30} H${LBL_X - 8}`} fill="none" stroke={AMBER} strokeWidth={3} />
                <T x={LBL_X} y={CARD.y + 76} size={24} weight={700} color={AMBER}>candidate menu</T>
              </g>
            )}
            <T x={CARD.x + CARD.w - 20} y={CARD.y + 76} size={24} anchor="end" weight={700} color={BLUE_HI} o={g(S.scoreLbl)}>score for each choice</T>
            <T x={CARD.x + CARD.w - 20} y={CARD.y + 76} size={24} anchor="end" weight={700} color={GREEN} o={target * (1 - g(S.teacher))}>target: the right answer</T>
            {CANDS.map((c, k) => (
              <T key={c} x={LBL_X} y={rowY[k] + 11} size={30} weight={k === TARGET && target > 0.5 ? 800 : 600} color={k === TARGET && target > 0.5 ? GREEN : INK}>{c}</T>
            ))}
            <ShareBars shares={shown} x={TRACK_X} ys={rowY} w={TRACK_W} h={barH} targetRow={TARGET} targetO={target} />
            {target > 0.01 && (
              <g opacity={target}>
                <rect x={LBL_X - 22} y={rowY[1] - 40} width={CARD.x + CARD.w - LBL_X + 4} height={80} rx={16} fill="none" stroke={GREEN} strokeWidth={2.5} />
                <Check x={TRACK_X + TRACK_W + 50} y={rowY[1]} r={16} />
              </g>
            )}
          </g>
        </g>
      )}
      {/* scores flowing from the dials to the bars */}
      {g(S.flow) > 0 && g(S.flow) < 1 && [0, 1, 2].map((k) => [0, 1, 2, 3].map((d) => {
        const u = clamp(g(S.flow) * 1.6 - d * 0.18);
        if (u <= 0 || u >= 1) return null;
        const x = lerp(BOX.x + BOX.w, TRACK_X, u), y = lerp(DIAL_Y, rowY[k], smooth(u));
        return <circle key={`${k}-${d}`} cx={x} cy={y} r={6} fill={BLUE_HI} opacity={Math.sin(u * Math.PI)} />;
      }))}

      {/* the training chart: P(target) per step, from chance */}
      {g(S.chart) > 0.01 && (() => {
        const o = g(S.chart);
        const X = (i: number) => CHART.x + (i / (STEPS - 1)) * CHART.w;
        const Y = (p: number) => CHART.y + CHART.h - p * CHART.h;
        const n = Math.min(STEPS - 1, step);
        const pts: string[] = [];
        for (let i = 0; i <= Math.floor(n); i++) pts.push(`${i ? 'L' : 'M'}${X(i)},${Y(P_TARGET[i])}`);
        const tail = Math.floor(n) < STEPS - 1 ? lerp(P_TARGET[Math.floor(n)], P_TARGET[Math.floor(n) + 1], n - Math.floor(n)) : P_TARGET[STEPS - 1];
        pts.push(`L${X(n)},${Y(tail)}`);
        return (
          <g opacity={o}>
            <line x1={CHART.x} x2={CHART.x + CHART.w} y1={CHART.y + CHART.h} y2={CHART.y + CHART.h} stroke="#64748b" strokeWidth={2} />
            <line x1={CHART.x} x2={CHART.x} y1={CHART.y} y2={CHART.y + CHART.h} stroke="#64748b" strokeWidth={2} />
            <line x1={CHART.x} x2={CHART.x + CHART.w} y1={Y(1 / 3)} y2={Y(1 / 3)} stroke={GREY} strokeWidth={2} strokeDasharray="8 6" />
            <T x={CHART.x + CHART.w} y={Y(1 / 3) + 24} size={20} anchor="end" color={GREY} weight={600}>chance: 1 of 3</T>
            <path d={pts.join(' ')} fill="none" stroke={GREEN} strokeWidth={4} strokeLinejoin="round" />
            {P_TARGET.slice(0, Math.floor(n) + 1).map((p, i) => <circle key={i} cx={X(i)} cy={Y(p)} r={3.5} fill={GREEN} />)}
            <circle cx={X(n)} cy={Y(tail)} r={7} fill={GREEN} />
            <T x={CHART.x} y={CHART.y - 34} size={24} weight={800} color={GREEN}>P(target)</T>
            <T x={CHART.x} y={CHART.y - 10} size={20} weight={500} color={GREY}>share for the right choice</T>
            <T x={CHART.x + CHART.w} y={CHART.y + CHART.h + 26} size={20} anchor="end" color={GREY}>18 steps</T>
          </g>
        );
      })()}

      {/* ── line 3: the path in the recordings, and where the model goes after one mistake */}
      {trailO > 0.01 && toTrail > 0.3 && (
        <g opacity={trailO}>
          <path d={path(TRAIL_X.map(() => TRAIL_Y))} fill="none" stroke={AMBER} strokeWidth={6} strokeLinecap="round"
            strokeDasharray={`${amberLen * amberP} 3000`} />
          {TRAIL_X.map((x, i) => <PageIcon key={i} x={x} y={TRAIL_Y} color={AMBER} o={i === 0 ? 1 : clamp(amberP * 7 - i)} />)}
          <T x={TRAIL_X[0] - 40} y={TRAIL_Y + 74} size={28} weight={700} color={AMBER} o={g(S.amberLbl)}>the path in the recordings</T>
          {/* the widening gap */}
          {veer > 0.01 && (
            <path d={`${path(blueY)} L${TRAIL_X[6]},${TRAIL_Y} L${TRAIL_X[0]},${TRAIL_Y} Z`} fill={RED} opacity={0.16 * g(S.compound) + 0.04} />
          )}
          {blueP > 0.01 && (
            <path d={path(blueY, 0, -8)} fill="none" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={`${1600 * blueP} 3000`} />
          )}
          {TRAIL_X.map((x, i) => (i >= 3 && blueP > 0.01 ? (
            <PageIcon key={`b${i}`} x={x} y={blueY[i] - 8} color={BLUE} dashed={fix < 0.5 || i > 3} o={clamp(veer * 3) * clamp(blueP * 7 - i)} />
          ) : null))}
          {fix > 0.01 && TRAIL_X.map((x, i) => (i >= 3 ? (
            <g key={`c${i}`} opacity={clamp(fix * 4 - (i - 3))}>
              <circle cx={x + 40} cy={blueY[i] - 46} r={12} fill={GREEN} />
              <path d={`M${x + 35},${blueY[i] - 46} l4,4 l7,-8`} fill="none" stroke={NIGHT} strokeWidth={3} />
            </g>
          ) : null))}
          <T x={TRAIL_X[2] - 40} y={TRAIL_Y - 150} size={28} weight={700} color={BLUE} o={g(S.never) * (1 - fix)}>never in the recordings</T>
          <T x={TRAIL_X[5] - 30} y={TRAIL_Y - 60} size={30} weight={800} color={RED} o={g(S.compound)}>errors compound</T>
          <T x={TRAIL_X[3]} y={blueY[3] - 62} size={28} weight={800} color={GREEN} anchor="middle" o={smooth(ramp(fix, 0.1, 0.4))}>correction</T>
          <T x={1192} y={496} size={20} anchor="end" color={GREY} o={toTrail}>a sketch, no data</T>
        </g>
      )}

      {/* ── line 4: the teacher */}
      {g(S.teacher) > 0.01 && (
        <g opacity={g(S.teacher)}>
          <rect x={60} y={90} width={340} height={110} rx={18} fill="#1c1838" stroke={VIOLET} strokeWidth={2.5} />
          <T x={82} y={134} size={30} weight={800} color={VIOLET}>teacher</T>
          <T x={82} y={170} size={22} weight={500} color={INK}>= a larger model</T>
          <circle cx={350} cy={128} r={22} fill={VIOLET} opacity={0.25} />
          <circle cx={350} cy={128} r={12} fill={VIOLET} />
        </g>
      )}
      {g(S.proposal) > 0.01 && (() => {
        const u = g(S.proposal);
        const x1 = 400, y1 = 145, x2 = LBL_X - 30, y2 = rowY[1];
        const ex = lerp(x1, x2, u), ey = lerp(y1, y2, smooth(u));
        return (
          <g>
            <path d={`M${x1},${y1} Q${x1 + 20},${y2} ${ex},${ey}`} fill="none" stroke={GREEN} strokeWidth={4} />
            {u > 0.9 && <path d={`M${x2 - 14},${y2 - 9} L${x2},${y2} L${x2 - 14},${y2 + 9}`} fill="none" stroke={GREEN} strokeWidth={4} strokeLinejoin="round" />}
          </g>
        );
      })()}
      {g(S.posO) > 0.01 && (() => {
        const p = g(S.posTest);
        const rows = [['A', 'B'], ['B', 'A']];
        return (
          <g opacity={g(S.posO)}>
            {rows.map((r, k) => {
              const u = clamp(p * 2.2 - k * 1.1);
              const y = 240 + k * 62;
              return (
                <g key={k} opacity={clamp(u * 3)}>
                  {r.map((c, m) => (
                    <g key={m}>
                      <rect x={80 + m * 70} y={y - 24} width={58} height={48} rx={10} fill="#0b1220" stroke={m === 0 && u > 0.6 ? VIOLET : '#475569'} strokeWidth={m === 0 && u > 0.6 ? 4 : 2} />
                      <T x={109 + m * 70} y={y + 10} size={28} anchor="middle" weight={800}>{c}</T>
                    </g>
                  ))}
                </g>
              );
            })}
            <T x={80} y={370} size={26} weight={800} color={RED} o={g(S.favors)}>it can favor a position</T>
          </g>
        );
      })()}
      {g(S.audit) > 0.01 && <Tag x={CARD.x + CARD.w - 20} y={CARD.y + 70} anchor="end" text="proposal → audit → target" size={24} color={AMBER} o={g(S.audit)} />}
      {g(S.agree) > 0.01 && (() => {
        const u = g(S.agree);
        const x = 80, y = 438, W2 = 300;
        return (
          <g opacity={clamp(u * 2)}>
            <rect x={x} y={y} width={W2} height={22} rx={11} fill="rgba(148,163,184,0.14)" stroke="#64748b" strokeWidth={1.5} />
            <rect x={x} y={y} width={W2 * 0.8 * u} height={22} rx={11} fill={GREEN} />
            <line x1={x + W2 * 0.8} x2={x + W2 * 0.8} y1={y - 8} y2={y + 30} stroke={INK} strokeWidth={2.5} />
            <T x={x} y={y - 14} size={24} weight={700} color={INK}>over 80% agree with people</T>
            <T x={x + W2} y={y + 52} size={22} anchor="end" weight={600} color={GREY}>· not all</T>
          </g>
        );
      })()}

      {/* ── line 5: decoding beside training */}
      {g(S.bf) > 0.01 && (() => {
        const o = g(S.bf);
        const dec = g(S.dec), trn = g(S.trn), bl = g(S.blocked);
        return (
          <g opacity={o}>
            <line x1={640} x2={640} y1={70} y2={250} stroke="#334155" strokeWidth={2} />
            <T x={600} y={90} size={26} anchor="end" weight={800} color={GREY} o={dec}>decoding:</T>
            <T x={600} y={120} size={22} anchor="end" weight={500} o={dec}>limits which answers are allowed</T>
            <T x={680} y={90} size={26} weight={800} color={BLUE} o={trn}>training:</T>
            <T x={680} y={120} size={22} weight={500} o={trn}>the dials change</T>
            {BF_DIAL_L.map((x, j) => <Dial key={j} cx={x} cy={BF_DIAL_Y} r={36} w={W_END[j]} locked={dec} color={GREY} />)}
            <T x={270} y={250} size={22} anchor="middle" weight={600} color={GREY} o={dec}>dials frozen</T>
            {BF_DIAL_R.map((x, j) => <Dial key={j} cx={x} cy={BF_DIAL_Y} r={36} w={wTrain[j]} />)}
            {CANDS.map((c, k) => <T key={c} x={640} y={BF_Y[k] + 9} size={24} anchor="middle" weight={600}>{c}</T>)}
            <ShareBars shares={endShares} x={BF_L} ys={BF_Y} w={BF_W} h={38} dir={-1} greyRow={2} greyO={bl} />
            <ShareBars shares={softmax(wTrain)} x={BF_R} ys={BF_Y} w={BF_W} h={38} />
            {bl > 0.01 && (
              <g opacity={bl}>
                <Lock cx={BF_L - endShares[2] * BF_W - 24} cy={BF_Y[2] - 2} s={0.9} color={GREY} />
                <T x={BF_L - endShares[2] * BF_W - 48} y={BF_Y[2] + 9} size={24} anchor="end" weight={700} color={GREY}>blocked</T>
              </g>
            )}
          </g>
        );
      })()}

      {/* ── line 6: native app → small model file → browser */}
      {[{ b: MAC, o: g(S.mac), title: 'native app on the Mac' }, { b: WEB, o: g(S.web), title: 'browser' }].map(({ b, o, title }, side) =>
        o > 0.01 ? (
          <g key={title} opacity={o}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={18} fill="#0f1a2e" stroke={INK} strokeOpacity={0.55} strokeWidth={2.5} />
            <T x={b.x + 22} y={b.y + 40} size={28} weight={800}>{title}</T>
            {(side === 0 || pack > 0.99) && [0, 1, 2].map((j) => <Dial key={j} cx={b.x + 95 + j * 130} cy={b.y + 122} r={42} w={W_END[j]} />)}
            <ShareBars shares={endShares} x={b.x + 30} ys={[b.y + 214, b.y + 260, b.y + 306]} w={b.w - 60} h={32} targetRow={TARGET} targetO={1} />
          </g>
        ) : null,
      )}
      {pack > 0.01 && pack < 0.995 && (() => {
        const u = smooth(ramp(pack, 0.2, 1));
        const x = lerp(MAC.x + MAC.w / 2, WEB.x + WEB.w / 2, u);
        const y = MAC.y + 122 - Math.sin(u * Math.PI) * 70 - 10 * smooth(ramp(pack, 0, 0.2));
        const k = smooth(ramp(pack, 0, 0.2)) * (1 - smooth(ramp(pack, 0.9, 1)));
        return (
          <g opacity={k}>
            <rect x={x - 90} y={y - 32} width={180} height={64} rx={12} fill="#13233f" stroke={BLUE} strokeWidth={3} />
            <T x={x} y={y + 9} size={26} anchor="middle" weight={800} color={BLUE_HI}>small model</T>
          </g>
        );
      })()}
      <T x={WEB.x + 22} y={WEB.y + 72} size={22} color={GREY} weight={500} o={g(S.inference)}>inference = scoring choices</T>
      {g(S.same) > 0.01 && (() => {
        const u = g(S.same);
        const y = MAC.y + 260;
        const x1 = MAC.x + 30 + endShares[1] * (MAC.w - 60) + 10, x2 = WEB.x + 30 + endShares[1] * (WEB.w - 60) + 10;
        return (
          <g>
            <line x1={x1} x2={lerp(x1, WEB.x - 10, u)} y1={y} y2={y} stroke={GREEN} strokeWidth={3} strokeDasharray="10 7" />
            <line x1={WEB.x - 10} x2={lerp(WEB.x - 10, x2, clamp(u * 2 - 1))} y1={y} y2={y} stroke={GREEN} strokeWidth={3} strokeDasharray="10 7" opacity={u > 0.5 ? 1 : 0} />
            <T x={640} y={y - 66} size={24} anchor="middle" weight={800} color={GREEN} o={u}>same top choice?</T>
            <T x={640} y={y - 36} size={22} anchor="middle" weight={500} color={INK} o={u}>focus Display name</T>
            <Check x={640} y={y + 40} r={18} draw={g(S.tick)} o={g(S.tick)} />
            <T x={640} y={y + 120} size={24} anchor="middle" weight={600} color={GREY} o={g(S.tick)}>a check to run, not a result</T>
          </g>
        );
      })()}

      {/* ── line 7: a big model inside Chrome, struck; one small ranker, one task */}
      {g(S.qwen) > 0.01 && (() => {
        const o = g(S.qwen);
        const sm = g(S.small);
        return (
          <g>
            <g opacity={o * lerp(0.75, 0.4, sm)}>
              <rect x={70} y={80} width={560} height={380} rx={22} fill="#1a1630" stroke={VIOLET} strokeWidth={2.5} strokeDasharray="12 8" />
              {Array.from({ length: 48 }, (_, k) => (
                <circle key={k} cx={130 + (k % 8) * 62} cy={210 + Math.floor(k / 8) * 40} r={9} fill={VIOLET} opacity={0.35 + 0.25 * Math.sin(t * 1.5 + k)} />
              ))}
              <T x={94} y={128} size={28} weight={800} color={VIOLET}>big model like Qwen,</T>
              <T x={94} y={162} size={24} weight={600} color={INK}>trained inside Chrome</T>
            </g>
            {g(S.strike) > 0.01 && (
              <g opacity={o}>
                <line x1={80} y1={450} x2={lerp(80, 620, g(S.strike))} y2={lerp(450, 90, g(S.strike))} stroke={GREY} strokeWidth={8} strokeLinecap="round" />
                <T x={350} y={500} size={28} anchor="middle" weight={800} color={GREY} o={g(S.strike)}>not needed first</T>
              </g>
            )}
          </g>
        );
      })()}
      {g(S.small) > 0.01 && (() => {
        const u = g(S.small);
        const k = lerp(0.6, 1, smooth(u));
        const bx = 700, by = 110, bw = 480, bh = 300;
        return (
          <g opacity={clamp(u * 2)} transform={`translate(${bx + bw / 2} ${by + bh / 2}) scale(${k}) translate(${-(bx + bw / 2)} ${-(by + bh / 2)})`}>
            <rect x={bx - 10} y={by - 10} width={bw + 20} height={bh + 20} rx={28} fill="none" stroke={GREEN} strokeWidth={8} opacity={0.18 + 0.08 * Math.sin(t * 2)} />
            <rect x={bx} y={by} width={bw} height={bh} rx={22} fill={`url(#${ID}-blue)`} stroke={BLUE} strokeWidth={3} />
            <T x={bx + 26} y={by + 46} size={30} weight={800} color={BLUE}>linear ranker</T>
            {[0, 1, 2].map((j) => <Dial key={j} cx={bx + 110 + j * 130} cy={by + 160} r={48} w={W_END[j]} />)}
            <Check x={bx + bw - 50} y={by + 40} r={20} draw={g(S.win)} o={g(S.win)} />
            <T x={bx + bw / 2} y={by + 262} size={26} anchor="middle" weight={700} color={GREEN} o={g(S.win)}>one small model, one ranking task</T>
          </g>
        );
      })()}
      <T x={1180} y={500} size={22} anchor="end" weight={500} color={GREY} o={g(S.qwen) * (1 - g(S.win))}>Qwen = a large language model</T>
    </Camera>
  );
}
export const vizScene = () => scene;
