// ORLY Loop, chapter 2: one big window, from the planner's reading to a sketch to a tiny editor whose captions are the script.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAD,
  DIM,
  GOOD,
  INK,
  PAPER,
  PAPER_INK,
  StationRing,
  Strike,
  T,
  TEAL,
  TEAL_GLOW,
  UI,
  TEAL_HI,
  Tick,
  VIOLET,
  clamp01,
  lerp,
  seg,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'the-orly-loop-2';

// ───────── the editor, in its own coordinates ─────────
const E = { x: 50, y: 54, w: 860, h: 480 };
const SP = { x: 66, y: 106, w: 828, h: 222 }; // stage panel
const TP = { x: 66, y: 338, w: 828, h: 182 }; // timeline panel
const MINI = 8; // the little scene is 8 seconds long
const tx = (t: number) => 200 + t * 85;
const ROW = { x: 398, r: 440, cap: 488 };
const ROW_H = 34;

const cubic = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
// The example scene: x tweens 0 → 300 from 1 s to 5 s, r tweens 36 → 60 from 4.5 s to 6.5 s.
const X_BAR = { a: 1, b: 5, from: 0, to: 300 };
const R_BAR = { a: 4.5, b: 6.5, from: 36, to: 60 };
const valueAt = (bar: { a: number; b: number; from: number; to: number }, t: number) =>
  bar.from + (bar.to - bar.from) * cubic(clamp01((t - bar.a) / (bar.b - bar.a)));
const circleX = (t: number) => 170 + valueAt(X_BAR, t) * 2.2;
const circleR = (t: number) => valueAt(R_BAR, t);
const CIRCLE_Y = 222;

// Three of this chapter's own sentences, at their moments in the little scene.
const CAPS = [
  { a: 0.2, b: 2.9, text: 'A stage on top, a timeline underneath.', lines: ['A stage on top, a', 'timeline underneath.'] },
  { a: 3.1, b: 5.6, text: 'Which means you can scrub anywhere.', lines: ['Which means you', 'can scrub anywhere.'] },
  { a: 5.8, b: 7.8, text: 'Station two lights up.', lines: ['Station two', 'lights up.'] },
];
const MOMENT = 3.2; // the moment the voice asks for

// the script page on the right
const PAGE = { x: 922, y: 240, w: 308, h: 256 };
const pageLineY = (i: number) => PAGE.y + 80 + i * 66;

// the five chapter cards
const CARD = { w: 196, h: 110, y: 270 };
const cardX = (i: number) => 94 + i * (CARD.w + 28);
const S_CARD = CARD.w / E.w;
const POSE_CARD = { x: cardX(1) - E.x * S_CARD, y: CARD.y - E.y * S_CARD, s: S_CARD };
const POSE_MID = { x: 160, y: 0, s: 1 };
const POSE_LEFT = { x: 0, y: 0, s: 1 };

const FILES = ['new-book.yml', 'tts.mjs', 'timeline.ts'];
const FILE_Y = [170, 270, 370];
const CLAIM_TO = [1, 2, 0];

