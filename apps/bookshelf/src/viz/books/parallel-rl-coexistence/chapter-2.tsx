// The Geometry of Coexistence, chapter 2: one compass of update arrows from W_base — long, dense and alike under SFT,
// two orders of magnitude smaller under RL, then normalised into task axes at right angles.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Arrow,
  Badge,
  CastDefs,
  DIM,
  GOLD,
  Glow,
  INK,
  Label,
  MATH,
  Pearl,
  RL,
  SFT,
  SOFT,
  TASKS,
  WHITE,
  WeightGrid,
  clamp01,
  lerp,
  mix,
  mono,
  pickCells,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'parallel-rl-coexistence-2';
const DEG = Math.PI / 180;

// ── the compass ─────────────────────────────────────────────────────────
const C1 = { x: 410, y: 330 };
const C2 = { x: 500, y: 300 };
const R1 = 250;
const R2 = 225;
// SFT arrows, Math, Science, Logic, Code (a sketch of directions; lengths stand for the 7.4 average)
const SFT_LEN = [236, 222, 246, 214];
const AVG_LEN = SFT_LEN.reduce((a, b) => a + b, 0) / 4; // 270 px stands for 7.4
const RL_LEN = (AVG_LEN * 0.03) / 7.4; // ≈ 1.1 px
const A_GROW = [-14, -36, -2, -50];
const A_TIGHT = [-16, -27, -8, -36];
const A_OPP = [7, -30, -9, -148]; // Math and Code 155° apart
const A_BUNDLE = [-12, -58, 8, -35];
const L2 = 205;
// 3D task axes: Math x, Logic up, Science depth. Code is a fourth direction that cannot be drawn in 3D.
const AXES: [number, number, number][] = [
  [1, 0, 0],
  [0, 0, 1],
  [0, 1, 0],
  [0, 0, 0],
];
function project(v: [number, number, number], yaw: number, pitch: number): [number, number] {
  const [x, y, z] = v;
  const X = x * Math.cos(yaw) - z * Math.sin(yaw);
  const Zp = x * Math.sin(yaw) + z * Math.cos(yaw);
  const Y = y * Math.cos(pitch) - Zp * Math.sin(pitch);
  return [X, -Y];
}

// ── weight grids: lit = changed by more than 1e-5 ─────────────────────────
const SFT_LIT = pickCells(21, 93);
const RL_LIT = pickCells(22, 20);
const rankIn = (list: number[]) => {
  const m = new Map<number, number>();
  list.forEach((c, k) => m.set(c, k));
  return m;
};
const SFT_RANK = rankIn(SFT_LIT);
const RL_RANK = rankIn(RL_LIT);

