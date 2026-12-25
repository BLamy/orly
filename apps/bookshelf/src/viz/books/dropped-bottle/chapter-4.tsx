// The Dropped Bottle, chapter 4: what it buys. Eighteen RoboCasa tasks, each drawn at its own rate (plain brain as a grey
// tick, with critics and repairs as a teal fill), the average rising 74 → 94 and the rounds that got it there; a stove
// skill copied to three other tasks (64 → 84) and the two checks that let it travel; forty LIBERO-Pro settings drawn as
// before-and-after bars, eight of them unchanged; all of it inside "simulation only"; and at the end the arm with its
// frozen policy, the bottle task's gauge rising from 10% to 95%, and the code around the policy lit.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  ARM,
  ARM_DARK,
  Arm,
  Bottle,
  Brain,
  CastDefs,
  CriticRing,
  DIM,
  FONT,
  INK,
  Label,
  Rail,
  SIGNAL,
  SkillFolder,
  TEAL,
  Tag,
  clamp,
  lerp,
  mix,
  stag,
} from './cast';
import type { ArmPose } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'dropped-bottle-4';
const GREY_BAR = '#5b6574';

// ── RoboCasa, Table 2: plain brain → with critics and repairs, per task (0–100) ──
const A_PRE = [78, 74, 78, 58, 48, 62, 72, 74, 70, 62, 92, 76, 88, 96, 50, 90, 82, 74];
const A_POST = [96, 92, 94, 96, 86, 80, 96, 96, 86, 94, 98, 94, 94, 100, 100, 94, 96, 92];
const AVG_A0 = 73.56;
const AVG_A1 = 93.56;
const ROUNDS = [73.56, 78.71, 84.85, 90.54, 93.56];
const FAUCET = 7; // T8
const FRIDGE = 10; // T11

interface Wall {
  x0: number;
  x1: number;
  top: number;
  bot: number;
  colW: number;
}
const A_BIG: Wall = { x0: 330, x1: 900, top: 150, bot: 470, colW: 20 };
const A_SMALL: Wall = { x0: 760, x1: 1196, top: 224, bot: 450, colW: 14 };
/** Before the gauge comes in, the small wall sits in the middle of the box. */
const A_MID: Wall = { ...A_SMALL, x0: 624, x1: 1060 };
const yOf = (L: Wall, pct: number) => L.bot - ((L.bot - L.top) * pct) / 100;
const aXs = (L: Wall) => A_PRE.map((_, i) => L.x0 + ((L.x1 - L.x0) * (i + 0.5)) / A_PRE.length);
const STAIR_X = 962;
const STAIR_W = 52;
/** The rounds are drawn on their own scale (70 at y 440, 8 px a point) so every step can carry its number. */
const stairY = (v: number) => 440 - (v - 70) * 8;

// ── the transfer: a stove skill copied to three pick-and-place tasks ──
const STOVE = { x: 210, y: 300 };
const T_WALL: Wall = { x0: 630, x1: 1050, top: 190, bot: 460, colW: 64 };
const T_X = [680, 840, 1000];
const T_NAMES = ['sink', 'cabinet', 'toaster'];
const T_PRE = [58, 62, 72];
const T_POST = [82, 80, 90];
const LAND_Y = 120;
const CHECK = { x: 460, y: 300 };

// ── LIBERO-Pro, Table 3: four blocks of ten settings, before → after ──
const B_PRE = [
  ...[0, 95, 10, 0, 100, 0, 20, 80, 5, 0],
  ...[0, 60, 0, 45, 0, 0, 0, 100, 100, 75],
  ...[5, 95, 95, 0, 0, 80, 85, 75, 65, 0],
  ...[0, 35, 0, 0, 5, 50, 0, 0, 0, 0],
];
const B_POST = [
  ...[80, 100, 95, 80, 100, 100, 95, 95, 80, 100],
  ...[90, 65, 80, 85, 95, 95, 100, 100, 100, 80],
  ...[35, 95, 100, 0, 25, 100, 95, 80, 100, 0],
  ...[90, 50, 95, 75, 15, 65, 5, 0, 0, 5],
];
const BLOCKS = ['Goal T', 'Goal S', 'LIBERO-10 T', 'LIBERO-10 S'];
const B_WALL: Wall = { x0: 200, x1: 1120, top: 170, bot: 420, colW: 13 };
const B_GAP = 30;
const B_BLOCK_W = (B_WALL.x1 - B_WALL.x0 - 3 * B_GAP) / 4;
const blockX = (b: number) => B_WALL.x0 + b * (B_BLOCK_W + B_GAP);
const B_XS = B_PRE.map((_, i) => blockX(Math.floor(i / 10)) + ((i % 10) + 0.5) * (B_BLOCK_W / 10));
const UNCHANGED = B_PRE.map((_, i) => i).filter((i) => B_PRE[i] === B_POST[i]); // 4, 17, 18, 21, 23, 29, 37, 38
const AT_TOP = UNCHANGED.filter((i) => B_POST[i] === 100);
const AT_ZERO = UNCHANGED.filter((i) => B_POST[i] === 0);

