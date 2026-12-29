// The Progress Judge, chapter 2: ten run slots fill red in rounds of three; after slot 3 a court opens below the strip,
// where the teal judge reads the three reports, weighs converging against circling, and returns a fixed-shape ruling
// that either buys three more runs or stops the loop.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE_T,
  BuilderTag,
  CARD,
  CARD_EDGE,
  CriticTag,
  Cross,
  DIM,
  GREEN,
  GREEN_T,
  INK,
  JudgeEye,
  ORANGE_T,
  Person,
  RED,
  RED_T,
  RunSlot,
  SOFT,
  TEAL,
  TEAL_T,
  Txt,
  bump,
  clamp01,
  lensPath,
  lerp,
  mix,
  rgba,
  span,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-progress-judge-2';
const TEAL_HI_TEXT = '#6fe3e0';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const W = {
  rounds: voice.on(0, 'rounds of three'),
  ten: voice.on(0, 'ten runs'),
  noTab: voice.on(0, 'No task gets'),
  each: voice.at(1),
  refutation: voice.on(1, 'refutation'),
  burns: voice.on(1, 'burns'),
  oneSlot: voice.on(1, 'one slot'),
  boundary: voice.on(1, 'boundary'),
  divides: voice.on(1, 'divides evenly'),
  stops: voice.on(1, 'stops building'),
  court: voice.on(1, 'convenes a court'),
  oneAgent: voice.on(2, 'one agent'),
  charter: voice.on(2, 'strict charter'),
  progressCritic: voice.on(2, 'progress critic'),
  thisBook: voice.on(2, 'this book says'),
  thirdParty: voice.on(2, 'third party'),
  notBuilder: voice.on(2, 'not the builder'),
  notCritic: voice.on(2, 'not the critic'),
  l3: voice.at(3),
  successive: voice.on(3, 'successive critic verdicts'),
  oldest: voice.on(3, 'oldest first'),
  sideBySide: voice.on(3, 'laid side by side'),
  single: voice.on(3, 'single document'),
  read: voice.on(4, 'read the three reports'),
  oneQ: voice.on(4, 'one question'),
  cites: voice.on(4, 'cites evidence'),
  nextFocus: voice.on(4, 'names the next focus'),
  l5: voice.at(5),
  oldClose: voice.on(5, 'old findings close'),
  narrow: voice.on(5, 'narrow'),
  newOnes: voice.on(5, 'new ones move'),
  compositional: voice.on(5, 'compositional'),
  reworded: voice.on(5, 'Reworded'),
  repeats: voice.on(5, 'repeats do not count'),
  end5: voice.end(5),
  l6: voice.at(6),
  sameClass: voice.on(6, 'same class of failure'),
  cosmetic: voice.on(6, 'cosmetic changes'),
  scope: voice.on(6, 'scope that grows'),
  movement: voice.on(6, 'Movement without progress'),
  end6: voice.end(6),
  l7: voice.at(7),
  fixed: voice.on(7, 'fixed shape'),
  progressing: voice.on(7, 'progressing'),
  death: voice.on(7, 'death-spiral'),
  insufficient: voice.on(7, 'insufficient-evidence'),
  rationale: voice.on(7, 'rationale'),
  evidence: voice.on(7, 'cited evidence'),
  focus: voice.on(7, 'next focus'),
  only: voice.on(8, 'Only a ruling of progressing'),
  prog8: voice.on(8, 'progressing'),
  buys: voice.on(8, 'buys'),
  round8: voice.on(8, 'another round of three'),
  attempts: voice.on(8, 'attempts four to six'),
  sits: voice.on(8, 'sits again'),
  six: voice.on(8, 'six and'),
  nine: voice.on(8, 'nine'),
  anything: voice.on(9, 'Anything else'),
  stopsLoop: voice.on(9, 'stops the loop'),
  unsure: voice.on(9, 'unsure ruling'),
  cite: voice.on(9, 'cite evidence'),
  catalog: voice.on(9, 'catalog fixed at one commit'),
  person: voice.on(9, 'Only a person'),
  reopen: voice.on(9, 'reopen the loop'),
  three9: voice.on(9, 'three more runs'),
  l10: voice.at(10),
  design: voice.on(10, 'the design'),
  ownsAttempt: voice.on(10, 'builder owns the attempt'),
  ownsVerdict: voice.on(10, 'critic owns the verdict'),
  judge: voice.on(10, 'judge owns'),
  direction: voice.on(10, 'the direction'),
};

// ── the strip ──────────────────────────────────────────────────────────────
const SX = 85;
const PITCH = 111;
const SW = 100;
const SY = 110;
const SH = 84;
const slotX = (i: number) => SX + i * PITCH; // i = 0..9
const slotMid = (i: number) => slotX(i) + SW / 2;
const gateX = (k: number) => SX + k * PITCH - (PITCH - SW) / 2; // after slot k
const WALL_X = SX + 10 * PITCH - 5;
const windowMid = (first: number) => (slotMid(first) + slotMid(first + 2)) / 2;

