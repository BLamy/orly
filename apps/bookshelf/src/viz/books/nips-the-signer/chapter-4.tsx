// The Signer, chapter 4: the gold key gets sealed for the road. A password goes through the slow scrypt grinder and
// comes out as a 32-byte key; that key seals the gold key into a capsule; capsule, nonce and security byte line up
// into one 91-byte bar drawn to scale; the bar becomes the spec's ncryptsec string; then the grinder makes every
// guess slow.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  APP,
  CastDefs,
  Cross,
  DIM,
  GOLD,
  GoldKey,
  Halo,
  INK,
  LOCK,
  Label,
  MONO,
  Padlock,
  Person,
  Phone,
  RED,
  RELAY,
  TEALC,
  Tick,
  clamp,
  lerp,
  mix,
  qpt,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-the-signer-4';

// ───────────── the spec's test vector ─────────────
const NCRYPTSEC =
  'ncryptsec1qgg9947rlpvqu76pj5ecreduf9jxhselq2nae2kghhvd5g7dgjtcxfqtd67p9m0w57lspw8gsq6yphnm8623nsl8xn9j4jdzz84zm3frztj3z7s35vpzmqf6ksu8r89qk5z2zxfmu5gv8th8wclt0h4p';
const PER_LINE = 54;
const STRIP_LINES = Array.from({ length: Math.ceil(NCRYPTSEC.length / PER_LINE) }, (_, i) => NCRYPTSEC.slice(i * PER_LINE, (i + 1) * PER_LINE));
const STRIP_FS = 26;
const STRIP_Y = 230;

// ───────────── the 91-byte bar, 12 px a byte ─────────────
const BYTE = 12;
const BAR_X = 94;
const BAR_Y = 304;
const BAR_H = 140;
const PARTS = [
  { name: 'version', bytes: 1, color: '#94a3b8' },
  { name: 'log n', bytes: 1, color: '#cbd5e1' },
  { name: 'salt', bytes: 16, color: '#64748b' },
  { name: 'nonce', bytes: 24, color: TEALC },
  { name: 'security', bytes: 1, color: '#e2e8f0' },
  { name: 'ciphertext + tag', bytes: 48, color: GOLD },
];
const OFFS = PARTS.reduce<number[]>((a, p, i) => [...a, (a[i] ?? 0) + p.bytes], [0]);
const TOTAL = OFFS[PARTS.length]; // 91
const px = (byte: number) => BAR_X + byte * BYTE;

// ───────────── grinder ─────────────
const GR = { x: 640, y: 244, r: 92 };
const DIAL = { x: 494, y: 318 };
const ROW32_Y = 420;
const ROW32_X = 640 - (32 * 14) / 2;
// L2 places
const CAP = { x: 600, y: 304, w: 560, h: 196 };
const NONCE_ROW_X = 904;
const SEC_X = 290;