// ───────── timeline ─────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const pose = tl.channel('pose', POSE_MID);
  const winIn = tl.channel('winIn', 0);
  tl.tween(winIn, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // window titles: one name at a time
  const title = tl.channel('title', 0); // 0 run, 1 planner, 2 pictures first, 3 editor, 4 this scene
  const titleU = tl.channel('titleU', 1);
  const retitle = (to: number, at: number) => {
    tl.tween(titleU, 0, { at: at - 0.2, dur: 0.2, ease: ease.linear });
    tl.set(title, to, at);
    tl.tween(titleU, 1, { at, dur: 0.35, ease: ease.enter });
  };

  // line 0
  retitle(1, voice.on(0, 'planner'));
  const files = tl.channel('files', 0);
  tl.tween(files, 1, { at: voice.on(0, 'target'), dur: 0.9, ease: ease.linear });
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: voice.on(0, 'target') + 0.4, dur: 3.2, ease: ease.move });
  const claims = tl.channel('claims', 0);
  tl.tween(claims, 1, { at: voice.on(0, 'everything'), dur: 0.9, ease: ease.linear });
  const threads = tl.channel('threads', 0);
  tl.tween(threads, 1, { at: voice.on(0, 'trace'), dur: 1.0, ease: ease.draw });
  const readOut = tl.channel('readOut', 0);
  tl.tween(readOut, 1, { at: voice.on(1, 'before'), dur: 0.6, ease: ease.move });

  // line 1
  retitle(2, voice.on(1, 'plan the pictures'));
  const sketch = tl.channel('sketch', 0);
  tl.tween(sketch, 1, { at: voice.on(1, 'plan the pictures'), dur: 1.6, ease: ease.draw });
  tl.tween(pose, POSE_CARD, { at: voice.on(1, 'each chapter'), dur: 1.0, ease: ease.move });
  tl.tween(titleU, 0, { at: voice.on(1, 'each chapter'), dur: 0.3, ease: ease.linear });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(1, 'each chapter') + 0.3, dur: 0.9, ease: ease.linear });
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: voice.on(1, 'one visual'), dur: 0.5, ease: ease.enter });
  tl.tween(banner, 0, { at: voice.on(2, 'build'), dur: 0.4, ease: ease.move });
  const working = tl.channel('working', 0);
  tl.tween(working, 1, { at: voice.on(1, 'machine'), dur: 0.6, ease: ease.enter });

  // line 2
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(2, 'strangest'), dur: 0.6, ease: ease.pop });
  tl.tween(pose, POSE_MID, { at: voice.on(2, 'build'), dur: 1.1, ease: ease.move });
  const cardsOut = tl.channel('cardsOut', 0);
  tl.tween(cardsOut, 1, { at: voice.on(2, 'build'), dur: 0.5, ease: ease.move });
  const real = tl.channel('real', 0);
  tl.tween(real, 1, { at: voice.on(2, 'tiny editor'), dur: 0.8, ease: ease.enter });
  retitle(3, voice.on(2, 'explain itself'));
  const stageName = tl.channel('stageName', 0);
  tl.tween(stageName, 1, { at: voice.on(2, 'stage'), dur: 0.4, ease: ease.enter });
  const stagePulse = tl.channel('stagePulse', 0);
  tl.tween(stagePulse, 1, { at: voice.on(2, 'stage'), dur: 1.0, ease: ease.linear });
  const tlName = tl.channel('tlName', 0);
  tl.tween(tlName, 1, { at: voice.on(2, 'timeline'), dur: 0.4, ease: ease.enter });
  const tlPulse = tl.channel('tlPulse', 0);
  tl.tween(tlPulse, 1, { at: voice.on(2, 'timeline'), dur: 1.0, ease: ease.linear });

  // the playhead of the little scene
  const ph = tl.channel('ph', 0);
  tl.tween(ph, MINI, { at: voice.on(2, 'tiny editor') + 0.6, dur: 6.5, ease: ease.linear });

  // line 3: channels and tweens
  tl.tween(pose, POSE_LEFT, { at: voice.on(3, 'scene'), dur: 1.0, ease: ease.move });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(3, 'channels'), dur: 0.8, ease: ease.enter });
  const chLabel = tl.channel('chLabel', 0);
  tl.tween(chLabel, 1, { at: voice.on(3, 'named values'), dur: 0.5, ease: ease.enter });
  tl.tween(ph, 0.6, { at: voice.on(3, 'change over'), dur: 1.3, ease: ease.move });
  const barLit = tl.channel('barLit', 0);
  tl.tween(barLit, 1, { at: voice.on(3, 'colored bar'), dur: 0.5, ease: ease.enter });
  const chOut = tl.channel('chOut', 0);
  tl.tween(chOut, 1, { at: voice.on(3, 'tween') - 0.3, dur: 0.4, ease: ease.move });
  const twLabel = tl.channel('twLabel', 0);
  tl.tween(twLabel, 1, { at: voice.on(3, 'tween'), dur: 0.5, ease: ease.enter });
  tl.tween(ph, 5.4, { at: voice.on(3, 'take'), dur: 1.9, ease: ease.linear });
  const fromTo = tl.channel('fromTo', 0);
  tl.tween(fromTo, 1, { at: voice.on(3, 'from here'), dur: 0.4, ease: ease.enter });
  const toTag = tl.channel('toTag', 0);
  tl.tween(toTag, 1, { at: voice.on(3, 'there'), dur: 0.4, ease: ease.enter });
  const easing = tl.channel('easing', 0);
  tl.tween(easing, 1, { at: voice.on(3, 'easing'), dur: 0.5, ease: ease.enter });
  tl.tween(ph, MINI, { at: voice.on(3, 'easing') + 0.3, dur: 1.6, ease: ease.linear });
  const l3Out = tl.channel('l3Out', 0);
  tl.tween(l3Out, 1, { at: voice.at(4) + 0.4, dur: 0.5, ease: ease.move });

  // line 4: nothing kept between frames, picture = f(t)
  const secrets = tl.channel('secrets', 0);
  tl.tween(secrets, 1, { at: voice.on(4, 'never keeps'), dur: 0.5, ease: ease.enter });
  tl.set(ph, MOMENT, voice.on(4, 'ask'));
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(4, 'ask'), dur: 0.5, ease: ease.enter });
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: voice.on(4, 'scratch') - 0.1, dur: 0.9, ease: ease.linear });
  const sample = tl.channel('sample', 0);
  tl.tween(sample, 1, { at: voice.on(4, 'sample'), dur: 0.5, ease: ease.enter });
  const drawV = tl.channel('drawV', 0);
  tl.tween(drawV, 1, { at: voice.on(4, 'draw the values'), dur: 0.7, ease: ease.draw });
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(l4Out, 1, { at: voice.on(5, 'scrub'), dur: 0.5, ease: ease.move });

  // line 5: scrub, jump back, jump forward, the same picture
  tl.tween(ph, 6.2, { at: voice.on(5, 'scrub'), dur: 0.7, ease: ease.move });
  tl.tween(ph, 2.0, { at: voice.on(5, 'scrub') + 0.75, dur: 0.6, ease: ease.move });
  tl.set(ph, 0.5, voice.on(5, 'jump back'));
  tl.set(ph, 7.5, voice.on(5, 'jump forward'));
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(5, 'the same') - 0.1, dur: 0.4, ease: ease.enter });
  tl.set(ph, MOMENT, voice.on(5, 'time'));
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(5, 'exact'), dur: 0.5, ease: ease.pop });
  const l5Out = tl.channel('l5Out', 0);
  tl.tween(l5Out, 1, { at: voice.on(6, 'blocks') - 0.2, dur: 0.5, ease: ease.move });

  // line 6: the bottom row
  tl.tween(cam, { x: 480, y: 452, k: 1.55 }, { at: voice.on(6, 'bottom'), dur: 1.2, ease: ease.move });
  tl.tween(titleU, 0, { at: voice.on(6, 'bottom'), dur: 0.4, ease: ease.linear });
  const blocks = tl.channel('blocks', 0);
  tl.tween(blocks, 1, { at: voice.on(6, 'blocks'), dur: 0.9, ease: ease.linear });
  tl.set(ph, 0, voice.on(6, 'captions'));
  tl.tween(ph, MINI, { at: voice.on(6, 'captions'), dur: 8, ease: ease.linear });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(6, 'full spoken'), dur: 0.6, ease: ease.move });
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: voice.on(6, 'exact moment'), dur: 0.5, ease: ease.pop });
  const l6Out = tl.channel('l6Out', 0);
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(7), dur: 1.2, ease: ease.move });

  // line 7: the captions are the script
  const namesOut = tl.channel('namesOut', 0);
  tl.tween(namesOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(7, 'those captions'), dur: 1.4, ease: ease.move });
  const second = tl.channel('second', 0);
  tl.tween(second, 1, { at: voice.on(7, 'no second'), dur: 0.4, ease: ease.enter });
  const tear = tl.channel('tear', 0);
  tl.tween(tear, 1, { at: voice.on(7, 'keep'), dur: 0.8, ease: ease.move });

  // line 8: the generator
  const gen = tl.channel('gen', 0);
  tl.tween(gen, 1, { at: voice.on(8, 'generator'), dur: 0.8, ease: ease.move });
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.on(8, 'never opens'), dur: 0.5, ease: ease.move });
  tl.tween(dim, 0, { at: voice.end(8) + 0.4, dur: 0.6, ease: ease.move });
  const bundle = tl.channel('bundle', 0);
  tl.tween(bundle, 1, { at: voice.on(8, 'bundles'), dur: 0.9, ease: ease.move });
  const scanTl = tl.channel('scanTl', 0);
  tl.tween(scanTl, 1, { at: voice.on(8, 'reads'), dur: 1.0, ease: ease.move });
  const order = tl.channel('order', 0);
  tl.tween(order, 1, { at: voice.on(8, 'lifts'), dur: 1.6, ease: ease.linear });
  const sorted = tl.channel('sorted', 0);
  tl.tween(sorted, 1, { at: voice.on(8, 'in order'), dur: 0.4, ease: ease.enter });
  const isScript = tl.channel('isScript', 0);
  tl.tween(isScript, 1, { at: voice.on(8, 'ordered list'), dur: 0.6, ease: ease.linear });
  tl.tween(gen, 2, { at: voice.end(8) + 0.4, dur: 0.8, ease: ease.move });

  // the little scene keeps playing after the captions have left
  const loopStart = voice.at(7) + 1.4;
  for (let at = loopStart; at + MINI < voice.duration - 1; at += MINI + 0.6) {
    tl.set(ph, 0, at);
    tl.tween(ph, MINI, { at, dur: MINI, ease: ease.linear });
  }

  // line 9: this scene is one of those files
  const self = tl.channel('self', 0);
  tl.tween(self, 1, { at: voice.on(9, 'scene'), dur: 1.0, ease: ease.move });
  retitle(4, voice.on(9, 'those files'));
  const lit = tl.channel('lit', 1);
  tl.tween(lit, 2, { at: voice.on(9, 'station'), dur: 0.7, ease: ease.enter });

  return {
    tl, cam, life, pose, winIn, title, titleU, files, lens, claims, threads, readOut, sketch, cards, banner, working,
    pick, cardsOut, real, stageName, stagePulse, tlName, tlPulse, ph, rows, chLabel, chOut, barLit, twLabel, fromTo, toTag,
    easing, l3Out, secrets, ask, flash, sample, drawV, l4Out, ghost, same, l5Out, blocks, open, pin, l6Out, namesOut, lift, second,
    tear, gen, dim, bundle, scanTl, order, sorted, isScript, self, lit,
  };
}
const scene = buildScene();

