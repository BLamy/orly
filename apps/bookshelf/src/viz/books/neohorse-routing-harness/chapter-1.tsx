// The Routing Harness, chapter 1: one user turn rides a route, is stamped three times, grows a tape, and closes into a
// prediction–action–outcome record that loops back to the next request.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Capsule,
  CastDefs,
  Cell,
  DIM,
  Glow,
  Head,
  INK,
  KIND_COLOR,
  RIGHT,
  RUNG_H,
  SOFT,
  TIERS,
  TIER_LIT,
  Txt,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  run,
  smooth,
  vis,
} from './cast';
import type { Kind } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'neohorse-routing-harness-1';
const on = voice.on;

// ── geometry ──
// line 0: the harness, four unnamed model blocks stacked; the route goes through the second-largest (index 2)
const FRAME = { x: 420, y: 150, w: 540, h: 340 };
const BLOCKS = [
  { w: 140, h: 44 },
  { w: 320, h: 80 },
  { w: 240, h: 64 },
  { w: 190, h: 54 },
];
const BLOCK_Y: number[] = [];
{
  let y = 185;
  for (const b of BLOCKS) {
    BLOCK_Y.push(y);
    y += b.h + 14;
  }
}
const BX = 690; // stack centre
const ROUTE_Y = BLOCK_Y[2] + BLOCKS[2].h / 2;
const BLOCK_TONE = ['#3b4658', '#465469', '#516079', '#3f4b5e'];

// lines 1–2: the dial, then the rungs
const DIAL = { cx: 720, cy: 450, r0: 120, r1: 215 };
const RUNG = (k: number, mini: number) => {
  const cx = lerp(520 + 130 * k, 560 + 80 * k, mini);
  const w = lerp(110, 66, mini);
  const base = lerp(470, 215, mini);
  const h = lerp(270, 112, mini) * RUNG_H[k];
  return { cx, w, base, h, top: base - h };
};
const MEANING = ['bounded', 'default', 'multi-step', 'maximum'];
const N_ARC = 14;
function sectorPts(k: number): [number, number][] {
  const pad = 0.025;
  const a0 = Math.PI + (k * Math.PI) / 4 + pad;
  const a1 = Math.PI + ((k + 1) * Math.PI) / 4 - pad;
  const pts: [number, number][] = [];
  for (let i = 0; i < N_ARC; i++) {
    const a = lerp(a0, a1, i / (N_ARC - 1));
    pts.push([DIAL.cx + DIAL.r1 * Math.cos(a), DIAL.cy + DIAL.r1 * Math.sin(a)]);
  }
  for (let i = 0; i < N_ARC; i++) {
    const a = lerp(a1, a0, i / (N_ARC - 1));
    pts.push([DIAL.cx + DIAL.r0 * Math.cos(a), DIAL.cy + DIAL.r0 * Math.sin(a)]);
  }
  return pts;
}
function rungPts(k: number, mini: number): [number, number][] {
  const r = RUNG(k, mini);
  const pts: [number, number][] = [];
  for (let i = 0; i < N_ARC; i++) pts.push([r.cx - r.w / 2 + (r.w * i) / (N_ARC - 1), r.top]);
  for (let i = 0; i < N_ARC; i++) pts.push([r.cx + r.w / 2 - (r.w * i) / (N_ARC - 1), r.base]);
  return pts;
}
const SECTORS = [0, 1, 2, 3].map(sectorPts);
const morphPath = (a: [number, number][], b: [number, number][], u: number) =>
  `M${a.map((p, i) => `${lerp(p[0], b[i][0], u).toFixed(1)},${lerp(p[1], b[i][1], u).toFixed(1)}`).join('L')}Z`;
const needleAngle = (t: number) => Math.PI + ((t + 0.5) / 4) * Math.PI;

// the four inputs to the router
const INPUTS = [
  { word: 'request', x: 400, y: 410, fx: 150, fy: 340 },
  { word: 'recent dialogue', x: 545, y: 190, fx: 545, fy: -60 },
  { word: 'earlier routes', x: 900, y: 190, fx: 900, fy: -60 },
  { word: 'execution state', x: 1060, y: 410, fx: 1360, fy: 410 },
];

// lines 3+: the record strip
const STRIP_Y = 372;
const CH = 100; // cell height on the strip
const CAP = { x: 115, w: 150, h: 96 };
const BOX_X = [250, 358, 466];
const BOX_W = 96;
const BOX_H = 100;
const STAMP_TIER = [1, 3, 2];
const STAMP_NAME = ['predicted', 'adjusted', 'served'];
const TAPE: Kind[] = ['reasoning', 'tool', 'result', 'reasoning', 'tool', 'retry', 'answer'];
const TAPE_X0 = 535;
const CELL_LABEL: [number, string, 'above' | 'below'][] = [
  [0, 'reasoning', 'below'],
  [1, 'tool call', 'above'],
  [2, 'result', 'below'],
  [5, 'retry', 'above'],
  [6, 'answer', 'below'],
];
const EARLIER: Kind[] = ['reasoning', 'tool', 'result', 'reasoning', 'answer'];
const EARLY_Y = 205;
const EARLY_X0 = 215;
const OUT_X = 1179; // outcome chip centre

