// The URL Shortener, chapter 1: a thin write pipe and a ten-times-thicker read pipe fill with requests, a paste is
// weighed, three years of months are stacked, and the monthly flood is cut into four writes and forty reads a second.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  GREEN_LIT,
  Glow,
  INK,
  Label,
  LinkPlate,
  Machine,
  PasteCard,
  RED,
  SOFT,
  Stopwatch,
  TEAL,
  bump,
  clamp01,
  frac,
  lerp,
  mix,
  mono,
  run,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'url-shortener-1';
const D = voice.duration;

// ── the pipes, full size ──
const PX0 = 330;
const PX1 = 930;
const PLEN = PX1 - PX0;
const WY = 215;
const WH = 16; // the write pipe
const RY = 415;
const RH = 160; // ten times thicker: the read pipe
const SPEED = 200; // px a second along a pipe
const TRAVEL = PLEN / SPEED;
const WRITE_RATE = 4; // per second: 10,000,000 / 2,500,000
const READ_RATE = 40; // per second: 100,000,000 / 2,500,000

// compact: the whole pipe group shrinks to a band at the top while the paste is weighed
const CK = 0.52;
const CTX = 640 - 780 * CK;
const CTY = 46 - 150 * CK;

/** deterministic noise for dot k */
const rnd = (k: number) => frac(Math.sin(k * 12.9898 + 78.233) * 43758.5453);

// ── the crowd: ten million users, drawn as a sunflower of dots ──
const CROWD = 300;
const crowd = Array.from({ length: CROWD }, (_, i) => {
  const f = Math.sqrt((i + 0.5) / CROWD);
  const a = i * 2.39996;
  // where it starts: on the box from line 0
  const bx = 640 + (rnd(i * 3 + 1) - 0.5) * 340;
  const by = 300 + (rnd(i * 3 + 2) - 0.5) * 220;
  return { dx: Math.cos(a) * f, dy: Math.sin(a) * f, bx, by };
});
// big in the middle, then small at the left as the source of the pipes
const CROWD_BIG = { x: 640, y: 360, r: 175 };
const CROWD_SMALL = { x: 180, y: 360, r: 112 };

// ── the paste on the scale (bytes drawn to scale: 220 px is 1,000 bytes) ──
const BPX = 220 / 1000;
const CARD = { x: 560, y: 400, w: 170, h: 220 };
const PAN_Y = CARD.y + CARD.h / 2; // 510
const META = [
  { name: 'link', bytes: 7, word: 'seven byte' },
  { name: 'expiration', bytes: 4, word: 'an expiration' },
  { name: 'created', bytes: 5, word: 'timestamp' },
  { name: 'path', bytes: 255, word: 'path' },
];
const BAR_X = [735, 880, 1030, 1170];
const BAR_W = 64;

// ── three years of months ──
const GX0 = 370;
const CELL = 62;
const CGAP = 8;
const GY0 = 300;
const ROWH = 66;
const cellPos = (i: number) => ({ x: GX0 + (i % 12) * (CELL + CGAP), y: GY0 + Math.floor(i / 12) * ROWH });

