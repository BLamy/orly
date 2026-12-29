// Probability, chapter 3: one curve of surprise; four skies stand on it, are weighed into a stack (H), and become a code.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { AMBER, AMBER_HI, BLUE, BLUE_HI, BLUE_LO, DIM, INK, MONO, Strike, T, bump, clamp, lerp, ramp, smooth } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-probability-3';

// ───────────── the chart ─────────────
const OX = 190; // the surprise axis
const XR = 1010; // how likely = 1
const FLOOR = 500;
const BIT = 64; // px per bit
const px = (p: number) => OX + p * (XR - OX);
const py = (bits: number) => FLOOR - bits * BIT;
const surprise = (p: number) => -Math.log2(p);
const CURVE = (() => {
  let d = '';
  for (let k = 0; k <= 160; k++) {
    const b = 6 * (1 - k / 160); // from 6 bits down to 0, so it draws from the rare end
    const p = 2 ** -b;
    d += `${k ? 'L' : 'M'}${px(p).toFixed(1)},${py(b).toFixed(1)}`;
  }
  return d;
})();
const CURVE_LEN = 1500;

// ───────────── the four skies (an example forecast) ─────────────
const BASE = [0.5, 0.25, 0.125, 0.125];
const FLAT = [0.25, 0.25, 0.25, 0.25];
const CERT = [0.94, 0.02, 0.02, 0.02];
const DX = { base: [0, 0, -22, 22], flat: [-63, -21, 21, 63], cert: [0, -10, 0, 10] };
const W = { base: [40, 40, 40, 40], flat: [36, 36, 36, 36], cert: [40, 9, 9, 9] };
const CODES = ['0', '10', '110', '111'];

