// The URL Shortener, chapter 2: the seven-slot plate is minted. A counter fails, MD5 makes a 128-bit bar, a dial of
// 62 symbols turns to each remainder as the bar is divided by 62, and the first seven of 21 symbols fill the plate.
import type { ReactElement } from 'react';
import { CanvasLayer, Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  Cross,
  Drum,
  GREEN_LIT,
  Glow,
  INK,
  LINK,
  Label,
  LinkPlate,
  Machine,
  RED,
  SOFT,
  Tick,
  bump,
  clamp01,
  frac,
  lerp,
  mix,
  mono,
  plateWidth,
  run,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'url-shortener-2';
const D = voice.duration;

// ── the real numbers: MD5(73.223.4.87 + 1467906443) in base 62 ──
const ALPHA = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MD5_HEX = '075bd76434d68fa29a6b87a4e284d161';
const HEX_SPACED = '075bd764 34d68fa2 9a6b87a4 e284d161';
const N0 = BigInt('0x' + MD5_HEX);
const QUOTS: bigint[] = [N0]; // q_k before division k
const REMS: number[] = [];
{
  let q = N0;
  while (q > 0n) {
    REMS.push(Number(q % 62n));
    q = q / 62n;
    QUOTS.push(q);
  }
}
const STEPS = REMS.length; // 21
const ENCODED = REMS.map((r) => ALPHA[r]).reverse().join(''); // dSUUsvoCWnklpNI0YQ4Ux
const bitsOf = (q: bigint) => (q === 0n ? 0 : q.toString(2).length);
const BITLEN = QUOTS.map(bitsOf);
const N0_BITS = N0.toString(2).padStart(128, '0');

// ── the bar of 128 bits ──
const BX0 = 60;
const BPX = 1160 / 128;

// ── the dial of 62 symbols ──
const RC = { x: 640, y: 412, r: 160 };
const groupColor = (i: number) => (i < 10 ? '#e2e8f0' : i < 36 ? '#7dd3fc' : '#c4b5fd');
/** dial rotation that brings symbol i to the top, unwrapped to move the short way */
const ROTS: number[] = [];
{
  let prev = 0;
  for (const r of REMS) {
    let a = (-r * 360) / 62;
    while (a - prev > 180) a -= 360;
    while (a - prev < -180) a += 360;
    ROTS.push(a);
    prev = a;
  }
}

// ── the tape: 21 cells at the top ──
const TS = 46;
const TG = 8;
const TX0 = 640 - ((STEPS + 1) * TS + STEPS * TG) / 2 + (TS + TG); // centred with room for a 22nd cell on the left
const TY = 92;
const tapeX = (j: number) => TX0 + j * (TS + TG) + TS / 2;

// ── the cloud of 62^7 names: 10,000 dots, one of them ours (about 1 in 10,000 are needed) ──
const CLOUD = (() => {
  const rand = mulberry32(62);
  return Array.from({ length: 10000 }, () => ({ x: 60 + rand() * 1160, y: 230 + rand() * 340, tw: rand() }));
})();
const LIT = { x0: 495, x1: 785, y0: 400, y1: 570 }; // 290 × 170 of the 1160 × 340 cloud: one eighth
const inLit = (p: { x: number; y: number }) => p.x >= LIT.x0 && p.x <= LIT.x1 && p.y >= LIT.y0 && p.y <= LIT.y1;
const NEED = { x: 640, y: 520 };

// ── MD5 scatter: inputs spread uniformly over a wide field ──
const SCATTER = (() => {
  const rand = mulberry32(5);
  return Array.from({ length: 360 }, () => ({ x: 70 + rand() * 1140, y: 240 + rand() * 320, d: rand() }));
})();

// ── the drum's stored names (made-up) ──
const STORED = ['x7Rq2Lp', 'M4nv0Yt', 'aB93kQz'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // the plate's place and size
  const px = tl.channel('px', 640);
  const py = tl.channel('py', 300);
  const ps = tl.channel('ps', 110);
  const place = (at: number, x: number, y: number, s: number, dur = 1.0) => {
    tl.tween(px, x, { at, dur, ease: ease.move });
    tl.tween(py, y, { at, dur, ease: ease.move });
    tl.tween(ps, s, { at, dur, ease: ease.move });
  };
  const plateIn = vis(tl, 'plateIn', 0.05, undefined, 0.6);

  // line 0
  const nums = vis(tl, 'nums', voice.on(0, 'seven') - 0.1, voice.at(1) - 0.5);
  const b7 = vis(tl, 'b7', voice.on(0, 'seven characters'), voice.at(1) - 0.5);
  const bUnique = vis(tl, 'bUnique', voice.on(0, 'unique'), voice.at(1) - 0.5);
  const bSafe = vis(tl, 'bSafe', voice.on(0, 'safe'), voice.at(1) - 0.5);
  const qmark = vis(tl, 'qmark', 0.3, voice.at(1) - 0.9);
  place(voice.at(1) - 0.4, 640, 150, 96);

  // line 1: a counter
  const counter = vis(tl, 'counter', voice.on(1, 'counter') - 0.1, voice.at(2) - 0.6);
  const count = tl.channel('count', 0);
  tl.set(count, 1, voice.on(1, 'One'));
  tl.set(count, 2, voice.on(1, 'two'));
  tl.set(count, 3, voice.on(1, 'three'));
  const countLab = vis(tl, 'countLab', voice.on(1, 'One'), voice.at(2) - 0.6);
  const guess = vis(tl, 'guess', voice.on(1, 'guessable') - 0.1, voice.on(1, 'single') - 0.4);
  const walk = run(tl, 'walk', voice.on(1, 'walk'), voice.on(1, 'single') - voice.on(1, 'walk') - 0.8, ease.linear);
  const flood = run(tl, 'flood', voice.on(1, 'single'), voice.end(1) - voice.on(1, 'single') + 1.2, ease.linear);
  const everyLab = vis(tl, 'everyLab', voice.on(1, 'every write'), voice.at(2) - 0.6);
  const neck = vis(tl, 'neck', voice.on(1, 'bottleneck'), voice.at(2) - 0.6);
  const cross = run(tl, 'cross', voice.on(1, 'waiting'), 0.6, ease.draw);
  const plateClear = tl.channel('plateClear', 0);
  tl.tween(plateClear, 1, { at: voice.at(2) - 0.6, dur: 0.4, ease: ease.move });

  // line 2: MD5
  const md5 = vis(tl, 'md5', voice.on(2, 'hashes') - 0.1, voice.on(3, 'one hundred') + 0.2, 0.6, 0.5);
  const inA = run(tl, 'inA', voice.on(2, "writer's address") - 0.1, 0.6, ease.enter);
  const inB = run(tl, 'inB', voice.on(2, 'timestamp') - 0.1, 0.6, ease.enter);
  const feed = run(tl, 'feed', voice.on(2, 'run them'), 0.9);
  const md5Lab = vis(tl, 'md5Lab', voice.on(2, 'MD5') - 0.05, voice.on(3, 'one hundred') + 0.2);
  const scatter = run(tl, 'scatter', voice.on(2, 'scatters'), voice.after(2, 'huge space') - voice.on(2, 'scatters'), ease.linear);
  const scatterOff = run(tl, 'scatterOff', voice.at(3) - 0.2, 0.6);

  // line 3: 128 bits
  const bar = run(tl, 'bar', voice.on(3, 'one hundred'), 1.5, ease.draw);
  const hex = vis(tl, 'hex', voice.on(3, 'one hundred') + 0.6, voice.at(4), 0.6);
  const bitsLab = vis(tl, 'bitsLab', voice.on(3, 'bit') - 0.1, voice.at(5));
  place(voice.on(3, 'far too long') - 0.15, BX0 + plateWidth(40) / 2, 150, 40, 0.9);
  const tooLong = run(tl, 'tooLong', voice.on(3, 'far too long') - 0.1, 1.4, ease.move);
  const tooLongOff = run(tl, 'tooLongOff', voice.at(4), 0.7);
  place(voice.at(4) + 0.1, 640, 80, 56);
  const barUp = run(tl, 'barUp', voice.at(4) + 0.1, 1.0);

  // line 4: base 62
  const ring = run(tl, 'ring', voice.on(4, 'Base 62') - 0.1, 0.9, ease.draw);
  const gDig = run(tl, 'gDig', voice.on(4, 'every digit'), 0.8, ease.enter);
  const gLow = run(tl, 'gLow', voice.on(4, 'lowercase'), 1.0, ease.enter);
  const gUp = run(tl, 'gUp', voice.on(4, 'uppercase'), 1.0, ease.enter);
  const groupLabs = vis(tl, 'groupLabs', voice.on(4, 'every digit'), voice.at(5) - 0.1, 0.5, 0.4);
  const big62 = vis(tl, 'big62', voice.on(4, 'Base 62') - 0.05);
  const legal = vis(tl, 'legal', voice.on(4, 'legal'), voice.at(5) + 0.1);

  // line 5: base 64
  const spin = tl.channel('spin', 0);
  tl.tween(spin, 106, { at: voice.on(5, 'Base 64') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(spin, 0, { at: voice.end(5) + 0.15, dur: 1.1, ease: ease.move });
  const extra = tl.channel('extra', 0);
  tl.tween(extra, 1, { at: voice.on(5, 'Base 64') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(extra, 0, { at: voice.end(5) + 0.15, dur: 0.9, ease: ease.move });
  const fall = run(tl, 'fall', voice.end(5) + 0.1, 1.0, ease.linear);
  const redPlus = run(tl, 'redPlus', voice.on(5, 'plus'), 0.4, ease.enter);
  const redSlash = run(tl, 'redSlash', voice.on(5, 'slash'), 0.4, ease.enter);
  const esc = vis(tl, 'esc', voice.on(5, 'escaping') - 0.1, voice.on(5, 'Not worth') - 0.1, 0.5, 0.3);
  const stamp = vis(tl, 'stamp', voice.on(5, 'Not worth') - 0.05, voice.end(5) + 0.2, 0.35, 0.4);

  // line 6–7: divide by 62, 21 times
  const tape = vis(tl, 'tape', voice.on(6, 'machine'), undefined, 0.7);
  place(voice.on(6, 'machine') + 1.0, 640, 130, 84, 0.5);
  const plateToTape = run(tl, 'plateToTape', voice.on(6, 'machine') - 0.2, 0.7);
  const divLab = vis(tl, 'divLab', voice.on(6, 'Divide') - 0.1, voice.on(7, 'keeps') - 0.3);
  const RUN_AT = voice.end(6) + 0.1; // the loop runs fast and is done as the voice says “twenty one”
  const divCount = vis(tl, 'divCount', RUN_AT, voice.after(7, 'result') + 0.25);
  const remLab = vis(tl, 'remLab', voice.on(6, 'remainder') - 0.1, RUN_AT);
  const most22 = vis(tl, 'most22', voice.on(7, 'most hashes') - 0.05, voice.after(7, 'result') + 0.25);
  const div = tl.channel('div', 0);
  tl.tween(div, 1, { at: voice.on(6, 'sixty two') - 0.2, dur: voice.after(6, 'symbol') - voice.on(6, 'sixty two') + 0.3, ease: ease.linear });
  tl.tween(div, 2, { at: voice.on(6, 'Divide again') - 0.1, dur: voice.after(6, 'another symbol') - voice.on(6, 'Divide again') + 0.1, ease: ease.linear });
  tl.tween(div, 3, { at: voice.on(6, 'Every division'), dur: 1.3, ease: ease.linear });
  tl.tween(div, 4, { at: voice.on(6, 'character'), dur: 1.2, ease: ease.linear });
  tl.tween(div, STEPS, { at: RUN_AT, dur: voice.on(7, 'twenty') + 0.1 - RUN_AT, ease: ease.linear });
  const keep = run(tl, 'keep', voice.on(7, 'keeps') - 0.1, 0.6, ease.draw);
  const grey = run(tl, 'grey', voice.on(7, 'first seven') - 0.1, 0.6);
  const lift = run(tl, 'lift', voice.after(7, 'result') + 0.25, 1.0);
  const ringOff = run(tl, 'ringOff', voice.after(7, 'result') + 0.25, 0.8);

  // line 8: 62^7
  const s62 = run(tl, 's62', voice.on(8, 'sixty two choices') - 0.1, 0.9, ease.linear);
  const power = run(tl, 'power', voice.on(8, 'would give') - 0.5, 0.7);
  const cloud = run(tl, 'cloud', voice.on(8, 'three and a half') - 0.15, 1.6, ease.enter);
  const tril = vis(tl, 'tril', voice.on(8, 'three and a half') - 0.15);
  const lit = run(tl, 'lit', voice.on(8, 'Most hashes') - 0.05, 1.0);
  const need = vis(tl, 'need', voice.on(8, 'three hundred'), undefined, 0.6);
  const cloudOff = run(tl, 'cloudOff', voice.end(8) + 0.4, 0.8);
  const numsOff = run(tl, 'numsOff', voice.end(9) + 0.3, 0.6);

  // line 9: uniform is not unique
  const uni = vis(tl, 'uni', voice.on(9, 'Uniform'), voice.end(9) + 0.3);
  const drum = vis(tl, 'drum', voice.on(9, 'Before') - 0.1, voice.end(9) + 0.3, 0.6);
  const drop1 = run(tl, 'drop1', voice.on(9, 'checks') - 0.3, 0.8);
  place(voice.on(9, 'checks') - 0.3, 640, 340, 34, 0.8);
  place(voice.on(9, 'if') - 0.2, 1040, 480, 30, 0.8);
  const scan1 = run(tl, 'scan1', voice.on(9, 'database'), voice.after(9, 'duplicate') - voice.on(9, 'database'), ease.linear);
  const ok1 = run(tl, 'ok1', voice.after(9, 'duplicate'), 0.5, ease.draw);
  const drop2 = run(tl, 'drop2', voice.on(9, 'if') - 0.1, voice.on(9, 'taken') - voice.on(9, 'if') + 0.1);
  const clash = vis(tl, 'clash', voice.on(9, 'taken'), voice.end(9) + 0.3, 0.3);
  const remint = run(tl, 'remint', voice.on(9, 'mints'), 0.7);
  const drop3 = run(tl, 'drop3', voice.on(9, 'mints another') + 0.4, voice.on(9, 'checks again') - voice.on(9, 'mints another') - 0.3);
  const ok2 = run(tl, 'ok2', voice.on(9, 'checks again') + 0.2, 0.5, ease.draw);

  // line 10: the link exists
  place(voice.at(10) - 0.6, 520, 320, 100, 1.2);
  const recipe = vis(tl, 'recipe', voice.on(10, 'minted') - 0.1);
  const hollow = run(tl, 'hollow', voice.on(10, 'Next') - 0.1, 1.2, ease.draw);

  return {
    tl, cam, clock, spin, px, py, ps, plateIn, nums, b7, bUnique, bSafe, qmark, counter, count, countLab, guess, walk, flood,
    everyLab, neck, cross, plateClear, md5, inA, inB, feed, md5Lab, scatter, scatterOff, bar, hex, bitsLab, tooLong,
    tooLongOff, barUp, ring, gDig, gLow, gUp, groupLabs, big62, legal, extra, fall, redPlus, redSlash, esc, stamp, tape,
    plateToTape, divLab, divCount, remLab, most22, div, keep, grey, lift, ringOff, s62, power, cloud, tril, lit, need, cloudOff, numsOff, uni,
    drum, drop1, scan1, ok1, drop2, clash, remint, drop3, ok2, recipe, hollow,
  };
}
const scene = buildScene();

function Badge({ x, y, text, opacity, color = GREEN_LIT }: { x: number; y: number; text: string; opacity: number; color?: string }) {
  if (opacity <= 0.01) return null;
  const w = text.length * 19 + 56;
  return (
    <g opacity={opacity} transform={`translate(${x}, ${y}) scale(${lerp(0.85, 1, smooth(opacity))})`}>
      <rect x={-w / 2} y={-30} width={w} height={60} rx={30} fill="#0d1a12" stroke={color} strokeWidth={2.5} />
      <Label x={0} y={1} text={text} size={34} color={color} weight={700} />
    </g>
  );
}

/** The bar of bits for a number of `bits` length (its top bits are the real binary of the current quotient). */
function Bits({ y, h, bits, q, opacity = 1, reveal = 1, bpx = BPX }: { y: number; h: number; bits: number; q: bigint; opacity?: number; reveal?: number; bpx?: number }) {
  const BPX = bpx;
  if (opacity <= 0.01 || bits <= 0) return null;
  const bin = q === 0n ? '' : q.toString(2);
  const n = Math.min(Math.ceil(bits), 128);
  const shown = Math.floor(n * clamp01(reveal));
  const out: ReactElement[] = [];
  for (let i = 0; i < shown; i++) {
    const b = bin[i] === '1';
    out.push(<rect key={i} x={BX0 + i * BPX + 0.6} y={y - h / 2} width={BPX - 1.2} height={h} rx={1.5} fill={b ? '#dbe6ff' : '#2a3654'} />);
  }
  return (
    <g opacity={opacity}>
      <rect x={BX0 - 4} y={y - h / 2 - 4} width={bits * BPX * clamp01(reveal) + 8} height={h + 8} rx={6} fill="#0b1120" stroke="#6f86b8" strokeOpacity={0.6} strokeWidth={1.5} />
      {out}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const clock = s.get(S.clock);
  const pX = s.get(S.px);
  const pY = s.get(S.py);
  const pS = s.get(S.ps);

  const count = s.get(S.count);
  const plateClear = s.get(S.plateClear);
  const tooLong = s.get(S.tooLong);
  const tooLongOff = s.get(S.tooLongOff);
  const plateToTape = s.get(S.plateToTape);
  const lift = smooth(s.get(S.lift));
  const div = s.get(S.div);
  const keep = s.get(S.keep);
  const grey = s.get(S.grey);
  const tape = s.get(S.tape);

  // what the plate holds
  let chars = '       ';
  const drops: number[] | undefined = undefined;
  if (count > 0 && plateClear < 1) {
    chars = String(count).padStart(7, '0');
  }
  const plateOp = s.get(S.plateIn) * (1 - plateToTape);
  const showFinal = lift > 0.001;
  if (showFinal) chars = LINK;

  // ── line 1 ──
  const counter = s.get(S.counter);
  const guess = s.get(S.guess);
  const walk = s.get(S.walk);
  const flood = s.get(S.flood);
  const neck = s.get(S.neck);

  // ── line 2 ──
  const md5 = s.get(S.md5);
  const inA = s.get(S.inA);
  const inB = s.get(S.inB);
  const feed = smooth(s.get(S.feed));
  const scatter = s.get(S.scatter);
  const scatterOff = s.get(S.scatterOff);

  // ── line 3+ ──
  const bar = s.get(S.bar);
  const barUp = smooth(s.get(S.barUp));
  const barY = lerp(330, 168, barUp);
  const barH = lerp(46, 24, barUp);
  const bpx = lerp(BPX, 1020 / 128, barUp);
  const k = Math.min(Math.floor(div), STEPS - 1);
  const f = div - Math.floor(div);
  const done = div >= STEPS;
  const stepK = done ? STEPS : k;
  const peel = done ? 1 : smooth(clamp01(f / 0.3));
  const barBits = done ? 0 : lerp(BITLEN[stepK], BITLEN[stepK + 1], peel);
  const barQ = done ? 0n : QUOTS[stepK];

  // ── the dial ──
  const ring = s.get(S.ring);
  const ringOff = smooth(s.get(S.ringOff));
  const extra = smooth(s.get(S.extra));
  const fall = s.get(S.fall);
  const nSlots = 62 + 2 * extra;
  let rot = 0;
  if (div > 0) {
    const turn = done ? 1 : smooth(clamp01((f - 0.3) / 0.3));
    const prev = k === 0 ? 0 : ROTS[k - 1];
    rot = done ? ROTS[STEPS - 1] : lerp(prev, ROTS[k], turn);
  } else {
    rot = s.get(S.spin) + Math.sin(clock * 0.9) * 2.5;
  }
  const groupP = [s.get(S.gDig), s.get(S.gLow), s.get(S.gUp)];
  const glyphAngle = (i: number) => (i * 360) / nSlots + rot;
  const gpos = (a: number, r: number) => ({ x: RC.x + Math.sin((a * Math.PI) / 180) * r, y: RC.y - Math.cos((a * Math.PI) / 180) * r });

  // the cloud
  const cloud = s.get(S.cloud);
  const cloudOff = s.get(S.cloudOff);
  const cloudOp = cloud * (1 - cloudOff);

  const hollow = s.get(S.hollow);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs uid={UID}>
        <radialGradient id={`${UID}-shade`}>
          <stop offset="0" stopColor="#05080f" stopOpacity={0.92} />
          <stop offset="0.7" stopColor="#05080f" stopOpacity={0.7} />
          <stop offset="1" stopColor="#05080f" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${UID}-dial`} cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#1d2840" />
          <stop offset="1" stopColor="#0a0f1c" />
        </radialGradient>
      </CastDefs>
      <Glow uid={UID} kind="gWhite" x={640} y={330} r={620} />

      {/* ── the cloud of possible names (canvas: 10,000 dots) ── */}
      {cloudOp > 0.01 ? (
        <CanvasLayer
          state={s}
          draw={(ctx) => {
            ctx.save();
            const n = Math.floor(CLOUD.length * clamp01(cloud * 1.05));
            const litV = s.get(S.lit);
            for (let i = 0; i < n; i++) {
              const p = CLOUD[i];
              const tw = 0.25 + 0.2 * Math.sin(clock * 1.5 + p.tw * 40);
              const inside = inLit(p);
              ctx.globalAlpha = tw * cloudOp * (inside ? 1 + 0.9 * litV : 1 - 0.75 * litV);
              ctx.fillStyle = inside && litV > 0.01 ? mix('#9fb0cc', '#e6edf6', litV) : '#9fb0cc';
              ctx.fillRect(p.x, p.y, 1.8, 1.8);
            }
            ctx.restore();
          }}
        />
      ) : null}

      {/* ── line 0: the badges ── */}
      <Badge x={330} y={470} text="7 characters" opacity={s.get(S.b7)} />
      <Badge x={640} y={470} text="unique" opacity={s.get(S.bUnique)} />
      <Badge x={950} y={470} text="safe in a URL" opacity={s.get(S.bSafe)} />

      {/* ── line 1: the counter ── */}
      {counter > 0.01 ? (
        <g opacity={counter}>
          {/* writers hammering one number */}
          {flood > 0.001
            ? Array.from({ length: 18 }, (_, j) => {
                const a = (150 + (j / 17) * 75) * (Math.PI / 180);
                const u = frac(flood * 7 + j * 0.37);
                const r = lerp(330, 70, u);
                return <circle key={j} cx={440 + Math.cos(a) * r} cy={400 + Math.sin(a) * r * 0.75} r={8} fill={AMBER} opacity={clamp01(flood * 6) * (u < 0.9 ? 1 : (1 - u) * 10)} />;
              })
            : null}
          <Machine uid={UID} x={440} y={400} w={260} h={130} heat={neck}>
            <Label x={440} y={404} text={count > 0 ? String(count) : '0'} size={88} family={mono} weight={700} color={mix('#ffffff', RED, neck)} />
          </Machine>
          <Label x={440} y={300} text="1, 2, 3 …" size={36} weight={700} opacity={s.get(S.countLab)} />
          <Label x={440} y={508} text="bottleneck" size={38} color={RED} weight={800} opacity={neck} />
          <Label x={620} y={384} text="one counter," size={32} color={SOFT} anchor="start" opacity={s.get(S.everyLab)} />
          <Label x={620} y={424} text="every write" size={32} color={SOFT} anchor="start" opacity={s.get(S.everyLab)} />
          <Cross x={440} y={400} s={70} draw={s.get(S.cross)} />
        </g>
      ) : null}
      {guess > 0.01 ? (
        <g opacity={guess}>
          <Label x={960} y={262} text="guessable" size={38} color={RED} weight={800} />
          {Array.from({ length: 5 }, (_, j) => {
            const y = 318 + j * 50;
            const seen = clamp01(walk * 5.5 - j);
            return (
              <g key={j} opacity={clamp01(guess * 6 - j * 0.6)}>
                <LinkPlate uid={UID} x={960} y={y} slot={27} chars={String(j + 1).padStart(7, '0')} glow={0} slotTint={() => (seen > 0.5 ? '#4a1620' : undefined)} />
              </g>
            );
          })}
          {walk > 0.001 && walk < 0.999 ? <circle cx={800} cy={318 + Math.min(4, walk * 5.5) * 50} r={10} fill={AMBER} /> : null}
        </g>
      ) : null}

      {/* ── line 2: MD5 ── */}
      {md5 > 0.01 ? (
        <g opacity={md5}>
          {scatter > 0.001 && scatterOff < 0.999
            ? SCATTER.map((p, i) => {
                const u = smooth(clamp01(scatter * 1.6 - p.d * 0.6));
                if (u <= 0) return null;
                return <circle key={i} cx={lerp(640, p.x, u)} cy={lerp(400, p.y, u)} r={3.2} fill="#a9b8d6" opacity={(1 - scatterOff) * 0.85} />;
              })
            : null}
          {[
            { t: '73.223.4.87', p: inA, y: 352 },
            { t: '1467906443', p: inB, y: 430 },
          ].map((c) => {
            if (c.p <= 0.01) return null;
            const x = lerp(lerp(-120, 230, smooth(c.p)), 620, feed);
            return (
              <g key={c.t} opacity={1 - clamp01((feed - 0.7) * 3.3)}>
                <rect x={x - 130} y={c.y - 28} width={260} height={56} rx={10} fill="#e9eef6" />
                <Label x={x} y={c.y + 1} text={c.t} size={32} family={mono} weight={700} color="#1b2436" />
              </g>
            );
          })}
          <Label x={230} y={292} text="address + timestamp" size={30} weight={600} opacity={clamp01(inB * 2) * (1 - feed)} />
          <Label x={230} y={492} text="an example address and time" size={24} color={SOFT} weight={500} opacity={clamp01(inB * 2) * (1 - feed)} />
          <Machine uid={UID} x={640} y={400} w={320} h={180} stroke="#8aa0d0">
            <Label x={640} y={404} text="hash" size={60} weight={700} color={SOFT} opacity={1 - s.get(S.md5Lab)} />
            <Label x={640} y={404} text="MD5" size={80} family={mono} weight={800} opacity={s.get(S.md5Lab)} />
          </Machine>
        </g>
      ) : null}

      {/* ── line 3: the 128-bit bar ── */}
      <Bits y={barY} h={barH} bits={barBits} q={barQ} reveal={bar} bpx={bpx} opacity={bar > 0 ? 1 - ringOff : 0} />
      <Label x={640} y={262} text={HEX_SPACED} size={34} family={mono} weight={600} color={SOFT} opacity={s.get(S.hex)} />
      <Label x={640} y={428} text="128 bits" size={76} family={mono} weight={800} opacity={s.get(S.bitsLab) * (1 - barUp)} />
      {barUp > 0.01 && s.get(S.bitsLab) > 0.01 ? (
        <g opacity={barUp * s.get(S.bitsLab)}>
          <rect x={BX0 + 510 - 80} y={barY - 20} width={160} height={40} rx={20} fill="#0b1120" stroke="#6f86b8" strokeWidth={1.5} />
          <Label x={BX0 + 510} y={barY + 1} text="128 bits" size={26} family={mono} weight={700} />
        </g>
      ) : null}
      {/* far too long: the hex spelled at the plate's size runs off the stage */}
      {tooLong > 0.01 && tooLongOff < 0.999 ? (
        <g opacity={1 - tooLongOff}>
          {Array.from({ length: 25 }, (_, j) => {
            const slot = 40;
            const x0 = BX0 + plateWidth(slot) + 6 + j * slot * 1.14;
            const u = clamp01(tooLong * 3 - j * 0.08);
            const edge = clamp01((1236 - x0 - slot) / 90);
            if (u <= 0 || edge <= 0) return null;
            return (
              <g key={j} opacity={u * edge}>
                <rect x={x0} y={150 - 20} width={slot} height={slot} rx={4} fill="#2a0f16" stroke={RED} strokeWidth={1.5} />
              </g>
            );
          })}
          {(() => {
            const xs: number[] = [];
            let str = '';
            for (let j = 0; j < 25; j++) {
              const x0 = BX0 + plateWidth(40) + 6 + j * 40 * 1.14;
              if (clamp01(tooLong * 3 - j * 0.08) < 0.6 || x0 + 40 > 1150) continue;
              xs.push(x0 + 20);
              str += MD5_HEX[j];
            }
            return str ? (
              <text x={xs.join(' ')} y={151} fontSize={33} fontFamily={mono} fontWeight={700} fill="#ffd4dc" textAnchor="middle" dominantBaseline="middle">
                {str}
              </text>
            ) : null;
          })()}
          <Label x={720} y={214} text="far too long for a link" size={34} color={RED} weight={800} opacity={clamp01(tooLong * 2 - 0.4)} />
        </g>
      ) : null}

      {/* ── line 4–7: the dial ── */}
      {ring > 0.001 && ringOff < 0.999 ? (
        <g opacity={1 - ringOff}>
          <circle cx={RC.x} cy={RC.y} r={RC.r + 26} fill={`url(#${UID}-dial)`} stroke="#4b5c80" strokeWidth={2} strokeDasharray={`${ring * 1200} 1200`} />
          <circle cx={RC.x} cy={RC.y} r={RC.r - 24} fill="#070b14" stroke="#33415c" strokeWidth={1.5} opacity={ring} />
          {/* the picking notch at the top */}
          <path d={`M${RC.x - 14},${RC.y - RC.r - 44} L${RC.x + 14},${RC.y - RC.r - 44} L${RC.x},${RC.y - RC.r - 28} Z`} fill={GREEN_LIT} opacity={ring * (div > 0 && !showFinal ? 1 : 0.5)} />
        </g>
      ) : null}
      {ring > 0.001 && ringOff < 0.999 ? (
        <g>
          {(() => {
            // settled glyphs as one run of text per group; arriving, picked and extra glyphs one by one
            const runs: { xs: number[]; ys: number[]; str: string }[] = [0, 1, 2].map(() => ({ xs: [], ys: [], str: '' }));
            const singles: ReactElement[] = [];
            for (let i = 0; i < 64; i++) {
              const isExtra = i >= 62;
              const g = i < 10 ? 0 : i < 36 ? 1 : 2;
              const appear = isExtra ? extra : stag(groupP[g], g === 0 ? i : g === 1 ? i - 10 : i - 36, g === 0 ? 10 : 26, 4);
              if (appear <= 0.01) continue;
              let p = gpos(glyphAngle(i), RC.r);
              let op = appear;
              if (isExtra && fall > 0) {
                p = { x: p.x + (i === 62 ? -1 : 1) * fall * 40, y: p.y + fall * fall * 260 };
                op *= 1 - fall;
              }
              const picking = div > 0 && !done && REMS[k] === i ? bump(clamp01((f - 0.45) / 0.4)) : 0;
              if (!isExtra && appear >= 0.999 && picking < 0.01) {
                runs[g].xs.push(Math.round(p.x * 10) / 10);
                runs[g].ys.push(Math.round((p.y + 1) * 10) / 10);
                runs[g].str += ALPHA[i];
                continue;
              }
              const ch = isExtra ? (i === 62 ? '+' : '/') : ALPHA[i];
              const red = isExtra ? (i === 62 ? s.get(S.redPlus) : s.get(S.redSlash)) : 0;
              const col = isExtra ? mix('#e2e8f0', RED, red) : mix(groupColor(i), GREEN_LIT, picking);
              singles.push(
                <g key={i} opacity={op}>
                  {isExtra ? <rect x={p.x - 15} y={p.y - 16} width={30} height={32} rx={6} fill="#2a0f16" stroke={RED} strokeWidth={red * 2.5} opacity={0.3 + 0.7 * red} /> : null}
                  <text x={p.x} y={p.y + 1} fontSize={22 + picking * 10 + (isExtra ? 4 : 0)} fontFamily={mono} fontWeight={700} fill={col} textAnchor="middle" dominantBaseline="middle">
                    {ch}
                  </text>
                </g>,
              );
            }
            const alpha = 1 - ringOff;
            return (
              <g>
                <CanvasLayer
                  state={s}
                  draw={(ctx) => {
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.font = `700 22px ${mono}`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    runs.forEach((r, g) => {
                      ctx.fillStyle = [groupColor(0), groupColor(10), groupColor(40)][g];
                      for (let j = 0; j < r.str.length; j++) ctx.fillText(r.str[j], r.xs[j], r.ys[j]);
                    });
                    ctx.restore();
                  }}
                />
                <g opacity={alpha}>{singles}</g>
              </g>
            );
          })()}
        </g>
      ) : null}
      {ring > 0.001 && ringOff < 0.999 ? (
        <g opacity={1 - ringOff}>
          {/* group names */}
          {[
            { t: '0–9', mid: 4.5, c: '#e2e8f0', p: groupP[0] },
            { t: 'a–z', mid: 22.5, c: '#7dd3fc', p: groupP[1] },
            { t: 'A–Z', mid: 48.5, c: '#c4b5fd', p: groupP[2] },
          ].map((gname) => {
            const p = gpos(glyphAngle(gname.mid), RC.r + 54);
            return <Label key={gname.t} x={p.x} y={p.y} text={gname.t} size={34} color={gname.c} weight={700} opacity={clamp01(gname.p * 2) * s.get(S.groupLabs)} />;
          })}
          {/* the centre: 62, or 64 for a moment */}
          <Label x={RC.x} y={RC.y - 14} text="62" size={96} family={mono} weight={800} opacity={s.get(S.big62)} />
          <Label x={RC.x} y={RC.y + 52} text="symbols" size={30} color={SOFT} opacity={s.get(S.big62) * (1 - extra)} />
          <Label x={RC.x} y={RC.y + 52} text="Base 64: + and /" size={26} color={RED} weight={700} opacity={extra} />
          {s.get(S.stamp) > 0.01 ? (
            <g opacity={s.get(S.stamp)} transform={`translate(${RC.x + RC.r + 150}, ${RC.y + 40}) rotate(-12) scale(${lerp(1.4, 1, smooth(s.get(S.stamp)))})`}>
              <rect x={-150} y={-36} width={300} height={72} rx={8} fill="#1a1f2b" stroke={SOFT} strokeWidth={4} />
              <Label x={0} y={2} text="not worth it" size={40} color={SOFT} weight={800} />
            </g>
          ) : null}
        </g>
      ) : null}
      <Label x={1010} y={330} text="all legal" size={34} color={GREEN_LIT} weight={700} opacity={s.get(S.legal)} />
      <Label x={1010} y={372} text="in a URL" size={34} color={GREEN_LIT} weight={700} opacity={s.get(S.legal)} />
      <Tick x={1010} y={430} s={26} draw={s.get(S.legal)} />
      {s.get(S.esc) > 0.01
        ? (() => {
            const pa = gpos(glyphAngle(62), RC.r + 40);
            const pb = gpos(glyphAngle(63), RC.r + 40);
            return (
              <g opacity={s.get(S.esc)}>
                <Label x={pa.x + 10} y={pa.y - 12} text="%2B" size={34} family={mono} color={RED} weight={800} anchor="start" />
                <Label x={pb.x + 10} y={pb.y + 22} text="%2F" size={34} family={mono} color={RED} weight={800} anchor="start" />
                <Label x={890} y={290} text="reserved in a URL" size={30} color={RED} weight={700} anchor="start" />
              </g>
            );
          })()
        : null}

      {/* ── line 6–7: the division machine ── */}
      {s.get(S.divLab) > 0.01 ? (
        <g opacity={s.get(S.divLab)}>
          <Label x={BX0 + barBits * bpx + 66} y={barY + 2} text={done ? '0' : '÷ 62'} size={40} family={mono} weight={800} color={AMBER} anchor="middle" />
        </g>
      ) : null}
      <Label x={1060} y={318} text={`${Math.min(STEPS, Math.max(4, Math.floor(div + (f > 0.6 ? 1 : 0))))} divisions`} size={36} weight={700} opacity={s.get(S.divCount)} />
      <Label x={1060} y={356} text="this example" size={26} color={SOFT} weight={600} opacity={s.get(S.divCount)} />
      <Label x={1060} y={430} text="most hashes: 22" size={30} color={SOFT} weight={700} opacity={s.get(S.most22)} />
      <Label x={RC.x + 230} y={RC.y - RC.r - 6} text="remainder → symbol" size={30} weight={600} color={GREEN_LIT} anchor="start" opacity={s.get(S.remLab)} />
      {/* the peeled piece of the bar falling into the dial, and the picked symbol flying up to the tape */}
      {div > 0 && !done
        ? (() => {
            const pieceU = clamp01(f / 0.35);
            const glyphU = smooth(clamp01((f - 0.6) / 0.4));
            const x0 = BX0 + BITLEN[k + 1] * bpx;
            const w = (BITLEN[k] - BITLEN[k + 1]) * bpx;
            const els: ReactElement[] = [];
            if (pieceU > 0 && pieceU < 1) {
              els.push(<rect key="piece" x={lerp(x0, RC.x - w / 2, pieceU)} y={lerp(barY - barH / 2, RC.y - 10, pieceU * pieceU)} width={w} height={barH} rx={3} fill={AMBER} opacity={1 - pieceU * 0.5} />);
            }
            if (glyphU > 0 && glyphU < 1) {
              const to = { x: tapeX(STEPS - 1 - k), y: TY };
              els.push(
                <text key="g" x={lerp(RC.x, to.x, glyphU)} y={lerp(RC.y - RC.r, to.y, glyphU) - bump(glyphU) * 30} fontSize={lerp(30, 38, glyphU)} fontFamily={mono} fontWeight={800} fill={GREEN_LIT} textAnchor="middle" dominantBaseline="middle">
                  {ALPHA[REMS[k]]}
                </text>,
              );
            }
            return els;
          })()
        : null}

      {/* the tape of 21 */}
      {tape > 0.01 && lift < 0.999 ? (
        <g opacity={tape}>
          {Array.from({ length: STEPS }, (_, j) => {
            const kk = STEPS - 1 - j; // which division fills this cell
            const filled = div >= kk + 1 || (div > kk && div - kk >= 0.999);
            const x = tapeX(j);
            const kept = j < 7;
            const g = kept ? 0 : grey;
            const mv = kept ? lift : 0;
            // kept cells travel to the plate
            const tx = lerp(x, pX - plateWidth(pS) / 2 + pS * 0.14 + j * pS * 1.14 + pS / 2, mv);
            const ty = lerp(TY, pY, mv);
            const sz = lerp(TS, pS, mv);
            const op = kept ? 1 - clamp01((lift - 0.85) * 6.7) : 1 - clamp01(lift * 2.5);
            return (
              <g key={j} opacity={op * (1 - g * 0.55)}>
                <rect x={tx - sz / 2} y={ty - sz / 2} width={sz} height={sz} rx={5} fill={kept && keep > 0.5 ? '#163a19' : '#121a2b'} stroke={kept && keep > 0.5 ? GREEN_LIT : '#4b5c80'} strokeWidth={1.5} />
                {filled && kept && lift > 0 ? (
                  <text x={tx} y={ty + 1} fontSize={sz * 0.8} fontFamily={mono} fontWeight={700} fill={mix(GREEN_LIT, '#7c879b', g)} textAnchor="middle" dominantBaseline="middle">
                    {ENCODED[j]}
                  </text>
                ) : null}
              </g>
            );
          })}
          {(() => {
            // the settled characters: two runs, the kept seven and the rest
            const runs = [
              { xs: [] as number[], str: '', col: GREEN_LIT, op: 1 - clamp01((lift - 0.85) * 6.7) },
              { xs: [] as number[], str: '', col: mix(GREEN_LIT, '#7c879b', grey), op: (1 - clamp01(lift * 2.5)) * (1 - grey * 0.55) },
            ];
            for (let j = 0; j < STEPS; j++) {
              const kk = STEPS - 1 - j;
              if (!(div >= kk + 1 || (div > kk && div - kk >= 0.999))) continue;
              const r = runs[j < 7 ? 0 : 1];
              if (j < 7 && lift > 0) continue;
              r.xs.push(tapeX(j));
              r.str += ENCODED[j];
            }
            return runs.map((r, i) =>
              r.str && r.op > 0.01 ? (
                <text key={i} x={r.xs.join(' ')} y={TY + 1} fontSize={TS * 0.8} fontFamily={mono} fontWeight={700} fill={r.col} opacity={r.op} textAnchor="middle" dominantBaseline="middle">
                  {r.str}
                </text>
              ) : null,
            );
          })()}
          {s.get(S.most22) > 0.01 ? (
            <rect x={tapeX(-1) - TS / 2} y={TY - TS / 2} width={TS} height={TS} rx={5} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="6 5" opacity={s.get(S.most22) * (1 - clamp01(lift * 2.5))} />
          ) : null}
          {keep > 0.01 && lift < 0.2 ? (
            <path
              d={`M${tapeX(0) - TS / 2 - 6},${TY + TS / 2 + 14} L${tapeX(0) - TS / 2 - 6},${TY + TS / 2 + 24} L${tapeX(6) + TS / 2 + 6},${TY + TS / 2 + 24} L${tapeX(6) + TS / 2 + 6},${TY + TS / 2 + 14}`}
              fill="none"
              stroke={GREEN_LIT}
              strokeWidth={4}
              strokeDasharray={`${keep * 420} 420`}
              opacity={1 - lift * 5}
            />
          ) : null}
          <Label x={tapeX(3)} y={TY + TS / 2 + 52} text="keep the first 7" size={30} color={GREEN_LIT} weight={700} opacity={keep * (1 - clamp01(lift * 5))} />
        </g>
      ) : null}

      {/* ── the plate ── */}
      <LinkPlate uid={UID} x={pX} y={pY} slot={pS} chars={chars} drops={drops} opacity={showFinal ? clamp01((lift - 0.8) * 5) : plateOp} numbers={s.get(S.nums)} glow={1 + 0.15 * Math.sin(clock * 1.7)} />
      {s.get(S.qmark) > 0.01 ? <Label x={pX + plateWidth(pS) / 2 + 60} y={pY + Math.sin(clock * 2) * 8} text="?" size={64} color={GREEN_LIT} weight={800} opacity={s.get(S.qmark)} /> : null}
      {tooLong > 0.01 && tooLongOff < 0.999 ? <Label x={BX0 + plateWidth(40) / 2} y={214} text="7 slots" size={28} color={GREEN_LIT} weight={700} opacity={(1 - tooLongOff) * clamp01(tooLong * 2)} /> : null}

      {/* ── line 8: 62^7 ── */}
      {(() => {
        const s62 = s.get(S.s62);
        const power = smooth(s.get(S.power));
        const tril = s.get(S.tril);
        const numsOff = s.get(S.numsOff);
        const cloudOffV = s.get(S.cloudOff);
        const els: ReactElement[] = [];
        if (s62 > 0.01 && power < 0.999) {
          for (let i = 0; i < 7; i++) {
            const sx = pX - plateWidth(pS) / 2 + pS * 0.14 + i * pS * 1.14 + pS / 2;
            const u = stag(s62, i, 7, 2);
            const x = lerp(sx, 610, power);
            const y = lerp(pY + pS * 0.65 + 30, 330, power);
            els.push(<Label key={`s${i}`} x={x} y={y} text="62" size={lerp(30, 90, power)} family={mono} weight={700} color={GREEN_LIT} opacity={u * (1 - power * 0.9)} />);
          }
        }
        const big = power * (1 - smooth(clamp01(tril * 1.3)));
        if (big > 0.01) {
          els.push(
            <text key="pow" x={640} y={336} fontSize={110} fontFamily={mono} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={big}>
              62<tspan dy={-44} fontSize={60}>7</tspan>
            </text>,
          );
        }
        if (tril > 0.01) {
          // three columns: all names, the part most hashes reach, and what we need. After line 8 they tuck to the
          // top while the drum checks names: the first two stack on the left, the need stays on the right.
          const t = cloudOffV;
          const litV = s.get(S.lit);
          const need = s.get(S.need);
          const sz = lerp(44, 30, t);
          const sub = lerp(28, 24, t);
          const col = (x0: number, x1: number, y0: number, y1: number) => ({ x: lerp(x0, x1, t), y: lerp(y0, y1, t) });
          const A = col(250, 250, 330, 205);
          const B = col(640, 250, 330, 285);
          const C = col(1030, 1030, 330, 205);
          const shade = (x: number, y: number, rx: number, key: string, op: number) => (
            <ellipse key={key} cx={x} cy={y + 6} rx={lerp(rx, 0, t)} ry={90} fill={`url(#${UID}-shade)`} opacity={(1 - t) * op} />
          );
          els.push(
            <g key="nums" opacity={1 - numsOff}>
              {shade(A.x, A.y, 230, 'sa', 1)}
              <text x={A.x} y={A.y - 58} fontSize={40} fontFamily={mono} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={tril * (1 - t)}>
                62<tspan dy={-16} fontSize={24}>7</tspan>
              </text>
              <Label x={A.x} y={A.y} text="3,521,614,606,208" size={lerp(38, 30, t)} family={mono} weight={800} opacity={tril} />
              <Label x={A.x} y={A.y + lerp(44, 32, t)} text="≈ 3.5 trillion names" size={sub} color={SOFT} opacity={tril} />
            </g>,
          );
          if (litV > 0.01) {
            els.push(
              <g key="most" opacity={litV * (1 - numsOff)}>
                {shade(B.x, B.y, 200, 'sb', 1)}
                {cloudOp > 0.01 ? (
                  <rect x={LIT.x0} y={LIT.y0} width={LIT.x1 - LIT.x0} height={LIT.y1 - LIT.y0} rx={8} fill="none" stroke={SOFT} strokeWidth={1.5} strokeDasharray="6 6" opacity={cloudOp * 0.7} />
                ) : null}
                <Label x={B.x} y={B.y} text="≈ 0.44 trillion" size={sz} family={mono} weight={800} />
                <Label x={B.x} y={B.y + lerp(44, 32, t)} text="most hashes" size={sub} color={SOFT} />
              </g>,
            );
          }
          if (need > 0.01) {
            els.push(
              <g key="need" opacity={need * (1 - numsOff)}>
                {shade(C.x, C.y, 200, 'sc', 1)}
                <Label x={C.x} y={C.y} text="360,000,000" size={sz} family={mono} weight={800} color={GREEN_LIT} />
                <Label x={C.x} y={C.y + lerp(44, 32, t)} text="needed in 3 years" size={sub} color={SOFT} />
              </g>,
            );
            if (cloudOp > 0.01) {
              const pulse = 1 + 0.25 * Math.sin(clock * 4);
              els.push(
                <g key="ours" opacity={cloudOp * need}>
                  <Glow uid={UID} kind="gGreen" x={NEED.x} y={NEED.y} r={40 * pulse} />
                  <circle cx={NEED.x} cy={NEED.y} r={3.5} fill={GREEN_LIT} />
                  <circle cx={NEED.x} cy={NEED.y} r={16 * pulse} fill="none" stroke={GREEN_LIT} strokeWidth={2} />
                  <line x1={NEED.x + 16} y1={NEED.y - 8} x2={C.x - 60} y2={C.y + 62} stroke={GREEN_LIT} strokeWidth={1.5} strokeOpacity={0.7} />
                </g>,
              );
            }
          }
        }
        return els;
      })()}

      {/* ── line 9: check the database ── */}
      {s.get(S.drum) > 0.01 ? (
        <g opacity={s.get(S.drum)}>
          <Drum uid={UID} x={640} y={450} rx={150} h={150} glow={0.3}>
            {STORED.map((n, i) => (
              <text key={n} x={640} y={432 + i * 34} fontSize={26} fontFamily={mono} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fill={i === 0 ? mix('#9ee6dc', RED, s.get(S.clash)) : '#9ee6dc'} opacity={0.85}>
                {n}
              </text>
            ))}
          </Drum>
          {/* the scanning request */}
          {s.get(S.scan1) > 0.001 && s.get(S.scan1) < 0.999 ? <circle cx={520} cy={432 + s.get(S.scan1) * 68} r={9} fill={AMBER} /> : null}
          {/* our name: checked, free */}
          <Tick x={pX + plateWidth(pS) / 2 + 40} y={pY} s={24} draw={s.get(S.ok1)} />
          {/* another paste's name: taken, minted again */}
          {s.get(S.drop2) > 0.01
            ? (() => {
                const d3 = smooth(s.get(S.drop3));
                const re = s.get(S.remint);
                const bounce = s.get(S.drop2);
                const y = d3 > 0 ? lerp(230, 340, d3) : lerp(230, 340, smooth(bounce)) - bump(clamp01((s.get(S.clash) - 0.2) * 1.2)) * 110 * clamp01(1 - re);
                const name = re < 0.5 ? 'x7Rq2Lp' : 'Zk82hFw';
                return (
                  <g>
                    <LinkPlate uid={UID} x={640} y={y} slot={30} chars={name} drops={re > 0.01 && re < 0.999 ? Array.from({ length: 7 }, (_, i) => clamp01(re * 2.2 - i * 0.15 - (re < 0.5 ? 0 : 0.6))) : undefined} glow={0.2} slotTint={() => (s.get(S.clash) > 0.5 && re < 0.5 ? '#4a1620' : undefined)} />
                    <Label x={640} y={y - 42} text="an example" size={24} color={SOFT} weight={500} />
                  </g>
                );
              })()
            : null}
          <Label x={880} y={300} text="clash" size={36} color={RED} weight={800} opacity={s.get(S.clash) * (1 - s.get(S.remint))} />
          <Label x={890} y={300} text="mint another" size={30} color={SOFT} weight={700} anchor="middle" opacity={s.get(S.remint) * (1 - s.get(S.ok2))} />
          <Tick x={800} y={340} s={24} draw={s.get(S.ok2)} />
        </g>
      ) : null}
      <Label x={240} y={420} text="uniform" size={40} weight={700} opacity={s.get(S.uni)} />
      <Label x={240} y={470} text="≠ unique" size={40} weight={700} color={RED} opacity={s.get(S.uni)} />

      {/* ── line 10: the link exists ── */}
      <Label x={520} y={440} text="hash → base 62 → first 7" size={34} weight={600} color={SOFT} opacity={s.get(S.recipe)} />
      <Label x={520} y={230} text="an example" size={26} color={GREEN_LIT} weight={500} opacity={s.get(S.recipe)} />
      {hollow > 0.01 ? (
        <g>
          <rect x={1000} y={210} width={170} height={220} rx={12} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="12 10" strokeDashoffset={-clock * 8} opacity={clamp01(hollow * 1.5)} />
          <Label x={1085} y={320} text="?" size={60} color={SOFT} weight={700} opacity={clamp01(hollow * 2 - 1)} />
        </g>
      ) : null}
    </Camera>
  );
}

export const vizScene = () => scene;
