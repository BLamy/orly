// The Anchor Test, chapter 3: a generated clip rides a track of five reviewer gates with its real anchor on a rail
// above it, one non-REAL judgment knocks a clip off the track, the survivors fill the Human Proof bin (633, from 1,080),
// the bin opens into nine retention bars, and the pair ends under the detector's lens.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AnchorFrame,
  BLUE,
  BLUE_LIT,
  CRIMSON_LIT,
  DIM,
  GREEN,
  GREEN_LIT,
  GenFrame,
  INK,
  Label,
  RED_LIT,
  SOFT,
  Stamp,
  StormDefs,
  Thread,
  WHITE,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  stag,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'ra-bench-anchor-test-3';
const VIOLET = '#a78bfa';

// ── when ───────────────────────────────────────────────────────────────────
const tFool = voice.on(0, 'fool people');
const tHP = voice.on(0, 'Human Proof');
const tIsolates = voice.on(0, 'isolates');
const tL1 = voice.at(1);
const tBeside = voice.on(1, 'beside');
const tMatched = voice.on(1, 'matched');
const tPairing = voice.on(1, 'pairing');
const tNever = voice.on(1, 'never disappears');
const tThree = voice.on(2, 'Three');
const tEach = voice.on(2, 'Each');
const tMust = voice.on(2, 'must');
const tRealWord = voice.on(2, 'real');
const tL2end = voice.end(2);
const tTwo = voice.on(3, 'Two more');
const tRepeat = voice.on(3, 'repeat');
const tL4 = voice.at(4);
const tSingle = voice.on(4, 'generated judgment');
const tEjects = voice.on(4, 'ejects');
const tFour = voice.on(4, 'Four fooled');
const tL5 = voice.at(5);
const tJudged = voice.on(5, 'judged real');
const tAllFive = voice.on(5, 'all five');
const tEnter = voice.on(5, 'enter');
const tL6 = voice.at(6);
const t633 = voice.on(6, 'six hundred');
const tLinked = voice.on(6, 'linked back');
const tL7 = voice.at(7);
const tUneven = voice.on(7, 'not an even');
const t68 = voice.on(7, '68');
const t39 = voice.on(7, '39');
const tKS = voice.on(7, 'Kling#2');
const tHalf = voice.on(7, 'half the set');
const tPooled = voice.on(7, 'main score');
const tL8 = voice.at(8);
const tDetector = voice.on(8, 'detector');
const tFivePerson = voice.on(8, 'five-person');
const tSeven = voice.on(8, 'seven traditional');
const t475 = voice.on(8, '47.5');
const tCoin = voice.on(8, 'coin toss');

// ── the track ──────────────────────────────────────────────────────────────
const GATES = [300, 450, 600, 830, 980];
const LANE = 345;
const CW = 120;
const CH = 68;
const RAIL = 190;
const BIN = { x: 1058, y: 282, w: 172, h: 130 };

// Table 28(a): candidates after stage 1 → survivors, retention %
const BARS = [
  { name: 'Kling', c: 235, s: 160, p: 68.1 },
  { name: 'Seedance2.0', c: 249, s: 159, p: 63.9 },
  { name: 'Runway', c: 122, s: 74, p: 60.7 },
  { name: 'HappyHorse', c: 134, s: 74, p: 55.2 },
  { name: 'Wan2.2-Lightning', c: 77, s: 40, p: 51.9 },
  { name: 'LTX', c: 97, s: 49, p: 50.5 },
  { name: 'Hailuo', c: 94, s: 47, p: 50.0 },
  { name: 'Wan2.2 dynamic', c: 49, s: 21, p: 42.9 },
  { name: 'OmniWeaving', c: 23, s: 9, p: 39.1 },
];
const BAR_CUM: number[] = [];
BARS.reduce((a, b) => (BAR_CUM.push(a), a + b.s), 0);
const NAME_X = 270;
const TX = 290;
const TW = 440; // 100 %
const barY = (r: number) => 92 + r * 42;
const BAR_H = 28;

