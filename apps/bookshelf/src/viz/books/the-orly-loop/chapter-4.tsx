// ORLY Loop, chapter 4: one big headless browser plays the book while the gate's checklist demands evidence that it animates.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BAD,
  Book,
  Cross,
  DIM,
  GOOD,
  Human,
  INK,
  PAPER,
  Snake,
  StationRing,
  Strike,
  T,
  TEAL,
  TEAL_GLOW,
  TEAL_HI,
  Tick,
  WARN,
  clamp01,
  lerp,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'the-orly-loop-4';

// ───────── geometry ─────────
const B = { x: 60, y: 70, w: 680, h: 430 };
const V = { x: 74, y: 128, w: 652, h: 312 };
const VC = { x: V.x + V.w / 2, y: V.y + V.h / 2 };
const SCRUB = { x0: 110, x1: 690, y: 470 };
const TAB_X = (i: number) => 160 + i * 92;
const RC = 800;
const ROW_Y = [214, 262, 310, 358];
const SLOT = [
  { x: 800, y: 394, w: 200, h: 100 },
  { x: 1030, y: 394, w: 200, h: 100 },
];
const PR = { x: 868, y: 400, w: 362, h: 86 };

// ───────── timeline ─────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const win = tl.channel('win', 0);
  tl.tween(win, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // the drawing inside the browser turns, except while it is frozen
  const spin = tl.channel('spin', 0);
  const frozenAt = voice.on(5, 'frozen');
  const thawAt = voice.at(7);
  const mountAt = voice.on(2, 'mounted');
  tl.tween(spin, (frozenAt - mountAt) * 0.6, { at: mountAt, dur: frozenAt - mountAt, ease: ease.linear });
  tl.tween(spin, (frozenAt - mountAt) * 0.6 + (voice.duration - thawAt) * 0.6, { at: thawAt, dur: voice.duration - thawAt, ease: ease.linear });

  // line 0: the book, its claim, evidence over confidence
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(0, 'book'), dur: 0.6, ease: ease.pop });
  const speaks = tl.channel('speaks', 0);
  tl.tween(speaks, 1, { at: voice.on(0, 'speak'), dur: 0.5, ease: ease.enter });
  const claim = tl.channel('claim', 0);
  tl.tween(claim, 1, { at: voice.on(0, 'claims'), dur: 0.5, ease: ease.pop });
  tl.tween(claim, 0, { at: voice.on(1, 'served'), dur: 0.5, ease: ease.move });
  const scales = tl.channel('scales', 0);
  tl.tween(scales, 1, { at: voice.on(0, 'needs'), dur: 0.5, ease: ease.enter });
  const tilt = tl.channel('tilt', 0);
  tl.tween(tilt, 1, { at: voice.on(0, 'evidence'), dur: 1.0, ease: ease.pop });
  tl.tween(scales, 0, { at: voice.at(1) + 0.2, dur: 0.5, ease: ease.move });

  // line 1: served for real, headless, every chapter
  const server = tl.channel('server', 0);
  tl.tween(server, 1, { at: voice.on(1, 'built'), dur: 0.6, ease: ease.enter });
  tl.tween(server, 0, { at: voice.at(2) + 0.3, dur: 0.5, ease: ease.move });
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: voice.on(1, 'served'), dur: 1.0, ease: ease.move });
  const headless = tl.channel('headless', 0);
  tl.tween(headless, 1, { at: voice.on(1, 'headless'), dur: 0.5, ease: ease.enter });
  tl.tween(headless, 0, { at: voice.on(2, 'first'), dur: 0.4, ease: ease.move });
  const bookOut = tl.channel('bookOut', 0);
  tl.tween(bookOut, 1, { at: voice.on(1, 'opens'), dur: 0.6, ease: ease.move });
  const tabs = tl.channel('tabs', 0);
  tl.tween(tabs, 1, { at: voice.on(1, 'opens'), dur: 0.5, ease: ease.enter });
  const tabWalk = tl.channel('tabWalk', 0);
  tl.tween(tabWalk, 5, { at: voice.on(1, 'chapter by'), dur: voice.after(1, 'every chapter') - voice.on(1, 'chapter by'), ease: ease.linear });

  // line 2: the scene mounted
  const spinner = tl.channel('spinner', 0);
  tl.tween(spinner, 1, { at: voice.on(2, 'first'), dur: 0.4, ease: ease.enter });
  tl.tween(spinner, 0, { at: mountAt, dur: 0.4, ease: ease.move });
  const drawing = tl.channel('drawing', 0);
  tl.tween(drawing, 1, { at: mountAt, dur: 0.9, ease: ease.enter });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(2, 'actually'), dur: 0.4, ease: ease.enter });
  const tick1 = tl.channel('tick1', 0);
  tl.tween(tick1, 1, { at: mountAt, dur: 0.5, ease: ease.pop });
  const realTag = tl.channel('realTag', 0);
  tl.tween(realTag, 1, { at: voice.on(2, 'real drawing'), dur: 0.4, ease: ease.enter });
  tl.tween(realTag, 0, { at: voice.at(3) + 0.3, dur: 0.4, ease: ease.move });
  const blank = tl.channel('blank', 0);
  tl.tween(blank, 1, { at: voice.on(2, 'blank'), dur: 0.5, ease: ease.pop });
  const spinX = tl.channel('spinX', 0);
  tl.tween(spinX, 1, { at: voice.on(2, 'spinner'), dur: 0.5, ease: ease.pop });
  const l2Out = tl.channel('l2Out', 0);
  tl.tween(l2Out, 1, { at: voice.on(3, 'seeks') - 0.2, dur: 0.5, ease: ease.move });

  // line 3: seek to the middle
  const seek = tl.channel('seek', 0);
  tl.tween(seek, 1, { at: voice.on(3, 'seeks'), dur: 0.7, ease: ease.move });
  const row2 = tl.channel('row2', 0);
  tl.tween(row2, 1, { at: voice.on(3, 'middle'), dur: 0.5, ease: ease.pop });
  const sum = tl.channel('sum', 0);
  tl.tween(sum, 1, { at: voice.on(3, 'middle'), dur: 0.5, ease: ease.enter });
  tl.tween(sum, 0, { at: voice.on(4, 'question'), dur: 0.5, ease: ease.move });
  const zero = tl.channel('zero', 0);
  tl.tween(zero, 1, { at: voice.on(3, 'anyone'), dur: 0.5, ease: ease.enter });
  const zeroX = tl.channel('zeroX', 0);
  tl.tween(zeroX, 1, { at: voice.on(3, 'frame zero'), dur: 0.4, ease: ease.draw });
  tl.tween(zero, 0, { at: voice.on(4, 'question'), dur: 0.5, ease: ease.move });

  // line 4: two snapshots, 700 ms apart
  const row3 = tl.channel('row3', 0);
  tl.tween(row3, 1, { at: voice.on(4, 'animating'), dur: 0.5, ease: ease.enter });
  const snapA = tl.channel('snapA', 0);
  tl.tween(snapA, 1, { at: voice.on(4, 'snapshot'), dur: 0.7, ease: ease.move });
  const watch = tl.channel('watch', 0);
  tl.tween(watch, 1, { at: voice.on(4, 'wait'), dur: 0.4, ease: ease.enter });
  const ms = tl.channel('ms', 0);
  tl.tween(ms, 700, { at: voice.on(4, 'seven'), dur: 0.7, ease: ease.linear });
  const snapB = tl.channel('snapB', 0);
  tl.tween(snapB, 1, { at: voice.on(4, 'another'), dur: 0.7, ease: ease.move });
  const alive = tl.channel('alive', 0);
  tl.tween(alive, 1, { at: voice.on(4, 'changed'), dur: 0.5, ease: ease.pop });

  // line 5: frozen
  const frozen = tl.channel('frozen', 0);
  tl.tween(frozen, 1, { at: frozenAt, dur: 0.4, ease: ease.enter });
  const ident = tl.channel('ident', 0);
  tl.tween(ident, 1, { at: voice.on(5, 'identical'), dur: 0.5, ease: ease.pop });
  const stuck = tl.channel('stuck', 0);
  tl.tween(stuck, 1, { at: voice.on(5, 'clock'), dur: 0.5, ease: ease.enter });
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: voice.on(5, 'fails'), dur: 0.5, ease: ease.pop });
  const snapsOut = tl.channel('snapsOut', 0);
  tl.tween(snapsOut, 1, { at: voice.on(6, 'generous'), dur: 0.5, ease: ease.move });

  // line 6: sound counts as alive; only a person catches the frozen picture
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: voice.on(6, 'playing'), dur: 0.6, ease: ease.enter });
  const passes = tl.channel('passes', 0);
  tl.tween(passes, 1, { at: voice.on(6, 'still passes'), dur: 0.5, ease: ease.pop });
  const person = tl.channel('person', 0);
  tl.tween(person, 1, { at: voice.on(6, 'only a person'), dur: 0.5, ease: ease.pop });
  const redFlag = tl.channel('redFlag', 0);
  tl.tween(redFlag, 1, { at: voice.on(6, 'catch'), dur: 0.5, ease: ease.pop });
  const l6Out = tl.channel('l6Out', 0);
  tl.tween(l6Out, 1, { at: voice.at(7) + 0.4, dur: 0.6, ease: ease.move });

  // line 7: the console
  const row4 = tl.channel('row4', 0);
  tl.tween(row4, 1, { at: voice.on(7, 'console'), dur: 0.5, ease: ease.pop });
  const err = tl.channel('err', 0);
  tl.tween(err, 1, { at: voice.on(7, 'one error'), dur: 0.6, ease: ease.move });
  const allRed = tl.channel('allRed', 0);
  tl.tween(allRed, 1, { at: voice.on(7, 'whole book'), dur: 0.8, ease: ease.linear });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(7, 'fails'), dur: 0.4, ease: ease.pop });
  const l7Out = tl.channel('l7Out', 0);
  tl.tween(l7Out, 1, { at: voice.at(8) + 0.5, dur: 0.6, ease: ease.move });

  // line 8: screenshots go with the pull request
  const shots = tl.channel('shots', 0);
  tl.tween(shots, 1, { at: voice.on(8, 'screenshot') - 0.3, dur: 1.6, ease: ease.linear });
  const midTag = tl.channel('midTag', 0);
  tl.tween(midTag, 1, { at: voice.on(8, 'mid-play'), dur: 0.5, ease: ease.enter });
  tl.tween(midTag, 0, { at: voice.on(8, 'human'), dur: 0.4, ease: ease.move });
  const pr = tl.channel('pr', 0);
  tl.tween(pr, 1, { at: voice.on(8, 'ships') - 0.2, dur: 0.6, ease: ease.enter });
  const toPr = tl.channel('toPr', 0);
  tl.tween(toPr, 1, { at: voice.on(8, 'pull request'), dur: 0.8, ease: ease.move });
  const human8 = tl.channel('human8', 0);
  tl.tween(human8, 1, { at: voice.on(8, 'human'), dur: 0.5, ease: ease.pop });

  // line 9: a warning, not a deleted branch; station four
  const warn = tl.channel('warn', 0);
  tl.tween(warn, 1, { at: voice.on(9, 'warning') - 0.1, dur: 0.8, ease: ease.move });
  const branch = tl.channel('branch', 0);
  tl.tween(branch, 1, { at: voice.on(9, 'not a deleted'), dur: 0.5, ease: ease.enter });
  const lit = tl.channel('lit', 3);
  tl.tween(lit, 4, { at: voice.on(9, 'station'), dur: 0.7, ease: ease.enter });

  return {
    tl, cam, life, win, spin, book, speaks, claim, scales, tilt, server, feed, headless, bookOut, tabs, tabWalk, spinner,
    drawing, rows, tick1, realTag, blank, spinX, l2Out, seek, row2, sum, zero, zeroX, row3, snapA, watch, ms, snapB, alive,
    frozen, ident, stuck, fail, snapsOut, tiles, passes, person, redFlag, l6Out, row4, err, allRed, stamp, l7Out, shots,
    midTag, pr, toPr, human8, warn, branch, lit,
  };
}
const scene = buildScene();

