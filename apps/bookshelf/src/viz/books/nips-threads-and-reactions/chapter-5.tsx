// Threads and Reactions, chapter 5: the lists you keep. A list is just an event; the standard lists
// on a shelf by kind number, replaceable, newest wins; the kind 10000 mute list opened into public
// tags (top) and sealed content (bottom); what a relay can and cannot read; no append, so a stale
// copy erases; sets in the thirty-thousand range with d names; and the whole book as one vocabulary.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ALICE_LIT,
  BAD,
  Badge,
  CastDefs,
  DEREK_LIT,
  DIM,
  DrawPath,
  ExampleTag,
  FIRE,
  Flame,
  GOOD,
  Glow,
  INK,
  LIKE,
  MONO,
  MiniE,
  P_LIT,
  P_TAG,
  Person,
  QUOTE,
  REPLY_LIT,
  ROOT_LIT,
  RELAY_LIT,
  RectGlow,
  RelayTower,
  TagPill,
  Txt,
  bump,
  clamp,
  lerp,
  quadAt,
  quadPath,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const P = 'nips-threads-and-reactions-5';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const boxMix = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// ---------------------------------------------------------------------------
// The shelf of standard lists (NIP-51)
// ---------------------------------------------------------------------------
const SHELF = [
  { kind: '3', name: 'follows' },
  { kind: '10000', name: 'mute' },
  { kind: '10001', name: 'pins' },
  { kind: '10002', name: 'relays' },
  { kind: '10003', name: 'bookmarks' },
];
const slot = (i: number): Box => ({ x: 82 + i * 226, y: 120, w: 196, h: 250 });
const MUTE_BIG: Box = { x: 240, y: 66, w: 800, h: 462 };
const MUTE_RIGHT: Box = { x: 420, y: 66, w: 800, h: 462 };
const MUTE_SIDE: Box = { x: 60, y: 120, w: 420, h: 300 };

