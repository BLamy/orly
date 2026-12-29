// The Procedural Anchor, chapter 3: one candidate pool of skill dots with one gold-ringed right skill swells from 5 to
// 100 while three lenses are held over it (a search beam, an agent opening skills, task success), splits into three
// separate arms that pass nothing between them, and ends with the gold skill between two cases that come apart.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AGENT,
  Agent,
  CastDefs,
  DIM,
  FAIL,
  GOLD,
  GREEN,
  INK,
  Label,
  SkillDot,
  Stamp,
  clamp,
  lerp,
  poolDisc,
  smooth,
  span,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'skills-procedural-anchor-3';
const TEAL = '#2dd4bf';

// ───────────── the pool ─────────────
const NMAX = 100;
const DISC = poolDisc(NMAX, 1, 11);
const GOLD_SLOT = 27;
const slotOf: number[] = (() => {
  const rest = Array.from({ length: NMAX }, (_, i) => i).filter((k) => k !== GOLD_SLOT);
  const rand = mulberry32(5);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [GOLD_SLOT, ...rest];
})();
const PHASE = Array.from({ length: NMAX }, (_, i) => (i * 2.399) % (2 * Math.PI));
// the five-skill ring: the gold one at the top
const ringPos = (i: number) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return { x: Math.cos(a) * 0.72, y: Math.sin(a) * 0.72 };
};
// in an example real run, the skills the agent opens: three of five, then thirty of a hundred, the gold one among them
const OPEN5 = [2, 3, 0];
const OPEN100 = (() => {
  const rand = mulberry32(21);
  const set = new Set<number>([0, 2, 3]);
  while (set.size < 30) set.add(5 + Math.floor(rand() * 95));
  return [...set];
})();
const OPEN_ORDER = [...OPEN5, ...OPEN100.filter((i) => !OPEN5.includes(i))];
// when it is grown, the final pool leaves a hole in the middle for the enlarged gold skill
const finalPos = (i: number) => {
  if (i === 0) return { x: 0, y: 0 };
  const p = DISC[slotOf[i]];
  const r = Math.hypot(p.x, p.y) || 0.01;
  const k = (0.3 + 0.7 * r) / r;
  return { x: p.x * k, y: p.y * k };
};

