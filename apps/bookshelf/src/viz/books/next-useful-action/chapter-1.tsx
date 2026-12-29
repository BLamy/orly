// The Next Useful Action, chapter 1: the work ribbon of one small task fills with pauses and actions, its middle pause
// bulges open to hold two routes, the page shows a suggestion and then a checked action, and the ribbon returns under
// a brace with two amber boxes for what is still to be proven.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BraceOver,
  DIM,
  ExampleTag,
  FocusRing,
  GOOD,
  Glow,
  Halo,
  HatchDefs,
  INK,
  Keycap,
  NotYet,
  PAGE_H,
  PAGE_W,
  PAUSE,
  ProfilePage,
  RIBBON_UNITS,
  Ribbon,
  SEGS,
  SEG_AT,
  SKY,
  SOFT,
  TILES,
  Tick,
  Tile,
  Txt,
  VIOLET,
  clamp01,
  ctrlAt,
  ctrlRect,
  lerp,
  mono,
  ribbonRects,
  span,
  ui,
  win,
} from './cast';
import type { Place, Seg } from './cast';

const voice = voiceTrack(recording);
const UID = 'next-useful-action-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tThink = voice.on(0, 'Think');
const tDisplay = voice.on(0, 'display');
const tAttn = voice.on(0, 'attention');
const tFind1 = voice.on(1, 'Find');
const tMenu = voice.on(1, 'menu');
const tFind2 = voice.on(1, 'Find#2');
const tField = voice.on(1, 'field');
const tMake = voice.on(1, 'Make');
const tFind3 = voice.on(1, 'Find#3');
const tSave = voice.on(1, 'save');
const tPauses = voice.on(1, 'pauses');
const tHalf = voice.on(1, 'about');
const tAssist = voice.on(2, 'browser assistant');
const tUnderstand = voice.on(2, 'understanding');
const tChoose = voice.on(2, 'choosing');
const tHow = voice.on(2, 'how');
const tReliably = voice.on(2, 'reliably');
const tL3 = voice.at(3);
const tApproach = voice.on(3, 'one possible');
const tLM = voice.on(3, 'language');
const tExec = voice.on(3, 'executor');
const tWaits = voice.on(3, 'waits');
const tL4 = voice.at(4);
const tAnother = voice.on(4, 'another');
const tRecognize = voice.on(4, 'recognize');
const tSelect = voice.on(4, 'select');
const tL5 = voice.at(5);
const tSubtle = voice.on(5, 'subtle');
const tPressing = voice.on(5, 'Pressing');
const tTab = voice.on(5, 'Tab');
const tMove = voice.on(5, 'move');
const tL6 = voice.at(6);
const tAgent = voice.on(6, 'authorized');
const tDecision = voice.on(6, 'same kind');
const tChecked = voice.on(6, 'checked');
const tFresh = voice.on(6, 'fresh');
const tL7 = voice.at(7);
const tProposed = voice.on(7, 'proposed');
const tPeople = voice.on(7, 'people');
const tMistakes = voice.on(7, 'mistakes');

// ── geometry ───────────────────────────────────────────────────────────────
const RIB = { x: 90, y: 362, w: 1100, h: 96 };
const RIB_END = { x: 90, y: 252, w: 1100, h: 96 };
const U = RIB.w / RIBBON_UNITS;
const P_START: Place = { x: 360, y: 136, s: 1.4 };
const P0: Place = { x: 90, y: 46, s: 1.1 };
const P1: Place = { x: 712, y: 190, s: 1 };
const P2: Place = { x: 300, y: 68, s: 1.7 };
const P3: Place = { x: 80, y: 120, s: 1.4 };
const PAUSES = SEGS.map((s, i) => (s.kind === 'pause' ? i : -1)).filter((i) => i >= 0);
const pauseMid = (i: number) => RIB.x + (SEG_AT[i] + SEGS[i].w / 2) * U;

