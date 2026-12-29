// When Memory Matters, chapter 3: probe day8-151 unrolls a ledger. Five bands are written in turn (claim,
// retrieve and verify, tier, reply, final check), each folding to one line when done; a second model re-checks it.
import type { ReactNode } from 'react';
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
  Txt,
  UI,
  VIOLET,
  arc,
  bump,
  clamp,
  drawDash,
  fmt,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'when-memory-matters-3';

// ---------------------------------------------------------------------------
// The probe's stretch of U10 (local message indexes; day lengths are drawn, not counted)
// ---------------------------------------------------------------------------
const D7 = 800;
const D8 = 950;
const P = D8 + 150; // day8-151
const EARLY = D7 + 49; // day7-50
const hx = (l: number) => 90 + (l - D7) * 2.83 + (l >= D8 ? 20 : 0);
const HPX = hx(P);
// band B's copy of the history, wider
const bx = (l: number) => 300 + (l - D7) * 2.75 + (l >= D8 ? 20 : 0);
// five retrieved candidates: day7-50 is the one that verifies; the other four are only counted
const CANDS = [EARLY, 905, 962, 1022, 1076];

// data (plan): stage B 5 → 1; profile claims 1,544 → 752; tiers of 1,533; judge 7 and 395 of 1,533
const TIERS = [
  { name: 'basic', n: 1073 },
  { name: 'intermediate', n: 223 },
  { name: 'hard', n: 181 },
  { name: 'edge', n: 56 },
];

// ---------------------------------------------------------------------------
// The ledger
// ---------------------------------------------------------------------------
const L = { x: 120, w: 1040, y0: 108 };
const FOLD = 58;
const OPEN = [168, 236, 272, 170, 176];
const TITLES = ['claim', 'retrieve · verify', 'tier', 'reply', 'final check'];
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const SUMX = 440; // where a folded band's one-line summary starts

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

  const open = [0, 1, 2, 3, 4].map((b) => ch(`open${b}`));
  const fold = [0, 1, 2, 3, 4].map((b) => ch(`fold${b}`));

  // line 0
  const strip = ch('strip');
  go(strip, 1, voice.on(0, 'begins') - 0.1, 1.1, ease.move);
  go(open[0], 1, voice.on(0, 'begins') + 0.3, 0.9, ease.move);
  const claim = ch('claim');
  go(claim, 1, voice.on(0, 'claim'), 0.6, ease.pop);
  const unchecked = ch('unchecked');
  go(unchecked, 1, voice.on(0, 'may prove'), 0.5, ease.pop);

  // line 1
  const refers = ch('refers');
  go(refers, 1, voice.on(1, 'identifies'), 1.0, ease.linear);
  const stores = ch('stores');
  go(stores, 1, voice.on(1, 'where'), 0.6);
  const lands = ch('lands');
  go(lands, 1, voice.on(1, 'would live') - 0.2, 0.7, ease.move);

  // line 2
  go(fold[0], 1, voice.at(2) - 0.5, 0.8, ease.move);
  go(open[1], 1, voice.at(2) - 0.4, 0.9, ease.move);
  const scan = ch('scan');
  go(scan, 1, voice.on(2, 'retrieval'), 2.0, ease.linear);
  const slots = ch('slots');
  go(slots, 1, voice.on(2, 'verification'), 1.0, ease.linear);

  // line 3
  const five = ch('five');
  go(five, 1, voice.on(3, 'five'), 0.5);
  const shrink = ch('shrink');
  go(shrink, 1, voice.on(3, 'shrink'), 0.9, ease.move);
  const one = ch('one');
  go(one, 1, voice.on(3, 'one'), 0.6, ease.pop);

  // line 4
  const profBar = ch('profBar');
  go(profBar, 1, voice.on(4, 'Profile'), 0.8, ease.move);
  const profCut = ch('profCut');
  go(profCut, 1, voice.on(4, 'demand'), 1.3, ease.move);

  // line 5
  go(fold[1], 1, voice.at(5) - 0.6, 0.8, ease.move);
  go(open[2], 1, voice.at(5) - 0.5, 0.9, ease.move);
  const sockets = ch('sockets');
  go(sockets, 1, voice.on(5, 'fixed'), 1.0, ease.move);
  const tier = ch('tier');
  go(tier, 1, voice.on(5, 'tier'), 0.5, ease.pop);
  const survive = ch('survive');
  go(survive, 1, voice.on(5, 'context'), 1.0, ease.linear);

  // line 6
  const copy = ch('copy');
  go(copy, 1, voice.on(6, 'If'), 0.7, ease.move);
  const strike = ch('strike');
  go(strike, 1, voice.on(6, 'removes'), 1.2, ease.move);
  const demote = ch('demote');
  go(demote, 1, voice.on(6, 'reduce'), 0.8, ease.move);
  const threadOnly = ch('threadOnly');
  go(threadOnly, 1, voice.on(6, 'thread-only'), 0.5, ease.pop);

  // line 7
  go(fold[2], 1, voice.at(7) - 0.6, 0.8, ease.move);
  go(open[3], 1, voice.at(7) - 0.5, 0.9, ease.move);
  const reply = ch('reply');
  go(reply, 1, voice.on(7, 'reference'), 1.2, ease.linear);
  const feed = ch('feed');
  go(feed, 1, voice.on(7, 'recorded'), 0.9, ease.draw);
  const ground = ch('ground');
  go(ground, 1, voice.on(7, 'grounding'), 1.0, ease.draw);

  // line 8
  go(fold[3], 1, voice.at(8) - 0.6, 0.8, ease.move);
  go(open[4], 1, voice.at(8) - 0.5, 0.9, ease.move);
  const hover = ch('hover');
  go(hover, 1, voice.on(8, 'final'), 0.6);
  const pass = ch('pass');
  go(pass, 1, voice.on(8, 'category'), 0.5, ease.pop);
  const fail = ch('fail');
  go(fail, 1, voice.on(8, 'sending'), 0.6);
  const repair = ch('repair');
  go(repair, 1, voice.on(8, 'repair'), 0.7, ease.draw);
  const withdraw = ch('withdraw');
  go(withdraw, 1, voice.on(8, 'withdrawal'), 0.6, ease.move);

  // line 9
  go(fold[4], 1, voice.at(9), 0.8, ease.move);
  const lift = ch('lift');
  go(lift, 1, voice.at(9), 0.9, ease.move);
  const judge = ch('judge');
  go(judge, 1, voice.on(9, 'second'), 2.0, ease.linear);
  const seven = ch('seven');
  go(seven, 1, voice.on(9, 'seven'), 0.8, ease.move);
  const of1533 = ch('of1533');
  go(of1533, 1, voice.on(9, '1,533'), 0.6);
  const reasons = ch('reasons');
  go(reasons, 1, voice.on(9, '395'), 1.1, ease.move);
  const quarter = ch('quarter');
  go(quarter, 1, voice.on(9, 'one in four'), 0.6, ease.pop);

  return {
    tl,
    open,
    fold,
    c: {
      drift, strip, claim, unchecked, refers, stores, lands, scan, slots, five, shrink, one, profBar, profCut,
      sockets, tier, survive, copy, strike, demote, threadOnly, reply, feed, ground, hover, pass, fail, repair,
      withdraw, lift, judge, seven, of1533, reasons, quarter,
    },
  };
}
const scene = buildScene();
type Key = keyof typeof scene.c;

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Chip({ x, y, text, color, u = 1, w, filled = true }: { x: number; y: number; text: string; color: string; u?: number; w?: number; filled?: boolean }) {
  if (u <= 0.01) return null;
  const ww = w ?? text.length * 15 + 26;
  return (
    <g opacity={Math.min(1, u)}>
      <rect x={x} y={y - 19} width={ww} height={38} rx={10} fill={filled ? color : 'none'} fillOpacity={filled ? 0.2 : 0} stroke={color} strokeWidth={2} />
      <text x={x + ww / 2} y={y + 8} fontSize={24} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={color === SLATE ? INK : color}>
        {text}
      </text>
    </g>
  );
}

