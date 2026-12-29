// The Anchor Test, chapter 2: one prediction row passes a gate, locks onto its real anchor, pours into nine stacks of
// different heights, and the stacks' votes go from a pooled ring (slices as large as their clip counts) to nine equal
// slices: one source, one vote. Then the coverage bar: 11,579 of 16,056 pairs.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE,
  BLUE_LIT,
  CRIMSON,
  CRIMSON_LIT,
  DIM,
  GREEN_LIT,
  INK,
  Label,
  Pin,
  RED,
  RED_LIT,
  SOURCES,
  SOFT,
  Spark,
  StormDefs,
  GenFrame,
  Thread,
  WHITE,
  blip,
  clamp01,
  fmt,
  lerp,
  mix,
  mono,
  rgba,
  stag,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'ra-bench-anchor-test-2';

// ── when ───────────────────────────────────────────────────────────────────
const tRow = voice.on(0, 'prediction row');
const tIdentity = voice.on(0, 'identity');
const tScore = voice.on(0, 'score');
const tDecision = voice.on(0, 'decision');
const tL1 = voice.at(1);
const tRejects = voice.on(1, 'rejects');
const tDup = voice.on(1, 'duplicate');
const tMissing = voice.on(1, 'missing');
const tNonFinite = voice.on(1, 'non-finite');
const tL2 = voice.at(2);
const tValid = voice.on(2, 'valid');
const tReal = voice.on(2, 'real anchor');
const tSameId = voice.on(2, 'same normalized');
const tNine = voice.on(3, 'nine sources');
const tDifferent = voice.on(3, 'different numbers');
const tPooled = voice.on(3, 'pooled');
const tLarger = voice.on(3, 'larger sources');
const tL4 = voice.at(4);
const tComputes = voice.on(4, 'computes');
const tAuc = voice.on(4, 'AUC');
const tFifty = voice.on(4, 'fifty');
const tMean = voice.on(5, 'arithmetic mean');
const tNineRes = voice.on(5, 'nine source-level');
const tVote = voice.on(5, 'One source');
const tL6 = voice.at(6);
const tEleven = voice.on(6, 'eleven');
const tReproducible = voice.on(6, 'reproducible');
const tFull = voice.on(6, 'Full coverage');
const tSixteen = voice.on(6, 'sixteen');
const tL7 = voice.at(7);
const tChange = voice.on(7, 'change the rows');
const tSourceEqual = voice.on(7, 'source-equal');
const tKeeps = voice.on(7, 'keeps the comparison');

// ── data ───────────────────────────────────────────────────────────────────
const TOTAL = SOURCES.reduce((a, s) => a + s.count, 0); // 16,056
const PUBLIC = 11579;
const GEN_ID = 'kling_v3::L1-01_L2-01a_0003__scene_003';
const REAL_ID = 'real::L1-01_L2-01a_0003__scene_003';
const SHORT_ID = 'kling_v3::…scene_003';

// ── where ──────────────────────────────────────────────────────────────────
const NAME_X = 250;
const BX = 268;
const BW = 520; // 1,830 clips
const rowY = (r: number) => 78 + r * 44;
const BH = 30;
const GAUGE_X = 884;
const RC: [number, number] = [1068, 286];
const R1 = 150;
const R0 = 96;
const GATE_X = 640;
const LB = { x: 80, y: 270, w: 740, h: 58 };

