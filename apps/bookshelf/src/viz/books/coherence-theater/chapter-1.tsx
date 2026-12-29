// Coherence Theater, chapter 1: a tidy stage of reports above, three correction pipes below, priced out one by one.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Backdrop,
  Channel,
  DIM,
  GREEN,
  Label,
  RED,
  RED_DEEP,
  ReportCard,
  SOFT,
  Seat,
  Stamp,
  WHITE,
  bump,
  clamp01,
  lerp,
  mix,
  serif,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'coherence-theater-1';

// ── geometry ───────────────────────────────────────────────────────────────
const P = { x1: 90, x2: 1190, y1: 56, y2: 540 }; // the machine panel
const BAND = { x1: 106, x2: 1174, y1: 72, y2: 222 }; // the visible layer, the stage
const CARD_Y = 152;
const FLOOR = 230;
const PIPE_Y = [292, 364, 436];
const PIPE_X1 = 176;
const PIPE_X2 = 1046;
const RISER_X = 1092;
const MID = 640;
const SPACING = 120;
const N_CARDS = 10;
const PIPE_NAMES = ['challenge a frame', 'escalate a contradiction', 'check against the source'];
const PIPE_GLOSS = ['(question the setup)', '', ''];
const TAGS = ['costs status', 'slows the team', 'looks inefficient'];
const TAG_X = [800, 880, 960];