function Socket({ x, y, w, label, children, dashed = false, glow = 0 }: { x: number; y: number; w: number; label: string; children?: ReactNode; dashed?: boolean; glow?: number }) {
  return (
    <g>
      <rect x={x} y={y - 30} width={w} height={60} rx={12} fill={HALO} fillOpacity={0.6} stroke={glow > 0 ? SLATE_LIT : SLATE} strokeWidth={2 + glow} strokeDasharray={dashed ? '8 6' : undefined} />
      <text x={x + w / 2} y={y - 40} fontSize={22} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={DIM}>
        {label}
      </text>
      {children}
    </g>
  );
}

function TierStamp({ x, y, word, sub, u, color = AMBER_LIT, dashed = false }: { x: number; y: number; word: string; sub?: string; u: number; color?: string; dashed?: boolean }) {
  if (u <= 0.01) return null;
  const k = lerp(1.5, 1, smooth(u));
  return (
    <g opacity={clamp(u * 2)} transform={`translate(${x} ${y}) scale(${k}) rotate(-6)`}>
      <rect x={-78} y={-30} width={156} height={60} rx={10} fill="none" stroke={color} strokeWidth={3.5} strokeDasharray={dashed ? '8 6' : undefined} />
      <text y={12} fontSize={34} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={color}>
        {word}
      </text>
      {sub && (
        <text y={58} fontSize={22} fontWeight={600} fontFamily={MONO} textAnchor="middle" fill={INK}>
          {sub}
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const v = (k: Key) => s.get(scene.c[k]);
  const op = scene.open.map((c) => s.get(c));
  const fo = scene.fold.map((c) => s.get(c));
  const drift = v('drift');
  const lift = smooth(v('lift'));

  // header: the tape, big at first, then a strip
  const st = smooth(v('strip'));
  const hy = lerp(330, lerp(70, 34, lift), st);
  const hamp = lerp(30, 13, st);
  const headerOp = 1 - smooth(span(v('lift'), 0, 0.6));

  // band layout
  const y0 = lerp(L.y0, 60, lift);
  const foldH = lerp(FOLD, 52, lift);
  const H = op.map((o, b) => o * lerp(OPEN[b], foldH, smooth(fo[b])));
  const Y: number[] = [];
  let acc = y0;
  for (let b = 0; b < 5; b++) {
    Y.push(acc);
    acc += H[b];
  }
  const ledgerH = acc - y0;
  const showLedger = op[0] > 0.01;
  const content = (b: number) => clamp(op[b] * 2 - 1) * (1 - smooth(span(fo[b], 0, 0.5)));
  const summary = (b: number) => smooth(span(fo[b], 0.4, 1));
  const midY = (b: number) => Y[b] + Math.min(H[b], FOLD) / 2 + 8; // baseline for the band's title row

  // values
  const scan = v('scan');
  const scanX = lerp(bx(P) - 10, bx(D7) - 20, scan);
  const shrink = v('shrink');
  const one = v('one');

  // band B rows
  const bTape = (b: number) => Y[b] + 104;
  const bSlot = (b: number) => Y[b] + 146;
  const bProf = (b: number) => Y[b] + 202;

  // summary chip positions, used by later bands
  const sumA = { x: SUMX, y: midY(0) - 8 };
  const sumB = { x: SUMX, y: midY(1) - 8 };
  const sumC = { x: SUMX, y: midY(2) - 8 };
  const groundX = sumB.x + 130 + 70;

  return (
    <g>
      <CastDefs id={ID} />
      <Room id={ID} />

      {/* ===== header: the tape and the probe ===== */}
      {headerOp > 0.01 && (
        <g opacity={headerOp}>
          <Tape
            x={hx}
            y={hy}
            amp={hamp}
            m0={D7}
            m1={P + 12}
            scale={2.83}
            runs={[
              { a: D7, b: P - 1, color: SLATE },
              { a: P + 1, b: P + 12, color: SLATE_DIM },
            ]}
            gap={2.4}
          />
          <Probe id={ID} x={HPX} y={hy} amp={hamp} />
          <Txt x={HPX + 44} y={hy + 9} size={lerp(30, 26, st)} anchor="start" color={AMBER_LIT} mono weight={700}>
            U10 · day8-151
          </Txt>
          <Txt x={90} y={hy + 70} size={24} anchor="start" color={DIM} opacity={1 - st}>
            day 7
          </Txt>
          <Txt x={hx(D8)} y={hy + 70} size={24} anchor="start" color={DIM} opacity={1 - st}>
            day 8
          </Txt>
          {showLedger && <line x1={HPX} y1={hy + hamp * 1.4} x2={HPX} y2={y0} stroke={AMBER} strokeWidth={2} opacity={op[0]} />}
        </g>
      )}

      {/* ===== the ledger card ===== */}
      {showLedger && (
        <g>
          <rect x={L.x} y={y0} width={L.w} height={Math.max(0, ledgerH)} rx={16} fill={CARD} fillOpacity={0.92} />
          <rect x={L.x} y={y0} width={L.w} height={Math.max(0, ledgerH)} rx={16} fill={`url(#${ID}-card)`} />
          <rect x={L.x} y={y0} width={L.w} height={Math.max(0, ledgerH)} rx={16} fill="none" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} />
          {/* spine */}
          {[0, 1, 2, 3, 4].map((b) => {
            if (op[b] <= 0.01) return null;
            const active = op[b] > 0.5 && fo[b] < 0.5;
            const cy = Y[b] + Math.min(H[b], FOLD) / 2;
            return (
              <g key={b} opacity={clamp(op[b] * 2)}>
                {b > 0 && <line x1={L.x} x2={L.x + L.w} y1={Y[b]} y2={Y[b]} stroke={SLATE_DIM} strokeWidth={1.5} />}
                {active && <rect x={L.x + 2} y={Y[b] + 2} width={L.w - 4} height={Math.max(0, H[b] - 4)} rx={14} fill={SLATE_LIT} opacity={0.035 + 0.015 * Math.sin(drift * 50)} />}
                <circle cx={L.x + 36} cy={cy} r={17} fill={active ? AMBER : 'none'} stroke={AMBER} strokeWidth={2} />
                <text x={L.x + 36} y={cy + 8} fontSize={22} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={active ? HALO : AMBER_LIT}>
                  {LETTERS[b]}
                </text>
                <Txt x={L.x + 68} y={cy + 9} size={24} anchor="start" color={active ? INK : DIM} weight={600} opacity={1 - smooth(span(fo[b], 0.3, 1))}>
                  {TITLES[b]}
                </Txt>
              </g>
            );
          })}

          {/* ---------- A: the claim ---------- */}
          {content(0) > 0.01 && (
            <g opacity={content(0)}>
              {(() => {
                const y = Y[0] + 108;
                const c = v('claim');
                const r = v('refers');
                const text = '“I really dislike cosmetics”';
                const shown = text.slice(0, Math.round(r * text.length));
                return (
                  <g>
                    <g opacity={clamp(c * 2)} transform={`translate(0 ${(1 - smooth(c)) * 16})`}>
                      <rect x={200} y={y - 32} width={lerp(110, 440, smooth(span(r, 0, 0.3)))} height={64} rx={14} fill={AMBER} fillOpacity={0.12} stroke={AMBER_LIT} strokeWidth={2.5} />
                      <Txt x={255} y={y + 16} size={46} weight={800} color={AMBER_LIT} opacity={1 - smooth(span(r, 0, 0.2))}>
                        ?
                      </Txt>
                      {r > 0.05 && (
                        <Txt x={222} y={y + 10} size={28} anchor="start" italic weight={500}>
                          {shown}
                        </Txt>
                      )}
                    </g>
                    <Txt x={200} y={y - 46} size={22} anchor="start" color={DIM} opacity={c * (1 - smooth(clamp(r * 5)))}>
                      a label starts as a claim
                    </Txt>
                    <Txt x={200} y={y - 46} size={22} anchor="start" color={DIM} opacity={smooth(span(r, 0.2, 0.5))}>
                      refers to
                    </Txt>
                    {/* unchecked stamp */}
                    {v('unchecked') > 0.01 && (
                      <g opacity={clamp(v('unchecked') * 2)} transform={`translate(${lerp(400, 600, smooth(span(r, 0, 0.3)))} ${lerp(y, y - 46, smooth(span(r, 0, 0.3)))}) rotate(-8) scale(${lerp(1.4, 1, smooth(v('unchecked')))})`}>
                        <rect x={-70} y={-18} width={140} height={36} rx={6} fill={HALO} stroke={SLATE_LIT} strokeWidth={2.5} />
                        <text y={8} fontSize={22} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={SLATE_LIT}>
                          unchecked
                        </text>
                      </g>
                    )}
                    {/* where it would live */}
                    {v('stores') > 0.01 && (
                      <g>
                        <Txt x={720} y={y - 46} size={22} anchor="start" color={DIM} opacity={v('stores')}>
                          where it would live
                        </Txt>
                        {['profile', 'episode', 'companion'].map((w, i) => {
                          const k = smooth(stag(v('stores'), i, 3, 2));
                          const x = 720 + i * 140;
                          const hit = i === 1 ? smooth(span(v('lands'), 0.6, 1)) : 0;
                          return <Chip key={w} x={x} y={y} text={w} color={hit > 0.5 ? VIOLET : SLATE} u={k} w={128} filled={hit > 0.5} />;
                        })}
                        {v('lands') > 0.01 && (
                          <path d={arc(560, y + 32, 900, y + 20, 46)} stroke={VIOLET} strokeWidth={2.5} fill="none" {...drawDash(v('lands'), 340)} />
                        )}
                      </g>
                    )}
                  </g>
                );
              })()}
            </g>
          )}
          {summary(0) > 0.01 && (
            <g opacity={summary(0)}>
              <Txt x={sumA.x} y={sumA.y + 8} size={24} anchor="start" italic weight={500} opacity={1 - smooth(fo[1])}>
                “I really dislike cosmetics”
              </Txt>
              <Chip x={sumA.x + 360} y={sumA.y} text="episode" color={VIOLET} w={128} />
              {one < 0.5 ? (
                <g transform={`translate(${sumA.x + 590} ${sumA.y}) rotate(-6)`}>
                  <rect x={-66} y={-17} width={132} height={34} rx={6} fill={HALO} stroke={SLATE_LIT} strokeWidth={2} />
                  <text y={8} fontSize={21} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={SLATE_LIT}>
                    unchecked
                  </text>
                </g>
              ) : (
                <g>
                  <Mark x={sumA.x + 548} y={sumA.y} r={16} kind="check" u={smooth(span(one, 0.5, 1))} />

                </g>
              )}
            </g>
          )}

          {/* ---------- B: retrieve and verify ---------- */}
          {content(1) > 0.01 && (
            <g opacity={content(1)}>
              <Tape
                x={bx}
                y={bTape(1)}
                amp={18}
                m0={D7}
                m1={P - 1}
                scale={2.75}
                runs={[{ a: D7, b: P - 1, color: SLATE, opacity: 0.85 }]}
                gap={2.4}
              />
              <Probe id={ID} x={bx(P)} y={bTape(1)} amp={18} />
              {/* the scanner */}
              {scan > 0 && scan < 1 && (
                <g>
                  <rect x={scanX - 3} y={bTape(1) - 34} width={6} height={68} rx={3} fill={SLATE_LIT} />
                  <Glow id={ID} name="slate" x={scanX} y={bTape(1)} r={60} opacity={0.7} />
                </g>
              )}
              {scan > 0 && (
                <path d={`M${bx(P) - 30} ${bTape(1) - 44} H${Math.min(bx(P) - 30, scanX)}`} stroke={SLATE_LIT} strokeWidth={2} opacity={0.6} markerEnd="" />
              )}
              <Txt x={bx(P) - 30} y={bTape(1) - 54} size={22} anchor="end" color={DIM} opacity={clamp(scan * 4) * (1 - v('five'))}>
                searching earlier turns
              </Txt>
              {/* candidates: teeth on the comb */}
              {CANDS.map((l, i) => {
                const x = bx(l);
                const found = scan > 0 && scanX <= x ? smooth(clamp((x - scanX) / 30)) : 0;
                if (found <= 0.01) return null;
                const real = i === 0;
                const drop = real ? 0 : smooth(stag(shrink, i - 1, 4, 2));
                const slotU = smooth(stag(v('slots'), i, 5, 2));
                const col = real ? (one > 0.3 ? VIOLET : SLATE_LIT) : drop > 0.3 ? SLATE_DIM : SLATE_LIT;
                return (
                  <g key={i} transform={`translate(0 ${drop * 26})`} opacity={1 - drop * 0.75}>
                    <line x1={x} x2={x} y1={bTape(1) - 30} y2={bTape(1) + 22} stroke={col} strokeWidth={4} strokeLinecap="round" />
                    <circle cx={x} cy={bTape(1) - 34} r={8} fill={col} />
                    {real && one > 0.01 && <Glow id={ID} name="violet" x={x} y={bTape(1)} r={50} opacity={one} />}
                    {slotU > 0.01 && (
                      <g opacity={slotU}>
                        {real && one > 0.5 ? (
                          <Mark x={x} y={bSlot(1)} r={16} kind="check" u={smooth(span(one, 0.5, 1))} />
                        ) : !real && drop > 0.2 ? (
                          <Mark x={x} y={bSlot(1)} r={16} kind="cross" u={1} />
                        ) : (
                          <g>
                            <circle cx={x} cy={bSlot(1)} r={16} fill={HALO} stroke={SLATE_LIT} strokeWidth={2} />
                            <text x={x} y={bSlot(1) + 8} fontSize={22} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={SLATE_LIT}>
                              ?
                            </text>
                          </g>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}
              <Txt x={bx(CANDS[0]) + 26} y={bSlot(1) + 9} size={26} anchor="start" mono weight={700} color={VIOLET} opacity={one}>
                day7-50
              </Txt>
              <Txt x={1130} y={bSlot(1) + 48} size={24} anchor="end" color={SLATE_LIT} opacity={smooth(span(v('slots'), 0.3, 1)) * (1 - v('profBar'))}>
                does it support the claim?
              </Txt>
              {/* the count */}
              <Txt x={1130} y={Y[1] + 44} size={44} anchor="end" weight={800} opacity={v('five')}>
                {one > 0.3 ? '5 → 1' : '5'}
              </Txt>
              <Txt x={1130 - 130} y={Y[1] + 40} size={22} anchor="end" color={DIM} opacity={v('five')}>
                {one > 0.3 ? 'retrieved → verified' : 'retrieved'}
              </Txt>
              {/* profile claims face the same demand */}
              {v('profBar') > 0.01 && (
                <g opacity={v('profBar')}>
                  <Txt x={200} y={bProf(1) + 8} size={24} anchor="start">
                    profile claims
                  </Txt>
                  {(() => {
                    const x0 = 380;
                    const full = 560;
                    const kept = (752 / 1544) * full;
                    const cut = smooth(v('profCut'));
                    const w = lerp(full, kept, cut) * smooth(v('profBar'));
                    const n = Math.round(lerp(1544, 752, cut));
                    return (
                      <g>
                        <rect x={x0} y={bProf(1) - 12} width={full} height={24} rx={6} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} opacity={cut} />
                        <rect x={x0} y={bProf(1) - 12} width={w} height={24} rx={6} fill={SLATE_LIT} opacity={0.85} />
                        <Txt x={x0 + full + 20} y={bProf(1) + 10} size={30} anchor="start" weight={800}>
                          {fmt(n)}
                        </Txt>
                        <Txt x={x0 + full + 110} y={bProf(1) + 9} size={22} anchor="start" color={DIM} opacity={cut}>
                          {'of 1,544 kept'}
                        </Txt>
                      </g>
                    );
                  })()}
                </g>
              )}
            </g>
          )}
          {summary(1) > 0.01 && (
            <g opacity={summary(1)}>
              <Txt x={sumB.x} y={sumB.y + 9} size={26} anchor="start" weight={800} opacity={1 - smooth(v('quarter'))}>
                5 → 1
              </Txt>
              <Chip x={sumB.x + 100} y={sumB.y} text="day7-50" color={VIOLET} w={130} />
            </g>
          )}

          {/* ---------- C: the tier ---------- */}
          {content(2) > 0.01 && (
            <g opacity={content(2)}>
              {(() => {
                const y = Y[2] + 112;
                const sk = smooth(v('sockets'));
                const glow = bump(v('survive'));
                const cy = Y[2] + 200;
                const cp = smooth(v('copy'));
                const strike = smooth(v('strike'));
                const dem = smooth(v('demote'));
                return (
                  <g>
                    <g opacity={sk}>
                      <Socket x={200} y={y} w={180} label="thread" glow={glow}>
                        <Chip x={216} y={y} text="day8-150" color={BLUE} w={148} u={smooth(span(v('sockets'), 0.3, 0.8))} />
                      </Socket>
                      <Socket x={400} y={y} w={180} label="profile" glow={glow}>
                        <rect x={416} y={y - 16} width={148} height={32} rx={8} fill="none" stroke={SLATE} strokeWidth={1.5} strokeDasharray="5 5" />
                      </Socket>
                      <Socket x={600} y={y} w={180} label="episode" glow={glow}>
                        <Chip x={616} y={y} text="day7-50" color={VIOLET} w={148} u={smooth(span(v('sockets'), 0.5, 1))} />
                      </Socket>
                    </g>
                    <path d={`M800 ${y} H850 M838 ${y - 10} L852 ${y} L838 ${y + 10}`} stroke={INK} strokeWidth={2.5} fill="none" opacity={v('tier')} />
                    <TierStamp x={960} y={y - 6} word="hard" sub={cp > 0.5 ? undefined : 'event_recall'} u={v('tier')} />
                    {/* the four tiers of 1,533 */}
                    <g opacity={smooth(v('tier')) * (1 - smooth(clamp(cp * 3)))}>
                      <Txt x={200} y={cy + 8} size={22} anchor="start" color={DIM}>
                        {TIERS.map((t, i) => (
                          <tspan key={t.name} fill={t.name === 'hard' ? AMBER_LIT : undefined} fontWeight={t.name === 'hard' ? 800 : 600}>
                            {`${i ? '  ·  ' : ''}${t.name} ${fmt(t.n)}`}
                          </tspan>
                        ))}
                        <tspan>{'   of 1,533 rows'}</tspan>
                      </Txt>
                    </g>
                    {/* an illustration of the rule: the episode reference removed */}
                    {cp > 0.01 && (
                      <g opacity={cp}>
                        <rect x={190} y={cy - 26} width={600} height={52} rx={12} fill="none" stroke={SLATE_LIT} strokeWidth={2} strokeDasharray="8 6" />
                        <Chip x={206} y={cy} text="day8-150" color={BLUE} w={148} />
                        <rect x={416} y={cy - 16} width={148} height={32} rx={8} fill="none" stroke={SLATE} strokeWidth={1.5} strokeDasharray="5 5" />
                        <g transform={`translate(0 ${strike * 30})`} opacity={1 - smooth(span(v('strike'), 0.5, 1))}>
                          <Chip x={616} y={cy} text="day7-50" color={VIOLET} w={148} />
                        </g>
                        <Mark x={690} y={cy} r={16} kind="cross" u={smooth(span(v('strike'), 0, 0.4)) * (1 - smooth(span(v('strike'), 0.6, 1)))} />
                        <rect x={616} y={cy - 16} width={148} height={32} rx={8} fill="none" stroke={SLATE} strokeWidth={1.5} strokeDasharray="5 5" opacity={smooth(span(v('strike'), 0.6, 1))} />
                        <TierStamp x={960} y={cy} word={dem > 0.5 ? 'basic' : 'hard'} u={1} color={dem > 0.5 ? BLUE : AMBER_LIT} dashed />
                        <Tag x={960} y={cy + 52} color={BLUE} size={22} opacity={v('threadOnly')}>
                          thread only
                        </Tag>
                        <Tag x={200} y={cy + 44} anchor="start" color={DIM} size={20} dashed>
                          an illustration of the rule
                        </Tag>
                      </g>
                    )}
                  </g>
                );
              })()}
            </g>
          )}
          {summary(2) > 0.01 && (
            <g opacity={summary(2)}>
              <Chip x={sumC.x} y={sumC.y} text="day8-150" color={BLUE} w={148} />
              <rect x={sumC.x + 160} y={sumC.y - 16} width={60} height={32} rx={8} fill="none" stroke={SLATE} strokeWidth={1.5} strokeDasharray="5 5" />
              <Chip x={sumC.x + 232} y={sumC.y} text="day7-50" color={VIOLET} w={130} />
              <Txt x={sumC.x + 400} y={sumC.y + 9} size={26} anchor="start" weight={800} color={AMBER_LIT}>
                hard
              </Txt>
            </g>
          )}

          {/* ---------- D: the reference reply ---------- */}
          {content(3) > 0.01 && (
            <g opacity={content(3)}>
              {(() => {
                const y = Y[3] + 112;
                const text = '“I remember you mentioning yesterday…”';
                const shown = text.slice(0, Math.round(v('reply') * text.length));
                return (
                  <g>
                    <rect x={200} y={y - 32} width={590} height={64} rx={14} fill={SLATE_LIT} fillOpacity={0.06} stroke={SLATE_LIT} strokeWidth={2} opacity={clamp(v('reply') * 4)} />
                    <Txt x={222} y={y + 10} size={28} anchor="start" italic weight={500}>
                      {shown}
                    </Txt>
                    {v('feed') > 0.01 && (
                      <g>
                        <path d={arc(sumC.x + 74, sumC.y + 20, 300, y - 32, 30)} stroke={BLUE} strokeWidth={3} fill="none" {...drawDash(v('feed'), 400)} />
                        <path d={arc(sumC.x + 297, sumC.y + 20, 560, y - 32, -30)} stroke={VIOLET} strokeWidth={3} fill="none" {...drawDash(v('feed'), 400)} />
                        <Txt x={820} y={y + 8} size={22} anchor="start" color={DIM} opacity={smooth(span(v('feed'), 0.5, 1)) * (1 - v('ground'))}>
                          from the thread and the cited turn
                        </Txt>
                      </g>
                    )}
                    {v('ground') > 0.01 && (
                      <g>
                        <path d={`M790 ${y} C 1060 ${y}, 1100 ${sumB.y}, ${sumB.x + 232} ${sumB.y}`} stroke={VIOLET} strokeWidth={3} fill="none" {...drawDash(v('ground'), 900)} />
                        <Glow id={ID} name="violet" x={sumB.x + 165} y={sumB.y} r={60} opacity={smooth(span(v('ground'), 0.7, 1))} />
                        <Txt x={1000} y={y + 46} size={26} color={VIOLET} opacity={smooth(span(v('ground'), 0.4, 1))}>
                          grounding: day7-50
                        </Txt>
                      </g>
                    )}
                  </g>
                );
              })()}
            </g>
          )}
          {summary(3) > 0.01 && (
            <g opacity={summary(3)}>
              <rect x={SUMX} y={midY(3) - 26} width={150} height={36} rx={9} fill="none" stroke={SLATE_LIT} strokeWidth={1.8} />
              <path d={`M${SUMX + 14} ${midY(3) - 8}h50M${SUMX + 72} ${midY(3) - 8}h62`} stroke={SLATE} strokeWidth={6} strokeLinecap="round" />
              <path d={`M${SUMX + 160} ${midY(3) - 8}h60`} stroke={VIOLET} strokeWidth={2.5} />
              <Chip x={SUMX + 230} y={midY(3) - 8} text="day7-50" color={VIOLET} w={130} />
            </g>
          )}

          {/* ---------- E: the final check ---------- */}
          {content(4) > 0.01 && (
            <g opacity={content(4)}>
              {(() => {
                const y = Y[4] + 114;
                const hv = v('hover');
                const ps = v('pass');
                const sy = y - (1 - smooth(ps)) * 26 - bump(hv) * 0;
                return (
                  <g>
                    {/* the checker */}
                    <g opacity={hv}>
                      <circle cx={260} cy={sy} r={34} fill={HALO} stroke={ps > 0.5 ? GREEN : SLATE_LIT} strokeWidth={3} strokeDasharray={ps > 0.5 ? undefined : '6 5'} />
                      {ps > 0.5 ? (
                        <Mark x={260} y={sy} r={26} kind="check" u={smooth(span(ps, 0.5, 1))} />
                      ) : (
                        <text x={260} y={sy + 9} fontSize={26} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={SLATE_LIT}>
                          ?
                        </text>
                      )}
                      <Txt x={260} y={y - 48} size={22} color={DIM} opacity={1 - smooth(v('fail'))}>
                        reply + category
                      </Txt>
                    </g>
                    {ps > 0.01 && (
                      <g opacity={ps}>
                        <path d={`M306 ${y} H430 M416 ${y - 12} L432 ${y} L416 ${y + 12}`} stroke={GREEN} strokeWidth={3} fill="none" />
                        <Txt x={446} y={y + 9} size={28} anchor="start" color={GREEN} weight={700}>
                          pass → released
                        </Txt>

                      </g>
                    )}
                    {/* what happens to a row that fails */}
                    {v('fail') > 0.01 && (
                      <g opacity={v('fail')}>
                        <rect x={720} y={y - 22} width={90} height={44} rx={10} fill={RED} fillOpacity={0.15} stroke={RED} strokeWidth={2.5} />
                        <Txt x={765} y={y + 9} size={24} color={RED} weight={800}>
                          fail
                        </Txt>
                        {v('repair') > 0.01 && (
                          <g>
                            <path d={`M810 ${y - 8} C 900 ${y - 8}, 910 ${Y[1] + 30}, ${L.x + L.w - 20} ${Y[1] + 30}`} stroke={AMBER_LIT} strokeWidth={2.5} fill="none" {...drawDash(v('repair'), 700)} />
                            <Txt x={920} y={y - 22} size={24} anchor="start" color={AMBER_LIT} opacity={smooth(span(v('repair'), 0.4, 1))}>
                              repair
                            </Txt>
                          </g>
                        )}
                        {v('withdraw') > 0.01 && (
                          <g>
                            <path d={`M810 ${y + 10} C 860 ${y + 10}, 880 ${y + 30}, 900 ${y + 40}`} stroke={RED} strokeWidth={2.5} fill="none" />
                            <Mark x={930} y={y + 44 + smooth(v('withdraw')) * 6} r={16} kind="cross" u={v('withdraw')} />
                            <Txt x={958} y={y + 52} size={24} anchor="start" color={RED} opacity={v('withdraw')}>
                              withdraw
                            </Txt>
                          </g>
                        )}
                      </g>
                    )}
                  </g>
                );
              })()}
            </g>
          )}
          {summary(4) > 0.01 && (
            <g opacity={summary(4)}>
              <Mark x={SUMX + 16} y={midY(4) - 8} r={16} kind="check" />

            </g>
          )}

          {lift > 0.5 && <Glow id={ID} name="amber" x={L.x + ((drift * 9) % 1) * L.w} y={y0} r={40} opacity={0.8} />}
          {/* ---------- the second model ---------- */}
          {v('judge') > 0.01 && (() => {
            const j = v('judge');
            const jy = lerp(y0, y0 + ledgerH, smooth(span(j, 0, 0.8)));
            const fade = 1 - smooth(span(j, 0.8, 1));
            return (
              <g>
                <g opacity={fade}>
                  <rect x={L.x} y={jy - 3} width={L.w} height={6} rx={3} fill={SLATE_LIT} opacity={0.9} />
                  <Glow id={ID} name="slate" x={L.x + L.w - 40} y={jy} r={60} opacity={0.6} />
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {/* ===== line 9: the judge's two counts, on one 1,533 scale ===== */}
      {v('judge') > 0.01 && (() => {
        const top = y0 + ledgerH + 50;
        const r1 = top + 64;
        const r2 = top + 136;
        const X0 = 400;
        const W = 700;
        const sc = W / 1533;
        const sev = smooth(v('seven'));
        const rea = smooth(v('reasons'));
        return (
          <g>
            <Txt x={L.x} y={top} size={28} anchor="start" opacity={smooth(span(v('judge'), 0, 0.3))}>
              a second model re-checked every label
            </Txt>
            {v('seven') > 0.01 && (
              <g opacity={clamp(v('seven') * 3)}>
                <Txt x={X0 - 20} y={r1 + 9} size={26} anchor="end">
                  replies disputed
                </Txt>
                <rect x={X0} y={r1 - 14} width={W} height={28} rx={6} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} opacity={v('of1533')} />
                <rect x={X0} y={r1 - 14} width={Math.max(3, 7 * sc * sev)} height={28} rx={1.5} fill={RED} />
                <Txt x={X0 + 18} y={r1 + 10} size={30} anchor="start" weight={800} color={RED}>
                  7
                </Txt>
                <Txt x={X0 + 48} y={r1 + 9} size={24} anchor="start" color={INK} opacity={v('of1533')}>
                  {'of 1,533'}
                </Txt>
              </g>
            )}
            {v('reasons') > 0.01 && (
              <g opacity={clamp(v('reasons') * 3)}>
                <Glow id={ID} name="red" x={X0 + ((drift * 18) % 1) * 395 * sc} y={r2} r={34} opacity={0.9 * rea} />
                <Txt x={X0 - 20} y={r2 + 9} size={26} anchor="end">
                  reasons that fail
                </Txt>
                <rect x={X0} y={r2 - 14} width={W} height={28} rx={6} fill="none" stroke={SLATE_DIM} strokeWidth={1.5} />
                <rect x={X0} y={r2 - 14} width={395 * sc * rea} height={28} rx={6} fill={RED} opacity={0.9} />
                <Txt x={X0 + 395 * sc * rea + 14} y={r2 + 10} size={30} anchor="start" weight={800} color={RED}>
                  395
                </Txt>

                {[1, 2, 3].map((q) => (
                  <line key={q} x1={X0 + (W * q) / 4} x2={X0 + (W * q) / 4} y1={r2 - 20} y2={r2 + 20} stroke={SLATE} strokeWidth={1.5} opacity={v('quarter')} />
                ))}
                <Txt x={X0 + W} y={r2 + 20} size={56} anchor="end" weight={800} color={RED} opacity={v('quarter')}>
                  25.8%
                </Txt>

              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
