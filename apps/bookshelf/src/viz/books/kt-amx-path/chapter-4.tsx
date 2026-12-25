// The AMX Path, chapter 4: the bill comes back as a printed receipt; each reported number prints big, files onto the tape, and is stamped.
import { interpolateRgb } from 'd3';
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  AMBER_LIT,
  CoreChip,
  DIM,
  GREEN,
  GREEN_LIT,
  INK,
  Label,
  MONO,
  PyramidIcon,
  Stamp,
  StripsIcon,
  Tile,
  UI,
  clamp,
  lerp,
  seg,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// The receipt: cream paper out of a printer slot on the left.
// ---------------------------------------------------------------------------
const RX = 110;
const RW = 500;
const SLOT_Y = 78;
const PAPER = '#ece6d8';
const PAPER_INK = '#221f1a';
const PAPER_MUTED = '#6d665a';
const PAPER_GREEN = '#2b6e2b';
const ROW_L = RX + 26;
const ROW_R = RX + RW - 26;

// line items: what the big display shows, and the row it files into
interface Item {
  value: string;
  big: string;
  row: string;
  rowY: number;
  bigX: number;
  bigY: number;
  bigSize: number;
  green: boolean;
}
const ITEMS: Item[] = [
  { value: '21 TFLOPS', big: 'BF16', row: 'BF16 kernel', rowY: 276, bigX: 690, bigY: 236, bigSize: 104, green: true },
  { value: '35 TOPS', big: 'Int8', row: 'Int8 kernel', rowY: 322, bigX: 690, bigY: 420, bigSize: 104, green: true },
  { value: '≈4×', big: '', row: 'vs PyTorch’s kernel', rowY: 368, bigX: 972, bigY: 140, bigSize: 72, green: true },
  { value: '347 tok/s', big: 'Qwen3, with AMX', row: 'Qwen3 prefill, AMX', rowY: 426, bigX: 690, bigY: 236, bigSize: 96, green: true },
  { value: '91 tok/s', big: 'DeepSeek-V3 prefill, before AMX', row: 'DeepSeek-V3 prefill, pre-AMX', rowY: 484, bigX: 690, bigY: 444, bigSize: 80, green: false },
  { value: '418 tok/s', big: 'DeepSeek-V3, end to end', row: 'DeepSeek-V3, CPU + GPU', rowY: 540, bigX: 690, bigY: 376, bigSize: 110, green: true },
];
const PAPER_END = [228, 340, 386, 444, 502, 562];
const TOK_SCALE = 1.1; // px per token/s, the same for both prefill bars

