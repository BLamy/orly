// Replay QA, chapter 2: one run of the Acme checkout journey lays down the tape, tick by tick, until a red 500 lands near its end.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ACME,
  AMBER,
  Agent,
  Arrow,
  Backdrop,
  Browser,
  CardBody,
  DIM,
  HALO,
  INK,
  Playhead,
  RED,
  SOFT,
  StatusChip,
  TAPE,
  TAPE_HI,
  Tape,
  Thread,
  Txt,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
  tapeTicks,
  tapeX,
  textW,
  ui,
} from './cast';
import type { AcmePage } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'replay-qa-2';

// ── the tape ──────────────────────────────────────────────────────────────
const TX = 200;
const TW = 1000;
const TH = 108;
const TY0 = 384;
const TY1 = 300;
const PAD = TH * 0.14;
const ROW_H = (TH - PAD * 2) / 3;
const rowY = (ty: number, r: number) => ty + PAD + ROW_H * (r + 0.5);
const uX = (u: number) => tapeX(TX, TW, TH, u);
const TICKS = tapeTicks(2024, 3, 120).filter((t) => t.row !== 1);
const NET_U = [0.05, 0.11, 0.19, 0.26, 0.33, 0.4, 0.53, 0.62, 0.71, 0.79, 0.86];
const PAY_U = 0.885;
const FAIL_U = 0.92;
const STEPS = [
  { label: 'browse', u: 0.06, cx: 350 },
  { label: 'add item', u: 0.3, cx: 484 },
  { label: 'check out', u: 0.56, cx: 638 },
  { label: 'pay', u: FAIL_U, cx: 776 },
];

// where the recording head is at each moment of the chapter (seconds → 0..1 of the run)
const REC_KEYS: [number, number][] = [
  [voice.on(2, 'recorder'), 0],
  [voice.end(2), 0.12],
  [voice.end(3), 0.3],
  [voice.end(4), 0.5],
  [voice.at(5) + 0.5, 0.56],
  [voice.end(5), 0.8],
  [voice.on(6, 'request'), PAY_U],
  [voice.on(6, 'five hundred'), FAIL_U],
  [voice.end(7), 0.975],
  [voice.on(8, 'four minutes'), 1],
];
function headAt(t: number): number {
  if (t <= REC_KEYS[0][0]) return 0;
  for (let i = 1; i < REC_KEYS.length; i++) {
    const [t1, u1] = REC_KEYS[i];
    const [t0, u0] = REC_KEYS[i - 1];
    if (t <= t1) return lerp(u0, u1, (t - t0) / (t1 - t0));
  }
  return 1;
}

// ── the browser and the pointer the agent drives ──────────────────────────
const BX = 280;
const BY = 50;
const BW = 560;
const BH = 290;
const CUR: [number, number, number][] = [
  [0.03, 560, 120],
  [0.08, 381, 240],
  [0.15, 560, 240],
  [0.22, 739, 240],
  [0.28, 739, 292],
  [0.34, 520, 190],
  [0.5, 721, 266],
  [0.6, 480, 194],
  [0.86, 600, 194],
  [0.9, 384, 259],
  [1, 384, 259],
];
function cursorAt(u: number): [number, number] {
  if (u <= CUR[0][0]) return [CUR[0][1], CUR[0][2]];
  for (let i = 1; i < CUR.length; i++) {
    if (u <= CUR[i][0]) {
      const v = smooth((u - CUR[i - 1][0]) / (CUR[i][0] - CUR[i - 1][0]));
      return [lerp(CUR[i - 1][1], CUR[i][1], v), lerp(CUR[i - 1][2], CUR[i][2], v)];
    }
  }
  return [CUR[CUR.length - 1][1], CUR[CUR.length - 1][2]];
}
function pageAt(u: number, failed: boolean): AcmePage {
  if (u < 0.3) return 'products';
  if (u < 0.56) return 'cart';
  return failed ? 'failed' : 'checkout';
}
function focusAt(x: number, y: number): number {
  if (y < 152 || y > 318) return -1;
  for (let i = 0; i < 3; i++) if (x >= 304 + i * 178.7 && x <= 304 + i * 178.7 + 154.7) return i;
  return -1;
}

