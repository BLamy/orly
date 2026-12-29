// The Next Useful Action, chapter 3: the tray from chapter 2 serves a person's branch and an agent's branch, then
// folds into a stack of four slabs they share; the lower slabs are where the plan starts, the last check refuses a
// target that is gone, disabled or covered, and the ranking slab swings open on the question of how it answers.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  BAD,
  Cross,
  DOTS,
  Dot,
  ExampleTag,
  GOOD,
  Glow,
  Halo,
  INK,
  NotYet,
  PROMISE,
  SKY,
  SOFT,
  Shelf,
  TILES,
  TRAY,
  Tick,
  Tile,
  Txt,
  UnsureText,
  VIOLET,
  clamp01,
  heap,
  heapTop,
  lerp,
  mix,
  pour,
  span,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'next-useful-action-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tTwo = voice.on(0, 'two');
const tPerson0 = voice.on(0, 'helps');
const tAgent0 = voice.on(0, 'agent');
const tL1 = voice.at(1);
const tWhere = voice.on(1, 'where');
const tUseful1 = voice.on(1, 'useful');
const tDoes = voice.on(1, 'does');
const tL2 = voice.at(2);
const tWhich = voice.on(2, 'which');
const tAdvances = voice.on(2, 'advances');
const tMost = voice.on(2, 'most');
const tPoor = voice.on(2, 'poor');
const tL3 = voice.at(3);
const tShare = voice.on(3, 'share');
const tObs = voice.on(3, 'page');
const tCand = voice.on(3, 'candidate');
const tRankM = voice.on(3, 'small');
const tChecks = voice.on(3, 'checks');
const tL4 = voice.at(4);
const tJudged1 = voice.on(4, 'judged');
const tAutonomous = voice.on(4, 'autonomous');
const tAccomplishes = voice.on(4, 'accomplishes');
const tL5 = voice.at(5);
const tLower = voice.on(5, 'starts');
const tQwen = voice.on(5, 'Qwen');
const tEngine = voice.on(5, 'constrained');
const tBrowser = voice.on(5, 'browser');
const tDestination = voice.on(5, 'destination');
const tL6 = voice.at(6);
const tBefore = voice.on(6, 'just before');
const tGone = voice.on(6, 'gone');
const tDisabled = voice.on(6, 'disabled');
const tCovered = voice.on(6, 'covered');
const tFails = voice.on(6, 'fails');
const tChange = voice.on(6, 'change');
const tNot = voice.on(6, 'not');
const tL7 = voice.at(7);
const tOpen = voice.on(7, 'open');
const tHow = voice.on(7, 'how');

// ── the tray (lines 0–2) ───────────────────────────────────────────────────
const { tileW: TILE_W, tileH: TILE_H, tileY: TILE_Y, baseY: BASE_Y } = TRAY;
const SLOTS_C4 = [430, 570, 710, 850];
const PAGE_ONLY = [18, 14, 14, 20, 0];
const WITH_TASK = [8, 44, 6, 8, 0];
const tRecentre = tL1 - 0.2;
function slotsAt(T: number): number[] {
  const u = win(T, tRecentre, 0.9, ease.move);
  return TRAY.centred5.map((x, i) => lerp(x, SLOTS_C4[i] ?? x + 200, u));
}

// ── the stack ──────────────────────────────────────────────────────────────
const SW = 470; // front face
const SH = 60;
const SDX = 44; // depth, drawn up and to the right
const SDY = -28;
const SX = 640 - SW / 2 - SDX / 2;
const PITCH = 74;
const Y0 = 190;
const SLABS = ['read the page', 'build the menu', 'rank with a small model', 'check the target is still there'];
const slabY = (i: number) => Y0 + i * PITCH;
const RANK_CENTRE = { x: SX + SW / 2, y: slabY(2) + SH / 2 };

