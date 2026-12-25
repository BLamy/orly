// The Routing Harness, chapter 2: one tall trace, checked for copies, rebuilt and checked by rules, sorted into
// complete, recoverable and quarantined, judged six ways, and folded into a quality record that keeps what is unknown.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Cell,
  Chip,
  DIM,
  Glow,
  Head,
  INK,
  KIND_COLOR,
  KIND_WORD,
  RIGHT,
  SOFT,
  Strike,
  Txt,
  WRONG,
  YELLOW,
  bump,
  chipWidth,
  clamp01,
  lerp,
  mix,
  run,
  smooth,
  stag,
  vis,
} from './cast';
import type { Kind, Verdict } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'neohorse-routing-harness-2';
const on = voice.on;

// ── the trace ──
const TAPE: Kind[] = ['request', 'reasoning', 'tool', 'result', 'tool', 'reasoning', 'answer', 'end'];
const CLEAN_TAIL: Kind[] = ['answer', 'end']; // cells 4 and 5 once the clean trace returns
const CELL_H = 42;
const PITCH = 48;

// line 1: copies
const COPY_X = [530, 710, 890];
const COPY_W = 140;
const SHELF = { x: 990, y: 105, w: 220, h: 400 };

// line 4: bins
const BIN_X = [760, 950, 1140];
const BIN_W = 170;
const BIN_TOP = 205;
const BIN_BOT = 470;
const BIN_C = [RIGHT, YELLOW, WRONG];
const BIN_NAME = ['complete', 'recoverable', 'quarantined'];
const MINI: Kind[][] = [
  ['request', 'reasoning', 'tool', 'result', 'answer', 'end'],
  ['request', 'reasoning', 'tool', 'result', 'tool', 'reasoning'],
  ['request', 'tool', 'reasoning', 'tool', 'result', 'answer'],
];

// line 6: six judges
const JUDGES = [
  { name: 'goal', q: 'did it get there?', x: 380, y: 175, v: 'PASS' as Verdict },
  { name: 'instructions', q: 'did it do what was asked?', x: 380, y: 310, v: 'PASS' as Verdict },
  { name: 'tools', q: 'did it use tools well?', x: 380, y: 445, v: 'WARN' as Verdict },
  { name: 'evidence', q: 'does the answer match what it saw?', x: 900, y: 175, v: 'NOT EVALUATED' as Verdict },
  { name: 'recovery', q: 'did it fix its errors?', x: 900, y: 310, v: 'FAIL' as Verdict },
  { name: 'termination', q: 'did it stop properly?', x: 900, y: 445, v: 'PASS' as Verdict },
];

// line 8: subscene tags
const TAGS = [
  { name: 'scene', how: 'rule', conf: 0.9, y: 175 },
  { name: 'goal', how: 'judge', conf: 0.6, y: 300 },
  { name: 'outcome', how: 'rule', conf: 0.8, y: 425 },
];
const TAG_X = 560;
const TAG_W = 640;