// the court
const EYE = { x: 640, y: 278, w: 250, h: 112 };
const BENCH = { x: 500, y: 316, w: 280, h: 70 };

// when each slot fills red
const FILL_AT = [W.refutation, W.burns, W.oneSlot, W.attempts, W.attempts + 0.45, W.attempts + 0.85];
const STOP_AT = W.stopsLoop;
const OPEN_AT = W.reopen;
const CLEAR_AT = W.design;

// converging and circling, example chips (column, row, width 0..1)
type Chip = { col: number; row: number; key: string };
const CONV_COL1: Chip[] = [
  { col: 0, row: 0, key: 'a' },
  { col: 0, row: 0, key: 'b' },
  { col: 0, row: 0, key: 'c' },
];

const LEFT = { x0: 165, dx: 125 };
const RIGHT = { x0: 865, dx: 125 };
const ROWS = [322, 360, 398];

// blinks, fixed
const BLINKS = [24.5, 31.2, 39.0, 46.5, 53.2, 61.0, 75.5, 86.0, 93.5, 103.0, 114.5, 124.0];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  const cam = tl.channel<CameraState>('cam', { x: 646, y: 200, k: 1.04 }, cameraInterp);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, CAMERA_HOME, { at: W.court - 0.3, dur: 1.4, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function chipRect(x: number, y: number, w: number, color: string, op: number, dashed = false, key?: string) {
  if (op <= 0.01) return null;
  return (
    <g key={key} opacity={op}>
      <rect x={x - (30 * w) / 2} y={y - 15} width={30 * w} height={30} rx={6} fill={rgba(color, 0.22)} stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '5 4' : undefined} />
    </g>
  );
}

function Converging({ T }: { T: number }) {
  const op = span(T, W.l5 - 0.1, W.end5 + 0.35, 0.5, 0.5);
  if (op <= 0.01) return null;
  const cx = (c: number) => LEFT.x0 + c * LEFT.dx;
  const slotOf = (n: number, i: number) => cx(0) + (i - (n - 1) / 2) * 34;
  const at = (c: number, n: number, i: number) => cx(c) + (i - (n - 1) / 2) * 34;
  // column 2: copies arrive, a and b close, c narrows; d and e appear one row deeper
  const copy2 = win(T, W.oldClose - 0.2, 0.6, ease.move);
  const close2 = win(T, W.oldClose + 0.5, 0.5);
  const narrow2 = win(T, W.narrow, 0.5, ease.move);
  const new2 = win(T, W.newOnes, 0.5, ease.pop);
  // column 3: the same again, faster
  const copy3 = win(T, W.newOnes + 1.0, 0.5, ease.move);
  const close3 = win(T, W.newOnes + 1.5, 0.45);
  const new3 = win(T, W.compositional, 0.5, ease.pop);
  const rew = win(T, W.reworded, 0.5, ease.pop);
  const rewX = win(T, W.repeats, 0.5);
  const c = RED;
  return (
    <g opacity={op}>
      <Txt x={cx(1)} y={258} size={32} color={GREEN_T} weight={800}>
        converging
      </Txt>
      {[0, 1, 2].map((k) => (
        <Txt key={k} x={cx(k)} y={290} size={22} color={DIM} weight={600}>
          run {k + 1}
        </Txt>
      ))}
      {/* deeper, down the side */}
      <path d={`M 96 ${ROWS[0] - 10} L 96 ${ROWS[2] + 8}`} stroke={DIM} strokeWidth={2.5} />
      <path d={`M 89 ${ROWS[2]} L 96 ${ROWS[2] + 12} L 103 ${ROWS[2]}`} fill="none" stroke={DIM} strokeWidth={2.5} />
      {/* column 1 */}
      {CONV_COL1.map((_ch, i) => chipRect(slotOf(3, i), ROWS[0], 1, c, win(T, W.l5 + 0.2 + i * 0.12, 0.4), false, `c1${i}`))}
      {/* column 2 */}
      {[0, 1, 2].map((i) => {
        const x = lerp(slotOf(3, i), at(1, 3, i), copy2);
        const closing = i < 2 ? close2 : 0;
        const w = i === 2 ? lerp(1, 0.5, narrow2) : 1;
        const xx = i === 2 ? lerp(x, at(1, 1, 0), narrow2) : x;
        return (
          <g key={`c2${i}`}>
            {chipRect(xx, ROWS[0], w, c, copy2 * (1 - closing))}
            {i < 2 && close2 > 0 && close2 < 1 && <Cross x={x} y={ROWS[0]} s={12} u={clamp01(close2 * 2)} color={INK} width={3.5} />}
          </g>
        );
      })}
      {[0, 1].map((i) => chipRect(at(1, 2, i), ROWS[1], 1, c, new2, false, `n2${i}`))}
      {/* column 3 */}
      {chipRect(lerp(at(1, 1, 0), at(2, 1, 0), copy3), ROWS[0], 0.5, c, copy3 * (1 - close3))}
      {[0, 1].map((i) => {
        const x = lerp(at(1, 2, i), at(2, 1, 0) + (i === 0 ? -26 : 0), copy3);
        const closing = i === 0 ? close3 : 0;
        const w = i === 1 ? lerp(1, 0.5, close3) : 1;
        const xx = i === 1 ? lerp(x, at(2, 1, 0), close3) : x;
        return <g key={`c3${i}`}>{chipRect(xx, ROWS[1], w, c, copy3 * (1 - closing))}</g>;
      })}
      {chipRect(at(2, 1, 0), ROWS[2], 1, c, new3)}
      {/* a reworded repeat: the same chip with new paint */}
      {rew > 0.01 && (
        <g>
          {chipRect(at(2, 1, 0), ROWS[0], 1, '#b9a4f5', rew, true)}
          <Cross x={at(2, 1, 0)} y={ROWS[0]} s={18} u={rewX} color={RED_T} width={5} />
        </g>
      )}
      <Txt x={cx(1)} y={440} size={24} color={INK} weight={600} opacity={win(T, W.oldClose, 0.5)}>
        old: closed or narrowed
      </Txt>
      <Txt x={cx(1)} y={468} size={24} color={INK} weight={600} opacity={win(T, W.newOnes, 0.5)}>
        new: deeper
      </Txt>
      <Txt x={cx(1)} y={496} size={24} color={RED_T} weight={700} opacity={win(T, W.reworded, 0.5)}>
        reworded ≠ progress
      </Txt>
    </g>
  );
}