const TITLES = ['run', 'planner reads the repo', 'pictures first', 'a tiny editor that explains itself', 'this scene is one of those files'];

// ───────── pieces ─────────
function Sphere({ x, y, r, opacity = 1 }: { x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <ellipse cx={x} cy={y + r + 14} rx={r * 0.9} ry={8} fill="#000000" opacity={0.35} />
      <circle cx={x} cy={y} r={r * 1.5} fill={TEAL_HI} opacity={0.07} />
      <circle cx={x} cy={y} r={r} fill={`url(#${ID}-sphere)`} />
      <ellipse cx={x - r * 0.32} cy={y - r * 0.38} rx={r * 0.32} ry={r * 0.2} fill="#ffffff" opacity={0.35} />
    </g>
  );
}

/** a miniature of the editor, for the scene inside the scene */
function MiniEditor({ t, depth }: { t: number; depth: number }): ReactNode {
  return (
    <g>
      <rect x={E.x} y={E.y} width={E.w} height={E.h} rx={22} fill="#0b131b" stroke={TEAL_HI} strokeWidth={6} />
      <rect x={SP.x} y={SP.y} width={SP.w} height={SP.h} rx={14} fill="#101d27" />
      <rect x={TP.x} y={TP.y} width={TP.w} height={TP.h} rx={14} fill="#0e1820" />
      {depth > 0 ? (
        <g transform={`translate(${SP.x + SP.w / 2 - (E.w * 0.24) / 2 - E.x * 0.24} ${SP.y + 6 - E.y * 0.24}) scale(0.24)`}>
          <MiniEditor t={t} depth={depth - 1} />
        </g>
      ) : (
        <circle cx={circleX(t)} cy={CIRCLE_Y} r={circleR(t)} fill={TEAL_HI} />
      )}
      <rect x={tx(X_BAR.a)} y={ROW.x - 12} width={tx(X_BAR.b) - tx(X_BAR.a)} height={24} rx={8} fill={TEAL} />
      <rect x={tx(R_BAR.a)} y={ROW.r - 12} width={tx(R_BAR.b) - tx(R_BAR.a)} height={24} rx={8} fill={VIOLET} />
      {CAPS.map((c, i) => (
        <rect key={i} x={tx(c.a)} y={ROW.cap - 14} width={tx(c.b) - tx(c.a)} height={28} rx={8} fill="#d9e4ea" />
      ))}
      <rect x={tx(t) - 3} y={TP.y + 8} width={6} height={TP.h - 16} fill={BAD} />
    </g>
  );
}