const MAIN = { x: 420, y: 318, R: 190 };
const COPIES = [
  { x: 230, y: 222, R: 120 },
  { x: 640, y: 222, R: 120 },
  { x: 1050, y: 222, R: 120 },
];
const COL_B = 230; // the second reading's column, from QX
const QX = 760; // the right-hand column

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const up = (c: ReturnType<typeof ch>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });

  const born = ch('born');
  up(born, 0, 0.6);
  // the pool size
  const n = ch('n', 5);
  const grow = (at: number, dur: number) => tl.tween(n, NMAX, { at, dur, ease: ease.move });
  const shrink = (at: number) => tl.tween(n, 5, { at, dur: 0.9, ease: ease.move });
  grow(voice.on(1, 'one hundred') - 0.1, 2.2);
  shrink(voice.at(2));
  grow(voice.on(2, 'point three') - 0.2, 1.3);
  shrink(voice.at(3));
  grow(voice.on(3, 'three point') - 0.5, 1.3);
  const five = ch('five');
  tl.tween(five, 1, { at: voice.on(1, 'five') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(five, 0, { at: voice.on(1, 'five') + 0.4, dur: 0.5, ease: ease.enter });
  const hides = ch('hides');
  up(hides, voice.on(1, 'crowded') - 0.05);

  // line 0: three questions
  const q = [0, 1, 2].map((i) => {
    const c = ch(`q${i}`);
    up(c, voice.on(0, 'three') - 0.05 + i * 0.4, 0.6);
    return c;
  });
  const qOut = ch('qOut');
  up(qOut, voice.at(2), 0.6);

  // line 2: the search beam
  const beam = ch('beam');
  up(beam, voice.on(2, 'top-one') - 0.05, 0.6);
  const embDef = ch('embDef');
  up(embDef, voice.at(2), 0.6);
  const v883 = ch('v883');
  up(v883, voice.on(2, 'eighty-eight') - 0.05, 0.5);
  const v769 = ch('v769');
  up(v769, voice.on(2, 'seventy-six') - 0.05, 0.5);
  const line2Out = ch('line2Out');
  up(line2Out, voice.at(3), 0.6);

  // line 3: the agent opens skills
  const agentO = ch('agentO');
  up(agentO, voice.on(3, 'agent') - 0.6, 0.5);
  const open5 = ch('open5');
  up(open5, voice.on(3, 'every') - 0.05, 1.6, ease.linear);
  const openTitle = ch('openTitle');
  up(openTitle, voice.at(3), 0.6);
  const v296 = ch('v296');
  up(v296, voice.on(3, 'twenty-nine') - 0.05, 0.5);
  const v33 = ch('v33');
  up(v33, voice.on(3, 'three point') - 0.05, 0.5);
  const recall = ch('recall');
  up(recall, voice.on(3, 'percent') + 0.4, 0.6);
  const notSingle = ch('notSingle');
  up(notSingle, voice.on(3, 'a different') - 0.05, 0.6);
  const searchOut = ch('searchOut');
  up(searchOut, voice.at(4), 0.6);

  // line 4: task solved
  const solved = ch('solved');
  up(solved, voice.on(4, 'success') - 0.05, 0.6);
  const v364 = ch('v364');
  up(v364, voice.on(4, 'thirty-six') - 0.05, 0.5);
  const v393 = ch('v393');
  up(v393, voice.on(4, 'thirty-nine') - 0.05, 0.5);
  const codex = ch('codex');
  up(codex, voice.on(4, 'codex') - 0.05, 0.5);
  const v354 = ch('v354');
  up(v354, voice.on(4, 'thirty-five') - 0.05, 0.5);
  const v420 = ch('v420');
  up(v420, voice.on(4, 'forty-two') - 0.05, 0.5);
  const stampPulse = ch('stampPulse');
  up(stampPulse, voice.on(4, 'success') - 0.05, 0.5, ease.pop);

  // line 5: three separate arms
  const split = ch('split');
  up(split, voice.at(5), 1.2, ease.move);
  const arm = [0, 1, 2].map((i) => ch(`arm${i}`));
  up(arm[0], voice.on(5, 'offline') - 0.05, 0.6);
  up(arm[1], voice.on(5, 'explicit') - 0.05, 0.6);
  up(arm[2], voice.on(5, 'real') - 0.05, 0.6);
  const armDef = ch('armDef');
  up(armDef, voice.on(5, 'independent') - 0.05, 0.6);
  const line5Out = ch('line5Out');
  up(line5Out, voice.at(6), 0.6);

  // line 6: nothing passes between them
  const carry = ch('carry');
  up(carry, voice.on(6, 'output') - 0.05, 1.4, ease.linear);
  const cut = ch('cut');
  up(cut, voice.on(6, 'not') - 0.05, 0.4, ease.pop);
  const noPass = ch('noPass');
  up(noPass, voice.on(6, 'not') - 0.05, 0.6);
  const similar = ch('similar');
  up(similar, voice.on(6, 'similar') - 0.05, 0.6);
  const chain = ch('chain');
  up(chain, voice.on(6, 'serial') - 0.5, 0.6, ease.draw);
  const chainCut = ch('chainCut');
  up(chainCut, voice.on(6, 'pipeline') - 0.05, 0.4, ease.pop);
  const line6Out = ch('line6Out');
  up(line6Out, voice.at(7), 0.6);

  // line 7: one pool again, the gold skill between two cases
  const merge = ch('merge');
  up(merge, voice.at(7), 1.3, ease.move);
  const gt = ch('gt');
  up(gt, voice.on(7, 'ground-truth') - 0.05, 0.6);
  const caseA = ch('caseA');
  up(caseA, voice.on(7, 'neither') - 0.05, 0.7, ease.move);
  const caseB = ch('caseB');
  up(caseB, voice.on(7, 'nor') - 0.05, 0.7, ease.move);

  return {
    tl, clock, born, n, five, hides, q, qOut, beam, embDef, v883, v769, line2Out, agentO, open5, openTitle, v296, v33,
    recall, notSingle, searchOut, solved, v364, v393, codex, v354, v420, stampPulse, split, arm, armDef, line5Out,
    carry, cut, noPass, similar, chain, chainCut, line6Out, merge, gt, caseA, caseB,
  };
}
const scene = buildScene();

/** Where dot i sits, in unit pool coordinates, for a pool of n. */
function unitPos(i: number, n: number, merge: number) {
  const d = DISC[slotOf[i]];
  let p = d;
  if (i < 5) {
    const r = ringPos(i);
    const u = smooth(clamp((n - 5) / 18));
    p = { x: lerp(r.x, d.x, u), y: lerp(r.y, d.y, u) };
  }
  if (merge > 0) {
    const f = finalPos(i);
    p = { x: lerp(p.x, f.x, merge), y: lerp(p.y, f.y, merge) };
  }
  return p;
}
const dotR = (n: number) => lerp(42, 12.5, smooth(clamp((n - 5) / 45)));
const visible = (i: number, n: number) => (i < 5 ? 1 : clamp((n - i) / 4));

interface PoolLook {
  cx: number;
  cy: number;
  R: number;
  n: number;
  t: number;
  scale: number;
  opened: (i: number) => number;
  merge: number;
  goldR?: number;
  o?: number;
}

function Pool({ cx, cy, R, n, t, scale, opened, merge, goldR, o = 1 }: PoolLook) {
  if (o <= 0.01) return null;
  const r = dotR(n) * scale;
  const items: React.ReactNode[] = [];
  let gold: React.ReactNode = null;
  for (let i = 0; i < NMAX; i++) {
    const v = visible(i, n);
    if (v <= 0.01) continue;
    const p = unitPos(i, n, merge);
    const x = cx + p.x * R + Math.sin(t * 0.7 + PHASE[i]) * 2.5 * scale;
    const y = cy + p.y * R + Math.cos(t * 0.6 + PHASE[i] * 1.3) * 2.5 * scale;
    const lit = opened(i);
    const rr = r * (i === 0 && goldR ? lerp(1, goldR, merge) : 1) * smooth(v);
    if (i === 0) gold = <SkillDot key="g" id={ID} x={x} y={y} r={rr} gold lit={lit} />;
    else if (lit > 0.01) items.push(<SkillDot key={i} id={ID} x={x} y={y} r={rr} lit={lit} />);
    else items.push(<circle key={i} cx={x} cy={y} r={rr} fill={`url(#${ID}-dot)`} />);
  }
  return (
    <g opacity={o}>
      {items}
      {gold}
    </g>
  );
}

function goldAt(cx: number, cy: number, R: number, n: number, t: number, merge: number, scale: number) {
  const p = unitPos(0, n, merge);
  return { x: cx + p.x * R + Math.sin(t * 0.7 + PHASE[0]) * 2.5 * scale, y: cy + p.y * R + Math.cos(t * 0.6 + PHASE[0] * 1.3) * 2.5 * scale };
}
function dotAt(i: number, cx: number, cy: number, R: number, n: number, t: number, merge: number, scale: number) {
  const p = unitPos(i, n, merge);
  return { x: cx + p.x * R + Math.sin(t * 0.7 + PHASE[i]) * 2.5 * scale, y: cy + p.y * R + Math.cos(t * 0.6 + PHASE[i] * 1.3) * 2.5 * scale };
}

/** A lens icon: a ring with a handle. */
function Lens({ x, y, color, o = 1 }: { x: number; y: number; color: string; o?: number }) {
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={12} fill="none" stroke={color} strokeWidth={3.5} />
      <path d={`M${x + 9},${y + 9} L${x + 17},${y + 17}`} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
    </g>
  );
}

