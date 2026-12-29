// Effect in Prod, chapter 4: a trace waterfall writes itself while the request runs — the handler, a nested lookup,
// three billing attempts — then follows the request across the wire by its traceparent header; finished spans wait in
// a batch, ship to the collector, and are dropped when it stays down.
import { Camera, Timeline, cameraInterp, colors, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  Backdrop,
  Ball,
  CastDefs,
  Check,
  ClockFace,
  Cross,
  DIM,
  GREEN,
  GREEN_TXT,
  GREY,
  INK,
  Label,
  MONO,
  RED,
  RED_TXT,
  RequestToken,
  TEAL,
  TEAL_HI,
  TEAL_TXT,
  Tag,
  UI,
  bump,
  clamp,
  env,
  lerp,
  mix,
  wave,
  win,
} from './cast';

const voice = voiceTrack(recording);
const G = 'effect-in-prod-4';

const K = {
  failedTwice: voice.on(0, 'failed'),
  recovered: voice.on(0, 'recovered'),
  silently: voice.on(0, 'silently'),
  invisible: voice.on(0, 'invisible'),
  see: voice.on(0, 'see'),
  at1: voice.at(1),
  span1: voice.on(1, 'span'),
  name: voice.on(1, 'name'),
  start: voice.on(1, 'start'),
  end1: voice.on(1, 'end'),
  enters: voice.on(1, 'moment'),
  opens: voice.on(1, 'opens'),
  lookup: voice.on(2, 'lookup'),
  child: voice.on(2, 'child'),
  waterfall: voice.on(2, 'waterfall'),
  retries3: voice.on(3, 'retries'),
  sibling: voice.on(3, 'sibling'),
  under3: voice.on(3, 'under'),
  call3: voice.on(3, 'call'),
  two3: voice.on(3, 'Two'),
  ended: voice.on(3, 'how'),
  notJust: voice.on(3, 'not'),
  annotate: voice.on(4, 'annotate'),
  userId: voice.on(4, 'user'),
  rides: voice.on(4, 'rides'),
  trace4: voice.on(4, 'trace'),
  at5: voice.at(5),
  leaves: voice.on(5, 'leaves'),
  billing5: voice.on(5, 'billing'),
  network: voice.on(5, 'network'),
  most: voice.on(5, 'Most'),
  thisOne: voice.on(5, 'This'),
  at6: voice.at(6),
  encoded: voice.on(6, 'encoded'),
  header: voice.on(6, 'trace'),
  sixteen: voice.on(6, 'sixteen'),
  eight: voice.on(6, 'eight'),
  flag: voice.on(6, 'one'),
  at7: voice.at(7),
  decodes: voice.on(7, 'decodes'),
  billing7: voice.on(7, 'billing'),
  parents: voice.on(7, 'parents'),
  twoProc: voice.on(7, 'Two'),
  at8: voice.at(8),
  queue: voice.on(8, 'queue'),
  timings: voice.on(8, 'timings'),
  at9: voice.at(9),
  five: voice.on(9, 'five'),
  thousand: voice.on(9, 'every#2'),
  ships: voice.on(9, 'ships'),
  open: voice.on(9, 'open'),
  at10: voice.at(10),
  down: voice.on(10, 'down'),
  retries10: voice.on(10, 'retries'),
  drops: voice.on(10, 'drops'),
  stops: voice.on(10, 'stops'),
  at11: voice.at(11),
  fibers: voice.at(11),
  safe: voice.on(11, 'safe'),
  jitter: voice.on(11, 'retries'),
  traceAll: voice.on(11, 'trace'),
  piece: voice.on(11, 'One'),
};

