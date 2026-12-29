// The Oracle Rollout, chapter 3: the nine slabs of one group grow advantage bars from a zero line, are sorted by sign,
// four are ringed and kept, the rest vanish before the actor, the kept four are recentred and shrunk, the price of
// pruning is measured, and the four that reach the update are named.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  ADV,
  AMBER,
  AMBER_LIT,
  Arrow,
  CastDefs,
  DOWN,
  DOWN_LIT,
  GREY,
  INK,
  KEPT,
  KEPT_MEAN,
  LAMBDA,
  Label,
  Lock,
  MEAN,
  MODEL_LIT,
  MeanLine,
  ModelOrb,
  ORACLE_ADV,
  RMS_ALL,
  RMS_KEPT,
  SOFT,
  Slab,
  Tick,
  UP,
  UP_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  signed,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-oracle-rollout-3';

// ── layout ─────────────────────────────────────────────────────────────────
const ZX = 640; // the zero line
const BX = 140; // slab badge left
const BW = 108;
const RING_X1 = 975;
const RAW = [...ADV, ORACLE_ADV];
const isKept = (i: number) => KEPT.includes(i);
// rows 0..7 are answers 1..8, row 8 is the oracle (9)
const Y_INIT = RAW.map((_, i) => 84 + 42 * i);
const LANE: number[] = [1, 1, 1, 2, 2, 3, 3, 3, 0]; // oracle, positive, zero, negative
const Y_SORT = (() => {
  const order = [8, 0, 1, 2, 3, 4, 5, 6, 7];
  const out = new Array<number>(9).fill(0);
  let y = 84;
  let lane = 0;
  order.forEach((i) => {
    if (LANE[i] !== lane) {
      y += 16;
      lane = LANE[i];
    }
    out[i] = y;
    y += 38;
  });
  return out;
})();
const KEEP_ORDER = [8, 0, 6, 7];
const Y_KEEP = RAW.map((_, i) => (isKept(i) ? 150 + 60 * KEEP_ORDER.indexOf(i) : Y_SORT[i]));
const Y_FINAL = RAW.map((_, i) => (isKept(i) ? 142 + 80 * KEEP_ORDER.indexOf(i) : Y_SORT[i]));
const H_INIT = 30;
const H_KEEP = 38;
const H_FINAL = 46;
const NAMES_FINAL: Record<number, string> = { 8: 'oracle', 0: 'success' };

// the price of pruning (Table 16)
const COST = [
  { name: 'all 9 rows', s: 92.5, avg: '63.1', drop: '' },
  { name: '4 of 9', s: 62.4, avg: '62.7', drop: '−0.4' },
  { name: 'only 2', s: 45.0, avg: '60.2', drop: '−2.9' },
];
const CX0 = 310;
const CPX = 6.4; // px per second

