// The Missing Layer, chapter 4: under a strip of three locks, four benchmarks are drawn as paired bars (no skills,
// with skills), each on its own scale; one row opens into its twenty tasks; the locks come down onto the agent.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { AgentBlock, C, Check, FONT, Glow, KPlate, Label, Padlock, Pin, RunDot, clamp, lerp, mix, smooth, stag } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'repo-to-skill-4';

// ── the four benchmarks (Tables 1 to 4) ──
const ROWS = [
  { name: 'MLE-bench', l2: 'Any Medal %', l3: '', max: 100, a: 31.11, b: 72.89, av: '31.11', bv: '72.89', gain: '+134.3%' },
  { name: 'PaperBench', l2: 'replication score', l3: '', max: 100, a: 29.45, b: 39.59, av: '29.45', bv: '39.59', gain: '+34.4%' },
  { name: 'FrontierCS', l2: '', l3: '188 tasks', max: 100, a: 70.63, b: 77.14, av: '70.63', bv: '77.14', gain: '+9.22%' },
  { name: 'PassNet', l2: 'scale 0 to 2', l3: '', max: 2, a: 1.343, b: 1.5313, av: '1.343', bv: '1.5313', gain: '+14.0%' },
];
const ROW_Y = [178, 273, 368, 463];
const BAR_X = 340;
const BAR_W = 520;
const BAR_H = 27;
const BADGE_X = 1030;
const RIGHT_X = 1100;
// the lock strip
const LOCKS = [
  { x: 190, text: 'GPT-5.5' },
  { x: 500, text: 'Codex harness' },
  { x: 860, text: 'Execution budget' },
];
// the twenty PaperBench tasks: which way each one moved (Section 5.3: 18 up, 2 down; direction only)
const TASK_X = (i: number) => 232 + i * 44;
const DOWN = [6, 14];
const BASE_Y = 300;
// the route of the method
const NODES = ['anchor', 'evidence', 'graph', 'verified', 'one branch', 'execute'];
const NODE_X = (i: number) => 150 + i * 192;
const NODE_Y = 280;
// the last frame: the agent with K, and the route K lights
const A = { x: 70, y: 175, w: 560, h: 230 };
const K = { x: A.x + A.w + 10, y: A.y, w: A.h * 0.92, h: A.h };
const CHECK = { x: 1120, y: 290 };
const ROUTE_D = `M ${K.x + K.w + 18} ${CHECK.y} C ${K.x + K.w + 110} ${CHECK.y - 120} ${CHECK.x - 160} ${CHECK.y + 110} ${CHECK.x - 46} ${CHECK.y}`;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0: three locks
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const locks = tl.channel('locks', 0);
  tl.tween(locks, 3, { at: 0, dur: 0.9, ease: ease.enter });
  const names = tl.channel('names', 0);
  ['version', 'harness', 'downstream'].forEach((w, i) => tl.tween(names, i + 1, { at: voice.on(0, w), dur: 0.5, ease: ease.enter }));
  const dock = tl.channel('dock', 0);
  tl.tween(dock, 1, { at: voice.at(1), dur: 1.1, ease: ease.move });
  const shut = tl.channel('shut', 0);
  tl.tween(shut, 1, { at: voice.on(0, 'model'), dur: 0.3, ease: ease.pop });
  tl.tween(shut, 2, { at: voice.on(0, 'harness') + 0.35, dur: 0.3, ease: ease.pop });
  tl.tween(shut, 3, { at: voice.on(0, 'budget'), dur: 0.3, ease: ease.pop });

  // L1: built first, then run; two lanes
  const built = tl.channel('built', 0);
  tl.tween(built, 1, { at: voice.on(1, 'Skill'), dur: 0.7, ease: ease.enter });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(1, 'finishes'), dur: 0.6, ease: ease.draw });
  const run = tl.channel('run', 0);
  tl.tween(run, 1, { at: voice.on(1, 'benchmark'), dur: 0.7, ease: ease.enter });
  const lanes = tl.channel('lanes', 0);
  tl.tween(lanes, 1, { at: voice.on(1, 'comparison'), dur: 0.7, ease: ease.enter });
  const kLane = tl.channel('kLane', 0);
  tl.tween(kLane, 1, { at: voice.on(1, 'access'), dur: 0.6, ease: ease.pop });
  const tlOut = tl.channel('tlOut', 0);
  tl.tween(tlOut, 1, { at: voice.at(2), dur: 0.8, ease: ease.move });

  // L2-L5: the rows
  const title = ROWS.map((_, i) => tl.channel(`title${i}`, 0));
  const sub = ROWS.map((_, i) => tl.channel(`sub${i}`, 0));
  const ga = ROWS.map((_, i) => tl.channel(`ga${i}`, 0));
  const gb = ROWS.map((_, i) => tl.channel(`gb${i}`, 0));
  const va = ROWS.map((_, i) => tl.channel(`va${i}`, 0));
  const vb = ROWS.map((_, i) => tl.channel(`vb${i}`, 0));
  const cues: [number, string, string, string, string, string][] = [
    [2, 'full', 'Any', 'thirty-one', 'seventy-two', 'from'],
    [3, 'paper', 'average', 'twenty-nine', 'thirty-nine', 'from'],
    [4, 'FrontierCS', 'agent', 'seventy', 'seventy-seven', 'from'],
    [5, 'compiler', 'aggregate', 'one point three', 'one point five', 'from'],
  ];
  const retire = ROWS.map((_, i) => tl.channel(`retire${i}`, 0));
  cues.forEach(([line, t, s2, a, b, from], i) => {
    tl.tween(title[i], 1, { at: voice.on(line, t), dur: 0.6, ease: ease.enter });
    tl.tween(sub[i], 1, { at: voice.on(line, s2), dur: 0.5, ease: ease.enter });
    tl.tween(retire[i], 1, { at: voice.end(line + 1) + 0.2, dur: 0.6, ease: ease.move });
    const growAt = i === 0 ? voice.on(line, 'rises') : voice.on(line, from);
    tl.tween(ga[i], 1, { at: growAt, dur: i === 0 ? 1.2 : 0.9, ease: ease.move });
    tl.tween(va[i], 1, { at: voice.on(line, a), dur: 0.4, ease: ease.enter });
    tl.tween(gb[i], 1, { at: voice.on(line, 'to') - 0.05, dur: 1.0, ease: ease.move });
    tl.tween(vb[i], 1, { at: voice.on(line, b), dur: 0.4, ease: ease.enter });
  });
  const tasks188 = tl.channel('tasks188', 0);
  tl.tween(tasks188, 1, { at: voice.on(4, 'one hundred'), dur: 0.5, ease: ease.enter });
  const gloss = tl.channel('gloss', 0);
  tl.tween(gloss, 1, { at: voice.on(2, 'Any'), dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  const settings = tl.channel('settings', 0);
  tl.tween(settings, 1, { at: voice.on(4, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(settings, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  const failed = tl.channel('failed', 0);
  tl.tween(failed, 1, { at: voice.on(5, 'failed'), dur: 0.5, ease: ease.enter });
  const f14 = tl.channel('f14', 0);
  const f5 = tl.channel('f5', 0);
  tl.tween(f14, 1, { at: voice.on(5, 'fourteen'), dur: 0.4, ease: ease.enter });
  tl.tween(f5, 1, { at: voice.on(5, 'five#2'), dur: 0.4, ease: ease.enter });

  // L6: the gains
  const gainHead = tl.channel('gainHead', 0);
  const gains = tl.channel('gains', 0);
  ['one hundred', 'thirty-four#2', 'nine', 'fourteen'].forEach((w, i) => tl.tween(gains, i + 1, { at: voice.on(6, w), dur: 0.5, ease: ease.pop }));

  // L7: each row on its own
  tl.tween(failed, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  const own = tl.channel('own', 0);
  tl.tween(own, 1, { at: voice.on(7, 'own'), dur: 0.6, ease: ease.enter });
  tl.tween(gainHead, 1, { at: voice.on(7, 'within'), dur: 0.5, ease: ease.move });
  tl.tween(gainHead, 2, { at: voice.on(7, 'not'), dur: 0.5, ease: ease.move });
  const brace = tl.channel('brace', 0);
  tl.tween(brace, 1, { at: voice.on(7, 'within'), dur: 0.7, ease: ease.draw });
  const across = tl.channel('across', 0);
  tl.tween(across, 1, { at: voice.on(7, 'not'), dur: 0.8, ease: ease.draw });
  const crossX = tl.channel('crossX', 0);
  tl.tween(crossX, 1, { at: voice.on(7, 'benchmarks') + 0.1, dur: 0.4, ease: ease.pop });

  // L8: PaperBench opens into its twenty tasks
  const l8 = voice.at(8);
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: l8, dur: 1.0, ease: ease.move });
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(8, 'uniform'), dur: 1.2, ease: ease.linear });
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(8, 'lower'), dur: 0.6, ease: ease.pop });
  const ups = tl.channel('ups', 0);
  tl.tween(ups, 1, { at: voice.on(8, 'skills'), dur: 0.5, ease: ease.enter });
  const precision = tl.channel('precision', 0);
  tl.tween(precision, 1, { at: voice.on(8, 'retrieval'), dur: 0.5, ease: ease.enter });

  // L9: the mechanism, retraced
  const l9 = voice.at(9);
  const chartOut = tl.channel('chartOut', 0);
  tl.tween(chartOut, 1, { at: l9, dur: 0.9, ease: ease.move });
  const route = tl.channel('route', 0);
  tl.tween(route, 1, { at: l9 + 0.3, dur: 0.6, ease: ease.enter });
  const runU = tl.channel('runU', -0.4);
  ['choose', 'retain', 'build', 'verify', 'route', 'execute'].forEach((w, i) => tl.tween(runU, i, { at: voice.on(9, w) - (i === 0 ? 0.3 : 0.1), dur: i === 0 ? 0.4 : 0.5, ease: ease.move }));

  // L10: the agent; the locks come down; K is what changed
  const l10 = voice.at(10);
  tl.tween(route, 0, { at: l10, dur: 0.6, ease: ease.move });
  const agent = tl.channel('agent', 0);
  tl.tween(agent, 1, { at: l10 + 0.1, dur: 0.8, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(10, 'matched'), dur: 1.1, ease: ease.move });
  const kIn = tl.channel('kIn', 0);
  tl.tween(kIn, 1, { at: voice.on(10, 'operational'), dur: 0.6, ease: ease.pop });
  const sameM = tl.channel('sameM', 0);
  const sameH = tl.channel('sameH', 0);
  tl.tween(sameM, 1, { at: voice.on(10, 'backbone'), dur: 0.5, ease: ease.enter });
  tl.tween(sameH, 1, { at: voice.on(10, 'harness'), dur: 0.5, ease: ease.enter });
  const better = tl.channel('better', 0);
  tl.tween(better, 1, { at: voice.on(10, 'better'), dur: 0.6, ease: ease.enter });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: voice.on(10, 'moment'), dur: 1.0, ease: ease.draw });
  const actionLbl = tl.channel('actionLbl', 0);
  tl.tween(actionLbl, 1, { at: voice.on(10, 'at'), dur: 0.5, ease: ease.enter });
  const done = tl.channel('done', 0);
  tl.tween(done, 1, { at: voice.on(10, 'moment') + 0.8, dur: 0.7, ease: ease.enter });

  return {
    tl, life, strip, locks, names, dock, retire, shut, built, wall, run, lanes, kLane, tlOut, title, sub, ga, gb, va, vb, tasks188, gloss,
    settings, failed, f14, f5, gainHead, gains, own, brace, across, crossX, focus, up, down, ups, precision, chartOut,
    route, runU, agent, fly, kIn, actionLbl, sameM, sameH, better, lit, done,
  };
}
const scene = buildScene();

