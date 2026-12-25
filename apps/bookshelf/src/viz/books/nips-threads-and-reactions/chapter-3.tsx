// Threads and Reactions, chapter 3: small signals around one note. A like, an emoji and a boost
// arrive as tiny signed events; eleven kind 7 reactions orbit Alice's note; one opens to show its
// e, p and k tags; the client tallies 7, 3 and 1; a kind 6 repost carries the whole note inside an
// envelope; kind 16 carries any event; a quote cites with q behind a fence; and the three end as one
// vocabulary pointing at the note.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ALICE_NOTE,
  ArticlePage,
  BAD,
  Badge,
  BoostIcon,
  CastDefs,
  DIM,
  DISLIKE,
  DrawPath,
  EPill,
  Envelope,
  FIRE,
  FileIcon,
  Flame,
  GOOD,
  Glow,
  Heart,
  INK,
  LIKE,
  NoteCard,
  P_LIT,
  PPill,
  Person,
  QUOTE,
  RELAY_LIT,
  RELAY_URL,
  RelayTower,
  TagPill,
  Txt,
  bump,
  clamp,
  lerp,
  quadAt,
  quadPath,
} from './cast';
import type { CardRect, Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const P = 'nips-threads-and-reactions-3';

// ---------------------------------------------------------------------------
// The eleven reactions (NIP-25 example): 7 '+', 3 fire, 1 '−'
// ---------------------------------------------------------------------------
type Content = '+' | 'fire' | '-';
const CONTENT: Content[] = ['+', '+', '-', '+', '+', 'fire', 'fire', '+', 'fire', '+', '+'];
const N = CONTENT.length;
const PLUS = CONTENT.map((c, k) => (c === '+' ? k : -1)).filter((k) => k >= 0);
const FIRES = CONTENT.map((c, k) => (c === 'fire' ? k : -1)).filter((k) => k >= 0);
const MINUS = CONTENT.map((c, k) => (c === '-' ? k : -1)).filter((k) => k >= 0);
const tint = (c: Content) => (c === '+' ? LIKE : c === 'fire' ? FIRE : DISLIKE);
const TOKEN_R = 32;

// card places
const C_CENTER: CardRect = { x: 340, y: 150, w: 600, h: 280 };
const C_LEFT: CardRect = { x: 90, y: 160, w: 560, h: 260 };
const C_WINDOW: CardRect = { x: 380, y: 172, w: 520, h: 196 };
const C_TOP: CardRect = { x: 380, y: 56, w: 520, h: 196 };
const C_END: CardRect = { x: 60, y: 190, w: 560, h: 260 };

interface Orbit {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}
const ORBIT_C: Orbit = { cx: 640, cy: 290, rx: 470, ry: 210 };
const ORBIT_L: Orbit = { cx: 370, cy: 290, rx: 330, ry: 200 };

// tally geometry (line 3)
const BASE_X = 712;
const STEP = 52;
const ROW = { '+': 190, '-': 268, fire: 372 } as const;
const tallySlot = (k: number): Pt => {
  const c = CONTENT[k];
  const list = c === '+' ? PLUS : c === 'fire' ? FIRES : MINUS;
  return { x: BASE_X + 30 + list.indexOf(k) * STEP, y: ROW[c] };
};

// the tiny signed events of line 0
const TINY = [
  { kind: 'like', at: { x: 170, y: 290 }, label: 'a like' },
  { kind: 'emoji', at: { x: 1110, y: 170 }, label: 'an emoji' },
  { kind: 'boost', at: { x: 1110, y: 380 }, label: 'a boost' },
] as const;

const OPEN_AT: Pt = { x: 860, y: 140 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // the note
  const card = tl.channel<CardRect>('card', C_CENTER);
  const cardIn = tl.channel('cardIn', 0);
  tl.tween(cardIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });

  // line 0: three tiny events
  const tiny = tl.channel<number[]>('tiny', [0, 0, 0]);
  tl.tween(tiny, [1, 0, 0], { at: on(0, 'a like') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tiny, [1, 1, 0], { at: on(0, 'an emoji') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tiny, [1, 1, 1], { at: on(0, 'a boost') - 0.1, dur: 0.7, ease: ease.move });
  const signed = tl.channel('signed', 0);
  tl.tween(signed, 1, { at: on(0, 'complete signed') - 0.1, dur: 1.2, ease: ease.draw });
  const anatomy = tl.channel('anatomy', 0);
  tl.tween(anatomy, 1, { at: on(0, 'full anatomy') - 0.1, dur: 1.0, ease: ease.linear });
  const tinyOut = tl.channel('tinyOut', 0); // the boost card steps away: it is not a reaction
  tl.tween(tinyOut, 1, { at: voice.at(1) - 0.2, dur: 0.6, ease: ease.move });
  const morph = tl.channel('morph', 0); // like and emoji cards become kind 7 tokens
  tl.tween(morph, 1, { at: on(1, 'kind seven') - 0.1, dur: 0.9, ease: ease.move });

  // line 1: tokens
  const kindLbl = tl.channel('kindLbl', 0);
  tl.tween(kindLbl, 1, { at: on(1, 'kind seven') - 0.05, dur: 0.5, ease: ease.enter });
  const contentLbl = tl.channel('contentLbl', 0);
  tl.tween(contentLbl, 1, { at: on(1, 'content string') - 0.05, dur: 0.5, ease: ease.enter });
  const plusHi = tl.channel('plusHi', 0);
  tl.tween(plusHi, 1, { at: on(1, 'a plus') - 0.05, dur: 1.2, ease: ease.linear });
  const minusIn = tl.channel('minusIn', 0);
  tl.tween(minusIn, 1, { at: on(1, 'a minus') - 0.1, dur: 0.7, ease: ease.move });
  const fireHi = tl.channel('fireHi', 0);
  tl.tween(fireHi, 1, { at: on(1, 'any emoji') - 0.05, dur: 1.2, ease: ease.linear });
  const lblOut = tl.channel('lblOut', 0);
  tl.tween(lblOut, 1, { at: on(1, 'Eleven people') - 0.3, dur: 0.5, ease: ease.move });
  const arrive = tl.channel('arrive', 0); // the other eight fly in
  tl.tween(arrive, 1, { at: on(1, 'Eleven people') - 0.05, dur: voice.after(1, 'orbit in') - on(1, 'Eleven people'), ease: ease.linear });
  const spin = tl.channel('spin', 0);
  tl.tween(spin, 1.3, { at: on(1, 'Eleven people'), dur: voice.end(2) - on(1, 'Eleven people'), ease: ease.linear });
  const orbit = tl.channel<Orbit>('orbit', ORBIT_C);

  // line 2: open one
  tl.tween(card, C_LEFT, { at: voice.at(2) - 0.3, dur: 1.1, ease: ease.move });
  tl.tween(orbit, ORBIT_L, { at: voice.at(2) - 0.3, dur: 1.1, ease: ease.move });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: on(2, 'Open one') - 0.05, dur: 1.0, ease: ease.move });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: on(2, 'an e tag') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 2, { at: on(2, 'a p tag') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 3, { at: on(2, 'a k tag') - 0.1, dur: 0.5, ease: ease.enter });
  const relayIn = tl.channel('relayIn', 0);
  tl.tween(relayIn, 1, { at: on(2, 'so a relay') - 0.1, dur: 0.5, ease: ease.enter });
  const file = tl.channel('file', 0);
  tl.tween(file, 1, { at: on(2, 'filter') - 0.05, dur: 1.0, ease: ease.move });
  const fetchLbl = tl.channel('fetchLbl', 0);
  tl.tween(fetchLbl, 1, { at: on(2, 'without fetching') - 0.05, dur: 0.5, ease: ease.enter });
  const openOut = tl.channel('openOut', 0);
  tl.tween(openOut, 1, { at: voice.end(2) + 0.1, dur: 0.6, ease: ease.move });

  // line 3: the tally
  const noCounter = tl.channel('noCounter', 0);
  tl.tween(noCounter, 1, { at: on(3, 'Nobody stores') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(noCounter, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.move });
  const tPlus = tl.channel('tPlus', 0);
  tl.tween(tPlus, 1, { at: on(3, 'seven plusses') - 0.1, dur: 1.0, ease: ease.move });
  const tFire = tl.channel('tFire', 0);
  tl.tween(tFire, 1, { at: on(3, 'three fires') - 0.1, dur: 0.9, ease: ease.move });
  const tMinus = tl.channel('tMinus', 0);
  tl.tween(tMinus, 1, { at: on(3, 'one minus') - 0.1, dur: 0.7, ease: ease.move });
  const votes = tl.channel('votes', 0);
  tl.tween(votes, 1, { at: on(3, 'votes') - 0.05, dur: 0.5, ease: ease.enter });
  const display = tl.channel('display', 0);
  tl.tween(display, 1, { at: on(3, 'just display') - 0.05, dur: 0.5, ease: ease.enter });
  const countRelay = tl.channel('countRelay', 0);
  tl.tween(countRelay, 1, { at: on(3, 'Different clients') - 0.05, dur: 0.5, ease: ease.enter });
  const tallyOut = tl.channel('tallyOut', 0);
  tl.tween(tallyOut, 1, { at: voice.at(4) - 0.1, dur: 0.6, ease: ease.move });

  // line 4: repost
  const env = tl.channel('env', 0);
  tl.tween(env, 1, { at: on(4, 'Kind six') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(card, C_WINDOW, { at: on(4, 'carries') - 0.1, dur: 1.2, ease: ease.move });
  const flap = tl.channel('flap', 0);
  tl.tween(flap, 1, { at: on(4, 'wraps') - 0.05, dur: 0.8, ease: ease.move });
  const json = tl.channel('json', 0);
  tl.tween(json, 1, { at: on(4, 'stringified') - 0.1, dur: 0.8, ease: ease.move });
  const wholeLbl = tl.channel('wholeLbl', 0);
  tl.tween(wholeLbl, 1, { at: on(4, 'the entire original') - 0.05, dur: 0.5, ease: ease.enter });
  const addr = tl.channel('addr', 0);
  tl.tween(addr, 1, { at: on(4, 'adds an e tag') - 0.05, dur: 0.6, ease: ease.enter });
  const ship = tl.channel('ship', 0);
  tl.tween(ship, 1, { at: on(4, 'ships') - 0.1, dur: 1.4, ease: ease.move });
  const followers = tl.channel('followers', 0);
  tl.tween(followers, 1, { at: on(4, 'ships') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(followers, 0, { at: voice.at(5) + 0.1, dur: 0.5, ease: ease.move });
  const env6 = tl.channel('env6', 0); // the kind 6 envelope steps aside
  tl.tween(env6, 1, { at: voice.at(5) + 0.4, dur: 1.0, ease: ease.move });

  // line 5: kind 16
  const env16 = tl.channel('env16', 0);
  tl.tween(env16, 1, { at: on(5, 'Kind sixteen') - 0.15, dur: 0.8, ease: ease.move });
  const notPlain = tl.channel('notPlain', 0); // the article that is not a plain note
  tl.tween(notPlain, 1, { at: on(5, 'not a plain') - 0.1, dur: 0.7, ease: ease.enter });
  const carry = tl.channel('carry', 0); // 0 article, 1 file, 2 article
  tl.tween(carry, 1, { at: on(5, 'any event') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(carry, 2, { at: on(5, 'any event') + 0.9, dur: 0.5, ease: ease.move });
  const kPill = tl.channel('kPill', 0);
  tl.tween(kPill, 1, { at: on(5, 'k tag') - 0.05, dur: 0.5, ease: ease.pop });
  const envOut = tl.channel('envOut', 0);
  tl.tween(envOut, 1, { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.move });

  // line 6: the quote
  tl.tween(card, C_TOP, { at: voice.end(5) + 0.3, dur: 1.0, ease: ease.move });
  const replies = tl.channel('replies', 0);
  tl.tween(replies, 1, { at: voice.at(6) + 0.2, dur: 0.8, ease: ease.move });
  const quote = tl.channel('quote', 0);
  tl.tween(quote, 1, { at: on(6, 'a quote') - 0.1, dur: 0.8, ease: ease.move });
  const embed = tl.channel('embed', 0);
  tl.tween(embed, 1, { at: on(6, 'embeds') - 0.05, dur: 0.6, ease: ease.move });
  const qTag = tl.channel('qTag', 0);
  tl.tween(qTag, 1, { at: on(6, 'q tag') - 0.1, dur: 0.6, ease: ease.enter });
  const qLink = tl.channel('qLink', 0);
  tl.tween(qLink, 1, { at: on(6, 'q tag') + 0.2, dur: 0.8, ease: ease.draw });
  const notE = tl.channel('notE', 0);
  tl.tween(notE, 1, { at: on(6, 'q, not e') - 0.05, dur: 0.5, ease: ease.enter });
  const fence = tl.channel('fence', 0);
  tl.tween(fence, 1, { at: on(6, 'fence') - 0.1, dur: 0.9, ease: ease.draw });
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: on(6, 'quotes never') - 0.05, dur: 1.6, ease: ease.linear });
  const notReply = tl.channel('notReply', 0);
  tl.tween(notReply, 1, { at: on(6, 'as replies') - 0.1, dur: 0.5, ease: ease.enter });
  const quoteOut = tl.channel('quoteOut', 0);
  tl.tween(quoteOut, 1, { at: voice.end(6) + 0.1, dur: 0.6, ease: ease.move });

  // line 7: the vocabulary
  tl.tween(card, C_END, { at: voice.at(7) - 0.4, dur: 1.1, ease: ease.move });
  const rowsEnd = tl.channel<number[]>('rowsEnd', [0, 0, 0]);
  tl.tween(rowsEnd, [1, 0, 0], { at: on(7, 'Likes') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rowsEnd, [1, 1, 0], { at: on(7, 'boosts') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rowsEnd, [1, 1, 1], { at: on(7, 'quotes') - 0.1, dur: 0.6, ease: ease.move });
  const pointLinks = tl.channel('pointLinks', 0);
  tl.tween(pointLinks, 1, { at: on(7, 'pointing at') - 0.1, dur: 0.9, ease: ease.draw });
  const means = tl.channel<number[]>('means', [0, 0, 0]);
  tl.tween(means, [0, 1, 0], { at: on(7, 'a kind') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(means, [1, 1, 0], { at: on(7, 'a content string') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(means, [1, 1, 1], { at: on(7, 'one tag') - 0.05, dur: 0.5, ease: ease.enter });
  const vocab = tl.channel('vocab', 0);
  tl.tween(vocab, 1, { at: on(7, 'a vocabulary') - 0.1, dur: 0.7, ease: ease.enter });

  return {
    tl, life, card, cardIn, tiny, signed, anatomy, tinyOut, morph, kindLbl, contentLbl, plusHi, minusIn, fireHi, lblOut,
    arrive, spin, orbit, open, rows, relayIn, file, fetchLbl, openOut, noCounter, tPlus, tFire, tMinus, votes, display,
    countRelay, tallyOut, env, flap, json, wholeLbl, addr, ship, followers, env6, env16, notPlain, carry, kPill, envOut, replies,
    quote, embed, qTag, qLink, notE, fence, bounce, notReply, quoteOut, rowsEnd, pointLinks, means, vocab,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Glyph({ c, x, y, s = 1 }: { c: Content; x: number; y: number; s?: number }) {
  if (c === 'fire') return <Flame x={x} y={y + 1} s={17 * s} />;
  const a = 13 * s;
  const b = 3.4 * s;
  return (
    <g fill={tint(c)}>
      <rect x={x - a} y={y - b} width={2 * a} height={2 * b} rx={b} />
      {c === '+' && <rect x={x - b} y={y - a} width={2 * b} height={2 * a} rx={b} />}
    </g>
  );
}

function Token({ c, x, y, r = TOKEN_R, glow = 0, opacity = 1, stamp = 1 }: { c: Content; x: number; y: number; r?: number; glow?: number; opacity?: number; stamp?: number }) {
  if (opacity <= 0.01) return null;
  const s = r / TOKEN_R;
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={r * 2.2} color={tint(c)} opacity={glow} />
      <circle cx={x + 3} cy={y + 5} r={r} fill="#000" opacity={0.3} />
      <circle cx={x} cy={y} r={r} fill="#141b28" stroke={tint(c)} strokeWidth={3} />
      <circle cx={x} cy={y} r={r} fill={tint(c)} opacity={0.12} />
      <Glyph c={c} x={x} y={y} s={s} />
      {stamp > 0.01 && s > 0.8 && (
        <g opacity={stamp}>
          <circle cx={x + r * 0.78} cy={y - r * 0.78} r={14} fill="#e2e8f0" />
          <text x={x + r * 0.78} y={y - r * 0.78 + 7} fontSize={20} fontWeight={800} fill="#0b0f18" textAnchor="middle" fontFamily={colorsMono}>
            7
          </text>
        </g>
      )}
    </g>
  );
}

/** A tiny signed event: icon, author badge, a stub of tags and a signature squiggle. */
function TinyEvent({ x, y, kind, signed, glow }: { x: number; y: number; kind: 'like' | 'emoji' | 'boost'; signed: number; glow: number }) {
  const w = 150;
  const h = 96;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const sig = `M${x0 + 64},${y0 + 76} c6,-12 12,10 18,-2 s10,-10 16,2 s8,6 14,-6`;
  return (
    <g>
      <rect x={x0 - 6} y={y0 - 6} width={w + 12} height={h + 12} rx={20} fill={INK} opacity={0.08 * glow} />
      <rect x={x0 + 4} y={y0 + 8} width={w} height={h} rx={16} fill="#000" opacity={0.3} />
      <rect x={x0} y={y0} width={w} height={h} rx={16} fill={`url(#${P}-card)`} stroke={RELAY_LIT} strokeOpacity={0.5} strokeWidth={2} />
      {kind === 'like' && <Heart x={x0 + 34} y={y0 + 38} s={18} color={DISLIKE} />}
      {kind === 'emoji' && <Flame x={x0 + 34} y={y0 + 38} s={20} />}
      {kind === 'boost' && <BoostIcon x={x0 + 34} y={y0 + 38} s={18} />}
      <Badge p={P} x={x0 + w - 30} y={y0 + 30} r={18} who={kind === 'like' ? 'B' : kind === 'emoji' ? 'C' : 'D'} />
      <rect x={x0 + 64} y={y0 + 28} width={38} height={12} rx={6} fill="#6cb4f4" opacity={0.85} />
      <rect x={x0 + 64} y={y0 + 46} width={26} height={12} rx={6} fill={P_LIT} opacity={0.85} />
      <rect x={x0 + 16} y={y0 + 70} width={36} height={14} rx={4} fill="none" stroke={DIM} strokeWidth={1.5} />
      <DrawPath d={sig} p={signed} color={INK} width={2.5} />
    </g>
  );
}

const colorsMono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const JSON_LINES = ['{"kind":1,', '"content":"welcome to nostr!",', '"tags":[],"sig":"…"}'];

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const t = s.t;
  const cardR0 = g(scene.card);
  const cardR = { ...cardR0, y: cardR0.y + Math.sin(life * 1.1) * 3 };
  const orbit = g(scene.orbit);
  const spin = g(scene.spin);
  const morph = g(scene.morph);
  const tiny = g(scene.tiny);
  const tinyOut = g(scene.tinyOut);
  const arrive = g(scene.arrive);
  const open = g(scene.open);
  const openOut = g(scene.openOut);
  const tallyOut = g(scene.tallyOut);
  const tU = { '+': g(scene.tPlus), fire: g(scene.tFire), '-': g(scene.tMinus) };
  const lblOut = g(scene.lblOut);

  // token k: where it is
  const angle0 = (k: number) => Math.PI + (k * 2 * Math.PI) / N;
  const orbitPos = (k: number): Pt => {
    const a = angle0(k) + spin * 2 * Math.PI * 0.25 + life * 0.05;
    return { x: orbit.cx + orbit.rx * Math.cos(a), y: orbit.cy + orbit.ry * Math.sin(a) };
  };
  // arrival time of each token (0..1 of `arrive`); like (k0) and emoji (k5) come from the tiny cards, minus (k2) on its word
  const others = CONTENT.map((_, k) => k).filter((k) => k !== 0 && k !== 5 && k !== 2);
  const tokenState = (k: number) => {
    let appear = 0;
    let from: Pt = orbitPos(k);
    if (k === 0) {
      appear = morph;
      from = TINY[0].at;
    } else if (k === 5) {
      appear = morph;
      from = TINY[1].at;
    } else if (k === 2) {
      appear = g(scene.minusIn);
      const o = orbitPos(k);
      from = { x: o.x, y: -60 };
    } else {
      const i = others.indexOf(k);
      appear = clamp(arrive * (others.length + 0.6) - i);
      const o = orbitPos(k);
      const a = angle0(k);
      from = { x: o.x + Math.cos(a) * 420, y: o.y + Math.sin(a) * 260 };
    }
    let p = quadAt(from, orbitPos(k), 50, appear);
    // the one that opens
    if (k === 0 && open > 0) p = mixPt(orbitPos(k), OPEN_AT, open * (1 - clamp(openOut)));
    const tu = tU[CONTENT[k]];
    if (tu > 0) {
      const list = CONTENT[k] === '+' ? PLUS : CONTENT[k] === 'fire' ? FIRES : MINUS;
      const idx = list.indexOf(k);
      const u = clamp(tu * (list.length * 0.25 + 1) - idx * 0.25);
      p = quadAt(p, tallySlot(k), 40, u);
      return { p, appear, r: lerp(TOKEN_R, 22, u), inTally: u };
    }
    return { p, appear, r: k === 0 ? lerp(TOKEN_R, 46, open * (1 - clamp(openOut))) : TOKEN_R, inTally: 0 };
  };
  const visibleCount = CONTENT.reduce((n, _, k) => n + (tokenState(k).appear >= 0.95 ? 1 : 0), 0);

  // envelope geometry
  const env = g(scene.env);
  const env6 = g(scene.env6);
  const envBig = { x: 340, y: 130, w: 600, h: 340 };
  const envSmall = { x: 90, y: 170, w: 420, h: 238 };
  const E6 = {
    x: lerp(envBig.x, envSmall.x, env6),
    y: lerp(envBig.y, envSmall.y, env6),
    w: lerp(envBig.w, envSmall.w, env6),
    h: lerp(envBig.h, envSmall.h, env6),
  };
  const envOut = g(scene.envOut);
  const json = g(scene.json);
  const cardOp = g(scene.cardIn) * (1 - json) + json * 0 + (t > voice.end(5) ? clamp((t - voice.end(5) - 0.3) / 0.6) : 0);
  const kx = E6.w / envBig.w;
  const ky = E6.h / envBig.h;
  const windowR: CardRect = { x: E6.x + 40 * kx, y: E6.y + 42 * ky, w: 520 * kx, h: 196 * ky };

  // the quote
  const replies = g(scene.replies) * (1 - g(scene.quoteOut));
  const quote = g(scene.quote) * (1 - g(scene.quoteOut));
  const QC: CardRect = { x: 690, y: 318, w: 520, h: 190 };
  const BOB_R: CardRect = { x: 150, y: 330, w: 280, h: 86 };
  const FENCE_X = 600;

  // line 7 rows
  const rowsEnd = g(scene.rowsEnd);
  const means = g(scene.means);
  const pointLinks = g(scene.pointLinks);
  const ROWS_END = [
    { y: 186, label: 'content +', name: 'like' },
    { y: 316, label: 'kind 6', name: 'boost' },
    { y: 446, label: 'one tag: q', name: 'quote' },
  ];
  const cardAnchor = { x: cardR.x + cardR.w, y: cardR.y + cardR.h / 2 };

  return (
    <g>
      <CastDefs p={P} />

      {/* ------------------------------------------------ line 7 links behind everything */}
      {pointLinks > 0 &&
        ROWS_END.map((r, i) => {
          const a = { x: 768, y: r.y };
          const d = quadPath(a, cardAnchor, i === 1 ? 0 : i === 0 ? 30 : -30);
          const u = (life * 0.4 + i * 0.3) % 1;
          const q = quadAt(a, cardAnchor, i === 1 ? 0 : i === 0 ? 30 : -30, u);
          return (
            <g key={i} opacity={rowsEnd[i]}>
              <DrawPath d={d} p={pointLinks} color={[LIKE, RELAY_LIT, QUOTE][i]} width={4} />
              {pointLinks >= 1 && <circle cx={q.x} cy={q.y} r={5} fill={[LIKE, RELAY_LIT, QUOTE][i]} opacity={Math.sin(u * Math.PI)} />}
            </g>
          );
        })}

      {/* ------------------------------------------------ line 6: replies column and the fence (behind cards) */}
      {replies > 0.01 && (
        <g opacity={replies}>
          <DrawPath d={quadPath({ x: BOB_R.x + 140, y: BOB_R.y }, { x: cardR.x + 80, y: cardR.y + cardR.h }, 20)} color="#7aa7ff" width={4} />
          <NoteCard p={P} r={BOB_R} who="B" />
          <Txt x={BOB_R.x + 140} y={BOB_R.y + BOB_R.h + 40} size={26} weight={700} color="#7aa7ff">
            the replies
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ the note */}
      {cardOp > 0.01 && (env < 0.01 || envOut > 0.5) && (
        <NoteCard
          p={P}
          r={cardR}
          who="A"
          words="welcome to nostr!"
          id={`id ${ALICE_NOTE}`}
          kind={null}
          opacity={clamp(cardOp)}
          glow={bump(g(scene.anatomy), 0, 1) * 0.6 + (g(scene.vocab) > 0 ? g(scene.vocab) * 0.5 : 0)}
        />
      )}

      {/* the like counter nobody stores */}
      {g(scene.noCounter) > 0.01 && (
        <g opacity={g(scene.noCounter)}>
          <rect x={cardR.x + cardR.w - 196} y={cardR.y + 178} width={170} height={44} rx={22} fill="#0e1420" stroke={DIM} />
          <Heart x={cardR.x + cardR.w - 170} y={cardR.y + 200} s={13} color={DISLIKE} />
          <Txt x={cardR.x + cardR.w - 104} y={cardR.y + 209} size={24} weight={700} color={INK} halo={false}>
            likes: ?
          </Txt>
          <line x1={cardR.x + cardR.w - 204} y1={cardR.y + 200} x2={cardR.x + cardR.w - 18} y2={cardR.y + 200} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}

      {/* ------------------------------------------------ line 0: the tiny events */}
      {TINY.map((ev, i) => {
        const u = tiny[i];
        if (u <= 0.01) return null;
        const isBoost = ev.kind === 'boost';
        const gone = isBoost ? tinyOut : morph;
        if (gone >= 0.99) return null;
        const from = { x: ev.at.x + (ev.at.x < 640 ? -300 : 300), y: ev.at.y - 80 };
        const p = quadAt(from, ev.at, 60, u);
        const big = lerp(2.4, 1.35, u);
        const off = isBoost ? { x: tinyOut * 260, y: 0 } : { x: 0, y: 0 };
        return (
          <g key={ev.kind} opacity={1 - gone}>
            <g transform={`translate(${p.x + off.x} ${p.y + off.y}) scale(${big}) translate(${-p.x} ${-p.y})`}>
              {u < 0.5 ? (
                <g>
                  {ev.kind === 'like' && <Heart x={p.x} y={p.y} s={30} color={DISLIKE} />}
                  {ev.kind === 'emoji' && <Flame x={p.x} y={p.y} s={32} />}
                  {ev.kind === 'boost' && <BoostIcon x={p.x} y={p.y} s={30} />}
                </g>
              ) : (
                <TinyEvent x={p.x} y={p.y} kind={ev.kind} signed={g(scene.signed)} glow={bump(g(scene.anatomy), 0, 1)} />
              )}
            </g>
            <Txt x={ev.at.x + off.x} y={ev.at.y + 104} size={30} weight={700} color={INK} opacity={clamp(u * 2 - 1)}>
              {ev.label}
            </Txt>
          </g>
        );
      })}
      {g(scene.signed) > 0.01 && morph < 0.99 && (
        <Txt x={640} y={470} size={30} weight={700} color={INK} opacity={g(scene.signed) * (1 - morph)}>
          each one a signed event
        </Txt>
      )}

      {/* ------------------------------------------------ the tokens */}
      {tallyOut < 0.99 &&
        CONTENT.map((c, k) => {
          const st = tokenState(k);
          if (st.appear <= 0.01) return null;
          let glow = 0;
          if (c === '+' && k === 0) glow += bump(g(scene.plusHi), 0, 1);
          if (c === '-') glow += bump(g(scene.minusIn), 0.5, 1) + 0.4 * bump(t, on21(), on21() + 1.4);
          if (k === 5) glow += bump(g(scene.fireHi), 0, 1);
          const fadeTiny = k === 0 || k === 5 ? clamp((morph - 0.4) / 0.6) : 1;
          return <Token key={k} c={c} x={st.p.x} y={st.p.y} r={st.r} glow={glow} opacity={fadeTiny * (1 - tallyOut)} stamp={(1 - st.inTally) * (1 - lblOut)} />;
        })}

      {/* line 1 labels */}
      {lblOut < 0.99 && (
        <g opacity={1 - lblOut}>
          <Txt x={TINY[0].at.x} y={TINY[0].at.y - 64} size={32} weight={800} color={INK} opacity={g(scene.kindLbl)}>
            kind 7
          </Txt>
          <Txt x={TINY[0].at.x} y={TINY[0].at.y + 76} size={26} weight={700} color={LIKE} opacity={g(scene.contentLbl)}>
            content: +
          </Txt>
        </g>
      )}
      {/* the count of reactions */}
      {arrive > 0 && tallyOut < 0.99 && t < voice.at(3) + 0.3 && (
        <g opacity={1 - clamp((t - voice.at(3)) / 0.3)}>
          <Txt x={1230} y={112} size={84} weight={800} color={INK} anchor="end">
            {String(visibleCount)}
            <tspan fontSize={30} fontWeight={600} fill={DIM} dx={14}>
              reactions
            </tspan>
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ line 2: one reaction opened */}
      {open > 0.01 && openOut < 0.99 && (
        <g opacity={1 - openOut}>
          {(() => {
            const r = g(scene.rows);
            const x = 740;
            return (
              <g>
                <TagPill x={x} y={226} letter="e" value={ALICE_NOTE} color="#3f8fdc" w={250} opacity={clamp(r)} glow={bump(r, 0.5, 1.5) * 0.6} />
                <Txt x={x + 270} y={260} size={26} weight={700} anchor="start" color="#6cb4f4" opacity={clamp(r)}>
                  the note
                </Txt>
                <PPill p={P} x={x} y={290} who="A" w={250} opacity={clamp(r - 1)} glow={bump(r, 1.5, 2.5) * 0.6} />
                <Txt x={x + 270} y={324} size={26} weight={700} anchor="start" color={P_LIT} opacity={clamp(r - 1)}>
                  its author
                </Txt>
                <TagPill x={x} y={354} letter="k" value="1" color="#94a3b8" w={130} opacity={clamp(r - 2)} glow={bump(r, 2.5, 3.5) * 0.6} />
                <Txt x={x + 150} y={388} size={26} weight={700} anchor="start" color={INK} opacity={clamp(r - 2)}>
                  the kind it reacted to
                </Txt>
              </g>
            );
          })()}
          <RelayTower p={P} x={1180} y={500} s={0.8} lit={g(scene.file)} opacity={g(scene.relayIn)} name="relay" nameSize={22} />
          {g(scene.file) > 0 && g(scene.file) < 1 && (() => {
            const q = quadAt({ x: 900, y: 420 }, { x: 1180, y: 440 }, -40, g(scene.file));
            return <Token c="+" x={q.x} y={q.y} r={20} />;
          })()}
          {g(scene.file) >= 1 && <path d="M1166,412 l10,10 l18,-22" fill="none" stroke={GOOD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          <Txt x={1110} y={484} size={26} weight={700} anchor="end" color={INK} opacity={g(scene.fetchLbl)}>
            filter without fetching
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ line 3: the tally */}
      {(tU['+'] > 0 || tU.fire > 0 || tU['-'] > 0) && tallyOut < 0.99 && (
        <g opacity={1 - tallyOut}>
          <line x1={BASE_X} y1={150} x2={BASE_X} y2={410} stroke={DIM} strokeWidth={3} />
          {[
            { c: '+' as Content, n: 7 },
            { c: '-' as Content, n: 1 },
            { c: 'fire' as Content, n: 3 },
          ].map(({ c, n }) => {
            const u = tU[c];
            const x = BASE_X + 30 + n * STEP - 12;
            return (
              <Txt key={c} x={x} y={ROW[c] + 20} size={56} weight={800} anchor="start" color={tint(c)} opacity={clamp(u * 2 - 1)}>
                {String(n)}
              </Txt>
            );
          })}
          {/* votes / just display */}
          <g opacity={g(scene.votes)}>
            <path d={`M1150,${ROW['+'] - 22} h14 v${ROW['-'] - ROW['+'] + 44} h-14`} fill="none" stroke={INK} strokeWidth={3} />
            <Txt x={1176} y={(ROW['+'] + ROW['-']) / 2 + 10} size={28} weight={700} anchor="start" color={INK}>
              votes
            </Txt>
          </g>
          <Txt x={BASE_X + 30 + 3 * STEP + 70} y={ROW.fire + 10} size={28} weight={700} anchor="start" color={FIRE} opacity={g(scene.display)}>
            just display
          </Txt>
          <g opacity={g(scene.countRelay)}>
            <RelayTower p={P} x={760} y={540} s={0.6} lit={0.6} />
            <Txt x={800} y={524} size={26} weight={700} anchor="start" color={RELAY_LIT}>
              or ask a relay: COUNT
            </Txt>
          </g>
        </g>
      )}

      {/* ------------------------------------------------ line 4/5: envelopes */}
      {env > 0.01 && envOut < 0.99 && (
        <g opacity={(1 - envOut) * clamp(env * 1.4)}>
          <Envelope p={P} x={E6.x} y={E6.y} w={E6.w} h={E6.h} flap={g(scene.flap)} color={RELAY_LIT}>
            {json < 0.99 && env6 < 0.01 && (
              <NoteCard p={P} r={cardR} who="A" words="welcome to nostr!" id={`id ${ALICE_NOTE}`} kind={null} opacity={1 - json} />
            )}
            {json > 0.01 && (
              <g opacity={json}>
                <rect x={windowR.x} y={windowR.y} width={windowR.w} height={windowR.h} rx={12} fill="#0b111c" stroke={RELAY_LIT} strokeOpacity={0.4} />
                {JSON_LINES.map((l, i) => (
                  <text key={i} x={windowR.x + 20} y={windowR.y + 52 + i * 50 * ky} fontSize={Math.max(20, 26 * ky)} fill="#cbd5e1" fontFamily={colorsMono}>
                    {env6 > 0.5 && i > 0 ? (i === 1 ? '"content":…' : '') : l}
                  </text>
                ))}
              </g>
            )}
          </Envelope>
          <g transform={`rotate(-8 ${E6.x + E6.w - 80} ${E6.y + 4})`}>
            <rect x={E6.x + E6.w - 150} y={E6.y - 26} width={140} height={54} rx={10} fill="#0b111c" stroke={INK} strokeWidth={3} />
            <Txt x={E6.x + E6.w - 80} y={E6.y + 12} size={32} weight={800} color={INK} halo={false}>
              kind 6
            </Txt>
          </g>
          {env6 < 0.5 && (
            <g opacity={1 - env6 * 2}>
              <EPill p={P} x={E6.x + 40} y={E6.y + E6.h - 80} id={ALICE_NOTE} relay={RELAY_URL} show={[1, 1, 1, 0]} relayW={250} opacity={g(scene.addr)} glow={bump(g(scene.addr), 0, 1)} />
              <Txt x={E6.x - 24} y={E6.y + 132} size={26} weight={700} anchor="end" color={INK} opacity={g(scene.wholeLbl)}>
                the whole note,
              </Txt>
              <Txt x={E6.x - 24} y={E6.y + 164} size={26} weight={700} anchor="end" color={INK} opacity={g(scene.wholeLbl)}>
                inside
              </Txt>
              <Txt x={E6.x - 24} y={E6.y + E6.h - 40} size={26} weight={700} anchor="end" color="#6cb4f4" opacity={g(scene.addr)}>
                e + relay hint
              </Txt>
            </g>
          )}
        </g>
      )}
      {/* to followers */}
      {g(scene.followers) > 0.01 && (
        <g opacity={g(scene.followers)}>
          {[0, 1, 2].map((i) => {
            const fp = { x: 1150, y: 200 + i * 120 };
            const a = { x: 940, y: 300 };
            const u = clamp(g(scene.ship) * 1.4 - i * 0.2);
            const q = quadAt(a, fp, -30 + i * 30, u);
            return (
              <g key={i}>
                <DrawPath d={quadPath(a, fp, -30 + i * 30)} color={RELAY_LIT} width={2.5} dash="6 8" opacity={0.7} />
                <Person x={fp.x} y={fp.y} r={30} />
                {u > 0 && u < 1 && (
                  <g>
                    <rect x={q.x - 24} y={q.y - 16} width={48} height={32} rx={5} fill="#2a3040" stroke={RELAY_LIT} strokeWidth={2} />
                    <path d={`M${q.x - 22},${q.y - 14} L${q.x},${q.y + 2} L${q.x + 22},${q.y - 14}`} fill="none" stroke={RELAY_LIT} strokeWidth={2} />
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={1150} y={140} size={28} weight={700} color={INK}>
            to followers
          </Txt>
        </g>
      )}
      {g(scene.notPlain) > 0.01 && envOut < 0.99 && (() => {
        const u = g(scene.env16);
        const np = g(scene.notPlain);
        const X = { x: 640 + (1 - u) * 120, y: 150, w: 520, h: 290 };
        const carry = g(scene.carry);
        const articleOp = carry < 1 ? 1 - clamp(carry * 2) : clamp((carry - 1.5) * 2);
        const fileOp = carry < 1 ? clamp(carry * 2 - 1) : 1 - clamp((carry - 1) * 2);
        return (
          <g opacity={1 - envOut}>
            <Envelope p={P} x={X.x} y={X.y} w={X.w} h={X.h} flap={0.25} color="#cbd5e1" opacity={u} />
            <ArticlePage x={X.x + 170} y={X.y + 64 - (1 - np) * 40} w={180} h={170} opacity={articleOp * np} accent={QUOTE} />
            <FileIcon x={X.x + 205} y={X.y + 70} w={110} h={150} opacity={fileOp} />
            <g opacity={u}>
            <g transform={`rotate(-8 ${X.x + X.w - 90} ${X.y + 4})`}>
              <rect x={X.x + X.w - 170} y={X.y - 26} width={160} height={54} rx={10} fill="#0b111c" stroke={INK} strokeWidth={3} />
              <Txt x={X.x + X.w - 90} y={X.y + 12} size={32} weight={800} color={INK} halo={false}>
                kind 16
              </Txt>
            </g>
            <TagPill x={X.x + 30} y={X.y + X.h - 70} letter="k" value="30023" color="#94a3b8" w={190} opacity={g(scene.kPill)} glow={bump(g(scene.kPill), 0, 1)} />
            <Txt x={X.x + X.w / 2} y={X.y + X.h + 50} size={28} weight={700} color={INK} opacity={clamp(carry * 2)}>
              any event
            </Txt>
            </g>
          </g>
        );
      })()}

      {/* ------------------------------------------------ line 6: Carol's quote */}
      {quote > 0.01 && (
        <g opacity={quote}>
          {/* q link: quote card → Alice's note */}
          <DrawPath d={quadPath({ x: QC.x + QC.w / 2, y: QC.y }, { x: cardR.x + cardR.w - 60, y: cardR.y + cardR.h }, -30)} p={g(scene.qLink)} color={QUOTE} width={4.5} />
          <NoteCard p={P} r={QC} who="C" kind={null} />
          {g(scene.embed) > 0.01 && (
            <g opacity={g(scene.embed)}>
              <rect x={QC.x + 24} y={QC.y + 76} width={250} height={92} rx={14} fill="#0e1420" stroke="#62a8ec" strokeOpacity={0.7} strokeWidth={2} />
              <Badge p={P} x={QC.x + 54} y={QC.y + 104} r={17} who="A" />
              <Txt x={QC.x + 80} y={QC.y + 112} size={24} weight={700} anchor="start" color="#62a8ec" halo={false}>
                Alice
              </Txt>
              <rect x={QC.x + 40} y={QC.y + 136} width={200} height={9} rx={4} fill={INK} opacity={0.55} />
              <rect x={QC.x + 40} y={QC.y + 152} width={140} height={9} rx={4} fill={INK} opacity={0.4} />
            </g>
          )}
          <TagPill x={QC.x + 290} y={QC.y + 98} letter="q" value="91c3…" color={QUOTE} w={160} opacity={g(scene.qTag)} glow={bump(g(scene.qTag), 0, 1)} valueSize={22} />
          <Txt x={QC.x + QC.w - 24} y={QC.y + 52} size={28} weight={800} anchor="end" color={QUOTE} opacity={g(scene.notE)}>
            q, not e
          </Txt>
          <Txt x={QC.x + QC.w / 2} y={QC.y + QC.h + 40} size={26} weight={700} color={QUOTE} opacity={g(scene.qTag)}>
            Carol's quote
          </Txt>
        </g>
      )}
      {g(scene.fence) > 0.01 && g(scene.quoteOut) < 0.99 && (
        <g opacity={1 - g(scene.quoteOut)}>
          <DrawPath d={`M${FENCE_X},300 L${FENCE_X},560`} p={g(scene.fence)} color={INK} width={5} />
          {Array.from({ length: 6 }, (_, i) => (
            <line key={i} x1={FENCE_X - 14} y1={318 + i * 44} x2={FENCE_X + 14} y2={318 + i * 44} stroke={INK} strokeWidth={4} opacity={clamp(g(scene.fence) * 6 - i)} />
          ))}
          <Txt x={FENCE_X} y={286} size={28} weight={800} color={INK} opacity={g(scene.fence)}>
            the fence
          </Txt>
          {g(scene.bounce) > 0 && g(scene.bounce) < 1 && (() => {
            const b = g(scene.bounce);
            const xIn = b < 0.5 ? lerp(QC.x - 10, FENCE_X + 18, b * 2) : lerp(FENCE_X + 18, QC.x - 40, (b - 0.5) * 2);
            const dir = b < 0.5 ? -1 : 1;
            return (
              <g>
                <line x1={xIn - dir * 40} y1={420} x2={xIn} y2={420} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
                <path d={`M${xIn},420 l${-dir * -14},-10 v20 z`} transform={`rotate(${dir > 0 ? 180 : 0} ${xIn} 420)`} fill={BAD} />
              </g>
            );
          })()}
          <Txt x={FENCE_X - 20} y={540} size={26} weight={700} anchor="end" color={BAD} opacity={g(scene.notReply)}>
            not a reply
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ line 7: the vocabulary */}
      {rowsEnd[0] > 0.01 && (
        <g>
          {ROWS_END.map((r, i) => {
            const u = rowsEnd[i];
            if (u <= 0.01) return null;
            const x = 800 + (1 - u) * 80;
            return (
              <g key={i} opacity={u}>
                {i === 0 && <Token c="+" x={x} y={r.y} r={40} stamp={0} />}
                {i === 1 && (
                  <g>
                    <Envelope p={P} x={x - 46} y={r.y - 32} w={92} h={64} flap={1} />
                  </g>
                )}
                {i === 2 && (
                  <g>
                    <rect x={x - 44} y={r.y - 34} width={88} height={68} rx={10} fill={`url(#${P}-card)`} stroke={QUOTE} strokeWidth={2.5} />
                    <rect x={x - 26} y={r.y - 16} width={52} height={10} rx={4} fill={QUOTE} opacity={0.8} />
                    <rect x={x - 26} y={r.y + 2} width={40} height={8} rx={4} fill={DIM} />
                  </g>
                )}
                <Txt x={x + 64} y={r.y + 11} size={34} weight={700} anchor="start" color={INK}>
                  {r.name}
                </Txt>
                <Txt x={x + 64 + r.name.length * 19 + 26} y={r.y + 11} size={34} weight={800} anchor="start" color={[LIKE, RELAY_LIT, QUOTE][i]} opacity={means[i]}>
                  {r.label}
                </Txt>
              </g>
            );
          })}
          <Txt x={640} y={110} size={40} weight={800} color={INK} opacity={g(scene.vocab)}>
            a vocabulary, not a platform
          </Txt>
        </g>
      )}
    </g>
  );
}

const on21 = () => voice.on(1, 'a minus');
const mixPt = (a: Pt, b: Pt, u: number): Pt => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
export const vizScene = () => scene;
