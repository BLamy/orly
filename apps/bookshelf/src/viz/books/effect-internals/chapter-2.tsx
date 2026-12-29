// Effect Internals, chapter 2: the fiber machine runs the four-card program twice. Wrappers peel off into stack
// frames, values pop success frames, a failure skips them to the catch, and the exit goes to its observers.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Card,
  Column,
  Cross,
  Cues,
  DIM,
  ExitToken,
  FrameTab,
  INK,
  LEVELS,
  LEAF_H,
  LEAF_W,
  MachinePanel,
  Nest,
  Slot,
  T,
  Tick,
  Wheel,
  bright,
  clamp,
  lerp,
  levelCenter,
  levelRect,
  mix,
  qbez,
  smooth,
  wave,
} from './cast';
import type { Tone } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'effect-internals-2';

const P = { x: 60, y: 110, w: 830, h: 450 };
const SLOT = { x: 94, y: 180, w: 500, h: 350 };
const COL = { x: 640, y: 180, w: 220, h: 350 };
const FW = 196;
const FH = 62;
const FX = COL.x + COL.w / 2;
const frameY = (i: number) => COL.y + COL.h - 18 - FH / 2 - i * 76;
const SC = { x: SLOT.x + SLOT.w / 2, y: SLOT.y + SLOT.h / 2 + 12 };
const CARD_S = 1.12;
const FEED = { x: SC.x, y: SLOT.y + 50, w: 440 };
const TRAY = { x: 1010, y: 330 };
const OBS: [number, number][] = [
  [1180, 220],
  [1180, 440],
];
const GHOST: [number, number][] = [
  [1080, 300],
  [1080, 400],
];

/** the card in the slot, step by step */
const STATES: { tone: Tone; op: string; arg: string }[] = [
  { tone: 'green', op: 'op: "Success"', arg: 'value: 2' },
  { tone: 'amber', op: 'op: "Sync"', arg: 'thunk: () => 2 × 21' },
  { tone: 'amber', op: 'op: "Sync"', arg: '2 × 21 = 42' },
  { tone: 'green', op: 'op: "Success"', arg: 'value: 42' },
  { tone: 'amber', op: 'op: "Sync"', arg: '"answer: " + 42' },
  { tone: 'green', op: 'op: "Success"', arg: 'value: "answer: 42"' },
  { tone: 'gray', op: 'load', arg: 'fail("offline")' },
  { tone: 'red', op: 'op: "Failure"', arg: 'cause: "offline"' },
  { tone: 'amber', op: 'op: "Sync"', arg: 'recover: () => "cached"' },
  { tone: 'green', op: 'op: "Success"', arg: 'value: "cached"' },
];

/** frames in the column, bottom to top: catch, format, ×21 (levels 3, 2, 1) */
const FRAMES = [LEVELS[3], LEVELS[2], LEVELS[1]];

