// Prompt Caching, chapter 5: one made-up agent run twice — the top tape swept in full every turn, the bottom tape
// reading its shelf and writing only its tail — with a meter beside each that stacks every turn's bill; then the
// whole story folded back into one shelved, marked, timed tape.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  Bracket,
  CastDefs,
  Cell,
  DIM,
  Flag,
  Fuse,
  GREEN,
  HEAD,
  INK,
  Label,
  MSG,
  MISS,
  NEW,
  ReadHead,
  Receipt,
  SOFT,
  SYS,
  Shelf,
  ShelfGlow,
  WRITE,
  bump,
  clamp01,
  fmt,
  lerp,
  mix,
  mono,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'prompt-caching-5';

// ── the example agent: 4,000-token base, +3,000 a turn, ten turns; 1 cell = 1,000 tokens ──
const TURNS = 10;
const len = (k: number) => (k <= 0 ? 0 : 4 + 3 * (k - 1)); // cells in turn k's prompt
const topCost = (k: number) => len(k) * 1000; // 4,000 … 31,000
const botRead = (k: number) => (k <= 1 ? 0 : 0.1 * len(k - 1) * 1000); // 400 + 300(k − 2)
const botWrite = (k: number) => (k <= 1 ? 1.25 * 4000 : 1.25 * 3000); // 5,000, then 3,750
const TOP_TOTAL = Array.from({ length: TURNS }, (_, i) => topCost(i + 1)).reduce((a, b) => a + b, 0); // 175,000
const BOT_TOTAL = Array.from({ length: TURNS }, (_, i) => botRead(i + 1) + botWrite(i + 1)).reduce((a, b) => a + b, 0); // 53,150
const OFF = 1 - BOT_TOTAL / TOP_TOTAL; // 0.696

// the two runs
const P = 23;
const RX = 60;
const RW = 20;
const RH = 56;
const Y_TOP = 152;
const Y_BOT = 318;
const rx = (j: number) => RX + j * P;
// the single tape of line 0
const P0 = 36;
const X0 = 82;
const Y0 = 262;
const C0W = 32;
const C0H = 96;
// the meters
const BASE = 456;
const MW = 120;
const MX_TOP = 860;
const MX_BOT = 1080;
const MAX_H = 320;