// ── the 633 and their 511 anchors ──────────────────────────────────────────
const FAKES = 633;
const ANCH = 511;
const COLS = 27;
const FB = { x: 100, y: 160 }; // fakes block
const AB = { x: 752, y: 185 }; // anchors block
const tile = (o: { x: number; y: number }, i: number) => ({ x: o.x + (i % COLS) * 16, y: o.y + Math.floor(i / COLS) * 10 });
const LINKS: [number, number][] = (() => {
  const rand = mulberry32(633);
  return Array.from({ length: 34 }, () => [Math.floor(rand() * FAKES), Math.floor(rand() * ANCH)] as [number, number]);
})();
// each fake's source, in bar order, and a place in its bar to fly to
const FLY = (() => {
  const rand = mulberry32(511);
  const out: { row: number; u: number; d: number }[] = [];
  BARS.forEach((b, r) => {
    for (let k = 0; k < b.s; k++) out.push({ row: r, u: rand(), d: rand() * 0.5 });
  });
  return out;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** the main clip's place along the track: a list of [time, x] stops, eased between */
const STOPS: [number, number, number][] = [
  // [start, dur, x]
  [tL1, 1.0, 180],
  [tThree + 0.3, 1.0, 228],
  [tEach - 0.35, 0.5, 375],
  [tMust - 0.3, 0.45, 525],
  [tRealWord - 0.25, 0.45, 690],
  [tRepeat, 1.0, 745],
  [tJudged - 0.3, 0.6, 905],
  [tAllFive - 0.3, 0.6, 1046],
  [tEnter - 0.1, 0.9, BIN.x + BIN.w / 2],
];
function mainX(T: number) {
  let x = 640;
  for (const [at, dur, to] of STOPS) {
    const u = ease.move(clamp01((T - at) / dur));
    if (u > 0) x = lerp(x, to, u);
  }
  return x;
}
// the main clip's stamps, in the order they land
const MAIN_STAMPS = [tEach, tMust, tRealWord, tJudged, tAllFive];

function Face({ x, y, color, lit }: { x: number; y: number; color: string; lit: number }) {
  return (
    <g>
      {lit > 0 && <circle cx={x} cy={y} r={20 + 8 * lit} fill={color} opacity={0.18 * lit} />}
      <circle cx={x} cy={y - 5} r={8} fill={color} />
      <path d={`M${x - 13},${y + 14} Q${x - 13},${y + 3} ${x},${y + 3} Q${x + 13},${y + 3} ${x + 13},${y + 14} Z`} fill={color} />
    </g>
  );
}

function Eye({ x, y, tick }: { x: number; y: number; tick: number }) {
  return (
    <g>
      <g opacity={1 - tick}>
        <path d={`M${x - 22},${y} Q${x},${y - 16} ${x + 22},${y} Q${x},${y + 16} ${x - 22},${y} Z`} fill="none" stroke={SOFT} strokeWidth={2.2} />
        <circle cx={x} cy={y} r={6} fill={SOFT} />
      </g>
      {tick > 0 && (
        <g opacity={tick}>
          <circle cx={x} cy={y} r={17} fill={rgba(GREEN, 0.2)} stroke={GREEN} strokeWidth={2.5} />
          <path d={`M${x - 8},${y} L${x - 2},${y + 6} L${x + 9},${y - 6}`} fill="none" stroke={GREEN_LIT} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

function StampRow({ x, y, kinds, ps }: { x: number; y: number; kinds: ('real' | 'gen')[]; ps: number[] }) {
  return (
    <g>
      {kinds.map((k, i) => (
        <Stamp key={i} x={x - 56 + i * 28} y={y} r={12} kind={k} p={ps[i]} />
      ))}
    </g>
  );
}

function drawBlocks(ctx: CanvasRenderingContext2D, s: SceneState) {
  const T = s.get(scene.clock);
  const fakesIn = clamp01((T - t633 + 0.05) / 1.3);
  if (fakesIn <= 0) return;
  const blockOut = win(T, tL8, 0.5);
  if (blockOut >= 1) return;
  const n = Math.round(FAKES * fakesIn);
  const flyRaw = clamp01((T - tUneven) / 1.6);
  const linkP = clamp01((T - tLinked) / 1.1);
  const anchA = Math.min(win(T, tLinked - 0.3, 0.5), 1 - win(T, tL7 + 0.9, 0.6));
  // threads from fakes to anchors
  if (anchA > 0 && linkP > 0) {
    ctx.strokeStyle = rgba(CRIMSON_LIT, 0.55 * anchA);
    ctx.lineWidth = 1.2;
    LINKS.forEach(([f, a], k) => {
      const u = clamp01(linkP * 1.6 - k / LINKS.length * 0.6);
      if (u <= 0) return;
      const p0 = tile(FB, f);
      const p1 = tile(AB, a);
      const x0 = p0.x + 6;
      const y0 = p0.y + 3;
      const x1 = p1.x + 6;
      const y1 = p1.y + 3;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      const steps = 16;
      for (let j = 1; j <= Math.round(steps * u); j++) {
        const t = j / steps;
        const cx = (x0 + x1) / 2;
        const cy = Math.min(y0, y1) - 70;
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  }
  if (anchA > 0) {
    ctx.fillStyle = rgba('#f4efe6', 0.85 * anchA);
    for (let i = 0; i < ANCH; i++) {
      const p = tile(AB, i);
      ctx.fillRect(p.x, p.y, 13, 7);
    }
  }
  // the fakes: in the block, then flying into their bars
  for (let i = 0; i < n; i++) {
    const p = tile(FB, i);
    const f = FLY[i];
    const u = ease.move(clamp01((flyRaw - f.d) / 0.5));
    const tx = TX + f.u * TW * (BARS[f.row].p / 100) - 6;
    const ty = barY(f.row) + BAR_H / 2 - 3;
    const a = (1 - u * u) * (1 - blockOut);
    if (a <= 0.01) continue;
    ctx.fillStyle = rgba(BLUE, 0.9 * a);
    ctx.fillRect(lerp(p.x, tx, u), lerp(p.y, ty, u), 13, 7);
  }
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0: one big generated clip, people fooled ──
  const shrink = win(T, tL1, 1.0, ease.move);
  const mx = mainX(T);
  const big = { x: 430, y: 150, w: 420, h: 236 };
  const onTrack = { x: mx - CW / 2, y: LANE - CH / 2, w: CW, h: CH };
  const toBlock = win(T, tL6, 0.8, ease.move);
  const toPair = win(T, tL8 + 0.4, 1.1, ease.move);
  const pairGen = { x: 630, y: 184, w: 360, h: 203 };
  let G = {
    x: lerp(big.x, onTrack.x, shrink),
    y: lerp(big.y, onTrack.y, shrink),
    w: lerp(big.w, onTrack.w, shrink),
    h: lerp(big.h, onTrack.h, shrink),
  };
  const mainA = Math.min(win(T, 0, 0.5), 1 - toBlock) + toPair;
  if (toPair > 0) G = { x: lerp(BIN.x, pairGen.x, toPair), y: lerp(BIN.y, pairGen.y, toPair), w: lerp(CW, pairGen.w, toPair), h: lerp(CH, pairGen.h, toPair) };

  const eyesA = Math.min(win(T, 0.2, 0.5), 1 - win(T, tL1, 0.4));
  const hpA = Math.min(win(T, tHP, 0.5), 1 - win(T, tL1 + 2.5, 0.5));
  const hpSubA = Math.min(win(T, tIsolates, 0.5), 1 - win(T, tL1 + 2.5, 0.5));

  // ── line 1: the anchor arrives above, the track builds ──
  const anchorIn = win(T, tBeside - 0.1, 0.9, ease.move);
  const pairAnchor = { x: 120, y: 184, w: 360, h: 203 };
  let A = { x: mx - CW / 2, y: RAIL - CH / 2, w: CW, h: CH };
  const anchorX = lerp(-140, A.x, anchorIn);
  A = { ...A, x: anchorX };
  if (toPair > 0) A = { x: lerp(BIN.x, pairAnchor.x, toPair), y: lerp(RAIL - CH / 2, pairAnchor.y, toPair), w: lerp(CW, pairAnchor.w, toPair), h: lerp(CH, pairAnchor.h, toPair) };
  const threadP = win(T, tMatched, 0.8, ease.draw);
  const idA = Math.min(win(T, tPairing, 0.5), 1 - win(T, tL6, 0.4));
  const trackA = Math.min(win(T, tL1 + 2.2, 1.0), 1 - win(T, tL6, 0.6));
  const binLabelA = trackA;

  // gates: stage 1 lit on "Three", stage 2 appears on "Two more"
  const gateIn = (i: number) => (i < 3 ? win(T, tL1 + 2.2 + i * 0.2, 0.6) : win(T, tTwo + (i - 3) * 0.25, 0.6, ease.pop));
  const flashOf = (i: number) => {
    let g = blip(T, MAIN_STAMPS[i], 0.8);
    let r = 0;
    if (i === 4) r = blip(T, tSingle, 1.0);
    return { g, r };
  };
  const stage1A = Math.min(win(T, tThree, 0.5), trackA);
  const all3A = Math.min(win(T, tEach, 0.5), trackA);
  const passA = Math.min(win(T, tL2end - 0.2, 0.5), 1 - win(T, tL6, 0.5));
  const stage2A = Math.min(win(T, tTwo, 0.5), trackA);
  const stampP = (i: number) => win(T, MAIN_STAMPS[i] - 0.05, 0.35);

  // ── line 4: a second clip, ejected ──
  const dropIn = ease.enter(clamp01((T - tL4 + 0.1) / 0.6));
  const hitP = ease.move(clamp01((T - (tSingle - 0.35)) / 0.35));
  const ejectP = clamp01((T - tEjects) / 1.4);
  const secondA = dropIn > 0 ? 1 - win(T, tEjects + 1.1, 0.3) : 0;
  const sx = lerp(905, 922, hitP) + ejectP * 160;
  const sy = lerp(-80, LANE, dropIn) + ejectP * ejectP * 520 - Math.sin(ejectP * Math.PI) * 40;
  const srot = ejectP * 110;
  const tallyA = Math.min(win(T, tFour, 0.5), 1 - win(T, tL5 + 1.6, 0.5));
  const unsureA = Math.min(win(T, tFour + 0.6, 0.5), 1 - win(T, tL5 + 1.6, 0.5));
  const fiveA = Math.min(win(T, tAllFive, 0.5), 1 - win(T, tL6, 0.5));

  // ── line 6: the 633 ──
  const countA = Math.min(win(T, t633 - 0.05, 0.4), 1 - win(T, tL7 + 0.9, 0.5));
  const count = Math.round(FAKES * clamp01((T - t633 + 0.05) / 1.3));
  const ratioA = Math.min(win(T, t633 + 1.3, 0.5), 1 - win(T, tL7 + 0.9, 0.5));
  const anchCountA = Math.min(win(T, tLinked - 0.3, 0.5), 1 - win(T, tL7 + 0.9, 0.5));
  const binToBlock = { x: lerp(BIN.x, FB.x - 8, toBlock), y: lerp(BIN.y, FB.y - 8, toBlock), w: lerp(BIN.w, COLS * 16 + 13, toBlock), h: lerp(BIN.h, 24 * 10 + 13, toBlock) };
  const binA = Math.min(trackA + toBlock, 1 - win(T, tUneven, 0.6));

  // ── line 7: nine bars ──
  const growRaw = clamp01((T - tUneven - 0.4) / 1.6);
  const grow = (r: number) => ease.move(stag(growRaw, r, 9, 3));
  const barsOut = 1 - win(T, tL8, 0.7, ease.move);
  const labelsA = Math.min(win(T, t68 - 0.05, 0.5), barsOut);
  const klingHi = win(T, t68 - 0.05, 0.4);
  const omniHi = win(T, t39 - 0.05, 0.4);
  const ksHi = win(T, tKS, 0.4);
  const halfA = Math.min(win(T, tHalf - 0.05, 0.5), barsOut);
  const pooledA = Math.min(win(T, tPooled, 0.5), barsOut);

  // ── line 8: the pair under the lens ──
  const lensIn = win(T, tDetector - 0.05, 1.2, ease.move);
  const beatA = win(T, tFivePerson, 0.6);
  const sweep = Math.sin((T - tDetector) * 0.9) * 26;

  const stampXY = { x: G.x + G.w / 2, y: G.y + G.h + (toPair > 0 ? lerp(19, 38, toPair) : 19) };
  const stampScale = toPair > 0 ? lerp(1, 1.9, toPair) : 1;

  return (
    <g>
      <StormDefs id={ID} />

      {/* ═════ the track ═════ */}
      {trackA > 0 && (
        <g opacity={trackA}>
          <line x1={120} x2={BIN.x} y1={LANE + CH / 2 + 4} y2={LANE + CH / 2 + 4} stroke={SOFT} strokeOpacity={0.25} strokeWidth={2} />
          <line x1={120} x2={BIN.x + BIN.w / 2} y1={RAIL - CH / 2 - 6} y2={RAIL - CH / 2 - 6} stroke={WHITE} strokeOpacity={0.18} strokeWidth={2} strokeDasharray="2 6" />
          {GATES.map((gx, i) => {
            const a = gateIn(i);
            if (a <= 0) return null;
            const { g, r } = flashOf(i);
            const base = i < 3 ? '#8796b3' : VIOLET;
            const col = r > 0 ? mix(base, RED_LIT, r) : mix(base, GREEN_LIT, g);
            return (
              <g key={i} opacity={a}>
                <rect x={gx - 5} y={LANE - 70} width={10} height={140} rx={5} fill={col} opacity={0.35 + 0.65 * Math.max(g, r)} />
                <rect x={gx - 1.5} y={LANE - 70} width={3} height={140} rx={1.5} fill={col} />
                <Face x={gx} y={LANE - 96} color={i < 3 ? SOFT : VIOLET} lit={Math.max(g, r)} />
              </g>
            );
          })}
          {/* the bin */}
        </g>
      )}
      {binA > 0 && (
        <g opacity={binA}>
          <rect x={binToBlock.x} y={binToBlock.y} width={binToBlock.w} height={binToBlock.h} rx={14} fill={rgba(BLUE, 0.08)} stroke={BLUE_LIT} strokeWidth={2} />
          <rect x={binToBlock.x + 10} y={binToBlock.y + 2} width={binToBlock.w - 20} height={2} fill="#ffffff" opacity={0.15} />
        </g>
      )}
      <Label x={BIN.x + BIN.w / 2} y={BIN.y + BIN.h + 36} size={26} anchor="middle" color={WHITE} weight={800} opacity={binLabelA} spacing={1}>
        HUMAN PROOF
      </Label>
      <Label x={450} y={460} size={26} anchor="middle" color={INK} weight={700} opacity={stage1A}>
        STAGE 1: 3 reviewers
      </Label>
      <Label x={450} y={492} size={24} anchor="middle" color={GREEN_LIT} weight={600} opacity={all3A}>
        all 3 must say REAL
      </Label>
      <Label x={905} y={460} size={26} anchor="middle" color={VIOLET} weight={700} opacity={stage2A}>
        STAGE 2
      </Label>
      <Label x={905} y={492} size={24} anchor="middle" color={VIOLET} weight={600} opacity={stage2A}>
        2 more reviewers
      </Label>
      {passA > 0 && (
        <text x={80} y={112} fontSize={24} fontFamily={ui} opacity={passA}>
          <tspan fontSize={60} fontWeight={800} fill={INK}>1,080</tspan>
          <tspan dx={12} fill={SOFT} fontWeight={600}>clips pass stage 1</tspan>
        </text>
      )}

      {/* ═════ the 633 and their anchors (canvas) ═════ */}
      <CanvasLayer state={s} draw={drawBlocks} />
      {countA > 0 && (
        <text x={FB.x} y={128} fontSize={24} fontFamily={ui} opacity={countA}>
          <tspan fontSize={72} fontWeight={800} fill={BLUE_LIT}>{count}</tspan>
          <tspan dx={14} fill={SOFT} fontWeight={600}>in Human Proof</tspan>
        </text>
      )}
      <Label x={FB.x} y={FB.y + 286} size={30} color={INK} weight={700} opacity={ratioA}>
        58.6% of 1,080 candidates
      </Label>
      {anchCountA > 0 && (
        <text x={AB.x} y={153} fontSize={24} fontFamily={ui} opacity={anchCountA}>
          <tspan fontSize={72} fontWeight={800} fill={WHITE}>511</tspan>
          <tspan dx={14} fill={SOFT} fontWeight={600}>real anchors</tspan>
        </text>
      )}

      {/* ═════ line 7: nine bars, how much of each source survived ═════ */}
      {BARS.map((b, r) => {
        const g = grow(r);
        if (g <= 0 || barsOut <= 0) return null;
        const y = barY(r);
        const hi = r === 0 ? Math.max(klingHi, ksHi) : r === 1 ? ksHi : r === 8 ? omniHi : 0;
        const fillW = TW * (b.p / 100) * g;
        const fill = mix('#3d74b8', BLUE_LIT, hi * 0.7);
        return (
          <g key={b.name} opacity={barsOut}>
            <rect x={TX} y={y} width={TW * g} height={BAR_H} rx={4} fill="none" stroke={SOFT} strokeOpacity={0.35} strokeDasharray="4 4" />
            <rect x={TX} y={y} width={fillW} height={BAR_H} rx={4} fill={fill} />
            <rect x={TX} y={y} width={fillW} height={2} fill="#dbeaff" opacity={0.5} />
            <text y={y + 21} fontSize={22} fontFamily={ui} fontWeight={600}>
              <tspan x={NAME_X} textAnchor="end" fill={mix(INK, BLUE_LIT, 0.35)} fillOpacity={clamp01(g * 2)}>
                {b.name}
              </tspan>
              <tspan x={TX + TW + 14} textAnchor="start" fill={SOFT} fillOpacity={labelsA} fontFamily={mono} fontSize={20}>
                {`${b.c}→${b.s}`}
              </tspan>
              <tspan x={TX + TW + 120} textAnchor="start" fill={hi > 0 ? WHITE : INK} fillOpacity={labelsA} fontWeight={800}>
                {`${b.p.toFixed(1)}%`}
              </tspan>
            </text>
          </g>
        );
      })}
      {halfA > 0 && (
        <g opacity={halfA}>
          <path d={`M${TX + TW + 196},${barY(0)} q10,0 10,10 v${(barY(1) - barY(0) + BAR_H) / 2 - 20} q0,10 10,10 q-10,0 -10,10 v${(barY(1) - barY(0) + BAR_H) / 2 - 20} q0,10 -10,10`} fill="none" stroke={BLUE_LIT} strokeWidth={2.5} />
          <Label x={TX + TW + 226} y={barY(0) + 24} size={26} color={WHITE} weight={800}>
            half the set
          </Label>
          <Label x={TX + TW + 226} y={barY(0) + 52} size={22} color={SOFT} weight={600}>
            Kling + Seedance2.0
          </Label>
          <Label x={TX + TW + 226} y={barY(0) + 86} size={30} color={BLUE_LIT} weight={800}>
            = 50.4%
          </Label>
        </g>
      )}
      <Label x={TX} y={barY(8) + 80} size={28} color={INK} weight={700} opacity={pooledA}>
        main score: all 633 pairs in one pool
      </Label>

      {/* ═════ the pair: anchor on the rail, clip on the track ═════ */}
      {mainA > 0.001 && (
        <g opacity={clamp01(mainA)}>
          {anchorIn > 0 && (
            <Thread x1={A.x + A.w / 2} y1={A.y + A.h + 4} x2={G.x + G.w / 2} y2={G.y} p={threadP} sag={0} width={2.5} opacity={1 - toPair} />
          )}
          {toPair > 0 && <Thread x1={A.x + A.w} y1={A.y + A.h / 2} x2={G.x} y2={G.y + G.h / 2} p={toPair} sag={0.05} width={3} />}
          {anchorIn > 0 && <AnchorFrame id={ID} name="a" x={A.x} y={A.y} w={A.w} h={A.h} t={T} film={A.w > 160} />}
          <GenFrame id={ID} name="g" x={G.x} y={G.y} w={G.w} h={G.h} t={T} variant={7} />
          {idA > 0 && (
            <Label x={A.x + A.w / 2} y={A.y - 14} size={20} anchor="middle" family={mono} color={CRIMSON_LIT} weight={500} opacity={idA}>
              scene_003
            </Label>
          )}
          <g transform={`translate(${stampXY.x},${stampXY.y}) scale(${stampScale}) translate(${-stampXY.x},${-stampXY.y})`}>
            <StampRow x={stampXY.x} y={stampXY.y} kinds={['real', 'real', 'real', 'real', 'real']} ps={MAIN_STAMPS.map((_, i) => stampP(i))} />
          </g>
        </g>
      )}
      <Label x={620} y={RAIL - CH / 2 - 40} size={24} anchor="middle" color={CRIMSON_LIT} weight={700} opacity={Math.min(win(T, tNever, 0.5), 1 - win(T, tThree + 1.5, 0.5))}>
        same ID, all the way through
      </Label>

      {/* line 0's eyes and name */}
      {eyesA > 0 && (
        <g opacity={eyesA}>
          {[0, 1, 2, 3, 4].map((k) => (
            <Eye key={k} x={500 + k * 70} y={104} tick={win(T, tFool + k * 0.18, 0.4)} />
          ))}
        </g>
      )}
      <Label x={880} y={250} size={40} color={WHITE} weight={800} opacity={hpA} spacing={1}>
        HUMAN PROOF
      </Label>
      <Label x={880} y={292} size={26} color={SOFT} weight={500} opacity={hpSubA}>
        fakes that people
      </Label>
      <Label x={880} y={324} size={26} color={SOFT} weight={500} opacity={hpSubA}>
        keep calling real
      </Label>

      {/* ═════ line 4: the second clip ═════ */}
      {secondA > 0 && (
        <g opacity={secondA} transform={`rotate(${srot},${sx},${sy})`}>
          <GenFrame id={ID} name="g2" x={sx - CW / 2} y={sy - CH / 2} w={CW} h={CH} t={T} variant={3} />
          <StampRow x={sx} y={sy + CH / 2 + 18} kinds={['real', 'real', 'real', 'real', 'gen']} ps={[1, 1, 1, 1, win(T, tSingle - 0.05, 0.35)]} />
        </g>
      )}
      {tallyA > 0 && (
        <text x={1010} y={84} fontSize={28} fontFamily={ui} fontWeight={800} textAnchor="middle" opacity={tallyA}>
          <tspan fill={GREEN_LIT}>4 REAL</tspan>
          <tspan fill={INK}> + </tspan>
          <tspan fill={RED_LIT}>1 GENERATED</tspan>
          <tspan fill={INK}> = out</tspan>
        </text>
      )}
      <Label x={1010} y={116} size={22} anchor="middle" color={SOFT} weight={600} opacity={unsureA}>
        Uncertain also counts as out
      </Label>
      <Label x={1010} y={96} size={30} anchor="middle" color={GREEN_LIT} weight={800} opacity={fiveA}>
        5 of 5 say REAL
      </Label>

      {/* ═════ line 8: the detector's lens ═════ */}
      {lensIn > 0 && (
        <g transform={`translate(${lerp(1400, 810 + sweep, lensIn)},${lerp(300, 286, lensIn)})`}>
          <line x1={78} y1={78} x2={150} y2={150} stroke={SOFT} strokeWidth={16} strokeLinecap="round" />
          <circle r={112} fill={rgba('#cfe6ff', 0.06)} stroke={SOFT} strokeWidth={8} />
          <circle r={104} fill="none" stroke="#ffffff" strokeOpacity={0.2} strokeWidth={2} />
          <path d="M-70,-55 A90,90 0 0 1 -20,-92" fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
      <Label x={lerp(1400, 1010 + sweep, lensIn)} y={470} size={30} color={INK} weight={700} opacity={lensIn}>
        detector
      </Label>
      <Label x={640} y={120} size={36} anchor="middle" color={WHITE} weight={800} opacity={beatA}>
        scored on these 633, each with its anchor
      </Label>
      <Label x={810} y={496} size={26} anchor="middle" color={GREEN_LIT} weight={700} opacity={Math.min(beatA, 1)}>
        5 of 5 people said REAL
      </Label>
      <Label x={1146} y={236} size={62} anchor="middle" color={RED_LIT} weight={800} opacity={win(T, t475, 0.4)}>
        47.5%
      </Label>
      <Label x={1146} y={272} size={22} anchor="middle" color={INK} weight={600} opacity={win(T, tSeven, 0.5)}>
        mean AUC, seven
      </Label>
      <Label x={1146} y={300} size={22} anchor="middle" color={INK} weight={600} opacity={win(T, tSeven, 0.5)}>
        traditional detectors
      </Label>
      <Label x={1146} y={340} size={22} anchor="middle" color={SOFT} weight={600} opacity={win(T, tCoin, 0.5)}>
        50% = a coin toss
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
