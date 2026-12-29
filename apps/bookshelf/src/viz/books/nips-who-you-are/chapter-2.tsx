// Who You Are, chapter 2: the key melts into its 256 bits, is re-cut five at a time into 52 numbers, each number drops
// through the 32-letter alphabet, and the real npub appears, checksum and all; then nprofile's typed boxes, the
// hex-only doors, and the key wearing two coats.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Arrow,
  BAD,
  BITS,
  CHARSET,
  Card,
  CastDefs,
  Coats,
  Cross,
  DIM,
  Drift,
  Example,
  GOLD,
  INK,
  KEY,
  KEY_HI,
  KEY_RIM,
  KeyBar,
  MONO,
  NPUB,
  PAIRS,
  PAPER_DIM,
  PAPER_INK,
  PK_BYTES,
  Person,
  Strike,
  T,
  TEAL,
  Tick,
  UI,
  WORDS5,
  bech32Encode,
  bump,
  clamp,
  keyBox,
  lerp,
  mix,
  mw,
  pairPos,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const v = voice;
const ID = 'nips-who-you-are-2';
const VIOLET = '#c4b5fd';

// ───────────── nprofile, computed (and checked against NIP-19's own example) ─────────────
const enc = new TextEncoder();
function nprofile(relays: string[]) {
  const bytes = [0, 32, ...PK_BYTES];
  for (const r of relays) {
    const b = [...enc.encode(r)];
    bytes.push(1, b.length, ...b);
  }
  return bech32Encode('nprofile', bytes);
}
if (nprofile(['wss://r.x.com', 'wss://djbas.sadkb.com']) !== 'nprofile1qqsrhuxx8l9ex335q7he0f09aej04zpazpl0ne2cgukyawd24mayt8gpp4mhxue69uhhytnc9e3k7mgpz4mhxue69uhkg6nzv9ejuumpv34kytnrdaksjlyr9p') {
  throw new Error('nprofile self-test failed');
}
const RELAY = 'wss://relay.example.com';
const RELAY_LEN = enc.encode(RELAY).length; // 23
const NPROFILE = nprofile([RELAY]);
const NPROFILE_SHOW = `${NPROFILE.slice(0, 24)}…${NPROFILE.slice(-6)}`;

