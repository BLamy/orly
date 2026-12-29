// Prompt Caching, chapter 3: a marker pins the stable prefix, the server files it on the shelf, and a gold fuse around
// the shelf burns down — every hit rewinds it, silence lets it win; a second ring holds an hour; a second marker keeps
// a long chat within reach; the receipt itemizes it all.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Bracket,
  CastDefs,
  Cell,
  DIM,
  FUSE,
  Flag,
  Fuse,
  GREEN,
  HEAD,
  INK,
  KIND_COLOR,
  Label,
  MISS,
  ReadHead,
  Receipt,
  SOFT,
  Shelf,
  ShelfGlow,
  WRITE,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
} from './cast';
import type { Kind } from './cast';

const voice = voiceTrack(recording);
const UID = 'prompt-caching-3';

// ── the example from the last chapter: 26 stable blocks, 6 new; 1 cell = 1 block ──
const PREFIX = 26;
const TAPE = 32;
const PA = 35; // pitch while the tape is 32 cells
const XA = 82;
const PB = 33; // pitch for the 35-block chat of line 8
const XB = 63;
const LONG = 35;
const ENTRY = 15; // the earlier write sits at block 15
const CW = 31;
const CH = 72;
const Y_SH = 160; // the shelf row
const Y_R = 340; // the request row
const kindOf = (j: number): Kind => (j < 8 ? 'tools' : j < 16 ? 'sys' : j < PREFIX ? 'msg' : 'new');
const kindLong = (j: number): Kind => (j < 8 ? 'tools' : j < 16 ? 'sys' : j < LONG - 3 ? 'msg' : 'new');
const xa = (j: number) => XA + j * PA;
const xb = (j: number) => XB + j * PB;

// the fuse goes round the shelved prefix
const RING = { x: xa(0) - 16, y: Y_SH - 22, w: PREFIX * PA - 4 + 32, h: CH + 70, r: 28 };
const OUTER = { x: RING.x - 26, y: RING.y - 26, w: RING.w + 52, h: RING.h + 52, r: 40 };