/** Where the nest sits when `top` is its outermost level: leaf anchor and scale, fitted into the slot. */
function nestFit(top: number): { x: number; y: number; s: number } {
  if (top <= 0) return { x: SC.x, y: SC.y, s: CARD_S };
  const r = levelRect(top);
  const s = Math.min((SLOT.w - 44) / r.w, (SLOT.h - 40) / r.h, 1);
  const [cx, cy] = levelCenter(top);
  return { x: SC.x - cx * s, y: SLOT.y + SLOT.h / 2 + 6 - cy * s, s };
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const after = (l: number, w: string) => voice.after(l, w);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);
  // the wheel turns steadily, then slows to a stop when the stack runs dry
  const stopAt = on(10, 'loop');
  c.to('spin', stopAt * 0.22, 0, stopAt, ease.linear);
  c.to('spin', stopAt * 0.22 + 0.35, stopAt, after(10, 'stops') - stopAt + 0.2, ease.enter);
  c.in('machine', 0, 0.6);
  c.set('nest', 1, 0);
  c.set('nestO', 1, 0);

  // ── line 0: one loop
  c.in('wheelDraw', on(0, 'single') - 0.1, 1.0, ease.draw);
  c.in('wCurrent', on(0, 'current'), 0.5);
  c.in('slotLit', on(0, 'current'), 0.5);
  c.out('slotLit', after(0, 'instruction') + 0.3, 0.6);
  c.in('wEval', on(0, 'evaluate'), 0.5);
  c.in('evalFlash', on(0, 'evaluate'), 0.3);
  c.out('evalFlash', on(0, 'evaluate') + 0.5, 0.6);
  c.in('wNext', on(0, 'next'), 0.5);
  c.in('nextFlash', on(0, 'becomes'), 0.3);
  c.out('nextFlash', on(0, 'becomes') + 0.6, 0.8);
  c.in('wAll', on(0, 'whole'), 0.5);
  for (const k of ['wCurrent', 'wEval', 'wNext', 'wAll']) c.out(k, on(1, 'flat') - 0.2, 0.5);

  // ── line 1: wrappers peel off into frames
  c.in('legend', on(1, 'Wrappers'), 0.6);
  c.in('outerFlash', on(1, 'first'), 0.3);
  c.out('outerFlash', on(1, 'first') + 0.5, 0.6);
  c.to('peel', 1, on(1, 'pushing'), 1.1, ease.move);
  c.to('peel', 2, on(1, 'promise'), 1.0, ease.move);
  c.to('peel', 3, on(1, 'handing'), 1.0, ease.move);
  c.in('count', on(1, 'Three wrappers'), 0.3);
  c.out('count', on(1, 'Three wrappers') + 0.4, 1.2);
  c.in('notes', on(1, 'frames') - 0.1, 0.6);

  // ── line 2: a leaf asks one question
  c.in('leafLit', on(2, 'leaf'), 0.5);
  c.out('leafLit', on(2, 'leaf') + 1.6, 0.6);
  c.in('ring', on(2, 'asks'), 1.1, ease.move);
  c.in('askSuccess', on(2, 'who'), 0.5);
  c.in('okGlow', on(2, 'who'), 0.5);
  c.out('askSuccess', on(3, 'answers') + 0.8, 0.5);
  c.out('ring', on(3, 'answers') + 0.2, 0.4);

  // ── line 3: the top frame answers
  c.in('f2Answer', on(3, 'top'), 0.5);
  c.out('okGlow', on(3, 'pops') - 0.2, 0.5);
  c.in('f2Pop', on(3, 'pops') - 0.1, 0.9, ease.move);
  c.in('feed2', on(3, 'feeds'), 0.8, ease.move);
  c.in('n2', on(3, 'feeds') + 0.4, 0.5);
  c.in('f2Dissolve', on(3, 'brand') - 0.2, 0.8, ease.move);
  c.to('st', 1, on(3, 'brand'), 0.7, ease.move);
  c.in('newInstr', on(3, 'brand'), 0.5);
  c.out('n2', on(3, 'brand') - 0.35, 0.3);
  c.out('newInstr', voice.end(3) + 1.2, 0.5);

  // ── line 4: sync runs; the rhythm repeats
  c.to('st', 2, on(4, 'two') - 0.1, 0.6, ease.move);
  c.to('st', 3, on(4, 'forty'), 0.6, ease.move);
  c.in('example', on(4, 'Sync'), 0.6);
  c.in('f1Pop', on(4, 'Pop'), 0.9, ease.move);
  c.in('feed1', on(4, 'feed'), 0.8, ease.move);
  c.in('f1Dissolve', on(4, 'continue') - 0.6, 0.7, ease.move);
  c.to('st', 4, on(4, 'continue') - 0.5, 0.6, ease.move);
  c.to('st', 5, on(4, 'rhythm'), 0.6, ease.move);
  c.in('catchDim', on(4, 'rhythm'), 0.6);
  c.in('beat', on(4, 'rhythm'), 0.35);
  c.out('beat', on(4, 'rhythm') + 0.5, 0.7);

  // ── line 5: the native stack barely grows
  const l5 = voice.at(5);
  c.out('legend', l5, 0.5);
  c.out('notes', l5, 0.5);
  c.in('tower', on(5, 'barely') - 0.1, 0.6);
  c.in('churn', on(5, 'barely') - 0.1, 0.6);
  c.in('max32', on(5, 'at most'), 0.6);
  c.in('heap', on(5, 'plain'), 0.6);
  c.in('bar', on(5, 'hundred'), 0.4);
  c.in('barFill', on(5, 'hundred'), after(5, 'steps#2') - on(5, 'hundred'), ease.linear);
  c.in('barOk', on(5, "can't"), 0.6, ease.pop);

  // ── line 6: the same program on a bad day
  const l6 = voice.at(6);
  for (const k of ['tower', 'churn', 'max32', 'heap', 'bar', 'barOk', 'example']) c.out(k, l6, 0.5);
  c.out('runO', l6, 0.3);
  c.set('runO', 1, 0);
  c.set('runO', 1, l6 + 0.3);
  c.set('peel', 0, l6 + 0.3);
  c.set('st', 6, l6 + 0.3);
  c.set('run2', 1, l6 + 0.3);
  c.out('nestO', l6, 0.3);
  c.in('nestO', l6 + 0.3, 0.3);
  c.in('badDay', on(6, 'same'), 0.6);
  c.to('peel', 1, on(6, 'same'), 0.42, ease.move);
  c.to('peel', 2, on(6, 'same') + 0.46, 0.42, ease.move);
  c.to('peel', 3, on(6, 'same') + 0.92, 0.42, ease.move);
  c.to('vignette', 0.7, on(6, 'bad'), 1.0);
  c.to('st', 7, on(6, 'fails'), 0.6, ease.move);
  c.in('causeLit', on(6, 'failure'), 0.5);
  c.in('causeGloss', on(6, 'cause'), 0.6);
  c.in('example2', on(6, 'load'), 0.6);

  // ── line 7: the failure walk
  const l7 = voice.at(7);
  c.out('badDay', on(7, 'who') - 0.1, 0.4);
  c.out('causeGloss', l7 + 0.8, 0.5);
  c.in('legend', l7, 0.6);
  c.to('ring2', 1, on(7, 'walks'), 1.0, ease.move);
  c.in('askFail', on(7, 'who'), 0.5);
  c.in('errGlow', on(7, 'who'), 0.5);
  c.in('succOnly', on(7, 'These'), 0.5);
  c.in('gone2', on(7, 'are'), 0.8, ease.move);
  c.to('ring2', 2, on(7, 'are') + 0.2, 0.6, ease.move);
  c.in('gone1', on(7, 'discarded') + 0.1, 0.8, ease.move);
  c.to('ring2', 3, on(7, 'discarded') + 0.3, 0.6, ease.move);
  c.out('succOnly', on(7, 'are') - 0.1, 0.3);
  c.in('neverRun', on(7, 'Popped'), 0.5);
  c.out('askFail', voice.end(7) + 1.0, 0.5);

  // ── line 8: the error channel
  const l8 = voice.at(8);
  c.out('legend', l8, 0.5);
  c.out('neverRun', l8 + 0.8, 0.5);
  c.in('channel', on(8, 'error'), 0.6);
  c.in('brace', on(8, 'skipping') - 0.1, 0.8, ease.draw);
  c.in('noThrow', on(8, 'thrown') - 0.2, 0.5);
  c.in('noUnwind', on(8, 'unwinds') - 0.2, 0.5);
  c.in('short', on(8, 'short'), 0.6);

  // ── line 9: recovery
  const l9 = voice.at(9);
  for (const k of ['channel', 'brace', 'noThrow', 'noUnwind', 'short', 'ghosts', 'ring2o']) c.out(k, l9, 0.5);
  c.set('ghosts', 1, 0);
  c.set('ring2o', 1, 0);
  c.out('errGlow', l9, 0.3);
  c.in('catchErr', on(9, 'catch'), 0.5);
  c.in('causeIn', on(9, 'cause'), 0.9, ease.move);
  c.in('catchOpen', on(9, 'recovery'), 1.0, ease.move);
  c.to('st', 8, on(9, 'recovery') + 0.3, 0.01);
  c.to('st', 9, on(9, 'just'), 0.7, ease.move);

  // ── line 10: the stack runs dry
  c.in('dry', on(10, 'stack'), 0.5);
  c.in('toTray', on(10, 'stores'), 1.0, ease.move);
  c.in('exitGloss', on(10, 'exit'), 0.6);
  c.out('example2', on(10, 'exit'), 0.6);
  c.in('observers', on(10, 'hands') - 0.1, 0.5);
  c.in('copies', on(10, 'every'), 1.1, ease.move);
  c.in('obsLbl', on(10, 'observer'), 0.6);
  c.in('allGreen', on(10, 'That is'), 1.0);

  return { tl, c };
}
const scene = buildScene();

