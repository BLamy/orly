// A Week With Replay QA, chapter 3: Tuesday's tape with its red break above, a new tape filmed today
// beneath it on the same four steps, and a status chip that only turns green once the new tape passes.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Agent,
  CheckMark,
  CheckoutScreen,
  Clock,
  DIM,
  EDGE,
  FieldDefs,
  Hand,
  INK,
  MINT,
  RED,
  SHEET,
  SHEET_TOP,
  Tape,
  Txt,
  UI,
  clamp,
  lerp,
  smooth,
  tapeFrameX,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'replay-qa-week-3';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const TUE = { x: 250, y: 120, w: 620, h: 96, n: 10 };
const NOW = { x: 250, y: 388, w: 620, h: 96, n: 10 };
const TICKS = [0, 3, 6, 9];
const BREAK = 9;
const fx = (f: number) => tapeFrameX(TUE.x, TUE.w, TUE.n, f);
const TAPE_END = TUE.x + TUE.w - 4;
const CARD = { x: 905, y: 166, w: 325, h: 276 };
const CHIP = { x: CARD.x + CARD.w / 2, y: CARD.y + 112 };
const GAP_Y = 300; // the band between the two tapes (y 230..345)
/** where a screen pops out to */
const POP = { x: 60, y: 48, s: 0.95 };
const POP_LOW = { x: 60, y: 200, s: 0.95 };

