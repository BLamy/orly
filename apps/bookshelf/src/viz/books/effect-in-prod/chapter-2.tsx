// Effect in Prod, chapter 2: one long fiber bar races a replica, then a sleeping clock; an interrupt parks at the
// amber armour of the payment write, the write commits, cleanup runs, and the bar ends with its contract marked on it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_TXT,
  Backdrop,
  Ball,
  CastDefs,
  Check,
  ClockFace,
  Cross,
  Crumble,
  DIM,
  GREEN,
  GREEN_TXT,
  INK,
  Label,
  MONO,
  RED,
  RED_TXT,
  RequestToken,
  TEAL_HI,
  TEAL_TXT,
  Tag,
  UI,
  bump,
  clamp,
  env,
  frac,
  lerp,
  wave,
  win,
} from './cast';
import type { Tone } from './cast';

const voice = voiceTrack(recording);
const G = 'effect-in-prod-2';

const K = {
  request: voice.on(0, 'request'),
  truth: voice.on(0, 'truth'),
  keep: voice.on(0, 'keep'),
  race0: voice.on(0, 'race'),
  raceRuns: voice.at(1),
  runs: voice.on(1, 'runs'),
  primary: voice.on(1, 'primary'),
  replica1: voice.on(1, 'replica'),
  first: voice.on(1, 'first'),
  replicaWins: voice.at(2),
  wins: voice.on(2, 'wins'),
  interrupted2: voice.on(2, 'interrupted'),
  dissolves: voice.on(2, 'remaining'),
  resources: voice.on(2, 'resources'),
  end2: voice.end(2),
  at3: voice.at(3),
  timeout: voice.on(3, 'timeout'),
  call: voice.on(3, 'call'),
  two: voice.on(3, 'two'),
  race3: voice.on(3, 'race'),
  timesUp: voice.at(4),
  clockWins: voice.on(4, 'clock'),
  fires: voice.on(4, 'interrupt'),
  failure: voice.on(4, 'failure'),
  timeoutErr: voice.on(4, 'timeout'),
  typed: voice.on(4, 'typed'),
  exception: voice.on(4, 'not'),
  at5: voice.at(5),
  mid: voice.on(5, 'mid'),
  halfway: voice.on(5, 'Kill'),
  corrupt: voice.on(5, 'corrupt'),
  marked: voice.on(6, 'marked'),
  interrupt6: voice.on(6, 'interrupt'),
  vanish: voice.on(6, 'vanish'),
  parks: voice.on(6, 'parks'),
  commits: voice.on(7, 'commits'),
  armorEnds: voice.on(7, 'armor'),
  parked: voice.on(7, 'parked'),
  proceeds: voice.on(7, 'proceeds'),
  shutdown: voice.on(7, 'begins'),
  cleanup: voice.on(8, 'cleanup'),
  release: voice.on(8, 'release'),
  roll: voice.on(8, 'roll'),
  negotiated: voice.on(8, 'negotiated'),
  bullet: voice.on(8, 'bullet'),
  end8: voice.end(8),
  at9: voice.at(9),
  mask: voice.on(9, 'uninterruptible'),
  restores: voice.on(9, 'restores'),
  longWaits: voice.on(9, 'long'),
  end9: voice.end(9),
  at10: voice.at(10),
  between: voice.on(10, 'cancellation'),
  critical: voice.on(10, 'critical'),
  registered: voice.on(10, 'registered'),
  aggressively: voice.on(10, 'cancel'),
  retry: voice.on(10, 'retry'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // the main bar's progress
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 0.42, { at: K.truth, dur: K.keep - K.truth, ease: ease.linear });
  tl.tween(fill, 0, { at: K.raceRuns, dur: 0.35, ease: ease.move });
  tl.tween(fill, 0.605, { at: K.runs, dur: 23.4 - K.runs, ease: ease.linear });
  tl.tween(fill, 0, { at: K.at3 + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(fill, 0.4, { at: K.call, dur: K.fires + 0.55 - K.call, ease: ease.linear });
  tl.tween(fill, 0.37, { at: K.at5 + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(fill, 0.7, { at: K.at5 + 0.8, dur: K.commits - K.at5 - 0.8, ease: ease.linear });
  tl.tween(fill, 0.3, { at: K.at9, dur: 0.8, ease: ease.move });
  tl.tween(fill, 0.48, { at: K.at9 + 0.9, dur: K.longWaits - K.at9 - 0.9, ease: ease.linear });
  tl.tween(fill, 1, { at: K.at10 + 0.3, dur: K.retry - K.at10 - 0.3, ease: ease.linear });

  const rep = tl.channel('rep', 0);
  tl.tween(rep, 1, { at: K.runs, dur: K.replicaWins + 0.25 - K.runs, ease: ease.linear });
  // the sleep: two seconds, at the rate of a real clock
  const sleep = tl.channel('sleep', 0);
  tl.tween(sleep, 1, { at: K.timesUp - 2, dur: 2, ease: ease.linear });
  return { tl, life, fill, rep, sleep };
}
const scene = buildScene();

// race layout
const RX0 = 270;
const RW = 880;
const RH = 72;
const TOP_Y = 250;
const BOT_Y = 382;
// close-up layout
const BX0 = 120;
const BW = 1040;
const BH = 120;
const BY = 290;

/** A plain bar: dark track (optionally only up to `trackTo`), coloured fill, shine, and a sweep of light. */
function Bar({
  x0,
  y,
  w,
  h,
  fill,
  tone = 'teal',
  trackTo = 1,
  sheen,
  o = 1,
  glow = 0,
}: {
  x0: number;
  y: number;
  w: number;
  h: number;
  fill: number;
  tone?: Tone;
  trackTo?: number;
  sheen?: number;
  o?: number;
  glow?: number;
}) {
  if (o <= 0.01) return null;
  const r = h / 2;
  const fw = fill <= 0.001 ? 0 : Math.max(h, w * fill);
  const tw = Math.max(fw, w * trackTo);
  const sx = sheen === undefined ? null : x0 + fw * frac(sheen);
  return (
    <g opacity={o}>
      <ellipse cx={x0 + w / 2} cy={y + r + 12} rx={w * 0.52} ry={16} fill={`url(#${G}-shadow)`} />
      {glow > 0.01 && <rect x={x0 - 16} y={y - r - 16} width={w + 32} height={h + 32} rx={r + 16} fill={TEAL_HI} opacity={0.12 * glow} />}
      {tw > 0 && <rect x={x0} y={y - r} width={tw} height={h} rx={r} fill={`url(#${G}-track)`} stroke="#334055" strokeWidth={2} />}
      {fw > 0 && (
        <>
          <rect x={x0} y={y - r} width={fw} height={h} rx={r} fill={`url(#${G}-${tone})`} />
          <rect x={x0 + 8} y={y - r + 5} width={Math.max(0, fw - 16)} height={h * 0.4} rx={h * 0.2} fill={`url(#${G}-shine)`} />
          {sx !== null && fw > h * 1.5 && <rect x={clamp(sx - 26, x0 + 6, x0 + fw - 26)} y={y - r + 4} width={20} height={h - 8} rx={10} fill="#fff" opacity={0.2} />}
        </>
      )}
    </g>
  );
}

/** The connection: a small plug. */
function Plug({ x, y, o = 1 }: { x: number; y: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y})`}>
      <rect x={-16} y={-12} width={32} height={26} rx={7} fill="#d7e3f0" stroke="#7d8ea3" strokeWidth={2} />
      <rect x={-9} y={-24} width={5} height={13} rx={2} fill="#d7e3f0" />
      <rect x={4} y={-24} width={5} height={13} rx={2} fill="#d7e3f0" />
      <rect x={-4} y={14} width={8} height={14} rx={3} fill="#9fb0c2" />
    </g>
  );
}

function Shield({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path d="M0 -24 L20 -16 L18 6 Q12 20 0 26 Q-12 20 -18 6 L-20 -16 Z" fill={`url(#${G}-amber)`} stroke="#fff1c2" strokeWidth={2} />
      <path d="M-7 1 L-2 7 L8 -6" fill="none" stroke="#5a3d05" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life);
  const fill = s.get(scene.fill);
  const rep = s.get(scene.rep);
  const sleep = s.get(scene.sleep);

  // ── phases
  const close = win(T, K.at5 + 0.1, 1.2, ease.move); // the push-in on the call bar
  const raceO = 1 - win(T, K.at3 + 0.2, 0.7, ease.move); // the replica leaves
  const timeoutPhase = T > K.at3 + 0.5;
  const tokenO = win(T, 0, 0.45) * (1 - close);

  // ── the main bar geometry
  const mx0 = lerp(RX0, BX0, close);
  const mw = lerp(RW, BW, close);
  const mh = lerp(RH, BH, close);
  const my = lerp(TOP_Y, BY, close);
  const grow = win(T, K.request + 0.6, 1.2, ease.move); // the first bar growing out of the request
  const headX = (f: number) => mx0 + Math.max(mh, mw * f);
  const hx = headX(fill);

  // red: primary interrupted (line 2), call interrupted by the timeout (line 4), interrupt proceeds (line 7)
  const redPrimary = env(T, K.interrupted2, 0.35, K.at3 + 0.4, 0.4);
  const redCall = env(T, K.fires + 0.5, 0.3, K.at5 + 0.2, 0.5);
  const redShut = env(T, K.proceeds, 0.4, K.at9, 0.6);
  const red = Math.max(redPrimary, redCall, redShut);
  const dissolve = win(T, K.dissolves, 1.1, ease.move) * (1 - win(T, K.at3 + 0.4, 0.4));

  // ── segments of the close-up
  const wnd = env(T, K.at9 + 0.5, 1.0, K.at10 - 0.6, 0.8);
  const b2 = lerp(0.5, 0.415, wnd);
  const b3 = lerp(0.5, 0.575, wnd);
  const segs = [
    { a: 0, b: 0.24, label: 'open connection' },
    { a: 0.24, b: b2, label: 'write payment' },
    { a: b2, b: b3, label: 'long wait', o: clamp(wnd * 2 - 1) },
    { a: b3, b: 0.7, label: 'commit' },
    { a: 0.7, b: 1, label: 'reply' },
  ];
  const segO = win(T, K.at5 + 0.6, 0.8);
  const sx = (f: number) => BX0 + BW * f;
  const greyReply = env(T, K.shutdown, 0.6, K.at9, 0.6);

  // ── armour
  const armour = Math.max(env(T, K.marked - 0.15, 0.6, K.armorEnds, 0.7), win(T, K.at9 + 0.5, 0.8));
  const armourGone = win(T, K.armorEnds, 0.7);
  const armourExpand = 1 + 0.06 * armourGone * (T < K.at9 ? 1 : 0);

  // ── the interrupt orb
  const orb = (() => {
    // line 4: flies from the clock to the call
    if (T < K.at5) {
      const u = win(T, K.fires, 0.55, ease.move);
      const o = env(T, K.fires, 0.15, K.fires + 0.6, 0.25);
      return { x: lerp(RX0 + RW, headX(0.4), u), y: lerp(BOT_Y, TOP_Y, u), o, r: 16 };
    }
    // line 5 to 7: hovers, bounces off the armour, parks at the boundary, proceeds
    const hover = { x: sx(0.37), y: BY - BH / 2 - 70 };
    const drop = bump(T, K.interrupt6 + 0.1, 0.9);
    const toPark = win(T, K.parks - 0.3, 0.9, ease.move);
    const go = win(T, K.parked + 0.2, 1.0, ease.move);
    const x = lerp(hover.x, sx(0.7), toPark);
    const yA = lerp(hover.y + drop * 50, BY - BH / 2 - 20, toPark);
    const o = env(T, K.at5 + 0.8, 0.5, K.proceeds + 0.3, 0.4);
    return { x, y: lerp(yA, BY, go), o, r: 18 };
  })();
  const parkPulse = T > K.parks && T < K.parked + 1.2 ? wave(T, 0.9) : 0;

  // ── the faint interrupt of line 9 that passes into the window
  const ghostU = win(T, K.longWaits, 1.0, ease.move);
  const ghostO = env(T, K.longWaits - 0.2, 0.3, K.longWaits + 1.6, 0.6);

  const sheenMain = T / (T > K.aggressively ? 1.1 : 2.2);

  return (
    <g>
      <defs>
        <CastDefs g={G} />
      </defs>
      <Backdrop g={G} t={T} cy={300} />

      {/* ───────── lines 0 to 4: the race ───────── */}
      {close < 0.999 && (
        <g opacity={1 - close}>
          {/* request, forking the racers */}
          {tokenO > 0.01 && (
            <g>
              <path
                d={`M190 ${316} C230 316 230 ${TOP_Y} ${RX0} ${TOP_Y}`}
                fill="none"
                stroke={TEAL_HI}
                strokeWidth={4}
                opacity={0.6 * grow}
              />
              <path
                d={`M190 ${316} C230 316 230 ${BOT_Y} ${RX0} ${BOT_Y}`}
                fill="none"
                stroke={TEAL_HI}
                strokeWidth={4}
                opacity={0.6 * win(T, K.race0 - 0.6, 0.6) * (timeoutPhase ? 1 : raceO)}
              />
              <RequestToken g={G} x={130} y={316} w={150} h={58} fs={26} s={lerp(0.6, 1, tokenO)} o={tokenO} />
            </g>
          )}

          {/* the finish line */}
          {(() => {
            const u = win(T, K.race0 - 0.2, 0.9, ease.draw);
            if (u <= 0.01) return null;
            const fx = RX0 + RW + 4;
            return (
              <g>
                <line x1={fx} y1={200} x2={fx} y2={200 + 236 * u} stroke={INK} strokeWidth={4} strokeDasharray="10 8" opacity={0.75} />
                <Label x={fx} y={184} text="race" fs={30} color={INK} o={u * (1 - win(T, K.first - 0.2, 0.3))} />
                {(() => {
                  const f = win(T, K.first, 0.5, ease.pop) * (1 - win(T, K.at3 + 0.2, 0.5));
                  if (f <= 0.01) return null;
                  return (
                    <g opacity={clamp(f)}>
                      <line x1={fx} y1={200} x2={fx} y2={150} stroke={INK} strokeWidth={4} />
                      <path d={`M${fx} 150 L${fx + 44} 162 L${fx} 176 Z`} fill={GREEN} />
                      <Tag x={fx - 14} y={160} anchor="end" text="first to succeed wins" color={GREEN_TXT} fs={24} />
                    </g>
                  );
                })()}
              </g>
            );
          })()}

          {/* the top bar: a fiber, the primary, then the call */}
          <Bar
            x0={mx0}
            y={my}
            w={mw * grow}
            h={mh}
            fill={fill}
            trackTo={lerp(1, Math.min(1, fill), dissolve)}
            sheen={red > 0.5 ? undefined : sheenMain}
            o={win(T, K.request + 0.6, 0.3) * (1 - red)}
          />
          {red > 0.01 && <Bar x0={mx0} y={my} w={mw} h={mh} fill={fill} tone="red" trackTo={lerp(1, Math.min(1, fill), dissolve)} o={red} />}
          {/* the unfinished part dissolving */}
          {[0, 1, 2, 3].map((k) => {
            const a = 0.605 + (k / 4) * (1 - 0.605);
            const b = 0.605 + ((k + 1) / 4) * (1 - 0.605);
            return (
              <Crumble key={k} x={RX0 + RW * ((a + b) / 2)} y={TOP_Y} w={RW * (b - a)} h={RH} u={clamp((T - K.dissolves - k * 0.12) / 1.2)} color="#5d6b80" seed={11 + k} />
            );
          })}
          {/* labels inside the top bar */}
          <Label x={RX0 + 30} y={TOP_Y + 10} text="fiber" fs={28} anchor="start" o={env(T, K.request + 1.2, 0.5, K.primary - 0.2, 0.3)} />
          <Label x={RX0 + 30} y={TOP_Y + 10} text="primary: main database" fs={28} anchor="start" o={env(T, K.primary, 0.4, K.at3 + 0.4, 0.4)} />
          <Label x={RX0 + 30} y={TOP_Y + 10} text="call" fs={30} anchor="start" o={env(T, K.at3 + 0.9, 0.5, K.at5 + 0.3, 0.4)} />
          <Tag x={headX(0.42) + 20} y={TOP_Y - 62} text="waiting on a loser" color={DIM} fs={24} o={env(T, K.keep, 0.4, K.raceRuns, 0.4) * (0.75 + 0.25 * wave(T, 1.4))} />
          <Tag x={headX(0.605) + 24} y={TOP_Y} anchor="start" text="interrupted" color={RED_TXT} o={env(T, K.interrupted2, 0.35, K.at3 + 0.3, 0.4)} />

          {/* connection back to the pool */}
          {(() => {
            const u = win(T, K.resources, 0.9, ease.move);
            const o = env(T, K.resources - 0.1, 0.3, K.at3 + 1.0, 0.4);
            if (o <= 0.01) return null;
            return (
              <g>
                <Plug x={lerp(headX(0.605), 200, u)} y={lerp(TOP_Y, 132, u)} o={o} />
                <Tag x={232} y={132} anchor="start" text="connection released" color={INK} fs={24} o={o * win(T, K.resources + 0.6, 0.4)} />
              </g>
            );
          })()}

          {/* the bottom lane: replica, then the sleeping clock, then the failure channel */}
          <g opacity={raceO * win(T, K.race0 - 0.6, 0.6)}>
            <Bar x0={RX0} y={BOT_Y} w={RW} h={RH} fill={rep} sheen={T / 2.2 + 0.4} o={1 - win(T, K.wins - 0.4, 0.3)} />
            <Bar x0={RX0} y={BOT_Y} w={RW} h={RH} fill={rep} tone="green" o={win(T, K.wins - 0.4, 0.3)} />
            <Label x={RX0 + 30} y={BOT_Y + 10} text="fiber" fs={28} anchor="start" o={1 - win(T, K.replica1 - 0.2, 0.3)} />
            <Label x={RX0 + 30} y={BOT_Y + 10} text="replica: a copy" fs={28} anchor="start" o={win(T, K.replica1, 0.4)} />
            {(() => {
              const u = win(T, K.wins - 0.3, 0.45, ease.pop);
              return u > 0.01 ? (
                <g>
                  <circle cx={RX0 + RW - 36} cy={BOT_Y} r={24 * clamp(u)} fill="#0b3d1a" />
                  <Check x={RX0 + RW - 36} y={BOT_Y} size={22} u={clamp(u)} />
                  <Tag x={RX0 + RW - 60} y={BOT_Y + 64} text="replica wins" color={GREEN_TXT} fs={26} />
                </g>
              ) : null;
            })()}
          </g>

          {timeoutPhase && (
            <g opacity={win(T, K.timeout - 0.3, 0.6)}>
              {/* sleeping clock: a bar whose head is a clock, running two real seconds */}
              {(() => {
                const sO = 1 - win(T, K.fires + 0.8, 0.6);
                const headSleep = RX0 + Math.max(RH, RW * sleep);
                const ring = T > K.timesUp && T < K.timesUp + 1.4 ? Math.sin((T - K.timesUp) * 40) * 6 * (1 - (T - K.timesUp) / 1.4) : 0;
                return (
                  <g opacity={sO}>
                    <Bar x0={RX0} y={BOT_Y} w={RW} h={RH} fill={sleep} tone="grey" o={win(T, K.race3 - 0.3, 0.4)} />
                    <Label x={RX0 + RW - 24} y={BOT_Y + 10} text="sleep 2 seconds" fs={28} anchor="end" o={win(T, K.race3, 0.4) * (1 - clamp((sleep - 0.5) * 4))} />
                    <Label x={RX0 + 90} y={BOT_Y + 10} text="sleep 2 seconds" fs={28} anchor="start" o={clamp((sleep - 0.5) * 4)} />
                    <g transform={`rotate(${ring} ${headSleep - RH / 2} ${BOT_Y})`}>
                      <ClockFace x={sleep > 0 ? headSleep - RH / 2 : RX0 + RH / 2} y={BOT_Y} r={30} hand={sleep} sweep={sleep} color={INK} sweepColor="#c7d3e0" />
                    </g>
                    <Tag x={RX0 + RW - 70} y={BOT_Y + 64} text="time's up" color={INK} o={env(T, K.timesUp, 0.3, K.fires + 0.8, 0.5)} />
                  </g>
                );
              })()}
              {/* the failure channel */}
              {(() => {
                const lane = env(T, K.failure - 0.4, 0.5, K.at5 + 0.1, 0.5);
                if (lane <= 0.01) return null;
                const drop = win(T, K.failure, 0.9, ease.pop);
                const bx = headX(0.4);
                return (
                  <g opacity={lane}>
                    <rect x={RX0} y={BOT_Y - RH / 2} width={RW} height={RH} rx={RH / 2} fill={RED} opacity={0.08} stroke={RED} strokeWidth={3} strokeDasharray="12 9" />
                    <Label x={RX0 + 26} y={BOT_Y + 9} text="failure" fs={26} color={RED_TXT} anchor="start" />
                    <g transform={`translate(${bx} ${lerp(TOP_Y, BOT_Y, drop)})`} opacity={clamp(drop * 3)}>
                      <rect x={-116} y={-27} width={232} height={54} rx={12} fill="#2a0f12" stroke={RED} strokeWidth={3.5} />
                      <text x={0} y={9} fill={RED_TXT} fontSize={26} fontFamily={MONO} fontWeight={700} textAnchor="middle">
                        TimeoutError
                      </text>
                    </g>
                    <Label x={RX0 + RW - 230} y={BOT_Y + 9} text="E | TimeoutError" fs={26} mono color={INK} o={win(T, K.typed, 0.45)} />
                    {(() => {
                      const u = win(T, K.exception, 0.5);
                      if (u <= 0.01) return null;
                      const lx = RX0 + RW - 50;
                      return (
                        <g opacity={u}>
                          <path d={`M${lx + 6} ${BOT_Y - 26} L${lx - 12} ${BOT_Y + 4} L${lx} ${BOT_Y + 4} L${lx - 8} ${BOT_Y + 28} L${lx + 14} ${BOT_Y - 4} L${lx + 2} ${BOT_Y - 4} Z`} fill={AMBER} />
                          <Cross x={lx} y={BOT_Y} size={46} color={RED} w={5} u={win(T, K.exception + 0.3, 0.4)} />
                        </g>
                      );
                    })()}
                  </g>
                );
              })()}
              {/* the timeout, written large */}
              <Label x={720} y={98} text="timeout" fs={30} color={DIM} o={env(T, K.timeout, 0.4, K.at5 + 0.2, 0.5)} />
              <Label x={720} y={166} text="2 seconds" fs={64} color={INK} weight={800} o={env(T, K.two, 0.4, K.at5 + 0.2, 0.5)} />
            </g>
          )}
        </g>
      )}

      {/* ───────── lines 5 to 10: the close-up of the call ───────── */}
      {close > 0.001 && (
        <g opacity={close}>
          {/* cleanup lane (line 8) and its return in the summary (line 10) */}
          {(() => {
            const o = Math.max(env(T, K.cleanup - 0.3, 0.6, K.at9 - 0.3, 0.5), win(T, K.registered - 0.1, 0.6));
            if (o <= 0.01) return null;
            const summary = T > K.at10;
            const r1 = win(T, K.release, 0.8, ease.linear);
            const r2 = win(T, K.roll, 0.8, ease.linear);
            const ly = 462;
            return (
              <g opacity={o}>
                <rect x={BX0} y={ly - 32} width={BW} height={64} rx={32} fill={GREEN} opacity={0.07} stroke={GREEN} strokeWidth={3} strokeDasharray="12 9" />
                {!summary && (
                  <>
                    <text x={BX0 + 28} y={ly + 9} fill={GREEN_TXT} fontSize={26} fontFamily={MONO} fontWeight={700}>
                      onInterrupt
                    </text>
                    {[
                      { x: 560, w: 300, t: 'release connection', u: r1, at: K.release },
                      { x: 900, w: 220, t: 'roll back', u: r2, at: K.roll },
                    ].map((b, k) => {
                      const bo = win(T, b.at - 0.2, 0.3);
                      if (bo <= 0.01) return null;
                      return (
                        <g key={k} opacity={bo}>
                          <rect x={b.x - b.w / 2} y={ly - 22} width={b.w} height={44} rx={10} fill="#0d1a12" stroke={GREEN} strokeWidth={2.5} />
                          <rect x={b.x - b.w / 2} y={ly - 22} width={b.w * b.u} height={44} rx={10} fill={GREEN} opacity={0.4} />
                          <text x={b.x} y={ly + 8} fill={INK} fontSize={23} fontFamily={UI} fontWeight={700} textAnchor="middle">
                            {b.t}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
                {summary && <Label x={640} y={ly + 9} text="registered cleanup runs" fs={26} color={GREEN_TXT} />}
              </g>
            );
          })()}

          {/* the bar itself */}
          <Bar x0={BX0} y={BY} w={BW} h={BH} fill={fill} sheen={red > 0.5 ? undefined : sheenMain} o={1 - red} glow={bump(T, K.aggressively, 1.4)} />
          {red > 0.01 && <Bar x0={BX0} y={BY} w={BW} h={BH} fill={fill} tone="red" o={red} />}
          {/* reply greys out when the fiber shuts down */}
          {greyReply > 0.01 && <rect x={sx(0.7)} y={BY - BH / 2} width={sx(1) - sx(0.7)} height={BH} rx={BH / 2} fill="#0a0e15" opacity={0.6 * greyReply} />}

          {/* segment dividers and names */}
          {segs.map((sg, k) => {
            const o = segO * (sg.o ?? 1) * (k === 4 ? 1 - 0.55 * greyReply : 1);
            const x = sx(sg.a);
            return (
              <g key={k} opacity={o}>
                {k > 0 && <line x1={x} y1={BY - BH / 2 + 6} x2={x} y2={BY + BH / 2 - 6} stroke="#e6f4f2" strokeWidth={2.5} opacity={0.55} />}
                <Label x={sx((sg.a + sg.b) / 2)} y={BY + 9} text={sg.label} fs={26} color={INK} />
              </g>
            );
          })}
          <Label x={BX0 + BW - 4} y={BY + BH / 2 + 34} text="step sizes: a sketch" fs={20} color={DIM} anchor="end" o={segO * (1 - win(T, K.cleanup - 0.6, 0.5))} />

          {/* mid payment write: the head glows; kill it here and the write cracks */}
          {(() => {
            const g = env(T, K.mid, 0.4, K.marked, 0.4);
            const c = env(T, K.halfway + 0.3, 0.4, K.marked - 0.3, 0.4);
            const x = sx(0.37);
            return (
              <g>
                {g > 0.01 && <circle cx={x} cy={BY} r={60} fill="#ffffff" opacity={0.12 * g} />}
                {c > 0.01 && (
                  <g opacity={c}>
                    <path d={`M${x - 6} ${BY - 50} L${x + 10} ${BY - 22} L${x - 8} ${BY - 2} L${x + 12} ${BY + 20} L${x - 2} ${BY + 50}`} fill="none" stroke={RED} strokeWidth={5} strokeLinejoin="round" />
                    <path d={`M${x + 10} ${BY - 22} L${x + 34} ${BY - 30}`} fill="none" stroke={RED} strokeWidth={3.5} />
                    <path d={`M${x - 8} ${BY - 2} L${x - 32} ${BY + 8}`} fill="none" stroke={RED} strokeWidth={3.5} />
                    <Tag x={x} y={BY + 88} text="half-written = corrupt money" color={RED_TXT} fs={24} o={win(T, K.corrupt, 0.4)} />
                  </g>
                )}
              </g>
            );
          })()}

          {/* the armour of the critical section */}
          {armour > 0.01 && (
            <g opacity={armour}>
              {(wnd > 0.01 ? [[0.24, b2], [b3, 0.7]] : [[0.24, 0.7]]).map(([a, b], k) => {
                const x = sx(a);
                const w = sx(b) - x;
                const cx = x + w / 2;
                return (
                  <g key={k} transform={`translate(${cx} ${BY}) scale(${armourExpand}) translate(${-cx} ${-BY})`}>
                    <rect x={x - 4} y={BY - BH / 2 - 10} width={w + 8} height={BH + 20} rx={18} fill={AMBER} opacity={0.12} />
                    <rect x={x - 4} y={BY - BH / 2 - 10} width={w + 8} height={BH + 20} rx={18} fill="none" stroke={AMBER} strokeWidth={7} />
                    {Array.from({ length: Math.max(1, Math.floor(w / 46)) }, (_, i) => (
                      <g key={i}>
                        <circle cx={x + 18 + i * 46} cy={BY - BH / 2 - 10} r={3.5} fill="#fff1c2" />
                        <circle cx={x + 18 + i * 46} cy={BY + BH / 2 + 10} r={3.5} fill="#fff1c2" />
                      </g>
                    ))}
                  </g>
                );
              })}
              <Shield x={sx(0.46)} y={BY - BH / 2 - 14} s={1.1} o={1 - wnd} />
              <Label x={sx(0.46)} y={BY + BH / 2 + 44} text="uninterruptible" fs={30} color={AMBER_TXT} o={(1 - armourGone) * (T < K.at9 ? 1 : 0)} />
              <Label x={sx(0.46)} y={BY + BH / 2 + 44} text="uninterruptibleMask" fs={28} mono color={AMBER_TXT} o={T > K.at9 ? env(T, K.mask, 0.4, K.at10 - 0.3, 0.4) : 0} />
              <Label x={sx(0.46)} y={BY + BH / 2 + 44} text="critical sections finish" fs={28} color={AMBER_TXT} o={win(T, K.critical, 0.4)} />
            </g>
          )}
          {/* committed */}
          {(() => {
            const u = win(T, K.commits, 0.45, ease.pop);
            const o = u * (1 - win(T, K.at9, 0.5));
            if (o <= 0.01) return null;
            return (
              <g opacity={clamp(o)}>
                <circle cx={sx(0.7) - 30} cy={BY - BH / 2 - 4} r={22} fill="#0b3d1a" stroke={GREEN} strokeWidth={3} />
                <Check x={sx(0.7) - 30} y={BY - BH / 2 - 4} size={18} u={clamp(u)} color={GREEN_TXT} />
                <Tag x={sx(0.6)} y={BY - BH / 2 - 52} text="write commits" color={GREEN_TXT} fs={24} o={1 - win(T, K.cleanup, 0.4)} />
              </g>
            );
          })()}

          {/* the window of line 9 */}
          {wnd > 0.01 && (
            <g opacity={clamp(wnd * 2 - 1)}>
              <path d={`M${sx(b2) + 4} ${BY - BH / 2 - 26} L${sx(b2) + 4} ${BY - BH / 2 - 40} L${sx(b3) - 4} ${BY - BH / 2 - 40} L${sx(b3) - 4} ${BY - BH / 2 - 26}`} fill="none" stroke={GREEN} strokeWidth={4} opacity={win(T, K.restores, 0.6, ease.draw)} />
              <Tag x={sx((b2 + b3) / 2)} y={BY - BH / 2 - 70} text="cancellable" color={GREEN_TXT} fs={24} o={win(T, K.restores + 0.4, 0.4)} />
            </g>
          )}
          {ghostO > 0.01 && (
            <g opacity={ghostO}>
              <Ball g={G} x={sx(0.48)} y={lerp(100, BY, ghostU)} r={15} tone="red" glow={0.6} />
              {ghostU > 0.95 && <rect x={sx(b2)} y={BY - BH / 2} width={sx(b3) - sx(b2)} height={BH} fill={RED} opacity={0.25 * ghostO} />}
            </g>
          )}

          {/* the interrupt: hovers, bounces off the armour, parks at the boundary, proceeds */}
          {orb.o > 0.01 && T > K.at5 && (
            <g>
              {parkPulse > 0 && <circle cx={orb.x} cy={orb.y} r={30 + 10 * parkPulse} fill={RED} opacity={0.15 + 0.15 * parkPulse} />}
              <Ball g={G} x={orb.x} y={orb.y} r={orb.r} tone="red" o={orb.o} glow={0.8} />
              <Tag x={orb.x - 34} y={orb.y} anchor="end" text="interrupt" color={RED_TXT} fs={24} o={orb.o * (1 - win(T, K.parks - 0.3, 0.3))} />
              <Tag x={orb.x + 34} y={orb.y} anchor="start" text="parked at the boundary" color={RED_TXT} fs={24} o={orb.o * env(T, K.parks + 0.2, 0.4, K.parked + 0.3, 0.3)} />
            </g>
          )}
          <Tag x={sx(0.7) + 30} y={BY - BH / 2 - 52} anchor="start" text="interrupt proceeds" color={RED_TXT} fs={24} o={env(T, K.proceeds, 0.4, K.cleanup + 0.6, 0.4)} />

          {/* negotiated stop, not a bullet */}
          {(() => {
            const o = env(T, K.negotiated - 0.1, 0.4, K.at9, 0.4);
            if (o <= 0.01) return null;
            const b = win(T, K.bullet, 0.4);
            return (
              <g opacity={o}>
                <Tag x={470} y={130} text="✓ a negotiated stop" color={GREEN_TXT} fs={28} />
                <g opacity={b} transform="translate(820 130) scale(1.5)">
                  <path d="M-34 -12 L14 -12 Q38 -12 44 0 Q38 12 14 12 L-34 12 Z" fill="#8a96a8" />
                  <rect x={-40} y={-14} width={10} height={28} rx={2} fill="#5b6779" />
                  <Cross x={4} y={0} size={46} color={RED} w={5} u={win(T, K.bullet + 0.2, 0.4)} />
                </g>
              </g>
            );
          })()}

          {/* the contract */}
          {[0.24, 0.7].map((f, k) => {
            const u = win(T, K.between + k * 0.3, 0.5, ease.pop);
            if (u <= 0.01) return null;
            const x = sx(f);
            return (
              <g key={k} opacity={clamp(u)}>
                <path d={`M${x - 14} ${BY - BH / 2 - 34} L${x + 14} ${BY - BH / 2 - 34} L${x} ${BY - BH / 2 - 12} Z`} fill={TEAL_HI} />
                <line x1={x} y1={BY - BH / 2 - 8} x2={x} y2={BY + BH / 2 + 8} stroke={TEAL_HI} strokeWidth={4} />
              </g>
            );
          })}
          <Tag x={sx(0.46)} y={BY - BH / 2 - 52} text="cancel between steps" color={TEAL_TXT} fs={24} o={win(T, K.between + 0.4, 0.4)} />
          <Tag x={sx(0.86)} y={BY + BH / 2 + 38} text="retry? only if safe to repeat" color={AMBER_TXT} fs={24} o={win(T, K.retry, 0.45)} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
