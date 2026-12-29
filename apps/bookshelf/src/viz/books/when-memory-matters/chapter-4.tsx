// When Memory Matters, chapter 4: the released manifest as one sheet, ids and labels clear and the words blacked
// out. Gates check the day8-151 row field by field, a real repair is replayed, and 22 of 26 gates run on it alone.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  CARD,
  CastDefs,
  DIM,
  GREEN,
  Glow,
  HALO,
  INK,
  MONO,
  Mark,
  Probe,
  RED,
  Room,
  SLATE,
  SLATE_DIM,
  SLATE_LIT,
  Tag,
  Tape,
  Tick,
  Txt,
  UI,
  VIOLET,
  arc,
  bump,
  clamp,
  drawDash,
  hash,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'when-memory-matters-4';

// ---------------------------------------------------------------------------
// The sheet. Only the day8-151 row is written out (plan, line 0); the other rows are grey bars.
// ---------------------------------------------------------------------------
const COLS = [
  { key: 'probe', w: 120, text: 'day8-151', color: AMBER_LIT },
  { key: 'recent', w: 120, text: 'day8-150', color: BLUE },
  { key: 'episode', w: 120, text: 'day7-50', color: VIOLET },
  { key: 'locus', w: 112, text: 'episode', color: INK },
  { key: 'grounding', w: 124, text: 'day7-50', color: VIOLET },
  { key: 'words', w: 150, text: '', color: INK },
];
const SX = 56;
const colX: number[] = [];
{
  let x = SX;
  for (const c of COLS) {
    colX.push(x);
    x += c.w;
  }
}
const SHEET_W = COLS.reduce((a, c) => a + c.w, 0); // 746
const colC = (i: number) => colX[i] + COLS[i].w / 2;
const C_EPI = 2;
const C_LOC = 3;
const C_GRD = 4;
const C_WORDS = 5;
const ROWS = 11;
const R0 = 160;
const RP = 28;
const HERO = 4;
const rowY = (r: number) => R0 + r * RP + RP / 2;
const HEAD_Y = 138;
const BOX_Y = 104;
const HERO_Y = rowY(HERO);

// right-hand stage
const RS = { x0: 860, x1: 1228, cx: 1044 };

// gate grid: 26 gates, 22 run on the manifest, 4 need the text (A, L, N, Q)
const NEED_TEXT = ['A', 'L', 'N', 'Q'];

