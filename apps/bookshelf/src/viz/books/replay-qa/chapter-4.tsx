// Replay QA, chapter 4: the finding card is built field by field over the tape, survives a skeptic, ships as a payload, passes the duplicate check, and is filed.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ACME,
  AMBER,
  Backdrop,
  CARD,
  CardBody,
  Chip,
  DIM,
  GREEN,
  INK,
  Playhead,
  RED,
  SOFT,
  Stamp,
  StatusChip,
  TAPE,
  Tape,
  Thread,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  tapeTicks,
  tapeX,
  ui,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'replay-qa-4';

// ── the tape of run-001 ───────────────────────────────────────────────────
const TICKS = tapeTicks(2024, 3, 120).filter((t) => t.row !== 1);
const NET_U = [0.05, 0.11, 0.19, 0.26, 0.33, 0.4, 0.47, 0.53, 0.62, 0.71, 0.79, 0.86, 0.885];
const T = { x: 120, y: 440, w: 1040, h: 56 };
const uX = (u: number) => tapeX(T.x, T.w, T.h, u);
const FAIL_U = 0.92;

// ── the card: drawn in its own 800-wide layout, placed and scaled ─────────
const BIG = { x: 240, y: 36, k: 1 };
const LEFT = { x: 56, y: 66, k: 0.7 };
const SMALL = { x: 720, y: 56, w: 500, h: 236 };
const H_FULL = 370;
const H_COMPACT = 204;
const STEPS = [
  { text: '1  Open the products page', u: 0.06, side: -1 },
  { text: '2  Add an item to the cart', u: 0.3, side: -1 },
  { text: '3  Open checkout, submit payment', u: 0.9, side: 1 },
  { text: '4  The page shows an error', u: FAIL_U, side: 1 },
];
const STEP_Y = (i: number) => 234 + i * 38;
const TITLE1 = 'Checkout fails with a server error';
const TITLE2 = 'when payment is submitted';
const OTHERS = [
  'Product image missing on search',
  'Cart badge lags one item',
  'Coupon accepts expired codes',
  'Login loses email on bad password',
];
const COL = { x: 820, y: 70, w: 410, h: 76, gap: 14 };
const colY = (i: number) => COL.y + i * (COL.h + COL.gap);
const PAYLOAD = { x: 660, y: 66, w: 570, h: 350 };
const FIELDS: [string, string][] = [
  ['title', '"Checkout fails…"'],
  ['severity', '"critical"'],
  ['reproduction_steps', '[ 1, 2, 3, 4 ]'],
  ['recording id', '"b5f2a3c1…"'],
  ['callback_url', '"https://…"'],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const turn = ch('turn');
  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: cheap to believe, expensive to check
  const tapeIn = ch('tapeIn');
  tl.tween(tapeIn, 1, { at: 0, dur: 0.4, ease: ease.enter });
  const bar1 = ch('bar1');
  tl.tween(bar1, 1, { at: 0.05, dur: voice.on(0, 'little') - 0.05, ease: ease.move });
  const bar2 = ch('bar2');
  tl.tween(bar2, 1, { at: voice.on(0, 'checking'), dur: voice.after(0, 'afternoon') - voice.on(0, 'checking'), ease: ease.move });
  const noon = ch('noon');
  tl.tween(noon, 1, { at: voice.on(0, 'afternoon'), dur: 0.4, ease: ease.enter });
  const survive = ch('survive');
  tl.tween(survive, 1, { at: voice.on(0, 'survive'), dur: 0.5, ease: ease.enter });
  const out0 = ch('out0');
  tl.tween(out0, 1, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.move });

  // line 1: an invalid report
  const report = ch('report');
  tl.tween(report, 1, { at: voice.on(1, 'every report'), dur: 0.6, ease: ease.move });
  const intended = ch('intended');
  tl.tween(intended, 1, { at: voice.on(1, 'intended'), dur: 0.5, ease: ease.enter });
  const invalid = ch('invalid');
  tl.tween(invalid, 1, { at: voice.on(1, 'invalid'), dur: 0.45, ease: ease.enter });
  const doc = ch('doc');
  tl.tween(doc, 1, { at: voice.on(1, 'design'), dur: 0.6, ease: ease.move });
  const docLine = ch('docLine');
  tl.tween(docLine, 1, { at: voice.on(1, 'design') + 0.3, dur: 0.9, ease: ease.linear });
  const later = ch('later');
  tl.tween(later, 1, { at: voice.on(1, 'Later'), dur: 1.8, ease: ease.linear });
  const laterLabel = ch('laterLabel');
  tl.tween(laterLabel, 1, { at: voice.on(1, 'Later'), dur: 0.5, ease: ease.enter });
  const out1 = ch('out1');
  tl.tween(out1, 1, { at: voice.at(2) - 0.3, dur: 0.5, ease: ease.move });

  // line 2: severity and title
  const grow = ch('grow');
  tl.tween(grow, 1, { at: voice.at(2), dur: 1.0, ease: ease.move });
  const sevSlot = ch('sevSlot');
  tl.tween(sevSlot, 1, { at: voice.on(2, 'severity'), dur: 0.4, ease: ease.enter });
  const titleSlot = ch('titleSlot');
  tl.tween(titleSlot, 1, { at: voice.on(2, 'title'), dur: 0.4, ease: ease.enter });
  const crit = ch('crit');
  tl.tween(crit, 1, { at: voice.on(2, 'Critical'), dur: 0.45, ease: ease.pop });
  const note = ch('note');
  tl.tween(note, 1, { at: voice.on(2, 'Critical') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(note, 0, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.move });
  const title = ch('title');
  tl.tween(title, 1, { at: voice.on(2, 'checkout') - 0.1, dur: 0.4, ease: ease.enter });
  const title2 = ch('title2');
  tl.tween(title2, 1, { at: voice.on(2, 'when') - 0.1, dur: 0.4, ease: ease.enter });

  // line 3: the steps, anchored
  const steps = ch('steps');
  tl.set(steps, 0, 0);
  tl.tween(steps, 1, { at: voice.on(3, 'reproduction'), dur: 0.4, ease: ease.enter });
  tl.tween(steps, 2, { at: voice.on(3, 'steps'), dur: 0.4, ease: ease.enter });
  tl.tween(steps, 3, { at: voice.on(3, 'each numbered'), dur: 0.4, ease: ease.enter });
  tl.tween(steps, 4, { at: voice.on(3, 'step#2'), dur: 0.4, ease: ease.enter });
  const anchors = ch('anchors');
  tl.tween(anchors, 1, { at: voice.on(3, 'anchored'), dur: 1.4, ease: ease.linear });
  const evidence = ch('evidence');
  tl.tween(evidence, 1, { at: voice.on(3, 'point'), dur: 1.2, ease: ease.linear });

  // line 4: step three
  const heart = ch('heart');
  tl.tween(heart, 1, { at: voice.on(4, 'Step three'), dur: 1.0, ease: ease.move });
  const goes = ch('goes');
  tl.tween(goes, 1, { at: voice.on(4, 'payment'), dur: 0.9, ease: ease.move });
  const five = ch('five');
  tl.tween(five, 1, { at: voice.on(4, 'five'), dur: 0.5, ease: ease.pop });

  // line 5: the skeptic
  const skeptic = ch('skeptic');
  tl.tween(skeptic, 1, { at: voice.on(5, 'skeptic'), dur: 1.0, ease: ease.move });
  tl.tween(skeptic, 0, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.move });
  const compact = ch('compact');
  tl.tween(compact, 1, { at: voice.on(5, 'They open') - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(compact, 0, { at: voice.at(9), dur: 1.0, ease: ease.move });
  const viewer = ch('viewer');
  tl.tween(viewer, 1, { at: voice.on(5, 'open'), dur: 0.8, ease: ease.move });
  tl.tween(viewer, 0, { at: voice.at(6) + 0.1, dur: 0.7, ease: ease.move });
  const jump = ch('jump');
  tl.tween(jump, 1, { at: voice.on(5, 'jump'), dur: 0.6, ease: ease.move });
  const panes = ch('panes');
  tl.tween(panes, 1, { at: voice.on(5, 'request'), dur: 0.4, ease: ease.enter });
  tl.tween(panes, 2, { at: voice.on(5, 'response'), dur: 0.4, ease: ease.enter });
  tl.tween(panes, 3, { at: voice.on(5, 'console'), dur: 0.4, ease: ease.enter });

  // line 6: the payload
  const left = ch('left');
  tl.tween(left, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(left, 0, { at: voice.at(9), dur: 1.2, ease: ease.move });
  const payload = ch('payload');
  tl.tween(payload, 1, { at: voice.on(6, 'webhook'), dur: 0.8, ease: ease.move });
  tl.tween(payload, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  const fields = ch('fields');
  tl.tween(fields, 1, { at: voice.on(6, 'title'), dur: 0.4, ease: ease.enter });
  tl.tween(fields, 2, { at: voice.on(6, 'severity'), dur: 0.4, ease: ease.enter });
  tl.tween(fields, 3, { at: voice.on(6, 'reproduction'), dur: 0.4, ease: ease.enter });
  tl.tween(fields, 4, { at: voice.on(6, 'recording'), dur: 0.4, ease: ease.enter });
  tl.tween(fields, 5, { at: voice.on(6, 'callback'), dur: 0.4, ease: ease.enter });

  // line 7: already known?
  const column = ch('column');
  tl.tween(column, 1, { at: voice.at(7) + 0.4, dur: 1.0, ease: ease.linear });
  const known = ch('known');
  tl.tween(known, 1, { at: voice.on(7, 'is this'), dur: 0.5, ease: ease.enter });
  tl.tween(known, 0, { at: voice.at(8) + 0.3, dur: 0.4, ease: ease.move });
  const lens = ch('lens');
  tl.tween(lens, 1, { at: voice.on(7, 'matches'), dur: voice.end(7) + 0.3 - voice.on(7, 'matches'), ease: ease.linear });

  // line 8: the rules
  const dup = ch('dup');
  tl.tween(dup, 1, { at: voice.on(8, 'duplicate'), dur: 1.3, ease: ease.move });
  const rule = ch('rule');
  tl.set(rule, 1, voice.on(8, 'duplicate'));
  tl.set(rule, 2, voice.on(8, 'open') - 0.05);
  tl.set(rule, 3, voice.on(8, 'fixed') - 0.05);
  tl.set(rule, 4, voice.on(8, 'This report') - 0.05);
  const ruleFade = ch('ruleFade');
  tl.tween(ruleFade, 1, { at: voice.on(8, 'duplicate'), dur: 0.4, ease: ease.enter });
  const st = [ch('st0'), ch('st1'), ch('st2')];
  tl.tween(st[0], 1, { at: voice.on(8, 'open'), dur: 0.4, ease: ease.pop });
  tl.tween(st[1], 1, { at: voice.on(8, 'wontfix'), dur: 0.4, ease: ease.pop });
  tl.tween(st[2], 1, { at: voice.on(8, 'invalid'), dur: 0.4, ease: ease.pop });
  const fixedChip = ch('fixedChip');
  tl.tween(fixedChip, 1, { at: voice.on(8, 'fixed'), dur: 0.4, ease: ease.pop });
  const comeback = ch('comeback');
  tl.tween(comeback, 1, { at: voice.on(8, 'new'), dur: 0.6, ease: ease.move });
  const isNew = ch('isNew');
  tl.tween(isNew, 1, { at: voice.on(8, 'is new') - 0.1, dur: 0.45, ease: ease.enter });
  const out8 = ch('out8');
  tl.tween(out8, 1, { at: voice.at(9), dur: 0.6, ease: ease.move });

  // line 9: filed
  const open = ch('open');
  tl.tween(open, 1, { at: voice.on(9, 'filed'), dur: 0.45, ease: ease.pop });
  const critPulse = ch('critPulse');
  tl.tween(critPulse, 1, { at: voice.on(9, 'critical'), dur: 0.9, ease: ease.linear });
  const clip = ch('clip');
  tl.tween(clip, 1, { at: voice.on(9, 'recording'), dur: 0.6, ease: ease.move });
  const clipThread = ch('clipThread');
  tl.tween(clipThread, 1, { at: voice.on(9, 'attached') - 0.2, dur: 0.8, ease: ease.draw });
  const hand = ch('hand');
  tl.tween(hand, 1, { at: voice.on(9, 'Not a story'), dur: 1.0, ease: ease.move });
  const hold = ch('hold');
  tl.tween(hold, 1, { at: voice.on(9, 'holding'), dur: 0.9, ease: ease.move });

  return {
    tl, turn, tapeIn, bar1, bar2, noon, survive, out0, report, intended, invalid, doc, docLine, later, laterLabel, out1,
    grow, sevSlot, titleSlot, crit, note, title, title2, steps, anchors, evidence, heart, goes, five, skeptic, compact, viewer,
    jump, panes, left, payload, fields, column, known, lens, dup, rule, ruleFade, st, fixedChip, comeback, isNew, out8,
    open, critPulse, clip, clipThread, hand, hold,
  };
}
const scene = buildScene();

/** A tiny browser frame for a step's screenshot. */
function Thumb({ x, y, kind }: { x: number; y: number; kind: number }) {
  return (
    <g>
      <rect x={x} y={y} width={58} height={38} rx={5} fill="#0b1220" stroke={ACME} strokeWidth={1.8} />
      <rect x={x} y={y} width={58} height={9} rx={4} fill="#1e293b" />
      {kind === 0 && [0, 1, 2].map((i) => <rect key={i} x={x + 5 + i * 17} y={y + 14} width={14} height={18} rx={2} fill={ACME} opacity={0.6} />)}
      {kind === 1 && <rect x={x + 6} y={y + 16} width={46} height={10} rx={3} fill={ACME} opacity={0.6} />}
      {kind === 2 && <rect x={x + 6} y={y + 22} width={22} height={9} rx={4} fill={ACME} />}
      {kind === 3 && <path d={`M${x + 22},${y + 15} l14,16 M${x + 36},${y + 15} l-14,16`} stroke={RED} strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}

/** A person: the skeptic. */
function Person({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <circle cx={0} cy={-28} r={24} fill={CARD} />
      <path d="M-38,48 Q-38,6 0,6 Q38,6 38,48 Z" fill={CARD} />
      <circle cx={30} cy={-6} r={13} fill="none" stroke={AMBER} strokeWidth={4} />
      <line x1={39} y1={3} x2={52} y2={16} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const turn = g(scene.turn) * voice.duration;
  const grow = smooth(g(scene.grow));
  const left = smooth(g(scene.left));
  const compact = smooth(g(scene.compact));
  const heart = smooth(g(scene.heart));
  const stepsN = g(scene.steps);
  const out0 = 1 - g(scene.out0);
  const out1 = 1 - g(scene.out1);
  const out8 = 1 - g(scene.out8);
  const hold = smooth(g(scene.hold));

  // where the card is
  const bigX = BIG.x + hold * 30;
  const pos = { x: lerp(bigX, LEFT.x, left), y: lerp(BIG.y, LEFT.y, left), k: lerp(BIG.k, LEFT.k, left) };
  const cardH = lerp(H_FULL, H_COMPACT, Math.max(compact, left));
  const frame = {
    x: lerp(SMALL.x, pos.x, grow),
    y: lerp(SMALL.y, pos.y, grow),
    w: lerp(SMALL.w, 800 * pos.k, grow),
    h: lerp(SMALL.h, cardH * pos.k, grow),
  };
  const cardIn = grow > 0;
  const showSteps = 1 - Math.max(compact, left);

  const pulse = bump(g(scene.critPulse));

  // step three, grown
  const goes = smooth(g(scene.goes));
  const five = g(scene.five);

  // viewer rising from the tape
  const viewer = smooth(g(scene.viewer));
  const V = { x: 240, y: 256, w: 800, h: 168 };
  const vy = lerp(T.y, V.y, viewer);
  const vh = lerp(10, V.h, viewer);
  const panes = g(scene.panes);

  const lens = g(scene.lens);
  const lensY = lerp(colY(0) - 10, colY(3) + COL.h, lens);
  const rule = Math.round(g(scene.rule));
  const RULES = ['', 'duplicate: linked to the old bug', 'matches open · wontfix · invalid', 'a fixed bug that comes back: new bug', 'this one is new'];

  const glint = (turn * 0.14) % 1;

  return (
    <>
      <Backdrop id={ID} cx={640} cy={260} />

      {/* the tape */}
      <Tape id={`${ID}-tape`} x={T.x} y={T.y} w={T.w} h={T.h} ticks={TICKS} fill={1} opacity={g(scene.tapeIn)} glow={0.3 + 0.4 * g(scene.evidence) * bump(g(scene.evidence))} />
      <g opacity={g(scene.tapeIn)}>
        {NET_U.map((u) => (
          <rect key={u} x={uX(u) - 5} y={T.y + T.h / 2 - 4} width={10} height={8} rx={3} fill="#f5f3ff" />
        ))}
        <StatusChip x={uX(FAIL_U)} y={T.y + T.h / 2} code="500" size={20} />
        <rect x={uX(glint) - 20} y={T.y + 3} width={40} height={T.h - 6} rx={14} fill="#fff" opacity={0.08 * bump(glint)} />
      </g>
      <Playhead x={uX(lerp(0.2, FAIL_U, smooth(g(scene.jump))))} y1={T.y - 6} y2={T.y + T.h + 6} color={INK} opacity={g(scene.jump) > 0 ? viewer : 0} />

      {/* line 0: the cost of believing and of checking */}
      <g opacity={out0}>
        <Txt x={80} y={128} size={28} weight={600}>
          believe: cheap to start
        </Txt>
        <rect x={80} y={146} width={Math.max(0, 64 * g(scene.bar1))} height={30} rx={8} fill={AMBER} opacity={g(scene.bar1) > 0 ? 1 : 0} />
        <Txt x={80} y={246} size={28} weight={600} opacity={g(scene.bar2) > 0 ? 1 : 0}>
          check a bug report:
          <tspan fill={AMBER} opacity={g(scene.noon)}> an afternoon</tspan>
        </Txt>
        <rect x={80} y={264} width={Math.max(0, 560 * g(scene.bar2))} height={30} rx={8} fill={AMBER} opacity={g(scene.bar2) > 0 ? 1 : 0} />
      </g>

      {/* line 0-1: the bug card from the last chapter */}
      {(!cardIn || grow < 1) && (
        <g opacity={1 - grow}>
          <CardBody id={`${ID}-small`} x={SMALL.x} y={SMALL.y} w={SMALL.w} h={SMALL.h} rim={CARD} />
          <Chip x={SMALL.x + 90} y={SMALL.y + 46} label="critical" color={RED} filled size={24} />
          <Txt x={SMALL.x + 26} y={SMALL.y + 118} size={28} weight={700}>
            Checkout fails: 500 on payment
          </Txt>
          <Txt x={SMALL.x + 26} y={SMALL.y + 162} size={21} family={mono} color={TAPE} weight={600}>
            bug-001 · run-001 · rec b5f2a3c1…
          </Txt>
          <Txt x={SMALL.x + 26} y={SMALL.y + 210} size={28} color={AMBER} weight={800} opacity={g(scene.survive) * out0}>
            survive the checking
          </Txt>
        </g>
      )}

      {/* line 1: a report that describes intended behavior */}
      {g(scene.report) > 0 && out1 > 0 && (
        <g opacity={out1}>
          <g transform={`translate(${(1 - smooth(g(scene.report))) * -80},0)`} opacity={g(scene.report)}>
            <rect x={70} y={70} width={300} height={150} rx={16} fill="#161b2a" stroke={DIM} strokeWidth={2.5} />
            <Txt x={94} y={112} size={26} color={SOFT} weight={700}>
              a report
            </Txt>
            <rect x={94} y={136} width={220} height={14} rx={7} fill="#475569" />
            <rect x={94} y={166} width={160} height={14} rx={7} fill="#475569" />
          </g>
          <Txt x={70} y={262} size={26} color={SOFT} weight={600} opacity={g(scene.intended)}>
            intended behavior
          </Txt>
          <Stamp x={250} y={180} label="invalid" color={DIM} size={28} land={g(scene.invalid)} angle={-10} />
          {g(scene.doc) > 0 && (
            <g opacity={g(scene.doc)} transform={`translate(0,${(1 - smooth(g(scene.doc))) * 30})`}>
              <path d="M410,60 H630 L670,100 V320 H410 Z" fill="#e2e8f0" />
              <path d="M630,60 V100 H670" fill="#cbd5e1" />
              {[0, 1, 2].map((i) => (
                <rect key={i} x={434} y={96 + i * 26} width={[190, 160, 200][i]} height={10} rx={5} fill="#94a3b8" />
              ))}
              <rect x={426} y={178} width={232 * g(scene.docLine)} height={86} rx={8} fill={AMBER} opacity={0.25} />
              <text x={436} y={214} fontSize={24} fontWeight={700} fontFamily={ui} fill="#0f172a" opacity={g(scene.docLine)}>
                the app is meant
              </text>
              <text x={436} y={248} fontSize={24} fontWeight={700} fontFamily={ui} fill="#0f172a" opacity={g(scene.docLine)}>
                to do this
              </text>
            </g>
          )}
          <Txt x={410} y={360} size={26} color={INK} weight={700} opacity={g(scene.doc)}>
            design document
          </Txt>
          <Txt x={410} y={392} size={22} color={SOFT} weight={500} opacity={g(scene.doc)}>
            = how the app should behave
          </Txt>
          {g(scene.later) > 0 && g(scene.later) < 1 && (
            <rect x={80} y={lerp(T.y - 10, 360, smooth(g(scene.later)))} width={200} height={60} rx={12} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="8 6" opacity={0.8 * (1 - g(scene.later))} />
          )}
          <Txt x={70} y={312} size={26} color={SOFT} weight={600} opacity={g(scene.laterLabel)}>
            later runs stop
          </Txt>
          <Txt x={70} y={344} size={26} color={SOFT} weight={600} opacity={g(scene.laterLabel)}>
            reporting it
          </Txt>
        </g>
      )}

      {/* the finding card */}
      {cardIn && (
        <g>
          <CardBody id={`${ID}-card`} x={frame.x} y={frame.y} w={frame.w} h={frame.h} rim={CARD} glow={0.3 + 0.7 * hold} />
          <g transform={`translate(${frame.x},${frame.y}) scale(${frame.w / 800})`} opacity={clamp01(grow * 2 - 1)}>
            {/* severity */}
            {g(scene.sevSlot) > 0 && g(scene.crit) < 1 && (
              <g opacity={g(scene.sevSlot) * (1 - g(scene.crit))}>
                <rect x={30} y={28} width={170} height={48} rx={24} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 6" />
                <text x={115} y={60} fontSize={22} fontFamily={ui} fontWeight={600} fill={DIM} textAnchor="middle">
                  severity
                </text>
              </g>
            )}
            {g(scene.crit) > 0 && (
              <g transform={`translate(115,52) scale(${lerp(0.6, 1, g(scene.crit)) * (1 + 0.12 * pulse)})`} opacity={Math.min(1, g(scene.crit) * 2)}>
                {pulse > 0.01 && <rect x={-100} y={-38} width={200} height={76} rx={38} fill={RED} opacity={0.25 * pulse} />}
                <rect x={-85} y={-24} width={170} height={48} rx={24} fill={RED} />
                <text x={0} y={10} fontSize={30} fontWeight={800} fontFamily={ui} fill="#1a0b0b" textAnchor="middle">
                  critical
                </text>
              </g>
            )}
            <Txt x={222} y={62} size={24} color={SOFT} weight={500} opacity={g(scene.note) * (1 - left)}>
              = complete feature failure
            </Txt>
            {/* status, when filed */}
            {g(scene.open) > 0 && (
              <g transform={`translate(700,52) scale(${lerp(0.6, 1, g(scene.open))})`} opacity={Math.min(1, g(scene.open) * 2)}>
                <rect x={-66} y={-24} width={132} height={48} rx={24} fill="none" stroke={INK} strokeWidth={3} />
                <text x={0} y={10} fontSize={30} fontWeight={800} fontFamily={ui} fill={INK} textAnchor="middle">
                  open
                </text>
              </g>
            )}
            {/* title */}
            {g(scene.titleSlot) > 0 && g(scene.title) <= 0 && (
              <g opacity={g(scene.titleSlot)}>
                <rect x={30} y={104} width={620} height={44} rx={10} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 6" />
                <text x={48} y={134} fontSize={22} fontFamily={ui} fontWeight={600} fill={DIM}>
                  title
                </text>
              </g>
            )}
            <Txt x={30} y={136} size={34} weight={800} opacity={g(scene.title)}>
              {TITLE1}
            </Txt>
            <Txt x={30} y={178} size={34} weight={800} opacity={g(scene.title2) * (1 - left)}>
              {TITLE2}
            </Txt>
            {/* steps */}
            {STEPS.map((stp, i) => {
              const inU = clamp01(stepsN - i);
              if (inU <= 0) return null;
              const isHeart = i === 2;
              const op = inU * showSteps * (isHeart ? 1 : 1 - heart);
              if (op <= 0.002) return null;
              const y = isHeart ? lerp(STEP_Y(i), 248, heart) : STEP_Y(i);
              const size = isHeart ? lerp(26, 32, heart) : 26;
              return (
                <g key={i} opacity={op} transform={`translate(${(1 - smooth(inU)) * 40},0)`}>
                  <Thumb x={30} y={y - 28} kind={i} />
                  <Txt x={104} y={y} size={size} weight={600} color={INK}>
                    {stp.text}
                  </Txt>
                </g>
              );
            })}
            {heart > 0 && showSteps > 0 && (
              <g opacity={showSteps}>
                <Txt x={lerp(104, 60, goes)} y={lerp(248, 330, goes)} size={34} family={mono} weight={700} opacity={goes}>
                  POST /api/payment
                </Txt>
                <Txt x={460} y={330} size={34} weight={700} color={SOFT} opacity={five}>
                  →
                </Txt>
                <StatusChip x={560} y={318} code="500" size={40} scale={lerp(0.5, 1, five)} opacity={Math.min(1, five * 2)} glow={five} />
              </g>
            )}
          </g>
        </g>
      )}

      {/* line 3: each step anchored to its moment on the tape */}
      {cardIn && showSteps > 0 &&
        STEPS.map((stp, i) => {
          const a = clamp01(g(scene.anchors) * 1.6 - i * 0.2);
          if (a <= 0 || stepsN - i <= 0) return null;
          const op = showSteps * (i === 2 ? 1 - heart : 1 - heart);
          const sy = frame.y + STEP_Y(i) * (frame.w / 800) - 10;
          const sx = stp.side < 0 ? frame.x - 2 : frame.x + frame.w + 2;
          const ev = g(scene.evidence);
          return (
            <g key={i}>
              <Thread a={[sx, sy]} b={[uX(stp.u), T.y + 2]} grow={a} bend={stp.side * 0.25} opacity={op} width={3} />
              {a >= 1 && <circle cx={uX(stp.u)} cy={T.y + 4} r={6 + 10 * bump(clamp01(ev * 1.4 - i * 0.12))} fill={TAPE} opacity={op * (0.5 + 0.5 * bump(clamp01(ev * 1.4 - i * 0.12)))} />}
            </g>
          );
        })}

      {/* line 5: the skeptic and the viewer */}
      <Person x={lerp(1340, 1150, smooth(g(scene.skeptic)))} y={250} opacity={Math.min(1, g(scene.skeptic) * 2)} />
      <Txt x={lerp(1340, 1150, smooth(g(scene.skeptic)))} y={340} size={28} anchor="middle" color={AMBER} weight={700} opacity={g(scene.skeptic)}>
        skeptic
      </Txt>
      {viewer > 0 && (
        <g>
          <rect x={V.x} y={vy} width={V.w} height={vh} rx={16} fill="#0d1120" stroke={TAPE} strokeWidth={2.5} />
          <Txt x={V.x + 22} y={vy + 36} size={22} family={mono} color={TAPE} weight={600} opacity={clamp01(viewer * 2 - 1)}>
            recording b5f2a3c1… @ the anchored moment
          </Txt>
          {viewer > 0.95 &&
            ['the request', 'the response', 'the console'].map((name, i) => {
              const p = clamp01(panes - i);
              if (p <= 0) return null;
              const px = V.x + 20 + i * 258;
              return (
                <g key={name} opacity={p} transform={`translate(0,${(1 - smooth(p)) * 16})`}>
                  <rect x={px} y={V.y + 54} width={244} height={100} rx={10} fill="#151a2c" stroke={i === 0 ? SOFT : i === 1 ? RED : AMBER} strokeWidth={2} />
                  <Txt x={px + 16} y={V.y + 86} size={24} weight={700} color={INK}>
                    {name}
                  </Txt>
                  {i === 0 && (
                    <Txt x={px + 16} y={V.y + 130} size={22} family={mono} color={SOFT} weight={600}>
                      POST /api/payment
                    </Txt>
                  )}
                  {i === 1 && <StatusChip x={px + 56} y={V.y + 122} code="500" size={24} />}
                  {i === 2 && [0, 1].map((r) => <rect key={r} x={px + 16} y={V.y + 108 + r * 20} width={r ? 140 : 200} height={10} rx={5} fill={AMBER} opacity={0.7} />)}
                </g>
              );
            })}
        </g>
      )}

      {/* line 6: the webhook payload */}
      {g(scene.payload) > 0 && (
        <g opacity={Math.min(1, g(scene.payload) * 2)}>
          <rect x={PAYLOAD.x} y={PAYLOAD.y} width={PAYLOAD.w * smooth(g(scene.payload))} height={PAYLOAD.h} rx={18} fill="#0d1120" stroke={TAPE} strokeWidth={2.5} />
          <Txt x={PAYLOAD.x + 24} y={PAYLOAD.y + 44} size={26} color={TAPE} weight={700} opacity={clamp01(g(scene.payload) * 2 - 1)}>
            webhook = a message sent to your URL
          </Txt>
          {FIELDS.map(([k, v], i) => {
            const p = clamp01(g(scene.fields) - i);
            if (p <= 0) return null;
            const y = PAYLOAD.y + 104 + i * 52;
            return (
              <g key={k} opacity={p} transform={`translate(${(1 - smooth(p)) * 20},0)`}>
                <Txt x={PAYLOAD.x + 28} y={y} size={24} family={mono} color={SOFT} weight={600}>
                  {k}
                </Txt>
                <Txt x={PAYLOAD.x + PAYLOAD.w - 26} y={y} size={24} family={mono} anchor="end" color={k === 'severity' ? RED : INK} weight={700}>
                  {v}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* line 7-8: the project's other bugs */}
      {g(scene.column) > 0 && out8 > 0 && (
        <g opacity={out8}>
          <Txt x={COL.x + COL.w} y={COL.y - 16} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.column)}>
            made-up names
          </Txt>
          {OTHERS.map((name, i) => {
            const p = clamp01(g(scene.column) * 1.6 - i * 0.2);
            if (p <= 0) return null;
            const y = colY(i);
            const near = lens > 0 && lens < 1 ? bump(clamp01(1 - Math.abs(lensY - (y + COL.h / 2)) / 70)) : 0;
            const status = i < 3 ? clamp01(g(scene.st[i])) : clamp01(g(scene.fixedChip));
            const label = ['open', 'wontfix', 'invalid', 'fixed'][i];
            return (
              <g key={name} opacity={p} transform={`translate(${(1 - smooth(p)) * 60},0)`}>
                <rect x={COL.x} y={y} width={COL.w} height={COL.h} rx={14} fill="#151a2b" stroke={mix('#64748b', INK, near)} strokeWidth={2 + near * 2} />
                <Txt x={COL.x + 18} y={y + 32} size={22} color={INK} weight={600}>
                  {name}
                </Txt>
                {status > 0 && <Chip x={COL.x + COL.w - 70} y={y + 56} label={label} size={20} color={i === 3 ? GREEN : SOFT} opacity={status} scale={lerp(0.6, 1, status)} />}
                {i === 1 && g(scene.dup) > 0.75 && rule <= 1 && (
                  <Txt x={COL.x + 18} y={y + 64} size={20} color={AMBER} weight={700} opacity={clamp01((g(scene.dup) - 0.75) * 4)}>
                    seen again
                  </Txt>
                )}
              </g>
            );
          })}
          {/* the magnifier */}
          {lens > 0 && lens < 1 && (
            <g transform={`translate(${COL.x - 34},${lensY})`}>
              <circle cx={0} cy={0} r={22} fill="none" stroke={AMBER} strokeWidth={5} />
              <line x1={-16} y1={16} x2={-32} y2={32} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          {/* a duplicate melting into the bug it repeats */}
          {g(scene.dup) > 0 && g(scene.dup) < 1 && (
            <rect
              x={lerp(LEFT.x + 100, COL.x + 20, smooth(g(scene.dup)))}
              y={lerp(300, colY(1) + 8, smooth(g(scene.dup)))}
              width={lerp(300, COL.w - 40, smooth(g(scene.dup)))}
              height={lerp(80, COL.h - 16, smooth(g(scene.dup)))}
              rx={12}
              fill="none"
              stroke={SOFT}
              strokeWidth={2.5}
              strokeDasharray="9 6"
              opacity={1 - smooth(g(scene.dup))}
            />
          )}
          {/* a fixed bug that came back: a new card */}
          {g(scene.comeback) > 0 && (
            <g opacity={g(scene.comeback)} transform={`translate(${(1 - smooth(g(scene.comeback))) * 120},0)`}>
              <rect x={COL.x - 300} y={colY(3)} width={280} height={COL.h} rx={14} fill="#151a2b" stroke={INK} strokeWidth={2.5} />
              <Txt x={COL.x - 282} y={colY(3) + 48} size={24} weight={700}>
                new bug
              </Txt>
            </g>
          )}
          <Txt x={LEFT.x} y={330} size={32} weight={700} opacity={g(scene.known)}>
            is it already known?
          </Txt>
          {rule > 0 && (
            <Txt x={LEFT.x} y={rule === 3 ? 300 : 330} size={28} weight={700} color={rule === 4 ? GREEN : INK} opacity={g(scene.ruleFade)}>
              {RULES[rule]}
            </Txt>
          )}
        </g>
      )}
      {cardIn && (
        <Stamp x={LEFT.x + 470} y={LEFT.y + 40} label="new" color={GREEN} size={26} land={g(scene.isNew)} opacity={out8} angle={-8} />
      )}

      {/* line 9: filed, with the recording attached */}
      {g(scene.clip) > 0 && (
        <g opacity={Math.min(1, g(scene.clip) * 2)} transform={`translate(0,${(1 - smooth(g(scene.clip))) * 30})`}>
          <rect x={bigX + 24} y={BIG.y + H_FULL - 22} width={430} height={44} rx={22} fill={TAPE} />
          <text x={bigX + 239} y={BIG.y + H_FULL + 8} fontSize={22} fontWeight={700} fontFamily={mono} fill="#140f2a" textAnchor="middle">
            recording b5f2a3c1… attached
          </text>
        </g>
      )}
      {g(scene.clipThread) > 0 && (
        <g opacity={g(scene.clipThread)}>
          <line x1={bigX + 239} y1={BIG.y + H_FULL + 22} x2={bigX + 239} y2={T.y + 4} stroke={TAPE} strokeWidth={5} strokeLinecap="round" />
          <rect x={T.x - 8} y={T.y - 8} width={T.w + 16} height={T.h + 16} rx={(T.h + 16) / 2} fill="none" stroke={TAPE} strokeWidth={3} opacity={0.8 * bump(g(scene.clipThread))} />
        </g>
      )}
      <Person x={lerp(1340, 1170, smooth(g(scene.hand)))} y={230} opacity={Math.min(1, g(scene.hand) * 2)} />
      <Txt x={lerp(1340, 1170, smooth(g(scene.hand)))} y={320} size={28} anchor="middle" color={AMBER} weight={700} opacity={g(scene.hand)}>
        skeptic
      </Txt>
    </>
  );
}
export const vizScene = () => scene;
