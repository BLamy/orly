// Scaling the Horizon, chapter 5: the two-axis plane from chapter one, large. The parameter axis becomes a
// one-rail ladder that a disc climbs by buying weights; it melts; a dashed path runs from the giant to the 35B agent
// at 45K tokens, and on past it until it bends up where coherence leaks; five stamps retrace the book; and the plane
// ends with both axes lit and the harness named along the horizon.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AGENT_LOW,
  AGENT_R,
  AgentDisc,
  CastDefs,
  Cross,
  GIANT,
  GiantDisc,
  Glow,
  LOSS,
  MUTED,
  ORANGE,
  ORANGE_LIT,
  PLANE,
  Ribbon,
  SLATE,
  SLATE_LIT,
  TEXT,
  Tag,
  Txt,
  WIN,
  bump,
  clamp01,
  lerp,
  life,
  popIn,
  smooth,
  tokenX,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'arxiv-small-giants-5';
const D = voice.duration;

const T = {
  ladder: voice.on(0, 'ladder'),
  climbed: voice.on(0, 'climbed'),
  buying: voice.on(0, 'buying'),
  exactly: voice.on(0, 'exactly'),
  level: voice.on(0, 'level'),
  path: voice.on(1, 'path'),
  noCurve: voice.on(1, 'draws no'),
  b35: voice.on(1, '35B'),
  papers: voice.on(1, "paper's"),
  rest: voice.on(1, 'the rest'),
  sketch: voice.on(1, 'sketch'),
  play: voice.on(2, 'play'),
  trillion: voice.on(2, 'trillion'),
  dataCenter: voice.on(2, 'data center'),
  thirtyFive: voice.on(2, 'thirty five'),
  lab: voice.on(2, 'lab budget'),
  frontier: voice.on(2, 'frontier'),
  agency: voice.on(2, 'agency'),
  gated: voice.on(2, 'gated'),
  curve: voice.on(3, 'the curve'),
  flat: voice.on(3, 'flat'),
  push: voice.on(3, 'push'),
  coherence: voice.on(3, 'coherence'),
  stable: voice.on(3, 'stable'),
  remembered: voice.on(3, 'remembered'),
  unrepeated: voice.on(3, 'unrepeated'),
  weights: voice.on(3, 'weights'),
  twoAxes: voice.on(4, 'two axes'),
  wins: voice.on(4, 'wins four'),
  toy: voice.on(4, 'toy tree'),
  domain: voice.on(4, 'domain'),
  ledger: voice.on(4, 'ledger'),
  bigger: voice.on(5, 'bigger'),
  oneAxis: voice.on(5, 'one axis'),
  two: voice.on(5, 'two'),
  harness: voice.on(5, 'harness'),
  verifiers: voice.on(5, 'verifiers'),
  memory: voice.on(5, 'memory'),
  trajectories: voice.on(5, 'trajectories'),
};

// ───────────────────────── geometry ─────────────────────────
const AX = tokenX(45);
const AY = AGENT_LOW;
const RUNGS = [430, 385, 340, 295, 250, 205, 160];
const CLIMB_X = 224;
// the path from the giant's corner to the agent
const P0 = { x: GIANT.x + GIANT.r * Math.cos(0.72), y: GIANT.y + GIANT.r * Math.sin(0.72) };
const P1 = { x: AX - AGENT_R - 8, y: AY - 6 };
// on past the agent, flat at first, then bending up (our sketch)
const BEND = `M${AX + AGENT_R + 4},${AY + 12} C${AX + 90},${AY + 40} ${AX + 190},${AY + 30} ${AX + 238},${AY - 150}`;
const BEND_END = { x: AX + 238, y: AY - 150 };
const GATE = { x: 650, y: P0.y + ((650 - P0.x) / (P1.x - P0.x)) * (P1.y - P0.y) };
const GRID: [number, number][] = [];
for (let x = PLANE.ox + 60; x < PLANE.right - 10; x += 60) for (let y = PLANE.oy - 56; y > PLANE.top + 10; y -= 56) GRID.push([x, y]);

