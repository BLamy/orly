// Proving Training Data, chapter 1: one long page is cut into twelve chunk tiles, and every tile earns a verdict.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CastDefs, Cross, Dust, FONT, Label, P, Stamp, clamp01, lerp, tilePath } from './cast';
import type { Verdict } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'dataprep-bench-1';

// ---------------------------------------------------------------- the column
const N = 12;
const COLX = 330;
const W = 330;
const TOP = 78;
const PITCH = 42;
const TH = 36;
const BLK_X = COLX + 46;
const PX = 200 / 3000; // 3,000 characters fill 200px
const LIMIT_X = BLK_X + 3000 * PX;
const STAMP_X = COLX + W - 26;
const LEDGER_X = COLX + W + 20;
const LW = 52;
const REC_X = LEDGER_X + LW + 16;
const RX = 900; // the right-hand column of words and numbers
const tileY = (i: number) => TOP + i * PITCH;
const tileC = (i: number) => tileY(i) + TH / 2;
const BOTTOM = tileY(N - 1) + TH;

// paragraph sizes in characters, an example; tile 2 is two short sections merged
const PARAS: number[][] = [
  [900, 1100, 700],
  [1300, 1200],
  [600, 450],
  [1000, 800, 900],
  [1400, 1300],
  [3450],
  [700, 1200, 600],
  [1500, 1100],
  [800, 1700],
  [1200, 900, 700],
  [2100, 600],
  [1300, 1000],
];
// the section each tile's top belongs to (tile 2's lower half is section 2)
const SEC = [0, 0, 1, 3, 3, 4, 5, 5, 5, 6, 6, 6];
const firstOfSection = (i: number) => i === 0 || SEC[i] !== SEC[i - 1];
// cut boundaries sit at the top of these tiles (plus the middle of tile 2)
const CUT_TILES = [2, 3, 5, 6, 9];

const VERDICT: (Verdict | null)[] = ['kept', 'kept', 'skipped', 'kept', 'kept', 'kept', 'skipped', 'kept', 'kept', 'skipped', 'kept', 'kept'];
const REASON: Record<number, string> = { 2: 'heading_only', 6: 'navigation', 9: 'index_like' };

// ---------------------------------------------------------------- timing
const T = {
  promise: voice.on(0, 'every chunk will be accounted for'),
  doc: voice.on(0, 'document'),
  skill: voice.on(0, 'construction skill'),
  cut: voice.on(1, 'Heading boundaries cut'),
  merge: voice.on(1, 'merge'),
  paras: voice.on(1, 'whole paragraphs'),
  grouped: voice.on(1, 'grouped'),
  zoom: voice.at(2),
  concept: voice.on(2, 'a concept'),
  process: voice.on(2, 'a reasoning process'),
  caseW: voice.on(2, 'a source-grounded case'),
  rubric: voice.on(3, 'rubric'),
  trivia: voice.on(3, 'document trivia'),
  leap: voice.on(3, 'unsupported leaps'),
  beside: voice.on(3, 'only make sense beside the source'),
  out: voice.at(4),
  kept: voice.on(4, 'kept'),
  skipped: voice.on(4, 'skipped'),
  reason: voice.on(4, 'concrete reason'),
  silence: voice.on(4, 'Silence is not a status'),
  append: voice.on(5, 'appending'),
  interrupted: voice.on(5, 'interrupted'),
  already: voice.on(5, 'already have a status'),
  need: voice.on(5, 'still need work'),
  validate: voice.on(6, 'checks'),
  fields: voice.on(6, 'required fields'),
  types: voice.on(6, 'accepted sample types'),
  anchor: voice.on(6, 'source anchoring'),
  placeholder: voice.on(6, 'placeholder language'),
  sweep: voice.on(7, 'crosses every chunk'),
  z1: voice.on(7, 'zero unprocessed chunks'),
  z2: voice.on(7, 'no sample without a status'),
  z3: voice.on(7, 'no status that disagrees'),
  lesson: voice.at(8),
  verdict: voice.on(8, 'not complete'),
  until: voice.on(8, 'until'),
  hasV: voice.on(8, 'has a verdict'),
};

// when each tile is stamped
const RESUME = T.need + 1.1;
const STAMP_AT: number[] = new Array(N).fill(0);
[0, 1, 3, 4].forEach((i, k) => (STAMP_AT[i] = T.kept + 0.25 + k * 0.42));
STAMP_AT[2] = T.skipped + 0.05;
STAMP_AT[5] = T.append;
STAMP_AT[6] = T.append + 0.4;
[7, 8, 9, 10, 11].forEach((i, k) => (STAMP_AT[i] = RESUME + k * 0.36));
const SILENT = 5;
const SILENT_FROM = T.silence;
const SILENT_TO = STAMP_AT[SILENT];
const REASON_AT: Record<number, number> = { 2: T.reason, 6: STAMP_AT[6] + 0.2, 9: STAMP_AT[9] + 0.2 };

const countAt = (t: number) => STAMP_AT.filter((a) => t >= a + 0.15).length;

// camera framing for the close look at one tile
const FOCUS = 3;
const ZK = 1.7;
const ZCAM: CameraState = { x: COLX + (640 - 120) / ZK, y: tileC(FOCUS) + (360 - 270) / ZK, k: ZK };
const toScreen = (wx: number, wy: number, c: CameraState) => ({ x: 640 + c.k * (wx - c.x), y: 360 + c.k * (wy - c.y) });

