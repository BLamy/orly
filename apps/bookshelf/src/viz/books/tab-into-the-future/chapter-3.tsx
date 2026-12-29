// Tab Into the Future, chapter 3: a teal ribbon of stages that widens as it grows, from a narrow baseline to a gate
// that has not been passed. The camera travels along it; at the end it becomes the foundation under the same form.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  DIM,
  FORM,
  FocusRing,
  FormCard,
  FormDefs,
  GREEN,
  Halo,
  INK,
  Keycap,
  ROSE,
  Swatch,
  TEALK,
  Toggle,
  Txt,
  VIOLET,
  VIOLET_LIT,
  at,
  clamp,
  grow as growRect,
  lerp,
} from './cast';
import type { Rect } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'tab-into-the-future-3';

// ---------------------------------------------------------------------------------------------------------------
// the ribbon: a Catmull-Rom curve through the stages, u = 0 (start) … 6 (the gate)
// ---------------------------------------------------------------------------------------------------------------
const P = [
  { x: 92, y: 410 },
  { x: 178, y: 400 },
  { x: 385, y: 378 },
  { x: 592, y: 392 },
  { x: 800, y: 366 },
  { x: 1000, y: 382 },
  { x: 1165, y: 360 },
];
const NAMES = ['', 'narrow baseline', 'shadow mode', 'suggestions', 'opt-in focus', 'checked runner'];
const STEPS = 40;
interface Pt {
  x: number;
  y: number;
  u: number;
}
const CURVE: Pt[] = [];
for (let i = 0; i < P.length - 1; i++) {
  const p0 = P[Math.max(0, i - 1)];
  const p1 = P[i];
  const p2 = P[i + 1];
  const p3 = P[Math.min(P.length - 1, i + 2)];
  for (let j = 0; j < STEPS; j++) {
    const t = j / STEPS;
    const t2 = t * t;
    const t3 = t2 * t;
    const f = (a: number, b: number, c: number, d: number) =>
      0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    CURVE.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), u: i + t });
  }
}
CURVE.push({ ...P[P.length - 1], u: P.length - 1 });
const widthAt = (u: number) => 12 + 46 * (u / 6);
function pointAt(u: number): { x: number; y: number; nx: number; ny: number } {
  const k = clamp(u / 6) * (CURVE.length - 1);
  const i = Math.min(CURVE.length - 2, Math.floor(k));
  const t = k - i;
  const a = CURVE[i];
  const b = CURVE[i + 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), nx: -dy / L, ny: dx / L };
}
function ribbonD(g: number): string {
  if (g <= 0.01) return '';
  const pts: { x: number; y: number; nx: number; ny: number; w: number }[] = [];
  const n = Math.max(2, Math.ceil((g / 6) * 240));
  for (let i = 0; i <= n; i++) {
    const u = (g * i) / n;
    const p = pointAt(u);
    pts.push({ ...p, w: widthAt(u) * Math.min(1, 0.4 + (g - u) * 3) });
  }
  const L = pts.map((p) => `${(p.x + (p.nx * p.w) / 2).toFixed(1)},${(p.y + (p.ny * p.w) / 2).toFixed(1)}`);
  const R = pts.map((p) => `${(p.x - (p.nx * p.w) / 2).toFixed(1)},${(p.y - (p.ny * p.w) / 2).toFixed(1)}`).reverse();
  return `M${L.join(' L')} L${R.join(' L')} Z`;
}
function centreD(g: number): string {
  const n = Math.max(2, Math.ceil((g / 6) * 200));
  const out: string[] = [];
  for (let i = 0; i <= n; i++) {
    const p = pointAt((g * i) / n);
    out.push(`${p.x.toFixed(1)},${(p.y - widthAt((g * i) / n) * 0.18).toFixed(1)}`);
  }
  return 'M' + out.join(' L');
}

const ROAD = ribbonD(6);

// the gate at the end
const GATE = { x: 1165, top: 190, bottom: 372, w: 112 };