// pooled slices: as large as their clip counts; equal slices: 40° each
const CUM: number[] = [];
SOURCES.reduce((a, s) => (CUM.push(a), a + s.count), 0);
const SEG_X: number[] = CUM.map((c) => LB.x + (c / TOTAL) * LB.w);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function annulus(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)} A${r1},${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/** a field in a prediction row: header above, value below */
function Field({ x, y, head, value, size, color, family = mono, opacity = 1, anchor = 'start' }: { x: number; y: number; head: string; value: string; size: number; color: string; family?: string; opacity?: number; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <g>
      <Label x={x} y={y - 34} size={20} family={mono} color={DIM} weight={500} anchor={anchor}>
        {head}
      </Label>
      <Label x={x} y={y} size={size} family={family} color={color} weight={600} anchor={anchor} opacity={opacity}>
        {value}
      </Label>
    </g>
  );
}

/** a compact row: id, score, prediction */
function MiniRow({ x, y, id, score, pred, idColor = INK, scoreColor = INK, opacity = 1, stroke = BLUE, empty = false }: { x: number; y: number; id: string; score: string; pred: string; idColor?: string; scoreColor?: string; opacity?: number; stroke?: string; empty?: boolean }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - 28} width={520} height={56} rx={10} fill="#141b2a" stroke={stroke} strokeOpacity={0.8} strokeWidth={1.6} />
      <rect x={x + 1} y={y - 27} width={518} height={2} rx={1} fill="#ffffff" opacity={0.08} />
      <Label x={x + 16} y={y + 8} size={22} family={mono} color={idColor} weight={500}>
        {id}
      </Label>
      {empty ? (
        <g>
          <rect x={x + 300} y={y - 15} width={80} height={30} rx={5} fill="none" stroke={RED_LIT} strokeDasharray="5 4" strokeWidth={1.5} />
          <rect x={x + 396} y={y - 15} width={108} height={30} rx={5} fill="none" stroke={RED_LIT} strokeDasharray="5 4" strokeWidth={1.5} />
        </g>
      ) : (
        <g>
          <Label x={x + 340} y={y + 8} size={22} family={mono} color={scoreColor} weight={600} anchor="middle">
            {score}
          </Label>
          <Label x={x + 450} y={y + 8} size={22} family={ui} color={pred === 'generated' ? BLUE_LIT : WHITE} weight={600} anchor="middle">
            {pred}
          </Label>
        </g>
      )}
    </g>
  );
}