// a busy conversation: request times in minutes; the first one writes, the rest read
const DOTS = [0, 1.2, 2.3, 3.6, 4.7, 5.9, 7.0, 8.2];
const TTL = 5;
const T_AXIS = { x0: 110, x1: 1150, y: 404, max: 16 };
const tX = (m: number) => T_AXIS.x0 + ((T_AXIS.x1 - T_AXIS.x0) * m) / T_AXIS.max;
const clock = (min: number) => {
  const sec = Math.max(0, Math.round(min * 60));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const A = (line: number, w: string) => voice.on(line, w);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  type C = ReturnType<typeof ch>;
  const to = (c: C, v: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });
  const lin = (c: C, v: number, at: number, dur: number) => tl.tween(c, v, { at, dur, ease: ease.linear });

  // line 0: opt in with a marker; everything up to here
  const tapeIn = ch('tapeIn');
  const optIn = ch('optIn');
  const flagUp = ch('flagUp');
  const plant = ch('plant');
  const ccLbl = ch('ccLbl');
  const ribbon = ch('ribbon');
  const upTo = ch('upTo');
  to(tapeIn, 1, 0.05, 0.6);
  to(optIn, 1, A(0, 'opt in'), 0.5, ease.pop);
  to(flagUp, 1, A(0, 'marker'), 0.5, ease.pop);
  to(ccLbl, 1, A(0, 'cache control'));
  to(plant, 1, A(0, 'one content block'), 0.6, ease.move);
  to(ribbon, 1, A(0, 'everything up to here'), 1.6, ease.draw);
  to(upTo, 1, A(0, 'everything up to here'));

  // line 1: on the wire, one tiny field
  const card = ch('card');
  const eph = ch('eph');
  const lastBlk = ch('lastBlk');
  to(optIn, 0, voice.at(1), 0.4);
  to(ccLbl, 0, A(1, 'one tiny'), 0.3);
  to(card, 1, A(1, 'one tiny'), 0.7, ease.move);
  to(eph, 1, A(1, 'ephemeral'));
  lin(lastBlk, 1, A(1, 'last block'), 1.6);

  // line 2: read once, file it on the shelf: the cache write
  const sweepA = ch('sweepA');
  const lift = ch('lift');
  const writeLbl = ch('writeLbl');
  const writeGlow = ch('writeGlow');
  const rcpt = ch('rcpt');
  const rcptGlow = ch('rcptGlow');
  to(card, 0, voice.at(2), 0.6, ease.move);
  to(eph, 0, voice.at(2), 0.4);
  to(upTo, 0, voice.at(2), 0.4);
  lin(sweepA, 1, A(2, 'expensive') - 0.3, 1.6);
  to(lift, 1, A(2, 'files'), 1.1, ease.move);
  to(writeLbl, 1, A(2, 'cache write'));
  lin(writeGlow, 1, A(2, 'cache write'), 1.4);
  to(rcpt, 1, A(2, 'receipt'), 0.7, ease.move);
  to(rcptGlow, 1, A(2, 'creation'));

  // line 3: the fuse — five minutes to live
  const ring = ch('ring');
  const left = ch('left', TTL);
  const clockOn = ch('clockOn');
  const noTraffic = ch('noTraffic');
  to(writeLbl, 0, voice.at(3), 0.4);
  to(rcpt, 0, voice.at(3), 0.5, ease.move);
  to(ring, 1, A(3, 'fuse'), 1.0, ease.draw);
  to(clockOn, 1, A(3, 'five minutes'));
  lin(left, 0.33, A(3, 'five minutes'), A(3, 'gone') - A(3, 'five minutes'));
  to(noTraffic, 1, A(3, 'no traffic'));

  // line 4: a hit reads the shelf and rewinds the fuse
  const req4 = ch('req4');
  const green4 = ch('green4');
  const tail4 = ch('tail4');
  const hitLbl = ch('hitLbl');
  const flash = ch('flash');
  const backLbl = ch('backLbl');
  to(noTraffic, 0, voice.at(4), 0.4);
  lin(left, 0.2, A(3, 'gone') + 0.1, A(4, 'resets') - A(3, 'gone') - 0.1);
  to(req4, 1, A(4, 'hit'), 1.0, ease.move);
  lin(green4, 1, A(4, 'reads'), 1.4);
  to(hitLbl, 1, A(4, 'reads'));
  lin(tail4, 1, A(4, 'reads') + 1.4, 0.8);
  tl.tween(left, TTL, { at: A(4, 'resets'), dur: 0.3, ease: ease.pop });
  lin(flash, 1, A(4, 'resets'), 0.9);
  to(backLbl, 1, A(4, 'resets'));

  // lines 5–6: a busy conversation on a timeline, then a long quiet
  const t5 = voice.at(5) + 0.1;
  const tEnd = A(6, 'wins');
  const req4out = ch('req4out');
  const axis = ch('axis');
  const sim = ch('sim');
  const timed = ch('timed');
  const warm = ch('warm');
  const once = ch('once');
  const quiet = ch('quiet');
  to(req4out, 1, voice.at(5), 0.5);
  to(hitLbl, 0, voice.at(5), 0.4);
  to(backLbl, 0, voice.at(5), 0.4);
  to(axis, 1, voice.at(5), 0.6, ease.draw);
  tl.set(timed, 1, t5);
  lin(sim, DOTS[DOTS.length - 1] + TTL, t5, tEnd - t5);
  to(warm, 1, A(5, 'warm'));
  to(once, 1, A(5, 'wrote'));
  to(quiet, 1, A(6, 'quiet'));

  // line 6: the fuse wins, the shelf clears, a cold start
  const expired = ch('expired');
  const fall = ch('fall');
  const req6 = ch('req6');
  const sweep6 = ch('sweep6');
  const rewrite = ch('rewrite');
  const refill = ch('refill');
  const coldLbl = ch('coldLbl');
  to(warm, 0, A(6, 'wins'), 0.4);
  to(expired, 1, A(6, 'wins'), 0.4, ease.pop);
  to(fall, 1, A(6, 'shelf clears'), 1.0, ease.move);
  to(axis, 0, A(6, 'next request') - 0.6, 0.5);
  to(once, 0, A(6, 'next request') - 0.6, 0.4);
  to(quiet, 0, A(6, 'next request') - 0.6, 0.4);
  to(req6, 1, A(6, 'next request'), 0.9, ease.move);
  to(coldLbl, 1, A(6, 'cold'));
  lin(sweep6, 1, A(6, 'full read'), 0.9);
  to(rewrite, 1, A(6, 'full write'), 0.9, ease.move);
  to(expired, 0, A(6, 'full write'), 0.4);
  tl.set(timed, 0, A(6, 'full write'));
  to(refill, 1, A(6, 'full write') + 0.3, 0.8, ease.draw);

  // line 7: the one-hour tier
  const outer = ch('outer');
  const notch = ch('notch');
  const twelve = ch('twelve');
  const price1h = ch('price1h');
  const price5m = ch('price5m');
  to(req6, 0, voice.at(7), 0.5);
  to(coldLbl, 0, voice.at(7), 0.4);
  to(clockOn, 0, voice.at(7), 0.4);
  to(outer, 1, A(7, 'one hour'), 0.9, ease.move);
  lin(notch, 1, A(7, 'twelve'), 1.3);
  to(twelve, 1, A(7, 'twelve'));
  to(price1h, 1, A(7, 'twice'), 0.5, ease.pop);
  to(price5m, 1, A(7, 'quarter'), 0.5, ease.pop);

  // line 8: four markers, a 20-block look back, a second marker
  const morph = ch('morph');
  const ringOut = ch('ringOut');
  const req8 = ch('req8');
  const four = ch('four');
  const win = ch('win');
  const probe = ch('probe');
  const far = ch('far');
  const red8 = ch('red8');
  const flag2 = ch('flag2');
  const green8 = ch('green8');
  to(ringOut, 1, voice.at(8), 0.5);
  to(morph, 1, voice.at(8), 1.0, ease.move);
  to(req8, 1, voice.at(8) + 0.2, 1.0, ease.move);
  to(four, 1, A(8, 'four'), 0.5, ease.pop);
  to(win, 1, A(8, 'looks back'), 1.2, ease.draw);
  lin(probe, 1, A(8, 'looks back'), 2.2);
  to(far, 1, A(8, 'earlier write'));
  to(red8, 1, A(8, 'earlier write'), 0.5);
  to(four, 0, A(8, 'in a long'), 0.4);
  to(far, 0, A(8, 'second') - 0.3, 0.3);
  to(red8, 0, A(8, 'second'), 0.5);
  to(flag2, 1, A(8, 'second'), 0.5, ease.pop);
  lin(green8, 1, A(8, 'write is waiting'), 1.0);

  // line 9: the receipt
  const clear9 = ch('clear9');
  const roll = ch('roll');
  const lines = [ch('r1'), ch('r2'), ch('r3'), ch('r4'), ch('r5')];
  const burn9 = ch('burn9', TTL);
  to(clear9, 1, voice.at(9), 0.7, ease.move);
  to(roll, 1, A(9, 'receipt'), 1.2, ease.move);
  to(lines[0], 1, A(9, 'fresh input'));
  to(lines[1], 1, A(9, 'cache writes'));
  to(lines[2], 1, A(9, 'broken out'));
  to(lines[3], 1, A(9, 'by tier'));
  to(lines[4], 1, A(9, 'cache reads'));
  lin(burn9, 1.6, voice.at(9) + 0.7, voice.duration - voice.at(9) - 0.9);

  return {
    tl, life, tapeIn, optIn, flagUp, plant, ccLbl, ribbon, upTo, card, eph, lastBlk, sweepA, lift, writeLbl,
    writeGlow, rcpt, rcptGlow, ring, left, clockOn, noTraffic, req4, green4, tail4, hitLbl, flash, backLbl, req4out,
    axis, sim, timed, warm, once, quiet, expired, fall, req6, sweep6, rewrite, refill, coldLbl, outer, notch, twelve,
    price1h, price5m, morph, ringOut, req8, four, win, probe, far, red8, flag2, green8, clear9, roll, lines, burn9,
  };
}
const scene = buildScene();

