// Replay QA, chapter 3: the tape of run-001 is re-read, unrolled into a 12 × 4 grid of moments, and one burning network cell becomes a pinned bug.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Agent,
  Backdrop,
  CARD,
  CardBody,
  DIM,
  HALO,
  INK,
  Playhead,
  RED,
  SOFT,
  StatusChip,
  TAPE,
  TAPE_HI,
  Tape,
  Thread,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  tapeTicks,
  tapeX,
  ui,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'replay-qa-3';

// ── the tape of run-001 (the same marks as chapter 2) ─────────────────────
const TICKS = tapeTicks(2024, 3, 120).filter((t) => t.row !== 1);
const NET_U = [0.05, 0.11, 0.19, 0.26, 0.33, 0.4, 0.47, 0.53, 0.62, 0.71, 0.79, 0.86, 0.885];
const FAIL_U = 0.92;
const PIN_U = 221 / 240; // 3m41s of 4m00s
const T0 = { x: 160, y: 150, w: 1000, h: 110 };
const T2 = { x: 160, y: 120, w: 1000, h: 76 };
const PIN_X = tapeX(T2.x, T2.w, T2.h, PIN_U);

// ── the grid: 12 slices of 20 s × 4 kinds of event ────────────────────────
const G = { x: 230, y: 140, w: 960, h: 288 };
const COLS = 12;
const ROWS = 4;
const CW = G.w / COLS;
const RH = G.h / ROWS;
const ROW_NAMES = ['page changes', 'network', 'console', 'errors'];
// a sketch of how busy each slice was (not measured)
const HEAT = [
  [0.5, 0.72, 0.35, 0.3, 0.66, 0.4, 0.25, 0.5, 0.45, 0.3, 0.55, 0.4],
  [0.42, 0.5, 0.2, 0.25, 0.45, 0.2, 0.15, 0.3, 0.25, 0.2, 0.35, 0.45],
  [0.2, 0.25, 0.1, 0.1, 0.22, 0.1, 0.05, 0.15, 0.1, 0.1, 0.2, 0.3],
  [0, 0.05, 0, 0, 0.05, 0, 0, 0, 0, 0, 0.05, 0.22],
];
const HOT = { r: 1, c: 11 };
const cellX = (c: number) => G.x + c * CW;
const cellY = (r: number) => G.y + r * RH;
function heatColor(h: number): string {
  if (h < 0.6) return mix('#1b2136', '#5b4bc4', h / 0.6);
  if (h < 0.85) return mix('#5b4bc4', AMBER, (h - 0.6) / 0.25);
  return mix(AMBER, RED, (h - 0.85) / 0.15);
}