function SketchCard({ i, x, y, u, life, working }: { i: number; x: number; y: number; u: number; life: number; working: number }) {
  if (u <= 0.001) return null;
  const w = CARD.w;
  const h = CARD.h;
  const st = { fill: 'none', stroke: '#c9d6df', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const ph = life * working;
  let art: ReactNode = null;
  if (i === 0) {
    // the issue form
    art = (
      <g>
        <rect x={72} y={22} width={52} height={78} rx={6} {...st} />
        <path d="M72,34 H124" {...st} />
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M80,${46 + k * 12} H${80 + 36 * clamp01(((ph * 0.6 + k * 0.25) % 1.4) / 1)}`} {...st} stroke={TEAL_HI} />
        ))}
      </g>
    );
  } else if (i === 2) {
    // the ribbon that becomes a wave
    const pts = Array.from({ length: 40 }, (_, k) => `${30 + k * 3.5},${64 + Math.sin(k * 0.7 + ph * 4) * 14 * Math.sin((k / 39) * Math.PI)}`).join(' ');
    art = (
      <g>
        <rect x={30} y={26} width={136} height={14} rx={7} {...st} />
        <polyline points={pts} {...st} stroke={TEAL_HI} />
      </g>
    );
  } else if (i === 3) {
    // the browser
    art = (
      <g>
        <rect x={40} y={24} width={116} height={76} rx={6} {...st} />
        <path d="M40,38 H156" {...st} />
        <path d="M88,52 L112,66 L88,80 Z" {...st} stroke={TEAL_HI} opacity={0.6 + 0.4 * Math.sin(ph * 5)} />
      </g>
    );
  } else if (i === 4) {
    // the ring
    art = (
      <g transform={`rotate(${ph * 40} 98 62)`}>
        <circle cx={98} cy={62} r={34} {...st} />
        {[0, 1, 2, 3, 4].map((k) => {
          const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
          return <circle key={k} cx={98 + 34 * Math.cos(a)} cy={62 + 34 * Math.sin(a)} r={6} fill={TEAL_HI} />;
        })}
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y})`} opacity={u}>
      <rect x={0} y={0} width={w} height={h} rx={10} fill="#0d1821" stroke="#4b6072" strokeWidth={2} />
      {art}
    </g>
  );
}

// ───────── render ─────────
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const pose = s.get(scene.pose);
  const winIn = s.get(scene.winIn);
  const t = s.get(scene.ph);
  const title = Math.round(s.get(scene.title));
  const titleU = s.get(scene.titleU);

  const files = s.get(scene.files);
  const lens = s.get(scene.lens);
  const claims = s.get(scene.claims);
  const threads = s.get(scene.threads);
  const readOut = s.get(scene.readOut);
  const readU = 1 - readOut;

  const sketch = s.get(scene.sketch);
  const cards = s.get(scene.cards);
  const banner = s.get(scene.banner);
  const working = s.get(scene.working);
  const pick = s.get(scene.pick);
  const cardsOut = s.get(scene.cardsOut);
  const real = s.get(scene.real);

  const rows = s.get(scene.rows);
  const chLabel = s.get(scene.chLabel) * (1 - s.get(scene.chOut));
  const barLit = s.get(scene.barLit);
  const twLabel = s.get(scene.twLabel) * (1 - s.get(scene.l3Out));
  const fromTo = s.get(scene.fromTo) * (1 - s.get(scene.l3Out));
  const toTag = s.get(scene.toTag) * (1 - s.get(scene.l3Out));
  const easing = s.get(scene.easing) * (1 - s.get(scene.l3Out));

  const l4Out = s.get(scene.l4Out);
  const secrets = s.get(scene.secrets) * (1 - l4Out);
  const ask = s.get(scene.ask) * (1 - l4Out);
  const flash = s.get(scene.flash);
  const sample = s.get(scene.sample) * (1 - l4Out);
  const drawV = s.get(scene.drawV) * (1 - l4Out);
  const l5Out = s.get(scene.l5Out);
  const ghost = s.get(scene.ghost) * (1 - l5Out);
  const same = s.get(scene.same) * (1 - l5Out);

  const cam = s.get(scene.cam);
  const zoom = clamp01((cam.k - 1) / 0.55);
  const blocks = s.get(scene.blocks);
  const open = s.get(scene.open);
  const pin = s.get(scene.pin);
  const l6Out = s.get(scene.l6Out);
  const lift = s.get(scene.lift);
  const second = s.get(scene.second);
  const tear = s.get(scene.tear);

  const gen = s.get(scene.gen);
  const dim = s.get(scene.dim);
  const bundle = s.get(scene.bundle);
  const scanTl = s.get(scene.scanTl);
  const order = s.get(scene.order);
  const sorted = s.get(scene.sorted);
  const isScript = s.get(scene.isScript);
  const selfU = s.get(scene.self);
  const lit = s.get(scene.lit);

  const isCard = pose.s < 0.6;
  // the circle shows up with the real editor; before that it is the sketch's circle
  const cX = circleX(t);
  const cR = circleR(t);
  const flashDip = flash > 0 && flash < 1 ? (flash < 0.35 ? 1 - flash / 0.35 : 0) : 1;
  const flashRing = flash > 0.3 && flash < 1 ? Math.sin(Math.PI * seg(flash, 0.3, 1)) : 0;

  // the editor's panels
  const panelU = real;
  const stagePulse = s.get(scene.stagePulse);
  const tlPulse = s.get(scene.tlPulse);

  // caption blocks: on the timeline, then lifted to the page
  const blockAt = (i: number) => {
    const c = CAPS[i];
    const lu = clamp01(lift * 1.6 - i * 0.3);
    // page position, in stage space; the editor sits at POSE_LEFT here, so its space is the stage's
    const x0 = tx(c.a);
    const y0 = ROW.cap - 15;
    const x1 = PAGE.x + 52;
    const y1 = pageLineY(i) - 26;
    return { x: lerp(x0, x1, lu), y: lerp(y0, y1, lu) - Math.sin(Math.PI * lu) * 60, w: lerp(tx(c.b) - tx(c.a), PAGE.w - 64, lu), h: lerp(30, 58, lu), lu };
  };

  // the generator's place
  const genX = gen <= 1 ? lerp(-260, 470, gen) : lerp(470, 1500, gen - 1);
  const genY = 215;

  const editor = (
    <g>
      {/* window */}
      <rect x={E.x - 10} y={E.y - 10} width={E.w + 20} height={E.h + 20} rx={30} fill={TEAL_HI} opacity={0.05} />
      <rect x={E.x} y={E.y} width={E.w} height={E.h} rx={22} fill={`url(#${ID}-win)`} stroke={isCard && pick > 0 ? TEAL_GLOW : TEAL} strokeWidth={isCard ? 8 : 3} />
      <rect x={E.x + 2} y={E.y + 2} width={E.w - 4} height={40} rx={20} fill="#16242f" />
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={E.x + 28 + k * 22} cy={E.y + 22} r={7} fill={['#f2645f', '#f0a830', '#34d399'][k]} opacity={0.8} />
      ))}
      {!isCard && (
        <T x={E.x + E.w / 2} y={E.y + 31} size={24} anchor="middle" weight={650} color={INK} opacity={titleU * clamp01((pose.s - 0.6) / 0.4)}>
          {TITLES[title]}
        </T>
      )}

      {/* line 0: the planner reads the files; every claim traces back */}
      {files > 0 && readU > 0 && (
        <g opacity={readU}>
          {FILES.map((f, i) => {
            const u = clamp01(files * 3.4 - i);
            if (u <= 0) return null;
            const y = FILE_Y[i];
            const read = clamp01(lens * 3.2 - i * 1.05);
            return (
              <g key={f} opacity={u} transform={`translate(${(1 - u) * -20} 0)`}>
                <rect x={96} y={y - 34} width={330} height={68} rx={12} fill="#0f1c26" stroke={read > 0.5 ? TEAL_HI : '#3b4f61'} strokeWidth={2} />
                <path d={`M118,${y - 20} h22 l10,10 v30 h-32 Z`} fill={read > 0.5 ? TEAL_HI : '#8da2be'} />
                <T x={168} y={y + 10} size={28} mono weight={600} color={read > 0.5 ? INK : DIM}>
                  {f}
                </T>
              </g>
            );
          })}
          {lens > 0 && lens < 1 && (
            <g transform={`translate(${360} ${lerp(FILE_Y[0] - 10, FILE_Y[2] + 10, lens)})`} opacity={Math.sin(Math.PI * lens) * 1.4}>
              <circle r={30} fill={TEAL_GLOW} opacity={0.12} stroke={TEAL_GLOW} strokeWidth={5} />
              <path d="M21,21 L44,44" stroke={TEAL_GLOW} strokeWidth={9} strokeLinecap="round" />
            </g>
          )}
          {FILE_Y.map((y, i) => {
            const u = clamp01(claims * 3.4 - i);
            if (u <= 0) return null;
            const fy = FILE_Y[CLAIM_TO[i]];
            const th = clamp01(threads * 1.6 - i * 0.3);
            return (
              <g key={i} opacity={u}>
                {th > 0 && (
                  <path
                    d={`M600,${y} C520,${y} 510,${fy} 430,${fy}`}
                    fill="none"
                    stroke={TEAL_GLOW}
                    strokeWidth={3}
                    pathLength={1}
                    strokeDasharray={`${th} 1`}
                  />
                )}
                <g transform={`rotate(${[-2, 1.5, -1][i]} 700 ${y})`}>
                  <rect x={600} y={y - 34} width={200} height={68} rx={6} fill={PAPER} />
                  <T x={620} y={y + 9} size={26} weight={700} color={PAPER_INK}>
                    claim
                  </T>
                  <rect x={706} y={y - 10} width={74} height={8} rx={4} fill="#9aa9b6" />
                  <rect x={706} y={y + 6} width={52} height={8} rx={4} fill="#9aa9b6" />
                </g>
              </g>
            );
          })}
          <T x={E.x + E.w / 2} y={480} size={30} anchor="middle" weight={700} opacity={threads}>
            every claim traces to a file
          </T>
        </g>
      )}

      {/* line 1: the sketch (fades into the real editor) */}
      {sketch > 0 && real < 1 && (
        <g opacity={1 - real} fill="none" stroke="#c9d6df" strokeWidth={isCard ? 9 : 5} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M84,120 L876,116 L880,318 L82,322 Z`} pathLength={1} strokeDasharray={`${clamp01(sketch * 2)} 1`} />
          {seg(sketch, 0.35, 0.65) > 0.01 && <path d={`M${circleX(0) + 48},${CIRCLE_Y} a48,48 0 1 1 -1,-4`} pathLength={1} strokeDasharray={`${seg(sketch, 0.35, 0.65)} 1`} stroke={TEAL_HI} />}
          {[ROW.x, ROW.r, ROW.cap].map((y, k) =>
            seg(sketch, 0.55 + k * 0.12, 0.8 + k * 0.1) > 0.01 ? (
              <path key={k} d={`M190,${y} L${880 - k * 20},${y + (k - 1) * 2}`} pathLength={1} strokeDasharray={`${seg(sketch, 0.55 + k * 0.12, 0.8 + k * 0.1)} 1`} />
            ) : null,
          )}
          {working > 0 && <circle cx={circleX(((life * 1.2) % MINI))} cy={CIRCLE_Y} r={20} fill={TEAL_HI} stroke="none" opacity={working * 0.8} />}
        </g>
      )}

      {/* the real editor */}
      {panelU > 0 && (
        <g opacity={panelU}>
          <rect x={SP.x} y={SP.y} width={SP.w} height={SP.h} rx={14} fill={`url(#${ID}-stage)`} stroke={stagePulse > 0 && stagePulse < 1 ? TEAL_GLOW : '#2a3c4c'} strokeWidth={stagePulse > 0 && stagePulse < 1 ? 3 : 1.5} />
          <rect x={TP.x} y={TP.y} width={TP.w} height={TP.h} rx={14} fill="#0c161e" stroke={tlPulse > 0 && tlPulse < 1 ? TEAL_GLOW : '#2a3c4c'} strokeWidth={tlPulse > 0 && tlPulse < 1 ? 3 : 1.5} />
          <T x={SP.x + 18} y={SP.y + 34} size={26} color={DIM} weight={700} opacity={s.get(scene.stageName) * (1 - s.get(scene.namesOut))}>
            Stage
          </T>
          <T x={SP.x + SP.w - 18} y={SP.y + 34} size={24} color={DIM} weight={500} anchor="end" italic opacity={rows}>
            an example
          </T>
          <T x={TP.x + 16} y={TP.y + 30} size={24} color={DIM} weight={700} opacity={s.get(scene.tlName) * (1 - s.get(scene.namesOut))}>
            Timeline
          </T>
          {/* ruler */}
          {Array.from({ length: MINI + 1 }, (_, k) => (
            <rect key={k} x={tx(k) - 1} y={TP.y + 14} width={2} height={k % 2 ? 8 : 14} fill="#4b6072" />
          ))}

          {/* the circle on the stage, computed from the playhead's time */}
          <g opacity={1 - dim * 0.75}>
            {ghost > 0 && <circle cx={circleX(MOMENT)} cy={CIRCLE_Y} r={circleR(MOMENT) + 6} fill="none" stroke={GOOD} strokeWidth={4} strokeDasharray="10 8" opacity={ghost} />}
            {selfU < 1 && <Sphere x={cX} y={CIRCLE_Y} r={cR} opacity={flashDip * (1 - selfU)} />}
            {flashRing > 0 && <circle cx={cX} cy={CIRCLE_Y} r={cR + 10 + 30 * seg(flash, 0.3, 1)} fill="none" stroke={TEAL_GLOW} strokeWidth={4} opacity={flashRing} />}
            {selfU > 0 && (
              <g opacity={selfU}>
                <g transform={`translate(${SP.x + SP.w / 2 - (E.w * 0.4) / 2 - E.x * 0.4} ${SP.y + 10 - E.y * 0.4}) scale(0.4)`}>
                  <MiniEditor t={t} depth={1} />
                </g>
              </g>
            )}
          </g>

          {/* channel rows */}
          {rows > 0 && (
            <g opacity={rows}>
              <T x={150} y={ROW.x + 10} size={28} mono weight={700} anchor="middle" color={TEAL_HI}>
                x
              </T>
              <T x={150} y={ROW.r + 10} size={28} mono weight={700} anchor="middle" color={VIOLET}>
                r
              </T>
              <rect x={tx(0)} y={ROW.x - 1} width={tx(MINI) - tx(0)} height={2} fill="#2a3c4c" />
              <rect x={tx(0)} y={ROW.r - 1} width={tx(MINI) - tx(0)} height={2} fill="#2a3c4c" />
              {barLit > 0 && <rect x={tx(X_BAR.a) - 8} y={ROW.x - ROW_H / 2 - 8} width={tx(X_BAR.b) - tx(X_BAR.a) + 16} height={ROW_H + 16} rx={14} fill={TEAL_GLOW} opacity={0.18 * barLit} />}
              <rect x={tx(X_BAR.a)} y={ROW.x - ROW_H / 2} width={(tx(X_BAR.b) - tx(X_BAR.a)) * clamp01(rows * 1.4)} height={ROW_H} rx={9} fill={TEAL} />
              <rect x={tx(R_BAR.a)} y={ROW.r - ROW_H / 2} width={(tx(R_BAR.b) - tx(R_BAR.a)) * clamp01(rows * 1.4 - 0.3)} height={ROW_H} rx={9} fill={VIOLET} />
              {/* from, to, easing on the x bar */}
              <T x={tx(X_BAR.a) + 12} y={ROW.x + 9} size={24} weight={750} color="#ffffff" opacity={fromTo}>
                from 0
              </T>
              <T x={tx(X_BAR.b) - 12} y={ROW.x + 9} size={24} weight={750} color="#ffffff" anchor="end" opacity={toTag}>
                to 300
              </T>
              {easing > 0 && (
                <g opacity={easing}>
                  <path
                    d={Array.from({ length: 21 }, (_, k) => `${k ? 'L' : 'M'}${(tx(X_BAR.a) + tx(X_BAR.b)) / 2 - 40 + k * 4},${ROW.x + 12 - cubic(k / 20) * 24}`).join(' ')}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          )}

          {/* caption row */}
          {blocks > 0 &&
            CAPS.map((c, i) => {
              const u = clamp01(blocks * 3.4 - i) * (1 - (i === 0 ? 0 : 0));
              if (u <= 0) return null;
              const b = blockAt(i);
              if (b.lu > 0) return null; // drawn on top, outside the editor group
              const on = t >= c.a && t <= c.b;
              return (
                <g key={i} opacity={u}>
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={on ? '#ffffff' : '#cfdbe2'} stroke={on ? TEAL_GLOW : 'none'} strokeWidth={3} />
                  <T x={b.x + 10} y={b.y + 21} size={15} weight={700} color={PAPER_INK} opacity={zoom}>
                    {c.text.slice(0, i === 2 ? 16 : 18) + '…'}
                  </T>
                </g>
              );
            })}

          {/* the playhead */}
          {t >= 0 && (
            <g>
              <rect x={tx(t) - 2.5} y={TP.y + 10} width={5} height={TP.h - 20} rx={2} fill={BAD} />
              <path d={`M${tx(t) - 10},${TP.y + 6} h20 l-10,12 Z`} fill={BAD} />
            </g>
          )}
          {/* line 4: picture = f(t), a bracket from the playhead up to the stage */}
          {ask > 0 && (
            <g opacity={ask}>
              <path d={`M${tx(MOMENT)},${TP.y + 6} V${CIRCLE_Y + circleR(MOMENT) + 12}`} stroke={TEAL_GLOW} strokeWidth={3} strokeDasharray="6 8" strokeDashoffset={-life * 24} />
              <rect x={tx(MOMENT) + 14} y={SP.y + SP.h - 60} width={250} height={48} rx={12} fill="#0b141c" stroke={TEAL_GLOW} strokeWidth={2} />
              <T x={tx(MOMENT) + 139} y={SP.y + SP.h - 26} size={30} mono weight={700} anchor="middle" color={TEAL_GLOW}>
                picture = f(t)
              </T>
            </g>
          )}
          {sample > 0 &&
            [ROW.x, ROW.r].map((y, k) => (
              <g key={k} opacity={sample}>
                <circle cx={tx(MOMENT)} cy={y} r={11 + 3 * Math.sin(life * 6)} fill="#ffffff" stroke={k ? VIOLET : TEAL} strokeWidth={4} />
                {drawV > 0 && (
                  <path
                    d={`M${tx(MOMENT)},${y} C${tx(MOMENT) - 120},${y - 60} ${circleX(MOMENT) - 40},${CIRCLE_Y + 120} ${circleX(MOMENT)},${CIRCLE_Y + circleR(MOMENT) * (k ? 0.2 : 0.9)}`}
                    fill="none"
                    stroke={k ? VIOLET : TEAL_HI}
                    strokeWidth={3}
                    pathLength={1}
                    strokeDasharray={`${drawV} 1`}
                  />
                )}
              </g>
            ))}

          {/* line 8: reading the timeline */}
          {scanTl > 0 && scanTl < 1 && <rect x={lerp(TP.x, TP.x + TP.w - 30, scanTl)} y={TP.y + 4} width={30} height={TP.h - 8} rx={8} fill={TEAL_GLOW} opacity={0.35 * Math.sin(Math.PI * scanTl)} />}
        </g>
      )}
    </g>
  );

  const cardsU = cards * (1 - cardsOut);
  const pickLift = pick * (1 - cardsOut);

  return (
    <Camera {...cam}>
      <defs>
        <linearGradient id={`${ID}-win`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13222d" />
          <stop offset="1" stopColor="#0a1218" />
        </linearGradient>
        <radialGradient id={`${ID}-stage`} cx="50%" cy="45%" r="70%">
          <stop offset="0" stopColor="#14303a" />
          <stop offset="1" stopColor="#0b161e" />
        </radialGradient>
        <radialGradient id={`${ID}-sphere`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor={TEAL_GLOW} />
          <stop offset="0.55" stopColor={TEAL_HI} />
          <stop offset="1" stopColor="#0e5b5b" />
        </radialGradient>
      </defs>

      {/* line 1: the five chapter cards */}
      {cardsU > 0 && (
        <g>
          <T x={640} y={218} size={34} anchor="middle" weight={750} opacity={banner}>
            one visual idea per chapter
          </T>
          {[0, 1, 2, 3, 4].map((i) => {
            const u = i === 1 ? 1 : clamp01(cards * 5 - (i < 1 ? i : i - 1) * 1.1);
            return (
              <g key={i} opacity={u * cardsU}>
                {i !== 1 && <SketchCard i={i} x={cardX(i)} y={CARD.y} u={1} life={life} working={working} />}
                <T x={cardX(i) + CARD.w / 2} y={CARD.y + CARD.h + 44 - (i === 1 ? pickLift * 18 : 0)} size={28} anchor="middle" weight={700} color={i === 1 && pick > 0 ? TEAL_GLOW : DIM}>
                  {String(i + 1)}
                </T>
              </g>
            );
          })}
        </g>
      )}

      {/* the hero window */}
      <g transform={`translate(${pose.x} ${pose.y - (isCard ? pickLift * 18 : 0) + (1 - winIn) * 40}) scale(${pose.s})`} opacity={winIn}>
        {editor}
      </g>

      {/* line 6: one block opens to its sentence; a pin on its moment */}
      {open > 0 && l6Out < 1 && (
        <g opacity={1 - l6Out}>
          <g transform={`translate(${tx(CAPS[0].a)} ${ROW.cap - 30}) scale(${0.4 + 0.6 * open})`} opacity={clamp01(open * 2)}>
            <rect x={0} y={-58} width={430} height={50} rx={12} fill="#ffffff" stroke={TEAL_GLOW} strokeWidth={3} />
            <path d="M18,-9 L30,8 L42,-9 Z" fill="#ffffff" />
            <T x={16} y={-25} size={22} weight={700} color={PAPER_INK}>
              {CAPS[0].text}
            </T>
          </g>
          <T x={tx(CAPS[0].a) + 4} y={ROW.cap - 104} size={21} weight={750} color={INK} opacity={open}>
            caption = one spoken sentence
          </T>
        </g>
      )}
      {pin > 0 && l6Out < 1 && (
        <g opacity={1 - l6Out}>
          <path d={`M${tx(CAPS[0].a)},${TP.y + 8} V${ROW.cap + 24}`} stroke={GOOD} strokeWidth={3} />
          <circle cx={tx(CAPS[0].a)} cy={ROW.cap + 24} r={8 * pin} fill={GOOD} />
          <rect x={tx(CAPS[0].a) + 4} y={ROW.cap + 24} width={222} height={30} rx={8} fill="#0a1218" opacity={pin} />
          <T x={tx(CAPS[0].a) + 12} y={ROW.cap + 46} size={21} weight={750} color={GOOD} opacity={pin}>
            placed at its moment
          </T>
        </g>
      )}

      {/* right column labels (lines 3–5) */}
      {chLabel > 0 && (
        <g opacity={chLabel}>
          <path d={`M926,${ROW.x} H${E.x + E.w + 2}`} stroke={TEAL_HI} strokeWidth={2} strokeDasharray="4 6" />
          <T x={940} y={ROW.x - 22} size={28} weight={750} color={TEAL_HI}>
            channel =
          </T>
          <T x={940} y={ROW.x + 12} size={28} weight={750} color={TEAL_HI}>
            a named value
          </T>
        </g>
      )}
      {twLabel > 0 && (
        <g opacity={twLabel}>
          <T x={940} y={250} size={28} weight={750}>
            tween =
          </T>
          <T x={940} y={284} size={26} weight={600}>
            move a value from
          </T>
          <T x={940} y={316} size={26} weight={600}>
            here to there
          </T>
        </g>
      )}
      {easing > 0 && (
        <T x={(tx(X_BAR.a) + tx(X_BAR.b)) / 2} y={ROW.x - 26} size={24} weight={750} anchor="middle" color={TEAL_GLOW} opacity={easing}>
          easing
        </T>
      )}
      {secrets > 0 && (
        <g opacity={secrets}>
          <T x={940} y={200} size={28} weight={750}>
            nothing kept
          </T>
          <T x={940} y={236} size={28} weight={750}>
            between frames
          </T>
        </g>
      )}
      {same > 0 && (
        <g opacity={same}>
          <Tick x={966} y={226} r={26} u={same} />
          <T x={1004} y={216} size={28} weight={750} color={GOOD}>
            same t →
          </T>
          <T x={1004} y={250} size={28} weight={750} color={GOOD}>
            same picture
          </T>
        </g>
      )}

      {/* line 7: the script page */}
      {lift > 0 && (
        <g>
          {second > 0 && (
            <g
              transform={`translate(${tear * 60} ${tear * 260}) rotate(${-5 + tear * 22} ${PAGE.x + PAGE.w / 2} ${PAGE.y + PAGE.h / 2})`}
              opacity={second * (1 - clamp01(tear * 1.4 - 0.3))}
            >
              <rect x={PAGE.x - 26} y={PAGE.y + 22} width={PAGE.w} height={PAGE.h} rx={14} fill="#2a3440" stroke="#5b6b80" strokeWidth={2} />
              <T x={PAGE.x - 10} y={PAGE.y + PAGE.h + 4} size={26} weight={700} color={BAD}>
                second copy
              </T>
              <Strike x0={PAGE.x - 14} y0={PAGE.y + PAGE.h - 4} x1={PAGE.x + 160} y1={PAGE.y + PAGE.h - 4} u={second} width={4} />
            </g>
          )}
          <g opacity={clamp01(lift * 2)}>
            <rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={14} fill="#0f1b24" stroke={isScript > 0 ? TEAL_GLOW : '#4b6072'} strokeWidth={isScript > 0 ? 3 : 2} />
            <T x={PAGE.x + 18} y={PAGE.y + 42} size={26} weight={800} color={TEAL_HI}>
              {isScript > 0.5 ? 'the script' : 'captions = the script'}
            </T>
            {CAPS.map((_, i) => (
              <T key={i} x={PAGE.x + 20} y={pageLineY(i) + 2} size={28} weight={800} color={TEAL_HI} opacity={clamp01(lift * 1.6 - i * 0.3)}>
                {String(i + 1)}
              </T>
            ))}
          </g>
        </g>
      )}

      {/* caption blocks in flight to the page and on it */}
      {CAPS.map((c, i) => {
        const b = blockAt(i);
        if (b.lu <= 0) return null;
        const lit = clamp01(order * 3 - i);
        return (
          <g key={i}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={lit > 0 && lit < 1 ? '#ffffff' : '#dbe5eb'} stroke={lit > 0 && lit < 1 ? TEAL_GLOW : 'none'} strokeWidth={4} />
            {b.lu > 0.67 && (
              <text x={b.x + 12} y={b.y + 24} fontSize={21} fontWeight={650} fill={PAPER_INK} fontFamily={UI} opacity={clamp01(b.lu * 3 - 2)}>
                {c.lines.map((ln, k) => (
                  <tspan key={k} x={b.x + 12} dy={k ? 25 : 0}>
                    {ln}
                  </tspan>
                ))}
              </text>
            )}
          </g>
        );
      })}

      {/* line 8: the generator */}
      {gen > 0 && gen < 2 && (
        <g transform={`translate(${genX} ${genY})`}>
          <rect x={-120} y={-62} width={240} height={124} rx={20} fill="#1b2733" stroke={TEAL_HI} strokeWidth={3} />
          <g transform={`translate(-70 0) rotate(${life * 90})`}>
            {Array.from({ length: 8 }, (_, k) => (
              <rect key={k} x={-5} y={-30} width={10} height={14} rx={2} fill={TEAL_HI} transform={`rotate(${k * 45})`} />
            ))}
            <circle r={20} fill="none" stroke={TEAL_HI} strokeWidth={8} />
          </g>
          <T x={30} y={-14} size={26} weight={800} anchor="middle">
            generator
          </T>
          {[
            { a: 'never opens', b: 'the app', u: sorted > 0 ? 1 - sorted : dim, c: DIM },
            { a: 'sorted by', b: 'start time', u: sorted, c: TEAL_GLOW },
          ].map((l) =>
            l.u > 0.01 ? (
              <text key={l.a} x={30} y={22} textAnchor="middle" fontSize={22} fontWeight={650} fill={l.c} fontFamily={UI} opacity={l.u}>
                <tspan x={30}>{l.a}</tspan>
                <tspan x={30} dy={26}>
                  {l.b}
                </tspan>
              </text>
            ) : null,
          )}
          {/* the bundle */}
          {bundle > 0 && (
            <g transform={`translate(${lerp(0, -40, bundle)} ${lerp(-150, -96, bundle)}) scale(${lerp(1.6, 1, bundle)})`} opacity={clamp01(bundle * 2) * (1 - clamp01((gen - 1) * 3))}>
              <path d="M-26,-8 L0,-22 L26,-8 L26,22 L0,36 L-26,22 Z" fill="#c69c5d" stroke="#8a6630" strokeWidth={2.5} />
              <path d="M-26,-8 L0,6 L26,-8 M0,6 V36" fill="none" stroke="#8a6630" strokeWidth={2.5} />
              <T x={40} y={14} size={22} weight={700} color={INK}>
                scene
              </T>
            </g>
          )}
        </g>
      )}
      {order > 0 && order < 1 &&
        CAPS.map((_, i) => {
          const u = clamp01(order * 3 - i);
          if (u <= 0 || u >= 1) return null;
          const x = lerp(genX + 120, PAGE.x + 20, u);
          const y = lerp(genY, pageLineY(i) - 6, u);
          return <circle key={i} cx={x} cy={y} r={10} fill={TEAL_GLOW} opacity={Math.sin(Math.PI * u)} />;
        })}

      <StationRing lit={lit} below label="Station 2: the script" labelU={clamp01(lit - 1)} pulse={1} pulseU={lit < 1.5 ? 0.5 + 0.5 * Math.sin(life * 2.4) : 0} opacity={1 - zoom} />
    </Camera>
  );
}

export const vizScene = () => scene;