// the 51 repaired rows: 48 reset to thread, 3 to none
const REPAIR = Array.from({ length: 51 }, (_, i) => ({ i, none: i === 7 || i === 29 || i === 44 }));

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const go = (c: ReturnType<typeof ch>, to: number, at: number, dur: number, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  const drift = ch('drift');
  go(drift, 1, 0, D, ease.linear);

  // line 0
  const rowIn = ch('rowIn');
  go(rowIn, 1, 0, 1.4, ease.move);
  const boxes = ch('boxes');
  go(boxes, 1, voice.on(0, 'check'), 0.9, ease.linear);

  // line 1
  const sheet = ch('sheet');
  go(sheet, 1, voice.on(1, 'releases'), 1.3, ease.move);
  const ids = ch('ids');
  go(ids, 1, voice.on(1, 'identifiers'), 1.2, ease.linear);
  const black = ch('black');
  go(black, 1, voice.on(1, 'without'), 1.0, ease.move);
  const pub = ch('pub');
  go(pub, 1, voice.on(1, 'public'), 0.6, ease.pop);

  // line 2: gate C
  const gC = ch('gC');
  go(gC, 1, voice.at(2), 0.7, ease.move);
  const exist = ch('exist');
  go(exist, 1, voice.on(2, 'cited'), 1.0, ease.draw);
  const empty = ch('empty');
  go(empty, 1, voice.on(2, 'empty'), 0.8, ease.draw);

  // line 3: gate D
  const gD = ch('gD');
  go(gD, 1, voice.at(3) - 0.2, 0.7, ease.move);
  const precede = ch('precede');
  go(precede, 1, voice.on(3, 'precedes'), 0.9, ease.move);
  const outside = ch('outside');
  go(outside, 1, voice.on(3, 'outside'), 0.8);

  // line 4: gate S
  const gS = ch('gS');
  go(gS, 1, voice.at(4) - 0.2, 0.7, ease.move);
  const fence = ch('fence');
  go(fence, 1, voice.on(4, 'declared'), 0.9, ease.draw);
  const probeOk = ch('probeOk');
  go(probeOk, 1, voice.on(4, 'probe'), 0.7, ease.move);
  const outsider = ch('outsider');
  go(outsider, 1, voice.on(4, 'also'), 1.0, ease.linear);

  // line 5: gate U
  const gU = ch('gU');
  go(gU, 1, voice.at(5) - 0.2, 0.7, ease.move);
  const agree = ch('agree');
  go(agree, 1, voice.on(5, 'must agree'), 0.8, ease.draw);
  const noRef = ch('noRef');
  go(noRef, 1, voice.on(5, 'whether'), 0.8);

  // line 6: the repair
  const stale = ch('stale');
  go(stale, 1, voice.on(6, 'fifty'), 1.0, ease.linear);
  const gone = ch('gone');
  go(gone, 1, voice.on(6, 'after'), 0.8);
  const reset = ch('reset');
  go(reset, 1, voice.end(6) - 0.4, 1.1, ease.linear);

  // line 7: gates T and V
  const t7 = voice.at(7);
  const gT = ch('gT');
  go(gT, 1, voice.on(7, 'Counts'), 0.8, ease.move);
  const gV = ch('gV');
  go(gV, 1, voice.on(7, 'strata'), 0.8, ease.move);
  const staleTot = ch('staleTot');
  go(staleTot, 1, voice.on(7, 'stale'), 0.7, ease.pop);
  const dropIn = ch('dropIn');
  go(dropIn, 1, voice.on(7, 'silently'), 1.4, ease.linear);

  // line 8: 22 of 26
  const grid = ch('grid');
  go(grid, 1, voice.on(8, 'Twenty'), 1.2, ease.linear);
  const four = ch('four');
  go(four, 1, voice.on(8, 'four'), 0.7);
  const withheld = ch('withheld');
  go(withheld, 1, voice.on(8, 'withheld'), 0.6);

  // line 9
  const consistent = ch('consistent');
  go(consistent, 1, voice.on(9, 'internal'), 0.6, ease.pop);
  const question = ch('question');
  go(question, 1, voice.on(9, 'Whether'), 0.8, ease.move);
  const audit = ch('audit');
  go(audit, 1, voice.on(9, 'still'), 1.0, ease.draw);

  // right-stage clears between gates
  const clr = (name: string, at: number) => {
    const c = ch(name);
    go(c, 1, at, 0.5);
    return c;
  };
  const xC = clr('xC', voice.at(3) - 0.5);
  const xD = clr('xD', voice.at(4) - 0.5);
  const xS = clr('xS', voice.at(5) - 0.5);
  const xU = clr('xU', voice.at(6) - 0.5);
  const xR = clr('xR', t7 + 0.8);
  const xTV = clr('xTV', voice.at(8) - 0.4);
  const xG = clr('xG', voice.at(9) - 0.1);

  return {
    tl,
    c: {
      drift, rowIn, boxes, sheet, ids, black, pub, gC, exist, empty, gD, precede, outside, gS, fence, probeOk, outsider,
      gU, agree, noRef, stale, gone, reset, gT, gV, staleTot, dropIn, grid, four, withheld, consistent, question, audit,
      xC, xD, xS, xU, xR, xTV, xG,
    },
  };
}
const scene = buildScene();
type Key = keyof typeof scene.c;

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
/** A gate: a small turnstile with its letter. */
function Gate({ x, y, letter, u, turn, color = GREEN }: { x: number; y: number; letter: string; u: number; turn: number; color?: string }) {
  if (u <= 0.01) return null;
  const spokes = [0, 120, 240].map((a) => {
    const r = ((a + turn * 360) * Math.PI) / 180;
    return `M${x} ${y}L${(x + Math.cos(r) * 24).toFixed(1)} ${(y + Math.sin(r) * 24).toFixed(1)}`;
  });
  return (
    <g opacity={Math.min(1, u)}>
      <circle cx={x} cy={y} r={30} fill={HALO} stroke={color} strokeWidth={2.5} />
      <path d={spokes.join('')} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.5} />
      {letter && (
        <text x={x} y={y + 10} fontSize={28} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={INK} style={{ paintOrder: 'stroke', stroke: HALO, strokeWidth: 5 }}>
          {letter}
        </text>
      )}
    </g>
  );
}

