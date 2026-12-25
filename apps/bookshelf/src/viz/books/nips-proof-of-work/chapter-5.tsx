// Proof of Work, chapter 5: the price wall, 2^d hashes on a doubling scale; a dial reads the bill at
// 10, 16 and 20 bits; the same price handed to one person and to a farm of 10,000 notes; a relay prints
// its number on the door; and the door is only arithmetic.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BAD, CastDefs, DIM, EDGE, GOOD, Gate, ID, ID_LIT, INK, MINER_LIT, MONO, NOTE, NOTE_LIT, RUN, SHEET, Tick, Txt,
  WELL, clamp, fmt, lerp, seg, smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-proof-of-work-5';

// ---------------------------------------------------------------------------
// The wall: price in hashes at difficulty d is 2^d, drawn on a doubling scale.
// ---------------------------------------------------------------------------
const DMAX = 24;
const CX0 = 190;
const CX1 = 790;
const CY0 = 470;
const CYT = 96;
const cx = (d: number) => lerp(CX0, CX1, d / DMAX);
const cy = (d: number) => lerp(CY0, CYT, d / DMAX);
const YTICKS = [0, 4, 8, 12, 16, 20, 24];
const XTICKS = [0, 4, 8, 12, 16, 20, 24];
const READS: Array<{ d: number; word: string; note: string }> = [
  { d: 10, word: 'ten', note: 'unnoticeable' },
  { d: 16, word: 'sixteen', note: 'a blink' },
  { d: 20, word: 'twenty', note: '' },
];
const FARM = 10000;
// the farm: 100 tiles of 100 notes each, filling one tile per hundred notes
const FB = { x: 843, y: 150, n: 10, pitch: 26 };
const PER_TILE = FARM / (FB.n * FB.n);
const DOC_X = 520;
const FB_W = FB.n * FB.pitch - 4;

