// Scaling the Horizon, chapter 3: one orange 35B disc at the centre. It swallows long trajectories (stage 1), forks
// into four same-size teachers (stage 2), comes back as one student graded by them (stage 3); a close-up of one
// grade keeps only the teacher's top tokens; six domains pull on it evenly; set beside a giant, the whole recipe
// stays at 35B; and it ends as one student with its four teachers, turned toward the next chapter's ledger.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AgentDisc,
  CastDefs,
  Check,
  Cross,
  DOMAIN,
  GiantDisc,
  Glow,
  LOSS,
  MUTED,
  ORANGE,
  ORANGE_LIT,
  SLATE,
  SUNFLOWER,
  TEXT,
  TreeIcon,
  Txt,
  WIN,
  bump,
  clamp01,
  lerp,
  life,
  popIn,
  smooth,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-small-giants-3';
const D = voice.duration;

// ───────────────────────── the words that move things ─────────────────────────
const T = {
  sft: voice.on(0, 'supervised'),
  hundredK: voice.on(0, 'one hundred thousand'),
  some: voice.on(0, 'some come'),
  treeHarness: voice.on(0, 'tree harness'),
  search: voice.on(0, 'search'),
  strong: voice.on(0, 'strong models'),
  forks: voice.on(1, 'forks'),
  perDomain: voice.on(1, 'per domain'),
  supervised: voice.on(1, 'supervised'),
  reinforcement: voice.on(1, 'reinforcement'),
  both: voice.on(1, 'both'),
  folds: voice.on(2, 'folds'),
  student: voice.on(2, 'student'),
  practices: voice.on(2, 'practices'),
  routed: voice.on(2, 'routed'),
  owns: voice.on(2, 'owns'),
  graded: voice.on(2, 'graded'),
  grading: voice.on(3, 'grading'),
  instead: voice.on(3, 'instead'),
  onlyLooks: voice.on(3, 'only looks'),
  salient: voice.on(3, 'salient'),
  truncated: voice.on(3, 'truncated'),
  chosen: voice.on(3, 'chosen support'),
  six: voice.on(4, 'six'),
  shouting: voice.on(4, 'shouting'),
  eachTeacher: voice.on(4, 'each teacher'),
  vocabulary: voice.on(4, 'vocabulary'),
  withDomains: voice.on(4, 'with the domains'),
  weighted: voice.on(4, 'weighted'),
  notice: voice.on(5, 'notice'),
  trillion: voice.on(5, 'trillion'),
  carries: voice.on(5, 'carries'),
  starts: voice.on(5, 'starts'),
  base35: voice.on(5, '35B'),
  trains: voice.on(5, 'trains'),
  distills: voice.on(5, 'distills'),
  sameSize: voice.on(5, 'same size'),
  harnessMakes: voice.on(6, 'harness'),
  trajMake: voice.on(6, 'trajectories make'),
  teachersMake: voice.on(6, 'teachers make'),
  next: voice.on(6, 'next chapter'),
  where: voice.on(6, 'where does'),
};

// ───────────────────────── geometry ─────────────────────────
const C = { x: 640, y: 300 };
const R0 = 110;
const TEACHERS = [
  { name: 'search', color: DOMAIN.search, badge: 'SFT + RL', badgeAt: T.both },
  { name: 'science', color: DOMAIN.science, badge: 'SFT', badgeAt: T.supervised },
  { name: 'instruction following', color: DOMAIN.instruct, badge: 'RL', badgeAt: T.reinforcement },
  { name: 'tool calling', color: DOMAIN.tools, badge: 'SFT + RL', badgeAt: T.both },
];
const ROW = TEACHERS.map((_, i) => ({ x: 250 + i * 260, y: 262 }));
const R1 = 62;
const CORNER = [
  { x: 210, y: 160 },
  { x: 1070, y: 160 },
  { x: 210, y: 392 },
  { x: 1070, y: 392 },
];
const STUDENT = { x: 640, y: 278, r: 62 };

// six domains around the student
const SIX = [
  { name: 'search', color: DOMAIN.search, teacher: 0 },
  { name: 'ML engineering', color: DOMAIN.ml, teacher: -1 },
  { name: 'science', color: DOMAIN.science, teacher: 1 },
  { name: 'instruction following', color: DOMAIN.instruct, teacher: 2 },
  { name: 'tool calling', color: DOMAIN.tools, teacher: 3 },
  { name: 'general agent', color: DOMAIN.general, teacher: -1 },
];
const RING = SIX.map((_, i) => {
  const a = -Math.PI / 2 + Math.PI / 6 + (i * Math.PI) / 3;
  return { x: C.x + Math.cos(a) * 360, y: 290 + Math.sin(a) * 168, a };
});
const STUDENT4 = { x: 640, y: 290, r: 86 };

