// Prompt Caching, chapter 2: the saved prefix sits on its shelf above today's request; the two are compared cell by
// cell, broken by a reordered tool and by one changed word, and kept whole when new cells are only appended.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Bracket,
  CastDefs,
  Cell,
  DIM,
  FUSE,
  Flag,
  GREEN,
  HEAD,
  INK,
  KIND_COLOR,
  Label,
  MISS,
  ReadHead,
  Receipt,
  SOFT,
  SYS,
  Shelf,
  ShelfGlow,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import type { Kind } from './cast';

const voice = voiceTrack(recording);
const UID = 'prompt-caching-2';

// ── the example: 8 tools, 8 system, then messages; 1 cell = 1 block ────────
const PITCH = 35;
const CW = 31;
const CH = 72;
const X0 = 64;
const Y_S = 150; // the stored copy, on the shelf
const Y_T = 362; // today's request
const STORED = 26;
const TODAY = 32;
const kindOf = (j: number): Kind => (j < 8 ? 'tools' : j < 16 ? 'sys' : j < STORED ? 'msg' : 'new');
const cellX = (j: number) => X0 + j * PITCH;
const GREENISH = (c: string, u: number) => mix(c, GREEN, 0.72 * u);
const REDDISH = (c: string, u: number) => mix(c, MISS, 0.82 * u);
const SEAL = { x: cellX(STORED) + 32, y: Y_S + CH / 2 };
const PAPER_LINE = '#e8e2d2';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const A = (line: number, w: string) => voice.on(line, w);
  const ch = (name: string) => tl.channel(name, 0);
  const to = (c: ReturnType<typeof ch>, v: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });

  // line 0: the saved state, and a request that begins with exactly those bytes
  const storedIn = ch('storedIn');
  const saved = ch('saved');
  const todayIn = ch('todayIn');
  const links = ch('links');
  const prefixB = ch('prefixB');
  to(storedIn, 1, 0.05, 0.6);
  to(saved, 1, A(0, 'saved state'));
  to(todayIn, 1, A(0, 'next request'), 1.0, ease.move);
  to(links, 1, A(0, 'exactly'), 0.6);
  to(prefixB, 1, A(0, 'exactly'), 0.5);
  to(links, 0, voice.at(1), 0.5);

  // line 1: the three bands and the cache key
  const unit = ch('unit');
  const bands = [ch('bandT'), ch('bandS'), ch('bandM')];
  const key = ch('key');
  to(unit, 1, voice.at(1));
  to(prefixB, 0, A(1, 'tool definitions') - 0.3, 0.3);
  to(bands[0], 1, A(1, 'tool definitions'));
  to(bands[1], 1, A(1, 'the system prompt'));
  to(bands[2], 1, A(1, 'the messages'));
  to(key, 1, A(1, 'cache key'), 0.9, ease.draw);

  // line 2: a hash, the marker, the walk back, green
  const seal = ch('seal');
  const flag = ch('flag');
  const walk = ch('walk');
  const win = ch('win');
  const greenA = ch('greenA');
  const reused = ch('reused');
  for (const b of bands) to(b, 0, voice.at(2), 0.4);
  to(seal, 1, A(2, 'hash'), 0.7, ease.pop);
  to(key, 0, A(2, 'hash'), 0.7, ease.move);
  to(flag, 1, A(2, 'marker'), 0.5, ease.pop);
  to(win, 1, A(2, 'walks back'), 0.9, ease.draw);
  tl.tween(walk, 1, { at: A(2, 'walks back'), dur: 2.1, ease: ease.linear });
  to(win, 0, A(2, 'green'), 0.4);
  tl.tween(greenA, 1, { at: A(2, 'green'), dur: 1.0, ease: ease.linear });
  to(reused, 1, A(2, 'only the matching'));

  // line 3: two tools reordered — the entire cache misses
  const swap = ch('swap');
  const redAll = ch('redAll');
  const pulses = [ch('pT'), ch('pS'), ch('pM')];
  const sweepAll = ch('sweepAll');
  const missLbl = ch('missLbl');
  const fullLbl = ch('fullLbl');
  const reorderLbl = ch('reorderLbl');
  to(greenA, 0, voice.at(3), 0.5);
  to(reused, 0, voice.at(3), 0.4);
  to(flag, 0, voice.at(3), 0.4);
  to(swap, 1, A(3, 'reordered'), 0.8, ease.move);
  to(reorderLbl, 1, A(3, 'reordered'));
  to(redAll, 1, A(3, 'invalidates'), 0.5);
  to(missLbl, 1, A(3, 'invalidates'));
  tl.tween(pulses[0], 1, { at: A(3, 'the tools'), dur: 0.8, ease: ease.linear });
  tl.tween(pulses[1], 1, { at: A(3, 'system prompt'), dur: 0.8, ease: ease.linear });
  tl.tween(pulses[2], 1, { at: A(3, 'whole history'), dur: 0.8, ease: ease.linear });
  tl.tween(sweepAll, 1, { at: A(3, 're-processed'), dur: 1.4, ease: ease.linear });
  to(fullLbl, 1, A(3, 'full price'));

  // line 4: the receipt says why
  const storedOut = ch('storedOut');
  const receipt = ch('receipt');
  const reason = ch('reason');
  const missed = ch('missed');
  const estimate = ch('estimate');
  to(storedOut, 1, voice.at(4), 0.5);
  to(reorderLbl, 0, voice.at(4), 0.4);
  to(fullLbl, 0, voice.at(4), 0.4);
  to(missLbl, 0, A(4, 'diagnostics'), 0.4);
  to(receipt, 1, A(4, 'diagnostics'), 0.8, ease.move);
  to(reason, 1, A(4, 'labeled'));
  to(missed, 1, A(4, 'roughly'), 0.6);
  to(estimate, 1, A(4, 'roughly') + 0.9);

  // line 5: one word of the system prompt
  const blink = ch('blink');
  const sysRed = ch('sysRed');
  const toolsGreen = ch('toolsGreen');
  const msgRed = ch('msgRed');
  const wordLbl = ch('wordLbl');
  const sysMissLbl = ch('sysMissLbl');
  const sysReason = ch('sysReason');
  to(receipt, 0, voice.at(5), 0.6, ease.move);
  to(reason, 0, voice.at(5), 0.4);
  to(missed, 0, voice.at(5), 0.4);
  to(estimate, 0, voice.at(5), 0.4);
  to(storedOut, 0, voice.at(5), 0.6);
  to(redAll, 0, voice.at(5), 0.6);
  to(swap, 0, voice.at(5), 0.7, ease.move);
  tl.tween(blink, 1, { at: A(5, 'single word'), dur: 1.0, ease: ease.linear });
  to(wordLbl, 1, A(5, 'single word'));
  tl.tween(sysRed, 1, { at: A(5, 'whole system prompt'), dur: 0.7, ease: ease.linear });
  to(toolsGreen, 1, A(5, 'whole system prompt'), 0.6);
  to(sysMissLbl, 1, A(5, 'whole system prompt'));
  tl.tween(msgRed, 1, { at: A(5, 'every message'), dur: 1.0, ease: ease.linear });
  to(sysReason, 1, A(5, 'every message') + 0.6);

  // line 6: 31 of 32 identical is still a miss
  const reset6 = voice.at(6);
  const ext = ch('ext');
  const diff = ch('diff');
  const ticks = ch('ticks');
  const simLbl = ch('simLbl');
  const flag6 = ch('flag6');
  const wave6 = ch('wave6');
  const stamp = ch('stamp');
  for (const c of [sysRed, toolsGreen, msgRed, wordLbl, sysMissLbl, sysReason, blink]) to(c, 0, reset6, 0.5);
  to(seal, 0, reset6, 0.4);
  to(ext, 1, reset6, 0.8, ease.move);
  to(diff, 1, A(6, 'how similar'), 0.5);
  tl.tween(ticks, 1, { at: A(6, 'how similar'), dur: 0.9, ease: ease.linear });
  to(simLbl, 1, A(6, 'how similar'));
  to(flag6, 1, A(6, 'one changed'), 0.5, ease.pop);
  tl.tween(wave6, 1, { at: A(6, 'misses'), dur: 0.8, ease: ease.linear });
  to(stamp, 1, A(6, 'misses'), 0.5, ease.pop);

  // line 7: append only
  const reset7 = voice.at(7);
  const tail = ch('tail');
  const appendLbl = ch('appendLbl');
  const lock = ch('lock');
  tl.set(tail, 1, 0);
  for (const c of [ext, diff, ticks, simLbl, flag6, wave6, stamp]) to(c, 0, reset7, 0.5);
  to(seal, 1, reset7 + 0.3, 0.5);
  to(tail, 0, reset7, 0.7, ease.move);
  to(appendLbl, 1, A(7, 'append'), 0.5, ease.pop);
  to(lock, 1, A(7, 'keep everything'), 0.5, ease.pop);
  to(tail, 1, A(7, 'add the new'), 0.9, ease.move);

  // line 8: the match runs the whole stored length; only the suffix is new work
  const flag8 = ch('flag8');
  const greenB = ch('greenB');
  const sweepTail = ch('sweepTail');
  const flow = ch('flow');
  const readLbl = ch('readLbl');
  const workLbl = ch('workLbl');
  to(lock, 0, voice.at(8), 0.4);
  to(appendLbl, 0, voice.at(8), 0.4);
  to(flag8, 1, voice.at(8), 0.5, ease.pop);
  tl.tween(greenB, 1, { at: A(8, 'runs'), dur: 1.9, ease: ease.linear });
  tl.tween(sweepTail, 1, { at: A(8, 'new suffix'), dur: 1.0, ease: ease.linear });
  to(workLbl, 1, A(8, 'new suffix'));
  tl.tween(flow, 1, { at: A(8, 'history'), dur: voice.duration - A(8, 'history') - 0.2, ease: ease.linear });
  to(readLbl, 1, A(8, 'cache read'));

  // line 9: a changed tool throws it away from there on; or add the instruction at the end
  const reset9 = voice.at(9);
  const flick = ch('flick');
  const wave9 = ch('wave9');
  const toolLbl = ch('toolLbl');
  const back = ch('back');
  const locks = ch('locks');
  const newSys = ch('newSys');
  const endLbl = ch('endLbl');
  const notAll = ch('notAll');
  for (const c of [greenB, readLbl, workLbl, sweepTail]) to(c, 0, reset9, 0.5);
  to(flag8, 0, reset9, 0.4);
  tl.tween(flick, 1, { at: A(9, 'changed tool'), dur: 1.0, ease: ease.linear });
  tl.tween(wave9, 1, { at: A(9, 'throws'), dur: 1.6, ease: ease.linear });
  to(toolLbl, 1, A(9, 'throws'));
  to(toolLbl, 0, A(9, 'on models'), 0.4);
  to(wave9, 0, A(9, 'on models'), 0.6);
  to(back, 1, A(9, 'on models'), 0.8);
  to(locks, 1, A(9, 'on models') + 0.3, 0.5, ease.pop);
  to(notAll, 1, A(9, 'system message'));
  to(newSys, 1, A(9, 'system message'), 0.9, ease.move);
  to(endLbl, 1, A(9, 'add new'));

  return {
    tl, life, storedIn, saved, todayIn, links, prefixB, unit, bands, key, seal, flag, walk, win, greenA, reused, swap,
    redAll, pulses, sweepAll, missLbl, fullLbl, reorderLbl, storedOut, receipt, reason, missed, estimate, blink, sysRed,
    toolsGreen, msgRed, wordLbl, sysMissLbl, sysReason, ext, diff, ticks, simLbl, flag6, wave6, stamp, tail, appendLbl,
    lock, flag8, greenB, sweepTail, flow, readLbl, workLbl, flick, wave9, toolLbl, back, locks, newSys, endLbl, notAll,
  };
}
const scene = buildScene();