// ───────────── the stack (H) ─────────────
const SX = 1080;
const SW = 100;
// each piece of the stack: chance × bits (½×1, ¼×2, ⅛×3, ⅛×3)
const TERMS_DEC = ['0.5', '0.5', '0.375', '0.375'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const ch = {
    life: c('life'),
    axes: c('axes'),
    shannon: c('shannon'),
    meaning: c('meaning'),
    strike: c('strike'),
    surpriseW: c('surpriseW'),
    curve: c('curve'),
    sunrose: c('sunrose'),
    nonews: c('nonews'),
    snowjuly: c('snowjuly'),
    bignews: c('bignews'),
    rare: c('rare'),
    ex: c('ex'),
    b0: c('b0'), b1: c('b1'), b2: c('b2'), b3: c('b3'),
    r0: c('r0'), r1: c('r1'), r2: c('r2'), r3: c('r3'),
    reads: c('reads'),
    unit: c('unit'),
    avgW: c('avgW'),
    weigh: c('weigh'),
    terms: c('terms'),
    termsDec: c('termsDec'),
    termsOut: c('termsOut'),
    stackO: c('stackO', 1),
    n175: c('n175'),
    pin: c('pin'),
    flat: c('flat'),
    flatStack: c('flatStack'),
    four: c('four'),
    n2: c('n2'),
    cert: c('cert'),
    n042: c('n042'),
    knew: c('knew'),
    back: c('back'),
    codeNote: c('codeNote'),
    c0: c('c0'), c1: c('c1'), c2: c('c2'), c3: c('c3'),
    nAvg: c('nAvg'),
    avgL: c('avgL'),
    dock: c('dock'),
    hfloor: c('hfloor'),
    ghost: c('ghost'),
  };
  const E = ease;
  const v = voice;
  tl.tween(ch.life, v.duration, { at: 0, dur: v.duration, ease: E.linear });
  // 0 · don't measure meaning, measure surprise
  tl.tween(ch.axes, 1, { at: 0.05, dur: 1.6, ease: E.draw });
  tl.tween(ch.shannon, 1, { at: v.on(0, "Shannon's"), dur: 0.6, ease: E.enter });
  tl.tween(ch.meaning, 1, { at: v.on(0, 'meaning'), dur: 0.4, ease: E.enter });
  tl.tween(ch.strike, 1, { at: v.after(0, 'meaning') - 0.1, dur: 0.4, ease: E.move });
  tl.tween(ch.meaning, 0, { at: v.on(0, 'surprise') - 0.1, dur: 0.4, ease: E.move });
  tl.tween(ch.surpriseW, 1, { at: v.on(0, 'surprise'), dur: 0.9, ease: E.move });
  // 1 · the sun rose / snow in July
  tl.tween(ch.curve, 1, { at: v.at(1), dur: 1.3, ease: E.draw });
  tl.tween(ch.sunrose, 1, { at: v.on(1, 'sun'), dur: 0.5, ease: E.pop });
  tl.tween(ch.nonews, 1, { at: v.on(1, 'no news'), dur: 0.4, ease: E.enter });
  tl.tween(ch.snowjuly, 1, { at: v.on(1, 'Snow'), dur: 0.6, ease: E.pop });
  tl.tween(ch.bignews, 1, { at: v.on(1, 'stop'), dur: 0.4, ease: E.enter });
  tl.tween(ch.rare, 1, { at: v.on(1, 'Rare'), dur: 0.5, ease: E.enter });
  tl.tween(ch.ex, 1, { at: v.end(1) + 0.1, dur: 0.5, ease: E.move }); // the two examples leave
  // 2 · sun ½, clouds ¼, rain ⅛, snow ⅛
  tl.tween(ch.b0, 1, { at: v.on(2, 'sun'), dur: 0.6, ease: E.pop });
  tl.tween(ch.b1, 1, { at: v.on(2, 'clouds'), dur: 0.6, ease: E.pop });
  tl.tween(ch.b2, 1, { at: v.on(2, 'rain'), dur: 0.6, ease: E.pop });
  tl.tween(ch.b3, 1, { at: v.on(2, 'snow'), dur: 0.6, ease: E.pop });
  // 3 · read the surprise off the curve
  tl.tween(ch.r0, 1, { at: v.on(3, '1'), dur: 0.6, ease: E.move });
  tl.tween(ch.r1, 1, { at: v.on(3, '2'), dur: 0.6, ease: E.move });
  tl.tween(ch.r2, 1, { at: v.on(3, '3'), dur: 0.6, ease: E.move });
  tl.tween(ch.r3, 1, { at: v.on(3, '3#2'), dur: 0.6, ease: E.move });
  tl.tween(ch.unit, 1, { at: v.on(3, '1'), dur: 0.5, ease: E.enter });
  tl.tween(ch.reads, 1, { at: v.end(3) + 0.3, dur: 0.6, ease: E.move });
  // 4 · entropy = average surprise, weighted by how often
  tl.tween(ch.avgW, 1, { at: v.at(4), dur: 0.6, ease: E.enter });
  tl.tween(ch.unit, 0, { at: v.at(4), dur: 0.4, ease: E.move });
  tl.tween(ch.weigh, 1, { at: v.on(4, 'weighted'), dur: 1.4, ease: E.linear });
  tl.tween(ch.terms, 1, { at: v.on(4, 'weighted'), dur: 1.4, ease: E.linear });
  // 5 · the weighted pieces as numbers, before they are added up
  tl.tween(ch.termsDec, 1, { at: v.at(5), dur: 0.6, ease: E.move });
  tl.tween(ch.termsOut, 1, { at: v.at(6), dur: 0.35, ease: E.move });
  // 5 · H = 1.75 bits; remember it
  tl.tween(ch.n175, 1, { at: v.on(5, '1.75') - 0.1, dur: 0.6, ease: E.pop });
  tl.tween(ch.avgW, 0, { at: v.on(5, '1.75') - 0.1, dur: 0.4, ease: E.move });
  tl.tween(ch.pin, 1, { at: v.on(5, 'Remember'), dur: 0.9, ease: E.move });
  // 6 · flatten: 2 bits
  tl.tween(ch.flat, 1, { at: v.at(6), dur: 1.2, ease: E.move });
  tl.tween(ch.flatStack, 1, { at: v.on(6, 'peaks'), dur: 0.6, ease: E.pop });
  tl.tween(ch.four, 1, { at: v.on(6, 'four'), dur: 0.5, ease: E.enter });
  tl.tween(ch.n2, 1, { at: v.on(6, '2'), dur: 0.5, ease: E.pop });
  // 7 · near-certain: entropy collapses
  tl.tween(ch.n2, 0, { at: v.at(7), dur: 0.3, ease: E.move });
  tl.tween(ch.cert, 1, { at: v.on(7, 'near-certain') - 0.1, dur: 1.2, ease: E.move });
  tl.tween(ch.n042, 1, { at: v.on(7, 'collapses'), dur: 0.5, ease: E.pop });
  tl.tween(ch.knew, 1, { at: v.on(7, 'you'), dur: 0.5, ease: E.enter });
  // 8 · back to the sky; short codewords
  tl.tween(ch.n042, 0, { at: v.at(8), dur: 0.3, ease: E.move });
  tl.tween(ch.knew, 0, { at: v.at(8), dur: 0.3, ease: E.move });
  tl.tween(ch.stackO, 0, { at: v.at(8), dur: 0.5, ease: E.move });
  tl.tween(ch.back, 1, { at: v.at(8), dur: 1.2, ease: E.move });
  tl.set(ch.weigh, 0, v.at(8) + 0.6);
  tl.tween(ch.codeNote, 1, { at: v.on(8, 'short'), dur: 0.5, ease: E.enter });
  tl.tween(ch.c0, 1, { at: v.on(8, '0'), dur: 0.5, ease: E.pop });
  tl.tween(ch.c1, 1, { at: v.on(8, '10'), dur: 0.5, ease: E.pop });
  tl.tween(ch.c2, 1, { at: v.on(8, '110'), dur: 0.5, ease: E.pop });
  tl.tween(ch.c3, 1, { at: v.on(8, '111'), dur: 0.5, ease: E.pop });
  // 9 · average length 1.75 = H; the floor
  tl.set(ch.stackO, 1, v.at(9) - 0.05);
  tl.tween(ch.codeNote, 0, { at: v.at(9), dur: 0.4, ease: E.move });
  tl.tween(ch.weigh, 1, { at: v.at(9), dur: 1.4, ease: E.linear });
  tl.tween(ch.avgL, 1, { at: v.at(9), dur: 0.5, ease: E.enter });
  tl.tween(ch.nAvg, 1, { at: v.on(9, '1.75') - 0.1, dur: 0.5, ease: E.pop });
  tl.tween(ch.dock, 1, { at: v.on(9, 'exactly'), dur: 0.9, ease: E.move });
  tl.tween(ch.hfloor, 1, { at: v.on(9, 'floor'), dur: 0.6, ease: E.draw });
  tl.tween(ch.ghost, 1, { at: v.on(9, 'no code'), dur: 1.1, ease: E.linear });
  return { tl, ch };
}
const scene = buildScene();
const { ch } = scene;
type S = SceneState;
const g = (s: S, k: keyof typeof ch) => s.get(ch[k]);
const mix3 = (a: number[], b: number[], c: number[], f: number, ce: number, bk: number, i: number) =>
  lerp(lerp(lerp(a[i], b[i], f), c[i], ce), a[i], bk);

