// Threads and Reactions, chapter 4: mentions ride inside the words, comments carry two pointers.
// A note with a nostr: address in its sentence; the same bytes rendered raw and as @Derek; a p tag
// that decides whether Derek hears; then a long-form article whose kind 1111 comment carries a
// capital band (the root) and a lowercase band (the parent); a nested reply swings only the
// lowercase band; the fence between kind 1 replies and comments; and the chain that is not stored.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ArticlePage,
  BAD,
  Badge,
  Bell,
  CastDefs,
  DEREK_LIT,
  DIM,
  DrawPath,
  ExampleTag,
  FileIcon,
  Glow,
  INK,
  MONO,
  MiniE,
  NoteCard,
  P_LIT,
  PPill,
  Ping,
  REPLY,
  REPLY_LIT,
  ROOT,
  ROOT_LIT,
  RectGlow,
  RelayTower,
  TagPill,
  Txt,
  UI,
  bump,
  clamp,
  lerp,
  quadAt,
  quadPath,
  rectMix,
} from './cast';
import type { CardRect, Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const P = 'nips-threads-and-reactions-4';
const ADDR = 'nostr:nprofile1qqsw3d…';

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------
const NOTE_BIG: CardRect = { x: 190, y: 120, w: 900, h: 330 };
const NOTE_PUB: CardRect = { x: 50, y: 150, w: 570, h: 260 };
const NOTE_READ: CardRect = { x: 660, y: 150, w: 570, h: 260 };
const NOTE_P: CardRect = { x: 70, y: 120, w: 820, h: 330 };

interface Page {
  x: number;
  y: number;
  w: number;
  h: number;
}
const ART_BIG: Page = { x: 470, y: 80, w: 340, h: 420 };
const ART_LEFT: Page = { x: 60, y: 110, w: 280, h: 360 };
const ART_TOP: Page = { x: 60, y: 70, w: 230, h: 250 };
const COM_SMALL: CardRect = { x: 860, y: 330, w: 330, h: 110 };
const COM_BIG: CardRect = { x: 420, y: 70, w: 810, h: 440 };
const COM_MINI: CardRect = { x: 60, y: 390, w: 300, h: 86 };

// bands inside the big comment card
const BAND_H = 112;
const bandY = (r: CardRect, i: number) => r.y + 178 + i * (BAND_H + 16);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // ---- the note with the mention ----
  const note = tl.channel<CardRect>('note', NOTE_BIG);
  const noteIn = tl.channel('noteIn', 0);
  tl.tween(noteIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  const addrHi = tl.channel('addrHi', 0);
  tl.tween(addrHi, 1, { at: on(0, 'name lives') - 0.05, dur: 0.5, ease: ease.enter });
  const insideLbl = tl.channel('insideLbl', 0);
  tl.tween(insideLbl, 1, { at: on(0, 'inside the words') - 0.05, dur: 0.5, ease: ease.enter });
  const prefixHi = tl.channel('prefixHi', 0);
  tl.tween(prefixHi, 1, { at: on(0, 'nostr colon') - 0.05, dur: 1.2, ease: ease.linear });
  const pasted = tl.channel('pasted', 0); // the address drops into the sentence
  tl.tween(pasted, 1, { at: on(0, 'pasted') - 0.1, dur: 0.8, ease: ease.pop });
  const tagsEmpty = tl.channel('tagsEmpty', 0);
  tl.tween(tagsEmpty, 1, { at: on(0, 'Not with a tag') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1: two renderings
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.at(1) - 0.2, dur: 1.2, ease: ease.move });
  const pubLbl = tl.channel('pubLbl', 0);
  tl.tween(pubLbl, 1, { at: on(1, 'Publishers') - 0.05, dur: 0.5, ease: ease.enter });
  const readLbl = tl.channel('readLbl', 0);
  tl.tween(readLbl, 1, { at: on(1, 'Reader clients') - 0.05, dur: 0.5, ease: ease.enter });
  const steps = tl.channel('steps', 0); // 0..3 steps lit, 4 = swapped
  tl.tween(steps, 1, { at: on(1, 'spot it') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(steps, 2, { at: on(1, 'decode') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(steps, 3, { at: on(1, 'fetch the profile') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(steps, 4, { at: on(1, 'swap') - 0.05, dur: 0.8, ease: ease.move });
  const travel = tl.channel('travel', 0); // the address travels from publisher to reader along the steps
  tl.tween(travel, 1, { at: on(1, 'spot it') - 0.05, dur: on(1, 'swap') + 0.5 - on(1, 'spot it'), ease: ease.linear });
  const sameBytes = tl.channel('sameBytes', 0);
  tl.tween(sameBytes, 1, { at: on(1, 'Same bytes') - 0.05, dur: 0.5, ease: ease.enter });
  const splitBack = tl.channel('splitBack', 0);
  tl.tween(splitBack, 1, { at: voice.at(2) - 0.2, dur: 1.0, ease: ease.move });

  // line 2: Derek and the p tag
  tl.tween(note, NOTE_P, { at: voice.at(2) - 0.2, dur: 1.0, ease: ease.move });
  const derek = tl.channel('derek', 0);
  tl.tween(derek, 1, { at: on(2, 'Derek') - 0.1, dur: 0.6, ease: ease.enter });
  const toggle = tl.channel('toggle', 0); // 1 = p tag included
  tl.tween(toggle, 1, { at: on(2, 'Add a p tag') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(toggle, 0, { at: on(2, 'Leave the tag off') - 0.05, dur: 0.4, ease: ease.move });
  const pDrop = tl.channel('pDrop', 0);
  tl.tween(pDrop, 1, { at: on(2, 'Add a p tag') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(pDrop, 0, { at: on(2, 'Leave the tag off') - 0.05, dur: 0.6, ease: ease.move });
  const relayLit = tl.channel('relayLit', 0);
  tl.tween(relayLit, 1, { at: on(2, 'relays that watch') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(relayLit, 0, { at: on(2, 'Leave the tag') - 0.05, dur: 0.5, ease: ease.move });
  const ping = tl.channel('ping', 0);
  tl.tween(ping, 1, { at: on(2, 'relays that watch') + 0.3, dur: 1.0, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: on(2, 'light up') - 0.05, dur: 1.4, ease: ease.linear });
  const notified = tl.channel('notified', 0);
  tl.tween(notified, 1, { at: on(2, 'light up') - 0.05, dur: 0.5, ease: ease.enter });
  const whisper = tl.channel('whisper', 0);
  tl.tween(whisper, 1, { at: on(2, 'whisper') - 0.1, dur: 0.6, ease: ease.enter });
  const silent = tl.channel('silent', 0);
  tl.tween(silent, 1, { at: on(2, 'silent') - 0.05, dur: 0.6, ease: ease.move });
  const noteOut = tl.channel('noteOut', 0);
  tl.tween(noteOut, 1, { at: voice.at(3) - 0.1, dur: 0.7, ease: ease.move });

  // line 3: an article, and the comment kind
  const art = tl.channel<Page>('art', ART_BIG);
  const artIn = tl.channel('artIn', 0);
  tl.tween(artIn, 1, { at: on(3, 'replying') - 0.1, dur: 0.7, ease: ease.enter });
  const others = tl.channel<number[]>('others', [0, 0]); // a file, a website
  tl.tween(others, [1, 0], { at: on(3, 'a file') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(others, [1, 1], { at: on(3, 'a website') - 0.05, dur: 0.5, ease: ease.enter });
  const notNotes = tl.channel('notNotes', 0);
  tl.tween(notNotes, 1, { at: on(3, 'not notes') - 0.05, dur: 0.5, ease: ease.enter });
  const com = tl.channel<CardRect>('com', { ...COM_SMALL, x: 1320 });
  const comIn = tl.channel('comIn', 0);
  tl.tween(com, COM_SMALL, { at: on(3, 'kind eleven') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(comIn, 1, { at: on(3, 'kind eleven') - 0.2, dur: 0.5, ease: ease.enter });
  const attach = tl.channel('attach', 0);
  tl.tween(attach, 1, { at: on(3, 'the comment') - 0.05, dur: 0.6, ease: ease.draw });
  const othersOut = tl.channel('othersOut', 0);
  tl.tween(othersOut, 1, { at: voice.at(4) - 0.2, dur: 0.6, ease: ease.move });

  // line 4: two pointers in two bands
  tl.tween(art, ART_LEFT, { at: voice.at(4) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(com, COM_BIG, { at: voice.at(4) - 0.2, dur: 1.1, ease: ease.move });
  const twoLines = tl.channel('twoLines', 0);
  tl.tween(twoLines, 1, { at: on(4, 'two complete') - 0.05, dur: 1.0, ease: ease.draw });
  const caps = tl.channel('caps', 0); // 0..3 capital pills
  tl.tween(caps, 1, { at: on(4, 'capital A') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(caps, 2, { at: on(4, 'capital K') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(caps, 3, { at: on(4, 'capital P') - 0.05, dur: 0.5, ease: ease.enter });
  const pin = tl.channel('pin', 0);
  tl.tween(pin, 1, { at: on(4, 'pin the root') - 0.05, dur: 0.5, ease: ease.pop });
  const which = tl.channel('which', 0); // 0..3, A K P glow in turn
  tl.tween(which, 1, { at: on(4, 'which article') - 0.05, dur: 0.3, ease: ease.linear });
  tl.tween(which, 2, { at: on(4, 'what kind') - 0.05, dur: 0.3, ease: ease.linear });
  tl.tween(which, 3, { at: on(4, 'whose') - 0.05, dur: 0.3, ease: ease.linear });
  tl.tween(which, 4, { at: on(4, 'whose') + 0.9, dur: 0.3, ease: ease.linear });
  const lower = tl.channel('lower', 0);
  tl.tween(lower, 1, { at: on(4, 'Lowercase') - 0.05, dur: 0.8, ease: ease.enter });
  const parentLbl = tl.channel('parentLbl', 0);
  tl.tween(parentLbl, 1, { at: on(4, 'immediate parent') - 0.05, dur: 0.5, ease: ease.enter });
  const firstLbl = tl.channel('firstLbl', 0);
  tl.tween(firstLbl, 1, { at: on(4, 'first comment') - 0.05, dur: 0.5, ease: ease.enter });
  const both = tl.channel('both', 0);
  tl.tween(both, 1, { at: on(4, 'both point') - 0.05, dur: 1.2, ease: ease.linear });

  // line 5: nest a reply
  const nest = tl.channel('nest', 0);
  tl.tween(nest, 1, { at: on(5, 'Nest') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(art, ART_TOP, { at: on(5, 'Nest') - 0.05, dur: 1.2, ease: ease.move });
  const budge = tl.channel('budge', 0);
  tl.tween(budge, 1, { at: on(5, 'capitals do not budge') - 0.05, dur: 1.4, ease: ease.linear });
  const swing = tl.channel('swing', 0);
  tl.tween(swing, 1, { at: on(5, 'swing') - 0.1, dur: 1.1, ease: ease.move });
  const room = tl.channel('room', 0);
  tl.tween(room, 1, { at: on(5, 'the room') - 0.05, dur: 0.5, ease: ease.enter });
  const chair = tl.channel('chair', 0);
  tl.tween(chair, 1, { at: on(5, 'the chair') - 0.05, dur: 0.5, ease: ease.enter });
  const comOut = tl.channel('comOut', 0);
  tl.tween(comOut, 1, { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.move });

  // line 6: the fence
  const fence = tl.channel('fence', 0);
  tl.tween(fence, 1, { at: voice.at(6) - 0.1, dur: 0.9, ease: ease.draw });
  const left = tl.channel('left', 0);
  tl.tween(left, 1, { at: on(6, 'a plain note') - 0.1, dur: 0.6, ease: ease.enter });
  const reach = tl.channel('reach', 0);
  tl.tween(reach, 1, { at: on(6, 'may reply') - 0.05, dur: 1.2, ease: ease.move });
  const stop = tl.channel('stop', 0);
  tl.tween(stop, 1, { at: on(6, 'only to a plain') - 0.05, dur: 0.4, ease: ease.pop });
  const right = tl.channel('right', 0);
  tl.tween(right, 1, { at: on(6, 'anything else') - 0.1, dur: 0.7, ease: ease.enter });
  const fenceGlow = tl.channel('fenceGlow', 0);
  tl.tween(fenceGlow, 1, { at: on(6, 'fence between') - 0.05, dur: 0.5, ease: ease.enter });
  const fenceOut = tl.channel('fenceOut', 0);
  tl.tween(fenceOut, 1, { at: voice.end(6) + 0.1, dur: 0.6, ease: ease.move });

  // line 7: the chain
  const chain = tl.channel('chain', 0);
  tl.tween(chain, 1, { at: voice.at(7) - 0.2, dur: 1.0, ease: ease.move });
  const mentionsLbl = tl.channel('mentionsLbl', 0);
  tl.tween(mentionsLbl, 1, { at: on(7, 'mentions') - 0.05, dur: 0.5, ease: ease.enter });
  const deepBands = tl.channel('deepBands', 0);
  tl.tween(deepBands, 1, { at: on(7, 'two pointers') - 0.05, dur: 0.6, ease: ease.enter });
  const rootLine = tl.channel('rootLine', 0);
  tl.tween(rootLine, 1, { at: on(7, 'the root') - 0.05, dur: 0.6, ease: ease.draw });
  const parentLine = tl.channel('parentLine', 0);
  tl.tween(parentLine, 1, { at: on(7, 'the parent') - 0.05, dur: 0.5, ease: ease.draw });
  const rest = tl.channel('rest', 0);
  tl.tween(rest, 1, { at: on(7, 'The rest') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, life, note, noteIn, addrHi, insideLbl, prefixHi, pasted, tagsEmpty, split, pubLbl, readLbl, steps, travel,
    sameBytes, splitBack, derek, toggle, pDrop, relayLit, ping, ring, notified, whisper, silent, noteOut, art, artIn,
    others, notNotes, com, comIn, attach, othersOut, twoLines, caps, pin, which, lower, parentLbl, firstLbl, both, nest, budge,
    swing, room, chair, comOut, fence, left, reach, stop, right, fenceGlow, fenceOut, chain, mentionsLbl, deepBands,
    rootLine, parentLine, rest,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Article({ r, opacity = 1, glow = 0, title = true }: { r: Page; opacity?: number; glow?: number; title?: boolean }) {
  if (opacity <= 0.01) return null;
  const big = r.w > 260;
  return (
    <g opacity={opacity}>
      <RectGlow x={r.x} y={r.y} w={r.w} h={r.h} r={12} color={ROOT_LIT} opacity={glow} />
      <ArticlePage x={r.x} y={r.y} w={r.w} h={r.h} accent={ROOT_LIT} />
      <rect x={r.x + 14} y={r.y + 12} width={r.w - 28} height={big ? 58 : 46} rx={6} fill="#e9edf3" />
      {title && (
        <text x={r.x + 18} y={r.y + (big ? 50 : 44)} fontSize={big ? 28 : 22} fontWeight={800} fill="#1e293b" fontFamily={UI}>
          {big ? 'a long-form article' : 'an article'}
        </text>
      )}
      <rect x={r.x + r.w - (big ? 120 : 96)} y={r.y + r.h - (big ? 56 : 46)} width={big ? 104 : 84} height={big ? 40 : 34} rx={8} fill={ROOT} />
      <text x={r.x + r.w - (big ? 68 : 54)} y={r.y + r.h - (big ? 28 : 22)} fontSize={big ? 24 : 20} fontWeight={800} fill="#fff" textAnchor="middle" fontFamily={MONO}>
        30023
      </text>
    </g>
  );
}

function Website({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={200} height={130} rx={12} fill="#1b2433" stroke="#94a3b8" strokeWidth={2.5} />
      <rect x={x} y={y} width={200} height={30} rx={12} fill="#2a3445" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 18 + i * 16} cy={y + 15} r={5} fill={['#fb7185', '#fbbf24', '#34d399'][i]} />
      ))}
      <circle cx={x + 100} cy={y + 82} r={30} fill="none" stroke="#94a3b8" strokeWidth={3} />
      <ellipse cx={x + 100} cy={y + 82} rx={13} ry={30} fill="none" stroke="#94a3b8" strokeWidth={2.5} />
      <line x1={x + 70} y1={y + 82} x2={x + 130} y2={y + 82} stroke="#94a3b8" strokeWidth={2.5} />
    </g>
  );
}

/** One band of pointer pills. */
function Band({
  x,
  y,
  w,
  color,
  fill,
  caption,
  captionOp = 1,
  opacity = 1,
  children,
}: {
  x: number;
  y: number;
  w: number;
  color: string;
  fill: string;
  caption: string;
  captionOp?: number;
  opacity?: number;
  children?: React.ReactNode;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={BAND_H} rx={18} fill={fill} fillOpacity={0.22} stroke={color} strokeOpacity={0.7} strokeWidth={2} />
      <Txt x={x + 18} y={y + 32} size={24} weight={700} anchor="start" color={color} opacity={captionOp}>
        {caption}
      </Txt>
      {children}
    </g>
  );
}

const CAP_PILLS = [
  { letter: 'A', value: '30023:3c9849…:f9347ca7', w: 340, vs: 20 },
  { letter: 'K', value: '30023', w: 160, vs: 24 },
  { letter: 'P', value: '3c9849…', w: 180, vs: 24 },
];

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const t = s.t;
  const split = g(scene.split) * (1 - g(scene.splitBack));
  const noteBase = g(scene.note);
  const noteOut = g(scene.noteOut);
  const steps = g(scene.steps);

  // ---------------- the mention note (lines 0-2)
  const renderSentence = (r: CardRect, mode: 'raw' | 'name' | 'auto', op: number, key: string) => {
    if (op <= 0.01) return null;
    const big = r.w > 700;
    const fs = big ? 44 : 32;
    const x0 = r.x + 34;
    const y1 = r.y + (big ? 150 : 126);
    const y2 = y1 + (big ? 66 : 50);
    const showName = mode === 'name' || (mode === 'auto' && steps >= 3.5);
    const addrX = x0 + (big ? 218 : 158);
    const pasted = g(scene.pasted);
    const addrHi = g(scene.addrHi);
    const prefixHi = bump(g(scene.prefixHi), 0, 1);
    const addrW = big ? 520 : 380;
    return (
      <g key={key} opacity={op}>
        <text x={x0} y={y1} fontSize={fs} fontWeight={500} fill={INK} fontFamily={UI}>
          thanks to
        </text>
        {!showName && (
          <g>
            <RectGlow x={addrX - 8} y={y1 - fs * 0.85} w={addrW + 16} h={fs * 1.15} r={10} color={DEREK_LIT} opacity={Math.max(addrHi * 0.5, bump(pasted, 0, 1))} />
            <text x={addrX} y={y1} fontSize={fs * 0.86} fontWeight={600} fill={DEREK_LIT} fontFamily={MONO}>
              <tspan fill={prefixHi > 0.1 ? '#ffffff' : DEREK_LIT} fontWeight={prefixHi > 0.1 ? 800 : 600}>
                nostr:
              </tspan>
              nprofile1qqsw3d…
            </text>
          </g>
        )}
        {showName && (
          <g>
            <Badge p={P} x={addrX + fs * 0.45} y={y1 - fs * 0.33} r={Math.max(16, fs * 0.42)} who="D" />
            <text x={addrX + fs} y={y1} fontSize={fs} fontWeight={700} fill={DEREK_LIT} fontFamily={UI}>
              @Derek
            </text>
            <line x1={addrX + fs} y1={y1 + 6} x2={addrX + fs + fs * 3.2} y2={y1 + 6} stroke={DEREK_LIT} strokeWidth={3} />
          </g>
        )}
        <text x={x0} y={y2} fontSize={fs} fontWeight={500} fill={INK} fontFamily={UI}>
          for the help
        </text>
      </g>
    );
  };

  const pubR = rectMix(noteBase, NOTE_PUB, split);
  const readR = rectMix(noteBase, NOTE_READ, split);
  const noteOp = g(scene.noteIn) * (1 - noteOut);
  const toggle = g(scene.toggle);
  const pDrop = g(scene.pDrop);
  const derek = g(scene.derek) * (1 - noteOut);
  const DEREK = { x: 1130, y: 200 };
  const silent = g(scene.silent);
  const tagsRowY = (r: CardRect) => r.y + r.h - 86;

  // ---------------- article / comments (lines 3-5)
  const art = g(scene.art);
  const artIn = g(scene.artIn) * (1 - clamp(g(scene.fence) * 3));
  const comR = g(scene.com);
  const comIn = g(scene.comIn) * (1 - g(scene.comOut));
  const nest = g(scene.nest);
  const swing = g(scene.swing);
  const caps = g(scene.caps);
  const lower = g(scene.lower);
  const which = g(scene.which);
  const both = g(scene.both);
  const comBig = clamp((comR.w - 500) / 200);
  const artAnchor = { x: art.x + art.w, y: art.y + art.h * 0.45 };
  const bobMini = rectMix({ ...COM_BIG }, COM_MINI, nest);
  const parentAnchor = { x: COM_MINI.x + COM_MINI.w, y: COM_MINI.y + COM_MINI.h / 2 };

  const capRow = (r: CardRect, op: number, glowFn: (i: number) => number) => {
    let x = r.x + 24;
    return CAP_PILLS.map((pp, i) => {
      const u = clamp(caps - i);
      const el = <TagPill key={pp.letter} x={x} y={bandY(r, 0) + 50} letter={pp.letter} value={pp.value} color={ROOT_LIT} w={pp.w} valueSize={pp.vs} opacity={u * op} glow={glowFn(i)} />;
      x += pp.w + 14;
      return el;
    });
  };
  const lowRow = (r: CardRect, op: number, sw: number) => {
    const x0 = r.x + 24;
    const y = bandY(r, 1) + 50;
    const first = sw < 0.5;
    const flip = 1 - Math.abs(sw * 2 - 1); // squash through the swap
    const sy = () => `translate(0 ${y + 25}) scale(1 ${Math.max(0.05, 1 - flip)}) translate(0 ${-(y + 25)})`;
    return (
      <g opacity={op}>
        <g transform={sy()}>
          <TagPill x={x0} y={y} letter={first ? 'a' : 'e'} value={first ? undefined : "Bob's comment"} color={REPLY_LIT} w={first ? 54 : 340} />
          <TagPill x={first ? x0 + 70 : x0 + 354} y={y} letter="k" value={first ? undefined : '1111'} color={REPLY_LIT} w={first ? 54 : 160} />
          {first ? (
            <TagPill x={x0 + 140} y={y} letter="p" color={REPLY_LIT} w={54} />
          ) : (
            <g>
              <TagPill x={x0 + 528} y={y} letter="p" color={REPLY_LIT} w={180} />
              <Badge p={P} x={x0 + 528 + 82} y={y + 25} r={18} who="B" />
              <text x={x0 + 528 + 106} y={y + 33} fontSize={22} fontWeight={600} fill="#e8eef7" fontFamily={MONO}>
                5d1f…
              </text>
            </g>
          )}
        </g>
      </g>
    );
  };

  // the big comment: Bob's first comment until it nests, then Carol's reply
  const bigWho = nest > 0.5 ? 'C' : 'B';
  const bigWords = nest > 0.5 ? 'This is a reply to "Great post!"' : 'Great post!';
  const bigOp = nest > 0 && nest < 1 ? Math.abs(nest * 2 - 1) : 1;

  // ---------------- fence (line 6)
  const fence = g(scene.fence) * (1 - g(scene.fenceOut));
  const FX = 640;

  // ---------------- chain (line 7)
  const chain = g(scene.chain);
  const C1: CardRect = { x: 330, y: 120, w: 260, h: 80 };
  const C2: CardRect = { x: 400, y: 236, w: 260, h: 80 };
  const C3: CardRect = { x: 470, y: 352, w: 740, h: 170 };

  return (
    <g>
      <CastDefs p={P} />

      {/* ================================================= lines 0-2: the mention */}
      {noteOp > 0.01 && (
        <g>
          {/* publisher (or the single note) */}
          <NoteCard p={P} r={pubR} who="A" kind={null} opacity={noteOp}>
            {renderSentence(pubR, split > 0.3 ? 'raw' : 'auto', 1, 'pub')}
          </NoteCard>
          {split > 0.01 && (
            <NoteCard p={P} r={readR} who="A" kind={null} opacity={noteOp * clamp(split * 2 - 0.4)}>
              {renderSentence(readR, 'auto', 1, 'read')}
            </NoteCard>
          )}
          <ExampleTag x={pubR.x + pubR.w - 24} y={pubR.y + 46} anchor="end" opacity={noteOp * (1 - split)} />
          {/* tags row */}
          {(() => {
            const r = pubR;
            const y = tagsRowY(r);
            const op = noteOp * g(scene.tagsEmpty) * (1 - split);
            return (
              <g opacity={op}>
                <Txt x={r.x + 34} y={y + 36} size={26} weight={600} anchor="start" color={DIM} halo={false}>
                  tags
                </Txt>
                <rect x={r.x + 110} y={y} width={r.w - 400} height={54} rx={16} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="10 8" strokeDashoffset={-life * 12} />
                {pDrop > 0.01 && <PPill p={P} x={r.x + 118} y={y + 2 - (1 - pDrop) * 70} who="D" opacity={pDrop} glow={bump(pDrop, 0.5, 1)} />}
                {pDrop < 0.5 && (
                  <Txt x={r.x + 110 + (r.w - 400) / 2} y={y + 36} size={26} weight={500} color={DIM} halo={false} mono>
                    [ ]
                  </Txt>
                )}
              </g>
            );
          })()}
          {/* "inside the words" */}
          <Txt x={pubR.x + 34 + (pubR.w > 700 ? 218 : 158) + 200} y={pubR.y + 88} size={28} weight={700} color={DEREK_LIT} opacity={g(scene.insideLbl) * (1 - split) * (1 - clamp(derek * 2))}>
            inside the words
          </Txt>
          {/* line 1 labels and the decode track */}
          {split > 0.01 && (
            <g opacity={split}>
              <Txt x={NOTE_PUB.x + NOTE_PUB.w / 2} y={NOTE_PUB.y - 24} size={28} weight={700} color={DIM} opacity={g(scene.pubLbl)}>
                publisher writes
              </Txt>
              <Txt x={NOTE_READ.x + NOTE_READ.w / 2} y={NOTE_READ.y - 24} size={28} weight={700} color={DEREK_LIT} opacity={g(scene.readLbl)}>
                reader shows
              </Txt>
              {['spot it', 'decode key', 'fetch profile'].map((w, i) => {
                const lit = clamp(steps - i);
                const x = 300 + i * 270;
                return (
                  <g key={w} opacity={clamp((steps - i) * 3)}>
                    <rect x={x - 110} y={444} width={220} height={52} rx={26} fill={lit > 0.5 ? '#2a2145' : '#141b28'} stroke={DEREK_LIT} strokeOpacity={0.3 + 0.7 * lit} strokeWidth={2.5} />
                    <Txt x={x} y={478} size={24} weight={700} color={lit > 0.5 ? INK : DIM} halo={false}>
                      {w}
                    </Txt>
                    {i < 2 && <path d={`M${x + 118},470 h34 l-8,-7 m8,7 l-8,7`} fill="none" stroke={DIM} strokeWidth={3} opacity={lit} />}
                  </g>
                );
              })}
              {g(scene.travel) > 0 && g(scene.travel) < 1 && (() => {
                const u = g(scene.travel);
                const a = { x: NOTE_PUB.x + 300, y: NOTE_PUB.y + 115 };
                const b = { x: NOTE_READ.x + 260, y: NOTE_READ.y + 115 };
                const q = quadAt(a, b, 210, u);
                return <circle cx={q.x} cy={q.y} r={10} fill={DEREK_LIT} />;
              })()}
              <Txt x={640} y={556} size={30} weight={800} color={INK} opacity={g(scene.sameBytes)}>
                same bytes, two renderings
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 2: Derek, the relay, the toggle */}
      {derek > 0.01 && (
        <g opacity={derek}>
          <Glow x={DEREK.x} y={DEREK.y} r={110} color={DEREK_LIT} opacity={bump(g(scene.ring), 0, 1)} />
          <Badge p={P} x={DEREK.x} y={DEREK.y} r={50} who="D" dark={silent * 0.9} />
          <Txt x={DEREK.x} y={DEREK.y + 88} size={30} weight={700} color={DEREK_LIT}>
            Derek
          </Txt>
          <Bell x={DEREK.x + 46} y={DEREK.y - 44} s={1.1} ring={g(scene.ring)} opacity={g(scene.notified) * (1 - clamp(toggle < 0.5 && t > voice.on(2, 'Leave the tag') ? 1 : 0))} />
          <Ping x={DEREK.x} y={DEREK.y} u={g(scene.ring)} color={P_LIT} r={80} />
          <RelayTower p={P} x={985} y={420} s={0.85} lit={g(scene.relayLit)} tint={P_LIT} name="relay" nameSize={22} />
          {g(scene.ping) > 0 && g(scene.ping) < 1 && toggle > 0.5 && (() => {
            const q = quadAt({ x: 985, y: 330 }, DEREK, -40, g(scene.ping));
            return <circle cx={q.x} cy={q.y} r={10} fill={P_LIT} />;
          })()}
          {/* the switch */}
          <g>
            <rect x={NOTE_P.x + NOTE_P.w - 270} y={tagsRowY(NOTE_P) + 6} width={84} height={42} rx={21} fill={toggle > 0.5 ? P_LIT : '#334155'} />
            <circle cx={NOTE_P.x + NOTE_P.w - 249 + toggle * 42} cy={tagsRowY(NOTE_P) + 27} r={17} fill="#fff" />
            <Txt x={NOTE_P.x + NOTE_P.w - 172} y={tagsRowY(NOTE_P) + 36} size={24} weight={700} anchor="start" color={INK} halo={false}>
              {toggle > 0.5 ? 'p tag on' : 'p tag off'}
            </Txt>
          </g>
          <Txt x={DEREK.x} y={DEREK.y + 124} size={26} weight={700} color={P_LIT} opacity={g(scene.notified) * (toggle > 0.5 ? 1 : 0)}>
            notified
          </Txt>
          {/* the whisper */}
          {g(scene.whisper) > 0.01 && (
            <g opacity={g(scene.whisper)}>
              <path d={`M${NOTE_P.x + 360},${NOTE_P.y + 70} q0,-46 70,-46 h150 q70,0 70,46 q0,46 -70,46 h-110 l-30,22 l4,-22 h-14 q-70,0 -70,-46 z`} fill="#1d2433" stroke={DEREK_LIT} strokeDasharray="6 6" strokeWidth={2.5} />
              <Txt x={NOTE_P.x + 505} y={NOTE_P.y + 80} size={28} weight={700} color={DEREK_LIT} halo={false}>
                a whisper
              </Txt>
              <Txt x={DEREK.x} y={DEREK.y + 124} size={26} weight={700} color={DIM} opacity={silent}>
                not told
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ================================================= lines 3-5: the article and its comments */}
      {artIn > 0.01 && (
        <g opacity={artIn}>
          {/* line 3: other things that are not notes */}
          {g(scene.othersOut) < 0.99 && (
            <g opacity={1 - g(scene.othersOut)}>
              <FileIcon x={190} y={170} w={110} h={150} opacity={g(scene.others)[0]} />
              <Txt x={245} y={360} size={28} weight={700} color={INK} opacity={g(scene.others)[0]}>
                a file
              </Txt>
              <Website x={980} y={120} opacity={g(scene.others)[1]} />
              <Txt x={1080} y={290} size={28} weight={700} color={INK} opacity={g(scene.others)[1]}>
                a website
              </Txt>
              <Txt x={640} y={548} size={28} weight={700} color={DIM} opacity={g(scene.notNotes)}>
                things that are not notes
              </Txt>
            </g>
          )}
        </g>
      )}
      {artIn > 0.01 && <Article r={art} opacity={artIn} glow={bump(both, 0, 1) * 0.6 + bump(g(scene.budge), 0, 1) * 0.6} />}

      {/* the link from comment to article (line 3) */}
      {comIn > 0.01 && comBig < 0.5 && g(scene.attach) > 0 && (
        <DrawPath d={quadPath({ x: comR.x, y: comR.y + comR.h / 2 }, { x: art.x + art.w, y: art.y + art.h * 0.7 }, 20)} p={g(scene.attach)} color={ROOT_LIT} width={4} opacity={1 - comBig * 2} />
      )}

      {/* the two pointers (lines 4-5) */}
      {comIn > 0.01 && comBig > 0.5 && g(scene.twoLines) > 0 && (() => {
        const r = comR;
        const capA = { x: r.x, y: bandY(r, 0) + BAND_H / 2 };
        const lowA = { x: r.x, y: bandY(r, 1) + BAND_H / 2 };
        const lowTarget = { x: lerp(artAnchor.x, parentAnchor.x, swing), y: lerp(artAnchor.y + 40, parentAnchor.y, swing) };
        const pulse = bump(both, 0, 1);
        return (
          <g opacity={comIn}>
            <DrawPath d={quadPath(capA, artAnchor, -20)} p={g(scene.twoLines)} color={ROOT_LIT} width={5 + pulse * 2} />
            <DrawPath d={quadPath(lowA, lowTarget, 20)} p={g(scene.twoLines)} color={REPLY_LIT} width={5 + pulse * 2} />
            {g(scene.pin) > 0.01 && (
              <g opacity={g(scene.pin)} transform={`translate(${artAnchor.x} ${artAnchor.y - 6})`}>
                <circle r={12 + bump(g(scene.budge), 0, 1) * 4} fill={ROOT_LIT} />
                <circle r={5} fill="#0b0f18" />
              </g>
            )}
          </g>
        );
      })()}

      {/* Bob's first comment, shrinking to a mini card under the article */}
      {nest > 0.01 && comIn > 0.01 && (
        <NoteCard p={P} r={bobMini} who="B" kind={null} opacity={comIn * clamp(nest * 2)} />
      )}
      {nest > 0.6 && comIn > 0.01 && (
        <DrawPath d={quadPath({ x: COM_MINI.x + 110, y: COM_MINI.y }, { x: ART_TOP.x + 110, y: ART_TOP.y + ART_TOP.h }, 0)} color={ROOT_LIT} width={3.5} opacity={comIn} dash="7 7" />
      )}

      {/* the comment card */}
      {comIn > 0.01 && (
        <NoteCard
          p={P}
          r={comR}
          who={bigWho}
          words={comBig > 0.5 ? bigWords : 'kind 1111 = comment'}
          wordsSize={comBig > 0.5 ? 34 : 24}
          kind={null}
          opacity={comIn * bigOp}
        >
          {comBig > 0.5 && (
            <g opacity={clamp((comBig - 0.5) * 2)}>
              <Band
                x={comR.x + 12}
                y={bandY(comR, 0)}
                w={comR.w - 24}
                color={ROOT_LIT}
                fill={ROOT}
                caption={
                  g(scene.room) > 0.5
                    ? 'A K P: the room'
                    : g(scene.budge) > 0
                      ? 'A K P: still the article'
                      : which > 0 && nest < 0.5
                        ? 'A K P = the root: which article, what kind, whose'
                        : 'A K P = the root'
                }
                opacity={clamp(caps * 2)}
              >
                {capRow({ ...comR, x: comR.x + 12 }, 1, (i) => bump(which, i + 0.5, i + 1.5) * 0.9 + bump(g(scene.budge), 0, 1) * 0.6)}
              </Band>
              <Band
                x={comR.x + 12}
                y={bandY(comR, 1)}
                w={comR.w - 24}
                color={REPLY_LIT}
                fill={REPLY}
                caption={g(scene.chair) > 0.5 ? 'e k p: the chair' : swing > 0.5 ? "e k p: Bob's comment" : 'a k p = the parent'}
                captionOp={g(scene.parentLbl) > 0 || swing > 0 ? 1 : 0.85}
                opacity={lower}
              >
                {lowRow({ ...comR, x: comR.x + 12 }, 1, swing)}
              </Band>
              <Txt x={comR.x + comR.w - 30} y={bandY(comR, 1) + 32} size={24} weight={700} anchor="end" color={REPLY_LIT} opacity={g(scene.firstLbl) * (1 - nest)}>
                first comment: both point at the article
              </Txt>
            </g>
          )}
        </NoteCard>
      )}

      {/* ================================================= line 6: the fence */}
      {fence > 0.01 && (
        <g opacity={1 - g(scene.fenceOut)}>
          <RectGlow x={FX - 6} y={90} w={12} h={430} r={6} color={INK} opacity={g(scene.fenceGlow)} />
          <DrawPath d={`M${FX},90 L${FX},520`} p={fence} color={INK} width={6} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={FX - 16} y1={110 + i * 50} x2={FX + 16} y2={110 + i * 50} stroke={INK} strokeWidth={4} opacity={clamp(fence * 9 - i)} />
          ))}
          <Txt x={FX} y={70} size={28} weight={800} color={INK} opacity={g(scene.fenceGlow)}>
            the fence
          </Txt>
          {/* left: kind 1 notes with marked e tags */}
          <g opacity={g(scene.left)}>
            {[
              { who: 'A' as const, x: 90, y: 130, m: null },
              { who: 'B' as const, x: 160, y: 260, m: 'root' as const },
              { who: 'C' as const, x: 230, y: 390, m: 'reply' as const },
            ].map((n, i) => (
              <g key={i}>
                {i > 0 && <line x1={n.x - 30} y1={n.y} x2={n.x - 30} y2={n.y - 40} stroke={i === 1 ? ROOT_LIT : REPLY_LIT} strokeWidth={4} />}
                <NoteCard p={P} r={{ x: n.x - 60, y: n.y, w: 290, h: 90 }} who={n.who} kind={null} />
                {n.m && <MiniE p={P} x={n.x + 106} y={n.y + 25} marker={n.m} />}
              </g>
            ))}
            <Txt x={310} y={530} size={28} weight={700} color={INK}>
              kind 1 → kind 1 only
            </Txt>
          </g>
          {/* the reply that tries to cross */}
          {g(scene.reach) > 0.01 && (() => {
            const u = g(scene.reach);
            const x = lerp(330, FX - 190, u);
            return (
              <g>
                <rect x={x} y={180} width={170} height={60} rx={14} fill={`url(#${P}-card)`} stroke={BAD} strokeWidth={2.5} />
                <Txt x={x + 85} y={219} size={24} weight={700} color={INK} halo={false}>
                  kind 1
                </Txt>
                <path d={`M${x + 172},210 h${10 + u * 2}`} stroke={BAD} strokeWidth={4} />
                {g(scene.stop) > 0.01 && (
                  <g opacity={g(scene.stop)} transform={`translate(${FX} 210) scale(${g(scene.stop)})`}>
                    <circle r={30} fill="#3b0d16" stroke={BAD} strokeWidth={4} />
                    <path d="M-12,-12 L12,12 M12,-12 L-12,12" stroke={BAD} strokeWidth={6} strokeLinecap="round" />
                  </g>
                )}
              </g>
            );
          })()}
          {/* right: everything else gets a comment */}
          <g opacity={g(scene.right)}>
            <Article r={{ x: 720, y: 110, w: 170, h: 200 }} title={false} />
            <FileIcon x={940} y={120} w={90} h={120} />
            <Website x={1040} y={290} />
            {[
              { x: 760, y: 340 },
              { x: 930, y: 270 },
              { x: 1060, y: 440 },
            ].map((c, i) => (
              <g key={i}>
                <rect x={c.x} y={c.y} width={120} height={44} rx={12} fill={`url(#${P}-card)`} stroke={ROOT_LIT} strokeWidth={2} />
                <Txt x={c.x + 60} y={c.y + 31} size={22} weight={800} color={ROOT_LIT} halo={false}>
                  1111
                </Txt>
              </g>
            ))}
            <Txt x={960} y={548} size={28} weight={700} color={INK}>
              anything else: kind 1111 comment
            </Txt>
          </g>
        </g>
      )}

      {/* ================================================= line 7: the chain */}
      {chain > 0.01 && (
        <g opacity={chain}>
          <Article r={ART_TOP} glow={bump(g(scene.rootLine), 0, 1) * 0.6} />
          {/* the comment chain */}
          <g>
            <rect x={C1.x} y={C1.y} width={C1.w} height={C1.h} rx={16} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 8" />
            <Txt x={C1.x + 20} y={C1.y + 50} size={24} weight={600} anchor="start" color={DIM} halo={false}>
              comment 1
            </Txt>
            <line x1={C1.x + 40} y1={C1.y + C1.h} x2={C2.x + 30} y2={C2.y} stroke={DIM} strokeWidth={2.5} strokeDasharray="6 7" />
            <NoteCard p={P} r={C2} who="B" kind={null} />
            <Txt x={C2.x + C2.w - 18} y={C2.y + 52} size={22} weight={600} anchor="end" color={DIM} halo={false}>
              comment 2
            </Txt>
            <Txt x={C1.x + C1.w + 24} y={C1.y + 50} size={26} weight={700} anchor="start" color={INK} opacity={g(scene.rest)}>
              the rest: other events
            </Txt>
          </g>
          <NoteCard p={P} r={C3} who="C" kind="kind 1111">
            <g opacity={g(scene.deepBands)}>
              <TagPill x={C3.x + 24} y={C3.y + 100} letter="A K P" value={g(scene.rootLine) > 0.05 ? 'the root' : undefined} color={ROOT_LIT} w={300} headW={96} />
              <TagPill x={C3.x + 344} y={C3.y + 100} letter="e k p" value={g(scene.parentLine) > 0.05 ? 'the parent' : undefined} color={REPLY_LIT} w={320} headW={96} />
            </g>
          </NoteCard>
          <DrawPath d={quadPath({ x: C3.x + 60, y: C3.y + 104 }, { x: ART_TOP.x + ART_TOP.w - 30, y: ART_TOP.y + ART_TOP.h }, -40)} p={g(scene.rootLine)} color={ROOT_LIT} width={5} />
          <DrawPath d={quadPath({ x: C3.x + 420, y: C3.y + 104 }, { x: C2.x + C2.w - 40, y: C2.y + C2.h }, 30)} p={g(scene.parentLine)} color={REPLY_LIT} width={5} />
          <g opacity={g(scene.mentionsLbl)}>
            <Txt x={1210} y={84} size={26} weight={700} anchor="end" color={DIM}>
              mentions: inside the words
            </Txt>
            <text x={1210} y={126} fontSize={28} fontWeight={600} fill={DEREK_LIT} textAnchor="end" fontFamily={MONO}>
              {ADDR}
            </text>
          </g>
        </g>
      )}
      {/* the example label for the article and comment values */}
      <ExampleTag x={1236} y={56} anchor="end" opacity={comIn * comBig} />
    </g>
  );
}
export const vizScene = () => scene;
