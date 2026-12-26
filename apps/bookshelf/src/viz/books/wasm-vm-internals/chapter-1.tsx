// Linux in a Tab, chapter 1: the 768 MB disk as one big grid of 6,144 chunks that a boot barely touches, then shares.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BOOT_PROFILE,
  BUCKET,
  CHUNK,
  COLS,
  COUNT,
  CastDefs,
  Cross,
  DIM,
  DISK,
  Drum,
  Glow,
  HOT,
  HOT_LIT,
  HOT_ORDER,
  HOT_SET,
  INK,
  KeyIcon,
  Label,
  LockIcon,
  Node,
  PEER,
  PEER_LIT,
  RIGHT,
  ROWS,
  SOFT,
  StageLight,
  TEXTURE,
  TAB,
  TAB_LIT,
  TROUBLE,
  TabFrame,
  Tag,
  Terminal,
  Tick,
  bump,
  clamp01,
  drawDisk,
  fmt,
  lerp,
  mix,
  mono,
  prog,
  rgba,
  smooth,
  ui,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'wasm-vm-internals-1';

// ---------------------------------------------------------------------------- geometry
const CELL = 6.2;
interface Pose {
  x: number;
  y: number;
  s: number;
}
const HOME: Pose = { x: 428, y: 298, s: 1 };
const PARK: Pose = { x: 270, y: 300, s: 0.55 };
const SIDE: Pose = { x: 250, y: 300, s: 0.6 };
const RING: Pose = { x: 640, y: 290, s: 0.5 };
const HEAT: Pose = { x: 455, y: 298, s: 0.95 };
const FINAL: Pose = { x: 380, y: 300, s: 0.85 };
const poseInterp = (a: Pose, b: Pose) => (u: number): Pose => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });

const origin = (p: Pose) => {
  const c = CELL * p.s;
  return { x0: p.x - (COLS * c) / 2, y0: p.y - (ROWS * c) / 2, c };
};
const cellAt = (p: Pose, i: number) => {
  const o = origin(p);
  return { x: o.x0 + (i % COLS) * o.c + o.c / 2, y: o.y0 + Math.floor(i / COLS) * o.c + o.c / 2, c: o.c };
};

// The read the chapter follows: 4 KiB at byte 8,781,824.
const READ_OFFSET = 8_781_824;
const READ_CHUNK = Math.floor(READ_OFFSET / CHUNK); // 67
const READ_REM = READ_OFFSET % CHUNK; // 0
const RUN = [300, 301, 302];
const AHEAD = [303, 304, 305, 306];
const PATCHES = [67, 130, 131, 2048];
const CRIT = 2900; // the critical read in the swarm section (an example position)
const NEAR = [2899, 2901, 2902, 2903, 2804, 2996];

// Dedupe: 6,144 chunks → 3,765 distinct files. Which chunks repeat is drawn as an example.
const DISTINCT = 3765;
const rand = mulberry32(11);
const DUP_A = 1203;
const DUP_B = 4410;
const dupOf = new Int16Array(COUNT).fill(-1);
const dupDelay = new Float32Array(COUNT);
{
  const protect = new Set<number>([...BOOT_PROFILE, READ_CHUNK, READ_CHUNK + 1, ...RUN, ...AHEAD, ...PATCHES, CRIT, ...NEAR, DUP_B]);
  const order = Array.from({ length: COUNT }, (_, i) => i).filter((i) => !protect.has(i) && i !== DUP_A);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const dups = [DUP_A, ...order.slice(0, COUNT - DISTINCT - 1)];
  const isDup = new Set(dups);
  const keep = Array.from({ length: COUNT }, (_, i) => i).filter((i) => !isDup.has(i));
  for (const d of dups) {
    // a twin nearby, so the slide is short and readable
    let best = keep[Math.floor(rand() * keep.length)];
    for (let k = 0; k < 6; k++) {
      const c = keep[Math.floor(rand() * keep.length)];
      if (Math.abs((c % COLS) - (d % COLS)) + Math.abs(Math.floor(c / COLS) - Math.floor(d / COLS)) < Math.abs((best % COLS) - (d % COLS)) + Math.abs(Math.floor(best / COLS) - Math.floor(d / COLS))) best = c;
    }
    dupOf[d] = best;
    dupDelay[d] = rand();
  }
  dupOf[DUP_A] = DUP_B;
  dupDelay[DUP_A] = 0;
}

// Availability out of 8 example peers: boot path held by 7 or 8, the rest by 0 to 2.
const avail = new Uint8Array(COUNT);
{
  const r = mulberry32(5);
  for (let i = 0; i < COUNT; i++) avail[i] = HOT_SET.has(i) ? 7 + Math.floor(r() * 2) : Math.floor(r() * r() * 3);
}
const heatColor = (n: number) => (n >= 7 ? HOT_LIT : n >= 2 ? '#2f7f8f' : n === 1 ? '#1d4650' : '#161c22');

// Example manifest hashes (not the real digests).
const fakeHash = (i: number) => {
  let h = Math.imul(i + 1, 2654435761) >>> 0;
  let s = '';
  for (let k = 0; k < 6; k++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    s += ((h >>> 7) & 15).toString(16);
  }
  return s;
};
const SAME_HASH = '9c2e71';

// The tailnet ring.
const RX = 330;
const RY = 200;
interface PeerDef {
  a: number;
  name?: string;
}
const TAB_ANGLE = 140;
const PEERS: PeerDef[] = [{ a: 200 }, { a: 245, name: 'home desktop' }, { a: 290 }, { a: 340, name: 'work laptop' }, { a: 22 }, { a: 62 }, { a: 100, name: 'teammate' }];
const SEED_ANGLE = 315;
const STRANGERS = [
  { x: 150, y: 140 },
  { x: 1130, y: 140 },
  { x: 140, y: 440 },
  { x: 1140, y: 450 },
];
const onRing = (rp: Pose, a: number) => ({ x: rp.x + RX * rp.s * Math.cos((a * Math.PI) / 180), y: rp.y + RY * rp.s * Math.sin((a * Math.PI) / 180) });
const BITS = PEERS.map((_, k) => Array.from({ length: 8 }, (_, j) => (Math.sin(k * 7.1 + j * 3.3) > -0.2 ? 1 : 0)));

