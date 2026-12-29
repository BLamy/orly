// The Answer Audits Itself, chapter 1: a field of possible answers under four constraint lenses; a long search
// wanders, a guess lands, the lenses audit it, and the open part becomes the next, narrower search.
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER, Cross, DATE, DIM, GREEN, GREEN_HI, INK, LOC, REL, ROSE, SRC, Glow, Padlock, T, clamp, lerp, mix, ramp, smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'arex-1';

// ───────────── geometry ─────────────
const C = { x: 640, y: 310 };
const A = 82; // lens centre offset on each axis
const R = 145; // lens radius
interface Lens { name: string; q: string; color: string; cx: number; cy: number; side: -1 | 1; row: number; strength: number; verdict: string }
const LENSES: Lens[] = [
  { name: 'date', q: 'right date?', color: DATE, cx: C.x - A, cy: C.y - A, side: -1, row: 150, strength: 0.9, verdict: 'strong' },
  { name: 'location', q: 'right place?', color: LOC, cx: C.x + A, cy: C.y - A, side: 1, row: 150, strength: 0.85, verdict: 'strong' },
  { name: 'source', q: 'good source?', color: SRC, cx: C.x - A, cy: C.y + A, side: -1, row: 410, strength: 0.35, verdict: 'weak' },
  { name: 'relationship', q: 'relationship holds?', color: REL, cx: C.x + A, cy: C.y + A, side: 1, row: 410, strength: 0, verdict: 'open' },
];
const CHIP_X = (side: number) => (side < 0 ? 96 : 948);
const BAR_W = 230;
const rimPoint = (l: Lens) => {
  const dx = l.cx - C.x, dy = l.cy - C.y, d = Math.hypot(dx, dy);
  return { x: l.cx + (dx / d) * R, y: l.cy + (dy / d) * R };
};
const inLens = (l: Lens, x: number, y: number) => Math.hypot(x - l.cx, y - l.cy) < R;

// The field: about 700 possible answers (a made-up example), a jittered grid so it reads as even texture.
interface Dot { x: number; y: number; ph: number; in4: boolean; inSR: boolean }
const DOTS: Dot[] = (() => {
  const rand = mulberry32(7141);
  const out: Dot[] = [];
  const cols = 36, rows = 19;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = 58 + (i + 0.5 + (rand() - 0.5) * 0.8) * (1164 / cols);
      const y = 58 + (j + 0.5 + (rand() - 0.5) * 0.8) * (530 / rows);
      out.push({ x, y, ph: rand() * Math.PI * 2, in4: false, inSR: false });
    }
  // the tiny joint fit: make sure about ten answers sit in it
  const patch = [[-14, -10], [10, -16], [0, 4], [-20, 12], [16, 10], [-4, -26], [24, -4], [-26, -4], [6, 22], [-8, 24]];
  for (const [dx, dy] of patch) out.push({ x: C.x + dx, y: C.y + dy, ph: rand() * Math.PI * 2, in4: false, inSR: false });
  for (const d of out) {
    d.in4 = LENSES.every((l) => inLens(l, d.x, d.y));
    d.inSR = inLens(LENSES[2], d.x, d.y) && inLens(LENSES[3], d.x, d.y);
  }
  // keep the patch thin: drop grid dots that would crowd it
  return out.filter((d, k) => k >= cols * rows || !d.in4);
})();

// The source ∩ relationship lens: the next, narrower question.
const SR = (() => {
  const h = Math.sqrt(R * R - A * A);
  const top = { x: C.x, y: C.y + A - h }, bot = { x: C.x, y: C.y + A + h };
  return { top, bot, d: `M${top.x},${top.y} A${R},${R} 0 0 1 ${bot.x},${bot.y} A${R},${R} 0 0 1 ${top.x},${top.y} Z` };
})();

