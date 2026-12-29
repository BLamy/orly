// The Progress Judge, chapter 3: the project file .eforest/project.json, status "building". Beside it a dashed, planned
// gate shows how a repeated fingerprint would stop the loop; then the real ten-run ceiling and its split; every stop
// flips the status to invalid_loop, writes the reason, commits it, and waits for a person.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BuilderTag,
  CARD,
  CARD_EDGE,
  Cross,
  DIM,
  ExampleTag,
  GREEN_T,
  INK,
  JudgeEye,
  Person,
  PlannedStamp,
  RED,
  RED_T,
  RunSlot,
  SOFT,
  Tick,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-progress-judge-3';
const D = voice.duration;
const AMBER = '#fbbf24';
const AMBER_T = '#fbd46a';

// ── the words ──────────────────────────────────────────────────────────────
const W = {
  fingerprints: voice.on(0, 'fingerprints'),
  stopsRepeat: voice.on(0, 'stops on a repeat'),
  written: voice.on(0, 'written down'),
  notBuilt: voice.on(0, 'not built yet'),
  l1: voice.at(1),
  each: voice.on(1, 'Each finding'),
  kind: voice.on(1, 'kind'),
  citation: voice.on(1, 'citation'),
  expected: voice.on(1, 'expected'),
  parts: voice.on(1, 'The parts'),
  sorted: voice.on(1, 'sorted'),
  joined: voice.on(1, 'joined'),
  key: voice.on(1, 'key'),
  fingerprint1: voice.on(1, 'a fingerprint'),
  l2: voice.at(2),
  keeps: voice.on(2, 'keeps every fingerprint'),
  seen: voice.on(2, 'seen for this task'),
  newRef: voice.on(2, 'new refutation arrives'),
  itsKey: voice.on(2, 'its key'),
  checked: voice.on(2, 'checked against'),
  before: voice.on(2, 'before anything else'),
  end2: voice.end(2),
  l3: voice.at(3),
  identical: voice.on(3, 'identical fingerprint'),
  twice: voice.on(3, 'appears twice'),
  closed: voice.on(3, 'case is already closed'),
  two: voice.on(3, 'Two refutations'),
  proof: voice.on(3, 'proof'),
  nothing: voice.on(3, 'changed nothing'),
  l4: voice.at(4),
  skips: voice.on(4, 'skips any court'),
  noJudge: voice.on(4, 'No judge'),
  noNext: voice.on(4, 'no next attempt'),
  flips: voice.on(4, 'flips straight to invalid'),
  l5: voice.at(5),
  tenRuns: voice.on(5, 'ten runs'),
  split: voice.on(5, 'split into smaller tasks'),
  proves: voice.on(5, 'critic proves'),
  share: voice.on(5, 'share three more runs'),
  none: voice.on(5, 'If none verifies'),
  stopsInvalid: voice.on(5, 'stops as invalid'),
  unproven: voice.on(5, 'split is unproven'),
  l6: voice.at(6),
  lands: voice.on(6, 'lands in the same place'),
  edits: voice.on(6, 'edits the project file'),
  becomes: voice.on(6, 'status becomes'),
  reason: voice.on(6, 'the reason is written'),
  committed: voice.on(6, 'committed into history'),
  l7: voice.at(7),
  four: voice.on(7, 'one of four states'),
  building: voice.on(7, 'building'),
  complete: voice.on(7, 'complete'),
  paused: voice.on(7, 'paused'),
  thisState: voice.on(7, 'or this'),
  loudest: voice.on(7, 'loudest'),
  resume: voice.on(7, 'must not resume'),
  end7: voice.end(7),
  l8: voice.at(8),
  routing: voice.on(8, 'Routing around the stop'),
  itself: voice.on(8, 'itself a refutation'),
  decorative: voice.on(8, 'proven the alarm decorative'),
  end8: voice.end(8),
  l9: voice.at(9),
  onRecord: voice.on(9, 'the reason on record'),
  commitHist: voice.on(9, 'the commit in the history'),
  human: voice.on(9, 'a human summoned'),
};

// ── the card ───────────────────────────────────────────────────────────────
const CARD_X = 660;
const CARD_Y = 96;
const CARD_W = 540;
const CARD_H = 380;
const STATUS_Y = 158; // value line, card-local
const REASON_TEXT = '"no child verified in 3 runs"';
// the entry point on the card's left edge where every road arrives
const ENTRY = { x: CARD_X, y: CARD_Y + STATUS_Y };