// the trade: a giant at true size beside one 35B base
const GIANT3 = { x: 320, y: 292, r: 200 };
const R5 = GIANT3.r / Math.sqrt(1000 / 35);
const BASE = { x: 700, y: 292 };
const TCOL = [140, 240, 344, 444].map((y) => ({ x: 900, y }));
const STU5 = { x: 1090, y: 292 };

// stage 1's trajectories: launched one after another, each a strip flying into the disc
const STRIPS = Array.from({ length: 52 }, (_, j) => {
  const at = T.sft + j * 0.155;
  let src: 'sky' | 'tree' | 'strong' = 'sky';
  if (at > T.treeHarness) src = 'tree';
  if (at > T.strong && j % 2 === 1) src = 'strong';
  const sx = 380 + ((j * 137) % 520);
  return { at, src, sx, tint: src === 'tree' ? DOMAIN.ml : src === 'strong' ? (j % 4 === 1 ? DOMAIN.search : DOMAIN.science) : '#d9cbb5' };
});
const SRC = { tree: { x: 190, y: 160 }, strong: { x: 1090, y: 160 } };

// the close-up: the teacher's next-word chances at one position (an example: made-up chances)
const P_TEACH = [0.46, 0.27, 0.12, 0.06, 0.03, 0.02, 0.015, 0.015, 0.01, 0.01];
const P_STU = [0.4, 0.3, 0.14, 0.05, 0.03, 0.025, 0.02, 0.015, 0.01, 0.01];
const CH = { x0: 240, dx: 82, base: 470, perUnit: 640, w: 26 };