function stairPath(steps: number): string {
  // steps: how many of the 25 levels (d = 0..24) are drawn, fractional for the one being drawn
  if (steps <= 0) return '';
  let d = `M${cx(0)},${cy(0)}`;
  const full = Math.floor(steps);
  for (let i = 0; i < Math.min(full, DMAX); i++) {
    d += ` H${cx(i + 1)} V${cy(i + 1)}`;
  }
  const f = steps - full;
  if (full < DMAX && f > 0) {
    const u = clamp(f * 2);
    d += ` H${lerp(cx(full), cx(full + 1), u)}`;
    if (f > 0.5) d += ` V${lerp(cy(full), cy(full + 1), (f - 0.5) * 2)}`;
  }
  return d;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string) => tl.channel(name, 0);
  const c = {
    axes: ch('axes'), wall: ch('wall'), formula: ch('formula'), doubles: ch('doubles'), dialIn: ch('dialIn'),
    dial: ch('dial'), r0: ch('r0'), r0n: ch('r0n'), r1: ch('r1'), r1n: ch('r1n'), r2: ch('r2'), x1024: ch('x1024'),
    shrink: ch('shrink'), person: ch('person'), farm: ch('farm'), farmFill: ch('farmFill'), sec: ch('sec'),
    hours: ch('hours'), days: ch('days'), flat: ch('flat'), negl: ch('negl'), ruin: ch('ruin'), custOut: ch('custOut'),
    doc: ch('doc'), limit: ch('limit'), field: ch('field'), door30: ch('door30'), docOut: ch('docOut'),
    doorMove: ch('doorMove'), x0: ch('x0'), x1: ch('x1'), x2: ch('x2'), arith: ch('arith'), pass: ch('pass'),
    talk: ch('talk'), oneHash: ch('oneHash'), chartOut: ch('chartOut'), l5Out: ch('l5Out'), icons: ch('icons'),
    iconsOut: ch('iconsOut'), final: ch('final'), spam: ch('spam'), you: ch('you'), source: ch('source'),
  };
  const v = voice;

  // line 0 — the wall builds, one doubling at a time
  tl.tween(c.axes, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(c.wall, 1, { at: 0.1, dur: 0.5, ease: ease.linear });
  tl.tween(c.wall, 4, { at: v.on(0, 'price'), dur: 1.4, ease: ease.linear });
  tl.tween(c.formula, 1, { at: v.on(0, 'two'), dur: 0.6, ease: ease.enter });
  tl.tween(c.doubles, 1, { at: v.on(0, 'doubles'), dur: 0.5, ease: ease.enter });
  tl.tween(c.wall, 25, { at: v.on(0, 'one doubling'), dur: 2.2, ease: ease.linear });

  // line 1 — the dial: 10, 16, 20 bits
  tl.tween(c.dialIn, 1, { at: v.on(1, 'slide'), dur: 0.5, ease: ease.enter });
  tl.tween(c.dial, 10, { at: v.on(1, 'slide') + 0.2, dur: v.on(1, 'ten') - v.on(1, 'slide') - 0.2, ease: ease.move });
  tl.tween(c.r0, 1, { at: v.on(1, 'ten'), dur: 0.4, ease: ease.enter });
  tl.tween(c.r0n, 1, { at: v.on(1, 'unnoticeable'), dur: 0.4, ease: ease.enter });
  tl.tween(c.dial, 16, { at: v.on(1, 'sixteen') - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(c.r1, 1, { at: v.on(1, 'sixteen'), dur: 0.4, ease: ease.enter });
  tl.tween(c.r1n, 1, { at: v.on(1, 'blink'), dur: 0.4, ease: ease.enter });
  tl.tween(c.dial, 20, { at: v.on(1, 'twenty') - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(c.r2, 1, { at: v.on(1, 'twenty'), dur: 0.4, ease: ease.enter });
  tl.tween(c.x1024, 1, { at: v.on(1, 'thousand times'), dur: 0.6, ease: ease.draw });

  // line 2 — the same price, two customers
  tl.tween(c.shrink, 1, { at: v.at(2), dur: 1.1, ease: ease.move });
  tl.tween(c.person, 1, { at: v.on(2, 'person'), dur: 0.6, ease: ease.enter });
  tl.tween(c.farm, 1, { at: v.on(2, 'spam farm'), dur: 0.6, ease: ease.enter });
  tl.tween(c.farmFill, 1, { at: v.on(2, 'posting ten'), dur: v.on(2, 'pays it ten') + 1.1 - v.on(2, 'posting ten'), ease: ease.linear });

  // line 3 — one second against three hours, every day; a flat price
  tl.tween(c.source, 1, { at: v.on(3, 'Hashcash'), dur: 0.5, ease: ease.enter });
  tl.tween(c.sec, 1, { at: v.on(3, 'one second'), dur: 0.5, ease: ease.pop });
  tl.tween(c.hours, 1, { at: v.on(3, 'three hours'), dur: 0.5, ease: ease.pop });
  tl.tween(c.days, 1, { at: v.on(3, 'every day'), dur: 1.6, ease: ease.linear });
  tl.tween(c.flat, 1, { at: v.on(3, 'flat') - 0.3, dur: 0.8, ease: ease.draw });
  tl.tween(c.negl, 1, { at: v.on(3, 'negligible'), dur: 0.4, ease: ease.enter });
  tl.tween(c.ruin, 1, { at: v.on(3, 'ruinous'), dur: 0.4, ease: ease.enter });

  // line 4 — the relay publishes its price
  tl.tween(c.custOut, 1, { at: v.on(4, 'relay') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.doc, 1, { at: v.on(4, 'relay'), dur: 0.7, ease: ease.enter });
  tl.tween(c.limit, 1, { at: v.on(4, 'limitation'), dur: 0.5, ease: ease.enter });
  tl.tween(c.field, 1, { at: v.on(4, 'min'), dur: 0.5, ease: ease.pop });
  tl.tween(c.door30, 1, { at: v.on(4, 'price on'), dur: 0.7, ease: ease.move });

  // line 5 — no account, no queue, no moderator; just arithmetic
  tl.tween(c.docOut, 1, { at: v.at(5), dur: 0.6, ease: ease.move });
  tl.tween(c.doorMove, 1, { at: v.at(5), dur: 1.0, ease: ease.move });
  tl.tween(c.x0, 1, { at: v.on(5, 'account'), dur: 1.6, ease: ease.linear });
  tl.tween(c.x1, 1, { at: v.on(5, 'review'), dur: 1.6, ease: ease.linear });
  tl.tween(c.x2, 1, { at: v.on(5, 'moderator'), dur: 1.6, ease: ease.linear });
  tl.tween(c.arith, 1, { at: v.on(5, 'arithmetic'), dur: 0.5, ease: ease.enter });
  tl.tween(c.pass, 1, { at: v.on(5, 'anyone'), dur: 1.3, ease: ease.move });
  tl.tween(c.talk, 1, { at: v.on(5, 'nobody') - 0.2, dur: 1.4, ease: ease.move });
  tl.tween(c.oneHash, 1, { at: v.on(5, 'checking'), dur: 0.5, ease: ease.pop });

  // line 6 — the recap, then the last image
  tl.tween(c.chartOut, 1, { at: v.on(6, 'proof') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.l5Out, 1, { at: v.on(6, 'proof') - 0.1, dur: 0.5, ease: ease.move });
  const iconWords = ['difficulty', 'mining', 'target', 'work#2'];
  iconWords.forEach((w, i) => tl.tween(c.icons, i + 1, { at: v.on(6, w) - 0.1, dur: 0.4, ease: ease.enter }));
  tl.tween(c.iconsOut, 1, { at: v.on(6, 'spam') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(c.final, 1, { at: v.on(6, 'spam') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(c.spam, 1, { at: v.on(6, 'spam'), dur: 1.2, ease: ease.move });
  tl.tween(c.you, 1, { at: v.on(6, 'honest') - 0.1, dur: 2.4, ease: ease.move });
  return { tl, cam, c };
}
const scene = buildScene();

function Person({ x, y, s = 1, color = INK, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <circle cx={0} cy={-34} r={16} fill={color} />
      <path d="M-26,20 Q-26,-12 0,-12 Q26,-12 26,20 Z" fill={color} />
    </g>
  );
}
function Note({ x, y, s = 1, opacity = 1, stamp = 0 }: { x: number; y: number; s?: number; opacity?: number; stamp?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-22} y={-28} width={44} height={56} rx={6} fill={SHEET} stroke={NOTE} strokeWidth={2.5} />
      <path d="M-13,-14 h26 M-13,-3 h20 M-13,8 h24" stroke={NOTE_LIT} strokeWidth={2.5} opacity={0.7} />
      {stamp > 0.01 && <circle cx={14} cy={18} r={11 * stamp} fill={ID_LIT} opacity={0.9} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (k: keyof typeof c) => s.get(c[k]);
  const t = s.t;

  const shrink = smooth(g('shrink'));
  const chartOp = g('axes') * (1 - g('chartOut'));
  const k = lerp(1, 0.62, shrink);
  const ox = lerp(0, 70 - CX0 * 0.62 + 40, shrink);
  const oy = lerp(0, 60 - CYT * 0.62, shrink);
  const labelsOp = 1 - clamp(shrink * 3);
  const dial = g('dial');
  const dialIn = g('dialIn');
  const wall = g('wall');

  // ---------------- the chart ----------------
  const chart = (
    <g transform={`translate(${ox} ${oy}) scale(${k})`}>
      <defs>
        <linearGradient id={`${P}-wallfill`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={ID} stopOpacity="0.05" />
          <stop offset="1" stopColor={ID_LIT} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* faint doubling lines */}
      {YTICKS.map((d) => (
        <line key={d} x1={CX0} y1={cy(d)} x2={CX1} y2={cy(d)} stroke={ID} strokeOpacity={0.18} strokeWidth={1} />
      ))}
      <line x1={CX0} y1={CY0} x2={CX1 + 10} y2={CY0} stroke={DIM} strokeWidth={2.5} />
      <line x1={CX0} y1={CY0} x2={CX0} y2={CYT - 14} stroke={DIM} strokeWidth={2.5} />
      {/* the wall, filled underneath */}
      {wall > 0 && (
        <>
          <path d={`${stairPath(Math.min(wall, 25))} V${CY0} H${CX0} Z`} fill={`url(#${P}-wallfill)`} />
          <path d={stairPath(Math.min(wall, 25))} fill="none" stroke={ID_LIT} strokeWidth={4} strokeLinejoin="round" />
        </>
      )}
      {/* ×2 on the first steps */}
      {g('doubles') > 0.01 &&
        [1, 2, 3].map((d) => (
          <Txt key={d} x={cx(d) - 14} y={cy(d) - 12} size={22} color={NOTE_LIT} opacity={g('doubles') * labelsOp * (1 - seg(wall, 6, 8))}>
            ×2
          </Txt>
        ))}
      {/* axes labels, one text each */}
      <g opacity={labelsOp}>
        <text fontFamily={MONO} fontSize={20} fill={DIM} fontWeight={600}>
          {YTICKS.map((d) => (
            <tspan key={d} x={CX0 - 12} y={cy(d) + 7} textAnchor="end">
              {fmt(Math.pow(2, d))}
            </tspan>
          ))}
        </text>
        <text fontFamily={MONO} fontSize={22} fill={DIM} fontWeight={600}>
          {XTICKS.map((d) => (
            <tspan key={d} x={cx(d)} y={CY0 + 32} textAnchor="middle">
              {d}
            </tspan>
          ))}
        </text>
        <Txt x={(CX0 + CX1) / 2} y={CY0 + 68} size={24} color={INK} weight={500}>
          difficulty, in bits
        </Txt>
        <Txt x={CX0 - 12} y={CYT - 30} size={24} color={INK} weight={500} anchor="start">
          hashes (each line = ×16)
        </Txt>
      </g>
      {/* the dial */}
      {dialIn > 0.01 && (
        <g opacity={dialIn}>
          <path d={`M${cx(dial)},${cy(dial)} V${CY0}`} stroke={NOTE_LIT} strokeWidth={2} strokeDasharray="5 5" />
          <path d={`M${CX0},${cy(dial)} H${cx(dial)}`} stroke={NOTE_LIT} strokeWidth={2} strokeDasharray="5 5" />
          <circle cx={cx(dial)} cy={cy(dial)} r={11} fill={NOTE_LIT} />
          <circle cx={cx(dial)} cy={cy(dial)} r={20 + 3 * Math.sin(t * 4)} fill="none" stroke={NOTE_LIT} strokeWidth={2} opacity={0.6} />
          <path d={`M${cx(dial)},${CY0 + 4} l-14,22 h28 Z`} fill={NOTE_LIT} opacity={labelsOp} />
        </g>
      )}
      {/* × 1,024 bracket from 10 to 20 */}
      {g('x1024') > 0.01 && (
        <g opacity={g('x1024') * labelsOp}>
          <path d={`M${cx(20) + 34},${cy(10)} h12 V${lerp(cy(10), cy(20), g('x1024'))} h-12`} fill="none" stroke={RUN} strokeWidth={3} />
          <Txt x={cx(20) + 56} y={(cy(10) + cy(20)) / 2 + 10} size={30} anchor="start" weight={800} color={RUN}>
            ×1,024
          </Txt>
        </g>
      )}
    </g>
  );

  // ---------------- the readout ----------------
  const reads: ReactNode[] = READS.map((r, i) => {
    const op = [g('r0'), g('r1'), g('r2')][i] * (1 - g('custOut') * 0);
    const nop = [g('r0n'), g('r1n'), 0][i];
    if (op <= 0.01) return null;
    const y = 170 + i * 110;
    const last = i === 2;
    return (
      <g key={i} opacity={op * (1 - g('farm'))}>
        <Txt x={880} y={y} size={26} anchor="start" color={DIM} weight={600}>
          <tspan>{`${r.d} bits`}</tspan>
          <tspan fill={GOOD}>{r.note && nop > 0.5 ? `  ·  ${r.note}` : ''}</tspan>
        </Txt>
        <Txt x={880} y={y + 48} size={last ? 46 : 42} anchor="start" mono weight={800} color={last ? NOTE_LIT : INK}>
          {fmt(Math.pow(2, r.d))}
        </Txt>
      </g>
    );
  });

  // ---------------- customers ----------------
  const custOp = 1 - g('custOut');
  const person = g('person') * custOp;
  const farm = g('farm') * custOp;
  const farmN = Math.round(g('farmFill') * FARM);
  const tilesFilled = farmN / PER_TILE;

  // ---------------- doc and door ----------------
  const docOp = g('doc') * (1 - g('docOut'));
  const doorMove = smooth(g('doorMove'));
  const doorX = lerp(1080, 640, doorMove);
  const doorOp = g('door30') * (1 - g('l5Out'));
  const pass = g('pass');
  const talk = g('talk');
  const doorOpen = pass > 0.2 && pass < 0.9 ? Math.sin(Math.PI * (pass - 0.2) / 0.7) : 0;

  // ---------------- recap icons ----------------
  const icons = g('icons');
  const iconsOp = 1 - g('iconsOut');
  const finalOp = g('final');
  const you = g('you');

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {chartOp > 0.01 && <g opacity={chartOp}>{chart}</g>}
      {/* the price, when the chart is small */}
      <Txt x={290} y={344} size={32} color={NOTE_LIT} weight={800} opacity={shrink * chartOp}>
        20 bits = 1,048,576 hashes
      </Txt>
      <Txt x={290} y={374} size={22} color={DIM} weight={500} opacity={shrink * chartOp * (1 - g('source'))}>
        the price of one note
      </Txt>
      <Txt x={290} y={374} size={22} color={DIM} weight={500} opacity={shrink * chartOp * g('source') * custOp}>
        ≈ 1 second a note, Hashcash’s estimate
      </Txt>

      {/* formula */}
      <g opacity={g('formula') * (1 - g('r0'))}>
        <Txt x={1020} y={250} size={52} weight={800} color={INK} mono>
          <tspan>price = 2</tspan>
          <tspan dy={-24} fontSize={34} fill={ID_LIT}>
            difficulty
          </tspan>
        </Txt>
        <Txt x={1020} y={320} size={28} color={NOTE_LIT} opacity={g('doubles')}>
          +1 bit = 2× the work
        </Txt>
      </g>
      {reads}

      {/* ---- one person ---- */}
      {person > 0.01 && (
        <g opacity={person}>
          <Person x={230} y={500} s={1.2} color={GOOD} />
          <Note x={305} y={490} s={1} stamp={1} />
          <Txt x={270} y={424} size={26} color={GOOD}>
            one person: 1 note
          </Txt>
          <Txt x={350} y={484} size={36} anchor="start" weight={800} color={GOOD} opacity={g('sec')}>
            1 second
          </Txt>
          <Txt x={350} y={518} size={24} anchor="start" color={GOOD} weight={600} opacity={g('negl')}>
            negligible
          </Txt>
        </g>
      )}
      {/* ---- the farm ---- */}
      {farm > 0.01 && (
        <g opacity={farm}>
          <rect x={FB.x - 6} y={FB.y - 6} width={FB_W + 12} height={FB_W + 12} rx={8} fill="none" stroke={MINER_LIT} strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />
          {Array.from({ length: FB.n * FB.n }, (_, i) => {
            const u = clamp(tilesFilled - i);
            if (u <= 0) return null;
            return (
              <rect key={i} x={FB.x + (i % FB.n) * FB.pitch} y={FB.y + Math.floor(i / FB.n) * FB.pitch} width={FB.pitch - 4} height={FB.pitch - 4} rx={4} fill={NOTE} opacity={0.35 + 0.6 * u} />
            );
          })}
          <Txt x={FB.x + FB_W / 2} y={FB.y - 24} size={28} color={MINER_LIT}>
            {`spam farm: ${fmt(Math.max(farmN, 0))} notes`}
          </Txt>
          <Txt x={FB.x + FB_W / 2} y={FB.y + FB_W + 34} size={22} color={DIM} weight={500} opacity={1 - g('hours')}>
            an example · 1 tile = 100 notes
          </Txt>
          <g opacity={g('hours')}>
            <Txt x={FB.x + FB_W / 2} y={FB.y + FB_W + 48} size={42} weight={800} color={BAD}>
              ≈ 3 hours
            </Txt>
            <Txt x={FB.x + FB_W / 2} y={FB.y + FB_W + 80} size={24} color={BAD} weight={600} opacity={g('days')}>
              every day, on one machine
            </Txt>
          </g>
          {/* the calendar strip, day after day */}
          {g('days') > 0.01 &&
            Array.from({ length: 7 }, (_, i) => {
              const u = clamp(g('days') * 8 - i);
              return <rect key={i} x={FB.x - 70} y={FB.y + i * 46} width={44} height={38} rx={6} fill={u > 0.5 ? BAD : 'none'} fillOpacity={0.35} stroke={BAD} strokeWidth={2} opacity={u} />;
            })}
          <Txt x={FB.x + FB_W / 2} y={FB.y - 64} size={24} color={BAD} weight={600} opacity={g('ruin')}>
            ruinous
          </Txt>
        </g>
      )}
      {/* the flat price, same for both */}
      {g('flat') > 0.01 && custOp > 0.01 && (
        <g opacity={custOp}>
          <path d={`M${200},${560} L${lerp(200, FB.x + FB_W, g('flat'))},${560}`} stroke={ID_LIT} strokeWidth={3} strokeDasharray="10 6" />
          <Txt x={640} y={550} size={24} color={ID_LIT} weight={600} opacity={seg(g('flat'), 0.5, 1)}>
            same price per note
          </Txt>
        </g>
      )}

      {/* ---- the relay information document ---- */}
      {docOp > 0.01 && (
        <g opacity={docOp}>
          <g transform={`translate(${DOC_X - 500} 0)`}>
          <rect x={500} y={170} width={420} height={250} rx={16} fill={`url(#${P}-sheet)`} stroke={EDGE} strokeWidth={2} />
          <Txt x={710} y={146} size={26} color={INK}>
            relay information document
          </Txt>
          <Txt x={528} y={220} size={24} anchor="start" mono color={DIM} halo={false}>
            {'{'}
          </Txt>
          <Txt x={552} y={262} size={24} anchor="start" mono color={INK} halo={false} opacity={g('limit')}>
            {'"limitation": {'}
          </Txt>
          <Txt x={552} y={354} size={24} anchor="start" mono color={DIM} halo={false} opacity={g('limit')}>
            {'}'}
          </Txt>
          <Txt x={528} y={394} size={24} anchor="start" mono color={DIM} halo={false}>
            {'}'}
          </Txt>
          {g('field') > 0.01 && (
            <g opacity={g('field')}>
              <rect x={566} y={281} width={340} height={40} rx={8} fill={NOTE_LIT} opacity={0.16} stroke={NOTE_LIT} strokeWidth={2} />
              <Txt x={580} y={309} size={23} anchor="start" mono weight={700} color={NOTE_LIT} halo={false}>
                <tspan>"min_pow_difficulty": </tspan>
                <tspan fill={RUN}>30</tspan>
              </Txt>
            </g>
          )}
          </g>
          <Txt x={DOC_X + 210} y={456} size={22} color={DIM} weight={500}>
            NIP-11’s example document
          </Txt>
        </g>
      )}
      {doorOp > 0.01 && (
        <g>
          <Gate p={P} x={doorX - 70} y={170} w={140} h={270} price="30" priceSize={68} label="the price on the door" open={doorOpen} opacity={doorOp} />
          {/* crossed-off gatekeepers */}
          {(['no account', 'no review queue', 'no moderator'] as const).map((w, i) => {
            const u = [g('x0'), g('x1'), g('x2')][i];
            if (u <= 0.01 || u >= 1) return null;
            const fly = seg(u, 0.55, 1);
            const x = doorX + 120 + fly * 80;
            const y = 220 + i * 70 - fly * 60;
            const strike = seg(u, 0.2, 0.45);
            return (
              <g key={w} opacity={clamp(u * 6) * (1 - fly)}>
                <Txt x={x} y={y} size={30} anchor="start" color={INK} weight={600}>
                  {w}
                </Txt>
                <line x1={x - 4} y1={y - 10} x2={x - 4 + strike * (w.length * 16)} y2={y - 10} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
              </g>
            );
          })}
          <Txt x={doorX} y={500} size={30} weight={700} color={GOOD} opacity={g('arith')}>
            just arithmetic
          </Txt>
          {/* a note slides through */}
          {pass > 0.01 && pass < 1 && <Note x={lerp(doorX - 260, doorX + 260, smooth(pass))} y={300} s={1.1} opacity={Math.sin(Math.PI * pass) * 1.5} stamp={1} />}
          <Tick x={doorX + 200} y={250} s={1} opacity={pass > 0.6 ? 1 - seg(pass, 0.9, 1) : 0} />
          {/* a speech bubble bounces off */}
          {talk > 0.01 && talk < 1 && (
            <g transform={`translate(${doorX - 90 - 170 * Math.abs(Math.sin(Math.PI * talk * 1.2)) * (talk > 0.45 ? 1 : 0) - (talk < 0.45 ? 170 * (1 - talk / 0.45) : 0)} 250)`} opacity={Math.sin(Math.PI * talk)}>
              <path d="M-40,-28 h80 a14,14 0 0 1 14,14 v28 a14,14 0 0 1 -14,14 h-50 l-14,16 v-16 h-16 a14,14 0 0 1 -14,-14 v-28 a14,14 0 0 1 14,-14 Z" fill={SHEET} stroke={talk > 0.45 ? BAD : INK} strokeWidth={2.5} />
              <circle cx={-16} cy={0} r={4} fill={INK} />
              <circle cx={0} cy={0} r={4} fill={INK} />
              <circle cx={16} cy={0} r={4} fill={INK} />
            </g>
          )}
          <Txt x={doorX} y={140 - 46} size={28} color={ID_LIT} weight={700} opacity={g('oneHash')}>
            check: 1 hash
          </Txt>
        </g>
      )}

      {/* ---- recap ---- */}
      {g('chartOut') > 0.01 && iconsOp > 0.01 && (
        <g opacity={iconsOp}>
          <g opacity={g('chartOut')}>
            <rect x={70} y={150} width={1140} height={320} rx={26} fill={`url(#${P}-sheet)`} stroke={EDGE} strokeWidth={2} />
            <path d={`M140,${290 + Math.sin(t * 1.4) * 4} H1140`} stroke={EDGE} strokeWidth={3} strokeDasharray="10 12" strokeDashoffset={-t * 30} />
            <Txt x={640} y={124} size={32} weight={800} opacity={g('chartOut')}>
              proof of work on nostr
            </Txt>
          </g>
          {(
            [
              ['zero count', ID_LIT],
              ['a loop', NOTE_LIT],
              ['a confession', NOTE_LIT],
              ['hired', MINER_LIT],
            ] as const
          ).map(([w, col], i) => {
            const u = clamp(icons - i);
            if (u <= 0.01) return null;
            const x = 265 + i * 250;
            const y = 290;
            return (
              <g key={w} opacity={u} transform={`translate(${x} ${y}) scale(${1.0 + 0.25 * u})`}>
                <circle r={86} fill={col} fillOpacity={0.14} stroke={col} strokeWidth={4} />
                {i === 0 && (
                  <g>
                    {Array.from({ length: 16 }, (_, j) => (
                      <rect key={j} x={-42 + (j % 4) * 22} y={-42 + Math.floor(j / 4) * 22} width={18} height={18} rx={3} fill={j < 6 ? WELL : `url(#${P}-lit)`} stroke={j < 6 ? ID : 'none'} />
                    ))}
                    <path d="M-45,-45 H43 V-23 H1 V-1 H-45 Z" fill="none" stroke={RUN} strokeWidth={2.5} />
                  </g>
                )}
                {i === 1 && (
                  <g>
                    <circle r={38} fill="none" stroke={NOTE_LIT} strokeWidth={5} strokeDasharray="170 70" transform={`rotate(${t * 90})`} />
                    <path d="M30,-22 l10,14 l-16,2 Z" fill={NOTE_LIT} transform={`rotate(${t * 90})`} />
                  </g>
                )}
                {i === 2 && (
                  <g>
                    <rect x={-50} y={-22} width={100} height={44} rx={8} fill="none" stroke={NOTE_LIT} strokeWidth={3} />
                    <text y={13} textAnchor="middle" fontSize={34} fontFamily={MONO} fontWeight={800} fill={NOTE_LIT}>
                      6
                    </text>
                  </g>
                )}
                {i === 3 && (
                  <g>
                    {[0, 1, 2].map((r) => (
                      <rect key={r} x={-40} y={-36 + r * 26} width={80} height={20} rx={4} fill="#1a1412" stroke={MINER_LIT} strokeWidth={2} />
                    ))}
                  </g>
                )}
                <Txt x={0} y={116} size={28} color={col}>
                  {w}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* ---- the last image ---- */}
      {finalOp > 0.01 && (
        <g opacity={finalOp} transform="translate(640 300) scale(1.18) translate(-640 -300)">
          <Gate p={P} x={570} y={150} w={140} h={290} price="2ᵈ" priceSize={72} label="the price" open={you > 0.45 && you < 0.85 ? Math.sin(Math.PI * (you - 0.45) / 0.4) : 0} />
          {/* the spam stack, held back */}
          {Array.from({ length: 12 }, (_, i) => {
            const u = clamp(g('spam') * 14 - i);
            return <rect key={i} x={300 + (i % 2) * 6} y={430 - i * 24 - 28 * (1 - u)} width={150} height={20} rx={4} fill={SHEET} stroke={NOTE} strokeWidth={2} opacity={u} />;
          })}
          <rect x={470} y={160} width={14} height={280} rx={6} fill={BAD} opacity={g('spam')} />
          <Txt x={380} y={496} size={28} weight={700} color={BAD} opacity={g('spam')}>
            spam pays for every note
          </Txt>
          {/* one person with one note, passing through */}
          {you > 0.01 && (
            <g>
              <Person x={lerp(540, 960, smooth(you))} y={360} s={1.2} color={GOOD} opacity={clamp(you * 4)} />
              <Note x={lerp(590, 1010, smooth(you))} y={340} s={1} stamp={1} opacity={clamp(you * 4)} />
              <Txt x={980} y={460} size={30} weight={700} color={GOOD} opacity={seg(you, 0.7, 1)}>
                you pay for one
              </Txt>
            </g>
          )}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