function Circling({ T }: { T: number }) {
  const op = span(T, W.l6 - 0.1, W.l7 + 0.6, 0.5, 0.6);
  if (op <= 0.01) return null;
  const cx = (c: number) => RIGHT.x0 + c * RIGHT.dx;
  const paints = [RED, '#b9a4f5', '#f2a948'];
  const colIn = (k: number) => win(T, W.l6 + 0.2 + k * 0.5, 0.5, ease.move);
  const paint = win(T, W.cosmetic, 0.6);
  const scopeU = win(T, W.scope, 1.2, ease.move);
  const loopU = win(T, W.movement - 0.1, 0.8, ease.draw);
  const spin = (T - W.movement) * 2.2;
  return (
    <g opacity={op}>
      <Txt x={cx(1)} y={258} size={32} color={RED_T} weight={800}>
        circling
      </Txt>
      {[0, 1, 2].map((k) => (
        <Txt key={k} x={cx(k)} y={290} size={22} color={DIM} weight={600}>
          run {k + 1}
        </Txt>
      ))}
      {[0, 1, 2].map((k) => {
        const u = colIn(k);
        const ring = stag(scopeU, k, 3, 1.2);
        return (
          <g key={k}>
            {ring > 0.01 && (
              <ellipse cx={cx(k)} cy={ROWS[0] + 6} rx={(56 + k * 9) * ring} ry={(26 + k * 9) * ring} fill="none" stroke="rgba(239,123,119,0.55)" strokeWidth={2.5} strokeDasharray="6 5" />
            )}
            {[0, 1, 2].map((i) => chipRect(cx(k) + (i - 1) * 34, ROWS[0], 1, mix(RED, paints[k], paint * (k > 0 ? 1 : 0)), u, false, `r${k}${i}`))}
          </g>
        );
      })}
      {loopU > 0.01 && (
        <g opacity={loopU}>
          <ellipse cx={cx(1)} cy={ROWS[0] + 40} rx={200} ry={56} fill="none" stroke="rgba(230,237,246,0.45)" strokeWidth={3} pathLength={100} strokeDasharray={`${loopU * 100} 100`} />
          {[0, 1].map((j) => {
            const a = spin + j * Math.PI;
            const x = cx(1) + 200 * Math.cos(a);
            const y = ROWS[0] + 40 + 56 * Math.sin(a);
            const ang = (Math.atan2(56 * Math.cos(a), -200 * Math.sin(a)) * 180) / Math.PI;
            return <path key={j} d="M -12 -10 L 10 0 L -12 10 Z" fill="rgba(230,237,246,0.85)" transform={`translate(${x} ${y}) rotate(${ang})`} />;
          })}
        </g>
      )}
      <Txt x={cx(1)} y={440} size={24} color={INK} weight={600} opacity={win(T, W.sameClass, 0.5)}>
        same class of failure
      </Txt>
      <Txt x={cx(1)} y={468} size={24} color={INK} weight={600} opacity={win(T, W.scope, 0.5)}>
        growing scope
      </Txt>
      <Txt x={cx(1)} y={496} size={24} color={RED_T} weight={700} opacity={win(T, W.movement, 0.5)}>
        movement without progress
      </Txt>
    </g>
  );
}

