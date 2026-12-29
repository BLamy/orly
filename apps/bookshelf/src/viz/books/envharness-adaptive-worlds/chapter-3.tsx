// Awakening Static Worlds, chapter 3: Link splices two reels into one longer episode, judged by both verifiers.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  CastDefs,
  DIM,
  FAIL,
  FROST,
  GREEN_LIT,
  GREY,
  INK,
  Learner,
  MONO,
  Padlock,
  RED,
  RED_LIT,
  Txt,
  UI,
  Verifier,
  World,
  clamp,
  lerp,
  mixHex,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const FW = 420; // a reel's frame
const LW = 130; // the Link
const ST = 150; // strip top
const SB = 330; // strip bottom
const SC = (ST + SB) / 2;
const HEAD_Y = 120;
const VER_Y = 395;
const CALLS = ['reset', 'step', 'observe', 'evaluate', 'state', 'close'];
const CALL_WORDS = ['reset', 'step', 'observe', 'evaluate', 'state', 'close'];

/** the results of Table 5 (SWE-bench Verified) */
const ROWS = [
  { name: 'original', sr: 49.88, steps: 55.01, color: GREY },
  { name: 'Link alone', sr: 49.63, steps: 41.96, color: '#c2545a' },
  { name: 'Stage / Contract + Link', sr: 54.3, steps: 43.12, color: RED_LIT },
] as const;
const PX = 5; // pixels per point, for both columns
const SR_X = 430;
const STEP_X = 838;
const ROW_Y = [330, 400, 470];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 285, k: 1.3 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, 'Link') - 0.1, dur: 1.2, ease: ease.move });
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  const enter = ch('enter');
  on(enter, 0, 0.45);

  // the learner's place along the strip: 0 A start, 1 A end, 1.5 the Link, 2 B start, 3 B end
  const head = ch('head');
  tl.tween(head, 0.86, { at: 0.5, dur: voice.on(0, 'turns green') - 0.5, ease: ease.linear });
  tl.tween(head, 0, { at: voice.at(3), dur: 0.8, ease: ease.move });
  tl.tween(head, 1, { at: voice.on(3, 'resets'), dur: voice.on(4, 'finishes') - voice.on(3, 'resets'), ease: ease.linear });
  tl.tween(head, 1.5, { at: voice.on(4, 'masks') + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(head, 2.85, { at: voice.on(6, 'same policy'), dur: voice.end(6) - voice.on(6, 'same policy'), ease: ease.linear });

  // line 0: the reflex
  const aVis = ch('aVis');
  on(aVis, voice.on(0, 'goal') - 0.1, 0.4, 1, ease.pop);
  const aLit = ch('aLit');
  on(aLit, voice.on(0, 'goal'), 0.4);
  on(aLit, voice.on(3, 'resets'), 0.4, 0);
  on(aLit, voice.on(4, 'finishes'), 0.4);
  const reflex = ch('reflex');
  on(reflex, voice.on(0, 'turns green'));
  on(reflex, voice.on(1, 'Link') + 0.6, 0.4, 0);
  const taskText = ch('taskText', 0);
  on(taskText, 0.3);
  on(taskText, voice.on(2, 'never'), 0.5, 0);

  // line 1: splice
  const aSlide = ch('aSlide');
  on(aSlide, voice.on(1, 'Link'), 1.0, 1, ease.move);
  const bIn = ch('bIn');
  on(bIn, voice.on(1, 'Link'), 1.0, 1, ease.move);
  const link = ch('link');
  on(link, voice.on(1, 'splices'), 0.45, 1, ease.pop);
  const episode = ch('episode');
  on(episode, voice.on(1, 'longer'));
  on(episode, voice.on(2, 'routes'), 0.4, 0);

  // line 2: closed boxes, six calls
  const closed = ch('closed');
  on(closed, voice.on(2, 'never'), 0.6);
  on(closed, voice.at(3) + 0.2, 0.6, 0);
  const locks = ch('locks');
  on(locks, voice.on(2, 'never'), 0.6);
  const calls = CALL_WORDS.map((w, i) => {
    const c = ch(`call${i}`);
    on(c, voice.on(2, w) - 0.05, 0.35, 1, ease.pop);
    on(c, voice.at(3) + 1.2, 0.5, 0);
    return c;
  });
  const onlyLab = ch('onlyLab');
  on(onlyLab, voice.on(2, 'routes'));
  on(onlyLab, voice.at(3) + 1.2, 0.4, 0);

  // line 3: A resets, B cold
  const pulseA = ch('pulseA');
  tl.tween(pulseA, 1, { at: voice.on(3, 'resets'), dur: 1.0, ease: ease.enter });
  const aReset = ch('aReset');
  on(aReset, voice.on(3, 'resets'));
  on(aReset, voice.on(4, 'finishes'), 0.4, 0);
  const cold = ch('cold');
  on(cold, voice.on(3, 'cold') - 0.4, 0.8, 1, ease.move);
  on(cold, voice.on(5, 'resets') - 0.2, 0.8, 0, ease.move);
  const coldLab = ch('coldLab');
  on(coldLab, voice.on(3, 'B stays'));
  on(coldLab, voice.on(4, 'records'), 0.4, 0);
  const spliceMark = ch('spliceMark');
  on(spliceMark, voice.on(3, 'splice'), 0.4);
  on(spliceMark, voice.on(5, 'resets'), 0.5, 0);

  // line 4: record the verdict, mask the ending
  const tick = ch('tick');
  tl.tween(tick, 1, { at: voice.on(4, 'records'), dur: 0.8, ease: ease.move });
  const savedLab = ch('savedLab');
  on(savedLab, voice.on(4, 'verdict'));
  on(savedLab, voice.at(5) + 1.0, 0.4, 0);
  const done = ch('done');
  tl.tween(done, 1, { at: voice.on(4, 'masks') - 0.5, dur: 0.5, ease: ease.enter });
  const cap = ch('cap');
  on(cap, voice.on(4, 'masks'), 0.35, 1, ease.pop);
  const doneOut = ch('doneOut');
  on(doneOut, voice.at(5) + 1.0, 0.5);

  // line 5: B wakes; a bounded tail; hidden state stays
  const pulseB = ch('pulseB');
  tl.tween(pulseB, 1, { at: voice.on(5, 'resets'), dur: 1.0, ease: ease.enter });
  const tail = ch('tail');
  tl.tween(tail, 1, { at: voice.on(5, 'bounded'), dur: 1.0, ease: ease.move });
  const tailLab = ch('tailLab');
  on(tailLab, voice.on(5, 'bounded'));
  on(tailLab, voice.at(6) + 1.6, 0.4, 0);
  const hidden = ch('hidden');
  on(hidden, voice.on(5, 'without exposing'));
  on(hidden, voice.at(6) + 1.6, 0.4, 0);
  const tailOut = ch('tailOut');
  on(tailOut, voice.at(7) - 0.4, 0.5);

  // line 6: one policy, a longer goal, one budget
  const stretch = ch('stretch');
  on(stretch, voice.on(6, 'lengthens'), 1.2, 1, ease.move);
  const gauge = ch('gauge');
  on(gauge, voice.on(6, 'same policy'), 0.5);
  const budgetLab = ch('budgetLab');
  on(budgetLab, voice.on(6, 'same policy'));
  on(budgetLab, voice.at(7) - 0.1, 0.4, 0);

  // line 7: both verifiers
  const bLit = ch('bLit');
  on(bLit, voice.on(7, 'both'), 0.4);
  const fin = ch('fin');
  on(fin, voice.on(7, 'Final'), 0.5);
  const finLit = ch('finLit');
  on(finLit, voice.on(7, 'both'), 0.3);
  const bFail = ch('bFail');
  on(bFail, voice.on(7, 'half'), 0.3);
  on(bFail, voice.at(8), 0.3, 0);
  const finFail = ch('finFail');
  on(finFail, voice.on(7, 'erase'), 0.3);
  on(finFail, voice.at(8), 0.3, 0);
  const example = ch('example');
  on(example, voice.on(7, 'Passing'));
  const finOut = ch('finOut');
  on(finOut, voice.at(8) - 0.1, 0.5);

  // line 8: three rows of results
  const shrink = ch('shrink');
  on(shrink, voice.at(8) - 0.2, 1.0, 1, ease.move);
  const heads = ch('heads');
  on(heads, voice.at(8) - 0.15, 0.5);
  const r0 = ch('r0');
  on(r0, voice.at(8) - 0.15, 0.8, 1, ease.move);
  const r1 = ch('r1');
  on(r1, voice.on(8, 'Link alone') + 0.05, 0.8, 1, ease.move);
  const cut = ch('cut');
  on(cut, voice.on(8, 'cut steps'), 0.9, 1, ease.move);
  const flat = ch('flat');
  on(flat, voice.on(8, 'did not raise'), 0.3);
  on(flat, voice.after(8, 'success') + 0.4, 0.5, 0);
  const r2Lab = ch('r2Lab');
  on(r2Lab, voice.on(8, 'With Stage'));
  const r2sr = ch('r2sr');
  on(r2sr, voice.on(8, 'fifty-four') - 0.1, 0.9, 1, ease.move);
  const r2st = ch('r2st');
  on(r2st, voice.on(8, 'forty-three') - 0.1, 0.9, 1, ease.move);

  return {
    tl, cam, life, enter, head, aVis, aLit, reflex, taskText, aSlide, bIn, link, episode, closed, locks, calls, onlyLab, pulseA,
    aReset, cold, coldLab, spliceMark, tick, savedLab, done, cap, doneOut, pulseB, tail, tailLab, hidden, tailOut, stretch,
    gauge, budgetLab, bLit, fin, finLit, bFail, finFail, example, finOut, shrink, heads, r0, r1, cut, flat, r2Lab, r2sr, r2st,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Strip({ x0, x1 }: { x0: number; x1: number }) {
  const holes: ReactElement[] = [];
  for (let x = x0 + 14; x < x1 - 14; x += 26) {
    holes.push(<rect key={`t${x}`} x={x} y={ST + 6} width={13} height={9} rx={2.5} fill="#05080d" />);
    holes.push(<rect key={`b${x}`} x={x} y={SB - 15} width={13} height={9} rx={2.5} fill="#05080d" />);
  }
  return (
    <g>
      <rect x={x0} y={ST} width={x1 - x0} height={SB - ST} rx={6} fill="#1b2633" stroke="#3a4a5c" strokeWidth={1.5} />
      {holes}
    </g>
  );
}

function MugIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M9 -4 C19 -4 19 9 9 9" fill="none" stroke="#f3f6fa" strokeWidth={3.5} />
      <rect x={-11} y={-13} width={22} height={26} rx={4} fill="#f3f6fa" />
    </g>
  );
}
function PotatoIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={19} ry={13} fill="#c99a5b" transform="rotate(-12)" />
      <circle cx={-6} cy={-3} r={1.8} fill="#7d5a2c" />
      <circle cx={5} cy={2} r={1.8} fill="#7d5a2c" />
      <circle cx={9} cy={-5} r={1.5} fill="#7d5a2c" />
      <path d="M-8 -16 Q0 -26 8 -16" fill="none" stroke="#ff9a5a" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

function Reel({
  x0,
  w,
  letter,
  lines,
  icon,
  text,
  closed,
  lock,
  cold,
  pulse,
  life,
  letterA,
}: {
  x0: number;
  w: number;
  letter: string;
  lines: [string, string];
  icon: 'mug' | 'potato';
  text: number;
  closed: number;
  lock: number;
  cold: number;
  pulse: number;
  life: number;
  letterA: number;
}) {
  const wx = x0 + 82;
  const wy = SC;
  return (
    <g>
      <rect x={x0 + 10} y={ST + 22} width={w - 20} height={SB - ST - 44} rx={10} fill="#0f1822" stroke="#56677a" strokeWidth={1.5} />
      <World cx={wx} cy={wy} size={104} frost={cold} dim={0.6 * closed + 0.4 * cold} shimmer={life} lock={lock} />
      {icon === 'mug' ? <MugIcon x={wx} y={wy + 4} /> : <PotatoIcon x={wx} y={wy + 4} />}
      {pulse > 0.01 && pulse < 1 && (
        <rect
          x={wx - 52 - 40 * pulse}
          y={wy - 52 - 40 * pulse}
          width={104 + 80 * pulse}
          height={104 + 80 * pulse}
          rx={14 + 20 * pulse}
          fill="none"
          stroke={FROST}
          strokeWidth={3}
          opacity={1 - pulse}
        />
      )}
      {closed > 0.01 && <Padlock x={wx} y={wy + 8} s={44} opacity={closed} />}
      <text opacity={letterA} x={x0 + 160} y={ST + 66} fontSize={40} fontFamily={UI} fontWeight={800} fill={cold > 0.5 ? FROST : '#9cc0de'}>
        {letter}
      </text>
      <g opacity={text}>
        <text x={x0 + 160} y={ST + 106} fontSize={22} fontFamily={UI} fontWeight={600} fill={INK}>
          {lines[0]}
        </text>
        <text x={x0 + 160} y={ST + 134} fontSize={22} fontFamily={UI} fontWeight={600} fill={INK}>
          {lines[1]}
        </text>
      </g>
      {cold > 0.01 && <rect x={x0 + 10} y={ST + 22} width={w - 20} height={SB - ST - 44} rx={10} fill="#bfe3ff" opacity={0.1 * cold} />}
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const life = g(scene.life);
  const enter = g(scene.enter);
  const st = g(scene.stretch);
  const aL = lerp(430, 145, g(scene.aSlide)) - 40 * st;
  const aR = aL + FW;
  const lL = aR;
  const lR = lL + LW;
  const bL = lerp(1320, 695, g(scene.bIn)) - 40 * st;
  const bW = FW + 80 * st;
  const bR = bL + bW;
  const link = g(scene.link);
  const h = g(scene.head);
  const hx = h <= 1 ? lerp(aL + 40, aR - 40, h) : h <= 2 ? lerp(aR - 40, bL + 40, h - 1) : lerp(bL + 40, bR - 40, h - 2);
  const aC = aL + FW / 2;
  const bC = bL + bW / 2;
  const lC = (lL + lR) / 2;
  const shrink = g(scene.shrink);
  const k = lerp(1, 0.42, shrink);
  const groupT = `translate(${lerp(0, 640 - 630 * k, shrink)} ${lerp(0, 52 - 92 * k, shrink)}) scale(${k})`;
  const keep = 1 - shrink; // things that leave when the strip shrinks
  const closed = g(scene.closed);
  const cold = g(scene.cold);
  const aLit = g(scene.aLit);
  const bLit = Math.max(g(scene.bLit), shrink);
  const bFail = g(scene.bFail);
  const fin = g(scene.fin) * (1 - g(scene.finOut));
  const finFail = g(scene.finFail);
  const finLit = g(scene.finLit);
  const tick = g(scene.tick);
  const done = g(scene.done);
  const cap = g(scene.cap);
  const doneOut = g(scene.doneOut);
  const tail = g(scene.tail);
  const tailOut = g(scene.tailOut);
  const gauge = g(scene.gauge) * keep;
  const bVisible = bL < 1290;

  // the tail of A's last observation: from A's text area to B's
  const tFrom: [number, number] = [aL + 260, SC + 30];
  const tTo: [number, number] = [bL + 262, SC + 26];
  const tx = lerp(tFrom[0], tTo[0], smooth(tail));
  const ty = lerp(tFrom[1], tTo[1], smooth(tail)) - Math.sin(tail * Math.PI) * 90;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <g opacity={enter} transform={groupT}>
        {/* the strip */}
        <Strip x0={aL} x1={bVisible && link > 0.01 ? bR : aR} />
        {bVisible && <Strip x0={bL} x1={bR} />}
        <Reel
          x0={aL}
          w={FW}
          letter="A"
          lines={['put a clean mug', 'on the desk']}
          icon="mug"
          text={g(scene.taskText)}
          closed={closed}
          lock={g(scene.locks)}
          cold={0}
          pulse={g(scene.pulseA)}
          life={life}
          letterA={keep}
        />
        {bVisible && (
          <Reel
            x0={bL}
            w={bW}
            letter="B"
            lines={['heat a potato,', 'put it on the counter']}
            icon="potato"
            text={g(scene.taskText)}
            closed={closed}
            lock={g(scene.locks)}
            cold={cold}
            pulse={g(scene.pulseB)}
            life={life}
            letterA={keep}
          />
        )}
        {/* hidden state in A: stays behind */}
        {g(scene.hidden) > 0.01 && (
          <g opacity={g(scene.hidden) * keep}>
            {[0, 1].map((i) => (
              <g key={i}>
                <rect x={aL + 176 + i * 96} y={SC + 4} width={80} height={46} rx={8} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="6 5" />
                <text x={aL + 216 + i * 96} y={SC + 36} fontSize={26} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={DIM}>
                  ?
                </text>
              </g>
            ))}
          </g>
        )}
        {/* the tail, cut from A and pasted onto B's first observation */}
        {tail > 0.01 && (
          <g opacity={(1 - tailOut) * keep} transform={`translate(${tx} ${ty})`}>
            <rect x={-82} y={-26} width={164} height={52} rx={6} fill="#e9f2fa" />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={-66} y={-15 + i * 12} width={i === 2 ? 70 : 130} height={5} rx={2.5} fill="#4a6178" />
            ))}
            <path d="M-92 -32 L-100 -32 L-100 32 L-92 32 M92 -32 L100 -32 L100 32 L92 32" fill="none" stroke={RED_LIT} strokeWidth={3.5} />
          </g>
        )}

        {/* the Link */}
        {link > 0.01 && (
          <g transform={`translate(${lC} ${SC}) scale(${link}) translate(${-lC} ${-SC})`} opacity={clamp(link)}>
            <rect x={lL - 6} y={ST - 10} width={LW + 12} height={SB - ST + 20} rx={14} fill="#3a0c10" stroke={RED_LIT} strokeWidth={3} />
            <rect x={lL + 4} y={ST} width={LW - 8} height={SB - ST} rx={10} fill={RED} opacity={0.25} />
            {(() => {
              const busy = Math.max(...scene.calls.map((c) => g(c)), clamp(tick * 3));
              if (busy >= 0.99) return null;
              return (
                <g opacity={1 - busy} fill="none" stroke="#ffd3d5" strokeWidth={7} strokeLinecap="round">
                  <rect x={lC - 40} y={SC - 16} width={46} height={32} rx={16} transform={`rotate(-30 ${lC - 17} ${SC})`} />
                  <rect x={lC - 6} y={SC - 16} width={46} height={32} rx={16} transform={`rotate(-30 ${lC + 17} ${SC})`} />
                </g>
              );
            })()}
            {CALLS.map((c, i) => {
              const u = g(scene.calls[i]);
              if (u <= 0.01) return null;
              const y = ST + 22 + i * 27.5;
              return (
                <g key={c} opacity={u}>
                  <circle cx={lL + 2} cy={y} r={5} fill="#ffd3d5" />
                  <circle cx={lR - 2} cy={y} r={5} fill="#ffd3d5" />
                  <text x={lC} y={y + 7} fontSize={21} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#ffe9ea">
                    {c}
                  </text>
                </g>
              );
            })}
            {/* A's verdict slot */}
            {tick > 0.01 && (
              <g opacity={clamp(tick * 2) * keep}>
                <rect x={lC - 40} y={SC - 26} width={80} height={52} rx={10} fill="#0f2a1a" stroke={GREEN_LIT} strokeWidth={2.5} />
                <text x={lC - 14} y={SC + 10} fontSize={26} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={GREEN_LIT}>
                  A
                </text>
                <path d={`M${lC + 4} ${SC} L${lC + 12} ${SC + 9} L${lC + 28} ${SC - 9}`} fill="none" stroke={GREEN_LIT} strokeWidth={4} strokeLinecap="round" />
              </g>
            )}
            {/* where B will wake */}
            {g(scene.spliceMark) > 0.01 && (
              <line x1={lR + 2} y1={ST - 18} x2={lR + 2} y2={SB + 18} stroke={AMBER} strokeWidth={3} strokeDasharray="7 6" opacity={g(scene.spliceMark)} />
            )}
          </g>
        )}
        {/* the tick flying from A's verifier into the slot */}
        {tick > 0.01 && tick < 1 && (
          <g transform={`translate(${lerp(aC, lC, smooth(tick))} ${lerp(VER_Y, SC, smooth(tick)) - Math.sin(tick * Math.PI) * 40})`}>
            <circle r={14} fill={GREEN_LIT} />
          </g>
        )}

        {/* A's own "episode over", capped */}
        {done > 0.01 && doneOut < 1 && (
          <g opacity={(1 - doneOut) * keep}>
            <g transform={`translate(${aR - 150} ${lerp(ST + 20, ST - 30, done)})`}>
              <rect x={-38} y={-16} width={76} height={32} rx={16} fill="#2a1a1a" stroke={INK} strokeWidth={2} opacity={1 - 0.6 * cap} />
              <text y={7} fontSize={20} fontFamily={UI} fontWeight={700} textAnchor="middle" fill={INK} opacity={1 - 0.6 * cap}>
                done
              </text>
              {cap > 0.01 && (
                <g transform={`translate(0 ${-30 * (1 - cap)})`} opacity={clamp(cap)}>
                  <path d="M-48 -22 L48 -22 L48 22 L-48 22 Z" fill="#5c6675" opacity={0.92} />
                  <path d="M-48 -22 L48 -22" stroke="#aeb8c6" strokeWidth={3} />
                </g>
              )}
            </g>
          </g>
        )}

        {/* the step budget */}
        {gauge > 0.01 && (
          <g opacity={gauge}>
            <rect x={aL} y={SB + 12} width={bR - aL} height={10} rx={5} fill="#1d2836" stroke="#3b4b5e" />
            <rect x={aL} y={SB + 12} width={Math.max(0, hx - aL)} height={10} rx={5} fill={AMBER} opacity={0.85} />
          </g>
        )}

        {/* verifiers */}
        <Verifier x={aC} y={VER_Y} r={30} lit={aLit} opacity={g(scene.aVis)} />
        {bVisible && <Verifier x={bC} y={VER_Y} r={30} lit={bLit} fail={bFail} />}
        <Txt x={aC} y={VER_Y + 58} size={24} color={GREEN_LIT} opacity={g(scene.aVis) * keep}>
          A's verifier
        </Txt>
        <Txt x={bC} y={VER_Y + 58} size={24} color={bFail > 0.5 ? FAIL : GREEN_LIT} opacity={g(scene.bIn) * keep}>
          B's verifier
        </Txt>
        {/* AND: the final light */}
        {fin > 0.01 && (
          <g opacity={fin}>
            <line x1={aC + 32} y1={VER_Y} x2={lC - 30} y2={VER_Y} stroke={GREEN_LIT} strokeWidth={3} />
            <line x1={bC - 32} y1={VER_Y} x2={lC + 30} y2={VER_Y} stroke={bFail > 0.5 ? FAIL : finLit > 0.5 ? GREEN_LIT : DIM} strokeWidth={3} />
            <circle cx={lC} cy={VER_Y} r={30} fill={finFail > 0.5 ? '#5a1838' : finLit > 0.5 ? '#0f4a2a' : '#1d2633'} stroke={finFail > 0.5 ? FAIL : finLit > 0.5 ? GREEN_LIT : DIM} strokeWidth={4} />
            <circle cx={lC} cy={VER_Y} r={18} fill={finFail > 0.5 ? FAIL : finLit > 0.5 ? GREEN_LIT : '#3a4656'} opacity={0.9} />
            <Txt x={lC} y={VER_Y + 60} size={24} color={finFail > 0.5 ? FAIL : finLit > 0.5 ? GREEN_LIT : INK}>
              {finFail > 0.5 ? 'final: failure' : finLit > 0.5 ? 'final: success' : 'final verdict'}
            </Txt>
            <Txt x={lC} y={VER_Y + 88} size={20} color={DIM} weight={500} opacity={g(scene.example)}>
              an example
            </Txt>
          </g>
        )}

        {/* the learner, a playhead */}
        <g opacity={keep}>
          <line x1={hx} y1={HEAD_Y + 18} x2={hx} y2={SB} stroke={AMBER} strokeWidth={2.5} opacity={0.75} />
          <Learner x={hx} y={HEAD_Y} r={20} glow={0.4} />
        </g>
      </g>

      {/* labels that do not shrink */}
      <Txt x={Math.min(Math.max(hx, 320), 960)} y={80} size={26} color={AMBER} opacity={g(scene.reflex)}>
        reflex: green light means stop
      </Txt>
      <Txt x={lC} y={88} size={30} color={RED_LIT} opacity={clamp(link) * keep * (1 - g(scene.reflex))}>
        Link
      </Txt>
      <Txt x={lC} y={VER_Y + 10} size={26} color={INK} opacity={g(scene.episode)}>
        A + B = one longer episode
      </Txt>
      <Txt x={lC} y={VER_Y + 10} size={24} color={RED_LIT} opacity={g(scene.onlyLab)}>
        only these six calls cross
      </Txt>
      <Txt x={aC} y={92} size={26} color={FROST} opacity={g(scene.aReset)}>
        A: reset now
      </Txt>
      <Txt x={bC} y={92} size={26} color={FROST} opacity={g(scene.coldLab)}>
        B: cold until the splice
      </Txt>
      <Txt x={lC} y={VER_Y + 10} size={24} color={GREEN_LIT} opacity={g(scene.savedLab)}>
        A's verdict: saved
      </Txt>
      <Txt x={aR - 150} y={ST - 62} size={24} color={INK} opacity={clamp(g(scene.cap) * 2) * (1 - doneOut)}>
        A's "done": hidden
      </Txt>
      <Txt x={bC} y={70} size={24} color={INK} opacity={g(scene.tailLab)}>
        tail of A's last observation
      </Txt>
      <Txt x={bC} y={100} size={22} color={DIM} opacity={g(scene.tailLab)}>
        at most 1,500 characters
      </Txt>
      <Txt x={aC} y={92} size={24} color={DIM} opacity={g(scene.hidden)}>
        hidden state stays
      </Txt>
      <Txt x={lC} y={VER_Y + 10} size={24} color={AMBER} opacity={g(scene.budgetLab)}>
        one policy, one step budget
      </Txt>

      {/* the results */}
      <Results s={s} />
    </Camera>
  );
}