// The long search: hops over the field (0..5), then back over ground it already covered (6, 7).
const HOPS: [number, number][] = [[150, 560], [360, 482], [520, 52], [1180, 236], [1060, 566], [800, 578], [560, 576]];
const PATH_IDX = [0, 1, 2, 3, 4, 5, 6, 5, 4]; // visits; segment k goes PATH_IDX[k] → PATH_IDX[k+1]
const SEGS = PATH_IDX.length - 1;
const arc = (a: [number, number], b: [number, number]) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { a, b, c: [mx, my - len * (len < 300 ? 0.12 : 0.22)] as [number, number] };
};
const ARCS = PATH_IDX.slice(0, -1).map((p, k) => arc(HOPS[p], HOPS[PATH_IDX[k + 1]]));
const qAt = (s: { a: [number, number]; b: [number, number]; c: [number, number] }, u: number): [number, number] => [
  (1 - u) * (1 - u) * s.a[0] + 2 * (1 - u) * u * s.c[0] + u * u * s.b[0],
  (1 - u) * (1 - u) * s.a[1] + 2 * (1 - u) * u * s.c[1] + u * u * s.b[1],
];
/** partial quadratic from 0 to u (de Casteljau) as a path fragment */
const qPart = (s: { a: [number, number]; b: [number, number]; c: [number, number] }, u: number) => {
  const c1: [number, number] = [lerp(s.a[0], s.c[0], u), lerp(s.a[1], s.c[1], u)];
  const e = qAt(s, u);
  return `Q${c1[0]},${c1[1]} ${e[0]},${e[1]}`;
};

