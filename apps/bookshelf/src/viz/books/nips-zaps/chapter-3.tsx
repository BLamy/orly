// Zaps, chapter 3: the digest. The zap request runs through SHA-256 and its true 256 bits settle into a 16 by 16
// grid; the grid is written into a bolt11 invoice as its description hash, scatters when one character of the
// request changes, rides with the invoice over lightning, and ends drawn in both the request and the invoice.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Arc, Band, Bolt, Card, CastDefs, DESC_BITS, DIM, DigestGrid, GREEN, HASH_SHORT, INK, NOTE_SHORT, ORANGE, Phone, Pill,
  RECIPIENT_SHORT, RED, REQUEST_JSON, RIGHT, Row, SLATE_LIT, SatToken, TAMPERED_BITS, TAMPERED_SHORT, Tick, Txt,
  WalletServer, YELLOW, bump, clamp, gridSize, lerp, monoW, smooth, typed,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const CARD = { x: 50, y: 110, w: 340, h: 400 };
const ROW_X = CARD.x + 24;
const ROW_KW = 102;
const ROW_Y = [262, 314, 366, 418];
const SERVER = { x: 1110, y: 300, s: 0.85 };

// the press and the big grid
const PRESS = { x: 702, y: 40 };
type G = { x: number; y: number; cell: number; gap: number };
const BIG: G = { x: 702 - gridSize(17, 4) / 2, y: 172, cell: 17, gap: 4 };
// the invoice, and where its description hash grid sits
const INV = { x: 690, y: 110, w: 530, h: 380 };
const SMALL: G = { x: INV.x + 24, y: 240, cell: 10, gap: 2.5 };
const LIVE: G = { x: 420, y: 240, cell: 10, gap: 2.5 };
const RIGHT_X = INV.x + 240;
// line 5: the request card and the invoice, side by side
const L5_CARD = { x: 70, y: 150, w: 400, h: 340 };
const L5_INV = { x: 810, y: 150, w: 400, h: 340 };
const L5_G = (box: { x: number; y: number; w: number }): G => ({ x: box.x + (box.w - gridSize(10, 2.5)) / 2, y: 236, cell: 10, gap: 2.5 });
// line 4: the phone, the lightning network, the server
const PHONE = { x: 150, y: 330 };
const NODES = [
  { x: 330, y: 360 },
  { x: 480, y: 300 },
  { x: 640, y: 370 },
  { x: 800, y: 310 },
  { x: 950, y: 360 },
];
const PATH = [{ x: PHONE.x + 50, y: PHONE.y }, ...NODES, { x: SERVER.x - 80, y: 330 }];
const pathAt = (u: number): [number, number] => {
  const n = PATH.length - 1;
  const f = clamp(u) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const t = f - i;
  return [lerp(PATH[i].x, PATH[i + 1].x, t), lerp(PATH[i].y, PATH[i + 1].y, t)];
};

