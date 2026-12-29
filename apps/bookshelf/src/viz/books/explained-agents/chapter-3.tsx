// Agents, chapter 3: the context window as one tall steel-blue bar, filled to scale — 490 tokens a step fills 128,000
// at step 258; the same steps become a staircase of re-reads; retrieval flattens it; and the trade ends on one line.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CLAIM,
  CLAIM_LIT,
  CastDefs,
  Card,
  DIM,
  Dust,
  EVID,
  EVID_LIT,
  FAIL,
  FAIL_LIT,
  Glow,
  Link,
  SOFT,
  TEXT,
  THOUGHT,
  THOUGHT_LIT,
  Txt,
  WIN,
  WIN_LIT,
  WindowBar,
  XMark,
  blip,
  clamp01,
  fmt,
  lerp,
  span,
  win,
} from './cast';
import type { Slab } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-agents-3';
const D = voice.duration;

// ── the example's numbers (the book's own, not measured) ───────────────────
const WINDOW = 128_000;
const PROMPT = 1_200;
const THINK = 60;
const ACTN = 30;
const OBSV = 400;
const STEP = THINK + ACTN + OBSV; // 490
const FULL_AT = Math.floor((WINDOW - PROMPT) / STEP); // 258
const FULL_EXACT = (WINDOW - PROMPT) / STEP; // 258.78
const N100 = 100;
const readAt = (n: number) => PROMPT + STEP * n; // tokens the model reads at step n
const TOTAL100 = Array.from({ length: N100 }, (_, i) => readAt(i + 1)).reduce((a, b) => a + b, 0); // 2,594,500
const PROMPT_PART = PROMPT * N100; // 120,000
const STEP_PART = TOTAL100 - PROMPT_PART; // 2,474,500
const TRANSCRIPT100 = readAt(N100); // 50,200
const RECALL = 3;
const PER_STEP_RAG = PROMPT + THINK + ACTN + RECALL * OBSV; // 2,490
const RAG100 = N100 * (PER_STEP_RAG + OBSV); // 289,000
const RATIO = Math.round(TOTAL100 / RAG100); // 9
const cumFull = (n: number) => PROMPT * n + (STEP * n * (n + 1)) / 2;
const cumRag = (n: number) => (PER_STEP_RAG + OBSV) * n;

// ── the words ──────────────────────────────────────────────────────────────
const tWindow = voice.on(0, 'context window');
const tThought = voice.on(0, 'thought');
const tAction = voice.on(0, 'action');
const tResult = voice.on(0, 'tool result');
const tNotExist = voice.on(0, 'does not exist');
const t128 = voice.on(1, 'hundred twenty eight');
const tPrompt = voice.on(1, 'twelve hundred');
const tEachStep = voice.on(1, 'each loop step');
const t490 = voice.on(1, 'four hundred ninety');
const tMostly = voice.on(1, 'mostly');
const tRate = voice.at(2);
const t258 = voice.on(2, 'two hundred fifty eight');
const tArith = voice.on(2, 'arithmetic');
const tVicious = voice.on(3, 'the vicious one');
const tReReads = voice.on(3, 'each step re-reads');
const tStep10 = voice.on(3, 'step ten');
const tStep100 = voice.on(3, 'step a hundred');
const tSquare = voice.on(3, 'grow with the square');
const tBy100 = voice.at(4);
const t26M = voice.on(4, 'two point six million');
const t50k = voice.on(4, 'transcript of fifty thousand');
const tRepurchased = voice.on(4, 'repurchased');
const tFix = voice.at(5);
const tMoveOut = voice.on(5, 'move old observations');
const tEmbed = voice.on(5, 'embed');
const tThree = voice.on(5, 'three most relevant');
const t2500 = voice.on(5, 'twenty five hundred');
const tSame = voice.at(6);
const t289 = voice.on(6, 'two hundred eighty nine');
const t26b = voice.on(6, 'two point six million');
const tNine = voice.on(6, 'nine times fewer');
const tCaching = voice.on(6, 'caching');
const tTrade = voice.at(7);
const tKeep = voice.on(7, 'keep everything');
const tRetrieve = voice.on(7, 'retrieve');
const tSomewhere = voice.on(7, 'somewhere on that line');
const tQuad = voice.on(7, 'quadratically');
const tRecall = voice.on(7, 'perfect recall');
const tLinear = voice.on(7, 'linearly');
const tMiss = voice.on(7, 'can miss');
const tMemory = voice.at(8);
const tTwenty = voice.on(8, 'twenty good steps');