// the middle pause, opened: it fills the stage while the other segments squeeze to slivers at the ends
const OPEN: Seg = { x: 150, y: 128, w: 980, h: 364 };
const OPEN_RECTS: Seg[] = (() => {
  const mid = OPEN.y + OPEN.h / 2;
  const left = [0, 1];
  const right = [3, 4, 5, 6];
  const out: Seg[] = SEGS.map(() => ({ x: 0, y: mid - RIB.h / 2, w: 0, h: RIB.h }));
  const lw = left.reduce((a, i) => a + SEGS[i].w, 0);
  let x = RIB.x;
  for (const i of left) {
    out[i] = { x, y: mid - RIB.h / 2, w: (SEGS[i].w / lw) * (OPEN.x - RIB.x), h: RIB.h };
    x += out[i].w;
  }
  out[2] = OPEN;
  const rw = right.reduce((a, i) => a + SEGS[i].w, 0);
  x = OPEN.x + OPEN.w;
  for (const i of right) {
    out[i] = { x, y: mid - RIB.h / 2, w: (SEGS[i].w / rw) * (RIB.x + RIB.w - OPEN.x - OPEN.w), h: RIB.h };
    x += out[i].w;
  }
  return out;
})();

// when each segment grows, and for how long
const GROW: [number, number][] = [
  [tFind1, 0.9],
  [tMenu, 0.5],
  [tFind2, 0.65],
  [tField, 0.5],
  [tMake, 0.6],
  [tFind3, 0.4],
  [tSave, 0.5],
];

// inside the opened pause
const ROW_A = 246;
const ORB_A = { x: 200, y: ROW_A };
const HAND = { x: 636, y: ROW_A - 4 };
const TYPED_PIECES = ['click', ' the', ' Display', ' name', ' box'];
const TILE_W = 62;
const TILE_Y = 386;
const tileX = (i: number) => 190 + i * 80;
/** where each control's letter sits on the page, in page units at scale 1 */
const BADGE: Record<string, [number, number]> = { menu: [234, 37], name: [352, 97], email: [352, 155], signout: [262, 213] };

// the attention spark: it leaves the task chip, then rests on controls (in page units) and searches in between
const CHIP_START = { x: 640, y: 82 };
const CHIP_END = { x: 920, y: 108 };
const SPARK_KEYS: [number, number, number][] = [
  [tAttn + 1.5, 200, 140],
  [tFind1, 200, 140],
  [tMenu, 318, 37],
  [tFind2, 318, 37],
  [tField, 300, 97],
  [tFind3, 300, 97],
  [tSave, 75, 213],
];
const SEARCH: [number, number][] = [
  [tAttn, tAttn + 1.5],
  [tFind1, tMenu],
  [tFind2, tField],
  [tFind3, tSave],
];

const lerpPlace = (a: Place, b: Place, u: number): Place => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });
/** where the page is at time T */
function placeAt(T: number): Place {
  let p = lerpPlace(P_START, P0, win(T, tFind1 - 0.1, 0.9, ease.move));
  p = lerpPlace(p, P1, win(T, tL3, 1.4, ease.move));
  p = lerpPlace(p, P2, win(T, tL5, 1.3, ease.move));
  p = lerpPlace(p, P3, win(T, tL6, 1.2, ease.move));
  return p;
}
const chipAt = (T: number) => {
  const u = win(T, tFind1 - 0.1, 0.9, ease.move);
  return { x: lerp(CHIP_START.x, CHIP_END.x, u), y: lerp(CHIP_START.y, CHIP_END.y, u) };
};

