// Zaps, chapter 4: the zap receipt, kind 9735. Published by the wallet server, signed with the advertised key,
// carrying the whole zap request in its description tag, sent to the relays the request named, checked three
// times, and ending as a yellow 21 on a note that rests on the wallet's word.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER, UI, Arc, Band, Bolt, Card, CastDefs, Cross, DESC_BITS, DIM, DigestGrid, GREEN, INK, KEY_SHORT, MONO, NOTE_SHORT,
  ORANGE, Person, Phone, RECIPIENT_SHORT, RIGHT, ReceiptKey, Relay, Row, SENDER_SHORT, SLATE_LIT, Seal, Tick,
  TrustMarker, Txt, WalletServer, YELLOW, clamp, gridSize, lerp, monoW, smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
type Box = { x: number; y: number; w: number; h: number };
const SENDER = { x: 130, y: 320 };
const INVOICE: Box = { x: 245, y: 255, w: 300, h: 150 };
const SERVER = { x: 1110, y: 380, s: 0.85 };
const RELAY0 = { x: 800, y: 112 };
const DASHED: Box = { x: 660, y: 215, w: 260, h: 130 };

const RC_FULL: Box = { x: 60, y: 60, w: 590, h: 440 };
const RC_L3: Box = { x: 300, y: 160, w: 460, h: 280 };
const RC_L4: Box = { x: 50, y: 170, w: 380, h: 250 };
const R_X = RC_FULL.x + 30;
const R_KW = 160;
const R_Y = [212, 264, 316, 368, 420, 472];

// the embedded request (description drawer)
const EMB: Box = { x: 690, y: 92, w: 540, h: 390 };
const E_X = EMB.x + 28;
const E_KW = 150;
const E_PITCH = 28;
const E_Y0 = EMB.y + 96;
// all seven fields of the request, its four tags opened under "tags"
const EMB_ROWS: { k: string; v: string; sub?: boolean; c?: string }[] = [
  { k: 'id', v: 'a41c…09de' },
  { k: 'pubkey', v: SENDER_SHORT },
  { k: 'created_at', v: '1700003600' },
  { k: 'kind', v: '9734', c: GREEN },
  { k: 'tags', v: '' },
  { k: 'relays', v: 'relay.damus.io nos.lol', sub: true },
  { k: 'amount', v: '21000', sub: true },
  { k: 'p', v: RECIPIENT_SHORT, sub: true },
  { k: 'e', v: NOTE_SHORT, sub: true },
  { k: 'content', v: '"great note ⚡"' },
  { k: 'sig', v: '5d02…c7f1' },
];
// the invoice's description hash beside the bolt11 row, and the re-hash grid
const G_CELL = 4;
const G_GAP = 1.2;
const GS = gridSize(G_CELL, G_GAP);
const BOLT_GRID = { x: 552, y: R_Y[5] - 62 };
const EMB_GRID = { x: EMB.x + EMB.w - GS - 30, y: EMB.y + 96 };

// line 3
const RELAYS = [
  { x: 1070, y: 170, name: 'relay.damus.io' },
  { x: 1070, y: 410, name: 'nos.lol' },
];
const SENDER3 = { x: 140, y: 290 };

// line 4: the checklist
const CK_X = 480;
const CK_Y = [124, 250, 376];