const GUESSES = ['123456', 'qwerty', 'nostr'];
const STREAM = ['letmein', 'dragon', 'hunter2', 'sunshine', 'monkey', 'abc123', 'iloveyou', 'trustno1'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the key, a raw backup (no!), then a password lock
  const keyIn = tl.channel('keyIn', 0);
  tl.tween(keyIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const kx = tl.channel('kx', 300);
  const ky = tl.channel('ky', 290);
  const ks = tl.channel('ks', 1.1);
  const paper = tl.channel('paper', 0);
  tl.tween(paper, 1, { at: voice.on(0, 'written down') - 0.1, dur: 0.6, ease: ease.enter });
  const writeP = tl.channel('writeP', 0);
  tl.tween(writeP, 1, { at: voice.on(0, 'written down') + 0.3, dur: 1.4, ease: ease.linear });
  const raw = tl.channel('raw', 0);
  tl.tween(raw, 1, { at: voice.on(0, 'raw nsec'), dur: 0.4, ease: ease.move });
  const no = tl.channel('no', 0);
  tl.tween(no, 1, { at: voice.on(0, 'disaster') - 0.1, dur: 0.5, ease: ease.draw });
  const lockIn = tl.channel('lockIn', 0);
  tl.tween(lockIn, 1, { at: voice.on(0, 'encrypts'), dur: 0.6, ease: ease.pop });
  tl.tween(paper, 0, { at: voice.on(0, 'encrypts') - 0.1, dur: 0.45, ease: ease.move });
  const nip = tl.channel('nip', 0);
  tl.tween(nip, 1, { at: voice.on(0, 'spec'), dur: 0.5, ease: ease.enter });
  const pwTag = tl.channel('pwTag', 0);
  tl.tween(pwTag, 1, { at: voice.on(0, 'password'), dur: 0.5, ease: ease.enter });

  // line 1: scrypt grinds the password into a 32-byte key
  const weak = tl.channel('weak', 0);
  tl.tween(weak, 1, { at: voice.on(1, 'weak'), dur: 0.8, ease: ease.linear });
  const scryptAt = voice.on(1, 'through scrypt');
  tl.tween(kx, 190, { at: scryptAt - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(ky, 300, { at: scryptAt - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(ks, 0.9, { at: scryptAt - 0.3, dur: 0.9, ease: ease.move });
  const grinder = tl.channel('grinder', 0);
  tl.tween(grinder, 1, { at: scryptAt - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(nip, 0, { at: scryptAt - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(pwTag, 0, { at: scryptAt - 0.2, dur: 0.4, ease: ease.move });
  const pwDrop = tl.channel('pwDrop', 0);
  tl.tween(pwDrop, 1, { at: voice.on(1, 'scrypt'), dur: 0.9, ease: ease.move });
  const grindSpin = tl.channel('grindSpin', 0);
  tl.tween(grindSpin, 1.4, { at: voice.on(1, 'scrypt') + 0.5, dur: 6, ease: ease.linear });
  const slowTag = tl.channel('slowTag', 0);
  tl.tween(slowTag, 1, { at: voice.on(1, 'built'), dur: 0.5, ease: ease.enter });
  const dial = tl.channel('dial', 0);
  tl.tween(dial, 1, { at: voice.on(1, 'log-n') - 0.1, dur: 0.5, ease: ease.enter });
  const needle = tl.channel('needle', 0); // 0 = 16, 1 = 20
  const out32 = tl.channel('out32', 0);
  tl.tween(out32, 1, { at: voice.on(1, 'Out comes'), dur: 1.6, ease: ease.linear });
  const tag32 = tl.channel('tag32', 0);
  tl.tween(tag32, 1, { at: voice.on(1, 'thirty-two-byte'), dur: 0.5, ease: ease.enter });
  const noStronger = tl.channel('noStronger', 0);
  tl.tween(noStronger, 1, { at: voice.on(1, 'no stronger'), dur: 0.5, ease: ease.enter });

  // line 2: the derived key seals the gold key into a capsule; tamper; nonce; security byte
  const l2 = voice.at(2);
  for (const c of [slowTag, noStronger]) tl.tween(c, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(grinder, 0, { at: l2, dur: 0.6, ease: ease.move });
  tl.tween(dial, 0, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(kx, CAP.x - 112, { at: l2, dur: 1.0, ease: ease.move });
  tl.tween(ky, CAP.y, { at: l2, dur: 1.0, ease: ease.move });
  tl.tween(ks, 0.85, { at: l2, dur: 1.0, ease: ease.move });
  const rowUp = tl.channel('rowUp', 0);
  tl.tween(rowUp, 1, { at: l2, dur: 1.0, ease: ease.move });
  const seal = tl.channel('seal', 0);
  tl.tween(seal, 1, { at: voice.on(2, 'seals'), dur: 1.0, ease: ease.move });
  tl.tween(tag32, 0, { at: voice.on(2, 'seals'), dur: 0.4, ease: ease.move });
  const cipher = tl.channel('cipher', 0);
  tl.tween(cipher, 1, { at: voice.on(2, 'authenticated') - 0.1, dur: 0.5, ease: ease.enter });
  const authTag = tl.channel('authTag', 0);
  tl.tween(authTag, 1, { at: voice.on(2, 'cipher'), dur: 0.5, ease: ease.enter });
  const tamper = tl.channel('tamper', 0);
  tl.tween(tamper, 1, { at: voice.on(2, 'tampering'), dur: 0.4, ease: ease.enter });
  const detect = tl.channel('detect', 0);
  tl.tween(detect, 1, { at: voice.on(2, 'detected'), dur: 0.4, ease: ease.pop });
  tl.tween(tamper, 0, { at: voice.on(2, 'detected') + 1.0, dur: 0.5, ease: ease.move });
  tl.tween(detect, 0, { at: voice.on(2, 'detected') + 1.0, dur: 0.5, ease: ease.move });
  const nonce = tl.channel('nonce', 0);
  tl.tween(nonce, 1, { at: voice.on(2, 'random nonce') - 0.1, dur: 1.3, ease: ease.linear });
  const nonceTag = tl.channel('nonceTag', 0);
  tl.tween(nonceTag, 1, { at: voice.on(2, 'nonce'), dur: 0.5, ease: ease.enter });
  const sec = tl.channel('sec', 0);
  tl.tween(sec, 1, { at: voice.on(2, 'one byte'), dur: 0.5, ease: ease.pop });
  const secTag = tl.channel('secTag', 0);
  tl.tween(secTag, 1, { at: voice.on(2, 'records'), dur: 0.5, ease: ease.enter });

  // line 3: everything lines up into the 91-byte bar
  const l3 = voice.at(3);
  for (const c of [cipher, authTag, nonceTag, secTag]) tl.tween(c, 0, { at: l3, dur: 0.4, ease: ease.move });
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: l3 + 0.1, dur: 1.5, ease: ease.move });
  const n91 = tl.channel('n91', 0);
  tl.tween(n91, 1, { at: voice.on(3, 'ninety-one'), dur: 0.6, ease: ease.pop });
  const partWords = ['a version', 'log-n setting', 'the salt', 'the nonce', 'security byte', 'ciphertext'];
  const parts = partWords.map((w, i) => {
    const c = tl.channel(`part${i}`, 0);
    tl.tween(c, 1, { at: voice.on(3, w) - 0.05, dur: 0.5, ease: ease.pop });
    return c;
  });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(3, 'authentication'), dur: 0.7, ease: ease.move });
  const pwOut = tl.channel('pwOut', 0);
  tl.tween(pwOut, 1, { at: voice.on(3, 'password'), dur: 1.0, ease: ease.move });
  const pwCross = tl.channel('pwCross', 0);
  tl.tween(pwCross, 1, { at: voice.on(3, 'not in there'), dur: 0.5, ease: ease.draw });

  // line 4: bech32 → the ncryptsec string; the test vector; a weak password falls
  const l4 = voice.at(4);
  const encode = tl.channel('encode', 0);
  tl.tween(encode, 1, { at: voice.on(4, 'bech32'), dur: 1.6, ease: ease.linear });
  for (const c of parts) tl.tween(c, 0, { at: voice.on(4, 'bech32') + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(split, 0, { at: voice.on(4, 'bech32') + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(pwOut, 2, { at: l4, dur: 0.5, ease: ease.move });
  const bechTag = tl.channel('bechTag', 0);
  tl.tween(bechTag, 1, { at: voice.on(4, 'bech32') + 0.6, dur: 0.5, ease: ease.enter });
  const prefix = tl.channel('prefix', 0);
  tl.tween(prefix, 1, { at: voice.on(4, 'starting'), dur: 0.5, ease: ease.enter });
  const vector = tl.channel('vector', 0);
  tl.tween(vector, 1, { at: voice.on(4, 'test vector') - 0.1, dur: 0.5, ease: ease.enter });
  const lock4 = tl.channel('lock4', 0);
  tl.tween(lock4, 1, { at: voice.on(4, 'test vector') - 0.1, dur: 0.5, ease: ease.pop });
  const guesses = tl.channel('guesses', 0);
  tl.tween(guesses, 3, { at: voice.on(4, 'weak'), dur: 1.5, ease: ease.linear });
  const open4 = tl.channel('open4', 0);
  tl.tween(open4, 1, { at: voice.on(4, 'falls'), dur: 0.6, ease: ease.move });
  const falls = tl.channel('falls', 0);
  tl.tween(falls, 1, { at: voice.on(4, 'falls'), dur: 0.5, ease: ease.enter });
  tl.tween(n91, 0, { at: voice.on(4, 'test vector') - 0.1, dur: 0.4, ease: ease.move });

  // line 5: the attacker feeds guesses into the grinder; the knob buys time
  const l5 = voice.at(5);
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: l5, dur: 1.1, ease: ease.move });
  for (const c of [bechTag, vector, guesses, falls]) tl.tween(c, 0, { at: l5, dur: 0.4, ease: ease.move });
  tl.tween(open4, 0, { at: l5 + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(grinder, 1, { at: l5 + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(dial, 1, { at: l5 + 0.5, dur: 0.6, ease: ease.enter });
  const attacker = tl.channel('attacker', 0);
  tl.tween(attacker, 1, { at: voice.on(5, 'attacker') - 0.2, dur: 0.6, ease: ease.enter });
  const tA = voice.on(5, 'Each password guess');
  const counter = tl.channel('counter', 0);
  tl.tween(counter, 1, { at: tA, dur: 0.4, ease: ease.enter });
  const fullRun = tl.channel('fullRun', 0);
  tl.tween(fullRun, 1, { at: voice.on(5, 'full scrypt'), dur: 0.5, ease: ease.enter });
  const stolen = tl.channel('stolen', 0);
  tl.tween(stolen, 1, { at: voice.on(5, 'stolen'), dur: 0.5, ease: ease.enter });
  const tK = voice.on(5, 'knob');
  tl.tween(needle, 1, { at: tK, dur: 0.8, ease: ease.move });

  // line 6: three ways, side by side
  const l6 = voice.at(6);
  const away = tl.channel('away', 0);
  tl.tween(away, 1, { at: l6 - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(keyIn, 0, { at: l6 - 0.2, dur: 0.5, ease: ease.move });
  const p1 = tl.channel('p1', 0);
  tl.tween(p1, 1, { at: voice.on(6, 'Extension') - 0.05, dur: 0.6, ease: ease.enter });
  const p2 = tl.channel('p2', 0);
  tl.tween(p2, 1, { at: voice.on(6, 'bunker') - 0.05, dur: 0.6, ease: ease.enter });
  const p3 = tl.channel('p3', 0);
  tl.tween(p3, 1, { at: voice.on(6, 'ncryptsec') - 0.05, dur: 0.6, ease: ease.enter });
  const stay = tl.channel('stay', 0);
  tl.tween(stay, 1, { at: voice.on(6, 'keep the key') - 0.1, dur: 0.6, ease: ease.enter });
  const typed = tl.channel('typed', 0);
  tl.tween(typed, 1, { at: voice.on(6, 'gives') - 0.2, dur: 0.6, ease: ease.linear });
  const open6 = tl.channel('open6', 0);
  tl.tween(open6, 1, { at: voice.on(6, 'the key back') - 0.1, dur: 0.6, ease: ease.move });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(6, 'whoever') - 0.1, dur: 0.9, ease: ease.move });
  const handsBack = tl.channel('handsBack', 0);
  tl.tween(handsBack, 1, { at: voice.on(6, 'whoever'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, keyIn, kx, ky, ks, paper, writeP, raw, no, lockIn, nip, pwTag, weak, grinder, pwDrop, grindSpin,
    slowTag, dial, needle, out32, tag32, noStronger, rowUp, seal, cipher, authTag, tamper, detect, nonce, nonceTag, sec,
    secTag, unroll, n91, parts, split, pwOut, pwCross, encode, bechTag, prefix, vector, lock4, guesses, open4, falls,
    shrink, attacker, counter, fullRun, stolen, away, p1, p2, p3, stay, typed, open6, drop, handsBack, tA, tK,
  };
}
const scene = buildScene();

function Grinder({ x, y, r, o, spin, t }: { x: number; y: number; r: number; o: number; spin: number; t: number }) {
  if (o <= 0.01) return null;
  const teeth = 12;
  return (
    <g opacity={o}>
      <Halo id={ID} name="white" x={x} y={y} r={r * 1.9} o={0.6} />
      {/* hopper */}
      <path d={`M${x - 100},${y - r - 64} L${x + 100},${y - r - 64} L${x + 40},${y - r + 6} L${x - 40},${y - r + 6} Z`} fill="#2a3242" stroke="#94a3b8" strokeWidth={3} />
      {/* drum */}
      <circle cx={x} cy={y} r={r + 10} fill="#1b212c" stroke="#94a3b8" strokeWidth={3} />
      <g transform={`rotate(${spin * 360 + t * 6},${x},${y})`}>
        {Array.from({ length: teeth }, (_, i) => {
          const a = (i / teeth) * Math.PI * 2;
          return <rect key={i} x={x + Math.cos(a) * (r - 18) - 9} y={y + Math.sin(a) * (r - 18) - 9} width={18} height={18} rx={3} fill="#475569" transform={`rotate(${(a * 180) / Math.PI},${x + Math.cos(a) * (r - 18)},${y + Math.sin(a) * (r - 18)})`} />;
        })}
        <circle cx={x} cy={y} r={r - 34} fill="#334155" stroke="#64748b" strokeWidth={3} />
        <line x1={x - r + 36} y1={y} x2={x + r - 36} y2={y} stroke="#94a3b8" strokeWidth={4} />
        <line x1={x} y1={y - r + 36} x2={x} y2={y + r - 36} stroke="#94a3b8" strokeWidth={4} />
      </g>
      {/* outlet */}
      <rect x={x - 26} y={y + r + 6} width={52} height={26} rx={4} fill="#2a3242" stroke="#94a3b8" strokeWidth={3} />
    </g>
  );
}

function Dial({ x, y, v, o }: { x: number; y: number; v: number; o: number }) {
  if (o <= 0.01) return null;
  const a = lerp(-50, 50, v) - 90;
  const rad = (a * Math.PI) / 180;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={30} fill="#111827" stroke={INK} strokeWidth={3} />
      {[-50, 0, 50].map((d) => {
        const rr = ((d - 90) * Math.PI) / 180;
        return <line key={d} x1={x + Math.cos(rr) * 22} y1={y + Math.sin(rr) * 22} x2={x + Math.cos(rr) * 28} y2={y + Math.sin(rr) * 28} stroke={DIM} strokeWidth={2.5} />;
      })}
      <line x1={x} y1={y} x2={x + Math.cos(rad) * 22} y2={y + Math.sin(rad) * 22} stroke={AMBER_N} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill={AMBER_N} />
    </g>
  );
}
const AMBER_N = '#fbbf24';

/** One block of byte cells. */
function Cells({ x, y, n, w, h, color, o = 1, glow = 0 }: { x: number; y: number; n: number; w: number; h: number; color: string; o?: number; glow?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      {glow > 0.01 && <rect x={x - 6} y={y - 6} width={n * w + 12} height={h + 12} rx={10} fill={color} opacity={0.18 * glow} />}
      <rect x={x} y={y} width={n * w} height={h} rx={4} fill={mix('#0b1220', color, 0.38)} stroke={color} strokeWidth={2} />
      {n > 1 &&
        Array.from({ length: n - 1 }, (_, i) => <line key={i} x1={x + (i + 1) * w} y1={y + 3} x2={x + (i + 1) * w} y2={y + h - 3} stroke={color} strokeOpacity={0.35} strokeWidth={1} />)}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<SceneState['get']>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const t = life;
  const kx = g(scene.kx);
  const ky = g(scene.ky) + Math.sin(life * 1.2) * 3;
  const ks = g(scene.ks);
  const seal = g(scene.seal);
  const unroll = smooth(g(scene.unroll));
  const encode = g(scene.encode);
  const shrink = smooth(g(scene.shrink));
  const away = g(scene.away);

  // the key shrinks into the capsule, then rides in the ciphertext block
  const keyS = lerp(ks, 0.74, smooth(seal));
  const capX = lerp(CAP.x, px(OFFS[5]) + (48 * BYTE) / 2, unroll);
  const capW = lerp(CAP.w, 48 * BYTE, unroll);
  const capH = lerp(CAP.h, BAR_H, unroll);
  const keyX = seal > 0.01 ? lerp(kx, capX - 91.5 * keyS, smooth(seal)) : kx;
  const barO = 1 - clamp(encode * 1.6);

  // the 32-byte row: out of the grinder, then up over the key
  const out32 = g(scene.out32);
  const rowUp = smooth(g(scene.rowUp));

  // password pill
  const pwDrop = g(scene.pwDrop);
  const pwFrom = { x: 880, y: 380 };
  const pwPt = qpt(pwFrom.x, pwFrom.y, 820, 60, GR.x, GR.y - GR.r - 40, smooth(pwDrop));
  const weak = g(scene.weak);

  // nonce cells pouring
  const nonce = g(scene.nonce);
  const nonceX = lerp(NONCE_ROW_X, px(OFFS[3]), unroll);
  const secX = lerp(SEC_X, px(OFFS[4]), unroll);
  const sec = g(scene.sec);

  // counter: 100 ms a guess at log n 16, 2 s a guess after the knob turns
  const tA = scene.tA;
  const tK = scene.tK + 0.8;
  const guessCount = t < tA ? 0 : t < tK ? Math.floor((t - tA) / 0.1) : Math.floor((tK - tA) / 0.1) + Math.floor((t - tK) / 2);
  const needle = g(scene.needle);
  const spinRate = lerp(2, 0.35, smooth(needle));

  // L4 strip, L5 shrunk to a stolen backup
  const stripX = lerp(640, 250, shrink);
  const stripY = lerp(STRIP_Y, 180, shrink);
  const stripS = lerp(1, 0.42, shrink);
  const guesses = g(scene.guesses);
  const lockX = lerp(150, 110, shrink);
  const lockY = lerp(STRIP_Y + 40, 150, shrink);

  const parts = scene.parts.map((c) => g(c));
  const sumTerms = PARTS.map((p, i) => ({ text: String(p.bytes), on: parts[i] }));

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <g opacity={1 - away}>
        {/* line 0: the raw backup on paper */}
        {g(scene.paper) > 0.01 && (
          <g opacity={g(scene.paper)} transform={`translate(${880},${290}) rotate(${3 - g(scene.no) * 2})`}>
            <rect x={-136} y={-160} width={272} height={320} rx={10} fill="#e9e4d4" />
            <path d="M100,-160 L136,-124 L100,-124 Z" fill="#cfc8b3" />
            <text x={-104} y={-90} fill="#1f2937" fontSize={34} fontFamily={MONO} fontWeight={700}>
              {'nsec1…'.slice(0, Math.round(6 * g(scene.writeP)))}
            </text>
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={-104} y1={-40 + i * 40} x2={-104 + 200 * clamp(g(scene.writeP) * 4 - i - 0.5)} y2={-40 + i * 40} stroke="#64748b" strokeWidth={5} strokeLinecap="round" opacity={0.5} />
            ))}
            <Cross x={0} y={0} s={5.5} w={4} p={g(scene.no)} />
          </g>
        )}
        <Label x={880} y={96} text={g(scene.raw) > 0.5 ? 'raw nsec on disk' : 'a backup'} fs={30} color={g(scene.no) > 0.5 ? RED : INK} o={g(scene.paper)} />

        {/* the password lock */}
        {g(scene.lockIn) > 0.01 && pwDrop < 1 && (
          <g opacity={g(scene.lockIn) * (1 - clamp(pwDrop * 2 - 1))}>
            <Padlock id={ID} x={pwFrom.x} y={pwFrom.y - 130} s={1.7} glow={0.6} o={1 - clamp(pwDrop * 3)} />
          </g>
        )}
        {g(scene.lockIn) > 0.01 && pwDrop < 1 && (
          <g transform={`translate(${pwPt.x},${pwPt.y}) scale(${lerp(1, 0.6, smooth(pwDrop))})`} opacity={g(scene.lockIn) * (1 - clamp(pwDrop * 1.5 - 0.5))}>
            <rect x={-80} y={-32} width={160} height={64} rx={32} fill="#0f2a1a" stroke={weak > 0 && weak < 1 ? RED : LOCK} strokeWidth={3 + (weak > 0 && weak < 1 ? 2 * Math.sin(weak * Math.PI * 4) : 0)} />
            <text x={0} y={12} textAnchor="middle" fill="#dcfce7" fontSize={34} fontFamily={MONO} fontWeight={700}>
              nostr
            </text>
          </g>
        )}
        <Label x={640} y={86} text="NIP-49 = password-locked key" fs={32} color={LOCK} o={g(scene.nip)} />
        <Label x={pwFrom.x} y={pwFrom.y + 70} text="the spec's example password" fs={24} color={DIM} weight={500} o={g(scene.pwTag)} />

        {/* line 1 & 5: scrypt */}
        <Grinder x={GR.x} y={GR.y} r={GR.r} o={g(scene.grinder) * (1 - shrink * 0) * (encode > 0 && shrink < 0.01 ? 0 : 1)} spin={g(scene.grindSpin) + (t > scene.tA ? (t - scene.tA) * spinRate : 0)} t={life} />
        <Label x={GR.x + GR.r + 40} y={GR.y - 40} text="scrypt = slow on purpose" fs={30} color={INK} anchor="start" o={g(scene.slowTag)} />
        <Dial x={DIAL.x} y={DIAL.y} v={needle} o={g(scene.dial)} />
        <Label x={DIAL.x} y={DIAL.y + 64} text={needle > 0.5 ? 'log n = 20' : 'log n = 16'} fs={28} color="#fbbf24" o={g(scene.dial)} />

        {/* the 32-byte key from the grinder */}
        {out32 > 0.01 && seal < 1 &&
          Array.from({ length: 32 }, (_, i) => {
            const u = smooth(stag(out32, i, 32, 0.3));
            if (u <= 0.01) return null;
            const fx = GR.x;
            const fy = GR.y + GR.r + 30;
            const tx = ROW32_X + i * 14;
            const ty = ROW32_Y;
            const cx0 = lerp(fx, tx, u);
            const cy0 = lerp(fy, ty, u);
            // then up over the key and folding into the capsule
            const ux = lerp(cx0, CAP.x - CAP.w / 2 + 8 + i * ((CAP.w - 16) / 32), rowUp);
            const uy = lerp(cy0, CAP.y - CAP.h / 2 - 22, rowUp);
            return <rect key={i} x={ux - 6} y={uy - 15} width={12} height={30} rx={3} fill="#14532d" stroke={LOCK} strokeWidth={2} opacity={1 - smooth(seal)} />;
          })}
        <Label x={ROW32_X + 32 * 14 + 24} y={ROW32_Y + 10} text="32-byte key" fs={28} color={LOCK} anchor="start" o={g(scene.tag32) * (1 - rowUp)} />
        <Label x={640} y={ROW32_Y + 64} text="no stronger than the password" fs={26} color={DIM} o={g(scene.noStronger)} />

        {/* the capsule → ciphertext block */}
        {seal > 0.01 && barO > 0.01 && (
          <g opacity={barO}>
            <rect x={capX - capW / 2} y={CAP.y - capH / 2} width={capW} height={capH} rx={lerp(capH / 2, 6, unroll)} fill={`url(#${ID}-glass)`} stroke={mix(LOCK, GOLD, unroll)} strokeWidth={3} opacity={smooth(seal)} />
            {unroll > 0.01 && (
              <Cells x={capX - capW / 2} y={CAP.y - capH / 2} n={48} w={capW / 48} h={capH} color={GOLD} o={unroll * 0.9} glow={parts[5] > 0 && parts[5] < 1 ? 1 : 0} />
            )}
            {g(scene.split) > 0.01 && (
              <g opacity={g(scene.split)}>
                <rect x={px(OFFS[5]) + 32 * BYTE} y={BAR_Y - BAR_H / 2} width={16 * BYTE} height={BAR_H} rx={4} fill="#14532d" stroke={LOCK} strokeWidth={2} />
                <line x1={px(OFFS[5]) + 32 * BYTE} y1={BAR_Y - BAR_H / 2 - 10} x2={px(OFFS[5]) + 32 * BYTE} y2={BAR_Y + BAR_H / 2 + 10} stroke={INK} strokeWidth={3} />
              </g>
            )}
            {g(scene.tamper) > 0.01 && (
              <g opacity={g(scene.tamper)}>
                <path d={`M${CAP.x + CAP.w / 2 - 30},${CAP.y - 50} l-18,26 l14,8 l-20,30`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" />
              </g>
            )}
          </g>
        )}
        {g(scene.detect) > 0.01 && (
          <g opacity={g(scene.detect)} transform={`translate(${CAP.x + CAP.w / 2 + 6},${CAP.y - 78})`}>
            <circle r={24} fill={RED} />
            <text y={12} textAnchor="middle" fill="#fff" fontSize={34} fontWeight={900}>
              !
            </text>
          </g>
        )}
        <GoldKey id={ID} x={keyX} y={seal > 0.01 ? lerp(ky, CAP.y, smooth(seal)) : ky} s={keyS} o={g(scene.keyIn) * (1 - clamp(encode * 1.6)) * (1 - unroll)} glow={0.4} name={keyS < 0.55 ? '' : 'nsec'} />
        <Label x={CAP.x} y={CAP.y - CAP.h / 2 - 30} text="XChaCha20-Poly1305" fs={30} mono color={INK} o={g(scene.cipher)} />
        <Label x={CAP.x} y={CAP.y + CAP.h / 2 + 44} text="authenticated = tampering shows" fs={26} color={DIM} o={g(scene.authTag)} />

        {/* nonce: 24 random bytes dropped by a die */}
        {nonce > 0.01 && barO > 0.01 && (
          <g opacity={barO}>
            {nonce < 1 && (
              <g transform={`translate(${NONCE_ROW_X + 144},${lerp(120, 170, smooth(nonce))}) rotate(${nonce * 200})`} opacity={1 - clamp(nonce * 3 - 2)}>
                <rect x={-26} y={-26} width={52} height={52} rx={10} fill="#e2e8f0" />
                {[
                  [-12, -12],
                  [12, 12],
                  [0, 0],
                  [12, -12],
                  [-12, 12],
                ].map(([dx, dy], i) => (
                  <circle key={i} cx={dx} cy={dy} r={4.5} fill="#0f172a" />
                ))}
              </g>
            )}
            {Array.from({ length: 24 }, (_, i) => {
              const u = smooth(stag(nonce, i, 24, 0.35));
              if (u <= 0.01) return null;
              return <rect key={i} x={nonceX + i * BYTE + 1} y={lerp(170, BAR_Y - (unroll > 0 ? BAR_H / 2 : 40), u)} width={BYTE - 2} height={lerp(12, unroll > 0 ? BAR_H : 80, u)} rx={2} fill="#134e4a" stroke={TEALC} strokeWidth={1.5} />;
            })}
          </g>
        )}
        <Label x={NONCE_ROW_X + 144} y={BAR_Y - 60} text="nonce" fs={30} color={TEALC} o={g(scene.nonceTag)} />
        <Label x={NONCE_ROW_X + 144} y={BAR_Y + 80} text="random, used once" fs={24} color={DIM} weight={500} o={g(scene.nonceTag)} />

        {/* the security byte */}
        {sec > 0.01 && barO > 0.01 && <Cells x={secX} y={BAR_Y - (unroll > 0 ? lerp(40, BAR_H / 2, unroll) : 40)} n={1} w={BYTE} h={unroll > 0 ? lerp(80, BAR_H, unroll) : 80} color="#e2e8f0" o={sec * barO} glow={parts[4] > 0 && parts[4] < 1 ? 1 : 0} />}
        <Label x={SEC_X} y={BAR_Y - 70} text="one byte" fs={28} color={INK} o={g(scene.secTag)} />
        <Label x={200} y={BAR_Y + 140} text="how the key was handled" fs={24} color={DIM} weight={500} o={g(scene.secTag)} />

        {/* line 3: the rest of the bar, each block on its word */}
        {barO > 0.01 &&
          [0, 1, 2].map((i) => (
            <Cells key={i} x={px(OFFS[i])} y={BAR_Y - BAR_H / 2} n={PARTS[i].bytes} w={BYTE} h={BAR_H} color={PARTS[i].color} o={clamp(parts[i] * 2) * barO} glow={parts[i] > 0 && parts[i] < 1 ? 1 : 0} />
          ))}
        <Label x={640} y={170} text={`${TOTAL} bytes`} fs={84} color={INK} weight={800} o={g(scene.n91)} />
        {/* block labels */}
        <Label x={px(0) - 2} y={BAR_Y - BAR_H / 2 - 22} text="version: 1 byte" fs={26} anchor="start" color={DIM} o={parts[0] * barO} />
        <Label x={px(1) + 2} y={BAR_Y + BAR_H / 2 + 34} text="log n: 1 byte" fs={26} anchor="start" color={DIM} o={parts[1] * barO} />
        <Label x={(px(OFFS[2]) + px(OFFS[3])) / 2} y={BAR_Y + 10} text="salt 16" fs={28} color={INK} o={parts[2] * barO} />
        <Label x={(px(OFFS[3]) + px(OFFS[4])) / 2} y={BAR_Y + 10} text="nonce 24" fs={28} color="#ccfbf1" o={parts[3] * barO} />
        <Label x={px(OFFS[4]) + 6} y={BAR_Y - BAR_H / 2 - 22} text="security: 1 byte" fs={26} color={DIM} o={parts[4] * barO} />
        <Label x={px(OFFS[5]) + 16 * BYTE} y={BAR_Y + 10} text="ciphertext + tag 48" fs={28} color="#fef3c7" o={parts[5] * barO} />
        <Label x={px(OFFS[5]) + 24 * BYTE} y={BAR_Y + BAR_H / 2 + 34} text="32-byte key + 16-byte tag" fs={24} color={DIM} weight={500} o={g(scene.split) * barO} />
        {/* the running sum */}
        {parts[0] > 0.01 && barO > 0.01 && (
          <text x={640} y={470} textAnchor="middle" fontSize={34} fontFamily={MONO} fontWeight={700} fill={INK} opacity={barO}>
            {sumTerms.map((st, i) => (
              <tspan key={i} opacity={st.on > 0.05 ? 1 : 0}>
                {(i > 0 ? ' + ' : '') + st.text}
              </tspan>
            ))}
            <tspan opacity={parts[5] > 0.05 ? 1 : 0} fill="#fbbf24">{` = ${TOTAL}`}</tspan>
          </text>
        )}
        {/* the password is not in it */}
        {g(scene.pwOut) > 0.01 && g(scene.pwOut) < 2 && (
          <g opacity={1 - clamp(g(scene.pwOut) - 1)}>
            {(() => {
              const u = clamp(g(scene.pwOut));
              const bounce = Math.sin(Math.PI * u);
              const x = lerp(1180, 1080, u);
              const y = 160 + bounce * 70;
              return (
                <g transform={`translate(${x},${y})`}>
                  <rect x={-66} y={-26} width={132} height={52} rx={26} fill="#0f2a1a" stroke={LOCK} strokeWidth={3} />
                  <text x={0} y={10} textAnchor="middle" fill="#dcfce7" fontSize={28} fontFamily={MONO} fontWeight={700}>
                    nostr
                  </text>
                  <Cross x={0} y={0} s={2.4} p={g(scene.pwCross)} />
                  <Label x={0} y={-44} text="password: not in it" fs={24} color={RED} anchor="end" o={g(scene.pwCross)} />
                </g>
              );
            })()}
          </g>
        )}

        {/* line 4 & 5: the ncryptsec string */}
        {encode > 0.01 && (
          <g transform={`translate(${stripX},${stripY}) scale(${stripS})`} opacity={1 - shrink}>
            {STRIP_LINES.map((line, li) => {
              const shown = Math.round(line.length * clamp(encode * (STRIP_LINES.length + 1) - li));
              if (shown <= 0) return null;
              const text = line.slice(0, shown);
              const head = li === 0 ? text.slice(0, 10) : '';
              const rest = li === 0 ? text.slice(10) : text;
              return (
                <text key={li} x={-(PER_LINE * STRIP_FS * 0.6) / 2} y={li * 40} fontSize={STRIP_FS} fontFamily={MONO} fontWeight={600} fill="#cbd5e1">
                  {head && <tspan fill={g(scene.prefix) > 0.5 ? '#fbbf24' : '#cbd5e1'} fontWeight={800}>{head}</tspan>}
                  <tspan>{rest}</tspan>
                </text>
              );
            })}
          </g>
        )}
        {shrink > 0.01 && (
          <g opacity={shrink}>
            <rect x={110} y={150} width={290} height={64} rx={14} fill="#0f1a14" stroke={LOCK} strokeWidth={3} />
            <text x={255} y={191} textAnchor="middle" fill="#cbd5e1" fontSize={24} fontFamily={MONO} fontWeight={600}>
              <tspan fill="#fbbf24">ncryptsec1</tspan>qgg99…
            </text>
          </g>
        )}
        <Label x={640} y={STRIP_Y + 170} text="bech32 = text-safe spelling of bytes" fs={26} color={DIM} o={g(scene.bechTag)} />
        <Label x={640} y={STRIP_Y - 60} text="the spec's test vector · password: nostr" fs={28} color={INK} o={g(scene.vector)} />
        <Padlock id={ID} x={lockX} y={lockY} s={lerp(1.1, 0.8, shrink)} open={g(scene.open4)} o={g(scene.lock4)} glow={0.4} />
        {guesses > 0.01 && (
          <g>
            <Label x={1150} y={STRIP_Y - 50} text="guesses" fs={24} color={DIM} weight={500} o={clamp(guesses * 3)} />
            {GUESSES.map((w, i) => {
              const u = clamp(guesses - i);
              if (u <= 0.01) return null;
              return (
                <g key={w} opacity={u}>
                  <text x={1150} y={STRIP_Y + i * 44} textAnchor="middle" fill={INK} fontSize={26} fontFamily={MONO} fontWeight={600}>
                    {w}
                  </text>
                  {i < 2 ? <Cross x={1218} y={STRIP_Y + i * 44 - 9} s={0.6} p={u} w={5} /> : <Tick x={1218} y={STRIP_Y + i * 44 - 9} s={0.8} p={u} color={RED} />}
                </g>
              );
            })}
          </g>
        )}
        <Label x={640} y={STRIP_Y + 214} text="weak password: falls" fs={30} color={RED} o={g(scene.falls)} />

        {/* line 5: the attacker and the counter */}
        {g(scene.attacker) > 0.01 && (
          <g opacity={g(scene.attacker)}>
            <Person x={250} y={380} s={1.1} color="#9f6b75" />
            <Label x={250} y={470} text="attacker" fs={28} color={RED} />
            {t > scene.tA &&
              (() => {
                const tK2 = scene.tK + 0.8;
                const fast = Math.min(t, tK2) - scene.tA;
                const slowT = Math.max(0, t - tK2);
                const period = t < tK2 ? 0.9 : 2;
                const k = t < tK2 ? Math.floor(fast / 0.9) : Math.floor((tK2 - scene.tA) / 0.9) + Math.floor(slowT / 2) + 1;
                const u = t < tK2 ? (fast % 0.9) / 0.9 : (slowT % period) / period;
                const pt = qpt(310, 330, 420, 70, GR.x - 20, GR.y - GR.r - 46, u);
                return (
                  <text x={pt.x} y={pt.y} fontSize={24} fontFamily={MONO} fill={DIM} opacity={Math.min(1, Math.sin(Math.PI * u) * 2)} textAnchor="middle">
                    {STREAM[k % STREAM.length]}
                  </text>
                );
              })()}
          </g>
        )}
        <Label x={255} y={256} text="stolen backup" fs={28} color={INK} o={g(scene.stolen)} />
        {g(scene.counter) > 0.01 && (
          <g opacity={g(scene.counter)}>
            <Label x={1060} y={150} text="guesses tried" fs={26} color={DIM} weight={500} />
            <Label x={1060} y={250} text={String(guessCount)} fs={96} color={INK} weight={800} />
            <Label x={1060} y={310} text={needle > 0.5 ? 'log n 20: 1 GiB' : 'log n 16: 64 MiB'} fs={28} color="#fbbf24" />
            <Label x={1060} y={346} text={needle > 0.5 ? 'about 2 seconds a guess' : 'about 100 ms a guess'} fs={26} color={DIM} weight={500} />
            <Label x={1060} y={410} text={needle > 0.5 ? '100 guesses: about 200 s' : '100 guesses: about 10 s'} fs={28} color={INK} />
          </g>
        )}
        <Label x={GR.x} y={GR.y + GR.r + 84} text="each guess = one full scrypt run" fs={26} color={INK} o={g(scene.fullRun)} />
      </g>

      {/* line 6: three ways side by side */}
      <SideBySide s={s} />
    </Camera>
  );
}

function SideBySide({ s }: { s: SceneState }) {
  const g = (c: Parameters<SceneState['get']>[0]) => s.get(c) as number;
  const p1 = g(scene.p1);
  const p2 = g(scene.p2);
  const p3 = g(scene.p3);
  const stay = g(scene.stay);
  const life = g(scene.life);
  const typed = g(scene.typed);
  const open6 = g(scene.open6);
  const drop = g(scene.drop);
  const cy = 250;
  const dash = -life * 26;
  return (
    <g>
      {/* extension: app | wall | key */}
      {p1 > 0.01 && (
        <g opacity={p1}>
          <Label x={220} y={124} text="extension" fs={34} color={INK} weight={700} />
          <rect x={56} y={cy - 38} width={84} height={76} rx={12} fill="#1b212c" stroke={APP} strokeWidth={3} />
          <rect x={190} y={cy - 92} width={28} height={184} rx={6} fill={`url(#${ID}-wall)`} />
          <rect x={190} y={cy - 16} width={28} height={32} fill="#05070c" />
          <GoldKey id={ID} x={340} y={cy} s={0.5} rot={180} name="" glow={0.5} />
          <line x1={146} y1={cy} x2={184} y2={cy} stroke={APP} strokeWidth={5} strokeDasharray="3 10" strokeDashoffset={dash} strokeLinecap="round" opacity={stay} />
          <Label x={220} y={cy + 150} text="key stays behind the wall" fs={24} color={DIM} weight={500} o={stay} />
        </g>
      )}
      {/* bunker: app → relay → phone with key */}
      {p2 > 0.01 && (
        <g opacity={p2}>
          <Label x={640} y={124} text="bunker" fs={34} color={INK} weight={700} />
          <rect x={466} y={cy - 38} width={84} height={76} rx={12} fill="#1b212c" stroke={APP} strokeWidth={3} />
          <circle cx={614} cy={cy - 56} r={13} fill={RELAY} />
          <Phone id={ID} x={730} y={cy} w={110} h={196} />
          <GoldKey id={ID} x={708} y={cy} s={0.3} name="" glow={0.5} />
          <path d={`M556,${cy - 12} Q584,${cy - 56} 600,${cy - 56} M628,${cy - 56} Q650,${cy - 56} 672,${cy - 26}`} fill="none" stroke={RELAY} strokeWidth={4} strokeDasharray="3 10" strokeDashoffset={dash} strokeLinecap="round" opacity={stay} />
          <Label x={640} y={cy + 150} text="key stays on the phone" fs={24} color={DIM} weight={500} o={stay} />
        </g>
      )}
      {/* ncryptsec: a padlocked string that opens to whoever types the password */}
      {p3 > 0.01 && (
        <g opacity={p3}>
          <Label x={1050} y={124} text="ncryptsec" fs={34} color={INK} weight={700} />
          <rect x={918} y={cy - 70} width={260} height={60} rx={12} fill="#0f1a14" stroke={LOCK} strokeWidth={3} />
          <text x={1048} y={cy - 30} textAnchor="middle" fill="#cbd5e1" fontSize={26} fontFamily={MONO} fontWeight={600}>
            ncryptsec1…
          </text>
          <Padlock id={ID} x={900} y={cy - 46} s={0.8} open={open6} glow={0.3} />
          {typed > 0.01 && (
            <g opacity={clamp(typed * 3)}>
              <rect x={950} y={cy + 4} width={150} height={46} rx={10} fill="#111827" stroke={DIM} strokeWidth={2} />
              <text x={968} y={cy + 36} fill="#dcfce7" fontSize={26} fontFamily={MONO} fontWeight={700}>
                {'nostr'.slice(0, Math.round(5 * typed))}
              </text>
            </g>
          )}
          {drop > 0.01 && <GoldKey id={ID} x={lerp(950, 968, drop)} y={lerp(cy - 40, cy + 96, smooth(drop))} s={0.44} name="" glow={0.6} o={clamp(drop * 3)} />}
          {drop > 0.01 && <Person x={1170} y={cy + 100} s={0.62} color={DIM} o={clamp(drop * 2)} />}
          <Label x={1050} y={cy + 150} text="password hands the key back" fs={24} color={RED} weight={600} o={g(scene.handsBack)} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
