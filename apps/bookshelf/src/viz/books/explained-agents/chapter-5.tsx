// Agents, chapter 5: a balance that weighs a claim against its evidence; 5,000 success claims streaming through an
// adversarial critic's gate into an accepted pile that is 93.3% true; and the balance again, standing on the gate.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  Beam,
  Bubble,
  CLAIM,
  CLAIM_INK,
  CLAIM_LIT,
  Card,
  CastDefs,
  Check,
  DIM,
  Dust,
  EVID,
  EVID_INK,
  EVID_LIT,
  FAIL,
  FAIL_LIT,
  Gate,
  Glow,
  INK,
  INK_SOFT,
  Magnifier,
  SOFT,
  TEXT,
  THOUGHT,
  Txt,
  WIN,
  WIN_LIT,
  XMark,
  beamEnds,
  blip,
  clamp01,
  fmt,
  lerp,
  mix,
  span,
  win,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-agents-5';
const D = voice.duration;

// ── the example (the book's own rates, not measured) and its seeded run ────
const BASE = 0.6;
const CATCH = 0.9;
const FALSE_FLAG = 0.02;
const BAYES = (BASE * (1 - FALSE_FLAG)) / (BASE * (1 - FALSE_FLAG) + (1 - BASE) * (1 - CATCH)); // 0.936
const N_TASKS = 5000;
let TP = 0;
let FP = 0;
interface Dot {
  good: boolean;
  accepted: boolean;
}
const DOTS: Dot[] = [];
{
  const rand = mulberry32(9);
  for (let i = 0; i < N_TASKS; i++) {
    const good = rand() < BASE;
    let accepted: boolean;
    if (good) {
      accepted = rand() >= FALSE_FLAG;
      if (accepted) TP++;
    } else {
      accepted = rand() >= CATCH;
      if (accepted) FP++;
    }
    if (DOTS.length < 220) DOTS.push({ good, accepted });
  }
}
const MEASURED = TP / (TP + FP); // 0.933
const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;

// ── the words ──────────────────────────────────────────────────────────────
const tBroken = voice.on(0, 'broken');
const tNothing = voice.on(0, 'costs almost nothing');
const tWorst = voice.on(0, 'worst case');
const tLook = voice.on(0, 'you look');
const tSucceeded = voice.on(1, 'succeeded');
const tExpensive = voice.on(1, 'expensive claim');
const tShip = voice.on(1, 'you ship');
const tWorks = voice.on(1, 'it works');
const tFixed = voice.on(1, 'it is fixed');
const tGreen = voice.on(1, 'the run is green');
const tEvidence = voice.on(1, 'evidence behind');
const tQuant = voice.at(2);
const t5000 = voice.on(2, 'five thousand');
const tEvery = voice.on(2, 'claims success');
const t60 = voice.on(2, 'sixty percent');
const tPrecision = voice.on(2, 'precision');
const tBaseRate = voice.on(2, 'base rate');
const tCritic = voice.on(3, 'adversarial critic');
const tSummary = voice.on(3, 'does not read');
const tInterrogates = voice.on(3, 'interrogates');
const tRejects = voice.on(3, 'rejects any claim');
const t90 = voice.on(3, 'ninety percent');
const t2 = voice.on(3, 'two percent');
const tRun = voice.at(4);
const tEveryDot = voice.on(4, 'every dot');
const tGreenDots = voice.on(4, 'green genuinely');
const tRedDots = voice.on(4, 'red is a false');
const tSends = voice.on(4, 'where the critic sends');
const tClean = voice.on(5, 'almost clean');
const t933 = voice.on(5, '93.3');
const t936 = voice.on(5, '93.6');
const tSlip = voice.on(5, 'a few red dots');
const tNever = voice.on(5, 'never deletes');
const tStrong = voice.at(6);
const tArtifacts = voice.on(6, 'artifacts');
const tRecording = voice.on(6, 'a recording');
const tDiffed = voice.on(6, 'diffed');
const tTest = voice.on(6, 'a test the agent');
const tFluent = voice.on(6, 'fluent');
const tWho = voice.at(7);
const tPosition = voice.on(7, 'position');
const tVerbosity = voice.on(7, 'verbosity');
const tSelf = voice.on(7, 'self-enhancement');
const tFixes = voice.on(7, 'propose fixes');
const tArc = voice.at(8);
const tEarly = voice.on(8, 'early in this series');
const tPredict = voice.on(8, 'predict the next token');
const tShelf = [voice.on(8, 'attention'), voice.on(8, 'training'), voice.on(8, 'retrieval'), voice.on(8, 'alignment'), voice.on(8, 'evaluation'), voice.on(8, 'inference')];
const tAct = voice.on(8, 'finally');
const tLast = voice.at(9);
const tPrediction = voice.on(9, 'prediction like any other');
const tCheap = voice.on(9, 'cheap belief');
const tExpensive9 = voice.on(9, 'expensive belief');
const tMachine = voice.on(9, 'a machine');