// line 5 and 6: the note with its badge
const NOTE: Box = { x: 260, y: 170, w: 520, h: 270 };
const BADGE = { x: 600, y: 350 };
const KEY5 = { x: 1010, y: 250 };
const RING = { cx: 560, cy: 300, rx: 330, ry: 200 };
const STATIONS = [
  { a: -2.4, name: 'request', color: GREEN },
  { a: -0.74, name: 'invoice', color: ORANGE },
  { a: 0.74, name: 'payment', color: ORANGE },
  { a: 2.4, name: 'receipt', color: GREEN },
];
const ringAt = (a: number): [number, number] => [RING.cx + Math.cos(a) * RING.rx, RING.cy + Math.sin(a) * RING.ry];
const NOTE6: Box = { x: 440, y: 245, w: 240, h: 110 };

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const show = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const hide = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: the invoice settles; the receipt rises from the wallet server toward a relay
  const scene0 = ch('scene0');
  const stamp = ch('stamp');
  const rise = ch('rise');
  const firstTag = ch('firstTag');
  const notSender = ch('notSender');
  const srvLit = ch('srvLit');
  const byServer = ch('byServer');
  show(scene0, 0, 0.5);
  tl.tween(stamp, 1, { at: voice.on(0, 'settles') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rise, 1, { at: voice.on(0, 'first time') - 0.2, dur: 3.4, ease: ease.move });
  show(firstTag, voice.on(0, 'first time') - 0.05, 0.5);
  tl.tween(notSender, 1, { at: voice.on(0, 'not the sender'), dur: 0.6, ease: ease.enter });
  tl.tween(srvLit, 1, { at: voice.on(0, 'wallet server') - 0.1, dur: 0.4, ease: ease.enter });
  show(byServer, voice.on(0, 'wallet server') - 0.1, 0.5);
  const l0done = voice.end(0) + 0.15;
  hide(scene0, l0done, 0.6);
  hide(firstTag, l0done, 0.5);
  hide(byServer, l0done, 0.5);

  // line 1: kind 9735 fills in and grows; the key from chapter 1 docks; p, P, e
  const grow = ch('grow');
  const digits = ch('digits');
  const rName = ch('rName');
  const key = tl.channel('key', { x: 30, y: 26, k: 0.6, o: 0 });
  const tags = [ch('tg0'), ch('tg1'), ch('tg2')];
  const gloss = [ch('gl0'), ch('gl1'), ch('gl2')];
  const tail = ch('tail');
  tl.tween(grow, 1, { at: voice.on(1, 'kind') - 0.3, dur: 1.2, ease: ease.move });
  tl.set(digits, 1, voice.on(1, 'nine') - 0.05);
  tl.set(digits, 2, voice.on(1, 'seven') - 0.05);
  tl.set(digits, 3, voice.on(1, 'three') - 0.05);
  tl.set(digits, 4, voice.on(1, 'five') - 0.05);
  show(rName, voice.on(1, 'zap receipt') - 0.1, 0.5);
  tl.set(key, { x: 30, y: 26, k: 0.6, o: 0 }, voice.on(1, 'same key') - 0.7);
  tl.tween(key, { x: 60, y: 30, k: 0.6, o: 1 }, { at: voice.on(1, 'same key') - 0.7, dur: 0.3, ease: ease.enter });
  const keyRow = { x: R_X + R_KW + monoW(26, 9) + 44, y: R_Y[0] - 9, k: 0.6, o: 1 };
  tl.tween(key, keyRow, { at: voice.on(1, 'advertised') - 0.4, dur: 1.2, ease: ease.move });
  const tagWords = ['lowercase', 'capital', 'e:'];
  const glossWords = ['who got paid', 'who sent', 'the note'];
  tagWords.forEach((w, i) => {
    show(tags[i], voice.on(1, w) - 0.1, 0.5);
    show(gloss[i], voice.on(1, glossWords[i]) - 0.1, 0.5);
  });
  show(tail, voice.on(1, 'the note') + 0.3, 0.6);
  const fromCh1 = ch('fromCh1');
  show(fromCh1, voice.after(1, 'advertised') + 0.1, 0.5);
  hide(fromCh1, voice.at(2) - 0.1, 0.5);

  // line 2: the description tag opens; the whole request slides in; re-hashed against the invoice
  const descHi = ch('descHi');
  const drawer = ch('drawer');
  const embRows = ch('embRows');
  const whole = ch('whole');
  const rehash = ch('rehash');
  const fly = ch('fly');
  const match = ch('match');
  const publicNote = ch('publicNote');
  show(descHi, voice.on(2, 'description') - 0.1, 0.4);
  for (const gl of gloss) hide(gl, voice.at(2) - 0.1, 0.5);
  tl.tween(drawer, 1, { at: voice.on(2, 'entire') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(embRows, 1, { at: voice.on(2, 'entire') + 0.2, dur: 2.2, ease: ease.linear });
  show(whole, voice.on(2, 'does not summarize') - 0.1, 0.5);
  show(rehash, voice.on(2, 're-hash') - 0.4, 0.5);
  tl.tween(fly, 1, { at: voice.on(2, 're-hash') + 0.1, dur: 1.1, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(2, 'against') - 0.05, dur: 0.5, ease: ease.enter });
  // while the request is open, the receipt's pubkey, p, P and e rows step back: their turn is over
  const rowsBack = ch('rowsBack');
  show(rowsBack, voice.on(2, 'entire') - 0.3, 0.6, ease.move);
  tl.tween(key, { x: R_X + R_KW + monoW(26, 9) + 44, y: R_Y[0] - 9, k: 0.6, o: 0 }, { at: voice.on(2, 'entire') - 0.3, dur: 0.6, ease: ease.move });
  show(publicNote, Math.max(voice.after(2, 'invoice') - 0.2, voice.on(2, 'does not summarize') + 2.2), 0.5);

  // line 3: to the two relays the request named; the sender chose
  const shrink3 = ch('shrink3');
  const relaysRow = ch('relaysRow');
  const ring = ch('ring');
  const relays = ch('relays');
  const lines = ch('lines');
  const sender3 = ch('sender3');
  const chose = ch('chose');
  const l2done = voice.end(2) + 0.1;
  hide(drawer, l2done, 0.7);
  hide(publicNote, l2done, 0.5);
  hide(whole, l2done, 0.5);
  hide(match, l2done, 0.5);
  hide(rehash, l2done, 0.5);
  hide(descHi, l2done, 0.5);
  tl.tween(shrink3, 1, { at: l2done + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(key, { x: RC_L3.x + 46, y: RC_L3.y + 140, k: 0.6, o: 1 }, { at: l2done + 0.1, dur: 1.0, ease: ease.move });
  show(relaysRow, voice.on(3, 'where does') - 0.1, 0.5);
  show(relays, voice.on(3, 'exactly') - 0.2, 0.6);
  tl.tween(lines, 1, { at: voice.on(3, 'exactly') + 0.2, dur: 1.3, ease: ease.draw });
  tl.tween(ring, 1, { at: voice.on(3, 'two relays') - 0.1, dur: 0.8, ease: ease.draw });
  show(sender3, voice.on(3, 'the sender') - 0.3, 0.5);
  show(chose, voice.on(3, 'chose') - 0.1, 0.5);
  const l3done = voice.on(4, 'claim') - 0.3;
  const l3gone = voice.on(4, 'clients') - 0.3;
  hide(relays, l3gone, 0.6);
  hide(lines, l3gone, 0.6);
  hide(ring, l3done, 0.5);
  hide(sender3, l3done, 0.5);
  hide(chose, l3done, 0.5);
  hide(relaysRow, l3done, 0.5);

  // line 4: three checks
  const toL4 = ch('toL4');
  const claim = ch('claim');
  const ck = [ch('k0'), ch('k1'), ch('k2')];
  const tick = [ch('x0'), ch('x1'), ch('x2')];
  tl.tween(toL4, 1, { at: l3done + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(key, { x: RC_L4.x + 46, y: RC_L4.y + 140, k: 0.6, o: 1 }, { at: l3done + 0.1, dur: 0.9, ease: ease.move });
  show(claim, voice.on(4, 'claim') - 0.1, 0.5);
  const ckWords = ['signer', 'invoice amount', 'embedded'];
  const tickWords: [string, string][] = [
    ['advertised', 'key'],
    ['requested', 'amount#2'],
    ['description', 'hash'],
  ];
  const nums = ch('nums');
  tl.tween(nums, 1, { at: voice.on(4, 'three things') - 0.1, dur: 0.9, ease: ease.linear });
  ckWords.forEach((w, i) => {
    show(ck[i], voice.on(4, w) - 0.15, 0.6);
    tl.tween(tick[i], 1, { at: voice.after(4, tickWords[i][1]) - 0.1, dur: 0.6, ease: ease.enter });
  });

  // line 5: all three pass; ⚡ 21 on the note; not proof of payment; the wallet's word
  const collapse = ch('collapse');
  const note = ch('note');
  const badge = ch('badge');
  const trust = ch('trust');
  const notProof = ch('notProof');
  const word = ch('word');
  tl.tween(collapse, 1, { at: voice.on(5, 'all three') - 0.1, dur: 0.9, ease: ease.move });
  hide(claim, voice.on(5, 'all three') - 0.1, 0.5);
  show(note, voice.on(5, 'the note') - 0.3, 0.7);
  tl.tween(badge, 1, { at: voice.on(5, 'twenty') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(key, { x: KEY5.x, y: KEY5.y, k: 1, o: 1 }, { at: voice.on(5, 'the note') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(trust, 1, { at: voice.on(5, 'not proof') - 0.4, dur: 1.0, ease: ease.draw });
  show(notProof, voice.on(5, 'not proof') - 0.1, 0.5);
  tl.tween(word, 1, { at: voice.on(5, 'trusting') - 0.1, dur: 1.0, ease: ease.draw });

  // line 6: the round trip; an ordinary event to count; the wallet that paid
  const toRing = ch('toRing');
  const st = [ch('st0'), ch('st1'), ch('st2'), ch('st3')];
  const marker = ch('marker');
  const count = ch('count');
  const wallet = ch('wallet');
  const askArc = ch('askArc');
  const l5done = voice.end(5) + 0.15;
  tl.tween(toRing, 1, { at: l5done, dur: 1.0, ease: ease.move });
  hide(trust, l5done, 0.5);
  hide(notProof, l5done, 0.5);
  hide(word, l5done, 0.5);
  tl.tween(key, { x: KEY5.x, y: KEY5.y, k: 1, o: 0 }, { at: l5done, dur: 0.5, ease: ease.move });
  const stWords = ['request', 'invoice', 'payment', 'receipt'];
  stWords.forEach((w, i) => show(st[i], voice.on(6, w) - 0.1, 0.5, ease.pop));
  tl.tween(marker, 1, { at: voice.on(6, 'one round') - 0.1, dur: 1.9, ease: ease.move });
  show(count, voice.on(6, 'count') - 0.4, 0.5);
  show(wallet, voice.on(6, 'wallet that paid') - 0.1, 0.6);
  tl.tween(askArc, 1, { at: voice.on(6, 'live on') - 0.1, dur: 1.0, ease: ease.draw });

  return {
    tl, cam, life, scene0, stamp, rise, firstTag, notSender, srvLit, byServer, grow, digits, rName, key, tags, gloss, tail, fromCh1,
    descHi, drawer, embRows, rowsBack, whole, rehash, fly, match, publicNote, shrink3, relaysRow, ring, relays, lines, sender3, chose,
    toL4, claim, nums, ck, tick, collapse, note, badge, trust, notProof, word, toRing, st, marker, count, wallet, askArc,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const march = life * 18;
  const float = Math.sin(life * 0.9) * 3;

  const scene0 = g(scene.scene0);
  const stamp = g(scene.stamp);
  const rise = g(scene.rise);
  const notSender = g(scene.notSender);
  const srvLit = g(scene.srvLit);

  const grow = g(scene.grow);
  const digits = Math.round(g(scene.digits));
  const key = s.get(scene.key);
  const tags = scene.tags.map(g);
  const gloss = scene.gloss.map(g);
  const tail = g(scene.tail);

  const descHi = g(scene.descHi);
  const drawer = g(scene.drawer);
  const embRows = g(scene.embRows);
  const rehash = g(scene.rehash);
  const fly = g(scene.fly);
  const match = g(scene.match);

  const shrink3 = g(scene.shrink3);
  const toL4 = g(scene.toL4);
  const collapse = g(scene.collapse);
  const note = g(scene.note);
  const badge = g(scene.badge);
  const trust = g(scene.trust);
  const word = g(scene.word);
  const toRing = g(scene.toRing);
  const st = scene.st.map(g);
  const marker = g(scene.marker);
  const wallet = g(scene.wallet);

  // the receipt card's frame through its states
  const ru = smooth(rise);
  const gu = smooth(grow);
  const s3 = smooth(shrink3);
  const s4 = smooth(toL4);
  const dashedBox: Box = {
    x: lerp(SERVER.x - DASHED.w / 2, DASHED.x, ru),
    y: lerp(SERVER.y - DASHED.h / 2, DASHED.y, ru),
    w: DASHED.w * lerp(0.4, 1, ru),
    h: DASHED.h * lerp(0.4, 1, ru),
  };
  const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
  let box = lerpBox(dashedBox, RC_FULL, gu);
  box = lerpBox(box, RC_L3, s3);
  box = lerpBox(box, RC_L4, s4);
  const fullOp = clamp((gu - 0.6) * 2.5) * (1 - clamp(s3 * 2.5));
  const compactOp = clamp((s3 - 0.5) * 2.5);
  const cardOp = (rise > 0.01 ? 1 : 0) * (1 - smooth(collapse));
  const dashed = gu < 0.5;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ============ line 0: sender, paid invoice, relay, server ============ */}
      {scene0 > 0.01 && (
        <g opacity={scene0}>
          <Person x={SENDER.x} y={SENDER.y} s={1.3} color={notSender > 0.5 ? '#4b5563' : SLATE_LIT} />
          <Txt x={SENDER.x} y={SENDER.y + 96} size={26} color={notSender > 0.5 ? DIM : SLATE_LIT}>
            sender
          </Txt>
          <Cross x={SENDER.x + 40} y={SENDER.y - 50} u={notSender} s={1.1} />
          <g transform={`translate(0,${float})`}>
            <Card x={INVOICE.x} y={INVOICE.y} w={INVOICE.w} h={INVOICE.h} tone="orange" />
            <Bolt x={INVOICE.x + 40} y={INVOICE.y + 44} h={40} color={ORANGE} />
            <Txt x={INVOICE.x + 68} y={INVOICE.y + 56} size={30} anchor="start" color={ORANGE} weight={800}>
              invoice
            </Txt>
            <Txt x={INVOICE.x + 34} y={INVOICE.y + 112} size={28} anchor="start" mono weight={700}>
              21000 msat
            </Txt>
            {stamp > 0.01 && (
              <g opacity={clamp(stamp)} transform={`translate(${INVOICE.x + INVOICE.w - 66},${INVOICE.y + 46}) rotate(-12) scale(${lerp(1.6, 1, clamp(stamp))})`}>
                <rect x={-58} y={-26} width={116} height={52} rx={8} fill="none" stroke={RIGHT} strokeWidth={4} />
                <Txt x={0} y={11} size={30} color={RIGHT} weight={900} halo={false}>
                  PAID
                </Txt>
              </g>
            )}
          </g>
          <Relay x={RELAY0.x} y={RELAY0.y} s={0.75} life={life} lit={ru} label={null} />
          <Txt x={RELAY0.x + 70} y={RELAY0.y + 10} size={26} color={GREEN} anchor="start">
            relay
          </Txt>
          <WalletServer x={SERVER.x} y={SERVER.y} s={SERVER.s} lit={srvLit} life={life} />
          {rise > 0.01 && (
            <Arc x1={SERVER.x - 40} y1={SERVER.y - 90} cx={SERVER.x - 120} cy={DASHED.y + 40} x2={DASHED.x + DASHED.w + 10} y2={DASHED.y + DASHED.h / 2} u={ru} color={GREEN} width={3} dash="3 8" march={march} head={false} />
          )}
          {rise > 0.6 && <Arc x1={DASHED.x + DASHED.w / 2} y1={DASHED.y - 8} cx={RELAY0.x} cy={DASHED.y - 40} x2={RELAY0.x} y2={RELAY0.y + 50} u={clamp((rise - 0.6) * 2.5)} color={GREEN} width={3} />}
        </g>
      )}
      {g(scene.firstTag) > 0.01 && (
        <Txt x={DASHED.x + DASHED.w / 2} y={DASHED.y + DASHED.h + 44} size={26} color={GREEN} weight={600} opacity={g(scene.firstTag) * ru}>
          first nostr event of the zap
        </Txt>
      )}
      {g(scene.byServer) > 0.01 && (
        <g opacity={g(scene.byServer)}>
          <Txt x={SERVER.x + 6} y={236} size={26} weight={700} color={INK}>
            published by
          </Txt>
          <Txt x={SERVER.x + 6} y={268} size={26} weight={700} color={INK}>
            the wallet server
          </Txt>
        </g>
      )}

      {/* ============ the receipt card ============ */}
      {cardOp > 0.01 && (
        <g opacity={cardOp} transform={`translate(0,${float})`}>
          <Card x={box.x} y={box.y} w={box.w} h={box.h} tone="green" dashed={dashed} march={march} glow={dashed ? 0 : 0.4} />
          {dashed && box.w > DASHED.w * 0.7 && (
            <Txt x={box.x + box.w / 2} y={box.y + box.h / 2 + 12} size={30 * (box.w / DASHED.w)} color={GREEN} weight={700}>
              zap receipt
            </Txt>
          )}
          {/* full: header and the six rows */}
          {fullOp > 0.01 && (
            <g opacity={fullOp}>
              {digits > 0 && (
                <Txt x={RC_FULL.x + 30} y={RC_FULL.y + 92} size={80} mono anchor="start" color={GREEN} weight={800}>
                  {'9735'.slice(0, digits)}
                </Txt>
              )}
              <Txt x={RC_FULL.x + 250} y={RC_FULL.y + 84} size={32} anchor="start" weight={700} opacity={g(scene.rName)}>
                zap receipt
              </Txt>
              <Txt x={RC_FULL.x + RC_FULL.w - 26} y={RC_FULL.y + 36} size={22} anchor="end" color={DIM} weight={500}>
                made-up example
              </Txt>
              <line x1={RC_FULL.x + 22} x2={RC_FULL.x + RC_FULL.w - 22} y1={RC_FULL.y + 116} y2={RC_FULL.y + 116} stroke={GREEN} strokeOpacity={0.35} strokeWidth={1.5} />
              <Row x={R_X} y={R_Y[0]} kw={R_KW} k="pubkey" v={KEY_SHORT} vColor={YELLOW} opacity={clamp(gu * 2 - 1) * (1 - g(scene.rowsBack))} />
              {g(scene.fromCh1) > 0.01 && (
                <Txt x={R_X + R_KW + monoW(26, 9) + 80} y={R_Y[0]} size={24} anchor="start" color={YELLOW} weight={600} opacity={g(scene.fromCh1)} halo={false}>
                  from chapter 1
                </Txt>
              )}
              {[
                { k: 'p', v: RECIPIENT_SHORT, gl: 'who got paid' },
                { k: 'P', v: SENDER_SHORT, gl: 'who sent it' },
                { k: 'e', v: NOTE_SHORT, gl: 'the note zapped' },
              ].map((r, i) => (
                <g key={r.k} opacity={1 - g(scene.rowsBack)}>
                  <Row x={R_X} y={R_Y[i + 1]} kw={R_KW} k={r.k} v={<tspan fillOpacity={tags[i]}>{r.v}</tspan>} kColor={tags[i] > 0.5 ? GREEN : undefined} />
                  <Txt x={R_X + R_KW + monoW(26, 9) + 24} y={R_Y[i + 1]} size={24} anchor="start" color={GREEN} weight={600} opacity={gloss[i]} halo={false}>
                    {r.gl}
                  </Txt>
                </g>
              ))}
              <g>
                <Band x={R_X - 12} y={R_Y[4] - 34} w={RC_FULL.w - 36} h={46} color={GREEN} opacity={descHi} />
                <Row x={R_X} y={R_Y[4]} kw={R_KW} k="description" v={<tspan fillOpacity={tail}>{'{"kind":9734,…}'}</tspan>} kColor={descHi > 0.5 ? GREEN : undefined} size={26} />
                <Row x={R_X} y={R_Y[5]} kw={R_KW} k="bolt11" v={<tspan fillOpacity={tail}>lnbc210n1p…</tspan>} vColor={ORANGE} size={26} />
              </g>
              {/* the invoice's description hash, beside bolt11 */}
              {rehash > 0.01 && (
                <g opacity={rehash}>
                  <DigestGrid x={BOLT_GRID.x} y={BOLT_GRID.y} cell={G_CELL} gap={G_GAP} bits={DESC_BITS} color={YELLOW} />
                  {match > 0.01 && <rect x={BOLT_GRID.x - 8} y={BOLT_GRID.y - 8} width={GS + 16} height={GS + 16} rx={8} fill="none" stroke={RIGHT} strokeWidth={3} opacity={match} />}
                </g>
              )}
            </g>
          )}
          {/* compact: header and the signing key */}
          {compactOp > 0.01 && (
            <g opacity={compactOp}>
              <Txt x={box.x + 28} y={box.y + 78} size={64} mono anchor="start" color={GREEN} weight={800}>
                9735
              </Txt>
              <Txt x={box.x + 210} y={box.y + 72} size={28} anchor="start" weight={700}>
                zap receipt
              </Txt>
              <Txt x={box.x + 28} y={box.y + 112} size={22} anchor="start" color={DIM} weight={500} opacity={1 - s4}>
                signed by
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ============ line 2: the embedded request ============ */}
      {drawer > 0.01 && (
        <g opacity={clamp(drawer * 2)}>
          <path d={`M${R_X + R_KW + monoW(26, 16) + 10},${R_Y[4] - 9 + float} C${EMB.x - 30},${R_Y[4] - 9} ${EMB.x - 40},${EMB.y + 120} ${EMB.x},${EMB.y + 120}`} stroke={GREEN} strokeWidth={2.5} fill="none" strokeDasharray="4 6" strokeDashoffset={-march} />
          <g transform={`translate(${lerp(-260, 0, smooth(drawer))},${float}) `}>
            <g transform={`translate(${EMB.x},${EMB.y + 120}) scale(${lerp(0.3, 1, smooth(drawer))}) translate(${-EMB.x},${-(EMB.y + 120)})`}>
              <Card x={EMB.x} y={EMB.y} w={EMB.w} h={EMB.h} tone="green" />
              <Txt x={EMB.x + 28} y={EMB.y + 50} size={30} anchor="start" color={GREEN} weight={700}>
                zap request
              </Txt>
              <line x1={EMB.x + 20} x2={EMB.x + EMB.w - 20} y1={EMB.y + 70} y2={EMB.y + 70} stroke={GREEN} strokeOpacity={0.35} strokeWidth={1.5} />
              {EMB_ROWS.map((r, i) => (
                <Row
                  key={`${r.k}-${i}`}
                  x={E_X + (r.sub ? 26 : 0)}
                  y={E_Y0 + i * E_PITCH}
                  kw={E_KW - (r.sub ? 26 : 0)}
                  k={r.k}
                  v={r.v}
                  vColor={r.c ?? INK}
                  size={22}
                  opacity={clamp(embRows * 12 - i)}
                />
              ))}
              {embRows > 0.95 && <Seal x={E_X + E_KW + monoW(22, 10) + 26} y={E_Y0 + 10 * E_PITCH - 8} r={13} opacity={clamp((embRows - 0.95) * 20)} />}
              {rehash > 0.01 && fly < 0.999 && <DigestGrid x={EMB_GRID.x} y={EMB_GRID.y} cell={G_CELL} gap={G_GAP} bits={DESC_BITS} opacity={rehash * (1 - clamp(fly * 4))} />}
            </g>
          </g>
          {g(scene.whole) > 0.01 && (
            <Txt x={EMB.x + EMB.w / 2} y={EMB.y - 22} size={28} color={GREEN} weight={700} opacity={g(scene.whole) * (1 - g(scene.publicNote))}>
              carried whole, not summarized
            </Txt>
          )}
          {g(scene.publicNote) > 0.01 && (
            <Txt x={EMB.x + EMB.w / 2} y={EMB.y - 22} size={24} color={SLATE_LIT} weight={600} opacity={g(scene.publicNote)}>
              sender, recipient and note are public
            </Txt>
          )}
        </g>
      )}
      {/* the re-hash grid flies from the embedded request to the bolt11 row */}
      {fly > 0.01 && fly < 0.999 && (
        <DigestGrid
          x={lerp(EMB_GRID.x, BOLT_GRID.x, smooth(fly))}
          y={lerp(EMB_GRID.y, BOLT_GRID.y, smooth(fly)) - Math.sin(smooth(fly) * Math.PI) * 50 + float}
          cell={G_CELL * lerp(1, 1, fly)}
          gap={G_GAP}
          bits={DESC_BITS}
          frame={false}
        />
      )}
      {match > 0.01 && (
        <g opacity={match}>
          <Tick x={BOLT_GRID.x + GS + 40} y={BOLT_GRID.y + GS / 2 + float} u={match} />
        </g>
      )}

      {/* ============ line 3: the relays row, the two relays, the sender ============ */}
      {g(scene.relaysRow) > 0.01 && (
        <g opacity={g(scene.relaysRow)} transform={`translate(0,${float})`}>
          {/* the request carried inside the receipt, opened at its relays tag */}
          <rect x={RC_L3.x + 14} y={RC_L3.y + 196} width={RC_L3.w - 28} height={66} rx={14} fill="rgba(74,222,128,0.06)" stroke={GREEN} strokeWidth={2} strokeDasharray="6 5" />
          <Txt x={RC_L3.x + 30} y={RC_L3.y + 188} size={20} anchor="start" color={GREEN} weight={700}>
            inside: the 9734 request
          </Txt>
          <Row x={RC_L3.x + 30} y={RC_L3.y + 238} kw={monoW(24, 8)} k="relays" v="relay.damus.io nos.lol" size={24} vColor={GREEN} />
          {g(scene.ring) > 0.01 && (
            <rect x={RC_L3.x + 20} y={RC_L3.y + 208} width={RC_L3.w - 40} height={44} rx={22} fill="none" stroke={YELLOW} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g(scene.ring)} />
          )}
        </g>
      )}
      {g(scene.relays) > 0.01 && (
        <g opacity={g(scene.relays)}>
          {RELAYS.map((r, i) => (
            <g key={r.name}>
              <Arc x1={RC_L3.x + RC_L3.w + 12} y1={RC_L3.y + RC_L3.h / 2 + float} cx={RC_L3.x + RC_L3.w + 140} cy={r.y} x2={r.x - 80} y2={r.y} u={clamp(g(scene.lines) * 1.3 - i * 0.3)} color={GREEN} width={3.5} />
              <Relay x={r.x} y={r.y} s={0.85} life={life} lit={clamp(g(scene.lines) * 1.3 - i * 0.3)} label={r.name} labelSize={26} />
            </g>
          ))}
        </g>
      )}
      {g(scene.sender3) > 0.01 && (
        <g opacity={g(scene.sender3)}>
          <Person x={SENDER3.x} y={SENDER3.y} s={1.3} />
          <path d={`M${SENDER3.x + 30},${SENDER3.y - 10} L${RC_L3.x + 10},${RC_L3.y + 230 + float}`} stroke={SLATE_LIT} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 9" />
          <Txt x={SENDER3.x + 10} y={SENDER3.y + 100} size={26} weight={600} opacity={g(scene.chose)}>
            the sender
          </Txt>
          <Txt x={SENDER3.x + 10} y={SENDER3.y + 134} size={26} weight={600} opacity={g(scene.chose)}>
            chose where it goes
          </Txt>
        </g>
      )}

      {/* ============ the receipt key (from chapter 1) ============ */}
      {key.o > 0.01 && <ReceiptKey x={key.x} y={key.y + (key.k < 0.9 ? float : 0)} s={key.k} size={key.k > 0.9 ? 34 : 24} hex={key.k < 0.7 ? false : true} opacity={key.o} glow={0.4} />}
      {key.o > 0.01 && (shrink3 > 0.5 || toL4 > 0.5) && note < 0.01 && (
        <Txt x={key.x + 34} y={key.y + 9 + float} size={24} anchor="start" mono weight={700} color={YELLOW} opacity={key.o}>
          {KEY_SHORT}
        </Txt>
      )}

      {/* ============ line 4: the checklist ============ */}
      {g(scene.claim) > 0.01 && (
        <Txt x={RC_L4.x + RC_L4.w / 2} y={RC_L4.y - 30} size={28} color={AMBER} weight={700} opacity={g(scene.claim)}>
          a claim, to be checked
        </Txt>
      )}
      {g(scene.nums) > 0.01 &&
        [0, 1, 2].map((i) => {
          const n = clamp(g(scene.nums) * 3.4 - i);
          const u = g(scene.ck[i]);
          const t = g(scene.tick[i]);
          const c = smooth(collapse);
          if (n <= 0.01) return null;
          const y = CK_Y[i];
          // collapse: each row goes, and its tick slides to the top of the note
          const tx = lerp(0, NOTE.x + NOTE.w - 150 + i * 46 - (CK_X + 700), c);
          const ty = lerp(0, NOTE.y + 46 - (y + 40), c);
          return (
            <g key={i}>
              <g opacity={n * (1 - clamp(c * 2.5))}>
                <circle cx={CK_X - 2} cy={y - 10} r={22 * smooth(n)} fill="none" stroke={t > 0.5 ? RIGHT : SLATE_LIT} strokeWidth={3} />
                <Txt x={CK_X - 2} y={y} size={28} weight={800} color={t > 0.5 ? RIGHT : SLATE_LIT} halo={false}>
                  {String(i + 1)}
                </Txt>
              </g>
              {u > 0.01 && (
                <g opacity={u * (1 - clamp(c * 2.5))} transform={`translate(${(1 - smooth(u)) * 30},0)`}>
                  <Txt x={CK_X + 40} y={y} size={28} anchor="start" weight={700} color={INK}>
                    {['signer = advertised key', 'invoice amount = requested amount', 'request hashes to the invoice'][i]}
                  </Txt>
                  {i === 0 && (
                    <g>
                      <ReceiptKey x={CK_X + 70} y={y + 50} s={0.55} size={26} />
                      <Txt x={CK_X + 300} y={y + 59} size={32} weight={800} color={t > 0.5 ? RIGHT : DIM}>
                        =
                      </Txt>
                      <ReceiptKey x={CK_X + 360} y={y + 50} s={0.55} size={26} />
                      <text y={y + 90} fontFamily={UI} fontSize={21} fontWeight={600} fill={DIM}>
                        <tspan x={CK_X + 52}>signed the receipt</tspan>
                        <tspan x={CK_X + 342}>advertised</tspan>
                      </text>
                    </g>
                  )}
                  {i === 1 && (
                    <g>
                      <text y={y + 60} fontFamily={MONO} fontSize={28} fontWeight={700}>
                        <tspan x={CK_X + 52} fill={ORANGE}>21000 msat</tspan>
                        <tspan x={CK_X + 290} fill={t > 0.5 ? RIGHT : DIM}>=</tspan>
                        <tspan x={CK_X + 342} fill={GREEN}>21000 msat</tspan>
                      </text>
                      <text y={y + 90} fontFamily={UI} fontSize={21} fontWeight={600} fill={DIM}>
                        <tspan x={CK_X + 52}>invoice</tspan>
                        <tspan x={CK_X + 342}>request</tspan>
                      </text>
                    </g>
                  )}
                  {i === 2 && (
                    <g>
                      <DigestGrid x={CK_X + 58} y={y + 22} cell={4} gap={1.2} bits={DESC_BITS} />
                      <Txt x={CK_X + 182} y={y + 72} size={32} weight={800} color={t > 0.5 ? RIGHT : DIM}>
                        =
                      </Txt>
                      <DigestGrid x={CK_X + 222} y={y + 22} cell={4} gap={1.2} bits={DESC_BITS} />
                      <text y={y + 56} fontFamily={UI} fontSize={21} fontWeight={600} fill={DIM}>
                        <tspan x={CK_X + 350}>request, hashed</tspan>
                        <tspan x={CK_X + 350} dy={28}>description hash</tspan>
                      </text>
                    </g>
                  )}
                </g>
              )}
              <g transform={`translate(${tx},${ty})`}>
                <Tick x={CK_X + 700} y={y + 40} u={t} s={lerp(1.2, 0.8, c)} />
              </g>
            </g>
          );
        })}

      {/* ============ line 5: the note with ⚡ 21 ============ */}
      {note > 0.01 && (
        <g>
          {(() => {
            const r = smooth(toRing);
            const nb: Box = lerpBox(NOTE, NOTE6, r);
            const k = nb.w / NOTE.w;
            return (
              <g opacity={note} transform={`translate(${nb.x},${nb.y + float}) scale(${k}) translate(${-NOTE.x},${-NOTE.y})`}>
                <Card x={NOTE.x} y={NOTE.y} w={NOTE.w} h={NOTE.h} tone="slate" />
                <circle cx={NOTE.x + 50} cy={NOTE.y + 50} r={22} fill="#475569" />
                <Txt x={NOTE.x + 86} y={NOTE.y + 60} size={24} anchor="start" color={SLATE_LIT} mono weight={600} opacity={1 - r}>
                  {`note ${NOTE_SHORT}`}
                </Txt>
                <rect x={NOTE.x + 34} y={NOTE.y + 104} width={150} height={14} rx={7} fill="#3b4656" opacity={1 - r} />
                <rect x={NOTE.x + 34} y={NOTE.y + 132} width={110} height={14} rx={7} fill="#3b4656" opacity={1 - r} />
                {badge > 0.01 && (
                  <g transform={`translate(${BADGE.x},${BADGE.y}) scale(${clamp(badge, 0, 1.2)})`}>
                    <rect x={-140} y={-58} width={280} height={116} rx={58} fill="#2a2208" stroke={YELLOW} strokeWidth={4} />
                    <Bolt x={-86} y={0} h={70} color={YELLOW} />
                    <Txt x={-8} y={30} size={84} color={YELLOW} weight={900} halo={false}>
                      21
                    </Txt>
                    <Txt x={84} y={22} size={30} color={YELLOW} weight={700} halo={false} opacity={1 - clamp(r * 3)}>
                      sats
                    </Txt>
                  </g>
                )}
              </g>
            );
          })()}
          {g(scene.count) > 0.01 && (
            <Txt x={NOTE6.x + NOTE6.w / 2} y={NOTE6.y + NOTE6.h + 40} size={24} color={GREEN} weight={600} opacity={g(scene.count)}>
              any client can count it
            </Txt>
          )}
        </g>
      )}
      <TrustMarker x={BADGE.x - 160} y={BADGE.y - 78 + float} w={320} h={156} u={trust} march={march} r={70} />
      {g(scene.notProof) > 0.01 && (
        <Txt x={BADGE.x} y={BADGE.y + 132} size={30} color={AMBER} weight={800} opacity={g(scene.notProof)}>
          not proof of payment
        </Txt>
      )}
      {word > 0.01 && (
        <g>
          <Arc x1={BADGE.x + 172} y1={BADGE.y - 30 + float} cx={KEY5.x - 120} cy={KEY5.y + 70} x2={KEY5.x - 40} y2={KEY5.y + 20} u={word} color={AMBER} width={3.5} dash="10 8" march={march} />
          <Txt x={KEY5.x + 60} y={KEY5.y + 80} size={30} color={AMBER} weight={800} opacity={clamp(word * 2 - 0.5)}>
            the wallet's word
          </Txt>
        </g>
      )}

      {/* ============ line 6: the ring ============ */}
      {toRing > 0.01 && (
        <g opacity={toRing}>
          <ellipse cx={RING.cx} cy={RING.cy} rx={RING.rx} ry={RING.ry} fill="none" stroke="#334155" strokeWidth={3} />
          {/* lightning half and nostr half */}
          <path d={`M${ringAt(-Math.PI / 2)[0]},${ringAt(-Math.PI / 2)[1]} A${RING.rx},${RING.ry} 0 0 1 ${ringAt(Math.PI / 2)[0]},${ringAt(Math.PI / 2)[1]}`} fill="none" stroke={ORANGE} strokeWidth={4} opacity={0.5 * clamp(st[1] + st[2])} />
          <path d={`M${ringAt(Math.PI / 2)[0]},${ringAt(Math.PI / 2)[1]} A${RING.rx},${RING.ry} 0 0 1 ${ringAt(-Math.PI / 2)[0]},${ringAt(-Math.PI / 2)[1]}`} fill="none" stroke={GREEN} strokeWidth={4} opacity={0.5 * clamp(st[0] + st[3])} />
          {STATIONS.map((stn, i) => {
            const [x, y] = ringAt(stn.a);
            const u = st[i];
            if (u <= 0.01) return null;
            const right = Math.cos(stn.a) > 0;
            return (
              <g key={stn.name} opacity={clamp(u)}>
                <circle cx={x} cy={y} r={20 * clamp(u, 0, 1.2)} fill="#0b1220" stroke={stn.color} strokeWidth={5} />
                <circle cx={x} cy={y} r={7} fill={stn.color} />
                <Txt x={x + (right ? 34 : -34)} y={y + 10} size={30} anchor={right ? 'start' : 'end'} color={stn.color} weight={800}>
                  {stn.name}
                </Txt>
              </g>
            );
          })}
          {marker > 0.01 && marker < 0.999 && (
            <g>
              {(() => {
                const a = STATIONS[0].a + marker * Math.PI * 2;
                const [x, y] = ringAt(a);
                return (
                  <>
                    <circle cx={x} cy={y} r={26} fill={YELLOW} opacity={0.2} />
                    <circle cx={x} cy={y} r={11} fill={YELLOW} />
                  </>
                );
              })()}
            </g>
          )}
          {g(scene.marker) > 0.3 && (
            <Txt x={RING.cx} y={RING.cy + 146} size={26} color={SLATE_LIT} weight={600} opacity={clamp((marker - 0.3) * 3)}>
              one round trip, two networks
            </Txt>
          )}
        </g>
      )}
      {wallet > 0.01 && (
        <g opacity={wallet}>
          <Phone x={1110} y={330} s={1} dashed march={march} />
          <Txt x={1110} y={450} size={26} color={ORANGE} weight={600}>
            the wallet: next
          </Txt>
          <Arc x1={1090} y1={240} cx={1000} cy={40} x2={ringAt(-2.2)[0] + 40} y2={ringAt(-2.2)[1] - 50} u={g(scene.askArc)} color={GREEN} width={3.5} dash="8 8" march={march} />
          {g(scene.askArc) > 0.5 && (
            <Txt x={1000} y={120} size={64} color={GREEN} weight={900} opacity={clamp(g(scene.askArc) * 2 - 1)}>
              ?
            </Txt>
          )}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
