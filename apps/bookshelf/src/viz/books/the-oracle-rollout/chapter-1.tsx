// The Oracle Rollout, chapter 1: eight blue answers fill the group board, the cream annotation is poured through a
// funnel into an amber ninth slab that slides into the group, and the one assumption under it all is named.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  AnnotationCard,
  Arrow,
  BLUE_LIT,
  CREAM,
  CastDefs,
  Cross,
  DOWN,
  DOWN_LIT,
  Filmstrip,
  INK,
  Label,
  Lock,
  MEAN,
  MODEL_LIT,
  ModelOrb,
  SOFT,
  Slab,
  Tick,
  UP_LIT,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-oracle-rollout-1';

// ── layout ─────────────────────────────────────────────────────────────────
const SX = 770; // slab left
const SW = 420;
const SH = 36;
const slotY = (i: number) => (i < 8 ? 92 + 43 * i : 92 + 43 * 8 + 8);
const FX0 = 748;
const FX1 = 1212;
const FY0 = 74;
const FY_8 = slotY(7) + SH + 18;
const FY_9 = slotY(8) + SH + 18;
const CARD = { cx: 270, cy: 242, w: 170, h: 200 };
const CARD_START = { cx: 520, cy: 372 };
const FUN = { cx: 270, top: 374, neck: 420, tip: 432, w: 150 };
const ORB = { cx: 560, cy: 132, r: 40 };
const MID = 560; // the middle column
const S9Y = slotY(8);

// particles poured through the funnel
const DROPS = (() => {
  const r = mulberry32(7);
  return Array.from({ length: 14 }, (_, k) => ({ x0: CARD.cx - 60 + r() * 120, delay: k / 14, w: 10 + r() * 18 }));
})();

