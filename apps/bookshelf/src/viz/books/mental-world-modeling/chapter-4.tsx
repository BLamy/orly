// Model the Mind, chapter 4: one bar chart that rebuilds itself from the paper's results — 448 records as 448
// tiles, the ladder of seven setups, the ablations falling, gold caps on the best run, and the human line above.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { DIM, GOLD, Label, Mug, RIGHT, SOFT, WRONG, bump, clamp01, lerp, mix, stag, MIND, WORLD } from './cast';

const voice = voiceTrack(recording);
const ID = 'mental-world-modeling-4';

// ── the chart's own space ──────────────────────────────────────────────────
const BASE = 470;
const PX = 3.6; // pixels per F1 point, from zero
const yOf = (v: number) => BASE - v * PX;

// 448 records = 320 text + 100 image + 28 sounding video, one tile each (8 rows, filled column by column)
const ROWS = 8;
const COLS = 56;
const PITCH = 19;
const TX = 108;
const TY = 236;
const TILES = Array.from({ length: 448 }, (_, i) => ({
  x: TX + Math.floor(i / ROWS) * PITCH,
  y: TY + (i % ROWS) * PITCH,
  kind: i < 320 ? 0 : i < 420 ? 1 : 2,
  col: Math.floor(i / ROWS),
}));
const TILE_COL = ['#dfe7f2', '#7f93b2', '#c084fc'];

// Table 4, average F1 of 8 models
const LADDER = [31.3, 63.3, 74.6, 77.9, 80.3, 82.6, 87.9];
const LX = (i: number) => 115 + i * 150;
const LW = 110;
// what each middle step of Table 4 adds (S2 to S5)
const STEP_NAMES: Record<number, string> = { 2: '+ reasoning', 3: '+ 6 votes', 4: '+ state notes', 5: '+ structured' };

