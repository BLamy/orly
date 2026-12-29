// Transformers, chapter 1: one cat chip becomes four numbers, sixteen toy words settle on a flat map, a protractor
// measures their cosines, and king − man + woman lands on queen.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import type { ReactElement } from 'react';
import {
  ATTN,
  Arrow,
  Bars,
  Chip,
  DIM,
  Defs,
  GOLD,
  Glow,
  INK,
  Label,
  Pool,
  RIGHT,
  ROSE,
  SKY,
  SOFT,
  bump,
  clamp01,
  dot,
  lerp,
  mix,
  mono,
  norm,
  stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-transformers-1';

// ── the sixteen toy words (the book's own made-up numbers) ────────────────
type Group = 'people' | 'royals' | 'animals' | 'foods';
interface Word {
  w: string;
  v: number[];
  g: Group;
}
const WORDS: Word[] = [
  { w: 'man', v: [-1.0, 0.1, 0.5, 0.0], g: 'people' },
  { w: 'woman', v: [1.0, 0.1, 0.4, 0.0], g: 'people' },
  { w: 'boy', v: [-1.0, 0.0, 0.2, 0.0], g: 'people' },
  { w: 'girl', v: [1.0, 0.0, 0.2, 0.0], g: 'people' },
  { w: 'king', v: [-1.0, 1.0, 0.5, 0.0], g: 'royals' },
  { w: 'queen', v: [1.0, 1.0, 0.45, 0.0], g: 'royals' },
  { w: 'prince', v: [-1.0, 0.8, 0.25, 0.0], g: 'royals' },
  { w: 'princess', v: [1.0, 0.8, 0.25, 0.0], g: 'royals' },
  { w: 'cat', v: [0.15, 0.0, 0.28, 0.05], g: 'animals' },
  { w: 'kitten', v: [0.15, 0.0, 0.04, 0.05], g: 'animals' },
  { w: 'dog', v: [-0.2, 0.0, 0.42, 0.05], g: 'animals' },
  { w: 'puppy', v: [-0.2, 0.0, 0.14, 0.05], g: 'animals' },
  { w: 'horse', v: [0.0, 0.05, 0.85, 0.05], g: 'animals' },
  { w: 'apple', v: [0.0, 0.0, 0.1, 1.0], g: 'foods' },
  { w: 'bread', v: [0.3, 0.0, 0.2, 0.95], g: 'foods' },
  { w: 'cake', v: [-0.3, 0.1, 0.1, 0.88], g: 'foods' },
];
const N = WORDS.length;
const IX = (w: string): number => WORDS.findIndex((x) => x.w === w);
const GROUP_COLOR: Record<Group, string> = { people: '#b8c4d6', royals: GOLD, animals: SKY, foods: ROSE };

// the flat view: (v·PX, v·PY), scaled to the stage. Linear, so arrows copied in 4-D stay arrows on the map.
const PX = [0.55, 1.35, 0.25, -1.3];
const PY = [0.1, 1.1, -1.1, 1.05];
const toStage = (v: readonly number[]): [number, number] => [
  100 + ((dot(v, PX) + 1.75) / 4.2) * 1080,
  540 - ((dot(v, PY) + 1.0) / 2.25) * 440,
];
const FLAT = WORDS.map((w) => toStage(w.v));

// the loose scatter of line 1 (seeded, kept apart)
const SCATTER: [number, number][] = (() => {
  const rand = mulberry32(1601);
  const out: [number, number][] = [];
  while (out.length < N) {
    const p: [number, number] = [110 + rand() * 470, 150 + rand() * 340];
    if (out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 78)) out.push(p);
  }
  return out;
})();

// cosines, back in all four numbers
const CAT = WORDS[IX('cat')].v;
const DOG = WORDS[IX('dog')].v;
const APPLE = WORDS[IX('apple')].v;
const COS_DOG = dot(CAT, DOG) / (norm(CAT) * norm(DOG)); // 0.60
const COS_APPLE = dot(CAT, APPLE) / (norm(CAT) * norm(APPLE)); // 0.24
const ANG_DOG = Math.acos(COS_DOG);
const ANG_APPLE = Math.acos(COS_APPLE);

// the analogies: king − man + woman, dog − puppy + kitten
const add = (a: readonly number[], b: readonly number[], c: readonly number[]) => a.map((x, i) => x - b[i] + c[i]);
const RES1 = toStage(add(WORDS[IX('king')].v, WORDS[IX('man')].v, WORDS[IX('woman')].v)); // [1, 1, 0.4, 0]
const RES2 = toStage(add(WORDS[IX('dog')].v, WORDS[IX('puppy')].v, WORDS[IX('kitten')].v)); // [0.15, 0, 0.32, 0.05]
const P = (w: string): [number, number] => FLAT[IX(w)];

// where each label sits beside its dot
const LBL: Record<string, [number, number, 'start' | 'middle' | 'end']> = {
  man: [-16, 12, 'end'],
  woman: [16, 10, 'start'],
  king: [-16, -10, 'end'],
  queen: [0, -30, 'middle'],
  cat: [16, 8, 'start'],
  dog: [-16, 12, 'end'],
  puppy: [-16, -6, 'end'],
  kitten: [14, -16, 'start'],
};

// ── the map's camera: world point (cx, cy) is drawn at screen (sx, sy), scaled by k ─
interface View {
  cx: number;
  cy: number;
  k: number;
  sx: number;
  sy: number;
}
const HOME: View = { cx: 640, cy: 340, k: 1, sx: 640, sy: 340 };
const view = (v: View, p: readonly [number, number]): [number, number] => [(p[0] - v.cx) * v.k + v.sx, (p[1] - v.cy) * v.k + v.sy];