const inkGreen = interpolateRgb(GREEN_LIT, PAPER_GREEN);
const inkGrey = interpolateRgb('#c9d3e0', PAPER_INK);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const icon = tl.channel('icon', 0);
  const nums = tl.channel('nums', 0);
  const rshift = tl.channel('rshift', 280);
  const paper = tl.channel('paper', SLOT_Y + 2);
  const header = tl.channel('header', 0);
  const toHead = tl.channel('toHead', 0);
  const raw = tl.channel('raw', 0);
  const show = ITEMS.map((_, i) => tl.channel(`show${i}`, 0));
  const file = ITEMS.map((_, i) => tl.channel(`file${i}`, 0));
  const units = tl.channel('units', 0);
  const xeon = tl.channel('xeon', 0);
  const bars = tl.channel('bars', 0);
  const pyt = tl.channel('pyt', 0);
  const same = tl.channel('same', 0);
  const soft = tl.channel('soft', 0);
  const qbar = tl.channel('qbar', 0);
  const gap = tl.channel('gap', 0);
  const dbar = tl.channel('dbar', 0);
  const cpu = tl.channel('cpu', 0);
  const gpu = tl.channel('gpu', 0);
  const quote = tl.channel('quote', 0);
  const authors = tl.channel('authors', 0);
  const stamps = tl.channel('stamps', 0);
  const bigStamp = tl.channel('bigStamp', 0);
  const bench = tl.channel('bench', 0);
  const hw = tl.channel('hw', 0);
  const sliders = tl.channel('sliders', 0);
  const retract = tl.channel('retract', 0);
  const fold = tl.channel('fold', 0);
  const earn = tl.channel('earn', 0);
  const shrink = tl.channel('shrink', 0);
  const arrow = tl.channel('arrow', 0);
  const flip = tl.channel('flip', 0);
  const ticket = tl.channel('ticket', 0);
  const req1 = tl.channel('req1', 0);
  const req2 = tl.channel('req2', 0);
  const nextT = tl.channel('nextT', 0);
  const title = tl.channel('title', 1);
  const paperNote = tl.channel('paperNote', 0);
  const split = tl.channel('split', 0);
  const req3 = tl.channel('req3', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const fileItem = (i: number, at: number) => {
    tl.tween(file[i], 1, { at, dur: 1.1, ease: ease.move });
    tl.tween(paper, PAPER_END[i], { at, dur: 1.0, ease: ease.move });
  };

  // 0 · three chapters of care; the bill rolls out
  tl.tween(nums, 1, { at: voice.on(0, 'Three'), dur: 0.8, ease: ease.enter });
  tl.tween(icon, 1, { at: voice.on(0, 'precision'), dur: 0.6, ease: ease.pop });
  tl.tween(nums, 0, { at: voice.on(0, 'now') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(icon, 2, { at: voice.on(0, 'tile'), dur: 0.6, ease: ease.pop });
  tl.tween(icon, 3, { at: voice.on(0, 'fed'), dur: 0.6, ease: ease.pop });
  tl.tween(paper, PAPER_END[0], { at: voice.on(0, 'now'), dur: 1.6, ease: ease.move });
  tl.tween(rshift, 0, { at: voice.on(1, 'raw') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(toHead, 1, { at: voice.on(0, 'bill') + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(header, 1, { at: voice.on(0, 'project'), dur: 0.6, ease: ease.enter });

  // 1 · the raw kernel: 21 TFLOPS BF16, 35 TOPS Int8
  tl.tween(raw, 1, { at: voice.on(1, 'raw'), dur: 0.5, ease: ease.enter });
  tl.tween(show[0], 1, { at: voice.on(1, 'twenty'), dur: 0.6, ease: ease.enter });
  tl.tween(units, 1, { at: voice.on(1, 'thirty') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(show[1], 1, { at: voice.on(1, 'thirty'), dur: 0.6, ease: ease.enter });
  tl.tween(xeon, 1, { at: voice.on(1, 'one server'), dur: 0.5, ease: ease.enter });
  tl.tween(paperNote, 1, { at: voice.after(1, 'eight') + 0.1, dur: 0.5, ease: ease.enter });
  const f1 = voice.end(1) + 0.25;
  tl.tween(raw, 0, { at: f1, dur: 0.4, ease: ease.enter });
  tl.tween(units, 0, { at: f1, dur: 0.4, ease: ease.enter });
  tl.tween(xeon, 0, { at: f1, dur: 0.4, ease: ease.enter });
  tl.tween(paperNote, 0, { at: f1, dur: 0.4, ease: ease.enter });
  fileItem(0, f1);
  fileItem(1, f1 + 0.25);

  // 2 · about 4× PyTorch's general AMX kernel, on the same tiles
  tl.tween(bars, 1, { at: voice.on(2, 'four'), dur: 0.9, ease: ease.move });
  tl.tween(show[2], 1, { at: voice.on(2, 'four') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(pyt, 1, { at: voice.on(2, 'general'), dur: 0.5, ease: ease.enter });
  tl.tween(same, 1, { at: voice.on(2, 'very'), dur: 0.7, ease: ease.move });
  tl.tween(soft, 1, { at: voice.on(2, 'software'), dur: 0.5, ease: ease.enter });
  const f2 = voice.end(2) + 0.2;
  tl.tween(bars, 0, { at: f2, dur: 0.5, ease: ease.enter });
  tl.tween(pyt, 0, { at: f2, dur: 0.4, ease: ease.enter });
  tl.tween(same, 0, { at: f2, dur: 0.4, ease: ease.enter });
  tl.tween(soft, 0, { at: f2, dur: 0.4, ease: ease.enter });
  fileItem(2, f2);

  // 3 · Qwen3 347, a different model, DeepSeek-V3 before AMX 91
  tl.tween(show[3], 1, { at: voice.on(3, 'Qwen'), dur: 0.6, ease: ease.enter });
  tl.tween(qbar, 1, { at: voice.on(3, 'three'), dur: 1.0, ease: ease.move });
  tl.tween(gap, 1, { at: voice.on(3, 'different') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(show[4], 1, { at: voice.on(3, 'Deepseek'), dur: 0.6, ease: ease.enter });
  tl.tween(dbar, 1, { at: voice.on(3, 'crawled'), dur: 1.4, ease: ease.linear });
  const f3 = voice.end(3) + 0.25;
  tl.tween(qbar, 0, { at: f3, dur: 0.5, ease: ease.enter });
  tl.tween(dbar, 0, { at: f3, dur: 0.5, ease: ease.enter });
  tl.tween(gap, 0, { at: f3, dur: 0.4, ease: ease.enter });
  fileItem(3, f3);
  fileItem(4, f3 + 0.25);

  // 4 · one CPU + one GPU: 418 tokens/s end to end; the receipt drops its heading to make room
  tl.tween(title, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(cpu, 1, { at: voice.on(4, 'one server'), dur: 0.6, ease: ease.pop });
  tl.tween(gpu, 1, { at: voice.on(4, 'one consumer'), dur: 0.6, ease: ease.pop });
  tl.tween(show[5], 1, { at: voice.on(4, 'four'), dur: 0.6, ease: ease.enter });
  tl.tween(authors, 1, { at: voice.on(4, 'authors'), dur: 0.5, ease: ease.enter });
  tl.tween(quote, 1, { at: voice.on(4, 'close'), dur: 0.6, ease: ease.enter });
  const f4 = voice.end(4) + 0.25;
  tl.tween(cpu, 0, { at: f4, dur: 0.4, ease: ease.enter });
  tl.tween(gpu, 0, { at: f4, dur: 0.4, ease: ease.enter });
  tl.tween(quote, 0, { at: f4, dur: 0.4, ease: ease.enter });
  tl.tween(authors, 0, { at: f4, dur: 0.4, ease: ease.enter });
  fileItem(5, f4);

  // 5 · REPORTED on every line; the project's benchmarks and hardware; yours will move
  tl.tween(stamps, 6, { at: voice.on(5, 'stamp'), dur: voice.after(5, 'bar') - voice.on(5, 'stamp') + 0.6, ease: ease.linear });
  tl.tween(bigStamp, 1, { at: voice.on(5, 'reported') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(bench, 1, { at: voice.on(5, 'project') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hw, 1, { at: voice.on(5, 'project#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sliders, 1, { at: voice.on(5, 'Your'), dur: 0.5, ease: ease.enter });
  tl.tween(sliders, 2, { at: voice.on(5, 'prompt'), dur: 0.5, ease: ease.enter });
  tl.tween(sliders, 3, { at: voice.on(5, 'memory'), dur: 0.5, ease: ease.enter });

  // 6 · the receipt folds into three icons; the processor earns its half
  const t6 = voice.at(6);
  tl.tween(bigStamp, 0, { at: t6, dur: 0.5, ease: ease.enter });
  tl.tween(bench, 0, { at: t6, dur: 0.5, ease: ease.enter });
  tl.tween(hw, 0, { at: t6, dur: 0.5, ease: ease.enter });
  tl.tween(sliders, 0, { at: t6, dur: 0.5, ease: ease.enter });
  tl.tween(retract, 1, { at: t6 + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(fold, 1, { at: voice.on(6, 'pick'), dur: 0.9, ease: ease.move });
  tl.tween(fold, 2, { at: voice.on(6, 'tiles'), dur: 0.9, ease: ease.move });
  tl.tween(fold, 3, { at: voice.on(6, 'keep'), dur: 0.9, ease: ease.move });
  tl.tween(earn, 1, { at: voice.on(6, 'processor') - 0.15, dur: 0.8, ease: ease.draw });
  tl.tween(split, 1, { at: voice.on(6, 'heterogeneous') - 0.1, dur: 0.5, ease: ease.enter });

  // 7 · the arrow flips; the next book's shopping list prints on a torn ticket
  const t7 = voice.at(7);
  tl.tween(earn, 0, { at: t7 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(split, 0, { at: t7 - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(shrink, 1, { at: t7, dur: 1.0, ease: ease.move });
  tl.tween(arrow, 1, { at: t7 + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(7, 'flips'), dur: 0.9, ease: ease.move });
  tl.tween(ticket, 1, { at: voice.on(7, 'two') - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(req1, 1, { at: voice.on(7, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(req2, 1, { at: voice.on(7, 'high-memory'), dur: 0.5, ease: ease.enter });
  tl.tween(req3, 1, { at: voice.on(7, 'high-memory') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(nextT, 1, { at: voice.on(7, 'That'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, icon, nums, rshift, paper, header, toHead, raw, show, file, units, xeon, bars, pyt, same, soft, qbar, gap, dbar,
    cpu, gpu, quote, authors, stamps, bigStamp, bench, hw, sliders, retract, fold, earn, shrink, arrow, flip, ticket, req1, req2, nextT, title, paperNote, split, req3,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
function Txt({
  x,
  y,
  size,
  color,
  children,
  anchor = 'start',
  weight = 600,
  opacity = 1,
  halo = 0,
  font = UI,
  italic = false,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
  children: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  opacity?: number;
  halo?: number;
  font?: string;
  italic?: boolean;
}) {
  if (opacity <= 0.01) return null;
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fill={color}
      textAnchor={anchor}
      fontWeight={weight}
      fontFamily={font}
      fontStyle={italic ? 'italic' : undefined}
      opacity={opacity}
      style={halo > 0.01 ? { paintOrder: 'stroke', stroke: colors.BG, strokeWidth: size * 0.14 * halo, strokeLinejoin: 'round' } : undefined}
    >
      {children}
    </text>
  );
}

/** icon positions: big on the right at the start, small in the receipt header, big in a row at the end, small on top */
interface Pose {
  x: number;
  y: number;
  s: number;
}
const ICON_INTRO: Pose[] = [
  { x: 420, y: 270, s: 1 },
  { x: 680, y: 270, s: 1 },
  { x: 940, y: 270, s: 1 },
];
const ICON_HEAD: Pose[] = [
  { x: RX + 120, y: 168, s: 0.42 },
  { x: RX + 250, y: 168, s: 0.42 },
  { x: RX + 380, y: 168, s: 0.42 },
];
const ICON_ROW: Pose[] = [
  { x: 330, y: 250, s: 1.45 },
  { x: 640, y: 250, s: 1.45 },
  { x: 950, y: 250, s: 1.45 },
];
const ICON_TOP: Pose[] = [
  { x: 470, y: 118, s: 0.55 },
  { x: 640, y: 118, s: 0.55 },
  { x: 810, y: 118, s: 0.55 },
];
const lerpPose = (a: Pose, b: Pose, u: number): Pose => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });

/** one of the three icons, centred on (0, 0), about 150 px across at scale 1 */
function BookIcon({ i, id }: { i: number; id: string }) {
  if (i === 0) return <StripsIcon x={-75} y={-66} w={150} amx={1} />;
  if (i === 1) return <Tile x={-62} y={-62} w={124} h={124} fill={16} seed={4} />;
  return <PyramidIcon cx={0} base={70} scale={0.26} id={id} />;
}
const ICON_NAMES = ['precision', 'tiles', 'cache'];

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const paperY = s.get(scene.paper);
  const retract = smooth(s.get(scene.retract));
  const stampsP = s.get(scene.stamps);
  const iconP = s.get(scene.icon);
  const toHead = smooth(s.get(scene.toHead));
  const dx = s.get(scene.rshift);
  // while it is alone in the middle, the receipt is drawn larger
  const rs = 1 + 0.45 * (dx / 280);
  const RCX = RX + RW / 2;
  const fold = s.get(scene.fold);
  const shrink = smooth(s.get(scene.shrink));

  // the tape shakes as each stamp lands
  let shake = 0;
  for (let i = 0; i < 6; i++) {
    const d = stampsP - i;
    if (d > 0 && d < 0.6) shake += Math.exp(-d * 9) * Math.sin(d * 50) * 5;
  }
  const bottom = lerp(paperY, SLOT_Y + 2, retract);
  const paperOn = bottom > SLOT_Y + 4;
  // a slow sway of the tape, the chapter's steady life
  const sway = Math.sin(life * 0.6) * 1.2;

  const tear = (() => {
    let d = `M${RX} ${SLOT_Y}H${RX + RW}V${bottom}`;
    const n = 20;
    for (let i = 1; i <= n; i++) d += `L${RX + RW - (RW * i) / n} ${bottom + (i % 2 ? 8 : 0)}`;
    return d + 'Z';
  })();

  return (
    <g>
      <defs>
        <linearGradient id="kt-amx-path-4-paper" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9d2c2" />
          <stop offset="0.12" stopColor={PAPER} />
          <stop offset="0.88" stopColor={PAPER} />
          <stop offset="1" stopColor="#cfc7b6" />
        </linearGradient>
        <linearGradient id="kt-amx-path-4-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN_LIT} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
        <radialGradient id="kt-amx-path-4-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={GREEN_LIT} stopOpacity={0.14} />
          <stop offset="1" stopColor={GREEN_LIT} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* ---------------- the receipt ---------------- */}
      <g transform={`translate(${shake + dx} 0) rotate(${sway * 0.3} ${RCX} ${SLOT_Y}) translate(${RCX} ${SLOT_Y}) scale(${rs}) translate(${-RCX} ${-SLOT_Y})`}>
        {paperOn && (
          <g>
            <path d={tear} fill="#000000" opacity={0.35} transform="translate(6 8)" />
            <path d={tear} fill="url(#kt-amx-path-4-paper)" />
            <g opacity={1 - retract}>
              <Txt x={RX + RW / 2} y={118} size={30} color={PAPER_INK} anchor="middle" weight={800} font={MONO} opacity={clamp((bottom - 120) / 20) * s.get(scene.title)}>
                THE BILL
              </Txt>
              <Txt x={RX + RW / 2} y={230} size={21} color={PAPER_MUTED} anchor="middle" weight={600} opacity={s.get(scene.header) * clamp((bottom - 230) / 10) * s.get(scene.title)}>
                the project’s own published numbers
              </Txt>
              {bottom > 252 && <line x1={ROW_L} x2={ROW_R} y1={246} y2={246} stroke={PAPER_MUTED} strokeWidth={1.5} strokeDasharray="5 5" />}
              {bottom > 400 && <line x1={ROW_L} x2={ROW_R} y1={390} y2={390} stroke={PAPER_MUTED} strokeWidth={1.5} strokeDasharray="5 5" />}
              <Txt x={RX + RW / 2} y={458} size={20} color={PAPER_MUTED} anchor="middle" italic opacity={clamp((bottom - 470) / 10)}>
                different models
              </Txt>
              {bottom > 516 && <line x1={ROW_L} x2={ROW_R} y1={508} y2={508} stroke={PAPER_MUTED} strokeWidth={1.5} strokeDasharray="5 5" />}
              {/* filed rows */}
              {ITEMS.map((it, i) => {
                const f = s.get(scene.file[i]);
                if (f < 0.6) return null;
                return (
                  <Txt key={i} x={ROW_L} y={it.rowY} size={22} color={PAPER_INK} opacity={seg(f, 0.6, 1) * clamp(1 - retract * 2.5)}>
                    {it.row}
                  </Txt>
                );
              })}
              {/* the stamps */}
              {ITEMS.map((it, i) => {
                const p = clamp(stampsP - i);
                if (p <= 0.01) return null;
                const sc = lerp(1.8, 1, smooth(clamp(p * 3)));
                return (
                  <g key={i} opacity={clamp(p * 3)} transform={`translate(${RX + RW + 2} ${it.rowY - 8}) scale(${sc})`}>
                    <circle r={17} fill="#5d5285" fillOpacity={0.18} stroke="#5d5285" strokeWidth={3} />
                    <circle r={11} fill="none" stroke="#5d5285" strokeWidth={1.5} strokeDasharray="3 2" />
                  </g>
                );
              })}
            </g>
          </g>
        )}
        {/* the printer */}
        <g opacity={1 - shrink}>
        <rect x={RX - 26} y={SLOT_Y - 30} width={RW + 52} height={34} rx={10} fill="#2a3240" stroke="#5c6b80" strokeWidth={2} />
        <rect x={RX - 6} y={SLOT_Y - 4} width={RW + 12} height={6} rx={3} fill="#0b0f15" />
        <circle cx={RX + RW + 6} cy={SLOT_Y - 13} r={4} fill={GREEN_LIT} opacity={0.5 + 0.5 * Math.sin(life * 3)} />
        </g>
      </g>

      {/* ---------------- three chapters: numerals that become their icons ---------------- */}
      {[0, 1, 2].map((i) => {
        const n = clamp(s.get(scene.nums) * 3 - i);
        const gone = smooth(clamp(iconP - i));
        if (n <= 0.01 || gone >= 0.99) return null;
        return (
          <Label key={i} x={ICON_INTRO[i].x} y={ICON_INTRO[i].y + 40} size={120} anchor="middle" weight={800} color="#3b4658" opacity={n * (1 - gone)}>
            {String(i + 1)}
          </Label>
        );
      })}
      <Label x={680} y={150} size={30} anchor="middle" color={DIM} opacity={s.get(scene.nums) * (1 - toHead)}>
        three chapters
      </Label>

      {/* ---------------- the three icons ---------------- */}
      {[0, 1, 2].map((i) => {
        const appear = smooth(clamp(iconP - i));
        if (appear <= 0.01) return null;
        const head = { x: RCX + (ICON_HEAD[i].x - RCX) * rs + dx, y: SLOT_Y + (ICON_HEAD[i].y - SLOT_Y) * rs, s: ICON_HEAD[i].s * rs };
        let pose = lerpPose(ICON_INTRO[i], head, toHead);
        const fp = smooth(clamp(fold - i));
        if (retract > 0) {
          // on the header, riding up with the paper until it flies out
          pose = lerpPose(ICON_HEAD[i], ICON_ROW[i], fp);
          pose.y -= (1 - fp) * retract * 60;
        }
        if (shrink > 0) pose = lerpPose(ICON_ROW[i], ICON_TOP[i], shrink);
        const hide = 1;
        const sc = pose.s * (0.4 + 0.6 * appear);
        return (
          <g key={i} opacity={appear * hide}>
            <g transform={`translate(${pose.x} ${pose.y}) scale(${sc})`}>
              <BookIcon i={i} id={`kt-amx-path-4-i${i}`} />
            </g>
            <Label x={pose.x} y={pose.y + 150} size={32} anchor="middle" weight={700} opacity={fp * (1 - shrink)}>
              {ICON_NAMES[i]}
            </Label>
            <Label x={pose.x} y={pose.y + 112 * pose.s} size={26} anchor="middle" opacity={(1 - toHead) * (retract > 0 ? 0 : 1)}>
              {['a precision menu', 'tile silicon', 'a fed cache'][i]}
            </Label>
          </g>
        );
      })}

      {/* ---------------- the big display, and each item filing onto the tape ---------------- */}
      <Label x={690} y={96} size={30} weight={700} color={DIM} opacity={s.get(scene.raw)}>
        the raw kernel
      </Label>
      {s.get(scene.units) > 0.01 && (
        <g opacity={s.get(scene.units)}>
          <line x1={690} x2={1200} y1={296} y2={296} stroke={DIM} strokeWidth={1.5} strokeDasharray="6 6" />
          <Label x={1200} y={286} size={24} anchor="end" color={DIM}>
            different units, not a race
          </Label>
        </g>
      )}
      <Label x={690} y={496} size={28} opacity={s.get(scene.xeon)}>
        both on one Xeon 4 CPU
      </Label>
      <Label x={692} y={456} size={24} color={DIM} opacity={s.get(scene.paperNote)}>
        about ¼ of chapter 2’s 128 on paper
      </Label>

      {/* the ratio: PyTorch's general AMX kernel vs the project's, same tiles */}
      {s.get(scene.bars) > 0.01 && (() => {
        const b = smooth(s.get(scene.bars));
        const base = 450;
        const unit = 72;
        return (
          <g>
            <rect x={720} y={base - unit * Math.min(1, b * 4)} width={120} height={unit * Math.min(1, b * 4)} rx={6} fill="#8da2be" />
            <rect x={980} y={base - unit * 4 * b} width={120} height={unit * 4 * b} rx={6} fill="url(#kt-amx-path-4-bar)" />
            <Label x={780} y={base - unit - 14} size={30} anchor="middle" weight={800} color="#c9d3e0">
              1×
            </Label>
            <Label x={780} y={base + 40} size={24} anchor="middle" opacity={s.get(scene.pyt)}>
              PyTorch’s general
            </Label>
            <Label x={780} y={base + 68} size={24} anchor="middle" opacity={s.get(scene.pyt)}>
              AMX kernel
            </Label>
            <Label x={1040} y={base + 40} size={24} anchor="middle" opacity={b}>
              project’s kernel
            </Label>
            {s.get(scene.same) > 0.01 && (
              <g opacity={s.get(scene.same)}>
                <Tile x={700} y={base + 2} w={420 * s.get(scene.same)} h={10} rows={1} cols={42} fill={1} />
                <Label x={910} y={base - 14} size={24} anchor="middle" color={GREEN_LIT} weight={700}>
                  same tiles
                </Label>
              </g>
            )}
            {['old software,', 'not silicon,', 'held it back'].map((t, j) => (
              <Label key={t} x={690} y={214 + j * 36} size={28} weight={700} color={AMBER_LIT} opacity={s.get(scene.soft)}>
                {t}
              </Label>
            ))}
          </g>
        );
      })()}

      {/* prefill: two separate items, two models */}
      {s.get(scene.qbar) > 0.01 && (
        <g>
          <rect x={690} y={262} width={347 * TOK_SCALE * smooth(s.get(scene.qbar))} height={28} rx={5} fill="url(#kt-amx-path-4-bar)" />
          <Label x={690} y={108} size={26} opacity={s.get(scene.show[3])} color={DIM}>
            up to, on a workstation
          </Label>
        </g>
      )}
      {s.get(scene.gap) > 0.01 && (
        <g opacity={s.get(scene.gap)}>
          <line x1={690} x2={1200} y1={336} y2={336} stroke={DIM} strokeWidth={1.5} strokeDasharray="6 6" />
          <Label x={1200} y={326} size={24} anchor="end" color={DIM}>
            a different model
          </Label>
        </g>
      )}
      {s.get(scene.dbar) > 0.01 && <rect x={690} y={466} width={91 * TOK_SCALE * s.get(scene.dbar)} height={28} rx={5} fill="#8da2be" />}

      {/* end to end: one CPU + one GPU */}
      {(s.get(scene.cpu) > 0.01 || s.get(scene.gpu) > 0.01) && (() => {
        const c = s.get(scene.cpu);
        const g = s.get(scene.gpu);
        return (
          <g>
            <g opacity={clamp(c * 2)} transform={`translate(${760} ${150}) scale(${0.6 + 0.4 * c})`}>
              <CoreChip x={-60} y={-44} w={120} h={88} id="kt-amx-path-4-cpu" glow={0.4} />
            </g>
            <path d="M850 136v28M836 150h28" stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={g} />
            <g opacity={clamp(g * 2)} transform={`translate(${1000} ${150}) scale(${0.6 + 0.4 * g})`}>
              <rect x={-100} y={-40} width={200} height={80} rx={10} fill="#1d2530" stroke="#7d93b0" strokeWidth={2} />
              {[-50, 0, 50].map((fx) => (
                <g key={fx}>
                  <circle cx={fx} cy={0} r={22} fill="#0d1218" stroke="#7d93b0" strokeWidth={1.5} />
                  <path d={`M${fx} 0l0 -18M${fx} 0l15 9M${fx} 0l-15 9`} stroke="#7d93b0" strokeWidth={2} transform={`rotate(${life * 160} ${fx} 0)`} />
                </g>
              ))}
              <rect x={-90} y={40} width={150} height={8} fill="#c9a43a" />
            </g>
            <Label x={760} y={236} size={24} anchor="middle" opacity={c}>
              one Xeon 4 CPU
            </Label>
            <Label x={1000} y={236} size={24} anchor="middle" opacity={g}>
              one RTX 4090 GPU
            </Label>
          </g>
        );
      })()}
      <Label x={690} y={466} size={28} color={INK} opacity={s.get(scene.quote)}>
        “close to multi-machine, multi-GPU”
      </Label>
      <Label x={690} y={500} size={24} color={DIM} opacity={s.get(scene.authors)}>
        — the authors
      </Label>

      {/* values: big on the right, then flying onto their rows */}
      {ITEMS.map((it, i) => {
        const sh = s.get(scene.show[i]);
        if (sh <= 0.01) return null;
        const f = smooth(s.get(scene.file[i]));
        if (retract > 0.999) return null;
        const x = lerp(it.bigX, ROW_R, f);
        const y = lerp(it.bigY, it.rowY, f);
        const size = lerp(it.bigSize, 26, f);
        const color = it.green ? inkGreen(f) : inkGrey(f);
        const anchor = f > 0.5 ? 'end' : 'start';
        const xx = anchor === 'end' && f < 1 ? x : x;
        return (
          <g key={i} opacity={sh * (1 - retract)}>
            <Txt x={anchor === 'end' ? xx : x} y={y} size={size} color={color} anchor={anchor} weight={800} halo={1 - f}>
              {it.value}
            </Txt>
            {it.big && (
              <Txt x={it.bigX} y={it.bigY - it.bigSize * 0.86} size={32} color={it.green ? GREEN_LIT : '#c9d3e0'} weight={700} opacity={1 - clamp(f * 3)} halo={1}>
                {it.big}
              </Txt>
            )}
          </g>
        );
      })}

      {/* REPORTED, and whose numbers they are */}
      <Stamp x={960} y={200} r={92} scale={lerp(1.6, 1, smooth(clamp(s.get(scene.bigStamp))))} opacity={s.get(scene.bigStamp)} tilt={-8} />
      {s.get(scene.bench) > 0.01 && (
        <text x={960} y={350} fontSize={28} fontWeight={500} fill={INK} textAnchor="middle" fontFamily={UI} opacity={s.get(scene.bench)}>
          the project’s benchmarks
          <tspan x={960} dy={36} opacity={s.get(scene.hw)}>
            on the project’s hardware
          </tspan>
        </text>
      )}
      {s.get(scene.sliders) > 0.01 &&
        ['your model', 'your prompts', 'your memory'].map((n, i) => {
          const p = clamp(s.get(scene.sliders) - i);
          if (p <= 0.01) return null;
          const y = 438 + i * 38;
          const off = Math.sin(life * (0.9 + i * 0.35) + i * 2) * 60 * p;
          return (
            <g key={n} opacity={p}>
              <Label x={850} y={y + 8} size={24} anchor="end">
                {n}
              </Label>
              <line x1={870} x2={1150} y1={y} y2={y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
              <line x1={1010} x2={1010} y1={y - 10} y2={y + 10} stroke={INK} strokeWidth={2} />
              <circle cx={1010 + off} cy={y} r={9} fill={AMBER_LIT} />
            </g>
          );
        })}

      {/* the processor earns its half */}
      {s.get(scene.earn) > 0.01 && (() => {
        const e = s.get(scene.earn);
        return (
          <g>
            <ellipse cx={640} cy={470} rx={520} ry={70} fill="url(#kt-amx-path-4-glow)" opacity={e} />
            <rect x={200} y={448} width={880 * e} height={14} rx={7} fill="url(#kt-amx-path-4-bar)" />
            <Label x={640} y={512} size={36} anchor="middle" weight={800} color={GREEN_LIT} opacity={seg(e, 0, 0.35)}>
              the processor earns its half
            </Label>
            <Label x={640} y={550} size={26} anchor="middle" color={DIM} opacity={s.get(scene.split)}>
              experts on the CPU, the rest on the GPU
            </Label>
          </g>
        );
      })()}

      {/* the arrow flips: from answering to being tuned */}
      {s.get(scene.arrow) > 0.01 && (() => {
        const a = s.get(scene.arrow);
        const fl = smooth(s.get(scene.flip));
        const dir = Math.cos(fl * Math.PI); // 1 → -1, through zero
        const cx = 470;
        const cy = 360;
        return (
          <g opacity={a}>
            <rect x={150} y={cy - 46} width={170} height={92} rx={16} fill="#1d2530" stroke={GREEN_LIT} strokeWidth={2.5} />
            <Label x={235} y={cy + 11} size={32} anchor="middle" weight={800}>
              model
            </Label>
            <g transform={`translate(${cx} ${cy}) scale(${dir} 1)`}>
              <path d="M-120 -10H80V-30L130 0L80 30V10H-120Z" fill={fl > 0.5 ? GREEN_LIT : AMBER} opacity={0.95} />
            </g>
            <Label x={680} y={cy + 11} size={30} anchor="middle" weight={700} opacity={1 - clamp(fl * 2)}>
              answers
            </Label>
            <Label x={680} y={cy + 11} size={30} anchor="middle" weight={700} color={GREEN_LIT} opacity={clamp(fl * 2 - 1)}>
              tuning
            </Label>
          </g>
        );
      })()}
      {s.get(scene.ticket) > 0.01 && (() => {
        const t = smooth(s.get(scene.ticket));
        const x = 800;
        const y = 236;
        const w = 430;
        const h = 236;
        let d = `M${x} ${y}H${x + w}V${y + h}`;
        for (let i = 1; i <= 14; i++) d += `L${x + w - (w * i) / 14} ${y + h + (i % 2 ? 9 : 0)}`;
        d += 'Z';
        return (
          <g opacity={t} transform={`translate(0 ${(1 - t) * 40}) rotate(-3 ${x + w / 2} ${y + h / 2})`}>
            <path d={d} fill="#000" opacity={0.35} transform="translate(6 8)" />
            <path d={d} fill={PAPER} />
            <Txt x={x + 24} y={y + 48} size={24} color={PAPER_MUTED} weight={700} font={MONO}>
              NEXT BOOK
            </Txt>
            <Txt x={x + 24} y={y + 96} size={26} color={PAPER_INK} weight={800} opacity={s.get(scene.req1)}>
              671B tuning: 2–4 RTX 4090s
            </Txt>
            <Txt x={x + 24} y={y + 138} size={24} color={PAPER_INK} weight={700} opacity={s.get(scene.req2)}>
              and a high-memory CPU:
            </Txt>
            <Txt x={x + 24} y={y + 180} size={24} color={PAPER_INK} weight={600} opacity={s.get(scene.req3)}>
              about 1.2–1.3 TB of RAM
            </Txt>
            <Txt x={x + 24} y={y + 224} size={28} color={PAPER_GREEN} weight={800} opacity={s.get(scene.nextT)}>
              next: tuning
            </Txt>
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
