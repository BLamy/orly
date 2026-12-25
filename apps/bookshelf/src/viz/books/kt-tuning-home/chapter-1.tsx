// Tuning at Home, chapter 1: a to-scale memory tower (weights, gradients, optimizer state) is cut down to frozen
// weights plus a lime adapter sliver, then split into a home rig: attention on the cards, experts in processor memory.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  ADAPTER_LIT,
  BGHEX,
  Block,
  CARD,
  CARD_LIT,
  CPU_LIT,
  Card,
  CastDefs,
  CpuBar,
  EXPERT,
  GRAD,
  Glow,
  ICE,
  INK,
  Label,
  OPT,
  Padlock,
  SOFT,
  Sliver,
  StageLight,
  TROUBLE,
  VBracket,
  WEIGHT,
  WEIGHT_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  vis,
  ui,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-tuning-home-1';

// ── the tower, per parameter: weights 2 B, gradients 2 B, optimizer state 12 B, at 30 px a byte ──
const PX_BYTE = 30;
const TX = 500;
const TW = 280;
const BASE = 545;
const H_W = 2 * PX_BYTE;
const H_G = 2 * PX_BYTE;
const H_O = 12 * PX_BYTE;
const W_TOP = BASE - H_W; // 485
const TOWER_TOP = BASE - H_W - H_G - H_O; // 65

// ── the home rig ──
const CARD_W = 140;
const CARD_H = 86;
const CARD_Y = 90;
const CARDS = [0, 1, 2, 3].map((i) => ({ x: 150 + i * (CARD_W + 16), y: CARD_Y, w: CARD_W, h: CARD_H }));
const CARD_ONE = { x: 300, y: BASE - CARD_H, w: CARD_W, h: CARD_H }; // the single card of line 3
const LAYERS = 61;
const DENSE = 3;
const MOE = LAYERS - DENSE; // 58
const STACK = { x: 260, y: 216, w: 400, h: 190 };
const ATT_W = 22;
const BAR = { x: 110, y: 424, w: 690, h: 116 };
const COLS = [290, 560];
const COL_W = 230;
const ROW_H = 99 / 29;
const LOCK_BAR = { x: 545, y: 486 };

