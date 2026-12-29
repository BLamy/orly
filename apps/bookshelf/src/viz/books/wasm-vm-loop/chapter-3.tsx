// The wasm-vm Proof Loop, chapter 3: the tape changes hands and the critic attacks it. It locks a prediction before
// it looks, replays the tape to trace line 91442 and finds the upper half of x5 zero; it holds the tape against the
// diff and finds a hunk that never ran; the tape ends with two pins and a red verdict. (The charter's own example.)
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD, CLAIM, CRITIC, Check, ClaimBubble, CodeLines, Cross, DIM, Defs, ExampleTag, FONT, GOOD, Glow, HALO, INK, Lock,
  MONO, Pill, Stamp, TEAL, TEAL_HI, Tape, Token, Txt, WORKER, bump, clamp, hash01, lerp, mix, smooth, stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'wasm-vm-loop-3';

// ---------------------------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------------------------
const TAPE = { x: 120, y: 410, w: 1010, h: 112, cell: 80 };
const FIRST = 91000; // trace line of the tape's cell 0
const PIN_LINE = 91442;
const W_END = { x: 72, y: TAPE.y };
const C_END = { x: 1182, y: TAPE.y };

const CARD = { x0: 90, y0: 95, x1: 570, y1: 270 };
const BOX = { x0: 620, x1: 1110 };
const ROW1 = { y0: 92, y1: 176 };
const ROW2 = { y0: 186, y1: 270 };
const LABEL_Y = 316;

const HUNK_X = [200, 460, 720, 980];
const HUNK_Y = 178;
const HUNK_W = 220;
const HUNK_H = 150;
const BUS = 2;
const TALLY = [26, 9, 0, 17]; // marks drawn, not counts: only the 0 is a number from the charter

