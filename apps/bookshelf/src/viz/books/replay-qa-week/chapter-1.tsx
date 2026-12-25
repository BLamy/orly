// A Week With Replay QA, chapter 1: you paste one address, and an amber agent wanders a dark field
// of moments (an example app), lighting mint trails that each end in a movie.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AddressBar,
  Agent,
  CartIcon,
  Clock,
  DIM,
  Field,
  FieldDefs,
  FilmIcon,
  INK,
  MINT,
  Moon,
  N_DOTS,
  Ripple,
  TRAIL_A,
  TRAIL_B,
  TRAIL_C,
  TRAIL_D,
  TRAIL_E,
  TRAIL_F,
  TRAIL_G,
  Tape,
  TrailLine,
  Txt,
  YouCard,
  clamp,
  dotAt,
  hash,
  idx,
  lerp,
  lightTrail,
  project,
  smooth,
  trailPath,
  trailUV,
  Chip,
  DOT_UV,
} from './cast';
import type { FieldView } from './cast';

const voice = voiceTrack(recording);
const ID = 'replay-qa-week-1';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const BAR = { x: 300, y: 118, w: 620, h: 68 };
const CARD = { x: 60, y: 52 };
const BADGE = { x: 1030, y: 152 };
const TAG_DOTS = { page: idx(6, 5), button: idx(13, 9), form: idx(20, 4) };
const FORM_AT = 6; // the form dot on trail A
const CART_AT = 8; // the checkout dot on trail A
const NIGHT = [TRAIL_D, TRAIL_E, TRAIL_F];
const ENDED = [TRAIL_A, TRAIL_B, TRAIL_C, TRAIL_D, TRAIL_E, TRAIL_F, TRAIL_G];
/** the trail whose movie opens */
const TAPE_OPEN = { x: 700, y: 96 };
const FINAL_VIEW: FieldView = { cx: 640, cy: 408, k: 0.96, yaw: 0.13 };
/** the trail whose movie opens: the one ending nearest under the tape */
const OPEN_TRAIL = ENDED.reduce((best, tr) => {
  const d = (x: number[]) => {
    const e = dotAt(x[x.length - 1], FINAL_VIEW);
    return Math.hypot(e.x - (TAPE_OPEN.x + 150), (e.y - 240) * 0.5);
  };
  return d(tr) < d(best) ? tr : best;
}, TRAIL_B);