// ── the comparison column on the right ──
const PX_GB = 0.3; // 1,400 GB → 420 px
const GHOST = { x: 1110, w: 90, base: 540 };
const V2 = { base: 540, pxGb: 300 / 32.12, std: { x: 870, v: 32.12 }, kt: { x: 1080, v: 6.08 }, w: 120 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, at: number, dur: number, e = ease.enter, to = 1) => {
    const c = tl.channel(name, 0);
    tl.tween(c, to, { at, dur, ease: e });
    return c;
  };

  // L0: weights, then the slabs training drags behind them
  const wIn = ch('wIn', 0, 0.6, ease.move);
  const remember = ch('remember', voice.on(0, 'remembers') - 0.1, 1.2, ease.linear);
  const grad = ch('grad', voice.on(0, 'gradients') - 0.1, 0.9, ease.move);
  const opt = ch('opt', voice.on(0, 'optimizer') - 0.1, 1.3, ease.move);

  // L1: 671 billion, the 10.7 TB bracket, then the docs' 1,400 GB on the weights alone
  const count = ch('count', voice.on(1, 'six'), voice.after(1, 'billion') - voice.on(1, 'six'), ease.linear);
  const params = ch('params', voice.on(1, 'parameter') - 0.1, 0.5);
  const tb = ch('tb', voice.on(1, 'over') - 0.1, 0.8, ease.draw);
  const gb = ch('gb', voice.on(1, 'fourteen') - 0.1, 0.6);
  const alone = ch('alone', voice.on(1, 'weights alone') - 0.1, 0.5);

  // L2: the cut, the freeze, the two skinny matrices, the sliver
  const knife = ch('knife', voice.on(2, 'First cut') - 0.05, 0.8, ease.linear);
  const collapse = ch('collapse', voice.on(2, 'stop'), 1.2, ease.move);
  const lora = ch('lora', voice.on(2, 'Low rank') - 0.1, 1.0, ease.move);
  const freeze = ch('freeze', voice.on(2, 'freezes') - 0.1, 0.8);
  const ba = ch('ba', voice.on(2, 'two skinny') - 0.1, 0.9, ease.move);
  const r8 = ch('r8', voice.on(2, 'rank eight') - 0.1, 0.5);
  const fly = ch('fly', voice.on(2, 'sliver') - 0.15, 0.9, ease.move);

  // L3: somewhere to sit; the passes; it shrinks but stays; three books
  const out2 = ch('out2', voice.at(3), 0.6);
  const card1 = ch('card1', voice.on(3, 'somewhere') - 0.1, 0.6, ease.move);
  const pass = ch('pass', voice.on(3, 'forward') - 0.1, voice.after(3, 'pass') - voice.on(3, 'forward') + 0.3, ease.linear);
  const shrink = ch('shrink', voice.on(3, 'tower shrinks') - 0.1, 1.0, ease.move);
  const stay = ch('stay', voice.on(3, 'does not vanish') - 0.1, 0.6);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 560, y: 470, k: 2 }, { at: voice.at(3), dur: 1.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(4, 'same split') - 0.1, dur: 1.3, ease: ease.move });
  const bytesOut = ch('bytesOut', voice.at(1), 0.5);
  const books = ch('books', voice.on(3, 'first three') - 0.1, 1.1, ease.linear);

  // L4: the split, aimed at training
  const out3 = ch('out3', voice.at(4), 0.6);
  const lift = ch('lift', voice.on(4, 'same split') - 0.1, 1.3, ease.move);
  const attLbl = ch('attLbl', voice.on(4, 'attention') - 0.1, 0.5);
  const cards = ch('cards', voice.on(4, 'two to four') - 0.1, 0.8, ease.move);
  const att = ch('att', voice.on(4, 'two to four') + 0.4, 1.3, ease.move);
  const mixLbl = ch('mixLbl', voice.on(4, 'mixture') - 0.1, 0.5);
  const cpu = ch('cpu', voice.on(4, 'processor') - 0.15, 0.6, ease.move);
  const drop = ch('drop', voice.on(4, 'processor') + 0.2, 4.0, ease.linear);

  // L5: measured peak 70 GB beside the 1,400 GB ghost; too huge to run
  const out4 = ch('out4', voice.at(5), 0.5);
  const out4b = ch('out4b', voice.at(5), 0.5);
  const ghost = ch('ghost', voice.at(5), 1.0, ease.move);
  const peak = ch('peak', voice.on(5, 'measured') - 0.1, 1.2, ease.linear);
  const seventy = ch('seventy', voice.on(5, 'seventy') - 0.1, 0.9, ease.move);
  const stock = ch('stock', voice.on(5, 'stock') - 0.1, 0.6);
  const stamp = ch('stamp', voice.on(5, 'too huge') - 0.1, 0.4, ease.pop);

  // L6: DeepSeek-V2-Lite, two bars to scale
  const out5 = ch('out5', voice.at(6), 0.6);
  const v2 = ch('v2', voice.on(6, 'Deepseek') - 0.1, 0.6);
  const v2p = ch('v2p', voice.on(6, 'sixteen') - 0.1, 0.5);
  const kt = ch('kt', voice.on(6, 'six gigabytes') - 0.1, 0.9, ease.move);
  const cardMem = ch('cardMem', voice.on(6, 'card memory') - 0.1, 1.2, ease.linear);
  const std = ch('std', voice.on(6, 'standard') - 0.1, 1.5, ease.move);

  // L7: the rig, and three words
  const out6 = ch('out6', voice.at(7), 0.6);
  const nums = ch('nums', voice.on(7, 'home rig') - 0.1, 0.6);
  const freezeL = ch('freezeL', voice.on(7, 'freeze') - 0.1, 0.6);
  const trainL = ch('trainL', voice.on(7, 'train the sliver') - 0.1, 0.6);
  const trainP = ch('trainP', voice.on(7, 'train the sliver') - 0.1, 1.4, ease.linear);
  const splitL = ch('splitL', voice.on(7, 'split the memory') - 0.1, 0.9, ease.draw);

  return {
    tl, cam, bytesOut, life, wIn, remember, grad, opt, count, params, tb, gb, alone, knife, collapse, lora, freeze, ba, r8, fly,
    out2, card1, pass, shrink, stay, books, out3, lift, attLbl, cards, att, mixLbl, cpu, drop, out4, out4b, ghost, peak,
    seventy, stock, stamp, out5, v2, v2p, kt, cardMem, std, out6, nums, freezeL, trainL, trainP, splitL,
  };
}
const scene = buildScene();

