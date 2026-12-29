// Proving Training Data, chapter 2: the stamped column becomes one dataset card, the card goes through a fixed
// training recipe, and a six-spoke wheel of domains turns each domain to the measuring position to show its scores.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CastDefs, Dust, FONT, Label, P, Stamp, clamp01, lerp, tilePath } from './cast';
import type { Verdict } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'dataprep-bench-2';

// ---------------------------------------------------------------- geometry
const HUB = { x: 390, y: 300 };
const CAM_HUB: CameraState = { x: HUB.x, y: HUB.y + 30, k: 1 }; // hub in the middle of the stage
const R_HUB = 58;
const R0 = 70; // bars start here
const SCALE = 11.5; // px per score point
const R_END = 200; // spoke length
const R_LAB = R_END + 30;
const DOMAINS = ['math', 'general', 'science', 'finance', 'medicine', 'law'];
const MATH = 0;
const SCI = 2;
const FIN = 3;
// the wheel turns counter-clockwise to bring a domain to the measuring position (pointing right)
const ROT_MATH = 0;
const ROT_SCI = -120;
const ROT_FIN = -180;
const RX = 905; // right-hand words
const RX6 = 1000; // while the camera is close on the measuring position
const ZCAM: CameraState = { x: HUB.x + 100, y: HUB.y + 20, k: 1.5 };

// four method cards around the hub (world units)
const CARD_W = 110;
const CARD_H = 96;
const DOLLY_H = 34;
const METHODS = [
  { name: 'DataFlow', how: 'a fixed workflow', x: HUB.x - 290, y: HUB.y - 125, side: -1 },
  { name: 'LLM prompt', how: 'one plain prompt', x: HUB.x + 290, y: HUB.y - 125, side: 1 },
  { name: 'agent', how: 'works in steps', x: HUB.x + 290, y: HUB.y + 125, side: 1 },
  { name: 'Skill', how: 'agent + written rules', x: HUB.x - 290, y: HUB.y + 125, side: -1 },
];
const SKILL = 3;
const CS = 1.15; // card scale in its slot

// Llama-3.1-8B averages from the paper (Tables 3 and 5)
const DATA = {
  math: { dolly: 11.7, skill: 7.4, dataflow: 5.8 },
  science: { dolly: 13.2, skill: 7.5, dataflow: 4.7 },
  finance: { dolly: 15.1, skill: 34.2 },
};
const rOf = (score: number) => R0 + score * SCALE;

// the column from chapter 1, in miniature: 12 tiles with their verdicts
const COL_VERDICT: Verdict[] = ['kept', 'kept', 'skipped', 'kept', 'kept', 'kept', 'skipped', 'kept', 'kept', 'skipped', 'kept', 'kept'];