// the protractor of lines 4 and 5
const O: [number, number] = [600, 482];
const R = 300;
const polar = (a: number, r: number): [number, number] => [O[0] + Math.cos(a) * r, O[1] - Math.sin(a) * r];
const arcD = (a0: number, a1: number, r: number): string => {
  const [x0, y0] = polar(a0, r);
  const [x1, y1] = polar(a1, r);
  return `M ${x0} ${y0} A ${r} ${r} 0 0 0 ${x1} ${y1}`;
};

// the 300 thin bars of the paper's model: a sketch, not data
const BIG_VEC: number[] = (() => {
  const rand = mulberry32(300);
  return Array.from({ length: 300 }, () => {
    const u = rand() + rand() + rand() - 1.5;
    return u * 1.3;
  });
})();

// ── timeline ──────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the cat chip and its four numbers
  const chipIn = tl.channel('chipIn', 0);
  const tokenLbl = tl.channel('tokenLbl', 0);
  const barsDrop = tl.channel('barsDrop', 0);
  const vecLbl = tl.channel('vecLbl', 0);
  const toDot = tl.channel('toDot', 0);
  tl.tween(chipIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(tokenLbl, 1, { at: voice.on(0, 'never') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(barsDrop, 1, { at: voice.on(0, 'list'), dur: 1.1, ease: ease.move });
  tl.tween(vecLbl, 1, { at: voice.on(0, 'a list') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tokenLbl, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(vecLbl, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(toDot, 1, { at: voice.on(1, 'sixteen'), dur: 1.1, ease: ease.move });

  // line 1: sixteen dots, then king's four features
  const dotsIn = tl.channel('dotsIn', 0);
  const tag = tl.channel('tag', 0);
  const kingVec = tl.channel('kingVec', 0);
  const feat = tl.channel('feat', 0);
  tl.tween(dotsIn, 1, { at: voice.on(1, 'sixteen'), dur: 1.4, ease: ease.linear });
  tl.tween(tag, 1, { at: voice.on(1, 'toy'), dur: 0.5, ease: ease.enter });
  tl.tween(kingVec, 1, { at: voice.on(1, 'four') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(feat, 1, { at: voice.on(1, 'gender'), dur: 0.4, ease: ease.enter });
  tl.tween(feat, 2, { at: voice.on(1, 'royalty'), dur: 0.4, ease: ease.enter });
  tl.tween(feat, 3, { at: voice.on(1, 'size'), dur: 0.4, ease: ease.enter });
  tl.tween(feat, 4, { at: voice.on(1, 'edibility'), dur: 0.4, ease: ease.enter });

  // line 2: lay them out flat
  const flat = tl.channel('flat', 0);
  const axes = tl.channel('axes', 0);
  tl.tween(kingVec, 0, { at: voice.on(2, 'Lay'), dur: 0.8, ease: ease.move });
  tl.tween(flat, 1, { at: voice.on(2, 'Lay'), dur: 2.2, ease: ease.move });
  tl.tween(axes, 1, { at: voice.on(2, 'two'), dur: 0.8, ease: ease.draw });

  // line 3: three halos
  const halo = tl.channel('halo', 0);
  const haloOut = tl.channel('haloOut', 1);
  tl.tween(halo, 1, { at: voice.on(3, 'animals'), dur: 0.7, ease: ease.enter });
  tl.tween(halo, 2, { at: voice.on(3, 'royals'), dur: 0.7, ease: ease.enter });
  tl.tween(halo, 3, { at: voice.on(3, 'foods'), dur: 0.7, ease: ease.enter });
  tl.tween(haloOut, 0, { at: voice.at(4), dur: 0.8, ease: ease.move });
  tl.tween(axes, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });

  // the map's camera
  const cam = tl.channel<View>('cam', HOME);
  tl.tween(cam, { cx: 640, cy: 340, k: 0.45, sx: 300, sy: 340 }, { at: voice.at(4), dur: 1.3, ease: ease.move });
  tl.tween(cam, HOME, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(cam, { cx: 548, cy: 400, k: 2.3, sx: 640, sy: 320 }, { at: voice.at(9), dur: 1.6, ease: ease.move });
  tl.tween(cam, { cx: 640, cy: 340, k: 0.5, sx: 640, sy: 440 }, { at: voice.at(11), dur: 1.3, ease: ease.move });
  tl.tween(cam, { cx: 640, cy: 340, k: 0.3, sx: 260, sy: 410 }, { at: voice.on(11, 'hundreds') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(cam, { cx: 640, cy: 330, k: 1.15, sx: 690, sy: 350 }, { at: voice.at(12), dur: 1.5, ease: ease.move });

  // per-word brightness and per-word name
  const ones = WORDS.map(() => 1);
  const only = (ws: string[], rest: number) => WORDS.map((w) => (ws.includes(w.w) ? 1 : rest));
  const lit = tl.channel<number[]>('lit', ones);
  const names = tl.channel<number[]>('names', WORDS.map(() => 0));
  const nm = (ws: string[]) => WORDS.map((w) => (ws.includes(w.w) ? 1 : 0));
  tl.tween(lit, only(['cat', 'dog', 'apple'], 0.4), { at: voice.at(4), dur: 1, ease: ease.move });
  tl.tween(lit, only(['man', 'woman'], 0.28), { at: voice.at(6), dur: 1, ease: ease.move });
  tl.tween(names, nm(['man', 'woman']), { at: voice.at(6) + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(lit, only(['man', 'woman', 'king'], 0.28), { at: voice.on(7, 'king'), dur: 0.5, ease: ease.enter });
  tl.tween(names, nm(['man', 'woman', 'king']), { at: voice.on(7, 'king'), dur: 0.5, ease: ease.enter });
  tl.tween(lit, only(['man', 'woman', 'king', 'queen'], 0.28), { at: voice.on(8, 'queen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(names, nm(['man', 'woman', 'king', 'queen']), { at: voice.on(8, 'queen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lit, only(['dog', 'puppy', 'kitten', 'cat'], 0.3), { at: voice.at(9), dur: 1, ease: ease.move });
  tl.tween(names, nm(['dog', 'puppy', 'kitten', 'cat']), { at: voice.at(9) + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(names, WORDS.map(() => 0), { at: voice.at(11), dur: 0.5, ease: ease.move });
  tl.tween(lit, ones, { at: voice.at(11), dur: 0.8, ease: ease.move });
  tl.tween(lit, only(['king', 'man', 'woman', 'queen', 'dog', 'puppy', 'kitten', 'cat'], 0.3), { at: voice.at(12), dur: 1, ease: ease.move });
  tl.tween(names, nm(['king', 'man', 'woman', 'queen']), { at: voice.at(12) + 0.6, dur: 0.6, ease: ease.enter });

  // lines 4 and 5: the protractor
  const gauge = tl.channel('gauge', 0);
  const dogAng = tl.channel('dogAng', 0);
  const appleAng = tl.channel('appleAng', 0);
  const tag4 = tl.channel('tag4', 0);
  const n06 = tl.channel('n06', 0);
  const n02 = tl.channel('n02', 0);
  const linkD = tl.channel('linkD', 0);
  const linkA = tl.channel('linkA', 0);
  tl.tween(gauge, 1, { at: voice.on(4, 'cosine') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(dogAng, ANG_DOG, { at: voice.on(4, 'angle'), dur: 1.2, ease: ease.move });
  tl.tween(tag4, 1, { at: voice.on(4, 'back'), dur: 0.5, ease: ease.enter });
  tl.tween(tag4, 0, { at: voice.on(5, 'cosine'), dur: 0.5, ease: ease.move });
  tl.tween(linkD, 1, { at: voice.on(5, 'Cat'), dur: 0.8, ease: ease.draw });
  tl.tween(n06, 1, { at: voice.on(5, 'zero') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(appleAng, ANG_APPLE, { at: voice.on(5, 'apple') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(linkA, 1, { at: voice.on(5, 'Cat#2'), dur: 0.8, ease: ease.draw });
  tl.tween(n02, 1, { at: voice.on(5, 'zero#2') - 0.1, dur: 0.5, ease: ease.enter });
  for (const ch of [gauge, n06, n02, linkD, linkA]) tl.tween(ch, 0, { at: voice.at(6), dur: 0.7, ease: ease.move });

  // lines 6 to 8: man → woman, king − man + woman
  const gender = tl.channel('gender', 0);
  const genderName = tl.channel('genderName', 0);
  const royal = tl.channel('royal', 0);
  const copy1 = tl.channel('copy1', 0);
  const slide1 = tl.channel('slide1', 0);
  const res1 = tl.channel('res1', 0);
  const ring1 = tl.channel('ring1', 0);
  const near = tl.channel('near', 0);
  const kq = tl.channel('kq', 0);
  const glow1 = tl.channel('glow1', 0);
  const sum1 = tl.channel('sum1', 0);
  const one = tl.channel('one', 1); // the first trick, at full strength or a whisper
  tl.tween(gender, 1, { at: voice.on(6, 'directions'), dur: 1.0, ease: ease.draw });
  tl.tween(genderName, 1, { at: voice.on(6, 'directions') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(sum1, 1, { at: voice.on(7, 'king'), dur: 0.4, ease: ease.enter });
  tl.tween(royal, 1, { at: voice.on(7, 'subtract'), dur: 0.9, ease: ease.draw });
  tl.tween(sum1, 2, { at: voice.on(7, 'subtract'), dur: 0.4, ease: ease.enter });
  tl.tween(copy1, 1, { at: voice.on(7, 'add') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(slide1, 1, { at: voice.on(7, 'add'), dur: 1.0, ease: ease.move });
  tl.tween(sum1, 3, { at: voice.on(7, 'add'), dur: 0.4, ease: ease.enter });
  tl.tween(res1, 1, { at: voice.on(7, 'add') + 0.9, dur: 0.5, ease: ease.pop });
  tl.tween(sum1, 4, { at: voice.on(7, 'real'), dur: 0.5, ease: ease.enter });
  tl.tween(ring1, 1, { at: voice.on(8, 'queen') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(near, 1, { at: voice.on(8, 'nearest'), dur: 0.5, ease: ease.enter });
  tl.tween(glow1, 1, { at: voice.on(8, 'gender'), dur: 0.6, ease: ease.enter });
  tl.tween(kq, 1, { at: voice.on(8, 'gender'), dur: 0.9, ease: ease.draw });
  tl.tween(sum1, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(near, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(glow1, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(genderName, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(one, 0, { at: voice.at(9), dur: 0.8, ease: ease.move });

  // lines 9 and 10: dog − puppy + kitten
  const young = tl.channel('young', 0);
  const youngName = tl.channel('youngName', 0);
  const copy2 = tl.channel('copy2', 0);
  const slide2 = tl.channel('slide2', 0);
  const res2 = tl.channel('res2', 0);
  const ring2 = tl.channel('ring2', 0);
  const glow2 = tl.channel('glow2', 0);
  const sum2 = tl.channel('sum2', 0);
  const two = tl.channel('two', 1);
  tl.tween(young, 1, { at: voice.on(9, 'Dog'), dur: 1.0, ease: ease.draw });
  tl.tween(sum2, 1, { at: voice.on(9, 'Dog'), dur: 0.4, ease: ease.enter });
  tl.tween(youngName, 1, { at: voice.on(9, 'young') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(copy2, 1, { at: voice.on(10, 'same'), dur: 0.3, ease: ease.enter });
  tl.tween(slide2, 1, { at: voice.on(10, 'kitten') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(sum2, 2, { at: voice.on(10, 'kitten'), dur: 0.4, ease: ease.enter });
  tl.tween(res2, 1, { at: voice.on(10, 'land'), dur: 0.5, ease: ease.pop });
  tl.tween(ring2, 1, { at: voice.on(10, 'cat'), dur: 0.6, ease: ease.pop });
  tl.tween(sum2, 3, { at: voice.on(10, 'cat'), dur: 0.4, ease: ease.enter });
  tl.tween(glow2, 1, { at: voice.on(10, 'Same'), dur: 0.6, ease: ease.enter });

  // line 11: 4 numbers here, 300 in the paper, right about 60 times in 100
  const four = tl.channel('four', 0);
  const fourX = tl.channel('fourX', 0);
  const big = tl.channel('big', 0);
  const meter = tl.channel('meter', 0);
  const meterFill = tl.channel('meterFill', 0);
  for (const ch of [sum2, youngName, glow2, ring2, ring1]) tl.tween(ch, 0, { at: voice.at(11), dur: 0.5, ease: ease.move });
  tl.tween(two, 0, { at: voice.at(11), dur: 0.6, ease: ease.move });
  tl.tween(one, 0, { at: voice.at(11), dur: 0.6, ease: ease.move });
  tl.tween(four, 1, { at: voice.at(11) + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(fourX, 1, { at: voice.on(11, 'hundreds') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(big, 1, { at: voice.on(11, 'hundreds') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(big, 0, { at: voice.on(11, 'closest') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(meter, 1, { at: voice.on(11, 'closest'), dur: 0.8, ease: ease.enter });
  tl.tween(meterFill, 1, { at: voice.on(11, 'sixty') - 0.1, dur: 1.1, ease: ease.move });

  // line 12: meaning is geometry
  const fin = tl.channel('fin', 0);
  const chipBack = tl.channel('chipBack', 0);
  for (const ch of [four, meter, meterFill]) tl.tween(ch, 0, { at: voice.at(12), dur: 0.6, ease: ease.move });
  tl.tween(one, 1, { at: voice.at(12) + 0.4, dur: 0.9, ease: ease.move });
  tl.tween(two, 1, { at: voice.at(12) + 0.4, dur: 0.9, ease: ease.move });
  tl.tween(fin, 1, { at: voice.on(12, 'Meaning'), dur: 0.7, ease: ease.enter });
  tl.tween(chipBack, 1, { at: voice.on(12, 'never') - 0.1, dur: 0.9, ease: ease.move });

  return {
    tl, life, chipIn, tokenLbl, barsDrop, vecLbl, toDot, dotsIn, tag, kingVec, feat, flat, axes, halo, haloOut, cam,
    lit, names, gauge, dogAng, appleAng, tag4, n06, n02, linkD, linkA, gender, genderName, royal, copy1, slide1, res1,
    ring1, near, kq, glow1, sum1, one, young, youngName, copy2, slide2, res2, ring2, glow2, sum2, two, four, fourX, big, meter,
    meterFill, fin, chipBack,
  };
}
const scene = buildScene();

// ── pieces ────────────────────────────────────────────────────────────────
const FEATS = ['gender', 'royalty', 'size', 'edibility'];
const KING = WORDS[IX('king')].v;
const fmt1 = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1);

// king's big vector, right of the scatter
const KV = { x: 1000, y: 330, pitch: 118, bw: 58, unit: 110 };
// the cat chip of line 0
const CHIP0 = { x: 560, y: 220 };
const BARS0 = { x: 560, y: 500, pitch: 96, bw: 58, unit: 560 };

function Dot({ x, y, color, r, a, pulse }: { x: number; y: number; color: string; r: number; a: number; pulse: number }) {
  if (a <= 0.01) return null;
  return (
    <g opacity={a}>
      <circle cx={x} cy={y} r={r * (2.6 + 0.5 * pulse)} fill={color} opacity={0.09} />
      <circle cx={x} cy={y} r={r * 1.6} fill={color} opacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.38} fill="#fff" opacity={0.55} />
    </g>
  );
}

function Ring({ x, y, r, color, p }: { x: number; y: number; r: number; color: string; p: number }) {
  if (p <= 0.01) return null;
  return (
    <circle cx={x} cy={y} r={r * (0.6 + 0.4 * p)} fill="none" stroke={color} strokeWidth={3} strokeDasharray="7 6" opacity={clamp01(p)} />
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const t = life * voice.duration;
  const cam = s.get(S.cam);
  const flat = s.get(S.flat);
  const dotsIn = s.get(S.dotsIn);
  const toDot = s.get(S.toDot);
  const lit = s.get(S.lit);
  const names = s.get(S.names);
  const halo = s.get(S.halo) * s.get(S.haloOut);
  const kingVec = s.get(S.kingVec);
  const one = s.get(S.one);
  const two = s.get(S.two);

  // world position of each word (scatter → flat), then through the map camera
  const world = WORDS.map((_, i) => {
    const u = clamp01(flat * 1.5 - (i / (N - 1)) * 0.5);
    const e = u * u * (3 - 2 * u);
    return [lerp(SCATTER[i][0], FLAT[i][0], e), lerp(SCATTER[i][1], FLAT[i][1], e)] as [number, number];
  });
  // a slow common drift keeps the map breathing without bending its geometry
  const drift: [number, number] = [Math.sin(t * 0.21) * 4, Math.cos(t * 0.17) * 3];
  const V = (p: readonly [number, number]): [number, number] => {
    const q = view(cam, p);
    return [q[0] + drift[0], q[1] + drift[1]];
  };
  const scr = world.map(V);
  const dotR = Math.max(4, Math.min(13, 9 * Math.sqrt(cam.k)));
  const catI = IX('cat');

  // line 0 chip: in the middle, then flown into the cat dot
  const chipIn = s.get(S.chipIn);
  const drop = s.get(S.barsDrop);
  const catScr = scr[catI];
  const chipX = lerp(CHIP0.x, catScr[0], toDot);
  const chipY = lerp(CHIP0.y, catScr[1], toDot);
  const chipS = lerp(1, 0.05, toDot);
  const chipBack = s.get(S.chipBack);

  // lattice of the plane, drifting
  const lattice: ReactElement[] = [];
  const sp = 64 * cam.k;
  if (sp > 18) {
    const offX = ((((cam.sx - cam.cx * cam.k + t * 4) % sp) + sp) % sp);
    const offY = ((((cam.sy - cam.cy * cam.k + t * 2.4) % sp) + sp) % sp);
    for (let x = offX; x < 1280; x += sp)
      for (let y = offY; y < 720; y += sp) lattice.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={1.4} fill={INK} opacity={0.08} />);
  }

  // ─ map pieces ─
  const p = (w: string) => V(P(w));
  const gender = s.get(S.gender);
  const glow1 = s.get(S.glow1);
  const slide1 = s.get(S.slide1);
  const copy1 = s.get(S.copy1);
  const res1 = s.get(S.res1);
  const royal = s.get(S.royal);
  const kq = s.get(S.kq);
  const young = s.get(S.young);
  const copy2 = s.get(S.copy2);
  const slide2 = s.get(S.slide2);
  const res2 = s.get(S.res2);
  const glow2 = s.get(S.glow2);
  const fin = s.get(S.fin);

  // copied royal arrow: its tail slides from man to woman
  const mn = p('man');
  const wo = p('woman');
  const ki = p('king');
  const qu = p('queen');
  const r1 = V(RES1);
  const tail1: [number, number] = [lerp(mn[0], wo[0], slide1), lerp(mn[1], wo[1], slide1)];
  const tip1: [number, number] = [tail1[0] + (ki[0] - mn[0]), tail1[1] + (ki[1] - mn[1])];
  const pu = p('puppy');
  const dg = p('dog');
  const kt = p('kitten');
  const ct = p('cat');
  const r2 = V(RES2);
  const tail2: [number, number] = [lerp(pu[0], kt[0], slide2), lerp(pu[1], kt[1], slide2)];
  const tip2: [number, number] = [tail2[0] + (dg[0] - pu[0]), tail2[1] + (dg[1] - pu[1])];
  const aw = Math.max(3, Math.min(6, 4 * Math.sqrt(cam.k)));
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);

  // halos, fitted to each group's dots
  const groups: [Group, number][] = [
    ['animals', 1],
    ['royals', 2],
    ['foods', 3],
  ];

  // protractor
  const gauge = s.get(S.gauge);
  const dogAng = s.get(S.dogAng);
  const appleAng = s.get(S.appleAng);
  const n06 = s.get(S.n06);
  const n02 = s.get(S.n02);

  // the sum readouts
  const sum1 = s.get(S.sum1);
  const sum2 = s.get(S.sum2);

  // line 11
  const four = s.get(S.four);
  const big = s.get(S.big);
  const meter = s.get(S.meter);
  const meterFill = s.get(S.meterFill);

  return (
    <g>
      <Defs id={ID} />
      <Pool id={ID} x={640} y={330} rx={700} ry={420} />
      <g>{lattice}</g>

      {/* group halos */}
      {halo > 0.01 &&
        groups.map(([g, k]) => {
          const a = clamp01(halo - (k - 1));
          if (a <= 0.01) return null;
          const pts = WORDS.map((w, i) => (w.g === g ? scr[i] : null)).filter((q): q is [number, number] => q !== null);
          const xs = pts.map((q) => q[0]);
          const ys = pts.map((q) => q[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
          const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
          const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 30 * cam.k;
          const ry = (Math.max(...ys) - Math.min(...ys)) / 2 + 28 * cam.k;
          const c = GROUP_COLOR[g];
          const nameAt: Record<string, [number, number]> = {
            animals: [cx - rx - 14, cy - ry * 0.55],
            royals: [cx, cy - ry - 26],
            foods: [cx, cy + ry + 28],
          };
          return (
            <g key={g} opacity={a}>
              <ellipse cx={cx} cy={cy} rx={rx * (0.7 + 0.3 * a) + 10} ry={ry * (0.7 + 0.3 * a) + 10} fill={c} opacity={0.06} />
              <ellipse cx={cx} cy={cy} rx={rx * (0.7 + 0.3 * a)} ry={ry * (0.7 + 0.3 * a)} fill={c} opacity={0.1} stroke={c} strokeOpacity={0.45} strokeWidth={2} />
              <Label x={nameAt[g][0]} y={nameAt[g][1]} text={g} size={34} color={c} anchor={g === 'animals' ? 'end' : 'middle'} weight={700} />
            </g>
          );
        })}

      {/* links on the shrunk map, cat–dog and cat–apple */}
      {s.get(S.linkD) > 0.01 && (
        <Arrow x1={scr[catI][0]} y1={scr[catI][1]} x2={lerp(scr[catI][0], scr[IX('dog')][0], 1)} y2={scr[IX('dog')][1]} p={s.get(S.linkD)} color={SKY} w={3} headSize={0.01} />
      )}
      {s.get(S.linkA) > 0.01 && (
        <Arrow x1={scr[catI][0]} y1={scr[catI][1]} x2={scr[IX('apple')][0]} y2={scr[IX('apple')][1]} p={s.get(S.linkA)} color={ROSE} w={3} headSize={0.01} />
      )}

      {/* the first trick */}
      <g opacity={one}>
        <Arrow x1={mn[0]} y1={mn[1]} x2={wo[0]} y2={wo[1]} p={gender} color={INK} w={aw} glow={0.6 + glow1 * 0.8 + fin * 0.5} />
        <Arrow x1={ki[0]} y1={ki[1]} x2={qu[0]} y2={qu[1]} p={kq} color={INK} w={aw} glow={0.6 + glow1 * 0.8 + fin * 0.5} />
        <Arrow x1={mn[0]} y1={mn[1]} x2={ki[0]} y2={ki[1]} p={royal} color={GOLD} w={aw} glow={0.5 + fin * 0.5} />
        {copy1 > 0.01 && <Arrow x1={tail1[0]} y1={tail1[1]} x2={tip1[0]} y2={tip1[1]} color={GOLD} w={aw} opacity={copy1} glow={0.8} dash={slide1 < 0.999 ? '10 7' : undefined} />}
        {res1 > 0.01 && <Dot x={r1[0]} y={r1[1]} color={ATTN} r={dotR * 0.8 * res1} a={1} pulse={pulse} />}
        <Ring x={qu[0]} y={qu[1]} r={dotR * 3.4} color={ATTN} p={s.get(S.ring1)} />
        <Label x={(mn[0] + wo[0]) / 2 + 10} y={(mn[1] + wo[1]) / 2 + 30} text="a direction" size={26} color={INK} opacity={gender * (1 - glow1) * s.get(S.genderName)} anchor="start" />
        <Label x={(mn[0] + wo[0]) / 2 + 10} y={(mn[1] + wo[1]) / 2 + 30} text="gender" size={26} color={INK} opacity={glow1 * s.get(S.genderName)} anchor="start" />
        <Label x={qu[0]} y={qu[1] + 58} text="nearest word" size={24} color={ATTN} opacity={s.get(S.near)} />
      </g>

      {/* the second trick */}
      <g opacity={two}>
        <Arrow x1={pu[0]} y1={pu[1]} x2={dg[0]} y2={dg[1]} p={young} color={SKY} w={aw} glow={0.6 + glow2 + fin * 0.5} />
        {copy2 > 0.01 && <Arrow x1={tail2[0]} y1={tail2[1]} x2={tip2[0]} y2={tip2[1]} color={SKY} w={aw} opacity={copy2} glow={0.6 + glow2 + fin * 0.5} dash={slide2 < 0.999 ? '10 7' : undefined} />}
        {res2 > 0.01 && <Dot x={r2[0]} y={r2[1]} color={ATTN} r={dotR * 0.55 * res2} a={1} pulse={pulse} />}
        <Ring x={ct[0]} y={ct[1]} r={dotR * 2.6} color={ATTN} p={s.get(S.ring2)} />
        <Label x={(pu[0] + dg[0]) / 2 - 26} y={(pu[1] + dg[1]) / 2 + 4} text="young → grown up" size={28} color={SKY} anchor="end" opacity={s.get(S.youngName)} />
      </g>

      {/* the dots */}
      {WORDS.map((w, i) => {
        const appear = i === catI ? clamp01((toDot - 0.75) * 4) : stag(dotsIn, i, N, 3);
        if (appear <= 0.01) return null;
        const c = mix('#e9e2d0', GROUP_COLOR[w.g], flat);
        const pul = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.7);
        return <Dot key={w.w} x={scr[i][0]} y={scr[i][1]} color={c} r={dotR * (0.6 + 0.4 * appear)} a={appear * lit[i]} pulse={pul} />;
      })}

      {/* names beside dots */}
      {WORDS.map((w, i) => {
        const a = names[i] * lit[i];
        if (a <= 0.01) return null;
        const [dx, dy, an] = LBL[w.w] ?? [0, -24, 'middle'];
        return <Label key={w.w} x={scr[i][0] + dx} y={scr[i][1] + dy} text={w.w} size={cam.k > 1.5 ? 32 : 26} color={GROUP_COLOR[w.g]} anchor={an} opacity={a} weight={700} />;
      })}

      {/* king's big vector */}
      {kingVec > 0.01 && (
        <g>
          {(() => {
            const kd = scr[IX('king')];
            const cx = lerp(kd[0], KV.x, kingVec);
            const cy = lerp(kd[1], KV.y, kingVec);
            const sc = kingVec;
            const feat = s.get(S.feat);
            return (
              <g>
                <line x1={kd[0]} y1={kd[1]} x2={KV.x - 2 * KV.pitch - 10} y2={KV.y} stroke={GOLD} strokeOpacity={0.5 * kingVec} strokeWidth={2} strokeDasharray="4 6" />
                <Label x={kd[0]} y={kd[1] - 26} text="king" size={28} color={GOLD} opacity={kingVec} weight={700} />
                <g transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-KV.x} ${-KV.y})`}>
                  <Bars id={ID} x={KV.x} y={KV.y} values={KING} unit={KV.unit} pitch={KV.pitch} bw={KV.bw} />
                  {FEATS.map((f, i) => {
                    const a = clamp01(feat - i);
                    const bx = KV.x - 1.5 * KV.pitch + i * KV.pitch;
                    const v = KING[i];
                    const ny = v > 0 ? KV.y - v * KV.unit - 22 : v < 0 ? KV.y - v * KV.unit + 24 : KV.y - 22;
                    return (
                      <g key={f}>
                        <Label x={bx} y={KV.y - 168} text={f} size={26} color={a > 0.5 ? INK : DIM} opacity={0.35 + 0.65 * a} />
                        <Label x={bx} y={ny} text={fmt1(v)} size={26} family={mono} color={SOFT} opacity={a} weight={500} />
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {/* the cat chip and its four numbers (line 0), back again at the end */}
      {toDot < 0.999 && chipIn > 0.01 && (
        <g>
          <Glow id={ID} x={chipX} y={chipY} r={260 * chipS} warm={false} opacity={chipIn * 0.9} />
          <Chip id={ID} x={chipX} y={chipY} word="cat" w={330} h={150} fs={86} opacity={chipIn} scale={chipS} rot={Math.sin(t * 0.8) * 1.5 * (1 - toDot)} />
          {drop > 0.01 &&
            [0, 1, 2, 3].map((i) => {
              const u = stag(drop, i, 4, 1.5);
              const bx0 = BARS0.x + (i - 1.5) * BARS0.pitch;
              const by = lerp(CHIP0.y + 30, BARS0.y, u);
              const bx = lerp(bx0, catScr[0], toDot);
              const byy = lerp(by, catScr[1], toDot);
              return (
                <g key={i} transform={`translate(${bx} ${byy}) scale(${chipS})`} opacity={clamp01(u * 3)}>
                  <Bars id={ID} x={0} y={0} values={[CAT[i]]} unit={BARS0.unit * u} pitch={BARS0.pitch} bw={BARS0.bw} />
                  <Label x={0} y={34} text={CAT[i].toFixed(2)} size={28} family={mono} color={SOFT} weight={500} opacity={clamp01((u - 0.6) * 3) * (1 - clamp01(toDot * 8))} />
                </g>
              );
            })}
          <Label x={CHIP0.x + 200} y={CHIP0.y - 18} text="token" size={34} anchor="start" opacity={s.get(S.tokenLbl)} weight={700} />
          <Label x={CHIP0.x + 200} y={CHIP0.y + 24} text="a word, or a piece of one" size={24} anchor="start" color={SOFT} opacity={s.get(S.tokenLbl)} weight={500} />
          <Label x={BARS0.x + 230} y={BARS0.y - 100} text="vector" size={34} anchor="start" opacity={s.get(S.vecLbl)} weight={700} />
          <Label x={BARS0.x + 230} y={BARS0.y - 60} text="a list of numbers" size={24} anchor="start" color={SOFT} opacity={s.get(S.vecLbl)} weight={500} />
          <Label x={BARS0.x + 230} y={BARS0.y - 26} text="toy numbers" size={22} anchor="start" color={DIM} opacity={s.get(S.vecLbl)} weight={500} />
        </g>
      )}

      {/* the 16-word tag */}
      <Label x={60} y={62} text="16 made-up words" size={24} anchor="start" color={SOFT} opacity={s.get(S.tag) * (1 - four) * (1 - clamp01(gauge * 2))} weight={600} />

      {/* the flat view's axes */}
      {s.get(S.axes) > 0.01 && (
        <g opacity={s.get(S.axes)}>
          <Arrow x1={1010} y1={525} x2={1010 + 110 * s.get(S.axes)} y2={525} color={DIM} w={3} />
          <Arrow x1={1010} y1={525} x2={1010} y2={525 - 110 * s.get(S.axes)} color={DIM} w={3} />
          <Label x={1036} y={452} text="a flat view" size={24} anchor="start" color={SOFT} />
          <Label x={1036} y={484} text="of 4 numbers" size={24} anchor="start" color={SOFT} />
        </g>
      )}

      {/* the protractor */}
      {gauge > 0.01 && (
        <g opacity={clamp01(gauge * 2)}>
          <path d={arcD(0, (Math.PI / 2) * gauge, R)} fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={2} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
            const a = (k / 9) * (Math.PI / 2);
            if (a > (Math.PI / 2) * gauge + 0.01) return null;
            const [x0, y0] = polar(a, R - 10);
            const [x1, y1] = polar(a, R + 4);
            return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK} strokeOpacity={0.35} strokeWidth={2} />;
          })}
          <Label x={O[0] + R + 4} y={O[1] + 34} text="1 · same way" size={24} color={SOFT} anchor="middle" opacity={clamp01(gauge * 2 - 1)} />
          <Label x={O[0] - 16} y={O[1] - R} text="0 · unrelated" size={24} color={SOFT} anchor="end" opacity={clamp01(gauge * 2 - 1)} />
          {/* angle arcs */}
          {dogAng > 0.01 && <path d={arcD(0, dogAng, 96)} fill={SKY} fillOpacity={0.0} stroke={SKY} strokeWidth={5} />}
          {appleAng > 0.01 && <path d={arcD(0, appleAng, 150)} fill="none" stroke={ROSE} strokeWidth={5} />}
          <Arrow x1={O[0]} y1={O[1]} x2={polar(0, R)[0]} y2={polar(0, R)[1]} p={gauge} color={INK} w={5} glow={0.5} />
          {dogAng > 0.001 && <Arrow x1={O[0]} y1={O[1]} x2={polar(dogAng, R)[0]} y2={polar(dogAng, R)[1]} color={SKY} w={5} glow={0.5} />}
          {appleAng > 0.001 && <Arrow x1={O[0]} y1={O[1]} x2={polar(appleAng, R)[0]} y2={polar(appleAng, R)[1]} color={ROSE} w={5} glow={0.5} />}
          <circle cx={O[0]} cy={O[1]} r={7} fill={INK} />
          <Label x={polar(0, R)[0] + 4} y={polar(0, R)[1] - 30} text="cat" size={30} color={INK} anchor="middle" weight={700} opacity={clamp01(gauge * 2 - 1)} />
          {dogAng > 0.05 && <Label x={polar(dogAng, R + 26)[0]} y={polar(dogAng, R + 26)[1]} text="dog" size={30} color={SKY} anchor="start" weight={700} />}
          {appleAng > 0.05 && <Label x={polar(appleAng, R + 24)[0]} y={polar(appleAng, R + 24)[1] - 6} text="apple" size={30} color={ROSE} anchor="start" weight={700} />}
          <Label x={O[0] + 10} y={O[1] + 40} text="angle in all 4 numbers" size={24} color={SOFT} anchor="end" opacity={s.get(S.tag4)} />
        </g>
      )}
      {/* the two cosines */}
      <g opacity={n06}>
        <Label x={1110} y={180} text="cat · dog" size={28} color={SKY} weight={700} />
        <Label x={1110} y={250} text="≈ 0.6" size={84} color={INK} weight={700} />
        <Label x={1110} y={310} text="0.090 ÷ 0.151" size={22} family={mono} color={SOFT} weight={500} />
      </g>
      <g opacity={n02}>
        <Label x={1110} y={378} text="cat · apple" size={28} color={ROSE} weight={700} />
        <Label x={1110} y={448} text="≈ 0.2" size={84} color={INK} weight={700} />
        <Label x={1110} y={508} text="0.078 ÷ 0.323" size={22} family={mono} color={SOFT} weight={500} />
      </g>
      <Label x={1110} y={130} text="toy numbers" size={22} color={DIM} opacity={n06} />

      {/* the sums along the top */}
      {sum1 > 0.01 && (
        <g>
          <text x={640} y={72} textAnchor="middle" fontFamily={mono} fontSize={34} fontWeight={600} dominantBaseline="middle">
            <tspan fill={GOLD} opacity={clamp01(sum1)}>king</tspan>
            <tspan fill={INK} opacity={clamp01(sum1 - 1)}> − man</tspan>
            <tspan fill={INK} opacity={clamp01(sum1 - 2)}> + woman</tspan>
            <tspan fill={ATTN} opacity={clamp01(sum1 - 3)}> = [1.0, 1.0, 0.4, 0.0]</tspan>
          </text>
          <Label x={640} y={118} text="real arithmetic on 4 numbers" size={24} color={SOFT} opacity={clamp01(sum1 - 3)} />
        </g>
      )}
      {sum2 > 0.01 && (
        <text x={640} y={72} textAnchor="middle" fontFamily={mono} fontSize={34} fontWeight={600} dominantBaseline="middle">
          <tspan fill={SKY} opacity={clamp01(sum2)}>dog − puppy</tspan>
          <tspan fill={INK} opacity={clamp01(sum2 - 1)}> + kitten</tspan>
          <tspan fill={ATTN} opacity={clamp01(sum2 - 2)}> ≈ cat</tspan>
        </text>
      )}

      {/* line 11: 4 here, 300 in the paper, 60 of 100 right */}
      {four > 0.01 && (
        <g opacity={four} transform={`translate(${lerp(380, 0, s.get(S.fourX))} 0)`}>
          <Label x={260} y={110} text="this book" size={26} color={SOFT} />
          <Label x={260} y={200} text="4" size={130} color={INK} weight={700} />
          <Label x={260} y={285} text="numbers per word" size={28} color={INK} />
        </g>
      )}
      {big > 0.01 && (
        <g opacity={clamp01(big * 1.5)}>
          <Label x={930} y={110} text="the paper's model" size={26} color={SOFT} />
          <Label x={930} y={200} text="300" size={130} color={INK} weight={700} />
          <Label x={930} y={285} text="per word" size={28} color={INK} />
          {BIG_VEC.map((v, i) => {
            const u = stag(big, i, 300, 60);
            if (u <= 0) return null;
            const h = v * 46 * u;
            const x = 680 + i * (500 / 300);
            return <rect key={i} x={x} y={h >= 0 ? 400 - h : 400} width={1.2} height={Math.abs(h) + 0.5} fill={v >= 0 ? '#3fc4bb' : '#e8645a'} />;
          })}
          <line x1={676} x2={1184} y1={400} y2={400} stroke={INK} strokeOpacity={0.5} strokeWidth={1.5} />
          <Label x={930} y={478} text="a sketch, not data" size={22} color={DIM} />
        </g>
      )}
      {meter > 0.01 && (
        <g opacity={meter}>
          <Label x={930} y={118} text="closest word exactly right" size={28} color={INK} />
          {Array.from({ length: 100 }, (_, k) => {
            const r = Math.floor(k / 10);
            const c = k % 10;
            const x = 790 + c * 30;
            const y = 166 + r * 30;
            const order = (9 - r) * 10 + c; // fill from the bottom row up
            const on = order < 60 ? clamp01(meterFill * 62 - order) : 0;
            const appear = clamp01(meter * 110 - order);
            return (
              <rect
                key={k}
                x={x}
                y={y}
                width={24}
                height={24}
                rx={4}
                fill={on > 0 ? RIGHT : 'none'}
                fillOpacity={on}
                stroke={on > 0.5 ? RIGHT : INK}
                strokeOpacity={on > 0.5 ? 1 : 0.35}
                strokeWidth={2}
                opacity={appear}
              />
            );
          })}
          <Label x={1165} y={290} text="about" size={26} color={SOFT} opacity={meterFill} />
          <Label x={1165} y={345} text="60" size={84} color={RIGHT} weight={700} opacity={meterFill} />
          <Label x={1165} y={400} text="of 100" size={28} color={INK} opacity={meterFill} />
        </g>
      )}

      {/* line 12: meaning is geometry, and the cat chip that started it */}
      <Label x={640} y={70} text="Meaning is geometry" size={44} color={INK} weight={700} opacity={fin} />
      {chipBack > 0.01 && (
        <g opacity={chipBack}>
          <line x1={150} y1={330} x2={scr[catI][0]} y2={scr[catI][1]} stroke={INK} strokeOpacity={0.25} strokeWidth={1.5} strokeDasharray="4 6" />
          <Chip id={ID} x={150} y={300} word="cat" w={140} h={62} fs={34} scale={0.6 + 0.4 * chipBack} />
          <Bars id={ID} x={150} y={470} values={CAT} unit={380 * chipBack} pitch={34} bw={22} />
        </g>
      )}

      {/* a soft orange bloom when an answer lands */}
      <Glow id={ID} x={r1[0]} y={r1[1]} r={60} opacity={bump(res1) * one * 0.8} />
      <Glow id={ID} x={r2[0]} y={r2[1]} r={60} opacity={bump(res2) * two * 0.8} />
      <Glow id={ID} x={ki[0]} y={ki[1]} r={70} warm={false} opacity={bump(clamp01((t - voice.on(7, 'king')) / 1.2)) * one} />
    </g>
  );
}

export const vizScene = () => scene;