// ───────── pieces ─────────
/** the book's drawing as the browser shows it: the snake ring, turned by `a` */
function Drawing({ x, y, r, a, opacity = 1, id }: { x: number; y: number; r: number; a: number; opacity?: number; id: string }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.45} fill={TEAL_HI} opacity={0.06} />
      <Snake cx={x} cy={y} r={r} width={r * 0.17} a0={a} id={id} />
      {[0, 1, 2, 3, 4].map((k) => {
        const ang = a * 0.6 + (k * Math.PI * 2) / 5;
        return <circle key={k} cx={x + r * 0.52 * Math.cos(ang)} cy={y + r * 0.52 * Math.sin(ang)} r={r * 0.07} fill={k % 2 ? TEAL_GLOW : '#ffffff'} />;
      })}
    </g>
  );
}

function Thumb({ x, y, w, h, children, label, opacity = 1 }: { x: number; y: number; w: number; h: number; children?: ReactNode; label?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#0c151d" stroke="#5b6b80" strokeWidth={2} />
      {children}
      {label && (
        <g>
          <rect x={x + 6} y={y + 6} width={label.length * 11 + 16} height={28} rx={6} fill="#1d2a36" opacity={0.92} />
          <T x={x + 14} y={y + 27} size={20} weight={700} color={INK}>
            {label}
          </T>
        </g>
      )}
    </g>
  );
}