type Bar = { x: number; w: number; v: number; o: number };
const FULL_AT: Bar = { x: 175, w: 150, v: 87.9, o: 1 };
const ABL = [
  { name: '− mental', v: 75.8, x: 405 },
  { name: '− physical', v: 71.4, x: 635 },
  { name: 'decoupled', v: 81.5, x: 865 },
];
const BEST = 90.7;
// Gold answers only. The paper's +0.7 for skipping action decomposition is a different test, so it is not a cap here.
const CAPS = [
  { name: 'observation', d: 1.7 },
  { name: 'state', d: 2.8 },
  { name: 'transition', d: 3.5 },
];
const HUMAN = 98.5;
const ZOOM: CameraState = { x: 640, y: 196, k: 2.4 };
const SHRUNK: CameraState = { x: 820, y: 300, k: 0.72 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  const tiles = tl.channel('tiles', 0);
  const seg = tl.channel('seg', 0);
  const eq = tl.channel('eq', 0);
  const collapse = tl.channel('collapse', 0);
  const n448 = tl.channel('n448', 1);
  const small448 = tl.channel('small448', 0);
  const models = tl.channel('models', 0);
  const axis = tl.channel('axis', 0);
  const lad = LADDER.map((v, i) => tl.channel<Bar>(`lad${i}`, { x: LX(i), w: LW, v: 0, o: 1 }));
  const stepTag = tl.channel('stepTag', 0);
  const stepNames = tl.channel('stepNames', 0);
  const name0 = tl.channel('name0', 0);
  const name6 = tl.channel('name6', 0);
  const name1 = tl.channel('name1', 0);
  const nums = tl.channel('nums', 0);
  const big1 = tl.channel('big1', 0);
  const big6 = tl.channel('big6', 0);
  const f1 = tl.channel('f1', 0);
  const dimMid = tl.channel('dimMid', 0);
  const abl = ABL.map((a, i) => tl.channel<Bar>(`abl${i}`, { x: FULL_AT.x, w: FULL_AT.w, v: 0, o: 0 }));
  const ablName = ABL.map((_, i) => tl.channel(`ablName${i}`, 0));
  const ablVal = ABL.map((_, i) => tl.channel(`ablVal${i}`, 0));
  const ablDrop = ABL.map((_, i) => tl.channel(`ablDrop${i}`, 0));
  const fullName = tl.channel('fullName', 0);
  const chanTag = tl.channel('chanTag', 0);
  const biggerTag = tl.channel('biggerTag', 0);
  const icon = tl.channel('icon', 0);
  const relink = tl.channel('relink', 0);
  const best = tl.channel<Bar>('best', { x: 440, w: 400, v: 0, o: 1 });
  const bestName = tl.channel('bestName', 0);
  const goldTag = tl.channel('goldTag', 0);
  const tokens = tl.channel('tokens', 0);
  const capsOp = tl.channel('capsOp', 1);
  const capGlow = tl.channel('capGlow', 0);
  const big35 = tl.channel('big35', 0);
  const avgName = tl.channel('avgName', 0);
  const big907 = tl.channel('big907', 0);
  const human = tl.channel('human', 0);
  const humanLbl = tl.channel('humanLbl', 0);
  const gap = tl.channel('gap', 0);
  const stepTag2 = tl.channel('stepTag2', 0);
  const card = tl.channel('card', 0);
  const crack = tl.channel('crack', 0);
  const outlines = tl.channel('outlines', 0);
  const stamp = tl.channel('stamp', 0);

  // line 0: 448 decisions, split by medium
  tl.tween(tiles, 1, { at: voice.on(0, 'four') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(seg, 1, { at: voice.on(0, 'text') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(seg, 2, { at: voice.on(0, 'images') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(seg, 3, { at: voice.on(0, 'sounding') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(eq, 1, { at: voice.on(0, 'video') + 0.2, dur: 0.5, ease: ease.enter });

  // line 1: eight models, a ladder of setups
  tl.tween(models, 1, { at: voice.on(1, 'eight'), dur: 0.6, ease: ease.linear });
  const tScores = voice.on(1, 'scores');
  tl.tween(n448, 0, { at: tScores - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(eq, 0, { at: tScores - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(small448, 1, { at: tScores, dur: 0.4, ease: ease.enter });
  tl.tween(collapse, 1, { at: tScores, dur: 0.9, ease: ease.move });
  tl.tween(axis, 1, { at: tScores + 0.5, dur: 0.5, ease: ease.enter });
  const tLad = voice.on(1, 'ladder');
  LADDER.forEach((v, i) => tl.tween(lad[i], { x: LX(i), w: LW, v, o: 1 }, { at: tLad + i * 0.14, dur: 0.8, ease: ease.move }));
  tl.tween(stepTag, 1, { at: voice.on(1, 'setups'), dur: 0.5, ease: ease.enter });
  tl.tween(stepNames, 1, { at: voice.on(1, 'setups') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(name0, 1, { at: voice.on(1, 'guessing'), dur: 0.5, ease: ease.enter });
  tl.tween(name6, 1, { at: voice.on(1, 'full'), dur: 0.5, ease: ease.enter });
  tl.tween(small448, 0, { at: voice.end(1) + 0.3, dur: 0.4, ease: ease.move });

  // line 2: 63.3 for direct answering, 87.9 for full Mentis
  tl.tween(stepTag, 0, { at: voice.at(2) - 0.4, dur: 0.35, ease: ease.move });
  tl.tween(nums, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(f1, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(name1, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(big1, 1, { at: voice.on(2, 'sixty') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(big6, 1, { at: voice.on(2, 'eighty') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(dimMid, 1, { at: voice.on(2, 'full'), dur: 0.6, ease: ease.move });

  // line 3: remove the mental channel: 87.9 → 75.8
  const tRem = voice.at(3);
  tl.tween(f1, 0, { at: tRem - 0.3, dur: 0.3, ease: ease.move });
  [0, 1, 2, 3, 4, 5].forEach((i) =>
    tl.tween(lad[i], { x: LX(i) - 260, w: LW, v: LADDER[i], o: 0 }, { at: tRem + i * 0.04, dur: 0.8, ease: ease.move }),
  );
  tl.tween(big1, 0, { at: tRem, dur: 0.3, ease: ease.move });
  tl.tween(name0, 0, { at: tRem, dur: 0.3, ease: ease.move });
  tl.tween(name1, 0, { at: tRem, dur: 0.3, ease: ease.move });
  tl.tween(nums, 0, { at: tRem, dur: 0.3, ease: ease.move });
  tl.tween(name6, 0, { at: tRem, dur: 0.3, ease: ease.move });
  tl.tween(stepNames, 0, { at: tRem, dur: 0.3, ease: ease.move });
  tl.tween(lad[6], FULL_AT, { at: tRem + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fullName, 1, { at: tRem + 0.8, dur: 0.4, ease: ease.enter });
  const dropAt = (i: number, tCopy: number, tFall: number, tDrop: number, tVal: number) => {
    tl.set(abl[i], { x: FULL_AT.x, w: FULL_AT.w, v: 87.9, o: 0 }, tCopy - 0.01);
    tl.tween(abl[i], { x: ABL[i].x, w: FULL_AT.w, v: 87.9, o: 1 }, { at: tCopy, dur: 0.9, ease: ease.move });
    tl.tween(ablName[i], 1, { at: tCopy + 0.5, dur: 0.4, ease: ease.enter });
    tl.tween(abl[i], { x: ABL[i].x, w: FULL_AT.w, v: ABL[i].v, o: 1 }, { at: tFall, dur: 0.9, ease: ease.move });
    tl.tween(ablDrop[i], 1, { at: tDrop, dur: 0.5, ease: ease.enter });
    tl.tween(ablVal[i], 1, { at: tVal, dur: 0.5, ease: ease.enter });
  };
  dropAt(0, voice.on(3, 'Remove'), voice.on(3, 'falls'), voice.on(3, 'twelve'), voice.on(3, 'seventy') - 0.05);
  tl.tween(chanTag, 1, { at: voice.on(3, 'channel'), dur: 0.5, ease: ease.enter });

  // line 4: remove the physical channel: farther, to 71.4
  tl.tween(chanTag, 0, { at: voice.at(4) - 0.3, dur: 0.3, ease: ease.move });
  dropAt(1, voice.on(4, 'Remove'), voice.on(4, 'falls'), voice.on(4, 'farther'), voice.on(4, 'seventy') - 0.05);
  tl.tween(biggerTag, 1, { at: voice.on(4, 'farther'), dur: 0.5, ease: ease.enter });

  // line 5: decoupled transitions: 81.5; the coupling does work
  tl.tween(biggerTag, 0, { at: voice.at(5) + 1.0, dur: 0.3, ease: ease.move });
  dropAt(2, voice.on(5, 'Predict'), voice.on(5, 'drops'), voice.on(5, 'drops') + 0.6, voice.on(5, 'eighty') - 0.05);
  tl.tween(icon, 1, { at: voice.on(5, 'independently'), dur: 0.5, ease: ease.enter });
  tl.tween(relink, 1, { at: voice.on(5, 'coupling'), dur: 0.7, ease: ease.move });

  // line 6: the oracle: give one stage the right answer; transitions gain most
  const tFind = voice.at(6);
  [0, 1, 2].forEach((i) => {
    tl.tween(abl[i], { x: ABL[i].x, w: FULL_AT.w, v: 0, o: 0 }, { at: tFind + i * 0.06, dur: 0.6, ease: ease.move });
    tl.tween(ablName[i], 0, { at: tFind, dur: 0.3, ease: ease.move });
    tl.tween(ablVal[i], 0, { at: tFind, dur: 0.3, ease: ease.move });
    tl.tween(ablDrop[i], 0, { at: tFind, dur: 0.3, ease: ease.move });
  });
  tl.tween(icon, 0, { at: tFind, dur: 0.3, ease: ease.move });
  tl.tween(models, 0, { at: tFind, dur: 0.3, ease: ease.move });
  tl.tween(fullName, 0, { at: tFind, dur: 0.3, ease: ease.move });
  tl.tween(big6, 0, { at: tFind, dur: 0.3, ease: ease.move });
  tl.tween(lad[6], { ...FULL_AT, v: 0, o: 0 }, { at: tFind, dur: 0.6, ease: ease.move });
  tl.tween(best, { x: 440, w: 400, v: BEST, o: 1 }, { at: tFind + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(bestName, 1, { at: tFind + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(cam, ZOOM, { at: voice.on(6, 'paper'), dur: 1.2, ease: ease.move });
  tl.tween(goldTag, 1, { at: voice.on(6, 'gives'), dur: 0.5, ease: ease.enter });
  tl.tween(tokens, 1, { at: voice.on(6, 'one'), dur: 1.6, ease: ease.linear });
  tl.tween(capGlow, 1, { at: voice.on(6, 'Correct'), dur: 0.6, ease: ease.enter });
  tl.tween(big35, 1, { at: voice.on(6, 'three') - 0.05, dur: 0.5, ease: ease.pop });

  // line 7: best single run 90.7 beside the average 87.9; humans 98.5
  const tStrong = voice.at(7);
  tl.tween(goldTag, 0, { at: tStrong - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(capsOp, 0, { at: tStrong - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(big35, 0, { at: tStrong - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: tStrong, dur: 1.2, ease: ease.move });
  tl.tween(best, { x: 480, w: 260, v: BEST, o: 1 }, { at: tStrong, dur: 1.2, ease: ease.move });
  tl.set(lad[6], { x: 800, w: 130, v: 0, o: 1 }, tStrong + 0.2);
  tl.tween(lad[6], { x: 800, w: 130, v: 87.9, o: 1 }, { at: tStrong + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(avgName, 1, { at: tStrong + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(big907, 1, { at: voice.on(7, 'ninety') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(human, 1, { at: voice.on(7, 'human'), dur: 0.9, ease: ease.move });
  tl.tween(humanLbl, 1, { at: voice.on(7, 'ninety#2') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.end(7) - 0.2, dur: 0.6, ease: ease.enter });

  // line 8: a one-step baseline; right answer on a wrong state; the tests aren't released
  tl.tween(cam, SHRUNK, { at: voice.on(8, 'one-step'), dur: 1.2, ease: ease.move });
  tl.tween(stepTag2, 1, { at: voice.on(8, 'one-step'), dur: 0.5, ease: ease.enter });
  tl.tween(stepTag2, 0, { at: voice.on(8, 'right') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(8, 'right'), dur: 0.7, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(8, 'wrong'), dur: 0.7, ease: ease.draw });
  tl.tween(gap, 0, { at: voice.on(8, 'leaves') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(outlines, 1, { at: voice.on(8, 'leaves'), dur: 0.7, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(8, 'gold'), dur: 0.45, ease: ease.pop });

  return {
    tl, life, cam, tiles, seg, eq, collapse, n448, small448, models, axis, lad, stepTag, stepNames, name0, name6, name1, nums, big1,
    big6, f1, dimMid, abl, ablName, ablVal, ablDrop, fullName, chanTag, biggerTag, icon, relink, best, bestName, goldTag,
    tokens, capsOp, capGlow, big35, avgName, big907, human, humanLbl, gap, stepTag2, card, crack, outlines, stamp,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────

function BarShape({ b, uid, color = 'light', glow = 0 }: { b: Bar; uid: string; color?: 'light' | 'dim'; glow?: number }) {
  if (b.o <= 0.004 || b.v <= 0.01) return null;
  const top = yOf(b.v);
  const h = BASE - top;
  return (
    <g opacity={b.o}>
      {glow > 0 && <rect x={b.x - 8} y={top - 8} width={b.w + 16} height={h + 8} rx={10} fill="#ffffff" fillOpacity={0.08 * glow} />}
      <rect x={b.x} y={top} width={b.w} height={h} rx={6} fill={`url(#${uid}-bar-${color})`} />
      <rect x={b.x} y={top} width={b.w} height={Math.min(6, h)} rx={3} fill="#ffffff" fillOpacity={0.6} />
      <rect x={b.x + b.w - 10} y={top + 4} width={10} height={Math.max(0, h - 4)} fill="#000" fillOpacity={0.18} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const cam = s.get(scene.cam);
  const P = (x: number, y: number) => ({ x: 640 + (x - cam.x) * cam.k, y: 360 + (y - cam.y) * cam.k });
  const tiles = s.get(scene.tiles);
  const seg = s.get(scene.seg);
  const collapse = s.get(scene.collapse);
  const axis = s.get(scene.axis);
  const nums = s.get(scene.nums);
  const dimMid = s.get(scene.dimMid);
  const best = { ...s.get(scene.best) };
  const capsOp = s.get(scene.capsOp);
  const tokens = s.get(scene.tokens);
  const capGlow = s.get(scene.capGlow);
  const human = s.get(scene.human);
  const card = s.get(scene.card);
  const crack = s.get(scene.crack);
  const outlines = s.get(scene.outlines);
  const relink = s.get(scene.relink);
  const lads = scene.lad.map((c) => ({ ...s.get(c) }));
  const abls = scene.abl.map((c) => ({ ...s.get(c) }));
  const shown = Math.round(tiles * 448);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-bar-light`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f1f5fb" />
          <stop offset="1" stopColor="#a9b8cf" />
        </linearGradient>
        <linearGradient id={`${ID}-bar-dim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6b7a92" />
          <stop offset="1" stopColor="#47546a" />
        </linearGradient>
      </defs>

      <Camera {...cam}>
        {/* 448 tiles, one per record; they fall into the axis */}
        {tiles > 0 && collapse < 1 &&
          TILES.map((t, i) => {
            const a = clamp01(stag(tiles, t.col, COLS, 6));
            if (a <= 0) return null;
            const k = seg >= t.kind + 1 ? 1 : clamp01(seg - t.kind);
            const lit = seg >= 3 ? 1 : k;
            const col = lit > 0 ? mix('#4a5568', TILE_COL[t.kind], lit) : '#93a3bb';
            const c = clamp01(collapse * 1.3 - (t.col / COLS) * 0.3);
            const y = lerp(t.y, BASE - 2, ease.move(c));
            const sz = lerp(15, 4, c) * (0.6 + 0.4 * ease.pop(a));
            return <rect key={i} x={t.x + (15 - sz) / 2} y={y} width={sz} height={c > 0.9 ? 2 : sz} rx={2} fill={col} opacity={clamp01(a * 2)} />;
          })}

        {/* the axis, from zero */}
        {axis > 0 && <line x1={90} y1={BASE} x2={90 + 1100 * axis} y2={BASE} stroke={DIM} strokeWidth={2.5} strokeOpacity={0.8} />}

        {/* the ladder, then the full bar */}
        {lads.map((b, i) => (
          <BarShape key={i} b={b} uid={ID} color={dimMid > 0.5 && i !== 1 && i !== 6 ? 'dim' : 'light'} glow={(i === 1 ? s.get(scene.big1) : i === 6 ? s.get(scene.big6) : 0) * (1 - dimMid * 0.3)} />
        ))}

        {/* the ablations: a copy of the full bar that falls, the lost part left as a red outline */}
        {abls.map((b, i) => {
          const d = s.get(scene.ablDrop[i]);
          return (
            <g key={i}>
              <BarShape b={b} uid={ID} />
              {b.o > 0.004 && b.v < 87.85 && (
                <rect x={b.x} y={yOf(87.9)} width={b.w} height={(87.9 - b.v) * PX} rx={4} fill={WRONG} fillOpacity={0.14 + 0.12 * d * (i === 2 ? 1 + bump(relink) : 1)} stroke={WRONG} strokeWidth={2.5} strokeDasharray="7 5" opacity={b.o} />
              )}
            </g>
          );
        })}

        {/* the best single run, with four gold caps side by side (each one stage given the right answer) */}
        <BarShape b={best} uid={ID} />
        {best.o > 0.004 && best.v > 1 && capsOp > 0.004 &&
          CAPS.map((c, i) => {
            const q = clamp01(stag(tokens, i, CAPS.length, 0.6) * 1.6);
            const w = best.w / CAPS.length;
            const x = best.x + i * w;
            const top = yOf(best.v);
            const h = c.d * PX * ease.move(clamp01((q - 0.5) * 2));
            const tokenY = lerp(top - 70, top - 6, ease.move(clamp01(q * 2)));
            const glow = i === 2 ? capGlow : 0;
            return (
              <g key={c.name} opacity={capsOp}>
                {h > 0 && <rect x={x + 4} y={top - h} width={w - 8} height={h} fill={GOLD} />}
                {glow > 0 && <rect x={x} y={top - h - 6} width={w} height={h + 12} fill={GOLD} fillOpacity={0.25 * glow} />}
                {q > 0 && q < 1 && <circle cx={x + w / 2} cy={tokenY} r={7} fill={GOLD} opacity={1 - clamp01((q - 0.5) * 2)} />}
                {i > 0 && <line x1={x} y1={top} x2={x} y2={top + 30} stroke="#5a6a84" strokeWidth={1} />}
              </g>
            );
          })}

        {/* the human reference */}
        {human > 0 && (
          <line x1={120} y1={yOf(HUMAN * ease.move(human))} x2={1150} y2={yOf(HUMAN * ease.move(human))} stroke={RIGHT} strokeWidth={3.5} strokeDasharray="14 9" opacity={clamp01(human * 3)} />
        )}

        {/* the tests that are not in the release: outlines of the ablation and oracle bars */}
        {outlines > 0 &&
          [75.8, 71.4, 81.5, 94.2].map((v, i) => (
            <rect key={i} x={170 + i * 72} y={yOf(v)} width={52} height={v * PX} rx={4} fill="none" stroke={i === 3 ? GOLD : SOFT} strokeOpacity={0.75} strokeWidth={2.5} strokeDasharray="8 6" opacity={outlines} />
          ))}
      </Camera>

      {/* ── words, at stage size, placed through the camera ── */}
      {/* line 0 */}
      {(() => {
        const n = s.get(scene.n448);
        const e = s.get(scene.eq);
        const segLbl = (k: number) => clamp01(seg - k) * (1 - collapse);
        const a = P(TX, TY - 30);
        return (
          <g>
            {tiles > 0 && n > 0.004 && <Label x={a.x} y={a.y} text={String(shown)} size={112} color={SOFT} anchor="start" weight={800} opacity={n} />}
            <Label x={a.x + 240} y={a.y - 8} text="= 320 + 100 + 28" size={48} color={DIM} anchor="start" weight={700} opacity={e} />
            <Label x={P(TX + 20 * PITCH, 0).x} y={P(0, TY + ROWS * PITCH + 44).y} text="text 320" size={32} color={TILE_COL[0]} weight={700} opacity={segLbl(0)} />
            <Label x={P(TX + 46.25 * PITCH, 0).x} y={P(0, TY + ROWS * PITCH + 44).y} text="image 100" size={30} color="#a9b8d0" weight={700} opacity={segLbl(1)} />
            <Label x={P(TX + 56 * PITCH, 0).x} y={P(0, TY + ROWS * PITCH + 84).y} text="sounding video 28" size={30} color={TILE_COL[2]} weight={700} anchor="end" opacity={segLbl(2)} />
            <Label x={1236} y={66} text="448 decisions" size={28} color={SOFT} anchor="end" weight={700} opacity={s.get(scene.small448)} />
          </g>
        );
      })()}

      {/* the eight models */}
      {s.get(scene.models) > 0.004 && (
        <g opacity={s.get(scene.models)}>
          {Array.from({ length: 8 }, (_, i) => {
            const u = clamp01(s.get(scene.models) * 8 - i);
            return <circle key={i} cx={64 + i * 30} cy={58} r={10 * ease.pop(u)} fill={i % 2 ? '#a9b8cf' : '#dfe7f2'} />;
          })}
          <Label x={300} y={67} text="average of 8 models" size={26} color={SOFT} anchor="start" weight={700} />
        </g>
      )}

      {/* ladder names and numbers */}
      <Label x={P(LX(3) + LW / 2, 0).x} y={P(0, yOf(80.3) - 46).y} text="each step adds one more help" size={28} color={SOFT} weight={700} opacity={s.get(scene.stepTag)} />
      <Label x={P(LX(0) + LW / 2 - 12, 0).x} y={P(0, BASE + 32).y} text="guessing," size={24} color={DIM} weight={700} opacity={s.get(scene.name0)} />
      <Label x={P(LX(0) + LW / 2 - 12, 0).x} y={P(0, BASE + 58).y} text="no story" size={24} color={DIM} weight={700} opacity={s.get(scene.name0)} />
      <Label x={P(LX(1) + LW / 2, 0).x} y={P(0, BASE + 32).y} text="direct" size={24} color={SOFT} weight={700} opacity={s.get(scene.name1)} />
      <Label x={P(LX(1) + LW / 2, 0).x} y={P(0, BASE + 58).y} text="answer" size={24} color={SOFT} weight={700} opacity={s.get(scene.name1)} />
      {Object.entries(STEP_NAMES).map(([k, t]) => {
        const i = Number(k);
        return <Label key={k} x={P(LX(i) + LW / 2, 0).x} y={P(0, BASE + 32).y} text={t} size={22} color={DIM} weight={700} opacity={s.get(scene.stepNames) * lads[i].o} />;
      })}
      <Label x={P(LX(6) + LW / 2, 0).x} y={P(0, BASE + 32).y} text="full Mentis" size={24} color={SOFT} weight={700} opacity={s.get(scene.name6)} />
      {nums > 0.004 &&
        LADDER.map((v, i) => {
          if (i === 1 || i === 6) return null;
          const p = P(LX(i) + LW / 2, yOf(v) - 12);
          return <Label key={i} x={p.x} y={p.y} text={v.toFixed(1)} size={24} color={DIM} weight={700} opacity={nums * lads[i].o} />;
        })}
      <Label x={P(LX(1) + LW / 2, 0).x} y={P(0, yOf(63.3) - 18).y} text="63.3" size={72} color={SOFT} weight={800} opacity={s.get(scene.big1)} />
      {(() => {
        const b = lads[6];
        const u = s.get(scene.fullName);
        const p = P(b.x + b.w / 2, yOf(87.9) - 18);
        const q = P(b.x + b.w / 2, yOf(87.9) + 46);
        return (
          <g>
            <Label x={p.x} y={p.y} text="87.9" size={72} color={SOFT} weight={800} opacity={s.get(scene.big6) * (1 - u)} />
            <Label x={q.x} y={q.y} text="87.9" size={40} color="#0b0f18" weight={800} opacity={u * b.o} />
            <Label x={P(b.x + b.w / 2, 0).x} y={P(0, BASE + 34).y} text="full" size={28} color={SOFT} weight={700} opacity={u * b.o} />
          </g>
        );
      })()}
      <Label x={1236} y={66} text="F1 = score for picking the right action" size={26} color={DIM} anchor="end" weight={700} opacity={s.get(scene.f1)} />

      {/* ablation names, values, drops and sums */}
      {ABL.map((a, i) => {
        const b = abls[i];
        if (b.o <= 0.004) return null;
        const c = P(b.x + b.w / 2, 0);
        const drop = s.get(scene.ablDrop[i]);
        const val = s.get(scene.ablVal[i]);
        const dv = (87.9 - a.v).toFixed(1);
        const dropY = i === 2 ? yOf(87.9) - 12 : (yOf(87.9) + yOf(a.v)) / 2 + 10;
        return (
          <g key={a.name}>
            <Label x={c.x} y={P(0, BASE + 34).y} text={a.name} size={28} color={SOFT} weight={700} opacity={s.get(scene.ablName[i])} />
            <Label x={c.x} y={P(0, yOf(b.v) + 46).y} text={a.v.toFixed(1)} size={40} color="#0b0f18" weight={800} opacity={val} />
            <Label x={c.x} y={P(0, dropY).y} text={`−${dv}`} size={28} color={WRONG} weight={800} opacity={drop} />
            <Label x={c.x} y={P(0, yOf(87.9) - (i === 2 ? 52 : 18)).y} text={`87.9 − ${a.v.toFixed(1)} = ${dv}`} size={22} color={DIM} weight={700} opacity={drop} />
          </g>
        );
      })}
      <Label x={1236} y={66} text="channel = one of the state's two parts" size={28} color={SOFT} weight={700} anchor="end" opacity={s.get(scene.chanTag)} />
      <Label x={1236} y={66} text="bigger drop than mental" size={28} color={WRONG} weight={700} anchor="end" opacity={s.get(scene.biggerTag)} />

      {/* the decoupled icon: physical and mental blocks, unlinked, then linked again */}
      {s.get(scene.icon) > 0.004 && (
        <g opacity={s.get(scene.icon)} transform="translate(1132 250)">
          <rect x={-34} y={-58} width={68} height={40} rx={8} fill="#0b3644" stroke={WORLD} strokeWidth={3} />
          <rect x={-34} y={18} width={68} height={40} rx={8} fill="#3a2c0a" stroke={MIND} strokeWidth={3} />
          <line x1={0} y1={-18} x2={0} y2={lerp(-6, 18, relink)} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={18} x2={0} y2={lerp(6, 18, relink)} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          {relink < 0.5 && <path d="M -9 -4 L 9 4" stroke={WRONG} strokeWidth={3.5} strokeLinecap="round" opacity={1 - relink * 2} />}
          <Label x={0} y={100} text="each predicted alone" size={22} color={SOFT} weight={700} opacity={1 - relink} />
          <Label x={0} y={100} text="coupled: +6.4" size={24} color={RIGHT} weight={700} opacity={relink} />
        </g>
      )}

      {/* the best run and its caps */}
      {(() => {
        const top = P(best.x + best.w / 2, yOf(best.v));
        const zoomed = clamp01((cam.k - 1) / 1.4);
        return (
          <g>
            <Label x={top.x} y={P(0, yOf(best.v) + 120).y} text="best single run (one model)" size={28} color="#0b0f18" weight={800} opacity={s.get(scene.bestName) * capsOp} />
            {capsOp > 0.004 &&
              CAPS.map((c, i) => {
                const w = best.w / CAPS.length;
                const cx = P(best.x + i * w + w / 2, 0).x;
                const q = clamp01(stag(tokens, i, CAPS.length, 0.6) * 1.6);
                const capTop = P(0, yOf(best.v) - c.d * PX).y;
                return (
                  <g key={c.name} opacity={capsOp * zoomed}>
                    <Label x={cx} y={P(0, yOf(best.v) + 26).y} text={c.name} size={26} color="#0b0f18" weight={800} opacity={clamp01(q * 3)} />
                    {!(i === 2 && s.get(scene.big35) > 0.5) && <Label x={cx} y={capTop - 14} text={`+${c.d}`} size={32} color={GOLD} weight={800} opacity={clamp01((q - 0.5) * 3)} />}
                  </g>
                );
              })}
            <Label x={P(best.x + best.w * (5 / 6), 0).x} y={P(0, yOf(best.v) - 3.5 * PX).y - 16} text="+3.5" size={84} color={GOLD} weight={800} opacity={s.get(scene.big35) * capsOp} />
            <Label x={640} y={66} text="gold = the right answer" size={30} color={GOLD} weight={800} opacity={s.get(scene.goldTag)} />
          </g>
        );
      })()}

      {/* line 7: 90.7 beside 87.9, and the human line */}
      {(() => {
        const bTop = P(best.x + best.w / 2, yOf(best.v));
        const avg = lads[6];
        const an = s.get(scene.avgName);
        const sz = Math.max(0.55, cam.k);
        const hum = P(1150, yOf(HUMAN));
        const gapX = P(best.x - 14, 0).x;
        return (
          <g>
            <Label x={bTop.x} y={bTop.y + 70 * sz} text="90.7" size={64 * sz} color="#0b0f18" weight={800} opacity={s.get(scene.big907)} />
            <Label x={bTop.x} y={P(0, BASE + 34).y} text="best single run" size={cam.k < 0.9 ? 22 : 26} color={SOFT} weight={700} opacity={s.get(scene.big907)} />
            <Label x={P(avg.x + avg.w / 2, 0).x} y={P(0, yOf(87.9) + 40).y} text="87.9" size={Math.max(22, 34 * sz)} color="#0b0f18" weight={800} opacity={an} />
            <Label x={P(avg.x + avg.w / 2, 0).x} y={P(0, BASE + 34).y} text="average of 8" size={cam.k < 0.9 ? 22 : 26} color={SOFT} weight={700} opacity={an} />
            <Label x={hum.x} y={hum.y - 14} text="human 98.5" size={32} color={RIGHT} anchor="end" weight={800} opacity={s.get(scene.humanLbl)} />
            {s.get(scene.gap) > 0.004 && (
              <g opacity={s.get(scene.gap)}>
                <path d={`M ${gapX} ${P(0, yOf(HUMAN)).y + 3} h -8 V ${P(0, yOf(BEST)).y} h 8`} fill="none" stroke={SOFT} strokeWidth={2.5} />
                <Label x={gapX - 18} y={P(0, yOf(BEST)).y + 30} text="98.5 − 90.7 = 7.8" size={26} color={SOFT} anchor="end" weight={700} />
              </g>
            )}
          </g>
        );
      })()}

      {/* line 8 */}
      {s.get(scene.stepTag2) > 0.004 && (
        <g opacity={s.get(scene.stepTag2)}>
          <path d="M 60 70 H 196 L 196 52 L 236 84 L 196 116 L 196 98 H 60 Z" fill="#1d2536" stroke={SOFT} strokeWidth={2.5} />
          <Label x={128} y={93} text="1 step" size={24} color={SOFT} weight={800} />
          <Label x={256} y={94} text="prompted, not trained" size={28} color={SOFT} anchor="start" weight={700} />
        </g>
      )}
      {card > 0.004 && (
        <g opacity={clamp01(card * 2)} transform={`translate(${1075 + (1 - card) * 80} 0)`}>
          {/* the block of state is chapter 1's room as the model holds it: the mug really sits in the cabinet,
              but the model's physical state still has it on the desk. The crack runs down the block's right edge. */}
          <rect x={-150} y={330} width={300} height={130} rx={10} fill="#1f2838" stroke="#8592aa" strokeWidth={2.5} />
          <rect x={-150} y={330} width={300} height={14} rx={7} fill="#ffffff" fillOpacity={0.08} />
          <line x1={-138} y1={440} x2={138} y2={440} stroke="#4d5d76" strokeWidth={2} />
          {/* desk */}
          <rect x={-128} y={396} width={92} height={9} fill="#c0935f" />
          <rect x={-122} y={405} width={6} height={35} fill="#6e4f33" />
          <rect x={-50} y={405} width={6} height={35} fill="#6e4f33" />
          {/* cabinet, open at the front so the real mug shows */}
          <rect x={34} y={352} width={86} height={88} fill="#6e4f35" />
          <rect x={40} y={358} width={74} height={76} fill="#1a120c" />
          <line x1={40} y1={398} x2={114} y2={398} stroke="#5a4330" strokeWidth={3} />
          <Mug x={77} y={396} s={0.8} />
          {/* what the model's state says: a teal ghost of the mug on the desk */}
          <Mug x={-82} y={396} s={0.9} ghost color={mix(WORLD, WRONG, crack)} fillOpacity={0.3} />
          <Label x={-140} y={356} text="an example" size={20} color={DIM} anchor="start" weight={600} />
          {crack > 0 && (
            <path d="M 150 344 L 140 366 L 150 388 L 141 410 L 150 432" fill="none" stroke={WRONG} strokeWidth={5} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - crack} />
          )}
          <Label x={0} y={496} text="wrong state: mug on desk" size={26} color={mix('#e8eef6', WRONG, crack)} weight={800} />
          {/* the right answer, balanced on top */}
          <g transform={`rotate(${Math.sin(life * 1.4) * 4 * (0.4 + crack)} 0 330)`}>
            <path d="M -18 330 L 0 300 L 18 330 Z" fill="#8592aa" />
            <circle cx={0} cy={256} r={46} fill={RIGHT} />
            <path d="M -20 256 L -5 271 L 22 242" fill="none" stroke="#06261a" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <Label x={0} y={186} text="right answer: searches desk" size={24} color={RIGHT} weight={800} />
        </g>
      )}
      {/* the stamp names the dashed bars and sits above them, clear of the bars and of 90.7 */}
      {s.get(scene.stamp) > 0.004 && (
        <g transform={`translate(${P(304, 0).x} ${P(0, 52).y}) rotate(-2) scale(${1.4 - 0.4 * s.get(scene.stamp)})`} opacity={clamp01(s.get(scene.stamp) * 1.5)}>
          <rect x={-170} y={-40} width={340} height={78} rx={6} fill="#2a0f16" stroke={WRONG} strokeWidth={3} />
          <Label x={0} y={-10} text="ablation + oracle tests:" size={24} color={WRONG} weight={800} />
          <Label x={0} y={27} text="not in the release" size={24} color={WRONG} weight={800} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