const kindFill = (j: number, newest: boolean) => (newest ? NEW : j < 4 ? SYS : MSG);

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

  // line 0: one agent, its base and its growth
  const base0 = ch('base0');
  const agent = ch('agent');
  const tenT = ch('tenT');
  const axis = ch('axis');
  const baseLbl = ch('baseLbl');
  const plus = ch('plus');
  to(base0, 1, 0.05, 0.6);
  to(agent, 1, 0.1, 0.6);
  to(axis, 1, 0.15, 1.4, ease.draw);
  to(tenT, 1, A(0, 'ten turns'), 1.0, ease.draw);
  to(baseLbl, 1, A(0, 'four thousand'));
  to(plus, 1, A(0, 'three thousand'), 0.8, ease.move);

  // line 1: the top run, which never caches
  const split = ch('split');
  const botLbl = ch('botLbl');
  const top = ch('top');
  const ghost = ch('ghost');
  const ghostLbl = ch('ghostLbl');
  const full = ch('full');
  for (const c of [agent, tenT, axis, baseLbl]) to(c, 0, voice.at(1), 0.4);
  to(split, 1, voice.at(1), 1.0, ease.move);
  to(botLbl, 1, A(1, 'never caches'));
  lin(top, 1, A(1, 'turn one'), A(1, 'tokens') + 0.4 - A(1, 'turn one'));
  to(ghost, 1, A(1, 'by turn ten'), 1.6, ease.move);
  to(ghostLbl, 1, A(1, 'thirty one'));
  to(full, 1, A(1, 'full price'), 0.6);
  to(ghost, 0, voice.at(2), 0.5);
  to(ghostLbl, 0, voice.at(2), 0.4);

  // line 2: the bottom run writes its first prefix
  const flag = ch('flag');
  const w1 = ch('w1');
  const shelf1 = ch('shelf1');
  const seg1 = ch('seg1');
  const t1Lbl = ch('t1Lbl');
  const more = ch('more');
  to(flag, 1, A(2, 'marker'), 0.5, ease.pop);
  lin(w1, 1, A(2, 'writes'), 1.0);
  to(shelf1, 1, A(2, 'into the cache'), 0.8, ease.move);
  to(t1Lbl, 1, A(2, 'quarter premium'));
  to(seg1, 1, A(2, 'quarter premium') + 0.3, 0.7, ease.move);
  to(more, 1, A(2, 'more expensive'), 0.5, ease.pop);

  // line 3: turn two — read the shelf, write the tail, move the marker
  const app2 = ch('app2');
  const read2 = ch('read2');
  const write2 = ch('write2');
  const seg2 = ch('seg2');
  const hop2 = ch('hop2');
  const readLbl = ch('readLbl');
  const writeLbl = ch('writeLbl');
  const sumLbl = ch('sumLbl');
  to(more, 0, voice.at(3), 0.4);
  to(t1Lbl, 0, voice.at(3), 0.4);
  to(app2, 1, voice.at(3), 0.6, ease.move);
  lin(top, 2, voice.at(3) + 0.1, 2.0);
  to(read2, 1, A(3, 'reads'), 0.6);
  to(readLbl, 1, A(3, 'tenth'));
  to(write2, 1, A(3, 'quarter-more'), 0.6);
  to(writeLbl, 1, A(3, 'write price'));
  to(sumLbl, 1, A(3, 'roughly'));
  to(seg2, 1, A(3, 'roughly') + 0.3, 0.7, ease.move);
  to(hop2, 1, A(3, 'moves the marker'), 0.6, ease.move);

  // line 4: the meters separate
  const bot = ch('bot', 2);
  const t10Lbl = ch('t10Lbl');
  const same = ch('same');
  for (const c of [readLbl, writeLbl, sumLbl]) to(c, 0, voice.at(4), 0.4);
  const mont = A(4, 'meters');
  lin(top, TURNS, mont, 4.6);
  lin(bot, TURNS, mont, 4.6);
  to(t10Lbl, 1, mont + 4.6);
  to(same, 1, A(4, 'different bills'));

  // line 5: the two bills
  const topBill = ch('topBill');
  const botBill = ch('botBill');
  to(t10Lbl, 0, voice.at(5), 0.4);
  to(same, 0, voice.at(5) + 0.6, 0.4);
  to(topBill, 1, A(5, 'one hundred'), 0.6, ease.pop);
  to(botBill, 1, A(5, 'fifty'), 0.6, ease.pop);

  // line 6: seventy percent off, and faster
  const cut = ch('cut');
  const race = ch('race');
  const skip = ch('skip');
  to(cut, 1, A(6, 'roughly'), 0.9, ease.move);
  lin(race, 1, A(6, 'come back'), 2.5);
  to(skip, 1, A(6, 'skips'));

  // line 7: the receipt for turn two of the cached run
  const fold7 = ch('fold7');
  const rcpt = ch('rcpt');
  const rl = [ch('rl0'), ch('rl1'), ch('rl2'), ch('rl3')];
  for (const c of [topBill, botBill, cut, skip]) to(c, 0, voice.at(7), 0.5);
  to(fold7, 1, voice.at(7), 1.1, ease.move);
  to(rcpt, 1, voice.at(7) + 0.4, 0.9, ease.move);
  to(rl[0], 1, A(7, 'fresh tokens'));
  to(rl[1], 1, A(7, 'cache writes'));
  to(rl[2], 1, A(7, 'cache reads'));
  to(rl[3], 1, A(7, 'three fields'));

  // line 8: ten full reads
  const out7 = ch('out7');
  const rows = ch('rows');
  const stateless = ch('stateless');
  to(out7, 1, A(8, 'whole story'), 0.7);
  lin(rows, 1, A(8, 'stateless'), A(8, 'turn') + 0.4 - A(8, 'stateless'));
  to(stateless, 1, A(8, 'stateless'), 0.5, ease.pop);

  // line 9: a cache saves that read — three conditions
  const merge = ch('merge');
  const tagId = ch('tagId');
  const tagMark = ch('tagMark');
  const ring = ch('ring');
  const left = ch('left', 1);
  const tag5 = ch('tag5');
  const tag1h = ch('tag1h');
  to(stateless, 0, voice.at(9), 0.4);
  to(merge, 1, A(9, 'saves'), 1.3, ease.move);
  to(tagId, 1, A(9, 'byte identical'));
  to(tagMark, 1, A(9, 'up to your marker'), 0.5, ease.pop);
  to(ring, 1, A(9, 'five minutes'), 0.9, ease.draw);
  to(tag5, 1, A(9, 'five minutes'));
  lin(left, 0.45, A(9, 'five minutes') + 0.4, A(9, 'keep it warm') - A(9, 'five minutes') - 0.4);
  tl.tween(left, 1, { at: A(9, 'keep it warm'), dur: 0.3, ease: ease.pop });
  to(tag1h, 1, A(9, 'one-hour'));

  // line 10: the last frame
  const tagsOut = ch('tagsOut');
  const rates = ch('rates');
  const readRate = ch('readRate');
  const bills = ch('bills');
  const keep = ch('keep');
  const append = ch('append');
  to(tagsOut, 1, voice.at(10), 0.5);
  to(rates, 1, A(10, 'writes'));
  to(readRate, 1, A(10, 'reads'));
  to(bills, 1, A(10, 'single reuse'));
  to(keep, 1, A(10, 'keep the prefix'), 0.6, ease.pop);
  to(append, 1, A(10, 'keep appending'), 1.0, ease.move);

  return {
    tl, life, base0, agent, tenT, axis, baseLbl, plus, split, top, ghost, ghostLbl, full, botLbl, flag, w1, shelf1, seg1,
    t1Lbl, more, app2, read2, write2, seg2, hop2, readLbl, writeLbl, sumLbl, bot, t10Lbl, same, topBill, botBill, cut,
    race, skip, fold7, rcpt, rl, out7, rows, stateless, merge, tagId, tagMark, ring, left, tag5, tag1h, tagsOut, rates,
    readRate, bills, keep, append,
  };
}
const scene = buildScene();

