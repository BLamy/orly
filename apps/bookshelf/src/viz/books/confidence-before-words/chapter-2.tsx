// Confidence Before Words, chapter 2: the score dial unrolls into a rail from 0 to 1, three thresholds cut it into four
// bands, the marker visits each band and lights its route, a lens shows that exactly 0.55 goes to retrieval.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER, Backdrop, CHIP_Y, CastDefs, DIAL, DIM, EmptySlot, GOLD, GREEN, Gate, INK, Label, Marker, Padlock, PageIcon,
  QUESTION, QuestionPill, RAIL, RED, ROUTES, RouteChip, SKY, SLATE, THRESHOLDS, Tick, Track, VIOLET, clamp01, lerp,
  life, pr, stag, trackPt,
} from './cast';
import type { Band, TrackGeom } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'confidence-before-words-2';
const on = voice.on;

const T = {
  threshold: on(0, 'threshold'),
  one: on(0, 'One'),
  selects: on(0, 'selects'),
  l1: voice.at(1),
  z75: on(1, 'zero'),
  stays: on(1, 'stays'),
  local: on(1, 'local'),
  highest: on(1, 'highest-confidence'),
  l2: voice.at(2),
  z55: on(2, 'zero'),
  upTo2: on(2, 'zero#2'),
  retrieval: on(2, 'retrieval-augmented'),
  bringing: on(2, 'bringing'),
  l3: voice.at(3),
  z35: on(3, 'zero'),
  up3: on(3, 'up'),
  escalates: on(3, 'escalates'),
  l4: voice.at(4),
  below: on(4, 'Below'),
  sends: on(4, 'sends'),
  human: on(4, 'human'),
  still: on(4, 'still'),
  l5: voice.at(5),
  boundary: on(5, 'boundary'),
  exactly: on(5, 'exactly'),
  fivefive: on(5, 'five#2'),
  enters: on(5, 'enters'),
  because: on(5, 'because'),
  lower: on(5, 'lower'),
  l6: voice.at(6),
  fixed: on(6, 'fixed'),
  validation: on(6, 'validation'),
  aNew: on(6, 'A'),
  different: on(6, 'different'),
  domain: on(6, 'domain'),
  calibration: on(6, 'calibration'),
  l7: voice.at(7),
  chooses: on(7, 'chooses'),
  spend: on(7, 'spend'),
  none: on(7, 'None'),
  guarantees: on(7, 'guarantees'),
  l8: voice.at(8),
  process: on(8, 'process'),
  estimate: on(8, 'estimate'),
  choose: on(8, 'choose'),
};
const ARRIVE = T.fivefive + 0.05; // the marker reaches exactly 0.55

// ── the marker's journey ─────────────────────────────────────────────────
const MOVES: { at: number; to: number; dur: number }[] = [
  { at: T.stays, to: 0.86, dur: 0.9 },
  { at: T.upTo2, to: 0.579, dur: 1.0 },
  { at: T.up3, to: 0.45, dur: 1.0 },
  { at: T.sends, to: 0.15, dur: 1.1 },
  { at: T.boundary, to: 0.549, dur: 1.0 },
  { at: T.exactly, to: 0.55, dur: ARRIVE - T.exactly },
  { at: T.l6, to: 0.579, dur: 0.8 },
];
const markerU = (t: number) => {
  let v = 0.579;
  for (const m of MOVES) v = lerp(v, m.to, pr(t, m.at, m.dur));
  return v;
};
// the question the marker stands for, and what is printed over it
const EXAMPLE = 'an example question';
const PILLS: { at: number; text: string }[] = [
  { at: 0, text: QUESTION },
  { at: T.stays, text: 'explain machine learning' },
  { at: T.upTo2, text: QUESTION },
  { at: T.up3, text: EXAMPLE },
  { at: T.sends, text: 'what is my personal email address' },
  { at: T.boundary, text: EXAMPLE },
  { at: T.l6, text: QUESTION },
];
const READS: { at: number; text: string; sub?: string }[] = [
  { at: 0, text: '0.579', sub: 'paper-reported' },
  { at: T.stays, text: 'above 0.80', sub: 'paper-reported' },
  { at: T.upTo2, text: '0.579', sub: 'paper-reported' },
  { at: T.up3, text: '', sub: 'an example' },
  { at: T.sends, text: 'below 0.20', sub: 'paper-reported' },
  { at: T.boundary, text: '' },
  { at: T.l6, text: '0.579', sub: 'paper-reported' },
];
const current = <X extends { at: number }>(list: X[], t: number): X => {
  let c = list[0];
  for (const x of list) if (t >= x.at) c = x;
  return c;
};
/** 0 at a change, 1 a moment away from it */
const flip = (list: { at: number }[], t: number, w = 0.18) => {
  let k = 1;
  for (const x of list) if (x.at > 0) k = Math.min(k, clamp01(Math.abs(t - x.at) / w));
  return k;
};

