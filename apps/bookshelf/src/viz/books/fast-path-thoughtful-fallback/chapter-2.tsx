// A Fast Path with a Thoughtful Fallback, chapter 2: one long prompt band feeding BIG, and what branching from it would really need
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import { BIG_H, BIG_W, BigModel, C, CheckMark, CrossMark, ExampleTag, FONT, Glow, Label, SmallModel, TaskCard, clamp, lerp, mix, span } from './cast';

const voice = voiceTrack(recording);
const ID = 'fast-path-thoughtful-fallback-2';

// ---------------------------------------------------------------- geometry
const BAND_Y = 330;
const TILE = 36;
const STEP = 42;
const N_TILES = 14;
const BAND_X = 60;
const BAND_END = BAND_X + (N_TILES - 1) * STEP + TILE; // 642
const rand = mulberry32(211);
const GLYPHS = Array.from({ length: N_TILES + 2 }, () => [0.35 + rand() * 0.5, 0.25 + rand() * 0.55]);

const BIG_MAIN = { x: 765, base: 480, s: 1.1 };
const BIG_LANE = { x: 380, base: 432, s: 0.8 };
const SAVED = '#2dd4bf';

const MENU = ['click', 'type', 'scroll', 'go back'];
const KNOBS = ['state', 'scores', 'positions', 'masks', 'batching'];
const KNOB_X = (i: number) => 115 + i * 125;
const KNOB_Y = 178;

