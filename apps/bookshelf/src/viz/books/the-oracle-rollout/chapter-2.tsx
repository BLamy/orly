// The Oracle Rollout, chapter 2: the reward ruler is a balance beam whose pivot is the mean. The oracle lands at 1.0,
// the beam tips and the pivot slides from 0.30 to 0.44, flipping the 0.4 answer; the method puts the pivot back,
// boosts only the answers above it, recentres them to zero and gives the oracle its own capped bar.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_LIT,
  Arrow,
  BLUE_LIT,
  CastDefs,
  DOWN,
  DOWN_LIT,
  GREY,
  INK,
  Label,
  Lock,
  MEAN,
  MeanLine,
  SOFT,
  UP,
  UP_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  starPath,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-oracle-rollout-2';

// ── the example: four sampled rewards, the oracle at 1.0 ───────────────────
const R = [0.0, 0.2, 0.4, 0.6];
const MU = R.reduce((a, b) => a + b, 0) / R.length; // 0.30
const mixedMean = (oracle: number) => (R.reduce((a, b) => a + b, 0) + oracle) / (R.length + 1); // 0.44 at 1.0
const GAIN = 1.5; // a sketch of the bounded boost; no number is shown
const BOOSTED = R.map((r) => (r > MU ? (r - MU) * GAIN : r - MU)); // −0.30, −0.10, +0.15, +0.45
const SHIFT = BOOSTED.reduce((a, b) => a + b, 0) / BOOSTED.length; // +0.05
const CENTRED = BOOSTED.map((a) => a - SHIFT); // −0.35, −0.15, +0.10, +0.40
const CAP = 1.2 * Math.max(...CENTRED); // 0.48, a little above the tallest policy bar
const DIP = -0.16; // the what-if: the oracle would dip below zero
const SPREAD = DIP / 4;

// ── layout ─────────────────────────────────────────────────────────────────
const RX0 = 120;
const RX1 = 1000;
const px = (r: number) => RX0 + (RX1 - RX0) * r;
const BY = 360; // top of the beam
const DR = 20; // dot radius
const DOT_Y = BY - DR - 1;
const BAR = 220; // px per unit of advantage
const FLAG_Y = 172;
const RAIL = { x0: 1082, x1: 1182, cx: 1132 };
const PARK = { x: px(1.0), y: 252 };
const BOX = { x: 820, y: 104, w: 210, h: 56 };

