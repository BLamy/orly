// The World Compiler, chapter 3: one scene's development as a filmstrip of four cells (placed,
// failed, repaired, accepted). A step unfolds into its eight slots, a thread follows the booth,
// the rejection stays, the repair link ties it together, and the strip is cut into lessons.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BOOTH,
  BOOTH_W,
  Booth,
  CAB_H,
  CAB_X,
  Cabinet,
  Chip,
  DIM,
  FAIL,
  FLOOR_Y,
  INK,
  MONO,
  PASS,
  PURPLE,
  Planter,
  Room,
  RoomDefs,
  SHEET,
  Stamp,
  Txt,
  clamp,
  lerp,
  smooth,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-world-compiler-3';

// A film cell: 290 × 200, the picture 250 × 150 inside it.
const CW = 290;
const CH = 200;
const PW = 250;
const PH = 150;
const ROW_Y = 280; // centre line of the strip
const CX = [205, 495, 785, 1075];
const MINI = 0.3; // room scale inside a picture; world crop starts at x 330, y 100
const CROP_X = 330;
const CROP_Y = 100;

// The four steps of the example scene
const STEPS = [
  { booth: 476, red: 0, border: '#55627e', arrow: true },
  { booth: 476, red: 1, border: FAIL, arrow: false },
  { booth: 400, red: 0, border: '#55627e', arrow: false },
  { booth: 400, red: 0, border: PASS, arrow: false },
];

// The tuple's eight slots
const SLOTS = [
  { name: 'intent', icon: 'bubble' },
  { name: 'object id', icon: 'tag' },
  { name: 'state', icon: 'room' },
  { name: 'action', icon: 'arrow' },
  { name: 'engine result', icon: 'engine' },
  { name: 'picture', icon: 'photo' },
  { name: 'review', icon: 'stamp' },
  { name: 'repair link', icon: 'link' },
];
const CARD = { x: 200, y: 150, w: 880, h: 300 };

interface Pose {
  x: number;
  y: number;
  k: number;
  op: number;
}