function Tab({ x, y, text, color, opacity }: { x: number; y: number; text: string; color: string; opacity: number }) {
  if (opacity <= 0.003) return null;
  const w = text.length * 15.5 + 28;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - 21} width={w} height={40} rx={20} fill="#151b29" stroke={color} strokeWidth={2} />
      <text x={x + 14} y={y + 9} fontSize={27} fontWeight={700} fill={color} fontFamily="inherit">
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const t = s.t;
  const lift = g(scene.lift);
  const fall = g(scene.fall);
  const rewrite = g(scene.rewrite);
  const morph = g(scene.morph);
  const clear9 = g(scene.clear9);
  const sweepA = g(scene.sweepA);
  const timed = g(scene.timed);
  const sim = g(scene.sim);

  // ── how much fuse is left ──
  let left = g(scene.left);
  let lastDot = 0;
  if (timed > 0) {
    lastDot = DOTS.filter((d) => d <= sim + 1e-6).pop() ?? 0;
    left = Math.max(0, TTL - (sim - lastDot));
  }
  if (g(scene.expired) > 0 && g(scene.refill) <= 0) left = 0;
  const refill = g(scene.refill);
  if (rewrite > 0 && t >= voice.on(6, 'full write')) left = TTL * refill;
  if (clear9 > 0) left = g(scene.burn9);
  const frac = left / TTL;
  const hot = frac < 0.12 && frac > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(life * 11)) : 1;

  // ── where a shelved cell sits ──
  const shelfY = Y_SH + 100 * clear9;
  const shelfX = (j: number) => lerp(xa(j), xb(j), morph);
  const shelfW = lerp(CW, PB - 4, morph);
  const shelfN = (j: number) => (j < ENTRY ? 1 : 1 - morph);

  const cells: ReactElement[] = [];
  // the first tape: the request in lines 0–2, whose prefix is filed on the shelf
  const tapeIn = g(scene.tapeIn);
  const lastBlk = g(scene.lastBlk);
  const writeGlow = g(scene.writeGlow);
  for (let j = 0; j < TAPE; j++) {
    const isPrefix = j < PREFIX;
    let x = xa(j);
    let y = Y_R;
    let op = tapeIn;
    if (isPrefix) {
      const u = clamp01(lift * 1.3 - (j / PREFIX) * 0.3);
      y = lerp(Y_R, Y_SH, u) - Math.sin(Math.PI * u) * 30;
      if (fall > 0) {
        const f = clamp01(fall * 1.5 - (j / PREFIX) * 0.5);
        y += f * f * 160;
        x += Math.sin(j * 1.7) * 20 * f;
        op *= 1 - f;
      }
      if (rewrite > 0) op *= 0;
    } else {
      y += lift * 60;
      op *= 1 - lift;
    }
    if (op <= 0.003) continue;
    let fill = KIND_COLOR[kindOf(j)];
    if (isPrefix && writeGlow > 0) fill = mix(fill, WRITE, 0.55 * bump(writeGlow));
    const shelved = isPrefix && lift >= 1;
    const flicker = shelved && frac < 0.12 ? hot : 1;
    const lit = sweepA > 0 && sweepA < 1 && isPrefix ? clamp01(1 - Math.abs(sweepA * PREFIX - (j + 0.5)) / 1.4) : 0;
    const edge = j === PREFIX - 1 && lastBlk > 0 && lastBlk < 1 ? mix(GREEN, '#ffffff', bump(lastBlk * 2)) : undefined;
    cells.push(
      <Cell key={`a${j}`} uid={UID} x={x} y={y} w={CW} h={CH} fill={fill} lit={lit} opacity={op * flicker} seed={j} edge={edge} sheen={Math.sin(life * 1.1 - j * 0.3)} />,
    );
  }

  // the rewritten prefix after the cold start: it rides the shelf to the end of the chapter
  if (rewrite > 0) {
    for (let j = 0; j < PREFIX; j++) {
      const u = clamp01(rewrite * 1.3 - (j / PREFIX) * 0.3);
      const op = shelfN(j);
      if (op <= 0.003) continue;
      const x = shelfX(j);
      const y = lerp(Y_R, shelfY, u) - Math.sin(Math.PI * u) * 30;
      const fill = KIND_COLOR[kindOf(j)];
      cells.push(<Cell key={`w${j}`} uid={UID} x={x} y={y} w={shelfW} h={CH} fill={fill} opacity={op} seed={j} sheen={Math.sin(life * 1.1 - j * 0.3)} />);
    }
  }

  // the request rows
  const reqRow = (key: string, n: number, inP: number, outP: number, color: (j: number) => { fill: string; lit: number }, pitch = PA, x0 = XA, w = CW) => {
    if (inP <= 0 || outP >= 1) return;
    for (let j = 0; j < n; j++) {
      const slide = (1 - smooth(inP)) * -400 * (1 - j / (n * 2));
      const op = clamp01(inP * 2.2 - j / (n * 1.2)) * (1 - outP);
      if (op <= 0.003) continue;
      const { fill, lit } = color(j);
      cells.push(<Cell key={`${key}${j}`} uid={UID} x={x0 + j * pitch + slide + outP * 80} y={Y_R} w={w} h={CH} fill={fill} lit={lit} opacity={op} seed={j + 5} sheen={Math.sin(life * 1.1 - j * 0.3)} />);
    }
  };
  const green4 = g(scene.green4);
  const tail4 = g(scene.tail4);
  reqRow('h', TAPE, g(scene.req4), g(scene.req4out), (j) => {
    const base = KIND_COLOR[kindOf(j)];
    if (j < PREFIX) return { fill: mix(base, GREEN, 0.72 * clamp01(green4 * (PREFIX + 3) - j)), lit: 0 };
    return { fill: base, lit: clamp01(tail4 * 7 - (j - PREFIX)) };
  });
  const sweep6 = g(scene.sweep6);
  reqRow('c', TAPE, g(scene.req6), t >= voice.at(7) ? clamp01((t - voice.at(7)) / 0.5) : 0, (j) => ({
    fill: KIND_COLOR[kindOf(j)],
    lit: sweep6 > 0 ? (sweep6 < 1 ? clamp01(1 - Math.abs(sweep6 * TAPE - (j + 0.5)) / 1.4) : 0) : 0,
  }));
  const green8 = g(scene.green8);
  const red8 = g(scene.red8);
  const probe = g(scene.probe);
  const probeIdx = LONG - 1 - Math.min(19, Math.floor(probe * 20));
  reqRow(
    'l',
    LONG,
    g(scene.req8),
    clear9,
    (j) => {
      let fill = KIND_COLOR[kindLong(j)];
      if (red8 > 0) fill = mix(fill, MISS, 0.6 * red8);
      if (j < ENTRY && green8 > 0) fill = mix(fill, GREEN, 0.72 * clamp01(green8 * (ENTRY + 2) - j));
      return { fill, lit: 0 };
    },
    PB,
    XB,
    PB - 4,
  );

  // ── the shelf under the prefix ──
  const shelfOn = clamp01(lift * 1.4 - 0.2) * (1 - fall) + (rewrite > 0 ? clamp01(rewrite * 1.5) : 0);
  const shelfLen = lerp(PREFIX * PA + 24, ENTRY * PB + 24, morph);
  const shelfX0 = lerp(xa(0), xb(0), morph) - 14;

  // ── the fuse ──
  const ring = g(scene.ring);
  const ringOut = g(scene.ringOut);
  const outerP = g(scene.outer);
  const flashP = g(scene.flash);
  const ring9 = clear9;
  const R9 = { x: xb(0) - 16, y: shelfY - 22, w: ENTRY * PB - 4 + 32, h: CH + 70, r: 26 };
  const ringBox = ring9 > 0 ? R9 : RING;
  const ringOp = ring * (1 - ringOut) + ring9;

  // ── the flags ──
  const plant = g(scene.plant);
  const flagUp = g(scene.flagUp);
  const flagX = xa(PREFIX - 1) + CW / 2;
  const back = clamp01(rewrite * 2 - 1);
  const flagY = rewrite > 0 ? Y_SH - 2 : lerp(lerp(Y_R - 90, Y_R - 2, plant), Y_SH - 2, lift) + fall * 120;
  const flagOp = (rewrite > 0 ? back : flagUp * (1 - fall)) * (1 - ringOut);
  const ribbon = g(scene.ribbon);
  const ribbonOp = 1 - clamp01(lift * 4);

  // ── the card on the wire ──
  const card = g(scene.card);
  const eph = g(scene.eph);
  const cardX = lerp(flagX, 640, smooth(card));
  const cardY = lerp(Y_R - 70, 200, smooth(card));

  // ── the timeline ──
  const axis = g(scene.axis);
  const timeline: ReactElement[] = [];
  if (axis > 0) {
    const ax1 = lerp(T_AXIS.x0, T_AXIS.x1, axis);
    timeline.push(<line key="ax" x1={T_AXIS.x0} y1={T_AXIS.y} x2={ax1} y2={T_AXIS.y} stroke={DIM} strokeWidth={3} strokeLinecap="round" opacity={axis} />);
    for (const m of [0, 5, 10, 15]) {
      timeline.push(
        <g key={`tk${m}`} opacity={axis}>
          <line x1={tX(m)} y1={T_AXIS.y - 8} x2={tX(m)} y2={T_AXIS.y + 8} stroke={DIM} strokeWidth={2} />
          <Label x={tX(m)} y={T_AXIS.y + 38} size={22} anchor="middle" color={DIM}>
            {m === 0 ? '0 min' : `${m}`}
          </Label>
        </g>,
      );
    }
    if (timed > 0) {
      // the playhead
      timeline.push(<line key="ph" x1={tX(sim)} y1={T_AXIS.y - 26} x2={tX(sim)} y2={T_AXIS.y + 14} stroke="#ffffff" strokeWidth={2} opacity={0.7 * axis} />);
      DOTS.forEach((d, i) => {
        const u = clamp01((sim - d) * 4);
        if (u <= 0) return;
        const write = i === 0;
        timeline.push(<circle key={`d${i}`} cx={tX(d)} cy={T_AXIS.y} r={11 * (0.6 + 0.4 * smooth(u))} fill={write ? WRITE : GREEN} stroke="#0b1020" strokeWidth={2} opacity={axis} />);
      });
      const quiet = g(scene.quiet);
      if (quiet > 0) {
        const last = DOTS[DOTS.length - 1];
        timeline.push(
          <g key="q" opacity={quiet * axis}>
            <Bracket x0={tX(last) + 14} x1={Math.max(tX(last) + 16, tX(sim))} y={T_AXIS.y - 30} dir={-1} color={SOFT} />
            <Label x={(tX(last) + tX(Math.min(sim, last + TTL))) / 2 + 7} y={T_AXIS.y - 44} size={26} anchor="middle" color={SOFT}>
              quiet
            </Label>
          </g>,
        );
      }
    }
  }

  // ── flow from the shelf down to a request: a cache read ──
  const flow: ReactElement[] = [];
  const flowOn = green4 > 0 && g(scene.req4out) < 1 ? (1 - g(scene.req4out)) * clamp01(green4 * 3) : 0;
  if (flowOn > 0) {
    for (let j = 0; j < PREFIX; j += 1) {
      const u = (life * 1.6 + j * 0.37) % 1;
      flow.push(<circle key={`fl${j}`} cx={xa(j) + CW / 2} cy={lerp(Y_SH + CH + 30, Y_R - 6, u)} r={3} fill={GREEN} opacity={flowOn * Math.sin(Math.PI * u)} />);
    }
  }

  const unitOp = 1 - clear9;
  const clockOn = g(scene.clockOn);
  const rollP = g(scene.roll);
  const rl = scene.lines.map((c) => g(c));
  const notch = g(scene.notch);
  const win = g(scene.win);
  const flag2 = g(scene.flag2);
  const long0 = xb(0);
  const winX0 = xb(LONG - 20);
  const winX1 = xb(LONG - 1) + PB - 4;
  const sealX = xb(ENTRY) + 10;
  const showSeal = clamp01(morph * 2 - 1) * (1 - clear9 * 0);

  return (
    <g>
      <CastDefs uid={UID} />
      <Label x={60} y={64} size={22} color={DIM} opacity={unitOp}>
        1 cell = 1 block, one piece of the request · an example
      </Label>

      {/* the shelf and its glow */}
      <ShelfGlow uid={UID} x={shelfX0} y={shelfY + CH / 2} w={shelfLen} h={74} opacity={shelfOn * (frac < 0.12 ? hot : 1)} />
      <Shelf uid={UID} x={shelfX0} y={shelfY + CH + 10} w={shelfLen} opacity={shelfOn} />

      {/* the fuse rings */}
      <Fuse x={OUTER.x} y={OUTER.y} w={OUTER.w} h={OUTER.h} r={OUTER.r} frac={1} draw={outerP} opacity={outerP * (1 - ringOut)} life={life} color="#ffe08a" width={4} notches={12} notchLit={notch} />
      <Fuse
        x={ringBox.x}
        y={ringBox.y}
        w={ringBox.w}
        h={ringBox.h}
        r={ringBox.r}
        frac={frac}
        draw={ring9 > 0 ? 1 : ring}
        opacity={ringOp}
        life={life}
        width={5 + 4 * bump(flashP)}
      />
      {flashP > 0 && flashP < 1 && (
        <rect x={RING.x} y={RING.y} width={RING.w} height={RING.h} rx={RING.r} fill="none" stroke="#fff3c4" strokeWidth={14} opacity={0.6 * (1 - flashP)} />
      )}

      {flow}
      {cells}

      {/* the ribbon over everything up to the marker */}
      {ribbon > 0 && ribbonOp > 0 && (
        <rect opacity={ribbonOp} x={xa(PREFIX - 1) + CW - (xa(PREFIX - 1) + CW - xa(0)) * ribbon} y={Y_R - 14} width={(xa(PREFIX - 1) + CW - xa(0)) * ribbon} height={8} rx={4} fill={GREEN} />
      )}
      <Flag x={flagX} y={flagY} h={60} opacity={flagOp} scale={rewrite > 0 ? back : flagUp} wave={life * 3} />

      {/* line 0 labels */}
      <Label x={XA} y={210} size={44} weight={800} color={INK} opacity={g(scene.optIn)}>
        opt in
      </Label>
      <Label x={flagX - 16} y={Y_R - 52} size={28} anchor="end" color={GREEN} weight={700} font={mono} opacity={g(scene.ccLbl)}>
        cache_control
      </Label>
      <Label x={(xa(0) + xa(PREFIX - 1) + CW) / 2} y={Y_R - 34} size={30} anchor="middle" color={GREEN} weight={700} opacity={g(scene.upTo)}>
        everything up to here
      </Label>

      {/* line 1: the field itself */}
      {card > 0 && (
        <g opacity={clamp01(card * 2)}>
          <line x1={flagX} y1={Y_R - 62} x2={cardX} y2={cardY + 38} stroke={GREEN} strokeWidth={2} opacity={card} />
          <g transform={`translate(${cardX},${cardY}) scale(${0.3 + 0.7 * smooth(card)})`}>
            <rect x={-390} y={-38} width={780} height={76} rx={14} fill="#121a28" stroke={GREEN} strokeWidth={2.5} />
            <text x={0} y={11} textAnchor="middle" fontFamily={mono} fontSize={31} fontWeight={600} fill={SOFT}>
              <tspan fill="#9fe3a6">"cache_control"</tspan>
              <tspan>{': {"type": '}</tspan>
              <tspan fill={eph > 0 ? mix('#cfd7e4', FUSE, eph) : SOFT}>"ephemeral"</tspan>
              <tspan>{'}'}</tspan>
            </text>
          </g>
          <Label x={640 + 150} y={cardY - 62} size={28} anchor="middle" color={FUSE} weight={700} opacity={eph}>
            ephemeral = short-lived
          </Label>
        </g>
      )}

      {/* line 2: the write */}
      <ReadHead uid={UID} at={xa(0) - 2 + sweepA * PREFIX * PA} from={Y_R - 14} to={Y_R + CH + 14} opacity={sweepA > 0 && sweepA < 1 ? 1 : 0} shimmer={life * 7} />
      <Label x={XA} y={Y_R + 20} size={34} weight={800} color={WRITE} opacity={g(scene.writeLbl)}>
        cache write
      </Label>
      <Receipt
        uid={UID}
        x={470}
        y={lerp(Y_SH + CH + 10, Y_R - 20, smooth(g(scene.rcpt)))}
        w={620}
        size={26}
        lineH={50}
        unroll={g(scene.rcpt)}
        opacity={clamp01(g(scene.rcpt) * 3)}
        lines={[{ text: 'cache_creation_input_tokens', color: WRITE, glow: g(scene.rcptGlow) }]}
      />

      {/* the clock */}
      <g opacity={clockOn}>
        <Label x={1222} y={RING.y + 92} size={64} weight={800} anchor="end" font={mono} color={left <= 0 ? MISS : frac < 0.12 ? mix(FUSE, MISS, 0.6) : FUSE}>
          {clock(refill > 0 ? TTL : left)}
        </Label>
        <Label x={1222} y={RING.y + 126} size={24} anchor="end" color={SOFT}>
          time to live
        </Label>
        <Label x={1222} y={RING.y + 156} size={22} anchor="end" color={SOFT}>
          clock sped up
        </Label>
      </g>
      <Label x={(xa(0) + xa(PREFIX - 1)) / 2 + 16} y={Y_R + 30} size={30} anchor="middle" color={SOFT} opacity={g(scene.noTraffic)}>
        no traffic: the entry expires
      </Label>
      <Label x={640} y={Y_R + CH + 54} size={30} anchor="middle" color={GREEN} weight={700} opacity={g(scene.hitLbl)}>
        hit: read from the shelf
      </Label>
      <ReadHead uid={UID} at={xa(PREFIX) - 2 + tail4 * 6 * PA} from={Y_R - 14} to={Y_R + CH + 14} opacity={tail4 > 0 && tail4 < 1 ? 1 : 0} shimmer={life * 7} />
      <Label x={1222} y={RING.y + 170} size={26} anchor="end" color={FUSE} weight={700} opacity={g(scene.backLbl)}>
        fuse back to 5:00
      </Label>

      {/* lines 5–6 */}
      {timeline}
      <Label x={1222} y={RING.y + 170} size={28} anchor="end" color={GREEN} weight={700} opacity={g(scene.warm)}>
        busy = warm
      </Label>
      <Label x={tX(0)} y={T_AXIS.y - 30} size={26} anchor="middle" color={WRITE} weight={700} opacity={g(scene.once) * axis}>
        written once
      </Label>
      <Label x={1222} y={RING.y + 170} size={30} anchor="end" color={MISS} weight={800} opacity={g(scene.expired)}>
        expired
      </Label>
      <ReadHead uid={UID} at={xa(0) - 2 + sweep6 * TAPE * PA} from={Y_R - 14} to={Y_R + CH + 14} opacity={sweep6 > 0 && sweep6 < 1 ? 1 : 0} shimmer={life * 7} />
      <Label x={640} y={Y_R + CH + 54} size={30} anchor="middle" color={HEAD} weight={700} opacity={g(scene.coldLbl)}>
        cold start: read + write again
      </Label>

      {/* line 7: the tiers */}
      <Tab x={OUTER.x + 40} y={OUTER.y} text={g(scene.price1h) > 0 ? '1 hour · write ×2' : '1 hour'} color="#ffe08a" opacity={outerP * (1 - ringOut)} />
      <Tab x={RING.x + 40} y={RING.y + RING.h} text={g(scene.price5m) > 0 ? '5 min · write ×1.25' : '5 min'} color={FUSE} opacity={outerP * (1 - ringOut)} />
      <Label x={640} y={OUTER.y + OUTER.h + 70} size={32} anchor="middle" color={INK} weight={700} opacity={g(scene.twelve) * (1 - ringOut)}>
        1 hour ÷ 5 minutes = 12
      </Label>

      {/* line 8: the long chat */}
      <Flag x={xb(LONG - 1) + (PB - 4) / 2} y={Y_R - 2} h={58} opacity={g(scene.req8) * (1 - clear9)} scale={clamp01(g(scene.req8) * 1.5 - 0.5)} wave={life * 3} />
      <Label x={xb(LONG - 1) + 30} y={Y_R - 76} size={28} anchor="end" color={GREEN} weight={700} opacity={g(scene.four)}>
        up to 4 markers
      </Label>
      {win > 0 && (
        <g opacity={win * (1 - clear9)}>
          <Bracket x0={winX0} x1={winX1} y={Y_R + CH + 14} color={SOFT} draw={win} />
          <Label x={(winX0 + winX1) / 2} y={Y_R + CH + 52} size={28} anchor="middle" color={SOFT}>
            20 blocks back
          </Label>
        </g>
      )}
      {probe > 0 && probe < 1 && (
        <g>
          <circle cx={xb(probeIdx) + (PB - 4) / 2} cy={Y_R - 22} r={13} fill="#3a4256" stroke="#ffffff" strokeWidth={1.5} />
          <text x={xb(probeIdx) + (PB - 4) / 2} y={Y_R - 15} textAnchor="middle" fontSize={20} fontWeight={800} fill="#ffffff" fontFamily={mono}>
            #
          </text>
        </g>
      )}
      {showSeal > 0 && (
        <g opacity={showSeal}>
          <circle cx={sealX} cy={shelfY + CH / 2} r={17} fill={FUSE} stroke="#fff1c4" strokeWidth={1.5} />
          <text x={sealX} y={shelfY + CH / 2 + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill="#4a3200" fontFamily={mono}>
            #
          </text>
        </g>
      )}
      {g(scene.far) > 0 && (
        <g opacity={g(scene.far)}>
          <line x1={xb(ENTRY) - 2} y1={shelfY + CH + 30} x2={xb(ENTRY) - 2} y2={Y_R - 6} stroke={MISS} strokeWidth={3} strokeDasharray="6 5" />
          <Label x={xb(ENTRY) + 14} y={Y_R - 34} size={28} color={MISS} weight={700}>
            entry at block 15: one too far
          </Label>
        </g>
      )}
      <Flag x={xb(ENTRY - 1) + (PB - 4) / 2} y={Y_R - 2} h={58} opacity={flag2 * (1 - clear9)} scale={flag2} wave={life * 3 + 1} />
      <Label x={xb(ENTRY - 1) + PB + 30} y={Y_R - 34} size={28} color={GREEN} weight={700} opacity={flag2 * (1 - clear9)}>
        second marker at 15
      </Label>
      {green8 > 0 && (
        <line x1={sealX} y1={shelfY + CH / 2 + 18} x2={xb(ENTRY - 1) + (PB - 4) / 2} y2={Y_R - 64} stroke={GREEN} strokeWidth={3} opacity={green8 * (1 - clear9)} />
      )}

      {/* line 9: the receipt */}
      <Receipt
        uid={UID}
        x={640}
        y={104}
        w={590}
        size={24}
        lineH={50}
        unroll={rollP}
        opacity={clamp01(rollP * 4)}
        lines={[
          { text: 'usage' },
          { text: 'input_tokens', color: HEAD, show: rl[0], glow: rl[0] * (1 - rl[1]) },
          { text: 'cache_creation_input_tokens', color: WRITE, show: rl[1], glow: rl[1] * (1 - rl[4]) },
          { text: 'ephemeral_5m_input_tokens', color: WRITE, indent: 30, show: rl[2] },
          { text: 'ephemeral_1h_input_tokens', color: WRITE, indent: 30, show: rl[3] },
          { text: 'cache_read_input_tokens', color: GREEN, show: rl[4], glow: rl[4] },
        ]}
      />
    </g>
  );
}

export const vizScene = () => scene;
