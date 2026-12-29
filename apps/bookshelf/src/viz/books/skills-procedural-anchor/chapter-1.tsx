// The Procedural Anchor, chapter 1: one noisy agent run, drawn as a ribbon, passes a gate, straightens into numbered
// steps, rolls into one shared workflow block, folds into the red procedure card and its no-hint twin, is held fixed,
// and ends split: the plain steps in the task instruction, the card in the environment.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  ACTION,
  AMBER,
  Agent,
  CARD_HI,
  CARD_W,
  CastDefs,
  DIM,
  FAIL,
  GREEN,
  INK,
  Label,
  MONO,
  OBS,
  Padlock,
  ProcedureCard,
  SKILL_ROWS,
  Seg,
  Stamp,
  UI,
  WM,
  clamp,
  hBrace,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'skills-procedural-anchor-1';

// ───────────── the ribbon ─────────────
type Kind = 'A' | 'O' | 'R';
const N = 40;
const RUN1 = ('AOAOOAOAAOAOOAOAOA' + 'RRR' + 'OAOOAOAOAAOAOOAOAOA').split('') as Kind[];
const RUN2 = ('OAOAAOOAOAOAOOAOAOAOAA' + 'RRR' + 'OAOAOOAOAOAOAOA').split('') as Kind[];
const LOOP1 = 18;
const LOOP2 = 22;
const NEUTRAL = '#59647a';

interface Lane {
  x0: number;
  x1: number;
  yc: number;
  sc: number;
}
const LANE_WIDE: Lane = { x0: 80, x1: 1100, yc: 300, sc: 1 };
const LANE_UP: Lane = { x0: 80, x1: 960, yc: 215, sc: 0.8 };
const LANE_DOWN: Lane = { x0: 80, x1: 960, yc: 410, sc: 0.8 };
const LANE_MID: Lane = { x0: 150, x1: 990, yc: 295, sc: 1 };
const lerpLane = (a: Lane, b: Lane, u: number): Lane => ({
  x0: lerp(a.x0, b.x0, u),
  x1: lerp(a.x1, b.x1, u),
  yc: lerp(a.yc, b.yc, u),
  sc: lerp(a.sc, b.sc, u),
});

interface SegPos {
  kind: Kind;
  cx: number;
  cy: number;
  len: number;
  ang: number;
  /** for a retry, its arc instead */
  arc?: string;
}

function ribbonGeom(kinds: Kind[], loopAt: number, lane: Lane, amp: number, jit: number, t: number, seed: number) {
  const L0 = loopAt / N;
  const L1 = (loopAt + 3) / N;
  const g = (s: number) => (s < L0 ? s : s > L1 ? s - (L1 - L0) : L0) / (1 - (L1 - L0));
  const env = (s: number) => 0.45 + 0.55 * Math.exp(-(((s - 0.5) / 0.22) ** 2));
  const ny = (s: number) =>
    lane.sc *
    env(s) *
    (amp * (30 * Math.sin(2 * Math.PI * 2.1 * s + 1.3 * t + seed) + 18 * Math.sin(2 * Math.PI * 4.7 * s - 1.9 * t + 2 * seed)) +
      jit * 13 * Math.sin(2 * Math.PI * 11.3 * s + 6.1 * t + seed));
  const X = (s: number) => lane.x0 + (lane.x1 - lane.x0) * g(s);
  const segs: SegPos[] = [];
  const R = 30 * lane.sc;
  const xc = X(L0);
  const yb = lane.yc + ny(L0);
  kinds.forEach((kind, i) => {
    if (kind === 'R') {
      const k = i - loopAt;
      const ta = (2 * Math.PI * (k + 0.16)) / 3;
      const tb = (2 * Math.PI * (k + 0.84)) / 3;
      const p = (th: number) => [xc + R * Math.sin(th), yb - R + R * Math.cos(th)];
      const [ax, ay] = p(ta);
      const [bx, by] = p(tb);
      const [mx, my] = p((ta + tb) / 2);
      segs.push({ kind, cx: mx, cy: my, len: 0, ang: 0, arc: `M${ax.toFixed(1)},${ay.toFixed(1)} A${R},${R} 0 0 0 ${bx.toFixed(1)},${by.toFixed(1)}` });
      return;
    }
    const sa = (i + 0.08) / N;
    const sb = (i + 0.92) / N;
    const x1 = X(sa);
    const x2 = X(sb);
    const y1 = lane.yc + ny(sa);
    const y2 = lane.yc + ny(sb);
    const wob = jit * 16 * Math.sin(3.7 * t + i * 1.9 + seed);
    segs.push({
      kind,
      cx: (x1 + x2) / 2,
      cy: (y1 + y2) / 2,
      len: Math.max(0, Math.hypot(x2 - x1, y2 - y1) - 15 * lane.sc),
      ang: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + wob,
    });
  });
  return { segs, end: { x: lane.x1 + 62 * lane.sc, y: lane.yc + ny(1) } };
}

// which action segments become which step block
const ACTION_IDX = RUN1.map((k, i) => (k === 'A' ? i : -1)).filter((i) => i >= 0);
const GROUPS = [4, 4, 3, 4, 3];
const BLOCK_OF: Record<number, number> = {};
{
  let a = 0;
  GROUPS.forEach((n, j) => {
    for (let q = 0; q < n; q++) BLOCK_OF[ACTION_IDX[a++]] = j;
  });
}
const BW = 140;
const BH = 92;
const BGAP = 30;
const BX = (j: number) => 150 + j * (BW + BGAP) + BW / 2;
const BY = 295;
// exit codes: steps 2 and 4 are commands (an example)
const EXIT: Record<number, { text: string; color: string }> = {
  1: { text: 'exit 0', color: GREEN },
  3: { text: 'exit 1', color: FAIL },
};
// the shared workflow block
const WF = { cx: 400, cy: 285, w: 300, h: 320 };
const STRIPE_Y = (j: number) => WF.cy - 128 + j * 64;

