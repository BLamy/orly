// Model the Mind, chapter 1: one room; the mug moves while the target looks away, and the room splits into
// the world as it is (teal) and the room as the target pictures it (amber), which decides where they search.
import { Timeline, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Check,
  Cross,
  DIM,
  GREY,
  Glow,
  Label,
  MIND,
  MIND_LIT,
  Mug,
  RIGHT,
  SOFT,
  Target,
  WORLD,
  WORLD_LIT,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'mental-world-modeling-1';

// ── the room, in its own 600 × 380 units ───────────────────────────────────
const RW = 600;
const RH = 380;
const DESK_MUG = { x: 122, y: 234 };
const CAB_MUG = { x: 470, y: 240 };
const TARGET_AT = { x: 300, y: 352 };
const AT_CABINET = { x: 452, y: 356 };
const AT_DESK = { x: 214, y: 356 };
const CLOCK = { x: 300, y: 72, r: 22 };
const DOTS = [
  { x: 336, y: 146, r: 5 },
  { x: 352, y: 128, r: 8 },
];
const BUBBLE = { x: 398, y: 88, r: 38 };
const BOARDS = Array.from({ length: 9 }, (_, i) => ({ x1: 90 + (i * 420) / 8, x2: (i * 600) / 8 }));

const rand = mulberry32(71);
const MOTES = Array.from({ length: 16 }, () => ({
  x: 110 + rand() * 380,
  y: rand() * 220,
  r: 1.2 + rand() * 1.8,
  ph: rand() * Math.PI * 2,
  sp: 4 + rand() * 6,
}));

type Place = { x: number; y: number; k: number };
const BIG: Place = { x: 235, y: 46, k: 1.35 };
const START: Place = { x: 262, y: 62, k: 1.26 };
const MID: Place = { x: 310, y: 132, k: 1.1 };
const LEFT: Place = { x: 90, y: 205, k: 0.8 };
const RIGHTP: Place = { x: 710, y: 205, k: 0.8 };
const MERGED: Place = { x: 362, y: 112, k: 1.1 };
const MERGED_GHOST: Place = MERGED;

const at = (p: Place, lx: number, ly: number) => ({ x: p.x + lx * p.k, y: p.y + ly * p.k });

/** where the mug is along its carry: an arc from the desk, over the target, into the cabinet */
function mugAlong(u: number) {
  const a = DESK_MUG;
  const b = CAB_MUG;
  const c = { x: 300, y: 70 };
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y };
}