// the five stamps of the book
const STAMPS = [
  { x: 610, below: true, at: T.twoAxes, label: 'two axes' },
  { x: 745, below: false, at: T.wins, label: '4 of 8 wins' },
  { x: 880, below: true, at: T.toy, label: 'our toy tree' },
  { x: 1015, below: false, at: T.domain, label: 'teachers → one student' },
  { x: 1150, below: true, at: T.ledger, label: 'ledger: losses' },
];
const STAMP_Y = 206;
const STAMP_R = 58;

// the harness, named along the horizon
const HARNESS = [
  { x: 330, at: T.verifiers, label: 'verifiers' },
  { x: 560, at: T.memory, label: 'memory' },
  { x: 770, at: T.trajectories, label: 'trajectories' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ───────────────────────── small icons ─────────────────────────
function Target({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      {[22, 14, 7].map((r, i) => (
        <circle key={r} r={r} fill={i % 2 ? '#1b1410' : ORANGE} stroke={ORANGE_LIT} strokeWidth={2} />
      ))}
    </g>
  );
}
function Notebook({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <rect x={-18} y={-23} width={36} height={46} rx={5} fill="#1d1812" stroke={ORANGE} strokeWidth={2.5} />
      <rect x={-18} y={-23} width={7} height={46} rx={3} fill={ORANGE} />
      {[0, 1, 2].map((i) => (
        <line key={i} x1={-6} x2={12} y1={-10 + i * 10} y2={-10 + i * 10} stroke="#c9b69c" strokeWidth={2.5} strokeLinecap="round" />
      ))}
    </g>
  );
}
function NoRepeats({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <Cross x={-10} y={-6} s={13} w={3} opacity={0.7} />
      <Cross x={4} y={2} s={13} w={3} opacity={0.7} />
      <Cross x={18} y={10} s={13} w={3} opacity={0.7} />
      <circle cx={4} cy={2} r={24} fill="none" stroke={TEXT} strokeWidth={2.5} />
      <line x1={-13} y1={19} x2={21} y2={-15} stroke={TEXT} strokeWidth={2.5} />
    </g>
  );
}
function PriceTag({ x, y, text, o }: { x: number; y: number; text: string; o: number }) {
  if (o <= 0.003) return null;
  const w = text.length * 13 + 36;
  return (
    <g opacity={o}>
      <path d={`M${x},${y - 22} L${x + w},${y - 22} L${x + w + 22},${y} L${x + w},${y + 22} L${x},${y + 22} Q${x - 6},${y + 22} ${x - 6},${y + 16} L${x - 6},${y - 16} Q${x - 6},${y - 22} ${x},${y - 22} Z`} fill="#20283a" stroke="#c7d2e3" strokeWidth={2} />
      <circle cx={x + w + 4} cy={y} r={4.5} fill="#0b0d12" stroke="#c7d2e3" strokeWidth={1.5} />
      <Txt x={x + 12} y={y + 8} size={22} anchor="start" weight={700} halo={false}>
        {text}
      </Txt>
    </g>
  );
}

// ───────────────────────── the picture ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const turn = t * 0.06;
  const flow = t * 0.12;

  // the plane is here from the first frame
  const planeIn = win(t, 0, 0.5);
  const ladderOn = win(t, T.ladder - 0.05, 0.7) * (1 - win(t, voice.at(1), 0.8));
  const ribbonLit = 1 - ladderOn * 0.6;
  const vGlow = Math.max(ladderOn, win(t, T.bigger - 0.05, 0.7));
  const hGlow = win(t, T.oneAxis - 0.05, 0.7);

  // the climber: up the rail, rung by rung, growing as it buys weights
  const climbU = win(t, T.climbed - 0.05, 0.3);
  const steps = clamp01((t - T.climbed) / (T.exactly - T.climbed));
  const stepK = Math.floor(steps * (RUNGS.length - 1));
  const stepF = smooth((steps * (RUNGS.length - 1) - stepK) * 1.8);
  const rungY = (k: number) => RUNGS[Math.min(RUNGS.length - 1, k)];
  const climbY = lerp(rungY(stepK), rungY(stepK + 1), stepF) - 4;
  const climbR = lerp(AGENT_R, 36, steps);
  const climbOn = climbU * (1 - win(t, T.level + 0.2, 0.8));
  const places = win(t, T.exactly - 0.05, 0.6) * (1 - win(t, voice.at(1), 0.6));

  // the path, and what is said about it
  const pathU = win(t, T.path - 0.05, 1.4);
  const pathTag = win(t, T.sketch - 0.05, 0.5);
  const pathOn = 1 - win(t, T.bigger - 0.1, 0.8);
  const notCurve = life(t, T.noCurve - 0.05, voice.end(1) + 0.8, 0.4, 0.5);
  const papers = win(t, T.b35 - 0.05, 0.5) * (1 - win(t, voice.end(1) + 1.0, 0.5));

  // line 2
  const swell = win(t, T.trillion - 0.05, 0.8) * (1 - win(t, voice.end(2) + 0.2, 0.8));
  const dcTag = life(t, T.dataCenter - 0.05, voice.end(2) + 0.3, 0.4, 0.5);
  const labTag = life(t, T.lab - 0.05, voice.end(2) + 0.3, 0.4, 0.5);
  const ourWords = life(t, T.dataCenter - 0.05, voice.end(2) + 0.3, 0.4, 0.5);
  const frame = life(t, T.frontier - 0.05, voice.end(2) + 0.3, 0.6, 0.5);
  const gateIn = life(t, T.frontier + 0.2, voice.end(2) + 0.3, 0.5, 0.5);
  const gateOpen = win(t, T.gated - 0.05, 1.0);

  // line 3: on past the agent, then the bend
  const bendU = win(t, T.curve - 0.05, 1.6);
  const bendUp = win(t, T.flat - 0.05, 1.0);
  const bendOn = 1 - win(t, voice.at(4) - 0.2, 0.7);
  const fray = (at: number) => popIn(t, at - 0.05, 0.5);
  const catchUp = win(t, T.weights - 0.05, 1.3);

  // line 4: the stamps
  const stampsOn = 1 - win(t, T.bigger - 0.1, 0.6);

  // line 5
  const bracket = win(t, T.harness - 0.05, 0.9);

  return (
    <g>
      <CastDefs uid={UID} />
      <g opacity={planeIn}>
        {/* the plane */}
        {GRID.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.8} fill="#8fa3c4" opacity={0.3} />
        ))}
        {vGlow > 0 && <line x1={PLANE.ox} y1={PLANE.oy} x2={PLANE.ox} y2={PLANE.top} stroke={SLATE_LIT} strokeWidth={16} strokeLinecap="round" opacity={vGlow * 0.22} />}
        <line x1={PLANE.ox} y1={PLANE.oy} x2={PLANE.ox} y2={PLANE.top} stroke={SLATE_LIT} strokeWidth={4 + vGlow * 2} strokeLinecap="round" />
        <path d={`M${PLANE.ox - 9},${PLANE.top + 14} L${PLANE.ox},${PLANE.top - 2} L${PLANE.ox + 9},${PLANE.top + 14}`} fill="none" stroke={SLATE_LIT} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        {/* the ladder's rungs: one rail, one place to stand at each level */}
        {RUNGS.map((y, k) => {
          const u = win(t, T.ladder + k * 0.08, 0.4) * (1 - win(t, voice.at(1) + (RUNGS.length - k) * 0.05, 0.5));
          if (u <= 0) return null;
          const lit = places > 0 ? places : 0;
          return (
            <g key={k}>
              <line x1={PLANE.ox} x2={PLANE.ox + 70 * u} y1={y} y2={y} stroke={SLATE_LIT} strokeWidth={6} strokeLinecap="round" />
              {lit > 0 && <circle cx={PLANE.ox + 74} cy={y - 12} r={7} fill={ORANGE_LIT} opacity={lit} />}
            </g>
          );
        })}
        {hGlow > 0 && <Ribbon uid={UID} x0={PLANE.ox} x1={PLANE.right} y={PLANE.oy} h={30} lit={0.4} opacity={hGlow * 0.5} notch={1e4} />}
        <Ribbon uid={UID} x0={PLANE.ox} x1={PLANE.right} y={PLANE.oy} flow={flow} lit={0.55 * ribbonLit + hGlow * 0.3} />
        <Ribbon uid={UID} x0={PLANE.ox} x1={AX} y={PLANE.oy} h={16} flow={flow * 2} lit={ribbonLit} />
        <Txt x={PLANE.ox - 4} y={PLANE.top - 22} size={30 + vGlow * 4} anchor="start" color={SLATE_LIT}>
          Parameters
        </Txt>
        <Txt x={PLANE.right} y={PLANE.oy + 46} size={30 + hGlow * 4} anchor="end" color={ORANGE_LIT}>
          Horizon
        </Txt>
        <Txt x={GIANT.x + GIANT.r + 40} y={PLANE.top + 60} size={24} anchor="start" weight={500} italic color={MUTED} opacity={ladderOn}>
          the common story: one rail
        </Txt>

        {/* ───── the path ───── */}
        {pathU > 0 && pathOn > 0 && (
          <g opacity={pathOn}>
            {frame > 0 && (
              <path
                d={`M${P0.x - 30},${P0.y - 40 + Math.sin(t * 3) * 6} L${P1.x + 20},${P1.y - 56 + Math.cos(t * 2.6) * 6} L${P1.x + 26},${P1.y + 30} L${P0.x - 24},${P0.y + 34} Z`}
                fill="none"
                stroke={TEXT}
                strokeWidth={2}
                strokeDasharray="2 9"
                strokeLinecap="round"
                strokeDashoffset={-t * 14}
                opacity={frame * 0.7}
              />
            )}
            <line x1={P0.x} y1={P0.y} x2={lerp(P0.x, P1.x, pathU)} y2={lerp(P0.y, P1.y, pathU)} stroke={TEXT} strokeWidth={4} strokeDasharray="12 10" strokeDashoffset={-t * 18} strokeLinecap="round" />
            {pathU > 0.95 && (() => {
              const a = Math.atan2(P1.y - P0.y, P1.x - P0.x);
              return <path d={`M${P1.x},${P1.y} l${-Math.cos(a - 0.45) * 16},${-Math.sin(a - 0.45) * 16} l${-Math.cos(a + 0.45) * 16 + Math.cos(a - 0.45) * 16},${-Math.sin(a + 0.45) * 16 + Math.sin(a - 0.45) * 16} Z`} fill={TEXT} />;
            })()}
            <Txt x={(P0.x + P1.x) / 2 - 10} y={(P0.y + P1.y) / 2 - 26} size={26} weight={600} opacity={notCurve}>
              a path, not a curve
            </Txt>
            <Tag x={(P0.x + P1.x) / 2 + 30} y={(P0.y + P1.y) / 2 + 44} text="our sketch" anchor="middle" size={24} opacity={pathTag} />
            {/* the gate in front of the path */}
            {gateIn > 0 && (
              <g opacity={gateIn}>
                <line x1={GATE.x} x2={GATE.x} y1={GATE.y - 52} y2={GATE.y + 40} stroke="#c7d2e3" strokeWidth={5} />
                {[-1, 1].map((side) => {
                  const w = 34 * Math.cos(gateOpen * 1.35);
                  const x0 = GATE.x + side * 2;
                  return (
                    <g key={side}>
                      <rect x={side < 0 ? x0 - w : x0} y={GATE.y - 40} width={Math.max(1, w)} height={70} fill="#2a3245" stroke="#c7d2e3" strokeWidth={2} />
                      {[0.33, 0.66].map((f) => (
                        <line key={f} x1={side < 0 ? x0 - w * f : x0 + w * f} x2={side < 0 ? x0 - w * f : x0 + w * f} y1={GATE.y - 40} y2={GATE.y + 30} stroke="#c7d2e3" strokeWidth={1.5} />
                      ))}
                    </g>
                  );
                })}
              </g>
            )}
          </g>
        )}

        {/* ───── on past the agent: the bend, where coherence leaks ───── */}
        {bendU > 0 && bendOn > 0 && (
          <g opacity={bendOn}>
            <path d={BEND} fill="none" stroke={TEXT} strokeWidth={4} strokeDasharray="12 10" strokeDashoffset={-t * 18} pathLength={1000} strokeLinecap="round" opacity={1} clipPath={`url(#${UID}-bend)`} />
            <defs>
              <clipPath id={`${UID}-bend`}>
                <rect x={AX} y={AY - 200 * bendUp - 10} width={30 + 230 * bendU} height={240 + 200 * bendUp} />
              </clipPath>
            </defs>
            {[
              { at: T.stable, el: (k: number) => <Target x={BEND_END.x - 150} y={AY - 110} k={k} />, x: BEND_END.x - 150, y: AY - 110 },
              { at: T.remembered, el: (k: number) => <Notebook x={BEND_END.x - 70} y={AY - 170} k={k} />, x: BEND_END.x - 70, y: AY - 170 },
              { at: T.unrepeated, el: (k: number) => <NoRepeats x={BEND_END.x - 4} y={AY - 232} k={k} />, x: BEND_END.x - 4, y: AY - 232 },
            ].map((ic, i) => {
              const u = fray(ic.at);
              if (u <= 0) return null;
              const leak = win(t, ic.at + 0.6, 2.0);
              return (
                <g key={i} transform={`translate(${Math.sin(t * 13 + i) * 2.5 * leak},0)`} opacity={1 - leak * 0.35}>
                  {ic.el(Math.min(1.1, u))}
                  {/* what leaks out of it */}
                  {[0, 1, 2, 3].map((k) => {
                    const v = (((t - ic.at) * 0.6 + k / 4) % 1 + 1) % 1;
                    return <circle key={k} cx={ic.x + (k - 1.5) * 9} cy={ic.y + 26 + v * 40} r={3 * (1 - v)} fill={ORANGE_LIT} opacity={leak * (1 - v)} />;
                  })}
                </g>
              );
            })}
            {/* weights still buy it: a slate disc rises to meet the bend */}
            {catchUp > 0 && <GiantDisc uid={UID} x={BEND_END.x + 2} y={lerp(PLANE.oy - 30, BEND_END.y - 50, catchUp)} r={34} turn={-turn} label="" opacity={catchUp} />}
            <Txt x={1222} y={92} size={24} anchor="end" weight={600} opacity={win(t, T.coherence - 0.05, 0.5)}>
              the paper&apos;s named gap: long engineering runs
            </Txt>
            <Tag x={1222} y={124} text="the far end: our sketch" anchor="end" size={24} opacity={win(t, T.flat - 0.05, 0.5)} />
          </g>
        )}

        {/* ───── line 2: who gets to play ───── */}
        <PriceTag x={GIANT.x + 112} y={GIANT.y - 128} text="a data center purchase" o={dcTag} />
        <PriceTag x={AX + 40} y={AY - 112} text="a lab budget" o={labTag} />
        <Tag x={1222} y={64} text="our words, not the paper's" anchor="end" size={22} opacity={ourWords} />
        <Tag x={1222} y={92} text="the paper has no cost comparison" anchor="end" size={22} opacity={ourWords} />

        {/* ───── the giant and the agent ───── */}
        <GiantDisc uid={UID} x={GIANT.x} y={GIANT.y} r={GIANT.r * (1 + swell * 0.06)} turn={-turn} label=">1T" />
        {climbOn > 0 && (
          <g opacity={climbOn}>
            <AgentDisc uid={UID} x={CLIMB_X + (climbR - AGENT_R)} y={climbY - climbR + 4} r={climbR} turn={turn} active={0.3} />
          </g>
        )}
        <AgentDisc uid={UID} x={AX} y={AY} r={AGENT_R} turn={turn} active={0.8} glow={0.4 + bump(t, T.b35 + 0.5, 1.0) * 0.7 + bump(t, T.thirtyFive + 0.5, 1.0) * 0.6} />
        <Txt x={AX + AGENT_R + 12} y={AY + 11} size={30} anchor="start" weight={800} color={ORANGE_LIT}>
          35B
        </Txt>
        <text x={AX} y={AY - 42} textAnchor="middle" fontSize={28} fontFamily={ui} fontWeight={800} fill={ORANGE_LIT} stroke="rgba(6,8,12,0.9)" strokeWidth={4} paintOrder="stroke">
          45K
          <tspan fill={TEXT} fontWeight={600} dx={6}>
            tokens
          </tspan>
        </text>
        <Tag x={AX} y={PLANE.oy + 46} text="the paper's" anchor="middle" size={24} opacity={papers} />

        {/* ───── line 4: five stamps ───── */}
        {stampsOn > 0 &&
          STAMPS.map((st, i) => {
            const u = popIn(t, st.at - 0.05, 0.5);
            if (u <= 0) return null;
            const k = Math.min(1.12, u);
            const y = STAMP_Y;
            return (
              <g key={i} opacity={stampsOn}>
                <g transform={`translate(${st.x},${y}) scale(${k}) rotate(${(1 - clamp01(u)) * -20})`}>
                  <circle r={STAMP_R} fill="#141a26" stroke={i === 4 ? LOSS : ORANGE_LIT} strokeWidth={3} />
                  <circle r={STAMP_R - 7} fill="none" stroke={i === 4 ? LOSS : ORANGE_LIT} strokeWidth={1.2} strokeDasharray="3 4" opacity={0.7} />
                  {i === 0 && (
                    <g>
                      <path d="M-24,-26 L-24,22 L28,22" fill="none" stroke={SLATE_LIT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                      <line x1={-24} y1={22} x2={28} y2={22} stroke={ORANGE} strokeWidth={5} strokeLinecap="round" />
                      <circle cx={-10} cy={-12} r={10} fill={SLATE} />
                      <circle cx={16} cy={14} r={4} fill={ORANGE} />
                    </g>
                  )}
                  {i === 1 && (
                    <text y={13} textAnchor="middle" fontSize={38} fontFamily={ui} fontWeight={800}>
                      <tspan fill={WIN}>4</tspan>
                      <tspan fill={TEXT}> · </tspan>
                      <tspan fill={LOSS}>4</tspan>
                    </text>
                  )}
                  {i === 2 && (
                    <g>
                      <Txt x={0} y={2} size={24} weight={800} color={WIN} halo={false}>
                        64 → 192
                      </Txt>
                      <Txt x={0} y={28} size={20} weight={600} color={MUTED} halo={false}>
                        of 200
                      </Txt>
                    </g>
                  )}
                  {i === 3 && (
                    <g>
                      {[0, 1, 2, 3].map((j) => (
                        <circle key={j} cx={-30} cy={-24 + j * 16} r={6} fill={ORANGE} stroke="#fff" strokeWidth={1} />
                      ))}
                      {[0, 1, 2, 3].map((j) => (
                        <line key={j} x1={-24} y1={-24 + j * 16} x2={8} y2={0} stroke={ORANGE_LIT} strokeWidth={1.5} />
                      ))}
                      <circle cx={18} cy={0} r={15} fill={ORANGE} stroke="#fff" strokeWidth={2} />
                    </g>
                  )}
                  {i === 4 && (
                    <Txt x={0} y={9} size={26} weight={800} color={LOSS} halo={false}>
                      11 of 16
                    </Txt>
                  )}
                </g>
                <Txt x={st.x} y={st.below ? y + STAMP_R + 32 : y - STAMP_R - 18} size={24} weight={700} opacity={clamp01(u)}>
                  {st.label}
                </Txt>
              </g>
            );
          })}

        {/* ───── line 5: the harness, along the horizon ───── */}
        {bracket > 0 && (
          <g>
            <path d={`M${PLANE.ox + 14},${PLANE.oy + 20} L${PLANE.ox + 14},${PLANE.oy + 30} L${lerp(PLANE.ox + 14, AX - 20, bracket)},${PLANE.oy + 30} ${bracket > 0.98 ? `L${AX - 20},${PLANE.oy + 20}` : ''}`} fill="none" stroke={ORANGE_LIT} strokeWidth={3} />
            <Txt x={(PLANE.ox + AX) / 2} y={PLANE.oy + 64} size={28} weight={800} color={ORANGE_LIT} opacity={win(t, T.harness, 0.4)}>
              the harness
            </Txt>
          </g>
        )}
        {HARNESS.map((h, i) => {
          const u = win(t, h.at - 0.05, 0.6);
          if (u <= 0) return null;
          const y = lerp(PLANE.oy - 120, PLANE.oy - 40, smooth(u));
          return (
            <g key={i}>
              <line x1={h.x} x2={h.x} y1={y + 8} y2={PLANE.oy - 9} stroke={ORANGE_LIT} strokeWidth={2} opacity={u} />
              <circle cx={h.x} cy={PLANE.oy} r={6} fill="#fff4e6" opacity={u} />
              <Txt x={h.x} y={y} size={30} weight={700} opacity={clamp01(u * 1.5)}>
                {h.label}
              </Txt>
            </g>
          );
        })}
        {/* the shimmer of the lit axes at the end */}
        {hGlow > 0 && <Glow uid={UID} x={AX} y={AY} r={60} color={ORANGE} opacity={hGlow * 0.4 * (0.7 + 0.3 * Math.sin(t * 2))} />}
      </g>
    </g>
  );
}

export const vizScene = () => scene;
