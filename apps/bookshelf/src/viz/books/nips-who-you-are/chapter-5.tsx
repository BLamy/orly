// Who You Are, chapter 5: NIP-39. The key's claims go out to public posts on other sites; each post carries the
// key's npub and points straight back; any client checks by comparing bytes; a deleted post goes quiet; five coats;
// whoever holds the private key can sign as you.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  Arrow,
  BAD,
  BLUE,
  Card,
  CastDefs,
  Coats,
  Cross,
  DIM,
  Drift,
  Example,
  GOLD,
  GOOD,
  GREEN,
  GREY,
  INK,
  KEY,
  KEY_RIM,
  KeyBar,
  MONO,
  NIGHT,
  NPUB_SHORT,
  ORANGE,
  PAPER_DIM,
  PAPER_INK,
  Padlock,
  Person,
  T,
  TEAL,
  Tick,
  UI,
  bump,
  clamp,
  keyBox,
  lerp,
  mix,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const v = voice;
const ID = 'nips-who-you-are-5';

// ───────────── NIP-39's example claims ─────────────
const POSTS = [
  { plat: 'github', kind: ' gist', name: 'github:semisol', proof: '9721ce4e…', id: '9721ce4ee4fc…' },
  { plat: 'twitter', kind: ' tweet', name: 'twitter:semisol_public', proof: '16193584…', id: '1619358434134196225' },
  { plat: 'mastodon', kind: ' post', name: 'mastodon:…/@semisol', proof: '10977506…', id: '109775066355589974' },
];
// ───────────── layout ─────────────
const KEY_P = { x: 185, y: 300, s: 0.62 };
const KEY_C = { x: 640, y: 310, s: 0.7 };
const BOX = { x: 850, w: 340, h: 100 };
const boxTop = (i: number) => 100 + i * 130;
const CARD = { x: 395, y: 118, w: 445, h: 300 };
const rowY = (i: number) => CARD.y + 130 + i * 52;
const RCH = 11.4; // advance of the 20px mono in the card rows
const CARD2 = { x: 430, y: 140, w: 410, h: 270 };
const MCH = 0.565; // advance of the mono font, per px of size
const BAND = 28;
const GAP = 8;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const life = ch('life');
  const keyPop = ch('keyPop');
  const boxes = ch('boxes');
  const keyGlow = ch('keyGlow');
  const ask = ch('ask');
  const nip = ch('nip');
  const card = ch('card');
  const gloss0 = ch('gloss0');
  const ghost = ch('ghost');
  const ghostX = ch('ghostX');
  const num = ch('num');
  const zoom = ch('zoom');
  const split = ch('split');
  const platLbl = ch('platLbl');
  const colon = ch('colon');
  const proofLbl = ch('proofLbl');
  const toPost = ch('toPost');
  const id0 = ch('id0');
  const gist = ch('gist');
  const id1 = ch('id1');
  const id2 = ch('id2');
  const l1Out = ch('l1Out');
  const shrink = ch('shrink');
  const snip = ch('snip');
  const same = ch('same');
  const big = ch('big');
  const claim = ch('claim');
  const back = ch('back');
  const l2Out = ch('l2Out');
  const ref = ch('ref');
  const refX = ch('refX');
  const refUp = ch('refUp');
  const client = ch('client');
  const fetch = ch('fetch');
  const fly = ch('fly');
  const read = ch('read');
  const decode = ch('decode');
  const compare = ch('compare');
  const t0 = ch('t0');
  const t1 = ch('t1');
  const t2 = ch('t2');
  const three = ch('three');
  const earned = ch('earned');
  const l3Out = ch('l3Out');
  const clocks = ch('clocks');
  const crack = ch('crack');
  const fall = ch('fall');
  const quiet = ch('quiet');
  const strike = ch('strike');
  const chip = ch('chip');
  const wit = ch('wit');
  const notId = ch('notId');
  const l4Out = ch('l4Out');
  const center = ch('center');
  const empties = ch('empties');
  const c1 = ch('c1');
  const c2 = ch('c2');
  const c3 = ch('c3');
  const c4 = ch('c4');
  const c5 = ch('c5');
  const five = ch('five');
  const layers = ch('layers');
  const flick = ch('flick');
  const tealHold = ch('tealHold');
  const change = ch('change');
  const move = ch('move');
  const die = ch('die');
  const lock = ch('lock');
  const thief = ch('thief');
  const reach = ch('reach');
  const forged = ch('forged');
  const guard = ch('guard');
  const restore = ch('restore');
  const title = ch('title');
  const sub = ch('sub');
  const coatPulse = ch('coatPulse');
  const thiefOut = ch('thiefOut');

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — how does this key prove it is you elsewhere? NIP-39: i tags, in their own event, kind 10011.
  tl.tween(keyPop, 1, { at: 0, dur: 0.6, ease: ease.pop });
  tl.tween(boxes, 3, { at: v.on(0, 'question') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(keyGlow, 1, { at: v.on(0, 'this key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ask, 1, { at: v.on(0, 'prove') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(nip, 1, { at: v.on(0, 'nip') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(card, 1, { at: v.on(0, 'i tags') - 0.12, dur: 0.8, ease: ease.move });
  tl.tween(gloss0, 1, { at: v.on(0, 'tags') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: v.on(0, 'in their own') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghostX, 1, { at: v.on(0, 'own') - 0.1, dur: 0.4, ease: ease.draw });
  tl.tween(num, 1, { at: v.on(0, 'ten thousand') - 0.12, dur: 0.5, ease: ease.pop });

  // 1 — two strings: platform:name and a proof, the id of a public post. A gist, a tweet, a mastodon post.
  tl.tween(zoom, 1, { at: v.on(1, 'each claim') - 0.12, dur: 0.8, ease: ease.move });
  tl.tween(split, 1, { at: v.on(1, 'two strings') - 0.12, dur: 0.7, ease: ease.move });
  tl.tween(platLbl, 1, { at: v.on(1, 'platform') - 0.12, dur: 0.5, ease: ease.enter });
  tl.tween(colon, 1, { at: v.on(1, 'colon') - 0.12, dur: 0.5, ease: ease.pop });
  tl.tween(proofLbl, 1, { at: v.on(1, 'proof') - 0.12, dur: 0.5, ease: ease.enter });
  tl.tween(toPost, 1, { at: v.on(1, 'the id') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(id0, 1, { at: v.on(1, 'post on that') - 0.12, dur: 0.5, ease: ease.enter });
  tl.tween(gist, 1, { at: v.on(1, 'a gist') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(id1, 1, { at: v.on(1, 'a tweet') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(id2, 1, { at: v.on(1, 'a mastodon') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(l1Out, 1, { at: v.end(1) + 0.3, dur: 0.5, ease: ease.move });

  // 2 — every proof holds the same sentence ending in this key's npub; the claim points out, the proof points back.
  tl.tween(shrink, 1, { at: v.end(1) + 0.35, dur: 0.7, ease: ease.move });
  tl.tween(snip, 3, { at: v.on(2, 'every proof') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(same, 1, { at: v.on(2, 'same') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(big, 1, { at: v.on(2, 'verifying') - 0.75, dur: 0.75, ease: ease.move });
  tl.tween(claim, 1, { at: v.on(2, 'the claim') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(back, 1, { at: v.on(2, 'the proof') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(l2Out, 1, { at: v.end(2) + 0.1, dur: 0.6, ease: ease.move });

  // 3 — no oracle; any client fetches the gist, reads the npub, compares bytes; three green checks.
  tl.tween(ref, 1, { at: v.on(3, 'no oracle') - 0.12, dur: 0.5, ease: ease.pop });
  tl.tween(refX, 1, { at: v.on(3, 'oracle') + 0.05, dur: 0.4, ease: ease.draw });
  tl.tween(refUp, 1, { at: v.on(3, 'middle') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(client, 1, { at: v.on(3, 'any client') - 0.12, dur: 0.6, ease: ease.move });
  tl.tween(fetch, 1, { at: v.on(3, 'fetch') - 0.1, dur: 0.45, ease: ease.draw });
  tl.tween(fly, 1, { at: v.on(3, 'the gist') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(read, 1, { at: v.on(3, 'read') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(decode, 1, { at: v.on(3, 'n pub') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(compare, 1, { at: v.on(3, 'compare') - 0.12, dur: 0.8, ease: ease.move });
  tl.tween(t0, 1, { at: v.on(3, 'three green') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(t1, 1, { at: v.on(3, 'green') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(t2, 1, { at: v.on(3, 'checks') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(three, 1, { at: v.on(3, 'three green') - 0.12, dur: 0.6, ease: ease.pop });
  tl.tween(earned, 1, { at: v.on(3, 'earned') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(l3Out, 1, { at: v.end(3) + 0.15, dur: 0.6, ease: ease.move });

  // 4 — as durable as their platforms; delete the tweet and the claim goes quiet; witnesses, not the identity.
  tl.tween(clocks, 1, { at: v.on(4, 'durable') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(crack, 1, { at: v.on(4, 'delete') - 0.1, dur: 0.4, ease: ease.draw });
  tl.tween(fall, 1, { at: v.on(4, 'tweet') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(strike, 1, { at: v.on(4, 'tweet') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(quiet, 1, { at: v.on(4, 'goes quiet') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(chip, 1, { at: v.on(4, 'like the') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(wit, 1, { at: v.on(4, 'witnesses') - 0.12, dur: 0.6, ease: ease.enter });
  tl.tween(notId, 1, { at: v.on(4, 'not the') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(l4Out, 1, { at: v.end(4) + 0.2, dur: 0.7, ease: ease.move });

  // 5 — step back: five coats, each on its word; five layers of claims.
  tl.tween(center, 1, { at: v.on(5, 'step back') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(empties, 1, { at: v.on(5, 'count') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c1, 1, { at: v.on(5, 'profile') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c2, 1, { at: v.on(5, 'alphabet') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c3, 1, { at: v.on(5, 'name') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c4, 1, { at: v.on(5, 'graph') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c5, 1, { at: v.on(5, 'witnesses') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(five, 1, { at: v.on(5, 'five') - 0.12, dur: 0.5, ease: ease.pop });
  tl.tween(layers, 1, { at: v.on(5, 'layers') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — all but the alphabet can change, move or die; whoever holds the private key can sign as you; you are your key.
  tl.tween(flick, 1, { at: v.on(6, 'every layer') - 0.1, dur: 0.7, ease: ease.linear });
  tl.tween(tealHold, 1, { at: v.on(6, 'alphabet') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(change, 1, { at: v.on(6, 'change') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(move, 1, { at: v.on(6, 'move') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(die, 1, { at: v.on(6, 'die') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(lock, 1, { at: v.on(6, 'whoever') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(thief, 1, { at: v.on(6, 'private key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(reach, 1, { at: v.on(6, 'behind') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(forged, 1, { at: v.on(6, 'can sign') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(guard, 1, { at: v.on(6, 'guard') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(restore, 1, { at: v.on(6, 'you are') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(title, 1, { at: v.on(6, 'you are') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sub, 1, { at: v.on(6, 'the rest') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(coatPulse, 1, { at: v.on(6, 'coat') - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(thiefOut, 1, { at: v.end(6) + 0.05, dur: 0.6, ease: ease.move });

  return {
    tl, cam, life, keyPop, boxes, keyGlow, ask, nip, card, gloss0, ghost, ghostX, num, zoom, split, platLbl, colon,
    proofLbl, toPost, id0, gist, id1, id2, l1Out, shrink, snip, same, big, claim, back, l2Out, ref, refX, refUp, client,
    fetch, fly, read, decode, compare, t0, t1, t2, three, earned, l3Out, clocks, crack, fall, quiet, strike, chip, wit,
    notId, l4Out, center, empties, c1, c2, c3, c4, c5, five, layers, flick, tealHold, change, move, die, lock, thief,
    reach, forged, guard, restore, title, sub, coatPulse, thiefOut,
  };
}
const scene = buildScene();

const lp = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const mono = (n: number, size: number) => n * MCH * size;

/** the words of a sentence light up as they are said */
function wordO(t: number, at: number) {
  return clamp((t - at + 0.12) / 0.25);
}

function Clock({ x, y, t, o, stop = 0 }: { x: number; y: number; t: number; o: number; stop?: number }) {
  if (o <= 0.005) return null;
  const a = (t * (1 - stop)) * 1.4;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y})`}>
      <circle r={14} fill="none" stroke={DIM} strokeWidth={2.5} />
      <line x1={0} y1={0} x2={Math.sin(a) * 9} y2={-Math.cos(a) * 9} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={0} y1={0} x2={Math.sin(a / 12) * 6} y2={-Math.cos(a / 12) * 6} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

function Laptop({ x, y, s = 1, o = 1, children }: { x: number; y: number; s?: number; o?: number; children?: ReactNode }) {
  if (o <= 0.005 || s <= 0.01) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-92} y={-66} width={184} height={116} rx={10} fill="#10151f" stroke="#c5cbd6" strokeWidth={3.5} />
      <rect x={-82} y={-56} width={164} height={96} rx={5} fill="#1a2232" />
      <path d="M-112,52 L112,52 L124,66 L-124,66 Z" fill="#c5cbd6" opacity={0.85} />
      {children}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K,>(c: ChannelRef<K>) => s.get(c);
  const t = g(scene.life);
  const sheen = ((t % 7) / 7) * 1.8 - 0.4;

  const card = g(scene.card);
  const zoom = g(scene.zoom);
  const split = g(scene.split);
  const l1Out = g(scene.l1Out);
  const shrink = g(scene.shrink);
  const big = g(scene.big);
  const l2Out = g(scene.l2Out);
  const l3Out = g(scene.l3Out);
  const fall = g(scene.fall);
  const strike = g(scene.strike);
  const l4Out = g(scene.l4Out);
  const center = g(scene.center);
  const restore = g(scene.restore);
  const compare = g(scene.compare);
  const decode = g(scene.decode);
  const three = g(scene.three);

  // ── the key: left of the claims, then the centre of the coats ──
  const kx = lerp(KEY_P.x, KEY_C.x, center);
  const ky = lerp(KEY_P.y, KEY_C.y, center);
  const ks = lerp(KEY_P.s, KEY_C.s, center) * (0.85 + 0.15 * g(scene.keyPop));
  const keyLit = compare > 0.6 && l3Out < 1 ? clamp((compare - 0.6) * 2.5) * (1 - l3Out) : 0;

  // ── posts on the right: platform boxes, then posts with ids and the sentence ──
  const boxesU = g(scene.boxes);
  const postsO = 1 - l4Out;
  const ids = [g(scene.id0), g(scene.id1), g(scene.id2)];
  const kinds = [g(scene.gist), g(scene.id1), g(scene.id2)];
  const snips = [0, 1, 2].map((i) => clamp(g(scene.snip) - i));
  const ticks = [g(scene.t0), g(scene.t1), g(scene.t2)];
  const sameHi = (i: number) => bump(clamp(g(scene.same) * 1.6 - i * 0.3));
  const earnHi = bump(g(scene.earned));

  // ── line 0 card ──
  const cardO = clamp(card * 1.6) * (1 - clamp(zoom * 2));
  const cardY = lerp(-340, CARD.y, card);
  const headerGone = zoom > 0;

  // ── line 1: the github row lifts and splits into two strings ──
  const nameW34 = mono(14, 34);
  const proofW34 = mono(9, 34);
  const A0: Pt = [CARD.x + 58, rowY(0)];
  const B0: Pt = [CARD.x + 58 + 14 * RCH + 14, rowY(0)];
  const A1: Pt = [409, 268];
  const B1: Pt = [409 + mono(14, 30) + 22, 268];
  const A2: Pt = [600 - nameW34 / 2, 227];
  const B2: Pt = [600 - proofW34 / 2, 347];
  const A3: Pt = [473, 80];
  const B3: Pt = [679, 80];
  const pieceSize = shrink > 0 ? lerp(34, 22, shrink) : split > 0 ? lerp(30, 34, split) : lerp(20, 30, zoom);
  const posA = shrink > 0 ? lp(A2, A3, shrink) : split > 0 ? lp(A1, A2, split) : lp(A0, A1, zoom);
  const posB = shrink > 0 ? lp(B2, B3, shrink) : split > 0 ? lp(B1, B2, split) : lp(B0, B1, zoom);
  const piecesO = zoom > 0 ? 1 - l2Out : 0;
  const l1O = 1 - l1Out;

  // ── top pills: NIP-39, then kind 10011 detaching from the card header ──
  const nipPos: Pt = lp([615, 72], [520, 72], zoom);
  const kindFrom: Pt = [CARD.x + 140, CARD.y + 50];
  const kindPos: Pt = lp(kindFrom, [690, 72], zoom);
  const kindS = lerp(1.5, 1, zoom);
  const topO = 1 - l1Out;

  // ── line 3 ──
  const refUp = g(scene.refUp);
  const refPos: Pt = lp([615, 240], [470, 100], refUp);
  const refS = lerp(1, 0.5, refUp);
  const refO = clamp(g(scene.ref) * 2) * (1 - l3Out);
  const refLbl: Pt = lp([615, 340], [628, 110], refUp);
  const clientS = g(scene.client) * (1 - three);
  const clientO = clamp(g(scene.client) * 2) * (1 - three) * (1 - l3Out);
  const flyU = g(scene.fly);
  const flyPos: Pt = lp([BOX.x + 20, boxTop(0) + 72], [541, 258], flyU);
  const decPos: Pt = compare > 0 ? lp([615, 420], [KEY_P.x, 405], compare) : lp([615, 255], [615, 420], decode);
  const decS = compare > 0 ? 0.5 : lerp(0.2, 0.5, decode);
  const decO = clamp(decode * 3) * (1 - l3Out);

  // ── line 4 ──
  const countO = clamp(three * 2) * (1 - l4Out);
  const witO = g(scene.wit) * (1 - l4Out);
  const chipU = g(scene.chip);
  const chipPos: Pt = lp([KEY_P.x, KEY_P.y], [615, 440], chipU);
  const chipO = clamp(chipU * 2) * (1 - l4Out);

  // ── coats ──
  const coatsO = center;
  const kb = keyBox(KEY_C.s, 1);
  const flick = bump(g(scene.flick));
  const changeU = g(scene.change) * (1 - restore);
  const moveU = g(scene.move) * (1 - restore);
  const dieU = g(scene.die) * (1 - restore);
  const tealHold = g(scene.tealHold) * (1 - restore);
  const pulse = bump(g(scene.coatPulse));
  const empt = g(scene.empties);
  const thiefO = (1 - g(scene.thiefOut));
  const guard = g(scene.guard);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Drift t={t} color={center > 0.5 ? KEY_RIM : TEAL} />

      {/* ═════ line 0: the question arcs toward the other platforms ═════ */}
      {[0, 1, 2].map((i) => (
        <Arrow
          key={`ask${i}`}
          a={[332, 300]}
          b={[BOX.x - 10, boxTop(i) + 50]}
          p={clamp(g(scene.ask) * 1.4 - i * 0.2)}
          o={1 - clamp(card * 1.5)}
          color={DIM}
          w={3}
          bend={i === 0 ? -50 : i === 2 ? 50 : 0}
          dash="9 9"
        />
      ))}

      {/* the platform boxes, which become posts */}
      {postsO > 0.01 &&
        POSTS.map((p, i) => {
          const u = clamp(boxesU - i);
          if (u <= 0.005) return null;
          const x = BOX.x + (1 - u) * 320;
          const y = boxTop(i);
          const fallen = i === 1 ? fall : 0;
          const tickCol = i === 1 ? mix(GOOD, GREY, clamp(fall * 3)) : GOOD;
          const lit = ticks[i];
          const border = mix('#3a4458', i === 1 && fall > 0 ? GREY : GOOD, lit * (i === 1 ? 1 - clamp(fall * 3) : 1));
          const glowO = Math.max(sameHi(i), earnHi * lit) * (i === 1 ? 1 - fall : 1);
          const cy = y + BOX.h / 2;
          return (
            <g key={p.plat} opacity={clamp(u * 2) * postsO}>
              {/* the slot a deleted post leaves */}
              {i === 1 && fall > 0.01 && (
                <g opacity={clamp(fall * 2)}>
                  <rect x={x} y={y} width={BOX.w} height={BOX.h} rx={16} fill="none" stroke={GREY} strokeWidth={2.5} strokeDasharray="10 8" />
                  <T x={x + 20} y={y + 42} size={24} weight={700} color={GREY} o={1}>
                    tweet deleted
                  </T>
                  <T x={x + 20} y={y + 78} size={26} weight={800} color={INK} o={g(scene.quiet)}>
                    claim goes quiet
                  </T>
                </g>
              )}
              <g opacity={1 - fallen} transform={`translate(0,${fallen * fallen * 260}) rotate(${fallen * 14},${x + BOX.w / 2},${cy})`}>
                {glowO > 0.01 && <rect x={x - 8} y={y - 8} width={BOX.w + 16} height={BOX.h + 16} rx={22} fill={i === 0 && sameHi(0) > 0 ? TEAL : GOOD} opacity={0.22 * glowO} />}
                <rect x={x} y={y} width={BOX.w} height={BOX.h} rx={16} fill="#161d2b" stroke={border} strokeWidth={2.5 + lit} />
                <text x={x + 20} y={y + 38} fontSize={26} fontFamily={UI} fontWeight={800} fill={INK}>
                  {p.plat}
                  {kinds[i] > 0.01 && (
                    <tspan fill={DIM} fillOpacity={kinds[i]}>
                      {p.kind}
                    </tspan>
                  )}
                </text>
                {ids[i] < 0.99 && snips[i] <= 0.01 && (
                  <T x={x + 20} y={y + 76} size={26} weight={800} color={DIM} o={1 - ids[i]}>
                    ?
                  </T>
                )}
                {ids[i] > 0.01 && snips[i] < 0.99 && (
                  <T x={x + 20 + (1 - ids[i]) * 30} y={y + 74} size={20} mono weight={600} color={BLUE} o={ids[i] * (1 - clamp(snips[i] * 2))}>
                    {p.id}
                  </T>
                )}
                {snips[i] > 0.5 && (
                  <text x={x + 20} y={y + 74} fontSize={20} fontFamily={UI} fontWeight={600} fill={DIM} opacity={clamp(snips[i] * 2 - 1)}>
                    Verifying…
                    <tspan fontFamily={MONO} fill={TEAL} fontWeight={700} dx={8}>
                      {NPUB_SHORT}
                    </tspan>
                  </text>
                )}
                {i === 1 && g(scene.crack) > 0.01 && (
                  <path
                    d={`M${x + 120},${y} L${x + 150},${y + 30} L${x + 128},${y + 52} L${x + 168},${y + 78} L${x + 150},${y + BOX.h}`}
                    fill="none"
                    stroke={BAD}
                    strokeWidth={3.5}
                    strokeLinejoin="round"
                    pathLength={1}
                    strokeDasharray={`${g(scene.crack)} 1`}
                  />
                )}
              </g>
              <Tick x={x + BOX.w - 30} y={y + 34} s={0.8} p={lit} color={tickCol} />
              <Clock x={832} y={cy} t={t} o={g(scene.clocks) * (i === 1 ? 1 - fall : 1)} />
            </g>
          );
        })}
      {boxesU > 0.01 && postsO > 0.01 && ids[0] > 0.01 && (
        <Example x={BOX.x + BOX.w} y={boxTop(2) + BOX.h + 34} anchor="end" o={ids[0] * postsO * (1 - g(scene.wit))}>
          NIP-39's example posts
        </Example>
      )}

      {/* the old profile is not where these claims live */}
      {g(scene.ghost) > 0.01 && (
        <g opacity={g(scene.ghost) * (1 - clamp(zoom * 2))}>
          <Card id={ID} x={70} y={120} w={230} h={100} o={0.5}>
            <T x={92} y={162} size={30} weight={800} color={PAPER_INK}>
              kind 0
            </T>
            <T x={92} y={196} size={22} weight={600} color={PAPER_DIM}>
              profile
            </T>
          </Card>
          <Cross x={292} y={128} p={g(scene.ghostX)} />
        </g>
      )}

      {/* NIP-39 pill */}
      {g(scene.nip) > 0.01 && topO > 0.01 && (
        <g opacity={clamp(g(scene.nip) * 2) * topO} transform={`translate(${nipPos[0]},${nipPos[1]}) scale(${0.6 + 0.4 * g(scene.nip)})`}>
          <rect x={-66} y={-22} width={132} height={44} rx={22} fill="#2a1f0a" stroke={GOLD} strokeWidth={2.5} />
          <T x={0} y={9} size={26} weight={800} color={GOLD} anchor="middle">
            NIP-39
          </T>
        </g>
      )}

      {/* the kind 10011 event, its rows the claims */}
      {cardO > 0.01 && (
        <Card id={ID} x={CARD.x} y={cardY} w={CARD.w} h={CARD.h} o={cardO}>
          {!headerGone && (
            <text x={CARD.x + 28} y={cardY + 64} fontSize={40} fontFamily={UI} fontWeight={800} fill={PAPER_INK}>
              kind
              {g(scene.num) > 0.01 && (
                <tspan fill={KEY} fillOpacity={clamp(g(scene.num) * 2)}>
                  {' 10011'}
                </tspan>
              )}
            </text>
          )}
          {POSTS.map((p, i) => {
            if (zoom > 0 && i === 0) return null;
            const ry = cardY + 130 + i * 52;
            return (
              <text key={p.plat} y={ry} fontSize={20} fontFamily={MONO} fontWeight={700}>
                <tspan x={CARD.x + 28} fill={KEY} fontSize={24} fontWeight={800}>
                  i
                </tspan>
                <tspan x={CARD.x + 58} fill={PAPER_INK}>
                  {p.name}
                </tspan>
                <tspan x={CARD.x + 58 + p.name.length * RCH + 14} fill="#0e7490">
                  {p.proof}
                </tspan>
              </text>
            );
          })}
          <Example x={CARD.x + CARD.w - 22} y={cardY + CARD.h - 20} anchor="end">
            NIP-39's example
          </Example>
        </Card>
      )}
      <T x={612} y={482} size={26} weight={700} color={INK} anchor="middle" o={g(scene.gloss0) * (1 - clamp(zoom * 2))}>
        i tag = an identity claim
      </T>

      {/* kind 10011 pill: the card's header, carried up */}
      {zoom > 0.01 && topO > 0.01 && (
        <g opacity={topO} transform={`translate(${kindPos[0]},${kindPos[1]}) scale(${kindS})`}>
          <rect x={-86} y={-22} width={172} height={44} rx={22} fill="#2a0f22" stroke={KEY_RIM} strokeWidth={2.5} opacity={zoom} />
          <text x={0} y={9} fontSize={26} fontFamily={UI} fontWeight={800} fill={mix(PAPER_INK, INK, zoom)} textAnchor="middle">
            kind<tspan fill={mix(KEY, KEY_RIM, zoom)}>{' 10011'}</tspan>
          </text>
        </g>
      )}

      {/* ═════ line 1: two strings ═════ */}
      {piecesO > 0.01 && (
        <g opacity={piecesO}>
          {split > 0.01 && (
            <>
              <rect
                x={posA[0] - 20 * (pieceSize / 34)}
                y={posA[1] - pieceSize * 0.95}
                width={mono(14, pieceSize) + 40 * (pieceSize / 34)}
                height={pieceSize * 1.9}
                rx={pieceSize * 0.5}
                fill="#2a1f0a"
                stroke={GOLD}
                strokeWidth={2.5}
                opacity={split}
              />
              <rect
                x={posB[0] - 20 * (pieceSize / 34)}
                y={posB[1] - pieceSize * 0.95}
                width={mono(9, pieceSize) + 40 * (pieceSize / 34)}
                height={pieceSize * 1.9}
                rx={pieceSize * 0.5}
                fill="#0b2a2a"
                stroke={TEAL}
                strokeWidth={2.5}
                opacity={split}
              />
            </>
          )}
          {g(scene.colon) > 0.01 && shrink < 0.99 && (
            <circle cx={posA[0] + mono(6.5, pieceSize)} cy={posA[1] - pieceSize * 0.35} r={pieceSize * 0.55} fill={GOLD} opacity={0.4 * g(scene.colon) * (1 - shrink)} />
          )}
          <text x={posA[0]} y={posA[1]} fontSize={pieceSize} fontFamily={MONO} fontWeight={700} fill={mix(PAPER_INK, INK, zoom)}>
            github<tspan fill={g(scene.colon) > 0.01 ? mix(INK, GOLD, g(scene.colon)) : undefined}>:</tspan>semisol
          </text>
          <text x={posB[0]} y={posB[1]} fontSize={pieceSize} fontFamily={MONO} fontWeight={700} fill={mix('#0e7490', TEAL, zoom)}>
            {POSTS[0].proof}
          </text>
          {/* two strings */}
          {split > 0.01 && (
            <g opacity={split}>
              {shrink < 0.99 && (
                <path d="M440,192 L428,192 L428,362 L440,362" fill="none" stroke={DIM} strokeWidth={3} opacity={1 - shrink} />
              )}
              <text x={lerp(420, 438, shrink)} y={lerp(318, 86, shrink)} fontSize={lerp(24, 22, shrink)} fontFamily={UI} fontWeight={700} fill={DIM} textAnchor="end">
                <tspan x={lerp(420, 350, shrink)} dy={lerp(-28, 0, shrink)} fontSize={lerp(44, 30, shrink)} fontWeight={800} fill={INK}>
                  2
                </tspan>
                <tspan x={lerp(420, 438, shrink)} dy={lerp(28, 0, shrink)}>
                  strings
                </tspan>
              </text>
            </g>
          )}
        </g>
      )}
      <T x={600} y={166} size={26} weight={800} color={GOLD} anchor="middle" o={g(scene.platLbl) * l1O}>
        platform:name
      </T>
      {g(scene.proofLbl) > 0.01 && l1O > 0.01 && (
        <text x={600} y={410} fontSize={26} fontFamily={UI} fontWeight={700} fill={INK} textAnchor="middle" opacity={g(scene.proofLbl) * l1O}>
          <tspan fill={TEAL} fontWeight={800}>
            proof
          </tspan>
          {' = id of a public post'}
        </text>
      )}
      <Arrow a={[712, 328]} b={[BOX.x - 10, boxTop(0) + 60]} p={g(scene.toPost)} o={l1O} color={TEAL} w={3.5} bend={-30} head={14} />
      <T x={600} y={470} size={24} weight={700} color={INK} anchor="middle" o={g(scene.gist) * l1O}>
        gist = a public text file on GitHub
      </T>

      {/* ═════ line 2: the same sentence in every proof ═════ */}
      {big > 0.01 && l2Out < 0.99 && (() => {
        const r = {
          x: lerp(CARD2.x + CARD2.w - 70, CARD2.x, big),
          y: lerp(boxTop(0), CARD2.y, big),
          w: lerp(70, CARD2.w, big),
          h: lerp(BOX.h, CARD2.h, big),
        };
        const txtO = clamp((big - 0.6) * 2.5);
        const w = (p: string) => wordO(t, v.on(2, p));
        return (
          <Card id={ID} x={r.x} y={r.y} w={r.w} h={r.h} o={clamp(big * 3) * (1 - l2Out)}>
            {txtO > 0.01 && (
              <g opacity={txtO}>
                {w('verifying') > 0 && (
                  <text x={CARD2.x + 22} y={CARD2.y + 70} fontSize={28} fontFamily={UI} fontWeight={700} fill={PAPER_INK} fillOpacity={w('verifying')}>
                    Verifying that I control
                  </text>
                )}
                {w('the following') > 0 && (
                  <text x={CARD2.x + 22} y={CARD2.y + 112} fontSize={28} fontFamily={UI} fontWeight={700} fill={PAPER_INK} fillOpacity={w('the following')}>
                    the following Nostr
                  </text>
                )}
                {w('public key') > 0 && (
                  <text x={CARD2.x + 22} y={CARD2.y + 154} fontSize={28} fontFamily={UI} fontWeight={700} fill={PAPER_INK} fillOpacity={w('public key')}>
                    public key:
                  </text>
                )}
                {t > v.on(2, 'n pub') - 0.12 && (
                  <text x={CARD2.x + 22} y={CARD2.y + 232} fontSize={40} fontFamily={MONO} fontWeight={800} fill="#0e7490" opacity={clamp((t - v.on(2, 'n pub') + 0.12) / 0.25)}>
                    {NPUB_SHORT}
                  </text>
                )}
              </g>
            )}
          </Card>
        );
      })()}
      {/* the claim points out, the proof points straight back */}
      <Arrow a={[300, 266]} b={[BOX.x - 8, boxTop(0) + 22]} p={g(scene.claim)} o={1 - l2Out} color={GOLD} w={4} bend={-125} head={16} />
      <T x={KEY_P.x} y={232} size={26} weight={800} color={GOLD} anchor="middle" o={g(scene.claim) * (1 - l2Out)}>
        claim → post
      </T>
      <Arrow a={[CARD2.x + 16, CARD2.y + 218]} b={[KEY_P.x + 145, KEY_P.y + 14]} p={g(scene.back)} o={1 - l2Out} color={TEAL} w={4.5} head={16} />
      <T x={KEY_P.x} y={384} size={26} weight={800} color={TEAL} anchor="middle" o={g(scene.back) * (1 - l2Out)}>
        post → key
      </T>

      {/* ═════ line 3: no oracle; any client checks ═════ */}
      {refO > 0.01 && (
        <>
          <g opacity={refO} transform={`translate(${refPos[0]},${refPos[1]}) scale(${refS * (0.7 + 0.3 * g(scene.ref))})`}>
            <rect x={-70} y={-60} width={140} height={120} rx={16} fill="#1b2130" stroke={GREY} strokeWidth={3} />
            <Person x={0} y={6} s={1.2} color={GREY} />
            <Cross x={58} y={-50} s={1.1} p={g(scene.refX)} />
          </g>
          <T x={refLbl[0]} y={refLbl[1]} size={26} weight={800} color={INK} anchor="middle" o={refO * g(scene.refX)}>
            no middle-man
          </T>
        </>
      )}
      <Arrow a={[712, 222]} b={[BOX.x - 10, boxTop(0) + 58]} p={g(scene.fetch)} o={clientO} color={INK} w={3.5} bend={-20} head={14} />
      <Laptop x={615} y={255} s={0.6 + 0.4 * clientS} o={clientO}>
        {flyU > 0.99 && (
          <>
            {g(scene.read) > 0.01 && <rect x={-80} y={-20} width={160} height={34} rx={6} fill={GOLD} opacity={0.3 * g(scene.read)} />}
            <text x={-68} y={4} fontSize={20} fontFamily={MONO} fontWeight={800} fill={TEAL}>
              {NPUB_SHORT}
            </text>
          </>
        )}
      </Laptop>
      <T x={615} y={352} size={26} weight={700} color={INK} anchor="middle" o={clientO}>
        any client
      </T>
      {flyU > 0.01 && flyU < 0.99 && (
        <T x={flyPos[0]} y={flyPos[1]} size={22} mono weight={800} color={TEAL} o={1 - l3Out}>
          {NPUB_SHORT}
        </T>
      )}
      {decO > 0.01 && (
        <>
          <KeyBar id={ID} x={decPos[0]} y={decPos[1]} s={decS} short={1} o={decO} glow={keyLit} />
          <T x={492} y={428} size={24} weight={700} color={DIM} anchor="end" o={clamp(decode * 2 - 1) * (1 - clamp(compare * 3)) * (1 - l3Out)}>
            npub → hex
          </T>
        </>
      )}
      {keyLit > 0.01 && (
        <g opacity={keyLit}>
          <rect x={KEY_P.x - 22} y={352} width={44} height={6} rx={3} fill={GOOD} />
          <rect x={KEY_P.x - 22} y={364} width={44} height={6} rx={3} fill={GOOD} />
          <Tick x={330} y={405} s={0.8} p={clamp((compare - 0.7) * 4)} />
          <T x={KEY_P.x} y={472} size={24} weight={800} color={GOOD} anchor="middle">
            same bytes
          </T>
        </g>
      )}

      {/* three green checks, then one goes quiet */}
      {countO > 0.01 && (
        <g opacity={countO}>
          <g transform={`translate(500,350) scale(${0.6 + 0.4 * three})`}>
            <T x={0} y={0} size={110} weight={900} color={mix(GOOD, GREY, strike)} anchor="middle">
              3
            </T>
          </g>
          {strike > 0.01 && (
            <>
              <line x1={462} y1={312} x2={lerp(462, 540, strike)} y2={300} stroke={BAD} strokeWidth={7} strokeLinecap="round" />
              <T x={592} y={350} size={110} weight={900} color={GOOD} anchor="middle" o={clamp(strike * 2 - 0.6)}>
                2
              </T>
            </>
          )}
          <T x={lerp(562, 648, strike)} y={330} size={30} weight={800} color={INK}>
            green checks
          </T>
        </g>
      )}

      {/* ═════ line 4: witnesses ═════ */}
      {chipO > 0.01 && (
        <g opacity={chipO} transform={`translate(${chipPos[0]},${chipPos[1]}) scale(${lerp(0.4, 1, chipU)})`}>
          <rect x={-130} y={-30} width={260} height={60} rx={30} fill={`url(#${ID}-coat-blue)`} stroke={BLUE} strokeWidth={2} />
          <T x={0} y={9} size={26} weight={800} color={NIGHT} anchor="middle">
            domain name
          </T>
        </g>
      )}
      {witO > 0.01 && (
        <g opacity={witO}>
          <rect x={440} y={66} width={770} height={434} rx={26} fill="none" stroke={ORANGE} strokeWidth={2.5} strokeDasharray="12 9" />
          <rect x={596} y={44} width={450} height={44} rx={12} fill={NIGHT} />
          <T x={764} y={76} size={30} weight={800} color={ORANGE} anchor="end">
            witnesses,
          </T>
          <T x={778} y={76} size={30} weight={800} color={INK} o={g(scene.notId)}>
            not the identity
          </T>
        </g>
      )}

      {/* ═════ lines 5–6: the coats ═════ */}
      {coatsO > 0.01 && (
        <Coats
          id={ID}
          x={kx}
          y={ky}
          box={kb}
          band={BAND}
          gap={GAP}
          labelSize={20}
          coats={[
            { color: GOLD, label: 'profile', wrap: g(scene.c1) * (1 - 0.85 * bump(changeU)), flash: bump(changeU) + 0.4 * flick + 0.3 * pulse, glow: pulse },
            { color: TEAL, label: 'alphabet', wrap: g(scene.c2), glow: Math.max(tealHold, pulse) },
            { color: BLUE, label: 'name', wrap: g(scene.c3), dx: 60 * moveU, o: 1 - 0.6 * moveU, labelO: 1 - clamp(moveU * 3), flash: 0.4 * flick + 0.3 * pulse, glow: pulse },
            { color: GREEN, label: 'follows', wrap: g(scene.c4), o: 1 - 0.8 * dieU, labelO: 1 - clamp(dieU * 3), flash: 0.4 * flick + 0.3 * pulse, glow: pulse },
            { color: ORANGE, label: 'witnesses', wrap: g(scene.c5), o: 1 - 0.8 * dieU, labelO: 1 - clamp(dieU * 3), flash: 0.4 * flick + 0.3 * pulse, glow: pulse },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 0, o: coatsO * empt * (1 - g(scene.c1)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 1, o: coatsO * empt * (1 - g(scene.c2)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 2, o: coatsO * empt * (1 - g(scene.c3)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 3, o: coatsO * empt * (1 - g(scene.c4)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 4, o: coatsO * empt * (1 - g(scene.c5)) },
          ]}
        />
      )}

      {/* the key */}
      <KeyBar id={ID} x={kx} y={ky} s={ks} short={1} glow={Math.max(g(scene.keyGlow) * (1 - card) * 0.8, keyLit, bump(g(scene.notId)) * 0.8)} sheen={sheen} />

      {/* five layers */}
      {g(scene.five) > 0.01 && (
        <>
          <g transform={`translate(175,345) scale(${0.6 + 0.4 * g(scene.five)})`}>
            <T x={0} y={0} size={120} weight={900} color={INK} anchor="middle" o={clamp(g(scene.five) * 2)}>
              5
            </T>
          </g>
          <T x={175} y={394} size={26} weight={700} color={DIM} anchor="middle" o={g(scene.layers)}>
            layers of claims
          </T>
        </>
      )}

      {/* the private key: whoever holds it can sign as you */}
      {g(scene.lock) > 0.01 && (
        <>
          <Padlock x={1100} y={200} s={1.3 * (0.7 + 0.3 * g(scene.lock))} open={1 - guard} o={clamp(g(scene.lock) * 2)} color={mix(INK, GOLD, guard)} />
          <T x={1100} y={290} size={26} weight={800} color={GOLD} anchor="middle" o={guard}>
            guard the
          </T>
          <T x={1100} y={322} size={26} weight={800} color={INK} anchor="middle" o={clamp(g(scene.lock) * 2)}>
            private key
          </T>
        </>
      )}
      {g(scene.thief) > 0.01 && thiefO > 0.01 && (
        <g opacity={thiefO}>
          <Person x={1000} y={420} s={1.1} color={BAD} o={g(scene.thief)} />
          <Arrow a={[1000, 378]} b={[1060, 240]} p={g(scene.reach)} o={1 - guard * 0.6} color={BAD} w={3} bend={-34} dash="7 7" head={12} />
          {g(scene.forged) > 0.01 && (
            <g opacity={g(scene.forged)} transform={`translate(${1150},${420}) scale(${0.6 + 0.4 * g(scene.forged)})`}>
              <rect x={-44} y={-34} width={88} height={68} rx={10} fill="#f6f2ea" />
              <rect x={-32} y={-20} width={44} height={6} rx={3} fill={PAPER_DIM} />
              <rect x={-32} y={-6} width={30} height={6} rx={3} fill={PAPER_DIM} />
              <circle cx={22} cy={14} r={14} fill={KEY} stroke={KEY_RIM} strokeWidth={2} />
              <Cross x={0} y={0} s={0.9} p={guard} />
            </g>
          )}
          <T x={1100} y={490} size={24} weight={800} color={BAD} anchor="middle" o={g(scene.forged)}>
            can sign as you
          </T>
        </g>
      )}

      {/* you are your key */}
      <T x={640} y={74} size={40} weight={900} color={INK} anchor="middle" o={g(scene.title)}>
        you are your key
      </T>
      <T x={640} y={110} size={26} weight={700} color={DIM} anchor="middle" o={g(scene.sub)}>
        the rest is a coat
      </T>
    </Camera>
  );
}

export function Chapter5() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