/** a dark corner with no trail in it, for its label: the dot furthest from any walked dot */
const DARK_DOT = (() => {
  const walked = ENDED.flat();
  let best = 0;
  let bestD = -1;
  for (let k = 0; k < N_DOTS; k++) {
    const { u, v } = DOT_UV[k];
    if (v > 10 || v < 3 || u < 2 || u > 12) continue; // keep it on the visible, quiet left part
    let d = Infinity;
    for (const w of walked) d = Math.min(d, Math.hypot(DOT_UV[w].u - u, DOT_UV[w].v - v));
    if (d > bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
})();

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 380, k: 1 }, cameraInterp);
  const camYou = tl.channel<CameraState>('camYou', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the address
  const bar = tl.channel('bar', 0);
  const typed = tl.channel('typed', 0);
  const enter = tl.channel('enter', 0);
  const one = tl.channel('one', 0);
  const notes = tl.channel('notes', 0);
  const notes2 = tl.channel('notes2', 0);
  tl.tween(bar, 1, { at: 0.15, dur: 0.7, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(0, 'one') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(typed, 1, { at: voice.on(0, 'paste'), dur: voice.after(0, 'address') - voice.on(0, 'paste'), ease: ease.linear });
  tl.tween(enter, 1, { at: voice.after(0, 'address'), dur: 0.7, ease: ease.linear });
  tl.tween(notes, 1, { at: voice.on(0, 'public') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notes2, 1, { at: voice.on(0, 'Then') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1: back to work; no scripts, no tests
  const morph = tl.channel('morph', 0);
  tl.tween(morph, 1, { at: voice.at(1), dur: 1.1, ease: ease.move });
  tl.tween(notes, 0, { at: voice.at(1), dur: 0.4, ease: ease.linear });
  tl.tween(notes2, 0, { at: voice.at(1), dur: 0.4, ease: ease.linear });
  tl.tween(one, 0, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.linear });
  const ghost1 = tl.channel('ghost1', 0);
  const ghost2 = tl.channel('ghost2', 0);
  const strike1 = tl.channel('strike1', 0);
  const strike2 = tl.channel('strike2', 0);
  tl.tween(ghost1, 1, { at: voice.on(1, 'No') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(strike1, 1, { at: voice.on(1, 'scripts'), dur: 0.5, ease: ease.draw });
  tl.tween(ghost2, 1, { at: voice.on(1, 'no#2') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(strike2, 1, { at: voice.on(1, 'tests'), dur: 0.5, ease: ease.draw });
  tl.tween(ghost1, 0, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.linear });
  tl.tween(ghost2, 0, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.linear });

  // line 2: the dark field; every dot is a moment
  const bright = tl.channel('bright', 0);
  const name = tl.channel('name', 0);
  const glint = tl.channel('glint', 0);
  tl.tween(cam, { x: 640, y: 372, k: 1.1 }, { at: voice.on(2, 'dark'), dur: 1.5, ease: ease.move });
  tl.tween(bright, 1, { at: voice.on(2, 'dark'), dur: 1.3, ease: ease.enter });
  tl.tween(name, 1, { at: voice.on(2, 'your') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(glint, 1, { at: voice.on(2, 'Every'), dur: 2.4, ease: ease.linear });
  const tagPage = tl.channel('tagPage', 0);
  const tagButton = tl.channel('tagButton', 0);
  const tagForm = tl.channel('tagForm', 0);
  tl.tween(tagPage, 1, { at: voice.on(2, 'page') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tagButton, 1, { at: voice.on(2, 'button') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tagForm, 1, { at: voice.on(2, 'form') - 0.1, dur: 0.5, ease: ease.pop });
  for (const ch of [tagPage, tagButton, tagForm]) tl.tween(ch, 0, { at: voice.end(2) + 0.15, dur: 0.5, ease: ease.linear });

  // line 3: the agent arrives in its browser and starts to wander
  const agentIn = tl.channel('agentIn', 0);
  const frame = tl.channel('frame', 0);
  const fbar = tl.channel('fbar', 0);
  const browserLabel = tl.channel('browserLabel', 0);
  const walkA = tl.channel('walkA', 0);
  tl.tween(cam, { x: 600, y: 372, k: 1.18 }, { at: voice.on(3, 'agent') - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(agentIn, 1, { at: voice.on(3, 'an') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(frame, 1, { at: voice.on(3, 'opens'), dur: 0.5, ease: ease.enter });
  tl.tween(fbar, 1, { at: voice.on(3, 'real'), dur: 0.6, ease: ease.enter });
  tl.tween(browserLabel, 1, { at: voice.on(3, 'real'), dur: 0.5, ease: ease.enter });
  tl.tween(browserLabel, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(walkA, 2, { at: voice.on(3, 'starts'), dur: 2.4, ease: ease.linear });

  // line 4: clicks, forms, checkout
  const clicks = tl.channel('clicks', 0);
  const forms = tl.channel('forms', 0);
  const cart = tl.channel('cart', 0);
  const press = tl.channel('press', 0);
  tl.tween(walkA, 3, { at: voice.at(4) + 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(walkA, 5, { at: voice.on(4, 'clicks'), dur: 0.75, ease: ease.linear });
  tl.tween(clicks, 1, { at: voice.on(4, 'clicks'), dur: 0.4, ease: ease.enter });
  tl.tween(walkA, FORM_AT, { at: voice.on(4, 'fills') - 0.1, dur: 0.45, ease: ease.linear });
  tl.tween(forms, 1, { at: voice.on(4, 'fills') + 0.25, dur: 0.9, ease: ease.linear });
  tl.tween(cart, 1, { at: voice.on(4, 'tries'), dur: 0.5, ease: ease.pop });
  tl.tween(walkA, CART_AT, { at: voice.on(4, 'tries'), dur: 0.7, ease: ease.linear });
  tl.tween(press, 1, { at: voice.on(4, 'out'), dur: 0.8, ease: ease.linear });
  const testCopy = tl.channel('testCopy', 0);
  const submit = tl.channel('submit', 0);
  tl.tween(clicks, 0, { at: voice.on(4, 'Aim') - 0.1, dur: 0.4, ease: ease.linear });
  tl.tween(testCopy, 1, { at: voice.on(4, 'Aim') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(submit, 1, { at: voice.on(4, 'submits'), dur: 0.8, ease: ease.linear });
  tl.tween(testCopy, 0, { at: voice.end(4) + 0.1, dur: 0.6, ease: ease.move });
  for (const ch of [forms, cart]) tl.tween(ch, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.linear });

  // line 5: every path it walks lights up a trail
  const litA = tl.channel('litA', -1);
  const litB = tl.channel('litB', -1);
  const litC = tl.channel('litC', -1);
  const trailLabel = tl.channel('trailLabel', 0);
  tl.tween(cam, { x: 640, y: 380, k: 1.08 }, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(litA, CART_AT, { at: voice.on(5, 'Every'), dur: 1.5, ease: ease.draw });
  tl.tween(trailLabel, 1, { at: voice.on(5, 'lights'), dur: 0.5, ease: ease.enter });
  const lastA = TRAIL_A.length - 1;
  tl.tween(walkA, lastA, { at: voice.on(5, 'lights'), dur: 2.2, ease: ease.linear });
  tl.tween(litA, lastA, { at: voice.on(5, 'lights'), dur: 2.2, ease: ease.linear });
  tl.tween(litB, TRAIL_B.length - 1, { at: voice.on(5, 'trail'), dur: 1.3, ease: ease.draw });
  tl.tween(litC, TRAIL_C.length - 1, { at: voice.on(5, 'across'), dur: 1.3, ease: ease.draw });
  tl.tween(trailLabel, 0, { at: voice.end(5) + 0.4, dur: 0.5, ease: ease.linear });

  // line 6: you, still at work; afternoon
  const youLabel = tl.channel('youLabel', 0);
  const hour = tl.channel('hour', 9.5);
  const clock = tl.channel('clock', 0);
  const noon = tl.channel('noon', 0);
  tl.tween(cam, { x: 440, y: 250, k: 1.45 }, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(camYou, { x: 440, y: 250, k: 1.45 }, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(youLabel, 1, { at: voice.at(6) + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(clock, 1, { at: voice.at(6) + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(hour, 14.5, { at: voice.on(6, 'Your') , dur: 1.6, ease: ease.move });
  tl.tween(noon, 1, { at: voice.on(6, 'afternoon'), dur: 0.5, ease: ease.enter });

  // line 7: you leave; a run may still be going
  const leave = tl.channel('leave', 0);
  const walkG = tl.channel('walkG', 0);
  const next = tl.channel('next', 0);
  tl.tween(cam, { x: 640, y: 380, k: 1.02 }, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(camYou, CAMERA_HOME, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(youLabel, 0, { at: voice.at(7), dur: 0.4, ease: ease.linear });
  tl.tween(noon, 0, { at: voice.at(7), dur: 0.4, ease: ease.linear });
  tl.tween(leave, 1, { at: voice.on(7, 'leave') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(walkG, 4, { at: voice.on(7, 'still') - 0.1, dur: 4.6, ease: ease.linear });
  tl.tween(next, 1, { at: voice.on(7, "doesn't") - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(next, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.linear });

  // line 8: overnight, the scheduled runs; every walked path has a movie
  const night = tl.channel('night', 0);
  const sched = tl.channel('sched', 0);
  const nightP = tl.channel('nightP', 0);
  const icons = tl.channel('icons', 0);
  const open = tl.channel('open', 0);
  const play = tl.channel('play', 0);
  const movieLabel = tl.channel('movieLabel', 0);
  const darkLabel = tl.channel('darkLabel', 0);
  tl.tween(night, 1, { at: voice.at(8), dur: 1.6, ease: ease.move });
  tl.tween(name, 0, { at: voice.at(8), dur: 0.6, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 372, k: 1 }, { at: voice.at(8), dur: 1.6, ease: ease.move });
  tl.tween(sched, 1, { at: voice.on(8, 'scheduled'), dur: 0.5, ease: ease.pop });
  tl.tween(nightP, 1, { at: voice.on(8, 'keep'), dur: 2.6, ease: ease.linear });
  tl.tween(walkG, TRAIL_G.length - 1, { at: voice.on(8, 'keep'), dur: D - voice.on(8, 'keep') - 1, ease: ease.linear });
  tl.tween(icons, 1, { at: voice.on(8, 'every'), dur: 1.2, ease: ease.linear });
  tl.tween(open, 1, { at: voice.on(8, 'movie') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(movieLabel, 1, { at: voice.on(8, 'movie') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(play, 1, { at: voice.on(8, 'movie') + 0.3, dur: D - voice.on(8, 'movie') - 0.3, ease: ease.linear });
  tl.tween(darkLabel, 1, { at: voice.after(8, 'open') + 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl,
    cam,
    camYou,
    life,
    bar,
    typed,
    enter,
    one,
    notes,
    notes2,
    testCopy,
    submit,
    morph,
    ghost1,
    ghost2,
    strike1,
    strike2,
    bright,
    name,
    glint,
    tagPage,
    tagButton,
    tagForm,
    agentIn,
    frame,
    fbar,
    browserLabel,
    walkA,
    clicks,
    forms,
    cart,
    press,
    litA,
    litB,
    litC,
    trailLabel,
    youLabel,
    hour,
    clock,
    noon,
    leave,
    walkG,
    next,
    night,
    sched,
    nightP,
    icons,
    open,
    play,
    movieLabel,
    darkLabel,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function StruckWord({ x, y, text, a, strike }: { x: number; y: number; text: string; a: number; strike: number }) {
  if (a <= 0.01) return null;
  const w = text.length * 44 * 0.54;
  return (
    <g opacity={a}>
      <Txt x={x} y={y} size={46} color={DIM} weight={700}>
        {text}
      </Txt>
      {strike > 0 && (
        <line x1={x - w / 2 - 10} y1={y - 14} x2={x - w / 2 - 10 + (w + 20) * strike} y2={y - 18} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      )}
    </g>
  );
}

/** A tag beside a dot: a ring on the dot, an icon and a word. */
function DotTag({ x, y, a, label, kind }: { x: number; y: number; a: number; label: string; kind: 'page' | 'button' | 'form' }) {
  if (a <= 0.01) return null;
  const s = 0.6 + 0.4 * a;
  return (
    <g opacity={clamp(a * 1.4)}>
      <circle cx={x} cy={y} r={14 * s} fill="none" stroke={INK} strokeWidth={3} />
      <line x1={x + 12} y1={y - 12} x2={x + 32} y2={y - 36} stroke={INK} strokeWidth={2} opacity={0.7} />
      <g transform={`translate(${x + 54},${y - 54}) scale(${s})`}>
        <rect x={-20} y={-20} width={40} height={40} rx={8} fill="#141b2b" stroke={INK} strokeWidth={2} />
        {kind === 'page' && (
          <g fill="#94a3b8">
            <rect x={-12} y={-12} width={24} height={5} rx={2} />
            <rect x={-12} y={-3} width={18} height={4} rx={2} />
            <rect x={-12} y={5} width={22} height={4} rx={2} />
          </g>
        )}
        {kind === 'button' && <rect x={-14} y={-7} width={28} height={14} rx={7} fill={MINT} />}
        {kind === 'form' && (
          <g fill="none" stroke="#94a3b8" strokeWidth={2}>
            <rect x={-13} y={-11} width={26} height={8} rx={2} />
            <rect x={-13} y={3} width={26} height={8} rx={2} />
          </g>
        )}
      </g>
      <Txt x={x + 84} y={y - 44} size={30} anchor="start">
        {label}
      </Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const D = voice.duration;
  const view: FieldView = { cx: 640, cy: 408, k: 0.96, yaw: lerp(-0.13, 0.13, t / D) };

  // the field's light
  const lit = new Float32Array(N_DOTS);
  lightTrail(lit, TRAIL_A, s.get(scene.litA));
  lightTrail(lit, TRAIL_B, s.get(scene.litB));
  lightTrail(lit, TRAIL_C, s.get(scene.litC));
  const walkG = s.get(scene.walkG);
  lightTrail(lit, TRAIL_G, walkG > 0 ? walkG : -1);
  const nightP = s.get(scene.nightP);
  const nightTrailP = NIGHT.map((tr, i) => clamp(nightP * 1.6 - i * 0.3) * (tr.length - 1));
  NIGHT.forEach((tr, i) => lightTrail(lit, tr, nightTrailP[i] > 0 ? nightTrailP[i] : -1));

  const gl = s.get(scene.glint);
  let glint: Float32Array | undefined;
  if (gl > 0 && gl < 1) {
    glint = new Float32Array(N_DOTS);
    for (let k = 0; k < N_DOTS; k++) {
      const front = gl * 1.5 - 0.25;
      const pos = DOT_UV[k].u / 25 + (hash(k, 9) - 0.5) * 0.2;
      const d = (front - pos) / 0.12;
      glint[k] = d > 0 && d < 1 ? Math.sin(d * Math.PI) : 0;
    }
  }

  // the agent: on trail A, then on G
  const walkA = s.get(scene.walkA);
  const hop = (w: number) => Math.floor(w) + smooth(w % 1);
  const onG = walkG > 0;
  const auv = onG ? trailUV(TRAIL_G, hop(walkG)) : trailUV(TRAIL_A, hop(walkA));
  const ap = project(auv.u, auv.v, view);
  const agentIn = s.get(scene.agentIn);
  const ax = lerp(-80, ap.x, agentIn);
  const ay = lerp(ap.y - 160, ap.y, smooth(agentIn));
  const wcur = onG ? walkG : walkA;
  const rippleDot = dotAt((onG ? TRAIL_G : TRAIL_A)[Math.floor(wcur)], view);
  const clicks = s.get(scene.clicks);

  // morph: the address bar into the 'you' card
  const morph = s.get(scene.morph);
  const leave = s.get(scene.leave);
  const barA = s.get(scene.bar) * (1 - clamp(morph * 1.6));
  const bx = lerp(BAR.x, CARD.x, smooth(morph));
  const by = lerp(BAR.y, CARD.y, smooth(morph));
  const bw = lerp(BAR.w, 220, smooth(morph));
  const one = s.get(scene.one);

  const pageDot = dotAt(TAG_DOTS.page, view);
  const buttonDot = dotAt(TAG_DOTS.button, view);
  const formDot = dotAt(TAG_DOTS.form, view);
  const fdot = dotAt(TRAIL_A[FORM_AT], view);
  const cdot = dotAt(TRAIL_A[CART_AT], view);
  const corner = dotAt(idx(0, 0), view);
  const night = s.get(scene.night);
  const icons = s.get(scene.icons);
  const open = s.get(scene.open);
  const openEnd = dotAt(OPEN_TRAIL[OPEN_TRAIL.length - 1], view);
  const dark = dotAt(DARK_DOT, view);
  const trailStart = dotAt(TRAIL_A[0], view);
  const testCopy = s.get(scene.testCopy);

  return (
    <g>
      <FieldDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-night`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#02040c" stopOpacity="0.85" />
          <stop offset="0.7" stopColor="#02040c" stopOpacity="0.25" />
          <stop offset="1" stopColor="#02040c" stopOpacity="0" />
        </linearGradient>
      </defs>
      {night > 0.01 && <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-night)`} opacity={night} />}
      <Camera {...s.get(scene.cam)}>
        <ellipse cx={640} cy={420} rx={560} ry={200} fill={`url(#${ID}-floor)`} opacity={0.5} />
        <Field id={ID} view={view} bright={s.get(scene.bright)} lit={lit} glint={glint} />
        <TrailLine d={trailPath(TRAIL_A, s.get(scene.litA), view)} />
        <TrailLine d={trailPath(TRAIL_B, s.get(scene.litB), view)} />
        <TrailLine d={trailPath(TRAIL_C, s.get(scene.litC), view)} />
        <TrailLine d={trailPath(TRAIL_G, walkG, view)} />
        {NIGHT.map((tr, i) => (
          <TrailLine key={i} d={trailPath(tr, nightTrailP[i], view)} />
        ))}

        {/* the hero's name */}
        <Txt x={corner.x - 6} y={corner.y - 30} size={30} anchor="start" opacity={s.get(scene.name)}>
          your app
        </Txt>
        <Txt x={corner.x + 140} y={corner.y - 30} size={22} anchor="start" color={DIM} weight={500} opacity={s.get(scene.name)}>
          an example
        </Txt>

        {/* line 2's tags */}
        <DotTag x={pageDot.x} y={pageDot.y} a={s.get(scene.tagPage)} label="a page" kind="page" />
        <DotTag x={buttonDot.x} y={buttonDot.y} a={s.get(scene.tagButton)} label="a button" kind="button" />
        <DotTag x={formDot.x} y={formDot.y} a={s.get(scene.tagForm)} label="a form" kind="form" />

        {/* line 4: form bars and the cart */}
        {s.get(scene.forms) > 0.01 && (
          <g opacity={clamp(s.get(scene.forms) * 4)}>
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <rect x={fdot.x - 150} y={fdot.y - 30 + i * 20} width={92} height={12} rx={4} fill="#141b2b" stroke="#64748b" strokeWidth={1.5} />
                <rect x={fdot.x - 148} y={fdot.y - 28 + i * 20} width={88 * clamp(s.get(scene.forms) * 3 - i)} height={8} rx={3} fill={AMBER} opacity={0.8} />
              </g>
            ))}
            <Txt x={fdot.x - 104} y={fdot.y - 46} size={26} color={AMBER}>
              fills in forms
            </Txt>
          </g>
        )}
        {s.get(scene.cart) > 0.01 && (
          <g opacity={clamp(s.get(scene.cart) * 1.5)}>
            <line x1={cdot.x + 14} y1={cdot.y + 14} x2={cdot.x + 50} y2={cdot.y + 50} stroke={INK} strokeWidth={2} opacity={0.7} />
            <circle cx={cdot.x + 70} cy={cdot.y + 70} r={26} fill="#141b2b" stroke={INK} strokeWidth={2} />
            <CartIcon x={cdot.x + 70} y={cdot.y + 68} s={0.9} />
            <Txt x={cdot.x + 106} y={cdot.y + 80} size={28} anchor="start">
              checks out
            </Txt>
          </g>
        )}
        {clicks > 0.01 && (
          <Txt x={dotAt(TRAIL_A[3], view).x} y={dotAt(TRAIL_A[3], view).y + 52} size={28} color={AMBER} opacity={clicks}>
            clicks
          </Txt>
        )}
        <Ripple x={rippleDot.x} y={rippleDot.y} u={wcur % 1} r={clicks > 0.5 ? 56 : 34} />
        <Ripple x={cdot.x} y={cdot.y} u={s.get(scene.press)} r={70} color={INK} />
        <Ripple x={cdot.x} y={cdot.y} u={s.get(scene.submit)} r={70} color={AMBER} />
        <Ripple x={fdot.x} y={fdot.y} u={s.get(scene.submit)} r={56} color={AMBER} />

        {/* line 5's label */}
        {s.get(scene.trailLabel) > 0.01 && (
          <g opacity={s.get(scene.trailLabel)}>
            <rect x={trailStart.x - 132} y={trailStart.y + 34} width={384} height={46} rx={23} fill="#0d1220" fillOpacity={0.92} stroke={MINT} strokeOpacity={0.5} strokeWidth={2} />
            <Txt x={trailStart.x + 60} y={trailStart.y + 67} size={28} color={MINT}>
              a trail = a path it walked
            </Txt>
          </g>
        )}

        {/* the agent */}
        <Agent
          id={ID}
          x={ax}
          y={ay}
          opacity={clamp(agentIn * 3)}
          frame={s.get(scene.frame)}
          bar={s.get(scene.fbar)}
          pulse={t * 0.7}
          label={1}
        />
        <Txt x={ax + 70} y={ay + 12} size={26} color={AMBER} anchor="start" opacity={s.get(scene.browserLabel)}>
          a real browser
        </Txt>

        {/* line 8: movies at the end of every walked trail */}
        {ENDED.map((tr, i) => {
          const u = clamp(icons * (ENDED.length + 2) - i);
          if (u <= 0) return null;
          const e = dotAt(tr[tr.length - 1], view);
          return <FilmIcon key={i} x={e.x} y={e.y - 28} s={1.1 + 0.35 * Math.sin(u * Math.PI)} opacity={clamp(u * 2)} />;
        })}
        {open > 0.01 && (
          <g>
            <path
              d={`M${openEnd.x} ${openEnd.y - 40} C${openEnd.x} ${openEnd.y - 90}, ${TAPE_OPEN.x + 150} ${TAPE_OPEN.y + 140}, ${TAPE_OPEN.x + 150} ${TAPE_OPEN.y + 100}`}
              fill="none"
              stroke={MINT}
              strokeWidth={2.5}
              pathLength={1}
              strokeDasharray={`${open} 1`}
              opacity={0.8}
            />
            <Tape
              id={`${ID}-open`}
              x={TAPE_OPEN.x}
              y={TAPE_OPEN.y}
              w={300}
              h={70}
              n={6}
              reveal={open}
              playhead={0.08 + 0.84 * s.get(scene.play)}
              playOpacity={clamp(open * 2 - 1)}
            />
          </g>
        )}
        <Txt x={TAPE_OPEN.x - 24} y={TAPE_OPEN.y + 46} size={28} color={MINT} anchor="end" opacity={s.get(scene.movieLabel)}>
          every walked path has a movie
        </Txt>
        {s.get(scene.darkLabel) > 0.01 && (
          <g opacity={s.get(scene.darkLabel)}>
            <circle cx={dark.x} cy={dark.y} r={46} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" />
            <Txt x={dark.x} y={dark.y - 62} size={26} color={INK} weight={600}>
              dark dots: not walked yet
            </Txt>
          </g>
        )}

      </Camera>
      <Camera {...s.get(scene.camYou)}>
        {/* the you card, and the clock */}
        <YouCard
          x={CARD.x}
          y={CARD.y}
          t={t}
          opacity={clamp(morph * 1.5 - 0.5) * (1 - leave)}
          scale={lerp(1.2, 1, smooth(morph))}
        />
        <g opacity={s.get(scene.youLabel)}>
          <Txt x={CARD.x + 110} y={CARD.y + 140} size={24} color={INK}>
            still at your work
          </Txt>
        </g>
        <Clock x={CARD.x + 300} y={CARD.y + 56} r={42} h={s.get(scene.hour)} opacity={s.get(scene.clock) * (1 - leave)} />
        <Txt x={CARD.x + 300} y={CARD.y + 130} size={24} color={INK} opacity={s.get(scene.noon)}>
          afternoon
        </Txt>
      </Camera>
      {/* things that sit on the stage, not on the field */}
      <Camera {...CAMERA_HOME}>
        <AddressBar x={bx} y={by} w={bw} h={BAR.h} text="shop.example.com" typed={s.get(scene.typed)} enter={s.get(scene.enter)} opacity={barA} />
        <Txt x={BAR.x + BAR.w / 2} y={BAR.y + BAR.h + 46} size={24} color={DIM} weight={500} opacity={s.get(scene.notes) * barA}>
          an example address
        </Txt>
        <Txt x={BAR.x + BAR.w / 2 - 12} y={BAR.y + BAR.h + 84} size={26} color={INK} weight={500} anchor="end" opacity={s.get(scene.notes) * barA}>
          a public address,
        </Txt>
        <Txt x={BAR.x + BAR.w / 2 - 4} y={BAR.y + BAR.h + 84} size={26} color={INK} weight={500} anchor="start" opacity={s.get(scene.notes2) * barA}>
          then a few setup questions
        </Txt>
        {one > 0.01 && (
          <g transform={`translate(${BADGE.x},${BADGE.y}) scale(${one})`} opacity={clamp(one * 2)}>
            <circle r={58} fill={MINT} opacity={0.15} />
            <circle r={46} fill={MINT} />
            <text y={30} fontSize={84} fontWeight={800} fontFamily="inherit" textAnchor="middle" fill="#0b1020">
              1
            </text>
            <Txt x={0} y={92} size={30} color={MINT} weight={700}>
              action
            </Txt>
          </g>
        )}
        <StruckWord x={430} y={330} text="scripts" a={s.get(scene.ghost1)} strike={s.get(scene.strike1)} />
        <StruckWord x={860} y={400} text="a test suite" a={s.get(scene.ghost2)} strike={s.get(scene.strike2)} />
        <Chip x={60} y={84} anchor="start" text="scheduled: daily or weekly" color={INK} size={28} opacity={clamp(s.get(scene.sched) * 2)} scale={0.8 + 0.2 * s.get(scene.sched)} />
        <Moon x={1150} y={lerp(170, 100, night)} r={30} opacity={night} />
        <Txt x={1220} y={110 + 10 * (1 - smooth(testCopy))} size={30} color={MINT} anchor="end" opacity={testCopy}>
          aim it at a test copy of your app
        </Txt>
        <Txt x={1220} y={110} size={28} color={AMBER} anchor="end" opacity={s.get(scene.next)}>
          a run may still be going
        </Txt>
        <Txt x={1220} y={150} size={28} color={INK} anchor="end" opacity={s.get(scene.next)}>
          next run: a push, or a schedule
        </Txt>
      </Camera>
    </g>
  );
}

export const vizScene = () => scene;