// ── layout ─────────────────────────────────────────────────────────────────
// phase A: the window, centred
const BAR_A = { x: 500, y: 60, w: 140, h: 440 };
const KA = (BAR_A.h - 12) / WINDOW; // stage units per token
const STEP_PX = STEP * KA;
// phase B: the staircase of re-reads
const ST = { x0: 236, base: 482, top: 132, colW: 7, colGap: 1 };
const KS = (ST.base - ST.top) / TRANSCRIPT100;
const colX = (n: number) => ST.x0 + (n - 1) * (ST.colW + ST.colGap);
// phase C: the window at the left, its bottom magnified, and the store
const BAR_C = { x: 110, y: 60, w: 80, h: 440 };
const ZOOM = { x: 330, w: 84, bottom: 470 };
const KZ = 0.12;
const STORE = { x: 790, y: 182, cols: 4, rows: 4, cw: 92, ch: 58, gap: 10 };
// phase D: the race
const PL = { x0: 190, x1: 860, base: 492, top: 132 };
const KP = (PL.base - PL.top) / 2_600_000;
const plotX = (n: number) => PL.x0 + (n / N100) * (PL.x1 - PL.x0);
const plotY = (v: number) => PL.base - v * KP;
// phase E: the trade line
const LINE = { y: 300, x0: 300, x1: 980 };

const PATTERN = (id: string, k: number) => {
  const h = STEP * k;
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={10} height={h}>
      <rect x={0} y={0} width={10} height={OBSV * k} fill={EVID} />
      <rect x={0} y={OBSV * k} width={10} height={ACTN * k} fill={CLAIM} />
      <rect x={0} y={(OBSV + ACTN) * k} width={10} height={THINK * k} fill={THOUGHT} />
    </pattern>
  );
};

