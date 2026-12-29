// When Memory Matters, chapter 5: one probe is scored (a ranked list against its gold set), then the same
// nearest-first ranking is run over whole populations: 0.959 on all chat probes, 0.022 on the distant ones.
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
  clamp,
  hash,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'when-memory-matters-5';
const TEAL = '#2dd4bf'; // coverage: reported on its own

// ---------------------------------------------------------------------------
// The probe's stretch of U10 (local indexes; day lengths drawn, not counted)
// ---------------------------------------------------------------------------
const D7 = 800;
const D8 = 950;
const P = D8 + 150; // day8-151
const EARLY = D7 + 49; // day7-50
const zx = (l: number) => 90 + (l - D7) * 2.9 + (l >= D8 ? 26 : 0);
const TY = 96;
const TAMP = 20;

// the ranked list (a submission)
const LST = { x: 568, w: 222, y0: 236, pitch: 46, h: 36 };
const slotY = (i: number) => LST.y0 + i * LST.pitch;
const SLIP = { x: 520, y: 164, w: 290, h: 370 };
// the gold set card
const GOLD = { x: 104, y: 196, w: 340, h: 236 };
const goldRow = (i: number) => GOLD.y + 92 + i * 52;
// right-hand area
const RX = 860;

// data (plan): 0.959 over 1,477 probes with a reference set (72.6% answerable from the thread);
// 0.022 on the 404 distant ones; gain +0.004 on memory probes and +0.104 on the rest (96%).
const BAR = { x: 400, w: 780 };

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
  const tapeIn = ch('tapeIn');
  go(tapeIn, 1, 0, 0.8);
  const near = ch('near');
  go(near, 1, voice.on(0, 'nearby') - 0.1, 0.9, ease.move);
  const fillList = ch('fillList');
  go(fillList, 1, voice.on(0, 'message'), 1.2, ease.linear);
  const miss = ch('miss');
  go(miss, 1, voice.on(0, 'miss'), 0.6, ease.pop);

  // line 1
  const slip = ch('slip');
  go(slip, 1, voice.on(1, 'accepts'), 0.8, ease.move);
  const ranks = ch('ranks');
  go(ranks, 1, voice.on(1, 'ranked'), 0.8, ease.linear);
  const replyBox = ch('replyBox');
  go(replyBox, 1, voice.on(1, 'reply'), 0.6, ease.move);
  const out1 = ch('out1');
  go(out1, 1, voice.at(2) + 0.2, 0.5);

  // line 2
  const gold = ch('gold');
  go(gold, 1, voice.on(2, 'target'), 0.7, ease.move);
  const gRecent = ch('gRecent');
  go(gRecent, 1, voice.on(2, 'recent'), 0.8, ease.move);
  const gEpi = ch('gEpi');
  go(gEpi, 1, voice.on(2, 'episode'), 0.8, ease.move);
  const gProf = ch('gProf');
  go(gProf, 1, voice.on(2, 'profile'), 0.6);

  // line 3
  const example = ch('example');
  go(example, 1, voice.at(3), 0.6);
  const found = ch('found');
  go(found, 1, voice.on(3, 'one'), 0.7, ease.pop);
  const half = ch('half');
  go(half, 1, voice.on(3, 'half'), 0.8, ease.move);
  const recallLbl = ch('recallLbl');
  go(recallLbl, 1, voice.on(3, 'recall'), 0.5);
  const first = ch('first');
  go(first, 1, voice.on(3, 'first'), 0.5, ease.pop);

  // line 4
  const empty = ch('empty');
  go(empty, 1, voice.on(4, 'Empty'), 0.8, ease.move);
  const abst = ch('abst');
  go(abst, 1, voice.on(4, 'abstention'), 0.5, ease.pop);
  const cover = ch('cover');
  go(cover, 1, voice.on(4, 'coverage'), 0.7, ease.move);

  // line 5
  const out4 = ch('out4');
  go(out4, 1, voice.at(5) - 0.1, 0.6);
  const reply = ch('reply');
  go(reply, 1, voice.at(5), 0.7, ease.move);
  const blackout = ch('blackout');
  go(blackout, 1, voice.on(5, 'actual'), 0.7, ease.move);
  const judge = ch('judge');
  go(judge, 1, voice.on(5, 'judge'), 0.7, ease.move);
  const checked = ch('checked');
  go(checked, 1, voice.on(5, 'Checked'), 0.6);
  const gauges = ch('gauges');
  go(gauges, 1, voice.on(5, 'memory'), 0.9, ease.move);
  const gauge2 = ch('gauge2');
  go(gauge2, 1, voice.on(5, 'exact'), 0.9, ease.move);

  // line 6
  const step = ch('step');
  go(step, 1, voice.on(6, 'recent') - 0.9, 0.9, ease.move);
  const pop = ch('pop');
  go(pop, 1, voice.on(6, 'recent') - 0.3, 0.6);
  const bar1 = ch('bar1');
  go(bar1, 1, voice.on(6, 'recent'), voice.after(6, 'impressive') - voice.on(6, 'recent'), ease.move);
  const share = ch('share');
  go(share, 1, voice.on(6, 'recent'), 0.6);

  // line 7
  const bar2 = ch('bar2');
  go(bar2, 1, voice.on(7, 'earlier'), 0.7, ease.move);
  const fall = ch('fall');
  go(fall, 1, voice.on(7, 'falls'), 1.1, ease.move);
  const pct = ch('pct');
  go(pct, 1, voice.on(7, 'two point') - 0.05, 0.5, ease.pop);

  // line 8
  const dock = ch('dock');
  go(dock, 1, voice.at(8) - 0.3, 1.1, ease.move);
  const gain = ch('gain');
  go(gain, 1, voice.on(8, 'recorded'), 0.8, ease.move);
  const perProbe = ch('perProbe');
  go(perProbe, 1, voice.on(8, 'gain'), 0.8);
  const shares = ch('shares');
  go(shares, 1, voice.on(8, 'three in'), 0.6);
  const split = ch('split');
  go(split, 1, voice.on(8, 'ninety'), 0.8, ease.move);

  // line 9
  const line = ch('line');
  go(line, 1, voice.at(9) - 0.2, 1.3, ease.move);
  const s1 = ch('s1');
  go(s1, 1, voice.on(9, 'conversation'), 0.5);
  const s2 = ch('s2');
  go(s2, 1, voice.on(9, 'evidence'), 0.5);
  const s3 = ch('s3');
  go(s3, 1, voice.on(9, 'score'), 0.5);
  const rem = ch('rem');
  go(rem, 1, voice.on(9, 'decision'), 0.7, ease.move);
  const sep = ch('sep');
  go(sep, 1, voice.on(9, 'separate'), 0.6, ease.pop);
  const ret = ch('ret');
  go(ret, 1, voice.on(9, 'ability'), 0.7, ease.move);

  return {
    tl,
    c: {
      drift, tapeIn, near, fillList, miss, slip, ranks, replyBox, out1, gold, gRecent, gEpi, gProf, example, found, half,
      recallLbl, first, empty, abst, cover, out4, reply, blackout, judge, checked, gauges, gauge2, step, pop, bar1, share, bar2, fall, pct,
      dock, gain, perProbe, shares, split, line, s1, s2, s3, rem, sep, ret,
    },
  };
}
const scene = buildScene();
type Key = keyof typeof scene.c;

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Chip({ x, y, text, color, u = 1, w = 132 }: { x: number; y: number; text: string; color: string; u?: number; w?: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={Math.min(1, u)}>
      <rect x={x} y={y - 18} width={w} height={36} rx={9} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2} />
      <text x={x + w / 2} y={y + 8} fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

function Gauge({ x, y, r, value, color, u }: { x: number; y: number; r: number; value: number; color: string; u: number }) {
  if (u <= 0.01) return null;
  const a0 = Math.PI;
  const a1 = Math.PI + Math.PI * value * smooth(u);
  const p = (a: number) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  return (
    <g opacity={clamp(u * 3)}>
      <path d={`M${p(a0)} A${r} ${r} 0 0 1 ${p(2 * Math.PI)}`} stroke={SLATE_DIM} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d={`M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)}`} stroke={color} strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const v = (k: Key) => s.get(scene.c[k]);
  const drift = v('drift');
  const step = smooth(v('step'));
  const board = 1 - step; // the single example
  const dock = smooth(v('dock'));
  const line = smooth(v('line'));

  const px = zx(P);
  const rx = zx(P - 1);
  const ex = zx(EARLY);
  const near = v('near');
  const fillList = v('fillList');
  const example = smooth(v('example'));
  const out4 = v('out4');

  // bars (line 6-8), docked small at the top on line 8, in the closing line on line 9
  const bx = lerp(lerp(BAR.x, 840, dock), 900, line);
  const bw = lerp(lerp(BAR.w, 360, dock), 300, line);
  const by1 = lerp(lerp(250, 110, dock), 402, line);
  const by2 = lerp(lerp(392, 166, dock), 452, line);
  const bh = lerp(lerp(54, 26, dock), 22, line);
  const v959 = 0.959 * smooth(v('bar1'));
  const v2 = lerp(0.959, 0.022, smooth(v('fall'))) * smooth(v('bar2'));

  return (
    <g>
      <CastDefs id={ID} />
      <Room id={ID} />

      {/* ===== the single example ===== */}
      {board > 0.01 && (
        <g opacity={board}>
          {/* the probe's tape */}
          <g opacity={v('tapeIn')}>
            <Tape x={zx} y={TY} amp={TAMP} m0={D7} m1={P + 60} scale={2.9} runs={[{ a: D7, b: P - 1, color: SLATE }, { a: P + 1, b: P + 60, color: SLATE_DIM }]} gap={2.4} />
            <Probe id={ID} x={px} y={TY} amp={TAMP} />
            <Txt x={px} y={TY + 54} size={22} color={AMBER_LIT} mono weight={700}>
              day8-151
            </Txt>
            <Glow id={ID} name="violet" x={ex} y={TY} r={40} opacity={0.45 + 0.25 * Math.sin(drift * 70)} />
            <Glow id={ID} name="slate" x={90 + ((drift * 8) % 1) * 1000} y={TY} r={60} opacity={0.35} />
            <Tick x={ex} y={TY} amp={TAMP * 1.2} color={VIOLET} width={4} />
          </g>
          <Mark x={ex + 26} y={TY - 26} r={15} kind="cross" u={v('miss')} />
          <Txt x={ex} y={TY + 54} size={24} color={VIOLET} opacity={v('miss') * (1 - example)}>
            missed: day7-50
          </Txt>
          <Txt x={ex + 210} y={TY + 54} size={22} color={DIM} opacity={v('miss') * (1 - v('gold'))}>
            (earlier)
          </Txt>

          {/* the ranked list: nearest first */}
          {near > 0.01 && (
            <g>
              <Txt x={LST.x} y={LST.y0 - 36} size={24} anchor="start" color={DIM} opacity={near * (1 - v('slip'))}>
                nearest first
              </Txt>
              {[0, 1, 2, 3, 4].map((i) => {
                const u = i === 0 ? smooth(near) : smooth(stag(fillList, i - 1, 4, 2));
                if (u <= 0.01) return null;
                const sx = zx(P - 1 - i);
                const x = lerp(sx - 8, LST.x, u);
                const y = lerp(TY, slotY(i), u);
                const w = lerp(16, LST.w, u);
                const correct = i === 0 && v('first') > 0.5;
                return (
                  <g key={i}>
                    <rect x={x} y={y - LST.h / 2} width={w} height={LST.h} rx={9} fill={i === 0 ? BLUE : SLATE} fillOpacity={i === 0 ? 0.2 : 0.12} stroke={i === 0 ? BLUE : SLATE} strokeWidth={2} strokeDasharray={example > 0.5 ? '7 5' : undefined} />
                    {u > 0.9 &&
                      (i === 0 ? (
                        <text x={LST.x + LST.w / 2} y={y + 8} fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={BLUE}>
                          day8-150
                        </text>
                      ) : (
                        <rect x={LST.x + 20} y={y - 4} width={120 + 60 * hash(i)} height={8} rx={4} fill={SLATE} />
                      ))}
                    {correct && <Mark x={LST.x + LST.w + 24} y={y} r={15} kind="check" u={smooth(span(v('first'), 0.5, 1))} />}
                  </g>
                );
              })}
              <Txt x={LST.x + LST.w + 24} y={slotY(0) + 8} size={24} anchor="start" color={BLUE} opacity={smooth(span(near, 0.6, 1)) * (1 - v('out1'))}>
                found: day8-150 (nearby)
              </Txt>
              {/* rank numbers */}
              {[0, 1, 2, 3, 4].map((i) => (
                <Txt key={i} x={LST.x - 14} y={slotY(i) + 8} size={22} anchor="end" color={INK} weight={700} opacity={smooth(stag(v('ranks'), i, 5, 2)) * (1 - smooth(v('empty')))}>
                  {String(i + 1)}
                </Txt>
              ))}
            </g>
          )}
          {/* the submission slip */}
          {v('slip') > 0.01 && (
            <g opacity={v('slip')}>
              <rect x={SLIP.x} y={SLIP.y} width={SLIP.w} height={SLIP.h} rx={16} fill="none" stroke={SLATE_LIT} strokeWidth={2} strokeDasharray={example > 0.5 ? '9 7' : undefined} />
              <Txt x={SLIP.x + 18} y={SLIP.y + 32} size={24} anchor="start" weight={700}>
                {example > 0.5 ? 'an example submission' : 'a submission'}
              </Txt>
              <Txt x={SLIP.x + SLIP.w + 24} y={slotY(2) - 6} size={24} anchor="start" opacity={smooth(v('ranks')) * (1 - v('out1'))}>
                turns it consulted,
              </Txt>
              <Txt x={SLIP.x + SLIP.w + 24} y={slotY(2) + 24} size={24} anchor="start" opacity={smooth(v('ranks')) * (1 - v('out1'))}>
                most relevant first
              </Txt>
              {v('replyBox') > 0.01 && (
                <g opacity={v('replyBox')}>
                  <rect x={LST.x} y={slotY(4) + 34} width={LST.w} height={46} rx={10} fill={SLATE_LIT} fillOpacity={0.06} stroke={SLATE_LIT} strokeWidth={2} />
                  <path d={`M${LST.x + 18} ${slotY(4) + 57}h70M${LST.x + 98} ${slotY(4) + 57}h90`} stroke={SLATE} strokeWidth={7} strokeLinecap="round" />
                  <Txt x={SLIP.x + SLIP.w + 24} y={slotY(4) + 66} size={24} anchor="start" opacity={1 - v('out1')}>
                    plus a reply or an answer
                  </Txt>
                </g>
              )}
            </g>
          )}

          {/* the gold set */}
          {v('gold') > 0.01 && (
            <g opacity={v('gold')}>
              <rect x={GOLD.x} y={GOLD.y} width={GOLD.w} height={GOLD.h} rx={16} fill={CARD} fillOpacity={0.92} />
              <rect x={GOLD.x} y={GOLD.y} width={GOLD.w} height={GOLD.h} rx={16} fill="none" stroke={VIOLET} strokeWidth={2.5} />
              <Txt x={GOLD.x + 22} y={GOLD.y + 40} size={30} anchor="start" weight={800} color={VIOLET}>
                gold set
              </Txt>
              <Txt x={GOLD.x + 160} y={GOLD.y + 40} size={22} anchor="start" color={DIM}>
                = what to find
              </Txt>
              {[
                { name: 'recent thread', id: 'day8-150', color: BLUE, u: v('gRecent'), fromX: rx },
                { name: 'episode', id: 'day7-50', color: VIOLET, u: v('gEpi'), fromX: ex },
              ].map((r, i) => {
                const y = goldRow(i);
                const u = smooth(r.u);
                const cx = lerp(r.fromX - 66, GOLD.x + 186, u);
                const cy = lerp(TY, y, u);
                const struck = i === 0 ? smooth(v('found')) : 0;
                return (
                  <g key={r.name}>
                    <Txt x={GOLD.x + 22} y={y + 8} size={22} anchor="start" color={DIM} opacity={u}>
                      {r.name}
                    </Txt>
                    <Chip x={cx} y={cy} text={r.id} color={r.color} u={clamp(r.u * 4)} />
                    {struck > 0.01 && <Mark x={GOLD.x + 186 + 132 + 4} y={y} r={13} kind="check" u={struck} />}
                  </g>
                );
              })}
              <Txt x={GOLD.x + 22} y={goldRow(2) + 8} size={22} anchor="start" color={DIM} opacity={v('gProf')}>
                profile
              </Txt>
              <Txt x={GOLD.x + 252} y={goldRow(2) + 8} size={22} color={SLATE} opacity={v('gProf')}>
                none
              </Txt>
            </g>
          )}

          {/* recall: one of two */}
          {v('half') > 0.01 && out4 < 1 && (
            <g opacity={1 - out4}>
              <Txt x={RX} y={250} size={58} anchor="start" weight={800} opacity={v('half')}>
                1 ÷ 2 = 0.5
              </Txt>
              <rect x={RX} y={276} width={330} height={22} rx={11} fill="none" stroke={SLATE} strokeWidth={2} opacity={v('half')} />
              <rect x={RX} y={276} width={165 * smooth(v('half'))} height={22} rx={11} fill={VIOLET} />
              <Txt x={RX} y={334} size={24} anchor="start" color={DIM} opacity={v('recallLbl')}>
                recall = found ÷ required
              </Txt>
            </g>
          )}
          {/* empty targets, and coverage apart */}
          {v('empty') > 0.01 && out4 < 1 && (
            <g opacity={(1 - out4) * smooth(v('empty'))}>
              <rect x={RX} y={376} width={150} height={74} rx={12} fill="none" stroke={VIOLET} strokeWidth={2} />
              <Txt x={RX + 75} y={404} size={22} color={VIOLET}>
                target
              </Txt>
              <Txt x={RX + 75} y={436} size={24} color={SLATE_LIT}>
                empty
              </Txt>
              <path d={`M${RX + 160} 412 H${RX + 196}`} stroke={INK} strokeWidth={2.5} />
              <rect x={RX + 206} y={376} width={124} height={74} rx={12} fill="none" stroke={SLATE_LIT} strokeWidth={2} strokeDasharray="7 5" />
              <Txt x={RX + 268} y={420} size={22} color={SLATE_LIT}>
                no list
              </Txt>
              <Mark x={RX + 330} y={378} r={15} kind="check" u={v('abst')} />
              <Txt x={RX} y={480} size={22} anchor="start" color={DIM} opacity={v('abst')}>
                scored for holding back
              </Txt>
            </g>
          )}
          {v('cover') > 0.01 && out4 < 1 && (
            <g opacity={(1 - out4) * v('cover')}>
              <rect x={RX} y={500} width={330} height={40} rx={20} fill={TEAL} fillOpacity={0.1} stroke={TEAL} strokeWidth={2} />
              <Txt x={RX + 165} y={527} size={22} color={TEAL}>
                coverage, reported apart
              </Txt>
            </g>
          )}

          {/* reply correctness needs the text and a judge */}
          {v('reply') > 0.01 && (
            <g opacity={smooth(v('reply'))}>
              <rect x={RX} y={176} width={350} height={84} rx={14} fill={CARD} stroke={SLATE_LIT} strokeWidth={2} />
              <path d={`M${RX + 20} 206h90M${RX + 120} 206h110M${RX + 240} 206h80M${RX + 20} 232h120M${RX + 150} 232h70`} stroke={SLATE} strokeWidth={8} strokeLinecap="round" />
              <rect x={RX + 10} y={188} width={330 * smooth(v('blackout'))} height={60} rx={8} fill="#000" />
              <Tag x={RX + 350} y={176} anchor="end" color={RED} size={22} opacity={v('blackout')}>
                text withheld
              </Tag>
              {v('judge') > 0.01 && (
                <g opacity={v('judge')}>
                  <circle cx={RX + 30} cy={304} r={10} fill={INK} />
                  <path d={`M${RX + 14} 334 Q${RX + 14} 316 ${RX + 30} 316 Q${RX + 46} 316 ${RX + 46} 334 Z`} fill={INK} />
                  <Txt x={RX + 62} y={322} size={24} anchor="start">
                    a judge reads the text
                  </Txt>
                </g>
              )}
              {v('checked') > 0.01 && (
                <g>
                  <Gauge x={RX + 70} y={430} r={52} value={0.906} color={GREEN} u={v('gauges')} />
                  <Txt x={RX + 70} y={426} size={30} weight={800} opacity={v('gauges')}>
                    90.6%
                  </Txt>
                  <Txt x={RX + 70} y={466} size={20} color={DIM} opacity={v('gauges')}>
                    memory used?
                  </Txt>
                  <Gauge x={RX + 260} y={430} r={52} value={0.774} color={GREEN} u={v('gauge2')} />
                  <Txt x={RX + 260} y={426} size={30} weight={800} opacity={v('gauge2')}>
                    77.4%
                  </Txt>
                  <Txt x={RX + 260} y={466} size={20} color={DIM} opacity={v('gauge2')}>
                    same content score
                  </Txt>
                  <Txt x={RX + 165} y={362} size={20} color={INK} opacity={v('checked')}>
                    judge agrees with a human, 100 probes
                  </Txt>
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* ===== populations: the same ranking, two bars on one scale ===== */}
      {v('pop') > 0.01 && line < 1 && (
        <g opacity={smooth(v('pop')) * (1 - smooth(span(line, 0, 0.5)))}>
          {/* scale */}
          {dock < 0.5 && (
            <g opacity={1 - dock * 2}>
              {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                <g key={t}>
                  <line x1={bx + bw * t} x2={bx + bw * t} y1={by1 - bh} y2={by2 + bh + 8} stroke={SLATE_DIM} strokeWidth={1.5} />
                  <Txt x={bx + bw * t} y={by2 + bh + 36} size={20} color={DIM}>
                    {t === 0 ? '0' : t === 1 ? '1' : String(t)}
                  </Txt>
                </g>
              ))}
            </g>
          )}
          <rect x={bx} y={by1 - bh / 2} width={bw} height={bh} rx={bh / 4} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} />
          <rect x={bx} y={by1 - bh / 2} width={bw * v959} height={bh} rx={bh / 4} fill={BLUE} />
          <Txt x={bx - 20} y={by1 + 2} size={lerp(30, 22, dock)} anchor="end" weight={700}>
            {'all 1,477'}
          </Txt>
          <Txt x={bx - 20} y={by1 + 28} size={20} anchor="end" color={DIM} opacity={(1 - dock) * v('pop') * (1 - v('bar2'))}>
            with a reference set
          </Txt>
          <Txt x={bx + bw * v959 - 16} y={by1 + lerp(16, 9, dock)} size={lerp(44, 22, dock)} anchor="end" weight={800} color={HALO} halo={false} opacity={smooth(span(v('bar1'), 0.8, 1))}>
            0.959
          </Txt>
          {v('share') > 0.01 && dock < 1 && (
            <g opacity={v('share') * (1 - dock)}>
              <Txt x={bx} y={by1 - bh / 2 - 16} size={22} anchor="start" color={BLUE}>
                72.6% answerable from the recent thread
              </Txt>
            </g>
          )}
          {v('bar2') > 0.01 && dock < 1 && (
            <Txt x={bx} y={by2 - bh / 2 - 16} size={22} anchor="start" color={RED} opacity={v('bar2') * (1 - dock)}>
              here only the earlier evidence counts
            </Txt>
          )}
          {v('bar2') > 0.01 && (
            <g opacity={clamp(v('bar2') * 3)}>
              <rect x={bx} y={by2 - bh / 2} width={bw} height={bh} rx={bh / 4} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} />
              <rect x={bx} y={by2 - bh / 2} width={Math.max(2, bw * v2)} height={bh} rx={Math.min(bh / 4, (bw * v2) / 2)} fill={RED} opacity={0.28 + 0.72 * smooth(v('fall'))} />
              <Txt x={bx - 20} y={by2 + 2} size={lerp(30, 22, dock)} anchor="end" weight={700}>
                404 distant
              </Txt>
              <Txt x={bx - 20} y={by2 + 28} size={20} anchor="end" color={DIM} opacity={1 - dock}>
                40 sampled + 364 added
              </Txt>
              <Txt x={bx + bw * v2 + 14} y={by2 + lerp(16, 9, dock)} size={lerp(44, 22, dock)} anchor="start" weight={800} color={RED} opacity={v('pct')}>
                0.022
              </Txt>
              <Txt x={bx + bw * v2 + lerp(150, 84, dock)} y={by2 + lerp(14, 9, dock)} size={lerp(30, 20, dock)} anchor="start" color={RED} opacity={v('pct') * (1 - dock)}>
                {'= 2.2%'}
              </Txt>
            </g>
          )}
          <Txt x={bx} y={150} size={22} anchor="start" color={DIM} opacity={v('pop') * (1 - dock)}>
            recency · hit = any required turn in the top 5, recent thread too
          </Txt>
        </g>
      )}

      {/* ===== the context comparison: where the gain lands ===== */}
      {v('gain') > 0.01 && (
        <g opacity={1 - smooth(span(line, 0, 0.6))}>
          {(() => {
            const x0 = 100;
            const W = 1080;
            const y = 500;
            const cols = [580, 800, 1040];
            const rows = [
              { name: 'need memory', c: VIOLET, vals: ['+0.125', '3.4%', '+0.004'] },
              { name: 'need none', c: SLATE_LIT, vals: ['+0.107', '96.6%', '+0.104'] },
            ];
            const heads = ['gain per probe', 'share of probes', 'adds'];
            const tot = 0.108;
            const wm = (W * 0.004) / tot;
            const g = smooth(v('gain'));
            const sp = smooth(v('split'));
            return (
              <g>
                <Txt x={x0} y={252} size={30} anchor="start" weight={700} opacity={g}>
                  recorded evidence instead of the last 3 messages
                </Txt>
                {heads.map((h, k) => (
                  <Txt key={h} x={cols[k]} y={310} size={22} color={DIM} opacity={k === 1 ? v('shares') : k === 0 ? v('perProbe') : sp}>
                    {h}
                  </Txt>
                ))}
                {rows.map((r, j) => (
                  <g key={r.name}>
                    <circle cx={x0 + 10} cy={352 + j * 52} r={9} fill={r.c} opacity={v('perProbe')} />
                    <Txt x={x0 + 34} y={362 + j * 52} size={28} anchor="start" color={r.c} weight={700} opacity={v('perProbe')}>
                      {r.name}
                    </Txt>
                    {r.vals.map((s, k) => (
                      <Txt key={k} x={cols[k]} y={363 + j * 52} size={32} weight={700} color={k === 2 ? r.c : INK} opacity={k === 1 ? v('shares') : k === 0 ? v('perProbe') : sp}>
                        {s}
                      </Txt>
                    ))}
                  </g>
                ))}
                <rect x={x0} y={y - 30} width={wm * g} height={60} rx={4} fill={VIOLET} opacity={sp} />
                <rect x={x0 + (wm + 4) * sp} y={y - 30} width={Math.max(0, (W - (wm + 4) * sp) * g)} height={60} rx={10} fill={SLATE_LIT} opacity={0.4 + 0.4 * sp} />
                <Txt x={x0 + W / 2 + 20} y={y + 15} size={42} weight={800} color={HALO} halo={false} opacity={sp}>
                  96% of the gain
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* ===== closing: conversation → evidence → score; remember ≠ retrieve ===== */}
      {line > 0.01 && (
        <g opacity={line}>
          {/* conversation */}
          <g opacity={1}>
            <Tape x={(l) => 80 + (l - (P - 90)) * 2.6} y={427} amp={16} m0={P - 90} m1={P - 1} scale={2.6} runs={[{ a: P - 90, b: P - 1, color: SLATE }]} gap={2.4} />
            <Probe id={ID} x={80 + 90 * 2.6} y={427} amp={16} />
            <Txt x={190} y={500} size={24} color={INK} opacity={v('s1')}>
              conversation
            </Txt>
          </g>
          <path d="M340 427 H382 M372 417 L384 427 L372 437" stroke={INK} strokeWidth={2.5} fill="none" opacity={v('s2')} />
          {/* evidence: the gold card, small */}
          <g>
            <rect x={398} y={372} width={186} height={110} rx={12} fill={CARD} stroke={VIOLET} strokeWidth={2} />
            <Chip x={420} y={404} text="day8-150" color={BLUE} w={142} />
            <Chip x={420} y={450} text="day7-50" color={VIOLET} w={142} />
            <Txt x={491} y={516} size={24} color={INK} opacity={v('s2')}>
              evidence
            </Txt>
          </g>
          <path d="M600 427 H642 M632 417 L644 427 L632 437" stroke={INK} strokeWidth={2.5} fill="none" opacity={v('s3')} />
          {/* the ranked list, small */}
          <g>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={660} y={380 + i * 26} width={160} height={20} rx={5} fill={i === 0 ? BLUE : SLATE} fillOpacity={i === 0 ? 0.5 : 0.25} stroke={i === 0 ? BLUE : SLATE} strokeWidth={1.5} />
            ))}
          </g>
          <path d="M836 427 H878 M868 417 L880 427 L868 437" stroke={INK} strokeWidth={2.5} fill="none" opacity={v('s3')} />
          {/* score: the two bars */}
          <g>
            <rect x={900} y={391} width={300} height={22} rx={5} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} />
            <rect x={900} y={391} width={300 * 0.959} height={22} rx={5} fill={BLUE} />
            <text x={900 + 300 * 0.959 - 10} y={409} fontSize={20} fontWeight={800} fontFamily={UI} textAnchor="end" fill={HALO}>
              0.959
            </text>
            <rect x={900} y={441} width={300} height={22} rx={5} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} />
            <rect x={900} y={441} width={300 * 0.022} height={22} rx={2} fill={RED} />
            <Txt x={918} y={459} size={20} anchor="start" weight={800} color={RED}>
              0.022
            </Txt>
            <Txt x={1050} y={500} size={24} color={INK} opacity={v('s3')}>
              score
            </Txt>
          </g>
          {/* the context comparison, kept small under the score */}
          <g opacity={smooth(span(line, 0.3, 1))}>
            <rect x={900} y={524} width={(230 * 0.004) / 0.108} height={16} rx={2} fill={VIOLET} />
            <rect x={900 + (230 * 0.004) / 0.108 + 3} y={524} width={230 - (230 * 0.004) / 0.108 - 3} height={16} rx={4} fill={SLATE_LIT} opacity={0.8} />
            <Txt x={1142} y={540} size={24} anchor="start" weight={800} color={SLATE_LIT}>
              96%
            </Txt>
            <Txt x={900} y={570} size={20} anchor="start" color={DIM}>
              {'of the gain: no memory needed'}
            </Txt>
          </g>

          {/* the two decisions, held apart */}
          {v('rem') > 0.01 && (
            <g opacity={v('rem')} transform={`translate(${(1 - smooth(v('rem'))) * 30} 0)`}>
              <Txt x={330} y={200} size={46} weight={800} color={AMBER_LIT}>
                deciding to remember
              </Txt>
              {/* a switch */}
              <rect x={272} y={232} width={116} height={48} rx={24} fill={SLATE_DIM} stroke={AMBER} strokeWidth={2.5} />
              <circle cx={lerp(298, 362, 0.5 + 0.5 * Math.sin(drift * 30))} cy={256} r={18} fill={AMBER} />
            </g>
          )}
          <Txt x={640} y={218} size={96} weight={800} color={INK} opacity={v('sep')}>
            ≠
          </Txt>
          {v('ret') > 0.01 && (
            <g opacity={v('ret')} transform={`translate(${(1 - smooth(v('ret'))) * -30} 0)`}>
              <Txt x={950} y={200} size={46} weight={800} color={VIOLET}>
                being able to retrieve
              </Txt>
              {[0, 1, 2].map((i) => (
                <rect key={i} x={890} y={230 + i * 20} width={120 - i * 22} height={14} rx={4} fill={VIOLET} opacity={0.9 - i * 0.25 + 0.1 * Math.sin(drift * 40 + i)} />
              ))}
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