const barLen = (v: number, max: number) => (v / max) * BAR_W;

function NodeIcon({ i, x, y, c }: { i: number; x: number; y: number; c: string }) {
  if (i === 0) return <Pin x={x} y={y + 18} s={0.62} color={c} />;
  if (i === 1)
    return (
      <g>
        {[-14, 0, 14].map((dx, k) => (
          <rect key={k} x={x + dx - 6} y={y - 12 + (k % 2) * 4} width={12} height={18} rx={2} fill={c} />
        ))}
      </g>
    );
  if (i === 2)
    return (
      <g stroke={c} strokeWidth={3} fill={c}>
        <line x1={x} y1={y - 12} x2={x - 14} y2={y + 10} />
        <line x1={x} y1={y - 12} x2={x + 14} y2={y + 10} />
        <circle cx={x} cy={y - 12} r={6} />
        <circle cx={x - 14} cy={y + 10} r={6} />
        <circle cx={x + 14} cy={y + 10} r={6} />
      </g>
    );
  if (i === 3) return <path d={`M ${x - 13} ${y} l 9 9 l 17 -18`} fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
  if (i === 4)
    return (
      <g fill="none" strokeWidth={4} strokeLinecap="round">
        <path d={`M ${x - 16} ${y + 12} L ${x} ${y} L ${x + 16} ${y - 14}`} stroke={c} />
        <path d={`M ${x} ${y} L ${x + 16} ${y + 12}`} stroke={c} opacity={0.35} />
        <path d={`M ${x} ${y} L ${x + 4} ${y - 18}`} stroke={c} opacity={0.35} />
      </g>
    );
  return <path d={`M ${x - 9} ${y - 14} l 24 14 l -24 14 z`} fill={c} />;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const tlOut = smooth(s.get(scene.tlOut));
  const focus = smooth(s.get(scene.focus));
  const chartOut = smooth(s.get(scene.chartOut));
  const fly = smooth(s.get(scene.fly));
  const dock = smooth(s.get(scene.dock));
  const agentO = s.get(scene.agent);
  const gains = s.get(scene.gains);
  const own = s.get(scene.own);
  const note = s.get(scene.gainHead);
  const ga0 = smooth(s.get(scene.ga[0]));

  // where each lock is: large in the middle, docked in the strip, or flown onto the agent
  const lockTo = [
    [A.x + A.w / 4, A.y - 6],
    [A.x + (A.w * 3) / 4, A.y - 6],
    [A.x + A.w - 34, A.y + A.h + 58],
  ];
  const BIG_X = [260, 640, 1020];
  const locks = LOCKS.map((l, i) => {
    const a = clamp(s.get(scene.locks) - i);
    const shut = clamp(s.get(scene.shut) - i);
    const sx = lerp(BIG_X[i], l.x, dock);
    const sy = lerp(312, 84, dock);
    return { a, shut, x: lerp(sx, lockTo[i][0], fly), y: lerp(sy, lockTo[i][1], fly), k: lerp(lerp(2.6, 0.9, dock), 0.85, fly) };
  });
  const lockMarks = locks.map((l, i) =>
    l.a > 0.001 ? <Padlock key={i} x={l.x} y={l.y} s={l.k} closed={0.34 + 0.66 * l.shut} color={l.shut > 0.5 ? C.text : C.muted} opacity={l.a} /> : null,
  );

  // the two lanes, which become row 1's tracks
  const laneRects = [0, 1].map((i) => {
    const from = { x: 490, y: i === 0 ? 300 : 380, w: 700, h: 54 };
    const to = { x: BAR_X, y: i === 0 ? ROW_Y[0] - BAR_H - 2 : ROW_Y[0] + 2, w: BAR_W, h: BAR_H };
    return { x: lerp(from.x, to.x, tlOut), y: lerp(from.y, to.y, tlOut), w: lerp(from.w, to.w, tlOut), h: lerp(from.h, to.h, tlOut) };
  });
  const lanesO = s.get(scene.lanes) * (1 - ga0);

  return (
    <g fontFamily={FONT}>
      {/* the lock strip, there the whole time */}
      <g opacity={s.get(scene.strip)}>
        <rect x={60} y={44} width={1160} height={66} rx={33} fill="#141b25" stroke="#3b4757" strokeWidth={2} opacity={dock * (1 - fly)} />
        {LOCKS.map((l, i) => {
          const L = locks[i];
          if (L.a <= 0.001) return null;
          return (
            <Label key={i} x={lerp(BIG_X[i], l.x + 34, dock)} y={lerp(430, 78, dock)} size={lerp(36, 28, dock)} anchor={dock > 0.5 ? 'start' : 'middle'} weight={700} opacity={clamp(s.get(scene.names) - i) * (1 - fly)}>
              {l.text}
            </Label>
          );
        })}
        {dock < 0.999 &&
          locks.map((L, i) =>
            L.a > 0.001 ? (
              <g key={i} opacity={L.a * (1 - dock)}>
                <Glow x={L.x} y={L.y - 20} r={150} color={L.shut > 0.5 ? C.slateRim : '#5d6b7d'} opacity={0.4 + 0.6 * L.shut} />
                <circle cx={L.x} cy={L.y - 20} r={92} fill="#141b25" stroke={mix('#3b4757', C.slateRim, L.shut)} strokeWidth={3} />
                <circle cx={L.x} cy={L.y - 20} r={92} fill="none" stroke={C.slateRim} strokeWidth={3} strokeDasharray={`${578 * L.shut} 600`} transform={`rotate(-90 ${L.x} ${L.y - 20})`} />
              </g>
            ) : null,
          )}
        {fly < 0.001 && lockMarks}
      </g>

      {/* L1: built before run; two lanes */}
      {s.get(scene.built) > 0.001 && tlOut < 0.999 && (
        <g opacity={1 - tlOut}>
          <g opacity={s.get(scene.built)}>
            <rect x={90} y={170} width={330} height={74} rx={16} fill="#183230" stroke={C.teal} strokeWidth={2.5} />
            <Label x={255} y={207} size={28} weight={700} color={C.tealHi}>
              1. skills built
            </Label>
          </g>
          <line x1={455} y1={150} x2={455} y2={150 + 300 * s.get(scene.wall)} stroke={C.text} strokeWidth={5} strokeLinecap="round" />
          <g opacity={s.get(scene.run)}>
            <rect x={490} y={170} width={700} height={74} rx={16} fill="#1a2330" stroke={C.slateRim} strokeWidth={2} />
            <Label x={840} y={207} size={28} weight={700}>
              2. benchmarks run
            </Label>
          </g>
          {s.get(scene.kLane) > 0.001 && (
            <Label x={840} y={474} size={26} weight={600} color={C.amberHi} opacity={clamp(s.get(scene.kLane))}>
              the only difference: K, the operating context
            </Label>
          )}
        </g>
      )}
      {lanesO > 0.001 &&
        [
          { c: C.noSkill, name: 'no skills' },
          { c: C.withSkill, name: 'with skills' },
        ].map((ln, i) => {
          const r = laneRects[i];
          return (
            <g key={i} opacity={lanesO}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={r.h / 2} fill={mix('#0f141b', ln.c, 0.18)} stroke={ln.c} strokeWidth={2} />
              {Array.from({ length: 7 }, (_, k) => {
                const x = r.x + r.w * (0.2 + 0.78 * ((((life * 0.1 + k / 7) % 1) + 1) % 1));
                return <circle key={k} cx={x} cy={r.y + r.h / 2} r={Math.min(6, r.h / 4)} fill={ln.c} opacity={0.75} />;
              })}
              <Label x={r.x + (i === 1 ? lerp(82, 12, tlOut) : lerp(26, 12, tlOut))} y={r.y + r.h / 2} size={lerp(26, 20, tlOut)} anchor="start" weight={700} color={ln.c}>
                {ln.name}
              </Label>
              {i === 1 && s.get(scene.kLane) > 0.001 && (
                <KPlate id={`${ID}-lane`} x={r.x + 10} y={r.y + 4} w={r.h * 0.9} h={r.h - 8} on={1} caption={0} opacity={clamp(s.get(scene.kLane)) * (1 - tlOut)} glow={0.5 + 0.5 * Math.sin(life * 2)} />
              )}
            </g>
          );
        })}

      {/* L2-L8: the chart */}
      {chartOut < 0.999 &&
        ROWS.map((r, i) => {
          const isPaper = i === 1;
          const away = isPaper ? 0 : focus;
          const o = (1 - away) * (1 - chartOut);
          if (o <= 0.001) return null;
          const cy = ROW_Y[i];
          const tO = s.get(scene.title[i]);
          if (tO <= 0.001) return null;
          const ga = smooth(s.get(scene.ga[i]));
          const gb = smooth(s.get(scene.gb[i]));
          const ret = s.get(scene.retire[i]);
          const la = barLen(r.a, r.max) * ga;
          const lb = barLen(r.b, r.max) * gb;
          // PaperBench, when it opens: its bars sink into the tasks' baseline
          const f = isPaper ? focus : 0;
          const shiftX = isPaper ? -chartOut * 300 : 0;
          const yA = lerp(cy - BAR_H - 2, BASE_Y - 2, f);
          const yB = lerp(cy + 2, BASE_Y - 2, f);
          const hBar = lerp(BAR_H, 4, f);
          const xBar = lerp(BAR_X, TASK_X(0) - 20, f);
          const wA = lerp(la, TASK_X(19) - TASK_X(0) + 40, f);
          const wB = lerp(lb, TASK_X(19) - TASK_X(0) + 40, f);
          const labX = lerp(60, 640, f);
          const labY = lerp(r.l2 || r.l3 ? cy - 14 : cy, 150, f);
          const trackO = clamp(ga * 3) * (1 - f);
          const valO = (1 - ret) * (1 - f);
          return (
            <g key={i} opacity={o} transform={`translate(${shiftX},0)`}>
              {/* the scale: a faint track from 0 to the row's own maximum */}
              <g opacity={trackO}>
                <rect x={BAR_X} y={cy - BAR_H - 2} width={BAR_W} height={BAR_H * 2 + 4} rx={6} fill="#ffffff" opacity={0.035} />
                <line x1={BAR_X} y1={cy - BAR_H - 8} x2={BAR_X} y2={cy + BAR_H + 8} stroke={C.muted} strokeWidth={2} opacity={0.7} />
                <line x1={BAR_X + BAR_W} y1={cy - BAR_H - 8} x2={BAR_X + BAR_W} y2={cy + BAR_H + 8} stroke={mix(C.muted, C.text, own)} strokeWidth={2 + own} opacity={0.4 + 0.6 * own} />
                <Label x={BAR_X + BAR_W + 12} y={cy} size={24} anchor="start" weight={700} color={C.text} opacity={own}>
                  {r.max === 2 ? '0–2' : '0–100'}
                </Label>
              </g>
              <Label x={labX} y={labY} size={lerp(30, 34, f)} anchor={f > 0.5 ? 'middle' : 'start'} weight={800} opacity={tO}>
                {f > 0.5 ? 'PaperBench: 20 tasks' : r.name}
              </Label>
              <Label x={60} y={cy + 18} size={22} anchor="start" weight={600} color={C.muted} opacity={s.get(scene.sub[i]) * (i === 2 ? s.get(scene.tasks188) : 1) * valO}>
                {r.l2 || r.l3}
              </Label>
              {ga > 0.001 && (
                <g>
                  <rect x={xBar} y={yA} width={Math.max(1, wA)} height={hBar} rx={Math.min(6, hBar / 2)} fill={mix(C.noSkill, '#6b7584', f)} />
                  {i === 0 && (
                    <Label x={BAR_X + 10} y={cy - BAR_H / 2 - 2} size={20} anchor="start" weight={700} color="#10161e" opacity={clamp(la / 120) * (1 - f)}>
                      no skills
                    </Label>
                  )}
                  <Label x={BAR_X + la + 10} y={cy - BAR_H / 2 - 2} size={24} anchor="start" weight={800} color={C.noSkill} opacity={s.get(scene.va[i]) * valO}>
                    {r.av}
                  </Label>
                </g>
              )}
              {gb > 0.001 && (
                <g>
                  <rect x={xBar} y={yB} width={Math.max(1, wB)} height={hBar} rx={Math.min(6, hBar / 2)} fill={mix(C.withSkill, '#6b7584', f)} opacity={1 - f} />
                  {i === 0 && (
                    <Label x={BAR_X + 10} y={cy + BAR_H / 2 + 2} size={20} anchor="start" weight={700} color="#0c1724" opacity={clamp(lb / 130) * (1 - f)}>
                      with skills
                    </Label>
                  )}
                  <Label x={BAR_X + lb + 10} y={cy + BAR_H / 2 + 2} size={24} anchor="start" weight={800} color={C.withSkill} opacity={s.get(scene.vb[i]) * valO}>
                    {r.bv}
                  </Label>
                </g>
              )}
              {/* L6: the gain; the first badge says what the badges are */}
              {clamp(gains - i) > 0.001 && (
                <g opacity={clamp(gains - i) * (1 - f)} transform={`translate(${BADGE_X},${cy}) scale(${0.6 + 0.4 * clamp(gains - i)}) translate(${-BADGE_X},${-cy})`}>
                  <rect x={BADGE_X - 76} y={cy - (i === 0 ? 34 : 22)} width={152} height={i === 0 ? 68 : 44} rx={22} fill="#12301f" stroke={C.greenHi} strokeWidth={2.5} />
                  <text x={BADGE_X} y={i === 0 ? cy - 9 : cy + 1} fontSize={26} fontWeight={800} fill={C.greenHi} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
                    {r.gain}
                    {i === 0 && (
                      <tspan x={BADGE_X} dy={27} fontSize={20} fontWeight={600}>
                        relative gain
                      </tspan>
                    )}
                  </text>
                </g>
              )}
              {/* L7: compare inside a row */}
              {s.get(scene.brace) > 0.001 && (
                <path
                  d={`M ${BAR_X - 8} ${cy - BAR_H - 4} q -12 0 -12 12 v ${BAR_H - 12} q 0 6 -8 6 q 8 0 8 6 v ${BAR_H - 12} q 0 12 12 12`}
                  fill="none"
                  stroke={C.text}
                  strokeWidth={3}
                  pathLength={100}
                  strokeDasharray={`${100 * s.get(scene.brace)} 100`}
                  opacity={1 - f}
                />
              )}
            </g>
          );
        })}
      {/* side notes while a row is being described */}
      <g opacity={s.get(scene.gloss)}>
        <Label x={BADGE_X - 90} y={ROW_Y[0] - 14} size={22} anchor="start" weight={600} color={C.muted}>
          Any Medal: share of
        </Label>
        <Label x={BADGE_X - 90} y={ROW_Y[0] + 14} size={22} anchor="start" weight={600} color={C.muted}>
          runs with a medal
        </Label>
      </g>
      <g opacity={s.get(scene.settings)}>
        <Label x={BADGE_X - 90} y={ROW_Y[2] - 14} size={22} anchor="start" weight={600} color={C.muted}>
          exact · heuristic ·
        </Label>
        <Label x={BADGE_X - 90} y={ROW_Y[2] + 14} size={22} anchor="start" weight={600} color={C.muted}>
          interactive · online
        </Label>
      </g>
      {s.get(scene.failed) > 0.001 && (
        <g opacity={s.get(scene.failed) * (1 - focus)}>
          <Label x={RIGHT_X + 75} y={ROW_Y[3] - 30} size={22} weight={600} color={C.muted}>
            failed samples
          </Label>
          <text x={RIGHT_X + 75} y={ROW_Y[3] + 12} fontSize={40} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fontFamily={FONT}>
            <tspan fill={C.noSkill} fillOpacity={s.get(scene.f14)}>
              14
            </tspan>
            <tspan fill={C.muted} fillOpacity={s.get(scene.f5)} fontSize={30}>
              {' → '}
            </tspan>
            <tspan fill={C.withSkill} fillOpacity={s.get(scene.f5)}>
              5
            </tspan>
          </text>
        </g>
      )}
      {/* L7: one note, said in three steps */}
      {own > 0.001 && (
        <g opacity={own * (1 - focus)}>
          {['each row: own metric, own scale', 'compare inside a row', 'not across rows'].map((t, j) => {
            const a = j === 0 ? 1 - clamp(note) : j === 1 ? clamp(note) * (1 - clamp(note - 1)) : clamp(note - 1);
            return a > 0.001 ? (
              <Label key={j} x={600} y={130} size={28} weight={700} color={j === 2 ? C.redHi : C.text} opacity={a}>
                {t}
              </Label>
            ) : null;
          })}
          {s.get(scene.across) > 0.001 &&
            (() => {
              const x0 = BAR_X + barLen(72.89, 100) - 30;
              const x1 = BAR_X + barLen(39.59, 100) - 30;
              const y0 = ROW_Y[0] + BAR_H + 6;
              const y1 = ROW_Y[1] - BAR_H - 6;
              const mx = (x0 + x1) / 2 + 30;
              const my = (y0 + y1) / 2;
              return (
                <g>
                  <path d={`M ${x0} ${y0} Q ${mx + 60} ${my} ${x1} ${y1}`} fill="none" stroke={C.redHi} strokeWidth={3.5} strokeDasharray="7 6" pathLength={100} />
                  <path d={`M ${x1 + 12} ${y1 - 2} l -12 2 l 4 -11`} fill="none" stroke={C.redHi} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  <g opacity={s.get(scene.crossX)} stroke={C.red} strokeWidth={6} strokeLinecap="round">
                    <line x1={mx + 14} y1={my - 14} x2={mx + 42} y2={my + 14} />
                    <line x1={mx + 42} y1={my - 14} x2={mx + 14} y2={my + 14} />
                  </g>
                </g>
              );
            })()}
        </g>
      )}

      {/* L8: the twenty tasks, direction only */}
      {focus > 0.001 && chartOut < 0.999 && (
        <g opacity={1 - chartOut} transform={`translate(${-chartOut * 300},0)`}>
          {Array.from({ length: 20 }, (_, i) => {
            const isDown = DOWN.includes(i);
            const u = isDown ? s.get(scene.down) : smooth(stag(s.get(scene.up), i, 20, 3));
            if (u <= 0.001) return null;
            const x = TASK_X(i);
            const len = 70 * u;
            const c = isDown ? C.red : C.green;
            const tip = isDown ? BASE_Y + len : BASE_Y - len;
            const dir = isDown ? 1 : -1;
            return (
              <g key={i}>
                {isDown && <Glow x={x} y={BASE_Y + 40} r={60} color={C.red} opacity={u * 0.8} />}
                <line x1={x} y1={BASE_Y} x2={x} y2={tip - dir * 8} stroke={isDown ? C.redHi : C.greenHi} strokeWidth={7} strokeLinecap="round" />
                <path d={`M ${x - 11} ${tip - dir * 12} L ${x} ${tip} L ${x + 11} ${tip - dir * 12}`} fill="none" stroke={isDown ? C.redHi : C.greenHi} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={x} cy={BASE_Y} r={5} fill={c} />
              </g>
            );
          })}
          <Label x={640} y={196} size={30} weight={700} color={C.greenHi} opacity={s.get(scene.ups)}>
            18 of 20 tasks improve
          </Label>
          <Label x={640} y={416} size={30} weight={700} color={C.redHi} opacity={clamp(s.get(scene.down))}>
            2 of 20 get worse
          </Label>
          <Label x={640} y={466} size={28} weight={600} color={C.text} opacity={s.get(scene.precision)}>
            retrieval precision still matters
          </Label>
          <Label x={1215} y={BASE_Y} size={20} anchor="end" weight={500} color={C.muted} opacity={s.get(scene.ups)}>
            direction only
          </Label>
        </g>
      )}

      {/* L9: the route of the method */}
      {s.get(scene.route) > 0.001 &&
        (() => {
          const o = s.get(scene.route);
          const u = s.get(scene.runU);
          const head = clamp(u, 0, 5);
          const hx = lerp(NODE_X(0), NODE_X(5), head / 5);
          const trail: [number, number][] = Array.from({ length: 9 }, (_, k) => [Math.max(NODE_X(0), hx - 90 + k * 11.25), NODE_Y]);
          return (
            <g opacity={o}>
              <line x1={NODE_X(0)} y1={NODE_Y} x2={NODE_X(5)} y2={NODE_Y} stroke="#3a4656" strokeWidth={6} strokeLinecap="round" />
              {u > 0 && <line x1={NODE_X(0)} y1={NODE_Y} x2={hx} y2={NODE_Y} stroke={C.amberHi} strokeWidth={6} strokeLinecap="round" />}
              {NODES.map((n, i) => {
                const reached = clamp((u - i) * 3 + 1);
                const c = i === 3 ? mix('#5d6b7d', C.greenHi, reached) : mix('#5d6b7d', C.text, reached);
                return (
                  <g key={i}>
                    {reached > 0 && <Glow x={NODE_X(i)} y={NODE_Y} r={80} color={i === 3 ? C.greenHi : C.amber} opacity={reached * 0.7} />}
                    <circle cx={NODE_X(i)} cy={NODE_Y} r={44} fill="#161e29" stroke={c} strokeWidth={3} />
                    <NodeIcon i={i} x={NODE_X(i)} y={NODE_Y} c={c} />
                    <Label x={NODE_X(i)} y={NODE_Y + 78} size={28} weight={700} color={c} opacity={reached}>
                      {n}
                    </Label>
                  </g>
                );
              })}
              {u > -0.4 && <RunDot pts={trail} r={10} opacity={clamp((u + 0.4) * 3)} />}
            </g>
          );
        })()}

      {/* L10: the agent, its three locks, and the context that changed */}
      {agentO > 0.001 && (
        <g>
          <g opacity={agentO}>
            <AgentBlock id={ID} x={A.x} y={A.y} w={A.w} h={A.h} model={1} harness={1} icons={4} detail={0} life={life} />
            <rect x={A.x} y={A.y + A.h + 46} width={A.w} height={38} rx={19} fill="#2a3e54" stroke={C.slateRim} strokeOpacity={0.5} strokeWidth={2} />
            <Label x={A.x + 22} y={A.y + A.h + 66} size={24} anchor="start" weight={700}>
              budget
            </Label>
            <KPlate id={`${ID}-socket`} x={K.x} y={K.y} w={K.w} h={K.h} on={0} caption={0} opacity={1 - clamp(s.get(scene.kIn) * 2)} />
          </g>
          {s.get(scene.kIn) > 0.001 && (
            <KPlate id={`${ID}-k`} x={K.x} y={K.y - (1 - clamp(s.get(scene.kIn))) * 50} w={K.w} h={K.h} on={1} opacity={clamp(s.get(scene.kIn) * 2)} glow={s.get(scene.better) * (0.6 + 0.4 * Math.sin(life * 2))} />
          )}
          <Label x={A.x + A.w / 4 + 30} y={A.y - 24} size={26} anchor="start" weight={700} color={C.slateRim} opacity={s.get(scene.sameM)}>
            same
          </Label>
          <Label x={A.x + (A.w * 3) / 4 + 30} y={A.y - 24} size={26} anchor="start" weight={700} color={C.slateRim} opacity={s.get(scene.sameH)}>
            same
          </Label>
          <Label x={A.x + A.w - 66} y={A.y + A.h + 66} size={24} anchor="end" weight={700} color={C.slateRim} opacity={s.get(scene.sameH)}>
            same
          </Label>
          <Label x={K.x + K.w / 2} y={K.y - 34} size={30} weight={800} color={C.amberHi} opacity={s.get(scene.better)}>
            better context
          </Label>
          {s.get(scene.lit) > 0.001 && (
            <g>
              <path d={ROUTE_D} fill="none" stroke={C.amber} strokeWidth={20} strokeLinecap="round" opacity={0.18} pathLength={100} strokeDasharray={`${100 * s.get(scene.lit)} 100`} />
              <path d={ROUTE_D} fill="none" stroke={C.amberHi} strokeWidth={7} strokeLinecap="round" pathLength={100} strokeDasharray={`${100 * s.get(scene.lit)} 100`} />
            </g>
          )}
          <Check x={CHECK.x} y={CHECK.y} r={44} p={s.get(scene.done)} />
          <Label x={CHECK.x - 40} y={CHECK.y + 84} size={26} weight={700} color={C.greenHi} opacity={s.get(scene.actionLbl)}>
            at the moment of action
          </Label>
        </g>
      )}
      {fly > 0.001 && lockMarks}
    </g>
  );
}

export const vizScene = () => scene;
