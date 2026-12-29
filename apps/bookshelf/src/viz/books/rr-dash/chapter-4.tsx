// rr-dash: Time Travel on a Stream, chapter 4: src/lru.rs remembers its run, and one line hands back the debugger
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  AMBERL,
  CastDefs,
  Check,
  Cross,
  FilmStrip,
  GREEN,
  Glow,
  HitChip,
  LANES,
  MUTED,
  Pin,
  RED,
  TEALL,
  TEXT,
  Txt,
  bump,
  clamp01,
  heatOf,
  lane,
  lerp,
  mix,
  mono,
  span,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'rr-dash-4';
const on = voice.on;

const t = {
  remembers: on(0, 'remembers'),
  l1: voice.at(1),
  everyLine: on(1, 'every line'),
  brighter: on(1, 'brighter'),
  scaled: on(1, 'scaled'),
  oneHit: on(1, 'one hit'),
  hundred: on(1, 'hundred'),
  l2: voice.at(2),
  click: on(2, 'click'),
  popover: on(2, 'popover'),
  first: on(2, 'first execution'),
  eventNo: on(2, 'global event'),
  tick: on(2, 'tick count'),
  address: on(2, 'address'),
  l3: voice.at(3),
  payoff: on(3, 'payoff'),
  copyable: on(3, 'one copyable'),
  paste: on(3, 'paste'),
  parks: on(3, 'parks'),
  l4: voice.at(4),
  bottom: on(4, 'bottom'),
  firing: on(4, 'every line firing'),
  syscalls: on(4, 'system calls'),
  stdout: on(4, 'standard output'),
  exit: on(4, 'exit'),
  l5: voice.at(5),
  anchors: on(5, 'sparse anchors'),
  readings: on(5, 'real event'),
  interp: on(5, 'interpolate'),
  drag: on(5, 'drag'),
  highlights: on(5, 'highlights'),
  l6: voice.at(6),
  console: on(6, 'console'),
  printed: on(6, 'printed'),
  whichSys: on(6, 'which system'),
  exited: on(6, 'exited'),
  l7: voice.at(7),
  drawer: on(7, 'flame drawer'),
  standUp: on(7, 'stand up'),
  bottomUp: on(7, 'bottom up'),
  stdlib: on(7, 'standard library'),
  locals: on(7, 'locals'),
  l8: voice.at(8),
  sameTrace: on(8, 'same folded'),
  analyst: on(8, 'AI analyst'),
  toolServer: on(8, 'tool server'),
  everyClaim: on(8, 'every claim'),
  pointLink: on(8, 'point link'),
  vibe: on(8, 'never a vibe'),
  l9: voice.at(9),
  becameStreams: on(9, 'became streams'),
  becameFold: on(9, 'became a fold'),
  becameFace: on(9, 'became a face'),
  handBack: on(9, 'hand you back'),
  l10: voice.at(10),
  evidence: on(10, 'evidence'),
  interrogable: on(10, 'interrogable'),
  end: voice.duration,
};

// ── src/lru.rs, lines 33–42, with the example counts ─────────────────────────────────
const LINES: { no: number; code: string; hits: number | null }[] = [
  { no: 33, code: 'fn get(&mut self, key: &str) -> Option<u64> {', hits: 128 },
  { no: 34, code: '    if let Some(&v) = self.map.get(key) {', hits: 128 },
  { no: 35, code: '        self.touch(key);', hits: 128 },
  { no: 36, code: '        return Some(v);', hits: 128 },
  { no: 37, code: '    }', hits: 128 },
  { no: 38, code: '    None', hits: 0 },
  { no: 39, code: '}', hits: 0 },
  { no: 40, code: '', hits: null },
  { no: 41, code: 'fn evict_oldest(&mut self) {', hits: 83 },
  { no: 42, code: '    let oldest = self.order.remove(0);', hits: 83 },
];
const I41 = 8;

// two layouts of the file: big, and pushed up to make room for the timeline
const BIG = { y0: 70, row: 32, first: 152 };
const UP = { y0: 30, row: 28, first: 96 };
const PX0 = 60;
const PX1 = 820;
const CHIP_X = 112;
const NUM_X = 178;
const CODE_X = 196;

const STRIP_Y = 452;
const SX0 = 80;
const SX1 = 1200;
const MARKS = [
  { name: 'execve', u: 0.03, col: GREEN, at: () => t.syscalls },
  { name: 'openat', u: 0.11, col: GREEN, at: () => t.syscalls + 0.25 },
  { name: 'stdout', u: 0.52, col: GREEN, at: () => t.stdout },
  { name: 'exit', u: 0.985, col: RED, at: () => t.exit },
];
const ANCHORS = [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92];
const rand = mulberry32(5);
const COMB = Array.from({ length: 160 }, () => 0.3 + rand() * 0.7);

// flame rows, bottom up (widths are a sketch)
const FLAME = [
  { name: 'main', x: 0, w: 1, row: 0 },
  { name: 'run_workload', x: 0.04, w: 0.86, row: 1 },
  { name: 'LruCache::get', x: 0.04, w: 0.5, row: 2 },
  { name: 'evict_oldest', x: 0.56, w: 0.33, row: 2 },
];

