// The wasm-vm Proof Loop, chapter 4: the rail bends into a ring of six stations. The refuted card becomes a work
// order and laps it again from the top, carrying the critic's report; QUEUE.md shows it with a "!"; E3-T14 went round
// three times; each verified lap leaves pegs in the cheap gates at the front, and the ring ratchets tighter.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BAD, CLAIM, CRITIC, Check, ClaimBubble, CodeLines, Cross, DIM, Defs, ExampleTag, FONT, GOOD, Gear, Glow, HALO, INK,
  Lock, MONO, Peg, Stamp, TEAL, TEAL_HI, TaskCard, Token, Txt, WORKER, bump, clamp, lerp, mix, smooth, stag, typed,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const ID = 'wasm-vm-loop-4';

// ---------------------------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------------------------
const RC = { x: 430, y: 312 };
const R = 176;
const BAND = 30;
const rad = (deg: number) => (deg * Math.PI) / 180;
const onRing = (deg: number, r = R): Pt => ({ x: RC.x + Math.cos(rad(deg)) * r, y: RC.y + Math.sin(rad(deg)) * r });

const STATIONS = [
  { a: -50, name: 'fmt + clippy', color: '#9aa8bd' },
  { a: -5, name: 'tests', color: '#9aa8bd' },
  { a: 40, name: 'free runs', color: WORKER },
  { a: 88, name: 'record', color: BAD },
  { a: 140, name: 'attack', color: CRITIC },
  { a: 200, name: 'back to the top', color: BAD },
];
const ATTACK = 140;
const TOP = -90;
const RIGHT_X = 790; // the right column starts here
const COL_C = 1000; // and is centred here

// the straight rail the ring bends from
const LINE_Y = 312;
const LINE_X0 = 120;
const LINE_X1 = 1160;
const ringPoint = (u: number, bend: number): Pt => {
  const a = TOP + 360 * u;
  const c = onRing(a);
  const l = { x: LINE_X0 + (LINE_X1 - LINE_X0) * u, y: LINE_Y };
  // bend: 0 straight, 1 closed ring
  return { x: lerp(l.x, c.x, bend), y: lerp(l.y, c.y, bend) };
};

// the pegs: on the inside of the band along the cheap gates at the front
const PEG_SLOTS = Array.from({ length: 22 }, (_, i) => -86 + i * 4);
const PEG_ORDER = [10, 4, 16, 1, 13, 7, 19, 3, 11, 0, 15, 6, 20, 9, 2, 17, 5, 12, 21, 8, 14, 18];