// ───────────────────────── the trace ─────────────────────────
// Bar sizes are a sketch; names are the book's own example.
interface SpanDef {
  name: string;
  depth: number;
  parent: number;
  a: number;
  b: number;
  ok: boolean | null; // null: not a billing attempt
}
const SPANS: SpanDef[] = [
  { name: 'handle request', depth: 0, parent: -1, a: 0, b: 1, ok: null },
  { name: 'UserRepository.findById', depth: 1, parent: 0, a: 0.08, b: 0.24, ok: null },
  { name: 'charge customer', depth: 1, parent: 0, a: 0.28, b: 0.95, ok: null },
  { name: 'billing attempt 1', depth: 2, parent: 2, a: 0.3, b: 0.42, ok: false },
  { name: 'billing attempt 2', depth: 2, parent: 2, a: 0.5, b: 0.62, ok: false },
  { name: 'billing attempt 3', depth: 2, parent: 2, a: 0.7, b: 0.9, ok: true },
];
const POST = { name: 'POST /charges', a: 0.73, b: 0.87 };
const NX = 90; // names column
const BX = 480; // bars
const BW = 700;
const ROW = (i: number) => 132 + i * 50;
const BAR_H = 32;
const BOUND_Y = 428;
const POST_Y = 482;
const bx = (f: number) => BX + BW * f;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  // the trace's clock: how far the request has run
  const now = tl.channel('now', 0);
  const keys: [number, number][] = [
    [K.opens, 0],
    [K.lookup, 0.08],
    [K.lookup + 1.6, 0.24],
    [K.waterfall, 0.28],
    [K.retries3, 0.3],
    [K.sibling, 0.42],
    [K.sibling + 0.5, 0.5],
    [K.under3 + 0.35, 0.62],
    [K.call3, 0.7],
    [K.two3, 0.9],
    [K.two3 + 0.5, 0.95],
    [K.trace4 + 0.2, 1],
  ];
  for (let i = 1; i < keys.length; i++) tl.tween(now, keys[i][1], { at: keys[i - 1][0], dur: keys[i][0] - keys[i - 1][0], ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 360, k: 1 }, cameraInterp);
  tl.tween(cam, { x: 800, y: 420, k: 1.6 }, { at: K.encoded - 0.6, dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: K.decodes + 0.7, dur: 1.2, ease: ease.move });
  return { tl, life, now, cam };
}
const scene = buildScene();

const toneOf = (sp: SpanDef, closed: boolean) => (!closed || sp.ok === null ? 'teal' : sp.ok ? 'green' : 'red');

function SpanBar({ x0, x1, y, tone, open, o = 1 }: { x0: number; x1: number; y: number; tone: string; open: boolean; o?: number }) {
  const w = x1 - x0;
  if (w <= 0.5 || o <= 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x0} y={y - BAR_H / 2} width={w} height={BAR_H} rx={8} fill={`url(#${G}-${tone})`} />
      <rect x={x0 + 4} y={y - BAR_H / 2 + 3} width={Math.max(0, w - 8)} height={BAR_H * 0.38} rx={5} fill={`url(#${G}-shine)`} />
      {open && (
        <>
          <rect x={x1 - 3} y={y - BAR_H / 2 - 4} width={6} height={BAR_H + 8} rx={3} fill="#e9fffc" />
          <circle cx={x1} cy={y} r={18} fill={TEAL_HI} opacity={0.25} />
        </>
      )}
    </g>
  );
}

/** The chart: names, tree guides, bars, POST /charges. Coordinates are the full-size layout. */
function Chart({
  T,
  now,
  reveal,
  names = 1,
  barsO = (i: number) => (i >= 0 ? 1 : 1),
  postU,
  boundary,
}: {
  T: number;
  now: number;
  reveal: (i: number) => number;
  names?: number;
  barsO?: (i: number) => number;
  postU: number;
  boundary: number;
}) {
  const siblingFlash = bump(T, K.sibling, 1.2);
  return (
    <g>
      {/* time axis */}
      <line x1={BX} y1={96} x2={BX + BW} y2={96} stroke="#3a475b" strokeWidth={2} opacity={reveal(0)} />
      <Label x={BX + BW} y={84} text="time →" fs={20} color={DIM} anchor="end" o={reveal(0) * names * (T > K.at11 - 0.5 ? 0 : 1)} />
      <Label x={NX} y={102} text="our service" fs={24} color={DIM} anchor="start" o={boundary * names} />
      {/* tree guides in the names column */}
      {SPANS.map((sp, i) => {
        if (sp.parent < 0) return null;
        const u = reveal(i);
        if (u <= 0.01) return null;
        const gx = NX + 10 + SPANS[sp.parent].depth * 30;
        const py = ROW(sp.parent) + 12;
        const y = ROW(i);
        return (
          <path key={`g${i}`} d={`M${gx} ${py} L${gx} ${y - 8} Q${gx} ${y} ${gx + 8} ${y} L${gx + 18} ${y}`} fill="none" stroke={i >= 3 ? mix('#4b5b72', TEAL_HI, siblingFlash) : '#4b5b72'} strokeWidth={2.5} opacity={u * names} />
        );
      })}
      {SPANS.map((sp, i) => {
        const u = reveal(i);
        if (u <= 0.01) return null;
        const closed = now >= sp.b;
        const x0 = bx(sp.a);
        const x1 = bx(Math.min(Math.max(now, sp.a), sp.b));
        const tx = NX + sp.depth * 30 + (sp.depth > 0 ? 34 : 0);
        const flash = i >= 3 ? siblingFlash : 0;
        return (
          <g key={i}>
            <Label x={tx} y={ROW(i) + 8} text={sp.name} fs={24} color={mix(INK, TEAL_HI, flash)} anchor="start" o={u * names} />
            {/* parent link: a thin line from the parent's bar down to where this span begins */}
            {sp.parent >= 0 && <line x1={x0} y1={ROW(sp.parent) + BAR_H / 2} x2={x0} y2={ROW(i) - BAR_H / 2} stroke={TEAL_HI} strokeWidth={2} opacity={0.5 * u * barsO(i) * barsO(sp.parent)} />}
            <SpanBar x0={x0} x1={x1} y={ROW(i)} tone={toneOf(sp, closed)} open={!closed && now > sp.a} o={u * barsO(i)} />
          </g>
        );
      })}
      {/* the process boundary and the billing service's span */}
      {boundary > 0.01 && (
        <g>
          <line x1={NX - 10} y1={BOUND_Y} x2={lerp(NX - 10, BX + BW, boundary)} y2={BOUND_Y} stroke={INK} strokeWidth={3} strokeDasharray={T > K.twoProc ? '10 8' : undefined} opacity={0.6} />
          <Label x={NX} y={BOUND_Y + 30} text="billing service" fs={24} color={DIM} anchor="start" o={(T > K.at11 ? 1 : win(T, K.billing5 - 0.1, 0.5)) * names} />
        </g>
      )}
      {postU > 0.01 && (
        <g>
          <Label x={NX + 30} y={POST_Y + 8} text={POST.name} fs={24} color={INK} anchor="start" o={clamp(postU * 3) * names} />
          <line x1={bx(POST.a)} y1={ROW(5) + BAR_H / 2} x2={bx(POST.a)} y2={lerp(ROW(5) + BAR_H / 2, POST_Y - BAR_H / 2, clamp(postU * 2))} stroke={TEAL_HI} strokeWidth={3} opacity={barsO(6)} />
          <SpanBar x0={bx(POST.a)} x1={bx(lerp(POST.a, POST.b, clamp(postU * 1.4 - 0.4)))} y={POST_Y} tone="teal" open={false} o={barsO(6)} />
        </g>
      )}
    </g>
  );
}

