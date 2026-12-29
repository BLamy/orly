// When Memory Matters, chapter 1: one tape of messages splits into the ten real relationships, U10 becomes the
// stage, and on it one probe (day8-151) is copied, given its history and evidence, and every test is tied back.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  Card,
  CastDefs,
  DIM,
  GREEN,
  Glow,
  INK,
  Lock,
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
  VIOLET,
  arc,
  arcAt,
  bump,
  clamp,
  drawDash,
  fmt,
  hash,
  lerp,
  mixHex,
  smooth,
  span,
  stag,
  tickH,
} from './cast';
import type { TapeRun } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'when-memory-matters-1';

// ---------------------------------------------------------------------------
// Data (plan, line 1-2): messages per relationship, U01..U10, and their spans in days.
// ---------------------------------------------------------------------------
const MSGS = [115, 173, 173, 195, 420, 1349, 2005, 2918, 7243, 12627];
const SPAN = [36, 101, 46, 71, 46, 120, 42, 68, 111, 115]; // calendar days, first message to last (Table 2)
const CUM = MSGS.reduce<number[]>((a, m) => [...a, a[a.length - 1] + m], [0]); // ends at 27,218
const TOTAL = CUM[10];
const U10 = CUM[9]; // first message of U10 in the one long tape

// line 0: the whole ribbon, all 27,218 messages end to end
const RIB = { x0: 70, w: 1140, y: 330, amp: 34 };
const S0 = RIB.w / TOTAL;
const ribX = (m: number) => RIB.x0 + m * S0;
const STORED_M = 3100;
const NEEDED_M = 25200;

// line 1-2: the ten stacked to one scale of messages
const ROWS = { x0: 150, w: 1000, y0: 138, pitch: 40, amp: 13 };
const S1 = ROWS.w / MSGS[9]; // line 2: row length = messages
const DAY_W = 780 / 120; // line 1: row length = days
const dayW = (i: number) => SPAN[i] * DAY_W;
const rowY = (i: number) => ROWS.y0 + i * ROWS.pitch;

// line 3 on: U10 alone, the whole stage wide
const TAPE_Y = 400;
const AMP = 28;
const FULL = { x0: 80, w: 1120 };
const SF = FULL.w / MSGS[9];
// the stretch around the probe, message by message (local indexes within U10). Day lengths are drawn, not counted.
const D7 = 800;
const D8 = 950;
const P = D8 + 150; // day8-151
const ZS = 2.9;
const ZX0 = 90;
const DAY_GAP = 26;
const zoomX = (l: number) => ZX0 + (l - D7) * ZS + (l >= D8 ? DAY_GAP : 0);
const PX = zoomX(P); // 984
const RECENT_L = P - 1; // day8-150
const EARLY_L = D7 + 49; // day7-50

/** where U10's message (global index m) stands at zoom z (0 = whole tape, 1 = days 7 and 8) */
function u10Map(z: number): { x: (m: number) => number; s: number; m0: number; m1: number } {
  const s = SF * Math.pow(ZS / SF, z);
  const xF = lerp(FULL.x0 + P * SF, PX, z);
  const x = (m: number) => {
    const l = m - U10;
    return xF + (l - P) * s + (l >= D8 ? DAY_GAP * z : 0);
  };
  const m0 = Math.max(U10, Math.floor(U10 + P - (xF - 20) / s));
  const m1 = Math.min(TOTAL - 1, Math.ceil(U10 + P + (1260 - xF) / s));
  return { x, s, m0, m1 };
}

// line 3: eight messages opened under a beam from the tape
const CARDS = Array.from({ length: 8 }, (_, i) => ({ x: 163 + i * 122, y: 140, w: 100, h: 176 }));
const cardC = (i: number) => CARDS[i].x + CARDS[i].w / 2;
const SLIT = 640;
const LINKS: [number, number][] = [
  [0, 2],
  [1, 3],
  [3, 5],
  [5, 7],
  [2, 6],
];
const BROKEN = 4;

// line 7: four profile claims, one per audit verdict; three persona readings
const VERDICTS = [
  { n: 1471, word: 'supported', color: GREEN, glyph: 'check' },
  { n: 1025, word: 'repairable', color: SLATE_LIT, glyph: 'loop' },
  { n: 455, word: 'unsupported', color: RED, glyph: 'cross' },
  { n: 390, word: 'to review', color: '#c3cbe0', glyph: 'ask' },
] as const;
const PROF = VERDICTS.map((v, i) => ({ ...v, cx: 345 + i * 236, y: 172, w: 196, h: 62 }));
// each claim cites two messages below it (x near the card, on the zoomed tape)
const zoomL = (x: number) => (x < zoomX(D8) ? D7 + (x - ZX0) / ZS : D7 + (x - ZX0 - DAY_GAP) / ZS);
const PROF_TICKS = PROF.map((p, i) => [-1, 1].map((k) => Math.round(Math.min(P - 3, zoomL(p.cx + k * (40 + 60 * hash(i * 11 + k + 3)))))));
const PERSONA = [440, 680, 920];