const STRIP = `${REQUEST_JSON.slice(0, 30)}…`;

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

  // line 0: the server holds the request; it hashes it
  const card = ch('card');
  const srv = ch('srv');
  const hold = ch('hold');
  const idTag = ch('idTag');
  const press = ch('press');
  const hashTag = ch('hashTag');
  show(card, 0, 0.6);
  show(srv, 0, 0.6);
  tl.tween(hold, 1, { at: voice.on(0, 'holds') - 0.2, dur: 0.8, ease: ease.draw });
  show(idTag, voice.on(0, 'same thing') - 0.05, 0.5);
  tl.tween(press, 1, { at: voice.on(0, 'hashes') - 0.3, dur: 0.6, ease: ease.pop });
  show(hashTag, voice.on(0, 'hashes'), 0.5);
  hide(idTag, voice.at(1) - 0.1, 0.5);
  hide(hashTag, voice.at(1) - 0.1, 0.5);
  hide(hold, voice.on(0, 'hashes') - 0.3, 0.4);
  hide(srv, voice.at(1) - 0.1, 0.6);

  // line 1: stringified, SHA-256, the true bits
  const strip = ch('strip');
  const feed = ch('feed');
  const slam = ch('slam');
  const shaName = ch('shaName');
  const reveal = ch('reveal');
  const bits = ch('bits');
  const hex = ch('hex');
  const fromLeft = ch('fromLeft');
  const real = ch('real');
  show(strip, voice.on(1, 'stringified') - 0.1, 0.5);
  tl.tween(feed, 1, { at: voice.on(1, 'runs through') - 0.1, dur: 1.1, ease: ease.move });
  show(shaName, voice.on(1, 's-h-a') - 0.1, 0.4);
  tl.tween(slam, 1, { at: voice.on(1, 's-h-a'), dur: 0.25, ease: ease.move });
  tl.tween(slam, 0, { at: voice.on(1, 's-h-a') + 0.35, dur: 0.6, ease: ease.move });
  tl.tween(reveal, 1, { at: voice.on(1, 's-h-a') + 0.3, dur: 1.6, ease: ease.linear });
  show(bits, voice.on(1, 'true bits') - 0.1, 0.5);
  show(hex, voice.on(1, 'digest') - 0.05, 0.5);
  show(fromLeft, voice.on(1, 'computed') - 0.05, 0.6);
  tl.tween(real, 1, { at: voice.on(1, 'not an illustration') - 0.05, dur: 0.9, ease: ease.move });
  hide(strip, voice.on(1, 's-h-a') + 0.4, 0.4);

  // line 2: a bolt11 invoice grows; the digest is written into its description hash
  const inv = ch('inv');
  const head = ch('head');
  const rows = ch('rows');
  const gridGo = ch('gridGo');
  const gridWait = ch('gridWait');
  const descLbl = ch('descLbl');
  const forLbl = ch('forLbl');
  const pulse = ch('pulse');
  const l2 = voice.at(2);
  hide(bits, l2 - 0.2, 0.5);
  hide(fromLeft, l2 - 0.2, 0.5);
  hide(press, l2 - 0.2, 0.5);
  hide(shaName, l2 - 0.2, 0.5);
  tl.tween(gridWait, 1, { at: voice.on(2, 'mints') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(inv, 1, { at: voice.on(2, 'mints') + 0.1, dur: 1.2, ease: ease.move });
  show(head, voice.on(2, 'bolt eleven') - 0.1, 0.5);
  show(rows, voice.on(2, 'payment request') - 0.1, 0.6);
  tl.tween(gridGo, 1, { at: voice.on(2, 'writes') - 0.05, dur: 1.4, ease: ease.move });
  show(descLbl, voice.on(2, 'description hash') - 0.1, 0.5);
  show(forLbl, voice.after(2, 'description hash'), 0.5);
  tl.tween(pulse, 1, { at: voice.on(2, 'built around'), dur: 1.0, ease: ease.linear });
  const subGone = ch('subGone');
  show(subGone, voice.end(2) + 0.15, 0.5, ease.move);

  // line 3: change one character; the digest scatters; restored; what is bound and what is not
  const live = ch('live');
  const flip = ch('flip');
  const scatter = ch('scatter');
  const verdict = ch('verdict'); // -1 mismatch … +1 match
  const verdictOn = ch('verdictOn');
  const bound = ch('bound');
  const pGlow = ch('pGlow');
  const eGlow = ch('eGlow');
  const amountSep = ch('amountSep');
  show(live, voice.at(3) - 0.1, 0.6);
  show(flip, voice.on(3, 'change') + 0.1, 0.4);
  tl.tween(scatter, 1, { at: voice.on(3, 'character') + 0.3, dur: 1.3, ease: ease.move });
  tl.set(verdict, -1, voice.on(3, 'scatters') - 0.1);
  show(verdictOn, voice.on(3, 'scatters') - 0.1, 0.4);
  tl.tween(flip, 0, { at: voice.on(3, 'paying') - 0.15, dur: 0.4, ease: ease.move });
  tl.tween(scatter, 0, { at: voice.on(3, 'paying') - 0.1, dur: 0.8, ease: ease.move });
  tl.set(verdict, 1, voice.on(3, 'paying') + 0.5);
  show(pGlow, voice.on(3, 'recipient') - 0.1, 0.4);
  show(eGlow, voice.on(3, 'note') - 0.1, 0.4);
  show(bound, voice.on(3, 'recipient') - 0.1, 0.5);
  show(amountSep, voice.on(3, 'amount') - 0.1, 0.5);

  // line 4: the invoice travels to the sender's wallet; sats move over lightning; nostr has seen nothing
  const l3done = voice.end(3) + 0.15;
  const away = ch('away');
  const toPhone = ch('toPhone');
  const phone = ch('phone');
  const paid = ch('paid');
  const flow = ch('flow');
  const netLbl = ch('netLbl');
  const slot = ch('slot');
  const next = ch('next');
  show(away, l3done, 0.6, ease.move);
  show(phone, voice.on(4, 'invoice') - 0.1, 0.5);
  tl.tween(toPhone, 1, { at: voice.on(4, 'travels'), dur: 1.6, ease: ease.move });
  show(paid, voice.on(4, 'pays it') - 0.1, 0.4);
  tl.tween(srv, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  const net = ch('net');
  tl.tween(net, 1, { at: voice.on(4, 'lightning wallet') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(flow, 1, { at: voice.on(4, 'sats move') - 0.1, dur: voice.end(4) + 0.2 - voice.on(4, 'sats move'), ease: ease.linear });
  show(netLbl, voice.on(4, 'outside nostr') - 0.1, 0.5);
  show(slot, voice.on(4, 'nostr has not') - 0.1, 0.6);
  show(next, voice.on(4, 'changes next') - 0.1, 0.5);
  const l4done = voice.end(4) + 0.15;
  hide(phone, l4done, 0.5);
  hide(netLbl, l4done, 0.5);
  hide(slot, l4done, 0.5);
  hide(next, l4done, 0.5);
  hide(srv, l4done, 0.5);

  // line 5: one digest, two worlds. The pair slides in as line 4's picture leaves, so the stage is never empty.
  const pair = ch('pair');
  const join = ch('join');
  const sameLbl = ch('sameLbl');
  const lock = ch('lock');
  const paidQ = ch('paidQ');
  const receipt = ch('receipt');
  tl.tween(pair, 1, { at: l4done + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(join, 1, { at: voice.on(5, 'fingerprinted') - 0.3, dur: 1.2, ease: ease.draw });
  show(sameLbl, voice.on(5, 'fingerprinted') + 0.4, 0.5);
  tl.tween(lock, 1, { at: voice.on(5, 'tied') - 0.05, dur: 0.7, ease: ease.pop });
  show(paidQ, voice.on(5, 'whether') - 0.05, 0.5);
  show(receipt, voice.on(5, 'heard nothing') - 0.1, 0.6);

  return {
    tl, cam, life, card, srv, hold, idTag, press, hashTag, strip, feed, slam, shaName, reveal, bits, hex, fromLeft, real,
    inv, head, rows, gridGo, gridWait, subGone, descLbl, forLbl, pulse, live, flip, scatter, verdict, verdictOn, bound, pGlow, eGlow,
    amountSep, away, toPhone, phone, paid, flow, net, netLbl, slot, next, pair, join, sameLbl, lock, paidQ, receipt,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Press({ slam, opacity, label }: { slam: number; opacity: number; label: string }) {
  if (opacity <= 0.01) return null;
  const x = PRESS.x;
  const y = PRESS.y;
  const plateY = y + 66 + slam * 52;
  return (
    <g opacity={clamp(opacity)}>
      <rect x={x - 150} y={y} width={300} height={52} rx={12} fill="#2a2a10" stroke={YELLOW} strokeWidth={2.5} />
      <rect x={x - 22} y={y + 52} width={44} height={plateY - y - 52} fill="#3a3a18" stroke={YELLOW} strokeWidth={1.5} />
      <rect x={x - 120} y={plateY} width={240} height={18} rx={6} fill={YELLOW} opacity={0.85} />
      <Txt x={x} y={y + 36} size={28} color={YELLOW} weight={800} halo={false}>
        {label}
      </Txt>
    </g>
  );
}

/** A small padlock; shut goes 0 (open shackle) to 1 (closed). (x, y) is the middle of its body. */
function Padlock({ x, y, shut }: { x: number; y: number; shut: number }) {
  const lift = (1 - smooth(shut)) * 14;
  return (
    <g>
      <circle cx={x} cy={y} r={34} fill="#0b0a04" />
      <path d={`M${x - 12},${y - 6 - lift} L${x - 12},${y - 20 - lift} A12,12 0 0 1 ${x + 12},${y - 20 - lift} L${x + 12},${y - 6 - (shut > 0.5 ? 0 : lift)}`} fill="none" stroke={YELLOW} strokeWidth={5} strokeLinecap="round" />
      <rect x={x - 20} y={y - 8} width={40} height={30} rx={6} fill={YELLOW} />
      <circle cx={x} cy={y + 5} r={4} fill="#3d3410" />
    </g>
  );
}

function Megaphone({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} fill="none" stroke={GREEN} strokeWidth={3} strokeLinejoin="round">
      <path d="M-18,-8 L4,-8 L22,-20 L22,20 L4,8 L-18,8 Z" fill="#12301f" />
      <path d="M-10,8 L-6,22 L2,22 L0,8" />
      <path d="M30,-10 Q36,0 30,10 M36,-16 Q46,0 36,16" strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const march = life * 18;
  const float = Math.sin(life * 0.9) * 3;

  const card = g(scene.card);
  const srv = g(scene.srv);
  const hold = g(scene.hold);
  const press = g(scene.press);
  const strip = g(scene.strip);
  const feed = g(scene.feed);
  const slam = g(scene.slam);
  const reveal = g(scene.reveal);
  const hex = g(scene.hex);
  const real = g(scene.real);

  const inv = g(scene.inv);
  const head = g(scene.head);
  const rows = g(scene.rows);
  const gridGo = g(scene.gridGo);
  const pulse = g(scene.pulse);

  const live = g(scene.live);
  const flip = g(scene.flip);
  const scatter = g(scene.scatter);
  const verdict = g(scene.verdict);
  const verdictOn = g(scene.verdictOn);
  const pGlow = g(scene.pGlow);
  const eGlow = g(scene.eGlow);
  const amountSep = g(scene.amountSep);

  const away = g(scene.away);
  const toPhone = g(scene.toPhone);
  const phone = g(scene.phone);
  const paid = g(scene.paid);
  const flow = g(scene.flow);
  const pair = g(scene.pair);
  const join = g(scene.join);
  const receipt = g(scene.receipt);

  // the main grid: big in the middle, then into the invoice; in line 4 it rides with the invoice into the phone
  const gu = smooth(gridGo);
  const wu = smooth(g(scene.gridWait));
  const waitG: G = {
    x: lerp(BIG.x, LIVE.x, wu),
    y: lerp(BIG.y, LIVE.y, wu),
    cell: lerp(BIG.cell, LIVE.cell, wu),
    gap: lerp(BIG.gap, LIVE.gap, wu),
  };
  const mainG: G = {
    x: lerp(waitG.x, SMALL.x, gu),
    y: lerp(waitG.y, SMALL.y, gu) - Math.sin(gu * Math.PI) * 40,
    cell: lerp(waitG.cell, SMALL.cell, gu),
    gap: lerp(waitG.gap, SMALL.gap, gu),
  };
  const subOp = 1 - g(scene.subGone);
  // the invoice in line 4 shrinks into the phone
  const tp = smooth(toPhone);
  const invK = lerp(1, 0.16, tp);
  const invCx = lerp(INV.x + INV.w / 2, PHONE.x, tp);
  const invCy = lerp(INV.y + INV.h / 2, PHONE.y, tp);
  // small writing leaves as the invoice starts to shrink, so nothing is ever drawn too small to read
  const textOp = 1 - clamp(tp * 6);
  const invOp = clamp(inv * 2) * (1 - clamp((tp - 0.85) / 0.15)) * (1 - smooth(pair));
  const cardOp = card * (1 - away);
  const sheen = (life * 0.25) % 1;

  // the request's content, with one character changed in line 3
  const contentChanged = flip > 0.5;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ============ the request card, left ============ */}
      {cardOp > 0.01 && (
        <g opacity={cardOp} transform={`translate(0,${float})`}>
          <Card x={CARD.x} y={CARD.y} w={CARD.w} h={CARD.h} tone="green" glow={0.3 + 0.7 * bump(feed)} />
          <Txt x={CARD.x + 24} y={CARD.y + 74} size={64} mono anchor="start" color={GREEN} weight={800}>
            9734
          </Txt>
          <Txt x={CARD.x + 196} y={CARD.y + 68} size={26} anchor="start" weight={600}>
            zap request
          </Txt>
          <line x1={CARD.x + 20} x2={CARD.x + CARD.w - 20} y1={CARD.y + 104} y2={CARD.y + 104} stroke={GREEN} strokeOpacity={0.35} strokeWidth={1.5} />
          <Band x={ROW_X - 10} y={ROW_Y[1] - 32} w={CARD.w - 28} h={44} color={GREEN} opacity={pGlow} />
          <Band x={ROW_X - 10} y={ROW_Y[2] - 32} w={CARD.w - 28} h={44} color={GREEN} opacity={eGlow} />
          <Row x={ROW_X} y={ROW_Y[0]} kw={ROW_KW} k="amount" v="21000" size={24} />
          <Row x={ROW_X} y={ROW_Y[1]} kw={ROW_KW} k="p" v={RECIPIENT_SHORT} size={24} kColor={pGlow > 0.3 ? GREEN : DIM} />
          <Row x={ROW_X} y={ROW_Y[2]} kw={ROW_KW} k="e" v={NOTE_SHORT} size={24} kColor={eGlow > 0.3 ? GREEN : DIM} />
          <Band x={ROW_X + ROW_KW + monoW(24, 9) - 3} y={ROW_Y[3] - 30} w={monoW(24, 1) + 6} h={40} color={RED} opacity={flip} />
          <Txt x={ROW_X} y={ROW_Y[3]} size={24} mono anchor="start" weight={600} halo={false}>
            <tspan fill={DIM} fontWeight={500}>content</tspan>
          </Txt>
          <Txt x={ROW_X + ROW_KW} y={ROW_Y[3]} size={24} mono anchor="start" weight={600} halo={false} fit={monoW(24, 14)}>
            <tspan fill={INK}>"great n</tspan>
            <tspan fill={contentChanged ? RED : INK}>{contentChanged ? 'a' : 'o'}</tspan>
            <tspan fill={INK}>te ⚡"</tspan>
          </Txt>
          {g(scene.bound) > 0.01 && (
            <Txt x={CARD.x + CARD.w / 2} y={CARD.y + CARD.h - 62} size={24} color={GREEN} opacity={g(scene.bound)} weight={700}>
              bound by the hash
            </Txt>
          )}
          <Txt x={CARD.x + CARD.w / 2} y={CARD.y + CARD.h - 22} size={22} color={DIM} weight={500}>
            made-up example
          </Txt>
        </g>
      )}

      {/* ============ line 0: the server holds it ============ */}
      <WalletServer x={SERVER.x} y={SERVER.y} s={SERVER.s} life={life} opacity={srv * (1 - smooth(pair))} lit={0.3 + 0.7 * hold} />
      {hold > 0.01 && (
        <g opacity={hold}>
          <Arc x1={SERVER.x - 80} y1={SERVER.y - 20} cx={700} cy={SERVER.y - 140} x2={CARD.x + CARD.w + 14} y2={CARD.y + 80} u={hold} color={SLATE_LIT} width={3} dash="3 8" march={march} />
          <Txt x={SERVER.x + 8} y={SERVER.y - 116} size={26} color={SLATE_LIT} weight={600}>
            holds it
          </Txt>
        </g>
      )}
      {g(scene.idTag) > 0.01 && (
        <Txt x={720} y={330} size={28} color={SLATE_LIT} opacity={g(scene.idTag)} weight={600}>
          nostr hashes a fixed form of each event: its id
        </Txt>
      )}
      {g(scene.hashTag) > 0.01 && (
        <Txt x={720} y={250} size={30} color={YELLOW} opacity={g(scene.hashTag)} weight={700}>
          hash = a short fingerprint of any text
        </Txt>
      )}

      {/* ============ line 1: the strip goes into the press; the grid settles out ============ */}
      <defs>
        <clipPath id="nips-zaps-3-feed">
          <rect x={CARD.x + CARD.w + 6} y={60} width={PRESS.x - 150 - (CARD.x + CARD.w + 6)} height={120} />
        </clipPath>
      </defs>
      {strip > 0.01 && (
        <g clipPath="url(#nips-zaps-3-feed)" opacity={strip}>
          <Txt x={CARD.x + CARD.w + 20 + smooth(feed) * 360} y={118} size={22} mono anchor="start" color={GREEN} weight={600}>
            {typed(STRIP, strip)}
          </Txt>
        </g>
      )}
      <Press slam={slam} opacity={press} label={g(scene.shaName) > 0.5 ? 'SHA-256' : 'hash'} />
      {reveal > 0.01 && invOp + (1 - clamp(inv * 2)) > 0.01 && (
        <g
          opacity={inv > 0.01 ? invOp : 1}
          transform={inv > 0.01 ? `translate(${invCx},${invCy}) scale(${invK}) translate(${-(INV.x + INV.w / 2)},${-(INV.y + INV.h / 2)})` : undefined}
        >
          {/* the invoice grows around where the grid will go */}
          {inv > 0.01 && (
            <g transform={`translate(${INV.x + INV.w / 2},${INV.y + INV.h / 2}) scale(${lerp(0.6, 1, smooth(inv))}) translate(${-(INV.x + INV.w / 2)},${-(INV.y + INV.h / 2)})`}>
              <Card x={INV.x} y={INV.y} w={INV.w} h={INV.h} tone="orange" glow={bump(pulse) + (verdictOn > 0.01 && verdict < 0 ? 0 : 0)} edge={verdictOn > 0.01 && verdict < 0 ? RED : undefined} />
              <g opacity={head}>
                <Bolt x={INV.x + 46} y={INV.y + 46} h={44} color={ORANGE} />
                <Txt x={INV.x + 76} y={INV.y + 60} size={40} anchor="start" color={ORANGE} weight={800} mono>
                  bolt11
                </Txt>
                <Txt x={INV.x + 236} y={INV.y + 56} size={22} anchor="start" color={DIM} weight={500} opacity={subOp * textOp}>
                  = the lightning invoice format
                </Txt>
              </g>
              <g opacity={rows * textOp}>
                <rect x={RIGHT_X - 12} y={248} width={INV.x + INV.w - RIGHT_X - 2} height={48} rx={10} fill="none" stroke={YELLOW} strokeWidth={2.5} strokeDasharray="8 6" strokeDashoffset={-march} opacity={amountSep} />
                <Row x={RIGHT_X} y={280} kw={monoW(24, 7)} k="amount" v="21000 msat" size={24} />
                <Row x={RIGHT_X} y={360} kw={monoW(22, 10)} k="payee key" v="02a7…9e41" size={22} />
                {amountSep > 0.01 && (
                  <g opacity={amountSep}>
                    <Txt x={RIGHT_X + 120} y={322} size={22} color={YELLOW} weight={700} halo={false}>
                      checked separately
                    </Txt>
                  </g>
                )}
              </g>
              {gu < 0.99 && (
                <rect x={SMALL.x - 8} y={SMALL.y - 8} width={gridSize(SMALL.cell, SMALL.gap) + 16} height={gridSize(SMALL.cell, SMALL.gap) + 16} rx={10} fill="none" stroke={YELLOW} strokeWidth={2} strokeDasharray="8 6" strokeDashoffset={-march} opacity={0.7 * (1 - gu)} />
              )}
              <g opacity={g(scene.descLbl) * textOp}>
                <Txt x={SMALL.x - 2} y={224} size={24} anchor="start" color={YELLOW} weight={700} halo={false}>
                  description hash
                </Txt>
              </g>
            </g>
          )}
          <DigestGrid x={mainG.x} y={mainG.y} cell={mainG.cell} gap={mainG.gap} bits={DESC_BITS} reveal={reveal} flash={0} />
          {/* a slow light passing over the grid: it is alive, not a picture */}
          {reveal > 0.99 && (
            <rect
              x={mainG.x + lerp(-0.2, 1.1, sheen) * gridSize(mainG.cell, mainG.gap)}
              y={mainG.y - 4}
              width={gridSize(mainG.cell, mainG.gap) * 0.12}
              height={gridSize(mainG.cell, mainG.gap) + 8}
              fill={YELLOW}
              opacity={0.06}
              pointerEvents="none"
            />
          )}
          {hex > 0.01 && (
            <Txt
              x={wu > 0.5 ? mainG.x + gridSize(mainG.cell, mainG.gap) / 2 : 905}
              y={wu > 0.5 ? mainG.y + gridSize(mainG.cell, mainG.gap) + 34 : 306}
              size={wu > 0.5 ? 21 : 26}
              anchor={wu > 0.5 ? 'middle' : 'start'}
              mono
              color={YELLOW}
              weight={700}
              opacity={hex * textOp}
              halo={inv < 0.01}
            >
              {HASH_SHORT}
            </Txt>
          )}
          {g(scene.forLbl) > 0.01 && (
            <Txt x={SMALL.x + 205} y={224} size={22} anchor="start" color={DIM} opacity={g(scene.forLbl) * textOp * subOp} weight={500} halo={false}>
              = what it is for
            </Txt>
          )}
        </g>
      )}
      {g(scene.bits) > 0.01 && (
        <g opacity={g(scene.bits)}>
          <Txt x={905} y={256} size={34} anchor="start" color={YELLOW} weight={800}>
            256 bits
          </Txt>
        </g>
      )}
      {g(scene.fromLeft) > 0.01 && (
        <g opacity={g(scene.fromLeft)}>
          <Txt x={905} y={372} size={26} anchor="start" color={INK} weight={600}>
            computed from
          </Txt>
          <Txt x={905} y={406} size={26} anchor="start" color={INK} weight={600}>
            the whole request
          </Txt>
          <Txt x={905} y={440} size={22} anchor="start" color={DIM} weight={500}>
            shown in part on the left
          </Txt>
          <Arc x1={BIG.x - 14} y1={330} cx={460} cy={350} x2={CARD.x + CARD.w + 12} y2={300} u={g(scene.fromLeft)} color={GREEN} width={3} dash="3 7" />
        </g>
      )}
      {real > 0.01 && real < 0.999 && (
        <rect x={BIG.x - 14} y={BIG.y - 14} width={gridSize(BIG.cell, BIG.gap) + 28} height={gridSize(BIG.cell, BIG.gap) + 28} rx={18} fill="none" stroke={YELLOW} strokeWidth={4} opacity={bump(real)} />
      )}

      {/* ============ line 3: the request's hash now, beside the card ============ */}
      {live > 0.01 && away < 0.99 && (
        <g opacity={live * (1 - away)}>
          <Txt x={LIVE.x + gridSize(LIVE.cell, LIVE.gap) / 2} y={224} size={24} color={GREEN} weight={700}>
            its hash now
          </Txt>
          <DigestGrid x={LIVE.x} y={LIVE.y} cell={LIVE.cell} gap={LIVE.gap} bits={DESC_BITS} alt={TAMPERED_BITS} altMix={scatter} flash={1} />
          <Txt x={LIVE.x + gridSize(LIVE.cell, LIVE.gap) / 2} y={474} size={21} mono color={scatter > 0.5 ? RED : YELLOW} weight={700} halo={false}>
            {scatter > 0.5 ? TAMPERED_SHORT : HASH_SHORT}
          </Txt>
          {verdictOn > 0.01 && (
            <g opacity={verdictOn}>
              <Txt x={655} y={364} size={72} color={verdict < 0 ? RED : RIGHT} weight={800}>
                {verdict < 0 ? '≠' : '='}
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ============ line 4: the invoice travels back to the sender's wallet along a dotted line ============ */}
      {toPhone > 0.01 && toPhone < 0.999 && (
        <path
          d={`M${INV.x + INV.w / 2},${INV.y + INV.h / 2} L${invCx},${invCy}`}
          stroke={ORANGE}
          strokeWidth={4}
          strokeDasharray="2 10"
          strokeLinecap="round"
          strokeDashoffset={march}
          opacity={bump(toPhone)}
        />
      )}

      {/* ============ line 4: the phone pays; sats flow over lightning; nostr has seen nothing ============ */}
      {phone > 0.01 && (
        <g opacity={phone}>
          <Phone x={PHONE.x} y={PHONE.y + float} s={1.15} lit={paid} />
          <Txt x={PHONE.x} y={PHONE.y + 128} size={26} color={ORANGE} weight={600}>
            {paid > 0.5 ? 'paid' : 'your wallet'}
          </Txt>
          {g(scene.net) > 0.001 && (
            <g>
              <path d={`M${PATH.map((p) => `${p.x},${p.y}`).join(' L')}`} fill="none" stroke={ORANGE} strokeWidth={3} strokeDasharray="2 9" strokeDashoffset={-march} opacity={clamp(g(scene.net) * 3)} />
              {NODES.map((n, i) => (
                <g key={i} opacity={clamp(g(scene.net) * 6 - i * 0.8)}>
                  <circle cx={n.x} cy={n.y} r={16} fill="#2a1a0c" stroke={ORANGE} strokeWidth={3} />
                  <circle cx={n.x} cy={n.y} r={5} fill={ORANGE} />
                </g>
              ))}
              {flow > 0.001 && Array.from({ length: 6 }, (_, i) => {
                const u = (flow * 3.2 - i * 0.18) % 1;
                if (flow * 3.2 - i * 0.18 < 0) return null;
                const [x, y] = pathAt(u);
                return <SatToken key={i} x={x} y={y - 2} r={13} opacity={clamp(bump(u) * 3)} />;
              })}
            </g>
          )}
          {g(scene.netLbl) > 0.01 && (
            <Txt x={640} y={256} size={30} color={ORANGE} opacity={g(scene.netLbl)} weight={700}>
              lightning, not nostr
            </Txt>
          )}
        </g>
      )}
      {g(scene.slot) > 0.01 && (
        <g opacity={g(scene.slot)}>
          <Card x={360} y={70} w={560} h={92} tone="green" dashed march={march} r={18} />
          <Txt x={640} y={128} size={28} color={GREEN} weight={600}>
            no zap receipt on any relay yet
          </Txt>
          {g(scene.next) > 0.01 && (
            <g opacity={g(scene.next)}>
              <path d="M948,116 L1010,116 M996,104 L1010,116 L996,128" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
              <Txt x={1024} y={126} size={28} anchor="start" weight={700}>
                next
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ============ line 5: one digest, two worlds ============ */}
      {pair > 0.01 && (
        <g>
          {(() => {
            const u = smooth(pair);
            const cg = L5_G(L5_CARD);
            const ig = L5_G(L5_INV);
            const gs = gridSize(10, 2.5);
            return (
              <>
                <g opacity={clamp(pair * 2)} transform={`translate(${lerp(-200, 0, u)},${float})`}>
                  <Card x={L5_CARD.x} y={L5_CARD.y} w={L5_CARD.w} h={L5_CARD.h} tone="green" glow={0.4} />
                  <Txt x={L5_CARD.x + 28} y={L5_CARD.y + 66} size={48} mono anchor="start" color={GREEN} weight={800}>
                    9734
                  </Txt>
                  <Txt x={L5_CARD.x + 180} y={L5_CARD.y + 60} size={26} anchor="start" weight={600}>
                    zap request
                  </Txt>
                  <DigestGrid x={cg.x} y={cg.y} cell={10} gap={2.5} bits={DESC_BITS} />
                  <Txt x={L5_CARD.x + L5_CARD.w / 2} y={L5_CARD.y + L5_CARD.h - 22} size={24} color={GREEN} weight={600}>
                    nostr
                  </Txt>
                </g>
                <g opacity={clamp(pair * 2)} transform={`translate(${lerp(200, 0, u)},${float})`}>
                  <Card x={L5_INV.x} y={L5_INV.y} w={L5_INV.w} h={L5_INV.h} tone="orange" glow={0.4} />
                  <Bolt x={L5_INV.x + 44} y={L5_INV.y + 48} h={42} color={ORANGE} />
                  <Txt x={L5_INV.x + 72} y={L5_INV.y + 62} size={38} anchor="start" color={ORANGE} weight={800} mono>
                    bolt11
                  </Txt>
                  <DigestGrid x={ig.x} y={ig.y} cell={10} gap={2.5} bits={DESC_BITS} />
                  <Txt x={L5_INV.x + L5_INV.w / 2} y={L5_INV.y + L5_INV.h - 22} size={24} color={ORANGE} weight={600}>
                    lightning
                  </Txt>
                </g>
                {join > 0.01 && (
                  <g>
                    <line x1={cg.x + gs + 14} y1={cg.y + gs / 2 + float} x2={cg.x + gs + 14 + (ig.x - cg.x - gs - 28) * smooth(join)} y2={ig.y + gs / 2 + float} stroke={YELLOW} strokeWidth={5} strokeLinecap="round" />
                    <circle cx={cg.x + gs + 14} cy={cg.y + gs / 2 + float} r={8} fill={YELLOW} />
                    {join > 0.99 && <circle cx={ig.x - 14} cy={ig.y + gs / 2 + float} r={8} fill={YELLOW} />}
                    {join > 0.99 && (
                      <circle cx={lerp(cg.x + gs + 14, ig.x - 14, (life * 0.4) % 1)} cy={cg.y + gs / 2 + float} r={6} fill="#fff7cc" opacity={0.9} />
                    )}
                  </g>
                )}
                <Txt x={640} y={cg.y + gs / 2 - 50} size={30} color={YELLOW} weight={800} opacity={g(scene.sameLbl)}>
                  same digest in both
                </Txt>
                {g(scene.lock) > 0.01 && (
                  <g opacity={clamp(g(scene.lock) * 2)}>
                    <Padlock x={640} y={cg.y + gs / 2 + float} shut={g(scene.lock)} />
                    <Txt x={640} y={cg.y + gs / 2 + 78} size={26} color={INK} weight={600}>
                      tied to this request
                    </Txt>
                  </g>
                )}
              </>
            );
          })()}
          {g(scene.paidQ) > 0.01 && (
            <g opacity={g(scene.paidQ)} transform={`translate(0,${float})`}>
              <rect x={L5_INV.x + 20} y={56} width={L5_INV.w - 40} height={64} rx={14} fill="none" stroke={ORANGE} strokeWidth={2.5} strokeDasharray="9 7" strokeDashoffset={-march} />
              <Txt x={L5_INV.x + L5_INV.w / 2} y={98} size={26} color={ORANGE} weight={700}>
                paid? not known here
              </Txt>
            </g>
          )}
          {receipt > 0.01 && (
            <g opacity={receipt} transform={`translate(0,${(1 - smooth(receipt)) * -16})`}>
              <Card x={470} y={44} w={320} h={84} tone="green" dashed march={march} r={18} />
              <Megaphone x={516} y={86} s={0.9} />
              <Txt x={668} y={96} size={26} color={GREEN} weight={700}>
                no receipt yet
              </Txt>
            </g>
          )}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