// the planned gate, in its own coordinates
const GATE = { x: 70, y: 100, w: 460, h: 320 };
const KEYS = ['a3f9…', '7c1e…', 'e04b…', '51d2…'];
const LIST_X = 420;
const LIST_Y = [232, 274, 316, 358];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 930, y: 292, k: 1.15 }, { at: W.edits, dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: W.l7, dur: 1.2, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function KeyChip({ x, y, text, op = 1, color = SOFT, glow = 0, dashed = true, w = 150 }: { x: number; y: number; text: string; op?: number; color?: string; glow?: number; dashed?: boolean; w?: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      {glow > 0 && <rect x={x - w / 2 - 8} y={y - 26} width={w + 16} height={52} rx={14} fill={rgba(color === SOFT ? '#c3cedd' : color, 0.22 * glow)} />}
      <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={9} fill="#141c2c" stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '7 5' : undefined} />
      <Txt x={x} y={y + 1} size={24} color={INK} weight={700} font={mono}>
        {text}
      </Txt>
    </g>
  );
}

function ProjectCard({ T, x, k }: { T: number; x: number; k: number }) {
  // status: building → planned flip (dashed) → building → invalid_loop (real)
  const plannedFlip = span(T, W.flips, W.l5 + 0.2, 0.5, 0.5);
  const realFlip = win(T, W.becomes, 0.7, ease.move);
  const reasonChars = Math.floor(clamp01((T - W.reason) / 1.4) * REASON_TEXT.length);
  const reasonOp = win(T, W.reason - 0.2, 0.4);
  const commitU = win(T, W.committed, 0.5, ease.pop);
  const recordLit = span(T, W.onRecord, D, 0.4, 0.4);
  const commitLit = span(T, W.commitHist, D, 0.4, 0.4);
  const lands = bump(T, W.lands + 0.6, 0.9);
  const valueBuilding = 1 - Math.max(plannedFlip, realFlip);
  return (
    <g transform={`translate(${x} ${CARD_Y}) scale(${k})`}>
      <rect x={8} y={10} width={CARD_W} height={CARD_H} rx={20} fill="rgba(0,0,0,0.4)" />
      <rect x={0} y={0} width={CARD_W} height={CARD_H} rx={20} fill={CARD} stroke={mix(CARD_EDGE, RED, Math.max(realFlip * 0.8, lands * 0.6))} strokeWidth={3} />
      <rect x={0} y={0} width={CARD_W} height={54} rx={20} fill="#1f2a40" />
      <rect x={0} y={34} width={CARD_W} height={20} fill="#1f2a40" />
      <circle cx={26} cy={27} r={7} fill="#ef7b77" />
      <circle cx={48} cy={27} r={7} fill="#fbbf24" />
      <circle cx={70} cy={27} r={7} fill="#5fd18e" />
      <Txt x={96} y={28} size={26} anchor="start" color={SOFT} weight={600} font={mono}>
        .eforest/project.json
      </Txt>
      {/* status */}
      <Txt x={34} y={98} size={28} anchor="start" color={DIM} weight={600} font={mono}>
        "status":
      </Txt>
      <g opacity={valueBuilding}>
        <Txt x={34} y={STATUS_Y} size={46} anchor="start" color={GREEN_T} weight={800} font={mono}>
          "building"
        </Txt>
      </g>
      {plannedFlip > 0.01 && (
        <g opacity={plannedFlip}>
          <rect x={22} y={STATUS_Y - 32} width={400} height={64} rx={12} fill="rgba(251,191,36,0.06)" stroke={AMBER} strokeWidth={2.5} strokeDasharray="9 6" />
          <Txt x={34} y={STATUS_Y} size={46} anchor="start" color={AMBER_T} weight={800} font={mono}>
            "invalid_loop"
          </Txt>
        </g>
      )}
      {realFlip > 0.01 && (
        <g opacity={realFlip} transform={`translate(0 ${(1 - realFlip) * 30})`}>
          <rect x={22} y={STATUS_Y - 32} width={400} height={64} rx={12} fill={rgba(RED, 0.16)} />
          <Txt x={34} y={STATUS_Y} size={46} anchor="start" color={RED_T} weight={800} font={mono}>
            "invalid_loop"
          </Txt>
        </g>
      )}
      {/* statusReason */}
      {reasonOp > 0.01 && (
        <g opacity={reasonOp}>
          {recordLit > 0 && <rect x={22} y={202} width={CARD_W - 44} height={92} rx={12} fill={rgba('#e6edf6', 0.08 * recordLit)} stroke={rgba('#e6edf6', 0.6 * recordLit)} strokeWidth={2} />}
          <Txt x={34} y={226} size={26} anchor="start" color={DIM} weight={600} font={mono}>
            "statusReason":
          </Txt>
          <Txt x={34} y={266} size={25} anchor="start" color={INK} weight={600} font={mono}>
            {REASON_TEXT.slice(0, reasonChars)}
          </Txt>
          <ExampleTag x={CARD_W - 24} y={226} anchor="end" opacity={win(T, W.reason, 0.4)} />
        </g>
      )}
      {/* history */}
      <g opacity={win(T, W.l6, 0.5)}>
        <line x1={40} x2={CARD_W - 40} y1={334} y2={334} stroke="#4b5670" strokeWidth={3} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={60 + i * 70} cy={334} r={8} fill="#1f2a40" stroke="#6b7a96" strokeWidth={3} />
        ))}
        {commitU > 0.01 && (
          <g opacity={clamp01(commitU)}>
            {commitLit > 0 && <circle cx={340} cy={334} r={26} fill={rgba('#e6edf6', 0.15 * commitLit)} />}
            <circle cx={340} cy={334} r={13 * commitU} fill={RED_T} stroke="#ffffff" strokeWidth={3} />
            <Txt x={366} y={335} size={26} anchor="start" color={INK} weight={700}>
              committed
            </Txt>
          </g>
        )}
      </g>
    </g>
  );
}