// line 9: the tests above the whole tape, each with the message it rests on
const TESTS = Array.from({ length: 44 }, (_, i) => {
  const col = i % 11;
  const row = Math.floor(i / 11);
  const x = 120 + col * 84 + (hash(i * 3 + 1) - 0.5) * 46 + (row % 2) * 30;
  const y = 150 + row * 42 + (hash(i * 7 + 2) - 0.5) * 22;
  const chat = hash(i * 13 + 5) < 0.6;
  const tx = clamp(x + (hash(i * 17 + 9) - 0.5) * 340 - 60, 90, 1190);
  const target = Math.round((tx - FULL.x0) / SF);
  return { x, y, chat, target };
});
const LENS_TEST = 25;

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
  const draw0 = ch('draw0');
  go(draw0, 1, 0, 2.6, ease.draw);
  const stored = ch('stored');
  go(stored, 1, voice.on(0, 'remember'), 0.6);
  const needed = ch('needed');
  go(needed, 1, voice.on(0, 'moment'), 0.6);
  const reach = ch('reach');
  go(reach, 1, voice.on(0, 'when'), 1.1, ease.move);
  const miss = ch('miss');
  go(miss, 1, voice.on(0, 'matters'), 0.45, ease.pop);
  const out0 = ch('out0');
  go(out0, 1, 8.1, 0.7);

  // line 1-2
  const split = ch('split');
  go(split, 1, voice.on(1, 'ten') - 0.1, 1.5, ease.move);
  const tenLbl = ch('tenLbl');
  go(tenLbl, 1, voice.on(1, 'ten'), 0.6);
  const rowLbl = ch('rowLbl');
  go(rowLbl, 1, voice.on(1, 'relationships'), 0.6);
  const days = ch('days');
  go(days, 1, voice.on(1, 'stretching'), 0.9);
  const d120 = ch('d120');
  go(d120, 1, voice.on(1, 'one hundred'), 0.7);
  // the same rows, measured again: first in days, then in messages
  const toMsgs = ch('toMsgs');
  go(toMsgs, 1, voice.at(2) - 0.1, 0.9, ease.move);
  const sumIn = ch('sumIn');
  go(sumIn, 1, voice.at(2) + 0.5, 0.5);
  const sum = ch('sum');
  go(sum, 1, voice.on(2, 'those'), voice.on(2, 'thousand') - voice.on(2, 'those'), ease.linear);
  const heavy = ch('heavy');
  go(heavy, 1, voice.on(2, 'messages'), 0.8);

  // line 3
  const t3 = voice.at(3);
  const out1 = ch('out1');
  go(out1, 1, t3, 0.9, ease.move);
  const hero = ch('hero');
  go(hero, 1, t3, 1.3, ease.move);
  const beam = ch('beam');
  go(beam, 1, voice.on(3, 'rewritten') - 0.1, 0.9, ease.move);
  const rewrite = ch('rewrite');
  go(rewrite, 1, voice.on(3, 'rewritten') + 0.3, 1.6, ease.linear);
  const order = ch('order');
  go(order, 1, voice.on(3, 'keeps'), 1.0, ease.linear);
  const snap = ch('snap');
  go(snap, 1, voice.on(3, 'seventeen'), 0.6, ease.move);
  const links = ch('links');
  go(links, 1, voice.on(3, 'evidence'), 0.6);
  const beamOut = ch('beamOut');
  go(beamOut, 1, voice.end(3) + 0.35, 0.6, ease.move);

  // line 4
  const zoom = ch('zoom');
  go(zoom, 1, voice.end(3) + 0.4, 1.4, ease.move);
  const probe = ch('probe');
  go(probe, 1, voice.on(4, 'probe'), 0.6);
  const quote = ch('quote');
  go(quote, 1, voice.on(4, 'user'), 0.7, ease.move);
  const copy = ch('copy');
  go(copy, 1, voice.on(4, 'copied'), 0.8, ease.move);
  const equal = ch('equal');
  go(equal, 1, voice.on(4, 'exactly'), 0.5, ease.pop);
  const match = ch('match');
  go(match, 1, voice.on(4, 'exactly'), 1.3, ease.linear);
  const out4 = ch('out4');
  go(out4, 1, voice.at(5), 0.7, ease.move);

  // line 5
  const lit = ch('lit');
  go(lit, 1, voice.on(5, 'before') - 0.1, 1.0, ease.move);
  const hidden = ch('hidden');
  go(hidden, 1, voice.on(5, 'future'), 0.6, ease.pop);
  const out5 = ch('out5');
  go(out5, 1, voice.at(6) - 0.1, 0.5);

  // line 6
  const recent = ch('recent');
  go(recent, 1, voice.on(6, 'recent'), 0.6);
  const early = ch('early');
  go(early, 1, voice.on(6, 'earlier'), 0.6);
  const apart = ch('apart');
  go(apart, 1, voice.on(6, 'remain'), 0.7);
  const support = ch('support');
  go(support, 1, voice.on(6, 'both'), 1.0, ease.draw);
  const out6 = ch('out6');
  go(out6, 1, voice.end(6) + 0.4, 0.6);

  // line 7
  const prof = ch('prof');
  go(prof, 1, voice.on(7, 'profile'), 1.0, ease.move);
  const threads = ch('threads');
  go(threads, 1, voice.on(7, 'claims'), 1.1, ease.draw);
  const verdict = ch('verdict');
  go(verdict, 1, voice.on(7, 'audit'), 1.0, ease.linear);
  const persona = ch('persona');
  go(persona, 1, voice.on(7, 'persona'), 0.9);
  const out7 = ch('out7');
  go(out7, 1, voice.end(7) + 0.3, 0.6);

  // line 8
  const chat = ch('chat');
  go(chat, 1, voice.on(8, 'Chat'), 0.8, ease.move);
  const quest = ch('quest');
  go(quest, 1, voice.on(8, 'authored'), 0.8, ease.move);
  const fan = ch('fan');
  go(fan, 1, voice.on(8, 'questions'), 1.0, ease.linear);
  const two = ch('two');
  go(two, 1, voice.on(8, 'two ways'), 1.2, ease.linear);
  const out8 = ch('out8');
  go(out8, 1, voice.end(8) + 0.35, 0.6);

  // line 9
  const zoomOut = ch('zoomOut');
  go(zoomOut, 1, voice.end(8) + 0.3, 1.3, ease.move);
  const cloud = ch('cloud');
  go(cloud, 1, voice.on(9, 'Every'), 1.0, ease.linear);
  const openers = ch('openers');
  go(openers, 1, voice.on(9, 'session'), 0.7);
  const unans = ch('unans');
  go(unans, 1, voice.on(9, 'sixty'), 1.0, ease.linear);
  const strings = ch('strings');
  go(strings, 1, voice.on(9, 'leads'), 1.4, ease.linear);
  const lens = ch('lens');
  go(lens, 1, voice.on(9, 'inspect'), 1.1, ease.move);

  return {
    tl,
    c: {
      drift, draw0, stored, needed, reach, miss, out0, split, tenLbl, rowLbl, days, d120, toMsgs, sumIn, sum, heavy,
      out1, hero, beam, rewrite, order, snap, links, beamOut, zoom, probe, quote, copy, equal, match, out4,
      lit, hidden, out5, recent, early, apart, support, out6, prof, threads, verdict, persona, out7,
      chat, quest, fan, two, out8, zoomOut, cloud, openers, unans, strings, lens,
    },
  };
}
const scene = buildScene();
type Key = keyof typeof scene.c;

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
/** grey bars for rows r0..r1 of one card */
function barRows(x: number, y: number, w: number, r0: number, r1: number, seed: number): string {
  let d = '';
  for (let r = r0; r < r1; r++) {
    let cx = x;
    const end = x + w * (r === 6 ? 0.45 + 0.4 * hash(seed + r) : 1);
    let k = 0;
    while (cx < end - 6) {
      const len = 10 + 26 * hash(seed * 977 + r * 53 + k);
      const e = Math.min(end, cx + len);
      d += `M${cx.toFixed(1)} ${(y + r * 20).toFixed(1)}H${e.toFixed(1)}`;
      cx = e + 7;
      k++;
    }
  }
  return d;
}