// line 9: the card
const CARD = { x: 80, y: 135, w: 780, h: 350 };
const CHIP_SIZE = 20;
const chipRow = (() => {
  const ws = JUDGES.map((j) => chipWidth(j.v, CHIP_SIZE));
  const total = ws.reduce((a, b) => a + b, 0) + 10 * (ws.length - 1);
  let x = CARD.x + CARD.w / 2 - total / 2;
  return ws.map((w) => {
    const c = x + w / 2;
    x += w + 10;
    return c;
  });
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // the column's place
  const col = tl.channel('col', [420, 105, 230] as number[]); // centre x, top y, width
  tl.tween(col, [300, 105, 230], { at: voice.at(1), dur: 0.9, ease: ease.move });
  tl.tween(col, [560, 105, 230], { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(col, [260, 105, 230], { at: voice.end(3) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(col, [640, 160, 230], { at: voice.at(6), dur: 1.1, ease: ease.move });
  tl.tween(col, [330, 160, 230], { at: voice.at(8), dur: 1.0, ease: ease.move });
  const grow = run(tl, 'grow', 0, 1.1, ease.enter);
  const rich = run(tl, 'rich', on(0, 'rich'), 1.0, ease.linear);

  // line 0: recorded ≠ reliable
  const wRec = vis(tl, 'wRec', on(0, 'recorded'), voice.end(0) + 0.4, 0.5, 0.6);
  const wEq = vis(tl, 'wEq', on(0, 'rich#2'), voice.end(0) + 0.4, 0.4, 0.6);
  const slash = run(tl, 'slash', on(0, 'not'), 0.45, ease.move);
  const wRel = vis(tl, 'wRel', on(0, 'reliable'), voice.end(0) + 0.4, 0.5, 0.6);

  // line 1: copies and the test shelf
  const copies = run(tl, 'copies', on(1, 'exact'), 0.9, ease.move);
  const lblExact = vis(tl, 'lblExact', on(1, 'exact'), undefined, 0.5);
  const lblNear = vis(tl, 'lblNear', on(1, 'near'), undefined, 0.5);
  const fall0 = run(tl, 'fall0', on(1, 'fall'), 1.0, ease.move);
  const fall1 = run(tl, 'fall1', on(1, 'fall') + 0.35, 1.0, ease.move);
  const shelf = vis(tl, 'shelf', on(1, 'matching'), voice.end(1) + 0.35, 0.6, 0.7);
  const toShelf = run(tl, 'toShelf', on(1, 'evaluation'), 0.9, ease.move);
  const training = vis(tl, 'training', on(1, 'training'), voice.end(1) + 0.35, 0.5, 0.6);
  const gap = vis(tl, 'gap', on(1, 'disjoint'), voice.end(1) + 0.35, 0.5, 0.6);

  // line 2: rebuilt in order
  const nums = vis(tl, 'nums', on(2, 'structural'), voice.at(3), 1.2, 0.5);
  const words = tl.channel('words', TAPE.map(() => 0));
  const wordSteps: [number, number[]][] = [
    [on(2, 'requests'), [0]],
    [on(2, 'responses'), [1, 5, 6]],
    [on(2, 'tool'), [2, 4]],
    [on(2, 'observations'), [3]],
    [on(2, 'terminal'), [7]],
  ];
  const shown = new Set<number>();
  for (const [at, idx] of wordSteps) {
    idx.forEach((i) => shown.add(i));
    tl.tween(words, TAPE.map((_, i) => (shown.has(i) ? 1 : 0)), { at, dur: 0.5, ease: ease.enter });
  }
  const order = run(tl, 'order', on(2, 'causal'), 1.0, ease.draw);
  const orderOut = vis(tl, 'orderOut', 0, voice.at(3), 0.01, 0.5);

  // line 3: rules
  const rules = vis(tl, 'rules', on(3, 'reproducible'), voice.end(3) + 0.2, 0.5, 0.6);
  const pair7 = run(tl, 'pair7', on(3, 'every'), 1.0, ease.draw);
  const pair9 = run(tl, 'pair9', on(3, 'result'), 0.8, ease.draw);
  const fork = tl.channel('fork', 0);
  tl.tween(fork, 1, { at: on(3, 'belongs'), dur: 0.9, ease: ease.move });
  tl.tween(fork, 0, { at: voice.end(3) + 0.2, dur: 0.8, ease: ease.move });
  const rulesOut = vis(tl, 'rulesOut', 0, voice.end(3) + 0.2, 0.01, 0.6);

  // line 4: bins
  const bins = vis(tl, 'bins', on(4, 'complete'), voice.end(5) + 0.4, 0.6, 0.7);
  const drops = tl.channel('drops', [0, 0, 0] as number[]);
  [on(4, 'complete'), on(4, 'recoverable'), on(4, 'quarantined')].forEach((at, i) =>
    tl.tween(drops, [0, 0, 0].map((_, j) => (j <= i ? 1 : 0)), { at: at + 0.1, dur: 0.8, ease: ease.move }),
  );
  const whole = vis(tl, 'whole', on(4, 'pretending'), voice.end(4) + 0.5, 0.4, 0.6);
  const wholeX = run(tl, 'wholeX', on(4, 'every'), 0.5, ease.move);

  // line 5: the closed fragment, the locked one
  const recTag = vis(tl, 'recTag', on(5, 'recoverable'), voice.at(6), 0.5, 0.6);
  const cut = run(tl, 'cut', on(5, 'causally'), 0.6, ease.move);
  const fallLow = run(tl, 'fallLow', on(5, 'fragment'), 1.0, ease.move);
  const keptLbl = vis(tl, 'keptLbl', on(5, 'closed'), voice.at(6), 0.5, 0.6);
  const lock = vis(tl, 'lock', on(5, 'ambiguous'), undefined, 0.5);
  const noEntry = vis(tl, 'noEntry', on(5, 'never'), undefined, 0.4);

  // line 6: six judges
  const restore = run(tl, 'restore', voice.at(6), 1.1, ease.move);
  const ring = vis(tl, 'ring', on(6, 'six'), voice.end(7) + 0.2, 0.6, 0.6);
  const beams = run(tl, 'beams', on(6, 'six'), 1.2, ease.draw);
  const jAt = [on(6, 'goal'), on(6, 'instructions'), on(6, 'tools'), on(6, 'evidence'), on(6, 'recovery'), on(6, 'termination')];
  const named = tl.channel('named', JUDGES.map(() => 0));
  jAt.forEach((at, i) => tl.tween(named, JUDGES.map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.5, ease: ease.enter }));
  const qs = JUDGES.map((_, i) => vis(tl, `q${i}`, jAt[i], i < 5 ? jAt[i + 1] - 0.05 : voice.at(7), 0.35, 0.3));

  // line 7: verdicts
  const chips = run(tl, 'chips', on(7, 'missing'), 1.0, ease.linear);
  const evDash = run(tl, 'evDash', on(7, 'evidence'), 0.5, ease.move);
  const tint = tl.channel('tint', 0);
  tl.tween(tint, 0.42, { at: on(7, 'quietly'), dur: 0.6, ease: ease.move });
  tl.tween(tint, 0, { at: on(7, 'quietly') + 0.75, dur: 0.7, ease: ease.move });
  const barrier = vis(tl, 'barrier', on(7, 'quietly') + 0.45, voice.end(7) + 0.2, 0.25, 0.6);
  const noPass = vis(tl, 'noPass', on(7, 'passing'), voice.end(7) + 0.2, 0.5, 0.6);

  // line 8: scene, goal, outcome
  const tags = tl.channel('tags', [0, 0, 0] as number[]);
  [on(8, 'scene'), on(8, 'goal'), on(8, 'outcome')].forEach((at, i) =>
    tl.tween(tags, [0, 0, 0].map((_, j) => (j <= i ? 1 : 0)), { at, dur: 0.6, ease: ease.enter }),
  );
  const tagsOut = vis(tl, 'tagsOut', 0, voice.end(8) + 0.35, 0.01, 0.7);
  const how = vis(tl, 'how', on(8, 'source'), undefined, 0.5);
  const conf = run(tl, 'conf', on(8, 'confidence'), 0.8, ease.move);
  const padlock = vis(tl, 'padlock', on(8, 'deterministic'), undefined, 0.4);
  const knock = run(tl, 'knock', on(8, 'facts'), 1.1, ease.linear);

  // line 9: the record
  const fold = run(tl, 'fold', on(9, 'structured'), 1.1, ease.move);
  const card = vis(tl, 'card', on(9, 'structured'), undefined, 0.8);
  const cover = run(tl, 'cover', on(9, 'coverage'), 0.9, ease.move);
  const oneScore = vis(tl, 'oneScore', on(9, 'one'), undefined, 0.45);
  const strike = run(tl, 'strike', on(9, 'hides'), 0.45, ease.move);
  const know = vis(tl, 'know', on(9, 'uncertainty'), undefined, 0.5);

  return {
    tl, life, col, grow, rich, wRec, wEq, slash, wRel, copies, lblExact, lblNear, fall0, fall1, shelf, toShelf, training,
    gap, nums, words, order, orderOut, rules, pair7, pair9, fork, rulesOut, bins, drops, whole, wholeX, recTag, cut,
    fallLow, keptLbl, lock, noEntry, restore, ring, beams, named, qs, chips, evDash, tint, barrier, noPass, tags, tagsOut,
    how, conf, padlock, knock, fold, card, cover, oneScore, strike, know,
  };
}
const scene = buildScene();

function Padlock({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M-9,-4 v-8 a9,9 0 0 1 18,0 v8" fill="none" stroke={color} strokeWidth={4} />
      <rect x={-14} y={-5} width={28} height={22} rx={4} fill={color} />
      <circle cx={0} cy={5} r={3.5} fill="#12151c" />
    </g>
  );
}

function Eye({ x, y, r, color, opacity = 1 }: { x: number; y: number; r: number; color: string; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <path d={`M${x - r * 0.62},${y} Q${x},${y - r * 0.5} ${x + r * 0.62},${y} Q${x},${y + r * 0.5} ${x - r * 0.62},${y}Z`} fill="none" stroke={color} strokeWidth={3} />
      <circle cx={x} cy={y} r={r * 0.17} fill={color} />
    </g>
  );
}

/** A small horizontal trace: n cells laid down in a bin. */
function MiniTape({ x, y, kinds, opacity = 1, dangling = false, tangled = false, fade = 0 }: { x: number; y: number; kinds: Kind[]; opacity?: number; dangling?: boolean; tangled?: boolean; fade?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {kinds.map((k, i) => {
        const yy = y + i * 26;
        const dang = dangling && i >= 4;
        const tx = tangled && i >= 2 ? (i % 2 ? 16 : -16) : 0;
        return (
          <rect key={i} x={x - 55 + tx} y={yy} width={110} height={21} rx={5} fill={mix(KIND_COLOR[k], '#56606f', dang ? 0.6 + fade * 0.4 : fade)} stroke={dang ? '#c3cbd8' : mix(KIND_COLOR[k], '#ffffff', 0.4)} strokeWidth={1.5} strokeDasharray={dang ? '5 4' : undefined} />
        );
      })}
      {tangled && <path d={`M${x - 40},${y + 50} C${x + 40},${y + 80} ${x - 40},${y + 110} ${x + 40},${y + 140}`} fill="none" stroke={WRONG} strokeWidth={3} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const T = life * voice.duration;
  const [colX, colTop, colW] = s.get(scene.col);
  const fold = s.get(scene.fold);
  const grow = s.get(scene.grow);
  const restore = s.get(scene.restore);
  const words = s.get(scene.words);
  const fork = s.get(scene.fork);
  const cut = s.get(scene.cut);
  const fallLow = s.get(scene.fallLow);
  const bins = s.get(scene.bins);
  const drops = s.get(scene.drops);
  const ring = s.get(scene.ring);
  const named = s.get(scene.named);
  const chips = s.get(scene.chips);
  const tags = s.get(scene.tags);
  const tagsOut = s.get(scene.tagsOut);
  const card = s.get(scene.card);

  // column layout, folding into the card's corner on line 9
  const cx = lerp(colX, CARD.x + 52, fold);
  const top = lerp(colTop, CARD.y + 30, fold);
  const w = lerp(colW, 40, fold);
  const ch = lerp(CELL_H, 9, fold);
  const pitch = lerp(PITCH, 12, fold);
  const nCells = restore > 0.5 ? 6 : 8;
  const cellY = (i: number) => top + i * pitch;
  const shimmerY = top + ((T * 0.22) % 1.4) * nCells * pitch - 0.2 * nCells * pitch;
  const richU = s.get(scene.rich);

  const cells = [];
  for (let i = 0; i < nCells; i++) {
    const g = clamp01(grow * 1.6 - i * 0.08);
    if (g <= 0) continue;
    let kind = TAPE[i];
    let yOff = 0;
    let op = g;
    let grey = 0;
    if (restore > 0.5 && i >= 4) {
      kind = CLEAN_TAIL[i - 4];
      yOff = (1 - smooth((restore - 0.5) * 2)) * -60;
      op = smooth((restore - 0.5) * 2);
    } else if (restore <= 0.5 && i >= 4) {
      grey = cut;
      yOff = fallLow * 220;
      op = g * (1 - fallLow) * (1 - restore * 2);
    }
    // the fork on line 3: the lower part splits into two branches
    const fx = i >= 5 && restore <= 0.5 ? -60 * fork : 0;
    const lit = i < 4 && s.get(scene.keptLbl) > 0 && restore < 0.5 ? s.get(scene.keptLbl) * 0.8 * (1 - restore * 2) : 0;
    const shimmer = fold < 0.5 ? clamp01(1 - Math.abs(cellY(i) + ch / 2 - shimmerY) / 60) * 0.35 + bump(richU) * 0.5 : 0;
    const wordOn = restore < 0.5 && i !== 4 && i !== 5 ? words[i] * (1 - restore * 2) : 0;
    cells.push(
      <g key={`c${i}`}>
        {i >= 5 && fork > 0.01 && restore <= 0.5 && (
          <Cell uid={UID} x={cx - w / 2 + 60 * fork} y={cellY(i)} w={w} h={ch} kind={kind} opacity={0.55 * fork} marks={false} dashed />
        )}
        <Cell uid={UID} x={cx - w / 2 + fx} y={cellY(i) + yOff} w={w} h={ch} kind={kind} opacity={op} grey={grey} lit={Math.max(lit, shimmer)} marks={fold < 0.5} word={wordOn > 0.5 ? KIND_WORD[kind] : undefined} wordSize={22} />
      </g>,
    );
  }

  // line 1 copies
  const copies = s.get(scene.copies);
  const toShelf = s.get(scene.toShelf);
  const copyTape = (k: number) => TAPE.map((t, i) => (k === 1 && i === 5 ? ('retry' as Kind) : t));

  return (
    <g>
      <CastDefs uid={UID} />
      <Glow uid={UID} x={cx} y={top + 190} r={300} tone="white" opacity={0.35 * grow * (1 - fold)} />

      {/* ── line 1: copies, test shelf ── */}
      {s.get(scene.shelf) > 0.01 && (
        <g opacity={s.get(scene.shelf)}>
          <rect x={SHELF.x} y={SHELF.y - 10} width={SHELF.w} height={SHELF.h + 20} rx={18} fill="#161c28" stroke={SOFT} strokeWidth={2.5} strokeDasharray="10 7" />
          <Txt x={SHELF.x + SHELF.w / 2} y={SHELF.y - 38} size={28} weight={700}>test questions</Txt>
        </g>
      )}
      {copies > 0.01 &&
        [0, 1, 2].map((k) => {
          const fall = k === 0 ? s.get(scene.fall0) : k === 1 ? s.get(scene.fall1) : 0;
          if (fall >= 0.99) return null;
          const shelfOut = s.get(scene.shelf);
          let x = lerp(colX, COPY_X[k], copies);
          let sc = 1;
          if (k === 2) {
            x = lerp(x, SHELF.x + SHELF.w / 2, toShelf);
            sc = lerp(1, 0.85, toShelf);
            if (toShelf > 0.99 && shelfOut < 0.99) {
              // leaves with the shelf
            }
          }
          const op = (1 - fall) * Math.min(1, copies * 2) * (k === 2 && toShelf > 0.5 ? shelfOut : 1);
          const ww = COPY_W * sc;
          return (
            <g key={k} opacity={op} transform={`translate(0 ${fall * 260})`}>
              {copyTape(k).map((kind, i) => (
                <Cell key={i} uid={UID} x={x - ww / 2} y={105 + i * PITCH * sc} w={ww} h={CELL_H * sc} kind={kind} lit={k === 1 && i === 5 ? 1 : 0} />
              ))}
            </g>
          );
        })}
      <Txt x={COPY_X[0]} y={70} size={28} opacity={Math.min(s.get(scene.lblExact), 1 - s.get(scene.fall0))}>exact copy</Txt>
      <Txt x={COPY_X[1]} y={70} size={28} opacity={Math.min(s.get(scene.lblNear), 1 - s.get(scene.fall1))}>near copy</Txt>
      <Txt x={colX} y={70} size={28} weight={700} color={RIGHT} opacity={s.get(scene.training)}>training</Txt>
      {s.get(scene.gap) > 0.01 && (
        <g opacity={s.get(scene.gap)}>
          <line x1={480} y1={300} x2={940} y2={300} stroke={SOFT} strokeWidth={2.5} strokeDasharray="4 8" />
          <Head x={480} y={300} a={Math.PI} s={14} color={SOFT} />
          <Head x={940} y={300} a={0} s={14} color={SOFT} />
          <Txt x={710} y={262} size={32} weight={700}>no overlap</Txt>
        </g>
      )}

      {/* ── line 0: recorded ≠ reliable ── */}
      <Txt x={880} y={230} size={56} weight={750} opacity={s.get(scene.wRec)}>recorded</Txt>
      {s.get(scene.wEq) > 0.01 && (
        <g opacity={s.get(scene.wEq)}>
          <line x1={850} y1={312} x2={910} y2={312} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <line x1={850} y1={334} x2={910} y2={334} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <Strike x0={906} y0={288} x1={854} y1={358} u={s.get(scene.slash)} />
        </g>
      )}
      <Txt x={880} y={420} size={56} weight={750} color={RIGHT} opacity={s.get(scene.wRel)}>reliable</Txt>

      {/* ── line 4/5: bins ── */}
      {bins > 0.01 &&
        BIN_X.map((bx, i) => {
          const c = BIN_C[i];
          const d = drops[i];
          const locked = i === 2 ? s.get(scene.lock) : 0;
          return (
            <g key={i} opacity={bins}>
              <path d={`M${bx - BIN_W / 2},${BIN_TOP} L${bx - BIN_W / 2 + 10},${BIN_BOT} L${bx + BIN_W / 2 - 10},${BIN_BOT} L${bx + BIN_W / 2},${BIN_TOP}`} fill={mix(c, '#0a0e1a', 0.85)} stroke={c} strokeWidth={4} strokeLinejoin="round" />
              <Txt x={bx} y={BIN_TOP - 30} size={27} weight={750} color={c}>{BIN_NAME[i]}</Txt>
              {d > 0.01 && (
                <MiniTape x={bx} y={lerp(-200, 290, smooth(d))} kinds={MINI[i]} opacity={Math.min(1, d * 2)} dangling={i === 1} tangled={i === 2} />
              )}
              {i === 2 && locked > 0.01 && <Padlock x={bx} y={330} s={1.6} color={WRONG} opacity={locked} />}
            </g>
          );
        })}
      {bins > 0.01 && s.get(scene.noEntry) > 0.01 && (
        <g opacity={bins * s.get(scene.noEntry)} transform={`translate(${BIN_X[2]} ${BIN_BOT - 40}) scale(${0.6 + 0.4 * s.get(scene.noEntry)})`}>
          <circle r={30} fill={WRONG} stroke="#ffd2cf" strokeWidth={3} />
          <rect x={-18} y={-6} width={36} height={12} rx={3} fill="#fff" />
        </g>
      )}
      <Txt x={BIN_X[2] + BIN_W / 2} y={115} size={26} anchor="end" color={WRONG} opacity={bins * s.get(scene.lock)}>unclear owner: locked out</Txt>
      {s.get(scene.whole) > 0.01 && (
        <g opacity={s.get(scene.whole)}>
          <rect x={860} y={82} width={180} height={56} rx={12} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 6" />
          <Txt x={950} y={110} size={28} color={SOFT}>all whole</Txt>
          <Strike x0={850} y0={130} x1={1050} y1={90} u={s.get(scene.wholeX)} />
        </g>
      )}

      {/* ── line 6/7: judges ── */}
      {ring > 0.01 &&
        JUDGES.map((j, i) => {
          const left = j.x < 640;
          const u = clamp01(ring * 1.4 - i * 0.07);
          const nm = named[i];
          const isEv = i === 3;
          const evd = isEv ? s.get(scene.evDash) : 0;
          const ex = left ? colX - colW / 2 - 6 : colX + colW / 2 + 6;
          const beamU = s.get(scene.beams);
          const chipU = stag(chips, i, 6, 1.5);
          const tint = isEv ? s.get(scene.tint) : 0;
          const c = mix('#7f93b5', '#dfe6f2', nm);
          return (
            <g key={i} opacity={u}>
              <line x1={j.x + (left ? 40 : -40)} y1={j.y} x2={lerp(j.x + (left ? 40 : -40), ex, beamU)} y2={lerp(j.y, cellY(2) + 20, beamU)} stroke={mix('#7f93b5', '#ffffff', nm * 0.6)} strokeWidth={2.5} strokeDasharray={evd > 0.5 ? '4 10' : undefined} opacity={(0.5 + 0.4 * nm) * (1 - evd * 0.5)} />
              <circle cx={j.x} cy={j.y} r={40} fill="#1b2332" stroke={c} strokeWidth={3 + nm} />
              <circle cx={j.x} cy={j.y} r={33} fill="none" stroke={c} strokeWidth={1} opacity={0.4} />
              <Eye x={j.x} y={j.y} r={40} color={c} opacity={0.5 + 0.5 * nm} />
              <Txt x={left ? j.x - 56 : j.x + 56} y={j.y - (chipU > 0 ? 18 : 0)} size={30} weight={700} anchor={left ? 'end' : 'start'} opacity={nm}>{j.name}</Txt>
              <Chip x={left ? j.x - 56 : j.x + 56} y={j.y + 22} v={j.v} size={21} anchor={left ? 'end' : 'start'} opacity={chipU} tint={tint} />
              {isEv && s.get(scene.barrier) > 0.01 && (
                <g opacity={s.get(scene.barrier)}>
                  <rect x={j.x + 56 + chipWidth(j.v, 21) * 0.44} y={j.y + 22 - 26} width={7} height={52} rx={3} fill={WRONG} />
                </g>
              )}
            </g>
          );
        })}
      <Txt x={JUDGES[3].x + 56} y={JUDGES[3].y + 72} size={26} anchor="start" color={SOFT} opacity={s.get(scene.noPass)}>no evidence ≠ pass</Txt>
      {scene.qs.map((q, i) => (
        <Txt key={i} x={640} y={92} size={30} color={SOFT} opacity={s.get(q)}>{`${JUDGES[i].name}: ${JUDGES[i].q}`}</Txt>
      ))}

      {/* ── line 8: tags ── */}
      {tags[0] > 0.01 && tagsOut > 0.01 && (
        <g opacity={tagsOut}>
          <path d={`M${colX + colW / 2 + 16},${cellY(0)} q16,0 16,16 L${colX + colW / 2 + 32},${cellY(5) + CELL_H - 16} q0,16 -16,16`} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={tags[0]} />
          <Txt x={TAG_X + 250} y={112} size={22} color={DIM} opacity={s.get(scene.how)}>how we know</Txt>
          <Txt x={TAG_X + 495} y={112} size={22} color={DIM} opacity={s.get(scene.how)}>confidence</Txt>
          <Txt x={TAG_X} y={112} size={21} color={DIM} anchor="start" weight={500} opacity={s.get(scene.how)}>an example</Txt>
          {TAGS.map((t, i) => {
            const u = tags[i];
            if (u <= 0.01) return null;
            const x0 = lerp(TAG_X + 60, TAG_X, smooth(u));
            const knock = i === 0 ? s.get(scene.knock) : 0;
            const howU = s.get(scene.how);
            const lockU = t.how === 'rule' ? s.get(scene.padlock) : 0;
            return (
              <g key={i} opacity={Math.min(1, u * 1.5)}>
                <line x1={colX + colW / 2 + 32} y1={(cellY(0) + cellY(5) + CELL_H) / 2} x2={x0} y2={t.y} stroke={SOFT} strokeWidth={2} opacity={0.5} />
                <rect x={x0} y={t.y - 44} width={TAG_W} height={88} rx={18} fill="#161d2a" stroke="#4a5870" strokeWidth={2} />
                <Txt x={x0 + 26} y={t.y} size={32} weight={750} anchor="start">{t.name}</Txt>
                {howU > 0.01 && (
                  <g opacity={howU}>
                    <rect x={x0 + 200} y={t.y - 22} width={100} height={44} rx={22} fill={t.how === 'rule' ? '#2b3a52' : '#2f2745'} stroke={t.how === 'rule' ? '#a9d3ff' : '#c9b8ff'} strokeWidth={2} />
                    <Txt x={x0 + 250} y={t.y + 1} size={24} halo={false} color={t.how === 'rule' ? '#a9d3ff' : '#c9b8ff'}>{t.how}</Txt>
                    <rect x={x0 + 400} y={t.y - 9} width={190} height={18} rx={9} fill="#273040" />
                    <rect x={x0 + 400} y={t.y - 9} width={190 * t.conf * s.get(scene.conf)} height={18} rx={9} fill="#c3cbd8" />
                  </g>
                )}
                <Padlock x={x0 + 336} y={t.y - 2} s={1.1} color="#a9d3ff" opacity={lockU} />
                {i === 0 && knock > 0.01 && knock < 0.99 && (
                  <g transform={`translate(${x0 + 336} ${t.y - 78 + 34 * bump(Math.min(1, knock * 2)) - 30 * clamp01(knock * 2 - 1)})`} opacity={1 - clamp01(knock * 2 - 1)}>
                    <circle r={20} fill="#2f2745" stroke="#c9b8ff" strokeWidth={2.5} />
                    <Eye x={0} y={0} r={20} color="#c9b8ff" />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ── line 9: the card ── */}
      {card > 0.01 && (
        <g opacity={card}>
          <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={26} fill="#131a26" stroke="#5b6a82" strokeWidth={2.5} />
          <Txt x={CARD.x + 110} y={CARD.y + 58} size={34} weight={750} anchor="start">structure: <tspan fill={RIGHT}>complete</tspan></Txt>
          <Txt x={CARD.x + CARD.w - 24} y={CARD.y + 58} size={21} color={DIM} anchor="end" weight={500}>an example</Txt>
          {JUDGES.map((j, i) => (
            <Chip key={i} x={chipRow[i]} y={CARD.y + 150} v={j.v} size={CHIP_SIZE} opacity={clamp01(card * 2 - 0.5 - i * 0.08)} />
          ))}
          {JUDGES.map((j, i) => {
            const segW = 100;
            const x = CARD.x + CARD.w / 2 - (6 * segW + 5 * 8) / 2 + i * (segW + 8);
            const filled = j.v !== 'NOT EVALUATED';
            const u = clamp01(s.get(scene.cover) * 7 - i);
            return (
              <rect key={i} x={x} y={CARD.y + 220} width={segW} height={26} rx={8} fill={filled ? mix('#273040', '#c3cbd8', u) : 'none'} stroke={filled ? 'none' : '#a3adbd'} strokeWidth={2} strokeDasharray="6 5" opacity={0.3 + 0.7 * s.get(scene.cover)} />
            );
          })}
          <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 280} size={30} weight={700} opacity={s.get(scene.cover)}>coverage: 5 of 6</Txt>
          <Txt x={CARD.x + CARD.w / 2} y={CARD.y + 322} size={27} color={SOFT} opacity={s.get(scene.know)}>what we know, and what we don’t</Txt>
        </g>
      )}
      {s.get(scene.oneScore) > 0.01 && (
        <g opacity={s.get(scene.oneScore)}>
          <rect x={930} y={230} width={260} height={150} rx={20} fill="#2a303b" stroke="#6b7688" strokeWidth={2.5} />
          <Txt x={1060} y={305} size={36} weight={750} color={SOFT} halo={false}>one score</Txt>
          <Strike x0={920} y0={395} x1={1200} y1={215} u={s.get(scene.strike)} width={7} />
        </g>
      )}

      {/* the trace */}
      {cells}
      {/* numbers down its edge (line 2) */}
      {s.get(scene.nums) > 0.01 &&
        TAPE.map((_, i) => (
          <Txt key={i} x={colX - colW / 2 - 30} y={cellY(i) + CELL_H / 2} size={24} color={DIM} opacity={clamp01(s.get(scene.nums) * 1.6 - i * 0.08)}>{`${i + 1}`}</Txt>
        ))}
      {/* causal order arrow */}
      {s.get(scene.order) > 0.01 && s.get(scene.orderOut) > 0.01 && (
        <g opacity={s.get(scene.orderOut)}>
          <line x1={colX + colW / 2 + 34} y1={cellY(0) + 6} x2={colX + colW / 2 + 34} y2={lerp(cellY(0) + 6, cellY(7) + CELL_H - 6, s.get(scene.order))} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Head x={colX + colW / 2 + 34} y={lerp(cellY(0) + 6, cellY(7) + CELL_H + 4, s.get(scene.order))} a={Math.PI / 2} s={16} />
          <Txt x={colX + colW / 2 + 62} y={(cellY(0) + cellY(7)) / 2 + 20} size={28} anchor="start" opacity={s.get(scene.order)}>in the order it happened</Txt>
        </g>
      )}
      {/* line 3: pairs and the fork */}
      {s.get(scene.rulesOut) > 0.01 && (
        <g opacity={s.get(scene.rulesOut)}>
          <Txt x={colX} y={66} size={30} weight={700} opacity={s.get(scene.rules)}>plain rules</Txt>
          {s.get(scene.pair7) > 0.01 && (
            <g>
              {[2, 3].map((i) => (
                <g key={i}>
                  <circle cx={colX + colW / 2 - 22} cy={cellY(i) + CELL_H / 2} r={14} fill="#12151c" />
                  <Txt x={colX + colW / 2 - 22} y={cellY(i) + CELL_H / 2 + 1} size={20} color="#fff" halo={false} weight={800}>7</Txt>
                </g>
              ))}
              <path d={`M${colX + colW / 2 + 6},${cellY(2) + CELL_H / 2} C${colX + colW / 2 + 70},${cellY(2) + CELL_H / 2} ${colX + colW / 2 + 70},${cellY(3) + CELL_H / 2} ${colX + colW / 2 + 6},${cellY(3) + CELL_H / 2}`} fill="none" stroke={RIGHT} strokeWidth={4} pathLength={1} strokeDasharray={`${s.get(scene.pair7)} 1`} />
              <Txt x={colX + colW / 2 + 84} y={cellY(3) - 3} size={28} anchor="start" color={RIGHT} opacity={clamp01(s.get(scene.pair7) * 2 - 1)}>call 7 ↔ result 7</Txt>
              <Txt x={colX + colW / 2 + 84} y={cellY(1) + 4} size={21} anchor="start" color={DIM} weight={500} opacity={clamp01(s.get(scene.pair7) * 2 - 1)}>made-up ids</Txt>
            </g>
          )}
          {s.get(scene.pair9) > 0.01 && (
            <g>
              <circle cx={colX + colW / 2 - 22} cy={cellY(4) + CELL_H / 2} r={14} fill="#12151c" />
              <Txt x={colX + colW / 2 - 22} y={cellY(4) + CELL_H / 2 + 1} size={20} color="#fff" halo={false} weight={800}>9</Txt>
              <line x1={colX + colW / 2 + 6} y1={cellY(4) + CELL_H / 2} x2={colX + colW / 2 + 6 + 64 * s.get(scene.pair9)} y2={cellY(4) + CELL_H / 2} stroke={WRONG} strokeWidth={4} strokeDasharray="7 6" />
              <Txt x={colX + colW / 2 + 84} y={cellY(4) + CELL_H / 2} size={28} anchor="start" color={WRONG} opacity={clamp01(s.get(scene.pair9) * 2 - 1) * (0.75 + 0.25 * Math.sin(T * 6))}>call 9 ↔ ?</Txt>
            </g>
          )}
          {fork > 0.01 && (
            <g opacity={fork}>
              <circle cx={colX - colW / 2 - 70} cy={cellY(5) + 4} r={26} fill={WRONG} />
              <Txt x={colX - colW / 2 - 70} y={cellY(5) + 5} size={34} weight={800} color="#fff" halo={false}>?</Txt>
              <Txt x={colX - colW / 2 - 110} y={cellY(5) + 5} size={26} anchor="end" color={WRONG}>which branch?</Txt>
            </g>
          )}
        </g>
      )}
      {/* line 5: recoverable, cut, kept */}
      {s.get(scene.recTag) > 0.01 && (
        <g opacity={s.get(scene.recTag)}>
          <rect x={colX - colW / 2 - 10} y={colTop - 10} width={colW + 20} height={lerp(8, 4, fallLow) * PITCH + 14} rx={16} fill="none" stroke={YELLOW} strokeWidth={3} />
          <path d={`M${BIN_X[1]},${BIN_TOP - 56} C${BIN_X[1]},${colTop - 60} ${colX + 40},${colTop - 70} ${colX},${colTop - 12}`} fill="none" stroke={YELLOW} strokeWidth={3} strokeDasharray="8 7" strokeDashoffset={-T * 20} opacity={1 - s.get(scene.lock)} />
        </g>
      )}
      {cut > 0.01 && restore < 0.5 && (
        <g opacity={1 - restore * 2}>
          <line x1={colX - colW / 2 - 30} y1={cellY(4) - 3} x2={lerp(colX - colW / 2 - 30, colX + colW / 2 + 30, cut)} y2={cellY(4) - 3} stroke="#fff" strokeWidth={3} strokeDasharray="10 6" />
          {s.get(scene.keptLbl) > 0.01 && (
            <g opacity={s.get(scene.keptLbl)}>
              <path d={`M${colX + colW / 2 + 16},${cellY(0)} q14,0 14,14 L${colX + colW / 2 + 30},${cellY(3) + CELL_H - 14} q0,14 -14,14`} fill="none" stroke={RIGHT} strokeWidth={4} />
              <Txt x={colX + colW / 2 + 48} y={cellY(1) + 6} size={27} anchor="start" color={RIGHT}>only the closed</Txt>
              <Txt x={colX + colW / 2 + 48} y={cellY(2) + 10} size={27} anchor="start" color={RIGHT}>part is kept</Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
