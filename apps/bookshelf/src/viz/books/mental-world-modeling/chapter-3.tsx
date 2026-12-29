// Model the Mind, chapter 3: a fan of futures. From one world-state orb, four option lanes each build their own
// successor (physical first, then mental), the lanes end in the successor_states list, and only then is one chosen.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  DIM,
  GOLD,
  Label,
  MIND,
  MIND_FILL,
  MIND_LIT,
  RIGHT,
  SOFT,
  WORLD,
  WORLD_FILL,
  WORLD_LIT,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'mental-world-modeling-3';

// ── geometry ───────────────────────────────────────────────────────────────
const ORB = { x: 108, y: 270, r: 52 };
const LY = [132, 224, 316, 408];
const CARD = { x: 192, w: 224, h: 76 };
const LANE = { x0: 426, x1: 880, h: 78 };
const PB = { x: 440, w: 176, h: 70 };
const MB = { x: 652, w: 176, h: 70 };
const SUCC = { x: 440, w: 388, h: 72 };
const LIST = { key: 526, x: 552, w: 340, h: 64, rank: 944 };

interface Option {
  key: string;
  text: string;
  carrier: string;
  effect: string;
}
const OPTIONS: Option[] = [
  { key: 'A', text: 'hide the folder', carrier: 'moves folder', effect: 'hides where it is' },
  { key: 'B', text: 'redirect Bob', carrier: 'speaks, points', effect: 'misleads search' },
  { key: 'C', text: 'hand it over', carrier: 'hands it over', effect: 'reveals it' },
  { key: 'D', text: 'stay silent', carrier: 'does nothing', effect: 'Bob keeps belief' },
];
// an example ranking (made up): B first, A second, D third; C failed
const RANK: Record<number, number> = { 0: 2, 1: 1, 3: 3 };
const P_CHIPS = ['what moves', 'who speaks', "what's allowed"];
const M_CHIPS = ['beliefs', 'goals', 'emotions', 'norms'];