/** the predicted search path: from the target's feet, swung from the cabinet (0) round the front to the desk (1) */
function pathEnd(swing: number) {
  const th = swing * Math.PI;
  const R = lerp(AT_CABINET.x - TARGET_AT.x, TARGET_AT.x - AT_DESK.x, swing);
  return { x: TARGET_AT.x + R * Math.cos(th), y: TARGET_AT.y + 4 + 0.16 * R * Math.sin(th) };
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const room = tl.channel<Place>('room', START);
  tl.tween(room, BIG, { at: 0, dur: 14.2, ease: ease.linear });
  const ghost = tl.channel<Place>('ghost', { x: 0, y: 0, k: 0.04 });
  const ghostOp = tl.channel('ghostOp', 0);
  const bubble = tl.channel('bubble', 0);
  const dots = tl.channel('dots', 0);
  const targetLbl = tl.channel('targetLbl', 0);
  const mugOp = tl.channel('mugOp', 0);
  const hand = tl.channel('hand', 0);
  const carry = tl.channel('carry', 0);
  const door = tl.channel('door', 0);
  const gaze = tl.channel('gaze', { gx: -0.8, gy: 0.4 });
  const away = tl.channel('away', 0);
  const deskLbl = tl.channel('deskLbl', 0);
  const cabLbl = tl.channel('cabLbl', 0);
  const frame = tl.channel('frame', 0);
  const worldHdr = tl.channel('worldHdr', 0);
  const flip = tl.channel('flip', 0);
  const xray = tl.channel('xray', 0);
  const cabGlow = tl.channel('cabGlow', 0);
  const mindHdr = tl.channel('mindHdr', 0);
  const mindRow = tl.channel('mindRow', 0);
  const beliefLbl = tl.channel('beliefLbl', 0);
  const ghostPulse = tl.channel('ghostPulse', 0);
  const grey = tl.channel('grey', 0);
  const top1 = tl.channel('top1', 0); // "physical only"
  const top2 = tl.channel('top2', 0); // "coupled: world + mind"
  const top3 = tl.channel('top3', 0); // "Mentis = the paper's program"
  const top4 = tl.channel('top4', 0); // "typed = fixed, named fields"
  const predCab = tl.channel('predCab', 0);
  const predDesk = tl.channel('predDesk', 0);
  const pathDraw = tl.channel('pathDraw', 0);
  const swing = tl.channel('swing', 0);
  const ghostT = tl.channel('ghostT', 0);
  const cross = tl.channel('cross', 0);
  const check = tl.channel('check', 0);
  const braid = tl.channel('braid', 0);
  const wsFrame = tl.channel('wsFrame', 0);
  const rename = tl.channel('rename', 0);
  const rename2 = tl.channel('rename2', 0);
  const hdrOp = tl.channel('hdrOp', 1);
  const fWorld = tl.channel('fWorld', 0);
  const fBelief = tl.channel('fBelief', 0);
  const fSearch = tl.channel('fSearch', 0);
  const glowPath = tl.channel('glowPath', 0);

  // line 0: a clear room that hides something
  tl.tween(bubble, 1, { at: voice.on(0, 'hide') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(targetLbl, 1, { at: voice.on(0, 'person'), dur: 0.5, ease: ease.enter });

  // line 1: the mug, and its move while the target looks away
  tl.tween(mugOp, 1, { at: voice.on(1, 'mug'), dur: 0.45, ease: ease.pop });
  tl.tween(bubble, 0, { at: voice.on(1, 'begins'), dur: 0.5, ease: ease.move });
  tl.tween(dots, 1, { at: voice.on(1, 'begins'), dur: 0.5, ease: ease.move });
  tl.tween(deskLbl, 1, { at: voice.on(1, 'desk'), dur: 0.45, ease: ease.enter });
  const tSome = voice.on(1, 'someone');
  tl.tween(gaze, { gx: 0, gy: -1 }, { at: tSome - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(hand, 1, { at: tSome, dur: 0.43, ease: ease.move });
  const tMove = voice.on(1, 'moves');
  tl.tween(carry, 1, { at: tMove, dur: 1.1, ease: ease.move });
  tl.tween(door, 1, { at: tMove + 0.35, dur: 0.45, ease: ease.enter });
  tl.tween(cabLbl, 1, { at: voice.on(1, 'cabinet'), dur: 0.45, ease: ease.enter });
  tl.tween(hand, 0, { at: tMove + 1.15, dur: 0.55, ease: ease.move });
  tl.tween(door, 0, { at: tMove + 1.3, dur: 0.45, ease: ease.move });
  tl.tween(targetLbl, 0, { at: voice.on(1, 'target') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(away, 1, { at: voice.on(1, 'looks'), dur: 0.45, ease: ease.pop });

  // line 2: the physical state updates
  const tPhys = voice.on(2, 'physical');
  tl.tween(room, MID, { at: tPhys, dur: 1.1, ease: ease.move });
  tl.tween(frame, 1, { at: tPhys, dur: 1.1, ease: ease.draw });
  tl.tween(worldHdr, 1, { at: tPhys + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(2, 'updates'), dur: 0.6, ease: ease.move });
  tl.tween(away, 0, { at: voice.on(2, 'updates') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(gaze, { gx: 0, gy: 0.3 }, { at: voice.on(2, 'updates') - 0.2, dur: 0.5, ease: ease.move });
  const tCab = voice.on(2, 'cabinet');
  tl.tween(xray, 1, { at: tCab, dur: 0.6, ease: ease.enter });
  tl.tween(cabGlow, 1, { at: tCab, dur: 1.4, ease: ease.linear });

  // line 3: the target's belief stays put — the room as they picture it grows beside the real one
  const tBel = voice.on(3, 'belief');
  tl.tween(deskLbl, 0, { at: tBel - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(cabLbl, 0, { at: tBel - 0.3, dur: 0.3, ease: ease.move });
  const dotStage = at(MID, DOTS[1].x, DOTS[1].y);
  tl.set(ghost, { x: dotStage.x - 300 * 0.04, y: dotStage.y - 190 * 0.04, k: 0.04 }, 0);
  tl.tween(room, LEFT, { at: tBel, dur: 1.3, ease: ease.move });
  tl.tween(ghost, RIGHTP, { at: tBel, dur: 1.3, ease: ease.move });
  tl.tween(ghostOp, 1, { at: tBel, dur: 0.35, ease: ease.enter });
  tl.tween(dots, 0, { at: tBel, dur: 0.35, ease: ease.move });
  tl.tween(mindHdr, 1, { at: tBel + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(beliefLbl, 1, { at: tBel + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(mindRow, 1, { at: voice.on(3, 'mental'), dur: 0.5, ease: ease.enter });
  tl.tween(ghostPulse, 1, { at: voice.on(3, 'still'), dur: 1.0, ease: ease.linear });

  // line 4: a physical-only model ignores the mind and predicts the cabinet
  const tPo = voice.on(4, 'physical-only');
  tl.tween(beliefLbl, 0, { at: voice.at(4) - 0.4, dur: 0.35, ease: ease.move });
  tl.tween(top1, 1, { at: tPo, dur: 0.5, ease: ease.enter });
  tl.tween(grey, 1, { at: tPo, dur: 0.7, ease: ease.move });
  tl.tween(pathDraw, 1, { at: voice.on(4, 'follows'), dur: 1.0, ease: ease.draw });
  tl.tween(ghostT, 1, { at: voice.on(4, 'predicts'), dur: 0.5, ease: ease.enter });
  tl.tween(predCab, 1, { at: voice.on(4, 'predicts'), dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(4, 'cabinet') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5: coupling both layers turns the prediction to the desk
  const tCouple = voice.on(5, 'couples');
  tl.tween(top1, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(top2, 1, { at: tCouple, dur: 0.5, ease: ease.enter });
  tl.tween(braid, 1, { at: tCouple, dur: 1.0, ease: ease.draw });
  tl.tween(grey, 0, { at: tCouple + 0.3, dur: 0.7, ease: ease.move });
  const tFollow = voice.on(5, 'predicted');
  tl.tween(cross, 0, { at: tFollow, dur: 0.3, ease: ease.move });
  tl.tween(predCab, 0, { at: tFollow, dur: 0.3, ease: ease.move });
  tl.tween(swing, 1, { at: tFollow, dur: 1.2, ease: ease.move });
  tl.tween(gaze, { gx: -0.9, gy: 0.4 }, { at: tFollow, dur: 0.6, ease: ease.move });
  tl.tween(check, 1, { at: tFollow + 1.1, dur: 0.5, ease: ease.enter });
  tl.tween(predDesk, 1, { at: tFollow + 1.1, dur: 0.5, ease: ease.enter });

  // line 6: Mentis types the split inside one WorldState
  tl.tween(top2, 0, { at: voice.at(6) - 0.1, dur: 0.35, ease: ease.move });
  tl.tween(top3, 1, { at: voice.on(6, 'Mentis'), dur: 0.5, ease: ease.enter });
  tl.tween(predDesk, 0, { at: voice.on(6, 'program') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(wsFrame, 1, { at: voice.on(6, 'split'), dur: 1.0, ease: ease.draw });
  tl.tween(top3, 0, { at: voice.on(6, 'typed') - 0.35, dur: 0.3, ease: ease.move });
  tl.tween(top4, 1, { at: voice.on(6, 'typed'), dur: 0.5, ease: ease.enter });
  tl.tween(rename, 1, { at: voice.on(6, 'physical'), dur: 0.6, ease: ease.move });
  tl.tween(rename2, 1, { at: voice.on(6, 'mental'), dur: 0.6, ease: ease.move });

  // line 7: the two layers settle into one room, and the arrow goes where the belief is
  const tMerge = voice.on(7, 'becomes');
  tl.tween(top4, 0, { at: tMerge - 0.5, dur: 0.4, ease: ease.move });
  tl.tween(wsFrame, 0, { at: tMerge - 0.4, dur: 0.45, ease: ease.move });
  tl.tween(hdrOp, 0, { at: tMerge - 0.4, dur: 0.45, ease: ease.move });
  tl.tween(braid, 0, { at: tMerge - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(check, 0, { at: tMerge - 0.4, dur: 0.3, ease: ease.move });
  tl.tween(room, MERGED, { at: tMerge, dur: 1.4, ease: ease.move });
  tl.tween(ghost, MERGED_GHOST, { at: tMerge, dur: 1.4, ease: ease.move });
  tl.tween(check, 1, { at: tMerge + 1.3, dur: 0.5, ease: ease.enter });
  tl.tween(fWorld, 1, { at: voice.on(7, 'tracks'), dur: 0.5, ease: ease.enter });
  tl.tween(fBelief, 1, { at: voice.on(7, 'world#2'), dur: 0.5, ease: ease.enter });
  tl.tween(glowPath, 1, { at: voice.on(7, 'understands') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fSearch, 1, { at: voice.on(7, 'understands') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, room, ghost, ghostOp, bubble, dots, targetLbl, mugOp, hand, carry, door, gaze, away, deskLbl, cabLbl,
    frame, worldHdr, flip, xray, cabGlow, mindHdr, mindRow, beliefLbl, ghostPulse, grey, top1, top2, top3, top4,
    predCab, predDesk, pathDraw, swing, ghostT, cross, check, braid, wsFrame, rename, rename2, hdrOp, fWorld,
    fBelief, fSearch, glowPath,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────

type Pt = { x: number; y: number };
/** the first t (0..1) of a quadratic curve, as a path */
function quadPart(a: Pt, c: Pt, b: Pt, t: number) {
  const ac = { x: lerp(a.x, c.x, t), y: lerp(a.y, c.y, t) };
  const cb = { x: lerp(c.x, b.x, t), y: lerp(c.y, b.y, t) };
  const e = { x: lerp(ac.x, cb.x, t), y: lerp(ac.y, cb.y, t) };
  return `M ${a.x} ${a.y} Q ${ac.x} ${ac.y} ${e.x} ${e.y}`;
}

function Door({ open }: { open: number }) {
  const th = open * 1.95;
  const xl = 532 - 124 * Math.cos(th);
  const dy = 9 * Math.sin(th);
  const back = Math.cos(th) < 0;
  return (
    <g>
      <path
        d={`M 532 143 L ${xl} ${143 - dy} L ${xl} ${327 + dy} L 532 327 Z`}
        fill={back ? '#5c412b' : '#86603f'}
        stroke="#a37a53"
        strokeWidth={1.5}
      />
      {!back && Math.abs(xl - 532) > 30 && (
        <>
          <path
            d={`M ${lerp(xl, 532, 0.12)} ${158 - dy * 0.8} L ${lerp(xl, 532, 0.88)} 158 L ${lerp(xl, 532, 0.88)} 312 L ${lerp(xl, 532, 0.12)} ${312 + dy * 0.8} Z`}
            fill="none"
            stroke="#a37a53"
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
          <rect x={lerp(xl, 532, 0.06) - 3} y={222} width={6} height={30} rx={3} fill="#e3c28f" />
        </>
      )}
    </g>
  );
}

/** the real room, its furniture and the target, in room units */
function RealRoom({ s, life }: { s: SceneState; life: number }) {
  const carry = s.get(scene.carry);
  const open = s.get(scene.door);
  const hand = s.get(scene.hand);
  const gaze = s.get(scene.gaze);
  const mugOp = s.get(scene.mugOp);
  const xray = s.get(scene.xray);
  const glow = bump(s.get(scene.cabGlow));
  const m = mugAlong(carry);
  const inside = carry > 0.97;
  const sec = (life * 6) % 360;
  const breathe = Math.sin(life * 1.7);
  const mugPop = mugOp < 1 ? 0.6 + 0.4 * mugOp : 1;

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3850" />
          <stop offset="1" stopColor="#1b2538" />
        </linearGradient>
        <linearGradient id={`${ID}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3029" />
          <stop offset="1" stopColor="#241d18" />
        </linearGradient>
        <radialGradient id={`${ID}-light`} cx="0.5" cy="0.15" r="0.75">
          <stop offset="0" stopColor="#ffe2b0" stopOpacity={0.22} />
          <stop offset="1" stopColor="#ffe2b0" stopOpacity={0} />
        </radialGradient>
        <clipPath id={`${ID}-clip`}>
          <rect x={0} y={0} width={RW} height={RH} rx={14} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-clip)`}>
        <polygon points="0,0 600,0 510,30 90,30" fill="#18202d" />
        <rect x={90} y={30} width={420} height={220} fill={`url(#${ID}-wall)`} />
        <polygon points="0,0 90,30 90,250 0,380" fill="#1c2638" />
        <polygon points="600,0 510,30 510,250 600,380" fill="#19222f" />
        <polygon points="90,250 510,250 600,380 0,380" fill={`url(#${ID}-floor)`} />
        {BOARDS.map((b, i) => (
          <line key={i} x1={b.x1} y1={250} x2={b.x2} y2={380} stroke="#4a3e34" strokeWidth={1.2} />
        ))}
        <line x1={90} y1={250} x2={510} y2={250} stroke="#4d5d76" strokeWidth={2} />
        <rect x={0} y={0} width={RW} height={RH} fill={`url(#${ID}-light)`} />
        {MOTES.map((p, i) => {
          const y = 40 + ((p.y + life * p.sp) % 210);
          const x = p.x + Math.sin(life * 0.4 + p.ph) * 12;
          return <circle key={i} cx={x} cy={y} r={p.r} fill="#ffe7c2" fillOpacity={0.35 * Math.sin((y - 40) / 210 * Math.PI)} />;
        })}

        {/* wall clock */}
        <circle cx={CLOCK.x} cy={CLOCK.y} r={CLOCK.r + 3} fill="#0f1520" />
        <circle cx={CLOCK.x} cy={CLOCK.y} r={CLOCK.r} fill="#dfe6ee" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <line key={i} x1={CLOCK.x + Math.sin(a) * 17} y1={CLOCK.y - Math.cos(a) * 17} x2={CLOCK.x + Math.sin(a) * 20} y2={CLOCK.y - Math.cos(a) * 20} stroke="#33404f" strokeWidth={1.5} />
          );
        })}
        <line x1={CLOCK.x} y1={CLOCK.y} x2={CLOCK.x + 9} y2={CLOCK.y - 6} stroke="#1b2430" strokeWidth={3} strokeLinecap="round" />
        <line x1={CLOCK.x} y1={CLOCK.y} x2={CLOCK.x - 2} y2={CLOCK.y - 15} stroke="#1b2430" strokeWidth={2.2} strokeLinecap="round" />
        <line
          x1={CLOCK.x}
          y1={CLOCK.y}
          x2={CLOCK.x + Math.sin((sec * Math.PI) / 180) * 18}
          y2={CLOCK.y - Math.cos((sec * Math.PI) / 180) * 18}
          stroke={MIND}
          strokeWidth={1.4}
        />

        {/* desk */}
        <ellipse cx={146} cy={338} rx={96} ry={8} fill="#000" fillOpacity={0.3} />
        <rect x={66} y={248} width={10} height={88} fill="#6e4f33" />
        <rect x={216} y={248} width={10} height={88} fill="#6e4f33" />
        <polygon points="72,224 220,224 232,234 60,234" fill="#c0935f" />
        <rect x={60} y={234} width={172} height={14} fill="#8f6842" />
        <rect x={150} y={248} width={62} height={20} fill="#7a5838" />
        <circle cx={181} cy={258} r={2.5} fill="#e3c28f" />

        {/* cabinet */}
        <ellipse cx={478} cy={338} rx={84} ry={7} fill="#000" fillOpacity={0.3} />
        <polygon points="540,135 556,128 556,330 540,336" fill="#4a3626" />
        <polygon points="400,135 540,135 556,128 416,128" fill="#9a7450" />
        <rect x={400} y={135} width={140} height={201} fill="#6e4f35" />
        <rect x={408} y={143} width={124} height={184} fill="#1a120c" />
        <line x1={408} y1={240} x2={532} y2={240} stroke="#5a4330" strokeWidth={4} />
        {inside && <Mug x={CAB_MUG.x} y={CAB_MUG.y} s={1.2} opacity={mugOp} />}
        <Door open={open} />
        {glow > 0 && <rect x={398} y={133} width={144} height={205} fill="none" stroke={WORLD_LIT} strokeWidth={5} strokeOpacity={glow} />}
        {xray > 0 && <Mug x={CAB_MUG.x} y={CAB_MUG.y} s={1.2} opacity={xray * (open > 0.3 ? 0 : 1)} ghost color={WORLD_LIT} fillOpacity={0.35} />}

        {/* the target */}
        <Target x={TARGET_AT.x} y={TARGET_AT.y} h={200} gx={gaze.gx} gy={gaze.gy} breathe={breathe} uid={`${ID}-t`} />

        {/* the mug on its way, and the hand that carries it */}
        {!inside && mugOp > 0 && <Mug x={m.x} y={m.y} s={1.2 * mugPop} opacity={mugOp} />}
        {hand > 0.01 && (
          <g transform={`translate(${m.x} ${m.y - 40 - (1 - hand) * 300})`}>
            <rect x={-13} y={-140} width={26} height={120} rx={8} fill="#56657a" />
            <rect x={-15} y={-30} width={30} height={12} rx={4} fill="#7b8aa0" />
            <path d="M -14 -18 Q -18 6 -6 10 L 10 10 Q 18 6 16 -8 L 14 -18 Z" fill="#d9b48f" />
            <path d="M -14 -6 Q -24 -2 -20 8" stroke="#d9b48f" strokeWidth={7} strokeLinecap="round" fill="none" />
          </g>
        )}
      </g>
      <rect x={0} y={0} width={RW} height={RH} rx={14} fill="none" stroke="#3f506a" strokeWidth={2} />
    </g>
  );
}

/** the room as the target pictures it: an amber dashed copy with the mug still on the desk */
function GhostRoom({ col, pulse, walls = 1 }: { col: string; pulse: number; walls?: number }) {
  const d = '10 7';
  const sw = 2.6;
  return (
    <g>
      <g opacity={walls}>
        <rect x={0} y={0} width={RW} height={RH} rx={14} fill={col} fillOpacity={0.05} stroke={col} strokeWidth={2.4} strokeDasharray={d} />
        <rect x={90} y={30} width={420} height={220} fill={col} fillOpacity={0.05} stroke={col} strokeOpacity={0.7} strokeWidth={sw} strokeDasharray={d} />
        <path d="M 0 0 L 90 30 M 600 0 L 510 30 M 90 250 L 0 380 M 510 250 L 600 380" stroke={col} strokeOpacity={0.6} strokeWidth={sw} strokeDasharray={d} />
      </g>
      <g fill="none" stroke={col} strokeWidth={sw} strokeDasharray={d}>
        <path d="M 72 224 L 220 224 L 232 234 L 232 248 L 60 248 L 60 234 Z" />
        <path d="M 71 248 L 71 336 M 221 248 L 221 336" />
        <g opacity={walls}>
          <path d="M 400 135 L 540 135 L 540 336 L 400 336 Z" />
          <path d="M 408 143 L 532 143 L 532 327 L 408 327 Z" strokeOpacity={0.6} />
        </g>
      </g>
      {pulse > 0 && <circle cx={DESK_MUG.x} cy={DESK_MUG.y - 20} r={26 + pulse * 40} fill="none" stroke={MIND_LIT} strokeWidth={4} strokeOpacity={1 - pulse} />}
      <Mug x={DESK_MUG.x} y={DESK_MUG.y} s={1.2 * (1 + 0.25 * bump(pulse))} ghost color={col === MIND ? MIND_LIT : col} fillOpacity={0.35} />
    </g>
  );
}

function CrossedEye({ x, y, r, opacity }: { x: number; y: number; r: number; opacity: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 20})`} opacity={opacity}>
      <path d="M -20 0 Q 0 -16 20 0 Q 0 16 -20 0 Z" fill="#0f1520" stroke={SOFT} strokeWidth={2.5} />
      <circle r={6} fill={SOFT} />
      <line x1={-18} y1={14} x2={18} y2={-14} stroke={WRONG} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** A label that flips from one text to another: the old one rises out as the new one rises in. */
function Flip({ x, y, a, b, u, size, color, anchor, family }: { x: number; y: number; a: string; b: string; u: number; size: number; color: string; anchor: 'start' | 'end' | 'middle'; family?: string }) {
  const f = family ?? colors.font.ui;
  return (
    <g>
      {u < 1 && <Label x={x} y={y - u * 22} text={a} size={size} color={color} opacity={1 - u} anchor={anchor} family={f} />}
      {u > 0 && <Label x={x} y={y + (1 - u) * 22} text={b} size={size} color={color} opacity={u} anchor={anchor} family={f} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const room = { ...s.get(scene.room) };
  const ghost = { ...s.get(scene.ghost) };
  const ghostOp = s.get(scene.ghostOp);
  const grey = s.get(scene.grey);
  const mindCol = mix(MIND, GREY, grey);
  const hdrOp = s.get(scene.hdrOp);
  const P = (lx: number, ly: number) => at(room, lx, ly);
  const G = (lx: number, ly: number) => at(ghost, lx, ly);

  const bubble = s.get(scene.bubble);
  const dots = s.get(scene.dots);
  const frame = s.get(scene.frame);
  const pathDraw = s.get(scene.pathDraw);
  const swing = s.get(scene.swing);
  const ghostT = s.get(scene.ghostT);
  const braid = s.get(scene.braid);
  const wsFrame = s.get(scene.wsFrame);
  const glowPath = s.get(scene.glowPath);

  // predicted search path, in room units
  const end = pathEnd(swing);
  const pathCol = mix(WORLD, RIGHT, swing);
  const ctrl = { x: (TARGET_AT.x + end.x) / 2, y: Math.max(TARGET_AT.y, end.y) + 26 };
  const pathD = quadPart({ x: TARGET_AT.x, y: TARGET_AT.y + 4 }, ctrl, end, pathDraw);
  const ang = Math.atan2(end.y - ctrl.y, end.x - ctrl.x);

  const W = RW * room.k;
  const hdrY = room.y - 18;
  const ghostRight = ghost.x + RW * ghost.k;

  // ws frame bounds
  const fx0 = 62;
  const fy0 = 152;
  const fx1 = 1218;
  const fy1 = 528;
  const fPer = 2 * (fx1 - fx0 + fy1 - fy0);

  return (
    <g>
      {/* the real room */}
      <g transform={`translate(${room.x} ${room.y}) scale(${room.k})`}>
        <RealRoom s={s} life={life} />
        {/* the predicted search: a path on the floor and a ghost of the target where it leads */}
        {pathDraw > 0 && (
          <g>
            {glowPath > 0 && <path d={pathD} fill="none" stroke={RIGHT} strokeOpacity={0.3 * glowPath} strokeWidth={18} strokeLinecap="round" />}
            <path d={pathD} fill="none" stroke={pathCol} strokeWidth={6} strokeLinecap="round" strokeDasharray={swing > 0.6 ? undefined : '14 10'} />
            {pathDraw > 0.95 && (
              <path
                d={`M ${end.x} ${end.y} l ${-16 * Math.cos(ang - 0.5)} ${-16 * Math.sin(ang - 0.5)} M ${end.x} ${end.y} l ${-16 * Math.cos(ang + 0.5)} ${-16 * Math.sin(ang + 0.5)}`}
                stroke={pathCol}
                strokeWidth={6}
                strokeLinecap="round"
                fill="none"
              />
            )}
          </g>
        )}
        <Target x={end.x} y={end.y - 2} h={170} ghost ghostColor={pathCol} opacity={ghostT} lean={lerp(8, -8, swing)} uid={`${ID}-g`} />
        {/* thought bubble: something the room does not show */}
        {bubble > 0.01 && (
          <g opacity={clamp01(bubble * 1.5)}>
            <circle cx={DOTS[0].x} cy={DOTS[0].y} r={DOTS[0].r} fill={MIND} />
            <circle cx={DOTS[1].x} cy={DOTS[1].y} r={DOTS[1].r} fill={MIND} />
            <circle cx={BUBBLE.x} cy={BUBBLE.y} r={BUBBLE.r * bubble} fill="#3a2c0a" stroke={MIND} strokeWidth={3} />
            <text x={BUBBLE.x} y={BUBBLE.y + 15} textAnchor="middle" fontSize={46 * bubble} fontWeight={800} fill={MIND_LIT} fontFamily={colors.font.ui}>
              ?
            </text>
          </g>
        )}
        {dots > 0.01 && (
          <g opacity={dots}>
            <circle cx={DOTS[0].x} cy={DOTS[0].y} r={DOTS[0].r} fill={MIND} />
            <circle cx={DOTS[1].x} cy={DOTS[1].y} r={DOTS[1].r} fill={MIND} />
          </g>
        )}
      </g>

      {/* the room as the target pictures it */}
      {ghostOp > 0.004 && ghost.k > 0.05 && (
        <g transform={`translate(${ghost.x} ${ghost.y}) scale(${ghost.k})`} opacity={ghostOp}>
          <GhostRoom col={mindCol} pulse={s.get(scene.ghostPulse)} walls={lerp(0.45, 1, clamp01(Math.abs(ghost.x - room.x) / 200))} />
        </g>
      )}

      {/* marks on the predicted target */}
      {(() => {
        const head = P(end.x, end.y - 205);
        return (
          <>
            <Cross x={head.x} y={head.y} r={24} p={s.get(scene.cross)} />
            <Check x={head.x} y={head.y} r={24} p={s.get(scene.check)} />
          </>
        );
      })()}

      {/* the WORLD frame and header */}
      {frame > 0 && (
        <rect
          x={room.x - 6}
          y={room.y - 6}
          width={W + 12}
          height={RH * room.k + 12}
          rx={18}
          fill="none"
          stroke={WORLD}
          strokeWidth={3}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - frame}
          opacity={hdrOp}
        />
      )}
      {s.get(scene.worldHdr) > 0 && (
        <g opacity={s.get(scene.worldHdr) * hdrOp}>
          <Flip x={room.x} y={hdrY} a="WORLD" b="physical_state" u={s.get(scene.rename)} size={32} color={WORLD} anchor="start" family={s.get(scene.rename) > 0.5 ? mono : colors.font.ui} />
          <Flip x={room.x + W} y={hdrY} a="mug: desk" b="mug: cabinet" u={s.get(scene.flip)} size={28} color={WORLD_LIT} anchor="end" />
        </g>
      )}
      {s.get(scene.mindHdr) > 0 && ghost.k > 0.5 && (
        <g opacity={s.get(scene.mindHdr) * hdrOp}>
          <rect x={ghost.x - 6} y={ghost.y - 6} width={RW * ghost.k + 12} height={RH * ghost.k + 12} rx={18} fill="none" stroke={mindCol} strokeWidth={3} strokeDasharray="12 8" />
          <Flip x={ghost.x} y={ghost.y - 18} a="MIND" b="mental_state" u={s.get(scene.rename2)} size={32} color={mindCol} anchor="start" family={s.get(scene.rename2) > 0.5 ? mono : colors.font.ui} />
          <g opacity={s.get(scene.mindRow)}>
            <Flip x={ghostRight} y={ghost.y - 18} a="mug: desk" b="believes: desk" u={s.get(scene.rename2)} size={28} color={mix(MIND_LIT, GREY, grey)} anchor="end" />
          </g>
        </g>
      )}
      <Label x={G(300, 0).x} y={G(0, 62).y} text="belief = what they think is true" size={26} color={MIND_LIT} opacity={s.get(scene.beliefLbl)} />

      {/* the coupling: threads braided across the gap */}
      {braid > 0 && (
        <g>
          {[0, 1, 2].map((i) => {
            const x0 = room.x + W + 4;
            const x1 = ghost.x - 4;
            const yc = room.y + RH * room.k * 0.5;
            const n = 28;
            const pts: string[] = [];
            const lim = Math.round(n * braid);
            for (let j = 0; j <= lim; j++) {
              const u = j / n;
              const x = lerp(x0, x1, u);
              const y = yc + Math.sin(u * Math.PI * 3 + (i * Math.PI * 2) / 3 + life * 2.2) * 34 * Math.sin(u * Math.PI);
              pts.push(`${j === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
            }
            return <path key={i} d={pts.join(' ')} fill="none" stroke={i === 1 ? MIND : WORLD} strokeWidth={5} strokeLinecap="round" opacity={0.95} />;
          })}
        </g>
      )}

      {/* the WorldState frame */}
      {wsFrame > 0 && (
        <g>
          <rect x={fx0} y={fy0} width={fx1 - fx0} height={fy1 - fy0} rx={22} fill="none" stroke={SOFT} strokeOpacity={0.85} strokeWidth={3} strokeDasharray={`${fPer * clamp01(wsFrame * 1.1)} ${fPer}`} />
          <g opacity={clamp01(wsFrame * 2 - 0.4)}>
            <rect x={fx0 + 22} y={fy0 - 46} width={230} height={46} rx={10} fill="#0e1422" stroke={SOFT} strokeOpacity={0.85} strokeWidth={2} />
            <Label x={fx0 + 137} y={fy0 - 13} text="WorldState" size={30} color={SOFT} family={mono} weight={600} />
          </g>
        </g>
      )}

      {/* the target label, and the look away */}
      <Label x={P(262, 150).x} y={P(262, 150).y} text="the target" size={30} color={SOFT} anchor="end" opacity={s.get(scene.targetLbl)} />
      {(() => {
        const a = s.get(scene.away);
        const e = P(300, 126);
        return (
          <>
            <CrossedEye x={e.x} y={e.y} r={22} opacity={a} />
            <Label x={P(262, 150).x - 20} y={P(262, 150).y} text="looks away" size={30} color={SOFT} anchor="end" opacity={a} />
          </>
        );
      })()}
      {/* the desk start is the book's own detail, not the paper's: say so on the room for as long as it matters */}
      <Label x={P(104, 58).x} y={P(104, 58).y} text="an example" size={22} color={DIM} anchor="start" opacity={s.get(scene.mugOp)} />
      <Label x={P(146, 300).x} y={P(146, 300).y + 10} text="desk" size={30} color={SOFT} opacity={s.get(scene.deskLbl)} />
      <Label x={P(470, 116).x} y={P(470, 116).y} text="cabinet" size={30} color={SOFT} opacity={s.get(scene.cabLbl)} />

      {/* the top band: which model, and what it predicts */}
      <Label x={640} y={70} text="physical only" size={32} color={WORLD_LIT} weight={700} opacity={s.get(scene.top1)} />
      <Label x={640} y={70} text="coupled: world + mind" size={32} color={SOFT} weight={700} opacity={s.get(scene.top2)} />
      <Label x={640} y={70} text="Mentis = the paper's program" size={32} color={SOFT} weight={700} opacity={s.get(scene.top3)} />
      <Label x={640} y={70} text="typed = fixed, named fields" size={32} color={SOFT} weight={700} opacity={s.get(scene.top4)} />
      <Label x={640} y={114} text="searches the cabinet: wrong" size={30} color={WRONG} weight={700} opacity={s.get(scene.predCab)} />
      <Label x={640} y={114} text="searches the desk" size={30} color={RIGHT} weight={700} opacity={s.get(scene.predDesk)} />

      {/* the last image: one room, two layers */}
      {(() => {
        const cab = P(560, 236);
        const bel = G(DESK_MUG.x, DESK_MUG.y);
        const head = P(end.x, end.y - 205);
        return (
          <g>
            <Glow x={bel.x} y={bel.y - 22} r={70} color={MIND} opacity={s.get(scene.fBelief)} />
            <Label x={cab.x + 16} y={cab.y + 10} text="world: cabinet" size={30} color={WORLD_LIT} anchor="start" weight={700} opacity={s.get(scene.fWorld)} />
            <Label x={bel.x - 64} y={bel.y - 34} text="target believes: desk" size={30} color={MIND_LIT} anchor="end" weight={700} opacity={s.get(scene.fBelief)} />
            <Label x={head.x - 36} y={head.y + 10} text="searches the desk" size={30} color={RIGHT} anchor="end" weight={700} opacity={s.get(scene.fSearch)} />
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