type Status = { text: string; color: string; filled: boolean };
const STATUS: Status[] = [
  { text: 'open', color: RED, filled: false },
  { text: 'fixed', color: INK, filled: false },
  { text: 'fixed: rerun passed', color: MINT, filled: true },
  { text: 'open', color: RED, filled: true },
];

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: Tuesday's tape; the fix; about twenty minutes
  const tue = tl.channel('tue', 0);
  const code = tl.channel('code', 0);
  const clock = tl.channel('clock', 0);
  const hour = tl.channel('hour', 9);
  const mins = tl.channel('mins', 0);
  tl.tween(tue, 1, { at: 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(code, 1, { at: voice.on(0, 'Wednesday'), dur: 0.5, ease: ease.pop });
  tl.tween(clock, 1, { at: voice.on(0, 'fix') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hour, 9 + 20 / 60, { at: voice.on(0, 'Took'), dur: 1.0, ease: ease.move });
  tl.tween(mins, 1, { at: voice.on(0, 'about'), dur: 0.5, ease: ease.enter });

  // line 1: you mark it fixed; it goes and checks
  const card = tl.channel('card', 0);
  const status = tl.channel('status', 0);
  const pop = tl.channel('pop', 1);
  const hand = tl.channel('hand', 0);
  const youSet = tl.channel('youSet', 0);
  const lens = tl.channel('lens', 0);
  const loop = tl.channel('loop', 0);
  const flip = (to: number, at: number) => {
    tl.set(status, to, at);
    tl.set(pop, 0, at);
    tl.tween(pop, 1, { at, dur: 0.5, ease: ease.pop });
  };
  tl.tween(card, 1, { at: voice.on(0, 'checkout'), dur: 0.7, ease: ease.enter });
  tl.tween(hand, 1, { at: voice.on(1, 'and') , dur: 0.6, ease: ease.move });
  flip(1, voice.on(1, 'bug'));
  tl.tween(youSet, 1, { at: voice.on(1, 'bug'), dur: 0.5, ease: ease.enter });
  tl.tween(hand, 2, { at: voice.after(1, 'done'), dur: 0.6, ease: ease.linear });
  tl.tween(lens, 1, { at: voice.on(1, 'This'), dur: 0.6, ease: ease.move });
  tl.tween(loop, 1, { at: voice.on(1, 'goes'), dur: 1.0, ease: ease.draw });
  tl.tween(clock, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(mins, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(code, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(lens, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(youSet, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });

  // line 2: the agent walks the same path; the new tape is filmed behind it
  const agentA = tl.channel('agentA', 0);
  const ax = tl.channel('ax', NOW.x - 40);
  const reveal = tl.channel('reveal', 0);
  const rec = tl.channel('rec', 0);
  const tagClicks = tl.channel('tagClicks', 0);
  const tagCart = tl.channel('tagCart', 0);
  const tagPay = tl.channel('tagPay', 0);
  tl.tween(agentA, 1, { at: voice.on(2, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(ax, fx(1), { at: voice.on(2, 'agent'), dur: 0.9, ease: ease.move });
  tl.tween(loop, 0, { at: voice.on(2, 'opens'), dur: 0.5, ease: ease.linear });
  const walkAt = voice.on(2, 'walks');
  const walkDur = voice.after(2, 'broke') - walkAt;
  tl.tween(rec, 1, { at: walkAt - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(ax, fx(BREAK), { at: walkAt, dur: walkDur, ease: ease.linear });
  tl.tween(reveal, (fx(BREAK) + 34 - NOW.x) / NOW.w, { at: walkAt - 0.2, dur: walkDur + 0.2, ease: ease.linear });
  tl.tween(tagClicks, 1, { at: voice.on(2, 'Same'), dur: 0.45, ease: ease.pop });
  tl.tween(tagCart, 1, { at: voice.on(2, 'cart'), dur: 0.45, ease: ease.pop });
  tl.tween(tagPay, 1, { at: voice.on(2, 'pay'), dur: 0.45, ease: ease.pop });
  for (const ch of [tagClicks, tagCart, tagPay]) tl.tween(ch, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.linear });

  // line 3: it films the whole walk; not Tuesday's tape; a brand new movie
  const flash = tl.channel('flash', 0);
  const tueDim = tl.channel('tueDim', 0);
  const nowLabel = tl.channel('nowLabel', 0);
  const fixedApp = tl.channel('fixedApp', 0);
  tl.tween(ax, TAPE_END, { at: voice.on(3, 'films'), dur: 1.3, ease: ease.linear });
  tl.tween(reveal, 1, { at: voice.on(3, 'films'), dur: 1.3, ease: ease.linear });
  tl.tween(flash, 1, { at: voice.on(3, 'whole'), dur: 1.0, ease: ease.linear });
  tl.tween(rec, 0, { at: voice.after(3, 'goes'), dur: 0.4, ease: ease.linear });
  tl.tween(tueDim, 1, { at: voice.on(3, 'Not'), dur: 0.6, ease: ease.move });
  tl.tween(nowLabel, 1, { at: voice.on(3, 'brand'), dur: 0.5, ease: ease.enter });
  tl.tween(fixedApp, 1, { at: voice.on(3, 'fixed'), dur: 0.5, ease: ease.enter });
  tl.tween(tueDim, 0, { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(fixedApp, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.linear });

  // line 4: it reruns the same steps; is it still broken?
  const again = tl.channel('again', 0);
  const qring = tl.channel('qring', 0);
  const rerun = voice.on(4, 'reruns');
  tl.tween(agentA, 0, { at: rerun - 0.45, dur: 0.25, ease: ease.linear });
  tl.set(ax, NOW.x - 30, rerun - 0.2);
  tl.tween(agentA, 1, { at: rerun - 0.15, dur: 0.25, ease: ease.linear });
  tl.tween(ax, TAPE_END, { at: rerun, dur: voice.on(4, 'see') - rerun, ease: ease.linear });
  tl.tween(again, 1, { at: rerun, dur: 0.5, ease: ease.enter });
  tl.tween(qring, 1, { at: voice.on(4, 'see'), dur: 0.8, ease: ease.enter });
  tl.tween(again, 0, { at: voice.end(4) + 0.2, dur: 0.4, ease: ease.linear });

  // line 5: Tuesday's moment: the page fell over
  const tring = tl.channel('tring', 0);
  const pop1 = tl.channel('pop1', 0);
  const tip = tl.channel('tip', 0);
  const err = tl.channel('err', 0);
  const fell = tl.channel('fell', 0);
  tl.tween(qring, 0, { at: voice.at(5), dur: 0.4, ease: ease.linear });
  tl.tween(tring, 1, { at: voice.on(5, 'here'), dur: 0.7, ease: ease.enter });
  tl.tween(cam, { x: 645, y: 340, k: 1.02 }, { at: voice.on(5, 'here'), dur: 1.4, ease: ease.move });
  tl.tween(pop1, 1, { at: voice.on(5, 'Tuesday'), dur: 0.9, ease: ease.move });
  tl.tween(tip, 1, { at: voice.on(5, 'fell'), dur: 0.5, ease: ease.move });
  tl.tween(err, 1, { at: voice.on(5, 'fell') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fell, 1, { at: voice.on(5, 'fell'), dur: 0.4, ease: ease.enter });
  const back1 = voice.end(5) + 0.35;
  tl.tween(pop1, 0, { at: back1, dur: 0.8, ease: ease.move });
  tl.tween(fell, 0, { at: back1, dur: 0.4, ease: ease.linear });
  tl.tween(tring, 0, { at: back1, dur: 0.6, ease: ease.linear });

  // line 6: today's moment just works; the chip turns green
  const nring = tl.channel('nring', 0);
  const ringMint = tl.channel('ringMint', 0);
  const pop2 = tl.channel('pop2', 0);
  const load = tl.channel('load', 0);
  const ok = tl.channel('ok', 0);
  const works = tl.channel('works', 0);
  tl.tween(cam, { x: 645, y: 352, k: 1.02 }, { at: voice.on(6, 'today'), dur: 1.3, ease: ease.move });
  tl.tween(nring, 1, { at: voice.on(6, 'today'), dur: 0.7, ease: ease.enter });
  tl.tween(pop2, 1, { at: voice.on(6, 'same'), dur: 0.9, ease: ease.move });
  tl.tween(ringMint, 1, { at: voice.on(6, 'just'), dur: 0.5, ease: ease.enter });
  tl.tween(load, 1, { at: voice.on(6, 'page'), dur: 1.1, ease: ease.move });
  tl.tween(ok, 1, { at: voice.on(6, 'order'), dur: 0.6, ease: ease.move });
  tl.tween(works, 1, { at: voice.on(6, 'order'), dur: 0.5, ease: ease.enter });
  tl.tween(pop2, 0, { at: voice.on(6, 'Only'), dur: 0.8, ease: ease.move });
  tl.tween(works, 0, { at: voice.on(6, 'Only'), dur: 0.4, ease: ease.linear });
  tl.tween(nring, 0, { at: voice.on(6, 'Only'), dur: 0.6, ease: ease.linear });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(6, 'Only') - 0.2, dur: 1.2, ease: ease.move });
  flip(2, voice.on(6, 'turn'));

  // line 7: 'it broke' → Tuesday's tape; 'it's fixed' → today's tape
  tl.tween(agentA, 0, { at: voice.at(7), dur: 0.6, ease: ease.linear });
  const broke = tl.channel('broke', 0);
  const fixed = tl.channel('fixed', 0);
  const price = tl.channel('price', 0);
  const check = tl.channel('check', 0);
  const stampP = tl.channel('stampP', 0);
  tl.tween(broke, 1, { at: voice.on(7, 'page') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fixed, 1, { at: voice.on(7, 'fixed') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(price, 1, { at: voice.on(7, 'expensive'), dur: 0.5, ease: ease.pop });
  tl.tween(check, 1, { at: voice.on(7, 'new'), dur: 0.9, ease: ease.draw });
  tl.tween(stampP, 1, { at: voice.on(7, 'check'), dur: 0.6, ease: ease.linear });
  for (const ch of [broke, fixed, price, check]) tl.tween(ch, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.linear });

  // line 8: if the fix didn't take: reopened, back on your list, a fresh movie of it breaking
  const what = tl.channel('what', 0);
  const redNow = tl.channel('redNow', 0);
  const reopened = tl.channel('reopened', 0);
  const listP = tl.channel('listP', 0);
  const listUp = tl.channel('listUp', 0);
  const freshL = tl.channel('freshL', 0);
  tl.tween(what, 1, { at: voice.on(8, 'if') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(redNow, 1, { at: voice.on(8, "didn't"), dur: 0.7, ease: ease.enter });
  flip(3, voice.on(8, 'Nothing'));
  tl.tween(reopened, 1, { at: voice.on(8, 'Nothing') + 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(listP, 1, { at: voice.on(8, 'bug'), dur: 0.5, ease: ease.enter });
  tl.tween(listUp, 1, { at: voice.on(8, 'comes'), dur: 0.9, ease: ease.move });
  tl.tween(freshL, 1, { at: voice.on(8, 'fresh'), dur: 0.5, ease: ease.enter });
  const undo = voice.at(9) - 0.05;
  for (const ch of [what, redNow, reopened, listP, listUp, freshL]) tl.tween(ch, 0, { at: undo, dur: 0.6, ease: ease.linear });

  // line 9: green is a fact, with a film behind it
  const both = tl.channel('both', 0);
  const factL = tl.channel('factL', 0);
  const pathL = tl.channel('pathL', 0);
  tl.tween(pathL, 1, { at: voice.on(9, 'path') - 0.1, dur: 0.5, ease: ease.enter });
  flip(2, voice.on(9, 'green'));
  tl.tween(both, 1, { at: voice.on(9, 'fact') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(factL, 1, { at: voice.on(9, 'film'), dur: 0.6, ease: ease.enter });

  return { tl, cam, life, tue, code, clock, hour, mins, card, status, pop, hand, youSet, lens, loop, agentA, ax, reveal, rec, tagClicks, tagCart, tagPay, flash, tueDim, nowLabel, fixedApp, again, qring, tring, pop1, tip, err, fell, nring, ringMint, pop2, load, ok, works, broke, fixed, price, check, stampP, what, redNow, reopened, listP, listUp, freshL, both, factL, pathL };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function StatusChip({ st, pop, glow }: { st: Status; pop: number; glow: number }) {
  const size = st.text.length > 8 ? 25 : 32;
  const w = st.text.length * size * 0.56 + size * 1.4;
  const h = size * 1.7;
  const k = 0.75 + 0.25 * pop;
  return (
    <g transform={`translate(${CHIP.x},${CHIP.y}) scale(${k})`}>
      {glow > 0.01 && <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={h} fill={st.color} opacity={0.22 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={st.filled ? st.color : '#0d1220'} stroke={st.color} strokeWidth={3} />
      <text y={size * 0.36} fontSize={size} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={st.filled ? '#0b1020' : st.color}>
        {st.text}
      </text>
    </g>
  );
}

function Arrow({ d, p, color = INK, head, opacity = 1 }: { d: string; p: number; color?: string; head?: [number, number, number]; opacity?: number }) {
  if (p <= 0.01 || opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 1`} />
      {head && p > 0.95 && (
        <path
          d={`M${head[0] - 11} ${head[1] - 14} L${head[0]} ${head[1]} L${head[0] + 11} ${head[1] - 14}`}
          transform={`rotate(${head[2]}, ${head[0]}, ${head[1]})`}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/** A name in two (or three) short lines, right-aligned beside a tape: one text element. */
function TwoLine({ x, y, a, b, c, color = INK, opacity }: { x: number; y: number; a: string; b: string; c?: string; color?: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <text x={x} y={y} fontSize={32} fontWeight={700} fontFamily={UI} textAnchor="end" fill={color} opacity={opacity} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 6, strokeLinejoin: 'round' }}>
      <tspan x={x}>{a}</tspan>
      <tspan x={x} dy={36}>
        {b}
      </tspan>
      {c && (
        <tspan x={x} dy={32} fontSize={22} fontWeight={500}>
          {c}
        </tspan>
      )}
    </text>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const ax = s.get(scene.ax);
  const reveal = s.get(scene.reveal);
  const revealX = NOW.x + NOW.w * reveal;
  const st = STATUS[Math.round(s.get(scene.status))];
  const card = s.get(scene.card);
  const both = s.get(scene.both);
  const tueDim = s.get(scene.tueDim);
  const pop1 = smooth(s.get(scene.pop1));
  const pop2 = smooth(s.get(scene.pop2));
  const redNow = s.get(scene.redNow);
  const flash = s.get(scene.flash);
  const handP = s.get(scene.hand);
  const blink = Math.floor(t * 2.5) % 2 ? 1 : 0.35;
  const nowTicksShown = TICKS.filter((f) => fx(f) < revealX + 4).length;
  const nowTicksLit = TICKS.filter((f) => fx(f) <= ax + 6).length;
  const ringColor = s.get(scene.ringMint) > 0.5 ? MINT : INK;

  return (
    <g>
      <FieldDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-sheet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SHEET_TOP} />
          <stop offset="1" stopColor={SHEET} />
        </linearGradient>
      </defs>
      <Camera {...s.get(scene.cam)}>
        {/* the two tapes and their names */}
        <TwoLine x={TUE.x - 26} y={TUE.y + 42} a="Tuesday's" b="tape" opacity={s.get(scene.tue) * (1 - 0.5 * tueDim) * (1 - Math.max(pop1, pop2))} />
        <Tape
          id={`${ID}-tue`}
          {...TUE}
          reveal={s.get(scene.tue)}
          ticks={TICKS}
          tickLit={4}
          redFrom={BREAK}
          redP={1}
          breakFrame={BREAK}
          breakP={clamp(s.get(scene.tue) * 1.5 - 0.5)}
          dim={tueDim}
          glow={both}
          ringFrame={BREAK}
          ringP={s.get(scene.tring)}
          ringColor={INK}
        />
        <TwoLine x={NOW.x - 26} y={NOW.y + 34} a="today's" b="tape" c="a new recording" color={MINT} opacity={s.get(scene.nowLabel) * (1 - Math.max(pop1, pop2))} />
        <Tape
          id={`${ID}-now`}
          {...NOW}
          reveal={reveal}
          ticks={TICKS}
          tickShow={nowTicksShown}
          tickLit={s.get(scene.agentA) > 0.5 || reveal >= 1 ? Math.max(nowTicksLit, reveal >= 1 ? 4 : 0) : 0}
          redFrom={BREAK}
          redP={redNow}
          breakFrame={BREAK}
          breakP={redNow}
          glow={Math.max(both, flash > 0 && flash < 1 ? Math.sin(flash * Math.PI) * 0.8 : 0, s.get(scene.nowLabel) * 0.25 * (1 - both))}
          ringFrame={BREAK}
          ringP={Math.max(s.get(scene.nring), s.get(scene.qring))}
          ringColor={s.get(scene.qring) > 0.01 ? INK : ringColor}
        />
        {s.get(scene.rec) > 0.01 && (
          <g opacity={s.get(scene.rec)}>
            <circle cx={NOW.x + 4} cy={NOW.y + NOW.h + 30} r={9} fill={RED} opacity={blink} />
            <Txt x={NOW.x + 22} y={NOW.y + NOW.h + 38} size={22} anchor="start" color={RED} weight={800}>
              REC
            </Txt>
          </g>
        )}
        {s.get(scene.qring) > 0.01 && (
          <Txt x={fx(BREAK) - 40} y={GAP_Y + 2} size={30} opacity={s.get(scene.qring)}>
            is it still broken?
          </Txt>
        )}
        <Txt x={NOW.x} y={GAP_Y - 20} size={28} color={DIM} anchor="start" opacity={s.get(scene.again)}>
          same steps again
        </Txt>
        <Txt x={NOW.x} y={GAP_Y - 20} size={28} color={MINT} anchor="start" opacity={s.get(scene.fixedApp)}>
          on your fixed app
        </Txt>

        {/* line 2's tags, one per word */}
        {[
          { f: TICKS[0], w: 'same clicks', a: s.get(scene.tagClicks) },
          { f: TICKS[1], w: 'same cart', a: s.get(scene.tagCart) },
          { f: TICKS[3], w: 'same pay button', a: s.get(scene.tagPay) },
        ].map((g) => (
          <Txt key={g.w} x={fx(g.f) + (g.f === 0 ? 30 : g.f === 9 ? -40 : 0)} y={GAP_Y + 28 - (1 - g.a) * 12} size={26} color={MINT} opacity={g.a}>
            {g.w}
          </Txt>
        ))}

        {/* line 0: the fix and its twenty minutes */}
        {s.get(scene.code) > 0.01 && (
          <g opacity={s.get(scene.code)} transform={`translate(${fx(BREAK) - 20},${GAP_Y - 12}) scale(${0.6 + 0.4 * s.get(scene.code)})`}>
            <rect x={-50} y={-26} width={100} height={52} rx={12} fill="#0d1220" stroke={INK} strokeWidth={2.5} />
            <text y={11} fontSize={30} fontWeight={800} fontFamily="ui-monospace, Menlo, monospace" textAnchor="middle" fill={INK}>
              {'</>'}
            </text>
          </g>
        )}
        <Clock x={TUE.x + 40} y={GAP_Y - 12} r={38} h={s.get(scene.hour)} opacity={s.get(scene.clock)} />
        <Txt x={TUE.x + 98} y={GAP_Y} size={32} anchor="start" opacity={s.get(scene.mins)}>
          the fix: about 20 minutes
        </Txt>
        <Txt x={TUE.x + 98} y={GAP_Y + 32} size={22} anchor="start" color={DIM} weight={500} opacity={s.get(scene.mins)}>
          an example
        </Txt>

        {/* the agent, walking today's tape */}
        <Agent id={ID} x={ax} y={NOW.y + NOW.h / 2} opacity={s.get(scene.agentA)} pulse={t * 0.8} label={1} />

        {/* the bug card */}
        {card > 0.01 && (
          <g opacity={card} transform={`translate(${(1 - card) * 60},0)`}>
            <rect x={CARD.x} y={CARD.y + 8} width={CARD.w} height={CARD.h} rx={22} fill="#000" opacity={0.25} />
            <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={22} fill={`url(#${ID}-sheet)`} stroke={both > 0.9 ? MINT : EDGE} strokeWidth={2} />
            <rect x={CARD.x} y={CARD.y} width={12} height={CARD.h} rx={6} fill={st.color} />
            <text x={CARD.x + 34} y={CARD.y + 52} fontSize={30} fontWeight={700} fontFamily={UI} fill={INK}>
              Checkout errors
            </text>
            <StatusChip st={st} pop={s.get(scene.pop)} glow={st.color === MINT ? 0.6 + 0.4 * s.get(scene.stampP) : 0} />
            {st.color === MINT && (
              <g opacity={clamp(s.get(scene.pop) * 2)}>
                <circle cx={CHIP.x} cy={CARD.y + 210} r={44} fill={MINT} opacity={0.12 + 0.1 * both} />
                <circle cx={CHIP.x} cy={CARD.y + 210} r={44} fill="none" stroke={MINT} strokeWidth={5} />
                <CheckMark x={CHIP.x - 4} y={CARD.y + 214} r={30} p={clamp(s.get(scene.pop) * 1.4)} />
              </g>
            )}
            <Txt x={CHIP.x} y={CHIP.y + 62} size={24} color={DIM} weight={500} opacity={s.get(scene.youSet)}>
              you set this
            </Txt>
            <Txt x={CHIP.x} y={CHIP.y + 62} size={26} color={RED} opacity={s.get(scene.reopened)}>
              reopened
            </Txt>
            {/* your list (line 8) */}
            {s.get(scene.listP) > 0.01 && (
              <g opacity={s.get(scene.listP)}>
                {[0, 1].map((i) => (
                  <rect key={i} x={CARD.x + 34} y={CARD.y + 196 + (i + lerp(0, 1, smooth(s.get(scene.listUp)))) * 26} width={CARD.w - 68} height={16} rx={8} fill="#334155" />
                ))}
                <rect x={CARD.x + 34} y={lerp(CARD.y + 248, CARD.y + 196, smooth(s.get(scene.listUp)))} width={CARD.w - 68} height={16} rx={8} fill={RED} />
              </g>
            )}
          </g>
        )}
        {/* the hand that marks it fixed */}
        {handP > 0.01 && handP < 2 && (
          <Hand x={lerp(CHIP.x + 60, CHIP.x + 8, smooth(clamp(handP)))} y={lerp(CHIP.y + 160, CHIP.y + 30, smooth(clamp(handP)))} s={1.1} opacity={handP <= 1 ? clamp(handP * 3) : 2 - handP} />
        )}
        {/* the magnifier: it goes and checks */}
        {s.get(scene.lens) > 0.01 && (
          <g opacity={s.get(scene.lens)} transform={`translate(${lerp(CHIP.x + 120, CHIP.x + 70, s.get(scene.lens))},${CHIP.y - 10})`}>
            <circle r={30} fill={INK} fillOpacity={0.08} stroke={INK} strokeWidth={5} />
            <line x1={21} y1={21} x2={44} y2={44} stroke={INK} strokeWidth={8} strokeLinecap="round" />
          </g>
        )}
        <Arrow
          d={`M${CARD.x + 40} ${CARD.y + CARD.h - 40} C ${CARD.x - 30} ${CARD.y + CARD.h + 10}, ${NOW.x + NOW.w + 30} ${NOW.y + 40}, ${NOW.x + NOW.w + 6} ${NOW.y + NOW.h / 2}`}
          p={s.get(scene.loop)}
          head={[NOW.x + NOW.w + 6, NOW.y + NOW.h / 2, 60]}
        />
        <Txt x={CARD.x + CARD.w / 2} y={CARD.y + CARD.h - 36} size={26} opacity={s.get(scene.loop)}>
          then: a rerun
        </Txt>

        {/* the moments, popped out of their frames */}
        {pop1 > 0.01 && (
          <g>
            <line x1={fx(BREAK)} y1={TUE.y + TUE.h / 2} x2={lerp(fx(BREAK), POP.x + 380, pop1)} y2={lerp(TUE.y + TUE.h / 2, POP.y + 200, pop1)} stroke={INK} strokeWidth={2} opacity={0.5 * pop1} />
            <CheckoutScreen
              x={lerp(fx(BREAK) - 30, POP.x, pop1)}
              y={lerp(TUE.y + 20, POP.y, pop1)}
              scale={lerp(0.15, POP.s, pop1)}
              opacity={clamp(pop1 * 3)}
              tip={s.get(scene.tip)}
              error={s.get(scene.err)}
            />
          </g>
        )}
        <Txt x={POP.x + 400} y={GAP_Y + 30} size={30} color={RED} anchor="start" opacity={s.get(scene.fell)}>
          Tuesday: the page fell over
        </Txt>
        {pop2 > 0.01 && (
          <CheckoutScreen
            x={lerp(fx(BREAK) - 30, POP_LOW.x, pop2)}
            y={lerp(NOW.y + 20, POP_LOW.y, pop2)}
            scale={lerp(0.15, POP_LOW.s, pop2)}
            opacity={clamp(pop2 * 3)}
            loading={s.get(scene.load) * (1 - s.get(scene.ok))}
            ok={s.get(scene.ok)}
          />
        )}
        <Txt x={POP_LOW.x + 400} y={GAP_Y - 40} size={30} color={MINT} anchor="start" opacity={s.get(scene.works)}>
          today: the order goes through
        </Txt>

        {/* line 7: two sentences, two tapes */}
        {s.get(scene.broke) > 0.01 && (
          <g opacity={s.get(scene.broke)}>
            <Txt x={360} y={GAP_Y + 12} size={40} weight={800}>
              “it broke”
            </Txt>
            <Arrow d={`M360 ${GAP_Y - 28} L360 ${TUE.y + TUE.h + 12}`} p={1} head={[360, TUE.y + TUE.h + 12, 180]} />
          </g>
        )}
        {s.get(scene.fixed) > 0.01 && (
          <g opacity={s.get(scene.fixed)}>
            <Txt x={640} y={GAP_Y + 12} size={40} weight={800}>
              “it's fixed”
            </Txt>
            {s.get(scene.price) > 0.01 && (
              <g transform={`translate(760,${GAP_Y - 18}) rotate(-12) scale(${s.get(scene.price)})`}>
                <path d="M0 -16 L44 -16 L58 0 L44 16 L0 16 Z" fill="#0d1220" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
                <circle cx={46} cy={0} r={4} fill={INK} />
                <text x={20} y={9} fontSize={24} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={INK}>
                  $
                </text>
              </g>
            )}
            <Arrow
              d={`M${NOW.x + NOW.w - 10} ${NOW.y + NOW.h / 2} C ${NOW.x + NOW.w + 30} ${NOW.y - 30}, ${CHIP.x - 120} ${CHIP.y + 60}, ${CHIP.x - 70} ${CHIP.y + 30}`}
              p={s.get(scene.check)}
              color={MINT}
              head={[CHIP.x - 70, CHIP.y + 30, -120]}
            />
            <Arrow d={`M640 ${GAP_Y + 26} L640 ${NOW.y - 44}`} p={s.get(scene.check) > 0 ? 1 : 0} head={[640, NOW.y - 44, 0]} color={MINT} />
          </g>
        )}

        {/* line 8: what if */}
        <Txt x={NOW.x} y={GAP_Y - 24} size={32} color={RED} anchor="start" opacity={s.get(scene.what)}>
          if the fix didn't take
        </Txt>
        <Txt x={NOW.x} y={GAP_Y + 22} size={28} color={RED} anchor="start" opacity={s.get(scene.freshL)}>
          a new recording of it still breaking
        </Txt>

        {/* line 9: both tapes tied to the card */}
        {both > 0.01 && (
          <g opacity={both}>
            <Arrow d={`M${TUE.x + TUE.w} ${TUE.y + TUE.h / 2} C ${CARD.x - 20} ${TUE.y + TUE.h / 2}, ${CARD.x - 30} ${CARD.y + 120}, ${CARD.x} ${CARD.y + 138}`} p={both} color={MINT} />
            <Arrow d={`M${NOW.x + NOW.w} ${NOW.y + NOW.h / 2} C ${CARD.x - 20} ${NOW.y + NOW.h / 2}, ${CARD.x - 30} ${CARD.y + 156}, ${CARD.x} ${CARD.y + 138}`} p={both} color={MINT} />
            <circle cx={CARD.x} cy={CARD.y + 138} r={8} fill={MINT} />
          </g>
        )}
        <Txt x={NOW.x + NOW.w / 2} y={NOW.y + NOW.h + 46} size={28} color={MINT} opacity={s.get(scene.pathL)}>
          for the path it reran
        </Txt>
        <Txt x={560} y={GAP_Y + 12} size={34} color={MINT} opacity={s.get(scene.factL)}>
          a fix with a recording behind it
        </Txt>
      </Camera>
    </g>
  );
}

export const vizScene = () => scene;