function RulingCard({ T }: { T: number }) {
  const op = span(T, W.fixed - 0.2, CLEAR_AT, 0.6, 0.6);
  if (op <= 0.01) return null;
  const slide = win(T, W.fixed - 0.2, 0.8, ease.move);
  const x = 190;
  const y = lerp(BENCH.y + 20, 402, slide);
  const w = 900;
  const h = 104;
  const opts = [
    { name: 'progressing', at: W.progressing, x: x + 54 },
    { name: 'death-spiral', at: W.death, x: x + 314 },
    { name: 'insufficient-evidence', at: W.insufficient, x: x + 568 },
  ];
  // which option is chosen: progressing at line 8, then death-spiral, then insufficient-evidence
  const chosen = T >= W.unsure ? 2 : T >= W.anything + 0.2 ? 1 : T >= W.prog8 ? 0 : -1;
  const chooseU = chosen === 2 ? win(T, W.unsure, 0.4) : chosen === 1 ? win(T, W.anything + 0.2, 0.4) : chosen === 0 ? win(T, W.prog8, 0.4, ease.pop) : 0;
  const fields = [
    { name: 'rationale', at: W.rationale },
    { name: 'evidence', at: W.evidence },
    { name: 'next focus', at: W.focus },
  ];
  return (
    <g opacity={op}>
      <rect x={x + 6} y={y + 8} width={w} height={h} rx={16} fill="rgba(0,0,0,0.35)" />
      <rect x={x} y={y} width={w} height={h} rx={16} fill={CARD} stroke={mix(CARD_EDGE, '#45c9c9', 0.5)} strokeWidth={2.5} />
      {opts.map((o, i) => {
        const u = win(T, o.at - 0.05, 0.4, ease.pop);
        const sel = chosen === i ? chooseU : 0;
        const selColor = i === 0 ? GREEN : RED;
        const dim = chosen >= 0 && chosen !== i ? 0.45 : 1;
        return (
          <g key={o.name} opacity={u * dim}>
            <circle cx={o.x} cy={y + 32} r={13} fill="none" stroke={mix(SOFT, selColor, sel)} strokeWidth={3} />
            {sel > 0 && <circle cx={o.x} cy={y + 32} r={7.5 * sel} fill={selColor} />}
            {sel > 0 && <circle cx={o.x} cy={y + 32} r={24} fill={rgba(selColor, 0.18 * sel)} />}
            <Txt x={o.x + 24} y={y + 33} size={26} anchor="start" color={sel > 0.5 ? (i === 0 ? GREEN_T : RED_T) : INK} weight={700}>
              {o.name}
            </Txt>
          </g>
        );
      })}
      {fields.map((f, i) => {
        const u = win(T, f.at, 0.4, ease.pop) * (f.name === 'evidence' ? 1 : 1 - win(T, W.anything, 0.5));
        const fx = x + 150 + i * 215;
        const lit = f.name === 'evidence' ? span(T, W.cite, W.person, 0.4, 0.5) : 0;
        return (
          <g key={f.name} opacity={u}>
            <rect x={fx} y={y + 58} width={180} height={34} rx={17} fill={rgba('#45c9c9', 0.1 + 0.2 * lit)} stroke={mix('#5b6782', TEAL_T, 0.5 + 0.5 * lit)} strokeWidth={2} />
            <Txt x={fx + 90} y={y + 76} size={22} color={INK} weight={600}>
              {f.name}
            </Txt>
          </g>
        );
      })}
    </g>
  );
}