function Gauge({ x, y, r = 16, opacity = 1 }: { x: number; y: number; r?: number; opacity?: number }) {
  if (opacity <= 0.001) return null;
  const ticks = [0, 1, 2, 3, 4];
  return (
    <g opacity={opacity}>
      <path d={`M${x - r},${y} A${r},${r} 0 0 1 ${x + r},${y}`} fill="none" stroke={SOFT} strokeWidth={2.4} strokeLinecap="round" />
      {ticks.map((k) => {
        const a = Math.PI + (k / 4) * Math.PI;
        return <line key={k} x1={x + Math.cos(a) * r * 0.62} y1={y + Math.sin(a) * r * 0.62} x2={x + Math.cos(a) * r * 0.86} y2={y + Math.sin(a) * r * 0.86} stroke={SOFT} strokeWidth={1.4} />;
      })}
      <circle cx={x} cy={y} r={2.6} fill={SOFT} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0: the big card ────────────────────────────────────────────────
  const cardA = Math.min(win(T, 0, 0.5), 1 - win(T, tL1, 0.5));
  const fId = win(T, tIdentity - 0.05, 0.45);
  const fScore = win(T, tScore - 0.05, 0.45);
  const fPred = win(T, tDecision - 0.05, 0.45);
  const cardY = 212;
  const exA = (f: number) => Math.min(f, 1 - win(T, tL1, 0.5));
  const exampleA = Math.min(win(T, tRow, 0.5), 1 - win(T, tL1, 0.4));

  // ── line 1: the gate ────────────────────────────────────────────────────
  const gateA = Math.min(win(T, tL1 + 0.2, 0.5), 1 - win(T, tL2 + 1.0, 0.5));
  const madeUpA = Math.min(win(T, tL1 + 0.3, 0.5), 1 - win(T, tNine, 0.4));
  // the good row: from card position to the gate's left, through the gate, to the right
  const goodIn = win(T, tL1, 0.9, ease.move);
  const goodThrough = win(T, tRejects - 0.05, 0.9, ease.move);
  const toPair = win(T, tL2 + 1.0, 1.0, ease.move);
  const goodX = lerp(lerp(lerp(380, 80, goodIn), 700, goodThrough), 200, toPair);
  const goodY = lerp(270, 214, toPair);
  const goodMiniA = Math.min(win(T, tL1 + 0.2, 0.4), 1 - win(T, tL2 + 1.0, 0.3));
  const passFlash = blip(T, tRejects + 0.35, 0.8);
  // three bad rows, each hitting the gate on its word, bouncing back to a slot on the left
  const BAD = [
    { t: tDup, slot: 130, id: SHORT_ID, score: '0.540', pred: '', tag: 'duplicate ID', idColor: RED_LIT, scoreColor: INK, empty: false },
    { t: tMissing, slot: 270, id: 'runway::…scene_003', score: '', pred: '', tag: 'missing output', idColor: INK, scoreColor: INK, empty: true },
    { t: tNonFinite, slot: 410, id: 'ltx_seed0::…scene_003', score: 'NaN', pred: 'real', tag: 'not a finite number', idColor: INK, scoreColor: RED_LIT, empty: false },
  ];
  const badOut = 1 - win(T, tL2 + 1.0, 0.5);
  const rejectFlash = BAD.reduce((a, b) => a + blip(T, b.t, 0.7), 0);

  // ── line 2: the pair ────────────────────────────────────────────────────
  const pairA = Math.min(win(T, tL2 + 1.6, 0.5), 1 - win(T, tNine, 0.5));
  const realIn = win(T, tReal - 0.05, 1.0, ease.move);
  const lockP = win(T, tSameId - 0.05, 0.9, ease.draw);
  const pairCollapse = win(T, tNine, 0.7, ease.move);

  // ── line 3: nine stacks ─────────────────────────────────────────────────
  const growRaw = clamp01((T - tNine) / 1.8);
  const grow = (i: number) => ease.move(stag(growRaw, i, 9, 3));
  const concat = win(T, tL6, 1.3, ease.move);
  const stackNamesA = 1 - win(T, tL6, 0.4);
  const countA = (i: number) => Math.min(clamp01(grow(i) * 1.5), stackNamesA);
  const shortA = Math.min(win(T, tDifferent + 0.4, 0.5), 1 - win(T, tL4 + 1.2, 0.5));

  // pooled ring, then equal ring
  const poolA = Math.min(win(T, tPooled, 0.8, ease.move), 1 - win(T, tL4, 0.6));
  const pullA = Math.min(win(T, tLarger, 0.5), 1 - win(T, tL4 + 0.6, 0.5));
  const spin = T * 2.5 * (Math.PI / 180);

  // ── line 4: one gauge per source ────────────────────────────────────────
  const gaugeRaw = clamp01((T - tComputes) / 4.4);
  const gaugeIn = (i: number) => stag(gaugeRaw, i, 9, 1.5);
  const ownA = Math.min(win(T, tComputes, 0.5), 1 - win(T, tMean, 0.4));
  const flyRaw = clamp01((T - tMean) / 1.6);
  const fly = (i: number) => ease.move(stag(flyRaw, i, 9, 2));
  const laneA = Math.min(win(T, tComputes, 0.5), 1 - win(T, tL6, 0.4));

  // ── line 5: the equal ring ──────────────────────────────────────────────
  const meanTextA = win(T, tNineRes, 0.5);
  const voteA = win(T, tVote - 0.05, 0.5, ease.pop);

  // ── line 6 & 7: coverage ────────────────────────────────────────────────
  const mergeA = win(T, tL6 + 1.3, 0.5); // separators leave: one bar of all pairs
  const pubFill = win(T, tEleven, 1.3, ease.move);
  const pubA = Math.min(win(T, tEleven, 0.5), 1);
  const whyA = Math.min(win(T, tReproducible, 0.5), 1 - win(T, tChange, 0.5));
  const fullLabelA = win(T, tFull, 0.5);
  const fullNumA = win(T, tSixteen - 0.05, 0.5);
  // the rows scored change: full → public-media → full
  const shrinkRows = win(T, tChange - 0.05, 0.9, ease.move) * (1 - win(T, tKeeps + 0.6, 0.9, ease.move));
  const ruleA = win(T, tSourceEqual, 0.5);
  const neqA = win(T, tKeeps, 0.5);
  const ringGlow = blip(T, tSourceEqual + 0.2, 1.4);

  return (
    <g>
      <StormDefs id={ID} />

      {/* ═════ line 0: the prediction row, large ═════ */}
      {cardA > 0 && (
        <g opacity={cardA}>
          <ellipse cx={640} cy={cardY + 150} rx={560} ry={22} fill="#000" opacity={0.35} />
          <rect x={100} y={cardY} width={1080} height={128} rx={18} fill="url(#ra-bench-anchor-test-2-card)" stroke={BLUE} strokeOpacity={0.7} strokeWidth={2} />
          <rect x={118} y={cardY + 1.5} width={1044} height={2} rx={1} fill="#ffffff" opacity={0.18} />
          <GenFrame id={ID} name="card" x={122} y={cardY + 36} w={96} h={54} t={T} variant={6} />
          {[700, 950].map((x) => (
            <line key={x} x1={x} x2={x} y1={cardY + 18} y2={cardY + 110} stroke="#ffffff" strokeOpacity={0.1} strokeWidth={1.5} />
          ))}
          <Field x={240} y={cardY + 84} head="item_id" value={GEN_ID} size={20} color={INK} opacity={fId} />
          <Field x={825} y={cardY + 88} head="fake_score" value="0.891" size={40} color={INK} opacity={fScore} anchor="middle" />
          <Field x={1065} y={cardY + 86} head="prediction" value="generated" size={28} family={ui} color={BLUE_LIT} opacity={fPred} anchor="middle" />
          <Label x={470} y={cardY + 176} size={24} color={SOFT} weight={500} anchor="middle" opacity={exA(fId)}>
            which video
          </Label>
          <Label x={825} y={cardY + 176} size={24} color={SOFT} weight={500} anchor="middle" opacity={exA(fScore)}>
            higher =
          </Label>
          <Label x={825} y={cardY + 206} size={24} color={SOFT} weight={500} anchor="middle" opacity={exA(fScore)}>
            more likely generated
          </Label>
          <Label x={1065} y={cardY + 176} size={24} color={SOFT} weight={500} anchor="middle" opacity={exA(fPred)}>
            real or generated
          </Label>
        </g>
      )}
      <defs>
        <linearGradient id="ra-bench-anchor-test-2-card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2638" />
          <stop offset="1" stopColor="#111724" />
        </linearGradient>
      </defs>
      <Label x={1180} y={cardY - 18} size={22} color={DIM} weight={500} anchor="end" opacity={exampleA}>
        an example row
      </Label>
      <Label x={640} y={64} size={22} color={DIM} weight={500} anchor="middle" opacity={madeUpA}>
        made-up example rows
      </Label>

      {/* ═════ line 1: the gate ═════ */}
      {gateA > 0 && (
        <g opacity={gateA}>
          <rect x={GATE_X - 9} y={96} width={18} height={368} rx={9} fill="#0e1422" stroke={SOFT} strokeOpacity={0.5} strokeWidth={1.5} />
          <rect x={GATE_X - 3} y={104} width={6} height={352} rx={3} fill={mix('#6b7a96', passFlash > rejectFlash ? GREEN_LIT : RED_LIT, Math.max(passFlash, rejectFlash))} opacity={0.55 + 0.45 * Math.max(passFlash, rejectFlash)} />
          {Array.from({ length: 9 }, (_, k) => {
            const yy = 110 + ((k * 40 + T * 30) % 340);
            return <rect key={k} x={GATE_X - 3} y={yy} width={6} height={8} rx={2} fill="#ffffff" opacity={0.25} />;
          })}
          <circle cx={GATE_X} cy={96} r={7} fill={SOFT} />
          <circle cx={GATE_X} cy={464} r={7} fill={SOFT} />
          <Label x={GATE_X} y={500} size={24} color={SOFT} weight={600} anchor="middle">
            evaluator
          </Label>
        </g>
      )}
      {/* the bad rows */}
      {badOut > 0 &&
        BAD.map((b, k) => {
          const travel = clamp01((T - (b.t - 0.65)) / 0.65); // arrives on its word
          if (travel <= 0) return null;
          const back = win(T, b.t, 0.8, ease.move);
          const hit = ease.enter(travel);
          const x = lerp(-540, GATE_X - 548, hit) - back * 40;
          const y = lerp(270, b.slot, back);
          const tagA = win(T, b.t + 0.05, 0.4);
          return (
            <g key={k} opacity={badOut}>
              <MiniRow x={x} y={y} id={b.id} score={b.score} pred={b.pred} idColor={b.idColor} scoreColor={b.scoreColor} stroke={RED} empty={b.empty} />
              {tagA > 0 && (
                <g opacity={tagA}>
                  <Label x={x + 16} y={y - 40} size={22} color={RED_LIT} weight={700}>
                    ✕ {b.tag}
                  </Label>
                </g>
              )}
            </g>
          );
        })}
      {/* the good row */}
      <MiniRow x={goodX} y={goodY} id={SHORT_ID} score="0.891" pred="generated" opacity={goodMiniA} />
      {goodMiniA > 0 && goodThrough > 0.6 && (
        <Label x={goodX + 16} y={goodY - 40} size={22} color={GREEN_LIT} weight={700} opacity={Math.min(goodMiniA, clamp01((goodThrough - 0.6) * 3))}>
          ✓ valid
        </Label>
      )}

      {/* ═════ line 2: the generated row locks onto its real anchor ═════ */}
      {pairA > 0 && (
        <g opacity={pairA} transform={`translate(${lerp(200, BX, pairCollapse)},${lerp(270, rowY(4) + 15, pairCollapse)}) scale(${lerp(1, 0.25, pairCollapse)}) translate(-200,-270)`}>
          {/* generated row */}
          <rect x={200} y={182} width={880} height={64} rx={12} fill="#141b2a" stroke={BLUE} strokeWidth={2} strokeDasharray="10 6" />
          <Spark x={1080} y={182} r={12} />
          <text x={760} y={222} fontSize={24} fontFamily={mono} textAnchor="end" fontWeight={500} fill={INK}>
            <tspan fill={BLUE_LIT}>kling_v3::</tspan>
            <tspan>L1-01_L2-01a_0003__scene_003</tspan>
          </text>
          <Label x={840} y={222} size={24} family={mono} color={INK} weight={600} anchor="middle">0.891</Label>
          <Label x={970} y={222} size={24} color={BLUE_LIT} weight={600} anchor="middle">generated</Label>
          {/* real row */}
          <g transform={`translate(${lerp(560, 0, realIn)},0)`} opacity={clamp01(realIn * 2)}>
            <rect x={200} y={300} width={880} height={64} rx={12} fill="#1a1712" stroke={WHITE} strokeWidth={2} />
            <Pin x={200} y={300} r={15} />
            <text x={760} y={340} fontSize={24} fontFamily={mono} textAnchor="end" fontWeight={500} fill={INK}>
              <tspan fill={WHITE}>real::</tspan>
              <tspan>L1-01_L2-01a_0003__scene_003</tspan>
            </text>
            <Label x={840} y={340} size={24} family={mono} color={INK} weight={600} anchor="middle">0.127</Label>
            <Label x={970} y={340} size={24} color={WHITE} weight={600} anchor="middle">real</Label>
          </g>
          {/* the shared identity, underlined, joined by the thread */}
          {lockP > 0 && (
            <g>
              <rect x={760 - 28 * 14.45} y={230} width={28 * 14.45 * lockP} height={3} fill={CRIMSON_LIT} />
              <rect x={760 - 28 * 14.45} y={348} width={28 * 14.45 * lockP} height={3} fill={CRIMSON_LIT} />
              <Thread x1={560} y1={234} x2={560} y2={348} p={lockP} sag={0} width={3} />
              <circle cx={560} cy={234} r={4} fill={CRIMSON_LIT} opacity={lockP} />
              <circle cx={560} cy={348} r={4} fill={CRIMSON_LIT} opacity={lockP} />
            </g>
          )}
        </g>
      )}
      <Label x={560} y={428} size={30} color={CRIMSON_LIT} weight={700} anchor="middle" opacity={Math.min(win(T, tSameId, 0.5), 1 - win(T, tNine, 0.4))}>
        same norm_clip_id
      </Label>
      <Label x={560} y={466} size={24} color={SOFT} weight={500} anchor="middle" opacity={Math.min(win(T, tSameId + 0.4, 0.5), 1 - win(T, tNine, 0.4))}>
        generated row + its real anchor
      </Label>

      {/* ═════ line 3: nine stacks of rows ═════ */}
      {SOURCES.map((src, i) => {
        const g = grow(i);
        if (g <= 0) return null;
        const len = (src.count / 1830) * BW * g;
        // where it sits now: its own row, or its stretch of the one long bar
        const x = lerp(BX, SEG_X[i], concat);
        const w = lerp(len, (src.count / TOTAL) * LB.w, concat);
        const y = lerp(rowY(i), LB.y, concat);
        const h = lerp(BH, LB.h, concat);
        const isSeed = src.key === 'seedance2';
        const fade = 1 - win(T, tL6 + 1.3, 0.01); // the merged bar takes over
        if (fade <= 0) return null;
        return (
          <g key={src.key}>
            <rect x={x} y={y} width={w} height={h} rx={3} fill={rgba(BLUE, 0.55)} />
            <rect x={x} y={y} width={w} height={2} fill="#dbeaff" opacity={0.5} />
            {Array.from({ length: Math.floor(w / 10) }, (_, k) => (
              <rect key={k} x={x + 10 * (k + 1)} y={y + 3} width={1} height={h - 6} fill="#060c18" opacity={0.4} />
            ))}
            {g < 1 && <rect x={x + w - 3} y={y - 2} width={4} height={h + 4} fill="#ffffff" opacity={0.7} />}
            {/* the row's label: its name on the left, its count at the end of its stack */}
            <text y={rowY(i) + 22} fontSize={22} fontFamily={ui} fontWeight={600} opacity={stackNamesA * clamp01(g * 3)}>
              <tspan x={NAME_X} textAnchor="end" fill={mix(INK, BLUE_LIT, 0.35)}>
                {src.name}
              </tspan>
              <tspan x={BX + len + 10} textAnchor="start" fill={isSeed && shortA > 0 ? mix(INK, RED_LIT, shortA) : INK} fillOpacity={countA(i) / Math.max(0.001, stackNamesA * clamp01(g * 3))}>
                {fmt(src.count * Math.min(1, g * 1.05))}
                {isSeed && shortA > 0 ? ' shortest' : ''}
              </tspan>
            </text>
          </g>
        );
      })}
      {/* lanes: each source boxed in on its own */}
      {laneA > 0 &&
        SOURCES.map((src, i) => {
          const a = Math.min(laneA, gaugeIn(i));
          if (a <= 0) return null;
          return <rect key={src.key} x={BX - 8} y={rowY(i) - 5} width={GAUGE_X + 26 - BX} height={BH + 10} rx={8} fill="none" stroke={SOFT} strokeOpacity={0.35 * a} strokeWidth={1.4} />;
        })}
      {/* the gauges: drawn in each lane, then flown into the ring as equal slices */}
      {SOURCES.map((src, i) => {
        const a = gaugeIn(i);
        const f = fly(i);
        if (a <= 0 || f >= 1) return null;
        const mid = -Math.PI / 2 + (i + 0.5) * ((2 * Math.PI) / 9) + spin;
        const tx = RC[0] + Math.cos(mid) * (R0 + R1) / 2;
        const ty = RC[1] + Math.sin(mid) * (R0 + R1) / 2;
        return <Gauge key={src.key} x={lerp(GAUGE_X, tx, f)} y={lerp(rowY(i) + 22, ty, f)} r={lerp(16, 20, f)} opacity={a * (1 - f * f)} />;
      })}

      {/* the pooled ring: each slice as large as its source's clip count */}
      {poolA > 0 && (
        <g>
          {SOURCES.map((src, i) => {
            const a0 = -Math.PI / 2 + (CUM[i] / TOTAL) * 2 * Math.PI * poolA + spin;
            const a1 = -Math.PI / 2 + ((CUM[i] + src.count) / TOTAL) * 2 * Math.PI * poolA + spin;
            const big = src.count === 1830;
            const isSeed = src.key === 'seedance2';
            const fill = pullA > 0 && big ? mix('#3d74b8', BLUE_LIT, pullA * 0.6) : '#3d74b8';
            return (
              <path
                key={src.key}
                d={annulus(RC[0], RC[1], R0, R1 + (big ? 8 * pullA : 0), a0 + 0.012, a1 - 0.012)}
                fill={fill}
                stroke={isSeed ? RED_LIT : 'none'}
                strokeWidth={isSeed ? 2 * pullA : 0}
                opacity={poolA}
              />
            );
          })}
          <Label x={RC[0]} y={RC[1] + 10} size={30} color={INK} weight={700} anchor="middle" opacity={poolA}>
            one pool
          </Label>
        </g>
      )}
      <Label x={RC[0]} y={RC[1] + R1 + 52} size={26} color={RED_LIT} weight={700} anchor="middle" opacity={pullA}>
        more clips, more weight
      </Label>
      {ownA > 0 && (
        <g opacity={ownA}>
          <Label x={RC[0]} y={RC[1] - 8} size={30} color={INK} weight={700} anchor="middle">each source</Label>
          <Label x={RC[0]} y={RC[1] + 30} size={30} color={INK} weight={700} anchor="middle">scored on its own</Label>
          <Label x={RC[0]} y={RC[1] + 112} size={26} color={BLUE_LIT} weight={700} anchor="middle" opacity={win(T, tAuc, 0.5)}>AUC: how often a fake</Label>
          <Label x={RC[0]} y={RC[1] + 144} size={26} color={BLUE_LIT} weight={700} anchor="middle" opacity={win(T, tAuc, 0.5)}>outscores a real clip</Label>
          <Label x={RC[0]} y={RC[1] + 186} size={24} color={SOFT} weight={600} anchor="middle" opacity={win(T, tFifty, 0.5)}>50% = a coin toss</Label>
        </g>
      )}

      {/* the equal ring: nine slices of 40°, one per source */}
      {SOURCES.map((src, i) => {
        const f = fly(i);
        if (f <= 0.5) return null;
        const u = clamp01((f - 0.5) * 2);
        const step = (2 * Math.PI) / 9;
        const a0 = -Math.PI / 2 + i * step + spin;
        const a1 = a0 + step * u;
        return <path key={src.key} d={annulus(RC[0], RC[1], R0, R1 + 6 * ringGlow, a0 + 0.012, a1 - 0.012)} fill={mix('#3d74b8', BLUE_LIT, 0.25 + 0.4 * ringGlow)} />;
      })}
      {meanTextA > 0 && (
        <text x={RC[0]} y={RC[1] - 6} fontSize={24} fontFamily={ui} fontWeight={600} fill={INK} textAnchor="middle" opacity={meanTextA}>
          mean of 9
          <tspan x={RC[0]} dy={30}>source results</tspan>
        </text>
      )}
      <Label x={RC[0]} y={RC[1] + R1 + 54} size={34} color={WHITE} weight={800} anchor="middle" opacity={voteA}>
        one source, one vote
      </Label>

      {/* ═════ line 6: one bar of all pairs, the public-media share in crimson ═════ */}
      {mergeA > 0 && (
        <g>
          <rect x={LB.x} y={LB.y} width={LB.w} height={LB.h} rx={4} fill="none" stroke={BLUE_LIT} strokeWidth={1.6} strokeDasharray="7 5" opacity={0.8} />
          <rect x={LB.x} y={LB.y} width={LB.w * (1 - shrinkRows * (1 - PUBLIC / TOTAL))} height={LB.h} rx={4} fill={rgba(BLUE, 0.55)} />
          <rect x={LB.x} y={LB.y} width={(PUBLIC / TOTAL) * LB.w * pubFill} height={LB.h} rx={4} fill={CRIMSON} />
          <rect x={LB.x} y={LB.y} width={(PUBLIC / TOTAL) * LB.w * pubFill} height={2} fill="#ffb3c4" opacity={0.6} />
          {pubFill > 0 && pubFill < 1 && <rect x={LB.x + (PUBLIC / TOTAL) * LB.w * pubFill - 2} y={LB.y - 3} width={4} height={LB.h + 6} fill="#ffd0da" />}
        </g>
      )}
      {pubA > 0 && (
        <g opacity={pubA}>
          <Label x={LB.x} y={LB.y + LB.h + 70} size={60} color={CRIMSON_LIT} weight={800}>
            11,579
          </Label>
          <Label x={LB.x} y={LB.y + LB.h + 104} size={24} color={SOFT} weight={600}>
            public-media pairs
          </Label>
        </g>
      )}
      <Label x={LB.x + LB.w} y={LB.y + LB.h + 70} size={60} color={INK} weight={800} anchor="end" opacity={fullNumA}>
        16,056
      </Label>
      <Label x={LB.x + LB.w} y={LB.y + LB.h + 104} size={24} color={SOFT} weight={600} anchor="end" opacity={fullLabelA}>
        full coverage
      </Label>
      <Label x={LB.x} y={LB.y - 30} size={26} color={INK} weight={600} opacity={whyA}>
        public-media = rebuildable from public files
      </Label>
      <Label x={LB.x} y={LB.y - 30} size={28} color={INK} weight={700} opacity={ruleA}>
        different rows, same rule
      </Label>
      {neqA > 0 && (
        <g opacity={neqA}>
          <circle cx={LB.x + 372} cy={LB.y + LB.h + 50} r={24} fill="#1a2030" stroke={DIM} strokeWidth={2} />
          <Label x={LB.x + 372} y={LB.y + LB.h + 61} size={32} color={INK} weight={700} anchor="middle">
            ≠
          </Label>
          <Label x={LB.x + 372} y={LB.y + LB.h + 104} size={22} color={DIM} weight={600} anchor="middle">
            not the same sample set
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