// which chip is lit, and how strongly
const LIGHTS: { i: number; a: number; b: number }[] = [
  { i: 3, a: T.local, b: T.l2 },
  { i: 2, a: T.retrieval, b: T.l3 },
  { i: 1, a: T.escalates, b: T.l4 },
  { i: 0, a: T.human, b: T.l5 },
  { i: 1, a: T.boundary + 0.6, b: ARRIVE },
  { i: 2, a: ARRIVE, b: Infinity },
];
const chipLit = (i: number, t: number) => {
  let v = 0;
  for (const l of LIGHTS) if (l.i === i) v = Math.max(v, Math.min(pr(t, l.a, 0.35, ease.enter), 1 - pr(t, l.b, 0.35)));
  return v;
};

// lens geometry
const LENS = { x: 690, y: 198, r: 104, lo: 0.548, hi: 0.552 };
const lensX = (u: number) => LENS.x + ((u - 0.55) / (LENS.hi - LENS.lo)) * LENS.r * 1.9;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const out: ReactNode[] = [];
  const m = pr(t, T.threshold, 1.4);
  const g: TrackGeom = { m, ...DIAL, ...RAIL };
  const u = markerU(t);
  const [mx, my] = trackPt(g, u);

  // bands: each lights on its line, then rests at half strength
  const lensK = pr(t, T.l5, 0.5) * (1 - pr(t, T.l6, 0.6));
  const bandO = (a: number, next: number) => {
    const on1 = pr(t, a, 0.6, ease.enter);
    const rest = lerp(1, 0.42, pr(t, next, 0.6));
    return on1 * lerp(rest, 0.55, lensK);
  };
  const lensOpen = pr(t, T.l5, 0.6, ease.enter) * (1 - pr(t, T.l6, 0.6));
  const bands: Band[] = [
    { lo: 0, hi: 0.35, color: RED, o: bandO(T.below, T.l5) },
    { lo: 0.35, hi: 0.55, color: VIOLET, o: bandO(T.z35, T.l4) },
    { lo: 0.55, hi: 0.75, color: AMBER, o: bandO(T.z55, T.l3) },
    { lo: 0.75, hi: 1, color: GREEN, o: bandO(T.z75, T.l2) },
  ];
  // in the final line, the retrieval band comes back to full strength as the route is chosen
  const finalPick = pr(t, T.choose, 0.6, ease.enter);
  bands[2].o = Math.max(bands[2].o, finalPick);
  const shimmer = 0.5 + 0.5 * Math.sin(t * 1.6);
  out.push(<Track key="track" g={g} bands={bands} width={lerp(24, 26, m)} glow={0.25 + 0.2 * shimmer} />);

  // line 7: a light sweeps the rail from the confident end to the doubtful end
  const sweep = pr(t, T.chooses, 1.8, ease.move);
  if (sweep > 0 && sweep < 1) {
    const [sx, sy] = trackPt(g, 1 - sweep);
    out.push(<circle key="sweep" cx={sx} cy={sy} r={46} fill={`url(#${ID}-goldglow)`} opacity={Math.sin(sweep * Math.PI)} />);
  }

  // the dial's faint thresholds from chapter 1, fading as it unrolls
  const oldTicks = 0.55 * (1 - pr(t, T.threshold, 0.8));
  THRESHOLDS.forEach((v, i) => out.push(<Tick key={`old${i}`} g={g} u={v} label={v.toFixed(2)} opacity={oldTicks} labelSide={1} size={22} color={DIM} len={24} />));
  // ends of the rail
  const endsO = pr(t, T.threshold + 1.0, 0.6, ease.enter);
  out.push(<Label key="e0" x={RAIL.x0 - 44} y={RAIL.ry} size={30} color={DIM} weight={700} opacity={endsO}>0</Label>);
  out.push(<Label key="e1" x={RAIL.x1 + 44} y={RAIL.ry} size={30} color={DIM} weight={700} opacity={endsO}>1</Label>);
  // thresholds, each drawn on its line
  const tickAt = [T.z35, T.z55, T.z75];
  THRESHOLDS.forEach((v, i) => {
    const o = pr(t, tickAt[i], 0.5, ease.enter);
    const wob = t > T.domain && t < T.l7 ? Math.sin((t - T.domain) * 9 + i) * 3 * (1 - pr(t, T.l7 - 0.6, 0.6)) : 0;
    out.push(
      <g key={`tk${i}`} transform={`translate(${wob} 0)`}>
        <Tick g={g} u={v} label={v.toFixed(2)} opacity={o} labelSide={-1} size={28} len={24} />
      </g>,
    );
  });

  // range labels above each band, on its own line
  const ranges = [
    { text: 'below 0.35', u: 0.175, a: T.below, b: T.l5 },
    { text: '0.35 to below 0.55', u: 0.45, a: T.z35, b: T.l4 },
    { text: '0.55 to below 0.75', u: 0.65, a: T.z55, b: T.l3 },
    { text: '0.75 and above', u: 0.875, a: T.z75, b: T.l2 },
  ];
  ranges.forEach((r, i) => {
    const o = life(t, r.a + 0.2, r.b, 0.5, 0.4);
    const [x] = trackPt(g, r.u);
    out.push(<Label key={`rg${i}`} x={x} y={RAIL.ry - 44} size={24} color={[RED, VIOLET, AMBER, GREEN][i]} weight={700} opacity={o}>{r.text}</Label>);
  });

  // ── route chips ──────────────────────────────────────────────────────
  const chipsIn = pr(t, T.one, 1.0, ease.linear);
  // the thin lines from the marker to every route
  const fan = life(t, T.selects, T.l1 + 0.3, 0.6, 0.5);
  ROUTES.forEach((r, i) => {
    const appear = stag(chipsIn, i, 4, 1.5);
    const lit = chipLit(i, t);
    if (fan > 0.01) {
      const d = pr(t, T.selects + i * 0.12, 0.5, ease.draw);
      out.push(<line key={`fan${i}`} x1={mx} y1={my + 16} x2={lerp(mx, r.x, d)} y2={lerp(my + 16, CHIP_Y - r.h / 2 - 4, d)} stroke={INK} strokeWidth={2} opacity={0.5 * fan} strokeDasharray="3 7" />);
    }
    if (lit > 0.01) {
      // the chosen route: a lit path from the marker down to its chip
      const y0 = my + 18;
      const y1 = CHIP_Y - r.h / 2 - 4;
      out.push(
        <g key={`path${i}`} opacity={lit}>
          <line x1={mx} y1={y0} x2={r.x} y2={y1} stroke={r.color} strokeWidth={5} strokeLinecap="round" opacity={0.75} />
          <line x1={mx} y1={y0} x2={r.x} y2={y1} stroke="#ffffff" strokeWidth={2} strokeDasharray="3 12" strokeDashoffset={-t * 36} opacity={0.7} />
        </g>,
      );
    }
    out.push(<RouteChip key={`chip${i}`} r={r} appear={appear} lit={lit} />);
  });

  // glosses under the chips
  const gloss = (i: number, a: string, b: string, from: number, to: number) => {
    const o = life(t, from, to, 0.5, 0.4);
    const r = ROUTES[i];
    return (
      <g key={`gl${i}`}>
        <Label x={r.x} y={CHIP_Y + r.h / 2 + 22} size={22} color={INK} opacity={o} weight={600}>{a}</Label>
        {b && <Label x={r.x} y={CHIP_Y + r.h / 2 + 48} size={22} color={INK} opacity={o} weight={600}>{b}</Label>}
      </g>
    );
  };
  out.push(gloss(3, 'answers by itself', '', T.local, T.l2 + 0.6));
  out.push(gloss(2, 'look it up in outside', 'documents first', T.bringing, T.l3 + 0.8));
  out.push(gloss(1, 'a bigger model', 'answers instead', T.escalates + 0.4, T.l4 + 0.9));

  // documents sliding into the retrieval chip
  const docs = pr(t, T.bringing, 1.1, ease.move);
  const docsO = life(t, T.bringing, T.l3, 0.3, 0.4);
  if (docsO > 0.01) {
    const r = ROUTES[2];
    for (let k = 0; k < 3; k++) {
      const p = stag(docs, k, 3, 1.5);
      const x = lerp(r.x + 230 + k * 26, r.x + 70 + k * 8, p);
      const y = lerp(CHIP_Y - 90 - k * 10, CHIP_Y - 8, p);
      out.push(
        <g key={`doc${k}`} opacity={docsO * (p > 0 ? 1 : 0.6)}>
          <rect x={x - 16} y={y - 20} width={32} height={40} rx={4} fill="#1f2937" stroke={AMBER} strokeWidth={2} />
          <PageIcon x={x} y={y} s={0.8} color={AMBER} />
        </g>,
      );
    }
  }
  // the question hops into the bigger model
  const hop = pr(t, T.escalates + 0.2, 0.9, ease.move);
  const hopO = life(t, T.escalates + 0.2, T.l4, 0.2, 0.4) * (1 - pr(t, T.escalates + 1.0, 0.3));
  if (hopO > 0.01) {
    const r = ROUTES[1];
    const x = lerp(mx, r.x, hop);
    const y = lerp(my, CHIP_Y, hop) - Math.sin(hop * Math.PI) * 80;
    out.push(<circle key="hop" cx={x} cy={y} r={lerp(16, 8, hop)} fill={SKY} opacity={hopO} />);
  }
  // human review: the desk that still has to exist
  const deskO = life(t, T.still, T.l5 + 0.8, 0.5, 0.4);
  if (deskO > 0.01) {
    const r = ROUTES[0];
    const y = CHIP_Y + r.h / 2 + 36;
    out.push(
      <g key="desk" opacity={deskO}>
        <EmptySlot x={r.x - 40} y={y} w={96} h={48} color={RED} size={30} />
        <Label x={r.x + 20} y={y} size={24} color={INK} anchor="start" weight={700}>needs a real review process</Label>
      </g>,
    );
  }

  // ── the question pill and the readout over the marker ───────────────
  const pill = current(PILLS, t);
  const pk = flip(PILLS, t);
  const pillO = 1;
  out.push(
    <g key="pill" transform={`translate(640 62) scale(1 ${Math.max(0.02, pk)}) translate(-640 -62)`}>
      <QuestionPill x={640} y={62} text={pill.text} opacity={pillO} glow={pr(t, T.process, 0.3) * (1 - pr(t, T.process + 0.9, 0.5))} />
    </g>,
  );

  // readout: big inside the dial at first, then riding above the marker
  const rd = current(READS, t);
  const rk = flip(READS, t, 0.15);
  const lensHide = 1 - lensOpen;
  const rx = Math.max(170, Math.min(1110, mx));
  const ry = lerp(DIAL.dcy - 70, RAIL.ry - 92, m);
  const rsize = lerp(100, 46, m);
  const rangeUp = ranges.some((r) => t > r.a + 0.2 && t < r.b + 0.4) ? 1 : 0;
  const ryy = ry - rangeUp * 8;
  if (rd.text) out.push(<Label key="rd" x={rx} y={ryy} size={rsize} color={GOLD} weight={800} opacity={rk * lensHide}>{rd.text}</Label>);
  if (rd.sub) {
    // beside the number once it rides the rail (under it while it is still the dial's big number)
    const half = rd.text ? (rd.text.length * rsize * 0.56) / 2 : 0;
    const sx = rd.text ? lerp(rx, rx - half - 12, m) : rx;
    const sy = rd.text ? lerp(DIAL.dcy - 6, ryy + 3, m) : ryy;
    const subO = rk * lensHide * (1 - pr(t, T.l8, 0.5));
    out.push(<Label key="rds" x={sx} y={sy} size={rd.text ? 20 : 24} color={DIM} weight={600} anchor={rd.text && m > 0.5 ? 'end' : 'middle'} opacity={subO}>{rd.sub}</Label>);
  }
  // final: where the score sends this question
  const routeO = pr(t, T.choose + 0.3, 0.6, ease.enter);
  out.push(<Label key="toRag" x={rx + 76} y={ryy} size={32} color={AMBER} anchor="start" weight={800} opacity={routeO}>→ Retrieval (RAG)</Label>);

  // the marker (dropping onto the band when the route is chosen)
  const drop = t > T.choose ? Math.sin(clamp01((t - T.choose) / 0.7) * Math.PI) * 26 * (1 - pr(t, T.choose, 0.7)) : 0;
  out.push(<Marker key="mk" id={ID} x={mx} y={my - drop} r={16} pulse={0.5 + 0.5 * Math.sin(t * 3)} opacity={lensHide} />);

  // ── line 5: the lens over 0.55 ──────────────────────────────────────
  if (lensOpen > 0.01) {
    const R = LENS.r * lensOpen;
    const [tx, ty] = trackPt(g, 0.55);
    const uL = markerU(t);
    const enter = pr(t, T.boundary, 1.0);
    const lmx = lerp(LENS.x - LENS.r - 20, lensX(uL), enter);
    const included = pr(t, T.lower, 0.5, ease.enter);
    const els: ReactNode[] = [];
    els.push(<line key="h" x1={tx} y1={ty} x2={LENS.x} y2={LENS.y + R} stroke={INK} strokeWidth={3} opacity={0.6} />);
    els.push(<circle key="bg" cx={LENS.x} cy={LENS.y} r={R} fill="#0b1220" stroke={INK} strokeWidth={4} />);
    els.push(
      <clipPath key="clip" id={`${ID}-lens`}>
        <circle cx={LENS.x} cy={LENS.y} r={Math.max(1, R - 3)} />
      </clipPath>,
    );
    const ly = LENS.y + 26;
    els.push(
      <g key="in" clipPath={`url(#${ID}-lens)`}>
        <line x1={LENS.x - 200} y1={ly} x2={LENS.x} y2={ly} stroke={VIOLET} strokeWidth={22} />
        <line x1={LENS.x} y1={ly} x2={LENS.x + 200} y2={ly} stroke={AMBER} strokeWidth={22} />
        <line x1={LENS.x} y1={ly - 22} x2={LENS.x} y2={ly + 22} stroke={INK} strokeWidth={3} />
        <Label x={LENS.x} y={ly + 46} size={26} color={INK} weight={700}>0.55</Label>
        {included > 0.01 && (
          <g opacity={included}>
            <circle cx={LENS.x + 13} cy={ly} r={9} fill={AMBER} stroke="#fff" strokeWidth={2} />
            <circle cx={LENS.x - 13} cy={ly} r={8} fill="#0b1220" stroke={VIOLET} strokeWidth={3} />
          </g>
        )}
        <Marker id={ID} x={lmx} y={ly} r={15} pulse={0.5 + 0.5 * Math.sin(t * 3)} opacity={enter > 0 ? 1 : 0} />
      </g>,
    );
    const arrived = t >= ARRIVE;
    const lr = arrived ? '0.55' : '0.549';
    const lk = clamp01(Math.abs(t - ARRIVE) / 0.15);
    els.push(<Label key="lx2" x={LENS.x} y={LENS.y - 76} size={22} color={GOLD} weight={700} opacity={(arrived ? 1 : 0) * lk}>exactly</Label>);
    els.push(<Label key="lr" x={LENS.x} y={LENS.y - 42} size={42} color={GOLD} weight={800} opacity={lk * pr(t, T.boundary + 0.4, 0.4, ease.enter)}>{lr}</Label>);
    els.push(<Label key="lx" x={LENS.x} y={LENS.y - 10} size={20} color={DIM} weight={600} opacity={(arrived ? 0 : 1) * lk * pr(t, T.boundary + 0.4, 0.4, ease.enter)}>an example</Label>);
    out.push(<g key="lens" opacity={Math.min(1, lensOpen * 1.4)}>{els}</g>);
  }
  out.push(<Label key="rule" x={1010} y={196} size={32} color={AMBER} weight={800} opacity={life(t, T.because, T.l6 + 1.6, 0.5, 0.4)}>0.55 ≤ C → retrieval</Label>);

  // ── line 6: locks, the validation card, a new domain ────────────────
  THRESHOLDS.forEach((v, i) => {
    const order = 2 - i; // 0.75 first, then 0.55, then 0.35
    const snap = pr(t, T.fixed + order * 0.35, 0.35, ease.pop);
    const o = life(t, T.fixed + order * 0.35, T.l7 + 0.2, 0.2, 0.5);
    if (o <= 0.01) return;
    const [x] = trackPt(g, v);
    const wob = t > T.domain ? Math.sin((t - T.domain) * 10 + i * 2) * 10 * (1 - pr(t, T.l7 - 0.4, 0.5)) : 0;
    const qO = life(t, T.domain + 0.2, T.l7 + 0.2, 0.4, 0.5);
    out.push(
      <g key={`lock${i}`} opacity={o}>
        <g transform={`rotate(${wob} ${x} 250)`}>
          <Padlock x={x} y={250 - (1 - snap) * 18} s={1.15} color={INK} open={1 - snap} />
        </g>
        <Label x={x + 26} y={236} size={28} color={RED} weight={800} anchor="start" opacity={qO}>?</Label>
      </g>,
    );
  });
  const cardO = life(t, T.validation, T.aNew, 0.6, 0.4);
  if (cardO > 0.01) {
    const cx = lerp(1180, 1010, pr(t, T.validation, 0.6, ease.enter));
    out.push(
      <g key="vcard" opacity={cardO}>
        <rect x={cx - 150} y={146} width={300} height={78} rx={14} fill="#141a26" stroke={SLATE} strokeWidth={2} />
        <Label x={cx} y={172} size={22} color={INK} weight={700}>set once on the paper's</Label>
        <Label x={cx} y={200} size={22} color={INK} weight={700}>validation data</Label>
      </g>,
    );
  }
  const ndO = life(t, T.different, T.l7 + 0.1, 0.5, 0.5);
  if (ndO > 0.01) {
    const x = lerp(-120, 300, pr(t, T.different, 0.9, ease.move)) + pr(t, T.l7, 0.6) * -300;
    out.push(<QuestionPill key="nd" x={x} y={176} text="a new domain" color={SLATE} opacity={ndO} />);
    out.push(<Label key="nd2" x={x} y={222} size={22} color={INK} weight={700} opacity={life(t, T.calibration - 0.4, T.l7 + 0.1, 0.5, 0.5)}>may need new thresholds</Label>);
    out.push(<Label key="nd3" x={1010} y={176} size={22} color={DIM} weight={600} opacity={life(t, T.calibration, T.l7 + 0.1, 0.5, 0.5)}>adaptive thresholds:</Label>);
    out.push(<Label key="nd4" x={1010} y={202} size={22} color={DIM} weight={600} opacity={life(t, T.calibration, T.l7 + 0.1, 0.5, 0.5)}>future work, not done</Label>);
  }
  out.push(<Label key="lockd" x={640} y={124} size={24} color={INK} weight={700} opacity={life(t, T.fixed + 0.8, T.different, 0.5, 0.4)}>locked: 0.75 · 0.55 · 0.35</Label>);

  // ── line 7: effort, and no guarantee ────────────────────────────────
  const effortDraw = pr(t, T.spend - 0.4, 1.3, ease.draw);
  const effortO = life(t, T.spend - 0.4, T.none, 0.3, 0.4);
  if (effortO > 0.01) {
    const y = 520;
    const xa = ROUTES[3].x + 80;
    const xb = ROUTES[0].x - 80;
    const xe = lerp(xa, xb, effortDraw);
    out.push(
      <g key="effort" opacity={effortO}>
        <line x1={xa} y1={y} x2={xe + 10} y2={y} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
        <polygon points={`${xe - 6},${y} ${xe + 16},${y - 13} ${xe + 16},${y + 13}`} fill={GOLD} />
        <rect x={640 - 86} y={y - 19} width={172} height={38} rx={19} fill="#0f172a" stroke={GOLD} strokeWidth={2} opacity={effortDraw > 0.5 ? 1 : 0} />
        <Label x={640} y={y + 1} size={24} color={GOLD} weight={800} opacity={effortDraw > 0.5 ? 1 : 0}>more effort</Label>
      </g>,
    );
  }
  ROUTES.forEach((r, i) => {
    const o = life(t, T.none + 0.3 * (3 - i), T.l8 + 0.4, 0.4, 0.6);
    if (o <= 0.01) return;
    out.push(
      <g key={`badge${i}`} opacity={o}>
        <rect x={r.x - 82} y={500} width={164} height={40} rx={20} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="7 6" />
        <Label x={r.x} y={521} size={22} color={INK} weight={700}>correct?</Label>
      </g>,
    );
  });
  out.push(<Label key="nog" x={640} y={140} size={30} color={INK} weight={800} opacity={life(t, T.guarantees, T.l8 + 0.6, 0.5, 0.5)}>no route guarantees a correct answer</Label>);
  out.push(<Label key="spend" x={640} y={140} size={30} color={GOLD} weight={800} opacity={life(t, T.spend, T.none + 0.2, 0.5, 0.4)}>spend effort where confidence is low</Label>);

  // ── line 8: three steps along the top ───────────────────────────────
  const steps = [
    { n: '1', text: 'process the question', at: T.process, x: 250, color: SKY },
    { n: '2', text: 'estimate confidence', at: T.estimate, x: 640, color: GOLD },
    { n: '3', text: 'choose the route', at: T.choose, x: 1020, color: AMBER },
  ];
  steps.forEach((st, i) => {
    const o = pr(t, st.at, 0.5, ease.enter);
    if (o <= 0.01) return;
    const flash = 1 - pr(t, st.at, 1.0);
    out.push(
      <g key={`step${i}`} opacity={o}>
        <circle cx={st.x - 150} cy={140} r={20 + flash * 6} fill={st.color} fillOpacity={0.2 + flash * 0.5} stroke={st.color} strokeWidth={2.5} />
        <Label x={st.x - 158} y={141} size={26} color={INK} weight={700} anchor="start">{`${st.n}\u00a0\u00a0\u00a0\u00a0${st.text}`}</Label>
      </g>,
    );
  });
  // step 1: a quick flash of the layer stack beside the question
  const stackFlash = life(t, T.process, T.estimate - 0.2, 0.3, 0.5);
  if (stackFlash > 0.01) {
    const els: ReactNode[] = [];
    for (let k = 0; k < 6; k++) {
      const lit = clamp01(1 - Math.abs((t - T.process) * 5 - k) / 2);
      els.push(<rect key={k} x={390 - 40} y={40 + k * 9} width={70} height={5} rx={2} fill={lit > 0.1 ? SKY : SLATE} opacity={0.5 + 0.5 * lit} />);
    }
    out.push(<g key="sflash" opacity={stackFlash} transform="translate(-30 0)">{els}</g>);
  }

  // the gate
  out.push(<Gate key="gate" id={ID} />);

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />
      {out}
    </g>
  );
}
export const vizScene = () => scene;
