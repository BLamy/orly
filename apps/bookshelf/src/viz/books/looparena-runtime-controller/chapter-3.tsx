// The Runtime Controller, chapter 3: one task's tape of Worker turns, seen whole (Type III), cropped (Type II) and frozen at one pin (Type I)
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import { Backlight, C, CastDefs, Check, FONT, Gate, Label, Stamp, Tag, Ticket, clamp, lerp, mix, span, stag } from './cast';

const voice = voiceTrack(recording);
const ID = 'looparena-runtime-controller-3';

// ---------------------------------------------------------------- data (results/0.1.0/summary.json)
const NO_CONTROL_T3 = 2.011667;
// Controllers, in the release's order: Qwen3.7-Plus, DeepSeek-V4-Flash-0731, GLM 5.2, GPT-5.5, Claude Opus 4.8
const COST_T3 = [6.891516, 10.238488, 4.861524, 18.836461, 16.819174];
const COST_T2 = [4.29599, 2.103646, 1.633273, 4.998017, 5.874172];
const COST_T3_SORTED = [...COST_T3].sort((a, b) => a - b);

const SC = '#f59e7b'; // SCBench dots
const BS = '#a8b8d8'; // BeyondSWE dots

// ---------------------------------------------------------------- geometry
const TAPE = { x0: 110, x1: 1170, y: 158, h: 64, n: 36 };
const PITCH = (TAPE.x1 - TAPE.x0) / TAPE.n;
const TW = PITCH - 5;
const tileX = (i: number) => TAPE.x0 + i * PITCH;
const BR = { i0: 15, i1: 31 }; // the Type II stage: 16 of 36 turns
const brX0 = tileX(BR.i0) - 3;
const brX1 = tileX(BR.i1 - 1) + TW + 3;
const PIN_I = 22;
const pinX = tileX(PIN_I) + TW / 2;
const MILES = [
  { i: 0, text: 'start' },
  { i: 12, text: 'implement' },
  { i: 26, text: 'verify' },
  { i: 35, text: 'stop' },
];

// 27 dots
const DOTS = Array.from({ length: 27 }, (_, k) => {
  const g = { x: 640 + ((k % 9) - 4) * 70, y: 290 + (Math.floor(k / 9) - 1) * 70 };
  let f: { x: number; y: number };
  if (k < 11) f = { x: 330 + ((k % 4) - 1.5) * 62, y: 300 + (Math.floor(k / 4) - 1) * 62 };
  else {
    const j = k - 11;
    f = { x: 900 + ((j % 4) - 1.5) * 62, y: 300 + (Math.floor(j / 4) - 1.5) * 62 };
  }
  return { g, f, sc: k < 11 };
});
const CHOSEN = 16;

// L2 bars
const BASE = 470;
const PX_PER_USD = 10;

// L5 cost pairs
const PAIR = { x: 120, y0: 292, pitch: 40, h: 26, k: 30 };