// ── the adapter: B (10×2) times A (2×10) ──────────────────────────────────
const loraRand = mulberry32(5);
const B = Array.from({ length: 10 }, () => [loraRand() * 2 - 1, loraRand() * 2 - 1]);
const Am = Array.from({ length: 2 }, () => Array.from({ length: 10 }, () => loraRand() * 2 - 1));
const PROD = Array.from({ length: 100 }, (_, i) => {
  const r = Math.floor(i / 10);
  const c = i % 10;
  return B[r][0] * Am[0][c] + B[r][1] * Am[1][c];
});
const PMAX = Math.max(...PROD.map(Math.abs));
const SQ = { x: 1040, y: 360, size: 170 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  const intro = c('intro');
  const baseLbl = c('baseLbl');
  const mathDot = c('mathDot');
  const mathArrow = c('mathArrow');
  const updLbl = c('updLbl');
  const loraIn = c('loraIn');
  const mult = c('mult');
  const scaleU = c('scaleU');
  const collapse = c('collapse');
  const others = c('others');
  const sftBadge = c('sftBadge');
  const ruler = c('ruler');
  const dense = c('dense');
  const denseOut = c('denseOut');
  const align = c('align');
  const alike = c('alike');
  const opp = c('opp');
  const oppLbl = c('oppLbl');
  const key = c('key');
  const neg = c('neg');
  const keyOut = c('keyOut');
  const rl = c('rl');
  const rulerMove = c('rulerMove');
  const contract = c('contract');
  const rlRuler = c('rlRuler');
  const ratio = c('ratio');
  const out4 = c('out4');
  const compass = c('compass', 1);
  const move = c('move');
  const rlGrid = c('rlGrid');
  const rlSlide = c('rlSlide');
  const sftGrid = c('sftGrid');
  const gridsOut = c('gridsOut');
  const norm = c('norm');
  const normLbl = c('normLbl');
  const sep = c('sep');
  const angleLbl = c('angleLbl');
  const out6 = c('out6');
  const normTag = c('normTag');
  const cosTag = c('cosTag');
  const tagsOut = c('tagsOut');
  const small = c('small');
  const words = [c('w0'), c('w1'), c('w2')];
  const room = c('room');
  const why = c('why');

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — subtract the base: the update vector
  tl.tween(intro, 1, { at: 0, dur: 1.0, ease: ease.move });
  tl.tween(mathDot, 1, { at: voice.on(0, 'subtract'), dur: 0.6, ease: ease.pop });
  tl.tween(baseLbl, 1, { at: voice.on(0, 'base') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mathArrow, 1, { at: voice.on(0, 'task’s') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(updLbl, 1, { at: voice.on(0, 'update vector'), dur: 0.5, ease: ease.enter });
  tl.tween(updLbl, 0, { at: voice.at(1) + 1.4, dur: 0.5, ease: ease.enter });

  // 1 — the adapter: B · A, times the scale
  tl.tween(loraIn, 1, { at: voice.on(1, 'low-rank'), dur: 0.7, ease: ease.enter });
  tl.tween(mult, 1, { at: voice.on(1, 'multiplying') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(scaleU, 1, { at: voice.on(1, 'applying') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(collapse, 1, { at: voice.end(1) + 0.1, dur: 0.85, ease: ease.move });

  // 2 — four supervised arrows: large, dense, aligned
  tl.tween(sftBadge, 1, { at: voice.on(2, 'supervised'), dur: 0.5, ease: ease.pop });
  tl.tween(others, 1, { at: voice.on(2, 'four') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.on(2, 'large') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(dense, 1, { at: voice.on(2, 'dense') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(align, 1, { at: voice.on(2, 'strongly aligned') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(alike, 1, { at: voice.on(2, 'strongly aligned') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(denseOut, 1, { at: voice.at(3) + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(alike, 0, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.enter });

  // 3 — Math and Code point opposite ways; cosine goes negative
  tl.tween(opp, 1, { at: voice.on(3, 'opposite') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(oppLbl, 1, { at: voice.on(3, 'opposite') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: voice.on(3, 'cosine') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(neg, 1, { at: voice.on(3, 'negative') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(keyOut, 1, { at: voice.end(3) + 1.6, dur: 0.6, ease: ease.enter });

  // 4 — switch to RL: the compass contracts ~250×
  tl.tween(rulerMove, 1, { at: voice.on(4, 'Switch') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(rl, 1, { at: voice.on(4, 'reinforcement') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(contract, 1, { at: voice.on(4, 'contracts') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(rlRuler, 1, { at: voice.on(4, 'contracts') + 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(ratio, 1, { at: voice.on(4, 'two orders') - 0.05, dur: 0.6, ease: ease.pop });

  // 5 — one fifth lit, against 93%
  tl.tween(out4, 1, { at: voice.on(5, 'one fifth') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(compass, 0, { at: voice.on(5, 'one fifth') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rlGrid, 1, { at: voice.on(5, 'one fifth') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(rlSlide, 1, { at: voice.on(5, 'compared') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(sftGrid, 1, { at: voice.on(5, 'ninety-three') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(gridsOut, 1, { at: voice.end(5) + 0.25, dur: 0.6, ease: ease.enter });
  tl.set(move, 1, voice.end(5) + 0.5);

  // 6 — normalise: direction only; they separate into task axes
  tl.tween(compass, 1, { at: voice.end(5) + 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(norm, 1, { at: voice.on(6, 'Normalize') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(normLbl, 1, { at: voice.on(6, 'direction'), dur: 0.5, ease: ease.enter });
  tl.tween(sep, 1, { at: voice.on(6, 'separate') - 0.05, dur: 1.5, ease: ease.move });
  tl.tween(angleLbl, 1, { at: voice.on(6, 'orthogonal') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(normLbl, 0, { at: voice.on(6, 'separate') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(out6, 1, { at: voice.on(7, 'update norm') - 0.6, dur: 0.5, ease: ease.enter });

  // 7 — the two tests the code records
  tl.tween(normTag, 1, { at: voice.on(7, 'update norm') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(cosTag, 1, { at: voice.on(7, 'pairwise cosine') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tagsOut, 1, { at: voice.end(7) + 0.5, dur: 0.5, ease: ease.enter });

  // 8 — small, sparse, nearly orthogonal; why?
  tl.tween(small, 1, { at: voice.on(8, 'Small') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(words[0], 1, { at: voice.on(8, 'Small') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(words[1], 1, { at: voice.on(8, 'sparse') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(words[2], 1, { at: voice.on(8, 'nearly orthogonal') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(room, 1, { at: voice.on(8, 'room') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(why, 1, { at: voice.on(8, 'why') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, life, intro, baseLbl, mathDot, mathArrow, updLbl, loraIn, mult, scaleU, collapse, others, sftBadge, ruler, dense,
    denseOut, align, alike, opp, oppLbl, key, neg, keyOut, rl, rulerMove, contract, rlRuler, ratio, out4, compass, move,
    rlGrid, rlSlide, sftGrid, gridsOut, norm, normLbl, sep, angleLbl, out6, normTag, cosTag, tagsOut, small, words, room,
    why,
  };
}
const scene = buildScene();

function Sub({ base, sub, size }: { base: string; sub: string; size: number }) {
  return (
    <>
      <tspan>{base}</tspan>
      <tspan fontSize={size * 0.62} dy={size * 0.22}>
        {sub}
      </tspan>
      <tspan dy={-size * 0.22}> </tspan>
    </>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const intro = g(scene.intro);
  const mathArrow = g(scene.mathArrow);
  const others = g(scene.others);
  const align = g(scene.align);
  const opp = g(scene.opp);
  const contract = g(scene.contract);
  const norm = g(scene.norm);
  const sep = g(scene.sep);
  const small = g(scene.small);
  const collapse = g(scene.collapse);
  const compassOp = g(scene.compass);
  const C = g(scene.move) > 0 ? C2 : C1;
  const yaw = 0.78 + 0.13 * Math.sin(Math.max(0, life - 47) * 0.35);
  const pitch = 0.42;

  // where each arrow's tip is, relative to W_base
  const tips = TASKS.map((_, i) => {
    const sway = 1.2 * Math.sin(life * 0.8 + i * 1.7);
    const a = lerp(lerp(A_GROW[i], A_TIGHT[i], smooth(align)), A_OPP[i], smooth(opp)) + sway * (1 - contract);
    const len = SFT_LEN[i] * lerp(1, RL_LEN / AVG_LEN, smooth(contract));
    let x = Math.cos(a * DEG) * len;
    let y = Math.sin(a * DEG) * len;
    if (norm > 0) {
      const bx = Math.cos(A_BUNDLE[i] * DEG) * L2;
      const by = Math.sin(A_BUNDLE[i] * DEG) * L2;
      x = lerp(x, bx, smooth(norm));
      y = lerp(y, by, smooth(norm));
    }
    if (sep > 0) {
      const [px, py] = project(AXES[i], yaw, pitch);
      x = lerp(x, px * L2, smooth(sep));
      y = lerp(y, py * L2, smooth(sep));
    }
    const k = lerp(1, 0.62, smooth(small));
    return [x * k, y * k] as [number, number];
  });
  const shown = TASKS.map((_, i) => (i === 0 ? smooth(mathArrow) : clamp01(others * 1.5 - (i - 1) * 0.25)));
  const codeDot = smooth(sep);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-face`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.06} />
          <stop offset="80%" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0.07} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${UID}-vignette)`} />

      {/* the last chapter's weights fold into W_base */}
      {intro < 1 && (
        <WeightGrid x={lerp(640, C1.x, smooth(intro))} y={lerp(250, C1.y, smooth(intro))} size={250} scale={lerp(1, 0.05, smooth(intro))} opacity={1 - smooth(intro) * 0.6} life={life} />
      )}

      {/* room to coexist */}
      {g(scene.room) > 0 && (
        <g opacity={g(scene.room)}>
          <circle cx={C.x} cy={C.y} r={lerp(40, R2, smooth(g(scene.room)))} fill={RL} opacity={0.07} />
          <circle cx={C.x} cy={C.y} r={lerp(40, R2, smooth(g(scene.room)))} fill="none" stroke={RL} strokeWidth={2.5} opacity={0.7} />
          <Label x={C.x} y={C.y + R2 - 30} size={28} color={RL} weight={700}>
            room to coexist
          </Label>
        </g>
      )}

      {compassOp > 0 && (
        <g opacity={compassOp}>
          {(() => {
            const R = g(scene.move) > 0 ? R2 : R1;
            const spin = life * 1.5;
            const ticks = [];
            for (let k = 0; k < 72; k++) {
              const a = (k * 5 + spin) * DEG;
              const major = k % 6 === 0;
              const r0 = R - (major ? 16 : 8);
              ticks.push(
                <line key={k} x1={C.x + Math.cos(a) * r0} y1={C.y + Math.sin(a) * r0} x2={C.x + Math.cos(a) * R} y2={C.y + Math.sin(a) * R} stroke={DIM} strokeWidth={major ? 2.5 : 1.5} opacity={major ? 0.5 : 0.28} />,
              );
            }
            const show = clamp01((intro - 0.3) / 0.7);
            return (
              <g opacity={show}>
                <circle cx={C.x} cy={C.y} r={R} fill={`url(#${UID}-face)`} />
                <circle cx={C.x} cy={C.y} r={R} fill="none" stroke={DIM} strokeWidth={2} opacity={0.35} />
                <circle cx={C.x} cy={C.y} r={R * 0.5} fill="none" stroke={DIM} strokeWidth={1} opacity={0.16} strokeDasharray="2 8" />
                {ticks}
              </g>
            );
          })()}
          {/* the arrows */}
          {TASKS.map((t, i) => {
            const u = shown[i];
            if (u <= 0) return null;
            if (i === 3 && codeDot > 0.98) return null;
            const [tx, ty] = tips[i];
            const fade = i === 3 ? 1 - codeDot : 1;
            const w = lerp(9, 7, norm);
            return (
              <Arrow key={t.key} x1={C.x} y1={C.y} x2={C.x + tx * u} y2={C.y + ty * u} color={t.color} width={w} opacity={fade} />
            );
          })}
          {/* names beside the tips */}
          {TASKS.map((t, i) => {
            const u = shown[i];
            if (u < 0.6) return null;
            const [tx, ty] = tips[i];
            const len = Math.hypot(tx, ty);
            if (i === 3 && codeDot > 0.02) return null;
            const op = clamp01((len - 20) / 30) * clamp01((u - 0.6) / 0.4);
            if (op <= 0) return null;
            const ux = tx / len;
            const uy = ty / len;
            const lx = C.x + tx + ux * 30;
            const ly = C.y + ty + uy * 26 + 10;
            return (
              <Label key={t.key} x={lx} y={ly} size={30} color={t.color} weight={800} anchor={ux < -0.3 ? 'end' : ux > 0.3 ? 'start' : 'middle'} opacity={op}>
                {t.name}
              </Label>
            );
          })}
          {/* Code: a fourth direction, at right angles to all three */}
          {codeDot > 0 && (
            <g opacity={codeDot}>
              <circle cx={C.x} cy={C.y} r={lerp(14, 30, small)} fill="none" stroke={TASKS[3].color} strokeWidth={4} opacity={0.95} />
              <circle cx={C.x} cy={C.y} r={6} fill={TASKS[3].color} />
              <Label x={C.x - 44} y={C.y - 52} size={28} color={TASKS[3].color} weight={800} anchor="end">
                Code
              </Label>
              <Label x={C.x - 44} y={C.y - 24} size={22} color={SOFT} weight={500} anchor="end">
                a 4th direction
              </Label>
            </g>
          )}
          {/* the right angle between Math and Logic */}
          {sep > 0.6 && (
            (() => {
              const k = lerp(1, 0.62, smooth(small));
              const m = 30 * k;
              const [ax, ay] = project([1, 0, 0], yaw, pitch);
              const [bx, by] = project([0, 1, 0], yaw, pitch);
              const p1 = [C.x + ax * m, C.y + ay * m];
              const p2 = [C.x + (ax + bx) * m, C.y + (ay + by) * m];
              const p3 = [C.x + bx * m, C.y + by * m];
              return (
                <path d={`M${p1[0]},${p1[1]} L${p2[0]},${p2[1]} L${p3[0]},${p3[1]}`} fill="none" stroke={WHITE} strokeWidth={3} opacity={clamp01((sep - 0.6) / 0.4)} />
              );
            })()
          )}
          <Pearl x={C.x} y={C.y} r={13} uid={UID} opacity={intro > 0.6 ? clamp01((intro - 0.6) / 0.4) : 0} />
          {g(scene.baseLbl) > 0 && (
            <text x={codeDot > 0.5 ? C.x : C.x - 22} y={codeDot > 0.5 ? C.y + 62 : C.y + 44} fontSize={30} fontWeight={700} fill={WHITE} textAnchor={codeDot > 0.5 ? 'middle' : 'end'} fontFamily="Georgia, serif" fontStyle="italic" opacity={g(scene.baseLbl) * Math.abs(1 - 2 * codeDot)} stroke="#0a0e1a" strokeWidth={4} paintOrder="stroke">
              <Sub base="W" sub="base" size={30} />
            </text>
          )}
          {/* magnifier on the contracted compass */}
          {contract > 0.6 && norm < 1 && (
            <g opacity={clamp01((contract - 0.6) / 0.4) * (1 - norm)}>
              <circle cx={C.x} cy={C.y} r={46} fill="#0b1020" fillOpacity={0.3} stroke={RL} strokeWidth={3} />
              <line x1={C.x + 33} y1={C.y + 33} x2={C.x + 62} y2={C.y + 62} stroke={RL} strokeWidth={7} strokeLinecap="round" />
              {TASKS.map((t, i) => {
                const a = A_OPP[i] * DEG + Math.sin(i * 2.1) * 0.6;
                return <Arrow key={i} x1={C.x} y1={C.y} x2={C.x + Math.cos(a) * 30} y2={C.y + Math.sin(a) * 30} color={t.color} width={3} glow={false} />;
              })}
            </g>
          )}
        </g>
      )}

      {/* the Math checkpoint dot, before its arrow */}
      {g(scene.mathDot) > 0 && mathArrow < 1 && (
        <g>
          <Pearl x={C1.x + tips[0][0]} y={C1.y + tips[0][1]} r={11 * g(scene.mathDot)} color={MATH} uid={UID} />
          {mathArrow <= 0 && (
            <Label x={C1.x + tips[0][0] + 26} y={C1.y + tips[0][1] + 10} size={30} color={MATH} weight={800} anchor="start" opacity={g(scene.mathDot)}>
              Math
            </Label>
          )}
        </g>
      )}
      {g(scene.updLbl) > 0 && (
        <g opacity={g(scene.updLbl)}>
          <g transform={`translate(${C1.x + tips[0][0] * 0.5},${C1.y + tips[0][1] * 0.5 - 22}) rotate(${Math.atan2(tips[0][1], tips[0][0]) / DEG})`}>
            <Label x={0} y={0} size={26} color={WHITE} weight={600}>
              update vector
            </Label>
          </g>
          <text x={C1.x + 140} y={C1.y + 130} fontSize={32} fill={INK} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" stroke="#0a0e1a" strokeWidth={4} paintOrder="stroke">
            <tspan>ΔW = </tspan>
            <Sub base="W" sub="Math" size={32} />
            <tspan> − </tspan>
            <Sub base="W" sub="base" size={32} />
          </text>
        </g>
      )}

      {/* ── the adapter ──────────────────────────────────────────────── */}
      {g(scene.loraIn) > 0 && collapse < 1 && (
        (() => {
          const op = g(scene.loraIn);
          const m = smooth(g(scene.mult));
          const sc = smooth(g(scene.scaleU));
          const cu = smooth(collapse);
          const tipX = C1.x + tips[0][0];
          const tipY = C1.y + tips[0][1];
          const sqx = lerp(SQ.x, tipX, cu);
          const sqy = lerp(SQ.y, tipY, cu);
          const size = SQ.size * lerp(1, 0.08, cu);
          const pitch = SQ.size / 10;
          const x0 = SQ.x - SQ.size / 2;
          const y0 = SQ.y - SQ.size / 2;
          const bOff = lerp(-44, -6, m);
          const aOff = lerp(-34, -6, m);
          const factorOp = op * (1 - smooth(clamp01((g(scene.mult) - 0.6) / 0.4)));
          return (
            <g>
              <Label x={SQ.x - 30} y={150} size={26} color={WHITE} weight={700} opacity={op * (1 - cu)}>
                LoRA adapter: small add-on weights
              </Label>
              {/* B: 10 × 2 */}
              {factorOp > 0 && (
                <g opacity={factorOp}>
                  {B.map((row, r) =>
                    row.map((v, k) => (
                      <rect key={`b${r}${k}`} x={x0 + bOff - 2 * pitch + k * pitch + 1} y={y0 + r * pitch + 1} width={pitch - 2} height={pitch - 2} rx={3} fill={mix('#2a3346', MATH, 0.3 + 0.7 * Math.abs(v))} />
                    )),
                  )}
                  {Am.map((row, k) =>
                    row.map((v, cc) => (
                      <rect key={`a${k}${cc}`} x={x0 + cc * pitch + 1} y={y0 + aOff - 2 * pitch + k * pitch + 1} width={pitch - 2} height={pitch - 2} rx={3} fill={mix('#2a3346', MATH, 0.3 + 0.7 * Math.abs(v))} />
                    )),
                  )}
                  <Label x={x0 + bOff - 2 * pitch - 18} y={SQ.y + 10} size={32} color={MATH} weight={800} anchor="end" family="Georgia, serif">
                    B
                  </Label>
                  <Label x={SQ.x} y={y0 + aOff - 2 * pitch - 14} size={32} color={MATH} weight={800} family="Georgia, serif">
                    A
                  </Label>
                </g>
              )}
              {/* the product B·A, then scaled */}
              {m > 0 && (
                <g opacity={1 - cu * 0.3}>
                  {PROD.map((v, i) => {
                    const r = Math.floor(i / 10);
                    const cc = i % 10;
                    const diag = (r + cc) / 18;
                    const u = clamp01(m * 1.8 - diag * 0.8);
                    if (u <= 0) return null;
                    const mag = Math.abs(v) / PMAX;
                    const lit = u * lerp(0.35 + 0.35 * mag, 0.45 + 0.55 * mag, sc);
                    const p = size / 10;
                    return (
                      <rect key={i} x={sqx - size / 2 + cc * p + p * 0.06} y={sqy - size / 2 + r * p + p * 0.06} width={p * 0.88} height={p * 0.88} rx={p * 0.18} fill={mix('#2a3346', v >= 0 ? MATH : GOLD, lit)} />
                    );
                  })}
                </g>
              )}
              {sc > 0 && (
                <g opacity={sc * (1 - cu)}>
                  <Glow x={SQ.x} y={SQ.y} r={150} color={MATH} opacity={0.6} />
                  <text x={SQ.x} y={SQ.y + SQ.size / 2 + 62} fontSize={34} fill={INK} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" stroke="#0a0e1a" strokeWidth={4} paintOrder="stroke">
                    ΔW = (α ÷ r) · B · A
                  </text>
                </g>
              )}
            </g>
          );
        })()
      )}

      {/* SFT / RL badge */}
      {g(scene.sftBadge) > 0 && g(scene.out4) < 1 && (
        <g opacity={1 - g(scene.out4)}>
          <Badge x={C1.x} y={110} kind="SFT" opacity={g(scene.sftBadge) * (1 - g(scene.rl))} scale={lerp(1, 0.6, g(scene.rl))} />
          <Badge x={C1.x} y={110} kind="RL" opacity={g(scene.rl)} scale={lerp(0.6, 1, g(scene.rl))} />
        </g>
      )}

      {/* the ruler: average SFT arrow length, then the SFT-vs-RL comparison */}
      {g(scene.ruler) > 0 && g(scene.out4) < 1 && (
        (() => {
          const mv = smooth(g(scene.rulerMove));
          const x0 = lerp(C1.x, 820, mv);
          const y = lerp(492, 250, mv);
          const len = AVG_LEN * smooth(g(scene.ruler));
          const op = 1 - g(scene.out4);
          return (
            <g opacity={op}>
              <line x1={x0} y1={y} x2={x0 + len} y2={y} stroke={SFT} strokeWidth={10} strokeLinecap="round" />
              <line x1={x0} y1={y} x2={x0 + len} y2={y} stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.35} />
              {Array.from({ length: 8 }, (_, k) => (
                <line key={k} x1={x0 + (len * k) / 7.4} y1={y - 14} x2={x0 + (len * k) / 7.4} y2={y - 6} stroke={SFT} strokeWidth={2} opacity={k / 7.4 <= 1 ? 0.8 : 0} />
              ))}
              <Label x={x0} y={y - 22} size={26} color={SFT} weight={700} anchor="start" opacity={1 - mv}>
                average arrow length 7.4
              </Label>
              <Label x={x0} y={y - 26} size={30} color={SFT} weight={800} anchor="start" opacity={mv}>
                SFT  7.4
              </Label>
              <Label x={x0} y={y - 74} size={24} color={SOFT} weight={600} anchor="start" opacity={mv}>
                average update norm
              </Label>
            </g>
          );
        })()
      )}
      {g(scene.rlRuler) > 0 && g(scene.out4) < 1 && (
        <g opacity={g(scene.rlRuler) * (1 - g(scene.out4))}>
          <line x1={820} y1={340} x2={820 + RL_LEN} y2={340} stroke={RL} strokeWidth={10} strokeLinecap="round" />
          <circle cx={820} cy={340} r={34} fill="none" stroke={RL} strokeWidth={3} />
          <line x1={844} y1={364} x2={866} y2={386} stroke={RL} strokeWidth={6} strokeLinecap="round" />
          <Label x={876} y={352} size={30} color={RL} weight={800} anchor="start">
            RL  3×10⁻²
          </Label>
        </g>
      )}
      {g(scene.ratio) > 0 && g(scene.out4) < 1 && (
        <g opacity={g(scene.ratio) * (1 - g(scene.out4))}>
          <Label x={812} y={462} size={34} color={INK} weight={800} anchor="start" family={mono}>
            7.4 ÷ (3×10⁻²) ≈ 250×
          </Label>
        </g>
      )}

      {/* dense: Math's weights under SFT */}
      {g(scene.dense) > 0 && g(scene.denseOut) < 1 && (
        <g opacity={1 - g(scene.denseOut)}>
          <WeightGrid
            x={1010}
            y={300}
            size={230}
            life={life}
            opacity={clamp01(g(scene.dense) * 3)}
            paint={(i) => {
              const r = SFT_RANK.get(i);
              if (r === undefined) return null;
              return { color: MATH, u: clamp01(g(scene.dense) * (93 + 20) / 20 - r / 20) };
            }}
          />
          <Label x={1010} y={466} size={28} color={WHITE} weight={700}>
            most weights changed
          </Label>
        </g>
      )}
      {g(scene.alike) > 0 && (
        <Label x={C1.x + 170} y={C1.y + 80} size={26} color={SOFT} weight={600} opacity={g(scene.alike)}>
          arrows mostly alike
        </Label>
      )}

      {/* Math and Code: opposite */}
      {g(scene.oppLbl) > 0 && g(scene.keyOut) < 1 && (
        (() => {
          const op = g(scene.oppLbl) * (1 - g(scene.keyOut));
          const a0 = A_OPP[3] * DEG;
          const a1 = A_OPP[0] * DEG;
          const r = 84;
          const p0 = [C1.x + Math.cos(a0) * r, C1.y + Math.sin(a0) * r];
          const p1 = [C1.x + Math.cos(a1) * r, C1.y + Math.sin(a1) * r];
          return (
            <g opacity={op}>
              <path d={`M${p0[0]},${p0[1]} A${r},${r} 0 0 1 ${p1[0]},${p1[1]}`} fill="none" stroke={SFT} strokeWidth={3} strokeDasharray="6 6" />
              <Label x={C1.x} y={C1.y - r - 22} size={28} color={SFT} weight={700}>
                opposite
              </Label>
              {g(scene.neg) > 0 && (
                <Label x={C1.x + 2} y={C1.y - r + 14} size={52 * lerp(1.4, 1, g(scene.neg))} color={SFT} weight={900} opacity={g(scene.neg)}>
                  −
                </Label>
              )}
            </g>
          );
        })()
      )}
      {/* cosine key */}
      {g(scene.key) > 0 && g(scene.keyOut) < 1 && (
        (() => {
          const op = g(scene.key) * (1 - g(scene.keyOut));
          const xa = 860;
          const xb = 1180;
          const y = 300;
          const n = g(scene.neg);
          return (
            <g opacity={op}>
              <Label x={(xa + xb) / 2} y={y - 50} size={30} color={WHITE} weight={700}>
                cosine
              </Label>
              {n > 0 && <rect x={xa} y={y - 12} width={((xb - xa) / 2) * smooth(n)} height={24} rx={12} fill={SFT} opacity={0.55} />}
              <line x1={xa} y1={y} x2={xb} y2={y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
              {[xa, (xa + xb) / 2, xb].map((x, k) => (
                <line key={k} x1={x} y1={y - 12} x2={x} y2={y + 12} stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
              ))}
              <Label x={xa} y={y + 46} size={28} color={WHITE} weight={700} family={mono}>−1</Label>
              <Label x={(xa + xb) / 2} y={y + 46} size={28} color={WHITE} weight={700} family={mono}>0</Label>
              <Label x={xb} y={y + 46} size={28} color={WHITE} weight={700} family={mono}>+1</Label>
              <Label x={xa} y={y + 78} size={22} color={SOFT} weight={500}>opposite</Label>
              <Label x={(xa + xb) / 2} y={y + 78} size={22} color={SOFT} weight={500}>unrelated</Label>
              <Label x={xb} y={y + 78} size={22} color={SOFT} weight={500}>same way</Label>
            </g>
          );
        })()
      )}

      {/* ── 93% against 20% ──────────────────────────────────────────── */}
      {g(scene.rlGrid) > 0 && g(scene.gridsOut) < 1 && (
        (() => {
          const op = 1 - g(scene.gridsOut);
          const sl = smooth(g(scene.rlSlide));
          const rx = lerp(640, 850, sl);
          const sg = g(scene.sftGrid);
          return (
            <g opacity={op}>
              <WeightGrid
                x={rx}
                y={290}
                size={230}
                life={life}
                opacity={clamp01(g(scene.rlGrid) * 3)}
                paint={(i) => {
                  const r = RL_RANK.get(i);
                  if (r === undefined) return null;
                  return { color: MATH, u: clamp01(g(scene.rlGrid) * 26 / 6 - r / 6) };
                }}
              />
              <Badge x={rx} y={130} kind="RL" opacity={clamp01(g(scene.rlGrid) * 2)} />
              <Label x={rx} y={482} size={84} color={RL} weight={800} family={mono} opacity={clamp01(g(scene.rlGrid) * 2)}>
                20%
              </Label>
              {sg > 0 && (
                <g>
                  <WeightGrid
                    x={430}
                    y={290}
                    size={230}
                    life={life}
                    opacity={clamp01(sg * 3)}
                    paint={(i) => {
                      const r = SFT_RANK.get(i);
                      if (r === undefined) return null;
                      return { color: MATH, u: clamp01(sg * (93 + 20) / 20 - r / 20) };
                    }}
                  />
                  <Badge x={430} y={130} kind="SFT" opacity={clamp01(sg * 2)} />
                  <Label x={430} y={482} size={84} color={SFT} weight={800} family={mono} opacity={clamp01(sg * 2)}>
                    93%
                  </Label>
                </g>
              )}
              <Label x={640} y={540} size={24} color={SOFT} weight={500} opacity={clamp01(g(scene.rlGrid) * 2)}>
                lit = changed by more than 10⁻⁵
              </Label>
            </g>
          );
        })()
      )}

      {/* ── direction only; the measured angle ────────────────────────── */}
      {g(scene.normLbl) > 0 && (
        <Label x={830} y={300} size={28} color={SOFT} weight={600} anchor="start" opacity={g(scene.normLbl)}>
          length ignored, direction only
        </Label>
      )}
      {g(scene.angleLbl) > 0 && g(scene.out6) < 1 && (
        <g opacity={g(scene.angleLbl) * (1 - g(scene.out6))}>
          <Label x={830} y={210} size={28} color={WHITE} weight={700} anchor="start">
            Math vs Logic
          </Label>
          <Label x={830} y={280} size={56} color={WHITE} weight={800} anchor="start" family={mono}>
            89.9987°
          </Label>
          <Label x={830} y={336} size={26} color={SOFT} weight={600} anchor="start">
            vs Science: 90.11° and 90.10°
          </Label>
          <Label x={830} y={400} size={28} color={WHITE} weight={700} anchor="start">
            average cosine ≈ 10⁻⁵ (paper)
          </Label>
        </g>
      )}
      {g(scene.angleLbl) > 0 && g(scene.tagsOut) < 1 && (
        <Label x={C2.x} y={C2.y + R2 + 34} size={24} color={SOFT} weight={500} opacity={g(scene.angleLbl) * (1 - g(scene.tagsOut))}>
          3D view of three tasks: each pair is about 90° apart
        </Label>
      )}

      {/* ── the two tests ────────────────────────────────────────────── */}
      {(() => {
        const out = g(scene.tagsOut);
        if (out >= 1) return null;
        const nt = g(scene.normTag);
        const ct = g(scene.cosTag);
        const k = lerp(1, 0.62, smooth(small));
        const [mx, my] = tips[0];
        const [lx, ly] = tips[2];
        const len = Math.hypot(mx, my);
        const px = (-my / len) * 22;
        const py = (mx / len) * 22;
        return (
          <g opacity={1 - out}>
            {nt > 0 && (
              <g opacity={nt}>
                <line x1={C2.x + px} y1={C2.y + py} x2={C2.x + px + mx * smooth(nt)} y2={C2.y + py + my * smooth(nt)} stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
                {Array.from({ length: 6 }, (_, j) => {
                  const f = (j / 5) * smooth(nt);
                  return <line key={j} x1={C2.x + px + mx * f} y1={C2.y + py + my * f} x2={C2.x + px * 1.5 + mx * f} y2={C2.y + py * 1.5 + my * f} stroke={GOLD} strokeWidth={2.5} />;
                })}
                <rect x={830} y={200} width={170} height={50} rx={10} fill={GOLD} opacity={0.14} />
                <rect x={830} y={200} width={170} height={50} rx={10} fill="none" stroke={GOLD} strokeWidth={2.5} />
                <Label x={915} y={235} size={28} color={GOLD} weight={700} family={mono} halo={false}>
                  l2_norm
                </Label>
                <Label x={830} y={286} size={24} color={SOFT} weight={500} anchor="start">
                  length of one arrow
                </Label>
              </g>
            )}
            {ct > 0 && (
              <g opacity={ct}>
                {(() => {
                  const r = 64 * k;
                  const a0 = Math.atan2(my, mx);
                  const a1 = Math.atan2(ly, lx);
                  let d = a1 - a0;
                  while (d > Math.PI) d -= 2 * Math.PI;
                  while (d < -Math.PI) d += 2 * Math.PI;
                  const steps = 24;
                  const pts = Array.from({ length: steps + 1 }, (_, j) => {
                    const a = a0 + (d * j * smooth(ct)) / steps;
                    return `${C2.x + Math.cos(a) * r},${C2.y + Math.sin(a) * r}`;
                  });
                  return <polyline points={pts.join(' ')} fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />;
                })()}
                <rect x={830} y={340} width={290} height={50} rx={10} fill={GOLD} opacity={0.14} />
                <rect x={830} y={340} width={290} height={50} rx={10} fill="none" stroke={GOLD} strokeWidth={2.5} />
                <Label x={975} y={375} size={28} color={GOLD} weight={700} family={mono} halo={false}>
                  cosine_similarity
                </Label>
                <Label x={830} y={426} size={24} color={SOFT} weight={500} anchor="start">
                  how alike two arrows are
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* ── small · sparse · nearly orthogonal ─────────────────────────── */}
      {(() => {
        const ys = [170, 270, 370];
        const names = ['small', 'sparse', 'nearly orthogonal'];
        return names.map((n, i) => {
          const u = g(scene.words[i]);
          if (u <= 0) return null;
          return (
            <g key={n} opacity={u}>
              <Label x={lerp(880, 860, u)} y={ys[i] + 14} size={40} color={RL} weight={800} anchor="start">
                {n}
              </Label>
              {i === 1 && (
                <WeightGrid
                  x={1100}
                  y={ys[i]}
                  size={84}
                  life={life}
                  frame={false}
                  paint={(c) => (RL_RANK.has(c) ? { color: MATH, u: 1 } : null)}
                />
              )}
            </g>
          );
        });
      })()}
      {g(scene.why) > 0 && (
        <Label x={860} y={476} size={36} color={WHITE} weight={700} anchor="start" opacity={g(scene.why)}>
          why does RL do this?
        </Label>
      )}
    </g>
  );
}
export const vizScene = () => scene;