// where the cursor lands when the tape is replayed: 91442 under x = 610
const scrollFor = (line: number, x: number) => line - FIRST - ((x - TAPE.x) / TAPE.cell - 0.5);
const SCROLL_PIN = scrollFor(PIN_LINE, 610);
const SCROLL_END = scrollFor(PIN_LINE, 400);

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

  // the tape's position, in cells; it drifts, flies to the pin, sweeps, and settles
  const scroll = tl.channel('scroll', 300);
  tl.tween(scroll, 330, { at: 0, dur: voice.on(4, 'replays'), ease: ease.linear });
  tl.tween(scroll, SCROLL_PIN, { at: voice.on(4, 'replays'), dur: voice.after(4, 'moment') - voice.on(4, 'replays'), ease: ease.move });

  // line 0: the tape changes hands
  const intro = ch('intro');
  const hands = ch('hands');
  const fresh = ch('fresh');
  const link = ch('link');
  const snap = ch('snap');
  const distrust = ch('distrust');
  const refute = ch('refute');
  const card = ch('card');
  fin(intro, 0, 0.4);
  fin(card, 0.1, 0.5);
  tl.tween(hands, 1, { at: voice.on(0, 'changes'), dur: 1.0, ease: ease.move });
  fin(fresh, voice.on(0, 'fresh') - 0.1, 0.45, ease.pop);
  fin(link, voice.on(0, 'never') - 0.5, 0.4);
  tl.tween(snap, 1, { at: voice.on(0, 'never'), dur: 0.35, ease: ease.pop });
  tl.tween(distrust, 1, { at: voice.on(0, 'trust'), dur: 0.7, ease: ease.draw });
  fin(refute, voice.on(0, 'goal') - 0.1, 0.5, ease.pop);
  fout(link, voice.end(0) + 0.2, 0.4);

  // line 1: three things; same agent, never the same task
  const taskLbl = ch('taskLbl');
  const diffPage = ch('diffPage');
  const recLbl = ch('recLbl');
  const merge = ch('merge');
  const taskA = ch('taskA');
  const taskB = ch('taskB');
  const both = ch('both');
  tl.tween(distrust, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  fin(taskLbl, voice.on(1, 'task file') - 0.1, 0.45);
  fin(diffPage, voice.on(1, 'the diff') - 0.1, 0.5, ease.pop);
  fin(recLbl, voice.on(1, 'and the recording') - 0.05, 0.45, ease.pop);
  fout(taskLbl, voice.on(1, 'The same') - 0.3, 0.3);
  fout(diffPage, voice.on(1, 'The same') - 0.3, 0.3);
  fout(card, voice.on(1, 'The same') - 0.3, 0.3);
  tl.tween(merge, 1, { at: voice.on(1, 'The same') - 0.1, dur: 0.8, ease: ease.move });
  fin(taskA, voice.on(1, 'both roles') - 0.2, 0.4, ease.pop);
  fin(taskB, voice.on(1, 'both roles') + 0.2, 0.4, ease.pop);
  tl.tween(both, 1, { at: voice.on(1, 'just never'), dur: 0.6, ease: ease.move });
  const unmerge = voice.end(1) + 0.3;
  fout(taskA, unmerge, 0.4);
  fout(taskB, unmerge, 0.4);
  fout(both, unmerge, 0.4);
  tl.tween(merge, 0, { at: unmerge, dur: 0.8, ease: ease.move });
  fout(recLbl, unmerge, 0.4);

  // line 2: attack one; predict first, then look
  const worker = ch('worker', 1);
  const atk1 = ch('atk1');
  const pinHover = ch('pinHover');
  const spark = ch('spark');
  const predictBox = ch('predictBox');
  const lockP = ch('lockP');
  const lookBox = ch('lookBox');
  fout(worker, unmerge + 0.2, 0.6);
  fout(fresh, unmerge, 0.4);
  fout(refute, unmerge, 0.4);
  fin(card, voice.on(2, 'contradicts') - 0.6, 0.5);
  fin(atk1, voice.on(2, 'Attack one') - 0.05, 0.45, ease.pop);
  fin(pinHover, voice.on(2, 'one point') - 0.1, 0.5, ease.pop);
  fin(spark, voice.on(2, 'contradicts') - 0.05, 0.4, ease.pop);
  fin(predictBox, voice.on(2, 'predict') - 0.1, 0.4, ease.pop);
  fin(lockP, voice.on(2, 'first') , 0.35, ease.pop);
  fin(lookBox, voice.on(2, 'then look') - 0.05, 0.4, ease.pop);
  fout(spark, voice.end(2) + 0.2, 0.4);

  // line 3: the claim, the prediction, check vs caption
  const claimText = ch('claimText');
  const signNote = ch('signNote');
  const tag = ch('tag');
  const predVal = ch('predVal');
  const notYet = ch('notYet');
  const verdictCC = ch('verdictCC');
  fin(claimText, voice.on(3, 'the claim says') - 0.05, 0.5);
  fin(tag, voice.on(3, 'the claim says') + 0.3, 0.5);
  fin(signNote, voice.on(3, 'sign extends') - 0.05, 0.5);
  tl.tween(predVal, 1, { at: voice.on(3, 'exact register') - 0.1, dur: 1.4, ease: ease.linear });
  fin(notYet, voice.on(3, 'before inspecting') - 0.1, 0.45);
  fin(verdictCC, voice.on(3, 'A prediction') - 0.05, 0.5, ease.pop);
  fout(notYet, voice.end(3) + 0.1, 0.3);

  // line 4: replay to the moment; the upper half is zero
  const cursor = ch('cursor');
  const observed = ch('observed');
  const redHalf = ch('redHalf');
  const failX = ch('failX');
  const address = ch('address');
  tl.tween(cursor, 1, { at: voice.on(4, 'replays'), dur: voice.after(4, 'moment') - voice.on(4, 'replays'), ease: ease.move });
  fout(verdictCC, voice.at(4) - 0.3, 0.4);
  fout(signNote, voice.at(4) - 0.3, 0.4);
  fin(observed, voice.on(4, 'The upper') - 0.2, 0.5);
  tl.tween(redHalf, 1, { at: voice.on(4, 'zero') - 0.1, dur: 0.5, ease: ease.enter });
  fin(failX, voice.on(4, 'prediction fails') - 0.05, 0.4, ease.pop);
  tl.tween(address, 1, { at: voice.on(4, 'address') - 0.6, dur: 1.2, ease: ease.linear });

  // line 5: opinion vs evidence
  const banner = ch('banner');
  const opinion = ch('opinion');
  const evid = ch('evid');
  fin(banner, voice.on(5, 'every finding') - 0.05, 0.5);
  fout(card, voice.on(5, 'atomics') - 0.5, 0.4);
  fout(claimText, voice.on(5, 'atomics') - 0.5, 0.4);
  fout(signNote, voice.on(5, 'atomics') - 0.5, 0.4);
  tl.tween(opinion, 1, { at: voice.on(5, 'atomics') - 0.2, dur: 0.7, ease: ease.enter });
  fin(evid, voice.on(5, 'This register') - 0.05, 0.5, ease.pop);

  // line 6: attack two; hunk by hunk
  const clear5 = voice.end(5) + 0.2;
  for (const c of [banner, opinion, evid, observed, predictBox, lookBox, lockP, failX, pinHover, atk1, cursor]) fout(c, clear5, 0.5);
  const atk2 = ch('atk2');
  const hunks = ch('hunks');
  const sweep = ch('sweep');
  const truth = ch('truth');
  fin(atk2, voice.on(6, 'Attack two') - 0.05, 0.45, ease.pop);
  tl.tween(hunks, 1, { at: voice.on(6, 'Hold') - 0.1, dur: voice.after(6, 'hunk by hunk') - voice.on(6, 'Hold') + 0.1, ease: ease.linear });
  tl.tween(sweep, 1, { at: voice.on(6, 'count'), dur: voice.after(6, 'executed') - voice.on(6, 'count'), ease: ease.linear });
  tl.tween(scroll, SCROLL_PIN + 24, { at: voice.on(6, 'count'), dur: voice.after(6, 'executed') - voice.on(6, 'count'), ease: ease.linear });
  fin(truth, voice.on(6, 'Hit counts') - 0.05, 0.5, ease.pop);

  // line 7: the bus hunk never ran; unproven or dead
  const busRed = ch('busRed');
  const focus = ch('focus');
  const fork = ch('fork'); // 0..2
  const decide = ch('decide');
  fin(busRed, voice.on(7, 'misaligned') - 0.05, 0.5);
  fout(truth, voice.on(7, 'misaligned') - 0.1, 0.4);
  tl.tween(focus, 1, { at: voice.on(7, 'Changed code') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(fork, 1, { at: voice.on(7, 'either'), dur: 0.5, ease: ease.enter });
  tl.tween(fork, 2, { at: voice.on(7, 'or dead'), dur: 0.5, ease: ease.enter });
  tl.tween(decide, 1, { at: voice.on(7, 'the critic') - 0.3, dur: 0.8, ease: ease.move });

  // line 8: two findings, refuted
  const clear7 = voice.end(7) + 0.15;
  for (const c of [hunks, busRed, fork, atk2]) fout(c, clear7, 0.5);
  tl.tween(decide, 0, { at: clear7, dur: 0.7, ease: ease.move });
  tl.tween(scroll, SCROLL_END, { at: clear7, dur: 0.8, ease: ease.move });
  const pins = ch('pins');
  const stamp = ch('stamp');
  const why1 = ch('why1');
  const why2 = ch('why2');
  tl.tween(pins, 1, { at: voice.on(8, 'Two findings') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(stamp, 1, { at: voice.on(8, 'refuted') - 0.15, dur: 0.45, ease: ease.enter });
  fin(why1, voice.on(8, 'contradicts') - 0.3, 0.5);
  fin(why2, voice.on(8, 'cover') - 0.5, 0.5);

  return {
    tl, life, scroll, intro, hands, fresh, link, snap, distrust, refute, card, taskLbl, diffPage, recLbl, merge, taskA, taskB,
    both, worker, atk1, pinHover, spark, predictBox, lockP, lookBox, claimText, signNote, tag, predVal, notYet, verdictCC,
    cursor, observed, redHalf, failX, address, banner, opinion, evid, atk2, hunks, sweep, truth, busRed, focus, fork, decide,
    pins, stamp, why1, why2,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------
function Pin({ x, y, color = BAD, op = 1, hollow = false, k = 1 }: { x: number; y: number; color?: string; op?: number; hollow?: boolean; k?: number }) {
  if (op <= 0.01) return null;
  // (x, y) is the tip
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={op}>
      <path d="M0,0C-6,-14 -18,-22 -18,-36A18,18 0 1 1 18,-36C18,-22 6,-14 0,0Z" fill={hollow ? HALO : color} stroke={hollow ? color : HALO} strokeWidth={3} strokeDasharray={hollow ? '5 4' : undefined} />
      <circle cy={-36} r={7} fill={hollow ? color : HALO} />
    </g>
  );
}

/** A 64-bit register as two halves of hex. */
function RegBar({ y, hi, lo, label, op, hiColor = INK, hiFill = '#1a2433', glow = 0 }: { y: number; hi: string; lo: string; label: string; op: number; hiColor?: string; hiFill?: string; glow?: number }) {
  if (op <= 0.01) return null;
  const x0 = BOX.x0 + 14;
  const half = (BOX.x1 - BOX.x0 - 34) / 2;
  return (
    <g opacity={op}>
      {glow > 0.01 && <rect x={BOX.x0 - 8} y={y - 40} width={BOX.x1 - BOX.x0 + 16} height={92} rx={14} fill={TEAL} opacity={0.18 * glow} />}
      <text x={x0} y={y - 12} fontFamily={FONT} fontSize={23} fontWeight={700} fill={DIM}>
        {label}
      </text>
      <rect x={x0} y={y} width={half} height={42} rx={8} fill={hiFill} stroke={hiColor} strokeWidth={2.5} />
      <rect x={x0 + half + 6} y={y} width={half} height={42} rx={8} fill="#1a2433" stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
      <text x={x0 + half / 2} y={y + 30} fontFamily={MONO} fontSize={27} fontWeight={700} fill={hiColor} textAnchor="middle">
        {hi}
      </text>
      <text x={x0 + half * 1.5 + 6} y={y + 30} fontFamily={MONO} fontSize={27} fontWeight={700} fill={INK} textAnchor="middle">
        {lo}
      </text>
    </g>
  );
}

function SplitToken({ x, y, r, op }: { x: number; y: number; r: number; op: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r * 2} fill={`url(#${ID}-glow-claim)`} />
      <path d={`M${x},${y - r}A${r},${r} 0 0 0 ${x},${y + r}Z`} fill={WORKER} stroke={HALO} strokeWidth={3} />
      <path d={`M${x},${y - r}A${r},${r} 0 0 1 ${x},${y + r}Z`} fill={CRITIC} stroke={HALO} strokeWidth={3} />
    </g>
  );
}

function HunkBox({ x, y, seed, op, red, tally, hits }: { x: number; y: number; seed: number; op: number; red: number; tally: number; hits: number }) {
  if (op <= 0.01) return null;
  let add = '';
  let del = '';
  for (let i = 0; i < 4; i++) {
    const len = (0.4 + 0.5 * hash01(seed * 13 + i)) * (HUNK_W - 60);
    const yy = y - HUNK_H / 2 + 28 + i * 22;
    if (hash01(seed * 7 + i) < 0.3) del += `M${x - HUNK_W / 2 + 22},${yy}h${len.toFixed(0)}`;
    else add += `M${x - HUNK_W / 2 + 22},${yy}h${len.toFixed(0)}`;
  }
  const stroke = mix('#7d8aa0', BAD, red);
  let marks = '';
  const n = Math.round(tally * hits);
  for (let i = 0; i < n; i++) {
    const mx = x - HUNK_W / 2 + 20 + (i % 13) * 14;
    const my = y + HUNK_H / 2 - 36 + Math.floor(i / 13) * 14;
    marks += `M${mx},${my}v10`;
  }
  return (
    <g opacity={op}>
      <rect x={x - HUNK_W / 2} y={y - HUNK_H / 2} width={HUNK_W} height={HUNK_H} rx={14} fill="#141d2b" stroke={stroke} strokeWidth={3} strokeDasharray={red > 0.5 ? '10 6' : undefined} />
      <g opacity={1 - red * 0.8}>
        <path d={add} stroke="#5f9c7c" strokeWidth={8} strokeLinecap="round" />
        <path d={del} stroke="#a86468" strokeWidth={8} strokeLinecap="round" />
      </g>
      <path d={marks} stroke={GOOD} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const scroll = g(scene.scroll);

  const hands = g(scene.hands);
  const fresh = g(scene.fresh);
  const link = g(scene.link);
  const snap = g(scene.snap);
  const distrust = g(scene.distrust);
  const refute = g(scene.refute);
  const card = g(scene.card);
  const taskLbl = g(scene.taskLbl);
  const diffPage = g(scene.diffPage);
  const recLbl = g(scene.recLbl);
  const merge = g(scene.merge);
  const taskA = g(scene.taskA);
  const taskB = g(scene.taskB);
  const both = g(scene.both);
  const worker = g(scene.worker);
  const atk1 = g(scene.atk1);
  const pinHover = g(scene.pinHover);
  const spark = g(scene.spark);
  const predictBox = g(scene.predictBox);
  const lockP = g(scene.lockP);
  const lookBox = g(scene.lookBox);
  const claimText = g(scene.claimText);
  const signNote = g(scene.signNote);
  const tag = g(scene.tag);
  const predVal = g(scene.predVal);
  const notYet = g(scene.notYet);
  const verdictCC = g(scene.verdictCC);
  const cursor = g(scene.cursor);
  const observed = g(scene.observed);
  const redHalf = g(scene.redHalf);
  const failX = g(scene.failX);
  const address = g(scene.address);
  const banner = g(scene.banner);
  const opinion = g(scene.opinion);
  const evid = g(scene.evid);
  const atk2 = g(scene.atk2);
  const hunks = g(scene.hunks);
  const sweep = g(scene.sweep);
  const truth = g(scene.truth);
  const busRed = g(scene.busRed);
  const focus = g(scene.focus);
  const fork = g(scene.fork);
  const decide = g(scene.decide);
  const pins = g(scene.pins);
  const stamp = g(scene.stamp);
  const why1 = g(scene.why1);
  const why2 = g(scene.why2);

  // the tokens: worker at the tape's left end, critic at its right end; they meet in the middle for line 1
  const mU = smooth(merge);
  const wPos = { x: lerp(W_END.x, 600, mU), y: lerp(W_END.y, 150, mU) };
  const cPos0 = { x: C_END.x, y: C_END.y };
  const forkPt = { x: 560, y: 180 };
  let cPos = { x: lerp(cPos0.x, 680, mU), y: lerp(cPos0.y, 150, mU) };
  cPos = { x: lerp(cPos.x, forkPt.x - 80, smooth(decide)), y: lerp(cPos.y, forkPt.y, smooth(decide)) };
  const merged = mU > 0.98;

  // the tape's handle: from the worker to the left end, then from the critic to the right end
  const handX = lerp(TAPE.x, TAPE.x + TAPE.w, smooth(hands));
  const pinX = TAPE.x + (PIN_LINE - FIRST - scroll + 0.5) * TAPE.cell;
  const cursorX = lerp(TAPE.x + 26, pinX, cursor);

  // hunk layout in line 7: the bus hunk comes forward
  const fU = smooth(focus);
  const busX = lerp(HUNK_X[BUS], 300, fU);
  const busK = lerp(1, 1.15, fU);

  const pin1X = pinX;
  const pin2X = 880;

  return (
    <Camera {...CAMERA_HOME}>
      <Defs id={ID} />
      <Glow id={ID} x={640} y={330} r={640} tone="stage" />

      {/* the tape */}
      <Tape
        id={ID}
        x={TAPE.x}
        y={TAPE.y}
        w={TAPE.w}
        h={TAPE.h}
        cell={TAPE.cell}
        scroll={scroll}
        numbers={stamp < 0.3}
        numberIf={(n) => n % 4 === 2}
        firstNumber={FIRST}
        numberSize={22}
        chipsEvery={5}
        opacity={g(scene.intro)}
        glow={0.5}
      />
      {/* the handle */}
      {hands < 0.99 && (
        <line x1={W_END.x + 30} y1={TAPE.y} x2={TAPE.x} y2={TAPE.y} stroke={WORKER} strokeWidth={6} strokeLinecap="round" opacity={(1 - hands) * worker} />
      )}
      {hands > 0.01 && merge < 0.5 && decide < 0.5 && (
        <line x1={TAPE.x + TAPE.w} y1={TAPE.y} x2={cPos.x - 32} y2={cPos.y} stroke={CRITIC} strokeWidth={6} strokeLinecap="round" opacity={hands} />
      )}
      {hands > 0.01 && hands < 0.99 && <rect x={handX - 4} y={TAPE.y - 70} width={8} height={140} rx={4} fill={INK} opacity={bump(hands)} />}

      {/* the cursor */}
      {cursor > 0.001 || (atk1 > 0.01 && cursor <= 0.001) ? (
        <g opacity={atk1}>
          <rect x={cursorX - 4} y={TAPE.y - 70} width={8} height={140} rx={4} fill={INK} />
          <Txt x={cursorX + 14} y={TAPE.y + 96} size={24} anchor="start" color={DIM} opacity={notYet}>
            cursor: not moved yet
          </Txt>
        </g>
      ) : null}
      {sweep > 0.001 && sweep < 0.999 && <rect x={lerp(TAPE.x, TAPE.x + TAPE.w, sweep) - 4} y={TAPE.y - 70} width={8} height={140} rx={4} fill={INK} opacity={hunks} />}

      {/* the pin at 91442 */}
      {pinHover > 0.01 && (
        <g>
          <Pin x={pinX} y={TAPE.y - TAPE.h / 2 + 4 - 18 * (1 - cursor) - 6 * Math.sin(life * 3) * (1 - cursor)} op={pinHover} k={0.8 + 0.2 * pinHover} hollow={cursor < 0.98} />
          <Txt x={pinX} y={TAPE.y - TAPE.h / 2 - 66} size={26} color={BAD} weight={700} opacity={clamp((cursor - 0.9) * 10) * pinHover * (1 + 0.0 * address)}>
            trace line 91442
          </Txt>
          {address > 0.01 && address < 0.99 && <circle cx={pinX} cy={TAPE.y - TAPE.h / 2 - 32} r={20 + 50 * address} fill="none" stroke={BAD} strokeWidth={3} opacity={(1 - address) * pinHover} />}
          {spark > 0.01 && (
            <g opacity={spark}>
              <path d={`M${pinX},${TAPE.y - TAPE.h / 2 - 40}Q${pinX - 40},${CARD.y1 + 40} ${(CARD.x0 + CARD.x1) / 2 + 120},${CARD.y1 - 6}`} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="7 6" />
              <path d={Array.from({ length: 8 }, (_, i) => {
                const a = (i / 8) * Math.PI * 2;
                const cx0 = (CARD.x0 + CARD.x1) / 2 + 120;
                const cy0 = CARD.y1 - 6;
                return `M${cx0 + Math.cos(a) * 8},${cy0 + Math.sin(a) * 8}L${cx0 + Math.cos(a) * (18 + 10 * spark)},${cy0 + Math.sin(a) * (18 + 10 * spark)}`;
              }).join('')} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* the claim card */}
      {card > 0.01 && (
        <g opacity={card}>
          <rect x={CARD.x0 + 6} y={CARD.y0 + 10} width={CARD.x1 - CARD.x0} height={CARD.y1 - CARD.y0} rx={18} fill="#000" opacity={0.35} />
          <rect x={CARD.x0} y={CARD.y0} width={CARD.x1 - CARD.x0} height={CARD.y1 - CARD.y0} rx={18} fill={`url(#${ID}-card)`} stroke={TEAL} strokeWidth={3} />
          <text x={CARD.x0 + 22} y={CARD.y0 + 40} fontFamily={MONO} fontSize={26} fontWeight={700} fill={TEAL_HI} letterSpacing={1}>
            {g(scene.atk1) > 0.01 ? 'THE CLAIM' : s.t >= voice.on(0, 'summary') - 0.4 ? 'THE SUMMARY' : ''}
          </text>
          <g opacity={1 - claimText}>
            <CodeLines x={CARD.x0 + 24} y={CARD.y0 + 84} w={400} lines={3} gap={26} seed={4} thick={9} color="#5f7f8c" />
            {taskLbl > 0.01 &&
              [0, 1, 2].map((i) => (
                <g key={i} opacity={taskLbl}>
                  <rect x={CARD.x1 - 64} y={CARD.y0 + 66 + i * 26} width={18} height={18} rx={4} fill="none" stroke={GOOD} strokeWidth={2.5} />
                  <Check x={CARD.x1 - 55} y={CARD.y0 + 75 + i * 26} s={7} width={3} u={stag(taskLbl, i, 3, 1)} />
                </g>
              ))}
          </g>
          {claimText > 0.01 && (
            <g opacity={claimText}>
              <text x={CARD.x0 + 24} y={CARD.y0 + 98} fontFamily={MONO} fontSize={44} fontWeight={800} fill={INK}>
                ADDIW
              </text>
              <text x={CARD.x0 + 24} y={CARD.y0 + 140} fontFamily={FONT} fontSize={32} fontWeight={600} fill={INK}>
                sign-extends its result
              </text>
              <text x={CARD.x0 + 24} y={CARD.y0 + 160 + 6} fontFamily={FONT} fontSize={22} fontWeight={600} fill={TEAL_HI} opacity={signNote}>
                sign extend = copy the top bit up
              </text>
            </g>
          )}
          {distrust > 0.01 && (
            <line x1={CARD.x0 + 20} y1={CARD.y1 - 40} x2={lerp(CARD.x0 + 20, CARD.x1 - 20, distrust)} y2={lerp(CARD.y1 - 40, CARD.y0 + 50, distrust)} stroke={CRITIC} strokeWidth={6} strokeLinecap="round" />
          )}
          {distrust > 0.01 && <rect x={CARD.x0} y={CARD.y0} width={CARD.x1 - CARD.x0} height={CARD.y1 - CARD.y0} rx={18} fill={HALO} opacity={0.35 * distrust} />}
          <Txt x={(CARD.x0 + CARD.x1) / 2} y={LABEL_Y - 18} size={26} color={INK} opacity={taskLbl}>
            task file + criteria
          </Txt>
        </g>
      )}
      <ExampleTag x={BOX.x1 + 100} y={56} anchor="end" text="AN EXAMPLE FROM THE CHARTER" opacity={tag} />

      {/* the diff docks */}
      {diffPage > 0.01 && (
        <g opacity={diffPage} transform={`translate(${(1 - diffPage) * 60},0)`}>
          <rect x={640} y={CARD.y0} width={250} height={CARD.y1 - CARD.y0} rx={14} fill={`url(#${ID}-page)`} stroke={INK} strokeOpacity={0.7} strokeWidth={2.5} />
          <CodeLines x={664} y={CARD.y0 + 40} w={200} lines={5} gap={26} seed={8} thick={8} color="#6f8a7a" />
          <Txt x={765} y={LABEL_Y - 18} size={28} color={INK}>
            diff
          </Txt>
        </g>
      )}
      <g opacity={recLbl}>
        {recLbl > 0.01 && <Pill x={TAPE.x + 140} y={TAPE.y - TAPE.h / 2 - 30} text="recording" color={TEAL_HI} size={26} />}
      </g>

      {/* line 1: the same agent, both roles */}
      {merge > 0.01 && (
        <g>
          <SplitToken x={640} y={150} r={42} op={clamp((mU - 0.85) * 7) * (1 - 0)} />
          <Txt x={640} y={84} size={28} color={INK} opacity={clamp((mU - 0.9) * 10)}>
            same agent, different tasks
          </Txt>
          {taskA > 0.01 && (
            <g opacity={taskA}>
              <path d="M620,185L480,250" stroke={WORKER} strokeWidth={5} />
              <rect x={400} y={240} width={160} height={52} rx={12} fill="#14213a" stroke={WORKER} strokeWidth={3} />
              <text x={480} y={275} fontFamily={FONT} fontSize={28} fontWeight={700} fill={WORKER} textAnchor="middle">
                task A
              </text>
            </g>
          )}
          {taskB > 0.01 && (
            <g opacity={taskB}>
              <path d="M660,185L800,250" stroke={CRITIC} strokeWidth={5} />
              <rect x={720} y={240} width={160} height={52} rx={12} fill="#2a2012" stroke={CRITIC} strokeWidth={3} />
              <text x={800} y={275} fontFamily={FONT} fontSize={28} fontWeight={700} fill={CRITIC} textAnchor="middle">
                task B
              </text>
            </g>
          )}
          {both > 0.01 && (
            <g opacity={both}>
              <path d={`M660,185Q${lerp(660, 560, both)},${lerp(185, 230, both)} ${lerp(660, 520, both)},${lerp(185, 248, both)}`} fill="none" stroke={CRITIC} strokeWidth={5} strokeDasharray="10 6" />
              <Cross x={540} y={222} s={22} opacity={clamp(both * 2 - 0.8)} />
            </g>
          )}
        </g>
      )}

      {/* tokens */}
      {worker > 0.01 && !merged && (
        <g opacity={worker}>
          <Token id={ID} x={wPos.x} y={wPos.y} kind="W" r={30} />
          <Txt x={wPos.x} y={wPos.y + 70} size={26} color={WORKER} weight={700} opacity={1 - mU}>
            worker
          </Txt>
        </g>
      )}
      {!merged && decide <= 0.01 && (
        <g>
          <Token id={ID} x={cPos.x} y={cPos.y} kind="C" r={34} opacity={g(scene.intro)} />
          <Txt x={cPos.x} y={cPos.y + 74} size={26} color={CRITIC} weight={700} opacity={(1 - mU) * (1 - decide)}>
            critic
          </Txt>
        </g>
      )}
      {link > 0.01 && (
        <g opacity={link}>
          <line x1={W_END.x} y1={TAPE.y - 40} x2={lerp(W_END.x, 620, 1)} y2={TAPE.y - 120} stroke={INK} strokeOpacity={0.6} strokeWidth={3} strokeDasharray="8 6" transform={`translate(${-20 * snap},${10 * snap})`} />
          <line x1={660} y1={TAPE.y - 120} x2={C_END.x} y2={TAPE.y - 40} stroke={INK} strokeOpacity={0.6} strokeWidth={3} strokeDasharray="8 6" transform={`translate(${20 * snap},${10 * snap})`} />
          <Cross x={640} y={TAPE.y - 120} s={24 * snap} opacity={snap} />
        </g>
      )}
      <Txt x={C_END.x + 32} y={TAPE.y - TAPE.h / 2 - 54} size={28} anchor="end" color={CRITIC} weight={700} opacity={fresh}>
        fresh session
      </Txt>
      {refute > 0.01 && (
        <g opacity={refute}>
          <Txt x={C_END.x + 32} y={TAPE.y - TAPE.h / 2 - 96} size={28} anchor="end" color={BAD} weight={700}>
            goal: refute
          </Txt>
          <g transform={`translate(${C_END.x + 26},${C_END.y - 34}) rotate(${-35 + 10 * Math.sin(life * 2)})`}>
            <rect x={-6} y={-34} width={12} height={40} rx={4} fill={BAD} stroke={HALO} strokeWidth={2} />
          </g>
        </g>
      )}

      {/* attack one: predict, then look */}
      <Txt x={TAPE.x} y={LABEL_Y + 4} size={34} anchor="start" color={INK} weight={800} opacity={atk1}>
        1 · Falsify
      </Txt>
      {predictBox > 0.01 && (
        <g opacity={predictBox}>
          <rect x={BOX.x0} y={ROW1.y0} width={BOX.x1 - BOX.x0} height={ROW1.y1 - ROW1.y0} rx={14} fill="#121a27" stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
          {predVal <= 0.01 && (
            <text x={BOX.x0 + 20} y={ROW1.y0 + 52} fontFamily={FONT} fontSize={30} fontWeight={800} fill={INK}>
              1. predict
            </text>
          )}
          {predVal > 0.01 && (
            <g opacity={clamp(predVal * 3)}>
              <RegBar y={ROW1.y0 + 34} hi={'0x' + 'ffff_ffff'.slice(0, Math.round(9 * clamp(predVal * 2)))} lo={'ffff_ff00'.slice(0, Math.round(9 * clamp(predVal * 2 - 1)))} label={observed > 0.5 ? 'predicted x5' : 'predicted x5 · after addiw x5, x6, -1'} op={1} />
            </g>
          )}
          <Lock x={BOX.x1 + 34} y={ROW1.y0 + 40} s={0.9} closed={lockP} color={GOOD} opacity={lockP * (1 - verdictCC)} />
          <Cross x={BOX.x0 + 30} y={ROW1.y0 + 60} s={30} opacity={failX} />
          {verdictCC > 0.01 && (
            <g opacity={verdictCC}>
              <Pill x={BOX.x1 + 12} y={ROW1.y0 + 50} text="CHECK" color={GOOD} filled size={22} anchor="start" />
            </g>
          )}
        </g>
      )}
      {lookBox > 0.01 && (
        <g opacity={lookBox}>
          <rect x={BOX.x0} y={ROW2.y0} width={BOX.x1 - BOX.x0} height={ROW2.y1 - ROW2.y0} rx={14} fill="#121a27" stroke={INK} strokeOpacity={observed > 0.5 ? 0.6 : 0.3} strokeWidth={2} strokeDasharray={observed > 0.5 ? undefined : '8 6'} />
          {observed < 0.5 && verdictCC < 0.01 && (
            <text x={BOX.x0 + 20} y={ROW2.y0 + 52} fontFamily={FONT} fontSize={30} fontWeight={800} fill={DIM}>
              2. look
            </text>
          )}
          {verdictCC > 0.01 && observed < 0.01 && (
            <g opacity={verdictCC}>
              <text x={BOX.x0 + 20} y={ROW2.y0 + 52} fontFamily={FONT} fontSize={26} fontWeight={700} fill={DIM}>
                written after looking
              </text>
              <Pill x={BOX.x1 + 12} y={ROW2.y0 + 44} text="CAPTION" color={CLAIM} size={22} anchor="start" />
            </g>
          )}
          <RegBar
            y={ROW2.y0 + 34}
            hi="0x0000_0000"
            lo="ffff_ff00"
            label="observed x5"
            op={observed}
            hiColor={mix('#eef2f7', BAD, redHalf)}
            hiFill={redHalf > 0.5 ? '#3a1519' : '#1a2433'}
            glow={evid}
          />
          {evid > 0.01 && (
            <g opacity={evid}>
              <Pill x={BOX.x1 + 12} y={ROW2.y0 + 50} text="EVIDENCE" color={TEAL_HI} filled size={22} anchor="start" />
              <path d={`M${BOX.x0 + 40},${ROW2.y1 + 6}Q${BOX.x0 + 10},${ROW2.y1 + 40} ${pinX + 24},${TAPE.y - TAPE.h / 2 - 50}`} fill="none" stroke={TEAL_HI} strokeWidth={3.5} strokeDasharray="8 6" strokeDashoffset={-life * 20} />
            </g>
          )}
        </g>
      )}

      {/* line 5: opinion vs evidence */}
      {opinion > 0.01 && (
        <g>
          <ClaimBubble x={330} y={lerp(200, 170, opinion)} text="“The atomics are wrong.”" size={30} opacity={opinion} tail="none" />
          <Pill x={330} y={244} text="OPINION" color={CLAIM} filled size={22} opacity={opinion} />
        </g>
      )}
      <Txt x={640} y={TAPE.y + 104} size={30} color={TEAL_HI} weight={700} opacity={banner}>
        every finding cites a point
      </Txt>

      {/* attack two: the diff, hunk by hunk */}
      <Txt x={TAPE.x} y={LABEL_Y + 4} size={34} anchor="start" color={INK} weight={800} opacity={atk2}>
        2 · Sufficiency
      </Txt>
      {hunks > 0.01 && (
        <g>
          {HUNK_X.map((hx, i) => {
            const u = stag(hunks, i, 4, 1);
            const isBus = i === BUS;
            const x = isBus ? busX : hx;
            const op = clamp(u * 4) * (isBus ? 1 : 1 - fU);
            const hitsU = clamp(sweep * 1.2 - i * 0.05);
            return (
              <g key={i} transform={`translate(${x},${HUNK_Y}) scale(${(0.6 + 0.4 * smooth(u)) * (isBus ? busK : 1)}) translate(${-x},${-HUNK_Y})`}>
                <HunkBox x={x} y={HUNK_Y} seed={i + 2} op={op} red={isBus ? busRed : 0} tally={TALLY[i]} hits={hitsU} />
              </g>
            );
          })}
          {busRed > 0.01 && (
            <g opacity={busRed}>
              <Txt x={busX} y={HUNK_Y - HUNK_H / 2 * busK - 14} size={25} mono color={BAD} weight={700}>
                src/bus.rs:141-158
              </Txt>
              <Txt x={busX} y={HUNK_Y + 22} size={44} color={BAD} weight={800}>
                0 hits
              </Txt>
            </g>
          )}
          {fork > 0.01 && (
            <g>
              <path d={`M${busX + HUNK_W / 2 * busK},${HUNK_Y}H${forkPt.x}`} stroke={INK} strokeWidth={4} opacity={clamp(fork * 2)} />
              <path d={`M${forkPt.x},${HUNK_Y}Q${forkPt.x + 60},${HUNK_Y} ${forkPt.x + 110},${HUNK_Y - 60}`} fill="none" stroke={CRITIC} strokeWidth={4} opacity={clamp(fork)} />
              <path d={`M${forkPt.x},${HUNK_Y}Q${forkPt.x + 60},${HUNK_Y} ${forkPt.x + 110},${HUNK_Y + 60}`} fill="none" stroke={INK} strokeWidth={4} opacity={clamp(fork - 1)} />
              <Txt x={forkPt.x + 126} y={HUNK_Y - 50} size={30} anchor="start" color={CRITIC} weight={700} opacity={clamp(fork)}>
                unproven → record a run
              </Txt>
              <Txt x={forkPt.x + 126} y={HUNK_Y + 72} size={30} anchor="start" color={INK} weight={700} opacity={clamp(fork - 1)}>
                dead → delete it
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={760} y={LABEL_Y + 4} size={32} color={GOOD} weight={800} opacity={truth}>
        hit count = ground truth
      </Txt>
      {decide > 0.01 && <Token id={ID} x={cPos.x} y={cPos.y} kind="C" r={34} />}

      {/* line 8: two pins and the verdict */}
      {pins > 0.01 && (
        <g>
          <Pin x={pin1X} y={TAPE.y - TAPE.h / 2 + 4} op={stag(pins, 0, 2, 1)} />
          <Txt x={pin1X} y={TAPE.y - TAPE.h / 2 - 50} size={26} mono color={BAD} weight={700} opacity={stag(pins, 0, 2, 1)}>
            trace line 91442
          </Txt>
          <Pin x={pin2X} y={TAPE.y - TAPE.h / 2 + 4} op={stag(pins, 1, 2, 1)} hollow />
          <Txt x={pin2X} y={TAPE.y - TAPE.h / 2 - 50} size={26} mono color={BAD} weight={700} opacity={stag(pins, 1, 2, 1)}>
            src/bus.rs:141-158
          </Txt>
          <Txt x={pin1X} y={200} size={32} color={BAD} weight={700} opacity={why1}>
            contradicts the claim
          </Txt>
          <path d={`M${pin1X},215V${TAPE.y - TAPE.h / 2 - 80}`} stroke={BAD} strokeWidth={3} opacity={why1} />
          <Txt x={pin2X} y={200} size={32} color={BAD} weight={700} opacity={why2}>
            doesn’t cover the claim
          </Txt>
          <path d={`M${pin2X},215V${TAPE.y - TAPE.h / 2 - 80}`} stroke={BAD} strokeWidth={3} opacity={why2} />
        </g>
      )}
      <Stamp x={640} y={TAPE.y + 4} kind="refuted" text="VERDICT: refuted" land={stamp} size={1.05} />
    </Camera>
  );
}

export const vizScene = () => scene;
