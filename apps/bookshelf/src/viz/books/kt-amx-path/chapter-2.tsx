// The AMX Path, chapter 2: one core opened up; two tiles load, one instruction multiplies them, and the count rushes up.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_LIT,
  CoreChip,
  DIM,
  GREEN,
  GREEN_LIT,
  INK,
  Label,
  MONO,
  RED,
  UI,
  Tile,
  clamp,
  fmt,
  lerp,
  rectsPath,
  seg,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// World geometry (stage units when the camera is home)
// ---------------------------------------------------------------------------
const CHIP = { x: 120, y: 130, w: 1040, h: 390 };
const SLOT = 100;
const SLOT_GAP = 18;
const SLOT_X0 = 640 - (8 * SLOT + 7 * SLOT_GAP) / 2; // 177
const SLOT_Y = 172;
const slotX = (i: number): number => SLOT_X0 + i * (SLOT + SLOT_GAP);

const CAM_TILES: CameraState = { x: 237, y: 262, k: 2 };
const CAM_FEED: CameraState = { x: 640, y: 392, k: 0.78 };

type R4 = [number, number, number, number];
const toS = (c: CameraState, x: number, y: number): [number, number] => [640 + c.k * (x - c.x), 360 + c.k * (y - c.y)];
const rectS = (c: CameraState, r: R4): R4 => {
  const [x, y] = toS(c, r[0], r[1]);
  return [x, y, r[2] * c.k, r[3] * c.k];
};
const lerpR = (a: R4, b: R4, u: number): R4 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];