// receipts sweep, card shuffle and the like are derived from one clock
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

  // ── phase A: the window
  const arrive = win(T, 0, 1.6, ease.move);
  const ax = lerp(1150, BAR_A.x, arrive);
  const aw = lerp(48, BAR_A.w, arrive);
  const ay = lerp(130, BAR_A.y, arrive);
  const ah = lerp(340, BAR_A.h, arrive);
  const leaveA = win(T, tVicious, 1.2, ease.move);
  const phaseA = 1 - leaveA;
  const nameO = span(T, tWindow, tVicious, 0.5, 0.6);
  const demo = [tThought, tAction, tResult].map((t) => win(T, t, 0.45, ease.pop));
  const demoOut = win(T, voice.end(0) + 2.0, 0.6, ease.move);
  const outsideO = span(T, tNotExist, voice.end(0) + 2.0, 0.5, 0.6);
  const scaleO = win(T, t128, 0.5) * phaseA;
  const promptIn = win(T, tPrompt, 0.6, ease.move);
  const promptLabel = span(T, tPrompt + 0.2, tRate + 1.5, 0.4, 0.5);
  const oneStep = win(T, tEachStep, 0.6, ease.move);
  const runP = clamp01((T - (tRate + 0.2)) / (t258 + 0.5 - (tRate + 0.2)));
  const steps = T < tRate + 0.2 ? (oneStep > 0 ? 1 : 0) : Math.max(1, Math.round(runP * FULL_AT));
  const full = win(T, t258 + 0.5, 0.4);
  const zoomO = span(T, tEachStep, tRate + 1.0, 0.5, 0.5);
  const partO = [t490 - 1.4, t490 - 0.8, t490 - 0.2].map((t) => win(T, t, 0.35));
  const sumO = win(T, t490, 0.4);
  const mostlyGlow = win(T, tMostly, 0.5);
  const counterO = span(T, tRate, tVicious, 0.4, 0.6);
  const arithO = span(T, tArith, tVicious, 0.5, 0.6);
  const exampleO = span(T, t128, tTrade + 0.6, 0.5, 0.5);

  // ── phase B: the staircase
  const phaseB = Math.min(win(T, tVicious + 0.4, 0.8), 1 - win(T, tFix + 0.2, 0.7, ease.move));
  const buildP = win(T, tReReads, tStep10 - 0.2 - tReReads, ease.linear);
  const nCols = Math.round(buildP * N100);
  const hi10 = span(T, tStep10, tBy100, 0.3, 0.5);
  const hi100 = span(T, tStep100, tBy100 + 0.4, 0.3, 0.5);
  const squareO = win(T, tSquare, 0.6);
  const squareLabel = span(T, tSquare, tBy100 + 1.4, 0.5, 0.5);
  const totalO = span(T, t26M - 0.6, tFix + 0.2, 0.4, 0.6);
  const totalCount = Math.round(TOTAL100 * win(T, t26M - 0.6, 1.2, ease.enter));
  const totalSum = win(T, t26M + 1.4, 0.5);
  const transcriptO = span(T, t50k, tFix + 0.2, 0.4, 0.6);
  const receipt = (n: number) => blip(T, tRepurchased + (n / N100) * 1.2, 0.5);

  // ── phase C: retrieval
  const phaseC = Math.min(win(T, tFix + 0.4, 0.8), 1 - win(T, tSame, 0.6, ease.move));
  const moveOut = win(T, tMoveOut, 1.8, ease.move);
  const embedO = win(T, tEmbed, 0.6);
  const recall = win(T, tThree, 1.0, ease.move);
  const ragLabel = win(T, t2500, 0.5);
  const storeO = win(T, tMoveOut - 0.6, 0.6) * phaseC;

  // ── phase D: the race
  const phaseD = Math.min(win(T, tSame + 0.2, 0.6), 1 - win(T, tTrade, 0.8, ease.move));
  const raceRag = win(T, tSame + 0.6, t289 - (tSame + 0.6), ease.linear);
  const raceFull = win(T, tSame + 0.6, t26b + 0.2 - (tSame + 0.6), ease.linear);
  const ragEnd = win(T, t289, 0.4);
  const fullEnd = win(T, t26b, 0.4);
  const nineO = win(T, tNine, 0.5);
  const tagO = win(T, tCaching, 0.5);

  // ── phase E: the trade line
  const toLine = win(T, tTrade, 1.2, ease.move);
  const phaseE = Math.min(toLine, 1 - win(T, tMemory, 1.0, ease.move));
  const keepO = win(T, tKeep, 0.5);
  const retrieveO = win(T, tRetrieve, 0.5);
  const midO = win(T, tSomewhere, 0.5, ease.pop);
  const slideU = T < tSomewhere ? 0.5 : 0.5 + 0.32 * Math.sin((T - tSomewhere) * 1.3);

  // ── phase F: how long an agent can work
  const phaseF = win(T, tMemory + 0.3, 0.8);
  const clockBar = win(T, tMemory + 0.4, 2.4, ease.move);
  const chainP = win(T, tTwenty, 1.2, ease.linear);
  const qO = win(T, tTwenty + 0.6, 0.5, ease.pop);

  // phase A bar contents
  const slabsA: Slab[] = [];
  if (promptIn > 0) slabsA.push({ h: PROMPT * KA * promptIn, color: '#9aa8bf' });
  if (steps > 0) slabsA.push({ h: steps * STEP_PX * (steps === 1 ? oneStep : 1), color: `url(#${UID}-patA)` });
  const demoSlabs: Slab[] = demo.map((u, i) => ({ h: 56 * u * (1 - demoOut), color: [THOUGHT, CLAIM, EVID][i] }));
  const barRim = full > 0 ? (full > 0.5 ? FAIL : WIN) : WIN;
  const stepTop = BAR_A.y + BAR_A.h - 6 - PROMPT * KA - STEP_PX;

  // phase C: what the window holds
  const cBefore = TRANSCRIPT100 * KA;
  const keepPart = (PROMPT + THINK + ACTN) * KA;
  const cH = lerp(cBefore, keepPart, moveOut) + RECALL * OBSV * KA * recall;

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        {PATTERN(`${UID}-patA`, KA)}
        {PATTERN(`${UID}-patS`, KS)}
      </defs>
      <Dust T={T} />

      <Txt x={1220} y={64} size={22} weight={600} anchor="end" color={DIM} opacity={exampleO}>
        an example agent: made-up sizes
      </Txt>

      {/* ── phase A ── */}
      {phaseA > 0.01 && (
        <g opacity={phaseA}>
          <WindowBar
            x={ax}
            y={ay}
            w={aw}
            h={ah}
            uid={UID}
            clipId={`${UID}-a`}
            rim={barRim}
            glow={full * 0.9 + 0.25}
            slabs={T < tPrompt - 0.1 ? demoSlabs : [...demoSlabs.filter((sl) => sl.h > 0.5), ...slabsA]}
          />
          {demo.map((u, i) => {
            const o = u * (1 - demoOut);
            if (o <= 0.01) return null;
            const y = BAR_A.y + BAR_A.h - 6 - 56 * (i + 0.5) + 8;
            return (
              <Txt key={i} x={BAR_A.x + BAR_A.w / 2} y={y} size={22} weight={800} color="#ffffff" opacity={o}>
                {['thought', 'action', 'tool result'][i]}
              </Txt>
            );
          })}
          <Txt x={668} y={100} size={34} weight={800} anchor="start" color={WIN_LIT} opacity={nameO}>
            context window
          </Txt>
          <Txt x={668} y={138} size={26} weight={700} anchor="start" color={TEXT} opacity={scaleO}>
            {`${fmt(WINDOW)} tokens`}
          </Txt>
          {scaleO > 0.01 && <line x1={640} x2={660} y1={BAR_A.y + 6} y2={BAR_A.y + 6} stroke={SOFT} strokeWidth={2} opacity={scaleO} />}
          {promptLabel > 0.01 && (
            <g opacity={promptLabel}>
              <path d={`M 646 ${BAR_A.y + BAR_A.h - 8} L 668 ${BAR_A.y + BAR_A.h - 22}`} stroke={SOFT} strokeWidth={2} />
              <Txt x={674} y={BAR_A.y + BAR_A.h - 16} size={23} weight={600} anchor="start" color={SOFT}>
                {`${fmt(PROMPT)}-token system prompt`}
              </Txt>
            </g>
          )}
          {/* the outside of the window */}
          {outsideO > 0.01 && (
            <g opacity={outsideO}>
              <rect x={170} y={230} width={280} height={170} rx={16} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 8" />
              <g opacity={0.55}>
                <Card x={228} y={280} w={164} h={70} edge="#8b95a8" uid={UID} />
              </g>
              <XMark x={310} y={315} s={1.6} color={FAIL_LIT} width={5} />
              <Txt x={310} y={442} size={26} weight={700} color={TEXT}>
                outside it:
              </Txt>
              <Txt x={310} y={474} size={24} weight={500} color={SOFT}>
                invisible to the model
              </Txt>
            </g>
          )}
          {/* one step, magnified */}
          {zoomO > 0.01 && (
            <g opacity={zoomO}>
              <path d={`M ${BAR_A.x + BAR_A.w - 4} ${stepTop} L 740 214 M ${BAR_A.x + BAR_A.w - 4} ${stepTop + STEP_PX} L 740 410`} stroke={SOFT} strokeWidth={1.5} opacity={0.6} />
              <rect x={740} y={386} width={90} height={24} fill={THOUGHT} />
              <rect x={740} y={374} width={90} height={12} fill={CLAIM} />
              <rect x={740} y={214} width={90} height={160} fill={EVID} />
              {mostlyGlow > 0.01 && <rect x={734} y={208} width={102} height={172} rx={6} fill="none" stroke={EVID_LIT} strokeWidth={4} opacity={mostlyGlow} />}
              <Txt x={848} y={410} size={24} weight={700} anchor="start" color={THOUGHT_LIT} opacity={partO[0]}>
                60 thought
              </Txt>
              <Txt x={848} y={378} size={24} weight={700} anchor="start" color={CLAIM_LIT} opacity={partO[1]}>
                30 action
              </Txt>
              <Txt x={848} y={302} size={28} weight={800} anchor="start" color={EVID_LIT} opacity={partO[2]}>
                400 tool result
              </Txt>
              <Txt x={740} y={190} size={28} weight={800} anchor="start" color={TEXT} opacity={sumO}>
                {`per step: ${THINK} + ${ACTN} + ${OBSV} = ${STEP}`}
              </Txt>
            </g>
          )}
          {/* the run to full */}
          {counterO > 0.01 && (
            <g opacity={counterO}>
              <Txt x={300} y={250} size={30} weight={700} color={SOFT}>
                step
              </Txt>
              <Txt x={300} y={360} size={110} weight={800} color={full > 0.5 ? FAIL_LIT : TEXT}>
                {steps}
              </Txt>
            </g>
          )}
          <Txt x={668} y={184} size={32} weight={800} anchor="start" color={FAIL_LIT} opacity={full * (1 - leaveA)}>
            {`full at step ${FULL_AT}`}
          </Txt>
          <Txt x={668} y={300} size={30} weight={700} anchor="start" color={TEXT} opacity={arithO}>
            {`(${fmt(WINDOW)} − ${fmt(PROMPT)}) ÷ ${STEP} = ${FULL_EXACT.toFixed(1)}`}
          </Txt>
        </g>
      )}

      {/* ── phase B: every step re-reads everything ── */}
      {phaseB > 0.01 && (
        <g opacity={phaseB}>
          <line x1={ST.x0 - 8} x2={ST.x0 - 8} y1={ST.base} y2={ST.top - 10} stroke={SOFT} strokeWidth={2} />
          <line x1={ST.x0 - 8} x2={colX(N100) + 20} y1={ST.base} y2={ST.base} stroke={SOFT} strokeWidth={2} />
          <Txt x={ST.x0} y={ST.top - 22} size={24} weight={700} anchor="start" color={SOFT}>
            tokens processed, each step
          </Txt>
          <Txt x={colX(N100) + 30} y={ST.base + 8} size={24} weight={700} anchor="start" color={SOFT}>
            step
          </Txt>
          {[10, 100].map((n) => (
            <Txt key={n} x={colX(n) + ST.colW / 2} y={ST.base + 30} size={22} weight={600} color={SOFT}>
              {n}
            </Txt>
          ))}
          {Array.from({ length: nCols }, (_, i) => {
            const n = i + 1;
            const h = readAt(n) * KS;
            const r = receipt(n);
            return (
              <g key={n}>
                <rect x={colX(n)} y={ST.base - h} width={ST.colW} height={h} fill={`url(#${UID}-patS)`} opacity={0.5 + 0.5 * squareO} />
                <rect x={colX(n)} y={ST.base - PROMPT * KS} width={ST.colW} height={PROMPT * KS} fill="#9aa8bf" />
                {r > 0.01 && <rect x={colX(n)} y={ST.base - h} width={ST.colW} height={h} fill="#f4ecdb" opacity={0.75 * r} />}
              </g>
            );
          })}
          {/* step 10 re-reads 9 */}
          {hi10 > 0.01 && (
            <g opacity={hi10}>
              <rect x={colX(10) - 3} y={ST.base - readAt(10) * KS - 3} width={ST.colW + 6} height={readAt(10) * KS + 3} fill="none" stroke="#ffffff" strokeWidth={2.5} />
              <rect x={colX(10)} y={ST.base - (PROMPT + 9 * STEP) * KS - 0.5} width={ST.colW} height={9 * STEP * KS} fill="#ffffff" opacity={0.45} />
              <Txt x={colX(10) + 10} y={ST.base - readAt(10) * KS - 26} size={26} weight={800} anchor="start" color={TEXT}>
                step 10 re-reads 9
              </Txt>
            </g>
          )}
          {hi100 > 0.01 && (
            <g opacity={hi100}>
              <rect x={colX(100) - 3} y={ST.base - readAt(100) * KS - 3} width={ST.colW + 6} height={readAt(100) * KS + 3} fill="none" stroke="#ffffff" strokeWidth={2.5} />
              <rect x={colX(100)} y={ST.base - (PROMPT + 99 * STEP) * KS} width={ST.colW} height={99 * STEP * KS} fill="#ffffff" opacity={0.4} />
              <Txt x={colX(100) + 22} y={ST.top + 30} size={26} weight={800} anchor="start" color={TEXT}>
                step 100
              </Txt>
              <Txt x={colX(100) + 22} y={ST.top + 62} size={26} weight={800} anchor="start" color={TEXT}>
                re-reads 99
              </Txt>
            </g>
          )}
          {squareLabel > 0.01 && (
            <g opacity={squareLabel}>
              <Txt x={640} y={300} size={30} weight={800} color={WIN_LIT}>
                tokens processed grow with n²
              </Txt>
            </g>
          )}
          {totalO > 0.01 && (
            <g opacity={totalO}>
              <Txt x={420} y={210} size={84} weight={800} color={WIN_LIT}>
                {fmt(totalCount)}
              </Txt>
              <Txt x={420} y={250} size={26} weight={700} color={TEXT}>
                tokens processed by step 100
              </Txt>
              <Txt x={420} y={284} size={23} weight={500} color={SOFT} opacity={totalSum}>
                {`${fmt(PROMPT_PART)} + ${fmt(STEP_PART)} = ${fmt(TOTAL100)}`}
              </Txt>
            </g>
          )}
          {transcriptO > 0.01 && (
            <g opacity={transcriptO}>
              <Glow x={colX(100) + 3} y={ST.base - readAt(100) * KS * 0.5} r={90} color={WIN} />
              <rect x={colX(100) - 3} y={ST.base - readAt(100) * KS - 3} width={ST.colW + 6} height={readAt(100) * KS + 3} fill="none" stroke={WIN_LIT} strokeWidth={3} />
              <Txt x={colX(100) + 22} y={ST.top + 130} size={32} weight={800} anchor="start" color={WIN_LIT}>
                {fmt(TRANSCRIPT100)}
              </Txt>
              <Txt x={colX(100) + 22} y={ST.top + 160} size={22} weight={600} anchor="start" color={SOFT}>
                in the transcript
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── phase C: retrieval as memory ── */}
      {phaseC > 0.01 && (
        <g opacity={phaseC}>
          <WindowBar
            x={BAR_C.x}
            y={BAR_C.y}
            w={BAR_C.w}
            h={BAR_C.h}
            uid={UID}
            clipId={`${UID}-c`}
            glow={0.3}
            slabs={[
              { h: PROMPT * KA, color: '#9aa8bf' },
              { h: Math.max(0, cH - PROMPT * KA - RECALL * OBSV * KA * recall), color: moveOut < 0.99 ? `url(#${UID}-patA)` : THOUGHT },
              { h: RECALL * OBSV * KA * recall, color: EVID },
            ]}
          />
          <Txt x={BAR_C.x + BAR_C.w / 2} y={BAR_C.y - 14 + 0} size={22} weight={700} color={WIN_LIT} opacity={1 - ragLabel}>
            window
          </Txt>
          {/* the observations leaving for the store, and three coming back */}
          {Array.from({ length: STORE.cols * STORE.rows }, (_, k) => {
            const r = Math.floor(k / STORE.cols);
            const c = k % STORE.cols;
            const sx = STORE.x + c * (STORE.cw + STORE.gap);
            const sy = STORE.y + r * (STORE.ch + STORE.gap);
            const u = clamp01(moveOut * 1.6 - (k / 16) * 0.6);
            const fromX = BAR_C.x + 10;
            const fromY = BAR_C.y + BAR_C.h - 40 - k * 6;
            const recalled = k === 2 || k === 9 || k === 13;
            const ri = [2, 9, 13].indexOf(k);
            const back = recalled ? recall : 0;
            const toX = ZOOM.x;
            const toY = ZOOM.bottom - (PROMPT + THINK + ACTN) * KZ - (ri + 1) * OBSV * KZ;
            const x = lerp(lerp(fromX, sx, ease.move(u)), toX, back);
            const y = lerp(lerp(fromY, sy, ease.move(u)), toY, back);
            const w = lerp(lerp(40, STORE.cw, u), ZOOM.w, back);
            const h = lerp(lerp(10, STORE.ch, u), OBSV * KZ, back);
            if (u <= 0.01) return null;
            const glow = recalled ? blip(T, tThree - 0.1, 0.8) : 0;
            return (
              <g key={k} opacity={Math.min(1, u * 3)}>
                <Card x={x} y={y} w={w} h={h} edge={EVID} uid={UID} glow={glow}>
                  {embedO > 0.01 && back < 0.5 &&
                    [0, 1, 2, 3, 4, 5].map((j) => (
                      <rect key={j} x={x + 18 + j * 11} y={y + h - 14 - ((k * 7 + j * 13) % 9) * 1.6} width={7} height={6 + ((k * 7 + j * 13) % 9) * 1.6} fill={WIN} opacity={embedO * 0.85} />
                    ))}
                </Card>
              </g>
            );
          })}
          <Txt x={STORE.x + 2 * (STORE.cw + STORE.gap) - STORE.gap / 2} y={STORE.y - 46} size={30} weight={800} color={EVID_LIT} opacity={storeO}>
            memory store
          </Txt>
          <Txt x={STORE.x + 2 * (STORE.cw + STORE.gap) - STORE.gap / 2} y={STORE.y - 16} size={22} weight={600} color={SOFT} opacity={embedO}>
            embedding = text as numbers
          </Txt>
          {/* the window's bottom, magnified */}
          {recall > 0.01 && (
            <g opacity={Math.min(1, recall * 2)}>
              <path d={`M ${BAR_C.x + BAR_C.w} ${BAR_C.y + BAR_C.h - 6 - PER_STEP_RAG * KA} L ${ZOOM.x} ${ZOOM.bottom - PER_STEP_RAG * KZ} M ${BAR_C.x + BAR_C.w} ${BAR_C.y + BAR_C.h - 6} L ${ZOOM.x} ${ZOOM.bottom}`} stroke={SOFT} strokeWidth={1.5} opacity={0.6} />
              <rect x={ZOOM.x} y={ZOOM.bottom - PROMPT * KZ} width={ZOOM.w} height={PROMPT * KZ} fill="#9aa8bf" />
              <rect x={ZOOM.x} y={ZOOM.bottom - (PROMPT + THINK) * KZ} width={ZOOM.w} height={THINK * KZ} fill={THOUGHT} />
              <rect x={ZOOM.x} y={ZOOM.bottom - (PROMPT + THINK + ACTN) * KZ} width={ZOOM.w} height={ACTN * KZ} fill={CLAIM} />
              <Txt x={ZOOM.x + ZOOM.w + 18} y={ZOOM.bottom - PROMPT * KZ * 0.5 + 8} size={23} weight={700} anchor="start" color={SOFT}>
                1,200 prompt
              </Txt>
              <Txt x={ZOOM.x + ZOOM.w + 18} y={ZOOM.bottom - (PROMPT + 45) * KZ + 8} size={23} weight={700} anchor="start" color={CLAIM_LIT}>
                60 + 30 this step
              </Txt>
              <Txt x={ZOOM.x + ZOOM.w + 18} y={ZOOM.bottom - (PROMPT + THINK + ACTN + 1.5 * OBSV) * KZ + 8} size={23} weight={700} anchor="start" color={EVID_LIT}>
                top 3 recalled × 400
              </Txt>
            </g>
          )}
          {ragLabel > 0.01 && (
            <g opacity={ragLabel}>
              <Txt x={ZOOM.x + ZOOM.w + 18} y={ZOOM.bottom - PER_STEP_RAG * KZ + 30} size={46} weight={800} anchor="start" color={WIN_LIT}>
                {`= ${fmt(PER_STEP_RAG)} tokens`}
              </Txt>
              <Txt x={ZOOM.x + ZOOM.w / 2 + 50} y={110} size={24} weight={600} color={SOFT}>
                {`1,200 + 60 + 30 + 3 × 400 = ${fmt(PER_STEP_RAG)}`}
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── phase D: the race, in tokens ── */}
      {phaseD > 0.01 && (
        <g opacity={phaseD}>
          <line x1={PL.x0} x2={PL.x0} y1={PL.base} y2={PL.top - 10} stroke={SOFT} strokeWidth={2} />
          <line x1={PL.x0} x2={PL.x1 + 10} y1={PL.base} y2={PL.base} stroke={SOFT} strokeWidth={2} />
          <Txt x={PL.x0 + 10} y={PL.top - 20} size={24} weight={700} anchor="start" color={SOFT}>
            tokens processed, in total
          </Txt>
          <Txt x={PL.x1} y={PL.base + 30} size={22} weight={600} color={SOFT}>
            step 100
          </Txt>
          {(() => {
            const nF = raceFull * N100;
            const nR = raceRag * N100;
            const ptsF: string[] = [];
            for (let n = 0; n <= nF; n += 1) ptsF.push(`${plotX(n)},${plotY(cumFull(n))}`);
            if (nF % 1 > 0) ptsF.push(`${plotX(nF)},${plotY(cumFull(nF))}`);
            return (
              <g>
                {nF > 0 && <polyline points={ptsF.join(' ')} fill="none" stroke={WIN_LIT} strokeWidth={5} strokeLinejoin="round" />}
                {nR > 0 && <line x1={plotX(0)} y1={plotY(0)} x2={plotX(nR)} y2={plotY(cumRag(nR))} stroke={TEAL_LINE} strokeWidth={5} strokeLinecap="round" />}
                {nF > 0 && <circle cx={plotX(nF)} cy={plotY(cumFull(nF))} r={7} fill={WIN_LIT} />}
                {nR > 0 && <circle cx={plotX(nR)} cy={plotY(cumRag(nR))} r={7} fill={TEAL_LINE} />}
              </g>
            );
          })()}
          <Txt x={640} y={300} size={26} weight={700} anchor="end" color={WIN_LIT} opacity={win(T, tSame + 1.2, 0.5)}>
            full transcript
          </Txt>
          <Txt x={PL.x1 + 176} y={plotY(RAG100) + 12} size={26} weight={700} anchor="start" color={TEAL_LINE} opacity={win(T, tSame + 1.2, 0.5)}>
            retrieval
          </Txt>
          <Txt x={PL.x1 + 22} y={plotY(TOTAL100) + 10} size={34} weight={800} anchor="start" color={WIN_LIT} opacity={fullEnd}>
            {fmt(TOTAL100)}
          </Txt>
          <Txt x={PL.x1 + 22} y={plotY(RAG100) + 12} size={34} weight={800} anchor="start" color={TEAL_LINE} opacity={ragEnd}>
            {fmt(RAG100)}
          </Txt>
          <Txt x={PL.x1 + 22} y={plotY(RAG100) - 26} size={21} weight={500} anchor="start" color={SOFT} opacity={ragEnd}>
            {`= 100 × (${fmt(PER_STEP_RAG)} read + 400 written)`}
          </Txt>
          {nineO > 0.01 && (
            <g opacity={nineO}>
              <path d={`M ${PL.x1 + 8} ${plotY(TOTAL100) + 4} q 10 0 10 14 V ${plotY(RAG100) - 18} q 0 14 -10 14`} fill="none" stroke={TEXT} strokeWidth={3} />
              <Txt x={PL.x1 - 20} y={380} size={72} weight={800} anchor="end" color={TEXT}>
                {`${RATIO}×`}
              </Txt>
              <Txt x={PL.x1 - 20} y={414} size={23} weight={600} anchor="end" color={SOFT}>
                fewer tokens, in this toy
              </Txt>
            </g>
          )}
          {tagO > 0.01 && (
            <g opacity={tagO} transform={`translate(230 196) rotate(-4) scale(${0.9 + 0.1 * tagO})`}>
              <path d="M 0 -24 H 330 L 352 0 L 330 24 H 0 Z" fill="#f4ecdb" stroke={CLAIM} strokeWidth={2.5} />
              <circle cx={334} cy={0} r={5} fill="#0b1222" />
              <Txt x={14} y={8} size={22} weight={700} anchor="start" color="#2a2318">
                cache read = 0.1 × input price
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── phase E: the trade ── */}
      {phaseE > 0.01 && (() => {
        const lx = lerp(plotX(N100), LINE.x0, toLine);
        const ly = lerp(plotY(TOTAL100), LINE.y, toLine);
        const rx = lerp(plotX(N100), LINE.x1, toLine);
        const ry = lerp(plotY(RAG100), LINE.y, toLine);
        const mx = lerp(LINE.x0, LINE.x1, slideU);
        return (
          <g opacity={phaseE}>
            <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={SOFT} strokeWidth={4} opacity={toLine} strokeLinecap="round" />
            <Glow x={lx} y={ly} r={60} color={WIN} opacity={keepO} />
            <circle cx={lx} cy={ly} r={16} fill={WIN_LIT} />
            <Glow x={rx} y={ry} r={60} color={TEAL_LINE} opacity={retrieveO} />
            <circle cx={rx} cy={ry} r={16} fill={TEAL_LINE} />
            <Txt x={LINE.x0} y={LINE.y + 60} size={32} weight={800} color={WIN_LIT} opacity={keepO}>
              keep everything
            </Txt>
            <Txt x={LINE.x0} y={LINE.y + 94} size={24} weight={600} color={TEXT} opacity={win(T, tRecall, 0.4)}>
              perfect recall
            </Txt>
            <Txt x={LINE.x0} y={LINE.y + 124} size={22} weight={500} color={SOFT} opacity={win(T, tQuad, 0.4)}>
              tokens grow with n²
            </Txt>
            <Txt x={LINE.x1} y={LINE.y + 60} size={32} weight={800} color={TEAL_LINE} opacity={retrieveO}>
              retrieve
            </Txt>
            <Txt x={LINE.x1} y={LINE.y + 94} size={24} weight={600} color={TEXT} opacity={win(T, tLinear, 0.4)}>
              flat tokens
            </Txt>
            <Txt x={LINE.x1} y={LINE.y + 124} size={22} weight={500} color={SOFT} opacity={win(T, tMiss, 0.4)}>
              can miss
            </Txt>
            {midO > 0.01 && (
              <g opacity={midO}>
                <circle cx={640} cy={LINE.y} r={14} fill={CLAIM_LIT} />
                <Txt x={640} y={LINE.y - 70} size={32} weight={800} color={CLAIM_LIT}>
                  summarize
                </Txt>
                <Txt x={640} y={LINE.y - 36} size={23} weight={500} color={SOFT}>
                  a fresh window from a summary
                </Txt>
                <circle cx={mx} cy={LINE.y} r={9} fill="#ffffff" />
                <circle cx={mx} cy={LINE.y} r={20} fill="#ffffff" opacity={0.15} />
              </g>
            )}
          </g>
        );
      })()}

      {/* ── phase F: twenty good steps in a row? ── */}
      {phaseF > 0.01 && (
        <g opacity={phaseF}>
          <WindowBar x={110} y={120} w={44} h={150} uid={UID} clipId={`${UID}-f`} slabs={[{ h: 30, color: '#9aa8bf' }, { h: 50, color: `url(#${UID}-patA)` }]} />
          <rect x={180} y={186} width={Math.max(0, 560 * clockBar)} height={18} rx={9} fill={WIN} opacity={0.85} />
          <Txt x={190} y={170} size={24} weight={600} anchor="start" color={SOFT} opacity={win(T, tMemory + 0.8, 0.5)}>
            how long it can work
          </Txt>
          {Array.from({ length: 20 }, (_, k) => {
            const u = clamp01(chainP * 20 - k);
            if (u <= 0.01) return null;
            return <Link key={k} x={196 + k * 46} y={410} w={52} h={28} width={6} color="#9fb0c8" opacity={u} />;
          })}
          <Txt x={640} y={352} size={36} weight={800} color={TEXT} opacity={qO}>
            20 good steps in a row?
          </Txt>
          <Txt x={640} y={470} size={22} weight={500} color={DIM} opacity={qO}>
            a 20-step example, not a measurement
          </Txt>
        </g>
      )}
    </g>
  );
}
const TEAL_LINE = '#2dd4bf';
export const vizScene = () => scene;
