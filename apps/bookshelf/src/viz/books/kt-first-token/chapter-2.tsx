// KTransformers, chapter 2: one terminal. Two words and a nickname, looked up in the model registry, unroll into the
// real SGLang flag column; the server comes up on port 30000, and three flags are kept for later chapters.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CARD,
  CARD_LIT,
  CPU,
  CPU_LIT,
  CardVault,
  CastDefs,
  Glow,
  INK,
  Label,
  RIGHT,
  SOFT,
  StageLight,
  TokenDot,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-first-token-2';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const WA: Rect = { x: 140, y: 130, w: 1000, h: 360 };
const WB: Rect = { x: 80, y: 46, w: 1120, h: 140 };
const WC0: Rect = { x: 230, y: 40, w: 820, h: 540 };
const WC: Rect = { x: 50, y: 40, w: 820, h: 540 };
const WD: Rect = { x: 50, y: 40, w: 1180, h: 540 }; // wide enough for the copy typed by hand beside the column
const BAR = 38; // title bar

type Fill = 'cpu' | 'card' | 'port' | null;
interface Flag {
  name: string;
  value: string;
  /** what the value reads before the tool fills it in */
  blank?: string;
  fill?: Fill;
  /** added by the tool on its own */
  tool?: boolean;
}
// _build_sglang_command for kt run m2 (MiniMax-M2: kt-method FP8, attention-backend flashinfer from its registry defaults).
// 51 threads is an example machine with 64 logical threads. The tool's own flags are the ones the builder always appends.
const FLAGS: Flag[] = [
  { name: 'python -m sglang.launch_server', value: '' },
  { name: '--host', value: '0.0.0.0' },
  { name: '--port', value: '30000', blank: '<port>', fill: 'port' },
  { name: '--model', value: '<model path>' },
  { name: '--kt-cpuinfer', value: '51', blank: '<threads>', fill: 'cpu' },
  { name: '--kt-threadpool-count', value: '= NUMA nodes', blank: '<pools>', fill: 'cpu' },
  { name: '--kt-num-gpu-experts', value: '1', blank: '<experts>', fill: 'card' },
  { name: '--kt-method', value: 'FP8' },
  { name: '--attention-backend', value: 'flashinfer' },
  { name: '--kt-enable-dynamic-expert-update', value: '', tool: true },
  { name: '--trust-remote-code', value: '', tool: true },
  { name: '--enable-mixed-chunk', value: '', tool: true },
  { name: '--enable-p2p-check', value: '', tool: true },
];
const N = FLAGS.length;
const DEFER = '--kt-max-deferred-experts-per-token';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const win = tl.channel<Rect>('win', WA);
  const winIn = tl.channel('winIn', 0);
  tl.tween(winIn, 1, { at: 0, dur: 0.7, ease: ease.enter });

  // L0: the weekend project scrolls by, then folds into two words and a nickname
  const weekend = tl.channel('weekend', 0);
  tl.tween(weekend, 1, { at: 0.4, dur: voice.after(0, 'project') - 0.4, ease: ease.linear });
  const fold0 = tl.channel('fold0', 0);
  tl.tween(fold0, 1, { at: voice.on(0, 'command'), dur: 0.9, ease: ease.move });
  const type0 = tl.channel('type0', 0);
  tl.tween(type0, 1, { at: voice.on(0, 'two'), dur: voice.after(0, 'nickname') - voice.on(0, 'two'), ease: ease.linear });
  const cmdK = tl.channel('cmdK', 56); // command font size

  // L1: the registry opens
  tl.tween(win, WB, { at: voice.at(1) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(cmdK, 44, { at: voice.at(1) + 0.2, dur: 1.2, ease: ease.move });
  const reg = tl.channel('reg', 0);
  tl.tween(reg, 1, { at: voice.on(1, 'model registry'), dur: 0.7, ease: ease.enter });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(1, 'table'), dur: 0.8, ease: ease.enter });
  const colA = tl.channel('colA', 0);
  tl.tween(colA, 1, { at: voice.on(1, 'aliases'), dur: 0.5, ease: ease.enter });
  const colS = tl.channel('colS', 0);
  tl.tween(colS, 1, { at: voice.on(1, 'sources'), dur: 0.5, ease: ease.enter });
  const colD = tl.channel('colD', 0);
  tl.tween(colD, 1, { at: voice.on(1, 'launch defaults'), dur: 0.5, ease: ease.enter });

  // L2: m2 drops in, the registry answers
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(2, 'alias'), dur: voice.after(2, 'in') - voice.on(2, 'alias'), ease: ease.linear });
  const answer = tl.channel('answer', 0);
  tl.tween(answer, 1, { at: voice.on(2, 'registry'), dur: 0.5, ease: ease.enter });
  const means = tl.channel('means', 0);
  tl.tween(means, 1, { at: voice.on(2, 'em'), dur: 0.6, ease: ease.enter });
  const src = tl.channel('src', 0);
  tl.tween(src, 1, { at: voice.on(2, 'download'), dur: 0.6, ease: ease.enter });
  const defs = tl.channel('defs', 0);
  tl.tween(defs, 1, { at: voice.on(2, 'how it likes'), dur: 0.7, ease: ease.move });

  // L3: the builder unrolls the column
  const regOut = tl.channel('regOut', 0);
  tl.tween(regOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(win, WC0, { at: voice.on(3, 'builder'), dur: 1.0, ease: ease.move });
  tl.tween(win, WC, { at: voice.at(4), dur: 1.1, ease: ease.move });
  tl.tween(cmdK, 30, { at: voice.on(3, 'builder'), dur: 1.0, ease: ease.move });
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: voice.on(3, 'builder') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(unroll, N, { at: voice.on(3, 'assembles') + 0.3, dur: voice.after(3, 'flag#2') - voice.on(3, 'assembles') - 0.3, ease: ease.linear });
  const sglang = tl.channel('sglang', 0);
  tl.tween(sglang, 1, { at: voice.on(3, 'S'), dur: 0.6, ease: ease.enter });

  // L4: what it filled in
  const fCpu = tl.channel('fCpu', 0);
  tl.tween(fCpu, 1, { at: voice.on(4, 'eighty'), dur: 0.6, ease: ease.enter });
  const fPool = tl.channel('fPool', 0);
  tl.tween(fPool, 1, { at: voice.on(4, 'memory domains'), dur: 0.6, ease: ease.enter });
  const fGpu = tl.channel('fGpu', 0);
  tl.tween(fGpu, 1, { at: voice.on(4, 'experts'), dur: 0.6, ease: ease.enter });
  const tags4Out = tl.channel('tags4Out', 0);
  tl.tween(tags4Out, 1, { at: voice.after(4, 'card') + 0.2, dur: 0.5, ease: ease.enter });

  // L5: by hand vs from the registry, then they merge
  tl.tween(win, WD, { at: voice.on(5, 'Type') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(win, WC, { at: voice.at(6), dur: 0.9, ease: ease.move });
  const two = tl.channel('two', 0);
  tl.tween(two, 1, { at: voice.on(5, 'Type') - 0.1, dur: 0.8, ease: ease.move });
  const hand = tl.channel('hand', 0);
  tl.tween(hand, N, { at: voice.on(5, 'Type') + 0.3, dur: voice.after(5, 'yourself') - voice.on(5, 'Type') + 0.3, ease: ease.linear });
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.on(5, 'nearly'), dur: 1.1, ease: ease.move });
  const plus3 = tl.channel('plus3', 0);
  tl.tween(plus3, 1, { at: voice.on(5, 'adds'), dur: 0.6, ease: ease.pop });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.at(6), dur: 0.8, ease: ease.move });

  // L6: the server comes up
  const server = tl.channel('server', 0);
  tl.tween(server, 1, { at: voice.on(6, 'server'), dur: 0.8, ease: ease.enter });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(6, 'weights'), dur: 1.2, ease: ease.move });
  const port = tl.channel('port', 0);
  tl.tween(port, 1, { at: voice.on(6, 'thirty'), dur: 0.6, ease: ease.pop });

  // L7: chat and doctor
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.at(7), dur: 0.9, ease: ease.move });
  const chat = tl.channel('chat', 0);
  tl.tween(chat, 1, { at: voice.on(7, 'interactive'), dur: 0.6, ease: ease.linear });
  const hello = tl.channel('hello', 0);
  tl.tween(hello, 1, { at: voice.on(7, 'first'), dur: 0.6, ease: ease.linear });
  const talk = tl.channel('talk', 0);
  tl.tween(talk, 1, { at: voice.on(7, 'first'), dur: 1.6, ease: ease.move });
  const doc = tl.channel('doc', 0);
  tl.tween(doc, 1, { at: voice.on(7, 'doctor'), dur: 0.6, ease: ease.linear });
  const ck1 = tl.channel('ck1', 0);
  tl.tween(ck1, 1, { at: voice.on(7, 'drivers'), dur: 0.4, ease: ease.pop });
  const ck2 = tl.channel('ck2', 0);
  tl.tween(ck2, 1, { at: voice.on(7, 'kernels'), dur: 0.4, ease: ease.pop });
  const ck3 = tl.channel('ck3', 0);
  tl.tween(ck3, 1, { at: voice.on(7, 'hardware'), dur: 0.4, ease: ease.pop });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(7, 'audits'), dur: 2.6, ease: ease.linear });

  // L8: back to the flag column; three flags kept for later
  const chatOut = tl.channel('chatOut', 0);
  tl.tween(chatOut, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  const serverOut = tl.channel('serverOut', 0);
  tl.tween(serverOut, 1, { at: voice.after(8, 'server') + 0.2, dur: 0.6, ease: ease.enter });
  const unfold = tl.channel('unfold', 0);
  tl.tween(unfold, 1, { at: voice.on(8, 'flag column'), dur: 1.0, ease: ease.move });
  const kE = tl.channel('kE', 0);
  tl.tween(kE, 1, { at: voice.on(8, 'expert counts'), dur: 0.5, ease: ease.enter });
  const kD = tl.channel('kD', 0);
  tl.tween(kD, 1, { at: voice.on(8, 'deferred'), dur: 0.7, ease: ease.enter });
  const kT = tl.channel('kT', 0);
  tl.tween(kT, 1, { at: voice.on(8, 'thread pools'), dur: 0.5, ease: ease.enter });
  const later = tl.channel('later', 0);
  tl.tween(later, 1, { at: voice.on(8, 'chapter'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, win, winIn, weekend, fold0, type0, cmdK, reg, rows, colA, colS, colD, swap, answer, means, src, defs, regOut,
    unroll, sglang, fCpu, fPool, fGpu, tags4Out, two, hand, merge, plus3, back, server, split, port, fold, chat, hello, talk,
    doc, ck1, ck2, ck3, scan, chatOut, serverOut, unfold, kE, kD, kT, later,
  };
}
const scene = buildScene();

const typed = (str: string, p: number) => str.slice(0, Math.round(str.length * clamp01(p)));

/** the hand-built stack that scrolls by in the first line: the weekend project */
const WEEKEND = [
  'python -m sglang.launch_server \\',
  '  --host 0.0.0.0 --port <port> \\',
  '  --model <model path> \\',
  '  --kt-cpuinfer <threads> \\',
  '  --kt-threadpool-count <pools> \\',
  '  --kt-num-gpu-experts <experts> \\',
  '  --kt-method <method> \\',
  '  --attention-backend <backend>',
];

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const W = g(S.win);
  const winIn = g(S.winIn);
  const cmdK = g(S.cmdK);
  const fold0 = g(S.fold0);
  const swap = g(S.swap);
  const regOut = g(S.regOut);
  const two = g(S.two);
  const merge = g(S.merge);
  const back = g(S.back);
  const fold = g(S.fold);
  const unfold = g(S.unfold);
  const chatOut = g(S.chatOut);
  const server = g(S.server) * (1 - g(S.serverOut));

  // ── the command line ──
  const cmdX = W.x + 40;
  const centered = clamp01((W.y - WB.y) / (WA.y - WB.y));
  const cmdY = lerp(W.y + BAR + 22 + cmdK * 0.75, W.y + BAR + (W.h - BAR) / 2 + cmdK * 0.35, centered);
  const nick = swap < 0.5 ? typed('deepseek-v3', 1 - swap * 2) : typed('m2', (swap - 0.5) * 2);
  const head = g(S.type0) > 0 ? typed('kt run ', g(S.type0) * 1.7) : '';
  const tail = g(S.type0) > 0.55 && swap === 0 ? typed('deepseek-v3', (g(S.type0) - 0.55) / 0.45) : swap > 0 ? nick : '';
  const caret = Math.floor(life * 2.2) % 2 === 0;
  const nickX = cmdX + cmdK * 4.15;

  // ── the flag column ──
  const unroll = g(S.unroll);
  const colShown = (1 - fold) + fold * unfold; // 1 when the column is open
  const leftK = lerp(24, 22, two * (1 - back));
  const lineH = lerp(30, 29, two * (1 - back));
  const colX = cmdX;
  const col0 = cmdY + 50;
  const valX = colX + 340 * (leftK / 25);
  const rowY = (i: number) => lerp(cmdY, col0 + i * lineH, colShown);
  const hideVals = two * (1 - back);
  const handX = lerp(colX + 560, colX, merge);

  const fills: Record<Exclude<Fill, null>, number> = { cpu: 0, card: 0, port: g(S.port) };
  const fCpu = g(S.fCpu);
  const fPool = g(S.fPool);
  const fGpu = g(S.fGpu);
  const tags4 = 1 - g(S.tags4Out);
  const kE = g(S.kE);
  const kD = g(S.kD);
  const kT = g(S.kT);
  const keepDim = Math.max(kE, kT) * 0.5;

  // The column is one block of text: one line per flag, the value beside it. Highlights sit behind it.
  const marks: ReactNode[] = [];
  const spans: ReactNode[] = [];
  const handSpans: ReactNode[] = [];
  const ticks: ReactNode[] = [];
  if (winIn * Math.min(1, unroll) > 0) {
    FLAGS.forEach((f, i) => {
      const a = clamp01(unroll - i) * (fold > 0 ? lerp(1, 0, smooth(fold, 0, 0.6)) + unfold : 1);
      if (a <= 0.01) return;
      const y = rowY(i);
      let filled = 0;
      if (f.fill === 'port') filled = fills.port;
      if (f.name === '--kt-cpuinfer') filled = fCpu;
      if (f.name === '--kt-threadpool-count') filled = fPool;
      if (f.name === '--kt-num-gpu-experts') filled = fGpu;
      const hot = f.fill === 'card' ? CARD_LIT : f.fill === 'port' ? RIGHT : CPU_LIT;
      const keep = (f.name === '--kt-num-gpu-experts' && kE > 0) || (f.name === '--kt-threadpool-count' && kT > 0);
      const keepColor = f.name === '--kt-num-gpu-experts' ? CARD_LIT : CPU_LIT;
      const op = a * (1 - (keep ? 0 : keepDim));
      const toolGlow = f.tool ? g(S.plus3) * (1 - g(S.back)) : 0;
      const nameColor = keep ? keepColor : toolGlow > 0 ? mix('#c9d6e6', '#fbbf24', toolGlow) : i === 0 ? '#e6edf6' : '#c9d6e6';
      const val = f.blank && filled < 0.5 ? f.blank : f.value;
      const valColor = f.blank ? (filled > 0 ? mix('#6b7a90', hot, filled) : '#6b7a90') : SOFT;
      if (filled > 0 && f.blank && hideVals < 0.5) {
        marks.push(<rect key={`m${i}`} x={valX - 10} y={y - leftK * 0.95} width={val.length * leftK * 0.55 + 20} height={leftK * 1.3} rx={6} fill={hot} opacity={0.18 * filled * op} />);
      }
      spans.push(
        <tspan key={`n${i}`} x={colX} y={y} fill={nameColor} fillOpacity={op} fontWeight={i === 0 ? 700 : 500}>
          {f.name}
        </tspan>,
      );
      if (val && hideVals < 0.98) {
        spans.push(
          <tspan key={`v${i}`} x={valX} y={y} fill={valColor} fillOpacity={op * (1 - hideVals)} fontWeight={filled > 0.5 ? 700 : 500}>
            {val}
          </tspan>,
        );
      }
      // the copy typed by hand, which slides over the original
      const h = clamp01(g(S.hand) - i);
      if (two > 0 && !f.tool && h > 0 && merge < 0.99) {
        handSpans.push(
          <tspan key={`h${i}`} x={handX} y={y} fillOpacity={h * (1 - smooth(merge, 0.75, 1))}>
            {typed(f.name, h * 1.5) || ' '}
          </tspan>,
        );
      }
      if (two > 0 && !f.tool && merge > 0.7 && back < 0.99) {
        ticks.push(
          <tspan key={`t${i}`} x={colX - 28} y={y}>
            ✓
          </tspan>,
        );
      }
    });
  }
  const lines = (
    <g>
      {marks}
      {spans.length > 0 && (
        <text fontFamily={mono} fontSize={leftK}>
          {spans}
        </text>
      )}
      {handSpans.length > 0 && (
        <text fontFamily={mono} fontSize={leftK} fill="#c9d6e6">
          {handSpans}
        </text>
      )}
      {ticks.length > 0 && (
        <text fontFamily={ui} fontSize={leftK} fill={RIGHT} fontWeight={800} opacity={smooth(merge, 0.7, 1) * (1 - back)}>
          {ticks}
        </text>
      )}
    </g>
  );

  // the deferred-experts flag, written in at the end
  const deferY = rowY(N);

  // ── server panel ──
  const SV = { x: 912, y: 200 };
  const split = g(S.split);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#141c2b" />
          <stop offset="100%" stopColor="#080c14" />
        </linearGradient>
      </defs>
      <StageLight uid={UID} x={W.x + W.w / 2} y={W.y + W.h / 2} rx={W.w * 0.85} ry={Math.max(260, W.h)} />

      {/* ── the terminal ── */}
      <g opacity={winIn}>
        <rect x={W.x + 10} y={W.y + 14} width={W.w} height={W.h} rx={16} fill="#000" opacity={0.45} />
        <rect x={W.x} y={W.y} width={W.w} height={W.h} rx={16} fill={`url(#${UID}-glass)`} />
        <rect x={W.x} y={W.y} width={W.w} height={BAR} rx={16} fill="#1c2638" />
        <rect x={W.x} y={W.y + BAR - 12} width={W.w} height={12} fill="#1c2638" />
        {['#fb7185', '#fbbf24', '#34d399'].map((c, i) => (
          <circle key={c} cx={W.x + 24 + i * 22} cy={W.y + BAR / 2} r={6.5} fill={c} opacity={0.85} />
        ))}
        <rect x={W.x} y={W.y} width={W.w} height={W.h} rx={16} fill="none" stroke="#5d7fa8" strokeOpacity={0.45 + 0.2 * Math.sin(life * 1.4)} strokeWidth={1.6} />
        <rect x={W.x + 16} y={W.y + 1} width={W.w - 32} height={1.5} fill="#cfe3ff" opacity={0.35} />
      </g>

      {/* the weekend project: a hand-built stack scrolling past */}
      {g(S.weekend) > 0 && fold0 < 1 && (
        <g opacity={(1 - fold0) * winIn}>
          <clipPath id={`${UID}-clipW`}>
            <rect x={W.x} y={W.y + BAR} width={W.w} height={W.h - BAR - 6} />
          </clipPath>
          <g clipPath={`url(#${UID}-clipW)`}>
            {WEEKEND.map((l, i) => {
              const t = g(S.weekend) * (WEEKEND.length + 1) - i;
              if (t <= 0) return null;
              const scrollUp = Math.max(0, g(S.weekend) * (WEEKEND.length + 1) - 9) * 30;
              const y = lerp(W.y + BAR + 40 + i * 30 - scrollUp, cmdY, fold0);
              return (
                <text key={i} x={cmdX} y={y} fontFamily={mono} fontSize={22} fill="#8ea3bf">
                  {typed(l, t * 1.4)}
                </text>
              );
            })}
          </g>
        </g>
      )}

      {/* the command */}
      <g opacity={winIn * (fold0 > 0.5 || g(S.type0) > 0 ? 1 : 0)}>
        <text x={cmdX} y={cmdY} fontFamily={mono} fontSize={cmdK} fontWeight={700} fill={RIGHT}>
          $
        </text>
        <text x={cmdX + cmdK * 1.0} y={cmdY} fontFamily={mono} fontSize={cmdK} fontWeight={700} fill={INK}>
          {head.trim()}
        </text>
        <text x={nickX} y={cmdY} fontFamily={mono} fontSize={cmdK} fontWeight={700} fill={INK}>
          {tail}
          {unroll < 0.5 && (
            <tspan fill="#cfe3ff" opacity={caret ? 0.9 : 0}>
              ▍
            </tspan>
          )}
        </text>
      </g>
      {/* m2 glows where it is typed */}
      {g(S.means) > 0 && regOut < 1 && (
        <rect x={nickX - 10} y={cmdY - cmdK * 0.88} width={cmdK * 1.15 + 20} height={cmdK * 1.18} rx={8} fill="none" stroke={CPU_LIT} strokeWidth={2.5} opacity={g(S.means) * (1 - regOut)} />
      )}

      {/* ── the registry ── */}
      {g(S.reg) > 0.01 && regOut < 1 && (
        <Registry
          reg={g(S.reg)}
          rows={g(S.rows)}
          colA={g(S.colA)}
          colS={g(S.colS)}
          colD={g(S.colD)}
          answer={g(S.answer)}
          means={g(S.means)}
          src={g(S.src)}
          defs={g(S.defs)}
          out={regOut}
          nickX={nickX}
          cmdY={cmdY}
          cmdK={cmdK}
        />
      )}

      {/* ── the flag column ── */}
      {lines}
      <Label x={W.x + W.w - 28} y={rowY(0) - 2} text="the SGLang runtime" size={24} color={SOFT} anchor="end" opacity={vis(g(S.sglang), two) * colShown} weight={600} />
      {/* the prompt waits under the column */}
      {unroll >= N && fold === 0 && two === 0 && kD === 0 && (
        <text x={colX} y={rowY(N)} fontFamily={mono} fontSize={24} fill="#cfe3ff" opacity={caret ? 0.85 : 0.15}>
          ▍
        </text>
      )}
      {/* deferred experts: written in when it is named */}
      {kD > 0 && (
        <g opacity={kD}>
          <text x={colX} y={deferY} fontFamily={mono} fontSize={24} fill="#fbbf24" fontWeight={700}>
            {typed(DEFER, kD * 1.4)}
            <tspan dx={18} fill={SOFT} fillOpacity={smooth(kD, 0.7, 1)}>
              0
            </tspan>
          </text>
        </g>
      )}

      {/* L4: what the tool filled in */}
      <g opacity={tags4}>
        <Label x={900} y={rowY(4) - 6} text="80% of logical threads" size={26} color={CPU_LIT} anchor="start" opacity={fCpu} />
        <Label x={900} y={rowY(4) + 22} text="an example machine: 64 × 0.8" size={20} color={SOFT} anchor="start" opacity={fCpu} weight={500} />
        <Label x={900} y={rowY(6) + 6} text="experts on card: 1 by default" size={26} color={CARD_LIT} anchor="start" opacity={fGpu} />
      </g>

      {/* L5: two roads */}
      <Label x={nickX + cmdK * 2.2} y={cmdY - 2} text="from the registry" size={24} color={SOFT} anchor="start" opacity={vis(two, merge)} />
      <Label x={colX + 560} y={cmdY - 2} text="by hand" size={28} color={INK} anchor="start" opacity={vis(two, merge)} />
      <Label x={colX + 560} y={rowY(N - 3) + 8} text="the tool's own flags" size={30} color="#fbbf24" anchor="start" opacity={vis(g(S.plus3), back)} weight={700} />

      {/* ── the server ── */}
      {server > 0.01 && (
        <g opacity={server}>
          <Glow uid={UID} kind="gRight" x={SV.x + 150} y={SV.y + 90} r={230} opacity={0.35} />
          <Label x={SV.x + 150} y={SV.y - 30} text="server up" size={32} color={RIGHT} weight={800} />
          <CardVault uid={UID} x={SV.x} y={SV.y + 40} w={38} h={lerp(160, 120, split)} fill={split} glow={0.3} />
          <g opacity={split}>
            <rect x={SV.x + 62} y={SV.y + 40} width={lerp(38, 240, split)} height={120} rx={8} fill={`url(#${UID}-cpuBody)`} />
            {Array.from({ length: 6 }, (_, r) =>
              Array.from({ length: 16 }, (_, c) => (
                <rect key={`${r}-${c}`} x={SV.x + 72 + c * 14 * split} y={SV.y + 50 + r * 18} width={Math.max(1, 9 * split)} height={12} rx={2} fill="#2a1a06" opacity={0.45 + 0.3 * Math.sin(life * 2 + r * 1.3 + c * 0.7)} />
              )),
            )}
            <Label x={SV.x + 19} y={SV.y + 196} text="card" size={22} color={CARD_LIT} />
            <Label x={SV.x + 182} y={SV.y + 196} text="memory" size={22} color={CPU_LIT} />
          </g>
          <g opacity={g(S.port)}>
            <rect x={SV.x + 30} y={SV.y + 222} width={240} height={56} rx={28} fill="#0d2a20" stroke={RIGHT} strokeWidth={2.5} />
            <Label x={SV.x + 150} y={SV.y + 260} text="port 30000" size={30} color={RIGHT} weight={800} halo={false} />
          </g>
          {/* the doctor scans the box */}
          {g(S.scan) > 0 && g(S.scan) < 1 && <rect x={SV.x - 10} y={SV.y + 30 + g(S.scan) * 150} width={330} height={3} fill={RIGHT} opacity={0.8} />}
        </g>
      )}

      {/* L7: chat and doctor */}
      {g(S.chat) > 0 && chatOut < 1 && (
        <g opacity={1 - chatOut}>
          <text x={cmdX} y={cmdY + 70} fontFamily={mono} fontSize={30} fontWeight={700}>
            <tspan fill={RIGHT}>$ </tspan>
            <tspan fill={INK}>{typed('kt chat', g(S.chat))}</tspan>
          </text>
          <text x={cmdX + 30} y={cmdY + 112} fontFamily={mono} fontSize={26} fill={CARD_LIT} opacity={g(S.hello) > 0 ? 1 : 0}>
            {'> ' + typed('hello', g(S.hello))}
          </text>
          <Label x={cmdX + 200} y={cmdY + 112} text="an example" size={20} color={SOFT} anchor="start" opacity={smooth(g(S.hello), 0.6, 1)} weight={500} />
          <TokenDot uid={UID} x={lerp(cmdX + 170, SV.x + 150, Math.sin(Math.PI * g(S.talk)))} y={lerp(cmdY + 104, SV.y + 100, Math.sin(Math.PI * g(S.talk)))} r={7} opacity={g(S.talk) > 0 && g(S.talk) < 1 ? 1 : 0} />
          <text x={cmdX} y={cmdY + 180} fontFamily={mono} fontSize={30} fontWeight={700} opacity={g(S.doc) > 0 ? 1 : 0}>
            <tspan fill={RIGHT}>$ </tspan>
            <tspan fill={INK}>{typed('kt doctor', g(S.doc))}</tspan>
          </text>
          {[
            { t: 'CUDA', k: g(S.ck1) },
            { t: 'kt-kernel', k: g(S.ck2) },
            { t: 'CPU instruction sets', k: g(S.ck3) },
          ].map((c, i) => (
            <g key={c.t} opacity={c.k}>
              <text x={cmdX + 30} y={cmdY + 228 + i * 42} fontFamily={ui} fontSize={28} fontWeight={800} fill={RIGHT}>
                ✓
              </text>
              <text x={cmdX + 66} y={cmdY + 228 + i * 42} fontFamily={mono} fontSize={26} fill={INK}>
                {c.t}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* L8: three flags kept for later */}
      <Label x={900} y={rowY(6) + 8} text="expert counts" size={28} color={CARD_LIT} anchor="start" opacity={kE} />
      <Label x={900} y={rowY(5) + 8} text="thread pools" size={28} color={CPU_LIT} anchor="start" opacity={kT} />
      <Label x={900} y={deferY + 8} text="deferred experts" size={28} color="#fbbf24" anchor="start" opacity={kD} />
      <Label x={900} y={rowY(1) + 8} text="each: a later chapter" size={26} color={SOFT} anchor="start" opacity={g(S.later)} weight={600} />
    </g>
  );
}

function Registry({
  reg,
  rows,
  colA,
  colS,
  colD,
  answer,
  means,
  src,
  defs,
  out,
  nickX,
  cmdY,
  cmdK,
}: {
  reg: number;
  rows: number;
  colA: number;
  colS: number;
  colD: number;
  answer: number;
  means: number;
  src: number;
  defs: number;
  out: number;
  nickX: number;
  cmdY: number;
  cmdK: number;
}) {
  const X = [100, 360, 610, 960];
  const top = 250;
  const r1 = 370;
  const r2 = 450;
  const sy = 1 - out;
  const T = (y: number) => lerp(cmdY, y, sy);
  const hi = answer;
  return (
    <g opacity={reg * (1 - out)}>
      <Label x={X[0]} y={T(top)} text="model registry" size={34} anchor="start" weight={800} />
      <line x1={X[0]} x2={1190} y1={T(top + 70)} y2={T(top + 70)} stroke="#5d7fa8" strokeOpacity={0.5} strokeWidth={1.5} />
      <Label x={X[1]} y={T(top + 52)} text="aliases" size={24} color={SOFT} anchor="start" opacity={colA} />
      <Label x={X[2]} y={T(top + 52)} text="source" size={24} color={SOFT} anchor="start" opacity={colS} />
      <Label x={X[3]} y={T(top + 52)} text="launch defaults" size={24} color={SOFT} anchor="start" opacity={colD} />
      {/* the row that answers */}
      <rect x={X[0] - 20} y={T(r2 - 40)} width={1110} height={58 * sy} rx={10} fill={CPU} opacity={0.12 * hi} />
      <rect x={X[0] - 20} y={T(r2 - 40)} width={1110} height={58 * sy} rx={10} fill="none" stroke={CPU_LIT} strokeOpacity={0.6 * hi} strokeWidth={1.5} />
      <g opacity={rows}>
        <Label x={X[0]} y={T(r1)} text="DeepSeek-V3" size={28} anchor="start" />
        <Label x={X[0]} y={T(r2)} text="MiniMax-M2" size={28} anchor="start" color={hi > 0.5 ? CPU_LIT : INK} />
      </g>
      <g opacity={colA}>
        <text x={X[1]} y={T(r1)} fontFamily={mono} fontSize={22} fill={SOFT}>
          deepseek-v3, dsv3
        </text>
        <text x={X[1]} y={T(r2)} fontFamily={mono} fontSize={22} fill={SOFT}>
          minimax-m2,{' '}
          <tspan fill={means > 0 ? mix('#a9b8cc', '#ffd28a', means) : SOFT} fontWeight={means > 0.5 ? 800 : 500}>
            m2
          </tspan>
        </text>
      </g>
      <g opacity={colS}>
        <text x={X[2]} y={T(r1)} fontFamily={mono} fontSize={20} fill={SOFT}>
          deepseek-ai/DeepSeek-V3-0324
        </text>
        <text x={X[2] + 16 * src} y={T(r2)} fontFamily={mono} fontSize={20 + 3 * src} fill={src > 0 ? mix('#a9b8cc', '#ffd28a', src) : SOFT} fontWeight={src > 0.5 ? 700 : 500}>
          MiniMaxAI/MiniMax-M2
        </text>
      </g>
      <g opacity={colD}>
        <text x={X[3]} y={T(r1)} fontFamily={mono} fontSize={22} fill={SOFT}>
          AMXINT4 …
        </text>
        <text x={X[3]} y={T(r2)} fontFamily={mono} fontSize={22} fill={defs > 0 ? mix('#a9b8cc', '#ffd28a', defs) : SOFT}>
          FP8 …
        </text>
      </g>
      {/* the launch defaults slide out as a bundle */}
      {defs > 0.01 && (
        <g opacity={defs}>
          <rect x={836} y={T(r2 + 30 + 10 * (1 - defs))} width={364} height={86 * sy} rx={10} fill="#1a1208" stroke={CPU} strokeWidth={1.5} />
          <text x={850} y={T(r2 + 64 + 10 * (1 - defs))} fontFamily={mono} fontSize={20} fill={CPU_LIT}>
            kt-method FP8
          </text>
          <text x={850} y={T(r2 + 98 + 10 * (1 - defs))} fontFamily={mono} fontSize={20} fill={CPU_LIT}>
            attention-backend flashinfer
          </text>
        </g>
      )}
      {/* m2 → its row */}
      {means > 0.01 && (
        <path
          d={`M ${nickX + cmdK * 0.65} ${cmdY + 16} C ${nickX + 40} ${cmdY + 120}, ${X[1] + 200} ${r2 - 130}, ${X[1] + 175} ${T(r2 - 28)}`}
          fill="none"
          stroke={CPU_LIT}
          strokeWidth={2.5}
          strokeDasharray="6 7"
          opacity={means * 0.9}
        />
      )}
      <Label x={X[2] + 60} y={T(top - 4)} text="m2 = minimax-m2" size={28} color={CPU_LIT} anchor="start" opacity={means} weight={700} />
    </g>
  );
}

export const vizScene = () => scene;