// the rubric gate, in stage units while the camera is close
const GATE_X = 920;
const LANE_Y = 270;
const START_X = 700;
// rejected samples drop straight down from the gate into a pile, first one at the bottom
const REST = [
  { x: GATE_X - 50, y: LANE_Y + 220 },
  { x: GATE_X - 50, y: LANE_Y + 155 },
  { x: GATE_X - 50, y: LANE_Y + 90 },
];
const REJECT_LABEL = ['trivia', 'unsupported leap', 'needs the source open'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const enter = tl.channel('enter', 0);
  const promise = tl.channel('promise', 0);
  const intro = tl.channel('intro', 1);
  const cut = tl.channel('cut', 0);
  const merge = tl.channel('merge', 0);
  const chunk = tl.channel('chunk', 0);
  const limit = tl.channel('limit', 0);
  const labels1 = tl.channel('labels1', 1);
  const focus = tl.channel('focus', 0);
  const jobs = tl.channel('jobs', 0);
  const gate = tl.channel('gate', 0);
  const s1 = tl.channel('s1', 0);
  const s2 = tl.channel('s2', 0);
  const s3 = tl.channel('s3', 0);
  const s4 = tl.channel('s4', 0);
  const counter = tl.channel('counter', 0);
  const restart = tl.channel('restart', 0);
  const scan = tl.channel('scan', 0);
  const checks = tl.channel('checks', 0);
  const light = tl.channel('light', 0);
  const zeros = tl.channel('zeros', 0);
  const headline = tl.channel('headline', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the page arrives and makes its promise
  tl.tween(enter, 1, { at: 0, dur: 1.2, ease: ease.enter });
  tl.tween(promise, 1, { at: T.promise, dur: 0.6, ease: ease.pop });
  tl.tween(counter, 1, { at: T.promise, dur: 0.6, ease: ease.enter });
  tl.tween(intro, 0, { at: T.cut - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(promise, 0, { at: T.cut, dur: 0.5, ease: ease.move });

  // line 1: cut, merge, group
  tl.tween(cut, 1, { at: T.cut, dur: 1.6, ease: ease.move });
  tl.tween(merge, 1, { at: T.merge, dur: 0.9, ease: ease.move });
  tl.tween(chunk, 1, { at: T.paras, dur: 1.2, ease: ease.move });
  tl.tween(limit, 1, { at: T.grouped, dur: 0.8, ease: ease.draw });

  // line 2: the close look at one tile
  tl.tween(cam, ZCAM, { at: T.zoom, dur: 1.3, ease: ease.move });
  tl.tween(labels1, 0, { at: T.zoom, dur: 0.5, ease: ease.move });
  tl.tween(limit, 0, { at: T.zoom, dur: 0.5, ease: ease.move });
  tl.tween(counter, 0, { at: T.zoom, dur: 0.5, ease: ease.move });
  tl.tween(focus, 1, { at: T.zoom, dur: 1.0, ease: ease.move });
  tl.tween(jobs, 1, { at: T.concept, dur: 0.6, ease: ease.enter });
  tl.tween(jobs, 2, { at: T.process, dur: 0.6, ease: ease.enter });
  tl.tween(jobs, 3, { at: T.caseW, dur: 0.6, ease: ease.enter });
  tl.tween(jobs, 4, { at: voice.at(3) - 0.1, dur: 0.5, ease: ease.move });

  // line 3: the rubric gate
  tl.tween(gate, 1, { at: T.rubric - 0.15, dur: 0.6, ease: ease.enter });
  // each sample: 0..1 travel to the gate, 1..2 the verdict, 2..3 falls to rest (or passes)
  const sample = (ch: typeof s1, leave: number, stop: number) => {
    tl.tween(ch, 1, { at: leave, dur: stop - leave, ease: ease.move });
    tl.tween(ch, 2, { at: stop, dur: 0.35, ease: ease.linear });
    tl.tween(ch, 3, { at: stop + 0.45, dur: 0.6, ease: ease.move });
  };
  sample(s1, T.rubric + 0.1, T.trivia);
  sample(s2, T.trivia + 0.6, T.leap);
  sample(s3, T.leap + 0.75, T.beside);
  tl.tween(s4, 1, { at: T.beside + 0.25, dur: 0.6, ease: ease.move });
  tl.tween(s4, 2, { at: T.beside + 0.85, dur: 0.3, ease: ease.linear });
  tl.tween(s4, 3, { at: T.beside + 1.15, dur: 0.6, ease: ease.move });
  tl.tween(gate, 0, { at: T.out + 0.25, dur: 0.5, ease: ease.move });

  // line 4: back to the whole column; stamps
  tl.tween(cam, CAMERA_HOME, { at: T.out, dur: 1.2, ease: ease.move });
  tl.tween(focus, 0, { at: T.out, dur: 1.0, ease: ease.move });
  tl.tween(counter, 1, { at: T.out + 0.3, dur: 0.6, ease: ease.enter });

  // line 5: interruption and restart
  tl.tween(restart, 1, { at: T.interrupted, dur: 0.6, ease: ease.enter });
  tl.tween(restart, 2, { at: T.already, dur: 0.7, ease: ease.move });
  tl.tween(restart, 3, { at: T.need, dur: 0.6, ease: ease.enter });
  tl.tween(restart, 4, { at: RESUME - 0.1, dur: 0.5, ease: ease.move });

  // line 6: the validator sweeps the records
  tl.tween(scan, 1, { at: T.validate, dur: T.placeholder + 0.9 - T.validate, ease: ease.linear });
  tl.tween(checks, 1, { at: T.fields, dur: 0.4, ease: ease.enter });
  tl.tween(checks, 2, { at: T.types, dur: 0.4, ease: ease.enter });
  tl.tween(checks, 3, { at: T.anchor, dur: 0.4, ease: ease.enter });
  tl.tween(checks, 4, { at: T.placeholder, dur: 0.4, ease: ease.enter });
  tl.tween(checks, 5, { at: voice.at(7) + 0.1, dur: 0.5, ease: ease.move });

  // line 7: coverage sweep and three zeros
  tl.tween(light, 1, { at: T.sweep, dur: 1.5, ease: ease.draw });
  tl.tween(zeros, 1, { at: T.z1, dur: 0.5, ease: ease.pop });
  tl.tween(zeros, 2, { at: T.z2, dur: 0.5, ease: ease.pop });
  tl.tween(zeros, 3, { at: T.z3, dur: 0.5, ease: ease.pop });

  // line 8: pull back, the lesson
  tl.tween(cam, { x: 660, y: 350, k: 0.96 }, { at: T.lesson, dur: 2.5, ease: ease.move });
  tl.tween(zeros, 4, { at: T.verdict - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(headline, 1, { at: T.verdict, dur: 0.9, ease: ease.enter });

  return { tl, cam, life, enter, promise, intro, cut, merge, chunk, limit, labels1, focus, jobs, gate, s1, s2, s3, s4, counter, restart, scan, checks, light, zeros, headline };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces

/** y and height of tile i (or of a half of tile 2) for the current morph */
function tileBox(i: number, cut: number, chunk: number) {
  // page: contiguous bands; cut: sections pulled apart; chunk: even tiles with gaps
  const off = (SEC[i] - 3) * 10 * cut * (1 - chunk);
  const y = tileY(i) + off;
  const h = lerp(i === N - 1 ? TH : PITCH, TH, chunk);
  return { y, h };
}

function Blocks({ i, y, h, opacity, bright }: { i: number; y: number; h: number; opacity: number; bright: number }) {
  const paras = PARAS[i];
  let x = BLK_X;
  const by = y + h / 2 - 5;
  return (
    <g opacity={opacity}>
      {paras.map((c, k) => {
        const w = c * PX;
        const el = (
          <rect key={k} x={x} y={by} width={w - 4} height={10} rx={3} fill={i === 5 ? '#ead9ff' : '#d8c4fa'} opacity={0.5 + 0.35 * bright} />
        );
        x += w;
        return el;
      })}
    </g>
  );
}

function JobIcon({ kind, x, y, u }: { kind: number; x: number; y: number; u: number }) {
  const c = P.purpleLight;
  const glow = <circle cx={x} cy={y} r={30} fill={P.purple} opacity={0.35 * u} />;
  if (kind === 0)
    return (
      <g>
        {glow}
        <circle cx={x} cy={y - 4} r={12} fill="none" stroke={c} strokeWidth={3} />
        <rect x={x - 6} y={y + 9} width={12} height={8} rx={2} fill={c} />
        <path d={`M${x - 4},${y - 4} L${x},${y + 2} L${x + 4},${y - 4}`} fill="none" stroke={P.amber} strokeWidth={2} opacity={u} />
      </g>
    );
  if (kind === 1)
    return (
      <g>
        {glow}
        <line x1={x - 16} x2={x + 16} y1={y} y2={y} stroke={c} strokeWidth={2.5} />
        {[-16, 0, 16].map((dx) => (
          <circle key={dx} cx={x + dx} cy={y} r={6} fill={P.purpleDeep} stroke={c} strokeWidth={2.5} />
        ))}
      </g>
    );
  return (
    <g>
      {glow}
      <rect x={x - 17} y={y - 13} width={34} height={26} rx={4} fill="none" stroke={c} strokeWidth={2.5} />
      <path d={`M${x - 12},${y + 8} L${x - 3},${y - 3} L${x + 3},${y + 3} L${x + 7},${y - 1} L${x + 12},${y + 8}`} fill="none" stroke={c} strokeWidth={2} />
      <circle cx={x + 7} cy={y - 6} r={3} fill={c} />
    </g>
  );
}

function SampleCard({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 36} y={y - 25} width={72} height={50} rx={8} fill="#2a1a45" stroke={P.purpleLight} strokeWidth={2.2} />
      <text x={x} y={y + 11} textAnchor="middle" fontSize={30} fontWeight={700} fontFamily={FONT} fill={P.purpleLight}>
        Q
      </text>
    </g>
  );
}

// ---------------------------------------------------------------- render

export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.get(c.life);
  const camS = s.get(c.cam);
  const enter = s.get(c.enter);
  const promise = s.get(c.promise);
  const intro = s.get(c.intro);
  const cut = s.get(c.cut);
  const merge = s.get(c.merge);
  const chunk = s.get(c.chunk);
  const limit = s.get(c.limit);
  const labels1 = s.get(c.labels1);
  const focus = s.get(c.focus);
  const jobs = s.get(c.jobs);
  const gate = s.get(c.gate);
  const counter = s.get(c.counter);
  const restart = s.get(c.restart);
  const scan = s.get(c.scan);
  const checks = s.get(c.checks);
  const light = s.get(c.light);
  const zeros = s.get(c.zeros);
  const headline = s.get(c.headline);

  const slide = (1 - enter) * -520;
  const count = countAt(t);
  const silentU = t >= SILENT_FROM && t < SILENT_TO ? clamp01((t - SILENT_FROM) / 0.4) : 0;
  const silentFade = t >= SILENT_TO ? 0 : silentU;
  const doneDim = restart <= 1 ? 0 : restart <= 2 ? restart - 1 : restart <= 3 ? 1 : 1 - (restart - 3);
  const nextGlow = restart <= 2 ? 0 : restart <= 3 ? restart - 2 : restart <= 4 ? 1 - (restart - 3) * 0.0 : 1;
  const breakU = restart <= 1 ? restart : restart <= 3 ? 1 : 1 - (restart - 3);
  const lightY = lerp(TOP - 14, BOTTOM + 14, light);
  const lightOn = light > 0 && light < 1 ? 1 : 0;
  const scanY = lerp(TOP - 10, BOTTOM + 10, scan);
  const scanOn = scan > 0 && scan < 1 ? Math.min(1, scan * 12, (1 - scan) * 12) : 0;

  // the "next" pointer walks down the unstamped tiles as the resumed run works
  const nextTile = (() => {
    for (let i = 7; i < N; i++) if (t < STAMP_AT[i] + 0.15) return i;
    return N;
  })();
  const pointerU = restart >= 3 ? Math.min(1, restart - 2) * (nextTile < N ? 1 : clamp01(1 - (t - (STAMP_AT[11] + 0.15)) / 0.4)) : 0;
  const pointerY = tileC(Math.min(nextTile, N - 1));

  // tiles in their current place
  const tiles = Array.from({ length: N }, (_, i) => {
    const { y, h } = tileBox(i, cut, chunk);
    return { y: y + slide, h };
  });

  const stampedAt = (i: number) => clamp01((t - STAMP_AT[i]) / 0.45);
  const sheenY = TOP - 120 + ((t * 70) % 900);

  return (
    <>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-page`} gradientUnits="userSpaceOnUse" x1={COLX} y1={TOP} x2={COLX + W} y2={BOTTOM}>
          <stop offset="0" stopColor="#a47ae6" />
          <stop offset="0.5" stopColor="#7444bf" />
          <stop offset="1" stopColor="#4b2a80" />
        </linearGradient>
        <clipPath id={`${ID}-colclip`}>
          <rect x={COLX} y={TOP - 40} width={W} height={BOTTOM - TOP + 80} />
        </clipPath>
      </defs>
      <Dust t={t} />
      <Camera {...camS}>
        {/* glow behind the column */}
        <ellipse cx={COLX + W / 2} cy={(TOP + BOTTOM) / 2 + slide} rx={300} ry={320} fill={`url(#${ID}-glowP)`} opacity={0.35 * enter} />

        {/* the page outline (one sheet) before it is cut */}
        {cut < 1 && (
          <path
            d={tilePath(COLX, TOP + slide, W, BOTTOM - TOP, 0)}
            fill="none"
            stroke={P.purpleLight}
            strokeWidth={1.4}
            opacity={0.8 * (1 - cut) * enter}
          />
        )}

        {/* tiles */}
        {tiles.map(({ y, h }, i) => {
          const verdict = VERDICT[i];
          const st = stampedAt(i);
          const dimFocus = i === FOCUS ? 1 : 1 - focus;
          const dimDone = t >= STAMP_AT[i] + 0.15 && i < 7 ? lerp(1, 0.42, doneDim) : 1;
          const glowNext = i >= 7 && t < STAMP_AT[i] + 0.2 ? nextGlow : 0;
          const op = enter * dimFocus * dimDone;
          const fold = 10 * chunk;
          const isSilent = i === SILENT && silentFade > 0;
          const pulse = 0.6 + 0.4 * Math.sin(t * 7);
          if (i === 2 && chunk < 1) {
            // tile 2 is two short sections until they merge
            const half = h / 2;
            const gapU = cut * (1 - merge) * (1 - chunk);
            const yTop = y - 5 * gapU;
            const yBot = y + half + 5 * gapU;
            const blkTopY = lerp(yTop + half / 2 - 4, y + h / 2 - 5, merge);
            const blkBotY = lerp(yBot + half / 2 - 4, y + h / 2 - 5, merge);
            const blkBotX = lerp(BLK_X, BLK_X + 600 * PX, merge);
            return (
              <g key={i} opacity={op}>
                <rect x={COLX} y={yTop} width={W} height={half + 0.5} fill={`url(#${ID}-page)`} />
                <rect x={COLX} y={yBot - 0.5} width={W} height={half + 0.5} fill={`url(#${ID}-page)`} />
                <rect x={COLX} y={yTop} width={W} height={half} fill="none" stroke={P.purpleLight} strokeWidth={1.3} opacity={0.75 * cut * (1 - merge)} />
                <rect x={COLX} y={yBot} width={W} height={half} fill="none" stroke={P.purpleLight} strokeWidth={1.3} opacity={0.75 * cut * (1 - merge)} />
                <rect x={COLX} y={yTop} width={W} height={yBot + half - yTop} fill="none" stroke={P.purpleLight} strokeWidth={1.3} opacity={0.75 * merge} />
                <rect x={BLK_X} y={blkTopY} width={600 * PX - 4} height={lerp(8, 10, merge)} rx={3} fill="#d8c4fa" opacity={0.65} />
                <rect x={blkBotX} y={blkBotY} width={450 * PX - 4} height={lerp(8, 10, merge)} rx={3} fill="#d8c4fa" opacity={0.65} />
                {[yTop, yBot].map((hy, k) => (
                  <rect key={k} x={BLK_X} y={hy + 2} width={60} height={3} rx={1.5} fill="#f3eaff" opacity={0.9 * (1 - merge)} />
                ))}
              </g>
            );
          }
          return (
            <g key={i} opacity={op}>
              {isSilent && <rect x={COLX - 8} y={y - 8} width={W + 16} height={h + 16} rx={12} fill="none" stroke={P.rose} strokeWidth={5} opacity={0.8 * silentFade * pulse} />}
              {glowNext > 0.01 && <rect x={COLX - 7} y={y - 6} width={W + 14} height={h + 12} rx={11} fill="none" stroke={P.purpleLight} strokeWidth={4} opacity={0.6 * glowNext} />}
              <path d={tilePath(COLX, y, W, h + (chunk < 1 && i < N - 1 ? 0.6 : 0), fold)} fill={`url(#${ID}-page)`} />
              <path d={tilePath(COLX, y, W, h, fold)} fill="none" stroke={P.purpleLight} strokeWidth={1.3} opacity={0.75 * chunk} />
              {fold > 0.5 && <path d={`M${COLX + W - fold},${y} L${COLX + W - fold},${y + fold} L${COLX + W},${y + fold} Z`} fill="#d9c6fb" opacity={0.85} />}
              {/* section outline while cut */}
              {cut > 0 && chunk < 1 && firstOfSection(i) && (() => {
                let last = i;
                while (last + 1 < N && SEC[last + 1] === SEC[i] && last + 1 !== 2) last++;
                const yEnd = tiles[last].y + tiles[last].h;
                return <rect x={COLX} y={y} width={W} height={yEnd - y} fill="none" stroke={P.purpleLight} strokeWidth={1.3} opacity={0.75 * cut * (1 - chunk)} />;
              })()}
              {/* heading mark at a section's top while it is still a page */}
              {firstOfSection(i) && chunk < 1 && <rect x={BLK_X} y={y + 3} width={70} height={3.5} rx={1.5} fill="#f3eaff" opacity={0.9 * (1 - chunk)} />}
              <Blocks i={i} y={y} h={h} opacity={1} bright={chunk} />
              {verdict && st > 0 && <Stamp x={STAMP_X} y={y + h / 2} r={12} verdict={verdict} u={st} />}
            </g>
          );
        })}

        {/* sheen running down the column */}
        {enter > 0.9 && (
          <g clipPath={`url(#${ID}-colclip)`} opacity={0.5 * (1 - focus)}>
            <rect x={COLX} y={sheenY} width={W} height={26} fill="#ffffff" opacity={0.035} />
            <rect x={COLX} y={sheenY + 8} width={W} height={10} fill="#ffffff" opacity={0.05} />
          </g>
        )}

        {/* cut flashes at the heading boundaries */}
        {cut > 0 && cut < 1 &&
          [...CUT_TILES, 2.5].map((ti, k) => {
            const u = clamp01(cut * 1.6 - k * 0.12);
            const y = ti === 2.5 ? tileY(2) + PITCH / 2 : tileY(ti) - 1;
            return (
              <line key={k} x1={COLX - 24} x2={lerp(COLX - 24, COLX + W + 24, u)} y1={y + slide} y2={y + slide} stroke="#ffffff" strokeWidth={2.5} opacity={(1 - u) * 0.9 + 0.1 * (u < 1 ? 1 : 0)} />
            );
          })}

        {/* the promise: ribbon and seal */}
        {promise > 0.002 && (
          <g opacity={Math.min(1, promise)}>
            <g transform={`translate(${COLX + W / 2},430) scale(${lerp(0.6, 1, Math.min(1, promise))})`}>
              <path d="M-215,-28 L215,-28 L200,0 L215,28 L-215,28 L-200,0 Z" fill="#3a1f66" stroke={P.purpleLight} strokeWidth={1.5} />
              <Label x={0} y={9} size={26} anchor="middle" weight={700} halo={false}>
                every chunk gets one verdict
              </Label>
            </g>
            <g transform={`translate(${COLX + W - 4},${TOP + 4}) scale(${Math.min(1, promise)})`}>
              <circle r={30} fill="#5a2f9a" stroke="#e4d4ff" strokeWidth={2} />
              <circle r={22} fill="none" stroke="#e4d4ff" strokeWidth={1.2} strokeDasharray="3 3" />
              <path d="M-9,0 L-3,7 L10,-8" fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}

        {/* line 0 labels */}
        <Label x={300} y={150} anchor="end" opacity={intro * clamp01((t - T.doc) / 0.4)}>
          a long document
        </Label>
        <g opacity={intro * clamp01((t - T.skill) / 0.4)}>
          <Label x={300} y={250} anchor="end">
            construction skill
          </Label>
          <Label x={300} y={282} anchor="end" size={22} color={P.muted} weight={500}>
            an AI agent's
          </Label>
          <Label x={300} y={310} anchor="end" size={22} color={P.muted} weight={500}>
            written instructions
          </Label>
        </g>

        {/* line 1 labels */}
        <Label x={300} y={tileY(2) - 20} anchor="end" opacity={labels1 * clamp01((t - T.cut - 0.4) / 0.4) * (1 - clamp01((t - T.merge + 0.2) / 0.4))}>
          cut at headings
        </Label>
        <g opacity={labels1 * clamp01((t - T.merge) / 0.4)}>
          <Label x={300} y={tileC(2) - 4} anchor="end" size={26}>
            short sections merge
          </Label>
          <Label x={300} y={tileC(2) + 24} anchor="end" size={22} color={P.muted} weight={500}>
            under 1,200 characters
          </Label>
        </g>
        <g opacity={labels1 * clamp01((t - T.grouped - 0.4) / 0.4)}>
          <Label x={300} y={tileC(5) - 2} anchor="end" size={26}>
            a long paragraph
          </Label>
          <Label x={300} y={tileC(5) + 26} anchor="end" size={26}>
            stays whole
          </Label>
        </g>
        {limit > 0.002 && (
          <g opacity={Math.min(1, limit * 1.5)}>
            <line x1={LIMIT_X} x2={LIMIT_X} y1={TOP - 6} y2={lerp(TOP - 6, BOTTOM + 6, limit)} stroke={P.amber} strokeWidth={2} strokeDasharray="6 5" />
            <Label x={LIMIT_X} y={TOP - 16} anchor="middle" size={22} color={P.amber}>
              3,000 characters
            </Label>
          </g>
        )}

        {/* ledger and records */}
        {t >= T.kept && (
          <g opacity={1 - focus * 0.8}>
            <Label x={LEDGER_X + LW / 2} y={TOP - 16} anchor="middle" size={22} color={P.green} opacity={clamp01((t - STAMP_AT[0]) / 0.4)}>
              ledger
            </Label>
            <Label x={REC_X + 4} y={TOP - 16} size={22} color={P.purpleLight} opacity={clamp01((t - STAMP_AT[0] - 0.3) / 0.4)}>
              records
            </Label>
            {Array.from({ length: N }, (_, i) => {
              const y = tileY(i);
              const st = stampedAt(i);
              const silent = i === SILENT ? silentFade : 0;
              const dimDone = t >= STAMP_AT[i] + 0.15 && i < 7 ? lerp(1, 0.42, doneDim) : 1;
              const flash = lightOn && Math.abs(lightY - (y + TH / 2)) < 26 ? 1 - Math.abs(lightY - (y + TH / 2)) / 26 : 0;
              const verdict = VERDICT[i];
              const rowU = Math.max(st, silent);
              if (rowU <= 0.002 || !verdict) return null;
              const recU = verdict === 'kept' ? clamp01((t - STAMP_AT[i] - 0.15) / 0.5) : 0;
              const reasonU = REASON[i] ? clamp01((t - REASON_AT[i]) / 0.4) : 0;
              return (
                <g key={i} opacity={dimDone}>
                  <g opacity={rowU} transform={`translate(0,${(1 - rowU) * 14})`}>
                    <rect x={LEDGER_X} y={y} width={LW} height={TH} rx={5} fill="#0f2418" stroke={silent > 0 ? P.rose : P.green} strokeWidth={1.6} opacity={0.95} />
                    {flash > 0 && <rect x={LEDGER_X} y={y} width={LW} height={TH} rx={5} fill="#ffffff" opacity={0.35 * flash} />}
                    {silent > 0 ? (
                      <text x={LEDGER_X + LW / 2} y={y + TH / 2 + 9} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily={FONT} fill={P.rose}>
                        ?
                      </text>
                    ) : (
                      <Stamp x={LEDGER_X + LW / 2} y={y + TH / 2} r={10} verdict={verdict} u={st} />
                    )}
                  </g>
                  {recU > 0 &&
                    [0, 1, 2].map((k) => {
                      const u = clamp01(recU * 3 - k);
                      const rx = REC_X + k * 7;
                      const ry = y + 9 - k * 3;
                      return (
                        <g key={k} opacity={u} transform={`translate(${(1 - u) * -18},0)`}>
                          <rect x={rx} y={ry} width={34} height={24} rx={4} fill="#3a2560" stroke={P.purpleLight} strokeWidth={1.3} />
                          {k === 2 && <rect x={rx + 6} y={ry + 7} width={20} height={3} rx={1.5} fill={P.purpleLight} />}
                          {k === 2 && <rect x={rx + 6} y={ry + 14} width={13} height={3} rx={1.5} fill={P.purpleLight} />}
                        </g>
                      );
                    })}
                  {recU > 0 && flash > 0 && <rect x={REC_X} y={y + 5} width={48} height={26} rx={4} fill="#ffffff" opacity={0.3 * flash} />}
                  {reasonU > 0 && (
                    <Label x={REC_X} y={y + TH / 2 + 7} size={20} mono color={P.amber} opacity={reasonU} weight={600}>
                      {REASON[i]}
                    </Label>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* line 4 labels, left of the column */}
        <g opacity={clamp01((t - T.kept) / 0.4) * (1 - clamp01((t - T.interrupted + 0.3) / 0.5))}>
          <Label x={300} y={tileC(0) + 4} anchor="end" color={P.green}>
            kept
          </Label>
          <Label x={300} y={tileC(0) + 32} anchor="end" size={22} color={P.muted} weight={500}>
            wrote training records
          </Label>
        </g>
        <g opacity={clamp01((t - T.skipped) / 0.4) * (1 - clamp01((t - T.interrupted + 0.3) / 0.5))}>
          <Label x={300} y={tileC(2) + 18} anchor="end" color={P.amber}>
            skipped
          </Label>
          <Label x={300} y={tileC(2) + 46} anchor="end" size={22} color={P.muted} weight={500}>
            carries a reason
          </Label>
        </g>
        <g opacity={silentFade}>
          <Label x={300} y={tileC(SILENT) + 4} anchor="end" color={P.rose}>
            no status
          </Label>
          <Label x={300} y={tileC(SILENT) + 32} anchor="end" size={22} color={P.rose} weight={500}>
            silence is not a status
          </Label>
        </g>

        {/* line 5: the break, done and next */}
        {breakU > 0.002 && (
          <g opacity={breakU}>
            <path
              d={(() => {
                const y = tileY(7) - 3;
                const x0 = COLX - 20;
                const x1 = lerp(x0, REC_X + 70, Math.min(1, breakU * 1.2));
                const pts: string[] = [];
                for (let x = x0, k = 0; x <= x1; x += 14, k++) pts.push(`${k === 0 ? 'M' : 'L'}${x},${y + (k % 2 ? -6 : 6)}`);
                return pts.join(' ');
              })()}
              fill="none"
              stroke={P.rose}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <Label x={REC_X + 82} y={tileY(7) + 5} size={26} color={P.rose}>
              interrupted
            </Label>
          </g>
        )}
        <g opacity={Math.min(1, doneDim * 1.5) * clamp01(1 - (restart - 3.6) / 0.4)}>
          <Label x={300} y={tileC(3) + 4} anchor="end">
            has a status
          </Label>
          <Label x={300} y={tileC(3) + 32} anchor="end" size={22} color={P.muted} weight={500}>
            done
          </Label>
        </g>
        {pointerU > 0.002 && (
          <g opacity={pointerU}>
            <path d={`M${COLX - 52},${pointerY} L${COLX - 14},${pointerY} M${COLX - 26},${pointerY - 10} L${COLX - 14},${pointerY} L${COLX - 26},${pointerY + 10}`} fill="none" stroke={P.purpleLight} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            <Label x={COLX - 64} y={pointerY + 2} anchor="end">
              no status
            </Label>
            <Label x={COLX - 64} y={pointerY + 30} anchor="end" size={22} color={P.muted} weight={500}>
              next
            </Label>
          </g>
        )}

        {/* line 6: validator scanner */}
        {scanOn > 0 && (
          <g opacity={scanOn}>
            <rect x={LEDGER_X - 8} y={scanY - 2} width={REC_X + 64 - LEDGER_X + 16} height={4} rx={2} fill={P.green} />
            <rect x={LEDGER_X - 8} y={scanY - 14} width={REC_X + 64 - LEDGER_X + 16} height={28} fill={P.green} opacity={0.14} />
            <line x1={310} x2={LEDGER_X - 8} y1={scanY} y2={scanY} stroke={P.green} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.6} />
            <Label x={300} y={scanY + 10} anchor="end" size={28} color={P.green} weight={800}>
              VALIDATE
            </Label>
          </g>
        )}

        {/* line 7: the coverage light */}
        {lightOn > 0 && (
          <g>
            <rect x={COLX - 20} y={lightY - 16} width={REC_X + 70 - COLX + 20} height={32} fill="#ffffff" opacity={0.08} />
            <line x1={COLX - 20} x2={REC_X + 70} y1={lightY} y2={lightY} stroke="#fff7d6" strokeWidth={3} opacity={0.95} />
          </g>
        )}
      </Camera>

      {/* ---------------- stage-space words: the counter and the checks ---------------- */}
      {counter > 0.002 && (
        <g opacity={counter}>
          <text x={RX} y={170} fontSize={104} fontFamily={FONT} fontWeight={800} fill={count === N ? P.green : P.text}>
            <tspan fontSize={104}>{count}</tspan>
            <tspan fontSize={52} fill={P.muted} dx={10}>
              / 12
            </tspan>
          </text>
          <Label x={RX + 4} y={212} size={26} weight={600}>
            chunks with a verdict
          </Label>
          <Label x={RX + 4} y={244} size={20} color={P.muted} weight={500} opacity={1 - headline}>
            an example: 12 chunks
          </Label>
          <Label x={RX + 4} y={246} size={28} color={P.green} weight={700} opacity={headline}>
            complete ✓
          </Label>
        </g>
      )}

      {/* line 2: three jobs, beside the close-up tile */}
      {jobs > 0.002 && jobs < 4 &&
        ['concept: one idea', 'process: steps of reasoning', 'case: applied to a situation'].map((txt, k) => {
          const u = clamp01(jobs - k);
          const fade = jobs > 3 ? 1 - (jobs - 3) : 1;
          if (u <= 0) return null;
          const y = LANE_Y - 100 + k * 100;
          const from = toScreen(COLX + W, tileC(FOCUS), camS);
          return (
            <g key={k} opacity={u * fade}>
              <line x1={from.x + 6} y1={from.y} x2={lerp(from.x + 6, 760, u)} y2={lerp(from.y, y, u)} stroke={P.purpleLight} strokeWidth={2} opacity={0.5} />
              <JobIcon kind={k} x={790} y={y} u={u} />
              <Label x={834} y={y + 10} size={28}>
                {txt}
              </Label>
            </g>
          );
        })}

      {/* line 3: the rubric gate and four samples */}
      {gate > 0.002 && (
        <g opacity={gate}>
          {(() => {
            const u1 = s.get(c.s1), u2 = s.get(c.s2), u3 = s.get(c.s3), u4 = s.get(c.s4);
            const blocking = [u1, u2, u3].some((u) => u >= 1 && u < 2.4);
            const passing = u4 >= 1.6 && u4 < 3;
            const beam = passing ? P.green : blocking ? P.rose : P.purpleLight;
            return (
              <g>
                <rect x={GATE_X - 9} y={LANE_Y - 115} width={18} height={75} rx={5} fill={P.purpleDeep} stroke={P.purpleLight} strokeWidth={2} />
                <rect x={GATE_X - 9} y={LANE_Y + 40} width={18} height={26} rx={5} fill={P.purpleDeep} stroke={P.purpleLight} strokeWidth={2} />
                <rect x={GATE_X - 14} y={LANE_Y - 40} width={28} height={80} rx={6} fill={beam} opacity={passing ? 0.12 : 0.28} />
                <line x1={GATE_X} x2={GATE_X} y1={LANE_Y - 40} y2={LANE_Y + 40} stroke={beam} strokeWidth={passing ? 2 : 4} strokeDasharray={passing ? '4 6' : undefined} />
              </g>
            );
          })()}
          <Label x={GATE_X} y={LANE_Y - 128} anchor="middle" size={32} weight={800}>
            RUBRIC
          </Label>
          {[s.get(c.s1), s.get(c.s2), s.get(c.s3)].map((u, k) => {
            if (u <= 0) return null;
            const travel = Math.min(1, u);
            const fall = clamp01(u - 2);
            const x = lerp(START_X, GATE_X - 50, travel);
            const y = lerp(LANE_Y, REST[k].y, fall * fall * (3 - 2 * fall));
            const crossU = clamp01((u - 1) * 2);
            return (
              <g key={k}>
                <SampleCard x={x} y={y} opacity={Math.min(1, travel * 3)} />
                <Cross x={x + 36} y={y - 24} r={15} u={crossU} />
                <Label x={x + 70} y={y + 9} size={26} opacity={fall} color={P.text}>
                  {REJECT_LABEL[k]}
                </Label>
              </g>
            );
          })}
          {(() => {
            const u = s.get(c.s4);
            if (u <= 0) return null;
            const x = u <= 1 ? lerp(START_X, GATE_X - 50, u) : u <= 2 ? GATE_X - 50 + (u - 1) * 36 : lerp(GATE_X - 14, 1100, u - 2);
            const okU = clamp01((u - 2) * 2);
            return (
              <g>
                <SampleCard x={x} y={LANE_Y} opacity={Math.min(1, u * 3)} />
                <Stamp x={x + 36} y={LANE_Y - 24} r={15} verdict="kept" u={okU} />
                <Label x={1100} y={LANE_Y - 50} anchor="middle" size={26} color={P.green} opacity={okU}>
                  stands alone: kept
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 6: four checks */}
      {checks > 0.002 && checks < 5 &&
        ['required fields', 'allowed sample types', 'anchored to the source', 'no placeholder wording'].map((txt, k) => {
          const u = clamp01(checks - k);
          const fade = checks > 4 ? 1 - (checks - 4) : 1;
          if (u <= 0) return null;
          const y = 300 + k * 56;
          return (
            <g key={k} opacity={fade}>
              <Stamp x={RX + 16} y={y - 8} r={14} verdict="kept" u={u} />
              <Label x={RX + 44} y={y} size={24} opacity={Math.min(1, u * 2)}>
                {txt}
              </Label>
            </g>
          );
        })}

      {/* line 7: three zeros */}
      {zeros > 0.002 && zeros < 5 &&
        [
          ['unprocessed', 'chunks'],
          ['samples without', 'a status'],
          ['statuses that', 'disagree'],
        ].map(([a, b], k) => {
          const u = clamp01(zeros - k);
          const fade = zeros > 3 ? 1 - (zeros - 3) : 1;
          if (u <= 0) return null;
          const y = 320 + k * 76;
          return (
            <g key={k} opacity={fade * Math.min(1, u * 2)}>
              <text x={RX + 4} y={y + 18} fontSize={60} fontWeight={800} fontFamily={FONT} fill={P.green} transform={`translate(${RX + 20},${y}) scale(${0.8 + 0.2 * u}) translate(${-(RX + 20)},${-y})`}>
                0
              </text>
              <Label x={RX + 64} y={y - 4} size={24}>
                {a}
              </Label>
              <Label x={RX + 64} y={y + 24} size={24}>
                {b}
              </Label>
            </g>
          );
        })}

      {/* line 8: the lesson */}
      {headline > 0.002 && (
        <g opacity={headline} transform={`translate(0,${(1 - headline) * 16})`}>
          <Label x={RX} y={330} size={36} weight={700}>
            Not complete
          </Label>
          <Label x={RX} y={378} size={36} weight={700} opacity={clamp01((t - T.until) / 0.5)}>
            until every chunk
          </Label>
          <Label x={RX} y={426} size={36} weight={700} color={P.green} opacity={clamp01((t - T.hasV) / 0.5)}>
            has a verdict
          </Label>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;
