// The Fighter Stays Down, chapter 3: one red fighter on his gray box. The paint copies it, the proxy is used only early,
// and his memory of standing fights the engine's "down".
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  BAD,
  BOOK,
  FH,
  FW,
  Fighter,
  GRAY,
  GrayBox,
  INK,
  Label,
  MONO,
  MUTED,
  RED,
  Scrubber,
  Shot,
  Tag,
  World,
  boxTop,
  clamp,
  fighterJoints,
  lerp,
  mix,
  smooth,
  toStage,
  view,
} from './cast';
import type { Frame, Pose, View } from './cast';

const voice = voiceTrack(recording);
const ID = `${BOOK}-3`;
const RX = -0.9;

const frameInterp = (a: Frame, b: Frame) => (u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  k: lerp(a.k, b.k, u),
});
const BIG: Frame = { x: 150, y: 22, k: 0.92 };
const CORNER: Frame = { x: 40, y: 40, k: 0.3 };
const LANE: Frame = { x: 40, y: 104, k: 0.7 };

// ticks for the twenty denoising steps
const TICK_X0 = 330;
const TICK_DX = 30;
const TICK_Y = 482;

// the scores, as bars to scale on 0 to 100, one row per setting; under each name, the twenty rounds with the stand-in's lit
const BASE_X = 540;
const PX = 6; // pixels per point
const ROW_Y = [214, 314, 414];
const BAR_H = 50;
const SETTINGS = [
  { value: 85.82, shown: '86', name: 'early only', on: (i: number) => i < 5 },
  { value: 74.25, shown: '74', name: 'late only', on: (i: number) => i >= 15 },
  { value: 80.94, shown: '81', name: 'always on', on: () => true },
];

// visual memory: three frames, newest on top
const MEM_X = 890;
// the plate for "engine: down ≠ memory: standing", centred above the lane frame
const MM_X = 360;
const MM_Y = 66;
const MEM_K = 0.23;
const MEM_Y = [112, 222, 332];