const ZOOM: CameraState = { x: 622, y: 272, k: 1.4 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  const cards = tl.channel('cards', 0);
  const lanes = tl.channel('lanes', 0);
  const split = tl.channel('split', 0);
  const carrierLbl = tl.channel('carrierLbl', 0);
  const effectLbl = tl.channel('effectLbl', 0);
  const flow = tl.channel('flow', 0);
  const meter = tl.channel('meter', 0);
  const copies = tl.channel('copies', 0);
  const walls = tl.channel('walls', 0);
  const finish = tl.channel('finish', 0);
  const phys = tl.channel('phys', 0);
  const pchips = tl.channel('pchips', 0);
  const arrow = tl.channel('arrow', 0);
  const ment = tl.channel('ment', 0);
  const mchips = tl.channel('mchips', 0);
  const join = tl.channel('join', 0);
  const chipsOut = tl.channel('chipsOut', 0);
  const blob = tl.channel('blob', 0);
  const strike = tl.channel('strike', 0);
  const slide = tl.channel('slide', 0);
  const collapse = tl.channel('collapse', 0);
  const listTitle = tl.channel('listTitle', 0);
  const lens = tl.channel('lens', 0);
  const lensOp = tl.channel('lensOp', 0);
  const open = tl.channel('open', 0);
  const fail = tl.channel('fail', 0);
  const ranks = tl.channel('ranks', 0);
  const chosen = tl.channel('chosen', 0);
  const tally = tl.channel('tally', 0);
  const direct = tl.channel('direct', 0);
  const tags = [
    'branch = one option\'s future',
    'carrier = the act that carries it out',
    'same start, simulated alone',
    'scored side by side, in one model call',
    'transition = what happens next',
    'norms = what counts as acceptable',
    'successor = the world after this option',
    'wrong choice? open its branch',
    'C failed: error recorded',
    'A, B, D still scored',
    'build first, choose second',
  ];
  const tag = tags.map((_, i) => tl.channel(`tag${i}`, 0));
  const showTag = (i: number, at: number, until: number) => {
    tl.tween(tag[i], 1, { at, dur: 0.45, ease: ease.enter });
    tl.tween(tag[i], 0, { at: until, dur: 0.35, ease: ease.move });
  };

  // line 0: one orb, four options, four separate futures
  tl.tween(cards, 1, { at: voice.on(0, 'option'), dur: 1.3, ease: ease.linear });
  tl.tween(lanes, 1, { at: voice.on(0, 'future'), dur: 1.4, ease: ease.draw });
  showTag(0, voice.on(0, 'separate'), voice.at(1) - 0.2);

  // line 1: each option splits into a physical carrier and a mental or social effect
  tl.tween(split, 1, { at: voice.on(1, 'decomposed'), dur: 0.9, ease: ease.move });
  tl.tween(carrierLbl, 1, { at: voice.on(1, 'physical'), dur: 0.45, ease: ease.enter });
  tl.tween(effectLbl, 1, { at: voice.on(1, 'mental'), dur: 0.45, ease: ease.enter });
  tl.tween(carrierLbl, 0, { at: voice.at(2) + 1.6, dur: 0.4, ease: ease.move });
  tl.tween(split, 0, { at: voice.end(2) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(effectLbl, 0, { at: voice.at(2) + 1.6, dur: 0.4, ease: ease.move });

  // line 2: in parallel, at most six at once; same start, each alone; scored side by side
  tl.tween(flow, 1, { at: voice.on(2, 'run') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(meter, 1, { at: voice.on(2, 'six') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(2, 'starts'), dur: 1.2, ease: ease.move });
  showTag(2, voice.on(2, 'starts'), voice.on(2, 'Scoring') - 0.35);
  tl.tween(walls, 1, { at: voice.on(2, 'alone') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(finish, 1, { at: voice.on(2, 'Scoring'), dur: 0.9, ease: ease.draw });
  showTag(3, voice.on(2, 'Scoring'), voice.on(3, 'transition') - 0.4);

  // line 3: inside every branch, the physical transition first (seen close up in lane A)
  const tPhys = voice.on(3, 'physical');
  tl.tween(cam, ZOOM, { at: voice.at(3), dur: 1.4, ease: ease.move });
  tl.tween(phys, 1, { at: tPhys, dur: 0.8, ease: ease.enter });
  showTag(4, voice.on(3, 'transition'), voice.on(4, 'becomes') - 0.2);
  tl.set(pchips, 0, 0);
  tl.tween(pchips, 1, { at: voice.on(3, 'moves') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pchips, 2, { at: voice.on(3, 'speaks') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pchips, 3, { at: voice.on(3, 'environment') - 0.1, dur: 0.4, ease: ease.enter });
  // the meter leaves as the camera moves in, before the scoring line slides across its place
  tl.tween(meter, 0, { at: voice.at(3) - 0.1, dur: 0.4, ease: ease.move });

  // line 4: that physical future feeds the mental transition
  tl.tween(arrow, 1, { at: voice.on(4, 'becomes'), dur: 0.7, ease: ease.draw });
  tl.tween(ment, 1, { at: voice.on(4, 'mental'), dur: 0.8, ease: ease.enter });
  tl.set(mchips, 0, 0);
  tl.tween(mchips, 1, { at: voice.on(4, 'beliefs') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(mchips, 2, { at: voice.on(4, 'goals') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(mchips, 3, { at: voice.on(4, 'emotions') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(mchips, 4, { at: voice.on(4, 'norms') - 0.1, dur: 0.4, ease: ease.enter });
  showTag(5, voice.on(4, 'norms'), voice.end(4) + 1.4);

  // line 5: the two results rejoin as one successor world state per option
  tl.tween(chipsOut, 1, { at: voice.at(5) - 0.15, dur: 0.35, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(5), dur: 1.3, ease: ease.move });
  tl.tween(join, 1, { at: voice.on(5, 'rejoin'), dur: 1.0, ease: ease.move });
  showTag(6, voice.on(5, 'successor'), voice.at(6) + 1.0);
  tl.tween(blob, 1, { at: voice.on(5, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(5, 'untraceable'), dur: 0.5, ease: ease.draw });
  tl.tween(blob, 0, { at: voice.end(5) + 0.5, dur: 0.6, ease: ease.move });

  // line 6: every surviving future is written into successor_states, and can be opened
  tl.tween(slide, 1, { at: voice.on(6, 'written'), dur: 1.4, ease: ease.linear });
  tl.tween(collapse, 1, { at: voice.on(6, 'written'), dur: 0.9, ease: ease.move });
  tl.tween(listTitle, 1, { at: voice.on(6, 'successor'), dur: 0.5, ease: ease.enter });
  showTag(7, voice.on(6, 'wrong'), voice.at(7) - 0.2);
  tl.tween(lensOp, 1, { at: voice.on(6, 'inspected') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(6, 'inspected') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(6, 'branch'), dur: 0.6, ease: ease.move });
  tl.tween(open, 0, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(lensOp, 0, { at: voice.at(7) - 0.2, dur: 0.4, ease: ease.move });

  // line 7: one branch fails; the rest are still scored
  tl.tween(fail, 1, { at: voice.on(7, 'fails') - 0.1, dur: 0.9, ease: ease.move });
  showTag(8, voice.on(7, 'error'), voice.on(7, 'remaining') - 0.35);
  tl.tween(ranks, 1, { at: voice.on(7, 'remaining'), dur: 1.2, ease: ease.linear });
  showTag(9, voice.on(7, 'remaining'), voice.on(8, 'strict') - 0.35);

  // line 8: build first, choose second; what that costs
  tl.tween(tag[10], 1, { at: voice.on(8, 'strict'), dur: 0.45, ease: ease.enter });
  tl.tween(tally, 1, { at: voice.on(8, 'construct'), dur: 0.6, ease: ease.enter });
  tl.tween(direct, 1, { at: voice.on(8, 'selecting'), dur: 0.5, ease: ease.enter });
  tl.tween(chosen, 1, { at: voice.on(8, 'select#2') - 0.05, dur: 0.5, ease: ease.pop });

  return {
    tl, life, cam, cards, lanes, split, carrierLbl, effectLbl, flow, meter, copies, walls, finish, phys, pchips, arrow,
    ment, mchips, join, chipsOut, blob, strike, slide, collapse, listTitle, lens, lensOp, open, fail, ranks, chosen, tally, direct, tag, tags,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────

function Orb({ x, y, r, uid, opacity = 1, glow = 0 }: { x: number; y: number; r: number; uid: string; opacity?: number; glow?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`${uid}-w`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={WORLD_LIT} />
          <stop offset="0.7" stopColor={WORLD} />
          <stop offset="1" stopColor="#0f5870" />
        </radialGradient>
        <radialGradient id={`${uid}-m`} cx="0.35" cy="0" r="0.9">
          <stop offset="0" stopColor={MIND_LIT} />
          <stop offset="0.7" stopColor={MIND} />
          <stop offset="1" stopColor="#7a5a10" />
        </radialGradient>
        <clipPath id={`${uid}-top`}>
          <rect x={x - r - 2} y={y - r - 2} width={2 * r + 4} height={r + 2} />
        </clipPath>
        <clipPath id={`${uid}-bot`}>
          <rect x={x - r - 2} y={y} width={2 * r + 4} height={r + 2} />
        </clipPath>
      </defs>
      {glow > 0 && <circle cx={x} cy={y} r={r * 1.6} fill={SOFT} fillOpacity={0.06 * glow} />}
      <circle cx={x} cy={y} r={r * 1.25} fill={SOFT} fillOpacity={0.05} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-w)`} clipPath={`url(#${uid}-top)`} />
      <circle cx={x} cy={y} r={r} fill={`url(#${uid}-m)`} clipPath={`url(#${uid}-bot)`} />
      <line x1={x - r} y1={y} x2={x + r} y2={y} stroke="#0b0f18" strokeWidth={Math.max(1.5, r * 0.06)} />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.32} ry={r * 0.18} fill="#ffffff" fillOpacity={0.35} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} />
    </g>
  );
}

function Chip({ x, y, w, h, text, color, on }: { x: number; y: number; w: number; h: number; text?: string; color: string; on: number }) {
  if (on <= 0.004) return null;
  return (
    <g opacity={on}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={color} fillOpacity={0.28 + 0.2 * bump(on)} stroke={color} strokeWidth={1.4} />
      {text && (
        <text x={x + w / 2} y={y + h * 0.72} textAnchor="middle" fontSize={15} fontWeight={700} fill="#f6fbff" fontFamily={colors.font.ui}>
          {text}
        </text>
      )}
    </g>
  );
}

function Lens({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={40} fill="#ffffff" fillOpacity={0.08} stroke={SOFT} strokeWidth={5} />
      <circle r={40} fill="none" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.5} />
      <line x1={28} y1={28} x2={58} y2={58} stroke={SOFT} strokeWidth={10} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const cam = s.get(scene.cam);
  const cards = s.get(scene.cards);
  const lanes = s.get(scene.lanes);
  const split = s.get(scene.split);
  const flow = s.get(scene.flow);
  const copies = s.get(scene.copies);
  const walls = s.get(scene.walls);
  const finish = s.get(scene.finish);
  const phys = s.get(scene.phys);
  const pchips = s.get(scene.pchips);
  const arrow = s.get(scene.arrow);
  const ment = s.get(scene.ment);
  const mchips = s.get(scene.mchips);
  const join = s.get(scene.join);
  const slide = s.get(scene.slide);
  const collapse = s.get(scene.collapse);
  const lens = s.get(scene.lens);
  const open = s.get(scene.open);
  const fail = s.get(scene.fail);
  const ranks = s.get(scene.ranks);
  const chosen = s.get(scene.chosen);
  const meter = s.get(scene.meter);
  const tally = s.get(scene.tally);
  const direct = s.get(scene.direct);
  const blob = s.get(scene.blob);
  const strike = s.get(scene.strike);

  return (
    <g>
      <Camera {...cam}>
        {/* the orb: one world state, physical above, mental below */}
        <Orb x={ORB.x} y={ORB.y + Math.sin(life * 1.2) * 3} r={ORB.r} uid={`${ID}-orb`} glow={0.6 + 0.4 * Math.sin(life * 1.5)} />
        <Label x={ORB.x} y={ORB.y - ORB.r - 26} text="world state" size={26} color={SOFT} weight={700} opacity={(1 - s.get(scene.listTitle)) * clamp01((1.08 - cam.k) / 0.08)} />

        {OPTIONS.map((o, i) => {
          const y = LY[i];
          const d = stag(cards, i, 4, 1.4);
          if (d <= 0) return null;
          const isC = i === 2;
          const laneU = stag(lanes, i, 4, 1.2);
          const failC = isC ? fail : 0;
          const laneCol = mix('#9fb0c8', WRONG, failC);
          const ribbonD = `M ${ORB.x + ORB.r * 0.9} ${ORB.y} C ${ORB.x + 80} ${ORB.y}, ${CARD.x - 70} ${y}, ${CARD.x} ${y}`;
          const cx = CARD.x;
          const cy = y - CARD.h / 2;
          const cop = clamp01(d * 2);
          // where the copy of the starting state is
          const cu = clamp01(copies * 1.1 - i * 0.03);
          return (
            <g key={o.key}>
              {/* ribbon from the orb */}
              <path d={ribbonD} fill="none" stroke={SOFT} strokeOpacity={0.35 * cop} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease.enter(d)} />
              {/* the lane */}
              {laneU > 0 && (
                <g>
                  <rect x={LANE.x0} y={y - LANE.h / 2} width={(LANE.x1 - LANE.x0) * laneU} height={LANE.h} rx={14} fill={laneCol} fillOpacity={(0.03 + 0.1 * failC) * (1 - collapse)} />
                  <line x1={CARD.x + CARD.w} y1={y} x2={LANE.x0 + (LANE.x1 - LANE.x0) * laneU} y2={y} stroke={laneCol} strokeOpacity={0.12} strokeWidth={14} strokeLinecap="round" />
                  <line x1={CARD.x + CARD.w} y1={y} x2={LANE.x0 + (LANE.x1 - LANE.x0) * laneU} y2={y} stroke={laneCol} strokeOpacity={0.55 + 0.3 * failC} strokeWidth={2.5} strokeLinecap="round" />
                  {flow > 0 &&
                    Array.from({ length: 6 }, (_, j) => {
                      const u = ((life * 0.18 + j / 6 + i * 0.07) % 1);
                      const x = lerp(LANE.x0 + 14, LANE.x1 - 20, u);
                      if (x > LANE.x0 + (LANE.x1 - LANE.x0) * laneU - 10) return null;
                      return (
                        <path key={j} d={`M ${x} ${y - 9} l 9 9 l -9 9`} fill="none" stroke={laneCol} strokeOpacity={flow * 0.35 * Math.sin(u * Math.PI) * (1 - failC * 0.5)} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                      );
                    })}
                </g>
              )}
              {/* a copy of the starting state travels to the lane start */}
              {cu > 0 && phys < 0.9 && (
                <Orb
                  x={cu < 1 ? lerp(ORB.x, PB.x + 30, ease.move(cu)) : PB.x + 30}
                  y={cu < 1 ? lerp(ORB.y, y, ease.move(cu)) - bump(cu) * 40 : y}
                  r={lerp(ORB.r * 0.6, 18, cu)}
                  uid={`${ID}-c${i}`}
                  opacity={1 - phys}
                />
              )}
              {/* the option card, which splits into carrier and effect */}
              {collapse > 0 && <circle cx={cx + 20} cy={y} r={10} fill={isC ? mix('#e8eef6', WRONG, fail) : SOFT} opacity={collapse} />}
              {collapse < 1 && (
              <g opacity={cop * (1 - collapse)} transform={`translate(0 ${(1 - ease.enter(d)) * -30})`}>
                <rect x={cx + 2} y={cy + 5} width={CARD.w} height={CARD.h} rx={12} fill="#000" fillOpacity={0.45} />
                <rect x={cx} y={cy} width={CARD.w} height={CARD.h} rx={12} fill="#1a2234" stroke="#7d8ca6" strokeWidth={2} />
                {split > 0 && (
                  <g opacity={split}>
                    <rect x={cx} y={cy} width={CARD.w} height={CARD.h / 2} rx={12} fill={WORLD_FILL} stroke={WORLD} strokeWidth={2} />
                    <rect x={cx} y={cy + CARD.h / 2} width={CARD.w} height={CARD.h / 2} rx={12} fill={MIND_FILL} stroke={MIND} strokeWidth={2} />
                  </g>
                )}
                <circle cx={cx + 20} cy={y} r={14} fill={isC ? mix('#e8eef6', WRONG, fail) : '#e8eef6'} />
                <text x={cx + 20} y={y + 7} textAnchor="middle" fontSize={20} fontWeight={800} fill="#0b0f18" fontFamily={colors.font.ui}>
                  {o.key}
                </text>
                {/* the option text leaves before the carrier and effect come in, so the two never overlap */}
                {split < 0.5 && (
                  <text x={cx + 42} y={y + 8} fontSize={23} fontWeight={700} fill={SOFT} fillOpacity={1 - split * 2} fontFamily={colors.font.ui}>
                    {o.text}
                  </text>
                )}
                {split > 0.5 && (
                  <g opacity={split * 2 - 1}>
                    <text x={cx + 42} y={cy + 26} fontSize={20} fontWeight={700} fill="#dff8fc" fontFamily={colors.font.ui}>
                      {o.carrier}
                    </text>
                    <text x={cx + 42} y={cy + CARD.h / 2 + 26} fontSize={20} fontWeight={700} fill="#fff1cc" fontFamily={colors.font.ui}>
                      {o.effect}
                    </text>
                  </g>
                )}
              </g>
              )}
            </g>
          );
        })}

        {/* walls between the lanes */}
        {walls > 0 &&
          [0, 1, 2].map((j) => {
            const y = (LY[j] + LY[j + 1]) / 2;
            return <line key={j} x1={LANE.x0} y1={y} x2={LANE.x0 + (LANE.x1 - LANE.x0) * walls} y2={y} stroke={SOFT} strokeOpacity={0.55} strokeWidth={3} />;
          })}
        {/* the finish line where scoring compares them */}
        {finish > 0 && (
          <line x1={LANE.x1 + 8} y1={LY[0] - 44} x2={LANE.x1 + 8} y2={LY[0] - 44 + (LY[3] - LY[0] + 88) * finish} stroke={GOLD} strokeWidth={4} strokeDasharray="10 8" strokeOpacity={0.9 * (1 - slide)} />
        )}

        {/* the simulation inside each lane */}
        {OPTIONS.map((o, i) => {
          const y = LY[i];
          const sl = clamp01(slide * 1.6 - i * 0.2);
          if (phys <= 0 || sl >= 1) return null;
          const lead = i === 0;
          // physical block → top half of the successor; mental block → bottom half
          const pw = lerp(PB.w * ease.enter(phys), SUCC.w, join);
          const ph = lerp(PB.h, SUCC.h / 2, join);
          const py = lerp(y - PB.h / 2, y - SUCC.h / 2, join);
          const mx = lerp(MB.x, SUCC.x, join);
          const mw = lerp(MB.w * ease.enter(ment), SUCC.w, join);
          const mh = lerp(MB.h, SUCC.h / 2, join);
          const my = lerp(y - MB.h / 2, y, join);
          const chipsOp = 1 - s.get(scene.chipsOut);
          return (
            <g key={o.key}>
              {arrow > 0 && join < 0.5 && (
                <g opacity={1 - join * 2}>
                  <line x1={PB.x + PB.w + 2} y1={y} x2={PB.x + PB.w + 2 + (MB.x - PB.x - PB.w - 10) * arrow} y2={y} stroke={WORLD} strokeWidth={4} />
                  {arrow > 0.9 && <path d={`M ${MB.x - 8} ${y} l -9 -7 v 14 z`} fill={WORLD} />}
                </g>
              )}
              <rect x={PB.x} y={py} width={pw} height={ph} rx={join > 0.5 ? 0 : 12} fill={WORLD_FILL} stroke={WORLD} strokeWidth={2.5} />
              {ment > 0 && <rect x={mx} y={my} width={mw} height={mh} rx={join > 0.5 ? 0 : 12} fill={MIND_FILL} stroke={MIND} strokeWidth={2.5} />}
              {join > 0.5 && <rect x={SUCC.x} y={y - SUCC.h / 2} width={SUCC.w} height={SUCC.h} rx={12} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={(join - 0.5) * 2} />}
              {chipsOp > 0 &&
                P_CHIPS.map((c, j) => (
                  <Chip key={c} x={PB.x + 8} y={y - PB.h / 2 + 5 + j * 21} w={PB.w - 16} h={18} text={lead ? c : undefined} color={WORLD} on={clamp01(pchips - j) * phys * chipsOp} />
                ))}
              {chipsOp > 0 &&
                ment > 0 &&
                M_CHIPS.map((c, j) => (
                  <Chip
                    key={c}
                    x={MB.x + 8 + (j % 2) * ((MB.w - 20) / 2 + 4)}
                    y={y - MB.h / 2 + 8 + Math.floor(j / 2) * 29}
                    w={(MB.w - 20) / 2}
                    h={24}
                    text={lead ? c : undefined}
                    color={MIND}
                    on={clamp01(mchips - j) * ment * chipsOp}
                  />
                ))}
              {join > 0.6 && lead && (
                <g opacity={(join - 0.6) / 0.4}>
                  <text x={SUCC.x + 16} y={y - 9} fontSize={20} fontWeight={600} fill={WORLD_LIT} fontFamily={mono}>
                    physical_state
                  </text>
                  <text x={SUCC.x + 16} y={y + 27} fontSize={20} fontWeight={600} fill={MIND_LIT} fontFamily={mono}>
                    mental_state
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* not a free-text rationale */}
        {blob > 0.004 && (
          <g opacity={blob} transform="translate(1046 270)">
            <path d="M -120 -40 Q -140 -80 -80 -82 Q -40 -118 10 -90 Q 70 -110 100 -66 Q 150 -50 128 -4 Q 150 40 96 56 Q 60 92 0 70 Q -60 96 -96 56 Q -150 40 -120 -40 Z" fill="#232a3a" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" />
            {[-40, -14, 12, 38].map((yy, j) => (
              <path key={j} d={`M -90 ${yy} q 20 -8 40 0 t 40 0 t 40 0 t 40 0`} fill="none" stroke={DIM} strokeWidth={3} strokeOpacity={0.6} />
            ))}
            <Label x={0} y={118} text="just a rationale" size={26} color={DIM} weight={700} />
            {strike > 0 && <line x1={-130} y1={70} x2={-130 + 260 * strike} y2={-80 + 0 * strike} stroke={WRONG} strokeWidth={8} strokeLinecap="round" />}
          </g>
        )}

        {/* the successor_states list at the end of the lanes */}
        <Label x={LIST.x + LIST.w / 2} y={90} text="successor_states" size={24} color={SOFT} family={mono} weight={600} opacity={s.get(scene.listTitle)} />
        {OPTIONS.map((o, i) => {
          const y = LY[i];
          const sl = clamp01(slide * 1.6 - i * 0.2);
          if (sl <= 0) return null;
          const isC = i === 2;
          const u = ease.move(sl);
          const x = lerp(SUCC.x, LIST.x, u);
          const w = lerp(SUCC.w, LIST.w, u);
          const h = lerp(SUCC.h, LIST.h, u);
          const op = i === 1 ? open : 0;
          const failU = isC ? fail : 0;
          // an opened entry grows out to the left so its two parts can be read
          const ox = lerp(x, 520, op);
          const ow = lerp(w, 420, op);
          const oh = lerp(h, 110, op);
          const shake = isC && fail > 0 && fail < 0.5 ? Math.sin(fail * 60) * 5 : 0;
          const shrink = isC ? clamp01((fail - 0.4) / 0.6) : 0;
          const ew = lerp(ow, LIST.w, shrink);
          return (
            <g key={o.key} transform={`translate(${shake} 0)`}>
              {sl >= 1 && (
                <text x={LIST.key} y={y + 8} textAnchor="middle" fontSize={24} fontWeight={800} fill={isC ? mix('#e8eef6', WRONG, fail) : SOFT} fontFamily={colors.font.ui}>
                  {o.key}
                </text>
              )}
              {shrink < 1 && (
                <g opacity={1 - shrink}>
                  <rect x={ox} y={y - oh / 2} width={ew} height={oh / 2} fill={mix(WORLD_FILL, '#3a1018', failU)} stroke={mix(WORLD, WRONG, failU)} strokeWidth={2} />
                  <rect x={ox} y={y} width={ew} height={oh / 2} fill={mix(MIND_FILL, '#3a1018', failU)} stroke={mix(MIND, WRONG, failU)} strokeWidth={2} />
                  <rect x={ox} y={y - oh / 2} width={ew} height={oh} rx={10} fill="none" stroke={SOFT} strokeWidth={2} />
                  {op > 0.5 && (
                    <g opacity={(op - 0.5) * 2}>
                      <text x={ox + 18} y={y - 18} fontSize={26} fontWeight={600} fill={WORLD_LIT} fontFamily={mono}>physical_state</text>
                      <text x={ox + 18} y={y + 37} fontSize={26} fontWeight={600} fill={MIND_LIT} fontFamily={mono}>mental_state</text>
                    </g>
                  )}
                </g>
              )}
              {isC && shrink > 0 && (
                <g opacity={shrink}>
                  <rect x={LIST.x} y={y - 26} width={LIST.w} height={52} rx={26} fill="#3a1018" stroke={WRONG} strokeWidth={3} />
                  <Label x={LIST.x + LIST.w / 2} y={y + 9} text="error recorded" size={24} color={WRONG} weight={800} />
                </g>
              )}
              {/* rank, then the choice */}
              {RANK[i] !== undefined && (
                (() => {
                  const r = clamp01(stag(ranks, [0, 1, 3].indexOf(i), 3, 1.5) * 1.5);
                  if (r <= 0) return null;
                  const win = RANK[i] === 1;
                  return (
                    <g transform={`translate(${LIST.rank} ${y}) scale(${0.6 + 0.4 * ease.pop(r)})`} opacity={clamp01(r * 2)}>
                      <circle r={22} fill={win ? GOLD : '#2a3145'} stroke={GOLD} strokeWidth={2.5} />
                      <text y={8} textAnchor="middle" fontSize={22} fontWeight={800} fill={win ? '#1a1404' : GOLD} fontFamily={colors.font.ui}>
                        {RANK[i]}
                      </text>
                    </g>
                  );
                })()
              )}
              {i === 1 && chosen > 0 && (
                <g opacity={clamp01(chosen * 2)}>
                  <rect x={LIST.x - 36} y={y - LIST.h / 2 - 8} width={LIST.w + 36 + 70} height={LIST.h + 16} rx={16} fill="none" stroke={RIGHT} strokeWidth={4} />
                  <Label x={LIST.x - 50} y={y + 9} text="chosen" size={28} color={RIGHT} weight={800} anchor="end" />
                </g>
              )}
            </g>
          );
        })}
        <Lens x={lerp(LIST.x + LIST.w / 2, LIST.x + LIST.w / 2, lens) + 0} y={lerp(LY[0], LY[1], lens)} opacity={s.get(scene.lensOp) * (1 - open * 0.6)} />
      </Camera>

      {/* screen-space: the parallel slots, the tags, the example note and the tally */}
      {meter > 0.004 && (
        <g opacity={meter}>
          {Array.from({ length: 6 }, (_, j) => (
            <rect key={j} x={990 + j * 40} y={48} width={32} height={30} rx={7} fill={j < 4 ? SOFT : 'none'} fillOpacity={j < 4 ? 0.85 : 0} stroke={SOFT} strokeWidth={2} strokeDasharray={j < 4 ? undefined : '5 4'} />
          ))}
          <Label x={1226} y={112} text="at most 6 at once" size={26} color={SOFT} anchor="end" weight={700} />
        </g>
      )}
      {scene.tags.map((t, i) => (
        <Label key={t} x={640} y={54} text={t} size={28} color={i === 8 ? WRONG : i === 10 ? RIGHT : SOFT} weight={700} opacity={s.get(scene.tag[i])} />
      ))}
      {(() => {
        // carrier / effect names beside card A (follow the camera)
        const P = (x: number, y: number) => ({ x: 640 + (x - cam.x) * cam.k, y: 360 + (y - cam.y) * cam.k });
        const c = P(CARD.x + CARD.w + 14, LY[0] - 10);
        const e = P(CARD.x + CARD.w + 14, LY[0] + 28);
        const ex = P(CARD.x, LY[3] + 66);
        return (
          <g>
            <Label x={c.x} y={c.y} text="physical carrier = the act that carries it out" size={24} color={WORLD_LIT} anchor="start" weight={700} opacity={s.get(scene.carrierLbl)} />
            <Label x={e.x} y={e.y} text="mental or social effect" size={24} color={MIND_LIT} anchor="start" weight={700} opacity={s.get(scene.effectLbl)} />
            <Label x={ex.x} y={ex.y} text={ranks > 0 ? 'an example: made-up options and ranks' : 'an example, made-up options'} size={22} color={DIM} anchor="start" opacity={clamp01(cards * 3) * (cam.k < 1.05 ? 1 : 0)} />
          </g>
        );
      })()}
      {tally > 0.004 && (
        <g opacity={tally} transform={`translate(0 ${(1 - tally) * 16})`}>
          <Label x={1112} y={214} text="4 options" size={30} color={SOFT} weight={700} />
          <Label x={1112} y={318} text="12" size={104} color={GOLD} weight={800} />
          <Label x={1112} y={358} text="model calls" size={30} color={SOFT} weight={700} />
          <Label x={1112} y={398} text="1+1+1+4×2+1 = 12" size={22} color={DIM} family={mono} />
        </g>
      )}
      <Label x={1112} y={466} text="direct answer = 1 call" size={24} color={DIM} weight={700} opacity={direct} />
    </g>
  );
}
export const vizScene = () => scene;