const NAMES = [
  'life', 'ruler', 'd0', 'd1', 'd2', 'd3', 'tagEx', 'defReward', 'defPolicy', 'meanIn', 'sum1', 'adv04', 'defAdv',
  'oraIn', 'oraLand', 'mixU', 'defBase', 'sum2', 'push', 'flip', 'invLbl', 'whatIf', 'back10', 'l3Out', 'lift',
  'notInMean', 'flipA', 'flipB', 'flipOut', 'ceiling', 'boost', 'gapBr', 'still', 'l6Out', 'toBars', 'negBars',
  'recentre', 'zeroSum', 'zeroOut', 'zoomed', 'unzoom', 'l5Out', 'nimOut', 'rail', 'anchor', 'cap', 'lockU', 'dip', 'spread', 'update',
] as const;
type Num = (typeof NAMES)[number];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = {} as Record<Num, ChannelRef<number>>;
  for (const n of NAMES) ch[n] = tl.channel(n, 0);
  const oraPos = tl.channel('oraPos', 1.0);
  const go = (n: Num, at: number, dur = 0.6, e = ease.enter, to = 1) => tl.tween(ch[n], to, { at, dur, ease: e });

  go('life', 0, voice.duration, ease.linear);

  // line 0: four sampled rewards
  go('ruler', 0.05, 1.3, ease.draw);
  go('tagEx', voice.on(0, 'four') - 0.05, 0.6);
  go('defReward', voice.on(0, 'rewards') - 0.1, 0.5);
  go('defPolicy', voice.on(0, 'policy') - 0.1, 0.5);
  go('d0', voice.on(0, 'zero') - 0.1, 0.6, ease.pop);
  go('d1', voice.on(0, 'zero#2') - 0.1, 0.6, ease.pop);
  go('d2', voice.on(0, 'zero#3') - 0.1, 0.6, ease.pop);
  go('d3', voice.on(0, 'zero#4') - 0.1, 0.6, ease.pop);

  // line 1: the mean 0.30; the 0.4 answer is above it
  go('meanIn', voice.on(1, 'mean') - 0.1, 0.9, ease.draw);
  go('sum1', voice.on(1, 'zero') - 0.1, 0.6);
  go('adv04', voice.on(1, 'zero point four') - 0.1, 0.8, ease.move);
  go('defAdv', voice.on(1, 'above') - 0.1, 0.5);

  // line 2: mix in the oracle; the baseline slides 0.30 → 0.44
  go('oraIn', voice.on(2, 'mix') - 0.05, 0.5);
  go('oraLand', voice.on(2, 'perfect'), 0.55, (u) => u * u);
  go('defBase', voice.on(2, 'baseline') - 0.1, 0.5);
  go('mixU', voice.on(2, 'slides') - 0.05, 2.3, ease.move);
  go('sum2', voice.on(2, 'slides') - 0.05, 0.6);

  // line 3: still above the policy mean, yet negative
  tl.tween(cam, { x: px(0.37), y: 300, k: 1.3 }, { at: voice.at(3) - 0.1, dur: 1.2, ease: ease.move });
  go('zoomed', voice.at(3) - 0.1, 0.4);
  go('push', voice.on(3, 'still beats') - 0.05, 0.9, ease.linear);
  go('flip', voice.on(3, 'negative') - 0.1, 0.8, ease.move);

  // line 4: advantage inversion; a better oracle widens it
  tl.tween(cam, CAMERA_HOME, { at: voice.at(4) - 0.2, dur: 1.2, ease: ease.move });
  go('unzoom', voice.at(4) + 0.3, 0.5);
  go('invLbl', voice.on(4, 'advantage inversion') - 0.1, 0.6, ease.pop);
  go('whatIf', voice.on(4, 'better') - 0.1, 0.5);
  tl.tween(oraPos, 0.8, { at: voice.on(4, 'better'), dur: 0.9, ease: ease.move });
  go('back10', voice.on(4, 'wider') - 0.1, 0.5);
  tl.tween(oraPos, 1.0, { at: voice.on(4, 'wider'), dur: 1.0, ease: ease.move });
  go('l3Out', voice.on(4, 'better') - 0.15, 0.4);

  // line 5: back to the policy's own baseline; a few still flip
  go('lift', voice.on(5, 'goes back'), 0.8, ease.move);
  go('notInMean', voice.on(5, 'goes back') + 0.4, 0.5);
  tl.tween(ch.mixU, 0, { at: voice.on(5, "policy's own"), dur: 1.4, ease: ease.move });
  go('flipA', voice.on(5, 're-centring') - 0.1, 0.9, ease.move);
  go('flipB', voice.on(5, 'weakest') - 0.1, 0.8, ease.move);
  go('flipOut', voice.at(6) + 1.6, 0.6, ease.move);

  // line 6: bounded boost for the above-mean answers only
  go('l5Out', voice.at(6) - 0.05, 0.5);
  go('ceiling', voice.on(6, 'bounded') - 0.1, 0.7);
  go('boost', voice.on(6, 'strengthens'), 1.3, ease.move);
  go('gapBr', voice.on(6, 'oracle’s distance') - 0.1, 0.9, ease.draw);
  go('still', voice.on(6, 'without moving'), 1.4, ease.linear);
  go('l6Out', voice.at(7) - 0.05, 0.6, ease.move);

  // line 7: everything becomes advantage bars, recentred to zero
  go('toBars', voice.on(7, 'transformed') - 0.1, 0.9, ease.move);
  go('negBars', voice.on(7, 'transformed') + 0.2, 0.9, ease.move);
  go('recentre', voice.on(7, 'recentered'), 1.0, ease.move);
  go('zeroSum', voice.on(7, 'zero') - 0.1, 0.7);
  go('zeroOut', voice.at(8) + 0.3, 0.5);
  go('nimOut', voice.at(7) - 0.1, 0.5);

  // line 8: the oracle's own anchor, capped
  go('rail', voice.on(8, 'gets') - 0.1, 0.9, ease.move);
  go('anchor', voice.on(8, 'detached') - 0.05, 1.0, ease.move);
  go('cap', voice.on(8, 'capped') - 0.1, 0.8, ease.move);

  // line 9: never moves the baseline; a dip is spread; one update
  go('lockU', voice.on(9, 'never') - 0.1, 0.6, ease.pop);
  go('dip', voice.on(9, 'dip') - 0.15, 0.7, ease.move);
  go('spread', voice.on(9, 'spread') - 0.05, 1.1, ease.move);
  go('update', voice.on(9, 'share') - 0.1, 1.2, ease.move);
  return { tl, cam, ch, oraPos };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Dot({ x, y, r, color, lit, glow = 0, star = false }: { x: number; y: number; r: number; color: string; lit: string; glow?: number; star?: boolean }) {
  if (r <= 0.3) return null;
  return (
    <g>
      {glow > 0.01 && <circle cx={x} cy={y} r={r * 2.4} fill={`url(#${UID}-glow)`} opacity={glow} />}
      <circle cx={x} cy={y + 2.5} r={r} fill="#000" opacity={0.3} />
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x - r * 0.12} cy={y - r * 0.12} r={r * 0.78} fill={lit} opacity={0.35} />
      <ellipse cx={x - r * 0.32} cy={y - r * 0.4} rx={r * 0.34} ry={r * 0.2} fill="#fff" opacity={0.55} />
      {star && <path d={starPath(x, y + 1, r * 0.55)} fill="#fff6e0" />}
    </g>
  );
}