// the static: dots that settle first into the box, then into the fighter
const N_DOTS = 340;
type Seg = { a: string; b: string; w: number; c: string };
const SEGS: Seg[] = [
  { a: 'hip', b: 'neck', w: 0.32, c: RED },
  { a: 'hip', b: 'neck', w: 0.32, c: RED },
  { a: 'hip', b: 'neck', w: 0.32, c: RED },
  { a: 'head', b: 'head', w: 0.12, c: '#e2a77c' },
  { a: 'hip', b: 'kneeB', w: 0.14, c: '#4a4152' },
  { a: 'kneeB', b: 'footB', w: 0.14, c: '#4a4152' },
  { a: 'hip', b: 'kneeF', w: 0.14, c: '#4a4152' },
  { a: 'kneeF', b: 'footF', w: 0.14, c: '#4a4152' },
  { a: 'shB', b: 'elB', w: 0.1, c: RED },
  { a: 'elB', b: 'fiB', w: 0.1, c: RED },
  { a: 'shF', b: 'elF', w: 0.1, c: RED },
  { a: 'elF', b: 'fiF', w: 0.1, c: RED },
];
const rand = mulberry32(2612);
const gauss = gaussian(rand);
const DOTS = Array.from({ length: N_DOTS }, () => ({
  seg: Math.floor(rand() * SEGS.length),
  t: rand(),
  off: rand() * 2 - 1,
  u: rand(),
  w: rand(),
  face: rand() < 0.6 ? 0 : 1,
  gx: gauss() * 170,
  gy: gauss() * 110,
  ph: rand() * Math.PI * 2,
  sp: 4 + rand() * 6,
}));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const fade = tl.channel('fade', 0);
  const frame = tl.channel<Frame>('frame', BIG, frameInterp);
  const pan = tl.channel('pan', 0);
  const clock = tl.channel('clock', 1.5);
  const dim = tl.channel('dim', 0);
  const paint = tl.channel('paint', 1);
  const fall = tl.channel('fall', 0);
  const stiff = tl.channel('stiff', 0);
  const fling = tl.channel('fling', 0);
  const tip = tl.channel('tip', 0);
  const down = tl.channel('down', 0);
  const boxOp = tl.channel('boxOp', 1);
  const copiedLbl = tl.channel('copiedLbl', 0);
  const manq = tl.channel('manq', 0);
  const film = tl.channel('film', 1);
  const facets = tl.channel('facets', 0);
  const finerLbl = tl.channel('finerLbl', 0);
  const noise = tl.channel('noise', 0);
  const ticks = tl.channel('ticks', 0);
  const step = tl.channel('step', 0);
  const proxyGlow = tl.channel('proxyGlow', 0);
  const stepsLbl = tl.channel('stepsLbl', 0);
  const firstLbl = tl.channel('firstLbl', 0);
  const refs = tl.channel('refs', 0);
  const earlyLbl = tl.channel('earlyLbl', 0);
  const lateLbl = tl.channel('lateLbl', 0);
  const axis = tl.channel('axis', 0);
  const barE = tl.channel('barE', 0);
  const barA = tl.channel('barA', 0);
  const barL = tl.channel('barL', 0);
  const rows = tl.channel('rows', 0);
  const bracket = tl.channel('bracket', 0);
  const swatch = tl.channel('swatch', 0);
  const wizard = tl.channel('wizard', 0);
  const longer = tl.channel('longer', 0);
  const mem = tl.channel('mem', 0);
  const memLbl = tl.channel('memLbl', 0);
  const jacketPulse = tl.channel('jacketPulse', 0);
  const ghost = tl.channel('ghost', 0);
  const ghostFly = tl.channel('ghostFly', 0);
  const mismatch = tl.channel('mismatch', 0);
  const line = tl.channel('line', 0);
  const stateLbl = tl.channel('stateLbl', 0);
  const lookLbl = tl.channel('lookLbl', 0);
  const mask = tl.channel('mask', 0);
  const drift = tl.channel('drift', 0);
  const send = tl.channel('send', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(fade, 1, { at: 0, dur: 1.2, ease: ease.enter });
  const cut = (at: number, reset: (t: number) => void) => {
    tl.tween(dim, 1, { at, dur: 0.2, ease: ease.linear });
    reset(at + 0.22);
    tl.tween(dim, 0, { at: at + 0.24, dur: 0.36, ease: ease.enter });
  };

  // 0 — early models copied the flat gray look; later, its stiff motion
  tl.tween(clock, 3, { at: 0.4, dur: 7.6, ease: ease.linear });
  tl.tween(copiedLbl, 1, { at: voice.on(0, 'copied'), dur: 0.5, ease: ease.enter });
  tl.tween(paint, 0, { at: voice.on(0, 'flat') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(paint, 1, { at: voice.on(0, 'training'), dur: 0.9, ease: ease.move });
  tl.tween(stiff, 1, { at: voice.on(0, 'stiff') - 0.1, dur: 0.35, ease: ease.move });
  tl.tween(clock, 4, { at: 8.0, dur: voice.on(0, 'placeholder') - 8.0, ease: ease.linear });
  tl.tween(fall, 1, { at: voice.on(0, 'placeholder'), dur: 0.55, ease: (u) => u * u });
  tl.tween(tip, 1, { at: voice.on(0, 'placeholder'), dur: 0.55, ease: (u) => u * u });
  tl.tween(down, 1, { at: voice.on(0, 'placeholder') + 0.32, dur: 0.15, ease: ease.linear });
  tl.tween(pan, 1, { at: voice.on(0, 'placeholder') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(clock, 4.8, { at: voice.after(0, 'motion'), dur: 1.5, ease: ease.linear });

  // 1 — a finer stand-in pins more down, leaves less to paint, and shows through
  cut(voice.at(1) - 0.2, (t) => {
    [fall, tip, down, stiff, pan].forEach((c) => tl.set(c, 0, t));
    tl.set(clock, 1.0, t);
    tl.set(copiedLbl, 0, t);
  });
  tl.tween(clock, 3.2, { at: voice.at(1) + 0.5, dur: 8, ease: ease.linear });
  tl.tween(boxOp, 0, { at: voice.on(1, 'finer'), dur: 0.5, ease: ease.move });
  tl.tween(manq, 1, { at: voice.on(1, 'finer'), dur: 0.6, ease: ease.move });
  tl.tween(finerLbl, 1, { at: voice.on(1, 'finer'), dur: 0.5, ease: ease.enter });
  tl.tween(film, 0.3, { at: voice.on(1, 'leaves'), dur: 1.0, ease: ease.move });
  tl.tween(facets, 1, { at: voice.on(1, 'own') - 0.1, dur: 0.7, ease: ease.enter });

  // 2 — one fix is timing: twenty denoising steps, and the proxy guides only the first five
  tl.tween(finerLbl, 0, { at: voice.at(2) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(manq, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(facets, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(film, 1, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(boxOp, 1, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(clock, 4, { at: voice.at(2), dur: voice.on(2, 'timing') + 0.2 - voice.at(2), ease: ease.linear });
  tl.tween(tip, 1, { at: voice.on(2, 'timing') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(fall, 1, { at: voice.on(2, 'timing') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(fling, 1, { at: voice.on(2, 'timing') + 0.4, dur: 0.7, ease: ease.enter });
  tl.tween(down, 1, { at: voice.on(2, 'timing') + 0.5, dur: 0.3, ease: ease.move });
  tl.tween(pan, 1, { at: voice.on(2, 'timing') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(noise, 1, { at: voice.on(2, 'static') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(stiff, 1, { at: voice.on(2, 'static') + 0.8, dur: 0.1, ease: ease.linear });
  tl.tween(fling, 0, { at: voice.on(2, 'static') + 0.8, dur: 0.1, ease: ease.linear });
  tl.tween(ticks, 1, { at: voice.on(2, 'twenty') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(stepsLbl, 1, { at: voice.on(2, 'twenty'), dur: 0.5, ease: ease.enter });
  tl.tween(proxyGlow, 1, { at: voice.on(2, 'stand-in') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(step, 5, { at: voice.on(2, 'stand-in') - 0.1, dur: voice.after(2, 'five') - voice.on(2, 'stand-in') + 0.1, ease: ease.linear });
  tl.tween(firstLbl, 1, { at: voice.on(2, 'first') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 — the proxy is dropped; portraits and text stay; the surfaces finish
  tl.tween(proxyGlow, 0, { at: voice.on(3, 'dropped'), dur: 0.5, ease: ease.move });
  tl.tween(boxOp, 0, { at: voice.on(3, 'dropped'), dur: 0.6, ease: ease.move });
  tl.tween(refs, 1, { at: voice.on(3, 'text') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(swatch, 1, { at: voice.on(3, 'look') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(step, 20, { at: voice.on(3, 'dropped') + 0.3, dur: voice.after(3, 'there') - voice.on(3, 'dropped') - 0.6, ease: ease.linear });
  tl.tween(earlyLbl, 1, { at: voice.on(3, 'layout'), dur: 0.5, ease: ease.enter });
  tl.tween(lateLbl, 1, { at: voice.on(3, 'surfaces'), dur: 0.5, ease: ease.enter });
  tl.tween(stiff, 0, { at: voice.on(3, 'finishes'), dur: 1.4, ease: ease.move });
  tl.tween(fling, 1, { at: voice.on(3, 'finishes'), dur: 1.4, ease: ease.move });
  tl.tween(clock, 4.6, { at: voice.at(3), dur: 9, ease: ease.linear });

  // 4, 5 — a model-judged average out of a hundred: about 86 early only, 74 late only, 81 always on (on longer).
  // Each bar is full as its number begins.
  const t4 = voice.at(4);
  [ticks, stepsLbl, firstLbl, refs, swatch, earlyLbl, lateLbl].forEach((c) => tl.tween(c, 0, { at: t4 - 0.3, dur: 0.5, ease: ease.move }));
  tl.tween(frame, CORNER, { at: t4 - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(axis, 1, { at: voice.on(4, 'mark') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(rows, 1, { at: voice.on(4, 'early') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(barE, 1, { at: voice.on(4, 'eighty-six') - 0.75, dur: 0.7, ease: ease.move });
  tl.tween(rows, 2, { at: voice.on(5, 'late') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bracket, 1, { at: voice.on(5, 'just as many rounds') - 0.05, dur: 0.7, ease: ease.draw });
  tl.tween(barL, 1, { at: voice.on(5, 'seventy-four') - 0.75, dur: 0.7, ease: ease.move });
  tl.tween(rows, 3, { at: voice.on(5, 'always') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(barA, 1, { at: voice.on(5, 'eighty-one') - 0.7, dur: 0.65, ease: ease.move });
  tl.tween(longer, 1, { at: voice.on(5, 'on longer') - 0.1, dur: 0.5, ease: ease.pop });

  // 6 — a live game: the model keeps what it drew as visual memory
  const t6 = voice.at(6);
  [axis, rows, barE, barL, barA, bracket, longer].forEach((c) => tl.tween(c, 0, { at: t6 - 0.3, dur: 0.5, ease: ease.move }));
  tl.tween(frame, LANE, { at: t6 - 0.2, dur: 1.0, ease: ease.move });
  cut(t6 + 0.2, (t) => {
    [fall, tip, down, fling, stiff, pan].forEach((c) => tl.set(c, 0, t));
    tl.set(boxOp, 1, t);
    tl.set(clock, 0.5, t);
  });
  tl.tween(clock, 3.4, { at: voice.on(6, 'live'), dur: 12, ease: ease.linear });
  tl.tween(send, 1, { at: voice.on(6, 'sends'), dur: 1.6, ease: ease.linear });
  tl.tween(mem, 1, { at: voice.on(6, 'short') - 0.05, dur: voice.after(6, 'keeps') - voice.on(6, 'short'), ease: ease.linear });
  tl.tween(memLbl, 1, { at: voice.on(6, 'visual'), dur: 0.5, ease: ease.enter });
  // "stay consistent": the memory frames light up, and the picture beside them keeps the same look
  tl.tween(jacketPulse, 1, { at: voice.on(6, 'consistent') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(jacketPulse, 0, { at: voice.on(6, 'consistent') + 0.8, dur: 0.7, ease: ease.move });

  // 7 — the memory remembers standing; old frames pull a downed fighter back up
  tl.tween(clock, 4, { at: voice.on(7, 'standing'), dur: voice.on(7, 'old') - voice.on(7, 'standing'), ease: ease.linear });
  tl.tween(fall, 1, { at: voice.on(7, 'old'), dur: 0.55, ease: ease.move });
  tl.tween(tip, 1, { at: voice.on(7, 'old'), dur: 0.55, ease: ease.move });
  tl.tween(fling, 0.7, { at: voice.on(7, 'old') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(down, 1, { at: voice.on(7, 'frames'), dur: 0.3, ease: ease.move });
  tl.tween(pan, 0.6, { at: voice.on(7, 'old'), dur: 0.9, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(7, 'pull') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(ghostFly, 1, { at: voice.on(7, 'pull') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(fall, 0.5, { at: voice.on(7, 'back'), dur: 0.9, ease: ease.move });
  tl.tween(fling, 0.2, { at: voice.on(7, 'back'), dur: 0.9, ease: ease.move });
  tl.tween(mismatch, 1, { at: voice.on(7, 'disagrees') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(clock, 4.8, { at: voice.after(7, 'frames'), dur: 6, ease: ease.linear });

  // 8 — the line: state decides what exists and happens; memory only how things look
  tl.tween(mismatch, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(line, 1, { at: voice.on(8, 'draws'), dur: 0.9, ease: ease.draw });
  tl.tween(stateLbl, 1, { at: voice.on(8, 'state'), dur: 0.5, ease: ease.enter });
  tl.tween(ghostFly, 2, { at: voice.on(8, 'what#2') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.on(8, 'what#2'), dur: 0.8, ease: ease.move });
  tl.tween(fall, 1, { at: voice.on(8, 'what#2') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(fling, 1, { at: voice.on(8, 'what#2') - 0.1, dur: 0.9, ease: ease.pop });
  tl.tween(lookLbl, 1, { at: voice.on(8, 'how') - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — one system masks an old look; the picture still drifts from the boxes over long runs
  tl.tween(wizard, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(mask, 1, { at: voice.on(9, 'hides'), dur: 0.8, ease: ease.move });
  tl.tween(drift, 1, { at: voice.on(9, 'drifts'), dur: 1.6, ease: ease.move });

  return {
    tl, life, fade, frame, pan, clock, dim, paint, fall, stiff, fling, tip, down, boxOp, copiedLbl, manq, film, facets,
    finerLbl, noise, ticks, step, proxyGlow, stepsLbl, firstLbl, refs, earlyLbl, lateLbl, axis, barE, barA, longer,
    mem, memLbl, jacketPulse, ghost, ghostFly, mismatch, line, stateLbl, lookLbl, mask, drift, send, barL, rows,
    bracket, swatch, wizard,
  };
}
const scene = buildScene();

function zoomView(pan: number, yaw: number): View {
  return view({ yaw, zoom: 1.75, fx: lerp(RX, RX - 0.95, pan), fy: lerp(0.86, 0.35, pan), fz: 0, cx: FW / 2, cy: FH / 2 + 18 });
}

/** the static: each dot starts as noise and heads for its place on the fighter's outline. By the fifth round the
 *  layout is fixed (every dot is in place); after that the painted surface takes over from the dots. */
function Static({ v, pose, step, noise, life }: { v: View; pose: Pose; step: number; noise: number; life: number }) {
  if (noise <= 0.01) return null;
  const { pts, s } = fighterJoints(v, RX, 1, pose);
  const form = smooth(step / 5);
  const spread = noise * Math.pow(1 - form, 1.3);
  const shown = clamp(noise * 1.3) * (1 - smooth((step - 6) / 6));
  if (shown <= 0.01) return null;
  return (
    <g opacity={shown}>
      {DOTS.map((d, i) => {
        const sg = SEGS[d.seg];
        const a = pts[sg.a];
        const b = pts[sg.b];
        const fx = lerp(a.x, b.x, d.t);
        const fy = lerp(a.y, b.y, d.t);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const half = sg.w * s * 0.5;
        const ox = sg.a === sg.b ? Math.cos(d.ph) * half * d.off : (-dy / len) * half * d.off;
        const oy = sg.a === sg.b ? Math.sin(d.ph) * half * d.off : (dx / len) * half * d.off;
        const j = 10 * Math.sin(life * d.sp + d.ph);
        const x = fx + ox + spread * (d.gx + j);
        const y = fy + oy + spread * (d.gy + j * 0.7);
        const c = mix('#d9dde4', '#b9bcc4', form);
        return <circle key={i} cx={x} cy={y} r={3.4} fill={c} />;
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const yaw = 0.1 * Math.sin(life * 0.09);
  const pan = s.get(scene.pan);
  const v = zoomView(pan, yaw);
  const frame = s.get(scene.frame);
  const phase = life * 2.4;
  const pose: Pose = { fall: s.get(scene.fall), fling: s.get(scene.fling), stiff: s.get(scene.stiff) };
  const tip = s.get(scene.tip);
  const down = s.get(scene.down);
  const noise = s.get(scene.noise);
  const step = s.get(scene.step);
  const film = s.get(scene.film);
  const drift = s.get(scene.drift) * 0.32;
  const pulse = s.get(scene.jacketPulse);
  const jacket = RED;
  // under the static the fighter is noise; by round 5 his layout is set (a flat gray shape), and his surface -- the
  // jacket's colour, the light -- keeps filling in up to round 20
  const figure = 1 - noise * (1 - smooth((step - 4) / 3));
  const surfaceP = noise > 0.01 ? smooth((step - 6) / 13) : 1;
  const filmP = noise > 0.01 ? lerp(0.55, 1, smooth((step - 5) / 9)) : 1;
  const lightP = noise > 0.01 ? lerp(0.12, 1, smooth((step - 8) / 12)) : 1;
  const boxOp = s.get(scene.boxOp);
  const proxyGlow = s.get(scene.proxyGlow);
  const proxyOn = step <= 5 ? 1 : 1 - clamp(step - 5);
  const boxShown = noise > 0.01 ? boxOp * lerp(1, proxyOn, clamp(s.get(scene.ticks))) : boxOp;

  // the engine's tag on the box: beside it when standing, above it when down
  const bt = boxTop(v, RX, 1, tip);
  const tagLocal = { x: lerp(bt.x + 215, bt.x - 30, tip), y: lerp(bt.y + 60, bt.y - 44, tip) };
  const tagAt = toStage(frame, tagLocal);
  const tagSize = 26;
  // the corner frame is too small for the scrubber and the tag
  const full = clamp((frame.k - 0.42) * 6);

  // memory frames
  const memP = s.get(scene.mem);
  const memFrames = MEM_Y.map((y, i) => ({ x: MEM_X - 8 * i, y, k: MEM_K, op: clamp(memP * 3 - i) * (1 - i * 0.22) }));
  const memView = zoomView(0, 0);
  const ghost = s.get(scene.ghost);
  const fly = s.get(scene.ghostFly);
  const ghostFrom = { x: MEM_X - 380, y: MEM_Y[0] - 60 };
  const ghostOffset =
    fly <= 1
      ? { x: lerp(ghostFrom.x - frame.x, 0, fly), y: lerp(ghostFrom.y - frame.y, 0, fly) }
      : { x: lerp(0, 330, fly - 1), y: 0 };

  const ticksP = s.get(scene.ticks);
  const axis = s.get(scene.axis);
  const rows = s.get(scene.rows);
  const barE = s.get(scene.barE);
  const barL = s.get(scene.barL);
  const barA = s.get(scene.barA);
  const bracket = s.get(scene.bracket);
  const lineP = s.get(scene.line);
  const mask = s.get(scene.mask);

  return (
    <g opacity={s.get(scene.fade)}>
      {/* visual memory: frames the model has drawn */}
      {memP > 0.01 &&
        memFrames
          .slice()
          .reverse()
          .map((m, ri) => {
            const i = MEM_Y.length - 1 - ri;
            return (
              <g key={i}>
                {pulse > 0.01 && <rect x={m.x - 8} y={m.y - 8} width={FW * m.k + 16} height={FH * m.k + 16} rx={10} fill={AMBER} opacity={0.3 * pulse * m.op} />}
                <Shot frame={m} id={`${ID}-mem${i}`} opacity={m.op} borderColor={AMBER} border={0.8 + 0.2 * pulse}>
                  <World v={memView} paint={1} id={`${ID}-mw${i}`} />
                  <Fighter v={memView} x={RX} facing={1} pose={{ fall: 0, fling: 0, stiff: 0 }} jacket={jacket} phase={i * 0.9} id={`${ID}-mf${i}`} />
                </Shot>
                {i === 2 && mask > 0.01 && (
                  <g opacity={clamp(memP * 3 - 2)}>
                    <rect x={m.x} y={m.y} width={FW * m.k * mask} height={FH * m.k} rx={4} fill={GRAY} />
                    <g opacity={clamp(mask * 2 - 1)}>
                      <rect x={m.x + (FW * m.k) / 2 - 66} y={m.y + (FH * m.k) / 2 - 21} width={132} height={42} rx={8} fill="#0d0a09" stroke={AMBER} strokeWidth={2} />
                      <Label x={m.x + (FW * m.k) / 2} y={m.y + (FH * m.k) / 2 + 9} text="old look" size={26} color={INK} weight={700} />
                    </g>
                  </g>
                )}
              </g>
            );
          })}
      <Label x={MEM_X + (FW * MEM_K) / 2 - 8} y={MEM_Y[2] + FH * MEM_K + 40} text="visual memory" size={30} color={AMBER} opacity={s.get(scene.memLbl) * (1 - s.get(scene.lookLbl))} />
      <Tag x={MEM_X + (FW * MEM_K) / 2 - 8} y={MEM_Y[2] + FH * MEM_K + 34} text="Wizard" size={24} tone="amber" opacity={s.get(scene.wizard) * memP} />

      {/* the picture */}
      <Shot frame={frame} id={`${ID}-f`}>
        <World v={v} paint={s.get(scene.paint)} light={s.get(scene.paint) * lightP} id={`${ID}-w`} />
        <Fighter v={v} x={RX + drift} facing={1} pose={pose} jacket={jacket} paint={s.get(scene.paint) * surfaceP} film={film * filmP} phase={phase} id={`${ID}-red`} opacity={figure} />
        {s.get(scene.manq) > 0.01 && (
          <g opacity={s.get(scene.manq)}>
            <g opacity={lerp(0.0, 1, 1 - film)}>
              <Fighter v={v} x={RX} facing={1} pose={pose} jacket={GRAY} mannequin id={`${ID}-mq`} />
            </g>
          </g>
        )}
        {s.get(scene.facets) > 0.01 && (
          <Fighter v={v} x={RX} facing={1} pose={pose} jacket={GRAY} mannequin opacity={s.get(scene.facets) * 0.55} id={`${ID}-mq2`} />
        )}
        <GrayBox v={v} x={RX} facing={1} tip={tip} trace={noise > 0.01 && step < 5.5 ? 1 - proxyGlow * 0.6 : 1} opacity={boxShown * (0.65 + 0.35 * proxyGlow)} glow={proxyGlow * proxyOn} />
        <Static v={v} pose={pose} step={step} noise={noise} life={life} />
        {s.get(scene.send) > 0 && s.get(scene.send) < 1 && (
          <GrayBox v={v} x={RX} facing={1} tip={tip} trace={1} glow={Math.max(0, Math.sin(s.get(scene.send) * Math.PI * 3))} opacity={0.9} />
        )}
        <rect x={-10} y={-10} width={FW + 20} height={FH + 20} fill="#000" opacity={s.get(scene.dim) * 0.92} />
      </Shot>
      <Scrubber frame={frame} t={s.get(scene.clock)} opacity={full} />
      <Tag x={tagAt.x} y={tagAt.y} text="A: standing" size={tagSize} opacity={full * boxShown * (1 - down)} />
      <Tag x={tagAt.x} y={tagAt.y} text="A: down" size={tagSize} opacity={full * Math.max(boxShown, frame.x < 100 ? 1 : 0) * down} />

      {/* the ghost of a standing red, out of memory */}
      {ghost > 0.01 && (
        <g transform={`translate(${frame.x + ghostOffset.x}, ${frame.y + ghostOffset.y}) scale(${frame.k})`}>
          <Fighter v={v} x={RX} facing={1} pose={{ fall: 0, fling: 0, stiff: 0 }} jacket={RED} ghost={ghost} id={`${ID}-ghost`} />
        </g>
      )}

      {/* words over the picture */}
      <Label x={frame.x + 30 * frame.k} y={frame.y + 64 * frame.k} text="copied the stand-in" size={34} anchor="start" opacity={s.get(scene.copiedLbl)} />
      <Label x={frame.x + 30 * frame.k} y={frame.y + 64 * frame.k} text="finer stand-in: less left to paint" size={32} anchor="start" opacity={s.get(scene.finerLbl)} />
      <Label x={frame.x + 30 * frame.k} y={frame.y + 64 * frame.k} text="layout early," size={34} anchor="start" opacity={s.get(scene.earlyLbl)} />
      <Label x={frame.x + 270 * frame.k} y={frame.y + 64 * frame.k} text="surfaces late" size={34} anchor="start" color={AMBER} opacity={s.get(scene.lateLbl)} />

      {/* twenty denoising steps */}
      {ticksP > 0.01 && (
        <g>
          {Array.from({ length: 20 }, (_, i) => {
            const p = clamp(ticksP * 22 - i);
            if (p <= 0) return null;
            const passed = clamp(step - i);
            const proxy = i < 5;
            const on = proxy ? mix('#3a3d44', AMBER, passed) : mix('#3a3d44', INK, passed);
            return (
              <rect key={i} x={TICK_X0 + i * TICK_DX - 9} y={TICK_Y - 14 * p} width={18} height={28 * p} rx={4} fill={on} stroke="#ffffff" strokeOpacity={0.25} opacity={p * ticksP} />
            );
          })}
          <Label x={TICK_X0 + 19 * TICK_DX + 24} y={TICK_Y + 11} text="20 denoising steps" size={28} anchor="start" opacity={s.get(scene.stepsLbl) * ticksP} />
          <Label x={TICK_X0 - 24} y={TICK_Y + 11} text="stand-in: first 5" size={28} anchor="end" color={AMBER} opacity={s.get(scene.firstLbl) * ticksP} />
        </g>
      )}

      {/* the text and a look reference stay on */}
      {s.get(scene.refs) > 0.01 && (
        <g opacity={s.get(scene.refs)}>
          <rect x={1072} y={74} width={140} height={52} rx={10} fill="#0d0a09" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
          <text x={1142} y={109} textAnchor="middle" fontFamily={MONO} fontSize={26} fill={INK}>
            text
          </text>
        </g>
      )}
      {s.get(scene.swatch) > 0.01 && (
        <g opacity={s.get(scene.swatch)}>
          <defs>
            <linearGradient id={`${ID}-sw`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={mix(RED, '#ffe9c8', 0.4)} />
              <stop offset="0.55" stopColor={RED} />
              <stop offset="1" stopColor={mix(RED, '#140a08', 0.45)} />
            </linearGradient>
          </defs>
          <circle cx={1142} cy={212} r={74} fill={AMBER} opacity={0.08 + 0.06 * Math.sin(life * 2.2)} />
          <rect x={1080} y={156} width={124} height={112} rx={10} fill="#0d0a09" stroke={AMBER} strokeOpacity={0.6} strokeWidth={2} />
          <rect x={1092} y={168} width={100} height={88} rx={6} fill={`url(#${ID}-sw)`} />
          <Label x={1142} y={302} text="look reference" size={24} />
          <Label x={1142} y={330} text="an example" size={20} color={MUTED} />
        </g>
      )}

      {/* a model-judged mark out of 100: three settings, to scale */}
      {axis > 0.01 && (
        <g opacity={axis}>
          <Label x={376} y={84} text="model-judged average of structure, style, quality" size={26} anchor="start" color={INK} />
          <Label x={376} y={116} text="one study, one score each" size={24} anchor="start" color={MUTED} />
          <line x1={BASE_X} y1={166} x2={BASE_X} y2={166 + 290 * axis} stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <line x1={BASE_X + 100 * PX} y1={166} x2={BASE_X + 100 * PX} y2={456} stroke={INK} strokeOpacity={0.2} strokeWidth={2} strokeDasharray="6 8" />
          <Label x={BASE_X} y={486} text="0" size={22} color={MUTED} mono />
          <Label x={BASE_X + 100 * PX} y={486} text="100" size={22} color={MUTED} mono />
        </g>
      )}
      {SETTINGS.map((st, r) => {
        const shown = clamp(rows - r) * axis;
        if (shown <= 0.01) return null;
        const p = [barE, barL, barA][r];
        const y = ROW_Y[r];
        const muted = r === 2;
        const c = muted ? '#9a9286' : AMBER;
        const w = st.value * PX * p;
        const nameX = BASE_X - 24;
        return (
          <g key={st.name} opacity={shown}>
            <Label x={nameX} y={y + 2} text={st.name} size={30} anchor="end" color={muted ? '#d8d0c4' : INK} />
            {p > 0.001 && <rect x={BASE_X} y={y - BAR_H / 2} width={w} height={BAR_H} rx={4} fill={c} opacity={muted ? 0.75 : 1} />}
            <Label x={BASE_X + w + 16} y={y + 22} text={st.shown} size={64} anchor="start" color={c} weight={800} opacity={clamp(p * 2 - 1)} />
          </g>
        );
      })}
      {bracket > 0.01 && (
        <g opacity={axis}>
          <path
            d={`M326,${ROW_Y[0] - 22} L312,${ROW_Y[0] - 22} L312,${ROW_Y[1] + 36} L326,${ROW_Y[1] + 36}`}
            fill="none"
            stroke={INK}
            strokeWidth={3}
            strokeDasharray={260}
            strokeDashoffset={260 * (1 - bracket)}
          />
          <Label x={298} y={ROW_Y[0] + 50} text="same 5 rounds," size={24} anchor="end" color={INK} opacity={clamp(bracket * 2 - 1)} />
          <Label x={298} y={ROW_Y[0] + 80} text="different time" size={24} anchor="end" color={INK} opacity={clamp(bracket * 2 - 1)} />
        </g>
      )}
      <Tag x={BASE_X + (80.94 * PX) / 2} y={ROW_Y[2] + 52} text="on longer" size={22} opacity={s.get(scene.longer) * axis} />

      {/* memory against the engine */}
      {s.get(scene.mismatch) > 0.01 && (
        <g opacity={s.get(scene.mismatch)}>
          {/* on a plate above the stage, clear of the ghost */}
          <rect x={MM_X - 266} y={MM_Y - 36} width={600} height={64} rx={10} fill="#0d0a09" stroke={AMBER} strokeWidth={2} />
          <Label x={MM_X - 46} y={MM_Y + 6} text="engine: down" size={30} color="#d6d8dd" anchor="end" />
          {/* the ≠, drawn twice the size of the old glyph */}
          <g stroke={BAD} strokeWidth={7} strokeLinecap="round">
            <line x1={MM_X - 24} y1={MM_Y - 10} x2={MM_X + 24} y2={MM_Y - 10} />
            <line x1={MM_X - 24} y1={MM_Y + 6} x2={MM_X + 24} y2={MM_Y + 6} />
            <line x1={MM_X + 12} y1={MM_Y - 24} x2={MM_X - 12} y2={MM_Y + 20} />
          </g>
          <Label x={MM_X + 46} y={MM_Y + 6} text="memory: standing" size={30} color={AMBER} anchor="start" />
        </g>
      )}

      {/* the line between the lanes */}
      {lineP > 0.01 && (
        <line x1={770} y1={70} x2={770} y2={70 + 380 * lineP} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
      )}
      <Label x={frame.x + (FW * frame.k) / 2} y={84} text="state decides what happens" size={30} color="#d6d8dd" opacity={s.get(scene.stateLbl)} />
      <Label x={1000} y={84} text="memory decides how it looks" size={28} color={AMBER} opacity={s.get(scene.lookLbl)} />
    </g>
  );
}

export const vizScene = () => scene;