/** the picture's centre in world coords → booth's top centre in a cell */
const boothInCell = (pose: Pose, boothX: number) => ({
  x: pose.x + (-PW / 2 + (boothX + BOOTH_W / 2 - CROP_X) * MINI) * pose.k,
  y: pose.y + (-PH / 2 + (FLOOR_Y - 164 - CROP_Y) * MINI) * pose.k,
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0
  const big = tl.channel('big', 0);
  tl.tween(big, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const finalTag = tl.channel('finalTag', 0);
  tl.tween(finalTag, 1, { at: voice.on(0, 'only'), dur: 0.5, ease: ease.enter });
  const ghosts = tl.channel('ghosts', 0); // 0 hidden, 1 out, 2 grey, 3 fallen
  tl.tween(ghosts, 1, { at: voice.on(0, 'throws'), dur: 0.7, ease: ease.move });
  tl.tween(ghosts, 2, { at: voice.on(0, 'decisions'), dur: 0.6, ease: ease.move });
  tl.tween(ghosts, 3, { at: voice.on(0, 'scene') - 0.1, dur: 0.9, ease: ease.enter });
  const lostTag = tl.channel('lostTag', 0);
  tl.tween(lostTag, 1, { at: voice.on(0, 'the#2'), dur: 0.5, ease: ease.enter });
  tl.tween(lostTag, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.move });

  // line 1: the strip, then one step's tuple
  const strip = tl.channel('strip', 0);
  tl.tween(finalTag, 0, { at: voice.at(1) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(strip, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(1, 'structured') - 0.2, dur: 0.9, ease: ease.move });
  const lights = tl.channel('lights', 0);
  const litAt: [string, number][] = [
    ['intent', 1],
    ['state', 3],
    ['action', 4],
    ['evidence', 6],
    ['review', 8],
  ];
  litAt.forEach(([w, n]) => tl.tween(lights, n, { at: voice.on(1, w), dur: 0.35, ease: ease.enter }));
  const oneStep = tl.channel('oneStep', 0);
  tl.tween(oneStep, 1, { at: voice.on(1, 'stay'), dur: 0.5, ease: ease.enter });

  // line 2: the stable id
  tl.tween(card, 0, { at: voice.at(2) - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(oneStep, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.move });
  const tag = tl.channel('tag', 0); // 0 hidden, 1 on cell 1, 4 on cell 4
  tl.tween(tag, 1, { at: voice.on(2, 'stable'), dur: 0.5, ease: ease.pop });
  tl.tween(tag, 4, { at: voice.on(2, 'follows'), dur: 1.6, ease: ease.move });
  const idTag = tl.channel('idTag', 0);
  tl.tween(idTag, 1, { at: voice.on(2, 'follows'), dur: 0.5, ease: ease.enter });
  const lost = tl.channel('lost', 0);
  tl.tween(lost, 1, { at: voice.on(2, 'instead'), dur: 0.6, ease: ease.enter });
  const out2 = voice.end(2) + 0.3;
  tl.tween(lost, 0, { at: out2, dur: 0.5, ease: ease.move });
  tl.tween(idTag, 0, { at: out2, dur: 0.5, ease: ease.move });
  tl.tween(tag, 5, { at: out2, dur: 0.5, ease: ease.move });

  // line 3: zoom on step two; evidence attaches
  tl.tween(cam, { x: 495, y: 290, k: 1.6 }, { at: voice.at(3) - 0.2, dur: 1.0, ease: ease.move });
  // the neighbouring frames step back while the view is on this one step
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.at(3) - 0.2, dur: 0.6, ease: ease.move });
  const chipE = tl.channel('chipE', 0);
  const chipP = tl.channel('chipP', 0);
  const cords = tl.channel('cords', 0);
  tl.tween(chipE, 1, { at: voice.on(3, 'output'), dur: 0.45, ease: ease.pop });
  tl.tween(chipP, 1, { at: voice.on(3, 'rendered'), dur: 0.45, ease: ease.pop });
  tl.tween(cords, 1, { at: voice.on(3, 'attach'), dur: 0.7, ease: ease.draw });
  const sawE = tl.channel('sawE', 0);
  const sawP = tl.channel('sawP', 0);
  tl.tween(sawE, 1, { at: voice.on(3, 'diagnosis'), dur: 0.5, ease: ease.enter });
  tl.tween(sawP, 1, { at: voice.on(3, 'what'), dur: 0.5, ease: ease.enter });
  const out3 = voice.end(3) + 0.25;
  for (const c of [chipE, chipP, cords, sawE, sawP]) tl.tween(c, 0, { at: out3, dur: 0.45, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: out3, dur: 0.9, ease: ease.move });
  tl.tween(focus, 0, { at: out3 + 0.3, dur: 0.6, ease: ease.move });

  // line 4: rejected, kept
  const reject = tl.channel('reject', 0);
  tl.tween(reject, 1, { at: voice.on(4, 'rejection'), dur: 0.45, ease: ease.enter });
  const kept = tl.channel('kept', 0);
  tl.tween(kept, 1, { at: voice.on(4, 'remains'), dur: 0.45, ease: ease.pop });
  const signal = tl.channel('signal', 0);
  tl.tween(signal, 1, { at: voice.on(4, 'useful'), dur: 0.5, ease: ease.enter });
  const hand = tl.channel('hand', 0); // 0 away, 1 reaching, 2 stopped, 3 gone
  tl.tween(hand, 1, { at: voice.on(4, 'not') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(hand, 2, { at: voice.on(4, 'delete'), dur: 0.3, ease: ease.enter });
  tl.tween(hand, 3, { at: voice.on(4, 'dataset'), dur: 0.7, ease: ease.move });
  const guard = tl.channel('guard', 0);
  tl.tween(guard, 1, { at: voice.on(4, 'delete'), dur: 0.3, ease: ease.enter });
  const out4 = voice.end(4) + 0.3;
  tl.tween(kept, 0, { at: out4, dur: 0.4, ease: ease.move });
  tl.tween(signal, 0, { at: out4, dur: 0.4, ease: ease.move });
  tl.tween(guard, 0, { at: out4, dur: 0.5, ease: ease.move });

  // line 5: the repair link
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.on(5, 'folds'), dur: 1.1, ease: ease.draw });
  const causedTag = tl.channel('causedTag', 0);
  tl.tween(causedTag, 1, { at: voice.on(5, 'object'), dur: 0.5, ease: ease.enter });
  const fwd = tl.channel('fwd', 0);
  tl.tween(fwd, 1, { at: voice.on(5, 'points'), dur: 1.0, ease: ease.draw });
  const fixed = tl.channel('fixed', 0);
  tl.tween(fixed, 1, { at: voice.on(5, 'corrected'), dur: 0.45, ease: ease.pop });
  const out5 = voice.at(6) - 0.15;
  for (const c of [back, causedTag, fwd, fixed]) tl.tween(c, 0, { at: out5, dur: 0.5, ease: ease.move });

  // line 6: cut into three lessons
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  const g1 = tl.channel('g1', 0);
  const g2 = tl.channel('g2', 0);
  const g3 = tl.channel('g3', 0);
  tl.tween(g1, 1, { at: voice.on(6, 'endings'), dur: 1.0, ease: ease.move });
  tl.tween(g2, 1, { at: voice.on(6, 'Failed'), dur: 1.1, ease: ease.move });
  tl.tween(g3, 1, { at: voice.on(6, 'Rejected'), dur: 1.0, ease: ease.move });
  const l1 = tl.channel('l1', 0);
  const l2 = tl.channel('l2', 0);
  const l3 = tl.channel('l3', 0);
  tl.tween(l1, 1, { at: voice.on(6, 'generation'), dur: 0.5, ease: ease.enter });
  tl.tween(l2, 1, { at: voice.on(6, 'repair-prediction'), dur: 0.5, ease: ease.enter });
  tl.tween(l3, 1, { at: voice.on(6, 'negative'), dur: 0.5, ease: ease.enter });

  // line 7: the public package
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  const box = tl.channel('box', 0);
  tl.tween(box, 1, { at: voice.on(7, 'package'), dur: 0.6, ease: ease.enter });
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.on(7, 'metrics'), dur: 0.4, ease: ease.pop });
  tl.tween(cards, 2, { at: voice.on(7, 'manifests'), dur: 0.4, ease: ease.pop });
  tl.tween(cards, 3, { at: voice.on(7, 'provenance'), dur: 0.4, ease: ease.pop });
  const priv = tl.channel('priv', 0);
  tl.tween(priv, 1, { at: voice.on(7, 'excluding'), dur: 0.5, ease: ease.enter });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(7, 'reviewer'), dur: 0.45, ease: ease.pop });

  return {
    tl, life, cam, big, finalTag, ghosts, lostTag, strip, card, lights, oneStep, tag, idTag, lost, chipE, chipP, cords,
    sawE, sawP, reject, kept, signal, hand, guard, back, causedTag, fwd, fixed, cut, g1, g2, g3, l1, l2, l3, squeeze,
    box, cards, priv, lock, focus,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------

function Cell({ i, pose, grey = 0, life }: { i: number; pose: Pose; grey?: number; life: number }) {
  if (pose.op <= 0.01) return null;
  const st = STEPS[i];
  const overlap = Math.max(0, st.booth + BOOTH_W - CAB_X);
  const holes = Math.floor(CW / 29);
  const glint = ((life * 0.08 + i * 0.13) % 1.4) - 0.2;
  return (
    <g transform={`translate(${pose.x},${pose.y}) scale(${pose.k})`} opacity={pose.op}>
      <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx={6} fill="#1a2132" stroke="#2c3650" strokeWidth={2} />
      {Array.from({ length: holes }, (_, h) => (
        <g key={h}>
          <rect x={-CW / 2 + 8 + h * 29} y={-CH / 2 + 7} width={15} height={11} rx={2} fill="#070a12" />
          <rect x={-CW / 2 + 8 + h * 29} y={CH / 2 - 18} width={15} height={11} rx={2} fill="#070a12" />
        </g>
      ))}
      <clipPath id={`${ID}-pic-${i}`}>
        <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} />
      </clipPath>
      <g clipPath={`url(#${ID}-pic-${i})`}>
        <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} fill="#070a12" />
        <g transform={`translate(${-PW / 2},${-PH / 2}) scale(${MINI}) translate(${-CROP_X},${-CROP_Y})`}>
          <Room id={ID} lit={1} life={0}>
            <Cabinet id={ID} glow={st.red} />
            <Booth id={ID} x={st.booth} glow={st.red} />
            <Planter id={ID} x={950} />
            {st.red > 0 && <rect x={CAB_X} y={FLOOR_Y - CAB_H} width={overlap} height={CAB_H} fill={FAIL} opacity={0.75} />}
            {st.arrow && (
              <g stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round">
                <path d="M420,250 Q 470,190 512,250" />
                <path d="M486,236 L512,252 L516,222" />
              </g>
            )}
          </Room>
        </g>
        {glint > 0 && glint < 1 && (
          <rect x={-PW / 2 + glint * PW * 1.4 - 60} y={-PH / 2} width={40} height={PH} fill="#ffffff" opacity={0.06} transform={`skewX(-20)`} />
        )}
        {grey > 0.01 && <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} fill="#5b6478" opacity={0.85 * grey} />}
      </g>
      <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} fill="none" stroke={grey > 0.5 ? '#5b6478' : st.border} strokeWidth={st.border === '#55627e' ? 2 : 4} />
    </g>
  );
}