// ───────────── layout ─────────────
const BAR = { x: 640, y: 440 };
// the 32 × 8 grid, one column per byte
const GX = (c: number) => 163 + c * 30;
const GY = (r: number) => 215 + r * 30;
const CELL = 24;
// the 52 five-bit groups, two bands of 26
const FX = (g: number) => 74 + (g % 26) * 44;
const FY = (g: number, p: number) => (g < 26 ? 150 : 330) + p * 27;
const NUM_Y = (g: number) => (g < 26 ? 300 : 480);
// tiles once the bits have become numbers
const TILE_Y = (g: number) => (g < 26 ? 150 : 216);
const TILE = { w: 38, h: 52 };
// the alphabet ribbon
const SLOT_X = (n: number) => 98 + n * 34;
const SLOT_Y = 330;
// the npub in two rows, then in one line
const ROW_PITCH = 28;
const ROWX = (j: number) => 332 + j * ROW_PITCH;
const ROW1_Y = 290;
const ROW2_Y = 370;
const LINE_PITCH = 18;
const LINE_X0 = 640 - (63 * LINE_PITCH) / 2;
const LINE_Y = 316;
// first six
const FIRST = [0, 1, 2, 3, 4, 5];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const life = ch('life');
  const keyIn = ch('keyIn');
  const count = ch('count');
  const chip = ch('chip');
  const phone = ch('phone');
  const nip = ch('nip');
  const l0Out = ch('l0Out');
  const melt = ch('melt');
  const tally = ch('tally');
  const cuts = ch('cuts');
  const sameBits = ch('sameBits');
  const bechLbl = ch('bechLbl');
  const titleUp = ch('titleUp');
  const reflow = ch('reflow');
  const nums = ch('nums');
  const tiles = ch('tiles');
  const line = ch('line');
  const slots32 = ch('slots32');
  const alpha = ch('alpha');
  const drop = ch('drop');
  const noLook = ch('noLook');
  const aloud = ch('aloud');
  const rest = ch('rest');
  const l3Out = ch('l3Out');
  const rows = ch('rows');
  const prefix = ch('prefix');
  const prefixGlow = ch('prefixGlow');
  const sum = ch('sum');
  const settle = ch('settle');
  const computed = ch('computed');
  const where = ch('where');
  const fold = ch('fold');
  const box0 = ch('box0');
  const box1 = ch('box1');
  const tlv = ch('tlv');
  const again = ch('again');
  const l5Out = ch('l5Out');
  const doors = ch('doors');
  const people = ch('people');
  const door1 = ch('door1');
  const door2 = ch('door2');
  const hexIn = ch('hexIn');
  const hexTile = ch('hexTile');
  const bounce1 = ch('bounce1');
  const bounce2 = ch('bounce2');
  const l6Out = ch('l6Out');
  const coat1 = ch('coat1');
  const coat2 = ch('coat2');
  const glow1 = ch('glow1');
  const glow2 = ch('glow2');
  const third = ch('third');
  const thirdLbl = ch('thirdLbl');

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — 64 hex characters; machines love it; nobody reads it aloud; NIP-19.
  tl.tween(keyIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(count, 64, { at: v.on(0, 'sixty') - 0.05, dur: 2.2, ease: ease.linear });
  tl.tween(chip, 1, { at: v.on(0, 'machines') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(phone, 1, { at: v.on(0, 'nobody') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(nip, 1, { at: v.on(0, 'nip') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l0Out, 1, { at: v.at(1) - 0.05, dur: 0.6, ease: ease.move });

  // 1 — the hex melts into 256 bits, counted; cut every eight.
  tl.tween(melt, 1, { at: v.on(1, 'forget'), dur: 2.0, ease: ease.move });
  tl.tween(tally, 32, { at: v.on(1, 'two hundred') - 0.05, dur: 1.9, ease: ease.linear });
  tl.tween(cuts, 1, { at: v.on(1, 'cutting') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(sameBits, 1, { at: v.on(1, 'cutting'), dur: 0.5, ease: ease.enter });
  tl.tween(sameBits, 0, { at: v.on(2, 'five at a time'), dur: 0.4, ease: ease.move });

  // 2 — re-cut five at a time: 52 numbers, 0 to 31; a 32-slot alphabet.
  tl.tween(titleUp, 1, { at: v.at(2) - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(bechLbl, 0, { at: v.at(3) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(bechLbl, 1, { at: v.on(2, 'bech') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(reflow, 1, { at: v.on(2, 'five at a time') - 0.05, dur: 1.8, ease: ease.move });
  tl.tween(nums, 1, { at: v.on(2, 'fifty two') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(tiles, 1, { at: v.on(2, 'each') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(line, 1, { at: v.on(2, 'zero') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(slots32, 1, { at: v.on(2, 'thirty-two letter') - 0.1, dur: 0.5, ease: ease.enter });

  // 3 — the alphabet fills the slots; six numbers drop to their letters; then all of them.
  tl.tween(alpha, 1, { at: v.on(3, 'map'), dur: 0.9, ease: ease.linear });
  tl.tween(drop, 6, { at: v.on(3, 'five-bit'), dur: 2.6, ease: ease.linear });
  tl.tween(noLook, 1, { at: v.on(3, 'avoid') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(aloud, 1, { at: v.on(3, 'read aloud') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(rest, 1, { at: v.on(3, 'watch'), dur: 1.9, ease: ease.linear });
  tl.tween(l3Out, 1, { at: v.end(3) + 0.15, dur: 0.6, ease: ease.move });

  // 4 — two rows of letters; npub1 in front; six checksum letters; one computed line.
  tl.tween(rows, 1, { at: v.at(4) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(prefix, 1, { at: v.on(4, 'prefix'), dur: 0.8, ease: ease.move });
  tl.tween(prefixGlow, 1, { at: v.on(4, 'human knows') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(prefixGlow, 0, { at: v.on(4, 'six'), dur: 0.6, ease: ease.move });
  tl.tween(sum, 1, { at: v.on(4, 'six checksum') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(settle, 1, { at: v.on(4, 'real encoding') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(computed, 1, { at: v.on(4, 'computed') - 0.1, dur: 0.6, ease: ease.enter });

  // 5 — nprofile: typed boxes, type 0 the key, type 1 a relay; back to letters.
  tl.tween(where, 1, { at: v.on(5, 'where to find') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(fold, 1, { at: v.on(5, 'n profile') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(tlv, 1, { at: v.on(5, 'typed boxes') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(box0, 1, { at: v.on(5, 'type zero') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(box1, 1, { at: v.on(5, 'type one') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(again, 1, { at: v.on(5, 'same alphabet') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(l5Out, 1, { at: v.end(5) + 0.4, dur: 0.6, ease: ease.move });

  // 6 — hex only inside events and domain lookups; the npub bounces.
  tl.tween(doors, 1, { at: v.at(6), dur: 0.7, ease: ease.enter });
  tl.tween(people, 1, { at: v.on(6, 'for people') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(door1, 1, { at: v.on(6, 'inside events') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(door2, 1, { at: v.on(6, 'domain lookups') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hexTile, 1, { at: v.on(6, 'keys must') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hexIn, 1, { at: v.on(6, 'keys must') + 0.4, dur: 1.5, ease: ease.move });
  tl.tween(bounce1, 1, { at: v.on(6, 'n pub trying') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(bounce2, 1, { at: v.on(6, 'bounced') - 0.3, dur: 1.6, ease: ease.linear });
  tl.tween(l6Out, 1, { at: v.at(7) - 0.1, dur: 0.9, ease: ease.move });

  // 7 — one key, two coats, and an empty third.
  tl.tween(coat1, 1, { at: v.on(7, 'two coats') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(coat2, 1, { at: v.on(7, 'two coats') + 0.4, dur: 0.9, ease: ease.move });
  tl.tween(glow1, 1, { at: v.on(7, 'profile') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(glow2, 1, { at: v.on(7, 'alphabet') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(third, 1, { at: v.on(7, 'third coat') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(thirdLbl, 1, { at: v.on(7, 'name at a domain') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, keyIn, count, chip, phone, nip, l0Out, melt, tally, cuts, sameBits, bechLbl, titleUp, reflow, nums, tiles, line,
    slots32, alpha, drop, noLook, aloud, rest, l3Out, rows, prefix, prefixGlow, sum, settle, computed, where, fold, box0,
    box1, tlv, again, l5Out, doors, people, door1, door2, hexIn, hexTile, bounce1, bounce2, l6Out, coat1, coat2, glow1, glow2,
    third, thirdLbl,
  };
}
const scene = buildScene();

/** a small teal pill for the npub */
function NpubTile({ x, y, o = 1, s = 1 }: { x: number; y: number; o?: number; s?: number }) {
  if (o <= 0.005) return null;
  const w = 300 * s;
  const h = 64 * s;
  return (
    <g opacity={clamp(o)}>
      <rect x={x - w / 2} y={y - h / 2 + 6 * s} width={w} height={h} rx={h / 2} fill="#0b3a35" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#14625a" stroke={TEAL} strokeWidth={2.5} />
      <text x={x} y={y + 10 * s} fontSize={28 * s} fontFamily={MONO} fontWeight={700} fill="#e6fffb" textAnchor="middle">
        npub180cvv0…
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K,>(c: ChannelRef<K>) => s.get(c);
  const t = g(scene.life);
  const sheen = ((t % 7) / 7) * 1.8 - 0.4;
  const melt = g(scene.melt);
  const reflow = g(scene.reflow);
  const tiles = g(scene.tiles);
  const l3Out = g(scene.l3Out);
  const rows = g(scene.rows);
  const settle = g(scene.settle);
  const fold = g(scene.fold);
  const again = g(scene.again);
  const l5Out = g(scene.l5Out);
  const doors = g(scene.doors);
  const l6Out = g(scene.l6Out);
  const l0Out = g(scene.l0Out);
  const count = g(scene.count);
  const drop = g(scene.drop);
  const rest = g(scene.rest);
  const alpha = g(scene.alpha);

  // ── line 0: the bar ──
  const barO = g(scene.keyIn) * (1 - melt);
  const charsLit = count / 2;

  // ── the grid (lines 1 and 2) ──
  const gridO = clamp(melt * 3) * (1 - clamp(tiles * 1.2));
  const cells: ReactElement[] = [];
  if (gridO > 0.005) {
    for (let k = 0; k < 256; k++) {
      const c = k >> 3;
      const r = k & 7;
      const u = stag(melt, c, 32, 0.25);
      const [px, py] = pairPos(c);
      const sx = BAR.x + px;
      const sy = BAR.y + py - 12;
      let x = lerp(sx, GX(c) + CELL / 2, u);
      let y = lerp(sy, GY(r) + CELL / 2, u);
      let size = lerp(4, CELL, u);
      const gIdx = Math.floor(k / 5);
      const p = k % 5;
      const ru = stag(reflow, gIdx, 52, 0.3);
      x = lerp(x, FX(gIdx) + CELL / 2, ru);
      y = lerp(y, FY(gIdx, p) + CELL / 2, ru);
      // tiles: each group's cells gather into its tile
      const tu = tiles;
      x = lerp(x, FX(gIdx) + CELL / 2, tu);
      y = lerp(y, TILE_Y(gIdx) + TILE.h / 2, tu);
      size = lerp(size, 6, tu);
      const counted = g(scene.tally) > c;
      const one = BITS[k] === 1;
      const fill = one ? mix(KEY, KEY_HI, counted && g(scene.tally) < 32 ? 1 : 0.4) : '#1e1424';
      cells.push(
        <rect key={k} x={x - size / 2} y={y - size / 2} width={size} height={size} rx={4} fill={fill} stroke={one ? KEY_RIM : '#6b3d5e'} strokeWidth={one ? 1 : 1.5} strokeOpacity={one ? 0.5 : 0.9} opacity={u} />,
      );
    }
  }
  const tally = g(scene.tally);
  const headerU = (c: number) => stag(melt, c, 32, 0.25);
  const digitsO = clamp(melt * 2 - 1) * (1 - clamp(reflow * 4));
  const frame = {
    x: lerp(BAR.x - 480, 150, melt),
    y: lerp(BAR.y - 75, 180, melt),
    w: lerp(960, 980, melt),
    h: lerp(150, 282, melt),
  };
  const frameO = (melt > 0 ? 1 : 0) * (1 - clamp(reflow * 2));

  // ── the 52 numbers / tiles / letters ──
  const numsO = g(scene.nums) * (1 - clamp(rows * 2));
  const letterOf = (i: number) => {
    if (i < 6) return clamp(drop - i - 0.55) * 2;
    return clamp(stag(rest, i - 6, 46, 0.3) * 1.4);
  };

  // ── the alphabet ribbon ──
  const ribbonO = g(scene.line) * (1 - l3Out);
  const dropping = (i: number) => clamp(drop - i);

  // ── line 4: rows and line of letters ──
  const charPos = (idx: number): [number, number, number] => {
    // idx: 0..4 'npub1', 5..56 data, 57..62 checksum
    const lineXY: [number, number] = [LINE_X0 + idx * LINE_PITCH + LINE_PITCH / 2, LINE_Y];
    let rx: number;
    let ry: number;
    if (idx < 5) {
      rx = ROWX(idx - 5) + ROW_PITCH / 2;
      ry = ROW1_Y;
    } else if (idx < 57) {
      const j = idx - 5;
      rx = ROWX(j % 26) + ROW_PITCH / 2;
      ry = j < 26 ? ROW1_Y : ROW2_Y;
    } else {
      rx = ROWX(26 + idx - 57) + ROW_PITCH / 2;
      ry = ROW2_Y;
    }
    return [lerp(rx, lineXY[0], settle), lerp(ry, lineXY[1], settle), lerp(44, 30, settle)];
  };
  const npubO = clamp(rows * 3) * (1 - fold);

  // ── line 5 ──
  const boxO = clamp(fold * 2) * (1 - clamp(again * 2.5)) * (1 - l5Out);
  const b0 = g(scene.box0);
  const b1 = g(scene.box1);

  // ── line 6 ──
  const dO = doors * (1 - l6Out);
  const hexIn = g(scene.hexIn);
  const bounce = (u: number) => (u < 0.55 ? u / 0.55 : 1 - ((u - 0.55) / 0.45) * 1);
  const slot1: [number, number] = [950, 224];
  const slot2: [number, number] = [950, 464];
  const npubHome: [number, number] = [300, 230];
  const hexHome: [number, number] = [300, 430];
  const b1u = g(scene.bounce1);
  const b2u = g(scene.bounce2);
  const reach1 = bounce(b1u);
  const reach2 = bounce(b2u);
  const stopX = 600;
  const np1: [number, number] = [lerp(npubHome[0], stopX, reach1), lerp(npubHome[1], slot1[1], clamp(reach1 * 2.5))];
  const np2: [number, number] = [lerp(npubHome[0], stopX, clamp(reach2 * 1.6)), lerp(npubHome[1], slot2[1], clamp((reach2 - 0.45) * 2.5))];
  const npubAt: [number, number] = b2u > 0 ? np2 : np1;

  // ── line 7: the key comes back from the hex tile ──
  const keyEnd = { x: 640, y: 330, s: 0.82 };
  const box = keyBox(keyEnd.s);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Drift t={t} />

      {/* ═════ line 0 ═════ */}
      <KeyBar id={ID} x={BAR.x} y={BAR.y} o={barO} lit={count < 64 ? charsLit : undefined} sheen={sheen} hexOff={melt > 0} />
      {count > 0 && (
        <g opacity={(1 - l0Out) * clamp(count)}>
          <T x={600} y={325} size={104} weight={800} color={INK} anchor="end">
            {Math.min(64, Math.ceil(count))}
          </T>
          <T x={620} y={325} size={40} weight={700} color={DIM}>
            hex characters
          </T>
        </g>
      )}
      {g(scene.chip) > 0.01 && (
        <g opacity={g(scene.chip) * (1 - l0Out)} transform={`translate(200,${230 + (1 - g(scene.chip)) * 20})`}>
          {[-24, -8, 8, 24].map((d) => (
            <g key={d}>
              <line x1={d} y1={-58} x2={d} y2={-44} stroke={DIM} strokeWidth={4} />
              <line x1={d} y1={44} x2={d} y2={58} stroke={DIM} strokeWidth={4} />
              <line x1={-58} y1={d} x2={-44} y2={d} stroke={DIM} strokeWidth={4} />
              <line x1={44} y1={d} x2={58} y2={d} stroke={DIM} strokeWidth={4} />
            </g>
          ))}
          <rect x={-44} y={-44} width={88} height={88} rx={12} fill="#1d2433" stroke={DIM} strokeWidth={3} />
          <Tick x={0} y={0} s={0.9} />
          <T x={0} y={100} size={28} weight={700} color={INK} anchor="middle">
            machines
          </T>
        </g>
      )}
      {g(scene.phone) > 0.01 && (
        <g opacity={g(scene.phone) * (1 - l0Out)}>
          <rect x={1060} y={150} width={90} height={160} rx={16} fill="#1d2433" stroke={DIM} strokeWidth={3} />
          <circle cx={1105} cy={215} r={22} fill="none" stroke={BAD} strokeWidth={3} />
          <circle cx={1097} cy={209} r={2.5} fill={BAD} />
          <circle cx={1113} cy={209} r={2.5} fill={BAD} />
          <path d="M1095,226 Q1105,218 1115,226" fill="none" stroke={BAD} strokeWidth={3} strokeLinecap="round" />
          <T x={1105} y={346} size={28} weight={700} color={INK} anchor="middle">
            people
          </T>
          <path d="M730,180 L1030,180 Q1042,180 1042,192 L1042,232 Q1042,244 1030,244 L800,244 L770,268 L776,244 L730,244 Q718,244 718,232 L718,192 Q718,180 730,180 Z" fill="#1d2433" stroke={DIM} strokeWidth={2.5} />
          <text x={880} y={222} fontSize={28} fontFamily={MONO} fontWeight={600} fill={INK} textAnchor="middle" opacity={clamp((t - v.on(0, 'nobody')) * 2)}>
            {'3 b f 0 c 6 3 f…'.slice(0, Math.max(1, Math.floor(clamp((t - v.on(0, 'nobody')) / 1.6) * 16)))}
          </text>
        </g>
      )}
      <g opacity={g(scene.nip) * (1 - l0Out)}>
        <rect x={340} y={72} width={144} height={52} rx={26} fill="#0f3a36" stroke={TEAL} strokeWidth={2.5} />
        <T x={412} y={108} size={30} weight={800} color={TEAL} anchor="middle">
          NIP-19
        </T>
        <T x={502} y={109} size={34} weight={700} color={INK}>
          dress the bytes for humans
        </T>
      </g>

      {/* ═════ lines 1–2: the bits ═════ */}
      {frameO > 0.005 && (
        <g opacity={frameO}>
          <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} rx={lerp(40, 22, melt)} fill={`url(#${ID}-key)`} opacity={1 - melt} />
          <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} rx={lerp(40, 22, melt)} fill="#1a0d18" opacity={melt * 0.9} stroke={KEY} strokeWidth={2.5} />
        </g>
      )}
      {/* the hex pairs, dropping from the bar to the tops of their columns */}
      {melt > 0.001 && reflow < 0.999 && (
        <text fontFamily={MONO} fontWeight={700} fontSize={20} textAnchor="middle" opacity={1 - clamp(reflow * 3)}>
          {PAIRS.map((p, c) => {
            const u = headerU(c);
            const [px, py] = pairPos(c);
            return (
              <tspan key={c} x={lerp(BAR.x + px, GX(c) + CELL / 2, u)} y={lerp(BAR.y + py, 203, u)} fontSize={lerp(34, 20, u)} fill={tally > c && tally < 32 ? GOLD : KEY_RIM}>
                {p}
              </tspan>
            );
          })}
        </text>
      )}
      {cells}
      {digitsO > 0.01 &&
        Array.from({ length: 8 }, (_, r) => (
          <text key={r} y={GY(r) + 19} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" opacity={digitsO}>
            {Array.from({ length: 32 }, (_, c) => (
              <tspan key={c} x={GX(c) + CELL / 2} fill={BITS[c * 8 + r] ? '#ffffff' : '#a98aa0'}>
                {BITS[c * 8 + r]}
              </tspan>
            ))}
          </text>
        ))}
      {/* eight-bit cuts */}
      {g(scene.cuts) > 0.01 &&
        Array.from({ length: 31 }, (_, i) => (
          <line key={i} x1={GX(i + 1) - 3} x2={GX(i + 1) - 3} y1={186} y2={186 + 272 * g(scene.cuts)} stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" opacity={0.75 * (1 - clamp(reflow * 3))} />
        ))}
      {/* titles of lines 1–2 */}
      {(() => {
        const o1 = clamp(tally) * (1 - clamp(g(scene.nums) * 2)) * (1 - l3Out);
        const o2 = clamp(g(scene.nums) * 2 - 1) * (1 - clamp(rows * 2));
        const bits = Math.min(256, Math.ceil(tally) * 8);
        return (
          <>
            {o1 > 0.01 && (
              <text x={640} y={lerp(140, 72, g(scene.titleUp))} fontSize={lerp(40, 32, g(scene.titleUp))} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle" opacity={o1}>
                {'32 bytes × 8 bits = '}
                <tspan fill={GOLD}>{`${bits} bits`}</tspan>
              </text>
            )}
            {o2 > 0.01 && (
              <text x={640} y={72} fontSize={30} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle" opacity={o2}>
                {'256 ÷ 5 = 51 groups, 1 bit left, padded to '}
                <tspan fill={GOLD}>52</tspan>
              </text>
            )}
          </>
        );
      })()}
      <T x={640} y={515} size={32} weight={700} color={INK} anchor="middle" o={g(scene.sameBits)}>
        same bits, cut differently
      </T>
      <T x={640} y={118} size={30} weight={700} color={TEAL} anchor="middle" o={g(scene.bechLbl) * (1 - clamp(rows * 2))}>
        bech32 = 5 bits per letter
      </T>
      {/* padding: four zero bits after the last real one */}
      {reflow > 0.9 && g(scene.nums) > 0.01 && tiles < 0.5 &&
        [1, 2, 3, 4].map((p) => (
          <rect key={p} x={FX(51)} y={FY(51, p)} width={CELL} height={CELL} rx={4} fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="4 3" opacity={g(scene.nums) * (1 - tiles * 2)} />
        ))}
      {/* tiles (line 2 on) */}
      {tiles > 0.01 && rows < 0.999 &&
        WORDS5.map((n, gI) => {
          const isLetter = letterOf(gI);
          const flight = gI < 6 ? dropping(gI) : 0;
          const tx = lerp(FX(gI) + CELL / 2, ROWX(gI % 26) + ROW_PITCH / 2, rows);
          const ty = lerp(TILE_Y(gI) + TILE.h / 2, gI < 26 ? ROW1_Y - 14 : ROW2_Y - 14, rows);
          return (
            <g key={gI} opacity={tiles * (1 - rows)}>
              <rect x={tx - TILE.w / 2} y={ty - TILE.h / 2} width={TILE.w} height={TILE.h} rx={8} fill={mix('#2a1a2a', '#103b37', isLetter)} stroke={mix(KEY, TEAL, isLetter)} strokeWidth={2} />
              {gI < 6 && flight > 0 && flight < 1 && (
                <rect x={lerp(tx, SLOT_X(n) + 15, bump(flight) > 0 ? Math.min(1, flight * 2) : 0) - 15} y={lerp(ty, SLOT_Y + 22, Math.min(1, flight * 2)) - 20} width={30} height={40} rx={7} fill={GOLD} opacity={0.85 * bump(flight)} />
              )}
            </g>
          );
        })}
      {/* numbers under the five-bit columns, then inside the tiles; each becomes its letter */}
      {numsO > 0.01 &&
        [0, 1].map((band) => (
          <text key={band} fontSize={lerp(22, 26, tiles)} fontFamily={MONO} fontWeight={700} textAnchor="middle" opacity={numsO}>
            {WORDS5.slice(band * 26, band * 26 + 26).map((n, j) => {
              const gI = band * 26 + j;
              const lt = letterOf(gI);
              const isL = lt > 0.5;
              const y = lerp(NUM_Y(gI), TILE_Y(gI) + TILE.h / 2 + 9, tiles) + (isL ? 1 : 0);
              return (
                <tspan key={gI} x={FX(gI) + CELL / 2} y={y} fontSize={isL ? 30 : undefined} fontWeight={isL ? 800 : undefined} fill={isL ? '#e6fffb' : gI < 6 ? GOLD : INK} fillOpacity={Math.abs(lt - 0.5) * 2}>
                  {isL ? CHARSET[n] : n}
                </tspan>
              );
            })}
          </text>
        ))}
      {/* the 0..31 line, which becomes the alphabet ribbon */}
      {ribbonO > 0.01 && (
        <g opacity={ribbonO}>
          {Array.from({ length: 32 }, (_, n) => {
            const u = clamp(g(scene.line) * 33 - n);
            const hot = FIRST.some((i) => WORDS5[i] === n && dropping(i) > 0.45 && dropping(i) < 1.5 && drop < i + 1.6);
            return (
              <rect key={n} x={SLOT_X(n)} y={SLOT_Y} width={30} height={44} rx={7} fill={hot ? '#3a2f10' : '#161c2a'} stroke={hot ? GOLD : '#5b6478'} strokeWidth={hot ? 3 : 1.5} opacity={u} />
            );
          })}
          <text y={SLOT_Y + 70} fontSize={20} fontFamily={MONO} fontWeight={600} fill={DIM} textAnchor="middle">
            {Array.from({ length: 32 }, (_, n) => (
              <tspan key={n} x={SLOT_X(n) + 15} fillOpacity={clamp(g(scene.line) * 33 - n) * (n % 2 === 0 || n === 31 ? 1 : 0)}>
                {n}
              </tspan>
            ))}
          </text>
          <text y={SLOT_Y + 32} fontSize={28} fontFamily={MONO} fontWeight={800} fill="#e6fffb" textAnchor="middle">
            {Array.from({ length: 32 }, (_, n) => (
              <tspan key={n} x={SLOT_X(n) + 15} fillOpacity={clamp(alpha * 33 - n)}>
                {CHARSET[n]}
              </tspan>
            ))}
          </text>
          <T x={SLOT_X(0)} y={SLOT_Y + 120} size={28} weight={700} color={INK} o={clamp(g(scene.line) * 2)}>
            each number 0 to 31
          </T>
          <T x={SLOT_X(31) + 30} y={SLOT_Y + 120} size={28} weight={700} color={TEAL} anchor="end" o={g(scene.slots32)}>
            32 slots
          </T>
        </g>
      )}
      {/* line 3: no lookalikes; the first six letters, read aloud */}
      {g(scene.noLook) * (1 - l3Out) > 0.01 && (
        <g opacity={g(scene.noLook) * (1 - l3Out)}>
          <rect x={432} y={420} width={416} height={56} rx={14} fill="#0c1120" opacity={0.92} />
          <T x={452} y={458} size={28} weight={700} color={INK}>
            no
          </T>
          {['1', 'b', 'i', 'o'].map((c, i) => (
            <g key={c}>
              <text x={520 + i * 52} y={460} fontSize={34} fontFamily={MONO} fontWeight={800} fill={BAD}>
                {c}
              </text>
              <Strike x1={514 + i * 52} x2={546 + i * 52} y={448} color={BAD} w={3.5} p={g(scene.noLook)} />
            </g>
          ))}
          <T x={736} y={458} size={24} weight={600} color={DIM}>
            lookalikes
          </T>
        </g>
      )}
      {g(scene.aloud) * (1 - l3Out) > 0.01 && (
        <g opacity={g(scene.aloud) * (1 - l3Out)}>
          <text x={630} y={120} fontSize={34} fontFamily={MONO} fontWeight={800} fill={TEAL} textAnchor="end">
            {'80cvv0'}
          </text>
          <T x={650} y={119} size={28} weight={600} color={INK}>
            you can read it aloud
          </T>
        </g>
      )}

      {/* ═════ line 4: the npub ═════ */}
      {npubO > 0.01 && (
        <text fontFamily={MONO} fontWeight={800} fontSize={30} textAnchor="middle" opacity={npubO}>
          {Array.from(NPUB).map((c, idx) => {
            const [x, y, fs] = charPos(idx);
            const isPrefix = idx < 5;
            const isSum = idx >= 57;
            const o = isPrefix ? g(scene.prefix) : isSum ? g(scene.sum) : 1;
            const dx = isPrefix ? (1 - g(scene.prefix)) * -120 : 0;
            return (
              <tspan key={idx} x={x + dx} y={y} fontSize={fs} fill={isPrefix ? TEAL : isSum ? VIOLET : INK} fillOpacity={o}>
                {c}
              </tspan>
            );
          })}
        </text>
      )}
      {npubO > 0.01 && (
        <g opacity={npubO}>
          {g(scene.prefixGlow) > 0.01 && <rect x={ROWX(-5) - 8} y={ROW1_Y - 44} width={5 * ROW_PITCH + 16} height={58} rx={12} fill={TEAL} opacity={0.22 * g(scene.prefixGlow) * (1 - settle)} />}
          <T x={ROWX(-5)} y={ROW1_Y - 70} size={30} weight={800} color={TEAL} o={g(scene.prefix) * (1 - settle)}>
            npub1 = a public key
          </T>
          <T x={ROWX(32)} y={ROW2_Y + 62} size={28} weight={800} color={VIOLET} anchor="end" o={g(scene.sum) * (1 - settle)}>
            checksum = typo check
          </T>
          <T x={640} y={ROW2_Y + 130} size={30} weight={700} color={INK} anchor="middle" o={g(scene.sum) * (1 - settle)}>
            52 letters + 6 checksum letters
          </T>
          <T x={640} y={LINE_Y + 78} size={30} weight={700} color={INK} anchor="middle" o={g(scene.computed)}>
            computed from the key
          </T>
          {g(scene.computed) > 0.01 && <Arrow a={[640, 214]} b={[640, LINE_Y - 40]} p={g(scene.computed)} color={KEY_RIM} w={3} head={12} />}
        </g>
      )}
      {/* ═════ line 5: nprofile ═════ */}
      {boxO > 0.01 && (
        <g opacity={boxO}>
          <T x={640} y={130} size={60} weight={800} color={TEAL} anchor="middle">
            nprofile
          </T>
          <T x={640} y={196} size={30} weight={700} color={INK} anchor="middle" o={g(scene.tlv)}>
            TLV = type, length, value
          </T>
          {[0, 1].map((k) => {
            const x0 = k === 0 ? 70 : 660;
            const w = 550;
            const u = clamp(fold * 2 - (k === 0 ? 0.2 : 0.5));
            const filled = k === 0 ? b0 : b1;
            return (
              <g key={k} opacity={u}>
                <rect x={x0} y={250} width={w} height={150} rx={18} fill="#10262a" stroke={mix(TEAL, '#ffffff', bump(filled) * 0.6)} strokeWidth={2.5 + bump(filled) * 2} />
                <T x={x0 + 18} y={286} size={24} weight={800} color={TEAL} o={clamp(filled * 2)}>
                  {`type ${k}`}
                </T>
                <rect x={x0 + 16} y={302} width={52} height={60} rx={10} fill="#173b3c" stroke={TEAL} strokeWidth={1.5} />
                <rect x={x0 + 76} y={302} width={56} height={60} rx={10} fill="#173b3c" stroke={TEAL} strokeWidth={1.5} />
                <T x={x0 + 42} y={343} size={28} weight={800} color={INK} anchor="middle" o={clamp(filled * 2)}>
                  {k}
                </T>
                <T x={x0 + 104} y={342} size={24} weight={800} color={INK} anchor="middle" o={clamp(filled * 2)}>
                  {k === 0 ? 32 : RELAY_LEN}
                </T>
                <T x={x0 + w / 2} y={440} size={28} weight={700} color={k === 0 ? KEY_RIM : INK} anchor="middle" o={clamp(filled * 2 - 1)}>
                  {k === 0 ? 'type 0: the key (32 bytes)' : 'type 1: a relay hint'}
                </T>
                {k === 1 && (
                  <Example x={x0 + w / 2} y={474} anchor="middle" o={clamp(filled * 2 - 1)}>
                    an example relay
                  </Example>
                )}
              </g>
            );
          })}
        </g>
      )}
      {/* the key pill above the computed line; it carries on into nprofile's first box */}
      {(() => {
        const o = g(scene.computed) * (1 - l5Out);
        if (o <= 0.01) return null;
        const x = lerp(640, 70 + 345, fold);
        const y = lerp(172, 335, fold);
        return <KeyBar id={ID} x={x} y={y} s={lerp(0.7, 0.56, fold)} short={1} o={o * (1 - clamp(again * 2.5))} />;
      })()}
      {/* the relay where the owner can be found: it rides into the second box */}
      {g(scene.where) * (1 - again) * (1 - l5Out) > 0.01 && (
        <g opacity={g(scene.where) * (1 - clamp(again * 2.5)) * (1 - l5Out)}>
          <g transform={`translate(${lerp(1030, 660 + 345, fold)},${lerp(172, 335, fold)})`} opacity={1 - clamp(b1 * 2)}>
            <rect x={-90} y={-34} width={180} height={68} rx={14} fill="#2a2f39" stroke="#8a8f98" strokeWidth={2.5} />
            <T x={-70} y={10} size={28} weight={700} color="#d6d9df">
              relay?
            </T>
          </g>
          <text x={660 + 345} y={345} fontSize={24} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle" opacity={clamp(b1 * 2 - 1)}>
            {RELAY}
          </text>
        </g>
      )}

      {again > 0.01 && (
        <g opacity={1 - l5Out}>
          <T x={640} y={230} size={48} weight={800} color={TEAL} anchor="middle" o={clamp(again * 2 - 0.8)}>
            nprofile
          </T>
          <text x={640} y={330} fontSize={32} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle" opacity={clamp(again * 2 - 0.6)}>
            {NPROFILE_SHOW}
          </text>
          <T x={640} y={400} size={28} weight={600} color={DIM} anchor="middle" o={clamp(again * 2 - 1)}>
            same alphabet, more inside
          </T>
        </g>
      )}

      {/* ═════ line 6: the doors ═════ */}
      {dO > 0.01 && (
        <g opacity={dO}>
          {[0, 1].map((k) => {
            const u = k === 0 ? g(scene.door1) : g(scene.door2);
            if (u <= 0.01) return null;
            const y0 = k === 0 ? 100 : 340;
            const hexOnly = clamp(hexIn * 1.4 - k * 0.4 - 0.6) * 2.5;
            return (
              <g key={k} transform={`translate(${(1 - u) * 260},0)`} opacity={clamp(u * 1.5)}>
                <Card id={ID} x={740} y={y0} w={480} h={200}>
                  <text x={764} y={y0 + 46} fontSize={27} fontFamily={UI} fontWeight={800} fill={PAPER_INK}>
                    {k === 0 ? 'inside events' : 'inside domain lookups'}
                    <tspan fill={KEY} fillOpacity={clamp(hexOnly)}>
                      {': hex only'}
                    </tspan>
                  </text>
                  <T x={780} y={y0 + 82} size={22} weight={700} color={PAPER_DIM}>
                    {k === 0 ? 'pubkey' : 'names'}
                  </T>
                  <rect x={780} y={y0 + 96} width={340} height={56} rx={28} fill="none" stroke={PAPER_DIM} strokeWidth={2} strokeDasharray="7 6" />
                </Card>
              </g>
            );
          })}
          {/* the people's tile and the hex tile */}
          <Person x={110} y={npubHome[1] - 4} s={1.1} color={TEAL} o={g(scene.people)} />
          <T x={npubHome[0]} y={npubHome[1] + 70} size={28} weight={700} color={TEAL} anchor="middle" o={g(scene.people)}>
            npub is for people
          </T>
          <NpubTile x={npubAt[0]} y={npubAt[1]} s={lerp(1, 0.83, Math.max(reach1, reach2))} />
          <KeyBar id={ID} x={hexHome[0]} y={hexHome[1]} s={0.6} short={1} o={g(scene.hexTile)} />
          <T x={hexHome[0]} y={hexHome[1] + 64} size={28} weight={700} color={KEY_RIM} anchor="middle" o={g(scene.hexTile)}>
            raw hex
          </T>
          {[0, 1].map((k) => {
            const u = clamp(hexIn * 1.4 - k * 0.4);
            const target = k === 0 ? slot1 : slot2;
            return u > 0.01 ? <KeyBar key={k} id={ID} x={lerp(hexHome[0], target[0], u)} y={lerp(hexHome[1], target[1], u)} s={lerp(0.6, 0.62, u)} short={1} /> : null;
          })}
          <Tick x={1160} y={slot1[1]} s={0.75} p={clamp(hexIn * 1.4 - 1) * 3} />
          <Tick x={1160} y={slot2[1]} s={0.75} p={clamp(hexIn * 1.4 - 1.4) * 3} />
          <Cross x={700} y={slot1[1]} s={0.85} o={clamp((b1u - 0.45) * 6) * (1 - clamp((b1u - 0.95) * 20))} />
          <Cross x={700} y={slot2[1]} s={0.85} o={clamp((b2u - 0.45) * 6) * (1 - clamp((b2u - 0.95) * 20))} />
        </g>
      )}

      {/* ═════ line 7: one key, two coats ═════ */}
      {l6Out > 0.01 && (
        <>
          <Coats
            id={ID}
            x={keyEnd.x}
            y={keyEnd.y}
            box={box}
            coats={[
              { color: GOLD, label: 'profile', wrap: g(scene.coat1), glow: bump(g(scene.glow1)) },
              { color: TEAL, label: 'alphabet', wrap: g(scene.coat2), glow: bump(g(scene.glow2)) },
              { color: '#60a5fa', label: g(scene.thirdLbl) > 0.5 ? 'a name at a domain?' : '?', wrap: 0, empty: true, o: g(scene.third) },
            ]}
            band={40}
            gap={14}
            labelSize={26}
          />
          <KeyBar id={ID} x={lerp(hexHome[0], keyEnd.x, l6Out)} y={lerp(hexHome[1], keyEnd.y, l6Out)} s={lerp(0.6, keyEnd.s, l6Out)} short={1 - l6Out} sheen={sheen} glow={bump(clamp((t - v.on(7, 'one key')) / 1.2))} />
        </>
      )}
    </Camera>
  );
}

export function Chapter2() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