// ---------------------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const pose = tl.channel<Pose>('pose', { x: 428, y: 330, s: 0.94 }, poseInterp);
  tl.tween(pose, HOME, { at: 0.05, dur: 1.3, ease: ease.enter });
  const rp = tl.channel<Pose>('ring', { x: 640, y: 290, s: 1 }, poseInterp);

  // 0 — the disk, all of it
  const rise = prog(tl, 'rise', 0.05, 1.0, ease.enter);
  const frame = vis(tl, 'frame', voice.on(0, 'browser'), voice.at(2), 0.7, 0.6);
  const nameV = vis(tl, 'nameV', voice.on(0, 'Alpine'), voice.at(1), 0.5, 0.5);
  const ext4 = vis(tl, 'ext4', voice.on(0, 'ext4'), voice.on(1, 'download'), 0.5, 0.4);
  const mb = vis(tl, 'mb', voice.on(0, 'sixty-eight'), voice.at(2) + 0.2, 0.5, 0.5);
  const all = tl.channel('all', 0);
  tl.tween(all, 1, { at: voice.on(0, 'all of it'), dur: 0.5, ease: ease.enter });
  tl.tween(all, 0.45, { at: voice.on(0, 'all of it') + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(all, 0, { at: voice.end(0) + 0.2, dur: 0.6, ease: ease.move });

  // 1 — download it all
  const dl = tl.channel('dl', 0);
  tl.tween(dl, 0.3, { at: voice.on(1, 'download'), dur: voice.on(1, 'bad one') - voice.on(1, 'download'), ease: ease.linear });
  tl.tween(dl, 0.31, { at: voice.on(1, 'bad one'), dur: 1.4, ease: ease.enter });
  tl.tween(dl, 0, { at: voice.end(1) + 0.2, dur: 0.8, ease: ease.move });
  const dlV = vis(tl, 'dlV', voice.on(1, 'download'), voice.end(1) + 0.2, 0.5, 0.7);
  const bad = vis(tl, 'bad', voice.on(1, 'bad one'), voice.end(1) + 0.2, 0.4, 0.7);
  const xMark = prog(tl, 'xMark', voice.on(1, 'close'), 0.5, ease.enter);

  // 2 — cut into chunks, the manifest
  const cut = prog(tl, 'cut', voice.on(2, 'cut'), 1.6, ease.linear);
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(2, 'hundred'), dur: 0.9, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(2, 'manifest'), dur: 0.8, ease: ease.move });
  const count = tl.channel('count', 0);
  tl.set(count, COUNT, voice.on(2, 'Six thousand')); // the spoken figure, from its first word
  const countV = vis(tl, 'countV', voice.on(2, 'Six thousand'), voice.end(3) + 0.3, 0.4, 0.6);
  const man = vis(tl, 'man', voice.on(2, 'manifest'), voice.at(3) + 0.1, 0.6, 0.5);
  const hashes = prog(tl, 'hashes', voice.on(2, 'hash'), 0.6, ease.enter);
  const scroll = tl.channel('scroll', 0);
  tl.tween(scroll, 40, { at: voice.on(2, 'every single'), dur: 4.2, ease: ease.linear });

  // 3 — dedupe
  const pair = vis(tl, 'pair', voice.on(3, 'own hash'), voice.end(3) + 0.3, 0.6, 0.6);
  const merge = prog(tl, 'merge', voice.on(3, 'become one'), 0.9, ease.move);
  const collapse = prog(tl, 'collapse', voice.on(3, 'collapse') - 0.1, 3.0, ease.linear);
  tl.tween(count, DISTINCT, { at: voice.on(3, 'three thousand') - 0.1, dur: 0.5, ease: ease.move });
  const distinct = prog(tl, 'distinct', voice.on(3, 'three thousand') - 0.1, 0.5, ease.enter);
  const cached = vis(tl, 'cached', voice.on(3, 'cached'), voice.end(3) + 0.3, 0.5, 0.6);
  const nameIs = vis(tl, 'nameIs', voice.on(3, 'name is'), voice.end(3) + 0.3, 0.5, 0.6);
  const refill = prog(tl, 'refill', voice.end(3) + 0.3, 0.8, ease.move);

  // 4 — what the guest asks for
  const guest = vis(tl, 'guest', voice.on(4, 'guest'), voice.at(5), 0.6, 0.5);
  const wholeReq = tl.channel('wholeReq', 0);
  tl.tween(wholeReq, 1, { at: voice.on(4, 'never'), dur: 0.6, ease: ease.move });
  const strike = prog(tl, 'strike', voice.on(4, 'disk image'), 0.4, ease.enter);
  tl.tween(wholeReq, 2, { at: voice.after(4, 'disk image') + 0.4, dur: 0.6, ease: ease.move });
  const req = vis(tl, 'req', voice.on(4, 'block'), voice.on(5, 'one division'), 0.5, 0.4);
  const kb4 = vis(tl, 'kb4', voice.on(4, 'four kilobytes'), undefined, 0.4);
  const offV = vis(tl, 'offV', voice.on(4, 'byte offset') - 0.6, undefined, 0.4);
  const virtio = vis(tl, 'virtio', voice.on(4, 'virtio'), voice.at(5) + 0.3, 0.4, 0.4);
  const thread = prog(tl, 'thread', voice.on(4, 'four kilobytes'), 0.9, ease.draw);
  const threadV = vis(tl, 'threadV', voice.on(4, 'block'), voice.at(6), 0.3, 0.4);

  // 5 — one division
  const eq = vis(tl, 'eq', voice.on(5, 'one division'), voice.at(6) - 0.1, 0.6, 0.5);
  const which = vis(tl, 'which', voice.on(5, 'which chunk'), undefined, 0.5);
  const sel = tl.channel('sel', 0);
  tl.tween(sel, 1, { at: voice.on(5, 'which chunk'), dur: 0.6, ease: ease.enter });
  tl.tween(sel, 0, { at: voice.at(7) - 0.4, dur: 0.6, ease: ease.move });
  const bracket = vis(tl, 'bracket', voice.on(5, 'which chunk'), voice.on(5, 'aligned'), 0.9, 0.5);
  const rem = vis(tl, 'rem', voice.on(5, 'remainder'), undefined, 0.5);
  const bar = vis(tl, 'bar', voice.on(5, 'aligned'), voice.at(6) + 0.1, 0.8, 0.4);
  const oneChunk = vis(tl, 'oneChunk', voice.on(5, 'touches'), voice.end(5) + 0.4, 0.4, 0.4);
  const ghost = vis(tl, 'ghost', voice.on(5, 'touches') + 0.6, voice.at(6) + 0.1, 0.5, 0.4);

  // 6 — fetch, hash, compare
  const pipe = vis(tl, 'pipe', voice.at(6) + 0.4, voice.end(6) + 0.3, 0.5, 0.6);
  const fetch1 = prog(tl, 'fetch1', voice.on(6, 'fetched'), 0.9, ease.move);
  const hash1 = prog(tl, 'hash1', voice.on(6, 'hashed'), 0.9, ease.move);
  const cmp1 = prog(tl, 'cmp1', voice.on(6, 'compared'), 0.8, ease.enter);
  const pass1 = prog(tl, 'pass1', voice.on(6, 'single byte'), 1.0, ease.move);
  const fetch2 = prog(tl, 'fetch2', voice.on(6, 'mismatch') - 0.9, 0.9, ease.move);
  const bad2 = prog(tl, 'bad2', voice.on(6, 'mismatch'), 0.4, ease.enter);
  const back2 = prog(tl, 'back2', voice.on(6, 'refetch'), 1.0, ease.move);
  const never = vis(tl, 'never', voice.on(6, 'silently'), voice.end(6) + 0.3, 0.5, 0.5);

  // 7 — a boot touches 100 chunks
  const login = vis(tl, 'login', voice.on(7, 'whole boot'), voice.at(8) - 0.3, 0.6, 0.6);
  const boot = prog(tl, 'boot', voice.on(7, 'recorded'), voice.after(7, 'one hundred chunks') - voice.on(7, 'recorded'), ease.linear);
  const bootCount = vis(tl, 'bootCount', voice.on(7, 'recorded'), voice.end(8) + 0.2, 0.5, 0.6);
  const shrink100 = prog(tl, 'shrink100', voice.at(8) - 0.2, 0.9, ease.move);
  const gather = tl.channel('gather', 0);
  tl.tween(gather, 1, { at: voice.on(7, 'Twelve'), dur: 1.3, ease: ease.move });
  tl.tween(gather, 0, { at: voice.at(8) - 0.3, dur: 0.6, ease: ease.move });
  const of768 = vis(tl, 'of768', voice.on(7, 'seven hundred'), voice.end(8) + 0.2, 0.5, 0.6);

  // 8 — readahead
  const inset = vis(tl, 'inset', voice.at(8) + 0.4, voice.end(8) + 0.4, 0.7, 0.6);
  const runP = prog(tl, 'runP', voice.on(8, 'Three'), voice.after(8, 'chunks') - voice.on(8, 'Three'), ease.linear);
  const streamL = vis(tl, 'streamL', voice.on(8, 'stream'), voice.end(8) + 0.4, 0.5, 0.6);
  const ahead = prog(tl, 'ahead', voice.on(8, 'next four'), 1.4, ease.linear);
  const copy = vis(tl, 'copy', voice.on(8, 'copying'), voice.end(8) + 0.4, 0.5, 0.6);
  const rtrip = prog(tl, 'rtrip', voice.on(8, 'round trip'), 0.6, ease.enter);

  // 9 — copy-on-write overlay
  const lock = vis(tl, 'lock', voice.on(9, 'immutable'), voice.end(9) + 0.4, 0.5, 0.6);
  const sheet = vis(tl, 'sheet', voice.on(9, 'copy-on-write'), voice.end(9) + 0.4, 0.9, 0.6);
  const patches = prog(tl, 'patches', voice.on(9, 'four kilobyte'), 1.0, ease.linear);
  const reads = prog(tl, 'reads', voice.on(9, 'reads merge'), 1.8, ease.move);
  const writes = vis(tl, 'writes', voice.on(9, 'guest'), voice.on(9, 'copy-on-write'), 0.4, 0.6);

  // 10 — one origin
  tl.tween(pose, PARK, { at: voice.on(10, 'Where'), dur: 1.3, ease: ease.move });
  const drum = vis(tl, 'drum', voice.on(10, 'every one'), voice.at(12) - 0.2, 0.6, 0.6);
  const drumName = vis(tl, 'drumName', voice.on(10, 'public bucket'), voice.at(12) - 0.2, 0.5, 0.6);
  const pulls = prog(tl, 'pulls', voice.on(10, 'every one'), 1.4, ease.draw);
  const tabs = vis(tl, 'tabs', voice.on(10, 'many tabs') - 0.15, voice.at(11) + 0.6, 0.5, 0.6);
  const origin1 = vis(tl, 'origin1', voice.on(10, 'One origin'), voice.at(11) + 0.6, 0.5, 0.5);

  // 11 — a thousand tabs
  const crowd = vis(tl, 'crowd', voice.on(11, 'thousand tabs'), voice.at(12) - 0.2, 0.9, 0.6);
  const flow = vis(tl, 'flow', voice.on(11, 'same hundred'), voice.at(12) - 0.2, 0.5, 0.6);
  const deliveries = tl.channel('deliveries', 0);
  tl.tween(deliveries, 100000, { at: voice.on(11, 'same hundred'), dur: voice.on(11, 'a hundred thousand') + 0.1 - voice.on(11, 'same hundred'), ease: ease.linear });
  const delV = vis(tl, 'delV', voice.on(11, 'same hundred'), voice.at(12) - 0.2, 0.4, 0.6);
  // the CDN catches the repeats; only misses reach the origin, which bills per read
  const cdn = prog(tl, 'cdn', voice.on(11, 'CDN'), 0.8, ease.enter);
  const miss = vis(tl, 'miss', voice.on(11, 'each miss'), voice.at(12) - 0.2, 0.4, 0.6);
  const bill = prog(tl, 'bill', voice.on(11, 'each miss'), voice.at(12) - 0.2 - voice.on(11, 'each miss'), ease.linear);
  const billV = vis(tl, 'billV', voice.on(11, 'bills'), voice.at(12) - 0.2, 0.4, 0.6);

  // 12 — that is a torrent
  tl.tween(pose, SIDE, { at: voice.at(12) - 0.2, dur: 1.2, ease: ease.move });
  const torrent = vis(tl, 'torrent', voice.on(12, 'chunk store'), voice.at(13) + 1.0, 0.8, 0.8);
  const torName = vis(tl, 'torName', voice.on(12, 'torrent'), undefined, 0.5);
  const t1 = prog(tl, 't1', voice.on(12, 'Fixed-size'), 0.5, ease.enter);
  const t2 = prog(tl, 't2', voice.on(12, 'own hash'), 0.5, ease.enter);
  const t3 = prog(tl, 't3', voice.on(12, 'in order'), 0.5, ease.enter);
  const isTorrent = vis(tl, 'isTorrent', voice.on(12, 'torrent'), undefined, 0.5);
  const sha = vis(tl, 'sha', voice.on(12, 'same function'), voice.at(13) + 0.6, 0.5, 0.5);
  const list = tl.channel('list', 1);
  tl.tween(list, 0, { at: voice.at(13), dur: 0.6, ease: ease.move });

  // 13 — the tailnet swarm
  tl.tween(pose, RING, { at: voice.on(13, 'scope'), dur: 1.3, ease: ease.move });
  const ring = prog(tl, 'ringP', voice.on(13, 'tailnet'), 1.3, ease.draw);
  const peers = prog(tl, 'peers', voice.on(13, 'peers'), 1.0, ease.enter);
  const strangers = tl.channel('strangers', 0);
  tl.tween(strangers, 1, { at: voice.on(13, 'not strangers') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(strangers, 2, { at: voice.on(13, 'strangers'), dur: 0.8, ease: ease.move });
  tl.tween(strangers, 3, { at: voice.on(13, 'strangers') + 0.8, dur: 0.8, ease: ease.move });
  tl.tween(strangers, 4, { at: voice.end(13) - 2, dur: 0.6, ease: ease.move });
  const names = vis(tl, 'names', voice.on(13, 'own network'), voice.on(14, 'If nobody'), 0.5, 0.5);
  const design = vis(tl, 'design', voice.on(13, 'publish'), voice.at(21) - 0.3, 0.6, 0.6);
  const bits = vis(tl, 'bits', voice.on(13, 'announces'), voice.at(14) + 0.5, 0.5, 0.5);
  const nearest = prog(tl, 'nearest', voice.on(13, 'nearest'), 1.4, ease.move);
  const farDrum = vis(tl, 'farDrum', voice.on(13, 'distant') - 0.6, voice.at(14) + 0.1, 0.5, 0.4);

  // 14 — the web seed
  const seed = vis(tl, 'seed', voice.on(14, 'web seed') - 0.15, voice.at(21) - 0.3, 0.7, 0.6);
  const lastResort = vis(tl, 'lastResort', voice.on(14, 'permanent'), voice.on(14, 'If nobody'), 0.5, 0.5);
  const night = tl.channel('night', 0);
  tl.tween(night, 1, { at: voice.on(14, 'three in the morning'), dur: 1.0, ease: ease.move });
  tl.tween(night, 0, { at: voice.end(14) + 0.3, dur: 0.8, ease: ease.move });
  const today = prog(tl, 'today', voice.on(14, 'exactly'), 1.0, ease.draw);
  const accel = vis(tl, 'accel', voice.on(14, 'accelerator'), voice.at(15) + 0.4, 0.5, 0.5);

  // 15 — R2 or S3
  tl.tween(rp, { x: 410, y: 290, s: 0.72 }, { at: voice.at(15), dur: 1.3, ease: ease.move });
  tl.tween(pose, { x: 410, y: 290, s: 0.36 }, { at: voice.at(15), dur: 1.3, ease: ease.move });
  const r2 = vis(tl, 'r2', voice.on(15, 'R2'), voice.at(16) - 0.2, 0.6, 0.6);
  const s3 = vis(tl, 's3', voice.on(15, 'S3'), voice.at(16) - 0.2, 0.6, 0.6);
  const sameMan = prog(tl, 'sameMan', voice.on(15, 'or both'), 1.0, ease.draw);
  const egress = vis(tl, 'egress', voice.on(15, 'no egress'), voice.at(16) - 0.2, 0.5, 0.6);
  const leave = vis(tl, 'leave', voice.on(15, 'bytes leaving'), voice.on(15, 'goes quiet'), 0.5, 0.6);
  const seedFlow = tl.channel('seedFlow', 0);
  tl.tween(seedFlow, 1, { at: voice.on(15, 'bytes leaving'), dur: 0.8, ease: ease.enter });
  tl.tween(seedFlow, 0.12, { at: voice.on(15, 'goes quiet'), dur: 1.2, ease: ease.move });
  tl.tween(seedFlow, 0, { at: voice.at(16) - 0.4, dur: 0.4, ease: ease.move });
  const busy = tl.channel('busy', 0);
  tl.tween(busy, 1, { at: voice.on(15, 'goes quiet'), dur: 1.2, ease: ease.move });
  tl.tween(busy, 0, { at: voice.at(16) - 0.2, dur: 0.6, ease: ease.move });
  const cold = vis(tl, 'cold', voice.on(15, 'cheaper tiers'), voice.at(16) - 0.2, 0.5, 0.6);
  const perRead = vis(tl, 'perRead', voice.on(15, 'reads cost'), voice.at(16) - 0.2, 0.5, 0.6);
  const busier = vis(tl, 'busier', voice.on(15, 'fit'), voice.at(16) - 0.2, 0.5, 0.6);
  tl.tween(rp, { x: 640, y: 290, s: 1 }, { at: voice.at(16) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(pose, RING, { at: voice.at(16) - 0.2, dur: 1.2, ease: ease.move });

  // 16 — a read is a deadline
  const queue = vis(tl, 'queue', voice.on(16, 'whatever order'), voice.at(17) - 0.1, 0.6, 0.5);
  const crit = tl.channel('crit', 0);
  tl.tween(crit, 1, { at: voice.on(16, 'read'), dur: 0.5, ease: ease.enter });
  tl.tween(crit, 0, { at: voice.end(17) + 0.2, dur: 0.6, ease: ease.move });
  const jump = prog(tl, 'jump', voice.on(16, 'jumps'), 0.9, ease.move);
  const critL = vis(tl, 'critL', voice.on(16, 'critical'), voice.at(17) - 0.1, 0.4, 0.5);
  const fan = prog(tl, 'fan', voice.on(16, 'every source'), 0.8, ease.draw);
  const win = prog(tl, 'win', voice.on(16, 'First answer'), 0.8, ease.move);

  // 17 — prefetch, cancellable
  const pre = prog(tl, 'pre', voice.on(17, 'prefetch'), 1.8, ease.linear);
  const preOff = prog(tl, 'preOff', voice.end(17) + 0.2, 0.6, ease.move);
  const preL = vis(tl, 'preL', voice.on(17, 'prefetch'), voice.end(17) + 0.3, 0.5, 0.5);
  const cancel = prog(tl, 'cancel', voice.on(17, 'cancelled'), 0.5, ease.enter);
  const cancelV = vis(tl, 'cancelV', voice.on(17, 'prefetch'), voice.end(17) + 0.3, 0.5, 0.5);

  // 18 — availability heat map
  const ringFade = tl.channel('ringFade', 1);
  tl.tween(ringFade, 0, { at: voice.at(18), dur: 0.6, ease: ease.move });
  tl.tween(pose, HEAT, { at: voice.at(18) + 0.2, dur: 1.2, ease: ease.move });
  const heat = prog(tl, 'heat', voice.on(18, 'how many'), 1.8, ease.linear);
  const heatL = vis(tl, 'heatL', voice.on(18, 'how many'), voice.end(18) + 0.3, 0.5, 0.5);
  const hm = vis(tl, 'hm', voice.on(18, 'crowd-sourced'), voice.end(18) + 0.3, 0.5, 0.5);
  const back = prog(tl, 'back', voice.on(18, 'backwards'), 0.9, ease.draw);
  tl.tween(heat, 0, { at: voice.end(18) + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(pose, RING, { at: voice.end(18) + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(ringFade, 1, { at: voice.end(18) + 0.6, dur: 0.6, ease: ease.move });

  // 19 — trust is layered
  const gate = vis(tl, 'gate', voice.on(19, 'authenticates'), voice.at(20) - 0.1, 0.5, 0.5);
  const bounce = prog(tl, 'bounce', voice.on(19, 'access rules'), 1.6, ease.move);
  const noTrack = vis(tl, 'noTrack', voice.on(19, 'no trackers'), voice.at(20) - 0.1, 0.5, 0.5);
  const hashGate = vis(tl, 'hashGate', voice.on(19, 'hashed'), voice.at(20) - 0.1, 0.5, 0.5);
  const evil = prog(tl, 'evil', voice.on(19, 'compromised'), 1.6, ease.move);
  const clean = vis(tl, 'clean', voice.on(19, 'cannot corrupt'), voice.at(20) - 0.1, 0.5, 0.5);

  // 20 — every reader is a mirror
  const verified = vis(tl, 'verified', voice.on(20, 'verified'), voice.at(21) - 0.3, 0.5, 0.5);
  const hundred = prog(tl, 'hundred', voice.on(20, 'exact hundred'), 1.0, ease.move);
  const mirrors = prog(tl, 'mirrors', voice.on(20, 'next tab'), voice.on(20, 'mirror') - voice.on(20, 'next tab') + 0.6, ease.linear);
  const mirrorL = vis(tl, 'mirrorL', voice.on(20, 'every reader'), voice.at(21) - 0.3, 0.5, 0.5);
  const after20 = tl.channel('after20', 1);
  tl.tween(after20, 0, { at: voice.at(21) - 0.3, dur: 0.6, ease: ease.move });

  // 21 — one manifest, two roads
  tl.tween(pose, FINAL, { at: voice.at(21), dur: 1.3, ease: ease.move });
  const finalLogin = vis(tl, 'finalLogin', voice.on(21, 'login'), undefined, 0.6);
  const road = prog(tl, 'road', voice.on(21, 'one manifest'), 1.0, ease.draw);
  const roadB = prog(tl, 'roadB', voice.on(21, 'bucket'), 0.9, ease.draw);
  const roadT = prog(tl, 'roadT', voice.on(21, 'tailnet'), 0.9, ease.draw);
  const pct = vis(tl, 'pct', voice.at(21) + 0.3, undefined, 0.6);

  return {
    tl, clock, ext4, pose, rp, rise, frame, nameV, mb, all, dl, dlV, bad, xMark, cut, lift, count, countV, man, hashes, scroll,
    pair, merge, collapse, distinct, cached, nameIs, refill, guest, wholeReq, strike, req, kb4, offV, virtio, thread,
    threadV, eq, which, sel, bracket, rem, bar, oneChunk, ghost, pipe, fetch1, hash1, cmp1, pass1, fetch2, bad2, back2, never,
    shrink100, login, boot, bootCount, gather, of768, inset, runP, streamL, ahead, copy, rtrip, lock, sheet, patches, reads, writes,
    drum, drumName, pulls, tabs, origin1, crowd, flow, deliveries, delV, cdn, miss, bill, billV, torrent, t1, t2, t3, isTorrent, sha,
    torName, list, ring, peers, strangers, names, design, bits, nearest, farDrum, seed, lastResort, night, today, accel, r2, s3,
    sameMan, egress, leave, seedFlow, busy, cold, perRead, busier, queue, crit, jump, critL, fan, win, pre, preOff, preL, cancel, cancelV,
    ringFade, heat, heatL, hm, back, gate, bounce, noTrack, hashGate, evil, clean, verified, hundred, mirrors, mirrorL,
    after20, finalLogin, road, roadB, roadT, pct,
  };
}
const scene = buildScene();
type S = typeof scene;

// ---------------------------------------------------------------------------- the disk, drawn
const CROWD_COLS = 40;
const CROWD_ROWS = 25;
const crowdPos = (k: number) => ({ x: 700 + (k % CROWD_COLS) * 13, y: 300 + Math.floor(k / CROWD_COLS) * 8 });
const DRUM1 = { x: 1060, y: 135 };
const CDN_Y = 222;
const FLOW_N = 140;
const flowSeeds = Array.from({ length: FLOW_N }, (_, k) => ({ to: Math.floor(((k * 7919) % 1000)), ph: (k * 0.6180339) % 1 }));

function drawScene(ctx: CanvasRenderingContext2D, s: SceneState) {
  const g = (ch: S[keyof S]) => s.get(ch as never) as unknown as number;
  const t = g(scene.clock);
  const p = s.get(scene.pose);
  const o = origin(p);
  const rise = g(scene.rise);
  const all = g(scene.all);
  const dl = g(scene.dl) * COUNT;
  const cut = g(scene.cut);
  const collapse = g(scene.collapse);
  const refill = g(scene.refill);
  const lift = g(scene.lift);
  const pairV = g(scene.pair);
  const sel = g(scene.sel);
  const boot = g(scene.boot) * 100;
  const runP = g(scene.runP);
  const ahead = g(scene.ahead);
  const inset = g(scene.inset);
  const heat = g(scene.heat);
  const crit = g(scene.crit);
  const pre = g(scene.pre) * (1 - g(scene.preOff));
  const ghost = g(scene.ghost);
  const wave = (i: number) => 0.86 + 0.14 * Math.sin(((i % COLS) + Math.floor(i / COLS)) * 0.12 - t * 1.3);
  const cutAt = (i: number) => clamp01(cut * 1.5 - ((i % COLS) / COLS) * 0.5);
  const yU = (k: number) => clamp01(boot - k);

  drawDisk(ctx, {
    x0: o.x0,
    y0: o.y0,
    cell: o.c,
    cut: 1,
    paint: (i) => {
      const k = cut < 1 ? cutAt(i) : 1;
      let a = 0.66 * rise * wave(i) * TEXTURE[i];
      let c = DISK;
      let glow = false;
      let dx = 0;
      let dy = 0;
      let sc = 1;
      if (all > 0) c = mix(DISK, '#d8e2ec', all * 0.75);
      if (all > 0) a = lerp(a, 0.95, all * 0.6);
      if (i < dl) {
        c = mix(TAB, TAB_LIT, 0.3);
        a = 0.9;
      }
      // dedupe: repeated chunks slide into their twin and vanish
      const tw = dupOf[i];
      if (tw >= 0 && collapse > 0 && refill < 1) {
        if (i === DUP_A) return null;
        const u = smooth(clamp01((collapse - dupDelay[i] * 0.55) / 0.45));
        const tx = ((tw % COLS) - (i % COLS)) * o.c;
        const ty = (Math.floor(tw / COLS) - Math.floor(i / COLS)) * o.c;
        if (u >= 1) {
          if (refill <= 0) return null;
          a *= refill;
        } else {
          dx = tx * u;
          dy = ty * u;
          a *= 1 - u * 0.5;
          c = mix(c, SOFT, bump(u) * 0.6);
        }
      }
      if (i === DUP_B && pairV > 0.01 && refill < 1) return null;
      if (lift > 0 && i === LIFT_CELL) return null;
      // hot chunks of the boot profile
      const hk = HOT_ORDER[i];
      if (hk >= 0 && boot > 0) {
        const u = yU(hk);
        if (u > 0) {
          const dim = 1 - 0.35 * inset - 0.85 * heat;
          c = mix(c, HOT, u);
          a = lerp(a, 1 * dim, u);
          glow = u > 0.5 && dim > 0.5;
          sc = 1 + 0.6 * bump(u);
        }
      }
      if (heat > 0) {
        c = mix(c, heatColor(avail[i]), heat);
        a = lerp(a, avail[i] >= 7 ? 1 : 0.95, heat);
        glow = glow || (heat > 0.6 && avail[i] >= 7);
      }
      if (i === READ_CHUNK && sel > 0) {
        c = mix(c, TAB_LIT, sel);
        a = lerp(a, 1, sel);
        glow = sel > 0.4;
        sc = 1 + 0.8 * sel * (1 - 0.6 * p.s + 0.6);
      }
      if (i === READ_CHUNK + 1 && ghost > 0) {
        c = mix(c, TAB_LIT, ghost * 0.7);
        a = lerp(a, 1, ghost);
        glow = ghost > 0.4;
        sc = 1 + 0.8 * ghost;
      }
      const ri = RUN.indexOf(i);
      if (ri >= 0 && runP > 0) {
        const u = clamp01(runP * 3 - ri);
        c = mix(c, TAB_LIT, u);
        a = lerp(a, 1, u);
        glow = u > 0.5;
        sc = 1 + 0.6 * u;
      }
      const ai = AHEAD.indexOf(i);
      if (ai >= 0 && ahead > 0) {
        const u = clamp01(ahead * 4 - ai);
        c = mix(c, '#8fd9e6', u * 0.8);
        a = lerp(a, 0.9, u);
        sc = 1 + 0.4 * u;
      }
      if (i === CRIT && crit > 0) {
        c = mix(c, '#ff7a45', crit);
        a = lerp(a, 1, crit);
        glow = crit > 0.4;
        sc = 1 + 1.4 * crit;
      }
      if (pre > 0) {
        const ni = NEAR.indexOf(i);
        if (ni >= 0) {
          const u = clamp01(pre * 3 - ni * 0.3);
          c = mix(c, '#8fd9e6', u);
          a = lerp(a, 0.95, u);
          sc = 1 + 0.5 * u;
        }
      }
      return { c, a, g: glow, dx, dy, s: sc, k };
    },
  });

  // 1,000 tabs, each pulling the same hot chunks
  const crowd = g(scene.crowd);
  if (crowd > 0.01) {
    const n = Math.floor(clamp01(crowd * 1.15) * 1000);
    ctx.fillStyle = TAB_LIT;
    for (let k = 0; k < n; k++) {
      const q = crowdPos(k);
      ctx.globalAlpha = crowd * 0.85;
      ctx.fillRect(q.x, q.y, 9, 5);
    }
    const flow = g(scene.flow);
    const cdn = g(scene.cdn);
    const miss = g(scene.miss);
    if (flow > 0.01) {
      flowSeeds.forEach((f, k) => {
        const u = (t * 0.45 + f.ph) % 1;
        const q = crowdPos(f.to);
        const isMiss = k % 12 === 0;
        // a hit starts at the CDN band once it is there; a miss still comes all the way from the origin
        const sx = isMiss ? DRUM1.x : lerp(DRUM1.x, lerp(DRUM1.x, q.x + 4, 0.35), cdn);
        const sy = isMiss ? DRUM1.y + 40 : lerp(DRUM1.y + 40, CDN_Y + 38, cdn);
        const x = lerp(sx, q.x + 4, u);
        const y = lerp(sy, q.y, u) - Math.sin(u * Math.PI) * 30 * (1 - cdn * 0.6);
        const big = isMiss ? miss : 0;
        ctx.fillStyle = big > 0.5 ? HOT_LIT : HOT;
        ctx.globalAlpha = flow * Math.sin(u * Math.PI) * (isMiss ? 1 : 1 - 0.25 * cdn);
        const r = 2.5 + 2.5 * big;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    ctx.globalAlpha = 1;
  }
}

const LIFT_CELL = 2533;

// ---------------------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = (ch: S[keyof S]) => s.get(ch as never) as unknown as number;
  const t = g(scene.clock);
  const p = s.get(scene.pose);
  const rp = s.get(scene.rp);
  const o = origin(p);
  const gw = COLS * o.c;
  const gh = ROWS * o.c;
  const parts: ReactNode[] = [];
  const add = (n: ReactNode) => parts.push(n);
  const RCX = 1010; // the right-hand column

  // 0 — tab frame, name, size
  const frame = g(scene.frame);
  if (frame > 0.01) {
    const bad = g(scene.bad);
    const stroke = mix(TAB_LIT, TROUBLE, bad);
    add(
      <TabFrame key="frame" uid={UID} x={o.x0 - 24} y={o.y0 - 58} w={gw + 48} h={gh + 100} opacity={frame} stroke={stroke} fill={false}>
        <Cross x={o.x0 + gw - 6} y={o.y0 - 41} s={0.7} p={g(scene.xMark)} opacity={g(scene.xMark) > 0 ? 1 : 0} />
      </TabFrame>,
    );
    const dlV = g(scene.dlV);
    if (dlV > 0.01) {
      const frac = g(scene.dl);
      add(
        <g key="dlbar" opacity={dlV}>
          <rect x={o.x0} y={o.y0 + gh + 16} width={gw} height={10} rx={5} fill="#1b252e" />
          <rect x={o.x0} y={o.y0 + gh + 16} width={gw * frac} height={10} rx={5} fill={stroke} />
        </g>,
      );
    }
  }
  add(<Label key="alp" x={RCX} y={190} text="Alpine" size={40} color={SOFT} opacity={g(scene.nameV)} />);
  {
    const mb = g(scene.mb);
    if (mb > 0.01) add(<Label key="mb" x={RCX} y={330} text="768 MB" size={lerp(150, 120, mb)} weight={700} color={INK} opacity={mb} />);
    add(<Label key="ext4" x={RCX} y={386} text="of ext4" size={32} color={SOFT} opacity={g(scene.ext4) * (1 - g(scene.dlV))} />);
  }
  {
    const dlV = g(scene.dlV);
    add(<Label key="dlt1" x={RCX} y={410} text="download it all first" size={32} color={TAB_LIT} opacity={dlV} />);
    const bad = g(scene.bad);
    add(<Label key="dlbad" x={RCX} y={456} text="close the tab" size={32} color={TROUBLE} opacity={bad * clamp01(g(scene.xMark) * 2)} />);
  }

  // 2 — 128 KB lifts out; count; manifest
  {
    const lift = g(scene.lift);
    if (lift > 0.01) {
      const c0 = cellAt(p, LIFT_CELL);
      const size = lerp(o.c, 120, lift);
      const x = lerp(c0.x, RCX, lift);
      const y = lerp(c0.y, 360, lift);
      add(
        <g key="lift">
          <Glow uid={UID} kind="gTab" x={x} y={y} r={size * 1.1} opacity={lift * 0.6} />
          <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.06} fill={DISK} stroke={SOFT} strokeWidth={2} />
          <Label x={x} y={y + size / 2 + 44} text="128 KB each" size={32} opacity={clamp01(lift * 2 - 1)} />
        </g>,
      );
    }
    const countV = g(scene.countV);
    if (countV > 0.01) {
      const dist = g(scene.distinct);
      add(<Label key="cnt" x={RCX} y={180} text={fmt(g(scene.count))} size={96} weight={700} opacity={countV} />);
      add(<Label key="cntL1" x={RCX} y={226} text="chunks" size={30} color={SOFT} opacity={countV * (1 - dist)} />);
      add(<Label key="cntL2" x={RCX} y={226} text="distinct files" size={30} color={SOFT} opacity={countV * dist} />);
      add(<Label key="cntL3" x={RCX} y={258} text="in the real release" size={22} color={DIM} opacity={countV * dist} />);
    }
    const man = g(scene.man);
    if (man > 0.01) {
      const sc = g(scene.scroll);
      const first = Math.floor(sc);
      const fr = sc - first;
      const hv = g(scene.hashes);
      const rows: ReactNode[] = [];
      for (let r = 0; r < 6; r++) {
        const idx = first + r;
        const y = 318 + (r - fr) * 34;
        const fade = clamp01(1 - Math.abs(r - fr - 2.5) / 3.2) * 1.4;
        rows.push(
          <g key={r} opacity={Math.min(1, fade)}>
            <text x={880} y={y} fontSize={22} fontFamily={mono} fill={SOFT}>
              {String(idx).padStart(4, '0')}
            </text>
            <text x={960} y={y} fontSize={22} fontFamily={mono} fill={TAB_LIT} opacity={hv}>
              {fakeHash(idx)}…
            </text>
          </g>,
        );
      }
      const top = cellAt(p, first);
      add(
        <g key="man" opacity={man}>
          <Label x={866} y={270} text="Manifest" size={32} anchor="start" />
          <Label x={1180} y={270} text="example hashes" size={20} color={DIM} anchor="end" />
          <rect x={862} y={286} width={318} height={208} rx={10} fill="rgba(10,20,28,0.8)" stroke={rgba(TAB_LIT, 0.5)} strokeWidth={1.5} />
          {rows}
          <line x1={862} y1={318 - fr * 34 - 7} x2={top.x} y2={top.y} stroke={TAB_LIT} strokeWidth={1.5} strokeOpacity={0.7} />
          <circle cx={top.x} cy={top.y} r={5} fill={TAB_LIT} />
        </g>,
      );
    }
  }

  // 3 — two identical chunks become one file
  {
    const pair = g(scene.pair);
    if (pair > 0.01) {
      const m = g(scene.merge);
      const ca = cellAt(p, DUP_A);
      const cb = cellAt(p, DUP_B);
      const size = lerp(o.c, 86, pair);
      const ax = lerp(ca.x, lerp(900, RCX, m), pair);
      const ay = lerp(ca.y, 360, pair);
      const bx = lerp(cb.x, lerp(1120, RCX, m), pair);
      const by = lerp(cb.y, 360, pair);
      const ok = clamp01(pair * 2 - 1);
      add(
        <g key="pair">
          <Glow uid={UID} kind="gTab" x={RCX} y={360} r={130} opacity={m * 0.5} />
          <rect x={ax - size / 2} y={ay - size / 2} width={size} height={size} rx={6} fill={DISK} stroke={SOFT} strokeWidth={2} opacity={1 - m * 0.999} />
          <rect x={bx - size / 2} y={by - size / 2} width={size} height={size} rx={6} fill={mix(DISK, TAB, m)} stroke={m > 0.5 ? TAB_LIT : SOFT} strokeWidth={2} />
          <Label x={ax} y={ay + size / 2 + 34} text={SAME_HASH} size={26} font={mono} color={TAB_LIT} opacity={ok * (1 - m)} />
          <Label x={bx} y={by + size / 2 + 34} text={SAME_HASH} size={26} font={mono} color={TAB_LIT} opacity={ok} />
          <Label x={RCX} y={298} text="one file" size={28} color={SOFT} opacity={m * (1 - g(scene.nameIs))} />
          <Tag x={RCX} y={478} text="cached forever" color={RIGHT} opacity={g(scene.cached)} />
          <Label x={RCX} y={298} text="Name = content" size={32} opacity={g(scene.nameIs)} />
        </g>,
      );
    }
  }

  // 4 — the guest asks for a block
  {
    const gv = g(scene.guest);
    if (gv > 0.01) add(<Terminal key="term" x={880} y={128} w={260} h={70} lines={['$ ']} title="Linux" opacity={gv} cursor={Math.floor(t * 2) % 2} />);
    const wr = g(scene.wholeReq);
    if (wr > 0.01 && wr < 1.99) {
      const u = Math.min(1, wr);
      const out = Math.max(0, wr - 1);
      const x = lerp(1010, 880, u) - out * 60;
      const y = lerp(200, 330, u) + out * 140;
      add(
        <g key="whole" opacity={clamp01(u * 2) * (1 - out)}>
          <rect x={x - 120} y={y - 36} width={240} height={72} rx={8} fill="#1b252e" stroke={SOFT} strokeWidth={2} />
          <Label x={x} y={y + 10} text="the disk image" size={28} />
          <line x1={x - 130} y1={y} x2={x - 130 + 260 * g(scene.strike)} y2={y} stroke={TROUBLE} strokeWidth={5} strokeLinecap="round" />
        </g>,
      );
    }
    const thV = g(scene.threadV);
    if (thV > 0.01) {
      const target = cellAt(p, READ_CHUNK);
      const th = g(scene.thread);
      const ev = g(scene.eq);
      const sx = lerp(880, 812, ev);
      const sy = lerp(300, 252, ev);
      add(<path key="thread" d={`M${sx},${sy} C${sx - 120},${sy} ${target.x + 60},${target.y - 70} ${target.x},${target.y - 4}`} fill="none" stroke={TAB_LIT} strokeWidth={2} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - th} opacity={thV} />);
    }
    const req = g(scene.req);
    if (req > 0.01) {
      add(
        <g key="req" opacity={req}>
          <rect x={880} y={262} width={260} height={128} rx={10} fill="rgba(12,28,36,0.92)" stroke={TAB_LIT} strokeWidth={2} />
          <rect x={898} y={282} width={8} height={36} rx={2} fill={TAB_LIT} opacity={g(scene.kb4)} />
          <Label x={920} y={310} text="read 4 KB" size={30} anchor="start" opacity={g(scene.kb4)} />
          <Label x={898} y={360} text="at 8,781,824" size={28} font={mono} anchor="start" color={SOFT} opacity={g(scene.offV) * (1 - g(scene.eq))} />
          <Tag x={1010} y={420} text="through virtio" color={TAB_LIT} opacity={g(scene.virtio)} />
          <Label x={1010} y={462} text="the virtual disk interface" size={22} color={SOFT} opacity={g(scene.virtio)} />
        </g>,
      );
    }
  }

  // 5 — one division
  {
    const eq = g(scene.eq);
    if (eq > 0.01) {
      add(<Label key="eq" x={RCX} y={lerp(360, 190, eq)} text="8,781,824 ÷ 131,072" size={38} font={mono} opacity={eq} />);
      add(<Label key="wh" x={RCX} y={262} text="= chunk 67" size={60} weight={700} color={TAB_LIT} opacity={eq * g(scene.which)} />);
      add(<Label key="rm" x={RCX} y={316} text="remainder 0" size={32} color={SOFT} opacity={eq * g(scene.rem)} />);
      const br = g(scene.bracket);
      if (br > 0.01) {
        const a = cellAt(p, 0);
        const b = cellAt(p, READ_CHUNK);
        const y = a.y - o.c / 2 - 12;
        add(
          <g key="br" opacity={br}>
            <path d={`M${a.x - o.c / 2},${y + 8} V${y} H${lerp(a.x, b.x, clamp01(br * 1.3))}`} fill="none" stroke={TAB_LIT} strokeWidth={2.5} />
          </g>,
        );
      }
    }
    const bar = g(scene.bar);
    if (bar > 0.01) {
      const c67 = cellAt(p, READ_CHUNK);
      const X0 = 830;
      const W = 380;
      const Y = 400;
      const slot = W / 32;
      const gh0 = g(scene.ghost);
      const shift = gh0 * 260; // slide to show the boundary with chunk 68
      const bx = lerp(c67.x - o.c / 2, X0 - shift, bar);
      const bw = lerp(o.c, W, bar);
      const ticks: ReactNode[] = [];
      for (let k = 1; k < 32; k++) ticks.push(<line key={k} x1={bx + (k * bw) / 32} x2={bx + (k * bw) / 32} y1={Y + 6} y2={Y + 34} stroke="#3c4a56" strokeWidth={1} />);
      add(
        <g key="bar">
          <defs>
            <clipPath id={`${UID}-barclip`}>
              <rect x={820} y={Y - 80} width={400} height={170} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${UID}-barclip)`} opacity={clamp01(bar * 1.5)}>
            <rect x={bx} y={Y} width={bw} height={40} rx={4} fill="#22323d" stroke={TAB_LIT} strokeWidth={2} />
            {ticks}
            {gh0 > 0.01 && <rect x={bx + bw} y={Y} width={bw} height={40} rx={4} fill="#22323d" stroke={mix(DIM, TAB_LIT, gh0)} strokeWidth={2} opacity={gh0} />}
            <rect x={bx + 1} y={Y - 4} width={slot} height={48} rx={2} fill={TAB_LIT} opacity={(1 - gh0) * clamp01(bar * 2 - 1)} />
            <path d={`M${bx},${Y - 30} v24`} stroke={INK} strokeWidth={3} opacity={(1 - gh0) * clamp01(bar * 2 - 1)} />
            <circle cx={bx} cy={Y - 32} r={6} fill={INK} opacity={(1 - gh0) * clamp01(bar * 2 - 1)} />
            <rect x={bx + bw - slot / 2} y={Y - 4} width={slot} height={48} rx={2} fill={HOT} opacity={gh0} />
          </g>
          {gh0 > 0.01 && (
            <g opacity={gh0}>
              <line x1={bx + bw} x2={bx + bw} y1={Y - 16} y2={Y + 56} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              <text x={bx + bw - 56} y={Y + 72} fontSize={22} fontFamily={mono} fill={SOFT} textAnchor="middle">chunk 67</text>
              <text x={bx + bw + 56} y={Y + 72} fontSize={22} fontFamily={mono} fill={SOFT} textAnchor="middle">chunk 68</text>
            </g>
          )}
          <Label x={X0 + 40} y={Y + 80} text="4 KB in chunk 67" size={26} color={SOFT} anchor="start" opacity={(1 - gh0) * clamp01(bar * 2 - 1)} />
          <Tick x={X0 + 10} y={Y + 72} s={0.8} p={g(scene.oneChunk)} opacity={(1 - gh0) * g(scene.oneChunk)} />
          <Label x={RCX} y={Y + 108} text="across a boundary: two chunks" size={24} color={HOT} opacity={gh0} />
          <Label x={RCX} y={Y - 30} text="an example" size={20} color={DIM} opacity={gh0} />
        </g>,
      );
    }
  }

  // 6 — fetched, hashed, compared, then served (or refused)
  {
    const pv = g(scene.pipe);
    if (pv > 0.01) {
      const D = { x: 1170, y: 300 };
      const G = { x: 990, y: 300 };
      const T = { x: 990, y: 452 };
      const f1 = g(scene.fetch1);
      const h1 = g(scene.hash1);
      const c1 = g(scene.cmp1);
      const p1 = g(scene.pass1);
      const f2 = g(scene.fetch2);
      const b2 = g(scene.bad2);
      const k2 = g(scene.back2);
      const block = (x: number, y: number, col: string, key: string, op: number, speck = false) => (
        <g key={key} opacity={op}>
          <rect x={x - 32} y={y - 32} width={64} height={64} rx={6} fill={mix('#22323d', col, 0.35)} stroke={col} strokeWidth={2.5} />
          {speck && <rect x={x + 6} y={y - 18} width={10} height={10} fill={TROUBLE} />}
        </g>
      );
      const b1x = p1 > 0 ? G.x : lerp(D.x, G.x, f1);
      const b1y = p1 > 0 ? lerp(G.y, T.y - 10, p1) : lerp(D.y, G.y, f1);
      const ring = h1 * (1 - p1);
      const b2Out = k2 > 0;
      const b2x = b2Out ? lerp(G.x, D.x, k2) : lerp(D.x, G.x, f2);
      const b2y = b2Out ? lerp(G.y, D.y, k2) : lerp(D.y, G.y, f2);
      add(
        <g key="pipe" opacity={pv}>
          <Drum uid={UID} x={D.x} y={D.y} r={34} h={46} label="bucket" size={24} />
          <Label x={990} y={140} text="Fetch → hash → compare" size={30} opacity={clamp01(h1 * 2)} />
          <rect x={G.x - 70} y={G.y + 46} width={140} height={8} rx={4} fill={p1 > 0 && f2 === 0 ? RIGHT : b2 > 0 ? TROUBLE : '#3a4652'} />
          <Terminal x={T.x - 110} y={T.y - 20} w={220} h={62} lines={['$ ']} cursor={Math.floor(t * 2) % 2} />
          <Label x={T.x - 130} y={T.y + 20} text="guest" size={26} color={SOFT} anchor="end" />
          {f1 > 0 && p1 < 1 && block(b1x, b1y, TAB_LIT, 'b1', 1)}
          {ring > 0.01 && (
            <g opacity={ring}>
              <circle cx={G.x} cy={G.y} r={48} fill="none" stroke={TAB_LIT} strokeWidth={3} strokeDasharray="14 10" transform={`rotate(${t * 140},${G.x},${G.y})`} />
              <Label x={G.x - 70} y={G.y + 10} text="SHA-256" size={22} font={mono} color={TAB_LIT} anchor="end" />
            </g>
          )}
          {c1 > 0.01 && p1 < 1 && (
            <g opacity={c1 * (1 - p1)}>
              <Label x={G.x} y={G.y - 66} text="manifest row 67" size={24} font={mono} color={SOFT} />
              <Tick x={G.x + 120} y={G.y - 74} s={0.8} p={c1} />
            </g>
          )}
          {f2 > 0 && k2 < 1 && block(b2x, b2y, b2 > 0 ? TROUBLE : TAB_LIT, 'b2', 1, true)}
          <Label x={G.x} y={G.y - 58} text="mismatch" size={32} weight={700} color={TROUBLE} opacity={b2} />
          <Label x={G.x} y={188} text="refetch, never serve" size={28} color={TROUBLE} opacity={clamp01(k2 * 2)} />
          <Label x={G.x} y={392} text="never wrong data" size={26} color={RIGHT} opacity={g(scene.never)} />
        </g>,
      );
    }
  }

  // 7 — 100 chunks to a login prompt
  {
    const lv = g(scene.login);
    if (lv > 0.01) add(<Terminal key="login" x={880} y={120} w={260} h={64} lines={['login: ']} cursor={Math.floor(t * 2) % 2} opacity={lv} />);
    const bc = g(scene.bootCount);
    if (bc > 0.01) {
      const n = Math.round(g(scene.boot) * 100);
      const sk = g(scene.shrink100);
      add(<Label key="bc" x={RCX} y={lerp(296, 160, sk)} text={String(n)} size={lerp(110, 64, sk)} weight={700} color={HOT_LIT} opacity={bc} />);
      add(<Label key="bcl" x={RCX} y={lerp(338, 196, sk)} text="chunks to a login prompt" size={lerp(28, 24, sk)} color={SOFT} opacity={bc} />);
    }
    const ga = g(scene.gather);
    if (ga > 0.01) {
      const cells: ReactNode[] = [];
      const bx = 880;
      const by = 390;
      BOOT_PROFILE.forEach((c, k) => {
        const from = cellAt(p, c);
        const u = smooth(clamp01(ga * 1.6 - (k / 100) * 0.6));
        const tx = bx + (k % 10) * o.c;
        const ty = by + Math.floor(k / 10) * o.c;
        cells.push(<rect key={k} x={lerp(from.x - o.c / 2, tx, u)} y={lerp(from.y - o.c / 2, ty, u)} width={o.c - 0.8} height={o.c - 0.8} fill={HOT} opacity={u} />);
      });
      add(<g key="gather">{cells}</g>);
      add(<Label key="mb12" x={958} y={432} text="12.5 MB" size={56} weight={700} color={HOT_LIT} anchor="start" opacity={clamp01(ga * 2 - 1)} />);
      add(<Label key="of768" x={958} y={472} text="of a 768 MB disk" size={28} color={SOFT} anchor="start" opacity={g(scene.of768)} />);
    }
  }

  // 8 — readahead
  {
    const iv = g(scene.inset);
    if (iv > 0.01) {
      const ids = [298, 299, 300, 301, 302, 303, 304, 305, 306, 307];
      const S0 = 830;
      const SZ = 38;
      const Y = 300;
      const runP = g(scene.runP);
      const ah = g(scene.ahead);
      const a0 = cellAt(p, 298);
      const a1 = cellAt(p, 307);
      const cells = ids.map((id, k) => {
        const ri = RUN.indexOf(id);
        const ai = AHEAD.indexOf(id);
        const ur = ri >= 0 ? clamp01(runP * 3 - ri) : 0;
        const ua = ai >= 0 ? clamp01(ah * 4 - ai) : 0;
        const fill = ur > 0 ? mix('#26323c', TAB_LIT, ur) : ua > 0 ? mix('#26323c', '#8fd9e6', ua * 0.75) : '#26323c';
        return (
          <g key={id}>
            {ur > 0.5 && <Glow uid={UID} kind="gTab" x={S0 + k * SZ + SZ / 2} y={Y + SZ / 2} r={SZ} opacity={ur * 0.7} />}
            <rect x={S0 + k * SZ + 2} y={Y + 2} width={SZ - 4} height={SZ - 4} rx={4} fill={fill} stroke={ur + ua > 0 ? TAB_LIT : '#3c4a56'} strokeWidth={1.5} />
          </g>
        );
      });
      const rx = S0 + 2 * SZ + clamp01(runP * 3) * SZ * 0.999 + (runP >= 1 ? 0 : 0);
      add(
        <g key="inset" opacity={iv}>
          <path d={`M${a0.x - o.c / 2},${a0.y} L${S0},${Y} M${a1.x + o.c / 2},${a1.y} L${S0 + 10 * SZ},${Y}`} stroke={rgba(TAB_LIT, 0.35)} strokeWidth={1.2} fill="none" />
          {cells}
          <text x={S0 + 2 * SZ + SZ / 2} y={Y + SZ + 28} fontSize={22} fontFamily={mono} fill={SOFT} textAnchor="middle">
            300
          </text>
          <text x={S0 + 8 * SZ + SZ / 2} y={Y + SZ + 28} fontSize={22} fontFamily={mono} fill={SOFT} textAnchor="middle">
            306
          </text>
          {runP > 0 && runP < 1.01 && <path d={`M${rx - 8},${Y - 22} l8,12 l8,-12`} fill={TAB_LIT} opacity={1 - g(scene.streamL) * 0.6} />}
          <path d={`M${S0 + 2 * SZ + 4},${Y - 14} v-10 H${S0 + 5 * SZ - 4} v10`} fill="none" stroke={TAB_LIT} strokeWidth={2.5} opacity={g(scene.streamL)} />
          <Label x={S0 + 3.5 * SZ} y={Y - 36} text="stream" size={28} color={TAB_LIT} opacity={g(scene.streamL)} />
          <Label x={S0 + 7 * SZ} y={Y + SZ + 64} text="fetched early" size={26} color="#8fd9e6" opacity={clamp01(ah * 1.5)} />
          <g opacity={g(scene.copy)}>
            <path d={`M${S0 + 6},${Y + 116} h28 l10,10 v34 h-38 z`} fill="#22323d" stroke={SOFT} strokeWidth={2} />
            <Label x={S0 + 58} y={Y + 148} text="copying a large file" size={24} color={SOFT} anchor="start" />
          </g>
          <g opacity={g(scene.rtrip)}>
            <Label x={S0 + 58} y={Y + 184} text="no round trip per block" size={24} color={RIGHT} anchor="start" />
          </g>
        </g>,
      );
    }
  }

  // 9 — the overlay over the immutable base
  {
    const lk = g(scene.lock);
    const sh = g(scene.sheet);
    const wr = g(scene.writes);
    if (wr > 0.01) add(<Label key="wr" x={RCX} y={300} text="the guest writes" size={34} color={TAB_LIT} opacity={wr} />);
    if (lk > 0.01) {
      add(<LockIcon key="lock" x={o.x0 + gw + 30} y={o.y0 + gh - 20} s={1.3} color={SOFT} opacity={lk} />);
      add(<Label key="base" x={RCX} y={420} text="Base: never changes" size={30} color={SOFT} opacity={lk} />);
    }
    if (sh > 0.01) {
      const off = lerp(60, 16, sh);
      const pts = g(scene.patches);
      const rd = g(scene.reads);
      const patchNodes = PATCHES.map((c, k) => {
        const q = cellAt(p, c);
        const u = clamp01(pts * 4 - k);
        return (
          <g key={c} opacity={u}>
            <Glow uid={UID} kind="gTab" x={q.x - off} y={q.y - off} r={22} opacity={0.8} />
            <rect x={q.x - off - 6} y={q.y - off - 6} width={12} height={12} rx={2} fill={TAB_LIT} />
          </g>
        );
      });
      const hitP = cellAt(p, 2048);
      const missP = cellAt(p, 3330);
      const ru = clamp01(rd * 1.4);
      add(
        <g key="sheet">
          <rect x={o.x0 - off} y={o.y0 - off} width={gw} height={gh} rx={6} fill={rgba(TAB_LIT, 0.07 * sh)} stroke={rgba(TAB_LIT, 0.8 * sh)} strokeWidth={2} />
          {patchNodes}
          <Label key="ov" x={RCX} y={200} text="Overlay" size={34} color={TAB_LIT} opacity={sh} />
          <Label key="ov2" x={RCX} y={240} text="4 KB patches" size={28} color={SOFT} opacity={clamp01(pts * 2)} />
          {rd > 0.01 && (
            <g opacity={bumpHold(rd)}>
              <line x1={hitP.x - off} y1={hitP.y - off - 70} x2={hitP.x - off} y2={lerp(hitP.y - off - 70, hitP.y - off - 8, ru)} stroke={INK} strokeWidth={3} />
              <circle cx={hitP.x - off} cy={hitP.y - off - 8} r={9} fill="none" stroke={INK} strokeWidth={2.5} opacity={ru} />
              <line x1={missP.x - off} y1={missP.y - off - 70} x2={missP.x} y2={lerp(missP.y - off - 70, missP.y, clamp01(rd * 1.4 - 0.3))} stroke={INK} strokeWidth={3} />
              <circle cx={missP.x} cy={missP.y} r={8} fill="none" stroke={INK} strokeWidth={2.5} opacity={clamp01(rd * 1.4 - 0.3)} />
              <Label x={RCX} y={340} text="reads merge both" size={28} opacity={clamp01(rd * 2)} />
            </g>
          )}
        </g>,
      );
    }
  }

  // 10–11 — one origin, many tabs, a thousand tabs
  {
    const dv = g(scene.drum);
    if (dv > 0.01) {
      const pl = g(scene.pulls);
      const lines: ReactNode[] = [];
      for (let k = 0; k < 18; k++) {
        const c = BOOT_PROFILE[k * 5];
        const q = cellAt(p, c);
        lines.push(<line key={k} x1={q.x} y1={q.y} x2={lerp(q.x, DRUM1.x - 30, pl)} y2={lerp(q.y, DRUM1.y + 10, pl)} stroke={HOT} strokeWidth={1.2} strokeOpacity={0.55 * (1 - g(scene.crowd))} />);
      }
      add(<g key="pulls">{lines}</g>);
      add(<Drum key="drum1" uid={UID} x={DRUM1.x} y={DRUM1.y} r={50} h={64} opacity={dv} label={undefined} />);
      add(<Label key="drumN" x={DRUM1.x} y={DRUM1.y + 92} text="bucket + CDN" size={28} color={SOFT} opacity={g(scene.drumName) * (1 - g(scene.crowd))} />);
      add(<Label key="drumN2" x={DRUM1.x} y={DRUM1.y - 58} text={g(scene.cdn) > 0.5 ? 'origin bucket' : 'bucket'} size={28} color={SOFT} opacity={g(scene.drumName) * g(scene.crowd)} />);
      const cd = g(scene.cdn) * g(scene.crowd);
      if (cd > 0.01) {
        const ms = g(scene.miss);
        add(
          <g key="cdn" opacity={cd}>
            <rect x={720} y={CDN_Y} width={lerp(0, 450, cd)} height={36} rx={18} fill="#0f2730" stroke={TAB_LIT} strokeWidth={2} />
            <Label x={945} y={CDN_Y + 26} text="CDN cache: answers repeats" size={22} color={TAB_LIT} opacity={clamp01(cd * 2 - 1)} />
            <path d={`M${DRUM1.x},${DRUM1.y + 50} L${DRUM1.x},${CDN_Y}`} stroke={HOT_LIT} strokeWidth={3} strokeDasharray="6 6" opacity={ms} />
            <Label x={DRUM1.x - 14} y={CDN_Y - 14} text="misses only" size={24} color={HOT_LIT} anchor="end" opacity={ms} />
          </g>,
        );
      }
      add(<Label key="or1" x={DRUM1.x - 70} y={DRUM1.y + 10} text="One origin" size={32} anchor="end" opacity={g(scene.origin1) * (1 - g(scene.crowd))} />);
    }
    const tb = g(scene.tabs);
    if (tb > 0.01) {
      const cr = g(scene.crowd);
      const nodes: ReactNode[] = [];
      for (let k = 0; k < 5; k++) {
        const x = 720 + k * 100;
        const y = 380;
        nodes.push(
          <g key={k} opacity={tb * (1 - cr)}>
            <line x1={x + 35} y1={y - 6} x2={lerp(x + 35, DRUM1.x, 0.55)} y2={lerp(y - 6, DRUM1.y + 50, 0.55)} stroke={TAB_LIT} strokeWidth={1.5} strokeOpacity={0.6} />
            <TabFrame uid={UID} x={x} y={y} w={70} h={50} bar={14} />
          </g>,
        );
      }
      add(<g key="tabs">{nodes}</g>);
      add(<Label key="many" x={960} y={480} text="Many tabs" size={32} opacity={tb * (1 - cr)} />);
    }
    const dv2 = g(scene.delV);
    if (dv2 > 0.01) {
      add(<Label key="del" x={690} y={150} text={fmt(g(scene.deliveries))} size={72} weight={700} color={HOT_LIT} opacity={dv2} />);
      add(<Label key="delL" x={690} y={190} text="identical requests" size={26} color={SOFT} opacity={dv2} />);
      add(<Label key="tx" x={960} y={530} text="1,000 tabs × 100 chunks" size={30} opacity={dv2} />);
    }
    const bv = g(scene.billV);
    if (bv > 0.01) {
      const b = g(scene.bill);
      add(
        <g key="bill" opacity={bv}>
          <rect x={1196} y={70} width={30} height={170} rx={6} fill="#1b252e" stroke={SOFT} strokeWidth={1.5} />
          <rect x={1200} y={74 + 162 * (1 - Math.floor(b * 8) / 8)} width={22} height={(162 * Math.floor(b * 8)) / 8} rx={4} fill={TROUBLE} />
          <Label x={1211} y={274} text="bill" size={26} color={TROUBLE} />
        </g>,
      );
    }
  }

  // 12 — the chunk store already is a torrent
  {
    const tv = g(scene.torrent);
    if (tv > 0.01) {
      const tx = 1030;
      const ty = 300;
      const tw = gw;
      const th = gh;
      const lst = g(scene.list);
      const rows = [
        { t: 'Fixed-size pieces', u: g(scene.t1) },
        { t: 'Named by hash', u: g(scene.t2) },
        { t: 'Listed in order', u: g(scene.t3) },
      ];
      const slide = 1 - tv;
      add(
        <g key="torrent">
          <g opacity={tv} transform={`translate(${-slide * 0},0)`}>
            <rect x={tx - tw / 2} y={ty - th / 2} width={tw} height={th} rx={4} fill={`url(#${UID}-tgrid)`} stroke={rgba(PEER_LIT, 0.6)} strokeWidth={1.5} />
            <Label x={tx} y={ty - th / 2 - 22} text="a torrent" size={32} color={PEER_LIT} opacity={g(scene.torName)} />
            <Label x={tx} y={ty + 10} text="?" size={72} color={PEER_LIT} opacity={1 - g(scene.torName)} />
            <Tag x={tx} y={ty - th / 2 - 74} text="BitTorrent v2: a close analogy" color={PEER_LIT} opacity={g(scene.isTorrent)} />
          </g>
          <Label x={p.x} y={p.y - gh / 2 - 22} text="our chunks" size={32} color={SOFT} opacity={tv * lst} />
          {rows.map((r, k) => (
            <g key={k} opacity={lst * clamp01(r.u * 2)}>
              <Label x={640} y={220 + k * 62} text={r.t} size={28} />
              <Tick x={p.x + gw / 2 + 26} y={210 + k * 62} s={0.7} p={r.u} />
              <Tick x={tx - tw / 2 - 26} y={210 + k * 62} s={0.7} p={r.u} />
            </g>
          ))}
          <g opacity={g(scene.sha) * lst}>
            <path d={`M${p.x},${p.y + gh / 2 + 14} v26 H${tx} v-26`} fill="none" stroke={TAB_LIT} strokeWidth={2.5} />
            <Label x={640} y={p.y + gh / 2 + 76} text="Both hash with SHA-256" size={32} color={TAB_LIT} />
          </g>
        </g>,
      );
    }
  }

  // 13–20 — the tailnet ring
  const ringP = g(scene.ring);
  const rf = g(scene.ringFade) * g(scene.after20);
  if (ringP > 0.01 && rf > 0.01) {
    const pv = g(scene.peers);
    const night = g(scene.night);
    const busy = g(scene.busy);
    const tabPos = onRing(rp, TAB_ANGLE);
    const seedV = g(scene.seed);
    const seedPos = onRing(rp, SEED_ANGLE);
    const ringNodes: ReactNode[] = [];
    // ring
    ringNodes.push(
      <ellipse key="ring" cx={rp.x} cy={rp.y} rx={RX * rp.s} ry={RY * rp.s} fill="none" stroke={PEER} strokeWidth={3} strokeOpacity={0.75} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ringP} />,
    );
    ringNodes.push(<Label key="tn" x={rp.x} y={rp.y - RY * rp.s - 20} text="tailnet" size={30} color={PEER_LIT} opacity={clamp01(ringP * 2 - 1)} />);
    // links between neighbours
    if (pv > 0.01) {
      const pts = PEERS.map((q) => onRing(rp, q.a));
      // strangers, kept outside
      const st = g(scene.strangers);
      const bn = g(scene.bounce);
      const sv = st <= 0 ? 0 : st < 1 ? st : st < 3 ? 1 : 1 - (st - 3);
      const inward = st < 2 ? clamp01(st - 1) : st < 3 ? 1 - (st - 2) : 0;
      const push = Math.max(bump(inward), bump(bn));
      const gateV = g(scene.gate);
      const showS = Math.max(sv, gateV * clamp01(bn * 3) * (1 - clamp01(bn * 2 - 1.2)));
      STRANGERS.forEach((q, k) => {
        if (showS <= 0.01) return;
        const toward = { x: lerp(q.x, rp.x, 0.22 * push), y: lerp(q.y, rp.y, 0.22 * push) };
        ringNodes.push(
          <g key={`st${k}`} opacity={showS}>
            <circle cx={toward.x} cy={toward.y} r={13} fill="#3a424b" stroke="#6a737d" strokeWidth={1.5} />
            {push > 0.6 && <Cross x={toward.x} y={toward.y - 30} s={0.5} p={1} opacity={push} />}
          </g>,
        );
      });
      add(
        <Label key="strL" x={150} y={500} text="strangers: shut out" size={24} color={DIM} anchor="start" opacity={sv * (1 - gateV)} />,
      );
      pts.forEach((q, k) => {
        const def = PEERS[k];
        const dark = night;
        const ang = (def.a * Math.PI) / 180;
        const out = { x: Math.cos(ang), y: Math.sin(ang) };
        const anchor = out.x > 0.3 ? 'start' : out.x < -0.3 ? 'end' : 'middle';
        const lx = q.x + out.x * 30;
        const ly = q.y + out.y * 34 + 8;
        const evilU = k === 6 ? g(scene.evil) : 0;
        const isEvil = evilU > 0 && evilU < 1;
        ringNodes.push(
          <g key={`p${k}`} opacity={pv}>
            <Node uid={UID} x={q.x} y={q.y} r={14 * Math.max(0.8, rp.s)} kind={dark > 0.5 ? 'off' : 'peer'} />
            {isEvil && <circle cx={q.x} cy={q.y} r={20} fill="none" stroke={TROUBLE} strokeWidth={3} />}
            {def.name && <Label x={lx} y={ly} text={def.name} size={24} color={SOFT} anchor={anchor} opacity={g(scene.names)} />}
            {g(scene.bits) > 0.01 && (
              <g opacity={g(scene.bits)}>
                {BITS[k].map((b, j) => (
                  <rect key={j} x={q.x - out.x * 44 - 28 + j * 7} y={q.y - out.y * 34 - 4} width={6} height={8} fill={b ? PEER_LIT : '#2a333b'} />
                ))}
              </g>
            )}
            {busy > 0.01 && <circle cx={q.x} cy={q.y} r={14 + 10 * ((t * 1.5 + k * 0.37) % 1)} fill="none" stroke={PEER_LIT} strokeWidth={2} opacity={busy * (1 - ((t * 1.5 + k * 0.37) % 1))} />}
          </g>,
        );
      });
      ringNodes.push(<Tag key="mn" x={140} y={116} text="made-up names" color={SOFT} opacity={g(scene.names)} />);
      // your tab on the ring
      const ver = g(scene.verified);
      ringNodes.push(<Node key="tab" uid={UID} x={tabPos.x} y={tabPos.y} r={18 * Math.max(0.8, rp.s)} kind="tab" opacity={pv} ring={ver} />);
      ringNodes.push(<Label key="tabL" x={tabPos.x - 30} y={tabPos.y + 36} text="your tab" size={26} color={TAB_LIT} anchor="end" opacity={pv} />);
      // the nearest teammate hands over a chunk
      const nr = g(scene.nearest);
      if (nr > 0.01 && nr < 1) {
        const from = pts[6];
        add(
          <rect key="nr" x={lerp(from.x, tabPos.x, smooth(nr)) - 7} y={lerp(from.y, tabPos.y, smooth(nr)) - 7} width={14} height={14} fill={HOT} />,
        );
      }
      if (nr > 0.01) ringNodes.push(<line key="nrl" x1={pts[6].x} y1={pts[6].y} x2={tabPos.x} y2={tabPos.y} stroke={HOT} strokeWidth={3} opacity={nr * (1 - seedV)} />);
    }
    // the bucket, far away, then on the ring as the web seed
    const far = g(scene.farDrum);
    if (far > 0.01 || seedV > 0.01) {
      const farP = { x: 1170, y: 110 };
      const dp = { x: lerp(farP.x, seedPos.x, seedV), y: lerp(farP.y, seedPos.y, seedV) };
      const sc = lerp(0.55, 0.8 * Math.max(0.7, rp.s), seedV);
      ringNodes.push(
        <g key="seedline" opacity={far * (1 - seedV)}>
          <line x1={tabPos.x} y1={tabPos.y} x2={farP.x} y2={farP.y} stroke={BUCKET} strokeWidth={1.5} strokeDasharray="6 8" />
          <Label x={farP.x - 46} y={farP.y + 8} text="distant origin" size={22} color={DIM} anchor="end" />
        </g>,
      );
      ringNodes.push(<Drum key="seed" uid={UID} x={dp.x} y={dp.y} r={44 * sc} h={56 * sc} opacity={Math.max(far, seedV) * (1 - g(scene.r2))} glow={g(scene.today) * night} />);
      const lr = g(scene.lastResort);
      ringNodes.push(<Label key="ws" x={dp.x + 40} y={dp.y - 30} text="web seed" size={28} color={SOFT} anchor="start" opacity={seedV * (1 - g(scene.r2))} />);
      ringNodes.push(<Label key="lr" x={dp.x + 40} y={dp.y + 2} text="peer of last resort" size={24} color={DIM} anchor="start" opacity={lr} />);
      const td = g(scene.today);
      if (td > 0.01) {
        ringNodes.push(<line key="td" x1={tabPos.x} y1={tabPos.y} x2={lerp(tabPos.x, dp.x, td)} y2={lerp(tabPos.y, dp.y, td)} stroke={TAB_LIT} strokeWidth={3} opacity={night} />);
      }
    }
    const nt = g(scene.night);
    if (nt > 0.01) {
      ringNodes.push(
        <g key="clock" opacity={nt}>
          <circle cx={1130} cy={420} r={46} fill="#10161d" stroke={SOFT} strokeWidth={3} />
          <line x1={1130} y1={420} x2={1130 + 26} y2={420} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <line x1={1130} y1={420} x2={1130} y2={386} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <Label x={1130} y={500} text="3:00 AM" size={30} />
        </g>,
      );
    }
    ringNodes.push(<Label key="acc1" x={1110} y={250} text="accelerator," size={30} color={PEER_LIT} opacity={g(scene.accel)} />);
    ringNodes.push(<Label key="acc2" x={1110} y={288} text="never a dependency" size={30} color={PEER_LIT} opacity={g(scene.accel)} />);
    add(<g key="ringg" opacity={rf}>{ringNodes}</g>);
  }
  add(<Tag key="design" x={140} y={70} text="Design, not built yet" color={HOT} opacity={g(scene.design) * rf} />);

  // 15 — R2 and S3
  {
    const r2 = g(scene.r2);
    const s3 = g(scene.s3);
    if (r2 > 0.01 || s3 > 0.01) {
      const R = { x: 1000, y: 170 };
      const S = { x: 1000, y: 400 };
      const sm = g(scene.sameMan);
      const fl = g(scene.seedFlow);
      const parts2: ReactNode[] = [];
      const target = { x: p.x + (COLS * o.c) / 2, y: p.y };
      for (let k = 0; k < 18; k++) {
        const u = (t * 0.5 + k / 18) % 1;
        const vis2 = k / 18 < fl ? 1 : 0;
        if (!vis2) continue;
        parts2.push(<rect key={k} x={lerp(R.x - 40, target.x, u) - 4} y={lerp(R.y + 10, target.y - 20, u) - 4 + Math.sin(k * 2.1) * 8} width={8} height={8} fill={HOT} opacity={Math.sin(u * Math.PI)} />);
      }
      add(
        <g key="r2s3">
          <Drum uid={UID} x={R.x} y={R.y} r={44} h={56} opacity={r2} />
          <Label x={R.x + 64} y={R.y + 10} text="R2" size={36} weight={700} anchor="start" opacity={r2} />
          <Drum uid={UID} x={S.x} y={S.y} r={44} h={56} opacity={s3} glow={g(scene.cold) * 0.6} />
          <Label x={S.x + 64} y={S.y + 10} text="S3" size={36} weight={700} anchor="start" opacity={s3} />
          <path d={`M${R.x - 44},${R.y + 20} Q${(R.x + target.x) / 2},${R.y + 40} ${target.x + 6},${target.y - 6}`} fill="none" stroke={SOFT} strokeWidth={1.5} strokeDasharray="5 6" pathLength={1} opacity={sm * 0.7} />
          <path d={`M${S.x - 44},${S.y - 10} Q${(S.x + target.x) / 2},${S.y - 30} ${target.x + 6},${target.y + 6}`} fill="none" stroke={SOFT} strokeWidth={1.5} strokeDasharray="5 6" opacity={sm * 0.7} />
          <Label x={(R.x + target.x) / 2 + 20} y={(R.y + S.y) / 2 + 10} text="same manifest" size={24} color={SOFT} opacity={sm * (1 - g(scene.busier))} />
          {parts2}
          <Tag x={R.x + 150} y={R.y + 50} text="no egress fee" color={RIGHT} opacity={g(scene.egress)} />
          <Label x={R.x + 150} y={R.y + 92} text="bytes leaving: free" size={22} color={SOFT} opacity={g(scene.leave)} />
          <Tag x={S.x + 130} y={S.y + 50} text="cheaper tiers" color={RIGHT} opacity={g(scene.cold)} />
          <Tag x={S.x + 130} y={S.y + 92} text="fee per read" color={TROUBLE} opacity={g(scene.perRead)} />
          <Label x={S.x} y={S.y - 66} text="quiet seed: cheaper tiers fit" size={26} color={PEER_LIT} opacity={g(scene.busier)} />
        </g>,
      );
    }
  }

  // 16 — the critical read jumps the queue; first answer wins
  {
    const qv = g(scene.queue);
    const cr = g(scene.crit);
    const cpos = cellAt(p, CRIT);
    if (qv > 0.01) {
      const jp = g(scene.jump);
      const QX = 1130;
      const items: ReactNode[] = [];
      for (let k = 0; k < 6; k++) {
        const y = 170 + (k + jp) * 50;
        items.push(<rect key={k} x={QX - 18} y={y - 18} width={36} height={36} rx={4} fill="#2a333b" stroke="#4a5560" strokeWidth={1.5} />);
      }
      const cy0 = 170 + 6 * 50;
      const cyJ = lerp(cy0, 170, jp);
      const cxJ = QX + Math.sin(jp * Math.PI) * 70;
      add(
        <g key="queue" opacity={qv}>
          <Label x={QX} y={130} text="queue" size={28} color={SOFT} />
          {items}
          <g opacity={clamp01(cr * 2)}>
            <Glow uid={UID} kind="gTrouble" x={cxJ} y={cyJ} r={40} opacity={0.8} />
            <rect x={cxJ - 18} y={cyJ - 18} width={36} height={36} rx={4} fill="#ff7a45" />
          </g>
          <Label x={QX - 34} y={178} text="critical" size={28} color="#ff9a6a" anchor="end" opacity={g(scene.critL)} />
        </g>,
      );
    }
    const fan = g(scene.fan);
    if (fan > 0.01 && qv > 0.01) {
      const tabPos = onRing(rp, TAB_ANGLE);
      const srcs = [onRing(rp, PEERS[6].a), onRing(rp, PEERS[1].a), onRing(rp, PEERS[3].a), onRing(rp, SEED_ANGLE)];
      const w = g(scene.win);
      add(
        <g key="fan" opacity={qv}>
          {srcs.map((q, k) => (
            <line key={k} x1={tabPos.x} y1={tabPos.y} x2={lerp(tabPos.x, q.x, fan)} y2={lerp(tabPos.y, q.y, fan)} stroke={k === 0 ? mix('#ff9a6a', TAB_LIT, w) : '#ff9a6a'} strokeWidth={k === 0 ? lerp(2, 4, w) : 2} opacity={k === 0 ? 1 : 1 - w * 0.9} />
          ))}
          {w > 0.01 && <rect x={lerp(srcs[0].x, tabPos.x, w) - 7} y={lerp(srcs[0].y, tabPos.y, w) - 7} width={14} height={14} fill={TAB_LIT} />}
          <Label x={tabPos.x - 30} y={tabPos.y - 30} text="first answer wins" size={26} color={TAB_LIT} anchor="end" opacity={w} />
        </g>,
      );
    }
    if (cr > 0.01 && qv < 0.99) {
      add(<line key="critline" x1={cpos.x} y1={cpos.y} x2={cpos.x} y2={cpos.y} stroke="none" />);
    }
  }

  // 17 — prefetch, cancellable
  {
    const cv = g(scene.cancelV);
    if (cv > 0.01) {
      const pre = g(scene.pre);
      const can = g(scene.cancel);
      const fillW = 220 * Math.min(pre, can > 0 ? 0.55 : 1);
      add(
        <g key="pre" opacity={cv}>
          <Label x={1100} y={330} text="Prefetch: nearby" size={28} color="#8fd9e6" opacity={g(scene.preL)} />
          <Label x={1100} y={364} text="+ boot chunks" size={28} color="#8fd9e6" opacity={g(scene.preL)} />
          <rect x={990} y={392} width={220} height={18} rx={9} fill="#1b252e" />
          <rect x={990} y={392} width={fillW} height={18} rx={9} fill="#8fd9e6" />
          {can > 0.01 && (
            <g opacity={can}>
              <polygon points={octagon(990 + 220 * 0.55 + 22, 401, 20)} fill={TROUBLE} />
              <rect x={990 + 220 * 0.55 + 12} y={398} width={20} height={6} fill="#fff" />
              <Label x={1100} y={456} text="cancelled when" size={26} color={SOFT} />
              <Label x={1100} y={488} text="a read arrives" size={26} color={SOFT} />
            </g>
          )}
        </g>,
      );
    }
  }

  // 18 — availability heat map
  {
    const hl = g(scene.heatL);
    if (hl > 0.01) {
      add(<Tag key="ex8" x={1060} y={170} text="an example: 8 peers" color={SOFT} opacity={hl} />);
      add(<Label key="br8" x={1060} y={250} text="Bright = everyone" size={30} color={HOT_LIT} opacity={hl} />);
      add(<Label key="br8b" x={1060} y={286} text="has it" size={30} color={HOT_LIT} opacity={hl} />);
      add(<Label key="hm" x={1060} y={340} text="a crowd-sourced heat map" size={24} color={SOFT} opacity={g(scene.hm)} />);
      const bk = g(scene.back);
      if (bk > 0.01) {
        const from = cellAt(p, 90);
        add(
          <g key="back">
            <path d={`M${from.x + 10},${from.y} C 880,${from.y} 880,${from.y} 880,300 L880,420 Q880,440 905,440`} fill="none" stroke={HOT_LIT} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - bk} />
            <Label x={1070} y={452} text="prefetch these" size={34} weight={700} color={HOT_LIT} opacity={clamp01(bk * 2 - 1)} />
          </g>,
        );
      }
    }
  }

  // 19 — trust: the gate and the hash check
  {
    const gv = g(scene.gate) * rf;
    if (gv > 0.01) {
      const gp = onRing(rp, 0);
      const tabPos = onRing(rp, TAB_ANGLE);
      const ev = g(scene.evil);
      const from = onRing(rp, PEERS[6].a);
      const hgv = g(scene.hashGate);
      const hg = { x: lerp(tabPos.x, from.x, 0.45), y: lerp(tabPos.y, from.y, 0.45) };
      const u = clamp01(ev / 0.7);
      const drop = clamp01((ev - 0.7) / 0.3);
      const cx = lerp(from.x, hg.x, smooth(u));
      const cy = lerp(from.y, hg.y, smooth(u)) + drop * 60;
      add(
        <g key="gate" opacity={gv}>
          <rect x={gp.x - 12} y={gp.y - 34} width={24} height={68} rx={6} fill="#1b252e" stroke={PEER_LIT} strokeWidth={3} />
          <KeyIcon x={gp.x + 40} y={gp.y} s={0.8} color={PEER_LIT} />
          <Label x={gp.x + 20} y={gp.y + 70} text="only your devices" size={26} color={PEER_LIT} anchor="start" opacity={1 - g(scene.hashGate)} />
          <Label x={gp.x + 30} y={gp.y - 76} text="no trackers," size={26} color={SOFT} anchor="start" opacity={g(scene.noTrack)} />
          <Label x={gp.x + 30} y={gp.y - 44} text="no strangers" size={26} color={SOFT} anchor="start" opacity={g(scene.noTrack)} />
          {hgv > 0.01 && (
            <g opacity={hgv}>
              <circle cx={hg.x} cy={hg.y} r={24} fill="#0e1a20" stroke={TAB_LIT} strokeWidth={3} />
              <Label x={hg.x} y={hg.y + 7} text="#" size={24} color={TAB_LIT} font={mono} />
              <Label x={tabPos.x - 40} y={tabPos.y - 40} text="every chunk hashed" size={24} color={TAB_LIT} anchor="end" />
            </g>
          )}
          {ev > 0.01 && ev < 0.999 && <rect x={cx - 8} y={cy - 8} width={16} height={16} fill={u >= 1 ? TROUBLE : HOT} opacity={1 - drop} />}
          <Label x={from.x + 26} y={from.y + 32} text="compromised" size={24} color={TROUBLE} anchor="start" opacity={clamp01(ev * 3)} />
        </g>,
      );
      add(<Label key="clean" x={p.x} y={p.y + 8} text="disk stays clean" size={30} color={RIGHT} opacity={g(scene.clean) * rf} />);
    }
  }

  // 20 — every reader is a mirror
  {
    const vv = g(scene.verified) * rf;
    if (vv > 0.01) {
      const tabPos = onRing(rp, TAB_ANGLE);
      const hd = g(scene.hundred);
      const mr = g(scene.mirrors);
      const block = { x: tabPos.x - 170, y: tabPos.y - 70 };
      const cells: ReactNode[] = [];
      for (let k = 0; k < 100; k++) {
        const u = clamp01(hd * 1.5 - (k / 100) * 0.5);
        cells.push(<rect key={k} x={lerp(tabPos.x, block.x + (k % 10) * 6, u)} y={lerp(tabPos.y, block.y + Math.floor(k / 10) * 6, u)} width={5} height={5} fill={HOT} opacity={u} />);
      }
      const NEW = [
        { x: 160, y: 140 },
        { x: 140, y: 330 },
        { x: 1150, y: 470 },
      ];
      add(
        <g key="mirror" opacity={vv}>
          <Label x={tabPos.x - 40} y={tabPos.y + 70} text="verified = can serve" size={26} color={TAB_LIT} anchor="end" />
          {cells}
          <Label x={block.x + 30} y={block.y - 16} text="100 pieces" size={24} color={HOT_LIT} />
          {NEW.map((q, k) => {
            const u = clamp01(mr * 3 - k);
            if (u <= 0) return null;
            const fl = clamp01(u * 1.6);
            return (
              <g key={k}>
                <line x1={tabPos.x} y1={tabPos.y} x2={lerp(tabPos.x, q.x, fl)} y2={lerp(tabPos.y, q.y, fl)} stroke={HOT} strokeWidth={2} strokeOpacity={0.7} />
                <Node uid={UID} x={q.x} y={q.y} r={14} kind="tab" opacity={clamp01(u * 3)} ring={clamp01(u * 2 - 1)} />
              </g>
            );
          })}
          <Label x={1090} y={200} text="Every reader" size={32} color={TAB_LIT} opacity={g(scene.mirrorL)} />
          <Label x={1090} y={240} text="is a mirror" size={32} color={TAB_LIT} opacity={g(scene.mirrorL)} />
        </g>,
      );
    }
  }

  // 21 — one manifest, two roads
  {
    const fl = g(scene.finalLogin);
    const pct = g(scene.pct);
    if (pct > 0.01) {
      add(<Label key="h100" x={p.x} y={p.y - gh / 2 - 26} text="100 chunks boot it" size={34} color={HOT_LIT} opacity={pct} />);
    }
    if (fl > 0.01) add(<Terminal key="fl" x={p.x - 110} y={p.y + gh / 2 + 18} w={220} h={56} lines={['login: ']} cursor={Math.floor(t * 2) % 2} opacity={fl} />);
    const rd = g(scene.road);
    if (rd > 0.01) {
      const sx = p.x + gw / 2 + 12;
      const sy = p.y;
      const B = { x: 1090, y: 170 };
      const T = { x: 1090, y: 420 };
      const rb = g(scene.roadB);
      const rt = g(scene.roadT);
      const mini = [0, 1, 2, 3, 4].map((k) => ({ x: T.x + 70 * Math.cos((k / 5) * Math.PI * 2 - 1.2), y: T.y + 44 * Math.sin((k / 5) * Math.PI * 2 - 1.2) }));
      add(
        <g key="roads">
          <line x1={sx} y1={sy} x2={lerp(sx, 830, rd)} y2={sy} stroke={SOFT} strokeWidth={4} />
          <Label x={(sx + 830) / 2 + 10} y={sy - 18} text="one manifest" size={26} color={SOFT} opacity={clamp01(rd * 2 - 0.6)} />
          <path d={`M830,${sy} C900,${sy} 920,${B.y + 20} ${B.x - 60},${B.y + 10}`} fill="none" stroke={BUCKET} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - rb} />
          <path d={`M830,${sy} C900,${sy} 920,${T.y} ${T.x - 90},${T.y}`} fill="none" stroke={PEER} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - rt} />
          <Drum uid={UID} x={B.x} y={B.y} r={40} h={50} opacity={rb} label="bucket" size={28} />
          <g opacity={rt}>
            <ellipse cx={T.x} cy={T.y} rx={70} ry={44} fill="none" stroke={PEER} strokeWidth={2.5} />
            {mini.map((q, k) => (
              <Node key={k} uid={UID} x={q.x} y={q.y} r={10} kind="peer" />
            ))}
            <Label x={T.x} y={T.y + 86} text="tailnet" size={28} color={PEER_LIT} />
            <Tag x={T.x} y={T.y - 74} text="Design, not built yet" color={HOT} />
          </g>
        </g>,
      );
    }
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-slab`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#1a242e" />
          <stop offset="1" stopColor="#0e151c" />
        </linearGradient>
        <pattern id={`${UID}-tgrid`} width={o.c} height={o.c} patternUnits="userSpaceOnUse">
          <rect x={0.6} y={0.6} width={o.c - 1.2} height={o.c - 1.2} fill={rgba(PEER, 0.55)} />
        </pattern>
      </defs>
      <StageLight uid={UID} x={p.x} y={p.y} rx={520 * Math.max(0.6, p.s)} ry={340 * Math.max(0.6, p.s)} />
      <Slab x={o.x0} y={o.y0} w={gw} h={gh} opacity={g(scene.rise)} />
      <CanvasLayer state={s} draw={drawScene} />
      {(() => {
        const c = g(scene.cut);
        if (c <= 0 || c >= 0.45) return null;
        const kx = o.x0 + gw * clamp01(c * 3);
        return <line x1={kx} x2={kx} y1={o.y0 - 14} y2={o.y0 + gh + 14} stroke={TAB_LIT} strokeWidth={3} opacity={bump(c / 0.45)} />;
      })()}
      {parts}
    </g>
  );
}

/** The disk's body: a dark slab with thickness and a rim of light, so the grid reads as an object. */
function Slab({ x, y, w, h, opacity }: { x: number; y: number; w: number; h: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const pad = Math.max(4, w * 0.012);
  const depth = Math.max(5, w * 0.018);
  return (
    <g opacity={opacity}>
      <rect x={x - pad + depth * 0.6} y={y - pad + depth * 1.4} width={w + pad * 2} height={h + pad * 2} rx={pad * 1.4} fill="#03060a" opacity={0.7} />
      <rect x={x - pad} y={y - pad + depth} width={w + pad * 2} height={h + pad * 2} rx={pad * 1.4} fill="#0c1218" />
      <rect x={x - pad} y={y - pad} width={w + pad * 2} height={h + pad * 2} rx={pad * 1.4} fill={`url(#${UID}-slab)`} stroke="rgba(200,220,240,0.16)" strokeWidth={1.2} />
      <line x1={x - pad + 8} x2={x + w + pad - 8} y1={y - pad + 0.8} y2={y - pad + 0.8} stroke="rgba(220,235,255,0.35)" strokeWidth={1.2} />
    </g>
  );
}

function bumpHold(u: number) {
  return clamp01(u * 3);
}
function octagon(cx: number, cy: number, r: number) {
  return Array.from({ length: 8 }, (_, k) => {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(' ');
}

export const vizScene = () => scene;