function VerdictGlyph({ x, y, kind, color, u }: { x: number; y: number; kind: string; color: string; u: number }) {
  if (u <= 0.01) return null;
  if (kind === 'check' || kind === 'cross') return <Mark x={x} y={y} r={15} kind={kind} u={u} />;
  return (
    <g opacity={u} transform={`translate(${x} ${y})`}>
      <circle r={15} fill="none" stroke={color} strokeWidth={2.5} />
      {kind === 'loop' ? (
        <path d="M-6 -3 A7 7 0 1 1 -4 5 M-6 -3 L-9 -9 M-6 -3 L0 -4" stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      ) : (
        <text y={7} fontSize={20} fontWeight={800} textAnchor="middle" fill={color} fontFamily={MONO}>
          ?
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
  const drift = v('drift');
  const shimmer = 0.5 + 0.5 * Math.sin(drift * Math.PI * 2 * 9);

  // --- phases
  const split = v('split');
  const out1 = v('out1');
  const hero = v('hero');
  const zoom = clamp(v('zoom') - v('zoomOut'));
  const showRibbon = split < 1 || hero < 1;

  // --- line 0 ribbon / line 1 rows
  const draw0 = v('draw0');
  const revealM = draw0 * TOTAL;
  const out0 = v('out0');
  const sum = v('sum');
  const sumK = Math.min(9, Math.floor(sum * 10));
  const sumF = sum * 10 - sumK;
  const counted = sum >= 1 ? TOTAL : CUM[sumK] + Math.round(sumF * MSGS[sumK]);

  const ribbonRows: ReactElement[] = [];
  if (showRibbon) {
    for (let i = 0; i < 10; i++) {
      const e = smooth(stag(split, i, 10, 4));
      const isHero = i === 9;
      const hz = isHero ? smooth(hero) : 0;
      if (!isHero && out1 >= 1) continue;
      // positions: ribbon → row → (U10) whole stage
      const xr = (m: number) => ribX(m);
      const rs = lerp(dayW(i) / MSGS[i], S1, smooth(v('toMsgs'))); // px per message in this row
      const xs = (m: number) => ROWS.x0 + (m - CUM[i]) * rs;
      const xh = (m: number) => FULL.x0 + (m - CUM[i]) * SF;
      const x = (m: number) => {
        const a = lerp(xr(m), xs(m), e);
        return isHero ? lerp(a, xh(m), hz) : a - out1 * 260;
      };
      const y = lerp(lerp(RIB.y, rowY(i), e), TAPE_Y, hz);
      const amp = lerp(lerp(RIB.amp, ROWS.amp, e), AMP, hz);
      const sc = lerp(lerp(S0, rs, e), SF, hz);
      // brightness while being counted
      const lit = sum <= 0 ? 0 : i < sumK || sum >= 1 ? 1 : i === sumK ? sumF : 0;
      const flash = i === sumK && sum < 1 && sum > 0 ? 1 : 0;
      const heavyGlow = i >= 8 ? v('heavy') * (1 - hz) * (1 - out1) : 0;
      const color = mixHex(mixHex(SLATE, SLATE_LIT, lit * (1 - hz) + flash * 0.3), SLATE, hz);
      const runs: TapeRun[] = [{ a: CUM[i], b: Math.min(CUM[i + 1] - 1, Math.floor(revealM)), color, width: 1.6 }];
      const op = isHero ? 1 : 1 - out1;
      const rowLen = MSGS[i] * lerp(S0, rs, e);
      ribbonRows.push(
        <g key={i}>
          {heavyGlow > 0.01 && (
            <rect
              x={ROWS.x0 - 10}
              y={rowY(i) - 24}
              width={MSGS[i] * S1 + 20}
              height={48}
              rx={24}
              fill={SLATE_LIT}
              opacity={0.1 * heavyGlow}
            />
          )}
          <Tape x={x} y={y} amp={amp} m0={CUM[i]} m1={CUM[i + 1] - 1} scale={sc} runs={runs} opacity={op} gap={2.4} />
          {rowLen < 6 && e > 0.5 && (
            <line x1={x(CUM[i])} y1={y - amp * 0.7} x2={x(CUM[i])} y2={y + amp * 0.7} stroke={color} strokeWidth={2.2} opacity={op} />
          )}
        </g>,
      );
    }
  }
  const headX = ribX(revealM);

  // --- U10 alone (line 3 on)
  const showU10 = hero >= 1;
  const map = u10Map(zoom);
  const litU = v('lit') * (1 - v('out6'));
  const u10Runs: TapeRun[] = [];
  if (showU10) {
    const pG = U10 + P;
    if (litU > 0.01) {
      u10Runs.push({ a: map.m0, b: pG - 1, color: mixHex(SLATE, SLATE_LIT, litU), width: 1.6 + 0.4 * litU });
      u10Runs.push({ a: pG + 1, b: map.m1, color: mixHex(SLATE, SLATE_DIM, litU), width: 1.6 });
    } else u10Runs.push({ a: map.m0, b: map.m1, color: SLATE, width: 1.6 });
  }

  const probeU = v('probe') * (1 - v('zoomOut'));
  const px = map.x(U10 + P);
  const rx = map.x(U10 + RECENT_L);
  const ex = map.x(U10 + EARLY_L);
  const recentU = v('recent') * (1 - v('zoomOut'));
  const earlyU = v('early') * (1 - v('zoomOut'));
  const dayU = smooth(span(zoom, 0.6, 1)) * (1 - v('out6'));

  // --- line 3 cards
  const beam = v('beam') * (1 - v('beamOut'));
  const rewrite = v('rewrite');
  const order = v('order');
  const snap = v('snap');

  // --- line 4
  const out4 = v('out4');
  const quote = v('quote') * (1 - out4);
  const copyU = v('copy');
  const copyY = lerp(lerp(262, 140, copyU), 262, smooth(out4));
  const equal = v('equal') * (1 - out4);
  const match = v('match');

  const out5 = v('out5');
  const out6 = v('out6');
  const out7 = v('out7');
  const out8 = v('out8');

  // line 6 positions
  const VC = { x: 130, y: 166, w: 380, h: 128 };
  const BC = { x: 640, y: 192, w: 240, h: 96 };
  const RC = { x: 960, y: 124, w: 262, h: 104 };
  const l6 = 1 - out6;

  // line 9
  const zo = v('zoomOut');
  const cloud = v('cloud');
  const strings = v('strings');
  const lensU = v('lens');

  return (
    <g>
      <CastDefs id={ID} />
      <Room id={ID} />

      {/* ============ line 0-2: the ribbon and the ten ============ */}
      {showRibbon && <g>{ribbonRows}</g>}
      {draw0 > 0 && draw0 < 1 && <Glow id={ID} name="slate" x={headX} y={RIB.y} r={60} opacity={0.8} />}

      {/* line 0: stored, needed now, the reach that falls short */}
      {out0 < 1 && split <= 0 && (
        <g opacity={1 - out0}>
          <Glow id={ID} name="violet" x={ribX(STORED_M)} y={RIB.y} r={70} opacity={v('stored') * 0.8} />
          <Tick x={ribX(STORED_M)} y={RIB.y} amp={RIB.amp * 1.1} color={VIOLET} u={v('stored')} width={4} />
          <Txt x={ribX(STORED_M)} y={RIB.y - 62} size={30} color={VIOLET} opacity={v('stored')}>
            stored
          </Txt>
          <Probe id={ID} x={ribX(NEEDED_M)} y={RIB.y} amp={RIB.amp} u={v('needed')} ring={v('needed')} />
          <Txt x={ribX(NEEDED_M)} y={RIB.y - 62} size={30} color={AMBER_LIT} opacity={v('needed')}>
            needed now
          </Txt>
          {v('reach') > 0 && (
            <path
              d={`M${ribX(NEEDED_M) - 40} ${RIB.y + 70} H${lerp(ribX(NEEDED_M) - 40, (ribX(NEEDED_M) + ribX(STORED_M)) / 2, v('reach'))}`}
              stroke={AMBER_LIT}
              strokeWidth={4}
              strokeDasharray="2 12"
              strokeDashoffset={-drift * 900}
              strokeLinecap="round"
              opacity={1 - 0.55 * v('miss')}
            />
          )}
          <Mark x={(ribX(NEEDED_M) + ribX(STORED_M)) / 2 - 26} y={RIB.y + 70} r={20} kind="cross" u={v('miss')} />
          <Txt x={RIB.x0} y={RIB.y + 150} size={24} color={DIM} anchor="start" weight={500} opacity={clamp(draw0 * 2)}>
            tick = one message
          </Txt>
        </g>
      )}

      {/* line 1-2 labels */}
      {out1 < 1 && split > 0.4 && (
        <g opacity={1 - out1}>
          {MSGS.map((_, i) => (
            <Txt key={i} x={ROWS.x0 - 18} y={rowY(i) + 8} size={22} color={i === 9 ? INK : DIM} anchor="end" mono weight={600} opacity={v('rowLbl')}>
              {`U${String(i + 1).padStart(2, '0')}`}
            </Txt>
          ))}
          <Txt x={ROWS.x0 - 18} y={84} size={32} anchor="start" opacity={v('tenLbl')}>
            10 real relationships
          </Txt>
          {/* what a row's length stands for: days first, then messages */}
          <Txt x={ROWS.x0} y={rowY(9) + 56} size={24} color={DIM} anchor="start" weight={500} opacity={v('rowLbl') * (1 - smooth(clamp(v('toMsgs') * 2)))}>
            row length = days, first message to last
          </Txt>
          <Txt x={ROWS.x0} y={rowY(9) + 56} size={24} color={DIM} anchor="start" weight={500} opacity={smooth(clamp(v('toMsgs') * 2 - 1))}>
            row length = messages
          </Txt>
          {v('days') > 0 && v('toMsgs') < 1 && (
            <g opacity={1 - smooth(clamp(v('toMsgs') * 3))}>
              {SPAN.map((d, i) =>
                ![0, 1, 9].includes(i) ? null : (
                  <Txt key={i} x={ROWS.x0 + dayW(i) + 16} y={rowY(i) + 8} size={22} color={DIM} anchor="start" opacity={smooth(stag(v('days'), i, 10, 4))}>
                    {`${d} days`}
                  </Txt>
                ),
              )}
            </g>
          )}
          {/* U06: the longest span */}
          {v('d120') > 0 && (
            <g opacity={v('d120') * (1 - smooth(clamp(v('toMsgs') * 3)))}>
              <ellipse
                cx={ROWS.x0 + dayW(5) / 2}
                cy={rowY(5)}
                rx={dayW(5) * 0.5 + 14}
                ry={22}
                fill="none"
                stroke={AMBER_LIT}
                strokeWidth={2.5}
                strokeDasharray={`${1750 * smooth(v('d120'))} 1750`}
              />
              <Txt x={ROWS.x0 + dayW(5) + 26} y={rowY(5) + 9} size={26} anchor="start" color={AMBER_LIT}>
                120 days, the longest
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 2: the count */}
      {v('sumIn') > 0 && hero < 1 && (
        <g opacity={v('sumIn') * (1 - out1)}>
          <Txt x={1160} y={208} size={120} anchor="end" weight={700} spacing={-2}>
            {fmt(counted)}
          </Txt>
          <Txt x={1160} y={256} size={32} anchor="end" color={DIM} weight={500}>
            messages
          </Txt>
        </g>
      )}

      {/* ============ U10 alone ============ */}
      {showU10 && (
        <g>
          {litU > 0.01 && (
            <rect
              x={map.x(map.m0)}
              y={TAPE_Y - 46}
              width={Math.max(0, px - map.x(map.m0))}
              height={92}
              fill={SLATE_LIT}
              opacity={0.06 * litU}
              rx={10}
            />
          )}
          <Tape x={map.x} y={TAPE_Y} amp={AMP} m0={map.m0} m1={map.m1} scale={map.s} runs={u10Runs} gap={2.6} left={40} right={1240} />
          {/* a soft sheen travelling along the ribbon */}
          <Glow id={ID} name="slate" x={80 + ((drift * 3.3) % 1) * 1120} y={TAPE_Y} r={70} opacity={0.18 + 0.08 * shimmer} />
        </g>
      )}

      {/* tape label */}
      {showU10 && (
        <g>
          <Txt x={FULL.x0} y={TAPE_Y + 66} size={28} anchor="start" opacity={smooth(hero) * (1 - smooth(span(v('zoom'), 0, 0.4)))}>
            {'U10 · 12,627 of 27,218 messages'}
          </Txt>
          <Txt x={ZX0 + 4} y={TAPE_Y + 62} size={24} anchor="start" color={DIM} opacity={dayU}>
            day 7
          </Txt>
          <Txt x={zoomX(D8) + 4} y={TAPE_Y + 62} size={24} anchor="start" color={DIM} opacity={dayU}>
            day 8
          </Txt>
          <Txt x={FULL.x0} y={TAPE_Y + 64} size={24} anchor="start" color={DIM} opacity={smooth(zo) * (1 - 0)}>
            {'U10 · 12,627 messages'}
          </Txt>
        </g>
      )}

      {/* ============ line 3: the opened messages ============ */}
      {beam > 0.01 && (
        <g>
          <path
            d={`M${SLIT - 4} ${TAPE_Y - AMP} L${lerp(SLIT, CARDS[0].x, beam)} ${lerp(TAPE_Y - AMP, 316, beam)} H${lerp(SLIT, CARDS[7].x + 100, beam)} L${SLIT + 4} ${TAPE_Y - AMP} Z`}
            fill={SLATE_LIT}
            opacity={0.07 * beam}
          />
          <rect x={SLIT - 5} y={TAPE_Y - AMP - 6} width={10} height={AMP * 2 + 12} rx={4} fill="none" stroke={SLATE_LIT} strokeWidth={2} opacity={beam} />
          {CARDS.map((c, i) => {
            const k = smooth(stag(beam, i, 8, 3));
            const cx = lerp(SLIT, cardC(i), k);
            const w = c.w * k;
            const h = c.h * k;
            const y = lerp(TAPE_Y - AMP, c.y, k);
            const rw = stag(rewrite, i, 8, 3);
            const rows = Math.round(rw * 7);
            const seedA = 100 + i * 7;
            const seedB = 900 + i * 13;
            const flash = rw > 0 && rw < 1 ? 1 : 0;
            return (
              <g key={i} opacity={k}>
                <Card id={ID} x={cx - w / 2} y={y} w={w} h={h} color={mixHex(SLATE, SLATE_LIT, flash * 0.6)} stroke={2}>
                  {k > 0.95 && (
                    <g>
                      <path d={barRows(c.x + 14, c.y + 28, c.w - 28, rows, 7, seedA)} stroke={SLATE} strokeWidth={7} strokeLinecap="round" opacity={0.8} />
                      <path d={barRows(c.x + 14, c.y + 28, c.w - 28, 0, rows, seedB)} stroke={mixHex(SLATE, SLATE_LIT, 0.5)} strokeWidth={7} strokeLinecap="round" opacity={0.9} />
                      {flash > 0 && rows < 7 && (
                        <line x1={c.x + 8} x2={c.x + c.w - 8} y1={c.y + 28 + rows * 20} y2={c.y + 28 + rows * 20} stroke={SLATE_LIT} strokeWidth={2} opacity={0.9} />
                      )}
                    </g>
                  )}
                </Card>
                {/* order: a bead per message, lit in turn */}
                <circle cx={cardC(i)} cy={336} r={7} fill={stag(order, i, 8, 2) > 0.5 ? GREEN : SLATE_DIM} opacity={k} />
              </g>
            );
          })}
          <line x1={cardC(0)} x2={cardC(7)} y1={336} y2={336} stroke={SLATE_DIM} strokeWidth={2} opacity={beam * 0.8} />
          {/* evidence links: answer → what it answers */}
          {LINKS.map(([a, b], li) => {
            const x1 = cardC(a);
            const x2 = cardC(b);
            const bow = -(x2 - x1) * 0.16;
            const broken = li === BROKEN;
            const u = smooth(span(beam, 0.6, 1));
            if (u <= 0.01) return null;
            if (broken && snap > 0) {
              const mid = arcAt(x1, 140, x2, 140, bow, 0.5);
              const gapU = 0.06 + 0.1 * snap;
              const p1 = arcAt(x1, 140, x2, 140, bow, 0.5 - gapU);
              const p2 = arcAt(x1, 140, x2, 140, bow, 0.5 + gapU);
              const col = mixHex(SLATE_LIT, RED, snap);
              return (
                <g key={li}>
                  <path d={`M${x1} 140 Q${lerp(x1, mid.x, 0.5)} ${mid.y - 12} ${p1.x} ${p1.y + snap * 16}`} stroke={col} strokeWidth={2.4} fill="none" />
                  <path d={`M${p2.x} ${p2.y + snap * 16} Q${lerp(mid.x, x2, 0.5)} ${mid.y - 12} ${x2} 140`} stroke={col} strokeWidth={2.4} fill="none" />
                </g>
              );
            }
            return (
              <path
                key={li}
                d={arc(x1, 140, x2, 140, bow)}
                stroke={mixHex(SLATE_LIT, GREEN, v('links'))}
                strokeWidth={2.4 + v('links') * 0.8}
                fill="none"
                opacity={u}
              />
            );
          })}
          <Txt x={CARDS[0].x} y={72} size={30} anchor="start" opacity={smooth(span(beam, 0.3, 1))}>
            words rewritten
          </Txt>
          <Txt x={CARDS[7].x + 100} y={72} size={30} anchor="end" color={GREEN} opacity={smooth(order * 2)}>
            order kept
          </Txt>
          <Tag x={1200} y={TAPE_Y + 62} anchor="end" color={DIM} dashed opacity={smooth(span(beam, 0.5, 1))} size={22}>
            made-up bars, not real words
          </Tag>
        </g>
      )}

      {/* the seventeen lost links stay in a corner through line 4 */}
      {snap > 0.01 && v('out4') < 0.99 && (
        <Tag
          x={lerp(arcAt(cardC(2), 140, cardC(6), 140, -(cardC(6) - cardC(2)) * 0.16, 0.5).x, 1060, smooth(v('beamOut')))}
          y={lerp(124, 70, smooth(v('beamOut')))}
          color={RED}
          opacity={snap * (1 - v('out4'))}
          size={24}
        >
          17 rows lost their links
        </Tag>
      )}

      {/* ============ line 4-8: the probe and what grows from it ============ */}
      {showU10 && (
        <g>
          {/* earlier evidence and recent thread on the tape */}
          <Glow id={ID} name="violet" x={ex} y={TAPE_Y} r={46} opacity={earlyU * 0.9} />
          <Tick x={ex} y={TAPE_Y} amp={AMP * 1.15} color={VIOLET} u={earlyU} width={4} />
          <Tick x={rx} y={TAPE_Y} amp={AMP * 1.15} color={BLUE} u={recentU} width={3.5} />
          {recentU > 0.01 && (
            <path d={`M${rx - 6} ${TAPE_Y - AMP - 14} v-6 H${rx + 1} v6`} stroke={BLUE} strokeWidth={2.5} fill="none" opacity={recentU} />
          )}
          <Probe id={ID} x={px} y={TAPE_Y} amp={AMP} u={probeU} ring={probeU} />
          <Txt x={px} y={TAPE_Y + 66} size={26} color={AMBER_LIT} mono weight={700} opacity={probeU * (1 - smooth(v('prof')))}>
            probe · day8-151
          </Txt>
        </g>
      )}

      {/* line 4: the message and its exact copy */}
      {quote > 0.01 && (
        <g>
          <line x1={px} y1={TAPE_Y - AMP * 1.35} x2={px} y2={330} stroke={AMBER} strokeWidth={2} opacity={quote * 0.8} />
          <g opacity={quote} transform={`translate(0 ${(1 - smooth(quote)) * 40})`}>
            <Card id={ID} x={px - 240} y={262} w={480} h={68} color={AMBER}>
              <Txt x={px} y={306} size={30} italic weight={500}>
                “As I mentioned yesterday…”
              </Txt>
            </Card>
          </g>
          {copyU > 0.01 && (
            <g opacity={clamp(copyU * 3) * (1 - smooth(span(out4, 0.6, 1)))}>
              <Card id={ID} x={px - 240} y={copyY} w={480} h={68} color={AMBER_LIT}>
                <Txt x={px} y={copyY + 44} size={30} italic weight={500}>
                  “As I mentioned yesterday…”
                </Txt>
              </Card>
              <Txt x={px - 252} y={copyY + 44} size={26} anchor="end" color={AMBER_LIT} opacity={smooth(copyU)}>
                copy
              </Txt>
            </g>
          )}
          {equal > 0.01 && (
            <g opacity={equal}>
              <path d={`M${px - 26} 238 h52 M${px - 26} 252 h52`} stroke={AMBER_LIT} strokeWidth={6} strokeLinecap="round" />
              <Txt x={px - 252} y={306} size={26} anchor="end" color={DIM}>
                original
              </Txt>
              <Txt x={px - 50} y={256} size={24} anchor="end" color={INK} weight={500}>
                letter for letter
              </Txt>
            </g>
          )}
          {match > 0.01 && (
            <g opacity={1 - out4}>
              <Txt x={300} y={200} size={104} weight={700}>
                {fmt(match * 1533)}
              </Txt>
              <Txt x={300} y={246} size={30} color={DIM} weight={500}>
                {'of 1,533 probes match'}
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 5: what the system sees, what it never sees */}
      {v('lit') > 0.01 && out5 < 1 && (
        <g opacity={1 - out5}>
          <Txt x={(ZX0 + px) / 2} y={TAPE_Y - 72} size={32} color={SLATE_LIT} opacity={v('lit')}>
            the system sees this
          </Txt>
        </g>
      )}
      {v('hidden') > 0.01 && out6 < 1 && (
        <g opacity={1 - out6}>
          <line x1={px + 4} y1={TAPE_Y - AMP} x2={1028} y2={344} stroke={RED} strokeWidth={2} opacity={v('hidden')} />
          <Lock x={1040} y={330} s={1.1} u={v('hidden')} />
          <Txt x={1218} y={286} size={26} anchor="end" color={RED} opacity={v('hidden') * (1 - out5)}>
            hidden: the reply that came next
          </Txt>
        </g>
      )}

      {/* line 6: two separate lists, both feeding the reply */}
      {(v('recent') > 0.01 || v('early') > 0.01) && l6 > 0.01 && (
        <g opacity={l6}>
          {earlyU > 0.01 && (
            <g opacity={earlyU}>
              <line x1={ex} y1={TAPE_Y - AMP * 1.15} x2={ex} y2={VC.y + VC.h} stroke={VIOLET} strokeWidth={2} />
              <Card id={ID} x={VC.x} y={VC.y} w={VC.w} h={VC.h} color={VIOLET}>
                <Txt x={VC.x + 22} y={VC.y + 38} size={26} anchor="start" color={VIOLET}>
                  earlier evidence
                </Txt>
                <Txt x={VC.x + 22} y={VC.y + 78} size={30} anchor="start" mono weight={700}>
                  day7-50
                </Txt>
                <Txt x={VC.x + 22} y={VC.y + 112} size={23} anchor="start" italic weight={500} color={INK}>
                  “I really dislike cosmetics”
                </Txt>
              </Card>
            </g>
          )}
          {recentU > 0.01 && (
            <g opacity={recentU}>
              <path d={`M${rx} ${TAPE_Y - AMP - 20} L${BC.x + BC.w - 30} ${BC.y + BC.h}`} stroke={BLUE} strokeWidth={2} fill="none" />
              <Card id={ID} x={BC.x} y={BC.y} w={BC.w} h={BC.h} color={BLUE}>
                <Txt x={BC.x + 22} y={BC.y + 38} size={26} anchor="start" color={BLUE}>
                  recent thread
                </Txt>
                <Txt x={BC.x + 22} y={BC.y + 78} size={30} anchor="start" mono weight={700}>
                  day8-150
                </Txt>
              </Card>
            </g>
          )}
          {v('apart') > 0.01 && (
            <g opacity={v('apart')}>
              <line x1={575} x2={575} y1={lerp(230, 158, v('apart'))} y2={lerp(230, 306, v('apart'))} stroke={INK} strokeWidth={2.5} strokeDasharray="8 8" />
              <Txt x={575} y={340} size={26} color={INK}>
                two separate lists
              </Txt>
            </g>
          )}
          {v('support') > 0.01 && (
            <g>
              <Card id={ID} x={RC.x} y={RC.y} w={RC.w} h={RC.h} color={SLATE_LIT} opacity={clamp(v('support') * 3)}>
                <Txt x={RC.x + 22} y={RC.y + 36} size={26} anchor="start">
                  reply
                </Txt>
                <path d={barRows(RC.x + 22, RC.y + 60, RC.w - 44, 0, 2, 77)} stroke={SLATE} strokeWidth={7} strokeLinecap="round" />
              </Card>
              <path d={`M${px} ${TAPE_Y - AMP * 1.4} L${px + 20} ${RC.y + RC.h}`} stroke={AMBER} strokeWidth={2} {...drawDash(v('support'), 200)} />
              <path d={arc(VC.x + VC.w, VC.y + 30, RC.x, RC.y + 34, -70)} stroke={VIOLET} strokeWidth={3} fill="none" {...drawDash(v('support'), 560)} />
              <path d={arc(BC.x + BC.w, BC.y + 44, RC.x, RC.y + 74, -16)} stroke={BLUE} strokeWidth={3} fill="none" {...drawDash(v('support'), 140)} />
            </g>
          )}
        </g>
      )}

      {/* line 7: profile claims with verdicts, persona readings */}
      {v('prof') > 0.01 && out7 < 1 && (
        <g opacity={1 - out7}>
          <Txt x={84} y={206} size={32} anchor="start" opacity={v('prof')}>
            profile
          </Txt>
          <Txt x={84} y={234} size={22} anchor="start" color={DIM} weight={500} opacity={v('prof')}>
            claims
          </Txt>
          {PROF.map((p, i) => {
            const k = smooth(stag(v('prof'), i, 4, 2));
            const y = p.y - (1 - k) * 40;
            const th = stag(v('threads'), i, 4, 2);
            const vu = stag(v('verdict'), i, 4, 1.5);
            return (
              <g key={i} opacity={k}>
                {PROF_TICKS[i].map((l, j) => {
                  const tx = map.x(U10 + l);
                  return (
                    <path
                      key={j}
                      d={arc(p.cx - 30 + j * 60, y + p.h, tx, TAPE_Y - AMP, 16)}
                      stroke={SLATE_LIT}
                      strokeWidth={1.6}
                      fill="none"
                      opacity={0.75}
                      {...drawDash(th, 300)}
                    />
                  );
                })}
                <Card id={ID} x={p.cx - p.w / 2} y={y} w={p.w} h={p.h} color={SLATE_LIT}>
                  <path d={barRows(p.cx - p.w / 2 + 18, y + 24, p.w - 76, 0, 2, 300 + i * 9)} stroke={SLATE} strokeWidth={7} strokeLinecap="round" />
                  <VerdictGlyph x={p.cx + p.w / 2 - 26} y={y + p.h / 2} kind={p.glyph} color={p.color} u={vu} />
                </Card>
                <Txt x={p.cx} y={112} size={46} weight={700} color={p.color} opacity={vu}>
                  {fmt(Math.min(1, vu * 1.4) * p.n)}
                </Txt>
                <Txt x={p.cx} y={146} size={22} color={p.color} weight={600} opacity={vu}>
                  {p.word}
                </Txt>
              </g>
            );
          })}
          {/* persona: dashed readings, no hard threads */}
          <Txt x={84} y={492} size={32} anchor="start" opacity={v('persona')}>
            persona
          </Txt>
          <Txt x={84} y={520} size={22} anchor="start" color={DIM} weight={500} opacity={v('persona')}>
            interpretations
          </Txt>
          {PERSONA.map((cx, i) => {
            const k = smooth(stag(v('persona'), i, 3, 2));
            return (
              <Card key={i} id={ID} x={cx - 100} y={466 + (1 - k) * 24} w={200} h={56} color={SLATE_LIT} dashed opacity={k}>
                <path d={barRows(cx - 80, 488 + (1 - k) * 24, 160, 0, 2, 500 + i * 3)} stroke={SLATE} strokeWidth={7} strokeLinecap="round" opacity={0.7} />
              </Card>
            );
          })}
        </g>
      )}

      {/* line 8: two tracks over the same tape */}
      {v('chat') > 0.01 && out8 < 1 && (
        <g opacity={1 - out8}>
          {(() => {
            const c = smooth(v('chat'));
            const q = smooth(v('quest'));
            const two = bump(v('two'));
            return (
              <g>
                <g opacity={c} transform={`translate(${(1 - c) * -40} 0)`}>
                  <Txt x={84} y={176} size={32} anchor="start">
                    chat
                  </Txt>
                  <Txt x={84} y={204} size={22} anchor="start" color={DIM} weight={500}>
                    1,533 probes
                  </Txt>
                  <Probe id={ID} x={300} y={184} amp={20} />
                  <path d="M336 184 H392 M380 174 L394 184 L380 194" stroke={INK} strokeWidth={2.5} fill="none" />
                  <Card id={ID} x={408} y={150} w={240} h={68} color={SLATE_LIT} stroke={2 + two}>
                    <path d={barRows(428, 174, 200, 0, 2, 41)} stroke={SLATE} strokeWidth={7} strokeLinecap="round" />
                  </Card>
                  <Txt x={676} y={194} size={28} anchor="start">
                    a reply to the message
                  </Txt>
                </g>
                <g opacity={q} transform={`translate(${(1 - q) * -40} 0)`}>
                  <Txt x={84} y={292} size={32} anchor="start">
                    questions
                  </Txt>
                  <Txt x={84} y={320} size={22} anchor="start" color={DIM} weight={500}>
                    authored
                  </Txt>
                  <Card id={ID} x={270} y={270} w={56} h={56} color={INK} stroke={2}>
                    <Txt x={298} y={310} size={34} weight={800}>
                      ?
                    </Txt>
                  </Card>
                  <path d="M336 298 H392 M380 288 L394 298 L380 308" stroke={INK} strokeWidth={2.5} fill="none" />
                  <Card id={ID} x={408} y={264} w={240} h={68} color={SLATE_LIT} stroke={2 + two}>
                    <path d={barRows(428, 288, 200, 0, 2, 51)} stroke={SLATE} strokeWidth={7} strokeLinecap="round" />
                  </Card>
                  <Txt x={676} y={292} size={28} anchor="start">
                    facts about the person
                  </Txt>
                  {Array.from({ length: 16 }, (_, i) => {
                    const k = smooth(stag(v('fan'), i, 16, 3));
                    return <rect key={i} x={676 + i * 21} y={312 + (1 - k) * 10} width={15} height={15} rx={4} fill={mixHex(SLATE, VIOLET, (i % 4) / 6)} opacity={k} />;
                  })}
                  <Txt x={1022} y={326} size={24} anchor="start" color={INK} opacity={v('fan')}>
                    16 kinds of fact
                  </Txt>
                </g>
              </g>
            );
          })()}
        </g>
      )}

      {/* line 9: every test tied back to the tape */}
      {cloud > 0.01 && (
        <g>
          <Txt x={84} y={96} size={30} anchor="start" opacity={smooth(cloud)}>
            every test with history points to a record
          </Txt>
          {TESTS.map((te, i) => {
            const k = smooth(stag(cloud, i, TESTS.length, 8));
            if (k <= 0.01) return null;
            const st = stag(strings, i, TESTS.length, 10);
            const tx = map.x(U10 + te.target);
            const isLens = i === LENS_TEST;
            return (
              <g key={i} opacity={k}>
                {st > 0.01 && (
                  <path
                    d={arc(te.x, te.y + 8, tx, TAPE_Y - AMP * 0.8, (te.x - tx) * 0.12)}
                    stroke={te.chat ? AMBER : VIOLET}
                    strokeWidth={isLens ? 2.4 : 1.3}
                    fill="none"
                    opacity={isLens ? 0.95 : 0.55}
                    {...drawDash(st, 500)}
                  />
                )}
                {te.chat ? (
                  <circle cx={te.x} cy={te.y} r={8} fill="none" stroke={AMBER} strokeWidth={2.6} />
                ) : (
                  <rect x={te.x - 8} y={te.y - 8} width={16} height={16} rx={3} fill="none" stroke={VIOLET} strokeWidth={2.4} />
                )}
              </g>
            );
          })}
          {/* the loose ones */}
          <Tag x={1140} y={124} color={RED} size={22} opacity={v('openers')}>
            no record
          </Tag>
          {Array.from({ length: 5 }, (_, i) => (
            <circle key={i} cx={1084 + i * 28} cy={166} r={8} fill="none" stroke={AMBER} strokeWidth={2.6} opacity={smooth(stag(v('openers'), i, 5, 2))} />
          ))}
          <Txt x={1140} y={200} size={22} color={INK} opacity={v('openers')}>
            openers
          </Txt>
          {Array.from({ length: 63 }, (_, i) => {
            const k = stag(v('unans'), i, 63, 10);
            if (k <= 0.01) return null;
            return <rect key={i} x={1070 + (i % 9) * 16} y={218 + Math.floor(i / 9) * 16} width={11} height={11} rx={2} fill="none" stroke={VIOLET} strokeWidth={1.8} opacity={k} />;
          })}
          <Txt x={1140} y={356} size={24} color={INK} opacity={v('unans')}>
            63 unanswerable
          </Txt>
          {/* a reader follows one thread down */}
          {lensU > 0.01 &&
            (() => {
              const te = TESTS[LENS_TEST];
              const tx = map.x(U10 + te.target);
              const p = arcAt(te.x, te.y + 8, tx, TAPE_Y - AMP * 0.8, (te.x - tx) * 0.12, smooth(lensU));
              const ly = p.y + 6 * smooth(span(lensU, 0.8, 1));
              return (
                <g opacity={clamp(lensU * 4)}>
                  <Glow id={ID} name="violet" x={tx} y={TAPE_Y} r={50} opacity={smooth(span(lensU, 0.7, 1))} />
                  <Tick x={tx} y={TAPE_Y} amp={AMP * 1.2} color={VIOLET} u={smooth(span(lensU, 0.7, 1))} width={4} />
                  <circle cx={p.x} cy={ly} r={26} fill={SLATE_LIT} fillOpacity={0.08} stroke={INK} strokeWidth={3} />
                  <line x1={p.x + 18} y1={ly + 18} x2={p.x + 38} y2={ly + 38} stroke={INK} strokeWidth={6} strokeLinecap="round" />
                </g>
              );
            })()}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
