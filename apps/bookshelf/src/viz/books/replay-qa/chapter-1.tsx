// Replay QA, chapter 1: a cloud of 340 moments; one red dot proves "broken", twelve green ones can't prove "works", and the whole cloud packs into the tape.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ACME,
  Arrow,
  Backdrop,
  Browser,
  CARD,
  Chip,
  DIM,
  GREEN,
  GREY,
  HALO,
  INK,
  Playhead,
  RED,
  SOFT,
  Stamp,
  TAPE,
  TAPE_HI,
  Tape,
  Thread,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  tapeX,
  textW,
  ui,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'replay-qa-1';

// ── the cloud: 340 moments on a jittered sunflower spiral ─────────────────
const N = 340;
const RX = 290;
const RY = 150;
const DOT_R = 6.5;
const rand = mulberry32(340);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const BX: number[] = [];
const BY: number[] = [];
const PH: number[] = [];
const GROUP: number[] = [];
const STAG: number[] = [];
const RAIN_X: number[] = [];
const TICK_H: number[] = [];
for (let i = 0; i < N; i++) {
  const r = Math.sqrt((i + 0.5) / N);
  const a = i * GOLDEN;
  BX.push(Math.cos(a) * r * RX + (rand() - 0.5) * 9);
  BY.push(Math.sin(a) * r * RY + (rand() - 0.5) * 9);
  PH.push(rand() * Math.PI * 2);
  const g = rand();
  GROUP.push(i < 40 ? 0 : g < 0.333 ? 1 : g < 0.666 ? 2 : 3);
  STAG.push(rand());
  RAIN_X.push((rand() - 0.5) * 70);
  TICK_H.push(0.55 + rand() * 0.45);
}
// group 0 holds exactly the first 40 (inner) dots; the rest split three ways
const WITNESS = 47; // a dot deep inside the cloud
GROUP[WITNESS] = 0;
// the dot the "one dot = one moment" label points at: on the upper left of the cloud
const LABELLED = BX.reduce((best, _, i) => (Math.hypot(BX[i] + 205, BY[i] + 95) < Math.hypot(BX[best] + 205, BY[best] + 95) ? i : best), 0);
// twelve dots a manual pass checks, spread over the cloud
const CHECKED = [120, 182, 77, 251, 140, 305, 98, 214, 160, 268, 61, 233];
const CHECK_ORDER = new Map(CHECKED.map((d, j) => [d, j]));

// ── the tape: three rows, the dots in time order (left to right) ──────────
const TX = 100;
const TW = 1080;
const TY = 288;
const TH = 84;
const PAD = TH * 0.14;
const ROW_H = (TH - PAD * 2) / 3;
const COLS = Math.ceil(N / 3);
const SLOT: number[] = new Array(N).fill(0);
{
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => BX[a] - BX[b]);
  order.forEach((d, r) => (SLOT[d] = r));
  const target = 107 * 3 + 1; // column 107 of 113: about 94% along
  const holder = order[target];
  SLOT[holder] = SLOT[WITNESS];
  SLOT[WITNESS] = target;
}
const slotX = (k: number) => tapeX(TX, TW, TH, Math.floor(k / 3) / (COLS - 1));
const slotY = (k: number) => TY + PAD + ROW_H * ((k % 3) + 0.5);
const RED_X = slotX(SLOT[WITNESS]);