// ── layout ─────────────────────────────────────────────────────────────────
const PIV: P = [640, 196];
const BEAM_L = 250;
const HANG = 150;
const FIELD = { x0: 160, y0: 150, dx: 22, dy: 20, cols: 20 };
const dotHome = (i: number): P => [FIELD.x0 + (i % FIELD.cols) * FIELD.dx, FIELD.y0 + Math.floor(i / FIELD.cols) * FIELD.dy];
const GATE_X = 700;
const PILE = { x0: 850, dx: 20, cols: 18, accY: 132, rejY: 382 };
const PILE_POS: P[] = (() => {
  let a = 0;
  let r = 0;
  return DOTS.map((d) => {
    if (d.accepted) {
      const k = a++;
      return [PILE.x0 + (k % PILE.cols) * PILE.dx, PILE.accY + Math.floor(k / PILE.cols) * 20] as P;
    }
    const k = r++;
    return [PILE.x0 + (k % PILE.cols) * PILE.dx, PILE.rejY + Math.floor(k / PILE.cols) * 20] as P;
  });
})();
const BAR = { x: 160, y: 398, w: 360, h: 24 };

/** a pan hanging from a beam end: a shallow dish */
function Pan({ at, w = 190, label, labelO = 1 }: { at: P; w?: number; label?: string; labelO?: number }) {
  const [x, y] = at;
  const py = y + HANG;
  return (
    <g>
      <line x1={x} y1={y} x2={x - w / 2 + 10} y2={py} stroke="#b9c5d8" strokeWidth={2} />
      <line x1={x} y1={y} x2={x + w / 2 - 10} y2={py} stroke="#b9c5d8" strokeWidth={2} />
      <path d={`M ${x - w / 2} ${py} Q ${x} ${py + 30} ${x + w / 2} ${py} Z`} fill="#9aa8bf" stroke="#dbe3ef" strokeWidth={2} />
      {label && (
        <Txt x={x} y={py + 62} size={24} weight={700} color={SOFT} opacity={labelO}>
          {label}
        </Txt>
      )}
    </g>
  );
}
function Package({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M -22 -10 L 0 -20 L 22 -10 L 22 14 L 0 24 L -22 14 Z" fill="#c8945a" stroke="#7a5530" strokeWidth={2} />
      <path d="M -22 -10 L 0 0 L 22 -10 M 0 0 V 24" stroke="#7a5530" strokeWidth={2} fill="none" />
    </g>
  );
}
/** a ring dial filled to a share */
function Dial({ x, y, share, color, opacity = 1 }: { x: number; y: number; share: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const r = 40;
  const a = -Math.PI / 2 + share * Math.PI * 2;
  const large = share > 0.5 ? 1 : 0;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="none" stroke="#2a3448" strokeWidth={12} />
      {share > 0.001 && (
        <path d={`M ${x} ${y - r} A ${r} ${r} 0 ${large} 1 ${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" />
      )}
    </g>
  );
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── the balance, lines 0–1 and 9
  const scaleO = Math.max(1 - win(T, tQuant, 0.9, ease.move), win(T, tLast, 1.0));
  const late = T >= tLast;
  // claim on the left pan, evidence on the right
  const brokenIn = win(T, tBroken - 0.5, 0.8, ease.move);
  const brokenOut = win(T, tSucceeded - 0.2, 0.6);
  const brokenOn = late ? 0 : brokenIn * (1 - brokenOut);
  const parkU = win(T, tCheap - 0.2, 0.9, ease.move);
  const bigOn = late ? win(T, tExpensive9, 0.8, ease.move) : win(T, tSucceeded - 0.7, 0.8, ease.move);
  const evTimes = late ? [0, 1, 2, 3, 4].map((k) => tExpensive9 + 1.2 + k * 0.3) : [0, 1, 2, 3, 4].map((k) => tEvidence + k * 0.55);
  const evIn = evTimes.map((t) => win(T, t, 0.45, ease.pop));
  const evCount = evIn.reduce((a, b) => a + b, 0);
  const heavy = late ? win(T, tExpensive9 + 0.4, 0.8, ease.move) : win(T, tSucceeded + 0.1, 0.9, ease.move);
  const tilt = -(15 * heavy * bigOn * (1 - evCount / 5)) + 0.7 * Math.sin(T * 1.2);
  const [L, R] = beamEnds(PIV[0], PIV[1], BEAM_L, tilt);
  const panL: P = [L[0], L[1] + HANG];
  const panR: P = [R[0], R[1] + HANG];
  const bigText = late || T < tWorks ? 'it succeeded' : T < tFixed ? 'it works' : T < tGreen ? 'it’s fixed' : 'the run is green';
  const shipO = win(T, tShip, 0.5, ease.pop) * (late ? 0 : 1);
  const lookO = win(T, tLook, 0.4, ease.pop) * (1 - brokenOut);
  const ifFalse1 = win(T, tWorst, 0.5) * (1 - win(T, tSucceeded - 0.2, 0.5));
  const ifFalse2 = win(T, tShip + 0.4, 0.5) * (1 - win(T, tQuant - 0.6, 0.5));
  const panLabels = win(T, 0.3, 0.5);
  const gateUnder = win(T, tLast + 0.4, 0.9, ease.move);
  const machine = win(T, tMachine, 0.6);
  const predO = late ? win(T, tPrediction, 0.5) * (1 - win(T, tCheap - 0.5, 0.4)) : 0;

  // ── the field of claims
  const fieldO = Math.min(win(T, t5000 - 0.4, 0.8), 1 - win(T, tStrong, 0.7, ease.move));
  const ringSweep = win(T, tEvery, 1.0, ease.linear);
  const reveal = win(T, t60, 1.2, ease.linear);
  const countO = span(T, t5000, tCritic, 0.4, 0.6);
  const sixtyO = span(T, t60, tCritic, 0.4, 0.6);
  const barO = Math.min(win(T, tPrecision, 0.6), 1 - win(T, tStrong, 0.7, ease.move));
  const barShare = lerp(BASE, MEASURED, win(T, t933, 1.0, ease.move));
  const baseRateO = span(T, tBaseRate, tRun + 1.0, 0.4, 0.5);
  const stream = (i: number) => clamp01((T - (tRun + 0.4 + (i / DOTS.length) * 7.5)) / 1.3);

  // ── the critic
  const gateRise = win(T, tCritic - 0.3, 1.1, ease.move);
  const gateToBig = win(T, tStrong, 1.2, ease.move);
  const gateX = lerp(GATE_X, 880, gateToBig);
  const gateW = lerp(130, 220, gateToBig);
  const gateO = Math.min(gateRise, 1 - win(T, tArc, 0.8, ease.move));
  const criticLabel = span(T, tCritic, tArc, 0.5, 0.6);
  const summaryP = clamp01((T - tSummary) / 1.6);
  const evCardP = clamp01((T - tInterrogates) / 1.6);
  const rejectP = clamp01((T - tRejects) / 1.8);
  const d90 = win(T, t90, 0.9, ease.move);
  const d2 = win(T, t2, 0.9, ease.move);
  const dialsO = 1 - win(T, tRun + 0.6, 0.6, ease.move);
  const madeUpO = Math.min(win(T, t90, 0.5), 1 - win(T, tStrong, 0.6));
  const legendO = Math.min(win(T, tEveryDot, 0.5), 1 - win(T, tStrong, 0.6));
  const greenLab = Math.min(win(T, tGreenDots, 0.5), 1 - win(T, tStrong, 0.6));
  const redLab = Math.min(win(T, tRedDots, 0.5), 1 - win(T, tStrong, 0.6));
  const pilesO = Math.min(win(T, tSends, 0.5), 1 - win(T, tStrong, 0.6));
  const simO = Math.min(win(T, t933, 0.5), 1 - win(T, tStrong, 0.6));
  const formulaO = Math.min(win(T, t936, 0.5), 1 - win(T, tStrong, 0.6));
  const slipO = Math.min(win(T, tSlip, 0.5), 1 - win(T, tStrong, 0.6));
  const doubtO = Math.min(blip(T, tNever, 1.6) + win(T, tNever, 0.4) * 0.5, 1 - win(T, tStrong, 0.6));
  const cleanGlow = blip(T, tClean, 1.4);

  // ── artifacts
  const artO = Math.min(win(T, tArtifacts, 0.5), 1 - win(T, tWho, 0.7, ease.move));
  const art = [tRecording, tDiffed, tTest].map((t) => win(T, t, 0.5, ease.pop));
  const proseP = clamp01((T - (tFluent - 0.7)) / 1.8);
  const slots = win(T, tStrong + 0.4, 1.0, ease.move);

  // ── who checks the critic
  const whoO = Math.min(win(T, tWho, 0.6), 1 - win(T, tArc, 0.7, ease.move));
  const tags = [tPosition, tVerbosity, tSelf].map((t) => win(T, t, 0.4, ease.pop));
  const patches = [win(T, tFixes + 0.3, 0.4, ease.pop), win(T, tFixes + 0.7, 0.4, ease.pop)];

  // ── the shelf
  const shelfO = Math.min(win(T, tArc + 0.4, 0.8), 1 - win(T, tLast, 0.8, ease.move));
  const shelfNames = ['predict the next token', 'attention', 'training', 'retrieval', 'alignment', 'evaluation', 'inference', 'act'];
  const shelfIn = [tEarly, ...tShelf, tAct].map((t) => win(T, t, 0.6, ease.move));
  const actLit = win(T, voice.on(8, 'to act'), 0.6);

  const brokenPos: P = late ? [lerp(400, 170, parkU), lerp(60, 130, parkU)] : [panL[0], lerp(panL[1] - 170, panL[1] - 44, brokenIn)];
  const brokenO = late ? win(T, tCheap - 0.2, 0.4) : brokenIn * (1 - brokenOut);

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      {/* ── the balance ── */}
      {scaleO > 0.01 && (
        <g opacity={scaleO}>
          {late && gateUnder > 0.01 && (
            <g opacity={gateUnder}>
              <Gate x={PIV[0]} top={lerp(470, PIV[1] + 8, gateUnder)} bottom={480} width={130} uid={UID} glow={machine} />
            </g>
          )}
          {!late && <rect x={PIV[0] - 7} y={PIV[1]} width={14} height={280} rx={5} fill={`url(#${UID}-metal)`} />}
          {!late && <rect x={PIV[0] - 70} y={470} width={140} height={14} rx={6} fill="#6b7890" />}
          <Beam x={PIV[0]} y={PIV[1]} L={BEAM_L} deg={tilt} uid={UID} />
          <Pan at={L} label="the claim" labelO={panLabels} />
          <Pan at={R} label="evidence" labelO={panLabels} />
          {!late && (
            <Txt x={PIV[0]} y={536} size={26} weight={600} color={SOFT} opacity={win(T, tNothing, 0.6)}>
              a claim weighs what it costs you if it is false
            </Txt>
          )}
          {/* evidence cards, stacked on the right pan */}
          {evIn.map((u, k) => {
            if (u <= 0.01) return null;
            const y = panR[1] - 18 - k * 22;
            return (
              <g key={k} opacity={u} transform={`translate(0 ${(1 - u) * -40})`}>
                <Card x={panR[0] - 60} y={y - 14} w={120} h={26} edge={EVID} uid={UID} />
              </g>
            );
          })}
          {/* the heavy claim on the left pan */}
          {bigOn > 0.01 && (
            <g>
              <Bubble cx={panL[0]} cy={lerp(panL[1] - 200, panL[1] - 64, bigOn)} w={250} h={60} uid={UID} tail="down" opacity={bigOn} glow={heavy * 0.5}>
                <Txt x={panL[0]} y={lerp(panL[1] - 200, panL[1] - 64, bigOn) + 10} size={28} weight={800} color={CLAIM_INK}>
                  {bigText}
                </Txt>
              </Bubble>
              <Package x={panL[0] + 62} y={panL[1] - 6} s={0.8} opacity={shipO} />
            </g>
          )}
          {/* "it's broken": light on the pan in line 0; parked aside, unweighed, in line 9 */}
          <Bubble cx={brokenPos[0]} cy={brokenPos[1]} w={210} h={56} uid={UID} tail="down" opacity={brokenO}>
            <Txt x={brokenPos[0]} y={brokenPos[1] + 10} size={28} weight={800} color={CLAIM_INK}>
              it’s broken
            </Txt>
          </Bubble>
          {lookO > 0.01 && !late && <Magnifier x={brokenPos[0] + 128} y={brokenPos[1] + 4} s={1.6} color={SOFT} opacity={lookO} />}
          <Txt x={PIV[0]} y={86} size={30} weight={700} color={SOFT} opacity={late ? 0 : ifFalse1}>
            if false: you look, it’s fine
          </Txt>
          <Txt x={PIV[0]} y={86} size={30} weight={800} color={CLAIM_LIT} opacity={late ? 0 : ifFalse2}>
            if false: you shipped it
          </Txt>
          {/* line 9 */}
          <Bubble cx={PIV[0]} cy={96} w={250} h={58} uid={UID} tail="down" opacity={predO}>
            <Txt x={PIV[0]} y={106} size={28} weight={800} color={CLAIM_INK}>
              it succeeded
            </Txt>
          </Bubble>
          <Txt x={170} y={196} size={24} weight={700} color={SOFT} opacity={late ? win(T, tCheap + 0.3, 0.5) : 0}>
            bad news:
          </Txt>
          <Txt x={170} y={224} size={24} weight={700} color={SOFT} opacity={late ? win(T, tCheap + 0.3, 0.5) : 0}>
            cheap to believe
          </Txt>
          <Txt x={PIV[0]} y={86} size={30} weight={800} color={EVID_LIT} opacity={late ? win(T, tExpensive9 + 1.0, 0.5) : 0}>
            good news: needs evidence
          </Txt>
          <Txt x={PIV[0]} y={530} size={30} weight={800} color={EVID_LIT} opacity={late ? machine : 0}>
            a machine decides, not a mood
          </Txt>
        </g>
      )}

      {/* ── the field of claims ── */}
      {fieldO > 0.01 && (
        <g opacity={fieldO}>
          {DOTS.map((d, i) => {
            const [hx, hy] = dotHome(i);
            const u = stream(i);
            const [tx, ty] = PILE_POS[i];
            const gx = GATE_X;
            const gy = 300 + ((i % 7) - 3) * 14;
            let x = hx;
            let y = hy;
            if (u > 0) {
              if (u < 0.5) {
                const v = ease.move(u / 0.5);
                x = lerp(hx, gx, v);
                y = lerp(hy, gy, v);
              } else {
                const v = ease.move((u - 0.5) / 0.5);
                x = lerp(gx, tx, v);
                y = lerp(gy, ty, v);
              }
            }
            const shownCol = clamp01(reveal * DOTS.length - i) > 0.5;
            const col = shownCol ? (d.good ? EVID_LIT : FAIL_LIT) : '#c8d2e0';
            const ring = clamp01(ringSweep * DOTS.length - i) > 0 && u < 0.5;
            const appear = clamp01((T - (t5000 - 0.4) - (i / DOTS.length) * 0.9) / 0.3);
            return (
              <g key={i} opacity={appear}>
                {ring && <circle cx={x} cy={y} r={9.5} fill="none" stroke={CLAIM_LIT} strokeWidth={2} opacity={0.9} />}
                <circle cx={x} cy={y} r={6} fill={col} />
                {slipO > 0.01 && d.accepted && !d.good && u >= 1 && <circle cx={x} cy={y} r={13} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={slipO} />}
              </g>
            );
          })}
          {cleanGlow > 0.01 && <rect x={PILE.x0 - 16} y={PILE.accY - 16} width={PILE.cols * PILE.dx + 12} height={8 * 20 + 12} rx={14} fill={EVID} opacity={0.12 * cleanGlow} />}
        </g>
      )}
      {/* line 2: the count and the base rate */}
      <Txt x={980} y={210} size={80} weight={800} color={TEXT} opacity={countO}>
        {fmt(N_TASKS)}
      </Txt>
      <Txt x={980} y={248} size={24} weight={600} color={SOFT} opacity={countO}>
        tasks, each claims success
      </Txt>
      <Txt x={980} y={290} size={22} weight={500} color={DIM} opacity={countO}>
        an example, made-up rates
      </Txt>
      <Txt x={980} y={350} size={34} weight={800} color={EVID_LIT} opacity={sixtyO}>
        60% truly succeeded
      </Txt>
      {/* the precision bar */}
      {barO > 0.01 && (
        <g opacity={barO}>
          <Txt x={BAR.x} y={BAR.y - 12} size={22} weight={700} anchor="start" color={TEXT} opacity={1 - win(T, t933 - 0.4, 0.4)}>
            precision = true claims ÷ claims accepted
          </Txt>
          <rect x={BAR.x} y={BAR.y} width={BAR.w} height={BAR.h} rx={6} fill="#1c2538" />
          <rect x={BAR.x} y={BAR.y} width={BAR.w * barShare} height={BAR.h} rx={6} fill={EVID} />
          <rect x={BAR.x + BAR.w * barShare} y={BAR.y} width={BAR.w * (1 - barShare)} height={BAR.h} fill={FAIL} opacity={0.85 + 0.15 * doubtO} />
          {doubtO > 0.01 && <rect x={BAR.x + BAR.w * barShare - 3} y={BAR.y - 4} width={BAR.w * (1 - barShare) + 6} height={BAR.h + 8} rx={6} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={doubtO} />}
          <Txt x={BAR.x + BAR.w + 16} y={BAR.y + 22} size={34} weight={800} anchor="start" color={EVID_LIT} opacity={1 - win(T, t933 - 0.4, 0.4)}>
            {T < t933 ? '60%' : pct1(MEASURED)}
          </Txt>
          <Txt x={BAR.x} y={BAR.y + 58} size={22} weight={500} anchor="start" color={SOFT} opacity={baseRateO}>
            base rate = how often it’s true to begin with
          </Txt>
        </g>
      )}

      {/* ── the critic's gate ── */}
      {gateO > 0.01 && (
        <g opacity={gateO}>
          <Gate x={gateX} top={lerp(470, 110, gateRise)} bottom={470} width={gateW} uid={UID} glow={0.3 + 0.4 * blip(T, tSends, 1.2)} />
          {slots > 0.01 &&
            [190, 300, 410].map((y, k) => {
              const f = win(T, [tRecording, tDiffed, tTest][k] + 0.7, 0.5, ease.pop);
              return (
                <g key={k} opacity={slots * artO}>
                  <rect x={gateX - 40} y={y - 22} width={80} height={44} rx={8} fill={EVID} fillOpacity={0.35 * f} stroke={EVID_LIT} strokeWidth={2.5} strokeDasharray={f > 0.5 ? undefined : '6 5'} />
                  {f > 0.01 && <Check x={gateX} y={y} s={0.9 * f} color={EVID_LIT} width={4} />}
                </g>
              );
            })}
          <Txt x={gateX} y={88} size={30} weight={800} color={TEXT} opacity={criticLabel}>
            {gateToBig > 0.5 ? 'critic' : 'adversarial critic'}
          </Txt>
        </g>
      )}
      {/* line 3: what the critic does */}
      {summaryP > 0 && summaryP < 1 && (
        <Bubble cx={lerp(560, 640, Math.min(1, summaryP * 2.5))} cy={lerp(210, 120, clamp01(summaryP * 2.5 - 1))} w={150} h={44} uid={UID} tail="none" opacity={1 - clamp01((summaryP - 0.7) / 0.3)}>
          <Txt x={lerp(560, 640, Math.min(1, summaryP * 2.5))} y={lerp(210, 120, clamp01(summaryP * 2.5 - 1)) + 8} size={22} weight={700} color={CLAIM_INK}>
            summary
          </Txt>
        </Bubble>
      )}
      {evCardP > 0 && evCardP < 1 && (
        <g opacity={1 - clamp01((evCardP - 0.75) / 0.25)}>
          <Card x={GATE_X - 50} y={268} w={100} h={50} edge={EVID} uid={UID} glow={blip(T, tInterrogates + 0.5, 0.9)} />
          <Magnifier x={GATE_X + 4} y={292} s={1.5} color={INK} />
        </g>
      )}
      {rejectP > 0 && rejectP < 1 && (
        <g opacity={1 - clamp01((rejectP - 0.75) / 0.25)} transform={`translate(0 ${clamp01((rejectP - 0.5) / 0.5) * 60})`}>
          <Bubble cx={GATE_X} cy={170} w={110} h={44} uid={UID} tail="none" dashed>
            <rect x={GATE_X - 30} y={160} width={60} height={20} rx={4} fill="none" stroke={EVID} strokeWidth={2} strokeDasharray="4 3" />
          </Bubble>
          <XMark x={GATE_X} y={170} s={1.6 * win(T, tRejects + 0.5, 0.3, ease.pop)} color={FAIL_LIT} width={5} />
        </g>
      )}
      {dialsO > 0.01 && (d90 > 0.01 || d2 > 0.01) && (
        <g opacity={dialsO}>
          <Dial x={880} y={200} share={0.9 * d90} color={FAIL_LIT} opacity={win(T, t90, 0.4)} />
          <Txt x={880} y={210} size={24} weight={800} color={FAIL_LIT} opacity={win(T, t90, 0.4)}>
            90%
          </Txt>
          <Txt x={940} y={194} size={24} weight={700} anchor="start" color={TEXT} opacity={win(T, t90, 0.4)}>
            critic catches 90%
          </Txt>
          <Txt x={940} y={222} size={22} weight={500} anchor="start" color={SOFT} opacity={win(T, t90, 0.4)}>
            of false claims
          </Txt>
          <Dial x={880} y={330} share={0.02 * d2} color={EVID_LIT} opacity={win(T, t2, 0.4)} />
          <Txt x={880} y={340} size={24} weight={800} color={EVID_LIT} opacity={win(T, t2, 0.4)}>
            2%
          </Txt>
          <Txt x={940} y={324} size={24} weight={700} anchor="start" color={TEXT} opacity={win(T, t2, 0.4)}>
            wrongly rejects 2%
          </Txt>
          <Txt x={940} y={352} size={22} weight={500} anchor="start" color={SOFT} opacity={win(T, t2, 0.4)}>
            of true claims
          </Txt>
        </g>
      )}
      <Txt x={1220} y={60} size={21} weight={500} anchor="end" color={DIM} opacity={madeUpO}>
        example rates, made up
      </Txt>
      {/* line 4: the legend and the piles */}
      <Txt x={60} y={60} size={22} weight={600} anchor="start" color={SOFT} opacity={legendO}>
        5,000 simulated tasks (a few hundred shown)
      </Txt>
      <Txt x={FIELD.x0 + 9.5 * FIELD.dx - 40} y={FIELD.y0 - 24} size={24} weight={800} anchor="end" color={EVID_LIT} opacity={greenLab * (1 - pilesO)}>
        green = true
      </Txt>
      <Txt x={FIELD.x0 + 9.5 * FIELD.dx - 20} y={FIELD.y0 - 24} size={24} weight={800} anchor="start" color={FAIL_LIT} opacity={redLab * (1 - pilesO)}>
        red = false claim
      </Txt>
      <Txt x={PILE.x0 + 8.5 * PILE.dx} y={PILE.accY - 26} size={28} weight={800} color={EVID_LIT} opacity={pilesO}>
        accepted
      </Txt>
      <Txt x={PILE.x0 + 8.5 * PILE.dx} y={PILE.rejY - 26} size={28} weight={800} color={FAIL_LIT} opacity={pilesO}>
        rejected
      </Txt>
      <Txt x={PILE.x0 + 8.5 * PILE.dx} y={PILE.rejY + 116} size={22} weight={600} color={SOFT} opacity={pilesO * (1 - win(T, t933 - 0.5, 0.5))}>
        green = true · red = false claim
      </Txt>
      {/* line 5: the numbers */}
      <Txt x={340} y={200} size={96} weight={800} color={EVID_LIT} opacity={simO}>
        {pct1(MEASURED)}
      </Txt>
      <Txt x={340} y={240} size={24} weight={600} color={SOFT} opacity={simO}>
        {`${fmt(TP)} true + ${fmt(FP)} false accepted`}
      </Txt>
      <Txt x={340} y={300} size={32} weight={800} color={TEXT} opacity={formulaO}>
        {`formula: ${pct1(BAYES)}`}
      </Txt>
      <Txt x={340} y={334} size={21} weight={500} color={SOFT} opacity={formulaO}>
        0.6×0.98 ÷ (0.6×0.98 + 0.4×0.10) = 0.936
      </Txt>

      {/* ── artifacts, not prose ── */}
      {artO > 0.01 && (
        <g opacity={artO}>
          <Txt x={420} y={100} size={34} weight={800} color={EVID_LIT}>
            artifacts, not prose
          </Txt>
          {/* a recording */}
          <g opacity={art[0]} transform={`translate(${(1 - art[0]) * -30} 0)`}>
            <rect x={140} y={160} width={150} height={64} rx={6} fill="#1b2232" stroke={EVID} strokeWidth={2.5} />
            {[0, 1, 2, 3, 4, 5, 6].map((k) => (
              <g key={k}>
                <rect x={148 + k * 20} y={164} width={10} height={7} rx={1.5} fill={SOFT} opacity={0.6} />
                <rect x={148 + k * 20} y={213} width={10} height={7} rx={1.5} fill={SOFT} opacity={0.6} />
              </g>
            ))}
            <path d="M 205 192 a 12 12 0 1 1 6 10" fill="none" stroke={EVID_LIT} strokeWidth={3} />
            <path d="M 200 190 l 6 6 l 5 -7" fill="none" stroke={EVID_LIT} strokeWidth={3} />
            <Txt x={310} y={200} size={24} weight={700} anchor="start" color={TEXT}>
              a recording you can replay
            </Txt>
          </g>
          {/* a diff */}
          <g opacity={art[1]} transform={`translate(${(1 - art[1]) * -30} 0)`}>
            <rect x={140} y={270} width={150} height={64} rx={6} fill="#f4ecdb" stroke={EVID} strokeWidth={2.5} />
            {[0, 1, 2, 3].map((k) => (
              <g key={k}>
                <rect x={150} y={279 + k * 12} width={58} height={6} rx={2} fill={k === 2 ? FAIL : INK_SOFT} opacity={0.8} />
                <rect x={222} y={279 + k * 12} width={58} height={6} rx={2} fill={k === 2 ? FAIL : INK_SOFT} opacity={0.8} />
              </g>
            ))}
            <Txt x={310} y={300} size={24} weight={700} anchor="start" color={TEXT}>
              diffed
            </Txt>
            <Txt x={392} y={300} size={22} weight={500} anchor="start" color={SOFT}>
              = compared to the known answer
            </Txt>
          </g>
          {/* a test the agent did not write */}
          <g opacity={art[2]} transform={`translate(${(1 - art[2]) * -30} 0)`}>
            <Card x={140} y={380} w={150} h={64} edge={EVID} uid={UID}>
              <Check x={166} y={402} s={0.6} color={EVID_INK} width={3} />
              <Check x={166} y={424} s={0.6} color={EVID_INK} width={3} />
              <rect x={182} y={398} width={70} height={6} rx={2} fill={INK_SOFT} opacity={0.6} />
              <rect x={182} y={420} width={56} height={6} rx={2} fill={INK_SOFT} opacity={0.6} />
            </Card>
            <Txt x={310} y={420} size={24} weight={700} anchor="start" color={TEXT}>
              a test the agent did not write
            </Txt>
          </g>
          {/* fluent prose, bouncing off */}
          {proseP > 0 && proseP < 1 && (() => {
            const hit = 0.45;
            const u = proseP < hit ? proseP / hit : 1 - (proseP - hit) * 1.2;
            const x = lerp(600, 790, ease.move(clamp01(u)));
            const y = 500;
            return (
              <g opacity={1 - clamp01((proseP - 0.8) / 0.2)}>
                <rect x={x - 60} y={y - 26} width={120} height={52} rx={6} fill="#e9e2d3" />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={x - 50} y={y - 16 + k * 13} width={k === 2 ? 60 : 100} height={5} rx={2} fill={INK_SOFT} opacity={0.6} />
                ))}
                {proseP > hit && <XMark x={x} y={y} s={1.5} color={FAIL_LIT} width={5} />}
              </g>
            );
          })()}
          <Txt x={520} y={510} size={26} weight={800} anchor="end" color={FAIL_LIT} opacity={win(T, tFluent, 0.4)}>
            fluent prose ✗
          </Txt>
        </g>
      )}

      {/* ── who checks the critic? ── */}
      {whoO > 0.01 && (
        <g opacity={whoO}>
          <Gate x={1150} top={250} bottom={420} width={80} uid={UID} />
          <Txt x={1150} y={206} size={22} weight={700} color={SOFT}>
            who checks this?
          </Txt>
          <Magnifier x={1060} y={260} s={2.2} color={WIN_LIT} />
          {['position: favours the first answer', 'verbosity: favours the longer answer', 'self-enhancement: may favour its own answers'].map((t, k) => {
            const y = 190 + k * 100;
            const o = tags[k];
            if (o <= 0.01) return null;
            const [name, rest] = t.split(': ');
            return (
              <g key={k} opacity={o} transform={`translate(${(1 - o) * -30} 0)`}>
                <line x1={660} y1={y} x2={gateX - gateW / 2 - 6} y2={240 + k * 70} stroke={SOFT} strokeWidth={1.5} opacity={0.6} />
                <rect x={110} y={y - 34} width={550} height={64} rx={10} fill="#f4ecdb" />
                <Txt x={132} y={y - 6} size={24} weight={800} anchor="start" color={INK}>
                  {`${name}:`}
                </Txt>
                <Txt x={132} y={y + 20} size={22} weight={600} anchor="start" color={INK_SOFT}>
                  {rest}
                </Txt>
                {k < 2 && patches[k] > 0.01 && (
                  <g opacity={patches[k]}>
                    <rect x={590} y={y - 26} width={54} height={48} rx={8} fill={EVID} transform={`rotate(-6 617 ${y})`} />
                    <Check x={617} y={y} s={0.9} color="#fff" width={4} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ── the shelf ── */}
      {shelfO > 0.01 && (
        <g opacity={shelfO}>
          <line x1={90} x2={1190} y1={400} y2={400} stroke="#6b5640" strokeWidth={8} strokeLinecap="round" />
          {shelfNames.map((name, k) => {
            const u = shelfIn[k];
            if (u <= 0.01) return null;
            const x = 150 + k * 140;
            const isAct = k === 7;
            const lit = isAct ? actLit : 0;
            const col = isAct ? mix('#3a465c', CLAIM, lit) : k === 0 ? '#4a6fa5' : '#34405a';
            return (
              <g key={k} opacity={u} transform={`translate(${(1 - u) * 80} 0)`}>
                {isAct && <Glow x={x} y={300} r={110} color={CLAIM} opacity={lit} />}
                <rect x={x - 46} y={190} width={92} height={206} rx={8} fill={col} stroke={isAct ? CLAIM_LIT : '#5b6a85'} strokeWidth={2} />
                <rect x={x - 46} y={216} width={92} height={8} fill="#ffffff" opacity={0.15} />
                <rect x={x - 46} y={360} width={92} height={8} fill="#ffffff" opacity={0.15} />
                {isAct && (
                  <g opacity={0.6 + 0.4 * lit}>
                    <circle cx={x} cy={292} r={30} fill="none" stroke="#fff" strokeWidth={4} />
                    <circle cx={x + 30 * Math.cos(T * 1.5)} cy={292 + 30 * Math.sin(T * 1.5)} r={6} fill="#fff" />
                  </g>
                )}
                {k === 0 ? (
                  <g>
                    <Txt x={x} y={442} size={22} weight={700} color={TEXT}>
                      predict the
                    </Txt>
                    <Txt x={x} y={468} size={22} weight={700} color={TEXT}>
                      next token
                    </Txt>
                  </g>
                ) : (
                  <Txt x={x} y={442} size={isAct ? 32 : 22} weight={isAct ? 900 : 700} color={isAct ? CLAIM_LIT : TEXT}>
                    {isAct ? 'act' : name}
                  </Txt>
                )}
              </g>
            );
          })}
          <Txt x={150} y={160} size={24} weight={700} color={SOFT} opacity={shelfIn[0]}>
            early in this series
          </Txt>
          <Txt x={150 + 7 * 140} y={160} size={26} weight={800} color={CLAIM_LIT} opacity={actLit}>
            now:
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
void CLAIM;
void THOUGHT;
void WIN;
void FAIL;
