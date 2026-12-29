// Fine-Tuning, chapter 2: the teacher's answer as six tall blue bars (dog, wolf, coyote, cat, car, toaster). The
// temperature dial turns from 1 to 4 and the real softmax softens them; a green toy student, really trained for 400
// steps, walks onto them; a red label-only student collapses to a spike; the soft answer is what gets taught.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  DIM,
  ERROR_HI,
  INK,
  Label,
  NUDGE,
  NUDGE_HI,
  STUDENT_HI,
  TEACHER,
  TEACHER_HI,
  clamp,
  lerp,
  mix,
  smooth,
  span,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-fine-tuning-2';

// ───────────────────────── the numbers ─────────────────────────

const CLASSES = ['dog', 'wolf', 'coyote', 'cat', 'car', 'toaster'];
const K = CLASSES.length;
/** a made-up teacher's raw scores */
const LOGITS = [5.0, 3.2, 2.8, 0.5, -1.0, -2.0];
const softmax = (z: number[], T: number): number[] => {
  const e = z.map((x) => Math.exp(x / T));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const P4 = softmax(LOGITS, 4);
const HARD = [1, 0, 0, 0, 0, 0];

/** the toy student: six free logits, 400 steps of gradient descent at lr 2, snapshots every 8 steps */
function train(target: number[], T: number): number[][] {
  let z = new Array<number>(K).fill(0);
  const snaps: number[][] = [softmax(z, T)];
  for (let step = 1; step <= 400; step++) {
    const p = softmax(z, T);
    z = z.map((v, i) => v - 2.0 * (p[i] - target[i]));
    if (step % 8 === 0) snaps.push(softmax(z, T));
  }
  return snaps;
}
const SOFT = train(P4, 4);
const HARDT = train(HARD, 1);
const at = (traj: number[][], u: number): number[] => {
  const f = clamp(u) * (traj.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  const a = traj[i];
  const b = traj[Math.min(traj.length - 1, i + 1)];
  return a.map((v, k) => v + (b[k] - v) * t);
};
const pc = (p: number) => `${Math.round(p * 100)}%`;
const d3f = (p: number) => p.toFixed(3);

// ───────────────────────── layout ─────────────────────────

const BASE = 500;
let FULL = 560; // px for 100%: set per frame from the `full` channel
type Lay = { x0: number; pitch: number; w: number };
const WIDE: Lay = { x0: 330, pitch: 146, w: 100 };
const NARROW: Lay = { x0: 318, pitch: 92, w: 64 };
const PHOTO = { x: 170, y: 220, s: 184 };
const DIAL = { x: 170, y: 450, r: 62 };

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const photo = tl.channel('photo', 0);
  const grow = tl.channel('grow', 0);
  const dial = tl.channel('dial', 0);
  const T = tl.channel('T', 1);
  const dogPct = tl.channel('dogPct', 0);
  const chips = tl.channel('chips', 0);
  const chipDrop = tl.channel('chipDrop', 0);
  const logitTag = tl.channel('logitTag', 0);
  const softTag = tl.channel('softTag', 0);
  const pcts = tl.channel<number[]>('pcts', [0, 0, 0, 0, 0, 0]);
  const pulse = tl.channel('pulse', 0);
  const dark = tl.channel('dark', 0);
  const wolfArc = tl.channel('wolfArc', 0);
  const toaster = tl.channel('toaster', 0);
  const stud = tl.channel('stud', 0);
  const toy = tl.channel('toy', 0);
  const steps = tl.channel('steps', 0);
  const match = tl.channel('match', 0);
  const decimals = tl.channel('decimals', 0);
  const ticks = tl.channel('ticks', 0);
  const mapGlow = tl.channel('mapGlow', 0);
  const studOut = tl.channel('studOut', 1);
  const ghost = tl.channel('ghost', 0);
  const hard = tl.channel('hard', 0);
  const label = tl.channel('label', 0);
  const hardSteps = tl.channel('hardSteps', 0);
  const equal = tl.channel('equal', 0);
  const hardOut = tl.channel('hardOut', 1);
  const counts = tl.channel('counts', 0);
  const narrow = tl.channel('narrow', 0);
  const mnist = tl.channel<number[]>('mnist', [0, 0]);
  const near = tl.channel('near', 0);
  const studBack = tl.channel('studBack', 0);
  const raise = tl.channel('raise', 0);
  const truth = tl.channel('truth', 0);
  const full = tl.channel('full', 560);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 · the photo, the teacher's answer at temperature 1
  tl.tween(photo, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(0, 'answers'), dur: 1.2, ease: ease.move });
  tl.tween(dial, 1, { at: voice.on(0, 'normal'), dur: 0.5, ease: ease.enter });
  tl.tween(dogPct, 1, { at: voice.on(0, 'seventy'), dur: 0.4, ease: ease.enter });

  // 1 · the scores divided by 4, softmax, the crumbs become legible
  tl.tween(chips, 1, { at: voice.on(1, 'logits'), dur: 0.5, ease: ease.enter });
  tl.tween(logitTag, 1, { at: voice.on(1, 'logits'), dur: 0.5, ease: ease.enter });
  tl.tween(T, 4, { at: voice.on(1, 'temperature'), dur: voice.after(1, 'legible') - voice.on(1, 'temperature'), ease: ease.move });
  tl.tween(logitTag, 0, { at: voice.on(1, 'softmax') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(softTag, 1, { at: voice.on(1, 'softmax'), dur: 0.5, ease: ease.enter });
  tl.tween(chipDrop, 1, { at: voice.after(1, 'legible') - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(pcts, [1, 0, 0, 1, 1, 0], { at: voice.after(1, 'legible'), dur: 0.4, ease: ease.enter });
  tl.tween(pcts, [1, 1, 0, 1, 1, 0], { at: voice.on(1, 'Wolf'), dur: 0.4, ease: ease.enter });
  tl.tween(pcts, [1, 1, 1, 1, 1, 0], { at: voice.on(1, 'Coyote'), dur: 0.4, ease: ease.enter });
  tl.tween(pcts, [1, 1, 1, 1, 1, 1], { at: voice.on(1, 'Toaster'), dur: 0.4, ease: ease.enter });
  tl.tween(softTag, 0, { at: voice.on(1, 'Watch') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(1, 'Watch'), dur: 1.4, ease: ease.linear });

  // 2 · dark knowledge
  tl.tween(dark, 1, { at: voice.on(2, 'dark'), dur: 0.6, ease: ease.enter });
  tl.tween(wolfArc, 1, { at: voice.on(2, 'resembles'), dur: 0.8, ease: ease.draw });
  tl.tween(toaster, 1, { at: voice.on(2, 'little'), dur: 0.5, ease: ease.enter });
  tl.tween(dark, 0, { at: voice.at(3) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(wolfArc, 0, { at: voice.at(3) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(toaster, 0, { at: voice.at(3) + 0.1, dur: 0.5, ease: ease.move });

  // 3 · the toy student walks onto the teacher
  tl.tween(stud, 1, { at: voice.on(3, 'student') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(toy, 1, { at: voice.on(3, 'toy'), dur: 0.5, ease: ease.enter });
  tl.tween(steps, 1, { at: voice.on(3, 'four'), dur: voice.after(3, 'locks') - voice.on(3, 'four'), ease: ease.linear });

  // 4 · matches to three decimal places, even toaster
  tl.tween(toy, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(4, 'right on'), dur: 0.5, ease: ease.enter });
  tl.tween(decimals, 1, { at: voice.on(4, 'every'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(4, 'including'), dur: 0.6, ease: ease.pop });
  tl.tween(mapGlow, 1, { at: voice.on(4, 'similarity'), dur: 0.6, ease: ease.enter });

  // 5 · the control: the bare label makes a spike
  const ctl = voice.at(5) + 0.1;
  tl.tween(studOut, 0, { at: ctl, dur: 0.5, ease: ease.move });
  tl.tween(match, 0, { at: ctl, dur: 0.4, ease: ease.move });
  tl.tween(decimals, 0, { at: ctl, dur: 0.4, ease: ease.move });
  tl.tween(ticks, 0, { at: ctl, dur: 0.4, ease: ease.move });
  tl.tween(mapGlow, 0, { at: ctl, dur: 0.4, ease: ease.move });
  tl.tween(ghost, 1, { at: voice.on(5, 'same'), dur: 0.7, ease: ease.move });
  tl.tween(full, 420, { at: voice.on(5, 'same'), dur: 0.8, ease: ease.move });
  tl.tween(full, 560, { at: voice.on(6, 'On handwritten'), dur: 0.9, ease: ease.move });
  tl.tween(hard, 1, { at: voice.on(5, 'same'), dur: 0.6, ease: ease.enter });
  tl.tween(label, 1, { at: voice.on(5, 'bare'), dur: 0.6, ease: ease.enter });
  tl.tween(hardSteps, 1, { at: voice.on(5, 'converges'), dur: voice.after(5, 'spike') - voice.on(5, 'converges') + 0.2, ease: ease.move });
  tl.tween(equal, 1, { at: voice.on(5, 'Wolf'), dur: 0.5, ease: ease.enter });

  // 6 · one number against six; 146 errors against 74
  tl.tween(equal, 0, { at: voice.at(6) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(hardSteps, 0, { at: voice.at(6) + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.at(6) + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(hard, 0, { at: voice.at(6) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(counts, 1, { at: voice.on(6, 'number'), dur: 0.5, ease: ease.enter });
  tl.tween(counts, 2, { at: voice.on(6, 'full'), dur: 0.5, ease: ease.enter });
  tl.tween(label, 0, { at: voice.on(6, 'On handwritten') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(counts, 3, { at: voice.on(6, 'On handwritten') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(narrow, 1, { at: voice.on(6, 'On handwritten'), dur: 0.9, ease: ease.move });
  tl.tween(mnist, [1, 0], { at: voice.on(6, '146') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(mnist, [1, 1], { at: voice.on(6, '74') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(near, 1, { at: voice.on(6, 'soft targets'), dur: 0.5, ease: ease.enter });

  // 7 · teach with the soft answer, and often with the true label
  const end = voice.at(7) + 0.1;
  tl.tween(near, 0, { at: end, dur: 0.5, ease: ease.move });
  tl.tween(mnist, [0, 0], { at: end, dur: 0.5, ease: ease.move });
  tl.tween(narrow, 0, { at: end + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(studBack, 1, { at: voice.on(7, 'teaching'), dur: 0.7, ease: ease.enter });
  tl.tween(raise, 1, { at: voice.on(7, 'Raise'), dur: 0.6, ease: ease.enter });
  tl.tween(truth, 1, { at: voice.on(7, 'true'), dur: 0.5, ease: ease.pop });

  return {
    tl, life, photo, grow, dial, T, dogPct, chips, chipDrop, logitTag, softTag, pcts, pulse, dark, wolfArc, toaster,
    stud, toy, steps, match, decimals, ticks, mapGlow, studOut, ghost, hard, label, hardSteps, equal, hardOut, counts,
    narrow, mnist, near, studBack, raise, truth, full,
  };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

function Dog({ x, y, s, opacity, life }: { x: number; y: number; s: number; opacity: number; life: number }) {
  if (opacity < 0.01) return null;
  const k = s / 176;
  const tilt = Math.sin(life * 0.8) * 2.5;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${ID}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b5f7d" />
          <stop offset="100%" stopColor="#6c8a5a" />
        </linearGradient>
        <radialGradient id={`${ID}-fur`} cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#e3b47a" />
          <stop offset="100%" stopColor="#a66d38" />
        </radialGradient>
        <clipPath id={`${ID}-frame`}>
          <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={14 * k} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-frame)`}>
        <rect x={x - s / 2} y={y - s / 2} width={s} height={s} fill={`url(#${ID}-sky)`} />
        <ellipse cx={x} cy={y + s * 0.62} rx={s * 0.7} ry={s * 0.3} fill="#4f6e3f" />
        <g transform={`rotate(${tilt} ${x} ${y + 40 * k}) translate(${x} ${y + 6 * k}) scale(${k})`}>
          {/* body */}
          <ellipse cx={0} cy={84} rx={58} ry={40} fill="#b57a42" />
          {/* ears */}
          <path d="M -46 -38 Q -74 -8 -58 30 Q -40 18 -30 -22 Z" fill="#7a4a24" />
          <path d="M 46 -38 Q 74 -8 58 30 Q 40 18 30 -22 Z" fill="#7a4a24" />
          {/* head */}
          <ellipse cx={0} cy={0} rx={48} ry={50} fill={`url(#${ID}-fur)`} />
          {/* muzzle */}
          <ellipse cx={0} cy={22} rx={26} ry={20} fill="#f1d3a8" />
          <ellipse cx={0} cy={12} rx={10} ry={7} fill="#2b1d14" />
          <path d="M 0 19 V 28 M -9 30 Q 0 36 9 30" stroke="#2b1d14" strokeWidth={2.5} fill="none" strokeLinecap="round" />
          {/* eyes */}
          <circle cx={-18} cy={-10} r={6} fill="#1b130d" />
          <circle cx={18} cy={-10} r={6} fill="#1b130d" />
          <circle cx={-16} cy={-12} r={2} fill="#ffffff" />
          <circle cx={20} cy={-12} r={2} fill="#ffffff" />
        </g>
      </g>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={14 * k} fill="none" stroke="#dfe6ee" strokeWidth={5} />
    </g>
  );
}

function Dial({ T, opacity, glow }: { T: number; opacity: number; glow: number }) {
  if (opacity < 0.01) return null;
  const { x, y, r } = DIAL;
  const ang = (t: number) => Math.PI * (1 - (t - 1) / 4); // 1 on the left, 5 on the right
  const a = ang(T);
  const arc = (t0: number, t1: number) => {
    const a0 = ang(t0);
    const a1 = ang(t1);
    return `M ${x + Math.cos(a0) * r} ${y - Math.sin(a0) * r} A ${r} ${r} 0 0 1 ${x + Math.cos(a1) * r} ${y - Math.sin(a1) * r}`;
  };
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <path d={arc(1, 5)} fill="none" stroke={NUDGE_HI} strokeWidth={22} strokeLinecap="round" opacity={0.18 * glow} />}
      <path d={arc(1, 5)} fill="none" stroke="#39424f" strokeWidth={12} strokeLinecap="round" />
      <path d={arc(1, Math.max(1.02, T))} fill="none" stroke={mix('#7fa7c9', NUDGE_HI, (T - 1) / 3)} strokeWidth={12} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.cos(a) * (r - 14)} y2={y - Math.sin(a) * (r - 14)} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={8} fill={INK} />
      <Label x={x} y={y + 44} text={`temperature ${T < 1.05 ? '1' : T > 3.95 ? '4' : T.toFixed(1)}`} size={28} weight={700} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const photo = s.get(scene.photo);
  const grow = s.get(scene.grow);
  const dial = s.get(scene.dial);
  const T = s.get(scene.T);
  const dogPct = s.get(scene.dogPct);
  const chips = s.get(scene.chips);
  const chipDrop = s.get(scene.chipDrop);
  const logitTag = s.get(scene.logitTag);
  const softTag = s.get(scene.softTag);
  const pcts = s.get(scene.pcts);
  const pulse = s.get(scene.pulse);
  const dark = s.get(scene.dark);
  const wolfArc = s.get(scene.wolfArc);
  const toaster = s.get(scene.toaster);
  const stud = s.get(scene.stud);
  const toy = s.get(scene.toy);
  const steps = s.get(scene.steps);
  const match = s.get(scene.match);
  const decimals = s.get(scene.decimals);
  const ticks = s.get(scene.ticks);
  const mapGlow = s.get(scene.mapGlow);
  const studOut = s.get(scene.studOut);
  const ghost = s.get(scene.ghost);
  const hard = s.get(scene.hard);
  const label = s.get(scene.label);
  const hardSteps = s.get(scene.hardSteps);
  const equal = s.get(scene.equal);
  const counts = s.get(scene.counts);
  const narrow = s.get(scene.narrow);
  const mnist = s.get(scene.mnist);
  const near = s.get(scene.near);
  const studBack = s.get(scene.studBack);
  const raise = s.get(scene.raise);
  const truth = s.get(scene.truth);
  FULL = s.get(scene.full);

  const n = smooth(narrow);
  const L: Lay = { x0: lerp(WIDE.x0, NARROW.x0, n), pitch: lerp(WIDE.pitch, NARROW.pitch, n), w: lerp(WIDE.w, NARROW.w, n) };
  const cx = (i: number) => L.x0 + i * L.pitch + L.w / 2;
  const teacher = softmax(LOGITS, T);
  const hgt = (p: number) => p * FULL;
  const soft = at(SOFT, steps);
  const hardP = at(HARDT, hardSteps);
  const studOn = Math.max(stud * studOut, studBack);
  const stepNo = Math.round(steps * 400);
  const breathe = pulse > 0 && pulse < 1 ? Math.sin(pulse * Math.PI) : 0;

  // the labels on the class axis
  const axis = CLASSES.map((c, i) => (
    <Label key={c} x={cx(i)} y={BASE + 40} text={c} size={lerp(30, 24, n)} color={INK} opacity={grow} />
  ));

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-bar`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2a7fca" />
          <stop offset="55%" stopColor={TEACHER} />
          <stop offset="100%" stopColor="#164f82" />
        </linearGradient>
        <radialGradient id={`${ID}-halo`} cx="50%" cy="60%" r="50%">
          <stop offset="0%" stopColor="#2a6fb0" stopOpacity={0.22} />
          <stop offset="100%" stopColor="#2a6fb0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={760} cy={340} rx={560} ry={300} fill={`url(#${ID}-halo)`} />

      <Dog x={PHOTO.x} y={PHOTO.y} s={PHOTO.s} opacity={photo} life={life} />
      <Dial T={T} opacity={dial} glow={raise * (0.6 + 0.4 * Math.sin(life * 3))} />

      {/* the baseline */}
      <line x1={L.x0 - 20} y1={BASE} x2={L.x0 + 5 * L.pitch + L.w + 20} y2={BASE} stroke={DIM} strokeWidth={2} opacity={grow} />

      {/* the teacher's bars */}
      <g opacity={1 - 0.86 * ghost}>
        {teacher.map((p, i) => {
          const h = hgt(p) * smooth(grow) * (1 + 0.03 * breathe);
          const x = L.x0 + i * L.pitch;
          const isDark = i === 1 || i === 2;
          const nearOn = isDark ? near : 0;
          return (
            <g key={i}>
              {(dark > 0.01 && isDark) || nearOn > 0.01 ? (
                <rect x={x - 8} y={BASE - h - 8} width={L.w + 16} height={h + 8} rx={10} fill={NUDGE} opacity={0.22 * Math.max(dark, nearOn)} />
              ) : null}
              <rect x={x} y={BASE - h} width={L.w} height={Math.max(0.0001, h)} rx={Math.min(8, h / 2)} fill={`url(#${ID}-bar)`} />
              <rect x={x} y={BASE - h} width={L.w} height={Math.min(h, 4)} fill={TEACHER_HI} opacity={0.9} />
              {(dark > 0.01 && isDark) || nearOn > 0.01 ? (
                <rect x={x} y={BASE - h} width={L.w} height={h} rx={6} fill="none" stroke={NUDGE_HI} strokeWidth={3} opacity={Math.max(dark, nearOn)} />
              ) : null}
            </g>
          );
        })}
      </g>
      <Label x={L.x0 + 5 * L.pitch + L.w} y={150} text="teacher" size={34} weight={700} anchor="end" color={TEACHER_HI} opacity={grow * (1 - 0.6 * ghost) * (1 - n)} />
      <Label x={L.x0 + 5 * L.pitch + L.w} y={182} text="made-up scores" size={24} anchor="end" color={DIM} opacity={grow * (1 - ghost) * (1 - studOn) * (1 - n)} />
      {axis}

      {/* percentages above the bars */}
      {teacher.map((p, i) => {
        const shown = i === 0 ? Math.max(dogPct, pcts[0]) : pcts[i];
        const op = shown * (1 - ghost) * (1 - n);
        if (op < 0.01) return null;
        return <Label key={i} x={cx(i)} y={BASE - hgt(p) - 14} text={pc(p)} size={i === 0 ? 40 : 34} weight={700} opacity={op} />;
      })}

      {/* the raw scores, divided by T as the dial turns, falling into their bars */}
      {chips > 0.01 && chipDrop < 0.99 &&
        LOGITS.map((z, i) => {
          const y = lerp(88, BASE - hgt(teacher[i]) - 10, smooth(chipDrop));
          return (
            <g key={i} opacity={chips * (1 - span(chipDrop, 0.6, 1))}>
              <rect x={cx(i) - 46} y={y - 30} width={92} height={42} rx={10} fill="#18222f" stroke={TEACHER_HI} strokeWidth={2} />
              <Label x={cx(i)} y={y} text={T < 2.5 ? z.toFixed(1) : (z / 4).toFixed(2)} size={28} weight={700} mono />
            </g>
          );
        })}
      <Label x={290} y={84} text="logits" size={32} weight={700} anchor="end" color={TEACHER_HI} opacity={logitTag} />
      <Label x={290} y={114} text="raw scores ÷ T" size={24} anchor="end" color={DIM} opacity={logitTag} />
      {softTag > 0.01 && (
        <g opacity={softTag}>
          <Label x={290} y={84} text="softmax" size={32} weight={700} anchor="end" color={TEACHER_HI} />
          <Label x={290} y={114} text="scores into %" size={24} anchor="end" color={DIM} />
        </g>
      )}

      {/* 2 · dark knowledge */}
      {dark > 0.01 && (
        <g opacity={dark}>
          <path d={`M ${cx(1) - 50} 330 v -10 H ${cx(2) + 50} v 10`} fill="none" stroke={NUDGE_HI} strokeWidth={3} />
          <Label x={(cx(1) + cx(2)) / 2} y={306} text="dark knowledge" size={34} weight={700} color={NUDGE_HI} />
        </g>
      )}
      {wolfArc > 0.01 && (
        <g>
          <path
            d={`M ${cx(0)} ${BASE - hgt(P4[0]) - 62} Q ${(cx(0) + cx(1)) / 2} ${170} ${cx(1)} ${BASE - hgt(P4[1]) - 56}`}
            fill="none"
            stroke={INK}
            strokeWidth={3}
            strokeDasharray="520"
            strokeDashoffset={520 * (1 - wolfArc)}
          />
          <Label x={(cx(0) + cx(1)) / 2} y={196} text="wolf-shaped dog" size={30} opacity={span(wolfArc, 0.5, 1)} />
        </g>
      )}
      {toaster > 0.01 && (
        <g opacity={toaster}>
          <Label x={cx(5)} y={BASE - hgt(P4[5]) - 96} text="least" size={28} color={INK} />
          <Label x={cx(5)} y={BASE - hgt(P4[5]) - 64} text="alike" size={28} color={INK} />
        </g>
      )}

      {/* 3-4 · the green student */}
      {studOn > 0.01 &&
        soft.map((p, i) => {
          const h = hgt(p);
          const x = L.x0 + i * L.pitch - 5;
          return (
            <g key={i} opacity={studOn}>
              {mapGlow > 0.01 && <rect x={x - 6} y={BASE - h - 6} width={L.w + 22} height={h + 6} rx={10} fill={STUDENT_HI} opacity={0.14 * mapGlow} />}
              <path d={`M ${x} ${BASE} V ${BASE - h} H ${x + L.w + 10} V ${BASE}`} fill="none" stroke={STUDENT_HI} strokeWidth={4.5} strokeLinejoin="round" />
              <line x1={x - 2} y1={BASE - h} x2={x + L.w + 12} y2={BASE - h} stroke={STUDENT_HI} strokeWidth={7} strokeLinecap="round" />
            </g>
          );
        })}
      <Label x={L.x0 + 5 * L.pitch + L.w} y={194} text="student" size={34} weight={700} anchor="end" color={STUDENT_HI} opacity={studOn * (1 - n)} />
      <Label x={L.x0 + 5 * L.pitch + L.w} y={228} text="a toy: six free numbers" size={26} anchor="end" color={DIM} opacity={toy} />
      {steps > 0 && stud * studOut > 0.01 && (
        <g opacity={stud * studOut}>
          <Label x={L.x0 + 5 * L.pitch + L.w} y={286} text={`step ${stepNo}`} size={48} weight={700} anchor="end" mono color={INK} />
          
        </g>
      )}
      {decimals > 0.01 && (
        <g opacity={decimals}>
          <Label x={L.x0 + 5 * L.pitch + L.w} y={332} text={`teacher, toaster: ${d3f(P4[5])}`} size={28} weight={700} anchor="end" color={TEACHER_HI} />
          <Label x={L.x0 + 5 * L.pitch + L.w} y={364} text={`student, toaster: ${d3f(soft[5])}`} size={28} weight={700} anchor="end" color={STUDENT_HI} />
        </g>
      )}
      {ticks > 0.01 &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M ${cx(i) - 14} ${BASE - hgt(P4[i]) - 74} l 10 12 l 20 -24`}
            fill="none"
            stroke={STUDENT_HI}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={clamp(ticks)}
            transform={`translate(0 ${-4 * (1 - clamp(ticks))})`}
          />
        ))}

      {/* 5 · the label-only student */}
      {label > 0.01 && (
        <g opacity={label}>
          <line x1={cx(0) - 64} y1={BASE - FULL} x2={cx(0) + 64} y2={BASE - FULL} stroke={ERROR_HI} strokeWidth={3} strokeDasharray="8 6" />
          <Label x={cx(0) + 74} y={BASE - FULL + 10} text={counts >= 0.5 ? 'label: 1 number' : 'label: dog 100%'} size={30} weight={700} anchor="start" color={ERROR_HI} />
        </g>
      )}
      {hard > 0.01 &&
        hardP.map((p, i) => {
          const h = hgt(p);
          const x = L.x0 + i * L.pitch - 5;
          return (
            <g key={i} opacity={hard}>
              <path d={`M ${x} ${BASE} V ${BASE - h} H ${x + L.w + 10} V ${BASE}`} fill="none" stroke={ERROR_HI} strokeWidth={4.5} strokeLinejoin="round" />
              <line x1={x - 2} y1={BASE - h} x2={x + L.w + 12} y2={BASE - h} stroke={ERROR_HI} strokeWidth={7} strokeLinecap="round" />
            </g>
          );
        })}
      <Label x={L.x0 + 5 * L.pitch + L.w} y={194} text="label only" size={34} weight={700} anchor="end" color={ERROR_HI} opacity={hard} />
      {hard > 0.01 && hardSteps > 0.01 && (
        <Label x={L.x0 + 5 * L.pitch + L.w} y={286} text={`step ${Math.round(hardSteps * 400)}`} size={48} weight={700} anchor="end" mono color={INK} opacity={hard} />
      )}
      {equal > 0.01 && (
        <g opacity={equal} fill="none" stroke={ERROR_HI} strokeWidth={2.5}>
          <path d={`M ${cx(1)} ${BASE - 14} V ${BASE - 90} H ${cx(5)} V ${BASE - 14}`} />
          <rect x={(cx(1) + cx(5)) / 2 - 196} y={BASE - 132} width={392} height={56} rx={12} fill="#1a1012" />
          <Label x={(cx(1) + cx(5)) / 2} y={BASE - 92} text="wolf = toaster = 0.02%" size={32} weight={700} color={ERROR_HI} />
        </g>
      )}
      {/* 6 · one number against six; MNIST errors */}
      {counts > 0.01 && counts < 3 && (
        <g>
          
          <Label x={(cx(1) + cx(4)) / 2} y={250} text="teacher: 6 numbers" size={32} weight={700} color={TEACHER_HI} opacity={clamp(counts - 1) * (1 - span(counts, 2, 3))} />
        </g>
      )}
      {counts > 0.01 && counts < 3 && (
        <line x1={cx(0) - 64} y1={BASE - FULL} x2={cx(0) + 64} y2={BASE - FULL} stroke={ERROR_HI} strokeWidth={4} opacity={clamp(counts) * (1 - span(counts, 2, 3))} />
      )}
      <Mnist m={mnist} />

      {/* 7 · the true label too */}
      {truth > 0.01 && (
        <g opacity={clamp(truth)}>
          <path d={`M ${cx(0)} ${BASE - hgt(P4[0]) - 58} V ${236}`} stroke={NUDGE_HI} strokeWidth={3} />
          <circle cx={cx(0)} cy={BASE - hgt(P4[0]) - 58} r={5} fill={NUDGE_HI} />
          <Label x={cx(0) - 40} y={226} text="+ the true label: dog" size={30} weight={700} anchor="start" color={NUDGE_HI} />
        </g>
      )}
    </g>
  );
}

/** MNIST: the same small net, trained on labels alone (146 errors) or with the teacher's soft answers (74). */
function Mnist({ m }: { m: number[] }) {
  if (m[0] < 0.01 && m[1] < 0.01) return null;
  const base = BASE;
  const k = 300 / 146;
  const bars = [
    { x: 970, v: 146, name: 'labels only', col: ERROR_HI, u: m[0] },
    { x: 1120, v: 74, name: '+ teacher', col: STUDENT_HI, u: m[1] },
  ];
  return (
    <g>
      <Label x={1045} y={126} text="MNIST digits: errors" size={30} weight={700} opacity={m[0]} />
      {bars.map((b) => {
        if (b.u < 0.01) return null;
        const h = b.v * k * smooth(b.u);
        return (
          <g key={b.name} opacity={clamp(b.u * 2)}>
            <rect x={b.x - 46} y={base - h} width={92} height={h} rx={8} fill={b.col} opacity={0.85} />
            <Label x={b.x} y={base - h - 14} text={String(b.v)} size={44} weight={800} color={INK} />
            <Label x={b.x} y={base + 40} text={b.name} size={26} color={INK} />
          </g>
        );
      })}
      <line x1={900} y1={base} x2={1190} y2={base} stroke={DIM} strokeWidth={2} opacity={m[0]} />
    </g>
  );
}

export const vizScene = () => scene;