/** the bottom run's state at a moment: how many turns, and where the current one is */
function botState(s: SceneState) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const bot = g(scene.bot);
  const k = bot > 2 ? Math.ceil(bot - 1e-9) : g(scene.app2) > 0 ? 2 : 1;
  const ph = bot > 2 ? bot - (k - 1) : 1;
  return { bot, k, ph };
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (ch) => s.get(ch);
  const life = g(scene.life);
  const split = g(scene.split);
  const fold7 = g(scene.fold7);
  const out7 = g(scene.out7);
  const runsOp = 1 - out7;
  const cells: ReactElement[] = [];

  // ── line 0: one tape ──
  const base0 = g(scene.base0);
  const plus = g(scene.plus);
  if (split < 1) {
    for (let j = 0; j < 7; j++) {
      const isNew = j >= 4;
      const u = isNew ? plus : 1;
      if (u <= 0.003) continue;
      const k = 1 - smooth(split);
      cells.push(
        <Cell key={`z${j}`} uid={UID} x={X0 + j * P0 + (1 - u) * 60} y={Y0} w={C0W} h={C0H} fill={kindFill(j, isNew)} opacity={base0 * u * (isNew ? k : 1) * (j < 4 ? k : 1)} seed={j} sheen={Math.sin(life * 1.2 - j * 0.3)} />,
      );
    }
  }

  // ── the two runs ──
  const top = g(scene.top);
  const topK = Math.max(1, Math.ceil(top - 1e-9));
  const topPh = top - (topK - 1);
  const { bot, k: botK, ph: botPh } = botState(s);
  const app2 = g(scene.app2);
  const read2 = g(scene.read2);
  const write2 = g(scene.write2);
  const w1 = g(scene.w1);
  const race = g(scene.race);
  const full = g(scene.full);
  const racing = race > 0 && race < 1;

  // where a run cell sits, sliding out of the single tape on the split
  const splitXY = (j: number, y: number) => {
    const u = smooth(clamp01(split * 1.3 - (j / 31) * 0.3));
    return { x: lerp(X0 + j * P0, rx(j), u), y: lerp(Y0, y, u), w: lerp(C0W, RW, u), h: lerp(C0H, RH, u) };
  };

  if (split > 0 && runsOp > 0.003) {
    // top run: the whole tape is swept every turn
    const nTop = len(topK);
    const appendU = topK === 1 ? 1 : clamp01(topPh / 0.25);
    const sweepU = clamp01((topPh - 0.25) / 0.6);
    const topSweeping = top > 0 && sweepU > 0 && sweepU < 1;
    const raceTop = racing ? race * 31 : -1;
    for (let j = 0; j < nTop; j++) {
      const newest = topK > 1 && j >= nTop - 3;
      const u = newest ? appendU : 1;
      const p = splitXY(j, Y_TOP);
      let lit = topSweeping ? clamp01(1 - Math.abs(sweepU * nTop - (j + 0.5)) / 1.3) : 0;
      if (racing) lit = clamp01(1 - Math.abs(raceTop - (j + 0.5)) / 1.3);
      let fill = kindFill(j, newest && topPh < 1);
      if (full > 0 && topK === 1) fill = mix(fill, HEAD, 0.5 * bump(full));
      cells.push(
        <Cell key={`t${j}`} uid={UID} x={p.x + (1 - u) * 40} y={p.y} w={p.w} h={p.h} fill={fill} lit={lit} opacity={u * runsOp * (1 - fold7)} seed={j} simple sheen={Math.sin(life * 1.2 - j * 0.3)} />,
      );
    }
    // bottom run: the shelf is read, the tail is written
    const nBot = len(botK);
    const appendB = botK === 1 ? 1 : botK === 2 ? app2 : clamp01(botPh / 0.25);
    const readB = botK === 2 ? read2 * (1 - write2) : bot > 2 ? bump(clamp01((botPh - 0.25) / 0.35)) : 0;
    const writeB = botK === 1 ? w1 : botK === 2 ? write2 : clamp01((botPh - 0.6) / 0.25);
    const turnDone = botK === 2 ? g(scene.seg2) >= 1 && g(scene.hop2) >= 1 : bot > 2 ? botPh >= 1 : g(scene.shelf1) >= 1;
    const raceBot = racing ? race * 31 : -99;
    const fold = smooth(fold7);
    for (let j = 0; j < nBot; j++) {
      const isTail = botK === 1 ? true : j >= nBot - 3;
      const u = isTail && botK > 1 ? appendB : 1;
      const p = splitXY(j, Y_BOT);
      let fill = kindFill(j, isTail && botK > 1 && !turnDone);
      if (!isTail || botK === 1) {
        if (!isTail) fill = mix(fill, GREEN, 0.7 * readB);
      }
      if (isTail) fill = turnDone && botK > 1 ? kindFill(j, false) : mix(fill, WRITE, 0.8 * writeB * (turnDone && botK === 1 ? 0 : 1));
      if (botK === 1 && turnDone) fill = kindFill(j, false);
      let lit = 0;
      if (racing && j >= 28) lit = clamp01(1 - Math.abs(raceBot - (j - 28 + 0.5)) / 1.3);
      if (racing && j < 28) fill = mix(fill, GREEN, 0.6);
      // line 7: fold back to turn two, bigger, on the left
      let x = p.x;
      let y = p.y;
      let w = p.w;
      let h = p.h;
      let op = u * runsOp;
      if (fold > 0) {
        if (j < 7) {
          x = lerp(p.x, 120 + j * 50, fold);
          y = lerp(p.y, 270, fold);
          w = lerp(p.w, 44, fold);
          h = lerp(p.h, 84, fold);
          fill = mix(fill, j < 4 ? mix(j < 4 ? SYS : MSG, GREEN, 0.7) : mix(MSG, WRITE, 0.8), fold);
        } else op *= 1 - fold;
      }
      cells.push(<Cell key={`b${j}`} uid={UID} x={x + (1 - u) * 40} y={y} w={w} h={h} fill={fill} lit={lit} opacity={op} seed={j + 3} simple={fold < 0.5} sheen={Math.sin(life * 1.2 - j * 0.3)} />);
    }
  }

  // the bottom run's shelf: under every cell already written
  const shelf1 = g(scene.shelf1);
  const botWritten = botK === 1 ? 4 * shelf1 : botK === 2 ? 4 + 3 * g(scene.hop2) : len(botK - 1) + 3 * clamp01((botPh - 0.6) / 0.25);
  const shelfW = botWritten * P;
  const shelfOp = clamp01(shelf1 * 2) * runsOp * (1 - fold7);

  // the flag on the bottom run
  const flagCell = botK === 1 ? 3 : botK === 2 ? lerp(3, 6, g(scene.hop2)) : lerp(len(botK - 1) - 1, len(botK) - 1, clamp01((botPh - 0.6) / 0.25));
  const flagOp = g(scene.flag) * runsOp * (1 - fold7);

  // heads
  const topSweepU = clamp01((topPh - 0.25) / 0.6);
  const topHead = top > 0 && topSweepU > 0 && topSweepU < 1 && !racing;
  const nTopNow = len(topK);

  // ── meters ──
  const seg1 = g(scene.seg1);
  const seg2 = g(scene.seg2);
  const topSegs: number[] = [];
  for (let k = 1; k <= TURNS; k++) {
    const f = k <= Math.floor(top + 1e-9) ? 1 : k === topK ? clamp01((topPh - 0.85) / 0.15) : 0;
    topSegs.push(topCost(k) * f);
  }
  const botSegs: { read: number; write: number }[] = [];
  for (let k = 1; k <= TURNS; k++) {
    let f = 0;
    if (k === 1) f = seg1;
    else if (k === 2) f = seg2;
    else f = k <= Math.floor(bot + 1e-9) ? 1 : k === botK && bot > 2 ? clamp01((botPh - 0.85) / 0.15) : 0;
    botSegs.push({ read: botRead(k) * f, write: botWrite(k) * f });
  }
  const topSum = topSegs.reduce((a, b) => a + b, 0);
  const botSum = botSegs.reduce((a, b) => a + b.read + b.write, 0);
  const scale = Math.min(0.03, MAX_H / Math.max(1, topSum)); // px per token
  const meterOp = clamp01(split * 2) * (1 - fold7);
  const meterNodes: ReactElement[] = [];
  if (meterOp > 0.003) {
    let y = BASE;
    topSegs.forEach((v, i) => {
      if (v <= 0) return;
      const h = v * scale;
      y -= h;
      meterNodes.push(<rect key={`ts${i}`} x={MX_TOP} y={y} width={MW} height={Math.max(0, h - 1.5)} rx={3} fill={mix(HEAD, '#000000', i % 2 ? 0.12 : 0)} />);
    });
    y = BASE;
    botSegs.forEach((v, i) => {
      const hr = v.read * scale;
      const hw = v.write * scale;
      if (hr + hw <= 0) return;
      y -= hr;
      if (hr > 0) meterNodes.push(<rect key={`br${i}`} x={MX_BOT} y={y} width={MW} height={Math.max(0, hr - 0.5)} rx={2} fill={GREEN} />);
      y -= hw;
      meterNodes.push(<rect key={`bw${i}`} x={MX_BOT} y={y} width={MW} height={Math.max(0, hw - 1.5)} rx={3} fill={mix(WRITE, '#000000', i % 2 ? 0.1 : 0)} />);
    });
  }
  const topTopY = BASE - topSum * scale;
  const botTopY = BASE - botSum * scale;
  const cut = g(scene.cut);
  const cutY = BASE - BOT_TOTAL * scale;

  // ── line 8: ten rows, ten full reads ──
  const rows = g(scene.rows);
  const merge = g(scene.merge);
  const rowNodes: ReactElement[] = [];
  const ROW_Y0 = 104;
  const ROW_P = 36;
  const FX = 79;
  const FP = 33;
  const FY = 262;
  const FW = 29;
  const FH = 64;
  const SAVED = 28;
  const appendP = g(scene.append);
  if (rows > 0) {
    const rowsUp = rows * TURNS;
    for (let i = 0; i < TURNS; i++) {
      const u = clamp01(rowsUp - i);
      if (u <= 0) continue;
      const n = len(i + 1);
      const sweep = clamp01((rowsUp - i) * 1.4);
      const last = i === TURNS - 1;
      for (let j = 0; j < n; j++) {
        let x = rx(j);
        let y = ROW_Y0 + i * ROW_P;
        let w = RW;
        let h = 28;
        let op = clamp01(u * 3);
        if (merge > 0) {
          const m = smooth(clamp01(merge * 1.3 - (i / TURNS) * 0.3));
          if (last) {
            x = lerp(x, FX + j * FP, m);
            y = lerp(y, FY, m);
            w = lerp(w, FW, m);
            h = lerp(h, FH, m);
          } else {
            y = lerp(y, ROW_Y0 + 9 * ROW_P, m);
            op *= 1 - m;
          }
        }
        if (op <= 0.003) continue;
        const lit = sweep < 1 ? clamp01(1 - Math.abs(sweep * n - (j + 0.5)) / 1.5) : 0;
        const fill = j < 4 ? SYS : last && j >= n - 3 ? NEW : MSG;
        rowNodes.push(
          <Cell key={`r${i}-${j}`} uid={UID} x={x} y={y} w={w} h={h} fill={fill} lit={lit * (1 - merge)} opacity={op} seed={i * 5 + j} simple={!last || merge < 0.5} sheen={Math.sin(life * 1.2 - j * 0.3)} />,
        );
      }
    }
    // the last frame's appended cells
    for (let j = 0; j < 3; j++) {
      const u = clamp01(appendP * 1.5 - j * 0.25);
      if (u <= 0) continue;
      rowNodes.push(<Cell key={`ap${j}`} uid={UID} x={FX + (31 + j) * FP + (1 - u) * 80} y={FY} w={FW} h={FH} fill={NEW} opacity={u} seed={40 + j} edge="#ffffff" />);
    }
  }
  const fShelf = clamp01(merge * 2 - 1);
  const RING = { x: FX - 16, y: FY - 22, w: SAVED * FP - 4 + 32, h: FH + 64, r: 26 };
  const ringP = g(scene.ring);
  const tagsOut = g(scene.tagsOut);
  const raceTopX = rx(0) - 2 + race * 31 * P;
  const raceBotX = rx(28) - 2 + Math.min(3, race * 31) * P;

  return (
    <g>
      <CastDefs uid={UID} />
      <Label x={60} y={64} size={22} color={DIM} opacity={base0 * (1 - out7)}>
        1 cell = 1,000 tokens · a made-up agent
      </Label>

      {/* line 0 */}
      <Label x={X0} y={150} size={34} weight={800} color={INK} opacity={g(scene.agent)}>
        one agent, run twice
      </Label>
      <Label x={X0} y={192} size={28} color={SOFT} opacity={g(scene.tenT)}>
        10 turns, 1 tool call each
      </Label>
      <rect x={X0} y={Y0 + C0H + 20} width={Math.max(0, (len(10) * P0 - 4) * g(scene.axis))} height={4} rx={2} fill={DIM} opacity={g(scene.axis)} />
      {g(scene.tenT) > 0 && (
        <g opacity={g(scene.tenT)}>
          {Array.from({ length: TURNS }, (_, i) => {
            const x = X0 + len(i + 1) * P0 - 4;
            const u = clamp01(g(scene.tenT) * 11 - i);
            return (
              <g key={i} opacity={u}>
                <line x1={x} y1={Y0 + C0H + 12} x2={x} y2={Y0 + C0H + 32} stroke={DIM} strokeWidth={2} />
                <Label x={x} y={Y0 + C0H + 58} size={22} anchor="middle" color={SOFT}>
                  {i + 1}
                </Label>
              </g>
            );
          })}
          <Label x={X0} y={Y0 + C0H + 58} size={22} color={DIM}>
            turn
          </Label>
        </g>
      )}
      <Label x={X0} y={Y0 - 18} size={28} color="#9cc4ff" weight={700} opacity={g(scene.baseLbl)}>
        base: 4,000 tokens
      </Label>
      <Label x={X0 + 4 * P0} y={Y0 + C0H + 100} size={28} color={INK} weight={700} opacity={plus * (1 - split)}>
        +3,000 per turn
      </Label>

      {/* the runs */}
      <Label x={RX} y={Y_TOP - 46} size={28} weight={800} color={HEAD} opacity={clamp01(split * 2) * runsOp * (1 - fold7)}>
        no cache
      </Label>
      <Label x={RX} y={Y_BOT - 46} size={28} weight={800} color={GREEN} opacity={g(scene.botLbl) * runsOp * (1 - fold7)}>
        cache
      </Label>
      {/* the ghost of turn ten */}
      {g(scene.ghost) > 0 && (
        <g opacity={g(scene.ghost)}>
          {Array.from({ length: 27 }, (_, i) => {
            const j = i + 4;
            const u = clamp01(g(scene.ghost) * 30 - i);
            if (u <= 0) return null;
            return <rect key={j} x={rx(j)} y={Y_TOP} width={RW} height={RH} rx={4} fill={g(scene.full) > 0 ? HEAD : 'none'} fillOpacity={0.35 * g(scene.full)} stroke={SOFT} strokeDasharray="4 4" strokeWidth={1.5} opacity={u} />;
          })}
        </g>
      )}
      <ShelfGlow uid={UID} x={rx(0) - 8} y={Y_BOT + RH / 2} w={shelfW + 16} h={50} opacity={shelfOp} />
      <Shelf uid={UID} x={rx(0) - 8} y={Y_BOT + RH + 8} w={shelfW + 12} opacity={shelfOp} />
      {cells}
      <Flag x={rx(Math.round(flagCell * 100) / 100) + RW / 2} y={Y_BOT - 2} h={34} opacity={flagOp} scale={g(scene.flag)} wave={life * 3} />
      <ReadHead uid={UID} at={rx(0) - 2 + topSweepU * nTopNow * P} from={Y_TOP - 12} to={Y_TOP + RH + 12} opacity={topHead ? runsOp : 0} shimmer={life * 7} />
      <ReadHead uid={UID} at={raceTopX} from={Y_TOP - 12} to={Y_TOP + RH + 12} opacity={racing ? 1 : 0} shimmer={life * 7} />
      <ReadHead uid={UID} at={raceBotX} from={Y_BOT - 12} to={Y_BOT + RH + 12} opacity={racing && race * 31 < 3.1 ? 1 : 0} shimmer={life * 7} />

      {/* per-turn labels, right above each tape */}
      <Label x={rx(30) + RW} y={Y_TOP - 46} size={26} anchor="end" color={SOFT} font={mono} opacity={g(scene.top) > 0.6 && g(scene.top) <= 1 ? clamp01((g(scene.top) - 0.6) * 4) * (1 - g(scene.ghostLbl)) : 0}>
        turn 1: 4,000
      </Label>
      <Label x={rx(30) + RW} y={Y_TOP - 46} size={24} anchor="end" color={SOFT} font={mono} opacity={g(scene.ghostLbl)}>
        turn 10: 4,000 + 3,000 × 9 = 31,000
      </Label>
      <Label x={rx(30) + RW} y={Y_BOT - 46} size={24} anchor="end" color={WRITE} font={mono} opacity={g(scene.t1Lbl)}>
        turn 1: 4,000 × 1.25 = 5,000
      </Label>
      <Label x={rx(30) + RW} y={Y_TOP - 46} size={26} anchor="end" color={SOFT} font={mono} opacity={top > 1.85 && top <= 2 ? clamp01((top - 1.85) * 8) * (1 - g(scene.t10Lbl)) : 0}>
        turn 2: 7,000
      </Label>
      <g opacity={g(scene.readLbl)}>
        <Label x={RX} y={Y_BOT + RH + 64} size={24} color={GREEN} font={mono} weight={700}>
          read 4,000 × 0.1 = 400
        </Label>
      </g>
      <Label x={RX + 380} y={Y_BOT + RH + 64} size={24} color={WRITE} font={mono} weight={700} opacity={g(scene.writeLbl)}>
        write 3,000 × 1.25 = 3,750
      </Label>
      <Label x={RX} y={Y_BOT + RH + 100} size={24} color={INK} font={mono} opacity={g(scene.sumLbl)}>
        turn 2: 400 + 3,750 = 4,150 vs 7,000
      </Label>
      {top > 2 && top < TURNS && (
        <Label x={rx(30) + RW} y={Y_TOP - 46} size={26} anchor="end" color={SOFT} font={mono}>
          {`turn ${topK}`}
        </Label>
      )}
      <Label x={rx(30) + RW} y={Y_TOP - 46} size={26} anchor="end" color={SOFT} font={mono} opacity={g(scene.t10Lbl)}>
        turn 10: 31,000
      </Label>
      <Label x={RX} y={Y_BOT + RH + 64} size={24} color={SOFT} font={mono} opacity={g(scene.t10Lbl)}>
        turn 10: 4,150 + 300 × 8 = 6,550
      </Label>
      <Label x={(rx(0) + rx(30)) / 2} y={(Y_TOP + RH + Y_BOT) / 2 - 8} size={30} anchor="middle" color={INK} weight={700} opacity={g(scene.same)}>
        same replies, different bills
      </Label>

      {/* the meters */}
      <g opacity={meterOp}>
        <line x1={MX_TOP - 20} y1={BASE} x2={MX_BOT + MW + 20} y2={BASE} stroke={DIM} strokeWidth={2} />
        {meterNodes}
        <Label x={MX_TOP + MW / 2} y={BASE + 32} size={24} anchor="middle" color={HEAD} weight={700}>
          uncached bill
        </Label>
        <Label x={MX_BOT + MW / 2} y={BASE + 32} size={24} anchor="middle" color={GREEN} weight={700}>
          cached bill
        </Label>
        {g(scene.more) > 0 && (
          <g opacity={g(scene.more)}>
            <Label x={(MX_TOP + MX_BOT + MW) / 2} y={Math.min(topTopY, botTopY) - 56} size={26} anchor="middle" color={SOFT} font={mono}>
              5,000 vs 4,000
            </Label>
            <Label x={(MX_TOP + MX_BOT + MW) / 2} y={Math.min(topTopY, botTopY) - 22} size={28} anchor="middle" color={MISS} weight={800}>
              costs more
            </Label>
          </g>
        )}
        <g opacity={g(scene.topBill)}>
          <Label x={MX_TOP + MW / 2} y={topTopY - 40} size={50} anchor="middle" color={INK} weight={800} font={mono}>
            {fmt(TOP_TOTAL)}
          </Label>
          <Label x={MX_TOP + MW / 2} y={topTopY - 12} size={20} anchor="middle" color={SOFT} font={mono}>
            40,000 + 135,000
          </Label>
        </g>
        <g opacity={g(scene.botBill)}>
          <Label x={MX_BOT + MW / 2} y={botTopY - 40} size={50} anchor="middle" color={INK} weight={800} font={mono}>
            {fmt(BOT_TOTAL)}
          </Label>
          <Label x={MX_BOT + MW / 2} y={botTopY - 12} size={20} anchor="middle" color={SOFT} font={mono}>
            5,000 + 48,150
          </Label>
        </g>
        {cut > 0 && (
          <g>
            <rect x={MX_TOP - 4} y={topTopY} width={MW + 8} height={(cutY - topTopY) * cut} fill="#0b1020" opacity={0.55 * cut} />
            <line x1={MX_TOP - 14} y1={cutY} x2={MX_BOT + MW + 14} y2={cutY} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="7 5" opacity={cut} />
            <Label x={MX_TOP + MW / 2} y={(topTopY + cutY) / 2 + 22} size={56} anchor="middle" color={GREEN} weight={900} opacity={cut}>
              70%
            </Label>
            <Label x={MX_TOP + MW / 2} y={(topTopY + cutY) / 2 + 52} size={24} anchor="middle" color={GREEN} weight={700} opacity={cut}>
              off
            </Label>
            <Label x={RX} y={Y_BOT + RH + 72} size={24} color={SOFT} font={mono} opacity={cut}>
              {`1 − 53,150 ÷ 175,000 ≈ ${Math.round(OFF * 100)}% (the example)`}
            </Label>
          </g>
        )}
      </g>
      <Label x={RX} y={Y_BOT + RH + 112} size={26} color={GREEN} weight={700} opacity={g(scene.skip)}>
        the model skips the re-read
      </Label>

      {/* line 7: the receipt */}
      <Label x={120} y={240} size={26} color={SOFT} opacity={fold7 * (1 - out7)}>
        cached run, turn 2
      </Label>
      <Bracket x0={120} x1={120 + 4 * 50 - 6} y={372} color={GREEN} opacity={g(scene.rl[2]) * (1 - out7)} draw={g(scene.rl[2])} />
      <Bracket x0={120 + 4 * 50} x1={120 + 7 * 50 - 6} y={372} color={WRITE} opacity={g(scene.rl[1]) * (1 - out7)} draw={g(scene.rl[1])} />
      <Receipt
        uid={UID}
        x={560}
        y={lerp(60, 120, smooth(g(scene.rcpt)))}
        w={670}
        size={24}
        lineH={56}
        unroll={g(scene.rcpt)}
        opacity={clamp01(g(scene.rcpt) * 3) * (1 - out7)}
        lines={[
          { text: 'input_tokens', value: '0', color: HEAD, show: g(scene.rl[0]), glow: g(scene.rl[0]) * (1 - g(scene.rl[1])) },
          { text: 'cache_creation_input_tokens', value: '3,000', color: WRITE, show: g(scene.rl[1]), glow: g(scene.rl[1]) * (1 - g(scene.rl[2])) },
          { text: 'cache_read_input_tokens', value: '4,000', color: GREEN, show: g(scene.rl[2]), glow: g(scene.rl[2]) * (1 - g(scene.rl[3])) },
          { text: '0 + 3,000 + 4,000 =', value: '7,000', show: g(scene.rl[3]), glow: g(scene.rl[3]) },
        ]}
      />
      <Label x={560} y={430} size={22} color={DIM} opacity={g(scene.rl[3]) * (1 - out7)}>
        an example: turn 2, marker on the last block
      </Label>

      {/* line 8 */}
      {rowNodes}
      <g opacity={g(scene.stateless)}>
        <Label x={870} y={230} size={60} weight={900} color={INK}>
          stateless
        </Label>
        <Label x={870} y={274} size={28} color={HEAD} weight={700}>
          10 turns, 10 full reads
        </Label>
      </g>

      {/* lines 9–10: one tape, shelved, marked, timed */}
      <ShelfGlow uid={UID} x={FX - 12} y={FY + FH / 2} w={SAVED * FP + 16} h={70} opacity={fShelf} />
      <Shelf uid={UID} x={FX - 12} y={FY + FH + 8} w={(SAVED * FP + 16) * fShelf} opacity={fShelf} />
      <Fuse x={RING.x} y={RING.y} w={RING.w} h={RING.h} r={RING.r} frac={g(scene.left)} draw={ringP} opacity={ringP} life={life} />
      <Flag x={FX + (SAVED - 1) * FP + FW / 2} y={FY - 2} h={66} opacity={g(scene.tagMark)} scale={g(scene.tagMark)} wave={life * 3} />
      <g opacity={1 - tagsOut}>
        <Label x={(FX + FX + SAVED * FP) / 2} y={RING.y - 18} size={30} anchor="middle" color={GREEN} weight={700} opacity={g(scene.tagId)}>
          identical prefix
        </Label>
        <Label x={FX + (SAVED - 1) * FP - 10} y={FY - 40} size={28} anchor="end" color={GREEN} weight={700} opacity={g(scene.tagMark)}>
          up to the marker
        </Label>
        <Label x={FX} y={RING.y + RING.h + 44} size={28} color="#f2bf3c" weight={700} opacity={g(scene.tag5)}>
          5 minutes, renewed on use
        </Label>
        <Label x={FX + 33 * FP} y={RING.y + RING.h + 44} size={28} anchor="end" color="#ffe08a" weight={700} opacity={g(scene.tag1h)}>
          1 hour: pay for a 2× write
        </Label>
      </g>
      <Label x={640} y={128} size={24} anchor="middle" color={DIM} opacity={g(scene.rates)}>
        standard rates
      </Label>
      <Label x={640} y={178} size={42} anchor="middle" weight={800} color={INK} opacity={g(scene.rates)}>
        <tspan fill={WRITE}>write ×1.25</tspan>
        <tspan fill={INK} opacity={g(scene.readRate)}>{'  ·  '}</tspan>
        <tspan fill={GREEN} opacity={g(scene.readRate)}>read ×0.1</tspan>
      </Label>
      <Label x={640} y={RING.y + RING.h + 48} size={28} anchor="middle" color={SOFT} font={mono} opacity={g(scene.bills)}>
        the example agent: 175,000 → 53,150
      </Label>
      <Label x={640} y={RING.y + RING.h + 100} size={40} anchor="middle" weight={800} color={INK} opacity={g(scene.keep)}>
        keep the prefix stable, keep appending
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