// ── the memory: two lines of word-bars that crumble ───────────────────────
const MEMO = { x: 430, y: 300, w: 420, h: 170 };
const BARS: { x: number; y: number; w: number }[] = [];
{
  const ws = [[90, 60, 120, 70], [70, 110, 50, 95]];
  ws.forEach((row, r) => {
    let x = MEMO.x + 34;
    for (const w of row) {
      BARS.push({ x, y: MEMO.y + 92 + r * 44, w });
      x += w + 16;
    }
  });
}
const rand = mulberry32(33);
const CRUMBS = BARS.flatMap((b, bi) =>
  Array.from({ length: 6 }, (_, k) => ({ bi, x: b.x + (b.w / 6) * k, w: b.w / 6 - 2, vx: (rand() - 0.5) * 80, vy: 40 + rand() * 90, delay: rand() * 0.4 })),
);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const turn = ch('turn');
  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const tapeIn = ch('tapeIn');
  tl.tween(tapeIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const remains = ch('remains');
  tl.tween(remains, 1, { at: voice.on(0, 'tape'), dur: 0.6, ease: ease.enter });
  tl.tween(remains, 0.35, { at: voice.on(0, 'tape') + 1.2, dur: 1.2, ease: ease.move });
  tl.tween(remains, 0, { at: voice.at(3) - 0.4, dur: 0.4, ease: ease.move });
  const q = ch('q');
  tl.tween(q, 1, { at: voice.on(0, 'what actually'), dur: 0.6, ease: ease.pop });
  tl.tween(q, 0, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.move });

  // line 1: the memory
  const memo = ch('memo');
  tl.tween(memo, 1, { at: voice.on(1, 'tell'), dur: 0.6, ease: ease.enter });
  const summary = ch('summary');
  tl.tween(summary, 1, { at: voice.on(1, 'summary'), dur: 0.8, ease: ease.move });
  const crumble = ch('crumble');
  tl.tween(crumble, 1, { at: voice.on(1, 'details'), dur: 1.6, ease: ease.linear });
  const lost = ch('lost');
  tl.tween(lost, 1, { at: voice.on(1, 'go to die'), dur: 0.5, ease: ease.enter });
  const memoOut = ch('memoOut');
  tl.tween(memoOut, 1, { at: voice.at(2) + 0.2, dur: 0.6, ease: ease.move });

  // line 2: back in the machine; re-read
  const machine = ch('machine');
  tl.tween(machine, 1, { at: voice.on(2, 'puts'), dur: 1.0, ease: ease.move });
  const reread = ch('reread');
  tl.tween(reread, 1, { at: voice.on(2, 're-reads'), dur: 0.5, ease: ease.enter });
  const step = ch('step');
  tl.tween(step, 6, { at: voice.on(2, 're-reads'), dur: voice.end(2) + 0.6 - voice.on(2, 're-reads'), ease: ease.linear });
  const out2 = ch('out2');
  tl.tween(out2, 1, { at: voice.at(3) - 0.2, dur: 0.6, ease: ease.move });

  // line 3: slice and sort
  const unroll = ch('unroll');
  tl.tween(unroll, 1, { at: voice.at(3), dur: 1.2, ease: ease.move });
  const cuts = ch('cuts');
  tl.tween(cuts, 1, { at: voice.on(3, 'Slice'), dur: 1.6, ease: ease.linear });
  const sliceNote = ch('sliceNote');
  tl.tween(sliceNote, 1, { at: voice.on(3, 'session'), dur: 0.5, ease: ease.enter });
  tl.tween(sliceNote, 0, { at: voice.at(4) + 0.3, dur: 0.5, ease: ease.move });
  const rows = [ch('row0'), ch('row1'), ch('row2'), ch('row3')];
  tl.tween(rows[0], 1, { at: voice.on(3, 'changes'), dur: 0.5, ease: ease.enter });
  tl.tween(rows[1], 1, { at: voice.on(3, 'network'), dur: 0.5, ease: ease.enter });
  tl.tween(rows[2], 1, { at: voice.on(3, 'console'), dur: 0.5, ease: ease.enter });
  tl.tween(rows[3], 1, { at: voice.on(3, 'errors') - 0.05, dur: 0.5, ease: ease.enter });

  // line 4: heat
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: voice.on(4, 'playhead'), dur: voice.on(4, 'quiet') + 0.6 - voice.on(4, 'playhead'), ease: ease.linear });
  const sketch = ch('sketch');
  tl.tween(sketch, 1, { at: voice.on(4, 'heat'), dur: 0.5, ease: ease.enter });
  const busy = ch('busy');
  tl.tween(busy, 1, { at: voice.on(4, 'busy'), dur: 0.5, ease: ease.enter });
  const quiet = ch('quiet');
  tl.tween(quiet, 1, { at: voice.on(4, 'quiet'), dur: 0.5, ease: ease.enter });
  const ordinary = ch('ordinary');
  tl.tween(ordinary, 1, { at: voice.on(4, 'Most'), dur: 1.0, ease: ease.move });
  const bqOut = ch('bqOut');
  tl.tween(bqOut, 1, { at: voice.on(5, 'near') , dur: 0.5, ease: ease.move });

  // line 5: one cell burns
  const spot = ch('spot');
  tl.tween(spot, 1, { at: voice.on(5, 'near'), dur: 1.0, ease: ease.move });
  const burn = ch('burn');
  tl.tween(burn, 1, { at: voice.on(5, 'one network'), dur: 1.6, ease: ease.move });
  const hotter = ch('hotter');
  tl.tween(hotter, 1, { at: voice.on(5, 'burning'), dur: 0.5, ease: ease.enter });

  // line 6: ask the recording
  const fold = ch('fold');
  tl.tween(fold, 1, { at: voice.on(6, 'asks'), dur: 1.3, ease: ease.move });
  const reqHead = ch('reqHead');
  tl.tween(reqHead, 1, { at: voice.on(6, 'this request'), dur: 0.4, ease: ease.enter });
  const resHead = ch('resHead');
  tl.tween(resHead, 1, { at: voice.on(6, 'came back'), dur: 0.4, ease: ease.enter });
  const post = ch('post');
  tl.tween(post, 1, { at: voice.on(6, 'request#2'), dur: 1.2, ease: ease.linear });
  const status = ch('status');
  tl.tween(status, 1, { at: voice.on(6, 'Status'), dur: 0.5, ease: ease.pop });
  const hbt = ch('hbt');
  tl.tween(hbt, 1, { at: voice.on(6, 'five') + 0.2, dur: 0.5, ease: ease.enter });

  // line 7: the point link
  const pin = ch('pin');
  tl.tween(pin, 1, { at: voice.on(7, 'That moment') + 0.1, dur: 0.9, ease: ease.move });
  const link = ch('link');
  tl.tween(link, 1, { at: voice.on(7, 'point link'), dur: 0.9, ease: ease.move });
  const at341 = ch('at341');
  tl.tween(at341, 1, { at: voice.on(7, 'address'), dur: 0.5, ease: ease.enter });
  const cursor = ch('cursor');
  tl.tween(cursor, 1, { at: voice.on(7, 'human') - 0.6, dur: voice.on(7, 'click') + 0.1 - (voice.on(7, 'human') - 0.6), ease: ease.move });
  const playOn = ch('playOn');
  tl.tween(playOn, 1, { at: voice.on(7, 'human'), dur: 0.4, ease: ease.enter });
  const jump = ch('jump');
  tl.tween(jump, 1, { at: voice.on(7, 'land'), dur: 0.5, ease: ease.move });
  const out7 = ch('out7');
  tl.tween(out7, 1, { at: voice.at(8) + 0.8, dur: 0.6, ease: ease.move });

  // line 8: only now, a bug
  const becomes = ch('becomes');
  tl.tween(becomes, 1, { at: voice.on(8, 'only'), dur: 1.0, ease: ease.move });
  const crit = ch('crit');
  tl.tween(crit, 1, { at: voice.on(8, 'critical'), dur: 0.45, ease: ease.pop });
  const title = ch('title');
  tl.tween(title, 1, { at: voice.on(8, 'checkout'), dur: voice.after(8, 'submission') - voice.on(8, 'checkout'), ease: ease.linear });
  const ids = ch('ids');
  tl.tween(ids, 1, { at: voice.on(8, 'anchored'), dur: 0.5, ease: ease.enter });
  const anchor = ch('anchor');
  tl.tween(anchor, 1, { at: voice.on(8, 'anchored'), dur: 0.8, ease: ease.draw });

  // line 9: no recollection needed
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(9, 'never'), dur: 0.6, ease: ease.enter });
  const cross = ch('cross');
  tl.tween(cross, 1, { at: voice.on(9, 'recollection'), dur: 0.5, ease: ease.draw });
  tl.tween(ghost, 0, { at: voice.on(9, 'Every fact') - 0.2, dur: 0.5, ease: ease.move });
  const facts = ch('facts');
  tl.tween(facts, 1, { at: voice.on(9, 'Every fact'), dur: 1.1, ease: ease.draw });
  const factLabel = ch('factLabel');
  tl.tween(factLabel, 1, { at: voice.on(9, 'Every fact'), dur: 0.5, ease: ease.enter });
  const judge = ch('judge');
  tl.tween(judge, 1, { at: voice.on(9, 'tape') + 0.3, dur: 0.5, ease: ease.enter });

  return {
    tl, turn, tapeIn, remains, q, memo, summary, crumble, lost, memoOut, machine, reread, step, out2, unroll, cuts, sliceNote,
    rows, sweep, sketch, busy, quiet, ordinary, bqOut, spot, burn, hotter, fold, reqHead, resHead, post, status, hbt,
    pin, link, at341, cursor, playOn, jump, out7, becomes, crit, title, ids, anchor, ghost, cross, facts, factLabel, judge,
  };
}
const scene = buildScene();