function CheckRow({ i, u, text, state, color }: { i: number; u: number; text: string; state: number; color?: string }) {
  if (u <= 0.001) return null;
  const y = ROW_Y[i];
  const good = state > 0;
  const bad = state < 0;
  return (
    <g opacity={u} transform={`translate(${(1 - u) * 20} 0)`}>
      {good ? <Tick x={RC + 18} y={y - 9} r={17} u={Math.min(1, state)} /> : bad ? <Cross x={RC + 18} y={y - 9} r={17} u={Math.min(1, -state)} /> : <circle cx={RC + 18} cy={y - 9} r={15} fill="none" stroke="#6b7888" strokeWidth={3} />}
      <T x={RC + 48} y={y} size={26} weight={700} color={color ?? (bad ? BAD : INK)}>
        {text}
      </T>
    </g>
  );
}

// ───────── render ─────────
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const win = s.get(scene.win);
  const spinA = s.get(scene.spin);
  const book = s.get(scene.book) * (1 - s.get(scene.bookOut));
  const claim = s.get(scene.claim);
  const scales = s.get(scene.scales);
  const tilt = s.get(scene.tilt);
  const server = s.get(scene.server);
  const feed = s.get(scene.feed);
  const headless = s.get(scene.headless);
  const tabs = s.get(scene.tabs);
  const tabWalk = s.get(scene.tabWalk);
  const spinner = s.get(scene.spinner);
  const drawing = s.get(scene.drawing);
  const rows = s.get(scene.rows);
  const seek = s.get(scene.seek);

  const frozen = s.get(scene.frozen);
  const fail = s.get(scene.fail);
  const passes = s.get(scene.passes);
  const alive = s.get(scene.alive);
  const l6Out = s.get(scene.l6Out);
  const l7Out = s.get(scene.l7Out);

  const err = s.get(scene.err) * (1 - l7Out);
  const allRed = s.get(scene.allRed) * (1 - l7Out);
  const stamp = s.get(scene.stamp) * (1 - l7Out);

  // the scrubber knob: plays along slowly, jumps to the middle when the gate seeks, stops while the picture is frozen
  const mountT = voice.on(2, 'mounted');
  const seekT = voice.on(3, 'seeks');
  const pace = 0.012;
  const runFor = (a: number, b: number) => Math.max(0, Math.min(s.t, b) - a);
  const before = clamp01(runFor(mountT, seekT) * pace);
  const after = 0.5 + (runFor(seekT + 0.7, voice.on(5, 'frozen')) + runFor(voice.at(7), voice.duration)) * pace;
  const knobFrac = seek <= 0 ? before : seek < 1 ? lerp(before, 0.5, seek) : after;

  // snapshots
  const snapA = s.get(scene.snapA);
  const snapB = s.get(scene.snapB);
  const ident = s.get(scene.ident);
  const snapsOut = s.get(scene.snapsOut);
  const aAngle = (voice.on(4, 'snapshot') - voice.on(2, 'mounted')) * 0.6;
  const bAngle = (voice.on(4, 'another') - voice.on(2, 'mounted')) * 0.6;
  const frozenAngle = (voice.on(5, 'frozen') - voice.on(2, 'mounted')) * 0.6;
  const watch = s.get(scene.watch) * (1 - snapsOut);
  const ms = s.get(scene.ms);
  const stuck = s.get(scene.stuck);

  // row 3's words follow what it says now
  let row3Text = 'alive?';
  let row3State = 0;
  if (alive > 0) {
    row3Text = 'different = alive';
    row3State = alive;
  }
  if (fail > 0) {
    row3Text = 'FAIL: frozen';
    row3State = -fail;
  }
  if (passes > 0) {
    row3Text = 'still passes';
    row3State = passes;
  }
  if (l6Out > 0.5) {
    row3Text = 'alive';
    row3State = 1;
  }
  let row4Text = 'console: 0 errors';
  let row4State = s.get(scene.row4);
  let row4Color: string = GOOD;
  if (err > 0.3 || s.t >= voice.on(7, 'one error') + 0.2) {
    row4Text = 'console: 1 error';
    row4State = -1;
    row4Color = BAD;
  }
  const warn = s.get(scene.warn);

  // screenshots and the pull request
  const shots = s.get(scene.shots);
  const pr = s.get(scene.pr);
  const toPr = s.get(scene.toPr);
  const human8 = s.get(scene.human8);
  const branch = s.get(scene.branch);

  const tabColor = (i: number) => {
    if (allRed > 0 && clamp01(allRed * 5 - Math.abs(i - 2) * 1.5) > 0.5) return BAD;
    if (i === 2 && err > 0.4) return BAD;
    if (tabWalk > 0 && tabWalk < 5.01 && i < tabWalk) return TEAL;
    return '#22303c';
  };

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-win`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16232e" />
          <stop offset="1" stopColor="#0b1218" />
        </linearGradient>
        <radialGradient id={`${ID}-view`} cx="50%" cy="50%" r="65%">
          <stop offset="0" stopColor="#123038" />
          <stop offset="1" stopColor="#0a141b" />
        </radialGradient>
      </defs>

      {/* the browser */}
      <g opacity={win} transform={`translate(0 ${(1 - win) * 30})`}>
        <rect x={B.x - 12} y={B.y - 12} width={B.w + 24} height={B.h + 24} rx={30} fill={TEAL_HI} opacity={0.05} />
        <rect x={B.x} y={B.y} width={B.w} height={B.h} rx={20} fill={`url(#${ID}-win)`} stroke={stamp > 0.5 ? BAD : TEAL} strokeWidth={3} />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={B.x + 24 + k * 20} cy={B.y + 25} r={6.5} fill={['#f2645f', '#f0a830', '#34d399'][k]} opacity={0.8} />
        ))}
        {/* chapter tabs */}
        {tabs > 0 &&
          [0, 1, 2, 3, 4].map((i) => (
            <g key={i} opacity={tabs}>
              <rect x={TAB_X(i)} y={B.y + 8} width={84} height={36} rx={9} fill={tabColor(i)} stroke={i === Math.floor(tabWalk) && tabWalk < 5 ? TEAL_GLOW : '#3b4f61'} strokeWidth={2} />
              <T x={TAB_X(i) + 42} y={B.y + 34} size={22} weight={700} anchor="middle" color={INK}>
                {`ch ${i + 1}`}
              </T>
              {i === 2 && err > 0.4 && (
                <g>
                  <circle cx={TAB_X(i) + 80} cy={B.y + 10} r={11} fill={BAD} stroke="#0b1218" strokeWidth={2} />
                  <T x={TAB_X(i) + 80} y={B.y + 17} size={20} weight={900} anchor="middle" color="#ffffff">
                    !
                  </T>
                </g>
              )}
            </g>
          ))}
        <rect x={V.x} y={V.y} width={V.w} height={V.h} rx={12} fill={`url(#${ID}-view)`} />

        {/* line 0: the book, before it is opened */}
        {book > 0 && (
          <g>
            <Book x={VC.x} y={VC.y} s={1.25 * (0.6 + 0.4 * s.get(scene.book))} opacity={book} id={`${ID}-book`} />
            {s.get(scene.speaks) > 0 &&
              [0, 1, 2].map((k) => {
                const ph = (life * 0.8 + k / 3) % 1;
                return <path key={k} d={`M${VC.x + 70 + ph * 50},${VC.y - 36} Q${VC.x + 90 + ph * 50},${VC.y} ${VC.x + 70 + ph * 50},${VC.y + 36}`} fill="none" stroke={TEAL_GLOW} strokeWidth={5} strokeLinecap="round" opacity={book * s.get(scene.speaks) * (1 - ph)} />;
              })}
          </g>
        )}
        {claim > 0 && (
          <g transform={`translate(${VC.x} ${VC.y + 4}) rotate(-8) scale(${1.4 - 0.4 * claim})`} opacity={clamp01(claim * 1.5)}>
            <rect x={-150} y={-46} width={300} height={92} rx={12} fill="none" stroke={INK} strokeWidth={6} />
            <T x={0} y={20} size={56} weight={900} anchor="middle" color={INK}>
              it plays?
            </T>
          </g>
        )}
        {headless > 0 && (
          <g opacity={headless}>
            <T x={VC.x} y={V.y + V.h - 30} size={34} weight={800} anchor="middle" color={DIM}>
              headless = no screen
            </T>
          </g>
        )}

        {/* the scene: spinner, then the real drawing */}
        {spinner > 0 && (
          <g transform={`translate(${VC.x} ${VC.y}) rotate(${life * 300})`} opacity={spinner}>
            <circle r={36} fill="none" stroke="#33485a" strokeWidth={9} />
            <path d="M0,-36 A36,36 0 0 1 36,0" fill="none" stroke="#8da2be" strokeWidth={9} strokeLinecap="round" />
          </g>
        )}
        <Drawing x={VC.x} y={VC.y} r={104} a={spinA} opacity={drawing} id={`${ID}-draw`} />
        {s.get(scene.realTag) > 0 && (
          <T x={VC.x} y={V.y + V.h - 22} size={26} weight={700} anchor="middle" color={TEAL_GLOW} opacity={s.get(scene.realTag)}>
            a real drawing
          </T>
        )}
        {/* frame zero, crossed: anyone can render it */}
        {s.get(scene.zero) > 0 && (
          <g opacity={s.get(scene.zero)}>
            <rect x={V.x + 16} y={V.y + V.h - 124} width={168} height={108} rx={10} fill="#0c151d" stroke="#5b6b80" strokeWidth={2} />
            <Drawing x={V.x + 100} y={V.y + V.h - 70} r={30} a={0} id={`${ID}-zero`} />
            <Strike x0={V.x + 22} y0={V.y + V.h - 22} x1={V.x + 178} y1={V.y + V.h - 118} u={s.get(scene.zeroX)} width={6} />
            <T x={V.x + 196} y={V.y + V.h - 28} size={24} weight={700} color={DIM}>
              frame zero is easy
            </T>
          </g>
        )}
        {/* line 7: the error line */}
        {err > 0 && (
          <g opacity={err} transform={`translate(0 ${(1 - err) * -30})`}>
            <rect x={V.x + 14} y={V.y + 14} width={360} height={44} rx={8} fill="#2a0f12" stroke={BAD} strokeWidth={2} />
            <T x={V.x + 30} y={V.y + 44} size={24} mono weight={700} color={BAD}>
              ✕ error in chapter 3
            </T>
          </g>
        )}
        {stamp > 0 && (
          <g transform={`translate(${VC.x} ${VC.y + 10}) rotate(-10) scale(${1.5 - 0.5 * stamp})`} opacity={clamp01(stamp * 1.5)}>
            <rect x={-250} y={-56} width={500} height={112} rx={14} fill="#2a0f12" fillOpacity={0.8} stroke={BAD} strokeWidth={7} />
            <T x={0} y={22} size={60} weight={900} anchor="middle" color={BAD}>
              BOOK FAILS
            </T>
          </g>
        )}

        {/* the scrubber */}
        {drawing > 0 && (
          <g opacity={drawing}>
            <rect x={SCRUB.x0} y={SCRUB.y - 4} width={SCRUB.x1 - SCRUB.x0} height={8} rx={4} fill="#2a3c4c" />
            <rect x={SCRUB.x0} y={SCRUB.y - 4} width={(SCRUB.x1 - SCRUB.x0) * clamp01(knobFrac)} height={8} rx={4} fill={TEAL} />
            <circle cx={lerp(SCRUB.x0, SCRUB.x1, clamp01(knobFrac))} cy={SCRUB.y} r={11} fill="#ffffff" stroke={TEAL} strokeWidth={3} />
            {s.get(scene.sum) > 0 && <path d={`M${(SCRUB.x0 + SCRUB.x1) / 2},${SCRUB.y - 22} V${SCRUB.y + 18}`} stroke={TEAL_GLOW} strokeWidth={3} strokeDasharray="4 5" opacity={s.get(scene.sum)} />}
          </g>
        )}
      </g>

      {/* line 0: the scales */}
      {scales > 0 && (
        <g opacity={scales}>
          {(() => {
            const px = 1015;
            const py = 250;
            const ang = -0.22 * tilt; // evidence side (left) goes down
            const L = 150;
            const lx = px - L * Math.cos(ang);
            const ly = py + L * Math.sin(-ang) * -1;
            const rx = px + L * Math.cos(ang);
            const ry = py - L * Math.sin(-ang) * -1;
            const left = { x: lx, y: py - L * Math.sin(ang) };
            const right = { x: rx, y: py + L * Math.sin(ang) };
            void ly;
            void ry;
            return (
              <g>
                <path d={`M${px},${py} V${py + 200} M${px - 60},${py + 200} H${px + 60}`} stroke="#8796a8" strokeWidth={7} strokeLinecap="round" />
                <path d={`M${left.x},${left.y} L${right.x},${right.y}`} stroke="#c3ccd6" strokeWidth={8} strokeLinecap="round" />
                <circle cx={px} cy={py} r={10} fill="#c3ccd6" />
                {[
                  { p: left, name: 'evidence', c: GOOD, w: 3 },
                  { p: right, name: 'confidence', c: DIM, w: 1 },
                ].map((pan) => (
                  <g key={pan.name}>
                    <path d={`M${pan.p.x},${pan.p.y} L${pan.p.x - 50},${pan.p.y + 70} M${pan.p.x},${pan.p.y} L${pan.p.x + 50},${pan.p.y + 70}`} stroke="#8796a8" strokeWidth={3} />
                    <path d={`M${pan.p.x - 62},${pan.p.y + 70} Q${pan.p.x},${pan.p.y + 104} ${pan.p.x + 62},${pan.p.y + 70} Z`} fill="#c3ccd6" />
                    {Array.from({ length: pan.w }, (_, k) => (
                      <rect key={k} x={pan.p.x - 34 + k * 24} y={pan.p.y + 36} width={20} height={30} rx={3} fill={PAPER} stroke="#8a9aa8" strokeWidth={1.5} />
                    ))}
                    {pan.w === 1 && <circle cx={pan.p.x} cy={pan.p.y + 56} r={10} fill="#8796a8" />}
                    <T x={pan.p.x} y={pan.p.y + 136} size={28} weight={750} anchor="middle" color={pan.c}>
                      {pan.name}
                    </T>
                  </g>
                ))}
              </g>
            );
          })()}
        </g>
      )}

      {/* line 1: the built shelf, served for real */}
      {server > 0 && (
        <g opacity={server}>
          <rect x={920} y={230} width={220} height={170} rx={18} fill="#13202b" stroke="#5b6b80" strokeWidth={2.5} />
          {[0, 1].map((r) => (
            <g key={r}>
              <rect x={940} y={300 + r * 66} width={180} height={7} rx={3} fill="#8796a8" />
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} x={948 + k * 28} y={300 + r * 66 - 44 + (k % 3) * 4} width={20} height={44 - (k % 3) * 4} rx={3} fill={[TEAL, '#4b6072', TEAL_HI, '#6b7888', TEAL, '#4b6072'][(k + r) % 6]} />
              ))}
            </g>
          ))}
          <T x={1030} y={442} size={28} weight={750} anchor="middle">
            built shelf
          </T>
          {feed > 0 && (
            <g>
              <path d={`M918,315 H${lerp(918, B.x + B.w + 6, feed)}`} stroke={TEAL_GLOW} strokeWidth={5} strokeDasharray="6 10" strokeDashoffset={life * 30} strokeLinecap="round" />
              {feed > 0.9 && <path d={`M${B.x + B.w + 22},303 L${B.x + B.w + 6},315 L${B.x + B.w + 22},327`} fill="none" stroke={TEAL_GLOW} strokeWidth={5} strokeLinecap="round" />}
            </g>
          )}
        </g>
      )}

      {/* the checklist */}
      <CheckRow i={0} u={rows} text="scene mounted" state={s.get(scene.tick1)} />
      <CheckRow i={1} u={s.get(scene.row2)} text="mid-chapter" state={s.get(scene.row2)} />
      <CheckRow i={2} u={s.get(scene.row3)} text={row3Text} state={row3State} color={row3State > 0 ? (row3Text === 'still passes' ? WARN : INK) : undefined} />
      {s.get(scene.row4) > 0 && (
        <g opacity={warn > 0 ? 1 - warn : 1}>
          <CheckRow i={3} u={s.get(scene.row4)} text={row4Text} state={row4State} color={row4Color} />
        </g>
      )}

      {/* line 2: not a blank panel, not a spinner */}
      {s.get(scene.blank) > 0 && (
        <g opacity={1 - s.get(scene.l2Out)}>
          <Thumb {...SLOT[0]} label="blank panel" opacity={s.get(scene.blank)}>
            <Cross x={SLOT[0].x + SLOT[0].w / 2} y={SLOT[0].y + 62} r={20} u={s.get(scene.blank)} />
          </Thumb>
          {s.get(scene.spinX) > 0 && (
            <Thumb {...SLOT[1]} label="spinner" opacity={s.get(scene.spinX)}>
              <g transform={`translate(${SLOT[1].x + 70} ${SLOT[1].y + 64}) rotate(${life * 300})`}>
                <circle r={16} fill="none" stroke="#33485a" strokeWidth={5} />
                <path d="M0,-16 A16,16 0 0 1 16,0" fill="none" stroke="#8da2be" strokeWidth={5} strokeLinecap="round" />
              </g>
              <Cross x={SLOT[1].x + 140} y={SLOT[1].y + 62} r={20} u={s.get(scene.spinX)} />
            </Thumb>
          )}
        </g>
      )}

      {/* line 3: the sum */}
      {s.get(scene.sum) > 0 && (
        <g opacity={s.get(scene.sum)}>
          <T x={RC} y={430} size={34} mono weight={750} color={TEAL_GLOW}>
            60 s × 0.5 = 30 s
          </T>
          <T x={RC} y={468} size={24} italic color={DIM}>
            an example
          </T>
        </g>
      )}

      {/* line 4–5: two snapshots, 700 ms apart */}
      {snapA > 0 && snapsOut < 1 && (
        <g opacity={1 - snapsOut}>
          {(() => {
            const sx = lerp(VC.x - 100, SLOT[0].x, snapA);
            const sy = lerp(VC.y - 50, SLOT[0].y, snapA);
            return (
              <Thumb x={sx} y={sy} w={SLOT[0].w} h={SLOT[0].h} label="snapshot 1">
                <Drawing x={sx + 130} y={sy + 54} r={34} a={aAngle} id={`${ID}-snapA`} />
              </Thumb>
            );
          })()}
          {snapB > 0 &&
            (() => {
              const sx = lerp(VC.x - 100, SLOT[1].x, snapB);
              const sy = lerp(VC.y - 50, SLOT[1].y, snapB);
              const ang = frozen > 0 ? aAngle : bAngle;
              return (
                <Thumb x={sx} y={sy} w={SLOT[1].w} h={SLOT[1].h} label="snapshot 2">
                  <Drawing x={sx + 130} y={sy + 54} r={34} a={ang} id={`${ID}-snapB`} />
                  {ident > 0 && (
                    <g opacity={ident}>
                      <Cross x={sx + SLOT[1].w - 22} y={sy + SLOT[1].h - 22} r={18} u={ident} />
                    </g>
                  )}
                </Thumb>
              );
            })()}
          {alive > 0 && fail <= 0 && (
            <T x={(SLOT[0].x + SLOT[0].w + SLOT[1].x) / 2} y={SLOT[0].y + SLOT[0].h + 34} size={24} weight={750} anchor="middle" color={GOOD} opacity={alive}>
              different
            </T>
          )}
          {ident > 0 && (
            <T x={(SLOT[0].x + SLOT[0].w + SLOT[1].x) / 2} y={SLOT[0].y + SLOT[0].h + 34} size={24} weight={750} anchor="middle" color={BAD} opacity={ident}>
              identical
            </T>
          )}
        </g>
      )}
      {watch > 0 && (
        <g opacity={watch}>
          {(() => {
            const wx = (SLOT[0].x + SLOT[0].w + SLOT[1].x) / 2;
            const wy = SLOT[0].y + 52;
            const handA = stuck > 0 ? 0.3 : (ms / 1000) * Math.PI * 2 + (s.t > voice.on(4, 'seven') + 0.7 ? (s.t - voice.on(4, 'seven') - 0.7) * Math.PI * 2 : 0);
            return (
              <g>
                <circle cx={wx} cy={wy} r={13} fill="#0b141c" stroke={stuck > 0 ? BAD : INK} strokeWidth={3} />
                <rect x={wx - 3} y={wy - 20} width={6} height={6} rx={2} fill={INK} />
                <path d={`M${wx},${wy} L${wx + 9 * Math.sin(handA)},${wy - 9 * Math.cos(handA)}`} stroke={stuck > 0 ? BAD : TEAL_GLOW} strokeWidth={3} strokeLinecap="round" />
                <T x={wx} y={SLOT[0].y - 14} size={24} mono weight={750} anchor="middle" color={stuck > 0 ? BAD : TEAL_GLOW}>
                  {stuck > 0 ? 'stuck' : `${Math.round(ms)} ms`}
                </T>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 6: a frozen picture over live sound */}
      {s.get(scene.tiles) > 0 && l6Out < 1 && (
        <g opacity={s.get(scene.tiles) * (1 - l6Out)}>
          <Thumb {...SLOT[0]} label="picture frozen">
            <Drawing x={SLOT[0].x + 60} y={SLOT[0].y + 66} r={24} a={frozenAngle} id={`${ID}-frz`} />
            <g transform={`translate(${SLOT[0].x + 150} ${SLOT[0].y + 66})`} stroke="#bfe9ff" strokeWidth={4} strokeLinecap="round">
              {[0, 60, 120].map((r) => (
                <path key={r} d="M0,-20 V20" transform={`rotate(${r})`} />
              ))}
            </g>
          </Thumb>
          <Thumb {...SLOT[1]} label="sound playing">
            {Array.from({ length: 14 }, (_, k) => {
              const h = 10 + 26 * Math.abs(Math.sin(life * 6 + k * 0.8));
              return <rect key={k} x={SLOT[1].x + 20 + k * 12} y={SLOT[1].y + 66 - h / 2} width={6} height={h} rx={3} fill={TEAL_GLOW} />;
            })}
          </Thumb>
          {s.get(scene.redFlag) > 0 && (
            <g transform={`translate(${SLOT[0].x + SLOT[0].w - 26} ${SLOT[0].y + 4}) scale(${s.get(scene.redFlag)})`}>
              <path d="M0,0 V56" stroke={INK} strokeWidth={4} strokeLinecap="round" />
              <path d="M2,2 L34,12 L2,24 Z" fill={BAD} />
            </g>
          )}
        </g>
      )}
      {s.get(scene.person) > 0 && l6Out < 1 && (
        <g opacity={s.get(scene.person) * (1 - l6Out)}>
          <Human x={B.x + B.w - 46} y={B.y + B.h - 92} r={34} />
          <T x={RC} y={372} size={24} weight={750} color={AMBER}>
            only a person catches it
          </T>
        </g>
      )}

      {pr > 0 && (
        <g opacity={pr}>
          <rect x={PR.x} y={PR.y} width={PR.w} height={PR.h} rx={16} fill="#122019" stroke={GOOD} strokeWidth={2.5} />
          {/* the pull-request mark: a branch that stays */}
          <g transform={`translate(${PR.x + 132} ${PR.y + 43})`} stroke={GOOD} strokeWidth={4} fill="none">
            <circle cx={0} cy={-20} r={7} />
            <circle cx={0} cy={20} r={7} />
            <path d="M0,-13 V13" />
            <circle cx={30} cy={20} r={7} />
            <path d="M30,13 V-6 Q30,-20 14,-20" />
          </g>
          <T x={PR.x + 178} y={PR.y + 36} size={24} weight={750} color={INK}>
            pull request
          </T>
          <T x={PR.x + 178} y={PR.y + 66} size={22} weight={600} color={DIM} opacity={1 - branch}>
            with evidence
          </T>
          <T x={PR.x + 178} y={PR.y + 66} size={22} weight={700} color={GOOD} opacity={branch}>
            branch kept
          </T>
        </g>
      )}
      {/* line 8: a screenshot per chapter, onto the pull request */}
      {shots > 0 && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const u = clamp01(shots * 5 - i);
            if (u <= 0) return null;
            const stackX = lerp(SLOT[0].x + 10 + i * 8, PR.x + 18 + i * 8, toPr);
            const stackY = lerp(SLOT[0].y + 6 - i * 6, PR.y + 12 - i * 5, toPr);
            const x = lerp(VC.x - 60, stackX, u);
            const y = lerp(VC.y - 36, stackY, u);
            const sc = lerp(1, 0.7, toPr);
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
                <rect x={0} y={0} width={120} height={72} rx={8} fill="#0c151d" stroke={i === 2 ? TEAL_GLOW : '#7d8e9e'} strokeWidth={2} />
                <Drawing x={60} y={36} r={22} a={i * 1.3} id={`${ID}-shot${i}`} />
              </g>
            );
          })}
          <T x={SLOT[0].x + 160} y={SLOT[0].y + 56} size={24} weight={700} color={DIM} opacity={s.get(scene.midTag) * (1 - pr)}>
            mid-chapter screenshot
          </T>
        </g>
      )}
      {human8 > 0 && (
        <Human x={RC + 32} y={PR.y + 44} r={28} opacity={human8} hand={false} />
      )}
      {warn > 0 && (
        <g>
          {(() => {
            const x = lerp(RC + 48, PR.x + PR.w - 40, warn);
            const y = lerp(ROW_Y[3] - 9, PR.y - 6, warn);
            return (
              <g transform={`translate(${x} ${y})`}>
                <path d="M0,-24 L26,20 L-26,20 Z" fill={WARN} stroke="#5a4a00" strokeWidth={2} strokeLinejoin="round" />
                <T x={0} y={15} size={26} weight={900} anchor="middle" color="#3a3000">
                  !
                </T>
              </g>
            );
          })()}
          <T x={RC} y={ROW_Y[3]} size={26} weight={750} color={WARN} opacity={clamp01(warn * 2 - 1)}>
            warning, not deletion
          </T>
        </g>
      )}

      <StationRing lit={s.get(scene.lit)} label="Station 4: proven to play" labelU={clamp01(s.get(scene.lit) - 3)} pulse={3} pulseU={s.get(scene.lit) < 3.5 ? 0.5 + 0.5 * Math.sin(life * 2.4) : 0} />
    </Camera>
  );
}

export const vizScene = () => scene;