function Padlock({ x, y, s, color = SOFT }: { x: number; y: number; s: number; color?: string }) {
  if (s <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-11,-4 V-14 A11,11 0 0 1 11,-14 V-4" fill="none" stroke={color} strokeWidth={5} />
      <rect x={-17} y={-5} width={34} height={26} rx={5} fill={color} />
      <circle cx={0} cy={6} r={4} fill="#1a2030" />
    </g>
  );
}

function Seal({ x, y, s, life }: { x: number; y: number; s: number; life: number }) {
  if (s <= 0.01) return null;
  const teeth = 14;
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2 + life * 0.3;
    const r = i % 2 === 0 ? 27 : 22;
    d += `${i === 0 ? 'M' : 'L'}${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={d + 'Z'} fill={FUSE} stroke="#fff1c4" strokeWidth={1.2} />
      <circle r={16} fill="#b8860b" />
      <text y={9} textAnchor="middle" fontSize={26} fontWeight={800} fill="#fff6d8" fontFamily={mono}>
        #
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const storedIn = g(scene.storedIn);
  const storedOut = g(scene.storedOut);
  const storedOp = storedIn * (1 - storedOut);
  const ext = g(scene.ext);
  const todayIn = g(scene.todayIn);
  const swap = g(scene.swap);
  const tail = g(scene.tail);
  const newSys = g(scene.newSys);

  const greenA = g(scene.greenA);
  const redAll = g(scene.redAll);
  const pulses = scene.pulses.map((c) => g(c));
  const sweepAll = g(scene.sweepAll);
  const blink = g(scene.blink);
  const sysRed = g(scene.sysRed);
  const toolsGreen = g(scene.toolsGreen);
  const msgRed = g(scene.msgRed);
  const diff = g(scene.diff);
  const wave6 = g(scene.wave6);
  const greenB = g(scene.greenB);
  const sweepTail = g(scene.sweepTail);
  const flick = g(scene.flick);
  const wave9 = g(scene.wave9);
  const back = g(scene.back);
  const walk = g(scene.walk);

  // ── the stored copy ──
  const storedN = STORED + 6 * ext;
  const caseW = storedN * PITCH + 20;
  const stored: ReactElement[] = [];
  for (let j = 0; j < 32; j++) {
    const op = j < STORED ? 1 : clamp01(ext * 6 - (j - STORED));
    if (op <= 0.003) continue;
    stored.push(
      <Cell key={`s${j}`} uid={UID} x={cellX(j)} y={Y_S} w={CW} h={CH} fill={KIND_COLOR[kindOf(j)]} opacity={op} seed={j} sheen={Math.sin(life * 1.1 - j * 0.3)} />,
    );
  }

  // ── today's request ──
  const today: ReactElement[] = [];
  const todaySlide = (1 - smooth(todayIn)) * -320;
  const probe = Math.min(6, Math.floor(walk * 7)); // 0..6 → cells 31 … 25
  const probeCell = TODAY - 1 - probe;
  for (let j = 0; j < TODAY + 1; j++) {
    let x = cellX(j) + todaySlide * (1 - j / 40);
    let y = Y_T;
    let op = clamp01(todayIn * 2.5 - j / 40);
    let kind = kindOf(j);
    if (j >= STORED && j < TODAY) {
      // the suffix: present at first, gone before "append", back on "add the new messages"
      const u = tail;
      x += (1 - u) * 160;
      op *= u;
    }
    if (j === TODAY) {
      if (newSys <= 0) continue;
      x += (1 - newSys) * 200;
      op = newSys;
    }
    // two tools trade places
    if ((j === 3 || j === 4) && swap > 0) {
      const dir = j === 3 ? 1 : -1;
      x += dir * PITCH * swap;
      y -= Math.sin(Math.PI * swap) * 46 * dir;
    }
    let fill = j === TODAY ? mix(SYS, '#ffffff', 0.35) : KIND_COLOR[kind];
    if (j === 1 && diff > 0) fill = mix(fill, '#fff0c0', 0.6 * diff);
    let edge: string | undefined = j === TODAY ? '#ffffff' : undefined;
    let lit = 0;
    // match, line 2
    if (j < STORED && greenA > 0) fill = GREENISH(fill, clamp01(greenA * (STORED + 4) - (STORED - 1 - j)));
    // reorder, line 3
    if (redAll > 0 && j < TODAY) fill = REDDISH(fill, redAll);
    const band = j < 8 ? 0 : j < 16 ? 1 : 2;
    if (pulses[band] > 0 && pulses[band] < 1) edge = mix(MISS, '#ffffff', bump(pulses[band]));
    if (sweepAll > 0 && sweepAll < 1) lit = clamp01(1 - Math.abs(sweepAll * TODAY - (j + 0.5)) / 1.4);
    // one word, line 5
    if (j === 11 && blink > 0) fill = REDDISH(fill, blink < 1 ? 0.5 + 0.5 * Math.sign(Math.sin(blink * Math.PI * 6)) : 1);
    if (j < 8 && toolsGreen > 0) fill = GREENISH(fill, toolsGreen);
    if (j >= 8 && j < 16 && sysRed > 0) fill = REDDISH(fill, clamp01(sysRed * 9 - (j - 8)));
    if (j >= 16 && j < TODAY && msgRed > 0) fill = REDDISH(fill, clamp01(msgRed * 18 - (j - 16)));
    // a near miss, line 6
    if (j >= 1 && j < TODAY && wave6 > 0) fill = REDDISH(fill, clamp01(wave6 * 33 - (j - 1)));
    // append, line 8
    if (j < STORED && greenB > 0) fill = GREENISH(fill, clamp01(greenB * (STORED + 2) - j));
    if (j >= STORED && j < TODAY && sweepTail > 0) lit = clamp01(sweepTail * 7 - (j - STORED));
    // line 9
    if (j === 2 && flick > 0) fill = mix(fill, '#ffffff', 0.6 * bump(flick * 3));
    if (j >= 2 && j < TODAY && wave9 > 0) fill = REDDISH(fill, clamp01(wave9 * 32 - (j - 2)));
    if (j < STORED && back > 0) fill = GREENISH(fill, back);
    if (walk > 0 && walk < 1 && j === probeCell) edge = '#ffffff';
    today.push(
      <Cell key={`t${j}`} uid={UID} x={x} y={y} w={CW} h={CH} fill={fill} lit={lit} opacity={op} seed={j + 3} edge={edge} sheen={Math.sin(life * 1.1 - j * 0.3)} />,
    );
  }

  // ── matching links between the two copies ──
  const links = g(scene.links);
  const ticks = g(scene.ticks);
  const linkNodes: ReactElement[] = [];
  if (links > 0 || ticks > 0) {
    const n = links > 0 ? STORED : 32;
    for (let j = 0; j < n; j++) {
      const u = links > 0 ? links * clamp01(links * 3 - j / n) : clamp01(ticks * (n + 4) - j);
      if (u <= 0) continue;
      const bad = ticks > 0 && j === 1;
      linkNodes.push(
        <line key={`l${j}`} x1={cellX(j) + CW / 2} y1={Y_S + CH + 30} x2={cellX(j) + CW / 2} y2={lerp(Y_S + CH + 30, Y_T - 8, u)} stroke={bad ? MISS : GREEN} strokeWidth={bad ? 4 : 2.5} opacity={0.85 * (links > 0 ? 1 : 1)} />,
      );
    }
  }

  // ── green flowing down from the shelf: a cache read ──
  const flow = g(scene.flow);
  const flowNodes: ReactElement[] = [];
  if (flow > 0 && greenB > 0.5) {
    for (let j = 0; j < STORED; j += 1) {
      for (let k = 0; k < 2; k++) {
        const u = (flow * 9 + j * 0.37 + k * 0.5) % 1;
        flowNodes.push(
          <circle key={`f${j}-${k}`} cx={cellX(j) + CW / 2} cy={lerp(Y_S + CH + 30, Y_T - 6, u)} r={3} fill={GREEN} opacity={greenB * Math.sin(Math.PI * u) * 0.9} />,
        );
      }
    }
  }

  const unit = g(scene.unit);
  const saved = g(scene.saved);
  const key = g(scene.key);
  const seal = g(scene.seal);
  const flag = g(scene.flag);
  const win = g(scene.win);
  const reused = g(scene.reused);
  const receipt = g(scene.receipt);
  const missed = g(scene.missed);
  const sealX = lerp(cellX(STORED / 2), SEAL.x, clamp01(seal * 1.2));
  const headX = cellX(0) + sweepAll * TODAY * PITCH - 2;
  const tailHeadX = cellX(STORED) - 2 + sweepTail * 6 * PITCH;
  const below = Y_T + CH + 14;
  const flagX = cellX(TODAY - 1) + CW / 2;

  return (
    <g>
      <CastDefs uid={UID} />
      <Label x={60} y={64} size={22} color={DIM} opacity={unit}>
        1 cell = 1 block of the request · an example
      </Label>

      {/* the glass case and the shelf with the stored copy */}
      <g opacity={storedOp}>
        <ShelfGlow uid={UID} x={X0 - 14} y={Y_S + CH / 2} w={caseW} h={70} />
        <rect x={X0 - 14} y={Y_S - 22} width={caseW} height={CH + 62} rx={16} fill="#cfe8ff" opacity={0.05} stroke="#d8ecff" strokeOpacity={0.35} strokeWidth={1.5} />
        <path
          d={`M${X0 + ((life * 40) % (caseW + 200)) - 100},${Y_S - 20} l40,0 l-50,${CH + 58} l-40,0 Z`}
          fill="#ffffff"
          opacity={0.05}
        />
        {stored}
        <Shelf uid={UID} x={X0 - 14} y={Y_S + CH + 10} w={caseW} />
        <Label x={X0 - 8} y={Y_S - 36} size={28} color={GREEN} weight={700} opacity={saved}>
          saved state
        </Label>
        {/* the cache key ribbon over the whole stored prefix */}
        {key > 0 && (
          <g opacity={key}>
            <rect x={cellX(0)} y={Y_S - 14} width={(cellX(STORED - 1) + CW - cellX(0)) * clamp01(key * 1.2)} height={7} rx={3.5} fill={FUSE} />
            <Label x={cellX(STORED) - 6} y={Y_S - 36} size={28} anchor="end" color={FUSE} weight={700} opacity={clamp01(key * 2 - 0.6)}>
              cache key = the whole prefix
            </Label>
          </g>
        )}
        <Seal x={sealX} y={SEAL.y} s={seal} life={life} />
        <Label x={SEAL.x} y={SEAL.y - 42} size={28} anchor="middle" color={FUSE} weight={700} opacity={clamp01(seal * 2 - 1)}>
          hash
        </Label>
      </g>

      {linkNodes}
      {flowNodes}
      {today}

      {/* line 0: the prefix of today's request */}
      <Bracket x0={cellX(0)} x1={cellX(STORED - 1) + CW} y={below} color={SOFT} opacity={g(scene.prefixB)} draw={g(scene.prefixB)} />
      <Label x={(cellX(0) + cellX(STORED - 1) + CW) / 2} y={below + 38} size={28} anchor="middle" color={SOFT} opacity={g(scene.prefixB)}>
        prefix = the start of the request
      </Label>
      <Label x={cellX(TODAY - 1) + CW} y={Y_T - 22} size={26} anchor="end" color={DIM} opacity={g(scene.todayIn) * (1 - g(scene.unit))}>
        next request
      </Label>

      {/* line 1: bands */}
      {[
        { a: 0, b: 7, t: 'tools', c: KIND_COLOR.tools },
        { a: 8, b: 15, t: 'system', c: '#8fb8ff' },
        { a: 16, b: 31, t: 'messages', c: SOFT },
      ].map((bd, i) => {
        const u = g(scene.bands[i]);
        return (
          <g key={bd.t} opacity={u}>
            <Bracket x0={cellX(bd.a)} x1={cellX(bd.b) + CW} y={below} color={bd.c} draw={u} />
            <Label x={(cellX(bd.a) + cellX(bd.b) + CW) / 2} y={below + 38} size={30} anchor="middle" color={bd.c} weight={700}>
              {bd.t}
            </Label>
          </g>
        );
      })}

      {/* line 2: the marker and the walk back */}
      <Flag x={flagX} y={Y_T - 2} h={58} opacity={Math.max(flag, g(scene.flag6), g(scene.flag8))} scale={Math.max(flag, g(scene.flag6), g(scene.flag8))} wave={life * 3} />
      <Label x={flagX + 34} y={Y_T - 74} size={28} anchor="end" color={GREEN} weight={700} opacity={flag}>
        marker
      </Label>
      {win > 0 && (
        <g opacity={win}>
          <Bracket x0={cellX(TODAY - 20)} x1={cellX(TODAY - 1) + CW} y={below} color={SOFT} draw={win} />
          <Label x={(cellX(TODAY - 20) + cellX(TODAY - 1) + CW) / 2} y={below + 38} size={28} anchor="middle" color={SOFT}>
            looks back at most 20 blocks
          </Label>
        </g>
      )}
      {walk > 0 && walk < 1 && (
        <g>
          <circle cx={cellX(probeCell) + CW / 2} cy={Y_T - 22} r={13} fill={probe === 6 ? GREEN : '#3a4256'} stroke="#ffffff" strokeWidth={1.5} />
          <text x={cellX(probeCell) + CW / 2} y={Y_T - 15} textAnchor="middle" fontSize={20} fontWeight={800} fill="#ffffff" fontFamily={mono}>
            #
          </text>
        </g>
      )}
      {(walk >= 6 / 7 || greenA > 0) && seal > 0 && (
        <line x1={SEAL.x} y1={SEAL.y + 28} x2={cellX(STORED - 1) + CW / 2} y2={Y_T - 8} stroke={GREEN} strokeWidth={3} opacity={walk < 1 ? 1 : greenA * (1 - clamp01((greenA - 0.98) * 50)) || 0} />
      )}
      <g opacity={reused}>
        <Bracket x0={cellX(0)} x1={cellX(STORED - 1) + CW} y={below} color={GREEN} draw={reused} />
        <Label x={(cellX(0) + cellX(STORED - 1) + CW) / 2} y={below + 38} size={30} anchor="middle" color={GREEN} weight={700}>
          identical: reused
        </Label>
      </g>

      {/* line 3: the two tools that trade places carry their numbers */}
      {(() => {
        const u = Math.max(g(scene.reorderLbl), 0);
        if (u <= 0) return null;
        return [3, 4].map((j) => {
          const dir = j === 3 ? 1 : -1;
          const tx = cellX(j) + CW / 2 + dir * PITCH * swap;
          const ty = Y_T + CH / 2 + 9 - Math.sin(Math.PI * swap) * 46 * dir;
          return (
            <g key={j} opacity={u}>
              <Label x={cellX(j) + CW / 2} y={Y_S + CH / 2 + 9} size={24} anchor="middle" color="#3a2606" weight={800}>
                {j + 1}
              </Label>
              <Label x={tx} y={ty} size={24} anchor="middle" color="#3a2606" weight={800}>
                {j + 1}
              </Label>
            </g>
          );
        });
      })()}
      <Label x={cellX(3) + PITCH} y={Y_T - 70} size={28} anchor="middle" color={KIND_COLOR.tools} weight={700} opacity={g(scene.reorderLbl)}>
        tools reordered
      </Label>
      <ReadHead uid={UID} at={headX} from={Y_T - 14} to={Y_T + CH + 14} opacity={sweepAll > 0 && sweepAll < 1 ? 1 : 0} shimmer={life * 7} />
      <Label x={640} y={below + 38} size={30} anchor="middle" color={MISS} weight={700} opacity={g(scene.missLbl)}>
        the entire cache misses
      </Label>
      <Label x={cellX(TODAY - 1) + CW} y={Y_T - 30} size={28} anchor="end" color={HEAD} weight={700} opacity={g(scene.fullLbl)}>
        full price from here
      </Label>

      {/* line 4: the receipt */}
      <Receipt
        uid={UID}
        x={300}
        y={lerp(-200, 96, smooth(receipt))}
        w={680}
        size={26}
        lineH={50}
        unroll={1}
        opacity={clamp01(receipt * 3)}
        lines={[
          { text: 'cache_miss_reason: tools_changed', color: MISS, show: g(scene.reason), glow: g(scene.reason) },
          { text: 'cache_missed_input_tokens', color: '#9aa6ba', show: missed },
        ]}
      />
      {missed > 0 && receipt > 0 && (
        <g opacity={missed * clamp01(receipt * 2 - 1)}>
          <path d={`M${(cellX(3) + cellX(STORED - 1) + CW) / 2},${96 + 26 + 75 + 14} V${Y_T - 26}`} stroke={PAPER_LINE} strokeWidth={2.5} strokeDasharray="6 6" />
          <Bracket x0={cellX(3)} x1={cellX(STORED - 1) + CW} y={Y_T - 16} dir={-1} color={PAPER_LINE} dashed />
        </g>
      )}
      <Label x={640} y={below + 38} size={28} anchor="middle" color={SOFT} opacity={g(scene.estimate)}>
        an estimate, not a bill
      </Label>

      {/* line 5 */}
      <Label x={cellX(11) + CW / 2} y={Y_T - 30} size={28} anchor="middle" color={MISS} weight={700} opacity={g(scene.wordLbl)}>
        one word changed
      </Label>
      <Label x={640} y={below + 38} size={30} anchor="middle" color={MISS} weight={700} opacity={g(scene.sysMissLbl)}>
        system and messages miss
      </Label>
      <Label x={cellX(TODAY - 1) + CW} y={Y_T - 30} size={24} anchor="end" color={SOFT} font={mono} opacity={g(scene.sysReason)}>
        cache_miss_reason: system_changed
      </Label>

      {/* line 6 */}
      <Label x={640} y={below + 38} size={30} anchor="middle" color={INK} weight={700} opacity={g(scene.simLbl)}>
        31 of 32 cells identical
      </Label>
      {g(scene.stamp) > 0 && (
        <g transform={`translate(640,${Y_T + CH / 2 - 16}) rotate(-6) scale(${0.55 + 0.35 * g(scene.stamp)})`} opacity={g(scene.stamp)}>
          <rect x={-190} y={-46} width={380} height={92} rx={12} fill="#1a0f14" opacity={0.85} stroke={MISS} strokeWidth={5} />
          <text y={22} textAnchor="middle" fontSize={62} fontWeight={900} fill={MISS} fontFamily="inherit">
            still a miss
          </text>
        </g>
      )}

      {/* line 7 */}
      <Padlock x={(cellX(0) + cellX(STORED - 1) + CW) / 2} y={Y_T - 46} s={g(scene.lock)} />
      <Label x={cellX(TODAY - 1) + CW} y={Y_T - 30} size={36} anchor="end" color={INK} weight={800} opacity={g(scene.appendLbl)}>
        append only
      </Label>
      <Label x={cellX(STORED) + 6} y={Y_T + CH / 2 + 18} size={52} weight={800} color={INK} opacity={g(scene.appendLbl) * (1 - tail)}>
        +
      </Label>

      {/* line 8 */}
      <ReadHead uid={UID} at={tailHeadX} from={Y_T - 14} to={Y_T + CH + 14} opacity={sweepTail > 0 && sweepTail < 1 ? 1 : 0} shimmer={life * 7} />
      <Label x={(cellX(0) + cellX(STORED - 1) + CW) / 2} y={below + 38} size={30} anchor="middle" color={GREEN} weight={700} opacity={g(scene.readLbl)}>
        26 cells: cache read
      </Label>
      <Label x={cellX(TODAY - 1) + CW} y={below + 38} size={30} anchor="end" color={HEAD} weight={700} opacity={g(scene.workLbl)}>
        6 cells: new work
      </Label>

      {/* line 9 */}
      <Label x={640} y={below + 38} size={30} anchor="middle" color={MISS} weight={700} opacity={g(scene.toolLbl)}>
        change the tools: miss from there on
      </Label>
      <Padlock x={(cellX(0) + cellX(7) + CW) / 2} y={Y_T - 46} s={g(scene.locks)} color={KIND_COLOR.tools} />
      <Padlock x={(cellX(8) + cellX(15) + CW) / 2} y={Y_T - 46} s={g(scene.locks)} color="#8fb8ff" />
      <Label x={cellX(TODAY) + CW} y={Y_T - 30} size={28} anchor="end" color={INK} weight={700} opacity={g(scene.endLbl)}>
        or add the new instruction at the end
      </Label>
      <Label x={cellX(TODAY) + CW} y={below + 38} size={26} anchor="end" color="#a9c8ff" weight={600} opacity={g(scene.notAll)}>
        system message · not on every model
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