// The final, short search inside the narrow question.
const GUESS = { x: C.x, y: C.y };
const SHORT: [number, number][] = [[GUESS.x, GUESS.y], [626, 362], [656, 402], [632, 438]];
const SHORT_ARCS = SHORT.slice(0, -1).map((p, k) => arc(p, SHORT[k + 1]));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 336, k: 1 }, cameraInterp);
  const turn = tl.channel('turn', 0);
  const field = tl.channel('field', 0);
  const lensIn = LENSES.map((_, i) => tl.channel(`lens${i}`, 0));
  const gloss = tl.channel('gloss', 0);
  const patch = tl.channel('patch', 0);
  const fitLabel = tl.channel('fitLabel', 0);
  const hop = tl.channel('hop', 0);
  const trail = tl.channel('trail', 0);
  const pin = tl.channel('pin', 0);
  const repeat = tl.channel('repeat', 0);
  const guess = tl.channel('guess', 0);
  const guessLabel = tl.channel('guessLabel', 0);
  const ask = tl.channel('ask', 0);
  const chk = LENSES.map((_, i) => tl.channel(`chk${i}`, 0));
  const back = tl.channel('back', 0);
  const verdictA = tl.channel('verdictA', 0);
  const verdictB = tl.channel('verdictB', 0);
  const kept = tl.channel('kept', 0);
  const unres = tl.channel('unres', 0);
  const narrow = tl.channel('narrow', 0);
  const preserve = tl.channel('preserve', 0);
  const pursue = tl.channel('pursue', 0);
  const ghost = tl.channel('ghost', 0);
  const strike = tl.channel('strike', 0);
  const audit = tl.channel('audit', 0);
  const short = tl.channel('short', 0);
  const asym = tl.channel('asym', 0);

  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 336, k: 1.035 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the field; the four constraints arrive as the voice names "several constraints at the same time"
  tl.tween(field, 1, { at: 0, dur: 1.0, ease: ease.enter });
  const lensAt = [voice.on(0, 'satisfies'), voice.on(0, 'several'), voice.on(0, 'constraints'), voice.on(0, 'same')];
  lensIn.forEach((ch, i) => tl.tween(ch, 1, { at: lensAt[i] - 0.05, dur: 1.5, ease: ease.linear }));
  tl.tween(gloss, 1, { at: voice.on(0, 'constraints'), dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.move });

  // 1 — the overlap is tiny; the search wanders the field
  tl.tween(patch, 1, { at: voice.on(1, 'tiny') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(fitLabel, 1, { at: voice.on(1, 'tiny'), dur: 0.5, ease: ease.enter });
  tl.tween(trail, 1, { at: voice.on(1, 'searching') - 0.1, dur: 0.3, ease: ease.enter });
  const hopAt = [voice.on(1, 'searching'), voice.on(1, 'large'), voice.on(1, 'space'), voice.on(1, 'one'),
    voice.on(2, 'search'), voice.on(2, 'guaranteed'), voice.on(2, 'exhausted'), voice.on(2, 'directions')];
  hopAt.forEach((at, k) => tl.tween(hop, k + 1, { at, dur: k >= 6 ? 0.5 : 0.55, ease: ease.move }));

  // 2 — an early mistake survives; exhausted ground is walked again
  tl.tween(pin, 1, { at: voice.on(2, 'Early'), dur: 0.5, ease: ease.pop });
  tl.tween(repeat, 1, { at: voice.on(2, 'exhausted'), dur: 0.9, ease: ease.move });
  tl.tween(fitLabel, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });

  // 3 — a provisional answer exists; each constraint becomes a question
  tl.tween(trail, 0, { at: voice.at(3), dur: 0.7, ease: ease.move });
  tl.tween(pin, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(repeat, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(guess, 1, { at: voice.on(3, 'provisional'), dur: 0.6, ease: ease.pop });
  tl.tween(guessLabel, 1, { at: voice.on(3, 'provisional') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 336, k: 1.06 }, { at: voice.on(3, 'provisional'), dur: 1.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 336, k: 1.035 }, { at: voice.at(5), dur: 3, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(3, 'each'), dur: 1.2, ease: ease.linear });

  // 4 — four checks, on their words
  const chkAt = [voice.on(4, 'date'), voice.on(4, 'location'), voice.on(4, 'source'), voice.on(4, 'required')];
  chk.forEach((ch, i) => tl.tween(ch, 1, { at: chkAt[i] - 0.05, dur: 0.8, ease: ease.move }));
  tl.tween(guessLabel, 0, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.move });

  // 5 — more than pass or fail: supported, and how strongly
  tl.tween(back, 1, { at: voice.on(5, 'more'), dur: 1.0, ease: ease.move });
  tl.tween(verdictA, 1, { at: voice.on(5, 'supported') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(verdictB, 1, { at: voice.on(5, 'how') - 0.05, dur: 1.0, ease: ease.move });

  // 6 — the unresolved checks become the next, narrower question
  tl.tween(kept, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(unres, 1, { at: voice.on(6, 'unresolved'), dur: 1.4, ease: ease.linear });
  tl.tween(narrow, 1, { at: voice.on(6, 'next') - 0.05, dur: 1.4, ease: ease.draw });

  // 7 — a map: preserve, pursue
  tl.tween(preserve, 1, { at: voice.on(7, 'preserve') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(pursue, 1, { at: voice.on(7, 'pursue') - 0.05, dur: 0.8, ease: ease.enter });

  // 8 — not a longer search: audit, then search where the audit points
  tl.tween(asym, 1, { at: voice.on(8, 'asymmetry'), dur: 0.6, ease: ease.enter });
  tl.tween(ghost, 1, { at: voice.on(8, 'do'), dur: 0.5, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(8, 'merely'), dur: 0.7, ease: ease.draw });
  tl.tween(ghost, 0, { at: voice.after(8, 'longer') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(audit, 1, { at: voice.on(8, 'Audit') - 0.05, dur: 1.1, ease: ease.move });
  const shortAt = [voice.on(8, 'search#2'), voice.on(8, 'audit#2'), voice.on(8, 'points')];
  shortAt.forEach((at, k) => tl.tween(short, k + 1, { at: at - 0.05, dur: 0.5, ease: ease.move }));
  return { tl, cam, turn, field, lensIn, gloss, patch, fitLabel, hop, trail, pin, repeat, guess, guessLabel, ask, chk, back, verdictA, verdictB, kept, unres, narrow, preserve, pursue, ghost, strike, audit, short, asym };
}
const scene = buildScene();

/** The trail of the long search up to hop position h (segments 0..h) */
function trailPath(h: number, from = 0, to = SEGS) {
  let d = '';
  const end = Math.min(h, to);
  for (let k = from; k < Math.ceil(end) && k < to; k++) {
    const u = clamp(end - k);
    if (u <= 0) break;
    if (k === from || d === '') d += `M${ARCS[k].a[0]},${ARCS[k].a[1]}`;
    d += qPart(ARCS[k], u);
  }
  return d;
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const turn = g(scene.turn) * Math.PI * 2;
  const field = g(scene.field);
  const lensU = scene.lensIn.map((c) => g(c));
  const chk = scene.chk.map((c) => g(c));
  const hop = g(scene.hop);
  const trailO = g(scene.trail);
  const patch = g(scene.patch);
  const guess = g(scene.guess);
  const ask = g(scene.ask);
  const back = g(scene.back);
  const vA = g(scene.verdictA), vB = g(scene.verdictB);
  const kept = g(scene.kept), unres = g(scene.unres), narrow = g(scene.narrow);
  const preserve = g(scene.preserve), pursue = g(scene.pursue);
  const ghost = g(scene.ghost), strike = g(scene.strike), audit = g(scene.audit), short = g(scene.short);
  const asym = g(scene.asym);

  // where the search dot is now
  const seg = Math.min(SEGS - 1, Math.floor(hop));
  const searchPos = hop <= 0 ? HOPS[0] : qAt(ARCS[seg], clamp(hop - seg));
  const searching = trailO > 0.01;

  // per-lens state
  const lensPos = LENSES.map((l, i) => {
    const u = smooth(lensU[i]);
    const out = 1.9 - 0.9 * u;
    return { x: C.x + (l.cx - C.x) * out, y: C.y + (l.cy - C.y) * out, o: clamp(lensU[i] * 2.2) };
  });
  const verdictU = (i: number) => (i < 2 ? vA : vB);
  const verdictColor = (i: number) => (i < 2 ? GREEN_HI : AMBER);
  const dim = narrow * 0.55;

  // dots
  const dots = DOTS.map((d, k) => {
    const rr = Math.hypot(d.x - C.x, d.y - C.y);
    const appear = clamp(field * 1.6 - rr / 700);
    if (appear <= 0) return null;
    const near = searching ? Math.max(0, 1 - Math.hypot(d.x - searchPos[0], d.y - searchPos[1]) / 46) : 0;
    const tw = 0.5 + 0.18 * Math.sin(turn * 3 + d.ph);
    let fill = '#6b7b8c';
    let o = tw * appear;
    let r = 2.6;
    if (d.in4) {
      fill = mix('#6b7b8c', GREEN_HI, patch);
      o = lerp(o, 0.95, patch);
      r = lerp(2.6, 3.6, patch);
    }
    if (near > 0) { fill = mix(fill, '#e6f0ff', near); o = Math.max(o, near); r += near * 1.6; }
    if (!d.inSR) o *= 1 - dim;
    const dx = Math.sin(turn * 2 + d.ph) * 1.6, dy = Math.cos(turn * 2 + d.ph * 1.3) * 1.6;
    return <circle key={k} cx={d.x + dx} cy={d.y + dy} r={r} fill={fill} opacity={o} />;
  });

  // nested clip of all four lenses → the joint-fit patch
  const patchPulse = 0.5 + 0.5 * Math.sin(turn * 14);

  return (
    <Camera {...g(scene.cam)}>
      <defs>
        {LENSES.map((l, i) => (
          <clipPath key={i} id={`${ID}-clip${i}`}>
            <circle cx={lensPos[i].x} cy={lensPos[i].y} r={R} />
          </clipPath>
        ))}
        <radialGradient id={`${ID}-lens`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity="0.015" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
        </radialGradient>
        <radialGradient id={`${ID}-guess`}>
          <stop offset="0" stopColor="#b8f5b8" />
          <stop offset="0.45" stopColor={GREEN_HI} />
          <stop offset="1" stopColor={GREEN} />
        </radialGradient>
      </defs>

      {/* the field of possible answers */}
      <g>{dots}</g>

      {/* the lenses, with their verdict washes */}
      {LENSES.map((l, i) => {
        const p = lensPos[i];
        if (p.o < 0.01) return null;
        const solid = chk[i];
        const vu = verdictU(i);
        const stroke = vu > 0 ? mix(l.color, verdictColor(i), vu) : l.color;
        const washO = (i < 2 ? 0.07 + 0.05 * preserve : 0.05) * vu;
        return (
          <g key={i} opacity={p.o}>
            <circle cx={p.x} cy={p.y} r={R} fill={`url(#${ID}-lens)`} />
            {washO > 0.001 && <circle cx={p.x} cy={p.y} r={R} fill={verdictColor(i)} opacity={washO} />}
            <circle cx={p.x} cy={p.y} r={R} fill="none" stroke={stroke} strokeWidth={3 + solid * 1.5}
              strokeDasharray={solid >= 0.999 ? undefined : `${lerp(12, 60, solid)} ${lerp(9, 0.01, solid)}`}
              strokeDashoffset={-turn * 40} opacity={0.9} />
            <circle cx={p.x} cy={p.y} r={R + 7} fill="none" stroke={stroke} strokeWidth={8} opacity={0.08 + 0.1 * solid} />
          </g>
        );
      })}

      {/* the joint fit */}
      {patch > 0.01 && (
        <g opacity={patch}>
          <g clipPath={`url(#${ID}-clip0)`}><g clipPath={`url(#${ID}-clip1)`}><g clipPath={`url(#${ID}-clip2)`}><g clipPath={`url(#${ID}-clip3)`}>
            <rect x={C.x - 80} y={C.y - 80} width={160} height={160} fill={GREEN_HI} opacity={0.16 + 0.1 * patchPulse * (1 - guess)} />
          </g></g></g></g>
          <circle cx={C.x} cy={C.y} r={lerp(120, 46, smooth(patch))} fill="none" stroke={GREEN_HI}
            strokeWidth={2.5} opacity={(1 - g(scene.guess) * 0.7) * (0.55 + 0.35 * patchPulse)} />
        </g>
      )}

      {/* the narrow question: source ∩ relationship */}
      {narrow > 0.01 && (
        <g>
          <path d={SR.d} fill={AMBER} opacity={0.1 * narrow + 0.1 * pursue} />
          <path d={SR.d} fill="none" stroke={AMBER} strokeWidth={14} opacity={0.12 * narrow} />
          <path d={SR.d} fill="none" stroke="#ffe08a" strokeWidth={4.5} strokeDasharray="1400"
            strokeDashoffset={1400 * (1 - narrow)} strokeLinejoin="round" />
        </g>
      )}

      {/* the long search */}
      {searching && (
        <g opacity={trailO}>
          <path d={trailPath(hop, 0, 6)} fill="none" stroke="#dbe7f7" strokeWidth={2.5} strokeOpacity={0.6}
            strokeDasharray="2 7" strokeLinecap="round" />
          {hop > 6 && (
            <path d={trailPath(hop, 6, SEGS)} fill="none" stroke="#f4f8ff" strokeWidth={5} strokeOpacity={0.85 * g(scene.repeat)}
              strokeLinecap="round" />
          )}
          {HOPS.slice(1).map((p, k) => (hop >= k + 1 ? <circle key={k} cx={p[0]} cy={p[1]} r={4.5} fill="#dbe7f7" opacity={0.8} /> : null))}
          <Glow x={searchPos[0]} y={searchPos[1]} r={30} color="#dbe7f7" />
          <circle cx={searchPos[0]} cy={searchPos[1]} r={8} fill="#f4f8ff" />
        </g>
      )}
      {/* an early mistake */}
      {g(scene.pin) > 0.01 && (() => {
        const u = g(scene.pin);
        const [px, py] = HOPS[1];
        return (
          <g opacity={clamp(u * 1.5)}>
            <g transform={`translate(${px},${py}) scale(${u * 1.35})`}>
              <path d="M0,0 C-14,-18 -14,-34 0,-40 C14,-34 14,-18 0,0 Z" fill={ROSE} />
              <circle cx={0} cy={-26} r={6} fill="#2a0d14" />
            </g>
            <T x={px - 6} y={py + 44} size={28} color={ROSE} halo anchor="middle">early mistake</T>
          </g>
        );
      })()}
      {g(scene.repeat) > 0.01 && (
        <g opacity={g(scene.repeat)}>
          <T x={960} y={512} size={28} color={INK} halo>same ground again</T>
          <path d="M930,488 a14,14 0 1 1 -10,4" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round"
            transform={`rotate(${turn * 400} 930 502)`} />
        </g>
      )}

      {/* a struck-out ghost of the long search */}
      {ghost > 0.01 && (
        <g opacity={ghost}>
          <path d={trailPath(SEGS)} fill="none" stroke={mix('#dbe7f7', ROSE, strike)} strokeWidth={3} strokeOpacity={0.75} strokeDasharray="2 7" strokeLinecap="round" />
          {HOPS.map((p, k) => (
            <Cross key={k} x={p[0]} y={p[1]} s={0.9 * smooth(strike * 7 - k)} o={clamp(strike * 7 - k)} w={5} />
          ))}
        </g>
      )}

      {/* rays from the guess to each lens: the checks */}
      {LENSES.map((l, i) => {
        const u = chk[i];
        if (u <= 0.01) return null;
        const rp = rimPoint(l);
        const ex = lerp(GUESS.x, rp.x, clamp(u * 1.3)), ey = lerp(GUESS.y, rp.y, clamp(u * 1.3));
        const vu = verdictU(i);
        const col = vu > 0 ? mix(l.color, verdictColor(i), vu) : l.color;
        const pulse = (q: number) => {
          if (q <= 0 || q >= 1) return null;
          return <circle cx={lerp(GUESS.x, rp.x, q)} cy={lerp(GUESS.y, rp.y, q)} r={6} fill={col} />;
        };
        const auditQ = audit > 0 && audit < 1 ? clamp(audit * 1.25 - i * 0.08) : -1;
        return (
          <g key={i}>
            <line x1={GUESS.x} y1={GUESS.y} x2={ex} y2={ey} stroke={col} strokeWidth={2.5} opacity={0.8} />
            {pulse(u < 1 ? u : -1)}
            {pulse(back > 0 && back < 1 ? 1 - back : -1)}
            {pulse(auditQ)}
          </g>
        );
      })}

      {/* the guess */}
      {guess > 0.01 && (
        <g>
          <Glow x={GUESS.x} y={GUESS.y} r={42} color={GREEN_HI} o={clamp(guess)} />
          <circle cx={GUESS.x} cy={GUESS.y} r={22 * guess} fill="none" stroke={GREEN_HI} strokeWidth={2} opacity={0.6} />
          <circle cx={GUESS.x} cy={GUESS.y} r={12 * guess} fill={`url(#${ID}-guess)`} />
        </g>
      )}

      {/* the short search where the audit points */}
      {short > 0.01 && (
        <g>
          {SHORT_ARCS.map((a, k) => {
            const u = clamp(short - k);
            if (u <= 0) return null;
            return <path key={k} d={`M${a.a[0]},${a.a[1]} ${qPart(a, u)}`} fill="none" stroke={GREEN_HI} strokeWidth={4.5} strokeLinecap="round" />;
          })}
          {(() => {
            const k = Math.min(SHORT_ARCS.length - 1, Math.floor(short));
            const p = qAt(SHORT_ARCS[k], clamp(short - k));
            return (
              <g>
                {SHORT.slice(1).map((q, j) => (short >= j + 1 ? <circle key={j} cx={q[0]} cy={q[1]} r={5} fill={GREEN_HI} /> : null))}
                <Glow x={p[0]} y={p[1]} r={26} color={GREEN_HI} />
                <circle cx={p[0]} cy={p[1]} r={7} fill="#eafbea" />
              </g>
            );
          })()}
        </g>
      )}

      {/* lens names, questions, verdicts */}
      {LENSES.map((l, i) => {
        const p = lensPos[i];
        if (p.o < 0.01) return null;
        const x = CHIP_X(l.side);
        const y = l.row;
        const rp = rimPoint(l);
        const vu = verdictU(i);
        const qO = clamp(ask * 4 - i) * (1 - vu);
        const qBright = 0.6 + 0.4 * chk[i];
        const isKept = i < 2;
        const barW = BAR_W * l.strength * smooth(vu);
        const col = verdictColor(i);
        const pulseU = !isKept ? unres * (0.5 + 0.5 * Math.sin(turn * 30)) * (1 - preserve) : 0;
        const word = isKept && kept > 0.5 ? 'kept' : l.verdict;
        const wordSwap = isKept ? Math.abs(kept - 0.5) * 2 : 1;
        const lx = l.side < 0 ? x + 250 : x - 14;
        return (
          <g key={i} opacity={p.o}>
            <line x1={lx} y1={y - 10} x2={rp.x} y2={rp.y} stroke={l.color} strokeWidth={1.5} opacity={0.5} />
            <T x={x} y={y} size={34} color={l.color} weight={700} halo>{l.name}</T>
            <T x={x} y={y + 40} size={26} color={INK} weight={500} o={qO * qBright} halo>{l.q}</T>
            {vu > 0.01 && (
              <g opacity={clamp(vu * 2)}>
                <rect x={x} y={y + 22} width={BAR_W} height={16} rx={8} fill="#ffffff" opacity={0.07} />
                {pulseU > 0.01 && <rect x={x - 6} y={y + 16} width={BAR_W + 12} height={28} rx={14} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={pulseU * 0.8} />}
                {barW > 0.5 && <rect x={x} y={y + 22} width={barW} height={16} rx={8} fill={col} opacity={0.92} />}
                {l.strength === 0 && <T x={x + 10} y={y + 38} size={24} color={AMBER} weight={800}>?</T>}
                <g opacity={0.2 + 0.8 * wordSwap}>
                  <T x={x} y={y + 78} size={28} color={col} weight={700}>{word}</T>
                </g>
              </g>
            )}
          </g>
        );
      })}

      {/* labels */}
      <T x={96} y={292} size={30} color={INK} weight={600} o={clamp(field * 1.5)} halo>possible answers</T>
      <T x={96} y={326} size={22} color={DIM} weight={500} o={clamp(field * 1.5)} halo>made-up example</T>
      <T x={948} y={300} size={28} color={INK} weight={500} o={g(scene.gloss)} halo>constraint =</T>
      <T x={948} y={334} size={28} color={INK} weight={500} o={g(scene.gloss)} halo>a rule to meet</T>
      {g(scene.fitLabel) > 0.01 && (
        <g opacity={g(scene.fitLabel)}>
          <line x1={C.x + 48} y1={C.y + 2} x2={940} y2={312} stroke={GREEN_HI} strokeWidth={2} opacity={0.7} />
          <T x={948} y={320} size={30} color={GREEN_HI} weight={700} halo>the one joint fit</T>
        </g>
      )}
      {g(scene.guessLabel) > 0.01 && (
        <g opacity={g(scene.guessLabel)}>
          <line x1={C.x + 26} y1={C.y + 4} x2={940} y2={312} stroke={GREEN_HI} strokeWidth={2} opacity={0.7} />
          <T x={948} y={306} size={30} color={GREEN_HI} weight={700} halo>provisional</T>
          <T x={948} y={340} size={24} color={INK} weight={500} halo>= a first guess</T>
        </g>
      )}
      {narrow > 0.01 && (
        <g opacity={clamp(narrow * 1.6)}>
          <line x1={SR.bot.x + 52} y1={SR.bot.y - 70} x2={940} y2={312} stroke={AMBER} strokeWidth={2} opacity={0.7} />
          <T x={948} y={306} size={30} color={AMBER} weight={700} halo>next, narrower</T>
          <T x={948} y={340} size={30} color={AMBER} weight={700} halo>question</T>
        </g>
      )}
      {preserve > 0.01 && (
        <g opacity={preserve}>
          <Padlock x={566} y={146} s={0.95} color={GREEN_HI} />
          <T x={590} y={160} size={32} color={GREEN_HI} weight={800} halo>preserve</T>
        </g>
      )}
      {pursue > 0.01 && (
        <g opacity={pursue}>
          <path d={`M${570},${488} h26 m-11,-11 l11,11 l-11,11`} fill="none" stroke={AMBER} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
          <T x={606} y={500} size={32} color={AMBER} weight={800} halo>pursue</T>
        </g>
      )}
      <T x={640} y={64} size={26} color={INK} weight={500} anchor="middle" o={asym} halo>asymmetry: checking is easier than finding</T>
    </Camera>
  );
}
export const vizScene = () => scene;