// outlets from the workflow block
const OUTLETS = ['Workflow Memory', 'normal skill', 'no-hint skill', 'compact baselines'];
const OUT_Y = [170, 250, 330, 410];
const outletPath = (k: number) => {
  const x0 = WF.cx + WF.w / 2 + 6;
  const y0 = WF.cy;
  const x1 = 760;
  const y1 = OUT_Y[k];
  return { d: `M${x0},${y0} C${x0 + 110},${y0} ${x1 - 120},${y1} ${x1},${y1}`, x0, y0, x1, y1 };
};
const bez = (k: number, u: number) => {
  const { x0, y0, x1, y1 } = outletPath(k);
  const p = [
    [x0, y0],
    [x0 + 110, y0],
    [x1 - 120, y1],
    [x1, y1],
  ];
  const m = 1 - u;
  const x = m * m * m * p[0][0] + 3 * m * m * u * p[1][0] + 3 * m * u * u * p[2][0] + u * u * u * p[3][0];
  const y = m * m * m * p[0][1] + 3 * m * m * u * p[1][1] + 3 * m * u * u * p[2][1] + u * u * u * p[3][1];
  return { x, y };
};

// fixed fields
const FIXED: [string, string][] = [
  ['benchmark', 'benchmark'],
  ['tasks', 'tasks'],
  ['model', 'model'],
  ['provider', 'provider'],
  ['pool', 'pool'],
  ['seed', 'seed'],
  ['trial count', 'trial'],
];
const CHIP_X = 770;
const CHIP_W = 340;
const CHIP_Y = (k: number) => 162 + k * 46;

