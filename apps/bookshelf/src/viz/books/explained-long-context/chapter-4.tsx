// Long Context, chapter 4: a 100-token document strip with a gold needle. Noisy scores sit on two bias hills;
// the needle slides from first token to last, 500 trials at each stop, and its recall traces a U.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CastDefs,
  DANGER,
  DANGER_LIT,
  DIM,
  HAND,
  HAND_LIT,
  HAND_PALE,
  Label,
  RIGHT_LIT,
  SINK,
  SINK_LIT,
  SOFT,
  TILE,
  TILE_LIT,
  clamp01,
  lerp,
  linePath,
  mono,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-long-context-4';

// ── the needle test, run for real (copied from the book's earlier scene) ───
const T = 100;
const TRIALS = 500;
const S0 = 1.5; // the needle's true edge
const SIG = 0.55; // distractor noise
const AMP = 0.7; // bias bump height
const TAU = 12;
const g = gaussian(mulberry32(31));
const bias = (i: number) => AMP * Math.exp(-i / TAU) + AMP * Math.exp(-(T - 1 - i) / TAU);
const accAtDepth = (p: number) => {
  let ok = 0;
  for (let tr = 0; tr < TRIALS; tr++) {
    const needle = S0 + bias(p);
    let isBest = true;
    for (let i = 0; i < T; i++) {
      if (i === p) continue;
      if (g() * SIG + bias(i) >= needle) isBest = false;
    }
    if (isBest) ok++;
  }
  return ok / TRIALS;
};
const DEPTHS = [0, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95, 99];
const ACC = DEPTHS.map(accAtDepth); // .98 .89 .76 .63 .54 .41 .34 .31 .36 .40 .55 .67 .77 .92 .96
// one set of noisy scores per drawn trial, for the picture only
const gd = gaussian(mulberry32(7));
const NOISE: number[][] = Array.from({ length: 10 }, () => Array.from({ length: T }, () => gd() * SIG));