function SlotCard({ st, o = 1, s = CARD_S, x = SC.x, y = SC.y, opLit = 0, argLit = 0, glow = 0 }: { st: number; o?: number; s?: number; x?: number; y?: number; opLit?: number; argLit?: number; glow?: number }) {
  const k = Math.floor(st + 1e-6);
  const u = st - k;
  const a = STATES[Math.min(k, STATES.length - 1)];
  const b = STATES[Math.min(k + 1, STATES.length - 1)];
  const card = (z: { tone: Tone; op: string; arg: string }, oo: number) => (
    <Card id={ID} x={x} y={y} w={LEAF_W} h={LEAF_H} s={s} tone={z.tone} op={z.op} arg={z.arg} o={o * oo} opLit={opLit} argLit={argLit} glow={glow} />
  );
  return (
    <g>
      {u < 0.999 && card(a, 1 - smooth(u))}
      {u > 0.001 && card(b, smooth(u))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const peel = v('peel');
  const run2 = v('run2') > 0.5;
  const st = v('st');

  // nest pose between integer peels
  const pk = Math.min(3, Math.floor(peel + 1e-6));
  const pu = peel - pk;
  const fromFit = nestFit(3 - pk);
  const toFit = nestFit(Math.max(0, 3 - pk - 1));
  const fu = smooth(clamp((pu - 0.25) / 0.75));
  const fit = pk >= 3 ? nestFit(0) : { x: lerp(fromFit.x, toFit.x, fu), y: lerp(fromFit.y, toFit.y, fu), s: lerp(fromFit.s, toFit.s, fu) };
  const nestTop = pu > 0.001 ? 2 - pk : 3 - pk;
  const nestShown = peel < 2.999;

  // which frames are in the column (pushed by the peels)
  const pushed = (i: number) => (peel >= i + 1 ? 1 : 0);

  // good-day pops
  const f2Pop = v('f2Pop');
  const f1Pop = v('f1Pop');
  const f2Dis = v('f2Dissolve');
  const f1Dis = v('f1Dissolve');
  const runO = v('runO');
  const nestO = v('nestO');

  // bad-day discards
  const gone2 = v('gone2');
  const gone1 = v('gone1');
  const ghosts = v('ghosts');

  const spin = v('spin');
  const glowAll = v('allGreen');
  const vign = v('vignette') * (1 - v('catchOpen'));

  const leafStateTone = STATES[Math.min(Math.round(st), STATES.length - 1)];

  // ring that asks the stack (line 2) and walks it (line 7)
  const ringPos = (): [number, number] | null => {
    if (!run2) {
      const r = v('ring');
      if (r <= 0) return null;
      return qbez([SC.x + 200, SC.y], [640, 200], [FX - FW / 2 - 14, frameY(2)], r);
    }
    const r2 = v('ring2');
    if (r2 <= 0) return null;
    if (r2 <= 1) return qbez([SC.x + 200, SC.y], [640, 200], [FX - FW / 2 - 14, frameY(2)], r2);
    const seg = Math.min(2, Math.floor(r2 - 1));
    const u = smooth(r2 - 1 - seg);
    return [FX - FW / 2 - 14, lerp(frameY(2 - seg), frameY(1 - seg), u)];
  };
  const rp = ringPos();
  const ringO = run2 ? v('ring2o') : clamp(v('ring') * 4);

  // the exit token
  const toTray = v('toTray');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      {vign > 0 && <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} opacity={vign} />}

      {/* the machine */}
      <MachinePanel id={ID} x={P.x} y={P.y} w={P.w} h={P.h} o={v('machine')} glow={glowAll} tint="#74e8b4">
        <T x={P.x + 34} y={P.y + 48} size={32} weight={800} anchor="start">
          fiber
        </T>
      </MachinePanel>
      <Slot x={SLOT.x} y={SLOT.y} w={SLOT.w} h={SLOT.h} solid={1} glow={v('slotLit') + v('nextFlash')} color={mix('#8da2be', bright(leafStateTone.tone), 0.4)} />
      <g>
        <rect x={SLOT.x + 300} y={SLOT.y - 16} width={150} height={32} rx={16} fill="#141b28" stroke="#8da2be" strokeWidth={1.5} />
        <T x={SLOT.x + 375} y={SLOT.y + 8} size={22} weight={700} color={DIM}>
          current
        </T>
      </g>
      <Column id={ID} x={COL.x} y={COL.y} w={COL.w} h={COL.h} glow={v('dry') * (1 - smooth((t - voice.on(10, 'stack') - 1.2) / 1))} />
      <g>
        <rect x={FX - 60} y={COL.y - 16} width={120} height={32} rx={16} fill="#141b28" stroke="#8da2be" strokeWidth={1.5} />
        <T x={FX} y={COL.y + 8} size={22} weight={700} color={DIM}>
          stack
        </T>
      </g>
      <Wheel
        x={SLOT.x - 12}
        y={SLOT.y - 12}
        w={SLOT.w + 24}
        h={SLOT.h + 24}
        r={34}
        phase={spin}
        draw={v('wheelDraw')}
        color={mix(mix('#c4cedc', '#ff8086', vign), '#74e8b4', glowAll)}
      />
      <T x={FX} y={COL.y + COL.h / 2 + 10} size={28} weight={700} color={DIM} o={v('dry')}>
        stack empty
      </T>

      {/* frames in the column */}
      {FRAMES.map((lv, i) => {
        if (!pushed(i)) return null;
        let x = FX;
        let y = frameY(i);
        let w = FW;
        let h = FH;
        let o = runO;
        let lit = run2 ? 0 : v('count');
        let okLit = v('okGlow') * (lv.okDot ? 1 : 0);
        let errLit = v('errGlow') * (lv.errDot ? 1 : 0);
        let name = lv.name;
        let dim = 0;
        if (!run2) {
          if (i === 2) {
            lit = v('f2Answer');
            const u = f2Pop;
            x = lerp(FX, FEED.x, u);
            y = lerp(frameY(2), FEED.y, u);
            w = lerp(FW, FEED.w, u);
            if (u > 0.5) name = 'n => sync(() => n × 21)';
            o *= 1 - f2Dis;
            y += f2Dis * 120;
          }
          if (i === 1) {
            const u = f1Pop;
            x = lerp(FX, FEED.x, u);
            y = lerp(frameY(1), FEED.y, u);
            w = lerp(FW, FEED.w, u);
            if (u > 0.5) name = 'n => sync(() => "answer: " + n)';
            o *= 1 - f1Dis;
            y += f1Dis * 120;
          }
          if (i === 0) dim = v('catchDim');
        } else {
          if (i === 2) {
            x = lerp(FX, GHOST[0][0], gone2);
            y = lerp(frameY(2), GHOST[0][1], gone2);
          }
          if (i === 1) {
            x = lerp(FX, GHOST[1][0], gone1);
            y = lerp(frameY(1), GHOST[1][1], gone1);
          }
          if (i === 0) {
            errLit = Math.max(errLit, v('catchErr'));
            lit = v('catchErr') * 0.6;
            const u = v('catchOpen');
            x = lerp(FX, SC.x, u);
            y = lerp(frameY(0), SC.y, u);
            w = lerp(FW, LEAF_W * CARD_S, u);
            h = lerp(FH, LEAF_H * CARD_S, u);
            o *= 1 - smooth(clamp((u - 0.6) / 0.4));
          }
        }
        if (o <= 0.002) return null;
        const ghost = run2 && ((i === 2 && gone2 > 0.99) || (i === 1 && gone1 > 0.99));
        return (
          <g key={i}>
            <FrameTab
              x={x}
              y={y}
              w={w}
              h={h}
              tone={lv.tone}
              name={name}
              okDot={lv.okDot}
              errDot={lv.errDot}
              o={o * (ghost ? ghosts : 1)}
              lit={lit}
              okLit={okLit}
              errLit={errLit}
              dim={dim}
              ghost={ghost}
              size={w > 300 ? 24 : 26}
            />
            {ghost && <Cross x={x + w / 2 - 22} y={y} r={13} p={1} o={ghosts} w={6} />}
          </g>
        );
      })}

      {/* the wrapper that is peeling off, flying to its frame */}
      {pk < 3 && pu > 0.001 && nestO > 0 && (() => {
        const L = 3 - pk;
        const lv = LEVELS[L];
        const r = levelRect(L);
        const x0 = fromFit.x + (r.x + r.w / 2) * fromFit.s;
        const y0 = fromFit.y + (r.y + r.h / 2) * fromFit.s;
        const w0 = r.w * fromFit.s;
        const h0 = r.h * fromFit.s;
        const i = 3 - L;
        const u = smooth(pu);
        const x = lerp(x0, FX, u);
        const y = lerp(y0, frameY(i), u);
        const w = lerp(w0, FW, u);
        const h = lerp(h0, FH, u);
        return (
          <g opacity={nestO}>
            <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={lerp(22, 12, u)} fill={mix('#0b0f17', lv.tone === 'violet' ? '#33245a' : '#16324f', 0.6 + 0.4 * u)} stroke={bright(lv.tone)} strokeWidth={2.5} opacity={1} />
            <T x={x - w / 2 + 18} y={y + 9} size={26} weight={700} anchor="start" o={clamp(u * 2 - 1)}>
              {lv.name}
            </T>
            <T x={x - w / 2 + 20} y={y - h / 2 + 42} size={Math.max(26, 21.5 / fromFit.s) * fromFit.s} weight={750} anchor="start" color={bright(lv.tone)} o={clamp(1 - u * 2.5)}>
              {lv.tag}
            </T>
          </g>
        );
      })()}
      {/* the program nest, peeling */}
      {nestShown && nestO > 0 && (
        <Nest
          id={ID}
          ax={fit.x}
          ay={fit.y}
          s={fit.s}
          grow={[1, 1, 1]}
          top={nestTop}
          o={nestO * (pk >= 3 ? 0 : 1)}
          lit={[0, 0, 0, Math.max(v('evalFlash'), v('outerFlash'), v('slotLit') * 0.5)]}
          tagO={[1, 1, 1]}
          chipO={[0, 0, 0]}
          leaf={{
            tone: STATES[run2 ? 6 : 0].tone,
            op: STATES[run2 ? 6 : 0].op,
            arg: STATES[run2 ? 6 : 0].arg,
          }}
        />
      )}
      {/* the card in the slot, once the leaf is alone */}
      {peel >= 2.999 && runO > 0 && (() => {
        let o = runO * nestO;
        let x = SC.x;
        let y = SC.y;
        let sc = CARD_S;
        if (run2) {
          const ci = v('causeIn');
          if (ci > 0 && st < 7.5) {
            x = lerp(SC.x, FX, ci);
            y = lerp(SC.y, frameY(0), ci);
            sc = lerp(CARD_S, 0.25, ci);
            o *= 1 - smooth(clamp((ci - 0.7) / 0.3));
          }
          if (st >= 7.5) o *= smooth(clamp((v('catchOpen') - 0.6) / 0.4));
        }
        if (toTray > 0) {
          const [tx, ty] = qbez([SC.x, SC.y], [800, 120], [TRAY.x, TRAY.y], toTray);
          x = tx;
          y = ty;
          sc = lerp(CARD_S, 0.35, toTray);
          o *= 1 - smooth(clamp((toTray - 0.55) / 0.3));
        }
        return (
          <SlotCard
            st={st}
            o={o}
            s={sc}
            x={x}
            y={y}
            opLit={v('leafLit')}
            argLit={Math.max(v('leafLit'), v('causeLit') * (st > 6.5 && st < 7.5 ? 1 : 0), v('beat'))}
            glow={0.6 * v('beat') + 0.4 * v('leafLit')}
          />
        );
      })()}

      {/* line 0: the three words */}
      <g>
        <T x={430} y={74} size={36} weight={750} o={v('wCurrent')} color={mix(DIM, INK, v('wAll'))}>
          current
        </T>
        <T x={540} y={74} size={36} weight={750} o={v('wEval')} color={DIM}>
          →
        </T>
        <T x={655} y={74} size={36} weight={750} o={v('wEval')} color={mix(DIM, INK, v('wAll'))}>
          evaluate
        </T>
        <T x={772} y={74} size={36} weight={750} o={v('wNext')} color={DIM}>
          →
        </T>
        <T x={850} y={74} size={36} weight={750} o={v('wNext')} color={mix(DIM, INK, v('wAll'))}>
          next
        </T>
      </g>

      {/* legend and the stack's name */}
      <T x={920} y={168} size={28} weight={700} anchor="start" o={v('notes')}>
        stack = waiting notes
      </T>
      {v('legend') > 0 && (
        <g opacity={v('legend')}>
          <circle cx={934} cy={run2 ? 176 : 222} r={11} fill="#2f9e6e" stroke="#74e8b4" strokeWidth={2} />
          <T x={956} y={(run2 ? 176 : 222) + 9} size={26} anchor="start">
            waits for a success
          </T>
          <circle cx={934} cy={run2 ? 222 : 268} r={11} fill="#d6202b" stroke="#ff8086" strokeWidth={2} />
          <T x={956} y={(run2 ? 222 : 268) + 9} size={26} anchor="start">
            waits for a failure
          </T>
        </g>
      )}

      {/* the asking ring */}
      {rp && ringO > 0 && (
        <g opacity={ringO}>
          <circle cx={rp[0]} cy={rp[1]} r={22} fill="none" stroke={run2 ? '#ff8086' : '#74e8b4'} strokeWidth={5} />
          <circle cx={rp[0]} cy={rp[1]} r={34 + 6 * wave(t, 0.8)} fill="none" stroke={run2 ? '#ff8086' : '#74e8b4'} strokeWidth={2} opacity={0.5} />
        </g>
      )}
      <T x={640} y={76} size={38} weight={750} o={v('askSuccess')} color={bright('green')}>
        who is waiting for a success?
      </T>
      <T x={640} y={76} size={38} weight={750} o={v('askFail')} color={bright('red')}>
        who handles a failure?
      </T>

      {/* line 3 */}
      <Tick x={FX + FW / 2 + 26} y={frameY(2)} r={16} p={v('f2Answer')} o={1 - v('f2Pop')} />
      {v('feed2') > 0 && v('feed2') < 1 && (
        <T x={lerp(SC.x + 60, FEED.x + 60, v('feed2'))} y={lerp(SC.y + 20, FEED.y + 10, v('feed2'))} size={34} weight={800} color={bright('green')}>
          2
        </T>
      )}
      <T x={640} y={76} size={40} weight={800} color={bright('green')} o={v('n2')}>
        n = 2
      </T>
      <T x={640} y={76} size={36} weight={700} o={v('newInstr')}>
        returns a new instruction
      </T>
      {v('feed1') > 0 && v('feed1') < 1 && (
        <T x={lerp(SC.x + 70, FEED.x + 120, v('feed1'))} y={lerp(SC.y + 20, FEED.y + 10, v('feed1'))} size={34} weight={800} color={bright('green')}>
          42
        </T>
      )}
      <T x={SLOT.x + 24} y={SLOT.y + SLOT.h - 22} size={22} anchor="start" color={DIM} o={Math.max(v('example'), v('example2')) * runO}>
        an example
      </T>

      {/* line 5: native call stack and the 100_000 test */}
      {v('tower') > 0 && (() => {
        const base = 520;
        const per = 8;
        const top32 = base - 32 * per;
        const churn = v('churn');
        const calls = 2 + Math.round(1.2 + 1.2 * Math.sin(t * 2.3)) * churn;
        return (
          <g opacity={v('tower')}>
            <T x={1110} y={top32 - 52} size={26} weight={700}>
              native call stack
            </T>
            <line x1={1030} x2={1190} y1={top32} y2={top32} stroke="#ff8086" strokeWidth={2} strokeDasharray="8 6" opacity={v('max32')} />
            <T x={1110} y={top32 - 12} size={24} color="#ff8086" o={v('max32')}>
              at most 32 steps
            </T>
            <rect x={1060} y={top32} width={100} height={base - top32} rx={8} fill="none" stroke="#5b6b85" strokeDasharray="4 6" opacity={v('max32')} />
            {Array.from({ length: calls }, (_, k) => (
              <rect key={k} x={1064} y={base - (k + 1) * per + 1} width={92} height={per - 2} rx={2} fill="#c4cedc" opacity={0.85} />
            ))}
          </g>
        );
      })()}
      {v('churn') > 0 && (() => {
        // the fiber's column fills and clears, over and over
        const ph = (t * 0.9) % 1;
        const n = Math.round(ph * 4);
        return (
          <g opacity={v('churn')}>
            {Array.from({ length: n }, (_, k) => (
              <rect key={k} x={FX - FW / 2} y={frameY(1) + 10 - k * 52} width={FW} height={38} rx={10} fill="#16324f" stroke="#95c6f6" strokeWidth={1.5} opacity={0.9} />
            ))}
          </g>
        );
      })()}
      {v('heap') > 0 && (
        <g opacity={v('heap')}>
          <path d={`M${COL.x + COL.w + 12},${COL.y + 10} h12 V${COL.y + COL.h - 10} h-12`} fill="none" stroke={INK} strokeWidth={2.5} />
          <T x={COL.x + COL.w + 36} y={COL.y + COL.h / 2 - 8} size={26} weight={700} anchor="start">
            plain array
          </T>
          <T x={COL.x + COL.w + 36} y={COL.y + COL.h / 2 + 24} size={26} weight={700} anchor="start">
            on the heap
          </T>
        </g>
      )}
      {v('bar') > 0 && (() => {
        const x0 = 100;
        const x1 = 1180;
        const f = v('barFill');
        const n = Math.round(f * 100000);
        return (
          <g opacity={v('bar')}>
            <T x={x0} y={58} size={26} weight={700} anchor="start">
              repo test: nest(100_000)
            </T>
            <T x={x1} y={58} size={26} weight={700} anchor="end" mono color={bright('green')}>
              {n.toLocaleString('en-US')} steps
            </T>
            <rect x={x0} y={72} width={x1 - x0} height={18} rx={9} fill="#141b28" stroke="#5b6b85" />
            <rect x={x0} y={72} width={(x1 - x0) * f} height={18} rx={9} fill="#2f9e6e" />
          </g>
        );
      })()}
      <Tick x={1180 + 0} y={81} r={14} p={v('barOk')} o={v('bar')} />

      {/* line 6 */}
      <T x={640} y={76} size={38} weight={750} o={v('badDay')} color={bright('red')}>
        same program, bad day
      </T>
      <T x={920} y={300} size={28} weight={700} anchor="start" o={v('causeGloss')} color={bright('red')}>
        cause =
      </T>
      <T x={920} y={338} size={28} weight={700} anchor="start" o={v('causeGloss')}>
        the record of why
      </T>

      {/* line 7: success-only frames are discarded */}
      {v('succOnly') > 0 && (
        <g opacity={v('succOnly')}>
          {[2, 1].map((i) => {
            const y = i === 2 ? lerp(frameY(2), GHOST[0][1], gone2) : lerp(frameY(1), GHOST[1][1], gone1);
            const x = i === 2 ? lerp(FX, GHOST[0][0], gone2) : lerp(FX, GHOST[1][0], gone1);
            return (
              <g key={i}>
                <rect x={x - 80} y={y - 58} width={160} height={30} rx={15} fill="#232a36" />
                <T x={x} y={y - 36} size={22} weight={600} color={DIM}>
                  success only
                </T>
              </g>
            );
          })}
        </g>
      )}
      <T x={1080} y={478} size={28} weight={700} o={v('neverRun')}>
        popped, never run
      </T>

      {/* line 8: the error channel */}
      <T x={640} y={76} size={36} weight={750} o={v('channel')}>
        error channel = skipping success frames
      </T>
      {v('brace') > 0 && (
        <path
          d={`M${GHOST[0][0] - 118},${GHOST[0][1] - 30} h-14 V${GHOST[1][1] + 30} h14`}
          fill="none"
          stroke={INK}
          strokeWidth={2.5}
          strokeDasharray={300}
          strokeDashoffset={300 * (1 - v('brace'))}
        />
      )}
      <T x={1080} y={214} size={28} weight={700} o={v('short')}>
        short circuit = skip the rest
      </T>
      {(
        [
          ['throw', 'noThrow', 990],
          ['unwind', 'noUnwind', 1150],
        ] as const
      ).map(([word, k, x]) => {
        const o = v(k);
        if (o <= 0) return null;
        return (
          <g key={k} opacity={o}>
            <rect x={x - 70} y={470} width={140} height={44} rx={22} fill="#141b28" stroke="#5b6b85" />
            <T x={x} y={501} size={26} weight={700} color={DIM}>
              {word}
            </T>
            <line x1={x - 62} y1={506} x2={x + 62} y2={478} stroke="#ff4d57" strokeWidth={4} strokeLinecap="round" />
          </g>
        );
      })}

      {/* line 10: the exit and its observers */}
      {toTray > 0 && (
        <g>
          <circle cx={TRAY.x} cy={TRAY.y} r={78} fill="#090d15" stroke="#5b6b85" strokeWidth={2} strokeDasharray="6 6" />
          <ExitToken id={ID} x={TRAY.x} y={TRAY.y} r={66} kind="success" label="Success" sub={'"cached"'} o={smooth(clamp((toTray - 0.6) / 0.4))} s={lerp(0.6, 1, smooth(clamp((toTray - 0.6) / 0.4)))} />
        </g>
      )}
      <T x={400} y={76} size={34} weight={750} o={v('exitGloss')} color={bright('green')}>
        exit = the final result
      </T>
      {v('observers') > 0 &&
        OBS.map(([ox, oy], i) => {
          const u = smooth(clamp(v('copies') * 1.3 - i * 0.3));
          const [cx, cy] = [lerp(TRAY.x, ox, u), lerp(TRAY.y, oy, u)];
          return (
            <g key={i} opacity={v('observers')}>
              <line x1={TRAY.x + 60} y1={TRAY.y + (oy - TRAY.y) * 0.3} x2={ox - 40} y2={oy} stroke="#74e8b4" strokeWidth={2} strokeOpacity={0.6} />
              <circle cx={ox} cy={oy} r={40} fill="#141b28" stroke="#c4cedc" strokeWidth={2.5} />
              <circle cx={ox} cy={oy - 10} r={10} fill="#c4cedc" />
              <path d={`M${ox - 18},${oy + 22} Q${ox},${oy - 4} ${ox + 18},${oy + 22} Z`} fill="#c4cedc" />
              {u > 0.02 && <ExitToken id={ID} x={cx} y={cy} r={26} kind="success" o={u < 0.98 ? 1 : 0.95} s={1} />}
            </g>
          );
        })}
      <T x={960} y={76} size={34} weight={750} o={v('obsLbl')}>
        observers = anyone waiting
      </T>
    </g>
  );
}
export const vizScene = () => scene;