// The whole processor: 32 cores, 8 × 4.
const DIE_CORE = 64;
const DIE_GAP = 12;
const DIE_W = 8 * DIE_CORE + 7 * DIE_GAP;
const DIE_H = 4 * DIE_CORE + 3 * DIE_GAP;
const CHOSEN = 11;
function dieCores(cx: number, cy: number): R4[] {
  const x0 = cx - DIE_W / 2;
  const y0 = cy - DIE_H / 2;
  const out: R4[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) out.push([x0 + c * (DIE_CORE + DIE_GAP), y0 + r * (DIE_CORE + DIE_GAP), DIE_CORE, DIE_CORE]);
  return out;
}
// order in which the 31 copies appear: spreading out from the first core
const COPY_ORDER = (() => {
  const cores = dieCores(0, 0);
  const [cx, cy] = cores[CHOSEN];
  return cores
    .map((r, i) => ({ i, d: Math.hypot(r[0] - cx, r[1] - cy) }))
    .filter((o) => o.i !== CHOSEN)
    .sort((a, b) => a.d - b.d)
    .map((o) => o.i);
})();
const copyRank = new Map(COPY_ORDER.map((i, k) => [i, k]));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const pick = tl.channel('pick', 0);
  const dive = tl.channel('dive', 0);
  const dieX = tl.channel('dieX', 640);
  const others = tl.channel('others', 31);
  const slots = tl.channel('slots', 0);
  const regs = tl.channel('regs', 0);
  const amxName = tl.channel('amxName', 0);
  const measure = tl.channel('measure', 0);
  const fill0 = tl.channel('fill0', 0);
  const fly0 = tl.channel('fly0', 0);
  const fly1 = tl.channel('fly1', 0);
  const fill1 = tl.channel('fill1', 0);
  const mem = tl.channel('mem', 0);
  const fire = tl.channel('fire', 0);
  const fireTag = tl.channel('fireTag', 0);
  const mult = tl.channel('mult', 0);
  const resTag = tl.channel('resTag', 0);
  const ops = tl.channel('ops', 0);
  const opsOn = tl.channel('opsOn', 0);
  const cyc = tl.channel('cyc', 0);
  const cycTag = tl.channel('cycTag', 0);
  const oneIns = tl.channel('oneIns', 0);
  const insPulse = tl.channel('insPulse', 0);
  const perCyc = tl.channel('perCyc', 0);
  const numMove = tl.channel('numMove', 0);
  const tileTags = tl.channel('tileTags', 1);
  const panel = tl.channel('panel', 1);
  const bar = tl.channel('bar', 0);
  const vbar = tl.channel('vbar', 0);
  const vTag = tl.channel('vTag', 0);
  const same = tl.channel('same', 0);
  const tops = tl.channel('tops', 0);
  const total = tl.channel('total', 0);
  const slow = tl.channel('slow', 0);
  const strike = tl.channel('strike', 0);
  const feed = tl.channel('feed', 0);
  const onTime = tl.channel('onTime', 0);
  const nextT = tl.channel('nextT', 0);
  const bigNum = tl.channel('bigNum', 0);
  const tiles = tl.channel('tiles', 1);
  const oneCore = tl.channel('oneCore', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 · dive from the processor into one core; eight empty tile slots
  tl.tween(pick, 1, { at: voice.on(0, 'single') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dive, 1, { at: voice.on(0, 'core') - 0.1, dur: 3.2, ease: ease.move });
  tl.set(others, 0, voice.at(0) + 4);
  tl.tween(slots, 1, { at: voice.on(0, 'eight'), dur: 1.3, ease: ease.linear });
  tl.tween(regs, 1, { at: voice.on(0, 'registers'), dur: 0.5, ease: ease.enter });
  tl.tween(oneCore, 1, { at: voice.on(0, 'core') + 3.0, dur: 0.5, ease: ease.enter });
  tl.tween(oneCore, 0, { at: voice.on(1, 'Each') - 0.1, dur: 0.4, ease: ease.enter });

  // 1 · the tiles of AMX; one swells and is measured
  tl.tween(amxName, 1, { at: voice.on(1, 'Advanced'), dur: 0.6, ease: ease.enter });
  tl.tween(regs, 0, { at: voice.on(1, 'Advanced') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(cam, CAM_TILES, { at: voice.on(1, 'Each') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(measure, 1, { at: voice.on(1, 'sixteen'), dur: 0.8, ease: ease.draw });
  tl.tween(fill0, 16, { at: voice.on(1, 'sub-matrix'), dur: 1.2, ease: ease.move });
  tl.tween(amxName, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(measure, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(fill0, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.enter });

  // 2 · two loads from memory
  tl.tween(mem, 1, { at: voice.on(2, 'load'), dur: 0.6, ease: ease.enter });
  tl.tween(fly0, 1, { at: voice.on(2, 'pulls'), dur: 1.4, ease: ease.move });
  tl.tween(fill0, 16, { at: voice.on(2, 'pulls') + 1.2, dur: 0.7, ease: ease.move });
  tl.tween(fly1, 1, { at: voice.on(2, 'one#2'), dur: 1.4, ease: ease.move });
  tl.tween(fill1, 16, { at: voice.on(2, 'one#2') + 1.2, dur: 0.7, ease: ease.move });
  tl.tween(mem, 0, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.enter });

  // 3 · one instruction fires; products pour into tile 2
  tl.tween(fire, 1, { at: voice.on(3, 'one'), dur: 0.9, ease: ease.linear });
  tl.tween(oneIns, 1, { at: voice.on(3, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(fireTag, 1, { at: voice.on(3, 'tile'), dur: 0.5, ease: ease.enter });
  tl.tween(mult, 1, { at: voice.on(3, 'multiplies'), dur: voice.after(3, 'tile#2') - voice.on(3, 'multiplies'), ease: ease.linear });
  tl.tween(resTag, 1, { at: voice.on(3, 'third'), dur: 0.5, ease: ease.enter });

  // 4 · count: 32,768 multiply-adds, 16 cycles, one instruction
  tl.tween(opsOn, 1, { at: voice.on(4, 'thirty') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ops, 32768, { at: voice.on(4, 'thirty'), dur: voice.after(4, 'eight') - voice.on(4, 'thirty'), ease: ease.linear });
  tl.tween(cyc, 16, { at: voice.on(4, 'thirty'), dur: voice.after(4, 'eight') - voice.on(4, 'thirty'), ease: ease.linear });
  tl.tween(cycTag, 1, { at: voice.on(4, 'sixteen'), dur: 0.5, ease: ease.enter });
  tl.tween(insPulse, 1, { at: voice.on(4, 'single') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(insPulse, 0, { at: voice.on(4, 'single') + 0.3, dur: 0.7, ease: ease.move });

  // 5 · per cycle; against the vector unit; same core
  tl.tween(perCyc, 1, { at: voice.on(5, 'two'), dur: 0.9, ease: ease.move });
  tl.tween(fireTag, 0, { at: voice.on(5, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(oneIns, 0, { at: voice.on(5, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(resTag, 0, { at: voice.on(5, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(tileTags, 0, { at: voice.on(5, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(numMove, 1, { at: voice.on(5, 'per'), dur: 1.3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(5, 'per'), dur: 1.3, ease: ease.move });
  tl.tween(bar, 1, { at: voice.on(5, 'cycle') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(vbar, 1, { at: voice.on(5, 'eight'), dur: 0.7, ease: ease.move });
  tl.tween(vTag, 1, { at: voice.on(5, 'wide'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(5, 'Same'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });

  // 6 · 4 TOPS per core, then 32 cores
  tl.tween(bar, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vbar, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(vTag, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tops, 1, { at: voice.on(6, 'four'), dur: 0.5, ease: ease.enter });
  const c32 = voice.on(6, 'thirty');
  tl.tween(opsOn, 0, { at: c32 - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(tops, 0, { at: c32 - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(dieX, 380, { at: c32 - 0.4, dur: 0.01, ease: ease.linear });
  tl.tween(dive, 0, { at: c32 - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(others, 31, { at: c32 + 0.6, dur: 1.5, ease: ease.linear });
  tl.tween(total, 1, { at: c32 + 0.6, dur: 1.5, ease: ease.linear });
  tl.tween(slow, 1, { at: voice.on(6, 'processor'), dur: 0.5, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(6, 'slow') - 0.1, dur: 0.5, ease: ease.draw });

  // 7 · back to one core; the thin pipe from memory
  const back = voice.at(7);
  tl.tween(total, 0, { at: back - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(slow, 0, { at: back - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(strike, 0, { at: back - 0.1, dur: 0.4, ease: ease.enter });
  tl.set(cam, CAM_FEED, back);
  tl.tween(dive, 1, { at: back, dur: 1.4, ease: ease.move });
  tl.tween(bigNum, 1, { at: back + 1.2, dur: 0.6, ease: ease.enter });
  tl.tween(feed, 1, { at: voice.on(7, 'data') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(onTime, 1, { at: voice.on(7, 'arrives'), dur: 0.5, ease: ease.enter });
  tl.tween(nextT, 1, { at: voice.on(7, 'next'), dur: 0.5, ease: ease.enter });
  void tiles;

  return {
    tl, cam, life, pick, dive, dieX, others, slots, regs, amxName, measure, fill0, fly0, fly1, fill1, mem,
    fire, fireTag, mult, resTag, ops, opsOn, cyc, cycTag, oneIns, insPulse, numMove, tileTags, perCyc, panel, bar, vbar, vTag, same,
    tops, total, slow, strike, feed, onTime, nextT, bigNum, oneCore,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
const FEED_PERIOD = 1.7;

// faint circuit traces across the core's floor, made once
const TRACES = (() => {
  let d = '';
  for (let i = 0; i < 26; i++) {
    const y = CHIP.y + 300 + (i % 6) * 14 + Math.floor(i / 6) * 3;
    const x = CHIP.x + 40 + ((i * 137) % 900);
    const len = 60 + ((i * 53) % 140);
    const up = (i % 3) * 10;
    d += `M${x} ${y}h${len}l${10} ${-up}h${40 + (i % 4) * 20}`;
  }
  return d;
})();

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const life = s.get(scene.life);
  const dive = s.get(scene.dive);
  const dieX = s.get(scene.dieX);
  const others = s.get(scene.others);
  const pick = s.get(scene.pick);
  const slotsP = s.get(scene.slots);
  const fill0 = s.get(scene.fill0);
  const fill1 = s.get(scene.fill1);
  const fire = s.get(scene.fire);
  const mult = s.get(scene.mult);
  const feed = s.get(scene.feed);
  const bar = s.get(scene.bar);
  const vbar = s.get(scene.vbar);
  const same = s.get(scene.same);
  const perCyc = s.get(scene.perCyc);

  const dieY = dieX < 600 ? 330 : 360;
  const cores = dieCores(dieX, dieY);
  const chipS = rectS(cam, [CHIP.x, CHIP.y, CHIP.w, CHIP.h]);
  const dv = smooth(clamp(dive));
  const morph = lerpR(cores[CHOSEN], chipS, dv);
  const worldOn = seg(dive, 0.86, 1);
  const k = cam.k;
  const zu = clamp(k - 1); // 0 at home, 1 zoomed on the tiles
  const tagsOn = k < 1.03 || k > 1.97 ? 1 : 0;

  // the feed: drips up a thin pipe; tiles brighten as one lands, dim between
  const phase = ((life % FEED_PERIOD) + FEED_PERIOD) % FEED_PERIOD / FEED_PERIOD;
  const landed = feed > 0.99 ? Math.exp(-((phase + 0.92) % 1) * 5) : 1;
  const tileLit = feed > 0.01 ? lerp(1, 0.25 + 0.75 * landed, seg(feed, 0.6, 1)) : 1;

  // tile 2 fills as the products pour in
  const fill2 = 16 * mult;
  const sweepRow = Math.min(15, Math.floor(mult * 16));
  const sweepCol = Math.floor(mult * 256) % 16;

  // the vector-unit bar is drawn 1/8 of the tile bar: the source gives only the ratio
  const BAR_W = 600;
  const barX = SLOT_X0;

  return (
    <g>
      <defs>
        <radialGradient id="kt-amx-path-2-pulse" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={GREEN_LIT} stopOpacity={0.55} />
          <stop offset="1" stopColor={GREEN_LIT} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="kt-amx-path-2-sheen" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#9fb6d6" stopOpacity={0.09} />
          <stop offset="1" stopColor="#9fb6d6" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="kt-amx-path-2-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN_LIT} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <linearGradient id="kt-amx-path-2-die" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f2a38" />
          <stop offset="1" stopColor="#121922" />
        </linearGradient>
      </defs>

      {/* ---------------- the processor die (screen space) ---------------- */}
      {dive < 0.999 && (() => {
        const x0 = dieX - DIE_W / 2 - 26;
        const y0 = dieY - DIE_H / 2 - 26;
        const [ccx, ccy] = [cores[CHOSEN][0] + DIE_CORE / 2, cores[CHOSEN][1] + DIE_CORE / 2];
        const spread = 1 + 3 * dv;
        const fadeOthers = Math.pow(clamp(1 - dv * 1.4), 2);
        const bodies: R4[] = [];
        const marks: R4[] = [];
        cores.forEach((r, i) => {
          if (i === CHOSEN) return;
          const rank = copyRank.get(i) ?? 0;
          const show = clamp(others - rank);
          if (show <= 0.01) return;
          const sc = spread * (0.5 + 0.5 * show);
          const cx = ccx + (r[0] + DIE_CORE / 2 - ccx) * spread;
          const cy = ccy + (r[1] + DIE_CORE / 2 - ccy) * spread;
          const w = DIE_CORE * sc;
          bodies.push([cx - w / 2, cy - w / 2, w, w]);
          for (let t = 0; t < 8; t++) marks.push([cx - w * 0.36 + t * w * 0.09, cy - w * 0.08, w * 0.07, w * 0.16]);
        });
        return (
          <g>
            <rect x={x0} y={y0} width={DIE_W + 52} height={DIE_H + 52} rx={18} fill="url(#kt-amx-path-2-die)" stroke="#56677f" strokeWidth={2} opacity={1 - dv} />
            <g opacity={fadeOthers}>
              <path d={rectsPath(bodies)} fill="#2f3a4a" stroke="#7d93b0" strokeWidth={1.2} />
              <path d={rectsPath(marks)} fill={GREEN_LIT} opacity={0.55} />
            </g>
            <Label x={dieX} y={y0 - 20} size={28} anchor="middle" opacity={(1 - dv) * (dieX > 600 ? 1 : 0)}>
              a recent server processor
            </Label>
            <Label x={dieX} y={y0 + DIE_H + 52 + 40} size={24} anchor="middle" color={DIM} opacity={(1 - dv) * (dieX < 600 ? clamp(others / 4) : 0)}>
              32 cores
            </Label>
          </g>
        );
      })()}

      {/* the core that becomes the open chip */}
      {worldOn < 0.999 && (
        <g>
          {pick > 0.01 && dive < 0.3 && (
            <rect x={morph[0] - 8} y={morph[1] - 8} width={morph[2] + 16} height={morph[3] + 16} rx={12} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={pick * (1 - dive * 3)} />
          )}
          <CoreChip x={morph[0]} y={morph[1]} w={morph[2]} h={morph[3]} id="kt-amx-path-2-m" glow={pick * 0.6} pins={morph[2] > 200} opacity={1 - worldOn} />
          {(() => {
            const w = morph[2];
            const m: R4[] = [];
            for (let t = 0; t < 8; t++) m.push([morph[0] + w * 0.14 + t * w * 0.09, morph[1] + morph[3] * 0.42, w * 0.07, morph[3] * 0.16]);
            return <path d={rectsPath(m)} fill={GREEN_LIT} opacity={0.55 * (1 - dv)} />;
          })()}
        </g>
      )}

      {/* ---------------- the open core (world space, under the camera) ---------------- */}
      {worldOn > 0.001 && (
        <g opacity={worldOn}>
          <Camera {...cam}>
            <CoreChip x={CHIP.x} y={CHIP.y} w={CHIP.w} h={CHIP.h} id="kt-amx-path-2-core" glow={0.25 + 0.75 * same + 0.4 * fire * (1 - fire)} />
            <path d={TRACES} fill="none" stroke="#8aa0bd" strokeWidth={1.2 / k} opacity={0.13} />
            <ellipse cx={CHIP.x + 120 + ((life * 46) % (CHIP.w - 240))} cy={CHIP.y + CHIP.h * 0.62} rx={160} ry={110} fill="url(#kt-amx-path-2-sheen)" />
            {/* the instruction's flash crossing the tiles */}
            {fire > 0.01 && fire < 0.99 && (
              <ellipse cx={lerp(slotX(0) - 40, slotX(2) + SLOT + 40, fire)} cy={SLOT_Y + SLOT / 2} rx={70} ry={90} fill="url(#kt-amx-path-2-pulse)" />
            )}
            {Array.from({ length: 8 }, (_, i) => {
              const p = clamp(slotsP * 8 - i) * (i >= 3 ? clamp(1 - zu * 2.5) : 1);
              if (p <= 0.01) return null;
              const x = slotX(i);
              const isFilled = i === 0 ? fill0 : i === 1 ? fill1 : 0;
              const lit = i < 3 ? tileLit : 1;
              if (i === 2) {
                return (
                  <g key={i} opacity={p}>
                    <Tile x={x} y={SLOT_Y} w={SLOT} h={SLOT} cols={16} rows={16} fill={fill2} lit={lit} seed={2} zoom={k} />
                  </g>
                );
              }
              return (
                <g key={i} opacity={p}>
                  <Tile
                    x={x}
                    y={SLOT_Y}
                    w={SLOT}
                    h={SLOT}
                    fill={isFilled}
                    lit={lit}
                    seed={i}
                    zoom={k}
                    color={i === 1 ? '#8a6a24' : GREEN}
                    bright={i === 1 ? AMBER_LIT : GREEN_LIT}
                  />
                </g>
              );
            })}
            {/* the multiply: a row of tile 0 against a column group of tile 1 */}
            {mult > 0.001 && mult < 0.999 && (
              <g>
                <rect x={slotX(0)} y={SLOT_Y + (sweepRow * SLOT) / 16} width={SLOT} height={SLOT / 16} fill="#ffffff" opacity={0.6} />
                <rect x={slotX(1) + (sweepCol * SLOT) / 16} y={SLOT_Y} width={SLOT / 16} height={SLOT} fill="#ffffff" opacity={0.6} />
                {Array.from({ length: 14 }, (_, j) => {
                  const u = (life * 1.3 + j / 14) % 1;
                  const fromX = j % 2 ? slotX(0) + SLOT / 2 : slotX(1) + SLOT / 2;
                  const toX = slotX(2) + ((sweepCol + 0.5) * SLOT) / 16;
                  const toY = SLOT_Y + ((sweepRow + 0.5) * SLOT) / 16;
                  const x = lerp(fromX, toX, u);
                  const y = lerp(SLOT_Y + SLOT / 2, toY, u) - Math.sin(u * Math.PI) * (j % 2 ? 46 : 26);
                  return <circle key={j} cx={x} cy={y} r={1.8} fill={j % 2 ? GREEN_LIT : AMBER_LIT} opacity={Math.sin(u * Math.PI)} />;
                })}
              </g>
            )}
            {/* the measures of a tile */}
            {s.get(scene.measure) > 0.01 && (() => {
              const m = s.get(scene.measure);
              const x = slotX(0);
              return (
                <g opacity={Math.min(1, m * 2)} stroke={INK} strokeWidth={1.4 / k} fill="none">
                  <path d={`M${x - 8} ${SLOT_Y}v${SLOT * m}M${x - 11} ${SLOT_Y}h6M${x - 11} ${SLOT_Y + SLOT * m}h6`} />
                  <path d={`M${x} ${SLOT_Y - 8}h${SLOT * m}M${x} ${SLOT_Y - 11}v6M${x + SLOT * m} ${SLOT_Y - 11}v6`} />
                </g>
              );
            })()}
            {/* the bars: tiles against the vector unit, on the same core */}
            {bar > 0.01 && (
              <g>
                <rect x={barX} y={352} width={BAR_W * bar} height={44} rx={6} fill="url(#kt-amx-path-2-bar)" />
                <text x={barX + 14} y={383} fontSize={24} fontWeight={800} fill="#0d230d" fontFamily={MONO} opacity={seg(bar, 0.5, 1)}>
                  AMX tiles
                </text>
              </g>
            )}
            {vbar > 0.01 && <rect x={barX} y={418} width={(BAR_W / 8) * vbar} height={44} rx={6} fill="#8da2be" />}
          </Camera>
        </g>
      )}

      {/* ---------------- labels in screen space ---------------- */}
      {worldOn > 0.01 && (() => {
        const tagFor = (i: number): [number, number] => toS(cam, slotX(i) + SLOT / 2, SLOT_Y + SLOT);
        const regs = s.get(scene.regs);
        const [c0x, c0y] = toS(cam, CHIP.x, CHIP.y);
        return (
          <g opacity={worldOn}>
            <Label x={c0x + 28} y={c0y + 34 * Math.min(1, k)} size={24} color={DIM} opacity={s.get(scene.oneCore)}>
              one core
            </Label>
            <Label x={c0x + 28} y={c0y + 34 * Math.min(1, k)} size={28} color={GREEN_LIT} weight={700} opacity={same}>
              same core
            </Label>
            {Array.from({ length: 8 }, (_, i) => {
              const [x, y] = tagFor(i);
              const p = clamp(slotsP * 8 - i) * (i >= 3 ? clamp(1 - zu * 2.5) : 1);
              if (x < 40 || x > 1240 || p <= 0.01) return null;
              const big = k > 1.5;
              return (
                <Label key={i} x={x} y={y + (big ? 34 : 28)} size={big ? 24 : 20} anchor="middle" font={MONO} color={GREEN_LIT} opacity={p * (feed > 0.01 ? 0 : 1) * tagsOn}>
                  {`tmm${i}`}
                </Label>
              );
            })}
            <Label x={640} y={toS(cam, 0, 420)[1]} size={34} anchor="middle" opacity={regs}>
              8 tile registers: tmm0 – tmm7
            </Label>
            {/* AMX, and the measure of a tile */}
            {(() => {
              const [tx, ty] = toS(cam, slotX(0), SLOT_Y);
              const m = s.get(scene.measure);
              return (
                <g>
                  <Label x={tx + 100} y={ty - 34} size={26} anchor="middle" opacity={m}>
                    64 bytes
                  </Label>
                  {m > 0.01 && (
                    <text transform={`translate(${tx - 30} ${ty + 100}) rotate(-90)`} fontSize={26} fontWeight={500} fill={INK} textAnchor="middle" fontFamily={UI} opacity={m}>
                      16 rows
                    </text>
                  )}
                  <Label x={lerp(640, 205, zu)} y={lerp(420, 300, zu)} size={84} anchor="middle" weight={800} color={GREEN_LIT} opacity={s.get(scene.amxName)}>
                    AMX
                  </Label>
                  <Label x={lerp(640, 205, zu)} y={lerp(462, 342, zu)} size={lerp(26, 24, zu)} anchor="middle" opacity={s.get(scene.amxName)}>
                    Advanced Matrix Extensions
                  </Label>
                  <Label x={tx + 100} y={ty + 200 + 72} size={28} anchor="middle" weight={700} opacity={m}>
                    a tile
                  </Label>
                </g>
              );
            })()}
            {/* what each loaded tile holds */}
            {(() => {
              const [x0, y0] = tagFor(0);
              const [x1, y1] = tagFor(1);
              const [x2, y2] = tagFor(2);
              const big = (k > 1.97 ? 1 : 0) * s.get(scene.tileTags);
              return (
                <g opacity={big}>
                  <Label x={x0} y={y0 + 70} size={26} anchor="middle" opacity={seg(fill0, 1, 6) * (s.get(scene.fly0) > 0.5 ? 1 : 0)}>
                    activations
                  </Label>
                  <Label x={x1} y={y1 + 70} size={26} anchor="middle" color={AMBER_LIT} opacity={seg(fill1, 1, 6)}>
                    weights
                  </Label>
                  <Label x={x2} y={y2 + 70} size={26} anchor="middle" color={GREEN_LIT} weight={700} opacity={s.get(scene.resTag)}>
                    result
                  </Label>
                </g>
              );
            })()}
          </g>
        );
      })()}

      {/* memory, and the two loads flying up from it */}
      {s.get(scene.mem) > 0.01 && (() => {
        const m = s.get(scene.mem);
        const y = 506;
        const cells: R4[] = [];
        for (let i = 0; i < 40; i++) cells.push([520 + i * 17, y, 15, 26]);
        const fly = (p: number, i: number, color: string) => {
          if (p <= 0.01 || p >= 0.999) return null;
          const from: R4 = [600 + i * 260, y, 120, 26];
          const to = rectS(cam, [slotX(i), SLOT_Y, SLOT, SLOT]);
          const r = lerpR(from, to, smooth(p));
          return (
            <g>
              <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx={4} fill={color} opacity={0.85} stroke="#ffffff" strokeOpacity={0.6} />
              <Label x={r[0] + r[2] / 2} y={r[1] - 12} size={24} anchor="middle" weight={700}>
                load
              </Label>
            </g>
          );
        };
        return (
          <g opacity={m}>
            <path d={rectsPath(cells)} fill={AMBER} opacity={0.75} />
            <Label x={505} y={y + 22} size={24} anchor="end" color={AMBER_LIT}>
              memory
            </Label>
            {fly(s.get(scene.fly0), 0, GREEN)}
            {fly(s.get(scene.fly1), 1, '#a07a2a')}
            <Label x={1200} y={150} size={24} anchor="end" color={DIM}>
              the simplest example
            </Label>
          </g>
        );
      })()}

      {/* the instruction */}
      <Label x={70} y={156} size={28 + 4 * s.get(scene.insPulse)} weight={700} opacity={s.get(scene.oneIns)}>
        one instruction
      </Label>
      <Label x={70} y={204} size={36} weight={800} color={GREEN_LIT} opacity={s.get(scene.fireTag)}>
        tile dot product
      </Label>

      {/* the count: left of the core while zoomed, then per cycle beside the bars */}
      {s.get(scene.opsOn) > 0.01 && (() => {
        const on = s.get(scene.opsOn);
        const pc = s.get(scene.numMove);
        const ops = s.get(scene.ops);
        const cyc = s.get(scene.cyc);
        // left panel position, then the bar's end inside the open core
        const nx = lerp(70, 1132, pc);
        const ny = lerp(300, 414, pc);
        const anchor = pc > 0.5 ? 'end' : 'start';
        const value = perCyc > 0.01 ? lerp(32768, 2048, smooth(seg(perCyc, 0, 0.7))) : ops;
        const boxes: R4[] = [];
        const done: R4[] = [];
        for (let i = 0; i < 16; i++) {
          const x = 70 + i * 19.5;
          const r: R4 = [x, 362, 16.5, 26];
          (i < cyc ? done : boxes).push(r);
        }
        const panelFade = 1 - smooth(seg(pc, 0, 0.4));
        return (
          <g opacity={on}>
            <Label x={nx} y={ny} size={lerp(92, 84, pc)} weight={800} anchor={anchor} color={GREEN_LIT}>
              {fmt(value)}
            </Label>
            <Label x={70} y={338} size={26} opacity={panelFade * (1 - seg(perCyc, 0, 0.3))}>
              multiplies + adds <tspan fill={DIM}>· int8</tspan>
            </Label>
            <g opacity={panelFade}>
              <path d={rectsPath(boxes)} fill="none" stroke={GREEN_LIT} strokeWidth={1.5} opacity={0.6} />
              <path d={rectsPath(done)} fill={GREEN_LIT} />
            </g>
            <Label x={70} y={426} size={28} weight={700} opacity={s.get(scene.cycTag) * panelFade}>
              16 cycles
            </Label>
            <Label x={1132} y={340} size={24} anchor="end" color={DIM} opacity={seg(pc, 0.6, 1)}>
              32,768 ÷ 16 cycles
            </Label>
            <Label x={lerp(70, 1132, pc)} y={lerp(338, 450, pc)} size={28} anchor={pc > 0.5 ? 'end' : 'start'} weight={700} opacity={seg(perCyc, 0.3, 0.6)}>
              per cycle
            </Label>
          </g>
        );
      })()}
      {s.get(scene.vTag) > 0.01 && (
        <Label x={SLOT_X0 + 600 / 8 + 18} y={449} size={26} opacity={s.get(scene.vTag)}>
          wide vector unit (AVX-512): <tspan fill={GREEN_LIT} fontWeight={800}>8× less</tspan>
        </Label>
      )}

      {/* 4 TOPS per core, with a ticking clock */}
      {s.get(scene.tops) > 0.01 && (() => {
        const t = s.get(scene.tops);
        const a = life * 6;
        return (
          <g opacity={t}>
            <circle cx={226} cy={404} r={34} fill="none" stroke={INK} strokeWidth={3} />
            <line x1={226} y1={404} x2={226 + 26 * Math.sin(a)} y2={404 - 26 * Math.cos(a)} stroke={GREEN_LIT} strokeWidth={3} strokeLinecap="round" />
            <Label x={280} y={428} size={84} weight={800} color={GREEN_LIT}>
              4 TOPS
            </Label>
            <Label x={284} y={470} size={26}>
              one core · theoretical
            </Label>
          </g>
        );
      })()}

      {/* 32 cores: the paper total */}
      {s.get(scene.total) > 0.01 && (() => {
        const t = s.get(scene.total);
        const n = 1 + Math.round(31 * t);
        return (
          <g>
            <Label x={760} y={236} size={32}>
              4 TOPS × <tspan fill={GREEN_LIT} fontWeight={800}>{n}</tspan> {n === 1 ? 'core' : 'cores'}
            </Label>
            <Label x={760} y={340} size={96} weight={800} color={GREEN_LIT}>
              {4 * n} TOPS
            </Label>
            <Label x={764} y={386} size={28} color={DIM} opacity={seg(t, 0.9, 1)}>
              on paper
            </Label>
          </g>
        );
      })()}
      {s.get(scene.slow) > 0.01 && (
        <g opacity={s.get(scene.slow)}>
          <Label x={760} y={446} size={28} color={DIM}>
            next to a GPU,
          </Label>
          <Label x={760} y={486} size={32} color={DIM}>
            the CPU is the slow half
          </Label>
          <line x1={756} x2={756 + 362 * s.get(scene.strike)} y1={475} y2={475} stroke={RED} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}

      {/* the feed: memory below, a thin pipe, drips that can't keep up */}
      {feed > 0.01 && (() => {
        const [px, top] = toS(cam, slotX(0) + SLOT / 2, SLOT_Y + SLOT);
        const memY = 540;
        const cells: R4[] = [];
        for (let i = 0; i < 44; i++) cells.push([236 + i * 18.4, memY, 16, 24]);
        const len = (memY - top) * feed;
        const drip = feed > 0.99 ? phase : -1;
        const dy = memY - (memY - top) * drip;
        return (
          <g>
            <path d={rectsPath(cells)} fill={AMBER} opacity={0.75 * Math.min(1, feed * 2)} />
            <Label x={226} y={memY + 20} size={24} anchor="end" color={AMBER_LIT} opacity={feed}>
              memory
            </Label>
            <line x1={px} x2={px} y1={memY} y2={memY - len} stroke={AMBER} strokeWidth={3} opacity={0.8} />
            {drip >= 0 && <circle cx={px} cy={dy} r={7} fill={AMBER_LIT} />}
            <Label x={px + 24} y={memY - 22} size={28} color={AMBER_LIT} opacity={s.get(scene.onTime)}>
              …if data arrives on time
            </Label>
          </g>
        );
      })()}
      {s.get(scene.bigNum) > 0.01 && (() => {
        const [cx] = toS(cam, 700, 0);
        const [, cy] = toS(cam, 0, 430);
        return (
          <g opacity={s.get(scene.bigNum)}>
            <Label x={cx} y={cy} size={80} weight={800} anchor="middle" color={GREEN_LIT}>
              2,048
            </Label>
            <Label x={cx} y={cy + 40} size={28} anchor="middle">
              operations per cycle
            </Label>
          </g>
        );
      })()}
      <Label x={1210} y={104} size={30} anchor="end" opacity={s.get(scene.nextT)}>
        next: feeding the tiles
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