function Hand({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={AMBER_T}>
      <rect x={-12} y={-4} width={26} height={24} rx={8} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-12 + i * 7} y={-22 + (i === 0 || i === 3 ? 5 : 0)} width={5.5} height={22} rx={2.75} />
      ))}
      <rect x={12} y={-2} width={6} height={16} rx={3} transform="rotate(-30 15 6)" />
    </g>
  );
}

function Bell({ x, y, crossU }: { x: number; y: number; crossU: number }) {
  return (
    <g>
      <g transform={`translate(${x} ${y})`}>
        <path d="M -20 12 C -20 -10 -14 -24 0 -24 C 14 -24 20 -10 20 12 L 26 18 L -26 18 Z" fill="#9aa5b8" />
        <circle cx={0} cy={24} r={6} fill="#9aa5b8" />
        <rect x={-3} y={-31} width={6} height={8} rx={3} fill="#9aa5b8" />
      </g>
      <Cross x={x} y={y} s={30} u={crossU} color={RED_T} width={6} />
    </g>
  );
}

// ── the frame ──────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const camState = s.get(scene.cam);

  // card placement: shrinks to the side while the planned gate is explained, slides to centre at the end
  const aside = span(T, W.l1, W.l4, 0.9, 1.0);
  const toCentre = win(T, W.l9 + 0.3, 1.2, ease.move);
  const cardK = lerp(1, 0.8, ease.move(aside));
  const cardX = lerp(CARD_X, 1200 - CARD_W * 0.8, ease.move(aside)) - 290 * toCentre;
  const cardOp = win(T, 0, 0.5);

  // the planned gate
  const gateOp = span(T, W.fingerprints - 0.2, W.l4 - 0.1, 0.6, 0.4);
  const gateDraw = win(T, W.fingerprints - 0.2, 1.4, ease.draw);
  const gateZoom = ease.move(aside);
  const gateShrink = win(T, W.l4, 1.0, ease.move);
  const gateS = lerp(1, 1.3, gateZoom) * lerp(1, 0.6, gateShrink);
  const stampOp = win(T, W.notBuilt - 0.3, 0.4, ease.pop);
  const taskTag = span(T, W.notBuilt + 0.3, W.closed, 0.4, 0.4);
  const ruleOp = win(T, W.closed, 0.45);
  const plannedRoad = span(T, W.fingerprints + 0.6, W.l5, 0.8, 0.6);

  // line 1: one finding becomes parts, parts become a key
  const refCard = span(T, W.l1 + 0.1, W.parts, 0.5, 0.6);
  const partsOp = span(T, W.each, W.parts + 0.4, 0.4, 0.5);
  const kindU = win(T, W.kind, 0.4, ease.pop);
  const citeU = win(T, W.citation, 0.4, ease.pop);
  const expU = win(T, W.expected, 0.4, ease.pop);
  const tuplesOp = span(T, W.parts, W.key + 0.2, 0.4, 0.4);
  const sortU = win(T, W.sorted, 0.7, ease.move);
  const joinU = win(T, W.joined, 0.7, ease.move);
  const keyU = win(T, W.key - 0.1, 0.5, ease.pop);
  const keyToList = win(T, W.keeps, 0.8, ease.move);

  // line 2: the list, and a new key checked against it
  const listOp = span(T, W.keeps, W.l4, 0.4, 0.5);
  const newRefOp = span(T, W.newRef, W.before + 0.9, 0.4, 0.4);
  const newKeyU = win(T, W.itsKey - 0.2, 0.4, ease.pop);
  const checkU = win(T, W.checked, 1.3, ease.linear);
  const joinList = win(T, W.before + 0.4, 0.7, ease.move);
  // line 3: the same key again
  const repOp = span(T, W.identical - 0.2, W.l4, 0.4, 0.5);
  const repSlide = win(T, W.identical + 0.4, 1.0, ease.move);
  const matchU = win(T, W.twice, 0.4);
  const stopStamp = win(T, W.twice + 0.35, 0.4, ease.pop);

  // line 4: past the court, straight to the card
  const skipDraw = win(T, W.skips - 0.1, 1.2, ease.draw);
  const skipOp = span(T, W.l4 + 0.3, W.l5, 0.5, 0.6);
  const benchCross = win(T, W.noJudge, 0.5, ease.draw);
  const noLaunch = span(T, W.noNext, W.l5, 0.4, 0.6);

  // line 5: ten runs, the split, three shared runs
  const ledgerOp = span(T, W.l5 + 0.2, W.l6 + 0.5, 0.5, 0.6);
  const ledgerFill = (i: number) => win(T, W.l5 + 0.5 + i * 0.12, 0.3);
  const splitU = win(T, W.split, 0.8, ease.move);
  const provesU = win(T, W.proves, 0.6);
  const unprovenU = win(T, W.unproven, 0.5);
  const sharedIn = win(T, W.share, 0.5, ease.pop);
  const sharedFill = (i: number) => win(T, W.none + 0.2 + i * 0.3, 0.3);
  const invalidRoad = win(T, W.stopsInvalid - 0.1, 0.9, ease.draw);

  // line 6: three roads into the card
  const roadsOp = span(T, W.lands - 0.1, W.edits + 0.6, 0.5, 0.6);
  const roadsDraw = win(T, W.lands - 0.1, 1.0, ease.draw);

  // line 7 and 8: the four states
  const statesOp = span(T, W.four - 0.2, W.l9 + 0.2, 0.5, 0.6);
  const chipIn = (at: number) => win(T, at, 0.45, ease.pop);
  const loud = win(T, W.loudest, 0.6, ease.pop);
  const lock = win(T, W.resume, 0.5, ease.pop);
  const routeDraw = win(T, W.routing, 1.0, ease.draw);
  const routeCross = win(T, W.routing + 1.0, 0.5, ease.draw);
  const refuteText = span(T, W.itself, W.l9 + 0.2, 0.5, 0.6);
  const bellOp = span(T, W.decorative - 0.3, W.l9 + 0.2, 0.4, 0.6);
  const bellCross = win(T, W.decorative + 0.2, 0.5, ease.draw);

  // line 9 labels
  const recordLabel = win(T, W.onRecord, 0.5);
  const commitLabel = win(T, W.commitHist, 0.5);
  const personU = win(T, W.human, 0.6, ease.pop);

  // positions inside the gate
  const tupleX = [140, 290, 440];
  const order = [2, 0, 1]; // tuple i starts in slot order[i], sorted into slot i
  const tupleColors = [
    ['#5b8def', '#a78bfa', '#2dd4bf'],
    ['#f2a948', '#5b8def', '#ef7b77'],
    ['#2dd4bf', '#f2a948', '#a78bfa'],
  ];

  const cardRight = cardX; // left edge of the card in world units
  const entry = { x: cardRight, y: CARD_Y + STATUS_Y * cardK };

  return (
    <Camera {...camState}>
      {/* ── the planned gate ── */}
      {gateOp > 0.01 && (
        <g opacity={gateOp} transform={`translate(50 90) scale(${gateS}) translate(-50 -90)`}>
          <rect
            x={GATE.x}
            y={GATE.y}
            width={GATE.w}
            height={GATE.h}
            rx={22}
            fill="rgba(251,191,36,0.03)"
            stroke={AMBER}
            strokeWidth={2.5}
            strokeDasharray="12 8"
            pathLength={100}
            style={{ strokeDasharray: gateDraw < 1 ? `${gateDraw * 100} 100` : '1.4 0.9', strokeDashoffset: gateDraw < 1 ? 0 : -T * 0.5 }}
          />
          <PlannedStamp x={GATE.x + GATE.w / 2} y={GATE.y + 2} opacity={stampOp} size={24} />
          <g opacity={taskTag}>
            <Txt x={GATE.x + GATE.w / 2} y={GATE.y + 50} size={22} color={SOFT} weight={600} font={mono}>
              task E6-T10: pending
            </Txt>
          </g>
          <Txt x={GATE.x + GATE.w / 2} y={GATE.y + 50} size={22} color={AMBER_T} weight={700} opacity={ruleOp * (1 - win(T, W.l4, 0.4))}>
            planned rule: second repeat = stop
          </Txt>
          {/* the STOP sign of line 0 */}
          <g opacity={span(T, W.stopsRepeat, W.l1 + 0.3, 0.4, 0.4)}>
            <path d="M -30 -12 L -12 -30 L 12 -30 L 30 -12 L 30 12 L 12 30 L -12 30 L -30 12 Z" transform={`translate(${GATE.x + GATE.w / 2} ${GATE.y + 180}) scale(1.6)`} fill="rgba(217,83,79,0.12)" stroke={RED_T} strokeWidth={2} strokeDasharray="6 4" />
            <Txt x={GATE.x + GATE.w / 2} y={GATE.y + 182} size={34} color={RED_T} weight={800}>
              STOP
            </Txt>
            <Txt x={GATE.x + GATE.w / 2} y={GATE.y + 262} size={24} color={INK} weight={600}>
              on a repeated fingerprint
            </Txt>
          </g>

          {/* line 1: a refutation and one finding */}
          {refCard > 0.01 && (
            <g opacity={refCard}>
              <rect x={100} y={170} width={180} height={96} rx={12} fill="rgba(217,83,79,0.10)" stroke={RED} strokeWidth={2.5} strokeDasharray="7 5" />
              <Txt x={190} y={192} size={22} color={RED_T} weight={800}>
                refutation
              </Txt>
              {[0, 1, 2].map((r) => (
                <rect key={r} x={120} y={210 + r * 16} width={140 - r * 22} height={8} rx={4} fill={r === 1 ? mix('#5b6782', INK, win(T, W.each, 0.3)) : '#5b6782'} />
              ))}
            </g>
          )}
          {partsOp > 0.01 && (
            <g opacity={partsOp}>
              <path d="M 190 268 L 190 296" stroke={SOFT} strokeWidth={2.5} strokeDasharray="5 4" />
              {[
                { u: kindU, x: 96, w: 92, text: 'kind', c: '#5b8def' },
                { u: citeU, x: 196, w: 126, text: 'citation', c: '#a78bfa' },
                { u: expU, x: 330, w: 186, text: 'expected / observed', c: '#2dd4bf' },
              ].map((p) =>
                p.u > 0.01 ? (
                  <g key={p.text} opacity={p.u} transform={`translate(0 ${(1 - p.u) * 12})`}>
                    <rect x={p.x} y={300} width={p.w} height={44} rx={10} fill={rgba(p.c, 0.18)} stroke={p.c} strokeWidth={2.5} strokeDasharray="7 5" />
                    <Txt x={p.x + p.w / 2} y={323} size={p.text.length > 10 ? 19 : 21} color={INK} weight={700}>
                      {p.text}
                    </Txt>
                  </g>
                ) : null,
              )}
            </g>
          )}
          {/* three findings as tuples: sorted, then joined, then a key */}
          {tuplesOp > 0.01 &&
            [0, 1, 2].map((i) => {
              const from = tupleX[order[i]];
              const sorted = lerp(from, tupleX[i], sortU);
              const arc = Math.sin(Math.PI * sortU) * (i % 2 === 0 ? -30 : 30);
              const joinedX = 240 + i * 60;
              const x = lerp(sorted, joinedX, joinU);
              const shrink = 1 - keyU;
              return (
                <g key={i} opacity={tuplesOp * clamp01(shrink * 1.2 + 0.0)} transform={`translate(${x} ${250 + arc * (1 - joinU)})`}>
                  {tupleColors[i].map((c, j) => (
                    <rect key={j} x={-30 + j * 20} y={-16} width={20} height={32} fill={rgba(c, 0.5)} stroke={c} strokeWidth={2} />
                  ))}
                </g>
              );
            })}
          <g opacity={span(T, W.sorted, W.l2, 0.4, 0.5)}>
            <Txt x={170} y={204} size={22} anchor="start" color={INK} weight={700}>
              sorted
            </Txt>
            <Txt x={250} y={204} size={22} anchor="start" color={INK} weight={700} opacity={win(T, W.joined, 0.3)}>
              + joined
            </Txt>
            <Txt x={350} y={204} size={22} anchor="start" color={AMBER_T} weight={800} opacity={win(T, W.key, 0.3)}>
              = key
            </Txt>
          </g>
          {keyU > 0.01 && (
            <g>
              <KeyChip
                x={lerp(290, LIST_X, keyToList)}
                y={lerp(312, LIST_Y[0], keyToList)}
                text={KEYS[0]}
                op={keyU * (keyToList > 0.99 ? 0 : 1)}
                color={AMBER}
                w={lerp(180, 150, keyToList)}
              />
              <Txt x={290} y={362} size={22} color={INK} weight={700} opacity={span(T, W.fingerprint1, W.l2 + 0.3, 0.4, 0.4)}>
                fingerprint: what failed, where
              </Txt>
            </g>
          )}
          <ExampleTag x={GATE.x + GATE.w - 14} y={GATE.y + GATE.h - 28} anchor="end" opacity={span(T, W.key, W.l4, 0.4, 0.5)} text="example keys" />

          {/* line 2: keys seen for this task */}
          {listOp > 0.01 && (
            <g opacity={listOp}>
              <Txt x={LIST_X} y={190} size={22} color={SOFT} weight={700} opacity={win(T, W.keeps, 0.4)}>
                keys already seen
              </Txt>
              {[1, 2].map((i) => (
                <KeyChip
                  key={i}
                  x={LIST_X}
                  y={LIST_Y[i]}
                  text={KEYS[i]}
                  op={win(T, W.keeps + 0.5 + i * 0.4, 0.4, ease.pop)}
                  color={i === 1 && matchU > 0 ? mix(SOFT, RED_T, matchU) : SOFT}
                  glow={i === 1 ? matchU * (0.6 + 0.4 * Math.sin(T * 3)) : bump(T, W.checked + 0.35 * i, 0.25) + bump(T, W.identical + 0.6 + 0.3 * i, 0.2)}
                />
              ))}
              {[0].map((i) => (
                <KeyChip key={i} x={LIST_X} y={LIST_Y[0]} text={KEYS[0]} op={keyToList > 0.99 ? 1 : 0} glow={bump(T, W.checked + 0.1, 0.25) + bump(T, W.identical + 0.5, 0.2)} />
              ))}
            </g>
          )}
          {/* a new refutation with a key nobody has seen */}
          {newRefOp > 0.01 && (
            <g opacity={newRefOp}>
              <rect x={86} y={200} width={188} height={74} rx={12} fill="rgba(217,83,79,0.10)" stroke={RED} strokeWidth={2.5} strokeDasharray="7 5" opacity={1 - joinList} />
              <Txt x={180} y={224} size={21} color={RED_T} weight={800} opacity={1 - joinList}>
                new refutation
              </Txt>
            </g>
          )}
          {newKeyU > 0.01 && (
            <KeyChip
              x={lerp(lerp(180, 230, checkU), LIST_X, joinList)}
              y={lerp(lerp(254, LIST_Y[2], checkU), LIST_Y[3], joinList)}
              text={KEYS[3]}
              op={newKeyU * listOp}
              color={joinList > 0.5 ? SOFT : AMBER}
            />
          )}
          <Txt x={196} y={360} size={22} color={INK} weight={700} opacity={span(T, W.checked, W.l3, 0.4, 0.4)}>
            new key checked first
          </Txt>
          {/* the same key again */}
          {repOp > 0.01 && (
            <g opacity={repOp}>
              <rect x={78} y={200} width={204} height={74} rx={12} fill="rgba(217,83,79,0.10)" stroke={RED} strokeWidth={2.5} strokeDasharray="7 5" opacity={1 - repSlide} />
              <Txt x={180} y={224} size={21} color={RED_T} weight={800} opacity={1 - repSlide}>
                another refutation
              </Txt>
              <KeyChip x={lerp(180, 230, repSlide)} y={lerp(254, LIST_Y[1], repSlide)} text={KEYS[1]} color={mix(AMBER, RED_T, matchU)} glow={matchU * (0.6 + 0.4 * Math.sin(T * 3))} />
              <Txt x={LIST_X - 95} y={LIST_Y[1] + 1} size={30} color={RED_T} weight={800} opacity={matchU}>
                =
              </Txt>
              <Txt x={230} y={LIST_Y[1] - 42} size={22} color={RED_T} weight={800} opacity={win(T, W.two, 0.4)}>
                same key twice
              </Txt>
              {stopStamp > 0.01 && (
                <g transform={`translate(${205} ${LIST_Y[1] + 64}) rotate(-8) scale(${lerp(1.6, 1, stopStamp)})`} opacity={clamp01(stopStamp * 1.5)}>
                  <rect x={-62} y={-24} width={124} height={48} rx={8} fill="rgba(217,83,79,0.14)" stroke={RED_T} strokeWidth={3} strokeDasharray="8 5" />
                  <Txt x={0} y={2} size={32} color={RED_T} weight={900} spacing={3}>
                    STOP
                  </Txt>
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* the dashed road from the planned gate, line 0 */}
      {plannedRoad > 0.01 && skipOp < 0.5 && (
        <path
          d={`M ${50 + (GATE.x + GATE.w - 50) * gateS} ${90 + (GATE.y + GATE.h / 2 - 90) * gateS} L ${entry.x} ${entry.y}`}
          stroke={AMBER}
          strokeWidth={3}
          strokeDasharray="10 8"
          opacity={plannedRoad * (1 - gateZoom)}
          fill="none"
        />
      )}

      {/* line 4: past the court */}
      {skipOp > 0.01 && (
        <g opacity={skipOp}>
          <PlannedStamp x={205} y={196} size={22} />
          <rect x={80} y={230} width={250} height={84} rx={16} fill="rgba(251,191,36,0.05)" stroke={AMBER} strokeWidth={2.5} strokeDasharray="10 7" strokeDashoffset={-T * 8} />
          <Txt x={205} y={262} size={26} color={AMBER_T} weight={700}>
            repeat check
          </Txt>
          <Txt x={205} y={292} size={22} color={RED_T} weight={700} font={mono}>
            7c1e… = 7c1e…
          </Txt>
          <path d={`M 330 270 C 470 270 520 ${entry.y} ${entry.x - 8} ${entry.y}`} fill="none" stroke={AMBER} strokeWidth={3.5} strokeDasharray="10 8" pathLength={100} style={{ strokeDasharray: `${skipDraw * 100} 100` }} />
          <path d={`M ${entry.x - 22} ${entry.y - 10} L ${entry.x - 6} ${entry.y} L ${entry.x - 22} ${entry.y + 10}`} fill="none" stroke={AMBER} strokeWidth={3.5} opacity={skipDraw > 0.95 ? 1 : 0} />
          <JudgeEye id={`${UID}-bench`} x={524} y={190} w={86} h={42} grey={1} glow={0} />
          <Txt x={524} y={236} size={22} color={DIM} weight={700}>
            3 · 6 · 9
          </Txt>
          <Cross x={524} y={200} s={26} u={benchCross} color={INK} width={4} />
          <Txt x={500} y={140} size={24} color={AMBER_T} weight={700} opacity={win(T, W.skips + 0.3, 0.4)}>
            planned: skips the court
          </Txt>
        </g>
      )}
      {noLaunch > 0.01 && (
        <g opacity={noLaunch}>
          <BuilderTag x={524} y={380} size={50} label={false} />
          <circle cx={524} cy={380} r={40} fill="none" stroke={AMBER} strokeWidth={3.5} strokeDasharray="8 5" />
          <line x1={496} y1={352} x2={552} y2={408} stroke={AMBER} strokeWidth={3.5} />
          <Txt x={524} y={444} size={24} color={AMBER_T} weight={700}>
            no more launches
          </Txt>
        </g>
      )}

      {/* line 5: the ten-run ceiling */}
      {ledgerOp > 0.01 && (
        <g opacity={ledgerOp}>
          {Array.from({ length: 10 }, (_, i) => (
            <RunSlot key={i} x={90 + i * 44} y={120} w={38} h={50} n={i === 9 ? 10 : undefined} numSize={21} fill={ledgerFill(i)} color={RED} />
          ))}
          <Txt x={290} y={92} size={26} color={INK} weight={700} opacity={win(T, W.tenRuns, 0.4)}>
            ten runs
          </Txt>
          {/* the task that splits */}
          {[0, 1, 2].map((i) => {
            const x = lerp(290, 180 + i * 110, splitU);
            const w = lerp(160, 84, splitU);
            return (
              <g key={i} opacity={i === 1 ? 1 : splitU}>
                <rect x={x - w / 2} y={232} width={w} height={50} rx={10} fill="#1b2438" stroke="#8da2be" strokeWidth={2.5} />
                {splitU < 0.3 && i === 1 && (
                  <Txt x={x} y={258} size={22} color={INK} weight={700} opacity={1 - splitU * 3}>
                    task
                  </Txt>
                )}
              </g>
            );
          })}
          <Txt x={290} y={206} size={24} color={INK} weight={700} opacity={win(T, W.split, 0.4)}>
            run 10: split
          </Txt>
          <ExampleTag x={384} y={206} anchor="start" opacity={win(T, W.split + 0.3, 0.4)} />
          {/* a critic's proof that the children cover it: a tick, later a question */}
          <path d="M 140 296 Q 290 318 440 296" fill="none" stroke={mix(GREEN_T, RED_T, unprovenU)} strokeWidth={2.5} opacity={provesU} />
          <g opacity={provesU * (1 - unprovenU)}>
            <Tick x={290} y={320} s={14} u={provesU} />
          </g>
          <Txt x={290} y={322} size={28} color={RED_T} weight={800} opacity={unprovenU}>
            ?
          </Txt>
          {[0, 1, 2].map((i) => (
            <RunSlot key={i} x={222 + i * 48} y={346} w={40} h={44} fill={sharedFill(i)} color={RED} opacity={sharedIn} />
          ))}
          <Txt x={290} y={414} size={24} color={INK} weight={700} opacity={win(T, W.share, 0.4)}>
            children share 3 runs
          </Txt>
          <Txt x={290} y={452} size={26} color={RED_T} weight={800} opacity={win(T, W.stopsInvalid, 0.4)}>
            none verified → invalid
          </Txt>
          {invalidRoad > 0.01 && (
            <path d={`M 372 368 C 520 368 540 ${entry.y} ${entry.x - 6} ${entry.y}`} fill="none" stroke={RED} strokeWidth={4.5} pathLength={100} strokeDasharray={`${invalidRoad * 100} 100`} />
          )}
        </g>
      )}

      {/* line 6: every road ends in the card */}
      {roadsOp > 0.01 && (
        <g opacity={roadsOp}>
          {[
            { y: 150, label: 'repeat (planned)', dashed: true, c: AMBER, t: AMBER_T },
            { y: 290, label: '10 runs, split failed', dashed: false, c: RED, t: RED_T },
            { y: 430, label: 'death-spiral', dashed: false, c: RED, t: RED_T },
          ].map((r, i) => (
            <g key={i}>
              <path
                d={`M 300 ${r.y} C 470 ${r.y} 500 ${entry.y} ${entry.x - 6} ${entry.y}`}
                fill="none"
                stroke={r.c}
                strokeWidth={4}
                strokeDasharray={r.dashed ? '10 8' : undefined}
                opacity={roadsDraw}
              />
              <circle cx={300} cy={r.y} r={9} fill={r.c} />
              <Txt x={284} y={r.y} size={26} anchor="end" color={r.t} weight={700}>
                {r.label}
              </Txt>
            </g>
          ))}
        </g>
      )}

      {/* ── the project card ── */}
      <g opacity={cardOp}>
        <ProjectCard T={T} x={cardX} k={cardK} />
      </g>

      {/* line 7 and 8: four states */}
      {statesOp > 0.01 && (
        <g opacity={statesOp}>
          {[
            { name: 'building', at: W.building, y: 150, c: '#8da2be', t: INK },
            { name: 'complete', at: W.complete, y: 228, c: '#2e9e5b', t: GREEN_T },
            { name: 'paused', at: W.paused, y: 306, c: AMBER, t: AMBER_T },
          ].map((c) => {
            const u = chipIn(c.at);
            return (
              <g key={c.name} opacity={u} transform={`translate(${310} ${c.y}) scale(${lerp(0.7, 1, u)})`}>
                <rect x={-110} y={-26} width={220} height={52} rx={26} fill={rgba(c.c, 0.14)} stroke={c.c} strokeWidth={2.5} />
                <Txt x={0} y={1} size={28} color={c.t} weight={700} font={mono}>
                  {c.name}
                </Txt>
              </g>
            );
          })}
          {chipIn(W.paused) > 0.01 && (
            <g opacity={chipIn(W.paused + 0.3)}>
              <Hand x={450} y={310} s={1.2} />
            </g>
          )}
          {chipIn(W.thisState) > 0.01 && (
            <g opacity={chipIn(W.thisState)} transform={`translate(310 404) scale(${lerp(0.7, 1, chipIn(W.thisState)) * lerp(1, 1.2, loud)})`}>
              {loud > 0 && <rect x={-150} y={-42} width={300} height={84} rx={42} fill={rgba(RED, (0.14 + 0.1 * Math.sin(T * 3.2)) * loud)} />}
              <rect x={-128} y={-28} width={256} height={56} rx={28} fill={rgba(RED, 0.22 + 0.2 * loud)} stroke={RED_T} strokeWidth={3} />
              <Txt x={0} y={1} size={28} color={'#ffffff'} weight={800} font={mono}>
                invalid_loop
              </Txt>
              {lock > 0.01 && (
                <g opacity={lock} transform={`translate(${150} ${-4}) scale(${lerp(1.4, 1, lock)})`}>
                  <rect x={-14} y={-4} width={28} height={22} rx={4} fill={INK} />
                  <path d="M -8 -4 v -7 a 8 8 0 0 1 16 0 v 7" fill="none" stroke={INK} strokeWidth={3.5} />
                </g>
              )}
            </g>
          )}
          <Txt x={310} y={472} size={26} color={RED_T} weight={800} opacity={win(T, W.loudest, 0.45)}>
            loud stop
          </Txt>
          {/* routing around it */}
          {routeDraw > 0.01 && (
            <g>
              <path d="M 170 404 C 80 404 80 150 186 150" fill="none" stroke={SOFT} strokeWidth={3.5} strokeDasharray="10 7" pathLength={100} style={{ strokeDasharray: routeDraw < 1 ? `${routeDraw * 100} 100` : '3 2' }} />
              <path d="M 172 140 L 190 150 L 172 160" fill="none" stroke={SOFT} strokeWidth={3.5} opacity={routeDraw > 0.95 ? 1 : 0} />
              <Cross x={98} y={276} s={26} u={routeCross} color={RED_T} width={6} />
            </g>
          )}
          {bellOp > 0.01 && (
            <g opacity={bellOp}>
              <Bell x={560} y={300} crossU={bellCross} />
            </g>
          )}
        </g>
      )}
      <Txt x={640} y={60} size={32} color={INK} weight={800} opacity={refuteText}>
        Routing around it refutes the loop
      </Txt>

      {/* line 9 */}
      <Txt x={cardX + CARD_W + 26} y={CARD_Y + 246} size={28} anchor="start" color={INK} weight={700} opacity={recordLabel}>
        reason on record
      </Txt>
      <Txt x={cardX + CARD_W + 26} y={CARD_Y + 334} size={28} anchor="start" color={INK} weight={700} opacity={commitLabel}>
        commit in history
      </Txt>
      {personU > 0.01 && (
        <g opacity={clamp01(personU)}>
          <Person x={210} y={300} s={1.5} color={INK} />
          <g transform="translate(262 218)">
            <rect x={-6} y={-30} width={66} height={56} rx={18} fill="#1f2a40" stroke={SOFT} strokeWidth={2.5} />
            <Txt x={27} y={0} size={36} color={INK} weight={800}>
              ?
            </Txt>
          </g>
          <Txt x={210} y={378} size={28} color={INK} weight={700}>
            a person decides
          </Txt>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