function sparkAt(T: number): [number, number] {
  const p = placeAt(T);
  let lx = SPARK_KEYS[0][1];
  let ly = SPARK_KEYS[0][2];
  for (let i = 0; i < SPARK_KEYS.length - 1; i++) {
    const [a, ax, ay] = SPARK_KEYS[i];
    const [b, bx, by] = SPARK_KEYS[i + 1];
    if (T >= a) {
      const u = ease.move(clamp01((T - a) / Math.max(0.01, b - a)));
      lx = lerp(ax, bx, u);
      ly = lerp(ay, by, u);
    }
  }
  let x = p.x + lx * p.s;
  let y = p.y + ly * p.s;
  // the first leg: from the task chip onto the page
  const first = ease.move(clamp01((T - tAttn) / 1.5));
  const c = chipAt(T);
  x = lerp(c.x - 200, x, first);
  y = lerp(c.y + 34, y, first);
  for (const [a, b] of SEARCH) {
    if (T > a && T < b) {
      const u = (T - a) / (b - a);
      const env = Math.sin(Math.PI * u);
      x += env * (38 * Math.sin(T * 7.3) + 16 * Math.sin(T * 13.1));
      y += env * (26 * Math.cos(T * 5.9) + 10 * Math.sin(T * 11.7));
    }
  }
  return [x, y];
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

const lerpSeg = (a: Seg, b: Seg, u: number): Seg => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

/** a pointer arrow, tip at x, y */
function Pointer({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  return (
    <path
      d={`M ${x} ${y} l 0 ${34 * s} l ${9 * s} ${-8 * s} l ${7 * s} ${15 * s} l ${7 * s} ${-3 * s} l ${-7 * s} ${-15 * s} l ${12 * s} ${-1 * s} Z`}
      fill={INK}
      stroke="#0a0e1a"
      strokeWidth={2}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const hatch = T * 9;
  const shimmer = (T / 5.5) % 1;

  // ── the page ──
  const toP1 = win(T, tL3, 1.4, ease.move);
  const base = placeAt(T);
  const place = { ...base, y: base.y + Math.sin(T * 0.9) * 2.5 * (1 - toP1) };
  const pageOp = span(T, tThink, tL7, 0.5, 0.5);
  // the edit made in line 1, then rewound; the agent's edit in line 6
  const typed1 = Math.floor(clamp01((T - tMake - 0.1) / 0.7) * 5);
  const rewind = Math.ceil((1 - clamp01((T - (voice.end(1) + 0.3)) / 0.5)) * 5);
  const typed6 = Math.floor(clamp01((T - (tChecked + 1.3)) / 0.7) * 5);
  const typed = 'Brett'.slice(0, T < tL5 ? Math.min(typed1, rewind) : typed6);
  const saveOn = T < tL5 ? win(T, tMake + 0.85, 0.3) * (1 - win(T, voice.end(1) + 0.7, 0.3)) : 0;
  const glow = {
    menu: span(T, tMenu, tMenu + 0.8, 0.2, 0.5),
    name: span(T, tField, tFind3, 0.2, 0.4) + span(T, tExec + 0.55, tExec + 1.3, 0.15, 0.4) + span(T, tChecked + 1.1, tFresh, 0.2, 0.4),
    save: span(T, tSave, tSave + 0.9, 0.15, 0.5),
  };
  const scan = T >= tFresh && T <= tFresh + 1.1 ? (T - tFresh) / 1.1 : -1;
  const shot = T >= tFresh + 0.9 ? 'snapshot 2' : 'snapshot 1';
  const shotOn = T > tAgent && T < tL7 + 0.3;

  // ── the ribbon ──
  const openU = win(T, tL3, 1.4, ease.move);
  const grow = GROW.map(([a, d]) => win(T, a, d, ease.move));
  const closed = ribbonRects(RIB.x, RIB.y, RIB.w, RIB.h, grow);
  const back = win(T, tL7 + 0.25, 0.9, ease.move);
  const rects =
    T < tL7
      ? closed.map((r, i) => (openU > 0 ? lerpSeg(r, OPEN_RECTS[i], openU) : r))
      : ribbonRects(RIB_END.x, RIB_END.y + (1 - back) * 30, RIB_END.w, RIB_END.h, SEGS.map(() => 1));
  const ribOp = T < tL7 ? 1 - win(T, tL5, 0.5, ease.move) : back;
  const pauseLit = span(T, tPauses, tL3, 0.5, 0.6);
  const lit = SEGS.map((sg) => (sg.kind === 'pause' ? pauseLit : 0));
  const labelsOp = T < tL7 ? 1 - win(T, tL3, 0.4) : 0;
  const madeUpOp = T < tL7 ? span(T, tFind1, tL3, 0.5, 0.4) : back;
  const innerOp = win(T, tL3 + 0.5, 0.9) * (1 - win(T, tL5, 0.5));

  // ── the gathered pauses, and "about half" ──
  const gatherOp = span(T, tPauses, tAssist + 0.3, 0.3, 0.45);
  const halfOp = span(T, tHalf - 0.1, tAssist + 0.3, 0.5, 0.45);

  // ── the attention spark ──
  const sparkOp = span(T, tAttn, tHalf, 0.3, 0.5);
  const [sx, sy] = sparkAt(T);
  const pageRight = place.x + PAGE_W * place.s;
  const onPage = clamp01((pageRight + 30 - sx) / 40) * win(T, tAttn + 1.2, 0.4);

  // ── the task chip and the assistant (line 2) ──
  const asOp = span(T, tAssist - 0.1, tL3, 0.6, 0.5);
  const asDrop = (1 - win(T, tAssist - 0.1, 0.7, ease.enter)) * -40;
  const ORB = { x: 740, y: 250 + asDrop };
  const absorb = win(T, tUnderstand, 0.8, ease.move);
  const chipOp = span(T, tThink, tUnderstand + 0.55, 0.5, 0.25);
  const exampleOp = span(T, tDisplay, tL3, 0.6, 0.4);
  const chip = chipAt(T);
  const qOp1 = span(T, tHow - 0.05, tL3, 0.5, 0.5);
  const qOp2 = span(T, tReliably - 0.15, tL3, 0.5, 0.5);

  // ── route A (line 3) ──
  const titleA = win(T, tApproach, 0.5);
  const lmOn = win(T, tLM - 0.05, 0.4);
  const pieces = TYPED_PIECES.filter((_, i) => T >= tLM + 0.35 + i * 0.42).join('');
  const typedOp = 1 - win(T, tL4, 0.5);
  const execOn = win(T, tExec - 0.05, 0.4);
  const clickU = T >= tExec + 0.35 && T < tExec + 1.35 ? T - tExec - 0.35 : -1;
  const waitFill = clamp01((T - tWaits) / 2.4);
  const waitOp = span(T, tWaits - 0.05, tL4 + 0.4, 0.4, 0.5);
  const [nfx, nfy] = ctrlAt('name', P1, 0.18);

  // ── route B (line 4) ──
  const titleB = win(T, tAnother - 0.1, 0.5);
  const tilesIn = (i: number) => win(T, tAnother + 0.3 + i * 0.12, 0.5, ease.pop);
  const pulseB = span(T, tRecognize, tRecognize + 1.1, 0.25, 0.6);
  const badge = (i: number) => win(T, tSelect + i * 0.3, 0.45, ease.pop);

  // ── person mode (line 5) ──
  const personOp = span(T, tL5 + 0.6, tL6, 0.6, 0.45);
  const haloIn = win(T, tSubtle - 0.1, 0.5);
  const haloGo = win(T, tSubtle + 0.4, 1.1, ease.move);
  const ringGo = win(T, tMove, 0.8, ease.move);
  const menuR = ctrlRect('menu', place);
  const nameR = ctrlRect('name', place);
  const haloR = menuR.map((v, i) => lerp(v, nameR[i], haloGo));
  const ringR = menuR.map((v, i) => lerp(v, nameR[i], ringGo));
  const keyOp = span(T, tPressing - 0.15, tL6, 0.4, 0.45);
  const keyDown = span(T, tTab, tTab + 0.35, 0.1, 0.2);
  const movedOp = span(T, tMove + 0.7, tL6, 0.5, 0.45);

  // ── agent mode (line 6) ──
  const agentOp = span(T, tAgent - 0.1, tL7, 0.6, 0.5);
  const chosen = win(T, tDecision, 0.6);
  const TILE6 = { x: 905, y: 236, w: 150, h: 112 };
  const ring6 = win(T, tChecked - 0.05, 0.4);
  const checks = [0, 1, 2].map((i) => win(T, tChecked + 0.05 + i * 0.22, 0.4));
  const fly = win(T, tChecked + 0.75, 0.6, ease.move);
  const [fx, fy] = ctrlAt('name', P3, 0.2);
  const t6x = lerp(TILE6.x, fx - TILE6.w / 2, fly);
  const t6y = lerp(TILE6.y, fy - TILE6.h / 2, fly);
  const t6s = lerp(1, 0.35, fly);
  const t6op = 1 - win(T, tChecked + 1.2, 0.25);
  const lookOp = span(T, tFresh - 0.1, tL7, 0.5, 0.45);

  // ── the close (line 7) ──
  const braceU = win(T, tProposed - 0.1, 1.0, ease.draw);
  const braceOp = win(T, tProposed - 0.1, 0.4);
  const box1 = win(T, tPeople - 0.1, 0.6);
  const box2 = win(T, tMistakes - 0.1, 0.6);

  return (
    <g>
      <HatchDefs uid={UID} phase={hatch} color={PAUSE} />

      {/* the work ribbon */}
      <Ribbon uid={UID} rects={rects} lit={lit} labels={labelsOp} shimmer={openU > 0.05 && T < tL7 ? -1 : shimmer} opacity={ribOp} labelSize={24} />
      {innerOp > 0.01 ? (
        <rect x={OPEN.x + 14} y={OPEN.y + 14} width={OPEN.w - 28} height={OPEN.h - 28} rx={14} fill="#0b111c" opacity={0.93 * innerOp} />
      ) : null}
      <ExampleTag x={RIB.x + RIB.w} y={RIB.y + RIB.h + 36} anchor="end" opacity={T < tL7 ? madeUpOp : 0}>
        made-up widths, not measured
      </ExampleTag>
      <ExampleTag x={RIB_END.x + RIB_END.w} y={RIB_END.y + RIB_END.h + 30} anchor="end" opacity={T >= tL7 ? back : 0}>
        made-up widths
      </ExampleTag>

      {/* the three pauses, gathered end to end under the ribbon */}
      {gatherOp > 0.01 ? (
        <g opacity={gatherOp}>
          {PAUSES.map((pi, k) => {
            const u = win(T, tPauses + k * 0.25, 0.95, ease.move);
            const x = lerp(RIB.x + SEG_AT[pi] * U, RIB.x + k * 1.4 * U, u);
            const y = lerp(RIB.y, RIB.y + RIB.h + 14, u);
            const h = lerp(RIB.h, 28, u);
            return <rect key={pi} x={x + 1.5} y={y} width={1.4 * U - 3} height={h} rx={6} fill={`url(#${UID}-hatch)`} stroke="#cbd5e1" strokeOpacity={0.6} strokeWidth={1.5} />;
          })}
        </g>
      ) : null}
      {halfOp > 0.01 ? (
        <g opacity={halfOp}>
          <line x1={640} x2={640} y1={RIB.y - 8} y2={RIB.y + RIB.h + 50} stroke={INK} strokeWidth={2.5} strokeDasharray="6 6" />
          <Txt x={640} y={RIB.y - 16} size={30} weight={700}>
            about half
          </Txt>
          <Txt x={RIB.x + RIB.w} y={RIB.y - 16} size={26} anchor="end" weight={600} color={SOFT}>
            3 pauses × 1.4 = 4.2 of 8.2 units
          </Txt>
        </g>
      ) : null}

      {/* route A, inside the opened pause */}
      {innerOp > 0.01 ? (
        <g opacity={innerOp}>
          <Txt x={172} y={178} size={24} anchor="start" weight={700} color={SOFT} opacity={titleA}>
            ROUTE A · one approach today
          </Txt>
          <g opacity={titleA}>
            <Glow x={ORB_A.x} y={ORB_A.y} r={54 * (0.6 + 0.4 * lmOn) + 4 * Math.sin(T * 3)} color={VIOLET} opacity={0.4 + 0.6 * lmOn} />
            <circle cx={ORB_A.x} cy={ORB_A.y} r={20} fill="#2e1f5e" stroke={VIOLET} strokeWidth={3} />
            <circle cx={ORB_A.x - 6} cy={ORB_A.y - 6} r={6} fill="#ede9fe" opacity={0.7} />
          </g>
          <Txt x={236} y={ROW_A - 8} size={24} anchor="start" weight={700} color="#ddd6fe" opacity={titleA * (0.45 + 0.55 * lmOn)}>
            language model
          </Txt>
          {pieces ? (
            <Txt x={236} y={ROW_A + 28} size={22} anchor="start" font={mono} color="#a5b4c8" weight={500} opacity={typedOp}>
              {pieces}
            </Txt>
          ) : null}
          <ExampleTag x={236} y={ROW_A + 62} opacity={win(T, tLM + 0.35, 0.4) * typedOp} size={20}>
            an example, not real output
          </ExampleTag>
          <g opacity={titleA * (0.45 + 0.55 * execOn)}>
            <Pointer x={HAND.x} y={HAND.y - 24} s={1.1} />
            <Txt x={HAND.x + 6} y={HAND.y + 50} size={24} weight={700}>
              executor
            </Txt>
          </g>
          {clickU >= 0 ? (
            <g>
              <line x1={HAND.x + 22} y1={HAND.y - 8} x2={lerp(HAND.x + 22, nfx, Math.min(1, clickU * 3))} y2={lerp(HAND.y - 8, nfy, Math.min(1, clickU * 3))} stroke={SKY} strokeWidth={2.5} strokeDasharray="5 6" opacity={1 - clickU} />
              {clickU > 0.3 ? <circle cx={nfx} cy={nfy} r={6 + 30 * (clickU - 0.3)} fill="none" stroke={SKY} strokeWidth={3} opacity={1 - clickU} /> : null}
            </g>
          ) : null}
          {waitOp > 0.01 ? (
            <g opacity={waitOp}>
              <rect x={P1.x + 2} y={P1.y + 2} width={(PAGE_W - 4) * waitFill} height={PAGE_H - 4} rx={16} fill={`url(#${UID}-hatch)`} opacity={0.45} />
              <Txt x={P1.x + PAGE_W / 2} y={P1.y - 14} size={24} weight={700} color={SOFT}>
                waiting for the page
              </Txt>
            </g>
          ) : null}

          {/* route B */}
          <rect x={530} y={325} width={132} height={34} rx={17} fill="none" stroke={AMBER} strokeWidth={2} opacity={titleB} />
          <Txt x={172} y={350} size={24} anchor="start" weight={700} color={SOFT} opacity={titleB}>
            ROUTE B · our product vision
            <tspan x={548} dy={-1} fontSize={20} fill={AMBER}>
              PROPOSED
            </tspan>
          </Txt>
          {TILES.map((t, i) => {
            const u = tilesIn(i);
            if (u <= 0.01) return null;
            const x = tileX(i);
            const g = Math.max(i === 1 ? pulseB : 0, span(T, tSelect + i * 0.3, tSelect + i * 0.3 + 0.6, 0.15, 0.4) * 0.7);
            const cx = x + TILE_W / 2;
            const cy = TILE_Y + TILE_W / 2;
            return (
              <g key={t.code} transform={`translate(${cx} ${cy}) scale(${u * (1 + 0.14 * g)}) translate(${-cx} ${-cy})`}>
                <Tile x={x} y={TILE_Y} w={TILE_W} h={TILE_W} code={t.code} codeSize={30} glow={g} chosen={g} />
              </g>
            );
          })}
        </g>
      ) : null}

      {/* the page */}
      <ProfilePage uid={UID} p={place} opacity={pageOp} typed={typed} caret={T > tL6 ? span(T, tChecked + 1.25, tFresh, 0.1, 0.3) : 0} saveOn={saveOn} glow={glow} scan={scan} stamp={shotOn ? shot : undefined} />
      {/* route B's letters, on the controls they stand for (Save is disabled: no letter) */}
      {innerOp > 0.01
        ? TILES.map((t, i) => {
            const u = badge(i);
            if (u <= 0.01) return null;
            const [bx, by] = [P1.x + BADGE[t.ctrl][0], P1.y + BADGE[t.ctrl][1]];
            return (
              <g key={`badge${i}`} opacity={innerOp * Math.min(1, u)} transform={`translate(${bx} ${by}) scale(${u})`}>
                <circle r={17} fill="#0c2a40" stroke={SKY} strokeWidth={2.5} />
                <text y={7.5} fontSize={21} fontWeight={800} textAnchor="middle" fill={INK} fontFamily={ui}>
                  {t.code}
                </text>
              </g>
            );
          })
        : null}
      <ExampleTag x={pageRight + 18} y={place.y + PAGE_H * place.s * (T < tFind1 ? 0.96 : 0.6)} opacity={exampleOp}>
        an example page and task
      </ExampleTag>
      <ExampleTag x={P1.x + PAGE_W / 2} y={P1.y + PAGE_H + 32} anchor="middle" opacity={win(T, tL3 + 1.2, 0.5) * (1 - win(T, tL5, 0.4))}>
        an example page
      </ExampleTag>
      <ExampleTag x={P2.x - 24} y={P2.y + PAGE_H * P2.s - 10} anchor="end" opacity={span(T, tL5 + 1.0, tL6, 0.5, 0.4)}>
        an example page
      </ExampleTag>
      <ExampleTag x={P3.x + PAGE_W * P3.s + 18} y={P3.y + PAGE_H * P3.s - 6} opacity={span(T, tL6 + 1.0, tL7, 0.5, 0.4)}>
        an example page
      </ExampleTag>

      {/* the task chip */}
      {chipOp > 0.01 ? (
        <g opacity={chipOp} transform={`translate(${lerp(chip.x, ORB.x, absorb)} ${lerp(chip.y, ORB.y, absorb)}) scale(${1 - absorb * 0.92})`}>
          <rect x={-240} y={-32} width={480} height={64} rx={32} fill="#122033" stroke="#94a3b8" strokeWidth={2} />
          <text x={0} y={9} fontSize={26} textAnchor="middle" fill={INK} fontWeight={600} fontFamily={ui}>
            <tspan fill={DIM}>Task: </tspan>change display name to Brett
          </text>
        </g>
      ) : null}

      {/* the attention spark */}
      {sparkOp > 0.01 ? (
        <g opacity={sparkOp}>
          {Array.from({ length: 22 }, (_, k) => {
            const tt = T - (k + 1) * 0.06;
            if (tt < tAttn) return null;
            const [px, py] = sparkAt(tt);
            return <circle key={k} cx={px} cy={py} r={3.2 - k * 0.1} fill="#ffffff" opacity={0.6 * (1 - k / 22)} />;
          })}
          <Glow x={sx} y={sy} r={34} color="#ffffff" />
          <circle cx={sx} cy={sy} r={9} fill="#ffffff" />
          {onPage > 0.01 ? (
            <line x1={sx + 12} y1={sy} x2={pageRight + 12} y2={sy} stroke="#ffffff" strokeWidth={1.5} strokeDasharray="2 5" opacity={0.6 * onPage} />
          ) : null}
          <Txt x={lerp(sx + 20, pageRight + 18, onPage)} y={lerp(sy - 22, sy + 8, onPage)} size={24} anchor="start" weight={700}>
            attention
          </Txt>
        </g>
      ) : null}

      {/* the browser assistant */}
      {asOp > 0.01 ? (
        <g opacity={asOp}>
          {PAUSES.map((pi, k) => {
            const u = win(T, tChoose + k * 0.22, 0.9, ease.draw);
            if (u <= 0.01) return null;
            const x1 = pauseMid(pi);
            const y1 = RIB.y - 10;
            const lane = 336;
            const dir = x1 < ORB.x ? -1 : 1;
            const d = `M ${ORB.x} ${ORB.y + 30} L ${ORB.x} ${lane - 16} Q ${ORB.x} ${lane} ${ORB.x + dir * 16} ${lane} L ${x1 - dir * 16} ${lane} Q ${x1} ${lane} ${x1} ${lane + 12} L ${x1} ${y1}`;
            return (
              <g key={pi}>
                <path d={d} fill="none" stroke={VIOLET} strokeWidth={2.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} />
                {u > 0.95 ? <rect x={x1 - 8} y={y1 - 8} width={16} height={16} fill={VIOLET} transform={`rotate(45 ${x1} ${y1})`} /> : null}
              </g>
            );
          })}
          <Glow x={ORB.x} y={ORB.y} r={70 + 6 * Math.sin(T * 2.2)} color={VIOLET} />
          <circle cx={ORB.x} cy={ORB.y} r={28} fill="#2e1f5e" stroke={VIOLET} strokeWidth={3} />
          <circle cx={ORB.x - 8} cy={ORB.y - 9} r={8} fill="#ede9fe" opacity={0.75} />
          <Txt x={ORB.x + 46} y={ORB.y + 11} size={32} anchor="start" weight={700} color="#ddd6fe">
            browser assistant
          </Txt>
        </g>
      ) : null}
      {qOp1 > 0.01 ? (
        <Txt x={640} y={96} size={46} anchor="start" weight={700} opacity={qOp1}>
          how <tspan fill={AMBER}>quickly</tspan>?
        </Txt>
      ) : null}
      {qOp2 > 0.01 ? (
        <Txt x={640} y={152} size={46} anchor="start" weight={700} opacity={qOp2}>
          how <tspan fill={AMBER}>reliably</tspan>?
        </Txt>
      ) : null}

      {/* person mode: the suggestion, Tab, and focus */}
      {personOp > 0.01 ? (
        <g opacity={personOp}>
          <Halo x={haloR[0]} y={haloR[1]} w={haloR[2]} h={haloR[3]} phase={T * 22} opacity={haloIn} />
          <FocusRing x={ringR[0]} y={ringR[1]} w={ringR[2]} h={ringR[3]} />
          <Txt x={1000} y={lerp(menuR[1] + menuR[3] / 2 + 9, nameR[1] + nameR[3] / 2 + 44, ringGo)} size={26} anchor="start" weight={700}>
            keyboard focus
          </Txt>
          <Txt x={1000} y={lerp(menuR[1] - 22, nameR[1] + nameR[3] / 2 - 4, haloGo)} size={26} anchor="start" weight={700} color="#c4b5fd" opacity={haloIn}>
            suggestion only
          </Txt>
          <Keycap x={120} y={nameR[1] - 4} w={130} h={74} label="Tab ⇥" down={keyDown} opacity={keyOp} />
          <Txt x={185} y={nameR[1] + 108} size={24} opacity={keyOp} color={SOFT}>
            accepts
          </Txt>
          <Txt x={185} y={nameR[1] + 186} size={24} color={GOOD} opacity={movedOp}>
            focus moved
          </Txt>
          <Txt x={185} y={nameR[1] + 218} size={24} color={GOOD} opacity={movedOp}>
            nothing clicked
          </Txt>
        </g>
      ) : null}

      {/* agent mode: a checked action, then a fresh look */}
      {agentOp > 0.01 ? (
        <g opacity={agentOp}>
          <Txt x={TILE6.x + TILE6.w / 2} y={176} size={30} weight={700} color="#ddd6fe">
            authorized agent
          </Txt>
          <Txt x={TILE6.x + TILE6.w / 2} y={208} size={21} weight={500} color={SOFT}>
            software you allowed to act
          </Txt>
          {['1 match', 'enabled', 'editable'].map((w, i) => (
            <g key={w} opacity={checks[i]}>
              <Tick x={TILE6.x + 6} y={TILE6.y + TILE6.h + 50 + i * 36 - 8} r={13} u={checks[i]} />
              <Txt x={TILE6.x + 30} y={TILE6.y + TILE6.h + 50 + i * 36} size={24} anchor="start" weight={600}>
                {w}
              </Txt>
            </g>
          ))}
          {fly > 0.01 && t6op > 0.01 ? (
            <path d={`M ${TILE6.x + TILE6.w / 2} ${TILE6.y + TILE6.h / 2} Q ${(TILE6.x + fx) / 2} ${TILE6.y - 40} ${fx} ${fy}`} fill="none" stroke={VIOLET} strokeWidth={2.5} strokeDasharray="4 6" opacity={0.7 * t6op} />
          ) : null}
          <g opacity={t6op} transform={`translate(${t6x + TILE6.w / 2} ${t6y + TILE6.h / 2}) scale(${t6s}) translate(${-t6x - TILE6.w / 2} ${-t6y - TILE6.h / 2})`}>
            <Tile x={t6x} y={t6y} w={TILE6.w} h={TILE6.h} code="B" name={fly < 0.25 ? 'name' : undefined} codeSize={44} chosen={chosen} glow={chosen} />
            {ring6 > 0.01 ? (
              <rect x={t6x - 12} y={t6y - 12} width={TILE6.w + 24} height={TILE6.h + 24} rx={20} fill="none" stroke={GOOD} strokeWidth={4} opacity={ring6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ring6} />
            ) : null}
          </g>
          <Txt x={640} y={84} size={28} weight={700} opacity={lookOp}>
            check, act once, then look again
          </Txt>
        </g>
      ) : null}

      {/* the close: the distance to shorten, and what is still to be proven */}
      {T >= tL7 ? (
        <g>
          <BraceOver x0={RIB_END.x + 6} x1={RIB_END.x + RIB_END.w - 6} y={RIB_END.y - 14} depth={26} u={braceU} opacity={braceOp} />
          <Txt x={640} y={RIB_END.y - 56} size={40} weight={700} opacity={braceOp}>
            shorten this distance
          </Txt>
          <g opacity={braceOp}>
            <rect x={566} y={100} width={148} height={38} rx={19} fill="none" stroke={AMBER} strokeWidth={2} />
            <Txt x={640} y={127} size={22} weight={700} color={AMBER}>
              PROPOSED
            </Txt>
          </g>
          <Txt x={lerp(380, 640, box2)} y={392} size={24} weight={600} color={AMBER} italic opacity={box1}>
            {box2 > 0.5 ? 'neither is measured yet' : 'not measured yet'}
          </Txt>
          <NotYet x={150} y={412} w={460} h={80} phase={T * 12} opacity={box1}>
            <Txt x={380} y={460} size={30} weight={700}>
              people finish faster
            </Txt>

          </NotYet>
          <NotYet x={670} y={412} w={460} h={80} phase={T * 12} opacity={box2}>
            <Txt x={900} y={460} size={30} weight={700}>
              mistakes within budget
            </Txt>

          </NotYet>
        </g>
      ) : null}
    </g>
  );
}

export const vizScene = () => scene;