// where the dots go: heaps on the tray, then into the ranking slab
type Arr = (T: number) => [number, number][];
const heapAt = (counts: number[]) => (T: number) => heap(counts, slotsAt(T), BASE_Y);
const INSIDE: [number, number][] = Array.from({ length: DOTS }, (_, i) => [RANK_CENTRE.x + ((i % 22) - 10.5) * 14, RANK_CENTRE.y + (Math.floor(i / 22) - 1) * 12]);
const STEPS: { at: number; dur: number; to: Arr; counts?: number[] }[] = [
  { at: tWhere - 0.1, dur: 1.6, to: heapAt(PAGE_ONLY), counts: PAGE_ONLY },
  { at: tAdvances - 0.2, dur: 1.6, to: heapAt(WITH_TASK), counts: WITH_TASK },
  { at: tL3 + 0.3, dur: 1.3, to: () => INSIDE },
];
function dotsAt(T: number): [number, number][] {
  let pos = heap(PROMISE, TRAY.centred5, BASE_Y);
  for (const st of STEPS) {
    if (T < st.at) break;
    pos = pour(pos, st.to(T), clamp01((T - st.at) / st.dur), 60);
  }
  return pos;
}
function countsAt(T: number): number[] {
  let c = PROMISE;
  for (const st of STEPS) if (st.counts && T >= st.at + st.dur * 0.75) c = st.counts;
  return c;
}
function countsOp(T: number): number {
  let op = 1 - win(T, tL3, 0.4);
  for (const st of STEPS) if (st.counts) op = Math.min(op, 1 - span(T, st.at, st.at + st.dur * 0.75, 0.2, 0.25));
  return op;
}