// the recap tiles
const TILES = ['trace', 'streams', 'fold', 'face', 'rr replay -g'];
const TILE_W = 212;
const TILE_GAP = 24;
const TILE_X = (i: number) => 640 - (5 * TILE_W + 4 * TILE_GAP) / 2 + i * (TILE_W + TILE_GAP);
const TILE_Y = 300;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Pointer({ x, y, opacity = 1, press = 0 }: { x: number; y: number; opacity?: number; press?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${1 - press * 0.12})`}>
      {press > 0 && <circle r={14 + press * 16} fill="none" stroke="#ffffff" strokeWidth={3} opacity={press} />}
      <path d="M0,0 L0,30 L8,23 L14,36 L20,33 L14,21 L24,21 Z" fill="#f4f4f8" stroke="#0b0f18" strokeWidth={2} />
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── the file ──
  const fileIn = win(T, 0, 0.6);
  const up = win(T, t.l4 - 0.1, 1.1, ease.move);
  const fileOut = win(T, t.l6, 0.9, ease.move); // slides up and out for the console
  const fileOp = fileIn * (1 - fileOut) ;
  const lay = { y0: lerp(BIG.y0, UP.y0, up), row: lerp(BIG.row, UP.row, up), first: lerp(BIG.first, UP.first, up) };
  const fileDy = -fileOut * 420;
  // code folding: get()'s body folds once the gutter has been shown; 34–36 come back for the timeline
  const foldA = win(T, t.click - 0.7, 0.8, ease.move);
  const unfoldB = win(T, t.l4 - 0.1, 1.0, ease.move);
  const fOf = (i: number) => (i >= 1 && i <= 3 ? 1 - foldA * (1 - unfoldB) : i >= 4 && i <= 7 ? 1 - foldA : 1);
  const rowY = (i: number) => {
    let y = lay.first + fileDy;
    for (let j = 0; j < i; j++) y += fOf(j) * lay.row;
    return y;
  };
  const chipsHide = win(T, t.l4, 0.6);
  const fileBottom = rowY(9) + lay.row * 0.9;
  const outline = bump(T, t.remembers, 1.2);
  const chipP = (i: number) => win(T, t.everyLine + i * 0.13, 0.4, ease.pop);
  const bright = win(T, t.brighter, 1.0, ease.move);
  const clickOp = span(T, t.click - 0.8, t.popover + 0.6, 0.4, 0.4);
  const press = bump(T, t.click, 0.5);
  const sel41 = win(T, t.click, 0.3) * (1 - win(T, t.l4 + 0.5, 0.6)) + win(T, t.l10, 0.1) * 0;

  // ── log scale strip ──
  const logOp = span(T, t.scaled, t.click + 0.4, 0.6, 0.5);
  const LG = { x: 1010, y0: 440, y1: 160 };
  const logY = (h: number) => lerp(LG.y0, LG.y1, heatOf(h));

  // ── popover and pin ──
  const popOp = span(T, t.popover, t.paste - 0.4, 0.5, 0.4);
  const popGrow = win(T, t.popover, 0.6, ease.move);
  const pinFly = win(T, t.first, 0.9, ease.move);
  const evOp = win(T, t.eventNo, 0.5);
  const tickOp = win(T, t.tick, 0.5);
  const pinPulse = clamp01((T - t.address) / 1.2);
  const POP = { x0: 760, x1: 1224, y0: rowY(I41) - 50, y1: rowY(I41) + 118 };

  // ── command, terminal, event ruler ──
  const cmdOp = span(T, t.payoff, t.l4, 0.6, 0.6);
  const cmdToTerm = win(T, t.paste, 0.9, ease.move);
  const copyClick = bump(T, t.copyable + 0.4, 0.6);
  const copied = span(T, t.copyable + 0.5, t.paste, 0.3, 0.3);
  const termOp = span(T, t.paste + 0.2, t.l4, 0.5, 0.6);
  const typed = clamp01((T - t.paste - 0.6) / 1.2);
  const rulerOp = span(T, t.parks - 0.6, t.l4, 0.5, 0.6);
  const parkP = win(T, t.parks, 1.4, ease.move);

  // ── timeline strip ──
  const stripOp = win(T, t.bottom, 0.4) * (1 - win(T, t.drawer - 0.3, 0.6));
  const stripY = lerp(STRIP_Y, 132, win(T, t.l6, 0.9, ease.move));
  const stripDraw = win(T, t.bottom, 1.4, ease.draw);
  const comb = win(T, t.firing, 1.4, ease.move);
  const sx = (u: number) => lerp(SX0, SX1, u);
  const anchorsOp = span(T, t.anchors, t.l6, 0.5, 0.5);
  const pairOp = span(T, t.readings, t.l6, 0.5, 0.5);
  const interpOp = span(T, t.interp, t.l6, 0.5, 0.5);
  const dotU = clamp01(((T - t.interp) % 1.6) / 1.6);
  const dragP = clamp01((T - t.drag) / 4.8);
  const dragOp = span(T, t.drag, t.l6, 0.4, 0.5);
  const headU = lerp(0.04, 0.9, ease.move(dragP));
  const execLine = headU < 0.33 ? 0 : headU < 0.62 ? 3 : I41;
  // a reading light walks from anchor to anchor
  const readLit = (j: number) => {
    const u = (T - t.anchors - 0.8) / 0.5;
    if (anchorsOp <= 0 || u < 0 || T > t.drag) return 0;
    return Math.floor(u) % ANCHORS.length === j ? Math.sin(Math.PI * (u % 1)) : 0;
  };

  // ── console ──
  const conOp = span(T, t.l6 + 0.4, t.drawer, 0.7, 0.6);
  const rows = [
    { tag: 'syscall', col: MUTED, text: 'execve("target/release/cachesim", …) = 0', at: t.whichSys },
    { tag: 'syscall', col: MUTED, text: 'openat(AT_FDCWD, "workload.txt", O_RDONLY) = 3', at: t.whichSys + 0.5 },
    { tag: 'stdout', col: GREEN, text: 'evicting key "a" (oldest)', at: t.printed },
    { tag: 'exit', col: RED, text: 'process exited with status 101', at: t.exited },
  ];

  // ── flame drawer ──
  const drawerP = win(T, t.drawer, 1.0, ease.move) * (1 - win(T, t.l8, 0.8, ease.move));
  const D = { x0: lerp(1290, 200, drawerP), y0: 56, y1: 478 };
  const D_W = 1030;
  const rowT = [t.standUp, t.standUp + 0.6, t.bottomUp];
  const stdOp = win(T, t.stdlib, 0.5);
  const localsOp = win(T, t.locals, 0.5);

  // ── analyst ──
  const chatOp = span(T, t.analyst - 0.1, t.l9 - 0.3, 0.6, 0.6);
  const streamsOp = span(T, t.l8 + 0.3, t.l9 - 0.3, 0.6, 0.6);
  const arrowP = win(T, t.analyst, 0.9, ease.draw);
  const ans1 = win(T, t.everyClaim, 0.5);
  const ans1Typed = clamp01((T - t.everyClaim) / 1.0);
  const ans1Pin = win(T, t.pointLink, 0.5, ease.pop);
  const ans2 = win(T, t.vibe - 0.5, 0.4);
  const ans2X = win(T, t.vibe + 0.2, 0.6, ease.draw);

  // ── recap tiles ──
  const tilesOp = span(T, t.l9 + 0.8, t.l10 - 0.2, 0.7, 0.8);
  const tileLit = [t.l9 + 1.8, t.becameStreams, t.becameFold, t.becameFace, t.handBack];

  // ── closing image ──
  const finOp = win(T, t.l10 - 0.1, 1.0, ease.move);

  const lineCol = (i: number) => (i === I41 && sel41 > 0.5 ? '#ffffff' : '#dfe6f1');

  return (
    <g>
      <CastDefs id={ID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      <g transform={`translate(0,${70 * foldA * (1 - unfoldB)})`}>
      {/* ── the source file ── */}
      {fileOp > 0.003 && (
        <g opacity={fileOp}>
          <rect
            x={PX0}
            y={lay.y0 + fileDy}
            width={PX1 - PX0}
            height={fileBottom - lay.y0 - fileDy + 18}
            rx={18}
            fill={`url(#${ID}-panel)`}
            stroke={outline > 0 ? '#bfe9ff' : '#3a475e'}
            strokeWidth={1.5 + outline * 3}
          />
          <Txt x={PX0 + 24} y={lay.y0 + fileDy + 38} size={30} font={mono} weight={700} color={TEXT} anchor="start" halo={false}>
            src/lru.rs
          </Txt>
          <Txt x={PX1 - 24} y={lay.y0 + fileDy + 38} size={22} weight={500} color={MUTED} anchor="end" halo={false} opacity={win(T, t.everyLine, 0.5) * (1 - chipsHide)}>
            example counts
          </Txt>
          {LINES.map((L, i) => {
            const y = rowY(i);
            const f = fOf(i);
            if (f < 0.02) return null;
            const isExec = dragOp > 0 && i === execLine;
            const sel = i === I41 ? sel41 : 0;
            return (
              <g key={L.no} opacity={f}>
                {(sel > 0 || isExec) && (
                  <rect x={PX0 + 8} y={y - lay.row / 2 + 1} width={PX1 - PX0 - 16} height={lay.row - 2} rx={6} fill={isExec ? '#ffd36b' : '#3b82f6'} opacity={isExec ? 0.22 * dragOp : 0.25 * sel} />
                )}
                {L.hits !== null && chipsHide < 1 && (
                  <g opacity={chipP(i) * (1 - chipsHide)}>
                    {L.hits > 0 ? (
                      <HitChip x={CHIP_X} y={y} hits={L.hits} w={60} h={lay.row - 6} size={20} bright={bright} />
                    ) : (
                      <rect x={CHIP_X - 30} y={y - lay.row / 2 + 3} width={60} height={lay.row - 6} rx={10} fill="none" stroke="#3a4a66" strokeWidth={1.5} />
                    )}
                  </g>
                )}
              </g>
            );
          })}
          {/* the code, one text block */}
          <text fontFamily={mono} fontSize={22} fontWeight={500} dominantBaseline="middle" xmlSpace="preserve">
            {LINES.map((L, i) => {
              const f = fOf(i);
              if (f < 0.02) return null;
              const op = f * win(T, 0.2 + i * 0.28, 0.35);
              const marker = i === 0 ? foldA * (1 - unfoldB) : i === 3 ? foldA * unfoldB : 0;
              return [
                <tspan key={`n${L.no}`} x={NUM_X - 26} y={rowY(i) + 1} fill={MUTED} fontSize={20} fillOpacity={op}>
                  {String(L.no)}
                </tspan>,
                <tspan key={`c${L.no}`} fill={lineCol(i)} fillOpacity={op}>
                  {'  ' + L.code}
                </tspan>,
                marker > 0.02 ? (
                  <tspan key={`m${L.no}`} fill={TEALL} fillOpacity={marker} fontWeight={800}>
                    {i === 0 ? ' ⋯ }' : '  ⋯'}
                  </tspan>
                ) : null,
              ];
            })}
          </text>
          <FilmStrip x0={PX0 + 20} x1={PX1 - 20} y={fileBottom + 2} h={14} reveal={win(T, t.remembers, 1.0, ease.draw) * (1 - up)} scroll={-T * 1.2} />
        </g>
      )}

      {/* the pointer that clicks line 41 */}
      <Pointer x={lerp(700, 330, win(T, t.click - 0.8, 0.7, ease.move))} y={lerp(470, rowY(I41) + 2, win(T, t.click - 0.8, 0.7, ease.move))} opacity={clickOp} press={press} />

      {/* the log scale */}
      {logOp > 0 && (
        <g opacity={logOp}>
          <Txt x={LG.x} y={LG.y1 - 40} size={28} weight={700} color={TEXT}>
            log scale
          </Txt>
          {Array.from({ length: 28 }, (_, j) => {
            const a = j / 28;
            const b = (j + 1) / 28;
            const col = a < 0.5 ? mix('#16305e', '#2f6fd8', a / 0.5) : mix('#2f6fd8', '#8cc0ff', (a - 0.5) / 0.5);
            return <rect key={j} x={LG.x - 10} y={lerp(LG.y0, LG.y1, b)} width={20} height={(LG.y0 - LG.y1) / 28 + 0.5} fill={col} />;
          })}
          {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].map((v) => (
            <line key={v} x1={LG.x - 24} y1={logY(v)} x2={LG.x - 12} y2={logY(v)} stroke="#a9b6cb" strokeWidth={1.5} />
          ))}
          <HitChip x={LG.x + 66} y={logY(1)} hits={1} w={60} h={34} size={22} opacity={win(T, t.oneHit, 0.4, ease.pop)} />
          <HitChip x={LG.x + 66} y={logY(128)} hits={128} w={60} h={34} size={22} opacity={win(T, t.hundred, 0.4, ease.pop)} />
        </g>
      )}

      {/* the popover */}
      {popOp > 0 && (
        <g opacity={popOp}>
          <g transform={`translate(${POP.x0},${rowY(I41)}) scale(${lerp(0.6, 1, popGrow)}) translate(${-POP.x0},${-rowY(I41)})`}>
            <line x1={570} y1={rowY(I41)} x2={POP.x0 - 16} y2={rowY(I41)} stroke="#8fa3c2" strokeWidth={2} strokeDasharray="5 5" />
            <path d={`M${POP.x0},${rowY(I41) - 14} L${POP.x0 - 18},${rowY(I41)} L${POP.x0},${rowY(I41) + 14} Z`} fill="#1a2436" stroke="#8fa3c2" strokeWidth={2} />
            <rect x={POP.x0} y={POP.y0} width={POP.x1 - POP.x0} height={POP.y1 - POP.y0 + 32} rx={18} fill="#1a2436" stroke="#8fa3c2" strokeWidth={2} />
            <Txt x={POP.x0 + 24} y={POP.y0 + 32} size={26} weight={700} color={TEXT} anchor="start" halo={false}>
              line 41 · first execution
            </Txt>
            <Txt x={POP.x0 + 120} y={POP.y0 + 104} size={52} font={mono} weight={800} color={AMBERL} anchor="start" opacity={evOp} halo={false}>
              event 5120
            </Txt>
            <g opacity={tickOp}>
              <Txt x={POP.x0 + 120} y={POP.y0 + 168} size={28} font={mono} weight={700} color={AMBERL} anchor="start" halo={false}>
                ticks
              </Txt>
              <rect x={POP.x0 + 220} y={POP.y0 + 156} width={200} height={24} rx={12} fill="none" stroke={AMBER} strokeWidth={2} />
              <rect x={POP.x0 + 224} y={POP.y0 + 160} width={192 * 0.7 * win(T, t.tick, 1.0, ease.move)} height={16} rx={8} fill={AMBER} />
            </g>
          </g>
        </g>
      )}
      {/* the pin from chapter 2 lands in the popover */}
      {popOp > 0 && pinFly > 0 && (
        <Pin
          id={ID}
          x={lerp(-40, POP.x0 + 76, pinFly)}
          y={lerp(140, POP.y0 + 150, pinFly) - Math.sin(pinFly * Math.PI) * 60}
          s={1.25}
          opacity={popOp}
          pulse={pinPulse > 0 && pinPulse < 1 ? pinPulse : 0}
        />
      )}

      {/* the command */}
      {cmdOp > 0 && (
        <g opacity={cmdOp}>
          {(() => {
            const slide = win(T, t.payoff, 0.7, ease.move);
            const cx = lerp((POP.x0 + POP.x1) / 2, 1035, cmdToTerm);
            const cy = lerp(POP.y1 + 74, 196, cmdToTerm) - (1 - slide) * 40;
            const w = 444;
            return (
              <g opacity={1 - cmdToTerm}>
                <rect x={cx - w / 2} y={cy - 30} width={w} height={60} rx={14} fill="#2a1d04" stroke={AMBER} strokeWidth={2.5} />
                <Txt x={cx - w / 2 + 24} y={cy + 1} size={32} font={mono} weight={800} color={AMBERL} anchor="start" halo={false}>
                  rr replay -g 5120
                </Txt>
                {/* copy icon */}
                <g transform={`translate(${cx + w / 2 - 44},${cy}) scale(${1 - copyClick * 0.2})`}>
                  <rect x={-10} y={-13} width={18} height={22} rx={3} fill="none" stroke={AMBERL} strokeWidth={2.5} />
                  <rect x={-4} y={-7} width={18} height={22} rx={3} fill="#2a1d04" stroke={AMBERL} strokeWidth={2.5} />
                </g>
                {copyClick > 0 && <circle cx={cx + w / 2 - 42} cy={cy} r={18 + copyClick * 14} fill="none" stroke={AMBERL} strokeWidth={2.5} opacity={copyClick} />}
                <g opacity={copied}>
                  <Check x={cx + w / 2 - 92} y={cy} s={0.8} />
                </g>
              </g>
            );
          })()}
        </g>
      )}
      {/* the terminal */}
      {termOp > 0 && (
        <g opacity={termOp}>
          <rect x={840} y={120} width={390} height={140} rx={16} fill="#06090f" stroke="#5f6c82" strokeWidth={2} />
          <rect x={840} y={120} width={390} height={38} rx={16} fill="#1a2130" />
          <rect x={840} y={144} width={390} height={14} fill="#1a2130" />
          <Txt x={862} y={140} size={22} weight={700} color={MUTED} anchor="start" halo={false}>
            replay debugger
          </Txt>
          <text x={858} y={208} fontFamily={mono} fontSize={28} fontWeight={800} dominantBaseline="middle">
            <tspan fill="#8da2be">$ </tspan>
            <tspan fill={AMBERL}>{'rr replay -g 5120'.slice(0, Math.round(17 * typed))}</tspan>
          </text>
          {typed >= 1 && T % 1 < 0.6 && <rect x={858 + 19 * 17.2} y={194} width={12} height={28} fill="#e6edf6" />}
        </g>
      )}
      {rulerOp > 0 && (
        <g opacity={rulerOp}>
          {(() => {
            const x0 = 856;
            const x1 = 1214;
            const y = 330;
            const mark = lerp(x0, x1, 0.62);
            const head = lerp(x0, mark, parkP);
            return (
              <g>
                <line x1={x0} y1={y} x2={x1} y2={y} stroke="#8da2be" strokeWidth={2} />
                {Array.from({ length: 25 }, (_, j) => {
                  const xx = lerp(x0, x1, j / 24);
                  return <line key={j} x1={xx} y1={y - (j % 4 === 0 ? 12 : 6)} x2={xx} y2={y + (j % 4 === 0 ? 12 : 6)} stroke="#8da2be" strokeWidth={1.5} />;
                })}
                <line x1={mark} y1={y - 26} x2={mark} y2={y + 26} stroke={AMBER} strokeWidth={4} />
                <Txt x={mark} y={y - 44} size={28} font={mono} weight={800} color={AMBERL}>
                  event 5120
                </Txt>
                <path d={`M${head - 11},${y + 34} h22 l-11,-14 Z`} fill="#ffffff" />
                <line x1={head} y1={y - 18} x2={head} y2={y + 20} stroke="#ffffff" strokeWidth={3} />
                <Txt x={mark} y={y + 66} size={24} weight={600} color={TEXT} opacity={win(T, t.parks + 1.2, 0.5)}>
                  an event, not a tick
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      </g>

      {/* ── the execution timeline ── */}
      {stripOp > 0 && (
        <g opacity={stripOp}>
          <rect x={SX0 - 10} y={stripY - 20} width={(SX1 - SX0 + 20) * stripDraw} height={40} rx={10} fill="#0b1522" stroke="#5f6c82" strokeWidth={1.5} />
          {COMB.map((h, j) => {
            const u = j / COMB.length;
            if (u > stripDraw) return null;
            const dense = j % 2 === 0 || comb > (j % 7) / 7;
            if (!dense) return null;
            return <rect key={j} x={sx(u)} y={stripY - 14 * h} width={2.5} height={28 * h} fill={TEALL} opacity={0.75} />;
          })}
          {MARKS.map((m) => {
            const op = win(T, m.at(), 0.5, ease.pop);
            if (op <= 0) return null;
            const x = sx(m.u);
            const below = T < t.l6;
            const lit = bump(T, rows.find((r) => r.text.startsWith(m.name) || (m.name === 'stdout' && r.tag === 'stdout') || (m.name === 'exit' && r.tag === 'exit'))?.at ?? -9, 1.0);
            return (
              <g key={m.name} opacity={op}>
                <rect x={x - 5} y={stripY - 26} width={10} height={52} rx={4} fill={m.col} />
                {lit > 0 && <Glow x={x} y={stripY} r={34} color={m.col} opacity={lit} />}
                <Txt x={m.name === 'openat' ? x + 8 : m.name === 'execve' ? x - 6 : x} y={below ? stripY + 46 : stripY + 46} size={22} font={mono} weight={700} color={m.col} anchor={m.name === 'openat' ? 'start' : m.name === 'execve' ? 'start' : m.name === 'exit' ? 'end' : 'middle'}>
                  {m.name === 'execve' || T > t.l6 ? '' : m.name}
                </Txt>
              </g>
            );
          })}
          {/* execve and openat share one label row so they don't collide */}
          <Txt x={sx(0.0) - 8} y={stripY + 46} size={22} font={mono} weight={700} color={GREEN} anchor="start" opacity={win(T, t.syscalls, 0.5) * (1 - win(T, t.l6, 0.3))}>
            execve
          </Txt>
          {/* anchors */}
          {anchorsOp > 0 &&
            ANCHORS.map((u, j) => (
              <g key={j} opacity={anchorsOp * win(T, t.anchors + j * 0.08, 0.3)} transform={`translate(${sx(u)},${stripY}) rotate(45) scale(${1 + 0.5 * readLit(j)})`}>
                <rect x={-9} y={-9} width={18} height={18} fill="#ffffff" stroke="#0b0f18" strokeWidth={2} />
              </g>
            ))}
          <Txt x={(sx(ANCHORS[1]) + sx(ANCHORS[2])) / 2} y={stripY - 44} size={24} weight={700} color={TEXT} opacity={anchorsOp * (1 - win(T, t.readings, 0.3))}>
            anchors
          </Txt>
          <Txt x={(sx(ANCHORS[1]) + sx(ANCHORS[2])) / 2} y={stripY - 44} size={22} font={mono} weight={700} color={TEXT} opacity={pairOp * (1 - win(T, t.drag, 0.4))}>
            event · ticks
          </Txt>
          {interpOp > 0 && (
            <g opacity={interpOp}>
              <line x1={sx(ANCHORS[1])} y1={stripY - 24} x2={sx(ANCHORS[2])} y2={stripY - 24} stroke="#ffffff" strokeWidth={2} strokeDasharray="6 5" />
              <circle cx={lerp(sx(ANCHORS[1]), sx(ANCHORS[2]), dotU)} cy={stripY - 24} r={7} fill={AMBERL} />
            </g>
          )}
          {/* the playhead */}
          {dragOp > 0 && (
            <g opacity={dragOp}>
              <line x1={sx(headU)} y1={stripY - 30} x2={sx(headU)} y2={stripY + 26} stroke="#ffd36b" strokeWidth={4} />
              <circle cx={sx(headU)} cy={stripY + 30} r={10} fill="#ffd36b" />
              <line x1={sx(headU)} y1={stripY - 30} x2={lerp(sx(headU), PX1 - 10, 0.6)} y2={rowY(execLine)} stroke="#ffd36b" strokeWidth={1.5} strokeDasharray="4 5" opacity={0.7} />
              <Txt x={sx(headU)} y={stripY - 44} size={22} weight={700} color="#ffd36b" opacity={T < t.highlights ? 1 : 0}>
                playhead
              </Txt>
              <Txt x={PX1 + 20} y={rowY(execLine) + 1} size={26} font={mono} weight={800} color="#ffd36b" anchor="start" opacity={win(T, t.highlights, 0.3)}>
                {`line ${LINES[execLine].no}`}
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── the console ── */}
      {conOp > 0 && (
        <g opacity={conOp}>
          <rect x={80} y={210} width={1120} height={250} rx={18} fill="#06090f" stroke="#5f6c82" strokeWidth={2} />
          <Txt x={106} y={238} size={22} weight={700} color={MUTED} anchor="start" halo={false}>
            events
          </Txt>
          {rows.map((r, i) => {
            const u = clamp01((T - r.at) / 0.9);
            if (u <= 0) return null;
            const y = 286 + i * 46;
            return (
              <g key={i}>
                {i !== 1 && (
                  <Txt x={106} y={y} size={22} font={mono} weight={700} color={r.col} anchor="start" halo={false}>
                    {r.tag}
                  </Txt>
                )}
                {r.tag === 'exit' && u >= 1 && (
                  <Txt x={236 + r.text.length * 14.6 + 14} y={y + 1} size={22} weight={500} color={MUTED} anchor="start" halo={false}>
                    (an example)
                  </Txt>
                )}
                <text x={236} y={y + 1} fontFamily={mono} fontSize={24} fontWeight={600} fill={r.tag === 'syscall' ? '#c4cddb' : r.col} dominantBaseline="middle" xmlSpace="preserve">
                  {r.text.slice(0, Math.round(r.text.length * u))}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* ── the flame drawer ── */}
      {drawerP > 0.001 && (
        <g>
          <rect x={D.x0} y={D.y0} width={D_W} height={D.y1 - D.y0} rx={20} fill={`url(#${ID}-panel)`} stroke="#8fa3c2" strokeWidth={2} />
          <rect x={D.x0 - 14} y={(D.y0 + D.y1) / 2 - 40} width={14} height={80} rx={6} fill="#8fa3c2" />
          <Txt x={D.x0 + 26} y={D.y0 + 34} size={26} weight={700} color={TEXT} anchor="start" halo={false}>
            flame chart · sampled stacks
          </Txt>
          {FLAME.map((f) => {
            const at = rowT[f.row];
            const g = win(T, at, 0.6, ease.move);
            if (g <= 0) return null;
            const fx = D.x0 + 30 + f.x * (D_W - 60);
            const fw = f.w * (D_W - 60);
            const fy = D.y1 - 48 - f.row * 70;
            const col = ['#d6568a', '#c94c7e', '#b84372', '#e0679a'][f.row + (f.name === 'evict_oldest' ? 1 : 0)];
            return (
              <g key={f.name} transform={`translate(0,${(1 - g) * 30})`} opacity={g}>
                <rect x={fx + 2} y={fy - 30} width={fw - 4} height={60} rx={8} fill={col} />
                <rect x={fx + 4} y={fy - 28} width={fw - 8} height={16} rx={6} fill="#ffffff" opacity={0.16} />
                <Txt x={fx + 18} y={fy + 1} size={26} font={mono} weight={700} color="#fff4f8" anchor="start" halo={false}>
                  {f.name}
                </Txt>
              </g>
            );
          })}
          {/* the standard library, collapsed into one cell */}
          {stdOp > 0 && (
            <g opacity={stdOp} transform={`translate(0,${(1 - stdOp) * 20})`}>
              <rect x={D.x0 + 32 + 0.04 * (D_W - 60)} y={D.y1 - 48 - 3 * 70 - 30} width={0.2 * (D_W - 60)} height={60} rx={8} fill="#5a6274" />
              <Txt x={D.x0 + 50 + 0.04 * (D_W - 60)} y={D.y1 - 48 - 3 * 70 + 1} size={26} font={mono} weight={700} color="#eef1f6" anchor="start" halo={false}>
                {'<std>'}
              </Txt>
              <Txt x={D.x0 + 50 + 0.26 * (D_W - 60)} y={D.y1 - 48 - 3 * 70 + 1} size={22} weight={600} color={MUTED} anchor="start">
                many frames, collapsed
              </Txt>
            </g>
          )}
          {/* locals */}
          {localsOp > 0 && (
            <g opacity={localsOp}>
              {(() => {
                const x = D.x0 + 30 + 0.725 * (D_W - 60);
                const y = D.y1 - 48 - 3 * 70;
                return (
                  <g>
                    <line x1={x} y1={y + 70 - 30} x2={x} y2={y + 26} stroke="#f7b6cf" strokeWidth={2} />
                    <rect x={x - 100} y={y - 26} width={200} height={52} rx={12} fill="#2a1420" stroke="#f286b2" strokeWidth={2} />
                    <Txt x={x} y={y + 1} size={26} font={mono} weight={700} color="#ffd6e6" halo={false}>
                      key = "a"
                    </Txt>
                    <Txt x={x} y={y - 46} size={22} weight={500} color={MUTED}>
                      locals, an example
                    </Txt>
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}

      {/* ── the analyst ── */}
      {chatOp > 0 && (
        <g opacity={chatOp}>
          <rect x={70} y={80} width={680} height={392} rx={20} fill={`url(#${ID}-panel)`} stroke="#8fa3c2" strokeWidth={2} />
          <g>
            <circle cx={104} cy={116} r={12} fill={TEALL} />
            <Txt x={126} y={117} size={28} weight={800} color={TEXT} anchor="start" halo={false}>
              AI analyst
            </Txt>
          </g>
          <Txt x={734} y={117} size={22} weight={500} color={MUTED} anchor="end" halo={false} opacity={ans1}>
            an example
          </Txt>
          {/* thinking */}
          {T < t.everyClaim &&
            [0, 1, 2].map((k) => (
              <circle key={k} cx={130 + k * 26} cy={200} r={8} fill={TEALL} opacity={0.35 + 0.65 * Math.max(0, Math.sin(T * 5 - k * 0.9))} />
            ))}
          {/* answer with a point link */}
          {ans1 > 0 && (
            <g opacity={ans1}>
              <rect x={100} y={160} width={620} height={128} rx={16} fill="#16263a" stroke={TEALL} strokeWidth={1.5} />
              <text x={126} y={200} fontFamily={ui} fontSize={28} fontWeight={600} fill={TEXT} dominantBaseline="middle">
                {'line 36 ran 128 times'.slice(0, Math.round(21 * ans1Typed))}
              </text>
              <g opacity={ans1Pin}>
                <Pin id={ID} x={150} y={272} s={0.7} />
                <rect x={178} y={234} width={330} height={42} rx={21} fill="#2a1d04" stroke={AMBER} strokeWidth={2} />
                <Txt x={343} y={256} size={24} font={mono} weight={800} color={AMBERL} halo={false}>
                  rr replay -g 2101
                </Txt>
              </g>
            </g>
          )}
          {/* a claim with no point: refused */}
          {ans2 > 0 && (
            <g opacity={ans2}>
              <rect x={100} y={318} width={620} height={74} rx={16} fill="#1c1f29" stroke="#56637a" strokeWidth={1.5} />
              <text x={126} y={356} fontFamily={ui} fontSize={28} fontWeight={600} fill="#9aa3b5" dominantBaseline="middle">
                it's probably fine
              </text>
              <line x1={116} y1={356} x2={lerp(116, 420, ans2X)} y2={356} stroke={RED} strokeWidth={4} />
              <Cross x={672} y={355} s={0.9} draw={ans2X} />
            </g>
          )}
          <Txt x={410} y={432} size={28} weight={700} color={TEXT} opacity={win(T, t.everyClaim, 0.5)}>
            every claim cites a point
          </Txt>
        </g>
      )}
      {/* the streams it reads, over a tool server */}
      {streamsOp > 0 && (
        <g opacity={streamsOp}>
          {(() => {
            // the streams start large in the middle and step aside for the analyst
            const m = win(T, t.analyst - 0.3, 1.0, ease.move);
            const x0 = lerp(330, 960, m);
            const w = lerp(620, 250, m);
            const y0 = lerp(130, 150, m);
            const gap = lerp(50, 40, m);
            const h = lerp(34, 26, m);
            const cw = lerp(24, 18, m);
            return (
              <g>
                {LANES.map((L, i) => (
                  <g key={L.key}>
                    <rect x={x0} y={y0 + i * gap} width={w} height={h} rx={h / 2} fill={L.color} opacity={0.15 + 0.4 * bump(T, t.sameTrace + i * 0.12, 0.7)} />
                    <rect x={x0} y={y0 + i * gap} width={w} height={h} rx={h / 2} fill="none" stroke={L.color} strokeWidth={1.5} />
                    {Array.from({ length: Math.floor((w - 20) / (cw + 6)) }, (_, j) => (
                      <rect key={j} x={x0 + w - 10 - (j + 1) * (cw + 6) + 6} y={y0 + i * gap + 5} width={cw} height={h - 10} rx={3} fill={L.color} />
                    ))}
                  </g>
                ))}
                <Txt x={x0 + w / 2} y={y0 - 26} size={lerp(30, 24, m)} weight={700} color={TEXT}>
                  streams
                </Txt>
              </g>
            );
          })()}
          <line x1={950} y1={290} x2={lerp(950, 764, arrowP)} y2={290} stroke={TEXT} strokeWidth={3} />
          {arrowP > 0.95 && <path d="M764,290 l16,-9 v18 Z" fill={TEXT} />}
          <Txt x={857} y={262} size={22} weight={600} color={MUTED} opacity={win(T, t.toolServer, 0.5)}>
            tool server
          </Txt>
        </g>
      )}

      {/* ── the recap ── */}
      {tilesOp > 0 && (
        <g opacity={tilesOp}>
          {TILES.map((name, i) => {
            const lit = win(T, tileLit[i], 0.5);
            const x = TILE_X(i);
            const isLast = i === 4;
            const col = isLast ? AMBER : TEALL;
            return (
              <g key={name} transform={`translate(${x + TILE_W / 2},${TILE_Y}) scale(${1 + 0.06 * lit}) translate(${-(x + TILE_W / 2)},${-TILE_Y})`}>
                {i > 0 && <line x1={x - TILE_GAP + 4} y1={TILE_Y} x2={x - 6} y2={TILE_Y} stroke={lit > 0.5 ? TEXT : '#56637a'} strokeWidth={3} />}
                <rect x={x} y={TILE_Y - 130} width={TILE_W} height={260} rx={20} fill={isLast ? '#21180a' : '#10202a'} stroke={lit > 0.5 ? col : '#3a475e'} strokeWidth={2 + lit * 2} />
                {lit > 0 && <Glow x={x + TILE_W / 2} y={TILE_Y} r={130} color={col} opacity={lit * (0.5 + 0.3 * Math.sin(T * 3 + i))} />}
                {/* each tile's emblem */}
                {i === 0 && <FilmStrip x0={x + 24} x1={x + TILE_W - 24} y={TILE_Y - 20} h={26} scroll={-T} />}
                {i === 1 &&
                  [0, 1, 2].map((k) => (
                    <g key={k}>
                      <rect x={x + 22} y={TILE_Y - 46 + k * 22} width={TILE_W - 44} height={14} rx={7} fill={[lane('sources'), lane('hits'), lane('points')][k].color} opacity={0.85} />
                    </g>
                  ))}
                {i === 2 && (
                  <g>
                    <rect x={x + 40} y={TILE_Y - 48} width={TILE_W - 80} height={56} rx={10} fill="#16263a" stroke={TEALL} strokeWidth={1.5} />
                    <Txt x={x + TILE_W / 2} y={TILE_Y - 19} size={26} font={mono} weight={800} color={TEXT} halo={false}>
                      128
                    </Txt>
                  </g>
                )}
                {i === 3 &&
                  [0, 1, 2].map((k) => (
                    <g key={k}>
                      <rect x={x + 26} y={TILE_Y - 46 + k * 22} width={30} height={15} rx={6} fill={['#8cc0ff', '#6aa5ff', '#2f6fd8'][k]} />
                      <rect x={x + 66} y={TILE_Y - 42 + k * 22} width={70 + k * 20} height={8} rx={4} fill="#6b7890" />
                    </g>
                  ))}
                {i === 4 && <Pin id={ID} x={x + TILE_W / 2} y={TILE_Y + 4} s={0.8} />}
                <Txt x={x + TILE_W / 2} y={TILE_Y + 80} size={isLast ? 26 : 34} font={isLast ? mono : undefined} weight={800} color={lit > 0.5 ? (isLast ? AMBERL : TEXT) : MUTED} halo={false}>
                  {name}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* ── the closing image ── */}
      {finOp > 0 && (
        <g opacity={finOp}>
          <Txt x={640} y={150} size={88} weight={800} color={TEXT} opacity={win(T, t.evidence, 0.7)} spacing={1}>
            evidence
          </Txt>
          <rect x={120} y={296} width={1040} height={84} rx={18} fill={`url(#${ID}-panel)`} stroke="#3a475e" strokeWidth={1.5} />
          <HitChip x={186} y={338} hits={83} w={78} h={42} size={26} />
          <Txt x={262} y={339} size={32} font={mono} weight={600} color={MUTED} anchor="start" halo={false}>
            41
          </Txt>
          <Txt x={318} y={339} size={34} font={mono} weight={600} color={TEXT} anchor="start" halo={false}>
            fn evict_oldest(&amp;mut self) {'{'}
          </Txt>
          <Pin id={ID} x={940} y={330} s={1.1} label="event 5120" labelSize={28} pulse={T > t.evidence && T < t.end - 1.6 ? ((T - t.evidence) % 2.4) / 2.4 : 0} />
          <FilmStrip x0={140} x1={1140} y={392} h={12} scroll={-T * 0.8} color={AMBERL} opacity={0.7} />
          <rect x={640 - 230} y={424} width={460} height={60} rx={14} fill="#2a1d04" stroke={AMBER} strokeWidth={2.5} />
          <Txt x={640} y={455} size={32} font={mono} weight={800} color={AMBERL} halo={false}>
            rr replay -g 5120
          </Txt>
          <Txt x={640} y={210} size={26} weight={600} color={MUTED} opacity={win(T, t.interrogable - 0.2, 0.6)}>
            you can ask it questions
          </Txt>
        </g>
      )}
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
