// Rendering the Rules, chapter 3: a row of frame beads in a fixed tray of 49 slots: one gold reference, a block of
// four committed beside it, five gold sink beads that never move and 44 blue recent ones that slide; the oldest
// leave with their geometry, rotary positions stop at the training horizon, keys turn while values slide, and in
// training the old beads are roughened while the reference stays locked.
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BEAD_H,
  BEAD_W,
  BLUE,
  BLUE_LIT,
  Bead,
  BraceH,
  CastDefs,
  DIM,
  GEO,
  GEO_LIT,
  GOLD,
  GOLD_LIT,
  IMG,
  IMG_LIT,
  INK,
  Label,
  Lock,
  SOFT,
  Speckle,
  arrowHead,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  mono,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'agentgarten-rendering-the-rules-3';
const WRONG = '#ff6a4d';

// ── policy (StreamPolicy defaults) ─────────────────────────────────────────
const SINK = 5;
const RECENT = 44;
const BLOCK = 4;
const HORIZON = 61;

// ── layout ─────────────────────────────────────────────────────────────────
const BY = 250;
const X0 = 74;
const P = 21;
const slotX = (s: number) => X0 + P * s;
const blockX = (j: number) => 1134 + 21 * j;
const TRAY = { x0: 58, x1: 1094, y0: 204, y1: 278 };
const RULER_Y = 314;
const POS_Y = 384;
const POS_LABEL_Y = 420;
const PP = (1197 - X0) / 64;
const posX = (p: number) => X0 + PP * p;
const HORIZON_X = posX(HORIZON - 0.5);

// ── training perturbations of history beads: one of four, equally likely (an example draw) ──
const rand = mulberry32(17);
/** 0 none, 1 contrast, 2 noise, 3 blur, for tray slots 0..48 (slot 0, the reference, is never changed) */
const PERTURB = Array.from({ length: 49 }, (_, s) => {
  const r = Math.floor(rand() * 4);
  return s === 0 ? 0 : r;
});
const firstOf = (k: number) => PERTURB.findIndex((v, s) => v === k && s > 6);

// ── timeline ───────────────────────────────────────────────────────────────
const NAMES = [
  'life', 'train', 'tray', 'cut', 'gauge', 'growLabel', 'fixedLabel', 'l0Out', 'empty',
  'refDrop', 'rg', 'textCard', 'refTag', 'l1Out',
  'blockIn', 'denoise', 'reads', 'gate', 'l2Out',
  'commit', 'committedLabel', 'saved', 'gloss', 'nextIn', 'l3Out',
  'fill', 'tick1', 'sinkGold', 'sinkBrace', 'recentBrace', 'sum', 'outside', 'l4Out', 'rulerTop',
  'cleanB', 'evict', 'shift', 'commit2', 'block3In', 'tick2', 'sinkStay', 'l5Out',
  'posRuler', 'horizon', 'stuck', 'shiftPos', 'trueLabel', 'l6Out',
  'keyR', 'keyG', 'geoIncl', 'vals', 'content', 'l7Out',
  'pC', 'pN', 'pB', 'alone', 'gaze', 'refLock', 'trainLabel',
] as const;
type Num = (typeof NAMES)[number];