// L6/L7 cards
const CARDS = ['A', 'B', 'C', 'D'];
const CARD_X = [430, 610, 790, 970];
const LANES = { y0: 312, pitch: 36, h: 24 };
const PANELS = [150, 700];
const SPEED = [
  [0.8, 0.86, 1.0, 0.7],
  [0.84, 0.72, 1.0, 0.9],
];

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: 27 dots, 11 + 16
  const tag = tl.channel('tag', 0);
  tl.tween(tag, 1, { at: voice.on(0, 'v0.1.0'), dur: 0.5, ease: ease.enter });
  const dots = tl.channel('dots', 0);
  tl.tween(dots, 1, { at: 0.05, dur: 2.2, ease: ease.linear });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(0, 'twenty'), dur: 0.5, ease: ease.pop });
  const sc = tl.channel('sc', 0);
  tl.tween(sc, 1, { at: voice.on(0, 'eleven'), dur: 0.9, ease: ease.move });
  const bs = tl.channel('bs', 0);
  tl.tween(bs, 1, { at: voice.on(0, 'sixteen'), dur: 0.9, ease: ease.move });
  const sum = tl.channel('sum', 0);
  tl.tween(sum, 1, { at: voice.on(0, 'sixteen') + 0.3, dur: 0.5, ease: ease.enter });
  const l0 = tl.channel('l0', 1);
  tl.tween(l0, 0, { at: voice.on(1, 'opens'), dur: 0.7, ease: ease.move });

  // line 1: one dot unrolls into the tape
  const pick = tl.channel('pick', 0);
  tl.tween(pick, 1, { at: voice.on(1, 'opens'), dur: 0.8, ease: ease.move });
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: voice.on(1, 'task') + 0.1, dur: 1.5, ease: ease.move });
  const t3 = tl.channel('t3', 0);
  tl.tween(t3, 1, { at: voice.on(1, 'task'), dur: 0.5, ease: ease.enter });
  const miles = [voice.on(1, 'original'), voice.on(1, 'implementation'), voice.on(1, 'verification'), voice.on(1, 'stopping')].map((at, i) => {
    const c = tl.channel(`mile${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.45, ease: ease.pop });
    return c;
  });
  const milesOut = tl.channel('milesOut', 1);
  tl.tween(milesOut, 0, { at: voice.end(1) + 0.3, dur: 0.6, ease: ease.move });

  // line 2: cost of a full run
  const none = tl.channel('none', 0);
  tl.tween(none, 1, { at: voice.on(2, 'no control'), dur: 0.7, ease: ease.enter });
  const noneNum = tl.channel('noneNum', 0);
  tl.tween(noneNum, 1, { at: voice.on(2, 'two dollars') - 0.1, dur: 0.5, ease: ease.pop });
  const ctl = tl.channel('ctl', 0);
  tl.tween(ctl, 1, { at: voice.on(2, 'With a Controller'), dur: 1.4, ease: ease.move });
  const ctlNum = tl.channel('ctlNum', 0);
  tl.tween(ctlNum, 1, { at: voice.on(2, 'five') - 0.1, dur: 0.5, ease: ease.pop });
  const sk = tl.channel('sk', 0);
  tl.tween(sk, 1, { at: voice.on(2, 'cheap'), dur: 0.5, ease: ease.enter });
  const skWork = tl.channel('skWork', 0);
  tl.tween(skWork, 0.45, { at: voice.on(2, 'sets off'), dur: 0.5, ease: ease.enter });
  tl.tween(skWork, 1, { at: voice.on(2, 'cost#2'), dur: 1.0, ease: ease.move });
  const l2 = tl.channel('l2', 1);
  tl.tween(l2, 0, { at: voice.end(2) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(t3, 0, { at: voice.end(2) + 0.3, dur: 0.6, ease: ease.move });

  // line 3: the Type II bracket crops the tape
  const br = tl.channel('br', 0);
  tl.tween(br, 1, { at: voice.on(3, 'crops'), dur: 0.9, ease: ease.move });
  const grey = tl.channel('grey', 0);
  tl.tween(grey, 1, { at: voice.on(3, 'crops') + 0.2, dur: 0.9, ease: ease.move });
  const done = tl.channel('done', 0);
  tl.tween(done, 1, { at: voice.on(3, 'one coherent') - 0.1, dur: 0.5, ease: ease.pop });
  const t2 = tl.channel('t2', 0);
  tl.tween(t2, 1, { at: voice.on(3, 'Type Two') + 0.2, dur: 0.6, ease: ease.enter });
  const prep = tl.channel('prep', 0);
  tl.tween(prep, 1, { at: voice.on(3, 'prepared') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(prep, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(done, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // line 4: evaluator checks everything up to the stage; fewer turns
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(4, 'evaluator') - 0.1, dur: 0.6, ease: ease.pop });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(4, 'checks'), dur: 2.0, ease: ease.linear });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(4, 'fewer') - 0.1, dur: 0.9, ease: ease.move });
  const l4 = tl.channel('l4', 1);
  tl.tween(l4, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });

  // line 5: paired cost cuts, -64.4% and the paper's -60.6%
  const pairs = tl.channel('pairs', 0);
  tl.tween(pairs, 1, { at: voice.on(5, '27'), dur: 1.0, ease: ease.enter });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(5, 'cuts'), dur: 1.4, ease: ease.move });
  const badge = tl.channel('badge', 0);
  tl.tween(badge, 1, { at: voice.on(5, 'sixty'), dur: 0.6, ease: ease.pop });
  const paper = tl.channel('paper', 0);
  tl.tween(paper, 1, { at: voice.on(5, 'paper'), dur: 0.6, ease: ease.pop });
  const l5 = tl.channel('l5', 1);
  tl.tween(l5, 0, { at: voice.end(5) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(br, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(grey, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(t2, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });

  // line 6: Type I: a frozen pin, four Contracts
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: voice.on(6, 'freezes') - 0.1, dur: 0.6, ease: ease.pop });
  const ice = tl.channel('ice', 0);
  tl.tween(ice, 1, { at: voice.on(6, 'freezes') + 0.2, dur: 0.6, ease: ease.enter });
  const save = tl.channel('save', 0);
  tl.tween(save, 1, { at: voice.on(6, 'restorable'), dur: 0.5, ease: ease.enter });
  const t1 = tl.channel('t1', 0);
  tl.tween(t1, 1, { at: voice.on(6, 'Type One'), dur: 0.5, ease: ease.enter });
  const fan = tl.channel('fan', 0);
  tl.tween(fan, 1, { at: voice.on(6, 'four'), dur: 1.3, ease: ease.linear });
  const four = tl.channel('four', 0);
  tl.tween(four, 1, { at: voice.on(6, 'complete'), dur: 0.5, ease: ease.enter });
  const next = tl.channel('next', 0);
  tl.tween(next, 1, { at: voice.on(6, 'next'), dur: 0.6, ease: ease.enter });

  // line 7: two matched schedules; kept or dropped
  const lanes = tl.channel('lanes', 0);
  tl.tween(lanes, 1, { at: voice.on(7, 'Construction'), dur: 1.0, ease: ease.move });
  tl.tween(four, 0, { at: voice.on(7, 'Construction'), dur: 0.5, ease: ease.move });
  tl.tween(save, 0, { at: voice.on(7, 'Construction'), dur: 0.5, ease: ease.move });
  const sched2 = tl.channel('sched2', 0);
  tl.tween(sched2, 1, { at: voice.on(7, 'two'), dur: 0.8, ease: ease.move });
  const race = tl.channel('race', 0);
  tl.tween(race, 1, { at: voice.on(7, 'schedules') + 0.1, dur: 2.2, ease: ease.linear });
  const dropped = tl.channel('dropped', 0);
  tl.tween(dropped, 1, { at: voice.on(7, 'only') - 0.1, dur: 0.5, ease: ease.pop });
  const kept = tl.channel('kept', 0);
  tl.tween(kept, 1, { at: voice.on(7, 'same') - 0.1, dur: 0.5, ease: ease.pop });
  const l7 = tl.channel('l7', 1);
  tl.tween(l7, 0, { at: voice.end(7) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(t1, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(pin, 0, { at: voice.end(7) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(ice, 0, { at: voice.end(7) + 0.3, dur: 0.4, ease: ease.move });

  // line 8: pin, bracket, whole span; cheap to costly; not identical
  const mPin = tl.channel('mPin', 0);
  tl.tween(mPin, 1, { at: voice.on(8, 'One decision') - 0.1, dur: 0.6, ease: ease.pop });
  const mBr = tl.channel('mBr', 0);
  tl.tween(mBr, 1, { at: voice.on(8, 'one task') - 0.1, dur: 0.8, ease: ease.move });
  const mAll = tl.channel('mAll', 0);
  tl.tween(mAll, 1, { at: voice.on(8, 'one full') - 0.1, dur: 0.9, ease: ease.draw });
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: voice.on(8, 'measure'), dur: 1.2, ease: ease.draw });
  const neq = tl.channel('neq', 0);
  tl.tween(neq, 1, { at: voice.on(8, 'without'), dur: 0.5, ease: ease.pop });

  return {
    tl, life, tag, dots, count, sc, bs, sum, l0, pick, unroll, t3, miles, milesOut, none, noneNum, ctl, ctlNum, sk, skWork, l2,
    br, grey, done, t2, prep, gate, ticks, drop, l4, pairs, cut, badge, paper, l5, pin, ice, save, t1, fan, four, next,
    lanes, sched2, race, dropped, kept, l7, mPin, mBr, mAll, arrow, neq,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- pieces
function Tile({ x, y, w, h, fill, opacity = 1, stroke }: { x: number; y: number; w: number; h: number; fill: string; opacity?: number; stroke?: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y + 3} width={w} height={h} rx={6} fill="#060a14" opacity={0.6} />
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} stroke={stroke} strokeWidth={stroke ? 2 : 0} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={h * 0.35} rx={4} fill="#fff" opacity={0.16} />
    </g>
  );
}

function PinMark({ x, y, p, color = C.t1 }: { x: number; y: number; p: number; color?: string }) {
  if (p <= 0.001) return null;
  const dy = (1 - clamp(p)) * -40;
  return (
    <g transform={`translate(${x} ${y + dy})`} opacity={clamp(p * 2)}>
      <line x1={0} y1={-6} x2={0} y2={34} stroke="#e6edf6" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={0} cy={-18} r={15} fill={color} />
      <circle cx={-4} cy={-22} r={5} fill="#fff" opacity={0.45} />
    </g>
  );
}

function Chip({ x, y, text, color = C.violet, w = 34 }: { x: number; y: number; text: string; color?: string; w?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={30} rx={7} fill={color} />
      <text x={x + w / 2} y={y + 22} textAnchor="middle" fontSize={21} fontWeight={850} fill="#fff" fontFamily={FONT}>
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const l0 = n(scene.l0);
  const pick = n(scene.pick);
  const unroll = n(scene.unroll);
  const grey = n(scene.grey);
  const br = n(scene.br);
  const drop = n(scene.drop);
  const l4 = n(scene.l4);
  const l2 = n(scene.l2);
  const l5 = n(scene.l5);
  const l7 = n(scene.l7);
  const shimmer = ((life * 0.12) % 1.3) - 0.15;

  // tape tiles
  const tiles = [];
  for (let i = 0; i < TAPE.n; i++) {
    const a = clamp(unroll * (TAPE.n + 6) - i * 1, 0, 6) / 6;
    if (a <= 0) continue;
    const f = i / (TAPE.n - 1);
    const lit = Math.max(0, 1 - Math.abs(f - shimmer) * 7);
    const before = i < BR.i0;
    const after = i >= BR.i1;
    const g = grey * (before ? 1 : after ? 0.7 : 0);
    const fill = mix(mix('#5d78aa', '#a9bde3', lit * 0.6), '#2a3242', g);
    const dropping = drop > 0 && i >= BR.i0 && i < BR.i1;
    tiles.push(<Tile key={i} x={tileX(i)} y={TAPE.y + (1 - a) * 10} w={TW} h={TAPE.h} fill={fill} opacity={a} stroke={dropping ? mix('#5d78aa', C.t2, drop) : undefined} />);
  }

  // the chosen dot travelling to the tape start
  const ch = DOTS[CHOSEN];
  const dotPos = { x: lerp(ch.f.x, tileX(0) + TW / 2, pick), y: lerp(ch.f.y, TAPE.y + TAPE.h / 2, pick) };

  const t3 = n(scene.t3);
  const t2 = n(scene.t2);
  const t1 = n(scene.t1);

  return (
    <g>
      <CastDefs id={ID} />
      <Backlight id={ID} x={640} y={250} r={560} />
      <Tag x={40} y={64} anchor="start" text="v0.1.0 = the public release" opacity={n(scene.tag)} />

      {/* line 0: the 27 tasks */}
      {l0 > 0 &&
        DOTS.map((d, k) => {
          const a = stag(n(scene.dots), k, 27, 4);
          const bump = Math.sin(clamp(n(scene.count) * 1.2 - (k / 27) * 0.2) * Math.PI) * 5;
          const move = d.sc ? n(scene.sc) : n(scene.bs);
          const x = lerp(d.g.x, d.f.x, move);
          const y = lerp(d.g.y, d.f.y, move);
          const col = mix('#cfd8e8', d.sc ? SC : BS, move);
          const isChosen = k === CHOSEN;
          const op = isChosen ? a : a * l0;
          if (op <= 0) return null;
          if (isChosen && pick > 0) return null;
          return (
            <g key={k} opacity={op}>
              <circle cx={x} cy={y} r={26 + bump} fill={col} opacity={0.18} />
              <circle cx={x} cy={y} r={20 + bump * 0.6} fill={col} />
              <circle cx={x - 6} cy={y - 7} r={6} fill="#fff" opacity={0.35} />
            </g>
          );
        })}
      {pick > 0 && pick < 1 && <circle cx={dotPos.x} cy={dotPos.y} r={lerp(20, 30, Math.sin(pick * Math.PI))} fill={BS} />}
      <g opacity={l0}>
        <Label x={330} y={168} text="11 SCBench" size={40} color={SC} anchor="middle" weight={800} opacity={n(scene.sc)} />
        <Label x={900} y={146} text="16 BeyondSWE" size={40} color={BS} anchor="middle" weight={800} opacity={n(scene.bs)} />
        <Label x={640} y={480} text="27 paired tasks" size={44} color={C.text} anchor="middle" weight={800} opacity={n(scene.count) * (1 - n(scene.sum))} />
        <Label x={640} y={480} text="11 + 16 = 27 tasks" size={44} color={C.text} anchor="middle" weight={800} opacity={n(scene.sum)} />
      </g>

      {/* the tape */}
      {/* Type III: the lime span under the whole tape */}
      {unroll > 0 && (
        <rect x={TAPE.x0 - 4} y={TAPE.y + TAPE.h + 8} width={(TAPE.x1 - TAPE.x0 + 4) * unroll} height={6} rx={3} fill={C.t3} opacity={0.35 + 0.65 * Math.max(t3, n(scene.mAll))} />
      )}
      {tiles}
      <Label x={TAPE.x0} y={124} text="Type III = the whole run" size={32} color={C.t3} opacity={t3} />

      {/* line 1: milestones */}
      {MILES.map((m, i) => {
        const p = n(scene.miles[i]) * n(scene.milesOut);
        if (p <= 0) return null;
        const x = tileX(m.i) + TW / 2;
        return (
          <g key={m.text} opacity={p}>
            <circle cx={x} cy={TAPE.y + TAPE.h + 11} r={9} fill={C.t3} />
            <line x1={x} y1={TAPE.y - 8} x2={x} y2={TAPE.y + TAPE.h + 4} stroke="#fff" strokeWidth={3} opacity={0.8} />
            <Label x={x} y={TAPE.y + TAPE.h + 54} text={m.text} size={28} color={C.text} anchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'} />
          </g>
        );
      })}

      {/* line 2: what a full run costs */}
      {l2 > 0 && (
        <g opacity={l2}>
          {(() => {
            const h = NO_CONTROL_T3 * PX_PER_USD * n(scene.none);
            return <rect x={130} y={BASE - h} width={34} height={h} rx={4} fill="#9aa6bb" />;
          })()}
          {COST_T3_SORTED.map((c, i) => {
            const g = stag(n(scene.ctl), i, 5, 2);
            const h = Math.max(NO_CONTROL_T3, lerp(NO_CONTROL_T3, c, g)) * PX_PER_USD;
            if (g <= 0) return null;
            return (
              <g key={i}>
                <rect x={204 + i * 58} y={BASE - h} width={44} height={h} rx={5} fill={`url(#${ID}-gold)`} />
                <rect x={206 + i * 58} y={BASE - h + 2} width={10} height={h - 4} rx={3} fill="#fff" opacity={0.2} />
              </g>
            );
          })}
          {n(scene.none) > 0 && <rect x={120} y={BASE} width={400} height={3} rx={1.5} fill="#55607a" />}
          <Label x={560} y={298} text="no control: about" size={24} color={C.muted} opacity={n(scene.noneNum)} />
          <Label x={560} y={356} text="$2" size={60} color="#c4ccda" weight={850} opacity={n(scene.noneNum)} />
          <Label x={560} y={404} text="with a Controller: about" size={24} color={C.goldText} opacity={n(scene.ctlNum)} />
          <Label x={560} y={462} text="$5 to $19" size={60} color={C.goldText} weight={850} opacity={n(scene.ctlNum)} />
          {/* the sketch: guided work can outgrow what is saved */}
          {n(scene.sk) > 0 && (
            <g opacity={n(scene.sk)}>
              <Label x={1230} y={276} text="a sketch, not data" size={20} color={C.muted} anchor="end" weight={600} />
              <rect x={930} y={BASE - 70} width={90} height={70} rx={6} fill="none" stroke={C.goldHi} strokeWidth={3} />
              <Label x={975} y={BASE - 112} text="saved on" size={22} color={C.goldText} anchor="middle" />
              <Label x={975} y={BASE - 86} text="Controller calls" size={22} color={C.goldText} anchor="middle" />
              {n(scene.skWork) > 0 && (
                <g>
                  <rect x={1110} y={BASE - lerp(20, 150, n(scene.skWork))} width={90} height={lerp(20, 150, n(scene.skWork))} rx={6} fill={C.worker} />
                  <Label x={1155} y={BASE - lerp(20, 150, n(scene.skWork)) - 14} text="guided work" size={22} color={C.workerHi} anchor="middle" />
                </g>
              )}
              <rect x={910} y={BASE} width={310} height={3} rx={1.5} fill="#55607a" />
            </g>
          )}
        </g>
      )}

      {/* line 3: Type II bracket */}
      {br > 0 && (
        <g opacity={clamp(br * 2)} transform={`translate(${(1 - br) * 200} 0)`}>
          <path d={`M${brX0},${TAPE.y - 4} v-14 H${brX1} v14`} fill="none" stroke={C.t2} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M${brX0},${TAPE.y + TAPE.h + 4} v14 H${brX1} v-14`} fill="none" stroke={C.t2} strokeWidth={5} strokeLinejoin="round" />
          <rect x={brX0} y={TAPE.y - 6} width={brX1 - brX0} height={TAPE.h + 12} rx={8} fill={C.t2} opacity={0.08} />
        </g>
      )}
      <Label x={(brX0 + brX1) / 2} y={124} text="Type II = one stage" size={32} color={C.t2} anchor="middle" opacity={t2} />
      <Stamp x={(TAPE.x0 + brX0) / 2} y={TAPE.y + TAPE.h / 2} text="already done" color="#c4ccda" p={n(scene.done)} rot={-6} size={28} />
      {n(scene.prep) > 0 && (
        <g opacity={n(scene.prep)}>
          <line x1={brX0} y1={TAPE.y + TAPE.h + 20} x2={brX0} y2={TAPE.y + TAPE.h + 70} stroke={C.t2} strokeWidth={3} />
          <path d={`M${brX0},${TAPE.y + TAPE.h + 46} l30,12 l-30,12 z`} fill={C.t2} />
          <Label x={brX0 + 40} y={TAPE.y + TAPE.h + 66} text="starts from prepared work" size={28} color={C.t2} />
        </g>
      )}

      {/* line 4: evaluator, checklist, shorter run */}
      {l4 > 0 && (
        <g opacity={l4}>
          <Gate x={brX1 + 52} y={TAPE.y + TAPE.h / 2 + 8} s={0.8 * n(scene.gate)} spin={life * 0.6} opacity={clamp(n(scene.gate) * 2)} />
          {n(scene.ticks) > 0 &&
            Array.from({ length: 10 }, (_, k) => {
              const x = TAPE.x0 + 10 + k * ((brX1 - TAPE.x0 - 40) / 9);
              const p = clamp(n(scene.ticks) * 11 - k);
              return (
                <g key={k}>
                  <rect x={x - 14} y={TAPE.y + TAPE.h + 30} width={28} height={28} rx={6} fill="#0f2a20" stroke={C.green} strokeWidth={2.5} opacity={clamp(n(scene.ticks) * 4)} />
                  <Check x={x} y={TAPE.y + TAPE.h + 44} s={0.45} p={p} width={4} />
                </g>
              );
            })}
          <Label x={TAPE.x0} y={TAPE.y + TAPE.h + 98} text="checks everything up to this stage" size={28} color={C.green} opacity={clamp(n(scene.ticks) * 3)} />
          {drop > 0 &&
            Array.from({ length: BR.i1 - BR.i0 }, (_, j) => {
              const i = BR.i0 + j;
              const u = clamp(drop * 1.3 - (j / 16) * 0.3);
              const x = lerp(tileX(i), TAPE.x0 + j * PITCH, u);
              const y = lerp(TAPE.y, 380, u);
              return <Tile key={j} x={x} y={y} w={TW} h={TAPE.h * lerp(1, 0.8, u)} fill="#5d78aa" stroke={C.t2} />;
            })}
          <Label x={TAPE.x0 + 16 * PITCH + 24} y={430} text="shorter run" size={32} color={C.t2} opacity={span(drop, 0.6, 1)} />
        </g>
      )}

      {/* line 5: paired cost bars */}
      {n(scene.pairs) > 0 && l5 > 0 && (
        <g opacity={l5}>
          <g opacity={n(scene.pairs)}>
            <rect x={PAIR.x} y={PAIR.y0 - 30} width={30} height={14} rx={4} fill="none" stroke={C.t3} strokeWidth={2} strokeDasharray="5 4" />
            <Label x={PAIR.x + 40} y={PAIR.y0 - 16} text="Type III" size={22} color={C.t3} />
            <rect x={PAIR.x + 150} y={PAIR.y0 - 30} width={30} height={14} rx={4} fill={C.t2} />
            <Label x={PAIR.x + 190} y={PAIR.y0 - 16} text="Type II" size={22} color={C.t2} />
            <Label x={PAIR.x + 330} y={PAIR.y0 - 16} text="5 Controllers, one pair each" size={22} color={C.muted} weight={600} />
          </g>
          {COST_T3.map((c3, i) => {
            const a = stag(n(scene.pairs), i, 5, 2);
            const y = PAIR.y0 + i * PAIR.pitch;
            const w3 = c3 * PAIR.k * a;
            const w2 = lerp(c3, COST_T2[i], stag(n(scene.cut), i, 5, 2)) * PAIR.k * a;
            return (
              <g key={i}>
                <rect x={PAIR.x} y={y} width={w3} height={PAIR.h} rx={6} fill={C.t3} fillOpacity={0.08} stroke={C.t3} strokeWidth={2} strokeDasharray="6 4" />
                <rect x={PAIR.x} y={y + 3} width={w2} height={PAIR.h - 6} rx={5} fill={C.t2} />
              </g>
            );
          })}
          {n(scene.badge) > 0 && (
            <g transform={`translate(870 ${PAIR.y0 + 86}) scale(${n(scene.badge)})`}>
              <circle r={124} fill="#0b2433" stroke={C.t2} strokeWidth={4} />
              <circle r={136} fill="none" stroke={C.t2} strokeWidth={1.5} opacity={0.4} />
              <text y={-50} textAnchor="middle" fontSize={21} fontWeight={700} fill={C.muted} fontFamily={FONT}>
                mean of 5 cuts
              </text>
              <text y={18} textAnchor="middle" fontSize={54} fontWeight={900} fill="#fff" fontFamily={FONT}>
                −64.4%
              </text>
              <text y={56} textAnchor="middle" fontSize={21} fontWeight={700} fill={C.t2} fontFamily={FONT}>
                v0.1.0 · 27 tasks
              </text>
            </g>
          )}
          {n(scene.paper) > 0 && (
            <g transform={`translate(1140 ${PAIR.y0 + 40}) scale(${n(scene.paper)})`}>
              <circle r={66} fill="#141a2b" stroke="#8a94a6" strokeWidth={3} />
              <text y={12} textAnchor="middle" fontSize={34} fontWeight={850} fill="#c4ccda" fontFamily={FONT}>
                −60.6%
              </text>
              <text y={100} textAnchor="middle" fontSize={22} fontWeight={700} fill={C.muted} fontFamily={FONT}>
                paper: 80 tasks
              </text>
            </g>
          )}
        </g>
      )}

      {/* line 6: Type I, a frozen pin and four Contracts */}
      {n(scene.ice) > 0 && (
        <rect x={tileX(PIN_I) - 6} y={TAPE.y - 6} width={TW + 12} height={TAPE.h + 12} rx={9} fill="#bde8ff" fillOpacity={0.15 * n(scene.ice)} stroke="#bde8ff" strokeWidth={3} opacity={n(scene.ice)} />
      )}
      <PinMark x={pinX} y={TAPE.y - 30} p={Math.max(n(scene.pin), n(scene.mPin))} />
      <Label x={pinX - 30} y={TAPE.y - 30} text="save point" size={26} color="#bde8ff" anchor="end" opacity={n(scene.save)} />
      <Label x={pinX} y={92} text="Type I = one frozen decision" size={32} color={C.t1} anchor="middle" opacity={t1} />
      {n(scene.fan) > 0 && l7 > 0 &&
        CARDS.map((c, i) => {
          const a = stag(n(scene.fan), i, 4, 0.8);
          if (a <= 0) return null;
          const lanes = n(scene.lanes);
          // fan position below the pin
          const fx = lerp(pinX, CARD_X[i], a);
          const fy = lerp(TAPE.y + TAPE.h, 300, a);
          // lane header position in schedule 1
          const lx = PANELS[0];
          const ly = LANES.y0 + i * LANES.pitch;
          const x = lerp(fx - 60, lx, lanes);
          const y = lerp(fy, ly, lanes);
          const w = lerp(120, 34, lanes);
          const h = lerp(84, LANES.h + 6, lanes);
          const glow = n(scene.next) * (1 - lanes);
          return (
            <g key={c} opacity={l7 * (lanes >= 1 ? 0 : 1)}>
              {glow > 0 && <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={14} fill={C.violet} opacity={0.25 * glow} />}
              <Ticket id={ID} x={x} y={y} w={w} h={h} opacity={clamp(a * 2)}>
                <text x={w / 2} y={h / 2 + lerp(14, 8, lanes)} textAnchor="middle" fontSize={lerp(40, 21, lanes)} fontWeight={900} fill="#fff" fontFamily={FONT}>
                  {c}
                </text>
              </Ticket>
            </g>
          );
        })}
      <Label x={700} y={440} text="four complete Contracts" size={32} color={C.violetHi} anchor="middle" opacity={n(scene.four) * l7} />

      {/* line 7: two matched schedules */}
      {n(scene.lanes) > 0 && l7 > 0 && (
        <g opacity={l7}>
          {[0, 1].map((sIdx) => {
            const appear = sIdx === 0 ? n(scene.lanes) : n(scene.sched2);
            if (appear <= 0) return null;
            const px = sIdx === 0 ? PANELS[0] : lerp(PANELS[0], PANELS[1], appear);
            return (
              <g key={sIdx} opacity={sIdx === 0 ? 1 : clamp(appear * 2)}>
                <Label x={px} y={LANES.y0 - 16} text={`schedule ${sIdx + 1}`} size={24} color={C.text} />
                {CARDS.map((c, i) => {
                  const y = LANES.y0 + i * LANES.pitch;
                  const fill = clamp(n(scene.race) * SPEED[sIdx][i]);
                  const win = i === 2 && n(scene.race) >= 1;
                  return (
                    <g key={c}>
                      {sIdx === 0 && n(scene.lanes) >= 1 && <Chip x={px} y={y - 3} text={c} />}
                      <rect x={px + 48} y={y} width={360} height={LANES.h} rx={LANES.h / 2} fill="#141b2c" stroke="#2c3650" strokeWidth={1.5} />
                      <rect x={px + 48} y={y} width={360 * fill} height={LANES.h} rx={LANES.h / 2} fill={win ? C.green : '#5d78aa'} />

                    </g>
                  );
                })}
                <line x1={px + 408} y1={LANES.y0 - 8} x2={px + 408} y2={LANES.y0 + 4 * LANES.pitch - 6} stroke="#e6edf6" strokeWidth={2} strokeDasharray="4 4" opacity={0.6} />
              </g>
            );
          })}
          <Label x={1130} y={LANES.y0 - 16} text="an example" size={22} color={C.muted} anchor="end" weight={600} opacity={n(scene.lanes)} />
          {n(scene.kept) > 0 && (
            <g opacity={n(scene.kept)}>
              <Chip x={150} y={472} text="C" color={C.green} />
              <Chip x={190} y={472} text="C" color={C.green} />
              <Label x={236} y={496} text="C wins both: item kept" size={28} color={C.green} />
            </g>
          )}
          {n(scene.dropped) > 0 && (
            <g opacity={n(scene.dropped)}>
              <Chip x={700} y={472} text="B" color="#5d6678" />
              <Chip x={740} y={472} text="D" color="#5d6678" />
              <Label x={786} y={496} text="B, then D: item dropped" size={28} color={C.bad} />
            </g>
          )}
        </g>
      )}

      {/* line 8: three nested marks */}
      <Label x={pinX} y={92} text="decision" size={32} color={C.t1} anchor="middle" opacity={n(scene.mPin)} />
      {n(scene.mBr) > 0 && (
        <g opacity={n(scene.mBr)}>
          <path d={`M${brX0},${TAPE.y + TAPE.h + 22} v14 H${lerp((brX0 + brX1) / 2, brX1, n(scene.mBr))} v-14`} fill="none" stroke={C.t2} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M${brX1},${TAPE.y + TAPE.h + 22} v14 H${lerp((brX0 + brX1) / 2, brX0, n(scene.mBr))}`} fill="none" stroke={C.t2} strokeWidth={5} strokeLinejoin="round" />
          <Label x={(brX0 + brX1) / 2} y={TAPE.y + TAPE.h + 72} text="slice" size={32} color={C.t2} anchor="middle" />
        </g>
      )}
      {n(scene.mAll) > 0 && (
        <g>
          <path d={`M${TAPE.x0},${TAPE.y + TAPE.h + 96} v16 H${TAPE.x1} v-16`} fill="none" stroke={C.t3} strokeWidth={5} strokeLinejoin="round" pathLength={100} strokeDasharray={`${n(scene.mAll) * 100} 100`} />
          <Label x={(TAPE.x0 + TAPE.x1) / 2} y={TAPE.y + TAPE.h + 150} text="full task" size={32} color={C.t3} anchor="middle" opacity={n(scene.mAll)} />
        </g>
      )}
      {n(scene.arrow) > 0 && (
        <g>
          <defs>
            <linearGradient id={`${ID}-cost`} x1="0" x2="1">
              <stop offset="0" stopColor={C.t1} />
              <stop offset="0.5" stopColor={C.t2} />
              <stop offset="1" stopColor={C.t3} />
            </linearGradient>
          </defs>
          <rect x={300} y={444} width={500 * n(scene.arrow)} height={10} rx={5} fill={`url(#${ID}-cost)`} />
          {n(scene.arrow) > 0.95 && <path d="M800,434 l26,15 l-26,15 z" fill={C.t3} />}
          <Label x={284} y={460} text="cheap" size={32} color={C.t1} anchor="end" opacity={clamp(n(scene.arrow) * 3)} />
          <Label x={840} y={460} text="costly" size={32} color={C.t3} opacity={span(n(scene.arrow), 0.7, 1)} />
        </g>
      )}
      {n(scene.neq) > 0 && (
        <g transform={`translate(1060 449) scale(${n(scene.neq)})`}>
          <rect x={-118} y={-30} width={236} height={60} rx={30} fill="#141a2b" stroke={C.text} strokeWidth={2} />
          <text x={-84} y={12} textAnchor="middle" fontSize={36} fontWeight={900} fill={C.text} fontFamily={FONT}>
            ≠
          </text>
          <text x={14} y={10} textAnchor="middle" fontSize={26} fontWeight={800} fill={C.text} fontFamily={FONT}>
            not identical
          </text>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