function Results({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const heads = g(scene.heads);
  if (heads <= 0.01) return null;
  const r0 = g(scene.r0);
  const r1 = g(scene.r1);
  const cut = g(scene.cut);
  const flat = g(scene.flat);
  const r2Lab = g(scene.r2Lab);
  const r2sr = g(scene.r2sr);
  const r2st = g(scene.r2st);
  const rows = [
    { lab: r0, sr: r0 * ROWS[0].sr, st: r0 * ROWS[0].steps, srA: r0, stA: r0 },
    { lab: r1, sr: r1 * ROWS[1].sr, st: r1 * lerp(ROWS[0].steps, ROWS[1].steps, cut), srA: r1, stA: r1 },
    { lab: r2Lab, sr: r2sr * ROWS[2].sr, st: r2st * ROWS[2].steps, srA: r2sr, stA: r2st },
  ];
  return (
    <g>
      <Txt x={SR_X} y={ROW_Y[0] - 94} size={26} color={INK} anchor="start" weight={700} opacity={heads}>
        SWE-bench Verified
      </Txt>
      <Txt x={SR_X} y={ROW_Y[0] - 46} size={24} color={DIM} anchor="start" opacity={heads}>
        success rate
      </Txt>
      <Txt x={STEP_X} y={ROW_Y[0] - 46} size={24} color={DIM} anchor="start" opacity={heads}>
        average steps
      </Txt>
      <line x1={SR_X} y1={ROW_Y[0] - 30} x2={SR_X} y2={ROW_Y[2] + 26} stroke="#5b6b80" strokeWidth={2} opacity={heads} />
      <line x1={STEP_X} y1={ROW_Y[0] - 30} x2={STEP_X} y2={ROW_Y[2] + 26} stroke="#5b6b80" strokeWidth={2} opacity={heads} />
      {rows.map((r, i) => {
        if (r.lab <= 0.01) return null;
        const y = ROW_Y[i];
        const def = ROWS[i];
        const srW = r.sr * PX;
        const stW = r.st * PX;
        const best = i === 2;
        return (
          <g key={def.name}>
            <Txt x={SR_X - 18} y={y + 9} size={best ? 26 : 25} color={best ? RED_LIT : i === 1 ? '#e58b90' : INK} anchor="end" opacity={r.lab}>
              {def.name}
            </Txt>
            {r.srA > 0.01 && (
              <g opacity={clamp(r.srA * 3)}>
                {best && <rect x={SR_X} y={y - 24} width={srW} height={48} rx={8} fill={RED_LIT} opacity={0.15} />}
                <rect x={SR_X} y={y - 17} width={srW} height={34} rx={6} fill={def.color} stroke={i === 1 && flat > 0.01 ? '#ffffff' : 'none'} strokeWidth={2 * flat} />
                <Txt x={SR_X + srW + 12} y={y + 9} size={best ? 28 : 24} color={best ? INK : INK} anchor="start" weight={best ? 800 : 600}>
                  {`${def.sr.toFixed(2)}%`}
                </Txt>
              </g>
            )}
            {r.stA > 0.01 && (
              <g opacity={clamp(r.stA * 3)}>
                <rect x={STEP_X} y={y - 17} width={stW} height={34} rx={6} fill={def.color} opacity={0.85} />
                <Txt x={STEP_X + stW + 12} y={y + 9} size={best ? 28 : 24} color={INK} anchor="start" weight={best ? 800 : 600}>
                  {(i === 1 ? lerp(ROWS[0].steps, def.steps, cut) : def.steps).toFixed(2)}
                </Txt>
              </g>
            )}
          </g>
        );
      })}
      <Txt x={STEP_X + 140} y={ROW_Y[2] + 62} size={20} color={DIM} weight={500} opacity={heads}>
        fewer steps is better
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;

void mixHex;