// the fluttering cloud inside the opened ranking slab
const CLOUD: [number, number, number][] = Array.from({ length: DOTS }, (_, i) => {
  const a = i * 2.39996;
  const r = Math.sqrt((i + 0.5) / DOTS);
  return [Math.cos(a) * r, Math.sin(a) * r, i * 0.77];
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** One slab of the stack: a front face, a lit top and a dark side. `open` swings the front up like a door. */
function Slab({
  y,
  i,
  name,
  nameOp = 1,
  glow = 0,
  opacity = 1,
  dashed = false,
  depthGrow = 0,
  open = 0,
  inner,
}: {
  y: number;
  i: number;
  name?: string;
  nameOp?: number;
  glow?: number;
  opacity?: number;
  dashed?: boolean;
  depthGrow?: number;
  open?: number;
  inner?: ReactNode;
}) {
  if (opacity <= 0.01) return null;
  const x = SX;
  const h = SH + depthGrow;
  const top = `${x},${y} ${x + SW},${y} ${x + SW + SDX},${y + SDY} ${x + SDX},${y + SDY}`;
  const side = `${x + SW},${y} ${x + SW + SDX},${y + SDY} ${x + SW + SDX},${y + SDY + h} ${x + SW},${y + h}`;
  const rim = mix('#3b5878', SKY, glow);
  if (dashed) {
    return (
      <g opacity={opacity}>
        <polygon points={top} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="8 7" />
        <polygon points={side} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="8 7" />
        <rect x={x} y={y} width={SW} height={h} fill={AMBER} opacity={0.05} />
        <rect x={x} y={y} width={SW} height={h} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="8 7" />
        {name ? (
          <Txt x={x + SW / 2} y={y + h / 2 + 9} size={24} weight={700} color="#fde68a" opacity={nameOp}>
            {name}
          </Txt>
        ) : null}
      </g>
    );
  }
  // the door: hinged on the top edge, it swings up and back
  const th = open * 1.9;
  const c = Math.cos(th);
  const sn = Math.sin(th);
  const door = `${x},${y} ${x + SW},${y} ${x + SW + SDX * sn},${y + SH * c + SDY * sn} ${x + SDX * sn},${y + SH * c + SDY * sn}`;
  return (
    <g opacity={opacity}>
      {glow > 0.01 ? <rect x={x - 14} y={y + SDY - 14} width={SW + SDX + 28} height={h - SDY + 28} rx={18} fill={SKY} opacity={0.1 * glow} /> : null}
      <polygon points={side} fill="#0b1422" stroke={rim} strokeWidth={1.2} strokeOpacity={0.6} />
      <polygon points={top} fill={`url(#${UID}-top)`} stroke={rim} strokeWidth={1.2} strokeOpacity={0.7} />
      <rect x={x} y={y} width={SW} height={h} fill={open > 0.01 ? '#070b13' : `url(#${UID}-front)`} stroke={rim} strokeWidth={1.5 + glow} />
      {open > 0.01 ? inner : null}
      {open > 0.01 ? (
        <polygon points={door} fill={`url(#${UID}-front)`} stroke={rim} strokeWidth={1.5} opacity={0.95} />
      ) : (
        <rect x={x + 2} y={y + 2} width={SW - 4} height={3} fill="#ffffff" opacity={0.08 + 0.1 * glow} />
      )}
      {name && open < 0.2 ? (
        <Txt x={x + (i === 1 ? SW * 0.66 : SW / 2)} y={y + h / 2 + 9} size={26} weight={700} color={mix('#cbd5e1', '#ffffff', glow)} opacity={nameOp * (1 - open * 5)}>
          {name}
        </Txt>
      ) : null}
    </g>
  );
}

/** a tiny page drawn without words: a card, an avatar, two fields and a button. `u` carries the field into its new state. */
function MiniPage({ x, y, w = 200, h = 128, field = 'plain', u = 1, typed = '', halo = 0, phase = 0 }: { x: number; y: number; w?: number; h?: number; field?: 'plain' | 'gone' | 'disabled' | 'covered'; u?: number; typed?: string; halo?: number; phase?: number }) {
  const fx = x + 16;
  const fy = y + h * 0.36;
  const fw = w - 32;
  const fh = h * 0.2;
  const k = clamp01(u);
  const goneK = field === 'gone' ? k : 0;
  const disK = field === 'disabled' ? k : 0;
  const covK = field === 'covered' ? k : 0;
  return (
    <g>
      <rect x={x + 4} y={y + 6} width={w} height={h} rx={12} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#1e293b" stroke="#5b6b84" strokeWidth={1.5} />
      <circle cx={x + 22} cy={y + 20} r={9} fill="#475569" />
      <rect x={x + w - 66} y={y + 12} width={50} height={16} rx={5} fill="#334155" />
      {goneK > 0.01 ? <rect x={fx} y={fy} width={fw} height={fh} rx={6} fill="none" stroke="#64748b" strokeWidth={1.5} strokeDasharray="5 5" opacity={goneK} /> : null}
      <rect
        x={fx + (fw / 2) * goneK}
        y={fy}
        width={fw * (1 - goneK)}
        height={fh}
        rx={6}
        fill={mix('#0f172a', '#2b3546', disK)}
        stroke={mix(SKY, '#3d4a5e', disK)}
        strokeWidth={2}
        opacity={1 - goneK}
      />
      {typed ? (
        <text x={fx + 10} y={fy + fh / 2 + 8} fontSize={22} fill={INK} fontWeight={700} fontFamily={ui}>
          {typed}
        </text>
      ) : null}
      <rect x={fx} y={y + h * 0.64} width={fw} height={fh} rx={6} fill="#0f172a" stroke="#475569" strokeWidth={1.2} />
      <rect x={fx} y={y + h - 22} width={46} height={12} rx={4} fill="#334155" />
      {covK > 0.01 ? <rect x={x + 26} y={y + h * 0.2 + (1 - covK) * 30} width={w - 52} height={h * 0.5} rx={10} fill="#475569" stroke="#cbd5e1" strokeWidth={1.5} opacity={covK} /> : null}
      {halo > 0.01 ? <Halo x={fx} y={fy} w={fw} h={fh} phase={phase} opacity={halo} /> : null}
    </g>
  );
}

const CASES = [
  { at: tGone, field: 'gone' as const, word: 'gone' },
  { at: tDisabled, field: 'disabled' as const, word: 'disabled' },
  { at: tCovered, field: 'covered' as const, word: 'covered' },
];
const CASE_X = (k: number) => 104 + k * 274;
const CASE_Y = 252;
const CASE_W = 250;
const CASE_H = 160;
const TILE6 = { x: 924, y: 92, s: 66 };

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const slots = slotsAt(T);
  const dots = dotsAt(T);
  const counts = countsAt(T);
  const cOp = countsOp(T);

  // ── the tray, then the fold into the stack ──
  const fold = win(T, tL3, 1.2, ease.move);
  const unsureOp = 1 - win(T, tRecentre - 0.3, 0.5);
  const haloD = span(T, tUseful1 - 0.2, tL2 + 0.4, 0.5, 0.5);
  const taskFly = win(T, tWhich, 1.0, ease.move);
  const taskOp = span(T, tAgent0 - 0.1, tL3, 0.5, 0.5);
  const badD = span(T, tMost - 0.1, tL3, 0.4, 0.5);
  const poorOp = win(T, tPoor - 0.1, 0.4);

  // ── branches ──
  const personIn = win(T, tPerson0 - 0.1, 0.7);
  const agentIn = win(T, tAgent0 - 0.1, 0.7);
  const branchOut = win(T, tL5, 0.6);
  const personLit = span(T, tL1 - 0.1, tL5, 0.6, 0.5) * (1 - 0.6 * span(T, tL2, tL3, 0.5, 0.5));
  const agentLit = span(T, tL2 - 0.1, tL5, 0.6, 0.5);
  const personDim = 1 - 0.35 * span(T, tL2, tL3, 0.5, 0.5);
  const agentDim = 1 - 0.35 * span(T, tL1, tL2, 0.5, 0.5);
  const nameP = win(T, tL1 - 0.1, 0.4);
  const nameA = win(T, tL2 - 0.1, 0.4);
  const glossP = span(T, tL1 + 0.3, tL3 + 1.0, 0.5, 0.5);
  const glossA = span(T, tL2 + 0.3, tL3 + 1.0, 0.5, 0.5);
  const goalOp = span(T, tDoes - 0.1, tL3 + 1.0, 0.5, 0.5);
  const braceOp = span(T, tShare - 0.1, tL5, 0.6, 0.5);
  const judgeP = span(T, tJudged1 - 0.1, tL5, 0.5, 0.5);
  const judgeA = span(T, tAutonomous - 0.1, tL5, 0.5, 0.5);
  const testTick = win(T, tAccomplishes - 0.1, 0.5, ease.pop);

  // ── the stack ──
  const stackIn = (i: number) => win(T, tL3 + 0.15 + i * 0.12, 0.7, ease.move);
  const named = [tObs, tCand, tRankM, tChecks].map((t) => win(T, t - 0.1, 0.4));
  const lit = [tObs, tCand, tRankM, tChecks].map((t, i) => span(T, t - 0.1, [tCand, tRankM, tChecks, tL4][i], 0.3, 0.5));
  const upperDim = span(T, tLower - 0.1, tL6, 0.6, 0.5);
  const lowerLit = span(T, tLower - 0.1, tL6, 0.6, 0.5);
  const startOp = span(T, tLower - 0.1, tL6, 0.5, 0.5);
  const qwenOp = span(T, tQwen - 0.1, tL6, 0.5, 0.5);
  const engineOp = span(T, tEngine - 0.1, tL6, 0.5, 0.5);
  const destOp = span(T, tBrowser - 0.1, tL6, 0.6, 0.5);
  const propOp = span(T, tDestination - 0.2, tL6, 0.5, 0.5);
  // line 6: the last check comes forward
  const zoom = span(T, tL6, tL7, 1.1, 1.1);
  const othersOut = span(T, tL6, tL7 + 0.4, 0.5, 0.9);
  // line 7: the ranking slab opens
  const openU = win(T, tOpen - 0.1, 1.3, ease.move);
  const spread = win(T, tOpen - 0.1, 1.1, ease.move);
  const dim7 = win(T, tOpen - 0.2, 0.6);
  const rankCall = span(T, tL7 + 0.5, D, 0.6, 0.5);
  const qOp = win(T, tHow - 0.1, 0.5);

  // slab positions: the check slab rises in line 6; the ranking slab grows a room in line 7
  const slabPos = (i: number) => {
    let y = slabY(i) + (1 - stackIn(i)) * 24;
    if (i === 3) y = lerp(y, 112, zoom);
    if (i < 3) y -= spread * 64;
    if (i === 3) y += spread * 20;
    return y;
  };
  const roomGrow = spread * 84;

  // the tiles on the tray, folding into the menu slab
  const miniX = (k: number) => SX + 22 + k * 40;
  const miniY = slabY(1) + 15;

  const breathe = (i: number): [number, number] => [Math.sin(T * 1.3 + i * 1.7) * 1.2, Math.cos(T * 1.1 + i * 2.3) * 1.2];

  // the cloud inside the opened slab
  const roomTop = slabPos(2);
  const roomH = SH + roomGrow;

  return (
    <g>
      <defs>
        <linearGradient id={`${UID}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3047" />
          <stop offset="1" stopColor="#131e2e" />
        </linearGradient>
        <linearGradient id={`${UID}-top`} x1="0" y1="1" x2="0.3" y2="0">
          <stop offset="0" stopColor="#2c4260" />
          <stop offset="1" stopColor="#3a5473" />
        </linearGradient>
        <radialGradient id={`${UID}-room`} cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#2e1f5e" stopOpacity={0.9} />
          <stop offset="1" stopColor="#070b13" stopOpacity={1} />
        </radialGradient>
      </defs>

      {/* ── the stack ── */}
      {[3, 2, 1, 0].map((i) => {
        const a = stackIn(i);
        if (a <= 0.01) return null;
        let op = a;
        if (i < 2) op *= 1 - 0.55 * upperDim;
        if (i !== 3) op *= 1 - othersOut;
        if (i !== 2) op *= 1 - 0.55 * dim7;
        const g = Math.max(lit[i], i >= 2 ? lowerLit * 0.8 : 0, i === 2 ? Math.max(openU * 0.6, rankCall * 0.8) : 0, i === 3 ? zoom * 0.5 : 0);
        const y = slabPos(i);
        return (
          <Slab
            key={i}
            i={i}
            y={y}
            name={SLABS[i]}
            nameOp={named[i]}
            glow={g}
            opacity={op}
            depthGrow={i === 2 ? roomGrow : 0}
            open={i === 2 ? openU : 0}
            inner={
              i === 2 ? (
                <g>
                  <rect x={SX} y={roomTop} width={SW} height={roomH} fill={`url(#${UID}-room)`} />
                  {CLOUD.map(([cx, cy, ph], k) => {
                    const fl = 6 * Math.sin(T * 3.1 + ph) ;
                    return <Dot key={k} x={SX + SW / 2 + cx * (SW / 2 - 30) + fl} y={roomTop + roomH / 2 + cy * (roomH / 2 - 16) + 4 * Math.cos(T * 2.7 + ph * 1.3)} r={6} opacity={clamp01(openU * 1.5)} />;
                  })}
                </g>
              ) : undefined
            }
          />
        );
      })}
      {/* the mini tiles on the menu slab */}
      {fold > 0.01
        ? TILES.map((t, k) => {
            const op = stackIn(1) * (1 - 0.55 * upperDim) * (1 - othersOut) * (1 - 0.55 * dim7);
            if (op <= 0.01) return null;
            const y = slabPos(1) + 15;
            return <rect key={t.code} x={miniX(k)} y={y} width={30} height={30} rx={7} fill={t.code === 'B' ? '#2e1f5e' : '#0f1d2e'} stroke={t.code === 'B' ? VIOLET : SKY} strokeWidth={2} opacity={op * win(T, tL3 + 0.9, 0.4)} />;
          })
        : null}
      {/* the dashed destination above the stack */}
      <Slab y={Y0 - PITCH - 14} i={-1} dashed name="browser actions + learning" opacity={destOp} />
      {propOp > 0.01 ? (
        <g opacity={propOp}>
          <rect x={SX + SW + SDX + 22} y={Y0 - PITCH + 6} width={150} height={38} rx={19} fill="none" stroke={AMBER} strokeWidth={2} />
          <Txt x={SX + SW + SDX + 97} y={Y0 - PITCH + 33} size={22} weight={700} color={AMBER}>
            PROPOSED
          </Txt>
        </g>
      ) : null}
      <Txt x={SX + SW + SDX + 22} y={Y0 - PITCH + 80} size={22} anchor="start" weight={600} color={SOFT} opacity={propOp}>
        the destination
      </Txt>

      {/* line 5: where the plan starts */}
      {startOp > 0.01 ? (
        <g opacity={startOp}>
          <path d={`M ${SX - 18} ${slabY(2) - 4} L ${SX - 32} ${slabY(2) - 4} L ${SX - 32} ${slabY(3) + SH + 4} L ${SX - 18} ${slabY(3) + SH + 4}`} fill="none" stroke={GOOD} strokeWidth={3} />
          <Txt x={SX - 46} y={slabY(2) + 52} size={26} anchor="end" weight={700} color={GOOD}>
            our plan
          </Txt>
          <Txt x={SX - 46} y={slabY(2) + 84} size={26} anchor="end" weight={700} color={GOOD}>
            starts here
          </Txt>
        </g>
      ) : null}
      {qwenOp > 0.01 ? (
        <g opacity={qwenOp}>
          <Txt x={SX + SW + SDX + 24} y={slabY(2) + 4} size={30} anchor="start" weight={800} color="#ddd6fe">
            Qwen
          </Txt>
          <Txt x={SX + SW + SDX + 24} y={slabY(2) + 30} size={20} anchor="start" weight={500} color={SOFT}>
            a family of open language models
          </Txt>
        </g>
      ) : null}
      {engineOp > 0.01 ? (
        <g opacity={engineOp}>
          <Txt x={SX + SW + SDX + 24} y={slabY(2) + 72} size={30} anchor="start" weight={800} color="#ddd6fe">
            decision engine
          </Txt>
          <Txt x={SX + SW + SDX + 24} y={slabY(2) + 98} size={20} anchor="start" weight={500} color={SOFT}>
            picks 1 action from a menu
          </Txt>
        </g>
      ) : null}

      {/* ── the tray (lines 0–2) ── */}
      {fold < 0.99 ? (
        <g>
          <Shelf uid={UID} x0={slots[0] - 80} x1={slots[unsureOp > 0.5 ? 4 : 3] + 80} y={TILE_Y + TILE_H + 8} opacity={1 - fold} />
          {TILES.map((t, k) => {
            const x = lerp(slots[k] - TILE_W / 2, miniX(k), fold);
            const y = lerp(TILE_Y, miniY, fold);
            const w = lerp(TILE_W, 30, fold);
            const h = lerp(TILE_H, 30, fold);
            const edge = t.code === 'D' && badD > 0.01 ? BAD : SKY;
            return (
              <Tile key={t.code} x={x} y={y} w={w} h={h} code={fold < 0.5 ? t.code : ''} name={fold < 0.3 ? t.name : undefined} codeSize={lerp(38, 16, fold)} chosen={t.code === 'B' ? 1 - win(T, tL1, 0.5) * (1 - win(T, tAdvances + 1.2, 0.5)) : 0} color={edge} dashed={t.code === 'D' && badD > 0.5} glow={t.code === 'D' ? badD * 0.6 : 0} />
            );
          })}
          {unsureOp > 0.01 ? (
            <g opacity={unsureOp}>
              <NotYet x={slots[4] - TILE_W / 2} y={TILE_Y} w={TILE_W} h={TILE_H} phase={T * 12}>
                <UnsureText x={slots[4]} y={TILE_Y} />
              </NotYet>
            </g>
          ) : null}
          <Halo x={slots[3] - TILE_W / 2} y={TILE_Y} w={TILE_W} h={TILE_H} phase={T * 22} opacity={haloD} />
          <ExampleTag x={(slots[0] + slots[unsureOp > 0.5 ? 4 : 3]) / 2} y={TILE_Y + TILE_H + 46} anchor="middle" opacity={1 - fold}>
            made-up scores, not probabilities
          </ExampleTag>
        </g>
      ) : null}
      {/* the dots */}
      {dots.map(([x, y], i) => {
        const inside = clamp01((T - (tL3 + 0.3)) / 1.3);
        const a = 1 - clamp01((inside - 0.75) * 4);
        if (a <= 0.01) return null;
        const [bx, by] = breathe(i);
        return <Dot key={i} x={x + bx} y={y + by} r={7.5} opacity={a} />;
      })}
      {cOp > 0.01
        ? counts.map((n, k) => {
            if (n === 0) return null;
            if (k === 4 && unsureOp < 0.5) return null;
            const isB = k === 1 && n >= 40;
            return (
              <Txt key={`c${k}`} x={slots[k]} y={heapTop(n, BASE_Y) - 24} size={isB ? 34 : 30} weight={800} color={k === 4 ? AMBER : '#ede9fe'} opacity={cOp}>
                {isB ? `${n} of 66 points` : String(n)}
              </Txt>
            );
          })
        : null}

      {/* the task card: from the agent's branch into the tray */}
      {taskOp > 0.01 ? (
        <g opacity={taskOp} transform={`translate(${lerp(1110, 640, taskFly)} ${lerp(290, 92, taskFly)})`}>
          <rect x={-110} y={-44} width={220} height={88} rx={14} fill="#1d1838" stroke={VIOLET} strokeWidth={2} opacity={1 - taskFly} />
          <Txt x={0} y={-6} size={22} weight={700} color="#ede9fe" opacity={1 - taskFly}>
            set display name
          </Txt>
          <Txt x={0} y={24} size={22} weight={700} color="#ede9fe" opacity={1 - taskFly}>
            to Brett
          </Txt>
          <g opacity={taskFly}>
            <rect x={-230} y={-28} width={460} height={56} rx={14} fill="#1d1838" stroke={VIOLET} strokeWidth={2} />
            <Txt x={0} y={9} size={26} weight={700} color="#ede9fe">
              task: set display name to Brett
            </Txt>
          </g>
        </g>
      ) : null}
      {badD > 0.01 ? (
        <g opacity={badD}>
          <Txt x={slots[3]} y={heapTop(8, BASE_Y) - 98} size={24} weight={700} color="#fecaca">
            most common without a task: 20
          </Txt>
          <Txt x={slots[3]} y={heapTop(8, BASE_Y) - 64} size={30} weight={800} color={BAD} opacity={poorOp}>
            a poor answer here
          </Txt>
        </g>
      ) : null}

      {/* ── the person's branch ── */}
      {personIn > 0.01 && branchOut < 0.99 ? (
        <g opacity={personIn * (1 - branchOut) * personDim}>
          <Glow x={170} y={226} r={150} color={VIOLET} opacity={personLit * 0.8} />
          <Txt x={170} y={150} size={30} weight={800} color={mix('#cbd5e1', '#ddd6fe', personLit)} opacity={1 - nameP}>
            for a person
          </Txt>
          <Txt x={170} y={150} size={30} weight={800} color="#ddd6fe" opacity={nameP}>
            predictive focus
          </Txt>
          <MiniPage x={70} y={170} halo={1} phase={T * 22} />
          <Txt x={170} y={332} size={22} weight={600} color={SOFT} opacity={glossP}>
            guess where you go next
          </Txt>
          <Txt x={170} y={372} size={24} weight={700} color={AMBER} opacity={goalOp}>
            goal unknown, still useful
          </Txt>
        </g>
      ) : null}
      {/* ── the agent's branch ── */}
      {agentIn > 0.01 && branchOut < 0.99 ? (
        <g opacity={agentIn * (1 - branchOut) * agentDim}>
          <Glow x={1110} y={226} r={150} color={SKY} opacity={agentLit * 0.6} />
          <Txt x={1110} y={150} size={30} weight={800} color={mix('#cbd5e1', '#e0f2fe', agentLit)} opacity={1 - nameA}>
            for an agent
          </Txt>
          <Txt x={1110} y={150} size={30} weight={800} color="#e0f2fe" opacity={nameA}>
            task automation
          </Txt>
          {/* the agent: software that acts */}
          <circle cx={1110} cy={204} r={34} fill="#0c2a40" stroke={SKY} strokeWidth={3} />
          <path d="M 1100 186 l 0 32 l 8 -7 l 6 13 l 6 -3 l -6 -13 l 11 -1 Z" fill={INK} />
          <Txt x={1110} y={372} size={22} weight={600} color={SOFT} opacity={glossA}>
            follow one instruction
          </Txt>
        </g>
      ) : null}
      {/* both branches use the same four slabs */}
      {braceOp > 0.01 ? (
        <g opacity={braceOp * (1 - branchOut)}>
          {[-1, 1].map((d) => {
            const bx = d < 0 ? SX - 22 : SX + SW + SDX + 18;
            const y0 = slabY(0) + SDY;
            const y1 = slabY(3) + SH;
            const tip = d < 0 ? bx - 16 : bx + 16;
            const mid = (y0 + y1) / 2;
            return (
              <g key={d}>
                <path d={`M ${bx} ${y0} Q ${tip} ${y0} ${tip} ${y0 + 20} L ${tip} ${mid - 12} L ${tip + d * 12} ${mid} L ${tip} ${mid + 12} L ${tip} ${y1 - 20} Q ${tip} ${y1} ${bx} ${y1}`} fill="none" stroke={d < 0 ? VIOLET : SKY} strokeWidth={3} />
                <line x1={tip + d * 12} y1={mid} x2={d < 0 ? 272 : 1008} y2={d < 0 ? 250 : 250} stroke={d < 0 ? VIOLET : SKY} strokeWidth={2.5} strokeDasharray="6 6" />
              </g>
            );
          })}
        </g>
      ) : null}
      {/* line 4: two kinds of evidence */}
      {judgeP > 0.01 ? (
        <g opacity={judgeP}>
          <Txt x={170} y={420} size={22} weight={600} color={SOFT}>
            judged by useful
          </Txt>
          <Txt x={170} y={450} size={24} weight={700} color="#ddd6fe">
            acceptance
          </Txt>
          {[0, 1, 2, 3].map((k) => {
            const u = win(T, tJudged1 + 0.4 + k * 0.32, 0.35, ease.pop);
            return <circle key={k} cx={110 + k * 40} cy={484} r={13 * u} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="5 4" opacity={u} />;
          })}
          <Txt x={170} y={526} size={22} weight={600} color={SOFT} opacity={win(T, tJudged1 + 1.4, 0.5)}>
            not measured yet
          </Txt>
        </g>
      ) : null}
      {judgeA > 0.01 ? (
        <g opacity={judgeA}>
          <Txt x={1110} y={386} size={22} weight={600} color={SOFT}>
            judged by an
          </Txt>
          <Txt x={1110} y={414} size={24} weight={700} color="#e0f2fe">
            independent check
          </Txt>
          <rect x={1000} y={430} width={220} height={60} rx={12} fill="#0f1726" stroke="#e2e8f0" strokeWidth={2} />
          <Txt x={1088} y={468} size={22} weight={700}>
            name = Brett?
          </Txt>
          <Tick x={1190} y={460} r={18} u={testTick} />
        </g>
      ) : null}

      {/* ── line 6: the last check, just before the action ── */}
      {zoom > 0.01 ? (
        <g opacity={zoom}>
          <Txt x={640} y={64} size={26} weight={700} color={SOFT} opacity={win(T, tBefore - 0.1, 0.5)}>
            checked again just before acting
          </Txt>
          <Tile x={TILE6.x} y={TILE6.y} w={TILE6.s} h={TILE6.s} code="B" codeSize={34} chosen={1} glow={0.5 + 0.3 * Math.sin(T * 3)} />
          {[0, 1, 2, 3].map((k) => {
            const u = win(T, tL6 + 0.5 + k * 0.15, 0.6);
            const x = CASE_X(k);
            const fx = x + CASE_W / 2;
            const fy = CASE_Y + CASE_H * 0.46;
            const c = CASES[k];
            const at = c ? c.at : tChange;
            const change = win(T, at - 0.1, 0.5, ease.move);
            const probe = span(T, at, at + 1.0, 0.3, 0.4);
            const crossU = c ? win(T, at + 0.35, 0.45) : 0;
            const failed = win(T, tFails - 0.1, 0.4);
            const typed = c ? '' : 'Brett'.slice(0, Math.floor(clamp01((T - tChange) / 0.5) * 5));
            const tickU = c ? 0 : win(T, tChange + 0.55, 0.45, ease.pop);
            const lockU = c ? 0 : win(T, tNot - 0.1, 0.45, ease.pop);
            return (
              <g key={k} opacity={u}>
                {probe > 0.01 ? (
                  <line x1={TILE6.x + TILE6.s / 2} y1={TILE6.y + TILE6.s} x2={lerp(TILE6.x + TILE6.s / 2, fx, win(T, at, 0.35))} y2={lerp(TILE6.y + TILE6.s, fy, win(T, at, 0.35))} stroke={VIOLET} strokeWidth={2.5} strokeDasharray="5 6" opacity={probe} />
                ) : null}
                <MiniPage x={x} y={CASE_Y} w={CASE_W} h={CASE_H} field={c ? c.field : 'plain'} u={change} typed={typed} />
                {c ? <Cross x={fx} y={fy} r={26} u={crossU} /> : null}
                {c ? (
                  <Txt x={fx} y={CASE_Y + CASE_H + 40} size={26} weight={700} color={mix('#e2e8f0', BAD, failed)} opacity={change}>
                    {failed > 0.5 ? `${c.word} → fails` : c.word}
                  </Txt>
                ) : (
                  <g>
                    <Tick x={x + CASE_W - 6} y={CASE_Y + 6} r={20} u={tickU} />
                    <g opacity={lockU} transform={`translate(${x + CASE_W / 2} ${CASE_Y + CASE_H - 30}) scale(${0.6 + 0.4 * lockU})`}>
                      <rect x={-20} y={-6} width={40} height={30} rx={6} fill={AMBER} />
                      <path d="M -11 -6 L -11 -16 A 11 11 0 0 1 11 -16 L 11 -6" fill="none" stroke={AMBER} strokeWidth={5} />
                    </g>
                    <Txt x={fx} y={CASE_Y + CASE_H + 40} size={26} weight={700} color={GOOD} opacity={tickU}>
                      {lockU > 0.5 ? 'done once: not retried' : 'done once'}
                    </Txt>
                  </g>
                )}
              </g>
            );
          })}
          <ExampleTag x={640} y={CASE_Y - 22} anchor="middle" opacity={win(T, tL6 + 0.6, 0.5)}>
            made-up pages
          </ExampleTag>
        </g>
      ) : null}

      {/* ── line 7: open the decision engine ── */}
      {qOp > 0.01 ? (
        <g opacity={qOp}>
          <Txt x={SX + SW + SDX + 70} y={roomTop + 110} size={120} weight={800} color={AMBER}>
            ?
          </Txt>
          <Txt x={640} y={72} size={30} weight={700}>
            next in the series: One Read, Many Decisions
          </Txt>
        </g>
      ) : null}
      {openU > 0.01 ? (
        <Txt x={SX - 30} y={roomTop + roomH / 2 + 10} size={28} anchor="end" weight={700} color="#ddd6fe" opacity={win(T, tOpen + 0.4, 0.5)}>
          the decision engine
        </Txt>
      ) : null}
    </g>
  );
}

export const vizScene = () => scene;