function IdChip({ x, y, text, color, u = 1, dashed = false, w }: { x: number; y: number; text: string; color: string; u?: number; dashed?: boolean; w?: number }) {
  if (u <= 0.01) return null;
  const ww = w ?? text.length * 14 + 24;
  return (
    <g opacity={Math.min(1, u)}>
      <rect x={x - ww / 2} y={y - 18} width={ww} height={36} rx={9} fill={HALO} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '7 5' : undefined} />
      <text x={x} y={y + 8} fontSize={22} fontWeight={700} fontFamily={MONO} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const v = (k: Key) => s.get(scene.c[k]);
  const drift = v('drift');
  const turn = drift * 6;
  const sheet = smooth(v('sheet'));

  // L0: the row large in the middle, then home in the sheet
  const k = lerp(1.48, 1, sheet);
  const cx0 = SX + SHEET_W / 2;
  const tx = lerp(640 - cx0 * 1.48, 0, sheet);
  const ty = lerp(300 - HERO_Y * 1.48, 0, sheet);
  const headY = lerp(HERO_Y - 34, HEAD_Y, sheet);
  const boxY = lerp(HERO_Y - 78, BOX_Y, sheet);
  const rowIn = smooth(v('rowIn'));
  const black = smooth(v('black'));

  // which boxes are ticked, and by which gate
  const ticks: { col: number; letter: string; u: number }[] = [
    { col: C_EPI, letter: 'C', u: smooth(span(v('exist'), 0.6, 1)) },
    { col: C_EPI, letter: 'D', u: smooth(span(v('outside'), 0.3, 1)) },
    { col: C_GRD, letter: 'S', u: smooth(span(v('fence'), 0.6, 1)) },
    { col: C_LOC, letter: 'U', u: smooth(span(v('agree'), 0.6, 1)) },
  ];
  // a green wash down a column when its gate passes
  const wash = (u: number) => bump(clamp(u * 1.4));

  // right-stage opacity per gate
  const on = (a: Key, x: Key) => v(a) * (1 - v(x));
  const cOn = on('gC', 'xC');
  const dOn = on('gD', 'xD');
  const sOn = on('gS', 'xS');
  const uOn = on('gU', 'xU');
  const rOn = v('stale') * (1 - v('xR'));
  const vOn = on('gV', 'xTV');
  const tOn = on('gT', 'xTV');
  const gridOn = v('grid');
  const gridSmall = smooth(v('xG'));

  const stageTitle = (letter: string, text: string, u: number, y = 150) =>
    u > 0.01 ? (
      <g opacity={u}>
        <Gate x={RS.x0 + 30} y={y} letter="" u={1} turn={turn} />
        <Txt x={RS.x0 + 76} y={y - 4} size={28} anchor="start" weight={700}>
          {`Gate ${letter}`}
        </Txt>
        <Txt x={RS.x0 + 76} y={y + 26} size={22} anchor="start" color={DIM} weight={500}>
          {text}
        </Txt>
      </g>
    ) : null;

  return (
    <g>
      <CastDefs id={ID} />
      <Room id={ID} />

      {/* ===== the sheet ===== */}
      <g>
        {/* other rows */}
        {sheet > 0.01 &&
          Array.from({ length: ROWS }, (_, r) => {
            if (r === HERO) return null;
            const u = smooth(stag(v('sheet'), Math.abs(r - HERO), 7, 3));
            if (u <= 0.01) return null;
            const y = rowY(r);
            const staleRow = r === 1 || r === 7 || r === 9;
            const sg = staleRow ? bump(span(v('stale'), 0, 1)) * (1 - smooth(v('reset'))) : 0;
            return (
              <g key={r} opacity={u}>
                <rect x={SX} y={y - RP / 2 + 2} width={SHEET_W} height={RP - 4} rx={5} fill={r % 2 ? '#ffffff' : 'none'} fillOpacity={0.02} />
                {sg > 0.01 && <rect x={SX} y={y - RP / 2 + 2} width={SHEET_W} height={RP - 4} rx={5} fill={RED} opacity={0.18 * sg} />}
                {COLS.map((c, i) =>
                  i === C_WORDS ? null : (
                    <rect
                      key={i}
                      x={colX[i] + 12}
                      y={y - 4}
                      width={(c.w - 24) * (0.45 + 0.5 * hash(r * 17 + i * 5))}
                      height={8}
                      rx={4}
                      fill={SLATE}
                      opacity={0.55 + 0.35 * (v('ids') > 0 ? bump(stag(v('ids'), i, 6, 2)) : 0)}
                    />
                  ),
                )}
                {/* words: grey bars, then a black bar over them */}
                <rect x={colX[C_WORDS] + 12} y={y - 4} width={COLS[C_WORDS].w - 24} height={8} rx={4} fill={SLATE_DIM} />
                <rect x={colX[C_WORDS] + 6} y={y - RP / 2 + 3} width={(COLS[C_WORDS].w - 12) * black} height={RP - 6} rx={4} fill="#000000" stroke={SLATE_DIM} strokeWidth={1} />
              </g>
            );
          })}

        {/* green washes down checked columns */}
        {ticks.map((t, i) => {
          const w = wash(t.u);
          if (w <= 0.01) return null;
          return <rect key={i} x={colX[t.col] + 3} y={R0} width={COLS[t.col].w - 6} height={ROWS * RP} rx={6} fill={GREEN} opacity={0.14 * w} />;
        })}

        {/* the hero row, its header and its boxes: big at first, then one row of the sheet */}
        <g transform={`translate(${tx} ${ty}) scale(${k})`} opacity={rowIn}>
          {COLS.map((c, i) => (
            <text key={i} x={colC(i)} y={headY} fontSize={20} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={DIM} opacity={1 - smooth(v('gT'))}>
              {c.key}
            </text>
          ))}
          {/* empty boxes waiting for a mark */}
          {[C_EPI, C_LOC, C_GRD].map((ci, j) => {
            const u = smooth(stag(v('boxes'), j, 3, 2));
            if (u <= 0.01) return null;
            const mine = ticks.filter((t) => t.col === ci && t.u > 0.01);
            return (
              <g key={ci} opacity={u * (1 - smooth(v('grid')))}>
                <rect x={colC(ci) - 26} y={boxY - 16} width={52} height={32} rx={7} fill={HALO} stroke={mine.length ? GREEN : SLATE} strokeWidth={2} />
                {mine.map((t, n) => {
                  const cx = colC(ci) - (mine.length - 1) * 10 + n * 20;
                  return <path key={t.letter} d={`M${cx - 7} ${boxY}l5 6l9 -11`} stroke={GREEN} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={t.u} />;
                })}
              </g>
            );
          })}
          <rect x={SX - 4} y={HERO_Y - RP / 2} width={SHEET_W + 8} height={RP} rx={7} fill={AMBER} fillOpacity={0.1} stroke={AMBER} strokeWidth={2} />
          {COLS.map((c, i) =>
            i === C_WORDS ? (
              <g key={i}>
                <rect x={colX[i] + 12} y={HERO_Y - 4} width={c.w - 24} height={8} rx={4} fill={SLATE} />
                <rect x={colX[i] + 6} y={HERO_Y - RP / 2 + 3} width={(c.w - 12) * black} height={RP - 6} rx={4} fill="#000000" stroke={SLATE_DIM} strokeWidth={1} />
              </g>
            ) : (
              <text key={i} x={colC(i)} y={HERO_Y + 7} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={c.color}>
                {c.text}
              </text>
            ),
          )}
        </g>
        {/* L0 labels */}
        <Txt x={640} y={470} size={28} opacity={rowIn * (1 - sheet)}>
          the row for day8-151
        </Txt>
        <Txt x={640} y={510} size={22} color={DIM} weight={500} opacity={rowIn * (1 - sheet)}>
          locus = where the referent lives
        </Txt>
        {/* L1 labels */}
        {sheet > 0.01 && (
          <g opacity={sheet * (1 - smooth(v('gC')))}>
            <Txt x={SX} y={R0 + ROWS * RP + 40} size={26} anchor="start" color={INK} opacity={smooth(v('ids'))}>
              public: ids and labels
            </Txt>
            <Txt x={colX[C_WORDS] + COLS[C_WORDS].w} y={R0 + ROWS * RP + 40} size={26} anchor="end" color={RED} opacity={black}>
              withheld: the words
            </Txt>
          </g>
        )}
        <Tag x={SX + SHEET_W} y={56} anchor="end" color={GREEN} size={24} opacity={v('pub') * (1 - smooth(span(v('exist'), 0.5, 1)))}>
          public manifest
        </Tag>
      </g>

      {/* ===== gate C: the cited turn exists ===== */}
      {cOn > 0.01 && (
        <g opacity={cOn}>
          {stageTitle('C', 'the cited turn exists', 1)}
          <Txt x={RS.x0} y={232} size={22} anchor="start" color={DIM} opacity={v('gC') * (1 - v('empty'))}>
            gate = one automatic check
          </Txt>
          {/* the real messages, a few slots */}
          {[0, 1, 2, 3].map((j) => {
            const y = 288 + j * 48;
            const real = j === 1;
            return (
              <g key={j}>
                <rect x={RS.x0 + 150} y={y - 18} width={200} height={36} rx={9} fill={HALO} stroke={real ? VIOLET : SLATE_DIM} strokeWidth={2} />
                {real ? (
                  <text x={RS.x0 + 250} y={y + 8} fontSize={22} fontWeight={700} fontFamily={MONO} textAnchor="middle" fill={VIOLET}>
                    day7-50
                  </text>
                ) : (
                  <rect x={RS.x0 + 170} y={y - 4} width={120 + 40 * hash(j)} height={8} rx={4} fill={SLATE_DIM} />
                )}
              </g>
            );
          })}
          <path d={arc(colC(C_EPI), HERO_Y + 14, RS.x0 + 150, 336, 70)} stroke={VIOLET} strokeWidth={2.5} fill="none" {...drawDash(v('exist'), 900)} />
          <Mark x={RS.x0 + 376} y={336} r={16} kind="check" u={smooth(span(v('exist'), 0.7, 1))} />
          {/* an example of what it would catch */}
          {v('empty') > 0.01 && (
            <g>
              <IdChip x={RS.x0 + 56} y={474} text="made-up ref" color={RED} dashed w={150} />
              <path d={`M${RS.x0 + 132} 474 H${RS.x0 + 150 + 80 * smooth(v('empty'))}`} stroke={RED} strokeWidth={2.5} strokeDasharray="6 5" />
              <rect x={RS.x0 + 240} y={456} width={110} height={36} rx={9} fill="none" stroke={SLATE} strokeWidth={2} strokeDasharray="6 5" />
              <Mark x={RS.x0 + 376} y={474} r={16} kind="cross" u={smooth(span(v('empty'), 0.6, 1))} />
              <Txt x={RS.x0 + 295} y={520} size={20} color={DIM} opacity={v('empty')}>
                an example: nothing there
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ===== gate D: before the probe, outside the recent window ===== */}
      {dOn > 0.01 && (
        <g opacity={dOn}>
          {stageTitle('D', 'order and window', 1)}
          {(() => {
            const y = 330;
            const x0 = RS.x0 + 10;
            const w = 350;
            const px = x0 + w - 6;
            const evX = lerp(colC(C_EPI) + 400, x0 + 70, smooth(v('precede')));
            return (
              <g>
                <Tape x={(m) => x0 + m * 3.5} y={y} amp={18} m0={0} m1={98} scale={3.5} runs={[{ a: 0, b: 98, color: SLATE }]} gap={2.4} left={x0 - 4} right={x0 + w} />
                <Probe id={ID} x={px} y={y} amp={18} />
                {/* recent window */}
                <rect x={px - 52} y={y - 34} width={46} height={68} rx={8} fill={BLUE} fillOpacity={0.14} stroke={BLUE} strokeWidth={2} />
                <Txt x={px - 30} y={y + 62} size={20} color={BLUE}>
                  window
                </Txt>
                <Tick x={evX} y={y} amp={24} color={VIOLET} u={v('gD')} width={5} />
                <Txt x={x0 + 70} y={y - 40} size={22} color={VIOLET} mono weight={700} opacity={smooth(v('precede'))}>
                  day7-50
                </Txt>
                <Mark x={RS.x0 + 30} y={430} r={16} kind="check" u={smooth(span(v('precede'), 0.6, 1))} />
                <Txt x={RS.x0 + 56} y={438} size={24} anchor="start" opacity={smooth(span(v('precede'), 0.6, 1))}>
                  comes before the probe
                </Txt>
                <Mark x={RS.x0 + 30} y={478} r={16} kind="check" u={v('outside')} />
                <Txt x={RS.x0 + 56} y={486} size={24} anchor="start" opacity={v('outside')}>
                  outside the recent window
                </Txt>
                {v('outside') > 0.01 && (
                  <path d={`M${x0 + 70} ${y + 30} Q ${(x0 + 70 + px - 52) / 2} ${y + 70} ${px - 56} ${y + 30}`} stroke={GREEN} strokeWidth={2} fill="none" strokeDasharray="5 5" opacity={v('outside')} />
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ===== gate S: grounding inside the declared context ===== */}
      {sOn > 0.01 && (
        <g opacity={sOn}>
          {stageTitle('S', 'grounding stays inside', 1)}
          {/* the fence on the row */}
          {v('fence') > 0.01 && (
            <rect
              x={(v('probeOk') > 0.5 ? colX[0] : colX[1]) - 2 + (1 - smooth(v('probeOk'))) * 0}
              y={HERO_Y - RP / 2 - 8}
              width={(v('probeOk') > 0.5 ? colX[3] - colX[0] : colX[3] - colX[1]) + 4}
              height={RP + 16}
              rx={10}
              fill="none"
              stroke={GREEN}
              strokeWidth={3}
              strokeDasharray="10 6"
              opacity={smooth(v('fence'))}
            />
          )}
          {v('fence') > 0.01 && (
            <path d={arc(colC(C_GRD), HERO_Y + 16, colC(C_EPI), HERO_Y + 16, -40)} stroke={VIOLET} strokeWidth={2.5} fill="none" {...drawDash(smooth(span(v('fence'), 0.3, 1)), 300)} />
          )}
          <Mark x={colC(C_GRD)} y={HERO_Y + 46} r={14} kind="check" u={smooth(span(v('fence'), 0.6, 1))} />
          <Txt x={RS.x0} y={262} size={24} anchor="start" opacity={smooth(span(v('fence'), 0.3, 1))}>
            {'declared: thread, references'}
          </Txt>
          <Txt x={RS.x0} y={298} size={24} anchor="start" color={AMBER_LIT} opacity={smooth(v('probeOk'))}>
            and the probe itself
          </Txt>
          {/* an example from outside */}
          {v('outsider') > 0.01 && (() => {
            const o = v('outsider');
            const x = o < 0.5 ? lerp(RS.x1 - 70, RS.x0 + 160, smooth(o * 2)) : lerp(RS.x0 + 160, RS.x0 + 260, smooth((o - 0.5) * 2));
            return (
              <g>
                <rect x={RS.x0} y={360} width={110} height={110} rx={14} fill="none" stroke={GREEN} strokeWidth={2.5} strokeDasharray="10 6" />
                <Txt x={RS.x0 + 55} y={424} size={20} color={GREEN}>
                  context
                </Txt>
                <IdChip x={x} y={414} text="made-up id" color={RED} dashed w={140} />
                <Mark x={RS.x0 + 130} y={378} r={14} kind="cross" u={smooth(span(o, 0.4, 0.7))} />
                <Txt x={RS.x0 + 200} y={490} size={20} color={DIM}>
                  an example: an id outside
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* ===== gate U: references and location agree ===== */}
      {uOn > 0.01 && (
        <g opacity={uOn}>
          {stageTitle('U', 'references, location agree', 1)}
          {v('agree') > 0.01 && (
            <g>
              <path d={arc(colC(C_EPI), HERO_Y - 16, colC(C_LOC), HERO_Y - 16, -26)} stroke={GREEN} strokeWidth={3} fill="none" {...drawDash(v('agree'), 200)} />
              <path d={`M${colC(C_EPI) - 6} ${HERO_Y - 26} l6 10 l6 -10 M${colC(C_LOC) - 6} ${HERO_Y - 26} l6 10 l6 -10`} stroke={GREEN} strokeWidth={2.5} fill="none" opacity={smooth(span(v('agree'), 0.7, 1))} />
            </g>
          )}
          <g opacity={smooth(v('agree'))}>
            <IdChip x={RS.x0 + 70} y={280} text="day7-50" color={VIOLET} w={128} />
            <path d={`M${RS.x0 + 140} 280 H${RS.x0 + 196}`} stroke={INK} strokeWidth={2.5} />
            <IdChip x={RS.x0 + 266} y={280} text="episode" color={INK} w={128} />
            <Mark x={RS.x0 + 356} y={280} r={15} kind="check" u={smooth(span(v('agree'), 0.6, 1))} />
          </g>
          <g opacity={v('noRef')}>
            <IdChip x={RS.x0 + 70} y={380} text="—" color={SLATE} w={128} />
            <path d={`M${RS.x0 + 140} 380 H${RS.x0 + 196}`} stroke={INK} strokeWidth={2.5} />
            <IdChip x={RS.x0 + 266} y={380} text="thread" color={BLUE} w={128} />
            <Txt x={RS.x0} y={344} size={22} anchor="start" color={DIM}>
              no reference → no distant location
            </Txt>
          </g>
        </g>
      )}

      {/* ===== the repair: 51 rows ===== */}
      {rOn > 0.01 && (
        <g opacity={rOn}>
          <Txt x={RS.x0} y={150} size={30} anchor="start" weight={800} color={RED} opacity={smooth(v('stale'))}>
            51 rows
          </Txt>
          <Txt x={RS.x0 + 126} y={150} size={24} anchor="start" opacity={smooth(v('stale'))}>
            kept a stale location
          </Txt>
          {REPAIR.map((r) => {
            const u = smooth(stag(v('stale'), r.i, 51, 12));
            if (u <= 0.01) return null;
            const col = r.i % 17;
            const row = Math.floor(r.i / 17);
            const x = RS.x0 + col * 21.5;
            const y = 190 + row * 34;
            const rs = stag(v('reset'), r.i, 51, 14);
            const fill = rs > 0.5 ? (r.none ? SLATE_LIT : BLUE) : RED;
            return (
              <g key={r.i} opacity={u}>
                <rect x={x} y={y} width={16} height={24} rx={4} fill={fill} opacity={0.9} />
                {v('gone') > 0.01 && rs <= 0.5 && <rect x={x + 4} y={y + 4} width={8} height={4} rx={2} fill={HALO} opacity={v('gone')} />}
              </g>
            );
          })}
          <Txt x={RS.x0} y={318} size={22} anchor="start" color={DIM} opacity={v('gone') * (1 - smooth(v('reset')))}>
            no references left, locus still distant
          </Txt>
          {/* split bar: 48 to thread, 3 to none */}
          {v('reset') > 0.01 && (() => {
            const W = 360;
            const u = smooth(v('reset'));
            return (
              <g opacity={u}>
                <rect x={RS.x0} y={350} width={(W * 48) / 51} height={30} rx={5} fill={BLUE} />
                <rect x={RS.x0 + (W * 48) / 51 + 3} y={350} width={(W * 3) / 51 - 3} height={30} rx={3} fill={SLATE_LIT} />
                <Txt x={RS.x0} y={418} size={30} anchor="start" weight={800} color={BLUE}>
                  48
                </Txt>
                <Txt x={RS.x0 + 46} y={416} size={24} anchor="start">
                  reset to thread
                </Txt>
                <Txt x={RS.x1} y={418} size={30} anchor="end" weight={800} color={SLATE_LIT}>
                  3
                </Txt>
                <Txt x={RS.x1} y={452} size={24} anchor="end">
                  reset to none
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* the repair's counts stay through line 7 */}
      {v('xR') > 0.01 && v('xTV') < 0.99 && (
        <g opacity={smooth(v('xR')) * (1 - v('xTV'))}>
          <Txt x={RS.x0} y={474} size={24} anchor="start" weight={700} color={RED}>
            {'51 stale rows: 48 + 3 reset'}
          </Txt>
        </g>
      )}

      {/* ===== gate T: the totals row; gate V: the strata ===== */}
      {tOn > 0.01 && (
        <g opacity={tOn}>
          {(() => {
            const y = R0 + ROWS * RP + 44;
            return (
              <g>
                <rect x={SX} y={y - 22} width={SHEET_W} height={44} rx={8} fill={HALO} stroke={INK} strokeWidth={2} />
                <Gate x={SX + 30} y={y} letter="" u={1} turn={turn} />
                <Txt x={SX + 72} y={y + 9} size={24} anchor="start">
                  Gate T: totals
                </Txt>
                <Mark x={SX + 300} y={y} r={14} kind="check" u={smooth(v('gT'))} />
                {v('staleTot') > 0.01 && (
                  <g opacity={v('staleTot')}>
                    <rect x={SX + 360} y={y - 17} width={260} height={34} rx={8} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="7 5" />
                    <Txt x={SX + 490} y={y + 8} size={20} color={RED}>
                      an example stale total
                    </Txt>
                    <Mark x={SX + 642} y={y} r={14} kind="cross" u={1} />
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}
      {vOn > 0.01 && (
        <g opacity={vOn}>
          {stageTitle('V', 'every row in a declared stratum', 1)}
          {['proportional', 'enriched', 'abstention'].map((name, i) => {
            const x = RS.x0 + i * 124;
            return (
              <g key={name}>
                <path d={`M${x} 300 v90 h112 v-90`} stroke={SLATE_LIT} strokeWidth={2.5} fill={SLATE_LIT} fillOpacity={0.04} />
                <Txt x={x + 56} y={420} size={20} color={INK}>
                  {name}
                </Txt>
              </g>
            );
          })}
          {(() => {
            const d = v('dropIn');
            const a = smooth(span(d, 0, 0.45));
            const b = span(d, 0.5, 1);
            const by = b < 0.5 ? lerp(230, 286, smooth(b * 2)) : lerp(286, 240, smooth((b - 0.5) * 2));
            return (
              <g>
                <rect x={RS.x0 + 124 + 30} y={lerp(230, 352, a) - 10} width={52} height={20} rx={4} fill={SLATE_LIT} opacity={clamp(d * 6)} />
                {b > 0 && (
                  <g>
                    <rect x={RS.x1 - 40} y={by - 10} width={52} height={20} rx={4} fill={RED} opacity={0.9} />
                    <Mark x={RS.x1 - 60} y={by - 22} r={13} kind="cross" u={smooth(span(b, 0.4, 0.7))} />
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ===== 22 of 26 gates ===== */}
      {gridOn > 0.01 && (
        <g opacity={gridOn}>
          {(() => {
            const k2 = lerp(1, 0.62, gridSmall);
            const ox = lerp(RS.x0, RS.x0 + 136, gridSmall);
            const oy = lerp(128, 92, gridSmall);
            const pitch = 52 * k2;
            const sq = 44 * k2;
            return (
              <g>
                {Array.from({ length: 26 }, (_, i) => {
                  const runs = i < 22;
                  const u = runs ? smooth(stag(v('grid'), i, 22, 6)) : smooth(stag(v('four'), i - 22, 4, 2));
                  if (u <= 0.01) return null;
                  const x = ox + (i % 7) * pitch;
                  const y = oy + Math.floor(i / 7) * pitch;
                  const letter = runs ? '' : NEED_TEXT[i - 22];
                  return (
                    <g key={i} opacity={u}>
                      <rect x={x} y={y} width={sq} height={sq} rx={8 * k2} fill={runs ? GREEN : SLATE_DIM} fillOpacity={runs ? 0.85 : 1} stroke={runs ? GREEN : SLATE} strokeWidth={2} />
                      {!runs && v('withheld') > 0.01 && <rect x={x + 4 * k2} y={y + sq * 0.62} width={(sq - 8 * k2) * v('withheld')} height={sq * 0.24} rx={3} fill="#000" />}
                      {letter && (
                        <text x={x + sq / 2} y={y + sq * 0.5 + 8 * k2} fontSize={24 * k2 < 20 ? 20 : 24 * k2} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={runs ? HALO : INK}>
                          {letter}
                        </text>
                      )}
                    </g>
                  );
                })}
                <g opacity={1 - gridSmall}>
                  <Txt x={RS.x0} y={378} size={72} anchor="start" weight={800} color={GREEN} opacity={smooth(span(v('grid'), 0.2, 0.7))}>
                    22
                  </Txt>
                  <Txt x={RS.x0 + 98} y={352} size={24} anchor="start" opacity={smooth(span(v('grid'), 0.2, 0.7))}>
                    run on the
                  </Txt>
                  <Txt x={RS.x0 + 98} y={380} size={24} anchor="start" opacity={smooth(span(v('grid'), 0.2, 0.7))}>
                    manifest alone
                  </Txt>
                  <Txt x={RS.x0} y={470} size={72} anchor="start" weight={800} color={SLATE_LIT} opacity={v('four')}>
                    4
                  </Txt>
                  <Txt x={RS.x0 + 60} y={444} size={24} anchor="start" opacity={v('four')}>
                    need the withheld text
                  </Txt>
                  <Txt x={RS.x0 + 60} y={472} size={24} anchor="start" mono weight={700} opacity={v('four')}>
                    A · L · N · Q
                  </Txt>
                </g>
                <Txt x={ox} y={oy - 14} size={22} anchor="start" color={DIM} opacity={smooth(v('grid'))}>
                  26 gates
                </Txt>
                <Txt x={ox} y={oy + 4 * pitch + 18} size={20} anchor="start" color={DIM} opacity={gridSmall}>
                  {'22 manifest · 4 need text'}
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* ===== line 9: consistent, and the open question ===== */}
      {v('consistent') > 0.01 && (
        <g>
          <rect x={SX - 6} y={R0 - 4} width={colX[C_WORDS] - SX + 4} height={ROWS * RP + 8} rx={10} fill="none" stroke={GREEN} strokeWidth={3} opacity={v('consistent')} />
          <g transform={`translate(${(SX + colX[C_WORDS]) / 2} ${R0 + ROWS * RP * 0.8}) rotate(-5) scale(${lerp(1.5, 1, smooth(v('consistent')))})`} opacity={clamp(v('consistent') * 2)}>
            <rect x={-150} y={-36} width={300} height={72} rx={12} fill={HALO} fillOpacity={0.9} stroke={GREEN} strokeWidth={4} />
            <text y={16} fontSize={44} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={GREEN}>
              consistent
            </text>
          </g>
          <Txt x={SX} y={R0 + ROWS * RP + 40} size={24} anchor="start" color={GREEN} opacity={v('consistent')}>
            the structure holds
          </Txt>
        </g>
      )}
      {v('question') > 0.01 && (
        <g opacity={v('question')}>
          <Glow id={ID} name="slate" x={colC(C_WORDS)} y={R0 + ROWS * RP * 0.8} r={110} opacity={0.5} />
          <Txt x={colC(C_WORDS)} y={R0 + ROWS * RP * 0.8 + 50 + (1 - smooth(v('question'))) * 30} size={150} weight={800} color={SLATE_LIT}>
            ?
          </Txt>
          <Txt x={colX[C_WORDS] + COLS[C_WORDS].w} y={R0 + ROWS * RP + 40} size={24} anchor="end" color={SLATE_LIT}>
            do the words support the labels?
          </Txt>
        </g>
      )}
      {v('audit') > 0.01 && (
        <g>
          <path d={arc(colX[C_WORDS] + COLS[C_WORDS].w + 6, R0 + ROWS * RP * 0.8, RS.x0 + 10, 380, -40)} stroke={SLATE_LIT} strokeWidth={3} fill="none" {...drawDash(v('audit'), 300)} />
          <g opacity={smooth(span(v('audit'), 0.5, 1))}>
            <rect x={RS.x0 + 10} y={342} width={340} height={76} rx={14} fill={CARD} stroke={SLATE_LIT} strokeWidth={2.5} />
            <Txt x={RS.x0 + 180} y={390} size={30} weight={700}>
              a separate audit
            </Txt>
          </g>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