const HOME: CameraState = { x: 640, y: 360, k: 1 };
const ZOOM_REF: CameraState = { x: 180, y: 272, k: 2.8 };
const ZOOM_BEAD: CameraState = { x: slotX(5), y: 280, k: 3.0 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', HOME, cameraInterp);
  const ch = {} as Record<Num, ChannelRef<number>>;
  for (const n of NAMES) ch[n] = tl.channel(n, 0);
  const go = (n: Num, at: number, dur = 0.6, e = ease.enter, to = 1) => tl.tween(ch[n], to, { at, dur, ease: e });
  const D = voice.duration;
  go('life', 0, D, ease.linear);

  // line 0: every frame kept grows memory without end; a fixed tray instead
  go('train', 0.05, voice.on(0, 'useful') - 0.05, ease.linear);
  go('gauge', 0.05, 0.5);
  go('growLabel', voice.on(0, 'cannot') - 0.1, 0.5);
  go('tray', voice.on(0, 'useful') - 0.05, 0.8, ease.move);
  go('cut', voice.on(0, 'without') - 0.05, 0.9, ease.move);
  go('growLabel', voice.on(0, 'without') - 0.1, 0.4, ease.enter, 0);
  go('fixedLabel', voice.on(0, 'without') + 0.1, 0.5);
  go('l0Out', voice.end(0) + 0.6, 0.5);

  // line 1: the reference, with its geometry and text
  go('empty', voice.at(1) - 0.1, 0.6);
  tl.tween(cam, ZOOM_REF, { at: voice.at(1), dur: 1.1, ease: ease.move });
  go('refDrop', voice.on(1, 'publishing') - 0.05, 0.7, ease.move);
  go('refTag', voice.on(1, 'reference') - 0.1, 0.5);
  go('rg', voice.on(1, 'matching') - 0.05, 0.6, ease.pop);
  go('textCard', voice.on(1, 'text') - 0.1, 0.6, ease.move);
  go('l1Out', voice.end(1) + 0.4, 0.5);
  tl.tween(cam, HOME, { at: voice.end(1) + 0.4, dur: 1.0, ease: ease.move });

  // line 2: a block of four outside, denoised, reading the history but not added to it
  go('blockIn', voice.on(2, 'four') - 0.05, 0.8, ease.move);
  go('denoise', voice.on(2, 'denoising'), 1.6, ease.linear);
  go('reads', voice.on(2, 'reads') - 0.05, 0.9, ease.draw);
  go('gate', voice.on(2, 'without') - 0.05, 0.5, ease.pop);
  go('l2Out', voice.end(2) + 0.35, 0.5);

  // line 3: only a clean block is committed: 1 + 4 = 5; image and geometry together; next block
  go('commit', voice.on(3, 'only'), voice.after(3, 'committed') - voice.on(3, 'only'), ease.move);
  go('committedLabel', voice.on(3, 'committed') - 0.1, 0.5);
  go('saved', voice.on(3, 'image') - 0.05, 1.4, ease.linear);
  go('gloss', voice.on(3, 'keys') - 0.1, 0.5);
  go('nextIn', voice.on(3, 'next') - 0.1, 0.6, ease.move);
  go('l3Out', voice.end(3) + 0.45, 0.5);

  // line 4: fast forward to frame 57; 5 sink + 44 recent = 49; the block sits outside
  go('fill', voice.on(4, 'default'), voice.on(4, 'five') - voice.on(4, 'default') - 0.05, ease.linear);
  go('tick1', voice.on(4, 'default'), voice.on(4, 'five') - voice.on(4, 'default') - 0.05, ease.linear);
  go('sinkGold', voice.on(4, 'five') - 0.05, 0.6);
  go('sinkBrace', voice.on(4, 'five') - 0.05, 0.6);
  go('rulerTop', voice.on(4, 'five') - 0.05, 0.5);
  go('recentBrace', voice.on(4, 'forty-four') - 0.05, 0.6);
  go('sum', voice.on(4, 'frames#2') - 0.05, 0.6, ease.pop);
  go('outside', voice.on(4, 'outside') - 0.05, 0.6);
  go('l4Out', voice.end(4) + 0.6, 0.5);

  // line 5: the oldest four recent beads leave with their geometry; the sink stays; still 49
  go('cleanB', voice.on(5, 'budget') - 0.1, 0.9, ease.linear);
  go('evict', voice.on(5, 'older') - 0.05, 1.6, ease.move);
  go('shift', voice.on(5, 'together') + 0.1, 1.0, ease.move);
  go('commit2', voice.on(5, 'together') + 0.3, 1.0, ease.move);
  go('tick2', voice.on(5, 'together') + 0.3, 0.9, ease.linear);
  go('block3In', voice.on(5, 'tokens') + 0.1, 0.6, ease.move);
  go('sinkStay', voice.on(5, 'sink') - 0.05, 0.6);
  go('l5Out', voice.end(5) + 0.6, 0.5);

  // line 6: a rotary ruler; the next block's positions stop at 57; recent history shifts left
  go('posRuler', voice.at(6) - 0.1, 1.0, ease.draw);
  go('horizon', voice.on(6, 'training') - 0.1, 0.6, ease.move);
  go('trueLabel', voice.on(6, 'next') - 0.05, 0.5);
  go('stuck', voice.on(6, 'stop') - 0.05, 0.9, ease.move);
  go('shiftPos', voice.on(6, 'shifts') - 0.1, 1.0, ease.move);
  go('l6Out', voice.at(7) - 0.3, 0.5);

  // line 7: one bead up close: keys turn (geometry too), values slide, content from the true frame
  tl.tween(cam, ZOOM_BEAD, { at: voice.at(7) - 0.3, dur: 1.2, ease: ease.move });
  go('keyR', voice.on(7, 'rotated') - 0.05, 1.1, ease.move);
  go('geoIncl', voice.on(7, 'geometry') - 0.1, 0.5);
  go('keyG', voice.on(7, 'geometry') - 0.05, 1.1, ease.move);
  go('vals', voice.on(7, 'values') - 0.05, 1.0, ease.move);
  go('content', voice.on(7, 'content') - 0.1, 0.6);
  go('l7Out', voice.end(7) + 0.3, 0.5);
  tl.tween(cam, HOME, { at: voice.end(7) + 0.3, dur: 1.1, ease: ease.move });

  // line 8: in training, old beads get contrast, noise or blur, or nothing; the reference is locked
  go('trainLabel', voice.at(8) + 0.1, 0.5);
  go('pC', voice.on(8, 'contrast') - 0.05, 0.5);
  go('pN', voice.on(8, 'noise') - 0.05, 0.5);
  go('pB', voice.on(8, 'blur') - 0.05, 0.5);
  go('alone', voice.on(8, 'left') - 0.05, 0.5);
  go('gaze', voice.on(8, 'sees') - 0.1, 1.6, ease.move);
  go('refLock', voice.on(8, 'never') - 0.1, 0.5, ease.pop);
  return { tl, cam, ch };
}
const scene = buildScene();

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const cam = s.get(scene.cam);
  const life = v('life');
  const step = Math.floor(life * 300);
  const toS = (x: number, y: number) => ({ x: 640 + (x - cam.x) * cam.k, y: 360 + (y - cam.y) * cam.k });

  const train = v('train');
  const cut = v('cut');
  const l0Out = v('l0Out');
  const empty = v('empty');
  const commit = smooth(v('commit'));
  const fill = v('fill');
  const sinkGold = v('sinkGold');
  const evict = v('evict');
  const shift = smooth(v('shift'));
  const commit2 = smooth(v('commit2'));
  const posRuler = v('posRuler') * (1 - v('l6Out'));
  const stuck = smooth(v('stuck'));
  const shiftPos = smooth(v('shiftPos'));
  const pert = { 1: v('pC'), 2: v('pN'), 3: v('pB') } as Record<number, number>;

  // ── beads in the tray ────────────────────────────────────────────────
  type B = { key: string; x: number; y: number; kind: 'gold' | 'blue' | 'grey' | 'block'; o: number; noise?: number; slot?: number; rT?: number };
  const beads: B[] = [];

  // line 0: the train of every frame
  if (l0Out < 1 && empty < 1) {
    const n = Math.floor(train * 62);
    for (let i = 0; i < Math.min(n, 62); i++) {
      const x = slotX(i);
      if (x > 1300) break;
      const beyond = i >= SINK + RECENT;
      const fall = beyond ? smooth(cut) : 0;
      const o = (1 - fall) * (1 - empty) * clamp01((train * 62 - i) * 2);
      if (o <= 0.01) continue;
      beads.push({ key: `t${i}`, x, y: BY + 80 * fall, kind: 'grey', o });
    }
  }
  // the reference, slot 0
  const refDrop = smooth(v('refDrop'));
  if (refDrop > 0.01) beads.push({ key: 'ref', x: slotX(0), y: lerp(BY - 140, BY, refDrop), kind: 'gold', o: clamp01(refDrop * 3), slot: 0, rT: v('rg') * (1 - v('l1Out')) });
  // block A: frames 1..4, committed into slots 1..4
  const blockIn = smooth(v('blockIn'));
  const denoiseA = 1 - Math.min(4, Math.floor(v('denoise') * 4 + 1e-4)) / 4;
  for (let j = 0; j < BLOCK; j++) {
    if (blockIn <= 0.01) break;
    const u = smooth(stag(commit, j, BLOCK, 1.5));
    const x = lerp(blockX(j) + 160 * (1 - blockIn), slotX(1 + j), u);
    const y = BY - 70 * bump(u);
    const gold = sinkGold;
    beads.push({ key: `a${j}`, x, y, kind: commit > 0.5 ? (gold > 0.5 ? 'gold' : 'blue') : 'block', o: blockIn, noise: commit > 0.01 ? 0 : denoiseA, slot: 1 + j });
  }
  // recent beads: slots 5..48 (after line 4); in line 5 the first four leave and the rest slide left by four
  for (let r = 0; r < RECENT; r++) {
    const u = stag(fill, r, RECENT, 3);
    if (u <= 0) break;
    if (r < 4) {
      const e = smooth(evict);
      const o = clamp01(u * 2) * (1 - e);
      if (o <= 0.01) continue;
      beads.push({ key: `r${r}`, x: slotX(5 + r) - 70 * e, y: BY - 120 * e, kind: 'blue', o, slot: 5 + r });
    } else {
      beads.push({ key: `r${r}`, x: slotX(5 + r) - 4 * P * shift, y: BY, kind: 'blue', o: clamp01(u * 2), slot: 5 + r - 4 });
    }
  }
  // block B: the next block (line 3), the current block (line 4), committed into slots 45..48 (line 5)
  const nextIn = smooth(v('nextIn'));
  const denoiseB = 1 - smooth(v('cleanB'));
  for (let j = 0; j < BLOCK; j++) {
    if (nextIn <= 0.01) break;
    const u = smooth(stag(commit2, j, BLOCK, 1.5));
    const x = lerp(blockX(j) + 160 * (1 - nextIn), slotX(45 + j), u);
    const y = BY - 60 * bump(u);
    beads.push({ key: `b${j}`, x, y, kind: u > 0.5 ? 'blue' : 'block', o: nextIn, noise: u > 0.01 ? 0 : 0.95 * denoiseB, slot: 45 + j });
  }
  // block C: frames 61..64, outside, noisy
  const block3 = smooth(v('block3In'));
  for (let j = 0; j < BLOCK; j++) {
    if (block3 <= 0.01) break;
    beads.push({ key: `c${j}`, x: blockX(j) + 140 * (1 - block3), y: BY, kind: 'block', o: block3, noise: 0.9 });
  }

  // ── labels and numbers ───────────────────────────────────────────────
  const tick = Math.round(lerp(5, 57, v('tick1')) + 4 * v('tick2'));
  const trayO = Math.max(v('tray'), 0);
  const ticker = v('fill') > 0.001 || v('tick1') > 0;

  const gaugeO = v('gauge') * (1 - l0Out);
  const nTrain = Math.min(62, Math.floor(train * 62));
  const gaugeFill = lerp(nTrain / 62, 49 / 62, smooth(cut));

  // close-up (line 7): screen positions of the zoomed bead
  const zb = toS(slotX(5), BY);
  const keyR = smooth(v('keyR'));
  const keyG = smooth(v('keyG'));
  const vals = smooth(v('vals'));
  const l7Out = v('l7Out');
  const l7 = clamp01((cam.k - 1.6) / 1.2) * (1 - l7Out) * (v('l6Out') > 0.5 ? 1 : 0);
  const angOf = (p: number) => ((p * 15 - 90) * Math.PI) / 180;

  return (
    <g transform="translate(0,44)">
      <Camera {...cam}>
        <CastDefs uid={UID} />

        {/* ── the tray ─────────────────────────────────────────────── */}
        {trayO > 0.01 && (
          <g opacity={trayO}>
            <rect
              x={lerp(TRAY.x0 + 500, TRAY.x0, smooth(v('tray')))}
              y={TRAY.y0}
              width={lerp(40, TRAY.x1 - TRAY.x0, smooth(v('tray')))}
              height={TRAY.y1 - TRAY.y0}
              rx={18}
              fill="#121722"
              stroke="#4a5570"
              strokeWidth={3}
            />
            {Array.from({ length: 49 }, (_, k) => (
              <rect key={k} x={slotX(k) - 11} y={BY - 19} width={22} height={38} rx={10} fill="#0b0f17" opacity={smooth(v('tray'))} />
            ))}
          </g>
        )}
        {/* the gate between the tray and the unfinished block (line 2) */}
        {v('gate') * (1 - commit) > 0.01 && (
          <g opacity={v('gate') * (1 - commit)}>
            <rect x={1104} y={TRAY.y0 - 4} width={8} height={TRAY.y1 - TRAY.y0 + 8} rx={4} fill={WRONG} />
          </g>
        )}

        {/* ── reading lines from the block to the history (line 2) ─── */}
        {v('reads') * (1 - v('l2Out')) > 0.01 &&
          [0, 1, 2, 3].map((j) => {
            const x0 = blockX(j);
            const x1 = slotX(0);
            const y = BY - 40;
            const d = `M ${x0} ${y} C ${x0 - 200} ${y - 170 - j * 8}, ${x1 + 200} ${y - 170 - j * 8}, ${x1} ${y - 14}`;
            const L = 1300;
            return (
              <path key={j} d={d} fill="none" stroke={GOLD_LIT} strokeWidth={2.5} opacity={0.75 * (1 - v('l2Out'))} strokeDasharray={L} strokeDashoffset={L * (1 - v('reads'))} />
            );
          })}

        {/* ── position connectors (line 6) ───────────────────────────── */}
        {posRuler > 0.01 && (
          <g opacity={posRuler}>
            <line x1={posX(0) - 10} y1={POS_Y} x2={posX(0) - 10 + (posX(64) - posX(0) + 20) * v('posRuler')} y2={POS_Y} stroke={SOFT} strokeWidth={3} />
            {beads
              .filter((b) => b.key === 'ref' || b.key.startsWith('a') || (b.key.startsWith('r') && Number(b.key.slice(1)) >= 4) || b.key.startsWith('b') || b.key.startsWith('c'))
              .map((b) => {
                let p = 0;
                let col = GOLD;
                if (b.key === 'ref') p = 0;
                else if (b.key.startsWith('a')) p = 1 + Number(b.key.slice(1));
                else if (b.key.startsWith('r')) {
                  const i = Number(b.key.slice(1)) - 4; // 0..39 → frames 17..56
                  p = 17 + i - 4 * shiftPos;
                  col = BLUE_LIT;
                } else if (b.key.startsWith('b')) {
                  const j = Number(b.key.slice(1)); // frames 57..60
                  p = 57 + j - 4 * shiftPos;
                  col = BLUE_LIT;
                } else {
                  const j = Number(b.key.slice(1)); // frames 61..64
                  p = 61 + j - 4 * stuck;
                  col = stuck > 0.5 ? IMG_LIT : WRONG;
                }
                const mx = posX(p);
                const u = clamp01((v('posRuler') * 1.2 - (b.x - X0) / 1300) * 3);
                return (
                  <g key={`p${b.key}`} opacity={u}>
                    <line x1={b.x} y1={BY + BEAD_H / 2 + 4} x2={mx} y2={POS_Y - 6} stroke={col} strokeWidth={1.4} opacity={0.55} />
                    <path d={`M ${mx} ${POS_Y - 7} L ${mx + 6} ${POS_Y} L ${mx} ${POS_Y + 7} L ${mx - 6} ${POS_Y} Z`} fill={col} />
                  </g>
                );
              })}
            {v('horizon') > 0.01 && (
              <g opacity={v('horizon')}>
                <line x1={HORIZON_X} y1={POS_Y - 40} x2={HORIZON_X} y2={POS_Y + 48} stroke={WRONG} strokeWidth={4} strokeDasharray="8 6" />
              </g>
            )}
          </g>
        )}

        {/* ── the beads ─────────────────────────────────────────────── */}
        {beads.map((b) => {
          const slot = b.slot ?? -1;
          const pk = slot >= 0 && slot < 49 ? PERTURB[slot] : 0;
          const pa = pk > 0 && (b.kind === 'blue' || b.kind === 'gold') && slot > 0 ? pert[pk] : 0;
          return (
            <g key={b.key}>
              {pk === 3 && pa > 0.01 && (
                <g opacity={pa * b.o}>
                  <rect x={b.x - BEAD_W / 2 - 4} y={b.y - BEAD_H / 2 - 3} width={BEAD_W + 8} height={BEAD_H + 6} rx={12} fill={BLUE} opacity={0.35} />
                  <rect x={b.x - BEAD_W / 2 - 8} y={b.y - BEAD_H / 2 - 6} width={BEAD_W + 16} height={BEAD_H + 12} rx={16} fill={BLUE} opacity={0.18} />
                </g>
              )}
              <Bead
                uid={UID}
                x={b.x}
                y={b.y}
                kind={b.kind}
                opacity={b.o * (pk === 3 ? 1 - 0.45 * pa : 1)}
                noise={b.noise ?? 0}
                step={step}
                seed={b.key.length * 13 + (b.key.charCodeAt(1) || 0)}
                rTile={b.rT ?? 0}
              />
              {pk === 1 && pa > 0.01 && <rect x={b.x - BEAD_W / 2} y={b.y - BEAD_H / 2} width={BEAD_W} height={BEAD_H} rx={BEAD_W * 0.45} fill="#ffffff" opacity={0.55 * pa * b.o} />}
              {pk === 2 && pa > 0.01 && (
                <g opacity={pa * b.o}>
                  <Speckle x={b.x - BEAD_W / 2 + 2} y={b.y - BEAD_H / 2 + 3} w={BEAD_W - 4} h={BEAD_H - 6} amount={1} seed={slot * 3 + 1} step={step} n={8} r={1.8} />
                </g>
              )}
            </g>
          );
        })}

        {/* the reference's text card (line 1) */}
        {v('textCard') * (1 - v('l1Out')) > 0.01 && (
          <g opacity={v('textCard') * (1 - v('l1Out'))}>
            <rect x={slotX(0) - 20} y={lerp(BY + 70, BY + 34, smooth(v('textCard')))} width={40} height={20} rx={4} fill="#e9edf3" stroke="#9aa4b4" strokeWidth={1} />
            <rect x={slotX(0) - 15} y={lerp(BY + 70, BY + 34, smooth(v('textCard'))) + 5} width={28} height={3} rx={1.5} fill="#6b7588" />
            <rect x={slotX(0) - 15} y={lerp(BY + 70, BY + 34, smooth(v('textCard'))) + 11} width={18} height={3} rx={1.5} fill="#6b7588" />
          </g>
        )}
        {/* lock on the reference (line 8) */}
        {v('refLock') > 0.01 && <ellipse cx={slotX(0)} cy={BY} rx={30} ry={40} fill={`url(#${UID}-glow-gold)`} opacity={v('refLock')} />}
        <Lock x={slotX(0)} y={BY - BEAD_H / 2 - 30} size={22} opacity={v('refLock')} color="#e6eaf0" />

        {/* the gaze of the model over imperfect history (line 8) */}
        {v('gaze') > 0.01 && v('gaze') < 0.999 && (
          <g>
            <rect x={lerp(1110, 60, v('gaze')) - 30} y={TRAY.y0 - 8} width={60} height={TRAY.y1 - TRAY.y0 + 16} rx={14} fill={`url(#${UID}-glow-white)`} opacity={bump(v('gaze'))} />
          </g>
        )}

        {/* ── the close-up of one bead (line 7) ──────────────────────── */}
        {l7 > 0.01 && (
          <g opacity={l7}>
            <rect x={slotX(5) - BEAD_W / 2 - 3} y={BY - BEAD_H / 2 - 3} width={BEAD_W + 6} height={BEAD_H + 6} rx={12} fill="none" stroke="#ffffff" strokeWidth={1.2} />
          </g>
        )}
      </Camera>

      {/* ── screen-space words and parts ───────────────────────────────── */}

      {/* line 0 */}
      {gaugeO > 0.01 && (
        <g opacity={gaugeO}>
          <rect x={1166} y={62} width={34} height={124} rx={10} fill="#121722" stroke={gaugeFill > 0.97 && cut < 0.5 ? WRONG : '#4a5570'} strokeWidth={3} />
          <rect x={1171} y={67 + 114 * (1 - gaugeFill)} width={24} height={114 * gaugeFill} rx={7} fill={gaugeFill > 0.9 && cut < 0.5 ? WRONG : BLUE_LIT} />
          <Label x={1148} y={134} size={28} anchor="end" color={SOFT}>memory</Label>
        </g>
      )}
      <Label x={60} y={150} size={30} anchor="start" opacity={v('growLabel') * (1 - l0Out)}>
        every frame kept → <tspan fill={WRONG}>memory keeps growing</tspan>
      </Label>
      <Label x={60} y={150} size={30} anchor="start" opacity={v('fixedLabel') * (1 - l0Out)}>
        a <tspan fill={SOFT}>fixed-size</tspan> tray instead
      </Label>

      {/* line 1: the reference up close */}
      {(() => {
        const o = (1 - v('l1Out')) * clamp01((cam.k - 1.5) / 1.2) * (v('l2Out') > 0 ? 0 : 1);
        if (o <= 0.01 || v('refDrop') < 0.01) return null;
        const b = toS(slotX(0), BY);
        const g = toS(slotX(0), BY - BEAD_H / 2 - BEAD_W * 0.52);
        const t = toS(slotX(0), BY + 44);
        return (
          <g opacity={o}>
            <Label x={b.x + 70} y={b.y - 150} size={32} anchor="start" color={GOLD} opacity={v('refTag')}>
              reference: frame 0
            </Label>
            <line x1={g.x + 24} y1={g.y} x2={b.x + 62} y2={g.y} stroke={GEO_LIT} strokeWidth={2.5} opacity={v('rg')} />
            <Label x={b.x + 72} y={g.y + 10} size={30} anchor="start" opacity={v('rg')}>
              <tspan fill={GEO_LIT}>G</tspan> = geometry
            </Label>
            <line x1={b.x + 18} y1={b.y} x2={b.x + 62} y2={b.y} stroke={IMG_LIT} strokeWidth={2.5} opacity={v('rg')} />
            <Label x={b.x + 72} y={b.y + 10} size={30} anchor="start" opacity={v('rg')}>
              <tspan fill={IMG_LIT}>R</tspan> = image
            </Label>
            <Label x={b.x + 72} y={t.y + 10} size={30} anchor="start" opacity={v('textCard')}>
              text
            </Label>
          </g>
        );
      })()}

      {/* line 2 */}
      {(() => {
        const o = 1 - v('l2Out');
        return (
          <g>
            <BraceH x0={blockX(0) - 10} x1={blockX(3) + 10} y={194} opacity={v('blockIn') * o} />
            <Label x={1166} y={170} size={28} opacity={v('blockIn') * o}>block: 4 frames</Label>
            <Label x={600} y={112} size={28} color={GOLD_LIT} opacity={v('reads') * o}>reads the history</Label>
            <Label x={1206} y={RULER_Y + 30} size={28} anchor="end" opacity={v('gate') * o}>
              unfinished: <tspan fill={WRONG}>kept out</tspan>
            </Label>
          </g>
        );
      })()}

      {/* line 3 */}
      {(() => {
        const o = 1 - v('l3Out');
        const n = 1 + Math.round(4 * commit);
        return (
          <g>
            <Label x={60} y={168} size={30} anchor="start" opacity={v('committedLabel') * o}>
              committed: 1 + 4 = <tspan fill={BLUE_LIT}>{n}</tspan> frames
            </Label>
            <Label x={60} y={RULER_Y + 24} size={28} anchor="start" opacity={v('saved') > 0 ? clamp01(v('saved') * 3) * o : 0}>
              <tspan fill={IMG_LIT}>image</tspan> + <tspan fill={GEO_LIT}>geometry</tspan> saved together
            </Label>
            <Label x={60} y={RULER_Y + 58} size={24} anchor="start" color={DIM} weight={500} opacity={v('gloss') * o}>
              keys and values: what a frame saves for later frames
            </Label>
            {v('saved') > 0.01 &&
              v('saved') < 0.999 &&
              [1, 2, 3, 4].map((sl) => {
                const u = stag(v('saved'), sl - 1, 4, 1.5);
                return (
                  <g key={sl} opacity={bump(u)}>
                    <rect x={slotX(sl) - 13} y={BY - BEAD_H / 2 - 22} width={26} height={BEAD_H + 26} rx={12} fill="none" stroke="#ffffff" strokeWidth={2.5} />
                  </g>
                );
              })}
            <Label x={1166} y={160} size={28} opacity={v('nextIn') * o}>next block</Label>
            {v('nextIn') * o > 0.01 && (
              <g opacity={v('nextIn') * o}>
                <line x1={1166} y1={172} x2={1166} y2={206} stroke={SOFT} strokeWidth={3} />
                <path d={arrowHead(1166, 210, Math.PI / 2, 10)} fill="none" stroke={SOFT} strokeWidth={3} />
              </g>
            )}
          </g>
        );
      })()}

      {/* line 4 and 5: ticker, braces, the sum */}
      {ticker && (
        <Label x={1206} y={84} size={30} anchor="end" family={mono} color={SOFT} opacity={1 - v('l6Out') * 0 - (v('trueLabel') > 0.5 ? 1 : 0)}>
          frame {tick}
        </Label>
      )}
      <Label x={1206} y={84} size={28} anchor="end" opacity={v('trueLabel') * (1 - v('l6Out'))}>
        true frame: <tspan fill={IMG_LIT}>61</tspan> and counting
      </Label>
      {(() => {
        const o4 = 1 - v('l4Out');
        const o5 = 1 - v('l5Out');
        return (
          <g>
            <BraceH x0={slotX(0) - 9} x1={slotX(4) + 9} y={194} color={GOLD} opacity={v('sinkBrace') * o5} />
            <Label x={60} y={140} size={28} anchor="start" color={GOLD} opacity={v('sinkBrace') * o4}>sink: the first 5</Label>
            <Label x={60} y={170} size={24} anchor="start" opacity={v('sinkBrace') * o4}>kept for good</Label>
            <BraceH x0={slotX(5) - 9} x1={slotX(48) + 9} y={194} color={BLUE_LIT} opacity={v('recentBrace') * o5} />
            <Label x={slotX(26.5)} y={170} size={28} color={BLUE_LIT} opacity={v('recentBrace') * o5}>recent: 44 frames</Label>
            <Label x={slotX(26.5)} y={108} size={64} weight={800} opacity={v('sum') * o5}>
              <tspan fill={GOLD}>5</tspan> + <tspan fill={BLUE_LIT}>44</tspan> = 49
            </Label>
            <Label x={1206} y={170} size={28} anchor="end" color={IMG_LIT} opacity={v('outside') * o4}>current block: outside</Label>
            {v('outside') * o4 > 0.01 && (
              <rect x={blockX(0) - 16} y={TRAY.y0} width={blockX(3) - blockX(0) + 32} height={TRAY.y1 - TRAY.y0} rx={16} fill="none" stroke={IMG_LIT} strokeWidth={3} strokeDasharray="8 6" opacity={v('outside') * o4} />
            )}
            {/* line 5 words */}
            <Label x={60} y={140} size={28} anchor="start" opacity={smooth(clamp01(evict * 3)) * o5}>
              4 oldest leave, <tspan fill={GEO_LIT}>geometry too</tspan>
            </Label>
            <Label x={60} y={172} size={26} anchor="start" color={WRONG} opacity={clamp01(evict * 2 - 0.6) * o5}>gone for good</Label>
            <Label x={60} y={RULER_Y + 64} size={28} anchor="start" color={GOLD} opacity={v('sinkStay') * o5}>sink: stays</Label>
            {v('sinkStay') * o5 > 0.01 && (
              <rect x={slotX(0) - 14} y={TRAY.y0 + 4} width={slotX(4) - slotX(0) + 28} height={TRAY.y1 - TRAY.y0 - 8} rx={14} fill="none" stroke={GOLD} strokeWidth={3} opacity={v('sinkStay') * o5} />
            )}
          </g>
        );
      })()}

      {/* top ruler: true frame numbers */}
      {(() => {
        const o = v('rulerTop') * (1 - v('l6Out'));
        if (o <= 0.01) return null;
        const after = shift > 0.5;
        const recentText = after ? '17–60' : '13–56';
        const blockText = block3 > 0.5 ? '61–64' : '57–60';
        const blockO = block3 > 0.5 ? block3 : 1 - commit2;
        return (
          <g opacity={o}>
            <Label x={slotX(2)} y={RULER_Y} size={24} color={GOLD}>0–4</Label>
            <Label x={slotX(26.5)} y={RULER_Y} size={24} color={BLUE_LIT}>frames {recentText}</Label>
            <Label x={blockX(1.5)} y={RULER_Y} size={24} color={IMG_LIT} opacity={blockO}>{blockText}</Label>
          </g>
        );
      })()}

      {/* line 6: rotary positions */}
      {posRuler > 0.01 &&
        (() => {
          const recentPos = shiftPos > 0.5 ? '13–56' : '17–60';
          const blockPos = stuck > 0.5 ? '57–60' : '61–64';
          return (
            <g opacity={posRuler}>
              <Label x={60} y={POS_Y - 18} size={24} anchor="start" color={DIM} weight={500}>position</Label>
              <Label x={posX(2)} y={POS_LABEL_Y + 8} size={24} color={GOLD}>0–4</Label>
              <Label x={posX(lerp(38.5, 34.5, shiftPos))} y={POS_LABEL_Y + 8} size={24} color={BLUE_LIT}>{recentPos}</Label>
              <Label x={posX(lerp(62.5, 58.5, stuck))} y={POS_LABEL_Y + 8} size={24} color={stuck > 0.5 ? IMG_LIT : WRONG}>{blockPos}</Label>
              <Label x={HORIZON_X + 10} y={POS_Y + 82} size={26} anchor="end" color={WRONG} opacity={v('horizon')}>
                training horizon: 61 frames
              </Label>
              <Label x={640} y={150} size={30} opacity={stuck}>
                position label: stuck at <tspan fill={IMG_LIT}>57</tspan>
              </Label>
              <Label x={640} y={106} size={56} weight={800} opacity={stuck}>
                61 − 4 = <tspan fill={IMG_LIT}>57</tspan>
              </Label>
            </g>
          );
        })()}

      {/* line 7: the close-up of frame 17 */}
      {l7 > 0.01 &&
        (() => {
          const gC = { x: zb.x - 200, y: zb.y - 80 };
          const rC = { x: zb.x - 200, y: zb.y + 70 };
          const vG = { x: zb.x + 190 - 60 * vals, y: gC.y };
          const vR = { x: zb.x + 190 - 60 * vals, y: rC.y };
          const posNow = Math.round(lerp(17, 13, keyR));
          const tileSz = 76;
          const needle = (c: { x: number; y: number }, u: number, color: string) => {
            const a = lerp(angOf(17), angOf(13), u);
            return (
              <g>
                <circle cx={c.x} cy={c.y} r={30} fill="none" stroke="#0b0f16" strokeOpacity={0.35} strokeWidth={2} />
                <line x1={c.x} y1={c.y} x2={c.x + Math.cos(a) * 30} y2={c.y + Math.sin(a) * 30} stroke="#0b0f16" strokeWidth={6} strokeLinecap="round" />
                <circle cx={c.x + Math.cos(a) * 30} cy={c.y + Math.sin(a) * 30} r={5} fill={color} stroke="#0b0f16" strokeWidth={2} />
                <circle cx={c.x} cy={c.y} r={5} fill="#0b0f16" />
              </g>
            );
          };
          return (
            <g opacity={l7}>
              <Label x={zb.x} y={zb.y - 128} size={30}>frame 17</Label>
              <Label x={zb.x} y={zb.y + 100} size={28}>
                position {posNow === 17 ? '17' : `17 → ${posNow}`}
              </Label>
              {/* key tiles: G above, R below, each with its key needle */}
              <line x1={gC.x + tileSz / 2} y1={gC.y} x2={zb.x - 22} y2={zb.y - 60} stroke={GEO_LIT} strokeWidth={2} opacity={0.7} />
              <line x1={rC.x + tileSz / 2} y1={rC.y} x2={zb.x - 22} y2={zb.y + 10} stroke={IMG_LIT} strokeWidth={2} opacity={0.7} />
              <rect x={gC.x - tileSz / 2} y={gC.y - tileSz / 2} width={tileSz} height={tileSz} rx={12} fill={GEO} stroke={GEO_LIT} strokeWidth={3} />
              {/* the geometry content: the true frame's blob, in small */}
              <ellipse cx={gC.x + 12} cy={gC.y + 10} rx={20} ry={18} fill="#0f6e69" opacity={0.6 + 0.4 * v('content')} />
              {needle(gC, keyG, GEO_LIT)}
              <rect x={rC.x - tileSz / 2} y={rC.y - tileSz / 2} width={tileSz} height={tileSz} rx={12} fill={IMG} stroke={IMG_LIT} strokeWidth={3} />
              {needle(rC, keyR, IMG_LIT)}
              <Label x={gC.x - tileSz / 2 - 14} y={gC.y + 10} size={34} anchor="end" weight={800} color={GEO_LIT}>G</Label>
              <Label x={rC.x - tileSz / 2 - 14} y={rC.y + 10} size={34} anchor="end" weight={800} color={IMG_LIT}>R</Label>
              <Label x={zb.x - 84} y={gC.y - 64} size={28} anchor="end" opacity={keyR > 0.01 ? 1 : 0}>
                keys turn to the new position
              </Label>
              <Label x={gC.x - 64} y={rC.y + 80} size={26} anchor="start" color={GEO_LIT} opacity={v('geoIncl')}>
                geometry too
              </Label>
              {/* values: they only slide */}
              {[vG, vR].map((c, k) => (
                <g key={k} opacity={v('vals') > 0 ? 1 : 0.0001 + clamp01(keyR * 3)}>
                  <line x1={zb.x + 100} y1={c.y} x2={zb.x + 220} y2={c.y} stroke={SOFT} strokeWidth={2} strokeDasharray="4 6" opacity={0.6} />
                  <rect x={c.x - 18} y={c.y - 18} width={36} height={36} rx={18} fill={k === 0 ? GEO : IMG} stroke="#ffffff" strokeWidth={2.5} />
                  <line x1={c.x - 10} y1={c.y} x2={c.x + 10} y2={c.y} stroke="#0b0f16" strokeWidth={4} strokeLinecap="round" />
                </g>
              ))}
              <Label x={zb.x + 92} y={gC.y - 64} size={28} anchor="start" opacity={v('vals')}>
                values only slide
              </Label>
              <Label x={zb.x + 160} y={rC.y + 80} size={26} opacity={v('content')}>
                content: <tspan fill={GEO_LIT}>still the true frame</tspan>
              </Label>
            </g>
          );
        })()}

      {/* line 8 */}
      {(() => {
        const items: { k: number; word: string; o: number }[] = [
          { k: 1, word: 'contrast', o: v('pC') },
          { k: 2, word: 'noise', o: v('pN') },
          { k: 3, word: 'blur', o: v('pB') },
          { k: 0, word: 'left alone', o: v('alone') },
        ];
        return (
          <g>
            <Label x={60} y={112} size={26} anchor="start" color={DIM} weight={500} opacity={v('trainLabel')}>
              in training, old frames get
            </Label>
            {items.map(({ k, word, o }, idx) => {
              const sl = k === 0 ? PERTURB.findIndex((pv, s2) => pv === 0 && s2 > 30) : firstOf(k);
              if (sl < 0 || o <= 0.01) return null;
              const x = slotX(sl < 9 ? sl : sl - 4 * 0) ;
              const lx = 200 + idx * 250;
              return (
                <g key={word} opacity={o}>
                  <line x1={lx} y1={170} x2={x} y2={BY - BEAD_H / 2 - 22} stroke={SOFT} strokeWidth={2} opacity={0.7} />
                  <Label x={lx} y={160} size={28} color={k === 0 ? SOFT : INK}>{word}</Label>
                </g>
              );
            })}
            <Label x={60} y={RULER_Y + 30} size={30} anchor="start" color={GOLD} opacity={v('refLock')}>
              reference: never changed
            </Label>
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