// the stream speeds up smoothly when the voice says "smoother"
const T_SMOOTH = voice.on(4, 'smoother');
const RAMP = 1.6;
function flowAt(t: number): number {
  const base = 64 * t;
  if (t <= T_SMOOTH) return base;
  const u = Math.min(t - T_SMOOTH, RAMP);
  const extra = (36 * u * u) / (2 * RAMP) + 36 * Math.max(0, t - T_SMOOTH - RAMP);
  return base + extra;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the title page
  const page = tl.channel('page', 0);
  const hl1 = tl.channel('hl1', 0);
  const bell = tl.channel('bell', 0);
  const gloss = tl.channel('gloss', 0);
  const hl2 = tl.channel('hl2', 0);
  const pageOut = tl.channel('pageOut', 0);
  tl.tween(page, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const abs = tl.channel('abs', 0);
  tl.tween(abs, 1, { at: voice.on(0, 'regimes') - 0.15, dur: 0.8, ease: ease.move });
  const s1Out = tl.channel('s1Out', 0);
  const r2 = tl.channel('r2', 0);
  const r3 = tl.channel('r3', 0);
  tl.tween(r2, 1, { at: voice.on(0, 'always') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(r3, 1, { at: voice.on(0, 'visibly') - 0.15, dur: 0.4, ease: ease.enter });
  const s2 = tl.channel('s2', 0);
  tl.tween(s1Out, 1, { at: voice.on(0, 'Some') - 0.45, dur: 0.4, ease: ease.move });
  tl.tween(s2, 1, { at: voice.on(0, 'Some') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 1, { at: voice.on(0, 'epistemic') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.on(0, 'Some') - 0.45, dur: 0.4, ease: ease.move });
  tl.tween(hl1, 1, { at: voice.on(0, 'do not always'), dur: 2.6, ease: ease.linear });
  tl.tween(bell, 1, { at: voice.on(0, 'announce'), dur: 0.6, ease: ease.enter });
  tl.tween(bell, 0, { at: voice.on(0, 'Some') - 0.45, dur: 0.4, ease: ease.move });
  tl.tween(hl2, 1, { at: voice.on(0, 'still look') , dur: 0.8, ease: ease.draw });
  tl.tween(pageOut, 1, { at: voice.at(1) + 0.05, dur: 1.0, ease: ease.move });

  // line 1: the machine and its tidy stream
  const panel = tl.channel('panel', 0);
  tl.tween(panel, 1, { at: voice.at(1) + 0.15, dur: 1.2, ease: ease.move });
  const st1 = tl.channel('st1', 0);
  const st2 = tl.channel('st2', 0);
  const st3 = tl.channel('st3', 0);
  tl.tween(st1, 1, { at: voice.on(1, 'on time') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(st2, 1, { at: voice.on(1, 'clean') - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(st3, 1, { at: voice.on(1, 'legible') - 0.5, dur: 0.6, ease: ease.enter });
  const calm = tl.channel('calm', 0);
  tl.tween(calm, 1, { at: voice.on(1, 'nothing visible') , dur: 1.0, ease: ease.enter });
  // stations leave once every card is tidy
  const stOut = tl.channel('stOut', 0);
  tl.tween(stOut, 1, { at: voice.end(1) + 0.4, dur: 0.6, ease: ease.move });

  // line 2: the correction layer
  const under = tl.channel('under', 0);
  tl.tween(under, 1, { at: voice.on(2, 'lives underneath'), dur: 1.0, ease: ease.enter });
  const pipe = [0, 1, 2].map((i) => tl.channel(`pipe${i}`, 0));
  tl.tween(pipe[0], 1, { at: voice.on(2, 'challenge') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(pipe[1], 1, { at: voice.on(2, 'escalate') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(pipe[2], 1, { at: voice.on(2, 'check') - 0.1, dur: 0.9, ease: ease.draw });
  const cond = tl.channel('cond', 0);
  tl.tween(cond, 1, { at: voice.on(2, 'conditions') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cond, 0, { at: voice.at(3) + 1.4, dur: 0.5, ease: ease.move });

  // line 3: price tags, and the pipes die one by one
  const alive = [0, 1, 2].map((i) => tl.channel(`alive${i}`, 1));
  const tag = [0, 1, 2].map((i) => tl.channel(`tag${i}`, 0));
  const tagWords = ['costs', 'slows', 'inefficient'];
  tagWords.forEach((w, i) => {
    const at = voice.on(3, w) - 0.1;
    tl.tween(tag[i], 1, { at, dur: 0.6, ease: ease.pop });
    tl.tween(alive[i], 0, { at: at + 0.7, dur: 1.1, ease: ease.move });
  });
  const banned = tl.channel('banned', 0);
  tl.tween(banned, 1, { at: voice.on(3, 'not banned'), dur: 0.5, ease: ease.enter });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(3, 'priced out') - 0.05, dur: 0.5, ease: ease.enter });
  const l3Out = tl.channel('l3Out', 0);
  tl.tween(l3Out, 1, { at: voice.end(3) + 1.8, dur: 0.6, ease: ease.move });

  // line 4: the stream never stuttered
  const trace = tl.channel('trace', 0);
  tl.tween(trace, 1, { at: voice.on(4, 'never stuttered') - 0.1, dur: 1.2, ease: ease.draw });
  const smoothTag = tl.channel('smoothTag', 0);
  tl.tween(smoothTag, 1, { at: T_SMOOTH - 0.1, dur: 0.6, ease: ease.enter });
  const orderly = tl.channel('orderly', 0);
  tl.tween(orderly, 1, { at: voice.on(4, 'orderly') - 0.1, dur: 0.6, ease: ease.enter });
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(l4Out, 1, { at: voice.end(4) + 0.9, dur: 0.6, ease: ease.move });

  // line 5: two names
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(5, 'two layers'), dur: 1.1, ease: ease.move });
  const nRegime = tl.channel('nRegime', 0);
  tl.tween(nRegime, 1, { at: voice.on(5, 'regime') - 0.1, dur: 0.6, ease: ease.enter });
  const nAei = tl.channel('nAei', 0);
  tl.tween(nAei, 1, { at: voice.on(5, 'adversarial') - 0.1, dur: 0.6, ease: ease.enter });
  const produce = tl.channel('produce', 0);
  tl.tween(produce, 1, { at: voice.on(5, 'keeps producing') - 0.1, dur: 1.0, ease: ease.draw });
  const nPolished = tl.channel('nPolished', 0);
  tl.tween(nPolished, 1, { at: voice.on(5, 'polished') - 0.1, dur: 0.6, ease: ease.enter });
  const nTheater = tl.channel('nTheater', 0);
  tl.tween(nTheater, 1, { at: voice.on(5, 'coherence theater') - 0.1, dur: 0.6, ease: ease.enter });
  const nDisease = tl.channel('nDisease', 0);
  tl.tween(nDisease, 1, { at: voice.on(5, 'disease') - 0.1, dur: 0.5, ease: ease.enter });
  const nPerf = tl.channel('nPerf', 0);
  tl.tween(nPerf, 1, { at: voice.on(5, 'performance') - 0.1, dur: 0.5, ease: ease.enter });
  const l5Out = tl.channel('l5Out', 0);
  tl.tween(l5Out, 1, { at: voice.end(5) + 1.6, dur: 0.6, ease: ease.move });
  tl.tween(shrink, 0, { at: voice.end(5) + 1.9, dur: 1.1, ease: ease.move });

  // line 6: two kinds of order
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(6, 'order') - 0.1, dur: 1.0, ease: ease.move });
  const revive = tl.channel('revive', 0);
  tl.tween(revive, 1, { at: voice.on(6, 'challenge') - 0.1, dur: 1.0, ease: ease.move });
  const nA = tl.channel('nA', 0);
  tl.tween(nA, 1, { at: voice.on(6, 'challenge') - 0.1, dur: 0.6, ease: ease.enter });
  const nB = tl.channel('nB', 0);
  tl.tween(nB, 1, { at: voice.on(6, 'fluency') - 0.1, dur: 0.6, ease: ease.enter });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(6, 'audience') - 0.15, dur: 1.1, ease: ease.move });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(6, 'seats') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7: the question, and a tether that frays
  const t7 = voice.after(6, 'seats') + 2.0;
  tl.tween(same, 0, { at: t7 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(wall, 0, { at: t7, dur: 1.0, ease: ease.move });
  tl.tween(nA, 0, { at: t7 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(nB, 0, { at: t7 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(split, 0, { at: t7 + 0.4, dur: 1.0, ease: ease.move });
  tl.tween(revive, 0, { at: t7 + 0.4, dur: 1.0, ease: ease.move });
  const qNot = tl.channel('qNot', 0);
  tl.tween(qNot, 1, { at: voice.on(7, 'Not') - 0.1, dur: 0.5, ease: ease.enter });
  const strike = tl.channel('strike', 0);
  tl.tween(strike, 1, { at: voice.on(7, 'coherent'), dur: 0.6, ease: ease.draw });
  const tether = tl.channel('tether', 0);
  tl.tween(tether, 1, { at: voice.on(7, 'But') - 0.1, dur: 0.8, ease: ease.draw });
  const qBut = tl.channel('qBut', 0);
  tl.tween(qBut, 1, { at: voice.on(7, 'But') - 0.1, dur: 0.5, ease: ease.enter });
  const glowT = tl.channel('glowT', 0);
  tl.tween(glowT, 1, { at: voice.on(7, 'attached') - 0.1, dur: 0.6, ease: ease.enter });
  const fray = tl.channel('fray', 0);
  tl.tween(fray, 1, { at: voice.on(7, 'detachment') - 0.05, dur: 0.9, ease: ease.move });
  const ripple = tl.channel('ripple', 0);
  tl.tween(ripple, 1, { at: voice.on(7, 'spread') - 0.1, dur: 1.6, ease: ease.linear });
  const dots = tl.channel('dots', 0);
  tl.tween(dots, 1, { at: voice.on(7, 'next four') - 0.1, dur: 1.0, ease: ease.linear });

  return {
    tl, cam, clock, page, abs, s1Out, r2, r3, s2, hl1, bell, gloss, hl2, pageOut, panel, st1, st2, st3, calm, stOut, under, pipe, cond, alive,
    tag, banned, stamp, l3Out, trace, smoothTag, orderly, l4Out, shrink, nRegime, nAei, produce, nTheater, nDisease,
    nPerf, nPolished, l5Out, split, revive, nA, nB, wall, same, qNot, strike, tether, qBut, glowT, fray, ripple, dots,
  };
}
const scene = buildScene();

// ── the title page ─────────────────────────────────────────────────────────
const PG = { x: 360, y: 64, w: 560, h: 456 };
const ABS1 = ['Regimes of epistemic failure do not', 'always announce themselves by becoming', 'visibly incoherent.'];
const ABS2 = ['Some become most dangerous when', 'they continue to look orderly while', 'losing the ability to correct themselves.'];
const ABS_Y = [330, 368, 406];
const serifW = (l: string) => l.length * 11.4;

function TitlePage({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const a = g(scene.page);
  const out = g(scene.pageOut);
  if (a <= 0.001 || out >= 0.999) return null;
  const t = g(scene.clock);
  const k = lerp(1, 0.25, out);
  const cx = PG.x + PG.w / 2;
  const cy = PG.y + PG.h / 2;
  const tx = lerp(0, 140 - cx, out);
  const ty = lerp(0, 110 - cy, out);
  const tilt = Math.sin(t * 0.35) * 0.6;
  const hl1 = g(scene.hl1);
  const hl2 = g(scene.hl2);
  const ab = smooth(g(scene.abs));
  const s1 = 1 - smooth(g(scene.s1Out));
  const s2 = g(scene.s2);
  const L = PG.x + 34;
  const titleK = lerp(1, 0.64, ab);
  return (
    <g>
      <g
        transform={`translate(${cx + tx},${cy + ty + lerp(14, 0, smooth(a))}) scale(${k}) rotate(${tilt}) translate(${-cx},${-cy})`}
        opacity={a * (1 - smooth(out))}
      >
        <rect x={PG.x + 8} y={PG.y + 12} width={PG.w} height={PG.h} rx={6} fill="#000" opacity={0.45} />
        <rect x={PG.x} y={PG.y} width={PG.w} height={PG.h} rx={6} fill="#f3efe6" />
        <rect x={PG.x} y={PG.y} width={PG.w} height={PG.h} rx={6} fill={`url(#${ID}-paper)`} />
        <g transform={`translate(${cx},${PG.y + 40}) scale(${titleK}) translate(${-cx},${-(PG.y + 40)})`}>
          {['Now Playing in', 'Coherence Theaters', 'Near You'].map((l, i) => (
            <text key={l} x={cx} y={PG.y + 90 + i * 44} textAnchor="middle" fontFamily={serif} fontWeight={700} fontSize={38} fill="#1a1a1a">
              {l}
            </text>
          ))}
        </g>
        <g opacity={1 - ab}>
          {['AEI Propagation Vectors in', 'Socio-Technical Systems'].map((l, i) => (
            <text key={l} x={cx} y={PG.y + 250 + i * 32} textAnchor="middle" fontFamily={serif} fontStyle="italic" fontSize={25} fill="#3a3a3a">
              {l}
            </text>
          ))}
          <text x={cx} y={PG.y + 340} textAnchor="middle" fontFamily={serif} fontSize={23} fill="#2a2a2a">
            Jeremy B. Dixon, Independent Researcher
          </text>
        </g>
        {ab > 0.001 && (
          <g opacity={ab}>
            <line x1={PG.x + 60} x2={PG.x + PG.w - 60} y1={PG.y + 188} y2={PG.y + 188} stroke="#9a9488" strokeWidth={1} />
            <text x={L} y={PG.y + 226} fontFamily={serif} fontWeight={700} fontSize={22} fill="#222">
              Abstract
            </text>
          </g>
        )}
        {ab > 0.001 && s1 > 0.001 && (
          <g opacity={ab * s1}>
            {ABS1.map((l, i) => (
              <rect key={l} x={L - 5} y={ABS_Y[i] - 24} width={(serifW(l) + 10) * Math.min(clamp01(hl1 * 3 - i), i === 0 ? 1 : g(i === 1 ? scene.r2 : scene.r3))} height={32} rx={3} fill={RED} opacity={0.3} />
            ))}
            {ABS1.map((l, i) => (
              <text key={l} x={L} y={ABS_Y[i]} fontFamily={serif} fontSize={24} fill="#1d1d1d" opacity={i === 0 ? 1 : g(i === 1 ? scene.r2 : scene.r3)}>
                {l}
              </text>
            ))}
            <line x1={L + 122} x2={L + 122 + 104 * g(scene.gloss)} y1={ABS_Y[0] + 6} y2={ABS_Y[0] + 6} stroke="#2f6fd6" strokeWidth={3} />
          </g>
        )}
        {s2 > 0.001 && (
          <g opacity={s2} transform={`translate(0,${lerp(12, 0, smooth(s2))})`}>
            {ABS2.map((l, i) => (
              <rect key={l} x={L - 5} y={ABS_Y[i] - 24} width={(serifW(l) + 10) * clamp01(hl2 * 3 - i)} height={32} rx={3} fill={AMBER} opacity={0.42} />
            ))}
            {ABS2.map((l, i) => (
              <text key={l} x={L} y={ABS_Y[i]} fontFamily={serif} fontSize={24} fill="#1d1d1d">
                {l}
              </text>
            ))}
          </g>
        )}
      </g>
      {out < 0.05 && <PageSide s={s} />}
    </g>
  );
}

/** the gloss on the left, the silent bell on the right */
function PageSide({ s }: { s: SceneState }) {
  const gl = s.get(scene.gloss);
  const b = s.get(scene.bell);
  const t = s.get(scene.clock);
  return (
    <g>
      <g opacity={gl}>
        <line x1={336} x2={358} y1={322} y2={322} stroke="#6ea0f0" strokeWidth={3} />
        <Label x={326} y={330} text="epistemic =" size={28} anchor="end" color="#9cc2ff" />
        <Label x={326} y={364} text="about what is" size={26} anchor="end" color={SOFT} weight={500} />
        <Label x={326} y={394} text="true and known" size={26} anchor="end" color={SOFT} weight={500} />
      </g>
      {b > 0.001 && (
        <g transform={`translate(${1080},${300 - 10 * (1 - b)}) rotate(${Math.sin(t * 0.8) * 1.5})`} opacity={b}>
          <circle r={86} fill={RED} opacity={0.06} />
          <path d="M-44,34 Q-46,-46 0,-52 Q46,-46 44,34 L58,48 H-58 Z" fill={RED_DEEP} stroke={RED} strokeWidth={4} strokeLinejoin="round" />
          <circle cx={0} cy={-58} r={7} fill="none" stroke={RED} strokeWidth={4} />
          <circle cx={0} cy={60} r={10} fill={RED} />
          {/* the sound it doesn't make */}
          {[1, -1].map((side) => (
            <g key={side} opacity={0.35}>
              <path d={`M${side * 72},-24 Q${side * 86},0 ${side * 72},24`} stroke={DIM} strokeWidth={3} fill="none" strokeDasharray="4 6" />
              <path d={`M${side * 90},-38 Q${side * 108},0 ${side * 90},38`} stroke={DIM} strokeWidth={3} fill="none" strokeDasharray="4 6" />
            </g>
          ))}
          <line x1={-96} y1={-60} x2={96} y2={70} stroke={RED} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
          <Label x={0} y={124} text="no alarm" size={28} color={RED} />
        </g>
      )}
    </g>
  );
}

// ── the machine panel ──────────────────────────────────────────────────────
interface PanelLook {
  t: number;
  flow: number;
  under: number;
  pipe: number[];
  alive: number[];
  st: number[];
  stOut: number;
  calm: number;
}

function cardStates(look: PanelLook) {
  const out: { x: number; wobble: number; check: number; i: number }[] = [];
  const span = SPACING * N_CARDS;
  const tidyAll = look.stOut;
  for (let i = 0; i < N_CARDS; i++) {
    const x = BAND.x1 - 60 + ((((i * SPACING + look.flow) % span) + span) % span);
    // before every card is tidy, a card is cleaned as it passes the middle station and checked at the third
    const cleaned = look.st[1] * clamp01((x - (MID - 20)) / 40);
    const checked = look.st[2] * clamp01((x - 880) / 30);
    const wobble = (1 - Math.max(cleaned, tidyAll)) * (1 - clamp01((look.t - T_SMOOTH) / 1.2));
    out.push({ x, wobble, check: Math.max(checked, tidyAll * look.st[2]), i });
  }
  return out;
}

function Stream({ look }: { look: PanelLook }) {
  const cards = cardStates(look);
  return (
    <g clipPath={`url(#${ID}-band)`}>
      {cards.map((c) => (
        <ReportCard key={c.i} x={c.x} y={CARD_Y} wobble={c.wobble} check={c.check} seed={c.i} />
      ))}
    </g>
  );
}

function Stations({ look }: { look: PanelLook }) {
  const o = 1 - look.stOut;
  if (o <= 0.001) return null;
  const xs = [380, MID, 900];
  const names = ['on time', 'clean', 'legible'];
  return (
    <g opacity={o}>
      {xs.map((x, i) => {
        const a = look.st[i];
        if (a <= 0.001) return null;
        return (
          <g key={x} opacity={a}>
            <line x1={x} x2={x} y1={BAND.y1 + 44} y2={BAND.y2 - 8} stroke={i === 2 ? GREEN : AMBER_LIT} strokeWidth={2} strokeDasharray="3 6" opacity={0.6} />
            {i === 0 && (
              <g transform={`translate(${x - 62},${BAND.y1 + 26})`}>
                <circle r={13} fill="none" stroke={AMBER_LIT} strokeWidth={2.5} />
                <line x1={0} y1={0} x2={0} y2={-8} stroke={AMBER_LIT} strokeWidth={2.5} strokeLinecap="round" />
                <line
                  x1={0}
                  y1={0}
                  x2={7 * Math.cos(look.t * 3)}
                  y2={7 * Math.sin(look.t * 3)}
                  stroke={AMBER_LIT}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </g>
            )}
            <Label x={x} y={BAND.y1 + 36} text={names[i]} size={28} color={i === 2 ? GREEN : AMBER_LIT} />
          </g>
        );
      })}
    </g>
  );
}

function Riser({ look }: { look: PanelLook }) {
  const shown = Math.max(...look.pipe.map((p) => clamp01(p * 3 - 2)));
  if (shown <= 0.001) return null;
  const a = Math.max(...look.alive.map((v, i) => v * clamp01(look.pipe[i] * 3 - 2)));
  const col = mix(RED, GREEN, a);
  const elbows = PIPE_Y.map((y, i) => {
    const p = clamp01(look.pipe[i] * 3 - 2);
    if (p <= 0) return null;
    const ai = look.alive[i];
    return (
      <path
        key={y}
        d={`M${PIPE_X2},${y} H${RISER_X - 30} Q${RISER_X},${y} ${RISER_X},${y - 30}`}
        fill="none"
        stroke={mix(RED, GREEN, ai)}
        strokeWidth={lerp(3, 14, ai)}
        strokeLinecap="round"
        strokeDasharray={ai < 0.98 ? '14 12' : undefined}
        opacity={p}
      />
    );
  });
  const top = FLOOR + 6;
  const bottom = PIPE_Y[2] - 30;
  const pulses = [];
  if (a > 0.05) {
    for (let k = 0; k < 3; k++) {
      const yy = bottom - (((look.flow * 1.4 + k * 66) % (bottom - top)) + (bottom - top)) % (bottom - top);
      pulses.push(<ellipse key={k} cx={RISER_X} cy={yy} rx={4.5} ry={11} fill="#eafff5" opacity={a} />);
    }
  }
  return (
    <g opacity={shown}>
      {elbows}
      <line x1={RISER_X} x2={RISER_X} y1={bottom} y2={top} stroke={col} strokeWidth={lerp(3, 14, a)} strokeLinecap="round" strokeDasharray={a < 0.98 ? '14 12' : undefined} />
      {pulses}
    </g>
  );
}

function PanelBody({ look, half, revive }: { look: PanelLook; half: 'both' | 'L' | 'R'; revive: number }) {
  const alive = look.alive.map((a) => (half === 'L' ? Math.max(a, revive) : a));
  const l2 = { ...look, alive };
  return (
    <g>
      {/* frame */}
      <rect x={P.x1} y={P.y1} width={P.x2 - P.x1} height={P.y2 - P.y1} rx={22} fill="#0b1220" opacity={0.92} stroke="#2b3a55" strokeWidth={2} />
      {/* the stage band, lit warmly from above */}
      <rect x={BAND.x1} y={BAND.y1} width={BAND.x2 - BAND.x1} height={BAND.y2 - BAND.y1} rx={14} fill={`url(#${ID}-stage)`} />
      <rect x={BAND.x1} y={BAND.y1} width={BAND.x2 - BAND.x1} height={BAND.y2 - BAND.y1} rx={14} fill={`url(#${ID}-spot)`} opacity={0.7 + 0.3 * look.calm} />
      <rect x={BAND.x1} y={BAND.y1} width={BAND.x2 - BAND.x1} height={BAND.y2 - BAND.y1} rx={14} fill="none" stroke={mix('#5a4422', AMBER_LIT, look.calm)} strokeWidth={2} opacity={0.6 + 0.4 * look.calm} />
      <Stream look={l2} />
      <Stations look={l2} />
      {/* the floor: footlights along the stage edge */}
      <line x1={BAND.x1 + 10} x2={BAND.x2 - 10} y1={FLOOR} y2={FLOOR} stroke={AMBER_LIT} strokeWidth={2} opacity={0.55} />
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={i} cx={BAND.x1 + 34 + i * 48} cy={FLOOR} r={3} fill={AMBER_LIT} opacity={0.5 + 0.4 * look.calm} />
      ))}
      {/* underneath: cooler, darker */}
      <rect x={BAND.x1} y={FLOOR + 10} width={BAND.x2 - BAND.x1} height={P.y2 - 16 - FLOOR - 10} rx={14} fill={`url(#${ID}-under)`} opacity={look.under} />
      {PIPE_Y.map((y, i) => {
        const p = look.pipe[i];
        if (p <= 0.001) return null;
        return <Channel key={y} x1={PIPE_X1} x2={lerp(PIPE_X1 + 2, PIPE_X2, p)} y={y} alive={alive[i]} flow={look.flow * 1.6} cross={false} />;
      })}
      <Riser look={l2} />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const t = g(scene.clock);
  const panelIn = g(scene.panel);
  const look: PanelLook = {
    t,
    flow: flowAt(t),
    under: g(scene.under),
    pipe: scene.pipe.map((c) => g(c)),
    alive: scene.alive.map((c) => g(c)),
    st: [g(scene.st1), g(scene.st2), g(scene.st3)],
    stOut: g(scene.stOut),
    calm: g(scene.calm),
  };
  const shrink = smooth(g(scene.shrink));
  const split = g(scene.split);
  const revive = g(scene.revive);
  const wall = g(scene.wall);
  const ek = lerp(0.8, 1, smooth(panelIn));
  const sk = lerp(1, 0.68, shrink);
  const panelT = `translate(90,300) scale(${sk}) translate(-90,-300) translate(640,300) scale(${ek}) translate(-640,-300)`;
  const gap = 26 * split;

  const l3o = 1 - g(scene.l3Out);
  const l4o = 1 - g(scene.l4Out);
  const l5o = 1 - g(scene.l5Out);

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.4} />
          <stop offset="1" stopColor="#d8cfbd" stopOpacity={0.5} />
        </linearGradient>
        <linearGradient id={`${ID}-stage`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2c16" />
          <stop offset="1" stopColor="#1c1710" />
        </linearGradient>
        <radialGradient id={`${ID}-spot`} cx="50%" cy="0%" r="70%">
          <stop offset="0" stopColor="#ffcf86" stopOpacity={0.35} />
          <stop offset="1" stopColor="#ffcf86" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${ID}-under`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13243a" />
          <stop offset="1" stopColor="#081120" />
        </linearGradient>
        <linearGradient id={`${ID}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1418" />
          <stop offset="1" stopColor="#12080a" />
        </linearGradient>
        <clipPath id={`${ID}-band`}>
          <rect x={BAND.x1} y={BAND.y1} width={BAND.x2 - BAND.x1} height={BAND.y2 - BAND.y1} rx={14} />
        </clipPath>
        <clipPath id={`${ID}-left`}>
          <rect x={0} y={0} width={MID} height={720} />
        </clipPath>
        <clipPath id={`${ID}-right`}>
          <rect x={MID} y={0} width={640} height={720} />
        </clipPath>
      </defs>
      <Backdrop id={ID} />

      {panelIn > 0.001 && (
        <g transform={panelT} opacity={smooth(panelIn)}>
          {split < 0.001 ? (
            <PanelBody look={look} half="both" revive={0} />
          ) : (
            <>
              <g clipPath={`url(#${ID}-left)`} transform={`translate(${-gap},0)`}>
                <PanelBody look={look} half="L" revive={revive} />
              </g>
              <g clipPath={`url(#${ID}-right)`} transform={`translate(${gap},0)`}>
                <PanelBody look={look} half="R" revive={revive} />
              </g>
            </>
          )}
          <PipeWords s={s} look={look} l3o={l3o} />
          <Overlay s={s} look={look} l4o={l4o} />
          <Produce s={s} l5o={l5o} />
        </g>
      )}

      {/* line 5: the two names, beside the shrunken panel */}
      <Names s={s} l5o={l5o} />
      {/* line 6: the wall the audience sees */}
      <Wall wall={wall} split={split} s={s} />
      {/* line 6 order labels and line 7 questions */}
      <Questions s={s} />
      <TitlePage s={s} />
    </Camera>
  );
}

function PipeWords({ s, look, l3o }: { s: SceneState; look: PanelLook; l3o: number }) {
  const split = s.get(scene.split);
  if (split > 0.001) return null;
  const cond = s.get(scene.cond);
  const tags = scene.tag.map((c) => s.get(c));
  const banned = s.get(scene.banned);
  const stamp = s.get(scene.stamp);
  return (
    <g>
      {PIPE_Y.map((y, i) => {
        const a = clamp01(look.pipe[i] * 2.5) * l3o;
        if (a <= 0.001) return null;
        const alive = look.alive[i];
        return (
          <g key={y} opacity={a}>
            <Label x={PIPE_X1} y={y - 18} text={PIPE_NAMES[i]} size={26} anchor="start" color={mix(RED, '#bff5dc', alive)} />
            {PIPE_GLOSS[i] && (
              <Label x={PIPE_X1 + 248} y={y - 18} text={PIPE_GLOSS[i]} size={24} anchor="start" color={DIM} weight={500} opacity={alive > 0.5 ? 1 : 0} />
            )}
          </g>
        );
      })}
      {cond > 0.001 && (
        <g opacity={cond}>
          <path d={`M${PIPE_X1 - 30},${PIPE_Y[0] - 40} h-12 V${PIPE_Y[2] + 16} h12`} stroke={GREEN} strokeWidth={3} fill="none" opacity={0.8} />
          <Label x={MID} y={505} text="the conditions for epistemic correction" size={28} color="#bff5dc" />
        </g>
      )}
      {tags.map((u, i) => {
        if (u <= 0.001 || l3o <= 0.001) return null;
        const x = TAG_X[i];
        const y = PIPE_Y[i];
        const drop = lerp(-40, 0, smooth(u));
        return (
          <g key={i} opacity={clamp01(u * 2) * l3o} transform={`translate(${x},${y + drop})`}>
            <line x1={0} y1={0} x2={0} y2={10} stroke="#e8d9b8" strokeWidth={2} />
            <g transform={`rotate(${-4 + 2 * Math.sin(look.t * 1.3 + i)})`}>
              <path d={`M-14,10 H${TAGW[i]} V44 H-14 L-28,27 Z`} fill="#f3e6c8" stroke="#b89a5e" strokeWidth={1.5} />
              <circle cx={-16} cy={27} r={4} fill="#0b1220" />
              <text x={TAGW[i] / 2 - 10} y={35} textAnchor="middle" fontSize={22} fontWeight={700} fontFamily={ui} fill="#5a2a1a">
                {TAGS[i]}
              </text>
            </g>
          </g>
        );
      })}
      <Label x={820} y={512} text="not banned" size={30} color={SOFT} opacity={banned * l3o} />
      <Stamp x={500} y={496} text="priced out" color={RED} u={stamp} size={46} rotate={-5} opacity={l3o} />
    </g>
  );
}
const TAGW = TAGS.map((t) => t.length * 12 + 12);

function Overlay({ s, look, l4o }: { s: SceneState; look: PanelLook; l4o: number }) {
  const trace = s.get(scene.trace);
  const sm = s.get(scene.smoothTag);
  const ord = s.get(scene.orderly);
  if (trace + sm + ord <= 0.001 || l4o <= 0.001) return null;
  const tx2 = lerp(BAND.x1 + 24, BAND.x2 - 24, trace);
  return (
    <g opacity={l4o}>
      {trace > 0.001 && (
        <g>
          <line x1={BAND.x1 + 24} x2={tx2} y1={204} y2={204} stroke={WHITE} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
          <circle cx={tx2} cy={204} r={5} fill={WHITE} />
          <Label x={380} y={BAND.y1 + 34} text="the stream never stuttered" size={28} color={WHITE} opacity={clamp01(trace * 3)} />
        </g>
      )}
      <Label x={930} y={BAND.y1 + 34} text="smoother than ever" size={28} color={AMBER_LIT} opacity={sm} />
      <Label x={MID} y={510} text="an orderly failure" size={36} color={AMBER} weight={700} opacity={ord} />
    </g>
  );
}

function Produce({ s, l5o }: { s: SceneState; l5o: number }) {
  const p = s.get(scene.produce);
  if (p <= 0.001 || l5o <= 0.001) return null;
  const y1 = PIPE_Y[0] - 6;
  const y2 = FLOOR + 4;
  return (
    <g opacity={l5o}>
      {[440, 840].map((x) => (
        <g key={x}>
          <line x1={x} x2={x} y1={y1 + 60} y2={lerp(y1 + 60, y2 + 14, p)} stroke={RED} strokeWidth={5} strokeDasharray="2 10" strokeLinecap="round" />
          <path d={`M${x},${lerp(y1 + 60, y2 + 14, p) - 10} l-11,16 h22 Z`} fill={RED} opacity={clamp01(p * 3 - 2)} />
        </g>
      ))}
    </g>
  );
}

function Names({ s, l5o }: { s: SceneState; l5o: number }) {
  const sh = s.get(scene.shrink);
  if (sh <= 0.001 || l5o <= 0.001) return null;
  const x = 880;
  const pol = s.get(scene.nPolished);
  const reg = s.get(scene.nRegime);
  const aei = s.get(scene.nAei);
  const th = s.get(scene.nTheater);
  const dis = s.get(scene.nDisease);
  const perf = s.get(scene.nPerf);
  return (
    <g opacity={l5o}>
      {pol > 0.001 && (
        <g opacity={pol}>
          <rect x={x - 18} y={150} width={374} height={98} rx={14} fill="#2a1d08" stroke={AMBER} strokeWidth={2.5} opacity={0.95} />
          <Label x={x} y={194} text="coherence theater" size={36} anchor="start" color={AMBER} weight={700} opacity={th} />
          <Label x={x} y={232} text="the polished surface" size={24} anchor="start" color={AMBER_LIT} weight={500} />
        </g>
      )}
      <Label x={x} y={282} text="the performance" size={28} anchor="start" color={SOFT} opacity={perf} />
      {reg > 0.001 && (
        <g opacity={reg}>
          <rect x={x - 18} y={326} width={374} height={140} rx={14} fill={RED_DEEP} stroke={RED} strokeWidth={2.5} opacity={0.95} />
          <Label x={x} y={360} text="the regime" size={26} anchor="start" color="#ffc2c2" weight={500} />
          <g opacity={aei}>
            <Label x={x} y={404} text="adversarial epistemic" size={32} anchor="start" color={RED} weight={700} />
            <Label x={x} y={444} text="incoherence" size={32} anchor="start" color={RED} weight={700} />
          </g>
        </g>
      )}
      <Label x={x} y={506} text="the disease" size={28} anchor="start" color={SOFT} opacity={dis} />
    </g>
  );
}

function Wall({ wall, split, s }: { wall: number; split: number; s: SceneState }) {
  const same = s.get(scene.same);
  if (wall <= 0.001) return null;
  const top = lerp(P.y2 + 40, FLOOR + 8, smooth(wall));
  const gap = 26 * split;
  return (
    <g>
      {[0, 1].map((side) => {
        const x1 = side === 0 ? BAND.x1 - gap : MID + gap;
        const x2 = side === 0 ? MID - gap : BAND.x2 + gap;
        return (
          <rect key={side} x={x1} y={top} width={x2 - x1} height={Math.max(0, P.y2 - 14 - top)} fill={`url(#${ID}-wall)`} stroke="#4a2228" strokeWidth={2} />
        );
      })}
      {/* the audience: seats and heads, and the line their eyes can reach */}
      {Array.from({ length: 13 }, (_, i) => {
        const x = 150 + i * 82;
        const yy = lerp(P.y2 + 120, P.y2 + 18, smooth(wall));
        return <Seat key={i} x={x} y={yy} s={1.1} />;
      })}
      <g opacity={same}>
        {[300, 980].map((x) => (
          <line key={x} x1={x} y1={P.y2 - 50} x2={x + (x < 640 ? 60 : -60)} y2={FLOOR - 40} stroke={AMBER_LIT} strokeWidth={2} strokeDasharray="3 8" opacity={0.7} />
        ))}
        <Label x={MID} y={350} text="from the seats:" size={30} color={SOFT} />
        <Label x={MID} y={396} text="both look the same" size={36} color={AMBER_LIT} weight={700} />
      </g>
    </g>
  );
}

function Questions({ s }: { s: SceneState }) {
  const nA = s.get(scene.nA);
  const nB = s.get(scene.nB);
  const split = s.get(scene.split);
  const qNot = s.get(scene.qNot);
  const strike = s.get(scene.strike);
  const tether = s.get(scene.tether);
  const qBut = s.get(scene.qBut);
  const glowT = s.get(scene.glowT);
  const fray = s.get(scene.fray);
  const ripple = s.get(scene.ripple);
  const dots = s.get(scene.dots);
  const t = s.get(scene.clock);
  const gap = 26 * split;
  return (
    <g>
      <Label x={MID / 2 + 60 - gap} y={BAND.y1 + 34} text="order A: can still challenge" size={28} color="#bff5dc" opacity={nA} />
      <Label x={MID + 300 + gap} y={BAND.y1 + 34} text="order B: fluent but hollow" size={28} color="#ffb4b4" opacity={nB} />
      {tether > 0.001 && (
        <g>
          {/* the tether: from the stage floor down to the correction pipes */}
          {[0, 1].map((part) => {
            const yTop = FLOOR + 4;
            const yBot = PIPE_Y[2];
            const midY = 300;
            const drawn = yTop + (yBot - yTop) * tether;
            const f = smooth(fray);
            const y1 = part === 0 ? yTop : lerp(midY, PIPE_Y[0] + 26, f);
            const y2 = part === 0 ? Math.min(drawn, lerp(midY, FLOOR + 26, f)) : drawn;
            if (y2 <= y1 + 1) return null;
            const col = mix(GREEN, RED, f);
            const sway = Math.sin(t * 2.2 + part * 2) * 7 * f;
            const end = part === 0 ? y2 : y1;
            return (
              <g key={part}>
                <line x1={MID} x2={MID + sway} y1={y1} y2={y2} stroke={col} strokeWidth={22} opacity={0.16 + 0.12 * glowT} strokeLinecap="round" />
                <line x1={MID} x2={MID + sway} y1={y1} y2={y2} stroke={col} strokeWidth={7} strokeLinecap="round" />
                {f > 0.05 &&
                  [-10, -4, 3, 9].map((dx) => (
                    <line
                      key={dx}
                      x1={MID + sway * (part === 0 ? 1 : 0)}
                      y1={end}
                      x2={MID + sway * (part === 0 ? 1 : 0) + dx * f}
                      y2={end + (part === 0 ? 16 : -16) * f}
                      stroke={col}
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                  ))}
              </g>
            );
          })}
          {/* correction travelling up the tether while it holds */}
          {glowT > 0.01 &&
            fray < 0.3 &&
            [0, 1].map((k) => {
              const u = (t * 0.9 + k * 0.5) % 1;
              const yy = lerp(PIPE_Y[2] - 6, FLOOR + 10, u);
              return <circle key={k} cx={MID} cy={yy} r={6} fill="#eafff5" opacity={glowT * (1 - fray * 3) * bump(u)} />;
            })}
        </g>
      )}
      {/* the ripple: detachment spreading to the right */}
      {ripple > 0.001 && ripple < 0.999 && (
        <g opacity={bump(ripple)}>
          {[0, 1, 2].map((k) => {
            const r = 30 + ripple * 520 - k * 50;
            if (r <= 10) return null;
            return <path key={k} d={`M${MID},${300 - r * 0.45} A${r},${r * 0.45} 0 0 1 ${MID},${300 + r * 0.45}`} fill="none" stroke={RED} strokeWidth={3} opacity={0.7 - k * 0.2} />;
          })}
        </g>
      )}
      {dots > 0.001 && (
        <g>
          <Label x={1080} y={472} text="next 4 chapters" size={24} color={DIM} weight={500} opacity={stag(dots, 0, 4, 2)} />
          {[0, 1, 2, 3].map((i) => {
            const u = stag(dots, i, 4, 2);
            return <circle key={i} cx={1020 + i * 40} cy={500} r={9 * smooth(u)} fill={i === 0 ? RED : '#c7d2e3'} opacity={u} />;
          })}
        </g>
      )}
      <Label x={MID} y={BAND.y1 + 34} text="Not: does it look coherent?" size={30} color={SOFT} opacity={qNot} strike={strike} />
      <Label x={dots > 0 ? 540 : MID} y={505} text="But: is it still attached to correction?" size={32} color="#bff5dc" weight={700} opacity={qBut} />
    </g>
  );
}

export const vizScene = () => scene;