interface R {
  x: number;
  y: number;
  w: number;
  h: number;
}
const lerpR = (a: R, b: R, t: number): R => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/** where plate i's attention strip sits once it is on its card */
function attTarget(i: number): R {
  const c = Math.min(3, Math.floor((i * 4) / LAYERS));
  const first = Math.ceil((c * LAYERS) / 4);
  const last = Math.ceil(((c + 1) * LAYERS) / 4) - 1;
  const n = last - first + 1;
  const k = i - first;
  const card = CARDS[c];
  return { x: card.x + 10, y: 72 + (k * 16) / n, w: card.w - 20, h: 16 / n + 0.3 };
}
/** where mixture plate j (0..57) lands in processor memory */
function barTarget(j: number): R {
  const col = j < 29 ? 0 : 1;
  const row = j % 29;
  return { x: COLS[col], y: BAR.y + 9 + row * ROW_H, w: COL_W, h: ROW_H - 0.8 };
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);

  const wIn = v(scene.wIn);
  const remember = v(scene.remember);
  const grad = v(scene.grad);
  const opt = v(scene.opt);
  const count = v(scene.count);
  const params = v(scene.params);
  const tb = v(scene.tb);
  const gb = v(scene.gb);
  const alone = v(scene.alone);
  const knife = v(scene.knife);
  const collapse = v(scene.collapse);
  const lora = v(scene.lora);
  const freeze = v(scene.freeze);
  const ba = v(scene.ba);
  const r8 = v(scene.r8);
  const fly = v(scene.fly);
  const out2 = v(scene.out2);
  const card1 = v(scene.card1);
  const pass = v(scene.pass);
  const shrink = v(scene.shrink);
  const stay = v(scene.stay);
  const books = v(scene.books);
  const out3 = v(scene.out3);
  const lift = v(scene.lift);
  const attLbl = v(scene.attLbl);
  const cards = v(scene.cards);
  const att = v(scene.att);
  const mixLbl = v(scene.mixLbl);
  const cpu = v(scene.cpu);
  const drop = v(scene.drop);
  const out4 = v(scene.out4);
  const out4b = v(scene.out4b);
  const ghost = v(scene.ghost);
  const peak = v(scene.peak);
  const seventy = v(scene.seventy);
  const stock = v(scene.stock);
  const stamp = v(scene.stamp);
  const out5 = v(scene.out5);
  const v2 = v(scene.v2);
  const v2p = v(scene.v2p);
  const kt = v(scene.kt);
  const cardMem = v(scene.cardMem);
  const std = v(scene.std);
  const out6 = v(scene.out6);
  const nums = v(scene.nums);
  const freezeL = v(scene.freezeL);
  const trainL = v(scene.trainL);
  const trainP = v(scene.trainP);
  const splitL = v(scene.splitL);

  const els: ReactNode[] = [];
  const hud: ReactNode[] = [];
  const cam = s.get(scene.cam);
  const toS = (x: number, y: number) => ({ x: 640 + (x - cam.x) * cam.k, y: 360 + (y - cam.y) * cam.k });
  const spin = life * 0.35;

  // ── tower phase (before the split) ──
  const towerPhase = lift < 1;
  const bytesOut = v(scene.bytesOut);
  const keep = 1 - collapse;
  const hG = H_G * grad * keep;
  const hO = H_O * opt * keep;
  const wColor = mix(WEIGHT, ICE, 0.62 * freeze);
  const slabIn = smooth(wIn);
  const slab: R = { x: TX, y: W_TOP + (1 - slabIn) * 40, w: TW, h: H_W };
  const dots = (r: R, key: string, op: number) =>
    op > 0.01 && <rect key={key} x={r.x} y={r.y} width={r.w} height={r.h} fill={`url(#${UID}-dots)`} opacity={op} />;

  if (towerPhase) {
    const tOp = slabIn * (1 - smooth(lift, 0, 0.35));
    // ghost of the old tower, after the cut
    const ghostOp = smooth(collapse, 0.3, 1) * (1 - out3) * 0.6 * (1 + 0.7 * bump(shrink));
    if (ghostOp > 0.01) {
      els.push(
        <g key="ghostTower" opacity={ghostOp}>
          <rect x={TX} y={TOWER_TOP} width={TW} height={W_TOP - TOWER_TOP} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 7" />
          <path d={`M${TX},${TOWER_TOP} l26,-14 h${TW} l-26,14 M${TX + TW + 26},${TOWER_TOP - 14} v${W_TOP - TOWER_TOP}`} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 7" />
        </g>,
      );
    }
    // arrow: the tower comes down
    if (shrink > 0.01 && out3 < 1) {
      const ay = lerp(TOWER_TOP + 10, W_TOP - 30, smooth(shrink));
      els.push(
        <g key="shrinkArrow" opacity={vis(shrink * 4, out3)}>
          <line x1={TX + TW * 0.82} y1={TOWER_TOP + 10} x2={TX + TW * 0.82} y2={ay} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${TX + TW * 0.82 - 16},${ay - 12} L${TX + TW * 0.82},${ay + 6} L${TX + TW * 0.82 + 16},${ay - 12}`} fill="none" stroke={SOFT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </g>,
      );
    }
    // weights slab
    const passY = pass < 0.5 ? lerp(BASE, W_TOP, pass * 2) : lerp(W_TOP, BASE, (pass - 0.5) * 2);
    els.push(
      <g key="tower" opacity={tOp}>
        <Glow uid={UID} kind="glowBlue" x={TX + TW / 2} y={W_TOP + 30} r={260} opacity={0.25 + 0.5 * bump(remember) + 0.5 * stay + 0.4 * bump(alone)} />
        <Block uid={UID} x={slab.x} y={slab.y} w={slab.w} h={slab.h} color={wColor} top={hG + hO < 1} />
        {dots(slab, 'dW', 0.5 - 0.25 * freeze)}
        {pass > 0 && pass < 1 && <rect x={TX} y={passY - 4} width={TW} height={8} fill="#ffffff" opacity={0.75 * bump(pass * 1.0 > 1 ? 1 : pass * 6)} />}
        {hG > 0.3 && (
          <>
            <Block uid={UID} x={TX} y={W_TOP - hG} w={TW} h={hG} color={GRAD} top={hO < 1} />
            {dots({ x: TX, y: W_TOP - hG, w: TW, h: hG }, 'dG', 0.4)}
          </>
        )}
        {hO > 0.3 && (
          <>
            <Block uid={UID} x={TX} y={W_TOP - hG - hO} w={TW} h={hO} color={OPT} />
            {dots({ x: TX, y: W_TOP - hG - hO, w: TW, h: hO }, 'dO', 0.4)}
          </>
        )}
        {/* names inside the slabs */}
        <Label x={TX + TW / 2} y={slab.y + 39} text="weights · 2 bytes" size={28} color="#ffffff" opacity={slabIn * (1 - freeze) * (1 - bytesOut)} halo={false} />
        <Label x={TX + TW / 2} y={slab.y + 40} text="weights" size={30} color="#ffffff" weight={700} opacity={bytesOut * (1 - freeze)} halo={false} />
        <Label x={TX + TW / 2 - 18} y={slab.y + 40} text="frozen weights" size={30} color="#0c2338" weight={700} opacity={freeze} halo={false} />
        <Padlock x={TX + TW - 30} y={slab.y + 25} s={0.75} opacity={freeze} color="#0c2338" />
        <Label x={TX + TW / 2} y={W_TOP - hG / 2 + 10} text="gradients · 2 bytes" size={28} color="#1d1405" weight={700} opacity={smooth(grad, 0.35, 0.8) * smooth(keep, 0.7, 1) * (1 - bytesOut)} halo={false} />
        <Label x={TX + TW / 2} y={W_TOP - hG / 2 + 10} text="gradients" size={30} color="#1d1405" weight={700} opacity={bytesOut * smooth(keep, 0.7, 1)} halo={false} />
        <Label x={TX + TW / 2} y={W_TOP - hG - hO / 2 - 4 + 16 * bytesOut} text="optimizer state" size={32} color="#ffffff" weight={700} opacity={smooth(opt, 0.1, 0.45) * smooth(keep, 0.6, 1)} halo={false} />
        <Label x={TX + TW / 2} y={W_TOP - hG - hO / 2 + 34} text="12 bytes" size={28} color="#ffe3df" opacity={smooth(opt, 0.2, 0.55) * smooth(keep, 0.6, 1) * (1 - bytesOut)} halo={false} />
      </g>,
    );
    // knife
    if (knife > 0 && knife < 1) {
      const kx = lerp(TX - 60, TX + TW + 80, knife);
      els.push(
        <g key="knife" opacity={bump(knife)}>
          <line x1={TX - 60} y1={W_TOP} x2={kx} y2={W_TOP} stroke="#ffffff" strokeWidth={3} />
          <circle cx={kx} cy={W_TOP} r={7} fill="#ffffff" />
          <Glow uid={UID} kind="glowWhite" x={kx} y={W_TOP} r={40} />
        </g>,
      );
    }
  }

  // ── L1 numbers ──
  const l1Out = out2;
  const cOp = vis(params + (count > 0 ? 1 : 0), l1Out);
  if (cOp > 0.01) {
    hud.push(<Label key="count" x={440} y={150} text={`${Math.round(671 * count)} billion`} size={56} color={INK} anchor="end" weight={700} opacity={cOp} />);
    hud.push(<Label key="params" x={440} y={186} text="parameters" size={28} color={SOFT} anchor="end" opacity={vis(params, Math.max(l1Out, lora))} />);
  }
  if (tb > 0.01 && l1Out < 1) {
    const yTop = lerp(BASE, TOWER_TOP, smooth(tb));
    hud.push(
      <g key="tb" opacity={1 - l1Out}>
        <VBracket x={470} y0={yTop} y1={BASE} side="left" color={INK} />
        <Label x={440} y={340} text="10.7 TB" size={96} color={INK} anchor="end" weight={800} opacity={smooth(tb, 0.4, 1)} />
        <Label x={440} y={380} text="full fine-tune" size={28} color={SOFT} anchor="end" opacity={smooth(tb, 0.4, 1)} />
      </g>,
    );
  }
  if (gb > 0.01 && l1Out < 1) {
    hud.push(
      <g key="gb" opacity={1 - l1Out}>
        <VBracket x={TX + TW + 40} y0={W_TOP} y1={BASE} side="right" color={WEIGHT_LIT} opacity={gb} />
        <Label x={TX + TW + 62} y={BASE - 4} text="1,400 GB" size={72} color={WEIGHT_LIT} anchor="start" weight={800} opacity={gb} />
        <Label x={TX + TW + 64} y={W_TOP - 30} text="the docs' number" size={26} color={SOFT} anchor="start" opacity={gb * (1 - alone)} />
        <Label x={TX + TW + 64} y={W_TOP - 30} text="weights alone" size={28} color={WEIGHT_LIT} anchor="start" opacity={alone} />
      </g>,
    );
  }

  // ── L2 close-up: one matrix and its two skinny partners ──
  const cuOp = vis(lora, out2);
  if (cuOp > 0.01) {
    const from: R = { x: TX + 20, y: W_TOP + 5, w: 50, h: 50 };
    const to: R = { x: 880, y: 120, w: 230, h: 230 };
    const W = lerpR(from, to, smooth(lora));
    const bR: R = { x: to.x + to.w + 22, y: to.y, w: 5, h: to.h };
    const aR: R = { x: to.x, y: to.y + to.h + 22, w: to.w, h: 5 };
    const baIn = smooth(ba);
    hud.push(
      <g key="closeup" opacity={cuOp}>
        <rect x={W.x + 5} y={W.y + 7} width={W.w} height={W.h} fill="#000" opacity={0.35} />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} fill={mix(WEIGHT, ICE, 0.62 * freeze)} />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} fill={`url(#${UID}-dots)`} opacity={0.4} />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} fill={`url(#${UID}-shadeX)`} />
        <Label x={W.x + W.w / 2} y={W.y + W.h / 2 + 10} text="4096×4096" size={30} color={freeze > 0.5 ? '#0c2338' : '#ffffff'} weight={700} opacity={smooth(lora, 0.7, 1)} halo={false} />
        <Padlock x={W.x + W.w / 2} y={W.y + W.h / 2 + 52} s={0.8} opacity={freeze * smooth(lora, 0.8, 1)} color="#0c2338" />
        <Label x={to.x + to.w / 2} y={to.y - 18} text="an example" size={24} color={SOFT} opacity={smooth(lora, 0.7, 1)} />
        {baIn > 0.01 && (
          <>
            <Sliver uid={UID} x={bR.x + (1 - baIn) * 60} y={bR.y} w={bR.w} h={bR.h} opacity={baIn} glow={0.5 + 0.5 * bump(r8)} />
            <Sliver uid={UID} x={aR.x} y={aR.y + (1 - baIn) * 50} w={aR.w} h={aR.h} opacity={baIn} glow={0.5 + 0.5 * bump(r8)} />
            <Label x={bR.x + 20} y={bR.y + bR.h / 2} text="B" size={30} color={ADAPTER_LIT} anchor="start" weight={700} opacity={baIn} />
            <Label x={aR.x} y={aR.y + 44} text="A" size={30} color={ADAPTER_LIT} anchor="start" weight={700} opacity={baIn} />
            <Label x={bR.x + 6} y={aR.y + 46} text="rank 8" size={34} color={ADAPTER_LIT} anchor="end" weight={700} opacity={r8} />
          </>
        )}
      </g>,
    );
  }

  // ── the lime sliver ──
  // after the fly it rides the slab, then the stack, then splits onto the cards
  const sliverOnSlab: R = { x: TX, y: W_TOP - 9, w: TW, h: 7 };
  if (fly > 0.01) {
    const flyP = smooth(fly);
    if (fly < 1) {
      const aFrom: R = { x: 880, y: 372, w: 230, h: 5 };
      const bFrom: R = { x: 1132, y: 120, w: 5, h: 230 };
      const a = lerpR(aFrom, sliverOnSlab, flyP);
      const b = lerpR(bFrom, sliverOnSlab, flyP);
      els.push(<Sliver key="flyA" uid={UID} x={a.x} y={a.y} w={a.w} h={a.h} glow={1} />);
      els.push(<Sliver key="flyB" uid={UID} x={b.x} y={b.y} w={b.w} h={b.h} glow={1} opacity={1 - smooth(fly, 0.7, 1)} />);
    } else {
      const liftP = smooth(lift);
      const onStack: R = { x: STACK.x, y: STACK.y - 10, w: STACK.w, h: 7 };
      const base = lerpR(sliverOnSlab, onStack, liftP);
      if (att <= 0.01) {
        els.push(<Sliver key="sl" uid={UID} x={base.x} y={base.y} w={base.w} h={base.h} glow={0.4 + 0.6 * bump(stay)} />);
      } else {
        CARDS.forEach((c, i) => {
          const p = smooth(stag(att, i, 4, 2));
          const piece: R = { x: base.x + (i * base.w) / 4, y: base.y, w: base.w / 4 - 2, h: base.h };
          const r = lerpR(piece, { x: c.x + 10, y: 61, w: c.w - 20, h: 7 }, p);
          const pulse = trainP > 0 ? bump(clamp01(trainP * 1.6 - i * 0.2)) : 0;
          els.push(<Sliver key={`sl${i}`} uid={UID} x={r.x} y={r.y} w={r.w} h={r.h} glow={0.4 + 0.6 * pulse + 0.4 * trainL} />);
        });
      }
    }
  }

  // ── L3: one card, three books ──
  const c1Op = vis(card1, 0);
  const cardsIn = smooth(cards);
  const oneCard = lerpR(CARD_ONE, CARDS[0], cardsIn);
  if (c1Op > 0.01) {
    els.push(<Card key="card0" uid={UID} x={oneCard.x} y={oneCard.y + (1 - smooth(card1)) * 30} w={oneCard.w} h={oneCard.h} opacity={c1Op} spin={spin} name="" glow={0.3 + 0.4 * bump(peak) + 0.5 * bump(cardMem)} />);
    const pc = toS(CARD_ONE.x + CARD_W / 2, CARD_ONE.y);
    hud.push(<Label key="oneCardL" x={pc.x} y={pc.y - 22} text="one card" size={32} color={CARD_LIT} weight={700} opacity={vis(card1, Math.max(out3, cards * 3))} />);
  }
  for (let i = 1; i < 4; i++) {
    const p = smooth(stag(cards, i - 1, 3, 1.5));
    if (p < 0.01) continue;
    const c = CARDS[i];
    els.push(<Card key={`card${i}`} uid={UID} x={c.x + (1 - p) * 40} y={c.y} w={c.w} h={c.h} opacity={p} spin={spin} name="" glow={0.3 + 0.4 * bump(peak) + 0.5 * bump(cardMem)} />);
  }
  if (cards > 0.01) {
    const lblOp = smooth(cards, 0.5, 1);
    els.push(<Label key="cardsL" x={454} y={208} text="2–4 RTX 4090s" size={26} color={CARD_LIT} opacity={lblOp * (1 - nums)} />);
    els.push(<Label key="cardsL2" x={454} y={208} text="≈70 GB on the cards" size={26} color={CARD_LIT} opacity={nums} />);
  }
  if (stay > 0.01 && out3 < 1) {
    const p0 = toS(TX, W_TOP - 14);
    hud.push(<Label key="stay" x={p0.x} y={p0.y - 22} text="still in memory" size={36} color={ICE} anchor="start" weight={700} opacity={vis(stay, out3)} />);
  }
  if (books > 0.01 && out3 < 1) {
    const B = [
      { t: 'split memory', c: CPU_LIT },
      { t: 'experts', c: EXPERT },
      { t: 'precision', c: WEIGHT_LIT },
    ];
    B.forEach((b, i) => {
      const p = smooth(stag(books, i, 3, 1));
      if (p < 0.01) return;
      const y = 186 - i * 52;
      const x = 110 - (1 - p) * 120 + (i === 1 ? 14 : i === 2 ? -8 : 0);
      hud.push(
        <g key={`book${i}`} opacity={p * (1 - out3)}>
          <rect x={x} y={y} width={270} height={44} rx={5} fill={mix(b.c, '#0a0e1a', 0.55)} stroke={b.c} strokeWidth={2.5} />
          <rect x={x + 12} y={y} width={6} height={44} fill={b.c} opacity={0.8} />
          <rect x={x + 252} y={y} width={6} height={44} fill={b.c} opacity={0.8} />
          <Label x={x + 135} y={y + 31} text={b.t} size={26} color="#ffffff" weight={700} halo={false} />
        </g>,
      );
    });
  }

  // ── L4+: the stack of 61 layers, split ──
  if (lift > 0.01) {
    const liftP = smooth(lift);
    const box = lerpR(slab, STACK, liftP);
    const gapP = smooth(lift, 0.4, 1);
    const ph = box.h / LAYERS;
    const plates: ReactNode[] = [];
    const attCol = mix(WEIGHT_LIT, ICE, 0.35);
    const mixBase = mix(EXPERT, '#0a0e1a', 0.45);
    for (let i = 0; i < LAYERS; i++) {
      const own: R = { x: box.x, y: box.y + i * ph, w: box.w, h: ph - 0.9 * gapP };
      const attOwn: R = i < DENSE ? own : { x: own.x, y: own.y, w: ATT_W * (box.w / STACK.w), h: own.h };
      const ap = smooth(clamp01(att * 1.4 - (i / LAYERS) * 0.4));
      const ar = lerpR(attOwn, attTarget(i), ap);
      plates.push(<rect key={`a${i}`} x={ar.x} y={ar.y} width={ar.w} height={Math.max(0.6, ar.h)} fill={attCol} />);
      if (i >= DENSE) {
        const j = i - DENSE;
        const mixOwn: R = { x: own.x + attOwn.w + 2 * gapP, y: own.y, w: own.w - attOwn.w - 2 * gapP, h: own.h };
        const raw = stag(drop, j, MOE, 5);
        const dp = raw * raw; // falls, then lands
        const mr = lerpR(mixOwn, barTarget(j), dp);
        plates.push(<rect key={`m${i}`} x={mr.x} y={mr.y} width={mr.w} height={Math.max(0.6, mr.h)} fill={mixBase} />);
        plates.push(<rect key={`t${i}`} x={mr.x} y={mr.y} width={mr.w} height={Math.max(0.6, mr.h)} fill={`url(#${UID}-ticks)`} opacity={0.9} />);
      }
    }
    const lockP = smooth(drop, 0.2, 0.9);
    els.push(
      <g key="stack" opacity={smooth(lift, 0, 0.3)}>
        <Glow uid={UID} kind="glowBlue" x={box.x + box.w / 2} y={box.y + box.h / 2} r={300} opacity={0.35 * (1 - smooth(drop, 0, 0.6))} />
        {plates}
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={ICE} opacity={0.08 * (1 - smooth(att))} />
      </g>,
    );
    els.push(<Padlock key="lock" x={lerp(box.x + box.w - 32, LOCK_BAR.x, lockP)} y={lerp(box.y + box.h / 2, LOCK_BAR.y, lockP)} s={0.85} opacity={smooth(lift, 0.5, 1)} color={mix(ICE, '#ffffff', freezeL)} />);
    if (freezeL > 0.01) els.push(<Glow key="lockG" uid={UID} kind="glowBlue" x={LOCK_BAR.x} y={LOCK_BAR.y} r={70} opacity={freezeL} />);
    // labels
    els.push(<Label key="attL" x={box.x - 16} y={box.y + box.h / 2 + 10} text="attention" size={30} color={WEIGHT_LIT} anchor="end" opacity={vis(attLbl, out4)} />);
    els.push(<Label key="mixL" x={STACK.x + STACK.w + 34} y={STACK.y + STACK.h / 2 + 10} text="58 mixture layers" size={28} color={EXPERT} anchor="start" opacity={vis(mixLbl, out4b)} />);
  }

  // processor memory (drawn under the plates)
  const cpuIn = smooth(cpu);
  const under: ReactNode[] = [];
  if (cpuIn > 0.01) {
    const landed = drop * (MOE + 5) - 5;
    const thud = landed > 0 && landed < MOE ? 1 - (landed - Math.floor(landed)) : 0;
    under.push(<CpuBar key="cpu" uid={UID} x={BAR.x} y={BAR.y + (1 - cpuIn) * 40} w={BAR.w} h={BAR.h} opacity={cpuIn} glow={0.2 + 0.35 * thud * thud + 0.4 * freezeL} />);
    under.push(<Label key="cpuL" x={BAR.x + 90} y={BAR.y + 66 - 18 * nums} text="CPU RAM" size={30} color="#ffffff" weight={700} opacity={cpuIn} halo={false} />);
    under.push(<Label key="cpuN" x={BAR.x + 90} y={BAR.y + 84} text="1.2–1.3 TB" size={26} color={mix(CPU_LIT, '#ffffff', 0.4)} opacity={nums} halo={false} />);
  }

  // attention bar labels on the cards are implied; the cards glow while the 70 GB is measured
  // ── L5: 1,400 GB ghost and the measured 70 GB ──
  const r5: ReactNode[] = [];
  const g5 = vis(ghost, out5);
  if (g5 > 0.01) {
    const gh = 1400 * PX_GB * smooth(ghost);
    const gy = GHOST.base - gh;
    const stroke = mix(WEIGHT_LIT, TROUBLE, stock);
    r5.push(
      <g key="ghost5" opacity={g5}>
        <rect x={GHOST.x} y={gy} width={GHOST.w} height={gh} fill={stroke} opacity={0.1} />
        <rect x={GHOST.x} y={gy} width={GHOST.w} height={gh} fill="none" stroke={stroke} strokeWidth={2.5} strokeDasharray="9 7" />
        <Label x={GHOST.x - 22} y={gy + 36} text="1,400 GB" size={44} color={mix(WEIGHT_LIT, '#ffffff', 0.25)} anchor="end" weight={800} />
        <Label x={GHOST.x - 22} y={gy + 70} text="in theory" size={24} color={SOFT} anchor="end" />
      </g>,
    );
    const sv = smooth(seventy);
    if (seventy > 0.01) {
      const h70 = 70 * PX_GB * sv;
      // four green streams leave the cards and pile up at the foot of the ghost
      CARDS.forEach((c, i) => {
        const p = smooth(clamp01(seventy * 1.5 - i * 0.12));
        if (p <= 0.01 || p >= 0.99) return;
        const x = lerp(c.x + c.w / 2, GHOST.x + GHOST.w / 2, p);
        const y = lerp(c.y + c.h / 2, GHOST.base - 10, p) - Math.sin(Math.PI * p) * 60;
        r5.push(<circle key={`st${i}`} cx={x} cy={y} r={8} fill={CARD_LIT} opacity={g5} />);
      });
      r5.push(
        <g key="seventy" opacity={g5}>
          <Glow uid={UID} kind="glowGreen" x={GHOST.x + GHOST.w / 2} y={GHOST.base - 10} r={70} opacity={sv} />
          <rect x={GHOST.x} y={GHOST.base - h70} width={GHOST.w} height={h70} fill={CARD_LIT} />
          <Label x={GHOST.x - 22} y={GHOST.base - 8} text="70 GB" size={100} color={CARD_LIT} anchor="end" weight={800} opacity={smooth(seventy, 0.3, 1)} />
          <Label x={GHOST.x - 24} y={GHOST.base + 30} text="measured, all cards" size={24} color={SOFT} anchor="end" opacity={smooth(seventy, 0.3, 1)} />
        </g>,
      );
    }
    r5.push(<Label key="stockL" x={1050} y={262} text="stock path" size={26} color={TROUBLE} weight={700} opacity={stock * (1 - out5)} />);
    if (stamp > 0.01) {
      const k = 1.6 - 0.6 * stamp;
      r5.push(
        <g key="stamp" transform={`translate(1050, 330) rotate(-7) scale(${k})`} opacity={clamp01(stamp * 2) * (1 - out5)}>
          <rect x={-155} y={-34} width={310} height={68} rx={8} fill={BGHEX} fillOpacity={0.75} stroke={TROUBLE} strokeWidth={4} />
          <text x={0} y={12} textAnchor="middle" fontSize={32} fontFamily={ui} fontWeight={800} fill={TROUBLE} letterSpacing={1}>
            TOO HUGE TO RUN
          </text>
        </g>,
      );
    }
  }

  // ── L6: DeepSeek-V2-Lite ──
  const o6 = 1 - out6;
  if (v2 > 0.01 && o6 > 0.01) {
    r5.push(<Label key="v2" x={1030} y={112} text="DeepSeek-V2-Lite" size={34} color={INK} weight={700} opacity={v2 * o6} />);
    r5.push(<Label key="v2p" x={1030} y={148} text="15.7B parameters" size={26} color={SOFT} opacity={v2p * o6} />);
    const bars = [
      { b: V2.std, p: smooth(std), col: '#7d8aa0', name: 'standard stack', val: '32.12 GB', vc: INK },
      { b: V2.kt, p: smooth(kt), col: CARD, name: 'KTransformers', val: '6.08 GB', vc: CARD_LIT },
    ];
    bars.forEach((B, i) => {
      if (B.p < 0.01) return;
      const h = B.b.v * V2.pxGb * B.p;
      r5.push(
        <g key={`bar${i}`} opacity={o6}>
          <rect x={B.b.x} y={V2.base - h} width={V2.w} height={h} fill={B.col} />
          <rect x={B.b.x} y={V2.base - h} width={V2.w} height={h} fill={`url(#${UID}-shadeX)`} />
          <rect x={B.b.x} y={V2.base - h} width={V2.w} height={2} fill="#ffffff" opacity={0.5} />
          <Label x={B.b.x + V2.w / 2} y={V2.base - h - 14} text={B.val} size={40} color={B.vc} weight={800} opacity={smooth(B.p, i ? 0.5 : 0.75, 1)} />
          <Label x={B.b.x + V2.w / 2} y={V2.base + 32} text={B.name} size={24} color={i ? CARD_LIT : SOFT} opacity={smooth(B.p, 0, 0.4)} />
        </g>,
      );
    });
    r5.push(<line key="v2base" x1={860} y1={V2.base} x2={1200} y2={V2.base} stroke={SOFT} strokeWidth={2} opacity={v2 * o6 * smooth(kt, 0, 0.3)} />);
  }

  // ── L7: three words ──
  if (splitL > 0.01) {
    const x1 = lerp(BAR.x, 830, smooth(splitL));
    r5.push(<line key="split" x1={BAR.x} y1={312} x2={x1} y2={312} stroke={INK} strokeWidth={3} strokeDasharray="12 9" opacity={0.8} />);
    r5.push(<Label key="splitL" x={860} y={322} text="split the memory" size={32} color={INK} anchor="start" weight={700} opacity={smooth(splitL, 0.3, 1)} />);
  }
  r5.push(<Label key="trainL" x={860} y={98} text="train the sliver" size={32} color={ADAPTER_LIT} anchor="start" weight={700} opacity={trainL} />);
  r5.push(<Label key="freezeL" x={860} y={494} text="freeze the giant" size={32} color={ICE} anchor="start" weight={700} opacity={freezeL} />);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-dots`} width={14} height={14} patternUnits="userSpaceOnUse" patternTransform={`translate(${(life * 5) % 14}, ${(life * 2) % 14})`}>
          <circle cx={7} cy={7} r={1.7} fill="#ffffff" />
        </pattern>
        <pattern id={`${UID}-ticks`} width={7} height={40} patternUnits="userSpaceOnUse" patternTransform={`translate(${(life * 3) % 7}, 0)`}>
          <rect x={1} y={0} width={4.5} height={40} fill={EXPERT} />
        </pattern>
      </defs>
      <StageLight uid={UID} />
      <Camera {...cam}>
        {under}
        {els}
      </Camera>
      {hud}
      {r5}
    </g>
  );
}
export const vizScene = () => scene;