// line 6: the whole trajectory
const TRAJ_N = 9;
const TRAJ_W = 110;
const TRAJ_X0 = 89;
const TRAJ_Y = 170;
const TRAJ_MARKS: Kind[][] = Array.from({ length: TRAJ_N }, (_, i) =>
  (['reasoning', 'tool', 'result', 'answer', 'tool', 'reasoning'] as Kind[]).filter((_, j) => (i * 7 + j * 3) % 4 !== 0).slice(0, 4),
);
const trajX = (i: number) => TRAJ_X0 + i * (TRAJ_W + 14);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const capIn = run(tl, 'capIn', 0, 0.9, ease.enter);
  const frame = vis(tl, 'frame', on(0, 'harness'), voice.at(1), 0.6, 0.6);
  const blocks = tl.channel('blocks', 0);
  tl.tween(blocks, 1, { at: on(0, 'different'), dur: 1.0, ease: ease.enter });
  tl.tween(blocks, 0, { at: voice.at(1), dur: 0.7, ease: ease.move });
  const which = vis(tl, 'which', on(0, 'models'), voice.at(1), 0.5, 0.4);
  const route = run(tl, 'route', on(0, 'route'), 1.0, ease.draw);
  const tail = run(tl, 'tail', on(0, 'matter'), 1.3, ease.draw);
  const kept = vis(tl, 'kept', on(0, 'long'), voice.at(1), 0.5, 0.5);
  const routeOut = vis(tl, 'routeOut', 0, voice.at(1), 0.01, 0.6);

  // capsule position: line 0 at x 200, y 340; lines 1–2 at x 150; line 3+ on the strip
  const capPos = tl.channel('capPos', [200, 340, 170, 84] as number[]);
  tl.tween(capPos, [150, 340, 170, 84], { at: voice.at(1), dur: 0.9, ease: ease.move });
  tl.tween(capPos, [CAP.x, STRIP_Y, CAP.w, CAP.h], { at: voice.at(3), dur: 1.0, ease: ease.move });

  // line 1: dial and inputs
  const dial = vis(tl, 'dial', on(1, 'router'), undefined, 0.8);
  const demand = vis(tl, 'demand', on(1, 'capability'), on(2, 'four'), 0.5, 0.5);
  const inputs = tl.channel('inputs', [0, 0, 0, 0] as number[]);
  const inAt = [on(1, 'request'), on(1, 'recent'), on(1, 'earlier'), on(1, 'available')];
  inAt.forEach((at, i) => {
    const v = [0, 0, 0, 0].map((_, j) => (j <= i ? 1 : 0));
    tl.tween(inputs, v, { at, dur: 0.7, ease: ease.move });
  });
  const absorb = run(tl, 'absorb', voice.end(1) + 0.15, 0.7, ease.move);
  const swing = run(tl, 'swing', on(1, 'execution') + 0.1, 1.6, ease.linear);

  // line 2: morph into rungs; marker; policy knobs
  const morph = run(tl, 'morph', on(2, 'four'), 1.2, ease.move);
  const meanings = tl.channel('meanings', [0, 0, 0, 0] as number[]);
  tl.tween(meanings, [1, 0, 0, 0], { at: on(2, 'bounded'), dur: 0.5, ease: ease.enter });
  tl.tween(meanings, [1, 1, 1, 0], { at: on(2, 'work'), dur: 0.6, ease: ease.enter });
  tl.tween(meanings, [1, 1, 1, 1], { at: on(2, 'maximum'), dur: 0.5, ease: ease.enter });
  tl.tween(meanings, [0, 0, 0, 0], { at: voice.at(3), dur: 0.6, ease: ease.move });
  const mark = tl.channel('mark', 1.4);
  tl.tween(mark, 0, { at: on(2, 'bounded'), dur: 0.55, ease: ease.move });
  tl.tween(mark, 3, { at: on(2, 'maximum'), dur: 0.9, ease: ease.move });
  tl.tween(mark, 1, { at: on(2, 'while'), dur: 0.8, ease: ease.move });
  const policy = vis(tl, 'policy', on(2, 'policy'), voice.at(3), 0.5, 0.6);
  const knobs = tl.channel('knobs', [0, 0, 0, 0] as number[]);
  const knobAt = [on(2, 'risk'), on(2, 'pressure'), on(2, 'failure'), on(2, 'service')];
  knobAt.forEach((at, i) => {
    tl.tween(knobs, [0, 0, 0, 0].map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.5, ease: ease.pop });
  });
  const nudge = tl.channel('nudge', 0);
  knobAt.forEach((at) => {
    tl.tween(nudge, 0.35, { at: at + 0.05, dur: 0.25, ease: ease.move });
    tl.tween(nudge, 0, { at: at + 0.32, dur: 0.35, ease: ease.move });
  });

  // line 3: rungs to the top, three stamps
  const mini = run(tl, 'mini', voice.at(3), 1.0, ease.move);
  const stampAt = [on(3, 'raw'), on(3, 'policy') + 0.35, on(3, 'actually') + 0.3];
  tl.tween(mark, 3, { at: on(3, 'policy'), dur: 0.55, ease: ease.move });
  tl.tween(mark, 2, { at: on(3, 'actually'), dur: 0.5, ease: ease.move });
  const stamps = tl.channel('stamps', [0, 0, 0] as number[]);
  stampAt.forEach((at, i) => tl.tween(stamps, [0, 0, 0].map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.75, ease: ease.move }));
  const facts = run(tl, 'facts', on(3, 'three'), 1.0, ease.linear);
  const example = vis(tl, 'example', stampAt[0] + 0.5, undefined, 0.5);
  const rungsOut = vis(tl, 'rungsOut', 0, voice.at(4), 0.01, 0.6);
  const stampNames = vis(tl, 'stampNames', stampAt[0] + 0.4, on(7, 'prediction'), 0.01, 0.5);

  // line 4: the tape grows out of the turn
  const cellAt = [on(4, 'reasoning'), on(4, 'tool'), on(4, 'observations'), on(4, 'observations') + 0.25, on(4, 'observations') + 0.5, on(4, 'recovery'), on(4, 'visible')];
  const cells = tl.channel('cells', TAPE.map(() => 0));
  cellAt.forEach((at, i) => tl.tween(cells, TAPE.map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.5, ease: ease.enter }));
  const cellLabels = vis(tl, 'cellLabels', on(4, 'reasoning'), voice.at(5), 0.01, 0.5);
  const failX = vis(tl, 'failX', on(4, 'recovery'), voice.at(5), 0.4, 0.5);

  // line 5: the earlier turn
  const early = vis(tl, 'early', voice.at(5), voice.at(6), 0.9, 0.7);
  const thisTurn = run(tl, 'thisTurn', voice.at(5), 0.6, ease.move);
  const ties = run(tl, 'ties', on(5, 'stays'), 1.0, ease.draw);
  const keptLbl = vis(tl, 'keptLbl', on(5, 'stays'), voice.at(6), 0.5, 0.5);
  const greyOut = run(tl, 'greyOut', on(5, 'reasoning#2'), 0.6, ease.move);
  const drop = run(tl, 'drop', on(5, 'omitted'), 0.9, ease.move);
  const leftOut = vis(tl, 'leftOut', on(5, 'omitted') + 0.3, voice.at(6), 0.5, 0.5);
  const context = run(tl, 'context', on(5, 'visible'), 1.6, ease.linear);

  // line 6: provenance
  const gloss = vis(tl, 'gloss', on(6, 'provenance'), voice.at(7), 0.5, 0.6);
  const traj = vis(tl, 'traj', on(6, 'linked'), voice.at(7), 0.9, 0.7);
  const thread1 = run(tl, 'thread1', on(6, 'linked'), 1.2, ease.draw);
  const sub = vis(tl, 'sub', on(6, 'local'), voice.at(7), 0.6, 0.7);
  const thread2 = run(tl, 'thread2', on(6, 'local'), 1.0, ease.draw);

  // line 7: one record
  const heads = tl.channel('heads', [0, 0, 0] as number[]);
  tl.tween(heads, [1, 0, 0], { at: on(7, 'prediction'), dur: 0.5, ease: ease.enter });
  tl.tween(heads, [1, 1, 0], { at: on(7, 'action'), dur: 0.5, ease: ease.enter });
  tl.tween(heads, [1, 1, 1], { at: on(7, 'outcome'), dur: 0.5, ease: ease.enter });
  const pack = run(tl, 'pack', on(7, 'and'), 0.8, ease.move);
  const outChip = vis(tl, 'outChip', on(7, 'outcome'), undefined, 0.5);
  const click = vis(tl, 'click', on(7, 'line'), undefined, 0.5);
  const sweep = run(tl, 'sweep', on(7, 'filtered'), 1.1, ease.move);
  const flat = vis(tl, 'flat', on(7, 'flattened'), undefined, 0.5);
  const push = run(tl, 'push', voice.end(7) + 0.1, 0.8, ease.move);

  // line 8: the loop
  const loop = run(tl, 'loop', on(8, 'flywheel'), 1.6, ease.draw);
  const fresh = vis(tl, 'fresh', on(8, 'serving'), undefined, 0.6);
  const title = vis(tl, 'title', on(8, 'creates'), undefined, 0.6);
  const unders = tl.channel('unders', [0, 0, 0] as number[]);
  tl.tween(unders, [1, 0, 0], { at: on(8, 'what'), dur: 0.5, ease: ease.enter });
  tl.tween(unders, [1, 1, 0], { at: on(8, 'what#2'), dur: 0.5, ease: ease.enter });
  tl.tween(unders, [1, 1, 1], { at: on(8, 'what#3'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, capIn, frame, blocks, which, route, tail, kept, routeOut, capPos, dial, demand, inputs, absorb, swing,
    morph, meanings, mark, policy, knobs, nudge, mini, stamps, facts, example, rungsOut, stampNames, cells, cellLabels,
    failX, early, thisTurn, ties, keptLbl, greyOut, drop, leftOut, context, gloss, traj, thread1, sub, thread2, heads,
    pack, outChip, click, sweep, flat, push, loop, fresh, title, unders,
  };
}
const scene = buildScene();

const cellGeo = (i: number, pack: number) => {
  const w = lerp(92, 80, pack);
  const x = TAPE_X0 + i * lerp(100, 84, pack);
  return { x, w };
};

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const T = life * voice.duration;
  const [cx, cy, cw, ch] = s.get(scene.capPos);
  const capIn = s.get(scene.capIn);
  const capX = lerp(-140, cx, capIn);

  // line 0
  const frame = s.get(scene.frame);
  const blocks = s.get(scene.blocks);
  const routeU = s.get(scene.route);
  const tailU = s.get(scene.tail);
  const routeOut = s.get(scene.routeOut);

  // dial / rungs
  const dial = s.get(scene.dial);
  const morph = s.get(scene.morph);
  const mini = s.get(scene.mini);
  const rungsOut = s.get(scene.rungsOut);
  const meanings = s.get(scene.meanings);
  const inputs = s.get(scene.inputs);
  const absorb = s.get(scene.absorb);
  const swing = s.get(scene.swing);
  const wob = (1 - Math.exp(-4 * swing) * Math.cos(10 * swing)) / (1 - Math.exp(-4) * Math.cos(10));
  const needleT = -0.5 + 1.9 * wob + (swing >= 1 ? 0.03 * Math.sin(T * 2.2) : 0);
  const mark = s.get(scene.mark) + s.get(scene.nudge);
  const stamps = s.get(scene.stamps);
  const pack = s.get(scene.pack);
  const click = s.get(scene.click);

  // marker position on the rungs
  const mk = Math.max(0, Math.min(3, mark));
  const k0 = Math.min(2, Math.floor(mk));
  const fr = mk - k0;
  const ra = RUNG(k0, mini);
  const rb = RUNG(k0 + 1, mini);
  const markX = lerp(ra.cx, rb.cx, fr);
  const markTop = lerp(ra.top, rb.top, fr);
  const markY = markTop - lerp(56, 22, mini);

  const cells = s.get(scene.cells);
  const early = s.get(scene.early);
  const greyOut = s.get(scene.greyOut);
  const drop = s.get(scene.drop);
  const context = s.get(scene.context);
  const ties = s.get(scene.ties);
  const traj = s.get(scene.traj);
  const t1 = s.get(scene.thread1);
  const t2 = s.get(scene.thread2);
  const sub = s.get(scene.sub);
  const heads = s.get(scene.heads);
  const sweep = s.get(scene.sweep);
  const flat = s.get(scene.flat);
  const push = s.get(scene.push);
  const loop = s.get(scene.loop);
  const fresh = s.get(scene.fresh);
  const unders = s.get(scene.unders);
  const outChip = s.get(scene.outChip);

  const stripOn = stamps[0] > 0 || cells[0] > 0;
  const recordX0 = 36;
  const recordX1 = 1240;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />

      {/* ── line 0: harness frame and four model blocks ── */}
      {frame > 0.01 && (
        <g opacity={frame}>
          <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME.h} rx={28} fill="#121926" stroke="#5b6a82" strokeWidth={3} />
          <rect x={FRAME.x + 10} y={FRAME.y + 10} width={FRAME.w - 20} height={FRAME.h - 20} rx={20} fill="none" stroke="#2c3647" strokeWidth={1.5} />
          <Txt x={FRAME.x + 4} y={FRAME.y - 26} size={32} anchor="start" weight={700}>harness</Txt>
        </g>
      )}
      {blocks > 0.01 &&
        BLOCKS.map((b, i) => {
          const u = clamp01(blocks * 1.6 - i * 0.2);
          if (u <= 0) return null;
          const hh = b.h * smooth(u);
          const y = BLOCK_Y[i] + (b.h - hh) / 2;
          const chosen = i === 2 ? clamp01(routeU * 2 - 0.6) : 0;
          return (
            <g key={i} opacity={Math.min(1, u * 1.5)}>
              <rect x={BX - b.w / 2} y={y + 6} width={b.w} height={hh} rx={12} fill="#000" opacity={0.35} />
              <rect x={BX - b.w / 2} y={y} width={b.w} height={hh} rx={12} fill={mix(BLOCK_TONE[i], '#7a5326', chosen)} stroke={mix('#7d8ba3', AMBER_LIT, chosen)} strokeWidth={2.5} />
              <rect x={BX - b.w / 2 + 8} y={y + 4} width={b.w - 16} height={Math.max(2, hh * 0.18)} rx={4} fill="#fff" opacity={0.12} />
              {Array.from({ length: Math.floor(b.w / 26) }, (_, j) => (
                <circle key={j} cx={BX - b.w / 2 + 18 + j * 26} cy={y + hh * 0.62} r={3.2} fill="#cfd8e6" opacity={0.25 + 0.5 * chosen} />
              ))}
            </g>
          );
        })}
      <Txt x={FRAME.x + FRAME.w - 16} y={FRAME.y + 34} size={26} anchor="end" color={SOFT} opacity={s.get(scene.which)}>
        which model?
      </Txt>
      {routeU > 0.01 && routeOut > 0.01 && (
        <g opacity={routeOut}>
          <path
            d={`M${capX + 85},340 C 420,340 470,${ROUTE_Y} ${BX - BLOCKS[2].w / 2},${ROUTE_Y} L ${FRAME.x + FRAME.w},${ROUTE_Y}`}
            fill="none"
            stroke={AMBER_LIT}
            strokeWidth={6}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${routeU} 1`}
          />
          {tailU > 0.01 && (
            <>
              <line x1={FRAME.x + FRAME.w} y1={ROUTE_Y} x2={lerp(FRAME.x + FRAME.w, 1222, tailU)} y2={ROUTE_Y} stroke={AMBER_LIT} strokeWidth={4} strokeDasharray="14 10" strokeDashoffset={-T * 40} />
              <Head x={lerp(FRAME.x + FRAME.w, 1232, tailU)} y={ROUTE_Y} a={0} s={18} color={AMBER_LIT} />
            </>
          )}
          <Txt x={1100} y={ROUTE_Y - 40} size={26} color={AMBER_LIT} opacity={s.get(scene.kept)}>the route is kept</Txt>
        </g>
      )}

      {/* ── line 1: the dial; line 2: it opens into the four rungs ── */}
      {dial > 0.01 && rungsOut > 0.01 && (
        <g opacity={dial * rungsOut}>
          {morph < 0.99 && (
            <g opacity={1 - morph * 0.2}>
              <Glow uid={UID} x={DIAL.cx} y={DIAL.cy - 60} r={260} tone="white" opacity={0.5 * (1 - morph)} />
              {Array.from({ length: 33 }, (_, i) => {
                const a = Math.PI + (i / 32) * Math.PI;
                const r2 = DIAL.r1 + 12 + (i % 4 === 0 ? 12 : 5);
                return (
                  <line key={i} x1={DIAL.cx + (DIAL.r1 + 10) * Math.cos(a)} y1={DIAL.cy + (DIAL.r1 + 10) * Math.sin(a)} x2={DIAL.cx + r2 * Math.cos(a)} y2={DIAL.cy + r2 * Math.sin(a)} stroke={DIM} strokeWidth={2} opacity={(1 - morph) * dial} />
                );
              })}
            </g>
          )}
          {TIERS.map((c, k) => {
            const lit = Math.max(0, 1 - Math.abs(mk - k)) * morph;
            return (
              <g key={k}>
                <path d={morphPath(SECTORS[k], rungPts(k, mini), morph)} fill={`url(#${UID}-t-${k})`} stroke={mix(TIER_LIT[k], '#ffffff', lit * 0.7)} strokeWidth={2 + lit * 2} opacity={0.88 + 0.12 * lit} />
              </g>
            );
          })}
          {/* rung codes and meanings */}
          {morph > 0.5 &&
            TIERS.map((_, k) => {
              const r = RUNG(k, mini);
              const o = clamp01((morph - 0.5) * 2);
              return (
                <g key={k} opacity={o}>
                  <Txt x={r.cx} y={r.top + lerp(30, 19, mini)} size={lerp(32, 22, mini)} color="#12151c" weight={800} halo={false}>{`C${k}`}</Txt>
                  <Txt x={r.cx} y={r.top - 24} size={24} color={TIER_LIT[k]} opacity={meanings[k] * (1 - mini)}>{MEANING[k]}</Txt>
                </g>
              );
            })}
          {/* needle (dial) */}
          {morph < 0.95 && (
            <g opacity={1 - morph}>
              <line x1={DIAL.cx} y1={DIAL.cy} x2={DIAL.cx + (DIAL.r1 - 8) * Math.cos(needleAngle(needleT))} y2={DIAL.cy + (DIAL.r1 - 8) * Math.sin(needleAngle(needleT))} stroke="#f4f6fa" strokeWidth={7} strokeLinecap="round" />
              <circle cx={DIAL.cx} cy={DIAL.cy} r={22} fill="#1a2130" stroke="#f4f6fa" strokeWidth={4} />
              <circle cx={DIAL.cx} cy={DIAL.cy} r={7 + 3 * Math.sin(T * 3)} fill={AMBER_LIT} />
            </g>
          )}
          <Txt x={DIAL.cx} y={DIAL.cy + 50} size={30} weight={700} opacity={s.get(scene.demand)}>capability demand</Txt>
          {/* marker (rungs) */}
          {morph > 0.4 && (
            <g opacity={clamp01((morph - 0.4) * 2)}>
              <polygon points={`${markX - 16},${markY - 22} ${markX + 16},${markY - 22} ${markX},${markY}`} fill="#f4f6fa" stroke="#0a0e1a" strokeWidth={2} />
            </g>
          )}
        </g>
      )}
      {/* inputs fly into the router */}
      {dial > 0.01 &&
        absorb < 1 &&
        INPUTS.map((inp, i) => {
          const u = inputs[i];
          if (u <= 0.01) return null;
          const x = lerp(lerp(inp.fx, inp.x, u), DIAL.cx, absorb);
          const y = lerp(lerp(inp.fy, inp.y, u), DIAL.cy, absorb);
          const w = inp.word.length * 14.5 + 34;
          const o = Math.min(1, u * 2) * (1 - absorb);
          return (
            <g key={i} opacity={o}>
              {u > 0.95 && absorb < 0.05 && (
                <line x1={x} y1={y} x2={DIAL.cx} y2={DIAL.cy} stroke="#7d8ba3" strokeWidth={2} strokeDasharray="5 9" strokeDashoffset={-T * 30} opacity={0.6} />
              )}
              <rect x={x - w / 2} y={y - 24} width={w} height={48} rx={24} fill="#1c2433" stroke="#c3cbd8" strokeWidth={2} />
              <Txt x={x} y={y + 1} size={26} weight={650} halo={false}>{inp.word}</Txt>
            </g>
          );
        })}
      {/* policy knobs */}
      {s.get(scene.policy) > 0.01 && (
        <g opacity={s.get(scene.policy)}>
          <Txt x={1048} y={150} size={30} weight={700} color={WRONG} anchor="start">policy</Txt>
          {['risk', 'pressure', 'failure', 'service'].map((w, i) => {
            const u = s.get(scene.knobs)[i];
            if (u <= 0.01) return null;
            const y = 215 + i * 62;
            const a = -Math.PI / 2 + u * 2.2 + 0.15 * Math.sin(T * 1.7 + i);
            return (
              <g key={w} opacity={Math.min(1, u)}>
                <circle cx={1066} cy={y} r={20 * Math.min(1.1, u)} fill="#2a1d22" stroke={WRONG} strokeWidth={3} />
                <line x1={1066} y1={y} x2={1066 + 15 * Math.cos(a)} y2={y + 15 * Math.sin(a)} stroke="#ffd2cf" strokeWidth={3.5} strokeLinecap="round" />
                <Txt x={1100} y={y} size={26} anchor="start" color={INK}>{w}</Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* ── the record strip ── */}
      {stripOn && (
        <rect x={recordX0} y={STRIP_Y - 70} width={recordX1 - recordX0} height={140} rx={34} fill={`url(#${UID}-floor)`} stroke={mix('#2a3446', AMBER_LIT, click)} strokeWidth={2 + 2 * click} opacity={Math.max(stamps[0], cells[0]) } />
      )}
      {/* earlier turn (line 5) */}
      {early > 0.01 && (
        <g opacity={early} transform={`translate(0 ${(1 - early) * -40})`}>
          <rect x={recordX0} y={EARLY_Y - 48} width={EARLY_X0 + EARLIER.length * 100 + 10 - recordX0} height={96} rx={26} fill={`url(#${UID}-floor)`} stroke="#2a3446" strokeWidth={2} />
          <Capsule uid={UID} x={CAP.x} y={EARLY_Y} w={CAP.w} h={66} label="earlier turn" size={22} glow={0.3} />
          {EARLIER.map((k, i) => {
            const isR = k === 'reasoning';
            const x = EARLY_X0 + i * 100;
            const fall = isR ? drop : 0;
            return (
              <g key={i}>
                {isR && greyOut > 0.01 && <rect x={x} y={EARLY_Y - 38} width={92} height={76} rx={10} fill="none" stroke="#8592a6" strokeWidth={2} strokeDasharray="6 6" opacity={greyOut} />}
                <Cell uid={UID} x={x} y={EARLY_Y - 38 + fall * 70} w={92} h={76} kind={k} grey={isR ? greyOut : 0} opacity={1 - fall} lit={!isR ? bump(context) : 0} />
              </g>
            );
          })}
          <Txt x={EARLY_X0 + 46 + 150} y={EARLY_Y - 74} size={26} color={SOFT} opacity={s.get(scene.leftOut)}>left out</Txt>
        </g>
      )}
      {(s.get(scene.leftOut) > 0.01) && early > 0.01 && (
        <g opacity={s.get(scene.leftOut) * early}>
          <line x1={EARLY_X0 + 46} y1={EARLY_Y - 50} x2={EARLY_X0 + 120} y2={EARLY_Y - 66} stroke={DIM} strokeWidth={2} />
          <line x1={EARLY_X0 + 346} y1={EARLY_Y - 50} x2={EARLY_X0 + 272} y2={EARLY_Y - 66} stroke={DIM} strokeWidth={2} />
        </g>
      )}

      {/* the tape */}
      {TAPE.map((k, i) => {
        const u = cells[i];
        if (u <= 0.01) return null;
        const { x, w } = cellGeo(i, pack);
        const from = i === 0 ? cx : cellGeo(i - 1, pack).x;
        const xx = lerp(from, x, smooth(u));
        const filt = sweep > 0 && sweep < 1 ? bump(clamp01((sweep * 1300 + recordX0 - x) / 160)) : 0;
        return (
          <g key={i}>
            <Cell uid={UID} x={xx} y={STRIP_Y - CH / 2} w={w} h={CH} kind={k} opacity={Math.min(1, u * 1.6)} lit={filt} />
            {i === 4 && s.get(scene.failX) > 0.01 && (
              <g opacity={s.get(scene.failX)} stroke={WRONG} strokeWidth={5} strokeLinecap="round">
                <line x1={xx + w - 28} y1={STRIP_Y - 40} x2={xx + w - 10} y2={STRIP_Y - 22} />
                <line x1={xx + w - 10} y1={STRIP_Y - 40} x2={xx + w - 28} y2={STRIP_Y - 22} />
              </g>
            )}
          </g>
        );
      })}
      {CELL_LABEL.map(([i, word, side]) => {
        const o = Math.min(cells[i], s.get(scene.cellLabels));
        const { x, w } = cellGeo(i, pack);
        return (
          <Txt key={word} x={x + w / 2} y={side === 'above' ? STRIP_Y - 88 : STRIP_Y + 88} size={24} color={KIND_COLOR[TAPE[i]]} weight={700} opacity={o}>
            {word}
          </Txt>
        );
      })}
      {/* current-turn reasoning tied to its actions (line 5) */}
      {ties > 0.01 && s.get(scene.keptLbl) > 0.01 && (
        <g opacity={s.get(scene.keptLbl)}>
          {[0, 3].map((i) => {
            const a = cellGeo(i, 0);
            const b = cellGeo(i + 1, 0);
            const x0 = a.x + a.w / 2;
            const x1 = b.x + b.w / 2;
            return (
              <path key={i} d={`M${x0},${STRIP_Y + 56} C${x0},${STRIP_Y + 92} ${x1},${STRIP_Y + 92} ${x1},${STRIP_Y + 56}`} fill="none" stroke={RIGHT} strokeWidth={4} pathLength={1} strokeDasharray={`${ties} 1`} strokeLinecap="round" />
            );
          })}
          <Txt x={cellGeo(2, 0).x + 46} y={STRIP_Y + 96} size={28} color={RIGHT} weight={700}>kept</Txt>
        </g>
      )}

      {/* stamps: the record's three facts */}
      {[0, 1, 2].map((i) => {
        const u = stamps[i];
        if (u <= 0.01) return null;
        const k = STAMP_TIER[i];
        const r = RUNG(k, 1);
        const fx = r.cx;
        const fy = r.top + 18;
        const x = lerp(fx, BOX_X[i], smooth(u));
        const y = lerp(fy, STRIP_Y, smooth(u)) - Math.sin(Math.PI * u) * 50;
        const w = lerp(58, BOX_W, smooth(u));
        const h = lerp(36, BOX_H, smooth(u));
        const pulse = s.get(scene.facts) > 0 && s.get(scene.facts) < 1 ? bump(s.get(scene.facts)) : 0;
        const filt = sweep > 0 && sweep < 1 ? bump(clamp01((sweep * 1300 + recordX0 - (BOX_X[i] - 48)) / 160)) : 0;
        return (
          <g key={i}>
            <rect x={x - w / 2} y={y - h / 2 + 5} width={w} height={h} rx={12} fill="#000" opacity={0.35} />
            <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill={`url(#${UID}-t-${k})`} stroke={mix(TIER_LIT[k], '#ffffff', Math.max(pulse, filt))} strokeWidth={2.5 + 2 * Math.max(pulse, filt)} />
            <Txt x={x} y={y + 1} size={lerp(22, 36, smooth(u))} color="#12151c" weight={800} halo={false}>{`C${k}`}</Txt>
            <Txt x={BOX_X[i]} y={STRIP_Y - 88} size={22} color={SOFT} opacity={clamp01((u - 0.8) * 5) * s.get(scene.stampNames)}>{STAMP_NAME[i]}</Txt>
          </g>
        );
      })}
      <Txt x={BOX_X[1]} y={STRIP_Y + 86} size={21} color={DIM} weight={500} opacity={s.get(scene.example)}>an example</Txt>

      {/* outcome chip (line 7) */}
      {outChip > 0.01 && (
        <g opacity={outChip} transform={`translate(${OUT_X} ${STRIP_Y}) scale(${0.6 + 0.4 * outChip})`}>
          <rect x={-46} y={-50} width={92} height={100} rx={46} fill="#e9edf3" stroke="#ffffff" strokeWidth={3} />
          <circle cx={0} cy={0} r={13} fill="none" stroke="#12151c" strokeWidth={4} />
          <circle cx={0} cy={0} r={4} fill="#12151c" />
        </g>
      )}
      {/* filter bar */}
      {sweep > 0.01 && sweep < 0.99 && (
        <g>
          <rect x={recordX0 + sweep * 1204 - 5} y={STRIP_Y - 86} width={10} height={172} rx={5} fill="#f4f6fa" opacity={0.9} />
          <Glow uid={UID} x={recordX0 + sweep * 1204} y={STRIP_Y} r={90} tone="white" opacity={0.8} />
        </g>
      )}
      {/* headers */}
      <Txt x={BOX_X[1]} y={STRIP_Y - 110} size={32} weight={750} color={INK} opacity={heads[0]}>prediction</Txt>
      <Txt x={(cellGeo(0, 1).x + cellGeo(6, 1).x + 80) / 2} y={STRIP_Y - 110} size={32} weight={750} color={INK} opacity={heads[1]}>action</Txt>
      <Txt x={OUT_X} y={STRIP_Y - 110} size={32} weight={750} color={INK} opacity={heads[2]}>outcome</Txt>
      {/* under-labels (line 8) */}
      <Txt x={BOX_X[1]} y={STRIP_Y + 120} size={28} color={SOFT} opacity={unders[0]}>asked for</Txt>
      <Txt x={(cellGeo(0, 1).x + cellGeo(6, 1).x + 80) / 2} y={STRIP_Y + 120} size={28} color={SOFT} opacity={unders[1]}>ran</Txt>
      <Txt x={OUT_X} y={STRIP_Y + 120} size={28} color={SOFT} opacity={unders[2]}>happened</Txt>

      {/* prompt → answer card (line 7) */}
      {flat > 0.01 && push < 0.99 && (
        <g opacity={flat * (1 - push)} transform={`translate(${push * 380} 0)`}>
          <rect x={880} y={150} width={290} height={70} rx={14} fill="#2a303b" stroke="#6b7688" strokeWidth={2} />
          <Txt x={1025} y={186} size={28} color={SOFT} halo={false}>prompt → answer</Txt>
          <Txt x={862} y={186} size={26} color={DIM} anchor="end">too flat</Txt>
        </g>
      )}

      {/* provenance (line 6) */}
      {traj > 0.01 && (
        <g opacity={traj} transform={`translate(0 ${(1 - traj) * -30})`}>
          <Txt x={TRAJ_X0} y={TRAJ_Y - 50} size={28} anchor="start" weight={700}>whole trajectory</Txt>
          {Array.from({ length: TRAJ_N }, (_, i) => {
            const u = clamp01(traj * 1.8 - i * 0.08);
            const x = trajX(i);
            const me = i === 4;
            return (
              <g key={i} opacity={u}>
                <rect x={x} y={TRAJ_Y - 22} width={TRAJ_W} height={44} rx={22} fill={me ? `url(#${UID}-amber)` : '#253042'} stroke={me ? AMBER_LIT : '#4a5870'} strokeWidth={me ? 3 : 2} />
                {!me &&
                  TRAJ_MARKS[i].map((k, j) => <rect key={j} x={x + 18 + j * 20} y={TRAJ_Y - 8} width={14} height={16} rx={3} fill={KIND_COLOR[k]} opacity={0.75} />)}
              </g>
            );
          })}
        </g>
      )}
      {sub > 0.01 && (
        <g opacity={sub}>
          <path d={`M${trajX(3) + 4},${TRAJ_Y + 32} q0,14 14,14 L${trajX(4) + TRAJ_W / 2 - 14},${TRAJ_Y + 46} q14,0 14,14 q0,-14 14,-14 L${trajX(5) + TRAJ_W - 18},${TRAJ_Y + 46} q14,0 14,-14`} fill="none" stroke={SOFT} strokeWidth={3} />
          <Txt x={trajX(6) + 30} y={TRAJ_Y + 62} size={26} anchor="start" color={SOFT}>subscene: one goal</Txt>
        </g>
      )}
      {t1 > 0.01 && traj > 0.01 && (
        <path d={`M${cx - 10},${STRIP_Y - 50} C ${cx - 20},${TRAJ_Y + 40} ${trajX(3)},${TRAJ_Y + 70} ${trajX(4) + 30},${TRAJ_Y + 22}`} fill="none" stroke={AMBER_LIT} strokeWidth={3.5} pathLength={1} strokeDasharray={`${t1} 1`} opacity={traj} />
      )}
      {t2 > 0.01 && sub > 0.01 && (
        <path d={`M${cx + 30},${STRIP_Y - 50} C ${cx + 34},${TRAJ_Y + 92} ${cx + 100},${TRAJ_Y + 86} 380,${TRAJ_Y + 84} L ${trajX(4) + 20},${TRAJ_Y + 82} Q ${trajX(4) + TRAJ_W / 2},${TRAJ_Y + 82} ${trajX(4) + TRAJ_W / 2},${TRAJ_Y + 62}`} fill="none" stroke={SOFT} strokeWidth={3} pathLength={1} strokeDasharray={`${t2} 1`} opacity={sub} />
      )}
      <Txt x={880} y={STRIP_Y + 100} size={28} color={AMBER_LIT} opacity={s.get(scene.gloss)}>provenance: you can trace it back</Txt>

      {/* the loop (line 8) */}
      {loop > 0.01 && (
        <g>
          <path d={`M${OUT_X},${STRIP_Y - 138} C ${OUT_X},210 ${OUT_X - 40},200 ${OUT_X - 120},200 L 330,200 C 260,200 240,205 ${CAP.x + 80},222`} fill="none" stroke={AMBER_LIT} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${loop} 1`} />
          {loop > 0.98 && <Head x={CAP.x + 78} y={223} a={Math.PI * 0.88} s={20} color={AMBER_LIT} />}
          {loop > 0.98 &&
            [0, 1, 2].map((j) => {
              const u = (T * 0.25 + j / 3) % 1;
              const x = u < 0.1 ? OUT_X : lerp(OUT_X - 120, 330, (u - 0.1) / 0.9);
              const y = u < 0.1 ? lerp(STRIP_Y - 138, 200, u / 0.1) : 200;
              return <circle key={j} cx={x} cy={y} r={7} fill="#fff4e6" opacity={0.9} />;
            })}
        </g>
      )}
      <Capsule uid={UID} x={CAP.x} y={232} w={CAP.w} h={62} label="next turn" size={22} opacity={fresh} glow={0.6} />
      <Txt x={700} y={118} size={36} weight={750} color={INK} opacity={s.get(scene.title)}>serving writes the next record</Txt>

      {/* the turn itself */}
      <Capsule uid={UID} x={capX} y={cy} w={cw} h={ch} label="a user turn" label2="this turn" mix2={s.get(scene.thisTurn)} size={cw > 160 ? 26 : 24} glow={0.75 + 0.25 * Math.sin(T * 1.6)} />
      {capIn > 0 && capIn < 1 && <line x1={capX - 160} y1={cy} x2={capX - 90} y2={cy} stroke={AMBER_LIT} strokeWidth={3} opacity={0.5 * (1 - capIn)} />}
    </Camera>
  );
}
export const vizScene = () => scene;