/** Two readings, at 5 and at 100 skills, in the two columns. */
function Pair({ x, y, a, b, oa, ob, size = 50, color = INK }: { x: number; y: number; a: string; b: string; oa: number; ob: number; size?: number; color?: string }) {
  const ay = y - size * 0.33;
  return (
    <g>
      <Label x={x} y={y} text={a} size={size} weight={800} color={color} o={oa} />
      <path d={`M${x + COL_B - 58},${ay} L${x + COL_B - 22},${ay} M${x + COL_B - 32},${ay - 9} L${x + COL_B - 22},${ay} L${x + COL_B - 32},${ay + 9}`} fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" opacity={ob} />
      <Label x={x + COL_B} y={y} text={b} size={size} weight={800} color={color} o={ob} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const g = (c: (typeof S)['clock']) => s.get(c);
  const t = g(S.clock);
  const n = g(S.n);
  const split = smooth(g(S.split));
  const merge = smooth(g(S.merge));
  const line2Out = g(S.line2Out);
  const searchOut = g(S.searchOut);
  const line5Out = g(S.line5Out);
  const line6Out = g(S.line6Out);
  const qOut = g(S.qOut);

  // which dots are opened (line 3 onwards, on the main pool)
  const open5 = g(S.open5);
  const agentO = g(S.agentO) * (1 - split);
  const openedMain = (i: number) => {
    if (agentO <= 0.01) return 0;
    const k = OPEN_ORDER.indexOf(i);
    if (k < 0) return 0;
    if (k < 3) return clamp(open5 * 3 - k);
    return n > 5 ? visible(i, n) * clamp((n - 5) / 90 * 27 - (k - 3)) : 0;
  };
  // the agent's pointer goes to the last skill it opened
  let lastOpen = -1;
  for (let k = 0; k < OPEN_ORDER.length; k++) if (openedMain(OPEN_ORDER[k]) > 0.5) lastOpen = OPEN_ORDER[k];

  // pool placement: the main pool slides to the middle copy when it splits, and back when it merges
  const mainX = lerp(lerp(MAIN.x, COPIES[1].x, split), 640, merge);
  const mainY = lerp(lerp(MAIN.y, COPIES[1].y, split), 270, merge);
  const mainR = lerp(lerp(MAIN.R, COPIES[1].R, split), 190, merge);
  const scale = lerp(lerp(1, 0.72, split), 1, merge);
  const gp = goldAt(mainX, mainY, mainR, n, t, merge, scale);
  const r = dotR(n) * scale;
  const goldBig = 3.2;

  const beam = g(S.beam) * (1 - line2Out);
  const QUERY = { x: 640, y: 92 };

  return (
    <g>
      <CastDefs id={ID} />

      {/* ───── the search beam ───── */}
      {beam > 0.01 && (
        <g opacity={beam}>
          <path d={`M${QUERY.x},${QUERY.y} L${gp.x - r * 0.9},${gp.y} L${gp.x + r * 0.9},${gp.y} Z`} fill={TEAL} opacity={0.18} />
          <path d={`M${QUERY.x},${QUERY.y} L${gp.x},${gp.y}`} stroke={TEAL} strokeWidth={3} />
          <circle cx={gp.x} cy={gp.y} r={r * 2.1} fill="none" stroke={TEAL} strokeWidth={3} />
          <path d={`M${QUERY.x},${QUERY.y - 14} l14,14 l-14,14 l-14,-14 Z`} fill={TEAL} />
          <Label x={QUERY.x + 24} y={QUERY.y + 9} text="task" size={24} color={TEAL} />
        </g>
      )}

      {/* ───── the pools ───── */}
      {split > 0.01 &&
        merge < 0.999 &&
        [0, 2].map((c) => {
          const C = COPIES[c];
          const x = lerp(MAIN.x, C.x, split);
          const y = lerp(MAIN.y, C.y, split);
          const R = lerp(MAIN.R, C.R, split);
          const mx = lerp(x, 640, merge);
          const my = lerp(y, 270, merge);
          return (
            <Pool
              key={c}
              cx={mx}
              cy={my}
              R={R}
              n={n}
              t={t + c * 3}
              scale={lerp(1, 0.72, split)}
              opened={(i) => (c === 2 ? (OPEN100.indexOf(i) >= 0 && OPEN100.indexOf(i) < 12 ? g(S.arm[2]) : 0) : 0)}
              merge={0}
              o={span(split, 0, 0.35) * (1 - merge)}
            />
          );
        })}
      <Pool
        cx={mainX}
        cy={mainY}
        R={mainR}
        n={n}
        t={t}
        scale={scale}
        opened={(i) => (split > 0.5 ? (i === 0 ? g(S.arm[1]) * (1 - merge) : 0) : openedMain(i))}
        merge={merge}
        goldR={goldBig}
        o={g(S.born)}
      />

      {/* the agent opening skills */}
      {agentO > 0.01 && lastOpen >= 0 && (() => {
        const p = dotAt(lastOpen, mainX, mainY, mainR, n, t, merge, scale);
        return <Agent x={p.x + r * 0.4} y={p.y + r * 0.4} s={1.1} o={agentO} glow={0.4} />;
      })()}
      {agentO > 0.01 && <Label x={60} y={150} text="an example run" size={24} color={DIM} weight={500} o={agentO * (1 - searchOut * 0)} />}

      {/* the pool's name and size */}
      {split < 0.999 && (
        <g opacity={1 - split}>
          <Label x={MAIN.x} y={70} text={`pool: ${Math.round(n)} skills`} size={36} weight={750} anchor="middle" color={g(S.five) > 0.5 ? GOLD : INK} />
          <Label x={MAIN.x} y={102} text="the right one hides among look-alikes" size={24} color={DIM} weight={500} anchor="middle" o={g(S.hides) * (1 - qOut)} />
        </g>
      )}
      {/* the gold one, named beside it */}
      {split < 0.999 && (
        <g opacity={(1 - split) * g(S.born)}>
          <path d={`M${gp.x - r - 4},${gp.y} L${gp.x - r - 22},${gp.y}`} stroke={GOLD} strokeWidth={2.5} />
          <Label x={gp.x - r - 28} y={gp.y + 8} text="the right skill" size={24} color={GOLD} anchor="end" />
        </g>
      )}

      {/* ───── line 0–1: three questions ───── */}
      {qOut < 0.999 && (
        <g>
          {[
            ['Does search find it?', ''],
            ['Does the agent pick it?', ''],
            ['Does a real run use it', 'and solve the task?'],
          ].map(([a, b], i) => {
            const u = g(S.q[i]);
            if (u <= 0.01) return null;
            const y = 180 + i * 104;
            const keep = i === 0 ? 1 : 1 - qOut;
            const col = [TEAL, INK, GREEN][i];
            return (
              <g key={i} opacity={u * (i === 0 ? 1 - qOut : keep)} transform={`translate(${(1 - u) * 30},0)`}>
                <Lens x={QX + 14} y={y - 10} color={col} />
                <Label x={QX + 46} y={y} text={a} size={30} />
                {b && <Label x={QX + 46} y={y + 36} text={b} size={30} />}
              </g>
            );
          })}
        </g>
      )}

      {/* ───── line 2–3: search's single pick ───── */}
      {g(S.embDef) > 0.01 && searchOut < 0.999 && (
        <g opacity={1 - searchOut}>
          <Lens x={QX + 14} y={130} color={TEAL} o={g(S.embDef)} />
          <Label x={QX + 46} y={140} text="search's one pick is right" size={28} color={TEAL} o={g(S.embDef)} />
          <Label x={QX} y={176} text="embedding = ranks skills by match to task" size={21} color={DIM} weight={500} o={g(S.embDef) * (1 - line2Out)} />
          <Pair x={QX} y={236} a="88.3%" b="76.9%" oa={g(S.v883)} ob={g(S.v769)} color={TEAL} />
        </g>
      )}

      {/* the two columns: at 5 skills, at 100 skills */}
      {g(S.v883) > 0.01 && split < 0.999 && (
        <g opacity={g(S.v883) * (1 - split)}>
          <Label x={QX} y={lerp(272, 84, smooth(searchOut))} text="at 5 skills" size={22} color={DIM} weight={600} />
          <Label x={QX + COL_B} y={lerp(272, 84, smooth(searchOut))} text="at 100 skills" size={22} color={DIM} weight={600} o={g(S.v769)} />
        </g>
      )}

      {/* ───── line 3–4: the skills an agent actually opened ───── */}
      {g(S.openTitle) > 0.01 && line5Out < 0.999 && (() => {
        const lift = smooth(searchOut);
        const y0 = lerp(352, 132, lift);
        return (
          <g opacity={g(S.openTitle) * (1 - g(S.split))}>
            <Label x={QX} y={y0 - 40} text="not the single-pick measure" size={22} color={DIM} weight={500} o={g(S.notSingle) * (1 - searchOut)} />
            <Agent x={QX + 2} y={y0 - 26} s={0.62} />
            <Label x={QX + 30} y={y0} text="opened skills that are right" size={28} color={AGENT} />
            <Pair x={QX} y={y0 + 60} a="29.6%" b="3.3%" oa={g(S.v296)} ob={g(S.v33)} />
            <Label x={QX} y={y0 + 124} text="right one opened: 54.3–73.6%" size={22} color={DIM} weight={500} o={g(S.recall)} />
            <Label x={QX} y={y0 + 152} text="average of 2 agent pairings" size={20} color={DIM} weight={500} o={g(S.recall) * (1 - searchOut)} />
          </g>
        );
      })()}

      {/* ───── line 4: task solved ───── */}
      {g(S.solved) > 0.01 && line6Out < 0.999 && (() => {
        const sp = split;
        const x = lerp(QX, 905, sp);
        const y = lerp(346, 432, sp);
        const k = lerp(1, 0.72, sp);
        return (
          <g opacity={g(S.solved) * (1 - line6Out)} transform={`translate(${x},${y}) scale(${k})`}>
            <g opacity={1 - span(sp, 0, 0.4)}>
              <Stamp x={14} y={-10} r={13} kind="pass" />
              <Label x={40} y={0} text="task solved, average of 2" size={28} color={GREEN} />
            </g>
            <Pair x={0} y={lerp(58, 0, sp)} a="36.4%" b="39.3%" oa={g(S.v364)} ob={g(S.v393)} color={GREEN} />
            <Label x={0} y={lerp(100, 44, sp)} text="Codex alone" size={lerp(24, 30, sp)} color={DIM} weight={600} o={g(S.codex)} />
            <Label x={0} y={lerp(136, 82, sp)} text="35.4%" size={34} weight={800} o={g(S.v354)} />
            <Label x={COL_B} y={lerp(136, 82, sp)} text="42.0%" size={34} weight={800} o={g(S.v420)} />
          </g>
        );
      })()}

      {/* ───── line 5: three separate arms ───── */}
      {split > 0.01 && line6Out < 0.999 && (
        <g>
          {['offline ranking', 'agent selection', 'real execution'].map((name, c) => {
            const u = g(S.arm[c]);
            const C = COPIES[c];
            return (
              <g key={c} opacity={u * (1 - merge)}>
                <Label x={C.x} y={C.y + C.R + 50} text={name} size={30} anchor="middle" color={[TEAL, INK, GREEN][c]} />
                {c === 0 && (
                  <g>
                    {(() => {
                      const gp0 = goldAt(C.x, C.y, C.R, NMAX, t + 0, 0, 0.72);
                      return (
                        <g>
                          <path d={`M${C.x},${C.y - C.R - 34} L${gp0.x},${gp0.y}`} stroke={TEAL} strokeWidth={3} />
                          <path d={`M${C.x},${C.y - C.R - 46} l12,12 l-12,12 l-12,-12 Z`} fill={TEAL} />
                          <circle cx={gp0.x} cy={gp0.y} r={18} fill="none" stroke={TEAL} strokeWidth={3} />
                        </g>
                      );
                    })()}
                  </g>
                )}
                {c === 1 && (() => {
                  const gp1 = goldAt(mainX, mainY, mainR, NMAX, t, 0, scale);
                  return <Agent x={gp1.x + 6} y={gp1.y + 6} s={0.95} />;
                })()}
                {c === 2 && <Stamp x={C.x + C.R * 0.8} y={C.y - C.R * 0.8} r={22} kind="pass" s={u} />}
              </g>
            );
          })}
          <Label x={640} y={64} text="arm = one separate test" size={28} anchor="middle" color={DIM} weight={500} o={g(S.armDef) * (1 - line5Out)} />
        </g>
      )}

      {/* ───── line 6: nothing passes between arms ───── */}
      {g(S.carry) > 0.01 && line6Out < 0.999 && (
        <g opacity={1 - line6Out}>
          {(() => {
            const a = goldAt(COPIES[0].x, COPIES[0].y, COPIES[0].R, NMAX, t, 0, 0.72);
            const b = goldAt(COPIES[1].x, COPIES[1].y, COPIES[1].R, NMAX, t, 0, 0.72);
            const cx = (a.x + b.x) / 2;
            const cy = Math.min(a.y, b.y) - 150;
            const stop = 0.5;
            const u = Math.min(g(S.carry), stop);
            const m = 1 - u;
            const px = m * m * a.x + 2 * m * u * cx + u * u * b.x;
            const py = m * m * a.y + 2 * m * u * cy + u * u * b.y;
            const mid = { x: 0.25 * a.x + 0.5 * cx + 0.25 * b.x, y: 0.25 * a.y + 0.5 * cy + 0.25 * b.y };
            return (
              <g>
                <path d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="8 8" opacity={0.85} />
                <circle cx={px} cy={py} r={11} fill={`url(#${ID}-gold)`} stroke={GOLD} strokeWidth={3} opacity={1 - g(S.cut) * 0.7} />
                {g(S.cut) > 0.01 && <Stamp x={mid.x} y={mid.y} r={26} kind="fail" s={g(S.cut)} />}
              </g>
            );
          })()}
          <Label x={640} y={64} text="no output passes between arms" size={30} anchor="middle" o={g(S.noPass)} />
          {g(S.chain) > 0.01 && (
            <g>
              {[0, 1].map((k) => {
                const x0 = COPIES[k].x + COPIES[k].R + 14;
                const x1 = COPIES[k + 1].x - COPIES[k + 1].R - 14;
                const xe = lerp(x0, x1, g(S.chain));
                const y = COPIES[k].y;
                return (
                  <g key={k}>
                    <path d={`M${x0},${y} L${xe},${y}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                    {g(S.chain) > 0.95 && <path d={`M${x1 - 14},${y - 12} L${x1},${y} L${x1 - 14},${y + 12}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />}
                    {g(S.chainCut) > 0.01 && <Stamp x={(x0 + x1) / 2} y={y} r={24} kind="fail" s={g(S.chainCut)} />}
                  </g>
                );
              })}
            </g>
          )}
          <Label x={640} y={480} text="similar curves ≠ a pipeline" size={30} anchor="middle" color={INK} o={g(S.similar)} />
        </g>
      )}

      {/* ───── line 7: ground truth, between two cases ───── */}
      {merge > 0.01 && (
        <g>
          <Label x={640} y={58} text="ground truth = the skill marked right" size={30} anchor="middle" color={GOLD} o={g(S.gt)} />
          {(
            [
              [S.caseA, 210, 'right skill opened:', 'can still fail', 'fail', true],
              [S.caseB, 1070, 'right skill unopened:', 'can still pass', 'pass', false],
            ] as [(typeof S)['clock'], number, string, string, 'pass' | 'fail', boolean][]
          ).map(([c, x, a, b, kind, opened], k) => {
            const u = smooth(g(c));
            if (u <= 0.01) return null;
            const side = k === 0 ? -1 : 1;
            const gx = gp.x + side * (r * goldBig + 6);
            const ex = x - side * 150;
            return (
              <g key={k} opacity={u} transform={`translate(${side * (1 - u) * -30},0)`}>
                <path d={`M${gx},${gp.y} L${lerp(gx, ex, u)},${gp.y}`} stroke={GOLD} strokeWidth={2.5} strokeDasharray="6 6" />
                {/* a tiny pool card: the gold skill, opened or not */}
                <circle cx={x - 46} cy={210} r={20} fill={`url(#${ID}-${opened ? 'dotlit' : 'dot'})`} stroke={GOLD} strokeWidth={4} />
                {!opened && <circle cx={x + 6} cy={214} r={16} fill={`url(#${ID}-dotlit)`} />}
                <Agent x={opened ? x - 40 : x + 12} y={opened ? 216 : 220} s={0.9} />
                <Stamp x={x + 70} y={204} r={30} kind={kind} />
                <Label x={x} y={300} text={a} size={28} anchor="middle" />
                <Label x={x} y={340} text={b} size={34} weight={800} anchor="middle" color={kind === 'fail' ? FAIL : GREEN} />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