// ── layout ────────────────────────────────────────────────────────────────
const CARD_W = 500;
const CARD_H = 150;
const L_BIG = { x: 345, y: 290 };
const R_BIG = { x: 935, y: 290 };
const L_SMALL = { x: 220, y: 92 };
const R_SMALL = { x: 1060, y: 92 };
const SMALL_K = 0.6;
const WIT_SPOT = { x: 220, y: 182 };
const C1 = { x: 720, y: 340 };
const C2 = { x: 590, y: 340 };
const C3 = { x: 290, y: 350, k: 0.62 };
const C4 = { x: 640, y: 330, k: 0.95 };
const BAR = { x: 645, y: 150, w: 565, h: 44 };
const WIN_H = 320;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const turn = ch('turn');
  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: two claims
  const cardL = ch('cardL');
  const cardR = ch('cardR');
  const typeL = ch('typeL');
  const typeR = ch('typeR');
  tl.tween(cardL, 1, { at: 0.05, dur: 0.5, ease: ease.enter });
  tl.set(typeL, 3, voice.on(0, 'checkout') - 0.1);
  const pair = ch('pair');
  tl.tween(pair, 1, { at: voice.on(0, 'Someone#2') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(cardR, 1, { at: voice.on(0, 'Someone#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(typeR, 2, voice.on(0, 'works') - 0.4);
  const opp = ch('opp');
  tl.tween(opp, 1, { at: voice.on(0, 'opposite'), dur: 0.7, ease: ease.enter });
  const price = ch('price');
  tl.tween(price, 1, { at: voice.on(0, 'same price'), dur: 0.6, ease: ease.pop });
  const l0out = ch('l0out');
  tl.tween(l0out, 1, { at: voice.at(1) + 0.4, dur: 0.6, ease: ease.move });
  const corner = ch('corner');
  tl.tween(corner, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });

  // line 1: the cloud rains in
  const rain = [0, 1, 2, 3].map((i) => ch(`rain${i}`));
  tl.tween(rain[0], 1, { at: voice.on(1, 'every moment'), dur: 1.8, ease: ease.linear });
  tl.tween(rain[1], 1, { at: voice.on(1, 'page'), dur: 1.4, ease: ease.linear });
  tl.tween(rain[2], 1, { at: voice.on(1, 'click'), dur: 1.4, ease: ease.linear });
  tl.tween(rain[3], 1, { at: voice.on(1, 'request'), dur: 1.4, ease: ease.linear });
  const dotLabel = ch('dotLabel');
  tl.tween(dotLabel, 1, { at: voice.on(1, 'each one'), dur: 0.5, ease: ease.enter });
  tl.tween(dotLabel, 0, { at: voice.at(2) + 0.9, dur: 0.5, ease: ease.move });
  const note = ch('note');
  tl.tween(note, 1, { at: voice.on(1, 'each one') + 0.3, dur: 0.5, ease: ease.enter });

  // line 2: one witness
  const red = ch('red');
  tl.tween(red, 1, { at: voice.on(2, 'one bad') - 0.05, dur: 0.5, ease: ease.enter });
  const out = ch('out');
  tl.tween(out, 1, { at: voice.on(2, 'One witness'), dur: 1.2, ease: ease.move });
  const litL = ch('litL');
  tl.tween(litL, 1, { at: voice.on(2, 'One witness') + 0.9, dur: 0.4, ease: ease.enter });
  tl.tween(litL, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });
  const enough = ch('enough');
  tl.tween(enough, 1, { at: voice.on(2, 'witness'), dur: 0.5, ease: ease.enter });
  tl.tween(enough, 0, { at: voice.on(3, 'look') - 0.5, dur: 0.4, ease: ease.move });

  // line 3: cheap to accept; look first
  const stampL = ch('stampL');
  tl.tween(stampL, 1, { at: voice.on(3, 'cheap'), dur: 0.45, ease: ease.enter });
  tl.tween(stampL, 0, { at: voice.at(4) + 0.2, dur: 0.5, ease: ease.move });
  const win = ch('win');
  tl.tween(win, 1, { at: voice.on(3, 'look'), dur: 0.6, ease: ease.pop });
  tl.tween(win, 0, { at: voice.end(3) + 0.15, dur: 0.6, ease: ease.move });
  const fine = ch('fine');
  tl.tween(fine, 1, { at: voice.on(3, 'it may be fine'), dur: 0.5, ease: ease.pop });

  // line 4: every moment
  const slide = ch('slide');
  tl.tween(slide, 1, { at: voice.at(4), dur: 1.3, ease: ease.move });
  const litR = ch('litR');
  tl.tween(litR, 1, { at: voice.on(4, 'It works'), dur: 0.5, ease: ease.enter });
  const ring = ch('ring');
  tl.tween(ring, 1, { at: voice.on(4, 'every moment'), dur: 1.8, ease: ease.linear });
  const counter = ch('counter');
  tl.tween(counter, 1, { at: voice.on(4, 'every moment'), dur: 0.5, ease: ease.enter });
  const mustFine = ch('mustFine');
  tl.tween(mustFine, 1, { at: voice.on(4, 'each one'), dur: 0.5, ease: ease.enter });
  tl.tween(mustFine, 0, { at: voice.on(5, 'manual'), dur: 0.4, ease: ease.move });

  // line 5: a manual pass
  const greenP = ch('green');
  tl.tween(greenP, 12, { at: voice.on(5, 'manual'), dur: voice.after(5, 'green') - voice.on(5, 'manual'), ease: ease.linear });
  const unex = ch('unex');
  tl.tween(unex, 1, { at: voice.on(5, 'leaves'), dur: 0.5, ease: ease.enter });
  tl.tween(unex, 0, { at: voice.on(5, 'works') - 0.2, dur: 0.4, ease: ease.move });
  const chip = [ch('chip0'), ch('chip1'), ch('chip2')];
  tl.tween(chip[0], 1, { at: voice.on(5, 'works'), dur: 0.45, ease: ease.pop });
  tl.tween(chip[1], 1, { at: voice.on(5, 'fixed'), dur: 0.45, ease: ease.pop });
  tl.tween(chip[2], 1, { at: voice.on(5, 'the run'), dur: 0.45, ease: ease.pop });
  const needs = ch('needs');
  tl.tween(needs, 1, { at: voice.on(5, 'evidence'), dur: 0.45, ease: ease.enter });
  const out5 = ch('out5');
  tl.tween(out5, 1, { at: voice.at(6) + 0.3, dur: 0.6, ease: ease.move });

  // line 6: Replay QA, one address
  const back = ch('back');
  tl.tween(back, 1, { at: voice.at(6) + 0.3, dur: 1.0, ease: ease.move });
  const gap = ch('gap');
  tl.tween(gap, 1, { at: voice.on(6, 'gap'), dur: 1.4, ease: ease.linear });
  const shrink = ch('shrink');
  tl.tween(shrink, 1, { at: voice.on(6, 'Replay'), dur: 1.3, ease: ease.move });
  const badge = ch('badge');
  tl.tween(badge, 1, { at: voice.on(6, 'Replay') + 0.3, dur: 0.5, ease: ease.enter });
  const bar = ch('bar');
  tl.tween(bar, 1, { at: voice.on(6, 'address') - 0.5, dur: 0.7, ease: ease.move });
  const url = ch('url');
  tl.tween(url, 1, { at: voice.on(6, 'address') - 0.1, dur: 0.8, ease: ease.linear });
  const urlLabel = ch('urlLabel');
  tl.tween(urlLabel, 1, { at: voice.on(6, 'address'), dur: 0.5, ease: ease.enter });
  tl.tween(urlLabel, 0, { at: voice.at(7) + 0.2, dur: 0.4, ease: ease.move });
  const oneUrl = ch('oneUrl');
  tl.tween(oneUrl, 1, { at: voice.on(6, 'test login') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(oneUrl, 0, { at: voice.at(7) + 0.1, dur: 0.4, ease: ease.move });

  // line 7: a real browser, recorded
  const open = ch('open');
  tl.tween(open, 1, { at: voice.at(7) + 0.2, dur: 0.9, ease: ease.move });
  const cursor = ch('cursor');
  tl.tween(cursor, 1, { at: voice.on(7, 'walk'), dur: voice.end(7) + 0.8 - voice.on(7, 'walk'), ease: ease.linear });
  const realLabel = ch('realLabel');
  tl.tween(realLabel, 1, { at: voice.on(7, 'real'), dur: 0.5, ease: ease.enter });
  const rec = ch('rec');
  tl.tween(rec, 1, { at: voice.on(7, 'Replay recording'), dur: 0.4, ease: ease.enter });
  const strip = ch('strip');
  tl.tween(strip, 1, { at: voice.on(7, 'Replay recording'), dur: voice.at(8) + 0.3 - voice.on(7, 'Replay recording'), ease: ease.linear });
  const recLabel = ch('recLabel');
  tl.tween(recLabel, 1, { at: voice.on(7, 'recording'), dur: 0.5, ease: ease.enter });
  const bOut = ch('bOut');
  tl.tween(bOut, 1, { at: voice.at(8) + 0.3, dur: 0.8, ease: ease.move });
  const regather = ch('regather');
  tl.tween(regather, 1, { at: voice.at(8) + 0.5, dur: 1.8, ease: ease.move });

  // line 8: captured, in order, on a tape
  const pack = ch('pack');
  tl.tween(pack, 1, { at: voice.on(8, 'captured') - 0.1, dur: 2.4, ease: ease.linear });
  const body = ch('body');
  tl.tween(body, 1, { at: voice.on(8, 'captured') - 0.1, dur: 1.3, ease: ease.move });
  const arrow = ch('arrow');
  tl.tween(arrow, 1, { at: voice.on(8, 'in order'), dur: 1.0, ease: ease.draw });
  const tapeLabel = ch('tapeLabel');
  tl.tween(tapeLabel, 1, { at: voice.on(8, 'tape'), dur: 0.5, ease: ease.enter });
  const play = ch('play');
  tl.tween(play, 1, { at: voice.on(8, 're-open'), dur: voice.on(8, 'bad') - voice.on(8, 're-open'), ease: ease.move });
  const playIn = ch('playIn');
  tl.tween(playIn, 1, { at: voice.on(8, 're-open'), dur: 0.3, ease: ease.enter });
  const badLabel = ch('badLabel');
  tl.tween(badLabel, 1, { at: voice.on(8, 'bad'), dur: 0.5, ease: ease.enter });
  const out8 = ch('out8');
  tl.tween(out8, 1, { at: voice.end(8) + 1.6, dur: 0.5, ease: ease.move });

  // line 9: the promise
  const wfb = ch('wfb');
  tl.tween(wfb, 1, { at: voice.on(9, 'we find'), dur: 0.5, ease: ease.enter });
  const strike = ch('strike');
  tl.tween(strike, 1, { at: voice.on(9, 'stricter'), dur: 0.5, ease: ease.draw });
  tl.tween(wfb, 0, { at: voice.on(9, 'nothing') - 0.6, dur: 0.5, ease: ease.move });
  const claims = ch('claims');
  tl.tween(claims, 1, { at: voice.on(9, 'nothing'), dur: 1.0, ease: ease.linear });
  const threads = ch('threads');
  tl.tween(threads, 1, { at: voice.on(9, 'recording') - 0.1, dur: 0.9, ease: ease.draw });
  const motto = ch('motto');
  tl.tween(motto, 1, { at: voice.on(9, 'nothing'), dur: 0.5, ease: ease.enter });
  const out9 = ch('out9');
  tl.tween(out9, 1, { at: voice.on(10, 'tape') + 0.6, dur: 0.7, ease: ease.move });

  // line 10: the tape alone
  const glow = ch('glow');
  tl.tween(glow, 1, { at: voice.on(10, 'tape'), dur: 0.8, ease: ease.enter });
  const theTape = ch('theTape');
  tl.tween(theTape, 1, { at: voice.on(10, 'tape') - 0.1, dur: 0.5, ease: ease.enter });
  const next = ch('next');
  tl.tween(next, 1, { at: voice.on(10, 'Next'), dur: 0.6, ease: ease.enter });

  return {
    tl, turn, cardL, cardR, typeL, typeR, pair, opp, price, l0out, corner, rain, dotLabel, note, red, out, litL, enough,
    stampL, win, fine, slide, litR, ring, counter, mustFine, greenP, unex, chip, needs, out5, back, gap, shrink,
    badge, bar, url, regather, urlLabel, oneUrl, open, cursor, realLabel, rec, strip, recLabel, bOut, pack, body, arrow, tapeLabel,
    play, playIn, badLabel, out8, wfb, strike, claims, threads, motto, out9, glow, theTape, next,
  };
}
const scene = buildScene();

/** A claim card, centered on (cx, cy), scaled by k. */
function ClaimCard({ cx, cy, k, text, typed, lit, litColor, opacity, turn }: { cx: number; cy: number; k: number; text: string; typed: number; lit: number; litColor: string; opacity: number; turn: number }) {
  if (opacity <= 0.002) return null;
  const shown = text.split(' ').slice(0, Math.round(typed)).join(' ');
  const rim = mix(CARD, litColor, lit);
  return (
    <g opacity={opacity} transform={`translate(${cx},${cy}) scale(${k})`}>
      {lit > 0.01 && <rect x={-CARD_W / 2 - 16} y={-CARD_H / 2 - 16} width={CARD_W + 32} height={CARD_H + 32} rx={34} fill={litColor} opacity={0.18 * lit} />}
      <rect x={-CARD_W / 2 + 6} y={-CARD_H / 2 + 10} width={CARD_W} height={CARD_H} rx={22} fill={HALO} opacity={0.55} />
      <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={22} fill="#141a2a" stroke={rim} strokeWidth={3} />
      <rect x={-CARD_W / 2 + 18} y={-CARD_H / 2 + 2} width={CARD_W - 36} height={2} fill="#fff" opacity={0.3} />
      <text x={0} y={17} fontSize={48} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle">
        {shown}
      </text>
      {typed < 0.5 &&
        [0, 1, 2].map((d) => <circle key={d} cx={(d - 1) * 30} cy={0} r={9} fill={SOFT} opacity={0.35 + 0.65 * Math.max(0, Math.sin(turn * 6 - d * 0.9))} />)}
    </g>
  );
}

const CURSOR_PATH: [number, number][] = [
  [760, 330],
  [820, 380],
  [960, 330],
  [1000, 400],
  [1120, 350],
  [1080, 420],
  [900, 410],
];
function cursorAt(u: number): [number, number] {
  const f = clamp01(u) * (CURSOR_PATH.length - 1);
  const i = Math.min(CURSOR_PATH.length - 2, Math.floor(f));
  const v = smooth(f - i);
  return [lerp(CURSOR_PATH[i][0], CURSOR_PATH[i + 1][0], v), lerp(CURSOR_PATH[i][1], CURSOR_PATH[i + 1][1], v)];
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const turn = g(scene.turn) * voice.duration;
  const corner = smooth(g(scene.corner));
  const l0 = 1 - g(scene.l0out);
  const out5 = 1 - g(scene.out5);
  const slide = g(scene.slide);
  const shrink = g(scene.shrink);
  const pack = g(scene.pack);
  const body = g(scene.body);
  const out9 = 1 - g(scene.out9);

  // cloud transform
  const regather = g(scene.regather);
  let ccx = lerp(C1.x, C2.x, slide);
  let ccy = C1.y;
  let ck = 1;
  ccx = lerp(ccx, C3.x, shrink);
  ccy = lerp(ccy, C3.y, shrink);
  ck = lerp(ck, C3.k, shrink);
  ccx = lerp(ccx, C4.x, regather);
  ccy = lerp(ccy, C4.y, regather);
  ck = lerp(ck, C4.k, regather);

  const rains = scene.rain.map((r) => g(r));
  const redU = g(scene.red);
  const outU = g(scene.out);
  const backU = g(scene.back);
  const ringU = g(scene.ring);
  const greenU = g(scene.greenP);
  const gapU = g(scene.gap);

  // cards
  const pair = smooth(g(scene.pair));
  const lx = lerp(lerp(640, L_BIG.x, pair), L_SMALL.x, corner);
  const ly = lerp(L_BIG.y, L_SMALL.y, corner);
  const rx = lerp(R_BIG.x, R_SMALL.x, corner);
  const ry = lerp(R_BIG.y, R_SMALL.y, corner);
  const kk = lerp(1, SMALL_K, corner);
  const noteOff = Math.max(g(scene.counter) * (1 - g(scene.out5)), 0);
  const cardL = g(scene.cardL) * out5;
  const cardR = g(scene.cardR) * out5;

  // dots
  const dots = [];
  const rings = [];
  for (let i = 0; i < N; i++) {
    const rp = rains[GROUP[i]];
    const appear = smooth((rp - STAG[i] * 0.55) / 0.45);
    if (appear <= 0) continue;
    const ox = BX[i] * ck;
    const oy = BY[i] * ck;
    const drift = 1 - clamp01(pack * 2);
    let x = ccx + ox + Math.sin(turn * 0.8 + PH[i]) * 3.2 * drift;
    let y = ccy + oy + Math.cos(turn * 0.65 + PH[i] * 1.3) * 3.2 * drift;
    if (appear < 1) {
      const fall = 1 - Math.pow(1 - appear, 3);
      x = lerp(x + RAIN_X[i], x, fall);
      y = lerp(-30, y, fall);
    }
    let color = GREY;
    let glowC = '';
    let glowA = 0;
    const j = CHECK_ORDER.get(i);
    if (j !== undefined) {
      const gu = clamp01(greenU - j);
      if (gu > 0) {
        color = mix(GREY, GREEN, gu);
        glowC = GREEN;
        glowA = 0.25 + 0.6 * bump(gu);
      }
    }
    if (i === WITNESS) {
      if (redU > 0) {
        color = mix(GREY, RED, redU);
        glowC = RED;
        glowA = redU * (0.55 + 0.25 * Math.sin(turn * 4));
      }
      const o = smooth(outU) * (1 - smooth(backU));
      if (o > 0) {
        const hx = lerp(x, WIT_SPOT.x, o);
        const hy = lerp(y, WIT_SPOT.y, o) - Math.sin(Math.PI * o) * 90;
        x = hx;
        y = hy;
      }
    }
    // the gap: a soft wave across the grey dots
    if (gapU > 0 && gapU < 1 && j === undefined && i !== WITNESS) {
      const w = bump((gapU * 1.6 - (BX[i] + RX) / (2 * RX) * 0.6) / 1.0);
      color = mix(GREY, '#cbd5e1', w * 0.8);
    }
    // packing into the tape, left to right
    const k = SLOT[i];
    const lu = smooth((pack - (k / N) * 0.55) / 0.45);
    let w = DOT_R * 2;
    let h = DOT_R * 2;
    if (lu > 0) {
      const tx = slotX(k);
      const ty = slotY(k);
      x = lerp(x, tx, lu);
      y = lerp(y, ty, lu) - Math.sin(Math.PI * lu) * 40;
      const th = ROW_H * 0.82 * (i === WITNESS ? 1.15 : TICK_H[i]);
      w = i === WITNESS ? lerp(DOT_R * 2, 18, lu) : lerp(DOT_R * 2, 3.6, lu);
      h = i === WITNESS ? lerp(DOT_R * 2, 18, lu) : lerp(DOT_R * 2, th, lu);
      if (i !== WITNESS) color = mix(color, TAPE_HI, lu);
      glowA *= i === WITNESS ? 1 : 1 - lu;
    }
    if (glowA > 0.01) {
      dots.push(<circle key={`g${i}`} cx={x} cy={y} r={DOT_R * 2.6} fill={glowC} opacity={glowA * 0.45} />);
    }
    dots.push(
      <rect key={i} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) / 2} fill={color} opacity={Math.min(1, appear * 1.5)} />,
    );
    // every moment: a ring pulses round every dot, sweeping left to right
    if (ringU > 0 && ringU < 1) {
      const ru = clamp01(ringU * 1.6 - ((BX[i] + RX) / (2 * RX)) * 0.6);
      if (ru > 0 && ru < 1) {
        rings.push(<circle key={`r${i}`} cx={x} cy={y} r={DOT_R + 2 + 12 * ru} fill="none" stroke={CARD} strokeWidth={1.6} opacity={bump(ru) * 0.8} />);
      }
    }
  }

  const checked = Math.min(12, Math.floor(greenU + 1e-6));
  const counterOp = g(scene.counter) * out5;

  // browser (lines 6-7)
  const bOut = 1 - g(scene.bOut);
  const barU = g(scene.bar);
  const openU = smooth(g(scene.open));
  const winH = lerp(BAR.h, WIN_H, openU);
  const barX = BAR.x + (1 - smooth(barU)) * 260;
  const stripU = g(scene.strip);
  const [cux, cuy] = cursorAt(g(scene.cursor));

  // the strip becomes the tape body
  const stripX0 = BAR.x + 20;
  const stripY0 = BAR.y + WIN_H - 30;
  const stripW0 = (BAR.w - 40) * stripU;
  const bu = smooth(body);
  const tapeBX = lerp(stripX0, TX, bu);
  const tapeBY = lerp(stripY0, TY, bu);
  const tapeBW = lerp(stripW0, TW, bu);
  const tapeBH = lerp(16, TH, bu);

  const playU = g(scene.play);
  const playOp = g(scene.playIn) * (1 - g(scene.out8));
  const out8 = 1 - g(scene.out8);
  const claims = g(scene.claims);
  const threads = g(scene.threads);
  const glow = g(scene.glow);
  const glint = (turn * 0.12) % 1.4;

  const CLAIMS = [
    { label: 'works', x: 330 },
    { label: 'fixed', x: 640 },
    { label: 'the run is green', x: 950 },
  ];

  return (
    <>
      <Backdrop id={ID} cx={640} cy={330} />

      {/* line 0: the two claims, then their corners */}
      <ClaimCard cx={lx} cy={ly} k={kk * lerp(1.45, 1, pair)} turn={turn} text="Checkout is broken" typed={g(scene.typeL)} lit={g(scene.litL)} litColor={RED} opacity={cardL} />
      <ClaimCard cx={rx} cy={ry} k={kk} turn={turn} text="Checkout works" typed={g(scene.typeR)} lit={g(scene.litR) * (1 - g(scene.out5))} litColor={CARD} opacity={cardR} />
      <Arrow x1={606} y1={290} x2={674} y2={290} color={SOFT} both grow={g(scene.opp)} opacity={g(scene.opp) * l0 * (0.75 + 0.25 * Math.sin(turn * 5))} width={4} head={14} />
      <Txt x={640} y={196} size={34} anchor="middle" color={SOFT} opacity={g(scene.price) * l0}>
        same price?
      </Txt>
      {g(scene.price) > 0 && l0 > 0 && (
        <g opacity={l0}>
          <PriceTag x={L_BIG.x} y={lerp(400, 440, g(scene.price))} label="cheap" opacity={g(scene.price)} />
          <PriceTag x={R_BIG.x} y={lerp(400, 440, g(scene.price))} label="cost?" opacity={g(scene.price)} />
        </g>
      )}

      {/* the tape body forms under the dots (line 8) */}
      {body > 0 && <Tape id={`${ID}-tape`} x={tapeBX} y={tapeBY} w={tapeBW} h={tapeBH} ticks={[]} fill={1} glow={glow} blank={0} />}

      <Playhead x={tapeX(TX, TW, TH, 0) + (RED_X - tapeX(TX, TW, TH, 0)) * playU} y1={TY - 14} y2={TY + TH + 10} opacity={playOp} />
      {/* the cloud */}
      <g>{rings}</g>
      <g>{dots}</g>
      {body >= 1 && glint < 1 && (
        <rect x={tapeX(TX, TW, TH, glint) - 30} y={TY + 4} width={60} height={TH - 8} rx={20} fill="#ffffff" opacity={0.07 * bump(glint)} />
      )}

      {/* line 1 labels */}
      {g(scene.dotLabel) > 0 && (
        <g opacity={g(scene.dotLabel)}>
          <circle cx={C1.x + BX[LABELLED]} cy={C1.y + BY[LABELLED]} r={14} fill="none" stroke={INK} strokeWidth={2.5} />
          <line x1={C1.x + BX[LABELLED] - 11} y1={C1.y + BY[LABELLED] - 11} x2={C1.x + BX[LABELLED] - 40} y2={C1.y + BY[LABELLED] - 40} stroke={INK} strokeWidth={2.5} />
        </g>
      )}
      <Txt x={C1.x + BX[LABELLED] - 46} y={C1.y + BY[LABELLED] - 46} size={30} anchor="end" opacity={g(scene.dotLabel)}>
        one dot = one moment
      </Txt>
      <Txt x={1236} y={566} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.note) * (1 - g(scene.out9)) * (1 - smooth(pack)) * (1 - noteOff)}>
        340 dots: a toy example
      </Txt>
      <Txt x={1236} y={566} size={22} anchor="end" color={DIM} weight={500} opacity={smooth(pack) * (1 - g(scene.out9))}>
        340 moments: a toy example
      </Txt>

      {/* line 2: the witness */}
      <Txt x={WIT_SPOT.x} y={WIT_SPOT.y + 50} size={28} anchor="middle" color={RED} opacity={g(scene.enough)}>
        1 red dot = enough
      </Txt>

      {/* line 3: cheap to accept; look at it first */}
      <Stamp x={L_SMALL.x + 60} y={L_SMALL.y + 52} label="cheap to accept" color={RED} size={22} land={g(scene.stampL)} angle={-6} />
      <Browser
        id={`${ID}-look`}
        x={50}
        y={222}
        w={340}
        h={256}
        url=""
        page={g(scene.fine) > 0.5 ? 'fine' : 'checkout'}
        typed={0}
        opacity={Math.min(1, g(scene.win) * 1.5)}
        scale={lerp(0.1, 1, g(scene.win))}
      />
      <Txt x={220} y={516} size={26} anchor="middle" opacity={Math.min(1, g(scene.win) * 1.5) * (1 - g(scene.fine))}>
        look first
      </Txt>
      <Txt x={220} y={516} size={26} anchor="middle" color={GREEN} opacity={Math.min(1, g(scene.win) * 1.5) * g(scene.fine)}>
        look first: it may be fine
      </Txt>

      {/* line 4-5: the counter and the expensive claims */}
      <Txt x={C2.x} y={168} size={30} anchor="middle" opacity={g(scene.mustFine)}>
        every dot must be fine
      </Txt>
      <Txt x={R_SMALL.x} y={232} size={64} anchor="middle" weight={800} opacity={counterOp} family={ui}>
        <tspan fill={checked > 0 ? GREEN : INK}>{checked}</tspan>
        <tspan fill={INK}> / 340</tspan>
      </Txt>
      <Txt x={R_SMALL.x} y={270} size={24} anchor="middle" color={SOFT} weight={500} opacity={counterOp}>
        checked (a toy example)
      </Txt>
      <Txt x={C2.x} y={168} size={30} anchor="middle" opacity={g(scene.unex)}>
        <tspan fill={INK}>340 − 12 = </tspan>
        <tspan fill={INK} fontWeight={800}>328</tspan>
        <tspan fill={SOFT}> not examined</tspan>
      </Txt>
      {['works', 'fixed', 'the run is green'].map((label, i) => (
        <Chip key={label} x={R_SMALL.x} y={336 + i * 58} label={label} color={CARD} size={26} scale={lerp(0.6, 1, g(scene.chip[i]))} opacity={Math.min(1, g(scene.chip[i]) * 2) * out5} />
      ))}
      <Stamp x={R_SMALL.x} y={512} label="needs evidence" color={AMBER_STAMP} size={24} land={g(scene.needs)} opacity={out5} angle={-5} />

      {/* line 6-7: one address, a real browser */}
      {g(scene.badge) > 0 && bOut > 0 && (() => {
        const settle = smooth(barU);
        const bx = lerp(900, 553, settle);
        const by = lerp(320, BAR.y + 22, settle);
        const bk = lerp(2.3, 1, settle);
        return (
          <g opacity={g(scene.badge) * bOut} transform={`translate(${bx},${by}) scale(${bk * lerp(0.7, 1, g(scene.badge))})`}>
            <rect x={-75} y={-20} width={150} height={40} rx={20} fill={TAPE} />
            <text x={0} y={8} fontSize={22} fontWeight={800} fontFamily={ui} fill="#140f2a" textAnchor="middle">
              Replay QA
            </text>
          </g>
        );
      })()}
      {barU > 0 && bOut > 0 && (
        <g opacity={Math.min(1, barU * 2) * bOut}>
          <Browser id={`${ID}-app`} x={barX} y={BAR.y} w={BAR.w} h={winH} url={'acme-store.example.com'.slice(0, Math.ceil(22 * g(scene.url)))} page={openU > 0.6 ? 'products' : 'blank'} rec={g(scene.rec)} />
          {stripU > 0 && <rect x={stripX0} y={stripY0} width={stripW0} height={16} rx={8} fill={TAPE} opacity={1 - bu} />}
          {g(scene.cursor) > 0 && g(scene.cursor) < 1 && (
            <path d={`M${cux},${cuy} l0,26 l7,-7 l6,13 l5,-2 l-6,-13 l10,0 Z`} fill={INK} stroke={HALO} strokeWidth={2} />
          )}
        </g>
      )}
      <Txt x={BAR.x + 20} y={BAR.y + 84} size={26} color={SOFT} weight={500} opacity={g(scene.urlLabel)}>
        your app's address · an example
      </Txt>
      {g(scene.oneUrl) > 0 && (
        <g opacity={g(scene.oneUrl)}>
          <rect x={BAR.x} y={BAR.y + 122} width={BAR.w * smooth(g(scene.oneUrl))} height={48} rx={12} fill="#0b0f1c" stroke={ACME} strokeWidth={2} strokeDasharray="8 6" />
          <Txt x={BAR.x + 20} y={BAR.y + 154} size={22} color={INK} weight={600} opacity={clamp01(g(scene.oneUrl) * 2 - 1)}>
            shopper@example.com · ••••••••
          </Txt>
          <Txt x={BAR.x + 20} y={BAR.y + 208} size={26} color={SOFT} weight={500} opacity={clamp01(g(scene.oneUrl) * 2 - 1)}>
            a test login, if it needs one
          </Txt>
        </g>
      )}
      <Txt x={BAR.x + BAR.w} y={BAR.y - 20} size={28} anchor="end" color={ACME} opacity={g(scene.realLabel) * bOut}>
        a real browser
      </Txt>
      <Txt x={BAR.x - 16} y={stripY0 + 14} size={28} anchor="end" color={TAPE} opacity={g(scene.recLabel) * bOut}>
        Replay recording
      </Txt>

      {g(scene.arrow) > 0 && (
        <g opacity={out8 * (1 - g(scene.out9))}>
          <Arrow x1={130} y1={410} x2={1150} y2={410} color={DIM} grow={g(scene.arrow)} width={3} head={14} />
          <Txt x={130} y={448} size={24} color={DIM} weight={500} opacity={g(scene.arrow)}>
            start
          </Txt>
          <Txt x={1150} y={448} size={24} color={DIM} weight={500} anchor="end" opacity={clamp01(g(scene.arrow) * 2 - 1)}>
            end
          </Txt>
        </g>
      )}
      <Txt x={TX + 10} y={TY - 30} size={30} color={TAPE} opacity={g(scene.tapeLabel) * out8}>
        tape = a Replay recording
      </Txt>
      <Txt x={TX + TW} y={TY - 30} size={28} anchor="end" color={RED} opacity={g(scene.badLabel) * out8}>
        the bad moment is still there
      </Txt>

      {/* line 9: the promise */}
      {g(scene.wfb) > 0 && (
        <g opacity={g(scene.wfb)}>
          <Chip x={640} y={176} label="we find bugs" color={SOFT} size={30} />
          <line x1={640 - 120} y1={176} x2={640 - 120 + 240 * g(scene.strike)} y2={176} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
      {CLAIMS.map((c, i) => {
        const u = smooth(clamp01(claims * 1.6 - i * 0.3));
        if (u <= 0) return null;
        return (
          <g key={c.label} opacity={out9}>
            <Thread a={[c.x, 198]} b={[c.x + (i - 1) * 40, TY]} grow={threads} bend={0.12} width={3} />
            <Chip x={c.x} y={lerp(140, 176, u)} label={c.label} color={mix(CARD, TAPE, threads)} size={28} opacity={u} />
          </g>
        );
      })}
      <Txt x={640} y={96} size={40} anchor="middle" weight={700} opacity={g(scene.motto) * out9}>
        no recording, no “works”
      </Txt>

      {/* line 10 */}
      <Txt x={640} y={240} size={48} anchor="middle" weight={800} color={TAPE} opacity={g(scene.theTape)}>
        the tape
      </Txt>
      <Txt x={640} y={440} size={28} anchor="middle" color={SOFT} weight={500} opacity={g(scene.next)}>
        next: one run lays it down
      </Txt>
    </>
  );
}

const AMBER_STAMP = '#fbbf24';

function PriceTag({ x, y, label, opacity }: { x: number; y: number; label: string; opacity: number }) {
  const w = textW(label, 30) + 56;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <line x1={0} y1={-40} x2={0} y2={-18} stroke={DIM} strokeWidth={2} />
      <path d={`M${-w / 2 + 18},-18 H${w / 2} V22 H${-w / 2 + 18} L${-w / 2},2 Z`} fill="#141a2a" stroke={SOFT} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={-w / 2 + 16} cy={2} r={4} fill={SOFT} />
      <text x={10} y={12} fontSize={30} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

export const vizScene = () => scene;