// the small page (shapes only) that the camera visits in lines 1 and 2
const MINI = { x: 430, y: 128, k: 0.42 };
const MR = {
  menu: at(FORM.menu, MINI.x, MINI.y, MINI.k),
  name: at(FORM.name, MINI.x, MINI.y, MINI.k),
  email: at(FORM.email, MINI.x, MINI.y, MINI.k),
  save: at(FORM.save, MINI.x, MINI.y, MINI.k),
};
// the full page of the last line
const BIG = { x: 120, y: 34, k: 0.85 };
const BR = {
  menu: at(FORM.menu, BIG.x, BIG.y, BIG.k),
  name: at(FORM.name, BIG.x, BIG.y, BIG.k),
};
const KEY_END = { x: 930, y: 228 };
const BRAID_Y = 228;
const S4KEY = { x: 858, y: 256 };
const GX = 975;
const GY = 212;

// ---------------------------------------------------------------------------------------------------------------
const CAM: Record<string, CameraState> = {
  l0: { x: 380, y: 330, k: 1.65 },
  l1: { x: 560, y: 300, k: 1.5 },
  l2: { x: 690, y: 290, k: 1.33 },
  all: { x: 640, y: 360, k: 1 },
  start: { x: 560, y: 330, k: 1.22 },
  l4: { x: 985, y: 300, k: 1.5 },
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, v.duration, { at: 0, dur: v.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAM.start, cameraInterp);
  const road = tl.channel('road', 0);
  const g = tl.channel('grow', 0);
  const rows = tl.channel('rows', 0);
  const rowsOut = tl.channel('rowsOut', 0);
  const mini = tl.channel('mini', 0);
  const mHalo = tl.channel<Rect>('mHalo', MR.name);
  const mHaloOp = tl.channel('mHaloOp', 0);
  const predicts = tl.channel('predicts', 0);
  const pRing = tl.channel<Rect>('pRing', MR.menu);
  const pRingOp = tl.channel('pRingOp', 0);
  const choiceTags = tl.channel('choiceTags', 0);
  const tick = tl.channel('tick', 0);
  const cross = tl.channel('cross', 0);
  const pill = tl.channel('pill', 0);
  const fRing = tl.channel<Rect>('fRing', MR.menu);
  const fRingOp = tl.channel('fRingOp', 0);
  const key = tl.channel('key', 0);
  const keyPress = tl.channel('keyPress', 0);
  const gauge = tl.channel('gauge', 0);
  const lock = tl.channel('lock', 0);
  const l2out = tl.channel('l2out', 0);
  const plan = tl.channel('plan', 0);
  const tools = tl.channel('tools', 0);
  const toolsOut = tl.channel('toolsOut', 0);
  const card = tl.channel('card', 0);
  const fallback = tl.channel('fallback', 0);
  const cardOut = tl.channel('cardOut', 0);
  const gate = tl.channel('gate', 0);
  const faster = tl.channel('faster', 0);
  const chosen = tl.channel('chosen', 0);
  const notPassed = tl.channel('notPassed', 0);
  const ideas = tl.channel('ideas', 0);
  const eligible = tl.channel('eligible', 0);
  const found = tl.channel('found', 0);
  const labelsOp = tl.channel('labelsOp', 1);
  const big = tl.channel('big', 0);
  const bHalo = tl.channel('bHalo', 0);
  const bRing = tl.channel<Rect>('bRing', BR.menu);
  const bPress = tl.channel('bPress', 0);
  const quiet = tl.channel('quiet', 0);
  const pressT = tl.channel('pressT', 0);
  const under = tl.channel('under', 0);

  // 0 ── a narrow baseline: one limited site, a few workflows, a simple ranking
  tl.tween(road, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(g, 1, { at: 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cam, CAM.l0, { at: v.on(0, 'small') - 0.2, dur: 2.2, ease: ease.move });
  tl.tween(rows, 1, { at: v.on(0, 'limited') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rows, 2, { at: v.on(0, 'few') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rows, 3, { at: v.on(0, 'simple') - 0.05, dur: 0.6, ease: ease.enter });

  // 1 ── shadow mode: it predicts, moves nothing; compare with what the person did
  tl.tween(rowsOut, 1, { at: v.at(1) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAM.l1, { at: v.at(1) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(g, 2, { at: v.on(1, 'shadow') - 0.6, dur: 0.75, ease: ease.move });
  tl.tween(mini, 1, { at: v.on(1, 'shadow') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(mHaloOp, 0.5, { at: v.on(1, 'predict'), dur: 0.5, ease: ease.enter });
  tl.tween(predicts, 1, { at: v.on(1, 'without'), dur: 0.5, ease: ease.enter });
  const tCmp = v.on(1, 'compare');
  tl.tween(choiceTags, 1, { at: tCmp, dur: 0.5, ease: ease.enter });
  tl.tween(pRingOp, 1, { at: tCmp, dur: 0.3, ease: ease.enter });
  tl.tween(pRing, MR.name, { at: tCmp, dur: 0.7, ease: ease.move });
  tl.tween(tick, 1, { at: tCmp + 0.7, dur: 0.4, ease: ease.pop });
  const tPeople = v.on(1, 'people');
  tl.tween(mHalo, MR.email, { at: tPeople - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(pRing, MR.save, { at: v.on(1, 'actually'), dur: 0.7, ease: ease.move });
  tl.tween(cross, 1, { at: v.on(1, 'actually') + 0.7, dur: 0.4, ease: ease.pop });

  // 2 ── show suggestions (the halo turns bright); then opt-in focus, Tab, and a gauge with no number yet
  const t2 = v.at(2);
  tl.tween(cam, CAM.l2, { at: t2 - 0.2, dur: 1.3, ease: ease.move });
  for (const c of [choiceTags, tick, cross, pRingOp, predicts]) tl.tween(c, 0, { at: t2 - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(mHalo, MR.name, { at: t2 - 0.1, dur: 0.6, ease: ease.move });
  const tShow = v.on(2, 'show');
  tl.tween(g, 3, { at: tShow - 0.6, dur: 0.75, ease: ease.move });
  tl.tween(mHaloOp, 1, { at: tShow, dur: 0.5, ease: ease.enter });
  tl.tween(pill, 1, { at: v.on(2, 'suggestions'), dur: 0.5, ease: ease.enter });
  const tOpt = v.on(2, 'opt-in');
  tl.tween(g, 4, { at: tOpt - 0.6, dur: 0.75, ease: ease.move });
  tl.tween(key, 1, { at: tOpt, dur: 0.5, ease: ease.enter });
  tl.tween(fRingOp, 1, { at: tOpt, dur: 0.4, ease: ease.enter });
  const tAcc = v.on(2, 'acceptance');
  tl.tween(keyPress, 1, { at: tAcc, dur: 0.1, ease: ease.enter });
  tl.tween(keyPress, 0, { at: tAcc + 0.12, dur: 0.3, ease: ease.move });
  tl.tween(fRing, MR.name, { at: tAcc + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pill, 0, { at: tAcc + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(mHaloOp, 0, { at: tAcc + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(mHalo, growRect(MR.name, -3), { at: tAcc + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(gauge, 1, { at: v.on(2, 'measure') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lock, 1, { at: v.on(2, 'helps'), dur: 0.45, ease: ease.pop });

  // 3 ── alongside: Qwen, the record / train / evaluate tools, each piece inspectable
  const t3 = v.at(3);
  tl.tween(l2out, 1, { at: t3 - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cam, CAM.all, { at: t3 - 0.2, dur: 1.5, ease: ease.move });
  tl.tween(plan, 1, { at: t3 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(tools, 1, { at: v.on(3, 'constrained') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tools, 2, { at: v.on(3, 'recording') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tools, 3, { at: v.on(3, 'independently') - 0.05, dur: 0.6, ease: ease.enter });

  // 4 ── the checked runner: instructions → outcomes observed; a large-model fallback, off unless enabled
  const t4 = v.at(4);
  tl.tween(toolsOut, 1, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(plan, 0, { at: t4, dur: 0.5, ease: ease.move });
  tl.tween(cam, CAM.l4, { at: t4, dur: 1.4, ease: ease.move });
  tl.tween(g, 5, { at: v.on(4, 'checked') - 0.6, dur: 0.75, ease: ease.move });
  tl.tween(card, 1, { at: v.on(4, 'explicit') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(card, 2, { at: v.on(4, 'observed') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fallback, 1, { at: v.on(4, 'large-model') - 0.05, dur: 0.6, ease: ease.enter });

  // 5 ── the whole path; a gate at the end: faster tasks at a reliability chosen in advance, not passed
  const t5 = v.at(5);
  tl.tween(cardOut, 1, { at: t5 + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(cam, CAM.all, { at: t5, dur: 1.6, ease: ease.move });
  const tComp = v.on(5, 'completing');
  tl.tween(gate, 1, { at: v.on(5, 'goal') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(g, 6, { at: tComp - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(faster, 1, { at: v.on(5, 'faster') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chosen, 1, { at: v.on(5, 'reliability') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(notPassed, 1, { at: v.on(5, 'final results') - 0.05, dur: 0.5, ease: ease.enter });

  // 6 ── three ideas drop from the gate and join in one braid
  tl.tween(ideas, 1, { at: v.on(6, 'bounded') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ideas, 2, { at: v.on(6, 'eligible') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ideas, 3, { at: v.on(6, 'live') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(eligible, 1, { at: v.on(6, 'recordings'), dur: 0.5, ease: ease.enter });

  // 7 ── the path sinks into a foundation; the form again: a quiet suggestion and a press of Tab
  const out6 = v.after(6, 'live') + 1.6;
  for (const c of [faster, chosen, notPassed, eligible]) tl.tween(c, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(ideas, 4, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(labelsOp, 0, { at: v.on(6, 'joins') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(found, 1, { at: out6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(big, 1, { at: out6 + 0.6, dur: 0.9, ease: ease.enter });
  tl.tween(key, 2, { at: out6 + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(bHalo, 1, { at: v.on(7, 'quiet') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(quiet, 1, { at: v.on(7, 'quiet') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pressT, 1, { at: v.on(7, 'press'), dur: 0.5, ease: ease.enter });
  const tTab = v.on(7, 'Tab');
  tl.tween(bPress, 1, { at: tTab, dur: 0.1, ease: ease.enter });
  tl.tween(bPress, 0, { at: tTab + 0.12, dur: 0.3, ease: ease.move });
  tl.tween(bRing, BR.name, { at: tTab + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bHalo, 0, { at: tTab + 0.6, dur: 0.7, ease: ease.move });
  tl.tween(under, 1, { at: v.on(7, 'underneath') - 0.1, dur: 1.4, ease: ease.move });

  return {
    tl, flow, cam, g, rows, rowsOut, mini, mHalo, mHaloOp, predicts, pRing, pRingOp, choiceTags, tick, cross, pill, fRing,
    fRingOp, key, keyPress, gauge, lock, l2out, plan, tools, toolsOut, card, fallback, cardOut, gate, faster, chosen,
    notPassed, ideas, eligible, found, labelsOp, road, big, bHalo, bRing, bPress, quiet, pressT, under,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
const ROWS = ['one limited site', 'a few workflows', 'simple ranking baseline'];
const TOOLS = [
  { t: 'Qwen = the local model', w: 300 },
  { t: 'record · train · evaluate', w: 316 },
  { t: 'each piece inspectable', w: 296 },
];
const IDEAS = [
  { t: 'bounded decisions', x: 250 },
  { t: 'eligible recordings', x: 560 },
  { t: 'live browser loop', x: 870 },
];

function Magnifier({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={s * 0.14} strokeLinecap="round">
      <circle cx={x - s * 0.1} cy={y - s * 0.1} r={s * 0.32} />
      <line x1={x + s * 0.13} y1={y + s * 0.13} x2={x + s * 0.4} y2={y + s * 0.4} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const flow = s.get(sc.flow);
  const g = s.get(sc.g);
  const found = s.get(sc.found);
  const labelsOp = s.get(sc.labelsOp);
  const rows = s.get(sc.rows);
  const rowsOut = 1 - s.get(sc.rowsOut);
  const mini = s.get(sc.mini) * (1 - s.get(sc.l2out));
  const tools = s.get(sc.tools);
  const toolsOut = 1 - s.get(sc.toolsOut);
  const card = s.get(sc.card);
  const cardOut = 1 - s.get(sc.cardOut);
  const gate = s.get(sc.gate);
  const ideas = s.get(sc.ideas);
  const keyV = s.get(sc.key);
  const l2out = 1 - s.get(sc.l2out);
  const under = s.get(sc.under);
  const big = s.get(sc.big);

  // light that runs along the grown ribbon
  const lights = g > 0.2 ? [0, 1, 2, 3, 4, 5, 6].map((i) => ((flow * 0.32 + i * 0.86) % 6) * (g / 6)) : [];

  const cam = s.get(sc.cam);
  /** fade a centred label out before the edge of the stage would cut it */
  const inView = (x: number, text: string, size: number) => {
    const sx = 640 + (x - cam.x) * cam.k;
    const hw = (text.length * size * 0.56 * cam.k) / 2;
    return clamp(Math.min(sx - hw - 30, 1250 - sx - hw) / 30);
  };
  const dy = found * 92;
  const sh = 1 - found * 0.06;
  return (
    <g>
      <FormDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-rib`} gradientUnits="userSpaceOnUse" x1={90} y1={0} x2={1165} y2={0}>
          <stop offset="0" stopColor="#115e59" />
          <stop offset="0.55" stopColor="#14b8a6" />
          <stop offset="1" stopColor="#5eead4" />
        </linearGradient>
        <radialGradient id={`${ID}-node`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ccfbf1" />
          <stop offset="0.5" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#0f766e" />
        </radialGradient>
        <radialGradient id={`${ID}-light`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Camera {...cam}>
        {/* ── the ribbon, its stages and the gate (sinks into a foundation at the end) ── */}
        <g transform={`translate(640 ${360 + dy}) scale(${sh}) translate(-640 -360)`}>
          {/* the planned road, not yet lit */}
          <g opacity={s.get(sc.road)}>
            <path d={ROAD} fill="#22304a" stroke="#4f6282" strokeWidth={2} />
            {[1, 2, 3, 4, 5].map((i) => (
              <circle key={i} cx={P[i].x} cy={P[i].y} r={9 + i * 1.6} fill="#0b1220" stroke="#6b7c99" strokeWidth={3} />
            ))}
          </g>
          {g > 0.01 && (
            <g>
              <path d={ribbonD(g)} fill={TEALK} opacity={0.12 + 0.18 * under} transform="translate(0 10)" />
              <path d={ribbonD(g)} fill={`url(#${ID}-rib)`} stroke="#99f6e4" strokeOpacity={0.5} strokeWidth={1.5} />
              <path d={centreD(g)} fill="none" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={3} strokeLinecap="round" />
              {lights.map((u, i) => {
                const p = pointAt(u);
                return <circle key={i} cx={p.x} cy={p.y} r={widthAt(u) * 0.55 + 6 + under * 8} fill={`url(#${ID}-light)`} opacity={0.35 + 0.4 * under} />;
              })}
            </g>
          )}
          {/* the stages */}
          {[1, 2, 3, 4, 5].map((i) => {
            const p = clamp((g - i + 0.2) * 5);
            if (p <= 0) return null;
            const q = P[i];
            const r = 15 + i * 2.2;
            return (
              <g key={i}>
                <circle cx={q.x} cy={q.y} r={r * 2.1} fill={TEALK} opacity={0.12 * p} />
                <circle cx={q.x} cy={q.y} r={r * p} fill={`url(#${ID}-node)`} stroke="#f0fdfa" strokeWidth={3} />
                <Txt x={q.x} y={q.y - r - 18} size={26} anchor="middle" weight={700} color={INK} opacity={p * labelsOp * inView(q.x, NAMES[i], 26)}>
                  {NAMES[i]}
                </Txt>
              </g>
            );
          })}
          {/* the gate */}
          {gate > 0 && (
            <g opacity={clamp(gate * 2)}>
              {(() => {
                const top = lerp(GATE.bottom, GATE.top, gate);
                const x0 = GATE.x - GATE.w / 2;
                const x1 = GATE.x + GATE.w / 2;
                return (
                  <g>
                    <path
                      d={`M${x0} ${GATE.bottom} V${top + 40} Q${x0} ${top} ${GATE.x} ${top} Q${x1} ${top} ${x1} ${top + 40} V${GATE.bottom}`}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth={14}
                      strokeLinejoin="round"
                    />
                    <path
                      d={`M${x0} ${GATE.bottom} V${top + 40} Q${x0} ${top} ${GATE.x} ${top} Q${x1} ${top} ${x1} ${top + 40} V${GATE.bottom}`}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth={4}
                      strokeLinejoin="round"
                      transform="translate(3 3)"
                      opacity={0.6}
                    />
                    {/* the meter: empty, nothing measured yet */}
                    <rect x={GATE.x - 13} y={top + 46} width={26} height={Math.max(0, GATE.bottom - top - 70)} rx={13} fill="#0b1220" stroke="#94a3b8" strokeWidth={2.5} />
                  </g>
                );
              })()}
            </g>
          )}
        </g>

        {/* ── line 0: three plain things under a narrow baseline ── */}
        {rows > 0 && rowsOut > 0 &&
          ROWS.map((t, i) => {
            const p = clamp(rows - i) * rowsOut;
            if (p <= 0) return null;
            const x = lerp(P[1].x, 232, clamp(rows - i));
            const y = 244 + i * 40;
            return (
              <g key={t} opacity={p}>
                <circle cx={x} cy={y - 6} r={6} fill={TEALK} />
                <Txt x={x + 18} y={y} size={19} color={INK} weight={600}>
                  {t}
                </Txt>
              </g>
            );
          })}

        {/* ── lines 1–2: the small page ── */}
        {mini > 0 && (
          <g opacity={mini}>
            <FormCard id={ID} x={MINI.x} y={MINI.y} k={MINI.k} bare sheen={flow / 12} />
            <Halo r={s.get(sc.mHalo)} opacity={s.get(sc.mHaloOp)} flow={flow} k={0.55} />
            <FocusRing r={s.get(sc.pRing)} opacity={s.get(sc.pRingOp)} k={0.55} color={GREEN} />
            <FocusRing r={s.get(sc.fRing)} opacity={s.get(sc.fRingOp)} k={0.55} />
          </g>
        )}
        <Txt x={MINI.x} y={MINI.y - 16} size={19} color={VIOLET_LIT} weight={600} opacity={s.get(sc.predicts) * mini}>
          predicts · moves nothing
        </Txt>
        {s.get(sc.choiceTags) > 0 && (
          <g opacity={s.get(sc.choiceTags) * mini}>
            <Swatch x={MINI.x + 290} y={MINI.y + 40} kind="dashed" color={VIOLET} p={0.6} />
            <Txt x={MINI.x + 320} y={MINI.y + 46} size={19} color={VIOLET_LIT} weight={600}>
              model's choice
            </Txt>
            <Swatch x={MINI.x + 290} y={MINI.y + 74} kind="solid" color={GREEN} p={0.6} />
            <Txt x={MINI.x + 320} y={MINI.y + 80} size={19} color={GREEN} weight={600}>
              person's choice
            </Txt>
            <Txt x={MINI.x + 290} y={MINI.y + 176} size={16} color={DIM}>
              an example
            </Txt>
          </g>
        )}
        {s.get(sc.tick) > 0 && (
          <path
            d={`M${MINI.x + 296} ${MINI.y + 120} l10 11 l20 -24`}
            fill="none"
            stroke={GREEN}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={clamp(s.get(sc.tick)) * mini}
          />
        )}
        {s.get(sc.cross) > 0 && (
          <path
            d={`M${MINI.x + 346} ${MINI.y + 108} l20 20 M${MINI.x + 366} ${MINI.y + 108} l-20 20`}
            fill="none"
            stroke={ROSE}
            strokeWidth={5}
            strokeLinecap="round"
            opacity={clamp(s.get(sc.cross)) * mini}
          />
        )}
        {/* a suggestion */}
        {s.get(sc.pill) > 0 && (
          <g opacity={s.get(sc.pill) * mini}>
            <rect x={MINI.x + 150} y={MINI.y - 38} width={128} height={30} rx={15} fill="#1b1533" stroke={VIOLET} strokeWidth={2} />
            <Txt x={MINI.x + 214} y={MINI.y - 17} size={17} anchor="middle" color={VIOLET_LIT} weight={600}>
              a suggestion
            </Txt>
          </g>
        )}
        {/* opt-in focus: Tab */}
        <Keycap x={S4KEY.x} y={S4KEY.y} w={84} h={64} label="Tab" size={26} press={s.get(sc.keyPress)} opacity={clamp(keyV) * l2out} glow={s.get(sc.keyPress)} />
        {/* does it help? measure it — no number yet */}
        {s.get(sc.gauge) > 0 && (
          <g opacity={s.get(sc.gauge) * l2out}>
            <path d={`M${GX - 56} ${GY} A 56 56 0 0 1 ${GX + 56} ${GY}`} fill="none" stroke="#334155" strokeWidth={16} strokeLinecap="round" />
            <path d={`M${GX - 56} ${GY} A 56 56 0 0 1 ${GX + 56} ${GY}`} fill="none" stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" />
            <Txt x={GX} y={GY + 34} size={19} anchor="middle" color={INK} weight={600}>
              does it help?
            </Txt>
            <Txt x={GX} y={GY + 58} size={19} anchor="middle" color={INK} weight={600}>
              measure it
            </Txt>
          </g>
        )}
        {s.get(sc.lock) > 0 && (
          <g opacity={clamp(s.get(sc.lock)) * l2out}>
            <path d={`M${GX - 9} ${GY - 18} v-9 a9 9 0 0 1 18 0 v9`} fill="none" stroke={AMBER} strokeWidth={3} />
            <rect x={GX - 14} y={GY - 20} width={28} height={22} rx={5} fill={AMBER} />
            <Txt x={GX} y={GY - 76} size={17} anchor="middle" color={AMBER} weight={700}>
              evidence first
            </Txt>
          </g>
        )}

        {/* ── line 3: the tools alongside ── */}
        <Txt x={140} y={212} size={22} color={AMBER} weight={600} opacity={s.get(sc.plan)}>
          this project's plan:
        </Txt>
        {tools > 0 && toolsOut > 0 &&
          TOOLS.map((t, i) => {
            const p = clamp(tools - i) * toolsOut;
            if (p <= 0) return null;
            const x = 140 + TOOLS.slice(0, i).reduce((a, b) => a + b.w + 26, 0);
            const y = 240 + (1 - clamp(tools - i)) * 24;
            return (
              <g key={t.t} opacity={p}>
                <rect x={x} y={y} width={t.w} height={50} rx={25} fill="#0f1f1e" stroke={TEALK} strokeWidth={2} />
                <Txt x={x + 22} y={y + 33} size={23} color={INK} weight={600}>
                  {t.t}
                </Txt>
                <g opacity={clamp(tools - 2)}>
                  <circle cx={x + t.w - 2} cy={y + 4} r={17} fill="#0b1220" stroke={TEALK} strokeWidth={2} />
                  <Magnifier x={x + t.w - 2} y={y + 4} s={22} color={TEALK} />
                </g>
              </g>
            );
          })}

        {/* ── line 4: the checked runner ── */}
        {card > 0 && cardOut > 0 && (
          <g opacity={clamp(card) * cardOut}>
            <rect x={850} y={146} width={290} height={150} rx={16} fill="#0b1220" fillOpacity={0.85} stroke="#64748b" strokeWidth={1.5} />
            <Txt x={870} y={182} size={19} color={INK} weight={600}>
              instructions
            </Txt>
            <g opacity={clamp(card - 1)}>
              <path d={`M${990} ${176} h26 m-8 -7 l8 7 l-8 7`} fill="none" stroke={TEALK} strokeWidth={3} strokeLinecap="round" />
              <Txt x={1026} y={182} size={19} color={INK} weight={600}>
                outcomes
              </Txt>
              <Txt x={1026} y={206} size={19} color={GREEN} weight={600}>
                observed
              </Txt>
            </g>
            <g opacity={s.get(sc.fallback)}>
              <rect x={866} y={226} width={258} height={56} rx={12} fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" />
              <Txt x={880} y={250} size={17} color={DIM} weight={600}>
                large-model fallback
              </Txt>
              <Txt x={880} y={272} size={17} color={DIM}>
                only if enabled
              </Txt>
              <Toggle x={1062} y={254} on={0} w={46} />
            </g>
          </g>
        )}

        {/* ── line 5: what the gate asks ── */}
        <Txt x={GATE.x + GATE.w / 2 + 4} y={118} size={34} anchor="end" color={INK} weight={700} opacity={s.get(sc.faster)}>
          faster tasks
        </Txt>
        <Txt x={GATE.x + GATE.w / 2 + 4} y={152} size={25} anchor="end" color={TEALK} weight={600} opacity={s.get(sc.chosen)}>
          reliability chosen in advance
        </Txt>
        <Txt x={GATE.x + GATE.w / 2 + 4} y={GATE.bottom + 52} size={24} anchor="end" color={AMBER} weight={700} opacity={s.get(sc.notPassed)}>
          gate: not passed
        </Txt>

        {/* ── line 6: three ideas join in one braid ── */}
        {ideas > 0 && ideas < 4 && (
          <g opacity={ideas <= 3 ? 1 : 4 - ideas}>
            {(() => {
              // the braid: two interlaced strands from the gate, drawn as far as the ideas have travelled
              const n = Math.min(3, ideas);
              const last = Math.max(0, Math.ceil(n) - 1);
              const xEnd = lerp(GATE.x, IDEAS[last].x, clamp(n - last));
              const strand = (ph: number) => {
                const pts: string[] = [];
                for (let x = GATE.x; x >= xEnd; x -= 8) pts.push(`${x.toFixed(1)},${(BRAID_Y + 9 * Math.sin(x / 40 + ph + flow * 1.2)).toFixed(1)}`);
                return pts.length > 1 ? 'M' + pts.join(' L') : '';
              };
              return (
                <g>
                  <path d={strand(0)} fill="none" stroke={TEALK} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
                  <path d={strand(Math.PI)} fill="none" stroke="#99f6e4" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
                </g>
              );
            })()}
            {IDEAS.map((d, i) => {
              const p = clamp(ideas - i);
              if (p <= 0) return null;
              const x = lerp(GATE.x, d.x, p);
              const y = lerp(GATE.top + 40, BRAID_Y, Math.min(1, p * 1.4));
              const w = d.t.length * 14 + 44;
              return (
                <g key={d.t} opacity={clamp(p * 3)}>
                  <rect x={x - w / 2} y={y - 26} width={w} height={52} rx={26} fill="#0f1f1e" stroke={TEALK} strokeWidth={2.5} />
                  <Txt x={x} y={y + 9} size={25} anchor="middle" color={INK} weight={600}>
                    {d.t}
                  </Txt>
                </g>
              );
            })}
          </g>
        )}
        <Txt x={IDEAS[1].x} y={BRAID_Y + 58} size={22} anchor="middle" color={DIM} opacity={s.get(sc.eligible)}>
          eligible = allowed for learning
        </Txt>

        {/* ── line 7: the page again, on its foundation ── */}
        {big > 0 && (
          <g opacity={big} transform={`translate(0 ${(1 - big) * 30})`}>
            <FormCard id={`${ID}-big`} x={BIG.x} y={BIG.y} k={BIG.k} sheen={flow / 14} />
            <Halo r={BR.name} opacity={s.get(sc.bHalo)} flow={flow} k={0.85} />
            <FocusRing r={s.get(sc.bRing)} opacity={1} k={0.85} />
          </g>
        )}
        <FormDefs id={`${ID}-big`} />
        <Keycap x={KEY_END.x} y={KEY_END.y} w={150} h={112} label="Tab" size={42} press={s.get(sc.bPress)} opacity={clamp(keyV - 1)} glow={s.get(sc.bPress)} />
        {s.get(sc.quiet) > 0 && (
          <g opacity={s.get(sc.quiet)}>
            <Swatch x={790} y={98} kind="dashed" color={VIOLET} />
            <Txt x={842} y={110} size={32} color={VIOLET_LIT} weight={700}>
              a quiet suggestion
            </Txt>
          </g>
        )}
        <Txt x={KEY_END.x} y={KEY_END.y + 112} size={32} anchor="middle" color={TEALK} weight={700} opacity={s.get(sc.pressT)}>
          a press of Tab
        </Txt>
      </Camera>
    </g>
  );
}
export const vizScene = () => scene;