// scrambled ciphertext, fixed once
const rand = mulberry32(51);
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const CIPHER = Array.from({ length: 3 }, () => Array.from({ length: 30 }, () => ALPHA[Math.floor(rand() * ALPHA.length)]).join(''));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a list
  const listIn = tl.channel('listIn', 0);
  tl.tween(listIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  const rows0 = tl.channel('rows0', 0);
  tl.tween(rows0, 1, { at: on(0, 'who you follow') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rows0, 2, { at: on(0, 'what you pin') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rows0, 3, { at: on(0, 'refuse') - 0.3, dur: 0.5, ease: ease.enter });
  const isEvent = tl.channel('isEvent', 0);
  tl.tween(isEvent, 1, { at: on(0, 'just another event') - 0.05, dur: 0.6, ease: ease.enter });
  const listOut = tl.channel('listOut', 0);
  tl.tween(listOut, 1, { at: on(1, 'reserved kind') - 0.1, dur: 0.6, ease: ease.move });

  // line 1: the shelf
  const shelf = tl.channel('shelf', 0); // 0..5 cards placed
  tl.tween(shelf, 1, { at: on(1, 'follows') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(shelf, 2, { at: on(1, 'mute') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(shelf, 3, { at: on(1, 'pins') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(shelf, 4, { at: on(1, 'relays') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(shelf, 5, { at: on(1, 'bookmarks') - 0.1, dur: 0.6, ease: ease.move });
  const replaceable = tl.channel('replaceable', 0);
  tl.tween(replaceable, 1, { at: on(1, 'replaceable') - 0.05, dur: 0.5, ease: ease.pop });
  const onePer = tl.channel('onePer', 0);
  tl.tween(onePer, 1, { at: on(1, 'exactly one') - 0.05, dur: 1.4, ease: ease.linear });
  const newest = tl.channel('newest', 0);
  tl.tween(newest, 1, { at: on(1, 'newest one wins') - 0.1, dur: 1.1, ease: ease.move });
  const oldGone = tl.channel('oldGone', 0);
  tl.tween(oldGone, 1, { at: voice.end(1) + 0.2, dur: 0.6, ease: ease.move });

  // line 2: open the mute list
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: on(2, 'Open the mute') - 0.05, dur: 1.2, ease: ease.move });
  const pills = tl.channel('pills', 0); // 0..3 public entries
  tl.tween(pills, 1, { at: on(2, 'a key') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(pills, 2, { at: on(2, 'a hashtag') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(pills, 3, { at: on(2, 'a word') - 0.05, dur: 0.5, ease: ease.pop });
  const publicLbl = tl.channel('publicLbl', 0);
  tl.tween(publicLbl, 1, { at: on(2, 'public entries') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(publicLbl, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // line 3: private entries, sealed
  const card = tl.channel<Box>('card', MUTE_BIG);
  tl.tween(card, MUTE_RIGHT, { at: voice.at(3) - 0.1, dur: 1.0, ease: ease.move });
  const priv = tl.channel('priv', 0);
  tl.tween(priv, 1, { at: on(3, 'Private entries') - 0.05, dur: 0.8, ease: ease.move });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: on(3, 'encrypted') - 0.05, dur: 0.6, ease: ease.enter });
  const keys = tl.channel('keys', 0);
  tl.tween(keys, 1, { at: on(3, 'your key') - 0.05, dur: 0.6, ease: ease.move });
  const scramble = tl.channel('scramble', 0);
  tl.tween(scramble, 1, { at: on(3, 'ciphertext') - 0.1, dur: 0.8, ease: ease.move });
  const settle = tl.channel('settle', 0);
  tl.tween(settle, 1, { at: on(3, 'settles') - 0.05, dur: 0.9, ease: ease.move });
  const privOut = tl.channel('privOut', 0);
  tl.tween(privOut, 1, { at: voice.end(3) + 0.1, dur: 0.6, ease: ease.move });

  // line 4: what the relay holds
  const relay = tl.channel('relay', 0);
  tl.tween(relay, 1, { at: on(4, 'the relay') - 0.1, dur: 0.6, ease: ease.enter });
  const sees = tl.channel('sees', 0);
  tl.tween(sees, 1, { at: on(4, 'tags it can') - 0.05, dur: 0.6, ease: ease.enter });
  const blind = tl.channel('blind', 0);
  tl.tween(blind, 1, { at: on(4, 'a blob') - 0.05, dur: 0.6, ease: ease.enter });
  const half = tl.channel('half', 0);
  tl.tween(half, 1, { at: on(4, 'half of your') - 0.05, dur: 0.6, ease: ease.enter });
  const relayOut = tl.channel('relayOut', 0);
  tl.tween(relayOut, 1, { at: voice.end(4) + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(card, MUTE_BIG, { at: voice.end(4) + 0.1, dur: 1.0, ease: ease.move });

  // line 5: no append
  const tryAppend = tl.channel('tryAppend', 0);
  tl.tween(tryAppend, 1, { at: on(5, 'no append') - 0.3, dur: 1.2, ease: ease.linear });
  const v2 = tl.channel('v2', 0); // the whole new copy slides over
  tl.tween(v2, 1, { at: on(5, 'publish the entire') - 0.1, dur: 1.1, ease: ease.move });
  const oldFade = tl.channel('oldFade', 0);
  tl.tween(oldFade, 1, { at: on(5, 'replaces') - 0.05, dur: 0.8, ease: ease.move });
  const stale = tl.channel('stale', 0); // the stale copy flies in and lands
  tl.tween(stale, 1, { at: on(5, 'uploads') - 0.15, dur: 1.3, ease: ease.move });
  const erase = tl.channel('erase', 0);
  tl.tween(erase, 1, { at: on(5, 'erases') - 0.05, dur: 0.9, ease: ease.move });
  const l5a = tl.channel('l5a', 0);
  tl.tween(l5a, 1, { at: on(5, 'You always') - 0.05, dur: 0.5, ease: ease.enter });
  const l5b = tl.channel('l5b', 0);
  tl.tween(l5b, 1, { at: on(5, 'new version') - 0.05, dur: 0.5, ease: ease.enter });
  const l5c = tl.channel('l5c', 0);
  tl.tween(l5c, 1, { at: on(5, 'erases') - 0.05, dur: 0.5, ease: ease.enter });
  const l5Out = tl.channel('l5Out', 0);
  tl.tween(l5Out, 1, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.move });

  // line 6: sets
  tl.tween(card, MUTE_SIDE, { at: voice.at(6) - 0.2, dur: 1.0, ease: ease.move });
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: on(6, 'thirty-thousand') - 0.1, dur: 0.6, ease: ease.enter });
  const sets = tl.channel('sets', 0); // 0..3 set cards
  tl.tween(sets, 2, { at: on(6, 'bookmark folders') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(sets, 3, { at: on(6, 'follow packs') - 0.05, dur: 0.6, ease: ease.move });
  const dGlow = tl.channel('dGlow', 0);
  tl.tween(dGlow, 1, { at: on(6, 'd identifier') - 0.1, dur: 1.2, ease: ease.linear });
  const many = tl.channel('many', 0);
  tl.tween(many, 1, { at: on(6, 'as many') - 0.1, dur: 1.0, ease: ease.move });
  const setsOut = tl.channel('setsOut', 0);
  tl.tween(setsOut, 1, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });

  // line 7: the whole book
  const gather = tl.channel('gather', 0);
  tl.tween(gather, 1, { at: voice.at(7) + 0.1, dur: 1.2, ease: ease.move });
  const recap = tl.channel('recap', 0); // 0..4 panels highlight
  tl.tween(recap, 1, { at: on(7, 'marked tags') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(recap, 2, { at: on(7, 'tiny events') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(recap, 3, { at: on(7, 'addresses') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(recap, 4, { at: on(7, 'lists carried') - 0.1, dur: 0.6, ease: ease.move });
  const vocab = tl.channel('vocab', 0);
  tl.tween(vocab, 1, { at: on(7, 'One tag') - 0.1, dur: 1.2, ease: ease.move });

  return {
    tl, life, listIn, rows0, isEvent, listOut, shelf, replaceable, onePer, newest, oldGone, open, pills, publicLbl, card,
    priv, lock, keys, scramble, settle, privOut, relay, sees, blind, half, relayOut, tryAppend, v2, oldFade, stale, erase,
    l5a, l5b, l5c, l5Out, banner, sets, dGlow, many, setsOut, gather, recap, vocab,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function CardBody({ b, color, glow = 0, opacity = 1, dashed = false }: { b: Box; color: string; glow?: number; opacity?: number; dashed?: boolean }) {
  if (opacity <= 0.01) return null;
  const r = Math.min(24, b.h * 0.1);
  return (
    <g opacity={opacity}>
      <RectGlow x={b.x} y={b.y} w={b.w} h={b.h} r={r} color={color} opacity={glow} />
      <rect x={b.x + 6} y={b.y + 12} width={b.w} height={b.h} rx={r} fill="#000" opacity={0.35} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={r} fill={`url(#${P}-card)`} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={r} fill={`url(#${P}-sheen)`} />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={r} fill="none" stroke={color} strokeOpacity={0.6} strokeWidth={2} strokeDasharray={dashed ? '10 8' : undefined} />
    </g>
  );
}

/** A pill whose head is a short word ("word", "t"), used for mute entries. */
function Entry({ x, y, head, value, color, opacity = 1, glow = 0, strike = 0 }: { x: number; y: number; head: string; value: string; color: string; opacity?: number; glow?: number; strike?: number }) {
  const headW = head.length > 1 ? 92 : 54;
  const w = headW + value.length * 14.5 + 30;
  return (
    <g opacity={opacity}>
      <TagPill x={x} y={y} letter={head} value={value} color={color} w={w} headW={headW} valueSize={24} glow={glow} />
      {strike > 0.01 && <line x1={x - 6} y1={y + 25} x2={x - 6 + (w + 12) * strike} y2={y + 25} stroke={BAD} strokeWidth={5} strokeLinecap="round" />}
    </g>
  );
}
const entryW = (head: string, value: string) => (head.length > 1 ? 92 : 54) + value.length * 14.5 + 30;

function MutedP({ x, y, opacity = 1, glow = 0 }: { x: number; y: number; opacity?: number; glow?: number }) {
  return (
    <g opacity={opacity}>
      <TagPill x={x} y={y} letter="p" color={P_TAG} w={130} glow={glow} />
      <Person x={x + 92} y={y + 25} r={19} />
    </g>
  );
}

const ENTRIES = [
  { head: 't', value: 'engagementbait', color: '#94a3b8' },
  { head: 'word', value: 'airdrop', color: '#94a3b8' },
];
const GIVEAWAY = { head: 'word', value: 'giveaway', color: '#94a3b8' };

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const t = s.t;
  const shelf = g(scene.shelf);
  const open = g(scene.open);
  const listIn = g(scene.listIn) * (1 - g(scene.listOut));
  const rows0 = g(scene.rows0);

  // the mute list's box: from its shelf slot to the big card, then wherever `card` says
  const cardBox = g(scene.card);
  const muteBox: Box = open < 1 ? boxMix(slot(1), cardBox, open) : cardBox;
  const bob = Math.sin(life * 1.1) * 3;
  const mb = { ...muteBox, y: muteBox.y + bob };
  const big = clamp((mb.w - 500) / 200);

  const pills = g(scene.pills);
  const settle = g(scene.settle);
  const sees = g(scene.sees) * (1 - g(scene.relayOut));
  const blind = g(scene.blind) * (1 - g(scene.relayOut));
  const v2 = g(scene.v2);
  const oldFade = g(scene.oldFade);
  const stale = g(scene.stale);
  const erase = g(scene.erase);
  const sets = g(scene.sets);
  const setsOut = g(scene.setsOut);
  const recap = g(scene.recap);
  const gather = g(scene.gather);
  const vocab = g(scene.vocab);

  // the mute card, drawn at box b. `withGiveaway`: v2 entries
  const muteCard = (b: Box, opts: { giveaway?: number; strikeGive?: number; label?: string; opacity?: number; glowTop?: number; key: string; }) => {
    const op = opts.opacity ?? 1;
    if (op <= 0.01) return null;
    const k = b.w / 800;
    const topY = b.y + 104 * k;
    const midY = b.y + 268 * k;
    const sealed = settle;
    return (
      <g key={opts.key} opacity={op}>
        <CardBody b={b} color={ALICE_LIT} glow={opts.glowTop ?? 0} />
        {b.w > 500 ? (
          <g>
            <Badge p={P} x={b.x + 58 * k} y={b.y + 52 * k} r={30 * k} who="A" />
            <Txt x={b.x + 104 * k} y={b.y + 64 * k} size={34 * Math.max(k, 0.7)} weight={800} anchor="start" color={INK}>
              mute list
            </Txt>
            {opts.label && (
              <Txt x={b.x + 300 * k} y={b.y + 64 * k} size={28} weight={800} anchor="start" color={opts.label === 'v2' ? GOOD : opts.label === 'stale copy won' ? BAD : DIM}>
                {opts.label}
              </Txt>
            )}
            <rect x={b.x + b.w - 200 * k} y={b.y + 30 * k} width={170 * k} height={44 * k} rx={22 * k} fill="#0e1420" stroke={DIM} />
            <Txt x={b.x + b.w - 115 * k} y={b.y + 61 * k} size={Math.max(20, 26 * k)} weight={700} color={INK} halo={false}>
              kind 10000
            </Txt>
            {/* top: public tags */}
            <Txt x={b.x + 30 * k} y={topY + 6} size={Math.max(20, 24 * k)} weight={700} anchor="start" color={DIM} halo={false}>
              tags
            </Txt>
            {k > 0.9 && (
              <g>
                <MutedP x={b.x + 30} y={topY + 22} opacity={clamp(pills)} glow={(opts.glowTop ?? 0) * 0.5 + bump(pills, 0.5, 1.5) * 0.6} />
                <Entry x={b.x + 176} y={topY + 22} {...ENTRIES[0]} opacity={clamp(pills - 1)} glow={(opts.glowTop ?? 0) * 0.5 + bump(pills, 1.5, 2.5) * 0.6} />
                <Entry x={b.x + 30} y={topY + 86} {...ENTRIES[1]} opacity={clamp(pills - 2)} glow={(opts.glowTop ?? 0) * 0.5 + bump(pills, 2.5, 3.5) * 0.6} />
                {(opts.giveaway ?? 0) > 0.01 && (
                  <Entry x={b.x + 46 + entryW(ENTRIES[1].head, ENTRIES[1].value)} y={topY + 86} {...GIVEAWAY} opacity={opts.giveaway} strike={opts.strikeGive} />
                )}
              </g>
            )}
            {k <= 0.9 && (
              <g>
                {[0, 1, 2].map((i) => (
                  <rect key={i} x={b.x + 30 * k + i * 120 * k} y={topY + 24 * k} width={104 * k} height={40 * k} rx={20 * k} fill={i === 0 ? P_TAG : '#94a3b8'} opacity={0.8} />
                ))}
              </g>
            )}
            {/* the line between the halves */}
            <line x1={b.x + 20} y1={midY} x2={b.x + b.w - 20} y2={midY} stroke={DIM} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 6" />
            {/* bottom: content */}
            <Txt x={b.x + 30 * k} y={midY + 40 * k} size={Math.max(20, 24 * k)} weight={700} anchor="start" color={DIM} halo={false}>
              content
            </Txt>
            <rect x={b.x + 30 * k} y={midY + 56 * k} width={b.w - 60 * k} height={120 * k} rx={14 * k} fill="#05080e" stroke={DIM} strokeOpacity={0.4} />
            {sealed > 0.01 && k > 0.9 && (
              <g opacity={sealed}>
                {CIPHER.map((line, i) => {
                  const shift = Math.floor(life * 3 + i * 7) % line.length;
                  const txt = line.slice(shift) + line.slice(0, shift);
                  return (
                    <text key={i} x={b.x + 52} y={midY + 98 + i * 34} fontSize={24} fontFamily={MONO} fill="#6b7a90" letterSpacing={1}>
                      {txt.slice(0, 40)}
                    </text>
                  );
                })}
              </g>
            )}
            {sealed > 0.01 && k <= 0.9 && (
              <g opacity={sealed}>
                {[0, 1, 2].map((i) => (
                  <rect key={i} x={b.x + 46 * k} y={midY + (76 + i * 30) * k} width={(b.w - 100 * k) * (i === 2 ? 0.6 : 1)} height={10 * k} rx={4} fill="#3b4658" />
                ))}
              </g>
            )}
          </g>
        ) : (
          <g>
            <Txt x={b.x + b.w / 2} y={b.y + b.h * 0.48} size={Math.max(36, 90 * (b.w / 420))} weight={800} color={INK}>
              10000
            </Txt>
            <Txt x={b.x + b.w / 2} y={b.y + b.h * 0.78} size={30} weight={700} color={DIM}>
              mute
            </Txt>
          </g>
        )}
      </g>
    );
  };

  return (
    <g>
      <CastDefs p={P} />

      {/* ================================================= line 0: a list is an event */}
      {listIn > 0.01 && (() => {
        const b: Box = { x: 330, y: 80, w: 620, h: 360 };
        const rows = [
          { label: 'who you follow', y: b.y + 120 },
          { label: 'what you pin', y: b.y + 200 },
          { label: 'what you refuse to see', y: b.y + 280 },
        ];
        return (
          <g opacity={listIn}>
            <CardBody b={{ ...b, y: b.y + bob }} color={ALICE_LIT} glow={g(scene.isEvent) * 0.5} />
            <Badge p={P} x={b.x + 56} y={b.y + 52 + bob} r={28} who="A" />
            <Txt x={b.x + 100} y={b.y + 64 + bob} size={34} weight={800} anchor="start" color={INK}>
              curation
            </Txt>
            {rows.map((r, i) => {
              const u = clamp(rows0 - i);
              return (
                <g key={i} opacity={u} transform={`translate(${(1 - u) * 40} ${bob})`}>
                  {i === 0 && (
                    <g>
                      <Badge p={P} x={b.x + 60} y={r.y - 10} r={22} who="B" />
                      <Badge p={P} x={b.x + 104} y={r.y - 10} r={22} who="C" />
                    </g>
                  )}
                  {i === 1 && (
                    <g transform={`translate(${b.x + 80} ${r.y - 10})`}>
                      <circle cx={0} cy={-8} r={14} fill={BAD} />
                      <line x1={0} y1={4} x2={0} y2={24} stroke={INK} strokeWidth={4} />
                    </g>
                  )}
                  {i === 2 && (
                    <g transform={`translate(${b.x + 80} ${r.y - 10})`}>
                      <ellipse rx={24} ry={14} fill="none" stroke={INK} strokeWidth={3.5} />
                      <circle r={6} fill={INK} />
                      <line x1={-24} y1={18} x2={24} y2={-18} stroke={BAD} strokeWidth={4.5} strokeLinecap="round" />
                    </g>
                  )}
                  <Txt x={b.x + 150} y={r.y} size={32} weight={700} anchor="start" color={INK}>
                    {r.label}
                  </Txt>
                </g>
              );
            })}
            <Txt x={640} y={498} size={30} weight={700} color={ALICE_LIT} opacity={g(scene.isEvent)}>
              a list is an event: kind, tags, content
            </Txt>
          </g>
        );
      })()}

      {/* ================================================= line 1: the shelf */}
      {shelf > 0.01 && open < 0.99 && (
        <g>
          {SHELF.map((it, i) => {
            const u = clamp(shelf - i);
            if (u <= 0.01) return null;
            if (i === 1) return null; // the mute card is drawn on its own below
            const b = slot(i);
            const from = { x: 640 - b.w / 2, y: 200 };
            const x = lerp(from.x, b.x, u);
            const y = lerp(from.y, b.y, u) + Math.sin(life * 1.2 + i) * 2;
            const op = u * (1 - open);
            const onePer = bump(g(scene.onePer), i / 5, i / 5 + 0.4);
            return (
              <g key={i} opacity={op}>
                <CardBody b={{ x, y, w: b.w, h: b.h }} color={i === 1 ? ALICE_LIT : RELAY_LIT} glow={onePer * 0.6} />
                <Txt x={x + b.w / 2} y={y + 130} size={it.kind.length > 2 ? 50 : 72} weight={800} color={INK}>
                  {it.kind}
                </Txt>
                <Txt x={x + b.w / 2} y={y + 200} size={30} weight={700} color={DIM}>
                  {it.name}
                </Txt>
              </g>
            );
          })}
          {/* the mute card in its slot (old and new) */}
          {shelf > 1 && open <= 0 && (() => {
            const b = slot(1);
            const u = clamp(shelf - 1);
            const nw = g(scene.newest);
            const oldX = lerp(b.x, b.x + 39, nw);
            const oldY = lerp(b.y, 400, nw);
            const oldS = lerp(1, 0.6, nw);
            const oldOp = (1 - g(scene.oldGone)) * u;
            const grey = nw;
            return (
              <g>
                {oldOp > 0.01 && (
                  <g opacity={oldOp}>
                    <CardBody b={{ x: oldX, y: oldY, w: b.w * oldS, h: b.h * oldS }} color={grey > 0.5 ? DIM : ALICE_LIT} opacity={1 - 0.5 * grey} />
                    <Txt x={oldX + (b.w * oldS) / 2} y={oldY + 130} size={50} weight={800} color={INK} opacity={1 - clamp(grey * 3)}>
                      10000
                    </Txt>
                    <Txt x={oldX + (b.w * oldS) / 2} y={oldY + 200} size={30} weight={700} color={DIM} opacity={1 - clamp(grey * 3)}>
                      mute
                    </Txt>
                  </g>
                )}
                {nw > 0.01 && (
                  <g opacity={nw}>
                    <CardBody b={{ x: b.x, y: lerp(b.y - 160, b.y, nw), w: b.w, h: b.h }} color={GOOD} glow={bump(nw, 0.6, 1.4) * 0.6} />
                    <Txt x={b.x + b.w / 2} y={lerp(b.y - 160, b.y, nw) + 130} size={50} weight={800} color={INK}>
                      10000
                    </Txt>
                    <Txt x={b.x + b.w / 2} y={lerp(b.y - 160, b.y, nw) + 200} size={30} weight={700} color={GOOD}>
                      newest
                    </Txt>
                  </g>
                )}
              </g>
            );
          })()}
          <g opacity={g(scene.replaceable) * (1 - open)}>
            <RelayTower p={P} x={720} y={480} s={0.6} lit={0.5 + 0.3 * Math.sin(life * 3)} />
            <Txt x={760} y={466} size={32} weight={800} anchor="start" color={INK}>
              replaceable: newest wins
            </Txt>
          </g>
        </g>
      )}

      {/* ================================================= the mute card (lines 2-6) */}
      {open > 0.01 && recap < 0.01 && (
        <g opacity={1 - setsOut}>
          {/* line 5: the old copy fading under the new one */}
          {/* the old copy: an empty ghost pushed down and away */}
          {v2 > 0.01 && oldFade < 0.99 && (
            <CardBody b={{ x: mb.x - 60 * v2 - 200 * oldFade, y: mb.y + 30 * v2 + 60 * oldFade, w: mb.w, h: mb.h }} color={DIM} opacity={(1 - oldFade) * 0.7} dashed />
          )}
          {muteCard(v2 > 0.01 ? { ...mb, x: lerp(1300, mb.x, v2) } : mb, {
            key: 'main',
            label: erase > 0.5 ? 'stale copy won' : v2 > 0.01 ? 'v2' : g(scene.tryAppend) > 0 ? 'v1' : undefined,
            giveaway: v2 > 0.01 ? 1 - erase : 0,
            strikeGive: erase,
            glowTop: sees * 0.8 + bump(g(scene.publicLbl), 0, 1) * 0,
            opacity: v2 > 0.01 ? clamp(v2 * 2) : 1,
          })}
          {/* the stale copy */}
          {stale > 0.01 && erase < 0.99 && (() => {
            const b0: Box = { x: 50, y: mb.y + 330, w: 240, h: 150 };
            const b = boxMix(b0, { x: mb.x + 290, y: mb.y + 150, w: 240, h: 150 }, stale);
            const op = clamp(stale * 5) * (1 - erase);
            return (
              <g opacity={op}>
                <CardBody b={b} color={BAD} glow={0.5} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={b.x + 20 + k * 70} y={b.y + 24} width={60} height={24} rx={12} fill={k === 0 ? P_TAG : '#94a3b8'} />
                ))}
                <Txt x={b.x + b.w / 2} y={b.y + 104} size={30} weight={800} color={BAD}>
                  old copy
                </Txt>
              </g>
            );
          })()}
          {/* the append that bounces */}
          {g(scene.tryAppend) > 0 && g(scene.tryAppend) < 1 && (() => {
            const u = g(scene.tryAppend);
            const x = u < 0.5 ? lerp(1300, mb.x + mb.w - 20, u * 2) : lerp(mb.x + mb.w - 20, 1300, (u - 0.5) * 2);
            return (
              <g>
                <Entry x={x} y={mb.y + 300} {...GIVEAWAY} />
                {u > 0.45 && u < 0.75 && (
                  <Txt x={mb.x + mb.w - 40} y={mb.y + 280} size={30} weight={800} anchor="end" color={BAD}>
                    no append
                  </Txt>
                )}
              </g>
            );
          })()}
          <ExampleTag x={1236} y={56} anchor="end" opacity={clamp(pills) * (1 - g(scene.setsOut)) * (1 - clamp(sets))} />

          {/* line 2 label */}
          <Txt x={mb.x + mb.w - 30} y={mb.y + 110} size={26} weight={700} anchor="end" color={P_LIT} opacity={g(scene.publicLbl) * big}>
            public, in the tags
          </Txt>
        </g>
      )}

      {/* ================================================= line 3: private entries */}
      {g(scene.priv) > 0.01 && g(scene.privOut) < 0.99 && (() => {
        const u = g(scene.priv);
        const sc = g(scene.scramble);
        const st = settle;
        const ax = 60;
        const ay = 340;
        const blobTo = { x: mb.x + 60, y: mb.y + 330 };
        const blobAt = quadAt({ x: ax + 40, y: ay + 150 }, blobTo, -60, st);
        return (
          <g opacity={1 - g(scene.privOut)}>
            <Txt x={ax} y={ay - 26} size={28} weight={700} anchor="start" color={INK} opacity={u * (1 - st)}>
              private entries
            </Txt>
            {sc < 0.99 && (
              <g opacity={u * (1 - sc)}>
                <text x={ax - 4} y={ay + 64} fontSize={60} fill={DIM} fontFamily={MONO}>
                  [
                </text>
                <TagPill x={ax + 30} y={ay + 20} letter="p" value="•••" color={P_TAG} w={150} />
                <TagPill x={ax + 30} y={ay + 84} letter="word" value="•••" color="#94a3b8" w={190} headW={92} />
                <text x={ax + 236} y={ay + 128} fontSize={60} fill={DIM} fontFamily={MONO}>
                  ]
                </text>
              </g>
            )}
            {/* the lock with your key on both sides */}
            {g(scene.lock) > 0.01 && (
              <g opacity={g(scene.lock) * (1 - st)}>
                <g transform={`translate(160 ${ay - 124})`}>
                  <path d="M-22,0 v-16 a22,22 0 0 1 44,0 v16" fill="none" stroke={P_LIT} strokeWidth={7} />
                  <rect x={-34} y={0} width={68} height={54} rx={10} fill={P_TAG} />
                  <circle cx={0} cy={24} r={7} fill="#2a1d00" />
                </g>
                <Badge p={P} x={160 - 90 + (1 - g(scene.keys)) * 30} y={ay - 98} r={24} who="A" opacity={g(scene.keys)} />
                <Badge p={P} x={160 + 90 - (1 - g(scene.keys)) * 30} y={ay - 98} r={24} who="A" opacity={g(scene.keys)} />
                <Txt x={160} y={ay - 210} size={26} weight={700} color={P_LIT}>
                  encrypted to yourself
                </Txt>
              </g>
            )}
            {/* the blob */}
            {sc > 0.01 && st < 0.99 && (
              <g opacity={sc}>
                <rect x={blobAt.x - 40} y={blobAt.y - 50} width={240} height={100} rx={16} fill="#05080e" stroke={DIM} />
                {[0, 1].map((i) => (
                  <text key={i} x={blobAt.x - 26} y={blobAt.y - 10 + i * 32} fontSize={24} fontFamily={MONO} fill="#6b7a90">
                    {CIPHER[i].slice(0, 12)}
                  </text>
                ))}
              </g>
            )}
            <Txt x={mb.x + mb.w - 30} y={mb.y + 308} size={26} weight={700} anchor="end" color={INK} opacity={st}>
              content: ciphertext
            </Txt>
          </g>
        );
      })()}

      {/* ================================================= line 4: the relay's view */}
      {g(scene.relay) > 0.01 && g(scene.relayOut) < 0.99 && (
        <g opacity={g(scene.relay) * (1 - g(scene.relayOut))}>
          {/* sight lines */}
          <path d={`M210,300 L${mb.x},${mb.y + 90} L${mb.x},${mb.y + 262} Z`} fill={GOOD} opacity={0.1 * sees} />
          <path d={`M210,300 L${mb.x},${mb.y + 280} L${mb.x},${mb.y + 440} Z`} fill={BAD} opacity={0.08 * blind} />
          <RelayTower p={P} x={180} y={360} s={1.1} lit={0.5 + 0.4 * sees} name="relay" />
          <Txt x={60} y={150} size={28} weight={700} anchor="start" color={GOOD} opacity={sees}>
            relay sees: tags
          </Txt>
          <Txt x={60} y={500} size={28} weight={700} anchor="start" color={BAD} opacity={blind}>
            relay can't read: content
          </Txt>
          {blind > 0.01 && (
            <g opacity={blind}>
              <rect x={mb.x + 30} y={mb.y + 324} width={mb.w - 60} height={120} rx={14} fill="#000" opacity={0.75} />
              <Txt x={mb.x + mb.w / 2} y={mb.y + 404} size={72} weight={800} color={BAD}>
                ?
              </Txt>
            </g>
          )}
          <Txt x={mb.x + mb.w / 2} y={mb.y + mb.h + 44} size={30} weight={800} color={INK} opacity={g(scene.half)}>
            half public, half private
          </Txt>
        </g>
      )}

      {/* line 5 labels */}
      {g(scene.l5a) > 0.01 && g(scene.l5Out) < 0.99 && (
        <g opacity={1 - g(scene.l5Out)}>
          <Txt x={640} y={g(scene.l5c) > 0.5 ? 0 : 572} size={28} weight={700} color={GOOD} opacity={g(scene.l5a) * (1 - g(scene.l5b))}>
            add one = send the whole list
          </Txt>
          <Txt x={640} y={572} size={28} weight={700} color={GOOD} opacity={g(scene.l5b) * (1 - g(scene.l5c))}>
            the new copy replaces the old
          </Txt>
          <Txt x={640} y={572} size={28} weight={700} color={BAD} opacity={g(scene.l5c)}>
            stale copy: new entries gone
          </Txt>
        </g>
      )}

      {/* ================================================= line 6: sets */}
      {g(scene.banner) > 0.01 && setsOut < 0.99 && (
        <g opacity={1 - setsOut}>
          <Txt x={860} y={100} size={36} weight={800} color={INK} opacity={g(scene.banner)}>
            30000+ = sets
          </Txt>
          {[
            { d: 'reading list', kind: '30003', who: null },
            { d: 'travel', kind: '30003', who: null },
            { d: 'friends pack', kind: '', who: ['B', 'C', 'D'] as const },
          ].map((c, i) => {
            const u = clamp(sets - i);
            if (u <= 0.01) return null;
            const x = 540 + i * 236;
            const y = 150 + (1 - u) * 40;
            const many = g(scene.many);
            return (
              <g key={i} opacity={u}>
                {many > 0.01 &&
                  [3, 2, 1].map((k) => (
                    <g key={k} opacity={many * (0.25 + 0.15 * (3 - k))} transform={`translate(${k * 10 * many} ${-k * 12 * many})`}>
                      <rect x={x} y={y} width={210} height={260} rx={20} fill="#1a2232" stroke={DIM} strokeWidth={2} />
                    </g>
                  ))}
                <CardBody b={{ x, y, w: 210, h: 260 }} color={i === 2 ? P_LIT : ROOT_LIT} />
                {c.kind && (
                  <Txt x={x + 105} y={y + 76} size={44} weight={800} color={INK}>
                    {c.kind}
                  </Txt>
                )}
                {c.who && (
                  <g>
                    {c.who.map((w, k) => (
                      <Badge key={w} p={P} x={x + 55 + k * 50} y={y + 62} r={22} who={w} />
                    ))}
                  </g>
                )}
                <TagPill x={x + 14} y={y + 110} letter="d" value={c.d} color={REPLY_LIT} w={182} valueSize={c.d.length > 8 ? 20 : 22} glow={bump(g(scene.dGlow), 0, 1) * 0.8} />
                <Txt x={x + 105} y={y + 212} size={24} weight={700} color={DIM}>
                  {i === 2 ? 'follow pack' : i === 0 ? 'folder' : 'folder 2'}
                </Txt>
              </g>
            );
          })}
          <Txt x={270} y={470} size={28} weight={700} color={DIM} opacity={g(scene.banner)}>
            one per kind
          </Txt>
          <Txt x={890} y={500} size={30} weight={700} color={INK} opacity={g(scene.many)}>
            as many as you like
          </Txt>
        </g>
      )}

      {/* ================================================= line 7: the whole book */}
      {gather > 0.01 && (
        <g>
          {[0, 1, 2, 3].map((i) => {
            const u = clamp(gather * 1.6 - i * 0.2);
            if (u <= 0.01) return null;
            const cx = 170 + i * 313;
            const cy = 270;
            const hi = clamp(recap - i) * (1 - clamp(recap - i - 1)) + vocab * 0.4;
            const names = ['threads', 'reactions', 'mentions', 'lists'];
            return (
              <g key={i} opacity={clamp(u * 2) * (0.45 + 0.55 * clamp(recap - i))} transform={`translate(0 ${(1 - u) * 30})`}>
                <Glow x={cx} y={cy} r={170} color={[ROOT_LIT, LIKE, DEREK_LIT, ALICE_LIT][i]} opacity={hi * 0.8} />
                {i === 0 && (
                  <g>
                    <path d={`M${cx - 70},${cy - 40} Q${cx - 35},${cy - 100} ${cx},${cy - 40}`} fill="none" stroke={ROOT_LIT} strokeWidth={4} />
                    <path d={`M${cx},${cy - 40} Q${cx + 35},${cy - 100} ${cx + 70},${cy - 40}`} fill="none" stroke={REPLY_LIT} strokeWidth={4} />
                    {(['A', 'B', 'C'] as const).map((w, k) => (
                      <g key={w}>
                        <rect x={cx - 100 + k * 70} y={cy - 40} width={60} height={80} rx={10} fill={`url(#${P}-card)`} stroke={DIM} strokeWidth={2} />
                        <circle cx={cx - 70 + k * 70} cy={cy - 8} r={18} fill={`url(#${P}-badge-${w})`} />
                      </g>
                    ))}
                    <rect x={cx - 56} y={cy + 56} width={38} height={36} rx={18} fill={`url(#${P}-e)`} />
                    <rect x={cx - 12} y={cy + 56} width={68} height={36} rx={18} fill={`url(#${P}-root)`} />
                  </g>
                )}
                {i === 1 && (
                  <g>
                    <rect x={cx - 60} y={cy - 40} width={120} height={80} rx={12} fill={`url(#${P}-card)`} stroke={ALICE_LIT} strokeWidth={2} />
                    {[0, 1, 2, 3, 4].map((k) => {
                      const a = life * 0.6 + (k * Math.PI * 2) / 5;
                      const x = cx + Math.cos(a) * 110;
                      const y = cy + Math.sin(a) * 74;
                      const c = k === 1 ? FIRE : k === 3 ? BAD : LIKE;
                      return (
                        <g key={k}>
                          <circle cx={x} cy={y} r={18} fill="#141b28" stroke={c} strokeWidth={3} />
                          {k === 1 ? <Flame x={x} y={y} s={10} /> : <rect x={x - 8} y={y - 2} width={16} height={4} rx={2} fill={c} />}
                          {k !== 1 && k !== 3 && <rect x={x - 2} y={y - 8} width={4} height={16} rx={2} fill={c} />}
                        </g>
                      );
                    })}
                  </g>
                )}
                {i === 2 && (
                  <g>
                    <rect x={cx - 130} y={cy - 46} width={260} height={92} rx={14} fill={`url(#${P}-card)`} stroke={DEREK_LIT} strokeWidth={2} />
                    <text x={cx - 112} y={cy - 6} fontSize={24} fontWeight={700} fill={DEREK_LIT} fontFamily={MONO}>
                      nostr:npro…
                    </text>
                    <circle cx={cx - 96} cy={cy + 22} r={14} fill={`url(#${P}-badge-D)`} />
                    <rect x={cx - 74} y={cy + 14} width={110} height={16} rx={8} fill={DEREK_LIT} opacity={0.7} />
                  </g>
                )}
                {i === 3 && (
                  <g>
                    <rect x={cx - 100} y={cy - 70} width={200} height={140} rx={14} fill={`url(#${P}-card)`} stroke={ALICE_LIT} strokeWidth={2} />
                    {[0, 1, 2].map((k) => (
                      <rect key={k} x={cx - 84 + k * 58} y={cy - 52} width={50} height={22} rx={11} fill={k === 0 ? P_TAG : '#94a3b8'} />
                    ))}
                    <line x1={cx - 88} y1={cy - 12} x2={cx + 88} y2={cy - 12} stroke={DIM} strokeDasharray="5 5" />
                    <rect x={cx - 84} y={cy} width={168} height={54} rx={8} fill="#05080e" />
                    {[0, 1].map((k) => (
                      <rect key={k} x={cx - 72} y={cy + 14 + k * 18} width={k ? 100 : 144} height={8} rx={4} fill="#3b4658" />
                    ))}
                  </g>
                )}
                <Txt x={cx} y={cy + 128} size={32} weight={800} color={INK}>
                  {names[i]}
                </Txt>
              </g>
            );
          })}
          {vocab > 0.01 && (
            <g opacity={vocab}>
              {[
                { l: 'e', c: '#6cb4f4' },
                { l: 'p', c: P_TAG },
                { l: 'k', c: '#94a3b8' },
                { l: 'q', c: QUOTE },
                { l: 'A', c: ROOT_LIT },
                { l: 'a', c: REPLY_LIT },
              ].map((p, k) => {
                const x = 640 - 3 * 92 + k * 92 + 10;
                const u = clamp(vocab * 6 - k * 0.6);
                return <TagPill key={k} x={x} y={470 - (1 - u) * 20} letter={p.l} color={p.c} w={72} headW={72} opacity={u} />;
              })}
              <DrawPath d={quadPath({ x: 100, y: 494 }, { x: 1180, y: 494 }, 0)} p={vocab} color={DIM} width={2} opacity={0.5} />
              <Txt x={640} y={100} size={44} weight={800} color={INK}>
                one tag vocabulary
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