// stage 6's row
const ROW6 = { src: 230, heap: 480, teach: 730, stu: 990 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
function Strip({ x, y, a = 0, k = 1, tint, opacity = 1, graded = 0 }: { x: number; y: number; a?: number; k?: number; tint: string; opacity?: number; graded?: number }) {
  if (opacity <= 0.003 || k <= 0.02) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${(a * 180) / Math.PI}) scale(${k})`} opacity={opacity}>
      <rect x={-38} y={-7} width={76} height={14} rx={6} fill="#efe4d0" />
      <rect x={-38} y={-7} width={12} height={14} rx={5} fill={tint} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={-20 + i * 11} y={-2.5} width={7} height={5} rx={2} fill={graded > i / 5 ? WIN : '#4a4236'} />
      ))}
    </g>
  );
}

function quad(a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, u: number) {
  const v = 1 - u;
  return {
    x: v * v * a.x + 2 * v * u * c.x + u * u * b.x,
    y: v * v * a.y + 2 * v * u * c.y + u * u * b.y,
    a: Math.atan2(2 * v * (c.y - a.y) + 2 * u * (b.y - c.y), 2 * v * (c.x - a.x) + 2 * u * (b.x - c.x)),
  };
}

/** a teacher: an orange 35B disc with its domain's ring */
function Teacher({ x, y, r, color, turn, opacity = 1, fillDomain = 0, label = true }: { x: number; y: number; r: number; color: string; turn: number; opacity?: number; fillDomain?: number; label?: boolean }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <AgentDisc uid={UID} x={x} y={y} r={r} turn={turn} active={0.3} />
      {fillDomain > 0 && <circle cx={x} cy={y} r={r} fill={color} opacity={fillDomain} />}
      <circle cx={x} cy={y} r={r + 6} fill="none" stroke={color} strokeWidth={5} />
      {label && r > 30 && (
        <Txt x={x} y={y + 8} size={Math.min(26, r * 0.42)} weight={800} color="#fff7ee" opacity={1 - fillDomain}>
          35B
        </Txt>
      )}
    </g>
  );
}

function Ledger({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.003) return null;
  return (
    <g opacity={o}>
      <rect x={x - 54} y={y - 70} width={108} height={140} rx={10} fill="#1b2130" stroke="#aab6c9" strokeWidth={2.5} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={x - 36} x2={x + 14} y1={y - 40 + i * 28} y2={y - 40 + i * 28} stroke="#aab6c9" strokeWidth={4} strokeLinecap="round" />
          {i % 2 === 0 ? <Check x={x + 32} y={y - 41 + i * 28} s={14} w={3} /> : <Cross x={x + 32} y={y - 40 + i * 28} s={11} w={3} />}
        </g>
      ))}
    </g>
  );
}

// ───────────────────────── the picture ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const turn = t * 0.08;

  // ── phases ──
  const fork = win(t, T.forks - 0.05, 1.0);
  const fold = win(t, T.folds - 0.05, 1.1);
  const zoomIn = win(t, T.grading - 0.1, 1.3);
  const zoomOut = win(t, voice.at(4) - 0.1, 1.2);
  const zoomK = zoomIn * (1 - zoomOut);
  const worldFade = 1 - win(t, T.grading + 0.6, 0.55) + win(t, voice.at(4) - 0.1, 0.5);
  const chart = win(t, T.grading + 0.9, 0.6) * (1 - win(t, voice.end(3) + 0.4, 0.35));
  const ring = win(t, T.six - 0.05, 0.9) * (1 - win(t, T.notice, 0.7));
  const trade = win(t, T.trillion - 0.05, 1.0) * (1 - win(t, voice.at(6) - 0.4, 0.6));
  const row6 = win(t, T.harnessMakes - 0.2, 0.8) * (1 - win(t, T.next, 0.8));
  const finale = win(t, T.next, 1.2);

  // the camera dives into the graded search run
  const focus = (() => {
    const tp = CORNER[0];
    return { x: lerp(STUDENT.x, tp.x, 0.5), y: lerp(STUDENT.y, tp.y, 0.5) };
  })();
  const cam = { x: lerp(640, focus.x, zoomK), y: lerp(360, focus.y, zoomK), k: 1 + 2.6 * zoomK };

  // ── the stage labels ──
  const stageLabel = (() => {
    if (t < voice.at(1)) return { a: 'stage 1 · SFT: learn from worked examples', b: '', o: win(t, T.sft - 0.05, 0.5) * (1 - win(t, T.forks - 0.4, 0.3)) };
    if (t < voice.at(2)) return { a: 'stage 2 · one teacher per domain', b: t >= T.reinforcement - 0.05 ? 'RL = trial and error, scored' : '', o: win(t, T.forks, 0.5) * (1 - win(t, T.folds - 0.4, 0.3)) };
    return { a: 'stage 3 · one student, graded by its teachers', b: t >= T.graded - 0.05 ? 'on-policy: graded on its own attempts' : '', o: win(t, T.folds, 0.5) * (1 - win(t, T.grading, 0.4)) };
  })();

  // ── the centre disc ──
  const absorbed = STRIPS.filter((st) => t > st.at + 1.2).length / STRIPS.length;
  const mainR = lerp(R0, R1, fork) * popIn(t, 0.05, 0.6);
  const mainOn = 1 - fork; // the original becomes the four
  const stuOn = win(t, T.folds + 0.4, 0.9);

  // teachers' positions over time
  const teacherPos = (i: number) => {
    const row = ROW[i];
    const cor = CORNER[i];
    let x = lerp(C.x, row.x, fork);
    let y = lerp(C.y, row.y, fork);
    x = lerp(x, cor.x, fold);
    y = lerp(y, cor.y, fold);
    // into their domain's chip on the ring
    const six = SIX.findIndex((d) => d.teacher === i);
    x = lerp(x, RING[six].x, ring);
    y = lerp(y, RING[six].y, ring);
    return { x, y };
  };
  const teacherR = lerp(lerp(R1, 50, fold), 26, ring);

  // routed practice runs (stage 3)
  const routes = TEACHERS.map((_, i) => {
    const at = T.routed - 0.6 + i * 0.5;
    return { at, u: win(t, at, 0.9), graded: win(t, T.graded + i * 0.15, 0.9) };
  });

  // ring of six
  const tangle = win(t, T.shouting - 0.05, 0.5) * (1 - win(t, T.shouting + 1.1, 0.6));
  const tangleX = popIn(t, T.shouting + 0.45, 0.4) * (1 - win(t, T.shouting + 1.2, 0.4));
  const one = win(t, T.eachTeacher - 0.05, 0.5) * (1 - win(t, T.withDomains - 0.1, 0.5));
  const pie = win(t, T.weighted - 0.05, 0.9) * (1 - win(t, T.notice, 0.6));

  // the trade
  const giantR = GIANT3.r * win(t, T.trillion - 0.05, 0.9);
  const colourful = win(t, T.carries - 0.05, 1.0);
  const baseOn = win(t, T.starts - 0.05, 0.6);
  const forkT = win(t, T.trains - 0.05, 0.9);
  const merge = win(t, T.distills - 0.05, 1.0);

  // stage 6
  const s6 = {
    src: popIn(t, T.harnessMakes - 0.05, 0.5),
    heap: win(t, T.harnessMakes + 0.3, 1.0),
    teach: win(t, T.trajMake - 0.05, 0.8),
    stu: win(t, T.teachersMake - 0.05, 0.8),
  };

  // where the student is drawn
  let sx = STUDENT.x;
  let sy = STUDENT.y;
  let sr = STUDENT.r * stuOn;
  sx = lerp(sx, STUDENT4.x, ring);
  sy = lerp(sy, STUDENT4.y, ring);
  sr = lerp(sr, STUDENT4.r, ring);
  // the trade: the student goes back to being the base
  const toBase = win(t, T.notice, 1.0);
  sx = lerp(sx, BASE.x, toBase);
  sy = lerp(sy, BASE.y, toBase);
  sr = lerp(sr, R5, toBase);
  // stage 6 and the finale
  const toRow = win(t, voice.at(6) - 0.5, 0.9);
  sx = lerp(sx, ROW6.stu, toRow);
  sr = lerp(sr, R5 * 1.2, toRow);
  sx = lerp(sx, 600, finale);
  sy = lerp(sy, 290, finale);
  sr = lerp(sr, 104, finale);

  return (
    <g>
      <CastDefs uid={UID} />
      <Camera x={cam.x} y={cam.y} k={cam.k}>
        <g opacity={clamp01(worldFade)}>
          {/* ───── stage 1: sources and trajectories ───── */}
          {t < T.forks + 0.6 && (
            <g opacity={1 - win(t, T.forks - 0.2, 0.6)}>
              <TreeIcon uid={UID} x={SRC.tree.x} y={SRC.tree.y} k={1.5 * popIn(t, T.treeHarness - 0.05, 0.5)} />
              <Txt x={SRC.tree.x} y={SRC.tree.y + 78} size={26} opacity={win(t, T.treeHarness, 0.4)}>
                tree harness
              </Txt>
              {(() => {
                const u = popIn(t, T.strong - 0.05, 0.5);
                if (u <= 0) return null;
                return <GiantDisc uid={UID} x={SRC.strong.x} y={SRC.strong.y} r={44 * u} turn={-turn} label="" />;
              })()}
              <Txt x={SRC.strong.x} y={SRC.strong.y + 78} size={26} opacity={win(t, T.strong, 0.4)}>
                strong models
              </Txt>
              {STRIPS.map((st, j) => {
                const u = (t - st.at) / 1.25;
                if (u <= 0 || u >= 1) return null;
                const from = st.src === 'sky' ? { x: st.sx, y: -30 } : SRC[st.src];
                const ctl = { x: (from.x + C.x) / 2, y: Math.min(from.y, C.y) - 60 };
                const p = quad(from, ctl, C, smooth(u));
                const k = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
                return <Strip key={j} x={p.x} y={p.y} a={p.a} k={k} tint={st.tint} />;
              })}
            </g>
          )}

          {/* ───── the first disc, which forks ───── */}
          {mainOn > 0.01 && (
            <g>
              <AgentDisc uid={UID} x={C.x} y={C.y} r={mainR} turn={turn} active={0.4} glow={0.35 + bump(t, T.hundredK + 0.5, 1.2) * 0.5} opacity={mainOn > 0.5 ? 1 : mainOn * 2} />
              {/* what it has learned: rings filling as strips land */}
              {Array.from({ length: 7 }, (_, i) => (
                <circle key={i} cx={C.x} cy={C.y} r={mainR * (0.35 + i * 0.09)} fill="none" stroke="#fff3e0" strokeWidth={1.4} opacity={(absorbed > i / 7 ? 0.45 : 0) * mainOn} />
              ))}
              <Txt x={C.x} y={C.y + mainR + 38} size={28} weight={700} color={ORANGE_LIT} opacity={win(t, 0.3, 0.5) * (1 - win(t, T.forks - 0.3, 0.3))}>
                35B base
              </Txt>
            </g>
          )}
          {t < T.folds + 0.5 && (
            <g opacity={1 - win(t, T.folds - 0.3, 0.6)}>
              <Txt x={lerp(790, 70, win(t, T.forks - 0.3, 0.8))} y={lerp(392, 96, win(t, T.forks - 0.3, 0.8))} size={lerp(56, 24, win(t, T.forks - 0.3, 0.8))} anchor="start" weight={800} color={ORANGE_LIT} opacity={win(t, T.hundredK - 0.05, 0.4)}>
                {t < T.forks - 0.3 ? 'about 100K' : 'stage 1: about 100K trajectories'}
              </Txt>
              <Txt x={792} y={428} size={26} anchor="start" weight={600} opacity={win(t, T.hundredK + 0.3, 0.4) * (1 - win(t, T.forks - 0.4, 0.3))}>
                long trajectories
              </Txt>
            </g>
          )}

          {/* ───── the teachers ───── */}
          {fork > 0.01 && trade < 0.99 &&
            TEACHERS.map((tc, i) => {
              const p = teacherPos(i);
              const o = (fork < 1 ? fork : 1) * (1 - win(t, T.notice, 0.6));
              const lab = win(t, T.perDomain - 0.05, 0.5) * (1 - win(t, T.grading - 0.3, 0.3));
              const badge = win(t, tc.badgeAt - 0.05, 0.4) * (1 - win(t, T.folds - 0.3, 0.4));
              const ringed = win(t, T.perDomain - 0.05, 0.5);
              return (
                <g key={i} opacity={o}>
                  <AgentDisc uid={UID} x={p.x} y={p.y} r={teacherR} turn={turn + i} active={0.3} />
                  {ring > 0 && <circle cx={p.x} cy={p.y} r={teacherR} fill={tc.color} opacity={ring} />}
                  <circle cx={p.x} cy={p.y} r={teacherR + 6} fill="none" stroke={tc.color} strokeWidth={5} opacity={ringed} />
                  <Txt x={p.x} y={p.y + 9} size={26} weight={800} color="#fff7ee" opacity={1 - win(t, T.grading - 0.4, 0.3)}>
                    35B
                  </Txt>
                  <Txt x={p.x} y={p.y + teacherR + 40} size={26} color={tc.color} opacity={lab * (1 - ring)}>
                    {tc.name}
                  </Txt>
                  {badge > 0 && (
                    <g opacity={badge}>
                      <rect x={p.x - 56} y={p.y + teacherR + 56} width={112} height={34} rx={17} fill="#141a26" stroke={tc.color} strokeWidth={2} />
                      <Txt x={p.x} y={p.y + teacherR + 81} size={22} weight={800} halo={false}>
                        {tc.badge}
                      </Txt>
                    </g>
                  )}
                </g>
              );
            })}

          {/* ───── stage 3: the student and its graded runs ───── */}
          {stuOn > 0.01 && ring < 0.99 && t < T.six + 1.5 && (
            <g>
              {/* the teachers fold their skill back in */}
              {TEACHERS.map((tc, i) => {
                const p = CORNER[i];
                const u = win(t, T.folds + 0.4, 1.0);
                if (u <= 0 || u >= 1) return null;
                return <circle key={i} cx={lerp(p.x, STUDENT.x, u)} cy={lerp(p.y, STUDENT.y, u)} r={16 * (1 - u * 0.6)} fill={tc.color} opacity={0.9} />;
              })}
              {routes.map((rt, i) => {
                if (rt.u <= 0) return null;
                const tp = CORNER[i];
                const end = { x: lerp(STUDENT.x, tp.x, 0.5), y: lerp(STUDENT.y, tp.y, 0.5) };
                const x = lerp(STUDENT.x, end.x, rt.u);
                const y = lerp(STUDENT.y, end.y, rt.u);
                const a = Math.atan2(tp.y - STUDENT.y, tp.x - STUDENT.x);
                const flip = Math.cos(a) < 0 ? Math.PI : 0;
                return (
                  <g key={i} opacity={1 - ring}>
                    <line x1={STUDENT.x} y1={STUDENT.y} x2={tp.x} y2={tp.y} stroke={TEACHERS[i].color} strokeWidth={2.5} strokeDasharray="6 8" strokeDashoffset={-t * 25} opacity={0.75 * rt.u} />
                    <Strip x={x} y={y} a={a + flip} k={lerp(0.5, 1.15, rt.u)} tint={TEACHERS[i].color} graded={rt.graded} />
                  </g>
                );
              })}
              <Txt x={STUDENT.x} y={STUDENT.y + STUDENT.r + 40} size={28} weight={700} color={ORANGE_LIT} opacity={win(t, T.student - 0.05, 0.4) * (1 - win(t, T.grading - 0.3, 0.3))}>
                student · 35B
              </Txt>
              <Txt x={STUDENT.x} y={STUDENT.y + STUDENT.r + 76} size={24} weight={600} opacity={win(t, T.routed - 0.05, 0.4) * (1 - win(t, T.grading - 0.3, 0.3))}>
                each run → its domain&apos;s teacher
              </Txt>
            </g>
          )}

          {/* ───── six domains around the student ───── */}
          {ring > 0.01 && (
            <g opacity={ring}>
              {SIX.map((d, i) => {
                const p = RING[i];
                const lit = d.name === 'search' ? 1 : 1 - one * 0.7;
                const w = tangle;
                // tangled: each thread swings round past the far side and back, crossing the others
                const len = Math.hypot(sx - p.x, sy - p.y) || 1;
                const side = (i % 2 ? 1 : -1) * (300 + Math.sin(t * 3 + i) * 60) * w;
                const mx = (p.x + sx) / 2 + (-(sy - p.y) / len) * side;
                const my = (p.y + sy) / 2 + ((sx - p.x) / len) * side;
                const thick = d.name === 'search' ? 3 + one * 4 : 3;
                return (
                  <g key={i}>
                    <path d={`M${p.x},${p.y} Q${mx},${my} ${sx},${sy}`} fill="none" stroke={d.color} strokeWidth={thick} opacity={0.85 * lit} />
                    {d.name === 'search' && one > 0 && (() => {
                      const u = ((t - T.eachTeacher) * 0.8) % 1;
                      return <circle cx={lerp(p.x, sx, u)} cy={lerp(p.y, sy, u)} r={8} fill={d.color} opacity={one} />;
                    })()}
                  </g>
                );
              })}
              {SIX.map((d, i) => {
                const p = RING[i];
                if (d.teacher >= 0) return null; // the four teachers are drawn as themselves
                const u = popIn(t, T.six + 0.2, 0.5);
                return <circle key={i} cx={p.x} cy={p.y} r={26 * u} fill={d.color} stroke="#0b0d12" strokeWidth={2} />;
              })}
              {SIX.map((d, i) => {
                const p = RING[i];
                const cos = Math.cos(p.a);
                const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
                const lx = p.x + (anchor === 'middle' ? 0 : cos > 0 ? 40 : -40);
                const ly = p.y + (Math.sin(p.a) > 0.5 ? 58 : Math.sin(p.a) < -0.5 ? -38 : 9);
                return (
                  <Txt key={i} x={lx} y={ly} size={26} anchor={anchor} color={d.color} opacity={win(t, T.six + 0.2, 0.4) * (1 - one * 0.5)}>
                    {d.name}
                  </Txt>
                );
              })}
              <Txt x={640} y={sy - STUDENT4.r - 8} size={24} weight={600} opacity={one}>
                one sample → one teacher
              </Txt>
              <Txt x={640} y={sy - STUDENT4.r - 8} size={24} weight={600} opacity={win(t, T.weighted - 0.05, 0.4)}>
                equal weight per domain
              </Txt>
            </g>
          )}

          {/* ───── the trade ───── */}
          {trade > 0.01 && (
            <g opacity={trade}>
              <GiantDisc uid={UID} x={GIANT3.x} y={GIANT3.y} r={giantR} turn={-turn} label=">1T" labelOpacity={win(t, T.trillion + 0.3, 0.4) * (1 - colourful * 0.0)} />
              {colourful > 0 &&
                SUNFLOWER.map(([px, py], i) => {
                  const c = Math.cos(-turn);
                  const sn = Math.sin(-turn);
                  const u = clamp01(colourful * 1.6 - (i / SUNFLOWER.length) * 0.6);
                  return <circle key={i} cx={GIANT3.x + (px * c - py * sn) * giantR * 0.9} cy={GIANT3.y + (px * sn + py * c) * giantR * 0.9} r={4.2 * u} fill={SIX[i % 6].color} opacity={0.9 * u} />;
                })}
              <Txt x={GIANT3.x} y={GIANT3.y + GIANT3.r + 44} size={26} opacity={win(t, T.carries, 0.5)} color={TEXT}>
                breadth in its weights
              </Txt>
              {/* fork lines and merge lines */}
              {TCOL.map((p, i) => (
                <g key={i}>
                  <line x1={BASE.x} y1={BASE.y} x2={lerp(BASE.x, p.x, forkT)} y2={lerp(BASE.y, p.y, forkT)} stroke={TEACHERS[i].color} strokeWidth={2.5} opacity={0.7 * forkT} />
                  {merge > 0 && <line x1={p.x} y1={p.y} x2={lerp(p.x, STU5.x, merge)} y2={lerp(p.y, STU5.y, merge)} stroke={TEACHERS[i].color} strokeWidth={2.5} opacity={0.7} />}
                </g>
              ))}
              {TCOL.map((p, i) => {
                if (forkT <= 0) return null;
                return <Teacher key={i} x={lerp(BASE.x, p.x, forkT)} y={lerp(BASE.y, p.y, forkT)} r={R5} color={TEACHERS[i].color} turn={turn + i} label={false} />;
              })}
              {merge > 0 &&
                TCOL.map((p, i) => {
                  const u = merge;
                  if (u >= 1) return null;
                  return <circle key={i} cx={lerp(p.x, STU5.x, u)} cy={lerp(p.y, STU5.y, u)} r={R5 * 0.5} fill={TEACHERS[i].color} opacity={0.8 * (1 - u)} />;
                })}
              <AgentDisc uid={UID} x={STU5.x} y={STU5.y} r={R5 * win(t, T.distills + 0.5, 0.6)} turn={turn} active={0.4} glow={bump(t, T.sameSize + 0.3, 1) * 0.8} />
              <Txt x={BASE.x} y={BASE.y + R5 + 36} size={26} opacity={win(t, T.base35 - 0.05, 0.4)}>
                base: 35B
              </Txt>
              <Txt x={BASE.x} y={BASE.y + R5 + 66} size={22} weight={500} color={MUTED} opacity={win(t, T.base35 + 0.3, 0.4)}>
                Qwen3.5-35B-A3B
              </Txt>
              <Txt x={TCOL[0].x} y={TCOL[0].y - R5 - 22} size={24} opacity={win(t, T.trains, 0.4)}>
                teachers: 35B
              </Txt>
              <Txt x={STU5.x} y={STU5.y + R5 + 36} size={24} color={ORANGE_LIT} opacity={win(t, T.distills + 0.6, 0.4)}>
                student: 35B
              </Txt>
            </g>
          )}

          {/* ───── stage 6: one row, start to finish ───── */}
          {row6 > 0.01 && (
            <g opacity={row6}>
              <TreeIcon uid={UID} x={ROW6.src} y={226} k={1.3 * s6.src} />
              <GiantDisc uid={UID} x={ROW6.src} y={356} r={36 * s6.src} turn={-turn} label="" />
              <Txt x={ROW6.src} y={128} size={24} opacity={clamp01(s6.src)}>
                harness + strong models
              </Txt>
              {/* strips flow from the sources into a heap */}
              {Array.from({ length: 10 }, (_, j) => {
                const u = (((t - T.harnessMakes) * 0.7 + j / 10) % 1 + 1) % 1;
                if (t < T.harnessMakes) return null;
                const from = j % 2 ? { x: ROW6.src + 40, y: 356 } : { x: ROW6.src + 40, y: 226 };
                return <Strip key={j} x={lerp(from.x, ROW6.heap, u)} y={lerp(from.y, 300, u)} k={0.55} tint={j % 2 ? DOMAIN.science : DOMAIN.ml} opacity={Math.sin(u * Math.PI)} />;
              })}
              {Array.from({ length: 9 }, (_, j) => (
                <Strip key={j} x={ROW6.heap + ((j % 3) - 1) * 14} y={340 - j * 15 * s6.heap} k={0.9} tint={[DOMAIN.ml, DOMAIN.search, DOMAIN.science][j % 3]} opacity={clamp01(s6.heap * 9 - j)} />
              ))}
              <Txt x={ROW6.heap} y={392} size={24} opacity={s6.heap}>
                trajectories
              </Txt>
              {s6.teach > 0 &&
                Array.from({ length: 8 }, (_, j) => {
                  const u = (((t - T.trajMake) * 0.8 + j / 8) % 1 + 1) % 1;
                  const k = j % 4;
                  return <circle key={j} cx={lerp(ROW6.heap + 40, ROW6.teach - 30, u)} cy={lerp(290, 150 + k * 100, u)} r={5} fill={TEACHERS[k].color} opacity={Math.sin(u * Math.PI) * s6.teach} />;
                })}
              {TEACHERS.map((tc, i) => (
                <Teacher key={i} x={ROW6.teach} y={150 + i * 100} r={R5 * 0.9 * s6.teach} color={tc.color} turn={turn + i} label={false} opacity={s6.teach} />
              ))}
              <Txt x={ROW6.teach} y={96} size={24} opacity={s6.teach}>
                teachers
              </Txt>
              {TEACHERS.map((tc, i) => (
                <line key={i} x1={ROW6.teach + 40} y1={150 + i * 100} x2={lerp(ROW6.teach + 40, sx, s6.stu)} y2={lerp(150 + i * 100, sy, s6.stu)} stroke={tc.color} strokeWidth={2.5} opacity={0.75 * s6.stu} />
              ))}

            </g>
          )}

          {/* ───── the finale: one student, four teachers, a ledger ahead ───── */}
          {finale > 0.01 && (
            <g opacity={finale}>
              {TEACHERS.map((tc, i) => {
                const a = Math.PI * (0.7 + i * 0.2);
                const p = { x: 600 + Math.cos(a) * 280 * (i % 3 === 0 ? 1 : 1), y: 290 + Math.sin(a) * 200 };
                const q = { x: 600 + Math.cos(a) * 280, y: 290 + Math.sin(a) * 200 };
                return (
                  <g key={i}>
                    <line x1={q.x} y1={q.y} x2={sx} y2={sy} stroke={tc.color} strokeWidth={2} opacity={0.75} />
                    <Teacher x={p.x} y={p.y} r={26} color={tc.color} turn={turn + i} label={false} />
                    <Txt x={p.x - 40} y={p.y + 9} size={24} anchor="end" color={tc.color}>
                      {tc.name}
                    </Txt>
                  </g>
                );
              })}
              <Ledger x={1080} y={290} o={win(t, T.where - 0.05, 0.6)} />
              <Txt x={1080} y={400} size={24} opacity={win(t, T.where, 0.5)}>
                where it holds up
              </Txt>
              {/* the student turns toward the ledger */}
              {(() => {
                const u = win(t, T.where - 0.05, 1.0);
                const a = lerp(-2.2, 0, u);
                return u > 0 ? <path d={`M${sx + Math.cos(a - 0.5) * (sr + 10)},${sy + Math.sin(a - 0.5) * (sr + 10)} A${sr + 10},${sr + 10} 0 0 1 ${sx + Math.cos(a + 0.5) * (sr + 10)},${sy + Math.sin(a + 0.5) * (sr + 10)}`} fill="none" stroke={ORANGE_LIT} strokeWidth={6} strokeLinecap="round" opacity={u} /> : null;
              })()}

            </g>
          )}

          {/* ───── the student's name in the last line, carried along with it ───── */}
          <Txt x={sx} y={sy + sr + 38} size={lerp(26, 30, finale)} weight={700} color={ORANGE_LIT} opacity={s6.stu * (1 - win(t, T.next + 4, 0.1) * 0)}>
            one student
          </Txt>
          {/* ───── the student itself ───── */}
          {stuOn > 0.01 && (
            <g>
              <AgentDisc uid={UID} x={sx} y={sy} r={sr} turn={turn} active={0.4} glow={0.3 + bump(t, T.graded + 0.6, 1.2) * 0.6 + bump(t, T.teachersMake + 0.8, 1.2) * 0.6} opacity={trade > 0.5 && t < T.notice + 2 ? 1 : 1} />
              {pie > 0 &&
                SIX.map((d, i) => {
                  const a0 = -Math.PI / 2 + (i * Math.PI * 2) / 6;
                  const a1 = a0 + ((Math.PI * 2) / 6) * clamp01(pie * 6 - i * 0.7);
                  if (a1 <= a0 + 0.001) return null;
                  const r = sr - 3;
                  return <path key={i} d={`M${sx},${sy} L${sx + Math.cos(a0) * r},${sy + Math.sin(a0) * r} A${r},${r} 0 0 1 ${sx + Math.cos(a1) * r},${sy + Math.sin(a1) * r} Z`} fill={d.color} stroke="#0b0d12" strokeWidth={2} opacity={0.92} />;
                })}
            </g>
          )}
          {tangleX > 0 && ring > 0.5 && <Cross x={sx} y={sy} s={150 * Math.min(1.1, tangleX)} w={12} />}
        </g>
      </Camera>

      {/* ───── stage labels (screen space) ───── */}
      <Txt x={640} y={70} size={28} weight={700} opacity={stageLabel.o}>
        {stageLabel.a}
      </Txt>
      {stageLabel.b && (
        <Txt x={640} y={104} size={24} weight={500} color={MUTED} opacity={stageLabel.o}>
          {stageLabel.b}
        </Txt>
      )}

      {/* ───── the close-up: one position, the teacher's chances ───── */}
      {chart > 0.01 && (
        <g opacity={chart}>
          <Txt x={60} y={64} size={22} anchor="start" italic weight={500} color={MUTED}>
            an example: made-up chances
          </Txt>
          {(() => {
            const focusTop = win(t, T.onlyLooks - 0.05, 0.8);
            const meter = win(t, T.truncated - 0.05, 1.0);
            const pulse = bump(t, T.chosen + 0.4, 0.9);
            const x0 = CH.x0 - 40;
            const wAll = CH.dx * 10;
            const wTop = CH.dx * 4;
            const bw = lerp(wAll, wTop, focusTop);
            return (
              <g>
                {/* the window over what counts */}
                <rect x={x0} y={140} width={bw} height={CH.base - 140 + 18} rx={18} fill={ORANGE} opacity={0.08 + pulse * 0.1} stroke={ORANGE_LIT} strokeWidth={2 + pulse * 2} strokeOpacity={0.7} />
                <Txt x={x0 + bw / 2} y={128} size={26} weight={700} color={ORANGE_LIT} opacity={win(t, T.instead - 0.05, 0.4)}>
                  {focusTop < 0.5 ? 'everywhere' : "teacher's top tokens only"}
                </Txt>
                <line x1={x0 - 10} x2={CH.x0 + CH.dx * 10} y1={CH.base} y2={CH.base} stroke="#8f9bb0" strokeWidth={2} />
                {P_TEACH.map((p, i) => {
                  const x = CH.x0 + i * CH.dx;
                  const out = i >= 4 ? focusTop : 0;
                  const grow = win(t, T.grading + 1.0 + i * 0.06, 0.6);
                  const hp = p * CH.perUnit * grow;
                  const hq = P_STU[i] * CH.perUnit * grow;
                  return (
                    <g key={i} opacity={1 - out * 0.62}>
                      <rect x={x - CH.w} y={CH.base - hp} width={CH.w} height={hp} rx={4} fill={out > 0.5 ? '#5d6677' : DOMAIN.search} />
                      <rect x={x + 2} y={CH.base - hq} width={CH.w} height={hq} rx={4} fill={out > 0.5 ? '#5d6677' : ORANGE} />
                      {i < 4 && meter > 0 && (
                        <line x1={x - CH.w / 2} x2={x + 2 + CH.w / 2} y1={CH.base - hp} y2={CH.base - hq} stroke={LOSS} strokeWidth={3} opacity={meter} />
                      )}
                    </g>
                  );
                })}
                <Txt x={CH.x0 - CH.w / 2} y={CH.base - P_TEACH[0] * CH.perUnit - 14} size={24} color={DOMAIN.search} anchor="end" opacity={win(t, T.grading + 1.3, 0.4)}>
                  teacher
                </Txt>
                <Txt x={CH.x0 + 4} y={CH.base - P_STU[0] * CH.perUnit - 40} size={24} color={ORANGE_LIT} anchor="start" opacity={win(t, T.grading + 1.3, 0.4)}>
                  student
                </Txt>
                {/* the gap meter */}
                {meter > 0 && (
                  <g opacity={meter}>
                    <rect x={1100} y={180} width={46} height={290} rx={12} fill="#141a26" stroke="#8f9bb0" strokeWidth={2} />
                    <rect x={1104} y={466 - 282 * 0.12 * meter} width={38} height={282 * 0.12 * meter} rx={9} fill={LOSS} />
                    <Txt x={1123} y={162} size={24} weight={700} color={LOSS}>
                      gap
                    </Txt>
                    <Txt x={1123} y={508} size={22} weight={500} color={MUTED}>
                      reverse KL
                    </Txt>
                  </g>
                )}
                <Txt x={640} y={540} size={22} weight={500} color={MUTED} opacity={win(t, T.chosen - 0.05, 0.5)}>
                  SVA = salient vocabulary alignment
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
