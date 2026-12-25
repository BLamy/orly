// Threads and Reactions, chapter 1: a reply is one marked tag. Alice's lonely note, Bob's ordinary
// note that becomes a reply when an e tag (id, relay hint, marker 'root') and a p tag land in its
// tags array, Carol's note with root + reply and the audience riding along, the old positional
// scheme rewiring when shuffled, and the three cards ending as a chain held together only by tags.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  ALICE_NOTE,
  BAD,
  BOB_LIT,
  BOB_NOTE,
  Bell,
  CastDefs,
  DIM,
  DrawPath,
  E_HEAD,
  E_ID,
  E_LIT,
  E_MARK,
  E_RELAY,
  EPill,
  ExampleTag,
  GOOD,
  INK,
  MiniE,
  MiniP,
  NoteCard,
  P_LIT,
  P_TAG,
  Badge,
  PILL_GAP,
  PILL_H,
  PPill,
  Ping,
  RELAY_URL,
  REPLY_LIT,
  ROOT_LIT,
  RelayTower,
  Txt,
  bump,
  clamp,
  lerp,
  miniEWidth,
  quadAt,
  quadPath,
  rectMix,
  seg,
} from './cast';
import type { CardRect, Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const P = 'nips-threads-and-reactions-1';

// ---------------------------------------------------------------------------
// Where the cards stand
// ---------------------------------------------------------------------------
const A_BIG: CardRect = { x: 110, y: 140, w: 700, h: 340 };
const A_MINI: CardRect = { x: 60, y: 90, w: 280, h: 86 };
const B_OFF: CardRect = { x: 1320, y: 110, w: 680, h: 330 };
const B_BIG: CardRect = { x: 440, y: 110, w: 680, h: 360 };
const B_MINI: CardRect = { x: 60, y: 236, w: 280, h: 86 };
const B_MINI2: CardRect = { ...B_MINI, h: 136 };
const C_OFF: CardRect = { x: 1320, y: 70, w: 700, h: 450 };
const C_BIG: CardRect = { x: 440, y: 70, w: 700, h: 450 };
const A_MED: CardRect = { x: 50, y: 262, w: 350, h: 176 };
const B_MED: CardRect = { x: 465, y: 262, w: 350, h: 176 };
const C_MED: CardRect = { x: 880, y: 262, w: 350, h: 176 };
const MED_TAGS = 104; // compact tag rows below a medium card's top
const MINI_TAGS = 80; // compact tag row on Bob's mini card

const ROW0 = 236;
const P_SHORT = E_HEAD + PILL_GAP + PILL_H + 8; // a p pill without its key // first tag row, below the card's top
const ROW_STEP = 62;
const rowY = (r: CardRect, i: number) => r.y + ROW0 + i * ROW_STEP;
const TOWER = { x: 1195, y: 400 };

// the crossed-out things the protocol does not have
const MISSING = ['reply button', 'thread table', 'conversation object'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // --- card positions -------------------------------------------------------
  const aR = tl.channel<CardRect>('aR', A_BIG);
  const bR = tl.channel<CardRect>('bR', B_OFF);
  const cR = tl.channel<CardRect>('cR', C_OFF);
  const aIn = tl.channel('aIn', 0);
  const bIn = tl.channel('bIn', 0);
  const cIn = tl.channel('cIn', 0);

  // line 0: Alice posts, alone
  tl.tween(aIn, 1, { at: 0.08, dur: 0.6, ease: ease.enter });
  const miss = tl.channel('miss', 0); // 0..3, one per crossed-out label
  tl.tween(miss, 1, { at: voice.on(0, 'reply button'), dur: 0.9, ease: ease.enter });
  tl.tween(miss, 2, { at: voice.on(0, 'thread table'), dur: 0.9, ease: ease.enter });
  tl.tween(miss, 3, { at: voice.on(0, 'conversation object'), dur: 0.9, ease: ease.enter });
  const missOut = tl.channel('missOut', 0);
  tl.tween(missOut, 1, { at: voice.end(0) + 0.1, dur: 0.6, ease: ease.move });
  const slotGlow = tl.channel('slotGlow', 0);
  tl.tween(slotGlow, 1, { at: voice.on(0, 'tags') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(slotGlow, 0, { at: voice.at(1) + 0.4, dur: 0.6, ease: ease.move });

  // line 1: Bob's ordinary note takes the middle
  tl.tween(aR, A_MINI, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(bR, B_BIG, { at: voice.at(1) + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(bIn, 1, { at: voice.at(1) + 0.1, dur: 0.6, ease: ease.enter });
  const kindHi = tl.channel('kindHi', 0);
  tl.tween(kindHi, 1, { at: voice.on(1, 'same kind') - 0.05, dur: 0.4, ease: ease.enter });
  const keyHi = tl.channel('keyHi', 0);
  tl.tween(keyHi, 1, { at: voice.on(1, 'his key') - 0.05, dur: 0.4, ease: ease.enter });
  const wordsHi = tl.channel('wordsHi', 0);
  tl.tween(wordsHi, 1, { at: voice.on(1, 'his words') - 0.05, dur: 0.4, ease: ease.enter });
  const calloutOut = tl.channel('calloutOut', 0);
  tl.tween(calloutOut, 1, { at: voice.end(1) + 0.1, dur: 0.6, ease: ease.move });
  const emptyHi = tl.channel('emptyHi', 0);
  tl.tween(emptyHi, 1, { at: voice.on(1, 'tags array') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(emptyHi, 0, { at: voice.at(2) + 1.4, dur: 0.5, ease: ease.move });

  // line 2: the e tag
  const fly1 = tl.channel('fly1', 0); // Alice's id travels into Bob's tags
  tl.tween(fly1, 1, { at: voice.on(2, 'id of Alice') - 0.1, dur: 1.7, ease: ease.move });
  const eShow = tl.channel<number[]>('eShow', [0, 0, 0, 0]);
  const tId = voice.on(2, 'id of Alice') + 1.6;
  tl.set(eShow, [0, 1, 0, 0], tId);
  tl.tween(eShow, [1, 1, 0, 0], { at: voice.on(2, 'e tag') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(eShow, [1, 1, 1, 0], { at: voice.on(2, 'relay hint') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(eShow, [1, 1, 1, 1], { at: voice.on(2, 'fourth entry') - 0.05, dur: 0.6, ease: ease.enter });
  const relayFlash = tl.channel('relayFlash', 0);
  tl.tween(relayFlash, 1, { at: voice.on(2, 'relay hint'), dur: 1.4, ease: ease.linear });
  const markLbl = tl.channel('markLbl', 0);
  tl.tween(markLbl, 1, { at: voice.on(2, 'the marker') - 0.05, dur: 0.5, ease: ease.enter });
  const rootIn = tl.channel('rootIn', 0); // marker box fills with 'root'
  tl.tween(rootIn, 1, { at: voice.on(2, 'root') - 0.1, dur: 0.45, ease: ease.pop });
  const fieldLblOut = tl.channel('fieldLblOut', 0);
  tl.tween(fieldLblOut, 1, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.move });
  const link1 = tl.channel('link1', 0); // Bob → Alice
  tl.tween(link1, 1, { at: voice.on(2, 'root') - 0.1, dur: 0.9, ease: ease.draw });

  // line 3: the p tag and the doorbell
  const fly2 = tl.channel('fly2', 0);
  tl.tween(fly2, 1, { at: voice.on(3, 'public key') - 0.1, dur: 1.3, ease: ease.move });
  const towerIn = tl.channel('towerIn', 0);
  tl.tween(towerIn, 1, { at: voice.on(3, 'so relays') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(towerIn, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });
  const towerLit = tl.channel('towerLit', 0);
  tl.tween(towerLit, 1, { at: voice.on(3, 'watch for her key'), dur: 0.4, ease: ease.enter });
  tl.tween(towerLit, 0, { at: voice.end(3), dur: 0.6, ease: ease.move });
  const ping = tl.channel('ping', 0);
  tl.tween(ping, 1, { at: voice.on(3, 'watch for her key') + 0.3, dur: 1.2, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(3, 'wake'), dur: 1.4, ease: ease.linear });
  const bellIn = tl.channel('bellIn', 0);
  tl.tween(bellIn, 1, { at: voice.on(3, 'wake') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(bellIn, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.move });
  const pLbl = tl.channel('pLbl', 0);
  tl.tween(pLbl, 1, { at: voice.on(3, 'notifies the person') - 0.1, dur: 0.5, ease: ease.enter });
  const eLbl = tl.channel('eLbl', 0);
  tl.tween(eLbl, 1, { at: voice.on(3, 'places the words') - 0.1, dur: 0.5, ease: ease.enter });
  const roleOut = tl.channel('roleOut', 0);
  tl.tween(roleOut, 1, { at: voice.end(3) + 0.15, dur: 0.5, ease: ease.move });

  // line 4: Carol, root + reply
  tl.tween(bR, B_MINI, { at: voice.at(4) + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cR, C_BIG, { at: voice.on(4, 'Carol'), dur: 1.2, ease: ease.move });
  tl.tween(cIn, 1, { at: voice.on(4, 'Carol'), dur: 0.6, ease: ease.enter });
  const cE = tl.channel<number[]>('cE', [0, 0]); // heads of the two e pills
  tl.tween(cE, [1, 1], { at: voice.on(4, 'two e') - 0.05, dur: 0.6, ease: ease.enter });
  const cRoot = tl.channel('cRoot', 0);
  tl.tween(cRoot, 1, { at: voice.on(4, 'one marked root') - 0.05, dur: 0.9, ease: ease.move });
  const cReply = tl.channel('cReply', 0);
  tl.tween(cReply, 1, { at: voice.on(4, 'one marked reply') - 0.05, dur: 0.9, ease: ease.move });
  const linkCA = tl.channel('linkCA', 0);
  tl.tween(linkCA, 1, { at: voice.on(4, 'still pointing') - 0.1, dur: 1.0, ease: ease.draw });
  const linkCB = tl.channel('linkCB', 0);
  tl.tween(linkCB, 1, { at: voice.on(4, 'pointing at Bob') - 0.1, dur: 0.9, ease: ease.draw });
  const whichConv = tl.channel('whichConv', 0);
  tl.tween(whichConv, 1, { at: voice.on(4, 'Root says') - 0.05, dur: 0.5, ease: ease.enter });
  const whichBranch = tl.channel('whichBranch', 0);
  tl.tween(whichBranch, 1, { at: voice.on(4, 'Reply says') - 0.05, dur: 0.5, ease: ease.enter });
  const whichOut = tl.channel('whichOut', 0);
  tl.tween(whichOut, 1, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.move });

  // line 5: the union of p tags
  const pcomp = tl.channel('pcomp', 0); // Carol's e pills drop their ids while the p row is talked about
  tl.tween(pcomp, 1, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(pcomp, 0, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.move });
  const bobP = tl.channel('bobP', 0); // Bob's own p chip, shown while it is copied
  tl.tween(bobP, 1, { at: voice.at(5) - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(bR, B_MINI2, { at: voice.at(5) - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(bR, B_MINI, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(bobP, 0, { at: voice.at(6) + 0.2, dur: 0.5, ease: ease.move });
  const exOut = tl.channel('exOut', 0);
  tl.tween(exOut, 1, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  const fly3 = tl.channel('fly3', 0);
  tl.tween(fly3, 1, { at: voice.on(5, 'everyone') - 0.1, dur: 1.1, ease: ease.move });
  const fly4 = tl.channel('fly4', 0);
  tl.tween(fly4, 1, { at: voice.on(5, "parent's author") - 0.3, dur: 1.0, ease: ease.move });
  const unionLbl = tl.channel('unionLbl', 0);
  tl.tween(unionLbl, 1, { at: voice.on(5, 'union') - 0.1, dur: 0.5, ease: ease.enter });
  const audLbl = tl.channel('audLbl', 0);
  tl.tween(audLbl, 1, { at: voice.on(5, 'whole audience') - 0.05, dur: 0.5, ease: ease.enter });
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 1, { at: voice.on(5, 'hop by hop') - 0.1, dur: 1.4, ease: ease.move });
  const audOut = tl.channel('audOut', 0);
  tl.tween(audOut, 1, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.move });

  // line 6: the old positional scheme
  const pOut = tl.channel('pOut', 0); // Carol's p row steps aside
  tl.tween(pOut, 1, { at: voice.at(6) + 0.1, dur: 0.6, ease: ease.move });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(6, 'old scheme') - 0.05, dur: 0.45, ease: ease.pop });
  const strip = tl.channel('strip', 0); // markers and hints leave the pills
  tl.tween(strip, 1, { at: voice.on(6, 'no markers') - 0.05, dur: 0.8, ease: ease.move });
  const slot1 = tl.channel('slot1', 0);
  tl.tween(slot1, 1, { at: voice.on(6, 'first e tag') - 0.05, dur: 0.5, ease: ease.enter });
  const slot2 = tl.channel('slot2', 0);
  tl.tween(slot2, 1, { at: voice.on(6, 'last') - 0.05, dur: 0.5, ease: ease.enter });
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(6, 'Shuffle') - 0.05, dur: 1.1, ease: ease.move });
  const wrong = tl.channel('wrong', 0);
  tl.tween(wrong, 1, { at: voice.on(6, 'silently') - 0.1, dur: 0.5, ease: ease.enter });
  const markBack = tl.channel('markBack', 0);
  tl.tween(markBack, 1, { at: voice.on(6, 'markers won') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(swap, 0, { at: voice.end(6) + 0.05, dur: 1.0, ease: ease.move });

  // line 7: the chain, and nothing holding it
  const chain = tl.channel('chain', 0);
  tl.tween(chain, 1, { at: voice.at(7) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(aR, A_MED, { at: voice.at(7) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(bR, B_MED, { at: voice.at(7) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(cR, C_MED, { at: voice.at(7) - 0.2, dur: 1.3, ease: ease.move });
  const chainLinks = tl.channel('chainLinks', 0);
  tl.tween(chainLinks, 1, { at: voice.at(7) + 0.9, dur: 1.0, ease: ease.draw });
  const dashed = tl.channel('dashed', 0);
  tl.tween(dashed, 1, { at: voice.on(7, 'not a thing') - 0.05, dur: 0.8, ease: ease.move });
  const claim = tl.channel('claim', 0);
  tl.tween(claim, 1, { at: voice.on(7, 'a claim') - 0.05, dur: 1.6, ease: ease.linear });
  const convHi = tl.channel('convHi', 0);
  tl.tween(convHi, 1, { at: voice.on(7, 'one marked tag') - 0.05, dur: 1.2, ease: ease.linear });
  const branchHi = tl.channel('branchHi', 0);
  tl.tween(branchHi, 1, { at: voice.on(7, 'one for the branch') - 0.05, dur: 1.0, ease: ease.linear });
  const aud = tl.channel('aud', 0);
  tl.tween(aud, 1, { at: voice.on(7, 'audience carried') - 0.1, dur: 0.9, ease: ease.move });

  return {
    tl, cam, life, aR, bR, cR, aIn, bIn, cIn, miss, missOut, slotGlow, kindHi, keyHi, wordsHi, calloutOut, emptyHi,
    fly1, eShow, relayFlash, markLbl, rootIn, fieldLblOut, link1, fly2, towerIn, towerLit, ping, ring, bellIn,
    pLbl, eLbl, roleOut, cE, cRoot, cReply, linkCA, linkCB, whichConv, whichBranch, whichOut, fly3, fly4,
    unionLbl, audLbl, pcomp, bobP, exOut, hop, audOut, pOut, stamp, strip, slot1, slot2, swap, wrong, markBack, chain, chainLinks,
    dashed, claim, convHi, branchHi, aud,
  };
}
const scene = buildScene();

// small helpers for the frame
const breathe = (r: CardRect, life: number, phase: number): CardRect => ({
  ...r,
  y: r.y + Math.sin(life * 1.1 + phase) * 3,
});
const rightMid = (r: CardRect): Pt => ({ x: r.x + r.w, y: r.y + r.h * 0.42 });
const flowDots = (a: Pt, b: Pt, bow: number, life: number, color: string, op: number, key: string) => {
  if (op <= 0.05) return null;
  return [0, 1, 2].map((i) => {
    const u = (life * 0.35 + i / 3) % 1;
    const q = quadAt(a, b, bow, u);
    return <circle key={`${key}${i}`} cx={q.x} cy={q.y} r={4.5} fill={color} opacity={op * Math.sin(u * Math.PI)} />;
  });
};

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: import('../../core').ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const chain = g(scene.chain);
  const aR = breathe(g(scene.aR), life, 0);
  const bR = breathe(g(scene.bR), life, 1.7);
  const cR = breathe(g(scene.cR), life, 3.1);
  const t = s.t;

  // ---- Alice's empty tags slot (full layout only) ----
  const aFull = clamp((aR.w - 470) / 100);
  const slotGlow = g(scene.slotGlow);

  // ---- line 0 crossed-out list ----
  const miss = g(scene.miss);
  const missOut = g(scene.missOut);

  // ---- Bob's big tags ----
  const bFull = clamp((bR.w - 520) / 100);
  const bMini = clamp((430 - bR.w) / 100) * (1 - chain);
  const eShow = g(scene.eShow);
  const rootIn = g(scene.rootIn);
  const eX = bR.x + 30;
  const eY = rowY(bR, 0);
  const fly1 = g(scene.fly1);
  const fly2 = g(scene.fly2);
  const pY = rowY(bR, 1);

  // ---- Carol ----
  const cFull = clamp((cR.w - 520) / 100);
  const strip = g(scene.strip);
  const swap = g(scene.swap);
  const markBack = g(scene.markBack);
  const pOut = g(scene.pOut);
  const cRoot = g(scene.cRoot);
  const cReply = g(scene.cReply);
  const cE = g(scene.cE);
  const pcomp = g(scene.pcomp);
  // the two e pills: A holds Alice's id, B holds Bob's. Swap trades their rows.
  const swapArc = Math.sin(swap * Math.PI);
  const pillA = { x: cR.x + 30 + swapArc * 260, y: lerp(rowY(cR, 0), rowY(cR, 1), swap) };
  const pillB = { x: cR.x + 30 - swapArc * 10, y: lerp(rowY(cR, 1), rowY(cR, 0), swap) };
  const hasMarkers = 1 - strip + markBack; // >0 while a marker word is inside
  const markerShowA = strip < 1 ? (1 - strip) * cRoot : markBack;
  const markerShowB = strip < 1 ? (1 - strip) * cReply : markBack;
  const pRowY = rowY(cR, 2);
  const fly3 = g(scene.fly3);
  const fly4 = g(scene.fly4);
  const wrong = g(scene.wrong) * (1 - markBack);

  // link anchors
  const aAnchor = rightMid(aR);
  const bAnchor = rightMid(bR);
  const link1 = g(scene.link1);
  const linkCA = g(scene.linkCA);
  const linkCB = g(scene.linkCB);
  const bigLinks = 1 - chain;

  // role colours in the old scheme: slot 1 reads as root, slot 2 as parent
  const lineColorA = markBack > 0.5 ? ROOT_LIT : swap > 0.5 ? (wrong > 0.5 ? BAD : REPLY_LIT) : ROOT_LIT;
  const lineColorB = markBack > 0.5 ? REPLY_LIT : swap > 0.5 ? (wrong > 0.5 ? BAD : ROOT_LIT) : REPLY_LIT;

  // chain links (line 7)
  const chainLinks = g(scene.chainLinks);
  const dashed = g(scene.dashed);
  const claim = g(scene.claim);
  const convHi = bump(g(scene.convHi), 0, 1);
  const branchHi = bump(g(scene.branchHi), 0, 1);
  const aud = g(scene.aud);
  const topOf = (r: CardRect, fx: number): Pt => ({ x: r.x + r.w * fx, y: r.y });
  const archPath = (a: Pt, b: Pt, lift: number) =>
    `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${((a.x + b.x) / 2).toFixed(1)},${(Math.min(a.y, b.y) - lift).toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;

  const exampleOp = clamp(g(scene.aIn)) * (1 - g(scene.exOut)) * (1 - g(scene.pcomp));

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs p={P} />

      {/* the example label, there as long as made-up ids are on the stage */}
      <ExampleTag x={1236} y={64} anchor="end" opacity={exampleOp} text={t < voice.at(1) ? 'an example note' : 'an example'} />

      {/* ------------------------------------------------ links */}
      {bigLinks > 0.01 && (
        <g opacity={bigLinks}>
          {/* Bob's e pill → Alice (lines 2-3) */}
          {link1 > 0 && bFull > 0.01 && (
            <g opacity={bFull}>
              <DrawPath d={quadPath({ x: eX, y: eY + PILL_H / 2 }, aAnchor, -60)} p={link1} color={ROOT_LIT} width={4} />
              {flowDots({ x: eX, y: eY + PILL_H / 2 }, aAnchor, -60, life, ROOT_LIT, link1 >= 1 ? bFull : 0, 'l1')}
            </g>
          )}
          {/* Bob mini → Alice mini (lines 4-6) */}
          {bMini > 0.01 && link1 > 0 && (
            <g opacity={bMini}>
              <DrawPath d={quadPath({ x: bR.x + bR.w - 40, y: bR.y }, { x: aR.x + aR.w - 40, y: aR.y + aR.h }, -24)} color={ROOT_LIT} width={4} />
            </g>
          )}
          {/* Carol's two e pills → Alice and Bob */}
          {cFull > 0.01 && (
            <g opacity={cFull}>
              {linkCA > 0 && (
                <>
                  <DrawPath d={quadPath({ x: pillA.x, y: pillA.y + PILL_H / 2 }, aAnchor, -50)} p={linkCA} color={lineColorA} width={4.5} />
                  {flowDots({ x: pillA.x, y: pillA.y + PILL_H / 2 }, aAnchor, -50, life, lineColorA, linkCA >= 1 ? 1 : 0, 'ca')}
                </>
              )}
              {linkCB > 0 && (
                <>
                  <DrawPath d={quadPath({ x: pillB.x, y: pillB.y + PILL_H / 2 }, bAnchor, -30)} p={linkCB} color={lineColorB} width={4.5} />
                  {flowDots({ x: pillB.x, y: pillB.y + PILL_H / 2 }, bAnchor, -30, life, lineColorB, linkCB >= 1 ? 1 : 0, 'cb')}
                </>
              )}
            </g>
          )}
        </g>
      )}

      {/* chain links (line 7): arcs over the cards, solid then dashed */}
      {chain > 0.01 && chainLinks > 0 && (
        <g>
          {[
            { a: topOf(bR, 0.24), b: topOf(aR, 0.76), lift: 90, c: ROOT_LIT, hi: convHi },
            { a: topOf(cR, 0.2), b: topOf(aR, 0.56), lift: 230, c: ROOT_LIT, hi: convHi },
            { a: topOf(cR, 0.36), b: topOf(bR, 0.78), lift: 90, c: REPLY_LIT, hi: branchHi },
          ].map((l, i) => {
            const d = archPath(l.a, l.b, l.lift);
            return (
              <g key={i}>
                <DrawPath d={d} p={chainLinks} color={l.c} width={4 + l.hi * 2} opacity={1 - dashed} />
                {dashed > 0.01 && <DrawPath d={d} color={l.c} width={4 + l.hi * 2} opacity={dashed} dash="10 12" />}
                <circle cx={l.a.x} cy={l.a.y} r={7} fill={l.c} opacity={chainLinks} />
              </g>
            );
          })}
        </g>
      )}

      {/* ------------------------------------------------ Alice */}
      <NoteCard
        p={P}
        r={aR}
        who="A"
        words={aR.h > 120 ? 'welcome to nostr!' : undefined}
        wordsSize={aR.w > 500 ? 36 : 20}
        id={`id ${ALICE_NOTE}`}
        opacity={g(scene.aIn)}
        shake={Math.sin(g(scene.ring) * Math.PI * 10) * 6 * (1 - g(scene.ring))}
        kindGlow={g(scene.kindHi) * (1 - g(scene.calloutOut))}
        idGlow={fly1 > 0 && fly1 < 1 ? 1 : 0}
        glow={bump(g(scene.ring), 0, 1) * 0.8 + (chain > 0.5 ? convHi * 0.6 : 0)}
      >
        {aFull > 0.01 && (
          <g opacity={aFull}>
            <Txt x={aR.x + 30} y={aR.y + 216} size={24} weight={600} anchor="start" color={slotGlow > 0.3 ? E_LIT : DIM}>
              tags
            </Txt>
            {slotGlow > 0.01 && (
              <rect x={aR.x + 24} y={aR.y + 230} width={aR.w - 48} height={70} rx={20} fill={E_LIT} opacity={0.12 * slotGlow} />
            )}
            <rect
              x={aR.x + 30}
              y={aR.y + 236}
              width={aR.w - 60}
              height={58}
              rx={16}
              fill="none"
              stroke={slotGlow > 0.3 ? E_LIT : DIM}
              strokeWidth={2.5}
              strokeDasharray="10 8"
              strokeDashoffset={-life * 12}
            />
            <Txt x={aR.x + aR.w / 2} y={aR.y + 274} size={28} weight={500} color={DIM} halo={false} mono>
              [ ]
            </Txt>
          </g>
        )}
      </NoteCard>
      <Bell x={aR.x + aR.w - 26} y={aR.y + 34} s={1} ring={g(scene.ring)} opacity={g(scene.bellIn)} />

      {/* line 0: the things that are not there */}
      {miss > 0.01 && missOut < 0.99 && (
        <g opacity={1 - missOut}>
          {MISSING.map((m, i) => {
            const u = clamp(miss - i);
            if (u <= 0) return null;
            const appear = clamp(u / 0.45);
            const strike = clamp((u - 0.45) / 0.45);
            const y = 230 + i * 96;
            const x = 1040 + (1 - appear) * 40;
            const w = m.length * 15.5;
            return (
              <g key={m} opacity={appear}>
                <Txt x={x} y={y} size={32} weight={600} color={INK} opacity={1 - strike * 0.45}>
                  {m}
                </Txt>
                <line x1={x - w / 2 - 8} y1={y - 10} x2={x - w / 2 - 8 + (w + 16) * strike} y2={y - 10} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
              </g>
            );
          })}
        </g>
      )}

      {/* ------------------------------------------------ Bob */}
      <NoteCard
        p={P}
        r={bR}
        who="B"
        words={bR.w > 430 && chain < 0.5 ? 'thanks, and welcome!' : undefined}
        id={`key ${'5d1f7b…'}`}
        opacity={g(scene.bIn)}
        kindGlow={g(scene.kindHi) * (1 - g(scene.calloutOut))}
        idGlow={g(scene.keyHi) * (1 - g(scene.calloutOut))}
        wordsGlow={g(scene.wordsHi) * (1 - g(scene.calloutOut))}
        glow={chain > 0.5 ? (bump(claim, 0, 0.55) + convHi) * 0.7 : 0}
      >
        {bFull > 0.01 && (
          <g opacity={bFull}>
            <Txt x={bR.x + 30} y={bR.y + 216} size={24} weight={600} anchor="start" color={DIM}>
              tags
            </Txt>
            {eShow[1] < 0.5 && (
              <g>
                <rect
                  x={bR.x + 30}
                  y={eY}
                  width={bR.w - 60}
                  height={58}
                  rx={16}
                  fill={E_LIT}
                  fillOpacity={0.1 * g(scene.emptyHi) * (0.5 + 0.5 * Math.cos((t - voice.on(1, 'still empty')) * 9))}
                  stroke={g(scene.emptyHi) > 0.3 ? E_LIT : DIM}
                  strokeWidth={2.5}
                  strokeDasharray="10 8"
                  strokeDashoffset={-life * 12}
                />
                <Txt x={bR.x + bR.w / 2} y={eY + 38} size={26} weight={500} color={DIM} halo={false}>
                  {t > voice.on(1, 'still empty') - 0.1 ? 'still empty' : '[ ]'}
                </Txt>
              </g>
            )}
            <EPill
              p={P}
              x={eX}
              y={eY}
              id={ALICE_NOTE}
              relay={RELAY_URL}
              marker={rootIn > 0.5 ? 'root' : 'blank'}
              show={eShow}
              markGlow={bump(rootIn, 0, 1) + (g(scene.eLbl) > 0 ? 0 : 0)}
              glow={g(scene.eLbl) * (1 - g(scene.roleOut)) * 0.8}
            />
            {/* the tiny relay that the hint names */}
            {eShow[2] > 0.5 && (
              <RelayTower
                p={P}
                x={eX + E_HEAD + PILL_GAP + E_ID + PILL_GAP + E_RELAY - 22}
                y={eY - 6}
                s={0.42}
                lit={bump(g(scene.relayFlash), 0, 1)}
                opacity={bump(g(scene.relayFlash), 0, 1)}
              />
            )}
            {/* field names above the boxes */}
            <g opacity={1 - g(scene.fieldLblOut)}>
              <Txt x={eX + E_HEAD + PILL_GAP + E_ID + PILL_GAP + E_RELAY / 2} y={eY - 14} size={22} weight={600} color={DIM} opacity={eShow[2]}>
                relay hint
              </Txt>
              <Txt x={eX + E_HEAD + PILL_GAP + E_ID + PILL_GAP + E_RELAY + PILL_GAP + E_MARK / 2} y={eY - 14} size={22} weight={700} color={ROOT_LIT} opacity={g(scene.markLbl)}>
                marker
              </Txt>
              <Txt x={eX + E_HEAD + PILL_GAP + E_ID / 2} y={eY - 14} size={22} weight={600} color={E_LIT} opacity={eShow[1] * (1 - eShow[2])}>
                Alice's id
              </Txt>
            </g>
            {/* p tag */}
            {fly2 >= 1 && <PPill p={P} x={eX} y={pY} who="A" glow={g(scene.pLbl) * (1 - g(scene.roleOut)) * 0.8} />}
          </g>
        )}
        {bMini > 0.01 && (
          <g opacity={bMini}>
            <MiniP p={P} x={bR.x + 18} y={bR.y + MINI_TAGS} opacity={g(scene.bobP)} who="A" glow={bump(g(scene.hop), 0, 0.5) + (fly3 > 0 && fly3 < 1 ? 0.8 : 0)} />
          </g>
        )}
      </NoteCard>

      {/* line 1 callouts */}
      {g(scene.calloutOut) < 0.99 && bFull > 0.5 && (
        <g opacity={1 - g(scene.calloutOut)}>
          <Txt x={bR.x + bR.w - 84} y={bR.y - 16} size={26} weight={700} color={INK} opacity={g(scene.kindHi)}>
            same kind
          </Txt>
          <Txt x={bR.x + 62} y={bR.y - 16} size={26} weight={700} color={BOB_LIT} opacity={g(scene.keyHi)}>
            his key
          </Txt>
          <Txt x={bR.x + bR.w - 30} y={bR.y + 156} size={26} weight={700} color={BOB_LIT} anchor="end" opacity={g(scene.wordsHi)}>
            his words
          </Txt>
        </g>
      )}

      {/* the id flying from Alice to Bob */}
      {fly1 > 0 && fly1 < 1 && (() => {
        const a = { x: A_MINI.x + A_MINI.w - 40, y: A_MINI.y + 40 };
        const b = { x: eX + E_ID / 2, y: eY + PILL_H / 2 };
        const q = quadAt(a, b, -90, fly1);
        return (
          <g>
            <DrawPath d={quadPath(a, b, -90)} color={E_LIT} width={2.5} dash="6 9" opacity={0.7} />
            <rect x={q.x - E_ID / 2} y={q.y - PILL_H / 2} width={E_ID} height={PILL_H} rx={12} fill="#123459" stroke={E_LIT} strokeWidth={2} />
            <Txt x={q.x} y={q.y + 8} size={24} mono weight={600} color="#d4e9ff" halo={false}>
              {ALICE_NOTE}
            </Txt>
          </g>
        );
      })()}

      {/* the p pill flying from Alice to Bob */}
      {fly2 > 0 && fly2 < 1 && (() => {
        const a = { x: A_MINI.x + 60, y: A_MINI.y + A_MINI.h - 20 };
        const b = { x: eX, y: pY };
        const q = quadAt(a, b, 60, fly2);
        return (
          <g>
            <DrawPath d={quadPath({ x: a.x + 40, y: a.y + 25 }, { x: b.x + 40, y: b.y + 25 }, 60)} color={P_LIT} width={2.5} dash="6 9" opacity={0.7} />
            <PPill p={P} x={q.x} y={q.y} who="A" />
          </g>
        );
      })()}

      {/* line 3: relay tower, ping and the two roles */}
      <RelayTower p={P} x={TOWER.x} y={TOWER.y} s={1} lit={g(scene.towerLit)} name="relay" opacity={g(scene.towerIn)} tint={P_LIT} />
      {g(scene.ping) > 0 && g(scene.ping) < 1 && (() => {
        const a = { x: TOWER.x, y: TOWER.y - 100 };
        const b = { x: A_MINI.x + A_MINI.w - 26, y: A_MINI.y + 34 };
        const q = quadAt(a, b, -120, g(scene.ping));
        return (
          <g>
            <DrawPath d={quadPath(a, b, -120)} color={P_LIT} width={2.5} dash="4 10" opacity={0.6} />
            <circle cx={q.x} cy={q.y} r={10} fill={P_LIT} />
            <circle cx={q.x} cy={q.y} r={20} fill={P_LIT} opacity={0.25} />
          </g>
        );
      })()}
      <Ping x={A_MINI.x + A_MINI.w - 26} y={A_MINI.y + 34} u={g(scene.ring)} color={P_LIT} r={70} />
      {g(scene.roleOut) < 0.99 && (
        <g opacity={1 - g(scene.roleOut)}>
          <Txt x={eX - 30} y={eY + 34} size={26} weight={700} anchor="end" color={E_LIT} opacity={g(scene.eLbl)}>
            e = where it belongs
          </Txt>
          <Txt x={eX - 30} y={pY + 34} size={26} weight={700} anchor="end" color={P_LIT} opacity={g(scene.pLbl)}>
            p = tell this person
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ Carol */}
      <NoteCard
        p={P}
        r={cR}
        who="C"
        words={chain < 0.5 ? 'thanks bob, helping her out' : undefined}
        kind={null}
        opacity={g(scene.cIn)}
        wordsSize={cFull > 0.5 ? 36 : 20}
        glow={chain > 0.5 ? (bump(claim, 0.45, 1) + Math.max(convHi, branchHi)) * 0.7 : 0}
      >
        {cFull > 0.01 && (
          <g opacity={cFull}>
            {/* stamp: the old way / markers won */}
            {g(scene.stamp) > 0.01 && (
              <g transform={`rotate(-5 ${cR.x + 160} ${pRowY + 27}) translate(${cR.x + 160} ${pRowY + 27}) scale(${lerp(1.4, 1, clamp(g(scene.stamp)))}) translate(${-(cR.x + 160)} ${-(pRowY + 27)})`}>
                <g opacity={clamp(1 - markBack * 3) * clamp(g(scene.stamp))}>
                  <rect x={cR.x + 40} y={pRowY} width={240} height={56} rx={10} fill="none" stroke={P_LIT} strokeWidth={3} />
                  <Txt x={cR.x + 160} y={pRowY + 38} size={30} weight={800} color={P_LIT} halo={false}>
                    the old way
                  </Txt>
                </g>
                <g opacity={clamp(markBack * 2 - 0.6)}>
                  <rect x={cR.x + 40} y={pRowY} width={240} height={56} rx={10} fill="none" stroke={GOOD} strokeWidth={3} />
                  <Txt x={cR.x + 160} y={pRowY + 38} size={30} weight={800} color={GOOD} halo={false}>
                    markers won
                  </Txt>
                </g>
              </g>
            )}
            {/* the two e pills */}
            <EPill
              p={P}
              x={pillA.x}
              y={pillA.y}
              id={ALICE_NOTE}
              marker={hasMarkers > 0 ? 'root' : null}
              show={[cE[0], cRoot * (1 - pcomp), 0, markerShowA]}
              markGlow={bump(g(scene.whichConv) * (1 - g(scene.whichOut)), 0, 1) * 0.6}
            />
            <EPill
              p={P}
              x={pillB.x}
              y={pillB.y}
              id={BOB_NOTE}
              marker={hasMarkers > 0 ? 'reply' : null}
              show={[cE[1], cReply * (1 - pcomp), 0, markerShowB]}
            />
            {/* old scheme slot labels: they stay put while the pills move */}
            {(g(scene.slot1) > 0.01 || g(scene.slot2) > 0.01) && (
              <g opacity={1 - markBack}>
                <Txt x={cR.x + 30 + E_HEAD + PILL_GAP + E_ID + PILL_GAP + E_MARK + 40} y={rowY(cR, 0) + 35} size={28} weight={700} anchor="start" color={wrong > 0.5 ? BAD : ROOT_LIT} opacity={g(scene.slot1)}>
                  first e: root
                </Txt>
                <Txt x={cR.x + 30 + E_HEAD + PILL_GAP + E_ID + PILL_GAP + E_MARK + 40} y={rowY(cR, 1) + 35} size={28} weight={700} anchor="start" color={wrong > 0.5 ? BAD : REPLY_LIT} opacity={g(scene.slot2)}>
                  last e: parent
                </Txt>
              </g>
            )}
            {/* p row */}
            {pOut < 0.99 && (
              <g opacity={1 - pOut}>
                {fly3 >= 1 && <PPill p={P} x={cR.x + 30} y={pRowY} who="A" showKey={false} glow={bump(g(scene.hop), 0.4, 1)} />}
                {fly4 >= 1 && <PPill p={P} x={cR.x + 30 + P_SHORT + 14} y={pRowY} who="B" showKey={false} glow={bump(g(scene.hop), 0.4, 1)} />}
                <Txt x={cR.x + 30 + 2 * P_SHORT + 44} y={pRowY + 35} size={28} weight={700} anchor="start" color={P_LIT} opacity={g(scene.unionLbl) * (1 - g(scene.audLbl))}>
                  union
                </Txt>
                <Txt x={cR.x + 30 + 2 * P_SHORT + 44} y={pRowY + 35} size={28} weight={700} anchor="start" color={P_LIT} opacity={g(scene.audLbl)}>
                  the audience rides along
                </Txt>
              </g>
            )}
          </g>
        )}
        {chain > 0.01 && (
          <g opacity={clamp((chain - 0.5) * 2)}>
            <MiniE p={P} x={cR.x + 18} y={cR.y + MED_TAGS} marker="root" glow={bump(claim, 0.45, 1) + convHi} />
            <MiniE p={P} x={cR.x + 18 + miniEWidth('root') + 10} y={cR.y + MED_TAGS} marker="reply" glow={bump(claim, 0.45, 1) + branchHi} />
          </g>
        )}
      </NoteCard>
      {/* Bob's compact tags in the chain */}
      {chain > 0.01 && (
        <g opacity={clamp((chain - 0.5) * 2)}>
          <MiniE p={P} x={bR.x + 18} y={bR.y + MED_TAGS} marker="root" glow={bump(claim, 0, 0.55) + convHi} />
        </g>
      )}

      {/* p pills flying from Bob into Carol's tags (line 5) */}
      {fly3 > 0 && fly3 < 1 && (() => {
        const a = { x: B_MINI.x + 18, y: B_MINI.y + MINI_TAGS };
        const b = { x: C_BIG.x + 30, y: rowY(C_BIG, 2) };
        const q = quadAt(a, b, 70, fly3);
        return (
          <g>
            <DrawPath d={quadPath({ x: a.x + 40, y: a.y + 20 }, { x: b.x + 40, y: b.y + 25 }, 70)} color={P_LIT} width={2.5} dash="6 9" opacity={0.7} />
            <PPill p={P} x={q.x} y={q.y} who="A" showKey={false} />
          </g>
        );
      })()}
      {fly4 > 0 && fly4 < 1 && (() => {
        const a = { x: B_MINI.x + 30, y: B_MINI.y + 20 };
        const b = { x: C_BIG.x + 30 + P_SHORT + 14, y: rowY(C_BIG, 2) };
        const q = quadAt(a, b, 110, fly4);
        return (
          <g>
            <DrawPath d={quadPath({ x: a.x + 40, y: a.y + 25 }, { x: b.x + 40, y: b.y + 25 }, 110)} color={P_LIT} width={2.5} dash="6 9" opacity={0.7} />
            <PPill p={P} x={q.x} y={q.y} who="B" showKey={false} />
          </g>
        );
      })()}

      {/* hop by hop: an amber spark runs Alice → Bob → Carol */}
      {g(scene.hop) > 0 && g(scene.hop) < 1 && (() => {
        const h = g(scene.hop);
        const p1 = { x: A_MINI.x + 50, y: A_MINI.y + A_MINI.h };
        const p2 = { x: B_MINI.x + 60, y: B_MINI.y + MINI_TAGS + 20 };
        const p3 = { x: C_BIG.x + 60, y: rowY(C_BIG, 2) + 25 };
        const q = h < 0.4 ? quadAt(p1, p2, 30, h / 0.4) : quadAt(p2, p3, 60, (h - 0.4) / 0.6);
        return (
          <g>
            <circle cx={q.x} cy={q.y} r={11} fill={P_LIT} />
            <circle cx={q.x} cy={q.y} r={24} fill={P_LIT} opacity={0.25} />
          </g>
        );
      })()}

      {/* line 4/5 labels in the left column */}
      {g(scene.whichOut) < 0.99 && (
        <g opacity={1 - g(scene.whichOut)}>
          <Txt x={60} y={462} size={28} weight={700} anchor="start" color={ROOT_LIT} opacity={g(scene.whichConv)}>
            root: which conversation
          </Txt>
          <Txt x={60} y={504} size={28} weight={700} anchor="start" color={REPLY_LIT} opacity={g(scene.whichBranch)}>
            reply: which branch
          </Txt>
        </g>
      )}

      {/* line 7: the top label and the audience bar under the chain */}
      {chain > 0.5 && (
        <g>
          <Txt x={640} y={96} size={34} weight={700} color={INK} opacity={g(scene.dashed)}>
            no thread is stored
          </Txt>
          {aud > 0.01 && (() => {
            const y = bR.y + bR.h + 44;
            const x0 = bR.x + 20;
            const x1 = cR.x + cR.w - 20;
            return (
              <g>
                <rect x={x0} y={y - 6} width={(x1 - x0) * aud} height={12} rx={6} fill={P_TAG} opacity={0.9} />
                <Badge p={P} x={bR.x + bR.w / 2} y={y} r={20} who="A" opacity={clamp(aud * 3 - 0.5)} />
                <Badge p={P} x={cR.x + cR.w / 2 - 24} y={y} r={20} who="A" opacity={clamp(aud * 3 - 1.8)} />
                <Badge p={P} x={cR.x + cR.w / 2 + 24} y={y} r={20} who="B" opacity={clamp(aud * 3 - 2)} />
                <Txt x={x0 - 18} y={y + 9} size={28} weight={700} anchor="end" color={P_LIT} opacity={aud}>
                  audience
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