export function Render({ s }: { s: SceneState }) {
  const life = g(s, 'life');
  const axes = g(s, 'axes');
  const curve = g(s, 'curve');
  const ex = g(s, 'ex');
  const f = smooth(g(s, 'flat'));
  const ce = smooth(g(s, 'cert'));
  const bk = smooth(g(s, 'back'));
  const appear = [g(s, 'b0'), g(s, 'b1'), g(s, 'b2'), g(s, 'b3')];
  const rise = [g(s, 'r0'), g(s, 'r1'), g(s, 'r2'), g(s, 'r3')].map(smooth);
  const code = [g(s, 'c0'), g(s, 'c1'), g(s, 'c2'), g(s, 'c3')];
  const reads = g(s, 'reads');
  const weigh = g(s, 'weigh');
  const stackO = g(s, 'stackO');
  const pin = smooth(g(s, 'pin'));
  const dock = smooth(g(s, 'dock'));
  const hfloor = g(s, 'hfloor');
  const ghost = g(s, 'ghost');
  const terms = g(s, 'terms');
  const termsDec = smooth(g(s, 'termsDec'));
  const termsOut = g(s, 'termsOut');

  // the four skies now
  const sky = [0, 1, 2, 3].map((i) => {
    const p = mix3(BASE, FLAT, CERT, f, ce, bk, i);
    const bits = surprise(p);
    const x = px(p) + mix3(DX.base, DX.flat, DX.cert, f, ce, bk, i);
    const w = mix3(W.base, W.flat, W.cert, f, ce, bk, i);
    return { p, bits, x, w };
  });
  // the stack: each piece is chance × bits
  let acc = 0;
  const pieces = sky.map((k, i) => {
    const h = k.p * k.bits * BIT;
    const bottom = FLOOR - acc;
    acc += h;
    const u = smooth(clamp(weigh * 1.6 - i * 0.2));
    const barH = k.bits * BIT * rise[i];
    return {
      x: lerp(k.x, SX, u),
      w: lerp(k.w, SW, u),
      bottom: lerp(FLOOR, bottom, u),
      h: lerp(barH, h, u),
      u,
    };
  });
  const stackTop = FLOOR - acc;

  // a light running down the curve, always
  const run = (life * 0.16) % 1;
  const runB = 6 * (1 - run);
  const runP = 2 ** -runB;

  // labels under the floor
  const baseL = (1 - f) + ramp(bk, 0.5, 1); // the base sky's labels
  const flatL = f * (1 - ramp(ce, 0, 0.35));
  const certL = ramp(ce, 0.5, 1) * (1 - ramp(bk, 0, 0.35));
  const bigNums: { o: number; n: string; label: string; size?: number }[] = [
    { o: g(s, 'n2'), n: '2', label: 'H, the most' },
    { o: g(s, 'n042'), n: '≈ 0.42', label: 'H', size: 64 },
    { o: g(s, 'nAvg'), n: '1.75', label: '' },
  ];
  const n175 = g(s, 'n175');
  const hx = lerp(lerp(SX + 96, 1200, pin), SX - SW / 2 - 34, dock);
  const hy = lerp(lerp(300, 76, pin), py(1.75) + 12, dock);
  const hs = lerp(80, 34, pin);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE_HI} />
          <stop offset="0.25" stopColor={BLUE} />
          <stop offset="1" stopColor={BLUE_LO} />
        </linearGradient>
        <linearGradient id={`${ID}-under`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={INK} stopOpacity={0.1} />
          <stop offset="1" stopColor={INK} stopOpacity={0.02} />
        </linearGradient>
      </defs>

      {/* axes */}
      <line x1={OX} y1={FLOOR} x2={OX} y2={lerp(FLOOR, 96, smooth(axes))} stroke={INK} strokeOpacity={0.6} strokeWidth={3} />
      <line x1={OX} y1={FLOOR} x2={lerp(OX, XR + 20, smooth(axes))} y2={FLOOR} stroke={INK} strokeOpacity={0.6} strokeWidth={3} />
      <T x={XR} y={566} size={26} anchor="end" color={DIM} o={ramp(axes, 0.6, 1)}>how likely →</T>
      <T x={OX - 12} y={lerp(300, 82, smooth(g(s, 'surpriseW')))} size={lerp(64, 30, smooth(g(s, 'surpriseW')))}
        anchor={g(s, 'surpriseW') > 0.5 ? 'start' : 'start'} weight={700} color={INK} o={g(s, 'surpriseW')}>
        surprise ↑
      </T>
      <T x={1200} y={76} size={24} anchor="end" color={DIM} o={g(s, 'shannon') * (1 - ex)}>Shannon, 1948</T>
      {g(s, 'meaning') > 0.01 && (
        <g opacity={g(s, 'meaning')}>
          <T x={600} y={318} size={72} anchor="middle" weight={700} color={DIM}>meaning</T>
          <Strike x1={448} x2={752} y={296} u={g(s, 'strike')} />
        </g>
      )}

      {/* the curve of surprise */}
      {curve > 0.01 && (
        <g>
          <path d={CURVE} fill="none" stroke={INK} strokeOpacity={0.12} strokeWidth={14}
            strokeDasharray={`${CURVE_LEN * curve} ${CURVE_LEN}`} />
          <path d={CURVE} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round"
            strokeDasharray={`${CURVE_LEN * curve} ${CURVE_LEN}`} />
          {curve >= 1 && (
            <g>
              <circle cx={px(runP)} cy={py(runB)} r={14} fill={INK} opacity={0.12} />
              <circle cx={px(runP)} cy={py(runB)} r={5} fill={INK} opacity={0.75} />
            </g>
          )}
        </g>
      )}

      {/* two examples on the curve */}
      {ex < 1 && (
        <g opacity={1 - ex}>
          {g(s, 'sunrose') > 0.01 && (
            <g opacity={g(s, 'sunrose')}>
              <circle cx={px(0.95)} cy={py(surprise(0.95))} r={11 * g(s, 'sunrose')} fill={INK} />
              <T x={px(0.95)} y={420} size={30} anchor="end" weight={700}>The sun rose</T>
              <T x={px(0.95)} y={456} size={26} anchor="end" color={DIM} o={g(s, 'nonews')}>no news</T>
            </g>
          )}
          {g(s, 'snowjuly') > 0.01 && (
            <g opacity={g(s, 'snowjuly')}>
              <circle cx={px(0.03)} cy={py(surprise(0.03))} r={13 * g(s, 'snowjuly')} fill={INK} />
              <circle cx={px(0.03)} cy={py(surprise(0.03))} r={28} fill={INK} opacity={0.14 * g(s, 'snowjuly')} />
              <T x={270} y={186} size={34} weight={700}>Snow in July</T>
              <T x={270} y={222} size={26} color={DIM} o={g(s, 'bignews')}>big news</T>
              <T x={270} y={268} size={30} weight={700} o={g(s, 'rare')}>rare = informative</T>
            </g>
          )}
        </g>
      )}

      {/* bit ticks on the surprise axis, and the reading lines */}
      {[1, 2, 3].map((b, k) => {
        const r = rise[k === 2 ? 2 : k];
        if (r < 0.6) return null;
        const o = ramp(r, 0.6, 1);
        const xFrom = sky[k === 2 ? 2 : k].x - 22;
        return (
          <g key={b}>
            <line x1={OX} x2={OX + (xFrom - OX) * o} y1={py(b)} y2={py(b)} stroke={INK} strokeWidth={2} strokeDasharray="6 7"
              opacity={0.8 * (1 - reads)} />
            <line x1={OX - 8} x2={OX} y1={py(b)} y2={py(b)} stroke={INK} strokeWidth={3} opacity={o} />
            <T x={OX - 14} y={py(b) + 9} size={26} anchor="end" weight={600} o={o}>{b === 1 ? '1 bit' : `${b} bits`}</T>
          </g>
        );
      })}
      <T x={1200} y={116} size={24} anchor="end" color={DIM} o={g(s, 'unit')}>1 bit = a fair coin landing heads</T>

      {/* the four skies: a bead on the floor, then a bar up to the curve, then a codeword */}
      {sky.map((k, i) => {
        const a = appear[i];
        if (a < 0.01) return null;
        const barH = k.bits * BIT * rise[i];
        const top = FLOOR - barH;
        const cu = code[i];
        const len = CODES[i].length;
        return (
          <g key={i}>
            {barH > 1 && (
              <rect x={k.x - k.w / 2} y={top} width={k.w} height={barH} rx={Math.min(6, k.w / 3)}
                fill={`url(#${ID}-bar)`} opacity={1 - 0.35 * cu} />
            )}
            {cu > 0.01 &&
              CODES[i].split('').map((_, j) => {
                const y0 = FLOOR - len * BIT + j * BIT;
                const o = clamp(cu * 1.4 - j * 0.2);
                return (
                  <g key={j} opacity={o}>
                    <rect x={k.x - k.w / 2 + 2} y={y0 + 3} width={k.w - 4} height={BIT - 6} rx={7} fill="#0f2a55" stroke={BLUE_HI}
                      strokeWidth={2} />
                  </g>
                );
              })}
            {cu > 0.01 && (
              <text x={k.x} fontSize={30} textAnchor="middle" fontWeight={700} fontFamily={MONO} fill={INK}>
                {CODES[i].split('').map((bitc, j) => (
                  <tspan key={j} x={k.x} y={FLOOR - len * BIT + j * BIT + BIT / 2 + 11} opacity={clamp(cu * 1.4 - j * 0.2)}>
                    {bitc}
                  </tspan>
                ))}
              </text>
            )}
            <circle cx={k.x} cy={top} r={lerp(5, 11, a) * (k.w < 20 ? 0.6 : 1)} fill={BLUE_HI} opacity={cu > 0.5 ? 0 : 1} />
            <circle cx={k.x} cy={top} r={22 * bump(a)} fill={BLUE_HI} opacity={0.3} />
          </g>
        );
      })}

      {/* names and chances under the floor */}
      <g opacity={clamp(baseL)}>
        <T x={px(0.5)} y={536} size={28} anchor="middle" weight={600} o={appear[0]}>sun ½</T>
        <T x={px(0.25)} y={536} size={28} anchor="middle" weight={600} o={appear[1]}>clouds ¼</T>
        <T x={px(0.125)} y={570} size={28} anchor="middle" weight={600} o={appear[2]}>
          {appear[3] > 0.5 ? 'rain ⅛ · snow ⅛' : 'rain ⅛'}
        </T>
      </g>
      <T x={px(0.25)} y={536} size={28} anchor="middle" weight={600} o={flatL * (1 - g(s, 'four'))}>¼ each</T>
      <T x={OX + 4} y={536} size={28} weight={700} o={flatL * g(s, 'four')}>four equal outcomes, ¼ each</T>
      <g opacity={certL}>
        <T x={px(0.94)} y={536} size={28} anchor="middle" weight={600}>sun, near-certain</T>
        <T x={px(0.02) + 6} y={536} size={28} anchor="start" weight={600}>three rare skies</T>
        <T x={XR} y={170} size={24} anchor="end" color={DIM}>an example: 94%, 2%, 2%, 2%</T>
      </g>
      <T x={px(0.94)} y={430} size={30} anchor="end" weight={700} o={g(s, 'knew')}>you already knew</T>
      <T x={1200} y={116} size={24} anchor="end" color={DIM} o={g(s, 'codeNote')}>code = each sky in 0s and 1s</T>

      {/* the stack: average surprise */}
      <T x={SX} y={180} size={30} anchor="middle" weight={700} o={g(s, 'avgW')}>entropy</T>
      <T x={SX} y={212} size={24} anchor="middle" color={DIM} o={g(s, 'avgW')}>average surprise</T>
      {weigh > 0.001 && stackO > 0.01 && (
        <g opacity={stackO}>
          {pieces.map((pc, i) =>
            pc.h > 0.3 ? (
              <rect key={i} x={pc.x - pc.w / 2} y={pc.bottom - pc.h} width={pc.w} height={pc.h} rx={2}
                fill={`url(#${ID}-bar)`} stroke="#0b1220" strokeWidth={1.5} opacity={0.5 + 0.5 * pc.u} />
            ) : null,
          )}
          {terms > 0.01 && termsOut < 1 &&
            pieces.map((pc, i) => {
              const o = smooth(clamp(terms * 1.6 - i * 0.2)) * (1 - termsOut);
              if (o < 0.01) return null;
              const y = pc.bottom - pc.h / 2 + 8;
              return (
                <g key={`t${i}`} opacity={o}>
                  {i > 0 && <T x={SX + SW / 2 + 12} y={y} size={22} weight={600} color={DIM} o={termsDec}>+</T>}
                  <T x={SX + SW / 2 + 12 + (i > 0 ? 18 * termsDec : 0)} y={y} size={22} weight={600}>{TERMS_DEC[i]}</T>
                </g>
              );
            })}
          {weigh >= 1 && (
            <line x1={SX - SW / 2 - 10} x2={SX + SW / 2 + 10} y1={stackTop} y2={stackTop} stroke={AMBER} strokeWidth={3} />
          )}
        </g>
      )}
      {/* the most four outcomes can have */}
      {g(s, 'flatStack') > 0.01 && (
        <g opacity={g(s, 'flatStack') * (1 - bk)}>
          <line x1={SX - SW / 2 - 14} x2={SX + SW / 2 + 14} y1={py(2)} y2={py(2)} stroke={INK} strokeWidth={2.5} strokeDasharray="5 5" />
          <T x={SX + SW / 2 + 18} y={py(2) + 8} size={22} color={DIM}>max</T>
        </g>
      )}
      {bigNums.map(({ o, n, label, size }, k) =>
        o > 0.01 ? (
          <g key={k} opacity={o}>
            {label && <T x={SX} y={226} size={26} anchor="middle" color={DIM}>{label}</T>}
            <T x={SX - 10} y={300} size={size ?? 80} anchor="middle" weight={700} color={AMBER}>{n}</T>
            {label && <T x={SX} y={336} size={26} anchor="middle" color={INK}>bits</T>}
          </g>
        ) : null,
      )}
      {/* H = 1.75: said big, then pinned in the corner, then docked on the stack */}
      {n175 > 0.01 && (
        <g opacity={Math.min(1, n175 * 2)}>
          <T x={SX} y={226} size={26} anchor="middle" color={DIM} o={1 - pin}>H, entropy</T>
          <T x={SX} y={336} size={26} anchor="middle" o={1 - pin}>bits</T>
          <T x={hx} y={hy} size={hs} anchor="end" weight={700} color={dock > 0.5 ? AMBER_HI : AMBER}>1.75</T>
          <T x={hx - hs * 2.05} y={hy} size={hs} anchor="end" weight={700} color={dock > 0.5 ? AMBER_HI : AMBER} o={pin}>H =</T>
          <T x={hx - hs * 4.3} y={hy} size={24} anchor="end" color={DIM} o={pin * ramp(f, 0, 0.3) * (1 - ramp(bk, 0.6, 1))}>
            first sky:
          </T>
        </g>
      )}
      <T x={SX} y={226} size={26} anchor="middle" color={DIM} o={g(s, 'avgL')}>average length, in bits</T>
      {/* the floor no code can beat */}
      {hfloor > 0.01 && (
        <g>
          <line x1={SX - SW / 2 - 24} x2={lerp(SX - SW / 2 - 24, SX + SW / 2 + 24, hfloor)} y1={py(1.75)} y2={py(1.75)}
            stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
          <T x={1200} y={116} size={26} anchor="end" weight={700} o={hfloor}>no code goes below H</T>
          <T x={1200} y={150} size={22} anchor="end" color={DIM} o={ramp(hfloor, 0.5, 1)}>
            exact here: every chance is a power of ½
          </T>
        </g>
      )}
      {ghost > 0 && ghost < 1 && (
        <rect x={SX - SW / 2 + 6} width={SW - 12}
          y={py(1.75) + 34 * bump(ramp(ghost, 0, 0.45)) - 0}
          height={FLOOR - py(1.75) - 34 * bump(ramp(ghost, 0, 0.45))}
          fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="6 5"
          opacity={(1 - ramp(ghost, 0.6, 1)) * 0.9}
          transform={`translate(0 ${-10 * bump(ramp(ghost, 0.45, 0.8))})`} />
      )}
    </g>
  );
}
export const vizScene = () => scene;