// four key presses that land twice
const KEY_T = [0.5, 0.62, 0.74, 0.86];
const CHAR_W = 14.64;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const turn = ch('turn');
  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });

  // the recording head
  const head = ch('head');
  for (let i = 1; i < REC_KEYS.length; i++) {
    tl.tween(head, REC_KEYS[i][1], { at: REC_KEYS[i - 1][0], dur: REC_KEYS[i][0] - REC_KEYS[i - 1][0], ease: ease.linear });
  }

  // line 0: the journey
  const tapeIn = ch('tapeIn');
  tl.tween(tapeIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const card = ch('card');
  tl.tween(card, 1, { at: voice.on(0, 'journey') - 0.1, dur: 0.6, ease: ease.enter });
  const named = ch('named');
  tl.tween(named, 1, { at: voice.on(0, 'named'), dur: 0.5, ease: ease.enter });
  const acme = ch('acme');
  tl.tween(acme, 1, { at: voice.on(0, 'Acme'), dur: 0.5, ease: ease.enter });
  const steps = STEPS.map((_, i) => ch(`step${i}`));
  tl.tween(steps[0], 1, { at: voice.on(0, 'browse'), dur: 0.4, ease: ease.pop });
  tl.tween(steps[1], 1, { at: voice.on(0, 'add'), dur: 0.4, ease: ease.pop });
  tl.tween(steps[2], 1, { at: voice.on(0, 'check out'), dur: 0.4, ease: ease.pop });
  tl.tween(steps[3], 1, { at: voice.on(0, 'pay') - 0.05, dur: 0.4, ease: ease.pop });
  const fly = ch('fly');
  tl.tween(fly, 1, { at: voice.at(1), dur: 1.1, ease: ease.move });

  // line 1: a real browser
  const morph = ch('morph');
  tl.tween(morph, 1, { at: voice.at(1), dur: 0.9, ease: ease.move });
  const agent = ch('agent');
  tl.tween(agent, 1, { at: voice.on(1, 'agent'), dur: 0.5, ease: ease.enter });
  const real = ch('real');
  tl.tween(real, 1, { at: voice.on(1, 'real'), dur: 0.5, ease: ease.enter });
  const urlNote = ch('urlNote');
  tl.tween(urlNote, 1, { at: voice.on(1, 'target'), dur: 0.5, ease: ease.enter });
  const notModel = ch('notModel');
  tl.tween(notModel, 1, { at: voice.on(1, 'Not a model'), dur: 0.5, ease: ease.enter });
  const mock = ch('mock');
  tl.tween(mock, 1, { at: voice.on(1, 'Not a model'), dur: 1.6, ease: ease.move });
  const out1 = ch('out1');
  tl.tween(out1, 1, { at: voice.on(2, 'first'), dur: 0.5, ease: ease.move });

  // line 2: the recorder rolls
  const load = ch('load');
  tl.tween(load, 1, { at: voice.on(1, 'URL'), dur: 0.3, ease: ease.enter });
  const url = ch('url');
  tl.tween(url, 1, { at: voice.on(1, 'target') - 0.3, dur: 0.6, ease: ease.linear });
  const nav = ch('nav');
  tl.tween(nav, 1, { at: voice.on(2, 'first') - 0.1, dur: 1.0, ease: ease.linear });
  const recLamp = ch('recLamp');
  tl.tween(recLamp, 1, { at: voice.on(2, 'recorder'), dur: 0.4, ease: ease.enter });
  const watch = ch('watch');
  tl.tween(watch, 1, { at: voice.on(2, 'bottom'), dur: 0.5, ease: ease.enter });
  tl.tween(watch, 0, { at: voice.end(2) + 1.6, dur: 0.5, ease: ease.move });

  // line 3: every change; replaying
  const rowPage = ch('rowPage');
  tl.tween(rowPage, 1, { at: voice.on(3, 'Every change'), dur: 0.5, ease: ease.enter });
  const replay = ch('replay');
  const r0 = voice.on(3, 'Replaying');
  const r1 = voice.on(3, 'any moment');
  tl.tween(replay, headAt(r1), { at: r0, dur: r1 - r0, ease: ease.linear });
  const replayOn = ch('replayOn');
  tl.tween(replayOn, 1, { at: r0, dur: 0.3, ease: ease.enter });
  tl.tween(replayOn, 0, { at: voice.end(3) + 0.3, dur: 0.4, ease: ease.move });
  const cost = ch('cost');
  tl.tween(cost, 1, { at: voice.on(3, 'three percent'), dur: 0.5, ease: ease.enter });
  tl.tween(cost, 0, { at: voice.at(4) + 0.4, dur: 0.4, ease: ease.move });
  const replayLabel = ch('replayLabel');
  tl.tween(replayLabel, 1, { at: r0, dur: 0.5, ease: ease.enter });
  tl.tween(replayLabel, 0, { at: voice.at(4) + 0.4, dur: 0.4, ease: ease.move });

  // line 4: network
  const rowNet = ch('rowNet');
  tl.tween(rowNet, 1, { at: voice.on(4, 'network'), dur: 0.5, ease: ease.enter });
  const req = ch('req');
  tl.tween(req, 1, { at: voice.on(4, 'network'), dur: 0.9, ease: ease.move });
  const sent = ch('sent');
  tl.tween(sent, 1, { at: voice.on(4, 'what was sent'), dur: 0.4, ease: ease.enter });
  const came = ch('came');
  tl.tween(came, 1, { at: voice.on(4, 'came back'), dur: 0.4, ease: ease.enter });
  const when = ch('when');
  tl.tween(when, 1, { at: voice.on(4, 'exactly when'), dur: 0.4, ease: ease.enter });
  const reqDown = ch('reqDown');
  tl.tween(reqDown, 1, { at: voice.on(4, 'Nothing'), dur: 1.0, ease: ease.move });
  const REQ_U = headAt(voice.on(4, 'Nothing') + 1.0);

  // line 5: card number; every action lands twice
  const typed = ch('typed');
  const k0 = voice.on(5, 'types');
  const k1 = voice.on(5, 'once#2');
  tl.tween(typed, 19, { at: k0, dur: k1 - k0, ease: ease.linear });
  const rowKeys = ch('rowKeys');
  tl.tween(rowKeys, 1, { at: voice.on(5, 'Every action'), dur: 0.5, ease: ease.enter });
  const madeUp = ch('madeUp');
  tl.tween(madeUp, 1, { at: voice.on(5, 'card'), dur: 0.5, ease: ease.enter });
  const inApp = ch('inApp');
  tl.tween(inApp, 1, { at: voice.on(5, 'once in'), dur: 0.5, ease: ease.enter });
  const onTape = ch('onTape');
  tl.tween(onTape, 1, { at: voice.on(5, 'once on'), dur: 0.5, ease: ease.enter });
  const out5 = ch('out5');
  tl.tween(out5, 1, { at: voice.at(6) + 1.2, dur: 0.5, ease: ease.move });
  const KEY_TIMES = KEY_T.map((f) => lerp(k0, k1, f));

  // line 6: step four, the 500
  const step4 = ch('step4');
  tl.tween(step4, 1, { at: voice.on(6, 'Step four'), dur: 0.5, ease: ease.enter });
  const payReq = ch('payReq');
  tl.tween(payReq, 1, { at: voice.on(6, 'request'), dur: 0.9, ease: ease.move });
  const fail = ch('fail');
  tl.tween(fail, 1, { at: voice.on(6, 'five hundred') - 0.1, dur: 0.6, ease: ease.move });
  const failNote = ch('failNote');
  tl.tween(failNote, 1, { at: voice.on(6, 'five hundred') + 0.3, dur: 0.5, ease: ease.enter });
  const noOrder = ch('noOrder');
  tl.tween(noOrder, 1, { at: voice.on(6, 'order'), dur: 0.5, ease: ease.enter });
  const charged = ch('charged');
  tl.tween(charged, 1, { at: voice.on(6, 'Whether'), dur: 0.5, ease: ease.enter });
  const rowNames = ch('rowNames');
  tl.tween(rowNames, 1, { at: voice.at(6) + 0.4, dur: 0.6, ease: ease.move });
  const rowsOut = ch('rowsOut');
  tl.tween(rowsOut, 1, { at: voice.at(7) + 0.2, dur: 0.6, ease: ease.move });
  const out6 = ch('out6');
  tl.tween(out6, 1, { at: voice.on(7, 'agent') - 0.2, dur: 0.5, ease: ease.move });

  // line 7: nobody had to notice
  const back = ch('back');
  tl.tween(back, 1, { at: voice.on(7, 'did not'), dur: 0.8, ease: ease.move });
  tl.tween(back, 0, { at: voice.at(8), dur: 0.8, ease: ease.move });
  const glow500 = ch('glow500');
  tl.tween(glow500, 1, { at: voice.on(7, 'failure'), dur: 0.6, ease: ease.enter });
  const unseen = ch('unseen');
  tl.tween(unseen, 1, { at: voice.on(7, 'whether'), dur: 0.5, ease: ease.enter });
  tl.tween(unseen, 0, { at: voice.at(8) + 1.4, dur: 0.5, ease: ease.move });

  // line 8: the run files itself
  const runCard = ch('runCard');
  tl.tween(runCard, 1, { at: voice.on(8, 'files'), dur: 0.7, ease: ease.move });
  const f1 = ch('f1');
  tl.tween(f1, 1, { at: voice.on(8, 'test run'), dur: 0.4, ease: ease.enter });
  const f2 = ch('f2');
  tl.tween(f2, 1, { at: voice.on(8, 'completed'), dur: 0.4, ease: ease.enter });
  const f3 = ch('f3');
  tl.tween(f3, 1, { at: voice.on(8, 'four'), dur: 0.4, ease: ease.enter });
  const f4 = ch('f4');
  tl.tween(f4, 1, { at: voice.on(8, 'recording'), dur: 0.9, ease: ease.draw });

  // line 9: the browser closes; the tape survives
  const close = ch('close');
  tl.tween(close, 1, { at: voice.on(9, 'closes') - 0.3, dur: 0.8, ease: ease.move });
  const fold = ch('fold');
  tl.tween(fold, 1, { at: voice.on(9, 'tape') - 0.4, dur: 1.0, ease: ease.move });
  const lift = ch('lift');
  tl.tween(lift, 1, { at: voice.on(9, 'tape') - 0.3, dur: 1.2, ease: ease.move });
  const glow = ch('glow');
  tl.tween(glow, 1, { at: voice.on(9, 'only'), dur: 0.8, ease: ease.enter });
  const left = ch('left');
  tl.tween(left, 1, { at: voice.on(9, 'only'), dur: 0.5, ease: ease.enter });
  const walk = ch('walk');
  tl.tween(walk, 1, { at: voice.on(9, 'next'), dur: 1.4, ease: ease.move });

  return {
    tl, turn, head, tapeIn, card, named, acme, steps, fly, morph, agent, real, urlNote, notModel, mock, out1, load, url, nav,
    recLamp, watch, rowPage, replay, replayOn, cost, replayLabel, rowNet, req, sent, came, when, reqDown, REQ_U, typed,
    rowKeys, madeUp, inApp, onTape, out5, KEY_TIMES, step4, payReq, fail, failNote, noOrder, charged, out6, back, glow500,
    unseen, rowsOut, rowNames, runCard, f1, f2, f3, f4, close, fold, lift, glow, left, walk,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const t = s.t;
  const turn = g(scene.turn) * voice.duration;
  const head = g(scene.head);
  const lift = smooth(g(scene.lift));
  const TY = lerp(TY0, TY1, lift);
  const close = g(scene.close);
  const bScale = 1 - smooth(close);
  const morph = smooth(g(scene.morph));
  const fail = g(scene.fail);
  const replayOn = g(scene.replayOn);
  const viewU = replayOn > 0.5 ? g(scene.replay) : head;
  const [cx, cy] = cursorAt(viewU);
  const page = morph < 0.6 ? 'blank' : g(scene.load) < 0.5 ? 'blank' : pageAt(viewU, fail > 0.5);
  const typedN = replayOn > 0.5 ? 0 : g(scene.typed);
  const fly = smooth(g(scene.fly));
  const out5 = 1 - g(scene.out5);
  const out6 = 1 - g(scene.out6);
  const fold = smooth(g(scene.fold));

  // drops: ticks and requests falling from the browser onto the tape
  const drops = [];
  const FALL = 0.022;
  const srcY = BY + BH - 6;
  if (bScale > 0.5) {
    for (const tk of TICKS) {
      if (tk.u > head) break;
      const f = (head - tk.u) / FALL;
      if (f >= 1) continue;
      const x = uX(tk.u);
      const y = lerp(srcY, rowY(TY, tk.row), smooth(f));
      drops.push(<rect key={`d${tk.u}-${tk.row}`} x={x - 2} y={y - 6} width={4} height={12} rx={2} fill={TAPE_HI} opacity={0.9} />);
    }
    for (const u of NET_U) {
      if (u > head) continue;
      const f = (head - u) / (FALL * 1.6);
      if (f >= 1) continue;
      const x = uX(u);
      const y = lerp(srcY, rowY(TY, 1), smooth(f));
      drops.push(<rect key={`n${u}`} x={x - 9} y={y - 7} width={18} height={14} rx={5} fill="#f5f3ff" opacity={0.95} />);
    }
  }
  const netChips = NET_U.filter((u) => u <= head && (head - u) / (FALL * 1.6) >= 1).map((u) => (
    <rect key={`c${u}`} x={uX(u) - 9} y={rowY(TY, 1) - 7} width={18} height={14} rx={5} fill="#f5f3ff" stroke="#2e1f63" strokeWidth={1.5} />
  ));

  // the request close-up (line 4)
  const req = smooth(g(scene.req));
  const reqDown = smooth(g(scene.reqDown));
  const reqX = lerp(lerp(560, 1060, req), uX(scene.REQ_U), reqDown);
  const reqY = lerp(lerp(200, 205, req), rowY(TY, 1), reqDown);
  const reqK = lerp(lerp(0.15, 1, req), 0.06, reqDown);
  const reqOp = g(scene.req) > 0 ? (reqDown >= 1 ? 0 : 1) : 0;

  // key presses (line 5)
  const keys = scene.KEY_TIMES.map((kt, i) => {
    const age = t - kt;
    if (age < 0 || out5 <= 0) return null;
    const ci = Math.floor(19 * KEY_T[i]);
    const px = BX + 40 + ci * CHAR_W;
    const py = 194;
    const tu = headAt(kt);
    const tx = uX(tu);
    const ty = rowY(TY, 2);
    const ring = clamp01(age / 0.6);
    return (
      <g key={i} opacity={out5}>
        <line x1={px} y1={py + 22} x2={tx} y2={ty - 8} stroke={INK} strokeWidth={1.8} strokeDasharray="5 5" opacity={0.7} />
        <circle cx={px} cy={py} r={8 + 16 * ring} fill="none" stroke={INK} strokeWidth={2.5} opacity={1 - ring * 0.7} />
        <circle cx={px} cy={py + 26} r={5} fill={INK} />
        <rect x={tx - 3} y={ty - 13} width={6} height={26} rx={3} fill={INK} />
        <circle cx={tx} cy={ty} r={12 * (1 - ring) + 4} fill={INK} opacity={0.25 * (1 - ring)} />
      </g>
    );
  });

  // the payment request and its 500 (line 6)
  const payReq = smooth(g(scene.payReq));
  const failX = uX(FAIL_U);
  const failY = TY + TH / 2;
  const chipY = lerp(259, failY, smooth(fail));
  const glow500 = g(scene.glow500);

  // the agent
  const walk = smooth(g(scene.walk));
  const bob = g(scene.walk) > 0 && g(scene.walk) < 1 ? Math.abs(Math.sin(turn * 9)) * 6 : 0;
  const agX = lerp(150, 132, walk);
  const agY = lerp(186, TY1 + TH - 70, walk) - bob;

  const card = g(scene.card);
  const cardContent = card * (1 - morph);
  const rowLabelOp = (1 - g(scene.left)) * (1 - g(scene.rowNames));
  const stepsOut = g(scene.rowsOut);

  return (
    <>
      <Backdrop id={ID} cx={640} cy={300} />

      {/* the tape */}
      <Tape id={`${ID}-tape`} x={TX} y={TY} w={TW} h={TH} ticks={TICKS} fill={head} glow={Math.max(g(scene.glow), 0.6 * g(scene.recLamp) * bump(clamp01((t - voice.on(2, 'recorder')) / 2)))} opacity={g(scene.tapeIn)} />
      {head > 0 && head < 1 && (
        <g>
          <line x1={uX(head)} y1={TY - 6} x2={uX(head)} y2={TY + TH + 6} stroke={RED} strokeWidth={3} opacity={0.85} />
          <circle cx={uX(head)} cy={TY - 8} r={5} fill={RED} />
        </g>
      )}
      {netChips}
      {g(scene.rowPage) > 0 && <rect x={TX + 20} y={rowY(TY, 0) - ROW_H / 2} width={(uX(head) - TX - 20) * 1} height={ROW_H} fill={TAPE_HI} opacity={0.18 * bump(clamp01((t - voice.on(3, 'Every change')) / 2.4))} />}
      {g(scene.rowNet) > 0 && <rect x={TX + 20} y={rowY(TY, 1) - ROW_H / 2} width={uX(head) - TX - 20} height={ROW_H} fill={TAPE_HI} opacity={0.18 * bump(clamp01((t - voice.on(4, 'network')) / 2.4))} />}
      {g(scene.rowKeys) > 0 && <rect x={TX + 20} y={rowY(TY, 2) - ROW_H / 2} width={uX(head) - TX - 20} height={ROW_H} fill={TAPE_HI} opacity={0.18 * bump(clamp01((t - voice.on(5, 'Every action')) / 2.4))} />}

      {/* the 500 */}

      {/* row names and the REC lamp */}
      <Txt x={TX - 14} y={rowY(TY, 0) + 7} size={22} anchor="end" color={SOFT} weight={500} opacity={g(scene.rowPage) * rowLabelOp}>
        page
      </Txt>
      <Txt x={TX - 14} y={rowY(TY, 1) + 7} size={22} anchor="end" color={SOFT} weight={500} opacity={g(scene.rowNet) * rowLabelOp}>
        network
      </Txt>
      <Txt x={TX - 14} y={rowY(TY, 2) + 7} size={22} anchor="end" color={SOFT} weight={500} opacity={g(scene.rowKeys) * rowLabelOp}>
        clicks, keys
      </Txt>
      <g opacity={g(scene.tapeIn) * rowLabelOp}>
        <circle cx={112} cy={TY - 22} r={14} fill={RED} opacity={0.25 * g(scene.recLamp) * (0.6 + 0.4 * Math.sin(turn * 5))} />
        <circle cx={112} cy={TY - 22} r={9} fill={g(scene.recLamp) > 0.5 ? RED : '#3b2b2b'} />
        <text x={130} y={TY - 14} fontSize={22} fontWeight={800} fontFamily={ui} fill={g(scene.recLamp) > 0.5 ? RED : '#64748b'}>
          REC
        </text>
      </g>

      {/* the journey card, which becomes the browser */}
      {card > 0 && morph < 1 && (
        <g opacity={1 - morph}>
          <CardBody id={`${ID}-journey`} x={BX} y={lerp(70, BY, morph)} w={BW} h={lerp(260, BH, morph)} opacity={card} rim={TAPE} />
          <Txt x={BX + BW / 2} y={134} size={48} anchor="middle" weight={800} opacity={cardContent}>
            journey
          </Txt>
          <Txt x={BX + BW / 2} y={180} size={28} anchor="middle" color={SOFT} weight={500} opacity={g(scene.named) * (1 - morph)}>
            a named flow in plain words
          </Txt>
          <Txt x={BX + BW / 2} y={250} size={22} anchor="middle" color={SOFT} weight={500} opacity={g(scene.acme) * (1 - morph)}>
            an example app
          </Txt>
        </g>
      )}
      {/* the journey's steps, laid on the tape */}
      {STEPS.map((st, i) => {
        const p = g(scene.steps[i]);
        if (p <= 0) return null;
        const fx = uX(st.u);
        const x = lerp(st.cx, fx, fly);
        const y = lerp(296, TY - 18, fly);
        const lit = i === 3 ? g(scene.step4) : 0;
        const size = lerp(28, 22, fly);
        const fade = 1 - fold * 0;
        return (
          <g key={st.label} opacity={Math.min(1, p * 2) * fade * (1 - g(scene.left)) * (i === 3 ? 1 : 1 - stepsOut)}>
            {fly > 0.5 && <line x1={fx} y1={TY - 12} x2={fx} y2={TY + 4} stroke={lit > 0.5 ? AMBER : DIM} strokeWidth={2.5} opacity={(fly - 0.5) * 2} />}
            <Txt x={x} y={y} size={size} anchor="middle" weight={700} color={lit > 0.5 ? AMBER : i === 3 && fly < 1 ? INK : SOFT}>
              {st.label}
            </Txt>
            {i < 3 && fly < 0.3 && (
              <Txt x={[409, 559, 718][i]} y={296} size={26} anchor="middle" color={DIM} opacity={(1 - fly / 0.3) * clamp01(g(scene.steps[i + 1]) * 2)}>
                →
              </Txt>
            )}
          </g>
        );
      })}

      {/* a model of the app, pushed away */}
      {g(scene.mock) > 0 && g(scene.mock) < 1 && (
        <g opacity={(1 - g(scene.mock)) * 0.7} transform={`translate(${-g(scene.mock) * 260},${g(scene.mock) * 20})`}>
          <rect x={BX} y={BY} width={BW} height={BH} rx={14} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="12 9" />
          <rect x={BX + 30} y={BY + 70} width={150} height={150} rx={8} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="8 7" />
          <rect x={BX + 210} y={BY + 70} width={150} height={150} rx={8} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="8 7" />
          <Txt x={BX + 20} y={BY + 40} size={26} color={DIM}>
            a model
          </Txt>
        </g>
      )}
      {morph > 0 && (
        <Browser id={`${ID}-app`} x={BX} y={BY} w={BW} h={BH} url={'acme-store.example.com'.slice(0, Math.ceil(22 * g(scene.url)))} page={page as AcmePage} typed={typedN} opacity={morph} scale={bScale} rec={g(scene.recLamp)} tint={replayOn} focus={focusAt(cx, cy)}>
          {g(scene.nav) > 0 && g(scene.nav) < 1 && <rect x={BX} y={BY + 44} width={BW * g(scene.nav)} height={5} fill={ACME} />}
          {page !== 'blank' && bScale > 0.9 && <path d={`M${cx},${cy} l0,26 l7,-7 l6,13 l5,-2 l-6,-13 l10,0 Z`} fill={INK} stroke={HALO} strokeWidth={2} />}
        </Browser>
      )}
      {/* the store's name rides from the card up into the browser's header and waits there for the page */}
      {g(scene.acme) > 0 && page === 'blank' && bScale > 0.9 && (() => {
        const m = smooth(morph);
        const size = lerp(26, 22, m);
        const x0 = BX + BW / 2 - textW('Acme store', 26) / 2;
        return (
          <Txt x={lerp(x0, BX + 18, m)} y={lerp(216, BY + 44 + 28, m)} size={size} weight={800} color={ACME} opacity={g(scene.acme)}>
            Acme store
          </Txt>
        );
      })()}
      {drops}

      {/* line 1: names */}
      <Agent x={agX} y={agY} s={1.05} back={g(scene.back)} opacity={g(scene.agent)} />
      <Txt x={agX} y={agY + 98} size={24} anchor="middle" color={SOFT} weight={600} opacity={g(scene.agent) * (1 - walk)}>
        agent
      </Txt>
      <Txt x={870} y={112} size={32} color={ACME} weight={700} opacity={g(scene.real) * (1 - g(scene.out1))}>
        the real app,
      </Txt>
      <Txt x={870} y={152} size={32} color={ACME} weight={700} opacity={g(scene.notModel) * (1 - g(scene.out1))}>
        not a model
      </Txt>
      <Txt x={870} y={196} size={22} color={DIM} weight={500} opacity={g(scene.urlNote) * (1 - g(scene.out1))}>
        an example address
      </Txt>

      {/* line 2: watch the bottom */}
      {g(scene.watch) > 0 && (
        <Arrow x1={236} y1={TY - 110 + Math.sin(turn * 6) * 6} x2={236} y2={TY - 40 + Math.sin(turn * 6) * 6} color={AMBER} width={6} head={20} opacity={g(scene.watch)} />
      )}

      {/* line 3: replay */}
      <Playhead x={uX(g(scene.replay))} y1={TY - 14} y2={TY + TH + 10} color={INK} opacity={replayOn} />
      <Txt x={870} y={150} size={32} color={TAPE} weight={800} opacity={g(scene.replayLabel)}>
        replay =
      </Txt>
      <Txt x={870} y={252} size={24} color={AMBER} weight={600} opacity={g(scene.cost)}>
        about 3% slower to record
      </Txt>
      <Txt x={870} y={190} size={24} color={INK} weight={600} opacity={g(scene.replayLabel)}>
        the same execution, again
      </Txt>

      {/* line 4: one request, close up */}
      {reqOp > 0 && (
        <g transform={`translate(${reqX},${reqY}) scale(${reqK})`} opacity={1}>
          <rect x={-150} y={-95} width={300} height={190} rx={18} fill="#141a2a" stroke="#f5f3ff" strokeWidth={3} />
          <Txt x={-110} y={-38} size={30} opacity={g(scene.sent) * (1 - clamp01(reqDown * 4))}>
            ↑ sent
          </Txt>
          <Txt x={-110} y={10} size={30} opacity={g(scene.came) * (1 - clamp01(reqDown * 4))}>
            ↓ came back
          </Txt>
          {g(scene.when) > 0 && (
            <g opacity={g(scene.when) * (1 - clamp01(reqDown * 4))}>
              <circle cx={-96} cy={48} r={13} fill="none" stroke={INK} strokeWidth={3} />
              <path d="M-96,40 V48 H-89" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
            </g>
          )}
          <Txt x={-70} y={58} size={30} opacity={g(scene.when) * (1 - clamp01(reqDown * 4))}>
            when
          </Txt>
        </g>
      )}

      {/* line 5: key presses */}
      {keys}
      <Txt x={870} y={204} size={26} color={SOFT} weight={600} opacity={g(scene.madeUp) * out5}>
        made-up card
      </Txt>
      <Txt x={870} y={262} size={28} color={INK} weight={700} opacity={g(scene.inApp) * out5}>
        once in the app
      </Txt>
      <Txt x={870} y={324} size={28} color={INK} weight={700} opacity={g(scene.onTape) * out5}>
        once on the tape
      </Txt>

      {/* line 6: step four */}
      <Txt x={870} y={130} size={28} color={AMBER} weight={700} opacity={g(scene.step4) * out6}>
        step 4: submit payment
      </Txt>
      {payReq > 0 && payReq < 1 && (
        <rect x={lerp(384, uX(PAY_U), payReq) - 9} y={lerp(259, rowY(TY, 1), payReq) - 7} width={18} height={14} rx={5} fill="#f5f3ff" />
      )}
      {payReq >= 1 && <rect x={uX(PAY_U) - 9} y={rowY(TY, 1) - 7} width={18} height={14} rx={5} fill="#f5f3ff" stroke="#2e1f63" strokeWidth={1.5} />}
      <Txt x={870} y={222} size={28} color={SOFT} weight={600} opacity={g(scene.noOrder) * out6}>
        no order confirmation
      </Txt>
      <Txt x={870} y={262} size={22} color={AMBER} weight={600} opacity={g(scene.charged) * out6}>
        {'card charged? the 500 doesn’t say'}
      </Txt>
      <Txt x={1236} y={TY - 60} size={30} anchor="end" color={RED} weight={700} opacity={g(scene.failNote) * out6}>
        500 = the server failed
      </Txt>

      {fail > 0 && <StatusChip x={failX} y={chipY} code="500" size={lerp(26, 38, smooth(fail))} opacity={Math.min(1, fail * 3)} glow={glow500 * (0.7 + 0.3 * Math.sin(turn * 4))} />}

      {/* line 7: nobody watching */}
      {g(scene.unseen) > 0 && (
        <g opacity={g(scene.unseen)}>
          <ellipse cx={agX + 70} cy={agY - 4} rx={20} ry={12} fill="none" stroke={DIM} strokeWidth={3} />
          <circle cx={agX + 70} cy={agY - 4} r={5} fill={DIM} />
          <line x1={agX + 50} y1={agY + 12} x2={agX + 90} y2={agY - 20} stroke={RED} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      )}
      <Txt x={1236} y={TY - 98} size={30} anchor="end" weight={700} opacity={g(scene.unseen)}>
        no one watching,
      </Txt>
      <Txt x={1236} y={TY - 60} size={30} anchor="end" color={TAPE} weight={700} opacity={g(scene.unseen)}>
        still recorded
      </Txt>

      {/* line 8: the run card */}
      {g(scene.runCard) > 0 && (
        <g opacity={1 - fold} transform={`translate(${(1 - smooth(g(scene.runCard))) * 120},0)`}>
          <CardBody id={`${ID}-run`} x={872} y={56} w={340} h={248} opacity={Math.min(1, g(scene.runCard) * 2)} rim={SOFT} />
          <Txt x={898} y={110} size={34} family={mono} weight={700} opacity={g(scene.f1)}>
            run-001
          </Txt>
          <Txt x={898} y={156} size={28} color={SOFT} weight={600} opacity={g(scene.f2)}>
            completed
          </Txt>
          <Txt x={1186} y={156} size={30} anchor="end" family={mono} weight={700} opacity={g(scene.f3)}>
            4m00s
          </Txt>
          <Txt x={898} y={206} size={24} color={TAPE} family={mono} weight={600} opacity={clamp01(g(scene.f4) * 2)}>
            recording b5f2a3c1…
          </Txt>
          <Txt x={1186} y={282} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.f1)}>
            an example run
          </Txt>
          <Thread a={[930, 222]} b={[uX(0.62), TY + 2]} grow={g(scene.f4)} bend={-0.15} />
        </g>
      )}

      {/* line 9: what is left */}
      <Txt x={TX + 10} y={TY - 26} size={26} family={mono} color={TAPE} weight={600} opacity={fold}>
        run-001 · recording b5f2a3c1…
      </Txt>
      <Txt x={640} y={TY - 96} size={40} anchor="middle" weight={800} opacity={g(scene.left)}>
        the tape is what is left
      </Txt>
      {fold > 0 && (
        <Txt x={TX + TW - 10} y={TY - 26} size={22} anchor="end" color={DIM} weight={500} opacity={fold}>
          an example run
        </Txt>
      )}
    </>
  );
}
export const vizScene = () => scene;