const NAMES = [
  'life', 'filmIn', 'cardIn', 'cardPulse', 'correctIn', 'settle', 'jobArrow', 'frameIn', 'l0Out', 'orbIn', 'fill',
  'onpol', 'onpolOut', 'funIn', 'pour', 'form', 'known', 'slide', 'count9', 'tagOracle', 'tagRollout', 'glow8',
  'l3Out', 'adIn', 'sweep', 'kInt', 'kBox', 'kText', 'own', 'l4Out', 'pin', 'groupHi', 'orbBack', 'apart', 'rays',
  'crossU', 'detach', 'truth', 'l6Out', 'assume', 'valid', 'noisy', 'stamp', 'jam', 'stop', 'tornOut',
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
  tl.tween(cam, { x: 640, y: 352, k: 1.025 }, { at: 0, dur: voice.duration - 1, ease: ease.linear });

  // line 0: video task, annotation = the correct answer, one job: score
  go('filmIn', 0.1, 0.6);
  go('cardIn', voice.on(0, 'annotation') - 0.1, 0.7, ease.move);
  go('cardPulse', voice.on(0, 'annotation') + 0.5, 0.8, ease.linear);
  go('correctIn', voice.on(0, 'correct') - 0.15, 0.5);
  go('settle', voice.on(0, 'usually'), 1.1, ease.move);
  go('jobArrow', voice.on(0, 'one job'), 0.9, ease.draw);
  go('frameIn', voice.on(0, 'score'), 1.4, ease.draw);
  go('l0Out', voice.at(1) - 0.1, 0.5, ease.move);

  // line 1: eight sampled answers
  go('orbIn', voice.on(1, 'model') - 0.1, 0.6);
  go('fill', voice.on(1, 'samples'), voice.after(1, 'answers') - voice.on(1, 'samples'), ease.linear);
  go('onpol', voice.on(1, 'on-policy') - 0.1, 0.6);
  go('onpolOut', voice.at(2) + 0.6, 0.5);

  // line 2: second job, serialize
  go('funIn', voice.on(2, 'second') - 0.1, 0.6);
  go('pour', voice.on(2, 'serialize'), 1.9, ease.linear);
  go('form', voice.on(2, 'serialize') + 0.5, 1.8, ease.move);

  // line 3: appended as the oracle rollout, none replaced
  go('known', voice.on(3, 'known-correct') - 0.1, 0.5);
  go('slide', voice.on(3, 'appended'), 1.3, ease.move);
  go('count9', voice.on(3, 'appended') + 0.2, 0.7, ease.move);
  go('tagOracle', voice.on(3, 'oracle') - 0.1, 0.5);
  go('tagRollout', voice.on(3, 'rollout') - 0.1, 0.5);
  go('glow8', voice.on(3, 'none'), 1.8, ease.linear);
  go('l3Out', voice.at(4) - 0.05, 0.5, ease.move);

  // line 4: one task adapter for every row
  go('adIn', voice.on(4, 'task adapter') - 0.1, 0.5);
  go('sweep', voice.on(4, 'evaluates'), 2.0, ease.linear);
  go('kInt', voice.on(4, 'interval') - 0.1, 0.5, ease.pop);
  go('kBox', voice.on(4, 'box') - 0.1, 0.5, ease.pop);
  go('kText', voice.on(4, 'text') - 0.1, 0.5, ease.pop);
  go('own', voice.on(4, 'keeps'), 1.0, ease.move);
  go('l4Out', voice.at(5) - 0.05, 0.5, ease.move);

  // line 5: exactly one oracle row, one group
  go('pin', voice.on(5, 'exactly') - 0.05, 0.6, ease.pop);
  go('groupHi', voice.on(5, 'same group') - 0.1, 0.7);

  // line 6: not a model sample; a detached target from ground truth
  go('orbBack', voice.at(6) - 0.2, 0.5);
  go('apart', voice.on(6, 'not'), 0.9, ease.move);
  go('rays', voice.on(6, 'not'), 0.8, ease.draw);
  go('crossU', voice.on(6, 'another model') + 0.1, 0.5, ease.pop);
  go('detach', voice.on(6, 'detached') - 0.1, 0.6, ease.pop);
  go('truth', voice.on(6, 'derived'), 1.0, ease.draw);
  go('l6Out', voice.at(7) + 0.1, 0.6, ease.move);

  // line 7: the assumption, the untested labels, the stop
  go('assume', voice.on(7, 'assumes') - 0.1, 0.6);
  go('valid', voice.on(7, 'written'), 1.0, ease.move);
  go('noisy', voice.on(7, 'noisy') - 0.05, 0.7, ease.move);
  go('stamp', voice.on(7, 'never') - 0.05, 0.4, ease.pop);
  go('jam', voice.on(7, 'failed'), 0.8, ease.move);
  go('stop', voice.on(7, 'stops') - 0.05, 0.5, ease.pop);
  go('tornOut', voice.after(7, 'run') + 0.1, 0.6, ease.move);
  return { tl, cam, ch };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Funnel({ o, glow }: { o: number; glow: number }) {
  if (o <= 0.001) return null;
  const { cx, top, neck, tip, w } = FUN;
  return (
    <g opacity={o}>
      {glow > 0.01 && <ellipse cx={cx} cy={(top + tip) / 2} rx={w * 0.7} ry={50} fill={`url(#${UID}-glow-amber)`} opacity={glow} />}
      <path
        d={`M${cx - w / 2},${top} L${cx + w / 2},${top} L${cx + 13},${neck} L${cx + 13},${tip} L${cx - 13},${tip} L${cx - 13},${neck} Z`}
        fill="#2b3446"
        stroke="#8fa0bb"
        strokeWidth={2}
      />
      <path d={`M${cx - w / 2 + 10},${top + 5} L${cx - 9},${neck - 2}`} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={3} />
      <ellipse cx={cx} cy={top} rx={w / 2} ry={7} fill="#1a2030" stroke="#8fa0bb" strokeWidth={2} />
    </g>
  );
}

function IntervalIcon({ x, y, s, glow }: { x: number; y: number; s: number; glow: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-46} y={-6} width={92} height={12} rx={6} fill="#2b3446" />
      <rect x={-12} y={-10} width={36} height={20} rx={5} fill={MODEL_LIT} opacity={0.7 + 0.3 * glow} />
    </g>
  );
}
function BoxIcon({ x, y, s, glow }: { x: number; y: number; s: number; glow: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-40} y={-26} width={80} height={52} rx={4} fill="#2b3446" />
      <rect x={-14} y={-15} width={34} height={28} fill="none" stroke={UP_LIT} strokeWidth={3.5} opacity={0.7 + 0.3 * glow} />
    </g>
  );
}
function TextIcon({ x, y, s, glow }: { x: number; y: number; s: number; glow: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-40} y={-24} width={80} height={48} rx={12} fill="#2b3446" />
      <text x={0} y={9} fontSize={26} fontWeight={800} fill={BLUE_LIT} textAnchor="middle" fontFamily={ui} opacity={0.7 + 0.3 * glow}>
        “B”
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const life = v('life');
  const l0Out = v('l0Out');
  const settle = smooth(v('settle'));
  const cardIn = v('cardIn');
  const fill = v('fill');
  const form = v('form');
  const slide = v('slide');
  const ap = smooth(v('apart'));
  const sweep = v('sweep');
  const adapter = v('adIn') * (1 - v('l4Out'));
  const l3Out = v('l3Out');
  const l6Out = v('l6Out');
  const tornOut = v('tornOut');
  const stop = v('stop');
  const assume = v('assume');
  const bob = Math.sin(life * Math.PI * 2 * 22);
  const s9x = SX - 28 * ap;
  const s9y = S9Y + 8 * ap;

  const nodes: ReactNode[] = [];

  // ── the board frame ──────────────────────────────────────────────────────
  const frameIn = v('frameIn');
  const groupHi = v('groupHi') * (1 - stop);
  const fy1 = lerp(FY_8, FY_9, smooth(slide));
  if (frameIn > 0) {
    const per = 2 * (FX1 - FX0) + 2 * (FY_9 - FY0);
    const stroke = stop > 0.5 ? DOWN : groupHi > 0 ? MEAN : '#5d6b85';
    nodes.push(
      <g key="frame">
        <rect
          x={FX0}
          y={FY0}
          width={FX1 - FX0}
          height={fy1 - FY0}
          rx={18}
          fill="#141c2c"
          fillOpacity={0.55 * frameIn}
          stroke={stroke}
          strokeOpacity={0.55 + 0.35 * Math.max(groupHi, stop)}
          strokeWidth={2 + 1.5 * Math.max(groupHi, stop)}
          strokeDasharray={`${per * frameIn} ${per}`}
        />
        {groupHi > 0.01 && (
          <g opacity={groupHi}>
            <rect x={(FX0 + FX1) / 2 - 86} y={FY0 - 18} width={172} height={36} rx={18} fill="#1d2636" stroke={MEAN} strokeWidth={2} />
            <Label x={(FX0 + FX1) / 2} y={FY0 + 9} size={24} weight={700}>
              same group
            </Label>
          </g>
        )}
      </g>,
    );
  }

  // ── the model orb ────────────────────────────────────────────────────────
  const orbO = Math.max(v('orbIn') * (1 - l3Out), v('orbBack')) * (1 - assume);
  if (orbO > 0) {
    nodes.push(<ModelOrb key="orb" uid={UID} cx={ORB.cx} cy={ORB.cy} r={ORB.r} turn={life * 6} opacity={orbO} pulse={bump(fill)} />);
    nodes.push(
      <Label key="orbL" x={ORB.cx} y={ORB.cy + 74} size={26} color={MODEL_LIT} opacity={orbO}>
        the model
      </Label>,
    );
  }

  // rays: the eight are the model's own; the ninth is not (line 6)
  const rays = v('rays') * (1 - l6Out);
  if (rays > 0) {
    for (let i = 0; i < 8; i++) {
      const ty = slotY(i) + SH / 2 - 3 * ap;
      nodes.push(
        <line
          key={`ray${i}`}
          x1={ORB.cx + 34}
          y1={ORB.cy + 4}
          x2={lerp(ORB.cx + 34, SX - 8, rays)}
          y2={lerp(ORB.cy + 4, ty, rays)}
          stroke={MODEL_LIT}
          strokeOpacity={0.45}
          strokeWidth={2}
        />,
      );
    }
    const x0 = ORB.cx + 14;
    const y0 = ORB.cy + 40;
    const x1 = s9x - 8;
    const y1 = s9y + SH / 2;
    nodes.push(
      <line key="ray9" x1={x0} y1={y0} x2={lerp(x0, x1, rays)} y2={lerp(y0, y1, rays)} stroke={MODEL_LIT} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 6" />,
    );
    nodes.push(<Cross key="x9" cx={lerp(x0, x1, 0.2)} cy={lerp(y0, y1, 0.2)} s={1.1 * v('crossU')} opacity={1 - l6Out} />);
  }

  // ── slabs ────────────────────────────────────────────────────────────────
  const glow8 = bump(v('glow8'));
  const veil = 1 - 0.55 * smooth(stop);
  for (let i = 0; i < 8; i++) {
    const u = smooth(stag(fill, i, 8, 1.2));
    if (u <= 0) continue;
    const sweepHere = adapter > 0 ? bump((sweep * 10.4 - i) / 1.4) : 0;
    const x = lerp(ORB.cx - SW * 0.08, SX, u);
    const y = lerp(ORB.cy - SH * 0.1, slotY(i), u) - 3 * ap;
    const k = lerp(0.18, 1, u);
    nodes.push(
      <Slab key={`s${i}`} uid={UID} x={x} y={y} w={SW * k} h={SH * k} n={i + 1} opacity={clamp01(u * 3) * veil} glow={Math.max(glow8, sweepHere) * 0.9} />,
    );
  }

  // the oracle slab: born under the funnel, slides into slot 9
  if (form > 0) {
    const sl = smooth(slide);
    const w = lerp(40, SW, smooth(form));
    const hover = (1 - sl) * 3 * bob * clamp01(form * 2 - 1);
    const x = lerp(CARD.cx - w / 2, SX, sl) - 28 * ap;
    const y = lerp(S9Y, S9Y, sl) + hover + 8 * ap;
    const sweepHere = adapter > 0 ? bump((sweep * 10.4 - 8) / 1.4) : 0;
    nodes.push(
      <Slab
        key="s9"
        uid={UID}
        x={x}
        y={y}
        w={w}
        h={SH}
        n={9}
        kind="amber"
        opacity={clamp01(form * 3) * veil}
        lines={clamp01(form * 1.4 - 0.4)}
        glow={Math.max(0.5 * bump(form), sweepHere, 0.6 * v('pin') * (1 - l6Out * 0.4)) * 0.9}
      />,
    );
    const known = v('known') * (1 - smooth(slide * 1.5));
    if (known > 0.01)
      nodes.push(
        <Label key="known" x={x + w / 2} y={y - 16} size={28} color={AMBER_LIT} opacity={known} weight={700}>
          known-correct
        </Label>,
      );
    const det = v('detach');
    if (det > 0) nodes.push(<Lock key="lock" cx={x + SW - 22} cy={y + SH / 2 - 2} s={det * 0.95} color="#fff3d6" opacity={veil} />);
  }

  // ── left: video, card, funnel ────────────────────────────────────────────
  const film = v('filmIn') * (1 - l0Out);
  if (film > 0) {
    const fw = lerp(640, 320, settle);
    const fh = lerp(124, 70, settle);
    nodes.push(<Filmstrip key="film" uid={UID} x={lerp(320, 110, settle)} y={lerp(64, 52, settle)} w={fw} h={fh} scroll={life * 14} opacity={film} />);
    nodes.push(
      <Label key="filmL" x={lerp(640, 520, settle)} y={lerp(234, 97, settle)} size={lerp(34, 28, settle)} opacity={film}>
        video task
      </Label>,
    );
  }
  const funO = v('funIn');
  nodes.push(<Funnel key="fun" o={funO} glow={0.8 * v('truth') * (1 - l6Out)} />);
  const funLbl = funO * (1 - v('known'));
  if (funLbl > 0) {
    nodes.push(
      <g key="funL" opacity={funLbl}>
        <Label x={FUN.cx + 94} y={FUN.top + 26} size={28} anchor="start" color={AMBER_LIT} weight={700}>
          second job: serialize
        </Label>
        <Label x={FUN.cx + 94} y={FUN.top + 58} size={24} anchor="start" color={SOFT} weight={500} opacity={clamp01(v('pour') * 3)}>
          = write it as an answer
        </Label>
      </g>,
    );
  }
  const pour = v('pour');
  if (pour > 0 && pour < 1) {
    DROPS.forEach((d, k) => {
      const u = clamp01(pour * 1.8 - d.delay);
      if (u <= 0 || u >= 1) return;
      const y = lerp(CARD.cy + CARD.h / 2 - 20, FUN.tip + 6, u);
      const x = lerp(d.x0, CARD.cx, smooth(u * 1.3));
      nodes.push(<rect key={`d${k}`} x={x - d.w / 2} y={y} width={d.w * (1 - u * 0.5)} height={5} rx={2.5} fill={u > 0.75 ? AMBER_LIT : '#8a7a58'} opacity={0.9} />);
    });
  }

  // the card
  if (cardIn > 0) {
    const pulse = bump(v('cardPulse'));
    const cx = lerp(CARD_START.cx, CARD.cx, settle);
    const cy = lerp(CARD_START.cy + 90 * (1 - smooth(cardIn)), CARD.cy, settle);
    const truthGlow = v('truth') * (1 - l6Out);
    nodes.push(
      <g key="card">
        {(pulse > 0.01 || truthGlow > 0.01) && (
          <ellipse cx={cx} cy={cy} rx={CARD.w * 0.9} ry={CARD.h * 0.75} fill={`url(#${UID}-glow)`} opacity={0.5 * Math.max(pulse, truthGlow)} />
        )}
        <AnnotationCard uid={UID} cx={cx} cy={cy} w={CARD.w * (1 + 0.05 * pulse)} h={CARD.h * (1 + 0.05 * pulse)} opacity={clamp01(cardIn * 2)} />
      </g>,
    );
    const correct = v('correctIn') * (1 - l0Out);
    nodes.push(
      <Label key="correct" x={cx + 102} y={cy - lerp(10, 52, settle)} size={lerp(34, 28, settle)} anchor="start" color={CREAM} opacity={correct}>
        = the correct answer
      </Label>,
    );
  }
  // one job: score
  const job = v('jobArrow') * (1 - l0Out);
  if (job > 0) {
    const ay = CARD.cy + 34;
    nodes.push(<Arrow key="jobA" x1={CARD.cx + 102} y1={ay} x2={FX0 - 14} y2={ay} u={v('jobArrow')} color={CREAM} width={4} head={16} opacity={1 - l0Out} />);
    nodes.push(
      <Label key="jobL" x={(CARD.cx + 102 + FX0) / 2} y={ay - 18} size={30} color={CREAM} opacity={clamp01(v('jobArrow') * 2) * (1 - l0Out)}>
        one job: score
      </Label>,
    );
  }

  // ── middle column: counts and names ──────────────────────────────────────
  const count = Math.round(8 * clamp01(fill * 1.02));
  const cnt9 = smooth(v('count9'));
  const cntO = clamp01(fill * 8) * (1 - l3Out);
  if (cntO > 0) {
    nodes.push(
      <g key="count" opacity={cntO}>
        <text x={MID} y={300} fontSize={lerp(110, 84, cnt9)} fontWeight={800} fill={INK} textAnchor="middle" fontFamily={ui}>
          {cnt9 < 0.5 ? (
            <tspan fill={BLUE_LIT}>{count}</tspan>
          ) : (
            <>
              <tspan fill={BLUE_LIT}>8</tspan>
              <tspan fill={INK}> + </tspan>
              <tspan fill={AMBER_LIT}>1</tspan>
              <tspan fill={INK}> = 9</tspan>
            </>
          )}
        </text>
        <Label x={MID} y={340} size={28} color={SOFT} opacity={1 - cnt9}>
          {count === 1 ? 'answer' : 'answers'}
        </Label>
        <Label x={MID} y={340} size={28} color={SOFT} opacity={cnt9}>
          rows
        </Label>
      </g>,
    );
  }
  const onpol = v('onpol') * (1 - v('onpolOut'));
  if (onpol > 0) {
    const y0 = slotY(0) + 2;
    const y1 = slotY(7) + SH - 2;
    const ym = (y0 + y1) / 2;
    nodes.push(
      <g key="onpol" opacity={onpol}>
        <path
          d={`M${SX - 8},${y0} Q${SX - 20},${y0} ${SX - 20},${y0 + 14} V${ym - 10} L${SX - 30},${ym} L${SX - 20},${ym + 10} V${y1 - 14} Q${SX - 20},${y1} ${SX - 8},${y1}`}
          fill="none"
          stroke={BLUE_LIT}
          strokeWidth={3}
        />
        <Label x={MID} y={400} size={30} color={BLUE_LIT} weight={700}>
          on-policy
        </Label>
        <Label x={MID} y={434} size={24} color={SOFT} weight={500}>
          its own answers, compared
        </Label>
      </g>,
    );
  }
  nodes.push(
    <Label key="tagR" x={FX0 - 24} y={404} size={24} anchor="end" color={SOFT} weight={500} opacity={v('tagRollout') * (1 - l3Out)}>
      rollout = one answer in the group
    </Label>,
  );
  nodes.push(
    <Label key="tagO" x={FX0 - 24} y={S9Y + 27} size={26} anchor="end" color={AMBER_LIT} opacity={v('tagOracle') * (1 - l3Out)}>
      oracle = known-correct answer
    </Label>,
  );

  // ── line 4: the adapter sweep and the three answer kinds ─────────────────
  if (adapter > 0) {
    const yy = lerp(slotY(0) - 6, S9Y + SH + 6, clamp01(sweep));
    nodes.push(
      <g key="adapter" opacity={adapter}>
        <rect x={FX0 + 6} y={yy - 12} width={FX1 - FX0 - 12} height={24} rx={12} fill={MEAN} opacity={0.12} />
        <rect x={FX0 + 6} y={yy - 3} width={FX1 - FX0 - 12} height={6} rx={3} fill={MEAN} opacity={0.9} />
      </g>,
    );
    nodes.push(
      <g key="adL" opacity={adapter}>
        <Label x={MID} y={132} size={32} weight={700}>
          one task adapter
        </Label>
        <Label x={MID} y={170} size={26} color={SOFT} weight={500}>
          scores all 9 rows
        </Label>
      </g>,
    );
    const own = v('own');
    const kinds: [number, string, (p: { x: number; y: number; s: number; glow: number }) => ReactNode][] = [
      [v('kInt'), 'interval', (p) => <IntervalIcon {...p} />],
      [v('kBox'), 'box', (p) => <BoxIcon {...p} />],
      [v('kText'), 'text', (p) => <TextIcon {...p} />],
    ];
    kinds.forEach(([k, name, icon], j) => {
      if (k <= 0) return;
      const x = MID - 128 + j * 128;
      const y = 262;
      nodes.push(
        <g key={`kind${j}`} opacity={adapter * clamp01(k * 2)}>
          {icon({ x, y, s: lerp(0.6, 1, k), glow: bump(own * 3 - j) })}
          <Label x={x} y={y + 60} size={24} color={SOFT} weight={600}>
            {name}
          </Label>
        </g>,
      );
    });
    if (own > 0)
      nodes.push(
        <Label key="own" x={MID} y={396} size={26} color={INK} opacity={adapter * own} weight={600}>
          each keeps its own scale
        </Label>,
      );
  }

  // ── line 5: exactly one oracle ───────────────────────────────────────────
  const pin = v('pin');
  if (pin > 0) {
    const y = s9y + SH / 2;
    const tx = FX0 - 24 - 28 * ap;
    nodes.push(
      <g key="pin" opacity={clamp01(pin * 2)} transform={`translate(${tx},${y}) scale(${lerp(0.6, 1, pin)})`}>
        <path d="M0,0 L-16,-21 H-150 Q-160,-21 -160,-11 V11 Q-160,21 -150,21 H-16 Z" fill={AMBER} />
        <text x={-86} y={10} fontSize={28} fontWeight={800} fill="#1f1405" textAnchor="middle" fontFamily={ui}>
          oracle
        </text>
      </g>,
    );
    nodes.push(
      <Label key="pinL" x={tx - 178} y={y + 11} size={30} anchor="end" color={AMBER_LIT} weight={700} opacity={pin * (1 - ap)}>
        1 of 9
      </Label>,
    );
  }

  // ── line 6: detached target, from ground truth ───────────────────────────
  const det = v('detach') * (1 - l6Out);
  if (det > 0) {
    nodes.push(
      <g key="detL" opacity={det}>
        <Label x={505} y={312} size={32} color={AMBER_LIT} weight={700}>
          detached target
        </Label>
        <Label x={505} y={348} size={24} color={SOFT} weight={500}>
          not made by the model
        </Label>
      </g>,
    );
  }
  const truth = v('truth') * (1 - l6Out);
  if (truth > 0) {
    const tipX = FX0 - 24 - 28 * ap - 166;
    const yl = s9y + SH / 2;
    const segA = FUN.tip + 4;
    const len1 = yl - segA;
    const len2 = tipX - FUN.cx;
    const d = (len1 + len2) * truth;
    const ey = segA + Math.min(d, len1);
    const ex = FUN.cx + Math.max(0, d - len1);
    nodes.push(
      <g key="truth" opacity={1 - l6Out}>
        <path d={`M${FUN.cx},${segA} V${ey} ${d > len1 ? `H${ex}` : ''}`} fill="none" stroke={CREAM} strokeWidth={4} strokeDasharray="2 8" strokeLinecap="round" />
        <Label x={(FUN.cx + tipX) / 2 + 20} y={yl - 14} size={24} color={CREAM} opacity={clamp01(truth * 2 - 0.6)}>
          from ground truth
        </Label>
      </g>,
    );
  }

  // ── line 7: the assumption, the untested labels, the stop ────────────────
  if (assume > 0) {
    nodes.push(
      <g key="assume" opacity={assume}>
        <Label x={MID + 6} y={118} size={30} weight={700}>
          assumes every label
        </Label>
        <Label x={MID + 6} y={156} size={30} weight={700}>
          becomes a valid answer
        </Label>
      </g>,
    );
  }
  const valid = v('valid');
  if (valid > 0) {
    const u = smooth(valid);
    nodes.push(<Tick key="validT" cx={FUN.cx - 108} cy={FUN.top + 20} s={1.3 * clamp01(u * 2 - 0.6)} color={UP_LIT} />);
    if (u < 1)
      nodes.push(
        <AnnotationCard
          key="ghost"
          uid={UID}
          cx={CARD.cx}
          cy={lerp(CARD.cy, FUN.neck, u)}
          w={CARD.w * lerp(1, 0.15, u)}
          h={CARD.h * lerp(1, 0.15, u)}
          opacity={0.7 * (1 - u)}
          title={false}
        />,
      );
  }
  const noisy = v('noisy');
  if (noisy > 0 && tornOut < 1) {
    const jam = smooth(v('jam'));
    const o = clamp01(noisy * 2) * (1 - tornOut);
    const rise = smooth(noisy);
    const shake = jam >= 1 ? Math.sin(life * Math.PI * 2 * 140) * 2 : 0;
    const restY = 300;
    const c1x = lerp(482, FUN.cx + 4, jam) + shake;
    const c1y = lerp(lerp(470, restY, rise), FUN.top + 12, jam);
    const c2y = lerp(470, restY, rise);
    nodes.push(
      <g key="torn" opacity={o}>
        <AnnotationCard uid={UID} cx={c1x} cy={c1y} w={lerp(118, 52, jam)} h={lerp(146, 64, jam)} torn tilt={lerp(-8, 0, jam)} title={false} />
        <AnnotationCard uid={UID} cx={632} cy={c2y} w={118} h={146} torn tilt={7} title={false} />
        <Label x={560} y={c2y + 110} size={26} color={SOFT} weight={600}>
          noisy · partial labels
        </Label>
      </g>,
    );
    const st = v('stamp');
    if (st > 0)
      nodes.push(
        <g key="stamp" opacity={o * clamp01(st * 2)} transform={`translate(560,${c2y - 6}) rotate(-9) scale(${lerp(1.5, 1, st)})`}>
          <rect x={-110} y={-25} width={220} height={50} rx={8} fill="#0f1522" fillOpacity={0.8} stroke={INK} strokeWidth={3} />
          <text x={0} y={10} fontSize={30} fontWeight={800} fill={INK} textAnchor="middle" fontFamily={ui}>
            never tested
          </text>
        </g>,
      );
  }
  if (stop > 0) {
    const y = lerp(FY0 - 60, FY0, smooth(stop));
    nodes.push(
      <g key="stop" opacity={clamp01(stop * 2)}>
        <rect x={(FX0 + FX1) / 2 - 215} y={y - 22} width={430} height={46} rx={23} fill={DOWN} />
        <text x={(FX0 + FX1) / 2} y={y + 10} fontSize={28} fontWeight={800} fill="#fff" textAnchor="middle" fontFamily={ui}>
          failed conversion = run stops
        </text>
      </g>,
    );
    nodes.push(<Cross key="stopX" cx={FUN.cx} cy={FUN.tip + 24} s={0.9} color={DOWN_LIT} opacity={clamp01(stop * 2)} />);
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      {nodes}
    </Camera>
  );
}

export const vizScene = () => scene;