// header blocks of the traceparent: 16 + 8 + 1
const HB = 17;
const HGAP = 3;
const HX0 = 540;
const HY = 464;
const blockX = (i: number) => HX0 + i * (HB + HGAP) + (i >= 16 ? 14 : 0) + (i >= 24 ? 14 : 0);

// chips in the batch, in the order the spans finished
const CHIP_ORDER = [1, 3, 4, 5, 6, 2, 0];
const chipTone = (i: number) => (i === 3 || i === 4 ? 'red' : i === 5 ? 'green' : 'teal');
const BOX = { x: 520, y: 206, w: 240, h: 220 };

// the closing row: four pieces and the empty fifth
const ROW_TAGS = ['fibers', 'safe cancellation', 'retries with jitter', 'a trace'];
const tagW = (t: string) => t.length * 22 * 0.56 + 22 * 1.1;
const LAST_W = 300;
const ROW_W = ROW_TAGS.reduce((a, t) => a + tagW(t) + 16, 0) + LAST_W;
const ROW_X: number[] = [];
for (let i = 0, x = 640 - ROW_W / 2; i <= ROW_TAGS.length; i++) {
  ROW_X.push(x);
  if (i < ROW_TAGS.length) x += tagW(ROW_TAGS[i]) + 16;
}
const chipY = (k: number) => BOX.y + BOX.h - 22 - k * 26;

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life);
  const now = s.get(scene.now);
  const cam = s.get(scene.cam);

  // ── reveals
  const opened = [K.opens, K.lookup, K.waterfall, K.retries3, K.sibling + 0.5, K.call3];
  const firstChart = T < K.at11 - 0.4;
  const rebuild = (i: number) => win(T, K.at11 - 0.4 + i * 0.12, 0.6);
  const reveal = (i: number) => (firstChart ? win(T, opened[i] - 0.2, 0.35) : rebuild(i));
  const chipU = (i: number) => win(T, K.at8 + 0.6 + CHIP_ORDER.indexOf(i) * 0.33, 0.8, ease.move);
  const chartGone = firstChart ? win(T, K.at8, 0.6) : 0;
  const chartO = firstChart ? 1 - chartGone : rebuild(0);
  const postU = firstChart ? win(T, K.parents, 1.2, ease.move) : rebuild(6);
  const boundary = firstChart ? win(T, K.leaves - 0.2, 1.0, ease.draw) : rebuild(6);
  const fin = !firstChart;
  const finScale = 0.84;
  const finOx = 640 - 630 * finScale;
  const finOy = 70 - 84 * finScale;

  // ── the cursor of "now"
  const cursorO = env(T, K.opens, 0.4, K.trace4 + 0.4, 0.5);

  // ── packet across the wire
  const pk = (() => {
    const drop = win(T, K.network - 0.2, 1.0, ease.move);
    const cross = win(T, K.thisOne, 0.9, ease.move);
    const o = env(T, K.network - 0.3, 0.3, K.encoded + 0.4, 0.4);
    const x = bx(0.8);
    const y = lerp(ROW(5) + 20, BOUND_Y - 22, drop) + cross * 50;
    return { x, y, o };
  })();
  const stopFlash = bump(T, K.most + 0.4, 1.4);

  // while the camera is close, only the span that made the request stays, with its name
  const zoomed = env(T, K.encoded - 0.7, 0.6, K.decodes + 0.9, 0.8);
  // ── header strip
  const strip = env(T, K.encoded, 0.8, K.decodes + 0.3, 0.4);
  const split = win(T, K.decodes, 0.6, ease.move);
  const lit = (i: number) => (i < 16 ? win(T, K.sixteen + i * 0.05, 0.3) : i < 24 ? win(T, K.eight + (i - 16) * 0.08, 0.3) : win(T, K.flag, 0.4));

  // ── batch / export (lines 8 to 10)
  const boxO = env(T, K.at8 + 0.2, 0.6, K.at11 - 0.6, 0.5);
  const tip = win(T, K.drops, 0.8, ease.move);
  const ship = win(T, K.ships - 0.3, 1.2, ease.move);
  const batch2 = (k: number) => win(T, K.open + 0.9 + k * 0.25, 0.5, ease.pop);
  const down = win(T, K.down - 0.4, 0.6);
  const paused = win(T, K.stops, 0.6);
  const sweep1 = clamp((T - (K.ships - 5)) / 5); // fires as the batch ships: every 5 seconds
  const sweep2 = clamp((T - K.ships) / 5);
  const sweepP = clamp((T - K.stops) / 60);

  return (
    <g>
      <defs>
        <CastDefs g={G} />
      </defs>
      <Backdrop g={G} t={T} cy={300} />

      <Camera {...cam}>
        {/* ───────── line 0: the silent recovery ───────── */}
        {T < K.at1 + 1.5 && (
          <g opacity={1 - win(T, K.at1, 0.8)}>
            {[0, 1, 2].map((k) => {
              const at = k < 2 ? K.failedTwice + k * 0.3 : K.recovered;
              const u = win(T, at, 0.5, ease.pop);
              const x = 500 + k * 140;
              return (
                <g key={k}>
                  {k > 0 && <rect x={x - 112} y={296} width={84} height={8} rx={4} fill={TEAL} opacity={u} />}
                  <Ball g={G} x={x} y={300} r={30 * clamp(u, 0, 1.2)} tone={k < 2 ? 'red' : 'green'} glow={k === 2 ? 0.6 : 0} />
                </g>
              );
            })}
            <Tag x={640} y={220} text="failed twice, recovered" color={INK} fs={26} o={win(T, K.recovered + 0.2, 0.4)} />
            {/* silently: a muted speaker */}
            {(() => {
              const u = win(T, K.silently, 0.5);
              if (u <= 0.01) return null;
              return (
                <g opacity={u} transform="translate(780 368)">
                  <path d="M-16 -9 L-6 -9 L6 -20 L6 20 L-6 9 L-16 9 Z" fill={DIM} />
                  <Cross x={22} y={0} size={18} color={RED} w={4} u={win(T, K.silently + 0.2, 0.4)} />
                  <Label x={0} y={52} text="silently" fs={22} color={DIM} />
                </g>
              );
            })()}
            {/* invisible: a veil, lifted by a lens */}
            {(() => {
              const v = win(T, K.invisible - 0.1, 0.7);
              const lift = win(T, K.see, 1.0, ease.move);
              if (v <= 0.01) return null;
              return (
                <g>
                  <defs>
                    <mask id={`${G}-veil`}>
                      <rect x={0} y={0} width={1280} height={720} fill="#fff" />
                      <circle cx={640} cy={300} r={340 * lift} fill="#000" />
                    </mask>
                  </defs>
                  <rect x={400} y={190} width={480} height={220} rx={28} fill="#0a0f17" opacity={0.93 * v} mask={`url(#${G}-veil)`} />
                  <Label x={640} y={312} text="invisible" fs={36} color={DIM} o={v * (1 - lift)} />
                  {lift > 0.01 && <circle cx={640} cy={300} r={340 * lift} fill="none" stroke={TEAL_HI} strokeWidth={4} opacity={0.6 * (1 - lift)} />}
                </g>
              );
            })()}
          </g>
        )}

        {/* ───────── line 1: wrap the request in a span ───────── */}
        {T > K.at1 && T < K.opens + 1 && (
          <g>
            {(() => {
              const fly = win(T, K.enters, 1.6, ease.move);
              const o = win(T, K.at1, 0.5) * (1 - win(T, K.opens - 0.2, 0.4));
              const x = lerp(640, BX + 40, fly);
              const y = lerp(300, ROW(0), fly);
              const s = lerp(1, 0.75, fly);
              const br = win(T, K.span1 - 0.4, 0.7, ease.draw) * (1 - clamp(fly * 4));
              return (
                <g opacity={o}>
                  <RequestToken g={G} x={x} y={y} s={s} w={230} h={70} />
                  {br > 0.01 && (
                    <g opacity={br}>
                      <path d="M488 236 L470 236 L470 364 L488 364" fill="none" stroke={TEAL_HI} strokeWidth={5} />
                      <path d="M792 236 L810 236 L810 364 L792 364" fill="none" stroke={TEAL_HI} strokeWidth={5} />
                      <Label x={640} y={404} text="span" fs={30} color={TEAL_TXT} />
                      <Tag x={640} y={200} text="name: handle request" color={INK} fs={24} o={win(T, K.name, 0.4)} />
                      <Tag x={470} y={404} text="start" color={INK} fs={22} o={win(T, K.start, 0.4)} />
                      <Tag x={810} y={404} text="end" color={INK} fs={22} o={win(T, K.end1, 0.4)} />
                    </g>
                  )}
                </g>
              );
            })()}
          </g>
        )}

        {/* ───────── the waterfall ───────── */}
        {chartO > 0.01 && (
          <g opacity={chartO} transform={fin ? `translate(${finOx} ${finOy}) scale(${finScale})` : undefined}>
            <Chart
              T={T}
              now={fin ? 1 : now}
              reveal={reveal}
              names={fin ? 1 : (1 - win(T, K.at8, 0.4)) * (1 - env(T, K.encoded - 0.7, 0.5, K.decodes + 0.8, 0.8))}
              barsO={(i) => (fin ? 1 : (1 - chipU(i)) * (i >= 5 ? 1 : 1 - zoomed))}
              postU={postU}
              boundary={boundary}
            />
            {/* now */}
            {!fin && cursorO > 0.01 && (
              <g opacity={cursorO}>
                <line x1={bx(now)} y1={98} x2={bx(now)} y2={ROW(5) + 26} stroke={TEAL_HI} strokeWidth={2} opacity={0.5} />
                <Label x={bx(now)} y={84} text="now" fs={20} color={TEAL_TXT} o={1 - win(T, K.two3, 0.3)} />
              </g>
            )}
            {!fin && (
              <g>
                {/* outcomes */}
                <Tag x={bx(0.42) + 12} y={ROW(3)} anchor="start" text="failed" color={RED_TXT} fs={22} s={1 + 0.15 * bump(T, K.ended, 0.8)} o={env(T, K.two3, 0.4, K.at6 - 0.3, 0.4)} />
                <Tag x={bx(0.62) + 12} y={ROW(4)} anchor="start" text="failed" color={RED_TXT} fs={22} s={1 + 0.15 * bump(T, K.ended, 0.8)} o={env(T, K.two3 + 0.15, 0.4, K.at6 - 0.3, 0.4)} />
                <Tag x={bx(0.9) + 10} y={ROW(5)} anchor="start" text="ok" color={GREEN_TXT} fs={22} s={1 + 0.15 * bump(T, K.ended, 0.8)} o={env(T, K.two3 + 0.5, 0.4, K.at6 - 0.3, 0.4)} />
                <Tag x={bx(0.22)} y={ROW(4)} text="sibling spans" color={TEAL_TXT} fs={22} o={env(T, K.sibling, 0.4, K.annotate - 0.5, 0.5)} />
                {/* how long */}
                {(() => {
                  const o = env(T, K.notJust, 0.4, K.at5 + 0.2, 0.5);
                  if (o <= 0.01) return null;
                  const y = ROW(3) - BAR_H / 2 - 8;
                  return (
                    <g opacity={o}>
                      <line x1={bx(0.3)} y1={y} x2={bx(0.42)} y2={y} stroke={INK} strokeWidth={2.5} />
                      <line x1={bx(0.3)} y1={y - 6} x2={bx(0.3)} y2={y + 6} stroke={INK} strokeWidth={2.5} />
                      <line x1={bx(0.42)} y1={y - 6} x2={bx(0.42)} y2={y + 6} stroke={INK} strokeWidth={2.5} />
                      <Tag x={bx(0.3) - 12} y={ROW(3)} anchor="end" text="how long" color={INK} fs={22} />
                    </g>
                  );
                })()}
                {/* the annotation */}
                {(() => {
                  const u = win(T, K.annotate, 0.9, ease.move);
                  const o = env(T, K.annotate - 0.2, 0.4, K.at8, 0.4);
                  if (o <= 0.01) return null;
                  const x = lerp(900, 700, u);
                  const y = lerp(40, ROW(0), u);
                  return (
                    <g opacity={o}>
                      <Label x={700} y={58} text="annotateCurrentSpan" fs={24} mono color={TEAL_TXT} o={env(T, K.annotate, 0.4, K.leaves, 0.5)} />
                      <g transform={`translate(${x} ${y})`}>
                        <rect x={-92} y={-17} width={184} height={34} rx={9} fill="#0d1a24" stroke={AMBER} strokeWidth={2.5} />
                        <circle cx={-78} cy={0} r={5} fill={AMBER} />
                        <text x={6} y={8} fill="#ffe3a3" fontSize={22} fontFamily={MONO} fontWeight={700} textAnchor="middle">
                          userId = 123
                        </text>
                      </g>
                    </g>
                  );
                })()}
                {/* most stories stop here */}
                <Tag x={bx(0.5)} y={BOUND_Y} text="most traces stop here" color={DIM} fs={22} o={env(T, K.most + 0.3, 0.4, K.thisOne + 0.2, 0.4)} />
                {stopFlash > 0.01 && <line x1={NX - 10} y1={BOUND_Y} x2={BX + BW} y2={BOUND_Y} stroke={RED} strokeWidth={4} opacity={0.6 * stopFlash} />}
                {/* the packet */}
                {pk.o > 0.01 && (
                  <g opacity={pk.o} transform={`translate(${pk.x} ${pk.y})`}>
                    <rect x={-30} y={-18} width={60} height={36} rx={7} fill="#e6edf6" />
                    <path d="M-30 -18 L0 4 L30 -18" fill="none" stroke="#5b6779" strokeWidth={2.5} />
                  </g>
                )}
                <Tag x={pk.x - 50} y={pk.y} anchor="end" text="a network call" color={INK} fs={22} o={pk.o * env(T, K.network, 0.4, K.most, 0.4)} />
                {/* the traceparent header */}
                <Tag x={bx(0.7) - 10} y={ROW(5)} anchor="end" text="billing attempt 3: the current span" color={GREEN_TXT} fs={15} o={zoomed} />
                {/* while zoomed in, the billing service is named beside the strip */}
                <Label x={1150} y={566} text="billing service" fs={17} color={DIM} anchor="end" o={env(T, K.billing7 - 0.1, 0.4, K.decodes + 0.9, 0.4)} />
                {strip > 0.01 && (
                  <g opacity={strip}>
                    <text x={HX0} y={HY - 14} fill={INK} fontSize={16} fontFamily={MONO} fontWeight={700}>
                      traceparent
                    </text>
                    {Array.from({ length: 25 }, (_, i) => {
                      const grow = win(T, K.encoded + i * 0.02, 0.4);
                      const sx = blockX(i) + (i >= 16 ? 10 * split : 0) + (i >= 24 ? 10 * split : 0);
                      const col = i < 16 ? TEAL_HI : i < 24 ? '#c7d3e0' : GREEN;
                      const l = lit(i);
                      return <rect key={i} x={lerp(pk.x, sx, grow)} y={HY} width={HB * grow} height={20} rx={3} fill={col} opacity={0.25 + 0.75 * l} />;
                    })}
                    <text x={blockX(0)} y={HY + 44} fill={TEAL_TXT} fontSize={15} fontFamily={UI} fontWeight={700} opacity={win(T, K.sixteen, 0.4)}>
                      16 bytes · trace id
                    </text>
                    <text x={blockX(16)} y={HY + 44} fill={INK} fontSize={15} fontFamily={UI} fontWeight={700} opacity={win(T, K.eight, 0.4)}>
                      8 bytes · span id
                    </text>
                    <text x={blockX(24) + HB / 2} y={HY + 44} fill={GREEN_TXT} fontSize={15} fontFamily={UI} fontWeight={700} textAnchor="middle" opacity={win(T, K.flag, 0.4)}>
                      1 flag
                    </text>
                    <text x={blockX(24) + HB / 2} y={HY + 62} fill={GREEN_TXT} fontSize={13} fontFamily={UI} fontWeight={600} textAnchor="middle" opacity={win(T, K.flag + 0.3, 0.4)}>
                      sampled
                    </text>
                  </g>
                )}
                <Tag x={bx(POST.a) - 14} y={BOUND_Y + 2} anchor="end" text="parent = our span" color={TEAL_TXT} fs={22} o={env(T, K.parents + 0.6, 0.4, K.at8, 0.4)} />
              </g>
            )}
          </g>
        )}
      </Camera>

      {/* ───────── lines 8 to 10: the batch, the collector ───────── */}
      {boxO > 0.01 && (
        <g opacity={boxO}>
          {/* the first batch: chips flying from the bars */}
          {CHIP_ORDER.map((i, k) => {
            const u = chipU(i);
            if (u <= 0.01) return null;
            const sp = i < 6 ? SPANS[i] : null;
            const a = sp ? sp.a : POST.a;
            const b = sp ? sp.b : POST.b;
            const y0 = sp ? ROW(i) : POST_Y;
            const cx = lerp((bx(a) + bx(b)) / 2, BOX.x + BOX.w / 2, u);
            const cy = lerp(y0, chipY(k), u);
            const w = lerp(bx(b) - bx(a), 196, u);
            // shipping: the bundle flies to the collector
            const sx = lerp(cx, 1060, ship);
            const sy = lerp(cy, 316, ship);
            const ss = lerp(1, 0.2, ship);
            const o = 1 - win(T, K.ships + 0.7, 0.3);
            if (o <= 0.01) return null;
            const verdict = win(T, K.timings + 0.4, 0.4);
            return (
              <g key={i} opacity={o} transform={`translate(${sx} ${sy}) scale(${ss})`}>
                <rect x={-w / 2} y={-11} width={w} height={22} rx={6} fill={`url(#${G}-${chipTone(i)})`} />
                {verdict > 0.01 && (
                  <g opacity={verdict}>
                    <line x1={-w / 2 + 8} y1={0} x2={-w / 2 + 30} y2={0} stroke="#ffffff" strokeWidth={2} opacity={0.8} />
                    <line x1={-w / 2 + 8} y1={-5} x2={-w / 2 + 8} y2={5} stroke="#ffffff" strokeWidth={2} opacity={0.8} />
                    <line x1={-w / 2 + 30} y1={-5} x2={-w / 2 + 30} y2={5} stroke="#ffffff" strokeWidth={2} opacity={0.8} />
                    {chipTone(i) === 'red' ? <Cross x={w / 2 - 14} y={0} size={10} w={3} /> : <Check x={w / 2 - 14} y={0} size={9} w={3} />}
                  </g>
                )}
              </g>
            );
          })}
          {/* the second batch */}
          {[0, 1, 2, 3, 4].map((k) => {
            const u = batch2(k);
            if (u <= 0.01) return null;
            const fall = tip;
            const x = BOX.x + BOX.w / 2 + fall * (60 + k * 30);
            const y = lerp(chipY(k) - 160, chipY(k), clamp(u)) + fall * fall * (260 + k * 40);
            const o = 1 - win(T, K.drops + 0.4, 0.6);
            return <rect key={`b${k}`} x={x - 98} y={y - 11} width={196} height={22} rx={6} fill={`url(#${G}-${k === 2 ? 'red' : 'teal'})`} opacity={o} transform={`rotate(${fall * (20 + k * 9)} ${x} ${y})`} />;
          })}
          {/* the box */}
          <g transform={`rotate(${tip * 24} ${BOX.x + BOX.w} ${BOX.y + BOX.h})`}>
            <path d={`M${BOX.x} ${BOX.y} L${BOX.x} ${BOX.y + BOX.h - 20} Q${BOX.x} ${BOX.y + BOX.h} ${BOX.x + 20} ${BOX.y + BOX.h} L${BOX.x + BOX.w - 20} ${BOX.y + BOX.h} Q${BOX.x + BOX.w} ${BOX.y + BOX.h} ${BOX.x + BOX.w} ${BOX.y + BOX.h - 20} L${BOX.x + BOX.w} ${BOX.y}`} fill="none" stroke={TEAL_HI} strokeWidth={6} strokeLinecap="round" />
            <rect x={BOX.x + 3} y={BOX.y} width={BOX.w - 6} height={BOX.h - 3} rx={16} fill={TEAL} opacity={0.07} />
          </g>
          <Label x={BOX.x + BOX.w / 2} y={BOX.y - 22} text="batch" fs={34} color={TEAL_TXT} weight={800} />
          <Label x={BOX.x + BOX.w / 2} y={BOX.y + BOX.h + 36} text="in the tracer, waiting" fs={22} color={DIM} o={env(T, K.queue, 0.5, K.at9 + 0.6, 0.5)} />
          <Tag x={BOX.x + BOX.w + 30} y={BOX.y + 70} anchor="start" text="timings + verdicts" color={INK} fs={24} o={env(T, K.timings, 0.4, K.at9 + 0.4, 0.4)} />
          <Tag x={BOX.x + BOX.w / 2} y={BOX.y + BOX.h + 36} text="batch dropped" color={RED_TXT} fs={24} o={win(T, K.drops + 0.3, 0.4)} />

          {/* the timer */}
          {(() => {
            const o = win(T, K.at9 - 0.2, 0.5);
            if (o <= 0.01) return null;
            const sw = T < K.ships ? sweep1 : T < K.stops ? sweep2 : sweepP;
            return (
              <g opacity={o}>
                <ClockFace x={290} y={292} r={56} hand={sw} sweep={sw} color={mix(INK, GREY, paused)} sweepColor={paused > 0.5 ? '#6b7789' : TEAL_HI} />
                {bump(T, K.ships - 0.1, 0.6) > 0.01 && <circle cx={290} cy={292} r={70} fill="none" stroke={TEAL_HI} strokeWidth={4} opacity={bump(T, K.ships - 0.1, 0.6)} />}
                <Label x={290} y={386} text="every 5 seconds" fs={26} color={INK} o={1 - paused} />
                <Label x={290} y={420} text="or 1,000 spans" fs={26} color={INK} o={win(T, K.thousand, 0.5) * (1 - paused)} />
                <Label x={290} y={386} text="paused 60 seconds" fs={26} color={RED_TXT} o={paused} />
              </g>
            );
          })()}

          {/* the collector */}
          {(() => {
            const o = win(T, K.ships - 0.8, 0.6);
            if (o <= 0.01) return null;
            const glow = bump(T, K.ships + 0.8, 1.0);
            const col = mix(TEAL_HI, GREY, down);
            const arrow = win(T, K.ships - 0.5, 0.7, ease.draw);
            return (
              <g opacity={o}>
                <line x1={BOX.x + BOX.w + 20} y1={316} x2={lerp(BOX.x + BOX.w + 20, 960, arrow)} y2={316} stroke={col} strokeWidth={4} strokeDasharray="12 9" />
                <path d="M960 316 L944 306 L944 326 Z" fill={col} opacity={arrow} />
                <Label x={870} y={296} text="OTLP" fs={28} mono color={col} o={win(T, K.open - 0.2, 0.4)} />
                <Label x={870} y={346} text="OpenTelemetry" fs={20} color={DIM} o={win(T, K.open + 0.2, 0.4) * (1 - down)} />
                {glow > 0.01 && <circle cx={1060} cy={316} r={110} fill={TEAL_HI} opacity={0.15 * glow} />}
                <rect x={980} y={236} width={160} height={160} rx={18} fill="#0e1622" stroke={col} strokeWidth={3} />
                {[0, 1, 2].map((r) => (
                  <g key={r}>
                    <rect x={1000} y={256 + r * 44} width={120} height={32} rx={6} fill={mix('#173a3c', '#2a2f38', down)} />
                    <circle cx={1016} cy={272 + r * 44} r={5} fill={down > 0.5 ? RED : GREEN} />
                  </g>
                ))}
                <Label x={1060} y={430} text="collector" fs={28} color={INK} />
                {down > 0.01 && (
                  <g opacity={down}>
                    <Cross x={1060} y={316} size={90} color={RED} w={9} u={win(T, K.down, 0.5)} />
                    <Tag x={1060} y={206} text="collector down" color={RED_TXT} fs={24} />
                  </g>
                )}
              </g>
            );
          })()}
          {/* the exporter retries, bouncing off */}
          {[0, 1, 2].map((k) => {
            const at = K.retries10 - 0.6 + k * 0.7;
            const u = clamp((T - at) / 0.6);
            if (u <= 0 || T > K.at11) return null;
            const x = u < 0.6 ? lerp(BOX.x + BOX.w + 30, 960, u / 0.6) : lerp(960, 900, (u - 0.6) / 0.4);
            const o = u < 1 ? 1 : 0;
            return (
              <g key={k}>
                {o > 0 && <rect x={x - 22} y={302} width={44} height={28} rx={6} fill={`url(#${G}-teal)`} />}
                <Label x={900 - 40 + k * 40} y={392} text={`${k + 1}`} fs={26} color={RED_TXT} o={win(T, at + 0.4, 0.3) * (1 - win(T, K.at11 - 0.6, 0.4))} />
              </g>
            );
          })}
          <Tag x={1060} y={474} text="retries up to 3 times" color={RED_TXT} fs={22} o={env(T, K.retries10 + 0.3, 0.4, K.at11 - 0.6, 0.4)} />
        </g>
      )}

      {/* ───────── line 11: what is built, and one piece left ───────── */}
      {T > K.at11 - 0.4 && (
        <g>
          {ROW_TAGS.map((p, k) => {
            const at = [K.fibers, K.safe, K.jitter, K.traceAll][k];
            const u = win(T, at, 0.5, ease.pop);
            return <Tag key={k} x={ROW_X[k]} y={470 + (1 - clamp(u)) * 30} anchor="start" text={p} color={TEAL_TXT} fs={22} o={clamp(u)} />;
          })}
          {(() => {
            const u = win(T, K.piece, 0.6);
            if (u <= 0.01) return null;
            const x = ROW_X[4];
            const p = 0.5 + 0.5 * wave(T, 1.6);
            return (
              <g opacity={u}>
                <rect x={x} y={448} width={LAST_W} height={44} rx={22} fill={colors.WARM} opacity={0.06 + 0.08 * p} stroke={colors.WARM} strokeWidth={2.5} strokeDasharray="8 6" />
                <text x={x + LAST_W / 2} y={478} fill="#ffd36b" fontSize={22} fontFamily={UI} fontWeight={700} textAnchor="middle">
                  a service you can run
                </text>
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
