// Sealed and Wrapped, chapter 3: one long ribbon of bytes across the stage. The conversation key and a fresh nonce
// are expanded into 76 bytes, cut into three keys, and the message is padded, streamed, sealed with a MAC and
// snapped into the 99-byte payload that drops into an event's content field. Every byte is computed from demo inputs.
import { Player, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { sha256Bytes } from '../../primitives';
import recording from './chapter-3.voice.json';
import {
  AUTH,
  BLUR,
  C_KEY,
  C_NONCE,
  CONV_KEY,
  CastDefs,
  DEMO_NONCE,
  DIM,
  EventCard,
  GREEN,
  Halo,
  INK,
  Label,
  Lock,
  MONO,
  NONCE,
  RED,
  RIBBON,
  Tick,
  UI,
  VIOLET,
  clamp,
  concatBytes,
  hmacSha256,
  lerp,
  mix,
  smooth,
  span,
  stag,
  utf8,
} from './cast';
import type { CardRow } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-sealed-and-wrapped-3';

// ───────────── the bytes (demo inputs; everything after them is computed) ─────────────
const NONCES = [sha256Bytes(utf8('nip44 demo message nonce 1')), sha256Bytes(utf8('nip44 demo message nonce 2')), DEMO_NONCE];
const CHACHA_KEY = RIBBON.slice(0, 32);
const CHACHA_NONCE = RIBBON.slice(32, 44);
const HMAC_KEY = RIBBON.slice(44, 76);
const PLAINTEXT = 'see you at 7?';
const PADDED = (() => {
  const p = new Uint8Array(34);
  p[0] = 0;
  p[1] = PLAINTEXT.length;
  p.set(utf8(PLAINTEXT), 2);
  return p;
})();
// a stand-in keystream, for show (the real ChaCha20 differs only in which bits flip)
const KEYSTREAM = concatBytes(sha256Bytes(concatBytes(CHACHA_KEY, CHACHA_NONCE)), sha256Bytes(CHACHA_NONCE)).slice(0, 34);
const CIPHER = PADDED.map((b, i) => b ^ KEYSTREAM[i]);
const MAC = hmacSha256(HMAC_KEY, concatBytes(DEMO_NONCE, CIPHER));
const PAYLOAD = concatBytes(new Uint8Array([2]), DEMO_NONCE, CIPHER, MAC);
const B64A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(b: Uint8Array) {
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += B64A[(n >> 18) & 63] + B64A[(n >> 12) & 63] + (i + 1 < b.length ? B64A[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64A[n & 63] : '=');
  }
  return out;
}
const B64 = base64(PAYLOAD);
if (PAYLOAD.length !== 99 || B64.length !== 132) throw new Error('payload size is wrong');
const B64_LINES = [B64.slice(0, 44), B64.slice(44, 88), B64.slice(88)];

// ───────────── layout ─────────────
const X0 = 90;
const W = 1100;
const RY = 330; // the ribbon's middle
const RH = 76;
const shade = (byte: number, color: string, lo = 0.28) => mix('#141826', color, lo + (1 - lo) * (byte / 255));
const pieceColor = (i: number) => (i < 32 ? C_KEY : i < 44 ? C_NONCE : AUTH);

// the event card at the end
const CARD = { x: 150, y: 116, w: 810, rowH: 60, head: 64 };
const CARD_LABEL_W = 210;
const contentY = CARD.y + CARD.head + CARD.rowH / 2 + 3 * CARD.rowH;
const STRIP_X = CARD.x + CARD_LABEL_W;
const STRIP_CW = 4.2;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const keyIn = tl.channel('keyIn', 0);
  const nonceDrop = tl.channel('nonceDrop', 0); // 0..3: messages 1, 2, 3
  const crack = tl.channel('crack', 0);
  const envs = tl.channel('envs', 0);
  const opened = tl.channel('opened', 0);
  const noFs = tl.channel('noFs', 0);
  const l0out = tl.channel('l0out', 0);
  const knot = tl.channel('knot', 0);
  const unroll = tl.channel('unroll', 0);
  const demo = tl.channel('demo', 0);
  const cut = tl.channel('cut', 0);
  const c1 = tl.channel('c1', 0);
  const c2 = tl.channel('c2', 0);
  const c3 = tl.channel('c3', 0);
  const spread = tl.channel('spread', 0);
  const up = tl.channel('up', 0);
  const msg = tl.channel('msg', 0);
  const pad = tl.channel('pad', 0);
  const stream = tl.channel('stream', 0);
  const showBits = tl.channel('showBits', 0);
  const ksO = tl.channel('ksO', 0);
  const authDown = tl.channel('authDown', 0);
  const topOut = tl.channel('topOut', 0);
  const macOut = tl.channel('macOut', 0);
  const nonceIn = tl.channel('nonceIn', 0);
  const bracket = tl.channel('bracket', 0);
  const swap = tl.channel('swap', 0);
  const fail = tl.channel('fail', 0);
  const pay = tl.channel('pay', 0);
  const ver = tl.channel('ver', 0);
  const segN = tl.channel('segN', 0);
  const segC = tl.channel('segC', 0);
  const segM = tl.channel('segM', 0);
  const sum = tl.channel('sum', 0);
  const oneLetter = tl.channel('oneLetter', 0);
  const read = tl.channel('read', 0);
  const card = tl.channel('card', 0);
  const drop = tl.channel('drop', 0);
  const pulseN = tl.channel('pulseN', 0);
  const pulseC = tl.channel('pulseC', 0);
  const pulseM = tl.channel('pulseM', 0);
  const sealed = tl.channel('sealed', 0);
  const env = tl.channel('env', 0);
  const goesO = tl.channel('goesO', 0);

  // line 0: a fresh nonce per message; a leaked key opens them all
  tl.tween(keyIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  const n0 = voice.on(0, 'fresh nonce') - 0.1;
  tl.tween(nonceDrop, 1, { at: n0, dur: 0.6, ease: ease.move });
  tl.tween(nonceDrop, 2, { at: voice.on(0, 'no key') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(nonceDrop, 3, { at: voice.on(0, 'nonce pair') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(0, 'leaked') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(envs, 1, { at: voice.on(0, 'opens') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(opened, 1, { at: voice.on(0, 'every message'), dur: voice.after(0, 'new') - voice.on(0, 'every message'), ease: ease.linear });
  tl.tween(noFs, 1, { at: voice.on(0, 'old and new') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(l0out, 1, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });

  // line 1: HKDF-expand emits 76 bytes
  tl.tween(knot, 1, { at: voice.on(1, 'HKDF') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(unroll, 1, { at: voice.on(1, 'emits') - 0.1, dur: voice.after(1, 'seventy-six') - voice.on(1, 'emits'), ease: ease.linear });
  tl.tween(demo, 1, { at: voice.on(1, 'demo inputs') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: cut three ways
  tl.tween(cut, 1, { at: voice.on(2, 'cut three ways') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c1, 1, { at: voice.on(2, 'cipher key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c2, 1, { at: voice.on(2, 'cipher nonce') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c3, 1, { at: voice.on(2, 'authentication key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(spread, 1, { at: voice.on(2, 'never one key') - 0.1, dur: 1.0, ease: ease.move });

  // line 3: pad, then stream
  tl.tween(up, 1, { at: voice.at(3) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(msg, 1, { at: voice.on(3, 'see you at seven') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(pad, 1, { at: voice.on(3, 'padded') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(ksO, 1, { at: voice.on(3, 'streamed') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(stream, 1, { at: voice.on(3, 'streamed') + 0.2, dur: 2.3, ease: ease.linear });
  tl.tween(showBits, 1, { at: voice.on(3, 'keystream flipping') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: the MAC over nonce + ciphertext
  const l4 = voice.at(4);
  tl.tween(ksO, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(showBits, 0, { at: l4 + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(topOut, 1, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(authDown, 1, { at: voice.on(4, 'authentication key') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(macOut, 1, { at: voice.on(4, 'keyed authentication') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(nonceIn, 1, { at: voice.on(4, 'over the nonce') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bracket, 1, { at: voice.on(4, 'ciphertext') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(swap, 1, { at: voice.on(4, 'swapped') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(4, 'whole seal') - 0.1, dur: 0.4, ease: ease.pop });

  // line 5: the payload snaps together
  const l5 = voice.at(5);
  tl.tween(swap, 0, { at: l5 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fail, 0, { at: l5 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(bracket, 0, { at: l5 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(authDown, 2, { at: l5 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(pay, 1, { at: voice.on(5, 'fixed order') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(ver, 1, { at: voice.on(5, 'version') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(segN, 1, { at: voice.on(5, 'the nonce') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(segC, 1, { at: voice.on(5, 'the ciphertext') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(segM, 1, { at: voice.on(5, 'the mac') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(sum, 1, { at: voice.on(5, 'Ninety-nine') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(oneLetter, 1, { at: voice.on(5, 'one-letter') - 0.1, dur: 0.5, ease: ease.enter });

  // line 6: base64, into the content field
  tl.tween(read, 1, { at: voice.on(6, 'Base') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(oneLetter, 0, { at: voice.on(6, 'Base') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(6, 'drops') + 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(drop, 1, { at: voice.on(6, 'drops') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(goesO, 1, { at: voice.on(6, 'content field') - 0.2, dur: 0.5, ease: ease.enter });

  // line 7: the sealed letter; the envelope still showing
  tl.tween(goesO, 0, { at: voice.at(7) + 1.2, dur: 0.5, ease: ease.move });
  tl.tween(pulseN, 1, { at: voice.on(7, 'Fresh keys') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pulseN, 0, { at: voice.on(7, 'separate') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(pulseC, 1, { at: voice.on(7, 'separate') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pulseC, 0, { at: voice.on(7, 'authentication') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(pulseM, 1, { at: voice.on(7, 'authentication') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pulseM, 0, { at: voice.after(7, 'matters') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(sealed, 1, { at: voice.on(7, 'sealed letter') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(env, 1, { at: voice.on(7, 'still showing') - 0.1, dur: 0.7, ease: ease.enter });

  return {
    tl, life, keyIn, nonceDrop, crack, envs, opened, noFs, l0out, knot, unroll, demo, cut, c1, c2, c3, spread, up, msg,
    pad, stream, showBits, ksO, authDown, topOut, macOut, nonceIn, bracket, swap, fail, pay, ver, segN, segC, segM,
    sum, oneLetter, read, card, drop, pulseN, pulseC, pulseM, sealed, env, goesO,
  };
}
const scene = buildScene();

/** A run of byte cells, each shaded by its real value. */
function Cells({ bytes, x, y, cw, h, color, o = 1, gap = 1.5, show, glow = 0, colorAt, rx = 3 }: { bytes: Uint8Array; x: number | ((i: number) => number); y: number; cw: number; h: number; color: string; o?: number; gap?: number; show?: (i: number) => number; glow?: number; colorAt?: (i: number) => string; rx?: number }) {
  if (o <= 0.01) return null;
  const xs = typeof x === 'number' ? (i: number) => x + i * cw : x;
  return (
    <g opacity={o}>
      {Array.from(bytes, (b, i) => {
        const v = show ? show(i) : 1;
        if (v <= 0.01) return null;
        const c = colorAt ? colorAt(i) : color;
        return <rect key={i} x={xs(i)} y={y - (h * v) / 2} width={Math.max(0.8, cw - gap)} height={h * v} rx={Math.min(rx, cw / 3)} fill={shade(b, c)} stroke={glow > 0.01 ? c : 'none'} strokeOpacity={glow} strokeWidth={1.5} />;
      })}
    </g>
  );
}

function Envelope({ x, y, open, o }: { x: number; y: number; open: number; o: number }) {
  if (o <= 0.01) return null;
  const w = 74;
  const h = 50;
  const flapY = lerp(y - h / 2 + 26, y - h / 2 - 22, open);
  return (
    <g opacity={o}>
      {open > 0.05 && (
        <g transform={`translate(0,${-16 * open})`} opacity={open}>
          <rect x={x - 26} y={y - 30} width={52} height={40} rx={4} fill="#2a1416" stroke={RED} strokeWidth={2} />
          <line x1={x - 16} y1={y - 18} x2={x + 16} y2={y - 18} stroke={RED} strokeWidth={3} />
          <line x1={x - 16} y1={y - 8} x2={x + 10} y2={y - 8} stroke={RED} strokeWidth={3} />
        </g>
      )}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill="#1a202b" stroke={open > 0.5 ? RED : GREEN} strokeWidth={2.2} />
      <path d={`M${x - w / 2 + 3},${y - h / 2 + 2} L${x},${flapY} L${x + w / 2 - 3},${y - h / 2 + 2}`} fill="none" stroke={open > 0.5 ? RED : GREEN} strokeWidth={2.2} strokeLinejoin="round" />
      {open < 0.5 && <Lock x={x} y={y + 6} s={0.6} />}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life) * voice.duration;
  const keyIn = s.get(scene.keyIn);
  const nonceDrop = s.get(scene.nonceDrop);
  const crack = s.get(scene.crack);
  const envs = s.get(scene.envs);
  const opened = s.get(scene.opened);
  const noFs = s.get(scene.noFs);
  const l0out = s.get(scene.l0out);
  const knot = smooth(s.get(scene.knot));
  const unroll = s.get(scene.unroll);
  const demo = s.get(scene.demo);
  const cut = smooth(s.get(scene.cut));
  const c1 = s.get(scene.c1);
  const c2 = s.get(scene.c2);
  const c3 = s.get(scene.c3);
  const spread = smooth(s.get(scene.spread));
  const up = smooth(s.get(scene.up));
  const msg = s.get(scene.msg);
  const pad = s.get(scene.pad);
  const stream = s.get(scene.stream);
  const showBits = s.get(scene.showBits);
  const ksO = s.get(scene.ksO);
  const authDown = s.get(scene.authDown);
  const topOut = s.get(scene.topOut);
  const macOut = s.get(scene.macOut);
  const nonceIn = smooth(s.get(scene.nonceIn));
  const bracket = s.get(scene.bracket);
  const swap = s.get(scene.swap);
  const fail = s.get(scene.fail);
  const pay = smooth(s.get(scene.pay));
  const ver = s.get(scene.ver);
  const segN = s.get(scene.segN);
  const segC = s.get(scene.segC);
  const segM = smooth(s.get(scene.segM));
  const sum = s.get(scene.sum);
  const oneLetter = s.get(scene.oneLetter);
  const read = s.get(scene.read);
  const cardU = s.get(scene.card);
  const drop = smooth(s.get(scene.drop));
  const pulseN = s.get(scene.pulseN);
  const pulseC = s.get(scene.pulseC);
  const pulseM = s.get(scene.pulseM);
  const sealed = s.get(scene.sealed);
  const env = s.get(scene.env);
  const goesO = s.get(scene.goesO);
  const breathe = 0.5 + 0.5 * Math.sin(t * 2.2);

  // ── line 0: key + nonce, then they collapse into HKDF-expand ──
  const cw0 = 16;
  const keyX = lerp(X0, 640 - 32 * 10 - 4, knot);
  const nonceX = lerp(X0 + 32 * cw0 + 76, 644, knot);
  const cwK = lerp(cw0, 10, knot);
  const msgIdx = Math.min(2, Math.max(0, Math.ceil(nonceDrop) - 1));
  const dropFrac = nonceDrop - Math.floor(nonceDrop);
  const nonceY = nonceDrop <= 0 ? RY - 140 : RY - (dropFrac > 0 && nonceDrop < 3 ? (1 - smooth(dropFrac)) * 120 : nonceDrop >= 3 ? 0 : 0);
  const nonceO = clamp(nonceDrop * 3) * (1 - span(unroll, 0.75, 1));
  const keyO = keyIn * (1 - span(unroll, 0.75, 1));
  const reach = unroll * 560; // the ribbon eats the inputs from the middle out
  const notEaten = (x: number) => (Math.abs(x - 640) > reach ? 1 : 0);
  const red = crack * (1 - l0out);
  const l0O = 1 - l0out;

  // ── the 76-byte ribbon ──
  const ribbonVis = unroll > 0;
  const g = lerp(0, 30, cut) + 40 * spread;
  // top row in line 3
  const cwR = lerp((W - 2 * g) / 76, 8.6, up);
  const gR = lerp(g, 34, up);
  const x0R = lerp(X0, 640 - (76 * 8.6 + 68) / 2, up);
  const yR = lerp(RY, 150, up);
  const hR = lerp(RH, 40, up);
  const ribX = (i: number) => x0R + i * cwR + (i >= 32 ? gR : 0) + (i >= 44 ? gR : 0);
  const shown = (i: number) => (Math.abs(ribX(i) + cwR / 2 - 640) < unroll * 560 + 0.01 ? 1 : 0);
  const ribColor = (i: number) => {
    const k = i < 32 ? c1 : i < 44 ? c2 : c3;
    return mix('#6b7280', pieceColor(i), k);
  };
  let count = 0;
  for (let i = 0; i < 76; i++) count += shown(i);
  const authU = clamp(authDown);
  const authOut = clamp(authDown - 1);
  const topO = 1 - topOut;

  // ── the message row (line 3) and the payload (lines 4–6) ──
  const cwM = W / 34;
  const cwNC = (W - 20) / 66;
  const cw99 = W / 99;
  const cipherX0 = lerp(lerp(X0, X0 + 32 * cwNC + 20, nonceIn), X0 + 33 * cw99, pay);
  const cipherCw = lerp(lerp(cwM, cwNC, nonceIn), cw99, pay);
  const nonceX0 = lerp(lerp(-700, X0, nonceIn), X0 + cw99, pay);
  const nonceCw = lerp(cwNC, cw99, pay);
  const macY = lerp(lerp(RY + 40, RY + 110, smooth(macOut)), RY, segM);
  const macX0 = lerp(X0 + 32 * cwNC + 20, X0 + 67 * cw99, segM);
  const macCw = lerp(cwNC, cw99, segM);
  const rowH = lerp(60, RH, pay);
  const msgRowVis = msg > 0.01;

  // the bar shrinks into the card's content row
  const into = drop;
  const barX = (x: number) => lerp(x, STRIP_X + ((x - X0) / cw99) * STRIP_CW, into);
  const barY = lerp(RY, contentY + 20, into);
  const barH = lerp(rowH, 7, into);
  const barCw = (cw: number) => lerp(cw, (cw / cw99) * STRIP_CW, into);

  const flipAt = (i: number) => clamp(stream * 36 - i - 0.5);
  const cardRows: CardRow[] = [
    { label: 'pubkey', value: '82f1…b7d9', hot: env * (0.75 + 0.25 * breathe) },
    { label: 'tags', value: '[["p","6b0d…8e2f"]]', hot: env * (0.75 + 0.25 * breathe) },
    { label: 'created_at', value: '1700003340', hot: env * (0.75 + 0.25 * breathe) },
    {
      label: 'content',
      value: '',
      lock: sealed,
      custom: (vx, cy) => (
        <text x={vx} y={cy + 3} fill={GREEN} fontSize={26} fontFamily={MONO} opacity={span(drop, 0.5, 1)}>
          {B64.slice(0, 26)}…
        </text>
      ),
    },
    { label: 'sig', value: 'aa91…' },
  ];

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── lines 6–7: the event card ── */}
      {cardU > 0.01 && (
        <g transform={`translate(0,${(1 - cardU) * 30})`}>
          <EventCard id={ID} x={CARD.x} y={CARD.y} w={CARD.w} rows={cardRows} t={t} rowH={CARD.rowH} head={CARD.head} fs={28} labelW={CARD_LABEL_W} o={cardU} title="an event" rim={mix('#5b6577', RED, env * 0.8)}>
            {sealed > 0.01 && (
              <g opacity={sealed}>
                <Halo id={ID} name="green" x={CARD.x + CARD.w - 42} y={contentY - 5} r={60} />
              </g>
            )}
          </EventCard>
          {/* the payload strip under the content text */}
          {into > 0.99 && (
            <g>
              <rect x={STRIP_X} y={contentY + 16} width={STRIP_CW} height={7} fill="#e2e8f0" />
              <Cells bytes={DEMO_NONCE} x={STRIP_X + STRIP_CW} y={contentY + 20} cw={STRIP_CW} h={7} color={NONCE} gap={0.6} glow={pulseN} rx={1} />
              <Cells bytes={CIPHER} x={STRIP_X + 33 * STRIP_CW} y={contentY + 20} cw={STRIP_CW} h={7} color={GREEN} gap={0.6} glow={pulseC} rx={1} />
              <Cells bytes={MAC} x={STRIP_X + 67 * STRIP_CW} y={contentY + 20} cw={STRIP_CW} h={7} color={AUTH} gap={0.6} glow={pulseM} rx={1} />
              <rect x={STRIP_X + ((t * 0.35) % 1) * 99 * STRIP_CW - 20} y={contentY + 12} width={40} height={15} rx={6} fill="#ffffff" opacity={0.35} />
            </g>
          )}
          <text x={990} y={contentY - 8} fontSize={26} fontFamily={UI} opacity={goesO}>
            <tspan x={990} fill={GREEN} fontSize={26}>goes into the</tspan>
            <tspan x={990} dy={32} fill={GREEN} fontSize={26}>content field</tspan>
          </text>
          {sealed > 0.01 && (
            <g opacity={sealed}>
              <circle cx={1010} cy={contentY} r={22} fill="#0e1d18" stroke={GREEN} strokeWidth={2.5} />
              <Tick x={1010} y={contentY} s={0.8} u={sealed} />
              <Label x={1044} y={contentY + 10} text="sealed letter" color={GREEN} fs={28} />
            </g>
          )}
          {env > 0.01 && (
            <text x={990} y={CARD.y + CARD.head + CARD.rowH * 1.5 - 8} fontSize={28} fontFamily={UI} opacity={env}>
              <tspan x={990} fill={RED} fontSize={28} fontWeight={650}>envelope:</tspan>
              <tspan x={990} dy={34} fill={RED} fontSize={28} fontWeight={650}>still readable</tspan>
            </text>
          )}
        </g>
      )}
      {/* ── line 0 ── */}
      {keyO > 0.01 && (
        <g>
          <Halo id={ID} name={red > 0.5 ? 'red' : 'violet'} x={keyX + 16 * cwK} y={RY} r={260 * (1 - knot) + 40} o={0.5 * keyO} />
          <Cells bytes={CONV_KEY} x={keyX} y={RY} cw={cwK} h={RH} color={mix(VIOLET, RED, red)} o={keyO} show={(i) => notEaten(keyX + i * cwK)} />
          <rect x={keyX - 6} y={RY - RH / 2 - 6} width={32 * cwK + 10} height={RH + 12} rx={12} fill="none" stroke={mix(VIOLET, RED, red)} strokeWidth={2.5} opacity={keyO * (1 - clamp(unroll * 4))} />
          {crack > 0.01 && l0O > 0.01 && (
            <path
              d={`M${keyX + 250},${RY - RH / 2 - 8} l18,24 l-22,16 l20,22 l-14,24`}
              fill="none"
              stroke="#fff1f1"
              strokeWidth={4}
              strokeLinejoin="round"
              strokeDasharray={140}
              strokeDashoffset={140 * (1 - crack)}
              opacity={l0O}
            />
          )}
          <text x={X0} y={RY - RH / 2 - 24} fill={mix(VIOLET, RED, red)} fontSize={28} fontWeight={650} fontFamily={UI} opacity={keyO * (1 - knot)}>
            conversation key · 32 bytes
          </text>
          <Label x={X0} y={RY + RH / 2 + 48} text="leaked key → every message opens" color={RED} fs={28} o={red} />
        </g>
      )}
      {nonceO > 0.01 && (
        <g>
          <Cells bytes={NONCES[msgIdx]} x={nonceX} y={nonceY} cw={cwK} h={RH} color={NONCE} o={nonceO} show={(i) => notEaten(nonceX + i * cwK)} />
          <rect x={nonceX - 6} y={nonceY - RH / 2 - 6} width={32 * cwK + 10} height={RH + 12} rx={12} fill="none" stroke={NONCE} strokeWidth={2.5} opacity={nonceO * (1 - clamp(unroll * 4))} />
          <text x={X0 + 32 * cw0 + 76} y={RY - RH / 2 - 24} fill={NONCE} fontSize={26} fontWeight={600} fontFamily={UI} opacity={nonceO * (1 - knot)}>
            nonce = a fresh random 32-byte number
          </text>
          <text x={X0 + 32 * cw0 + 76} y={RY + RH / 2 + 48} fill={NONCE} fontSize={28} fontWeight={650} fontFamily={UI} opacity={nonceO * l0O}>
            message {msgIdx + 1}
          </text>
        </g>
      )}
      {envs > 0.01 && l0O > 0.01 && (
        <g opacity={l0O}>
          {Array.from({ length: 7 }, (_, i) => (
            <Envelope key={i} x={300 + i * 115} y={182} open={smooth(stag(opened, i, 7, 0.5))} o={envs} />
          ))}
          <Label x={232} y={190} text="old" color={DIM} fs={24} anchor="end" o={envs} />
          <Label x={1068} y={190} text="new" color={DIM} fs={24} o={envs} />
          <Label x={640} y={112} text="no forward secrecy" color={RED} fs={32} anchor="middle" o={noFs} />
        </g>
      )}

      {/* ── line 1: HKDF-expand ── */}
      {knot > 0.01 && up < 1 && (
        <g opacity={1 - up}>
          <Halo id={ID} name="violet" x={640} y={RY} r={110 + 20 * breathe} o={knot * (1 - span(unroll, 0.7, 1) * 0.6)} />
          <circle cx={640} cy={RY} r={10 + 6 * breathe} fill="#ffffff" opacity={knot * (1 - unroll)} />
          <Label x={640} y={RY - RH / 2 - 30} text="HKDF-expand" color={INK} fs={32} anchor="middle" o={knot * (1 - cut)} />
        </g>
      )}
      {ribbonVis && (
        <g>
          <Cells bytes={RIBBON} x={ribX} y={yR} cw={cwR} h={hR} color={DIM} colorAt={(i) => (i >= 44 && authU > 0 ? 'transparent' : ribColor(i))} show={(i) => shown(i) * (i < 44 ? topO : 1) * (i >= 44 && authU > 0 ? 0 : 1)} />
          {/* the count */}
          <text x={640} y={lerp(206, 92, up)} textAnchor="middle" fontSize={34} fontFamily={UI} opacity={1 - up}>
            <tspan fill={INK} fontSize={96} fontWeight={700}>
              {count}
            </tspan>
            <tspan fill={DIM} fontSize={34} dx={12}>
              bytes
            </tspan>
            {cut > 0.01 && (
              <tspan fill={INK} fontSize={34} opacity={cut} dx={10}>
                = 32 + 12 + 32
              </tspan>
            )}
          </text>
          {/* scissors lines */}
          {cut > 0.01 && up < 1 && [32, 44].map((b) => {
            const x = ribX(b) - gR / 2 - 0.75;
            return <line key={b} x1={x} y1={RY - RH / 2 - 26} x2={x} y2={lerp(RY - RH / 2 - 26, RY + RH / 2 + 26, clamp(cut * 1.4))} stroke={INK} strokeWidth={2.5} strokeDasharray="6 6" opacity={(1 - up) * (1 - spread)} />;
          })}
          {/* piece names */}
          {[
            { a: 0, b: 32, name: 'cipher key', bytes: '32 bytes', u: c1, color: C_KEY },
            { a: 32, b: 44, name: 'cipher nonce', bytes: '12 bytes', u: c2, color: C_NONCE },
            { a: 44, b: 76, name: 'authentication key', bytes: '32 bytes', u: c3, color: AUTH },
          ].map((p, k) => {
            const cx = (ribX(p.a) + ribX(p.b - 1) + cwR) / 2;
            const hide = k < 2 ? topO : authU > 0 ? 0 : 1;
            if (p.u <= 0.01 || hide <= 0.01) return null;
            const ly = yR + hR / 2 + lerp(46, 30, up);
            return (
              <text key={k} x={cx} y={ly} textAnchor="middle" fontSize={lerp(28, 22, up)} fontFamily={UI} opacity={p.u * hide}>
                <tspan x={cx} fill={p.color} fontSize={lerp(28, 22, up)} fontWeight={650}>
                  {p.name}
                </tspan>
                <tspan x={cx} dy={lerp(30, 24, up)} fill={DIM} fontSize={lerp(24, 20, up)}>
                  {p.bytes}
                </tspan>
              </text>
            );
          })}
          {/* the keystream comes from the cipher key and nonce */}
          {ksO > 0.01 && (
            <g opacity={ksO}>
              <Halo id={ID} name="violet" x={(ribX(0) + ribX(43)) / 2} y={yR} r={240} o={0.5} />
              <path d={`M${(ribX(0) + ribX(43)) / 2},${yR + hR / 2 + 40} C${(ribX(0) + ribX(43)) / 2},${300} ${300},${300} ${300},${RY + 52}`} fill="none" stroke={C_KEY} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
            </g>
          )}
        </g>
      )}
      {/* the authentication key, moving down to sign */}
      {authU > 0.01 && authOut < 1 && (
        <g opacity={1 - authOut}>
          <Cells
            bytes={HMAC_KEY}
            x={(i) => lerp(ribX(44 + i), 140 + i * 9, smooth(authU))}
            y={lerp(yR, RY + 110, smooth(authU))}
            cw={cwR}
            h={40}
            color={AUTH}
            o={1}
            glow={macOut * (1 - macOut) * 4}
          />
          <text x={lerp(ribX(60), 140 + 16 * 9, smooth(authU))} y={lerp(yR + 50, RY + 160, smooth(authU))} textAnchor="middle" fill={AUTH} fontSize={24} fontWeight={650} fontFamily={UI}>
            authentication key
          </text>
        </g>
      )}

      {/* demo label */}
      <Label x={X0} y={70} text={cardU > 0.5 ? 'demo payload, made-up keys' : 'demo inputs, not a live message'} color={DIM} fs={22} weight={400} o={demo} />

      {/* ── line 3: the message row ── */}
      {msgRowVis && (
        <g>
          {/* the 32-byte nonce joins for the MAC */}
          {nonceIn > 0.01 && into < 1 && (
            <Cells bytes={DEMO_NONCE} x={(i) => barX(nonceX0 + i * nonceCw)} y={barY} cw={barCw(nonceCw)} h={barH} color={NONCE} glow={pulseN} />
          )}
          {(() => {
            const cells: JSX.Element[] = [];
            const groups: Record<string, { xs: number[]; chars: string[]; fs: number }> = {};
            const cwc = barCw(cipherCw);
            Array.from(PADDED).forEach((_, i) => {
              const isMsg = i >= 2 && i < 15;
              const isPre = i < 2;
              const v = Math.min(1, isMsg ? clamp(msg * 1.6 - (i - 2) * 0.05) : isPre ? smooth(clamp(pad * 3)) : smooth(stag(pad, i - 15, 19, 0.4)));
              if (v <= 0.01) return;
              const f = flipAt(i);
              const flipS = Math.abs(Math.cos(Math.PI * f));
              const done = f >= 0.5;
              const isSwap = i === 20 && swap > 0;
              const x = barX(cipherX0 + i * cipherCw) + (isPre ? (1 - v) * -60 : 0);
              const y = barY - (isSwap ? swap * 46 : 0);
              const h = barH * (f > 0 && f < 1 ? flipS : 1);
              const base = isPre ? '#7c8798' : isMsg ? '#cbd5e1' : BLUR;
              const live = done ? 0.4 + 0.12 * Math.sin(t * 2.4 + i * 0.9) : 0.4;
              const fill = done ? (isSwap ? mix(shade(CIPHER[i], GREEN), RED, swap) : shade(CIPHER[i], GREEN, live)) : mix('#141826', base, 0.55);
              cells.push(
                <rect key={i} x={x} y={y - h / 2} width={Math.max(0.8, cwc - 2)} height={h} rx={Math.min(5, cwc / 3)} fill={fill} opacity={v} stroke={done && pulseC > 0 ? GREEN : 'none'} strokeOpacity={pulseC} strokeWidth={1.5} />,
              );
              if (cwc > 26 && h > 30 && v > 0.5 && swap <= 0) {
                const ch = done ? B64A[CIPHER[i] % 64] : isPre ? (i === 0 ? '00' : '0d') : isMsg ? PLAINTEXT[i - 2] : '0';
                const key = done ? 'done' : isPre ? 'pre' : isMsg ? 'msg' : 'pad';
                const grp = (groups[key] ??= { xs: [], chars: [], fs: isPre ? 19 : 26 });
                if (isPre && !done) {
                  // two characters in one cell
                  grp.xs.push(x + cwc / 2 - 7, x + cwc / 2 + 5);
                  grp.chars.push(ch[0], ch[1]);
                } else {
                  grp.xs.push(x + cwc / 2 - 1);
                  grp.chars.push(ch === ' ' ? '·' : ch);
                }
              }
            });
            const ink: Record<string, string> = { done: '#06231a', pre: INK, msg: '#0b1020', pad: '#2a1606' };
            return (
              <>
                {cells}
                <text y={barY + 9} textAnchor="middle" fontSize={26} fontWeight={600} fontFamily={MONO}>
                  {Object.entries(groups).map(([k, gr]) => (
                    <tspan key={k} x={gr.xs.map((v) => v.toFixed(1)).join(' ')} fill={ink[k]} fontSize={gr.fs}>
                      {gr.chars.join('')}
                    </tspan>
                  ))}
                </text>
              </>
            );
          })()}
          <Label x={X0} y={RY - 52} text="“see you at 7?” = 13 bytes" color={INK} fs={28} o={msg * (1 - nonceIn)} />
          <Label x={1190} y={RY - 52} text="2-byte length + padding = 34 bytes" color={BLUR} fs={28} anchor="end" o={span(pad, 0.4, 1) * (1 - nonceIn)} />
        </g>
      )}
      {/* the keystream (for show) */}
      {ksO > 0.01 && (
        <g opacity={ksO}>
          <Cells bytes={KEYSTREAM} x={X0} y={RY + 70} cw={cwM} h={26} color={C_KEY} show={(i) => clamp(stream * 36 - i + 1.5)} />
          <Label x={X0} y={RY + 124} text="ChaCha20 keystream" color={C_KEY} fs={26} o={1} />
          <Label x={1190} y={RY + 124} text="demo bits, only for show" color={DIM} fs={24} weight={400} anchor="end" o={showBits} />
          {stream > 0 && stream < 1 && <rect x={X0 + stream * 36 * cwM - 4} y={RY - 40} width={4} height={140} rx={2} fill="#ffffff" opacity={0.7} />}
        </g>
      )}

      {/* ── line 4: the MAC ── */}
      {macOut > 0.01 && into < 1 && (
        <g>
          <Cells bytes={MAC} x={(i) => barX(macX0 + i * macCw)} y={segM > 0 ? barY : macY} cw={barCw(macCw)} h={segM > 0 ? barH : lerp(40, rowH, segM)} color={mix(AUTH, RED, fail)} o={clamp(macOut * 2)} glow={pulseM} />
          <text x={macX0 + 16 * macCw} y={RY + 172} textAnchor="middle" fontSize={28} fontFamily={UI} opacity={clamp(macOut * 2) * (1 - segM)}>
            <tspan fill={mix(AUTH, RED, fail)} fontSize={28} fontWeight={650}>
              {fail > 0.5 ? 'invalid MAC' : 'MAC · 32 bytes'}
            </tspan>
          </text>
        </g>
      )}
      {bracket > 0.01 && (
        <g opacity={bracket}>
          <path d={`M${X0},${RY - 44} v-12 H${X0 + 66 * cwNC + 20} v12`} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={640} y={RY - 70} text="MAC = HMAC-SHA256 over nonce + ciphertext" color={INK} fs={28} anchor="middle" />
        </g>
      )}
      <Label x={640} y={RY - 112} text="swap anything → invalid MAC" color={RED} fs={30} anchor="middle" o={fail} />
      {fail > 0.01 && (
        <g opacity={fail}>
          <path d={`M${macX0 + 32 * macCw + 22},${macY - 16} l26,26 m0,-26 l-26,26`} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}

      {/* ── line 5: the payload ── */}
      {ver > 0.01 && into < 1 && (
        <g>
          <rect x={barX(X0)} y={barY - barH / 2} width={Math.max(0.8, barCw(cw99) - 1.5)} height={barH} rx={2} fill="#e2e8f0" opacity={ver} />
          <Label x={X0} y={RY - 54} text="version 02 · 1 byte" color={INK} fs={26} o={ver * (1 - into) * (1 - read)} />
        </g>
      )}
      {pay > 0.01 && into <= 0 && (
        <g opacity={1 - span(read, 0, 0.08)}>
          <Label x={X0 + cw99 * 17} y={RY + 76} text="nonce · 32 bytes" color={NONCE} fs={26} anchor="middle" o={segN} />
          <Label x={X0 + cw99 * 50} y={RY + 76} text="ciphertext · 34 bytes" color={GREEN} fs={26} anchor="middle" o={segC} />
          <Label x={X0 + cw99 * 83} y={RY + 76} text="mac · 32 bytes" color={AUTH} fs={26} anchor="middle" o={segM} />
        </g>
      )}
      {(sum > 0.01 || read > 0.01) && into < 1 && (
        <text x={640} y={170} textAnchor="middle" fontSize={34} fontFamily={UI} opacity={(sum > 0 ? sum : 1) * (1 - span(into, 0, 0.3))}>
          {read < 0.15 ? (
            <>
              <tspan fill={INK} fontSize={48}>1 + 32 + 34 + 32 = </tspan>
              <tspan fill={INK} fontSize={92} fontWeight={700}>99</tspan>
              <tspan fill={DIM} fontSize={34}> bytes</tspan>
            </>
          ) : (
            <>
              <tspan fill={INK} fontSize={48}>99 ÷ 3 × 4 = </tspan>
              <tspan fill={GREEN} fontSize={92} fontWeight={700}>132</tspan>
              <tspan fill={DIM} fontSize={34}> characters</tspan>
            </>
          )}
        </text>
      )}
      <Label x={640} y={230} text="a one-letter message: also 99" color={DIM} fs={28} anchor="middle" o={oneLetter} />

      {/* ── line 6: base64 ── */}
      {read > 0.01 && (
        <g opacity={1 - span(drop, 0, 0.5)}>
          {read < 1 && <rect x={X0 + Math.floor(clamp(read) * 33) * 3 * cw99 - 3} y={RY - RH / 2 - 8} width={3 * cw99 + 4} height={RH + 16} rx={4} fill="none" stroke="#ffffff" strokeWidth={2.5} />}
          {B64_LINES.map((line, k) => {
            const nShown = Math.max(0, Math.min(line.length, Math.floor(read * 132) - k * 44));
            if (nShown <= 0) return null;
            return (
              <text key={k} x={640} y={lerp(RY + 82 + k * 34, contentY, drop)} textAnchor="middle" fill={GREEN} fontSize={24} fontFamily={MONO}>
                {line.slice(0, nShown)}
              </text>
            );
          })}
        </g>
      )}

    </g>
  );
}

export { Render };
export const vizScene = () => scene;

export function Chapter3() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(st) => <Render s={st} />}
      </Player>
    </div>
  );
}