const NAMES = [
  'life', 'grow', 'glowPos', 'glowNeg', 'blinkZero', 'tagEx', 'vals', 'tagFirst', 'sort', 'tagSort', 'lockU', 'oraTag',
  'budget', 'ringPos', 'ringNeg', 'wiIn', 'short', 'borrow', 'zeroRing', 'snap', 'drop', 'compact', 'count', 'actor', 'actorOut', 'lanesOut', 'ringsOut',
  'fwd', 'costly', 'meanIn', 'meanSum', 'bracket', 'favour', 'l6Out', 'recentre', 'gate', 'shrink', 'lamb',
  'boardOut', 'costIn', 'c1', 'c1lbl', 'c2', 'avgs', 'drop1', 'c3', 'drop2', 'costOut', 'final', 'names', 'dirs',
] as const;
type Num = (typeof NAMES)[number];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = {} as Record<Num, ChannelRef<number>>;
  for (const n of NAMES) ch[n] = tl.channel(n, 0);
  const go = (n: Num, at: number, dur = 0.6, e = ease.enter, to = 1) => tl.tween(ch[n], to, { at, dur, ease: e });

  go('life', 0, voice.duration, ease.linear);

  // line 0: the full group: positives, negatives, rows that say almost nothing
  go('grow', 0.05, 2.6, ease.linear);
  go('tagEx', 0.2, 0.6);
  go('glowPos', voice.on(0, 'useful positives') - 0.05, 1.2, ease.linear);
  go('glowNeg', voice.on(0, 'useful negatives') - 0.05, 1.2, ease.linear);
  go('blinkZero', voice.on(0, 'a few rows'), 1.8, ease.linear);

  // line 1: every advantage first, then the sorter
  go('vals', voice.on(1, 'computes'), 1.4, ease.linear);
  go('tagFirst', voice.on(1, 'computes') - 0.1, 0.5);
  go('sort', voice.on(1, 'sign-balanced'), 1.2, ease.move);
  go('tagSort', voice.on(1, 'sign-balanced') - 0.1, 0.5);

  // line 2: the oracle is force-kept
  go('lockU', voice.on(2, 'force-kept') - 0.1, 0.6, ease.pop);
  go('oraTag', voice.on(2, 'force-kept') - 0.1, 0.5);

  // line 3: the budget keeps one positive, two negatives
  go('budget', voice.on(3, 'budget') - 0.1, 0.5);
  go('lanesOut', voice.on(3, 'budget') - 0.1, 0.5);
  go('ringPos', voice.on(3, 'one strongest') - 0.05, 0.6, ease.pop);
  go('ringNeg', voice.on(3, 'two strongest') - 0.05, 1.0, ease.linear);

  // line 4: what if a sign runs short
  go('wiIn', voice.on(4, 'one sign') - 0.1, 0.5);
  go('short', voice.on(4, 'runs short') - 0.05, 0.6, ease.move);
  go('borrow', voice.on(4, 'borrows'), 1.0, ease.move);
  go('zeroRing', voice.on(4, 'zero row') - 0.1, 1.0, ease.move);
  go('snap', voice.after(4, 'fallback') + 0.1, 0.7, ease.move);

  // line 5: the unselected rows disappear before the actor
  go('drop', voice.on(5, 'disappear') - 0.1, 0.9, ease.move);
  go('count', voice.on(5, 'disappear') - 0.1, 0.6);
  go('ringsOut', voice.on(5, 'disappear') + 1.4, 0.6);
  go('actorOut', voice.at(6) - 0.1, 0.6);
  go('compact', voice.on(5, 'disappear') + 0.6, 1.0, ease.move);
  go('actor', voice.on(5, 'actor’s') - 0.1, 0.6);
  go('fwd', voice.on(5, 'forward') - 0.05, 1.2, ease.move);
  go('costly', voice.on(5, 'expensive') - 0.1, 0.5);

  // line 6: selection changes the mean and the scale
  go('meanIn', voice.on(6, 'mean') - 0.1, 0.8, ease.draw);
  go('meanSum', voice.on(6, 'mean') + 0.1, 0.6);
  go('bracket', voice.on(6, 'scale') - 0.1, 0.9, ease.draw);
  go('favour', voice.on(6, 'large magnitudes') - 0.05, 2.6, ease.linear);

  // line 7: recentre, keep the oracle ≥ 0, shrink only
  go('recentre', voice.on(7, 'recenters'), 0.9, ease.move);
  go('gate', voice.on(7, 'prevents') - 0.05, 0.6, ease.pop);
  go('shrink', voice.on(7, 'downscales'), 1.3, ease.move);
  go('lamb', voice.on(7, 'downscales') - 0.1, 0.6);
  go('l6Out', voice.at(8) + 0.2, 0.6, ease.move);

  // line 8: the price of pruning
  go('boardOut', voice.on(8, 'keeping four') - 0.1, 0.8, ease.move);
  go('costIn', voice.on(8, 'keeping four'), 0.7, ease.move);
  go('c1', voice.on(8, 'four of nine'), 1.4, ease.move);
  go('c1lbl', voice.on(8, '92.5') - 0.1, 0.4);
  go('c2', voice.on(8, '62.4') - 0.12, 0.7, ease.move);
  go('avgs', voice.on(8, 'average') - 0.1, 0.5);
  go('drop1', voice.on(8, '0.4') - 0.1, 0.5, ease.pop);
  go('c3', voice.on(8, 'keeping only') - 0.1, 0.9, ease.move);
  go('drop2', voice.on(8, '2.9') - 0.1, 0.6, ease.pop);

  // line 9: four rows reach the update; both directions survive
  go('costOut', voice.at(9) - 0.1, 0.7, ease.move);
  go('final', voice.at(9), 1.1, ease.move);
  go('names', voice.on(9, 'the oracle') - 0.1, 2.6, ease.linear);
  go('dirs', voice.on(9, 'both') - 0.1, 0.9, ease.move);
  return { tl, cam, ch };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const life = v('life');
  const grow = v('grow');
  const sort = smooth(v('sort'));
  const vals = v('vals');
  const wiIn = v('wiIn');
  const snap = smooth(v('snap'));
  const wi = wiIn * (1 - snap); // the what-if is on
  const short = smooth(v('short')) * (1 - snap);
  const borrow = smooth(v('borrow')) * (1 - snap);
  const zeroRing = v('zeroRing') * (1 - snap);
  const drop = smooth(v('drop'));
  const compact = smooth(v('compact'));
  const recentre = smooth(v('recentre'));
  const shrink = smooth(v('shrink'));
  const boardOut = smooth(v('boardOut'));
  const final = smooth(v('final'));
  const l6Out = v('l6Out');
  const boardO = 1 - boardOut * (1 - final);
  const boardDx = -220 * boardOut * (1 - final) + 60 * final;
  const scale = lerp(lerp(330, 300, compact), 420, final); // px per unit of advantage

  const value = (i: number) => {
    let a = RAW[i];
    if (isKept(i)) {
      a -= KEPT_MEAN * recentre;
      a *= lerp(1, LAMBDA, shrink);
    }
    return a;
  };
  const fmt = (i: number) => {
    const a = value(i);
    if (shrink > 0.5) return signed(a, 2);
    if (recentre > 0.5) return signed(a, 3);
    return Math.abs(a) < 0.0001 ? '0.0' : signed(a, 1);
  };

  const rows: ReactNode[] = [];
  const marks: ReactNode[] = [];
  const glowPos = bump(v('glowPos'));
  const glowNeg = bump(v('glowNeg'));
  const blink = v('blinkZero');
  const favour = v('favour');

  RAW.forEach((raw, i) => {
    const g = smooth(stag(grow, i, 9, 1.5));
    if (g <= 0) return;
    const kept = isKept(i);
    const gone = kept ? 0 : drop;
    if (gone >= 1) return;
    let y = lerp(Y_INIT[i], Y_SORT[i], sort);
    y = lerp(y, Y_KEEP[i], kept ? compact : 0);
    y = lerp(y, Y_FINAL[i], kept ? final : 0);
    const h = kept ? lerp(lerp(H_INIT, H_KEEP, compact), H_FINAL, final) : H_INIT;
    const a = value(i) * g;
    const w = Math.abs(a) * scale * (1 - gone);
    const oracle = i === 8;
    const greyed = (i === 5 || i === 6) ? short : 0;
    let col = raw > 0.0001 ? UP : raw < -0.0001 ? DOWN : GREY;
    if (oracle) col = AMBER;
    col = mix(col, '#4a5262', greyed * 0.85);
    const lit = raw > 0.0001 ? UP_LIT : DOWN_LIT;
    const glow = oracle ? 0 : raw > 0.0001 ? glowPos : raw < -0.0001 ? glowNeg : 0;
    const favGlow = (i === 0 || i === 7 || oracle) ? bump(favour * 1.6 - (i === 0 ? 0 : i === 7 ? 0.3 : 0.6)) : 0;
    const op = clamp01(g * 2) * (1 - gone) * (1 - 0.8 * greyed);
    const x0 = a >= 0 ? ZX : ZX - w;
    const sheen = ((life * 9 + i * 0.13) % 1) * 1.6 - 0.3;
    rows.push(
      <g key={`row${i}`} opacity={op}>
        <Slab uid={UID} x={BX - 30 * gone} y={y} w={BW} h={h} n={i + 1} kind={oracle ? 'amber' : 'blue'} lines={0} glow={0.6 * favGlow} num={Math.max(1 - clamp01(vals * 3), kept ? compact : 0)} />
        {(glow > 0.01 || favGlow > 0.01) && (
          <rect x={x0 - 8} y={y - 8} width={w + 16} height={h + 16} rx={10} fill={oracle ? AMBER_LIT : lit} opacity={0.22 * Math.max(glow, favGlow)} />
        )}
        {w > 0.5 && (
          <>
            <rect x={x0} y={y} width={w} height={h} rx={4} fill={col} />
            <rect x={x0} y={y} width={w} height={h * 0.32} rx={3} fill="#fff" opacity={0.16} />
            {sheen > 0 && sheen < 1 && <rect x={x0 + w * sheen} y={y} width={Math.min(10, w * 0.1)} height={h} fill="#fff" opacity={0.12} />}
          </>
        )}
        {Math.abs(raw) < 0.0001 && (
          <g opacity={0.6 + 0.4 * Math.cos(blink * Math.PI * 6)}>
            <rect x={ZX - 7} y={y + h / 2 - 7} width={14} height={14} rx={2} fill={GREY} transform={`rotate(45 ${ZX} ${y + h / 2})`} />
          </g>
        )}
      </g>,
    );
    // the value at the tip
    const vo = clamp01(vals * 10 - i) * op;
    if (vo > 0) {
      const tipX = a >= 0 ? ZX + w + 12 : ZX - w - 12;
      const anchor = Math.abs(raw) < 0.0001 ? 'start' : a >= 0 ? 'start' : 'end';
      rows.push(
        <Label key={`val${i}`} x={Math.abs(raw) < 0.0001 ? ZX + 18 : tipX} y={y + h / 2 + 9 + (final > 0 ? 2 : 0)} size={lerp(26, 30, final)} anchor={anchor} weight={800} color={oracle ? AMBER_LIT : greyed > 0.5 ? '#7d8698' : INK} opacity={vo}>
          {fmt(i)}
        </Label>,
      );
    }
  });

  // ── the zero line ────────────────────────────────────────────────────────
  const zTop = lerp(lerp(70, 132, compact), 116, final);
  const zBot = lerp(lerp(470, 400, compact), 450, final);
  const zeroLine = (
    <g key="zero" opacity={clamp01(grow * 3)}>
      <line x1={ZX} y1={zTop} x2={ZX} y2={zBot} stroke={MEAN} strokeOpacity={0.55} strokeWidth={2.5} />
    </g>
  );

  // ── lanes and their names (line 1) ───────────────────────────────────────
  const laneO = v('tagSort') * (1 - drop);
  const lanesOut = v('lanesOut');
  if (laneO > 0) {
    const laneNames: [number, string, string][] = [
      [8, 'oracle', AMBER_LIT],
      [1, 'positive', UP_LIT],
      [3, 'zero', SOFT],
      [6, 'negative', DOWN_LIT],
    ];
    laneNames.forEach(([i, name, c], j) => {
      const y = (j === 2 ? (Y_SORT[3] + Y_SORT[4]) / 2 : Y_SORT[i]) + H_INIT / 2 + 9;
      marks.push(
        <Label key={`lane${j}`} x={1200} y={y} size={24} anchor="end" color={c} weight={700} opacity={laneO * (j === 0 ? 1 : 1 - lanesOut)}>
          {j === 0 && v('oraTag') > 0.5 ? 'always kept' : name}
        </Label>,
      );
    });
  }

  // ── rings: what is kept ──────────────────────────────────────────────────
  const rowY = (i: number) => {
    let y = lerp(Y_INIT[i], Y_SORT[i], sort);
    y = lerp(y, Y_KEEP[i], compact);
    return lerp(y, Y_FINAL[i], final);
  };
  const rowH = () => lerp(lerp(H_INIT, H_KEEP, compact), H_FINAL, final);
  const ring = (key: string, y: number, u: number, color: string, width: number, dashed = false, tag?: string) => {
    if (u <= 0.001) return;
    const h = rowH();
    const x0 = BX - 10;
    const x1 = lerp(x0 + 40, RING_X1, smooth(u));
    marks.push(
      <g key={key} opacity={clamp01(u * 2) * (1 - v('ringsOut')) * (1 - final) * boardO}>
        <rect x={x0} y={y - 6} width={x1 - x0} height={h + 12} rx={(h + 12) / 2} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dashed ? '9 7' : undefined} />
        {tag && (
          <Label x={RING_X1 + 14} y={y + h / 2 + 8} size={22} anchor="start" color={color} weight={700} opacity={clamp01(u * 2 - 1) * (1 - drop)}>
            {tag}
          </Label>
        )}
      </g>,
    );
  };
  const lockU = v('lockU');
  ring('ringO', rowY(8), lockU, AMBER_LIT, 4.5);
  ring('ring1', rowY(0), v('ringPos'), MEAN, 3);
  ring('ring8', rowY(7), clamp01(v('ringNeg') * 2), MEAN, 3);
  ring('ring7', lerp(rowY(6), rowY(1), borrow), clamp01(v('ringNeg') * 2 - 1), MEAN, 3, short > 0.5 && borrow < 0.5, borrow > 0.5 ? 'borrowed' : short > 0.5 ? 'spare' : undefined);
  ring('ringZ', lerp(rowY(5), rowY(3), smooth(zeroRing)), zeroRing, SOFT, 2.5, true, 'last resort');
  if (lockU > 0) marks.push(<Lock key="lock" cx={BX - 34} cy={rowY(8) + rowH() / 2 - 2} s={lockU * 0.9} opacity={boardO * (1 - final)} />);

  // ── tags at the top ──────────────────────────────────────────────────────
  const topTags: [number, string, string][] = [
    [v('tagFirst') * (1 - v('tagSort')), 'all 9 advantages first', INK],
    [v('tagSort') * (1 - v('budget')), 'then sorted by sign', INK],
    [v('budget') * (1 - wiIn), 'budget: 1 positive + 2 negative', INK],
    [wi, 'what if only one row were negative?', SOFT],
    [v('count') * (1 - v('actorOut')), '9 rows → 4 rows', INK],
  ];
  topTags.forEach(([o, text, c], j) => {
    if (o > 0)
      marks.push(
        <Label key={`top${j}`} x={1200} y={58} size={26} anchor="end" color={c} weight={700} opacity={o}>
          {text}
        </Label>,
      );
  });
  const exO = v('tagEx');
  marks.push(
    <Label key="tagEx" x={60} y={58} size={22} anchor="start" color={SOFT} weight={600} opacity={exO * boardO}>
      {final > 0.5 ? 'made-up example, after the correction' : 'an example: made-up numbers'}
    </Label>,
  );
  const axisO = clamp01(grow * 2 - 0.5) * (1 - sort);
  marks.push(
    <Label key="axis" x={ZX} y={490} size={24} color={SOFT} weight={500} opacity={axisO}>
      advantage: below ← group average → above
    </Label>,
  );
  if (wi > 0 && short > 0)
    marks.push(
      <Label key="wiL" x={1200} y={490} size={24} anchor="end" color={SOFT} weight={600} opacity={wi * (zeroRing > 0.3 ? 0 : 1)}>
        spare slot → the other sign
      </Label>,
    );

  // ── line 5: the actor ────────────────────────────────────────────────────
  const actorO = v('actor') * (1 - v('actorOut'));
  const ORB = { cx: 1100, cy: 290, r: 44 };
  if (actorO > 0) {
    const fwd = v('fwd');
    const flow = life * 140;
    marks.push(
      <g key="actor" opacity={actorO}>
        {KEEP_ORDER.map((i, j) => {
          const y = rowY(i) + rowH() / 2;
          return (
            <path key={j} d={`M${RING_X1 + 6},${y} C${RING_X1 + 50},${y} ${ORB.cx - 90},${ORB.cy} ${ORB.cx - ORB.r - 6},${ORB.cy}`} fill="none" stroke={i === 8 ? AMBER_LIT : RAW[i] > 0 ? UP_LIT : DOWN_LIT} strokeWidth={3} strokeOpacity={0.6 * compact} strokeDasharray="3 10" strokeDashoffset={-flow} strokeLinecap="round" />
          );
        })}
        <ModelOrb uid={UID} cx={ORB.cx} cy={ORB.cy} r={ORB.r} turn={life * 8} pulse={bump(fwd)} />
        <path d={`M${ORB.cx - 52},${ORB.cy - 40} A66,66 0 0 1 ${ORB.cx + 52},${ORB.cy - 40}`} fill="none" stroke={MODEL_LIT} strokeWidth={3.5} strokeDasharray={`${170 * smooth(fwd)} 400`} />
        <path d={`M${ORB.cx + 52},${ORB.cy + 40} A66,66 0 0 1 ${ORB.cx - 52},${ORB.cy + 40}`} fill="none" stroke={MODEL_LIT} strokeWidth={3.5} strokeDasharray={`${170 * smooth(fwd * 1.4 - 0.4)} 400`} />
        {fwd > 0.6 && <path d={`M${ORB.cx + 52},${ORB.cy - 40} l-14,-2 l9,12 z`} fill={MODEL_LIT} />}
        {fwd > 0.95 && <path d={`M${ORB.cx - 52},${ORB.cy + 40} l14,2 l-9,-12 z`} fill={MODEL_LIT} />}
        <Label x={ORB.cx} y={ORB.cy - 80} size={30} color={MODEL_LIT} weight={800}>
          actor
        </Label>
        <Label x={ORB.cx} y={ORB.cy + 92} size={22} color={SOFT} weight={500} opacity={1}>
          the model being trained
        </Label>
        <Label x={ORB.cx} y={ORB.cy + 132} size={24} color={INK} weight={700} opacity={clamp01(fwd * 2)}>
          forward + backward
        </Label>
        <Label x={ORB.cx} y={ORB.cy + 160} size={22} color={AMBER_LIT} weight={600} opacity={v('costly')}>
          the costly work
        </Label>
      </g>,
    );
  }

  // ── line 6: the mean and the scale move ──────────────────────────────────
  const meanIn = v('meanIn') * (1 - shrink) * (1 - l6Out);
  if (meanIn > 0) {
    const m = KEPT_MEAN * (1 - recentre);
    const mx = ZX + m * scale;
    marks.push(
      <MeanLine key="mean" x={mx} y0={128} y1={Y_KEEP[7] + H_KEEP + 8} grow={v('meanIn')} label={m > 0.0005 ? `mean ${signed(m, 3)}` : 'mean 0'} opacity={meanIn} size={24} />,
    );
  }
  const ms = v('meanSum') * (1 - v('recentre'));
  if (ms > 0)
    marks.push(
      <Label key="msum" x={ZX - 30} y={482} size={28} weight={700} opacity={ms * (1 - l6Out)}>
        (0.8 − 0.9 − 0.3 + 0.5) ÷ 4 = +0.025
      </Label>,
    );
  const br = v('bracket') * (1 - l6Out);
  if (br > 0) {
    const b1 = RMS_ALL * scale * smooth(br);
    const b2 = lerp(RMS_KEPT, RMS_KEPT * LAMBDA, shrink) * scale * smooth(br);
    const y1 = 402;
    const y2 = 434;
    marks.push(
      <g key="brackets" opacity={clamp01(br * 2) * (1 - l6Out)}>
        <Label x={ZX - 16} y={y1 + 16} size={24} anchor="end" color={SOFT} weight={700} opacity={1 - v('lamb')}>
          typical size
        </Label>
        <path d={`M${ZX},${y1 - 7} V${y1 + 7} M${ZX},${y1} H${ZX + b1} M${ZX + b1},${y1 - 7} V${y1 + 7}`} stroke={MEAN} strokeWidth={3} fill="none" />
        <path d={`M${ZX},${y2 - 7} V${y2 + 7} M${ZX},${y2} H${ZX + b2} M${ZX + b2},${y2 - 7} V${y2 + 7}`} stroke={AMBER_LIT} strokeWidth={3} fill="none" />
        <Label x={ZX + b1 + 12} y={y1 + 8} size={22} anchor="start" color={MEAN} weight={600}>
          all 8 rows: √(1.78 ÷ 8) = 0.47
        </Label>
        <Label x={ZX + b2 + 12} y={y2 + 8} size={22} anchor="start" color={AMBER_LIT} weight={600}>
          {shrink < 0.98 ? 'kept rows: √(1.79 ÷ 4) = 0.67' : 'kept rows, shrunk: 0.47'}
        </Label>
      </g>,
    );
  }
  // line 7: the gate and λ
  const gate = v('gate') * (1 - l6Out);
  if (gate > 0) {
    const y = rowY(8) + rowH() / 2;
    const gx = ZX + ORACLE_ADV * scale + 150;
    marks.push(
      <g key="gate" opacity={gate}>
        <Tick cx={gx} cy={y} s={0.9 * gate} color={UP_LIT} />
        <Label x={gx + 24} y={y + 9} size={26} anchor="start" color={UP_LIT} weight={800}>
          oracle ≥ 0
        </Label>
      </g>,
    );
  }
  const lamb = v('lamb') * (1 - l6Out);
  if (lamb > 0) {
    marks.push(
      <g key="lamb" opacity={lamb}>
        <Label x={ZX - 30} y={482} size={26} weight={700}>
          shrink only: λ = √(1.78 ÷ 8) ÷ √(1.79 ÷ 4) = 0.706
        </Label>
        <Label x={390} y={420} size={24} weight={700} color={DOWN_LIT} opacity={clamp01(shrink * 3)}>
          −0.925 × 0.706 = −0.65
        </Label>
      </g>,
    );
  }

  // ── line 8: the price of pruning ─────────────────────────────────────────
  const costIn = smooth(v('costIn')) * (1 - smooth(v('costOut')));
  if (costIn > 0) {
    const dx = (1 - costIn) * 200;
    const c1 = smooth(v('c1'));
    const c2 = smooth(v('c2'));
    const c3 = smooth(v('c3'));
    const avgs = v('avgs');
    const ys = [176, 292, 408];
    const c1l = v('c1lbl');
    const lens = [92.5 * CPX * c1, lerp(92.5, 62.4, c2) * CPX * c1, 45.0 * CPX * c3];
    const shows = [c1, c1, c3];
    const secs = [92.5, c2 > 0 ? 62.4 : 92.5, 45.0];
    const lblX = [92.5 * CPX, (c2 > 0 ? 62.4 : 92.5) * CPX, 45.0 * CPX];
    const lblO = [c1l, c2 > 0 ? clamp01(c2 * 4) : c1l, clamp01(c3 * 2 - 0.6)];
    marks.push(
      <g key="cost" opacity={costIn} transform={`translate(${dx},0)`}>
        <Label x={CX0} y={100} size={24} anchor="start" color={SOFT} weight={600}>
          seconds per training step
        </Label>
        <Label x={1200} y={100} size={24} anchor="end" color={SOFT} weight={600} opacity={avgs}>
          average score
        </Label>
        {COST.map((c, j) => {
          if (shows[j] <= 0) return null;
          const y = ys[j];
          const col = j === 0 ? '#7f8aa0' : j === 1 ? UP : '#c98a3a';
          return (
            <g key={j} opacity={clamp01(shows[j] * 2)}>
              <Label x={CX0 - 18} y={y + 12} size={28} anchor="end" weight={700}>
                {c.name}
              </Label>
              <rect x={CX0} y={y - 22} width={lens[j]} height={44} rx={6} fill={col} />
              <rect x={CX0} y={y - 22} width={lens[j]} height={12} rx={5} fill="#fff" opacity={0.15} />
              <Label x={CX0 + lblX[j] + 14} y={y + 11} size={30} anchor="start" weight={800} opacity={lblO[j]}>
                {`${secs[j].toFixed(1)} s`}
              </Label>
              <Label x={1200} y={y + 11} size={32} anchor="end" weight={800} opacity={j === 2 ? 1 : avgs}>
                {c.avg}
              </Label>
              {j === 1 && (
                <Label x={1200} y={y + 46} size={28} anchor="end" color={DOWN_LIT} weight={800} opacity={v('drop1')}>
                  −0.4
                </Label>
              )}
              {j === 2 && (
                <Label x={1200} y={y + 52} size={36} anchor="end" color={DOWN_LIT} weight={800} opacity={v('drop2')}>
                  60.2 − 63.1 = −2.9
                </Label>
              )}
            </g>
          );
        })}
        {c2 > 0 && (
          <path d={`M${CX0 + 62.4 * CPX},${ys[0] + 30} V${ys[1] - 30}`} stroke={MEAN} strokeOpacity={0.35 * c2} strokeWidth={2} strokeDasharray="4 6" />
        )}
      </g>,
    );
  }

  // ── line 9: names and directions ─────────────────────────────────────────
  const names = v('names');
  if (final > 0) {
    const ZXF = ZX + boardDx;
    KEEP_ORDER.forEach((i, j) => {
      const u = clamp01(names * 4.4 - j * 1.1);
      if (u <= 0 || !NAMES_FINAL[i]) return;
      const y = rowY(i) + rowH() / 2 + 10;
      const pos = value(i) > 0;
      marks.push(
        <Label key={`nm${i}`} x={pos ? ZXF - 18 : ZXF + 18} y={y} size={30} anchor={pos ? 'end' : 'start'} weight={800} color={i === 8 ? AMBER_LIT : pos ? UP_LIT : DOWN_LIT} opacity={u}>
          {NAMES_FINAL[i]}
        </Label>,
      );
    });
    const fu = clamp01(names * 4.4 - 2.2);
    if (fu > 0) {
      const ya = rowY(6) + 2;
      const yb = rowY(7) + rowH() - 2;
      const ym = (ya + yb) / 2;
      const bx = ZXF + 16;
      marks.push(
        <g key="fails" opacity={fu}>
          <path d={`M${bx},${ya} Q${bx + 12},${ya} ${bx + 12},${ya + 12} V${ym - 8} L${bx + 22},${ym} L${bx + 12},${ym + 8} V${yb - 12} Q${bx + 12},${yb} ${bx},${yb}`} fill="none" stroke={DOWN_LIT} strokeWidth={3} />
          <Label x={bx + 34} y={ym + 10} size={30} anchor="start" weight={800} color={DOWN_LIT}>
            two failures
          </Label>
        </g>,
      );
    }
    const dirs = smooth(v('dirs'));
    if (dirs > 0) {
      marks.push(
        <g key="dirs" opacity={clamp01(dirs * 2)}>
          <Arrow x1={ZXF + 20} y1={96} x2={ZXF + 20 + 300 * dirs} y2={96} color={UP_LIT} width={6} head={18} />
          <Label x={ZXF + 20} y={78} size={26} anchor="start" color={UP_LIT} weight={700}>
            reinforce what worked
          </Label>
          <Arrow x1={ZXF - 20} y1={478} x2={ZXF - 20 - 300 * dirs} y2={478} color={DOWN_LIT} width={6} head={18} />
          <Label x={ZXF - 340} y={486} size={26} anchor="end" color={DOWN_LIT} weight={700}>
            suppress what failed
          </Label>
        </g>,
      );
    }
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <g opacity={boardO} transform={`translate(${boardDx},0)`}>
        {zeroLine}
        {rows}
      </g>
      {marks}
    </Camera>
  );
}

export const vizScene = () => scene;