/** Network chips and the 500, on a tape of any size. */
function TapeMarks({ x, y, w, h, opacity, show500 }: { x: number; y: number; w: number; h: number; opacity: number; show500: number }) {
  if (opacity <= 0.002) return null;
  const k = h / 108;
  const pad = h * 0.14;
  const ry = y + pad + ((h - pad * 2) / 3) * 1.5;
  return (
    <g opacity={opacity}>
      {NET_U.map((u) => (
        <rect key={u} x={tapeX(x, w, h, u) - 9 * k} y={ry - 7 * k} width={18 * k} height={14 * k} rx={5 * k} fill="#f5f3ff" stroke="#2e1f63" strokeWidth={1.5} />
      ))}
      <StatusChip x={tapeX(x, w, h, FAIL_U)} y={y + h / 2} code="500" size={38 * k} opacity={show500} />
    </g>
  );
}

const TITLE = 'Checkout fails: 500 on payment';
const CARD_R = { x: 640, y: 252, w: 560, h: 232 };
const PANEL_R = { x: 330, y: 252, w: 620, h: 220 };

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const turn = g(scene.turn) * voice.duration;
  const unroll = smooth(g(scene.unroll));
  const fold = smooth(g(scene.fold));
  const machine = smooth(g(scene.machine));
  const out2 = g(scene.out2);
  const sweep = g(scene.sweep);
  const burn = g(scene.burn);
  const ordinary = g(scene.ordinary);
  const becomes = smooth(g(scene.becomes));

  // the tape's frame: tape → grid → tape again
  const tRect = fold > 0
    ? { x: lerp(G.x, T2.x, fold), y: lerp(G.y, T2.y, fold), w: lerp(G.w, T2.w, fold), h: lerp(G.h, T2.h, fold) }
    : { x: lerp(T0.x, G.x, unroll), y: lerp(T0.y, G.y, unroll), w: lerp(T0.w, G.w, unroll), h: lerp(T0.h, G.h, unroll) };
  const gridness = fold > 0 ? 1 - fold : unroll; // 0 = a tape, 1 = the grid
  const tapeOp = 1 - clamp01(gridness * 1.6);

  // memo
  const memo = g(scene.memo) * (1 - g(scene.memoOut));
  const sum = smooth(g(scene.summary));
  const memoK = lerp(1, 0.62, sum);
  const mcx = MEMO.x + MEMO.w / 2;
  const mcy = MEMO.y + MEMO.h / 2;
  const crumble = g(scene.crumble);

  // the playhead
  const stepU = g(scene.step);
  const stepPos = ((Math.floor(stepU) + smooth(stepU - Math.floor(stepU))) / 6) * 0.15;
  const jump = smooth(g(scene.jump));

  // cells
  const cells = [];
  if (gridness > 0.02) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const isHot = r === HOT.r && c === HOT.c;
        if (isHot && fold > 0) continue;
        const passed = clamp01((sweep * COLS - c - 0.2) / 0.6);
        let h = HEAT[r][c] * passed;
        if (!isHot) h *= 1 - 0.35 * ordinary;
        if (isHot) h = lerp(h, 1, burn);
        const fill = passed > 0 || isHot ? heatColor(h) : '#151a2c';
        cells.push(
          <rect key={`${r}-${c}`} x={cellX(c) + 3} y={cellY(r) + 3} width={CW - 6} height={RH - 6} rx={8} fill={fill} opacity={clamp01(gridness * 1.5) * clamp01(g(scene.rows[r]) * 1.2 + 0.25)} />,
        );
      }
    }
  }
  // the hot cell, which opens into the panel and then becomes the bug card
  const hotFrom = { x: cellX(HOT.c) + 3, y: cellY(HOT.r) + 3, w: CW - 6, h: RH - 6 };
  const open = smooth(clamp01(fold * 1.2));
  let hot = {
    x: lerp(hotFrom.x, PANEL_R.x, open),
    y: lerp(hotFrom.y, PANEL_R.y, open),
    w: lerp(hotFrom.w, PANEL_R.w, open),
    h: lerp(hotFrom.h, PANEL_R.h, open),
  };
  if (becomes > 0) {
    hot = { x: lerp(hot.x, CARD_R.x, becomes), y: lerp(hot.y, CARD_R.y, becomes), w: lerp(hot.w, CARD_R.w, becomes), h: lerp(hot.h, CARD_R.h, becomes) };
  }
  const pulse = 0.5 + 0.5 * Math.sin(turn * 5);
  const panelText = clamp01((open - 0.7) / 0.3) * (1 - clamp01(becomes * 2));

  // pin
  const pinU = smooth(g(scene.pin));
  const pinFrom = { x: PANEL_R.x + PANEL_R.w - 30, y: PANEL_R.y + 10 };
  const pinX = lerp(pinFrom.x, PIN_X, pinU);
  const pinY = lerp(pinFrom.y, T2.y - 26, pinU) - Math.sin(Math.PI * pinU) * 60;
  const linkU = smooth(g(scene.link));
  const out7 = 1 - g(scene.out7);
  const cur = smooth(g(scene.cursor));
  const curX = lerp(560, 760, cur);
  const curY = lerp(420, 100, cur);
  const clickAge = g(scene.cursor) >= 1 ? clamp01(g(scene.jump) * 2) : 0;

  const titleN = Math.round(TITLE.length * g(scene.title));
  const facts = g(scene.facts);
  const glint = (turn * 0.16) % 1;

  return (
    <>
      <Backdrop id={ID} cx={660} cy={300} />

      {/* the machine the tape goes back into */}
      {machine > 0 && (
        <g opacity={(1 - out2) * Math.min(1, machine * 1.5)} transform={`translate(0,${(1 - machine) * -90})`}>
          <rect x={T0.x - 36} y={T0.y - 58} width={T0.w + 72} height={T0.h + 100} rx={30} fill="#141127" stroke={TAPE} strokeOpacity={0.7} strokeWidth={3} />
          <rect x={T0.x - 20} y={T0.y - 8} width={T0.w + 40} height={T0.h + 16} rx={(T0.h + 16) / 2} fill="#07060f" />
          <Txt x={T0.x - 10} y={T0.y - 20} size={28} color={TAPE} weight={800}>
            Replay
          </Txt>
        </g>
      )}

      {/* the tape (and the grid it unrolls into) */}
      {gridness < 1 && tapeOp > 0 && (
        <g opacity={tapeOp}>
          <Tape id={`${ID}-tape`} x={tRect.x} y={tRect.y} w={tRect.w} h={tRect.h} ticks={TICKS} fill={1} glow={fold > 0.9 ? 0.4 : g(scene.remains)} opacity={g(scene.tapeIn)} />
          <TapeMarks x={tRect.x} y={tRect.y} w={tRect.w} h={tRect.h} opacity={g(scene.tapeIn)} show500={1} />
          {(fold >= 1 || unroll === 0) && <rect x={tapeX(tRect.x, tRect.w, tRect.h, glint) - 24} y={tRect.y + 4} width={48} height={tRect.h - 8} rx={16} fill="#fff" opacity={0.1 * bump(glint)} />}
        </g>
      )}
      {gridness > 0.02 && (
        <g>
          <rect x={tRect.x} y={tRect.y} width={tRect.w} height={tRect.h} rx={lerp(T0.h / 2, 16, gridness)} fill={mix('#6d5bd0', '#0f1324', clamp01(gridness * 1.4))} stroke={TAPE} strokeOpacity={0.6} strokeWidth={2.5} opacity={clamp01(gridness * 2)} />
          {cells}
          {/* the cuts */}
          {gridness > 0.6 &&
            Array.from({ length: COLS - 1 }, (_, i) => {
              const u = clamp01(g(scene.cuts) * (COLS + 2) - i) * (fold > 0 ? 1 - fold : 1);
              if (u <= 0) return null;
              const x = cellX(i + 1);
              return <line key={i} x1={x} y1={G.y} x2={x} y2={G.y + G.h * u} stroke={TAPE_HI} strokeOpacity={0.55} strokeWidth={2} />;
            })}
        </g>
      )}
      {/* slice labels and row names */}
      {gridness > 0.6 &&
        Array.from({ length: COLS }, (_, i) => (i % 2 === 1 && i !== 11 ? null : (
          <Txt key={i} x={cellX(i) + CW / 2} y={G.y - 14} size={20} anchor="middle" color={i === 11 && burn > 0.3 ? AMBER : SOFT} weight={500} opacity={clamp01(g(scene.cuts) * (COLS + 2) - i) * (1 - fold * 2)}>
            {`${i * 20}s`}
          </Txt>
        )))}
      {ROW_NAMES.map((n, r) => (
        <Txt key={n} x={G.x - 14} y={cellY(r) + RH / 2 + 8} size={24} anchor="end" color={r === HOT.r && burn > 0.3 ? AMBER : SOFT} weight={600} opacity={g(scene.rows[r]) * (1 - clamp01(fold * 2))}>
          {n}
        </Txt>
      ))}
      <Txt x={G.x + G.w / 2} y={86} size={30} anchor="middle" weight={700} opacity={g(scene.sliceNote)}>
        12 slices × 20 s = 240 s
      </Txt>
      <Txt x={G.x + G.w} y={86} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.sliceNote)}>
        an example
      </Txt>

      {/* line 4: the sweep */}
      <Playhead x={G.x + G.w * sweep} y1={G.y - 4} y2={G.y + G.h + 8} opacity={sweep > 0 && sweep < 1 ? 1 : 0} />
      <Txt x={cellX(1) + CW / 2} y={96} size={30} anchor="middle" color={AMBER} weight={700} opacity={g(scene.busy) * (1 - g(scene.bqOut))}>
        busy
      </Txt>
      <Txt x={cellX(6) + CW / 2} y={96} size={30} anchor="middle" color={SOFT} weight={700} opacity={g(scene.quiet) * (1 - g(scene.bqOut))}>
        quiet
      </Txt>
      <Txt x={G.x + G.w} y={G.y + G.h + 36} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.sketch) * (1 - clamp01(fold * 2))}>
        heat: a sketch, not data
      </Txt>

      {/* line 5: the hot cell */}
      {g(scene.spot) > 0 && fold < 1 && (
        <circle cx={cellX(HOT.c) + CW / 2} cy={cellY(HOT.r) + RH / 2} r={lerp(40, 120, g(scene.spot))} fill={AMBER} opacity={0.1 * g(scene.spot) * (1 - fold)} />
      )}
      {burn > 0 && fold === 0 && (
        <rect x={hotFrom.x - 6 - pulse * 6} y={hotFrom.y - 6 - pulse * 6} width={hotFrom.w + 12 + pulse * 12} height={hotFrom.h + 12 + pulse * 12} rx={12} fill="none" stroke={RED} strokeWidth={3} opacity={burn * (1 - pulse * 0.6)} />
      )}
      <Txt x={G.x + G.w} y={96} size={30} anchor="end" color={RED} weight={700} opacity={g(scene.hotter) * (1 - clamp01(fold * 2))}>
        one cell much hotter
      </Txt>

      {/* line 6-8: the hot cell opens into the request, then becomes the bug */}
      {(fold > 0 || becomes > 0) && (
        <g>
          {becomes > 0.02 ? (
            <CardBody id={`${ID}-bug`} x={hot.x} y={hot.y} w={hot.w} h={hot.h} rim={mix(RED, CARD, becomes)} glow={becomes} />
          ) : (
            <rect x={hot.x} y={hot.y} width={hot.w} height={hot.h} rx={lerp(8, 20, open)} fill={mix(RED, '#151a2b', open)} stroke={RED} strokeWidth={3} strokeDasharray={open > 0.9 ? '12 8' : undefined} />
          )}
          <Txt x={PANEL_R.x + 30} y={PANEL_R.y + 44} size={22} color={DIM} weight={600} opacity={panelText * g(scene.reqHead)}>
            request
          </Txt>
          <Txt x={PANEL_R.x + 30} y={PANEL_R.y + 88} size={34} family={mono} weight={700} opacity={panelText}>
            {'POST /api/payment'.slice(0, Math.round(17 * g(scene.post)))}
          </Txt>
          <Txt x={PANEL_R.x + 30} y={PANEL_R.y + 136} size={22} color={DIM} weight={600} opacity={panelText * g(scene.resHead)}>
            response
          </Txt>
          <Txt x={PANEL_R.x + 30} y={PANEL_R.y + 192} size={34} weight={700} opacity={panelText * g(scene.status)}>
            status <tspan fill={RED} fontSize={56} fontWeight={800}>500</tspan>
          </Txt>
          <Txt x={PANEL_R.x + PANEL_R.w - 28} y={PANEL_R.y + 188} size={22} anchor="end" color={SOFT} weight={500} opacity={panelText * g(scene.hbt)}>
            headers · body · timing
          </Txt>
          {/* the bug */}
          {g(scene.crit) > 0 && (
            <g transform={`translate(${CARD_R.x + 96},${CARD_R.y + 48}) scale(${lerp(0.6, 1, g(scene.crit))})`} opacity={Math.min(1, g(scene.crit) * 2)}>
              <rect x={-70} y={-22} width={140} height={44} rx={22} fill={RED} />
              <text x={0} y={9} fontSize={24} fontWeight={800} fontFamily={ui} fill="#1a0b0b" textAnchor="middle">
                critical
              </text>
            </g>
          )}
          <Txt x={CARD_R.x + 28} y={CARD_R.y + 118} size={30} weight={700} opacity={becomes}>
            {TITLE.slice(0, titleN)}
          </Txt>
          <Txt x={CARD_R.x + 28} y={CARD_R.y + 196} size={22} family={mono} color={TAPE} weight={600} opacity={g(scene.ids)}>
            bug-001 · run-001 · rec b5f2a3c1…
          </Txt>
        </g>
      )}

      {/* line 7: the pin and the point link */}
      {g(scene.pin) > 0 && (
        <g>
          {pinU >= 1 && <line x1={PIN_X} y1={T2.y - 14} x2={PIN_X} y2={T2.y + T2.h + 4} stroke={INK} strokeWidth={3} />}
          <circle cx={pinX} cy={pinY} r={15} fill={RED} stroke={HALO} strokeWidth={3} />
          <circle cx={pinX - 4} cy={pinY - 4} r={4} fill="#fff" opacity={0.6} />
        </g>
      )}
      {linkU > 0 && out7 > 0 && (
        <g opacity={out7}>
          <rect x={PIN_X - 28 - 560 * linkU} y={T2.y - 48} width={560 * linkU} height={44} rx={22} fill="#141a2a" stroke={TAPE} strokeWidth={2.5} />
          <Txt x={PIN_X - 48} y={T2.y - 17} size={24} anchor="end" color={INK} weight={600} opacity={clamp01(linkU * 2 - 1)}>
            point link = an address to one moment
          </Txt>
        </g>
      )}
      <Txt x={PIN_X + 50} y={T2.y + T2.h + 36} size={24} anchor="end" color={SOFT} weight={500} opacity={g(scene.at341) * out7}>
        3m41s into the run (an example)
      </Txt>
      {g(scene.cursor) > 0 && out7 > 0 && (
        <g opacity={out7}>
          {clickAge > 0 && clickAge < 1 && <circle cx={curX} cy={curY} r={10 + 26 * clickAge} fill="none" stroke={INK} strokeWidth={3} opacity={1 - clickAge} />}
          <path d={`M${curX},${curY} l0,30 l8,-8 l7,15 l6,-3 l-7,-15 l12,0 Z`} fill={INK} stroke={HALO} strokeWidth={2} />
        </g>
      )}
      <Playhead x={tapeX(T2.x, T2.w, T2.h, lerp(0.3, PIN_U, jump))} y1={T2.y - 4} y2={T2.y + T2.h + 6} color={TAPE_HI} opacity={g(scene.playOn) * out7} />

      {/* line 0-2: before the grid */}
      <Agent x={80} y={190} s={1} opacity={1 - clamp01(unroll * 2)} />
      <Txt x={T0.x + T0.w} y={T0.y - 20} size={24} anchor="end" family={mono} color={TAPE} weight={600} opacity={g(scene.tapeIn) * (1 - clamp01(unroll * 2))}>
        recording b5f2a3c1…
      </Txt>
      {g(scene.q) > 0 && (
        <g opacity={g(scene.q)}>
          <Txt x={640} y={340} size={40} anchor="middle" weight={700}>
            what happened in there?
          </Txt>
          <Txt x={640} y={480} size={130} anchor="middle" weight={800} color={TAPE} opacity={0.75 + 0.25 * Math.sin(turn * 3)}>
            ?
          </Txt>
        </g>
      )}
      {memo > 0 && (
        <g opacity={memo} transform={`translate(${mcx},${mcy}) scale(${memoK}) translate(${-mcx},${-mcy})`}>
          <rect x={MEMO.x} y={MEMO.y} width={MEMO.w} height={MEMO.h} rx={18} fill="#1a1f2e" stroke={DIM} strokeWidth={2.5} strokeDasharray={crumble > 0 ? '10 8' : undefined} />
          <Txt x={MEMO.x + 30} y={MEMO.y + 48} size={28} color={SOFT} weight={600} opacity={1 - clamp01(sum * 3)}>
            the agent's memory
          </Txt>
          {crumble <= 0
            ? BARS.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={16} rx={8} fill="#64748b" opacity={0.75} />)
            : CRUMBS.map((c, i) => {
                const a = clamp01((crumble - c.delay) / 0.6);
                const tt = a * 1.4;
                return (
                  <rect key={i} x={c.x + c.vx * tt} y={BARS[c.bi].y + c.vy * tt + 160 * tt * tt} width={c.w} height={16} rx={4} fill="#64748b" opacity={0.75 * (1 - a)} />
                );
              })}
        </g>
      )}
      <Txt x={640} y={318} size={30} anchor="middle" weight={700} opacity={g(scene.summary) * memo}>
        memory = a summary
      </Txt>
      <Txt x={640} y={474} size={30} anchor="middle" color={RED} weight={700} opacity={g(scene.lost) * memo}>
        details lost
      </Txt>
      {/* line 2 */}
      <Playhead x={tapeX(T0.x, T0.w, T0.h, stepPos)} y1={T0.y - 6} y2={T0.y + T0.h + 8} color={INK} opacity={g(scene.reread) * (1 - out2)} />
      <Txt x={640} y={360} size={34} anchor="middle" weight={700} opacity={g(scene.reread) * (1 - out2)}>
        re-read the recording
      </Txt>

      {/* line 8: the anchor thread */}
      <Thread a={[PIN_X, CARD_R.y + 2]} b={[PIN_X, T2.y + T2.h + 2]} grow={g(scene.anchor)} bend={0} width={3.5} />

      {/* line 9: no memory needed; every fact off the tape */}
      {g(scene.ghost) > 0 && (
        <g opacity={g(scene.ghost)}>
          <rect x={80} y={290} width={300} height={130} rx={16} fill="#1a1f2e" stroke={DIM} strokeWidth={2.5} />
          <Txt x={104} y={334} size={24} color={SOFT} weight={600}>
            the agent's memory
          </Txt>
          {[0, 1].map((r) => (
            <rect key={r} x={104} y={358 + r * 30} width={r ? 170 : 230} height={14} rx={7} fill="#64748b" opacity={0.7} />
          ))}
          <path d={`M90,300 L370,410 M370,300 L90,410`} stroke={RED} strokeWidth={6} strokeLinecap="round" strokeDasharray="400" strokeDashoffset={400 * (1 - g(scene.cross))} />
        </g>
      )}
      {[
        { y: CARD_R.y + 48, u: 0.36 },
        { y: CARD_R.y + 108, u: 0.24 },
        { y: CARD_R.y + 190, u: 0.12 },
      ].map((f, i) => (
        <Thread key={i} a={[CARD_R.x - 2, f.y]} b={[tapeX(T2.x, T2.w, T2.h, f.u), T2.y + T2.h + 2]} grow={clamp01(facts * 1.5 - i * 0.25)} bend={-0.18} width={3} />
      ))}
      <Txt x={90} y={330} size={30} color={TAPE} weight={700} opacity={g(scene.factLabel)}>
        every fact came
      </Txt>
      <Txt x={90} y={368} size={30} color={TAPE} weight={700} opacity={g(scene.factLabel)}>
        off the tape
      </Txt>
      <Txt x={90} y={434} size={24} color={SOFT} weight={600} opacity={g(scene.judge)}>
        judge model:
      </Txt>
      <Txt x={90} y={466} size={24} color={SOFT} weight={600} opacity={g(scene.judge)}>
        does the evidence support it?
      </Txt>
    </>
  );
}
export const vizScene = () => scene;