// ── layout ─────────────────────────────────────────────────────────────────
const X0 = 140;
const X1 = 1140;
const cx = (i: number) => X0 + ((X1 - X0) * i) / (T - 1);
const STRIP_Y = 192;
const STRIP_H = 48;
const SC = 44; // px per score unit, above the strip
const scoreY = (v: number) => STRIP_Y - 8 - (v + 0.95) * SC;
const PLOT_LO = { top: 300, bot: 470 };
const PLOT_HI = { top: 120, bot: 470 };
const NEEDLE0 = 37;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const stripIn = tl.channel('stripIn', 0);
  const promise = tl.channel('promise', 0);
  const testTxt = tl.channel('testTxt', 0);
  const needleIn = tl.channel('needleIn', 0);
  const ask = tl.channel('ask', 0);
  const toyTxt = tl.channel('toyTxt', 0);
  const hillL = tl.channel('hillL', 0);
  const hillR = tl.channel('hillR', 0);
  const dots = tl.channel('dots', 0);
  const needle = tl.channel('needle', NEEDLE0);
  const runTxt = tl.channel('runTxt', 0);
  const run = tl.channel('run', 0);
  const curve = tl.channel('curve', 0);
  const papers = tl.channel('papers', 0);
  const nums = tl.channel('nums', 0);
  const win = tl.channel('win', 0);
  const wall = tl.channel('wall', 0);
  const rot = tl.channel('rot', 0);
  const big = tl.channel('big', 0);
  const where = tl.channel('where', 0);
  const cards = tl.channel('cards', 0);
  const reorder = tl.channel('reorder', 0);
  const fix = tl.channel('fix', 0);
  const away = tl.channel('away', 0);
  const evals = tl.channel('evals', 0);
  const coins = tl.channel('coins', 0);
  const needleTxt = tl.channel('needleTxt', 0);
  const bumpTxt = tl.channel('bumpTxt', 0);
  const beatTxt = tl.channel('beatTxt', 0);
  const early = tl.channel('early', 1);
  const dy = tl.channel('dy', 120);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a long page; a promise; the needle test
  tl.tween(stripIn, 1, { at: 0, dur: 1.4, ease: ease.move });
  tl.tween(promise, 1, { at: voice.on(0, 'promise') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(promise, 0, { at: voice.on(0, 'needle') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(testTxt, 1, { at: voice.on(0, 'needle') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(needleIn, 1, { at: voice.on(0, 'hide') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(0, 'ask') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(needleTxt, 1, { at: voice.on(0, 'hide') + 0.3, dur: 0.5, ease: ease.enter });

  // line 1: a 100-token toy; bumps at both ends; noisy distractors
  tl.tween(ask, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(testTxt, 0, { at: voice.on(1, 'hundred') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(toyTxt, 1, { at: voice.on(1, 'hundred') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hillL, 1, { at: voice.on(1, 'bump') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(hillR, 1, { at: voice.on(1, 'another') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bumpTxt, 1, { at: voice.on(1, 'bump') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(1, 'noisy') - 0.1, dur: 0.8, ease: ease.enter });

  // line 2: 500 trials at every depth, sliding the needle from first to last
  tl.tween(toyTxt, 0, { at: voice.on(2, 'five') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(runTxt, 1, { at: voice.on(2, 'five') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(needleTxt, 0, { at: voice.on(2, 'five') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(dy, 0, { at: voice.on(2, 'five') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(bumpTxt, 0, { at: voice.on(2, 'five') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(beatTxt, 1, { at: voice.on(2, 'outscores') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(beatTxt, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(needle, 0, { at: voice.on(2, 'sliding') - 0.5, dur: 0.5, ease: ease.move });
  const s2 = voice.on(2, 'sliding');
  const d2 = voice.after(2, 'distractors') - s2;
  tl.tween(needle, 99, { at: s2, dur: d2, ease: ease.linear });
  tl.tween(run, 1, { at: s2, dur: d2, ease: ease.linear });

  // line 3: the U; 98, 76, 31
  tl.tween(dots, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(runTxt, 0, { at: voice.on(3, 'papers'), dur: 0.4, ease: ease.move });
  tl.tween(papers, 1, { at: voice.on(3, 'papers'), dur: 0.5, ease: ease.enter });
  tl.tween(curve, 1, { at: voice.on(3, 'U') - 0.3, dur: 1.0, ease: ease.draw });
  tl.tween(nums, 1, { at: voice.on(3, 'Ninety') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nums, 2, { at: voice.on(3, 'Seventy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nums, 3, { at: voice.on(3, 'Thirty') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: 96 at the end; inside the window no wall; rot in the middle
  tl.tween(nums, 4, { at: voice.on(4, 'ninety') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(win, 1, { at: voice.on(4, 'Inside') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(wall, 1, { at: voice.on(4, 'wall') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rot, 1, { at: voice.on(4, 'rots') - 0.2, dur: 0.9, ease: ease.move });

  // line 5: the U fills the stage; best documents first
  tl.tween(win, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(wall, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(big, 1, { at: voice.at(5), dur: 1.4, ease: ease.move });
  tl.tween(where, 1, { at: voice.on(5, 'where') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(early, 0, { at: voice.on(5, 'where') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(rot, 0, { at: voice.on(5, 'where') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(cards, 1, { at: voice.on(5, 'where') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(reorder, 1, { at: voice.on(5, 'Putting') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(fix, 1, { at: voice.on(5, 'one') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: the U steps aside; a growing stack of coins asks what it costs
  tl.tween(where, 0, { at: voice.on(6, 'durable') - 0.6, dur: 0.4, ease: ease.move });
  tl.tween(away, 1, { at: voice.on(6, 'durable') - 0.6, dur: 1.4, ease: ease.move });
  tl.tween(evals, 1, { at: voice.on(6, 'durable') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(coins, 1, { at: voice.on(6, 'question') - 0.1, dur: 2.2, ease: ease.move });

  return {
    tl, life, stripIn, promise, testTxt, needleIn, ask, toyTxt, hillL, hillR, dots, needle, runTxt, run, curve, papers,
    nums, needleTxt, bumpTxt, beatTxt, early, dy, win, wall, rot, big, where, cards, reorder, fix, away, evals, coins,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const stripIn = s.get(scene.stripIn);
  const promise = s.get(scene.promise);
  const testTxt = s.get(scene.testTxt);
  const needleIn = s.get(scene.needleIn);
  const ask = s.get(scene.ask);
  const toyTxt = s.get(scene.toyTxt);
  const hillL = s.get(scene.hillL);
  const hillR = s.get(scene.hillR);
  const dots = s.get(scene.dots);
  const needle = s.get(scene.needle);
  const runTxt = s.get(scene.runTxt);
  const run = s.get(scene.run);
  const curve = s.get(scene.curve);
  const papers = s.get(scene.papers);
  const nums = s.get(scene.nums);
  const win = s.get(scene.win);
  const wall = s.get(scene.wall);
  const rot = s.get(scene.rot);
  const big = s.get(scene.big);
  const where = s.get(scene.where);
  const cards = s.get(scene.cards);
  const reorder = s.get(scene.reorder);
  const fix = s.get(scene.fix);
  const away = s.get(scene.away);
  const evals = s.get(scene.evals);
  const coins = s.get(scene.coins);
  const needleTxt = s.get(scene.needleTxt);
  const bumpTxt = s.get(scene.bumpTxt);
  const beatTxt = s.get(scene.beatTxt);
  const early = s.get(scene.early);
  const dy = s.get(scene.dy);
  const time = life * voice.duration;

  const bg = smooth(big);
  const aw = smooth(away);
  const stripOp = stripIn > 0 ? 1 - bg : 0;
  // the plot: small under the strip, big in line 5, small on the left in line 6
  const top = lerp(PLOT_LO.top, PLOT_HI.top, bg);
  const bot = lerp(PLOT_LO.bot, PLOT_HI.bot, bg);
  const ax = (i: number) => lerp(cx(i), 110 + (cx(i) - X0) * 0.48, aw);
  const pTop = lerp(top, 190, aw);
  const pBot = lerp(bot, 430, aw);
  const ay = (v: number) => lerp(pBot, pTop, v);

  // which depths have been run
  const runDepth = run * 99;
  const visited = DEPTHS.map((d) => (run > 0 ? clamp01((runDepth - d) / 3 + 1) : 0));
  const plotOn = run > 0.001;
  const curvePts: [number, number][] = DEPTHS.map((d, i) => [ax(d), ay(ACC[i])]);
  // the drawn curve, revealed left to right
  const reveal = clamp01(curve);
  const shown: [number, number][] = [];
  if (reveal > 0) {
    const total = DEPTHS.length - 1;
    const upto = reveal * total;
    for (let i = 0; i <= Math.floor(upto); i++) shown.push(curvePts[i]);
    const f = upto - Math.floor(upto);
    if (f > 0 && Math.floor(upto) < total) {
      const a = curvePts[Math.floor(upto)];
      const b = curvePts[Math.floor(upto) + 1];
      shown.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
    }
  }

  // noisy scores: one set per drawn trial; they flicker while the trials run
  const set = run > 0.001 && run < 0.999 ? Math.floor(time * 7) % NOISE.length : 0;
  const nd = Math.round(needle);

  // the strip cells
  const cells = Array.from({ length: T }, (_, i) => {
    const op = stag(stripIn, i, T, 30);
    if (op <= 0.001) return null;
    const shade = 0.75 + 0.25 * Math.sin(i * 2.3) * Math.sin(i * 0.7);
    return <rect key={i} x={cx(i) - 4} y={STRIP_Y} width={8} height={STRIP_H} rx={2} fill={i % 2 ? TILE : TILE_LIT} opacity={op * shade} />;
  });

  // hills: the expected score of each position
  const hillPath = (from: number, to: number, amt: number, closed = true) => {
    const pts: [number, number][] = [];
    for (let i = from; i <= to; i++) pts.push([cx(i), scoreY(bias(i) * amt)]);
    return closed ? `M${cx(from)},${scoreY(0)}L${linePath(pts).slice(1)}L${cx(to)},${scoreY(0)}Z` : linePath(pts);
  };
  const hillsOn = hillL > 0.001;
  const hl = smooth(hillL);
  const hr = smooth(hillR);
  const hillAmt = (i: number) => (i < 50 ? hl : hr);

  const needleX = cx(needle);
  const needleDrop = smooth(needleIn);
  const needleScoreY = scoreY(S0 + bias(Math.max(0, Math.min(99, needle))));

  // cards (line 5)
  const ro = smooth(reorder);
  const cardDepth = [lerp(50, 0, ro), lerp(25, 35, ro), lerp(75, 70, ro)];
  const accAt = (d: number) => {
    let i = 0;
    while (i < DEPTHS.length - 2 && DEPTHS[i + 1] < d) i++;
    const u = clamp01((d - DEPTHS[i]) / (DEPTHS[i + 1] - DEPTHS[i]));
    return lerp(ACC[i], ACC[i + 1], u);
  };

  const NUMS = [
    { i: 0, text: '98%', dx: -14, dy: 14, anchor: 'end' as const },
    { i: 2, text: '76%', dx: 18, dy: -10, anchor: 'start' as const },
    { i: 7, text: '31%', dx: 0, dy: -30, anchor: 'middle' as const },
    { i: 14, text: '96%', dx: -18, dy: 8, anchor: 'end' as const },
  ];

  return (
    <g>
      <CastDefs id={ID} />

      {/* the document strip */}
      {stripOp > 0.001 && (
        <g opacity={stripOp}>
          <g transform={`translate(0 ${dy})`}>
          <rect x={X0 - 14} y={STRIP_Y - 8} width={X1 - X0 + 28} height={STRIP_H + 16} rx={12} fill="#0e1522" stroke={TILE_LIT} strokeOpacity={0.5} strokeWidth={1.5} opacity={smooth(stripIn)} />
          {cells}
          {hillsOn && (
            <g opacity={1 - 0.8 * win}>
              <line x1={cx(0)} y1={scoreY(0)} x2={cx(99)} y2={scoreY(0)} stroke={HAND_LIT} strokeOpacity={0.35} strokeWidth={2} />
              <path d={hillPath(0, 49, hl)} fill={HAND} opacity={0.55} />
              <path d={hillPath(50, 99, hr)} fill={HAND} opacity={0.55 * clamp01(hr * 4)} />
              <path d={hillPath(0, 49, hl, false)} fill="none" stroke={HAND_LIT} strokeWidth={3} />
              <path d={hillPath(50, 99, hr, false)} fill="none" stroke={HAND_LIT} strokeWidth={3} opacity={clamp01(hr * 4)} />
            </g>
          )}
          {dots > 0.001 &&
            Array.from({ length: T }, (_, i) => {
              if (i === nd && needleIn > 0.5) return null;
              const v = NOISE[set][i] + bias(i) * hillAmt(i);
              return <circle key={i} cx={cx(i)} cy={scoreY(Math.min(v, 1.95))} r={3.6} fill={DIM} opacity={dots * 0.85} />;
            })}
          {/* the needle */}
          {needleIn > 0.001 && (
            <g>
              <line x1={needleX} y1={lerp(40, STRIP_Y - 4, needleDrop)} x2={needleX} y2={lerp(40, STRIP_Y, needleDrop) + STRIP_H + 4} stroke={SINK_LIT} strokeWidth={5} strokeLinecap="round" opacity={clamp01(needleIn * 3)} />
              <circle cx={needleX} cy={lerp(40, STRIP_Y - 4, needleDrop)} r={7} fill={SINK_LIT} opacity={clamp01(needleIn * 3)} />
              {dots > 0.001 && <circle cx={needleX} cy={needleScoreY} r={7} fill={SINK_LIT} opacity={dots} />}
            </g>
          )}
          {ask > 0.001 && (
            <g opacity={ask}>
              <circle cx={needleX + 54} cy={STRIP_Y - 40} r={26} fill={RIGHT_LIT} />
              <path d={`M${needleX + 41},${STRIP_Y - 40}l9,10l17,-20`} fill="none" stroke="#08301f" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
              <Label x={needleX + 94} y={STRIP_Y - 30} text="found it" size={28} color={RIGHT_LIT} anchor="start" />
            </g>
          )}
          {/* labels */}
          <Label x={1140} y={scoreY(2.05)} text="noisy distractors" size={24} color={DIM} anchor="end" weight={500} opacity={dots * (1 - runTxt)} />
          <Label x={needleX} y={STRIP_Y + STRIP_H + 48} text="the needle" size={26} color={SINK_LIT} opacity={needleTxt} />
          <Label x={640} y={STRIP_Y + STRIP_H + 48} text="a long context window" size={26} color={DIM} weight={500} opacity={smooth(stripIn) * (1 - needleIn)} />

          <Label x={X0} y={STRIP_Y + STRIP_H + 48} text="bump at the start" size={26} color={HAND_PALE} anchor="start" opacity={bumpTxt} />
          <Label x={X1} y={STRIP_Y + STRIP_H + 48} text="bump at the end" size={26} color={HAND_PALE} anchor="end" opacity={bumpTxt * hr} />

          <Label x={needleX} y={STRIP_Y + STRIP_H + 48} text="must beat all 99 others" size={24} color={SINK_LIT} opacity={beatTxt} />
          </g>
          <Label x={640} y={96} text="a promise: put a fact anywhere" size={36} color={SOFT} opacity={promise} />
          <Label x={640} y={96} text="needle test: hide one fact, ask for it back" size={34} color={SOFT} opacity={testTxt} />
          <Label x={640} y={96} text="the book's own example: 100 tokens" size={30} color={HAND_PALE} opacity={toyTxt} />
          <Label x={640} y={60} text="a simulation made for this book: 500 trials at every depth" size={26} color={HAND_PALE} opacity={runTxt} />
          <Label x={640} y={58} text="our toy's numbers, not a real model's" size={30} color={HAND_PALE} opacity={papers} />
          <Label x={640} y={94} text="papers report a U in real models too" size={24} color={DIM} weight={500} opacity={papers * (1 - win)} />
          {win > 0.001 && (
            <g opacity={win}>
              <path d={`M${X0 - 14},${STRIP_Y - 30}v-12H${X1 + 14}v12`} fill="none" stroke={RIGHT_LIT} strokeWidth={3} />
              <Label x={640} y={STRIP_Y - 60} text="inside the window: no wall" size={30} color={RIGHT_LIT} />
            </g>
          )}
          {wall > 0.001 && (
            <g opacity={wall}>
              <rect x={X1 + 24} y={STRIP_Y + STRIP_H + 8 - 120 * smooth(wall)} width={22} height={120 * smooth(wall)} rx={4} fill={`url(#${ID}-red)`} />
              <Label x={X1 + 60} y={STRIP_Y - 92} text="past it: a wall" size={26} color={DANGER_LIT} anchor="end" />
            </g>
          )}
        </g>
      )}

      {/* the plot */}
      {plotOn && (
        <g>
          <line x1={ax(0) - 10} y1={pBot} x2={ax(99) + 10} y2={pBot} stroke={DIM} strokeOpacity={0.5} strokeWidth={2} />
          <text
            x={ax(0) - 44}
            y={(pTop + pBot) / 2}
            fontSize={26}
            fontWeight={600}
            fill={DIM}
            textAnchor="middle"
            transform={`rotate(-90 ${ax(0) - 44} ${(pTop + pBot) / 2})`}
          >
            recall
          </text>
          <Label x={ax(0)} y={pBot + 36} text="start" size={24} color={DIM} weight={500} opacity={bg} />
          <Label x={ax(99)} y={pBot + 36} text="end" size={24} color={DIM} weight={500} opacity={bg} />
          {rot > 0.001 && (
            <path
              d={`M${ax(30)},${ay(0.62)}L${curvePts
                .filter((_, i) => DEPTHS[i] >= 30 && DEPTHS[i] <= 70)
                .map(([x, y]) => `${x},${y}`)
                .join('L')}L${ax(70)},${ay(0.62)}Z`}
              fill={DANGER}
              opacity={0.28 * rot * (1 - aw)}
            />
          )}
          {shown.length > 1 && (
            <>
              <path d={linePath(shown)} fill="none" stroke={HAND} strokeWidth={14} strokeOpacity={0.35} strokeLinecap="round" strokeLinejoin="round" />
              <path d={linePath(shown)} fill="none" stroke={HAND_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
          {DEPTHS.map((d, i) => {
            const v = visited[i];
            if (v <= 0.001) return null;
            return <circle key={d} cx={ax(d)} cy={lerp(STRIP_Y + STRIP_H, ay(ACC[i]), smooth(v))} r={7} fill={HAND_PALE} opacity={clamp01(v * 2)} />;
          })}
          {NUMS.map((n, k) => {
            const op = clamp01(nums - k) * (1 - aw) * (k === 1 || k === 2 ? early : 1);
            if (op <= 0.001) return null;
            const x = ax(DEPTHS[n.i]);
            const y = ay(ACC[n.i]);
            return (
              <g key={n.text} opacity={op}>
                <circle cx={x} cy={y} r={10} fill={SINK_LIT} />
                <Label x={x + n.dx} y={y + n.dy} text={n.text} size={k === 2 ? 64 : 46} color={SINK_LIT} family={mono} weight={700} anchor={n.anchor} />
              </g>
            );
          })}
          <Label x={ax(50)} y={ay(0.31) - 100} text="rots in the middle" size={30} color={DANGER_LIT} opacity={rot * (1 - aw)} />
          <Label x={ax(50)} y={pBot - 14} text="our simulation, not a real model" size={24} color={DIM} weight={500} opacity={clamp01(nums) * (1 - aw)} />
        </g>
      )}

      {/* line 5: retrieved documents, best first */}
      {cards > 0.001 && (
        <g opacity={cards * (1 - aw)}>
          {cardDepth.map((d, k) => {
            const x = ax(d);
            const y = ay(accAt(d)) - 46;
            const best = k === 0;
            return (
              <g key={k} transform={`translate(${x} ${y})`}>
                <rect x={-26} y={-34} width={52} height={66} rx={6} fill={best ? `url(#${ID}-gold)` : '#2a3446'} stroke={best ? SINK_LIT : TILE_LIT} strokeWidth={2} />
                {[0, 1, 2, 3].map((l) => (
                  <line key={l} x1={-16} y1={-20 + l * 12} x2={l === 3 ? 4 : 16} y2={-20 + l * 12} stroke={best ? '#3a2e08' : DIM} strokeWidth={3} strokeLinecap="round" />
                ))}
                {best && <Label x={0} y={-48} text="best" size={24} color={SINK_LIT} />}
              </g>
            );
          })}
        </g>
      )}
      <Label x={640} y={76} text="where a fact sits matters" size={34} color={SOFT} opacity={where} />
      <Label x={ax(18)} y={ay(0.98) - 6} text="one suggested fix: best documents first" size={28} color={SINK_LIT} anchor="start" opacity={fix * (1 - aw)} />

      {/* line 6: the cost */}
      {evals > 0.001 && <Label x={ax(50)} y={pBot + 56} text="see: the durable evals book" size={26} color={DIM} weight={500} opacity={evals} />}
      {coins > 0.001 && (
        <g>
          {Array.from({ length: 10 }, (_, i) => {
            const u = clamp01(coins * 11 - i);
            if (u <= 0.001) return null;
            const y = 440 - i * 20;
            return (
              <g key={i} opacity={u}>
                <ellipse cx={930} cy={y + 10} rx={86} ry={22} fill="#7d6514" />
                <rect x={844} y={y - 6} width={172} height={16} fill="#9a7d1c" />
                <ellipse cx={930} cy={y - 6} rx={86} ry={22} fill={`url(#${ID}-gold)`} />
                <ellipse cx={930} cy={y - 6} rx={60} ry={14} fill="none" stroke={SINK_LIT} strokeOpacity={0.6} strokeWidth={2} />
              </g>
            );
          })}
          <Label x={930} y={lerp(380, 238, smooth(coins))} text="?" size={96} color={SINK_LIT} weight={800} opacity={smooth(coins)} />
          <Label x={930} y={128} text="what does context cost?" size={30} color={SOFT} opacity={clamp01(coins * 2 - 1)} />
        </g>
      )}
      {/* a slow glint along the strip keeps the page alive */}
      <circle cx={X0 + ((time * 60) % (X1 - X0))} cy={STRIP_Y + STRIP_H + 14} r={3} fill={SINK} opacity={0.6 * stripOp * smooth(stripIn)} />
    </g>
  );
}
export const vizScene = () => scene;