// placements of the two cards
const C1_BIG = { x: 395, y: 112, s: 1 };
const C2_BIG = { x: 800, y: 112, s: 1 };
const C1_FIX = { x: 100, y: 175, s: 0.78 };
const C2_FIX = { x: 392, y: 175, s: 0.78 };
const C1_ENV = { x: 702, y: 250, s: 0.6 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const cam = tl.channel<CameraState>('cam', { x: 540, y: 300, k: 1.35 }, cameraInterp);
  tl.tween(cam, { x: 700, y: 300, k: 1.3 }, { at: 0, dur: 4.2, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 330, k: 1 }, { at: 4.2, dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: 7.29, dur: 0.9, ease: ease.move });

  // line 0: the noisy run
  const jit = tl.channel('jit', 0.25);
  const amp = tl.channel('amp', 1);
  tl.tween(jit, 1, { at: voice.on(0, 'noisy') - 0.05, dur: 0.6, ease: ease.enter });
  const cA = tl.channel('cA', 0);
  const cO = tl.channel('cO', 0);
  const cR = tl.channel('cR', 0);
  tl.tween(cA, 1, { at: voice.on(0, 'actions') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cO, 1, { at: voice.on(0, 'observations') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(cR, 1, { at: voice.on(0, 'retries') - 0.05, dur: 0.5, ease: ease.enter });
  const kindLab = tl.channel('kindLab', 0);
  tl.tween(kindLab, 1, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const stamp1 = tl.channel('stamp1', 0);
  tl.tween(stamp1, 1, { at: voice.on(0, 'one final') - 0.05, dur: 0.6, ease: ease.pop });
  const brace0 = tl.channel('brace0', 0);
  tl.tween(brace0, 1, { at: voice.on(0, 'verifier') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(brace0, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });

  // line 1: the gate
  const laneU = tl.channel('laneU', 0);
  tl.tween(laneU, 1, { at: voice.at(1), dur: 1.1, ease: ease.move });
  const run2 = tl.channel('run2', 0);
  tl.tween(run2, 1, { at: voice.at(1) + 0.3, dur: 1.2, ease: ease.move });
  const gateO = tl.channel('gateO', 0);
  tl.tween(gateO, 1, { at: voice.on(1, 'starts') - 0.1, dur: 0.5, ease: ease.enter });
  const gateX = tl.channel('gateX', 40);
  tl.tween(gateX, 1120, { at: voice.on(1, 'keeping') - 0.05, dur: 1.9, ease: ease.move });
  const gateLab = tl.channel('gateLab', 0);
  tl.tween(gateLab, 1, { at: voice.on(1, 'status-qualified') - 0.05, dur: 0.5, ease: ease.enter });
  const okLab = tl.channel('okLab', 0);
  tl.tween(okLab, 1, { at: voice.on(1, 'success') - 0.05, dur: 0.5, ease: ease.enter });
  const failLab = tl.channel('failLab', 0);
  tl.tween(failLab, 1, { at: voice.on(1, 'failure') - 0.05, dur: 0.5, ease: ease.enter });
  const line1Out = tl.channel('line1Out', 0);
  tl.tween(line1Out, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });

  // line 2: straight, numbered steps
  const laneM = tl.channel('laneM', 0);
  tl.tween(laneM, 1, { at: voice.at(2) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(amp, 0, { at: voice.on(2, 'keeps') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(jit, 0, { at: voice.on(2, 'keeps') - 0.1, dur: 1.1, ease: ease.move });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(2, 'steps') - 0.05, dur: 1.1, ease: ease.linear });
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.on(2, 'order') - 0.1, dur: 1.2, ease: ease.linear });
  const chip2 = tl.channel('chip2', 0);
  const chip4 = tl.channel('chip4', 0);
  tl.tween(chip2, 1, { at: voice.on(2, 'exit') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(chip4, 1, { at: voice.on(2, 'code') - 0.05, dur: 0.5, ease: ease.pop });
  const hasOne = tl.channel('hasOne', 0);
  tl.tween(hasOne, 1, { at: voice.on(2, 'that has') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(hasOne, 0, { at: voice.on(2, 'that has') + 0.6, dur: 0.6, ease: ease.enter });
  const brace2 = tl.channel('brace2', 0);
  tl.tween(brace2, 1, { at: voice.on(2, "trial's") - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(brace2, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });

  // line 3: one shared workflow, four outlets
  const roll = tl.channel('roll', 0);
  tl.tween(roll, 1, { at: voice.on(3, 'shared') - 0.05, dur: 1.2, ease: ease.move });
  const failTag = tl.channel('failTag', 0);
  tl.tween(failTag, 1, { at: voice.on(3, 'shared') + 0.2, dur: 1.1, ease: ease.move });
  const outs = tl.channel('outs', 0);
  tl.tween(outs, 1, { at: voice.on(3, 'arms') - 0.1, dur: 0.8, ease: ease.linear });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 2, { at: voice.on(3, 'same') - 0.05, dur: 1.6, ease: ease.linear });
  const outsOut = tl.channel('outsOut', 0);
  tl.tween(outsOut, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });

  // line 4: fold into the card
  const wfShift = tl.channel('wfShift', 0);
  tl.tween(wfShift, 1, { at: voice.on(3, 'arms') - 0.3, dur: 0.9, ease: ease.move });
  const wfMove = tl.channel('wfMove', 0);
  tl.tween(wfMove, 1, { at: voice.on(4, 'folds') - 0.1, dur: 1.1, ease: ease.move });
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(4, 'folds') - 0.05, dur: 1.2, ease: ease.move });
  const def = tl.channel('def', 0);
  tl.tween(def, 1, { at: voice.on(4, 'into') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(def, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  const rowCh = [0, 1, 2, 3].map((i) => tl.channel(`row${i}`, 0));
  tl.tween(rowCh[0], 1, { at: voice.on(4, 'execution-ready') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rowCh[1], 1, { at: voice.on(4, 'preconditions') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(rowCh[2], 1, { at: voice.on(4, 'preconditions') + 0.8, dur: 0.7, ease: ease.enter });
  tl.tween(rowCh[3], 1, { at: voice.on(4, 'verification') - 0.05, dur: 0.6, ease: ease.enter });

  // line 5: the no-hint twin
  const twin = tl.channel('twin', 0);
  tl.tween(twin, 1, { at: voice.on(5, 'second') - 0.05, dur: 1.1, ease: ease.move });
  const hide = tl.channel('hide', 0);
  tl.tween(hide, 1, { at: voice.on(5, 'hides') - 0.05, dur: 0.9, ease: ease.move });
  const srcLab = tl.channel('srcLab', 0);
  tl.tween(srcLab, 1, { at: voice.on(5, 'same workflow') - 0.05, dur: 0.5, ease: ease.enter });
  const srcPulse = tl.channel('srcPulse', 0);
  tl.tween(srcPulse, 1, { at: voice.on(5, 'same workflow') - 0.05, dur: 1.2, ease: ease.linear });
  const line5Out = tl.channel('line5Out', 0);
  tl.tween(line5Out, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });

  // line 6: held fixed
  const pack = tl.channel('pack', 0);
  tl.tween(pack, 1, { at: voice.at(6), dur: 1.1, ease: ease.move });
  const frameO = tl.channel('frameO', 0);
  tl.tween(frameO, 1, { at: voice.on(6, 'holds') - 0.1, dur: 0.7, ease: ease.enter });
  const chipCh = FIXED.map(([, w], k) => {
    const c = tl.channel(`chip-${k}`, 0);
    tl.tween(c, 1, { at: voice.on(6, w) - 0.05, dur: 0.7, ease: ease.linear });
    return c;
  });
  const chipsOut = tl.channel('chipsOut', 0);
  tl.tween(chipsOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });

  // line 7: split into instruction and environment
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(7, 'representation') - 0.1, dur: 1.1, ease: ease.move });
  const toEnv = tl.channel('toEnv', 0);
  tl.tween(toEnv, 1, { at: voice.on(7, 'representation') - 0.3, dur: 1.2, ease: ease.move });
  const typed = tl.channel('typed', 0);
  tl.tween(typed, 1, { at: voice.on(7, 'representation') + 0.5, dur: 1.6, ease: ease.linear });
  const agent = tl.channel('agent', 0);
  tl.tween(agent, 1, { at: voice.on(7, 'procedure') - 0.05, dur: 0.8, ease: ease.move });
  const slot = tl.channel('slot', 0);
  tl.tween(slot, 1, { at: voice.on(7, 'earn') - 0.05, dur: 0.7, ease: ease.pop });

  return {
    tl,
    clock,
    cam,
    jit,
    amp,
    cA,
    cO,
    cR,
    kindLab,
    stamp1,
    brace0,
    laneU,
    run2,
    gateO,
    gateX,
    gateLab,
    okLab,
    failLab,
    line1Out,
    laneM,
    fall,
    merge,
    chip2,
    chip4,
    hasOne,
    brace2,
    roll,
    failTag,
    outs,
    pulse,
    outsOut,
    wfShift,
    wfMove,
    fold,
    def,
    rowCh,
    twin,
    hide,
    srcLab,
    srcPulse,
    line5Out,
    pack,
    frameO,
    chipCh,
    chipsOut,
    split,
    toEnv,
    typed,
    agent,
    slot,
  };
}
const scene = buildScene();

const bump = (u: number) => (u > 0.35 && u < 0.65 ? 1 - Math.abs(u - 0.5) / 0.15 : 0);

const kindColor = (k: Kind, cA: number, cO: number, cR: number) =>
  k === 'A' ? mix(NEUTRAL, ACTION, cA) : k === 'O' ? mix(NEUTRAL, OBS, cO) : mix(NEUTRAL, AMBER, cR);

function Ribbon({
  geom,
  cA,
  cO,
  cR,
  sc,
  gx,
  litOn,
  fall = 0,
  merge = 0,
}: {
  geom: ReturnType<typeof ribbonGeom>;
  cA: number;
  cO: number;
  cR: number;
  sc: number;
  gx: number;
  litOn: number;
  fall?: number;
  merge?: number;
}) {
  const th = 15 * sc;
  const thread = geom.segs
    .filter((p) => !p.arc)
    .map((p, i) => `${i ? 'L' : 'M'}${p.cx.toFixed(1)},${p.cy.toFixed(1)}`)
    .join(' ');
  return (
    <g>
      <path d={thread} fill="none" stroke="#3b465c" strokeWidth={3 * sc} opacity={1 - Math.max(fall, merge > 0 ? 1 : 0)} />
      {geom.segs.map((p, i) => {
        const lit = litOn * clamp((gx - p.cx) / 50);
        const base = kindColor(p.kind, cA, cO, cR);
        const col = mix(base, '#ffffff', lit * 0.22);
        if (p.kind !== 'A') {
          const f = stag(fall, i, N, 0.3);
          if (f >= 0.99) return null;
          const dy = f * f * 170;
          const o = 1 - f;
          if (p.arc) {
            return (
              <g key={i} transform={`translate(0,${dy})`} opacity={o}>
                {lit > 0.01 && <path d={p.arc} stroke={col} strokeOpacity={0.2 * lit} strokeWidth={th + 14} fill="none" strokeLinecap="round" />}
                <path d={p.arc} stroke={mix(col, '#05070d', 0.6)} strokeWidth={th + 3} fill="none" strokeLinecap="round" />
                <path d={p.arc} stroke={col} strokeWidth={th} fill="none" strokeLinecap="round" />
              </g>
            );
          }
          return <Seg key={i} cx={p.cx} cy={p.cy + dy} len={p.len} th={th} ang={p.ang + f * 40 * (i % 2 ? 1 : -1)} color={col} o={o} glow={lit} />;
        }
        // an action segment: merges into its step block
        const j = BLOCK_OF[i] ?? 0;
        const u = merge > 0 ? smooth(stag(merge, j, 5, 0.5)) : 0;
        return (
          <Seg
            key={i}
            cx={lerp(p.cx, BX(j), u)}
            cy={lerp(p.cy, BY, u)}
            len={lerp(p.len, BW - BH, u)}
            th={lerp(th, BH, u)}
            ang={lerp(p.ang, 0, u)}
            rx={lerp(th / 2, 18, u)}
            color={col}
            glow={lit * (1 - u)}
          />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.clock);
  const cam = s.get(S.cam);
  const jit = s.get(S.jit);
  const amp = s.get(S.amp);
  const cA = s.get(S.cA);
  const cO = s.get(S.cO);
  const cR = s.get(S.cR);
  const laneU = s.get(S.laneU);
  const laneM = s.get(S.laneM);
  const run2 = s.get(S.run2);
  const gateO = s.get(S.gateO);
  const gx = s.get(S.gateX);
  const line1Out = s.get(S.line1Out);
  const fall = s.get(S.fall);
  const merge = s.get(S.merge);
  const roll = s.get(S.roll);
  const wfMove = s.get(S.wfMove);
  const wfShift = s.get(S.wfShift);
  const fold = s.get(S.fold);
  const twin = s.get(S.twin);
  const hide = s.get(S.hide);
  const pack = s.get(S.pack);
  const split = s.get(S.split);
  const toEnv = s.get(S.toEnv);
  const line5Out = s.get(S.line5Out);

  const lane1 = lerpLane(lerpLane(LANE_WIDE, LANE_UP, laneU), LANE_MID, laneM);
  const geom1 = ribbonGeom(RUN1, LOOP1, lane1, amp, jit, t, 0.7);
  const lane2: Lane = { ...LANE_DOWN, x0: LANE_DOWN.x0 - (1 - run2) * 1250, x1: LANE_DOWN.x1 - (1 - run2) * 1250 };
  const geom2 = ribbonGeom(RUN2, LOOP2, lane2, 1, 1, t, 2.3);
  const litOn = 1 - laneM;

  // the workflow block's placement (it shrinks to a small source when the card unfolds)
  const wfS = lerp(1, 0.45, wfMove);
  const wfX = lerp(lerp(640, WF.cx, wfShift), 170, wfMove);
  const ox = wfX - WF.cx;
  const wfY = WF.cy;
  const wfOut = line5Out;

  // the success stamp travels with the ribbon, then becomes the workflow's tag
  const sEnd = geom1.end;
  const tagPos = { x: WF.cx + 60, y: WF.cy - WF.h / 2 };
  const stampR = lerp(40 * lane1.sc + 4 * laneM, 20, roll);
  const stampPos = roll >= 0.999 ? tagPos : { x: lerp(sEnd.x, tagPos.x + ox, smooth(roll)), y: lerp(sEnd.y, tagPos.y, smooth(roll)) };


  // card placements
  const fe = smooth(fold);
  const c1 = {
    x: lerp(lerp(wfX - 40, C1_BIG.x, fe), lerp(C1_FIX.x, C1_ENV.x, toEnv), pack),
    y: lerp(lerp(250, C1_BIG.y, fe), lerp(C1_FIX.y, C1_ENV.y, toEnv), pack),
    s: lerp(lerp(0.22, C1_BIG.s, fe), lerp(C1_FIX.s, C1_ENV.s, toEnv), pack),
  };
  const te = smooth(twin);
  const c2 = {
    x: lerp(lerp(C1_BIG.x, C2_BIG.x, te), C2_FIX.x, pack),
    y: lerp(C2_BIG.y, C2_FIX.y, pack) + span(s.get(S.chipsOut), 0, 1) * 90,
    s: lerp(C2_BIG.s, C2_FIX.s, pack),
  };
  const rows = SKILL_ROWS(S.rowCh.map((c) => s.get(c)));
  const fullRows = SKILL_ROWS([1, 1, 1, 1]);
  const bob = Math.sin(t * 1.1) * 3;

  // frame: one rect that splits into two boxes
  const fo = s.get(S.frameO);
  const se = smooth(split);
  const fTop = lerp(100, 140, se);
  const fBot = lerp(495, 480, se);
  const leftBox = { x0: 70, x1: lerp(1210, 610, se) };
  const rightBox = { x0: lerp(70, 670, se), x1: 1210 };
  const typed = s.get(S.typed);

  return (
    <g>
      <CastDefs id={ID} />
      <Camera {...cam}>
        {/* ───── line 0–2: the ribbon(s) ───── */}
        {run2 > 0.001 && line1Out < 0.999 && (
          <g transform={`translate(0,${line1Out * 200})`} opacity={1 - line1Out}>
            <Ribbon geom={geom2} cA={1} cO={1} cR={1} sc={lane2.sc} gx={gx} litOn={1} />
            <Stamp x={geom2.end.x} y={geom2.end.y} r={32} kind="fail" lit={clamp((gx - geom2.end.x) / 50)} />
          </g>
        )}
        {roll < 0.999 && merge < 0.999 && <Ribbon geom={geom1} cA={cA} cO={cO} cR={cR} sc={lane1.sc} gx={gx} litOn={litOn} fall={fall} merge={merge} />}

        {/* the kinds, named on their words */}
        {(() => {
          const ko = 1 - s.get(S.kindLab);
          if (ko <= 0.01) return null;
          const a = geom1.segs[10];
          const ob = geom1.segs[26];
          const r = geom1.segs[LOOP1 + 1];
          return (
            <g opacity={ko}>
              <g opacity={cA}>
                <path d={`M${a.cx},${a.cy - 14} L${a.cx},${222}`} stroke={ACTION} strokeWidth={2} />
                <Label x={a.cx} y={212} text="action" size={30} color={ACTION} anchor="middle" />
              </g>
              <g opacity={cO}>
                <path d={`M${ob.cx},${ob.cy + 14} L${ob.cx},${382}`} stroke={OBS} strokeWidth={2} />
                <Label x={ob.cx} y={410} text="observation" size={30} color={OBS} anchor="middle" />
              </g>
              <g opacity={cR}>
                <Label x={r.cx} y={r.cy - 32} text="retry" size={30} color={AMBER} anchor="middle" />
              </g>
            </g>
          );
        })()}

        {/* the verifier's one result for the whole run */}
        {s.get(S.brace0) > 0.01 && (
          <g opacity={Math.min(1, s.get(S.brace0) * 3)}>
            <path d={hBrace(80, 1100, 432, 22)} fill="none" stroke={DIM} strokeWidth={2.5} pathLength={1} strokeDasharray={`${s.get(S.brace0)} 1`} />
            <path d={`M1100,432 Q1172,432 1172,346`} fill="none" stroke={DIM} strokeWidth={2.5} pathLength={1} strokeDasharray={`${s.get(S.brace0)} 1`} />
            <Label x={590} y={492} text="verifier = checks the whole run" size={30} anchor="middle" o={span(s.get(S.brace0), 0.3, 0.8)} />
          </g>
        )}

        {/* the gate */}
        {gateO > 0.01 && line1Out < 0.999 && (
          <g opacity={gateO * (1 - line1Out)}>
            <rect x={gx - 16} y={135} width={32} height={340} rx={16} fill="#ffffff" opacity={0.06} />
            <rect x={gx - 5} y={140} width={10} height={330} rx={5} fill={INK} opacity={0.85} />
            <rect x={gx - 1.5} y={146} width={3} height={318} rx={1.5} fill="#ffffff" />
            <Label x={gx} y={124} text="qualified" size={30} anchor="middle" o={s.get(S.gateLab)} />
          </g>
        )}
        {line1Out < 0.999 && (
          <g opacity={1 - line1Out}>
            <Label x={520} y={324} text="status comes from the verifier" size={30} anchor="middle" o={s.get(S.gateLab)} color={INK} />
            <Label x={geom1.end.x} y={168} text="success" size={30} anchor="middle" color={GREEN} o={s.get(S.okLab)} />
            <Label x={geom2.end.x} y={480} text="failure" size={30} anchor="middle" color={FAIL} o={s.get(S.failLab)} />
          </g>
        )}

        {/* ───── line 2: numbered steps ───── */}
        {merge > 0.01 && roll < 0.999 && (
          <g>
            {merge >= 0.999 &&
              GROUPS.map((_, j) => {
                const u = smooth(roll);
                return (
                  <Seg
                    key={j}
                    cx={lerp(BX(j), WF.cx + ox, u)}
                    cy={lerp(BY, STRIPE_Y(j), u)}
                    len={lerp(BW - BH, 196, u)}
                    th={lerp(BH, 44, u)}
                    rx={lerp(18, 10, u)}
                    color={ACTION}
                  />
                );
              })}
          </g>
        )}
        {merge > 0.01 &&
          roll < 0.999 &&
          GROUPS.map((_, j) => {
            const u = stag(merge, j, 5, 0.5);
            const r = smooth(roll);
            const no = span(u, 0.6, 1);
            if (no <= 0.01) return null;
            const bx = lerp(BX(j), WF.cx - 96 + ox, r);
            const by = lerp(BY + 16, STRIPE_Y(j) + 10, r);
            const ex = EXIT[j];
            const cu = j === 1 ? s.get(S.chip2) : j === 3 ? s.get(S.chip4) : 0;
            const pop = 1 + (ex ? s.get(S.hasOne) * 0.12 : 0);
            return (
              <g key={j}>
                <g>
                  <text x={bx} y={by} textAnchor="middle" fontSize={lerp(46, 28, r)} fontWeight={800} fontFamily={UI} fill="#ffffff" opacity={no}>
                    {j + 1}
                  </text>
                  {ex && cu > 0.01 && (
                    <g>
                      <text x={lerp(BX(j) - BW / 2 + 12, 0, 0)} y={BY - BH / 2 + 26} fontSize={20} fontFamily={MONO} fill="#ffffff" opacity={0.85 * cu * (1 - r)}>
                        {'>_'}
                      </text>
                      <g transform={`translate(${lerp(BX(j), WF.cx + 100 + ox, r)},${lerp(BY + BH / 2 + 34, STRIPE_Y(j), r)}) scale(${lerp(cu * pop, 0.4, r)})`}>
                        <rect x={-58} y={-20} width={116} height={40} rx={20} fill="#0f1522" stroke={ex.color} strokeWidth={3} />
                        <text x={0} y={9} textAnchor="middle" fontSize={25} fontWeight={700} fontFamily={MONO} fill={ex.color} opacity={1 - r}>
                          {ex.text}
                        </text>
                        <circle cx={0} cy={0} r={14} fill={ex.color} opacity={r} />
                      </g>
                    </g>
                  )}
                </g>
              </g>
            );
          })}
        {s.get(S.brace2) > 0.01 && (
          <g opacity={Math.min(1, s.get(S.brace2) * 3)}>
            <path d={hBrace(150, 1100, 430, 22)} fill="none" stroke={DIM} strokeWidth={2.5} pathLength={1} strokeDasharray={`${s.get(S.brace2)} 1`} />
            <Label x={625} y={490} text="one result for the whole trial" size={30} anchor="middle" o={span(s.get(S.brace2), 0.3, 0.8)} />
          </g>
        )}

        {/* ───── line 3: the shared workflow block ───── */}
        {roll > 0.01 && wfOut < 0.999 && (
          <g transform={`translate(${wfX},${wfY + (wfMove > 0 ? bob * wfMove : 0)}) scale(${wfS}) translate(${-WF.cx},${-WF.cy})`} opacity={1 - wfOut}>
            <g opacity={smooth(roll)}>
              <rect x={WF.cx - WF.w / 2 + 10} y={WF.cy - WF.h / 2 + 12} width={WF.w} height={WF.h} rx={24} fill="#000" opacity={0.35} />
              <rect x={WF.cx - WF.w / 2} y={WF.cy - WF.h / 2} width={WF.w} height={WF.h} rx={24} fill="#162034" stroke={ACTION} strokeOpacity={0.55} strokeWidth={2.5} />
            </g>
            {roll >= 0.999 &&
              GROUPS.map((_, j) => <Seg key={j} cx={WF.cx} cy={STRIPE_Y(j)} len={196} th={44} rx={10} color={ACTION} />)}
            {roll >= 0.999 &&
              GROUPS.map((_, j) => (
                <text key={`n${j}`} x={WF.cx - 96} y={STRIPE_Y(j) + 10} textAnchor="middle" fontSize={28} fontWeight={800} fontFamily={UI} fill="#ffffff" opacity={1 - span(wfMove, 0, 0.4)}>
                  {j + 1}
                </text>
              ))}
            {roll >= 0.999 &&
              [1, 3].map((j) => <circle key={`c${j}`} cx={WF.cx + 100} cy={STRIPE_Y(j)} r={5.6} fill={EXIT[j].color} />)}
            <Stamp x={tagPos.x + 46} y={tagPos.y} r={20} kind="fail" o={span(s.get(S.failTag), 0.6, 1)} s={1} />
          </g>
        )}
        {/* the fail result flying in to join the workflow */}
        {s.get(S.failTag) > 0.01 && s.get(S.failTag) < 0.999 && (
          <Stamp
            x={lerp(160, tagPos.x + 46 + ox, smooth(s.get(S.failTag)))}
            y={lerp(640, tagPos.y, smooth(s.get(S.failTag)))}
            r={lerp(30, 20, s.get(S.failTag))}
            kind="fail"
            o={span(s.get(S.failTag), 0, 0.15)}
          />
        )}
        {s.get(S.stamp1) > 0.01 && wfOut < 0.999 && (
          <g transform={roll >= 0.999 ? `translate(${wfX},${wfY + (wfMove > 0 ? bob * wfMove : 0)}) scale(${wfS}) translate(${-WF.cx},${-WF.cy})` : undefined} opacity={1 - wfOut}>
            <Stamp x={stampPos.x} y={stampPos.y} r={stampR} kind="pass" s={s.get(S.stamp1)} lit={litOn * clamp((gx - stampPos.x) / 50)} />
          </g>
        )}
        {roll > 0.01 && (
          <Label
            x={wfX}
            y={wfY + (WF.h / 2) * wfS + 46}
            text={s.get(S.srcLab) > 0.5 ? 'same workflow source' : wfMove > 0.5 ? 'workflow' : 'one shared workflow'}
            size={wfMove > 0.5 ? 26 : 32}
            anchor="middle"
            color={INK}
            o={smooth(roll) * (1 - wfOut) * (wfMove > 0.3 && wfMove < 0.7 ? 0 : 1) * (s.get(S.srcLab) > 0.3 && s.get(S.srcLab) < 0.5 ? 0 : 1)}
          />
        )}

        {/* the four outlets */}
        {s.get(S.outs) > 0.01 && s.get(S.outsOut) < 0.999 && (
          <g opacity={1 - s.get(S.outsOut)} transform={`translate(${ox},0)`}>
            {OUTLETS.map((name, k) => {
              const u = stag(s.get(S.outs), k, 4, 0.5);
              if (u <= 0.01) return null;
              const p = outletPath(k);
              const pu = s.get(S.pulse);
              const pp = pu > 0 && pu < 2 ? pu % 1 : -1;
              const dot = pp >= 0 ? bez(k, pp) : null;
              return (
                <g key={k}>
                  <path d={p.d} fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={3} pathLength={1} strokeDasharray={`${u} 1`} />
                  <circle cx={p.x1} cy={p.y1} r={6} fill={INK} opacity={span(u, 0.8, 1)} />
                  <Label x={p.x1 + 20} y={p.y1 + 10} text={name} size={30} o={span(u, 0.6, 1)} />
                  {dot && (
                    <g>
                      <circle cx={dot.x} cy={dot.y} r={16} fill="#ffffff" opacity={0.18} />
                      <circle cx={dot.x} cy={dot.y} r={7} fill="#ffffff" />
                    </g>
                  )}
                </g>
              );
            })}
            <Label x={780} y={112} text="arm = one test condition" size={28} color={DIM} weight={500} o={span(s.get(S.outs), 0.3, 0.8)} />
          </g>
        )}

        {/* feed lines from the workflow block to the cards */}
        {fold > 0.01 && wfOut < 0.999 && (
          <g opacity={span(fold, 0.6, 1) * (1 - wfOut)}>
            <path d={`M${wfX + 70},${wfY} L${C1_BIG.x + 4},${wfY}`} stroke={INK} strokeOpacity={0.55} strokeWidth={2.5} />
            <path d={`M${C1_BIG.x + CARD_W - 4},${wfY} L${c2.x + 4},${wfY}`} stroke={INK} strokeOpacity={0.55} strokeWidth={2.5} opacity={span(twin, 0.6, 1)} />
            {s.get(S.srcPulse) > 0.001 &&
              s.get(S.srcPulse) < 0.999 &&
              (() => {
                const u = s.get(S.srcPulse);
                const xa = lerp(wfX + 70, C1_BIG.x, u);
                const xb = lerp(wfX + 70, C2_BIG.x, u);
                return (
                  <g>
                    <circle cx={xa} cy={wfY} r={16} fill="#fff" opacity={0.2} />
                    <circle cx={xa} cy={wfY} r={7} fill="#fff" />
                    {xb > C1_BIG.x + CARD_W && (
                      <g>
                        <circle cx={xb} cy={wfY} r={16} fill="#fff" opacity={0.2} />
                        <circle cx={xb} cy={wfY} r={7} fill="#fff" />
                      </g>
                    )}
                  </g>
                );
              })()}
          </g>
        )}

        {/* ───── the frame that holds things fixed, then splits ───── */}
        {fo > 0.01 && (
          <g opacity={fo}>
            {split < 0.01 ? (
              <rect x={70} y={fTop} width={1140} height={fBot - fTop} rx={26} fill="#ffffff" fillOpacity={0.025} stroke={INK} strokeOpacity={0.45} strokeWidth={2.5} />
            ) : (
              <g>
                <rect x={leftBox.x0} y={fTop} width={leftBox.x1 - leftBox.x0} height={fBot - fTop} rx={26} fill={WM} fillOpacity={0.05} stroke={mix(INK, WM, se)} strokeOpacity={0.5} strokeWidth={2.5} />
                <rect x={rightBox.x0} y={fTop} width={rightBox.x1 - rightBox.x0} height={fBot - fTop} rx={26} fill={CARD_HI} fillOpacity={0.04 * se} stroke={mix(INK, CARD_HI, se)} strokeOpacity={0.5} strokeWidth={2.5} />
              </g>
            )}
            <Label x={100} y={152} text="held fixed" size={36} weight={700} o={1 - s.get(S.chipsOut)} />
          </g>
        )}
        {/* the seven fixed fields */}
        {s.get(S.chipsOut) < 0.999 &&
          FIXED.map(([name], k) => {
            const u = s.get(S.chipCh[k]);
            if (u <= 0.01) return null;
            const a = smooth(span(u, 0, 0.4));
            const lock = span(u, 0.35, 0.7);
            const flash = span(u, 0.6, 0.75) * (1 - span(u, 0.75, 1));
            const y = CHIP_Y(k);
            return (
              <g key={k} opacity={a * (1 - s.get(S.chipsOut))} transform={`translate(${(1 - a) * 40},0)`}>
                <rect x={CHIP_X} y={y} width={CHIP_W} height={38} rx={19} fill={mix('#182033', '#2a3550', flash)} stroke={INK} strokeOpacity={0.25 + lock * 0.45} strokeWidth={2} />
                <Padlock x={CHIP_X + 28} y={y + 18} s={1} closed={lock} color={mix(DIM, INK, lock)} />
                <text x={CHIP_X + 56} y={y + 28} fontSize={26} fontWeight={600} fontFamily={UI} fill={INK}>
                  {name}
                </text>
              </g>
            );
          })}

        {/* ───── the cards ───── */}
        {twin > 0.01 && (
          <g opacity={1 - span(s.get(S.chipsOut), 0, 1)}>
            <ProcedureCard id={ID} x={c2.x} y={c2.y + bob * (1 - pack)} s={c2.s} title="no-hint card" rows={fullRows} tags={1} hidden={hide} rowTextO={0} />
          </g>
        )}
        {fold > 0.01 && (
          <g transform={`translate(${c1.x + (CARD_W * c1.s) / 2},0) scale(${lerp(0.15, 1, fe)},1) translate(${-(c1.x + (CARD_W * c1.s) / 2)},0)`} opacity={span(fold, 0, 0.3)}>
            <ProcedureCard id={ID} x={c1.x} y={c1.y + bob} s={c1.s} title="skill card" rows={rows} tags={span(fold, 0.6, 1)} rowTextO={1 - span(pack, 0, 0.4)} titleSize={lerp(30, 34, toEnv)} glow={s.get(S.slot)} />
          </g>
        )}
        {/* twin's state and the card's definition */}
        {twin > 0.01 && (
          <Label x={C2_BIG.x + CARD_W - 20} y={96} text="outcome labels hidden" size={26} anchor="end" color={DIM} weight={500} o={s.get(S.hide) * (1 - line5Out)} />
        )}
        {s.get(S.def) > 0.01 && (
          <g opacity={s.get(S.def)}>
            <Label x={790} y={290} text="skill =" size={40} weight={750} color={CARD_HI} />
            <Label x={790} y={338} text="a saved procedure card" size={32} />
          </g>
        )}

        {/* ───── line 7: instruction and environment ───── */}
        {split > 0.01 && (
          <g opacity={span(split, 0.75, 1)}>
            <Label x={640} y={112} text="same evidence" size={34} weight={700} anchor="middle" />
            <Label x={100} y={192} text="Workflow Memory" size={32} weight={700} color={WM} />
            <Label x={100} y={226} text="in the task instruction" size={24} color={DIM} weight={500} />
            <Label x={700} y={192} text="Skill card" size={32} weight={700} color={CARD_HI} />
            <Label x={700} y={226} text="in the environment" size={24} color={DIM} weight={500} />
          </g>
        )}
        {typed > 0.001 && (
          <g>
            {[
              [100, 262, 430],
              [100, 282, 300],
            ].map(([x, y, w], i) => (
              <rect key={`a${i}`} x={x} y={y} width={w * span(typed, i * 0.1, i * 0.1 + 0.15)} height={7} rx={3.5} fill={DIM} opacity={0.45} />
            ))}
            {GROUPS.map((_, j) => {
              const u = span(typed, 0.2 + j * 0.1, 0.3 + j * 0.1);
              if (u <= 0.01) return null;
              const x = 100 + j * 92;
              return (
                <g key={j} opacity={u} transform={`translate(0,${(1 - u) * -10})`}>
                  <Seg cx={x + 40} cy={330} len={80 - 50} th={50} rx={12} color={WM} />
                  <text x={x + 40} y={340} textAnchor="middle" fontSize={28} fontWeight={800} fontFamily={UI} fill="#0f1522">
                    {j + 1}
                  </text>
                </g>
              );
            })}
            {[
              [100, 385, 440],
              [100, 405, 380],
              [100, 425, 250],
            ].map(([x, y, w], i) => (
              <rect key={`b${i}`} x={x} y={y} width={w * span(typed, 0.72 + i * 0.09, 0.82 + i * 0.09)} height={7} rx={3.5} fill={DIM} opacity={0.45} />
            ))}
          </g>
        )}
        {s.get(S.agent) > 0.01 && (
          <Agent x={lerp(1240, 948, smooth(s.get(S.agent)))} y={392 + Math.sin(t * 1.6) * 4} s={1.15} o={span(s.get(S.agent), 0, 0.3)} glow={s.get(S.slot) * 0.5} />
        )}
        {s.get(S.slot) > 0.01 && (
          <g opacity={span(s.get(S.slot), 0, 0.4)}>
            <circle cx={1080} cy={320} r={44 * s.get(S.slot)} fill="#0f1522" stroke={INK} strokeOpacity={0.7} strokeWidth={3} strokeDasharray="10 8" strokeDashoffset={-t * 12} />
            <text x={1080} y={337} textAnchor="middle" fontSize={46} fontWeight={800} fontFamily={UI} fill={INK}>
              ?
            </text>
          </g>
        )}
      </Camera>
      {roll < 0.02 && (
        <Label
          x={lerp(lerp(70, 80, laneU), 150, laneM)}
          y={lerp(lerp(92, 120, laneU), 220, laneM)}
          text={laneU > 0.5 && laneM < 0.5 ? 'two example runs' : 'an example run'}
          size={24}
          color={DIM}
          weight={500}
          o={1 - bump(laneU) - bump(laneM)}
        />
      )}
    </g>
  );
}
export const vizScene = () => scene;