const BRANCH_Y = [236, 330, 424];
const BR_X0 = 858;
const BR_X1 = 950;
const INVALID_Y = 122;

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, init = 0) => tl.channel<number>(name, init);
  const go = (c: ChannelRef<number>, v: number, t: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at: t, dur, ease: e });
  const on = voice.on;

  const life = n('life');
  go(life, voice.duration, 0, voice.duration, ease.linear);
  const intro = n('intro');
  go(intro, 1, 0, 0.6, ease.linear);

  const bigPos = tl.channel('bigPos', BIG_MAIN);
  const bigGlow = n('bigGlow');
  const bigHeat = n('bigHeat');
  const bandK = n('bandK', 1); // 1 full width, 0 squeezed into the left lane
  const flow = n('flow');

  // line 0: the menu, a bigger model, size
  const menu = n('menu');
  const menuMove = n('menuMove');
  go(menu, 1, on(0, 'constrained') - 0.1, 0.6, ease.pop);
  go(menuMove, 1, on(0, 'larger') - 0.1, 1.0, ease.move);
  const question = n('question');
  go(question, 1, on(0, 'possibly'), 0.5);
  const small0 = n('small0');
  go(small0, 1, on(0, 'size') - 0.1, 0.6, ease.pop);
  const sizeLabel = n('sizeLabel');
  go(sizeLabel, 1, on(0, 'size'), 0.5);
  const onePart = n('onePart');
  go(onePart, 1, on(0, 'one'), 0.5);
  const l0out = voice.at(1) + 0.1;
  go(small0, 0, l0out, 0.5);
  go(sizeLabel, 0, l0out, 0.5);
  go(onePart, 0, l0out, 0.5);
  go(question, 0, l0out, 0.4);

  // line 1: hosted door, schema, baseline
  const door = n('door');
  go(door, 1, on(1, 'hosted') - 0.1, 0.8, ease.move);
  const doorLabel = n('doorLabel');
  go(doorLabel, 1, on(1, 'hosted') + 0.2, 0.5);
  const schema = n('schema');
  go(schema, 1, on(1, 'schema') - 0.1, 0.7, ease.move);
  const listGlow = n('listGlow');
  go(listGlow, 1, on(1, 'list'), 0.4);
  go(listGlow, 0, on(1, 'useful'), 0.5);
  const dock = n('dock');
  go(dock, 1, on(1, 'that') - 0.1, 0.8, ease.move);
  const baseline = n('baseline');
  go(baseline, 1, on(1, 'useful'), 0.5, ease.pop);
  const dark = n('dark');
  go(dark, 1, on(1, 'without'), 0.8);
  const inside = n('inside');
  go(inside, 1, on(1, 'internals'), 0.5);

  // line 2: branching and what it needs
  const l1out = voice.at(2);
  go(door, 0, l1out, 0.8, ease.move);
  go(dark, 0, l1out, 0.6);
  [doorLabel, schema, baseline, inside, menu].forEach((c) => go(c, 0, l1out, 0.5));
  const branch = n('branch');
  go(branch, 1, on(2, 'trying'), 1.1, ease.draw);
  const saved = n('saved');
  go(saved, 1, on(2, 'shared') - 0.1, 0.6);
  const knobs = KNOBS.map((w, i) => {
    const c = n(`knob${i}`);
    const word = ['reusable', 'scores', 'positions', 'masks', 'correct'][i];
    go(c, 1, on(2, word), 0.45, ease.pop);
    return c;
  });
  const positions = n('positions');
  go(positions, 1, on(2, 'positions'), 0.9, ease.linear);
  const mask = n('mask');
  go(mask, 1, on(2, 'masks'), 0.7, ease.move);
  const batch = n('batch');
  go(batch, 1, on(2, 'batching'), 0.6);

  // line 3: runtime; two machines
  const runtime = n('runtime');
  go(runtime, 1, on(3, 'depend'), 0.5);
  const l3swap = on(3, 'several') - 0.4;
  [runtime, positions, mask, batch, branch, ...knobs].forEach((c) => go(c, 0, l3swap, 0.5));
  const split = n('split');
  go(split, 1, on(3, 'several') - 0.2, 1.0, ease.move);
  const machineLabels = n('machineLabels');
  go(machineLabels, 1, on(3, 'several') + 0.4, 0.5);
  const reqs = n('reqs');
  go(reqs, 4, on(3, 'simultaneous'), 1.6, ease.linear);
  const noReuse = n('noReuse');
  go(noReuse, 1, on(3, 'not'), 0.5, ease.pop);
  const overflow = n('overflow');
  go(overflow, 1, on(3, 'requests'), 0.6, ease.draw);
  const cached = n('cached');
  go(cached, 1, on(3, 'shared'), 0.5);
  const l3out = voice.at(4);
  go(split, 0, l3out, 1.0, ease.move);
  [machineLabels, noReuse, overflow, cached, saved].forEach((c) => go(c, 0, l3out, 0.4));
  go(reqs, 5, l3out, 0.4);

  // line 4: large-model computation; a shorter answer
  go(bigHeat, 1, on(4, 'performs'), 0.8);
  go(bigGlow, 1, on(4, 'performs'), 0.8);
  go(flow, 40, on(4, 'necessary'), voice.end(4) - on(4, 'necessary') + 1.2, ease.linear);
  const prefill = n('prefill');
  go(prefill, 1, on(4, 'large') - 0.1, 0.8, ease.draw);
  const answer = n('answer', 0);
  go(answer, 7, on(4, 'large') + 0.3, 1.4, ease.linear);
  go(answer, 1, on(4, 'shorter'), 0.8, ease.move);
  const sketch4 = n('sketch4');
  go(sketch4, 1, on(4, 'large'), 0.4);
  const l4out = voice.at(5) + 0.1;
  [prefill, sketch4].forEach((c) => go(c, 0, l4out, 0.5));
  go(answer, 0, l4out, 0.5, ease.move);
  go(bigHeat, 0, l4out, 0.6);
  go(bigGlow, 0, l4out, 0.6);

  // line 5: two experiments
  const lanes = n('lanes');
  go(lanes, 1, on(5, 'two') - 0.1, 0.9, ease.move);
  tl.tween(bigPos, BIG_LANE, { at: on(5, 'two') - 0.1, dur: 1.1, ease: ease.move });
  go(bandK, 0, on(5, 'two') - 0.1, 1.1, ease.move);
  const exp1 = n('exp1');
  go(exp1, 1, on(5, 'improve'), 0.5);
  go(door, 1, on(5, 'ask'), 0.7, ease.move);
  const exp2 = n('exp2');
  go(exp2, 1, on(5, 'teach'), 0.5);
  const small = n('small');
  go(small, 1, on(5, 'teach') - 0.1, 0.6, ease.pop);
  const narrow = n('narrow');
  go(narrow, 1, on(5, 'smaller'), 0.6, ease.pop);
  go(narrow, 2, on(5, 'narrower'), 0.7, ease.move);
  go(narrow, 3, voice.at(6) + 0.6, 0.5);

  // line 6: teacher and student
  const teach = n('teach');
  go(teach, 1, on(6, 'capture'), 2.0, ease.linear);
  const bars = n('bars');
  go(bars, 1, on(6, 'useful'), 1.0, ease.move);
  const student = n('student');
  go(student, 1, on(6, 'model'), 0.5);
  const ceiling = n('ceiling');
  go(ceiling, 1, on(6, 'without'), 0.6);
  const works = n('works');
  go(works, 1, on(6, 'works'), 0.4, ease.pop);
  const fails = n('fails');
  go(fails, 1, on(6, 'fails'), 0.4, ease.pop);
  const l6out = voice.at(7) + 0.4;
  [bars, student, ceiling, works, fails].forEach((c) => go(c, 0, l6out, 0.5));

  // line 7: no-go is a result; both paths move on
  const branch7 = n('branch7');
  go(branch7, 1, on(7, 'cannot'), 0.9, ease.draw);
  const nogo = n('nogo');
  go(nogo, 1, on(7, 'branching') - 0.05, 0.4, ease.pop);
  const useful = n('useful');
  go(useful, 1, on(7, 'useful'), 0.5);
  const fwd1 = n('fwd1');
  go(fwd1, 1, on(7, 'hosted'), 0.7, ease.draw);
  const fwd2 = n('fwd2');
  go(fwd2, 1, on(7, 'small'), 0.7, ease.draw);
  const march = n('march');
  go(march, 1, on(7, 'move'), voice.duration - on(7, 'move') - 0.9, ease.move);

  return {
    tl, life, intro, bigPos, bigGlow, bigHeat, bandK, flow,
    menu, menuMove, question, small0, sizeLabel, onePart,
    door, doorLabel, schema, listGlow, dock, baseline, dark, inside,
    branch, saved, knobs, positions, mask, batch,
    runtime, split, machineLabels, reqs, noReuse, overflow, cached,
    prefill, answer, sketch4,
    lanes, exp1, exp2, small, narrow,
    teach, bars, student, ceiling, works, fails,
    branch7, nogo, useful, fwd1, fwd2, march,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces
function Tile({ x, y, k, i, saved = 0, o = 1, s = 1 }: { x: number; y: number; k: number; i: number; saved?: number; o?: number; s?: number }) {
  if (o <= 0.004) return null;
  const g = GLYPHS[i % GLYPHS.length];
  const w = TILE * s;
  const h = 54 * s;
  return (
    <g opacity={o}>
      <rect x={x} y={y - h / 2 + 5} width={w} height={h} rx={8 * s} fill="#0b1220" opacity={0.6} />
      <rect x={x} y={y - h / 2} width={w} height={h} rx={8 * s} fill={mix('#64748b', '#0f766e', saved)} />
      <rect x={x} y={y - h / 2} width={w} height={6 * s} rx={3 * s} fill="#fff" opacity={0.22 + 0.2 * k} />
      <rect x={x + 7 * s} y={y - 8 * s} width={(w - 14 * s) * g[0]} height={5 * s} rx={2.5 * s} fill="#e2e8f0" opacity={0.85} />
      <rect x={x + 7 * s} y={y + 5 * s} width={(w - 14 * s) * g[1]} height={5 * s} rx={2.5 * s} fill="#e2e8f0" opacity={0.6} />
    </g>
  );
}

function Knob({ x, y, u, label, pulse }: { x: number; y: number; u: number; label: string; pulse: number }) {
  if (u <= 0.004) return null;
  const a = -2.2 + 1.4 * u + 0.25 * pulse;
  return (
    <g opacity={clamp(u * 2)}>
      <g transform={`translate(${x},${y}) scale(${0.5 + 0.5 * u})`}>
        <circle r={33} fill="#1e1b4b" stroke={C.bigMid} strokeWidth={4} />
        <circle r={24} fill={C.big} />
        <circle r={24} fill="#fff" opacity={0.12} />
        <line x1={0} y1={0} x2={20 * Math.cos(a)} y2={20 * Math.sin(a)} stroke="#e0e7ff" strokeWidth={6} strokeLinecap="round" />
      </g>
      <Label x={x} y={y + 66} size={26} color={C.bigHi}>
        {label}
      </Label>
    </g>
  );
}

function Pill({ x, y, text, s = 1, o = 1, glow = 0 }: { x: number; y: number; text: string; s?: number; o?: number; glow?: number }) {
  if (o <= 0.004 || s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={Math.min(1, o)}>
      <rect x={-82} y={-25} width={164} height={50} rx={25} fill={mix('#3f0a17', '#7f1d3a', glow)} stroke={C.small} strokeWidth={4} />
      <text y={9} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill={C.smallHi}>
        {text}
      </text>
    </g>
  );
}

// menu: where its four pills sit, from the left (line 0) to beside BIG
const MENU_A = MENU.map((_, i) => ({ x: 170 + (i % 2) * 180, y: 166 + Math.floor(i / 2) * 62 }));
const MENU_B = MENU.map((_, i) => ({ x: 400 + (i % 2) * 180, y: 166 + Math.floor(i / 2) * 62 }));

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const intro = g(scene.intro);
  const bp = g(scene.bigPos);
  const bandK = g(scene.bandK);
  const flow = g(scene.flow);
  const split = g(scene.split);
  const lanes = g(scene.lanes);
  const door = g(scene.door);
  const dark = g(scene.dark);
  const saved = g(scene.saved);

  // BIG's face geometry
  const faceW = BIG_W * bp.s;
  const faceH = BIG_H * bp.s;
  const faceX = bp.x - faceW / 2;
  const faceTop = bp.base - faceH;
  const splitNow = s.get(scene.split);
  const feedTo = lerp(bp.x, 800, splitNow) - (BIG_W * lerp(bp.s, 0.85, splitNow)) / 2 - 8;

  // the band: full width, or squeezed into the left lane
  const bk = lerp(0.36, 1, bandK);
  const bandT = `translate(${BAND_X},${BAND_Y}) scale(${bk}) translate(${-BAND_X},${-BAND_Y})`;
  const off = (flow % 1) * STEP;
  const shimmer = (life * 0.35) % 1.4;

  // machines A and B
  const ax = lerp(bp.x, 800, split);
  const bx = lerp(bp.x, 1085, split);
  const ms = lerp(bp.s, 0.85, split);

  const menu = g(scene.menu);
  const menuMove = g(scene.menuMove);
  const schema = g(scene.schema);
  const dock = g(scene.dock);
  const branch = g(scene.branch);
  const mask = g(scene.mask);
  const batch = g(scene.batch);
  const answer = g(scene.answer);
  const prefill = g(scene.prefill);

  return (
    <g>
      {/* lane divider */}
      {lanes > 0.004 && (
        <g opacity={lanes}>
          <rect x={638} y={360 - 280 * lanes} width={4} height={560 * lanes} rx={2} fill="#94a3b8" opacity={0.5} />
        </g>
      )}

      {/* ---------------- the band */}
      <g transform={bandT} opacity={intro}>
        {saved > 0.01 && (
          <g opacity={saved}>
            <rect x={BAND_X - 14} y={BAND_Y - 44} width={BAND_END - BAND_X + 28} height={88} rx={16} fill={SAVED} opacity={0.12} />
            <rect x={BAND_X - 14} y={BAND_Y - 44} width={BAND_END - BAND_X + 28} height={88} rx={16} fill="none" stroke={SAVED} strokeWidth={4} />
          </g>
        )}
        {Array.from({ length: N_TILES + 1 }, (_, i) => {
          const x = BAND_X + (i - 1) * STEP + off;
          if (x < BAND_X - STEP) return null;
          const enter = clamp(intro * (N_TILES + 4) - i);
          const fadeIn = clamp((x - (BAND_X - STEP)) / STEP);
          const fadeOut = 1 - clamp((x - (BAND_END - TILE)) / STEP);
          const o = (i === 0 ? fadeIn : 1) * fadeOut * enter;
          const k = Math.max(0, 1 - Math.abs((x - BAND_X) / (BAND_END - BAND_X) - shimmer + 0.2) / 0.12);
          return <Tile key={i} x={x} y={BAND_Y} i={i + Math.floor(flow)} k={k} saved={saved} o={i === 0 && off < 0.5 ? 0 : o} />;
        })}
        {/* positions under the tiles */}
        {g(scene.positions) > 0.004 &&
          [0, 1, 2, -1, N_TILES - 1].map((i, j) => {
            const u = clamp(g(scene.positions) * 6 - j);
            if (u <= 0) return null;
            const x = i < 0 ? BAND_X + 7.5 * STEP : BAND_X + i * STEP + TILE / 2;
            return (
              <text key={j} x={x} y={BAND_Y + 62} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={24} fill={C.bigHi} opacity={u}>
                {i < 0 ? '…' : i + 1}
              </text>
            );
          })}
      </g>
      {/* feed into BIG */}
      <path d={`M${BAND_X + (BAND_END - BAND_X) * bk + 8},${BAND_Y} H${feedTo}`} stroke="#94a3b8" strokeWidth={6} strokeLinecap="round" strokeDasharray="4 10" strokeDashoffset={-life * 30} opacity={0.6 * intro} />
      <Label x={BAND_X} y={BAND_Y + 104} anchor="start" color={SAVED} o={saved * (1 - split)}>
        shared prompt: computed once
      </Label>
      <Label x={BAND_X} y={BAND_Y + 72} anchor="start" size={28} color="#cbd5e1" o={intro * (1 - saved) * (1 - g(scene.prefill)) * (1 - g(scene.positions)) * clamp(bandK * 3 - 2)}>
        the prompt
      </Label>

      {/* ---------------- BIG, or machines A and B */}
      <BigModel id={ID} x={ax} base={bp.base} s={ms} o={intro} glow={g(scene.bigGlow)} heat={g(scene.bigHeat)} life={life} />
      {split > 0.01 && <BigModel id={`${ID}-b`} x={bx} base={bp.base} s={ms} o={split} life={life + 3} />}

      {/* hosted door over BIG's face */}
      {door > 0.004 && (
        <g>
          <defs>
            <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e2e8f0" stopOpacity={0.55} />
              <stop offset="0.5" stopColor="#94a3b8" stopOpacity={0.35} />
              <stop offset="1" stopColor="#cbd5e1" stopOpacity={0.5} />
            </linearGradient>
          </defs>
          <rect x={faceX - 8} y={faceTop + 90 * bp.s} width={faceW + 16} height={(faceH - 90 * bp.s) * door} rx={8} fill={mix('#334155', '#020617', dark)} opacity={0.75} />
          <rect x={faceX - 8} y={faceTop + 90 * bp.s} width={faceW + 16} height={(faceH - 90 * bp.s) * door} rx={8} fill={`url(#${ID}-glass)`} opacity={1 - 0.6 * dark} stroke="#e2e8f0" strokeWidth={4} />
          {door > 0.9 && (
            <g opacity={(door - 0.9) * 10}>
              <path d={`M${faceX + 14},${faceTop + 130 * bp.s} l${faceW * 0.45},${-30}`} stroke="#fff" strokeWidth={6} opacity={0.35} strokeLinecap="round" />
              <path d={`M${faceX + 14},${faceTop + 160 * bp.s} l${faceW * 0.3},${-20}`} stroke="#fff" strokeWidth={4} opacity={0.25} strokeLinecap="round" />
              <rect x={faceX - 12} y={BAND_Y - 20} width={12} height={40} rx={4} fill="#0f172a" stroke="#e2e8f0" strokeWidth={3} />
            </g>
          )}
        </g>
      )}
      <Label x={bp.x} y={faceTop + 150 * bp.s} color="#f8fafc" o={g(scene.doorLabel)}>
        hosted
      </Label>
      <Label x={bp.x} y={faceTop + 150 * bp.s + 32} color="#f8fafc" o={g(scene.doorLabel)}>
        interface
      </Label>
      <Label x={bp.x} y={faceTop + 262 * bp.s} size={26} color="#e2e8f0" o={g(scene.inside)}>
        inside:
      </Label>
      <Label x={bp.x} y={faceTop + 262 * bp.s + 30} size={26} color="#e2e8f0" o={g(scene.inside)}>
        not visible
      </Label>
      {(() => {
        const b = g(scene.baseline);
        if (b <= 0.004) return null;
        const y = faceTop + 160 * bp.s;
        return (
          <g opacity={clamp(b)} transform={`translate(${bp.x + faceW / 2 + 16},${y}) scale(${0.6 + 0.4 * b})`}>
            <rect x={0} y={-62} width={260} height={98} rx={14} fill={C.ok} />
            <text x={130} y={-24} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill="#052e1c">
              baseline
            </text>
            <text x={130} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={22} fill="#052e1c">
              a starting point to beat
            </text>
          </g>
        );
      })()}

      {/* ---------------- line 0: the menu, the question, size */}
      {menu > 0.004 && (
        <g>
          {MENU.map((m, i) => {
            const a = MENU_A[i];
            const b = MENU_B[i];
            const u = ease.move(clamp(menuMove * 1.3 - i * 0.1));
            const x = lerp(a.x, b.x, u);
            const y = lerp(a.y, b.y, u);
            const toSchema = clamp(schema * 1.4);
            return <Pill key={m} x={x} y={y} text={m} s={0.6 + 0.4 * menu} o={menu * (1 - toSchema)} glow={g(scene.listGlow)} />;
          })}
          <Label x={lerp(260, 490, ease.move(menuMove))} y={98} size={26} color={C.smallHi} o={menu * (1 - clamp(schema * 2))}>
            constrained = only these answers
          </Label>
          <ExampleTag x={lerp(260, 490, ease.move(menuMove))} y={276} anchor="middle" text="an example menu" o={menu * (1 - clamp(schema * 2))} />
        </g>
      )}
      <Label x={490} y={60} size={30} weight={800} color={C.unsure} o={g(scene.question)}>
        same menu, bigger model?
      </Label>
      {(() => {
        const u = g(scene.small0);
        if (u <= 0.004) return null;
        const sx = 980;
        const sTop = 480 - 110;
        return (
          <g>
            <SmallModel id={ID} x={sx} y={480 - 55} s={0.7 + 0.3 * u} o={clamp(u * 2)} dialO={1} dial={0.8} />
            <g opacity={g(scene.sizeLabel)}>
              <path d={`M${faceX + faceW + 20},${faceTop} H${sx + 110}`} stroke="#cbd5e1" strokeWidth={3} strokeDasharray="6 6" />
              <path d={`M${sx + 40},${sTop} H${sx + 110}`} stroke="#cbd5e1" strokeWidth={3} strokeDasharray="6 6" />
              <path d={`M${sx + 100},${faceTop + 8} V${sTop - 8}`} stroke="#e2e8f0" strokeWidth={6} />
              <path d={`M${sx + 88},${faceTop + 22} L${sx + 100},${faceTop + 6} L${sx + 112},${faceTop + 22}`} fill="none" stroke="#e2e8f0" strokeWidth={6} strokeLinejoin="round" />
              <path d={`M${sx + 88},${sTop - 22} L${sx + 100},${sTop - 6} L${sx + 112},${sTop - 22}`} fill="none" stroke="#e2e8f0" strokeWidth={6} strokeLinejoin="round" />
            </g>
            <Label x={sx + 80} y={250} anchor="end" size={34} weight={800} o={g(scene.sizeLabel)}>
              size
            </Label>
            <Label x={sx + 80} y={290} anchor="end" size={28} color={C.unsure} o={g(scene.onePart)}>
              = one part
            </Label>
          </g>
        );
      })()}

      {/* ---------------- line 1: the schema card */}
      {schema > 0.004 && (
        <g opacity={clamp(schema * 2)} transform={`translate(${lerp(470, faceX - 170, ease.move(dock))},${lerp(196, 205, dock)}) scale(${lerp(0.7, 1, schema) * lerp(1, 0.82, dock)})`}>
          <rect x={-170} y={-92} width={340} height={184} rx={16} fill="#f8fafc" />
          <text x={-146} y={-50} fontFamily="ui-monospace, Menlo, monospace" fontWeight={700} fontSize={24} fill="#334155">
            {'{ action:'}
          </text>
          {MENU.map((m, i) => (
            <g key={m}>
              <rect x={-130 + (i % 2) * 140} y={-30 + Math.floor(i / 2) * 50} width={128} height={40} rx={20} fill={mix('#fecdd3', C.small, g(scene.listGlow))} />
              <text x={-66 + (i % 2) * 140} y={-3 + Math.floor(i / 2) * 50} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={23} fill={C.smallInk}>
                {m}
              </text>
            </g>
          ))}
          <text x={146} y={80} textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontWeight={700} fontSize={24} fill="#334155">
            {'}'}
          </text>
        </g>
      )}
      <Label x={lerp(470, faceX - 170, ease.move(dock))} y={lerp(88, 112, dock)} size={26} color="#e2e8f0" o={schema}>
        schema = the shape an answer must fit
      </Label>
      <ExampleTag x={lerp(470, faceX - 170, ease.move(dock)) + lerp(170, 140, dock) + 10} y={lerp(104, 130, dock)} anchor="end" o={schema} />

      {/* ---------------- line 2: branches */}
      {branch > 0.004 && (
        <g>
          {BRANCH_Y.map((y, i) => {
            const u = clamp(branch * 1.4 - i * 0.2);
            if (u <= 0) return null;
            const d = `M${BR_X0},${BAND_Y} C${BR_X0 + 60},${BAND_Y} ${BR_X1 - 70},${y} ${BR_X1},${y}`;
            return (
              <g key={i}>
                <path d={d} fill="none" stroke={C.bigHi} strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray={`${u} 1`} />
                {[0, 1, 2].map((j) => (
                  <Tile key={j} x={BR_X1 + 8 + j * STEP} y={y} i={i * 3 + j + 3} k={0} o={clamp(u * 4 - 3 + 0) * clamp(u * 3 - j * 0.5)} s={0.85} />
                ))}
              </g>
            );
          })}
          {batch > 0.004 && (
            <g opacity={batch}>
              <path d={`M${1092},${BRANCH_Y[0] - 30} h14 V${BRANCH_Y[2] + 30} h-14`} fill="none" stroke="#e2e8f0" strokeWidth={5} strokeLinejoin="round" />
              <Label x={1030} y={194} size={26} color="#e2e8f0">
                side by side
              </Label>
            </g>
          )}
          {mask > 0.004 && (
            <g opacity={clamp(mask * 2)}>
              <path d={`M${BR_X0},${BAND_Y} C${BR_X0 + 50},${BAND_Y} ${BR_X1 - 70},${INVALID_Y} ${BR_X1},${INVALID_Y}`} fill="none" stroke={C.bad} strokeWidth={6} strokeDasharray="10 9" pathLength={1} opacity={0.9} />
              <CrossMark x={BR_X1 + 26} y={INVALID_Y} s={0.8} />
              <Label x={BR_X1 + 64} y={INVALID_Y + 10} anchor="start" color={C.bad} o={span(mask, 0.4, 1)}>
                invalid → 0
              </Label>
            </g>
          )}
        </g>
      )}
      {scene.knobs.map((c, i) => (
        <Knob key={i} x={KNOB_X(i)} y={KNOB_Y} u={g(c)} label={KNOBS[i]} pulse={g(scene.runtime) * Math.sin(life * 4 + i)} />
      ))}
      <Label x={365} y={112} size={30} weight={700} color={C.unsure} o={g(scene.runtime)}>
        depends on the real runtime
      </Label>

      {/* ---------------- line 3: two machines */}
      {split > 0.004 && (
        <g>
          <Label x={ax} y={bp.base - BIG_H * ms - 30} color={SAVED} o={g(scene.machineLabels)}>
            A: saved prompt
          </Label>
          <Label x={bx} y={bp.base - BIG_H * ms - 30} color="#cbd5e1" o={g(scene.machineLabels)}>
            B: nothing saved
          </Label>
          {/* the saved prompt sits in A */}
          <rect x={ax - 50} y={bp.base - BIG_H * ms + 100} width={100} height={34} rx={8} fill={SAVED} opacity={split * 0.9} />
          <rect x={bx - 50} y={bp.base - BIG_H * ms + 100} width={100} height={34} rx={8} fill="none" stroke="#94a3b8" strokeWidth={3} strokeDasharray="6 6" opacity={split} />
          {/* overflow from A to B */}
          {g(scene.overflow) > 0.004 && (
            <g opacity={g(scene.overflow)}>
              <path d={`M${ax + 70},${bp.base - 60} Q${(ax + bx) / 2},${bp.base - 10} ${bx - 78},${bp.base - 60}`} fill="none" stroke={C.unsure} strokeWidth={6} pathLength={1} strokeDasharray={`${g(scene.overflow)} 1`} />
              <path d={`M${bx - 96},${bp.base - 72} L${bx - 76},${bp.base - 60} L${bx - 96},${bp.base - 46}`} fill="none" stroke={C.unsure} strokeWidth={6} strokeLinejoin="round" opacity={span(g(scene.overflow), 0.8, 1)} />
              <Label x={(ax + bx) / 2} y={bp.base + 8} size={26} color={C.unsure}>
                busy → can overflow
              </Label>
            </g>
          )}
          {/* requests */}
          {[0, 1, 2, 3].map((i) => {
            const u = clamp(g(scene.reqs) - i);
            if (u <= 0) return null;
            const toA = i % 2 === 0;
            const tx = toA ? ax : bx;
            const ty = bp.base - BIG_H * ms + 117;
            const sx = -40;
            const sy = 130 + i * 30;
            const e = ease.move(clamp(u * 1.6));
            const x = lerp(sx, tx - 34, e);
            const y = lerp(sy, ty, e) - 70 * Math.sin(Math.PI * e);
            const landed = clamp(u * 1.6 - 1);
            const absorbed = clamp(u * 1.6 - 1.2);
            const gone = clamp(g(scene.reqs) - 4);
            const my = ty - 22 + (i >= 2 ? 46 : 0);
            return (
              <g key={i} opacity={1 - gone}>
                <g opacity={1 - absorbed}>
                  {[0, 1, 2].map((j) => (
                    <rect key={j} x={x + j * 24} y={y - 14} width={20} height={28} rx={5} fill={j === 0 ? SAVED : '#cbd5e1'} />
                  ))}
                </g>
                {toA ? <CheckMark x={tx + 84} y={my} s={0.8 * landed} o={landed} /> : <CrossMark x={tx + 84} y={my} s={0.7 * landed} o={landed} />}
              </g>
            );
          })}
          <Label x={bx} y={bp.base - BIG_H * ms + 200} size={28} weight={800} color={C.bad} o={g(scene.noReuse)}>
            no reuse
          </Label>
          <Label x={ax - 84} y={bp.base - BIG_H * ms + 200} anchor="end" size={28} weight={700} color={SAVED} o={g(scene.cached)}>
            check:
          </Label>
          <Label x={ax - 84} y={bp.base - BIG_H * ms + 234} anchor="end" size={28} weight={700} color={SAVED} o={g(scene.cached)}>
            cached tokens
          </Label>
        </g>
      )}

      {/* ---------------- line 4: reading the prompt, writing the answer */}
      {prefill > 0.004 && (
        <g>
          <rect x={BAND_X} y={226} width={(BAND_END - BAND_X) * prefill} height={26} rx={8} fill={C.bigMid} opacity={0.9 + 0.1 * Math.sin(life * 6)} />
          <Label x={BAND_X} y={210} anchor="start" color={C.bigHi} o={span(prefill, 0.3, 1)}>
            reading the prompt
          </Label>
        </g>
      )}
      {answer > 0.004 && (
        <g>
          {Array.from({ length: 7 }, (_, i) => {
            const u = clamp(answer - i);
            if (u <= 0) return null;
            const x = 880 + i * STEP;
            return (
              <g key={i}>
                <Tile x={x} y={BAND_Y} i={i + 7} k={0} o={u} saved={0} />
                <rect x={x} y={226} width={TILE} height={26} rx={6} fill={C.small} opacity={u} />
              </g>
            );
          })}
          <Label x={880} y={210} anchor="start" color={C.smallHi} o={clamp(answer)}>
            writing the answer
          </Label>
        </g>
      )}
      <ExampleTag x={BAND_X} y={440} text="a sketch, not measured" o={g(scene.sketch4)} />

      {/* ---------------- line 5: two lanes */}
      <Label x={320} y={92} size={30} weight={800} color={C.bigHi} o={g(scene.exp1)}>
        Experiment 1
      </Label>
      <Label x={320} y={128} o={g(scene.exp1)}>
        ask BIG better
      </Label>
      <Label x={960} y={92} size={30} weight={800} color={C.smallHi} o={g(scene.exp2)}>
        Experiment 2
      </Label>
      <Label x={960} y={128} o={g(scene.exp2)}>
        teach SMALL a narrower job
      </Label>
      {(() => {
        const u = g(scene.small);
        if (u <= 0.004) return null;
        return <SmallModel id={ID} x={810} y={356} s={0.7 + 0.3 * u} o={clamp(u * 2)} dial={0.8} />;
      })()}
      {(() => {
        const nw = g(scene.narrow);
        if (nw <= 0.004 || nw >= 2.99) return null;
        const out = clamp(nw - 2);
        return (
          <g opacity={1 - out}>
            {MENU.map((m, i) => {
              const u = clamp(nw * 1.5 - i * 0.15);
              const keep = i < 2;
              const narrowU = clamp(nw - 1);
              const o = keep ? u : u * (1 - narrowU);
              const y = 220 + i * 62 + (keep ? 0 : 20 * narrowU);
              return <Pill key={m} x={1080} y={keep ? y + 62 * narrowU : y} text={m} s={0.85} o={o} />;
            })}
            <ExampleTag x={1080} y={196} anchor="middle" text="an example" o={clamp(nw)} />
          </g>
        );
      })()}

      {/* ---------------- line 6: teacher and student */}
      {(() => {
        const t = g(scene.teach);
        if (t <= 0 || t >= 1) return null;
        return [0, 1, 2].map((i) => {
          const u = clamp(t * 1.6 - i * 0.3);
          if (u <= 0 || u >= 1) return null;
          const e = ease.move(u);
          const x = lerp(bp.x + 70, 790, e);
          const y = lerp(250, 340, e) - 130 * Math.sin(Math.PI * e);
          return <TaskCard key={i} x={x} y={y} s={0.6} o={Math.min(1, u * 6, (1 - u) * 6)} ok={1} />;
        });
      })()}
      {(() => {
        const b = g(scene.bars);
        if (b <= 0.004) return null;
        const W = 300;
        const x0 = 920;
        return (
          <g opacity={clamp(b * 2)}>
            <Label x={x0} y={210} anchor="start" size={28} color={C.bigHi}>
              teacher
            </Label>
            <rect x={x0} y={224} width={W * b} height={34} rx={8} fill={C.big} />
            <Label x={x0} y={300} anchor="start" size={28} color={C.smallHi} o={g(scene.student)}>
              student
            </Label>
            <rect x={x0} y={314} width={W * 0.66 * b} height={34} rx={8} fill={C.small} />
            <rect x={x0 + W * 0.66} y={314} width={W * 0.34} height={34} rx={8} fill="none" stroke={C.smallHi} strokeWidth={3} strokeDasharray="7 6" opacity={g(scene.ceiling)} />
            <ExampleTag x={x0} y={384} text="a sketch, not measured" o={clamp(b * 2)} />
          </g>
        );
      })()}
      <CheckMark x={940} y={446} s={g(scene.works)} o={g(scene.works)} />
      <Label x={970} y={456} anchor="start" size={28} color={C.ok} o={g(scene.works)}>
        works
      </Label>
      <CrossMark x={1090} y={446} s={0.8 * g(scene.fails)} o={g(scene.fails)} />
      <Label x={1120} y={456} anchor="start" size={28} color={C.bad} o={g(scene.fails)}>
        fails
      </Label>

      {/* ---------------- line 7: no-go; both paths move on */}
      {(() => {
        const b = g(scene.branch7);
        if (b <= 0.004) return null;
        const x0 = bp.x + (BIG_W * bp.s) / 2 + 8;
        return (
          <g>
            {[250, 330, 410].map((y, i) => {
              const u = clamp(b * 1.4 - i * 0.2);
              return <path key={i} d={`M${x0},${BAND_Y} C${x0 + 40},${BAND_Y} ${x0 + 60},${y} ${x0 + 110},${y}`} fill="none" stroke={C.bigHi} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${u} 1`} opacity={1 - 0.5 * g(scene.nogo)} />;
            })}
          </g>
        );
      })()}
      {(() => {
        const u = g(scene.nogo);
        if (u <= 0.004) return null;
        const x = bp.x + (BIG_W * bp.s) / 2 + 96;
        return (
          <g transform={`translate(${x},${BAND_Y}) rotate(-12) scale(${1.6 - 0.6 * u})`} opacity={clamp(u * 1.5)}>
            <rect x={-82} y={-34} width={164} height={68} rx={12} fill="#1c1206" fillOpacity={0.8} stroke={C.unsure} strokeWidth={6} />
            <text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill={C.unsure}>
              NO-GO
            </text>
          </g>
        );
      })()}
      <Label x={bp.x + (BIG_W * bp.s) / 2 + 96} y={BAND_Y + 70} size={26} color={C.unsure} o={g(scene.useful)}>
        a useful result
      </Label>
      <Forward x0={80} x1={600} y={486} p={g(scene.fwd1)} march={g(scene.march)} label="hosted baseline" life={life} />
      <Forward x0={700} x1={1200} y={486} p={g(scene.fwd2)} march={g(scene.march)} label="small-policy path" life={life} />
    </g>
  );
}

function Forward({ x0, x1, y, p, march, label, life }: { x0: number; x1: number; y: number; p: number; march: number; label: string; life: number }) {
  if (p <= 0.004) return null;
  const len = (x1 - x0) * p;
  const shift = march * 60;
  return (
    <g>
      <Glow x={x0 + len} y={y} r={60} color={C.ok} o={p} />
      <rect x={x0} y={y - 9} width={Math.max(0, len - 20)} height={18} rx={9} fill={C.ok} />
      {Array.from({ length: 6 }, (_, i) => {
        const cx = x0 + ((i * 90 + shift + life * 20) % (x1 - x0 - 60));
        if (cx > x0 + len - 50) return null;
        return <path key={i} d={`M${cx},${y - 7} l9,7 l-9,7`} fill="none" stroke="#052e1c" strokeWidth={4} strokeLinejoin="round" />;
      })}
      <path d={`M${x0 + len - 26},${y - 24} L${x0 + len + 4},${y} L${x0 + len - 26},${y + 24} Z`} fill={C.ok} />
      <Label x={(x0 + x1) / 2} y={y - 26} size={28} weight={700} color={C.ok} o={span(p, 0.3, 1)}>
        {label}
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