function SlotIcon({ kind, x, y, c }: { kind: string; x: number; y: number; c: string }) {
  switch (kind) {
    case 'bubble':
      return <path d={`M${x - 20},${y - 14} h40 a6,6 0 0 1 6,6 v18 a6,6 0 0 1 -6,6 h-24 l-10,10 v-10 h-6 a6,6 0 0 1 -6,-6 v-18 a6,6 0 0 1 6,-6 z`} fill="none" stroke={c} strokeWidth={3.5} />;
    case 'tag':
      return (
        <g>
          <path d={`M${x - 22},${y - 12} h30 l14,12 l-14,12 h-30 z`} fill={c} />
          <circle cx={x - 14} cy={y} r={4} fill="#0b1020" />
        </g>
      );
    case 'room':
      return (
        <g>
          <rect x={x - 24} y={y - 18} width={48} height={36} rx={3} fill="none" stroke={c} strokeWidth={3} />
          <rect x={x - 14} y={y - 6} width={9} height={22} fill={c} />
          <rect x={x} y={y + 4} width={12} height={12} fill={c} />
        </g>
      );
    case 'arrow':
      return <path d={`M${x - 22},${y} h40 m-12,-12 l12,12 l-12,12`} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />;
    case 'engine':
      return (
        <g>
          <circle cx={x} cy={y} r={18} fill={c} />
          <path d={`M${x - 8},${y} l6,6 l11,-12`} stroke="#0b1020" strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'photo':
      return (
        <g>
          <rect x={x - 24} y={y - 18} width={48} height={36} rx={3} fill="none" stroke={c} strokeWidth={3} />
          <path d={`M${x - 20},${y + 14} l12,-14 l9,9 l7,-6 l12,11 z`} fill={c} />
        </g>
      );
    case 'stamp':
      return (
        <g>
          <circle cx={x} cy={y} r={19} fill="none" stroke={c} strokeWidth={4} />
          <circle cx={x} cy={y} r={10} fill={c} />
        </g>
      );
    default:
      return <path d={`M${x - 22},${y + 10} C ${x - 18},${y - 20} ${x + 18},${y - 20} ${x + 22},${y + 6}`} fill="none" stroke={c} strokeWidth={4} strokeDasharray="6 5" />;
  }
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const camS = s.get(scene.cam);
  const big = s.get(scene.big);
  const strip = s.get(scene.strip);
  const card = s.get(scene.card);
  const cut = s.get(scene.cut);
  const g1 = s.get(scene.g1);
  const g2 = s.get(scene.g2);
  const g3 = s.get(scene.g3);
  const sq = s.get(scene.squeeze);
  const bob = Math.sin(life * 0.7) * 3;

  // Group poses: line 6 targets and line 7 squeezed targets
  const G = {
    g1: { x: lerp(178, 140, sq), k: lerp(0.85, 0.6, sq) },
    g2a: { x: lerp(458, 330, sq), k: lerp(0.8, 0.55, sq) },
    g2b: { x: lerp(692, 490, sq), k: lerp(0.8, 0.55, sq) },
    g3: { x: lerp(1020, 660, sq) },
  };

  const poses: Pose[] = CX.map((cx, i) => {
    let x = cx;
    let y = ROW_Y + bob;
    let k = 1;
    let op = 1;
    // line 0/1: the strip forms out of the big final frame
    if (i === 3) {
      x = lerp(640, cx, smooth(strip));
      y = lerp(290, ROW_Y + bob, smooth(strip));
      k = lerp(1.8, 1, smooth(strip));
      op = big;
    } else {
      x = lerp(CX[3], cx, smooth(strip));
      op = strip;
    }
    // the tuple card hides the others, and so does the close look at step two
    if (i !== 1) op *= (1 - card) * (1 - s.get(scene.focus));
    // line 6: cut and regroup
    if (cut > 0) {
      const spread = (i - 1.5) * 18 * Math.sin(Math.PI * clamp(cut));
      x += spread;
    }
    if (i === 0) op *= 1 - cut;
    if (i === 3 && g1 > 0) {
      x = lerp(x, G.g1.x, smooth(g1));
      k = lerp(k, G.g1.k, smooth(g1));
    }
    if (i === 1 && g2 > 0) {
      x = lerp(x, G.g2a.x, smooth(g2));
      k = lerp(k, G.g2a.k, smooth(g2));
    }
    if (i === 2 && g2 > 0) {
      x = lerp(x, G.g2b.x, smooth(g2));
      k = lerp(k, G.g2b.k, smooth(g2));
    }
    return { x, y, k, op };
  });

  const toScreen = (wx: number, wy: number) => ({ x: 640 + (wx - camS.x) * camS.k, y: 360 + (wy - camS.y) * camS.k });

  // ghosts of the lost steps (line 0)
  const gh = s.get(scene.ghosts);
  const ghostOut = clamp(gh);
  const ghostGrey = clamp(gh - 1);
  const ghostFall = clamp(gh - 2);

  // the card unfolding out of cell 2
  const p1 = poses[1];
  const cardRect = {
    x: lerp(p1.x - (PW / 2) * p1.k, CARD.x, smooth(card)),
    y: lerp(p1.y - (PH / 2) * p1.k, CARD.y, smooth(card)),
    w: lerp(PW * p1.k, CARD.w, smooth(card)),
    h: lerp(PH * p1.k, CARD.h, smooth(card)),
  };
  const lights = s.get(scene.lights);
  const slotLit = [0, 1, 1, 1, 1, 1, 1, 1].map((_, i) => {
    const need = [1, 2, 3, 4, 5, 6, 7, 8][i];
    return clamp(lights - need + 1);
  });

  // the id tag riding the booth from cell to cell
  const tagU = s.get(scene.tag);
  const tagIdx = clamp(tagU - 1, 0, 3);
  const ia = Math.floor(Math.min(tagIdx, 2.999));
  const fa = tagIdx - ia;
  const bA = boothInCell(poses[ia], STEPS[ia].booth);
  const bB = boothInCell(poses[Math.min(3, ia + 1)], STEPS[Math.min(3, ia + 1)].booth);
  const tagPos = { x: lerp(bA.x, bB.x, smooth(fa)), y: lerp(bA.y, bB.y, smooth(fa)) - 52 };
  const tagOp = tagU <= 1 ? clamp(tagU) : tagU <= 4 ? 1 : 1 - (tagU - 4);

  const hand = s.get(scene.hand);
  const handY = hand <= 1 ? lerp(-120, 120, smooth(hand)) : hand <= 2 ? lerp(120, 100, hand - 1) : lerp(100, -160, smooth(hand - 2));

  const cellsDrawn = [0, 1, 2, 3];
  const boothsTop = poses.map((p, i) => boothInCell(p, STEPS[i].booth));

  return (
    <g>
      <RoomDefs id={ID} />
      <Camera {...camS}>
        {/* line 0: the lost steps behind the final frame */}
        {ghostOut > 0.01 && ghostFall < 0.99 && [0, 1, 2].map((i) => (
          <Cell
            key={`g${i}`}
            i={i}
            life={0}
            grey={ghostGrey}
            pose={{ x: lerp(640, 160 + i * 120, smooth(ghostOut)), y: 290 + ghostFall * (220 + i * 40), k: 0.85, op: 0.75 * ghostOut * (1 - ghostFall) }}
          />
        ))}

        {/* the strip */}
        {cellsDrawn.map((i) => (i === 1 && card > 0.01 ? null : <Cell key={i} i={i} pose={poses[i]} life={life} />))}

        {/* rejected stamp rides cell 2 */}
        {s.get(scene.reject) > 0.01 && (
          <g transform={`translate(${poses[1].x},${poses[1].y}) scale(${poses[1].k})`}>
            <Stamp x={0} y={0} text="REJECTED" color={FAIL} press={s.get(scene.reject)} size={40} rotate={-10} />
          </g>
        )}
        {s.get(scene.guard) > 0.01 && (
          <rect x={poses[1].x - CW / 2 - 8} y={poses[1].y - CH / 2 - 8} width={CW + 16} height={CH + 16} rx={12} fill="none" stroke={PASS} strokeWidth={6} opacity={s.get(scene.guard)} />
        )}
        {/* the ghost hand */}
        {hand > 0.01 && hand < 2.99 && (
          <g transform={`translate(${poses[1].x + 30},${handY})`} opacity={0.75 * clamp(hand * 3) * (hand > 2 ? 1 - (hand - 2) : 1)}>
            <path d="M-22,-90 v90 q0,22 22,22 h14 q22,0 22,-22 v-36 q0,-8 -8,-8 q-8,0 -8,8 v-6 q0,-8 -8,-8 q-8,0 -8,8 v-4 q0,-8 -8,-8 q-6,0 -8,6 v-42 q0,-8 -8,-8 q-8,0 -8,8 z" fill="#cbd5e1" stroke="#64748b" strokeWidth={3} />
          </g>
        )}

        {/* line 5: the repair link */}
        {s.get(scene.back) > 0.01 && (() => {
          const a = { x: poses[1].x, y: poses[1].y - CH / 2 - 6 };
          const b = boothsTop[0];
          return (
            <g>
              <path d={`M${a.x},${a.y} C ${a.x - 40},${a.y - 110} ${b.x + 40},${b.y - 140} ${b.x},${b.y - 8}`} fill="none" stroke={FAIL} strokeWidth={5} strokeDasharray="12 9" pathLength={1} style={{ strokeDasharray: `${s.get(scene.back)} 1` }} />
              <circle cx={b.x} cy={b.y + 20} r={30} fill="none" stroke={FAIL} strokeWidth={4} opacity={clamp(s.get(scene.back) * 3 - 2)} />
              <path d={`M${b.x - 11},${b.y - 22} L${b.x},${b.y - 6} L${b.x + 11},${b.y - 22}`} fill="none" stroke={FAIL} strokeWidth={5} strokeLinecap="round" opacity={clamp(s.get(scene.back) * 10 - 9)} />
            </g>
          );
        })()}
        {s.get(scene.fwd) > 0.01 && (() => {
          const a = { x: poses[1].x + 40, y: poses[1].y - CH / 2 - 6 };
          const b = { x: poses[2].x, y: poses[2].y - CH / 2 - 6 };
          return (
            <g>
              <path d={`M${a.x},${a.y} C ${a.x + 40},${a.y - 120} ${b.x - 40},${b.y - 120} ${b.x},${b.y}`} fill="none" stroke={PASS} strokeWidth={5} pathLength={1} style={{ strokeDasharray: `${s.get(scene.fwd)} 1` }} />
              <path d={`M${b.x - 15},${b.y - 20} L${b.x},${b.y} L${b.x + 9},${b.y - 23}`} fill="none" stroke={PASS} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(s.get(scene.fwd) * 10 - 9)} />
            </g>
          );
        })()}
      </Camera>

      {/* ---------- overlays in stage coordinates ---------- */}
      <Txt x={640} y={510} size={32} weight={700} color={PASS} opacity={s.get(scene.finalTag)}>the final scene</Txt>
      <Txt x={250} y={160} size={32} weight={700} color={DIM} opacity={s.get(scene.lostTag)}>the why is lost</Txt>

      {/* line 1: the tuple card */}
      {card > 0.01 && (
        <g>
          <rect x={cardRect.x} y={cardRect.y} width={cardRect.w} height={cardRect.h} rx={lerp(2, 16, card)} fill={SHEET} stroke="#55627e" strokeWidth={3} />
          {card > 0.6 &&
            SLOTS.map((sl, i) => {
              const col = i % 4;
              const row = Math.floor(i / 4);
              const x = CARD.x + 16 + col * 216;
              const y = CARD.y + 24 + row * 136;
              const lit = slotLit[i];
              const base = i === 4 ? AMBER : i === 6 ? PURPLE : INK;
              const c = lit > 0.5 ? base : '#5b6478';
              const op = clamp((card - 0.6) / 0.4);
              return (
                <g key={sl.name} opacity={op}>
                  <rect x={x} y={y} width={200} height={116} rx={12} fill={lit > 0.5 ? '#1c2540' : '#121828'} stroke={c} strokeWidth={lit > 0.5 ? 3 : 2} />
                  <SlotIcon kind={sl.icon} x={x + 100} y={y + 42} c={c} />
                  <Txt x={x + 100} y={y + 96} size={24} weight={700} color={lit > 0.5 ? INK : DIM} halo={false}>{sl.name}</Txt>
                </g>
              );
            })}
        </g>
      )}
      {s.get(scene.oneStep) > 0.01 && (
        <g opacity={s.get(scene.oneStep)}>
          <path d={`M${CARD.x},${CARD.y - 14} v-14 h${CARD.w} v14`} fill="none" stroke={INK} strokeWidth={4} />
          <Txt x={640} y={CARD.y - 42} size={34} weight={800}>one step</Txt>
        </g>
      )}

      {/* line 2: the thread and the tag */}
      {tagOp > 0.01 && (() => {
        const pts = boothsTop.map((b) => toScreen(b.x, b.y - 52));
        const upto = tagIdx;
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
        const tp = toScreen(tagPos.x, tagPos.y);
        return (
          <g opacity={tagOp}>
            <path d={d} fill="none" stroke={BOOTH} strokeWidth={4} pathLength={1} style={{ strokeDasharray: `${clamp(upto / 3)} 1` }} />
            {pts.map((p, i) => (i <= upto + 0.01 ? (
              <g key={i}>
                <line x1={p.x} y1={p.y} x2={p.x} y2={p.y + 44} stroke={BOOTH} strokeWidth={3} />
                <circle cx={p.x} cy={p.y} r={6} fill={BOOTH} />
              </g>
            ) : null))}
            <g transform={`translate(${tp.x},${tp.y})`}>
              <rect x={-84} y={-40} width={168} height={36} rx={8} fill={BOOTH} />
              <text x={0} y={-15} fontSize={22} fontFamily={MONO} fontWeight={700} fill="#ffffff" textAnchor="middle">phone_booth</text>
            </g>
          </g>
        );
      })()}
      <Txt x={640} y={86} size={32} weight={700} opacity={s.get(scene.idTag)}>same id in every frame</Txt>
      <Txt x={640} y={124} size={22} weight={500} color={DIM} opacity={s.get(scene.idTag)}>phone_booth is an example name</Txt>
      {s.get(scene.lost) > 0.01 && (
        <g opacity={s.get(scene.lost)}>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${470 + i * 120},${450})`}>
              <rect x={-44} y={-30} width={88} height={60} rx={4} fill="#1a2132" stroke="#5b6478" strokeWidth={2} />
              <rect x={-20} y={-12} width={14} height={34} fill="#5b6478" />
              <text x={14} y={14} fontSize={30} fontWeight={800} fill={DIM} textAnchor="middle">?</text>
            </g>
          ))}
          <line x1={410} y1={420} x2={770} y2={480} stroke={FAIL} strokeWidth={4} />
          <Txt x={360} y={460} size={26} weight={700} color={DIM} anchor="end">screenshots alone</Txt>
        </g>
      )}

      {/* line 3: evidence attached to this exact step */}
      {(() => {
        const e = s.get(scene.chipE);
        const p = s.get(scene.chipP);
        const cd = s.get(scene.cords);
        if (e <= 0.01 && p <= 0.01) return null;
        const top = toScreen(poses[1].x, poses[1].y - CH / 2);
        const bottom = toScreen(poses[1].x, poses[1].y + CH / 2);
        const ey = bottom.y + 36;
        const py = top.y - 80;
        return (
          <g>
            {cd > 0.01 && (
              <g stroke={AMBER_LIT} strokeWidth={4} strokeLinecap="round">
                <line x1={bottom.x} y1={bottom.y} x2={bottom.x} y2={lerp(bottom.y, ey - 20, cd)} />
                <line x1={top.x} y1={top.y} x2={top.x} y2={lerp(top.y, py + 40, cd)} />
              </g>
            )}
            <Chip x={bottom.x} y={ey} text="collision: fail" color={FAIL} size={28} opacity={clamp(e)} scale={clamp(e, 0, 1.15)} />
            {p > 0.01 && (
              <g transform={`translate(${top.x},${py}) scale(${clamp(p, 0, 1.15)})`} opacity={clamp(p)}>
                <rect x={-104} y={-50} width={208} height={100} rx={4} fill="#e6edf6" />
                <clipPath id={`${ID}-photo`}>
                  <rect x={-96} y={-42} width={192} height={84} />
                </clipPath>
                <g clipPath={`url(#${ID}-photo)`}>
                  <rect x={-96} y={-42} width={192} height={84} fill="#070a12" />
                  {/* the rendered frame of this step: the booth inside the cabinet */}
                  <g transform={`translate(-96,-42) scale(0.45) translate(${-330},${-300})`}>
                    <Room id={ID} lit={1} life={0}>
                      <Cabinet id={ID} />
                      <Booth id={ID} x={476} />
                      <Planter id={ID} x={950} />
                    </Room>
                  </g>
                </g>
              </g>
            )}
            <Txt x={bottom.x + 200} y={ey + 10} size={28} weight={700} color={AMBER_LIT} anchor="start" opacity={s.get(scene.sawE)}>what the engine found</Txt>
            <Txt x={top.x + 110} y={py + 10} size={28} weight={700} color={PURPLE} anchor="start" opacity={s.get(scene.sawP)}>what the developer saw</Txt>
          </g>
        );
      })()}

      {/* line 4 labels */}
      <Chip x={poses[1].x} y={ROW_Y + CH / 2 + 40} text="kept" color={INK} size={26} opacity={clamp(s.get(scene.kept))} scale={clamp(s.get(scene.kept), 0, 1.15)} />
      <Txt x={poses[1].x} y={ROW_Y + CH / 2 + 100} size={30} weight={700} color={PASS} opacity={s.get(scene.signal)}>training signal</Txt>

      {/* line 5 labels */}
      <Txt x={(poses[0].x + poses[1].x) / 2 - 10} y={96} size={30} weight={700} color={FAIL} opacity={s.get(scene.causedTag)}>caused by</Txt>
      <Txt x={poses[2].x + 30} y={150} size={30} weight={700} color={PASS} anchor="start" opacity={s.get(scene.fwd) > 0.3 ? clamp((s.get(scene.fwd) - 0.3) * 3) : 0}>repair</Txt>
      <Chip x={poses[2].x} y={ROW_Y + CH / 2 + 40} text="collision: pass ✓" color={PASS} size={26} opacity={clamp(s.get(scene.fixed))} scale={clamp(s.get(scene.fixed), 0, 1.15)} />
      <Txt x={poses[2].x} y={ROW_Y + CH / 2 + 96} size={28} weight={700} color={PASS} opacity={s.get(scene.fixed)}>fixed</Txt>

      {/* line 6: trays and lessons */}
      {(() => {
        const labelSize = lerp(28, 22, sq);
        const trayY = (k: number) => ROW_Y + (CH / 2) * k + 18;
        const t1 = { x: G.g1.x, w: CW * G.g1.k + 24, y: trayY(G.g1.k) };
        const t2 = { x: (G.g2a.x + G.g2b.x) / 2, w: G.g2b.x - G.g2a.x + CW * G.g2a.k + 24, y: trayY(G.g2a.k) };
        const t3 = { x: G.g3.x, w: lerp(200, 150, sq), y: trayY(G.g2a.k) };
        const tray = (t: { x: number; w: number; y: number }, op: number, color: string) =>
          op > 0.01 ? <path d={`M${t.x - t.w / 2},${t.y - 14} l12,22 h${t.w - 24} l12,-22`} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" opacity={op} /> : null;
        const m = smooth(g3);
        const from = { x: poses[1].x, y: poses[1].y };
        const mx = lerp(from.x, t3.x, m);
        const my = lerp(from.y, ROW_Y + bob, m) - Math.sin(Math.PI * m) * 110;
        return (
          <g>
            {tray(t1, clamp(g1 * 2), PASS)}
            {tray(t2, clamp(g2 * 2), AMBER)}
            {tray(t3, clamp(g3 * 2), FAIL)}
            {g3 > 0.01 && (
              <g transform={`translate(${mx},${my})`} opacity={clamp(g3 * 3)}>
                <circle r={lerp(20, 62 * lerp(1, 0.7, sq), m)} fill="#3b0f1c" stroke={FAIL} strokeWidth={5} />
                <rect x={-lerp(9, 26, m)} y={-5} width={lerp(18, 52, m)} height={10} rx={4} fill={FAIL} />
              </g>
            )}
            <Txt x={t1.x} y={t1.y + 46} size={labelSize} weight={700} color={PASS} opacity={s.get(scene.l1)}>generation target</Txt>
            <Txt x={t2.x} y={t2.y + 46} size={labelSize} weight={700} color={AMBER} opacity={s.get(scene.l2)}>repair pair</Txt>
            <Txt x={t3.x} y={t2.y + 46} size={labelSize} weight={700} color={FAIL} opacity={s.get(scene.l3)}>negative signal</Txt>
          </g>
        );
      })()}

      {/* line 7: the public package and what stays private */}
      {s.get(scene.box) > 0.01 && (() => {
        const b = s.get(scene.box);
        const cards = s.get(scene.cards);
        const names = ['metrics', 'manifests', 'provenance'];
        return (
          <g opacity={b}>
            <Txt x={910} y={176} size={30} weight={800}>public package</Txt>
            <rect x={790} y={196} width={240} height={226} rx={14} fill="#10241f" stroke={PASS} strokeWidth={4} />
            <path d="M790,236 h240" stroke={PASS} strokeWidth={2} opacity={0.5} />
            {names.map((n, i) => {
              const u = clamp(cards - i);
              if (u <= 0.01) return null;
              return (
                <g key={n} transform={`translate(910,${276 + i * 50}) scale(${lerp(0.6, 1, u)})`} opacity={u}>
                  <rect x={-100} y={-21} width={200} height={42} rx={8} fill="#18332b" stroke={PASS} strokeWidth={2} />
                  <text x={0} y={8} fontSize={24} fontWeight={700} fill={INK} textAnchor="middle">{n}</text>
                </g>
              );
            })}
          </g>
        );
      })()}
      {s.get(scene.priv) > 0.01 && (() => {
        const p = s.get(scene.priv);
        const lk = s.get(scene.lock);
        return (
          <g opacity={p}>
            <Txt x={1145} y={176} size={26} weight={700} color={DIM}>kept private</Txt>
            <rect x={1062} y={196} width={166} height={226} rx={14} fill="#161a24" stroke="#5b6478" strokeWidth={3} />
            {[['raw', 'prompts'], ['reviewer', 'traces']].map((n, i) => (
              <g key={i} transform={`translate(1145,${252 + i * 92})`}>
                <rect x={-70} y={-36} width={140} height={72} rx={8} fill="#222838" stroke="#5b6478" strokeWidth={2} />
                <text x={0} y={-6} fontSize={22} fontWeight={700} fill={DIM} textAnchor="middle">{n[0]}</text>
                <text x={0} y={22} fontSize={22} fontWeight={700} fill={DIM} textAnchor="middle">{n[1]}</text>
              </g>
            ))}
            {lk > 0.01 && (
              <g transform={`translate(1145,${420}) scale(${clamp(lk, 0, 1.15)})`}>
                <path d="M-14,-6 v-12 a14,14 0 0 1 28,0 v12" fill="none" stroke={INK} strokeWidth={5} />
                <rect x={-22} y={-6} width={44} height={34} rx={6} fill={INK} />
                <circle cx={0} cy={10} r={5} fill="#161a24" />
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