// ── the read meter ──
const MC = { x: 1080, y: 410, r: 108 };
const MA0 = -130;
const MA1 = 130;
const AVG_A = -35;
const PEAK_A = 104;
const polar = (a: number, r: number) => ({ x: MC.x + Math.sin((a * Math.PI) / 180) * r, y: MC.y - Math.cos((a * Math.PI) / 180) * r });
const arcPath = (a0: number, a1: number, r: number) => {
  const p0 = polar(a0, r);
  const p1 = polar(a1, r);
  return `M${p0.x},${p0.y} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p1.x},${p1.y}`;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: text goes in, a short link comes back
  const box = vis(tl, 'box', 0.05, undefined, 0.6);
  tl.tween(box, 0, { at: voice.on(1, 'box'), dur: 0.6, ease: ease.move });
  const names = tl.channel('names', 0);
  tl.tween(names, 0.5, { at: voice.on(0, 'Pastebin'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(0, 'Bitly'), dur: 0.5, ease: ease.enter });
  tl.tween(names, 0, { at: voice.end(0) + 1.3, dur: 0.5, ease: ease.move });
  const cardIn = vis(tl, 'cardIn', voice.on(0, 'paste'), voice.end(0) + 1.3);
  const cardGo = run(tl, 'cardGo', voice.on(0, 'Text'), 1.0);
  const plateOut = run(tl, 'plateOut', voice.on(0, 'short link') - 0.1, 0.9);
  const plateOff = run(tl, 'plateOff', voice.end(0) + 1.3, 0.5);

  // line 1: the box dissolves into ten million users
  const gather = run(tl, 'gather', voice.on(1, 'box'), voice.on(1, 'users') - voice.on(1, 'box'), ease.move);
  const users = vis(tl, 'users', voice.on(1, 'Ten million'), voice.at(3) - 0.1);
  const crowdMove = run(tl, 'crowdMove', voice.on(2, 'write') - 0.6, 1.0);
  const crowdOff = run(tl, 'crowdOff', voice.at(3) - 0.1, 0.7);

  // line 2: the write lane
  const wGrow = run(tl, 'wGrow', voice.on(2, 'write') - 0.1, 0.9, ease.draw);
  const wLab = vis(tl, 'wLab', voice.on(2, 'ten million'));
  const W_START = voice.on(2, 'ten million');

  // line 3: the read lane, ten to one
  const rGrow = run(tl, 'rGrow', voice.on(3, 'read') - 0.1, 0.9, ease.draw);
  const rLab = vis(tl, 'rLab', voice.on(3, 'one hundred'));
  const R_START = voice.on(3, 'one hundred');
  const tally = run(tl, 'tally', voice.on(3, 'Ten reads'), 1.2, ease.linear);
  const ratio = vis(tl, 'ratio', voice.on(3, 'Ten reads'), voice.at(5) + 0.4);
  const heavy = vis(tl, 'heavy', voice.on(3, 'read-heavy'), voice.at(4), 0.5, 0.5);

  // line 4: weigh a single paste
  const compact = tl.channel('compact', 0);
  tl.tween(compact, 1, { at: voice.at(4), dur: 1.2, ease: ease.move });
  tl.tween(compact, 0, { at: voice.at(6), dur: 1.2, ease: ease.move });
  const weigh = run(tl, 'weigh', voice.on(4, 'weigh'), 1.0, ease.move);
  const pan = vis(tl, 'pan', voice.on(4, 'weigh') + 0.2, voice.at(6), 0.6);
  const content = vis(tl, 'content', voice.on(4, 'One kilobyte'), voice.at(6));
  const sliver = run(tl, 'sliver', voice.on(4, 'whisper'), 0.9);
  const metaLab = vis(tl, 'metaLab', voice.on(4, 'metadata'), voice.on(4, 'About'), 0.5, 0.4);
  const bars = META.map((m, i) => run(tl, `bar${i}`, voice.on(4, m.word) - 0.05, 0.6, ease.pop));
  const snap = run(tl, 'snap', voice.on(4, 'About'), 1.0);
  const sum = vis(tl, 'sum', voice.on(4, 'one point two'), voice.at(6));
  const sumLab = vis(tl, 'sumLab', voice.on(4, 'About') + 0.6, voice.on(5, 'out') + 0.4);

  // line 5: a month, then thirty-six of them
  const tuck = run(tl, 'tuck', voice.at(5), 1.0);
  const pour = run(tl, 'pour', voice.on(5, 'Multiply') + 0.3, voice.on(5, 'twelve') - voice.on(5, 'Multiply') - 0.3, ease.linear);
  const month = run(tl, 'month', voice.on(5, 'twelve'), 0.9);
  const monthLab = vis(tl, 'monthLab', voice.on(5, 'twelve'), voice.at(7) + 0.2);
  const months = run(tl, 'months', voice.on(5, 'Stack'), voice.on(5, 'four hundred') - voice.on(5, 'Stack'), ease.linear);
  const monthsLab = vis(tl, 'monthsLab', voice.on(5, 'three years'), voice.at(6), 0.5, 0.5);
  const total = vis(tl, 'total', voice.on(5, 'four hundred'), voice.at(7) + 0.2);
  const links = vis(tl, 'links', voice.on(5, 'three hundred'), voice.at(7) + 0.2);
  const gridOff = run(tl, 'gridOff', voice.at(6) + 0.1, 1.1);

  // line 6: per second
  const ruler = run(tl, 'ruler', voice.on(6, 'two and a half') - 0.1, 1.1, ease.draw);
  const rulerOff = run(tl, 'rulerOff', voice.end(7) + 0.3, 0.6);
  const chop = run(tl, 'chop', voice.on(6, 'flood'), 0.9, ease.linear);
  const wSec = run(tl, 'wSec', voice.on(6, 'four writes') - 0.05, 0.5);
  const rSec = run(tl, 'rSec', voice.on(6, 'forty') - 0.05, 0.5);

  // line 7: the meter
  const meter = vis(tl, 'meter', voice.on(7, 'averages') - 0.1, voice.end(7) + 0.5, 0.7, 0.6);
  const swing = tl.channel('swing', 0);
  tl.tween(swing, 1, { at: voice.on(7, 'spike'), dur: 0.9, ease: ease.pop });
  const burst = tl.channel('burst', 0);
  tl.tween(burst, 1, { at: voice.on(7, 'popular') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(burst, 0, { at: voice.end(7) + 0.3, dur: 1.2, ease: ease.move });

  // line 8: the brief
  const gauge = vis(tl, 'gauge', voice.on(8, 'modest'), undefined, 0.6);
  const gentle = tl.channel('gentle', 0);
  tl.tween(gentle, 1, { at: voice.on(8, 'gentle'), dur: 0.5, ease: ease.enter });
  tl.tween(gentle, 0, { at: voice.on(8, 'gentle') + 1.4, dur: 0.8, ease: ease.move });
  const watch = vis(tl, 'watch', voice.on(8, 'following') - 0.1, undefined, 0.7);
  const tick = run(tl, 'tick', voice.on(8, 'instant'), 0.6, ease.draw);
  const cheap = vis(tl, 'cheap', voice.on(8, 'reads cheap'), undefined, 0.8);

  return {
    tl, cam, clock, crowdMove, box, names, cardIn, cardGo, plateOut, plateOff, gather, users, crowdOff, wGrow, wLab, W_START,
    rGrow, rLab, R_START, tally, ratio, heavy, compact, weigh, pan, content, sliver, metaLab, bars, snap, sum, sumLab,
    tuck, pour, month, monthLab, months, monthsLab, total, links, gridOff, ruler, rulerOff, chop, wSec, rSec, meter,
    swing, burst, gauge, gentle, watch, tick, cheap,
  };
}
const scene = buildScene();
const BURST_AT = voice.on(7, 'popular') - 0.2;

function Pipe({ y, h, grow, lit, cheap = 0 }: { y: number; h: number; grow: number; lit: number; cheap?: number }) {
  if (grow <= 0.001) return null;
  const x1 = PX0 + PLEN * grow;
  const capR = h / 2;
  const rim = mix('#9fb3d1', GREEN_LIT, cheap);
  return (
    <g>
      <rect x={PX0} y={y - h / 2} width={x1 - PX0} height={h} rx={Math.min(capR, 8)} fill={`url(#${UID}-pipe)`} />
      <rect x={PX0} y={y - h / 2} width={x1 - PX0} height={h} rx={Math.min(capR, 8)} fill={AMBER} opacity={0.07 * lit} />
      <line x1={PX0 + 4} y1={y - h / 2 + 1} x2={x1 - 4} y2={y - h / 2 + 1} stroke={rim} strokeOpacity={0.55 + 0.3 * cheap} strokeWidth={2} />
      <line x1={PX0 + 4} y1={y + h / 2 - 1} x2={x1 - 4} y2={y + h / 2 - 1} stroke={rim} strokeOpacity={0.22 + 0.3 * cheap} strokeWidth={1.5} />
      {h > 40 ? <line x1={PX0 + 10} y1={y - h * 0.32} x2={x1 - 10} y2={y - h * 0.32} stroke="#fff" strokeOpacity={0.05} strokeWidth={h * 0.12} /> : null}
      <ellipse cx={PX0} cy={y} rx={Math.max(3, h * 0.12)} ry={h / 2} fill="#1d2a40" stroke={rim} strokeOpacity={0.5} strokeWidth={1.5} />
      <ellipse cx={x1} cy={y} rx={Math.max(3, h * 0.12)} ry={h / 2} fill="none" stroke={rim} strokeOpacity={0.5} strokeWidth={1.5} />
    </g>
  );
}

/** Dots that left the source at `rate` per second since `start`; (extra) burst dots on top. */
function flowDots(clock: number, start: number, rate: number, y: number, h: number, grow: number, seed: number, burstRate = 0): ReactElement[] {
  const out: ReactElement[] = [];
  if (clock < start || grow <= 0) return out;
  const xEnd = PX0 + PLEN * grow;
  const kMax = Math.floor((clock - start) * rate);
  const kMin = Math.max(0, Math.ceil((clock - start - TRAVEL) * rate));
  const r = h > 40 ? 4.2 : 5.5;
  for (let k = kMin; k <= kMax; k++) {
    const age = clock - (start + k / rate);
    const x = PX0 + age * SPEED;
    if (x > xEnd) continue;
    const yy = h > 40 ? y + (rnd(k + seed) - 0.5) * (h - 18) : y;
    const fade = clamp01(Math.min((x - PX0) / 30, (xEnd - x) / 30));
    out.push(<circle key={`${seed}-${k}`} cx={x} cy={yy} r={r} fill={AMBER} opacity={fade} />);
  }
  if (burstRate > 0 && clock > BURST_AT) {
    const b0 = Math.max(0, Math.ceil((clock - BURST_AT - TRAVEL * 0.6) * 160));
    const b1 = Math.floor((clock - BURST_AT) * 160);
    for (let k = b0; k <= b1; k++) {
      if (rnd(k * 7 + 3) > burstRate) continue;
      const age = clock - (BURST_AT + k / 160);
      const x = PX0 + age * SPEED * 1.65;
      if (x > xEnd) continue;
      const yy = y + (rnd(k * 5 + 11) - 0.5) * (h - 18);
      const fade = clamp01(Math.min((x - PX0) / 30, (xEnd - x) / 30));
      out.push(<circle key={`b-${k}`} cx={x} cy={yy} r={4.2} fill={AMBER_HOT} opacity={fade} />);
    }
  }
  return out;
}
const AMBER_HOT = '#ffd25e';

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const clock = s.get(S.clock);
  const compact = smooth(s.get(S.compact));
  const k = lerp(1, CK, compact);
  const gx = lerp(0, CTX, compact);
  const gy = lerp(0, CTY, compact);

  // ── line 0 ──
  const box = s.get(S.box);
  const gather = s.get(S.gather);
  const cardIn = s.get(S.cardIn);
  const cardGo = s.get(S.cardGo);
  const plateOut = s.get(S.plateOut);
  const plateOff = s.get(S.plateOff);
  const names = s.get(S.names);

  // ── crowd ──
  const crowdOff = s.get(S.crowdOff);
  const users = s.get(S.users);
  const cm = smooth(s.get(S.crowdMove));
  const CC = { x: lerp(CROWD_BIG.x, CROWD_SMALL.x, cm), y: lerp(CROWD_BIG.y, CROWD_SMALL.y, cm), r: lerp(CROWD_BIG.r, CROWD_SMALL.r, cm) };

  // ── pipes ──
  const wGrow = s.get(S.wGrow);
  const rGrow = s.get(S.rGrow);
  const wLab = s.get(S.wLab);
  const rLab = s.get(S.rLab);
  const wSec = s.get(S.wSec);
  const rSec = s.get(S.rSec);
  const tally = s.get(S.tally);
  const ratio = s.get(S.ratio);
  const heavy = s.get(S.heavy);
  const burst = s.get(S.burst);
  const gentle = s.get(S.gentle);
  const cheap = s.get(S.cheap);

  // ── the paste on the scale ──
  const weigh = s.get(S.weigh);
  const pan = s.get(S.pan);
  const content = s.get(S.content);
  const sliver = s.get(S.sliver);
  const metaLab = s.get(S.metaLab);
  const bars = S.bars.map((b) => s.get(b));
  const snap = smooth(s.get(S.snap));
  const sum = s.get(S.sum);
  const sumLab = s.get(S.sumLab);
  const tuck = smooth(s.get(S.tuck));

  // ── months ──
  const pour = s.get(S.pour);
  const month = s.get(S.month);
  const monthLab = s.get(S.monthLab);
  const months = s.get(S.months);
  const monthsLab = s.get(S.monthsLab);
  const total = s.get(S.total);
  const links = s.get(S.links);
  const gridOff = smooth(s.get(S.gridOff));

  // ── per second ──
  const ruler = s.get(S.ruler);
  const rulerOff = s.get(S.rulerOff);
  const chop = s.get(S.chop);
  const meter = s.get(S.meter);
  const swing = s.get(S.swing);
  const gauge = s.get(S.gauge);
  const watch = s.get(S.watch);
  const tick = s.get(S.tick);

  // the card on the scale: from a dot on the compact write pipe, to the centre, then tucked to the left
  const cardFrom = { x: CTX + 560 * CK, y: CTY + WY * CK };
  const cw = weigh < 1 ? lerp(10, CARD.w, smooth(weigh)) : lerp(CARD.w, 80, tuck);
  const chh = weigh < 1 ? lerp(10, CARD.h, smooth(weigh)) : lerp(CARD.h, (CARD.h * 80) / CARD.w, tuck);
  const cScale = cw / CARD.w;
  const cx = weigh < 1 ? lerp(cardFrom.x, CARD.x, smooth(weigh)) : lerp(CARD.x, 185, tuck);
  const panY = lerp(PAN_Y, 450, tuck);
  const cy = weigh < 1 ? lerp(cardFrom.y, CARD.y, smooth(weigh)) : panY - chh / 2;
  const cardOp = (weigh > 0.01 ? 1 : 0) * (1 - gridOff);
  // the metadata on top of the card once it snaps
  const metaStackH = META.reduce((a, m) => a + m.bytes * BPX, 0) * cScale;

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs uid={UID}>
        <linearGradient id={`${UID}-pipe`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2c44" />
          <stop offset="0.5" stopColor="#0f1626" />
          <stop offset="1" stopColor="#182238" />
        </linearGradient>
        <linearGradient id={`${UID}-tank`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c9d3e0" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </CastDefs>
      <Glow uid={UID} kind="gWhite" x={640} y={330} r={620} />

      {/* ── line 0: the service ── */}
      {box > 0.01 ? (
        <g>
          <Machine uid={UID} x={640} y={300} w={360} h={230} opacity={box * (1 - smooth(gather * 3))}>
            <rect x={520} y={300} width={240} height={24} rx={12} fill="#0a0f1a" stroke="#6b7fa3" strokeOpacity={0.6} />
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={545 + i * 24} cy={240} r={7} fill={i === 0 ? GREEN_LIT : '#3a4a66'} opacity={i === 0 ? 0.6 + 0.4 * bump(frac(clock * 0.8)) : 1} />
            ))}
          </Machine>
          {/* two separate examples: a paste service and a link shortener */}
          <g opacity={clamp01(names * 2) * box * (1 - smooth(gather * 3))}>
            <PasteCard uid={UID} x={418} y={462} w={26} h={34} tag={false} lines={3} />
            <Label x={530} y={462} text="Pastebin" size={36} color={SOFT} />
          </g>
          <Label x={652} y={462} text="or" size={28} color={SOFT} weight={500} opacity={clamp01(names * 2 - 1) * box * (1 - smooth(gather * 3))} />
          <g opacity={clamp01(names * 2 - 1) * box * (1 - smooth(gather * 3))}>
            <LinkPlate uid={UID} x={720} y={462} slot={8} chars="       " glow={0} />
            <Label x={804} y={462} text="Bitly" size={36} color={SOFT} />
          </g>
        </g>
      ) : null}
      <PasteCard uid={UID} x={lerp(220, 600, smooth(cardGo)) + Math.sin(clock * 1.3) * 3 * (1 - cardGo)} y={300 + Math.cos(clock * 1.1) * 4 * (1 - cardGo)} w={lerp(150, 80, smooth(cardGo))} h={lerp(190, 100, smooth(cardGo))} opacity={cardIn * (1 - clamp01((cardGo - 0.75) * 4))} rot={lerp(-6, 0, smooth(cardGo))} />
      <LinkPlate uid={UID} x={lerp(720, 1030, smooth(plateOut))} y={300} slot={lerp(14, 42, smooth(plateOut))} opacity={clamp01(plateOut * 3) * (1 - plateOff)} />
      <Label x={1030} y={372} text="an example link" size={28} color={GREEN_LIT} weight={500} opacity={clamp01(plateOut * 2 - 1) * (1 - plateOff)} />

      {/* ── line 1: the crowd ── */}
      {gather > 0.001 && crowdOff < 0.999 ? (
        <g opacity={1 - crowdOff}>
          {crowd.map((p, i) => {
            const u = smooth(stag(gather, i, CROWD, 60) * 1);
            const rot = clock * 0.06;
            const ddx = p.dx * Math.cos(rot) - p.dy * Math.sin(rot);
            const ddy = p.dx * Math.sin(rot) + p.dy * Math.cos(rot);
            const x = lerp(p.bx, CC.x + ddx * CC.r, u);
            const y = lerp(p.by, CC.y + ddy * CC.r * 0.95, u) - bump(u) * 40;
            const emit = wGrow > 0.5 && rnd(i * 13) < 0.07 ? 0.5 + 0.5 * bump(frac(clock * 0.6 + rnd(i))) : 0;
            // a person: a head and a pair of shoulders
            const k = lerp(1, 0.68, cm) * lerp(0.7, 1, u);
            return (
              <g key={i} fill={mix('#c3cfe2', AMBER, emit)} opacity={0.35 + 0.6 * u}>
                <circle cx={x} cy={y - 4.2 * k} r={3.3 * k} />
                <path d={`M${x - 5.6 * k},${y + 6 * k} Q${x - 5.6 * k},${y - 0.4 * k} ${x},${y - 0.4 * k} Q${x + 5.6 * k},${y - 0.4 * k} ${x + 5.6 * k},${y + 6 * k} Z`} />
              </g>
            );
          })}
        </g>
      ) : null}
      <Label x={lerp(470, 60, cm)} y={lerp(122, 100, cm)} text="10,000,000" size={lerp(72, 60, cm)} family={mono} weight={700} anchor="start" opacity={users} />
      <Label x={lerp(915, 432, cm)} y={lerp(126, 104, cm)} text="users" size={lerp(40, 36, cm)} color={SOFT} anchor="start" opacity={users} />

      {/* ── the pipes (shrink to a band at the top while the paste is weighed) ── */}
      <g transform={`translate(${gx}, ${gy}) scale(${k})`}>
        <Pipe y={WY} h={WH} grow={wGrow} lit={wLab} />
        <Pipe y={RY} h={RH} grow={rGrow} lit={rLab} cheap={cheap} />
        {gentle > 0.01 ? <rect x={PX0 - 6} y={WY - 16} width={PLEN + 12} height={32} rx={16} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={gentle} /> : null}
        {flowDots(clock, S.W_START, WRITE_RATE, WY, WH, wGrow, 0)}
        {flowDots(clock, S.R_START, READ_RATE, RY, RH, rGrow, 5000, burst)}
        {/* chop: the month cut into seconds */}
        {chop > 0.001 && chop < 0.999
          ? Array.from({ length: 13 }, (_, i) => {
              const x = PX0 + (i / 12) * PLEN;
              return <line key={i} x1={x} y1={100} x2={x} y2={lerp(100, RY + RH / 2 + 8, smooth(chop * 1.6))} stroke={INK} strokeOpacity={0.55 * bump(chop)} strokeWidth={2} />;
            })
          : null}

        {/* labels: monthly, then per second, same size */}
        <g opacity={wLab * (1 - wSec)}>
          <Label x={PX0} y={172} text="writes" size={40} anchor="start" color={SOFT} />
          <Label x={PX0 + 130} y={172} text="10,000,000 / month" size={40} family={mono} anchor="start" weight={700} />
        </g>
        <Label x={PX0} y={172} text="4 writes / second" size={40} anchor="start" weight={700} opacity={wSec} />
        <g opacity={rLab * (1 - rSec)}>
          <Label x={PX0} y={300} text="reads" size={40} anchor="start" color={SOFT} />
          <Label x={PX0 + 118} y={300} text="100,000,000 / month" size={40} family={mono} anchor="start" weight={700} />
        </g>
        <Label x={PX0} y={300} text="40 reads / second" size={40} anchor="start" weight={700} opacity={rSec} />

        {/* ten to one */}
        {ratio > 0.01 ? (
          <g opacity={ratio}>
            <circle cx={952} cy={WY} r={7} fill={AMBER} opacity={clamp01(tally * 8)} />
            {Array.from({ length: 10 }, (_, i) => (
              <circle key={i} cx={952} cy={RY - 68 + i * 15.1} r={5.5} fill={AMBER} opacity={stag(tally, i, 10, 1)} />
            ))}
            <Label x={1100} y={300} text="10 : 1" size={80} family={mono} weight={700} />
          </g>
        ) : null}
        <Label x={1100} y={372} text="read-heavy" size={40} color={AMBER} weight={700} opacity={heavy} />
      </g>

      {/* ── line 4: the scale ── */}
      {pan > 0.01 ? (
        <g opacity={pan * (1 - gridOff)}>
          <rect x={lerp(420, 110, tuck)} y={panY} width={lerp(800, 150, tuck) * clamp01(pan * 1.2)} height={10} rx={5} fill="#7d8ca6" />
          <path d={`M${lerp(640, 185, tuck) - 26},${panY + 50 * lerp(1, 0.5, tuck)} L${lerp(640, 185, tuck)},${panY + 10} L${lerp(640, 185, tuck) + 26},${panY + 50 * lerp(1, 0.5, tuck)} Z`} fill="#55627a" />
        </g>
      ) : null}
      {cardOp > 0.01 ? (
        <g opacity={cardOp}>
          <PasteCard uid={UID} x={cx} y={cy} w={cw} h={chh} tag={weigh > 0.9 && cScale > 0.9 && snap < 0.05} lines={7} />
          {/* the sliver of metadata peeling off and back */}
          {sliver > 0.001 && snap < 0.999 ? (
            <rect x={lerp(cx - cw / 2, 720, smooth(sliver))} y={lerp(cy - chh / 2 - 6, PAN_Y - 8, smooth(sliver))} width={lerp(cw, 470, smooth(sliver))} height={6} rx={3} fill={TEAL} opacity={1 - snap} />
          ) : null}
          {snap > 0.001
            ? (() => {
                let top = cy - chh / 2;
                return META.slice()
                  .reverse()
                  .map((m) => {
                    const h = Math.max(2, m.bytes * BPX * cScale);
                    top -= h;
                    return <rect key={m.name} x={cx - cw / 2} y={top} width={cw} height={h} fill={TEAL} stroke="#0b3b36" strokeWidth={0.6} opacity={snap} />;
                  });
              })()
            : null}
        </g>
      ) : null}
      <Label x={lerp(CARD.x - CARD.w / 2 - 24, 185, tuck)} y={lerp(CARD.y, 450 + 34, tuck)} text={'1 KB content'} size={30} anchor={tuck > 0.5 ? 'middle' : 'end'} opacity={content * (1 - clamp01(tuck * 3))} />
      {META.map((m, i) => {
        const b = bars[i];
        if (b <= 0.01 || snap > 0.999) return null;
        const h = Math.max(2, m.bytes * BPX);
        const fromX = cx;
        const fromY = cy - chh / 2;
        const x = lerp(BAR_X[i], fromX, snap);
        const yTop = lerp(PAN_Y - h * clamp01(b), fromY - metaStackH, snap);
        return (
          <g key={m.name} opacity={1 - snap}>
            <rect x={x - BAR_W / 2} y={yTop} width={BAR_W} height={h * clamp01(b)} fill={TEAL} />
            <rect x={x - BAR_W / 2} y={PAN_Y - 3} width={BAR_W} height={3} fill={TEAL} />
            <Label x={x} y={PAN_Y - h - 26} text={m.name === 'path' ? 'path ≤ 255' : `${m.name} ${m.bytes}`} size={28} opacity={clamp01(b * 2)} />
          </g>
        );
      })}
      <Label x={950} y={385} text="metadata, in bytes" size={28} color={TEAL} weight={600} opacity={metaLab} />
      <Label x={950} y={300} text="metadata: 7 + 4 + 5 + 255 bytes" size={28} color={TEAL} weight={600} opacity={sumLab} />
      <g opacity={sum * (1 - clamp01(tuck * 1.5))}>
        <Label x={950} y={410} text="≈ 1.27 KB" size={92} family={mono} weight={700} />
        <Label x={950} y={478} text="per paste, at most" size={32} color={SOFT} />
      </g>
      <Label x={185} y={512} text="≤ 1.27 KB / paste" size={30} weight={700} opacity={sum * clamp01(tuck * 2 - 1) * (1 - gridOff)} />

      {/* ── line 5: months ── */}
      {pour > 0.001 && pour < 0.999
        ? Array.from({ length: 7 }, (_, i) => {
            const u = clamp01(pour * 1.6 - i * 0.1);
            if (u <= 0 || u >= 1) return null;
            const to = cellPos(0);
            return <PasteCard key={i} uid={UID} x={lerp(185, to.x + CELL / 2, smooth(u))} y={lerp(380, to.y + CELL / 2, smooth(u)) - bump(u) * 70} w={lerp(60, 26, u)} h={lerp(80, 34, u)} tag={false} lines={3} opacity={1 - u * 0.3} />;
          })
        : null}
      {month > 0.001 && gridOff < 0.999
        ? Array.from({ length: 36 }, (_, i) => {
            const fill = i === 0 ? smooth(month) : smooth(stag(months, i - 1, 35, 1.5));
            if (fill <= 0.001 && i > 0) return null;
            const p = cellPos(i);
            const to = { x: 120, y: 410 };
            const u = gridOff;
            const x = lerp(p.x, to.x, u);
            const y = lerp(p.y, to.y, u);
            const sc = lerp(1, 0.2, u);
            const w = CELL * sc;
            return (
              <g key={i} opacity={1 - u}>
                <rect x={x} y={y} width={w} height={w} rx={6} fill="#0f1626" stroke="#8090ad" strokeOpacity={0.6} strokeWidth={1.5} />
                <rect x={x + 3} y={y + 3 + (w - 6) * (1 - fill)} width={w - 6} height={(w - 6) * fill} rx={4} fill={`url(#${UID}-tank)`} opacity={0.92} />
                {fill > 0.5 && sc > 0.6
                  ? [0.3, 0.5, 0.7].map((f) => <rect key={f} x={x + 10} y={y + w * f} width={w - 20 - (f === 0.7 ? 14 : 0)} height={3} rx={1.5} fill="#8a97ab" />)
                  : null}
              </g>
            );
          })
        : null}
      {/* the month and the three years, labelled; they move to the left when the pipes come back */}
      <Label x={lerp(GX0, 60, gridOff)} y={lerp(262, 360, gridOff)} text="12.7 GB / month" size={lerp(40, 28, gridOff)} family={mono} weight={700} anchor="start" opacity={monthLab} />
      <Label x={GX0 + 12 * (CELL + CGAP) - CGAP} y={262} text="36 months" size={32} color={SOFT} anchor="end" opacity={monthsLab} />
      <Label x={lerp(GX0, 60, gridOff)} y={lerp(538, 412, gridOff)} text="≈ 450 GB" size={lerp(60, 44, gridOff)} family={mono} weight={700} anchor="start" opacity={total} />
      <Label x={lerp(GX0 + 12 * (CELL + CGAP) - CGAP, 60, gridOff)} y={lerp(538, 458, gridOff)} text="360,000,000 links" size={lerp(40, 26, gridOff)} anchor={gridOff > 0.5 ? 'start' : 'end'} weight={700} opacity={links} />

      {/* ── line 6: the ruler of seconds ── */}
      {ruler > 0.001 && rulerOff < 0.999 ? (
        <g opacity={1 - rulerOff}>
          <rect x={PX0} y={92} width={PLEN * ruler} height={14} rx={3} fill="#1a2438" stroke="#8090ad" strokeOpacity={0.6} />
          {Array.from({ length: 121 }, (_, i) => {
            const x = PX0 + (i / 120) * PLEN;
            if (x > PX0 + PLEN * ruler) return null;
            const tall = i % 10 === 0 ? 14 : 6;
            return <line key={i} x1={x} y1={106} x2={x} y2={106 - tall} stroke={INK} strokeOpacity={0.6} strokeWidth={1} />;
          })}
          <Label x={PX0 + PLEN / 2} y={62} text="2.5 million seconds / month" size={32} weight={600} opacity={clamp01(ruler * 2 - 0.6)} />
        </g>
      ) : null}

      {/* ── line 7: the read meter ── */}
      {meter > 0.01 ? (
        <g opacity={meter}>
          <path d={`M${PX1},${RY} L${MC.x - MC.r},${RY}`} stroke="#2a3650" strokeWidth={22} />
          <circle cx={MC.x} cy={MC.y} r={MC.r + 14} fill="#0c1220" stroke="#5c6c8a" strokeWidth={3} />
          <path d={arcPath(MA0, MA1, MC.r - 8)} fill="none" stroke="#33415c" strokeWidth={14} />
          <path d={arcPath(50, MA1, MC.r - 8)} fill="none" stroke={RED} strokeWidth={14} opacity={0.85} />
          {Array.from({ length: 14 }, (_, i) => {
            const a = MA0 + (i / 13) * (MA1 - MA0);
            const p0 = polar(a, MC.r - 22);
            const p1 = polar(a, MC.r - 32);
            return <line key={i} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />;
          })}
          {(() => {
            const p0 = polar(AVG_A, MC.r - 2);
            const p1 = polar(AVG_A, MC.r + 22);
            return <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={INK} strokeWidth={4} />;
          })()}
          <Label x={polar(AVG_A, MC.r + 50).x - 20} y={polar(AVG_A, MC.r + 50).y - 6} text="40 average" size={30} weight={700} />
          {(() => {
            const a = lerp(AVG_A, PEAK_A, swing) + Math.sin(clock * 9) * (2 + 4 * burst);
            const tip = polar(a, MC.r - 24);
            return (
              <g>
                <line x1={MC.x} y1={MC.y} x2={tip.x} y2={tip.y} stroke={mix('#ffffff', RED, swing)} strokeWidth={6} strokeLinecap="round" />
                <circle cx={MC.x} cy={MC.y} r={11} fill={INK} />
                {swing > 0.3 ? <Glow uid={UID} kind="gRed" x={tip.x} y={tip.y} r={50} opacity={swing} /> : null}
              </g>
            );
          })()}
          <Label x={MC.x + 4} y={MC.y + 62} text="peak" size={34} color={RED} weight={800} opacity={clamp01(swing * 2 - 0.6)} />
        </g>
      ) : null}

      {/* ── line 8: the brief ── */}
      {gauge > 0.01 ? (
        <g opacity={gauge}>
          <rect x={110} y={262} width={110} height={110} rx={10} fill="#0f1626" stroke="#8090ad" strokeOpacity={0.7} strokeWidth={2} />
          <rect x={116} y={268 + 98 * (1 - smooth(gauge))} width={98} height={98 * smooth(gauge)} rx={6} fill={`url(#${UID}-tank)`} opacity={0.92} />
          {[0.3, 0.45, 0.6, 0.75].map((f) => (
            <rect key={f} x={128} y={262 + 110 * f} width={f === 0.75 ? 50 : 74} height={4} rx={2} fill="#8a97ab" opacity={clamp01(smooth(gauge) * 1.4 - (1 - f))} />
          ))}
          <Label x={165} y={408} text="12.7 GB / month" size={28} family={mono} weight={700} />
        </g>
      ) : null}
      <Stopwatch uid={UID} x={1085} y={410} r={84} opacity={watch} sweep={clock * 0.5} tick={tick} />
      <Label x={1085} y={232} text="following a link" size={30} color={GREEN_LIT} weight={700} opacity={watch} />
      <Label x={1085} y={268} text="should be fast" size={30} color={GREEN_LIT} weight={700} opacity={watch} />
    </Camera>
  );
}

export const vizScene = () => scene;