// ── the box, a real arm outside it, and the arm with its frozen policy at the end ──
const BOX_B = { x0: 56, y0: 66, x1: 1014, y1: 480 };
const BOX_END = { x0: 452, y0: 110, x1: 1232, y1: 482 };
const B_SHRINK = { k: 0.85, x: 545, y: 290 };
const ARM_CX = 210;
const HAND = { x: 240, y: 300 };
const GAUGE = { x: 520, top: 196, bot: 440, w: 54 };
const NUM = { x: 650, y: 300 };
const DOTS = Array.from({ length: 20 }, (_, i) => ({ x: NUM.x - 54 + (i % 10) * 12, y: 338 + Math.floor(i / 10) * 16 }));
const NOTE = { x: 100, y: 432 };
const FOLDER = { x: 370, y: 425 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 360, k: 1 }, cameraInterp);
  const life = tl.channel('life', 0);

  const results = tl.channel('results', 0);
  const aOn = tl.channel('aOn', 1);
  const aTitle = tl.channel('aTitle', 0);
  const aSlots = tl.channel('aSlots', 0);
  const faucet = tl.channel('faucet', 0);
  const fridge = tl.channel('fridge', 0);
  const unseen = tl.channel('unseen', 0);
  const locks = tl.channel('locks', 0);
  const rc = tl.channel('rc', 0);
  const miniBrain = tl.channel('miniBrain', 0);
  const miniGlow = tl.channel('miniGlow', 0);
  const aGrey = tl.channel('aGrey', 0);
  const n74 = tl.channel('n74', 0);
  const aTeal = tl.channel('aTeal', 0);
  const n94 = tl.channel('n94', 0);
  const aSweep = tl.channel('aSweep', 0);
  const stairs = tl.channel('stairs', 0);

  const tr = tl.channel('tr', 0);
  const stoveLbl = tl.channel('stoveLbl', 0);
  const lift = tl.channel('lift', 0);
  const fly = tl.channel('fly', 0);
  const tSlots = tl.channel('tSlots', 0);
  const same = tl.channel('same', 0);
  const tNames = tl.channel('tNames', 0);
  const tGrey = tl.channel('tGrey', 0);
  const tTeal = tl.channel('tTeal', 0);
  const gainLbl = tl.channel('gainLbl', 0);
  const check = tl.channel('check', 0);
  const firm = tl.channel('firm', 0);
  const firmTag = tl.channel('firmTag', 0);
  const drift = tl.channel('drift', 0);
  const driftTag = tl.channel('driftTag', 0);

  const bOn = tl.channel('bOn', 0);
  const bTitle = tl.channel('bTitle', 0);
  const bGrey = tl.channel('bGrey', 0);
  const bBlocks = tl.channel('bBlocks', 0);
  const bAvg = tl.channel('bAvg', 0);
  const bTeal = tl.channel('bTeal', 0);
  const bSweep = tl.channel('bSweep', 0);
  const unch = tl.channel('unch', 0);
  const topTag = tl.channel('topTag', 0);
  const zeroTag = tl.channel('zeroTag', 0);
  const bShrink = tl.channel('bShrink', 0);
  const box = tl.channel('box', 0);
  const real = tl.channel('real', 0);
  const future = tl.channel('future', 0);

  const armOn = tl.channel('armOn', 0);
  const iceGlow = tl.channel('iceGlow', 0);
  const boxMove = tl.channel('boxMove', 0);
  const tab = tl.channel('tab', 0);
  const smallA = tl.channel('smallA', 0);
  const heads = tl.channel('heads', 0);
  const agent = tl.channel('agent', 0);
  const write = tl.channel('write', 0);
  const beat = tl.channel('beat', 0);
  const gauge = tl.channel('gauge', 0);
  const gIn = tl.channel('gIn', 0);
  const dots = tl.channel('dots', 0);
  const level = tl.channel('level', 10);
  const bright = tl.channel('bright', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0: the results; eighteen kitchen tasks rise one by one; a faucet, a fridge
  tl.tween(results, 1, { at: voice.on(0, 'results'), dur: 0.5, ease: ease.enter });
  tl.tween(results, 0, { at: voice.on(0, 'eighteen') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(aTitle, 1, { at: voice.on(0, 'eighteen'), dur: 0.5, ease: ease.enter });
  tl.tween(aSlots, 1, { at: voice.on(0, 'eighteen') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(faucet, 1, { at: voice.on(0, 'faucet'), dur: 0.4, ease: ease.enter });
  tl.tween(fridge, 1, { at: voice.on(0, 'fridge'), dur: 0.4, ease: ease.enter });

  // 1: scored on setups the agent never saw
  tl.tween(faucet, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(fridge, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(unseen, 1, { at: voice.on(1, 'setups'), dur: 0.5, ease: ease.enter });
  tl.tween(locks, 1, { at: voice.on(1, 'never'), dur: 0.9, ease: ease.linear });

  // 2: RoboCasa, the same frozen brain; plain brain ≈ 74, with critics and repairs ≈ 94
  tl.tween(unseen, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(locks, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(rc, 1, { at: voice.on(2, 'RoboCasa'), dur: 0.5, ease: ease.enter });
  tl.tween(miniBrain, 1, { at: voice.on(2, 'brain'), dur: 0.5, ease: ease.enter });
  tl.tween(miniGlow, 1, { at: voice.on(2, 'same'), dur: 0.4, ease: ease.enter });
  tl.tween(miniGlow, 0, { at: voice.on(2, 'same') + 0.9, dur: 0.8, ease: ease.enter });
  tl.tween(aGrey, 1, { at: voice.on(2, 'Alone'), dur: 0.9, ease: ease.linear });
  tl.tween(n74, 1, { at: voice.on(2, 'seventy-four'), dur: 0.5, ease: ease.enter });
  tl.tween(aTeal, 1, { at: voice.on(2, 'critics and repairs'), dur: 1.1, ease: ease.linear });
  tl.tween(n94, 1, { at: voice.on(2, 'ninety-four'), dur: 0.5, ease: ease.enter });

  // 3: every task improved (a light runs across the gains); the rounds, step by step
  tl.tween(aSweep, 1, { at: voice.on(3, 'Every'), dur: 1.2, ease: ease.linear });
  tl.tween(stairs, 4, { at: voice.on(3, 'climbed'), dur: voice.after(3, 'failures') - voice.on(3, 'climbed'), ease: ease.linear });

  // 4: a stove skill copied to three other tasks, no extra learning; 64 → 84
  tl.tween(aOn, 0, { at: voice.at(4) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(tr, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(4, 'carried'), dur: 0.5, ease: ease.enter });
  tl.tween(lift, 0, { at: voice.on(4, 'carried') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(stoveLbl, 1, { at: voice.on(4, 'stove'), dur: 0.4, ease: ease.enter });
  tl.tween(fly, 1, { at: voice.on(4, 'went'), dur: 1.4, ease: ease.move });
  tl.tween(tSlots, 1, { at: voice.on(4, 'carried'), dur: 1.0, ease: ease.linear });
  tl.tween(tNames, 1, { at: voice.on(4, 'carried') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(4, 'no extra'), dur: 0.4, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(4, 'no extra') + 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(tGrey, 1, { at: voice.on(4, 'sixty-four'), dur: 0.7, ease: ease.linear });
  tl.tween(tTeal, 1, { at: voice.on(4, 'eighty-four'), dur: 0.9, ease: ease.linear });
  tl.tween(gainLbl, 1, { at: voice.on(4, 'eighty-four') + 0.6, dur: 0.4, ease: ease.enter });

  // 5: they carry over because the checks watch hands and objects: grip firm? item drifting?
  tl.tween(same, 1, { at: voice.on(5, 'carry'), dur: 0.4, ease: ease.enter });
  tl.tween(same, 0, { at: voice.on(5, 'carry') + 0.6, dur: 0.7, ease: ease.enter });
  tl.tween(gainLbl, 0, { at: voice.on(5, 'hands') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(check, 1, { at: voice.on(5, 'hands'), dur: 0.6, ease: ease.enter });
  tl.tween(firm, 1, { at: voice.on(5, 'grip'), dur: 0.8, ease: ease.linear });
  tl.tween(firmTag, 1, { at: voice.on(5, 'grip'), dur: 0.4, ease: ease.enter });
  tl.tween(drift, 1, { at: voice.on(5, 'drifting'), dur: 0.8, ease: ease.move });
  tl.tween(driftTag, 1, { at: voice.on(5, 'drifting'), dur: 0.4, ease: ease.enter });

  // 6: LIBERO-Pro: forty settings, before and after; 32 → 71
  tl.tween(tr, 0, { at: voice.at(6) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(bOn, 1, { at: voice.at(6) - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(bTitle, 1, { at: voice.on(6, 'LIBERO-Pro'), dur: 0.5, ease: ease.enter });
  tl.tween(bGrey, 1, { at: voice.on(6, 'second'), dur: 1.6, ease: ease.linear });
  tl.tween(bBlocks, 4, { at: voice.on(6, 'changed'), dur: voice.after(6, 'objects') - voice.on(6, 'changed'), ease: ease.linear });
  tl.tween(bAvg, 1, { at: voice.on(6, 'thirty-two'), dur: 0.7, ease: ease.draw });
  tl.tween(bTeal, 1, { at: voice.on(6, 'seventy-one'), dur: 1.2, ease: ease.linear });

  // 7: eight of forty unchanged: three already at 100, four stuck at 0 (the one at 95 gets no tag)
  tl.tween(bSweep, 1, { at: voice.on(7, 'forty'), dur: 1.0, ease: ease.linear });
  tl.tween(unch, 1, { at: voice.on(7, "didn't change"), dur: 0.5, ease: ease.enter });
  tl.tween(topTag, 1, { at: voice.on(7, 'top'), dur: 0.5, ease: ease.enter });
  tl.tween(zeroTag, 1, { at: voice.on(7, 'zero'), dur: 0.5, ease: ease.enter });

  // 8: all in simulation; real robots outside the box, future work
  tl.tween(bShrink, 1, { at: voice.at(8) - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(box, 1, { at: voice.on(8, 'simulation'), dur: 0.9, ease: ease.draw });
  tl.tween(real, 1, { at: voice.on(8, 'Real'), dur: 0.5, ease: ease.enter });
  tl.tween(future, 1, { at: voice.on(8, 'future'), dur: 0.4, ease: ease.enter });

  // 9: the arm returns with its frozen policy; in simulation, yes: the AI agent rewrote the code; the bottle task
  tl.tween(bOn, 0, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(boxMove, 1, { at: voice.at(9) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(real, 0, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(future, 0, { at: voice.at(9) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(armOn, 1, { at: voice.at(9) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(iceGlow, 1, { at: voice.on(9, 'frozen'), dur: 0.4, ease: ease.enter });
  tl.tween(iceGlow, 0, { at: voice.on(9, 'frozen') + 0.8, dur: 0.8, ease: ease.enter });
  tl.tween(smallA, 1, { at: voice.at(9) + 0.7, dur: 0.8, ease: ease.enter });
  tl.tween(tab, 1, { at: voice.on(9, 'simulated'), dur: 0.3, ease: ease.enter });
  tl.tween(tab, 0, { at: voice.on(9, 'simulated') + 0.7, dur: 0.8, ease: ease.enter });
  tl.tween(heads, 1, { at: voice.on(9, 'yes'), dur: 0.5, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(9, 'AI agent'), dur: 0.8, ease: ease.enter });
  tl.tween(write, 1, { at: voice.on(9, 'rewrote'), dur: 0.7, ease: ease.draw });
  tl.tween(beat, 1, { at: voice.on(9, 'code'), dur: 0.3, ease: ease.enter });
  tl.tween(beat, 0, { at: voice.on(9, 'code') + 0.6, dur: 0.8, ease: ease.enter });
  tl.tween(gIn, 1, { at: voice.on(9, 'bottle task') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(9, 'bottle task'), dur: 0.5, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(9, 'rarely'), dur: 0.6, ease: ease.linear });
  tl.tween(level, 95, { at: voice.on(9, 'almost'), dur: 1.3, ease: ease.move });

  // 10: the brain never changed; the code around it did
  tl.tween(iceGlow, 1, { at: voice.on(10, 'brain'), dur: 0.4, ease: ease.enter });
  tl.tween(iceGlow, 0, { at: voice.on(10, 'changed') + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(bright, 1, { at: voice.on(10, 'code around it'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, results, aOn, aTitle, aSlots, faucet, fridge, unseen, locks, rc, miniBrain, miniGlow, aGrey, n74, aTeal,
    n94, aSweep, stairs, tr, stoveLbl, lift, fly, tSlots, tNames, same, tGrey, tTeal, gainLbl, check, firm, firmTag, drift,
    driftTag, bOn, bTitle, bGrey, bBlocks, bAvg, bTeal, bSweep, unch, topTag, zeroTag, bShrink, box, real, future, armOn,
    iceGlow, boxMove, tab, smallA, heads, agent, write, beat, gauge, gIn, dots, level, bright,
  };
}
const scene = buildScene();

/**
 * Bars on a 0–100 scale: a faint slot for each, the plain brain's rate as a grey bar capped by a grey tick, and the rate
 * with critics and repairs as a teal fill (the tick stays on top). `sweep` runs a white outline across the gains.
 */
function Bars({
  xs,
  L,
  pre,
  post,
  slots,
  grey,
  teal,
  sweep = 0,
}: {
  xs: number[];
  L: Wall;
  pre: number[];
  post: number[];
  slots: number;
  grey: number;
  teal: number;
  sweep?: number;
}) {
  const n = xs.length;
  const w = L.colW;
  const r = Math.min(w / 2, 6);
  return (
    <g>
      <line x1={L.x0 - 10} x2={L.x1 + 10} y1={L.bot} y2={L.bot} stroke={DIM} strokeOpacity={0.6} strokeWidth={2} />
      {xs.map((x, i) => {
        const us = stag(slots, i, n, 0.3);
        const ug = stag(grey, i, n, 0.3);
        const ut = stag(teal, i, n, 0.3);
        const f = sweep > 0 && sweep < 1 ? Math.exp(-(((sweep * (n + 8) - 4 - i) / 2.4) ** 2)) : 0;
        const hs = (L.bot - L.top) * us;
        const gv = pre[i] * ug;
        const tv = lerp(pre[i], post[i], ut);
        const yg = yOf(L, gv);
        const yt = yOf(L, tv);
        return (
          <g key={i}>
            {us > 0.001 && <rect x={x - w / 2} y={L.bot - hs} width={w} height={hs} rx={r} fill="#ffffff" fillOpacity={0.045} />}
            {ug > 0.001 && gv > 0.5 && <rect x={x - w / 2} y={yg} width={w} height={L.bot - yg} fill={mix(GREY_BAR, TEAL, ut)} />}
            {ut > 0.001 && tv - pre[i] > 0.3 && <rect x={x - w / 2} y={yt} width={w} height={yOf(L, pre[i]) - yt} fill={TEAL} />}
            {f > 0.02 && post[i] > pre[i] && (
              <rect x={x - w / 2 - 3} y={yOf(L, post[i]) - 3} width={w + 6} height={yOf(L, pre[i]) - yOf(L, post[i]) + 6} rx={3} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={f} />
            )}
            {ug > 0.001 && (
              <g opacity={clamp(ug * 3)}>
                <line x1={x - w / 2 - 4} x2={x + w / 2 + 4} y1={yg} y2={yg} stroke="#0b0f14" strokeWidth={7} strokeLinecap="round" />
                <line x1={x - w / 2 - 3} x2={x + w / 2 + 3} y1={yg} y2={yg} stroke={SIGNAL} strokeWidth={3.5} strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The average across a wall: a light dashed line, or teal once it has moved; `ghost` leaves the old level behind. */
function AvgLine({ L, pct, color, draw = 1, dashed = false }: { L: Wall; pct: number; color: string; draw?: number; dashed?: boolean }) {
  if (draw < 0.01) return null;
  const y = yOf(L, pct);
  return (
    <line
      x1={L.x0 - 14}
      x2={lerp(L.x0 - 14, L.x1 + 14, draw)}
      y1={y}
      y2={y}
      stroke={color}
      strokeWidth={dashed ? 3 : 4}
      strokeDasharray={dashed ? '10 7' : undefined}
      strokeLinecap="round"
    />
  );
}

function Lock({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <path d="M-6,-1 v-5 a6,6 0 0 1 12,0 v5" fill="none" stroke={INK} strokeWidth={2.2} />
      <rect x={-8} y={-1} width={16} height={12} rx={2} fill={INK} />
    </g>
  );
}

/** The gauge from chapter 3: a glass tube with ticks every 10%. */
function Gauge({ x, top, bot, w, level, life, id }: { x: number; top: number; bot: number; w: number; level: number; life: number; id: string }) {
  const lv = (pct: number) => bot - 8 - ((bot - top - 16) * pct) / 100;
  const y = lv(level);
  const r = w / 2;
  const tube = `M${x - r},${top + r} A${r},${r} 0 0 1 ${x + r},${top + r} L${x + r},${bot - r} A${r},${r} 0 0 1 ${x - r},${bot - r} Z`;
  const bubbles = [0.15, 0.4, 0.62, 0.85].map((k, i) => {
    const ph = (life * (0.22 + 0.05 * i) + k) % 1;
    return { bx: x + (k - 0.5) * w * 0.6, by: lerp(bot - 14, y + 8, ph), o: ph < 0.9 ? 0.5 : (1 - ph) * 5 };
  });
  return (
    <g>
      <defs>
        <clipPath id={`${id}-tube`}>
          <path d={tube} />
        </clipPath>
        <linearGradient id={`${id}-liq`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1f8f86" />
          <stop offset="0.45" stopColor={TEAL} />
          <stop offset="1" stopColor="#1a6f69" />
        </linearGradient>
      </defs>
      <path d={tube} fill="#0e141b" stroke="#53606f" strokeWidth={3} />
      <g clipPath={`url(#${id}-tube)`}>
        <rect x={x - r} y={y} width={w} height={bot - y + 4} fill={`url(#${id}-liq)`} />
        <ellipse cx={x} cy={y} rx={r} ry={5} fill="#9ff3ea" opacity={0.85} />
        {bubbles.map((b, i) => (b.by > y + 6 ? <circle key={i} cx={b.bx} cy={b.by} r={3} fill="#e6fffb" opacity={b.o * 0.6} /> : null))}
      </g>
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={x - r + 4} x2={x - r + (i % 5 === 0 ? 20 : 12)} y1={lv(i * 10)} y2={lv(i * 10)} stroke={INK} strokeOpacity={0.45} strokeWidth={2} />
      ))}
      <path d={`M${x - r + 11},${top + r} L${x - r + 11},${bot - r}`} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/** A big gripper holding an item inside the critic ring: the two checks that travel between tasks. */
function GripCheck({ x, y, firm, drift, opacity }: { x: number; y: number; firm: number; drift: number; opacity: number }) {
  if (opacity < 0.01) return null;
  const pulse = Math.sin(Math.PI * clamp(firm));
  const sq = 3 * pulse;
  const dd = clamp(drift);
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <CriticRing x={0} y={0} r={72} amber={clamp(dd * 2)} beat={pulse} />
      <rect x={-6} y={-66} width={12} height={26} rx={3} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
      <rect x={-42} y={-44} width={84} height={13} rx={4} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
      <rect x={-20} y={-24 + 28 * dd} width={40} height={36} rx={5} fill="#d59b5a" stroke="#8a5a2a" strokeWidth={2} />
      <rect x={-32 + sq} y={-34} width={11} height={58} rx={3} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
      <rect x={21 - sq} y={-34} width={11} height={58} rx={3} fill={ARM} stroke={ARM_DARK} strokeWidth={2} />
    </g>
  );
}

/** The dashed box that says where all of this ran, drawn round its edge, with its name on a tab. */
function SimBox({ b, draw, opacity = 1, glow = 0 }: { b: { x0: number; y0: number; x1: number; y1: number }; draw: number; opacity?: number; glow?: number }) {
  if (draw < 0.01 || opacity < 0.01) return null;
  const per = 2 * (b.x1 - b.x0 + b.y1 - b.y0);
  return (
    <g opacity={opacity}>
      <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} rx={18} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray={`${draw * per} ${per}`} />
      <g opacity={clamp(draw * 2)}>
        {glow > 0.01 && <rect x={b.x0 + 8} y={b.y0 - 28} width={220} height={56} rx={14} fill={INK} opacity={0.14 * glow} />}
        <rect x={b.x0 + 18} y={b.y0 - 18} width={200} height={36} rx={8} fill="#0d1117" stroke={mix(DIM, INK, glow)} strokeWidth={2} />
        <Label x={b.x0 + 118} y={b.y0 + 8} text="simulation only" size={24} color={INK} />
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);

  // RoboCasa
  const aOn = s.get(scene.aOn);
  const aSlots = s.get(scene.aSlots);
  const aGrey = s.get(scene.aGrey);
  const aTeal = s.get(scene.aTeal);
  const n74 = s.get(scene.n74);
  const n94 = s.get(scene.n94);
  const stairs = s.get(scene.stairs);
  const locks = s.get(scene.locks);
  const avgA = lerp(AVG_A0, AVG_A1, aTeal);
  const A = A_BIG;
  const AX = aXs(A);

  // transfer
  const tr = s.get(scene.tr);
  const lift = s.get(scene.lift);
  const fly = s.get(scene.fly);
  const same = s.get(scene.same);
  const tGrey = s.get(scene.tGrey);
  const tTeal = s.get(scene.tTeal);
  const check = s.get(scene.check);
  const avgT = lerp(64, 84, tTeal);

  // LIBERO-Pro
  const bOn = s.get(scene.bOn);
  const bAvg = s.get(scene.bAvg);
  const bTeal = s.get(scene.bTeal);
  const bBlocks = s.get(scene.bBlocks);
  const unch = s.get(scene.unch);
  const topTag = s.get(scene.topTag);
  const zeroTag = s.get(scene.zeroTag);
  const bShrink = s.get(scene.bShrink);
  const avgB = lerp(32, 71, bTeal);
  const bk = lerp(1, B_SHRINK.k, bShrink);
  const bcx = lerp(640, B_SHRINK.x, bShrink);
  const bcy = lerp(300, B_SHRINK.y, bShrink);
  const box = s.get(scene.box);
  const bm = s.get(scene.boxMove);
  const boxAt = {
    x0: lerp(BOX_B.x0, BOX_END.x0, bm),
    y0: lerp(BOX_B.y0, BOX_END.y0, bm),
    x1: lerp(BOX_B.x1, BOX_END.x1, bm),
    y1: lerp(BOX_B.y1, BOX_END.y1, bm),
  };
  const real = s.get(scene.real);

  // the end
  const armOn = s.get(scene.armOn);
  const smallA = s.get(scene.smallA);
  const heads = s.get(scene.heads);
  const agent = s.get(scene.agent);
  const write = s.get(scene.write);
  const beat = s.get(scene.beat);
  const bright = s.get(scene.bright);
  const gauge = s.get(scene.gauge);
  const dots = s.get(scene.dots);
  const level = s.get(scene.level);
  const rise95 = clamp((level - 10) / 85);
  const sway = 1.5 * Math.sin(life * 1.2);
  const slide = lerp(-300, 0, armOn);
  const pose: ArmPose = { cx: ARM_CX + slide, hx: HAND.x + slide, hy: HAND.y + sway, gap: 56 };
  const gIn = s.get(scene.gIn);
  const AS: Wall = { ...A_SMALL, x0: lerp(A_MID.x0, A_SMALL.x0, gIn), x1: lerp(A_MID.x1, A_SMALL.x1, gIn) };
  const SX = aXs(AS);
  const headX = (AS.x0 + AS.x1) / 2;
  const lit = Math.max(beat, bright);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* ───── RoboCasa: eighteen tasks, each at its own rate ───── */}
      {aOn > 0.01 && (
        <g opacity={aOn}>
          <Label x={640} y={86} text="results" size={40} weight={700} opacity={s.get(scene.results)} />
          <Label x={640} y={86} text="18 kitchen tasks" size={40} weight={700} opacity={s.get(scene.aTitle)} />
          {/* the same frozen policy throughout */}
          {s.get(scene.miniBrain) > 0.01 && (
            <g transform="translate(386,110) scale(0.75)" opacity={s.get(scene.miniBrain)}>
              <Brain x={0} y={0} label={1} ice={1} glow={s.get(scene.miniGlow)} />
            </g>
          )}
          <Label x={456} y={118} text="RoboCasa · brain: GR00T, frozen" size={22} color={DIM} anchor="start" weight={500} opacity={s.get(scene.rc)} />
          <Label x={640} y={119} text="50 unseen setups per task" size={24} color={INK} opacity={s.get(scene.unseen)} />
          {AX.map((x, i) => (
            <Lock key={i} x={x} y={138} opacity={stag(locks, i, AX.length, 0.3)} />
          ))}

          <g opacity={clamp(aSlots * 2) * (1 - locks)}>
            <Label x={A.x0 - 24} y={A.top + 8} text="100%" size={20} color={DIM} anchor="end" weight={500} opacity={1 - clamp(aTeal * 3)} />
            <Label x={A.x0 - 24} y={A.bot + 7} text="0" size={20} color={DIM} anchor="end" weight={500} />
          </g>
          <Bars xs={AX} L={A} pre={A_PRE} post={A_POST} slots={aSlots} grey={aGrey} teal={aTeal} sweep={s.get(scene.aSweep)} />
          {aTeal > 0.01 && <AvgLine L={A} pct={AVG_A0} color={SIGNAL} dashed />}
          <AvgLine L={A} pct={avgA} color={mix('#e3e8ee', TEAL, aTeal)} draw={aGrey} dashed={aTeal < 0.01} />
          {aGrey > 0.01 && <Label x={A.x1 + 18} y={yOf(A, avgA) + 7} text="average" size={22} color={mix(SIGNAL, TEAL, aTeal)} anchor="start" weight={600} opacity={clamp(aGrey * 4 - 3)} />}

          {/* faucet and fridge, each pointing at its own column */}
          {[
            { i: FAUCET, name: 'faucet', op: s.get(scene.faucet) },
            { i: FRIDGE, name: 'fridge', op: s.get(scene.fridge) },
          ].map(({ i, name, op }) =>
            op > 0.01 ? (
              <g key={name} opacity={op}>
                <Label x={AX[i]} y={124} text={name} size={26} />
                <line x1={AX[i]} x2={AX[i]} y1={132} y2={A.top - 4} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            ) : null,
          )}

          {/* the two averages, with what they are */}
          <Label x={A.x0 - 24} y={yOf(A, AVG_A0) + 15} text="74%" size={44} color={SIGNAL} anchor="end" weight={700} opacity={n74} />
          <Label x={A.x0 - 24} y={yOf(A, AVG_A0) + 44} text="plain brain" size={22} color={SIGNAL} anchor="end" weight={600} opacity={clamp(aGrey * 2)} />
          <Label x={A.x0 - 24} y={yOf(A, AVG_A1) + 15} text="94%" size={44} color={TEAL} anchor="end" weight={700} opacity={n94} />
          <Label x={A.x0 - 24} y={yOf(A, AVG_A1) - 30} text="with critics and repairs" size={20} color={TEAL} anchor="end" weight={600} opacity={clamp(aTeal * 2)} />

          {/* the rounds: the average after each round of finding and fixing failures */}
          {stairs > 0.01 && (
            <g>
              <path
                d={(() => {
                  let d = `M${STAIR_X},${stairY(ROUNDS[0])} H${STAIR_X + STAIR_W * Math.min(1, stairs * 4)}`;
                  for (let k = 0; k < 4; k++) {
                    const u = clamp(stairs - k);
                    if (u <= 0) break;
                    const y0 = stairY(ROUNDS[k]);
                    const y1 = stairY(ROUNDS[k + 1]);
                    d += ` V${lerp(y0, y1, Math.min(1, u * 2))}`;
                    if (u > 0.5) d += ` H${STAIR_X + STAIR_W * (k + 1 + Math.min(1, (u - 0.5) * 2))}`;
                  }
                  return d;
                })()}
                fill="none"
                stroke={TEAL}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {ROUNDS.map((v, k) => (
                <Label
                  key={k}
                  x={STAIR_X + STAIR_W * (k + 0.5)}
                  y={stairY(v) - 12}
                  text={v.toFixed(2)}
                  size={20}
                  color={k === 0 ? SIGNAL : TEAL}
                  weight={600}
                  opacity={clamp((stairs - (k === 0 ? 0 : k - 0.5)) * 3)}
                />
              ))}
              <Label x={STAIR_X + STAIR_W * 2.5} y={stairY(ROUNDS[0]) + 44} text="rounds of fixing" size={22} color={DIM} weight={500} opacity={clamp(stairs * 2)} />
            </g>
          )}
        </g>
      )}

      {/* ───── the transfer: a stove skill, copied to three tasks ───── */}
      {tr > 0.01 && (
        <g opacity={tr}>
          <SkillFolder x={STOVE.x} y={STOVE.y} s={0.9} glow={Math.max(lift, same)} />
          <Label x={STOVE.x} y={STOVE.y + 98} text="stove task" size={28} opacity={s.get(scene.stoveLbl)} />

          <g opacity={clamp(s.get(scene.tSlots) * 2)}>
            <Label x={T_WALL.x0 - 4} y={T_WALL.top + 8} text="100%" size={20} color={DIM} anchor="end" weight={500} opacity={1 - check} />
          </g>
          <Bars xs={T_X} L={T_WALL} pre={T_PRE} post={T_POST} slots={s.get(scene.tSlots)} grey={tGrey} teal={tTeal} />
          {tTeal > 0.01 && (
            <rect x={T_WALL.x0 - 14} y={yOf(T_WALL, avgT)} width={T_WALL.x1 - T_WALL.x0 + 28} height={yOf(T_WALL, 64) - yOf(T_WALL, avgT)} fill={TEAL} opacity={0.14} />
          )}
          {tTeal > 0.01 && <AvgLine L={T_WALL} pct={64} color={SIGNAL} dashed />}
          <AvgLine L={T_WALL} pct={avgT} color={mix('#e3e8ee', TEAL, tTeal)} draw={tGrey} dashed={tTeal < 0.01} />
          <Label x={T_WALL.x1 + 24} y={yOf(T_WALL, 64) + 15} text="64%" size={44} color={SIGNAL} anchor="start" weight={700} opacity={clamp(tGrey * 2)} />
          <Label x={T_WALL.x1 + 24} y={yOf(T_WALL, 84) + 15} text="84%" size={44} color={TEAL} anchor="start" weight={700} opacity={clamp(tTeal * 2 - 0.6)} />
          <Label x={(T_X[0] + T_X[1]) / 2} y={(yOf(T_WALL, 64) + yOf(T_WALL, 84)) / 2 + 8} text="gain" size={24} color={TEAL} weight={700} opacity={s.get(scene.gainLbl)} />

          {T_X.map((x, i) => (
            <Label key={T_NAMES[i]} x={x} y={T_WALL.top - 16} text={T_NAMES[i]} size={26} opacity={stag(s.get(scene.tNames), i, 3, 0.5)} />
          ))}
          {/* the copies fly to the three tasks and land over their columns */}
          {T_X.map((x, i) => {
            const u = stag(fly, i, 3, 0.5);
            if (u <= 0) return null;
            const fx = lerp(STOVE.x, x, u);
            const fy = lerp(STOVE.y, LAND_Y, u) - 70 * Math.sin(Math.PI * u);
            return (
              <g key={i}>
                <SkillFolder x={fx} y={fy} s={0.36} label={0} glow={same} />
                
              </g>
            );
          })}

          {/* the checks watch the hand and the item, not the stove */}
          {check > 0.01 && (
            <g opacity={check}>
              <line x1={CHECK.x + 80} x2={T_X[0] - T_WALL.colW / 2 - 6} y1={CHECK.y} y2={CHECK.y} stroke={TEAL} strokeWidth={2.5} strokeDasharray="7 6" />
              <circle cx={T_X[0] - T_WALL.colW / 2 - 6} cy={CHECK.y} r={4} fill={TEAL} />
            </g>
          )}
          <GripCheck x={CHECK.x} y={CHECK.y} firm={s.get(scene.firm)} drift={s.get(scene.drift)} opacity={check} />
          <Tag x={CHECK.x} y={CHECK.y - 116} text="grip firm" size={24} color={TEAL} edge={TEAL} opacity={s.get(scene.firmTag)} />
          <Tag x={CHECK.x} y={CHECK.y + 118} text="item drifting from gripper" size={22} color={AMBER} edge={AMBER} opacity={s.get(scene.driftTag)} />
        </g>
      )}

      {/* ───── LIBERO-Pro: forty settings, before and after ───── */}
      {bOn > 0.01 && (
        <g opacity={bOn} transform={`translate(${bcx},${bcy}) scale(${bk}) translate(-640,-300)`}>
          <Label x={640} y={84} text="LIBERO-Pro" size={40} weight={700} opacity={s.get(scene.bTitle)} />
          {BLOCKS.map((name, b) => (
            <Label key={name} x={blockX(b)} y={152} text={name} size={24} color={DIM} anchor="start" weight={600} opacity={clamp(bBlocks - b)} />
          ))}
          <Bars xs={B_XS} L={B_WALL} pre={B_PRE} post={B_POST} slots={s.get(scene.bGrey)} grey={s.get(scene.bGrey)} teal={bTeal} sweep={s.get(scene.bSweep)} />
          {bTeal > 0.01 && <AvgLine L={B_WALL} pct={32} color={SIGNAL} dashed />}
          <AvgLine L={B_WALL} pct={avgB} color={mix('#e3e8ee', TEAL, bTeal)} draw={bAvg} dashed={bTeal < 0.01} />
          <Label x={B_WALL.x0 - 24} y={yOf(B_WALL, 32) + 15} text="32%" size={44} color={SIGNAL} anchor="end" weight={700} opacity={bAvg} />
          <Label x={B_WALL.x0 - 24} y={yOf(B_WALL, 71) + 15} text="71%" size={44} color={TEAL} anchor="end" weight={700} opacity={clamp(bTeal * 2 - 0.6)} />

          {/* the eight that did not change, outlined */}
          {unch > 0.01 &&
            UNCHANGED.map((i) => {
              const x = B_XS[i];
              const v = B_POST[i];
              const y0 = v > 0 ? yOf(B_WALL, v) - 5 : B_WALL.bot - 10;
              return <rect key={i} x={x - B_WALL.colW / 2 - 5} y={y0} width={B_WALL.colW + 10} height={B_WALL.bot + 6 - y0} rx={4} fill="none" stroke={INK} strokeWidth={2.5} opacity={unch} />;
            })}
          <Tag x={1040} y={96} text="8 of 40 unchanged" size={24} edge={INK} opacity={unch} />
          {topTag > 0.01 && (
            <g opacity={topTag}>
              <Tag x={380} y={96} text="already at 100%" size={24} edge={INK} />
              <path
                d={`M380,118 V126 M${B_XS[AT_TOP[0]]},126 H${B_XS[AT_TOP[AT_TOP.length - 1]]} ${AT_TOP.map((i) => `M${B_XS[i]},126 V${yOf(B_WALL, 100) - 7}`).join(' ')}`}
                fill="none"
                stroke={INK}
                strokeWidth={2}
                strokeOpacity={0.8}
              />
            </g>
          )}
          {zeroTag > 0.01 && (
            <g opacity={zeroTag}>
              <Tag x={918} y={476} text="stayed at 0%" size={24} edge={INK} />
              <path
                d={`M918,454 V442 M${B_XS[AT_ZERO[0]]},442 H${B_XS[AT_ZERO[AT_ZERO.length - 1]]} ${AT_ZERO.map((i) => `M${B_XS[i]},442 V${B_WALL.bot + 8}`).join(' ')}`}
                fill="none"
                stroke={INK}
                strokeWidth={2}
                strokeOpacity={0.8}
              />
            </g>
          )}
        </g>
      )}
      <SimBox b={boxAt} draw={box} opacity={clamp(box * 4)} glow={s.get(scene.tab)} />

      {/* a real arm, outside the box: future work */}
      {real > 0.01 && (
        <g opacity={real}>
          <Label x={1150} y={166} text="real robots" size={28} color={INK} />
          <line x1={1080} x2={1236} y1={210} y2={210} stroke={DIM} strokeWidth={2.5} strokeDasharray="6 6" />
          <rect x={1120} y={194} width={80} height={32} rx={8} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="6 6" />
          <Arm pose={{ cx: 1160, hx: 1176, hy: 400, gap: 60 }} railY={210} ghost />
          <Label x={1160} y={470} text="future work" size={22} color={DIM} weight={500} opacity={s.get(scene.future)} />
        </g>
      )}

      {/* ───── the end: inside the box, RoboCasa small and the bottle task's gauge ───── */}
      {smallA > 0.01 && (
        <g opacity={smallA}>
          <Bars xs={SX} L={AS} pre={A_PRE} post={A_POST} slots={1} grey={1} teal={1} />
          <AvgLine L={AS} pct={AVG_A0} color={SIGNAL} dashed />
          <AvgLine L={AS} pct={AVG_A1} color={TEAL} />
          <g opacity={heads}>
            <text x={headX} y={162} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={600} fill={TEAL}>
              with critics and repairs <tspan fontWeight={800}>93.56</tspan>
            </text>
            <text x={headX} y={194} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={600} fill={SIGNAL}>
              plain brain <tspan fontWeight={800}>73.56</tspan>
            </text>
          </g>
        </g>
      )}
      {gauge > 0.01 && (
        <g opacity={gauge}>
          <Label x={(GAUGE.x + NUM.x) / 2} y={176} text="bottle task" size={24} color={INK} />
          <Gauge id={ID} x={GAUGE.x} top={GAUGE.top} bot={GAUGE.bot} w={GAUGE.w} level={level} life={life} />
          <Label x={NUM.x} y={NUM.y} text={`${Math.round(level)}%`} size={60} weight={700} color={mix(INK, TEAL, rise95)} />
          {DOTS.map((d, i) => {
            const u = stag(dots, i, DOTS.length, 0.35);
            if (u < 0.01) return null;
            const ok = i < 2 ? 1 : i < 19 ? clamp(stag(rise95, i - 2, 17, 0.35)) : 0;
            return <circle key={i} cx={d.x} cy={d.y} r={5 * (0.6 + 0.4 * u)} fill={mix('#5d6676', TEAL, ok)} opacity={u} />;
          })}
        </g>
      )}

      {/* the arm, its frozen policy, the critic ring and the skill the agent rewrote */}
      {armOn > 0.01 && (
        <g opacity={clamp(armOn * 1.5)}>
          <Rail x0={60} x1={420} />
          <Bottle id={ID} x={pose.hx} y={pose.hy - 30} />
          <Arm pose={pose} />
          <Brain x={pose.cx} label={1} ice={1} glow={s.get(scene.iceGlow)} />
          <CriticRing x={pose.hx} y={pose.hy - 8} r={66} beat={lit} />
          <SkillFolder x={FOLDER.x} y={FOLDER.y} s={0.7} glow={lit} />
        </g>
      )}
      {agent > 0.01 && (
        <g opacity={agent}>
          <Label x={NOTE.x} y={NOTE.y - 56} text="AI agent" size={24} color={INK} weight={700} />
          <rect x={NOTE.x - 32} y={NOTE.y - 38} width={64} height={80} rx={6} fill="#161c25" stroke={INK} strokeWidth={2.5} />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={NOTE.x - 20} x2={NOTE.x - 20 + 40 * clamp(agent * 1.6 - i * 0.18)} y1={NOTE.y - 20 + i * 16} y2={NOTE.y - 20 + i * 16} stroke={DIM} strokeWidth={2.5} />
          ))}
          {write > 0.01 && (
            <g>
              <line x1={NOTE.x + 40} y1={NOTE.y} x2={lerp(NOTE.x + 40, FOLDER.x - 66, write)} y2={FOLDER.y} stroke={TEAL} strokeWidth={3} strokeDasharray="8 6" />
              <path d={`M${FOLDER.x - 78},${FOLDER.y - 9} L${FOLDER.x - 64},${FOLDER.y} L${FOLDER.x - 78},${FOLDER.y + 9}`} fill="none" stroke={TEAL} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(write * 2 - 1)} />
            </g>
          )}
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