// ── the frame ──────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const camState = s.get(scene.cam);

  // strip
  const unroll = win(T, 0, 0.8, ease.linear);
  const groups = win(T, W.rounds, 0.6);
  const tenLit = span(T, W.ten, W.noTab + 0.6, 0.3, 0.6);
  const wallDrop = win(T, W.noTab, 0.45, ease.pop);
  const roundsLabel = span(T, W.rounds, W.each + 0.4, 0.4, 0.5);
  const tenLabel = span(T, W.ten, W.each + 0.4, 0.4, 0.5);
  const tabLabel = span(T, W.noTab, W.each + 1.0, 0.4, 0.5);
  const stopped = span(T, STOP_AT, CLEAR_AT, 0.35, 0.6);
  const opened = span(T, OPEN_AT, CLEAR_AT, 0.6, 0.6);

  // gates
  const gate3Teal = win(T, W.boundary, 0.5);
  const gate3Lift = win(T, W.buys, 0.8, ease.move);
  const gate6Teal = win(T, W.six, 0.5);
  const gate9Teal = win(T, W.nine, 0.5);

  // court
  const courtIn = win(T, W.court, 0.8, ease.move);
  const eyeIn = win(T, W.oneAgent - 0.1, 0.7, ease.move);
  const winMove = win(T, W.six, 0.7, ease.move);
  const lensX = lerp(windowMid(0), windowMid(3), winMove);
  let blink = 0;
  for (const b of BLINKS) blink = Math.max(blink, bump(T, b, 0.13));
  // where the judge looks
  let lookX = 0.25 * Math.sin(T * 0.6);
  let lookY = 0.15 * Math.sin(T * 0.43);
  const readScan = span(T, W.read, W.oneQ, 0.3, 0.3);
  lookX = lerp(lookX, Math.sin((T - W.read) * 3), readScan);
  lookY = lerp(lookY, 0.8, readScan);
  const toLeft = span(T, W.l5, W.l6, 0.6, 0.6);
  const toRight = span(T, W.l6, W.l7, 0.6, 0.6);
  lookX = lerp(lookX, -0.9, toLeft);
  lookX = lerp(lookX, 0.9, toRight);
  const toStrip = span(T, W.ownsAttempt, D, 0.8, 0.5);
  lookY = lerp(lookY, -0.9, Math.max(toStrip, span(T, W.court, W.oneAgent + 1.2, 0.5, 0.5)));
  lookX = lerp(lookX, lerp(-0.8, 0.2, win(T, W.direction, 1.2, ease.move)), toStrip);

  // builder and critic
  const tagsOp = span(T, 0.15, W.l5, 0.5, 0.5);
  const criticOp = span(T, W.each, W.l3 + 0.3, 0.5, 0.5);
  const hammerFreeze = W.stops;
  const swingAt = (t: number) => -36 * (0.5 + 0.5 * Math.sin(t * 7));
  const swing = T < W.each ? 0 : T < hammerFreeze ? swingAt(T) : -36;
  const critLit = Math.max(...FILL_AT.slice(0, 3).map((a) => bump(T, a + 0.2, 0.45)));
  const barrierOp = span(T, W.thirdParty, W.l3 + 0.3, 0.5, 0.5);
  const bLit = span(T, W.notBuilder, W.notCritic, 0.3, 0.4);
  const cLit = span(T, W.notCritic, W.l3, 0.3, 0.4);

  // bench labels
  const courtLabel = span(T, W.court + 0.3, W.progressCritic, 0.4, 0.3);
  const nameLabel = span(T, W.progressCritic, W.l5, 0.4, 0.5);
  const bookLabel = span(T, W.thisBook, W.l5, 0.4, 0.5);
  const judgeLabel = win(T, W.judge, 0.5);
  const directionLabel = win(T, W.direction, 0.5);
  const charterOp = span(T, W.charter, W.l3 + 0.2, 0.5, 0.5);
  const counterOp = span(T, W.divides, W.court + 0.2, 0.4, 0.5);
  const oneSlotLabel = span(T, W.refutation, W.divides - 0.2, 0.4, 0.4);

  // report cards
  const cardsOp = span(T, W.successive - 0.1, W.oneQ - 0.1, 0.4, 0.4);
  const absorb = win(T, W.oneQ - 0.5, 0.5, ease.move);
  const docFrame = span(T, W.single, W.oneQ - 0.5, 0.4, 0.3);
  const questionOp = span(T, W.oneQ, W.l5, 0.4, 0.5);
  const citesOp = span(T, W.cites, W.l5, 0.4, 0.5);
  const focusOp = span(T, W.nextFocus, W.l5, 0.4, 0.5);

  // line 8 and 9 labels
  const moreRuns = span(T, W.round8, W.anything, 0.4, 0.5);
  const auditLabel = span(T, W.sits, W.anything, 0.4, 0.5);
  const catOp = span(T, W.catalog - 0.9, CLEAR_AT, 0.5, 0.5);
  const catArrow = span(T, W.catalog, CLEAR_AT, 0.4, 0.5) * win(T, W.catalog, 0.8, ease.draw);
  const personOp = span(T, W.person, CLEAR_AT, 0.5, 0.5);

  // line 10 owners
  const bOwn = win(T, W.ownsAttempt, 0.55, ease.pop);
  const cOwn = win(T, W.ownsVerdict, 0.55, ease.pop);
  const dirU = win(T, W.direction, 1.0, ease.draw);

  return (
    <Camera {...camState}>
      <defs>
        <linearGradient id={`${UID}-bench`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#1f5e5e" />
          <stop offset="100%" stopColor="#0f3434" />
        </linearGradient>
        <linearGradient id={`${UID}-beam`} x1="0" x2="0" y1="1" y2="0">
          <stop offset="0%" stopColor="#45c9c9" stopOpacity={0.28} />
          <stop offset="100%" stopColor="#45c9c9" stopOpacity={0.04} />
        </linearGradient>
      </defs>

      {/* ── the strip ── */}
      <Txt x={SX} y={68} size={28} anchor="start" color={INK} opacity={roundsLabel}>
        rounds of 3
      </Txt>
      {[0, 1, 2].map((g) => (
        <path
          key={g}
          d={`M ${slotX(g * 3) + 4} ${SY - 10} L ${slotX(g * 3) + 4} ${SY - 18} L ${slotX(g * 3 + 2) + SW - 4} ${SY - 18} L ${slotX(g * 3 + 2) + SW - 4} ${SY - 10}`}
          fill="none"
          stroke={rgba('#c3cedd', 0.55 * span(T, W.rounds, W.each + 0.4, 0.4, 0.5))}
          strokeWidth={2.5}
        />
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const u = stag(unroll, i, 10, 2);
        const fill = i < 6 ? win(T, FILL_AT[i], 0.4, ease.move) : 0;
        const flame = i < 6 ? span(T, FILL_AT[i], FILL_AT[i] + 1.2, 0.2, 0.5) : 0;
        const lit = i === 9 ? tenLit : i >= 3 && i < 6 ? span(T, W.round8, W.attempts + 0.5, 0.4, 0.5) : i >= 6 && i < 9 ? opened : 0;
        const locked = i >= 6 ? stopped * (i < 9 ? 1 - opened : 1) : 0;
        const ownerLit = i === 0 ? span(T, W.ownsAttempt, D, 0.4, 0.4) * 0.8 : 0;
        return (
          <g key={i} opacity={u} transform={`translate(0 ${(1 - u) * 16})`}>
            <RunSlot x={slotX(i)} y={SY} w={SW} h={SH} n={i + 1} fill={fill} color={RED} dashed={i >= 6 && i < 9 && opened > 0.5} lit={Math.max(lit, ownerLit)} locked={locked} />
            {flame > 0.01 && (
              <g opacity={flame} transform={`translate(${slotMid(i)} ${SY - 2})`}>
                <path
                  d={`M 0 ${-30 - 4 * Math.sin(T * 14 + i)} C 12 -16 10 -4 0 0 C -10 -4 -12 -16 0 ${-30 - 4 * Math.sin(T * 14 + i)} Z`}
                  fill="#f59e0b"
                  opacity={0.9}
                />
                <path d="M 0 -16 C 5 -9 4 -3 0 0 C -4 -3 -5 -9 0 -16 Z" fill="#fde68a" />
              </g>
            )}
          </g>
        );
      })}
      {/* red bar across the slots that are locked */}
      {stopped > 0.01 && (
        <g opacity={stopped}>
          <rect x={slotX(lerp(6, 9, opened)) - 4} y={SY - 16} width={WALL_X - slotX(lerp(6, 9, opened)) + 4} height={12} rx={6} fill={RED} transform={`translate(0 ${(1 - win(T, STOP_AT, 0.35, ease.pop)) * -40})`} />
          <Txt x={slotMid(7)} y={66} size={32} color={RED_T} weight={800} opacity={1 - win(T, W.unsure, 0.4)}>
            stopped
          </Txt>
          <Txt x={slotMid(7)} y={66} size={32} color={RED_T} weight={800} opacity={win(T, W.unsure, 0.4)}>
            unsure = stop
          </Txt>
        </g>
      )}
      {/* gates after 3, 6 and 9 */}
      {[3, 6, 9].map((k) => {
        const teal = k === 3 ? gate3Teal : k === 6 ? gate6Teal : gate9Teal;
        const lift = k === 3 ? gate3Lift : 0;
        const col = k === 3 && lift > 0 ? mix(TEAL_T, GREEN_T, lift) : mix('#7c8aa5', TEAL_T, teal);
        return (
          <g key={k} opacity={groups}>
            {teal > 0 && <rect x={gateX(k) - 10} y={SY - 14 - lift * 56} width={20} height={SH + 28} rx={10} fill={rgba('#45c9c9', 0.18 * teal)} />}
            <rect x={gateX(k) - 4} y={SY - 10 - lift * 56} width={8} height={SH + 20} rx={4} fill={col} />
          </g>
        );
      })}
      {/* the wall at the end */}
      {wallDrop > 0.01 && (
        <g transform={`translate(0 ${(1 - wallDrop) * -120})`} opacity={clamp01(wallDrop * 2)}>
          <rect x={WALL_X} y={SY - 24} width={20} height={SH + 48} rx={4} fill="#d6dde8" />
          <rect x={WALL_X + 3} y={SY - 20} width={5} height={SH + 40} rx={2} fill="rgba(255,255,255,0.5)" />
        </g>
      )}
      <Txt x={640} y={244} size={30} color={INK} opacity={tenLabel}>
        up to 10 runs for one task
      </Txt>
      <Txt x={WALL_X + 20} y={244} size={30} anchor="end" color={INK} weight={700} opacity={tabLabel * (1 - tenLabel * 0)}>
        no open tab
      </Txt>
      <Txt x={slotMid(1)} y={244} size={28} color={INK} opacity={oneSlotLabel}>
        1 refutation = 1 slot
      </Txt>
      <Txt x={gateX(3)} y={244} size={36} color={TEAL_T} weight={800} opacity={counterOp}>
        3 ÷ 3 = 1 round
      </Txt>
      <Txt x={windowMid(3) + 40} y={56} size={26} color={GREEN_T} weight={700} opacity={moreRuns * (1 - stopped)}>
        progressing = 3 more runs
      </Txt>
      <Txt x={SX} y={68} size={26} anchor="start" color={TEAL_T} weight={700} opacity={auditLabel}>
        audit at 3, 6, 9
      </Txt>

      {/* ── the court ── */}
      {courtIn > 0.01 && (
        <g opacity={courtIn}>
          {/* the beam from the judge to the window it reads */}
          <path
            d={`M ${EYE.x - 60} ${EYE.y - 20} L ${lensX - 150} ${SY + SH + 10} L ${lensX + 150} ${SY + SH + 10} L ${EYE.x + 60} ${EYE.y - 20} Z`}
            fill={`url(#${UID}-beam)`}
            opacity={eyeIn}
          />
          {/* the lens framing three runs */}
          <g transform={`translate(${lensX} ${SY + SH / 2})`}>
            <path d={lensPath(372 * courtIn, 158)} fill={rgba(TEAL, 0.1)} stroke={TEAL_T} strokeWidth={4} />
          </g>
          <JudgeEye id={`${UID}-eye`} x={EYE.x} y={EYE.y + (1 - eyeIn) * 30} w={EYE.w * eyeIn} h={EYE.h} open={clamp01(eyeIn * 1.2) * (1 - blink * 0.92)} lookX={lookX} lookY={lookY} opacity={eyeIn} />
          {/* the bench */}
          <g transform={`translate(0 ${(1 - courtIn) * 40})`}>
            <rect x={BENCH.x - 8} y={BENCH.y + 6} width={BENCH.w + 16} height={BENCH.h} rx={10} fill="rgba(0,0,0,0.35)" />
            <rect x={BENCH.x} y={BENCH.y} width={BENCH.w} height={BENCH.h} rx={10} fill={`url(#${UID}-bench)`} stroke={TEAL_T} strokeWidth={2.5} />
            <rect x={BENCH.x + 6} y={BENCH.y + 5} width={BENCH.w - 12} height={10} rx={5} fill="rgba(255,255,255,0.08)" />
            <Txt x={BENCH.x + BENCH.w / 2} y={BENCH.y + 32} size={28} color={INK} weight={700} opacity={courtLabel}>
              court at run 3
            </Txt>
            <Txt x={BENCH.x + BENCH.w / 2} y={BENCH.y + 24} size={28} color={TEAL_HI_TEXT} weight={800} opacity={nameLabel}>
              progress critic
            </Txt>
            <Txt x={BENCH.x + BENCH.w / 2} y={BENCH.y + 52} size={22} color={INK} weight={600} opacity={bookLabel}>
              this book: the judge
            </Txt>
            <Txt x={BENCH.x + BENCH.w / 2} y={BENCH.y + 24} size={30} color={TEAL_HI_TEXT} weight={800} opacity={judgeLabel}>
              Judge
            </Txt>
            <Txt x={BENCH.x + BENCH.w / 2} y={BENCH.y + 52} size={24} color={INK} weight={600} opacity={directionLabel}>
              the direction
            </Txt>
          </g>
        </g>
      )}

      {/* charter */}
      {charterOp > 0.01 && (
        <g opacity={charterOp}>
          <rect x={350} y={420} width={580} height={54} rx={8} fill="#e9e1cf" opacity={0.95} />
          <rect x={340} y={414} width={18} height={66} rx={9} fill="#cbbf9f" />
          <rect x={922} y={414} width={18} height={66} rx={9} fill="#cbbf9f" />
          <Txt x={640} y={448} size={26} color="#1d2433" weight={700}>
            never built or judged these runs
          </Txt>
        </g>
      )}

      {/* builder and critic with the barriers */}
      <BuilderTag x={200} y={318} size={64} swing={swing} opacity={tagsOp} labelText="Builder" labelSize={30} lit={bLit} />
      <CriticTag x={1080} y={318} size={74} opacity={criticOp} labelText="Critic" labelSize={30} lit={Math.max(critLit, cLit)} />
      {barrierOp > 0.01 &&
        [
          { x: 392, lit: bLit },
          { x: 888, lit: cLit },
        ].map((b) => (
          <g key={b.x} opacity={barrierOp}>
            {b.lit > 0 && <rect x={b.x - 10} y={232} width={20} height={180} rx={10} fill={rgba('#e6edf6', 0.15 * b.lit)} />}
            <line x1={b.x} x2={b.x} y1={236} y2={408} stroke={mix('#8da2be', '#ffffff', b.lit)} strokeWidth={5} strokeDasharray="14 9" strokeLinecap="round" />
          </g>
        ))}

      {/* the three reports, oldest first, as one document */}
      {cardsOp > 0.01 &&
        [0, 1, 2].map((i) => {
          const u = win(T, W.successive + i * 0.3, 0.9, ease.move);
          const tx = 520 + i * 120;
          const ty = 452;
          const x = lerp(slotMid(i), tx, u);
          const y = lerp(SY + SH / 2, ty, u);
          const ax = lerp(x, EYE.x, absorb);
          const ay = lerp(y, EYE.y, absorb);
          const k = lerp(1, 0.15, absorb);
          return (
            <g key={i} opacity={cardsOp * clamp01(u * 3) * (1 - absorb * 0.9)} transform={`translate(${ax} ${ay}) scale(${k})`}>
              <rect x={-52} y={-34} width={104} height={68} rx={10} fill="#e6edf6" stroke={RED} strokeWidth={3} />
              <Txt x={0} y={-12} size={22} color="#1d2433" weight={800}>
                run {i + 1}
              </Txt>
              {[0, 1].map((r) => (
                <rect key={r} x={-34} y={6 + r * 12} width={68 - r * 20} height={5} rx={2.5} fill="rgba(29,36,51,0.4)" />
              ))}
            </g>
          );
        })}
      {docFrame > 0.01 && <rect x={452} y={410} width={376} height={84} rx={14} fill="none" stroke={TEAL_T} strokeWidth={3} opacity={docFrame} />}
      <Txt x={444} y={452} size={26} anchor="end" color={INK} opacity={span(T, W.oldest, W.single, 0.4, 0.4)}>
        oldest first →
      </Txt>
      <Txt x={840} y={452} size={26} anchor="start" color={TEAL_T} weight={700} opacity={docFrame}>
        one document
      </Txt>

      {/* the one question */}
      <Txt x={640} y={450} size={56} color={INK} weight={800} opacity={questionOp}>
        Converging?
      </Txt>
      {citesOp > 0.01 && (
        <g opacity={citesOp}>
          <rect x={870} y={430} width={196} height={42} rx={21} fill={rgba('#45c9c9', 0.14)} stroke={TEAL_T} strokeWidth={2.5} />
          <Txt x={968} y={452} size={24} color={INK} weight={700}>
            evidence cited
          </Txt>
        </g>
      )}
      {focusOp > 0.01 && (
        <g opacity={focusOp}>
          <rect x={268} y={430} width={156} height={42} rx={21} fill={rgba('#45c9c9', 0.14)} stroke={TEAL_T} strokeWidth={2.5} />
          <Txt x={346} y={452} size={24} color={INK} weight={700}>
            next focus
          </Txt>
          <path d={`M 300 426 L 262 386`} stroke={BLUE_T} strokeWidth={3.5} />
          <path d="M 262 403 L 260 384 L 279 386" fill="none" stroke={BLUE_T} strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      )}

      <Converging T={T} />
      <Circling T={T} />
      <RulingCard T={T} />

      {/* the evidence catalog */}
      {catOp > 0.01 && (
        <g opacity={catOp}>
          <rect x={110} y={224} width={300} height={130} rx={12} fill="#1b2438" stroke="#5b6782" strokeWidth={2.5} />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={132 + i * 29} y={246} width={20} height={44 + ((i * 7) % 3) * 6} rx={3} fill={['#4a6fa5', '#5b8a72', '#8a6f9e', '#a5824a'][i % 4]} opacity={0.85} />
          ))}
          <Txt x={260} y={316} size={24} color={INK} weight={700}>
            evidence catalog
          </Txt>
          <Txt x={260} y={340} size={21} color={SOFT} weight={600}>
            fixed at one commit
          </Txt>
        </g>
      )}
      {catArrow > 0.01 && (
        <g opacity={catArrow}>
          <path d="M 380 358 L 560 398" fill="none" stroke={TEAL_T} strokeWidth={3} strokeDasharray="8 6" />
          <path d="M 546 388 L 562 399 L 544 404" fill="none" stroke={TEAL_T} strokeWidth={3} strokeLinejoin="round" />
        </g>
      )}
      {personOp > 0.01 && (
        <g opacity={personOp}>
          <Person x={1150} y={300} s={1.05} color={INK} />
          <Txt x={slotMid(7) + 10} y={236} size={24} color={INK} weight={700}>
            a person opens at most 3 more runs
          </Txt>
          <path d={`M 1150 262 L 1150 ${SY + SH + 8}`} stroke={SOFT} strokeWidth={2.5} strokeDasharray="6 5" />
        </g>
      )}

      {/* owners */}
      {bOwn > 0.01 && (
        <g opacity={bOwn}>
          <line x1={slotMid(0)} y1={SY + SH + 6} x2={slotMid(0)} y2={244} stroke={BLUE_T} strokeWidth={3} />
          <BuilderTag x={slotMid(0)} y={270} size={50} label={false} />
          <Txt x={slotMid(0)} y={320} size={30} color={BLUE_T} weight={800}>
            Builder
          </Txt>
          <Txt x={slotMid(0)} y={350} size={24} color={INK} weight={600}>
            the attempt
          </Txt>
        </g>
      )}
      {cOwn > 0.01 && (
        <g opacity={cOwn}>
          <line x1={slotMid(2)} y1={SY + SH + 6} x2={slotMid(2)} y2={240} stroke={ORANGE_T} strokeWidth={3} />
          <CriticTag x={slotMid(2)} y={270} size={58} label={false} />
          <Txt x={slotMid(2)} y={320} size={30} color={ORANGE_T} weight={800}>
            Critic
          </Txt>
          <Txt x={slotMid(2)} y={350} size={24} color={INK} weight={600}>
            the verdict
          </Txt>
        </g>
      )}
      {dirU > 0.01 && (
        <g>
          <line x1={slotX(0)} y1={214} x2={lerp(slotX(0), slotX(6) - 20, dirU)} y2={214} stroke={TEAL_T} strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${lerp(slotX(0), slotX(6) - 20, dirU) - 14} 204 L ${lerp(slotX(0), slotX(6) - 20, dirU) + 4} 214 L ${lerp(slotX(0), slotX(6) - 20, dirU) - 14} 224`} fill="none" stroke={TEAL_T} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