// ---------------------------------------------------------------- timing
const T = {
  polished: voice.on(0, 'polished'),
  improve: voice.on(0, 'does the model improve'),
  sources: voice.on(1, 'the same raw books'),
  how: ['a fixed workflow', 'a plain prompt', 'an agent', 'a written skill'].map((w) => voice.on(1, w)),
  dolly: voice.on(2, 'the same Dolly'),
  shared: voice.on(2, 'shared base'),
  recipe: voice.at(3),
  epochs: voice.on(3, 'three epochs'),
  cosine: voice.on(3, 'cosine scheduling'),
  zero: voice.on(3, 'stage three partitioning'),
  spokes: voice.at(4),
  names: ['math', 'general knowledge', 'science', 'finance', 'medicine', 'law'].map((w) => voice.on(4, w)),
  serves: voice.on(5, 'serves the trained model'),
  answers: voice.on(5, 'generates answers'),
  aggregates: voice.on(5, 'aggregates scores'),
  judge: voice.on(5, 'A judge scores'),
  jFin: voice.on(5, 'finance'),
  jMed: voice.on(5, 'medicine'),
  jLaw: voice.on(5, 'law'),
  tMath: voice.on(5, 'Math'),
  tGen: voice.on(5, 'general'),
  tSci: voice.on(5, 'science'),
  hurts: voice.at(6),
  llama: voice.on(6, 'On the Llama model'),
  most: voice.on(6, 'all twelve methods'),
  science6: voice.on(6, 'science'),
  skill6: voice.on(6, 'skill'),
  onSci: voice.on(6, 'the construction skill'),
  fin: voice.at(7),
  lifts: voice.on(7, 'lifts'),
  twenty: voice.on(7, 'nearly twenty points'),
  last: voice.at(8),
  doMore: voice.on(8, 'can do more'),
  trainedOn: voice.on(8, 'trained on it'),
  without: voice.on(8, 'the model trained without it'),
};
const BADGE_AT = [T.tMath, T.tGen, T.tSci, T.jFin, T.jMed, T.jLaw];
const JUDGED = [false, false, false, true, true, true];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAM_HUB, cameraInterp);
  const life = tl.channel('life', 0);
  const shrink = tl.channel('shrink', 0); // column → card
  const shine = tl.channel('shine', 0);
  const ask = tl.channel('ask', 0);
  const hubR = tl.channel('hubR', 0);
  const slot = tl.channel('slot', 0); // card leaves the middle for its place
  const methods = tl.channel('methods', 0);
  const books = tl.channel('books', 0);
  const dolly = tl.channel('dolly', 0);
  const feed = tl.channel('feed', 0);
  const dial = tl.channel('dial', 0);
  const turns = tl.channel('turns', 0);
  const cosine = tl.channel('cosine', 0);
  const zero = tl.channel('zero', 0);
  const recipeOut = tl.channel('recipeOut', 0);
  const spokes = tl.channel('spokes', 0); // 0..6, one per spoke
  const rot = tl.channel('rot', ROT_MATH);
  const runner = tl.channel('runner', 0); // laps around the hub
  const badges = tl.channel('badges', 0);
  const mDolly = tl.channel('mDolly', 0);
  const mBars = tl.channel('mBars', 0);
  const sDolly = tl.channel('sDolly', 0);
  const sDf = tl.channel('sDf', 0);
  const sSkill = tl.channel('sSkill', 0);
  const sciHi = tl.channel('sciHi', 0);
  const panel6 = tl.channel('panel6', 0);
  const others = tl.channel('others', 1);
  const zoom = tl.channel('zoom', 0);
  const finDolly = tl.channel('finDolly', 0);
  const finSkill = tl.channel('finSkill', 0);
  const gap = tl.channel('gap', 0);
  const panel7 = tl.channel('panel7', 0);
  const glow = tl.channel('glow', 0);
  const tags8 = tl.channel('tags8', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the column folds into one glossy card
  tl.tween(shrink, 1, { at: 0.2, dur: 1.4, ease: ease.move });
  tl.tween(shine, 1, { at: T.polished - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(ask, 1, { at: T.improve, dur: 0.6, ease: ease.pop });

  // line 1: four methods, one shared stack of raw books
  tl.tween(ask, 2, { at: voice.at(1) - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(slot, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(books, 1, { at: voice.at(1) + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(methods, 1, { at: T.sources - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(books, 2, { at: T.sources, dur: 1.2, ease: ease.move });

  // line 2: the same Dolly block on every card
  tl.tween(dolly, 1, { at: T.dolly, dur: 0.7, ease: ease.pop });

  // line 3: the recipe — cards feed the dial, three turns, cosine, split across GPUs
  tl.tween(feed, 1, { at: T.recipe, dur: 1.2, ease: ease.move });
  tl.tween(hubR, 1, { at: T.recipe + 0.5, dur: 0.8, ease: ease.draw });
  tl.tween(dial, 1, { at: T.recipe + 0.5, dur: 0.8, ease: ease.enter });
  tl.tween(turns, 3, { at: T.epochs, dur: 1.6, ease: ease.move });
  tl.tween(cosine, 1, { at: T.cosine, dur: 1.1, ease: ease.draw });
  tl.tween(zero, 1, { at: T.zero, dur: 0.9, ease: ease.move });

  // line 4: six spokes open
  tl.tween(recipeOut, 1, { at: T.spokes, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: T.spokes, dur: 1.4, ease: ease.move });
  T.names.forEach((at, i) => tl.tween(spokes, i + 1, { at: at - 0.1, dur: 0.5, ease: ease.enter }));

  // line 5: the runner, then judge and tools badges
  tl.tween(runner, 1, { at: T.serves, dur: T.answers - T.serves, ease: ease.linear });
  tl.tween(runner, 2, { at: T.answers, dur: T.aggregates - T.answers, ease: ease.linear });
  tl.tween(runner, 3, { at: T.aggregates, dur: 1.2, ease: ease.linear });
  tl.tween(runner, 4, { at: T.judge - 0.3, dur: 0.4, ease: ease.linear });
  tl.tween(badges, 1, { at: T.judge, dur: 0.4, ease: ease.enter });
  tl.tween(badges, 0, { at: T.hurts + 0.2, dur: 0.6, ease: ease.move });

  // line 6: math in the measuring position, then the wheel turns to science
  tl.tween(cam, ZCAM, { at: T.llama - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(zoom, 1, { at: T.llama - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(mDolly, 1, { at: T.llama, dur: 0.8, ease: ease.draw });
  tl.tween(panel6, 1, { at: T.llama, dur: 0.6, ease: ease.enter });
  tl.tween(mBars, 1, { at: T.most, dur: 1.4, ease: ease.move });
  tl.tween(rot, ROT_SCI, { at: T.science6 - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(sDolly, 1, { at: T.science6 + 0.9, dur: 0.6, ease: ease.draw });
  tl.tween(sDf, 1, { at: T.science6 + 1.1, dur: 0.9, ease: ease.move });
  tl.tween(sSkill, 1, { at: T.skill6, dur: 1.1, ease: ease.move });
  tl.tween(sciHi, 1, { at: T.onSci, dur: 0.5, ease: ease.enter });

  // line 7: swing to finance
  tl.tween(panel6, 0, { at: T.fin + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(sciHi, 0, { at: T.fin, dur: 0.5, ease: ease.move });
  tl.tween(rot, ROT_FIN, { at: T.fin, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: T.fin, dur: 1.4, ease: ease.move });
  tl.tween(zoom, 0, { at: T.fin + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(others, 0, { at: T.fin, dur: 1.0, ease: ease.move });
  tl.tween(panel7, 1, { at: T.fin + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(finDolly, 1, { at: T.fin + 1.0, dur: 0.9, ease: ease.move });
  tl.tween(finSkill, 1, { at: T.lifts, dur: 2.2, ease: ease.move });
  tl.tween(gap, 1, { at: T.twenty, dur: 0.7, ease: ease.enter });

  // line 8: the whole wheel again; with and without
  tl.tween(others, 1, { at: T.last + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(glow, 1, { at: T.doMore, dur: 0.6, ease: ease.enter });
  tl.tween(tags8, 1, { at: T.trainedOn - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tags8, 2, { at: T.without - 0.1, dur: 0.5, ease: ease.enter });

  return { tl, cam, zoom, life, shrink, shine, ask, hubR, slot, methods, books, dolly, feed, dial, turns, cosine, zero, recipeOut, spokes, rot, runner, badges, mDolly, mBars, sDolly, sDf, sSkill, sciHi, panel6, others, finDolly, finSkill, gap, panel7, glow, tags8 };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces
const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (r: number, deg: number) => ({ x: HUB.x + r * Math.cos(rad(deg)), y: HUB.y + r * Math.sin(rad(deg)) });

/** A dataset card: purple body with text rows, optional grey Dolly block under it. */
function DatasetCard({ x, y, s = 1, opacity = 1, dolly = 0, pattern = 0, shine = 0, label = false }: { x: number; y: number; s?: number; opacity?: number; dolly?: number; pattern?: number; shine?: number; label?: boolean }) {
  if (opacity <= 0.002 || s <= 0.01) return null;
  const w = CARD_W;
  const h = CARD_H;
  const x0 = -w / 2;
  const y0 = -(h + DOLLY_H) / 2;
  const rows = [0.8, 0.55, 0.7, 0.45, 0.65].map((f, k) => ((f + pattern * 0.13 * (k + 1)) % 0.5) + 0.35);
  const shineX = lerp(x0 - 60, x0 + w + 20, shine);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={0} rx={w} ry={h} fill={`url(#${ID}-glowP)`} opacity={0.5} />
      <path d={tilePath(x0, y0, w, h, 14)} fill={`url(#${ID}-tile)`} />
      <path d={tilePath(x0, y0, w, h, 14)} fill="none" stroke={P.purpleLight} strokeWidth={1.4} opacity={0.8} />
      <path d={`M${x0 + w - 14},${y0} L${x0 + w - 14},${y0 + 14} L${x0 + w},${y0 + 14} Z`} fill="#d9c6fb" opacity={0.85} />
      {rows.map((f, k) => (
        <rect key={k} x={x0 + 12} y={y0 + 18 + k * 14} width={(w - 30) * f} height={5} rx={2.5} fill="#e4d4ff" opacity={0.55} />
      ))}
      {shine > 0 && shine < 1 && (
        <g clipPath={`url(#${ID}-cardclip)`}>
          <polygon points={`${shineX},${y0} ${shineX + 34},${y0} ${shineX + 4},${y0 + h} ${shineX - 30},${y0 + h}`} fill="#ffffff" opacity={0.4} />
        </g>
      )}
      {dolly > 0.002 && (
        <g transform={`translate(0,${(1 - Math.min(1, dolly)) * 30})`} opacity={Math.min(1, dolly * 2)}>
          <rect x={x0} y={y0 + h + 3} width={w} height={DOLLY_H - 3} rx={5} fill={`url(#${ID}-barGrey)`} stroke="#c3c8cf" strokeWidth={1.2} />
          {label && (
            <text x={0} y={y0 + h + DOLLY_H / 2 + 8} textAnchor="middle" fontSize={20} fontWeight={700} fontFamily={FONT} fill="#0d1117">
              Dolly-15k
            </text>
          )}
        </g>
      )}
    </g>
  );
}

function BookStack({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  const books = [
    { w: 64, c: '#c9a26b' },
    { w: 58, c: '#a3b8cc' },
    { w: 68, c: '#d7c3a0' },
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      {books.map((b, k) => (
        <g key={k}>
          <rect x={-b.w / 2 + (k === 1 ? 4 : 0)} y={-24 + k * 16} width={b.w} height={14} rx={3} fill={b.c} />
          <rect x={-b.w / 2 + (k === 1 ? 4 : 0) + 6} y={-24 + k * 16 + 4} width={b.w - 20} height={2} fill="#000" opacity={0.25} />
        </g>
      ))}
    </g>
  );
}

function Gavel({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(-35)`}>
      <rect x={-11} y={-14} width={22} height={11} rx={3} fill={P.text} />
      <rect x={-2} y={-4} width={4} height={18} rx={2} fill={P.text} />
    </g>
  );
}
function Gear({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {[0, 60, 120].map((a) => (
        <rect key={a} x={-3.5} y={-12} width={7} height={24} rx={2} fill={P.grey} transform={`rotate(${a})`} />
      ))}
      <circle r={8} fill={P.grey} />
      <circle r={3.5} fill="#11161d" />
    </g>
  );
}

/** A bar lying along a spoke at angle `deg`, offset sideways by `off`, from r0 to r1. */
function SpokeBar({ deg, off, r0, r1, fill, w = 26, opacity = 1, glow = 0 }: { deg: number; off: number; r0: number; r1: number; fill: string; w?: number; opacity?: number; glow?: number }) {
  if (r1 <= r0 + 0.5 || opacity <= 0.002) return null;
  return (
    <g transform={`translate(${HUB.x},${HUB.y}) rotate(${deg})`} opacity={opacity}>
      {glow > 0.01 && <rect x={r0 - 10} y={off - w / 2 - 10} width={r1 - r0 + 20} height={w + 20} rx={14} fill={P.purple} opacity={0.4 * glow} />}
      <rect x={r0} y={off - w / 2} width={r1 - r0} height={w} rx={6} fill={fill} />
      <rect x={r0 + 3} y={off - w / 2 + 3} width={Math.max(0, r1 - r0 - 6)} height={4} rx={2} fill="#ffffff" opacity={0.28} />
    </g>
  );
}

/** The dashed Dolly-only line across a spoke's bars, at radius r. */
function DollyMark({ deg, r, draw = 1, opacity = 1, half = 40 }: { deg: number; r: number; draw?: number; opacity?: number; half?: number }) {
  if (draw <= 0.002 || opacity <= 0.002) return null;
  return (
    <g transform={`translate(${HUB.x},${HUB.y}) rotate(${deg})`} opacity={opacity}>
      <line x1={r} x2={r} y1={-half} y2={lerp(-half, half, draw)} stroke={P.grey} strokeWidth={3.5} strokeDasharray="8 6" />
    </g>
  );
}

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.get(c.life);
  const camS = s.get(c.cam);
  const shrink = s.get(c.shrink);
  const shine = s.get(c.shine);
  const ask = s.get(c.ask);
  const hubR = s.get(c.hubR);
  const slot = s.get(c.slot);
  const methods = s.get(c.methods);
  const books = s.get(c.books);
  const dolly = s.get(c.dolly);
  const feed = s.get(c.feed);
  const dial = s.get(c.dial);
  const turns = s.get(c.turns);
  const cosine = s.get(c.cosine);
  const zero = s.get(c.zero);
  const recipeOut = s.get(c.recipeOut);
  const spokes = s.get(c.spokes);
  const rot = s.get(c.rot);
  const runner = s.get(c.runner);
  const badges = s.get(c.badges);
  const mDolly = s.get(c.mDolly);
  const mBars = s.get(c.mBars);
  const sDolly = s.get(c.sDolly);
  const sDf = s.get(c.sDf);
  const sSkill = s.get(c.sSkill);
  const sciHi = s.get(c.sciHi);
  const panel6 = s.get(c.panel6);
  const others = s.get(c.others);
  const zoom = s.get(c.zoom);
  const finDolly = s.get(c.finDolly);
  const finSkill = s.get(c.finSkill);
  const gap = s.get(c.gap);
  const panel7 = s.get(c.panel7);
  const glow = s.get(c.glow);
  const tags8 = s.get(c.tags8);

  const angle = (i: number) => rot + i * 60;
  /** 1 when spoke i points right (the measuring position), fading within 20° */
  const atMeasure = (i: number) => {
    const a = ((((angle(i) + 180) % 360) + 360) % 360) - 180;
    return clamp01(1 - Math.abs(a) / 20);
  };
  const recipeOp = dial * (1 - recipeOut);
  const cardsOp = 1 - feed;
  const ringR = lerp(82, R_HUB, recipeOut);
  const wheelOn = spokes > 0;

  // the hero card: big in the middle, then into its slot
  const sk = METHODS[SKILL];
  const heroX = lerp(HUB.x, sk.x, slot);
  const heroY = lerp(HUB.y, sk.y, slot);
  const heroS = lerp(1.8, CS, slot);

  const runnerOn = runner > 0 && runner < 4;
  const runnerDeg = -90 + runner * 360;
  const runStep = runner < 1 ? 'serve' : runner < 2 ? 'answer' : 'score';

  return (
    <>
      <CastDefs id={ID} />
      <defs>
        <clipPath id={`${ID}-cardclip`}>
          <path d={tilePath(-CARD_W / 2, -(CARD_H + DOLLY_H) / 2, CARD_W, CARD_H, 14)} />
        </clipPath>
        <radialGradient id={`${ID}-hub`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#4a2e7e" />
          <stop offset="1" stopColor="#170d2b" />
        </radialGradient>
      </defs>
      <Dust t={t} />
      <Camera {...camS}>
        {/* hub glow */}
        <circle cx={HUB.x} cy={HUB.y} r={280} fill={`url(#${ID}-glowP)`} opacity={0.28} />

        {/* the column from the last chapter, folding into the card */}
        {shrink < 1 &&
          COL_VERDICT.map((v, i) => {
            const u = shrink;
            const tx = lerp(HUB.x - 110, HUB.x - 50, u);
            const ty = lerp(HUB.y - 215 + i * 36, HUB.y - 70 + i * 6, u);
            const w = lerp(220, 100, u);
            const h = lerp(30, 6, u);
            return (
              <g key={i} opacity={1 - u}>
                <path d={tilePath(tx, ty, w, h, 8 * (1 - u))} fill={`url(#${ID}-tile)`} stroke={P.purpleLight} strokeWidth={1} />
                <Stamp x={tx + w - 18} y={ty + h / 2} r={10 * (1 - u)} verdict={v} u={1} />
              </g>
            );
          })}

        {/* the wheel's rim and spokes */}
        {wheelOn && (
          <circle cx={HUB.x} cy={HUB.y} r={R_END} fill="none" stroke={P.purpleLight} strokeWidth={1.5} opacity={0.22 * clamp01(spokes / 2) * others} />
        )}
        {wheelOn &&
          DOMAINS.map((name, i) => {
            const u = clamp01(spokes - i);
            if (u <= 0) return null;
            const deg = angle(i);
            const isFin = i === FIN;
            const op = isFin ? 1 : others;
            if (op <= 0.002) return null;
            const re = lerp(R_HUB, R_END, u);
            const node = polar(R_END + 8, deg);
            const lab = polar(R_LAB, deg);
            const cs = Math.cos(rad(deg));
            const sn = Math.sin(rad(deg));
            const meas = atMeasure(i);
            const anchor = cs > 0.35 ? 'start' : cs < -0.35 ? 'end' : 'middle';
            const ly = lab.y + 9 + (Math.abs(cs) <= 0.35 ? (sn < 0 ? -8 : 16) : 0);
            let flash = 0;
            if (runnerOn) {
              const d = (((runnerDeg - deg) % 360) + 360) % 360;
              flash = d < 40 ? 1 - d / 40 : 0;
            }
            const badgeU = clamp01((t - BADGE_AT[i]) / 0.35) * badges;
            const bp = polar(R_END - 34, deg);
            // in the measuring position the name sits above the bars, near the hub
            const nameX = lerp(lab.x, HUB.x + 115, meas);
            const nameY = lerp(ly, HUB.y - 80, meas);
            const nameAnchor = meas > 0.5 ? 'start' : anchor;
            return (
              <g key={i} opacity={op}>
                <g transform={`translate(${HUB.x},${HUB.y}) rotate(${deg})`}>
                  <path d={`M${R_HUB},-4 L${re},-1.5 L${re},1.5 L${R_HUB},4 Z`} fill={P.purpleLight} opacity={0.5 + 0.5 * flash} />
                  {u >= 1 &&
                    [0, 1, 2].map((k) => {
                      const f = (t * 0.32 + k / 3 + i * 0.11) % 1;
                      return <circle key={k} cx={lerp(R_HUB, R_END, f)} cy={0} r={3} fill="#efe4ff" opacity={0.6 * Math.sin(Math.PI * f)} />;
                    })}
                </g>
                <g opacity={1 - 0.9 * meas}>
                  <circle cx={node.x} cy={node.y} r={11 * u} fill="#24143f" stroke={P.purpleLight} strokeWidth={2.5} />
                  <circle cx={node.x} cy={node.y} r={4 * u} fill={P.purpleLight} />
                </g>
                {flash > 0 && <circle cx={node.x} cy={node.y} r={20} fill={P.purpleLight} opacity={0.4 * flash} />}
                <Label x={nameX} y={nameY} anchor={nameAnchor} size={30} opacity={u * Math.max(meas, 1 - zoom)} weight={700}>
                  {name}
                </Label>
                {badgeU > 0.002 && (
                  <g opacity={badgeU} transform={`translate(${bp.x},${bp.y}) scale(${0.6 + 0.4 * badgeU}) translate(${-bp.x},${-bp.y})`}>
                    <circle cx={bp.x} cy={bp.y} r={19} fill="#11161d" stroke={JUDGED[i] ? P.text : P.grey} strokeWidth={2.2} />
                    {JUDGED[i] ? <Gavel x={bp.x} y={bp.y + 1} s={0.85} /> : <Gear x={bp.x} y={bp.y} s={0.8} />}
                  </g>
                )}
              </g>
            );
          })}

        {/* hub */}
        {(hubR > 0.002 || wheelOn) && (
          <g opacity={wheelOn ? 1 : hubR}>
            {zero > 0.002 && recipeOut < 1 ? (
              [0, 1, 2, 3].map((k) => {
                // the training state split across GPUs: the ring breaks into arcs that pull apart
                const sep = 12 * zero;
                const a0 = k * 90 + 7 * zero - 90;
                const a1 = (k + 1) * 90 - 7 * zero - 90;
                const mid = rad((a0 + a1) / 2);
                const ox = Math.cos(mid) * sep;
                const oy = Math.sin(mid) * sep;
                const p0 = { x: HUB.x + ox + ringR * Math.cos(rad(a0)), y: HUB.y + oy + ringR * Math.sin(rad(a0)) };
                const p1 = { x: HUB.x + ox + ringR * Math.cos(rad(a1)), y: HUB.y + oy + ringR * Math.sin(rad(a1)) };
                return <path key={k} d={`M${p0.x},${p0.y} A${ringR},${ringR} 0 0 1 ${p1.x},${p1.y}`} fill="none" stroke={P.purpleLight} strokeWidth={lerp(4, 12, zero) * (1 - recipeOut) + 4 * recipeOut} strokeLinecap="round" />;
              })
            ) : (
              <circle cx={HUB.x} cy={HUB.y} r={ringR} fill={`url(#${ID}-hub)`} stroke={P.purpleLight} strokeWidth={4} strokeDasharray={hubR < 1 ? `${hubR * 2 * Math.PI * ringR} 9999` : undefined} />
            )}
            {wheelOn && <circle cx={HUB.x} cy={HUB.y} r={R_HUB} fill={`url(#${ID}-hub)`} stroke={P.purpleLight} strokeWidth={4} opacity={recipeOut} />}
          </g>
        )}

        {/* method cards */}
        {cardsOp > 0.002 &&
          METHODS.map((m, k) => {
            const isHero = k === SKILL;
            const u = isHero ? 1 : methods;
            const fx = lerp(isHero ? heroX : m.x, HUB.x, feed);
            const fy = lerp(isHero ? heroY : m.y, HUB.y, feed);
            const sc = (isHero ? heroS : lerp(0.6, CS, methods)) * (1 - feed * 0.9);
            if (!isHero && methods <= 0.002) return null;
            const showName = methods * (1 - feed);
            const lx = m.x + m.side * ((CARD_W / 2) * CS + 20);
            const copy = clamp01(books - 1);
            return (
              <g key={k}>
                <DatasetCard x={fx} y={fy} s={sc} opacity={u * cardsOp} dolly={dolly} pattern={k} shine={isHero ? shine : 0} label={k === 0} />
                {copy > 0 && feed < 1 && <BookStack x={lerp(HUB.x, m.x, copy)} y={lerp(HUB.y, m.y - 104, copy)} s={lerp(1.3, 0.75, copy)} opacity={cardsOp} />}
                <Label x={lx} y={m.y + 8} anchor={m.side < 0 ? 'end' : 'start'} size={30} opacity={showName} color={isHero ? P.purpleLight : P.text}>
                  {m.name}
                </Label>
                <Label x={lx} y={m.y + 40} anchor={m.side < 0 ? 'end' : 'start'} size={22} color={P.muted} weight={500} opacity={showName * clamp01((t - T.how[k]) / 0.4)}>
                  {m.how}
                </Label>
              </g>
            );
          })}

        {/* the shared stack of raw books in the middle */}
        {books > 0.002 && feed < 1 && (
          <g opacity={(1 - feed) * Math.min(1, books)}>
            <BookStack x={HUB.x} y={HUB.y} s={1.6} />
            <Label x={HUB.x} y={HUB.y + 56} anchor="middle" size={28} opacity={clamp01((t - T.sources) / 0.4) * (1 - clamp01((t - T.dolly + 0.4) / 0.4))}>
              same raw books
            </Label>
          </g>
        )}

        {/* line 0 words */}
        <Label x={HUB.x - 140} y={HUB.y + 10} anchor="end" size={30} opacity={clamp01((t - T.polished) / 0.4) * (1 - clamp01(ask - 1))}>
          looks polished
        </Label>
        {ask > 0.002 && ask < 2 && (
          <g opacity={Math.min(1, ask) * (1 - clamp01(ask - 1))}>
            <text x={HUB.x + 300} y={HUB.y + 10} textAnchor="middle" fontSize={140} fontWeight={800} fontFamily={FONT} fill={P.text} transform={`translate(${HUB.x + 300},${HUB.y - 30}) scale(${Math.min(1, ask)}) translate(${-(HUB.x + 300)},${-(HUB.y - 30)})`}>
              ?
            </text>
            <Label x={HUB.x + 300} y={HUB.y + 64} anchor="middle" size={30}>
              does the model improve?
            </Label>
          </g>
        )}

        {/* line 2 tags in the middle */}
        {dolly > 0.002 && feed < 1 && (
          <g opacity={Math.min(1, dolly) * (1 - feed)}>
            <Label x={METHODS[0].x} y={METHODS[0].y + 112} anchor="middle" size={22} color={P.grey}>
              15,000+ human-written examples
            </Label>
            <Label x={HUB.x} y={HUB.y + 96} anchor="middle" size={24} color={P.grey} opacity={clamp01((t - T.shared) / 0.4)}>
              same on every card
            </Label>
          </g>
        )}

        {/* line 3: the training dial */}
        {recipeOp > 0.002 && (
          <g opacity={recipeOp}>
            <line x1={HUB.x} y1={HUB.y} x2={HUB.x + 66 * Math.cos(rad(turns * 360 - 90))} y2={HUB.y + 66 * Math.sin(rad(turns * 360 - 90))} stroke={P.purpleLight} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
            {turns > 0.01 && (
              <g>
                <text x={HUB.x} y={HUB.y + 22} textAnchor="middle" fontSize={68} fontWeight={800} fontFamily={FONT} fill={P.text}>
                  {Math.min(3, Math.floor(turns + 0.999))}
                </text>
                <Label x={HUB.x} y={HUB.y + 124} anchor="middle" size={28}>
                  epochs
                </Label>
                <Label x={HUB.x} y={HUB.y + 154} anchor="middle" size={22} color={P.muted} weight={500}>
                  passes over the data
                </Label>
              </g>
            )}
            {cosine > 0.002 && (
              <g>
                <path
                  d={Array.from({ length: 41 }, (_, k) => {
                    const u = (k / 40) * cosine;
                    const x = HUB.x + 140 + u * 200;
                    const y = HUB.y - 50 + (1 - (0.5 + 0.5 * Math.cos(Math.PI * u))) * 100;
                    return `${k === 0 ? 'M' : 'L'}${x},${y}`;
                  }).join(' ')}
                  fill="none"
                  stroke={P.purpleLight}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <line x1={HUB.x + 140} x2={HUB.x + 345} y1={HUB.y + 56} y2={HUB.y + 56} stroke={P.muted} strokeWidth={1.5} opacity={0.6} />
                <Label x={HUB.x + 140} y={HUB.y - 72} size={28}>
                  cosine
                </Label>
                <Label x={HUB.x + 140} y={HUB.y + 86} size={22} color={P.muted} weight={500}>
                  learning rate shrinks
                </Label>
              </g>
            )}
            {zero > 0.002 && (
              <g opacity={zero}>
                <Label x={HUB.x - 130} y={HUB.y - 6} anchor="end" size={28}>
                  ZeRO-3
                </Label>
                <Label x={HUB.x - 130} y={HUB.y + 24} anchor="end" size={22} color={P.muted} weight={500}>
                  spread over GPUs
                </Label>
              </g>
            )}
          </g>
        )}

        {/* math bars */}
        {(() => {
          const deg = angle(MATH);
          const v = DATA.math;
          const meas = atMeasure(MATH);
          const rD = rOf(v.dolly);
          return (
            <g opacity={others}>
              <SpokeBar deg={deg} off={-17} r0={R0} r1={lerp(R0, rOf(v.dataflow), clamp01(mBars * 1.4))} fill={`url(#${ID}-barGrey)`} />
              <SpokeBar deg={deg} off={17} r0={R0} r1={lerp(R0, rOf(v.skill), clamp01(mBars * 1.4 - 0.4))} fill={`url(#${ID}-bar)`} />
              <DollyMark deg={deg} r={rD} draw={mDolly} half={34} />
              <g opacity={meas}>
                <Label x={HUB.x + rD} y={HUB.y - 46} anchor="middle" size={20} color={P.grey} opacity={mDolly}>
                  Dolly only
                </Label>
                <Label x={HUB.x + rD + 12} y={HUB.y - 11} size={20} color={P.grey} opacity={clamp01(mBars * 1.4 - 0.6)}>
                  DataFlow
                </Label>
                <Label x={HUB.x + rD + 12} y={HUB.y + 24} size={20} color={P.purpleLight} opacity={clamp01(mBars * 1.4 - 0.9)}>
                  Skill
                </Label>
              </g>
            </g>
          );
        })()}

        {/* science bars */}
        {(() => {
          const deg = angle(SCI);
          const v = DATA.science;
          const meas = atMeasure(SCI);
          const rD = rOf(v.dolly);
          return (
            <g opacity={others}>
              <SpokeBar deg={deg} off={-17} r0={R0} r1={lerp(R0, rOf(v.dataflow), sDf)} fill={`url(#${ID}-barGrey)`} />
              <SpokeBar deg={deg} off={17} r0={R0} r1={lerp(R0, rOf(v.skill), sSkill)} fill={`url(#${ID}-bar)`} glow={sciHi} />
              <DollyMark deg={deg} r={rD} draw={sDolly} half={34} />
              <g opacity={meas}>
                <Label x={HUB.x + rD} y={HUB.y - 46} anchor="middle" size={20} color={P.grey} opacity={sDolly}>
                  Dolly only
                </Label>
                <Label x={HUB.x + rD + 12} y={HUB.y - 11} size={20} color={P.grey} opacity={sDf}>
                  DataFlow
                </Label>
                <Label x={HUB.x + rD + 12} y={HUB.y + 24} size={20} color={P.purpleLight} opacity={sSkill}>
                  Skill
                </Label>
              </g>
            </g>
          );
        })()}

        {/* finance: Dolly-only bar and the Skill bar that runs past the rim */}
        {(() => {
          const deg = angle(FIN);
          const v = DATA.finance;
          const rD = lerp(R0, rOf(v.dolly), finDolly);
          const rS = lerp(R0, rOf(v.skill), finSkill);
          const xD = HUB.x + rOf(v.dolly);
          const xS = HUB.x + rOf(v.skill);
          const meas = atMeasure(FIN);
          return (
            <g>
              <SpokeBar deg={deg} off={-17} r0={R0} r1={rD} fill={`url(#${ID}-barGrey)`} />
              <SpokeBar deg={deg} off={17} r0={R0} r1={rS} fill={`url(#${ID}-bar)`} glow={glow} />
              <DollyMark deg={deg} r={rOf(v.dolly)} draw={finDolly} />
              <g opacity={meas}>
                <Label x={xD + 10} y={HUB.y - 10} size={22} color={P.grey} opacity={finDolly}>
                  Dolly only
                </Label>
                {gap > 0.002 && (
                  <g opacity={gap}>
                    <path d={`M${xD},${HUB.y - 44} L${xD},${HUB.y - 56} L${xS},${HUB.y - 56} L${xS},${HUB.y - 44}`} fill="none" stroke={P.green} strokeWidth={3} />
                    <Label x={(xD + xS) / 2 + 30} y={HUB.y - 68} anchor="middle" size={36} weight={800} color={P.green}>
                      +19.1
                    </Label>
                  </g>
                )}
                <Label x={xS} y={HUB.y + 64} anchor="end" size={24} color={P.purpleLight} opacity={clamp01(tags8)}>
                  trained on it
                </Label>
                <Label x={xD} y={HUB.y + 64} anchor="end" size={24} color={P.grey} opacity={clamp01(tags8 - 1)}>
                  trained without it
                </Label>
              </g>
            </g>
          );
        })()}

        {/* the runner orbiting the hub */}
        {runnerOn && (
          <g>
            {(() => {
              const p = polar(R_HUB + 12, runnerDeg);
              return (
                <g>
                  <circle cx={p.x} cy={p.y} r={14} fill={P.text} opacity={0.25} />
                  <circle cx={p.x} cy={p.y} r={8} fill={P.text} />
                </g>
              );
            })()}
            <Label x={HUB.x} y={HUB.y - 4} anchor="middle" size={20} color={P.muted} weight={600}>
              runner
            </Label>
            <Label x={HUB.x} y={HUB.y + 24} anchor="middle" size={24}>
              {runStep}
            </Label>
          </g>
        )}
      </Camera>

      {/* ---------------- right-hand words ---------------- */}
      {badges > 0.002 && (
        <g opacity={badges}>
          <g opacity={clamp01((t - T.judge) / 0.4)}>
            <circle cx={RX + 18} cy={230} r={20} fill="#11161d" stroke={P.text} strokeWidth={2} />
            <Gavel x={RX + 18} y={231} s={0.9} />
            <Label x={RX + 50} y={240} size={30}>
              LLM judge
            </Label>
            <Label x={RX} y={280} size={24} color={P.muted} weight={500}>
              finance · medicine · law
            </Label>
          </g>
          <g opacity={clamp01((t - T.tMath) / 0.4)}>
            <circle cx={RX + 18} cy={360} r={20} fill="#11161d" stroke={P.grey} strokeWidth={2} />
            <Gear x={RX + 18} y={360} s={0.85} />
            <Label x={RX + 50} y={370} size={30}>
              own tools
            </Label>
            <Label x={RX} y={410} size={24} color={P.muted} weight={500}>
              math · general · science
            </Label>
          </g>
        </g>
      )}
      {panel6 > 0.002 && (
        <g opacity={panel6}>
          <Label x={RX6} y={170} size={30} weight={700}>
            Llama-3.1-8B
          </Label>
          {(['math', 'science'] as const).map((d, k) => {
            const v = DATA[d];
            const y = 245 + k * 140;
            const rowU = k === 0 ? mDolly : sDolly;
            const skU = k === 0 ? clamp01(mBars * 1.4 - 0.9) : sSkill;
            return (
              <g key={d} opacity={rowU * (d === 'math' ? 1 - 0.4 * sciHi : 1)}>
                <Label x={RX6} y={y} size={28} weight={700} color={P.muted}>
                  {d}
                </Label>
                <line x1={RX6} x2={RX6 + 30} y1={y + 32} y2={y + 32} stroke={P.grey} strokeWidth={3.5} strokeDasharray="7 5" />
                <Label x={RX6 + 42} y={y + 40} size={26} color={P.grey}>
                  {`Dolly only ${v.dolly}`}
                </Label>
                <g opacity={skU}>
                  <rect x={RX6} y={y + 62} width={30} height={14} rx={3} fill={P.purple} />
                  <Label x={RX6 + 42} y={y + 78} size={26} color={P.purpleLight}>
                    {`Skill ${v.skill}`}
                  </Label>
                </g>
              </g>
            );
          })}
          <Label x={RX6} y={522} size={24} opacity={sSkill}>
            12 of 12 methods
          </Label>
          <Label x={RX6} y={552} size={24} opacity={sSkill}>
            below Dolly alone
          </Label>
        </g>
      )}
      {panel7 > 0.002 && (
        <g opacity={panel7}>
          <Label x={RX} y={146} size={24} color={P.muted} weight={500}>
            Llama-3.1-8B
          </Label>
          <Label x={RX} y={178} size={22} color={P.muted} weight={500}>
            average of 3 finance tests
          </Label>
          <g opacity={clamp01((finSkill - 0.55) / 0.35)}>
            <text x={RX} y={270} fontSize={84} fontWeight={800} fontFamily={FONT} fill={P.purpleLight}>
              34.2
            </text>
            <Label x={RX + 190} y={264} size={28} color={P.purpleLight}>
              Skill
            </Label>
          </g>
          <g opacity={finDolly}>
            <text x={RX} y={372} fontSize={84} fontWeight={800} fontFamily={FONT} fill={P.grey}>
              15.1
            </text>
            <Label x={RX + 190} y={350} size={28} color={P.grey}>
              Dolly
            </Label>
            <Label x={RX + 190} y={382} size={28} color={P.grey}>
              only
            </Label>
          </g>
          <Label x={RX} y={444} size={30} weight={700} color={P.green} opacity={gap}>
            34.2 − 15.1 = 19.1
          </Label>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;