// ---------------------------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fin = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const fout = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: a work order; the pipeline becomes a ring
  const card = ch('card');
  const order = ch('order');
  const flip = ch('flip');
  const rail = ch('rail');
  const bend = ch('bend');
  fin(card, 0, 0.4);
  fin(order, voice.on(0, 'work order') - 0.1, 0.5, ease.pop);
  tl.tween(flip, 1, { at: voice.on(0, 'flips') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(rail, 1, { at: 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(bend, 1, { at: voice.on(0, 'becomes'), dur: 1.4, ease: ease.move });

  // line 1: from the top, a full new lap
  const toRing = ch('toRing');
  const theta = tl.channel('theta', TOP);
  const startLbl = ch('startLbl');
  const shortcut = ch('shortcut');
  const patch = ch('patch');
  const lapLbl = ch('lapLbl');
  const lapStart = voice.on(1, 'so failure');
  const lighting = ch('lighting');
  const lightOn = (a: number, b: number) => {
    tl.tween(lighting, 1, { at: a, dur: 0.2, ease: ease.linear });
    tl.tween(lighting, 0, { at: b, dur: 0.3, ease: ease.linear });
  };
  fout(order, voice.at(1) - 0.2, 0.4);
  tl.tween(toRing, 1, { at: voice.on(1, 'starts over') - 0.2, dur: 0.8, ease: ease.move });
  fin(startLbl, voice.on(1, 'starts over') - 0.1, 0.5);
  fin(shortcut, voice.on(1, 'not from'), 0.7, ease.draw);
  fin(patch, voice.on(1, 'A fix') - 0.1, 0.5, ease.pop);
  tl.tween(theta, TOP + 360, { at: lapStart, dur: voice.after(1, 'lap') - lapStart, ease: ease.move });
  fin(lapLbl, voice.on(1, 'a full new lap') - 0.1, 0.5);
  lightOn(lapStart, voice.after(1, 'lap') + 0.1);
  const clear1 = voice.end(1) + 0.3;
  fout(startLbl, clear1, 0.4);
  fout(shortcut, clear1, 0.4);
  fout(patch, clear1, 0.4);
  fout(lapLbl, clear1, 0.4);

  // line 2: the report rides along
  const report = ch('report');
  const rows = ch('rows'); // 0..4
  const fill = ch('fill'); // 0..2
  fin(report, voice.on(2, 'The critic report') - 0.1, 0.6);
  tl.tween(rows, 4, { at: voice.on(2, 'report') , dur: 1.6, ease: ease.linear });
  tl.tween(fill, 1, { at: voice.on(2, 'exact predictions') - 0.2, dur: 0.9, ease: ease.linear });
  tl.tween(fill, 2, { at: voice.on(2, 'exact hunks') - 0.2, dur: 0.9, ease: ease.linear });
  tl.tween(theta, TOP + 720, { at: voice.on(2, 'rides'), dur: voice.end(2) - voice.on(2, 'rides') + 0.6, ease: ease.move });
  lightOn(voice.on(2, 'rides'), voice.end(2) + 0.6);
  fout(report, voice.end(2) + 0.4, 0.5);

  // line 3: QUEUE.md, in the open
  const queue = ch('queue');
  const rebuild = ch('rebuild');
  const bang = ch('bang');
  const locks = ch('locks');
  fin(queue, voice.at(3) + 0.2, 0.6);
  tl.tween(rebuild, 1, { at: voice.on(3, 'regenerates') - 0.1, dur: 1.2, ease: ease.linear });
  fin(bang, voice.on(3, 'exclamation') - 0.2, 0.4, ease.pop);
  tl.tween(locks, 1, { at: voice.on(3, 'blocking') - 0.1, dur: 1.0, ease: ease.linear });
  fout(queue, voice.end(3) + 0.3, 0.5);

  // line 4: E3-T14 went around three times
  const t14 = ch('t14');
  const laps = ch('laps'); // 0..3
  const ev1 = ch('ev1');
  const ev2 = ch('ev2');
  fin(t14, voice.on(4, 'networking') - 0.1, 0.5);
  tl.tween(laps, 3, { at: voice.on(4, 'went around'), dur: voice.on(4, 'its evidence') - voice.on(4, 'went around') + 0.2, ease: ease.linear });
  tl.tween(theta, TOP + 720 + 1080, { at: voice.on(4, 'went around'), dur: voice.on(4, 'its evidence') - voice.on(4, 'went around') + 0.2, ease: ease.linear });
  lightOn(voice.on(4, 'went around'), voice.on(4, 'its evidence') + 0.2);
  fin(ev1, voice.on(4, 'lap two') - 0.1, 0.5);
  fin(ev2, voice.on(4, 'version three') - 0.1, 0.5);
  fout(ev1, voice.end(4) + 0.4, 0.5);
  fout(ev2, voice.end(4) + 0.4, 0.5);

  // line 5: the critic runs out of ways to break it
  const walk = ch('walk');
  const lower = ch('lower');
  const vStamp = ch('vStamp');
  const vTag = ch('vTag');
  const notWorker = ch('notWorker');
  tl.tween(walk, 1, { at: voice.at(5), dur: voice.on(5, 'Verified') - voice.at(5) - 0.3, ease: ease.linear });
  tl.tween(theta, TOP + 2160, { at: voice.at(5), dur: voice.on(5, 'Verified') - voice.at(5), ease: ease.move });
  lightOn(voice.at(5), voice.on(5, 'Verified'));
  fin(lower, voice.on(5, 'claim') - 0.1, 0.6);
  tl.tween(vStamp, 1, { at: voice.on(5, 'Verified') - 0.1, dur: 0.6, ease: ease.enter });
  fin(notWorker, voice.on(5, 'worker') - 0.1, 0.5, ease.pop);
  fin(vTag, voice.on(5, 'it is the attacker') - 0.1, 0.5);
  const clear5 = voice.end(5) + 0.3;
  for (const c of [t14, laps, vStamp, vTag, notWorker, card]) fout(c, clear5, 0.6);

  // line 6: the critic promotes artifacts into the front gates
  const items = ch('items'); // 0..4
  const critic6 = ch('critic6');
  fin(critic6, voice.on(6, 'The critic') - 0.1, 0.5, ease.pop);
  const snap = ch('snap');
  const pegN = ch('pegN');
  tl.tween(items, 1, { at: voice.on(6, 'committed tests') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(items, 2, { at: voice.on(6, 'golden') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(items, 3, { at: voice.on(6, 'fuzz') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(items, 4, { at: voice.on(6, 'standing') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(snap, 1, { at: voice.on(6, 'deposited') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(pegN, 4, { at: voice.on(6, 'deposited') + 0.9, dur: 0.3, ease: ease.linear });
  fout(critic6, voice.end(6) + 0.3, 0.5);

  // line 7: stricter every time; the next worker meets every trap
  const strict = ch('strict');
  const card2 = ch('card2');
  const theta2 = tl.channel('theta2', TOP - 30);
  const gear = ch('gear');
  const click = ch('click');
  tl.tween(pegN, 14, { at: voice.on(7, 'stricter') - 0.2, dur: 1.8, ease: ease.linear });
  fin(strict, voice.on(7, 'stricter') - 0.1, 0.5);
  fin(card2, voice.on(7, 'The next') - 0.1, 0.5, ease.pop);
  tl.tween(theta2, -2, { at: voice.on(7, 'faces'), dur: voice.after(7, 'set') - voice.on(7, 'faces'), ease: ease.linear });
  fin(gear, voice.on(7, 'That compounding') - 0.4, 0.4);
  tl.tween(click, 1, { at: voice.on(7, 'compounding') - 0.05, dur: 0.35, ease: ease.pop });

  // line 8: refuted, rework, re-record, re-attack; the question
  const words = ch('words'); // 0..4
  const bubble = ch('bubble');
  fout(strict, voice.at(8) - 0.2, 0.4);
  const itemsOut = ch('itemsOut');
  fin(itemsOut, voice.at(8) - 0.4, 0.4);
  fout(card2, voice.at(8) - 0.2, 0.4);
  const W8 = ['Refuted', 'rework', 're-record', 're-attack'];
  W8.forEach((w, i) => {
    tl.tween(words, i + 1, { at: voice.on(8, w) - 0.05, dur: 0.35, ease: ease.enter });
    tl.tween(click, i + 2, { at: voice.on(8, w) - 0.05, dur: 0.35, ease: ease.pop });
    tl.tween(pegN, 14 + (i + 1) * 2, { at: voice.on(8, w) - 0.05, dur: 0.35, ease: ease.linear });
  });
  tl.tween(pegN, 22, { at: voice.on(8, 'ratchets') - 0.05, dur: 0.5, ease: ease.linear });
  tl.tween(click, 6, { at: voice.on(8, 'ratchets') - 0.05, dur: 0.35, ease: ease.pop });
  tl.tween(bubble, 1, { at: voice.on(8, 'One question') - 0.1, dur: 0.8, ease: ease.enter });

  return {
    tl, life, card, order, flip, rail, bend, toRing, theta, startLbl, shortcut, patch, lapLbl, report, rows, fill, queue,
    rebuild, bang, locks, t14, laps, ev1, ev2, walk, lower, vStamp, vTag, notWorker, items, snap, pegN, strict, card2,
    theta2, gear, click, words, bubble, lapStart, lighting, itemsOut, critic6,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------
function ItemIcon({ kind, x, y, k = 1 }: { kind: number; x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      {kind === 0 && (
        <g>
          <path d="M-7,-18V10A7,7 0 0 0 7,10V-18" fill="none" stroke={GOOD} strokeWidth={3.5} />
          <path d="M-7,0V10A7,7 0 0 0 7,10V0Z" fill={GOOD} />
          <path d="M-11,-18H11" stroke={GOOD} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      )}
      {kind === 1 && (
        <g>
          <circle r={16} fill="#15524f" stroke={TEAL} strokeWidth={3} />
          <circle r={5} fill={TEAL_HI} />
          <circle cx={-8} cy={-6} r={3} fill={HALO} />
          <circle cx={8} cy={-6} r={3} fill={HALO} />
          <circle cx={0} cy={10} r={3} fill={HALO} />
        </g>
      )}
      {kind === 2 && (
        <g>
          <path d="M0,-16C12,-8 12,8 0,16C-12,8 -12,-8 0,-16Z" fill="#c9a35a" stroke={HALO} strokeWidth={2} />
          <path d="M0,-12V12" stroke={HALO} strokeWidth={2} />
        </g>
      )}
      {kind === 3 && (
        <g>
          <path d="M-8,18V-18" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <path d="M-8,-18H14L8,-10L14,-2H-8Z" fill={CRITIC} />
        </g>
      )}
    </g>
  );
}
const ITEMS = ['committed tests', 'golden traces', 'fuzz seeds', 'verify targets'];

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);

  const card = g(scene.card);
  const order = g(scene.order);
  const flip = g(scene.flip);
  const rail = g(scene.rail);
  const bend = g(scene.bend);
  const toRing = g(scene.toRing);
  const theta = g(scene.theta);
  const startLbl = g(scene.startLbl);
  const shortcut = g(scene.shortcut);
  const patch = g(scene.patch);
  const lapLbl = g(scene.lapLbl);
  const report = g(scene.report);
  const rows = g(scene.rows);
  const fill = g(scene.fill);
  const queue = g(scene.queue);
  const rebuild = g(scene.rebuild);
  const bang = g(scene.bang);
  const locks = g(scene.locks);
  const t14 = g(scene.t14);
  const laps = g(scene.laps);
  const ev1 = g(scene.ev1);
  const ev2 = g(scene.ev2);
  const walk = g(scene.walk);
  const lower = g(scene.lower);
  const vStamp = g(scene.vStamp);
  const vTag = g(scene.vTag);
  const notWorker = g(scene.notWorker);
  const items = g(scene.items);
  const snap = g(scene.snap);
  const pegN = g(scene.pegN);
  const strict = g(scene.strict);
  const card2 = g(scene.card2);
  const theta2 = g(scene.theta2);
  const gear = g(scene.gear);
  const click = g(scene.click);
  const words = g(scene.words);
  const bubble = g(scene.bubble);

  // ---- the ring (bending from the rail) ----
  const ringOp = rail;
  const bendU = smooth(bend);
  const N = 72;
  let ringD = '';
  for (let i = 0; i <= N; i++) {
    const p = ringPoint((i / N) * rail, bendU);
    ringD += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  const stationPos = (a: number): Pt => ringPoint((a - TOP) / 360, bendU);
  const ringDone = bendU > 0.98;

  // which stations are lit: during the lap of line 1 and the laps of line 4, as the card passes
  const lit = STATIONS.map((st) => {
    const rel = (((theta - TOP) % 360) + 360) % 360;
    const at = (((st.a - TOP) % 360) + 360) % 360;
    const d = rel - at;
    const on = g(scene.lighting) * (toRing > 0.5 ? 1 : 0);
    return on > 0 && d > -6 && d < 40 ? on * clamp(1 - Math.abs(d - 8) / 32) : 0;
  });

  // ---- the card ----
  const cardRing = onRing(theta);
  const bigCard = { x: COL_C, y: 188 };
  const cx = lerp(bigCard.x, cardRing.x, smooth(toRing));
  const cy = lerp(bigCard.y, cardRing.y, smooth(toRing)) - 40 * bump(toRing);
  const ck = lerp(1, 0.78, smooth(toRing));
  const status = flip > 0.5 ? 'in progress' : 'refuted';
  const title = t14 > 0.5 ? 'E3-T14' : 'TASK';

  // the report's tether
  const repBox = { x0: RIGHT_X, y0: 120, x1: 1210, y1: 470 };

  // pegs
  const pegEls = [];
  const pegCount = Math.floor(pegN);
  const pegGrow = 1 + 0.12 * Math.floor(click);
  for (let k = 0; k < Math.min(PEG_ORDER.length, Math.ceil(pegN)); k++) {
    const a = PEG_SLOTS[PEG_ORDER[k]];
    const p = onRing(a, R - BAND / 2 - 2);
    const u = k < pegCount ? 1 : pegN - pegCount;
    const flash = card2 > 0.01 ? clamp(1 - Math.abs(theta2 - a) / 10) : 0;
    pegEls.push(<Peg key={k} x={p.x} y={p.y} h={(20 + 6 * ((k * 7) % 3)) * pegGrow * smooth(u)} angle={a - 90 + 180} color={mix(GOOD, '#ffffff', flash * 0.6)} />);
  }

  // the critic walking round the ring in line 5
  const walkA = TOP + 360 * walk;
  const critOn = onRing(walkA, R + 62);
  const critEnd = { x: 1120, y: 420 };
  const critP = walk > 0 ? (lower > 0 ? { x: lerp(critOn.x, critEnd.x, smooth(lower)), y: lerp(critOn.y, critEnd.y, smooth(lower)) } : critOn) : critOn;
  const critOp = walk > 0.001 ? clamp(walk * 8) * (1 - clamp((s.t - (voice.end(5) + 0.3)) / 0.6)) : 0;

  return (
    <Camera {...CAMERA_HOME}>
      <Defs id={ID} />
      <Glow id={ID} x={RC.x} y={RC.y} r={520} tone="stage" />

      {/* the ring */}
      {ringOp > 0.01 && (
        <g>
          <path d={ringD + (ringDone ? 'Z' : '')} fill="none" stroke={TEAL} strokeOpacity={0.14} strokeWidth={BAND + 26} strokeLinejoin="round" />
          <path d={ringD + (ringDone ? 'Z' : '')} fill="none" stroke="#24384a" strokeWidth={BAND} strokeLinejoin="round" />
          <path d={ringD + (ringDone ? 'Z' : '')} fill="none" stroke={TEAL} strokeOpacity={0.7} strokeWidth={2.5} strokeDasharray="6 14" strokeDashoffset={-life * 22} />
          {/* the front thickens as pegs pile up */}
          {pegN > 0.01 && ringDone && (
            <path
              d={`M${onRing(-88).x},${onRing(-88).y}A${R},${R} 0 0 1 ${onRing(-2).x},${onRing(-2).y}`}
              fill="none"
              stroke={GOOD}
              strokeOpacity={0.25}
              strokeWidth={BAND + Math.min(24, pegN * 1.1)}
            />
          )}
          {STATIONS.map((st, i) => {
            const p = stationPos(st.a);
            const a = st.a * bendU + 90 * (1 - bendU) - 0;
            const op = clamp(rail * 3 - 1);
            const glow = lit[i];
            const lp = ringDone ? onRing(st.a, R + 44) : { x: p.x, y: p.y + 52 };
            const anchor = ringDone ? (Math.cos(rad(st.a)) > 0.3 ? 'start' : Math.cos(rad(st.a)) < -0.3 ? 'end' : 'middle') : 'middle';
            return (
              <g key={i} opacity={op}>
                {glow > 0.01 && <circle cx={p.x} cy={p.y} r={34} fill={st.color} opacity={0.35 * glow} />}
                <g transform={`translate(${p.x},${p.y}) rotate(${a})`}>
                  <rect x={-6} y={-BAND / 2 - 8} width={12} height={BAND + 16} rx={4} fill={mix(st.color, '#ffffff', glow * 0.5)} stroke={HALO} strokeWidth={2} />
                </g>
                <Txt x={lp.x} y={lp.y + 9} size={26} anchor={anchor} color={glow > 0.3 ? mix(st.color, '#ffffff', 0.4) : st.color === '#9aa8bd' ? INK : st.color} weight={700}>
                  {st.name}
                </Txt>
              </g>
            );
          })}
          {/* the arrow back to the top */}
          {ringDone && (
            <path d={`M${onRing(-98, R).x - 10},${onRing(-98, R).y - 12}l14,12l-14,12`} fill="none" stroke={BAD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          )}
        </g>
      )}

      {/* line 1: no shortcut back to where it failed */}
      {shortcut > 0.01 && (
        <g opacity={shortcut}>
          <path d={`M${onRing(TOP).x},${onRing(TOP).y + 20}Q${RC.x - 40},${RC.y} ${onRing(ATTACK).x + 16},${onRing(ATTACK).y - 14}`} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={3.5} strokeDasharray="7 7" pathLength={1} />
          <Cross x={onRing(ATTACK).x} y={onRing(ATTACK).y} s={16} opacity={1} width={6} />
          <Cross x={RC.x - 22} y={RC.y - 10} s={28} opacity={clamp(shortcut * 2 - 1)} />
        </g>
      )}
      {patch > 0.01 && (
        <g opacity={patch}>
          <g transform={`translate(${onRing(40, R - 70).x},${onRing(40, R - 70).y}) rotate(-20)`}>
            <rect x={-26} y={-14} width={52} height={28} rx={6} fill="#d8c48a" stroke={HALO} strokeWidth={2} />
            <path d="M-14,-6h28M-14,4h20" stroke="#5b4e2a" strokeWidth={3} />
          </g>
        </g>
      )}
      <Txt x={COL_C} y={280} size={40} color={TEAL_HI} weight={800} opacity={startLbl * (1 - shortcut)}>
        start over
      </Txt>
      {shortcut > 0.01 && (
        <g opacity={shortcut * (1 - lapLbl)}>
          <Txt x={COL_C} y={260} size={36} color={INK} weight={700}>
            no patching in place
          </Txt>
          <Txt x={COL_C} y={320} size={28} color={DIM} opacity={patch}>
            a mid-way fix never
          </Txt>
          <Txt x={COL_C} y={356} size={28} color={DIM} opacity={patch}>
            re-earned the earlier gates
          </Txt>
        </g>
      )}
      <Txt x={COL_C} y={280} size={40} color={TEAL_HI} weight={800} opacity={lapLbl}>
        a full new lap
      </Txt>

      {/* line 2: the critic's report */}
      {report > 0.01 && (
        <g opacity={report}>
          <line x1={cx} y1={cy} x2={repBox.x0} y2={repBox.y0 + 60} stroke={CRITIC} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.8} />
          <rect x={repBox.x0} y={repBox.y0} width={repBox.x1 - repBox.x0} height={repBox.y1 - repBox.y0} rx={14} fill={`url(#${ID}-page)`} stroke={CRITIC} strokeWidth={2.5} />
          <text x={repBox.x0 + 20} y={repBox.y0 + 38} fontFamily={FONT} fontSize={26} fontWeight={800} fill={CRITIC}>
            the critic’s report
          </text>
          {[
            { k: 'prediction', v: 'x5 = 0xffff_ffff_ffff_ff00', f: 1 },
            { k: 'observed value', v: '0x0000_0000_ffff_ff00', f: 1 },
            { k: 'citation', v: 'trace line 91442 · src/bus.rs:141-158', f: 2 },
            { k: 'one-sentence demand', v: '', f: 9 },
          ].map((r, i) => {
            const u = clamp(rows - i);
            if (u <= 0) return null;
            const y = repBox.y0 + 82 + i * 74;
            const fu = r.f === 9 ? 0 : clamp(fill - (r.f - 1));
            return (
              <g key={i} opacity={u}>
                <text x={repBox.x0 + 20} y={y} fontFamily={FONT} fontSize={24} fontWeight={700} fill={DIM}>
                  {r.k}
                </text>
                {r.v ? (
                  <text x={repBox.x0 + 20} y={y + 32} fontFamily={MONO} fontSize={r.v.length > 26 ? 20 : 23} fontWeight={700} fill={i === 1 ? BAD : INK}>
                    {typed(r.v, fu)}
                  </text>
                ) : (
                  <CodeLines x={repBox.x0 + 20} y={y + 24} w={330} lines={1} thick={9} color="#5c6b80" />
                )}
              </g>
            );
          })}
          <ExampleTag x={repBox.x1} y={repBox.y1 + 26} anchor="end" text="EXAMPLE FROM CHAPTER 3" opacity={clamp(fill * 2)} />
        </g>
      )}

      {/* line 3: QUEUE.md */}
      {queue > 0.01 && (
        <g opacity={queue} transform={`translate(${(1 - queue) * 40},0)`}>
          <rect x={RIGHT_X} y={110} width={420} height={370} rx={14} fill={`url(#${ID}-page)`} stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <text x={RIGHT_X + 20} y={150} fontFamily={MONO} fontSize={26} fontWeight={700} fill={INK}>
            tasks/QUEUE.md
          </text>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = 196 + i * 46;
            const re = clamp(rebuild * 7 - i);
            const isBang = i === 2;
            const dep = i >= 3;
            return (
              <g key={i}>
                {isBang && bang > 0.01 && <rect x={RIGHT_X + 10} y={y - 24} width={400} height={38} rx={8} fill={BAD} opacity={0.18 * bang} />}
                <g opacity={dep ? 1 - 0.5 * locks : 1}>
                  {isBang && bang <= 0.5 ? (
                    <rect x={RIGHT_X + 28} y={y - 14} width={22} height={22} rx={4} fill="none" stroke={DIM} strokeWidth={2.5} />
                  ) : null}
                  {isBang ? (
                    <text x={RIGHT_X + 24} y={y + 4} fontFamily={MONO} fontSize={26} fontWeight={800} fill={bang > 0.5 ? BAD : DIM}>
                      {bang > 0.5 ? '[!]' : ''}
                    </text>
                  ) : dep ? (
                    <rect x={RIGHT_X + 28} y={y - 14} width={22} height={22} rx={4} fill="none" stroke={DIM} strokeWidth={2.5} />
                  ) : (
                    <Check x={RIGHT_X + 40} y={y - 4} s={10} width={4} />
                  )}
                  <CodeLines x={RIGHT_X + 84} y={y - 4} w={260} lines={1} seed={i * 3 + 1} thick={10} u={i === 2 ? re : 1} color={isBang ? '#c5848a' : '#5c6b80'} />
                </g>
                {dep && <Lock x={RIGHT_X + 384} y={y - 4} s={0.7} closed={stag(locks, i - 3, 3, 1)} color={DIM} opacity={stag(locks, i - 3, 3, 1)} />}
              </g>
            );
          })}
          {locks > 0.01 && (
            <path d={`M${RIGHT_X + 60},${196 + 2 * 46 + 12}V${196 + 5 * 46 - 4}`} stroke={BAD} strokeOpacity={0.5} strokeWidth={2.5} strokeDasharray="5 5" opacity={locks} />
          )}
          <Txt x={RIGHT_X + 20} y={530} size={28} anchor="start" color={BAD} weight={700} opacity={bang}>
            ! = refuted
          </Txt>
          <Txt x={RIGHT_X + 400} y={530} size={28} anchor="end" color={DIM} weight={700} opacity={locks}>
            dependents wait
          </Txt>
        </g>
      )}

      {/* line 4: E3-T14 */}
      {t14 > 0.01 && (
        <g opacity={t14}>
          <text x={RC.x} y={RC.y - 6} fontFamily={MONO} fontSize={40} fontWeight={800} fill={INK} textAnchor="middle" stroke={HALO} strokeWidth={6} paintOrder="stroke">
            E3-T14
          </text>
          <Txt x={RC.x} y={RC.y + 30} size={24} color={DIM}>
            user-mode network core
          </Txt>
          {[0, 1, 2].map((k) => {
            const u = clamp(laps - k);
            if (u <= 0) return null;
            const r = R - 44 - k * 18;
            const a1 = TOP + 359.9 * u;
            const large = u > 0.5 ? 1 : 0;
            const p0 = onRing(TOP, r);
            const p1 = onRing(a1, r);
            const c = k === 2 ? GOOD : BAD;
            return (
              <g key={k}>
                <path d={`M${p0.x},${p0.y}A${r},${r} 0 ${large} 1 ${p1.x},${p1.y}`} fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
                {u > 0.99 && (k === 2 ? <Check x={p0.x - 16} y={p0.y} s={9} width={4} /> : <Cross x={p0.x - 16} y={p0.y} s={7} width={4} />)}
              </g>
            );
          })}
          {/* the column: three laps, two runs */}
          {[0, 1, 2].map((k) => (
            <Txt key={k} x={RIGHT_X + 10} y={150 + k * 48} size={30} anchor="start" color={k === 2 ? GOOD : BAD} weight={700} opacity={clamp(laps - k) > 0.98 ? 1 : 0}>
              {`lap ${k + 1} · ${k === 2 ? 'verified' : 'refuted'}`}
            </Txt>
          ))}
          {[
            { u: ev1, name: 'lap 2 rework run', v: 'trace retired=4421704713' },
            { u: ev2, name: 'version three rerun', v: 'trace retired=4654237747' },
          ].map((e, k) =>
            e.u > 0.01 ? (
              <g key={k} opacity={e.u}>
                <rect x={RIGHT_X} y={304 + k * 96} width={420} height={84} rx={12} fill="#13262c" stroke={TEAL} strokeWidth={2.5} />
                <text x={RIGHT_X + 18} y={336 + k * 96} fontFamily={FONT} fontSize={24} fontWeight={700} fill={TEAL_HI}>
                  {e.name}
                </text>
                <text x={RIGHT_X + 18} y={370 + k * 96} fontFamily={MONO} fontSize={24} fontWeight={700} fill={INK}>
                  {e.v}
                </text>
              </g>
            ) : null,
          )}
        </g>
      )}

      {/* line 5: verified = the critic could not break it */}
      {vStamp > 0.01 && (
        <g>
          <Stamp x={COL_C - 60} y={360} kind="verified" land={vStamp} size={0.95} text="VERIFIED" />
        </g>
      )}
      <Txt x={COL_C} y={500} size={28} color={GOOD} weight={700} opacity={vTag}>
        verified = the critic could not break it
      </Txt>
      {notWorker > 0.01 && (
        <g opacity={notWorker}>
          <Token id={ID} x={RIGHT_X + 40} y={420} kind="W" r={28} />
          <Cross x={RIGHT_X + 40} y={420} s={26} />
        </g>
      )}
      {critOp > 0.01 && (
        <g opacity={critOp}>
          <Token id={ID} x={critP.x} y={critP.y} kind="C" r={28} />
          <g transform={`translate(${critP.x + 26},${critP.y - 20}) rotate(${lerp(-40 + 25 * Math.sin(life * 6), 60, smooth(lower))})`}>
            <rect x={-5} y={-30} width={10} height={34} rx={4} fill={BAD} stroke={HALO} strokeWidth={2} />
          </g>
        </g>
      )}

      {/* line 6: four artifacts, promoted into the gates */}
      {items > 0.01 && g(scene.itemsOut) < 0.99 &&
        ITEMS.map((name, i) => {
          const u = clamp(items - i);
          if (u <= 0) return null;
          const y = 170 + i * 78;
          const appear = smooth(clamp(u * 1.4));
          const from = { x: lerp(1150, RIGHT_X + 30, appear), y: lerp(120, y - 8, appear) };
          const to = onRing(PEG_SLOTS[PEG_ORDER[i]], R - BAND / 2 - 18);
          const fly = smooth(clamp(snap * 1.6 - i * 0.2));
          const p = { x: lerp(from.x, to.x, fly), y: lerp(from.y, to.y, fly) - 60 * bump(fly) };
          return (
            <g key={i} opacity={1 - g(scene.itemsOut)}>
              {fly < 0.98 && <ItemIcon kind={i} x={p.x} y={p.y} k={(0.6 + 0.4 * u) * lerp(1.3, 0.6, fly)} />}
              <Txt x={RIGHT_X + 70} y={y + 2} size={32} anchor="start" color={INK} weight={700} opacity={u}>
                {name}
              </Txt>
              {fly > 0.98 && <Peg x={RIGHT_X + 30} y={y + 10} h={24} color={GOOD} />}
            </g>
          );
        })}
      {pegEls}
      {g(scene.critic6) > 0.01 && (
        <g opacity={g(scene.critic6)}>
          <Token id={ID} x={1150} y={112} kind="C" r={30} />
          <Txt x={1150} y={176} size={26} color={CRITIC} weight={700} opacity={1 - clamp(items)}>
            critic
          </Txt>
        </g>
      )}

      {/* line 7: stricter; the next card meets every trap */}
      <Txt x={RC.x} y={RC.y + 10} size={34} color={GOOD} weight={800} opacity={strict * (1 - gear)}>
        stricter each lap
      </Txt>
      {card2 > 0.01 && (
        <TaskCard id={ID} x={onRing(theta2).x} y={onRing(theta2).y} w={150} h={90} scale={0.62 + 0.18 * card2} opacity={card2} title="NEXT" status="in progress" statusU={1}>
          <CodeLines x={-48} y={14} w={96} lines={2} gap={16} seed={7} thick={6} color="#5f7f8c" />
        </TaskCard>
      )}
      {gear > 0.01 && <Gear x={RC.x} y={RC.y} r={56} turn={Math.floor(click) * 30 + 30 * clamp(click - Math.floor(click))} opacity={gear} />}

      {/* line 8: the four words */}
      {words > 0.01 &&
        [
          { w: 'refuted', c: BAD },
          { w: 'rework', c: WORKER },
          { w: 're-record', c: BAD },
          { w: 're-attack', c: CRITIC },
        ].map((e, i) => {
          const u = clamp(words - i);
          if (u <= 0) return null;
          const y = 170 + i * 72;
          return (
            <g key={i} opacity={u * (1 - bubble)}>
              {i > 0 && <path d={`M${RIGHT_X + 40},${y - 56}v26`} stroke={INK} strokeOpacity={0.5} strokeWidth={3} />}
              <Txt x={RIGHT_X + 20} y={y + 12} size={38} anchor="start" color={e.c} weight={800}>
                {e.w}
              </Txt>
            </g>
          );
        })}
      {bubble > 0.01 && (
        <g opacity={bubble} transform={`translate(0,${(1 - bubble) * 20})`}>
          <rect x={RIGHT_X - 10} y={170} width={450} height={150} rx={40} fill={CLAIM} fillOpacity={0.1} stroke={CLAIM} strokeWidth={3} strokeDasharray="10 6" />
          <path d={`M${RIGHT_X + 40},318L${RIGHT_X + 10},356L${RIGHT_X + 90},318`} fill={CLAIM} fillOpacity={0.1} stroke={CLAIM} strokeWidth={3} strokeLinejoin="round" />
          <text x={RIGHT_X + 215} y={232} fontFamily={FONT} fontSize={34} fontWeight={700} fill={INK} textAnchor="middle">
            Why not just ask a model
          </text>
          <text x={RIGHT_X + 215} y={278} fontFamily={FONT} fontSize={34} fontWeight={700} fill={INK} textAnchor="middle">
            to read the diff?
          </text>
        </g>
      )}

      {/* the card */}
      {card > 0.01 && (
        <TaskCard id={ID} x={cx} y={cy} w={250} h={150} scale={ck} opacity={card} title={title} status={status} statusU={1 - bump(flip) * 0.5}>
          <CodeLines x={-90} y={14} w={180} lines={2} gap={22} seed={3} thick={8} color="#5f7f8c" />
          <Stamp x={0} y={18} kind="refuted" land={1} size={0.7} opacity={1 - smooth(flip)} />
          {order > 0.01 && (
            <g opacity={order}>
              <rect x={-30} y={-90} width={60} height={22} rx={6} fill="#9aa5b1" stroke={HALO} strokeWidth={2} />
            </g>
          )}
        </TaskCard>
      )}
      <Txt x={COL_C} y={432} size={36} color={INK} weight={800} opacity={order}>
        a work order
      </Txt>
      <Txt x={COL_C} y={478} size={28} color={WORKER} weight={700} opacity={order * flip}>
        refuted → in progress
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