const f2 = (v: number) => v.toFixed(2);

export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const life = v('life');
  const ruler = v('ruler');
  const oraPos = s.get(scene.oraPos);
  const oraIn = v('oraIn');
  const land = v('oraLand');
  const lift = smooth(v('lift'));
  const weight = land * (1 - lift);
  const mixU = v('mixU');
  const target = mixedMean(oraPos);
  const fulc = lerp(MU, target, mixU);
  const balance = (R.reduce((a, b) => a + b, 0) + weight * oraPos) / (R.length + weight);
  const toBars = smooth(v('toBars'));
  const tiltDeg = Math.max(-7, Math.min(7, (balance - fulc) * 55)) * (1 - toBars) + 0.25 * Math.sin(life * Math.PI * 2 * 9) * (1 - toBars);
  const fx = px(fulc);
  const flip = v('flip');
  const l3Out = v('l3Out');
  const flipShown = flip; // the band and the red read stay once the flip has been seen
  const negBars = smooth(v('negBars'));
  const recentre = smooth(v('recentre'));
  const boost = smooth(v('boost'));
  const l6Out = v('l6Out');
  const anchor = v('anchor');
  const cap = smooth(v('cap'));
  const dip = smooth(v('dip'));
  const spread = smooth(v('spread'));
  const update = v('update');

  // the advantage bar of each policy answer (in units), as the chapter goes on
  const barOf = (k: number) => {
    const up = R[k] > MU;
    if (up) return lerp(0, BOOSTED[k], boost) - SHIFT * recentre + SPREAD * spread;
    return BOOSTED[k] * negBars - SHIFT * recentre + SPREAD * spread;
  };

  const beam: ReactNode[] = []; // rotates with the tilt
  const over: ReactNode[] = []; // stays upright

  // ── the beam ─────────────────────────────────────────────────────────────
  if (ruler > 0) {
    const x1 = lerp(RX0, RX1, ruler);
    beam.push(
      <g key="beam">
        <rect x={RX0 - 16} y={BY + 3} width={x1 - RX0 + 32} height={14} rx={7} fill="#000" opacity={0.3} />
        <rect x={RX0 - 16} y={BY} width={x1 - RX0 + 32} height={14} rx={7} fill={`url(#${UID}-beam)`} />
        <rect x={RX0 - 10} y={BY + 1.5} width={x1 - RX0 + 20} height={2} rx={1} fill="#fff" opacity={0.35} />
      </g>,
    );
    const tickO = 1 - toBars;
    for (let i = 0; i <= 10; i++) {
      const x = px(i / 10);
      if (x > x1 + 1) continue;
      const big = i % 5 === 0;
      beam.push(<line key={`tick${i}`} x1={x} y1={BY + 14} x2={x} y2={BY + (big ? 30 : 22)} stroke={SOFT} strokeOpacity={0.6 * tickO} strokeWidth={big ? 2.5 : 1.5} />);
    }
    beam.push(
      <Label key="t0" x={px(0)} y={BY + 58} size={24} color={SOFT} weight={600} opacity={clamp01(ruler * 3) * tickO}>
        0
      </Label>,
    );
    beam.push(
      <Label key="t1" x={px(1)} y={BY + 58} size={24} color={SOFT} weight={600} opacity={clamp01(ruler * 2 - 1) * tickO}>
        1
      </Label>,
    );
    beam.push(
      <Label key="tz" x={RX0 - 30} y={BY + 15} size={26} anchor="end" color={SOFT} weight={700} opacity={toBars * (1 - update * 0)}>
        0
      </Label>,
    );
  }

  // ── policy answers: dots on the beam, later bars from it ─────────────────
  const dIn = [v('d0'), v('d1'), v('d2'), v('d3')];
  const adv04 = v('adv04');
  const push = v('push');
  const advMixed04 = R[2] - fulc; // the 0.4 answer against the pivot
  R.forEach((r, k) => {
    const u = dIn[k];
    if (u <= 0) return;
    const x = px(r);
    const a = barOf(k);
    const hpx = a * BAR;
    const up = a > 0;
    // colour: blue until its advantage is read, then by sign
    let col = '#5AA9E6';
    let lit = BLUE_LIT;
    if (k === 2 && adv04 > 0) {
      const red = flipShown > 0 && mixU > 0.02 ? clamp01(-advMixed04 / 0.02) * clamp01(flip * 2) : 0;
      const grey = flipShown > 0 && mixU > 0.02 ? 1 - clamp01(Math.abs(advMixed04) / 0.02) : 0;
      col = mix(mix('#5AA9E6', UP, adv04), GREY, grey * (1 - red));
      col = mix(col, DOWN, red);
      lit = red > 0.5 ? DOWN_LIT : UP_LIT;
    }
    if (toBars > 0 || boost > 0) {
      const sign = r > MU ? UP : DOWN;
      const u2 = Math.max(toBars, r > MU ? boost : 0);
      col = mix(col, sign, u2);
      if (u2 > 0.5) lit = r > MU ? UP_LIT : DOWN_LIT;
    }
    const drop = (1 - smooth(u)) * -60;
    // the bar
    if (Math.abs(hpx) > 0.5) {
      const top = up ? BY - hpx : BY + 14;
      beam.push(
        <g key={`bar${k}`}>
          <rect x={x - 19} y={top} width={38} height={Math.abs(hpx)} rx={4} fill={up ? UP : DOWN} opacity={0.92} />
          <rect x={x - 19} y={top} width={9} height={Math.abs(hpx)} rx={3} fill="#fff" opacity={0.16} />
        </g>,
      );
    }
    // the dot rides on top of an up bar, shrinks into the bar when everything becomes bars
    const dotR = DR * lerp(1, 0, toBars) * (1 + 0.25 * bump(adv04 * (k === 2 ? 1 : 0)) + 0.06 * Math.sin(life * Math.PI * 2 * 7 + k));
    const dy = (hpx > 0 ? BY - hpx - 2 : DOT_Y) + drop;
    beam.push(<Dot key={`dot${k}`} x={x} y={dy} r={dotR} color={col} lit={lit} glow={k === 2 ? 0.6 * bump(push) : 0} />);
    beam.push(
      <Label key={`val${k}`} x={x} y={dy - DR - 14} size={28} color={INK} weight={700} opacity={clamp01(u * 2) * (1 - toBars) * (R[k] > MU ? 1 - boost : 1)}>
        {r.toFixed(1)}
      </Label>,
    );
    if (toBars > 0)
      beam.push(
        <Label key={`name${k}`} x={x} y={R[k] > MU ? BY + 44 : BY - 14} size={24} color={SOFT} weight={600} opacity={toBars}>
          {r.toFixed(1)}
        </Label>,
      );
  });

  // ── the oracle dot: hovers, lands at 1.0, slides, is parked, becomes the anchor ──
  const railIn = smooth(v('rail'));
  if (oraIn > 0) {
    const onBeamY = DOT_Y;
    const hoverY = 170;
    const yLand = lerp(hoverY, onBeamY, land);
    const ox = px(oraPos);
    const yNow = lerp(yLand, PARK.y, lift);
    const ax = lerp(ox, RAIL.cx, railIn);
    const anchorH = anchorHeight(anchor, cap) * BAR;
    const ay = lerp(yNow, BY - DR - 1 - anchorH, railIn);
    const r = DR * lerp(1, 0.0, smooth(anchor * 1.5));
    const node = (
      <g key="ora" opacity={clamp01(oraIn * 2)}>
        <Dot x={ax} y={ay} r={r} color={AMBER} lit={AMBER_LIT} star glow={0.5 * bump(land * 1.2) + 0.3} />
        <Label x={ax} y={ay - DR - 14} size={28} color={AMBER_LIT} weight={800} opacity={(1 - railIn) * (1 - v('zoomed') * (1 - v('unzoom')))}>
          {`oracle ${oraPos.toFixed(1)}`}
        </Label>
      </g>
    );
    // while it sits on the beam it tilts with it
    if (land > 0.98 && lift < 0.02) beam.push(node);
    else over.push(node);
    const nim = v('notInMean') * (1 - v('nimOut'));
    if (nim > 0)
      over.push(
        <Label key="nim" x={PARK.x} y={PARK.y + DR + 34} size={24} color={AMBER_LIT} weight={600} opacity={nim}>
          not in the mean
        </Label>,
      );
  }

  // ── the pivot (fulcrum) and the mean line ────────────────────────────────
  const meanIn = v('meanIn');
  if (ruler > 0.3) {
    const fo = clamp01(ruler * 2 - 0.6);
    over.push(
      <g key="fulc" opacity={fo}>
        <line x1={RX0 - 40} y1={BY + 76} x2={RX1 + 40} y2={BY + 76} stroke={SOFT} strokeOpacity={0.12} strokeWidth={2} />
        <path d={`M${fx},${BY + 16} L${fx + 34},${BY + 74} L${fx - 34},${BY + 74} Z`} fill={`url(#${UID}-fulc)`} stroke="#c6d2e4" strokeOpacity={0.5} strokeWidth={1.5} />
        {v('lockU') > 0 && <Lock cx={fx} cy={BY + 56} s={0.9 * v('lockU')} color={MEAN} />}
      </g>,
    );
  }
  // the ghost of the policy mean while the pivot is away from it
  const away = clamp01((fulc - MU) / 0.015);
  if (meanIn > 0 && away > 0) {
    over.push(<MeanLine key="ghost" x={px(MU)} y0={FLAG_Y} y1={BY - 2} label="policy mean 0.30" opacity={away * 0.85} color="#b9c8de" flagSide="left" size={24} />);
  }
  // the red band between the policy mean and the mixed pivot
  if (flipShown > 0 && away > 0) {
    over.push(
      <rect key="band" x={px(MU)} y={FLAG_Y + 4} width={fx - px(MU)} height={BY - FLAG_Y - 4} fill={DOWN} opacity={0.2 * clamp01(flip * 2) * away} />,
    );
  }
  if (meanIn > 0) {
    const label = away > 0.5 ? `mixed mean ${f2(fulc)}` : `policy mean ${f2(fulc)}`;
    const pulse = bump(v('still'));
    over.push(
      <g key="mean">
        {pulse > 0.01 && <rect x={fx - 10} y={FLAG_Y} width={20} height={BY - FLAG_Y} rx={10} fill={MEAN} opacity={0.12 * pulse} />}
        <MeanLine x={fx} y0={FLAG_Y} y1={BY - 2} grow={meanIn} label={oraIn < 0.5 ? `mean ${f2(fulc)}` : label} size={26} />
      </g>,
    );
  }

  // ── advantage arrows and their sums ──────────────────────────────────────
  const ay = 254;
  const greenO = clamp01(adv04 * 1.5) * (1 - v('l5Out'));
  if (greenO > 0) {
    over.push(
      <g key="green" opacity={greenO}>
        <Arrow x1={px(MU)} y1={ay} x2={px(0.4) - 4} y2={ay} u={smooth(adv04)} color={UP_LIT} width={6} head={16} />
        <Label x={px(0.4) - 10} y={ay - 22} size={28} anchor="end" color={UP_LIT} weight={800}>
          0.40 − 0.30 = +0.10
        </Label>
      </g>,
    );
  }
  const redO = clamp01(flip * 2) * (1 - l3Out);
  if (redO > 0) {
    over.push(
      <g key="red" opacity={redO}>
        <Arrow x1={px(0.44)} y1={ay} x2={px(0.4) + 4} y2={ay} u={smooth(flip)} color={DOWN_LIT} width={6} head={14} />
        <Label x={px(0.4) + 12} y={ay - 22} size={28} anchor="start" color={DOWN_LIT} weight={800}>
          0.40 − 0.44 = −0.04
        </Label>
        <Label x={px(0.4) - 26} y={BY + 52} size={26} anchor="end" color={DOWN_LIT} weight={800}>
          pushed down
        </Label>
      </g>,
    );
  }

  // ── sums under the beam ──────────────────────────────────────────────────
  const sum1 = v('sum1') * (1 - v('sum2'));
  const sum2 = v('sum2') * (1 - v('invLbl'));
  const sumX = 560;
  const sumY = 470;
  if (sum1 > 0)
    over.push(
      <Label key="sum1" x={sumX} y={sumY} size={30} weight={700} opacity={sum1}>
        (0.0 + 0.2 + 0.4 + 0.6) ÷ 4 = 0.30
      </Label>,
    );
  if (sum2 > 0)
    over.push(
      <Label key="sum2" x={sumX} y={sumY} size={30} weight={700} opacity={sum2}>
        (0.0 + 0.2 + 0.4 + 0.6 + 1.0) ÷ 5 = 0.44
      </Label>,
    );
  const inv = v('invLbl') * (1 - v('lift'));
  if (inv > 0) {
    over.push(
      <Label key="inv" x={px(0.37)} y={478} size={38} color={DOWN_LIT} weight={800} opacity={inv * clamp01(-advMixed04 / 0.02)}>
        advantage inversion
      </Label>,
    );
    const wi = v('whatIf') * (1 - v('back10'));
    const b10 = v('back10');
    over.push(
      <Label key="wi" x={1190} y={84} size={26} anchor="end" color={SOFT} weight={600} opacity={inv * wi}>
        what if oracle 0.8: (0.8 − 0.30) ÷ 5 = 0.10
      </Label>,
    );
    over.push(
      <Label key="b10" x={1190} y={84} size={26} anchor="end" color={INK} weight={700} opacity={inv * b10}>
        oracle 1.0: (1.0 − 0.30) ÷ 5 = 0.14
      </Label>,
    );
  }

  // ── tags: example and definitions ────────────────────────────────────────
  over.push(
    <Label key="tagEx" x={RX0 - 10} y={82} size={24} anchor="start" color={SOFT} weight={600} opacity={v('tagEx')}>
      an example: 4 sampled answers
    </Label>,
  );
  const defs: [number, string, number][] = [
    [v('defReward') * (1 - v('defAdv')), 'reward = an answer’s score', 82],
    [v('defPolicy') * (1 - v('defAdv')), 'policy = the model being trained', 116],
    [v('defAdv') * (1 - v('defBase')), 'advantage = reward − mean', 82],
    [v('defBase') * (1 - v('zoomed')), 'baseline = the mean we compare with', 82],
  ];
  defs.forEach(([o, text, y], i) => {
    if (o > 0)
      over.push(
        <Label key={`def${i}`} x={1190} y={y} size={24} anchor="end" color={SOFT} weight={500} opacity={o}>
          {text}
        </Label>,
      );
  });

  // ── line 5: how often an above-average answer still ends up negative ────
  const flipO = (1 - v('flipOut'));
  const fa = smooth(v('flipA')) * flipO;
  const fb = smooth(v('flipB')) * flipO;
  if (fa > 0) {
    const bx = 800;
    const pxPct = 11;
    over.push(
      <g key="flips">
        <Label x={bx - 12} y={86} size={24} anchor="end" color={SOFT} weight={600} opacity={fa}>
          oracle in the mean
        </Label>
        <rect x={bx} y={66} width={22.4 * pxPct * fa} height={26} rx={4} fill={GREY} opacity={fa} />
        <Label x={bx + 22.4 * pxPct * fa + 10} y={88} size={26} anchor="start" color={INK} weight={800} opacity={fa}>
          22.4%
        </Label>
        <Label x={bx - 12} y={126} size={24} anchor="end" color={SOFT} weight={600} opacity={fb}>
          OraRL before pruning
        </Label>
        <rect x={bx} y={108} width={1.9 * pxPct * fb} height={26} rx={4} fill={DOWN} opacity={fb} />
        <Label x={bx + 1.9 * pxPct * fb + 10} y={130} size={26} anchor="start" color={DOWN_LIT} weight={800} opacity={fb}>
          1.9%
        </Label>
        <Label x={1240} y={166} size={22} anchor="end" color={SOFT} weight={500} opacity={fa}>
          share of above-average rollouts pushed below zero
        </Label>
      </g>,
    );
  }

  // ── line 6: the bounded boost and the gap to the oracle ──────────────────
  const ceil = v('ceiling') * (1 - l6Out);
  if (ceil > 0) {
    const y = BY - 0.56 * BAR;
    over.push(
      <g key="ceil" opacity={ceil}>
        <line x1={px(0.33)} y1={y} x2={px(0.68)} y2={y} stroke={UP_LIT} strokeWidth={3} strokeDasharray="10 7" />
        <Label x={px(0.68) + 12} y={y + 9} size={26} anchor="start" color={UP_LIT} weight={700}>
          bounded boost
        </Label>
      </g>,
    );
  }
  if (boost > 0 && l6Out < 1) {
    [2, 3].forEach((k) => {
      const top = BY - barOf(k) * BAR - 2 * DR - 6;
      over.push(<Arrow key={`ua${k}`} x1={px(R[k]) + 36} y1={BY - 6} x2={px(R[k]) + 36} y2={Math.min(BY - 30, top + 30)} u={boost} color={UP_LIT} width={4} head={12} opacity={(1 - l6Out) * bump(v('boost') * 0.9 + 0.1)} />);
    });
  }
  const gap = v('gapBr') * (1 - l6Out);
  if (gap > 0) {
    const y = BY + 104;
    const x0 = px(MU);
    const x1 = lerp(x0, px(1), gap);
    over.push(
      <g key="gap" opacity={1 - l6Out}>
        <path d={`M${x0},${y - 12} V${y} H${x1} V${y - 12}`} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
        <Label x={(x0 + px(1)) / 2} y={y + 34} size={26} color={AMBER_LIT} weight={700} opacity={clamp01(gap * 2 - 1)}>
          gap to oracle sets the boost
        </Label>
      </g>,
    );
  }
  const still = v('still') * (1 - l6Out);
  if (still > 0)
    over.push(
      <Label key="still" x={px(MU)} y={FLAG_Y - 52} size={24} color={MEAN} weight={600} opacity={clamp01(still * 3)}>
        baseline stays at 0.30
      </Label>,
    );

  // ── line 7: advantages add up to zero ────────────────────────────────────
  const zs = v('zeroSum') * (1 - v('zeroOut'));
  if (zs > 0) {
    const upTot = CENTRED.filter((a) => a > 0).reduce((a, b) => a + b, 0) * BAR;
    const dnTot = -CENTRED.filter((a) => a < 0).reduce((a, b) => a + b, 0) * BAR;
    const g = smooth(zs);
    over.push(
      <g key="zs" opacity={zs}>
        <rect x={730} y={BY - upTot * g} width={34} height={upTot * g} rx={4} fill={UP} />
        <rect x={730} y={BY - upTot * g} width={34} height={CENTRED[3] * BAR * g} rx={4} fill="#fff" opacity={0.12} />
        <rect x={776} y={BY + 14} width={34} height={dnTot * g} rx={4} fill={DOWN} />
        <rect x={776} y={BY + 14} width={34} height={-CENTRED[0] * BAR * g} rx={4} fill="#fff" opacity={0.12} />
        <Label x={747} y={BY - upTot * g - 14} size={22} color={UP_LIT} weight={700}>
          ups, added
        </Label>
        <Label x={793} y={BY + 14 + dnTot * g + 28} size={22} color={DOWN_LIT} weight={700}>
          downs, added
        </Label>
        <Label x={826} y={BY + 52} size={30} anchor="start" color={INK} weight={800}>
          up = down
        </Label>
        <Label x={826} y={BY + 86} size={24} anchor="start" color={SOFT} weight={600}>
          advantages sum to zero
        </Label>
      </g>,
    );
  }

  // ── line 8: the oracle's own rail, its anchor, the cap ───────────────────
  if (railIn > 0) {
    const ah = anchorHeight(anchor, cap) * BAR;
    over.push(
      <g key="rail" opacity={railIn}>
        <rect x={RAIL.x0} y={BY} width={RAIL.x1 - RAIL.x0} height={14} rx={7} fill={`url(#${UID}-beam)`} />
        <rect x={RAIL.x0} y={BY} width={RAIL.x1 - RAIL.x0} height={14} rx={7} fill={AMBER} opacity={0.25} />
      </g>,
    );
    if (ah > 0.5) {
      over.push(
        <g key="anchorBar">
          <ellipse cx={RAIL.cx} cy={BY - ah / 2} rx={50} ry={ah / 2 + 30} fill={`url(#${UID}-glow-amber)`} opacity={0.5} />
          <rect x={RAIL.cx - 22} y={BY - ah} width={44} height={ah} rx={5} fill={AMBER} />
          <rect x={RAIL.cx - 22} y={BY - ah} width={11} height={ah} rx={4} fill="#fff" opacity={0.18} />
          <path d={starPath(RAIL.cx, BY - ah + 18, 10)} fill="#fff3d6" />
        </g>,
      );
      over.push(
        <Label key="anchorL" x={RAIL.cx} y={BY - ah - 18} size={28} color={AMBER_LIT} weight={800} opacity={clamp01(anchor * 2)}>
          oracle anchor
        </Label>,
      );
    }
  }
  if (cap > 0) {
    const y = BY - CAP * BAR;
    const x0 = px(R[3]) - 20;
    over.push(
      <g key="cap" opacity={clamp01(cap * 2)}>
        <line x1={x0} y1={y} x2={lerp(x0, RAIL.x1 + 4, cap)} y2={y} stroke={MEAN} strokeWidth={3} strokeDasharray="10 7" />
        <Label x={(x0 + RAIL.x0) / 2 + 34} y={y + 40} size={24} color={SOFT} weight={600} opacity={1 - update}>
          capped near the tallest policy bar
        </Label>
      </g>,
    );
  }

  // ── line 9: the baseline never moves; a dip is spread; one update ────────
  const lockU = v('lockU');
  if (lockU > 0)
    over.push(
      <Label key="never" x={px(MU)} y={478} size={26} color={MEAN} weight={700} opacity={clamp01(lockU * 2)}>
        the anchor never moves the policy mean
      </Label>,
    );
  if (dip > 0) {
    const ghostH = -DIP * BAR * dip * (1 - spread);
    over.push(
      <g key="dip">
        {ghostH > 0.5 && <rect x={RAIL.cx - 22} y={BY + 14} width={44} height={ghostH} rx={4} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} strokeDasharray="6 5" />}
        <Label x={1190} y={478} size={24} anchor="end" color={AMBER_LIT} weight={600} opacity={clamp01(dip * 2)}>
          {spread < 0.5 ? 'if the oracle dips below 0' : 'if so: spread to kept rows'}
        </Label>
      </g>,
    );
    // the shortfall travelling to the four policy bars
    if (spread > 0 && spread < 1) {
      R.forEach((r, k) => {
        const x = lerp(RAIL.cx, px(r), spread);
        const y = BY + 30 + Math.sin(spread * Math.PI) * -150;
        over.push(<rect key={`sp${k}`} x={x - 14} y={y} width={28} height={-SPREAD * BAR} rx={2} fill={AMBER_LIT} opacity={0.9} />);
      });
    }
    if (spread > 0.95) {
      R.forEach((r, k) => {
        const a = barOf(k);
        const yTip = a > 0 ? BY - a * BAR : BY + 14 - a * BAR;
        over.push(<Arrow key={`spA${k}`} x1={px(r) + 32} y1={yTip - 24} x2={px(r) + 32} y2={yTip + 4} color={AMBER_LIT} width={3} head={9} opacity={clamp01((spread - 0.95) * 20)} />);
      });
    }
  }
  if (update > 0) {
    const u = smooth(update);
    const flow = life * 160;
    const bx = BOX.x + BOX.w / 2;
    const by = BOX.y + BOX.h;
    const sources = [...R.map((r, k) => ({ x: px(r), y: barOf(k) > 0 ? BY - barOf(k) * BAR - 6 : BY - 8, c: barOf(k) > 0 ? UP_LIT : DOWN_LIT })), { x: RAIL.cx - 26, y: BY - (anchorHeight(anchor, cap) * BAR) / 2, c: AMBER_LIT }];
    sources.forEach((p, i) => {
      const d = `M${p.x},${p.y} C${p.x},${p.y - 90} ${bx},${by + 110} ${bx},${by + 4}`;
      over.push(
        <path key={`fl${i}`} d={d} fill="none" stroke={p.c} strokeWidth={3} strokeOpacity={0.75 * u} strokeDasharray="4 12" strokeDashoffset={-flow} strokeLinecap="round" />,
      );
    });
    over.push(
      <g key="box" opacity={clamp01(update * 2)} transform={`translate(${bx},${BOX.y + BOX.h / 2}) scale(${lerp(0.7, 1, u)})`}>
        <rect x={-BOX.w / 2} y={-BOX.h / 2} width={BOX.w} height={BOX.h} rx={14} fill="#1c2638" stroke={MEAN} strokeWidth={2.5} />
        <text x={0} y={11} fontSize={30} fontWeight={800} fill={INK} textAnchor="middle" fontFamily={ui}>
          one update
        </text>
      </g>,
    );
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9d4e6" />
          <stop offset="0.5" stopColor="#8796ae" />
          <stop offset="1" stopColor="#566279" />
        </linearGradient>
        <linearGradient id={`${UID}-fulc`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbe4f2" />
          <stop offset="1" stopColor="#5d6a82" />
        </linearGradient>
      </defs>
      <g transform={`rotate(${tiltDeg.toFixed(3)} ${fx} ${BY + 16})`}>{beam}</g>
      {over}
    </Camera>
  );
}

/** the oracle's anchor bar, in units: rises past the cap, then is held at it */
function anchorHeight(anchor: number, cap: number) {
  const rise = smooth(anchor) * 0.72;
  return lerp(rise, Math.min(rise, CAP), cap);
}

export const vizScene = () => scene;
