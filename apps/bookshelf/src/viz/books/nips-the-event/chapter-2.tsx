// The Event, chapter 2: the secret d walks the curve y² = x³ + 7 from G to the public point P; the note's real digest
// and the signature (R, s) satisfy s·G = R + e·P, which anyone can check without d.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { hexToBits, sha256Hex } from '../../primitives/sha256';
import recording from './chapter-2.voice.json';
import {
  AMBER, Check, DIGEST, DIM, DigestGrid, FONT, GREEN, GridDefs, INK, KeyBlock, Label, MATH, MONO, NodeBox, PubPoint,
  SKY, SKY_HI, Struck, VIOLET, breathe, clamp, lerp, smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID_ = 'nips-the-event-2';

// ───────────────────────── data, worked out once ─────────────────────────

/** a made-up secret: 64 hex digits, the same every time */
const SECRET = (() => {
  const r = mulberry32(4242);
  let s = '';
  for (let i = 0; i < 64; i++) s += Math.floor(r() * 16).toString(16);
  return s;
})();
const SECRET_ROWS = [0, 1, 2, 3].map((i) => SECRET.slice(i * 16, i * 16 + 16));
const SECRET_SHORT = `${SECRET.slice(0, 4)}…${SECRET.slice(-4)}`;

const NOTE = 'GM nostr';
const NOTE_BITS = hexToBits(sha256Hex(NOTE));
const LONG_LINES = ['This one is a much', 'longer note, and it', 'goes on… (made up)'];
const LONG_BITS = hexToBits(sha256Hex(LONG_LINES.join(' ')));

// the curve y² = x³ + 7 over the reals; `u` slides the plot to the right to make room on the left
const X_MIN = -2.2;
const X_MAX = 3.2;
const X_NOSE = Math.cbrt(-7);
const YC = 275;
const YS = 35;
const plotX0 = (u: number) => lerp(520, 640, u);
const sx = (x: number, u: number) => plotX0(u) + ((x - X_MIN) / (X_MAX - X_MIN)) * (1200 - plotX0(u));
const sy = (y: number) => YC - y * YS;
const cy = (x: number) => Math.sqrt(Math.max(0, x * x * x + 7));
const N_CURVE = 140;
const CURVE_XS = Array.from({ length: N_CURVE }, (_, i) => X_NOSE + (X_MAX - X_NOSE) * Math.pow(i / (N_CURVE - 1), 1.15));
/** the curve as one path from the top right, round the nose, to the bottom right */
const curvePts = (u: number) => {
  const up = CURVE_XS.slice().reverse().map((x) => [sx(x, u), sy(cy(x))] as const);
  const down = CURVE_XS.slice(1).map((x) => [sx(x, u), sy(-cy(x))] as const);
  return [...up, ...down];
};
const pathOf = (pts: readonly (readonly [number, number])[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

/** the same curve over a small prime field: the scattered dots (a sketch with p = 97) */
const PRIME = 97;
const FIELD_DOTS: [number, number][] = [];
for (let x = 0; x < PRIME; x++) {
  const r = (x * x * x + 7) % PRIME;
  for (let y = 0; y < PRIME; y++) if ((y * y) % PRIME === r) FIELD_DOTS.push([x, y]);
}

// points on the curve (curve x, branch sign)
const pt = (x: number, sgn: number, u: number) => ({ x: sx(x, u), y: sy(sgn * cy(x)) });
/** the hop chain: a sketch, not the real d hops */
const HOPS: [number, number][] = [
  [-1.5, 1], [0.9, -1], [2.6, 1], [-0.4, -1], [1.6, 1], [-1.75, -1], [2.2, -1], [1.2, 1],
];
const G_AT = HOPS[0];
const P_AT = HOPS[HOPS.length - 1];
const R_AT: [number, number] = [0.2, -1];

// the equation s·G = R + e·P, one symbol at a time
const EQ = [
  { t: 's', w: 'times' },
  { t: '·', w: 'times' },
  { t: 'G', w: 'G' },
  { t: '=', w: 'equals' },
  { t: 'R', w: 'R#2' },
  { t: '+', w: 'plus' },
  { t: 'e', w: 'hash' },
  { t: '·', w: 'times#2' },
  { t: 'P', w: 'P' },
] as const;
const EQ_W = [30, 22, 40, 52, 40, 52, 30, 22, 36];
const EQ_SCALE = (fin: number) => lerp(1, 56 / 48, fin);
const EQ_COL = (t: string) => (t === 'e' ? DIGEST : t === 'P' ? GREEN : t === '·' || t === '=' || t === '+' ? DIM : INK);

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const on = voice.on;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: one enormous secret number
  const keyIn = ch('keyIn');
  tl.tween(keyIn, 1, { at: 0.1, dur: 0.8, ease: ease.enter });
  const digits = ch('digits');
  tl.tween(digits, 64, { at: on(0, 'one') - 0.3, dur: on(0, 'random') - on(0, 'one') + 0.3, ease: ease.linear });
  const bytes = ch('bytes');
  tl.tween(bytes, 1, { at: on(0, 'enormous'), dur: 0.5, ease: ease.enter });
  const nsec = ch('nsec');
  tl.tween(nsec, 1, { at: on(0, 'nsec'), dur: 0.5, ease: ease.enter });
  const left = ch('left');
  tl.tween(left, 1, { at: on(0, 'Everything') - 0.1, dur: 1.0, ease: ease.move });
  const derived = ch('derived');
  tl.tween(derived, 1, { at: on(0, 'Everything') + 0.3, dur: 0.9, ease: ease.draw });
  const shrink = ch('shrink');
  tl.tween(shrink, 1, { at: on(1, 'public') - 0.1, dur: 1.2, ease: ease.move });
  for (const c of [bytes, nsec, derived]) tl.tween(c, 0, { at: on(1, 'public') - 0.1, dur: 0.5, ease: ease.move });

  // line 1: the curve
  const curve = ch('curve');
  tl.tween(curve, 1, { at: on(1, 'walks'), dur: 2.0, ease: ease.draw });
  const curveName = ch('curveName');
  tl.tween(curveName, 1, { at: on(1, 'secp256k1'), dur: 0.5, ease: ease.enter });
  const eqn = ch('eqn');
  tl.tween(eqn, 1, { at: on(1, 'y'), dur: 2.0, ease: ease.linear });
  const reals = ch('reals');
  tl.tween(reals, 1, { at: on(1, 'reals'), dur: 0.5, ease: ease.enter });
  const field = ch('field');
  tl.tween(field, 1, { at: on(1, 'huge') - 0.1, dur: 1.0, ease: ease.enter });
  const out1 = voice.end(1) + 0.15;
  tl.tween(reals, 0, { at: out1, dur: 0.6, ease: ease.move });
  tl.tween(field, 0, { at: out1, dur: 0.6, ease: ease.move });

  // line 2: hop from G to P
  const gIn = ch('gIn');
  tl.tween(gIn, 1, { at: on(2, 'fixed') - 0.05, dur: 0.5, ease: ease.pop });
  const gNote = ch('gNote');
  tl.tween(gNote, 1, { at: on(2, 'everyone'), dur: 0.5, ease: ease.enter });
  const hops = ch('hops');
  const arcs = ch('arcs', 1);
  const hopStart = on(2, 'add');
  const hopEnd = on(2, 'public') + 0.2;
  tl.tween(hops, HOPS.length - 1, { at: hopStart, dur: hopEnd - hopStart, ease: (u: number) => Math.pow(u, 1.7) });
  const easy = ch('easy');
  tl.tween(easy, 1, { at: on(2, 'Each'), dur: 0.5, ease: ease.enter });
  const pLabel = ch('pLabel');
  tl.tween(pLabel, 1, { at: on(2, 'public') + 0.2, dur: 0.5, ease: ease.enter });
  const pEq = ch('pEq');
  tl.tween(pEq, 1, { at: on(2, 'P') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(easy, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(gNote, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(curveName, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });

  // line 3: forward is fast, backward is lost
  const fwd = ch('fwd');
  tl.tween(fwd, 1, { at: on(3, 'finding') - 0.05, dur: 0.6, ease: ease.draw });
  const fast = ch('fast');
  tl.tween(fast, 1, { at: on(3, 'microseconds'), dur: 0.5, ease: ease.enter });
  const back = ch('back');
  tl.tween(back, 1, { at: on(3, 'finding#2') - 0.05, dur: 2.4, ease: ease.linear });
  const dead = ch('dead');
  tl.tween(dead, 1, { at: on(3, 'no'), dur: 0.5, ease: ease.enter });
  const ordinary = ch('ordinary');
  tl.tween(ordinary, 1, { at: on(3, 'ordinary'), dur: 0.5, ease: ease.enter });
  const out3 = voice.end(3) + 0.1;
  for (const c of [fwd, fast, back, dead, ordinary, pEq, arcs]) tl.tween(c, 0, { at: out3, dur: 0.6, ease: ease.move });

  // line 4: hash the note
  const slide = ch('slide');
  tl.tween(slide, 1, { at: voice.at(4), dur: 1.2, ease: ease.move });
  const noteIn = ch('noteIn');
  tl.tween(noteIn, 1, { at: on(4, 'note') - 0.3, dur: 0.5, ease: ease.enter });
  const drop = ch('drop');
  tl.tween(drop, 1, { at: on(4, 'hashed'), dur: 0.7, ease: ease.move });
  const gridIn = ch('gridIn');
  tl.tween(gridIn, 1, { at: on(4, 'hashed') + 0.2, dur: 0.7, ease: ease.enter });
  const settle = ch('settle');
  tl.tween(settle, 1, { at: on(4, 'real'), dur: 1.7, ease: ease.linear });
  const bitsOut = ch('bitsOut');
  tl.tween(bitsOut, 1, { at: on(4, 'two'), dur: 0.5, ease: ease.enter });
  const longIn = ch('longIn');
  tl.tween(longIn, 1, { at: on(4, 'any') - 0.25, dur: 0.4, ease: ease.enter });
  const longDrop = ch('longDrop');
  tl.tween(longDrop, 1, { at: on(4, 'length') - 0.1, dur: 0.6, ease: ease.move });
  const settle2 = ch('settle2');
  tl.tween(settle2, 1, { at: on(4, 'length') + 0.3, dur: 0.9, ease: ease.linear });
  const anyLen = ch('anyLen');
  tl.tween(anyLen, 1, { at: on(4, 'any'), dur: 0.4, ease: ease.enter });
  // back to the note's own digest for the signature
  const restore = ch('restore');
  tl.tween(restore, 1, { at: voice.end(4) + 0.2, dur: 0.7, ease: ease.linear });
  tl.tween(anyLen, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.move });

  // line 5: the signature (R, s) and the equation
  tl.tween(eqn, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  const sigLabel = ch('sigLabel');
  tl.tween(sigLabel, 1, { at: on(5, 'two'), dur: 0.5, ease: ease.enter });
  const rIn = ch('rIn');
  tl.tween(rIn, 1, { at: on(5, 'R') - 0.05, dur: 0.6, ease: ease.pop });
  const sIn = ch('sIn');
  tl.tween(sIn, 1, { at: on(5, 's,') - 0.05, dur: 0.6, ease: ease.pop });
  const fromDigest = ch('fromDigest');
  tl.tween(fromDigest, 1, { at: on(5, 'digest') - 0.05, dur: 0.6, ease: ease.draw });
  const fromSecret = ch('fromSecret');
  tl.tween(fromSecret, 1, { at: on(5, 'secret') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(fromDigest, 0, { at: on(5, 'magic'), dur: 0.5, ease: ease.move });
  tl.tween(fromSecret, 0, { at: on(5, 'magic'), dur: 0.5, ease: ease.move });
  const eq = ch('eq');
  EQ.forEach((sym, i) => tl.tween(eq, i + 1, { at: on(5, sym.w) - 0.05, dur: 0.3, ease: ease.enter }));
  const eNote = ch('eNote');
  tl.tween(eNote, 1, { at: on(5, 'challenge'), dur: 0.5, ease: ease.enter });

  // line 6: everything in it is public; anyone can verify without d
  const pubSig = ch('pubSig');
  const pubDig = ch('pubDig');
  const pubKey = ch('pubKey');
  tl.tween(pubSig, 1, { at: on(6, 'signature'), dur: 0.5, ease: ease.pop });
  tl.tween(pubDig, 1, { at: on(6, 'digest'), dur: 0.5, ease: ease.pop });
  tl.tween(pubKey, 1, { at: on(6, 'pubkey'), dur: 0.5, ease: ease.pop });
  const verIn = ch('verIn');
  tl.tween(verIn, 1, { at: on(6, 'Any') - 0.1, dur: 0.5, ease: ease.enter });
  const relayOk = ch('relayOk');
  tl.tween(relayOk, 1, { at: on(6, 'relay'), dur: 0.8, ease: ease.move });
  const clientOk = ch('clientOk');
  tl.tween(clientOk, 1, { at: on(6, 'client'), dur: 0.8, ease: ease.move });
  const dLine = ch('dLine');
  tl.tween(dLine, 1, { at: on(6, 'without#2') - 0.1, dur: 0.8, ease: ease.draw });
  const dOut = ch('dOut');
  tl.tween(dOut, 1, { at: on(6, 'd.') - 0.1, dur: 0.5, ease: ease.enter });

  // line 7: one secret, one point, one equation
  const fin = ch('fin');
  tl.tween(fin, 1, { at: voice.at(7) - 0.3, dur: 1.4, ease: ease.move });
  const strikes = ch('strikes');
  tl.tween(strikes, 1, { at: on(7, 'registration') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(strikes, 2, { at: on(7, 'recovery') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(strikes, 3, { at: on(7, 'permission') - 0.1, dur: 0.6, ease: ease.enter });
  const say1 = ch('say1');
  const say2 = ch('say2');
  const say3 = ch('say3');
  tl.tween(say1, 1, { at: on(7, 'secret'), dur: 0.5, ease: ease.enter });
  tl.tween(say2, 1, { at: on(7, 'public'), dur: 0.5, ease: ease.enter });
  tl.tween(say3, 1, { at: on(7, 'equation'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 320, k: 1.03 }, { at: voice.at(7) + 1.2, dur: 9, ease: ease.move });

  return {
    tl, cam, clock, left, keyIn, digits, bytes, nsec, derived, shrink, curve, curveName, eqn, reals, field, gIn, gNote, hops,
    easy, arcs, pLabel, pEq, fwd, fast, back, dead, ordinary, slide, noteIn, drop, gridIn, settle, bitsOut, longIn, longDrop,
    settle2, anyLen, restore, sigLabel, rIn, sIn, fromDigest, fromSecret, eq, eNote, pubSig, pubDig, pubKey, verIn,
    relayOk, clientOk, dLine, dOut, fin, strikes, say1, say2, say3,
  };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

const GRID = { x: 80, y: 190, cell: 18 };

function PublicTag({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={clamp(u * 2)} transform={`translate(${x},${y}) scale(${0.7 + 0.3 * u})`}>
      <rect x={-46} y={-17} width={92} height={34} rx={17} fill="#0a2416" stroke={GREEN} strokeWidth={2} />
      <text x={0} y={7} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill={GREEN}>
        public
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.clock);
  const slide = smooth(s.get(S.slide));
  const fin = smooth(s.get(S.fin));
  const curveOp = 1 - fin;
  const shrink = smooth(s.get(S.shrink));

  // ── the key: big at first, then small in the corner, then one of the final three ──
  const lu = smooth(s.get(S.left));
  const keyBig = { x: lerp(330, 60, lu), y: 160, w: lerp(620, 540, lu), h: 220 };
  const keySmall = { x: 50, y: 50, w: 300, h: 90 };
  const keyFin = { x: 60, y: 248, w: 360, h: 110 };
  const kPos = {
    x: lerp(lerp(keyBig.x, keySmall.x, shrink), keyFin.x, fin),
    y: lerp(lerp(keyBig.y, keySmall.y, shrink), keyFin.y, fin),
    w: lerp(lerp(keyBig.w, keySmall.w, shrink), keyFin.w, fin),
    h: lerp(lerp(keyBig.h, keySmall.h, shrink), keyFin.h, fin),
  };
  const digits = Math.floor(s.get(S.digits));
  const dOut = s.get(S.dOut) * (1 - fin);

  // ── the curve ──
  const curveU = s.get(S.curve);
  const pts = curvePts(slide);
  const drawn = Math.max(2, Math.round(pts.length * curveU));
  // a spark that travels the curve, the chapter's slow life
  const sparkAt = Math.floor(((t * 0.06) % 1) * (pts.length - 1));
  const spark = pts[sparkAt];

  const G = pt(G_AT[0], G_AT[1], slide);
  const Pp = pt(P_AT[0], P_AT[1], slide);
  const R = pt(R_AT[0], R_AT[1], slide);
  const P = { x: lerp(Pp.x, 640, fin), y: lerp(Pp.y, 300, fin) };
  const hops = s.get(S.hops);
  const hopIdx = Math.floor(hops);
  const hopFrac = hops - hopIdx;
  const pReached = hops >= HOPS.length - 1 - 1e-3;

  // ── the grid ──
  const gridIn = s.get(S.gridIn) * (1 - fin);
  const restore = s.get(S.restore);
  const longPhase = s.get(S.longDrop) > 0.5 && restore < 0.5;
  const gridBits = longPhase ? LONG_BITS : NOTE_BITS;
  const gridSettle = restore > 0 ? (restore < 0.5 ? 0 : (restore - 0.5) * 2) : longPhase ? s.get(S.settle2) : s.get(S.settle);

  // ── the equation ──
  const eqN = s.get(S.eq);
  const eqBox = { cx: lerp(915, 1010, fin), y: lerp(300, 318, fin) };
  const eqTotal = EQ_W.reduce((a, b) => a + b, 0) * EQ_SCALE(fin);
  const eqSize = lerp(48, 56, fin);

  const sigOp = Math.max(s.get(S.rIn), s.get(S.sIn)) * (1 - fin);
  const noteU = s.get(S.noteIn);
  const dropU = smooth(s.get(S.drop));
  const longU = s.get(S.longIn);
  const longDropU = smooth(s.get(S.longDrop));
  const verIn = s.get(S.verIn) * (1 - fin);

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <GridDefs id={ID_} />
        <linearGradient id={`${ID_}-curve`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SKY_HI} />
          <stop offset="1" stopColor={SKY} />
        </linearGradient>
      </defs>

      {/* the prime-field sketch: scattered dots behind the curve */}
      {s.get(S.field) > 0.01 &&
        FIELD_DOTS.map(([x, y], i) => (
          <circle key={i} cx={560 + (x / PRIME) * 640} cy={60 + (y / PRIME) * 430} r={3.2} fill={DIGEST} opacity={0.5 * s.get(S.field) * clamp(s.get(S.field) * 3 - (i % 7) / 7)} />
        ))}

      {/* the curve */}
      {curveU > 0.01 && curveOp > 0.01 && (
        <g opacity={curveOp}>
          <line x1={plotX0(slide)} x2={1210} y1={YC} y2={YC} stroke={DIM} strokeOpacity={0.22} strokeWidth={1.5} />
          <path d={pathOf(pts.slice(0, drawn))} fill="none" stroke={SKY} strokeWidth={14} strokeOpacity={0.1} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathOf(pts.slice(0, drawn))} fill="none" stroke={`url(#${ID_}-curve)`} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          {curveU >= 1 && <circle cx={spark[0]} cy={spark[1]} r={5} fill="#ffffff" opacity={0.85} />}
          {curveU >= 1 && <circle cx={spark[0]} cy={spark[1]} r={14} fill={SKY} opacity={0.18} />}
        </g>
      )}
      <Label x={500} y={302} text="secp256k1" size={36} color={SKY} weight={700} anchor="end" opacity={s.get(S.curveName) * (1 - slide)} />
      <Label x={500} y={342} text="drawn over the reals" size={26} color={INK} weight={500} anchor="end" opacity={s.get(S.reals)} />
      <Label x={500} y={380} text="real thing: integers mod a prime" size={24} color={DIGEST} weight={500} anchor="end" opacity={s.get(S.field)} />
      <Label x={500} y={410} text="dots: a sketch with a small prime" size={22} color={DIM} weight={500} anchor="end" opacity={s.get(S.field)} />
      {/* the curve's equation, written in its mouth */}
      {(() => {
        const e = s.get(S.eqn);
        if (e <= 0.01) return null;
        const parts = [
          { txt: 'y² ', at: 0 },
          { txt: '= ', at: 0.25 },
          { txt: 'x³ ', at: 0.45 },
          { txt: '+ 7', at: 0.75 },
        ];
        return (
          <text x={sx(1.25, slide)} y={YC + 15} textAnchor="middle" fontFamily={MATH} fontStyle="italic" fontSize={42} fill={INK} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 6 }}>
            {parts.map((p) => (
              <tspan key={p.txt} opacity={clamp((e - p.at) * 5)}>
                {p.txt}
              </tspan>
            ))}
          </text>
        );
      })()}

      {/* the hop chain from G to P */}
      {hops > 0.001 && curveOp > 0.01 && s.get(S.arcs) > 0.01 && (
        <g opacity={curveOp * s.get(S.arcs)}>
          {HOPS.slice(0, -1).map((h, i) => {
            const u = clamp(hops - i);
            if (u <= 0.001) return null;
            const a = pt(h[0], h[1], slide);
            const b = pt(HOPS[i + 1][0], HOPS[i + 1][1], slide);
            const mx = (a.x + b.x) / 2;
            const my = Math.min(a.y, b.y) - 70 - Math.abs(a.x - b.x) * 0.12;
            const done = u >= 1;
            return (
              <g key={i}>
                <path d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`} fill="none" stroke={AMBER} strokeWidth={done ? 2 : 3} strokeOpacity={done ? 0.4 : 0.9} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} />
                {done && i < HOPS.length - 2 && <circle cx={b.x} cy={b.y} r={6} fill={AMBER} opacity={0.7} />}
              </g>
            );
          })}
          {/* the moving walker */}
          {hops < HOPS.length - 1 && (() => {
            const a = pt(HOPS[hopIdx][0], HOPS[hopIdx][1], slide);
            const b = pt(HOPS[Math.min(hopIdx + 1, HOPS.length - 1)][0], HOPS[Math.min(hopIdx + 1, HOPS.length - 1)][1], slide);
            const mx = (a.x + b.x) / 2;
            const my = Math.min(a.y, b.y) - 70 - Math.abs(a.x - b.x) * 0.12;
            const v = 1 - hopFrac;
            const x = v * v * a.x + 2 * v * hopFrac * mx + hopFrac * hopFrac * b.x;
            const y = v * v * a.y + 2 * v * hopFrac * my + hopFrac * hopFrac * b.y;
            return <circle cx={x} cy={y} r={9} fill={AMBER} />;
          })()}
        </g>
      )}
      <Label x={sx(0.4, slide)} y={92} text="each hop is easy" size={28} color={AMBER} opacity={s.get(S.easy)} />
      <Label x={sx(0.4, slide)} y={124} text="a sketch: far fewer hops than d" size={22} color={DIM} weight={500} opacity={s.get(S.easy)} />

      {/* G */}
      {s.get(S.gIn) > 0.01 && curveOp > 0.01 && (
        <g opacity={curveOp}>
          <circle cx={G.x} cy={G.y} r={11 * s.get(S.gIn)} fill="#ffffff" />
          <circle cx={G.x} cy={G.y} r={20} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
          <Label x={G.x - 24} y={G.y - 8} text="G" size={36} font={MATH} weight={700} anchor="end" />
          <Label x={G.x - 24} y={G.y + 24} text="same for everyone" size={22} color={DIM} weight={500} anchor="end" opacity={s.get(S.gNote)} />
        </g>
      )}

      {/* R, a point of the signature */}
      {s.get(S.rIn) > 0.01 && curveOp > 0.01 && (
        <g opacity={curveOp}>
          <circle cx={R.x} cy={R.y} r={11 * s.get(S.rIn)} fill={INK} />
          <circle cx={R.x} cy={R.y} r={20 + 14 * Math.max(s.get(S.relayOk) * (1 - s.get(S.relayOk)), s.get(S.clientOk) * (1 - s.get(S.clientOk))) * 4} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
          <Label x={R.x + 24} y={R.y + 30} text="R" size={36} font={MATH} weight={700} anchor="start" />
        </g>
      )}

      {/* P, the public key */}
      {pReached && (
        <g>
          <PubPoint x={P.x} y={P.y} r={lerp(12, 24, fin)} pulse={breathe(t, 2.2) * (0.4 + 0.6 * s.get(S.say2))} />
          <Label x={P.x + 30} y={P.y - 18} text="P" size={40} font={MATH} weight={700} color={GREEN} anchor="start" opacity={s.get(S.pLabel) * (1 - fin)} />
          <Label x={P.x + 30} y={P.y + 14} text="pubkey" size={24} color={GREEN} weight={600} anchor="start" opacity={s.get(S.pLabel) * (1 - fin)} />
          <PublicTag x={P.x + 70} y={P.y + 48} u={s.get(S.pubKey) * (1 - fin)} />
        </g>
      )}
      <Label x={280} y={215} text="P = d × G" size={60} font={MATH} weight={700} color={GREEN} opacity={s.get(S.pEq)} />

      {/* line 3: forward fast, backward lost */}
      {(() => {
        const f = s.get(S.fwd);
        const b = s.get(S.back);
        if (f <= 0.01 && b <= 0.01) return null;
        const k0 = { x: keySmall.x + keySmall.w + 6, y: keySmall.y + keySmall.h / 2 };
        // the backward walk wanders into fog and stops
        const wander = `M${Pp.x - 6},${Pp.y + 20} C${Pp.x - 40},${Pp.y + 200} ${720},${470} ${600},${430} S${470},${330} ${520},${400} S${420},${470} ${360},${420}`;
        return (
          <g>
            {f > 0.01 && (
              <g opacity={f}>
                <path d={`M${k0.x},${k0.y} L${Pp.x - 22},${Pp.y - 8}`} stroke={AMBER} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - f} />
                <path d={`M${Pp.x - 22},${Pp.y - 8} l-18,-12 l2,20 Z`} fill={AMBER} opacity={f >= 0.99 ? 1 : 0} />
              </g>
            )}
            <g opacity={s.get(S.fast)}>
              <circle cx={600} cy={76} r={18} fill="none" stroke={INK} strokeWidth={3} />
              <rect x={596} y={50} width={8} height={7} fill={INK} />
              <line x1={600} y1={76} x2={600 + 12 * Math.sin(t * 6)} y2={76 - 12 * Math.cos(t * 6)} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
              <Label x={630} y={80} text="d → P: about 15 µs" size={30} color={INK} anchor="start" />
              <Label x={630} y={104} text="one benchmark" size={20} color={DIM} weight={500} anchor="start" />
            </g>
            {b > 0.01 && (
              <g>
                {/* fog */}
                {Array.from({ length: 26 }, (_, i) => {
                  const r = mulberry32(900 + i)();
                  const r2 = mulberry32(1900 + i)();
                  return <circle key={i} cx={330 + r * 330 + Math.sin(t * 0.5 + i) * 10} cy={350 + r2 * 130} r={26 + (i % 5) * 8} fill={DIM} opacity={0.05 * clamp(b * 2)} />;
                })}
                <path d={wander} fill="none" stroke={GREEN} strokeWidth={3} strokeDasharray="7 9" opacity={0.85 * (1 - 0.6 * clamp((b - 0.6) * 2.5))} pathLength={1} />
                <path d={wander} fill="none" stroke="#0a0e1a" strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={-b} opacity={1} />
              </g>
            )}
            <g opacity={s.get(S.dead)}>
              <rect x={328} y={388} width={10} height={70} rx={5} fill={INK} />
              <path d="M300,410 l24,24 M324,410 l-24,24" stroke="#fb7185" strokeWidth={5} strokeLinecap="round" />
              <Label x={330} y={330} text="P → d: no fast way known" size={30} color="#fb7185" weight={700} />
              <Label x={330} y={366} text="on ordinary computers" size={24} color={DIM} weight={500} opacity={s.get(S.ordinary)} />
            </g>
          </g>
        );
      })()}

      {/* line 4: the note and its digest */}
      {noteU > 0.01 && gridIn < 1.01 && (() => {
        const x = lerp(390, GRID.x + 144, dropU);
        const y = lerp(70, GRID.y + 144, dropU);
        const k = 1 - 0.85 * dropU;
        if (dropU >= 0.99) return null;
        return (
          <g transform={`translate(${x},${y}) scale(${k})`} opacity={noteU * (1 - dropU * 0.5)}>
            <rect x={0} y={0} width={190} height={64} rx={14} fill="#122136" stroke={SKY} strokeWidth={2.4} />
            <text x={95} y={42} textAnchor="middle" fontFamily={MONO} fontSize={28} fill={INK}>
              {NOTE}
            </text>
          </g>
        );
      })()}
      {longU > 0.01 && longDropU < 0.99 && (() => {
        const x = lerp(370, GRID.x + 144, longDropU);
        const y = lerp(60, GRID.y + 144, longDropU);
        const k = 1 - 0.85 * longDropU;
        return (
          <g transform={`translate(${x},${y}) scale(${k})`} opacity={longU * (1 - longDropU * 0.5)}>
            <rect x={0} y={0} width={268} height={108} rx={14} fill="#122136" stroke={SKY} strokeWidth={2.4} />
            {LONG_LINES.map((l, i) => (
              <text key={i} x={14} y={32 + i * 30} fontFamily={MONO} fontSize={20} fill={INK}>
                {l}
              </text>
            ))}
          </g>
        );
      })()}
      <DigestGrid id={ID_} x={GRID.x} y={GRID.y} cell={GRID.cell} bits={gridBits} settle={gridSettle} flick={t} appear={gridIn} />
      <Label x={392} y={214} text="SHA-256" size={28} color={SKY} weight={700} anchor="start" opacity={gridIn} />
      <Label x={392} y={472} text="256 bits out" size={26} color={INK} weight={600} anchor="start" opacity={s.get(S.bitsOut) * (1 - fin)} />
      <Label x={392} y={436} text="any length in" size={26} color={SKY_HI} weight={600} anchor="start" opacity={s.get(S.anyLen)} />
      <PublicTag x={438} y={420} u={s.get(S.pubDig) * (1 - fin)} />

      {/* line 5: the signature pair */}
      {sigOp > 0.01 && (
        <g opacity={sigOp}>
          <Label x={392} y={258} text="signature" size={26} color={INK} weight={600} anchor="start" opacity={s.get(S.sigLabel)} />
          {[
            { n: 'R', x: 392, u: s.get(S.rIn) },
            { n: 's', x: 492, u: s.get(S.sIn) },
          ].map((b) =>
            b.u > 0.01 ? (
              <g key={b.n} opacity={clamp(b.u * 2)}>
                <rect x={b.x} y={276} width={84} height={64} rx={12} fill="#141c2e" stroke={INK} strokeWidth={2.4} />
                <text x={b.x + 42} y={322} textAnchor="middle" fontFamily={MATH} fontStyle="italic" fontWeight={700} fontSize={40} fill={INK}>
                  {b.n}
                </text>
              </g>
            ) : null,
          )}
          <PublicTag x={484} y={368} u={s.get(S.pubSig)} />
          {/* built from the digest and the secret */}
          {s.get(S.fromDigest) > 0.01 && (
            <path d={`M${GRID.x + 290},${GRID.y + 150} Q${400},${330} ${430},${342}`} fill="none" stroke={DIGEST} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - s.get(S.fromDigest)} opacity={s.get(S.fromDigest)} />
          )}
          {s.get(S.fromSecret) > 0.01 && (
            <path d={`M${keySmall.x + 200},${keySmall.y + keySmall.h + 6} Q${470},${200} ${530},${274}`} fill="none" stroke={AMBER} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - s.get(S.fromSecret)} opacity={s.get(S.fromSecret)} />
          )}
        </g>
      )}

      {/* the equation s·G = R + e·P */}
      {eqN > 0.01 && (() => {
        let x = eqBox.cx - eqTotal / 2;
        return (
          <g>
            {fin > 0.01 && (
              <rect x={eqBox.cx - eqTotal / 2 - 30} y={eqBox.y - 56} width={eqTotal + 60} height={84} rx={18} fill="#0f1b2d" stroke={INK} strokeOpacity={0.6} strokeWidth={2} opacity={fin} />
            )}
            {EQ.map((sym, i) => {
              const u = clamp(eqN - i);
              const w = EQ_W[i] * EQ_SCALE(fin);
              const cx = x + w / 2;
              x += w;
              if (u <= 0.01) return null;
              return (
                <text key={i} x={cx} y={eqBox.y} textAnchor="middle" fontFamily={MATH} fontStyle={/[a-zA-Z]/.test(sym.t) ? 'italic' : 'normal'} fontWeight={700} fontSize={eqSize} fill={EQ_COL(sym.t)} opacity={u} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 6 }}>
                  {sym.t}
                </text>
              );
            })}
          </g>
        );
      })()}
      <Label x={eqBox.cx + eqTotal / 2 - 60} y={eqBox.y + 42} text="e = hash challenge" size={24} color={DIGEST} weight={600} opacity={s.get(S.eNote) * (1 - fin)} />

      {/* line 6: verifiers */}
      {verIn > 0.01 && (
        <g opacity={verIn}>
          <NodeBox x={700} y={46} w={160} h={58} label="client" color={SKY} size={26} lit={s.get(S.clientOk)} />
          <NodeBox x={890} y={46} w={160} h={58} label="relay" color={VIOLET} size={26} lit={s.get(S.relayOk)} />
          {s.get(S.clientOk) > 0.01 && (
            <line x1={780} y1={108} x2={780 + (eqBox.cx - 90 - 780) * s.get(S.clientOk)} y2={108 + (eqBox.y - 60 - 108) * s.get(S.clientOk)} stroke={SKY} strokeWidth={2.5} strokeDasharray="5 6" />
          )}
          {s.get(S.relayOk) > 0.01 && (
            <line x1={970} y1={108} x2={970 + (eqBox.cx + 40 - 970) * s.get(S.relayOk)} y2={108 + (eqBox.y - 60 - 108) * s.get(S.relayOk)} stroke={VIOLET} strokeWidth={2.5} strokeDasharray="5 6" />
          )}
          <Check x={860} y={50} r={17} u={s.get(S.clientOk)} />
          <Check x={1050} y={50} r={17} u={s.get(S.relayOk)} />
        </g>
      )}
      {/* the line from d that never connects */}
      {s.get(S.dLine) > 0.01 && fin < 0.99 && (
        <g opacity={1 - fin}>
          {Array.from({ length: 18 }, (_, i) => {
            const u = (i / 17) * 0.72;
            if (u > 0.72 * s.get(S.dLine)) return null;
            const a0 = { x: keySmall.x + keySmall.w + 8, y: keySmall.y + 70 };
            const c = { x: 520, y: 60 };
            const b0 = { x: 700, y: 76 };
            const v = 1 - u;
            return <circle key={i} cx={v * v * a0.x + 2 * v * u * c.x + u * u * b0.x} cy={v * v * a0.y + 2 * v * u * c.y + u * u * b0.y} r={3.5} fill={AMBER} opacity={0.8} />;
          })}
        </g>
      )}

      {/* the key */}
      <KeyBlock x={kPos.x} y={kPos.y} w={kPos.w} h={kPos.h} opacity={s.get(S.keyIn)} grey={dOut} lit={s.get(S.say1)}>
        {shrink < 0.99 && (
          <g opacity={1 - clamp(shrink * 2)}>
            {SECRET_ROWS.map((row, r) => (
              <text key={r} x={kPos.x + 215} y={kPos.y + 60 + r * 42} fontFamily={MONO} fontSize={34} fontWeight={600} fill={AMBER}>
                {row.slice(0, clamp(digits - r * 16, 0, 16))}
              </text>
            ))}
          </g>
        )}
        {shrink > 0.01 && (
          <text x={kPos.x + kPos.h * 0.8 + 22} y={kPos.y + kPos.h / 2 + 10} fontFamily={MONO} fontSize={lerp(24, 26, fin)} fontWeight={700} fill={dOut > 0.5 ? DIM : AMBER} opacity={clamp(shrink * 2 - 1)}>
            {`d = ${SECRET_SHORT}`}
          </text>
        )}
      </KeyBlock>
      <Label x={kPos.x + 180} y={kPos.y - 28} text="nsec" size={52} color={AMBER} weight={800} anchor="start" opacity={s.get(S.nsec)}>
        <tspan fontSize={30} fill={INK} fontWeight={600}>
          {'  = your secret key'}
        </tspan>
      </Label>
      <Label x={kPos.x + kPos.w / 2 + 40} y={kPos.y + kPos.h + 52} text="32 random bytes · an example" size={24} color={DIM} weight={500} opacity={s.get(S.bytes)} />
      {s.get(S.derived) > 0.01 &&
        [-60, 0, 60].map((dy, i) => (
          <g key={i} opacity={0.75 * s.get(S.derived)}>
            <path d={`M612,${280 + dy * 0.4} Q760,${280 + dy * 1.2} ${900},${280 + dy * 2.2}`} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="10 8" pathLength={1} />
            <circle cx={612 + (900 - 612) * s.get(S.derived)} cy={280 + dy * 2.2 * s.get(S.derived) + dy * 0.4 * (1 - s.get(S.derived))} r={6} fill={AMBER} />
          </g>
        ))}
      <Label x={930} y={290} text="everything else" size={28} color={INK} weight={500} anchor="start" opacity={s.get(S.derived)} />
      {/* d crossed out while others verify */}
      {dOut > 0.01 && (
        <g opacity={dOut}>
          <line x1={keySmall.x + 60} y1={keySmall.y + keySmall.h / 2 + 2} x2={keySmall.x + keySmall.w - 10} y2={keySmall.y + keySmall.h / 2 + 2} stroke="#fb7185" strokeWidth={4} strokeLinecap="round" />
          <Label x={keySmall.x + keySmall.w + 20} y={keySmall.y + 40} text="d: not needed" size={26} color={DIM} weight={600} anchor="start" />
        </g>
      )}

      {/* line 7: the three things */}
      {['registration', 'recovery desk', 'permission'].map((w, i) => (
        <Struck key={w} x={[240, 640, 1010][i]} y={150} text={w} size={30} strike={smooth(clamp((s.get(S.strikes) - i) * 1.6 - 0.4))} opacity={clamp(s.get(S.strikes) - i) * fin} />
      ))}
      <Label x={240} y={440} text="one secret number" size={28} color={AMBER} opacity={s.get(S.say1) * fin} />
      <Label x={640} y={440} text="one public point" size={28} color={GREEN} opacity={s.get(S.say2) * fin} />
      <Label x={1010} y={440} text="an equation anyone can check" size={28} color={INK} opacity={s.get(S.say3) * fin} />
    </Camera>
  );
}
export const vizScene = () => scene;
